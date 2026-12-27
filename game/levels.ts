// The levels: where each leads, what it looks like, what is in the way and
// who waits at its end. Only data: a new level is one more entry.

import type { BirdKind, BugKind, PlaneKind } from "./creatures";
import type { Kind, Moment, PeakKind } from "./course";
import type { Mood } from "./light";
import type { Landmark, Prop } from "./landmarks";
import type { Color } from "./canvas";

export type Attack = "aimed" | "fan" | "wall" | "rain" | "bugs";
/** What only one boss does. */
export type Trick = "grows" | "fades" | "returns" | "counts";
export type Weather = "none" | "drizzle" | "snow" | "petals" | "sand" | "embers" | "fireflies" | "leaves";

export interface Level {
  /** Its name in the file with what was reached: it never changes. */
  id: string;
  name: string;
  /** Below the name. */
  says: string;
  /** How long it is, in metres; then comes the boss. */
  long: number;
  moment: Moment;
  /** What is in the way; what is named twice comes more often, but never twice in a row. */
  dangers: readonly Kind[];
  /** In its second half too. */
  later: readonly Kind[];
  /** How close one danger follows the other: 1, or more for closer. */
  crowd: number;
  boss: {
    name: string;
    /** How it fires, one after the other. */
    attacks: readonly Attack[];
    trick?: Trick;
    says: string;
    gone: string;
    paint: readonly [Color, Color];
    /** Its colors are side by side, not one above the other. */
    halves?: boolean;
    /** How many flares it takes. */
    hp: number;
    /** How long it waits between its shots: less than 1 for faster. */
    waits: number;
  };
  /** The light on the way, from the first to the last. */
  moods: readonly Mood[];
  land: { far: Color; hills: Color; ground: Color; grass: Color };
  /** Whether the ground is water. */
  water?: boolean;
  peaks: PeakKind;
  /** Far away, and nearer. */
  skyline: { far: readonly Landmark[]; near: readonly Landmark[]; blocks?: boolean };
  props: readonly Prop[];
  weather: Weather;
  /** What flies there, and the color of its birds. */
  flies: { bird: BirdKind; color: Color; bug: BugKind; plane: PlaneKind };
  /** The color of its clouds, where they are not of rain. */
  clouds?: Color;
  banners: readonly string[];
  signs: readonly string[];
}

