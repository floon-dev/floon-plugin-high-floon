// New Fork: warm air, a gorilla with its barrels, and steel with lunch on it.

import { chance, disc, sprite, within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const GORILLA = [
  "....kkkkk....", "...kkkkkkk...", "...kswkwsk...", "...ksssssk...", "..kksrrrskk..", ".kkkksssskkk.", "kkkkkkkkkkkkk",
  "kkkkgggggkkkk", "kk.kgggggk.kk", "kk.kgggggk.kk", "ss.kkkkkkk.ss", "...kkk.kkk...", "..ssss.ssss..",
];
const WAVES = ["k...........k", "kk.........kk"];
const FUR = { k: 0x3a2a24, s: 0xb98a68, w: 0xffffff, r: 0x8a2a2a, g: 0x5a4438 };

export const drawGorilla: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { bottom } = sidesOf(view, bar, x, y);
  const top = bottom - GORILLA.length + 1;
  // Between two barrels it drums, and has one over its head before it throws.
  const lifts = (bar.phase ?? 0) < 0.4;
  const jumps = !lifts && Math.floor(time * 6) % 2 === 0 ? 1 : 0;
  sprite(canvas, x - 6, top - jumps, GORILLA, FUR);
  if (lifts) {
    sprite(canvas, x - 6, top - 2, WAVES, FUR);
    drawBarrel(view, x, top - 5);
  }
  const hurt = bar.hurt ?? 0;
  for (let n = 0; n < hurt; n++) canvas.set(x - 4 + n * 2, top - 4, 0xffd24a, Math.floor(time * 8 + n) % 2 === 0 ? 1 : 0.4);
};

export function drawBarrel({ canvas, scale, time }: View, x: number, y: number): void {
  const size = Math.max(2, 1.9 * scale);
  disc(canvas, x, y, size, 0x8a5426, 1, 1);
  disc(canvas, x, y, size - 1, 0xc98440, 1, 1);
  const turn = time * 9;
  for (let n = -2; n <= 2; n++) canvas.set(Math.round(x + Math.cos(turn) * n * 0.8 * canvas.shape), Math.round(y + Math.sin(turn) * n * 0.8), 0x5a3214);
}

const WORKERS = [0x3f6fb0, 0xb04a3f, 0x6f8f4a, 0x9a8a5a, 0x4a5a6a] as const;

export const drawGirder: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  for (const side of [left + 2, right - 2]) for (let row = 0; row < top; row++) canvas.set(Math.round(side + ((x - side) * (top - row)) / Math.max(30, top)), row, 0x2b3040, 0.9);
  for (let column = left; column <= right; column++) {
    for (let row = top; row <= bottom; row++) canvas.set(column, row, row === top || row === bottom ? 0xd8643c : within(column + row, 5) < 2 ? 0xa84428 : 0x7a2f1c);
  }
  // They sit there and eat.
  const apart = Math.max(5, Math.floor((right - left) / 5));
  for (let at = left + 3, n = 0; at < right - 2; at += apart, n++) {
    canvas.set(at, top - 4, 0x4a3a30);
    canvas.set(at + 1, top - 4, 0x4a3a30);
    canvas.set(at, top - 3, 0xe8b890);
    canvas.set(at + 1, top - 3, 0xe8b890);
    for (const row of [top - 2, top - 1]) for (const dx of [0, 1]) canvas.set(at + dx, row, WORKERS[n % WORKERS.length]!);
    const swings = Math.floor(time * 2 + n * 0.7) % 2;
    canvas.set(at + swings, bottom + 1, 0x2b3040);
    canvas.set(at + swings, bottom + 2, 0x2b3040);
  }
};

/** Steam out of the grates, as high as one can see. */
export function drawDrafts(view: View): void {
  const { canvas, flight, time, y } = view;
  for (const { from, to } of flight.course.drafts) {
    const [left, right] = [view.x(from), view.x(to)];
    if (right < 0 || left > canvas.width) continue;
    const foot = y(flight.course.ground((from + to) / 2));
    for (let column = left; column <= right; column++) {
      const side = Math.min(1, Math.min(column - left, right - column) / 5);
      canvas.column(column, 0, foot, 0xffffff, 0.07 * side);
      if (column % 2 === 0) for (const row of [foot, foot + 1]) canvas.set(column, row, 0x15181f);
    }
    for (let n = 0; n < (right - left) * 1.3; n++) {
      const rises = within(time * (0.8 + chance(n, 93) * 0.7) + chance(n, 94), 1);
      const column = left + Math.round(chance(n, 95) * (right - left) + Math.sin(time * 3 + n) * 1.5);
      const row = Math.round(foot * (1 - rises));
      for (let long = 0; long < 5; long++) canvas.set(column, row + long, 0xffffff, 0.5 * (1 - long / 5) * (1 - rises * 0.7));
    }
  }
}
