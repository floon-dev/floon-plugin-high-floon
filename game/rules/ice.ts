// Frozen Backlog: ice grows on the balloon and makes it heavy. Warm air over
// a fire melts it, and so does an espresso.

import { waitsOf } from "../boss";
import type { Course } from "../course";
import { between, oneOf } from "../random";
import { DOWN } from "../space";
import { STEP } from "../time";
import type { Rule } from "./rule";

/** Seconds until it is all ice, and how much a snowball brings. */
const GROWS = 9;
export const SNOWBALL = 0.34;
/** Half as wide as the warm air over a fire is. */
export const WARM = 8;
/** Metres from one fire to the next. */
const APART = 270;

export const ice: Rule = {
  id: "ice",
  parts: ["cave"],
  lay(course, stream, hard) {
    const { random, level } = course;
    for (let x = stream.from + 75; x < stream.to - 45; x += (between(random, 0.85, 1.2) * (70 - 18 * hard)) / course.crowd) {
      if (oneOf(random, [0, 1, 2]) === 0) {
        course.hazards.push({ kind: "bug", is: level.flies.bug, x, y: course.wayAt(x), phase: random() * 7 });
      } else {
        course.hazards.push({ kind: "icicle", x, y: course.ceiling(x) - 2.6, sooner: between(random, 0.84, 1), falls: 0 });
      }
    }
    return [];
  },

  add(course, stream, hard, calm) {
    const { random } = course;
    for (let x = Math.max(stream.from + 30, course.lastFire + (calm ? 170 : APART)); x < stream.to - 10; x += 22) {
      if (x < course.lastFire + (calm ? 170 : APART)) continue;
      if (warm(course, x)) course.lastFire = x;
    }
    if (calm || stream.moment) return;
    // Snowmen stand where nothing else does.
    for (let x = stream.from + 50; x < stream.to - 20; x += (between(random, 0.8, 1.3) * (150 - 50 * hard)) / course.crowd) {
      if (course.peaks.some((one) => Math.abs(one.x - x) < one.half + 6) || course.fires.some((one) => Math.abs(one.x - x) < 16)) continue;
      course.hazards.push({ kind: "snowman", x, y: course.ground(x) + 2.6 });
    }
  },

  step(flight) {
    const { course } = flight;
    if (flight.boost > 0) flight.ice = 0;
    flight.ice = Math.min(1, flight.ice + STEP / GROWS);
    for (const fire of course.fires) {
      if (fire.used || Math.abs(fire.x - flight.x) > WARM || flight.y - DOWN > fire.high) continue;
      fire.used = true;
      if (flight.ice > 0.12) flight.melt(fire);
    }
    if (flight.ice > 0.4) flight.tell("Ice makes you heavy: warm air over a fire melts it");
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 1.5, 2) * waitsOf(boss, flight);
    const from = { x: boss.x - 17, y: boss.y - 1 };
    const nears = 40;
    const aim = (flight.y - 2 - from.y) / Math.max(0.4, (from.x - flight.x) / nears);
    return [-15, 0, 15].map((up) => ({ kind: "shot" as const, ...from, cold: true, speed: { x: flight.speed - nears, y: aim + up } }));
  },

  goal(flight, at) {
    if (flight.ice < 0.45) return undefined;
    const next = flight.course.fires.find((one) => !one.used && one.x > flight.x - WARM);
    return next && next.x < at + 22 ? next.high + DOWN - 2.5 : undefined;
  },
};

/** Lights a fire under the way at `x`: whoever wants its warmth has to dip. */
function warm(course: Course, x: number): boolean {
  const ground = Math.max(course.ground(x - 7), course.ground(x), course.ground(x + 7));
  const high = Math.max(ground + 5, course.wayAt(x) - DOWN - 3.5);
  if (course.peaks.some((one) => Math.abs(one.x - x) < one.half + 12)) return false;
  if (course.hazards.some((one) => Math.abs(one.x - x) < 16 && one.y < high + DOWN + 6 && one.kind !== "bug")) return false;
  course.fires.push({ x, y: course.ground(x), high });
  return true;
}
