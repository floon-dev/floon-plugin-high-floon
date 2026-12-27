// The title: the game's name in the sky, where W leads, and the balloon.

import { BALLOONS, drawBalloon, nextAt, openAt, type Balloon } from "./balloons";
import { mix, type Canvas, type Color } from "./canvas";
import { widthOf, write } from "./letters";
import { LEVELS } from "./levels";
import { nameOf } from "./map";
import { DIM, GOLD, NAVY } from "./panel";
import { ENDLESS, type Progress } from "./record";
import { grouped } from "./words";

export function drawTitle(canvas: Canvas, progress: Progress, balloon: Balloon, clock: number): void {
  const small = canvas.rows < 24;
  let row = Math.ceil(drawName(canvas, balloon, clock, small) / 2) + 1;
  canvas.center(row, "Back when an agent needs me", { color: 0xffffff, back: behind(canvas, row + 1), bold: true });
  row = Math.max(row + 2, canvas.rows - (small ? 7 : 9));
  const { level, bosses } = progress;
  const to = level === ENDLESS ? nameOf(level) : `${level + 1} · ${nameOf(level)}${bosses.includes(level) ? ", at the boss" : ""}`;
  const lit = Math.floor(clock * 1.6) % 3 !== 2;
  canvas.center(row, `   W  Fly to ${to}   `, { color: NAVY, back: lit ? GOLD : 0xffeeb0, bold: true });
  drawChoice(canvas, row + 2, progress, balloon);
}

/** In large letters, where there is room; says where it ends. */
function drawName(canvas: Canvas, balloon: Balloon, clock: number, small: boolean): number {
  const lines = ["HIGH", "FL@@N"];
  if (widthOf(lines.at(-1)!) + 4 >= canvas.width || canvas.rows < 20) {
    canvas.center(2, "  High Floon  ", { color: GOLD, back: NAVY, bold: true });
    return 4;
  }
  let y = small ? 3 : Math.max(6, Math.round(canvas.height * 0.12));
  for (const line of lines) {
    const x = Math.round((canvas.width - widthOf(line)) / 2);
    const begins = write(canvas, x, y, line, (row) => mix(0xffffff, 0xffe3a8, row / 7), 0x16224a);
    // The two O of the word have taken off.
    const at = line.indexOf("@@");
    if (at >= 0) drawLetters(canvas, [begins[at]!, begins[at + 1]!], y, balloon, clock);
    y += 10;
  }
  return y;
}

function drawLetters(canvas: Canvas, letters: readonly number[], y: number, balloon: Balloon, clock: number): void {
  for (const [n, x] of letters.entries()) {
    const up = Math.round(Math.sin(clock * 1.7 + n * 1.6) * 1.4) - 1;
    const cloth = n === 0 ? balloon : BALLOONS[(BALLOONS.indexOf(balloon) + 1) % BALLOONS.length]!;
    drawBalloon(canvas, x + 3, y + 2 + up, cloth, { scale: 0.76, time: clock });
  }
}

function behind(canvas: Canvas, row: number): Color {
  return mix(canvas.get(Math.floor(canvas.width / 2), Math.min(canvas.height - 1, row * 2)), 0x101a3a, 0.55);
}

function drawChoice(canvas: Canvas, row: number, { stars, levels }: Progress, balloon: Balloon): void {
  const choice = openAt(stars).length > 1;
  const next = nextAt(stars);
  const name = choice ? `◂ ${balloon.name} ▸` : balloon.name;
  const arrived = Object.keys(levels).length;
  const best = arrived > 0 ? `${arrived} of ${LEVELS.length} levels  ·  ` : "";
  canvas.center(row, `  ${best}${grouped(stars)} stars  ·  ${name}  `, { back: NAVY, bold: true });
  const more = next ? `${grouped(next.stars - stars)} more stars for a new balloon` : "All balloons are yours";
  canvas.center(row + 1, `  ${more}  `, { color: DIM, back: NAVY });
  canvas.center(row + 2, choice ? "  S levels   A D balloon   Q leaves  " : "  S levels   Q leaves  ", { color: 0xeccb91, back: NAVY, bold: true });
}
