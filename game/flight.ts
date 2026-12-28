// One flight: how the balloon moves, and what happens to it. It knows nothing
// of the screen; what happened is in `events`, for who shows it.

import { BOSS, bossOf, moveBoss, type Boss } from "./boss";
import { Course, type Fire, type Gift, type Hazard, type Moment, type Portal, type Start } from "./course";
import { BIRDS, BUGS, PLANES } from "./creatures";
import { MEDIUM } from "./difficulty";
import { BLOCK, distance, heightOf, isHitBy, isIn, isMetBy, isUnder, sideOf } from "./hits";
import { type Level, levelAt, roundOf } from "./levels";
import { seeded, type Random } from "./random";
import { rulesOf } from "./rules";
import { SNOWBALL } from "./rules/ice";
import { nothingSpecial } from "./rules/special";
import { clamp, DOWN, HIGHEST, SKY, UP } from "./space";
import { STEP } from "./time";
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
  | { what: "turn"; turned: boolean }
  | { what: "portal"; from: Portal; x: number; y: number }
  | { what: "frozen"; x: number; y: number }
  | { what: "melted"; x: number; y: number }
  | { what: "lands"; x: number; y: number; kind: "block" | "icicle" }
  | { what: "tells"; text: string }
  | { what: "warns"; text: string }
  | { what: "says"; text: string; x: number; y: number }
  | { what: "bounces"; x: number; y: number }
  | { what: "won" }
  | { what: "record" }
  | { what: "over" };

const LIFT = 118;
const WEIGHT = 52;
const VENT = 46;
const DRAG = 2;
export const LIVES = MEDIUM.lives;
export const BAGS = 3;
export const CUPS = 3;
/** How long an espresso and a ring make it faster, in seconds. */
const BOOST = 1.7;
const GUST = 1.1;
/** How long the jet stream carries, in seconds. */
export const JET = 5;
const SAFE_AFTER_HIT = 2.1;
/** Seconds between two flares, and how far they fly. */
const RELOAD = 0.2;
const RANGE = 74;
export const FLARE_SPEED = 105;
/** How far the blast of a sandbag reaches. */
const BLAST = 9.5;
/** Seconds in which the next one has to follow, for a chain. */
export const CHAIN = 4;
/** How much heavier ice makes it, and how fast a stone and an icicle fall. */
const HEAVY = 30;
const FALLING = { block: 120, icicle: 62 };
/** How much farther an avalanche is at the ground than halfway up. */
const LEANS = 12;
/** How many flares it takes; those not named need one. */
const TOUGH: { readonly [kind in Hazard["kind"]]?: number } = { plane: 2, turbine: Infinity, block: Infinity, void: Infinity };
const WORTH: { readonly [kind in Hazard["kind"]]: number } = {
  shot: 5, goose: 20, bug: 30, plane: 80, turbine: 60, storm: 60, rain: 60, block: 60, wall: 70, void: 0, icicle: 25, snowman: 40, bar: 50,
};
/** How many flares it takes. */
function toughOf(one: Hazard): number {
  return one.kind === "wall" ? one.strength : one.kind === "bar" ? (one.tough ?? Infinity) : (TOUGH[one.kind] ?? 1);
}
/** How far behind the storm is at most, and where it has the balloon. */
export const FRONT = { far: 60, near: 9 };
const SHIELD_RELOADS = 20;

