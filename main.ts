// The plugin: it opens the game in a tab, and tells it what the agents do.
// The game is in `game/`.

import { join } from "node:path";

import { floon, panesOf, type AgentKind, type PaneId, type Workspace } from "floon";

import { fieldsOf, readJson, writeJson } from "./files";
import { isPlaying } from "./playing";
import { writeStatus, type Agent } from "./status";

const NAMES: Record<AgentKind, string> = {
  claude_code: "Claude", codex: "Codex", open_code: "OpenCode", antigravity: "Antigravity",
};
const STATES = { working: "working", needs_input: "waiting", idle: "idle" } as const;

/** Kept in a file, as the plugin rests while nobody plays. */
interface Game {
  /** The terminal it runs in, and when it was opened. */
  pane?: PaneId;
  opened: number;
  /** Where the user came from. */
  from?: PaneId;
  left: number;
  back: number;
}
const FILE = join(floon.data, "game.json");
const game: Game = { left: 0, back: 0, opened: 0, ...(fieldsOf(readJson(FILE)) as Partial<Game>) };
/** So long the game may take to begin, in milliseconds. */
const BEGINS = 10_000;

function keep(): void {
  writeJson(FILE, game);
}

async function workspace(): Promise<Workspace> {
  return (await floon.now("workspace.changed")).workspace;
}

function isThere(pane: PaneId | undefined, { projects }: Workspace): pane is PaneId {
  return pane !== undefined && projects.some((project) => panesOf(project).some(({ id }) => id === pane));
}

/** Whether somebody plays: the game runs in its terminal, or is about to. */
function plays(now: Workspace): boolean {
  return isThere(game.pane, now) && (isPlaying(floon.data) || Date.now() - game.opened < BEGINS);
}

async function agents(): Promise<Agent[]> {
  const [{ activity }, { projects }] = [await floon.now("workspace.activity"), await workspace()];
  return projects.flatMap((project) =>
    panesOf(project).flatMap(({ id }) => {
      const agent = activity.panes[id]?.agent;
      if (!agent) return [];
      const asked = agent.question;
      return [{
        pane: id, name: NAMES[agent.kind], project: project.name, state: STATES[agent.state],
        question: asked?.text, about: asked?.detail ?? undefined,
      }];
    }),
  );
}

/** Tells the game how things are, if somebody plays. */
async function tell(): Promise<void> {
  if (!plays(await workspace())) return;
  const settings = await floon.settings();
  writeStatus(floon.data, {
    agents: await agents(), left: game.left, back: game.back, pauseWhenDone: settings["pause-when-done"] === true,
  });
}

floon.on("workspace.activity", tell);

// It rests when it says nothing for a while, and would hear of no agent.
setInterval(async () => {
  if (plays(await workspace())) await floon.marks([]);
}, 10_000);

/** What starts the game, with each word in quotes for any shell. */
function command(): string {
  const words = [process.execPath, "run", "--no-install", join(import.meta.dir, "game/main.ts"), floon.data];
  return `exec ${words.map((word) => `'${word.replaceAll("'", `'\\''`)}'`).join(" ")}`;
}

// One key for there and back: from the game it leads to the agent that waits,
// or else to where the user came from.
floon.command("play", async ({ project, pane }) => {
  const now = await workspace();
  const running = plays(now);
  if (running && pane && pane === game.pane) {
    const waiting = (await agents()).find((one) => one.state === "waiting");
    const to = waiting?.pane ?? game.from;
    // It goes on where there is nowhere to go.
    if (!isThere(to, now)) return "No agent needs you";
    game.left += 1;
    keep();
    await tell();
    return { show: { pane: to } };
  }
  game.from = pane ?? undefined;
  if (running && game.pane) {
    game.back += 1;
    keep();
    await tell();
    return { show: { pane: game.pane } };
  }
  const at = project ?? now.projects[0]?.id;
  if (!at) throw new Error("Open a project first");
  // With all the room: floon folds its sidebars while the game shows.
  const launch = { type: "run", command: command(), name: "High Floon", wide: true } as const;
  const opened = await floon.call("tab.create", { project: at, launch });
  game.pane = opened.pane ?? undefined;
  game.opened = Date.now();
  keep();
  await tell();
  return game.pane ? { show: { pane: game.pane } } : undefined;
});
