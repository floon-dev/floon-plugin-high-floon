// The keys and what they do, all in one place.

import type { Canvas } from "../canvas";
import { cut } from "../words";
import { BOX, DIM, gap, keyName, keys, line, roomIn, sheet, type Part } from "./ui";

const CONTROLS: readonly [key: string, does: string, more: string][] = [
  ["W", "Rise", "let go to sink"],
  ["S", "Sink faster", ""],
  ["D", "Fire a flare", "at birds, planes, bugs, walls"],
  ["A", "Throw a sandbag", "at what is below; it lifts you"],
  ["E", "Drink an espresso", "fast, and nothing harms you"],
  ["Space", "Pause", ""],
];

/** A row for each key. */
export function controls(need?: number): Part[] {
  return CONTROLS.map(([name, does, more], n): Part => ({
    rows: 1, need: need === undefined ? undefined : need + (CONTROLS.length - n) / 10,
    draw: (canvas, { x, row, wide }) => {
      keyName(canvas, x + 6, row, name);
      canvas.text(x + 8, row, does, { back: BOX, bold: true });
      if (more) canvas.text(x + 9 + does.length, row, cut(more, wide - 9 - does.length), { color: DIM, back: BOX });
    },
  }));
}

const WIDE = 54;

export function drawControls(canvas: Canvas): void {
  const wide = roomIn(canvas, WIDE);
  sheet(canvas, [
    gap(2), ...controls(), gap(3),
    line("Mouse: left rises, right fires, middle drinks", { color: DIM, need: 6 }), gap(2),
    line("In the wind you are fast, and points count more", { color: DIM, need: 5 }),
    line("Hit or pass closely, one after the other: a combo", { color: DIM, need: 4 }), gap(1),
    keys([{ key: "Space", says: "Back", main: true }], wide),
  ], wide, undefined, "KEYS");
}
