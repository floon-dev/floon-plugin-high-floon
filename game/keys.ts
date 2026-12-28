// What the terminal sends for keys and the mouse, as the game's keys.

export type Key = "up" | "down" | "left" | "right" | "boost" | "take" | "hold" | "release" | "pause" | "picture" | "back" | "quit" | "leave" | "away" | "here" | "1" | "2" | "3";

const KEYS: Record<string, Key> = {
  w: "up", a: "left", s: "down", d: "right", e: "boost",
  "\r": "take", 1: "1", 2: "2", 3: "3", " ": "pause", "\x1b": "back", q: "quit", g: "picture", "\x03": "leave",
  "\x1b[I": "here", "\x1b[O": "away",
};
/** The left mouse button went down, on this cell. */
export interface Press {
  x: number;
  row: number;
}

/** The other buttons of the mouse are keys. */
const BUTTONS: { [button: number]: Key } = { 1: "boost", 2: "right" };

/**
 * How much taller than wide half a cell is, where the terminal said the size
 * of a cell, as it was asked.
 */
export function shapeIn(read: string): number | undefined {
  const said = /\x1b\[6;(\d+);(\d+)t/.exec(read);
  const [high, wide] = [Number(said?.[1]), Number(said?.[2])];
  return high > 0 && wide > 0 ? Math.min(1.6, Math.max(0.7, high / 2 / wide)) : undefined;
}

/**
 * What was read ends in the middle of a sequence: this much of it belongs to
 * what comes next. Escape alone is the key.
 */
export function unfinishedIn(read: string): number {
  return /\x1b(?:\[[<\d;?]*|O)$/.exec(read)?.[0].length ?? 0;
}

/** The keys and clicks in what was read; what is unknown is left out. */
export function keysIn(read: string): (Key | Press)[] {
  const keys: (Key | Press)[] = [];
  // Sequences first, else single signs.
  for (const [sign, button, x, y, end] of read.matchAll(/\x1b\[<(\d+);(\d+);(\d+)([Mm])|\x1b\[[\d;?]*[A-Za-z~]|\x1bO[A-Z]|[\s\S]/g)) {
    if (button !== undefined) {
      // Not moves, nor the wheel.
      const pressed = BUTTONS[Number(button)];
      if (Number(button) === 0) keys.push(end === "M" ? { x: Number(x) - 1, row: Number(y) - 1 } : "release");
      else if (pressed && end === "M") keys.push(pressed);
      continue;
    }
    const key = KEYS[sign] ?? KEYS[sign.toLowerCase()];
    if (key) keys.push(key);
  }
  return keys;
}
