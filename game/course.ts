// The sky ahead: where the wind blows, what is in the way, and what there is
// to collect. Made bit by bit, always a little further than can be seen.
//
// All is measured in metres: the sky is 64 high, on every screen.

import type { BirdKind, BugKind, PlaneKind } from "./creatures";
import { BANNERS, levelAt, type Level } from "./levels";
import { between, oneOf, type Random } from "./random";

export const SKY = 64;
/** How far the balloon reaches from the middle of its envelope. */
export const UP = 4.2;
export const DOWN = 8.6;
/** Where the middle of the envelope can be. */
export const HIGHEST = SKY - UP - 1;

/** A stream of wind to ride: it winds through the points. */
export interface Stream {
  from: number;
  to: number;
  /** Half its width. */
  half: number;
  points: { x: number; y: number }[];
  /** Something special waits in it. */
  moment?: Moment;
}
export type Moment = "formation" | "canyon" | "lightning" | "rings" | "bugs";
export type PeakKind = "mountain" | "tower" | "pyramid" | "mesa" | "rock" | "ice";

interface Danger {
  x: number;
  y: number;
  /** Behind the balloon, or hit: it does nothing any more. */
  done?: boolean;
  /** How near the balloon came. */
  near?: number;
  /** Hit by this many flares. */
  hurt?: number;
  /** Thrown out of the way: how fast. */
  thrown?: { x: number; y: number };
}
export type Hazard = Danger &
  (
    | { kind: "goose"; is: BirdKind; swing: number; phase: number }
    | { kind: "storm"; phase: number }
    | { kind: "rain" }
    | { kind: "turbine"; phase: number }
    | { kind: "plane"; is: PlaneKind; text: string }
    // Flies at the balloon, until it is close.
    | { kind: "bug"; is: BugKind; phase: number }
    // Strikes between two heights as the balloon comes near.
    | { kind: "bolt"; from: number; to: number }
    // What a boss fires. It stays at the height `until`, where it has one,
    // falls, or follows the balloon.
    | { kind: "shot"; speed: { x: number; y: number }; until?: number; falls?: number; homes?: boolean }
  );

export interface Star {
  x: number;
  y: number;
  big: boolean;
  taken?: boolean;
}
/** A parcel; one with `from` is what an agent sent as it finished. */
export interface Gift {
  x: number;
  y: number;
  holds: "mend" | "bags" | "coffee" | "duck";
  from?: string;
  taken?: boolean;
}
/** Whoever flies through one gets faster for a moment. */
export interface Ring {
  x: number;
  y: number;
  taken?: boolean;
}
export interface Peak {
  kind: PeakKind;
  x: number;
  half: number;
  height: number;
}

export const SIZE = { goose: 2.1, storm: { x: 8.5, y: 4 }, rain: { x: 8, y: 3.6 }, blades: 6.5, plane: 2.4, bug: 2, shot: 1.3 };
/** How fast a bug follows up and down. */
function turnOf(x: number): number {
  return 5 + 6 * hardness(x) + Math.min(4, x / 4000);
}

/** From 0 at the start towards 1: how hard it is after `x` metres. */
function hardness(x: number): number {
  return 1 - Math.exp(-Math.max(0, x - 350) / 2600);
}

/** How fast the wind carries, without a stream: ever faster. */
export function speedAt(x: number): number {
  return 37 + 19 * hardness(x) + Math.min(18, x * 0.0014);
}

/** How long a region is where they never end, and the first one. */
const REGION = 1700;
const FIRST = 1500;
/** How long before its end the special part of a region begins. */
const SPECIAL = 850;
/** How much faster it goes through a canyon. */
const RUSH = 1.28;
const ROCK = 130;
/** From how far ahead on a new region shows: farther than one sees, in the widest window too. */
const BORDER = 215;

export interface Start {
  /** Only this level; without it, one after the other, without an end. */
  level?: number;
  /** Right before its boss. */
  atBoss?: boolean;
}

export class Course {
  readonly streams: Stream[] = [];
  hazards: Hazard[] = [];
  stars: Star[] = [];
  gifts: Gift[] = [];
  rings: Ring[] = [];
  peaks: Peak[] = [];
  /** Up to where it is made. */
  private made = 30;
  private lastY = 38;
  private lastMend = -350;
  private lastBags = -60;
  private lastCoffee = -120;
  private lastDuck = -300;
  private lastRing = 0;
  /** Which region is being made, and whether its special part is. */
  region: number;
  /** Where that begins, and how long it is until the boss. */
  began = 0;
  long: number;
  /** Where the balloon sets off. */
  readonly from: number = 0;
  private special = false;
  /** Where the sky gets empty for a boss, until `goOn`. */
  arena: number | undefined;
  private readonly bumps: number[];

