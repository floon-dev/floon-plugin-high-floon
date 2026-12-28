// How what belongs to the rules of the levels looks. It changes nothing.

import type { Hazard } from "../course";
import type { Flight } from "../flight";
import type { Color } from "../canvas";
import type { RuleId } from "../levels";
import { rulesOf } from "../rules";
import { sprite, type View } from "../view";
import type { Bar, DrawBar } from "./bars";
import { clockAt } from "../rules/burn";
import { drawAwait, drawRails, drawTrain } from "./beat";
import { drawBlaze, drawRack } from "./burn";
import { drawDrafts, drawGirder, drawGorilla } from "./climb";
import { drawLoad, drawRoller } from "./dock";
import { drawBale, drawBarn, drawHay } from "./farm";
import { drawVoid } from "./flips";
import { drawCablecar, drawFog, drawPylon } from "./fog";
import { drawDivider } from "./forks";
import { drawGate } from "./gates";
import { drawIcicle, SNOWMAN } from "./ice";
import { drawBlackout, drawBridge, drawChimney, drawUmbrella, drawWalkway } from "./power";
import { drawBlock, drawWall } from "./tomb";

/** What one rule draws, if it has more than what is in the way. */
export interface Look {
  /** Before what is in the way, and over it. */
  behind?(view: View): void;
  over?(view: View): void;
  /** Beside the lives: how something stands. */
  gauge?(flight: Flight): Gauge | undefined;
}
export interface Gauge {
  name: string;
  /** Words, or how full a bar is. */
  says: string | number;
  color: Color;
  warns?: boolean;
}

const LOOKS: { readonly [id in RuleId]?: Look } = {
  farm: { behind: drawHay },
  fog: { over: drawFog },
  gates: {
    gauge: ({ special: { open } }) => (open.length > 0 ? { name: "Close", says: open.toReversed().join(" "), color: 0xffd24a } : undefined),
  },
  climb: { behind: drawDrafts },
  power: { over: drawBlackout },
  beat: { behind: drawRails },
  burn: {
    over: drawBlaze,
    gauge: ({ part, boss }) => ({ name: "Friday", says: clockAt(part, boss?.age), color: 0xffb03c, warns: part > 0.8 }),
  },
  ice: {
    gauge: ({ ice }) => ({ name: "Ice", says: ice, color: 0x9fdcff, warns: ice > 0.6 }),
  },
};
const BARS: { readonly [is in Bar["is"]]: DrawBar } = {
  barn: drawBarn, bale: drawBale, pylon: drawPylon, cablecar: drawCablecar, gate: drawGate,
  load: drawLoad, roller: drawRoller, divider: drawDivider, gorilla: drawGorilla, girder: drawGirder,
  bridge: drawBridge, walkway: drawWalkway, chimney: drawChimney, umbrella: drawUmbrella,
  train: drawTrain, await: drawAwait, rack: drawRack,
};

export function looksOf(flight: Flight): Look[] {
  return rulesOf(flight.place).map(({ id }) => LOOKS[id]).filter((one) => one !== undefined);
}

/** A hazard of one of the rules; the others are in `things.ts`. */
export function drawOwn(view: View, one: Hazard & { kind: "block" | "wall" | "void" | "icicle" | "snowman" | "bar" }, x: number, y: number): void {
  if (one.thrown) return;
  switch (one.kind) {
    case "bar": return BARS[one.is](view, one, x, y);
    case "block": return drawBlock(view, one, x, y);
    case "wall": return drawWall(view, one, x);
    case "void": return drawVoid(view, x);
    case "icicle": return drawIcicle(view, one, x, y);
    case "snowman": return sprite(view.canvas, x - 3, view.y(view.flight.course.ground(one.x)) - SNOWMAN.length + 1, SNOWMAN, { k: 0x23262f, w: 0xffffff, o: 0xff8a2e, r: 0xd8433f, b: 0x7a4b2a });
  }
}
