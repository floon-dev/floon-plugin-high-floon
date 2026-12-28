// The world that passes: the sky, the land with what stands in it, and the
// weather. Colors change by the row, not with what moves: so little is sent.

import { mix, shade, type Canvas, type Color } from "./canvas";
import type { Peak } from "./course";
import { drawLandmark, drawProp, sizeOf, widthOfProp } from "./landmarks";
import type { Level } from "./levels";
import type { Light } from "./light";
import { drawTurned } from "./looks/flips";
import { drawBehind, drawCeiling } from "./looks/hollows";
import { clamp } from "./space";
import { chance, disc, puffs, within, type View } from "./view";

/** Metres from one landmark to the next, and from one small thing to the next. */
const FAR = { pace: 0.1, apart: 82 };
const NEAR = { pace: 0.3, apart: 31 };
const SLOT = 8;
/** Every so many small things it is a sign. */
const SIGNS = 38;

export class World {
  /** Which level a landmark belongs to, from when it was first seen. */
  private readonly seen = new Map<string, Level>();

  draw(view: View, between: () => void): void {
    const { flight, light } = view;
    const level = flight.course.levelOf(flight.x + 40);
    const dip = (color: Color) => mix(color, light.tint, light.dip);
    drawSky(view, level);
    this.drawLayer(view, FAR, level, dip);
    drawClouds(view);
    between();
    if (level.skyline.blocks) drawBlocks(view, mix(dip(level.land.far), light.low, 0.25 + light.mist * 0.4));
    this.drawLayer(view, NEAR, level, dip);
    drawStream(view);
  }

  /** The ground, in front of the wind. */
  drawGround(view: View): void {
    drawGround(view);
    drawProps(view);
    drawTurned(view);
  }

  private drawLayer(view: View, { pace, apart }: { pace: number; apart: number }, now: Level, dip: (color: Color) => Color): void {
    const { canvas, light, from, wide, scale, across, time } = view;
    const far = pace === FAR.pace;
    const color = dip(far ? now.land.far : now.land.hills);
    const px = Math.round(from * pace * across);
    const haze = (part: number) => Math.min(0.85, light.mist * (far ? 0.9 : 0.35) + part * 0.35);
    const flat = now.water === true;
    const height = (at: number) =>
      far ? (flat ? 9 : 15 + 5 * (Math.sin(at / 13 + 1) * 0.6 + Math.abs(((at / 19 + 0.37) % 2) - 1) * 1.5))
      : flat ? 8 : 8.5 + 4 * (Math.sin(at / 13 + 2) * 0.6 + Math.sin(at / 5.2) * 0.35);
    // Behind their hills, so that they stand on them.
    const list = far ? now.skyline.far : now.skyline.near;
    if (list.length > 0 || this.seen.size > 0) {
      const begin = px / across;
      for (let n = Math.floor(begin / apart) - 1; n * apart < begin + wide + 50; n++) {
        const key = `${pace}/${n}`;
        let of = this.seen.get(key);
        if (!of) this.seen.set(key, (of = now));
        const names = far ? of.skyline.far : of.skyline.near;
        if (names.length === 0) continue;
        // One after the other, so that each shows soon; and not in line.
        const name = names[within(n, names.length)]!;
        const at = (n + 0.5 + (chance(n, 41) - 0.5) * 0.4) * apart;
        const foot = canvas.height - 1 - Math.round((height(at) - 1.4) * scale);
        const dim = haze(0.2);
        drawLandmark(canvas, name, Math.round(at * across) - px, foot, scale * (far ? 0.72 : 0.9) * (sizeOf(name).tall > 26 ? 0.92 : 1), n + 100, {
          night: light.night, time, dip: (ink) => mix(dip(ink), light.low, dim),
        });
      }
      if (this.seen.size > 200) this.seen.clear();
    }
    const rows = Uint32Array.from({ length: canvas.height }, (_, y) => mix(color, light.low, haze(1 - (canvas.height - y) / canvas.height)));
    const edge = mix(rows[Math.floor(canvas.height * 0.8)]!, 0xffffff, (far ? 0.3 : 0.12) * (1 - 0.65 * light.night));
    for (let x = 0; x < canvas.width; x++) {
      const spot = px + x;
      const top = Math.max(0, canvas.height - 1 - Math.round(height(spot / across) * scale));
      canvas.fill(x, top, rows);
      canvas.set(x, top, flat && !far ? mix(edge, 0xffffff, 0.25) : edge);
      if (!far && !flat && light.night > 0.5 && chance(spot, 7) < 0.06) canvas.set(x, top + 2 + Math.floor(chance(spot, 8) * 4), 0xffd98a, light.night * 0.8);
    }
  }
}