  constructor(private readonly random: Random, private readonly start: Start = {}) {
    this.bumps = Array.from({ length: 64 }, () => random());
    this.region = start.level ?? 0;
    this.long = start.level === undefined ? FIRST : levelAt(start.level).long;
    if (start.atBoss) {
      this.from = this.long - 100;
      this.made = this.from - 60;
      this.special = true;
      this.lastMend = this.lastBags = this.lastCoffee = this.lastDuck = this.lastRing = this.from;
    }
  }

  /** How far it is for how hard it is: each level begins a little harder. */
  private effort(x: number): number {
    const { level } = this.start;
    return level === undefined ? x * 1.3 : level * 640 + Math.max(0, x) * 0.85;
  }
  private hard(x: number): number {
    return hardness(this.effort(x));
  }
  /** How fast the wind carries at `x`. */
  pace(x: number): number {
    return speedAt(this.effort(x)) * this.rush(x);
  }
  /** How fast a bug follows up and down at `x`. */
  turn(x: number): number {
    return turnOf(this.effort(x));
  }

  /** The level whose land is at `x`. */
  levelOf(x: number): Level {
    return levelAt(x < this.began + BORDER && this.region > (this.start.level ?? 0) ? this.region - 1 : this.region);
  }

  /** Makes what is missing up to `x`, and forgets what is behind `past`. */
  reach(x: number, past: number): void {
    while (this.made < x) this.extend();
    while (this.streams[0] && this.streams[0].to < past) this.streams.shift();
    // Those hit fly along for a while, and are gone once they fell.
    this.hazards = this.hazards.filter((one) => one.x > past - (one.kind === "plane" ? 60 : 0) && !(one.thrown && one.y < -20));
    this.stars = this.stars.filter((one) => one.x > past && !one.taken);
    this.gifts = this.gifts.filter((one) => one.x > past && !one.taken);
    this.rings = this.rings.filter((one) => one.x > past);
    this.peaks = this.peaks.filter((one) => one.x + one.half > past);
  }

  /** How high the ground is. */
  ground(x: number): number {
    const at = x / 26;
    const step = Math.floor(at);
    const part = (1 - Math.cos((at - step) * Math.PI)) / 2;
    const bump = (n: number) => this.bumps[((n % 64) + 64) % 64]!;
    const flat = this.levelOf(x).water ? 0.15 : 1;
    let height = 3 + 4 * flat * (bump(step) * (1 - part) + bump(step + 1) * part);
    for (const peak of this.peaks) {
      const side = 1 - Math.abs(x - peak.x) / peak.half;
      if (side > 0) height = Math.max(height, rises(peak, x, side));
    }
    const canyon = this.canyonAt(x);
    if (canyon) height = Math.max(height, (canyon.y - DOWN - canyon.room - this.rough(x)) * canyon.part);
    return height;
  }

  /** Where rock hangs into the sky: only in a canyon, else nowhere. */
  ceiling(x: number): number {
    const canyon = this.canyonAt(x);
    if (!canyon) return Infinity;
    // From above what the highest window shows.
    return ROCK - (ROCK - (canyon.y + UP + canyon.room + this.rough(x + 400))) * canyon.part;
  }

  /** How much faster it goes at `x`. */
  rush(x: number): number {
    return 1 + (RUSH - 1) * (this.canyonAt(x)?.part ?? 0);
  }

  private rough(x: number): number {
    return 1.6 + Math.sin(x * 0.31) * 1.1 + Math.sin(x * 0.83) * 0.5;
  }

  private canyonAt(x: number): { y: number; room: number; part: number } | undefined {
    const stream = this.streams.find((one) => one.moment === "canyon" && x > one.from && x < one.to);
    if (!stream) return undefined;
    const part = clamp(Math.min(x - stream.from - 10, stream.to - x) / 45, 0, 1);
    return part > 0 ? { y: middle(stream, x), room: 7 - 2.5 * this.hard(x), part } : undefined;
  }

  /** The middle of the stream at `x`, if one blows there. */
  streamAt(x: number): { y: number; half: number } | undefined {
    const stream = this.streams.find((one) => x >= one.from && x <= one.to);
    return stream && { y: middle(stream, x), half: stream.half };
  }

  /** The stream at `x`, or how it goes on from the last or to the next. */
  private wayAt(x: number): number {
    const here = this.streamAt(x);
    if (here) return here.y;
    const next = this.streams.find((one) => one.from > x);
    if (next) return next.points[0]!.y;
    return this.streams.at(-1)?.points.at(-1)!.y ?? 38;
  }

