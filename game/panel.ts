// Text over the picture: a box in the middle, and the colors all of it has.

import type { Agent } from "../status";
import type { Canvas, Color } from "./canvas";
import { cellsIn } from "./words";

export const GOLD = 0xffd84a;
export const DIM = 0xb9c2d6;
export const GOOD = 0x9cf0b0;
/** Behind short texts right over the picture. */
export const NAVY = 0x1b2540;

const COLORS: { [name: string]: Color } = {
  Claude: 0xe08a63, Codex: 0x7fd6c2, OpenCode: 0xf0c15a, Antigravity: 0x86a8ff,
};

export function colorOf({ name }: Agent): Color {
  return COLORS[name] ?? 0xffffff;
}

export interface Line {
  text: string;
  color?: Color;
  bold?: boolean;
}

/** Text in a box in the middle, as many lines as there is room for. */
export function panel(canvas: Canvas, all: readonly Line[]): void {
  let lines = all;
  // In a low window without the empty lines.
  if (lines.length + 4 > canvas.rows) lines = lines.filter(({ text }) => text !== "");
  lines = lines.slice(0, canvas.rows - 4);
  const wide = Math.min(canvas.columns - 2, Math.max(34, ...lines.map(({ text }) => cellsIn(text) + 6)));
  const left = Math.floor((canvas.columns - wide) / 2);
  const top = Math.max(1, Math.floor((canvas.rows - lines.length - 2) / 2));
  const back = 0x18213a;
  // Of whole cells: half ones would show thin lines at its edge.
  for (let y = top * 2; y < (top + lines.length + 2) * 2; y++) for (let x = left; x < left + wide; x++) canvas.set(x, y, back);
  for (let row = top; row < top + lines.length + 2; row++) canvas.text(left, row, " ".repeat(wide), { back });
  lines.forEach(({ text, color, bold }, n) => canvas.center(top + 1 + n, text, { color, bold, back }));
}

/** A dark row, for text on it. */
export function darken(canvas: Canvas, row: number): void {
  for (let x = 0; x < canvas.width; x++) canvas.column(x, row * 2, row * 2 + 1, 0x0b1020, 0.62);
}
