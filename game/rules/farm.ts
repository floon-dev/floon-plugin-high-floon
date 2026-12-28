// Localhost: low over a farm. The way leads through open barns, hay is soft,
// and bales hop towards the balloon.

import { waitsOf } from "../boss";
import type { Course, Hazard } from "../course";
import { between } from "../random";
import { DOWN, UP } from "../space";
import { STEP } from "../time";
import type { Rule } from "./rule";

/** Half as wide as a barn is, how high its gate, and how high what is above it. */
const BARN = { half: 9, gate: UP + DOWN + 15, roof: 11 };
const BALE = 2.5;
/** How fast a bale comes along, how high it hops, and how often. */
const HOPS = { speed: 9, high: 23, often: 1.7 };

export const farm: Rule = {
  id: "farm",
  parts: ["farm"],
  bounds: [21, 36],

  lay(course, stream, hard) {
    const { random } = course;
    course.hay.push({ from: stream.from, to: stream.to });
    const blocked: number[] = [];
    let last = stream.from;
    for (const point of stream.points.slice(1, -1)) {
      if (point.x - last < (135 - 25 * hard) / course.crowd) continue;
      if (point.x > stream.to - 40) break;
      last = point.x;
      if (blocked.length > 0 && random() < 0.4) {
        for (const back of hard > 0.5 ? [0, 30] : [0]) course.hazards.push(bale(course, point.x + back, random() * 7));
        continue;
      }
      // The wind blows through it.
      const ground = floorAt(course, point.x);
      point.y = ground + DOWN + 7;
      course.hazards.push({ kind: "bar", is: "barn", x: point.x, y: ground + BARN.gate + BARN.roof / 2, half: BARN.half, tall: BARN.roof });
      blocked.push(point.x);
    }
    return [];
  },

  add(course, stream, _hard, calm) {
    if (calm) course.hay.push({ from: stream.from - 60, to: stream.to + 60 });
  },

  step(flight) {
    const { course } = flight;
    for (const one of course.hazards) {
      if (one.kind !== "bar" || one.done || one.thrown || one.x > flight.x + 130) continue;
      if (one.is === "barn") flight.tell("Through the barn! Hay is soft, you can bounce on it");
      if (one.is !== "bale") continue;
      one.x -= HOPS.speed * STEP;
      one.y = course.ground(one.x) + BALE + HOPS.high * Math.abs(Math.sin(flight.time * HOPS.often + one.phase!));
    }
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 1.5, 2) * waitsOf(boss, flight);
    return [bale(flight.course, boss.x - 12, random() * 7)];
  },
};

function bale(course: Course, x: number, phase: number): Hazard {
  return { kind: "bar", is: "bale", x, y: course.ground(x) + BALE, half: BALE, tall: BALE * 2, tough: 1, phase };
}

function floorAt(course: Course, x: number): number {
  return Math.max(...[-1, -0.5, 0, 0.5, 1].map((part) => course.ground(x + part * BARN.half)));
}
