// The title: the game's name in the sky, and what one can do from here.

import { BALLOONS, drawBalloon, nextAt, openAt, type Balloon } from "../balloons";
import { mix, type Canvas, type Color } from "../canvas";
import { widthOf, write } from "../letters";
import { LEVELS } from "../levels";
import { ENDLESS, type Progress } from "../record";
import type { Picture } from "../terminal";
import { cellsIn, cut, grouped } from "../words";
import { nameOf } from "./map";
import { BOX, box, DIM, GOLD, key, keyName, meter, NAVY, pressable } from "./ui";

const LINES = ["HIGH", "FL@@N"];
/** How high a line of letters is, with what is between two. */
const LINE = 10;

export function drawTitle(canvas: Canvas, progress: Progress, { balloon, picture }: { balloon: Balloon; picture: Picture }, clock: number): void {
  const rows = rowsOf(progress, balloon, picture);
  const wide = Math.min(canvas.columns - 4, 50);
  const tall = rows.length + 2;
  const bottom = canvas.rows - 2 - tall;
  // As large as fits above the menu.
  const size = canvas.width >= 100 && bottom >= LINE * 2 + 3 ? 2 : 1;
  const high = LINE * LINES.length * size;
  const shows = bottom * 2 >= high + 2;
  const roomy = shows && bottom * 2 >= high + 8;
  const top = shows ? Math.max(1, Math.floor((bottom * 2 - high - (roomy ? 4 : 0)) / 2)) : 0;
  if (shows) drawName(canvas, top, size, balloon, clock);
  else canvas.center(1, "  High Floon  ", { color: GOLD, back: NAVY, bold: true });
  if (roomy) canvas.center(Math.ceil((top + high) / 2) + 1, "  Fly while your agents work  ", { color: 0xffffff, back: NAVY });
  drawMenu(canvas, { x: Math.floor((canvas.columns - wide) / 2), row: bottom, wide, tall }, rows, clock);
}

/** In large letters. */
function drawName(canvas: Canvas, top: number, size: number, balloon: Balloon, clock: number): void {
  let y = top;
  for (const line of LINES) {
    const x = Math.round((canvas.width - widthOf(line) * size) / 2);
    const begins = write(canvas, x, y, line, (row) => mix(0xffffff, 0xffe3a8, row / 7), 0x16224a, size);
    // The two O of the word have taken off.
    const at = line.indexOf("@@");
    if (at >= 0) drawLetters(canvas, [begins[at]!, begins[at + 1]!], y, size, balloon, clock);
    y += LINE * size;
  }
}

function drawLetters(canvas: Canvas, letters: readonly number[], y: number, size: number, balloon: Balloon, clock: number): void {
  for (const [n, x] of letters.entries()) {
    const up = Math.round((Math.sin(clock * 1.7 + n * 1.6) * 1.4 - 1) * size);
    const cloth = n === 0 ? balloon : BALLOONS[(BALLOONS.indexOf(balloon) + 1) % BALLOONS.length]!;
    drawBalloon(canvas, x + 3.5 * size, y + 2.5 * size + up, cloth, { scale: 0.76 * size, time: clock });
  }
}

interface Row {
  key: string;
  says: string;
  /** At its right: a text, or how full something is. */
  more?: string;
  part?: number;
  main?: boolean;
}

function rowsOf({ level, levels, bosses, stars }: Progress, balloon: Balloon, picture: Picture): Row[] {
  const next = nextAt(stars);
  const open = openAt(stars);
  const had = open.at(-1)?.stars ?? 0;
  const to = level === ENDLESS ? nameOf(level) : `${level + 1} · ${nameOf(level)}`;
  return [
    { key: "Space", says: bosses.includes(level) ? "Fly to the boss" : "Fly", more: to, main: true },
    { key: "S", says: "Levels", more: `${Object.keys(levels).length} of ${LEVELS.length}` },
    { key: "A D", says: "Balloon", more: open.length > 1 ? `◂ ${balloon.name} ▸` : balloon.name },
    { key: "G", says: "Picture", more: picture === "fine" ? "Fine" : "Coarse: try the fine one" },
    { key: "E", says: "Keys" },
    { key: "Q", says: "Leave" },
    next
      ? { key: "", says: `★ ${grouped(stars)}`, more: `${grouped(next.stars - stars)} to a new balloon`, part: (stars - had) / (next.stars - had) }
      : { key: "", says: `★ ${grouped(stars)}`, more: "All balloons are yours" },
  ];
}

function drawMenu(canvas: Canvas, area: { x: number; row: number; wide: number; tall: number }, rows: readonly Row[], clock: number): void {
  box(canvas, area);
  const { x, wide } = area;
  rows.forEach(({ key: name, says, more = "", part, main = false }, n) => {
    const row = area.row + 1 + n;
    const back: Color = main ? 0x2b3a68 : BOX;
    pressable(canvas, { x, row, wide, tall: 1 }, name);
    if (main) canvas.text(x + 1, row, " ".repeat(wide - 2), { back });
    const lit = main && Math.floor(clock * 1.6) % 3 !== 2;
    if (main) key(canvas, x + 9 - name.length - 1, row, name, lit);
    else keyName(canvas, x + 9, row, name, back);
    const at = name ? x + 11 : x + 2;
    canvas.text(at, row, says, { color: name ? 0xffffff : GOLD, back, bold: true });
    const right = cut(more, wide - (at - x) - cellsIn(says) - 4);
    canvas.text(x + wide - 2 - cellsIn(right), row, right, { color: main ? GOLD : DIM, back, bold: main });
    const free = x + wide - 2 - cellsIn(right) - (at + cellsIn(says)) - 2;
    if (part !== undefined && free > 3) meter(canvas, at + cellsIn(says) + 1, row, free, part, GOLD, back);
  });
}
