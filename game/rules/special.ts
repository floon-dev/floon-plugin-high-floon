// What the rules of the levels keep during a flight.

export interface Special {
  /** Parse: the brackets that are open, the last one last. */
  open: string[];
  /** San Francache: how thick the fog is, from 0 to 1, and the holes in it. */
  fog: number;
  holes: { x: number; y: number; left: number }[];
  /** LANdon: how dark it is, from 0 to 1, and seconds for which a boss cut the power. */
  dark: number;
  out: number;
  /** Tokio: seconds until the next beat, how many there were, and for how long the time stands still. */
  beat: number;
  beats: number;
  still: number;
  /** Prod: how high the fire is, and seconds for which a boss makes it rise. */
  fire: number;
  surge: number;
}

export function nothingSpecial(): Special {
  return { open: [], fog: 0, holes: [], dark: 0, out: 0, beat: 0.4, beats: 0, still: 0, fire: -4, surge: 0 };
}
