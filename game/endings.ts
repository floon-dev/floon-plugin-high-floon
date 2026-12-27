// What came of a flight, as it is told after it.

import { nextAt, type Balloon } from "./balloons";
import type { Flight } from "./flight";
import { placeOf } from "./flight";
import { medalOf, nameOf } from "./map";
import { DIM, GOLD, GOOD, type Line } from "./panel";
import { ENDLESS, owed, type Medal, type Progress } from "./record";
import { grouped } from "./words";

export interface Ending {
  says: string;
  /** More points than ever, and how many that were. */
  best: boolean;
  before: number;
  /** A balloon that its stars opened. */
  opened?: Balloon;
  medal?: Medal;
}

/** After a level that was flown to its end. */
export function arrivalLines(flight: Flight, ending: Ending, progress: Progress): Line[] {
  const level = flight.level ?? 0;
  const medal = medalOf(ending.medal ?? 1);
  const lines: Line[] = [
    { text: ending.says, color: GOLD, bold: true },
    { text: `You arrived in ${nameOf(level)}`, bold: true },
    { text: "" },
    { text: `● ${medal.says}`, color: medal.color, bold: true },
    { text: "" },
    { text: `${grouped(flight.score)} points`, bold: true },
  ];
  if (ending.best) lines.push({ text: `${grouped(flight.score - ending.before)} more than before`, color: DIM });
  lines.push(done(flight), { text: "" }, ...stars(ending, progress), { text: "" });
  const next = level + 1;
  const on = next === ENDLESS ? "W flies beyond Prod, without an end" : `W flies on to ${next + 1} · ${nameOf(next)}`;
  lines.push({ text: owed(progress) > 0 && next < ENDLESS ? "W opens what the boss left" : on, bold: true });
  return [...lines, { text: "S levels  ·  Q leaves", color: DIM }];
}

/** After a fall. */
export function fallLines(flight: Flight, ending: Ending, progress: Progress): Line[] {
  const lines: Line[] = [{ text: ending.says, color: GOLD, bold: true }, { text: "" }];
  if (flight.level === undefined) {
    lines.push({ text: `${grouped(flight.score)} points`, bold: true });
    if (ending.best) lines.push({ text: ending.before > 0 ? `Your best: ${grouped(flight.score - ending.before)} more than before` : "Your best flight", color: GOOD, bold: true });
    else lines.push({ text: `Best ${grouped(progress.best)}`, color: DIM });
    lines.push({ text: `${grouped(flight.x)} m far, up to ${placeOf(flight.region)}` });
  } else if (flight.boss) {
    const left = Math.ceil((flight.boss.hp / flight.boss.most) * 100);
    lines.push({ text: `${flight.boss.is.name} had ${left} % left`, bold: true });
  } else {
    lines.push({ text: `${grouped(flight.toBoss)} m before the boss of ${flight.place.name}`, bold: true });
  }
  lines.push(done(flight), { text: "" }, ...stars(ending, progress), { text: "" });
  if (flight.level !== undefined && progress.bosses.includes(flight.level)) {
    return [...lines, { text: "W again, from the boss", bold: true }, { text: "E from the start  ·  S levels  ·  Q leaves", color: DIM }];
  }
  return [...lines, { text: "W again", bold: true }, { text: "S levels  ·  Q leaves", color: DIM }];
}

function done({ told, stars }: Flight): Line {
  const did = [`${stars} stars`, `${told.downed} hit`, told.chain > 1 ? `combo ×${told.chain}` : ""];
  return { text: did.filter(Boolean).join("  ·  ") };
}

function stars({ opened }: Ending, progress: Progress): Line[] {
  if (opened) return [{ text: `A new balloon is yours: ${opened.name}`, color: GOOD, bold: true }];
  const next = nextAt(progress.stars);
  return next ? [{ text: `${grouped(next.stars - progress.stars)} more stars for a new balloon`, color: DIM }] : [];
}
