// The overview of the levels: a card for each with its land, and beside them
// what is known about the one that is marked.

import { drawBalloon, type Balloon } from "../balloons";
import { grey, mix, shade, type Canvas, type Color } from "../canvas";
import { LEVELS } from "../levels";
import { canFly, ENDLESS, reached, type Progress } from "../record";
import { cut, grouped, wrap } from "../words";
import type { Postcards } from "./postcards";
import { drawEmblem, EMBLEM } from "./emblems";
import { BOX, box, buttons, DIM, dots, EDGE, FAINT, fill, GOLD, medal, MEDALS, NAVY, type Area } from "./ui";

/** How many cards are side by side. */
export const ACROSS = 4;
const DOWN = Math.ceil(ENDLESS / ACROSS);
/** A card has the longest name beside its medals from `named` cells on, and the side can spare a few down to `spares`. */
const ROOM = { side: { least: 29, spares: 38, most: 52 }, card: { named: 25, wide: 44, tall: 15 } };

export function nameOf(level: number): string {
  return LEVELS[level]?.name ?? "Beyond Prod";
}

/** The level one comes to from `level` by a step to the side or up and down. */
export function stepOf(level: number, side: number, down: number): number {
  if (side !== 0) return (level + side + ENDLESS + 1) % (ENDLESS + 1);
  if (level === ENDLESS) return down < 0 ? ENDLESS - ACROSS : ENDLESS;
  const to = level + down * ACROSS;
  return to < 0 ? level : Math.min(to, ENDLESS);
}

interface Plan {
  cards: Area[];
  /** With a line around each card, where there is room. */
  framed: boolean;
  side: Area;
}

function planOf({ columns, rows }: Canvas): Plan {
  const part = Math.min(ROOM.side.most, Math.max(ROOM.side.least, Math.floor(columns * 0.28)));
  const spared = columns - 3 - ACROSS - ROOM.card.named * ACROSS;
  const side = spared >= ROOM.side.spares ? Math.min(part, spared) : part;
  const framed = columns >= 110 && rows >= 30;
  const wide = Math.min(ROOM.card.wide, Math.floor((columns - side - 3 - ACROSS) / ACROSS));
  const last = framed ? 4 : 2;
  const tall = Math.min(ROOM.card.tall, Math.floor((rows - 3 - last) / DOWN));
  const all = (wide + 1) * ACROSS - 1;
  const left = Math.max(1, Math.floor((columns - all - side - 2) / 2));
  const top = 2 + Math.max(0, Math.floor((rows - 3 - tall * DOWN - last) / 2));
  const cards = LEVELS.map((_, n): Area => ({ x: left + (n % ACROSS) * (wide + 1), row: top + Math.floor(n / ACROSS) * tall, wide, tall: framed ? tall : tall - (tall > 3 ? 1 : 0) }));
  cards.push({ x: left, row: top + DOWN * tall, wide: all, tall: last });
  return { cards, framed, side: { x: left + all + 2, row: top, wide: side, tall: tall * DOWN + last } };
}

export function drawMap(canvas: Canvas, progress: Progress, balloon: Balloon, cards: { all: Postcards; one: Postcards }, time: number): void {
  canvas.each((color) => shade(color, 0.32));
  canvas.clearText();
  const plan = planOf(canvas);
  const inside = plan.cards[0]!;
  const edge = plan.framed ? 1 : 0;
  cards.all.prepare((inside.wide - edge * 2) * 2, (inside.tall - 1 - edge * 2) * 4, canvas.shape);

  const arrived = Object.keys(progress.levels).length;
  const medals = Object.values(progress.levels).reduce((sum, one) => sum + one.medal, 0);
  const title = `LEVELS  ${arrived} of ${LEVELS.length}`;
  const won = `${medals} of ${LEVELS.length * 3} medals`;
  canvas.text(inside.x, plan.side.row - 2 + (plan.side.row > 2 ? 0 : 1), ` ${title} `, { color: GOLD, back: NAVY, bold: true });
  canvas.text(inside.x + title.length + 2, plan.side.row - 2 + (plan.side.row > 2 ? 0 : 1), `· ${won} `, { color: DIM, back: NAVY });

  plan.cards.forEach((area, level) => drawCard(canvas, area, plan.framed, level, progress, balloon, cards.all, time));
  drawSide(canvas, plan.side, progress, cards.one, time);
}

