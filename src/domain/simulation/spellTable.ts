/**
 * Base spell miss chance (0 spell hit rating) by attacker-to-target level difference. The +2 level
 * anchor is less firmly sourced than the others (flagged); the +3 anchor is the one that matters
 * for standard raid-boss encounters (level 70 caster vs. level 73 boss).
 */
const BASE_SPELL_MISS_BY_LEVEL_DIFF: Record<number, number> = {
  0: 0.04,
  1: 0.06,
  2: 0.11,
  3: 0.17,
  5: 0.39,
}

export function computeBaseSpellMissChance(levelDiff: number) {
  if (levelDiff in BASE_SPELL_MISS_BY_LEVEL_DIFF) return BASE_SPELL_MISS_BY_LEVEL_DIFF[levelDiff]
  if (levelDiff <= 0) return BASE_SPELL_MISS_BY_LEVEL_DIFF[0]
  if (levelDiff >= 5) return BASE_SPELL_MISS_BY_LEVEL_DIFF[5]
  if (levelDiff < 3) return BASE_SPELL_MISS_BY_LEVEL_DIFF[2]
  return BASE_SPELL_MISS_BY_LEVEL_DIFF[3] + (BASE_SPELL_MISS_BY_LEVEL_DIFF[5] - BASE_SPELL_MISS_BY_LEVEL_DIFF[3]) * ((levelDiff - 3) / 2)
}

/** Spell hit has a hard 1% miss floor (99% max hit) regardless of hit rating. */
export function computeSpellHitChance(levelDiff: number, spellHitChanceFromRating: number) {
  const baseMiss = computeBaseSpellMissChance(levelDiff)
  const miss = Math.max(0.01, baseMiss - spellHitChanceFromRating)
  return 1 - miss
}

/**
 * **What a boss's level takes off a spell that lands** (2027-01-01): partial resists, which until then
 * nothing here charged. wowsims (`sim/core/spell_resistances.go` and `constants.go` @3301fca, from
 * royalgiraffe's resist guide) gives an enemy 28 / 3 resistance to every school for each level above
 * the attacker, 28 on a level 73 boss. Against a cap of 5 × 70 that is a coefficient of 0.08, and its
 * table turns that into a 13.2% chance to lose a quarter of the damage, 4.3% half and 0.7% three
 * quarters: 6% off on average. Spell penetration does not touch it. The boss's own resistances are
 * not in the encounter data, so they are not here.
 *
 * A **binary** spell, one that slows as well (Frostbolt, Mind Flay), is never partly resisted, and the
 * level-based resistance does not reach it at all.
 */
const LEVEL_RESISTANCE_PER_LEVEL = 28 / 3
const RESISTANCE_CAP = 5 * 70
/** wowsims' three curves at a resistance coefficient of 1/3, rising from 0: the only stretch a boss reaches. */
const PARTIAL_RESIST_AT_A_THIRD = [
  { lost: 0.25, chance: 0.55 },
  { lost: 0.5, chance: 0.18 },
  { lost: 0.75, chance: 0.03 },
] as const

/** The share of a landed spell's damage left after partial resists: 0.94 against a boss three levels up. */
export function partialResistFactor(levelDiff: number, binary = false): number {
  if (binary || levelDiff <= 0) return 1
  const coefficient = Math.min(1 / 3, (LEVEL_RESISTANCE_PER_LEVEL * levelDiff) / RESISTANCE_CAP)
  return 1 - PARTIAL_RESIST_AT_A_THIRD.reduce((sum, step) => sum + step.lost * step.chance * coefficient * 3, 0)
}

/**
 * No evidence found of level-based spell crit suppression in TBC (unlike melee); spell crit and
 * spell hit appear to be independent, unsuppressed rolls. Flagged as absence-of-evidence, not proof.
 */
export function computeSpellCritChance(rawSpellCritChance: number) {
  return Math.max(0, rawSpellCritChance)
}
