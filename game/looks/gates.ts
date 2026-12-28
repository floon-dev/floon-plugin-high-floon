// Parse: gates of brackets, each kind in its color.

import { mix, shade, type Color } from "../canvas";
import { PAIRS } from "../rules/gates";
import { sidesOf, type DrawBar } from "./bars";

const COLORS: { readonly [sign: string]: Color } = { "{": 0xffd24a, "}": 0xffd24a, "(": 0x5fd3ff, ")": 0x5fd3ff, "[": 0xff7fc0, "]": 0xff7fc0 };
const PANEL = 0x1f2433;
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
    for (let column = left; column <= right; column++) canvas.column(column, top, bottom, column === left || column === right ? 0x4a5470 : PANEL);
    for (let row = top + 1; row < bottom; row += 2) canvas.set(left + 1 + (row % 3), row, [0xc792ea, 0x82aaff, 0xc3e88d][row % 3]!);
    for (let column = left; column <= right; column++) for (const row of [top, bottom]) canvas.set(column, row, 0x8a96b8);
    return;
  }
  const color = COLORS[bar.sign]!;
  const closed = !bar.rests;
  for (let row = top + 1; row < bottom; row++) {
    if (closed) for (let column = left; column <= right; column++) canvas.set(column, row, (column + row + Math.floor(time * 9)) % 4 < 2 ? 0xff4a4a : 0x5a1420, 0.85);
    else if (within3(row, time)) canvas.set(x, row, color, 0.5);
  }
  if (bar.done) return;
  // The sign, large enough to be read in time, beside the gate.
  const opens = PAIRS[bar.sign] !== undefined;
  const rows = SIGNS[opens ? bar.sign : OPENS[bar.sign]!]!;
  const wide = rows[0]!.length;
  // Half as large where the window is small.
  const large = view.scale > 0.7 ? 2 : 1;
  const at = { x: left - wide * large - 4, y: Math.round((top + bottom - rows.length * large) / 2) };
  for (let row = -large; row < (rows.length + 1) * large; row++) for (let column = -large; column < (wide + 1) * large; column++) canvas.set(at.x + column, at.y + row, PANEL, 0.82);
  for (let row = 0; row < rows.length * large; row++) {
    for (let column = 0; column < wide * large; column++) {
      const across = Math.floor(column / large);
      const from = opens ? across : wide - 1 - across;
      if (rows[Math.floor(row / large)]![from] === "#") canvas.set(at.x + column, at.y + row, row < (rows.length * large) / 2 ? mix(color, 0xffffff, 0.35) : shade(color, 0.95));
    }
  }
};

function within3(row: number, time: number): boolean {
  return (row + Math.floor(time * 14)) % 6 < 2;
}
