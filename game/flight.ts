// One flight: how the balloon moves, and what happens to it. It knows nothing
// of the screen; what happened is in `events`, for who shows it.

import { BOSS, bossOf, moveBoss, type Boss } from "./boss";
import {
  clamp, Course, DOWN, HIGHEST, SIZE, SKY, UP,
  type Gift, type Hazard, type Moment, type Start,
} from "./course";
import { BIRDS, BUGS, PLANES, swings } from "./creatures";
import { levelAt, LEVELS, type Level } from "./levels";
import { seeded, type Random } from "./random";
import { offer, type Upgrade, type UpgradeId } from "./upgrades";

export interface Controls {
  /** The burner is on: up. */
  burn: boolean;
  /** Hot air is let out: down, faster than by itself. */
  vent: boolean;
  /** Fires a flare ahead, as soon as one is ready. */
  fire?: boolean;
  /** Throws a sandbag, if there is one. */
  drop?: boolean;
  /** Drinks an espresso: much faster for a moment. */
  boost?: boolean;
}

export type HitBy = Hazard["kind"] | "ground" | "rock" | "front";

export type Happened =
  | { what: "star"; x: number; y: number; points: number; big: boolean }
  | { what: "close"; x: number; y: number; points: number; chain: number }
  | { what: "smash"; x: number; y: number; points: number; chain: number; kind: Hazard["kind"] }
  | { what: "spark"; x: number; y: number }
  | { what: "fire"; x: number; y: number }
  | { what: "drop"; x: number; y: number }
  | { what: "blast"; x: number; y: number }
  | { what: "hit"; x: number; y: number; by: HitBy }
  | { what: "shielded"; x: number; y: number }
  | { what: "gift"; x: number; y: number; from?: string; got: "mended" | "bags" | "coffee" | "duck" | "points" }
  | { what: "faster"; times: number }
  | { what: "wind" }
  | { what: "jet" }
  | { what: "jet ends" }
  | { what: "place"; name: string }
  | { what: "moment"; moment: Moment }
  | { what: "boost"; x: number; y: number }
  | { what: "ring"; x: number; y: number }
  | { what: "boss"; name: string; says: string }
  | { what: "boss returns"; name: string }
  | { what: "boss hit"; x: number; y: number; hard: boolean }
  | { what: "boss beaten"; x: number; y: number; points: number }
  | { what: "boss leaves"; name: string; gone: string }
  | { what: "won" }
  | { what: "record" }
  | { what: "over" };

/** The smallest step of time, in seconds. */
export const STEP = 1 / 60;

const LIFT = 118;
const WEIGHT = 52;
const VENT = 46;
const DRAG = 2;
export const LIVES = 3;
export const BAGS = 3;
export const CUPS = 3;
/** How long an espresso and a ring make it faster, in seconds. */
export const BOOST = 1.7;
const GUST = 1.1;
/** How long the jet stream carries, in seconds. */
export const JET = 5;
const SAFE_AFTER_HIT = 2.1;
/** How long a storm gathers before it strikes, and how long it strikes. */
export const STORM = { every: 2.1, warns: 0.8, strikes: 0.28 };
/** How long before the balloon is there a bolt shows, and strikes. */
export const BOLT = { warns: 1.5, strikes: 0.5 };
/** Seconds between two flares, and how far they fly. */
const RELOAD = 0.2;
const RANGE = 74;
const FLARE_SPEED = 105;
/** How far the blast of a sandbag reaches. */
const BLAST = 9.5;
/** Seconds in which the next one has to follow, for a chain. */
export const CHAIN = 4;
/** How far behind the storm is at most, and where it has the balloon. */
export const FRONT = { far: 60, near: 9 };
const SHIELD_RELOADS = 20;

/** Where a flight without an end is, in its `region`. */
export function placeOf(region: number): string {
  const round = Math.floor(region / LEVELS.length);
  return `${levelAt(region).name}${round > 0 ? ` ${round + 1}` : ""}`;
}