function drawSky({ canvas, light, time, from, scale, across }: View, level: Level): void {
  const { width, height } = canvas;
  for (let y = 0; y < height; y++) {
    const down = y / height;
    canvas.row(y, down < 0.5 ? mix(light.high, light.middle, down * 2) : mix(light.middle, light.low, Math.min(1, (down - 0.5) * 2.4)));
  }
  if (light.night > 0.2) {
    const px = Math.floor(from * 0.02 * across);
    for (let n = 0; n < width * 0.7; n++) {
      const twinkles = 0.55 + 0.45 * Math.sin(Math.floor(time * 2 + chance(n, 3) * 2) * 0.9 + n * 2.3);
      canvas.set(within(Math.floor(chance(n) * width * 1.5) - px, width), Math.floor(chance(n, 1) * height * 0.7), 0xffffff, light.night * twinkles * (0.25 + 0.6 * chance(n, 2)));
    }
    drawNight(canvas, light, time);
  }
  if (light.aurora > 0) {
    for (let x = 0; x < width; x++) {
      const at = x / across + from * 0.05;
      const middle = height * (0.3 + 0.08 * Math.sin(at / 17 + time * 0.25) + 0.05 * Math.sin(at / 6.3 - time * 0.4));
      const tall = height * (0.2 + 0.08 * Math.sin(at / 9 + time * 0.5));
      const strong = light.aurora * (0.3 + 0.2 * Math.sin(at / 2.6 + time * 0.9));
      for (let y = Math.max(0, Math.floor(middle - tall)); y < middle; y++) {
        const up = (middle - y) / tall;
        canvas.set(x, y, mix(0x5dffb0, 0xa86bff, up), strong * (1 - up) * Math.min(1, (middle - y) / 3));
      }
    }
  }
  if (light.sun < 1) {
    const mist = Math.max(0, light.mist - 0.35);
    disc(canvas, Math.round(width * 0.78), Math.round(height * light.sun), 5.2 * scale, light.sunny, 0.95 - mist, 2.1);
  }
  if (light.night > 0.6) {
    const moon = { x: Math.round(width * 0.76), y: Math.round(height * 0.2), size: 4.4 * scale };
    disc(canvas, moon.x, moon.y, moon.size, 0xf2f0dc, light.night, 1.7);
    for (const [dx, dy, size] of [[-0.3, -0.2, 0.25], [0.3, 0.3, 0.2], [0.1, -0.5, 0.15]] as const) {
      disc(canvas, moon.x + dx * moon.size * canvas.shape, moon.y + dy * moon.size, size * moon.size, 0xcfccb8, light.night, 1);
    }
  } else if (light.night < 0.3) {
    drawBirds(canvas, mix(level.flies.color, light.middle, 0.35), time);
  }
}

