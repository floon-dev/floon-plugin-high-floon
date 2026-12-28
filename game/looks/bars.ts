// What the bars of the rules have in common.

import type { Hazard } from "../course";
import type { View } from "../view";

export type Bar = Hazard & { kind: "bar" };
export type DrawBar = (view: View, bar: Bar, x: number, y: number) => void;

/** Its sides in pixels. */
export function sidesOf({ across, scale }: View, { half, tall }: Bar, x: number, y: number): { left: number; right: number; top: number; bottom: number } {
  const [wide, high] = [Math.round(half * across), Math.round((tall / 2) * scale)];
  return { left: x - wide, right: x + wide, top: y - high, bottom: y + high };
}
