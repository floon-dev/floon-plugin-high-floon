// What all screens are made of: boxes, keys, bars and medals.

import type { Agent } from "../../status";
import { mix, shade, type Canvas, type Color } from "../canvas";
import type { Key } from "../keys";
import type { Medal } from "../record";
import { cellsIn, cut } from "../words";

export const GOLD = 0xffd84a;
export const DIM = 0xb9c2d6;
export const FAINT = 0x7d89a6;
export const GOOD = 0x9cf0b0;
/** Behind short texts right over the picture. */
export const NAVY = 0x1b2540;
/** Inside a box, and its edge. */
export const BOX = 0x151d36;
export const EDGE = 0x46557f;
const EMPTY = 0x3b4668;

const COLORS: { [name: string]: Color } = {
  Claude: 0xe08a63, Codex: 0x7fd6c2, OpenCode: 0xf0c15a, Antigravity: 0x86a8ff,
};

export function colorOf({ name }: Agent): Color {
  return COLORS[name] ?? 0xffffff;
}

/** Bronze, silver and gold, and what each is for. */
export const MEDALS: { readonly [medal in Medal]: { color: Color; name: string; says: string } } = {
  1: { color: 0xd98d5a, name: "Bronze", says: "Arrived" },
  2: { color: 0xdfe6f2, name: "Silver", says: "Boss beaten" },
  3: { color: GOLD, name: "Gold", says: "No hit" },
};

export interface Area {
  x: number;
  row: number;
  wide: number;
  tall: number;
}

/** A box with a line around it; the text in it has no color behind of its own. */
export function box(canvas: Canvas, { x, row, wide, tall }: Area, { edge = EDGE, back = BOX, title = "" }: { edge?: Color; back?: Color; title?: string } = {}): void {
  fill(canvas, { x, row, wide, tall }, back);
  const line = { color: edge, back };
  canvas.text(x, row, `╭${"─".repeat(wide - 2)}╮`, line);
  for (let y = row + 1; y < row + tall - 1; y++) {
    canvas.text(x, y, "│", line);
    canvas.text(x + wide - 1, y, "│", line);
  }
  canvas.text(x, row + tall - 1, `╰${"─".repeat(wide - 2)}╯`, line);
  if (title) canvas.text(x + 2, row, ` ${title} `, { color: edge === EDGE ? DIM : edge, back, bold: true });
}

/** One color, over picture and text. */
export function fill(canvas: Canvas, { x, row, wide, tall }: Area, back: Color): void {
  for (let y = row * 2; y < (row + tall) * 2; y++) for (let at = x; at < x + wide; at++) canvas.set(at, y, back);
  for (let y = row; y < row + tall; y++) canvas.text(x, y, " ".repeat(wide), { back });
}

export interface Button {
  key: string;
  says: string;
  /** What most want now. */
  main?: boolean;
}

/** What a click on a key's name does. */
const PRESSES: { readonly [name: string]: Key } = { Space: "take", S: "down", E: "boost", Q: "quit", G: "picture", "A D": "right" };

/** A click on `area` is as good as the key with this name. */
export function pressable(canvas: Canvas, area: Area, name: string): void {
  const does = PRESSES[name];
  if (does) canvas.links.push({ ...area, does });
}

/** A key as it is on the keyboard; says how wide it is. */
export function key(canvas: Canvas, x: number, row: number, name: string, main = false): number {
  const text = ` ${name} `;
  canvas.text(x, row, text, { color: BOX, back: main ? GOLD : 0xc9d2e6, bold: true });
  return cellsIn(text);
}

/** A key's name in a list of them, that ends before `x`: one under the other, whole keys would melt together. */
export function keyName(canvas: Canvas, x: number, row: number, name: string, back = BOX): void {
  canvas.text(x - cellsIn(name), row, name, { color: 0xeccb91, back, bold: true });
}

function wideOf({ key, says }: Button): number {
  return cellsIn(key) + 3 + cellsIn(says);
}

/** Keys with what they do, side by side in the middle of `area`; in more rows where they have no room. Says how many. */
export function buttons(canvas: Canvas | undefined, { x, row, wide }: Omit<Area, "tall">, all: readonly Button[], back = BOX): number {
  // A little closer together, before one of them has a row to itself.
  const apart = all.reduce((sum, one) => sum + wideOf(one) + 3, -3) > wide ? 2 : 3;
  const rows: Button[][] = [[]];
  let used = -apart;
  for (const one of all) {
    if (used + apart + wideOf(one) > wide && rows.at(-1)!.length > 0) {
      rows.push([]);
      used = -apart;
    }
    rows.at(-1)!.push(one);
    used += apart + wideOf(one);
  }
  if (canvas) {
    rows.forEach((line, n) => {
      let at = x + Math.max(0, Math.floor((wide - line.reduce((sum, one) => sum + wideOf(one) + apart, -apart)) / 2));
      for (const one of line) {
        const cap = key(canvas, at, row + n, one.key, one.main);
        pressable(canvas, { x: at, row: row + n, wide: wideOf(one), tall: 1 }, one.key);
        canvas.text(at + cap + 1, row + n, one.says, { color: one.main ? 0xffffff : DIM, back, bold: one.main });
        at += wideOf(one) + apart;
      }
    });
  }
  return rows.length;
}