export interface Setup extends Start {
  /** The most points so far, to say when it is beaten. */
  record?: number;
  upgrades?: { readonly [id in UpgradeId]?: number };
}

export interface Flare {
  x: number;
  y: number;
  up: number;
  left: number;
}
export interface Bag {
  x: number;
  y: number;
  speed: { x: number; y: number };
}

export class Flight {
  readonly course: Course;
  x = 0;
  y = 38;
  /** How fast it rises. */
  speedUp = 0;
  /** How fast it is carried. */
  speed: number;
  most = LIVES;
  lives = LIVES;
  /** From 0 to 1: how long it rode the wind. Full, the jet stream comes. */
  flow = 0;
  /** Seconds left in the jet stream. */
  jet = 0;
  /** Seconds left of an espresso, and of a ring. */
  boost = 0;
  gust = 0;
  /** Seconds in which nothing harms it. */
  safe = 0;
  score = 0;
  stars = 0;
  time = 0;
  burning = false;
  venting = false;
  riding = false;
  over = false;
  events: Happened[] = [];
  /** The edge of the storm that follows. */
  front: number;
  flares: Flare[] = [];
  bags: Bag[] = [];
  sandbags: number;
  cups: number;
  /** Close calls and hits in a row, and seconds until the row ends. */
  chain = 0;
  chained = 0;
  region: number;
  /** The boss of a level is gone: it is done. */
  won = false;
  boss: Boss | undefined;
  /** To choose from; it flies on once one is taken. */
  offers: Upgrade[] | undefined;
  readonly upgrades: { [id in UpgradeId]?: number };
  /** Seconds until the shield is back; 0 and it is there, if there is one. */
  shield = 0;
  /** For what came of the flight. */
  readonly told = { jets: 0, wind: 0, downed: 0, bosses: 0, chain: 0, hits: 0, by: undefined as HitBy | undefined, with: undefined as string | undefined };
  private outside = 0;
  private closest = 0;
  private reload = 0;
  private slowed = 0;
  private wasRiding = -9;
  private readonly random: Random;

  private readonly record: number;
  /** The one level this is, if it is one. */
  readonly level: number | undefined;

  constructor(seed: number, { record = 0, upgrades = {}, ...start }: Setup = {}) {
    this.record = record;
    this.level = start.level;
    this.upgrades = { ...upgrades };
    this.course = new Course(seeded(seed), start);
    this.random = seeded(seed + 77);
    this.region = this.course.region;
    this.x = this.course.from;
    this.speed = this.course.pace(this.x);
    this.front = this.x - 58;
    this.most = this.lives = LIVES + this.has("heart");
    this.sandbags = this.mostBags;
    this.cups = this.mostCups - 1;
    this.course.reach(this.x + 400, this.x - 100);
  }

  get place(): Level {
    return levelAt(this.region);
  }

  /** How much of the level is behind, from 0 to 1. */
  get part(): number {
    return clamp((this.x - this.course.began) / this.course.long, 0, 1);
  }

  get mostCups(): number {
    return CUPS + this.has("cups");
  }

  /** So fast that nothing harms it. */
  get isRushing(): boolean {
    return this.jet > 0 || this.boost > 0;
  }

  /** Points count this many times. */
  get times(): number {
    return this.jet > 0 ? 6 : 1 + Math.min(4, Math.floor(this.flow * 5));
  }

  /** How many metres the storm is behind. */
  get ahead(): number {
    return this.x - this.front;
  }

  get mostBags(): number {
    return BAGS + 3 * this.has("bags");
  }

  get isShielded(): boolean {
    return this.has("shield") > 0 && this.shield === 0;
  }

  /** Whether a flare is ready. */
  get isLoaded(): boolean {
    return this.time >= this.reload;
  }

  has(id: UpgradeId): number {
    return this.upgrades[id] ?? 0;
  }

