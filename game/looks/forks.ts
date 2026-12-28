// Merge Canyon: the rock where the way splits, with a sign to each side.

import { shade } from "../canvas";
import { chance } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const STRATA = [0xc4683e, 0xb5583a, 0xd47a4c, 0xa94f30] as const;

export const drawDivider: DrawBar = (view, bar, x, y) => {
  const { canvas, scale } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const middle = (top + bottom) / 2;
  const nose = Math.max(2, Math.round((bottom - top) * 0.45));
  for (let column = Math.max(0, left); column <= Math.min(canvas.width - 1, right); column++) {
    const end = Math.min(1, (Math.min(column - left, right - column) + 1) / nose);
    const high = Math.round(((bottom - top) / 2) * Math.sqrt(end)) + (chance(Math.floor((column - x) / 3), 91) < 0.3 ? 1 : 0);
    for (let row = Math.round(middle) - high; row <= middle + high; row++) canvas.set(column, row, STRATA[Math.floor((row + 200) / (1.6 * scale)) % 4]!);
    canvas.set(column, Math.round(middle) - high, 0xf0a878);
    canvas.set(column, Math.round(middle) + high, shade(0x9a4a2c, 0.6));
  }
  if (bar.sign === undefined) return;
  const at = left + nose + 1;
  if (at < 1 || at + 12 > canvas.columns) return;
  const up = bar.sign === "up";
  const row = Math.floor(middle / 2);
  canvas.text(at, row - 1, up ? " ↑ ours   " : " ↑ theirs ", { color: 0xffffff, back: up ? 0x2f7f4e : 0xb8403a, bold: true });
  canvas.text(at, row + 1, up ? " ↓ theirs " : " ↓ ours   ", { color: 0xffffff, back: up ? 0xb8403a : 0x2f7f4e, bold: true });
};
