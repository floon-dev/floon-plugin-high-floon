// What is in the sky: what is in the way, what there is to collect, the boss,
// and the storm that follows.

import { drawBalloon } from "./balloons";
import { BIRDS, BUGS, PLANES } from "./creatures";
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
import { chance, disc, puffs, sprite, within, type View } from "./view";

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
      const { looks, colors } = BUGS[one.is];
      const blinks = Math.floor(time * 6 + one.phase) % 2 === 0;
      const body = mix(colors["#"]!, 0xffffff, light.night * 0.25);
      sprite(canvas, x - 3, y - 3, looks[Math.floor(within(time * 16 + one.phase, looks.length))]!, { ...colors, "#": body, e: blinks ? 0xff3b5c : 0xffffff });
      break;
    }
    case "shot": {
      if (one.homes) return sprite(canvas, x - 3, y - 3, BUGS.beetle.looks[Math.floor(time * 16) % 2]!, { "#": 0xff7a4a, w: 0xffe9d0, e: 0xffffff, t: 0x8a2a1c, l: 0x5a1c14 });
      if (one.cold) return drawSnowball(view, x, y);
      if (one.barrel) return drawBarrel(view, x, y);
      const size = SIZE.shot * scale;
      const glow = Math.floor(time * 20) % 2 === 0 ? 0xff5a3c : 0xff9a3c;
      disc(canvas, x, y, size, glow, 1, 2);
      canvas.set(x, y, 0xffffff);
      break;
    }
    case "goose": {
      const { looks, beats, colors } = BIRDS[one.is];
      const body = mix(flight.course.levelOf(one.x).flies.color, 0xb9c4dc, light.night * 0.6);
      sprite(canvas, x - 4, y - 3, looks[[0, 1, 2, 1][Math.floor(time * beats + one.phase) % 4]!]!, { ...colors, "#": body });
      break;
    }
    case "turbine": {
      const white = mix(0xf6f8fc, 0x8fa0c4, light.night * 0.7);
      canvas.column(x, y, view.y(flight.course.ground(one.x)), shade(white, 0.86));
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
          if (arms === 8 && far > SIZE.blades * scale * 0.55) dot(far, 1.1);
          // The small twigs of a flake.
          const twig = SIZE.blades * scale * 0.62 - far;
          if (arms === 6 && twig >= 0 && twig < 2.5) for (const side of [-1, 1]) dot(far + twig * 1.6, side * twig);
        }
      }
      canvas.set(x, y, 0xe8504a);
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

function drawPlane({ canvas, time, flight }: View, one: Hazard & { kind: "plane" }, x: number, y: number): void {
  // Known before it is seen.
  if (x > canvas.width - 2) {
    const near = one.x < flight.x + 185;
    if (near && Math.floor(time * 6) % 2 === 0) canvas.text(canvas.columns - 4, Math.floor(y / 2), " ◀!", { color: 0xffffff, back: 0xd8433f, bold: true });
    return;
  }
  const { looks, colors, up, has } = PLANES[one.is];
  sprite(canvas, x - 2, y - up, looks[Math.floor(time * 14) % looks.length]!, colors);
  if (has === "propeller") canvas.column(x - 3, y - 2 + (Math.floor(time * 20) % 2), y + 1 - (Math.floor(time * 20) % 2), 0xffffff, 0.8);
  if (has === "fire") for (let n = 0; n < 3 + (Math.floor(time * 24) % 3); n++) canvas.set(x + 9 + n, y, n < 2 ? 0xfff3b0 : 0xff8a2e, 1 - n / 7);
  if (one.thrown) return;
  if (has !== "fire") for (const dx of [9, 10]) canvas.set(x + dx, y - 1, 0x555555);
  canvas.text(x + 11, Math.floor(y / 2), ` ${one.text} `, { color: 0xb3262b, back: 0xfff8ea, bold: true });
}

export function drawStar({ canvas, x: across, y: up, time }: View, x: number, y: number, big: boolean): void {
  const at = { x: across(x), y: up(y + (big ? Math.sin(time * 3 + x) * 0.6 : 0)) };
  const shines = 0.75 + 0.25 * Math.sin(time * 6 - x * 0.25);
  const color = mix(0xffc21f, 0xfff7c4, shines * 0.6);
  const dots = big
    ? [[0, -3], [0, -2], [-1, -1], [0, -1], [1, -1], [-3, -1], [-2, -1], [2, -1], [3, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [-2, 2], [-1, 2], [1, 2], [2, 2]]
    : [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]];
  if (big) for (const [dx, dy] of dots) canvas.set(at.x + dx! + 1, at.y + dy! + 1, 0x7a4b00, 0.35);
  for (const [dx, dy] of dots) canvas.set(at.x + dx!, at.y + dy!, color);
  canvas.set(at.x, at.y, 0xffffff, shines);
}

