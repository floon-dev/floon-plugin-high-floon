// The game around the flights: the title, the pauses, the countdown and what
// came of a flight. It gets keys and what the agents do, and draws itself.

import type { Agent, Status } from "../status";
import { BALLOONS, drawBalloon, type Balloon } from "./balloons";
import { Canvas, mix, shade, type Color } from "./canvas";
import { CHAIN, Flight, JET, placeOf, STEP, type HitBy } from "./flight";
import type { Key } from "./keys";
import { widthOf, write } from "./letters";
import { ARRIVALS, FALLS, LEVELS } from "./levels";
import { drawMap, medalOf, nameOf, PANEL } from "./map";
import { Autopilot, PILOTS } from "./pilots";
import { canFly, ENDLESS, owed, reached, type Medal, type Record } from "./record";
import { Scene } from "./scene";
import { offer, type Upgrade, type UpgradeId } from "./upgrades";
import { grouped, lastOf, wrap } from "./words";

type Mode = "title" | "map" | "fly" | "pick" | "pause" | "count" | "over" | "won";
/** Why it pauses: an agent, the user is not there, or they want to. */
type Pause = { why: "agent"; pane: string; done?: boolean } | { why: "away" } | { why: "key" };

/** How long a tap burns, and a key held down until it repeats again. */
const TAP = 0.21;
const REPEAT = 0.13;
/**
 * A terminal does not say that a key is let go, and another key ends its
 * repeating: throwing something goes on rising for this long.
 */
const KEEPS = 0.24;
const GOLD = 0xffd84a;
const DIM = 0xb9c2d6;
export const LEAST = { columns: 56, rows: 16 };

const COLORS: { [name: string]: Color } = {
  Claude: 0xe08a63, Codex: 0x7fd6c2, OpenCode: 0xf0c15a, Antigravity: 0x86a8ff,
};

export class Game {
  mode: Mode = "title";
  flight: Flight;
  done = false;
  private scene = new Scene();
  private autopilot = new Autopilot(1, PILOTS.good!);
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
  /** What is behind the overview. */
  private land: Canvas | undefined;
  /** What a beaten boss left, to choose from before the next level. */
  private gains: Upgrade[] | undefined;
  /** Which of the offers is marked. */
  private marked = 1;
  private lastKey = 0;
  private lastTap = 0;
  private held = false;
  private count = 0;
  /** Of the last flight. */
  private result = { best: false, before: 0, opened: undefined as Balloon | undefined, says: "", medal: undefined as Medal | undefined, better: false };

  constructor(readonly record: Record, private readonly save: () => void, private readonly seed = () => Math.floor(Math.random() * 1e9)) {
    this.flight = this.shown();
  }

  /** A flight to look at, over the land of the chosen level. */
  private shown(): Flight {
    const { level } = this.record;
    return new Flight(this.seed(), level === ENDLESS ? {} : { level });
  }

  private get balloon(): Balloon {
    return BALLOONS.find((one) => one.name === this.record.balloon && this.isOpen(one)) ?? BALLOONS[0]!;
  }

  private isOpen(balloon: Balloon): boolean {
    return this.record.stars >= balloon.stars;
  }

  private turn(mode: Mode): void {
    this.mode = mode;
    this.since = this.clock;
    this.held = false;
  }

  // What comes in.

  key(key: Key): void {
    if (key === "release") return void (this.held = false);
    if (key === "away") return this.away();
    if (key === "here") return this.here();
    const repeats = this.clock - this.lastTap < 0.1;
    if (key === "up" || key === "hold") this.lastTap = this.clock;
    this.lastKey = this.clock;
    const flies = this.mode === "fly" || this.mode === "count";
    if (key === "leave" && flies) return this.stop({ why: "key" });
    if (key === "quit" || key === "leave") {
      // It is beside W and A: in the middle of a flight it does nothing.
      if (!flies) this.done = true;
      return;
    }
    const goes = key === "up" || key === "hold" || key === "take";
    switch (this.mode) {
      case "title":
        if (goes) this.start(key);
        if (key === "down") this.look();
        if (key === "left" || key === "right") this.choose(key === "left" ? -1 : 1);
        break;
      case "map":
        if (key === "left" || key === "right") this.mark(key === "left" ? -1 : 1);
        if (key === "down" || key === "pause") this.title();
        if (key === "boost" && this.record.boss === this.record.level) this.start(key, true);
        if (goes && canFly(this.record, this.record.level)) this.start(key);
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
        if (key === "pause") this.stop({ why: "key" });
        break;
      case "pick": {
        const count = this.offers.length;
        if (key === "left" || key === "right") this.marked = (this.marked + (key === "left" ? -1 : 1) + count) % count;
        if (key === "pause") this.stop({ why: "key" });
        // Whoever still taps from the fight sees what there is first.
        if (this.clock - this.since < 0.7 || repeats) break;
        if (goes) this.take(this.marked);
        if (key === "1" || key === "2" || key === "3") this.take(Number(key) - 1);
        break;
      }
      case "pause":
        if ((goes || key === "pause") && !repeats && this.clock - this.since > 0.35) this.goOn();
        break;
      case "count":
        if (key === "pause") this.stop({ why: "key" });
        if (key === "hold") this.held = true;
        break;
      case "over":
        // Whoever still taps from the flight sees what came of it first.
        if (this.clock - this.since < 1.1 || repeats) break;
        if (goes) this.start(key);
        if (key === "boost" && this.record.boss === this.flight.level) this.start(key, true);
        if (key === "down") this.look();
        if (key === "pause") this.title();
        break;
      case "won":
        if (this.clock - this.since < 1.6 || repeats) break;
        if (goes) this.start(key);
        if (key === "down") this.look();
        if (key === "pause") this.title();
    }
  }

