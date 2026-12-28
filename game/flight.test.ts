import { expect, test } from "bun:test";

import { Course, speedAt, type Hazard } from "./course";
import { bossOf } from "./boss";
import { BAGS, CUPS, Flight, FRONT, LIVES } from "./flight";
import { MEDIUM } from "./difficulty";
import { swings } from "./creatures";
import { FALLS, LEVELS } from "./levels";
import { fly, PILOTS } from "./pilots";
import { seeded } from "./random";
import { DOWN, HIGHEST, UP } from "./space";
import { offer, type UpgradeId } from "./upgrades";
import { STEP } from "./time";

function run(flight: Flight, seconds: number, controls = { burn: false, vent: false }): void {
  for (let time = 0; time < seconds; time += STEP) flight.step(controls);
}

test("the same seed makes the same flight", () => {
  const [one, other] = [fly(7, PILOTS.some!), fly(7, PILOTS.some!)];
  expect(one.score).toBe(other.score);
  expect(fly(8, PILOTS.some!).score).not.toBe(one.score);
});

test("it rises with the burner, sinks without, and faster with the vent", () => {
  const [up, down, vent] = [new Flight(1), new Flight(1), new Flight(1)];
  run(up, 0.6, { burn: true, vent: false });
  run(down, 0.6);
  run(vent, 0.6, { burn: false, vent: true });
  expect(up.y).toBeGreaterThan(45);
  expect(down.y).toBeLessThan(34);
  expect(vent.y).toBeLessThan(down.y - 3);
  run(up, 9, { burn: true, vent: false });
  expect(up.y).toBeLessThanOrEqual(HIGHEST);
});

test("whoever is new flies for a while, whoever is good for longer, and nobody forever", () => {
  const middle = (name: string) => {
    const times = Array.from({ length: 48 }, (_, n) => fly(n * 13 + 1, PILOTS[name]!, 900).time).sort((a, b) => a - b);
    return times[24]!;
  };
  const [first, some, good] = [middle("first"), middle("some"), middle("good")];
  expect(first).toBeGreaterThan(22);
  expect(some).toBeGreaterThan(first * 1.3);
  expect(good).toBeGreaterThan(some * 1.3);
  expect(good).toBeLessThan(600);
}, 60_000);

test("there is room for the balloon in every stream, but for the geese that cross it", () => {
  for (let seed = 0; seed < 25; seed++) {
    const course = new Course(seeded(seed));
    // Region after region, as when each boss is beaten at once.
    for (let x = 300; x < 9000; x += 100) {
      course.reach(x, -1);
      if (course.arena !== undefined) course.goOn(1e9);
    }
    for (const stream of course.streams) {
      for (let x = stream.from; x <= stream.to; x += 2) {
        const { y } = course.streamAt(x)!;
        const { up, down } = course.reachAt(x);
        expect(y - down).toBeGreaterThan(course.ground(x));
        expect(y + up).toBeLessThan(Math.min(64, course.ceiling(x)));
        for (const one of course.hazards) {
          // Those move, or are meant to be in the way.
          if (!(["storm", "rain", "turbine"] as const).some((kind) => kind === one.kind) || Math.abs(one.x - x) > 3) continue;
          expect(one.y > y - DOWN && one.y < y + UP).toBe(false);
        }
      }
    }
  }
});

test("a hit costs a life and then spares it for a moment; without lives it is over", () => {
  const flight = new Flight(1);
  run(flight, 3);
  expect(flight.lives).toBe(LIVES - 1);
  expect(flight.safe).toBeGreaterThan(0);
  run(flight, 60);
  expect(flight.over).toBe(true);
  const { x } = flight;
  run(flight, 1);
  expect(flight.x).toBe(x);
});

test("a full wind calls the jet stream, in which nothing harms", () => {
  const flight = new Flight(1);
  flight.flow = 1;
  run(flight, 4.5);
  expect(flight.lives).toBe(LIVES);
  expect(flight.jet).toBeGreaterThan(0);
  expect(flight.times).toBe(6);
});

