// The airships at the end of each level: how they move and what they fire.

import type { Hazard } from "./course";
import type { Difficulty } from "./difficulty";
import type { Flight } from "./flight";
import { type Attack, type Level, roundOf } from "./levels";
import { between, type Random } from "./random";
import { ruleOf } from "./rules";
import { clamp, SKY } from "./space";
import { STEP } from "./time";

export interface Boss {
  /** What it is, and how it looks. */
  is: Level["boss"];
  x: number;
  y: number;
  hp: number;
  most: number;
  /** How large it is: 1, or more for one that grows. */
  size: number;
  /** Seconds since it came, and when it leaves by itself. */
  age: number;
  until: number;
  /** Seconds since it was beaten, or since it gave up. */
  beaten?: number;
  leaves?: boolean;
  /** It was beaten once, and came back. */
  returned?: boolean;
  /** Seconds until it fires, and how often it did. */
  loads: number;
  fired: number;
  /** How it fires next. */
  attack: Attack;
  /** Where the last wall was open. */
  gap: number;
  /** Lit up for a moment, as something hit it. */
  struck: number;
}

/** Half its length and half its height. */
export const BOSS = { x: 17, y: 6.5 };
/** How far ahead of the balloon it stays. */
const AHEAD = 58;
/** It leaves by itself after this long: nobody has to be stuck with one. */
export const STAYS = 36;
/** One that came back stays at least this long. */
const AGAIN = 20;
/** How fast its shots come nearer. */
const SHOT = 35;
/** How long it glows before it fires. */
export const LOADS = 0.55;
const FALLS = 42;

export function bossOf({ boss }: Level, region: number, x: number, { boss: strong }: Difficulty): Boss {
  // Where the levels come again and again, it is stronger each time.
  const most = Math.round(boss.hp * strong) + 10 * roundOf(region);
  return {
    is: boss, x: x + 150, y: 40, hp: most, most, size: 1, age: 0, until: STAYS, loads: 2.8, fired: 0,
    attack: boss.attacks[0]!, gap: 38, struck: 0,
  };
}

/** How long it waits between its shots: less than 1 for faster. */
export function waitsOf({ is }: Boss, { course }: Flight): number {
  return is.waits * course.difficulty.waits;
}

/** Whether it can be seen: one of them comes and goes. */
export function seen(boss: Boss): number {
  if (boss.is.trick !== "fades" || boss.beaten !== undefined || boss.struck > 0) return 1;
  return clamp(1.4 + Math.sin(boss.age * 1.5) * 1.5, 0.08, 1);
}

/** Moves it by one step; says what it fired. */
export function moveBoss(boss: Boss, flight: Flight, region: number, random: Random): Hazard[] {
  boss.age += STEP;
  boss.struck = Math.max(0, boss.struck - STEP);
  if (boss.beaten !== undefined) {
    boss.beaten += STEP;
    if (boss.is.trick === "returns" && !boss.returned && !boss.leaves) {
      boss.x += flight.speed * STEP;
      boss.y -= 10 * STEP;
      // Not dead yet: with half its strength it is back.
      if (boss.beaten > 1.2) {
        boss.returned = true;
        boss.until = Math.max(boss.until, boss.age + AGAIN);
        boss.beaten = undefined;
        boss.hp = Math.ceil(boss.most / 2);
        boss.loads = 1.2;
      }
      return [];
    }
    boss.x += (flight.speed + (boss.leaves ? 60 : -6)) * STEP;
    boss.y -= boss.leaves ? -14 * STEP : boss.beaten * 16 * STEP;
    return [];
  }
  if (boss.age > boss.until) {
    boss.beaten = 0;
    boss.leaves = true;
    return [];
  }
  if (boss.is.trick === "grows") boss.size = 1 + Math.min(0.45, boss.age * 0.022);
  const far = boss.x - flight.x;
  boss.x += (flight.speed + clamp((AHEAD - far) * 1.6, -60, 60)) * STEP;
  const swing = boss.attack === "wall" ? 7 : 13;
  boss.y += clamp(38 + Math.sin(boss.age * (0.75 + region * 0.02)) * swing - boss.y, -26 * STEP, 26 * STEP);
  boss.loads -= STEP;
  if (boss.loads > 0) return [];
  // The weaker it is, the angrier.
  const angry = (1 - 0.3 * (1 - boss.hp / boss.most)) * waitsOf(boss, flight) * 0.75 ** roundOf(region);
  const from = { x: boss.x - BOSS.x * boss.size, y: boss.y - 1 };
  const nears = SHOT + Math.min(12, region * 1.1);
  const back = flight.speed - nears;
  const seconds = Math.max(0.4, (from.x - flight.x) / nears);
  const shot = (y: number, up: number): Hazard & { kind: "shot" } => ({ kind: "shot", x: from.x, y, speed: { x: back, y: up } });
  const aim = (flight.y - 2 - from.y) / seconds;
  const { attack } = boss;
  boss.fired += 1;
  boss.attack = boss.is.attacks[boss.fired % boss.is.attacks.length]!;
  switch (attack) {
    case "own":
      return ruleOf(flight.place)?.strike?.(boss, flight, random) ?? [];
    case "aimed":
      boss.loads = between(random, 0.9, 1.35) * angry;
      // Later there is one more, for whoever only sinks or only rises.
      return region < 8 ? [shot(from.y, aim)] : [shot(from.y, aim), shot(from.y, aim + (boss.fired % 2 === 0 ? 14 : -14))];
    case "fan":
      boss.loads = between(random, 1.5, 2) * angry;
      return [-19, 0, 19].map((up) => shot(from.y, aim + up));
    case "rain":
      // Thrown up high, they come down around the balloon.
      boss.loads = between(random, 2.2, 2.7) * angry;
      return [-17, 0, 17].map((off, n) => {
        const lasts = seconds * (1.1 + n * 0.16);
        const up = (clamp(flight.y - 2 + off, 12, SKY - 6) - from.y) / lasts + (FALLS * lasts) / 2;
        return { ...shot(from.y, up), speed: { x: flight.speed - (from.x - flight.x) / lasts, y: up }, falls: FALLS };
      });
    case "bugs":
      boss.loads = between(random, 1.4, 1.9) * angry;
      return [-1, 1].map((side) => ({ ...shot(from.y + side * 3, side * 9), homes: true }));
    case "wall": {
      boss.loads = between(random, 2.1, 2.6) * angry;
      boss.gap = clamp(boss.gap + between(random, -15, 15), 24, 48);
      const wall: Hazard[] = [];
      // They spread out on their way, so that the gap is seen in time.
      for (let y = 8; y < SKY - 1; y += 6.5) {
        if (Math.abs(y - (boss.gap - 2)) <= 12) continue;
        wall.push({ ...shot(from.y, (y - from.y) / (seconds * 0.6)), until: y });
      }
      return wall;
    }
  }
}
