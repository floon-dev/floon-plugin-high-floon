// A cell of the terminal has two colors and one sign. These find the ones that
// show its eight pixels best: two beside each other, four above each other.

import type { Color } from "./canvas";
import { INSIDE, LINE, NONE } from "./outline";

/** Where the ink is, a bit for each pixel, and the two colors. */
export interface Cell {
  mask: number;
  ink: Color;
  paper: Color;
}

/** Colors this near to each other look the same. */
const ALIKE = 7;

/** Those that Unicode had before; the others follow each other from `NEW` on. */
const KNOWN: { [mask: number]: number } = {
  0: 0x20, 1: 0x1cea8, 2: 0x1ceab, 3: 0x1fb82, 5: 0x2598, 0x0a: 0x259d, 0x0f: 0x2580, 0x14: 0x1fbe6, 0x28: 0x1fbe7, 0x3f: 0x1fb85, 0x40: 0x1cea3, 0x50: 0x2596, 0x55: 0x258c,
  0x5a: 0x259e, 0x5f: 0x259b, 0x80: 0x1cea0, 0xa0: 0x2597, 0xa5: 0x259a, 0xaa: 0x2590, 0xaf: 0x259c, 0xc0: 0x2582, 0xf0: 0x2584, 0xf5: 0x2599, 0xfa: 0x259f, 0xfc: 0x2586, 0xff: 0x2588,
};
const NEW = 0x1cd00;
let following = NEW;
/** The sign for each way to fill eight squares: a bit for each, from left to right and from above to below. */
export const OCTANTS: readonly string[] = Array.from({ length: 256 }, (_, mask) => String.fromCodePoint(KNOWN[mask] ?? following++));

/** The two squares above each other that make one of four. */
const PAIRS = [0x05, 0x0a, 0x50, 0xa0] as const;
/**
 * For terminals without the small squares: only what four squares can show,
 * which every terminal has. Half of one counts as ink, so that lines stay.
 */
export const LARGER: readonly number[] = OCTANTS.map((_, mask) => PAIRS.reduce((all, pair) => (mask & pair ? all | pair : all), 0));

export function mean(e: number[], mask: number): Color {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < 8; i++) if (mask & (1 << i)) { r += e[i]! >> 16; g += (e[i]! >> 8) & 255; b += e[i]! & 255; n++; }
  return n === 0 ? 0 : (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n);
}
/**
 * The two of its own colors that lose the least, and where each is. They are
 * not blended: where three meet, that would leave a smear around a figure.
 */
export function twoOf(e: number[], sky: Color): Cell {
  const own: number[] = []; const many: number[] = [];
  for (const c of e) { const n = own.indexOf(c); if (n < 0) { own.push(c); many.push(1); } else many[n]!++; }
  if (own.length === 1) return { mask: 0, ink: 0, paper: own[0]! };
  let least = Infinity, a = own[0]!, b = own[1]!;
  for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) {
    let lost = 0;
    for (let n = 0; n < own.length && lost < least; n++) if (n !== i && n !== j) lost += many[n]! * Math.min(apart(own[n]!, own[i]!), apart(own[n]!, own[j]!));
    if (lost < least) { least = lost; a = own[i]!; b = own[j]!; }
  }
  let mask = 0;
  for (let n = 0; n < 8; n++) if (apart(e[n]!, a) < apart(e[n]!, b)) mask |= 1 << n;
  // The terminal fills the paper up to the cell's edge, but leaves a faint
  // line around ink: so the color of more pixels is the paper.
  let inks = 0;
  for (let n = mask; n > 0; n >>= 1) inks += n & 1;
  return a === sky || (b !== sky && inks > 4) ? { mask: 255 & ~mask, ink: b, paper: a } : { mask, ink: a, paper: b };
}

/** The color of the most pixels of a kind, or the one nearest to the others. */
function mostOf(e: number[], k: number[], kind: number): Color {
  let best = 0, least = Infinity;
  for (let i = 0; i < 8; i++) if (k[i] === kind) {
    let lost = 0;
    for (let n = 0; n < 8; n++) if (k[n] === kind) lost += apart(e[n]!, e[i]!);
    if (lost < least) { least = lost; best = e[i]!; }
  }
  return best;
}

/**
 * Where a line runs through a cell, it stays closed: what is behind never
 * shows within a figure, nor the figure outside of its line. Of these two the
 * one with fewer pixels becomes part of the line.
 */
export function closed(e: number[], k: number[]): Cell {
  let behind = 0, inside = 0;
  for (const kind of k) if (kind === NONE) behind++; else if (kind === INSIDE) inside++;
  const line = mostOf(e, k, LINE);
  const keeps = behind > inside ? NONE : INSIDE;
  const paper = behind + inside === 0 ? line : mostOf(e, k, keeps);
  let mask = 0;
  for (let n = 0; n < 8; n++) if (k[n] !== keeps) mask |= 1 << n;
  return { mask, ink: line, paper };
}

export function isLike(a: Color, b: Color): boolean {
  return a === b || apart(a, b) <= ALIKE;
}

/** How different two colors are. */
export function apart(a: Color, b: Color): number {
  return Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
}