export const LEVELS: readonly Level[] = [
  {
    id: "localhost", name: "Localhost", says: "There is no place like 127.0.0.1", long: 2200, crowd: 0.86, moment: "formation",
    dangers: ["goose", "goose", "peak"], later: ["bug", "crossing"],
    boss: { name: "LEGACY CODE", attacks: ["aimed"], says: "Nobody knows why I work", gone: "Nobody dared to touch it", paint: [0x8c8f7a, 0x5f6152], hp: 9, waits: 0.95 },
    moods: ["morning", "noon"],
    land: { far: 0x9dc3df, hills: 0x6fb07c, ground: 0x3f7d55, grass: 0x86cf66 },
    peaks: "mountain", skyline: { far: [], near: ["windmill", "barn", "church"] },
    props: ["tree", "tree", "house", "cow", "sheep", "bush"], weather: "none", flies: { bird: "goose", color: 0x39404f, bug: "ladybug", plane: "biplane" },
    banners: ["WORKS ON MY MACHINE", "HELLO, WORLD", "HAVE YOU TRIED REBOOTING?"],
    signs: ["localhost:3000", "Beware of the cow", "Home, 127.0.0.1"],
  },
  {
    id: "san-francache", name: "San Francache", says: "Two hard things: naming, and this fog", long: 2400, crowd: 1.1, moment: "rings",
    dangers: ["goose", "peak", "bug"], later: ["flock", "crossing"],
    boss: { name: "BURN RATE", halves: true, attacks: ["fan"], says: "We are pre-revenue!", gone: "It pivoted", paint: [0xf07a3c, 0x5b3a8a], hp: 11, waits: 1.05 },
    moods: ["fog", "noon"],
    land: { far: 0x9fb6c4, hills: 0x8fa27a, ground: 0x6d7f4e, grass: 0xc2c56b },
    peaks: "mountain", skyline: { far: ["bridge"], near: ["spire", "blocks", "blocks"], blocks: true },
    props: ["house", "house", "tree", "lamp", "bush"], weather: "none", flies: { bird: "gull", color: 0xe9eef5, bug: "beetle", plane: "drone" },
    banners: ["IT'S LIKE UBER, BUT FOR LOGS", "NOW WITH AI", "WE ARE HIRING. AND FIRING"],
    signs: ["Cache me outside", "Free kombucha", "Unicorn crossing"],
  },
  {
    id: "parse", name: "Parse", says: "Unexpected token: baguette", long: 2550, crowd: 0.8, moment: "formation",
    dangers: ["goose", "flock", "bug", "peak"], later: ["plane", "storm"],
    boss: { name: "SYNTAX ERROR", attacks: ["wall", "wall", "aimed"], says: "You forgot a ;", gone: "It was a missing bracket", paint: [0x3a5fb8, 0xe04a4a], hp: 13, waits: 1.05 },
    moods: ["noon", "evening"],
    land: { far: 0xa9b6d6, hills: 0x7f9f8a, ground: 0x4a7355, grass: 0x8fc06a },
    peaks: "tower", skyline: { far: ["blocks"], near: ["eiffel", "blocks", "arc", "blocks"], blocks: true },
    props: ["tree", "lamp", "house", "bush", "tree"], weather: "leaves", flies: { bird: "swallow", color: 0x3f5a9a, bug: "moth", plane: "plane" },
    banners: ["C'EST LA VIM", "OÙ EST LE BUG?", "REGEX: NOW YOU HAVE 2 PROBLEMS"],
    signs: ["Café: Java only", "Rue de la Regex", "Vim: no exit"],
  },
  {
    id: "gitza", name: "Gitza", says: "First commit: 2560 BC", long: 2650, crowd: 0.8, moment: "bugs",
    dangers: ["goose", "peak", "peak", "bug", "storm"], later: ["bugs", "plane"],
    boss: { name: "TECH DEBT", attacks: ["bugs"], trick: "grows", says: "I grow while you wait", gone: "Added to the backlog", paint: [0xd9a441, 0x7a4b1e], hp: 15, waits: 0.9 },
    moods: ["haze", "evening"],
    land: { far: 0xe0c08a, hills: 0xd9ad68, ground: 0xc4924c, grass: 0xf0cf8a },
    peaks: "pyramid", skyline: { far: ["pyramid"], near: ["pyramid", "sphinx", "palms"] },
    props: ["palm", "cactus", "camel", "stone"], weather: "sand", clouds: 0xc9a066, flies: { bird: "vulture", color: 0x5a3d22, bug: "scarab", plane: "biplane" },
    banners: ["GIT BLAME THE PHARAOH", "IT'S A PYRAMID SCHEMA", "MUMMY, I BROKE THE BUILD"],
    signs: ["Undocumented since 2560 BC", "Do not rebase", "Here be camelCase"],
  },
  {
    id: "port-8080", name: "Port 8080", says: "Already in use", long: 2800, crowd: 0.93, moment: "lightning",
    dangers: ["goose", "goose", "turbine", "storm", "bug"], later: ["rain", "plane", "flock"],
    boss: { name: "PORT IN USE", attacks: ["rain"], says: "I was here first", gone: "kill -9 would have helped", paint: [0x2f7f9e, 0xe8e2d0], hp: 17, waits: 1.35 },
    moods: ["noon", "storm", "evening"],
    land: { far: 0x8fb2c9, hills: 0x4f7d92, ground: 0x1f6f96, grass: 0x9fe3f0 }, water: true,
    peaks: "rock", skyline: { far: ["ship"], near: ["lighthouse", "crane", "ship", "crane"] },
    props: ["boat", "buoy", "duck", "boat"], weather: "none", flies: { bird: "pelican", color: 0xf4f7fb, bug: "mosquito", plane: "seaplane" },
    banners: ["SHIP IT ON FRIDAY", "DOCKER? I HARDLY KNOW HER", "CONTAINERS ALL THE WAY DOWN"],
    signs: ["Port 443: closed", "No phishing", "Dock 8080 taken"],
  },
  {
    id: "merge-canyon", name: "Merge Canyon", says: "Both sides changed the same rock", long: 2900, crowd: 0.74, moment: "canyon",
    dangers: ["peak", "peak", "goose", "bug", "crossing"], later: ["bugs", "rain", "turbine"],
    boss: { name: "MERGE CONFLICT", halves: true, attacks: ["fan", "fan", "aimed"], says: "<<<<<<< HEAD", gone: "Someone force-pushed", paint: [0xd8504a, 0x3f9e58], hp: 19, waits: 0.76 },
    moods: ["evening", "canyon", "dusk"],
    land: { far: 0xc98a78, hills: 0xb9603f, ground: 0x9a4a2c, grass: 0xe08a52 },
    peaks: "mesa", skyline: { far: ["mesa"], near: ["mesa", "archrock", "mesa"] },
    props: ["cactus", "stone", "cactus", "bush"], weather: "sand", clouds: 0xb8806a, flies: { bird: "eagle", color: 0x2b1c1c, bug: "wasp", plane: "helicopter" },
    banners: ["ACCEPT BOTH CHANGES", "GIT PUSH --FORCE", "WHO TOUCHED MY BRANCH?"],
    signs: ["=======", "Ours ← → Theirs", "Last chance to stash"],
  },
  {
    id: "new-fork", name: "New Fork", says: "4,012 commits behind, still ahead", long: 3050, crowd: 0.88, moment: "bugs",
    dangers: ["peak", "peak", "goose", "plane", "bug"], later: ["turbine", "bugs", "flock"],
    boss: { name: "SCOPE CREEP", attacks: ["wall", "aimed"], trick: "grows", says: "Just one more tiny thing", gone: "Moved to phase two", paint: [0x5aa85e, 0x24543a], hp: 22, waits: 0.66 },
    moods: ["evening", "dusk", "night"],
    land: { far: 0x8a86b0, hills: 0x5d6488, ground: 0x3d4660, grass: 0x8790b0 },
    peaks: "tower", skyline: { far: ["blocks", "empire"], near: ["skyscraper", "liberty", "empire", "skyscraper"], blocks: true },
    props: ["lamp", "taxi", "lamp", "tree", "taxi"], weather: "none", flies: { bird: "pigeon", color: 0x9aa3b8, bug: "roach", plane: "helicopter" },
    banners: ["99% DONE", "JUST ONE MORE PROMPT", "YOUR STANDUP COULD BE AN EMAIL"],
    signs: ["Wall St. of text", "Hot dogs, hotfixes", "Times Square(n²)"],
  },
  {
    id: "landon", name: "LANdon", says: "503: London Bridge is down", long: 3200, crowd: 0.7, moment: "lightning",
    dangers: ["rain", "rain", "goose", "storm", "peak"], later: ["plane", "crossing", "bugs"],
    boss: { name: "THE OUTAGE", attacks: ["rain", "rain", "bugs"], says: "It's always DNS", gone: "Fixed by itself. Scary", paint: [0x4c5568, 0xe2574c], hp: 25, waits: 0.68 },
    moods: ["storm", "fog", "dusk"],
    land: { far: 0x8d9cab, hills: 0x6b7d86, ground: 0x46606a, grass: 0x7fa08a },
    peaks: "tower", skyline: { far: ["blocks"], near: ["bigben", "blocks", "wheel", "towerbridge"], blocks: true },
    props: ["lamp", "bus", "tree", "phonebox", "house"], weather: "drizzle", flies: { bird: "raven", color: 0x2b2f3a, bug: "moth", plane: "plane" },
    banners: ["IT'S ALWAYS DNS", "KEEP CALM AND CTRL+Z", "MIND THE GAP: AND"],
    signs: ["Mind the memory gap", "Queue here (FIFO)", "Tea: 418"],
  },
  {
    id: "tokio", name: "Tokio", says: "Everything here is async", long: 3300, crowd: 1.28, moment: "rings",
    dangers: ["goose", "peak", "bugs", "turbine", "plane"], later: ["flock", "storm", "crossing"],
    boss: { name: "DEADLOCK", attacks: ["wall", "fan", "bugs"], says: "After you. No, after you", gone: "It still waits for you", paint: [0xd23a6a, 0x2b2350], hp: 27, waits: 0.6 },
    moods: ["sakura", "dusk", "night"],
    land: { far: 0xb8a6d0, hills: 0x8f86a8, ground: 0x5c6a72, grass: 0xf0a8c4 },
    peaks: "tower", skyline: { far: ["fuji"], near: ["tokyotower", "pagoda", "skyscraper", "torii"], blocks: true },
    props: ["cherry", "cherry", "lamp", "cherry", "house"], weather: "petals", flies: { bird: "papercrane", color: 0xf7f3ee, bug: "dragonfly", plane: "drone" },
    banners: [".AWAIT .AWAIT .AWAIT", "FUTURES THAT NEVER POLL", "RAMEN: SEND + SYNC"],
    signs: ["Tokio::spawn", "Sushi, no mutex", "Please await here"],
  },
  {
    id: "null-island", name: "Null Island", says: "0° N, 0° E. Every bug ends here", long: 3450, crowd: 0.9, moment: "formation",
    dangers: ["goose", "flock", "rain", "bugs", "peak"], later: ["storm", "plane", "crossing"],
    boss: { name: "NULL POINTER", attacks: ["aimed", "aimed", "fan"], trick: "fades", says: "You can't see me", gone: "undefined is not a boss", paint: [0x7f5fd0, 0x2a1d58], hp: 29, waits: 0.54 },
    moods: ["tropic", "evening", "night"],
    land: { far: 0x7fc7d6, hills: 0x3f9f86, ground: 0x0f8fb0, grass: 0xb4fff0 }, water: true,
    peaks: "rock", skyline: { far: ["volcano"], near: ["island", "volcano", "island"] },
    props: ["duck", "boat", "palmisland", "buoy"], weather: "fireflies", flies: { bird: "parrot", color: 0xf0453c, bug: "glitch", plane: "ufo" },
    banners: ["UNDEFINED IS NOT AN ISLAND", "[OBJECT OBJECT] TOURS", "NAN NAN NAN NAN BATMAN"],
    signs: ["Welcome, undefined", "Beach: null", "NaN metres to go"],
  },
  {
    id: "frozen-backlog", name: "Frozen Backlog", says: "Tickets from before the ice age", long: 3600, crowd: 1.2, moment: "canyon",
    dangers: ["peak", "goose", "storm", "turbine", "bugs"], later: ["flock", "rain", "plane"],
    boss: { name: "ZOMBIE PROCESS", attacks: ["bugs", "aimed", "bugs", "rain"], trick: "returns", says: "kill -9 only tickles", gone: "Still in the process list", paint: [0x6fb7a0, 0x2f4a52], hp: 24, waits: 0.49 },
    moods: ["ice", "dusk", "north"],
    land: { far: 0xb4d3ea, hills: 0xa6c6de, ground: 0xc9e2f0, grass: 0xffffff },
    peaks: "ice", skyline: { far: ["iceberg", "fuji"], near: ["iceberg", "iceberg", "cabin"] },
    props: ["pine", "penguin", "snowman", "pine", "penguin"], weather: "snow", clouds: 0xa9c4dc, flies: { bird: "puffin", color: 0x2b3240, bug: "mite", plane: "sleigh" },
    banners: ["WON'T FIX", "TODO: FIX LATER", "LET'S CIRCLE BACK IN SPRING"],
    signs: ["Ticket #4, still open", "Works as designed", "Code freeze"],
  },
  {
    id: "prod-on-friday", name: "Prod on Friday", says: "17:58. What could go wrong?", long: 3750, crowd: 1.22, moment: "bugs",
    dangers: ["peak", "bugs", "storm", "turbine", "plane"], later: ["flock", "crossing", "storm", "bugs"],
    boss: { name: "THE DEADLINE", attacks: ["aimed", "fan", "rain", "wall", "bugs"], trick: "counts", says: "I was yesterday", gone: "It was moved to Monday", paint: [0x3b3f55, 0xe0b23c], hp: 37, waits: 0.4 },
    moods: ["dusk", "fire", "fire", "morning"],
    land: { far: 0x6a4458, hills: 0x4c3044, ground: 0x2c2230, grass: 0xc2543a },
    peaks: "tower", skyline: { far: ["volcano", "blocks"], near: ["rack", "rack", "burning", "rack"], blocks: true },
    props: ["rackprop", "lamp", "stone", "rackprop"], weather: "embers", clouds: 0x8a4a3c, flies: { bird: "bat", color: 0x5a3f6a, bug: "firebug", plane: "rocket" },
    banners: ["NO TESTS, NO FAILURES", "LGTM", "YOU'RE ABSOLUTELY RIGHT!", "ROLLBACK? WHAT ROLLBACK?"],
    signs: ["Prod: do not touch", "0 days since incident", "On call: you"],
  },
];

