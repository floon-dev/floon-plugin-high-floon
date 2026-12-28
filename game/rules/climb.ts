// New Fork: up and down between skyscrapers. Warm air from the grates lifts
// the balloon, and a gorilla throws barrels from the roofs.

import { waitsOf } from "../boss";
import type { Hazard } from "../course";
import { between } from "../random";
import { clamp, DOWN, SKY, UP } from "../space";
import { STEP } from "../time";
import type { Rule } from "./rule";

/** How strongly the warm air pushes. */
const LIFTS = 62;
const GORILLA = { half: 3.4, tall: 9, tough: 5, every: 1.05 };
const FALLS = 40;

export const climb: Rule = {
  id: "climb",
  parts: ["climb"],

  lay(course, stream, hard) {
    const { random, crowd } = course;
    const spare = 7 - 2 * hard;
    const { points } = stream;
    // Along the street, up, along the roofs, and down again.
    points.forEach((point, n) => (point.y = n % 4 === 0 || n % 4 === 3 ? between(random, 22, 26) : between(random, 46, 52)));
    let roofs = 0;
    for (let n = 0; n + 1 < points.length; n++) {
      const [a, b] = [points[n]!, points[n + 1]!];
      const middle = (a.x + b.x) / 2;
      if (n % 4 === 0) {
        course.drafts.push({ from: middle - 16, to: middle + 10 });
      } else if (n % 4 === 1) {
        // The roofs: their edges are where the way is high already.
        roofs += 1;
        const gorilla = roofs % 2 === 1;
        const top = Math.min(a.y, b.y) - DOWN - spare - (gorilla ? GORILLA.tall - 3 : 0);
        for (const [x, less] of [[a.x + 12, 0], [b.x - 8, 5]] as const) course.peaks.push({ kind: "tower", x, half: 7, height: top - less });
        if (gorilla) course.hazards.push({ kind: "bar", is: "gorilla", x: a.x + 12, y: top + GORILLA.tall / 2, half: GORILLA.half, tall: GORILLA.tall, tough: GORILLA.tough, phase: 0 });
      } else if (n % 4 === 3) {
        // Steel on its way up, with somebody's lunch on it.
        const y = Math.max(a.y, b.y) + UP + spare + 1.5;
        course.hazards.push({ kind: "bar", is: "girder", x: middle, y, half: 11, tall: 3 });
        if (crowd > 0.8) course.hazards.push({ kind: "bug", is: course.level.flies.bug, x: middle + 24, y: a.y, phase: random() * 7 });
      }
    }
    return [];
  },

  step(flight) {
    const { course } = flight;
    if (course.drafts.some(({ from, to }) => flight.x > from && flight.x < to)) {
      flight.speedUp += LIFTS * STEP;
      flight.tell("Warm air from the subway lifts you");
    }
    for (const one of course.hazards) {
      if (one.kind !== "bar" || one.is !== "gorilla" || one.done || one.thrown) continue;
      const far = one.x - flight.x;
      if (far > 105 || far < 28) continue;
      one.phase! -= STEP;
      if (one.phase! > 0) continue;
      one.phase = GORILLA.every / course.crowd;
      course.hazards.push(barrel(one, flight, far / (flight.speed + 10)));
    }
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 1.8, 2.3) * waitsOf(boss, flight);
    // One in a high bow, one nearly straight.
    const seconds = (boss.x - flight.x) / 38;
    return [barrel(boss, flight, seconds * 1.35), barrel(boss, flight, seconds * 0.85)];
  },
};

/** One that comes down where the balloon is after so many `seconds`. */
function barrel({ x, y }: { x: number; y: number }, flight: { x: number; y: number; speed: number }, seconds: number): Hazard {
  const to = clamp(flight.y - 2, 12, SKY - 8);
  return { kind: "shot", barrel: true, x, y: y + 3, falls: FALLS, speed: { x: flight.speed - (x - flight.x) / seconds, y: (to - y - 3) / seconds + (FALLS * seconds) / 2 } };
}
