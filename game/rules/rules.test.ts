import { expect, test } from "bun:test";

import type { BarKind, Hazard } from "../course";
import { MEDIUM } from "../difficulty";
import { Flight, LIVES } from "../flight";
import { LEVELS, type RuleId } from "../levels";
import { Autopilot, fly, PILOTS } from "../pilots";
import { DOWN, HANGS } from "../space";
import { STEP } from "../time";
import { flashAt } from "./power";

const levelWith = (rule: RuleId) => LEVELS.findIndex((one) => one.rule === rule);
/** A flight in the level of a rule, with only what the test puts in its way. */
function alone(rule: RuleId, ...hazards: Hazard[]): Flight {
  const flight = new Flight(1, { level: levelWith(rule) });
  Object.assign(flight.course, { hazards, gifts: [], rings: [], portals: [], fires: [], peaks: [], hay: [], drafts: [] });
  return flight;
}
const hover = (flight: Flight, goal = 38) => {
  const burns = flight.y + flight.speedUp * 0.28 < goal;
  return { burn: flight.turned ? !burns : burns, vent: false };
};
function run(flight: Flight, seconds: number, more = {}, goal = 38): void {
  for (let time = 0; time < seconds; time += STEP) flight.step({ ...hover(flight, goal), ...more });
}

test("each level has a rule of its own, which holds in parts of it with room between them", () => {
  expect(new Set(LEVELS.map((one) => one.rule)).size).toBe(LEVELS.length);
  for (const { parts } of LEVELS) {
    expect(parts.length).toBeGreaterThan(0);
    for (const [n, part] of parts.entries()) {
      expect(part.from).toBeGreaterThan(n === 0 ? 0 : parts[n - 1]!.to);
      expect(part.to).toBeLessThanOrEqual(1);
    }
  }
});

test("a wall costs a life, unless enough flares or a sandbag broke it", () => {
  const wall = (): Hazard => ({ kind: "wall", x: 60, y: 38, strength: 3 });
  const [idle, fires, throws] = [alone("tomb", wall()), alone("tomb", wall()), alone("tomb", wall())];
  run(idle, 1.6);
  run(fires, 1.6, { fire: true });
  throws.step({ ...hover(throws), drop: true });
  run(throws, 1.6);
  expect([idle, fires, throws].map((flight) => flight.lives)).toEqual([LIVES - 1, LIVES, LIVES]);
});

test("each stone has come down before the balloon is there", () => {
  let stones = 0;
  for (let seed = 0; seed < 4; seed++) {
    const flight = new Flight(seed, { level: LEVELS.findIndex((one) => one.rule === "tomb") });
    const autopilot = new Autopilot(seed, PILOTS.good!);
    while (!flight.boss) {
      flight.lives = LIVES;
      flight.step(autopilot.controls(flight));
      for (const one of flight.course.hazards) {
        if (one.kind !== "block" || one.done || Math.abs(one.x - flight.x) > one.half + 1) continue;
        expect(one.y).toBe(one.stops);
        stones++;
      }
    }
  }
  expect(stones).toBeGreaterThan(50);
});

test("where gravity is turned it falls up, the burner pushes down, and the sea hangs above", () => {
  const flight = alone("flips");
  flight.course.flips = [{ from: 20, to: 900 }];
  while (!flight.turned) flight.step(hover(flight));
  const { y } = flight;
  flight.speedUp = 0;
  for (let n = 0; n < 20; n++) flight.step({ burn: false, vent: false });
  expect(flight.y).toBeGreaterThan(y);
  for (let n = 0; n < 40; n++) flight.step({ burn: true, vent: false });
  expect(flight.speedUp).toBeLessThan(0);
  expect(flight.lives).toBe(LIVES);
  for (let n = 0; n < 240 && flight.lives === LIVES; n++) flight.step({ burn: false, vent: false });
  expect(flight.lives).toBe(LIVES - 1);
  expect(flight.y + DOWN).toBeLessThanOrEqual(HANGS + 0.001);
});

test("only the portal leads past where the world is missing", () => {
  const meets = (y: number) => {
    const flight = alone("flips", { kind: "void", x: 72, y: 38 });
    flight.course.portals = [{ x: 60, y, to: { x: 95, y: 26 } }];
    while (flight.x < 80) flight.step(hover(flight));
    return flight;
  };
  const [through, beside] = [meets(36.5), meets(58)];
  expect([through.lives, beside.lives]).toEqual([LIVES, LIVES - 1]);
  expect(through.x).toBeGreaterThan(94);
  expect(through.y).toBeLessThan(29);
});

test("ice makes it heavy; a fire below or an espresso takes it away", () => {
  const climbs = (ice: number) => {
    const flight = alone("ice");
    flight.ice = ice;
    for (let n = 0; n < 40; n++) flight.step({ burn: true, vent: false });
    return flight.y;
  };
  expect(climbs(0.9)).toBeLessThan(climbs(0) - 4);

  const passes = (goal: number) => {
    const flight = alone("ice");
    flight.ice = 0.6;
    flight.course.fires = [{ x: 70, y: 5, high: 20 }];
    while (flight.x < 82) flight.step(hover(flight, goal));
    return flight.ice;
  };
  expect(passes(25)).toBeLessThan(0.2);
  expect(passes(42)).toBeGreaterThan(0.6);

  const drinks = alone("ice");
  drinks.ice = 0.8;
  drinks.step({ ...hover(drinks), boost: true });
  expect(drinks.ice).toBeLessThan(0.1);
});

