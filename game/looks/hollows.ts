// The rock around the ways through a pyramid and through ice.

import { mix, shade, type Canvas, type Color } from "../canvas";
import { chance, within, type View } from "../view";

export const STONE = 0xc79a56;
const BEHIND = 0x7a5630;
/** How high its side is where the way in ends. */
const SLOPE = 68;
/** Signs on the walls, some older than others: an eye, a bird, a wave, a man, a bug. */
const GLYPHS = [
  [".###.", "#.#.#", ".###.", "..#..", ".##.."],
  [".##..", "###..", ".####", "..##.", "..#.#"],
  ["#...#", ".#.#.", "..#..", "#...#", ".#.#."],
  ["..#..", ".###.", "#.#.#", "..#..", ".#.#."],
  ["#.#.#", ".###.", "#####", ".###.", "#.#.#"],
];

/** The ceiling of one column, from the top down to `rock`. */
export function drawCeiling(canvas: Canvas, x: number, spot: number, rock: number, is: "tomb" | "cave", scale: number, dip: (color: Color) => Color): void {
  if (is === "tomb") {
    const high = Math.max(3, Math.round(3.4 * scale));
    const stone = dip(STONE);
    for (let row = 0; row <= rock; row++) {
      const from = rock - row;
      const line = Math.floor(from / high);
      const joint = from % high === high - 1 || within(spot + line * 5, 11) === 0;
      canvas.set(x, row, shade(stone, joint ? 0.5 : 0.78 + 0.14 * chance(Math.floor((spot + line * 5) / 11), line)));
    }
    canvas.set(x, rock, shade(stone, 1.15));
    return;
  }
  const [light, dark] = [dip(0xc4e6f8), dip(0x6fa9cf)];
  for (let row = 0; row <= rock; row++) {
    // Broken faces, as the ice below has them.
    const face = chance(Math.floor((spot + row * 0.7) / 10), Math.floor((spot - row * 0.9) / 13));
    canvas.set(x, row, mix(dark, light, Math.floor(face * 5) / 6 + Math.max(0, 0.35 - (rock - row) * 0.05)));
  }
  // Small icicles all along: they stay.
  const drips = chance(spot, 41) < 0.3 ? 1 + Math.floor(chance(spot, 42) * 2.2 * scale) : 0;
  for (let row = 0; row <= drips; row++) canvas.set(x, rock + row, 0xf2fbff, 0.9);
}

/** What is behind one column between `top` and `bottom`: a wall with old signs, or ice. */
export function drawBehind({ canvas, scale }: View, x: number, spot: number, top: number, bottom: number, is: "tomb" | "cave", part: number, dip: (color: Color) => Color): void {
  if (is === "cave") return canvas.column(x, top, bottom, dip(0x3f7ea8), 0.62 * part);
  const wall = dip(BEHIND);
  const high = Math.max(4, Math.round(4.4 * scale));
  const middle = Math.round((top + bottom) / 2);
  // From picture to picture the same: it is counted from the column's own place.
  const wide = 9;
  const n = Math.floor(spot / wide);
  const column = within(spot, wide);
  const glyph = chance(n, 44) < 0.55 ? GLYPHS[Math.floor(chance(n, 45) * GLYPHS.length)]! : undefined;
  const pillar = within(spot, wide * 7) < 5;
  // From outside it is the slope of a pyramid.
  const slope = part < 1 ? Math.round(canvas.height - 1 - part * SLOPE * scale) : -9;
  for (let row = Math.max(0, top, slope); row <= bottom; row++) {
    const at = within(row - middle, 1000);
    let color = at % high === 0 ? shade(wall, 0.8) : wall;
    if (pillar) color = shade(wall, 1.25 - 0.12 * within(spot, wide * 7));
    else if (glyph && column >= 2 && column < 7 && row - middle >= -8 && row - middle < -3 && glyph[row - middle + 8]![column - 2] === "#") color = shade(wall, 1.75);
    canvas.set(x, row, row < slope + 3 ? dip(0xf0cf8a) : part < 0.75 ? mix(dip(STONE), color, part) : color);
  }
}
