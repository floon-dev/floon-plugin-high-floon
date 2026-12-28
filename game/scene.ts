// Shows a flight: the sky and the land that pass, what is in it, and what
// flies about when something happens. It changes nothing in the flight.

import { drawBalloon, type Balloon } from "./balloons";
import { mix, type Canvas, type Color } from "./canvas";
import type { Flight, Happened } from "./flight";
import { BUGS } from "./creatures";
import { CHASERS } from "./levels";
import { between, lightAt, type Light } from "./light";
import { looksOf } from "./looks";
import { drawPortal } from "./looks/flips";
import { drawFire } from "./looks/ice";
import { drawDark, drawGlow, drawTorches } from "./looks/tomb";
import { clamp, DOWN, SKY } from "./space";
import {
  drawAura, drawBag, drawBoss, drawChute, drawFlare, drawFriends, drawFront, drawGift, drawGlare, drawHazard, drawRing, drawShield, drawStar, gloomy,
  type Friend,
} from "./things";
import { chance, type View } from "./view";
import { drawWeather, World } from "./world";

interface Bit {
  x: number;
  y: number;
  speed: { x: number; y: number };
  falls: number;
  left: number;
  lasts: number;
  color: Color;
  large: boolean;
}
interface Note {
  text: string;
  color: Color;
  left: number;
  /** Where it rises from; without it, in the middle of the sky. */
  at?: { x: number; y: number };
}
const GOLD = 0xffd84a;
const COFFEE = 0xe0b48a;

export class Scene {
  private readonly world = new World();
  private bits: Bit[] = [];
  private notes: Note[] = [];
  private shaking = 0;
  private flash = 0;
  private swing = 0;
  private swinging = 0;
  private fire = 0;
  /** From 1 as it stands to -1 upside down: gravity is turned. */
  private turn = 1;
  private lead = 0;
  private time = 0;
  /** Rings that spread from a blast. */
  private rings: { x: number; y: number; size: number; left: number }[] = [];
  /** From 0 to 1: how near the storm is. */
  dark = 0;
  private lightning = 0;
  private rushing = 0;
  /** Seconds for which all stands still, so that a hit is felt. */
  still = 0;
  /** Seconds since the last balloon burst. */
  private fallen = 0;

  /** Goes on by `step` seconds with what happened in the flight. */
  update(step: number, flight: Flight): void {
    this.time += step;
    this.still = Math.max(0, this.still - step);
    for (const one of flight.events) this.happened(one, flight);
    flight.events = [];
    const push = flight.burning ? 1 : 0;
    this.fire += (push - this.fire) * Math.min(1, step * (push ? 26 : 9));
    this.turn += clamp((flight.turned ? -1 : 1) - this.turn, -step * 7, step * 7);
    // The basket hangs after, and swings.
    this.swinging += (-this.swing * 42 - this.swinging * 3.2 + (flight.speed - 40) * -0.25 + flight.speedUp * 0.12) * step;
    this.swing += this.swinging * step;
    this.lead += ((flight.isRushing ? 1 : flight.gust > 0 ? 0.6 : flight.flow * 0.35) - this.lead) * Math.min(1, step * 2.5);
    this.shaking = Math.max(0, this.shaking - step);
    this.flash = Math.max(0, this.flash - step * 4);
    const near = flight.over ? 0 : clamp((40 - flight.ahead + flight.leans(flight.y)) / 24, 0, 1);
    this.dark += (near - this.dark) * Math.min(1, step * 4);
    this.lightning = Math.max(0, this.lightning - step * 5);
    if (Math.random() < step * (0.25 + near * 1.6)) this.lightning = 1;
    const rushes = Math.max(flight.isRushing ? 1 : flight.gust > 0 ? 0.7 : 0, (flight.course.rush(flight.x) - 1) * 3.4, clamp((flight.speed - 62) / 60, 0, 0.6));
    this.rushing += (rushes - this.rushing) * Math.min(1, step * 3);
    for (const ring of this.rings) ring.left -= step;
    this.rings = this.rings.filter((ring) => ring.left > 0);
    if (flight.over) this.fallen += step;
    if (flight.won && Math.random() < step * 3.2) this.firework(flight);
    this.trail(step, flight);
    for (const bit of this.bits) {
      bit.x += bit.speed.x * step;
      bit.y += bit.speed.y * step;
      bit.speed.y -= bit.falls * step;
      bit.left -= step;
    }
    this.bits = this.bits.filter((bit) => bit.left > 0);
    for (const note of this.notes) note.left -= step;
    this.notes = this.notes.filter((note) => note.left > 0);
  }

