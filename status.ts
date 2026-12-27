// What the plugin tells the game, in a file in the plugin's folder: the game
// runs in a tab of its own, and hears nothing from floon itself.

import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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

export function writeStatus(folder: string, status: Status): void {
  // In one go, so that the game never reads half of it.
  const file = join(folder, FILE);
  writeFileSync(`${file}.new`, JSON.stringify(status));
  renameSync(`${file}.new`, file);
}

/** What it says now, or nothing where there is none. */
export function readStatus(folder: string): Status | undefined {
  try {
    return JSON.parse(readFileSync(join(folder, FILE), "utf8")) as Status;
  } catch {
    return undefined;
  }
}
