// Numbers and texts, as they are shown.

/** `12480` as `12,480`. */
export function grouped(number: number): string {
  return String(Math.floor(number)).replace(/\B(?=(\d{3})+$)/g, ",");
}

/** The last lines of `text`, as an agent shows what it asks about right above. */
export function lastOf(text: string, wide: number, most: number): string[] {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean).slice(-most);
  return lines.map((line) => (line.length > wide ? `${line.slice(0, wide - 1)}…` : line));
}

/** The words of `text` in lines, and `most` of them. */
export function wrap(text: string, wide: number, most: number): string[] {
  const lines: string[] = [""];
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const last = lines.at(-1)!;
    if (last === "") lines[lines.length - 1] = word.slice(0, wide);
    else if (last.length + word.length + 1 <= wide) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word.slice(0, wide));
  }
  if (lines.length <= most) return lines;
  return [...lines.slice(0, most - 1), `${lines[most - 1]!.slice(0, wide - 1)}…`];
}
