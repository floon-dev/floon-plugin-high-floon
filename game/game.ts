// The game around the flights: the title, the levels, the pauses, the
// countdown and what came of a flight. It gets keys and what the agents do.

import type { Agent, Status } from "../status";
import { BALLOONS, openAt, type Balloon } from "./balloons";
import { grey, mix, shade, type Canvas, type Link } from "./canvas";
import { Flight } from "./flight";
import { drawAgents, drawAlarm, drawArms, drawHints, drawTop } from "./hud";
import type { Key, Press } from "./keys";
import { widthOf, write } from "./letters";
import { ARRIVALS, FALLS, LEVELS, TIPS } from "./levels";
import { Autopilot, PILOTS } from "./pilots";
import { canFly, ENDLESS, owed, reached, type Medal, type Progress } from "./record";
import { Scene } from "./scene";
import { drawControls } from "./screens/controls";
import { drawMap, stepOf } from "./screens/map";
import { drawNext } from "./screens/next";
import { drawOffers } from "./screens/offers";
import { drawPause, waitingIn, type Pause } from "./screens/pauses";
import { Postcards } from "./screens/postcards";
import { drawArrival, drawFall, type Ending } from "./screens/results";
import { drawTitle } from "./screens/title";
import { colorOf, DIM, GOLD, GOOD } from "./screens/ui";
import type { Picture } from "./terminal";
import { STEP } from "./time";
import { offer, type Upgrade } from "./upgrades";

type Mode = "title" | "keys" | "map" | "fly" | "pick" | "pause" | "count" | "over" | "won" | "next";

/** How long a tap burns, and a key held down until it repeats again. */
const TAP = 0.21;
const REPEAT = 0.13;
/**
 * A terminal does not say that a key is let go, and another key ends its
 * repeating: throwing something goes on rising for this long.
 */
const KEEPS = 0.24;
/** The smallest window it can be played in. */
const LEAST = { columns: 56, rows: 16 };

/**
 * So long without a key, in seconds, and near the ground: nobody is there.
 * The terminal tells when they go to another tab or window, not when they
 * walk away from this one. To let go at the top and catch it at the last
 * moment takes two.
 */
const GONE = 3.5;

export class Game {
  mode: Mode = "title";
  flight: Flight;
  done = false;
  /** The squares that suit the terminal, as long as nobody chose others. */
  suits: Picture = "coarse";
  /** What was reached could not be kept. */
  unsaved = false;
  private scene = new Scene();
  private readonly autopilot = new Autopilot(1, PILOTS.good!);
  private pause: Pause = { why: "key" };
  private status: Status = { agents: [], left: 0, back: 0, pauseWhenDone: false };
  private heard = false;
  private clock = 0;
  /** When the mode began. */
  private since = 0;
  private rest = 0;
  private burnUntil = 0;
  private ventUntil = 0;
  private fireUntil = 0;
  private drops = false;
  private boosts = false;
  /** The mouse button is held. */
  private held = false;
  private lastKey = 0;
  /** The hearts there were at that time. */
  private hearts = 0;
  /** Its tab is the one looked at, as far as the terminal says so. */
  private isSeen = true;
  private lastTap = 0;
  private lastPause = -1;
  private count = 0;
  /** The lands on the cards of the overview, and the marked one, larger. */
  private readonly postcards = { all: new Postcards(), one: new Postcards() };
  /** What can be clicked in the picture that is shown. */
  private links: readonly Link[] = [];
  /** What a beaten boss left, to choose from before the next level. */
  private gains: Upgrade[] | undefined;
  /** Which of the offers is marked. */
  private marked = 1;
  /** The balloon of this flight: one opened by it is for the next. */
  private flown: Balloon = BALLOONS[0]!;
  /** What the flight brought is not counted yet. */
  private isOpen = false;
  private ending: Ending = { says: "", best: false, before: 0 };

  /** `write` keeps the progress; it may fail. */
  constructor(readonly progress: Progress, private readonly write: () => void, private readonly seed = () => Math.floor(Math.random() * 1e9)) {
    this.flight = this.shown();
  }

  /** A flight to look at, over the land of the chosen level. */
  private shown(): Flight {
    const { level } = this.progress;
    return new Flight(this.seed(), level === ENDLESS ? {} : { level });
  }

