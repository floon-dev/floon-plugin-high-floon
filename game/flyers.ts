// How everyone looks who flies: birds, bugs and aircraft. All look to the
// left, where they go.

import { art, once, Pen, SHINES, type Art } from "./art";
import type { BirdKind, BugKind, PlaneKind } from "./creatures";
import type { Color } from "./canvas";
import { PELICAN, SEAPLANE, tone } from "./figures";

/** Wings up, level or down. */
type Pose = 0 | 1 | 2;

interface Plumage {
  body: Color;
  belly?: Color;
  wing: Color;
  tips: Color;
  head?: Color;
  beak: Color;
  /** Half its body, how far its neck reaches ahead, and how large its head is. */
  long: number;
  round: number;
  neck: number;
  skull: number;
  bill: number;
  /** How far its wings reach, and how wide they are where they begin. */
  span: number;
  broad: number;
  tail: "fan" | "fork" | "long" | "short";
  tailed?: Color;
  extra?: (pen: Pen, head: { x: number; y: number }) => void;
}

const [WIDE, TALL] = [26, 22];
/** Where its middle is in the picture. */
export const BIRD_AT = { x: 13, y: 11 };

function bird(look: Plumage, pose: Pose): Art {
  return art(WIDE, TALL, (pen) => {
    const { body, belly, wing, tips, long, round, neck, skull, bill, span, broad, tail } = look;
    const x = 14, y = 11.5;
    const wings = (dx: number, color: Color, end: Color) => {
      const [a, b] = [x - broad / 2 + dx, x + broad / 2 + dx];
      const swept = 3.2;
      const reach = pose === 1 ? span * 0.34 : span;
      const up = pose === 2 ? 1 : -1;
      const from = y + (pose === 2 ? 0.5 : -1);
      const tip = from + up * reach;
      const lean = pose === 1 ? 7 : swept;
      pen.face([[a, from], [b, from + (pose === 1 ? 1.5 : 0)], [b + lean, tip + up * -1.5], [b + lean - 1.5, tip], [a + lean * 0.35, from + up * reach * 0.62]], color);
      // Dark ends of its feathers.
      const cut = 0.66;
      pen.face([[a + lean * 0.62, from + up * reach * (cut + 0.06)], [b + lean * cut, from + up * reach * cut], [b + lean, tip + up * -1.5], [b + lean - 1.5, tip]], end);
    };
    wings(-2.5, tone(wing, -1.5), tone(tips, -1));
    // Its tail.
    const end = look.tailed ?? body;
    const back = x + long - 1.5;
    if (tail === "fork") pen.face([[back, y - 1.6], [back + 7, y - 4], [back + 3.4, y - 0.4], [back + 7, y + 1.6], [back, y + 1]], end);
    else if (tail === "long") pen.face([[back - 1, y - 1.4], [back + 7.5, y + 0.6], [back + 7.5, y + 2.6], [back - 1, y + 1.8]], end);
    else pen.face([[back, y - 1.8], [back + (tail === "fan" ? 5 : 3), y - 2.4], [back + (tail === "fan" ? 5.5 : 3.4), y + 1.6], [back, y + 1.6]], end);
    pen.oval(x, y, long, round, body);
    if (belly !== undefined) pen.oval(x - 0.6, y + round * 0.45, long * 0.72, round * 0.55, belly, true);
    const head = { x: x - long - neck, y: y - 1.6 - neck * 0.28 };
    if (neck > 1) pen.face([[head.x, head.y - skull * 0.7], [x - long + 2.4, y - round * 0.8], [x - long + 2.4, y + round * 0.6], [head.x, head.y + skull * 0.8]], look.head ?? body);
    const from = head.x - skull + 0.6;
    pen.face([[from, head.y - 1.1], [from - bill, head.y + 0.6], [from - bill + 0.4, head.y + 1.5], [from, head.y + 1.4]], look.beak);
    pen.oval(head.x, head.y, skull, skull * 0.94, look.head ?? body);
    look.extra?.(pen, head);
    pen.dot(head.x - skull * 0.3, head.y - 0.5, 0x15121f);
    wings(0, wing, tips);
  });
}