/** A shooting star now and then, and rarely somebody from far away. */
function drawNight(canvas: Canvas, light: Light, time: number): void {
  const n = Math.floor(time / 6);
  const at = (time % 6) / 0.7;
  if (at < 1 && chance(n, 51) < 0.7) {
    const x = canvas.width * (0.2 + 0.6 * chance(n, 52)) + at * 34;
    const y = canvas.height * (0.05 + 0.2 * chance(n, 53)) + at * 12;
    for (let back = 0; back < 12; back++) canvas.set(Math.round(x - back * 1.4), Math.round(y - back * 0.5), 0xffffff, light.night * (1 - at) * (1 - back / 12));
  }
  const visit = Math.floor(time / 47);
  const part = (time % 47) / 9;
  if (part > 1 || visit === 0) return;
  const x = Math.round(canvas.width * (1.05 - part * 1.1));
  const y = Math.round(canvas.height * (0.16 + 0.05 * Math.sin(time * 2)));
  for (let dx = -4; dx <= 4; dx++) canvas.set(x + dx, y, Math.abs(dx) % 2 === Math.floor(time * 6) % 2 ? 0x9cff8a : 0xb9c4dc);
  for (let dx = -2; dx <= 2; dx++) canvas.set(x + dx, y - 1, 0x9fe8ff);
  for (let dx = -3; dx <= 3; dx++) canvas.set(x + dx, y + 1, 0x7f8aa6);
}

function drawBirds(canvas: Canvas, color: Color, time: number): void {
  const n = Math.floor(time / 23);
  const part = (time % 23) / 23;
  const x = canvas.width * (1.1 - part * 1.3);
  const y = canvas.height * (0.12 + 0.2 * chance(n, 61));
  for (let one = 0; one < 5; one++) {
    const [bx, by] = [Math.round(x + Math.abs(one - 2) * 5), Math.round(y + (one - 2) * 2.4)];
    const up = Math.floor(time * 5 + one * 1.7) % 2;
    canvas.set(bx, by, color, 0.8);
    canvas.set(bx - 1, by - up, color, 0.8);
    canvas.set(bx + 1, by - up, color, 0.8);
  }
}

/** A city far away, house by house. */
function drawBlocks({ canvas, light, from, across, scale }: View, color: Color): void {
  const px = Math.round(from * 0.18 * across);
  const wide = Math.max(3, Math.round(4.6 * across));
  for (let x = 0; x < canvas.width; x++) {
    const n = Math.floor((px + x) / wide);
    const tall = 14 + 13 * chance(n, 71) ** 2;
    const top = canvas.height - Math.round(tall * scale);
    const wall = shade(color, 0.92 + 0.14 * chance(n, 72));
    canvas.column(x, top, canvas.height, wall);
    const column = within(px + x, wide);
    if (light.night < 0.35 || column % 2 === 0) continue;
    for (let y = top + 1 + (n % 2); y < canvas.height - 6; y += 2) if (chance(n * 17 + column * 5 + y, 73) < 0.3) canvas.set(x, y, 0xffcf80, light.night * 0.75);
  }
}

function drawClouds({ canvas, light, from, wide, scale, across, time }: View): void {
  const apart = 62;
  const px = Math.round((from * 0.2 + time * 0.6) * across);
  const begin = px / across;
  for (let n = Math.floor(begin / apart) - 1; n * apart < begin + wide + 20; n++) {
    if (chance(n, 3) < 0.25) continue;
    const x = Math.round((n * apart + chance(n, 4) * 30) * across) - px;
    const y = Math.round(canvas.height * (0.12 + chance(n, 5) * 0.36));
    puffs(canvas, x, y, (6 + chance(n, 6) * 5) * across, 2.7 * scale, () => light.cloud, 0.42);
  }
}