  get picture(): Picture {
    return this.progress.picture ?? this.suits;
  }

  private get balloon(): Balloon {
    const { balloon, stars } = this.progress;
    return openAt(stars).find((one) => one.name === balloon) ?? BALLOONS[0]!;
  }

  private turn(mode: Mode): void {
    this.mode = mode;
    this.since = this.clock;
    // What was pressed before is not done after a pause.
    this.fireUntil = 0;
    this.drops = this.boosts = false;
    if (mode !== "fly") this.held = false;
  }

  private save(): void {
    try {
      this.write();
      this.unsaved = false;
    } catch {
      this.unsaved = true;
    }
  }

  // What comes in.

  key(key: Key): void {
    if (key === "release") {
      this.held = false;
      return this.isThere();
    }
    this.isSeen = key !== "away";
    if (key === "away") return this.away();
    if (key === "here") return this.here();
    const repeats = this.clock - this.lastTap < 0.1;
    if (key === "up" || key === "hold") this.lastTap = this.clock;
    // Held down, it pauses once and does not go on and off.
    const pauses = key === "pause" && this.clock - this.lastPause > 0.1;
    if (key === "pause") this.lastPause = this.clock;
    this.isThere();
    const flies = this.mode === "fly" || this.mode === "count";
    if (key === "leave" && flies) return this.stop({ why: "key" });
    if (key === "quit" || key === "leave") {
      // It is beside W and A: in the middle of a flight it does nothing.
      if (this.mode === "map" || this.mode === "keys") this.title();
      else if (!flies) this.done = true;
      return;
    }
    // Where W does not lead up from one thing to another, it goes on too.
    const takes = key === "hold" || key === "take" || pauses;
    const goes = takes || key === "up";
    switch (this.mode) {
      case "title":
        if (goes) this.start(key);
        if (key === "down") this.look();
        if (key === "left" || key === "right") this.choose(key === "left" ? -1 : 1);
        if (key === "boost") this.turn("keys");
        if (key === "picture") {
          this.progress.picture = this.picture === "fine" ? "coarse" : "fine";
          this.save();
        }
        break;
      case "keys":
        if (goes || key === "back" || key === "boost") this.turn("title");
        break;
      case "map":
        if (key === "left" || key === "right") this.mark(stepOf(this.progress.level, key === "left" ? -1 : 1, 0));
        if (key === "up" || key === "down") this.mark(stepOf(this.progress.level, 0, key === "up" ? -1 : 1));
        if (key === "back") this.title();
        if (key === "boost" && this.isAtBoss(this.progress.level)) this.start(key, true);
        if (takes && canFly(this.progress, this.progress.level)) this.start(key);
        break;
      case "fly":
        if (key === "hold") this.held = true;
        if (key === "up") this.burnUntil = this.clock + (repeats ? REPEAT : TAP);
        if (key === "down") this.ventUntil = this.clock + 0.2;
        if (key === "right" || key === "left") {
          if (this.clock < this.burnUntil + 0.04) this.burnUntil = Math.max(this.burnUntil, this.clock + KEEPS);
          // One pressed a moment too soon counts as well.
          if (key === "right") this.fireUntil = this.clock + 0.16;
          else this.drops = true;
        }
        if (key === "boost") this.boosts = true;
        if (pauses) this.stop({ why: "key" });
        break;
      case "pick": {
        const count = this.offers.length;
        if (key === "left" || key === "right") this.marked = (this.marked + (key === "left" ? -1 : 1) + count) % count;
        // Whoever still taps from the fight sees what there is first.
        if (this.clock - this.since < 0.7 || repeats) break;
        if (goes) this.take(this.marked, key);
        if (key === "1" || key === "2" || key === "3") this.take(Number(key) - 1, key);
        break;
      }
      case "pause":
        if (goes && !repeats && this.clock - this.since > 0.35) {
          this.goOn();
          this.held = key === "hold";
        }
        break;
      case "count":
        if (pauses) this.stop({ why: "key" });
        if (key === "hold") this.held = true;
        break;
      case "over":
        // Whoever still taps from the flight sees what came of it first.
        if (this.clock - this.since < 1.1 || repeats) break;
        if (goes) this.start(key);
        if (key === "boost" && this.isAtBoss(this.flight.level)) this.start(key, true);
        if (key === "down") this.look();
        if (key === "back") this.title();
        break;
      case "won":
        if (this.clock - this.since < 1.6 || repeats) break;
        if (goes && !this.offerGains()) this.show("next");
        if (key === "down") this.look();
        if (key === "back") this.title();
        break;
      case "next":
        // It starts on purpose only, not with a W that is still tapped.
        if (this.clock - this.since < 0.4 || repeats) break;
        if (key === "take" || pauses) this.start(key);
        if (key === "down") this.look();
        if (key === "back") this.title();
    }
  }

