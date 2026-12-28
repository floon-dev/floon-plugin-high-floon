// Port 8080: containers on their ropes, and rollers.

import { mix, shade } from "../canvas";
import { CRANE } from "../rules/dock";
import { chance } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const PAINTS = [0xd9533c, 0x2f8f6a, 0xe0a030, 0x3f7fc4, 0x9a5ab0] as const;

export const drawLoad: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const paint = PAINTS[Math.floor(bar.home!.x) % PAINTS.length]!;
  // Four ropes come together, and one goes up to the crane.
  const [hookX, hookY] = [x + Math.round((view.x(bar.home!.x) - x) * 0.2), top - 7];
  const up = { x: view.x(bar.home!.x), y: view.y(CRANE.y) };
  const steps = Math.max(1, hookY - up.y);
  for (let n = 0; n <= steps; n++) canvas.set(Math.round(hookX + ((up.x - hookX) * n) / steps), hookY - n, 0x39424f);
  for (let n = 0; n <= 7; n++) for (const side of [left + 1, right - 1]) canvas.set(Math.round(hookX + ((side - hookX) * n) / 7), hookY + n, 0x39424f);
  canvas.set(hookX, hookY, 0xffc83c);
  canvas.set(hookX + 1, hookY, 0xffc83c);
  const hurt = bar.hurt ?? 0;
  for (let row = top; row <= bottom; row++) {
    for (let column = left; column <= right; column++) {
      const edge = row === top || row === bottom || column === left || column === right;
      canvas.set(column, row, hurt > 0 && chance(column, row) < hurt * 0.12 ? 0x2b2020 : shade(paint, edge ? 0.6 : (column - left) % 3 === 0 ? 0.8 : 1.08));
    }
  }
  const text = "docker";
  const row = Math.floor(y / 2);
  if (right - left > text.length + 2 && x > 4 && x + 4 < canvas.columns) canvas.text(x - 3, row, text, { color: 0xffffff, back: shade(paint, 0.8), bold: true });
};

export const drawRoller: DrawBar = (view, bar, x, y) => {
  const { canvas, across, time } = view;
  const { top } = sidesOf(view, bar, x, y);
  const [before, after] = [Math.round(bar.half * 1.5 * across), Math.round(bar.half * 2.8 * across)];
  const base = canvas.height - 1 - Math.round(3.5 * view.scale);
  for (let column = -before; column <= after; column++) {
    // Steep where it comes from, and long behind.
    const part = column < 0 ? 1 - (-column / before) ** 2.6 : (1 - column / after) ** 1.5;
    const crest = Math.round(base - (base - top) * Math.max(0, part));
    for (let row = crest; row < canvas.height; row++) {
      const deep = (row - crest) / Math.max(1, base - top);
      const line = Math.sin(row * 0.55 + column * 0.22 - time * 7) > 0.72;
      canvas.set(x + column, row, mix(line ? 0x8fe0ee : 0x3fb0cc, 0x135a80, Math.min(1, deep * 1.15)), 0.96);
    }
    for (let row = 0; row < 3; row++) if (chance(column + Math.floor(time * 9), row) < 0.85 - row * 0.25) canvas.set(x + column, crest + row, 0xffffff);
  }
  // The crest breaks over, and spray flies.
  for (let n = 0; n < 9; n++) canvas.set(x - before + n - 1, top + 2 + Math.round((9 - n) * 0.5), 0xffffff, 0.95);
  for (let n = 0; n < 12; n++) canvas.set(x - Math.round(chance(n, 3) * before * 1.4), top - Math.round(((time * 2 + chance(n, 4)) % 1) * 7), 0xe9fbff, 0.8);
};
