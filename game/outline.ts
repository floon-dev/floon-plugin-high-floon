// The dark line around a figure, so that it stands out from what is behind.

/** An area in pixels, with its edges. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** What a pixel is: nothing of the figure, its line, or the figure. */
export const NONE = 0;
export const LINE = 1;
export const INSIDE = 2;

/** Smaller figures keep their shape, whatever their line looks like. */
const SMALL = 16;

/**
 * Finds the line around a figure, one pixel wide, and says in `form` what each
 * pixel is. `own` has the figure's colors, -1 where it has none. A cell has two
 * colors, so none may hold the figure, its line and what is behind: there the
 * edge moves, mostly by one pixel, until the cell is without one of them.
 */
export function outline(own: Int32Array, form: Uint8Array, width: number, height: number, figure: Box, { left, top, right, bottom }: Box): void {
  const has = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && own[y * width + x]! >= 0;
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    form[y * width + x] = has(x, y) ? 2 : has(x, y + 1) || has(x + 1, y) || has(x, y - 1) || has(x - 1, y) ? 1 : 0;
  }
  // A small figure would lose its shape.
  if (figure.bottom - figure.top < SMALL || figure.right - figure.left < SMALL) return;
  // Which cells get filled (1), and which keep the line alone (2).
  const across = (right - left + 1) >> 1;
  const cells = new Uint8Array(across * ((bottom - top + 1) >> 2));
  const cellOf = (x: number, y: number) => x < left || y < top || x > right || y > bottom ? 0 : cells[((y - top) >> 2) * across + ((x - left) >> 1)]!;
  /** Whether the line stays at a pixel when its cell keeps nothing else. */
  const stays = (x: number, y: number) => {
    const r = y & ~3, c = x & ~1;
    return (y === r + 3 && has(x, y + 1) && cellOf(x, y + 1) === 0) || (y === r && has(x, y - 1) && cellOf(x, y - 1) === 0)
      || (x === c + 1 && has(x + 1, y) && cellOf(x + 1, y) === 0) || (x === c && has(x - 1, y) && cellOf(x - 1, y) === 0);
  };
  for (let y = top; y < bottom; y += 4) for (let x = left; x < right; x += 2) {
    let none = 0, lines = 0, inside = 0, kept = 0;
    for (let n = 0; n < 8; n++) {
      const px = x + (n & 1), py = y + (n >> 1), kind = form[py * width + px]!;
      if (kind === 0) none++; else if (kind === 1) lines++; else inside++;
      if (stays(px, py)) kept++;
    }
    if (none === 0 || inside === 0) continue;
    const lost = kept === 0 ? 99 : lines + inside - kept;
    // One pixel more in a corner of the line shows less than an edge that moved.
    if (Math.min(none, inside) * 1.5 < Math.min(none, lost)) continue;
    cells[((y - top) >> 2) * across + ((x - left) >> 1)] = none <= lost ? 1 : 2;
  }
  for (let y = top; y < bottom; y += 4) for (let x = left; x < right; x += 2) {
    const cell = cellOf(x, y);
    if (cell === 0) continue;
    for (let n = 0; n < 8; n++) {
      const px = x + (n & 1), py = y + (n >> 1);
      form[py * width + px] = cell === 1 ? 2 : stays(px, py) ? 1 : 0;
    }
  }
  // Moved edges leave no bumps: a short piece that stands out goes again.
  const isIn = (x: number, y: number) => x >= left && y >= top && x <= right && y <= bottom && form[y * width + x] !== 0;
  const wasIn = (x: number, y: number) => has(x, y) || has(x, y + 1) || has(x + 1, y) || has(x, y - 1) || has(x - 1, y);
  for (const out of [-1, 1]) {
    for (let y = out < 0 ? top : bottom; y >= top && y <= bottom; y -= out) for (let x = left; x <= right; x++) {
      if (!isIn(x, y)) continue;
      let end = x, isBump = true;
      for (; isIn(end, y); end++) if (isIn(end, y + out) || (wasIn(end, y) && cellOf(end, y) !== 1)) isBump = false;
      if (isBump && end - x <= 5) form.fill(0, y * width + x, y * width + end);
      x = end;
    }
  }
  // The edge moved: what is now beside nothing is the line.
  const empty = (x: number, y: number) => x < 0 || y < 0 || x >= width || y >= height ? false : x < left || y < top || x > right || y > bottom || form[y * width + x] === 0;
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    if (form[y * width + x] === 2 && (empty(x, y - 1) || empty(x, y + 1) || empty(x - 1, y) || empty(x + 1, y))) form[y * width + x] = 1;
  }
}
