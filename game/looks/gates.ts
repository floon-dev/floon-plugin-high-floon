// Parse: gates of brackets, each kind in its color.

import { mix, shade, type Color } from "../canvas";
import { PAIRS } from "../rules/gates";
import { chance, smooth } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const COLORS: { readonly [sign: string]: Color } = { "{": 0xffd24a, "}": 0xffd24a, "(": 0x5fd3ff, ")": 0x5fd3ff, "[": 0xff7fc0, "]": 0xff7fc0 };
const PANEL = 0x1f2433;
const CODE = [0xc792ea, 0x82aaff, 0xc3e88d, 0xffcb6b] as const;
const SIGNS: { readonly [sign: string]: readonly string[] } = {
  "{": ["..##", ".#..", ".#..", ".#..", "#...", ".#..", ".#..", ".#..", "..##"],
  "(": ["..#", ".#.", "#..", "#..", "#..", "#..", "#..", ".#.", "..#"],
  "[": ["###", "#..", "#..", "#..", "#..", "#..", "#..", "#..", "###"],
};
const OPENS = Object.fromEntries(Object.entries(PAIRS).map(([open, close]) => [close, open]));

export const drawGate: DrawBar = (view, bar, x, y) => {
  const { canvas, time, flight } = view;
  const sides = sidesOf(view, bar, x, y);
  const { left, right } = sides;
  const [top, bottom] = [Math.max(0, sides.top), Math.min(sides.bottom, view.y(flight.course.ground(bar.x)))];
  if (bar.sign === undefined) {
    // A piece of an editor, with code in it.
    canvas.figure(() => {
      for (let row = top; row <= bottom; row++) for (let column = left; column <= right; column++) {
        const edge = column < left + 2 || column > right - 2 || row < top + 2 || row > bottom - 2;
        canvas.set(column, row, edge ? (column < left + 1 || row < top + 1 ? 0xa3aed0 : 0x66718f) : PANEL);
      }
      for (let row = top + 4, n = 0; row < bottom - 3; row += 4, n++) {
        const from = left + 3 + 2 * Math.floor(chance(n, bar.x) * 2);
        const long = 2 + Math.floor(chance(n, bar.x + 1) * (right - left - 6));
        for (let dx = 0; dx < long && from + dx < right - 2; dx++) for (const thick of [0, 1]) canvas.set(from + dx, row + thick, CODE[n % CODE.length]!);
      }
    });
    return;
  }
  const color = COLORS[bar.sign]!;
  const closed = !bar.rests;
  for (let row = top + 1; row < bottom; row++) {
    if (closed) for (let column = left; column <= right; column++) canvas.set(column, row, (column + row + Math.floor(time * 18)) % 8 < 4 ? 0xff4a4a : 0x5a1420, 0.85);
    else if (within3(row, time)) for (const dx of [0, 1]) canvas.set(x + dx, row, color, 0.6);
  }
  if (bar.done) return;
  // The sign, large enough to be read in time, beside the gate.
  const opens = PAIRS[bar.sign] !== undefined;
  const small = SIGNS[opens ? bar.sign : OPENS[bar.sign]!]!;
  const rows = smooth(opens ? small : small.map((row) => [...row].reverse().join("")));
  const wide = rows[0]!.length;
  // Half as large where the window is small.
  const large = view.scale > 1.4 ? 2 : 1;
  const at = { x: left - wide * large - 8, y: Math.round((top + bottom - rows.length * large) / 2) };
  canvas.figure(() => {
    for (let row = -3; row < rows.length * large + 3; row++) for (let column = -4; column < wide * large + 4; column++) canvas.set(at.x + column, at.y + row, row < -1 || column < -2 ? 0x59648a : PANEL);
    for (let row = 0; row < rows.length * large; row++) for (let column = 0; column < wide * large; column++) {
      if (rows[Math.floor(row / large)]![Math.floor(column / large)] === "#") canvas.set(at.x + column, at.y + row, row < (rows.length * large) / 2 ? mix(color, 0xffffff, 0.35) : shade(color, 0.95));
    }
  });
};

function within3(row: number, time: number): boolean {
  return (row + Math.floor(time * 28)) % 12 < 4;
}
