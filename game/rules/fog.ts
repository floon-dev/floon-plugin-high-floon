// San Francache: in the fog only lamps are seen. A flare burns a hole into it.

import { waitsOf } from "../boss";
import { between, oneOf } from "../random";
import { clamp, DOWN, SKY, UP } from "../space";
import { STEP } from "../time";
import type { Rule } from "./rule";

/** How long a hole stays open, in seconds, how large it is, and how far apart they are. */
export const HOLE = { lasts: 2.8, wide: 13, apart: 8 };
const MOST = 40;

export const fog: Rule = {
  id: "fog",
  parts: ["fog"],

  lay(course, stream, hard) {
    const { random, level } = course;
    const spare = 8.5 - 2.5 * hard;
    let last: string | undefined;
    for (let x = stream.from + 80; x < stream.to - 40; x += (between(random, 0.88, 1.15) * (88 - 20 * hard)) / course.crowd) {
      const ways = [-8, 0, 8].map((off) => course.wayAt(x + off));
      const kind = oneOf(random, ["pylon", "cablecar", "bug"].filter((one) => one !== last));
      last = kind;
      if (kind === "bug") {
        course.hazards.push({ kind: "bug", is: level.flies.bug, x, y: ways[1]! + between(random, -8, 8), phase: random() * 7 });
        continue;
      }
      if (kind === "pylon") {
        // Some reach into the way: there one has to rise.
        const top = clamp(Math.min(...ways) - DOWN - spare + (random() < 0.3 ? 7 : 0), 14, 38);
        course.hazards.push({ kind: "bar", is: "pylon", x, y: top / 2, half: 1.8, tall: top });
        continue;
      }
      const y = clamp(Math.max(...ways) + UP + spare + 3.5 - (random() < 0.3 ? 7 : 0), 32, SKY - 6);
      course.hazards.push({ kind: "bar", is: "cablecar", x, y, half: 4, tall: 7 });
    }
    return [];
  },

  step(flight) {
    const { course, special, boss, x } = flight;
    const inside = course.streams.some((one) => one.moment === "fog" && x > one.from - 30 && x < one.to - 10);
    if (inside) flight.tell("Lamps show what is in the fog. D burns a hole");
    // What the boss blew out thins again.
    if (inside) special.fog = Math.min(1, special.fog + STEP / 1.2);
    else special.fog = Math.max(0, special.fog - STEP / (boss ? 5 : 1.5));
    for (const hole of special.holes) hole.left -= STEP;
    special.holes = special.holes.filter((one) => one.left > 0);
    if (special.fog === 0) return;
    for (const { x, y } of flight.flares) {
      if (special.holes.length < MOST && !special.holes.some((one) => Math.abs(one.x - x) < HOLE.apart && Math.abs(one.y - y) < HOLE.apart)) special.holes.push({ x, y, left: HOLE.lasts });
    }
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 1.2, 1.6) * waitsOf(boss, flight);
    flight.special.fog = 1;
    return [];
  },
};
