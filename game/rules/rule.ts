// What a level has that no other has: a rule of its own. It is met on the way
// there, and its boss uses it too. To add one, write a file with a `Rule`,
// name it in `index.ts`, and in the level. How it looks is in `looks/`.

import type { Boss } from "../boss";
import type { Course, Hazard, Moment, Stream } from "../course";
import type { Flight } from "../flight";
import type { RuleId } from "../levels";
import type { Random } from "../random";

export interface Rule {
  id: RuleId;
  /** The parts of a way that are its own: a level can have those of others too. */
  parts: readonly Moment[];
  /** Fills one of its own parts; says where in the stream something is. */
  lay?(course: Course, stream: Stream, hard: number): number[];
  /** Adds to a stream of its level; `calm` is while its boss is there. */
  add?(course: Course, stream: Stream, hard: number, calm: boolean): void;
  /** Where the next stream begins, if not close to the end of the last. */
  leaps?(course: Course, from: number, moment: Moment | undefined): number | undefined;
  /** Between which heights its streams stay. */
  bounds?: readonly [least: number, most: number];
  /** At most so many bends has a stream there: shorter ones, with more between them. */
  bends?: number;
  /** One step of a flight in its level, after the balloon moved. */
  step?(flight: Flight): void;
  /** What only its boss does. */
  strike?(boss: Boss, flight: Flight, random: Random): Hazard[];
  /** The height a simulated player goes for, if the rule asks for one. */
  goal?(flight: Flight, at: number): number | undefined;
}