test("a gift mends, or counts where nothing is broken", () => {
  for (const [lives, after] of [[1, 2], [LIVES, LIVES]] as const) {
    const flight = new Flight(1);
    flight.lives = lives;
    flight.course.gifts = [{ x: flight.x + 1, y: flight.y, holds: "mend", from: "Codex" }];
    const before = flight.score;
    flight.step({ burn: false, vent: false });
    expect(flight.lives).toBe(after);
    expect(flight.score - before > 50).toBe(lives === LIVES);
  }
});

/** A flight with an empty sky, and what the test puts into it. */
function alone(...hazards: Hazard[]): Flight {
  const flight = new Flight(1);
  flight.course.hazards = hazards;
  flight.course.gifts = [];
  return flight;
}
const HOVER = (flight: Flight, goal = 38) => ({ burn: flight.y + flight.speedUp * 0.28 < goal, vent: false });
const bug = (x: number, y: number): Hazard => ({ kind: "bug", is: "beetle", x, y, phase: 0 });

test("a flare downs a bug, a plane needs two, and in a row they count more", () => {
  const flight = alone(bug(50, 32), bug(58, 32), { kind: "plane", is: "plane", x: 66, y: 32, text: "LGTM" });
  const chains: number[] = [];
  for (let n = 0; n < 60 && chains.length < 3; n++) {
    flight.step({ ...HOVER(flight), fire: true });
    for (const one of flight.events) if (one.what === "smash") chains.push(one.chain);
    flight.events = [];
  }
  expect(chains).toEqual([1, 2, 3]);
  expect(flight.lives).toBe(LIVES);
});

test("a sandbag blows up what is below ahead, lifts the balloon, and there are only a few", () => {
  const flight = alone({ kind: "turbine", x: 48, y: 14, phase: 0 });
  flight.step({ burn: false, vent: false, drop: true });
  expect(flight.sandbags).toBe(BAGS - 1);
  expect(flight.speedUp).toBeGreaterThan(15);
  for (let n = 0; n < 90; n++) flight.step(HOVER(flight));
  expect(flight.events.some((one) => one.what === "smash" && one.kind === "turbine")).toBe(true);
  for (let n = 0; n < 9; n++) flight.step({ burn: false, vent: false, drop: true });
  expect(flight.sandbags).toBe(0);
});

test("the storm catches who stays out of the wind, and stays behind who rides it", () => {
  const caught = (goal: (flight: Flight) => number) => {
    const flight = new Flight(3);
    let hits = 0;
    for (let n = 0; n < 60 * 28; n++) {
      flight.course.hazards = [];
      flight.step(HOVER(flight, goal(flight)));
      hits += flight.events.filter((one) => one.what === "hit" && one.by === "front").length;
      flight.events = [];
      flight.lives = LIVES;
    }
    return hits;
  };
  const way = (flight: Flight) => flight.course.streamAt(flight.x + 10)?.y ?? flight.y;
  expect(caught(way)).toBe(0);
  expect(caught((flight) => (way(flight) > 38 ? 20 : 56))).toBeGreaterThan(0);
  expect(new Flight(3).ahead).toBeLessThanOrEqual(FRONT.far);
});

test("a beaten boss leaves three to choose from, and the flight waits for that", () => {
  const flight = alone();
  flight.boss = { ...bossOf(LEVELS[0]!, 0, 0, MEDIUM), x: 60, hp: 1 };
  flight.boss.y = flight.y - 6;
  for (let n = 0; n < 60 * 6 && !flight.offers; n++) flight.step({ ...HOVER(flight, flight.boss!.y + 6), fire: true });
  expect(new Set(flight.offers!.map((one) => one.id)).size).toBe(3);
  const { x } = flight;
  run(flight, 1);
  expect(flight.x).toBe(x);
  const taken = flight.offers![1]!.id;
  flight.take(1);
  expect([flight.has(taken), flight.region]).toEqual([1, 1]);
  flight.step({ burn: true, vent: false });
  expect(flight.x).toBeGreaterThan(x);
});