  /** A click: on what is drawn there, or else as W, held down. */
  press({ x, row }: Press): void {
    const flies = this.mode === "fly" || this.mode === "count";
    const does = flies ? undefined : this.links.find((one) => x >= one.x && x < one.x + one.wide && row >= one.row && row < one.row + one.tall)?.does;
    if (typeof does === "string") return this.key(does);
    if (does === undefined) {
      // Beside the cards of a choice nothing is chosen, and no level starts.
      if (this.mode !== "map" && this.mode !== "pick" && this.mode !== "next") this.key("hold");
      return;
    }
    // One of the cards: a click marks it, another one takes it.
    if (does === (this.mode === "map" ? this.progress.level : this.marked)) return this.key("take");
    if (this.mode === "map") this.mark(does);
    if (this.mode === "pick") this.marked = does;
  }

  private get offers(): Upgrade[] {
    return this.gains ?? this.flight.offers ?? [];
  }

  private take(n: number, key: Key): void {
    const one = this.offers[n];
    if (!one) return;
    if (this.gains) {
      const { upgrades } = this.progress;
      upgrades[one.id] = (upgrades[one.id] ?? 0) + 1;
      this.gains = undefined;
      this.save();
      return this.show("next");
    }
    this.scene.say(one.title, GOOD, 1.2);
    this.flight.take(n);
    this.fly(key);
  }

  /** The keys are the user's from here on. */
  private fly(key: Key): void {
    this.turn("fly");
    this.burnUntil = this.clock + TAP;
    this.held = key === "hold";
  }

  private isAtBoss(level: number | undefined): boolean {
    return level !== undefined && this.progress.bosses.includes(level);
  }

  /** Opens the overview. */
  private look(): void {
    this.show("map");
  }

  private title(): void {
    if (!canFly(this.progress, this.progress.level)) this.progress.level = reached(this.progress);
    this.show("title");
  }

  private show(mode: "map" | "title" | "next"): void {
    this.flight = this.shown();
    this.scene = new Scene();
    this.turn(mode);
  }

  /** Marks another level; those not reached yet too, to see what comes. */
  private mark(to: number): void {
    if (to === this.progress.level) return;
    this.progress.level = to;
    this.look();
  }

  /** Hears how the agents do. */
  hear(status: Status): void {
    const before = this.status;
    this.status = status;
    // How things were when the game was opened is no news.
    if (!this.heard) return void (this.heard = true);
    for (const agent of status.agents) {
      const was = before.agents.find((one) => one.pane === agent.pane)?.state;
      if (agent.state === "waiting" && was !== "waiting") this.stop({ why: "agent", pane: agent.pane });
      if (agent.state === "idle" && was === "working") this.isDone(agent, status.pauseWhenDone);
    }
    if (status.left > before.left) this.away();
    if (status.back > before.back) {
      this.lastKey = this.clock;
      this.here();
    }
  }

  private isDone(agent: Agent, pause: boolean): void {
    if (this.mode !== "fly" && this.mode !== "count") return;
    if (pause) return this.stop({ why: "agent", pane: agent.pane, done: true });
    this.scene.say(`${agent.name} is done, and sends you a gift`, colorOf(agent), 2.6);
    this.flight.course.send(this.flight.x + this.flight.speed * 2.6, agent.name);
  }

  /** The window has this size now: where the sky has no room, the flight waits. */
  resize({ columns, rows }: { columns: number; rows: number }): void {
    if (isTooSmall({ columns, rows })) this.away();
  }

  /** It is closed, in the middle of a flight or not: what that brought counts. */
  leave(): void {
    if (!this.isOpen) return;
    this.collect();
    this.save();
  }

