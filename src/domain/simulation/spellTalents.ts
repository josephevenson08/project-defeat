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
 * The warlock's came first; the mage's, shaman's, priest's and druid's followed on 2027-01-01.
 *
 * **A proc is here only where its average is exact.** Ignite's burn is a fixed share of every crit,
 * Lightning Overload a fixed chance on every landed bolt, and Nature's Grace one faster cast per
 * crit, so none of them needs a timeline. Improved Shadow Bolt and Nightfall do, and are not here.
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
  /** Chance to hit, per rank, for the spells it names only; it joins gear's hit under the same 1% floor. */
  hitChance?: number
  /** A share of each crit's damage the target burns for on top, per rank (Ignite's 0.08). */
  critBurn?: number
  /** Seconds off the spell's cooldown, per rank (Improved Mind Blast's 0.5). */
  cooldownSeconds?: number
  /** Ticks added to a DoT, per rank, each at the spell's own damage and interval (Improved Shadow Word: Pain). */
  extraTicks?: number
  /** A landed cast's chance, per rank, of a second one free, at `damage` of the first (Lightning Overload). */
  freeCopy?: { chance: number; damage: number }
  /** Seconds off the cast that follows a crit, per rank (Nature's Grace). */
  castTimeAfterCrit?: number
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
  {
    talentId: 76,
    talent: 'Arcane Focus',
    className: 'Mage',
    schools: ['Arcane'],
    effect: { hitChance: 0.02 },
    source:
      'arcane_blast.go: `BonusSpellHitRating: ArcaneFocus × 2 × SpellHitRatingPerHitChance`. Tooltip: "Reduces the chance that the opponent can resist your Arcane spells by 10%" at 5.',
  },
  {
    talentId: 81,
    talent: 'Arcane Impact',
    className: 'Mage',
    spells: ['Arcane Blast'],
    effect: { critChance: 0.02 },
    source:
      'arcane_blast.go: `BonusSpellCritRating: ArcaneImpact × 2 × SpellCritRatingPerCritChance`. Tooltip: "Increases the critical strike chance of your Arcane Explosion and Arcane Blast spells by an additional 6%" at 3.',
  },
  {
    talentId: 1826,
    talent: 'Spell Power',
    className: 'Mage',
    schools: ['Arcane', 'Fire', 'Frost'],
    effect: { critBonus: 0.25 },
    source:
      'arcane_blast.go, fireball.go and frostbolt.go: `SpellCritMultiplier(1, 0.25 × SpellPower)`. Tooltip: "Increases critical strike damage bonus of all spells by 50%" at 2.',
  },
  {
    talentId: 1649,
    talent: 'Elemental Precision',
    className: 'Mage',
    schools: ['Fire', 'Frost'],
    effect: { hitChance: 0.01 },
    source:
      'fireball.go: `BonusSpellHitRating: ElementalPrecision × 1 × SpellHitRatingPerHitChance`. Tooltip: "Reduces the mana cost and chance targets resist your Frost and Fire spells by 3%" at 3. frostbolt.go doubles it for Frostbolt as a binary spell, which the tooltip does not say, so Frostbolt gets the 3% here.',
  },
  {
    talentId: 26,
    talent: 'Improved Fireball',
    className: 'Mage',
    spells: ['Fireball'],
    effect: { castTimeSeconds: 0.1 },
    source:
      'fireball.go: `CastTime: 3500ms - 100ms × ImprovedFireball`. Tooltip: "Reduces the casting time of your Fireball spell by 0.5 sec" at 5.',
  },
  {
    talentId: 1734,
    talent: 'Empowered Fireball',
    className: 'Mage',
    spells: ['Fireball'],
    effect: { coefficient: 0.03 },
    source:
      'fireball.go: coefficient `1.0 + 0.03 × EmpoweredFireball`. Tooltip: "Your Fireball spell gains an additional 15% of your bonus spell damage effects" at 5.',
  },
  {
    talentId: 33,
    talent: 'Critical Mass',
    className: 'Mage',
    schools: ['Fire'],
    effect: { critChance: 0.02 },
    source:
      'fireball.go and scorch.go: `CriticalMass × 2 × SpellCritRatingPerCritChance`. Tooltip: "Increases the critical strike chance of your Fire spells by 6%" at 3.',
  },
  {
    talentId: 1733,
    talent: 'Pyromaniac',
    className: 'Mage',
    schools: ['Fire'],
    effect: { critChance: 0.01 },
    source:
      'fireball.go and scorch.go: `Pyromaniac × 1 × SpellCritRatingPerCritChance`. Tooltip: "Increases chance to critically hit and reduces the mana cost of all Fire spells by an additional 3%" at 3.',
  },
  {
    talentId: 35,
    talent: 'Fire Power',
    className: 'Mage',
    schools: ['Fire'],
    effect: { damageMultiplier: 0.02 },
    source:
      'fireball.go: `(1 + 0.02 × FirePower)`, on the impact and the DoT. Tooltip: "Increases the damage done by your Fire spells by 10%" at 5.',
  },
  {
    talentId: 34,
    talent: 'Ignite',
    className: 'Mage',
    schools: ['Fire'],
    effect: { critBurn: 0.08 },
    source:
      'ignite.go: `damageFromProccingSpell × Ignite × 0.08`, and what an unfinished burn still owed is added to the next, so none is lost. Tooltip: "Your critical strikes from Fire damage spells cause the target to burn for an additional 40% of your spell\'s damage over 4 sec" at 5. It carries `SpellFlagIgnoreModifiers`: a share of the finished crit, multiplied by nothing again.',
  },
  {
    talentId: 37,
    talent: 'Improved Frostbolt',
    className: 'Mage',
    spells: ['Frostbolt'],
    effect: { castTimeSeconds: 0.1 },
    source:
      'frostbolt.go: `CastTime: 3s - 100ms × ImprovedFrostbolt`. Tooltip: "Reduces the casting time of your Frostbolt spell by 0.5 sec" at 5.',
  },
  {
    talentId: 1740,
    talent: 'Empowered Frostbolt',
    className: 'Mage',
    spells: ['Frostbolt'],
    effect: { coefficient: 0.02, critChance: 0.01 },
    source:
      'frostbolt.go: coefficient `+ 0.02 × EmpoweredFrostbolt` and `BonusSpellCritRating: EmpoweredFrostbolt × 1`. Tooltip: "Your Frostbolt spell gains an additional 10% of your bonus spell damage effects and an additional 5% chance to critically strike" at 5.',
  },
  {
    talentId: 73,
    talent: 'Ice Shards',
    className: 'Mage',
    schools: ['Frost'],
    effect: { critBonus: 0.2 },
    source:
      'frostbolt.go: `SpellCritMultiplier(1, 0.25 × SpellPower + 0.2 × IceShards)`. Tooltip: "Increases the critical strike damage bonus of your Frost spells by 100%" at 5.',
  },
  {
    talentId: 61,
    talent: 'Piercing Ice',
    className: 'Mage',
    schools: ['Frost'],
    effect: { damageMultiplier: 0.02 },
    source:
      'frostbolt.go: `(1 + 0.02 × PiercingIce)`. Tooltip: "Increases the damage done by your Frost spells by 6%" at 3.',
  },
  {
    talentId: 1738,
    talent: 'Arctic Winds',
    className: 'Mage',
    schools: ['Frost'],
    effect: { damageMultiplier: 0.01 },
    source:
      'frostbolt.go: `(1 + 0.01 × ArcticWinds)`. Tooltip: "Increases all Frost damage you cause by 5%…" at 5.',
  },
  {
    talentId: 721,
    talent: 'Lightning Mastery',
    className: 'Shaman',
    spells: ['Lightning Bolt', 'Chain Lightning'],
    effect: { castTimeSeconds: 0.1 },
    source:
      'electric_spell.go: `CastTime -= 100ms × LightningMastery`. Tooltip: "Reduces the cast time of your Lightning Bolt and Chain Lightning spells by 0.5 sec" at 5.',
  },
  {
    talentId: 563,
    talent: 'Concussion',
    className: 'Shaman',
    spells: ['Lightning Bolt', 'Chain Lightning'],
    effect: { damageMultiplier: 0.01 },
    source:
      'electric_spell.go: `(1 + 0.01 × Concussion)`. Tooltip: "Increases the damage done by your Lightning Bolt, Chain Lightning and Shock spells by 5%" at 5. No estimate casts a shock.',
  },
  {
    talentId: 562,
    talent: 'Call of Thunder',
    className: 'Shaman',
    spells: ['Lightning Bolt', 'Chain Lightning'],
    effect: { critChance: 0.01 },
    source:
      'electric_spell.go: `CallOfThunder × 1 × SpellCritRatingPerCritChance`. Tooltip: "Increases the critical strike chance of your Lightning Bolt and Chain Lightning spells by an additional 5%" at 5.',
  },
  {
    talentId: 594,
    talent: 'Tidal Mastery',
    className: 'Shaman',
    spells: ['Lightning Bolt', 'Chain Lightning'],
    effect: { critChance: 0.01 },
    source:
      'electric_spell.go: `TidalMastery × 1 × SpellCritRatingPerCritChance`. Tooltip: "Increases the critical effect chance of your healing and lightning spells by 5%" at 5. The healing half is a cast the healer estimate does not split out.',
  },
  {
    talentId: 565,
    talent: 'Elemental Fury',
    className: 'Shaman',
    schools: ['Fire', 'Frost', 'Nature'],
    effect: { critBonus: 1 },
    source:
      'shaman.go: `ElementalCritMultiplier` is `SpellCritMultiplier(1, 1)` with the talent. Tooltip: "Increases the critical strike damage bonus of … your Fire, Frost, and Nature spells by 100%".',
  },
  {
    talentId: 1685,
    talent: 'Elemental Precision',
    className: 'Shaman',
    schools: ['Fire', 'Frost', 'Nature'],
    effect: { hitChance: 0.02 },
    source:
      'electric_spell.go: `BonusSpellHitRating: ElementalPrecision × 2 × SpellHitRatingPerHitChance`. Tooltip: "Increases your chance to hit with Fire, Frost and Nature spells by 6%…" at 3.',
  },
  {
    talentId: 1686,
    talent: 'Lightning Overload',
    className: 'Shaman',
    spells: ['Lightning Bolt'],
    effect: { freeCopy: { chance: 0.04, damage: 0.5 } },
    source:
      'lightning_bolt.go: a landed bolt has a `LightningOverload × 0.04` chance to cast a second, free, with its own hit and crit roll, at `DamageMultiplier *= 0.5`. Tooltip: "…a 20% chance to cast a second, similar spell on the same target at no additional cost that causes half damage and no threat" at 5.',
  },
  {
    talentId: 462,
    talent: 'Darkness',
    className: 'Priest',
    schools: ['Shadow'],
    effect: { damageMultiplier: 0.02 },
    source:
      'mind_blast.go, mind_flay.go, shadow_word_pain.go and vampiric_touch.go: `(1 + Darkness × 0.02)`. Tooltip: "Increases your Shadow spell damage by 10%" at 5.',
  },
  {
    talentId: 521,
    talent: 'Shadowform',
    className: 'Priest',
    schools: ['Shadow'],
    effect: { damageMultiplier: 0.15 },
    source:
      'The same four files: `Shadowform ? 1.15 : 1`. Tooltip: "Assume a Shadowform, increasing your Shadow damage by 15%…". A Shadow priest raids in it.',
  },
  {
    talentId: 463,
    talent: 'Shadow Focus',
    className: 'Priest',
    schools: ['Shadow'],
    effect: { hitChance: 0.02 },
    source:
      'The same four files: `BonusSpellHitRating: ShadowFocus × 2 × SpellHitRatingPerHitChance`. Tooltip: "Reduces your target\'s chance to resist your Shadow spells by 10%" at 5.',
  },
  {
    talentId: 1771,
    talent: 'Focused Power',
    className: 'Priest',
    spells: ['Mind Blast'],
    effect: { hitChance: 0.02 },
    source:
      'mind_blast.go: `FocusedPower × 2 × SpellHitRatingPerHitChance`. Tooltip: "Your Smite, Mind Blast and Mass Dispel spells have an additional 4% chance to hit" at 2.',
  },
  {
    talentId: 1778,
    talent: 'Shadow Power',
    className: 'Priest',
    spells: ['Mind Blast', 'Shadow Word: Death'],
    effect: { critChance: 0.03 },
    source:
      'mind_blast.go: `BonusSpellCritRating: ShadowPower × 3 × SpellCritRatingPerCritChance`. Tooltip: "Increases the critical strike chance of your Mind Blast and Shadow Word: Death spells by 15%" at 5.',
  },
  {
    talentId: 481,
    talent: 'Improved Mind Blast',
    className: 'Priest',
    spells: ['Mind Blast'],
    effect: { cooldownSeconds: 0.5 },
    source:
      'mind_blast.go: `Duration: 8s - 500ms × ImprovedMindBlast`. Tooltip: "Reduces the cooldown of your Mind Blast spell by 2.5 sec" at 5.',
  },
  {
    talentId: 482,
    talent: 'Improved Shadow Word: Pain',
    className: 'Priest',
    spells: ['Shadow Word: Pain'],
    effect: { extraTicks: 1 },
    source:
      'shadow_word_pain.go: `NumberOfTicks: 6 + ImprovedShadowWordPain`, three seconds each at the same damage. Tooltip: "Increases the duration of your Shadow Word: Pain spell by 6 sec" at 2.',
  },
  {
    talentId: 762,
    talent: 'Starlight Wrath',
    className: 'Druid',
    spells: ['Starfire', 'Wrath'],
    effect: { castTimeSeconds: 0.1 },
    source:
      'starfire.go and wrath.go: `CastTime: 3500ms (2s) - 100ms × StarlightWrath`. Tooltip: "Reduces the cast time of your Wrath and Starfire spells by 0.5 sec" at 5.',
  },
  {
    talentId: 1822,
    talent: 'Focused Starlight',
    className: 'Druid',
    spells: ['Starfire', 'Wrath'],
    effect: { critChance: 0.02 },
    source:
      'starfire.go and wrath.go: `FocusedStarlight × 2 × SpellCritRatingPerCritChance`. Tooltip: "Increases the critical strike chance of your Wrath and Starfire spells by 4%" at 2.',
  },
  {
    talentId: 790,
    talent: 'Moonfury',
    className: 'Druid',
    spells: ['Starfire', 'Moonfire', 'Wrath'],
    effect: { damageMultiplier: 0.02 },
    source:
      'starfire.go, moonfire.go and wrath.go: `1 + 0.02 × Moonfury`. Tooltip: "Increases the damage done by your Starfire, Moonfire and Wrath spells by 10%" at 5.',
  },
  {
    talentId: 792,
    talent: 'Vengeance',
    className: 'Druid',
    spells: ['Starfire', 'Moonfire', 'Wrath'],
    effect: { critBonus: 0.2 },
    source:
      'starfire.go, moonfire.go and wrath.go: `SpellCritMultiplier(1, 0.2 × Vengeance)`. Tooltip: "Increases the critical strike damage bonus of your Starfire, Moonfire, and Wrath spells by 100%" at 5.',
  },
  {
    talentId: 1786,
    talent: 'Wrath of Cenarius',
    className: 'Druid',
    spells: ['Starfire'],
    effect: { coefficient: 0.04 },
    source:
      'starfire.go: coefficient `+ 0.04 × WrathOfCenarius`. Tooltip: "Your Starfire spell gains an additional 20%…of your bonus damage effects" at 5.',
  },
  {
    talentId: 1786,
    talent: 'Wrath of Cenarius',
    className: 'Druid',
    spells: ['Wrath'],
    effect: { coefficient: 0.02 },
    source:
      'wrath.go: coefficient `0.571 + 0.02 × WrathOfCenarius`. Tooltip: "…and your Wrath gains an additional 10% of your bonus damage effects" at 5.',
  },
  {
    talentId: 789,
    talent: 'Nature\'s Grace',
    className: 'Druid',
    spells: ['Starfire', 'Wrath'],
    effect: { castTimeAfterCrit: 0.5 },
    source:
      'druid/talents.go: a spell crit arms an aura that takes 500ms off the next Starfire or Wrath, which spends it. Tooltip: "All spell criticals grace you with a blessing of nature, reducing the casting time of your next spell by 0.5 sec." Cast back to back, every crit buys exactly one faster cast, so the average cast is 0.5s × the chance to crit shorter.',
  },
]

