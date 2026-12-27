// What stands in the land of each level: landmarks far away, and small
// things on the ground. A landmark is a shape that is asked for the color at
// a place in it, so that it is as sharp in every size.

import { mix, shade, type Canvas, type Color } from "./canvas";
import { chance } from "./view";

export type Landmark =
  | "windmill" | "barn" | "church" | "bridge" | "spire" | "blocks" | "eiffel" | "arc" | "pyramid" | "sphinx" | "palms"
  | "ship" | "lighthouse" | "crane" | "mesa" | "archrock" | "empire" | "skyscraper" | "liberty" | "bigben" | "wheel"
  | "towerbridge" | "fuji" | "tokyotower" | "pagoda" | "torii" | "volcano" | "island" | "iceberg" | "cabin" | "rack" | "burning";
export type Prop =
  | "tree" | "pine" | "palm" | "cactus" | "cherry" | "bush" | "house" | "cow" | "sheep" | "lamp" | "camel" | "stone"
  | "boat" | "buoy" | "duck" | "taxi" | "bus" | "phonebox" | "penguin" | "snowman" | "palmisland" | "rackprop";

/** Added to a color: it shines by itself, at night too. */
const LIT = 0x1000000;
const WINDOW = 0xffd98a + LIT;

/**
 * The color `across` (from -1 to 1) and `up` (from 0 to 1) in it, or nothing.
 * `n` tells one from the next; `night` is how dark it is.
 */
type Paint = (across: number, up: number, n: number, night: number, time: number) => Color | undefined;
interface Shape {
  /** In metres: half its width, and its height. */
  half: number;
  tall: number;
  paint: Paint;
  /** It changes with the time: always, or only its lights at night. */
  moves?: "always" | "at night";
}

/** Windows in rows: which are lit is always the same. */
function windows(x: number, y: number, n: number, night: number, wall: Color, glass: Color, dense = 0.5): Color {
  const [column, row] = [Math.floor(x), Math.floor(y)];
  if (x - column < 0.42 || y - row < 0.45) return wall;
  return night > 0.3 && chance(column * 13 + row * 7 + n * 31, 3) < dense ? WINDOW : glass;
}

/** A tower of steel that gets thinner. */
function lattice(across: number, up: number, colors: readonly [Color, Color], night: number, time: number): Color | undefined {
  const side = Math.abs(across);
  const wide = 0.045 + 0.955 * (1 - up) ** 2.7;
  if ([0.16, 0.34, 0.6].some((at) => Math.abs(up - at) < 0.014) && side < wide + 0.07) return shade(colors[0], 1.15);
  if (side > wide) return undefined;
  if (up < 0.13 && side < 0.62 * Math.sqrt(1 - (up / 0.13) ** 2)) return undefined;
  if (up < 0.33 && side < wide * 0.38 && up > 0.17) return undefined;
  if (up < 0.13 && side < wide * 0.4) return undefined;
  if (night > 0.4 && chance(Math.floor(across * 22) * 5 + Math.floor(up * 46) + Math.floor(time * 4) * 3, 5) < 0.2) return 0xffe9a0 + LIT;
  const steel = colors[Math.floor(up * 7) % 2]!;
  return (Math.floor(across * 14 + up * 30) + Math.floor(across * 14 - up * 30)) % 2 === 0 ? steel : shade(steel, 0.78);
}

function mountain(across: number, up: number, foot: number): boolean {
  return Math.abs(across) < foot + (1 - foot) * (1 - up) ** 1.7;
}