  /** Little moves in what is shown: a third of the pictures are enough. */
  get isCalm(): boolean {
    return this.mode === "map" || this.mode === "keys";
  }

  /** Whether nothing has to move: it pauses, nobody looks, or nobody has touched it for long. */
  get rests(): boolean {
    const long = this.mode === "title" || this.mode === "keys" || this.mode === "map" || this.mode === "over" || this.mode === "won" || this.mode === "next";
    return this.mode === "pause" || (long && (!this.isSeen || this.clock - this.lastKey > 25));
  }

  /** The user did something just now. */
  private isThere(): void {
    this.lastKey = this.clock;
    this.hearts = this.flight.lives;
  }

  private away(): void {
    this.stop({ why: "away" });
  }

  /** The user is back: it goes on, unless they stopped it or are needed. */
  private here(): void {
    if (this.mode === "pause" && !this.pause.byHand && waitingIn(this.status).length === 0) this.goOn();
  }

  private stop(pause: Pause): void {
    const byHand = pause.why === "key";
    if (this.mode === "pause") {
      // An agent matters more than that nobody is there.
      if (pause.why === "agent") this.pause = { ...pause, byHand: this.pause.byHand };
      return;
    }
    if (this.mode !== "fly" && this.mode !== "count" && this.mode !== "pick") return;
    this.pause = { ...pause, byHand };
    this.turn("pause");
  }

  private goOn(): void {
    if (this.offers.length > 0) return this.turn("pick");
    this.count = 3;
    this.turn("count");
  }

  /** Lets the user choose what a boss left, if they have not yet. */
  private offerGains(): boolean {
    const { progress } = this;
    if (owed(progress) === 0 || progress.level === ENDLESS) return false;
    const offers = offer(Math.random, (id) => progress.upgrades[id] ?? 0);
    if (offers.length === 0) return false;
    this.gains = offers;
    this.marked = Math.min(1, offers.length - 1);
    this.turn("pick");
    return true;
  }

  /** Sets off: right before the boss, if that was reached; `anew` from the start. */
  private start(key: Key, anew = false): void {
    if (this.offerGains()) return;
    const { progress } = this;
    const { level, upgrades } = progress;
    if (anew) this.forgetBoss(level);
    this.flight = new Flight(this.seed(), level === ENDLESS ? { record: progress.best } : { level, upgrades, atBoss: this.isAtBoss(level) });
    this.flown = this.balloon;
    this.isOpen = true;
    this.save();
    this.scene = new Scene();
    this.fly(key);
  }

  private forgetBoss(level: number): void {
    this.progress.bosses = this.progress.bosses.filter((one) => one !== level);
  }

  private choose(step: number): void {
    const open = openAt(this.progress.stars);
    const at = open.indexOf(this.balloon);
    this.progress.balloon = open[(at + step + open.length) % open.length]!.name;
    this.save();
  }

  /** Counts what the flight brought: its stars open balloons. */
  private collect(): Balloon | undefined {
    const { progress, flight } = this;
    this.isOpen = false;
    const before = openAt(progress.stars).length;
    progress.stars += flight.stars;
    progress.taught += 1;
    if (flight.level === undefined) {
      progress.best = Math.max(progress.best, Math.floor(flight.score));
      progress.far = Math.max(progress.far, Math.floor(flight.x));
    }
    const open = openAt(progress.stars);
    return open.length > before ? open.at(-1) : undefined;
  }

  private finish(): void {
    const { flight } = this;
    const { best: before } = this.progress;
    const { by, with: is } = flight.told;
    const says = flight.boss && by === "shot" ? [`Rejected by ${flight.boss.is.name}`] : (FALLS[is ?? (by === "front" ? flight.place.chaser : by) ?? ""] ?? FALLS[by ?? "ground"])!;
    const best = flight.level === undefined && Math.floor(flight.score) > before;
    this.end("over", { says: anyOf(says), tip: tipFor(by, is), best, before, opened: this.collect() });
  }

