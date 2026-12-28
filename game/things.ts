// What is in the sky: what is in the way, what there is to collect, the boss,
// and the storm that follows.

import { drawBalloon } from "./balloons";
import { CHUTE, CUP, DUCK, PARCEL, SACK, SMALLSTAR, STAR, stamp, tone } from "./figures";
import { moonlit, place } from "./art";
import { BIRDS, PLANES, type BugKind } from "./creatures";
import { BIRD_AT, birdArt, BUG_AT, BUG_EYE, bugArt, PLANE_AT, planeArt } from "./flyers";
import { BOSS, LOADS, seen, STAYS, type Boss } from "./boss";
import { mix, shade, type Color } from "./canvas";
import { SIZE, type Gift, type Hazard, type Ring } from "./course";
import { FLARE_SPEED, FRONT, type Bag } from "./flight";
import { heightOf, sideOf, STORM, stormAt } from "./hits";
import type { Light } from "./light";
import { CHASERS } from "./levels";
import { drawOwn } from "./looks";
import { drawBarrel } from "./looks/climb";
import { drawHat } from "./looks/hats";
import { drawSnowball } from "./looks/ice";
import { clamp, DOWN, UP } from "./space";
import { chance, disc, puffs, within, type View } from "./view";

/** `Math.hypot` takes several times as long. */
const length = (a: number, b: number) => Math.sqrt(a * a + b * b);

/** An agent, as a balloon far away. */
export interface Friend {
  color: Color;
  works: boolean;
}

const GOLD = 0xffd84a;

export function drawFriends({ canvas, scale, time, light }: View, friends: Friend[]): void {
  friends.slice(0, 5).forEach(({ color, works }, n) => {
    const x = canvas.width * (0.5 + 0.11 * n) + Math.sin(time * 0.3 + n * 2) * 3;
    const y = canvas.height * (works ? 0.3 + 0.1 * chance(n, 9) : 0.62) + Math.sin(time * 0.8 + n) * 1.5;
    const cloth = { name: "", stars: 0, color: (across: number) => (Math.abs(across) < 0.35 ? shade(color, 1.25) : color) };
    drawBalloon(canvas, Math.round(x), Math.round(y), cloth, { scale: scale * 0.5, time, night: light.night, part: 0.5 });
  });
}

export function drawHazard(view: View, one: Hazard): void {
  if (one.kind === "rain" || one.kind === "storm" || one.kind === "bar") return paintHazard(view, one);
  view.canvas.figure(() => paintHazard(view, one));
}

