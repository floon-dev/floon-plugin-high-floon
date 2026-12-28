// Small things on the ground. Each stands with its foot on the lowest row.

import { art, once, place, SHINES, type Art, type Pen } from "./art";
import { mix, type Canvas, type Color } from "./canvas";
import { BOAT, BUOY, DUCK } from "./figures";

export type Prop =
  | "tree" | "pine" | "palm" | "cactus" | "cherry" | "bush" | "house" | "cow" | "sheep" | "lamp" | "camel" | "stone"
  | "boat" | "buoy" | "duck" | "taxi" | "bus" | "phonebox" | "penguin" | "snowman" | "palmisland" | "rackprop";

const LAMP = 0xffe08a + SHINES;
const drawn = (rows: readonly string[], inks: { readonly [sign: string]: Color }) => ({
  wide: rows[0]!.length, tall: rows.length, draw: (pen: Pen) => { pen.rows(0, 0, rows, inks); },
});
/** `n` tells one from the next: no two trees need to be the same. */
interface Look {
  wide: number;
  tall: number;
  draw: (pen: Pen, n: number) => void;
  swims?: boolean;
}

const leaves = (pen: Pen, color: Color, n: number) => {
  pen.box(7, 11, 2, 5, 0x7a5434);
  if (n === 0) pen.oval(8, 6, 6.4, 5.6, color).oval(4.6, 8, 3.8, 3.2, color).oval(11.6, 8.4, 3.6, 3, color);
  else if (n === 1) pen.oval(8, 5.4, 4.6, 5.4, color).oval(8, 8.6, 5.6, 3.4, color);
  else pen.oval(5.4, 7.2, 4.8, 4.2, color).oval(10.8, 5.6, 4.6, 4.6, color);
};
/** Its trunk leans, and its leaves hang down on both sides. */
const palm = (pen: Pen, x: number, foot: number) => {
  pen.face([[x - 1.4, foot], [x + 0.4, 6], [x + 3, 6], [x + 1.6, foot]], 0xa87848);
  for (const side of [-1, 1]) {
    const at = (dx: number, dy: number) => [x + 1.6 + side * dx, 5.4 + dy] as const;
    pen.face([at(0, 1.4), at(3, -1.4), at(6, -0.6), at(8.4, 4.6), at(5.4, 3), at(2.6, 2)], 0x3f9150).face([at(0, 0.6), at(2.4, -4), at(5.4, -4.6), at(8.6, -1.6), at(4.6, -1.8), at(2, 0.6)], 0x6cc45c);
  }
  pen.dot(x, 7, 0x7a4a2c).dot(x + 3, 7, 0x7a4a2c).dot(x + 1, 7, 0x7a4a2c);
};

