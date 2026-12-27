// Whether the game runs: it says so while it does. Its terminal alone tells
// nothing: after a restart of floon that is there again, with a shell in it.

import { rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FILE = "playing";
/** How often it says so, in milliseconds, and when it is over without a word. */
export const SAYS = 2000;
const OVER = 7000;

export function sayPlaying(folder: string): void {
  writeFileSync(join(folder, FILE), "");
}

export function sayOver(folder: string): void {
  rmSync(join(folder, FILE), { force: true });
}

export function isPlaying(folder: string, now = Date.now()): boolean {
  const said = statSync(join(folder, FILE), { throwIfNoEntry: false })?.mtimeMs;
  return said !== undefined && now - said < OVER;
}