  step({ burn, vent, fire = false, drop = false, boost = false }: Controls): void {
    if (this.over || this.offers) return;
    this.time += STEP;
    this.jet = Math.max(0, this.jet - STEP);
    this.safe = Math.max(0, this.safe - STEP);
    this.slowed = Math.max(0, this.slowed - STEP);
    this.gust = Math.max(0, this.gust - STEP);
    if (this.boost > 0) {
      this.boost = Math.max(0, this.boost - STEP);
      if (this.boost === 0) this.safe = Math.max(this.safe, 0.5);
    }
    if (boost) this.drink();
    this.shield = Math.max(0, this.shield - STEP);
    this.chained = Math.max(0, this.chained - STEP);
    if (this.chained === 0) this.chain = 0;
    this.burning = burn;
    this.venting = vent && !burn;
    this.move();
    this.ride();
    this.collect();
    if (fire) this.fire();
    if (drop) this.drop();
    this.fly();
    this.meet();
    this.fight();
    this.flee();
    this.course.reach(this.x + 420, this.x - 90);
  }

  private move(): void {
    const { course } = this;
    const strong = 1 + 0.16 * this.has("burner");
    let push = (this.burning ? LIFT * strong : 0) - WEIGHT - (this.venting ? VENT * strong * strong : 0) - DRAG * this.speedUp;
    if (this.jet === 0 && course.hazards.some((one) => one.kind === "rain" && isUnder(one, this))) push -= 16;
    this.speedUp += push * STEP;
    this.y += this.speedUp * STEP;
    if (this.y > HIGHEST) {
      this.y = HIGHEST;
      this.speedUp = Math.min(0, this.speedUp);
    }
    const carried = 1 + 0.24 * this.flow + (this.riding ? 0.18 : 0);
    const wind = this.jet > 0 ? 1.85 : this.boost > 0 ? 1.8 : this.gust > 0 ? Math.max(1.5, carried) : carried;
    const wanted = course.pace(this.x) * wind * (this.slowed > 0 && !this.isRushing ? 0.65 : 1);
    this.speed += (wanted - this.speed) * Math.min(1, STEP * (this.boost > 0 ? 8 : 3.5));
    const before = this.x;
    this.x += this.speed * STEP;
    this.score += (this.x - before) * 0.5 * this.times;
    if (before === course.from) this.events.push({ what: "place", name: placeOf(this.region) });
    for (const { moment, from } of course.streams) {
      if (moment && before < from - 40 && this.x >= from - 40) this.events.push({ what: "moment", moment });
    }
    if (this.record > 0 && this.score > this.record && !this.beaten) {
      this.beaten = true;
      this.events.push({ what: "record" });
    }
  }
  private beaten = false;

  private ride(): void {
    const stream = this.course.streamAt(this.x);
    this.riding = stream !== undefined && Math.abs(this.y - stream.y) < stream.half + 1.5;
    if (this.riding) {
      this.told.wind += STEP;
      // Not again for every little slip out of it.
      if (this.time - this.wasRiding > 1.6) this.events.push({ what: "wind" });
      this.wasRiding = this.time;
    }
    if (this.jet > 0) {
      this.flow = 1;
      if (this.jet <= STEP) {
        this.flow = 0.2;
        this.safe = Math.max(this.safe, 1.3);
        this.jet = 0;
        this.events.push({ what: "jet ends" });
      }
      return;
    }
    const before = this.times;
    this.outside = this.riding ? 0 : this.outside + STEP;
    // Between two streams nothing is lost.
    if (this.riding) this.flow += 0.055 * STEP;
    else if (stream && this.outside > 0.5) this.flow -= 0.12 * STEP;
    this.flow = clamp(this.flow, 0, 1);
    // Not while a boss is there: it would be left behind.
    if (this.flow >= 1 && !this.boss) {
      this.jet = JET;
      this.told.jets += 1;
      this.events.push({ what: "jet" });
    } else if (this.times > before) {
      this.events.push({ what: "faster", times: this.times });
    }
  }

