// Merge Canyon: rock splits the way in two. "Ours" is narrow and fast,
// "theirs" has more room, and bugs.

import { waitsOf } from "../boss";
import { HOLLOWS } from "../course";
import { between } from "../random";
import { DOWN, UP } from "../space";
import type { Rule } from "./rule";

const ROCK = { half: 26, tall: 5.5 };
/** The most that the walls stand out, and what is left beside the balloon on the narrow side. */
const ROUGH = 1.7;
const NARROW = 4.5;

export const forks: Rule = {
  id: "forks",
  parts: ["fork"],
  bounds: [34, 37],

  lay(course, stream, hard) {
    const { random } = course;
    const blocked: number[] = [];
    const { room, less } = HOLLOWS.fork!;
    for (let x = stream.from + 120; x < stream.to - 70; x += (150 - 20 * hard) / course.crowd) {
      const upper = random() < 0.5;
      const way = course.wayAt(x);
      const spare = NARROW - hard;
      const free = UP + DOWN + ROUGH + spare;
      const wall = room - less * hard;
      const y = upper ? way + UP + wall - free - ROCK.tall / 2 : way - DOWN - wall + free + ROCK.tall / 2;
      course.hazards.push({ kind: "bar", is: "divider", x, y, half: ROCK.half, tall: ROCK.tall, sign: upper ? "up" : "down" });
      const [ours, theirs] = [1, -1].map((side) => y + (upper ? side : -side) * (ROCK.tall / 2 + (UP + DOWN) / 2 + 2.5));
      for (const off of [-18, 0, 18]) course.stars.push({ x: x + off, y: ours!, big: true });
      course.hazards.push({ kind: "bug", is: course.level.flies.bug, x: x + between(random, 0, 20), y: theirs!, phase: random() * 7 });
      for (let off = -ROCK.half; off <= ROCK.half; off += 8) blocked.push(x + off);
    }
    return blocked;
  },

  step(flight) {
    for (const one of flight.course.hazards) {
      if (one.kind !== "bar" || one.is !== "divider" || one.passed) continue;
      if (one.x < flight.x + 120) flight.tell("\"Ours\" is narrow and fast, \"theirs\" has bugs");
      if (one.x > flight.x) continue;
      one.passed = true;
      if (one.sign === undefined || (one.sign === "up") !== (flight.y > one.y)) continue;
      flight.reward(80, "Fast-forward!");
      flight.blow();
    }
  },

  strike(boss, flight, random) {
    boss.loads = between(random, 2.6, 3.1) * waitsOf(boss, flight);
    // Right at the balloon: over it or under it, but not both.
    return [{ kind: "bar", is: "divider", x: boss.x + 8, y: Math.min(44, Math.max(28, flight.y)), half: 7, tall: 6, speed: flight.speed - 34 }];
  },
};