  private extend(): void {
    const { random } = this;
    const from = this.made;
    const hard = this.hard(from);
    const end = this.began + this.long;
    const special = end - SPECIAL;
    if (this.arena === undefined && from >= end) this.arena = from;
    const calm = this.arena !== undefined;
    let moment: Moment | undefined;
    if (!calm && !this.special && from >= special) {
      this.special = true;
      moment = levelAt(this.region).moment;
    }
    const speed = speedAt(this.effort(from)) * 1.35 * (moment === "canyon" ? RUSH : 1);
    // It rises and falls no faster than the balloon can follow.
    const climb = 15 + 5 * hard;
    const points = [{ x: from, y: from < 100 ? 38 : clamp(this.lastY + between(random, -10, 10), 24, 52) }];
    let x = from;
    let y = points[0]!.y;
    const stop = calm || moment ? Infinity : this.special ? end : special;
    for (let count = moment ? 5 : 4 + Math.floor(random() * 4); count > 0 && x < stop; count--) {
      const length = between(random, 48, 86);
      const most = ((climb / speed) * length * 2) / Math.PI;
      // Away from the edge it is at, rather than along it.
      const upwards = random() < (HIGHEST - y) / (HIGHEST - 20);
      y = clamp(y + (upwards ? 1 : -1) * between(random, most * 0.45, most), 21, 55);
      x += length;
      points.push({ x, y });
    }
    const stream: Stream = { from, to: x, points, half: 7 - 1.8 * hard, moment };
    this.streams.push(stream);
    this.fill(stream, calm);
    this.lastY = y;
    this.made = x + between(random, 26, 48);
  }

  private fill(stream: Stream, calm: boolean): void {
    const { random } = this;
    const blocked = calm ? [] : stream.moment ? this.moments(stream, stream.moment) : this.dangers(stream);
    this.scatter(stream, blocked);
    const place = () => {
      const x = between(random, stream.from + 40, stream.to - 20);
      return { x, y: middle(stream, x) };
    };
    if (stream.to - this.lastMend > 1000) {
      const at = place();
      this.gifts.push({ ...at, holds: "mend" });
      this.lastMend = at.x;
    }
    if (stream.to - this.lastCoffee > (calm ? 380 : 430)) {
      const at = place();
      this.gifts.push({ ...at, holds: "coffee" });
      this.lastCoffee = at.x;
    }
    if (!calm && stream.to - this.lastDuck > 1150) {
      const at = place();
      this.gifts.push({ ...at, holds: "duck" });
      this.lastDuck = at.x;
    }
    if (!calm && stream.moment !== "rings" && stream.to - this.lastRing > 330) {
      const at = place();
      this.rings.push(at);
      this.lastRing = at.x;
    }
    if (stream.to - this.lastBags > (calm ? 260 : 480)) {
      const at = place();
      this.gifts.push({ ...at, holds: "bags" });
      this.lastBags = at.x;
    }
  }

  private dangers(stream: Stream): number[] {
    const { random } = this;
    const blocked: number[] = [];
    let last: string | undefined;
    for (let x = Math.max(stream.from + 14, 125); x < stream.to - 6; ) {
      const hard = this.hard(x);
      const all = this.kindsAt(x);
      const others = all.filter((kind) => kind !== last);
      const kinds = others.length > 0 ? others : all;
      // One that finds no room leaves it to another.
      for (let tries = 0; tries < 4; tries++) {
        const kind = oneOf(random, kinds);
        if (!this.place(kind, x, hard, blocked)) continue;
        last = kind;
        break;
      }
      x += between(random, 0.75, 1.25) * (60 - 26 * hard - Math.min(12, this.effort(x) / 900)) / levelAt(this.region).crowd;
    }
    return blocked;
  }

