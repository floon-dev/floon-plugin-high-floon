// The sky ahead: where the wind blows, what is in the way, and what there is
// to collect. Made bit by bit, always a little further than can be seen.

import type { BirdKind, BugKind, PlaneKind } from "./creatures";
import { MEDIUM, type Difficulty } from "./difficulty";
import { BANNERS, levelAt, roundOf, type Level } from "./levels";
import { between, oneOf, type Random } from "./random";
import { ruleIn, ruleOf } from "./rules";
import { around, clamp, DOWN, HANGS, HIGHEST, SKY, UP } from "./space";

/** A stream of wind to ride: it winds through the points. */
export interface Stream {
  from: number;
  to: number;
  /** Half its width. */
  half: number;
  points: { x: number; y: number }[];
  /** Metres at its begin in which nothing is in the way. */
  quiet?: number;
  /** Something special waits in it. */
  moment?: Moment;
}
export type Moment = "canyon" | "tomb" | "flip" | "cave" | "farm" | "fog" | "gates" | "dock" | "fork" | "climb" | "blackout" | "trains" | "burn";
/** Those with rock around: how much room there is, how much more above, and how fast it goes. */
export const HOLLOWS: { readonly [moment in Moment]?: { room: number; less: number; more: number; rush: number } } = {
  canyon: { room: 7, less: 2.5, rush: 1.28, more: 0 },
  tomb: { room: 11, less: 2, rush: 1, more: 5 },
  cave: { room: 9.5, less: 2, rush: 1.12, more: 3 },
  // Room for two ways, with rock between them.
  fork: { room: 20, less: 0, rush: 1.1, more: 0 },
};
/** The bars there are, each of one rule. */
export type BarKind = "barn" | "bale" | "pylon" | "cablecar" | "gate" | "load" | "roller" | "divider" | "gorilla" | "girder" | "bridge" | "walkway" | "chimney" | "umbrella" | "train" | "await" | "rack";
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
    // What a boss fires. It stays at the height `until`, where it has one,
    // falls, or follows the balloon.
    // A `cold` one brings ice, and harms nothing.
    | { kind: "shot"; speed: { x: number; y: number }; until?: number; falls?: number; homes?: boolean; cold?: boolean; barrel?: boolean }
    // A stone that comes out of the ceiling as the balloon nears, and `stops`
    // on the ground, or where it hangs. `falls` is how fast it does.
    | { kind: "block"; half: number; tall: number; hangs: boolean; stops: number; falls: number }
    // All across the way, until it was hit by enough flares or a sandbag.
    | { kind: "wall"; strength: number; speed?: number }
    // Here the world is missing: only a portal leads past it.
    | { kind: "void" }
    // Breaks off so many seconds before the balloon is there.
    | { kind: "icicle"; sooner: number; falls: number }
    // Throws a snowball.
    | { kind: "snowman"; threw?: boolean }
    // Something solid that its rule moves, with straight sides around its
    // middle. Only one that is `tough` breaks, and one that `rests` is harmless.
    | { kind: "bar"; is: BarKind; half: number; tall: number; tough?: number; rests?: boolean; speed?: number; phase?: number; sign?: string; passed?: boolean; home?: { x: number; long: number }; moves?: { from: number; to: number } }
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
/** Leads from one place to another. */
export interface Portal {
  x: number;
  y: number;
  to: { x: number; y: number };
  used?: boolean;
}
/** The air over it is warm, up to `high`. */
export interface Fire {
  x: number;
  y: number;
  high: number;
  used?: boolean;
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
const ROCK = 130;
/** Between which heights a stream winds. */
const BOUNDS = [21, 55] as const;
const UPRIGHT = { up: UP, down: DOWN };
const TURNED = { up: DOWN, down: UP };
/** From how far ahead on a new region shows: farther than one sees, in the widest window too. */
const BORDER = 215;

export interface Start {
  /** Only this level; without it, one after the other, without an end. */
  level?: number;
  /** Right before its boss. */
  atBoss?: boolean;
  difficulty?: Difficulty;
}

export class Course {
  readonly streams: Stream[] = [];
  hazards: Hazard[] = [];
  stars: Star[] = [];
  gifts: Gift[] = [];
  rings: Ring[] = [];
  peaks: Peak[] = [];
  portals: Portal[] = [];
  fires: Fire[] = [];
  /** Where gravity is turned. */
  flips: { from: number; to: number }[] = [];
  /** Where hay lies: whoever comes down there bounces. */
  hay: { from: number; to: number }[] = [];
  /** Where warm air rises. */
  drafts: { from: number; to: number }[] = [];
  /** Up to where it is made. */
  private made = 30;
  private lastY = 38;
  private lastMend = -350;
  private lastBags = -60;
  private lastCoffee = -120;
  private lastDuck = -300;
  private lastRing = 0;
  lastFire = 0;
  /** Which region is being made, and how many of its special parts are. */
  region: number;
  private parts = 0;
  /** Where that begins, and how long it is until the boss. */
  began = 0;
  long: number;
  /** Where the balloon sets off. */
  readonly from: number = 0;
  /** Where the sky gets empty for a boss, until `goOn`. */
  arena: number | undefined;
  private readonly bumps: number[];
  readonly difficulty: Difficulty;