const LOOKS: { readonly [name in Prop]: Look } = {
  tree: { wide: 16, tall: 16, draw: (pen, n) => leaves(pen, [0x57a84a, 0x4a9650, 0x6fae44][n]!, n) },
  cherry: { wide: 16, tall: 17, draw: (pen, n) => { leaves(pen, [0xf7a8c8, 0xffbcd6, 0xf08fb6][n]!, n); pen.dot(5, 4, 0xffffff).dot(10, 7, 0xffffff).dot(8, 3, 0xffffff).line(8, 16, 7, 16, 0x7a5434); } },
  bush: { wide: 13, tall: 7, draw: (pen) => { pen.oval(4.4, 4.4, 4.2, 3.4, 0x57a84a).oval(9, 4, 4, 3.8, 0x4a9650).dot(4, 3, 0xff7a6b).dot(9, 5, 0xff7a6b); } },
  pine: {
    wide: 15, tall: 19,
    draw: (pen) => {
      pen.box(6, 16, 3, 3, 0x6b4a34);
      for (const [top, wide, low] of [[7, 7, 17], [3.4, 5.6, 12], [0, 4.2, 7.4]] as const) pen.face([[7.5, top], [7.5 + wide, low], [7.5 - wide, low]], 0x3f8450).face([[7.5, top], [7.5 + wide * 0.5, top + (low - top) * 0.5], [7.5, top + (low - top) * 0.66], [7.5 - wide * 0.56, top + (low - top) * 0.56]], 0xf4fbff);
    },
  },
  palm: { wide: 18, tall: 19, draw: (pen) => palm(pen, 8, 19) },
  palmisland: { wide: 20, tall: 20, draw: (pen) => { palm(pen, 8, 17); pen.face([[0.6, 20], [3, 17], [7, 15.6], [13, 15.6], [17, 17], [19.4, 20]], 0xf4dfa2); } },
  cactus: {
    wide: 13, tall: 16,
    draw: (pen, n) => {
      pen.box(5, 1, 4, 15, 0x4fa05a).box(0, 5 + n, 3, 5, 0x4fa05a).box(1, 8 + n, 5, 3, 0x4fa05a).box(10, 3 + n, 3, 6, 0x4fa05a).box(8, 7 + n, 4, 3, 0x4fa05a).line(7, 3, 7, 14, 0x3a7d4c);
      pen.oval(7, 1.2, 1.5, 1.2, 0xff7fae, true);
    },
  },
  stone: { wide: 13, tall: 8, draw: (pen) => { pen.face([[0, 8], [2, 3], [6, 0.6], [10, 2.6], [13, 8]], 0x9a9ba6).face([[6, 8], [7, 4], [11, 5], [12.6, 8]], 0x7a7b88); } },
  house: {
    wide: 19, tall: 15,
    draw: (pen, n) => {
      pen.box(14, 0, 3, 5, 0x8f5a4a).box(2, 6, 15, 9, [0xf0dfbc, 0xe6d6e0, 0xdfe6d0][n]!).face([[0, 7.6], [4, 1.6], [15, 1.6], [19, 7.6]], [0xd05a42, 0x7a6fae, 0xc07a3c][n]!);
      pen.box(4, 9, 3, 3, LAMP, true).box(12, 9, 3, 3, LAMP, true).box(8, 9, 3, 6, 0x7a4b34).dot(10, 12, 0xffd24a);
    },
  },
  cow: {
    wide: 20, tall: 13,
    draw: (pen) => {
      for (const x of [5, 7, 13, 15]) pen.line(x, 9, x, 12, x % 4 === 1 ? 0xf4efe8 : 0xc9c0d0);
      pen.oval(10, 6.2, 7, 3.8, 0xfdf9f4).oval(7.4, 5, 2.2, 1.8, 0x35303f, true).oval(12.8, 6.8, 2.4, 2, 0x35303f, true).line(3, 4, 1, 8, 0x35303f).oval(11, 10, 1.7, 1.1, 0xf6a8b8, true);
      pen.oval(17, 4, 2.6, 2.4, 0xfdf9f4).box(18, 5, 2, 2, 0xf6a8b8, true).dot(17, 3, 0x15121f).line(15, 1, 15, 2, 0xd8c49a).line(18, 1, 18, 1, 0xd8c49a).dot(14, 3, 0x35303f);
    },
  },
  sheep: {
    wide: 16, tall: 12,
    draw: (pen) => {
      for (const x of [4, 10]) pen.line(x, 9, x, 11, 0x35303f).line(x + 1, 9, x + 1, 11, 0x35303f);
      pen.oval(4.4, 5.4, 3.4, 3.2, 0xffffff).oval(9, 5.8, 3.8, 3.4, 0xffffff).oval(6.8, 4, 3.6, 3, 0xffffff).oval(13, 5, 2.4, 2.6, 0x3f384c).oval(11.6, 3, 1.8, 1.4, 0xffffff, true).dot(14, 4, 0xffffff);
    },
  },
  camel: {
    wide: 23, tall: 16,
    draw: (pen) => {
      for (const x of [5, 7, 14, 16]) pen.line(x, 10, x, 15, x % 2 === 1 ? 0xd6a56a : 0xa87a48);
      pen.oval(10.4, 8.6, 7.4, 3, 0xd6a56a).oval(8, 5.6, 2.6, 3, 0xd6a56a).oval(13, 5.6, 2.6, 3, 0xd6a56a).face([[16, 7], [18.6, 1.6], [20.4, 2], [19, 9.6], [16, 10.6]], 0xd6a56a).oval(20, 2.4, 2.8, 1.7, 0xd6a56a).dot(20, 1, 0x15121f).line(2, 8, 2, 11, 0x8f6a40);
      pen.box(10, 6, 2, 5, 0xe0443f, true).line(9, 10, 12, 10, 0xffd24a);
    },
  },
  lamp: { wide: 9, tall: 19, draw: (pen) => { pen.box(3, 5, 2, 13, 0x4a4e62).box(2, 17, 4, 2, 0x4a4e62).box(2, 2, 4, 4, LAMP, true).line(1, 1, 6, 1, 0x4a4e62).line(3, 0, 4, 0, 0x4a4e62); } },
  taxi: {
    wide: 22, tall: 11,
    draw: (pen) => {
      pen.box(9, 0, 4, 2, LAMP, true).face([[4, 5.4], [6.6, 1.6], [15, 1.6], [18, 5.4]], 0xffc93a).box(7, 3, 3, 2, 0x9fdcf2, true).box(11, 3, 4, 2, 0x9fdcf2, true);
      pen.face([[0, 9.4], [0.6, 5.2], [21, 5.2], [22, 9.4]], 0xffc93a).rows(2, 7, ["k.k.k.k.k.k.k.k.k", ".k.k.k.k.k.k.k.k."], { k: 0x2f2a38 });
      for (const x of [5, 17]) pen.oval(x, 9.4, 2, 1.7, 0x2f2a38, true).dot(x - 1, 9, 0xb9c0d0);
      pen.dot(0, 6, 0xffffff);
    },
  },
  bus: {
    wide: 25, tall: 18,
    draw: (pen) => {
      pen.box(0, 0, 25, 16, 0xe0443f);
      for (const y of [2, 8]) for (let x = 2; x < 22; x += 5) pen.box(x, y, 4, 3, 0xffe6a8 + SHINES, true);
      pen.line(1, 6, 23, 6, 0xffd9a0).box(20, 8, 4, 8, 0x8a2430).box(0, 13, 1, 2, LAMP, true);
      for (const x of [6, 17]) pen.oval(x, 16, 2.4, 2.1, 0x2f2a38, true).dot(x - 1, 15, 0xb9c0d0);
    },
  },
  phonebox: { wide: 10, tall: 18, draw: (pen) => { pen.box(1, 1, 8, 17, 0xe0443f).line(2, 0, 7, 0, 0xc23340).line(2, 3, 7, 3, 0xffffff); for (const y of [5, 8, 11]) pen.box(3, y, 4, 2, 0xffe6a8 + SHINES, true); } },
  penguin: {
    wide: 10, tall: 13,
    draw: (pen, n) => {
      pen.oval(5, 7.6, 3.9, 5, 0x343a56).oval(5, 3, 2.8, 2.9, 0x343a56).oval(4.2, 8.2, 2.5, 3.8, 0xffffff, true).oval(4, 3.4, 1.7, 1.4, 0xffffff, true).dot(4, 3, 0x15121f);
      pen.line(0, 4, 2, 4, 0xff9a2e).line(2, 12, 3, 12, 0xff9a2e).line(6, 12, 7, 12, 0xff9a2e);
      if (n === 1) pen.line(2, 6, 7, 6, 0xe0443f).line(7, 7, 8, 9, 0xe0443f);
    },
  },
  snowman: {
    wide: 17, tall: 19,
    draw: (pen) => {
      pen.oval(8.5, 14.4, 5.6, 4.8, 0xf6faff).oval(8.5, 7, 3.6, 3.4, 0xf6faff).line(2, 8, 4, 12, 0x7a4b2a).line(15, 8, 13, 12, 0x7a4b2a);
      pen.box(6, 0, 5, 4, 0x35303f).line(4, 4, 12, 4, 0x35303f).box(5, 9, 7, 2, 0xe0443f, true).box(10, 10, 2, 4, 0xe0443f, true);
      pen.dot(7, 6, 0x15121f).dot(9, 6, 0x15121f).line(3, 7, 7, 7, 0xff8a2e).dot(8, 13, 0x15121f).dot(8, 16, 0x15121f);
    },
  },
  rackprop: {
    wide: 11, tall: 18,
    draw: (pen) => {
      pen.box(0, 0, 11, 18, 0x565c78).box(1, 1, 9, 16, 0x232636, true);
      for (let y = 2, n = 0; y < 16; y += 3, n++) pen.line(1, y + 2, 9, y + 2, 0x565c78).dot(3, y, (n === 1 ? 0xff5a4a : 0x5fff9a) + SHINES).dot(5, y, 0x5fff9a + SHINES).dot(7, y, (n === 3 ? 0xff5a4a : 0x5fff9a) + SHINES).dot(4, y + 1, 0x3f9f7a + SHINES);
    },
  },
  boat: { ...drawn(BOAT.rows, BOAT.inks), swims: true },
  buoy: { ...drawn(BUOY.rows, BUOY.inks), swims: true },
  duck: { ...drawn(DUCK.rows, DUCK.inks), swims: true },
};

