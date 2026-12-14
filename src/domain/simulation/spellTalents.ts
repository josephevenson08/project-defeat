import type { SignatureAbility, SpellSchool } from '../abilities/abilityTypes'
import type { TbcClass } from '../character/characterTypes'

/**
 * **Talents that change particular spells** (2026-12-14): a cast time, a coefficient, one spell's
 * damage, crit chance or crit damage. The talent ingest reads only upstream's `talents.go`, and these
 * live in the spell files instead, so they are written out here by hand, as the cooldowns are in
 * `classCooldowns.ts`, each from the pinned wowsims spell file (3301fca) and the Wowhead TBC tooltip
 * stored in the talent JSON. Where the two disagree the tooltip wins, and the entry says so.
 *
 * Every effect is per rank. Within a talent ranks add; between talents the multipliers multiply,
 * which is how wowsims writes them (`DamageMultiplier: 1 * (1 + …) * (1 + …)`).
 *
 * The warlock batch is first, because its spell files were read and every warlock spec casts what
 * it changes. Procs (Improved Shadow Bolt, Nightfall) are not here: they need a timeline.
 */
export type SpellTalentEffect = {
  /** Seconds off the cast, per rank (Bane's 0.1). */
  castTimeSeconds?: number
  /** A fraction off the cast, per rank (Emberstorm's 0.02 on Incinerate). */
  castTimeFraction?: number
  /** Added to the spell-power coefficient, per rank: the impact's for a direct spell, the whole DoT's for a periodic one. */
  coefficient?: number
  /** The whole spell's damage, per rank. */
  damageMultiplier?: number
  /** The impact only, per rank, for a spell with an impact and a DoT (Improved Immolate). */
  impactMultiplier?: number
  /** Crit chance, per rank. */
  critChance?: number
  /** The crit damage *bonus* multiplied by one plus this, per rank: Ruin's 1 takes a 50% bonus to 100%. */
  critBonus?: number
}

export type SpellTalent = {
  talentId: number
  talent: string
  className: TbcClass
  /** The spells it changes, by name; absent, every spell of `schools`. */
  spells?: readonly string[]
  schools?: readonly SpellSchool[]
  effect: SpellTalentEffect
  /** Where the figure was read. */
  source: string
}

/** The Destruction spells any warlock estimate casts; Devastation and Ruin reach exactly these. */
const DESTRUCTION_SPELLS = ['Shadow Bolt', 'Immolate', 'Incinerate'] as const

export const spellTalents: readonly SpellTalent[] = [
  {
    talentId: 943,
    talent: 'Bane',
    className: 'Warlock',
    spells: ['Shadow Bolt', 'Immolate'],
    effect: { castTimeSeconds: 0.1 },
    source:
      'shadowbolt.go and immolate.go: `CastTime: 3000ms (2000ms) - 100ms × Bane`. Tooltip: "Reduces the casting time of your Shadow Bolt and Immolate spells by 0.5 sec" at 5. Its Soul Fire half is a spell no estimate casts.',
  },
  {
    talentId: 1677,
    talent: 'Shadow and Flame',
    className: 'Warlock',
    spells: ['Shadow Bolt', 'Incinerate'],
    effect: { coefficient: 0.04 },
    source:
      'shadowbolt.go and incinerate.go: coefficient `+ 0.04 × ShadowAndFlame`. Tooltip: "Your Shadow Bolt and Incinerate spells gain an additional 20% of your bonus spell damage effects" at 5. wowsims also adds it to Immolate\'s impact, which the tooltip does not name, so Immolate does not get it here.',
  },
  {
    talentId: 981,
    talent: 'Devastation',
    className: 'Warlock',
    spells: DESTRUCTION_SPELLS,
    effect: { critChance: 0.01 },
    source:
      'shadowbolt.go, immolate.go and incinerate.go: `BonusSpellCritRating: Devastation × 1 × SpellCritRatingPerCritChance`. Tooltip: "Increases the critical strike chance of your Destruction spells by 5%" at 5.',
  },
  {
    talentId: 967,
    talent: 'Ruin',
    className: 'Warlock',
    spells: DESTRUCTION_SPELLS,
    effect: { critBonus: 1 },
    source:
      'shadowbolt.go and incinerate.go: `SpellCritMultiplier(1, Ruin ? 1 : 0)`, which `calculateCritMultiplier` makes 1 + 0.5 × 2 = 2.0. Tooltip: "Increases the critical strike damage bonus of your Destruction spells by 100%." immolate.go writes `Ruin ? 0 : 1`, the flag the wrong way round, so Immolate follows the tooltip here, not upstream.',
  },
  {
    talentId: 961,
    talent: 'Improved Immolate',
    className: 'Warlock',
    spells: ['Immolate'],
    effect: { impactMultiplier: 0.05 },
    source:
      'immolate.go: the impact\'s `DamageMultiplier: (1 + 0.05 × ImprovedImmolate)`, the DoT\'s 1. Tooltip: "Increases the initial damage of your Immolate spell by 25%" at 5.',
  },
  {
    talentId: 966,
    talent: 'Emberstorm',
    className: 'Warlock',
    schools: ['Fire'],
    effect: { damageMultiplier: 0.02 },
    source:
      'Tooltip: "Increases the damage done by your Fire spells by 10%" at 5. immolate.go applies it to the impact only (the DoT\'s multiplier is 1); the tooltip says Fire spells, so the DoT gets it here too.',
  },
  {
    talentId: 966,
    talent: 'Emberstorm',
    className: 'Warlock',
    spells: ['Incinerate'],
    effect: { castTimeFraction: 0.02 },
    source:
      'incinerate.go: `CastTime: 2500ms × (1 - 0.02 × Emberstorm)`. Tooltip: "…and reduces the cast time of your Incinerate spell by 10%" at 5.',
  },
  {
    talentId: 1042,
    talent: 'Shadow Mastery',
    className: 'Warlock',
    schools: ['Shadow'],
    effect: { damageMultiplier: 0.02 },
    source:
      'shadowbolt.go, corruption.go, unstable_affliction.go, siphon_life.go and curses.go: `DamageMultiplier: (1 + 0.02 × ShadowMastery)`. Tooltip: "Increases the damage dealt or life drained by your Shadow spells by 10%" at 5.',
  },
  {
    talentId: 1669,
    talent: 'Contagion',
    className: 'Warlock',
    spells: ['Curse of Agony', 'Corruption', 'Seed of Corruption'],
    effect: { damageMultiplier: 0.01 },
    source:
      'corruption.go and curses.go: `(1 + 0.01 × Contagion)`. Tooltip: "Increases the damage of Curse of Agony, Corruption and Seed of Corruption by 5%" at 5. wowsims also gives it to Siphon Life, which the tooltip does not name, so Siphon Life does not get it here.',
  },
  {
    talentId: 1764,
    talent: 'Empowered Corruption',
    className: 'Warlock',
    spells: ['Corruption'],
    effect: { coefficient: 0.12 },
    source:
      'corruption.go: per tick `0.156 + 0.12 × EmpoweredCorruption / 6`, so 0.12 per rank over the six ticks. Tooltip: "Your Corruption spell gains an additional 36% of your bonus spell damage effects" at 3.',
  },
]

