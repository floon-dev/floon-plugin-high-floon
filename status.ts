// What the plugin tells the game, in a file in the plugin's folder: the game
// runs in a tab of its own, and hears nothing from floon itself.

import { statSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { readJson, writeJson } from "./files";

export interface Agent {
  /** The terminal it is in. */
  pane: string;
  name: string;
  /** The project it works in. */
  project: string;
  state: "working" | "waiting" | "idle";
  /** What it asks, and what about: a command, a file. */
  question?: string;
  about?: string;
}
export interface Status {
  agents: Agent[];
  /** Counts how often the user left the game for elsewhere, and came back to it. */
  left: number;
  back: number;
  /** Also pause when an agent is done. */
  pauseWhenDone: boolean;
}

const FILE = "agents.json";

/** Agents say often that they work: what is told already is not told again. */
export function writeStatus(folder: string, status: Status): void {
  if (isDeepStrictEqual(readStatus(folder), JSON.parse(JSON.stringify(status)))) return;
  writeJson(join(folder, FILE), status);
}

/** What it says now, or nothing where there is none. */
export function readStatus(folder: string): Status | undefined {
  return readJson(join(folder, FILE)) as Status | undefined;
}

/** When it was last told; nothing where it never was. */
export function toldAt(folder: string): number | undefined {
  return statSync(join(folder, FILE), { throwIfNoEntry: false })?.mtimeMs;
}