  private drink(): void {
    if (this.cups === 0 || this.boost > 0) return;
    this.cups -= 1;
    this.boost = BOOST;
    this.slowed = 0;
    this.events.push({ what: "boost", x: this.x, y: this.y });
  }

  private collect(): void {
    const { course } = this;
    for (const ring of course.rings) {
      if (ring.taken || ring.x > this.x + 2 || ring.x < this.x - 5 || Math.abs(ring.y - (this.y - 1.5)) > 7.5) continue;
      ring.taken = true;
      this.gust = GUST;
      this.score += 20 * this.times;
      if (this.jet === 0) this.flow = Math.min(0.999, this.flow + 0.05);
      this.events.push({ what: "ring", x: ring.x, y: ring.y });
    }
    const reach = this.jet > 0 ? 17 : 5.6 + 7 * this.has("magnet");
    for (const star of course.stars) {
      if (star.taken || star.x > this.x + 26 || Math.hypot(star.x - this.x, star.y - (this.y - 1.5)) > reach) continue;
      star.taken = true;
      this.stars += star.big ? 5 : 1;
      const points = (star.big ? 50 : 10) * this.times;
      this.score += points;
      if (this.jet === 0) this.flow = Math.min(1, this.flow + (star.big ? 0.05 : 0.008));
      this.events.push({ what: "star", x: star.x, y: star.y, points, big: star.big });
    }
    for (const gift of course.gifts) {
      if (gift.taken || Math.hypot(gift.x - this.x, gift.y - (this.y - 1.5)) > 7.5) continue;
      this.open(gift);
    }
  }

  private open(gift: Gift): void {
    gift.taken = true;
    let got: "mended" | "bags" | "coffee" | "duck" | "points" = "points";
    if (gift.holds === "bags" && this.sandbags < this.mostBags) {
      this.sandbags = Math.min(this.mostBags, this.sandbags + 2);
      got = "bags";
    } else if (gift.holds === "mend" && this.lives < this.most) {
      this.lives += 1;
      got = "mended";
    } else if (gift.holds === "coffee" && this.cups < this.mostCups) {
      this.cups += 1;
      got = "coffee";
    } else if (gift.holds === "duck") {
      // Explained to the duck, every bug is gone, and what else is in sight.
      for (const one of this.course.hazards) if (!one.done && !one.thrown && one.x > this.x && one.x < this.x + 110 && (one.kind === "bug" || one.kind === "goose" || one.kind === "shot")) this.down(one, { x: 20, y: 45 });
      got = "duck";
    } else {
      this.score += 100 * this.times;
    }
    if (gift.from) this.flow = this.jet > 0 ? 1 : Math.min(0.999, this.flow + 0.15);
    this.events.push({ what: "gift", x: gift.x, y: gift.y, from: gift.from, got });
  }

  // What the balloon throws.

  private fire(): void {
    if (!this.isLoaded) return;
    this.reload = this.time + RELOAD;
    const from = { x: this.x + 3, y: this.y - DOWN + 3 };
    const more = this.has("flares");
    for (const up of [[0], [-7, 7], [-13, 0, 13]][more]!) this.flares.push({ ...from, up, left: RANGE / FLARE_SPEED });
    this.events.push({ what: "fire", ...from });
  }

  private drop(): void {
    if (this.sandbags === 0) return;
    this.sandbags -= 1;
    const from = { x: this.x + 2, y: this.y - DOWN + 1 };
    this.bags.push({ ...from, speed: { x: this.speed + 34, y: Math.max(-4, this.speedUp * 0.3) } });
    // Lighter: it jumps.
    this.speedUp = Math.max(this.speedUp + 14, 20);
    this.events.push({ what: "drop", ...from });
  }