  /** The dangers of a special part. */
  private moments(stream: Stream, moment: Moment): number[] {
    const { random } = this;
    const blocked: number[] = [];
    const hard = this.hard(stream.from);
    const { bird, bug } = levelAt(this.region).flies;
    if (moment === "formation") {
      // Wave after wave, above and below, and some right in the way.
      let above = random() < 0.5;
      for (let x = stream.from + 60; x < stream.to - 20; x += 62) {
        const way = this.wayAt(x + 6);
        const [side, near] = above ? [1, way + UP + 6] : [-1, way - DOWN - 6];
        for (const [back, out] of [[0, 0], [6, 4.5], [12, 9], [18, 13.5]] as const) {
          const y = near + side * out;
          if (y > 12 && y < SKY - 2) this.hazards.push({ kind: "goose", is: bird, x: x + back, y, swing: 0.4, phase: x });
        }
        this.hazards.push({ kind: "bug", is: bug, x: x + 34, y: way + between(random, -8, 8), phase: random() * 7 });
        above = !above;
      }
    } else if (moment === "lightning") {
      const spare = 5.5 - 2.5 * hard;
      let above = random() < 0.5;
      for (let x = stream.from + 50; x < stream.to - 10; x += between(random, 30, 40)) {
        const ways = around(x, 6).map((at) => this.wayAt(at));
        const bolt = above ? { from: Math.max(...ways) + UP + spare, to: SKY } : { from: 0, to: Math.min(...ways) - DOWN - spare };
        this.hazards.push({ kind: "bolt", x, y: (bolt.from + bolt.to) / 2, ...bolt });
        above = random() < 0.25 ? above : !above;
      }
    } else if (moment === "rings") {
      // One ring after the other: as fast as it gets.
      for (let x = stream.from + 40; x < stream.to - 20; x += 58) this.rings.push({ x, y: this.wayAt(x) });
      for (let x = stream.from + 110; x < stream.to - 40; x += 116) {
        const above = random() < 0.5;
        const y = this.wayAt(x) + (above ? UP + 8 : -DOWN - 8);
        if (y > 13 && y < SKY - 3) this.hazards.push({ kind: "goose", is: bird, x, y, swing: 0.6, phase: random() * 7 });
      }
    } else if (moment === "bugs") {
      // A swarm: more than one can dodge, and good to shoot at.
      for (let x = stream.from + 60; x < stream.to - 30; x += 64 - 14 * hard) {
        for (const side of [-1, 1]) this.hazards.push({ kind: "bug", is: bug, x: x + side * 5, y: clamp(this.wayAt(x) + side * between(random, 5, 12), 18, SKY - 5), phase: random() * 7 });
      }
    } else {
      // The rock is danger enough; bugs come through it.
      for (let x = stream.from + 120; x < stream.to - 60; x += between(random, 80, 110)) {
        this.hazards.push({ kind: "bug", is: bug, x, y: this.wayAt(x), phase: random() * 7 });
      }
    }
    return blocked;
  }

  /** The boss is gone: the next region begins, with danger a little ahead. */
  goOn(x: number): void {
    this.region += 1;
    this.began = x;
    this.long = REGION;
    this.special = false;
    this.arena = undefined;
    for (const stream of this.streams) if (stream.from > x + 120) this.dangers(stream);
  }

  /** What a level has in the way; all the more, the farther. */
  private kindsAt(x: number): readonly Kind[] {
    const { dangers, later } = levelAt(this.region);
    return x - this.began > this.long * 0.45 ? [...dangers, ...later] : dangers;
  }

  /** Sets one beside the stream, with room for the balloon in it. */
  private place(kind: Kind, x: number, hard: number, blocked: number[]): boolean {
    const { random } = this;
    const spare = 6 - 3.4 * hard;
    const low = Math.min(...around(x, 12).map((at) => this.wayAt(at))) - DOWN - spare;
    const high = Math.max(...around(x, 12).map((at) => this.wayAt(at))) + UP + spare;
    const phase = random() * 7;
    const { bird, bug, plane } = levelAt(this.region).flies;
    switch (kind) {
      case "goose": {
        const swing = between(random, 0, 1.5 + 2 * hard);
        const above = high + swing + SIZE.goose;
        const below = low - swing - SIZE.goose;
        const y = random() < 0.5 && above < SKY - 3 ? above : below;
        if (y < 14 || y > SKY - 3) return false;
        this.hazards.push({ kind, is: bird, x, y, swing, phase });
        return true;
      }
      case "flock": {
        const y = random() < 0.5 && high + 7 < SKY - 2 ? high + 5 : low - 5;
        if (y < 16 || y > SKY - 6) return false;
        for (const [back, side] of [[0, 0], [5, 3], [5, -3], [10, 5.5]] as const) {
          this.hazards.push({ kind: "goose", is: bird, x: x + back, y: y + side * 0.8, swing: 0.6, phase });
        }
        return true;
      }
      case "bug": {
        const y = clamp(this.wayAt(x) + between(random, -14, 14), 18, SKY - 5);
        this.hazards.push({ kind, is: bug, x, y, phase });
        return true;
      }
      case "bugs": {
        for (const side of [-9, 9]) {
          this.hazards.push({ kind: "bug", is: bug, x: x + side, y: clamp(this.wayAt(x) + side, 18, SKY - 5), phase: phase + side });
        }
        return true;
      }
      case "crossing": {
        // Right in the stream: out of it for a moment, and back.
        const y = this.wayAt(x);
        if (y < 30 || y > 47 || !this.streamAt(x)) return false;
        this.hazards.push({ kind: "goose", is: bird, x, y: y + between(random, -2, 2), swing: 0.5, phase });
        blocked.push(x);
        return true;
      }
      case "peak": {
        const height = Math.min(low, between(random, 12, 20 + 22 * hard));
        if (height < 11) return false;
        const of = levelAt(this.region).peaks;
        const half = of === "tower" ? between(random, 4, 7.5) : height * (of === "pyramid" ? 0.95 : of === "mesa" ? between(random, 0.5, 0.8) : between(random, 0.75, 1.15));
        this.peaks.push({ kind: of, x, half, height });
        return true;
      }
      case "storm": {
        // Below the stream: its lightning strikes who flies under it.
        const y = low - SIZE.storm.y;
        if (y < 19) return false;
        this.hazards.push({ kind, x, y, phase });
        return true;
      }
      case "rain": {
        const y = high + SIZE.rain.y;
        if (y > SKY - 4) return false;
        this.hazards.push({ kind, x, y });
        return true;
      }
      case "turbine": {
        const y = Math.min(low - SIZE.blades, between(random, 16, 34));
        if (y < 14) return false;
        this.hazards.push({ kind, x, y, phase });
        return true;
      }
      case "plane": {
        const y = random() < 0.5 && high + 4 < SKY - 4 ? high + 3 : low - 3;
        if (y < 18 || y > SKY - 4) return false;
        this.hazards.push({ kind, is: plane, x, y, text: oneOf(random, random() < 0.65 ? levelAt(this.region).banners : BANNERS) });
        return true;
      }
    }
  }

