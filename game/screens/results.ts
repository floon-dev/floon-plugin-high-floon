// What came of a flight, as it is shown after it: the medals land one after
// the other, the points count up, and what comes next has its key.

import { drawBalloon, nextAt, openAt, type Balloon } from "../balloons";
import type { Canvas, Color } from "../canvas";
import { placeOf, type Flight } from "../flight";
import { ENDLESS, owed, type Medal, type Progress } from "../record";
import { cellsIn, grouped } from "../words";
import { nameOf } from "./map";
import { BOX, DIM, FAINT, gap, GOLD, GOOD, keys, line, medal, MEDALS, meter, roomIn, sheet, type Button, type Part } from "./ui";

export interface Ending {
  says: string;
  /** What helps against what ended it. */
  tip?: string;
  /** More points than ever, and how many that were. */
  best: boolean;
  before: number;
  /** A balloon that its stars opened. */
  opened?: Balloon;
  medal?: Medal;
}

const WIDE = 46;
const LEVELS_KEY: Button = { key: "S", says: "Levels" };
const LEAVE: Button = { key: "Q", says: "Leave" };

/** After a level that was flown to its end; `time` since it is shown. */
export function drawArrival(canvas: Canvas, flight: Flight, ending: Ending, progress: Progress, time: number): void {
  const level = flight.level ?? 0;
  const wide = roomIn(canvas, WIDE);
  const next = level + 1;
  const on = owed(progress) > 0 && next < ENDLESS ? "Take upgrade" : next === ENDLESS ? "Beyond Prod" : `On to ${nameOf(next)}`;
  sheet(canvas, [
    gap(1),
    line(`${nameOf(level).toUpperCase()} COMPLETE`, { color: GOLD, bold: true }),
    line(ending.says, { color: DIM, need: 5 }),
    gap(4),
    medals(ending.medal ?? 1, time),
    gap(3),
    points(flight.score, ending, time - 1.2),
    ...did(flight, 7),
    gap(3),
    ...balloon(ending, progress, time),
    gap(6),
    keys([{ key: "Space", says: on, main: true }, LEVELS_KEY, LEAVE], wide),
  ], wide, GOLD);
}

/** After a fall. */
export function drawFall(canvas: Canvas, flight: Flight, ending: Ending, progress: Progress, time: number): void {
  const wide = roomIn(canvas, WIDE);
  const { boss, level } = flight;
  const parts: Part[] = [gap(1), line(ending.says, { color: 0xff9a8b, bold: true }), gap(4)];
  if (level === undefined) {
    parts.push(points(flight.score, ending, time), line(`${grouped(flight.x)} m far, up to ${placeOf(flight.region)}`, { color: DIM }));
  } else if (boss) {
    const left = boss.hp / boss.most;
    parts.push(line(`${boss.is.name} had ${Math.ceil(left * 100)} % left`, { bold: true }), bar(left, 0xff6b5b));
  } else {
    parts.push(line(`${grouped(flight.toBoss)} m before the boss of ${nameOf(level)}`, { bold: true }), bar(flight.part, GOLD, true));
  }
  const again: Button[] = level !== undefined && progress.bosses.includes(level)
    ? [{ key: "Space", says: "Again, from the boss", main: true }, { key: "E", says: "From the start" }]
    : [{ key: "Space", says: "Again", main: true }];
  sheet(canvas, [
    ...parts, gap(3), ...did(flight, 6),
    ...(ending.tip ? [gap(5), line(ending.tip, { color: 0x9fdcff })] : []),
    gap(2), ...balloon(ending, progress, time), gap(7),
    keys([...again, LEVELS_KEY, LEAVE], wide),
  ], wide);
}

/** The three of them, each at its time. */
function medals(won: Medal, time: number): Part {
  return {
    rows: 5,
    draw: (canvas, { x, row, wide }) => {
      for (const n of [1, 2, 3] as const) {
        const middle = x + Math.floor((wide / 6) * (n * 2 - 1));
        const shows = n <= won ? Math.max(0, Math.min(1, (time - n * 0.4) * 3)) : 0;
        medal(canvas, middle, row, n, shows, time + n);
        canvas.text(middle - Math.floor(MEDALS[n].says.length / 2), row + 4, MEDALS[n].says, { color: shows > 0 ? MEDALS[n].color : FAINT, back: BOX });
      }
    },
  };
}

/** They count up, and what makes them the best comes after. */
function points(score: number, { best, before }: Ending, time: number): Part {
  const part = Math.max(0, Math.min(1, time / 0.9));
  const says = `${grouped(score * (1 - (1 - part) ** 3))} points`;
  const more = part < 1 ? "" : !best ? "" : before > 0 ? `  +${grouped(score - before)}, your best` : "  Your best";
  return { rows: 1, draw: (canvas, { x, row, wide }) => {
    const at = x + Math.floor((wide - cellsIn(says) - cellsIn(more)) / 2);
    canvas.text(at, row, says, { back: BOX, bold: true });
    canvas.text(at + cellsIn(says), row, more, { color: GOOD, back: BOX, bold: true });
  } };
}

function did({ told, stars }: Flight, need: number): Part[] {
  const all: [string, string, Color][] = [["★", `${stars} stars`, GOLD], ["◆", `${told.downed} hit`, 0xff9a8b], ["×", `${Math.max(1, told.chain)} best combo`, 0x9fdcff]];
  return [{ rows: 1, need, draw: (canvas, { x, row, wide }) => {
    let at = x + Math.floor((wide - all.reduce((sum, [, says]) => sum + says.length + 5, -3)) / 2);
    for (const [sign, says, color] of all) {
      canvas.text(at, row, sign, { color, back: BOX, bold: true });
      canvas.text(at + 2, row, says, { color: DIM, back: BOX });
      at += says.length + 5;
    }
  } }];
}

/** How far one came: with a balloon there, if that is on a way. */
function bar(part: number, color: Color, isWay = false): Part {
  return { rows: 1, draw: (canvas, { x, row, wide }) => {
    const long = wide - 6;
    meter(canvas, x + 2, row, long, part, color, BOX);
    if (!isWay) return;
    canvas.text(x + 2 + Math.min(long - 1, Math.round(part * long)), row, "●", { color: 0xffffff, back: BOX, bold: true });
    canvas.text(x + long + 3, row, "◆", { color: 0xff6b5b, back: BOX, bold: true });
  } };
}

/** The balloon its stars opened, or how far the next one is. */
function balloon({ opened }: Ending, { stars }: Progress, time: number): Part[] {
  if (opened) {
    return [{ rows: 1, draw: line(`New balloon: ${opened.name}`, { color: GOOD, bold: true }).draw }, { rows: 7, need: 2.5, draw: (canvas, { x, row, wide }) => {
      canvas.clearCells(x + Math.floor(wide / 2) - 7, row, 15, 7);
      drawBalloon(canvas, x + Math.floor(wide / 2), row * 2 + 5 + Math.round(Math.sin(time * 2) * 0.6), opened, { scale: 0.95, time });
    } }];
  }
  const next = nextAt(stars);
  if (!next) return [];
  const had = openAt(stars).at(-1)?.stars ?? 0;
  return [{ rows: 1, need: 5.5, draw: (canvas, { x, row, wide }) => {
    const says = `${grouped(next.stars - stars)} ★ to a new balloon`;
    canvas.text(x + wide - 2 - says.length, row, says, { color: DIM, back: BOX });
    meter(canvas, x + 2, row, wide - says.length - 6, (stars - had) / (next.stars - had), GOLD, BOX);
  } }];
}
