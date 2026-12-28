// What is shown around a flight: points, lives, what there is to throw, and
// what the agents do.

import type { Agent } from "../status";
import { mix, type Canvas, type Color } from "./canvas";
import { CHAIN, JET, type Flight } from "./flight";
import { CHASERS } from "./levels";
import { looksOf } from "./looks";
import { colorOf, darken, DIM, GOLD, NAVY } from "./screens/ui";
import { cellsIn, grouped } from "./words";

const EMPTY = 0x5a6378;

/** The row at the top: lives, stars, points, the wind, and how far it is. */
export function drawTop(canvas: Canvas, flight: Flight, clock: number): void {
  darken(canvas, 0);
  const score = canvas.columns < 76 ? grouped(flight.score) : `${grouped(flight.score)} points`;
  const middle = Math.floor(canvas.columns / 2);
  // With room between them: in many fonts these are wider than a cell.
  for (let n = 0; n < flight.most; n++) canvas.text(1 + n * 2, 0, "♥", { color: n < flight.lives ? 0xff6b6b : EMPTY });
  if (canvas.columns >= 72) {
    canvas.text(3 + flight.most * 2, 0, "★", { color: GOLD });
    canvas.text(5 + flight.most * 2, 0, String(flight.stars), { bold: true });
  }
  canvas.text(middle - 11 - score.length, 0, score, { bold: true });
  // How full the wind is, and how many times points count for it.
  const jet = flight.jet > 0;
  const color = jet ? [GOLD, 0xffffff][Math.floor(clock * 8) % 2]! : mix(0x8fd4ff, GOLD, flight.flow);
  canvas.text(middle - 9, 0, `×${flight.times}`, { color: flight.times > 1 ? GOLD : DIM, bold: true });
  bar(canvas, middle - 6, 0, 15, Math.round((jet ? flight.jet / JET : flight.flow) * 15), color);
  if (flight.level === undefined) {
    const far = `${grouped(flight.x)} m`;
    canvas.text(canvas.columns - far.length - 1, 0, far, { color: 0xe6ebf5 });
    return;
  }
  // How much of the level is behind, up to its boss.
  const wide = canvas.columns < 90 ? 10 : 18;
  const x = canvas.columns - wide - 3;
  bar(canvas, x, 0, wide, Math.round(flight.part * wide), 0xffffff);
  canvas.text(x + wide + 1, 0, "◆", { color: flight.boss && Math.floor(clock * 4) % 2 === 0 ? 0xffffff : 0xff6b5b, bold: true });
  const name = `${flight.level + 1} · ${flight.place.name}`;
  if (x - name.length - 2 > middle + 12) canvas.text(x - name.length - 1, 0, name, { color: 0xe6ebf5 });
}

