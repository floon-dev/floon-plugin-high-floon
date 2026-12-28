// A picture for a terminal: eight pixels in each cell, two beside each other
// and four above each other, and text over them. Only what changed since the last picture is sent.

import { Bytes, CELL } from "./bytes";
import type { Key } from "./keys";
import { closed, isLike, LARGER, mean, OCTANTS, twoOf } from "./cells";
import { LINE, outline, type Box } from "./outline";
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
  /** In pixels: four times the rows. */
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
   * terminal's font. `isSimple` is for terminals without the small squares.
   */
  constructor(readonly cols: number, readonly lines: number, readonly shape = 1, readonly isSimple = false) {
    const [columns, rows] = [cols, lines];
    this.width = columns * 2;
    this.height = rows * 4;
    this.pixels = new Uint32Array(this.width * this.height);
    this.kinds = new Uint8Array(this.width * this.height);
    this.form = new Uint8Array(this.width * this.height);
    this.own = new Int32Array(this.width * this.height).fill(-1);
    this.behind = new Uint32Array(this.height);
    this.signs = new Array<string>(columns * rows).fill("");
    this.colors = new Uint32Array(columns * rows);
    this.backs = new Int32Array(columns * rows).fill(-1);
    this.bold = new Uint8Array(columns * rows);
    const cells = columns * rows;
    this.sent = {
      signs: new Array<string>(cells).fill("none"), inks: new Int32Array(cells), papers: new Int32Array(cells), bold: new Uint8Array(cells),
    };
  }

  /** A figure being drawn: its own pixels, -1 where it has none, and where it is. */
  private readonly own: Int32Array;
  private drawsFigure = false;
  /** What each pixel is: 0 behind the figures, 1 the line around one, 2 a figure. */
  private readonly kinds: Uint8Array;
  /** The color of each row behind everything: the sky, or the sea. */
  private readonly behind: Uint32Array;
  private box: Box = { left: 0, top: 0, right: 0, bottom: 0 };

  /**
   * Draws a figure with a dark line around it, so that it stands out from what
   * is behind. The line is of the figure's own colors, only much darker. Says
   * how far down the figure moved: what is painted onto it later moves too.
   */
  figure(draw: () => void, { line = 0x24163a, strong = 0.72, part = 1 } = {}): number {
    if (this.drawsFigure) {
      draw();
      return 0;
    }
    this.box = { left: this.width, top: this.height, right: -1, bottom: -1 };
    this.drawsFigure = true;
    try { draw(); } finally { this.drawsFigure = false; }
    const { own, pixels, width, height, box } = this;
    if (box.right < 0) return 0;
    // A figure moves by up to one pixel, until its upper line is at the edge
    // of a cell: so it has two looks instead of four, and flickers less.
    const phase = (box.top - 1) & 3;
    let down = box.top === 0 ? 0 : phase === 1 ? -1 : phase === 2 ? 1 : 0;
    if (box.top + down < 0 || box.bottom + down >= height) down = 0;
    if (down !== 0) {
      const from = box.top * width, to = (box.bottom + 1) * width;
      own.copyWithin(from + down * width, from, to);
      const freed = down > 0 ? box.top : box.bottom;
      own.fill(-1, freed * width, (freed + 1) * width);
      box.top += down; box.bottom += down;
    }
    const left = Math.max(0, (box.left - 1) & ~1), right = Math.min(width - 1, (box.right + 1) | 1);
    const top = Math.max(0, (box.top - 1) & ~3), bottom = Math.min(height - 1, (box.bottom + 1) | 3);
    const { form } = this;
    outline(own, form, width, height, box, { left, top, right, bottom });
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const at = y * width + x;
        const kind = form[at]!;
        if (kind === 0) continue;
        let color = own[at]!;
        if (color < 0) color = this.nearest(x, y);
        if (kind === LINE) color = mix(shade(color, 0.45), line, strong);
        pixels[at] = part >= 1 ? color : mix(pixels[at]!, color, part);
        this.kinds[at] = kind;
      }
    }
    for (let y = top; y <= bottom; y++) form.fill(0, y * width + left, y * width + right + 1);
    for (let y = box.top; y <= box.bottom; y++) own.fill(-1, y * width + box.left, y * width + box.right + 1);
    return down;
  }

  /** What each pixel of the figure being drawn is: 0 none of it, 1 its line, 2 the figure. */
  private readonly form: Uint8Array;

  /** The figure's color next to a pixel that it has not painted itself. */
  private nearest(x: number, y: number): Color {
    const { own, width, height } = this;
    for (let far = 1; far < 5; far++) {
      for (let dx = -far; dx <= far; dx++) {
        const dy = far - Math.abs(dx);
        for (const py of [y + dy, y - dy]) {
          const px = x + dx;
          if (px >= 0 && py >= 0 && px < width && py < height && own[py * width + px]! >= 0) return own[py * width + px]!;
        }
      }
    }
    return 0;
  }

  private put(x: number, y: number, color: Color, part: number): void {
    const at = (y | 0) * this.width + (x | 0);
    const before = this.own[at]!;
    // What only shines is no part of the figure.
    if (before < 0 && part < 0.5) { this.pixels[at] = mix(this.pixels[at]!, color, part); return; }
    this.own[at] = part >= 1 ? color : mix(before < 0 ? this.pixels[at]! : before, color, part);
    const { box } = this;
    if (x < box.left) box.left = x | 0;
    if (x > box.right) box.right = x | 0;
    if (y < box.top) box.top = y | 0;
    if (y > box.bottom) box.bottom = y | 0;
  }

  inScene = false;
  /** How many pixels a row of text is high. */
  get perRow(): number { return 4; }
  private menus?: Canvas;
  /** The same picture, in squares twice as large: menus and large letters are drawn in those. */
  get coarse(): Canvas {
    if (this.menus) return this.menus;
    const fine = this;
    const four = (x: number, y: number, color: Color, part?: number) => {
      const [left, top] = [Math.round(x) * 2, Math.round(y) * 2];
      for (let n = 0; n < 4; n++) fine.set(left + (n & 1), top + (n >> 1), color, part);
    };
    const own = {
      fine: { value: fine }, inScene: { get: () => false, set: () => {} }, coarse: { get: () => made }, width: { value: this.cols }, height: { value: this.lines * 2 }, perRow: { value: 2 },
      set: { value: four },
      get: { value: (x: number, y: number) => fine.get(x * 2, y * 2) },
      column: { value: (x: number, top: number, bottom: number, color: Color, part?: number) => { for (let y = Math.round(top); y <= bottom; y++) four(x, y, color, part); } },
      row: { value: (y: number, color: Color) => { fine.row(y * 2, color); fine.row(y * 2 + 1, color); } },
      figure: { value: (draw: () => void) => (draw(), 0) },
    };
    const made: Canvas = Object.create(fine, own);
    return (this.menus = made);
  }
  /** Set where the squares are larger: the picture itself. */
  readonly fine?: Canvas;
  get columns(): number { return this.inScene ? this.width : this.cols; }
  get rows(): number { return this.inScene ? this.height / 2 : this.lines; }

  /** Takes the text away; the picture is painted over. */
  clearText(): void {
    this.signs.fill("");
    this.backs.fill(-1);
    this.kinds.fill(0);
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
    if (this.drawsFigure) return this.put(x, y, color, part);
    const at = (y | 0) * this.width + (x | 0);
    this.pixels[at] = part >= 1 ? color : mix(this.pixels[at]!, color, part);
  }

  /** Paints some pixels beside each other: many of them are on the same color, so it is mixed once. */
  span(x: number, y: number, long: number, color: Color, part = 1): void {
    if (y < 0 || y >= this.height) return;
    const { width, pixels } = this;
    const end = y * width + Math.min(width, x + long);
    let before = -1, made = color;
    for (let at = y * width + Math.max(0, x); at < end; at++) {
      const under = pixels[at]!;
      if (part < 1 && under !== before) made = mix((before = under), color, part);
      pixels[at] = made;
    }
  }

  /** Paints a whole row. */
  row(y: number, color: Color): void {
    this.behind[y] = color;
    this.pixels.fill(color, y * this.width, (y + 1) * this.width);
  }

  /** Paints a column from `top` down to `bottom`. */
  column(x: number, top: number, bottom: number, color: Color, part = 1): void {
    if (x < 0 || x >= this.width) return;
    if (this.drawsFigure) {
      for (let y = Math.max(0, Math.round(top)); y <= Math.min(this.height - 1, bottom); y++) this.put(x, y, color, part);
      return;
    }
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
    const scene = this.inScene;
    if (scene) { const half = cellsIn(text) / 2; column = (column + half) / 2 - half; row = Math.floor(row / 2); this.inScene = false; }
    try {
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
    } finally { this.inScene = scene; }
  }

  center(row: number, text: string, style?: Style): void {
    this.text((this.columns - cellsIn(text)) / 2, row, text, style);
  }

  /** Each pixel as the two colors of its cell show it. */
  shown(): Uint32Array {
    const made = this.pixels.slice(); const e = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let row = 0; row < this.lines; row++) for (let column = 0; column < this.cols; column++) {
      const at = (n: number) => (row * 4 + (n >> 1)) * this.width + column * 2 + (n & 1);
      const k = [0, 0, 0, 0, 0, 0, 0, 0];
      for (let n = 0; n < 8; n++) { e[n] = this.pixels[at(n)]!; k[n] = this.kinds[at(n)]!; }
      const { mask: exact, ink, paper } = k.includes(LINE) ? closed(e, k) : twoOf(e, this.behind[row * 4]!);
      const mask = this.isSimple ? LARGER[exact]! : exact;
      for (let n = 0; n < 8; n++) made[at(n)] = mask & (1 << n) ? ink : paper;
    }
    return made;
  }

  /** The color of a cell with text, where the text has none behind it. */
  private meanAt(corner: number): Color {
    return mean(Array.from({ length: 8 }, (_, n) => this.pixels[corner + (n >> 1) * this.width + (n & 1)]!), 255);
  }

  /** What the pixels and kinds of each cell were in the last picture, and what came of them. */
  private last?: { pixels: Uint32Array; kinds: Uint8Array; masks: Uint8Array; inks: Uint32Array; papers: Uint32Array };

  /** What to send to the terminal for this picture; nothing where it is as before. */
  draw(): Uint8Array | undefined {
    const { width, cols, lines, pixels, kinds, signs, sent, bytes } = this;
    const last = (this.last ??= { pixels: new Uint32Array(pixels.length).fill(0xffffffff), kinds: new Uint8Array(kinds.length), masks: new Uint8Array(cols * lines), inks: new Uint32Array(cols * lines), papers: new Uint32Array(cols * lines) });
    bytes.length = 0;
    bytes.text(BEGIN);
    const empty = bytes.length;
    const was = last.pixels, wasKind = last.kinds;
    let front = -1, back = -1, bold = 0, next = -1;
    const e = [0, 0, 0, 0, 0, 0, 0, 0], k = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let row = 0, at = 0; row < lines; row++) {
      next = -1;
      for (let column = 0; column < cols; column++, at++) {
        const text = signs[at]!;
        const isPicture = text === "";
        let same = true, hasLine = false;
        const corner = row * 4 * width + column * 2;
        for (let from = corner, n = 0; n < 4; n++, from += width) {
          if (pixels[from] !== was[from] || pixels[from + 1] !== was[from + 1] || kinds[from] !== wasKind[from] || kinds[from + 1] !== wasKind[from + 1]) { same = false; break; }
        }
        if (!same) {
          for (let from = corner, n = 0; n < 8; from += width, n += 2) {
            e[n] = was[from] = pixels[from]!; e[n + 1] = was[from + 1] = pixels[from + 1]!;
            k[n] = wasKind[from] = kinds[from]!; k[n + 1] = wasKind[from + 1] = kinds[from + 1]!;
            if (k[n] === LINE || k[n + 1] === LINE) hasLine = true;
          }
          const made = hasLine ? closed(e, k) : twoOf(e, this.behind[row * 4]!);
          last.masks[at] = this.isSimple ? LARGER[made.mask]! : made.mask; last.inks[at] = made.ink; last.papers[at] = made.paper;
        }
        let mask = isPicture ? last.masks[at]! : 0;
        let ink: Color = isPicture ? last.inks[at]! : this.colors[at]!;
        let paper: Color = isPicture ? last.papers[at]! : this.backs[at]! >= 0 ? this.backs[at]! : this.meanAt(corner);
        if (isPicture && mask === 255) { mask = 0; paper = ink; }
        if (isPicture && mask === 0) ink = paper;
        const strong = isPicture ? 0 : this.bold[at]!;
        const sign = isPicture ? OCTANTS[mask]! : text;
        // What differs too little to be seen stays as it is.
        if (sent.signs[at] === sign && isLike(sent.inks[at]!, ink) && isLike(sent.papers[at]!, paper) && sent.bold[at] === strong) continue;
        sent.signs[at] = sign;
        sent.bold[at] = strong;
        if (text === COVERED) { sent.inks[at] = ink; sent.papers[at] = paper; continue; }
        // One that looks like the color that is set needs no other.
        if (front >= 0 && isLike(ink, front)) ink = front;
        if (back >= 0 && isLike(paper, back)) paper = back;
        const plain = sign === " ";
        if (plain) ink = paper;
        sent.inks[at] = ink; sent.papers[at] = paper;
        bytes.reserve(CELL);
        if (next < 0) bytes.place(row, column);
        else if (next !== at) bytes.skip(at - next);
        next = column + 1 < cols && (isPicture || cellsOf(sign) === 1) ? at + 1 : -1;
        if (strong !== bold) bytes.bold((bold = strong) === 1);
        const inks = !plain && ink !== front;
        bytes.colors(inks ? ink : -1, paper !== back ? paper : -1);
        if (inks) front = ink;
        back = paper;
        bytes.sign(sign.codePointAt(0)!);
      }
    }
    if (bytes.length === empty) return undefined;
    // At once, so that no half a picture shows.
    bytes.text(END);
    return bytes.taken();
  }
}
