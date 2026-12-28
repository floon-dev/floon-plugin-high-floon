// A picture for a terminal: two pixels in each cell, one above the other,
// and text over them. Only what changed since the last picture is sent.

import { Bytes, CELL } from "./bytes";
import type { Key } from "./keys";
import { cellsIn, cellsOf } from "./words";

/** Red, green and blue, 0xRRGGBB. */
export type Color = number;

// These two are asked for nearly every pixel: each channel is written out, as
// a function for them would be made anew each time.

export function mix(a: Color, b: Color, part: number): Color {
  if (part <= 0) return a;
  if (part >= 1) return b;
  const red = (a >> 16) & 255;
  const green = (a >> 8) & 255;
  const blue = a & 255;
  return (
    ((red + (((b >> 16) & 255) - red) * part + 0.5) << 16) |
    ((green + (((b >> 8) & 255) - green) * part + 0.5) << 8) |
    (blue + ((b & 255) - blue) * part + 0.5)
  );
}

/** Lighter above 1, darker below. */
export function shade(color: Color, by: number): Color {
  const red = Math.min(255, ((color >> 16) & 255) * by + 0.5);
  const green = Math.min(255, ((color >> 8) & 255) * by + 0.5);
  const blue = Math.min(255, (color & 255) * by + 0.5);
  return (red << 16) | (green << 8) | blue;
}

const BEGIN = "\x1b[?2026h";
const END = "\x1b[0m\x1b[?2026l";
const SPACE = 0x20;
const UPPER = 0x2580;
const LOWER = 0x2584;

/** In the cell after a sign that takes two: nothing is sent for it. */
const COVERED = "\0";

/** Neither steers the terminal, nor is half of a sign. */
function isShown(sign: string): boolean {
  const code = sign.codePointAt(0)!;
  return code >= 0x20 && (code < 0x7f || code >= 0xa0) && (code < 0xd800 || code > 0xdfff);
}

/** Without color: grey as light as it. */
export function grey(color: Color): Color {
  const light = Math.round(((color >> 16) & 255) * 0.3 + ((color >> 8) & 255) * 0.59 + (color & 255) * 0.11);
  return (light << 16) | (light << 8) | light;
}

/** Colors this near to each other look the same. */
const ALIKE = 7;

interface Style {
  color?: Color;
  /** Behind the text; without it, the picture shows. */
  back?: Color;
  bold?: boolean;
}

/** Cells that can be clicked. */
export interface Link {
  x: number;
  row: number;
  wide: number;
  tall: number;
  /** A key, or which one of several cards it is. */
  does: Key | number;
}

export class Canvas {
  /** What can be clicked in this picture. */
  readonly links: Link[] = [];
  readonly width: number;
  /** In pixels: twice the rows. */
  readonly height: number;
  private readonly pixels: Uint32Array;
  private readonly signs: string[];
  private readonly colors: Uint32Array;
  private readonly backs: Int32Array;
  private readonly bold: Uint8Array;
  private readonly sent;
  private readonly bytes = new Bytes();

  /**
   * `shape` is how much taller than wide a pixel is: that depends on the
   * terminal's font.
   */
  constructor(readonly columns: number, readonly rows: number, readonly shape = 1) {
    this.width = columns;
    this.height = rows * 2;
    this.pixels = new Uint32Array(this.width * this.height);
    this.signs = new Array<string>(columns * rows).fill("");
    this.colors = new Uint32Array(columns * rows);
    this.backs = new Int32Array(columns * rows).fill(-1);
    this.bold = new Uint8Array(columns * rows);
    const cells = columns * rows;
    this.sent = {
      signs: new Array<string>(cells).fill("none"), inks: new Int32Array(cells), papers: new Int32Array(cells), bold: new Uint8Array(cells),
    };
  }

  /** Takes the text away; the picture is painted over. */
  clearText(): void {
    this.signs.fill("");
    this.backs.fill(-1);
  }

