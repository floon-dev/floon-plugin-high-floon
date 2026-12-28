// Figures drawn by hand for fine pixels: lit from the upper left, each in few
// colors, so that two of them are enough in a cell.

import { mix, shade, type Canvas, type Color } from "./canvas";

type Inks = { readonly [sign: string]: Color };

/** Its left upper corner at a pixel. */
export function stamp(canvas: Canvas, x: number, y: number, rows: readonly string[], inks: Inks, paint: (color: Color) => Color = (color) => color, part = 1): void {
  rows.forEach((row, down) => {
    for (let across = 0; across < row.length; across++) {
      const color = inks[row[across]!];
      if (color !== undefined) canvas.set(x + across, y + down, paint(color), part);
    }
  });
}

/** Darker and cooler, or lighter and warmer: as light does it, not only dimmed. */
export function tone(color: Color, step: number): Color {
  if (step > 0) return mix(color, 0xfff3c4, step * 0.28);
  return mix(shade(color, 1 + step * 0.13), 0x5c2468, -step * 0.17);
}

export const BOAT = {
  rows: [
    "......m........",
    ".....wmc.......",
    ".....wmcc......",
    "....wwmcc......",
    "....wwmccc.....",
    "...wwwmccc.....",
    "...wwwmcccc....",
    "..wwwwmcccc....",
    "..wwwwmccccc...",
    ".wwwwwmccccc...",
    "......m........",
    "RRRRRRRRRRRRRRR",
    ".rrrrrrrrrrrrd.",
    ".rrrrrrrrrrrdd.",
    "..rrrrrrrrrdd..",
    "..ddddddddddd..",
  ],
  inks: { w: 0xfffdf4, c: 0xd9cfe0, m: 0x6b4634, R: 0xff8a6b, r: 0xd8433f, d: 0x9a2f45 },
};
export const BUOY = {
  rows: ["...y...", "..yYy..", "...k...", "..Rrd..", "..Rrd..", "..wwc..", ".wwwcc.", ".Rrrdd.", ".Rrrdd.", "RrrrrdD", ".kkkkk.", ".kkkkk."],
  inks: { y: 0xffd84a, Y: 0xfff7d0, k: 0x3a2a44, R: 0xff8a6b, r: 0xe0443f, d: 0x9a2f45, D: 0x7a2540, w: 0xfffdf4, c: 0xd0c4da },
};
export const DUCK = {
  rows: [
    "......yyyy.....",
    ".....YYyyyy....",
    "....YYykwyyy...",
    "....YyykkyyOOO.",
    "....yyyyyyoooo.",
    ".....yyyyyoo...",
    "y.....yyyd.....",
    "yy..yyyyyyd....",
    "yyyyyyyyyyyd...",
    ".yYYyyddyyyd...",
    ".yyyyyyddyyd...",
    "..yyyyyyyyd....",
    "...ddddddd.....",
  ],
  inks: { y: 0xffcf33, Y: 0xfff0a0, d: 0xe09a26, k: 0x2a2034, w: 0xffffff, O: 0xffa04a, o: 0xf0762e },
};
/** Wings up, level and down; its body is always as high. */
export const PELICAN = {
  rows: [
    ["......................", "......................", ".............kkk......", "............kkkk......", "...........swwkk......", "....www...swwwwk......", "...wwkww..swwwws......", "OOOOOwww.swwwwws......", "oooooowwwswwwwws......", ".oOOOo.wwswwwwsww.....", "..oOOo.wwwswwswwwwww..", ".......cwwwwwwwwwwwwww", "........ccwwwwwwccc...", "..........cccccc......"],
    ["......................", "......................", "......................", "......................", "......................", "....www...............", "...wwkww..............", "OOOOOwww.....wwwwkkkk.", "oooooowww..wwwwwwwkkk.", ".oOOOo.wwssssssssss...", "..oOOo.wwwwwwwwwwwww..", ".......cwwwwwwwwwwwwww", "........ccwwwwwwccc...", "..........cccccc......"],
    ["......................", "......................", "......................", "......................", "......................", "....www...............", "...wwkww..............", "OOOOOwww..............", "oooooowww.............", ".oOOOo.wwwwwwwwww.....", "..oOOo.wwswwwwwswwww..", ".......cwswwwwwswwwwww", "........ccswwwwsccc...", "..........swwwwk......", "...........swwkk......", "............kkkk......", ".............kk.......", "......................"],
  ],
  inks: { w: 0xffffff, c: 0xc3bcdc, s: 0x9a90bd, k: 0x3b3350, O: 0xffc65f, o: 0xee8426 },
};
/** 17 wide: an espresso with its steam, in two states. */
const MUG = [
  "wwwwwwwwwww......", "wbbbbbbbbbc......", "wfbbbbbbbbcwww...", "wwwwwwwwwwccccw..", "wwwwwwwwwcc..cw..", "wwwwwwwwwcc..cw..",
  "wwwwrwrwwcc..cw..", "wwwwrrrwwccwww...", ".wwwwrwwwccc.....", ".wwwwwwwwcc......", "..wwwwwccc.......", "sssssssssssss....", ".ttttttttttt.....",
];
export const CUP = {
  steam: [["...h....h........", "..h....h.........", "..h....h.........", "...h....h........"], ["..h....h.........", "...h....h........", "...h....h........", "..h....h........."]],
  rows: MUG, inks: { w: 0xfffdf6, c: 0xcfc6d8, b: 0x6b3a1e, f: 0xb57a45, r: 0xe8504a, s: 0xf0e6d2, t: 0xa99a98, h: 0xffffff },
};