function paintHazard(view: View, one: Hazard): void {
  const { canvas, flight, light, scale, across, time, rest } = view;
  // Where it is by now, and not where it was at the last step.
  const x = one.kind === "shot" && !one.thrown ? view.near(one.x, one.speed.x) : one.thrown ? view.near(one.x, one.thrown.x) : view.x(one.x);
  const y = view.y(heightOf(one, flight.time) + (one.thrown?.y ?? (one.kind === "shot" ? one.speed.y : 0)) * rest);
  const half = sideOf(one) * across;
  if (x + half < -60 || (x - half > canvas.width + 30 && one.kind !== "plane")) return;
  switch (one.kind) {
    case "block":
    case "wall":
    case "void":
    case "icicle":
    case "snowman":
    case "bar":
      return drawOwn(view, one, x, y);
    case "bug": {
      drawBug(view, one.is, x, y, one.phase);
      break;
    }
    case "shot": {
      if (one.homes) return drawBug(view, "firebug", x, y, 0);
      if (one.cold) return drawSnowball(view, x, y);
      if (one.barrel) return drawBarrel(view, x, y);
      ball(view, x, y, SIZE.shot * scale, Math.floor(time * 20) % 2);
      break;
    }
    case "goose": {
      const pose = ([0, 1, 2, 1] as const)[Math.floor(time * BIRDS[one.is].beats + one.phase) % 4]!;
      place(canvas, birdArt(one.is, pose), x - BIRD_AT.x, y - BIRD_AT.y, moonlit(light.night), 1, light.night);
      break;
    }
    case "turbine": {
      const white = mix(0xf6f8fc, 0x8fa0c4, light.night * 0.7);
      for (const dx of [-1, 0, 1]) canvas.column(x + dx, y, view.y(flight.course.ground(one.x)), shade(white, dx < 0 ? 1 : dx > 0 ? 0.72 : 0.88));
      // In a city it is what everybody waits for.
      if (flight.course.levelOf(one.x).peaks === "tower") {
        for (let dot = 0; dot < 8; dot++) {
          const angle = (dot * Math.PI) / 4;
          const part = within(dot + time * 9 + one.phase, 8) / 8;
          disc(canvas, x + Math.cos(angle) * (SIZE.blades - 1) * scale * canvas.shape, y - Math.sin(angle) * (SIZE.blades - 1) * scale, 1.05 * scale, mix(0x55607a, 0xffffff, part), 0.35 + 0.65 * part, 1);
        }
        break;
      }
      // Three long blades, a wooden wheel in the canyon, a snowflake in the ice.
      const { peaks } = flight.course.levelOf(one.x);
      const arms = peaks === "mesa" ? 8 : peaks === "ice" ? 6 : 3;
      const color = peaks === "mesa" ? mix(0xb98a5a, white, 0.15) : peaks === "ice" ? 0xd8f2ff : white;
      for (let arm = 0; arm < arms; arm++) {
        const angle = time * (arms === 3 ? 2.4 : 1.5) + one.phase + (arm * Math.PI * 2) / arms;
        const dot = (far: number, side: number, part = 1) => {
          const [dx, dy] = [Math.cos(angle) * far - Math.sin(angle) * side, Math.sin(angle) * far + Math.cos(angle) * side];
          canvas.set(Math.round(x + dx * canvas.shape), Math.round(y - dy), color, part);
        };
        for (let far = 0; far <= SIZE.blades * scale; far += 0.5) {
          dot(far, 0);
          if (arms === 3) { dot(far, 0.8); if (far < SIZE.blades * scale * 0.6) dot(far, -0.8); }
          if (arms === 8 && far > SIZE.blades * scale * 0.55) dot(far, 1.1);
          // The small twigs of a flake.
          const twig = SIZE.blades * scale * 0.62 - far;
          if (arms === 6 && twig >= 0 && twig < 2.5) for (const side of [-1, 1]) dot(far + twig * 1.6, side * twig);
        }
      }
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) canvas.set(x + dx, y + dy, dx + dy < 0 ? 0xff8a6b : 0xe0443f);
      break;
    }
    case "rain": {
      // What falls is of the land: rain, snow, sand or ash.
      const land = flight.course.levelOf(one.x);
      const snows = land.weather === "snow";
      const falls = snows ? 0xffffff : land.clouds ? shade(land.clouds, 1.2) : 0xaecbff;
      for (let dx = -Math.round(6.5 * across); dx < 6.5 * across; dx++) {
        const drop = Math.floor(time * 34 + chance(dx, 21) * 40);
        for (let row = y; row < canvas.height; row++) {
          if ((row - drop + 4000) % 9 < (snows ? 1 : 3) && chance(dx, 22) < 0.6) canvas.set(x + dx + (snows ? Math.round(Math.sin(row / 4 + dx)) : 0), row, falls, snows ? 0.85 : 0.42);
        }
      }
      const of = land.clouds;
      puffs(canvas, x, y, SIZE.rain.x * across, SIZE.rain.y * scale, (_, dy, edge) => (edge ? mix(0xb4bfd4, of ?? 0xb4bfd4, 0.6) : mix(of ?? 0x8b98b4, shade(of ?? 0x8b98b4, 0.7), dy + 0.5)), 1);
      break;
    }
    case "storm": {
      const state = one.thrown ? "calm" : stormAt(one.phase, flight.time);
      const { clouds } = flight.course.levelOf(one.x);
      const flickers = state === "gathers" && Math.floor(time * 18) % 3 === 0;
      if (state === "strikes") drawBolt(view, one, x, y + 2, view.y(flight.course.ground(one.x)));
      puffs(canvas, x, y, SIZE.storm.x * across, SIZE.storm.y * scale, (_, dy, edge) => {
        const cloud = mix(edge ? 0x7f7aa6 : mix(0x504c70, 0x2c2a45, dy + 0.6), clouds ?? 0, clouds ? 0.32 : 0);
        return state === "strikes" || flickers ? mix(cloud, 0xfff2a8, state === "strikes" ? 0.6 : 0.4) : cloud;
      }, 1);
      break;
    }
    case "plane":
      drawPlane(view, one, x, y);
  }
}

