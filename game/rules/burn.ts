// Prod on Friday: the fire below rises and falls, racks hang from above, and
// the clock runs. Parts of earlier levels break in.

import { waitsOf } from "../boss";
import { between } from "../random";
import { clamp, DOWN, SKY } from "../space";
import { STEP } from "../time";
import type { Rule } from "./rule";

/** How high the fire is at least and at most, and seconds from one time to the next. */
const FIRE = { low: 9, high: 27, every: 5.2, surges: 31 };
const RACK = { half: 3.2, lowest: 50 };

export const burn: Rule = {
  id: "burn",
  parts: ["burn"],
  bounds: [33, 43],

  lay(course, stream, hard) {
    const { random } = course;
    for (let x = stream.from + 90; x < stream.to - 30; x += (between(random, 0.9, 1.2) * (92 - 20 * hard)) / course.crowd) {
      if (random() < 0.6) {
        const low = Math.max(RACK.lowest, course.wayAt(x) + between(random, 8, 13));
        course.hazards.push({ kind: "bar", is: "rack", x, y: (low + SKY + 12) / 2, half: RACK.half, tall: SKY + 12 - low });
      } else {
        course.hazards.push({ kind: "bug", is: course.level.flies.bug, x, y: course.wayAt(x) + between(random, -5, 8), phase: random() * 7 });
      }
    }
    return [];
  },

  step(flight) {
    const { course, special, x, y } = flight;
    special.surge = Math.max(0, special.surge - STEP);
    const inside = course.streams.some((one) => one.moment === "burn" && x > one.from - 10 && x < one.to - 30);
    if (inside) flight.tell("Prod is on fire, and the fire rises. Stay above it");
    const wave = 0.5 - 0.5 * Math.cos((flight.time * Math.PI * 2) / FIRE.every);
    const wanted = special.surge > 0 ? FIRE.surges : inside ? FIRE.low + (FIRE.high - FIRE.low) * wave : -4;
    special.fire += clamp(wanted - special.fire, -22 * STEP, 22 * STEP);
    if (y - DOWN + 0.8 < special.fire) flight.scorch();
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 2.2, 2.7) * waitsOf(boss, flight);
    flight.special.surge = 2.6;
    flight.events.push({ what: "warns", text: "Everything is on fire: up!" });
    return [];
  },

  goal({ special, course, boss }, at) {
    if (special.fire < 5) return undefined;
    const way = boss && boss.beaten === undefined ? boss.y + DOWN - 3 : course.wayAt(at);
    return Math.max(way, (special.surge > 0 ? FIRE.surges : special.fire) + DOWN + 4);
  },
};

/** What the clock on the wall says: at six everybody is gone. */
export function clockAt(part: number, age: number | undefined): string {
  const seconds = Math.min(119, Math.floor(age === undefined ? part * 88 : 88 + age * 0.85));
  return `17:${58 + Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