/** How full something is. */
export function meter(canvas: Canvas, x: number, row: number, wide: number, part: number, color: Color, back?: Color): void {
  const full = Math.round(Math.max(0, Math.min(1, part)) * wide);
  canvas.text(x, row, "━".repeat(full), { color, back, bold: true });
  canvas.text(x + full, row, "━".repeat(wide - full), { color: EMPTY, back });
}

/** The three medals of a level as dots, those not won yet empty. */
export function dots(canvas: Canvas, x: number, row: number, medal: Medal | 0, back?: Color): void {
  for (const n of [1, 2, 3] as const) {
    canvas.text(x + (n - 1) * 2, row, n <= medal ? "●" : "○", { color: n <= medal ? MEDALS[n].color : 0x55618a, back });
  }
}

/** A medal of four rows, in the middle of `x`; `shows` from 0 to 1 as it comes, 0 for a place that is empty. */
export function medal(canvas: Canvas, x: number, row: number, which: Medal, shows: number, time: number): void {
  const { color } = MEDALS[which];
  const fine = canvas.fine ?? canvas;
  const size = 6.8;
  const middle = { x: x * 2 + 1, y: row * 4 + 7 };
  canvas.clearCells(x - 6, row, 13, 4);
  for (let y = -7; y < 7; y++) {
    for (let across = -10; across < 10; across++) {
      const [dx, dy] = [across + 0.5, y + 0.5];
      const far = Math.hypot(dx / canvas.shape, dy);
      if (far > size) continue;
      if (shows <= 0) {
        if (far > size - 1.3) fine.set(middle.x + across, middle.y + y, EMPTY);
        continue;
      }
      // A rim, and within it a star. It is lit from the upper left.
      const lit = -(dx + dy) / (size * 1.4);
      const rim = far > size - 1.7;
      const turned = Math.atan2(dx / canvas.shape, -dy);
      const point = Math.abs((((turned / Math.PI) * 5) / 2 + 10.5) % 1 - 0.5) * 2;
      const isStar = far < 1.9 + (1 - point) * 2.2;
      const metal = rim ? shade(color, lit > 0.25 ? 1.12 : lit < -0.35 ? 0.66 : 0.88) : isStar ? mix(color, 0xffffff, 0.55) : shade(color, 0.7);
      // It lands bright, and a glint wanders over it now and then.
      const glint = Math.abs(across + y - ((time * 28) % 100) + 12) < 2;
      fine.set(middle.x + across, middle.y + y, mix(glint ? mix(metal, 0xffffff, 0.6) : metal, 0xffffff, Math.max(0, 1 - shows)));
    }
  }
}

/** What a screen in a box is made of, from its top to its bottom. */
export interface Part {
  rows: number;
  /** Left out first where there is too little room: the lowest. Without it, it stays. */
  need?: number;
  draw?: (canvas: Canvas, area: Area) => void;
}

/** One line of text in the middle. */
export function line(text: string, { color = 0xffffff as Color, bold = false, need = undefined as number | undefined } = {}): Part {
  return { rows: 1, need, draw: (canvas, { x, row, wide }) => {
    const shown = cut(text, wide);
    canvas.text(x + Math.floor((wide - cellsIn(shown)) / 2), row, shown, { color, back: BOX, bold });
  } };
}

export function gap(need = 1): Part {
  return { rows: 1, need };
}

export function keys(all: readonly Button[], wide: number): Part {
  return { rows: buttons(undefined, { x: 0, row: 0, wide }, all), draw: (canvas, area) => void buttons(canvas, area, all) };
}

/** The parts in a box in the middle, `inner` cells wide inside. */
export function sheet(canvas: Canvas, all: readonly Part[], inner: number, edge?: Color, title?: string): void {
  const parts = [...all];
  const rows = () => parts.reduce((sum, one) => sum + one.rows, 0);
  const most = canvas.rows - 4;
  while (rows() > most) {
    const least = Math.min(...parts.map((one) => one.need ?? Infinity));
    if (least === Infinity) break;
    // From the end, so that what is said first stays.
    parts.splice(parts.findLastIndex((one) => one.need === least), 1);
  }
  const tall = Math.min(most, rows()) + 2;
  const wide = Math.min(canvas.columns - 2, inner + 4);
  const area = { x: Math.floor((canvas.columns - wide) / 2), row: Math.max(1, Math.floor((canvas.rows - tall) / 2)), wide, tall };
  box(canvas, area, { edge, title });
  let row = area.row + 1;
  for (const one of parts) {
    if (row + one.rows > area.row + tall - 1) break;
    one.draw?.(canvas, { x: area.x + 2, row, wide: wide - 4, tall: one.rows });
    row += one.rows;
  }
}

/** How wide the inside of a sheet can be at most. */
export function roomIn(canvas: Canvas, most: number): number {
  return Math.min(most, canvas.columns - 6);
}

/** A dark row, for text on it. */
export function darken(canvas: Canvas, row: number): void {
  for (let x = 0; x < canvas.width; x++) canvas.column(x, row * canvas.perRow, row * canvas.perRow + canvas.perRow - 1, 0x0b1020, 0.62);
}