test("a boss nobody beats leaves by itself, with nothing to choose", () => {
  const flight = alone();
  flight.boss = bossOf(LEVELS[0]!, 0, 0, MEDIUM);
  for (let n = 0; n < 60 * 45 && flight.boss; n++) {
    flight.safe = 1;
    flight.step(HOVER(flight));
  }
  expect([flight.region, flight.offers, flight.told.bosses]).toEqual([1, undefined, 0]);
});

test("the shield takes one hit, then needs a while", () => {
  const flight = alone();
  flight.upgrades.shield = 1;
  while (flight.isShielded) flight.step({ burn: false, vent: false });
  expect(flight.lives).toBe(LIVES);
  run(flight, 2);
  expect(flight.lives).toBe(LIVES - 1);
});

test("it gets faster and faster", () => {
  const speeds = [0, 1000, 3000, 6000, 10000].map(speedAt);
  expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
  expect(speeds.at(-1)! / speeds[0]!).toBeGreaterThan(1.7);
});

test("rock hangs into the sky only in a canyon, and shows there in every window", () => {
  const course = new Course(seeded(4), { level: LEVELS.findIndex((one) => one.parts.some(({ is }) => is === "canyon")) });
  course.reach(2900, -1);
  const canyon = course.streams.find((one) => one.moment === "canyon")!;
  expect(course.ceiling(canyon.from - 5)).toBe(Infinity);
  expect(course.ceiling((canyon.from + canyon.to) / 2)).toBeLessThan(64);
});

test("an espresso leaves the storm behind, harms nothing on its way, and there are only a few", () => {
  const flight = alone(bug(60, 38));
  flight.front = flight.x - FRONT.near - 4;
  const { cups, ahead } = flight;
  for (let n = 0; n < 60 * 1.6; n++) flight.step({ ...HOVER(flight), boost: n === 0 });
  expect(flight.cups).toBe(cups - 1);
  expect(flight.ahead).toBeGreaterThan(ahead + 12);
  expect(flight.lives).toBe(LIVES);
  for (let n = 0; n < 60 * 12; n++) flight.step({ ...HOVER(flight), boost: true });
  expect(flight.cups).toBeLessThan(CUPS);
});

test("a ring makes it faster for a moment", () => {
  const [one, other] = [alone(), alone()];
  one.course.rings = [{ x: one.x + 4, y: one.y }];
  other.course.rings = [];
  for (const flight of [one, other]) for (let n = 0; n < 60; n++) flight.step(HOVER(flight));
  expect(one.x).toBeGreaterThan(other.x + 4);
});

test("every level can be won, and each ends with its own boss", () => {
  LEVELS.forEach((level, n) => {
    // With what the bosses before it left, as whoever gets there has it.
    const flights = Array.from({ length: 6 }, (_, seed) => {
      const upgrades: { [id in UpgradeId]?: number } = {};
      const random = seeded(seed);
      for (let count = 0; count < n; count++) {
        const [one] = offer(random, (id) => upgrades[id] ?? 0);
        if (one) upgrades[one.id] = (upgrades[one.id] ?? 0) + 1;
      }
      return fly(seed * 7 + n, PILOTS.good!, 200, { level: n, upgrades });
    });
    expect(flights.some((flight) => flight.won)).toBe(true);
    expect(level.boss.name.length).toBeLessThan(18);
  });
  expect(new Set(LEVELS.map(({ boss }) => boss.name)).size).toBe(LEVELS.length);
});

test("each level has birds of its own, and a boss that takes more than the last", () => {
  expect(new Set(LEVELS.map(({ flies }) => flies.bird)).size).toBe(LEVELS.length);
  for (const { flies } of LEVELS) expect([flies.bird, FALLS[flies.bird]?.length ?? 0]).toEqual([flies.bird, 2]);
  // One comes back with half its strength.
  const takes = LEVELS.map(({ boss }) => boss.hp * (boss.trick === "returns" ? 1.5 : 1));
  expect(takes).toEqual([...takes].sort((a, b) => a - b));
});

test("no bird leaves the height it swings in, so that there is room beside it", () => {
  for (const way of ["waves", "dives", "flutters"] as const) {
    for (let time = 0; time < 30; time += 0.05) expect(Math.abs(swings(way, time, 2))).toBeLessThanOrEqual(1);
  }
});