function drawStream({ canvas, flight, across, from, light, time, y }: View): void {
  const { course, riding, jet } = flight;
  const color = jet > 0 ? 0xffe27a : mix(light.wind, 0xffe27a, flight.flow * 0.75);
  const strong = riding ? 1.35 : 1;
  for (let x = 0; x < canvas.width; x++) {
    const at = from + x / across;
    const stream = course.streams.find((one) => at >= one.from - 6 && at <= one.to + 6);
    if (!stream) continue;
    const here = course.streamAt(clamp(at, stream.from, stream.to));
    if (!here) continue;
    // It begins and ends softly.
    const fade = clamp(Math.min(at - stream.from + 6, stream.to + 6 - at) / 14, 0, 1) * strong;
    canvas.column(x, y(here.y + here.half), y(here.y - here.half), color, 0.1 * fade);
    for (let line = -2; line <= 2; line++) {
      const height = here.y + (line / 2.2) * here.half + Math.sin(at / 11 + line * 2) * 0.5;
      const along = within(at - time * (46 + line * 5) + line * 31, 34);
      const part = along < 17 ? Math.sin((along / 17) * Math.PI) : 0;
      canvas.set(x, y(height), color, (0.1 + 0.5 * part) * fade);
    }
  }
}

function drawGround(view: View): void {
  const { canvas, flight, across, from, light, y, time } = view;
  const { course } = flight;
  const { height } = canvas;
  const px = Math.round(from * across);
  const dip = (color: Color) => mix(color, light.tint, light.dip);
  const make = (level: Level) => {
    const soil = dip(level.land.ground);
    return { level, grass: dip(level.land.grass), soil, rows: Uint32Array.from({ length: height }, (_, row) => shade(soil, 1.12 - Math.max(0, row / height - 0.55) * 1.1)) };
  };
  let paint = make(course.levelOf(from));
  for (let x = 0; x < canvas.width; x++) {
    const spot = px + x;
    const metre = spot / across;
    const level = course.levelOf(metre);
    if (level !== paint.level) paint = make(level);
    const { rows, grass, soil } = paint;
    const tall = course.ground(metre);
    const top = Math.max(0, y(tall));
    const above = course.ceiling(metre);
    const inside = above < Infinity ? course.hollowAt(metre) : undefined;
    const own = inside && (inside.is === "tomb" || inside.is === "cave") ? inside.is : undefined;
    if (own) drawBehind(view, x, spot, Math.max(0, y(above)), top, own, inside!.part, dip);
    const peak = tall > 8.2 ? course.peaks.find((one) => Math.abs(metre - one.x) < one.half) : undefined;
    if (peak) {
      drawPeak(view, peak, { x, top, column: Math.round((metre - peak.x) * across), soil, grass }, dip);
    } else {
      canvas.fill(x, top, rows);
      if (level.water) {
        // Foam on the waves, and their glitter.
        const wave = chance(Math.floor(spot / 3) + Math.floor(time * 2.4) * 7, 14);
        canvas.set(x, top, mix(soil, grass, wave < 0.45 ? 0.85 : 0.35));
        for (let row = top + 2; row < height; row += 2) if (chance(Math.floor((spot + row * 5) / 4) + Math.floor(time * 1.5 + row) * 3, 15) < 0.12) canvas.set(x, row, grass, 0.4);
      } else {
        canvas.set(x, top, grass);
      }
    }
    const rock = inside ? y(above) : -1;
    if (own) {
      if (rock >= 0) drawCeiling(canvas, x, spot, rock, own, view.scale, dip);
      continue;
    }
    for (let row = 0; row <= rock; row++) canvas.set(x, row, shade(soil, 0.72 + (rock - row < 3 ? 0.3 : (row + spot) % 7 === 0 ? 0.12 : 0)));
    if (rock >= 0) canvas.set(x, rock, mix(soil, 0xffffff, 0.35));
  }
}

const WALLS = [0x8a90a8, 0xa58a78, 0x6f8fa0, 0x9c8fae] as const;

