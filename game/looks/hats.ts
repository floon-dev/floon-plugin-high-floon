// What a boss wears: by its hat it is known from afar.

import { art, once, type Art, type Pen } from "../art";
import type { Canvas, Color } from "../canvas";
import { shade } from "../canvas";
import { CAPTAIN } from "../figures";

export type Hat = "straw" | "flames" | "beret" | "pharaoh" | "captain" | "cowboy" | "crown" | "bowler" | "lock" | "pirate" | "bobble" | "alarm";

const GOLD = 0xffc93c;
/** Each 37 wide, with its brim on the lowest row. */
const [WIDE, TALL] = [37, 22];
const LOOKS: { readonly [hat in Hat]: (pen: Pen) => void } = {
  straw: (pen) => {
    pen.oval(18.5, 11, 10, 9, 0xf2c84b).box(9, 12, 19, 5, 0xe0453c).oval(18.5, 18.6, 18, 3.4, 0xf2c84b);
    for (let x = 4; x < 34; x += 4) pen.line(x, 18, x + 1, 20, 0xc9942e);
    for (let x = 12; x < 26; x += 4) pen.line(x, 5 + Math.abs(x - 18) / 4, x, 10, 0xd6a636);
    // Somebody chewed on it.
    pen.line(26, 12, 31, 7, 0x8fbf5a).oval(31, 6, 1.6, 2, 0xff8fae);
  },
  flames: (pen) => {
    pen.face([[4, 22], [2, 13], [7, 16], [8, 6], [13, 12], [17, 0], [22, 11], [27, 4], [29, 14], [35, 9], [33, 22]], 0xf2553a, true);
    pen.face([[7, 22], [7, 17], [10, 18], [11, 11], [15, 16], [18, 6], [21, 15], [26, 9], [27, 18], [31, 15], [30, 22]], 0xff932e, true);
    pen.face([[11, 22], [12, 17], [16, 19], [18, 12], [21, 19], [25, 15], [26, 22]], 0xffd84a, true).face([[15, 22], [18, 17], [21, 22]], 0xfffbe0, true);
  },
  beret: (pen) => {
    pen.oval(17, 13, 16, 7, 0xd83a44).oval(23, 15, 13, 5.6, 0xd83a44).box(17, 3, 2, 5, 0x8a2436).box(6, 18, 24, 4, 0x6b1c30);
    pen.oval(10, 11, 4, 1.8, 0xf07a78, true);
  },
  pharaoh: (pen) => {
    pen.face([[7, 22], [8, 6], [13, 1], [24, 1], [29, 6], [30, 22]], 0xffc93c);
    for (let y = 3; y < 22; y += 4) pen.face([[7 + (y < 8 ? 3 : 0), y], [30 - (y < 8 ? 3 : 0), y], [30 - (y < 6 ? 2 : 0), y + 2], [7 + (y < 6 ? 2 : 0), y + 2]], 0x2f5fc4, true);
    pen.box(7, 17, 23, 4, 0xffc93c);
    // The snake on its brow.
    pen.line(17, 16, 17, 9, 0x4fae6a, 2).oval(17, 7.6, 3, 2.8, 0x5fc47a).dot(16, 7, 0x15121f).dot(18, 7, 0x15121f).dot(17, 10, 0xe0443f);
  },
  captain: (pen) => { pen.rows(1, TALL - CAPTAIN.rows.length, CAPTAIN.rows, CAPTAIN.inks); },
  cowboy: (pen) => {
    pen.face([[9, 18], [10, 5], [14, 2], [18, 5], [22, 2], [27, 5], [28, 18]], 0xb8783e).box(9, 13, 20, 3, 0x5b3528);
    pen.face([[0, 13], [4, 13.6], [9, 17], [28, 17], [33, 13.6], [37, 13], [33, 20], [24, 22], [12, 22], [4, 20]], 0xa86a34).oval(18.5, 14.4, 2.2, 2, GOLD);
  },
  crown: (pen) => {
    // The one of a lady with a torch.
    for (const [x, y] of [[2, 9], [9, 3], [18.5, 0], [28, 3], [35, 9]] as const) pen.face([[18.5 + (x - 18.5) * 0.44, 20], [x, y], [18.5 + (x - 18.5) * 0.44 + 4, 20]], 0x86d3b0);
    pen.face([[7, 22], [6, 15], [12, 12.6], [25, 12.6], [31, 15], [30, 22]], 0x74c4a2);
    for (let x = 9; x < 28; x += 4) pen.box(x, 16, 2, 3, 0x3f7f6c, true);
  },
  bowler: (pen) => { pen.oval(18.5, 10.6, 11, 10, 0x3a3d54).box(7, 13, 23, 4, 0x9a2f45).oval(18.5, 19, 16.6, 2.8, 0x3a3d54).oval(13, 6, 3, 2, 0x7a80a4, true); },
  lock: (pen) => {
    pen.oval(18.5, 9, 9, 9, 0xb4bccf).oval(18.5, 9.6, 5, 5.6, -1, true).box(14, 9, 9, 4, -1, true).box(7, 10, 23, 12, GOLD).line(9, 12, 27, 12, 0xfff0a0);
    pen.oval(18.5, 15, 2.4, 2.3, 0x35203a, true).box(18, 16, 2, 4, 0x35203a, true);
  },
  pirate: (pen) => {
    pen.face([[0, 19], [5, 8], [12, 5], [18.5, 0], [25, 5], [32, 8], [37, 19], [28, 22], [9, 22]], 0x35304a).line(3, 19, 10, 20, GOLD).line(10, 20, 27, 20, GOLD).line(27, 20, 34, 19, GOLD);
    pen.line(12, 17, 25, 10, 0xe9e4ee, 2).line(12, 10, 25, 17, 0xe9e4ee, 2).oval(18.5, 10.6, 4.6, 4, 0xfffdf6).box(16, 13, 5, 3, 0xfffdf6, true).box(16, 10, 2, 2, 0x231d33, true).box(20, 10, 2, 2, 0x231d33, true).dot(17, 15, 0x231d33).dot(19, 15, 0x231d33);
  },
  bobble: (pen) => {
    pen.oval(18.5, 13, 12, 9, 0xe0453c);
    for (let x = 8; x < 29; x++) for (const dy of [0, 1]) if ((x >> 1) % 2 === dy) pen.dot(x, 12 + dy, 0xfff4e6);
    for (let x = 9; x < 28; x += 4) pen.line(x, 9, x + 2, 9, 0x2f8f6a).line(x + 1, 8, x + 1, 8, 0x2f8f6a);
    pen.oval(18.5, 3.4, 3.8, 3.5, 0xffffff).box(5, 16, 27, 5, 0xf4f1f8);
    for (let x = 7; x < 31; x += 3) pen.line(x, 17, x, 19, 0xc4bcd8);
  },
  alarm: (pen) => {
    pen.oval(9, 6, 5.4, 4.4, GOLD).oval(28, 6, 5.4, 4.4, GOLD).line(18, 1, 18, 4, 0x6b7290, 2).line(13, 1, 24, 1, 0x6b7290);
    pen.oval(18.5, 13, 9.8, 9, 0xe0443f).oval(18.5, 13, 7, 6.6, 0xfffdf6, true).line(18, 13, 18, 8, 0x231d33).line(18, 13, 21, 10, 0x231d33).dot(18, 7, 0xe0443f).dot(18, 19, 0x8a80a0).dot(12, 13, 0x8a80a0).dot(24, 13, 0x8a80a0);
  },
};

function hatArt(hat: Hat): Art {
  return once(`hat ${hat}`, () => art(WIDE, TALL, LOOKS[hat]));
}

/** With its middle at `x` and its brim on `bottom`, about as wide as `wide`. */
export function drawHat(canvas: Canvas, hat: Hat, x: number, bottom: number, wide: number, night: number, paints: (color: Color) => Color): void {
  const { cells } = hatArt(hat);
  const size = wide / WIDE < 0.72 ? 0.5 : Math.max(1, Math.round(wide / WIDE));
  const left = Math.round(x - (WIDE * size) / 2);
  const top = Math.round(bottom) - Math.round(TALL * size) + 1;
  for (let row = 0; row < TALL * size; row++) {
    for (let column = 0; column < WIDE * size; column++) {
      const color = cells[Math.floor(row / size) * WIDE + Math.floor(column / size)]!;
      if (color >= 0) canvas.set(left + column, top + row, paints(shade(color, 1 - night * 0.12)));
    }
  }
}