const CUP = ["..w.w..", ".w.w...", "ccccc..", "cbbbcc.", "ccccc.c", "ccccccc", ".ccc..."];
const DUCK = ["...yyy..", "...yykoo", "...yyyo.", "yy.yyy..", "yyyyyyy.", "yYYyyyy.", ".yyyyy.."];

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
    disc(view.canvas, at.x, at.y, 4.4, holds === "duck" ? 0xffe27a : 0xffd9a0, 0.3, 1.5);
    const steam = Math.floor(view.time * 4) % 2 === 0 ? 0 : 1;
    if (holds === "coffee") return sprite(view.canvas, at.x - 3, at.y - 4, CUP.map((row, n) => (n < 2 && steam ? `.${row.slice(0, -1)}` : row)), { w: 0xffffff, c: 0xf7f3ea, b: 0x6b3a1e });
    return sprite(view.canvas, at.x - 4, at.y - 4, DUCK, { y: 0xffd23a, Y: 0xe8a820, k: 0x23262f, o: 0xff8a2e });
  }
  drawChute(view, x + Math.sin(view.time * 2) * 1.2, y - 2, holds === "bags" ? 0xc79a5b : 0xff5f8f, false);
}

/** Something that hangs on a parachute: a gift, or the basket. */
export function drawChute({ canvas, x: across, y: up }: View, x: number, y: number, color: Color, basket: boolean): void {
  const at = { x: across(x), y: up(y) };
  const cloth = [0xffffff, 0xff7f6b];
  for (let dx = -4; dx <= 4; dx++) {
    const high = Math.round(Math.sqrt(16.5 - dx * dx) * 0.8);
    for (let dy = 0; dy < high; dy++) canvas.set(at.x + dx, at.y - 6 - dy, cloth[Math.floor((dx + 5) / 2) % 2]!);
  }
  for (const side of [-1, 1]) for (let n = 1; n <= 3; n++) canvas.set(at.x + side * (4 - n), at.y - 6 + n, 0xffffff, 0.6);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -2; dy <= 0; dy++) canvas.set(at.x + dx, at.y + dy, dy === -2 ? shade(color, 1.2) : color);
  if (!basket) {
    canvas.column(at.x, at.y - 2, at.y, GOLD);
    canvas.set(at.x - 1, at.y - 1, GOLD);
    canvas.set(at.x + 1, at.y - 1, GOLD);
  }
}

