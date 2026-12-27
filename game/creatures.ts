// Who flies in which level: how each looks, how fast it comes, and how it
// moves up and down. Only data: a new one is one more entry.

import type { Color } from "./canvas";

/** Rows of signs, each a color; one after the other, they move. */
type Pictures = readonly (readonly string[])[];

/** How a bird moves up and down, never farther than it swings. */
type Way = "waves" | "dives" | "flutters";
export interface Bird {
  speed: number;
  way: Way;
  /** How often its wings beat: pictures a second. */
  beats: number;
  /** Wings up, level and down; `#` is its own color, the body in row 3. */
  looks: Pictures;
  colors: { readonly [sign: string]: Color };
}
export type BirdKind = "goose" | "gull" | "swallow" | "vulture" | "pelican" | "eagle" | "pigeon" | "raven" | "papercrane" | "parrot" | "puffin" | "bat";

const NONE = ".........";
export const BIRDS: { readonly [kind in BirdKind]: Bird } = {
  goose: {
    speed: 9, way: "waves", beats: 7, colors: { o: 0xff9a3c, w: 0xffffff },
    looks: [
      ["....##...", "....###..", "o##.###..", ".#######.", "...w###.."],
      [NONE, NONE, "o##......", ".########", "...w###.."],
      [NONE, NONE, "o##......", ".#######.", "...w###..", "....##...", "....#...."],
    ],
  },
  gull: {
    speed: 9.5, way: "waves", beats: 4, colors: { o: 0xffc23c, k: 0x4a5262 },
    looks: [
      ["....kk...", "...###...", ".#.###...", "o#######.", "...###..k"],
      [NONE, NONE, ".#.####kk", "o#######.", "...###..k"],
      [NONE, NONE, ".#.......", "o#######.", "...###..k", "...###...", "....kk..."],
    ],
  },
  swallow: {
    speed: 11, way: "flutters", beats: 11, colors: { b: 0xf3e9d8, r: 0xc8553a },
    looks: [
      ["....##...", "...###...", "..###...#", "r######..", "..bbb...#"],
      [NONE, NONE, "..#####.#", "r######..", "..bbb...#"],
      [NONE, NONE, "..##....#", "r######..", "..bbb...#", "...###...", "....##..."],
    ],
  },
  vulture: {
    speed: 9, way: "waves", beats: 3, colors: { h: 0xe8a08a, w: 0xe8dcc8 },
    looks: [
      ["...####..", "...#####.", "....####.", "hh#######", "..w####.."],
      [NONE, "....#####", "...#####.", "hh#######", "..w####.."],
      [NONE, NONE, "....##...", "hh#######", "..w#####.", "...#####.", "...####.."],
    ],
  },
  pelican: {
    speed: 10, way: "dives", beats: 5, colors: { o: 0xffa63c, k: 0x39404f },
    looks: [
      ["....kkk..", "....####.", "..#.####.", "oo######.", "ooo####.."],
      [NONE, NONE, "..#.###kk", "oo######.", "ooo####.."],
      [NONE, NONE, "..#......", "oo######.", "ooo####..", "....####.", "....kkk.."],
    ],
  },
  eagle: {
    speed: 11.5, way: "dives", beats: 4, colors: { w: 0xffffff, o: 0xffc23c },
    looks: [
      ["...####..", "...#####.", ".ww.###..", "ow#####ww", "...####.."],
      [NONE, "....#####", ".ww####..", "ow#####ww", "...####.."],
      [NONE, NONE, ".ww......", "ow#####ww", "...#####.", "...#####.", "...###..."],
    ],
  },
  pigeon: {
    speed: 11, way: "flutters", beats: 12, colors: { g: 0x4fae8a, o: 0xe8a08a, k: 0x3b4152 },
    looks: [
      ["....##...", "....#k#..", ".g..#k#..", "og#####..", "..####.kk"],
      [NONE, NONE, ".g.##k#k.", "og#####..", "..####.kk"],
      [NONE, NONE, ".g.......", "og#####..", "..#k##.kk", "...#k#...", "....##..."],
    ],
  },
  raven: {
    speed: 11.5, way: "waves", beats: 6, colors: { k: 0x8a8f9c, e: 0xffd84a },
    looks: [
      ["...#.#...", "...####..", ".e#.###..", "k########", "...####.#"],
      [NONE, "......#.#", ".e######.", "k########", "...####.#"],
      [NONE, NONE, ".e#......", "k########", "...####.#", "...####..", "...#.#..."],
    ],
  },
  papercrane: {
    speed: 12, way: "waves", beats: 3, colors: { b: 0xe07a9a },
    looks: [
      ["....#....", "...##...#", "#..#b#.#.", ".#.#b##..", "..#b##..."],
      [NONE, "........#", "#..####b.", ".##b###..", "..#b##..."],
      [NONE, "........#", "#......#.", ".##b###..", "..#b##...", "...#b#...", "....#...."],
    ],
  },
  parrot: {
    speed: 12, way: "flutters", beats: 10, colors: { b: 0x2f8fe8, y: 0xffd23a, o: 0xf3e9d8, k: 0x23262f },
    looks: [
      ["....bb...", "....ybb..", ".w#.yb...", "ok####...", "..####bbb"],
      [NONE, NONE, ".##yybbb.", "ok####...", "..####bbb"],
      [NONE, NONE, ".##......", "ok####...", "..#yb#bbb", "...ybb...", "....bb..."],
    ],
  },
  puffin: {
    speed: 12.5, way: "dives", beats: 14, colors: { w: 0xffffff, o: 0xff7a2e },
    looks: [
      ["....##...", "...###...", ".##.##...", "oww####..", "o.www###."],
      [NONE, NONE, ".######..", "oww####..", "o.www###."],
      [NONE, NONE, ".##......", "oww####..", "o.www###.", "...###...", "....##..."],
    ],
  },
  bat: {
    speed: 13, way: "flutters", beats: 13, colors: { e: 0xff4a3c },
    looks: [
      ["#.......#", "##.#.#.##", ".##e#e##.", "..#####..", "....#...."],
      [NONE, "...#.#...", "###e#e###", "#.#####.#", "....#...."],
      [NONE, "...#.#...", "..#e#e#..", ".#######.", "##.#.#.##", "#.......#"],
    ],
  },
};

