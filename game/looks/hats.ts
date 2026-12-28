// What a boss wears: by its hat it is known from afar.

import type { Color } from "../canvas";
import type { View } from "../view";

export const HATS = {
  straw: ["....yyyyy....", "...yyyyyyy...", "...rrrrrrr...", "yyyyyyyyyyyyy"],
  flames: [".....r.......", "..r..rr..r...", "..rr.orr.rr..", ".rrorooroorr.", "..royyoyyor.."],
  beret: ["......k......", "...rrrrrrr...", ".rrrrrrrrrrr.", "..mmmmmmmmm.."],
  pharaoh: ["....yygyy....", "...ybybyby...", "..ybybybyby..", ".ybybybybyby.", "yybybybybybyy"],
  captain: ["..wwwwwwwww..", ".wwwwwywwwww.", "..bbbyyybbb..", "kkkkkkkkbbb.."],
  cowboy: ["....nn.nn....", "...nnnnnnn...", "...ddddddd...", "nn.nnnnnnn.nn", ".nnnnnnnnnnn."],
  crown: ["......g......", ".g..g.g.g..g.", "..g.g.g.g.g..", "..ggggggggg..", "..tgtgtgtgt.."],
  bowler: ["....kkkkk....", "...kkkkkkk...", "...kkkkkkk...", "...sssssss...", ".kkkkkkkkkkk."],
  lock: [".....sss.....", "....s...s....", "....s...s....", "...yyyyyyy...", "...yyykyyy...", "...yyykyyy..."],
  pirate: ["....kkkkk....", "..kkkwkwkkk..", ".kkkkkwkkkkk.", "kkkkkwkwkkkkk", "yyyyyyyyyyyyy"],
  bobble: ["......w......", ".....www.....", "....rrrrr....", "...rwrwrwr...", "..rrrrrrrrr..", "..wwwwwwwww.."],
  alarm: ["..yy.....yy..", ".yy.sssss.yy.", "...swwkwws...", "...swwkkws...", "...swwwwws...", "....sssss...."],
} as const satisfies Record<string, readonly string[]>;
export type Hat = keyof typeof HATS;

const INKS: { readonly [sign: string]: Color } = {
  y: 0xf2c84b, r: 0xe0453c, o: 0xff9a3c, k: 0x23232e, m: 0xa52c30, g: 0x86d3b0, t: 0x4f9c80, b: 0x2f55a8, w: 0xf6f4ee, n: 0xa8713d, d: 0x5b3820, s: 0xa9b2c3,
};

/** With its middle at `x` and its brim on `bottom`. */
export function drawHat({ canvas, light }: View, hat: Hat, x: number, bottom: number, size: number, part: number, paints: (color: Color) => Color): void {
  const rows = HATS[hat];
  const left = Math.round(x - (rows[0].length * size) / 2);
  const top = Math.round(bottom - rows.length * size) + 1;
  for (let y = 0; y < rows.length * size; y++) {
    const row = rows[Math.floor(y / size)]!;
    for (let dx = 0; dx < row.length * size; dx++) {
      const color = INKS[row[Math.floor(dx / size)]!];
      if (color !== undefined) canvas.set(left + dx, top + y, paints(color), part * (1 - light.night * 0.12));
    }
  }
}
