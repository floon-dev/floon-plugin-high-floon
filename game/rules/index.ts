import type { Moment } from "../course";
import type { Level } from "../levels";
import { beat } from "./beat";
import { burn } from "./burn";
import { climb } from "./climb";
import { dock } from "./dock";
import { farm } from "./farm";
import { flips } from "./flips";
import { fog } from "./fog";
import { forks } from "./forks";
import { gates } from "./gates";
import { ice } from "./ice";
import { power } from "./power";
import type { Rule } from "./rule";
import { tomb } from "./tomb";

const RULES: readonly Rule[] = [farm, fog, gates, tomb, dock, forks, climb, power, beat, flips, ice, burn];
const ofLevel = new Map<Level, readonly Rule[]>();

/** The rule of a level: its boss uses it too. */
export function ruleOf({ rule }: Level): Rule {
  return RULES.find((one) => one.id === rule)!;
}

/** The rule a part of the way belongs to. */
export function ruleIn(moment: Moment | undefined): Rule | undefined {
  return moment && RULES.find((one) => one.parts.includes(moment));
}

/** All that hold somewhere in a level: its own, and those of its parts. */
export function rulesOf(level: Level): readonly Rule[] {
  let rules = ofLevel.get(level);
  if (!rules) {
    const all = [ruleOf(level), ...level.parts.map(({ is }) => ruleIn(is))];
    ofLevel.set(level, (rules = [...new Set(all)].filter((one) => one !== undefined)));
  }
  return rules;
}
