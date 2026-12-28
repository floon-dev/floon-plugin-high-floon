// Why the game pauses, and what it says then.

import type { Agent, Status } from "../../status";
import type { Canvas } from "../canvas";
import { cut, lastOf, wrap } from "../words";
import { controls } from "./controls";
import { colorOf, DIM, gap, GOLD, GOOD, keys, line, roomIn, sheet, type Part } from "./ui";

/** An agent, nobody is there, or the user wants to. */
export type Pause = {
  /** The user stopped it, whatever came then: only they go on. */
  byHand?: boolean;
} & ({ why: "agent"; pane: string; done?: boolean } | { why: "away" } | { why: "key" });

export function waitingIn({ agents }: Status): Agent[] {
  return agents.filter((one) => one.state === "waiting");
}

const LEAVES = { key: "Q", says: "Leave" };

export function drawPause(canvas: Canvas, pause: Pause, status: Status): void {
  const wide = roomIn(canvas, 54);
  const agent = pause.why === "agent" ? status.agents.find((one) => one.pane === pause.pane) : undefined;
  const waiting = waitingIn(status);
  if (waiting.length > 0) return drawNeeded(canvas, waiting.find((one) => one === agent) ?? waiting[0]!, waiting.length - 1, status, wide);
  const on = keys([{ key: "Space", says: "Fly on", main: true }, LEAVES], wide);
  if (pause.why !== "agent") {
    return sheet(canvas, [
      gap(2), line(pause.why === "away" ? "The balloon waits for you" : "Paused", { bold: true }), gap(3), ...controls(4), gap(2), on,
    ], wide);
  }
  const says = agent && pause.done && agent.state === "idle"
    ? [line(`${agent.name} is done`, { color: colorOf(agent), bold: true }), line(`in ${agent.project}`, { color: DIM })]
    : [line("All answered", { color: GOOD, bold: true })];
  sheet(canvas, [gap(), ...says, gap(2), on], roomIn(canvas, 40), GOOD);
}

function drawNeeded(canvas: Canvas, { name, project, question, about }: Agent, more: number, status: Status, wide: number): void {
  const parts: Part[] = [gap(), line(`${name} needs you`, { color: GOLD, bold: true }), line(cut(`in ${project}`, wide), { color: DIM })];
  if (question) parts.push(gap(2), ...wrap(question, wide, 2).map((text) => line(text, { bold: true })));
  if (about) parts.push(...lastOf(about, wide, 3).map((text) => line(text, { color: DIM })));
  if (more > 0) parts.push(gap(2), line(`${more} more ${more === 1 ? "waits" : "wait"} too`, { color: DIM }));
  // The key is known to whoever used it.
  const way = status.left + status.back > 0 ? "Your key for the game leads there" : "Click “needs you” at the top";
  sheet(canvas, [...parts, gap(2), line(way), gap(1), keys([{ key: "Space", says: "Fly on anyway" }, LEAVES], wide)], wide, GOLD);
}