const SHAPES: { readonly [name in Landmark]: Shape } = {
  windmill: {
    half: 7, tall: 16, moves: "always",
    paint: (x, up, n, night, time) => {
      const [dx, dy] = [x * 7, up * 16 - 10.5];
      const far = Math.hypot(dx, dy);
      const turned = ((Math.atan2(dy, dx) + time * 0.9 + n) / (Math.PI / 2)) % 1;
      if (far < 5.6 && far > 0.6 && Math.abs(((turned + 1) % 1) - 0.5) > 0.5 - 0.62 / far) return 0xf6f0e2;
      if (far < 0.9) return 0x6b4a36;
      if (Math.abs(dx) < 2.3 - up * 1.1 && up < 0.66) return up > 0.14 && up < 0.22 && Math.abs(dx) < 0.6 ? (night > 0.3 ? WINDOW : 0x5a6f80) : 0xe9dcc4;
      return up < 0.76 && up >= 0.66 && Math.abs(dx) < 1.7 - (up - 0.66) * 12 ? 0xb5543f : undefined;
    },
  },
  barn: {
    half: 6, tall: 7,
    paint: (x, up, _, night) => {
      if (up < 0.55) return Math.abs(x) < 0.85 ? (Math.abs(x) < 0.22 && up < 0.4 ? (night > 0.3 ? WINDOW : 0xf3e7d4) : Math.floor(x * 12) % 2 === 0 ? 0xb8402f : 0xa83728) : undefined;
      return Math.abs(x) < 1 - ((up - 0.55) / 0.45) ** 1.6 ? 0x6b4a3c : undefined;
    },
  },
  church: {
    half: 6, tall: 15,
    paint: (x, up, _, night) => {
      if (Math.abs(x + 0.5) < 0.26 && up < 0.56) return up > 0.42 && up < 0.5 && Math.abs(x + 0.5) < 0.1 ? 0x3b3f55 : 0xf1e9dc;
      if (Math.abs(x + 0.5) < 0.3 * (1 - (up - 0.56) / 0.42) && up >= 0.56) return 0x54707a;
      if (x > -0.25 && x < 0.95 && up < 0.26) return up > 0.08 && up < 0.2 && Math.floor(x * 9) % 2 === 0 ? (night > 0.3 ? WINDOW : 0x7fa6c4) : 0xf1e9dc;
      return x > -0.3 && x < 1 && up >= 0.26 && up < 0.42 && Math.abs(x - 0.35) < 0.68 - (up - 0.26) * 2.2 ? 0xa85443 : undefined;
    },
  },
  bridge: {
    half: 46, tall: 21,
    paint: (x, up, _, night) => {
      const side = Math.abs(Math.abs(x) - 0.55);
      if (side < 0.022 && up < 0.97) return Math.floor(up * 9) % 3 === 0 ? 0xd8553a : 0xc0432e;
      if (up > 0.25 && up < 0.31) return night > 0.3 && Math.floor(x * 60) % 4 === 0 ? 0xffe9a0 + LIT : 0xb03c2a;
      const cable = Math.abs(x) < 0.55 ? 0.32 + 0.62 * (x / 0.55) ** 2 : 0.94 - (Math.abs(x) - 0.55) * 1.45;
      if (Math.abs(up - cable) < 0.028) return 0xd8553a;
      return up < cable && up > 0.3 && Math.abs((x * 46) % 3) < 0.55 ? 0xa85a48 : undefined;
    },
  },
  spire: {
    half: 4, tall: 25,
    paint: (x, up, n, night) => (Math.abs(x) < 1.02 - up ? windows(x * 5 + 9, up * 22, n, night, 0xe8e4da, 0xb9c4cc, 0.4) : undefined),
  },
  blocks: {
    half: 11, tall: 15,
    paint: (x, up, n, night) => {
      const at = Math.floor((x + 1) * 2.5);
      const tall = 0.35 + 0.6 * chance(n * 7 + at, 1);
      if (up > tall) return undefined;
      const wall = [0xd9cbb5, 0xc4a98f, 0xb7bcc6, 0xe3d9c6, 0xa9b2bf][Math.floor(chance(n * 7 + at, 2) * 5)]!;
      if (up > tall - 0.06) return shade(wall, 0.7);
      return windows((x + 1) * 7.5, up * 9, n * 9 + at, night, wall, shade(wall, 0.74));
    },
  },
  eiffel: { half: 9, tall: 31, moves: "at night", paint: (x, up, _, night, time) => lattice(x, up, [0x8a6a4c, 0x7b5d43], night, time) },
  arc: {
    half: 6, tall: 10,
    paint: (x, up) => {
      if (up < 0.62 && Math.abs(x) < 0.3 * (up > 0.42 ? Math.sqrt(Math.max(0, 1 - ((up - 0.42) / 0.2) ** 2)) : 1)) return undefined;
      return Math.abs(x) < (up > 0.74 && up < 0.8 ? 1 : 0.92) ? (up > 0.74 && up < 0.8 ? 0xf2e8d2 : Math.floor(up * 9) % 3 === 0 ? 0xd2c3a4 : 0xe0d3b8) : undefined;
    },
  },
  pyramid: {
    half: 17, tall: 18,
    paint: (x, up) => {
      if (Math.abs(x) > 1 - up) return undefined;
      if (up > 0.9) return 0xffe08a;
      const stone = Math.floor(up * 15) % 2 === 0 ? 0xe2b970 : 0xd6ab62;
      return x > (1 - up) * 0.25 ? shade(stone, 0.72) : stone;
    },
  },
  sphinx: {
    half: 10, tall: 9,
    paint: (x, up) => {
      // It looks to the left, and its nose is a known issue.
      if (Math.hypot((x + 0.58) / 0.2, (up - 0.72) / 0.28) < 1) return Math.abs(x + 0.66) < 0.05 && up > 0.72 && up < 0.8 ? 0x4a3320 : 0xdcae66;
      if (Math.abs(x + 0.5) < 0.24 && up > 0.4 && up < 0.95 && x > -0.52) return Math.floor(up * 14) % 2 === 0 ? 0xc99a50 : 0x9a7038;
      if (x > -0.62 && x < 0.85 && up < 0.5 - 0.1 * Math.max(0, x)) return 0xd2a45c;
      return x < -0.4 && up < 0.18 ? 0xc99a50 : undefined;
    },
  },
  palms: {
    half: 9, tall: 11,
    paint: (x, up) => {
      for (const [at, tall] of [[-0.55, 0.7], [0, 0.85], [0.5, 0.62]] as const) {
        const dx = (x - at - 0.06 * Math.sin(up * 3)) * 9;
        const dy = (up - tall) * 11;
        if (Math.abs(dx) < 0.45 && dy < 0) return 0x8a6238;
        if (dy > -2 && dy < 1.4 && Math.abs(dx) < 3.4 && Math.abs(dy - 0.9 + Math.abs(dx) ** 1.6 * 0.32) < 0.75) return 0x4c9a4a;
      }
      return undefined;
    },
  },
  ship: {
    half: 15, tall: 10,
    paint: (x, up, n, night) => {
      if (up < 0.3) return x > -1 + (0.3 - up) * 0.4 && x < 0.95 ? (up < 0.08 ? 0xa83a34 : 0x2f4258) : undefined;
      if (x > 0.62 && x < 0.86) return up < 0.95 ? (up > 0.74 && up < 0.84 ? (night > 0.3 ? WINDOW : 0x5a7f9a) : 0xf1f1ec) : undefined;
      if (x < -0.82 || x > 0.58) return undefined;
      const [column, row] = [Math.floor((x + 1) * 6), Math.floor((up - 0.3) * 7)];
      if (row > 1 + 2 * chance(n + column, 4)) return undefined;
      const box = [0xd8503f, 0x3f8fc8, 0xf0b23c, 0x4fa56a, 0xe88a4a][Math.floor(chance(column * 5 + row * 11 + n, 6) * 5)]!;
      return (x + 1) * 6 - column < 0.12 ? shade(box, 0.6) : box;
    },
  },
  lighthouse: {
    half: 5, tall: 22, moves: "always",
    paint: (x, up, n, night, time) => {
      if (up < 0.14) return Math.abs(x) < 1 - up * 3.5 ? 0x6f7a80 : undefined;
      if (up < 0.8) return Math.abs(x) < 0.44 - up * 0.2 ? (Math.floor(up * 8.5) % 2 === 0 ? 0xd8433f : 0xf7f3ea) : undefined;
      if (up < 0.9) return Math.abs(x) < 0.24 ? (night > 0.1 && Math.sin(time * 1.8 + n) > 0 ? 0xfff7c0 + LIT : 0xbfe0ea) : undefined;
      return Math.abs(x) < 0.3 * (1 - (up - 0.9) / 0.1) ? 0xb8362f : undefined;
    },
  },
  crane: {
    half: 11, tall: 18,
    paint: (x, up, n) => {
      const color = n % 2 === 0 ? 0xe8963a : 0x4a90c4;
      if (Math.abs(x - 0.1) < 0.05 || Math.abs(x - 0.6) < 0.05) return up < 0.66 ? color : undefined;
      if (up > 0.6 && up < 0.68) return color;
      if (Math.abs(up - 0.3) < 0.025 && x > 0.1 && x < 0.6) return color;
      if (Math.abs(x - 0.35) < 0.05 && up >= 0.68 && up < 0.98) return color;
      if (up > 0.68 && Math.abs(up - (0.98 - Math.abs(x - 0.35) * 0.23)) < 0.02) return shade(color, 0.75);
      if (Math.abs(x + 0.7) < 0.02 && up > 0.36 && up < 0.6) return 0x3b3f55;
      return Math.abs(x + 0.7) < 0.14 && up > 0.24 && up <= 0.36 ? 0xd8503f : undefined;
    },
  },
  mesa: {
    half: 17, tall: 17,
    paint: (x, up, n) => {
      if (Math.abs(x) > 0.56 + 0.03 * Math.sin(up * 11 + n) + 0.41 * (1 - Math.min(1, up / 0.55)) ** 1.3) return undefined;
      return [0xd47a4c, 0xc4683e, 0xe09462, 0xb5583a][Math.floor(up * 9 + 0.4 * Math.sin(x * 7 + n)) % 4]!;
    },
  },
  archrock: {
    half: 14, tall: 15,
    paint: (x, up) => {
      if (Math.hypot((x - 0.08) / 0.46, up / 0.66) < 1) return undefined;
      return Math.hypot(x / 0.98, up / 0.98) < 1 ? [0xd47a4c, 0xc4683e, 0xe09462][Math.floor(up * 8) % 3]! : undefined;
    },
  },
  empire: {
    half: 6, tall: 32,
    paint: (x, up, n, night) => {
      const wide = up < 0.3 ? 0.95 : up < 0.62 ? 0.66 : up < 0.74 ? 0.44 : up < 0.8 ? 0.26 : 0.07;
      if (Math.abs(x) > wide) return undefined;
      if (up > 0.8) return night > 0.4 && up > 0.97 ? 0xff5a4a + LIT : 0xb9c0cc;
      if (up > 0.72 && night > 0.4) return 0x7fc8ff + LIT;
      return windows(x * 4.5 + 20.2, up * 18, n, night, 0xb8b2a6, 0x8a8a90);
    },
  },
  skyscraper: {
    half: 5, tall: 27,
    paint: (x, up, n, night) => {
      const tall = 0.6 + 0.36 * chance(n, 8);
      if (up > tall) return Math.abs(x) < 0.05 && up < tall + 0.08 ? 0x8a93a8 : undefined;
      if (chance(n, 9) < 0.4 && up > tall - 0.12 && x > 0.8 - (tall - up) * 14) return undefined;
      const wall = [0x7f93ad, 0x8d8296, 0x6d8c98, 0xa39a90][Math.floor(chance(n, 10) * 4)]!;
      return windows((x + 1) * 2.7 + 0.3, up * 15, n, night, wall, shade(wall, 1.3), 0.6);
    },
  },
  liberty: {
    half: 5, tall: 21,
    paint: (x, up, _, night) => {
      if (up < 0.12) return 0xb9a98c;
      if (up < 0.42) return Math.abs(x) < 0.52 - up * 0.4 ? (Math.floor(up * 24) % 4 === 0 ? 0xa39478 : 0xcfc0a2) : undefined;
      const green = x > 0.02 ? 0x5fa890 : 0x7cc4a8;
      if (up < 0.74) return Math.abs(x) < 0.3 - (up - 0.42) * 0.36 ? (Math.floor(x * 16) % 2 === 0 ? green : shade(green, 0.85)) : undefined;
      if (up < 0.83) return Math.abs(x) < 0.13 || (x > 0.1 && Math.abs(x - 0.22 - (up - 0.74) * 0.9) < 0.07) ? green : undefined;
      if (up < 0.87) return Math.abs(x) < 0.2 && Math.floor(x * 22) % 2 === 0 ? green : Math.abs(x - 0.31) < 0.06 ? green : undefined;
      return Math.hypot((x - 0.33) / 0.13, (up - 0.93) / 0.055) < 1 ? (night > 0.1 ? 0xffd66b + LIT : 0xf2c14a) : up < 0.92 && Math.abs(x - 0.32) < 0.06 ? green : undefined;
    },
  },
  bigben: {
    half: 3.4, tall: 27,
    paint: (x, up, _, night) => {
      const side = Math.abs(x);
      if (up < 0.6) return side < 0.7 ? (Math.floor(x * 9 + 20) % 2 === 0 ? 0xcaa46a : 0xb8925a) : undefined;
      if (up < 0.75) {
        const far = Math.hypot(x / 0.62, (up - 0.675) / 0.062);
        if (far < 1) return Math.abs(x) < 0.09 || (Math.abs(up - 0.675) < 0.008 && x > 0) ? 0x2b2f3f : night > 0.2 ? 0xfff3c0 + LIT : 0xfaf6e6;
        return side < 0.84 ? 0xd8b478 : undefined;
      }
      return side < 0.8 * (1 - (up - 0.75) / 0.25) ? (up < 0.8 ? 0xb8925a : 0x4d6470) : undefined;
    },
  },
  wheel: {
    half: 11, tall: 23, moves: "always",
    paint: (x, up, _, night, time) => {
      const [dx, dy] = [x * 11, up * 23 - 12];
      const far = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx) + time * 0.12;
      if (Math.abs(far - 9.8) < 0.95 && Math.abs(((angle / (Math.PI / 8)) % 1) + (angle < 0 ? 1 : 0) - 0.5) < 0.2) return night > 0.3 ? 0xff8ad0 + LIT : 0xe6f3fa;
      if (Math.abs(far - 9.8) < 0.45) return night > 0.3 ? 0x7fa8ff + LIT : 0xf4f7fb;
      if (far < 1) return 0x8a93a8;
      if (far < 9.4 && Math.abs(((angle / (Math.PI / 8)) % 1) + (angle < 0 ? 1 : 0) - 0.5) < 0.055 * (9 / Math.max(2, far))) return 0xc9d3e0;
      return dy < 0 && Math.abs(Math.abs(dx) + dy * 0.42) < 0.5 ? 0xdfe6ee : undefined;
    },
  },
  towerbridge: {
    half: 20, tall: 16,
    paint: (x, up, n, night) => {
      const side = Math.abs(Math.abs(x) - 0.42);
      if (side < 0.1) {
        if (up < 0.74) return windows(x * 34 + 40, up * 13, n, night, 0xcdb891, 0x7f8f9a, 0.4);
        return side < 0.1 * (1 - (up - 0.74) / 0.24) ? 0x4d6f86 : undefined;
      }
      if (up > 0.2 && up < 0.28) return 0x4a90c0;
      if (Math.abs(x) < 0.42 && up > 0.56 && up < 0.64) return Math.floor(x * 40) % 2 === 0 ? 0x4a90c0 : 0xe6eef4;
      return Math.abs(x) > 0.42 && Math.abs(up - (0.62 - (Math.abs(x) - 0.42) * 0.62)) < 0.025 ? 0x6fb0dc : undefined;
    },
  },
  fuji: {
    half: 44, tall: 27,
    paint: (x, up) => {
      if (!mountain(x, up, 0.1)) return undefined;
      const snow = 0.66 + 0.06 * Math.sin(x * 38) + 0.03 * Math.sin(x * 90);
      return up > snow ? (x > 0.03 ? 0xdde6f6 : 0xffffff) : mix(0x6f82b0, 0x8e9cc4, up);
    },
  },
  tokyotower: { half: 7, tall: 30, moves: "at night", paint: (x, up, _, night, time) => lattice(x, up, [0xf0503c, 0xf7f0e6], night, time) },
  pagoda: {
    half: 7, tall: 20,
    paint: (x, up, _, night) => {
      if (up > 0.88) return Math.abs(x) < 0.05 ? 0xd9b24a : undefined;
      const tier = Math.floor(up / 0.176);
      const part = up / 0.176 - tier;
      const wide = 0.98 - tier * 0.13;
      if (part > 0.58) return Math.abs(x) < wide * (1.12 - (part - 0.58) * 0.9) ? 0x3f4a5c : undefined;
      if (Math.abs(x) > wide * 0.6) return undefined;
      return Math.floor(x * 11 + 20) % 3 === 0 ? 0xb5342e : night > 0.3 ? 0xffc873 + LIT : 0xf0dcc0;
    },
  },
  torii: {
    half: 7, tall: 10,
    paint: (x, up) => {
      if (up > 0.86) return Math.abs(x) < 0.9 + (up - 0.86) ? 0x3a2a30 : undefined;
      if (up > 0.76) return Math.abs(x) < 0.88 ? 0xe04a32 : undefined;
      if (up > 0.56 && up < 0.64) return Math.abs(x) < 0.78 ? 0xe04a32 : undefined;
      return Math.abs(Math.abs(x) - 0.6) < 0.075 ? (up < 0.1 ? 0x3a2a30 : 0xd8432e) : undefined;
    },
  },
  volcano: {
    half: 30, tall: 23, moves: "always",
    paint: (x, up, n, _, time) => {
      if (up > 0.8) {
        const drift = (up - 0.8) * 1.6;
        const puff = Math.sin(up * 40 - time * 2 + n) * 0.03;
        return Math.abs(x - drift * 0.5 - puff) < 0.05 + drift * 0.24 && chance(Math.floor(x * 34) + Math.floor(up * 40 - time * 5) * 3, 5) < 0.75 ? mix(0x8a8790, 0xc9c2c4, chance(n, 2)) : undefined;
      }
      if (!mountain(x, up / 0.84, 0.13)) return undefined;
      if (up > 0.76) return 0xff7a3a + LIT;
      if (Math.abs(x - 0.05 * Math.sin(up * 16)) < 0.016 + (up - 0.35) * 0.02 && up > 0.35) return 0xff8f3a + LIT;
      return mix(0x4a7a58, 0x5c4a4a, up * 1.3);
    },
  },
  island: {
    half: 13, tall: 12,
    paint: (x, up) => {
      if (up < 0.16 * Math.sqrt(Math.max(0, 1 - x * x))) return 0xf4dfa2;
      return SHAPES.palms.paint(x * 1.5, (up - 0.08) * 1.15, 0, 0, 0);
    },
  },
  iceberg: {
    half: 15, tall: 16,
    paint: (x, up, n) => {
      const edge = Math.max(0.95 * (1 - Math.abs(x + 0.35) * 1.5), 0.68 * (1 - Math.abs(x - 0.3) * 1.45), 0.34 * (1 - Math.abs(x) * 1.02)) * (0.85 + 0.15 * Math.sin(n * 2.3));
      if (up > edge) return undefined;
      return up > edge - 0.09 ? 0xffffff : (x < -0.35 || (x > 0 && x < 0.3)) !== (up * 7 + x * 3) % 2 < 0.35 ? 0xc4e6f6 : 0x94c9e8;
    },
  },
  cabin: {
    half: 5, tall: 6,
    paint: (x, up) => {
      if (up > 0.5) return Math.abs(x) < 1 - (up - 0.5) * 1.7 ? (up > 0.68 ? 0xffffff : 0xe3eef6) : undefined;
      return Math.abs(x) < 0.76 ? (Math.abs(x) < 0.2 && up > 0.14 ? WINDOW : Math.floor(up * 14) % 2 === 0 ? 0x8a5a3a : 0x754a2f) : undefined;
    },
  },
  rack: {
    half: 5, tall: 23, moves: "always",
    paint: (x, up, n, _, time) => {
      const tall = 0.6 + 0.38 * chance(n, 8);
      if (up > tall) return undefined;
      if (Math.abs(x) > 0.86 || up > tall - 0.03) return 0x5a5f74;
      const row = Math.floor(up * 30);
      if (up * 30 - row < 0.4) return 0x1d1f2b;
      const column = Math.floor(x * 7);
      if (Math.abs(x * 7 - column - 0.5) > 0.3) return 0x34384a;
      // At half past five on a Friday, some of them are red.
      const blink = chance(row * 7 + column * 3 + Math.floor(time * 3 + chance(row + n, 2) * 9), 6);
      return blink < 0.3 ? 0x5fff9a + LIT : blink < 0.42 ? 0xff4a4a + LIT : 0x34384a;
    },
  },
  burning: {
    half: 7, tall: 26, moves: "always",
    paint: (x, up, n, night, time) => {
      const rack = SHAPES.rack.paint(x * 1.5, up * 1.35, n, night, time);
      const flame = 0.62 + 0.2 * chance(Math.floor(x * 9), 4) + 0.1 * Math.sin(time * 9 + x * 12);
      if (up > 0.5 && up < flame && Math.abs(x) < 0.7) return (up < flame - 0.2 ? 0xfff0a0 : up < flame - 0.09 ? 0xffb03c : 0xff5a2a) + LIT;
      return Math.abs(x) < 0.67 ? rack : undefined;
    },
  },
};

