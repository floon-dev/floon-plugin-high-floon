// The levels: where each leads, what it looks like, what is in the way and
// who waits at its end. Only data: a new level is one more entry.

import type { Hat } from "./looks/hats";
import type { BirdKind, BugKind, PlaneKind } from "./creatures";
import type { Kind, Moment, PeakKind } from "./course";
import type { Mood } from "./light";
import type { Landmark } from "./landmarks";
import type { Prop } from "./props";
import type { Color } from "./canvas";

/** How a boss fires; `own` is by the rule of its level. */
export type Attack = "aimed" | "fan" | "wall" | "rain" | "bugs" | "own";
/** What only one boss does. */
export type Trick = "grows" | "fades" | "returns" | "counts";
/** A rule that only one level has: see `rules/`. */
export type RuleId = "tomb" | "flips" | "ice" | "farm" | "fog" | "gates" | "dock" | "forks" | "climb" | "power" | "beat" | "burn";
export type Weather = "none" | "drizzle" | "snow" | "petals" | "sand" | "embers" | "fireflies" | "leaves";

export interface Level {
  /** Its name in the file with what was reached: it never changes. */
  id: string;
  name: string;
  /** Below the name. */
  says: string;
  /** What is new there, for the overview. */
  brings: string;
  /** How long it is, in metres; then comes the boss. */
  long: number;
  /** Its own rule, and what waits where: from 0 at the start to 1 at the boss. */
  rule: RuleId;
  parts: readonly { is: Moment; from: number; to: number }[];
  /** What follows the balloon; without it, a storm. */
  chaser?: "sand" | "avalanche" | "tide" | "fire";
  /** What is in the way; what is named twice comes more often, but never twice in a row. */
  dangers: readonly Kind[];
  /** In its second half too. */
  later: readonly Kind[];
  /** How close one danger follows the other: 1, or more for closer. */
  crowd: number;
  boss: {
    name: string;
    hat: Hat;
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
  /** Where one flies over water: what is behind it. */
  water?: "quay" | "beach";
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
    id: "localhost", name: "Localhost", says: "There is no place like 127.0.0.1",
    brings: "Low through open barns. Hay is soft, so bounce on it",
    long: 2200, crowd: 1.08,
    rule: "farm", parts: [{ is: "farm", from: 0.12, to: 0.44 }, { is: "farm", from: 0.58, to: 0.94 }],
    dangers: ["goose", "goose", "peak"], later: ["bug"],
    boss: { name: "LEGACY CODE", hat: "straw", attacks: ["aimed", "own", "aimed"], says: "Nobody knows why I work", gone: "Nobody dared to touch it", paint: [0x8c8f7a, 0x5f6152], hp: 12, waits: 0.9 },
    moods: ["morning", "noon"],
    land: { far: 0x9dc3df, hills: 0x6fb07c, ground: 0x3f7d55, grass: 0x86cf66 },
    peaks: "mountain", skyline: { far: [], near: ["windmill", "barn", "church"] },
    props: ["tree", "tree", "house", "cow", "sheep", "bush"], weather: "none", flies: { bird: "goose", color: 0x39404f, bug: "ladybug", plane: "biplane" },
    banners: ["WORKS ON MY MACHINE", "HELLO, WORLD", "HAVE YOU TRIED REBOOTING?"],
    signs: ["localhost:3000", "Beware of the cow", "Home, 127.0.0.1"],
  },
  {
    id: "san-francache", name: "San Francache", says: "Two hard things: naming, and this fog",
    brings: "Thick fog. Lamps show what is in it, and a flare burns a hole",
    long: 2400, crowd: 0.88,
    rule: "fog", parts: [{ is: "fog", from: 0.14, to: 0.46 }, { is: "fog", from: 0.6, to: 0.94 }],
    dangers: ["goose", "bug"], later: ["flock"],
    boss: { name: "BURN RATE", hat: "flames", halves: true, attacks: ["own", "fan", "aimed"], says: "We are pre-revenue!", gone: "It pivoted", paint: [0xf07a3c, 0x5b3a8a], hp: 13, waits: 0.61 },
    moods: ["fog", "noon"],
    land: { far: 0x9fb6c4, hills: 0x8fa27a, ground: 0x6d7f4e, grass: 0xc2c56b },
    peaks: "mountain", skyline: { far: ["bridge"], near: ["spire", "blocks", "blocks"], blocks: true },
    props: ["house", "house", "tree", "lamp", "bush"], weather: "none", flies: { bird: "gull", color: 0xe9eef5, bug: "beetle", plane: "drone" },
    banners: ["IT'S LIKE UBER, BUT FOR LOGS", "NOW WITH AI", "WE ARE HIRING. AND FIRING"],
    signs: ["Cache me outside", "Free kombucha", "Unicorn crossing"],
  },
  {
    id: "parse", name: "Parse", says: "Unexpected token: baguette",
    brings: "Gates of brackets: close each with its own kind",
    long: 2550, crowd: 0.88,
    rule: "gates", parts: [{ is: "gates", from: 0.1, to: 0.45 }, { is: "gates", from: 0.55, to: 0.94 }],
    dangers: ["flock", "bug", "peak"], later: ["plane"],
    boss: { name: "SYNTAX ERROR", hat: "beret", attacks: ["own", "aimed", "aimed"], says: "You forgot a ;", gone: "It was a missing bracket", paint: [0x3a5fb8, 0xe04a4a], hp: 16, waits: 1.35 },
    moods: ["noon", "evening"],
    land: { far: 0xa9b6d6, hills: 0x7f9f8a, ground: 0x4a7355, grass: 0x8fc06a },
    peaks: "tower", skyline: { far: ["blocks"], near: ["eiffel", "blocks", "arc", "blocks"], blocks: true },
    props: ["tree", "lamp", "house", "bush", "tree"], weather: "leaves", flies: { bird: "swallow", color: 0x3f5a9a, bug: "moth", plane: "plane" },
    banners: ["C'EST LA VIM", "OÙ EST LE BUG?", "REGEX: NOW YOU HAVE 2 PROBLEMS"],
    signs: ["Café: Java only", "Rue de la Regex", "Vim: no exit"],
  },
  {
    id: "gitza", name: "Gitza", says: "First commit: 2560 BC",
    brings: "Dark inside the pyramid: your burner is the light. Blow up the walls",
    long: 2650, crowd: 0.86,
    rule: "tomb", parts: [{ is: "tomb", from: 0.08, to: 0.44 }, { is: "tomb", from: 0.56, to: 0.93 }], chaser: "sand",
    dangers: ["goose", "peak"], later: [],
    boss: { name: "TECH DEBT", hat: "pharaoh", attacks: ["bugs", "own", "aimed"], trick: "grows", says: "I grow while you wait", gone: "Added to the backlog", paint: [0xd9a441, 0x7a4b1e], hp: 17, waits: 0.74 },
    moods: ["haze", "evening"],
    land: { far: 0xe0c08a, hills: 0xd9ad68, ground: 0xc4924c, grass: 0xf0cf8a },
    peaks: "pyramid", skyline: { far: ["pyramid"], near: ["pyramid", "sphinx", "palms"] },
    props: ["palm", "cactus", "camel", "stone"], weather: "sand", clouds: 0xc9a066, flies: { bird: "vulture", color: 0x5a3d22, bug: "scarab", plane: "biplane" },
    banners: ["GIT BLAME THE PHARAOH", "IT'S A PYRAMID SCHEMA", "MUMMY, I BROKE THE BUILD"],
    signs: ["Undocumented since 2560 BC", "Do not rebase", "Here be camelCase"],
  },
  {
    id: "port-8080", name: "Port 8080", says: "Already in use",
    brings: "Containers swing on cranes, and big waves roll in below",
    long: 2800, crowd: 0.82,
    rule: "dock", parts: [{ is: "dock", from: 0.1, to: 0.44 }, { is: "dock", from: 0.56, to: 0.94 }], chaser: "tide",
    dangers: ["goose", "turbine", "storm"], later: ["plane"],
    boss: { name: "PORT IN USE", hat: "captain", attacks: ["own", "rain", "aimed"], says: "I was here first", gone: "kill -9 would have helped", paint: [0x2f7f9e, 0xe8e2d0], hp: 21, waits: 0.81 },
    moods: ["noon", "storm", "evening"],
    land: { far: 0x8fb2c9, hills: 0x4f7d92, ground: 0x1f6f96, grass: 0x9fe3f0 }, water: "quay",
    peaks: "rock", skyline: { far: ["ship"], near: ["lighthouse", "crane", "ship", "crane"] },
    props: ["boat", "buoy", "duck", "boat"], weather: "none", flies: { bird: "pelican", color: 0xf4f7fb, bug: "mosquito", plane: "seaplane" },
    banners: ["SHIP IT ON FRIDAY", "DOCKER? I HARDLY KNOW HER", "CONTAINERS ALL THE WAY DOWN"],
    signs: ["Port 443: closed", "No phishing", "Dock 8080 taken"],
  },
  {
    id: "merge-canyon", name: "Merge Canyon", says: "Both sides changed the same rock",
    brings: "The way forks: \"ours\" is narrow and fast, \"theirs\" has bugs",
    long: 2900, crowd: 0.7,
    rule: "forks", parts: [{ is: "canyon", from: 0.1, to: 0.22 }, { is: "fork", from: 0.36, to: 0.62 }, { is: "fork", from: 0.72, to: 0.95 }],
    dangers: ["peak", "goose", "bug"], later: ["crossing"],
    boss: { name: "MERGE CONFLICT", hat: "cowboy", halves: true, attacks: ["own", "fan", "aimed"], says: "<<<<<<< HEAD", gone: "Someone force-pushed", paint: [0xd8504a, 0x3f9e58], hp: 23, waits: 1.32 },
    moods: ["evening", "canyon", "dusk"],
    land: { far: 0xc98a78, hills: 0xb9603f, ground: 0x9a4a2c, grass: 0xe08a52 },
    peaks: "mesa", skyline: { far: ["mesa"], near: ["mesa", "archrock", "mesa"] },
    props: ["cactus", "stone", "cactus", "bush"], weather: "sand", clouds: 0xb8806a, flies: { bird: "eagle", color: 0x2b1c1c, bug: "wasp", plane: "helicopter" },
    banners: ["ACCEPT BOTH CHANGES", "GIT PUSH --FORCE", "WHO TOUCHED MY BRANCH?"],
    signs: ["=======", "Ours ← → Theirs", "Last chance to stash"],
  },
  {
    id: "new-fork", name: "New Fork", says: "4,012 commits behind, still ahead",
    brings: "Warm air lifts you between skyscrapers. A gorilla throws barrels",
    long: 3050, crowd: 0.74,
    rule: "climb", parts: [{ is: "climb", from: 0.08, to: 0.46 }, { is: "climb", from: 0.56, to: 0.95 }],
    dangers: ["plane", "goose", "peak"], later: ["flock"],
    boss: { name: "SCOPE CREEP", hat: "crown", attacks: ["own", "aimed", "own", "wall"], trick: "grows", says: "Just one more tiny thing", gone: "Moved to phase two", paint: [0x5aa85e, 0x24543a], hp: 30, waits: 0.8 },
    moods: ["evening", "dusk", "night"],
    land: { far: 0x8a86b0, hills: 0x5d6488, ground: 0x3d4660, grass: 0x8790b0 },
    peaks: "tower", skyline: { far: ["blocks", "empire"], near: ["skyscraper", "liberty", "empire", "skyscraper"], blocks: true },
    props: ["lamp", "taxi", "lamp", "tree", "taxi"], weather: "none", flies: { bird: "pigeon", color: 0x9aa3b8, bug: "roach", plane: "helicopter" },
    banners: ["99% DONE", "JUST ONE MORE PROMPT", "YOUR STANDUP COULD BE AN EMAIL"],
    signs: ["Wall St. of text", "Hot dogs, hotfixes", "Times Square(n²)"],
  },
  {
    id: "landon", name: "LANdon", says: "503: London Bridge is down",
    brings: "Power cut: remember what the lightning shows. Tower Bridge moves",
    long: 3200, crowd: 1.22,
    rule: "power", parts: [{ is: "blackout", from: 0.1, to: 0.45 }, { is: "blackout", from: 0.56, to: 0.95 }],
    dangers: ["rain", "goose", "bug"], later: ["crossing"],
    boss: { name: "THE OUTAGE", hat: "bowler", attacks: ["own", "aimed", "rain", "aimed"], says: "It's always DNS", gone: "Fixed by itself. Scary", paint: [0x4c5568, 0xe2574c], hp: 32, waits: 0.62 },
    moods: ["storm", "fog", "dusk"],
    land: { far: 0x8d9cab, hills: 0x6b7d86, ground: 0x46606a, grass: 0x7fa08a },
    peaks: "tower", skyline: { far: ["blocks"], near: ["bigben", "blocks", "wheel", "towerbridge"], blocks: true },
    props: ["lamp", "bus", "tree", "phonebox", "house"], weather: "drizzle", flies: { bird: "raven", color: 0x2b2f3a, bug: "moth", plane: "plane" },
    banners: ["IT'S ALWAYS DNS", "KEEP CALM AND CTRL+Z", "MIND THE GAP: AND"],
    signs: ["Mind the memory gap", "Queue here (FIFO)", "Tea: 418"],
  },
  {
    id: "tokio", name: "Tokio", says: "Everything here is async",
    brings: "Bullet trains on a beat: leave the rails that light up. An .await stops time",
    long: 3300, crowd: 1.45,
    rule: "beat", parts: [{ is: "trains", from: 0.08, to: 0.46 }, { is: "trains", from: 0.56, to: 0.95 }],
    dangers: ["peak", "bugs", "plane"], later: ["flock"],
    boss: { name: "DEADLOCK", hat: "lock", attacks: ["own", "fan", "aimed"], says: "After you. No, after you", gone: "It still waits for you", paint: [0xd23a6a, 0x2b2350], hp: 34, waits: 0.8 },
    moods: ["sakura", "dusk", "night"],
    land: { far: 0xb8a6d0, hills: 0x8f86a8, ground: 0x5c6a72, grass: 0xf0a8c4 },
    peaks: "tower", skyline: { far: ["fuji"], near: ["tokyotower", "pagoda", "skyscraper", "torii"], blocks: true },
    props: ["cherry", "cherry", "lamp", "cherry", "house"], weather: "petals", flies: { bird: "papercrane", color: 0xf7f3ee, bug: "dragonfly", plane: "drone" },
    banners: [".AWAIT .AWAIT .AWAIT", "FUTURES THAT NEVER POLL", "RAMEN: SEND + SYNC"],
    signs: ["Tokio::spawn", "Sushi, no mutex", "Please await here"],
  },
  {
    id: "null-island", name: "Null Island", says: "0° N, 0° E. Every bug ends here",
    brings: "Gravity turns around. Portals lead past what is missing",
    long: 3450, crowd: 1.9,
    rule: "flips", parts: [{ is: "flip", from: 0.17, to: 0.3 }, { is: "flip", from: 0.46, to: 0.62 }, { is: "flip", from: 0.8, to: 0.97 }],
    dangers: ["goose", "bug", "peak", "crossing"], later: ["plane"],
    boss: { name: "NULL POINTER", hat: "pirate", attacks: ["aimed", "own", "aimed", "fan"], trick: "fades", says: "You can't see me", gone: "undefined is not a boss", paint: [0x7f5fd0, 0x2a1d58], hp: 35, waits: 0.5 },
    moods: ["tropic", "evening", "night"],
    land: { far: 0x7fc7d6, hills: 0x3f9f86, ground: 0x0f8fb0, grass: 0xb4fff0 }, water: "beach",
    peaks: "rock", skyline: { far: ["volcano"], near: ["island", "volcano", "island"] },
    props: ["duck", "boat", "palmisland", "buoy"], weather: "fireflies", flies: { bird: "parrot", color: 0xf0453c, bug: "glitch", plane: "ufo" },
    banners: ["UNDEFINED IS NOT AN ISLAND", "[OBJECT OBJECT] TOURS", "NAN NAN NAN NAN BATMAN"],
    signs: ["Welcome, undefined", "Beach: null", "NaN metres to go"],
  },
  {
    id: "frozen-backlog", name: "Frozen Backlog", says: "Tickets from before the ice age",
    brings: "Ice makes you heavy, warm air melts it. An avalanche follows you",
    long: 3600, crowd: 1.02,
    rule: "ice", parts: [{ is: "cave", from: 0.3, to: 0.48 }, { is: "cave", from: 0.76, to: 0.95 }], chaser: "avalanche",
    dangers: ["peak", "goose", "rain"], later: ["bugs", "plane"],
    boss: { name: "ZOMBIE PROCESS", hat: "bobble", attacks: ["aimed", "own", "fan", "bugs"], trick: "returns", says: "kill -9 only tickles", gone: "Still in the process list", paint: [0x6fb7a0, 0x2f4a52], hp: 25, waits: 0.33 },
    moods: ["ice", "dusk", "north"],
    land: { far: 0xb4d3ea, hills: 0xa6c6de, ground: 0xc9e2f0, grass: 0xffffff },
    peaks: "ice", skyline: { far: ["iceberg", "fuji"], near: ["iceberg", "iceberg", "cabin"] },
    props: ["pine", "penguin", "snowman", "pine", "penguin"], weather: "snow", clouds: 0xa9c4dc, flies: { bird: "puffin", color: 0x2b3240, bug: "mite", plane: "sleigh" },
    banners: ["WON'T FIX", "TODO: FIX LATER", "LET'S CIRCLE BACK IN SPRING"],
    signs: ["Ticket #4, still open", "Works as designed", "Code freeze"],
  },
  {
    id: "prod-on-friday", name: "Prod on Friday", says: "17:58. What could go wrong?",
    brings: "The fire below rises, and earlier levels break in",
    long: 3750, crowd: 1.61,
    rule: "burn", parts: [{ is: "burn", from: 0.04, to: 0.22 }, { is: "gates", from: 0.27, to: 0.41 }, { is: "trains", from: 0.46, to: 0.59 }, { is: "blackout", from: 0.64, to: 0.77 }, { is: "burn", from: 0.81, to: 0.97 }], chaser: "fire",
    dangers: ["bugs", "plane"], later: ["storm"],
    boss: { name: "THE DEADLINE", hat: "alarm", attacks: ["aimed", "own", "fan", "rain", "bugs"], trick: "counts", says: "I was yesterday", gone: "It was moved to Monday", paint: [0x3b3f55, 0xe0b23c], hp: 40, waits: 0.38 },
    moods: ["dusk", "fire", "fire", "morning"],
    land: { far: 0x6a4458, hills: 0x4c3044, ground: 0x2c2230, grass: 0xc2543a },
    peaks: "tower", skyline: { far: ["volcano", "blocks"], near: ["rack", "rack", "burning", "rack"], blocks: true },
    props: ["rackprop", "lamp", "stone", "rackprop"], weather: "embers", clouds: 0x8a4a3c, flies: { bird: "bat", color: 0x5a3f6a, bug: "firebug", plane: "rocket" },
    banners: ["NO TESTS, NO FAILURES", "LGTM", "YOU'RE ABSOLUTELY RIGHT!", "ROLLBACK? WHAT ROLLBACK?"],
    signs: ["Prod: do not touch", "0 days since incident", "On call: you"],
  },
];