function drawCard(canvas: Canvas, area: Area, framed: boolean, level: number, progress: Progress, balloon: Balloon, cards: Postcards, time: number): void {
  const marked = progress.level === level;
  const open = canFly(progress, level);
  const { x, row, wide, tall } = area;
  const edge = framed ? 1 : 0;
  canvas.links.push({ ...area, does: level });
  const back = marked ? 0x2b3a68 : BOX;
  if (framed) box(canvas, area, { edge: marked ? GOLD : EDGE, back });
  else fill(canvas, area, back);
  const high = (tall - 1 - edge * 2) * 2;
  canvas.clearCells(x + edge, row + edge, wide - edge * 2, high / 2);
  const fine = canvas.fine ?? canvas;
  const room = (wide - edge * 2) * 2;
  // The flight without an end leads through all of them.
  const part = level === ENDLESS ? room / ENDLESS : room;
  // Low in the sky: without clouds, and with the light of each.
  const from = level === ENDLESS ? Math.round(cards.high * 0.28) : 0;
  for (let across = 0; across < room; across++) {
    const which = level === ENDLESS ? Math.floor(across / part) : level;
    for (let y = 0; y < high * 2; y++) {
      const color = cards.at(which, Math.floor(across % part), from + y) ?? NAVY;
      fine.set((x + edge) * 2 + across, (row + edge) * 4 + y, open ? (marked ? color : shade(color, 0.82)) : shade(mix(color, grey(color), 0.75), 0.34));
    }
  }
  // Where one is: the first not arrived at yet.
  const isHere = level === reached(progress) && level !== ENDLESS;
  const { rule } = LEVELS[level] ?? {};
  const large = wide >= 34 && high >= 20 ? 2 : 1;
  const both = wide - edge * 2 >= EMBLEM.wide * large + 10;
  if (rule && high >= 6 && wide >= EMBLEM.wide && (!isHere || both)) {
    drawEmblem(canvas, x + wide * (isHere ? 0.68 : 0.5), (row + edge) * 2 + high * 0.47, rule, large, open);
  }
  if (isHere) {
    const size = Math.min(large > 1 ? 1 : 0.75, high / 22);
    drawBalloon(canvas, x + Math.floor(wide * (both ? 0.26 : 0.5)), (row + edge) * 2 + Math.round(high * 0.42 + Math.sin(time * 2) * 0.8), balloon, { scale: size, time });
  }
  const inner = wide - edge * 2;
  const at = row + tall - 1 - edge;
  const medal = progress.levels[level]?.medal ?? 0;
  const color: Color = marked ? 0xffffff : open ? 0xd5dcea : FAINT;
  if (level === ENDLESS) {
    canvas.text(x + edge, at, cut(` ∞ ${nameOf(level)}`, inner), { color, back, bold: marked });
    const best = progress.best > 0 ? `Best ${grouped(progress.best)} ` : "";
    if (inner > best.length + 14) canvas.text(x + edge + inner - best.length, at, best, { color: DIM, back });
  } else if (inner < 9) {
    // No room for dots: the number has the color of the best medal.
    canvas.text(x + edge, at, ` ${level + 1}`, { color: medal ? MEDALS[medal].color : color, back, bold: true });
  } else {
    const says = inner >= 18 ? ` ${level + 1} ${nameOf(level)}` : inner >= 10 ? ` ${level + 1}` : `${level + 1}`;
    canvas.text(x + edge, at, cut(says, open ? inner - 7 : inner), { color, back, bold: marked });
    if (open) dots(canvas, x + edge + inner - 6, at, medal, back);
    else if (says.length + 8 <= inner) canvas.text(x + edge + inner - 7, at, "locked", { color: FAINT, back });
  }
  // Without lines around the cards, a bar at its left says which it is.
  if (!framed && marked) for (let y = row; y < row + tall; y++) canvas.text(x - 1, y, "▐", { color: GOLD });
}

