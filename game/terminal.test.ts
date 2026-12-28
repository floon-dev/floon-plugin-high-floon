import { expect, test } from "bun:test";

import { Canvas } from "./canvas";
import { LARGER, OCTANTS } from "./cells";
import { Game } from "./game";
import { nothingYet } from "./record";
import { pictureFor } from "./terminal";

test("the small squares are for terminals that are known to draw them", () => {
  expect(pictureFor({ VTE_VERSION: "8400" })).toBe("fine");
  expect(pictureFor({ KITTY_WINDOW_ID: "1" })).toBe("fine");
  expect(pictureFor({ VTE_VERSION: "6800" })).toBe("coarse");
  expect(pictureFor({ TERM_PROGRAM: "floon" })).toBe("coarse");
});

test("the coarse picture has only signs that every terminal has", () => {
  const signs = new Set(LARGER.map((mask) => OCTANTS[mask]!));
  expect([...signs].sort().join("")).toBe(" \u2580\u2584\u2588\u258c\u2590\u2596\u2597\u2598\u2599\u259a\u259b\u259c\u259d\u259e\u259f");
  const canvas = new Canvas(80, 24, 1, true);
  const game = new Game({ ...nothingYet(), taught: 3 }, () => {}, () => 4);
  game.key("up");
  for (let n = 0; n < 60; n++) game.tick(1 / 60);
  game.draw(canvas);
  expect(new TextDecoder().decode(canvas.draw())).not.toMatch(/[\u{1cc00}-\u{1cfff}\u{1fb00}-\u{1fbff}]/u);
});

test("the picture is chosen on the title, and stays so", () => {
  let kept = 0;
  const game = new Game(nothingYet(), () => kept++);
  game.suits = "fine";
  expect(game.picture).toBe("fine");
  game.key("picture");
  expect([game.picture, game.progress.picture, kept]).toEqual(["coarse", "coarse", 1]);
  game.key("up");
  game.key("picture");
  expect(game.picture).toBe("coarse");
});