  constructor(readonly random: Random, private readonly start: Start = {}) {
    this.bumps = Array.from({ length: 64 }, () => random());
    this.region = start.level ?? 0;
    this.difficulty = start.difficulty ?? MEDIUM;
    this.long = start.level === undefined ? FIRST : levelAt(start.level).long;
    if (start.atBoss) {
      this.from = this.long - 100;
      this.made = this.from - 60;
      this.parts = 99;
      this.lastFire = this.lastMend = this.lastBags = this.lastCoffee = this.lastDuck = this.lastRing = this.from;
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

  /** The level that is being made. */
  get level(): Level {
    return levelAt(this.region);
  }

  /** How much is in the way: more each time around, when one has all upgrades. */
  get crowd(): number {
    return this.level.crowd * this.difficulty.crowd * 1.45 ** roundOf(this.region);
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
    this.hazards = this.hazards.filter((one) => one.x > past - (one.kind === "plane" ? 60 : one.kind === "bar" ? one.half : 0) && !(one.thrown && one.y < -20));
    this.stars = this.stars.filter((one) => one.x > past && !one.taken);
    this.gifts = this.gifts.filter((one) => one.x > past && !one.taken);
    this.rings = this.rings.filter((one) => one.x > past);
    this.peaks = this.peaks.filter((one) => one.x + one.half > past);
    if (this.portals.length > 0) this.portals = this.portals.filter((one) => one.to.x > past);
    if (this.fires.length > 0) this.fires = this.fires.filter((one) => one.x > past);
    if (this.hay.length > 0) this.hay = this.hay.filter((one) => one.to > past);
    if (this.drafts.length > 0) this.drafts = this.drafts.filter((one) => one.to > past);
    if (this.flips.length > 0) this.flips = this.flips.filter((one) => one.to > past);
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
    const hollow = this.hollowAt(x);
    if (hollow) height = Math.max(height, (hollow.y - DOWN - hollow.room - this.rough(x, hollow.is)) * hollow.part);
    return height;
  }

  /** Where something hangs into the sky: rock, or the sea; else nowhere. */
  ceiling(x: number): number {
    if (this.isTurned(x)) return HANGS;
    const hollow = this.hollowAt(x);
    if (!hollow) return Infinity;
    // From above what the highest window shows.
    return ROCK - (ROCK - (hollow.y + UP + hollow.room + HOLLOWS[hollow.is]!.more + this.rough(x + 400, hollow.is))) * hollow.part;
  }

  /** The room between ground and ceiling, all along from `far` before to `far` after `x`. */
  hallAt(x: number, far: number): { low: number; high: number } {
    const all = around(x, far);
    return { low: Math.max(...all.map((at) => this.ground(at))), high: Math.min(...all.map((at) => this.ceiling(at))) };
  }

  /** Whether one falls up at `x`. */
  isTurned(x: number): boolean {
    for (const { from, to } of this.flips) if (x >= from && x < to) return true;
    return false;
  }

  /** Whether hay lies at `x`. */
  isSoft(x: number): boolean {
    for (const { from, to } of this.hay) if (x >= from && x < to) return true;
    return false;
  }

  /** How far the balloon reaches from its middle at `x`: turned, its basket is above. */
  reachAt(x: number): { up: number; down: number } {
    return this.isTurned(x) ? TURNED : UPRIGHT;
  }

  /** How much faster it goes at `x`. */
  rush(x: number): number {
    const hollow = this.hollowAt(x);
    return hollow ? 1 + (HOLLOWS[hollow.is]!.rush - 1) * hollow.part : 1;
  }

  private rough(x: number, is: Moment): number {
    // Hewn stones, one beside the other.
    if (is === "tomb") return 1.2 + 1.6 * this.bumps[((Math.floor(x / 7) % 64) + 64) % 64]!;
    // Washed smooth, for there is little room.
    if (is === "fork") return 1 + Math.sin(x * 0.31) * 0.7;
    return 1.6 + Math.sin(x * 0.31) * 1.1 + Math.sin(x * 0.83) * 0.5;
  }

  /** The rock around `x`: along which height, with how much room, and how far it is closed. */
  hollowAt(x: number): { is: Moment; y: number; room: number; part: number } | undefined {
    for (const stream of this.streams) {
      if (x <= stream.from || x >= stream.to || !stream.moment) continue;
      const hollow = HOLLOWS[stream.moment];
      const part = hollow ? clamp(Math.min(x - stream.from - 10, stream.to - x) / 45, 0, 1) : 0;
      if (!hollow || part === 0) return undefined;
      const at = stream.moment === "tomb" ? Math.floor(x / 7) * 7 + 3.5 : x;
      return { is: stream.moment, y: middle(stream, at), room: hollow.room - hollow.less * this.hard(x), part };
    }
    return undefined;
  }

  /** The middle of the stream at `x`, if one blows there. */
  streamAt(x: number): { y: number; half: number } | undefined {
    const stream = this.streams.find((one) => x >= one.from && x <= one.to);
    return stream && { y: middle(stream, x), half: stream.half };
  }

  /** The stream at `x`, or how it goes on from the last or to the next. */
  wayAt(x: number): number {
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
    if (this.arena === undefined && from >= end) this.arena = from;
    const calm = this.arena !== undefined;
    const rule = ruleOf(this.level);
    let next = calm ? undefined : this.partAfter(this.parts);
    const part = next && from >= next.from ? next : undefined;
    const moment = part?.is;
    if (part) next = this.partAfter((this.parts += 1));
    const speed = speedAt(this.effort(from)) * 1.35 * (moment ? (HOLLOWS[moment]?.rush ?? 1) : 1);
    // It rises and falls no faster than the balloon can follow.
    const climb = 15 + 5 * hard;
    const [least, most] = ruleIn(moment)?.bounds ?? BOUNDS;
    const leap = rule?.leaps?.(this, from, moment);
    const points = [{ x: from, y: leap ?? (from < 100 ? 38 : clamp(this.lastY + between(random, -10, 10), 24, most - 3)) }];
    let x = from;
    let y = points[0]!.y;
    const stop = part?.to ?? (calm ? Infinity : (next?.from ?? end));
    for (let count = part ? 40 : Math.min(rule?.bends ?? 9, 4 + Math.floor(random() * 4)); count > 0 && (x < stop || (part && points.length < 4)); count--) {
      const length = between(random, 48, 86);
      const step = ((climb / speed) * length * 2) / Math.PI;
      // Away from the edge it is at, rather than along it.
      const upwards = random() < (HIGHEST - y) / (HIGHEST - 20);
      y = clamp(y + (upwards ? 1 : -1) * between(random, step * 0.45, step), least, most);
      x += length;
      points.push({ x, y });
    }
    const stream: Stream = { from, to: x, points, half: 7 - 1.8 * hard, moment };
    if (leap !== undefined) stream.quiet = 60;
    this.streams.push(stream);
    this.fill(stream, calm);
    rule?.add?.(this, stream, hard, calm);
    this.lastY = y;
    this.made = x + between(random, 26, 48);
  }

  /** The special part of the region after so many others. */
  private partAfter(count: number): { is: Moment; from: number; to: number } | undefined {
    const { parts } = this.level;
    const part = parts[count];
    return part && { is: part.is, from: this.began + part.from * this.long, to: this.began + part.to * this.long };
  }

  private fill(stream: Stream, calm: boolean): void {
    const { random } = this;
    const blocked = calm ? [] : stream.moment ? this.moments(stream, stream.moment) : this.dangers(stream);
    this.scatter(stream, blocked);
    const place = () => {
      const x = between(random, stream.from + 40, stream.to - 20);
      return { x, y: middle(stream, x) };
    };
    // Farther apart each time around: with all upgrades a flight would never end.
    if (stream.to - this.lastMend > 1000 * (1 + 1.5 * roundOf(this.region))) {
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
    if (!calm && stream.to - this.lastRing > 330) {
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
    for (let x = Math.max(stream.from + (stream.quiet ?? 14), 125); x < stream.to - 6; ) {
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
      x += between(random, 0.75, 1.25) * (60 - 26 * hard - Math.min(12, this.effort(x) / 900)) / this.crowd;
    }
    return blocked;
  }

  /** The dangers of a special part. */
  private moments(stream: Stream, moment: Moment): number[] {
    const { random } = this;
    const own = ruleIn(moment)?.lay;
    if (own) return own(this, stream, this.hard(stream.from));
    // The rock is danger enough; bugs come through it.
    for (let x = stream.from + 120; x < stream.to - 60; x += between(random, 80, 110)) {
      this.hazards.push({ kind: "bug", is: this.level.flies.bug, x, y: this.wayAt(x), phase: random() * 7 });
    }
    return [];
  }

  /** The boss is gone: the next region begins, with danger a little ahead. */
  goOn(x: number): void {
    this.region += 1;
    this.began = x;
    this.long = REGION;
    this.parts = 0;
    this.lastFire = Math.max(this.lastFire, x);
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
    if (this.ground(x) + DOWN + 2 > y || y > this.ceiling(x) - 5) return false;
    return !this.hazards.some((one) => Math.abs(one.x - x) < 16 && Math.abs(one.y - y) < 11);
  }

  /** Sends a gift down into the way, a little ahead of `x`. */
  send(x: number, from: string): void {
    this.gifts.push({ x, y: clamp(this.wayAt(x), 24, 50), holds: "mend", from });
  }
}

export type Kind = Exclude<Hazard["kind"], "shot" | "block" | "wall" | "void" | "icicle" | "snowman" | "bar"> | "flock" | "crossing" | "peak" | "bugs";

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