export function sizeOf(name: Landmark): { half: number; tall: number } {
  return SHAPES[name];
}

/** Those that look the same for as long as the light is the same. */
export const STILL = (Object.keys(SHAPES) as Landmark[]).filter((name) => !SHAPES[name].moves);

/** Draws one with its foot at a pixel; `dip` says how the light changes a color. */
export function drawLandmark(
  canvas: Canvas, name: Landmark, x: number, foot: number, scale: number, n: number,
  { night, time, dip }: { night: number; time: number; dip: (color: Color) => Color },
): void {
  const { half, tall } = SHAPES[name];
  const wide = Math.round(half * scale * canvas.shape);
  const high = Math.round(tall * scale);
  if (x + wide < 0 || x - wide >= canvas.width) return;
  const { colors, cells } = paintedOf(name, wide, high, n, night, time);
  const shown = colors.map((color) => (color >= LIT ? mix(dip(color - LIT), color - LIT, 0.8) : dip(color)));
  for (let dx = Math.max(-wide, -x); dx <= Math.min(wide, canvas.width - 1 - x); dx++) {
    for (let dy = 0, at = (dx + wide) * high; dy < high; dy++, at++) {
      const cell = cells[at]!;
      if (cell > 0) canvas.set(x + dx, foot - dy, shown[cell - 1]!);
    }
  }
}

