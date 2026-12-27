// Numbers and texts, as they are shown.

/** `12480` as `12,480`. */
export function grouped(number: number): string {
  return String(Math.floor(number)).replace(/\B(?=(\d{3})+$)/g, ",");
}

const WIDE = new Map<string, number>();

/** How many cells a sign takes: a picture or a Chinese one two, a mark on another none. */
export function cellsOf(sign: string): number {
  if (sign < "\u0300") return 1;
  let cells = WIDE.get(sign);
  if (cells === undefined) WIDE.set(sign, (cells = Bun.stringWidth(sign)));
  return cells;
}

export function cellsIn(text: string): number {
  let cells = 0;
  for (const sign of text) cells += cellsOf(sign);
  return cells;
}

/** `text` in `most` cells, with a sign for what is left out. */
export function cut(text: string, most: number): string {
  if (cellsIn(text) <= most) return text;
  let kept = "";
  let cells = 1;
  for (const sign of text) {
    cells += cellsOf(sign);
    if (cells > most) break;
    kept += sign;
  }
  return `${kept}…`;
}

/** The last lines of `text`, as an agent shows what it asks about right above. */
export function lastOf(text: string, wide: number, most: number): string[] {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean).slice(-most);
  return lines.map((line) => cut(line, wide));
}

/** The words of `text` in lines, and `most` of them. */
export function wrap(text: string, wide: number, most: number): string[] {
  const lines: string[] = [""];
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const last = lines.at(-1)!;
    if (last === "") lines[lines.length - 1] = cut(word, wide);
    else if (cellsIn(last) + cellsIn(word) + 1 <= wide) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(cut(word, wide));
  }
  if (lines.length <= most) return lines;
  const end = lines[most - 1]!;
  return [...lines.slice(0, most - 1), cellsIn(end) < wide ? `${end}…` : cut(`${end} `, wide)];
}