/** All about the marked one. */
function drawSide(canvas: Canvas, area: Area, progress: Progress, cards: Postcards, time: number): void {
  const n = progress.level;
  const level = LEVELS[n];
  const open = canFly(progress, n);
  const known = progress.levels[n];
  const atBoss = progress.bosses.includes(n);
  box(canvas, area, { edge: open ? GOLD : EDGE });
  const x = area.x + 2;
  const wide = area.wide - 4;
  const ends = area.row + area.tall - 1;
  const roomy = area.tall >= 26;
  const text = (row: number, says: string, color: Color, bold = false) => canvas.text(x, row, cut(says, wide), { color, back: BOX, bold });

  // The keys first: they are at the bottom, and take what they need.
  const all = [
    ...(open ? [{ key: "Space", says: atBoss ? "To the boss" : "Fly", main: true }] : []),
    ...(atBoss ? [{ key: "E", says: "From the start" }] : []),
    { key: "WASD", says: "Choose" }, { key: "Q", says: "Back" },
  ];
  const place = { x: area.x + 1, row: 0, wide: area.wide - 2 };
  const last = ends - buttons(undefined, place, all) - (roomy ? 1 : 0);
  buttons(canvas, { ...place, row: last }, all);

  let row = area.row + 1;
  // Its land, as large as there is room for it.
  const high = last - row - 21;
  if (level && high >= 5) {
    const tall = Math.min(12, high);
    cards.prepare((area.wide - 2) * 2, tall * 4, canvas.shape, n);
    const fine = canvas.fine ?? canvas;
    canvas.clearCells(area.x + 1, row, area.wide - 2, tall);
    for (let across = 0; across < (area.wide - 2) * 2; across++) {
      for (let y = 0; y < tall * 4; y++) {
        const color = cards.at(n, across, y) ?? BOX;
        fine.set((area.x + 1) * 2 + across, row * 4 + y, open ? color : shade(mix(color, grey(color), 0.75), 0.4));
      }
    }
    row += tall;
  }
  if (roomy) row++;
  text(row++, level ? `${n + 1} · ${level.name}` : nameOf(n), open ? 0xffffff : DIM, true);
  for (const line of wrap(level?.says ?? "Without an end", wide, 2)) text(row++, line, FAINT);
  if (roomy) row++;
  // Without room for the medals they are in one line.
  const pictures = level && wide >= 34 && last - row >= 12;
  if (pictures) {
    for (const which of [1, 2, 3] as const) {
      const middle = x + Math.floor((wide / 6) * (which * 2 - 1));
      const won = (known?.medal ?? 0) >= which;
      medal(canvas, middle, row, which, won ? 1 : 0, time + which);
      canvas.text(middle - Math.floor(MEDALS[which].says.length / 2), row + 4, MEDALS[which].says, { color: won ? MEDALS[which].color : FAINT, back: BOX });
    }
    row += 6;
  }
  const facts: Fact[] = level ? factsOf(progress, n) : [["BEST", progress.best > 0 ? grouped(progress.best) : "None yet", 0xffffff], ["FAR", `${grouped(progress.far)} m`, 0xffffff]];
  if (roomy) text(row++, level ? "NEW HERE" : "THE WAY", FAINT, true);
  const brings = level?.brings ?? "All places, one after the other, and harder each round. You start without upgrades";
  for (const line of wrap(brings, wide, Math.max(1, Math.min(4, last - row - facts.length)))) if (row < last) text(row++, line, open ? 0xe6ebf5 : DIM);
  if (last - row > facts.length) row++;
  if (level && !pictures && open && last - row > facts.length) {
    canvas.text(x, row, "MEDALS", { color: FAINT, back: BOX, bold: true });
    dots(canvas, x + 8, row++, known?.medal ?? 0, BOX);
  }
  for (const [name, says, color] of facts) {
    if (row >= last) break;
    if (!name) {
      for (const line of wrap(says, wide, 2)) if (row < last) text(row++, line, color, true);
      continue;
    }
    canvas.text(x, row, name, { color: FAINT, back: BOX, bold: true });
    canvas.text(x + 8, row++, cut(says, wide - 8), { color, back: BOX, bold: color !== DIM });
  }
}

type Fact = [name: string, says: string, color: Color];

function factsOf({ levels, bosses }: Progress, n: number): Fact[] {
  const { boss } = LEVELS[n]!;
  const known = levels[n];
  // What it takes to open it, else who waits there.
  if (n > 0 && !known && !levels[n - 1]) return [["", `Arrive in ${nameOf(n - 1)} first`, GOLD]];
  return [
    known || bosses.includes(n) ? ["BOSS", boss.name, 0xff9a8b] : ["BOSS", "Not met yet", DIM],
    known ? ["BEST", grouped(known.best), 0xffffff] : ["BEST", "None yet", DIM],
  ];
}
