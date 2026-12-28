// Null Island: nothing is where it was. In some parts gravity is turned, and
// portals lead past where the world is missing.

import { waitsOf } from "../boss";
import { between } from "../random";
import { clamp, SKY } from "../space";
import type { Rule } from "./rule";

/** How near the middle of a portal is near enough. */
export const PORTAL = 8;

export const flips: Rule = {
  id: "flips",
  parts: ["flip"],
  bends: 3,
  // Upside down it stays lower: the basket is above it.
  bounds: [19, 46],

  leaps(course, from, moment) {
    const before = course.streams.at(-1);
    if (!before || moment || before.moment || from < course.began + 180 || course.arena !== undefined) return undefined;
    const { random } = course;
    const end = before.points.at(-1)!;
    // Out of the other one it goes on far above or below.
    const y = end.y > 38 ? between(random, 24, 30) : between(random, 46, 52);
    // Nothing waits at its mouth.
    course.hazards = course.hazards.filter((one) => one.x < end.x - 50);
    course.portals.push({ x: end.x + 1, y: end.y - 1.5, to: { x: from + 6, y: y - 1.5 } });
    course.hazards.push({ kind: "void", x: end.x + 13, y: 38 });
    return y;
  },

  lay(course, stream, hard) {
    course.flips.push({ from: stream.from, to: stream.to });
    const { random, level } = course;
    const { bird, bug } = level.flies;
    const spare = 5.5 - 2.5 * hard;
    for (let x = stream.from + 95; x < stream.to - 40; x += (between(random, 0.85, 1.2) * (74 - 22 * hard)) / course.crowd) {
      const way = course.wayAt(x);
      if (random() < 0.4) {
        course.hazards.push({ kind: "bug", is: bug, x, y: clamp(way + between(random, -10, 10), 12, SKY - 10), phase: random() * 7 });
        continue;
      }
      // Its basket is above now: there it needs the room.
      const swing = between(random, 0, 1.6);
      const { up, down } = course.reachAt(x);
      const above = Math.max(course.wayAt(x - 8), way, course.wayAt(x + 8)) + up + spare + swing + 2;
      const below = Math.min(course.wayAt(x - 8), way, course.wayAt(x + 8)) - down - spare - swing - 2;
      const y = random() < 0.5 && above < SKY - 6 ? above : below;
      if (y > 9 && y < SKY - 6) course.hazards.push({ kind: "goose", is: bird, x, y, swing, phase: random() * 7 });
    }
    return [];
  },

  step(flight) {
    for (const portal of flight.course.portals) {
      if (portal.used || Math.abs(portal.x - flight.x) > 3) {
        if (!portal.used && portal.x > flight.x && portal.x < flight.x + 100) flight.tell("Through the portal!");
        continue;
      }
      if (Math.abs(flight.middle - portal.y) < PORTAL) flight.jump(portal);
    }
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 1.5, 2) * waitsOf(boss, flight);
    const from = flight.x + flight.speed * 1.1;
    const { flips } = flight.course;
    // One at a time, so that it is clear where down is.
    if (!flips.some((one) => one.to > flight.x - 30)) flips.push({ from, to: from + flight.speed * 4.5 });
    return [];
  },

  goal(flight, at) {
    const next = flight.course.portals.find((one) => !one.used && one.x > flight.x - 2);
    return next && next.x < at + 25 ? next.y + 1.5 : undefined;
  },
};
