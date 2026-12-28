// Simulated players, to see whether a flight is fair and how long it lasts.
// They see late, aim a little off and tap a key, as people do.

import { Flight, type Controls, type Setup } from "./flight";
import { between, seeded } from "./random";
import { rulesOf } from "./rules";
import { clamp, DOWN, SKY } from "./space";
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
    const need = goal - (flight.y + flight.speedUp * 0.28);
    this.seen.push(flight.turned ? -need : need);
    const now = this.seen.length > late / STEP ? this.seen.shift()! : 0;
    if (now > 0.4 && flight.time > this.until - 0.06) this.until = flight.time + 0.2;
    // The storm is near, or it is about to end: an espresso.
    const boost = flight.boost === 0 && flight.jet === 0 && (flight.ahead - flight.leans(flight.y) < 20 + ahead * 14 || flight.ice > 0.92 || (flight.lives === 1 && flight.told.hits > 0 && flight.safe > 0));
    return { burn: flight.time < this.until, vent: now < -9, boost, ...this.throws(flight) };
  }

  /** Fires at what is ahead, and throws at what is below. */
  private throws(flight: Flight): { fire: boolean; drop: boolean } {
    const { late, off } = this.pilot;
    if (flight.time < this.ready) return { fire: false, drop: false };
    const { course, boss, x, y } = flight;
    const from = y + (flight.turned ? DOWN - 3 : 3 - DOWN);
    const near = 2.6 + off * 0.5;
    const target = course.hazards.some(
      (one) => !one.done && !one.thrown && (one.kind === "goose" || one.kind === "bug" || one.kind === "plane" || one.kind === "shot" || one.kind === "icicle" || one.kind === "snowman" || one.kind === "wall" || (one.kind === "bar" && one.tough !== undefined))
        && one.x > x + 4 && one.x < x + 70 && (one.kind === "wall" || Math.abs(one.y - from) < near),
    );
    const fire = target || (boss !== undefined && boss.beaten === undefined && boss.x < x + 85 && Math.abs(boss.y - from) < 6 + off * 0.5);
    const below = !flight.turned && boss !== undefined && boss.beaten === undefined && boss.x < x + 66 && from - boss.y > 14 && from - boss.y < 34;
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
  const { up, down } = course.reachAt(x + speed * 0.4);
  const turned = up > down;
  if (boss && boss.beaten === undefined) goal = boss.attack === "wall" ? boss.gap : boss.y + (turned ? 3 - DOWN : DOWN - 3);
  for (const rule of rulesOf(flight.place)) goal = rule.goal?.(flight, at) ?? goal;
  const soon = course.hazards.filter((one) => !one.done && !one.thrown && one.kind !== "wall" && one.kind !== "void" && one.kind !== "block" && !(one.kind === "bar" && !one.tough) && !(one.kind === "shot" && one.cold && flight.ice < 0.3) && one.x > x - 8 && one.x < x + speed * ahead + 14);
  for (const one of soon) {
    const [half, y] =
      one.kind === "goose" ? [2.6 + one.swing, one.y]
      : one.kind === "bug" ? [2.6, one.y]
      : one.kind === "shot" ? [1.8, one.y + one.speed.y * Math.max(0, (one.x - x) / (speed - one.speed.x))]
      : one.kind === "turbine" ? [6.5, one.y]
      : one.kind === "plane" ? [1.8, one.y]
      : one.kind === "icicle" ? [2.4, one.y - 8]
      : [4.4, one.y];
    const over = y + half + down + 1;
    const under = y - half - up - 1;
    if (goal > under && goal < over) {
      const mustRise = one.kind === "storm" || one.kind === "turbine";
      goal = mustRise || over - goal < goal - under || under < 20 ? over : under;
      if (goal > 58 && !mustRise) goal = under;
    }
  }
  goal = pastBars(flight, goal, at);
  const ground = Math.max(...[0, 0.2, 0.4, 0.6].map((part) => course.ground(x + speed * part * 1.2)));
  const rock = Math.min(...[0, 0.2, 0.4].map((part) => course.ceiling(x + speed * part)));
  return Math.min(Math.max(goal, ground + down + 2), rock - up - 2);
}

/** The height nearest to `goal` where nothing solid is in the way soon. */
function pastBars(flight: Flight, goal: number, at: number): number {
  const { course, x, speed } = flight;
  // So large, one sees them from farther away.
  const soon = at + speed * 0.4 + 14;
  const bars = course.hazards.filter((one) => one.kind === "bar" && !one.tough && !one.rests && !one.done && one.x + one.half > x - 5 && one.x - one.half < soon);
  if (bars.length === 0) return goal;
  const { up, down } = course.reachAt(x);
  // Between them, from the ground up, as far as the balloon fits.
  const edges = bars.map((one) => (one.kind === "bar" ? { from: one.y - one.tall / 2, to: one.y + one.tall / 2 } : { from: 0, to: 0 })).sort((a, b) => a.from - b.from);
  let low = course.ground(at);
  let best: number | undefined;
  for (const { from, to } of [...edges, { from: SKY, to: SKY }]) {
    const room = from - low - up - down;
    if (room > 0) {
      // With room for it, one keeps away from the edges.
      const spare = Math.min(4.5, room / 2);
      const near = clamp(goal, low + down + spare, from - up - spare);
      if (best === undefined || Math.abs(near - goal) < Math.abs(best - goal)) best = near;
    }
    low = Math.max(low, to);
  }
  return best ?? goal;
}
