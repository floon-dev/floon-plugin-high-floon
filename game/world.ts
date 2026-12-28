// The world that passes: the sky, the land with what stands in it, and the
// weather. Colors change by the row, not with what moves: so little is sent.

import { mix, shade, type Canvas, type Color } from "./canvas";
import type { Peak } from "./course";
import { GULL, stamp, tone } from "./figures";
import { drawLandmark, sizeOf } from "./landmarks";
import { drawProp, widthOfProp } from "./props";
import type { Level } from "./levels";
import type { Light } from "./light";
import { drawTurned } from "./looks/flips";
import { drawBehind, drawCeiling } from "./looks/hollows";
import { clamp } from "./space";
import { chance, disc, within, type View } from "./view";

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
    drawPeaks(view);
    drawProps(view);
    drawTurned(view);
  }

  /** The sea, up to the horizon, with the sun in it. */
  private drawSea({ canvas, light, across, time }: View, top: number): void {
    const sea = mix(mix(light.low, light.middle, 0.55), light.tint, 0.25 + light.night * 0.4);
    for (let y = top; y < canvas.height; y++) {
      const down = Math.floor((y - top) / 4);
      canvas.row(y, down === 0 ? mix(sea, light.low, 0.55) : mix(sea, light.tint, Math.min(0.5, down * 0.08)));
    }
    const sun = Math.round(canvas.width * 0.78);
    for (let y = top; y < canvas.height; y += 2) for (let n = 0; n < 4; n++) {
      const wide = 3 + Math.floor(chance(n + y * 3, 24) * 9);
      const at = sun + Math.round((chance(n + y, 25) - 0.5) * (14 + (y - top) * 1.6) * across * 0.7 + Math.sin(time * 2 + n + y));
      for (let dx = 0; dx < wide; dx++) canvas.set(at + dx, y, light.sunny, 0.7);
    }
  }

  /** A wall with posts to tie up at, and rings. */
  private drawQuay({ canvas, light }: View, top: number, px: number): void {
    const wall = mix(0x8d86a0, light.tint, 0.3 + light.night * 0.3);
    for (let y = top; y < canvas.height; y++) {
      const down = Math.floor((y - top) / 4);
      canvas.row(y, down === 0 ? (y - top < 2 ? mix(wall, 0xfff0d0, 0.5) : mix(wall, 0xfff0d0, 0.22)) : shade(wall, down < 3 ? 0.82 : 0.7));
    }
    for (let x = 0; x < canvas.width; x++) {
      const spot = within(px + x, 26);
      if (spot < 2) canvas.column(x, top + 4, canvas.height - 1, shade(wall, spot === 0 ? 0.95 : 0.56));
      if (spot > 11 && spot < 16) canvas.column(x, top - 4, top - 1, spot === 12 ? mix(wall, 0xffffff, 0.4) : shade(wall, 0.6));
    }
  }

  /** Sand in low dunes, wet where the waves come up to it. */
  private drawBeach({ canvas, light, time }: View, top: number, px: number): void {
    const dim = (color: Color) => mix(color, light.tint, 0.2 + light.night * 0.4);
    const [bright, sand, wet, foam, shallow] = [0xffefc4, 0xf0d596, 0xcfa974, 0xffffff, 0x5fd0cc].map(dim) as [Color, Color, Color, Color, Color];
    for (let x = 0; x < canvas.width; x++) {
      const spot = px + x;
      const crest = top - Math.round(1.4 + Math.sin(spot / 31) * 1.6 + Math.sin(spot / 11 + 2) * 0.8);
      const reach = top + 9 + Math.round(Math.sin(spot / 23 + time * 0.7) * 1.6 + Math.sin(spot / 9 - time) * 0.7);
      canvas.column(x, crest, crest + 1, bright);
      canvas.column(x, crest + 2, reach - 4, sand);
      canvas.column(x, reach - 3, reach - 1, wet);
      canvas.column(x, reach, reach, foam);
      canvas.column(x, reach + 1, canvas.height - 1, shallow);
      if (chance(spot, 26) < 0.07) canvas.set(x, crest + 3 + Math.floor(chance(spot, 27) * 4), chance(spot, 28) < 0.3 ? 0xf58a7a : wet);
    }
  }

  private drawLayer(view: View, { pace, apart }: { pace: number; apart: number }, now: Level, dip: (color: Color) => Color): void {
    const { canvas, light, from, wide, scale, across, time } = view;
    const far = pace === FAR.pace;
    const color = dip(far ? now.land.far : now.land.hills);
    const px = Math.round(from * pace * across);
    const haze = (part: number) => Math.min(0.85, light.mist * (far ? 0.9 : 0.35) + part * 0.35);
    const flat = now.water !== undefined;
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
    if (flat) {
      // At the upper edge of a cell, so that the horizon is a clean line.
      const top = Math.ceil((canvas.height - 1 - Math.round(height(0) * scale)) / 4) * 4;
      if (far) this.drawSea(view, top);
      else if (now.water === "quay") this.drawQuay(view, top, px);
      else this.drawBeach(view, top, px);
      return;
    }
    const rows = Uint32Array.from({ length: canvas.height }, (_, y) => mix(color, light.low, haze(1 - (canvas.height - y) / canvas.height)));
    const edge = mix(rows[Math.floor(canvas.height * 0.8)]!, 0xffffff, (far ? 0.3 : 0.12) * (1 - 0.65 * light.night));
    for (let x = 0; x < canvas.width; x++) {
      const spot = px + x;
      const top = Math.max(0, canvas.height - 1 - Math.round(height(spot / across) * scale));
      canvas.fill(x, top, rows);
      canvas.set(x, top, edge);
      if (!far && light.night > 0.5 && chance(spot, 7) < 0.06) canvas.set(x, top + 2 + Math.floor(chance(spot, 8) * 4), 0xffd98a, light.night * 0.8);
    }
  }
}


