import { expect, test } from "bun:test";
import { mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readJson, writeJson } from "./files";
import { isPlaying, sayOver, sayPlaying } from "./playing";
import { readStatus, toldAt, writeStatus } from "./status";

test("the game runs as long as it says so, and not after it left or was ended", () => {
  const folder = mkdtempSync(join(tmpdir(), "high-floon-"));
  expect(isPlaying(folder)).toBe(false);
  sayPlaying(folder);
  expect(isPlaying(folder)).toBe(true);
  // Ended without a word, as with floon itself.
  expect(isPlaying(folder, Date.now() + 60_000)).toBe(false);
  sayOver(folder);
  expect(isPlaying(folder)).toBe(false);
});

test("a file that is cut off is as none", () => {
  const file = join(mkdtempSync(join(tmpdir(), "high-floon-")), "game.json");
  expect(readJson(file)).toBeUndefined();
  writeJson(file, { left: 2 });
  expect(readJson(file)).toEqual({ left: 2 });
  writeFileSync(file, '{"left": 2');
  expect(readJson(file)).toBeUndefined();
});

test("what the agents do is written only when it changed", () => {
  const folder = mkdtempSync(join(tmpdir(), "high-floon-"));
  const status = { agents: [{ pane: "a", name: "Claude", project: "shop", state: "working" as const, question: undefined }], left: 0, back: 0, pauseWhenDone: false };
  writeStatus(folder, status);
  utimesSync(join(folder, "agents.json"), 5, 5);
  writeStatus(folder, status);
  expect(toldAt(folder)).toBe(5000);
  writeStatus(folder, { ...status, left: 1 });
  expect(toldAt(folder)).toBeGreaterThan(5000);
  expect(readStatus(folder)?.left).toBe(1);
});