/** Under it: what there is to use, the boss, and what goes on in a row. */
export function drawArms(canvas: Canvas, flight: Flight): void {
  // Each with its key.
  const show = (row: number, key: string, count: number, most: number, [full, empty]: string, color: Color) => {
    const signs = most > 5 ? `${full} ${count}` : [...full!.repeat(count) + empty!.repeat(Math.max(0, most - count))].join(" ");
    canvas.text(0, row, ` ${key} `, { color: count > 0 ? 0xffffff : DIM, back: 0x2c3a62, bold: true });
    canvas.text(3, row, ` ${signs} `, { color: count > 0 ? color : DIM, back: NAVY, bold: true });
  };
  show(1, "E", flight.cups, flight.mostCups, "●○", 0xe0b48a);
  show(2, "A", flight.sandbags, flight.mostBags, "◆◇", 0xeccb91);
  if (flight.has("shield") > 0) canvas.text(0, 3, flight.isShielded ? " Shield " : ` Shield ${Math.ceil(flight.shield)} s `, { color: flight.isShielded ? 0x9fe8ff : DIM, back: NAVY });
  const gauge = looksOf(flight).map((look) => look.gauge?.(flight)).find((one) => one !== undefined);
  if (gauge) {
    const { name, says, color, warns = false } = gauge;
    const words = typeof says === "string" ? says : " ".repeat(10);
    canvas.text(0, 4, ` ${name} ${words} `, { color: warns ? 0xffffff : mix(color, 0xffffff, 0.35), back: NAVY, bold: warns || typeof says === "string" });
    if (typeof says === "number") bar(canvas, name.length + 2, 4, 10, Math.round(says * 10), warns ? 0xff8a6b : color, NAVY);
  }
  const { boss } = flight;
  if (boss && boss.beaten === undefined) {
    const wide = Math.min(30, Math.floor(canvas.columns * 0.28));
    const { name } = boss.is;
    const left = Math.floor((canvas.columns - name.length - wide - 4) / 2);
    canvas.text(left, 2, ` ${name} ${" ".repeat(wide + 1)}`, { color: 0xffffff, back: NAVY, bold: true });
    bar(canvas, left + name.length + 2, 2, wide, Math.ceil((boss.hp / boss.most) * wide), 0xff6b5b, NAVY);
  }
  if (flight.chain > 1) {
    const text = ` COMBO ×${flight.chain} `;
    canvas.text(canvas.columns - text.length - 9, 1, `${text}${" ".repeat(9)}`, { color: GOLD, back: NAVY, bold: true });
    bar(canvas, canvas.columns - 9, 1, 8, Math.ceil((flight.chained / CHAIN) * 8), GOLD, NAVY);
  }
}

/** What follows is close: what helps. */
export function drawAlarm(canvas: Canvas, { cups, place }: Flight): void {
  const { alarm } = CHASERS[place.chaser ?? "storm"];
  canvas.text(1, 5, cups > 0 ? ` ${alarm} E: espresso ` : ` ${alarm} Into the wind `, { color: 0xffffff, back: 0x8a3fd0, bold: true });
}

/** The row at the bottom: what the agents do meanwhile, and in a flight how to stop it. */
export function drawAgents(canvas: Canvas, agents: readonly Agent[], flies: boolean): void {
  const row = canvas.rows - 1;
  darken(canvas, row);
  let x = 1;
  for (const agent of agents.filter((one) => one.state !== "idle").slice(0, 6)) {
    const waits = agent.state === "waiting";
    const says = waits ? "needs you" : agent.project;
    const wide = agent.name.length + cellsIn(says) + 5;
    if (x + wide > canvas.columns) break;
    canvas.text(x, row, waits ? "!" : "●", { color: waits ? GOLD : colorOf(agent), bold: true });
    canvas.text(x + 2, row, agent.name, { bold: true });
    canvas.text(x + 3 + agent.name.length, row, says, { color: waits ? GOLD : DIM });
    x += wide;
  }
  if (x === 1) {
    const none = "No agent works right now";
    canvas.text(1, row, none, { color: DIM });
    x += none.length;
  }
  const way = "Space pauses";
  if (flies && x + way.length + 1 < canvas.columns) canvas.text(canvas.columns - way.length - 1, row, way, { color: DIM });
}

/** Until when each hint shows, in seconds of the flight. */
const HINTS: readonly [until: number, says: string][] = [
  [4, "W rises, S sinks. Or hold the mouse button"],
  [8, "D fires a flare, A throws a sandbag"],
  [12.5, "E drinks an espresso: fast, and nothing harms you"],
  [16.5, "A storm follows you. In the wind you are faster than it"],
  [20.5, "Blue rings make you faster, cups bring espresso"],
  [24.5, "Hit or pass close to something: in a row it counts more"],
];

/** The keys, for whoever is new. */
export function drawHints(canvas: Canvas, { time }: Flight): void {
  const hint = HINTS.find(([until]) => time < until)?.[1];
  if (hint) canvas.center(canvas.rows - 4, `  ${hint}  `, { back: NAVY, bold: true });
}

function bar(canvas: Canvas, x: number, row: number, wide: number, full: number, color: Color, back?: Color): void {
  canvas.text(x, row, "━".repeat(full), { color, back, bold: true });
  canvas.text(x + full, row, "━".repeat(Math.max(0, wide - full)), { color: EMPTY, back });
}
