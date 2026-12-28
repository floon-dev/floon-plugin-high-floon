// Gitza: stones, walls, torches, and the dark around them.

import { FIRE, FLAMES, stamp, tone } from "../figures";
import type { Hazard } from "../course";
import { BLOCK, THICK } from "../hits";
import { clamp } from "../space";
import { chance, within, type View } from "../view";
import { STONE } from "./hollows";
import { shine, shinesOf } from "./shines";

/** Metres from one torch to the next. */
const TORCHES = 62;

const EYE = ["...sssssss...", ".sswwwwwwwss.", "swwwoyyowwws.", "swwwoyyowwwws", ".sswwoowwwss.", "...sssssss...", "...s.....s...", "..ss......ss.", "..s........s."];

/** A stone in the ceiling, or on its way. */
export function drawBlock(view: View, one: Hazard & { kind: "block" }, x: number, y: number): void {
  const { canvas, across, scale, time, flight } = view;
  const wide = Math.round(one.half * across);
  const tall = Math.round((one.tall / 2) * scale);
  const loose = one.falls === 0 && (one.x - one.half - flight.x) / flight.speed < BLOCK.warns;
  const at = x + (loose ? Math.round(Math.sin(time * 60)) : 0);
  for (let dx = -wide; dx <= wide; dx++) {
    for (let dy = -tall; dy <= tall; dy++) {
      const [side, high] = [wide - Math.abs(dx), tall - Math.abs(dy)];
      const edge = Math.min(side, high);
      const above = high <= side ? dy < 0 : dx < 0;
      // Lit at the upper left, with a frame that is carved in.
      const step = edge < 2 ? (above ? 1.4 : -2) : edge === 4 ? (above ? -1.6 : 0.8) : chance(dx * 3 + dy * 7, 61) < 0.05 ? -0.8 : 0;
      canvas.set(at + dx, y + dy, tone(STONE, step));
    }
  }
  // Its sign: an eye.
  stamp(canvas, at - 6, y - 4, EYE, { s: tone(STONE, -2.4), w: tone(STONE, 2), o: 0xff7a3c, y: 0xffd84a });
  if (!one.hangs) return;
  const top = view.y(flight.course.ceiling(one.x));
  for (const side of [-1, 1]) for (let row = top; row < y - tall; row++) for (const dx2 of [0, 1]) canvas.set(at + side * (wide - 4) + dx2, row, row % 4 < 2 ? 0xb9bfcc : 0x6a7080);
}

/** A wall across the way, with a crack: more of it with each hit. */
export function drawWall(view: View, one: Hazard & { kind: "wall" }, x: number): void {
  const { canvas, across, scale } = view;
  const wide = Math.max(2, Math.round(THICK.wall * across));
  const { top, bottom } = spanOf(view, one.x);
  const high = Math.max(3, Math.round(3.6 * scale));
  for (let row = Math.max(0, top); row <= bottom; row++) {
    const line = Math.floor((row - top) / high);
    for (let dx = -wide; dx <= wide; dx++) {
      const joint = (row - top) % high === 0 || within(dx + (line % 2) * 6, 12) === 0;
      canvas.set(x + dx, row, tone(0xa8763c, joint ? -2.4 : (row - top) % high === 1 ? 1 : Math.abs(dx) > wide - 2 ? -1.2 : chance(line, dx >> 3) < 0.4 ? -0.5 : 0));
    }
  }
}

function spanOf({ y, canvas, flight }: View, at: number): { top: number; bottom: number } {
  const { course } = flight;
  const above = course.ceiling(at);
  return { top: above < Infinity ? y(above) : 0, bottom: Math.min(canvas.height - 1, y(course.ground(at))) };
}