  private fly(): void {
    const { course, boss } = this;
    for (const flare of this.flares) {
      flare.x += (this.speed + FLARE_SPEED) * STEP;
      flare.y += flare.up * STEP;
      flare.left -= STEP;
      if (flare.y < course.ground(flare.x) || flare.y > course.ceiling(flare.x)) {
        flare.left = 0;
        this.events.push({ what: "spark", x: flare.x, y: flare.y });
        continue;
      }
      if (boss && isIn(boss, flare)) {
        flare.left = 0;
        this.strike(boss, 1, flare);
        continue;
      }
      for (const one of course.hazards) {
        if (one.done || one.thrown || Math.abs(one.x - flare.x) > 9 || !isHitBy(one, flare, this.time)) continue;
        flare.left = 0;
        one.hurt = (one.hurt ?? 0) + 1;
        // Turbines are too heavy for a flare, and planes need two.
        if (one.kind === "turbine" || (one.kind === "plane" && one.hurt < 2)) this.events.push({ what: "spark", x: flare.x, y: flare.y });
        else this.down(one, { x: 40, y: 12 });
        break;
      }
    }
    this.flares = this.flares.filter((one) => one.left > 0);
    this.bags = this.bags.filter((bag) => {
      bag.speed.y -= 72 * STEP;
      bag.x += bag.speed.x * STEP;
      bag.y += bag.speed.y * STEP;
      const meets =
        bag.y < course.ground(bag.x) ||
        (boss !== undefined && isIn(boss, bag)) ||
        course.hazards.some((one) => !one.done && !one.thrown && one.kind !== "bolt" && Math.hypot(one.x - bag.x, heightOf(one, this.time) - bag.y) < 4.5);
      if (meets) this.blast(bag);
      return !meets;
    });
  }

  private blast({ x, y }: Bag): void {
    this.events.push({ what: "blast", x, y });
    const { boss } = this;
    if (boss && Math.hypot(Math.max(0, Math.abs(boss.x - x) - BOSS.x * boss.size), Math.max(0, Math.abs(boss.y - y) - BOSS.y * boss.size)) < BLAST * 0.6) this.strike(boss, 4, { x, y });
    for (const one of this.course.hazards) {
      if (one.done || one.thrown || one.kind === "bolt") continue;
      const wide = one.kind === "turbine" || one.kind === "storm" || one.kind === "rain" ? 5 : 1;
      const up = heightOf(one, this.time) - y;
      if (Math.hypot(one.x - x, up) < BLAST + wide) this.down(one, { x: (one.x - x) * 3, y: up * 3 + 25 });
    }
  }

  /** One is out of the way: points, and it goes on with the chain. */
  private down(one: Hazard, push: { x: number; y: number }): void {
    one.thrown = { x: this.speed + push.x, y: push.y };
    this.told.downed += 1;
    // What a boss fires counts for little: it would be endless points.
    const chain = one.kind === "shot" ? this.chain : this.link();
    const worth = { shot: 5, goose: 20, bug: 30, plane: 80, turbine: 60, storm: 60, rain: 60, bolt: 0 }[one.kind];
    const points = worth * this.times * Math.max(1, chain);
    this.score += points;
    this.events.push({ what: "smash", x: one.x, y: heightOf(one, this.time), points, chain, kind: one.kind });
  }

  private link(): number {
    this.chain = Math.min(9, this.chain + 1);
    this.chained = CHAIN;
    this.told.chain = Math.max(this.told.chain, this.chain);
    return this.chain;
  }

  // What is in the way.

