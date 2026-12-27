// Large letters of pixels, for the name and the countdown.

import type { Canvas, Color } from "./canvas";

const LETTERS: Record<string, readonly string[]> = {
  A: [".###.", "##.##", "##.##", "#####", "##.##", "##.##", "##.##"],
  B: ["####.", "##.##", "##.##", "####.", "##.##", "##.##", "####."],
  E: ["#####", "##...", "##...", "####.", "##...", "##...", "#####"],
  G: [".####", "##...", "##...", "##.##", "##.##", "##.##", ".####"],
  I: ["##", "##", "##", "##", "##", "##", "##"],
  L: ["##...", "##...", "##...", "##...", "##...", "##...", "#####"],
  N: ["##..##", "###.##", "######", "##.###", "##..##", "##..##", "##..##"],
  O: [".####.", "##..##", "##..##", "##..##", "##..##", "##..##", ".####."],
  // Room for a balloon.
  "@": ["........", "........", "........", "........", "........", "........", "........"],
  "1": [".##.", "###.", ".##.", ".##.", ".##.", ".##.", "####"],
  "2": ["####.", "...##", "...##", ".###.", "##...", "##...", "#####"],
  "3": ["####.", "...##", "...##", ".###.", "...##", "...##", "####."],
};

export function widthOf(text: string): number {
  return [...text].reduce((sum, letter) => sum + (LETTERS[letter]?.[0]!.length ?? 4) + 1, -1);
}

/** Writes at a pixel; says where each letter begins. */
export function write(canvas: Canvas, x: number, y: number, text: string, color: (row: number) => Color, shadow?: Color, size = 1): number[] {
  const begins: number[] = [];
  let at = Math.round(x);
  const top = Math.round(y);
  for (const letter of text) {
    begins.push(at);
    const rows = LETTERS[letter] ?? [];
    for (const [part, ink] of [[1, shadow], [0, undefined]] as const) {
      if (part === 1 && ink === undefined) continue;
      rows.forEach((row, down) => {
        [...row].forEach((dot, across) => {
          if (dot !== "#") return;
          for (let n = 0; n < size * size; n++) {
            const [dx, dy] = [across * size + (n % size) + part, down * size + Math.floor(n / size) + part];
            canvas.set(at + dx, top + dy, ink ?? color(down), part ? 0.45 : 1);
          }
        });
      });
    }
    at += ((rows[0]?.length ?? 4) + 1) * size;
  }
  return begins;
}
