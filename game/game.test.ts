import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Agent, Status } from "../status";
import { Canvas } from "./canvas";
import { Game } from "./game";
import { keysIn, shapeIn, type Key } from "./keys";
import { LEVELS } from "./levels";
import { canFly, ENDLESS, owed, readRecord, writeRecord, type Record } from "./record";
import { UPGRADES } from "./upgrades";
import { grouped, lastOf, wrap } from "./words";

const RECORD: Record = { best: 0, far: 0, stars: 0, flights: 3, taught: 3, balloon: "Floon", level: 0, levels: {}, upgrades: {} };
const claude: Agent = { pane: "a", name: "Claude", project: "shop", state: "working" };

function status(agents: Agent[], more: Partial<Status> = {}): Status {
  return { agents, left: 0, back: 0, pauseWhenDone: false, ...more };
}

function started(record = RECORD): Game {
  const game = new Game(structuredClone(record), () => {}, () => 4);
  game.hear(status([claude]));
  game.tick(0.2);
  game.key("up");
  return game;
}

/** Goes on, with taps that keep the balloon up. */
function play(game: Game, seconds: number, taps = true): void {
  for (let n = 0; n < seconds * 30; n++) {
    if (taps && n % 13 === 0) game.key("up");
    game.tick(1 / 30);
  }
}