  private meet(): void {
    for (const one of this.course.hazards) {
      if (one.thrown) {
        one.x += one.thrown.x * STEP;
        one.y += one.thrown.y * STEP;
        one.thrown.y -= 90 * STEP;
        continue;
      }
      this.approach(one);
      if (one.done || one.x > this.x + 40) continue;
      const far = distance(one, this, this.time, this.speed);
      one.near = Math.min(one.near ?? 99, far);
      if (far <= 0) this.touch(one);
      else if (one.x < this.x - 14) {
        one.done = true;
        if (one.near < 3.3 && one.kind !== "shot" && this.safe === 0 && !this.isRushing && this.time - this.closest > 0.3) {
          this.closest = this.time;
          const chain = this.link();
          const points = 25 * this.times * chain;
          this.score += points;
          this.flow = Math.min(0.999, this.flow + 0.03);
          this.events.push({ what: "close", x: this.x, y: this.y, points, chain });
        }
      }
    }
    const { course } = this;
    const ground = Math.max(course.ground(this.x - 1), course.ground(this.x + 1));
    if (this.y - DOWN < ground) {
      if (!this.isRushing && this.safe === 0) this.hit("ground");
      this.y = Math.max(this.y, ground + DOWN);
      this.speedUp = Math.max(this.speedUp, 27);
    }
    const rock = Math.min(course.ceiling(this.x - 1), course.ceiling(this.x + 1));
    if (this.y + UP > rock) {
      if (!this.isRushing && this.safe === 0) this.hit("rock");
      this.y = Math.min(this.y, rock - UP);
      this.speedUp = Math.min(this.speedUp, -18);
    }
  }

  /** They set off as they come near, from wherever the screen ends. */
  private approach(one: Hazard): void {
    switch (one.kind) {
      case "goose":
        if (one.x < this.x + 130) one.x -= BIRDS[one.is].speed * STEP;
        break;
      case "plane":
        if (one.x < this.x + 190) one.x -= PLANES[one.is].speed * STEP;
        break;
      case "bug": {
        const far = one.x - this.x;
        if (far > 130) break;
        const { speed, turns } = BUGS[one.is];
        one.x -= speed * STEP;
        // Close by it cannot turn any more: whoever moves late gets away.
        if (far > 24) {
          const most = this.course.turn(this.x) * turns;
          one.y += clamp((this.y - 2 - one.y) * 1.2, -most, most) * STEP;
        }
        break;
      }
      case "shot": {
        one.x += one.speed.x * STEP;
        if (one.falls) one.speed.y -= one.falls * STEP;
        const far = one.x - this.x;
        if (one.homes && far > 20 && far < 46) one.speed.y += clamp((this.y - 2 - one.y) * 1.3 - one.speed.y, -60 * STEP, 60 * STEP);
        const before = one.y;
        one.y += one.speed.y * STEP;
        if (one.until !== undefined && (before - one.until) * (one.y - one.until) <= 0) {
          one.y = one.until;
          one.speed.y = 0;
        }
      }
    }
  }

  private touch(one: Hazard): void {
    if (this.isRushing) {
      if (one.kind === "bolt") return void (one.done = true);
      this.down(one, { x: 45, y: (one.y > this.y ? 1 : -0.2) * 45 });
    } else if (this.safe === 0) {
      one.done = true;
      this.hit(one.kind, "is" in one ? one.is : undefined);
    }
  }

  private hit(by: HitBy, is?: string): void {
    if (this.isShielded) {
      this.shield = SHIELD_RELOADS;
      this.safe = 1.1;
      this.events.push({ what: "shielded", x: this.x, y: this.y });
      return;
    }
    this.lives -= 1;
    this.told.hits += 1;
    this.told.by = by;
    this.told.with = is;
    this.flow = Math.max(0, this.flow - 0.4);
    this.chain = 0;
    this.chained = 0;
    this.slowed = 0.7;
    this.safe = SAFE_AFTER_HIT;
    this.events.push({ what: "hit", x: this.x, y: this.y, by });
    if (this.lives > 0) return;
    this.over = true;
    this.events.push({ what: "over" });
  }

  /**
   * The storm follows, a little faster than the balloon without wind. The
   * nearer it is, the slower: there is time to get away, not to dawdle.
   */
  private flee(): void {
    const near = clamp((34 - this.ahead) / 24, 0, 1);
    const eager = 1.13 + 0.06 * this.part + 0.006 * Math.min(12, this.region);
    if (this.won) this.front += (this.speed - 12) * STEP;
    else if (this.boss) this.front += (this.speed + clamp(this.ahead - 46, -8, 8)) * STEP;
    else this.front += this.course.pace(this.x) * (eager - near * (eager - 1.06)) * STEP;
    this.front = Math.max(this.front, this.x - FRONT.far);
    if (this.ahead > FRONT.near) return;
    if (!this.isRushing && this.safe === 0) {
      this.hit("front");
      // It throws the balloon out, and needs a while to be back.
      this.front = this.x - 52;
    } else {
      this.front = this.x - FRONT.near;
    }
  }

