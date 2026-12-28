// Who flies in which level: how fast it comes, and how it moves up and down.
// Only data: a new one is one more entry, and its figure is in flyers.ts.

import type { Color } from "./canvas";

/** How a bird moves up and down, never farther than it swings. */
type Way = "waves" | "dives" | "flutters";
export interface Bird {
  speed: number;
  way: Way;
  /** How often its wings beat: pictures a second. */
  beats: number;
}
export type BirdKind = "goose" | "gull" | "swallow" | "vulture" | "pelican" | "eagle" | "pigeon" | "raven" | "papercrane" | "parrot" | "puffin" | "bat";

export const BIRDS: { readonly [kind in BirdKind]: Bird } = {
  goose: { speed: 9, way: "waves", beats: 7 },
  gull: { speed: 9.5, way: "waves", beats: 4 },
  swallow: { speed: 11, way: "flutters", beats: 11 },
  vulture: { speed: 9, way: "waves", beats: 3 },
  pelican: { speed: 10, way: "dives", beats: 5 },
  eagle: { speed: 11.5, way: "dives", beats: 4 },
  pigeon: { speed: 11, way: "flutters", beats: 12 },
  raven: { speed: 11.5, way: "waves", beats: 6 },
  papercrane: { speed: 12, way: "waves", beats: 3 },
  parrot: { speed: 12, way: "flutters", beats: 10 },
  puffin: { speed: 12.5, way: "dives", beats: 14 },
  bat: { speed: 13, way: "flutters", beats: 13 },
};

/** How far from its height a bird is at `time`: from -1 to 1. */
export function swings(way: Way, time: number, phase: number): number {
  switch (way) {
    case "waves": return Math.sin(time * 2.4 + phase);
    // It waits above or below, then changes quickly.
    case "dives": return Math.tanh(Math.sin(time * 2 + phase) * 3);
    case "flutters": return 0.72 * Math.sin(time * 2.9 + phase) + 0.28 * Math.sin(time * 8.3 + phase * 2);
  }
}

export interface Bug {
  speed: number;
  /** How well it follows up and down, compared with a beetle. */
  turns: number;
  /** What it bursts into. */
  color: Color;
}
export type BugKind = "ladybug" | "beetle" | "moth" | "scarab" | "mosquito" | "wasp" | "roach" | "dragonfly" | "glitch" | "mite" | "firebug";

export const BUGS: { readonly [kind in BugKind]: Bug } = {
  ladybug: { speed: 14.5, turns: 0.9, color: 0xf04a3c },
  beetle: { speed: 16, turns: 1, color: 0x7fdc42 },
  // Slow, and hard to shake off.
  moth: { speed: 14.5, turns: 1.3, color: 0x8a7458 },
  scarab: { speed: 16.5, turns: 1, color: 0x2fa8a0 },
  mosquito: { speed: 17, turns: 1.15, color: 0x55607a },
  // Fast, and it cannot turn as well.
  wasp: { speed: 20, turns: 0.85, color: 0xffc92e },
  roach: { speed: 18, turns: 1.05, color: 0xb0633a },
  dragonfly: { speed: 20, turns: 1, color: 0x3fd0c0 },
  glitch: { speed: 18.5, turns: 1.15, color: 0xff4ad0 },
  mite: { speed: 19, turns: 1.1, color: 0x7fc4ff },
  firebug: { speed: 20.5, turns: 1.1, color: 0xff8a2e },
};

export interface Plane {
  speed: number;
  /** A propeller at its nose, or fire behind it. */
  has?: "propeller" | "fire";
}
export type PlaneKind = "biplane" | "plane" | "seaplane" | "helicopter" | "drone" | "ufo" | "sleigh" | "rocket";

export const PLANES: { readonly [kind in PlaneKind]: Plane } = {
  biplane: { speed: 22, has: "propeller" },
  plane: { speed: 26, has: "propeller" },
  seaplane: { speed: 24, has: "propeller" },
  helicopter: { speed: 23 },
  drone: { speed: 26 },
  ufo: { speed: 28 },
  sleigh: { speed: 28 },
  rocket: { speed: 31, has: "fire" },
};
