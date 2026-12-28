// Port 8080: containers swing on their cranes, and rollers come in below.

import { waitsOf } from "../boss";
import type { Hazard } from "../course";
import { between } from "../random";
import { DOWN, SKY, UP } from "../space";
import { STEP } from "../time";
import type { Rule } from "./rule";

/** Where the ropes hang, above what is seen; how far and how fast they swing. */
export const CRANE = { y: SKY + 8, swings: 0.5, often: 1.3 };
const LOAD = { half: 4.6, tall: 6.5 };
const ROLLER = { half: 6, speed: 13 };

export const dock: Rule = {
  id: "dock",
  parts: ["dock"],
  bounds: [27, 50],

  lay(course, stream, hard) {
    const { random } = course;
    let above = random() < 0.5;
    for (let x = stream.from + 85; x < stream.to - 30; x += (between(random, 0.9, 1.15) * (78 - 18 * hard)) / course.crowd) {
      const ways = [-10, 0, 10].map((off) => course.wayAt(x + off));
      if (above) {
        // At its lowest it hangs right into the way.
        const y = Math.max(...ways) + UP + LOAD.tall / 2 - between(random, 0, 5);
        course.hazards.push({ kind: "bar", is: "load", x, y, home: { x, long: CRANE.y - y }, half: LOAD.half, tall: LOAD.tall, tough: 3, phase: random() * 7 });
      } else {
        course.hazards.push(roller(x, Math.min(...ways) - DOWN - between(random, 1, 5)));
      }
      above = random() < 0.25 ? above : !above;
    }
    return [];
  },

  step(flight) {
    for (const one of flight.course.hazards) {
      if (one.kind !== "bar" || one.done || one.thrown || one.x > flight.x + 150) continue;
      if (one.is === "roller" && one.speed === undefined) one.x -= ROLLER.speed * STEP;
      if (one.is !== "load") continue;
      flight.tell("Containers swing: wait, or shoot them off");
      const angle = CRANE.swings * Math.sin(flight.time * CRANE.often + one.phase!);
      one.x = one.home!.x + Math.sin(angle) * one.home!.long;
      one.y = CRANE.y - Math.cos(angle) * one.home!.long;
    }
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 2.3, 2.8) * waitsOf(boss, flight);
    flight.events.push({ what: "warns", text: "A big one comes: up!" });
    return [{ ...roller(boss.x + 6, between(random, 27, 33)), speed: flight.speed - 40 }];
  },
};

function roller(x: number, high: number): Hazard & { kind: "bar" } {
  return { kind: "bar", is: "roller", x, y: high / 2, half: ROLLER.half, tall: high };
}
