// What is kept from flight to flight, also when floon was closed.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { LEVELS } from "./levels";
import { UPGRADES, type UpgradeId } from "./upgrades";

/** How well a level went: 1 is arrived, 2 with its boss beaten, 3 without being hit. */
export type Medal = 1 | 2 | 3;

export interface Record {
  /** The most points without an end. */
  best: number;
  /** The farthest there, in metres. */
  far: number;
  /** All stars ever collected. */
  stars: number;
  flights: number;
  /** Flights with the keys explained. */
  taught: number;
  /** The name of the balloon chosen. */
  balloon: string;
  /** The level to fly next; one more than there are is the flight without an end. */
  level: number;
  /** The level whose boss was reached: it can be tried again from there. */
  boss?: number;
  /** By the number of the level. */
  levels: { [level: number]: { medal: Medal; best: number } };
  /** What the bosses left, and how often: it helps in the levels. */
  upgrades: { [id in UpgradeId]?: number };
}

const FILE = "record.json";
const NONE: Record = { best: 0, far: 0, stars: 0, flights: 0, taught: 0, balloon: "Floon", level: 0, levels: {}, upgrades: {} };

export const ENDLESS = LEVELS.length;

export function readRecord(folder: string): Record {
  try {
    const read = JSON.parse(readFileSync(join(folder, FILE), "utf8")) as Partial<Record>;
    const record = { ...NONE, levels: {}, upgrades: {}, ...read };
    if (!canFly(record, record.level)) record.level = 0;
    return record;
  } catch {
    return { ...NONE, levels: {}, upgrades: {} };
  }
}

export function writeRecord(folder: string, record: Record): void {
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, `${FILE}.new`), JSON.stringify(record));
  renameSync(join(folder, `${FILE}.new`), join(folder, FILE));
}

/** The first level not arrived at yet. */
export function reached({ levels }: Record): number {
  const next = LEVELS.findIndex((_, n) => !levels[n]);
  return next < 0 ? ENDLESS : next;
}

/** Each opens as one arrives in the one before; without an end one can always fly. */
export function canFly(record: Record, level: number): boolean {
  return level === ENDLESS || (Number.isInteger(level) && level >= 0 && level <= reached(record));
}

/** How many upgrades are still to choose: each level arrived at brings one. */
export function owed({ levels, upgrades }: Record): number {
  const won = Object.keys(levels).length;
  const most = UPGRADES.reduce((sum, one) => sum + one.most, 0);
  return Math.min(won, most) - Object.values(upgrades).reduce((sum, count) => sum + count, 0);
}