const BIRD_LOOKS: { readonly [kind in BirdKind]?: Plumage } = {
  goose: {
    body: 0x9b8f86, belly: 0xf2ece2, wing: 0x7a6d66, tips: 0x3b3440, head: 0x35303f, beak: 0x4a4250, long: 6, round: 3.2, neck: 3.4, skull: 1.9, bill: 2.6, span: 9.5, broad: 5, tail: "short", tailed: 0xf2ece2,
    extra: (pen, { x, y }) => pen.dot(x, y + 1, 0xffffff).dot(x + 1, y + 1, 0xffffff),
  },
  gull: { body: 0xffffff, wing: 0xb4bfd0, tips: 0x353b4c, beak: 0xffb42e, long: 5.6, round: 2.7, neck: 0.6, skull: 2.3, bill: 3, span: 10.5, broad: 4.4, tail: "fan" },
  swallow: {
    body: 0x2f4f9c, belly: 0xfff0da, wing: 0x3a62bc, tips: 0x1d2c5e, beak: 0x2a2434, long: 5, round: 2.6, neck: 0, skull: 2.3, bill: 1.8, span: 9.5, broad: 3.6, tail: "fork",
    extra: (pen, { x, y }) => pen.face([[x - 2.2, y + 0.4], [x + 1.6, y + 0.4], [x + 1.8, y + 2.6], [x - 1.4, y + 2]], 0xd9603c, true),
  },
  vulture: {
    body: 0x6b4a34, belly: 0x54382a, wing: 0x7d5a3e, tips: 0x2e2028, head: 0xe79a86, beak: 0xf0c890, long: 6, round: 3.6, neck: 2.2, skull: 1.9, bill: 2.8, span: 10.5, broad: 7, tail: "fan", tailed: 0x4a3228,
    extra: (pen, { x, y }) => pen.oval(x + 2.8, y + 1.6, 2.2, 1.9, 0xf3e6d0),
  },
  eagle: { body: 0x5a3a2c, wing: 0x70493a, tips: 0x2c1c22, head: 0xffffff, beak: 0xffbd2e, long: 6.2, round: 3.1, neck: 0.8, skull: 2.5, bill: 3, span: 11, broad: 6.6, tail: "fan", tailed: 0xffffff },
  pigeon: {
    body: 0x9aa6c0, belly: 0xb9c3d6, wing: 0xb4bfd4, tips: 0x5a6480, head: 0x5d6a8c, beak: 0xe8a08a, long: 6, round: 3.4, neck: 0.6, skull: 2.2, bill: 2, span: 9, broad: 5.6, tail: "fan", tailed: 0x5a6480,
    extra: (pen, { x, y }) => pen.face([[x + 0.4, y + 1.2], [x + 3.4, y + 0.6], [x + 3.8, y + 3], [x + 1, y + 3]], 0x4fb58e, true).dot(x + 2, y + 2, 0xb476c8).dot(x + 3, y + 2, 0xb476c8),
  },
  raven: {
    body: 0x363a52, wing: 0x474d6c, tips: 0x20222f, beak: 0x7e8498, long: 6, round: 3.1, neck: 0.6, skull: 2.5, bill: 3.6, span: 10.5, broad: 6.2, tail: "fan",
    extra: (pen, { x, y }) => pen.dot(x - 2, y - 1, 0xffd84a).dot(x - 1, y - 1, 0xffd84a),
  },
  parrot: {
    body: 0xf0453c, wing: 0x2f8fe8, tips: 0x1f4fae, beak: 0xf6ecd8, long: 5.6, round: 3.1, neck: 0.2, skull: 2.8, bill: 2.2, span: 9, broad: 5.6, tail: "long", tailed: 0x2f7fe0,
    extra: (pen, { x, y }) => pen.oval(x - 0.8, y + 0.2, 1.9, 1.7, 0xffffff, true).face([[x - 2, y - 1.4], [x - 5, y + 0.4], [x - 4.4, y + 3], [x - 2, y + 1.8]], 0x35303f, true).face([[13, 9], [18, 9], [18, 11], [13, 11]], 0xffd23a, true),
  },
  puffin: {
    body: 0x2f3550, belly: 0xffffff, wing: 0x424a6c, tips: 0x20243a, beak: 0xff7a2e, long: 5.6, round: 3.9, neck: 0, skull: 3, bill: 3, span: 7.5, broad: 4, tail: "short",
    extra: (pen, { x, y }) => pen.oval(x - 0.2, y + 0.4, 2.3, 2.1, 0xffffff, true).face([[x - 1.6, y - 1.6], [x - 6, y + 0.4], [x - 5, y + 2.4], [x - 1.6, y + 2.6]], 0xff7a2e, true).line(x - 3, y - 1, x - 3, y + 2, 0xffd84a).line(17, 15, 20, 15, 0xff7a2e),
  },
};