test("a snowball brings ice and costs no life", () => {
  const flight = alone("ice");
  flight.course.hazards = [{ kind: "shot", x: 30, y: flight.y, cold: true, speed: { x: 0, y: 0 } }];
  run(flight, 1);
  expect(flight.lives).toBe(LIVES);
  expect(flight.ice).toBeGreaterThan(0.35);
});

test("an avalanche reaches farther near the ground, a storm does not", () => {
  const [snow, storm] = [alone("ice"), new Flight(1)];
  expect(snow.leans(8)).toBeGreaterThan(5);
  expect(snow.leans(56)).toBeLessThan(-5);
  expect(storm.leans(8)).toBe(0);
});

test("each boss uses the rule of its level", () => {
  const meets: { [rule in RuleId]: (flight: Flight) => boolean } = {
    tomb: ({ course }) => course.hazards.some((one) => one.kind === "wall"),
    flips: ({ turned }) => turned,
    ice: ({ course }) => course.hazards.some((one) => one.kind === "shot" && one.cold === true),
    farm: (flight) => has(flight, "bale"),
    fog: ({ special }) => special.fog > 0.5,
    gates: (flight) => has(flight, "gate") && flight.special.open.length > 0,
    dock: (flight) => has(flight, "roller"),
    forks: (flight) => has(flight, "divider"),
    climb: ({ course }) => course.hazards.some((one) => one.kind === "shot" && one.barrel === true),
    power: ({ special }) => special.dark > 0.5,
    beat: (flight) => has(flight, "train"),
    burn: ({ special }) => special.fire > 25,
  };
  LEVELS.forEach(({ rule }, level) => {
    const flight = new Flight(5, { level, atBoss: true });
    let met = false;
    for (let n = 0; n < 60 * 25 && !met; n++) {
      flight.lives = LIVES;
      flight.step(hover(flight));
      met = flight.boss !== undefined && meets[rule](flight);
    }
    expect([rule, met]).toEqual([rule, true]);
  });
});

test("without an end it goes through all of them too", () => {
  const flight = new Flight(3);
  const seen = new Set<string>();
  for (let n = 0; n < 60 * 60 * 12 && flight.region < LEVELS.length + 1; n++) {
    flight.lives = LIVES;
    if (flight.offers) flight.take(0);
    if (flight.boss) flight.boss.hp = Math.min(flight.boss.hp, 1);
    if (flight.boss && flight.boss.age > 8) flight.boss.until = 0;
    flight.step({ ...hover(flight, flight.course.wayAt(flight.x + 14)), fire: true });
    if (flight.turned) seen.add("turned");
    if (flight.ice > 0.3) seen.add("ice");
    const inside = flight.course.hollowAt(flight.x);
    if (inside) seen.add(inside.is);
    flight.events = [];
  }
  expect([...seen].sort()).toEqual(["canyon", "cave", "fork", "ice", "tomb", "turned"]);
  // The ice stays behind with its level.
  expect(flight.ice).toBe(0);
});

/** What a player has by the later levels: one more from each boss. */
const UPGRADED = { burner: 2, heart: 1, flares: 2, bags: 1, cups: 1, shield: 1, magnet: 1 };

test("whoever is good gets through each of them more often than not", () => {
  const often = LEVELS.map(({ rule }, level) => ({ rule, won: Array.from({ length: 36 }, (_, seed) => fly(seed * 11 + 3, PILOTS.good!, 200, { level, upgrades: UPGRADED })).filter((one) => one.won).length }));
  expect(often.filter((one) => one.won <= 18)).toEqual([]);
}, 30_000);

function has({ course }: Flight, is: BarKind): boolean {
  return course.hazards.some((one) => one.kind === "bar" && one.is === is);
}

type Bar = Hazard & { kind: "bar" };

test("hay is soft, the ground beside it is not", () => {
  const lands = (soft: boolean) => {
    const flight = alone("farm");
    flight.course.hay = soft ? [{ from: -10, to: 500 }] : [];
    for (let n = 0; n < 60 * 3; n++) flight.step({ burn: false, vent: true });
    return flight.told.hits;
  };
  expect(lands(true)).toBe(0);
  expect(lands(false)).toBeGreaterThan(0);
});

test("a flare burns a hole into the fog, and it closes again", () => {
  const flight = alone("fog");
  flight.special.fog = 1;
  flight.step({ ...hover(flight), fire: true });
  run(flight, 0.3);
  expect(flight.special.holes.length).toBeGreaterThan(0);
  run(flight, 5);
  expect(flight.special.holes).toEqual([]);
});

