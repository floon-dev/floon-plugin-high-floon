// The game as a program in a terminal: `bun game/main.ts <folder>`. The
// folder has what the agents do, and keeps the record.

import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { readStatus } from "../status";
import { Canvas } from "./canvas";
import { Game } from "./game";
import { keysIn, shapeIn } from "./keys";
import { readRecord, writeRecord } from "./record";

const FRAME = 1000 / 60;
/** So much a picture may take, in milliseconds, until every second is left out. */
const SLOW = 11;
/** Asks for the size of a cell: fonts differ, and round things shall be round. */
const ASK = "\x1b[16t";

const folder = process.argv[2] ?? join(process.env.HOME ?? ".", ".gone-ballooning");
mkdirSync(folder, { recursive: true });
const record = readRecord(folder);
const game = new Game(record, () => writeRecord(folder, record));

const { stdin, stdout } = process;
// Another screen, no cursor, no wrapping, the mouse, and whether it is looked at.
const BEGIN = "\x1b[?1049h\x1b[?25l\x1b[?7l\x1b[?1000h\x1b[?1006h\x1b[?1004h\x1b]2;Gone Ballooning\x07";
const END = "\x1b[?1004l\x1b[?1006l\x1b[?1000l\x1b[?7h\x1b[?25h\x1b[0m\x1b[?1049l";

function leave(): never {
  stdout.write(END);
  if (stdin.isTTY) stdin.setRawMode(false);
  process.exit(0);
}

let canvas = new Canvas(stdout.columns || 80, stdout.rows || 24);
let shape = 1;
let resized = false;
let full = false;
let heard = 0;
let looks = 0;
let rested = false;
let last = performance.now();
/** When the next picture is due, and how long one takes. */
let due = last;
let takes = 0;

/** Reads what the agents do, if that has changed. */
function listen(): void {
  try {
    const changed = statSync(join(folder, "agents.json")).mtimeMs;
    if (changed === heard) return;
    const status = readStatus(folder);
    if (!status) return;
    heard = changed;
    game.hear(status);
  } catch {
    // Without floon there are no agents: it is a game all the same.
  }
}

function frame(): void {
  const now = performance.now();
  const passed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (looks++ % 6 === 0) listen();
  game.tick(passed);
  if (game.done) leave();
  if (resized) {
    resized = false;
    canvas = new Canvas(stdout.columns || 80, stdout.rows || 24, shape);
    stdout.write("\x1b[0m\x1b[2J");
  }
  // The terminal is behind: no more until it caught up. And where nothing
  // moves, now and then is enough.
  const often = game.rests && rested ? 15 : takes > SLOW ? 2 : 1;
  if (full || looks % often !== 0) return;
  rested = game.rests;
  game.draw(canvas);
  const drawn = canvas.draw();
  if (drawn) full = !stdout.write(drawn);
  takes += (performance.now() - now - takes) * 0.05;
}

/** One picture after the other, each at its time: a late one delays no other. */
function run(): void {
  frame();
  due = Math.max(due + FRAME, performance.now() - FRAME);
  setTimeout(run, Math.max(0, due - performance.now()));
}

if (stdin.isTTY) stdin.setRawMode(true);
stdin.setEncoding("utf8");
stdin.on("data", (read) => {
  const told = shapeIn(String(read));
  if (told && told !== shape) {
    shape = told;
    resized = true;
  }
  keysIn(String(read)).forEach((key) => game.key(key));
});
stdin.on("end", leave);
stdout.on("resize", () => {
  resized = true;
  stdout.write(ASK);
});
stdout.on("drain", () => (full = false));
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, leave);
stdout.write(BEGIN + ASK);
listen();
run();