/** From the front: it is the only one that looks at whoever comes. */
function bat(pose: Pose): Art {
  return art(WIDE, TALL, (pen) => {
    const [x, y] = [13, 11];
    for (const side of [-1, 1]) {
      const at = (dx: number, dy: number) => [x + side * dx, y + dy] as const;
      const lift = pose === 0 ? -6.5 : pose === 1 ? -1.5 : 4;
      const skin = side < 0 ? 0x8a5aa8 : 0x74478f;
      pen.face([at(1, -1.5), at(6, lift - 1), at(12.5, lift + 0.5), at(11.5, lift + 5), at(9, lift * 0.6 + 3.2), at(7, lift * 0.4 + 5), at(4.4, 2.6), at(1.5, 4)], skin);
      pen.line(...at(1, -1), ...at(6, lift), 0x4a2a62).line(...at(6, lift), ...at(8, lift * 0.5 + 3.4), 0x4a2a62);
      pen.face([at(0.6, -3), at(3.4, -7.5), at(3.6, -2)], 0x6b4484);
    }
    pen.oval(x, y + 0.6, 3.6, 4.4, 0x6b4484);
    pen.rows(x - 3, y - 2, ["ee..ee", ".e..e.", "......", ".w..w."], { e: 0xff5a44 + SHINES, w: 0xffffff });
  });
}

/** Folded out of paper: all faces, no feathers. */
function crane(pose: Pose): Art {
  return art(WIDE, TALL, (pen) => {
    const [light, plain, dark, red] = [0xffffff, 0xe9e2ee, 0xb7abc8, 0xe8708f];
    const high = [1, 6, 19][pose]!;
    pen.face([[11, 11], [17, 11], [20, high]], dark, true);
    // Neck and tail, as sharp as a fold gets.
    pen.face([[10, 14], [3.4, 5], [5.6, 6], [13.5, 12.5]], plain, true).face([[3.8, 5], [0.4, 7.6], [5.4, 7]], red, true);
    pen.face([[14, 13], [25, 5], [17, 15]], dark, true);
    pen.face([[8, 13], [18, 12.5], [13.5, 17.5]], plain, true).face([[13, 13], [18, 12.5], [13.5, 17.5]], dark, true);
    pen.face([[8.6, 13], [15.6, 12.6], [15, high]], light, true).face([[12.6, 13], [15.6, 12.6], [15, high]], red, true);
  });
}

export function birdArt(kind: BirdKind, pose: Pose): Art {
  return once(`bird ${kind} ${pose}`, () => {
    if (kind === "bat") return bat(pose);
    if (kind === "papercrane") return crane(pose);
    if (kind === "pelican") return art(WIDE, TALL, (pen) => pen.rows(3, 2, PELICAN.rows[pose]!, PELICAN.inks));
    return bird(BIRD_LOOKS[kind]!, pose);
  });
}