/** One column of something high. */
function drawPeak({ canvas, light, scale, time }: View, { kind, x: at, height }: Peak, { x, top, column, soil, grass }: { x: number; top: number; column: number; soil: Color; grass: Color }, dip: (color: Color) => Color): void {
  const end = canvas.height;
  switch (kind) {
    case "tower": {
      const n = Math.round(at);
      const wall = dip(WALLS[n % WALLS.length]!);
      const glass = shade(wall, 1.35);
      for (let row = top; row < end; row++) {
        const window = within(column, 3) !== 0 && (row - top) % 3 === 2;
        const lit = window && light.night > 0.2 && chance(Math.floor(column / 3) * 7 + (row - top) * 3 + n, 16) < 0.55;
        canvas.set(x, row, lit ? 0xffd98a : window ? glass : wall);
      }
      canvas.set(x, top, shade(wall, 1.5));
      // A light on the roof, for whoever flies here.
      if (column === 0) {
        canvas.set(x, top - 1, shade(wall, 0.7));
        canvas.set(x, top - 2, Math.floor(time * 2 + n) % 2 === 0 ? 0xff4a3a : 0x7a2a2a);
      }
      break;
    }
    case "pyramid": {
      const color = shade(dip(0xe2b970), column > 0 ? 0.7 : 1);
      for (let row = top; row < end; row++) canvas.set(x, row, row % 3 === 0 ? shade(color, 0.88) : color);
      canvas.set(x, top, mix(color, 0xffffff, 0.3));
      break;
    }
    case "mesa": {
      const strata = [0xd47a4c, 0xc4683e, 0xe09462, 0xb5583a].map(dip);
      for (let row = top; row < end; row++) canvas.set(x, row, strata[Math.floor(row / (1.8 * scale)) % 4]!);
      canvas.set(x, top, mix(grass, 0xffffff, 0.2));
      break;
    }
    case "rock":
    case "ice": {
      const [light1, dark] = kind === "ice" ? [dip(0xd2ecfa), dip(0x8cc3e4)] : [dip(0x8d8a80), dip(0x69675f)];
      for (let row = top; row < end; row++) {
        // Broken faces, one lit and one not.
        const face = Math.sin(column * 0.45 + row * 0.12 + at) + Math.sin(column * 0.17 - row * 0.31) * 0.8 + (column < 0 ? 0.7 : -0.7);
        canvas.set(x, row, face > 0.5 ? light1 : face > -0.4 ? mix(light1, dark, 0.5) : dark);
      }
      canvas.set(x, top, kind === "ice" ? 0xffffff : dip(0x9fc46a));
      break;
    }
    default: {
      const snow = canvas.height - 1 - Math.round((height * 0.72 + 2 * Math.sin(column * 0.6)) * scale);
      const stone = shade(soil, column > 0 ? 0.86 : 1.06);
      for (let row = top; row < end; row++) canvas.set(x, row, height > 17 && row < snow ? mix(0xffffff, light.tint, light.dip * 0.6 + (column > 0 ? 0.12 : 0)) : stone);
      canvas.set(x, top, height > 17 ? mix(0xffffff, light.tint, light.dip * 0.5) : grass);
    }
  }
}

function drawProps(view: View): void {
  const { canvas, flight, light, from, wide, time, x, y } = view;
  const { course } = flight;
  const dip = (color: Color) => mix(color, light.tint, light.dip * 0.85);
  for (let n = Math.floor(from / SLOT) - 4; n * SLOT < from + wide + 4; n++) {
    const metre = (n + chance(n, 81) * 0.7) * SLOT;
    const level = course.levelOf(metre);
    // Nothing grows inside a pyramid.
    if ((course.hollowAt(metre)?.part ?? 0) > 0.2 && level.rule === "tomb") continue;
    const isFree = (room: number) => !course.peaks.some((one) => Math.abs(one.x - metre) < one.half + room);
    if (within(n, SIGNS) === 9) {
      if (isFree(9)) drawSign(view, metre, level.signs[within(Math.floor(n / SIGNS), level.signs.length)]!);
      continue;
    }
    // Room for the sign beside them.
    if (chance(n, 82) < 0.3 || Math.abs(within(n, SIGNS) - 9) < 3 || !isFree(3)) continue;
    const name = level.props[Math.floor(chance(n, 83) * level.props.length)]!;
    const at = x(metre);
    if (at < -12 || at > canvas.width) continue;
    drawProp(canvas, name, at, y(course.ground(metre + widthOfProp(name) / 2)) + (level.water ? 1 : 0), light.night, dip, time);
  }
}