function drawBug({ canvas, light, time }: View, is: BugKind, x: number, y: number, phase: number): void {
  const wings = Math.floor(within(time * 16 + phase, 2)) === 0 ? 0 : 1;
  place(canvas, bugArt(is, wings), x - BUG_AT.x, y - BUG_AT.y, moonlit(light.night), 1, light.night);
  // An eye that blinks: it is what one sees of it at night.
  const [dx, dy] = BUG_EYE[is] ?? [3, 9];
  const eye = Math.floor(time * 6 + phase) % 2 === 0 ? 0xff3b5c : 0xffffff;
  for (const a of [0, 1]) for (const b of [0, 1]) canvas.set(x - BUG_AT.x + dx + a, y - BUG_AT.y + dy + b, eye);
}

function drawBolt({ canvas, flight, time }: View, one: Hazard, x: number, top: number, bottom: number): void {
  let at = x;
  const kind = Math.floor((flight.time + ("phase" in one ? (one.phase ?? 0) : 0)) / STORM.every);
  for (let row = Math.max(0, top); row <= bottom; row++) {
    if (row % 3 === 0) at += Math.round((chance(row, kind) - 0.5) * 4);
    at = clamp(at, x - 3, x + 3);
    const bright = Math.floor(time * 30) % 2 === 0 ? 1 : 0.8;
    canvas.set(at, row, 0xffffff, bright);
    canvas.set(at + 1, row, 0xfff07a, bright);
    canvas.set(at - 1, row, 0xfff07a, 0.35);
    canvas.set(at + 2, row, 0xfff07a, 0.35);
  }
}

function drawPlane({ canvas, time, flight, light }: View, one: Hazard & { kind: "plane" }, x: number, y: number): void {
  // Known before it is seen.
  if (x > canvas.width - 2) {
    const near = one.x < flight.x + 185;
    if (near && Math.floor(time * 6) % 2 === 0) canvas.text(canvas.columns - 4, Math.floor(y / 2), " ◀!", { color: 0xffffff, back: 0xd8433f, bold: true });
    return;
  }
  const { has } = PLANES[one.is];
  place(canvas, planeArt(one.is, Math.floor(time * 14) % 2 === 0 ? 0 : 1), x - PLANE_AT.x, y - PLANE_AT.y, moonlit(light.night), 1, light.night);
  if (has === "propeller") canvas.column(x - (one.is === "seaplane" ? 10 : 12), y - 3 + (Math.floor(time * 20) % 2) * 2, y + 3 - (Math.floor(time * 20) % 2) * 2, 0xffffff, 0.8);
  if (has === "fire") for (let n = 0; n < 6 + (Math.floor(time * 24) % 3) * 2; n++) for (let side = -1; side <= 1; side++) if (n < 7 || side === 0) canvas.set(x + 13 + n, y + side, n < 3 ? 0xfff3b0 : n < 6 ? 0xffb03c : 0xf2553a);
  if (one.thrown) return;
  if (has !== "fire") for (let dx = 15; dx <= 19; dx++) canvas.set(x + dx, y - 1, 0x4a4458);
  { const said = ` ${one.text} `; canvas.text(x + 20 + said.length / 2, Math.floor(y / 2), said, { color: 0xb3262b, back: 0xfff8ea, bold: true }); }
}

export function drawStar({ canvas, x: across, y: up, time }: View, x: number, y: number, big: boolean): void {
  const at = { x: across(x), y: up(y + (big ? Math.sin(time * 3 + x) * 0.6 : 0)) };
  const { rows, inks } = big ? STAR : SMALLSTAR;
  const glints = Math.sin(time * 6 - x * 0.25) > 0.6;
  const draw = () => stamp(canvas, at.x - (rows[0]!.length >> 1), at.y - (rows.length >> 1), rows, glints ? { ...inks, y: 0xfff3a8, o: 0xffcf33 } : inks);
  // A line around the small ones would be more than they are.
  if (big) canvas.figure(draw, { line: 0x6a2f2a, strong: 0.8 }); else draw();
}