export function propArt(name: Prop, n: number): Art {
  const { wide, tall, draw } = LOOKS[name];
  return once(`prop ${name} ${n}`, () => art(wide, tall, (pen) => draw(pen, n)));
}

/** `n` is its own number, and says how it differs from others of its kind. */
export function drawProp(canvas: Canvas, name: Prop, x: number, foot: number, night: number, dip: (color: Color) => Color, time: number, n: number): void {
  const { swims, wide, tall } = LOOKS[name];
  const look = propArt(name, ((n % 3) + 3) % 3);
  // On water they bob, all of a kind together.
  const bobs = swims && Math.sin(time * 1.7 + tall) > 0 ? 1 : 0;
  const top = foot - tall + (swims ? 2 + bobs : 1);
  // They are nearer than the hills, so the light changes them less.
  canvas.figure(() => place(canvas, look, x, top, (color) => mix(color, dip(color), swims ? 0.45 : 0.6), 1, night), { strong: 0.6 });
  if (!swims) return;
  for (let across = -1; across <= wide; across++) if ((across + Math.floor(time * 3)) % 4 !== 0) canvas.set(x + across, foot + 2 + bobs, 0xbfe9f2, 0.55);
}

/** In pixels: where its middle is on the ground. */
export function widthOfProp(name: Prop): number {
  return LOOKS[name].wide;
}
