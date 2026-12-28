// Port 8080: containers on their ropes, and rollers.

import { shade } from "../canvas";
import { CRANE } from "../rules/dock";
import { chance } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const PAINTS = [0xd9533c, 0x2f8f6a, 0xe0a030, 0x3f7fc4, 0x9a5ab0] as const;

export const drawLoad: DrawBar = (view, bar, x, y) => {
  view.canvas.figure(() => paintLoad(view, bar, x, y));
};

const paintLoad: DrawBar = (view, bar, x, y) => {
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
  const { canvas } = view;
  canvas.figure(() => paintRoller(view, bar, x, y), { line: 0x0d2350, strong: 0.85 });
  const { top } = sidesOf(view, bar, x, y);
  const { time } = view;
  // Spray.
  for (let n = 0; n < 14; n++) {
    const [dx, dy] = [-Math.round(chance(n, 3) * 30) + 4, -Math.round(((time * 1.6 + chance(n, 4)) % 1) * 15) - 2];
    for (const [a, b] of n % 3 === 0 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]]) canvas.set(x + dx + a!, top + dy + b!, 0xffffff);
  }
};

const WATER = [0xc8f4f4, 0x6fd3e0, 0x37a6cc, 0x2380b4, 0x1a5f97, 0x15467c] as const;
const paintRoller: DrawBar = (view, bar, x, y) => {
  const { canvas, across, time } = view;
  const { top } = sidesOf(view, bar, x, y);
  const [before, after] = [Math.round(bar.half * 1.5 * across), Math.round(bar.half * 2.8 * across)];
  const base = canvas.height - 1 - Math.round(3.5 * view.scale);
  const crestAt = (column: number) => {
    const part = column < 0 ? 1 - (-column / before) ** 2.6 : (1 - column / after) ** 1.5;
    return Math.round(base - (base - top) * Math.max(0, part));
  };
  const high = Math.max(1, base - top);
  for (let column = -before; column <= after; column++) {
    const crest = crestAt(column);
    for (let row = crest; row < canvas.height; row++) {
      // Bands that follow its back, as if they were pulled up by it.
      const along = (row - top) / high;
      const inside = column < 0 ? (column + before * Math.min(1, along) ** 0.38) / before : (after * (1 - (1 - Math.min(1, along)) ** 0.667) - column) / after;
      const line = inside * 7.5 + along * 1.6 + Math.sin(row * 0.16 - time * 5) * 0.35;
      const step = line < 1 ? 1 : line < 2.1 ? 2 : line < 2.6 ? 1 : line < 4 ? 3 : line < 4.4 ? 2 : line < 6 ? 4 : 5;
      canvas.set(x + column, row, WATER[step]!);
    }
  }
  // Foam along its back, in clots.
  const foam = (cx: number, cy: number, size: number) => {
    for (let dy = -Math.ceil(size); dy <= size; dy++) for (let dx = -Math.ceil(size); dx <= size; dx++) {
      if (Math.hypot(dx, dy) > size + 0.2) continue;
      canvas.set(cx + dx, cy + dy, dy > size * 0.35 || dx > size * 0.6 ? 0xb9e2f2 : 0xffffff);
    }
  };
  for (let column = 3; column <= after; column += 4) foam(x + column, crestAt(column) + 1, 1.4 + 1.3 * chance(column, Math.floor(time * 6)));
  for (let column = -before + 2; column < 0; column += 3) foam(x + column, crestAt(column) + 1, 1.1 + 0.8 * chance(column, 7));
  // It breaks over: a claw of foam with its fingers.
  const claw = [[2, 0, 4], [-3, -1, 4.4], [-8, 0, 4], [-13, 3, 3.5], [-17, 7, 3], [-19, 11, 2.3], [-20, 15, 1.6]] as const;
  for (const [dx, dy, size] of claw) foam(x + dx, top + 3 + dy, size);
  for (const [dx, dy, size] of [[-4, 6, 2], [-5, 10, 1.4], [-10, 8, 1.8], [-11, 12, 1.2], [-15, 12, 1.3], [-16, 15, 0.8]] as const) foam(x + dx, top + 3 + dy + Math.round(Math.sin(time * 9 + dx)), size);
};