/** A board with something to read. */
function drawSign({ canvas, flight, light, x, y }: View, metre: number, text: string): void {
  const at = x(metre);
  const foot = y(flight.course.ground(metre));
  const row = Math.floor((foot - 5) / 2);
  const wide = text.length + 2;
  if (at + wide / 2 < 0 || at - wide / 2 > canvas.width) return;
  for (const side of [-1, 1]) canvas.column(at + Math.round(side * wide * 0.3), row * 2 + 2, foot, 0x6b4a36);
  const back = mix(0xf4e8cc, light.tint, light.dip * 0.5);
  canvas.text(at - Math.floor(wide / 2), row, ` ${text} `, { color: 0x3a2a22, back, bold: true });
}

/** What the air is full of, in front of all. */
export function drawWeather({ canvas, flight, from, across, time, light }: View): void {
  const { weather } = flight.place;
  // Under a roof nothing falls.
  const inside = flight.course.hollowAt(flight.x);
  if (inside && inside.is !== "canyon") return;
  const { width, height } = canvas;
  const px = from * across;
  const each = (count: number, pace: number, wind: number, falls: number, draw: (x: number, y: number, n: number) => void) => {
    for (let n = 0; n < count; n++) {
      const deep = 0.7 + 0.6 * chance(n, 91);
      draw(Math.floor(within(chance(n, 92) * width * 1.2 - (px * pace + time * wind) * deep, width * 1.2)), Math.floor(within(chance(n, 93) * height + time * falls * deep, height)), n);
    }
  };
  const area = (width * height) / 1000;
  switch (weather) {
    case "drizzle":
      return each(area * 5, 1, 14, 70, (x, y) => {
        canvas.set(x, y, 0xcfe0f0, 0.35);
        canvas.set(x, y + 1, 0xcfe0f0, 0.35);
      });
    case "snow":
      return each(area * 6, 0.8, 6, 9, (x, y, n) => canvas.set(x + Math.round(Math.sin(time * 1.5 + n) * 1.5), y, 0xffffff, 0.85));
    case "petals":
      return each(area * 2.6, 0.7, 7, 7, (x, y, n) => {
        canvas.set(x, y + Math.round(Math.sin(time * 2 + n) * 1.5), n % 3 === 0 ? 0xffffff : 0xffb4d2, 0.9);
      });
    case "leaves":
      return each(area * 0.9, 0.8, 9, 6, (x, y, n) => canvas.set(x, y + Math.round(Math.sin(time * 2.4 + n) * 2), [0xe8963a, 0xd8503f, 0xf0c23c][n % 3]!, 0.9));
    case "sand":
      return each(area * 2.4, 1.2, 30, 2, (x, y, n) => {
        if (y < height * 0.45) return;
        for (let dx = 0; dx < 2 + (n % 3); dx++) canvas.set(x + dx, y, 0xffe6b0, 0.3);
      });
    case "embers":
      return each(area * 2.6, 0.8, 8, -14, (x, y, n) => canvas.set(x + Math.round(Math.sin(time * 3 + n) * 1.5), y, n % 2 === 0 ? 0xffb03c : 0xff5a2a, 0.5 + 0.5 * Math.sin(time * 7 + n)));
    case "fireflies":
      if (light.night < 0.4) return;
      return each(area * 1.2, 0.9, 1, 1, (x, y, n) => {
        if (y > height * 0.5) canvas.set(x, y + Math.round(Math.sin(time * 2 + n * 2) * 2), 0xd8ff7a, Math.max(0, Math.sin(time * 2.6 + n * 1.7)) * light.night);
      });
    case "none":
  }
}