/** 17 wide: something under a parachute. */
export const CHUTE = {
  rows: [
    ".....rrrwwrr.....", "...rrrrwwwwrrr...", "..rrrrwwwwwwrrd..", ".rrrrrwwwwwwrrdd.", ".rrrrwwwwwwvrrdd.", "rrrrrwwwwwwvrrddd", "rrrrrwwwwwwvrrddd", "r.rr.ww.ww.vr.d.d",
    ".l.....l.l.....l.", "..l....l.l....l..", "...l...l.l...l...", "....l..l.l..l....",
  ],
  inks: { r: 0xf2604f, d: 0xb83a48, w: 0xffffff, v: 0xcdc6dc, l: 0xe8e2f2 },
};
export const PARCEL = { rows: ["bbbggbbbb", "bbbggbbbk", "ggggggggg", "bbbggbbbk", "bbbggbbkk", "bbbggbkkk", "kkkggkkkk"] };

/** 25 wide: it lands on its floats. */
export const SEAPLANE = {
  rows: [
    "....................rrr..", "...................rrrr..", "....wwwwwwwwww....rrrrd..", "....sssssssssss..rrrrdd..", "......k..k...k..wwwwwww..", "...wwggggwwwwwwwwwwwwwws.", "..wwggggGwwwwwwwwwwwwss..", ".wwwwwwwwwwwwwwwwwwss....",
    ".rrrrrrrrrrrrrrrrdd......", "..ssssssssssssss.........", ".....k......k............", ".....k......k............", "..wwwwwwwwwwwwww.........", "...ssssssssssss..........",
  ],
  inks: { w: 0xfdf9f0, s: 0xb9b2c8, r: 0xf0584a, d: 0xb13344, g: 0x8fdcf2, G: 0x3f8fb8, k: 0x5a5468 },
};

/** Far away. */
export const GULL = [["#.......#", ".##...##.", "...###...", "....#...."], ["..........", ".###.###.", "#...#...#"]];

export const STAR = {
  rows: ["....Y....", "....Y....", "...YYy...", "YYYYYyyyy", ".YYYyyyo.", "..YYyyo..", "..Yyyyo..", ".Yyo.oyo.", ".y.....o."],
  inks: { Y: 0xfff3a8, y: 0xffcf33, o: 0xef9a24 },
};
export const SMALLSTAR = { rows: ["...Y...", "...Y...", "..YYy..", "YYYwyyy", "..yyo..", "...y...", "...o..."], inks: { Y: 0xfff3a8, w: 0xffffff, y: 0xffcf33, o: 0xef9a24 } };
export const BASKET = {
  rows: ["LLLLLLLLLL", "lbbddbbddD", "lddbbddbbD", "lbbddbbddD", "DDDDDDDDDD"],
  inks: { L: 0xffd08a, l: 0xd99a55, b: 0xb87740, d: 0x9a5c34, D: 0x6e3f33 },
};
/** What the burner gives, from small to large. */
export const FLAMES = [
  ["..o..", ".oyo.", ".ywy.", "..w.."],
  ["..r..", "..o..", ".oyo.", ".oyo.", ".ywy.", ".ywy.", "..w.."],
  ["...r.", "..o..", ".oyo.", ".oyo.", "oyyyo", "oywyo", ".ywy.", ".www.", "..w.."],
];
export const FIRE = { r: 0xf2553a, o: 0xff8a2e, y: 0xffd24a, w: 0xfffbe0 };

/** 35 wide: the captain of the port. */
export const CAPTAIN = {
  rows: [
    "............wwwwwwwwww.............",
    "........wwwwwwwwwwwwwwwwwcc........",
    ".....wwwwwwwwwwwwwwwwwwwwwwccc.....",
    "...wwwwwwwwwwwwwwwwwwwwwwwwwwccc...",
    "..wwwwwwwwwwwwwYYwwwwwwwwwwwwwccc..",
    "..wwwwwwwwwwwwYyyowwwwwwwwwwwcccc..",
    "...cwwwwwwwwYYyyyyoowwwwwwwwcccc...",
    ".....cccccccYyyooyyocccccccccc.....",
    "......BBBBBBbYyyyyobbbbbbbbbn......",
    "......bbbbbbbbyyoobbbbbbbbbnn......",
    "......yyyyyyyyyyyyyyyyyyyyooo......",
    "....KKKKkkkkkkkkkkkkkkkkbbbnn......",
    "..KKKKkkkkkkkkkkkkkkkkkk...........",
    "KKKkkkkkkkkkkkkkkkkk...............",
    ".kkkkkkkkkk........................",
  ],
  inks: { w: 0xfffdf6, c: 0xc9c3dc, Y: 0xfff0a0, y: 0xffc93c, o: 0xd98a28, B: 0x4a78d8, b: 0x2f55b0, n: 0x23377c, K: 0x5a5470, k: 0x231d33 },
};
/** 9 wide: a sack of sand. */
export const SACK = {
  rows: ["..kkkkk..", "...LlL...", "..kkkkk..", ".LLllldd.", "LLlllldd.", "LlllwllddD", "LllwlwlddD", ".lllwlddD.", ".ddddddD.."].map((row) => row.padEnd(10, ".")),
  inks: { k: 0x7a4b30, L: 0xffe0a8, l: 0xdcb070, d: 0xb07f48, D: 0x8a5c38, w: 0x9a6238 },
};