  say(text: string, color: Color = 0xffffff, seconds = 1.8): void {
    this.notes = this.notes.filter((note) => note.at);
    this.notes.push({ text, color, left: seconds });
  }

  private rise(text: string, x: number, y: number, color: Color): void {
    this.notes.push({ text, color, left: 0.8, at: { x, y } });
  }

  private burst(x: number, y: number, count: number, colors: Color[], force: number, falls = 30, large = false): void {
    for (let n = 0; n < count; n++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = force * (0.35 + Math.random() * 0.8);
      const lasts = 0.35 + Math.random() * 0.5;
      this.bits.push({
        x, y, speed: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
        falls, left: lasts, lasts, color: colors[n % colors.length]!, large,
      });
    }
  }

  private happened(one: Happened, flight: Flight): void {
    switch (one.what) {
      case "star":
        this.burst(one.x, one.y, one.big ? 14 : 5, [GOLD, 0xfff6c8], one.big ? 26 : 15);
        if (one.big) this.rise(`+${one.points}`, one.x, one.y, GOLD);
        break;
      case "close":
        this.rise(one.chain > 1 ? `CLOSE! ×${one.chain}` : "CLOSE!", one.x + 5, one.y + 6, one.chain > 2 ? GOLD : 0xffffff);
        this.burst(one.x, one.y - 3, 6, [0xffffff], 24, 0);
        break;
      case "fire":
        this.burst(one.x + 2, one.y, 3, [0xffe9a0, 0xff9a2e], 14, 0);
        break;
      case "drop":
        break;
      case "spark":
        this.burst(one.x, one.y, 5, [0xffe9a0, 0xffffff], 22, 20);
        break;
      case "smash": {
        const small = one.kind === "shot";
        const { color: birds, bug } = flight.course.levelOf(one.x).flies;
        const bugs = BUGS[bug].color;
        const stone = one.kind === "wall" || one.kind === "block";
        const ice = one.kind === "icicle" || one.kind === "snowman";
        const colors = stone ? [0xc79a56, 0x8a6434, 0xffd9a0] : ice ? [0xffffff, 0xbfe6fa, 0x8fd0f0] : one.kind === "bug" ? [bugs, mix(bugs, 0xffffff, 0.5), 0xff5a7a] : one.kind === "goose" ? [birds, mix(birds, 0xffffff, 0.6), 0xffffff] : [0xffb03c, 0xffe9a0, 0xff5a3c, 0xcfd6e6];
        if (one.kind === "wall") {
          // It falls to pieces all along.
          for (const up of [-14, -7, 7, 14]) this.burst(one.x, one.y + up, 14, colors, 34, 60, true);
          this.shaking = 0.35;
        }
        this.burst(one.x, one.y, small ? 7 : 22, colors, small ? 22 : 40, 30, !small);
        if (small) break;
        this.rise(one.chain > 1 ? `+${one.points} ×${one.chain}` : `+${one.points}`, one.x, one.y, GOLD);
        this.shaking = Math.max(this.shaking, 0.1);
        break;
      }
      case "blast":
        this.rings.push({ x: one.x, y: one.y, size: 11, left: 0.35 });
        this.burst(one.x, one.y, 30, [0xffb03c, 0xffe9a0, 0xff5a3c, 0xffffff], 46, 40, true);
        this.shaking = Math.max(this.shaking, 0.25);
        break;
      case "shielded":
        this.rings.push({ x: one.x, y: one.y - 2, size: 13, left: 0.4 });
        this.burst(one.x, one.y, 18, [0x8fe3ff, 0xffffff], 36, 0, true);
        this.shaking = 0.2;
        break;
      case "hit":
        this.burst(one.x, one.y, 30, [0xff5a5a, 0xffd9a0, 0xffffff], 44, 40, true);
        this.shaking = 0.5;
        this.flash = 1;
        this.still = 0.08;
        if (one.by === "front") this.say(`${CHASERS[flight.place.chaser ?? "storm"].has} E: espresso`, 0xc9b8ff, 1.8);
        break;
      case "boss":
        this.say(`★  High floon: ${one.name}  ★`, 0xff7b6b, 2.4);
        this.shaking = 0.35;
        break;
      case "boss hit":
        this.burst(one.x, one.y, one.hard ? 16 : 6, [0xffe9a0, 0xff8a2e, 0xffffff], one.hard ? 40 : 24, 30, one.hard);
        break;
      case "boss beaten":
        for (let n = 0; n < 5; n++) this.burst(one.x + (n - 2) * 7, one.y + (n % 2) * 4 - 2, 26, [0xffb03c, 0xffe9a0, 0xff5a3c, 0xffffff, 0x555a6c], 50, 34, true);
        this.rings.push({ x: one.x, y: one.y, size: 26, left: 0.6 });
        this.say(`Down!  +${one.points}`, GOLD, 1.6);
        this.shaking = 0.7;
        this.flash = 0.7;
        this.still = 0.12;
        break;
      case "boss leaves":
        this.say(`${one.name}: ${one.gone}`, 0xffffff, 2.2);
        break;
      case "boss returns":
        this.say(`${one.name} is not dead yet`, 0x9cf0b0, 1.8);
        this.shaking = 0.4;
        break;
      case "won":
        break;
      case "boost":
        this.rise("Espresso!", one.x + 6, one.y + 7, COFFEE);
        this.burst(one.x - 3, one.y - 2, 22, [COFFEE, 0xffffff, 0x8a5a3a], 40, 0, true);
        break;
      case "ring":
        this.rings.push({ x: one.x, y: one.y, size: 10, left: 0.35 });
        this.burst(one.x, one.y, 14, [0x4fe0ff, 0xffffff], 34, 0);
        break;
      case "moment":
        this.say({ canyon: "!  Into the canyon  !", tomb: "!  Into the pyramid: your burner is the light  !", flip: "!  Gravity turns: now W pushes you down  !", cave: "!  Into the ice: icicles fall  !", farm: "!  Low over the farm  !", fog: "!  Fog: fire to see  !", gates: "!  Mind your brackets  !", dock: "!  Heavy loads ahead  !", fork: "!  The way forks  !", climb: "!  Up between the towers  !", blackout: "!  Power cut  !", trains: "!  Stand clear of the rails  !", burn: "!  Prod is on fire  !" }[one.moment], 0xffc56b, 1.8);
        break;
      case "tells":
        this.say(one.text, 0x9fe8ff, 2.6);
        break;
      case "warns":
        this.say(one.text, 0xffc56b, 2);
        break;
      case "says":
        this.rise(one.text, one.x + 5, one.y, 0x9cf0b0);
        break;
      case "bounces":
        this.burst(one.x, one.y, 16, [0xffe59a, 0xe9c35a, 0xc99a3a], 26, 50);
        this.rise("Boing!", one.x + 5, one.y + 12, 0xffe59a);
        break;
      case "turn":
        this.flash = 0.35;
        this.burst(flight.x, flight.middle, 18, one.turned ? [0xc06bff, 0xffffff] : [0x6bffc0, 0xffffff], 34, 0, true);
        break;
      case "portal":
        this.flash = 0.6;
        // What is seen moves along with the balloon: nothing of before is here.
        this.bits = [];
        this.rings.push({ x: flight.x, y: flight.middle, size: 14, left: 0.4 });
        this.burst(flight.x, flight.middle, 26, [0xff9a2e, 0xffffff, 0x3fa8ff], 44, 0, true);
        break;
      case "frozen":
        this.burst(one.x, one.y, 18, [0xffffff, 0xbfe6fa], 30, 30, true);
        this.rise("Ice!", one.x + 5, one.y + 6, 0xbfe6fa);
        this.shaking = 0.15;
        break;
      case "melted":
        this.burst(one.x, one.y - 2, 20, [0x9fe0ff, 0xffffff, 0xffb84a], 28, 50);
        this.rise("Melted!", one.x + 5, one.y + 7, 0xffc46b);
        break;
      case "lands":
        this.burst(one.x, one.y, one.kind === "block" ? 14 : 10, one.kind === "block" ? [0xc79a56, 0xe8c88a] : [0xffffff, 0xbfe6fa], 24, 40);
        if (one.kind === "block") this.shaking = Math.max(this.shaking, 0.16);
        break;
      case "wind":
        if (flight.time < 45) this.rise("In the wind", flight.x + 5, flight.y + 7, 0xbfefff);
        break;
      case "gift":
        this.burst(one.x, one.y, 20, [0xff7fb0, GOLD, 0x7fe0a0], 30);
        this.rise({ mended: "Mended ♥", bags: "+2 sandbags", coffee: "+1 espresso", duck: "Explained to the duck: all bugs fixed", points: "+Bonus" }[one.got], one.x, one.y + 5, 0x9cf0b0);
        break;
      case "faster":
        this.rise(`×${one.times}`, flight.x + 6, flight.y + 7, GOLD);
        break;
      case "jet":
        this.say("J E T   S T R E A M !", GOLD, 1.6);
        this.burst(flight.x, flight.y, 40, [GOLD, 0xffffff, 0x8fe3ff], 60, 0, true);
        this.shaking = 0.25;
        break;
      case "place":
        this.say(`~  ${one.name}  ~`, 0xffffff, 2.4);
        break;
      case "record":
        this.say("Your best flight so far!", GOLD, 2.2);
        break;
      case "jet ends":
      case "over":
        break;
    }
  }