/** A spell as a build casts it, and what its talents do that the ability record cannot hold. */
export type TalentedSpell = {
  /** Cast time and coefficient changed, and an impact multiplier folded into the impact. */
  ability: SignatureAbility
  damageMultiplier: number
  critChance: number
  critBonus: number
  /** Chance to hit with this spell beyond the character's own. */
  hitChance: number
  /** The share of a crit's damage that burns on afterwards: Ignite's 0.4 at 5. */
  critBurn: number
  /** A landed cast's chance of a free second one, times what that one is worth: Lightning Overload's 0.1 at 5. */
  freeCopy: number
  /** Seconds off the cast after a crit: Nature's Grace's 0.5. */
  castTimeAfterCrit: number
  /** The talents that changed it, for the breakdown. */
  talents: readonly string[]
}

function reaches(entry: SpellTalent, ability: SignatureAbility, className: TbcClass) {
  if (entry.className !== className) return false
  if (entry.spells) return entry.spells.includes(ability.name)
  return ability.spellSchool !== undefined && (entry.schools ?? []).includes(ability.spellSchool)
}

/**
 * The talents in a build that help one spell hit, and by how much at their ranks: Arcane Focus 5/5 on
 * Arcane Blast is 0.1. For a line that names them (the Gear tab's hit cap); the estimate reads the sum
 * from `talentedSpell`.
 */