// Bugs: eighteen wide. Their eye blinks, so it is drawn by whoever stamps them.
export const BUG_AT = { x: 9, y: 9 };
export const BUG_EYE: { readonly [kind in BugKind]?: readonly [number, number] } = { moth: [8, 10], glitch: [4, 8], dragonfly: [2, 8], mosquito: [3, 9] };

type Wings = 0 | 1;
const BUG_LOOKS: { readonly [kind in BugKind]: (pen: Pen, wings: Wings) => void } = {
  ladybug: (pen, wings) => {
    veils(pen, wings, 0xffe9f2);
    legs(pen, wings, 0x2a1c2c);
    pen.oval(4.4, 10, 2.9, 2.9, 0x35263a).oval(10.4, 9.6, 6.2, 4.8, 0xf04a3c);
    pen.line(10, 5, 11, 14, 0x7a1c2a).rows(6, 7, ["..kk...kk.", "..kk...kk.", "..........", ".kk..kk...", ".kk..kk...", "........k."], { k: 0x35203a });
  },
  beetle: (pen, wings) => {
    veils(pen, wings, 0xe4f7ff);
    legs(pen, wings, 0x2c4a2c);
    pen.oval(4.4, 9.8, 3, 2.8, 0x3f8a3a).oval(10.6, 9.6, 6.2, 4.6, 0x6fd047).line(6, 9, 16, 10, 0x2f7434).line(1, 5, 3, 7, 0x2f7434).line(1, 5, 1, 4, 0x2f7434);
  },
  moth: (pen, wings) => {
    for (const side of [-1, 1]) {
      const at = (dx: number, dy: number) => [9 + side * dx, 9 + dy] as const;
      const lift = wings === 0 ? -6 : -2.5;
      pen.face([at(1, -1), at(5, lift - 0.5), at(8.8, lift + 1), at(7.6, 1.8), at(2, 2.2)], 0xe0c48e).face([at(1, 1), at(6.6, 2), at(5, 6.4), at(1.5, 4.4)], 0xc49a66);
      pen.oval(9 + side * 5.4, 8.4 + lift * 0.45, 1.6, 1.6, 0x6b4632, true).dot(...at(5.4 - (side > 0 ? 0 : 0), lift * 0.45 - 0.8), 0xffe9b0);
      pen.line(...at(1, -4), ...at(3, -7), 0x7a5a40);
    }
    pen.oval(9, 10, 2.1, 5, 0x9a7a5a);
  },
  scarab: (pen, wings) => {
    veils(pen, wings, 0xf6e3a8);
    legs(pen, wings, 0x5a3d22);
    pen.oval(4.6, 9.6, 3.2, 3, 0x1f7f86).oval(10.8, 9.6, 6.2, 4.6, 0x2fb4a8).line(10, 5, 10, 14, 0xffd84a).line(7, 6, 7, 13, 0xffd84a).line(11, 9, 16, 9, 0x1f7f86);
    pen.face([[0.6, 6], [3.4, 7.6], [2, 9]], 0xffd84a);
  },
  mosquito: (pen, wings) => {
    veils(pen, wings, 0xe9f7ff);
    pen.line(0, 13, 3, 10, 0xd8dcec);
    for (const [x, dx] of [[6, -2], [8, 0], [10, 3]] as const) pen.line(x, 10, x + dx, 13, 0x39405a).line(x + dx, 13, x + dx + 1 - wings, 16, 0x39405a);
    pen.oval(4.4, 9.4, 2.3, 2.2, 0x5f6b8c).oval(8, 8.6, 3, 2.4, 0x7683a6).face([[9, 8], [17, 10.4], [16.6, 12.6], [9, 11]], 0xe05a5a).line(12, 9, 12, 11, 0x5f3a56).line(14, 10, 14, 12, 0x5f3a56);
  },
  wasp: (pen, wings) => {
    veils(pen, wings, 0xf4fbff);
    legs(pen, wings, 0x2f2430);
    pen.oval(4, 9.4, 2.7, 2.6, 0xffc92e).oval(7.6, 9, 2.4, 2.6, 0x3a2c38).oval(12, 10, 4.6, 3.9, 0xffc92e);
    for (const x of [10, 13]) pen.line(x, 6, x, 13, 0x3a2430, 1).line(x + 1, 7, x + 1, 13, 0x3a2430);
    pen.line(16, 10, 17, 11, 0xfff0d0).line(1, 5, 3, 7, 0x2f2430);
  },
  roach: (pen, wings) => {
    veils(pen, wings, 0xe0b890);
    legs(pen, wings, 0x5f3420);
    pen.line(0, 4, 3, 8, 0x8a5230).line(2, 3, 4, 7, 0x8a5230).oval(4.4, 10, 3, 2.5, 0x7a4326).oval(11, 10, 6.6, 3.7, 0xb0633a).line(6, 9, 17, 9, 0x6b3820).line(9, 11, 16, 11, 0xd08a58);
  },
  dragonfly: (pen, wings) => {
    const lift = wings === 0 ? -6 : -2;
    for (const x of [6, 9]) {
      pen.face([[x, 8], [x + 1.6, 8], [x + 4.4, 8 + lift], [x + 1.4, 7 + lift]], 0xe2fbff).face([[x, 10], [x + 1.6, 10], [x + 4.4, 10 - lift], [x + 1.4, 11 - lift]], 0xa8e6f0);
    }
    pen.oval(3.4, 9.2, 2.6, 2.5, 0x2f9fb0).oval(7.4, 9.2, 3, 2.3, 0x3fd0c0).face([[9, 8], [18, 8.6], [18, 10.2], [9, 10.6]], 0x3fd0c0).line(11, 9, 11, 10, 0x1f7a80).line(14, 9, 14, 10, 0x1f7a80);
  },
  glitch: (pen, wings) => {
    // It is drawn wrong, and each time in another way.
    const slip = wings === 0 ? [0, 2, -1, 0, 1] : [1, -1, 0, 2, -1];
    pen.oval(9, 9, 6.5, 5.4, 0xff4ad0);
    const rows = pen.cells.slice();
    pen.cells.fill(-1);
    for (let y = 0; y < pen.tall; y++) for (let x = 0; x < pen.wide; x++) {
      const color = rows[y * pen.wide + x]!;
      if (color >= 0) pen.dot(x + slip[Math.floor(y / 3) % 5]! * 1.5, y, color);
    }
    pen.box(1 + wings * 2, 12, 4, 2, 0x3ff0ff, true).box(12 - wings, 3, 5, 2, 0x3ff0ff, true).box(11, 9 + wings, 6, 2, 0xffffff, true).box(7, 6, 2, 2, 0x1c1028, true).box(9, 11, 5, 1, 0x1c1028, true);
  },
  mite: (pen, wings) => {
    veils(pen, wings, 0xffffff);
    for (const x of [4, 8, 12]) pen.line(x, 12, x - 1 + wings, 16, 0x3f7fbe);
    // Made of ice, with spikes on its back.
    pen.face([[2, 10], [5, 5.4], [7, 7], [9, 3.6], [11, 6.4], [13.6, 5], [16.6, 10], [13, 14], [5, 14]], 0x8fd0ff).face([[5, 10], [9, 6], [11, 11], [8, 13]], 0xdaf2ff, true);
  },
  firebug: (pen, wings) => {
    const lick = wings === 0 ? 0 : 2;
    pen.face([[8, 7], [10 + lick, 0.6], [11.6, 4], [15 + lick, 1.6], [14.6, 7]], 0xffb03c, true).face([[9.4, 7], [11 + lick * 0.6, 3.4], [13, 7]], 0xfff0a0, true);
    legs(pen, wings, 0x7a1c24);
    pen.oval(4.4, 10, 3, 2.8, 0x8a2430).oval(10.8, 9.8, 6, 4.4, 0xff8a2e).rows(8, 7, ["kk..kk", "kk..kk", "......", ".kk.kk", ".kk.kk"], { k: 0x8a2430 });
  },
};