/** How far from its height a bird is at `time`: from -1 to 1. */
export function swings(way: Way, time: number, phase: number): number {
  switch (way) {
    case "waves": return Math.sin(time * 2.4 + phase);
    // It waits above or below, then changes quickly.
    case "dives": return Math.tanh(Math.sin(time * 2 + phase) * 3);
    case "flutters": return 0.72 * Math.sin(time * 2.9 + phase) + 0.28 * Math.sin(time * 8.3 + phase * 2);
  }
}

export interface Bug {
  speed: number;
  /** How well it follows up and down, compared with a beetle. */
  turns: number;
  looks: Pictures;
  colors: { readonly [sign: string]: Color };
}
export type BugKind = "ladybug" | "beetle" | "moth" | "scarab" | "mosquito" | "wasp" | "roach" | "dragonfly" | "glitch" | "mite" | "firebug";

const ROUND: Pictures = [
  ["w.....w", ".ww.ww.", ".#####.", "e#####t", ".#####.", "..l.l.."],
  [".......", "ww...ww", ".#####.", "e#####t", ".#####.", ".l...l."],
];
const DOTTED: Pictures = [
  ["w.....w", ".ww.ww.", ".##t##.", "e#t#t#t", ".#####.", "..l.l.."],
  [".......", "ww...ww", ".##t##.", "e#t#t#t", ".#####.", ".l...l."],
];
const FLAT: Pictures = [
  ["..w..w.", ".www.ww", "l######", "e##t###", ".l.l.l.", "l.l.l.."],
  [".......", "wwwwwww", "l######", "e##t###", ".l.l.l.", ".l.l.l."],
];
const STRIPED: Pictures = [
  ["..ww.w.", "...www.", ".##t#t.", "e##t#tt", "..#t#..", "..l.l.."],
  [".......", ".wwwww.", ".##t#t.", "e##t#tt", "..#t#..", "..l.l.."],
];
const LONG: Pictures = [
  [".ww.ww.", "..w.w..", "##.....", "e######", "..w.w..", ".ww.ww."],
  ["..w.w..", "..www..", "##.....", "e######", "..www..", "..w.w.."],
];
const WIDE: Pictures = [
  ["ww...ww", "www.www", ".wt#tw.", "..e#...", "..###..", "...#..."],
  [".......", ".ww.ww.", ".wt#tw.", "..e#...", "..###..", "...#..."],
];
const THIN: Pictures = [
  ["...w.w.", "...www.", ".##....", "l.####t", "l.l.l..", "..l.l.."],
  [".......", "..wwwww", ".##....", "l.####t", "l.l.l..", ".l.l..."],
];
const BROKEN: Pictures = [
  ["##..w..", "..###.t", "t.#e##.", ".##.##w", "w.###..", "..t..##"],
  ["..w.##.", "t.###..", ".##.#.w", "w#e###.", "..##..t", "##..t.."],
];