/** A ring of air: whoever flies through it is faster. */
export function drawRing({ canvas, x: across, y: up, scale, time, light }: View, { x, y, taken }: Ring): void {
  const at = { x: across(x), y: up(y) };
  if (at.x < -12 || at.x > canvas.width + 12) return;
  const size = 7.6 * scale;
  const steps = Math.ceil(size * 6);
  for (let n = 0; n < steps; n++) {
    const angle = (n / steps) * Math.PI * 2;
    const glows = Math.floor((n / steps) * 12 + time * 8) % 3 === 0;
    const [dx, dy] = [Math.cos(angle) * size * 0.34 * canvas.shape, Math.sin(angle) * size];
    for (const wide of [0, 1]) canvas.set(Math.round(at.x + dx + wide), Math.round(at.y + dy), glows ? 0xffffff : 0x4fe0ff, taken ? 0.25 : 1 - wide * 0.4);
  }
  if (taken) return;
  for (let n = 0; n < 3; n++) {
    const part = within(time * 2.4 - n * 0.33, 1);
    for (let d = 0; d < 3; d++) for (const side of [-1, 1]) canvas.set(at.x + 5 + n * 3 - d, at.y + side * d, mix(0x4fe0ff, light.wind, 0.4), 0.25 + 0.6 * part);
  }
}

export function drawGift(view: View, { x, y, holds }: Gift): void {
  const at = { x: view.x(x), y: view.y(y + Math.sin(view.time * 2 + x) * 0.8) };
  if (at.x < -12 || at.x > view.canvas.width + 12) return;
  if (holds === "coffee" || holds === "duck") {
    if (holds === "coffee") {
      stamp(view.canvas, at.x - 6, at.y - 11, CUP.steam[Math.floor(view.time * 3) % 2]!, CUP.inks);
      view.canvas.figure(() => stamp(view.canvas, at.x - 6, at.y - 6, CUP.rows, CUP.inks), { line: 0x3a2230 });
    } else {
      view.canvas.figure(() => stamp(view.canvas, at.x - 7, at.y - 6, DUCK.rows, DUCK.inks));
    }
    return;
  }
  drawChute(view, x + Math.sin(view.time * 2) * 1.2, y - 2, holds === "bags" ? 0xc79a5b : 0xff5f8f, false);
}

/** Something that hangs on a parachute: a gift, or the basket. */
export function drawChute({ canvas, x: across, y: up }: View, x: number, y: number, color: Color, basket: boolean): void {
  const at = { x: across(x), y: up(y) };
  canvas.figure(() => {
    stamp(canvas, at.x - 8, at.y - 17, CHUTE.rows, CHUTE.inks);
    stamp(canvas, at.x - 4, at.y - 5, PARCEL.rows, basket ? { b: 0xc07a3e, g: 0xe0a860, k: 0x7a4526 } : { b: color, g: GOLD, k: shade(color, 0.72) });
  });
}

export function drawAura({ canvas, flight, scale, time, near, y, rest }: View): void {
  const at = { x: near(flight.x, flight.speed), y: y(flight.middle + flight.speedUp * rest) };
  const size = 8.5 * scale;
  const color = flight.jet > 0 ? GOLD : 0xc98a5a;
  const ends = Math.max(flight.jet, flight.boost) < (flight.jet > 0 ? 1.4 : 0.5) && Math.floor(time * 8) % 2 === 0;
  for (let dy = -Math.ceil(size); dy <= size; dy++) {
    for (let dx = -Math.ceil(size * 3.4 * canvas.shape); dx <= size * canvas.shape; dx++) {
      const far = length((dx < 0 ? dx / 3.4 : dx) / canvas.shape, dy) / size;
      if (far < 1) canvas.set(at.x + dx, at.y + dy, dx < 0 && (dy + Math.floor(time * 14)) % 3 === 0 ? 0xffffff : color, (1 - far) * (ends ? 0.2 : 0.55));
    }
  }
}

