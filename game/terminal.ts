// Which squares the terminal can show. It cannot be asked: one that does not
// know a sign shows a box for it.

/** Eight small squares in a cell, or four that every terminal has. */
export type Picture = "fine" | "coarse";

type Said = { readonly [name: string]: string | undefined };

/** Since this one it draws them by itself, whatever the font has. */
const VTE = 8000;

/** What suits the terminal, as far as its variables tell. The user can choose the other one. */
export function pictureFor(said: Said): Picture {
  const draws = Number(said.VTE_VERSION) >= VTE || said.KITTY_WINDOW_ID || said.GHOSTTY_RESOURCES_DIR;
  return draws ? "fine" : "coarse";
}
