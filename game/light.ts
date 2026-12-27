// The light: each level passes through some of these moods.

import { mix, type Color } from "./canvas";

export type Mood =
  | "morning" | "noon" | "evening" | "dusk" | "night" | "north"
  | "fog" | "haze" | "storm" | "canyon" | "sakura" | "tropic" | "ice" | "fire";

export interface Light {
  /** The sky, from above to below. */
  high: Color;
  middle: Color;
  low: Color;
  cloud: Color;
  /** The wind that shows. */
  wind: Color;
  /** What the land is dipped in, and how much. */
  tint: Color;
  dip: number;
  /** How dark it is: with stars, and lights in the windows. */
  night: number;
  /** Northern lights. */
  aurora: number;
  /** How low the sun stands, from the top at 0; below 1 it has set. */
  sun: number;
  sunny: Color;
  /** How much the land fades into the sky. */
  mist: number;
}

const DAY = { cloud: 0xffffff, wind: 0xffffff, tint: 0xffffff, dip: 0, night: 0, aurora: 0, sun: 0.24, sunny: 0xfff4c8, mist: 0.3 };
const MOODS: { readonly [mood in Mood]: Light } = {
  morning: { ...DAY, high: 0x4f9fe0, middle: 0x8fcdf0, low: 0xffe2c0, sun: 0.4 },
  noon: { ...DAY, high: 0x2f7fd6, middle: 0x63b1ee, low: 0xc4e9f7, sun: 0.17 },
  evening: { ...DAY, high: 0x4a3f8f, middle: 0xd9688a, low: 0xffc26b, cloud: 0xffd9c4, wind: 0xfff0dc, tint: 0x4a2a55, dip: 0.42, night: 0.15, sun: 0.64, sunny: 0xffd08a },
  dusk: { ...DAY, high: 0x171b4a, middle: 0x3d3b80, low: 0x9c5f90, cloud: 0x7d7bb0, wind: 0xcfd6ff, tint: 0x16183a, dip: 0.66, night: 0.7, sun: 1.1, sunny: 0xff9a6a },
  night: { ...DAY, high: 0x080d26, middle: 0x111c44, low: 0x25386b, cloud: 0x4a5a8c, wind: 0xbfd2ff, tint: 0x0a1026, dip: 0.76, night: 1, sun: 1.3 },
  north: { ...DAY, high: 0x060a20, middle: 0x0d2440, low: 0x1e4f63, cloud: 0x44688a, wind: 0xc8ffe8, tint: 0x0a2034, dip: 0.66, night: 1, aurora: 1, sun: 1.3 },
  fog: { ...DAY, high: 0x9db4c6, middle: 0xc3d0d8, low: 0xe9e6dc, tint: 0xc9d3d8, dip: 0.3, sun: 0.3, sunny: 0xfff8e0, mist: 0.75 },
  haze: { ...DAY, high: 0x4b9fd2, middle: 0xb9d3bf, low: 0xffe3a6, cloud: 0xfff3d8, sun: 0.2, sunny: 0xffffff, mist: 0.4 },
  storm: { ...DAY, high: 0x4b5a70, middle: 0x74869a, low: 0xb3bfc4, cloud: 0xa8b3c0, tint: 0x38485a, dip: 0.35, night: 0.2, sun: 0.35, sunny: 0xcfd6d8, mist: 0.5 },
  canyon: { ...DAY, high: 0x3f3a8f, middle: 0xe2725b, low: 0xffd08a, cloud: 0xffc9a8, wind: 0xfff0dc, tint: 0x5a2030, dip: 0.28, night: 0.1, sun: 0.7, sunny: 0xffe08a },
  sakura: { ...DAY, high: 0x6a8fe0, middle: 0xf0b6d2, low: 0xffe6d2, cloud: 0xfff0f6, sun: 0.33, sunny: 0xfff0e0 },
  tropic: { ...DAY, high: 0x0f7fd6, middle: 0x4cc4ec, low: 0xd2fbf0, sun: 0.15 },
  ice: { ...DAY, high: 0x6fb0e6, middle: 0xb4def4, low: 0xf4fbff, sun: 0.5, sunny: 0xffffff },
  fire: { ...DAY, high: 0x170a1e, middle: 0x5a1430, low: 0xff6a2e, cloud: 0x5c2a3a, wind: 0xffd2b0, tint: 0x240c1a, dip: 0.5, night: 0.85, sun: 1.3 },
};
const COLORS = ["high", "middle", "low", "cloud", "wind", "tint", "sunny"] as const;
const NUMBERS = ["dip", "night", "aurora", "sun", "mist"] as const;

/** Between two lights; in steps too small to see, so that less is sent. */
export function between(a: Light, b: Light, exact: number): Light {
  const part = Math.round(exact * 48) / 48;
  if (a === b || part <= 0) return a;
  if (part >= 1) return b;
  const light = { ...a };
  for (const name of COLORS) light[name] = mix(a[name], b[name], part);
  for (const name of NUMBERS) light[name] = a[name] + (b[name] - a[name]) * part;
  return light;
}

/** The light after `part` of a level, from 0 to 1. */
export function lightAt(moods: readonly Mood[], part: number): Light {
  const at = Math.min(1, Math.max(0, part)) * (moods.length - 1);
  const first = Math.min(moods.length - 1, Math.floor(at));
  const next = Math.min(moods.length - 1, first + 1);
  // Each lasts a while before the next begins.
  const turns = Math.min(1, Math.max(0, (at - first - 0.25) / 0.6));
  return between(MOODS[moods[first]!], MOODS[moods[next]!], turns);
}
