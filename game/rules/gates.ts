// Parse: each gate has two ways, one above the other. Whoever flew through a
// `{` has to leave through the `}`: the other way is closed.

import { waitsOf } from "../boss";
import type { Hazard } from "../course";
import type { Flight } from "../flight";
import { between, oneOf, type Random } from "../random";
import type { Rule } from "./rule";

export const PAIRS: { readonly [open: string]: string } = { "{": "}", "(": ")", "[": "]" };
/** The two ways, from where to where, and what is between and above them. */
const WAYS = { low: { from: 0, to: 27 }, high: { from: 37, to: 59 } };
const SOLID = [{ from: 27, to: 37 }, { from: 59, to: 68 }];

type Gate = Hazard & { kind: "bar" };

export const gates: Rule = {
  id: "gates",
  parts: ["gates"],
  bounds: [31, 37],

  lay(course, stream, hard) {
    const { random } = course;
    const blocked: number[] = [];
    const put = (x: number, signs: readonly string[]) => {
      course.hazards.push(...gateAt(x, signs));
      blocked.push(x);
    };
    // From one to the next there is time to change the way.
    const apart = (234 - 20 * hard) / course.crowd;
    for (let x = stream.from + 100; x < stream.to - apart * 1.6; ) {
      const first = pick(random, 2);
      // Later two are open at once: the last one has to be closed first.
      const nested = blocked.length > 2 && random() < 0.5 && x + apart * 3 < stream.to - 30;
      put(x, first);
      if (nested) {
        const second = pick(random, 2);
        course.hazards.push({ kind: "bug", is: course.level.flies.bug, x: x + apart * 1.6, y: between(random, 24, 48), phase: random() * 7 });
        put(x + apart, second);
        put(x + apart * 2.1, shuffled(random, second.map((one) => PAIRS[one]!)));
        put(x + apart * 3.1, shuffled(random, first.map((one) => PAIRS[one]!)));
        x += apart * 4.1;
      } else {
        const at = x + apart * between(random, 1.1, 1.4);
        course.hazards.push({ kind: "bug", is: course.level.flies.bug, x: (x + at) / 2, y: between(random, 24, 48), phase: random() * 7 });
        put(at, shuffled(random, first.map((one) => PAIRS[one]!)));
        x = at + apart;
      }
    }
    return blocked;
  },

  step(flight) {
    const { special, course } = flight;
    let next: number | undefined;
    for (const one of course.hazards) {
      if (!isWay(one)) continue;
      const opens = PAIRS[one.sign!] !== undefined;
      if (one.x > flight.x) {
        // Only the next one is open or closed for sure: more may be opened before the others.
        next ??= one.x;
        if (one.x === next && one.x < flight.x + 130) {
          const wants = special.open.at(-1);
          one.rests = opens || wants === undefined || one.sign === wants;
          flight.tell("Close each bracket with its own kind");
        }
        continue;
      }
      one.done = true;
      if (Math.abs(flight.middle - one.y) > one.tall / 2 + 1) continue;
      if (opens) {
        special.open.push(PAIRS[one.sign!]!);
        flight.events.push({ what: "says", text: one.sign!, x: flight.x, y: flight.y + 6 });
      } else if (special.open.pop() === one.sign) {
        flight.reward(60, "Balanced!");
      }
    }
    // The part is over, or a boss had the last word.
    if (next === undefined && !course.hazards.some((one) => one.kind === "bar" && one.is === "gate" && one.x > flight.x - 10)) special.open = [];
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 5.4, 6) * waitsOf(boss, flight);
    const signs = pick(random, 2);
    // It opens one itself: that has to be closed.
    const open = oneOf(random, signs);
    flight.special.open = [PAIRS[open]!];
    flight.events.push({ what: "warns", text: `It opened  ${open}  Close it!` });
    return gateAt(boss.x + 14, shuffled(random, signs.map((one) => PAIRS[one]!)), flight.speed - 26);
  },

  goal(flight, at) {
    const next = nextWays(flight).filter((one) => one.x < at + flight.speed * 1.3);
    if (next.length === 0) return undefined;
    const wants = flight.special.open.at(-1);
    const right = next.find((one) => one.sign === wants) ?? next.sort((a, b) => Math.abs(a.y - flight.y) - Math.abs(b.y - flight.y))[0]!;
    return right.y > 32 ? 50 : 19.5;
  },
};

function isWay(one: Hazard): one is Gate {
  return one.kind === "bar" && one.is === "gate" && one.sign !== undefined && !one.done && !one.thrown;
}

function nextWays(flight: Flight): Gate[] {
  const ways = flight.course.hazards.filter(isWay).filter((one) => one.x > flight.x - 3);
  const x = Math.min(...ways.map((one) => one.x));
  return ways.filter((one) => one.x === x);
}

function gateAt(x: number, [low, high]: readonly string[], speed?: number): Gate[] {
  const bar = ({ from, to }: { from: number; to: number }, half: number, sign?: string): Gate => ({ kind: "bar", is: "gate", x, y: (from + to) / 2, half, tall: to - from, speed, sign, rests: sign !== undefined });
  return [...SOLID.map((one) => bar(one, 2.4)), bar(WAYS.low, 1.2, low), bar(WAYS.high, 1.2, high)];
}

function pick(random: Random, count: number): string[] {
  return shuffled(random, Object.keys(PAIRS)).slice(0, count);
}

function shuffled(random: Random, all: string[]): string[] {
  const rest = [...all];
  return all.map(() => rest.splice(Math.floor(random() * rest.length), 1)[0]!);
}
