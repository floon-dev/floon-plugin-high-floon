// How hard it is, all in one place. The levels are made for `MEDIUM`; another
// one only has other numbers here, and is given to a flight as it starts.

export interface Difficulty {
  /** How much is in the way: 1, or more for closer together. */
  crowd: number;
  /** How long a boss waits between its shots, and how much it takes. */
  waits: number;
  boss: number;
  /** How fast what follows comes nearer. */
  chase: number;
  /** Hearts at the start. */
  lives: number;
}

export const MEDIUM: Difficulty = { crowd: 1, waits: 1, boss: 1, chase: 1, lives: 3 };