  private trail(step: number, flight: Flight): void {
    if (flight.over) return;
    const often = flight.isRushing ? 90 : flight.riding && flight.flow > 0.55 ? 26 : 0;
    if (Math.random() < often * step) {
      const lasts = 0.4 + Math.random() * 0.4;
      const colors = flight.jet > 0 ? [GOLD, 0xffffff, 0x8fe3ff, 0xff9ad0] : flight.boost > 0 ? [COFFEE, 0xffffff, 0x8a5a3a] : [0xffffff, 0xfff0b0];
      this.bits.push({
        x: flight.x - 3, y: flight.y + (Math.random() - 0.6) * 9,
        speed: { x: -8, y: (Math.random() - 0.5) * 5 }, falls: 0,
        left: lasts, lasts, color: colors[Math.floor(Math.random() * colors.length)]!, large: flight.isRushing,
      });
    }
  }

  /** Without a `balloon` there is only the land. */
  draw(canvas: Canvas, flight: Flight, balloon?: Balloon, friends: Friend[] = [], tells = true, rest = 0): void {
    const scale = Math.min((canvas.height - 2) / SKY, canvas.width / canvas.shape / 105);
    const across = scale * canvas.shape;
    const wide = canvas.width / across;
    // The balloon stays where it is, and all that stands moves by whole
    // pixels together: else each thing would tremble by itself.
    const place = Math.round(canvas.width * (0.22 + 0.1 * this.lead));
    const now = flight.x + flight.speed * rest;
    const px = Math.round(now * across) - place;
    const view: View = {
      canvas, scale, across, from: px / across, wide, light: gloomy(this.lightOf(flight), this.dark, CHASERS[flight.place.chaser ?? "storm"].tints), time: this.time, flight, rest,
      x: (at) => Math.round(at * across) - px,
      near: (at, speed) => place + Math.round((at + speed * rest - now) * across),
      y: (at) => Math.round(canvas.height - 1 - at * scale),
    };
    canvas.clearText();
    canvas.inScene = true;
    this.world.draw(view, () => drawFriends(view, friends));
    this.drawRush(view);
    this.world.drawGround(view);
    if (!balloon) { drawWeather(view); canvas.inScene = false; return; }
    const { course, boss } = flight;
    const looks = looksOf(flight);
    for (const look of looks) look.behind?.(view);
    for (const fire of course.fires) drawFire(view, fire);
    for (const portal of course.portals) drawPortal(view, portal);
    for (const ring of course.rings) drawRing(view, ring);
    for (const one of course.hazards) drawHazard(view, one);
    if (flight.place.rule === "tomb") {
      if (boss) drawBoss(view, boss);
      drawDark(view, this.fire);
      drawTorches(view);
      for (const one of course.hazards) drawGlow(view, one);
      if (boss) drawGlare(view, boss);
    }
    for (const look of looks) look.over?.(view);
    for (const star of course.stars) if (!star.taken) drawStar(view, star.x, star.y, star.big);
    for (const gift of course.gifts) if (!gift.taken) drawGift(view, gift);
    if (boss && flight.place.rule !== "tomb") drawBoss(view, boss);
    for (const flare of flight.flares) drawFlare(view, flare.x, flare.y);
    for (const bag of flight.bags) drawBag(view, bag);
    this.drawBits(view);
    this.drawRings(view);
    drawWeather(view);
    drawFront(view, this.dark, this.lightning);
    this.drawFlyer(view, balloon);
    if (this.flash > 0) canvas.each((color) => mix(color, 0xffffff, this.flash * 0.45));
    if (this.shaking > 0) {
      const far = Math.ceil(this.shaking * 5);
      canvas.shake(Math.round((Math.random() - 0.5) * far), Math.round((Math.random() - 0.5) * far));
    }
    if (tells) this.drawNotes(view);
    canvas.inScene = false;
  }