/** The light under what follows, in its color. */
export function gloomy(light: Light, part: number, tints: Color): Light {
  if (part < 0.02) return light;
  const dim = (color: Color, by: number) => mix(color, tints, part * by);
  return {
    ...light, high: dim(light.high, 0.7), middle: dim(light.middle, 0.55), low: dim(light.low, 0.4),
    tint: dim(light.tint, 0.6), dip: Math.min(0.85, light.dip + part * 0.25), cloud: dim(light.cloud, 0.5),
  };
}

/** What follows: a wall of cloud, sand or snow from the left. */
export function drawFront(view: View, near: number, lightning: number): void {
  const { canvas, flight, near: along, scale, across, time } = view;
  const { edge: outer, deep: inner, flashes } = CHASERS[flight.place.chaser ?? "storm"];
  const edge = along(flight.front + FRONT.near - 4, flight.speed);
  if (edge < -(14 + Math.abs(flight.leans(0))) * across) return;
  if (flight.place.chaser === "tide") return drawTide(view, edge);
  for (let row = 0; row < canvas.height; row++) {
    const metre = row / scale;
    const puff = Math.sin(metre / 3.1 + time * 1.3) * 2.2 + Math.sin(metre / 7.3 - time * 0.8) * 3 + Math.sin(metre / 1.3 + time * 2.1) * 0.7;
    const end = edge + Math.round((puff + flight.leans((canvas.height - 1 - row) / scale)) * across);
    const deep = 13 * across;
    for (let column = 0; column <= Math.min(canvas.width - 1, end + Math.round(4 * across)); column++) {
      const inside = (end - column) / deep;
      const swirl = Math.sin(column / across / 4 + metre / 5 + time) * Math.sin(metre / 3.7 - column / across / 6 - time * 0.7);
      let color = mix(outer, inner, clamp(inside + swirl * 0.18, 0, 1));
      if (flashes && lightning > 0) color = mix(color, 0xcbb8ff, lightning * 0.55 * clamp(0.6 + swirl, 0, 1));
      canvas.set(column, row, color, inside >= 0 ? 0.96 : 0.96 * (1 + inside * 3.2));
    }
  }
  if (flashes && lightning > 0.35 && near > 0.1) {
    let at = edge - 3 * across;
    const kind = Math.floor(time * 3);
    for (let row = 0; row < canvas.height; row++) {
      if (row % 3 === 0) at += (chance(row, kind) - 0.45) * 5;
      canvas.set(Math.round(at), row, 0xffffff, lightning);
      canvas.set(Math.round(at) + 1, row, 0xcbb8ff, lightning * 0.8);
    }
  }
}

const TIDE = [0xffffff, 0xb9e9f2, 0x5fc7dc, 0x2f9cc4, 0x2378ab, 0x1a5a8c, 0x143f6b] as const;

/** The sea itself comes from the left: a wall of water with foam at its edge. */
function drawTide({ canvas, flight, scale, across, time }: View, edge: number): void {
  const ends: number[] = [];
  canvas.figure(() => {
    for (let row = 0; row < canvas.height; row++) {
      const metre = row / scale;
      const wave = Math.sin(metre / 5.3 - time * 2.4) * 2.6 + Math.sin(metre / 2.1 + time * 3.1) * 0.9;
      const end = Math.round(edge + (wave + flight.leans((canvas.height - 1 - row) / scale)) * across);
      ends.push(end);
      for (let x = Math.min(canvas.width - 1, end); x >= 0; x--) {
        const deep = (end - x) / across + Math.sin(metre / 3.4 + time * 1.7) * 0.8 + Math.sin(metre / 9 - time) * 1.3;
        const step = end - x < 3 ? 0 : deep < 1.8 ? 1 : deep < 3.2 ? 2 : deep < 3.9 ? 1 : deep < 7 ? 3 : deep < 7.8 ? 2 : deep < 12 ? 4 : deep < 12.8 ? 3 : deep < 19 ? 5 : 6;
        canvas.set(x, row, TIDE[step]!);
      }
    }
  }, { line: 0x0d2350, strong: 0.85 });
  // Clots of foam along it, and drops that fly ahead.
  for (let row = 3; row < canvas.height; row += 9) {
    const size = 1.6 + chance(row, Math.floor(time * 5)) * 1.6;
    disc(canvas, ends[row]! - 2, row, size, 0xffffff, 1, 1);
  }
  for (let n = 0; n < 26; n++) {
    const part = (time * (0.7 + chance(n, 5) * 0.6) + chance(n, 6)) % 1;
    const row = Math.round(chance(n, 7) * canvas.height + part * part * 14);
    if (row < 0 || row >= canvas.height) continue;
    const x = ends[row]! + 3 + Math.round(part * 7 * across);
    canvas.set(x, row, 0xffffff); if (n % 3 === 0) { canvas.set(x + 1, row, 0xffffff); canvas.set(x, row + 1, 0xd8f4fa); canvas.set(x + 1, row + 1, 0xd8f4fa); }
  }
}