  /** Takes the text away in some cells, so that the picture shows there. */
  clearCells(column: number, row: number, columns: number, rows: number): void {
    for (let y = row; y < row + rows; y++) {
      for (let x = column; x < column + columns; x++) if (x >= 0 && y >= 0 && x < this.columns && y < this.rows) this.signs[y * this.columns + x] = "";
    }
  }

  get(x: number, y: number): Color {
    return this.pixels[y * this.width + x] ?? 0;
  }

  hasText(column: number, row: number): boolean {
    return this.signs[row * this.columns + column] !== "";
  }

  /** Paints a pixel, with `part` of the color. Beside the picture is nothing. */
  set(x: number, y: number, color: Color, part = 1): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const at = (y | 0) * this.width + (x | 0);
    this.pixels[at] = part >= 1 ? color : mix(this.pixels[at]!, color, part);
  }

  /** Paints a whole row. */
  row(y: number, color: Color): void {
    this.pixels.fill(color, y * this.width, (y + 1) * this.width);
  }

  /** Paints a column from `top` down to `bottom`. */
  column(x: number, top: number, bottom: number, color: Color, part = 1): void {
    if (x < 0 || x >= this.width) return;
    const { width, pixels } = this;
    const first = Math.max(0, top);
    const last = Math.min(this.height - 1, bottom);
    for (let y = first, at = (first | 0) * width + (x | 0); y <= last; y++, at += width) {
      pixels[at] = part >= 1 ? color : mix(pixels[at]!, color, part);
    }
  }

  /** Paints a column from `top` to the end, each pixel in the color of its row. */
  fill(x: number, top: number, rows: Uint32Array): void {
    const { width, height, pixels } = this;
    const first = Math.max(0, top);
    for (let y = first, at = first * width + x; y < height; y++, at += width) pixels[at] = rows[y]!;
  }

  /** Changes every pixel, such as to dim them. */
  each(change: (color: Color) => Color): void {
    // Neighbours are often alike.
    let last = -1;
    let made = 0;
    for (let at = 0; at < this.pixels.length; at++) {
      const color = this.pixels[at]!;
      if (color !== last) made = change((last = color));
      this.pixels[at] = made;
    }
  }

  /** Lights each pixel by how much `shines` there, from 0 for `dark` to 1. */
  lit(shines: Float32Array, dark: Color): void {
    const { pixels } = this;
    for (let at = 0; at < pixels.length; at++) {
      // In steps: else the whole picture would be sent for every flicker.
      const part = Math.round(shines[at]! * 20) / 20;
      if (part < 1) pixels[at] = mix(dark, pixels[at]!, part);
    }
  }

  /** Moves the whole picture. */
  shake(dx: number, dy: number): void {
    if (dx === 0 && dy === 0) return;
    const before = this.pixels.slice();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const from = Math.min(this.height - 1, Math.max(0, y - dy)) * this.width;
        this.pixels[y * this.width + x] = before[from + Math.min(this.width - 1, Math.max(0, x - dx))]!;
      }
    }
  }

  /**
   * Writes text from a cell on. It may be of an agent: what would steer the
   * terminal is a space.
   */
  text(column: number, row: number, text: string, { color = 0xffffff, back, bold = false }: Style = {}): void {
    if (row < 0 || row >= this.rows) return;
    let x = Math.round(column);
    const put = (at: number, sign: string) => {
      this.signs[at] = sign;
      this.colors[at] = color;
      this.backs[at] = back ?? -1;
      this.bold[at] = bold ? 1 : 0;
    };
    for (const sign of text) {
      const cells = cellsOf(sign);
      const at = row * this.columns + x;
      if (cells > 0 && x >= 0 && x + cells <= this.columns) {
        put(at, isShown(sign) ? sign : " ");
        if (cells === 2) put(at + 1, COVERED);
      }
      x += cells;
    }
  }

  center(row: number, text: string, style?: Style): void {
    this.text((this.columns - cellsIn(text)) / 2, row, text, style);
  }

  /** What to send to the terminal for this picture; nothing where it is as before. */
  draw(): Uint8Array | undefined {
    const { width, columns, pixels, signs, sent, bytes } = this;
    bytes.length = 0;
    bytes.text(BEGIN);
    const empty = bytes.length;
    let front = -1;
    let back = -1;
    let bold = 0;
    // Where the terminal goes on, as far as that is sure.
    let next = -1;
    for (let row = 0, at = 0; row < this.rows; row++) {
      next = -1;
      for (let column = 0; column < columns; column++, at++) {
        const upper = 2 * row * width + column;
        const top = pixels[upper]!;
        const bottom = pixels[upper + width]!;
        const text = signs[at]!;
        const isPicture = text === "";
        const ink = isPicture ? top : this.colors[at]!;
        const paper = isPicture ? bottom : this.backs[at]! >= 0 ? this.backs[at]! : mix(top, bottom, 0.5);
        const strong = isPicture ? 0 : this.bold[at]!;
        // What differs too little to be seen stays as it is.
        if (sent.signs[at] === text && isLike(sent.inks[at]!, ink) && isLike(sent.papers[at]!, paper) && sent.bold[at] === strong) continue;
        sent.signs[at] = text;
        sent.bold[at] = strong;
        if (text === COVERED) {
          sent.inks[at] = ink;
          sent.papers[at] = paper;
          continue;
        }

        // A picture is half a block in one color, on the other.
        const block = !isPicture ? 0 : top === bottom ? SPACE : this.isBetterBelow(upper, column, row) ? LOWER : UPPER;
        let before = block === LOWER ? bottom : ink;
        let behind = block === LOWER ? top : paper;
        // One that looks like the color that is set needs no other.
        if (front >= 0 && isLike(before, front)) before = front;
        if (back >= 0 && isLike(behind, back)) behind = back;
        if (block === SPACE) before = behind;
        // What is there now, so that small differences do not add up.
        sent.inks[at] = block === LOWER ? behind : before;
        sent.papers[at] = block === LOWER ? before : behind;

        bytes.reserve(CELL);
        if (next < 0) bytes.place(row, column);
        else if (next !== at) bytes.skip(at - next);
        // After a wide sign terminals differ in where they are.
        next = column + 1 < columns && cellsOf(text) === 1 ? at + 1 : -1;
        if (strong !== bold) bytes.bold((bold = strong) === 1);
        const inks = block !== SPACE && before !== front;
        bytes.colors(inks ? before : -1, behind !== back ? behind : -1);
        if (inks) front = before;
        back = behind;
        bytes.sign(block || text.codePointAt(0)!);
      }
    }
    if (bytes.length === empty) return undefined;
    // At once, so that no half a picture shows.
    bytes.text(END);
    return bytes.taken();
  }

  /**
   * Whether the lower half of a cell is better the one drawn as a block.
   * In many terminals a block ends a little before its cell does, and what is
   * behind it shows as a thin line there. That line is hidden where the
   * neighbour has its color.
   */
  private isBetterBelow(upper: number, column: number, row: number): boolean {
    const { width, pixels } = this;
    const lower = upper + width;
    const top = pixels[upper]!;
    const bottom = pixels[lower]!;
    const left = column > 0 ? 1 : 0;
    const right = column < width - 1 ? 1 : 0;
    const above = row > 0 ? pixels[upper - width]! : top;
    const below = row < this.rows - 1 ? pixels[lower + width]! : bottom;
    const whole = apart(top, bottom);
    const asTop =
      Math.min(whole, apart(bottom, pixels[upper - left]!)) + Math.min(whole, apart(bottom, pixels[upper + right]!)) + Math.min(whole, apart(bottom, above));
    const asBottom =
      Math.min(whole, apart(top, pixels[lower - left]!)) + Math.min(whole, apart(top, pixels[lower + right]!)) + Math.min(whole, apart(top, below));
    return asBottom < asTop;
  }
}

function isLike(a: Color, b: Color): boolean {
  return a === b || apart(a, b) <= ALIKE;
}

/** How different two colors are. */
function apart(a: Color, b: Color): number {
  return Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
}