  /** Stars lie in the stream, and some where it takes courage. */
  private scatter(stream: Stream, blocked: number[]): void {
    const { random } = this;
    for (let x = stream.from + 14; x < stream.to - 30; ) {
      const count = 5 + Math.floor(random() * 4);
      const bend = between(random, -2.5, 2.5);
      for (let n = 0; n < count; n++) {
        const at = x + n * 5;
        if (at > stream.to || blocked.some((one) => Math.abs(one - at) < 9)) continue;
        const y = middle(stream, at) + bend * Math.sin((n / (count - 1)) * Math.PI);
        this.stars.push({ x: at, y, big: false });
      }
      x += count * 5;
      if (random() < 0.45) {
        const at = x + 8;
        const side = random() < 0.5 ? 1 : -1;
        const y = clamp(this.wayAt(at) + side * between(random, 10, 15), 16, HIGHEST - 1);
        if (this.isFree(at, y)) this.stars.push({ x: at, y, big: true });
      }
      x += between(random, 22, 48);
    }
  }

  private isFree(x: number, y: number): boolean {
    if (this.ground(x) + DOWN + 2 > y) return false;
    return !this.hazards.some((one) => Math.abs(one.x - x) < 16 && Math.abs(one.y - y) < 11);
  }

  /** Sends a gift down into the way, a little ahead of `x`. */
  send(x: number, from: string): void {
    this.gifts.push({ x, y: clamp(this.wayAt(x), 24, 50), holds: "mend", from });
  }
}

export type Kind = Exclude<Hazard["kind"], "bolt" | "shot"> | "flock" | "crossing" | "peak" | "bugs";

/** How high a peak is at `x`, `side` being 0 at its foot and 1 in its middle. */
function rises({ kind, x: at, height }: Peak, x: number, side: number): number {
  switch (kind) {
    case "tower": return height;
    case "pyramid": return height * side;
    case "mesa": return height * Math.min(1, side * 3.2) + Math.sin(x * 0.7) * 0.4;
    default: {
      // Steeper towards the top, and a little rough.
      const rough = Math.sin(x * 0.9 + at) * 0.7 + Math.sin(x * 0.37) * 0.6;
      return height * side ** 1.25 + rough * Math.min(1, side * 4);
    }
  }
}

function middle({ points }: Stream, x: number): number {
  const next = points.findIndex((point) => point.x >= x);
  if (next <= 0) return points[next === 0 ? 0 : points.length - 1]!.y;
  const [a, b] = [points[next - 1]!, points[next]!];
  const part = (1 - Math.cos(((x - a.x) / (b.x - a.x)) * Math.PI)) / 2;
  return a.y + (b.y - a.y) * part;
}

function around(x: number, far: number): number[] {
  return [x - far, x - far / 2, x, x + far / 2, x + far];
}

export function clamp(value: number, least: number, most: number): number {
  return Math.min(most, Math.max(least, value));
}