export function drawFlare({ canvas, near, y: up, flight }: View, x: number, y: number): void {
  const at = { x: near(x, flight.speed + FLARE_SPEED), y: up(y) };
  // A tail that gets thinner, and its bright head.
  for (let n = 26; n > 3; n--) for (const dy of n > 18 ? [0] : n > 9 ? [0, 1] : [-1, 0, 1]) canvas.set(at.x - n, at.y + dy, n > 18 ? 0xf2553a : n > 9 ? 0xff932e : dy === 0 ? 0xfff3a8 : 0xffcf4a, n > 22 ? 0.6 : 1);
  canvas.figure(() => stamp(canvas, at.x - 3, at.y - 3, ["..yyy..", ".yywwy.", "yywwwwy", "oywwwwy", ".oywwy.", "..ooy.."], { w: 0xffffff, y: 0xffd84a, o: 0xff932e }), { line: 0x8a2a2e, strong: 0.7 });
}

export function drawBag({ canvas, near, y: up, rest }: View, { x, y, speed }: Bag): void {
  const at = { x: near(x, speed.x), y: up(y + speed.y * rest) };
  canvas.figure(() => stamp(canvas, at.x - 4, at.y - 5, SACK.rows, SACK.inks));
}

export function drawShield({ canvas, flight, scale, time, near, y, rest }: View): void {
  const at = { x: near(flight.x, flight.speed), y: y(flight.y + flight.speedUp * rest + ((flight.turned ? 1 : -1) * (DOWN - UP)) / 2) };
  // A bubble: a thin line, and two shines that wander along it.
  const size = 8.4 * scale;
  const steps = Math.ceil(size * 9);
  for (let n = 0; n < steps; n++) {
    const angle = (n / steps) * Math.PI * 2;
    const shines = Math.cos(angle - 3.9 + Math.sin(time) * 0.3) > 0.88;
    const [dx, dy] = [Math.cos(angle) * canvas.shape * 0.86, Math.sin(angle)];
    canvas.set(Math.round(at.x + dx * size), Math.round(at.y + dy * size), shines ? 0xffffff : 0x9fe8ff, shines ? 1 : 0.62);
    if (shines || Math.cos(angle - 0.75) > 0.95) canvas.set(Math.round(at.x + dx * (size - 3)), Math.round(at.y + dy * (size - 3)), 0xeafcff, 0.8);
  }
}

/** Its eye and its mouth, for where it is dark. */
export function drawGlare(view: View, boss: Boss): void {
  const { canvas, scale, across } = view;
  const [x, y] = [view.near(boss.x, view.flight.speed), view.y(boss.y)];
  const [wide, tall] = [BOSS.x * across * boss.size, BOSS.y * scale * boss.size];
  disc(canvas, Math.round(x - wide * 0.58), Math.round(y - tall * 0.28), 1.3 * scale, 0xff3b3b, 1, 2.6);
  if (boss.beaten === undefined && boss.loads < LOADS) disc(canvas, Math.round(x - wide * 0.86), Math.round(y + tall * 0.2), 2 * scale, 0xffb03c, 1, 2.4);
}

