import { expect, test } from "bun:test";

import { Canvas, mix, shade } from "./canvas";
import { OCTANTS } from "./cells";
import { Game } from "./game";
import { paintOne, STILL } from "./landmarks";
import { Output } from "./output";
import { nothingYet } from "./record";

/** A terminal, as far as the game uses one: the two colors of each cell, from above to below. */
class Terminal {
  readonly cells: { sign: string; ink: number; paper: number }[];
  constructor(readonly columns: number, rows: number) {
    this.cells = Array.from({ length: columns * rows }, () => ({ sign: "", ink: -1, paper: -1 }));
  }

  read(bytes: Uint8Array | undefined): void {
    let [at, ink, paper] = [0, -1, -1];
    for (const [sign, code, end] of new TextDecoder().decode(bytes).matchAll(/\x1b\[([?\d;]*)([A-Za-z])|[\s\S]/gu)) {
      const numbers = (code ?? "").split(";").map(Number);
      if (end === "H") at = (numbers[0]! - 1) * this.columns + numbers[1]! - 1;
      else if (end === "C") at += numbers[0] || 1;
      else if (end === "m") {
        while (numbers.length > 0) {
          const what = numbers.shift();
          if (what !== 38 && what !== 48) continue;
          const [, red, green, blue] = numbers.splice(0, 4);
          const color = (red! << 16) | (green! << 8) | blue!;
          if (what === 38) ink = color;
          else paper = color;
        }
      } else if (end === undefined) {
        this.cells[at++] = { sign, ink, paper };
      }
    }
  }
}

function apart(a: number, b: number): number {
  return Math.max(...[16, 8, 0].map((shift) => Math.abs(((a >> shift) & 255) - ((b >> shift) & 255))));
}

test("what the terminal shows is the picture, however long it goes on", () => {
  const [columns, rows] = [90, 26];
  const canvas = new Canvas(columns, rows);
  const terminal = new Terminal(columns, rows);
  const game = new Game({ ...nothingYet(), taught: 3 }, () => {}, () => 4);
  game.key("up");
  for (let n = 0; n < 200; n++) {
    if (n % 25 === 0) game.key("up");
    game.tick(1 / 60);
    game.draw(canvas);
    terminal.read(canvas.draw());
    if (n % 20 > 0) continue;
    let most = 0;
    const shown = canvas.shown();
    terminal.cells.forEach(({ sign, ink, paper }, at) => {
      const [column, row] = [at % columns, Math.floor(at / columns)];
      const mask = OCTANTS.indexOf(sign);
      if (mask < 0 || canvas.hasText(column, row)) return;
      for (let n = 0; n < 8; n++) most = Math.max(most, apart(shown[(row * 4 + (n >> 1)) * canvas.width + column * 2 + (n & 1)]!, mask & (1 << n) ? ink : paper));
    });
    // So little that nobody sees it, and it does not add up.
    expect(most).toBeLessThanOrEqual(7);
  }
});

test("colors are mixed and shaded for each channel", () => {
  expect(mix(0x102030, 0x304050, 0.5)).toBe(0x203040);
  expect(mix(0xff0000, 0x0000ff, 0.25)).toBe(0xbf0040);
  expect(shade(0x804020, 2)).toBe(0xff8040);
  expect(shade(0x804020, 0.5)).toBe(0x402010);
});

test("a landmark that is kept looks the same whenever it is painted, as long as no light goes on", () => {
  expect(STILL.length).toBeGreaterThan(10);
  for (const name of STILL) {
    for (const [from, to] of [[0, 0.1], [0.11, 0.2], [0.21, 0.3], [0.31, 0.4], [0.41, 1]] as const) {
      expect(paintOne(name, 12, 24, 3, from, 1)).toEqual(paintOne(name, 12, 24, 3, to, 77.7));
    }
  }
});

test("all is sent in order, in as many parts as the terminal takes, and nobody waits for it", () => {
  const got: number[] = [];
  const parts: (() => void)[] = [];
  let ended = false;
  const output = new Output((bytes, from, done) => {
    parts.push(() => {
      got.push(...bytes.slice(from, from + 2));
      done(null, Math.min(2, bytes.length - from));
    });
  });
  output.send(new Uint8Array([1, 2, 3, 4, 5]));
  output.send(new Uint8Array([6]));
  output.after(() => (ended = true));
  expect([output.isBehind, got.length]).toEqual([true, 0]);
  while (parts.length > 0) parts.shift()!();
  expect(got).toEqual([1, 2, 3, 4, 5, 6]);
  expect([output.isBehind, ended]).toEqual([false, true]);
});

test("a terminal that takes nothing now is asked again, and one that is gone ends it", async () => {
  const busy = Object.assign(new Error("busy"), { code: "EAGAIN" });
  let asked = 0;
  const output = new Output((bytes, _, done) => (asked++ === 0 ? done(busy, 0) : done(null, bytes.length)));
  output.send("a");
  expect(output.isBehind).toBe(true);
  await Bun.sleep(20);
  expect([asked, output.isBehind]).toEqual([2, false]);
  const gone = new Output((_bytes, _from, done) => done(Object.assign(new Error("gone"), { code: "EIO" }), 0));
  gone.send("a");
  expect(gone.isBehind).toBe(false);
});
