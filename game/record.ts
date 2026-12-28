// What is kept from flight to flight, also when floon was closed.

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { fieldsOf, readJson, writeJson } from "../files";
import { LEVELS } from "./levels";
import type { Picture } from "./terminal";
import { UPGRADES, type UpgradeId } from "./upgrades";

/** How well a level went: 1 is arrived, 2 with its boss beaten, 3 without being hit. */
export type Medal = 1 | 2 | 3;

export interface Progress {
  /** The most points without an end. */
  best: number;
  /** The farthest there, in metres. */
  far: number;
  /** All stars ever collected. */
  stars: number;
  /** Flights with the keys explained. */
  taught: number;
  /** The name of the balloon chosen. */
  balloon: string;
  /** The level to fly next; one more than there are is the flight without an end. */
  level: number;
  /** By the number of the level. */
  levels: { [level: number]: { medal: Medal; best: number } };
  /** The levels whose boss was reached: it can be tried again from there. */
  bosses: number[];
  /** What the bosses left, and how often: it helps in the levels. */
  upgrades: { [id in UpgradeId]?: number };
  /** The squares it is drawn in, where the user has chosen. */
  picture?: Picture;
}

const FILE = "record.json";

export const ENDLESS = LEVELS.length;
/** The flight without an end, in the file. */
const BEYOND = "beyond";

export function nothingYet(): Progress {
  return { best: 0, far: 0, stars: 0, taught: 0, balloon: "Floon", level: 0, levels: {}, bosses: [], upgrades: {} };
}

/**
 * In the file, levels have their id: what was reached stays right when one is
 * added in between. What makes no sense there is left out.
 */
export function readProgress(folder: string): Progress {
  const file = join(folder, FILE);
  const read = readJson(file);
  // Kept for whoever wants to mend it: the next flight writes a new one.
  if (read === undefined && existsSync(file)) copyFileSync(file, `${file}.broken`);
  const said = fieldsOf(read);
  const progress = nothingYet();
  for (const field of ["best", "far", "stars", "taught"] as const) progress[field] = count(said[field]);
  if (typeof said.balloon === "string") progress.balloon = said.balloon;
  if (said.picture === "fine" || said.picture === "coarse") progress.picture = said.picture;
  for (const [id, level] of Object.entries(fieldsOf(said.levels))) {
    const { medal, best } = fieldsOf(level);
    const n = numberOf(id);
    if (n !== undefined && n < ENDLESS && (medal === 1 || medal === 2 || medal === 3)) progress.levels[n] = { medal, best: count(best) };
  }
  for (const { id, most } of UPGRADES) {
    const has = Math.min(most, count(fieldsOf(said.upgrades)[id]));
    if (has > 0) progress.upgrades[id] = has;
  }
  const bosses = Array.isArray(said.bosses) ? said.bosses.map(numberOf) : [];
  progress.bosses = [...new Set(bosses)].filter((n) => n !== undefined).filter((n) => n < ENDLESS && canFly(progress, n));
  const level = numberOf(said.level);
  if (level !== undefined && canFly(progress, level)) progress.level = level;
  return progress;
}

export function writeProgress(folder: string, progress: Progress): void {
  mkdirSync(folder, { recursive: true });
  const { level, levels, bosses, ...rest } = progress;
  writeJson(join(folder, FILE), {
    ...rest,
    level: idOf(level),
    levels: Object.fromEntries(Object.entries(levels).map(([n, one]) => [idOf(Number(n)), one])),
    bosses: bosses.map(idOf),
  });
}

function idOf(level: number): string {
  return LEVELS[level]?.id ?? BEYOND;
}

function numberOf(id: unknown): number | undefined {
  if (id === BEYOND) return ENDLESS;
  // The first files had numbers.
  const n = /^\d+$/.test(String(id)) ? Number(id) : LEVELS.findIndex((level) => level.id === id);
  return n < 0 || n > ENDLESS ? undefined : n;
}

/** A whole number of something, or none. */
function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

/** The first level not arrived at yet. */
export function reached({ levels }: Progress): number {
  const next = LEVELS.findIndex((_, n) => !levels[n]);
  return next < 0 ? ENDLESS : next;
}

/** Each opens as one arrives in the one before; without an end one can always fly. */
export function canFly(progress: Progress, level: number): boolean {
  return level === ENDLESS || (Number.isInteger(level) && level >= 0 && level <= reached(progress));
}

/** How many upgrades are still to choose: each level arrived at brings one. */
export function owed({ levels, upgrades }: Progress): number {
  const won = Object.keys(levels).length;
  const most = UPGRADES.reduce((sum, one) => sum + one.most, 0);
  return Math.min(won, most) - Object.values(upgrades).reduce((sum, has) => sum + has, 0);
}