  // Bosses.

  private fight(): void {
    const { course } = this;
    if (this.won) return;
    if (!this.boss) {
      // The jet stream first: it would carry the balloon past it.
      if (course.arena === undefined || this.x < course.arena + 30 || this.jet > 0) return;
      this.boss = bossOf(this.place, this.region, this.x);
      this.events.push({ what: "boss", name: this.boss.is.name, says: this.boss.is.says });
    }
    const { boss } = this;
    const stayed = boss.beaten === undefined;
    const { returned } = boss;
    course.hazards.push(...moveBoss(boss, this, this.region, this.random));
    if (stayed && boss.leaves) this.events.push({ what: "boss leaves", name: boss.is.name, gone: boss.is.gone });
    if (boss.returned && !returned) this.events.push({ what: "boss returns", name: boss.is.name });
    if (boss.beaten === undefined || boss.beaten < 1.7) return;
    const won = !boss.leaves;
    this.boss = undefined;
    if (this.level !== undefined) {
      this.won = true;
      this.events.push({ what: "won" });
      return;
    }
    this.region += 1;
    course.goOn(this.x);
    this.events.push({ what: "place", name: placeOf(this.region) });
    if (!won) return;
    const offers = offer(this.random, (id) => this.has(id));
    if (offers.length > 0) this.offers = offers;
  }

  private strike(boss: Boss, by: number, { x, y }: { x: number; y: number }): void {
    if (boss.beaten !== undefined) return;
    boss.hp = Math.max(0, boss.hp - by);
    boss.struck = 0.09;
    this.events.push({ what: "boss hit", x, y, hard: by > 1 });
    if (boss.hp > 0) return;
    boss.beaten = 0;
    for (const one of this.course.hazards) if (one.kind === "shot" && !one.thrown) one.thrown = { x: this.speed, y: 10 };
    if (boss.is.trick === "returns" && !boss.returned) return;
    this.told.bosses += 1;
    const points = 1000 * (this.region + 1);
    this.score += points;
    // Its load is stars, for who flies through them.
    for (let n = 0; n < 14; n++) {
      this.course.stars.push({ x: boss.x - 12 + (n % 7) * 5, y: clamp(boss.y - 3 + (n < 7 ? 3 : -3), 14, SKY - 8), big: n % 7 === 3 });
    }
    this.events.push({ what: "boss beaten", x: boss.x, y: boss.y, points });
  }

  /** Takes one of the `offers`, and flies on. */
  take(n: number): void {
    const one = this.offers?.[n];
    if (!one) return;
    this.upgrades[one.id] = this.has(one.id) + 1;
    if (one.id === "bags") this.sandbags = this.mostBags;
    if (one.id === "cups") this.cups = this.mostCups;
    if (one.id === "shield") this.shield = 0;
    if (one.id === "heart") {
      this.most += 1;
      this.lives = this.most;
    }
    this.offers = undefined;
    this.safe = Math.max(this.safe, 1.2);
    this.speedUp = Math.max(this.speedUp, 8);
  }

  /** How far it is to the next boss. */
  get toBoss(): number {
    return Math.max(0, this.course.began + this.course.long - this.x);
  }

  /** Whether the ground is near, and it sinks. */
  get isLow(): boolean {
    const ahead = Math.max(this.course.ground(this.x), this.course.ground(this.x + this.speed * 0.3));
    return this.speedUp < 0 && this.y - DOWN - ahead < 5;
  }
}

