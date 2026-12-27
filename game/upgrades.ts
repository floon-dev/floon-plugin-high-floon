// What a beaten boss leaves behind: one of three, to keep.

import { oneOf, type Random } from "./random";

export type UpgradeId = "magnet" | "shield" | "bags" | "burner" | "flares" | "heart" | "cups";

export interface Upgrade {
  id: UpgradeId;
  title: string;
  says: string;
  /** How often it can be taken. */
  most: number;
}

export const UPGRADES: readonly Upgrade[] = [
  { id: "magnet", title: "Star magnet", says: "Stars fly to you", most: 2 },
  { id: "shield", title: "Shield", says: "Takes a hit, then reloads", most: 1 },
  { id: "bags", title: "More sandbags", says: "Three more to throw", most: 2 },
  { id: "burner", title: "Strong burner", says: "Rise and sink faster", most: 2 },
  { id: "flares", title: "More flares", says: "One more with each shot", most: 2 },
  { id: "heart", title: "Extra life", says: "One heart more", most: 1 },
  { id: "cups", title: "Bigger pot", says: "One more espresso", most: 2 },
];

/** Three to choose from, without what cannot be taken again. */
export function offer(random: Random, has: (id: UpgradeId) => number): Upgrade[] {
  const left = UPGRADES.filter((one) => has(one.id) < one.most);
  const offered: Upgrade[] = [];
  while (offered.length < 3 && left.length > 0) {
    const one = oneOf(random, left);
    left.splice(left.indexOf(one), 1);
    offered.push(one);
  }
  return offered;
}