  /** The boss of a level is gone: it counts at once, whatever comes now. */
  private arrive(level: number): void {
    const { progress, flight } = this;
    const score = Math.floor(flight.score);
    const { bosses, hits } = flight.told;
    const medal: Medal = bosses === 0 ? 1 : hits > 0 || flight.course.from > 0 ? 2 : 3;
    const before = progress.levels[level];
    progress.levels[level] = { medal: Math.max(medal, before?.medal ?? 0) as Medal, best: Math.max(score, before?.best ?? 0) };
    this.forgetBoss(level);
    progress.level = Math.min(level + 1, ENDLESS);
    const best = before !== undefined && score > before.best;
    this.end("won", { says: anyOf(ARRIVALS), best, before: before?.best ?? 0, opened: this.collect(), medal });
  }

  private end(mode: "over" | "won", ending: Ending): void {
    this.ending = ending;
    if (ending.opened) this.progress.balloon = ending.opened.name;
    this.save();
    this.turn(mode);
  }

  // Time goes on.

  tick(seconds: number): void {
    this.clock += seconds;
    if (this.rests) return;
    switch (this.mode) {
      case "title":
      case "keys":
      case "map":
      case "next":
      case "won":
        this.run(seconds, () => {
          // It only shows itself: nothing happens to it.
          this.flight.safe = 9;
          this.flight.step({ ...this.autopilot.controls(this.flight), boost: false });
          // No balloon is shown there, and so nothing happens to it either.
          if (this.mode !== "won") this.flight.events = [];
          // It shows the land, not what is ahead: no boss, and so no end.
          if (this.flight.boss) {
            this.flight = this.shown();
            this.scene = new Scene();
          }
        });
        break;
      case "count":
        this.count -= seconds * 1.35;
        if (this.count <= 0) {
          this.turn("fly");
          this.isThere();
          this.flight.lift(8);
          this.flight.safe = Math.max(this.flight.safe, 0.7);
        }
        break;
      case "fly":
        this.run(seconds, () => {
          const fire = this.clock < this.fireUntil;
          if (fire && this.flight.isLoaded) this.fireUntil = 0;
          this.flight.step({ burn: this.held || this.clock < this.burnUntil, vent: this.clock < this.ventUntil, fire, drop: this.drops, boost: this.boosts });
          this.drops = false;
          this.boosts = false;
        });
        if (this.flight.boss && this.flight.level !== undefined && !this.isAtBoss(this.flight.level)) {
          this.progress.bosses.push(this.flight.level);
          this.save();
        }
        if (this.flight.won && this.flight.level !== undefined) {
          this.arrive(this.flight.level);
          break;
        }
        if (this.flight.offers) {
          this.marked = Math.min(1, this.flight.offers.length - 1);
          this.turn("pick");
          break;
        }
        if (this.flight.over) this.finish();
        else if (this.flight.isLow && !this.held && this.clock - this.lastKey > GONE && !this.flight.isRushing) {
          // What happened since is not their fault.
          this.flight.lives = Math.max(this.flight.lives, this.hearts);
          this.stop({ why: "away" });
        }
        break;
      case "over":
        this.run(seconds, () => {});
        break;
      case "pick":
      case "pause":
        break;
    }
  }

  private run(seconds: number, step: () => void): void {
    this.rest = Math.min(this.rest + seconds, 0.1);
    while (this.rest >= STEP) {
      this.rest -= STEP;
      if (this.scene.still <= 0) step();
      this.scene.update(STEP, this.flight);
    }
  }

  // What it looks like.

  draw(canvas: Canvas): void {
    canvas.links.length = 0;
    this.links = canvas.links;
    if (isTooSmall(canvas)) return drawTooSmall(canvas.coarse);
    if (this.mode === "map") return this.drawLevels(canvas);
    if (this.mode === "next") return this.drawStop(canvas);
    const { agents } = this.status;
    const friends = agents
      .filter((one) => one.state !== "idle")
      .map((one) => ({ color: colorOf(one), works: one.state === "working" }));
    const title = this.mode === "title" || this.mode === "keys";
    const flies = this.mode === "fly" || this.mode === "count";
    // Between two steps it is shown where it is by now: so it moves evenly.
    const moves = title || this.mode === "fly" || this.mode === "won";
    const rest = moves && this.scene.still <= 0 ? this.rest : 0;
    this.scene.draw(canvas, this.flight, title ? undefined : this.flown, title ? [] : friends, flies, rest);
    if (title) canvas.clearText();
    if (!title) drawTop(canvas, this.flight, this.clock);
    if (!title && this.mode !== "over" && this.mode !== "won") {
      drawArms(canvas, this.flight);
      if (this.scene.dark > 0.45 && this.mode === "fly" && Math.floor(this.clock * 5) % 2 === 0) drawAlarm(canvas, this.flight);
    }
    drawAgents(canvas, agents, flies);
    this.drawOver(canvas.coarse);
    if (this.unsaved && !flies) this.drawUnsaved(canvas);
  }