/** What follows the balloon: how it is called, and how it looks near its edge and deep in it. */
export const CHASERS = {
  storm: { alarm: "STORM!", has: "The storm has you!", edge: 0x4a4168, deep: 0x171226, flashes: true, tints: 0x1a1530 },
  sand: { alarm: "SANDSTORM!", has: "The sandstorm has you!", edge: 0xd9a55c, deep: 0x6e4720, flashes: false, tints: 0x5a3c1c },
  tide: { alarm: "THE TIDE COMES IN!", has: "The tide has you!", edge: 0xd8f6ff, deep: 0x12506e, flashes: false, tints: 0x16506c },
  fire: { alarm: "FIRE!", has: "The fire has you!", edge: 0xffb03c, deep: 0x6a1410, flashes: false, tints: 0x5a1810 },
  avalanche: { alarm: "AVALANCHE! Fly high.", has: "The avalanche has you!", edge: 0xf6fbff, deep: 0x7fa6c4, flashes: false, tints: 0x6f8ca8 },
} as const;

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
  shot: ["Rejected in review", "Changes requested"],
  ground: ["Segfault: ground at 0x0", "Grounded. Try again after standup"],
  rock: ["Stack overflow: rock on top", "Hit the ceiling of your plan"],
  block: ["Git stone age", "Pushed onto the stack. By the stack"],
  wall: ["Blocked by a wall. As designed", "Firewall: no rule for balloons"],
  void: ["Texture not found. Neither were you", "Cannot read properties of null"],
  barn: ["Merged into the barn", "Knock, knock. Race condition. Who is there?"],
  bale: ["Hay! That one was not in the stack", "Rolled over by a rollback"],
  pylon: ["Golden Gate: access denied", "There was a bridge in the middleware"],
  cablecar: ["Hit by public transport protocol", "Cable car: connection closed"],
  gate: ["Expected }, got balloon", "Unbalanced brackets. And balloon"],
  load: ["Container exited with code 1", "Heavy load on port 8080"],
  roller: ["Rolling update. Rolled over you", "The data lake had waves"],
  divider: ["Rebased onto a rock", "CONFLICT (balloon): Merge failed"],
  gorilla: ["Do not feed the maintainer", "You held the banana. It held the jungle"],
  barrel: ["Barrel import considered harmful", "Roll-out hit you"],
  girder: ["Hit the framework", "They were on their lunch break"],
  bridge: ["503: bridge unavailable", "London Bridge is up. You are down"],
  walkway: ["Mind the gap: too small", "503: bridge unavailable"],
  chimney: ["Smoke test failed", "Chimney sweep: found a balloon"],
  umbrella: ["Practically perfect. It hit you", "Covered by an umbrella term"],
  train: ["The train was on time. You were not", "Race condition: train won"],
  rack: ["Server down. On you", "Horizontal scaling hurts"],
  fire: ["This is fine", "Burned by a hotfix"],
  tide: ["The tide of tickets came in", "Swept away by the stream API"],
  icicle: ["Frozen dependency", "Cold start"],
  sand: ["Buried under legacy sand", "Swallowed by a desert of tickets"],
  avalanche: ["The backlog came down at once", "Snowed under. As usual"],
  front: ["The storm caught up. So did Monday", "Deadline exceeded"],
};
/** What helps against what ended a flight. */
export const TIPS: { readonly [by: string]: string | undefined } = {
  bird: "Birds: D shoots them, or fly above or below", bug: "Bugs take a flare or two: D", plane: "Planes: D shoots them, or go around early",
  peak: "Look ahead: rise early, it takes a moment", turbine: "A sandbag takes a turbine down: A, from above", storm: "Dark clouds: go below or above them", rain: "Dark clouds: go above the rain",
  shot: "Its shots come where you are: keep moving", ground: "Tap W a little sooner: sinking gets faster", rock: "In a narrow way, tap W briefly and often",
  front: "Stay in the wind, or drink an espresso: E", wall: "Walls: D or A blow them up", void: "Nothing there holds: only a portal leads past",
  block: "Stones shake before they fall", icicle: "Icicles break off right before you are there", snowman: "Snowmen take a flare: D",
  gate: "Fly to the bracket that closes yours: see at the left", load: "Containers swing: go around, or fire three flares: D", roller: "Big waves: rise before they are there",
  barn: "Aim for the open door early", bale: "Bales hop: go above them, or fire a flare: D", pylon: "Lamps mark the bridge in the fog", cablecar: "Lamps move: a cable car comes",
  divider: "Choose above or below before the fork", gorilla: "The gorilla: go high over its tower, or fire: D", barrel: "Barrels fall: go above them", girder: "Girders: go above or below early",
  bridge: "The bridge moves, then stands: go for the gap then", walkway: "The bridge moves, then stands: go for the gap then", chimney: "Lightning shows the chimneys: remember them", umbrella: "Umbrellas hang high: pass below them, or fire: D",
  train: "Rails light up before a train: leave them", rack: "Racks hang from above: stay lower", fire: "The fire rises and falls: stay high",
};
/** After an arrival. */
export const ARRIVALS = ["Shipped!", "Merged!", "All checks passed", "LGTM", "Deployed, and nothing burns"] as const;

/** The level of a region: without an end, they come again and again. */
export function levelAt(region: number): Level {
  return LEVELS[region % LEVELS.length]!;
}

/** How many times all of them were flown through before it. */
export function roundOf(region: number): number {
  return Math.floor(region / LEVELS.length);
}
