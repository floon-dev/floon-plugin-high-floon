// Small pictures of the lands, for the overview. Each is painted twice as
// large, and made smaller: so more of the land is on it. Its colors are not
// blended, as a cell shows only two: the picture would be a blur.

import { Canvas, type Color } from "../canvas";
import { apart } from "../cells";
import { Flight } from "../flight";
import { ENDLESS } from "../record";
import { Scene } from "../scene";

const LARGER = 2;
/** How much more of the sky is painted than shown: what is on the ground matters. */
const HIGHER = 1.4;
/** Always the same place in each land. */
const PLACE = 7;

export class Postcards {
  private all: (Uint32Array | undefined)[] = [];
  private wide = 0;
  high = 0;
  private shape = 1;

  /** The pictures have this size now, in pixels; paints one of those still missing, or `only` this one. */
  prepare(wide: number, high: number, shape: number, only?: number): void {
    if (this.wide !== wide || this.high !== high || this.shape !== shape) {
      this.all = [];
      [this.wide, this.high, this.shape] = [wide, high, shape];
    }
    if (only !== undefined) return void (this.all[only] ??= this.paint(only));
    // One with each picture that is shown: all at once would be felt.
    for (let level = 0; level < ENDLESS; level++) if (!this.all[level]) return void (this.all[level] = this.paint(level));
  }

  /** The color at a place of one, if it is painted already. */
  at(level: number, x: number, y: number): Color | undefined {
    return this.all[level]?.[y * this.wide + x];
  }

  private paint(level: number): Uint32Array {
    const { wide, high } = this;
    const large = new Canvas(Math.ceil((wide * LARGER) / 2), Math.ceil((high * LARGER * HIGHER) / 4), this.shape);
    const top = large.height - high * LARGER;
    new Scene().draw(large, new Flight(PLACE, { level }), undefined, [], false, 0);
    const small = new Uint32Array(wide * high);
    for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) small[y * wide + x] = mostOf(large, x * LARGER, top + y * LARGER);
    return small;
  }
}

/** The one of the colors there that is nearest to the others. */
function mostOf(canvas: Canvas, left: number, top: number): Color {
  let best = 0, least = Infinity;
  for (let one = 0; one < LARGER * LARGER; one++) {
    const color = canvas.get(left + (one % LARGER), top + Math.floor(one / LARGER));
    let far = 0;
    for (let y = top; y < top + LARGER; y++) for (let x = left; x < left + LARGER; x++) far += apart(color, canvas.get(x, y));
    if (far < least) [best, least] = [color, far];
  }
  return best;
}
