// LANdon: the power is out. Lightning shows the way for a moment, and then one
// has to remember it. And Tower Bridge moves as one comes near.

import { waitsOf } from "../boss";
import { between } from "../random";
import { clamp, DOWN, SKY, UP } from "../space";
import { STEP } from "../time";
import type { Rule } from "./rule";

/** Seconds from one lightning to the next, and how long its light lasts. */
export const FLASH = { every: 2.1, lasts: 1.15 };
/** The towers' upper end, and how much room is between the two halves of the way. */
const BRIDGE = { high: 60, room: UP + DOWN + 11, moves: 1.7, stands: 0.75 };

export const power: Rule = {
  id: "power",
  parts: ["blackout"],

  lay(course, stream, hard) {
    const { random } = course;
    const spare = 7 - 2.5 * hard;
    const blocked: number[] = [];
    let n = 0;
    for (let x = stream.from + 90; x < stream.to - 40; x += (between(random, 0.9, 1.15) * (84 - 20 * hard)) / course.crowd, n++) {
      const ways = [-8, 0, 8].map((off) => course.wayAt(x + off));
      if (n % 4 === 3) {
        // It opens up or down, to where the way is.
        const at = clamp(ways[1]! - DOWN - 5.5, 10, BRIDGE.high - BRIDGE.room - 3);
        const from = at > 22 ? at - 17 : at + 17;
        course.hazards.push({ kind: "bar", is: "bridge", x, y: from / 2, half: 2.6, tall: from, moves: { from, to: at } });
        course.hazards.push({ kind: "bar", is: "walkway", x, y: from + BRIDGE.room + 3, half: 2.6, tall: 6, moves: { from: from + BRIDGE.room, to: at + BRIDGE.room } });
        blocked.push(x);
        x += 22;
      } else if (random() < 0.5) {
        const top = clamp(Math.min(...ways) - DOWN - spare + (random() < 0.3 ? 6 : 0), 13, 40);
        course.hazards.push({ kind: "bar", is: "chimney", x, y: top / 2, half: 3, tall: top });
      } else {
        course.hazards.push({ kind: "bar", is: "umbrella", x, y: Math.min(SKY - 3, Math.max(...ways) + UP + spare + 3 - (random() < 0.3 ? 6 : 0)), half: 4, tall: 6, tough: 2 });
      }
    }
    return blocked;
  },

  step(flight) {
    const { course, special, x } = flight;
    special.out = Math.max(0, special.out - STEP);
    const dark = special.out > 0 || course.streams.some((one) => one.moment === "blackout" && x > one.from - 20 && x < one.to - 20);
    if (dark && special.out === 0) flight.tell("The power is out. Remember what the lightning shows");
    special.dark = clamp(special.dark + (dark ? STEP / 0.5 : -STEP / 0.8), 0, 1);
    for (const one of course.hazards) {
      if (one.kind !== "bar" || !one.moves) continue;
      const part = clamp((BRIDGE.moves + BRIDGE.stands - (one.x - x) / flight.speed) / BRIDGE.moves, 0, 1);
      const at = one.moves.from + (one.moves.to - one.moves.from) * part;
      if (one.is === "bridge") [one.y, one.tall] = [at / 2, at];
      else one.y = at + 3;
    }
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 1.3, 1.7) * waitsOf(boss, flight);
    flight.special.out = 4.5;
    flight.events.push({ what: "warns", text: "Lights out!" });
    return [];
  },
};

/** How much the lightning lights at `time`, from 0 to 1. */
export function flashAt(time: number): number {
  const since = time % FLASH.every;
  return since < 0.12 ? 1 : clamp(1.15 - since / FLASH.lasts, 0, 1);
}
