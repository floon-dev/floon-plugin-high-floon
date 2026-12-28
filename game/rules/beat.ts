// Tokio: bullet trains cross the sky, one on each beat, and their rails light
// up before. Who flies through an `.await` stops the time.

import { waitsOf } from "../boss";
import type { Hazard } from "../course";
import type { Flight } from "../flight";
import { between, oneOf } from "../random";
import { clamp } from "../space";
import { STEP } from "../time";
import type { Rule } from "./rule";

/** How high the rails are. */
export const RAILS = [20, 37, 54] as const;
const TRAIN = { half: 24, tall: 7.5, speed: -95 };
/** Seconds from when the rails light up until the train is there, and for how long an `.await` stops it all. */
const WARNS = 1.5;
const STILL = 2.4;

export const beat: Rule = {
  id: "beat",
  parts: ["trains"],

  lay(course, stream) {
    const { random } = course;
    for (let x = stream.from + 190; x < stream.to - 120; x += between(random, 260, 330)) {
      course.hazards.push({ kind: "bar", is: "await", x, y: clamp(course.wayAt(x), 24, 50), half: 2, tall: 15, rests: true });
    }
    return [];
  },

  step(flight) {
    const { course, special, x } = flight;
    special.still = Math.max(0, special.still - STEP);
    for (const one of course.hazards) {
      if (one.kind !== "bar" || one.is !== "await" || one.passed || one.x > x) continue;
      one.passed = true;
      if (Math.abs(flight.middle - one.y) > one.tall / 2 + 3) continue;
      special.still = STILL;
      flight.reward(50, ".await");
    }
    if (special.still > 0) return;
    const stream = course.streams.find((one) => one.moment === "trains" && x > one.from - 60 && x < one.to - 130);
    if (!stream) return void (special.beats = 0);
    flight.tell("Leave the rails that light up. An .await stops time");
    special.beat -= STEP;
    if (special.beat > 0) return;
    const hard = clamp((x - course.began) / course.long, 0, 1);
    special.beat = (1.45 - 0.25 * hard) / course.crowd;
    special.beats += 1;
    // Mostly where the balloon is; and every fourth time on two of them.
    send(flight, flight.chance() < 0.6 ? nearest(flight.y) : oneOf(flight.chance, RAILS));
    if (special.beats % 4 === 0) send(flight, oneOf(flight.chance, RAILS));
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 2, 2.5) * waitsOf(boss, flight);
    send(flight, nearest(flight.y));
    send(flight, oneOf(random, RAILS));
    return [];
  },

  goal(flight, at) {
    const taken = takenOf(flight);
    if (taken.size === 0) return undefined;
    const way = flight.course.wayAt(at);
    const free = RAILS.filter((one) => !taken.has(one));
    if (free.length === 0) return undefined;
    // From the nearest free rails it does not have to move far.
    const to = free.sort((a, b) => Math.abs(a - flight.y) - Math.abs(b - flight.y))[0]!;
    return Math.abs(way - to) < 5 ? way : to;
  },
};

function nearest(y: number): number {
  return [...RAILS].sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0]!;
}

/** The rails on which a train still comes. */
function takenOf({ course, x }: Flight): Set<number> {
  return new Set(course.hazards.filter((one) => one.kind === "bar" && one.is === "train" && !one.done && !one.thrown && one.x + TRAIN.half > x - 6).map((one) => one.y));
}

/** A train on these rails, unless none were left free then. */
function send(flight: Flight, y: number): void {
  const taken = takenOf(flight);
  if (!taken.has(y) && taken.size < RAILS.length - 1) flight.course.hazards.push(train(flight, y));
}

function train({ x, speed }: Flight, y: number): Hazard {
  return { kind: "bar", is: "train", x: x + TRAIN.half + (speed - TRAIN.speed) * WARNS, y, half: TRAIN.half, tall: TRAIN.tall, speed: TRAIN.speed };
}
