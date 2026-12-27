// What touches what: only shapes and how they are at a time, nothing that
// happens to them.

import { BOSS, type Boss } from "./boss";
import { DOWN, SIZE, UP, type Hazard } from "./course";
import { BIRDS, swings } from "./creatures";

/** How long a storm gathers before it strikes, and how long it strikes. */
export const STORM = { every: 2.1, warns: 0.8, strikes: 0.28 };
/** How long before the balloon is there a bolt shows, and strikes. */
export const BOLT = { warns: 1.5, strikes: 0.5 };

/** How a storm is at `time`: it gathers, then strikes. */
export function stormAt(phase: number, time: number): "calm" | "gathers" | "strikes" {
  const at = (time + phase) % STORM.every;
  if (at < STORM.strikes) return "strikes";
  return at > STORM.every - STORM.warns ? "gathers" : "calm";
}

/** How a bolt is, by how soon the balloon is there. */
export function boltAt(one: Hazard, { x, speed }: { x: number; speed: number }): "calm" | "gathers" | "strikes" {
  const soon = (one.x - x) / speed;
  if (soon < BOLT.strikes) return soon > -0.25 ? "strikes" : "calm";
  return soon < BOLT.warns ? "gathers" : "calm";
}

/** The height of a bird, which swings up and down. */
export function heightOf(one: Hazard, time: number): number {
  return one.kind === "goose" && !one.thrown ? one.y + swings(BIRDS[one.is].way, time, one.phase) * one.swing : one.y;
}

export function isUnder(one: Hazard, { x, y }: { x: number; y: number }): boolean {
  return !one.thrown && Math.abs(one.x - x) < SIZE.rain.x - 1 && y < one.y;
}

export function isIn(boss: Boss, { x, y }: { x: number; y: number }): boolean {
  return Math.hypot((x - boss.x) / BOSS.x / boss.size, (y - boss.y) / BOSS.y / boss.size) < 1;
}

/** Whether a flare meets it: a little sooner than it looks, for the player. */
export function isHitBy(one: Hazard, flare: { x: number; y: number }, time: number): boolean {
  if (one.kind === "storm" || one.kind === "rain" || one.kind === "bolt") return false;
  const size = one.kind === "turbine" ? 3 : one.kind === "plane" ? 3.4 : one.kind === "shot" ? 2.6 : 3.6;
  return Math.hypot((one.x - flare.x) * 0.8, heightOf(one, time) - flare.y) < size;
}

/** What is left between it and the balloon; none or less, and they touch. */
export function distance(one: Hazard, { x, y }: { x: number; y: number }, time: number, speed: number): number {
  // The envelope and the basket, both a little smaller than they look.
  const envelope = { x, y: y - 0.6, size: UP - 0.7 };
  const basket = { x, y: y - DOWN + 1.6, size: 1.1 };
  const parts = [envelope, basket];
  switch (one.kind) {
    case "goose":
    case "bug":
    case "shot": {
      const at = heightOf(one, time);
      return Math.min(...parts.map((part) => Math.hypot(one.x - part.x, at - part.y) - part.size - SIZE[one.kind] + 0.4));
    }
    case "turbine": {
      const blades = parts.map((part) => Math.hypot(one.x - part.x, one.y - part.y) - part.size - SIZE.blades + 1);
      const pole = y - DOWN < one.y ? Math.abs(one.x - x) - 2 : 99;
      return Math.min(...blades, pole);
    }
    case "plane": {
      // Its banner is behind it, thin and long.
      const length = 9 + one.text.length;
      const beside = Math.max(0, one.x - x, x - (one.x + length));
      return Math.min(...parts.map((part) => Math.hypot(beside, one.y - part.y) - part.size - 1.3));
    }
    case "bolt": {
      if (boltAt(one, { x, speed }) !== "strikes") return 99;
      const beside = Math.max(0, Math.abs(one.x - x) - 1.5);
      const apart = Math.max(one.from - (y + UP - 0.7), y - DOWN + 0.7 - one.to, 0);
      return Math.hypot(beside, apart) - 0.1;
    }
    case "storm":
    case "rain": {
      const size = SIZE[one.kind];
      const cloud = parts.map((part) => {
        const across = (part.x - one.x) / (size.x + part.size - 0.8);
        const up = (part.y - one.y) / (size.y + part.size - 0.8);
        return (Math.hypot(across, up) - 1) * size.y;
      });
      const struck = one.kind === "storm" && stormAt(one.phase, time) === "strikes" && y < one.y;
      return Math.min(...cloud, struck ? Math.abs(one.x - x) - 3.6 : 99);
    }
  }
}