/** An airship that looks ahead angrily. */
export function drawBoss(view: View, boss: Boss): void {
  const { canvas, scale, across } = view;
  const [x, y] = [view.near(boss.x, view.flight.speed), view.y(boss.y)];
  const wide = BOSS.x * across * boss.size;
  const tall = BOSS.y * scale * boss.size;
  const part = seen(boss);
  if (x - wide > canvas.width) return;
  const { second, falls } = { second: boss.is.paint[1], falls: boss.beaten !== undefined && !boss.leaves };
  canvas.figure(() => drawHull(view, boss, x, y, wide, tall, falls), { part });
  if (part > 0.6) drawFace(view, boss, x, y, wide, tall);
  // One of them has its time written on it.
  const name = boss.is.trick === "counts" && boss.beaten === undefined && Math.floor(boss.age / 2) % 2 === 1 ? `IN ${Math.max(0, Math.ceil(STAYS - boss.age))} SECONDS` : boss.is.name;
  if (part > 0.5 && name.length + 2 < wide * 1.25) canvas.text(Math.round(x + wide * 0.2 - name.length / 2), Math.floor(y / 2) + 1, ` ${name} `, { color: 0xfffdf4, back: mix(second, 0x241a38, 0.8), bold: true });
  if (boss.age > 1.2 && boss.age < 4.4 && boss.beaten === undefined) {
    const says = `“${boss.returned ? "I'm back" : boss.is.says}”`;
    canvas.text(clamp(x - Math.floor(says.length / 2), 0, canvas.columns - says.length - 2), Math.max(4, Math.floor((y - tall - 5) / 2) - 9), ` ${says} `, { color: 0x23262f, back: 0xffffff, bold: true });
  }
  if (falls && Math.random() < 0.9) disc(canvas, x + (Math.random() - 0.5) * wide * 1.6, y + (Math.random() - 0.5) * tall * 1.6, (1.5 + Math.random() * 2.5) * scale, Math.random() < 0.5 ? 0xffb03c : 0xfff3b0, 0.95, 1.6);
}

function drawHull({ canvas, scale, time, light }: View, boss: Boss, x: number, y: number, wide: number, tall: number, falls: boolean): void {
  const [first, second] = boss.is.paint;
  const { halves } = boss.is;
  const struck = boss.struck > 0;
  const paint = (color: Color, step: number) => {
    const made = shade(tone(color, step), 1 - light.night * 0.2);
    return struck ? mix(made, 0xffffff, 0.35) : falls ? mix(made, 0x2a2028, 0.5) : made;
  };
  // Fins at its end: one up, one down, and one towards us.
  for (let dx = 0; dx <= wide * 0.34; dx++) {
    const high = tall * (0.35 + (dx / (wide * 0.34)) * 0.8);
    const column = Math.round(x + wide * 0.78 + dx);
    canvas.column(column, Math.round(y - high), y, paint(second, dx < 2 ? 1 : 0));
    canvas.column(column, y, Math.round(y + high), paint(second, -1.6));
    if (dx % 5 === 4) canvas.column(column, Math.round(y - high * 0.86), Math.round(y - high * 0.3), paint(second, -1));
  }
  const ribs = [-0.52, -0.2, 0.12, 0.44, 0.7];
  for (let dy = -Math.ceil(tall); dy <= tall; dy++) {
    const half = Math.sqrt(Math.max(0, 1 - Math.abs(dy / (tall + 0.3)) ** 2.15)) * wide;
    const down = dy / tall;
    for (let dx = -Math.round(half); dx <= half; dx++) {
      const along = dx / wide;
      const band = Math.abs(down) > 0.6;
      const color = halves ? (along < 0.08 ? first : second) : band ? second : first;
      // In steps: a shine above, its own color, and two of shadow below.
      let step = down < -0.8 ? 0.8 : down < -0.22 ? (band ? 0 : 0.7) : down < 0.22 ? 0 : down < 0.62 ? -1.2 : -2.2;
      if (dy === Math.round(-0.42 * tall) && along > -0.42 && along < 0.62 && Math.abs(along - 0.1) > 0.05) step = 2.3;
      // The seams between its panels bend with it.
      if (ribs.some((rib) => Math.round(rib * half * 1.02) === dx)) step -= 1.1;
      canvas.set(x + dx, y + dy, paint(color, step));
    }
  }
  // A line where both paints meet.
  if (!halves) for (const side of [-0.6, 0.6]) {
    const half = Math.sqrt(1 - Math.abs(side) ** 2.15) * wide;
    for (let dx = -Math.round(half); dx <= half; dx++) canvas.set(x + dx, y + Math.round(side * tall), paint(mix(first, 0x1a1030, 0.45), 0));
  }
  // The cabin below, with lit windows.
  const [left, right] = [Math.round(x - wide * 0.3), Math.round(x + wide * 0.24)];
  const [top, deep] = [Math.round(y + tall) - 1, Math.round(2.3 * scale)];
  for (let column = left; column <= right; column++) {
    for (let row = 0; row <= deep; row++) {
      if ((column === left || column === right) && row === deep) continue;
      const pane = within(column - left, 5);
      const window = pane > 0 && pane < 4 && row > 1 && row < deep - 1;
      canvas.set(column, top + row, window ? (pane === 1 ? 0xfff6d0 : 0xffd06a) : row <= 1 ? 0x5c5474 : 0x3a3250);
    }
  }
  drawHat(canvas, boss.is.hat, x - wide * 0.42, y - tall * 0.8, wide * 1.06, light.night, (color) => (struck ? mix(color, 0xffffff, 0.35) : falls ? mix(color, 0x2a2028, 0.5) : color));
}