/** How a storm is at `time`: it gathers, then strikes. */
export function stormAt(phase: number, time: number): "calm" | "gathers" | "strikes" {
  const at = (time + phase) % STORM.every;
  if (at < STORM.strikes) return "strikes";
  return at > STORM.every - STORM.warns ? "gathers" : "calm";
}

/** How a bolt is, by how soon the balloon is there. */
export function boltAt(one: Hazard, { x, speed }: { x: number; speed: number }): "calm" | "gathers" | "strikes" {
  const soon = (one.x - x) / speed;
  if (soon < BOLT.strikes) return soon > -0.25 ? "strikes" : "calm";
  return soon < BOLT.warns ? "gathers" : "calm";
}

/** The height of a bird, which swings up and down. */
export function heightOf(one: Hazard, time: number): number {
  return one.kind === "goose" && !one.thrown ? one.y + swings(BIRDS[one.is].way, time, one.phase) * one.swing : one.y;
}

function isUnder(one: Hazard, { x, y }: { x: number; y: number }): boolean {
  return !one.thrown && Math.abs(one.x - x) < SIZE.rain.x - 1 && y < one.y;
}

function isIn(boss: Boss, { x, y }: { x: number; y: number }): boolean {
  return Math.hypot((x - boss.x) / BOSS.x / boss.size, (y - boss.y) / BOSS.y / boss.size) < 1;
}

/** Whether a flare meets it: a little sooner than it looks, for the player. */
function isHitBy(one: Hazard, flare: { x: number; y: number }, time: number): boolean {
  if (one.kind === "storm" || one.kind === "rain" || one.kind === "bolt") return false;
  const size = one.kind === "turbine" ? 3 : one.kind === "plane" ? 3.4 : one.kind === "shot" ? 2.6 : 3.6;
  return Math.hypot((one.x - flare.x) * 0.8, heightOf(one, time) - flare.y) < size;
}

/** What is left between it and the balloon; none or less, and they touch. */
function distance(one: Hazard, { x, y }: { x: number; y: number }, time: number, speed: number): number {
  // The envelope and the basket, both a little smaller than they look.
  const envelope = { x, y: y - 0.6, size: UP - 0.7 };
  const basket = { x, y: y - DOWN + 1.6, size: 1.1 };
  const parts = [envelope, basket];
  switch (one.kind) {
    case "goose":
    case "bug":
    case "shot": {
      const at = heightOf(one, time);
      return Math.min(...parts.map((part) => Math.hypot(one.x - part.x, at - part.y) - part.size - SIZE[one.kind] + 0.4));
    }
    case "turbine": {
      const blades = parts.map((part) => Math.hypot(one.x - part.x, one.y - part.y) - part.size - SIZE.blades + 1);
      const pole = y - DOWN < one.y ? Math.abs(one.x - x) - 2 : 99;
      return Math.min(...blades, pole);
    }
    case "plane": {
      // Its banner is behind it, thin and long.
      const length = 9 + one.text.length;
      const beside = Math.max(0, one.x - x, x - (one.x + length));
      return Math.min(...parts.map((part) => Math.hypot(beside, one.y - part.y) - part.size - 1.3));
    }
    case "bolt": {
      if (boltAt(one, { x, speed }) !== "strikes") return 99;
      const beside = Math.max(0, Math.abs(one.x - x) - 1.5);
      const apart = Math.max(one.from - (y + UP - 0.7), y - DOWN + 0.7 - one.to, 0);
      return Math.hypot(beside, apart) - 0.1;
    }
    case "storm":
    case "rain": {
      const size = SIZE[one.kind];
      const cloud = parts.map((part) => {
        const across = (part.x - one.x) / (size.x + part.size - 0.8);
        const up = (part.y - one.y) / (size.y + part.size - 0.8);
        return (Math.hypot(across, up) - 1) * size.y;
      });
      const struck = one.kind === "storm" && stormAt(one.phase, time) === "strikes" && y < one.y;
      return Math.min(...cloud, struck ? Math.abs(one.x - x) - 3.6 : 99);
    }
  }
}
