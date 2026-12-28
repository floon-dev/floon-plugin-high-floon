// Pictures made of a few forms: ovals, faces and lines, each lit from the
// upper left. A picture is made once, and stamped as often as it is seen.

import { mix, shade, type Canvas, type Color } from "./canvas";
import { tone } from "./figures";

/** Where light falls: dark colors only get brighter, and not yellow. */
function lit(color: Color): Color {
  const bright = Math.max(color >> 16, (color >> 8) & 255, color & 255) / 255;
  return mix(shade(color, 1.2), 0xfff3c4, bright * bright * 0.3);
}

/** Added to a color: it shines by itself, at night too. */
export const SHINES = 0x1000000;
const NONE = -1;

export interface Art {
  wide: number;
  tall: number;
  cells: Int32Array;
}
type Points = readonly (readonly [number, number])[];

export class Pen {
  readonly cells: Int32Array;
  constructor(readonly wide: number, readonly tall: number) {
    this.cells = new Int32Array(wide * tall).fill(NONE);
  }

  dot(x: number, y: number, color: Color): this {
    if (x >= 0 && y >= 0 && x < this.wide && y < this.tall) this.cells[Math.floor(y) * this.wide + Math.floor(x)] = color;
    return this;
  }

  /** `flat` leaves out light and shadow. */
  oval(x: number, y: number, wide: number, tall: number, color: Color, flat = false): this {
    const [light, dark] = [lit(color), tone(color, -1.5)];
    for (let row = Math.floor(y - tall); row <= y + tall; row++) {
      for (let column = Math.floor(x - wide); column <= x + wide; column++) {
        const [dx, dy] = [(column + 0.5 - x) / wide, (row + 0.5 - y) / tall];
        const far = dx * dx + dy * dy;
        if (far > 1) continue;
        const faces = -dx * 0.5 - dy * 0.86;
        this.dot(column, row, flat ? color : faces > 0.52 ? light : faces < -0.42 ? dark : color);
      }
    }
    return this;
  }

  /** A face with corners. */
  face(points: Points, color: Color, flat = false): this {
    const [light, dark] = [lit(color), tone(color, -1.4)];
    const isIn = (x: number, y: number) => {
      let inside = false;
      for (let n = 0, last = points.length - 1; n < points.length; last = n++) {
        const [[ax, ay], [bx, by]] = [points[n]!, points[last]!];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      }
      return inside;
    };
    for (let row = 0; row < this.tall; row++) {
      for (let column = 0; column < this.wide; column++) {
        const [x, y] = [column + 0.5, row + 0.5];
        if (!isIn(x, y)) continue;
        this.dot(column, row, flat ? color : !isIn(x, y - 1) ? light : !isIn(x, y + 1) || !isIn(x + 1, y) ? dark : color);
      }
    }
    return this;
  }

  line(x1: number, y1: number, x2: number, y2: number, color: Color, thick = 1): this {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let n = 0; n <= steps; n++) {
      const [x, y] = [Math.round(x1 + ((x2 - x1) * n) / steps), Math.round(y1 + ((y2 - y1) * n) / steps)];
      for (let a = 0; a < thick; a++) for (let b = 0; b < thick; b++) this.dot(x + a, y + b, color);
    }
    return this;
  }

  box(x: number, y: number, wide: number, tall: number, color: Color, flat = false): this {
    const [light, dark] = [lit(color), tone(color, -1.4)];
    for (let row = 0; row < tall; row++) {
      for (let column = 0; column < wide; column++) {
        this.dot(x + column, y + row, flat ? color : row === 0 || column === 0 ? light : row === tall - 1 || column === wide - 1 ? dark : color);
      }
    }
    return this;
  }

  /** Small details, sign by sign. */
  rows(x: number, y: number, rows: readonly string[], inks: { readonly [sign: string]: Color }): this {
    rows.forEach((row, down) => [...row].forEach((sign, across) => {
      const color = inks[sign];
      if (color !== undefined) this.dot(x + across, y + down, color);
    }));
    return this;
  }
}

export function art(wide: number, tall: number, draw: (pen: Pen) => void): Art {
  const pen = new Pen(wide, tall);
  draw(pen);
  return pen;
}

const made = new Map<string, Art>();
/** One of a kind, made when it is first seen. */
export function once(key: string, make: () => Art): Art {
  let one = made.get(key);
  if (!one) made.set(key, (one = make()));
  return one;
}

/** Its left upper corner at a pixel; `paint` changes the colors, but not of what shines. */
export function place(canvas: Canvas, { wide, tall, cells }: Art, x: number, y: number, paint?: (color: Color) => Color, part = 1, night = 1): void {
  if (x + wide < 0 || x >= canvas.width) return;
  let last = NONE, shown = 0;
  for (let row = 0, at = 0; row < tall; row++) {
    for (let column = 0; column < wide; column++, at++) {
      const color = cells[at]!;
      if (color === NONE) continue;
      if (color !== last) {
        last = color;
        if (color >= SHINES) shown = night > 0.3 || !paint ? color - SHINES : paint(shade(color - SHINES, 0.8));
        else shown = paint ? paint(color) : color;
      }
      canvas.set(x + column, y + row, shown, part);
    }
  }
}

/** Seen at night: a little of the light of the moon. */
export const moonlit = (night: number) => (color: Color) => mix(color, 0x8f9cd0, night * 0.14);