function drawSky({ canvas, light, time, from, scale, across }: View, level: Level): void {
  const { width, height } = canvas;
  for (let y = 0; y < height; y++) {
    // In bands as high as a cell: each is one color, without a line in it.
    const down = Math.floor(y / 4) * 4 / height;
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
    drawSun(canvas, Math.round(width * 0.78), Math.round(height * light.sun), 6 * scale, light, 0.95 - mist);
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

/** The sun in clear rings, and lower down, cut by the haze. */
function drawSun(canvas: Canvas, x: number, y: number, size: number, light: Light, part: number): void {
  const bright = mix(light.sunny, 0xffffff, 0.45);
  for (const { x: from, y: dy, long, step } of ringsOf(size, canvas.shape)) {
    // Bands as at the end of a warm day.
    const low = (dy / size - 0.12) * 5;
    const isBand = step > 2 && light.sun > 0.5 && low > 0 && low % 1 < 0.14 + low * 0.09;
    canvas.span(x + from, y + dy, long, step === 3 && !isBand ? bright : light.sunny, part * (step === 1 ? 0.14 : step === 2 || isBand ? 0.3 : 1));
  }
}

const RINGS = new Map<string, Run[]>();

/** The rings of a sun of that size: outer 1, inner 2, and the sun itself 3 and 4. */
function ringsOf(size: number, shape: number): Run[] {
  const key = `${size} ${shape}`;
  const known = RINGS.get(key);
  if (known) return known;
  const far = Math.ceil(size * 1.75);
  const wide = Math.ceil(far * shape);
  const made = runsOf(-wide, -far, wide, far, (dx, dy) => {
    const at = Math.hypot(dx / shape, dy) / size;
    return at > 1.75 ? 0 : at >= 1.32 ? 1 : at > 1 ? 2 : clamp(at * 0.5 + dy / size, 0, 1) > 0.42 ? 4 : 3;
  });
  if (RINGS.size > 8) RINGS.clear();
  RINGS.set(key, made);
  return made;
}

/** Pixels of the same step beside each other. */
interface Run { x: number; y: number; long: number; step: number }

/** A form that stays as it is, as runs: 0 is no part of it. */
function runsOf(left: number, top: number, right: number, bottom: number, step: (x: number, y: number) => number): Run[] {
  const runs: Run[] = [];
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; ) {
      const now = step(x, y);
      const from = x;
      while (++x <= right && step(x, y) === now);
      if (now > 0) runs.push({ x: from, y, long: x - from, step: now });
    }
  }
  return runs;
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
  for (let one = 0; one < 5; one++) stamp(canvas, Math.round(x + Math.abs(one - 2) * 13), Math.round(y + (one - 2) * 6), GULL[Math.floor(time * 5 + one * 1.7) % 2]!, { "#": mix(color, 0xffffff, 0.4) });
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
    drawCloud(canvas, x, y, (7 + chance(n, 6) * 6) * across, 3.4 * scale, light, n);
  }
}

/** Round tops on a flat ground: lit above, its own color, and in shadow below. */
function drawCloud(canvas: Canvas, x: number, y: number, wide: number, tall: number, light: Light, n: number): void {
  const sky = canvas.get(clamp(x, 0, canvas.width - 1), y);
  const colors = [mix(sky, mix(light.cloud, 0xffffff, 0.35), 0.82), mix(sky, light.cloud, 0.56), mix(sky, light.cloud, 0.34)] as const;
  for (const run of cloudOf(n, wide, tall, canvas.shape)) canvas.span(x + run.x, y + run.y, run.long, colors[run.step - 1]!);
}

const CLOUDS = new Map<string, Run[]>();