/** A spell as a build casts it, and what its talents do that the ability record cannot hold. */
export type TalentedSpell = {
  /** Cast time and coefficient changed, and an impact multiplier folded into the impact. */
  ability: SignatureAbility
  damageMultiplier: number
  critChance: number
  critBonus: number
  /** The talents that changed it, for the breakdown. */
  talents: readonly string[]
}

function reaches(entry: SpellTalent, ability: SignatureAbility, className: TbcClass) {
  if (entry.className !== className) return false
  if (entry.spells) return entry.spells.includes(ability.name)
  return ability.spellSchool !== undefined && (entry.schools ?? []).includes(ability.spellSchool)
}

/**
 * The part of a spell's coefficient its impact carries. Immolate records 0.85 for the whole spell
 * and 0.13 a tick, so its impact is 0.85 - 5 × 0.13 = 0.2; a direct spell's is all of it, a DoT's none.
 */
export function impactCoefficient(ability: SignatureAbility): number {
  const total = ability.scaling.spellPowerCoefficient ?? 0
  if (!ability.baseAmount) return 0
  if (!ability.periodic) return total
  const perTick = ability.scaling.spellPowerCoefficientPerTick
  return perTick === undefined ? 0 : Math.max(0, total - perTick * ability.periodic.ticks)
}

/** A spell with its talents applied: the build's ranks, per rank. */
export function talentedSpell(
  ability: SignatureAbility,
  className: TbcClass,
  points: Readonly<Record<number, number>>,
): TalentedSpell {
  let castSeconds = 0
  let castFraction = 0
  let coefficient = 0
  let impact = 1
  let damageMultiplier = 1
  let critChance = 0
  let critBonus = 0
  const talents: string[] = []

  for (const entry of spellTalents) {
    const rank = points[entry.talentId] ?? 0
    if (rank <= 0 || !reaches(entry, ability, className)) continue
    const { effect } = entry
    castSeconds += (effect.castTimeSeconds ?? 0) * rank
    castFraction += (effect.castTimeFraction ?? 0) * rank
    coefficient += (effect.coefficient ?? 0) * rank
    impact *= 1 + (effect.impactMultiplier ?? 0) * rank
    damageMultiplier *= 1 + (effect.damageMultiplier ?? 0) * rank
    critChance += (effect.critChance ?? 0) * rank
    critBonus += (effect.critBonus ?? 0) * rank
    if (!talents.includes(entry.talent)) talents.push(entry.talent)
  }
  if (!talents.length) return { ability, damageMultiplier: 1, critChance: 0, critBonus: 0, talents }

  const scaling = { ...ability.scaling }
  const impactShare = impactCoefficient(ability)
  // An impact multiplier scales the impact's base and its share of the coefficient, and nothing else.
  scaling.spellPowerCoefficient = (scaling.spellPowerCoefficient ?? 0) + impactShare * (impact - 1)
  /*
   * A coefficient talent lands on the impact of a direct spell and on the whole of a DoT. A DoT's
   * per-tick figure moves with it, so the two records of one spell keep agreeing.
   */
  scaling.spellPowerCoefficient += coefficient
  if (ability.periodic && !ability.baseAmount && scaling.spellPowerCoefficientPerTick !== undefined && ability.periodic.ticks > 0) {
    scaling.spellPowerCoefficientPerTick += coefficient / ability.periodic.ticks
  }

  return {
    ability: {
      ...ability,
      castTimeSeconds: Math.max(0, ability.castTimeSeconds - castSeconds) * (1 - castFraction),
      baseAmount: ability.baseAmount && {
        min: ability.baseAmount.min * impact,
        max: ability.baseAmount.max * impact,
      },
      scaling,
    },
    damageMultiplier,
    critChance,
    critBonus,
    talents,
  }
}

/** The spell crit multiplier with a crit-bonus talent: 1.5 plain, 2.0 with Ruin. */
export function spellCritMultiplierWith(base: number, critBonus: number): number {
  return 1 + (base - 1) * (1 + critBonus)
}