/** One in a size: which of its `colors` each pixel has, counted from 1, column by column. */
interface Painted {
  colors: Color[];
  cells: Uint16Array;
}
/** Those that stand still are the same in each picture. */
const painted = new Map<string, Painted>();
const MOST = 60;
/** How dark it is when lights go on: in between, nothing changes. */
const DUSKS = [0.1, 0.2, 0.3, 0.4] as const;

function paintedOf(name: Landmark, wide: number, high: number, n: number, night: number, time: number): Painted {
  const { moves } = SHAPES[name];
  const dusk = DUSKS.filter((one) => night > one).length;
  if (moves === "always" || (moves && dusk === DUSKS.length)) return paintOne(name, wide, high, n, night, time);
  const key = `${name} ${wide} ${high} ${n} ${dusk}`;
  let one = painted.get(key);
  if (!one) {
    if (painted.size >= MOST) painted.clear();
    painted.set(key, (one = paintOne(name, wide, high, n, night, time)));
  }
  return one;
}

export function paintOne(name: Landmark, wide: number, high: number, n: number, night: number, time: number): Painted {
  const { paint } = SHAPES[name];
  const colors: Color[] = [];
  const cells = new Uint16Array((2 * wide + 1) * high);
  for (let dx = -wide, at = 0; dx <= wide; dx++) {
    for (let dy = 0; dy < high; dy++, at++) {
      const color = paint(dx / (wide + 0.5), (dy + 0.5) / high, n, night, time);
      if (color === undefined) continue;
      const known = colors.indexOf(color);
      cells[at] = known < 0 ? colors.push(color) : known + 1;
    }
  }
  return { colors, cells };
}