function shown(game: Game, columns = 84, rows = 30): string {
  const canvas = new Canvas(columns, rows);
  game.draw(canvas);
  return canvas.draw().replace(/\x1b\[[\d;?]*[A-Za-z]/g, "");
}

test("it pauses at once when an agent needs the user, and says what for", () => {
  const game = started();
  play(game, 1);
  const { x } = game.flight;
  game.hear(status([{ ...claude, state: "waiting", question: "Do you want to proceed?", about: "Bash command\nnpm test" }]));
  expect(game.mode).toBe("pause");
  play(game, 2, false);
  expect(game.flight.x).toBe(x);
  const text = shown(game);
  for (const part of ["Claude needs you", "Do you want to proceed?", "npm test"]) expect(text).toContain(part);
});

test("back from the agent it counts down and flies on, but not while one waits", () => {
  const game = started();
  const asks = status([{ ...claude, state: "waiting" }]);
  game.hear(asks);
  game.hear({ ...asks, left: 1 });
  game.hear({ ...asks, left: 1, back: 1 });
  expect(game.mode).toBe("pause");
  game.hear(status([claude], { left: 2, back: 1 }));
  game.hear(status([claude], { left: 2, back: 2 }));
  expect(game.mode).toBe("count");
  play(game, 3, false);
  expect(game.mode).toBe("fly");
});

test("an agent that waited before, or on the title, is no reason to stop", () => {
  const game = new Game({ ...RECORD }, () => {}, () => 4);
  const asks = status([{ ...claude, state: "waiting" }]);
  game.hear(asks);
  game.key("up");
  play(game, 0.5);
  game.hear(asks);
  expect(game.mode).toBe("fly");
});

test("one that is done sends a gift, or pauses where the user wants that", () => {
  const game = started();
  game.hear(status([{ ...claude, state: "idle" }]));
  expect(game.mode).toBe("fly");
  expect(game.flight.course.gifts.some((gift) => gift.from === "Claude")).toBe(true);
  const other = started();
  other.hear(status([{ ...claude, state: "idle" }], { pauseWhenDone: true }));
  expect(other.mode).toBe("pause");
  expect(shown(other)).toContain("Claude is done");
});

test("with nobody at the keys it waits, instead of crashing", () => {
  const game = started();
  play(game, 6, false);
  expect(game.mode).toBe("pause");
  expect(game.flight.lives).toBe(3);
  expect(game.rests).toBe(true);
});

test("whoever pauses by hand is not hurried on", () => {
  const game = started();
  game.key("pause");
  game.key("here");
  expect(game.mode).toBe("pause");
  play(game, 0.5, false);
  game.tick(0.5);
  game.key("up");
  expect(game.mode).toBe("count");
  // Q is beside W and A: in the middle of a flight it does nothing.
  game.key("quit");
  expect([game.mode, game.done]).toEqual(["count", false]);
  game.key("pause");
  game.key("quit");
  expect(game.done).toBe(true);
});

test("a flight counts for the record, and its stars open balloons", () => {
  let saved = 0;
  const record = { ...RECORD, stars: 59, level: ENDLESS };
  const game = new Game(record, () => saved++, () => 4);
  game.key("up");
  game.flight.stars = 3;
  game.flight.score = 1234.5;
  game.flight.over = true;
  game.tick(0.1);
  expect(record).toMatchObject({ best: 1234, stars: 62, flights: 4, balloon: "Sky blue" });
  expect(saved).toBeGreaterThan(0);
  // Whoever still taps does not miss it.
  game.key("up");
  expect(game.mode).toBe("over");
  play(game, 1.5, false);
  expect(shown(game)).toContain("A new balloon is yours");
  game.key("up");
  expect(game.mode).toBe("fly");
});

test("it draws in every size, also far too small", () => {
  for (const [columns, rows] of [[20, 5], [56, 16], [80, 22], [84, 38], [240, 70], [60, 90]] as const) {
    const game = started();
    expect(shown(game, columns, rows).length).toBeGreaterThan(columns);
  }
  expect(shown(started(), 40, 10)).toContain("too small");
});

test("only what changed is sent", () => {
  const canvas = new Canvas(10, 4);
  canvas.text(2, 1, "hi");
  expect(canvas.draw()).toContain("hi");
  expect(canvas.draw()).toBe("");
  canvas.set(3, 7, 0xff0000);
  expect(canvas.draw()).toContain("\x1b[4;4H");
});

test("keys, a held mouse button and what is unknown", () => {
  expect(keysIn("\rWsdAe")).toEqual(["take", "up", "down", "right", "left", "boost"]);
  // The arrows do nothing.
  expect(keysIn("\x1b[A\x1b[B\x1b[C\x1b[D")).toEqual([]);
  expect(keysIn(" ")).toEqual([]);
  expect(keysIn("\x1b[<2;10;5M\x1b[<2;10;5m")).toEqual(["right"]);
  expect(keysIn("\x1b[<0;10;5M\x1b[<32;11;5M\x1b[<0;11;5m\x1b[<64;1;1M")).toEqual(["hold", "release"]);
  expect(keysIn("\x1b")).toEqual(["pause"]);
  expect(keysIn("\x1b[5~\x1b[1;5Pz")).toEqual([]);
});

test("a font with tall cells is known, and makes nothing of it taller", () => {
  expect(shapeIn("\x1b[6;32;16t")).toBe(1);
  expect(shapeIn(" \x1b[6;31;13t")).toBeCloseTo(1.19, 2);
  expect(shapeIn("\x1b[6;0;0t")).toBeUndefined();
  expect(keysIn("\x1b[6;32;16t")).toEqual([]);
});

test("the record is kept, and a broken one is begun anew", () => {
  const folder = mkdtempSync(join(tmpdir(), "high-floon-"));
  expect(readRecord(folder).best).toBe(0);
  writeRecord(folder, { ...RECORD, best: 12 });
  expect(readRecord(folder).best).toBe(12);
  writeFileSync(join(folder, "record.json"), "{");
  expect(readRecord(folder).best).toBe(0);
});

test("numbers and long texts", () => {
  expect([grouped(999), grouped(12480.7), grouped(1234567)]).toEqual(["999", "12,480", "1,234,567"]);
  expect(wrap("one two three four", 8, 2)).toEqual(["one two", "three…"]);
  expect(lastOf("a\n\n  b\nc\nd", 9, 3)).toEqual(["b", "c", "d"]);
});

test("throwing something does not end rising, though it ends the repeating of the key", () => {
  const height = (keys: (n: number) => Key | undefined) => {
    const game = started();
    for (let n = 0; n < 24; n++) {
      const key = keys(n);
      if (key) game.key(key);
      game.tick(1 / 30);
    }
    return game.flight.y;
  };
  // The key is held for 15 pictures; in the other flight a shot comes in between.
  const held = height((n) => (n < 15 ? "up" : undefined));
  const shot = height((n) => (n < 10 ? "up" : n === 10 ? "right" : undefined));
  expect(Math.abs(held - shot)).toBeLessThan(3.5);
});

test("after a boss it waits for a choice, not for a key pressed by chance", () => {
  const game = started();
  game.flight.offers = [...UPGRADES.slice(0, 3)];
  game.tick(0.05);
  expect(game.mode).toBe("pick");
  game.key("up");
  expect(game.mode).toBe("pick");
  expect(shown(game)).toContain("Take one along");
  expect(shown(game, 60, 18)).toContain("Stars fly to you");
  // An agent comes first, and then the choice is still there.
  game.hear(status([{ ...claude, state: "waiting" }]));
  expect(game.mode).toBe("pause");
  game.hear(status([claude], { left: 1 }));
  game.hear(status([claude], { left: 1, back: 1 }));
  expect(game.mode).toBe("pick");
  game.tick(1);
  game.key("left");
  game.key("up");
  expect(game.mode).toBe("fly");
  expect(game.flight.has("magnet")).toBe(1);
});

test("the storm stands still too while it pauses", () => {
  const game = started();
  play(game, 1);
  const { ahead } = game.flight;
  game.key("pause");
  play(game, 5, false);
  expect(game.flight.ahead).toBe(ahead);
});

/** Ends the level that is flown, as its boss is gone. */
function win(game: Game, beaten: boolean, hits = 0): void {
  game.flight.told.bosses = beaten ? 1 : 0;
  game.flight.told.hits = hits;
  game.flight.won = true;
  game.tick(0.05);
}

test("arriving opens the next level, and what was reached is there after a restart", () => {
  const folder = mkdtempSync(join(tmpdir(), "high-floon-"));
  const open = () => {
    const record = readRecord(folder);
    return new Game(record, () => writeRecord(folder, record), () => 4);
  };
  const game = open();
  game.key("up");
  expect(game.flight.level).toBe(0);
  win(game, false);
  expect(game.mode).toBe("won");
  play(game, 2, false);
  expect(shown(game)).toContain("You arrived in Localhost");
  const again = open();
  again.key("up");
  // First what the boss left.
  expect(again.mode).toBe("pick");
  again.tick(1);
  again.key("take");
  expect(again.flight.level).toBe(1);
  expect(shown(again, 120)).toContain("2 · San Francache");
});

test("gold is without a hit, silver with one, bronze as the boss flew off; and no medal is lost", () => {
  const medal = (record: Record, beaten: boolean, hits: number) => {
    record.level = 0;
    const game = new Game(record, () => {}, () => 4);
    game.key("up");
    while (game.mode === "pick") {
      game.tick(1);
      game.key("take");
    }
    win(game, beaten, hits);
    return record.levels[0]!.medal;
  };
  expect([medal(structuredClone(RECORD), false, 0), medal(structuredClone(RECORD), true, 2), medal(structuredClone(RECORD), true, 0)]).toEqual([1, 2, 3]);
  const record = structuredClone(RECORD);
  expect([medal(record, true, 0), medal(record, false, 3)]).toEqual([3, 3]);
});

test("a boss that was reached can be tried again from there, or the level from its start", () => {
  const record = structuredClone(RECORD);
  const game = started();
  expect(game.flight.toBoss).toBeGreaterThan(1000);
  record.boss = 0;
  for (const [key, near] of [["up", true], ["boost", false]] as const) {
    const again = new Game(structuredClone(record), () => {}, () => 4);
    again.key("down");
    expect(again.mode).toBe("map");
    again.key(key);
    expect(again.mode).toBe("fly");
    expect(again.flight.toBoss < 400).toBe(near);
  }
});

test("each level brings an upgrade for all levels, and only once", () => {
  const record = structuredClone(RECORD);
  const game = new Game(record, () => {}, () => 4);
  game.key("up");
  win(game, true);
  expect(owed(record)).toBe(1);
  play(game, 2, false);
  game.key("up");
  expect(game.mode).toBe("pick");
  expect(shown(game)).toContain("LEGACY CODE left this");
  play(game, 1, false);
  game.key("take");
  expect([game.mode, owed(record), game.flight.level]).toEqual(["fly", 0, 1]);
  const [id] = Object.keys(record.upgrades) as (keyof typeof record.upgrades)[];
  expect(game.flight.has(id!)).toBe(1);
});

test("the overview says where one is, and flies only where one was or is next", () => {
  const record = { ...structuredClone(RECORD), level: 1, levels: { 0: { medal: 3, best: 4200 } } } as Record;
  const game = new Game(record, () => {}, () => 4);
  game.key("down");
  for (const part of ["1 of 12", "2 · San Francache", "Not flown to the end yet"]) expect(shown(game)).toContain(part);
  game.key("left");
  for (const part of ["LEGACY CODE", "4,200", "Gold"]) expect(shown(game)).toContain(part);
  game.key("right");
  game.key("right");
  expect(shown(game)).toContain("Arrive in San Francache first");
  game.key("up");
  expect(game.mode).toBe("map");
  // Back on the title it is the next one again.
  game.key("down");
  expect([game.mode, record.level]).toEqual(["title", 1]);
  expect([canFly(record, 2), canFly(record, ENDLESS)]).toEqual([false, true]);
});

test("every level is drawn, by day and by night", () => {
  for (let level = 0; level <= ENDLESS; level++) {
    const levels = Object.fromEntries(LEVELS.map((_, n) => [n, { medal: 1, best: 1 }])) as Record["levels"];
    const upgrades = Object.fromEntries(UPGRADES.map(({ id, most }) => [id, most])) as Record["upgrades"];
    const game = started({ ...RECORD, level, levels, upgrades });
    expect(game.flight.level).toBe(level === ENDLESS ? undefined : level);
    expect(shown(game).length).toBeGreaterThan(400);
  }
});

test("a record from before there were levels keeps its stars and its balloon", () => {
  const folder = mkdtempSync(join(tmpdir(), "high-floon-"));
  writeFileSync(join(folder, "record.json"), JSON.stringify({ best: 7267, far: 2100, stars: 130, flights: 9, lessons: 4, balloon: "Sky blue" }));
  expect(readRecord(folder)).toMatchObject({ best: 7267, stars: 130, balloon: "Sky blue", level: 0, levels: {} });
});