export function spellHitTalents(
  ability: SignatureAbility,
  className: TbcClass,
  points: Readonly<Record<number, number>>,
): readonly { talent: string; value: number }[] {
  return spellTalents
    .filter((entry) => entry.effect.hitChance && (points[entry.talentId] ?? 0) > 0 && reaches(entry, ability, className))
    .map((entry) => ({ talent: entry.talent, value: entry.effect.hitChance! * points[entry.talentId] }))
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
  let hitChance = 0
  let critBurn = 0
  let freeCopy = 0
  let castTimeAfterCrit = 0
  let cooldown = 0
  let extraTicks = 0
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
    hitChance += (effect.hitChance ?? 0) * rank
    critBurn += (effect.critBurn ?? 0) * rank
    freeCopy += (effect.freeCopy ? effect.freeCopy.chance * effect.freeCopy.damage : 0) * rank
    castTimeAfterCrit += (effect.castTimeAfterCrit ?? 0) * rank
    cooldown += (effect.cooldownSeconds ?? 0) * rank
    extraTicks += (effect.extraTicks ?? 0) * rank
    if (!talents.includes(entry.talent)) talents.push(entry.talent)
  }
  const shared = { damageMultiplier, critChance, critBonus, hitChance, critBurn, freeCopy, castTimeAfterCrit, talents }
  if (!talents.length) return { ability, ...shared }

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
  // More ticks of the same size: the whole spell's figures grow with them, the per-tick ones do not.
  let periodic = ability.periodic
  if (periodic && extraTicks > 0) {
    periodic = {
      ...periodic,
      ticks: periodic.ticks + extraTicks,
      durationSeconds: periodic.durationSeconds + extraTicks * periodic.tickIntervalSeconds,
      totalBaseAmount: periodic.totalBaseAmount + extraTicks * periodic.perTickBaseAmount,
    }
    scaling.spellPowerCoefficient += extraTicks * (scaling.spellPowerCoefficientPerTick ?? 0)
  }

  return {
    ability: {
      ...ability,
      castTimeSeconds: Math.max(0, ability.castTimeSeconds - castSeconds) * (1 - castFraction),
      baseAmount: ability.baseAmount && {
        min: ability.baseAmount.min * impact,
        max: ability.baseAmount.max * impact,
      },
      periodic,
      ...(ability.cooldownSeconds === undefined ? {} : { cooldownSeconds: Math.max(0, ability.cooldownSeconds - cooldown) }),
      scaling,
    },
    ...shared,
  }
}

/** The spell crit multiplier with a crit-bonus talent: 1.5 plain, 2.0 with Ruin. */
export function spellCritMultiplierWith(base: number, critBonus: number): number {
  return 1 + (base - 1) * (1 + critBonus)
}

/**
 * What a crit is worth as a multiple of a hit, all told: the multiplier, and the burn a talent leaves
 * behind it. Ignite's 40% is of the crit's whole damage, so a 1.5 crit is worth 1.5 × 1.4 = 2.1.
 */
export function spellCritWorth(base: number, spell: Pick<TalentedSpell, 'critBonus' | 'critBurn'> | undefined): number {
  return spellCritMultiplierWith(base, spell?.critBonus ?? 0) * (1 + (spell?.critBurn ?? 0))
}