export const BUGS: { readonly [kind in BugKind]: Bug } = {
  ladybug: { speed: 14.5, turns: 0.9, looks: DOTTED, colors: { "#": 0xf04a3c, t: 0x2a1c22, w: 0xffe9e4, l: 0x2a1c22 } },
  beetle: { speed: 16, turns: 1, looks: ROUND, colors: { "#": 0x7fdc42, t: 0x3f7d1d, w: 0xe9f7ff, l: 0x2c4a1c } },
  // Slow, and hard to shake off.
  moth: { speed: 14.5, turns: 1.3, looks: WIDE, colors: { "#": 0x8a7458, t: 0x5a4632, w: 0xe6d3ae, l: 0x5a4632 } },
  scarab: { speed: 16.5, turns: 1, looks: FLAT, colors: { "#": 0x2fa8a0, t: 0xffd84a, w: 0xf6e3a8, l: 0x5a3d22 } },
  mosquito: { speed: 17, turns: 1.15, looks: THIN, colors: { "#": 0x55607a, t: 0xe04a4a, w: 0xe9f7ff, l: 0x2b2f3f } },
  // Fast, and it cannot turn as well.
  wasp: { speed: 20, turns: 0.85, looks: STRIPED, colors: { "#": 0xffc92e, t: 0x2a2018, w: 0xf4fbff, l: 0x2a2018 } },
  roach: { speed: 18, turns: 1.05, looks: FLAT, colors: { "#": 0xb0633a, t: 0x5a2c18, w: 0xe0b890, l: 0x6b3a20 } },
  dragonfly: { speed: 20, turns: 1, looks: LONG, colors: { "#": 0x3fd0c0, t: 0x1f7a80, w: 0xd8fbff, l: 0x1f7a80 } },
  glitch: { speed: 18.5, turns: 1.15, looks: BROKEN, colors: { "#": 0xff4ad0, t: 0x3ff0ff, w: 0xffffff, l: 0x3ff0ff } },
  mite: { speed: 19, turns: 1.1, looks: ROUND, colors: { "#": 0x7fc4ff, t: 0x2f6fb0, w: 0xffffff, l: 0x2f6fb0 } },
  firebug: { speed: 20.5, turns: 1.1, looks: DOTTED, colors: { "#": 0xff8a2e, t: 0x7a1c14, w: 0xffe07a, l: 0x7a1c14 } },
};

export interface Plane {
  speed: number;
  /** How many rows it is above the middle. */
  up: number;
  looks: Pictures;
  colors: { readonly [sign: string]: Color };
  /** A propeller at its nose, or fire behind it. */
  has?: "propeller" | "fire";
}
export type PlaneKind = "biplane" | "plane" | "seaplane" | "helicopter" | "drone" | "ufo" | "sleigh" | "rocket";

export const PLANES: { readonly [kind in PlaneKind]: Plane } = {
  biplane: {
    speed: 22, up: 2, has: "propeller", colors: { "#": 0xf0a83c, k: 0x5a3d22, w: 0xbfe6ff },
    looks: [["..######...", "...k..k...#", ".##w#######", "...k..k.##.", "..######..."]],
  },
  plane: {
    speed: 26, up: 2, has: "propeller", colors: { "#": 0xe8504a, w: 0xbfe6ff },
    looks: [["...###....#", ".##w#######", "###########", "...###....."]],
  },
  seaplane: {
    speed: 24, up: 2, has: "propeller", colors: { "#": 0xf7f3ea, w: 0x2f7f9e, k: 0x8a92a6, r: 0xe8504a },
    looks: [["..######..r", ".##w#######", "rrrrrrrrrr.", "...k...k...", ".#######..."]],
  },
  helicopter: {
    speed: 23, up: 3, colors: { "#": 0x3f8f5e, w: 0xbfe6ff, k: 0x2b2f3f, b: 0xdfe6f2 },
    looks: [
      ["bbbbbbbbb..", "....k.....b", ".ww###....#", "ww#########", ".#####.....", "..k.k......"],
      ["..bbbbb....", "....k.....#", ".ww###....b", "ww#########", ".#####.....", "..k.k......"],
    ],
  },
  drone: {
    speed: 26, up: 2, colors: { "#": 0x3b4152, b: 0xdfe6f2, e: 0xff3b5c, k: 0x8a92a6 },
    looks: [
      ["bbbb...bbbb", ".k.......k.", ".#########.", "...#ee##...", "..k.....k.."],
      [".bb.....bb.", ".k.......k.", ".#########.", "...##ee#...", "..k.....k.."],
    ],
  },
  ufo: {
    speed: 28, up: 2, colors: { "#": 0xa8b4d0, w: 0x9fffd0, y: 0xffe94a, z: 0xff4ad0 },
    looks: [
      ["....www....", "...wwwww...", ".#########.", "##y##z##y##", "..#######.."],
      ["....www....", "...wwwww...", ".#########.", "##z##y##z##", "..#######.."],
    ],
  },
  sleigh: {
    speed: 28, up: 3, colors: { r: 0xff3b3c, d: 0x9a6a3c, "#": 0xd8303c, w: 0xffffff, g: 0xffd84a, s: 0xf3d0b0 },
    looks: [
      ["......w....", ".d....#....", "rdd..#sw.g.", ".ddddd##.##", ".d..d.####.", "d...dgggggg"],
      ["......w....", ".d....#....", "rdd..#sw.g.", ".ddddd##.##", "..dd..####.", "..dd.gggggg"],
    ],
  },
  rocket: {
    speed: 31, up: 2, has: "fire", colors: { "#": 0xf4f6fb, r: 0xe8504a, w: 0x4fc0ff },
    looks: [["........rr.", "..#######r.", "rr##w##w##.", "..#######r.", "........rr."]],
  },
};
