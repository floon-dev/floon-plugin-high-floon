// What is sent to the terminal, as bytes in one piece of memory that is used
// again for each picture: texts for each cell would be garbage, and to clear
// that away takes time in the middle of a flight.

import type { Color } from "./canvas";

/** The most one cell takes: a place, both colors, bold and a sign. */
export const CELL = 96;

const ESCAPE = 0x1b;
const BRACKET = 0x5b;
const SEMICOLON = 0x3b;
const encoder = new TextEncoder();

export class Bytes {
  private kept = new Uint8Array(1 << 16);
  length = 0;

  /** Sees to it that `more` have room. */
  reserve(more: number): void {
    if (this.length + more <= this.kept.length) return;
    const larger = new Uint8Array(Math.max(this.kept.length * 2, this.length + more));
    larger.set(this.kept);
    this.kept = larger;
  }

  /** A copy of all: the memory is used again. */
  taken(): Uint8Array {
    return this.kept.slice(0, this.length);
  }

  text(text: string): void {
    this.reserve(text.length * 3);
    this.length += encoder.encodeInto(text, this.kept.subarray(this.length)).written;
  }

  // For all of these there has to be room.

  /** One sign, in UTF-8. */
  sign(code: number): void {
    const { kept } = this;
    if (code < 0x80) {
      kept[this.length++] = code;
      return;
    }
    if (code < 0x800) kept[this.length++] = 0xc0 | (code >> 6);
    else {
      if (code < 0x10000) kept[this.length++] = 0xe0 | (code >> 12);
      else {
        kept[this.length++] = 0xf0 | (code >> 18);
        kept[this.length++] = 0x80 | ((code >> 12) & 63);
      }
      kept[this.length++] = 0x80 | ((code >> 6) & 63);
    }
    kept[this.length++] = 0x80 | (code & 63);
  }

  /** The next sign goes there, counted from 0. */
  place(row: number, column: number): void {
    this.begin();
    this.number(row + 1);
    this.kept[this.length++] = SEMICOLON;
    this.number(column + 1);
    this.kept[this.length++] = 0x48;
  }

  /** The next sign goes so many cells farther right. */
  skip(cells: number): void {
    this.begin();
    if (cells > 1) this.number(cells);
    this.kept[this.length++] = 0x43;
  }

  bold(on: boolean): void {
    this.begin();
    this.number(on ? 1 : 22);
    this.kept[this.length++] = 0x6d;
  }

  /** Sets the color of signs, the one behind them, or both; -1 leaves it. */
  colors(ink: Color, paper: Color): void {
    if (ink < 0 && paper < 0) return;
    this.begin();
    if (ink >= 0) this.color(38, ink);
    if (ink >= 0 && paper >= 0) this.kept[this.length++] = SEMICOLON;
    if (paper >= 0) this.color(48, paper);
    this.kept[this.length++] = 0x6d;
  }

  private begin(): void {
    this.kept[this.length++] = ESCAPE;
    this.kept[this.length++] = BRACKET;
  }

  private color(which: number, color: Color): void {
    this.number(which);
    this.kept[this.length++] = SEMICOLON;
    this.number(2);
    for (let shift = 16; shift >= 0; shift -= 8) {
      this.kept[this.length++] = SEMICOLON;
      this.number((color >> shift) & 255);
    }
  }

  /** Up to 9999. */
  private number(value: number): void {
    const { kept } = this;
    if (value >= 1000) kept[this.length++] = 48 + Math.floor(value / 1000);
    if (value >= 100) kept[this.length++] = 48 + (Math.floor(value / 100) % 10);
    if (value >= 10) kept[this.length++] = 48 + (Math.floor(value / 10) % 10);
    kept[this.length++] = 48 + (value % 10);
  }
}