/** Planes pull these everywhere. */
export const BANNERS = [
  "TABS > SPACES", "SPACES > TABS", "SUDO MAKE ME A SANDWICH", "THERE IS NO CLOUD", "IT COMPILES, SHIP IT",
  "RTFM", "// DO NOT TOUCH", "10 KINDS OF PEOPLE", "COPIED FROM STACK OVERFLOW", "RM -RF /TMP/WORRIES",
  "MY OTHER BALLOON IS IN RUST", "ONE MORE MEETING", "DARK MODE FOR THE SUN",
] as const;

/** What it says after a fall, by what did it. */
export const FALLS: { readonly [by: string]: readonly string[] | undefined } = {
  goose: ["Killed by a goose. Exit code 137", "The goose was a feature"],
  gull: ["The gull wanted your fries, and your cache", "Mine? Mine. Mutex poisoned"],
  swallow: ["African or European? Type unknown", "Hard to swallow"],
  vulture: ["It was only here for the leftovers", "Garbage collected"],
  pelican: ["Out of memory: beak too large", "It fits everything. Even you"],
  eagle: ["Spotted from 3 km away, unlike your typo", "Eagle-eyed code review"],
  pigeon: ["RFC 1149: packet delivered", "Packet lost. It ate the header"],
  raven: ["Quoth the raven: 404", "Nevermore, said the garbage collector"],
  papercrane: ["Folded under pressure", "Paper beats balloon"],
  parrot: ["It only repeats what you say. Twice", "Stochastic parrot strike"],
  puffin: ["Too cute to dodge", "Puffin overflow"],
  bat: ["The bat had root", "Echo: ouch"],
  bug: ["It works on my balloon", "Not a bug. Well, yes, a bug"],
  wasp: ["The top ten just stung you", "It works on my balloon"],
  moth: ["The first real bug, 1947", "Not a bug. Well, yes, a moth"],
  glitch: ["▒▒ was not handled ▒▒", "It only happens in production"],
  plane: ["Collision in namespace sky", "Banner blindness"],
  drone: ["Delivery failed. We will try again", "Collision in namespace sky"],
  ufo: ["Unidentified Flying Object: undefined", "It came for the types"],
  sleigh: ["You were on the naughty list. O(n log n)", "Checked twice, hit once"],
  rocket: ["It scales. You do not", "To the moon, without you"],
  turbine: ["You are not a fan", "Stuck in a loop"],
  storm: ["Struck by a hot take", "Unhandled lightning"],
  rain: ["Too much data in the lake", "Cloud provider: unavailable"],
  bolt: ["Shocking performance", "Unhandled lightning"],
  shot: ["Rejected in review", "Changes requested"],
  ground: ["Segfault: ground at 0x0", "Grounded. Try again after standup"],
  rock: ["Stack overflow: rock on top", "Hit the ceiling of your plan"],
  front: ["The storm caught up. So did Monday", "Deadline exceeded"],
};
/** After an arrival. */
export const ARRIVALS = ["Shipped!", "Merged!", "All checks passed", "LGTM", "Deployed, and nothing burns"] as const;

/** The level of a region: without an end, they come again and again. */
export function levelAt(region: number): Level {
  return LEVELS[region % LEVELS.length]!;
}