// Small things on the ground, as pictures: a sign for each pixel.

const INKS: { readonly [sign: string]: Color } = {
  g: 0x4f9a45, G: 0x3b7a3a, t: 0x7a5434, w: 0xffffff, k: 0x23262f, r: 0xd8433f, y: 0xffcf3a, o: 0xff9a2e, b: 0x3f8fd0,
  s: 0xe3cfa8, h: 0xc4553f, p: 0xf7a8c8, P: 0xe883ae, n: 0x8a8f98, N: 0x6a6f78, c: 0xb98a58, C: 0x8f6a40, i: 0xdff0fa, l: 0x5fbf6a,
  z: 0x3a3f52, a: 0x9ad4ff,
};
/** These shine at night. */
const LIGHTS: { readonly [sign: string]: Color } = { L: 0xffe08a, R: 0xff5a4a, E: 0x5fff9a };
const PROPS: { readonly [name in Prop]: readonly string[] } = {
  tree: [".gg.", "gggG", "ggGG", ".gG.", ".tt."],
  pine: ["..w..", "..G..", ".wGG.", ".GGG.", "wGGGG", "GGGGG", "..t.."],
  palm: ["g.g.g", ".ggg.", "g.tgg", "..t..", "..t..", "..t.."],
  cactus: ["..g..", "g.g..", "g.g.g", "ggg.g", "..ggg", "..g.."],
  cherry: [".ppp.", "pPppp", "ppPpP", ".pPp.", "..t..", "..t.."],
  bush: [".gg.", "ggGG"],
  house: [".hhhh.", "hhhhhh", "sLssas", "ssstss"],
  cow: ["......kk", ".wkkwwkw", "wwkwwww.", ".w.w.w.."],
  sheep: [".www..", "wwwwkk", "wwww..", ".k.k.."],
  lamp: ["LL", "k.", "k.", "k.", "k."],
  camel: ["...c...cc", "..ccc..c.", ".ccccccc.", ".cc.cc...", ".c...c..."],
  stone: [".nn.", "nnNN"],
  boat: ["...w...", "..ww...", ".wwww..", "...t...", "hhhhhhh", ".hhhhh."],
  buoy: ["R", "r", "w", "r"].map((row) => `.${row}.`).concat("rrr"),
  duck: ["..yy..", "..ykoo", "y.yy..", "yyyyy.", ".yyyy."],
  taxi: ["...L...", ".yayay.", "yyyyyyy", "ykyyyky"],
  bus: ["rrrrrrrr", "raararar", "rrrrrrrr", "raararar", "rrrrrrrL", ".kr..rk."],
  phonebox: ["rrr", "rLr", "rLr", "rar", "rrr"],
  penguin: [".k..", "kwo.", "kww.", "kww.", ".oo."],
  snowman: [".kk.", ".ww.", "wwow", ".ww.", "wwww", "wwww"],
  palmisland: ["..g.g..", ".ggggg.", "..gt.g.", "...t...", ".sssss.", "sssssss"],
  rackprop: ["zzzz", "zERz", "zEEz", "zREz", "zEEz", "zzzz"],
};

export function drawProp(canvas: Canvas, name: Prop, x: number, foot: number, night: number, dip: (color: Color) => Color, time: number): void {
  const rows = PROPS[name];
  // On water they go up and down.
  const bobs = name === "boat" || name === "buoy" || name === "duck" ? Math.round(Math.sin(time * 1.6 + x * 0.02) * 0.8) : 0;
  for (let row = 0; row < rows.length; row++) {
    const line = rows[row]!;
    for (let column = 0; column < line.length; column++) {
      const sign = line[column]!;
      const light = LIGHTS[sign];
      const ink = INKS[sign];
      const color = light !== undefined ? (night > 0.3 || name === "rackprop" ? light : dip(shade(light, 0.8))) : ink === undefined ? undefined : dip(ink);
      if (color !== undefined) canvas.set(x + column, foot - rows.length + 1 + row + bobs, color);
    }
  }
}

export function widthOfProp(name: Prop): number {
  return PROPS[name][0]!.length;
}
