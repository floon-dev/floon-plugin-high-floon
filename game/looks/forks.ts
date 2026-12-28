// Merge Canyon: the rock where the way splits, with a sign to each side.

import { tone } from "../figures";
import { chance } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const STRATA = [0xc4683e, 0xb5583a, 0xd47a4c, 0xa94f30] as const;

export const drawDivider: DrawBar = (view, bar, x, y) => {
  const { canvas, scale } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const middle = (top + bottom) / 2;
  const nose = Math.max(2, Math.round((bottom - top) * 0.45));
  canvas.figure(() => {
    for (let column = Math.max(0, left); column <= Math.min(canvas.width - 1, right); column++) {
      const end = Math.min(1, (Math.min(column - left, right - column) + 1) / nose);
      const high = Math.round(((bottom - top) / 2) * Math.sqrt(end)) + (chance(Math.floor((column - x) / 5), 91) < 0.3 ? 2 : 0);
      const [from, to] = [Math.round(middle) - high, Math.round(middle) + high];
      for (let row = from; row <= to; row++) {
        // Layers of stone that bend a little, with cracks across them.
        const layer = (row + 200 + Math.sin((column - x) / 9) * 2.4) / (1.9 * scale);
        const crack = chance(Math.floor((column - x) / 2) * 3 + Math.floor(layer) * 7, 92) < 0.1;
        const step = row < from + 2 ? 1.6 : row > to - 3 ? -2.2 : crack ? -1.6 : row > middle + high * 0.4 ? -1 : 0;
        canvas.set(column, row, tone(STRATA[Math.floor(layer) % 4]!, step));
      }
    }
  });
  if (bar.sign === undefined) return;
  const at = left + nose + 1;
  if (at < 1 || at + 12 > canvas.columns) return;
  const up = bar.sign === "up";
  const row = Math.floor(middle / 2);
  canvas.text(at, row - 1, up ? " ↑ ours   " : " ↑ theirs ", { color: 0xffffff, back: up ? 0x2f7f4e : 0xb8403a, bold: true });
  canvas.text(at, row + 1, up ? " ↓ theirs " : " ↓ ours   ", { color: 0xffffff, back: up ? 0xb8403a : 0x2f7f4e, bold: true });
};
