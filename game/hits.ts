// What touches what: only shapes and how they are at a time, nothing that
// happens to them.

import { BOSS, type Boss } from "./boss";
import { SIZE, type Hazard } from "./course";
import { BIRDS, swings } from "./creatures";
import { DOWN, UP } from "./space";

/** How long a storm gathers before it strikes, and how long it strikes. */
export const STORM = { every: 2.1, warns: 0.8, strikes: 0.28 };

/** Half as thick as these are. */
export const THICK = { wall: 2.6, void: 4 };
/** How long before the balloon is there a stone comes down, and how long before that it warns. */
export const BLOCK = { warns: 2, falls: 1.1 };

/** How a storm is at `time`: it gathers, then strikes. */
export function stormAt(phase: number, time: number): "calm" | "gathers" | "strikes" {
  const at = (time + phase) % STORM.every;
  if (at < STORM.strikes) return "strikes";
  return at > STORM.every - STORM.warns ? "gathers" : "calm";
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

/** Whether a sandbag meets it. */
export function isMetBy(one: Hazard, bag: { x: number; y: number }, time: number): boolean {
  if (one.kind === "bar") return !one.rests && Math.abs(one.x - bag.x) < one.half + 1 && Math.abs(one.y - bag.y) < one.tall / 2 + 1;
  if (one.kind === "wall" || one.kind === "void") return Math.abs(one.x - bag.x) < THICK[one.kind];
  if (one.kind === "block") return Math.abs(one.x - bag.x) < one.half && Math.abs(one.y - bag.y) < one.tall / 2;
  return Math.hypot(one.x - bag.x, heightOf(one, time) - bag.y) < 4.5;
}

/** How far it reaches to either side, where that is far. */
export function sideOf(one: Hazard): number {
  return one.kind === "bar" ? one.half : 0;
}

/** Whether a flare meets it: a little sooner than it looks, for the player. */
export function isHitBy(one: Hazard, flare: { x: number; y: number }, time: number): boolean {
  if (one.kind === "storm" || one.kind === "rain") return false;
  if (one.kind === "wall" || one.kind === "void" || one.kind === "block" || one.kind === "bar") return isMetBy(one, flare, time);
  const size = one.kind === "turbine" ? 3 : one.kind === "plane" ? 3.4 : one.kind === "shot" ? 2.6 : 3.6;
  return Math.hypot((one.x - flare.x) * 0.8, heightOf(one, time) - flare.y) < size;
}

/** What is left between it and the balloon; none or less, and they touch. */
export function distance(one: Hazard, { x, y, turned = false }: { x: number; y: number; turned?: boolean }, time: number, speed: number): number {
  // The envelope and the basket, both a little smaller than they look.
  const down = turned ? -1 : 1;
  const envelope = { x, y: y - 0.6 * down, size: UP - 0.7 };
  const basket = { x, y: y - (DOWN - 1.6) * down, size: 1.1 };
  const parts = [envelope, basket];
  switch (one.kind) {
    case "goose":
    case "bug":
    case "shot": {
      const at = heightOf(one, time);
      return Math.min(...parts.map((part) => Math.hypot(one.x - part.x, at - part.y) - part.size - SIZE[one.kind] + 0.4));
    }
    case "wall":
    case "void":
      return Math.abs(one.x - x) - THICK[one.kind] - 2;
    case "bar":
      if (one.rests || one.is === "await") return 99;
      // Falls through: both have straight sides.
    case "block":
      return Math.min(...parts.map((part) => Math.hypot(Math.max(0, Math.abs(one.x - part.x) - one.half), Math.max(0, Math.abs(one.y - part.y) - one.tall / 2)) - part.size + 0.3));
    case "icicle":
      return Math.min(...parts.map((part) => Math.hypot(one.x - part.x, Math.max(0, Math.abs(one.y - part.y) - 2.4)) - part.size - 0.6));
    case "snowman":
      return Math.min(...parts.map((part) => Math.hypot(one.x - part.x, one.y - part.y) - part.size - 1.8));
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
