// New Fork: warm air, a gorilla with its barrels, and steel with lunch on it.

import { art, moonlit, once, place, type Art } from "../art";
import type { Color } from "../canvas";
import { SMALLSTAR, stamp, tone } from "../figures";
import { chance, within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const FUR = 0x54403c;
const SKIN = 0xc99a78;
/** 32 wide, with its arms down, or up with something over its head. */
const gorilla = (lifts: boolean): Art => once(`gorilla ${lifts}`, () => art(32, 32, (pen) => {
  pen.oval(11, 28, 4, 3.6, FUR).oval(21, 28, 4, 3.6, FUR).oval(9.6, 30.4, 4, 1.8, SKIN).oval(22.4, 30.4, 4, 1.8, SKIN);
  for (const side of [-1, 1]) {
    const at = (dx: number, dy: number) => [16 + side * dx, dy] as const;
    if (lifts) pen.face([at(6, 15), at(11, 13), at(14, 2), at(10, 2)], FUR).oval(16 + side * 12, 2.4, 2.6, 2.4, SKIN);
    else pen.face([at(7, 12), at(12, 13), at(15, 20), at(14.4, 26), at(10.4, 26), at(10, 20)], FUR).oval(16 + side * 12.6, 27, 2.6, 2.2, SKIN);
  }
  pen.oval(16, 19.4, 9.6, 8.6, FUR).oval(16, 21, 5.6, 5.8, 0x7a5f54).line(16, 17, 16, 24, 0x5f4840);
  pen.oval(16, 8.4, 6.6, 6, FUR).oval(16, 9.4, 5, 3.6, SKIN).oval(16, 12, 5.4, 2.6, SKIN).face([[10, 7], [22, 7], [21, 5.4], [11, 5.4]], 0x3a2a2c, true);
  pen.box(12, 8, 3, 2, 0xffffff, true).box(18, 8, 3, 2, 0xffffff, true).dot(13, 9, 0x15121f).dot(18, 9, 0x15121f).dot(15, 11, 0x5a3a34).dot(17, 11, 0x5a3a34).line(13, 13, 19, 13, 0x8a2f34);
}));

export const drawGorilla: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { bottom } = sidesOf(view, bar, x, y);
  // Between two barrels it drums, and has one over its head before it throws.
  const lifts = (bar.phase ?? 0) < 0.4;
  const jumps = !lifts && Math.floor(time * 6) % 2 === 0 ? 2 : 0;
  const top = bottom - 31 - jumps;
  canvas.figure(() => place(canvas, gorilla(lifts), x - 16, top, moonlit(view.light.night)));
  if (lifts) canvas.figure(() => drawBarrel(view, x, top - 3));
  const hurt = bar.hurt ?? 0;
  for (let n = 0; n < hurt; n++) if (Math.floor(time * 8 + n) % 2 === 0) stamp(canvas, x - 10 + n * 6, top - 9, SMALLSTAR.rows, SMALLSTAR.inks);
};

export function drawBarrel({ canvas, scale, time }: View, x: number, y: number): void {
  const size = Math.max(4, 1.9 * scale);
  const turn = time * 9;
  for (let dy = -Math.ceil(size); dy <= size; dy++) for (let dx = -Math.ceil(size); dx <= size; dx++) {
    const far = (dx * dx + dy * dy) / (size * size);
    if (far > 1) continue;
    const across = dx * Math.cos(turn) + dy * Math.sin(turn);
    canvas.set(x + dx, y + dy, far > 0.66 ? 0x8f98ac : Math.abs(across) < 0.8 || Math.abs(Math.abs(across) - size * 0.45) < 0.5 ? 0x8a5426 : tone(0xd8924a, -dx * 0.5 - dy > size * 0.3 ? 0.9 : 0));
  }
}

const WORKERS = [0x4f86d0, 0xc8553f, 0x7fa84f, 0xb09a5a, 0x7a86a8] as const;
const RUST = 0xc8543a;


/** One of those who sit up there and eat. */
const worker = (coat: Color, swings: number): Art => once(`worker ${coat} ${swings}`, () => art(9, 17, (pen) => {
  pen.box(2, 6, 5, 6, coat).oval(4.5, 3.6, 2.4, 2.4, 0xe8b890).box(1, 1, 7, 2, 0xffc93c).line(3, 0, 5, 0, 0xffc93c).box(0, 8, 3, 2, 0xf0dcb0, true);
  pen.line(3, 12, 3 - swings, 16, 0x3f4866, 1).line(5, 12, 5 + swings, 16, 0x3f4866, 1).dot(2 - swings, 16, 0x2f2430).dot(6 + swings, 16, 0x2f2430);
}));

export const drawGirder: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  for (const side of [left + 4, right - 4]) for (let row = 0; row < top; row++) canvas.set(Math.round(side + ((x - side) * (top - row)) / Math.max(60, top)), row, 0x2b3040, 0.9);
  canvas.figure(() => {
    for (let column = left; column <= right; column++) for (let row = top; row <= bottom; row++) {
      const edge = row < top + 2 || row > bottom - 2;
      const along = within(column - left, 14);
      const web = Math.abs(along - 7) < 1.6 + Math.abs(row - (top + bottom) / 2) * 0.3;
      canvas.set(column, row, edge ? tone(RUST, row === top ? 1.4 : row > bottom - 2 ? -1.4 : 0) : along === 0 ? tone(RUST, 0.8) : web ? tone(RUST, -0.8) : tone(RUST, -2.6));
    }
    const apart = Math.max(11, Math.floor((right - left) / 5));
    for (let at = left + 5, n = 0; at < right - 8; at += apart, n++) place(canvas, worker(WORKERS[n % WORKERS.length]!, Math.floor(time * 2 + n * 0.7) % 2), at, top - 12);
  });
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
