// Why the game pauses, and what it says then.

import type { Agent, Status } from "../status";
import { colorOf, DIM, GOLD, GOOD, type Line } from "./panel";
import { cut, lastOf, wrap } from "./words";

/** An agent, nobody is there, or the user wants to. */
export type Pause = {
  /** The user stopped it, whatever came then: only they go on. */
  byHand?: boolean;
} & ({ why: "agent"; pane: string; done?: boolean } | { why: "away" } | { why: "key" });

export function waitingIn({ agents }: Status): Agent[] {
  return agents.filter((one) => one.state === "waiting");
}

/** What a pause says, in lines of at most `wide` cells. */
export function pauseLines(pause: Pause, status: Status, wide: number): Line[] {
  const agent = pause.why === "agent" ? status.agents.find((one) => one.pane === pause.pane) : undefined;
  const waiting = waitingIn(status);
  if (waiting.length > 0) return needed(waiting.find((one) => one === agent) ?? waiting[0]!, waiting.length - 1, status, wide);
  if (pause.why !== "agent") {
    return [{ text: pause.why === "away" ? "The balloon waits for you" : "Paused", bold: true }, { text: "" }, { text: "Space flies on  ·  Q leaves", color: DIM }];
  }
  const on = [{ text: "" }, { text: "W flies on", bold: true }];
  if (agent && pause.done && agent.state === "idle") {
    return [{ text: `${agent.name} is done`, color: colorOf(agent), bold: true }, { text: cut(`in ${agent.project}`, wide), color: DIM }, ...on];
  }
  return [{ text: "All answered", color: GOOD, bold: true }, ...on];
}

function needed({ name, project, question, about }: Agent, more: number, status: Status, wide: number): Line[] {
  const lines: Line[] = [{ text: `${name} needs you`, color: GOLD, bold: true }, { text: cut(`in ${project}`, wide), color: DIM }];
  if (question) lines.push({ text: "" }, ...wrap(question, wide, 2).map((text) => ({ text, bold: true })));
  if (about) lines.push(...lastOf(about, wide, 3).map((text) => ({ text, color: DIM })));
  if (more > 0) lines.push({ text: "" }, { text: `${more} more ${more === 1 ? "waits" : "wait"} too`, color: DIM });
  // The key is known to whoever used it.
  const way = status.left + status.back > 0 ? "Your key for the game leads there" : "Click it on the left, under NEEDS YOU";
  return [...lines, { text: "" }, { text: way }, { text: "W flies on anyway", color: DIM }];
}
