// Gitza: through the inside of a pyramid. It is dark there, but for what the
// burner lights; stones come down, and walls have to be blown up.

import { waitsOf } from "../boss";
import type { Course, Hazard, Stream } from "../course";
import { between, oneOf } from "../random";
import { clamp, DOWN, UP } from "../space";
import type { Rule } from "./rule";

const KINDS = ["falls", "hangs", "wall", "bugs"] as const;

/** How many flares a wall takes. */
function strengthOf(hard: number): number {
  return 2 + Math.round(hard * 2);
}

export const tomb: Rule = {
  id: "tomb",
  parts: ["tomb"],
  lay(course: Course, stream: Stream, hard: number): number[] {
    const { random, level } = course;
    const blocked: number[] = [];
    let last: (typeof KINDS)[number] | undefined;
    for (let x = stream.from + 85; x < stream.to - 55; ) {
      // The first one is a wall: it is what is new here.
      const kind = last ? oneOf(random, KINDS.filter((one) => one !== last)) : "wall";
      last = kind;
      if (kind === "wall") {
        course.hazards.push({ kind, x, y: course.wayAt(x), strength: strengthOf(hard) });
        blocked.push(x);
      } else if (kind === "bugs") {
        for (const side of [-6, 6]) course.hazards.push({ kind: "bug", is: level.flies.bug, x: x + side, y: course.wayAt(x) + side, phase: random() * 7 });
      } else {
        const block = blockAt(course, x, hard, kind === "hangs");
        if (block) course.hazards.push(block);
        blocked.push(x);
      }
      x += (between(random, 0.88, 1.18) * (88 - 24 * hard)) / course.crowd;
    }
    return blocked;
  },

  step(flight) {
    const next = flight.course.hazards.find((one) => one.kind === "wall" && !one.done && !one.thrown && one.x > flight.x);
    if (next && next.x < flight.x + 95) flight.tell("A wall! D fires, A throws a sandbag");
  },

  goal(flight, at) {
    const { course, x, speed } = flight;
    const next = course.hazards.find((one) => one.kind === "block" && !one.done && !one.thrown && one.x + one.half > x - 4 && one.x < at + speed * 0.3);
    if (next?.kind !== "block") return undefined;
    // Well past it, but no farther than the middle of what it leaves free.
    const { low, high } = course.hallAt(next.x, next.half);
    const [least, most] = next.hangs ? [low + DOWN, next.stops - next.tall / 2 - UP] : [next.stops + next.tall / 2 + DOWN, high - UP];
    const half = Math.min(4.5, (most - least) / 2);
    return next.hangs ? Math.min(course.wayAt(at), most - half) : Math.max(course.wayAt(at), least + half);
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 2.5, 3) * waitsOf(boss, flight);
    // A piece of wall that comes nearer: whoever does not fire flies into it.
    return [{ kind: "wall", x: boss.x - 15, y: 38, strength: 3, speed: flight.speed - 21 }];
  },
};

/** A stone in the ceiling, with room for the balloon beside where it ends. */
function blockAt(course: Course, x: number, hard: number, hangs: boolean): Hazard | undefined {
  const half = 3.4;
  const { low, high } = course.hallAt(x, half + 5);
  const spare = 14 - 4 * hard;
  // Up it is harder to stop in time than down: more room above one that lies.
  const tall = clamp(high - low - UP - DOWN - spare, 0, hangs ? 11 : 7.5);
  if (tall < 3) return undefined;
  const top = course.ceiling(x);
  return { kind: "block", x, y: top + tall / 2, half, tall, hangs, stops: hangs ? high - tall / 2 : low + tall / 2, falls: 0 };
}