  /** The light of the level; from one to the next it changes slowly. */
  private lightOf(flight: Flight): Light {
    const { course, place, part } = flight;
    const light = lightAt(place.moods, part);
    const since = flight.x - course.began;
    if (course.began === 0 || since > 500) return light;
    return between(lightAt(course.levelOf(course.began - 1).moods, 1), light, since / 500);
  }

  private firework(flight: Flight): void {
    const colors = [[0xff5a7a, 0xffd0da], [GOLD, 0xffffff], [0x67d8ff, 0xffffff], [0x9cf0b0, 0xffffff], [0xb48cff, 0xffe0ff]][Math.floor(Math.random() * 5)]!;
    this.burst(flight.x + (Math.random() - 0.2) * 80, 30 + Math.random() * 28, 34, colors, 34, 16, true);
  }

  private drawBits({ canvas, x, y, scale }: View): void {
    for (const bit of this.bits) {
      const part = Math.min(1, (bit.left / bit.lasts) * 1.4);
      const at = { x: x(bit.x), y: y(bit.y) };
      for (const [dx, dy] of bit.large ? [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [2, 1], [0, 2], [1, -1]] : [[0, 0], [1, 0], [0, 1], [1, 1]]) canvas.set(at.x + dx!, at.y + dy!, bit.color, part);
      if (scale > 0) continue;
      if (bit.large && scale > 0.7) {
        canvas.set(at.x + 1, at.y, bit.color, part * 0.8);
        canvas.set(at.x, at.y + 1, bit.color, part * 0.8);
      }
    }
  }