const EYE = [
  "kkkk...........",
  "kkkkkkk........",
  ".kkkkkkkkk.....",
  "..wwwkkkkkkk...",
  ".wwwwwwkkkkkkk.",
  ".wrrrwwwwkkkkkk",
  "wwrkRwwwwwwkkkk",
  "wwrkkrwwwwwc...",
  "wwrrrrwwwwcc...",
  ".wwrrwwwwcc....",
  "..wwwwwccc.....",
  "...ccccc.......",
];
/** An angry eye with its brow, and the mouth it fires from. */
function drawFace(view: View, boss: Boss, x: number, y: number, wide: number, tall: number): void {
  const { canvas, scale, time } = view;
  const looks = view.flight.y < boss.y ? 1 : 0;
  const rows = looks ? [...EYE.slice(0, 5), ".wwwwwwwwkkkkkk", "wwrrrwwwwwwkkkk", "wwrkRrwwwwwc...", "wwrkkrwwwwcc...", ".wrrrrwwwcc....", "..wwwwwccc.....", "...ccccc......."] : EYE;
  canvas.figure(() => stamp(canvas, Math.round(x - wide * 0.72), Math.round(y - tall * 0.62), rows, { k: 0x1c1228, w: 0xfffdf6, c: 0xc4bcd8, r: 0xe0283c, R: 0xffffff }));
  const mouth = { x: Math.round(x - wide * 0.84), y: Math.round(y + tall * 0.26) };
  if (boss.beaten !== undefined) return;
  if (boss.loads >= LOADS) return disc(canvas, mouth.x, mouth.y, 1.2 * scale, 0x1c1228, 1, 1);
  const size = (1.3 + (LOADS - boss.loads) * 2.2) * scale;
  ball(view, mouth.x, mouth.y, size, Math.floor(time * 16) % 2);
}

/** A ball of fire: white within, then yellow, then orange. */
export function ball({ canvas }: View, x: number, y: number, size: number, flickers: number): void {
  canvas.figure(() => {
    for (let dy = -Math.ceil(size); dy <= size; dy++) for (let dx = -Math.ceil(size); dx <= size; dx++) {
      const far = length(dx, dy) / (size + 0.3);
      if (far > 1) continue;
      const lit = length(dx + size * 0.2, dy + size * 0.2) / size;
      canvas.set(x + dx, y + dy, lit < 0.38 ? 0xfffbe0 : lit < 0.75 - flickers * 0.08 ? 0xffd04a : far < 0.86 ? 0xff932e : 0xf0603a);
    }
  }, { line: 0x7a1f2e, strong: 0.8 });
}