export function drawAura({ canvas, flight, scale, time, near, y, rest }: View): void {
  const at = { x: near(flight.x, flight.speed), y: y(flight.middle + flight.speedUp * rest) };
  const size = 8.5 * scale;
  const color = flight.jet > 0 ? GOLD : 0xc98a5a;
  const ends = Math.max(flight.jet, flight.boost) < (flight.jet > 0 ? 1.4 : 0.5) && Math.floor(time * 8) % 2 === 0;
  for (let dy = -Math.ceil(size); dy <= size; dy++) {
    for (let dx = -Math.ceil(size * 3.4 * canvas.shape); dx <= size * canvas.shape; dx++) {
      const far = Math.hypot((dx < 0 ? dx / 3.4 : dx) / canvas.shape, dy) / size;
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
export function drawFront({ canvas, flight, near: along, scale, across, time }: View, near: number, lightning: number): void {
  const { edge: outer, deep: inner, flashes } = CHASERS[flight.place.chaser ?? "storm"];
  const edge = along(flight.front + FRONT.near - 4, flight.speed);
  if (edge < -(14 + Math.abs(flight.leans(0))) * across) return;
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

export function drawFlare({ canvas, near, y: up, flight }: View, x: number, y: number): void {
  const at = { x: near(x, flight.speed + FLARE_SPEED), y: up(y) };
  for (let n = 9; n > 0; n--) canvas.set(at.x - n, at.y, n > 5 ? 0xff7a2e : 0xffb84a, 1 - n / 11);
  for (const [dx, dy, color] of [[0, 0, 0xffffff], [1, 0, 0xffffff], [0, -1, 0xffd66b], [0, 1, 0xffd66b], [2, 0, 0xffd66b]] as const) canvas.set(at.x + dx, at.y + dy, color);
}

export function drawBag({ canvas, near, y: up, rest }: View, { x, y, speed }: Bag): void {
  const at = { x: near(x, speed.x), y: up(y + speed.y * rest) };
  sprite(canvas, at.x - 2, at.y - 3, [".kk.", "####", "#--#", "####", ".##."], { "#": 0xc79a5b, "-": 0xeccb91, k: 0x6b4a26 });
}

export function drawShield({ canvas, flight, scale, time, near, y, rest }: View): void {
  const at = { x: near(flight.x, flight.speed), y: y(flight.y + flight.speedUp * rest + ((flight.turned ? 1 : -1) * (DOWN - UP)) / 2) };
  const size = 8.4 * scale;
  const steps = Math.ceil(size * 7);
  for (let n = 0; n < steps; n++) {
    const angle = (n / steps) * Math.PI * 2;
    const shine = 0.28 + 0.34 * Math.max(0, Math.sin(angle * 2 + time * 3));
    canvas.set(Math.round(at.x + Math.cos(angle) * size * canvas.shape * 0.86), Math.round(at.y + Math.sin(angle) * size), 0x9fe8ff, shine);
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
  const { canvas, scale, across, time, light } = view;
  const [x, y] = [view.near(boss.x, view.flight.speed), view.y(boss.y)];
  const wide = BOSS.x * across * boss.size;
  const tall = BOSS.y * scale * boss.size;
  const part = seen(boss);
  if (x - wide > canvas.width) return;
  const [first, second] = boss.is.paint;
  const { halves } = boss.is;
  const falls = boss.beaten !== undefined && !boss.leaves;
  const dark = 1 - light.night * 0.25;
  // Fins at its end.
  for (let dx = 0; dx <= wide * 0.42; dx++) {
    const high = tall * (0.45 + (dx / (wide * 0.42)) * 0.75);
    canvas.column(Math.round(x + wide * 0.72 + dx * 0.9), Math.round(y - high), Math.round(y + high), shade(second, 0.8 * dark), part);
  }
  for (let dy = -Math.ceil(tall); dy <= tall; dy++) {
    const half = Math.sqrt(Math.max(0, 1 - (dy / (tall + 0.3)) ** 2)) * wide;
    for (let dx = -Math.round(half); dx <= half; dx++) {
      const across = dx / wide;
      const down = dy / tall;
      let color = halves ? (across < 0.08 ? first : second) : Math.abs(down) > 0.62 ? second : first;
      if (Math.abs(((across + 1) * 5) % 1) < 0.07) color = shade(color, 0.82);
      color = shade(color, (1.18 - 0.42 * (down + 0.6)) * dark);
      if (boss.struck > 0) color = mix(color, 0xffffff, 0.75);
      if (falls) color = mix(color, 0x2a2028, 0.45 + 0.2 * Math.sin(dx + time * 30));
      canvas.set(x + dx, y + dy, color, part);
    }
  }
  const struck = boss.struck > 0;
  drawHat(view, boss.is.hat, x - wide * 0.4, y - tall * 0.86, Math.max(1, Math.round((wide * 1.1) / 13)), part, (color) => (struck ? mix(color, 0xffffff, 0.75) : falls ? mix(color, 0x2a2028, 0.5) : color));
  // The cabin below, the mouth it fires from, and an eye with its brow.
  for (let dx = -Math.round(wide * 0.3); dx <= wide * 0.2; dx++) canvas.column(x + dx, Math.round(y + tall), Math.round(y + tall + 2.2 * scale), dx % 4 === 0 ? 0xffe9a0 : 0x2b2f3f, part);
  const mouth = { x: Math.round(x - wide * 0.86), y: Math.round(y + tall * 0.2) };
  const loads = boss.beaten === undefined && boss.loads < LOADS;
  disc(canvas, mouth.x, mouth.y, (loads ? 1.6 + (LOADS - boss.loads) * 2.6 : 1.1) * scale, loads ? 0xffb03c : 0x1c1420, 1, loads ? 2 : 1);
  const eye = { x: Math.round(x - wide * 0.58), y: Math.round(y - tall * 0.28) };
  disc(canvas, eye.x, eye.y, 1.7 * scale, 0xffffff, 1, 1);
  disc(canvas, eye.x - 1, eye.y + (view.flight.y < boss.y ? 1 : 0), 0.8 * scale, 0xc81e2e, 1, 1);
  for (let n = -3; n <= 3; n++) canvas.column(eye.x + n, Math.round(eye.y - 2 * scale + n * 0.4), Math.round(eye.y - 1.2 * scale + n * 0.4), 0x1c1420);
  // One of them has its time written on it.
  const name = boss.is.trick === "counts" && boss.beaten === undefined && Math.floor(boss.age / 2) % 2 === 1 ? `IN ${Math.max(0, Math.ceil(STAYS - boss.age))} SECONDS` : boss.is.name;
  if (part > 0.5 && name.length + 2 < wide * 1.25) canvas.text(Math.round(x + wide * 0.12 - name.length / 2), Math.floor(y / 2), ` ${name} `, { color: 0xffffff, back: mix(second, 0x000000, 0.45), bold: true });
  if (boss.age > 1.2 && boss.age < 4.4 && boss.beaten === undefined) {
    const says = `“${boss.returned ? "I'm back" : boss.is.says}”`;
    canvas.text(clamp(x - Math.floor(says.length / 2), 0, canvas.columns - says.length - 2), Math.max(4, Math.floor((y - tall - 5) / 2) - 3), ` ${says} `, { color: 0x23262f, back: 0xffffff, bold: true });
  }
  if (falls && Math.random() < 0.9) disc(canvas, x + (Math.random() - 0.5) * wide * 1.6, y + (Math.random() - 0.5) * tall * 1.6, (1.5 + Math.random() * 2.5) * scale, Math.random() < 0.5 ? 0xffb03c : 0xfff3b0, 0.95, 1.6);
}
