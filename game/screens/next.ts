// The stop between two levels: what is open now, over its own land. Nothing
// starts there until the user says so.

import type { Canvas } from "../canvas";
import { LEVELS } from "../levels";
import { ENDLESS, type Progress } from "../record";
import { wrap } from "../words";
import { drawEmblem, EMBLEM } from "./emblems";
import { nameOf } from "./map";
import { BOX, DIM, FAINT, gap, GOLD, keys, line, roomIn, sheet, type Part } from "./ui";

const WIDE = 46;
/** The emblem is shown so many times as large. */
const LARGE = 2;

export function drawNext(canvas: Canvas, progress: Progress): void {
  const n = progress.level;
  const level = LEVELS[n];
  const wide = roomIn(canvas, WIDE);
  const isNew = level ? !progress.levels[n] : progress.best === 0;
  const says = level?.says ?? "Without an end";
  const brings = level?.brings ?? "All places, one after the other, and harder each round";
  sheet(canvas, [
    gap(1),
    line(isNew ? "NEW LEVEL UNLOCKED" : "NEXT LEVEL", { color: GOLD, bold: true }),
    gap(4),
    ...(level ? [emblem(level.rule), gap(3)] : []),
    line(level ? `${n + 1} · ${level.name}` : nameOf(n), { bold: true }),
    line(says, { color: DIM, need: 6 }),
    gap(5),
    ...wrap(brings, wide - 4, 3).map((text) => line(text, { color: 0xe6ebf5 })),
    gap(5),
    way(n),
    gap(6),
    keys([{ key: "Space", says: "Fly", main: true }, { key: "S", says: "Levels" }, { key: "Q", says: "Leave" }], wide),
  ], wide, GOLD);
}

function emblem(rule: (typeof LEVELS)[number]["rule"]): Part {
  // One more row, for the line around it.
  const rows = Math.ceil((EMBLEM.high * LARGE) / 2) + 1;
  return { rows, need: 2, draw: (canvas, { x, row, wide }) => {
    const across = EMBLEM.wide * LARGE;
    const middle = x + Math.floor(wide / 2);
    canvas.clearCells(middle - across / 2 - 1, row, across + 2, rows);
    drawEmblem(canvas, middle, row * 2 + rows - 0.5, rule, LARGE, true);
  } };
}

/** All levels in a row: those behind, this one, and what is left. */
function way(n: number): Part {
  return { rows: 1, need: 4.5, draw: (canvas, { x, row, wide }) => {
    const left = x + Math.floor((wide - ENDLESS * 2 + 1) / 2);
    for (let at = 0; at < ENDLESS; at++) {
      canvas.text(left + at * 2, row, at === n ? "◆" : at < n ? "●" : "○", { color: at === n ? GOLD : at < n ? DIM : FAINT, back: BOX, bold: at === n });
    }
  } };
}