/** The form of a cloud: it stays as it is while it passes, so it is made once. */
function cloudOf(n: number, wide: number, tall: number, shape: number): Run[] {
  const key = `${n} ${wide} ${tall} ${shape}`;
  const known = CLOUDS.get(key);
  if (known) return known;
  const rounds = Array.from({ length: 5 }, (_, i) => {
    const across = (i - 2) / 2.4;
    return { x: across * wide, size: tall * (1.12 - Math.abs(across) * 0.72) * (0.8 + 0.4 * chance(n * 7 + i, 44)) };
  });
  const left = Math.ceil(wide * 1.2);
  const made = runsOf(-left, -Math.ceil(tall * 1.5), left, 1, (dx, dy) => {
    let step = 0;
    for (const one of rounds) {
      const [ox, oy] = [(dx - one.x) / shape / one.size, dy / one.size];
      if (Math.hypot(ox * 0.82, oy) > 1) continue;
      const own = Math.hypot(ox * 0.82 + 0.26, oy + 0.32) < 0.62 && oy < -0.3 ? 1 : oy > -0.22 ? 3 : 2;
      step = step === 0 ? own : Math.min(step, own);
    }
    return step;
  });
  if (CLOUDS.size > 40) CLOUDS.clear();
  CLOUDS.set(key, made);
  return made;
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
    for (let line = -2; line <= 2; line++) {
      const height = here.y + (line / 2.2) * here.half + Math.sin(at / 11 + line * 2) * 0.5;
      const along = within(at - time * (46 + line * 5) + line * 31, 34);
      const part = along < 17 ? Math.sin((along / 17) * Math.PI) : 0;
      // A thin line that shows where the wind blows, and what it carries: in steps.
      canvas.set(x, y(height), color, (part > 0.75 ? 0.85 : part > 0.4 ? 0.6 : part > 0 ? 0.38 : 0.16) * Math.min(1, fade));
      if (part > 0.86) canvas.set(x, y(height) + 1, color, 0.6 * Math.min(1, fade));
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
    const [soil, grass] = [dip(level.land.ground), dip(level.land.grass)];
    // From the crest of a wave down.
    const water = [mix(grass, 0xffffff, 0.45), mix(soil, grass, 0.55), mix(soil, grass, 0.25), shade(soil, 1.1), shade(soil, 0.85)] as const;
    return { level, grass, soil, water, rows: Uint32Array.from({ length: height }, (_, row) => shade(soil, 1.12 - Math.max(0, row / height - 0.55) * 1.1)) };
  };
  let paint = make(course.levelOf(from));
  for (let x = 0; x < canvas.width; x++) {
    const spot = px + x;
    const metre = spot / across;
    const level = course.levelOf(metre);
    if (level !== paint.level) paint = make(level);
    const { rows, grass, soil, water } = paint;
    const tall = course.ground(metre);
    const top = Math.max(0, y(tall));
    const above = course.ceiling(metre);
    const inside = above < Infinity ? course.hollowAt(metre) : undefined;
    const own = inside && (inside.is === "tomb" || inside.is === "cave") ? inside.is : undefined;
    if (own) drawBehind(view, x, spot, Math.max(0, y(above)), top, own, inside!.part, dip);
    const peak = tall > 8.2 ? course.peaks.find((one) => Math.abs(metre - one.x) < one.half) : undefined;
    if (!peak) {
      canvas.fill(x, top, rows);
      if (level.water) {
        const crest = top + (Math.sin(spot / 7 + time * 1.6) > 0.3 ? 0 : 1);
        for (let row = crest; row < height; row++) canvas.set(x, row, water[row === crest ? 0 : row < crest + 3 ? 1 : row < crest + 6 ? 2 : row < crest + 11 ? 3 : 4]);
        for (let row = crest + 4; row < height; row += 3) if (chance(Math.floor((spot + row * 7) / 9) + Math.floor(time * 1.5 + row) * 3, 15) < 0.13) canvas.set(x, row, grass, 0.65);
        continue;
      }
      canvas.set(x, top, grass);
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

/** What is high, and in the way: each with a line around it. */
function drawPeaks(view: View): void {
  const { canvas, flight, across, from, wide, light, y } = view;
  const { course } = flight;
  const px = Math.round(from * across);
  const dip = (color: Color) => mix(color, light.tint, light.dip);
  for (const peak of course.peaks) {
    if (peak.x + peak.half < from || peak.x - peak.half > from + wide) continue;
    const { land } = course.levelOf(peak.x);
    const [soil, grass] = [dip(land.ground), dip(land.grass)];
    canvas.figure(() => {
      for (let x = Math.max(0, Math.ceil((peak.x - peak.half) * across) - px); x < canvas.width && (px + x) / across < peak.x + peak.half; x++) {
        const metre = (px + x) / across;
        const tall = course.ground(metre);
        if (tall > 8.2) paintPeak(view, peak, { x, top: Math.max(0, y(tall)), column: Math.round((metre - peak.x) * across), soil, grass }, dip);
      }
    });
  }
}

const WALLS = [0x8a90a8, 0xb08a78, 0x6f93a8, 0xa294b8] as const;

/** One column of something high. */
function paintPeak({ canvas, light, scale, time, across }: View, { kind, x: at, height, half }: Peak, { x, top, column, soil, grass }: { x: number; top: number; column: number; soil: Color; grass: Color }, dip: (color: Color) => Color): void {
  const end = canvas.height;
  const [left, right] = [column < -half * across + 2.5, column > half * across - 3];
  switch (kind) {
    case "tower": {
      const n = Math.round(at);
      const wall = dip(WALLS[n % WALLS.length]!);
      const [bright, dark, glass] = [tone(wall, 1.1), tone(wall, -1.5), tone(wall, -2.6)];
      const pane = within(column + 2, 7);
      for (let row = top; row < end; row++) {
        const down = row - top;
        const along = (down - 5) % 7;
        const window = down > 5 && pane < 4 && along >= 0 && along < 4 && !left && !right;
        const lit = window && light.night > 0.2 && chance(Math.floor((column + 2) / 7) * 7 + Math.floor((down - 5) / 7) * 3 + n, 16) < 0.55;
        canvas.set(x, row, down < 2 ? bright : down === 4 ? dark : lit ? (along === 0 ? 0xfff0c0 : 0xffd27a) : window ? (along + pane < 2 ? bright : glass) : left ? bright : right ? dark : wall);
      }
      // A light on the roof, for whoever flies here.
      if (column === 0 || column === 1) for (let up = 1; up <= 6; up++) canvas.set(x, top - up, up > 4 ? (Math.floor(time * 2 + n) % 2 === 0 ? 0xff4a3a : 0x7a2a2a) : dark);
      break;
    }
    case "pyramid": {
      // Block by block, and in shadow on its right side.
      const color = dip(0xe8c078);
      const shadow = column > 0;
      for (let row = top; row < end; row++) {
        const line = Math.floor((end - row) / 5);
        const joint = (end - row) % 5 === 0 || within(column + line * 4, 9) === 0;
        canvas.set(x, row, tone(color, (shadow ? -1.8 : 0) + (row < top + 2 ? 1.2 : joint ? -0.8 : 0)));
      }
      break;
    }
    case "mesa": {
      const strata = [0xd47a4c, 0xc4683e, 0xe09462, 0xb5583a].map(dip);
      for (let row = top; row < end; row++) {
        const layer = Math.floor((row + Math.sin(column / 8) * 2.2) / (1.8 * scale));
        const crack = chance(Math.floor(column / 2) * 3 + layer * 7, 17) < 0.09;
        canvas.set(x, row, row < top + 2 ? mix(grass, 0xffffff, 0.25) : tone(strata[((layer % 4) + 4) % 4]!, crack ? -1.7 : left ? 0.9 : column > half * across * 0.45 ? -1.2 : 0));
      }
      break;
    }
    case "rock":
    case "ice": {
      const [bright, dark] = kind === "ice" ? [dip(0xdcf2fd), dip(0x86bde2)] : [dip(0x9b988e), dip(0x66645d)];
      const between = mix(bright, dark, 0.5);
      for (let row = top; row < end; row++) {
        // Broken faces with sharp edges: one lit, one not.
        const lean = (row - top) * 0.32;
        const [a, b] = [within(column + lean + at, 19), within(column - lean * 1.4 + at * 3, 27)];
        const face = (a < 9 ? 1 : 0) + (b < 12 ? 1 : 0) + (column < 0 ? 0.5 : -0.5);
        canvas.set(x, row, row < top + (kind === "ice" ? 3 : 2) ? (kind === "ice" ? 0xffffff : dip(0x9fc46a)) : face > 1.4 ? bright : face > 0.4 ? between : dark);
      }
      break;
    }
    default: {
      const snow = canvas.height - 1 - Math.round((height * 0.72 + 2 * Math.sin(column * 0.3)) * scale);
      const stone = tone(soil, column > 0 ? -1 : 0.7);
      const white = mix(0xffffff, light.tint, light.dip * 0.5 + (column > 0 ? 0.16 : 0));
      for (let row = top; row < end; row++) canvas.set(x, row, height > 17 && row < snow ? white : row < top + 2 ? grass : stone);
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
    if (at < -26 || at > canvas.width) continue;
    drawProp(canvas, name, at, y(course.ground(metre + widthOfProp(name) / 2 / view.across)) + (level.water ? 1 : 0), light.night, dip, time, n);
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