  private drawRings({ canvas, x, y, scale }: View): void {
    for (const ring of this.rings) {
      const part = clamp(ring.left / 0.35, 0, 1);
      const size = ring.size * scale * (1.15 - part * 0.8);
      const steps = Math.ceil(size * 7);
      for (let n = 0; n < steps; n++) {
        const angle = (n / steps) * Math.PI * 2;
        canvas.set(Math.round(x(ring.x) + Math.cos(angle) * size * canvas.shape), Math.round(y(ring.y) + Math.sin(angle) * size), 0xfff3c4, part);
      }
    }
  }

  /** Lines of air that fly by: the faster, the more. */
  private drawRush({ canvas, from, across, light }: View): void {
    if (this.rushing < 0.08) return;
    for (let n = 0; n < canvas.height * 0.5; n++) {
      const row = Math.floor(chance(n, 31) * canvas.height * 0.86);
      const long = Math.round((8 + chance(n, 32) * 18) * this.rushing * 1.6);
      const span = canvas.width * 1.7;
      const at = canvas.width - ((((from * across * (1.4 + chance(n, 33)) + chance(n, 34) * span) % span) + span) % span);
      for (let dx = 0; dx < long; dx++) canvas.set(Math.round(at + dx), row, light.wind, 0.34 * this.rushing * (1 - dx / long));
    }
  }

