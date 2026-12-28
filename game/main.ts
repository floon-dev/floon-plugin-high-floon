// The game as a program in a terminal: `bun game/main.ts <folder>`. The
// folder has what the agents do, and keeps the record.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { sayOver, sayPlaying, SAYS } from "../playing";
import { readStatus, toldAt } from "../status";
import { Canvas } from "./canvas";
import { Game } from "./game";
import { keysIn, shapeIn, unfinishedIn } from "./keys";
import { Output } from "./output";
import { readProgress, writeProgress } from "./record";
import { pictureFor } from "./terminal";

const FRAME = 1000 / 60;
/**
 * When a picture takes longer than this, in milliseconds, every second is left
 * out, until they are fast again: with one limit it would change to and fro.
 */
const SLOW = 14;
const FAST = 11;
/** So long the terminal may take for the last words, in milliseconds. */
const BYE = 500;
/** Asks for the size of a cell: fonts differ, and round things shall be round. */
const ASK = "\x1b[16t";

const folder = process.argv[2] ?? join(process.env.HOME ?? ".", ".high-floon");
mkdirSync(folder, { recursive: true });
const progress = readProgress(folder);
const game = new Game(progress, () => writeProgress(folder, progress));

game.suits = pictureFor(process.env);

const { stdin, stdout } = process;
const output = new Output();
// Another screen, no cursor, no wrapping, the mouse, and whether it is looked at.
const BEGIN = "\x1b[?1049h\x1b[?25l\x1b[?7l\x1b[?1000h\x1b[?1006h\x1b[?1004h\x1b]2;High Floon\x07";
const END = "\x1b[?1004l\x1b[?1006l\x1b[?1000l\x1b[?7h\x1b[?25h\x1b[0m\x1b[?1049l";

let left = false;
function leave(code = 0): void {
  if (left) return;
  left = true;
  // A terminal that reads nothing holds up even the exit.
  setTimeout(() => process.kill(process.pid, "SIGKILL"), BYE);
  game.leave();
  sayOver(folder);
  const end = () => {
    try {
      if (stdin.isTTY) stdin.setRawMode(false);
    } finally {
      // Also where the terminal is gone already: then there is nothing to put back.
      process.exit(code);
    }
  };
  // A picture may still be on its way: the terminal is put back after it.
  output.send(END);
  output.after(end);
}

/** Leaves the terminal as it was, and what went wrong in a file. */
function fail(problem: unknown): void {
  try {
    writeFileSync(join(folder, "crash.txt"), `${problem instanceof Error ? problem.stack : String(problem)}\n`);
  } finally {
    leave(1);
  }
}

let shape = 1;
const sized = () => new Canvas(stdout.columns || 80, stdout.rows || 24, shape, game.picture === "coarse");
let canvas = sized();
let resized = false;
let heard = 0;
let looks = 0;
let rested = false;
let slow = false;
/** A key or a click came: what it does is shown at once. */
let pressed = false;
let last = performance.now();
/** When the next picture is due, and how long one takes. */
let due = last;
let takes = 0;

/** Reads what the agents do, if that has changed. */
function listen(): void {
  const told = toldAt(folder);
  if (told === undefined || told === heard) return;
  const status = readStatus(folder);
  if (!status) return;
  heard = told;
  game.hear(status);
}

function frame(): void {
  const now = performance.now();
  const passed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (looks++ % 6 === 0) listen();
  game.tick(passed);
  if (game.done) return leave();
  if (resized || canvas.isSimple !== (game.picture === "coarse")) {
    resized = false;
    canvas = sized();
    game.resize(canvas);
    output.send("\x1b[0m\x1b[2J");
  }
  // The terminal is behind: no more until it caught up. And where nothing
  // moves, now and then is enough.
  const often = game.rests && rested ? 15 : game.isCalm ? 3 : slow ? 2 : 1;
  if (output.isBehind || (looks % often !== 0 && !pressed)) return;
  pressed = false;
  rested = game.rests;
  game.draw(canvas);
  const drawn = canvas.draw();
  if (drawn) output.send(drawn);
  takes += (performance.now() - now - takes) * 0.05;
  slow = takes > (slow ? FAST : SLOW);
}

/** One picture after the other, each at its time: a late one delays no other. */
function run(): void {
  frame();
  if (left) return;
  due = Math.max(due + FRAME, performance.now() - FRAME);
  setTimeout(run, Math.max(0, due - performance.now()));
}

if (stdin.isTTY) stdin.setRawMode(true);
stdin.setEncoding("utf8");
let begun = "";
stdin.on("data", (data) => {
  const all = begun + String(data);
  const cut = all.length - unfinishedIn(all);
  const read = all.slice(0, cut);
  begun = all.slice(cut);
  const told = shapeIn(read);
  if (told && told !== shape) {
    shape = told;
    resized = true;
  }
  pressed = true;
  keysIn(read).forEach((one) => (typeof one === "string" ? game.key(one) : game.press(one)));
});
stdin.on("end", () => leave());
stdout.on("resize", () => {
  resized = true;
  output.send(ASK);
});
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, () => leave());
process.on("uncaughtException", fail);
process.on("unhandledRejection", fail);
output.send(BEGIN + ASK);
game.resize(canvas);
sayPlaying(folder);
setInterval(() => left || sayPlaying(folder), SAYS);
listen();
run();