  /** What each mode shows over the flight. */
  private drawOver(canvas: Canvas): void {
    const passed = this.clock - this.since;
    const { progress, flight } = this;
    switch (this.mode) {
      case "title":
        return drawTitle(canvas, progress, { balloon: this.balloon, picture: this.picture }, this.clock);
      case "keys":
        canvas.each((color) => shade(color, 0.5));
        return drawControls(canvas);
      case "won":
        if (passed > 1) drawArrival(canvas, flight, this.ending, progress, passed - 1);
        return;
      case "over":
        if (passed > 0.9) drawFall(canvas, flight, this.ending, progress, passed - 0.9);
        return;
      case "pause":
        canvas.each((color) => shade(mix(color, grey(color), 0.7), 0.5));
        return drawPause(canvas, this.pause, this.status);
      case "pick": {
        const has = this.gains ? progress.upgrades : flight.upgrades;
        return drawOffers(canvas, { title: this.invites, offers: this.offers, marked: this.marked, has: (id) => has[id] ?? 0, ready: passed >= 0.7 }, this.clock);
      }
      case "count":
        return drawCount(canvas, this.count);
      case "fly":
        if (progress.taught <= 1 && !flight.boss) drawHints(canvas, flight);
    }
  }

  /** The overview, over the land of the marked level. */
  private drawLevels(canvas: Canvas): void {
    this.scene.draw(canvas, this.flight, undefined, [], false, this.rest);
    drawMap(canvas.coarse, this.progress, this.balloon, this.postcards, this.clock);
  }

  /** The level that is open now, over its land. */
  private drawStop(canvas: Canvas): void {
    this.scene.draw(canvas, this.flight, undefined, [], false, this.rest);
    canvas.clearText();
    drawNext(canvas.coarse, this.progress);
    if (this.unsaved) this.drawUnsaved(canvas);
  }

  private drawUnsaved(canvas: Canvas): void {
    canvas.center(canvas.rows - 2, "  Your progress could not be saved  ", { back: 0x8a2f3a, bold: true });
  }

  private get invites(): string {
    if (!this.gains) return "Take one along";
    const { boss } = LEVELS.filter((_, n) => this.progress.levels[n]).at(-1) ?? LEVELS[0]!;
    return `${boss.name} left this. Take one, for all levels`;
  }
}

function anyOf(all: readonly string[]): string {
  return all[Math.floor(Math.random() * all.length)]!;
}

/** What helps against what ended the flight: said of the thing itself, or of its kind. */
function tipFor(by: string | undefined, is: string | undefined): string | undefined {
  return TIPS[is ?? ""] ?? TIPS[by === "goose" ? "bird" : (by ?? "")];
}

function isTooSmall({ columns, rows }: { columns: number; rows: number }): boolean {
  return columns < LEAST.columns || rows < LEAST.rows;
}

function drawTooSmall(canvas: Canvas): void {
  canvas.clearText();
  for (let y = 0; y < canvas.height; y++) canvas.row(y, 0x24345f);
  const row = Math.floor(canvas.rows / 2);
  canvas.center(row - 1, "The sky is too small here", { bold: true });
  canvas.center(row, canvas.columns < LEAST.columns ? "Fold a panel at the side" : "Make the window higher", { color: DIM });
  canvas.center(row + 2, "Q leaves", { color: DIM });
}

/** 3, 2, 1, before it goes on. */
function drawCount(canvas: Canvas, count: number): void {
  const number = String(Math.min(3, Math.max(1, Math.ceil(count))));
  const part = count - Math.floor(count);
  const size = canvas.rows < 22 ? 1 : 2;
  const x = Math.round((canvas.width - widthOf(number) * size) / 2);
  // Below what is said at the top.
  const y = Math.round(Math.max(size > 1 ? 19 : 17, canvas.height * 0.32) - part * 3);
  write(canvas, x, y, number, () => mix(0xffffff, GOLD, 1 - part), 0x10182c, size);
}