  private get offers(): Upgrade[] {
    return this.gains ?? this.flight.offers ?? [];
  }

  private take(n: number): void {
    const one = this.offers[n];
    if (!one) return;
    if (this.gains) {
      this.record.upgrades[one.id] = (this.record.upgrades[one.id] ?? 0) + 1;
      this.gains = undefined;
      this.save();
      return this.start("up");
    }
    this.scene.say(one.title, 0x9cf0b0, 1.2);
    this.flight.take(n);
    this.turn("fly");
    this.burnUntil = this.clock + TAP;
  }

  /** Opens the overview. */
  private look(): void {
    this.flight = this.shown();
    this.scene = new Scene();
    this.turn("map");
  }

  /** Marks another level; those not reached yet too, to see what comes. */
  private mark(step: number): void {
    const { record } = this;
    record.level = (record.level + step + ENDLESS + 1) % (ENDLESS + 1);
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

  /** Whether nothing moves: it pauses, or nobody has touched it for long. */
  get rests(): boolean {
    const long = this.mode === "title" || this.mode === "map" || this.mode === "over" || this.mode === "won";
    return this.mode === "pause" || (long && this.clock - this.lastKey > 25);
  }

  private get waiting(): Agent[] {
    return this.status.agents.filter((one) => one.state === "waiting");
  }

  private away(): void {
    this.stop({ why: "away" });
  }

  /** The user is back: it goes on, unless they stopped it or are needed. */
  private here(): void {
    if (this.mode === "pause" && this.pause.why !== "key" && this.waiting.length === 0) this.goOn();
  }

  private stop(pause: Pause): void {
    if (this.mode === "pause") {
      // An agent matters more than that nobody is there.
      if (pause.why === "agent") this.pause = pause;
      return;
    }
    if (this.mode !== "fly" && this.mode !== "count" && this.mode !== "pick") return;
    this.pause = pause;
    this.turn("pause");
  }

  private goOn(): void {
    if (this.offers.length > 0) return this.turn("pick");
    this.count = 3;
    this.turn("count");
  }

  private title(): void {
    if (!canFly(this.record, this.record.level)) this.record.level = reached(this.record);
    this.flight = this.shown();
    this.scene = new Scene();
    this.turn("title");
  }

  /** Sets off: right before the boss, if that was reached; `anew` from the start. */
  private start(key: Key, anew = false): void {
    const { record } = this;
    if (owed(record) > 0 && record.level !== ENDLESS) {
      const offers = offer(Math.random, (id) => record.upgrades[id] ?? 0);
      if (offers.length > 0) {
        this.gains = offers;
        this.marked = Math.min(1, offers.length - 1);
        return this.turn("pick");
      }
    }
    const { level, upgrades } = record;
    if (anew) record.boss = undefined;
    this.flight = new Flight(this.seed(), level === ENDLESS ? { record: record.best } : { level, upgrades, atBoss: record.boss === level });
    this.save();
    this.scene = new Scene();
    this.turn("fly");
    this.burnUntil = this.clock + TAP;
    this.held = key === "hold";
  }

  private choose(step: number): void {
    const open = BALLOONS.filter((one) => this.isOpen(one));
    const at = open.indexOf(this.balloon);
    this.record.balloon = open[(at + step + open.length) % open.length]!.name;
    this.save();
  }

  /** The stars of this flight open balloons. */
  private collect(): Balloon | undefined {
    const { record, flight } = this;
    const opened = BALLOONS.filter((one) => one.stars > record.stars && one.stars <= record.stars + flight.stars).at(-1);
    record.stars += flight.stars;
    record.flights += 1;
    record.taught += 1;
    return opened;
  }

  private finish(): void {
    const { record, flight } = this;
    const score = Math.floor(flight.score);
    const endless = flight.level === undefined;
    const says = (FALLS[flight.told.with ?? ""] ?? FALLS[flight.told.by ?? "ground"])!;
    const text = flight.boss && flight.told.by === "shot" ? `Rejected by ${flight.boss.is.name}` : says[Math.floor(Math.random() * says.length)]!;
    this.result = { best: endless && score > record.best, before: record.best, opened: this.collect(), says: text, medal: undefined, better: false };
    if (endless) {
      record.best = Math.max(record.best, score);
      record.far = Math.max(record.far, Math.floor(flight.x));
    }
    this.end();
  }

  /** The boss of a level is gone: it counts at once, whatever comes now. */
  private arrive(level: number): void {
    const { record, flight } = this;
    const score = Math.floor(flight.score);
    const { bosses, hits } = flight.told;
    const medal: Medal = bosses === 0 ? 1 : hits > 0 || flight.course.from > 0 ? 2 : 3;
    const before = record.levels[level];
    const says = ARRIVALS[Math.floor(Math.random() * ARRIVALS.length)]!;
    this.result = { best: before !== undefined && score > before.best, before: before?.best ?? 0, opened: this.collect(), says, medal, better: medal > (before?.medal ?? 0) };
    record.levels[level] = { medal: Math.max(medal, before?.medal ?? 0) as Medal, best: Math.max(score, before?.best ?? 0) };
    if (record.boss === level) record.boss = undefined;
    record.level = Math.min(level + 1, ENDLESS);
    this.end("won");
  }

  private end(mode: "over" | "won" = "over"): void {
    if (this.result.opened) this.record.balloon = this.result.opened.name;
    this.save();
    this.turn(mode);
  }

  // Time goes on.

  tick(seconds: number): void {
    this.clock += seconds;
    if (this.rests) return;
    switch (this.mode) {
      case "title":
      case "map":
      case "won":
        this.run(seconds, () => {
          // It only shows itself: nothing happens to it.
          this.flight.safe = 9;
          this.flight.step({ ...this.autopilot.controls(this.flight), boost: false });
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
          this.lastKey = this.clock;
          this.flight.speedUp = Math.max(this.flight.speedUp, 8);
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
        if (this.flight.boss && this.flight.level !== undefined && this.record.boss !== this.flight.level) {
          this.record.boss = this.flight.level;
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
        // Nobody sinks to the ground without a key: they are not there.
        else if (this.flight.isLow && !this.held && this.clock - this.lastKey > 1.6 && !this.flight.isRushing) this.stop({ why: "away" });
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
    if (canvas.columns < LEAST.columns || canvas.rows < LEAST.rows) return this.drawTooSmall(canvas);
    const friends = this.status.agents
      .filter((one) => one.state !== "idle")
      .map((one) => ({ color: colorOf(one), works: one.state === "working" }));
    if (this.mode === "map") return this.drawLevels(canvas);
    const looks = this.mode === "title";
    // Between two steps it is shown where it is by now: so it moves evenly.
    const moves = looks || this.mode === "fly" || this.mode === "won";
    const rest = moves && this.scene.still <= 0 ? this.rest : 0;
    this.scene.draw(canvas, this.flight, looks ? this.balloon : this.flown, friends, this.mode === "fly" || this.mode === "count", rest);
    if (!looks) this.drawTop(canvas);
    this.drawAgents(canvas);
    if (this.mode === "title") this.drawTitle(canvas);
    if (this.mode === "won" && this.clock - this.since > 1) this.drawArrival(canvas);
    if (this.mode === "pause") this.drawPause(canvas);
    if (this.mode === "pick") this.drawPick(canvas);
    if (this.mode === "count") this.drawCount(canvas);
    if (this.mode === "over" && this.clock - this.since > 0.9) this.drawResult(canvas);
    if (this.mode === "fly") this.drawHints(canvas);
  }
  /** The balloon of this flight: one opened by it is for the next. */
  private get flown(): Balloon {
    if (this.mode !== "over" && this.mode !== "won") this.last = this.balloon;
    return this.last;
  }
  private last: Balloon = BALLOONS[0]!;

  private drawTooSmall(canvas: Canvas): void {
    if (this.mode === "fly" || this.mode === "count" || this.mode === "pick") this.stop({ why: "away" });
    canvas.clearText();
    for (let x = 0; x < canvas.width; x++) canvas.column(x, 0, canvas.height, 0x24345f);
    const row = Math.floor(canvas.rows / 2);
    canvas.center(row - 1, "The sky is too small here", { bold: true });
    canvas.center(row, canvas.columns < LEAST.columns ? "Fold a panel at the side" : "Make the window higher", { color: DIM });
    canvas.center(row + 2, "q leaves", { color: DIM });
  }

  private drawTop(canvas: Canvas): void {
    const { flight } = this;
    darken(canvas, 0);
    const score = canvas.columns < 76 ? grouped(flight.score) : `${grouped(flight.score)} points`;
    const middle = Math.floor(canvas.columns / 2);
    // With room between them: in many fonts these are wider than a cell.
    for (let n = 0; n < flight.most; n++) canvas.text(1 + n * 2, 0, "♥", { color: n < flight.lives ? 0xff6b6b : 0x5a6378 });
    if (canvas.columns >= 72) {
      canvas.text(3 + flight.most * 2, 0, "★", { color: GOLD });
      canvas.text(5 + flight.most * 2, 0, String(flight.stars), { bold: true });
    }
    canvas.text(middle - 11 - score.length, 0, score, { bold: true });
    // How full the wind is, and how many times points count for it.
    const jet = flight.jet > 0;
    const full = Math.round((jet ? flight.jet / JET : flight.flow) * 15);
    const color = jet ? [GOLD, 0xffffff][Math.floor(this.clock * 8) % 2]! : mix(0x8fd4ff, GOLD, flight.flow);
    canvas.text(middle - 9, 0, `×${flight.times}`, { color: flight.times > 1 ? GOLD : DIM, bold: true });
    canvas.text(middle - 6, 0, "━".repeat(full), { color, bold: true });
    canvas.text(middle - 6 + full, 0, "━".repeat(Math.max(0, 15 - full)), { color: 0x5a6378 });
    if (flight.level === undefined) {
      const far = `${grouped(flight.x)} m`;
      canvas.text(canvas.columns - far.length - 1, 0, far, { color: 0xe6ebf5 });
    } else {
      // How much of the level is behind, up to its boss.
      const wide = canvas.columns < 90 ? 10 : 18;
      const behind = Math.round(flight.part * wide);
      const x = canvas.columns - wide - 3;
      canvas.text(x, 0, "━".repeat(behind), { color: 0xffffff, bold: true });
      canvas.text(x + behind, 0, "━".repeat(wide - behind), { color: 0x5a6378 });
      canvas.text(x + wide + 1, 0, "◆", { color: flight.boss && Math.floor(this.clock * 4) % 2 === 0 ? 0xffffff : 0xff6b5b, bold: true });
      const name = `${flight.level + 1} · ${flight.place.name}`;
      if (x - name.length - 2 > middle + 12) canvas.text(x - name.length - 1, 0, name, { color: 0xe6ebf5 });
    }
    if (this.mode !== "over" && this.mode !== "won") this.drawArms(canvas);
  }

  /** Under it: the sandbags, the boss, and what goes on in a row. */
  private drawArms(canvas: Canvas): void {
    const { flight } = this;
    const back = 0x1b2540;
    // Each with its key.
    const show = (row: number, key: string, count: number, most: number, [full, empty]: string, color: Color) => {
      const signs = most > 5 ? `${full} ${count}` : [...full!.repeat(count) + empty!.repeat(Math.max(0, most - count))].join(" ");
      canvas.text(0, row, ` ${key} `, { color: count > 0 ? 0xffffff : DIM, back: 0x2c3a62, bold: true });
      canvas.text(3, row, ` ${signs} `, { color: count > 0 ? color : DIM, back, bold: true });
    };
    show(1, "E", flight.cups, flight.mostCups, "●○", 0xe0b48a);
    show(2, "A", flight.sandbags, flight.mostBags, "◆◇", 0xeccb91);
    if (flight.has("shield") > 0) canvas.text(0, 3, flight.isShielded ? " Shield " : ` Shield ${Math.ceil(flight.shield)} s `, { color: flight.isShielded ? 0x9fe8ff : DIM, back });
    const { boss } = flight;
    if (boss && boss.beaten === undefined) {
      const wide = Math.min(30, Math.floor(canvas.columns * 0.28));
      const full = Math.ceil((boss.hp / boss.most) * wide);
      const left = Math.floor((canvas.columns - boss.is.name.length - wide - 4) / 2);
      canvas.text(left, 2, ` ${boss.is.name} `, { color: 0xffffff, back, bold: true });
      canvas.text(left + boss.is.name.length + 2, 2, "━".repeat(full), { color: 0xff6b5b, back, bold: true });
      canvas.text(left + boss.is.name.length + 2 + full, 2, `${"━".repeat(wide - full)} `, { color: 0x5a6378, back });
    }
    if (flight.chain > 1) {
      const full = Math.ceil((flight.chained / CHAIN) * 8);
      const text = ` COMBO ×${flight.chain} `;
      canvas.text(canvas.columns - text.length - 9, 1, text, { color: GOLD, back, bold: true });
      canvas.text(canvas.columns - 9, 1, "━".repeat(full), { color: GOLD, back, bold: true });
      canvas.text(canvas.columns - 9 + full, 1, `${"━".repeat(8 - full)} `, { color: 0x5a6378, back });
    }
    if (this.scene.dark > 0.45 && this.mode === "fly" && Math.floor(this.clock * 5) % 2 === 0) {
      canvas.text(1, 4, flight.cups > 0 ? " STORM! E: espresso " : " STORM! Into the wind ", { color: 0xffffff, back: 0x8a3fd0, bold: true });
    }
  }

  /** What a beaten boss left: one of three. */
  private drawPick(canvas: Canvas): void {
    const { offers } = this;
    canvas.each((color) => shade(color, 0.45));
    const wide = 26;
    const cards = canvas.columns >= offers.length * (wide + 2) + 2 && canvas.rows >= 22;
    const ready = this.clock - this.since >= 0.7;
    if (!cards) {
      const lines: Line[] = [{ text: this.invites, color: GOLD, bold: true }, { text: "" }];
      offers.forEach(({ title, says }, n) => lines.push({ text: `${n === this.marked ? "▸ " : "  "}${title}: ${says}`, bold: n === this.marked, color: n === this.marked ? 0xffffff : DIM }));
      lines.push({ text: "" }, { text: "A D choose  ·  W takes it", color: ready ? 0xffffff : DIM });
      return panel(canvas, lines);
    }
    const tall = 12;
    const top = Math.floor((canvas.rows - tall) / 2);
    canvas.center(top - 2, this.invites, { color: GOLD, bold: true });
    const left = Math.floor((canvas.columns - offers.length * (wide + 2) + 2) / 2);
    offers.forEach(({ id, title, says }, n) => {
      const x = left + n * (wide + 2);
      const marked = n === this.marked;
      const row = top - (marked ? 1 : 0);
      const back = marked ? 0x2a3a68 : 0x18213a;
      for (let y = row; y < row + tall; y++) canvas.text(x, y, " ".repeat(wide), { back });
      for (let y = row * 2; y < (row + tall) * 2; y++) for (let dx = 0; dx < wide; dx++) canvas.set(x + dx, y, back);
      if (marked) canvas.text(x, row, "▔".repeat(wide), { color: GOLD, back });
      canvas.clearCells(x + 6, row + 1, 14, 6);
      drawIcon(canvas, x + Math.floor(wide / 2), row * 2 + 7, id, this.clock);
      const middle = (text: string, y: number, color: Color, bold = false) => canvas.text(x + Math.floor((wide - [...text].length) / 2), y, text, { color, bold, back });
      middle(title, row + 8, marked ? 0xffffff : 0xd5dcea, true);
      middle(says, row + 9, DIM);
      if ((this.gains ? this.record.upgrades[id] ?? 0 : this.flight.has(id)) > 0) middle("again", row + 10, 0x9cf0b0);
    });
    canvas.center(top + tall + 1, "A D choose  ·  W takes it", { color: ready ? 0xffffff : DIM, bold: true });
  }

  /** The overview: the land of the marked level above, the way below. */
  private drawLevels(canvas: Canvas): void {
    const rows = canvas.rows - PANEL;
    if (this.land?.columns !== canvas.columns || this.land.rows !== rows) this.land = new Canvas(canvas.columns, rows, canvas.shape);
    this.scene.draw(this.land, this.flight, undefined, [], false, this.rest);
    canvas.clearText();
    canvas.put(this.land);
    drawMap(canvas, this.record, this.balloon, this.clock);
  }

  /** The boss of the last level arrived at. */
  private get lastBoss(): string {
    return (LEVELS.filter((_, n) => this.record.levels[n]).at(-1) ?? LEVELS[0]!).boss.name;
  }

  private get invites(): string {
    return this.gains ? `${this.lastBoss} left this. Take one, for all levels` : "Take one along";
  }

  private drawAgents(canvas: Canvas): void {
    const row = canvas.rows - 1;
    darken(canvas, row);
    let x = 1;
    for (const agent of this.status.agents.filter((one) => one.state !== "idle").slice(0, 6)) {
      const says = agent.state === "waiting" ? "needs you" : agent.project;
      const wide = agent.name.length + says.length + 5;
      if (x + wide > canvas.columns) break;
      const waits = agent.state === "waiting";
      canvas.text(x, row, waits ? "!" : "●", { color: waits ? GOLD : colorOf(agent), bold: true });
      canvas.text(x + 2, row, agent.name, { bold: true });
      canvas.text(x + 3 + agent.name.length, row, says, { color: waits ? GOLD : DIM });
      x += wide;
    }
    if (x === 1) canvas.text(1, row, "No agent works right now", { color: DIM });
  }

  private drawHints(canvas: Canvas): void {
    const { flight } = this;
    if (this.record.taught > 1 || flight.boss) return;
    const row = canvas.rows - 4;
    const hint =
      flight.time < 4 ? "W rises, S sinks. Or hold the mouse button"
      : flight.time < 8 ? "D fires a flare, A throws a sandbag"
      : flight.time < 12.5 ? "E drinks an espresso: fast, and nothing harms you"
      : flight.time < 16.5 ? "A storm follows you. In the wind you are faster than it"
      : flight.time < 20.5 ? "Blue rings make you faster, cups bring espresso"
      : flight.time < 24.5 ? "Hit or pass close to something: in a row it counts more"
      : "";
    if (hint) canvas.center(row, `  ${hint}  `, { back: 0x1b2540, bold: true });
  }

  private drawTitle(canvas: Canvas): void {
    const small = canvas.rows < 24;
    const lines = ["GONE", "BALL@@NING"];
    const fits = widthOf(lines.at(-1)!) + 4 < canvas.width && canvas.rows >= 20;
    let y = small ? 3 : Math.max(6, Math.round(canvas.height * 0.12));
    if (fits) {
      for (const line of lines) {
        const x = Math.round((canvas.width - widthOf(line)) / 2);
        const begins = write(canvas, x, y, line, (row) => mix(0xffffff, 0xffe3a8, row / 7), 0x16224a);
        // The two in the middle of the word have taken off.
        const at = line.indexOf("@@");
        if (at >= 0) this.drawLetters(canvas, begins[at]!, begins[at + 1]!, y);
        y += 10;
      }
    } else {
      canvas.center(2, "  Gone Ballooning  ", { color: GOLD, back: 0x1b2540, bold: true });
      y = 4;
    }
    let row = Math.ceil(y / 2) + 1;
    canvas.center(row++, "Back when an agent needs me", { color: 0xffffff, back: this.behind(canvas, row), bold: true });
    row = Math.max(row + 1, canvas.rows - (small ? 7 : 9));
    const start = Math.floor(this.clock * 1.6) % 3 !== 2;
    const { level, boss } = this.record;
    const to = level === ENDLESS ? "Beyond Prod" : `${level + 1} · ${nameOf(level)}${boss === level ? ", at the boss" : ""}`;
    canvas.center(row, `   W  Fly to ${to}   `, { color: 0x1b2540, back: start ? GOLD : 0xffeeb0, bold: true });
    this.drawChoice(canvas, row + 2);
  }

  private behind(canvas: Canvas, row: number): Color {
    return mix(canvas.get(Math.floor(canvas.width / 2), Math.min(canvas.height - 1, row * 2)), 0x101a3a, 0.55);
  }

  private drawLetters(canvas: Canvas, first: number, second: number, y: number): void {
    for (const [n, x] of [first, second].entries()) {
      const up = Math.round(Math.sin(this.clock * 1.7 + n * 1.6) * 1.4) - 1;
      const cloth = n === 0 ? this.balloon : BALLOONS[(BALLOONS.indexOf(this.balloon) + 1) % BALLOONS.length]!;
      drawBalloon(canvas, x + 3, y + 2 + up, cloth, { scale: 0.76, time: this.clock });
    }
  }

  private drawChoice(canvas: Canvas, row: number): void {
    const { record } = this;
    const open = BALLOONS.filter((one) => this.isOpen(one));
    const next = BALLOONS.find((one) => !this.isOpen(one));
    const back = 0x1b2540;
    const name = open.length > 1 ? `◂ ${this.balloon.name} ▸` : this.balloon.name;
    const arrived = Object.keys(record.levels).length;
    const best = arrived > 0 ? `${arrived} of ${LEVELS.length} levels  ·  ` : "";
    canvas.center(row, `  ${best}${grouped(record.stars)} stars  ·  ${name}  `, { back, bold: true });
    const more = next ? `${grouped(next.stars - record.stars)} more stars for a new balloon` : "All balloons are yours";
    canvas.center(row + 1, `  ${more}  `, { color: DIM, back });
    canvas.center(row + 2, open.length > 1 ? "  S levels   A D balloon   Q leaves  " : "  S levels   Q leaves  ", { color: 0xeccb91, back, bold: true });
  }

  private drawPause(canvas: Canvas): void {
    canvas.each((color) => shade(mix(color, grey(color), 0.7), 0.5));
    const lines: Line[] = [];
    const { pause } = this;
    const agent = pause.why === "agent" ? this.status.agents.find((one) => one.pane === pause.pane) : undefined;
    const waiting = this.waiting;
    if (waiting.length > 0) {
      const first = waiting.find((one) => one.pane === agent?.pane) ?? waiting[0]!;
      lines.push({ text: `${first.name} needs you`, color: GOLD, bold: true }, { text: `in ${first.project}`, color: DIM });
      const wide = Math.min(52, canvas.columns - 12);
      if (first.question) lines.push({ text: "" }, ...wrap(first.question, wide, 2).map((text) => ({ text, bold: true })));
      if (first.about) lines.push(...lastOf(first.about, wide, 3).map((text) => ({ text, color: DIM })));
      if (waiting.length > 1) lines.push({ text: "" }, { text: `${waiting.length - 1} more ${waiting.length === 2 ? "waits" : "wait"} too`, color: DIM });
      // The key is known to whoever used it.
      const way = this.status.left + this.status.back > 0 ? "Your key for the game leads there" : "Click it on the left, under NEEDS YOU";
      lines.push({ text: "" }, { text: way }, { text: "W flies on anyway", color: DIM });
    } else if (agent && pause.why === "agent" && pause.done && agent.state === "idle") {
      lines.push({ text: `${agent.name} is done`, color: colorOf(agent), bold: true }, { text: `in ${agent.project}`, color: DIM }, { text: "" }, { text: "W flies on", bold: true });
    } else if (pause.why === "agent") {
      lines.push({ text: "All answered", color: 0x9cf0b0, bold: true }, { text: "" }, { text: "W flies on", bold: true });
    } else {
      lines.push({ text: pause.why === "away" ? "The balloon waits for you" : "Paused", bold: true }, { text: "" }, { text: "W flies on  ·  Q leaves", color: DIM });
    }
    panel(canvas, lines);
  }

  private drawCount(canvas: Canvas): void {
    const number = String(Math.min(3, Math.max(1, Math.ceil(this.count))));
    const part = this.count - Math.floor(this.count);
    const x = Math.round((canvas.width - widthOf(number) * 2) / 2);
    const y = Math.round(canvas.height * 0.3 - part * 3);
    write(canvas, x, y, number, () => mix(0xffffff, GOLD, 1 - part), 0x10182c, 2);
  }

  /** What came of the flight, for both ends of it. */
  private told(): Line[] {
    const { told, stars } = this.flight;
    const did = [`${stars} stars`, `${told.downed} hit`, told.chain > 1 ? `combo ×${told.chain}` : ""];
    return [{ text: did.filter(Boolean).join("  ·  ") }];
  }

  private next(): Line[] {
    const { record, result } = this;
    if (result.opened) return [{ text: `A new balloon is yours: ${result.opened.name}`, color: 0x9cf0b0, bold: true }];
    const locked = BALLOONS.find((one) => !this.isOpen(one));
    return locked ? [{ text: `${grouped(locked.stars - record.stars)} more stars for a new balloon`, color: DIM }] : [];
  }

  private drawArrival(canvas: Canvas): void {
    const { flight, result } = this;
    const level = flight.level ?? 0;
    const medal = medalOf(result.medal ?? 1);
    const lines: Line[] = [
      { text: result.says, color: GOLD, bold: true },
      { text: `You arrived in ${nameOf(level)}`, bold: true },
      { text: "" },
      { text: `● ${medal.says}`, color: medal.color, bold: true },
      { text: "" },
      { text: `${grouped(flight.score)} points`, bold: true },
    ];
    if (result.best) lines.push({ text: `${grouped(flight.score - result.before)} more than before`, color: DIM });
    lines.push(...this.told());
    lines.push({ text: "" }, ...this.next());
    const more = level + 1 === ENDLESS ? "W flies beyond Prod, without an end" : `W flies on to ${level + 2} · ${nameOf(level + 1)}`;
    lines.push({ text: "" }, { text: owed(this.record) > 0 && level + 1 < ENDLESS ? "W opens what the boss left" : more, bold: true }, { text: "S levels  ·  Q leaves", color: DIM });
    panel(canvas, lines);
  }

  private drawResult(canvas: Canvas): void {
    const { flight, record, result } = this;
    const lines: Line[] = [{ text: result.says, color: GOLD, bold: true }, { text: "" }];
    if (flight.level === undefined) {
      lines.push({ text: `${grouped(flight.score)} points`, bold: true });
      if (result.best) lines.push({ text: result.before > 0 ? `Your best: ${grouped(flight.score - result.before)} more than before` : "Your best flight", color: 0x9cf0b0, bold: true });
      else lines.push({ text: `Best ${grouped(record.best)}`, color: DIM });
      lines.push({ text: `${grouped(flight.x)} m far, up to ${placeOf(flight.region)}` });
    } else if (flight.boss) {
      const left = Math.ceil((flight.boss.hp / flight.boss.most) * 100);
      lines.push({ text: `${flight.boss.is.name} had ${left} % left`, bold: true });
    } else {
      lines.push({ text: `${grouped(flight.toBoss)} m before the boss of ${flight.place.name}`, bold: true });
    }
    lines.push(...this.told(), { text: "" }, ...this.next(), { text: "" });
    if (flight.level !== undefined && record.boss === flight.level) {
      lines.push({ text: "W again, from the boss", bold: true }, { text: "E from the start  ·  S levels  ·  Q leaves", color: DIM });
    } else {
      lines.push({ text: "W again", bold: true }, { text: "S levels  ·  Q leaves", color: DIM });
    }
    panel(canvas, lines);
  }
}

/** What an upgrade is, as a small picture. */
const ICONS: { [id in UpgradeId]: readonly string[] } = {
  magnet: ["rr...rr", "rr...rr", "rr...rr", "rr...rr", "rrr.rrr", ".rrrrr.", "..rrr.."].map((row, n) => (n < 2 ? row.replaceAll("r", "w") : row)),
  shield: ["ccccccc", "cwwwccc", "cwwcccc", "cwccccc", "ccccccc", ".ccccc.", "..ccc.."],
  bags: ["..kkk..", "..kkk..", ".bbbbb.", "blllbbb", "bbbbbbb", "bbbbbbb", ".bbbbb."],
  burner: ["...o...", "..oo...", "..ooo..", ".ooyoo.", ".oyyyo.", ".oywyo.", "..yyy.."],
  flares: ["......y", "oooooyw", "......y", ".......", "......y", "oooooyw", "......y"],
  cups: [".w..w..", "..w..w.", "wwwww..", "wkkkww.", "wwwww.w", "wwwwww.", ".www..."],
  heart: [".rr.rr.", "rwwrrrr", "rwrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."],
};
const INKS: { [sign: string]: Color } = { r: 0xf2555a, w: 0xffffff, c: 0x4fb8e8, k: 0x6b4a26, b: 0xc79a5b, l: 0xeccb91, o: 0xff8a2e, y: 0xffd84a };

function drawIcon(canvas: Canvas, x: number, y: number, id: UpgradeId, time: number): void {
  const up = Math.round(Math.sin(time * 2.6) * 0.7);
  ICONS[id].forEach((row, down) => [...row].forEach((sign, across) => {
    const color = INKS[sign];
    if (color !== undefined) canvas.set(x - 3 + across, y - 3 + down + up, color);
  }));
}

interface Line {
  text: string;
  color?: Color;
  bold?: boolean;
}

/** Text in a box in the middle, as many lines as there is room for. */
function panel(canvas: Canvas, all: Line[]): void {
  let lines = all;
  // In a low window without the empty lines.
  if (lines.length + 4 > canvas.rows) lines = lines.filter(({ text }) => text !== "");
  lines = lines.slice(0, canvas.rows - 4);
  const wide = Math.min(canvas.columns - 2, Math.max(34, ...lines.map(({ text }) => [...text].length + 6)));
  const left = Math.floor((canvas.columns - wide) / 2);
  const top = Math.max(1, Math.floor((canvas.rows - lines.length - 2) / 2));
  const back = 0x18213a;
  // Of whole cells: half ones would show thin lines at its edge.
  for (let y = top * 2; y < (top + lines.length + 2) * 2; y++) for (let x = left; x < left + wide; x++) canvas.set(x, y, back);
  for (let row = top; row < top + lines.length + 2; row++) canvas.text(left, row, " ".repeat(wide), { back });
  lines.forEach(({ text, color, bold }, n) => canvas.center(top + 1 + n, text, { color, bold, back }));
}

function darken(canvas: Canvas, row: number): void {
  for (let x = 0; x < canvas.width; x++) canvas.column(x, row * 2, row * 2 + 1, 0x0b1020, 0.62);
}

function grey(color: Color): Color {
  const light = Math.round(((color >> 16) & 255) * 0.3 + ((color >> 8) & 255) * 0.59 + (color & 255) * 0.11);
  return (light << 16) | (light << 8) | light;
}

function colorOf({ name }: Agent): Color {
  return COLORS[name] ?? 0xffffff;
}