/** What is seen in the dark too: what warns, and what looks out of it. */
export function drawGlow(view: View, one: Hazard): void {
  if (one.thrown) return;
  const { canvas, time, flight, scale, across } = view;
  const x = view.x(one.x);
  if (x < -20 || x > canvas.width + 20) return;
  if (one.kind === "bug") {
    const y = view.y(one.y);
    for (const dx of [-6, -5]) for (const dy of [0, 1]) canvas.set(x + dx, y + dy, 0xff4a3c);
    return;
  }
  if (one.kind === "wall") {
    // Light falls through where it cracks.
    const { top, bottom } = spanOf(view, one.x);
    const hurt = (one.hurt ?? 0) / one.strength;
    let at = x;
    for (let row = Math.max(0, top); row <= bottom; row++) {
      if (row % 3 === 0) at = clamp(at + Math.round((chance(row, 46) - 0.5) * 4), x - 2, x + 2);
      const part = 0.55 + 0.35 * Math.sin(time * 6 + row * 0.3);
      canvas.set(at, row, 0xffb84a, part);
      canvas.set(at + 1, row, 0xfff0b0, part);
      if (hurt > 0) for (let dx = 1; dx <= 1 + hurt * 2; dx++) if (chance(row, 47 + dx) < hurt) canvas.set(at + (row % 2 === 0 ? dx : -dx), row, 0xffe9a0, 0.9);
    }
    return;
  }
  if (one.kind !== "block") return;
  const soon = (one.x - one.half - flight.x) / flight.speed;
  if (one.y === one.stops || soon > BLOCK.warns) return;
  // Where it will be, before it is there; and dust below it.
  const wide = Math.round(one.half * across);
  const tall = Math.round((one.tall / 2) * scale);
  const y = view.y(one.stops);
  const lit = Math.floor(time * 12) % 2 === 0 ? 0.75 : 0.35;
  for (let dx = -wide; dx <= wide; dx++) for (const dy of [-tall, tall]) if (within(dx, 3) < 2) canvas.set(x + dx, y + dy, 0xff7a3c, lit);
  for (let dy = -tall; dy <= tall; dy++) for (const dx of [-wide, wide]) if (within(dy, 3) < 2) canvas.set(x + dx, y + dy, 0xff7a3c, lit);
  const top = view.y(flight.course.ceiling(one.x));
  for (let n = 0; n < 9; n++) {
    const fall = within(time * 1.7 + n * 0.37, 1);
    canvas.set(x + Math.round((chance(n, 48) - 0.5) * 2 * wide), Math.round(top + 2 + fall * 10 * scale), 0xe8c88a, 1 - fall);
  }
}

const DARK = 0x070410;

/** How dark it is while the boss of the tomb is there: it blows the light out, again and again. */
function gloomOf({ flight }: View): number {
  const { boss, place } = flight;
  if (place.rule !== "tomb" || !boss || boss.beaten !== undefined) return 0;
  return clamp(Math.sin(boss.age * 0.55 - 1) * 2.4, 0, 0.94);
}

/** Takes the light away, but for what shines; `fire` is how much the burner does. */
export function drawDark(view: View, fire: number): void {
  const { canvas, flight, from, wide, across, time } = view;
  const { course } = flight;
  const gloom = gloomOf(view);
  if (gloom === 0 && !course.streams.some((one) => one.moment === "tomb" && one.from < from + wide && one.to > from)) return;
  const { width } = canvas;
  const shines = shinesOf(canvas);
  // Daylight falls in at both ends.
  for (let x = 0; x < width; x++) {
    const inside = course.hollowAt(from + x / across);
    const day = 1 - Math.max(gloom, inside?.is === "tomb" ? clamp((inside.part - 0.45) * 2.2, 0, 0.94) : 0);
    for (let at = x; at < shines.length; at += width) shines[at] = day;
  }
  // The burner lights what is ahead farther than what is behind.
  shine(view, { x: flight.x, y: flight.middle, far: 25 + 15 * fire, strong: 0.9 + 0.25 * fire }, 1.75);
  for (const flare of flight.flares) shine(view, { ...flare, far: 11, strong: 0.8 });
  for (let n = Math.floor(from / TORCHES); n * TORCHES < from + wide + 14; n++) {
    const x = n * TORCHES + 9;
    if ((course.hollowAt(x)?.part ?? 0) < 0.5) continue;
    shine(view, { x, y: torchAt(view, x), far: 13 + Math.sin(time * 9 + n), strong: 0.75 });
  }
  canvas.lit(shines, DARK);
}

function torchAt({ flight }: View, x: number): number {
  return (flight.course.ground(x) + flight.course.ceiling(x)) / 2 + 3;
}

/** The torches on the walls, over the dark. */
export function drawTorches(view: View): void {
  const { canvas, flight, from, wide, time } = view;
  for (let n = Math.floor(from / TORCHES); n * TORCHES < from + wide; n++) {
    const metre = n * TORCHES + 9;
    const inside = flight.course.hollowAt(metre);
    if (inside?.is !== "tomb" || inside.part < 0.5) continue;
    const [x, y] = [view.x(metre), view.y(torchAt(view, metre))];
    const flicker = Math.floor(time * 11 + n) % 3;
    canvas.figure(() => {
      for (let row = 1; row <= 9; row++) for (let dx = 0; dx < 3; dx++) canvas.set(x - 1 + dx, y + row, row < 3 ? 0xffc93c : dx === 0 ? 0x9a6a3c : 0x6b4428);
      stamp(canvas, x - 2 + (flicker === 0 ? 1 : 0), y - 7, FLAMES[flicker === 1 ? 1 : 2]!, FIRE);
    });
  }
}
