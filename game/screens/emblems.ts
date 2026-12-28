// What is new in a level, as a small picture: on its card in the overview.

import { grey, mix, shade, type Canvas, type Color } from "../canvas";
import type { RuleId } from "../levels";

const EMBLEMS: { readonly [rule in RuleId]: readonly string[] } = {
  farm: ["....r....", "..rrrrr..", ".rrrrrrr.", ".rwwwwwr.", ".rwkkkwr.", ".rwkkkwr.", ".rwkkkwr."],
  fog: ["..r...r..", "..r...r..", ".rrr.rrr.", "r.r.r.r.r", "rrrrrrrrr", "wwrwwwrww", ".wwwwwww."],
  gates: ["..yy.cc..", "..y...c..", "..y...c..", "yy.....cc", "..y...c..", "..y...c..", "..yy.cc.."],
  tomb: ["....y....", "...yys...", "...yys...", "..yyyss..", "..yykss..", ".yyykkss.", "yyyykksss"],
  dock: ["....k....", "...k.k...", "..k...k..", "ppppppppp", "pdpdpdpdp", "pdpdpdpdp", "ppppppppp"],
  forks: ["......ggg", ".....gg..", "....gg...", "wwwww....", "....rr...", ".....rr..", "......rrr"],
  climb: ["..kkkkk..", ".kkkkkkk.", ".kbwbwbk.", "kkbbbbbkk", "kkbrrrbkk", ".kkbbbkk.", "..kkkkk.."],
  power: ["....yyy..", "...yyy...", "..yyy....", ".yyyyyy..", "....yy...", "...yy....", "..y......"],
  beat: ["...wwwwww", ".wwccwccw", "wwcccwccw", "wwwwwwwww", "rrrrrrrrr", "wwwwwwwww", ".k.k.k.k."],
  flips: [".c.....p.", "ccc....p.", ".c.....p.", ".c.....p.", ".c.....p.", ".c....ppp", ".c.....p."],
  ice: ["....w....", ".w..w..w.", "..w.w.w..", "wwwwcwwww", "..w.w.w..", ".w..w..w.", "....w...."],
  burn: ["....r....", "...rr....", "..rrrr...", ".rroorr..", ".rooyor..", ".royyor..", "..oyyo..."],
};
const INKS: { [sign: string]: Color } = {
  r: 0xe8483f, o: 0xff9a3c, y: 0xffd84a, s: 0xb98a3a, w: 0xffffff, c: 0x6fd8ff, k: 0x3a2d28, b: 0xb98a68, p: 0xb06be0, d: 0x7a3fae, g: 0x58c86a,
};
/** How wide and high one is; twice that on a large card. */
export const EMBLEM = { wide: 9, high: 7 };

/** With its middle at a pixel; `open` as the level is, else dark. */
export function drawEmblem(canvas: Canvas, x: number, y: number, rule: RuleId, size: number, open: boolean): void {
  const left = Math.round(x - (EMBLEM.wide * size) / 2);
  const top = Math.round(y - (EMBLEM.high * size) / 2);
  const each = (draw: (x: number, y: number, color: Color) => void) => EMBLEMS[rule].forEach((row, down) => {
    for (let at = 0; at < row.length * size; at++) {
      const color = INKS[row[Math.floor(at / size)]!];
      if (color !== undefined) for (let n = 0; n < size; n++) draw(left + at, top + down * size + n, color);
    }
  });
  // First what is around it, so that it stands out from every sky.
  each((at, row) => {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) canvas.set(at + dx, row + dy, 0x10182c, 0.45);
  });
  each((at, row, color) => canvas.set(at, row, open ? color : shade(mix(color, grey(color), 0.7), 0.42)));
}
