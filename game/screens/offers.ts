// The choice of an upgrade: three cards, or lines where they have no room.

import { shade, type Canvas, type Color } from "../canvas";
import type { Upgrade, UpgradeId } from "../upgrades";
import { BOX, box, buttons, DIM, EDGE, gap, GOLD, keys, line, NAVY, roomIn, sheet, type Part } from "./ui";

export interface Choice {
  /** Where they come from. */
  title: string;
  offers: readonly Upgrade[];
  marked: number;
  /** How many of one there are already. */
  has: (id: UpgradeId) => number;
  /** Keys count: not at once, for whoever still taps from the fight. */
  ready: boolean;
}

const WIDE = 26;
const TALL = 13;
const LIT = 0x24325c;

export function drawOffers(canvas: Canvas, { title, offers, marked, has, ready }: Choice, clock: number): void {
  canvas.each((color) => shade(color, 0.4));
  const all = [{ key: "A D", says: "Choose" }, { key: "Space", says: "Take it", main: ready }];
  if (canvas.columns < offers.length * (WIDE + 2) + 2 || canvas.rows < 22) {
    const wide = roomIn(canvas, 56);
    const lines = offers.map(({ id, title, says }, n): Part => ({ rows: 1, draw: (to, { x, row }) => {
      const lit = n === marked;
      to.links.push({ x, row, wide, tall: 1, does: n });
      to.text(x, row, " ".repeat(wide), { back: lit ? LIT : BOX });
      to.text(x + 1, row, lit ? "▸" : " ", { color: GOLD, back: lit ? LIT : BOX, bold: true });
      to.text(x + 3, row, title, { color: lit ? 0xffffff : DIM, back: lit ? LIT : BOX, bold: lit });
      to.text(x + 19, row, says, { color: DIM, back: lit ? LIT : BOX });
      steps(to, x + wide - 5, row, has(id), offers[n]!.most, lit ? LIT : BOX);
    } }));
    return sheet(canvas, [gap(), line(title, { color: GOLD, bold: true }), gap(2), ...lines, gap(2), keys(all, wide)], wide);
  }
  const top = Math.floor((canvas.rows - TALL) / 2);
  canvas.center(top - 3, `  ${title}  `, { color: GOLD, back: NAVY, bold: true });
  const wide = offers.length * (WIDE + 2) - 2;
  const left = Math.floor((canvas.columns - wide) / 2);
  offers.forEach((offer, n) => {
    canvas.links.push({ x: left + n * (WIDE + 2), row: top - 1, wide: WIDE, tall: TALL + 1, does: n });
    drawCard(canvas, left + n * (WIDE + 2), top - (n === marked ? 1 : 0), offer, n === marked, has(offer.id), clock);
  });
  canvas.center(top + TALL + 1, " ".repeat(38), { back: BOX });
  buttons(canvas, { x: left, row: top + TALL + 1, wide }, all);
}

function drawCard(canvas: Canvas, x: number, row: number, { id, title, says, most }: Upgrade, lit: boolean, has: number, clock: number): void {
  const back = lit ? LIT : BOX;
  box(canvas, { x, row, wide: WIDE, tall: TALL }, { edge: lit ? GOLD : EDGE, back });
  canvas.clearCells(x + 6, row + 2, 14, 5);
  drawIcon(canvas, x + Math.floor(WIDE / 2), row * 2 + 8, id, lit ? clock : 0);
  const middle = (text: string, y: number, color: Color, bold = false) => canvas.text(x + Math.floor((WIDE - text.length) / 2), y, text, { color, bold, back });
  middle(title, row + 8, lit ? 0xffffff : 0xd5dcea, true);
  middle(says, row + 9, DIM);
  steps(canvas, x + Math.floor((WIDE - most * 2 + 1) / 2), row + 11, has, most, back);
}

/** How far it is upgraded: what is there, what this one adds, and what is left. */
function steps(canvas: Canvas, x: number, row: number, has: number, most: number, back: Color): void {
  for (let n = 0; n < most; n++) canvas.text(x + n * 2, row, n <= has ? "■" : "□", { color: n < has ? DIM : n === has ? GOLD : 0x55618a, back });
}

/** What an upgrade is, as a small picture. */
const ICONS: { [id in UpgradeId]: readonly string[] } = {
  magnet: ["rr...rr", "rr...rr", "rr...rr", "rr...rr", "rrr.rrr", ".rrrrr.", "..rrr.."].map((row, n) => (n < 2 ? row.replaceAll("r", "w") : row)),
  shield: ["ccccccc", "cwwwccc", "cwwcccc", "cwccccc", "ccccccc", ".ccccc.", "..ccc.."],
  bags: ["..kkk..", "..kkk..", ".bbbbb.", "blllbbb", "bbbbbbb", "bbbbbbb", ".bbbbb."],
  burner: ["...o...", "..oo...", "..ooo..", ".ooyoo.", ".oyyyo.", ".oywyo.", "..yyy.."],
  flares: ["......y", "oooooyw", "......y", ".......", "......y", "oooooyw", "......y"],
  cups: [".w..w..", "..w..w.", "wwwww..", "wkkkww.", "wwwww.w", "wwwwww.", ".www..."],
  heart: [".rr.rr.", "rwwrrrr", "rwrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."],
};
const INKS: { [sign: string]: Color } = { r: 0xf2555a, w: 0xffffff, c: 0x4fb8e8, k: 0x6b4a26, b: 0xc79a5b, l: 0xeccb91, o: 0xff8a2e, y: 0xffd84a };

function drawIcon(canvas: Canvas, x: number, y: number, id: UpgradeId, time: number): void {
  const up = Math.round(Math.sin(time * 2.6) * 0.7);
  ICONS[id].forEach((row, down) => [...row].forEach((sign, across) => {
    const color = INKS[sign];
    if (color !== undefined) canvas.set(x - 3 + across, y - 3 + down + up, color);
  }));
}