/** Two wings on its back. */
function veils(pen: Pen, wings: Wings, color: Color): void {
  if (wings === 1) pen.oval(13, 5.6, 4.4, 2.2, tone(color, -0.9), true).oval(10, 5, 4.6, 2.2, color, true);
  else pen.oval(12.4, 4, 2.3, 3.8, tone(color, -0.9), true).oval(8, 4, 2.6, 4, color, true).line(8, 2, 9, 7, tone(color, -0.9));
}

function legs(pen: Pen, wings: Wings, color: Color): void {
  for (const x of [7, 12]) pen.line(x, 13, x - 1 + wings * 2, 15, color);
}

export function bugArt(kind: BugKind, wings: Wings): Art {
  return once(`bug ${kind} ${wings}`, () => art(18, 18, (pen) => BUG_LOOKS[kind](pen, wings)));
}

// Aircraft: up to thirty wide.
export const PLANE_AT = { x: 14, y: 9 };
const GLASS = 0x9fe3f6;

const PLANE_LOOKS: { readonly [kind in PlaneKind]: (pen: Pen, step: 0 | 1) => void } = {
  biplane: (pen) => {
    const [red, cream] = [0xf0a83c, 0xfff0d2];
    pen.face([[23, 8], [27, 2.4], [28.6, 2.4], [28.6, 9]], red).face([[3, 7.4], [6, 6], [26, 7.4], [28.6, 9], [18, 12.4], [6, 12.4], [3, 11]], red);
    pen.oval(4.4, 9.2, 2.4, 3, 0x7a5a48);
    for (const x of [8, 15]) pen.line(x, 3, x, 14, 0x5a3d2c);
    pen.box(5, 2, 15, 2, cream).box(4, 14, 15, 2, cream).oval(13.4, 6.6, 1.9, 1.9, 0x6b4632).oval(13.4, 5.8, 1.6, 1.2, GLASS, true).line(20, 9, 26, 9, cream);
    pen.oval(9, 17, 1.6, 1.6, 0x35303f);
  },
  plane: (pen) => {
    pen.face([[22, 8], [26, 2], [28.6, 2], [28, 9.4]], 0xe8504a).face([[2.6, 9], [6, 6.4], [21, 6.4], [28.6, 8.4], [22, 12], [6, 12.6], [3, 11]], 0xfdf6ee);
    pen.face([[2.8, 10], [28, 9], [22, 12], [6, 12.6]], 0xe8504a).face([[7.6, 7], [10, 3.8], [16, 3.8], [18, 7]], GLASS).line(13, 4, 13, 6, 0xffffff);
    pen.face([[11, 10], [18, 10], [22, 13.6], [14, 13.6]], 0xc23c44).oval(4, 9.6, 1.5, 2, 0x4a4458);
  },
  seaplane: (pen) => { pen.rows(4, 2, SEAPLANE.rows, SEAPLANE.inks); },
  helicopter: (pen, step) => {
    pen.face([[14, 7.6], [28, 6.6], [28, 8.4], [15, 11]], 0x3f9a62).oval(27, 6.8, step === 0 ? 1.1 : 2.6, step === 0 ? 3 : 1.1, 0xe6ecf6, true);
    pen.oval(10, 9, 7.6, 4.8, 0x4fb574).face([[2.6, 9], [5, 5.2], [9, 4.6], [9, 9.6]], GLASS).line(9, 5, 9, 9, 0x2f7a52);
    pen.box(11, 7, 4, 3, 0xd8f4ff, true).line(10, 2, 10, 4, 0x35404f).line(3, 16, 17, 16, 0x35404f).line(7, 13, 6, 15, 0x35404f).line(13, 13, 14, 15, 0x35404f);
    if (step === 0) pen.line(0, 1, 21, 1, 0xe6ecf6); else pen.line(5, 1, 15, 1, 0xe6ecf6);
  },
  drone: (pen, step) => {
    for (const x of [4, 22]) {
      pen.line(x, 5, x, 7, 0x8a92a6);
      if (step === 0) pen.line(x - 4, 4, x + 4, 4, 0xe6ecf6); else pen.line(x - 1, 4, x + 1, 4, 0xe6ecf6);
    }
    pen.face([[2, 7], [24, 7], [18, 10.4], [8, 10.4]], 0x59627c).oval(13, 9.4, 5.6, 3.4, 0x444c66).oval(12, 11, 2.2, 2.2, 0x1c1a2a).box(11, 10, 2, 2, (step === 0 ? 0xff4a5c : 0xff9aa4) + SHINES, true);
    pen.line(6, 11, 5, 15, 0x8a92a6).line(20, 11, 21, 15, 0x8a92a6);
  },
  ufo: (pen, step) => {
    pen.oval(14, 6.6, 6, 5.6, 0x9fffd8).oval(14, 6.4, 1.9, 2.6, 0x4f9f6a, true).dot(13, 5, 0x15121f).dot(14, 5, 0x15121f);
    pen.oval(14, 10.4, 12.6, 3.6, 0xa8b4d8).oval(14, 13, 6, 1.6, 0x6b7299, true);
    [4, 9, 14, 19, 23].forEach((x, n) => pen.box(x, 10, 2, 2, (n % 2 === step ? 0xffe94a : 0xff4ad0) + SHINES, true));
  },
  sleigh: (pen, step) => {
    // One of the nine, with its red nose, and who sits behind it.
    pen.line(5, 6, 3, 2, 0x7a5236).line(5, 6, 6, 2, 0x7a5236).line(3, 3, 1, 2, 0x7a5236);
    pen.oval(10, 10, 4.4, 2.4, 0xb07a48).face([[6, 11], [4, 5.6], [7, 5.6], [9, 9]], 0xb07a48).oval(4.6, 6.8, 2.6, 1.7, 0xb07a48).box(1, 6, 2, 2, 0xff4a3c + SHINES, true).dot(4, 6, 0x15121f);
    for (const [x, dx] of [[7, -2], [8, 1], [12, -1], [13, 2]] as const) pen.line(x, 12, x + (step === 0 ? dx : -dx), 15, 0x8a5a38);
    pen.line(14, 9, 17, 9, 0xffd84a);
    pen.face([[17, 8], [19, 10.4], [26, 10.4], [28, 5], [29.4, 5], [28, 14], [18, 14]], 0xd8303c).line(16, 16, 27, 16, 0xffd84a).line(28, 15, 29, 14, 0xffd84a).line(19, 14, 19, 15, 0xffd84a).line(26, 14, 26, 15, 0xffd84a);
    pen.oval(22.4, 8.4, 2.8, 3, 0xe8443f).oval(21.6, 5.2, 1.8, 1.8, 0xf6d0b0).oval(21.2, 6.6, 1.9, 1.4, 0xffffff, true).face([[19.6, 4.4], [22, 0.8], [25, 2.2], [23.6, 4.4]], 0xe8443f).oval(25.2, 2.8, 0.9, 0.9, 0xffffff, true);
  },
  rocket: (pen) => {
    pen.face([[18, 6], [24, 1], [26, 1], [25, 7]], 0xe8504a).face([[18, 12], [24, 17], [26, 17], [25, 11]], 0xb8384a);
    pen.face([[7, 5.4], [22, 5.4], [25, 7], [25, 11], [22, 12.6], [7, 12.6]], 0xf7f8fd).face([[7, 5.4], [7, 12.6], [3, 11], [1, 9], [3, 7]], 0xe8504a).line(7, 5, 7, 12, 0xb8384a);
    for (const x of [11, 17]) pen.oval(x, 9, 2.1, 2.1, 0x39405a, true).oval(x, 9, 1.2, 1.2, 0x5fd0ff, true);
    pen.box(25, 7, 2, 4, 0x59607a);
  },
};

export function planeArt(kind: PlaneKind, step: 0 | 1): Art {
  return once(`plane ${kind} ${step}`, () => art(30, 19, (pen) => PLANE_LOOKS[kind](pen, step)));
}