  private drawFlyer(view: View, balloon: Balloon): void {
    const { canvas, flight, scale, light, x, y, time, near, rest } = view;
    const pose = { scale, time, night: light.night };
    if (!flight.over) {
      this.fallen = 0;
      // The one on the title is safe for good, and does not blink.
      const blinks = flight.safe > 0 && flight.safe < 5 && !flight.isRushing && Math.floor(time * 11) % 2 === 0;
      if (flight.isRushing) drawAura(view);
      drawBalloon(canvas, near(flight.x, flight.speed), y(flight.y + flight.speedUp * rest), balloon, {
        ...pose, swing: clamp(this.swing, -2.2, 2.2), fire: this.fire, part: blinks ? 0.35 : 1,
        turn: this.turn, frost: flight.ice, patches: flight.most - flight.lives, lean: flight.isRushing ? 0.9 : flight.flow * 0.35,
      });
      if (flight.isShielded) drawShield(view);
      return;
    }
    // The air rushes out, and it whirls away; the basket has a parachute.
    const t = this.fallen;
    if (t < 1.9) {
      const at = { x: flight.x + t * 20 + Math.sin(t * 9) * 9, y: flight.y + Math.sin(t * 13) * 8 + t * 9 - t * t * 5 };
      if (Math.random() < 0.8) {
        this.bits.push({
          x: at.x, y: at.y - 4, speed: { x: -10, y: -12 }, falls: 0, left: 0.4, lasts: 0.4, color: 0xffffff, large: true,
        });
      }
      drawBalloon(canvas, x(at.x), y(at.y), { ...balloon }, { ...pose, scale: scale * (1 - t * 0.34), swing: Math.sin(t * 20) * 3 });
    }
    const ground = flight.course.ground(flight.x) + 2;
    const at = Math.max(ground, flight.y - DOWN + 2 - t * 9);
    const sway = at > ground ? Math.sin(t * 3) * 1.6 : 0;
    drawChute(view, flight.x + sway, at, 0xd9a05b, true);
  }

  private drawNotes({ canvas, x, y }: View): void {
    const taken: { row: number; from: number; to: number }[] = [];
    for (const { text, color, left, at } of this.notes) {
      if (at) {
        const column = x(at.x) - Math.floor(text.length / 2);
        if (column + text.length < 0) continue;
        const from = Math.max(0, Math.min(column, canvas.columns - text.length));
        const to = from + text.length;
        // Where another one is already, it goes below that.
        let row = Math.max(1, Math.floor(y(at.y + (0.8 - left) * 12) / 2));
        while (taken.some((one) => one.row === row && one.from <= to && from <= one.to)) row++;
        taken.push({ row, from, to });
        // Readable over a star too.
        canvas.text(from, row, text, { color, back: 0x1b2540, bold: true });
      } else {
        const back = mix(canvas.get(Math.floor(canvas.width / 2), Math.floor(canvas.height * 0.2)), 0x0a1020, 0.75);
        // Below what stands at the left, where the window is small.
        canvas.center(Math.max(6, Math.floor(canvas.rows * 0.2)), `  ${text}  `, { color, back, bold: true });
      }
    }
  }
}
