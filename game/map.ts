// The overview of the levels: the way through all of them, and what is known
// about the one that is marked. Behind it is that one's land.

import { drawBalloon, type Balloon } from "./balloons";
import { mix, shade, type Canvas, type Color } from "./canvas";
import { LEVELS } from "./levels";
import { canFly, ENDLESS, reached, type Medal, type Record } from "./record";
import { grouped } from "./words";

const BACK = 0x151d36;
const DIM = 0x8f9ab5;
const GOLD = 0xffd84a;
const MEDALS: { readonly [medal in Medal]: { color: Color; says: string } } = {
  1: { color: 0xd98d5a, says: "Bronze: you arrived" },
  2: { color: 0xdfe6f2, says: "Silver: the boss is beaten" },
  3: { color: GOLD, says: "Gold: beaten without a hit" },
};

export function nameOf(level: number): string {
  return LEVELS[level]?.name ?? "Beyond Prod";
}
export function medalOf(medal: Medal): { color: Color; says: string } {
  return MEDALS[medal];
}

/** How many rows the way and what is known take, below the land. */
export const PANEL = 10;

export function drawMap(canvas: Canvas, record: Record, balloon: Balloon, time: number): void {
  const { level: marked } = record;
  const open = canFly(record, marked);
  if (!open) canvas.each((color) => shade(color, 0.35));
  const arrived = Object.keys(record.levels).length;
  const golds = Object.values(record.levels).filter(({ medal }) => medal === 3).length;
  const title = `  LEVELS   ${arrived} of ${LEVELS.length}${golds > 0 ? `  ·  ${golds} gold` : ""}  `;
  canvas.center(1, title, { color: GOLD, back: BACK, bold: true });

  // Two rows for the way where one is too short for it.
  const count = LEVELS.length + 1;
  const apart = Math.min(9, Math.floor((canvas.columns - 6) / count));
  const wide = apart * (count - 1);
  const left = Math.floor((canvas.columns - wide) / 2);
  const top = canvas.rows - PANEL;
  for (let row = top; row < canvas.rows; row++) canvas.text(0, row, " ".repeat(canvas.columns), { back: BACK });
  for (let y = top * 2; y < canvas.height; y++) canvas.row(y, BACK);
  const way = top + 1;
  const next = reached(record);
  for (let n = 0; n < count; n++) {
    const x = left + n * apart;
    const done = record.levels[n];
    const can = canFly(record, n);
    if (n < count - 1) canvas.text(x + 1, way, (done ? "━" : "╌").repeat(apart - 1), { color: done ? 0xb8c4de : 0x4a5675, back: BACK });
    const blinks = n === next && Math.floor(time * 2.5) % 2 === 0;
    const [sign, color] = n === ENDLESS ? ["∞", 0x8fe3ff] : done ? ["●", MEDALS[done.medal].color] : can ? ["◉", blinks ? 0xffffff : GOLD] : ["○", 0x5a6685];
    canvas.text(x, way, sign, { color, back: BACK, bold: true });
    if (n !== ENDLESS) canvas.text(x - (n > 8 ? 1 : 0), way + 1, String(n + 1), { color: n === marked ? 0xffffff : 0x5f6b8a, back: BACK, bold: n === marked });
  }
  // The balloon is over the marked one.
  drawBalloon(canvas, left + marked * apart, top * 2 - 11 + Math.round(Math.sin(time * 2)), balloon, { scale: 0.9, time, part: open ? 1 : 0.5 });

  const level = LEVELS[marked];
  const known = record.levels[marked];
  const line = (n: number, text: string, color: Color, bold = false) => canvas.center(way + 2 + n, fit(text, canvas.columns - 2), { color, back: BACK, bold });
  line(0, level ? `${marked + 1} · ${level.name}` : "Beyond Prod", open ? 0xffffff : DIM, true);
  line(1, level ? level.says : "All places without an end. You start without upgrades", mix(DIM, 0xffffff, 0.35));
  if (level) {
    const boss = known || record.boss === marked ? level.boss.name : "nobody has told";
    line(3, `Boss: ${boss}${known ? `  ·  Best ${grouped(known.best)}` : ""}`, DIM);
    if (known) line(4, `● ${MEDALS[known.medal].says}`, MEDALS[known.medal].color);
    else if (!open) line(4, `Arrive in ${LEVELS[marked - 1]!.name} first`, DIM);
    else if (record.boss === marked) line(4, "You reached the boss: from there again", GOLD);
    else line(4, "Not flown to the end yet", GOLD);
  } else {
    line(3, record.best > 0 ? `Best ${grouped(record.best)}  ·  ${grouped(record.far)} m far` : "Not flown yet", DIM);
  }
  const keys = [open ? "W flies" : "", "A D choose", known === undefined && record.boss === marked ? "E from the start" : "", "S back"];
  line(6, keys.filter(Boolean).join("  ·  "), 0xffffff, true);
}

function fit(text: string, wide: number): string {
  return text.length > wide ? `${text.slice(0, wide - 1)}…` : text;
}
