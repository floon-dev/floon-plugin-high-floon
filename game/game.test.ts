import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Agent, Status } from "../status";
import { Canvas, type Link } from "./canvas";
import { Game } from "./game";
import { keysIn, shapeIn, unfinishedIn, type Key } from "./keys";
import { LEVELS, TIPS } from "./levels";
import { canFly, ENDLESS, nothingYet, owed, readProgress, writeProgress, type Progress } from "./record";
import { UPGRADES } from "./upgrades";
import { grouped, lastOf, wrap } from "./words";

const RECORD: Progress = { ...nothingYet(), taught: 3 };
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

/** What goes to the terminal. */
function sent(canvas: Canvas): string {
  return new TextDecoder().decode(canvas.draw());
}

function shown(game: Game, columns = 84, rows = 30): string {
  const canvas = new Canvas(columns, rows);
  game.draw(canvas);
  return sent(canvas).replace(/\x1b\[[\d;?]*[A-Za-z]/g, "");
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
  const game = new Game(structuredClone(RECORD), () => {}, () => 4);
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

test("whoever lets it drop from the top and catches it late is there", () => {
  const drops = (game: Game) => {
    while (!game.flight.isLow && game.mode === "fly") {
      game.flight.safe = 9;
      game.tick(1 / 60);
    }
  };
  for (const way of ["key", "mouse"] as const) {
    const game = started();
    play(game, 3);
    game.flight.y = game.flight.course.ceiling(game.flight.x) - 12;
    game.key(way === "key" ? "up" : "hold");
    if (way === "mouse") {
      // Held for longer than nobody would be there, and let go.
      for (let n = 0; n < 60 * 5; n++) {
        game.flight.safe = 9;
        game.tick(1 / 60);
      }
      game.key("release");
    }
    drops(game);
    expect([way, game.mode, game.flight.isLow]).toEqual([way, "fly", true]);
  }
});

test("with nobody at the keys it waits, instead of crashing", () => {
  const game = started();
  play(game, 8, false);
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
  expect(record).toMatchObject({ best: 1234, stars: 62, taught: 4, balloon: "Sky blue" });
  expect(saved).toBeGreaterThan(0);
  // Whoever still taps does not miss it.
  game.key("up");
  expect(game.mode).toBe("over");
  play(game, 1.5, false);
  expect(shown(game)).toContain("New balloon: Sky blue");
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
  expect(sent(canvas)).toContain("hi");
  expect(canvas.draw()).toBeUndefined();
  canvas.set(7, 13, 0xff0000);
  expect(sent(canvas)).toContain("\x1b[4;4H");
});

test("keys, a held mouse button and what is unknown", () => {
  expect(keysIn("\rWsdAe")).toEqual(["take", "up", "down", "right", "left", "boost"]);
  // The arrows do nothing.
  expect(keysIn("\x1b[A\x1b[B\x1b[C\x1b[D")).toEqual([]);
  expect(keysIn(" p")).toEqual(["pause"]);
  expect(keysIn("\x1b[<2;10;5M\x1b[<2;10;5m")).toEqual(["right"]);
  expect(keysIn("\x1b[<0;10;5M\x1b[<32;11;5M\x1b[<0;11;5m\x1b[<64;1;1M")).toEqual([{ x: 9, row: 4 }, "release"]);
  expect(keysIn("\x1b")).toEqual(["back"]);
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
  expect(readProgress(folder).best).toBe(0);
  writeProgress(folder, { ...RECORD, best: 12 });
  expect(readProgress(folder).best).toBe(12);
  writeFileSync(join(folder, "record.json"), "{");
  expect(readProgress(folder).best).toBe(0);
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

test("the pause key stops a flight at any time and lets it go on", () => {
  const game = started();
  play(game, 1);
  expect(shown(game)).toContain("Space pauses");
  // While rising, too.
  game.key("up");
  game.key("pause");
  expect(game.mode).toBe("pause");
  expect(shown(game)).toContain("Fly on");
  // Held down, it does not go on and off.
  game.tick(0.5);
  for (let n = 0; n < 20; n++) {
    game.key("pause");
    game.tick(1 / 30);
  }
  expect(game.mode).toBe("count");
  game.tick(0.2);
  game.key("pause");
  expect(game.mode).toBe("pause");
  // Nothing else does.
  game.tick(0.5);
  game.key("pause");
  game.key("back");
  expect(game.mode).toBe("count");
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
    const record = readProgress(folder);
    return new Game(record, () => writeProgress(folder, record), () => 4);
  };
  const game = open();
  game.key("up");
  expect(game.flight.level).toBe(0);
  win(game, false);
  expect(game.mode).toBe("won");
  play(game, 2, false);
  expect(shown(game)).toContain("LOCALHOST COMPLETE");
  const again = open();
  again.key("up");
  // First what the boss left.
  expect(again.mode).toBe("pick");
  again.tick(1);
  again.key("take");
  // Then what is open now. It starts when the user says so, and with nothing else.
  expect(again.mode).toBe("next");
  for (const part of ["NEW LEVEL UNLOCKED", "2 · San Francache", "Thick fog"]) expect(shown(again)).toContain(part);
  expect(shown(again, 56, 16)).toContain("Fly");
  play(again, 1, false);
  again.key("up");
  again.press({ x: 0, row: 0 });
  expect(again.mode).toBe("next");
  again.tick(0.2);
  again.key("take");
  expect(again.mode).toBe("fly");
  expect(again.flight.level).toBe(1);
  expect(shown(again, 120)).toContain("2 · San Francache");
});

test("gold is without a hit, silver with one, bronze as the boss flew off; and no medal is lost", () => {
  const medal = (record: Progress, beaten: boolean, hits: number) => {
    record.level = 0;
    const game = new Game(record, () => {}, () => 4);
    game.key("up");
    while (game.mode !== "fly") {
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
  record.bosses = [0];
  for (const [key, near] of [["pause", true], ["boost", false]] as const) {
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
  expect([game.mode, owed(record)]).toEqual(["next", 0]);
  play(game, 1, false);
  game.key("take");
  expect([game.mode, game.flight.level]).toEqual(["fly", 1]);
  const [id] = Object.keys(record.upgrades) as (keyof typeof record.upgrades)[];
  expect(game.flight.has(id!)).toBe(1);
});

test("the overview says where one is, and flies only where one was or is next", () => {
  const record = { ...structuredClone(RECORD), level: 1, levels: { 0: { medal: 3, best: 4200 } } } as Progress;
  const game = new Game(record, () => {}, () => 4);
  game.key("down");
  for (const part of ["1 of 12", "2 · San Francache", "Not met yet"]) expect(shown(game)).toContain(part);
  game.key("left");
  for (const part of ["LEGACY CODE", "4,200", "3 of 36 medals"]) expect(shown(game)).toContain(part);
  game.key("right");
  game.key("right");
  expect(shown(game)).toContain("Arrive in San Francache");
  game.key("take");
  expect(game.mode).toBe("map");
  // Back on the title it is the next one again.
  game.key("quit");
  expect([game.mode, record.level]).toEqual(["title", 1]);
  expect([canFly(record, 2), canFly(record, ENDLESS)]).toEqual([false, true]);
});

test("in the overview the keys lead to the sides and up and down, and out of it", () => {
  const record = { ...structuredClone(RECORD), level: 1 } as Progress;
  const game = new Game(record, () => {}, () => 4);
  game.key("down");
  const at = (key: Key) => (game.key(key), record.level);
  expect([at("down"), at("down"), at("down"), at("down")]).toEqual([5, 9, ENDLESS, ENDLESS]);
  expect([at("up"), at("up"), at("up"), at("up"), at("left"), at("left")]).toEqual([8, 4, 0, 0, ENDLESS, 11]);
  expect(game.mode).toBe("map");
  game.key("quit");
  expect([game.mode, game.done]).toEqual(["title", false]);
});

test("what is drawn as a button or a card can be clicked", () => {
  const record = { ...structuredClone(RECORD), level: 1 } as Progress;
  const game = new Game(record, () => {}, () => 4);
  // Clicks in the middle of what says or does this.
  const click = (which: (one: Link) => boolean) => {
    const canvas = new Canvas(160, 44);
    game.draw(canvas);
    const one = canvas.links.find(which)!;
    game.press({ x: one.x + (one.wide >> 1), row: one.row + (one.tall >> 1) });
  };
  click((one) => one.does === "down");
  expect(game.mode).toBe("map");
  // Beside the cards nothing happens; a click marks one, another one flies there.
  game.press({ x: 0, row: 43 });
  click((one) => one.does === 7);
  expect([game.mode, record.level]).toEqual(["map", 7]);
  click((one) => one.does === 7);
  expect(game.mode).toBe("map");
  click((one) => one.does === "quit");
  expect(game.mode).toBe("title");
  click((one) => one.does === "boost");
  expect(game.mode).toBe("keys");
  click((one) => one.does === "take");
  click((one) => one.does === "down");
  click((one) => one.does === 0);
  expect([game.mode, record.level]).toEqual(["fly", 0]);
  // In flight every click is the burner, wherever it is.
  const before = game.flight.y;
  game.press({ x: 80, row: 20 });
  for (let n = 0; n < 30; n++) game.tick(1 / 60);
  expect(game.flight.y).toBeGreaterThan(before);
});

test("the keys are listed on the title and in a pause", () => {
  const game = new Game(structuredClone(RECORD), () => {}, () => 4);
  game.key("boost");
  for (const [columns, rows] of [[56, 16], [160, 44]] as const) expect(shown(game, columns, rows)).toContain("Throw a sandbag");
  game.key("pause");
  expect(game.mode).toBe("title");
  game.tick(0.5);
  game.key("pause");
  expect(game.mode).toBe("fly");
  game.tick(0.5);
  game.key("pause");
  expect(shown(game)).toContain("Drink an espresso");
});

test("after a fall it says what helps against what it was", () => {
  const game = started();
  game.flight.told.by = "goose";
  game.flight.over = true;
  game.tick(0.05);
  play(game, 2, false);
  expect(shown(game)).toContain("Birds: D shoots them");
  for (const by of Object.keys(TIPS)) expect(TIPS[by]!.length).toBeLessThanOrEqual(54);
});

test("every level is drawn, by day and by night", () => {
  for (let level = 0; level <= ENDLESS; level++) {
    const levels = Object.fromEntries(LEVELS.map((_, n) => [n, { medal: 1, best: 1 }])) as Progress["levels"];
    const upgrades = Object.fromEntries(UPGRADES.map(({ id, most }) => [id, most])) as Progress["upgrades"];
    const game = started({ ...RECORD, level, levels, upgrades });
    expect(game.flight.level).toBe(level === ENDLESS ? undefined : level);
    expect(shown(game).length).toBeGreaterThan(400);
  }
});

test("a record from before there were levels keeps its stars and its balloon", () => {
  const folder = mkdtempSync(join(tmpdir(), "high-floon-"));
  writeFileSync(join(folder, "record.json"), JSON.stringify({ best: 7267, far: 2100, stars: 130, flights: 9, lessons: 4, balloon: "Sky blue" }));
  expect(readProgress(folder)).toMatchObject({ best: 7267, stars: 130, balloon: "Sky blue", level: 0, levels: {} });
});

/** What a flight that is under way brought so far. */
function flown(record: Progress): Game {
  const game = new Game(record, () => {}, () => 4);
  game.key("up");
  game.flight.stars = 7;
  game.flight.score = 900;
  return game;
}

test("who leaves in the middle of a flight keeps its stars, and its best without an end", () => {
  const record = { ...structuredClone(RECORD), level: ENDLESS };
  const game = flown(record);
  game.leave();
  expect(record).toMatchObject({ stars: 7, best: 900 });
  // Only once.
  game.leave();
  expect(record.stars).toBe(7);
});

test("what came of a level stays as it was, however long one looks at it", () => {
  const record = structuredClone(RECORD);
  const game = flown(record);
  win(game, true);
  const { score, stars } = game.flight;
  play(game, 6, false);
  expect(game.mode).toBe("won");
  expect([game.flight.score, game.flight.stars, record.stars]).toEqual([score, stars, 7]);
  expect(shown(game)).toContain(`${grouped(score)} points`);
});

test("a pause made by hand stays, whatever an agent does", () => {
  const game = started();
  game.key("pause");
  game.hear(status([{ ...claude, state: "waiting" }]));
  expect(shown(game)).toContain("Claude needs you");
  game.hear(status([claude], { left: 1 }));
  game.hear(status([claude], { left: 1, back: 1 }));
  expect(game.mode).toBe("pause");
});

test("a mouse button held through the countdown rises after it", () => {
  const game = started();
  game.key("pause");
  game.tick(0.5);
  game.key("hold");
  expect(game.mode).toBe("count");
  for (let n = 0; n < 400 && game.mode === "count"; n++) game.tick(0.02);
  game.tick(0.3);
  game.tick(0.05);
  expect(game.flight.burning).toBe(true);
});

test("what was pressed right before a pause is not thrown after it", () => {
  const game = started();
  const { sandbags } = game.flight;
  game.key("left");
  game.key("pause");
  game.tick(0.5);
  game.key("up");
  play(game, 4);
  expect(game.flight.sandbags).toBe(sandbags);
});

test("each level remembers that its boss was reached", () => {
  const record = { ...structuredClone(RECORD), levels: { 0: { medal: 1, best: 5 } }, bosses: [0, 1], level: 0 } as Progress;
  const game = new Game(record, () => {}, () => 4);
  game.key("down");
  for (const part of ["To the boss", "From the start"]) expect(shown(game)).toContain(part);
  game.key("right");
  expect(shown(game)).toContain("To the boss");
});

test("the texts of agents can not steer the terminal, and wide signs keep their place", () => {
  const canvas = new Canvas(20, 3);
  canvas.text(0, 0, "a\x1b[2J\x07b");
  canvas.text(0, 1, "日本x");
  const drawn = sent(canvas);
  expect(drawn).not.toContain("\x1b[2J");
  expect(drawn).not.toContain("\x07");
  // Each at its place, whatever the terminal takes a wide one for.
  for (const part of ["\x1b[2;1H日", "\x1b[2;3H本", "\x1b[2;5Hx"]) expect(drawn).toContain(part);
  // Half of one has no room at the edge.
  canvas.text(19, 2, "日");
  expect(sent(canvas)).not.toContain("日");
});

test("half of a sequence waits for its end", () => {
  expect([unfinishedIn("w\x1b[<0;10"), unfinishedIn("w\x1b[<0;10;5M"), unfinishedIn("\x1b")]).toEqual([7, 0, 0]);
});

test("nonsense in the file is left out, and a file that cannot be read is put aside", () => {
  const folder = mkdtempSync(join(tmpdir(), "high-floon-"));
  const file = join(folder, "record.json");
  writeFileSync(file, JSON.stringify({ best: "much", stars: -4, balloon: 7, level: 99, levels: { localhost: { medal: 3, best: 8 }, atlantis: { medal: 2 }, parse: { medal: 9 } }, bosses: ["san-francache", "tokio", 3.5], upgrades: { magnet: 500, wings: 2 } }));
  const read = readProgress(folder);
  expect(read).toMatchObject({ best: 0, stars: 0, balloon: "Floon", level: 0, levels: { 0: { medal: 3, best: 8 } }, bosses: [1] });
  expect(read.upgrades).toEqual({ magnet: UPGRADES.find(({ id }) => id === "magnet")!.most });
  writeFileSync(file, '{"best": 12');
  readProgress(folder);
  expect(readFileSync(`${file}.broken`, "utf8")).toBe('{"best": 12');
});

test("what was reached is kept by the names of the levels", () => {
  const folder = mkdtempSync(join(tmpdir(), "high-floon-"));
  const record: Progress = { ...structuredClone(RECORD), level: 1, levels: { 0: { medal: 2, best: 10 } }, bosses: [1] };
  writeProgress(folder, record);
  expect(JSON.parse(readFileSync(join(folder, "record.json"), "utf8"))).toMatchObject({ level: "san-francache", levels: { localhost: { medal: 2 } }, bosses: ["san-francache"] });
  expect(readProgress(folder)).toEqual(record);
});

test("a progress that can not be kept is said, and nothing breaks", () => {
  const game = new Game({ ...structuredClone(RECORD) }, () => { throw new Error("disk full"); }, () => 4);
  game.key("up");
  win(game, true);
  play(game, 2, false);
  expect(shown(game)).toContain("could not be saved");
});

test("a window made too small pauses the flight, and says so", () => {
  const game = started();
  game.resize({ columns: 40, rows: 10 });
  expect(game.mode).toBe("pause");
  // To draw changes nothing.
  const other = started();
  expect(shown(other, 40, 10)).toContain("too small");
  expect(other.mode).toBe("fly");
});

test("nobody looks at the title: it rests at once, and wakes up with the look", () => {
  const game = new Game(structuredClone(RECORD), () => {}, () => 4);
  expect(game.rests).toBe(false);
  game.key("away");
  expect(game.rests).toBe(true);
  game.key("here");
  expect(game.rests).toBe(false);
});