/** Where a flight without an end is, in its `region`. */
export function placeOf(region: number): string {
  const round = roundOf(region);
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
  /** The boss of a level is gone: it is done, and nothing counts any more. */
  won = false;
  boss: Boss | undefined;
  /** To choose from; it flies on once one is taken. */
  offers: Upgrade[] | undefined;
  readonly upgrades: { [id in UpgradeId]?: number };
  /** Seconds until the shield is back; 0 and it is there, if there is one. */
  shield = 0;
  /** For what came of the flight. */
  readonly told = { downed: 0, bosses: 0, chain: 0, hits: 0, by: undefined as HitBy | undefined, with: undefined as string | undefined };
  /** Gravity is turned: it falls up, and its basket is above. */
  turned = false;
  /** From 0 to 1: how much ice is on it. */
  ice = 0;
  /** What else the rules of the levels keep. */
  readonly special = nothingSpecial();
  private readonly hints = new Set<string>();
  /** Up to where the special parts are announced. */
  private announced = 0;
  private beaten = false;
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
    this.x = this.announced = this.course.from;
    this.speed = this.course.pace(this.x);
    this.front = this.x - 58;
    this.most = this.lives = this.course.difficulty.lives + this.has("heart");
    this.sandbags = this.mostBags;
    this.cups = this.mostCups - 1;
    this.course.reach(this.x + 400, this.x - 100);
  }

  get region(): number {
    return this.course.region;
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

  /** How much farther than its edge what follows is at the height `y`. */
  leans(y: number): number {
    return this.place.chaser === "avalanche" ? LEANS * (1 - y / (SKY / 2)) : 0;
  }

  /** The middle of envelope and basket together. */
  get middle(): number {
    return this.y + (this.turned ? 1.5 : -1.5);
  }

  /** The height so far inside the basket. */
  private basket(inside: number): number {
    return this.y + (this.turned ? DOWN - inside : inside - DOWN);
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
    for (const rule of rulesOf(this.place)) rule.step?.(this);
    // Ice stays behind with its level.
    if (this.place.rule !== "ice") this.ice = Math.max(0, this.ice - STEP / 3);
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
    let push = (this.burning ? LIFT * strong : 0) - WEIGHT - HEAVY * this.ice - (this.venting ? VENT * strong * strong : 0);
    if (this.turned) push = -push;
    push -= DRAG * this.speedUp;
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
    this.gain((this.x - before) * 0.5);
    this.turn();
    if (before === course.from) this.events.push({ what: "place", name: placeOf(this.region) });
    for (const { moment, from } of course.streams) {
      if (moment && this.announced < from - 40 && this.x >= from - 40) this.events.push({ what: "moment", moment });
    }
    this.announced = this.x;
    if (this.record > 0 && this.score > this.record && !this.beaten) {
      this.beaten = true;
      this.events.push({ what: "record" });
    }
  }

  /** Gravity turns where the course says so. */
  private turn(): void {
    const turned = this.course.isTurned(this.x);
    if (turned === this.turned) return;
    this.turned = turned;
    // The basket is on the other side at once: time to make room for it.
    this.safe = Math.max(this.safe, 0.7);
    this.events.push({ what: "turn", turned });
  }

  // What the rules of the levels do with it.

  /** Says once what is new here. */
  tell(text: string): void {
    if (this.hints.has(text)) return;
    this.hints.add(text);
    this.events.push({ what: "tells", text });
  }

  /** Something of a rule was done right. */
  reward(points: number, text: string): void {
    this.gain(points);
    this.link();
    this.events.push({ what: "says", text, x: this.x, y: this.y + 6 });
  }

  /** As fast as through a ring. */
  blow(): void {
    this.gust = GUST;
  }

  /** The fire below reaches it. */
  scorch(): void {
    if (!this.isRushing && this.safe === 0) this.hit("ground", "fire");
    this.lift(34);
  }

  /** For what a rule decides during the flight. */
  readonly chance: Random = () => this.random();

  /** Into a portal, and out of the other one. */
  jump(portal: Portal): void {
    portal.used = true;
    const from = { x: this.x, y: this.y };
    this.x = portal.to.x;
    this.y = portal.to.y + 1.5;
    this.speedUp = 0;
    this.safe = Math.max(this.safe, 0.6);
    this.gust = GUST;
    // What flew along stays behind.
    this.flares = [];
    this.bags = [];
    this.gain(60);
    this.link();
    this.events.push({ what: "portal", from: portal, ...from });
  }

  /** The warm air over a fire takes the ice away. */
  melt({ x }: Fire): void {
    this.ice = 0;
    this.lift(16);
    this.gain(40);
    this.events.push({ what: "melted", x, y: this.y });
  }

  /** Pushes it at least so fast against what makes it fall. */
  lift(speed: number): void {
    this.speedUp = this.turned ? Math.min(this.speedUp, -speed) : Math.max(this.speedUp, speed);
  }

  private ride(): void {
    const stream = this.course.streamAt(this.x);
    this.riding = stream !== undefined && Math.abs(this.y - stream.y) < stream.half + 1.5;
    if (this.riding) {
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
    if (this.ice > 0.3) this.events.push({ what: "melted", x: this.x, y: this.y });
    this.events.push({ what: "boost", x: this.x, y: this.y });
  }

  private collect(): void {
    const { course } = this;
    for (const ring of course.rings) {
      if (ring.taken || ring.x > this.x + 2 || ring.x < this.x - 5 || Math.abs(ring.y - this.middle) > 7.5) continue;
      ring.taken = true;
      this.gust = GUST;
      this.gain(20);
      if (this.jet === 0) this.flow = Math.min(0.999, this.flow + 0.05);
      this.events.push({ what: "ring", x: ring.x, y: ring.y });
    }
    const reach = this.jet > 0 ? 17 : 5.6 + 7 * this.has("magnet");
    for (const star of course.stars) {
      if (star.taken || star.x > this.x + 26 || Math.hypot(star.x - this.x, star.y - this.middle) > reach) continue;
      star.taken = true;
      if (!this.won) this.stars += star.big ? 5 : 1;
      const points = this.gain(star.big ? 50 : 10);
      if (this.jet === 0) this.flow = Math.min(1, this.flow + (star.big ? 0.05 : 0.008));
      this.events.push({ what: "star", x: star.x, y: star.y, points, big: star.big });
    }
    for (const gift of course.gifts) {
      if (gift.taken || Math.hypot(gift.x - this.x, gift.y - this.middle) > 7.5) continue;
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
      this.gain(100);
    }
    if (gift.from) this.flow = this.jet > 0 ? 1 : Math.min(0.999, this.flow + 0.15);
    this.events.push({ what: "gift", x: gift.x, y: gift.y, from: gift.from, got });
  }

  // What the balloon throws.

  private fire(): void {
    if (!this.isLoaded) return;
    this.reload = this.time + RELOAD;
    const from = { x: this.x + 3, y: this.basket(3) };
    const more = this.has("flares");
    for (const up of [[0], [-7, 7], [-13, 0, 13]][more]!) this.flares.push({ ...from, up, left: RANGE / FLARE_SPEED });
    this.events.push({ what: "fire", ...from });
  }

  private drop(): void {
    if (this.sandbags === 0) return;
    this.sandbags -= 1;
    const from = { x: this.x + 2, y: this.basket(1) };
    this.bags.push({ ...from, speed: { x: this.speed + 34, y: Math.max(-4, this.speedUp * 0.3) } });
    // Lighter: it jumps.
    this.speedUp += this.turned ? -14 : 14;
    this.lift(20);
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
        if (one.done || one.thrown || Math.abs(one.x - flare.x) > 9 + sideOf(one) || !isHitBy(one, flare, this.time)) continue;
        flare.left = 0;
        one.hurt = (one.hurt ?? 0) + 1;
        if (one.hurt < toughOf(one)) this.events.push({ what: "spark", x: flare.x, y: flare.y });
        else this.down(one, { x: 40, y: 12 });
        break;
      }
    }
    this.flares = this.flares.filter((one) => one.left > 0);
    this.bags = this.bags.filter((bag) => {
      bag.speed.y -= (this.turned ? -72 : 72) * STEP;
      bag.x += bag.speed.x * STEP;
      bag.y += bag.speed.y * STEP;
      const meets =
        bag.y < course.ground(bag.x) || bag.y > course.ceiling(bag.x) ||
        (boss !== undefined && isIn(boss, bag)) ||
        course.hazards.some((one) => !one.done && !one.thrown && isMetBy(one, bag, this.time));
      if (meets) this.blast(bag);
      return !meets;
    });
  }

  private blast({ x, y }: Bag): void {
    this.events.push({ what: "blast", x, y });
    const { boss } = this;
    if (boss && Math.hypot(Math.max(0, Math.abs(boss.x - x) - BOSS.x * boss.size), Math.max(0, Math.abs(boss.y - y) - BOSS.y * boss.size)) < BLAST * 0.6) this.strike(boss, 4, { x, y });
    for (const one of this.course.hazards) {
      if (one.done || one.thrown || one.kind === "void" || (one.kind === "bar" && !one.tough)) continue;
      const wide = one.kind === "turbine" || one.kind === "storm" || one.kind === "rain" ? 5 : 1;
      // Those are as high as the way, or nearly.
      const up = one.kind === "wall" ? 0 : one.kind === "block" ? Math.sign(one.y - y) * Math.max(0, Math.abs(one.y - y) - one.tall / 2) : heightOf(one, this.time) - y;
      if (Math.hypot(one.x - x, up) < BLAST + wide) this.down(one, { x: (one.x - x) * 3, y: up * 3 + 25 });
    }
  }

  /** One is out of the way: points, and it goes on with the chain. */
  private down(one: Hazard, push: { x: number; y: number }): void {
    const { x, y } = { x: one.x, y: heightOf(one, this.time) };
    one.thrown = { x: this.speed + push.x, y: push.y };
    // These fall to pieces, and are gone.
    if (one.kind === "wall" || one.kind === "block" || one.kind === "icicle" || one.kind === "snowman") one.y = -99;
    if (!this.won) this.told.downed += 1;
    // What a boss fires counts for little: it would be endless points.
    const chain = one.kind === "shot" ? this.chain : this.link();
    const points = this.gain(WORTH[one.kind] * Math.max(1, chain));
    this.events.push({ what: "smash", x, y: one.kind === "wall" ? this.middle : y, points, chain, kind: one.kind });
  }

  /** Counts `points` as often as the wind is full; says how many that were. */
  private gain(points: number): number {
    const all = points * this.times;
    if (!this.won) this.score += all;
    return all;
  }

  private link(): number {
    this.chain = Math.min(9, this.chain + 1);
    this.chained = CHAIN;
    if (!this.won) this.told.chain = Math.max(this.told.chain, this.chain);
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
      if (one.done || one.x - sideOf(one) > this.x + 40) continue;
      const far = distance(one, this, this.time, this.speed);
      one.near = Math.min(one.near ?? 99, far);
      if (far <= 0) this.touch(one);
      else if (one.x + sideOf(one) < this.x - 14) {
        one.done = true;
        // Nobody passes close to what is everywhere.
        if (one.kind === "wall" || one.kind === "void" || sideOf(one) > 20) continue;
        if (one.near < 3.3 && one.kind !== "shot" && this.safe === 0 && !this.isRushing && this.time - this.closest > 0.3) {
          this.closest = this.time;
          const chain = this.link();
          const points = this.gain(25 * chain);
          this.flow = Math.min(0.999, this.flow + 0.03);
          this.events.push({ what: "close", x: this.x, y: this.y, points, chain });
        }
      }
    }
    const { course } = this;
    const [up, down] = this.turned ? [DOWN, UP] : [UP, DOWN];
    const ground = Math.max(course.ground(this.x - 1), course.ground(this.x + 1));
    if (this.y - down < ground) {
      const soft = course.isSoft(this.x);
      if (soft) this.events.push({ what: "bounces", x: this.x, y: ground });
      else if (!this.isRushing && this.safe === 0) this.hit("ground");
      this.y = Math.max(this.y, ground + down);
      this.speedUp = Math.max(this.speedUp, soft ? 36 : this.turned ? 18 : 27);
    }
    const rock = Math.min(course.ceiling(this.x - 1), course.ceiling(this.x + 1));
    if (this.y + up > rock) {
      if (!this.isRushing && this.safe === 0) this.hit("rock");
      this.y = Math.min(this.y, rock - up);
      this.speedUp = Math.min(this.speedUp, this.turned ? -27 : -18);
    }
  }

  /** They set off as they come near, from wherever the screen ends. */
  private approach(one: Hazard): void {
    if (this.special.still > 0) return;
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
      case "wall":
      case "bar":
        if (one.speed !== undefined) one.x += one.speed * STEP;
        break;
      case "block": {
        const before = one.y;
        if ((one.x - one.half - this.x) / this.speed > BLOCK.falls || before === one.stops) break;
        one.falls += FALLING.block * STEP;
        one.y = Math.max(one.stops, before - one.falls * STEP);
        if (one.y === one.stops) this.events.push({ what: "lands", x: one.x, y: one.y - one.tall / 2, kind: one.kind });
        break;
      }
      case "icicle": {
        if (one.done || (one.x - this.x) / this.speed > one.sooner) break;
        one.falls += FALLING.icicle * STEP;
        one.y -= one.falls * STEP;
        if (one.y - 2 > this.course.ground(one.x)) break;
        this.events.push({ what: "lands", x: one.x, y: one.y, kind: one.kind });
        one.done = true;
        one.y = -99;
        break;
      }
      case "snowman": {
        const far = one.x - this.x;
        if (one.threw || far / this.speed > 1.5) break;
        one.threw = true;
        // To where the balloon will be, in a high bow.
        const lasts = Math.max(0.4, far / (this.speed + 12));
        const y = clamp(this.y - 2, 14, SKY - 8);
        this.course.hazards.push({ kind: "shot", x: one.x, y: one.y + 2, cold: true, falls: 36, speed: { x: -12, y: (y - one.y) / lasts + 18 * lasts } });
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
      // So fast it goes through what nothing breaks.
      if (one.kind === "bar" && !one.tough) return;
      if (one.kind === "void") return void (one.done = true);
      this.down(one, { x: 45, y: (one.y > this.y ? 1 : -0.2) * 45 });
    } else if (one.kind === "shot" && one.cold) {
      one.done = true;
      one.thrown = { x: 0, y: -60 };
      this.ice = Math.min(1, this.ice + SNOWBALL);
      this.events.push({ what: "frozen", x: this.x, y: this.y });
    } else if (this.safe === 0) {
      one.done = true;
      // It breaks as the balloon flies into it.
      if (one.kind === "wall") one.y = -99;
      this.hit(one.kind, "is" in one ? one.is : one.kind === "shot" && one.barrel ? "barrel" : undefined);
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
    else this.front += this.course.pace(this.x) * (eager - near * (eager - 1.06)) * this.course.difficulty.chase * STEP;
    this.front = Math.max(this.front, this.x - FRONT.far);
    if (this.ahead - this.leans(this.y) > FRONT.near) return;
    if (!this.isRushing && this.safe === 0) {
      this.hit("front");
      // It throws the balloon out, and needs a while to be back.
      this.front = this.x - 52;
    } else {
      this.front = this.x - FRONT.near - this.leans(this.y);
    }
  }

  // Bosses.

  private fight(): void {
    const { course } = this;
    if (this.won) return;
    if (!this.boss) {
      // The jet stream first: it would carry the balloon past it.
      if (course.arena === undefined || this.x < course.arena + 30 || this.jet > 0) return;
      this.boss = bossOf(this.place, this.region, this.x, course.difficulty);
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
    this.lift(8);
  }

  /** How far it is to the next boss. */
  get toBoss(): number {
    return Math.max(0, this.course.began + this.course.long - this.x);
  }

  /** Whether what it falls to is near. */
  get isLow(): boolean {
    const { course, x, y } = this;
    const soon = x + this.speed * 0.3;
    if (this.turned) return this.speedUp > 0 && Math.min(course.ceiling(x), course.ceiling(soon)) - y - DOWN < 5;
    return this.speedUp < 0 && y - DOWN - Math.max(course.ground(x), course.ground(soon)) < 5;
  }
}