test("only the bracket that fits closes what was opened", () => {
  const through = (sign: string) => {
    const flight = alone("gates");
    flight.special.open = ["}"];
    flight.course.hazards = [{ kind: "bar", is: "gate", x: 50, y: flight.y, half: 1.2, tall: 40, sign, rests: true }];
    run(flight, 2);
    return { hits: flight.told.hits, open: flight.special.open };
  };
  expect(through("}")).toEqual({ hits: 0, open: [] });
  expect(through("]").hits).toBe(1);
});

test("a container swings on its rope, and three flares take it off", () => {
  const flight = alone("dock");
  const load: Bar = { kind: "bar", is: "load", x: 120, y: 36, home: { x: 120, long: 36 }, half: 4.6, tall: 6.5, tough: 3, phase: 0 };
  flight.course.hazards = [load];
  const places = new Set<number>();
  for (let n = 0; n < 60; n++) {
    flight.step(hover(flight));
    places.add(Math.round(load.x));
  }
  expect(places.size).toBeGreaterThan(5);
  const other = alone("dock");
  const near: Bar = { kind: "bar", is: "load", x: 60, y: other.y - 5, half: 4.6, tall: 9, tough: 3, home: { x: 60, long: 72 - other.y + 5 }, phase: 0 };
  other.course.hazards = [near];
  for (let n = 0; n < 60 && !near.thrown; n++) other.step({ ...hover(other), fire: true });
  expect(near.thrown).toBeDefined();
});

test("the narrow side of a fork is rewarded, the other one is not", () => {
  const takes = (y: number) => {
    const flight = alone("forks");
    flight.y = y;
    flight.course.hazards = [{ kind: "bar", is: "divider", x: 40, y: 36, half: 10, tall: 5, sign: "up" }];
    const said: string[] = [];
    for (let n = 0; n < 90; n++) {
      flight.step(hover(flight, y));
      for (const one of flight.events) if (one.what === "says") said.push(one.text);
      flight.events = [];
    }
    return said;
  };
  expect(takes(50)).toEqual(["Fast-forward!"]);
  expect(takes(20)).toEqual([]);
});

test("warm air lifts the balloon", () => {
  const rises = (warm: boolean) => {
    const flight = alone("climb");
    flight.course.drafts = warm ? [{ from: 0, to: 200 }] : [];
    for (let n = 0; n < 40; n++) flight.step({ burn: false, vent: false });
    return flight.y;
  };
  expect(rises(true)).toBeGreaterThan(rises(false) + 5);
});

test("lightning comes again and again, and the bridge stands still when one is there", () => {
  const lit = Array.from({ length: 63 }, (_, n) => flashAt(n / 10));
  expect(lit.filter((one) => one === 1).length).toBeGreaterThanOrEqual(3);
  expect(Math.min(...lit)).toBe(0);
  const flight = alone("power");
  const bridge: Bar = { kind: "bar", is: "bridge", x: 160, y: 15, half: 2.6, tall: 30, moves: { from: 30, to: 12 } };
  flight.course.hazards = [bridge];
  while (bridge.x - flight.x > flight.speed * 0.7) flight.step(hover(flight));
  expect(bridge.tall).toBeCloseTo(12, 1);
});

test("one of the rails is always free, and an .await stops the trains", () => {
  const flight = new Flight(8, { level: levelWith("beat") });
  let most = 0;
  for (let n = 0; n < 60 * 40 && !flight.boss; n++) {
    flight.lives = LIVES;
    flight.step(hover(flight, flight.course.wayAt(flight.x + 14)));
    most = Math.max(most, new Set(flight.course.hazards.filter((one) => one.kind === "bar" && one.is === "train" && !one.done).map((one) => one.y)).size);
  }
  expect(most).toBe(2);
  const stops = alone("beat");
  const train: Bar = { kind: "bar", is: "train", x: 300, y: 20, half: 24, tall: 7.5, speed: -95 };
  stops.course.hazards = [train, { kind: "bar", is: "await", x: 6, y: stops.y, half: 2, tall: 15, rests: true }];
  run(stops, 0.5);
  const at = train.x;
  run(stops, 1);
  expect(train.x).toBe(at);
  run(stops, 2);
  expect(train.x).toBeLessThan(at);
});

test("the fire below burns whoever is too low", () => {
  const burns = (y: number) => {
    const flight = alone("burn");
    flight.special.surge = 3;
    for (let n = 0; n < 110; n++) flight.step(hover(flight, y));
    return flight.told;
  };
  expect(burns(24)).toMatchObject({ with: "fire" });
  expect(burns(52).hits).toBe(0);
});

test("a difficulty changes only its numbers, and medium is what the levels are made for", () => {
  const plain = fly(3, PILOTS.some!, 40, { level: 4 });
  const medium = fly(3, PILOTS.some!, 40, { level: 4, difficulty: MEDIUM });
  expect([medium.x, medium.score]).toEqual([plain.x, plain.score]);
  const easy = new Flight(3, { level: 4, difficulty: { crowd: 0.7, waits: 1.4, boss: 0.7, chase: 0.95, lives: 5 } });
  expect(easy.lives).toBe(5);
  expect(easy.course.hazards.length).toBeLessThan(new Flight(3, { level: 4 }).course.hazards.length);
});
