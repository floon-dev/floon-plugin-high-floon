// The choice of an upgrade: three cards, or lines where they have no room.

import { shade, type Canvas, type Color } from "./canvas";
import { DIM, GOLD, GOOD, panel, type Line } from "./panel";
import type { Upgrade, UpgradeId } from "./upgrades";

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

const KEYS = "A D choose  ·  W takes it";
const WIDE = 26;
const TALL = 12;

export function drawOffers(canvas: Canvas, { title, offers, marked, has, ready }: Choice, clock: number): void {
  canvas.each((color) => shade(color, 0.45));
  const keys = { color: ready ? 0xffffff : DIM, bold: true };
  if (canvas.columns < offers.length * (WIDE + 2) + 2 || canvas.rows < 22) {
    const lines = offers.map(({ title, says }, n): Line => {
      const lit = n === marked;
      return { text: `${lit ? "▸ " : "  "}${title}: ${says}`, bold: lit, color: lit ? 0xffffff : DIM };
    });
    return panel(canvas, [{ text: title, color: GOLD, bold: true }, { text: "" }, ...lines, { text: "" }, { text: KEYS, ...keys }]);
  }
  const top = Math.floor((canvas.rows - TALL) / 2);
  canvas.center(top - 2, title, { color: GOLD, bold: true });
  const left = Math.floor((canvas.columns - offers.length * (WIDE + 2) + 2) / 2);
  offers.forEach((offer, n) => {
    const lit = n === marked;
    drawCard(canvas, left + n * (WIDE + 2), top - (lit ? 1 : 0), offer, lit, has(offer.id) > 0, clock);
  });
  canvas.center(top + TALL + 1, KEYS, keys);
}

function drawCard(canvas: Canvas, x: number, row: number, { id, title, says }: Upgrade, lit: boolean, again: boolean, clock: number): void {
  const back = lit ? 0x2a3a68 : 0x18213a;
  for (let y = row; y < row + TALL; y++) canvas.text(x, y, " ".repeat(WIDE), { back });
  for (let y = row * 2; y < (row + TALL) * 2; y++) for (let dx = 0; dx < WIDE; dx++) canvas.set(x + dx, y, back);
  if (lit) canvas.text(x, row, "▔".repeat(WIDE), { color: GOLD, back });
  canvas.clearCells(x + 6, row + 1, 14, 6);
  drawIcon(canvas, x + Math.floor(WIDE / 2), row * 2 + 7, id, clock);
  const middle = (text: string, y: number, color: Color, bold = false) => canvas.text(x + Math.floor((WIDE - text.length) / 2), y, text, { color, bold, back });
  middle(title, row + 8, lit ? 0xffffff : 0xd5dcea, true);
  middle(says, row + 9, DIM);
  if (again) middle("again", row + 10, GOOD);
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
