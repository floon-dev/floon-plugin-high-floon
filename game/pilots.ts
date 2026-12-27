// Simulated players, to see whether a flight is fair and how long it lasts.
// They see late, aim a little off and tap a key, as people do.

import { DOWN, UP } from "./course";
import { Flight, type Controls, type Setup } from "./flight";
import { between, seeded } from "./random";
import { STEP } from "./time";

export interface Pilot {
  /** Seconds until what they see reaches the finger. */
  late: number;
  /** How far off they aim, in metres. */
  off: number;
  /** How far ahead they look, in seconds. */
  ahead: number;
}

export const PILOTS: Record<string, Pilot> = {
  first: { late: 0.33, off: 7, ahead: 0.35 },
  some: { late: 0.26, off: 4, ahead: 0.55 },
  good: { late: 0.2, off: 2, ahead: 0.7 },
  perfect: { late: 0, off: 0, ahead: 0.8 },
};

/** Flies a balloon by itself. */
export class Autopilot {
  private readonly random;
  private readonly seen: number[] = [];
  private error = 0;
  private until = 0;
  private change = 0;
  /** When it can fire or throw again. */
  private ready = 0;

  constructor(seed: number, private readonly pilot: Pilot) {
    this.random = seeded(seed + 1);
  }

  controls(flight: Flight): Controls {
    const { late, off, ahead } = this.pilot;
    if (flight.time > this.change) {
      this.error = between(this.random, -off, off);
      this.change = flight.time + between(this.random, 0.4, 1.2);
    }
    const goal = aim(flight, ahead) + this.error;
    // Where it will be soon, if nothing is done.
    this.seen.push(goal - (flight.y + flight.speedUp * 0.28));
    const now = this.seen.length > late / STEP ? this.seen.shift()! : 0;
    if (now > 0.4 && flight.time > this.until - 0.06) this.until = flight.time + 0.2;
    // The storm is near, or it is about to end: an espresso.
    const boost = flight.boost === 0 && flight.jet === 0 && (flight.ahead < 20 + ahead * 14 || (flight.lives === 1 && flight.told.hits > 0 && flight.safe > 0));
    return { burn: flight.time < this.until, vent: now < -9, boost, ...this.throws(flight) };
  }

  /** Fires at what is ahead, and throws at what is below. */
  private throws(flight: Flight): { fire: boolean; drop: boolean } {
    const { late, off } = this.pilot;
    if (flight.time < this.ready) return { fire: false, drop: false };
    const { course, boss, x, y } = flight;
    const from = y - DOWN + 3;
    const near = 2.6 + off * 0.5;
    const target = course.hazards.some(
      (one) => !one.done && !one.thrown && (one.kind === "goose" || one.kind === "bug" || one.kind === "plane" || one.kind === "shot")
        && one.x > x + 4 && one.x < x + 70 && Math.abs(one.y - from) < near,
    );
    const fire = target || (boss !== undefined && boss.beaten === undefined && boss.x < x + 85 && Math.abs(boss.y - from) < 6 + off * 0.5);
    const below = boss !== undefined && boss.beaten === undefined && boss.x < x + 66 && from - boss.y > 14 && from - boss.y < 34;
    const blocked = course.hazards.some((one) => one.kind === "turbine" && !one.done && !one.thrown && one.x > x + 25 && one.x < x + 38 && from - one.y > 0 && from - one.y < 22);
    const drop = flight.sandbags > 0 && (below || blocked);
    if (fire || drop) this.ready = flight.time + 0.22 + late * 0.5;
    return { fire, drop };
  }
}

/** Flies until it is over, or for `most` seconds. */
export function fly(seed: number, pilot: Pilot, most = 600, setup: Setup = {}): Flight {
  const flight = new Flight(seed, setup);
  const autopilot = new Autopilot(seed, pilot);
  while (!flight.over && !flight.won && flight.time < most) {
    flight.step(autopilot.controls(flight));
    flight.events = [];
    if (flight.offers) flight.take(0);
  }
  return flight;
}

/** The height to go for: the stream, unless something is in the way. */
function aim(flight: Flight, ahead: number): number {
  const { course, x, speed } = flight;
  const at = x + speed * ahead * 0.55;
  const next = course.streams.find((one) => one.to > at);
  const { boss } = flight;
  let goal = course.streamAt(at)?.y ?? next?.points[0]?.y ?? 38;
  if (boss && boss.beaten === undefined) goal = boss.attack === "wall" ? boss.gap : boss.y + DOWN - 3;
  const soon = course.hazards.filter((one) => !one.done && !one.thrown && one.x > x - 8 && one.x < x + speed * ahead + 14);
  for (const one of soon) {
    const [half, y] =
      one.kind === "goose" ? [2.6 + one.swing, one.y]
      : one.kind === "bug" ? [2.6, one.y]
      : one.kind === "shot" ? [1.8, one.y + one.speed.y * Math.max(0, (one.x - x) / (speed - one.speed.x))]
      : one.kind === "bolt" ? [(one.to - one.from) / 2, one.y]
      : one.kind === "turbine" ? [6.5, one.y]
      : one.kind === "plane" ? [1.8, one.y]
      : [4.4, one.y];
    const over = y + half + DOWN + 1;
    const under = y - half - UP - 1;
    if (goal > under && goal < over) {
      const mustRise = one.kind === "storm" || one.kind === "turbine";
      goal = mustRise || over - goal < goal - under || under < 20 ? over : under;
      if (goal > 58 && !mustRise) goal = under;
    }
  }
  const ground = Math.max(...[0, 0.2, 0.4, 0.6].map((part) => course.ground(x + speed * part * 1.2)));
  const rock = Math.min(...[0, 0.2, 0.4].map((part) => course.ceiling(x + speed * part)));
  return Math.min(Math.max(goal, ground + DOWN + 2), rock - UP - 2);
}
