import { getRotationAbilities, getSignatureAbility } from '../../domain/abilities'
import type { SignatureAbility } from '../../domain/abilities'
import { getTargetDebuffById } from '../../domain/buffs/sampleTargetDebuffs'
import { getBuffById } from '../../domain/buffs/sampleBuffs'
import {
  buildDefenderAvoidanceBaseline,
  buildIncomingAttackTable,
  buildRangedAttackTable,
  buildSpecialAttackTable,
  buildWhiteAttackTable,
  computeAttackerBaseCritChance,
  computeGlanceDamageRange,
  computeSkillDiff,
} from '../../domain/simulation/attackTable'
import {
  CAT_FORM_WEAPON,
  ENERGY_PER_SECOND,
  averageSwingDamage,
  computeUsageRate,
  estimateSpecialAttack,
  usesCatFormWeapon,
} from '../../domain/simulation/specialAttacks'
import type { WeaponDamageProfile } from '../../domain/simulation/specialAttacks'
import { WINDFURY_BONUS_ATTACK_POWER, estimateWindfury } from '../../domain/simulation/weaponImbues'
import { estimatePaladinHolyDamage } from '../../domain/simulation/paladinSeals'
import {
  HUNTER_PET_DEFAULT_FAMILY,
  HUNTER_PET_FRENZY_HASTE,
  HUNTER_PET_KILL_COMMAND,
  estimateHunterPet,
  estimateHunterPetKillCommand,
  hunterPetAttackPower,
  hunterPetUnmodelled,
  hunterPetCritChance,
} from '../../domain/simulation/hunterPet'
import {
  combatPotencyEnergyPerSecond,
  estimateSliceAndDice,
} from '../../domain/simulation/sliceAndDice'
import { estimateRoguePoisons } from '../../domain/simulation/roguePoisons'
import {
  averagedCooldownEffect,
  oneChargeCooldownsFor,
  oneChargeGain,
  type CooldownEffect,
  type OneChargeCooldown,
} from '../../domain/simulation/classCooldowns'
import { estimateFeralBleeds } from '../../domain/simulation/feralBleeds'
import {
  WARLOCK_PET_UNMODELLED,
  estimateWarlockPet,
  felguardCritChance,
  sacrificesDemon,
} from '../../domain/simulation/warlockPet'
import { bloodrageRagePerSecond, rageDumpUsesPerSecond, rageFromDamageTaken, rageFromOneSwing, ragePerSecondFromWeapon } from '../../domain/simulation/rageModel'
import { computeManaBudget } from '../../domain/simulation/manaModel'
import {
  AVOIDANCE_PER_DEFENSE_SKILL_POINT,
  CRUSHING_BLOW_CHANCE,
  CRUSHING_BLOW_DAMAGE_MULTIPLIER,
  CRUSHING_BLOW_LEVEL_GAP,
  DEFENSE_RATING_PER_SKILL_POINT,
  EXPERTISE_RATING_PER_SKILL_POINT,
  HEALTH_PER_STAMINA,
  MELEE_CRIT_DAMAGE_MULTIPLIER,
  RATING_PER_PERCENT,
  SPELL_CRIT_DAMAGE_MULTIPLIER,
  ratingToFraction,
} from '../../domain/simulation/combatConstants'
import { attackPowerToWhiteDps, computeArmorMitigation, directSpellCoefficient, weaponDiceToWhiteDps } from '../../domain/simulation/damageFormulas'
import { defaultSimulationTarget } from '../../domain/simulation/sampleEncounters'
import type { SpellSchool } from '../../domain/abilities/abilityTypes'
import type { SimulationTarget } from '../../domain/simulation/encounterTypes'
import { computeSpellCritChance, computeSpellHitChance, partialResistFactor } from '../../domain/simulation/spellTable'
import {
  classHasTalentEffects,
  classesWithTalentEffects,
  deriveTalentModifiers,
  flurrySpeedMultiplier,
  noTalentModifiers,
  talentsWithEffect,
  unmodelledTalentsInBuild,
  type TalentEffect,
  type TalentModifiers,
} from '../../domain/talents/talentModifiers'
import type { TalentPoints } from '../../domain/talents/talentTypes'
import { racialPetDamageMultiplier } from '../../domain/character/applyRacialTraits'
import { fillerCastsWithTaps, lifeTapMana, LIFE_TAP, type ManaFromTaps } from '../../domain/simulation/lifeTap'
import { impactCoefficient, spellCritWorth, talentedSpell } from '../../domain/simulation/spellTalents'
import type { TbcClass } from '../../domain/character/characterTypes'
import type { CharacterProfile, CharacterRole } from '../character/characterTypes'
import { twoHanderOccupiesOffHand } from '../../domain/gear/slotCompatibility'
import type { EquippedGear } from '../gear/gearTypes'
import type { StatBlock } from '../stats/statsTypes'
import type { DamageSource, SimulationBreakdownEntry, SimulationResult } from './simulationTypes'

const PLAYER_LEVEL = 70
const DUAL_WIELD_WEAPON_TYPES = new Set(['Axe', 'Dagger', 'Fist Weapon', 'Mace', 'Sword'])
const GENERIC_NUKE_CAST_TIME = 3
const GENERIC_HEAL_CAST_TIME = 2.5

/**
 * The cast profile the spell-side estimates actually run on: either a spec's real signature ability
 * or the generic placeholder cast it replaces.
 *
 * `castTimeSeconds` is what haste divides into and what determines casts-per-second.
 * `coefficient` is the spell-power/healing-power scaling for the modeled component — read from the
 * ability's researched value where one exists rather than recomputed, because several TBC
 * coefficients are hardcoded exceptions that the castTime/3.5 formula gets wrong (Fireball 1.0,
 * Frostbolt 0.8143).
 * `baseAmount` is the ability's flat base damage/healing before scaling — previously absent
 * entirely, which is why the old summaries said "scales from spell power only".
 */
type CastProfile = {
  label: string
  castTimeSeconds: number
  coefficient: number
  baseAmount: number
  /** Undefined for the generic fallback, so the summary can say so honestly. */
  ability?: SignatureAbility
}

function averageBaseAmount(ability: SignatureAbility) {
  if (!ability.baseAmount) return 0
  return (ability.baseAmount.min + ability.baseAmount.max) / 2
}

/**
 * A signature ability only replaces the placeholder when it is actually a cast the spell-side
 * estimate can model. Physical specials (Bloodthirst, Mutilate, Steady Shot) scale off attack power
 * and weapon damage, so they belong to the physical path, and a spec whose signature ability is one
 * of those keeps the generic cast here rather than being modeled wrongly.
 */
function isSpellCast(ability: SignatureAbility) {
  return (
    ability.effectType === 'Direct Damage' ||
    ability.effectType === 'DoT' ||
    ability.effectType === 'Direct Heal' ||
    ability.effectType === 'HoT'
  )
}

function resolveCastProfile(
  character: CharacterProfile,
  fallbackCastTime: number,
  /** The signature ability as the build casts it, talents applied (`talentedSpell`). */
  talentedAbility?: SignatureAbility,
): CastProfile {
  const ability = talentedAbility ?? getSignatureAbility(character.className, character.spec)

  if (!ability || !isSpellCast(ability)) {
    return {
      label: `generic ${fallbackCastTime}s cast`,
      castTimeSeconds: fallbackCastTime,
      coefficient: directSpellCoefficient(fallbackCastTime),
      baseAmount: 0,
    }
  }

  /*
   * Periodic effects deliver over a duration rather than per cast, so the divisor for a DoT or HoT is
   * its duration — `baseAmount` below is the **whole** periodic total, and dividing that by a cast
   * time would deliver the entire DoT every time it is cast.
   *
   * **This used to be guarded on `castTimeSeconds === 0` and that was wrong.** The zero check was
   * written for the divide-by-zero an instant DoT causes, and a DoT that *has* a cast time fell
   * straight past it: Unstable Affliction is a 1.5s cast with an 18-second duration, so the model
   * delivered its full 18s of damage every 1.5 seconds — twelve times over, and enough to make
   * Affliction the one spec in the game that read *above* what players actually parse.
   *
   * `Math.max` rather than a branch, because both bounds are real: a DoT cannot be re-applied faster
   * than it can be cast, nor faster than it runs. Mind Flay is a 3s channel over a 3s duration and is
   * unaffected either way, which is the check that this is the right shape rather than a patch aimed
   * at one ability.
   */
  const periodicDuration = ability.periodic?.durationSeconds
  const isPeriodic = ability.effectType === 'DoT' || ability.effectType === 'HoT'
  const castTimeSeconds =
    isPeriodic && periodicDuration
      ? Math.max(ability.castTimeSeconds, periodicDuration)
      : ability.castTimeSeconds > 0
        ? ability.castTimeSeconds
        : ability.gcdSeconds

  const periodicTotal = ability.periodic?.totalBaseAmount ?? 0
  const baseAmount =
    ability.effectType === 'DoT' || ability.effectType === 'HoT'
      ? periodicTotal || averageBaseAmount(ability)
      : averageBaseAmount(ability)

  return {
    label: `${ability.name}${ability.rank ? ` (rank ${ability.rank})` : ''}`,
    castTimeSeconds,
    coefficient: ability.scaling.spellPowerCoefficient ?? directSpellCoefficient(castTimeSeconds),
    baseAmount,
    ability,
  }
}

/**
 * The spec-specific caveat for whichever ability this estimate is actually built on.
 *
 * Every signature ability carries researched prose about how far a single-ability approximation is
 * from that spec's real rotation, and none of it used to be surfaced. Resolved from the rotation's
 * first entry rather than from `getSignatureAbility`, because the melee path layers several and the
 * first is the one the estimate leans on.
 */
function specNoteFor(character: CharacterProfile): string | undefined {
  const [primary] = getRotationAbilities(character.className, character.spec)
  return primary?.notes
}

/**
 * Names the talents this build took that the model cannot express.
 *
 * Only produced when points are actually spent on one, because warning someone about talents they do
 * not have is noise — and noise is how a caveat stops being read. The list comes from the ingest,
 * which refuses what it cannot express rather than inventing a value, so this is the player-facing
 * half of a decision the data already made honestly.
 */
function unmodelledTalentNoteFor(
  character: CharacterProfile,
  talentPoints: TalentPoints,
  role: CharacterRole,
): string | undefined {
  const pointsSpent = Object.values(talentPoints).reduce((total, rank) => total + rank, 0)
  if (pointsSpent === 0) return undefined

  /*
   * **Unreachable as of 2026-08-19, and kept as a guard** — the same treatment `TalentsPanel` gives
   * its "class has no talents yet" path. All nine classes now carry ingested effects, so no class can
   * take this branch. It was the loud case while it lasted: a Mage could spend all 41 points and watch
   * the number not move, with nothing on screen to explain why. Deleting it would remove the safety
   * net for a tenth class or a failed ingest, either of which should say this rather than go silent.
   */
  if (!classHasTalentEffects(character.className)) {
    return (
      `Talent effects are only ingested for ${classesWithTalentEffects.join(' and ')} so far, so the ` +
      `${pointsSpent} points spent here reach this estimate not at all. The talents themselves are real ` +
      'and the tree is complete — it is the effect extraction that stops at those classes.'
    )
  }

  const taken = unmodelledTalentsInBuild(character.className, talentPoints)

  /*
   * The tank note says what Effective Health reads before it names what this build took and is
   * refused. Naming only the refusals, as the DPS note does, would imply every unlisted talent is
   * counted, and a tank's unlisted set is mostly talents Effective Health has no use for: Cruelty,
   * Precision, the utility. "And no other talent" is what stops that reading.
   *
   * The read list comes from the effects (`readByEffectiveHealth`), not a hand-written sentence.
   * The sentence it replaced said Toughness and Vitality were not counted because talents did not
   * reach the stat pipeline, which stopped being true when `calculateStats` began taking them. It
   * also returned before the refusals, so a Protection Warrior was never told about Last Stand or
   * Improved Shield Block. Derived per class, it also keeps the two Shield Specializations apart:
   * Warrior's raises block chance, which the table rolls, and Paladin's raises block value, which is
   * refused and so named among the refusals instead.
   */
  if (role === 'Tank') {
    const read = talentsWithEffect(character.className, readByEffectiveHealth)
    const reads =
      read.length > 0 ? `Effective Health reads ${inWords(read)}, and no other talent.` : 'Effective Health reads no talent.'
    if (taken.length === 0) return reads
    return (
      `${reads} ${inWords(taken)} ${taken.length === 1 ? 'is' : 'are'} spent here but not modelled, so where ` +
      "one adds survival this figure is low by that much. Each one's tooltip on the Talents tab says why."
    )
  }

  if (taken.length === 0) return undefined

  return (
    `${taken.join(', ')} ${taken.length === 1 ? 'is' : 'are'} spent but not modelled here, so this estimate is ` +
    "low by whatever they are worth. Each one's tooltip on the Talents tab says why."
  )
}

/**
 * The effect kinds Effective Health reads, and the stats it reads that a talent can multiply.
 *
 * Defense skill, parry and block chance land on the incoming-attack table (`calculateTankSurvivability`
 * takes them as `talents`). The rest act on stats, which reach it already folded in, because `App`
 * gives `calculateStats` the same talents: Toughness through item armour, Vitality through Stamina.
 * Strength is not here: Vitality's Strength half reaches attack power, which Effective Health does not use.
 */
const TANK_READ_KINDS = new Set(['defenseSkill', 'parryChance', 'blockChance', 'itemArmorMultiplier'])
const TANK_READ_STATS = new Set([
  'stamina',
  'agility',
  'armor',
  'defenseRating',
  'dodgeRating',
  'parryRating',
  'blockRating',
  'resilienceRating',
])

function readByEffectiveHealth(effect: TalentEffect): boolean {
  if (TANK_READ_KINDS.has(effect.kind)) return true
  if (effect.kind === 'statFactor') return TANK_READ_STATS.has(effect.stat ?? '')
  if (effect.kind === 'statConversion') return TANK_READ_STATS.has(effect.to ?? '')
  return false
}

/** "A", "A and B", "A, B and C": how the notes on screen list names. */
function inWords(names: readonly string[]) {
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join('')
}

function round(value: number) {
  return Math.round(value * 10) / 10
}

function toPercent(fraction: number) {
  return round(fraction * 100)
}

function isDualWield(gear: EquippedGear) {
  const offHand = gear['Off Hand']?.item
  return Boolean(offHand?.weaponType && DUAL_WIELD_WEAPON_TYPES.has(offHand.weaponType))
}

/** No cooldowns pressed: what a caller that does not pass any gets. */
const NO_COOLDOWNS: Required<CooldownEffect> = {
  damageMultiplier: 0,
  spellDamageMultiplier: 0,
  physicalDamageMultiplier: 0,
  castSpeed: 0,
  rangedAttackSpeed: 0,
  meleeAttackSpeed: 0,
  energyRegen: 0,
  petDamageMultiplier: 0,
  meleeCritChance: 0,
}

/**
 * Sums the active debuffs. Armor reduction is summed in **flat armor points**, which is both how
 * the values are stored and how they combine in game — wowsims applies each as its own
 * `AddStatDynamic(stats.Armor, -x)`, so Sunder, Faerie Fire and Curse of Recklessness add up.
 *
 * A debuff carrying `notModelled` contributes nothing by construction: it has no numeric fields to
 * contribute. It stays reachable through `getTargetDebuffById` so a saved build that has one ticked
 * still loads.
 *
 * Damage taken by school **multiplies** rather than sums, as wowsims applies each with `*=`, so
 * `schoolDamageTaken` holds finished factors (1.155 for Curse of the Elements and Misery on Fire).
 * School crit sums, like every other crit term here.
 */
function aggregateTargetDebuffs(activeTargetDebuffIds: readonly string[]) {
  const schoolDamageTaken: Record<SpellSchool, number> = { Physical: 1, Arcane: 1, Fire: 1, Frost: 1, Holy: 1, Nature: 1, Shadow: 1 }
  const schoolCritTaken: Record<SpellSchool, number> = { Physical: 0, Arcane: 0, Fire: 0, Frost: 0, Holy: 0, Nature: 0, Shadow: 0 }
  const totals = {
    armorReduction: 0,
    physicalCritTakenBonus: 0,
    physicalHitTakenBonus: 0,
    spellCritTakenBonus: 0,
    schoolDamageTaken,
    schoolCritTaken,
    /** A factor, like the schools': Mangle's 1.3 on bleed ticks and Shred. */
    bleedDamageTaken: 1,
    attackerAttackPower: 0,
    attackerRangedAttackPower: 0,
  }
  // Sunder and Expose overwrite each other: the highest in a group counts, and the groups then add.
  const groupArmor = new Map<string, number>()
  for (const id of activeTargetDebuffIds) {
    const debuff = getTargetDebuffById(id)
    if (!debuff) continue
    if (debuff.armorGroup) {
      groupArmor.set(debuff.armorGroup, Math.max(groupArmor.get(debuff.armorGroup) ?? 0, debuff.armorReduction ?? 0))
    } else {
      totals.armorReduction += debuff.armorReduction ?? 0
    }
    totals.bleedDamageTaken *= 1 + (debuff.bleedDamageTakenMultiplier ?? 0)
    totals.attackerAttackPower += debuff.attackerAttackPower ?? 0
    totals.attackerRangedAttackPower += debuff.attackerRangedAttackPower ?? 0
    totals.physicalCritTakenBonus += debuff.physicalCritTakenBonus ?? 0
    totals.physicalHitTakenBonus += debuff.physicalHitTakenBonus ?? 0
    totals.spellCritTakenBonus += debuff.spellCritTakenBonus ?? 0
    for (const [school, fraction] of Object.entries(debuff.schoolDamageTakenMultipliers ?? {}) as [SpellSchool, number][]) {
      schoolDamageTaken[school] *= 1 + fraction
    }
    for (const [school, fraction] of Object.entries(debuff.schoolCritTakenBonus ?? {}) as [SpellSchool, number][]) {
      schoolCritTaken[school] += fraction
    }
  }
  for (const armor of groupArmor.values()) totals.armorReduction += armor
  return totals
}

/**
 * Sums the buff effects that are **not** stats, and so could not reach the simulator through
 * `calculateStats` like everything else.
 *
 * Flat and multiplied stats already arrive folded into `stats`. Percentage haste and a damage
 * multiplier have no `StatBlock` field to land in, which is precisely why every buff of that shape
 * was `notModelled` — the caveat described a missing field rather than a missing mechanic.
 */
function aggregateBuffEffects(activeBuffIds: readonly string[]) {
  return activeBuffIds.reduce(
    (totals, id) => {
      const buff = getBuffById(id)
      if (!buff) return totals
      return {
        hastePercent: totals.hastePercent + (buff.hastePercent ?? 0),
        damageMultiplier: totals.damageMultiplier + (buff.damageMultiplier ?? 0),
      }
    },
    { hastePercent: 0, damageMultiplier: 0 },
  )
}

type ResolvedSpecial = {
  name: string
  dps: number
  explanation: string
  /**
   * The rate the DPS above was derived from, carried rather than recovered.
   *
   * Added for Kill Command, whose gate is **owner crits per second** rather than its own cooldown —
   * and a hunter's crits come from the auto shot and from Steady Shot together, so the shot's rate
   * has to leave this function. Dividing DPS by damage-per-use to get it back would reconstruct a
   * number this already knows, which is exactly how two call sites end up disagreeing about haste.
   */
  usesPerSecond: number
}

type ResolvedRotation = {
  specials: ResolvedSpecial[]
  /** Abilities in the spec's rotation whose sustained rate can't be defended, named so their absence is visible. */
  excluded: { name: string; explanation: string }[]
  /**
   * Mana per second the modelled shot rate spends. Reported, never enforced: nothing in `StatBlock`
   * holds a mana pool, so capping the rate on it would mean inventing the income too.
   */
  manaPerSecond?: number
  /** True when a shared budget — the GCD, energy or rage — rather than an ability's own cooldown limited the modelled rate. */
  contended: boolean
  /** Rage income, for the breakdown. Undefined for specs that do not use rage. */
  ragePerSecond?: number
}

/**
 * What the white-swing model already worked out, handed to the rotation so rage can be budgeted.
 *
 * Rage income is a property of the auto attacks, so it has to be computed where the attack table and
 * the swing damage already exist rather than recomputed from the stat block. Passing it in also keeps
 * `resolveRotation` honest about the feedback loop: an on-next-swing ability displaces one of these
 * swings, and both its damage and its rage have to be netted off.
 */
type MeleeSwingContext = {
  ragePerSecond: number
  mainHandSwingsPerSecond: number
  /**
   * Energy per second, which is **not** always the flat 10 the rogue-less path assumes.
   *
   * Combat Potency returns energy on landed off-hand hits, so a Combat rogue's income is higher than
   * a Feral druid's — and the difference is what funds the filler rate that keeps Slice and Dice up.
   * Carried rather than recomputed, because the branch has already derived it inside a fixed point.
   */
  energyPerSecond: number
  /** What one main-hand swing generates, so a swing-replacing ability can give it back. */
  ragePerMainHandSwing: number
  /** Expected damage of the main-hand swing a replacement displaces, after the white attack table. */
  displacedSwingDamage: number
}

/**
 * What the ranged white-shot model already worked out, handed to the rotation the same way
 * `MeleeSwingContext` is.
 *
 * Passed rather than recomputed because every one of these is a gear-and-talent figure the caller
 * has already derived. Deriving them twice is how haste ends up applied differently in two places,
 * which is the failure the melee context was introduced to avoid.
 */
type RangedShotContext = {
  /** Seconds between auto shots after gear and talent haste. Undefined with nothing in the slot. */
  swingSeconds: number | undefined
  weapon: WeaponDamageProfile | undefined
  /** Ranged attack power, which is a different stat from the melee figure for every class that has both. */
  attackPower: number
  /** Ranged crit including Lethal Shots, matching the white-shot table rather than the shared figure. */
  rawCritChance: number
  /** Ranged Weapon Specialization. Upstream applies it to every ranged attack, Steady Shot included. */
  damageMultiplier: number
}

/**
 * Resolves every ability in the spec's rotation whose sustained rate is computable, and reports the
 * rest by name rather than dropping them silently.
 *
 * The abilities compete for two shared budgets, so their rates cannot simply be added.
 *
 * **The global cooldown.** A spec cannot press more buttons per second than the GCD allows, however
 * many cooldowns happen to be up. Phase 2 melee sits well under this today — Bloodthirst on 6s plus
 * Whirlwind on 10s is about 0.27 casts/sec against a budget of 0.67.
 *
 * **Energy.** This one binds hard and immediately. `computeUsageRate` derives an energy ability's
 * rate as `10 / cost`, which by construction spends the entire 10/sec regen — so a single energy
 * ability already consumes the whole budget, and a second one added naively would double-count it.
 * Shred at 60 energy plus Mangle at 45 would claim 20 energy/sec against the 10 that exists, and
 * nothing in the output would look wrong.
 *
 * Higher-priority abilities (earlier in the rotation list) claim from both budgets first and a
 * lower-priority one gets whatever is left. That is what a real priority rotation does for cooldowns,
 * but it is only an approximation for energy: allocating a fixed energy pool between competing
 * abilities is an optimisation, and an ability pressed to maintain a debuff rather than for its own
 * damage (Mangle) does not fit priority-by-damage at all. Hence Feral is still one ability — the
 * guard below keeps a second from silently overstating it, but it does not make the answer right.
 */
function resolveRotation(
  character: CharacterProfile,
  gear: EquippedGear,
  stats: StatBlock,
  skillDiff: number,
  missReduction: number,
  rawCritChance: number,
  melee?: MeleeSwingContext,
  talents: TalentModifiers = noTalentModifiers,
  ranged?: RangedShotContext,
): ResolvedRotation {
  /*
   * Which kind of yellow damage this spec layers on. The filter used to be the literal
   * `'Melee Special'`, and that one word is what kept every hunter's Steady Shot out of the model —
   * not missing data, and not a missing mechanism. The ability was catalogued, sourced and correct,
   * and `resolveRotation` simply never looked at it, so a hunter's estimate did not so much as name
   * the button they press all fight.
   */
  const effectType = ranged ? 'Ranged Special' : 'Melee Special'
  const abilities = getRotationAbilities(character.className, character.spec).filter(
    (ability) => ability.effectType === effectType,
  )

  const expertiseSkillPoints = stats.expertiseRating / EXPERTISE_RATING_PER_SKILL_POINT + talents.expertiseSkillPoints

  /*
   * A ranged special is rolled on the ranged table, which has no dodge, parry, block or glance —
   * a shot taken from outside melee range cannot be any of them. Reusing the melee special table
   * would have subtracted a dodge chance that does not exist.
   */
  let effectiveMultiplier: number
  if (ranged) {
    const table = buildRangedAttackTable({ skillDiff, missReduction, rawCritChance: ranged.rawCritChance })
    // No block term to add: a shot from range cannot be blocked, so there is nothing to fold in.
    effectiveMultiplier = table.hit + table.crit * MELEE_CRIT_DAMAGE_MULTIPLIER
  } else {
    // A melee DPS spends the whole fight behind the boss, where parry and block cannot happen.
    const table = buildSpecialAttackTable({ skillDiff, expertiseSkillPoints, missReduction, rawCritChance, attacksFromBehind: true })
    // Blocked specials still land, just reduced; the block value itself isn't modelled, so a blocked
    // hit is counted at full damage here rather than pretending to know the reduction.
    effectiveMultiplier = table.hit + table.block + table.crit * MELEE_CRIT_DAMAGE_MULTIPLIER
  }

  const specials: ResolvedSpecial[] = []
  const excluded: ResolvedRotation['excluded'] = []
  let gcdBudget = 1 / (abilities[0]?.gcdSeconds || 1.5)
  let energyBudget = melee?.energyPerSecond ?? ENERGY_PER_SECOND
  // A third shared budget, and the one that was missing. Cooldown abilities spend from it in
  // priority order and whatever survives funds the dump at the bottom of the list.
  let rageBudget = melee?.ragePerSecond ?? 0
  // Counted, not budgeted — see `manaPerSecond` on the return type for why the distinction matters.
  let manaSpent = 0
  let contended = false

  // Cat form swings its own internal weapon, so a Feral druid's specials must not read the equipped
  // item's damage dice — and it has no off-hand to strike with.
  const catForm = usesCatFormWeapon(character.className, character.spec)
  const mainHandProfile = ranged ? ranged.weapon : catForm ? CAT_FORM_WEAPON : gear['Main Hand']?.item
  const offHandProfile = ranged || catForm ? undefined : gear['Off Hand']?.item

  // Steady Shot normalises to the 2.8s ranged speed and scales off *ranged* attack power. Handing it
  // the melee figure would have been silently wrong for every hunter, since the two differ.
  const specialAttackPower = ranged ? ranged.attackPower : stats.attackPower

  for (const ability of abilities) {
    const estimate = estimateSpecialAttack(ability, mainHandProfile, offHandProfile, specialAttackPower, {
      rangedSwingSeconds: ranged?.swingSeconds,
    })
    const rageCost = ability.resource?.type === 'Rage' ? ability.resource.cost : 0

    /*
     * A rage dump — rage-costed, no cooldown of its own. Its rate is not "as often as possible" but
     * "as often as the surplus funds", and because it replaces a main-hand swing each use also hands
     * back the rage that swing would have made. `rageDumpUsesPerSecond` solves both at once.
     *
     * This is the branch that made Heroic Strike computable. Without it `computeUsageRate` returns
     * `unmodelled` and the ability contributes nothing at all.
     */
    const isRageDump = rageCost > 0 && !ability.cooldownSeconds && melee !== undefined

    if (isRageDump && melee) {
      const displacedRage = ability.replacesMainHandSwing ? melee.ragePerMainHandSwing : 0
      const uses = rageDumpUsesPerSecond({
        surplusRagePerSecond: rageBudget,
        cost: rageCost,
        ragePerSuppressedSwing: displacedRage,
        mainHandSwingsPerSecond: melee.mainHandSwingsPerSecond,
      })

      if (uses <= 0 || estimate.damagePerUse <= 0) {
        // Quantified rather than hand-waved: this is the number that has to move before a rage dump
        // is worth anything, and naming the missing sources says what would move it.
        /*
         * This message named Bloodrage, Unbridled Wrath, damage taken and Flurry as "unmodelled
         * rage income" long after all four were modelled — the same stale-disclosure failure the
         * feature flag had. What actually keeps the dump unfunded now is a *declared* zero rather
         * than a missing model, so that is what it says.
         */
        excluded.push({
          name: ability.name,
          explanation:
            `rage income is ${melee.ragePerSecond.toFixed(1)}/sec and the cooldowns ahead of it already commit ` +
            `${(melee.ragePerSecond - rageBudget).toFixed(1)}, leaving no surplus to dump. Swings, Bloodrage, Anger ` +
            `Management, Unbridled Wrath, Endless Rage and Flurry-driven haste are all counted; what is not is rage ` +
            `from damage taken, which is an encounter setting and defaults to 0 — a Fury warrior's rotation starts ` +
            `funding this somewhere around 250-300 damage/sec taken`,
        })
        continue
      }

      /*
       * An on-next-swing ability is worth the *difference* it makes, not its whole damage: the swing
       * it replaces would have landed anyway. Counting the full amount roughly doubles it.
       *
       * The two sides are scored against different tables on purpose — a special cannot glance, so
       * part of what the ability buys is trading a glancing white swing for one that cannot glance.
       */
      const perUse = ability.replacesMainHandSwing
        ? estimate.damagePerUse * effectiveMultiplier - melee.displacedSwingDamage
        : estimate.damagePerUse * effectiveMultiplier

      rageBudget = Math.max(0, rageBudget - uses * (rageCost + displacedRage))
      if (!ability.offGlobalCooldown) gcdBudget -= uses
      contended = true

      specials.push({
        name: ability.name,
        dps: Math.max(0, perUse) * uses,
        usesPerSecond: uses,
        explanation: ability.replacesMainHandSwing
          ? `funded by surplus rage at roughly one per ${(1 / uses).toFixed(1)}s, counted as the gain over the main-hand swing it replaces`
          : `funded by surplus rage at roughly one per ${(1 / uses).toFixed(1)}s`,
      })
      continue
    }

    if (estimate.usesPerSecond <= 0 || estimate.damagePerUse <= 0) {
      /*
       * Why it was dropped, not how often it would be pressed.
       *
       * `estimate.explanation` describes the ability's usage rate — "used on its 10s cooldown" — which
       * reads as a reason to *include* it. An ability that scales off weapon damage lands here with
       * zero damage when the weapon slot is empty, and in the 2026-09-21 usability study the study's
       * most expert participant read "Not included: Whirlwind (used on its 10s cooldown)" as the model
       * not having Whirlwind at all. It has it; he had no weapon.
       */
      const weaponless = estimate.damagePerUse <= 0 && !mainHandProfile?.weaponDamageMax
      excluded.push({
        name: ability.name,
        explanation: weaponless ? 'it scales off weapon damage, and no weapon is equipped' : estimate.explanation,
      })
      continue
    }

    const energyCost = ability.resource?.type === 'Energy' ? ability.resource.cost : 0
    const energyCeiling = energyCost > 0 ? energyBudget / energyCost : Number.POSITIVE_INFINITY

    /*
     * Rage-costed *cooldowns* are deliberately NOT capped by modelled rage income, and that is a
     * judgement worth stating.
     *
     * This model captures one rage source: auto attacks. It has no Bloodrage, no Unbridled Wrath, no
     * damage taken, and — most of all — no haste, so no Flurry, which is a large part of why a Fury
     * warrior's real swing rate and rage income are far above what is computed here. Measured on the
     * default set, white swings fund about 4-5 rage/sec while Bloodthirst and Whirlwind on cooldown
     * need 7.5.
     *
     * Treating an admittedly partial income as a hard budget would throttle abilities a real warrior
     * presses on cooldown, and would report a DPS *loss* as if it were an accuracy gain. So the
     * priority is assumed affordable, income is still spent against it, and only a genuine surplus
     * funds the dump below — which is the one place the number has to be defensible.
     */
    const usesPerSecond = Math.max(0, Math.min(estimate.usesPerSecond, gcdBudget, energyCeiling))
    if (usesPerSecond < estimate.usesPerSecond) contended = true

    gcdBudget -= usesPerSecond
    energyBudget -= usesPerSecond * energyCost
    rageBudget = Math.max(0, rageBudget - usesPerSecond * rageCost)
    if (ability.resource?.type === 'Mana') manaSpent += usesPerSecond * ability.resource.cost

    if (usesPerSecond > 0) {
      /*
       * Ranged Weapon Specialization multiplies this too. wowsims applies it as a blanket
       * `RangedDamageDealtMultiplier` at the pinned commit rather than gating it on a proc mask, so
       * it reaches Steady Shot exactly as it reaches an auto shot — read from `sim/hunter/talents.go`
       * rather than assumed from the talent's wording, which says "ranged weapon" and could be taken
       * either way. The melee path applies no equivalent to its specials, and that asymmetry is a
       * pre-existing gap rather than something this introduced.
       */
      const damageMultiplier = ranged ? ranged.damageMultiplier : 1
      specials.push({
        name: ability.name,
        dps: estimate.damagePerUse * effectiveMultiplier * damageMultiplier * usesPerSecond,
        usesPerSecond,
        explanation: estimate.explanation,
      })
    } else {
      // Reached only when a higher-priority ability has already spent the shared budget. Naming it
      // keeps a dropped ability visible instead of it quietly contributing nothing.
      excluded.push({
        name: ability.name,
        explanation: 'the abilities ahead of it already spend the available energy and global cooldowns',
      })
    }
  }

  return { specials, excluded, contended, ragePerSecond: melee?.ragePerSecond, manaPerSecond: manaSpent }
}

/** Says which specials were skipped and why, so a missing yellow-damage layer is visible rather than silent. */
function describeUnmodelledSpecials(character: CharacterProfile, excluded: ResolvedRotation['excluded']) {
  if (excluded.length === 0) {
    const ability = getSignatureAbility(character.className, character.spec)
    if (!ability) return "This spec's rotational ability isn't in the ability data yet, so no special-attack damage is included."
    const { explanation } = computeUsageRate(ability)
    return `${ability.name} is not included: ${explanation}. Its damage is therefore missing from this estimate.`
  }

  const named = excluded.map((entry) => `${entry.name} (${entry.explanation})`).join('; ')
  return `Not included: ${named}. That damage is missing from this estimate.`
}

/**
 * Turns a list of named DPS figures into shares, dropping anything that contributes nothing.
 *
 * Sorted by size, because the first question anyone asks a damage table is "what is the biggest
 * thing here" and a log answers it by sorting. Zero-DPS rows are dropped rather than shown at 0%:
 * an ability that contributes nothing is reported through `excluded` with a *reason*, and a silent
 * 0% row would say the same thing while explaining nothing.
 */
function toDamageSources(sources: readonly { name: string; dps: number }[]): DamageSource[] {
  const total = sources.reduce((sum, source) => sum + source.dps, 0)
  if (total <= 0) return []

  return sources
    .filter((source) => source.dps > 0)
    .map((source) => ({ name: source.name, dps: source.dps, share: source.dps / total }))
    .sort((a, b) => b.dps - a.dps)
}

/**
 * Names the weapon this spec's damage is read from, when it is not equipped.
 *
 * An empty slot holds a placeholder item rather than nothing, so the test is for damage dice rather
 * than for the item. A hunter's damage comes from the ranged slot; a cat-form druid swings its own
 * paws and can never be unarmed. Casters are not covered here because their damage is read from spell
 * power, not from a weapon.
 */
function describeMissingWeapon(character: CharacterProfile, gear: EquippedGear): string | undefined {
  if (usesCatFormWeapon(character.className, character.spec)) return undefined
  const usesRanged = character.className === 'Hunter'
  if (gear[usesRanged ? 'Ranged' : 'Main Hand']?.item.weaponDamageMax) return undefined
  return usesRanged
    ? "No ranged weapon is equipped. Weapon damage is most of a hunter's attack, so this number is only what attack power alone produces — equip a bow, gun or crossbow for one worth reading."
    : 'No main-hand weapon is equipped. Weapon damage is most of a melee attack, so this number is only what attack power alone produces — equip a weapon for one worth reading.'
}

function calculatePhysicalDps(
  character: CharacterProfile,
  gear: EquippedGear,
  stats: StatBlock,
  target: SimulationTarget,
  debuffs: ReturnType<typeof aggregateTargetDebuffs>,
  talents: TalentModifiers = noTalentModifiers,
  unmodelledTalentNote?: string,
  buffs: ReturnType<typeof aggregateBuffEffects> = { hastePercent: 0, damageMultiplier: 0 },
  /** The character's own cooldowns, each weighted by its uptime (`classCooldowns.ts`). */
  cooldowns: Required<CooldownEffect> = NO_COOLDOWNS,
): SimulationResult {
  const skillDiff = computeSkillDiff(target.level)
  const targetArmor = Math.max(0, target.armor - debuffs.armorReduction)
  const armorMitigation = computeArmorMitigation(targetArmor, PLAYER_LEVEL)
  /*
   * Talent crit and hit are added as **chances**, alongside the debuff bonus, rather than converted
   * back into ratings. Cruelty grants 5% crit outright; expressing that as rating would run the
   * conversion backwards and make the answer depend on the rating-per-percent constant, which is not
   * what the talent says.
   */
  const rawCritChance =
    ratingToFraction(stats.critRating, RATING_PER_PERCENT.meleeCrit) +
    debuffs.physicalCritTakenBonus +
    talents.meleeCritChance +
    // Recklessness, averaged over its 30-minute cooldown.
    cooldowns.meleeCritChance
  /*
   * Debuff hit joins here rather than anywhere downstream because it is attacker hit, not target
   * avoidance: Improved Faerie Fire raises the chance an attack lands, exactly as hit rating does.
   * One term therefore reaches all three tables — white swings, specials through `resolveRotation`,
   * and the ranged table — and each floors miss at zero, so a raid at the hit cap gains nothing.
   */
  const missReduction =
    ratingToFraction(stats.hitRating, RATING_PER_PERCENT.meleeHit) + talents.meleeHitChance + debuffs.physicalHitTakenBonus

  // Improved Berserker Stance multiplies attack power, so it has to land before any of the
  // attack-power-derived damage below rather than being added to the total afterwards.
  // Flat talent attack power lands BEFORE the multiplier, matching upstream: Predatory Strikes
  // adds a stat, and Improved Berserker Stance then scales the total.
  // Improved Hunter's Mark's melee attack power is the target's, so it lands after the player's own
  // multipliers rather than inside them.
  const attackPower = (stats.attackPower + talents.flatAttackPower) * talents.attackPowerMultiplier + debuffs.attackerAttackPower
  // Hunter's Mark, for the Hunter's own shots. The pets keep reading the owner's figure: the mark's
  // ranged half is not theirs, and its melee half is left off them.
  const markedRangedAttackPower = stats.rangedAttackPower + debuffs.attackerRangedAttackPower

  /*
   * Attack speed. Until this existed, `hasteRating` reached no output at all: the white-damage
   * formulas are `weaponDice/speed` and `AP/14`, and neither read it — so the rail displayed a stat
   * that did nothing, and the stat-weight engine priced it at exactly zero.
   *
   * Haste does not make a swing hit harder, it makes swings more frequent. Damage per swing stays
   * `weaponRoll + (AP/14) * baseSpeed` — the attack-power term uses the weapon's **base** speed, not
   * its hasted one — while swings per second becomes `(1 + haste) / baseSpeed`. Multiply those and
   * the whole white-damage total simply scales by `(1 + haste)`, which is why this lands as one
   * factor rather than as changes to both formulas.
   *
   * It moves nothing on Phase 2 gear, and that is correct rather than a failure: only 78 of 4,560
   * catalogued items carry melee haste and none of them is Phase 2 raid gear. TBC put almost no
   * haste rating on early-expansion items.
   */
  const hasteFraction = ratingToFraction(stats.hasteRating, RATING_PER_PERCENT.meleeHaste)
  // Gear haste only. Flurry multiplies on top of this inside the melee branch below, where the
  // attack table exists — it needs the crit chance that actually occurs, not the raw one.
  /*
   * Percentage haste from buffs joins gear haste additively, which is how TBC stacks them — Bloodlust
   * is 30% whatever the gear says, and it does not pass through the rating conversion at all.
   */
  // A Hunter's Rapid Fire is ranged speed; Blade Flurry is melee. Each spec has only its own kind.
  const cooldownSpeed = character.className === 'Hunter' ? cooldowns.rangedAttackSpeed : cooldowns.meleeAttackSpeed
  const gearAttackSpeedMultiplier = 1 + hasteFraction + buffs.hastePercent + cooldownSpeed

  let breakdown: SimulationBreakdownEntry[]
  let rawDps: number
  // Only the melee path builds this. A Hunter's ranged auto attacks generate no rage at all, so
  // leaving it undefined is what keeps the rage budget from being offered to a spec that has none.
  let meleeContext: MeleeSwingContext | undefined
  // And its mirror. Exactly one of the two is ever set, which is what tells `resolveRotation` which
  // kind of special this spec layers and which table to roll it on.
  let rangedContext: RangedShotContext | undefined
  // Windfury is white damage rather than a special, so it is folded into `rawDps` inside the melee
  // branch and kept here only so the breakdown and the summary can name what it contributed.
  let windfury: ReturnType<typeof estimateWindfury> | undefined
  /*
   * Retribution's seal and judgement, which are **Holy** and therefore not reduced by armor. Kept out
   * of `rawDps` for exactly that reason: everything in `rawDps` gets mitigated once at the end, and
   * this must not be.
   */
  let paladinHoly: ReturnType<typeof estimatePaladinHolyDamage> | undefined
  /*
   * White damage, itemised as it is built rather than reconstructed afterwards.
   *
   * `rawDps` stays exactly as it was and is still what the total is computed from — this records the
   * same numbers a second time so they can be reported per source. Deriving the split afterwards
   * would mean recomputing terms and risking a decomposition that does not add up to the answer.
   */
  const whiteSources: { name: string; raw: number }[] = []
  /*
   * Kept apart from `whiteSources` because a pet's damage is already post-armour when it arrives —
   * it is a separate actor with its own table, so it cannot ride the player's mitigation step.
   */
  let hunterPet: ReturnType<typeof estimateHunterPet> | undefined
  /*
   * **The whole pet is priced after `resolveRotation`, and the ordering is forced by two gates that
   * point in opposite directions.**
   *
   * Kill Command is gated on the *owner's* crit rate, and a hunter's crits come from the auto shot
   * and from Steady Shot — so it cannot be priced until the shot's rate is known. Frenzy is gated on
   * the *pet's* crit rate, and Kill Command is one of the pet's attacks — so the pet's auto attack
   * cannot be priced until Kill Command's rate is known.
   *
   * That gives one order and no cycle: rotation, then Kill Command, then the pet. The hunter branch
   * carries the tables forward rather than deriving them twice, which is the same reason
   * `MeleeSwingContext` exists.
   */
  /* Reported after the branch, so the readout can say where a rogue's 30% melee speed came from. */
  let sliceAndDiceReport: { uptime: number; durationSeconds: number; combatPotencyEnergy: number } | undefined
  /* Nature damage, so it rides the unmitigated path beside Retribution's seals rather than the armour one. */
  let roguePoisons: ReturnType<typeof estimateRoguePoisons> | undefined
  /* Rake and Rip. The ticks ignore armour, so they ride the unmitigated path; Rake's opener does not. */
  let feralBleeds: ReturnType<typeof estimateFeralBleeds> | undefined

  let petContext:
    | {
        attackTableMultiplier: number
        specialAttackTableMultiplier: number
        petCritChance: number
        autoShotsPerSecond: number
        rangedCritChance: number
      }
    | undefined

  if (character.className === 'Hunter') {
    const rangedItem = gear['Ranged']?.item
    // Lethal Shots is ranged crit specifically, so it joins here rather than in the shared figure.
    const table = buildRangedAttackTable({ skillDiff, missReduction, rawCritChance: rawCritChance + talents.rangedCritChance })
    const effectiveMultiplier = table.hit + table.crit * MELEE_CRIT_DAMAGE_MULTIPLIER
    const weaponDps = weaponDiceToWhiteDps(rangedItem?.weaponDamageMin, rangedItem?.weaponDamageMax, rangedItem?.weaponSpeed)
    // Ranged haste uses the same rating and behaves the same way: more shots, not bigger ones.
    rawDps =
      (weaponDps + attackPowerToWhiteDps(markedRangedAttackPower)) *
      effectiveMultiplier *
      gearAttackSpeedMultiplier *
      talents.rangedAttackSpeedMultiplier *
      talents.rangedDamageMultiplier
    /*
     * Everything the shot rotation needs, taken from the figures this branch has already derived
     * rather than recomputed. The swing interval is the white-shot speed after gear haste and
     * Serpent's Swiftness — the same two multipliers `rawDps` above is scaled by, which is the point
     * of reading it from here instead of deriving it a second time.
     */
    const rangedSwingSeconds = rangedItem?.weaponSpeed
      ? rangedItem.weaponSpeed / (gearAttackSpeedMultiplier * talents.rangedAttackSpeedMultiplier)
      : undefined

    whiteSources.push({ name: 'Auto Shot', raw: rawDps })

    /*
     * The pet, which is a **second attacker** rather than an ability — its own attack power, its own
     * crit, its own weapon, none of which `SignatureAbility` can express. Every hunter estimate
     * before this described a hunter standing alone.
     *
     * Its table is built here rather than reused: a pet inherits **no crit at all** from its owner
     * (upstream inherits attack power, spell power, stamina and armour, and nothing else), so it
     * rolls on its own crit chance and would be badly overstated on the hunter's.
     *
     * The two figures that are *not* zero are the pet's own talents. Ferocity is crit the pet has
     * and the hunter does not; Animal Handler is the same for hit. They enter the pet's table and
     * only the pet's table, which is the whole reason they are separate `TalentModifiers` fields
     * rather than the melee ones.
     */
    const petTable = buildWhiteAttackTable({
      skillDiff,
      dualWield: false,
      expertiseSkillPoints: 0,
      missReduction: talents.petHitChance,
      rawCritChance: hunterPetCritChance() + talents.petCritChance,
      attacksFromBehind: true,
    })
    const petGlance = computeGlanceDamageRange(skillDiff)
    const petMultiplier =
      petTable.hit +
      petTable.block +
      petTable.crit * MELEE_CRIT_DAMAGE_MULTIPLIER +
      petTable.glance * ((petGlance.low + petGlance.high) / 2)

    /*
     * **A second table for the pet, because Bite and Claw are specials and cannot glance.** Reusing
     * the white one would price them at a glancing blow's reduced damage on a share of every use —
     * the same distinction the player's own yellow damage already makes, applied to the other actor.
     */
    const petSpecialTable = buildSpecialAttackTable({
      skillDiff,
      expertiseSkillPoints: 0,
      missReduction: talents.petHitChance,
      rawCritChance: hunterPetCritChance() + talents.petCritChance,
      attacksFromBehind: true,
    })

    const petSpecialMultiplier =
      petSpecialTable.hit + petSpecialTable.block + petSpecialTable.crit * MELEE_CRIT_DAMAGE_MULTIPLIER

    petContext = {
      attackTableMultiplier: petMultiplier,
      specialAttackTableMultiplier: petSpecialMultiplier,
      // The pet's own crit after suppression, which is what Frenzy's proc rate counts.
      petCritChance: petSpecialTable.crit,
      autoShotsPerSecond: rangedSwingSeconds ? 1 / rangedSwingSeconds : 0,
      // The owner's table figure, after crit suppression, because that is what opens Kill Command.
      rangedCritChance: table.crit,
    }

    rangedContext = {
      swingSeconds: rangedSwingSeconds,
      weapon: rangedItem,
      attackPower: markedRangedAttackPower,
      rawCritChance: rawCritChance + talents.rangedCritChance,
      damageMultiplier: talents.rangedDamageMultiplier,
    }

    breakdown = [
      { label: 'Attack power', value: round(attackPowerToWhiteDps(markedRangedAttackPower)) },
      { label: 'Weapon damage', value: round(weaponDps) },
      { label: 'Hit chance', value: toPercent(table.hit) },
      { label: 'Crit chance', value: toPercent(table.crit) },
      { label: 'Miss chance', value: toPercent(table.miss) },
      { label: 'Armor mitigation', value: toPercent(armorMitigation) },
    ]
  } else {
    // Cat form replaces the equipped weapon entirely for white damage too, and cannot dual wield.
    // Without this a Feral druid's auto attacks scale off a staff's damage dice that the form never
    // swings; the equipped weapon's real contribution is its stats, not its weapon damage.
    const catForm = usesCatFormWeapon(character.className, character.spec)
    const mainHandItem = catForm ? CAT_FORM_WEAPON : gear['Main Hand']?.item
    const offHandItem = catForm ? undefined : gear['Off Hand']?.item
    const dualWield = catForm ? false : isDualWield(gear)
    // Talent expertise arrives as skill points and is added to the converted rating, not folded
    // into it — Weapon Expertise grants 5 points per rank outright, which is not a rating.
    const expertiseSkillPoints = stats.expertiseRating / EXPERTISE_RATING_PER_SKILL_POINT + talents.expertiseSkillPoints
    const fullTable = buildWhiteAttackTable({
      skillDiff,
      dualWield,
      expertiseSkillPoints,
      missReduction,
      rawCritChance,
      attacksFromBehind: true,
      dodgeReduction: talents.targetDodgeReduction,
    })

    /*
     * Flurry, now that the table exists. It is fed `fullTable.crit` rather than `rawCritChance`
     * because crit suppression against a higher-level target is real: a crit that never happens
     * cannot refresh a stack, and using the raw figure would overstate the uptime.
     */
    /*
     * **Slice and Dice, and the fixed point the architecture report predicted.**
     *
     * The loop is real: Slice and Dice speeds both hands, faster off-hand swings mean more Combat
     * Potency procs, more energy means a higher filler rate, and a higher filler rate means the combo
     * points to refresh Slice and Dice. Substituting gives an equation with the multiplier on both
     * sides, so it is iterated — three passes, matching Frenzy and the report's own recommendation.
     *
     * **The combo-point ceiling is the one that can actually bind**, which is why the filler's rate
     * is derived here rather than assumed. A Combat rogue without Improved Slice and Dice needs a
     * five-point finisher every 21 seconds — 0.24 combo points a second — against roughly 0.22 from
     * a 45-energy filler on a bare 10 energy a second. Combat Potency is what closes that gap, and
     * the two talents are in the same tree for that reason.
     *
     * The points a use grants are read from the ability rather than assumed to be one, because
     * **Mutilate grants two**. Assuming one read an Assassination rogue at 70% Slice and Dice uptime
     * against a real 100% — a visible number, wrong for a reason that is one field wide.
     */
    const filler = getRotationAbilities(character.className, character.spec).find(
      (ability) => ability.resource?.type === 'Energy' && ability.resource.cost > 0,
    )
    const fillerEnergyCost = filler?.resource?.cost ?? 0
    const landedShare = Math.max(0, fullTable.hit + fullTable.crit + fullTable.glance + fullTable.block)

    let sliceAndDice: ReturnType<typeof estimateSliceAndDice> | undefined
    // Adrenaline Rush doubles the regeneration for its share of the fight.
    const baseEnergyPerSecond = ENERGY_PER_SECOND * (1 + cooldowns.energyRegen)
    let energyPerSecond = baseEnergyPerSecond
    let combatPotencyEnergy = 0
    let sliceAndDiceSpeed = 1

    if (character.className === 'Rogue') {
      for (let pass = 0; pass < 3; pass += 1) {
        const speed =
          gearAttackSpeedMultiplier * flurrySpeedMultiplier(talents.flurryBonus, fullTable.crit) * sliceAndDiceSpeed
        const offHandSwings = dualWield && offHandItem?.weaponSpeed ? speed / offHandItem.weaponSpeed : 0
        combatPotencyEnergy = combatPotencyEnergyPerSecond(offHandSwings * landedShare, talents.offHandEnergyPerProc)
        energyPerSecond = baseEnergyPerSecond + combatPotencyEnergy

        sliceAndDice = estimateSliceAndDice({
          durationMultiplier: talents.sliceAndDiceDurationMultiplier,
          energyRefundPerFinisher: talents.finisherEnergyRefund,
          energyPerSecond,
          // Its own global cooldown is 1s and `IgnoreHaste`, so the budget is one per second minus
          // what the filler already spends.
          gcdBudgetPerSecond: Math.max(0, 1 - (fillerEnergyCost > 0 ? energyPerSecond / fillerEnergyCost : 0)),
          comboPointsPerSecond:
            fillerEnergyCost > 0 ? (energyPerSecond / fillerEnergyCost) * (filler?.comboPointsPerUse ?? 0) : 0,
        })
        sliceAndDiceSpeed = sliceAndDice.speedMultiplier
      }
      if (sliceAndDice) {
        sliceAndDiceReport = {
          uptime: sliceAndDice.uptime,
          durationSeconds: sliceAndDice.durationSeconds,
          combatPotencyEnergy,
        }
      }

      /*
       * **Poisons, which are the first thing on this path that is neither physical nor a swing.**
       *
       * They roll on the spell table — `OutcomeFuncMagicHitAndCrit` upstream, not the melee one — so
       * they use spell hit, which a rogue has almost none of, and Master Poisoner exists precisely to
       * close that. And they are **Nature damage**, so they join `unmitigatedDps` rather than taking
       * armour, the same route Retribution's seals established.
       */
      const poisonSpeed =
        gearAttackSpeedMultiplier * flurrySpeedMultiplier(talents.flurryBonus, fullTable.crit) * sliceAndDiceSpeed
      roguePoisons = estimateRoguePoisons({
        mainHandSwingsPerSecond:
          mainHandItem?.weaponSpeed ? (poisonSpeed / mainHandItem.weaponSpeed) * landedShare : 0,
        offHandSwingsPerSecond:
          dualWield && offHandItem?.weaponSpeed ? (poisonSpeed / offHandItem.weaponSpeed) * landedShare : 0,
        spellHitChance: computeSpellHitChance(
          target.level - PLAYER_LEVEL,
          ratingToFraction(stats.spellHitRating, RATING_PER_PERCENT.spellHit) + talents.poisonSpellHitChance,
        ),
        spellCritChance: computeSpellCritChance(ratingToFraction(stats.spellCritRating, RATING_PER_PERCENT.spellCrit)),
        spellCritMultiplier: SPELL_CRIT_DAMAGE_MULTIPLIER,
        bonusProcChance: talents.poisonProcChance,
        damageMultiplier: talents.poisonDamageMultiplier,
      })
    }

    /*
     * **Feral's bleeds, which ignore armour on their ticks and not on Rake's opener.**
     *
     * They are maintained rather than spammed — one cast per duration, because refreshing a bleed
     * early throws the remainder away — and the energy they take is subtracted from the filler's
     * budget rather than assumed free. That is the trade `docs/design/ROTATION-SCOPE.md` warns about made
     * explicit: what makes these worth it where Mangle was not is that Shred loses a quarter to
     * armour and a bleed tick loses none.
     */
    if (usesCatFormWeapon(character.className, character.spec)) {
      const bleedCombo = fillerEnergyCost > 0 ? (ENERGY_PER_SECOND / fillerEnergyCost) * (filler?.comboPointsPerUse ?? 0) : 0
      feralBleeds = estimateFeralBleeds({
        attackPower,
        specialAttackTableMultiplier:
          fullTable.hit + fullTable.block + fullTable.crit * MELEE_CRIT_DAMAGE_MULTIPLIER,
        armorMitigation,
        energyPerSecond: ENERGY_PER_SECOND,
        comboPointsPerSecond: bleedCombo,
        rakeCostReduction: talents.rakeEnergyCostReduction,
        bleedDamageTaken: debuffs.bleedDamageTaken,
      })
    }

    const attackSpeedMultiplier =
      gearAttackSpeedMultiplier * flurrySpeedMultiplier(talents.flurryBonus, fullTable.crit) * sliceAndDiceSpeed
    const glanceRange = computeGlanceDamageRange(skillDiff)
    const avgGlanceMultiplier = (glanceRange.low + glanceRange.high) / 2
    const effectiveMultiplier =
      (fullTable.hit + fullTable.block) * 1 + fullTable.crit * MELEE_CRIT_DAMAGE_MULTIPLIER + fullTable.glance * avgGlanceMultiplier

    const mainHandWeaponDps = weaponDiceToWhiteDps(mainHandItem?.weaponDamageMin, mainHandItem?.weaponDamageMax, mainHandItem?.weaponSpeed)
    const offHandWeaponDps = weaponDiceToWhiteDps(offHandItem?.weaponDamageMin, offHandItem?.weaponDamageMax, offHandItem?.weaponSpeed)
    const apDps = attackPowerToWhiteDps(attackPower)
    // Two-Handed Weapon Specialization is gated on actually holding one, exactly as upstream gates
    // it on HandType — a Fury warrior dual-wielding gets nothing from it.
    // The equipped item, not `mainHandItem` -- that may be the cat-form profile, which is a damage
    // profile rather than a real weapon. The talent gates on what is actually held.
    const twoHandedMultiplier = twoHanderOccupiesOffHand(gear['Main Hand']?.item) ? talents.twoHandedDamageMultiplier : 1
    const physicalMultiplier = talents.physicalDamageMultiplier * twoHandedMultiplier
    const mainHandDps = (mainHandWeaponDps + apDps) * effectiveMultiplier * attackSpeedMultiplier * physicalMultiplier
    const offHandDps = dualWield
      ? (offHandWeaponDps + apDps) * 0.5 * effectiveMultiplier * attackSpeedMultiplier * talents.offHandDamageMultiplier * physicalMultiplier
      : 0
    rawDps = mainHandDps + offHandDps
    whiteSources.push({ name: 'Melee main hand', raw: mainHandDps })
    if (offHandDps > 0) whiteSources.push({ name: 'Melee off hand', raw: offHandDps })

    /*
     * Rage income, from the same swings the white damage above is built on.
     *
     * Haste is not modelled for auto attacks anywhere in this file, so swings per second is simply
     * 1/speed and the weapon's base speed is also its real one — which happens to be exactly what
     * the hit-factor term wants, since that term does not scale with haste either.
     *
     * The damage fed in is **post-armor**, because wowsims generates rage from damage actually
     * dealt. Using the pre-mitigation figure would inflate rage income by the whole armor
     * reduction, about a third against a raid boss.
     */
    const outcomes = {
      miss: fullTable.miss,
      dodge: fullTable.dodge,
      parry: fullTable.parry,
      glance: fullTable.glance,
      block: fullTable.block,
      crit: fullTable.crit,
      hit: fullTable.hit,
    }
    const mainHandSpeed = mainHandItem?.weaponSpeed ?? 0
    // Hasted, because rage income scales with how often you swing. The hit-factor term below still
    // takes the *base* speed, which is the distinction `rageModel` was written to keep.
    const mainHandSwingsPerSecond = mainHandSpeed > 0 ? attackSpeedMultiplier / mainHandSpeed : 0
    /*
     * Two figures for the same swing, in two different units, and mixing them is the easy mistake:
     * rage is generated from damage *dealt*, so it needs the post-armor number, while every special's
     * DPS stays pre-armor here because `mitigatedDps` applies mitigation once at the end. Feeding the
     * post-armor figure to `displacedSwingDamage` would mitigate the displaced swing twice and make
     * the replacement look better than it is.
     */
    const mainHandSwingDamage = averageSwingDamage(mainHandItem, attackPower, false)

    /*
     * Windfury Weapon, which is most of what an Enhancement shaman does and reached nothing until
     * now — the spec's own ability notes said its damage "is dominated by Windfury Weapon procs on
     * white swings" while the model counted none of them.
     *
     * Gated on the class rather than the spec deliberately: Shaman's only Physical DPS spec is
     * Enhancement, so this branch is already the Enhancement branch, and naming the spec would add a
     * condition that cannot be false. Elemental and Restoration never reach here at all.
     *
     * **Assumed, and worth stating: the main hand carries Windfury.** That is what an Enhancement
     * shaman runs in Phase 2, but this app has no weapon-imbue slot to read, so it is a stated
     * convention rather than something the character told us. Flametongue on the off-hand is not
     * modelled, and upstream's higher 36% chance for *both* hands imbued is therefore not used.
     */
    if (character.className === 'Shaman' && mainHandItem) {
      /*
       * Landed, not swung. Upstream gates the proc on `Landed()`, so miss, dodge and parry cannot
       * roll it — while a glance and a block both can, which is why they are in this sum.
       */
      const landedFraction = fullTable.hit + fullTable.crit + fullTable.glance + fullTable.block

      /*
       * The extra attack swings the main hand with +475 attack power, and is a normal white attack:
       * it rolls the same table, glancing included. It does **not** take `attackSpeedMultiplier` —
       * haste already reached this through the proc rate, and applying it again would count it twice.
       */
      const damagePerExtraAttack =
        averageSwingDamage(mainHandItem, attackPower + WINDFURY_BONUS_ATTACK_POWER, false) *
        effectiveMultiplier *
        physicalMultiplier

      /*
       * The off hand carries Windfury too, which is what an Enhancement shaman runs and what the
       * reference parse shows — two `Windfury Attack` rows and no Flametongue. Its extra attacks are
       * ordinary off-hand swings, so they take the off-hand penalty and the off-hand talent
       * multiplier exactly as the white off-hand damage above does.
       */
      const offHandWindfuryDamage =
        dualWield && offHandItem
          ? averageSwingDamage(offHandItem, attackPower + WINDFURY_BONUS_ATTACK_POWER, false) *
            0.5 *
            talents.offHandDamageMultiplier *
            effectiveMultiplier *
            physicalMultiplier
          : 0

      windfury = estimateWindfury({
        mainHandSwingsPerSecond,
        offHandSwingsPerSecond: dualWield && offHandItem?.weaponSpeed ? attackSpeedMultiplier / offHandItem.weaponSpeed : 0,
        landedFraction,
        damagePerExtraAttack,
        damagePerOffHandExtraAttack: offHandWindfuryDamage,
      })

      rawDps += windfury.dps
      // Split by hand, because a log reports two Windfury rows and a reader comparing them wants the
      // same two here rather than one number they have to take apart.
      if (windfury.mainHandDps > 0) whiteSources.push({ name: 'Windfury main hand', raw: windfury.mainHandDps })
      if (windfury.offHandDps > 0) whiteSources.push({ name: 'Windfury off hand', raw: windfury.offHandDps })
    }

    /*
     * Retribution's Holy damage: the seal on every landed swing, and the judgement on its cooldown.
     *
     * Gated on the class rather than the spec for the same reason Windfury is: Retribution is the
     * only Paladin spec that reaches this branch, since Holy is a Healer and Protection a Tank.
     *
     * **Faction decides which seal, and the gap is enormous.** Seal of Blood is a Blood Elf spell, so
     * Horde only in Phase 2 — Judgement of Blood hits for 295-325 against Judgement of Command's
     * 68-73. Modelling one for both factions would have been wrong by a factor of four.
     */
    if (character.className === 'Paladin' && mainHandItem) {
      paladinHoly = estimatePaladinHolyDamage({
        faction: character.faction,
        mainHandSwingsPerSecond,
        landedFraction: fullTable.hit + fullTable.crit + fullTable.glance + fullTable.block,
        mainHandSwingDamage,
        spellPower: stats.spellPower,
        critChance: fullTable.crit,
      })
    }

    const mainHandRageInput = {
      damagePerLandedSwing: mainHandSwingDamage * (1 - armorMitigation),
      swingsPerSecond: mainHandSwingsPerSecond,
      baseSwingSpeed: mainHandSpeed,
      isOffHand: false,
      outcomes,
      glanceMultiplier: avgGlanceMultiplier,
      rageMultiplier: talents.rageGeneratedMultiplier,
    }

    let ragePerSecond = mainHandSwingsPerSecond > 0 ? ragePerSecondFromWeapon(mainHandRageInput) : 0

    if (dualWield && offHandItem?.weaponSpeed) {
      ragePerSecond += ragePerSecondFromWeapon({
        // An off-hand swing lands for half, and that halved figure is what generates rage.
        damagePerLandedSwing:
          averageSwingDamage(offHandItem, attackPower, false) * 0.5 * talents.offHandDamageMultiplier * (1 - armorMitigation),
        swingsPerSecond: attackSpeedMultiplier / offHandItem.weaponSpeed,
        baseSwingSpeed: offHandItem.weaponSpeed,
        isOffHand: true,
        outcomes,
        glanceMultiplier: avgGlanceMultiplier,
        rageMultiplier: talents.rageGeneratedMultiplier,
      })
    }

    /*
     * The three rage talents, and the reason this pass exists at all. Auto attacks alone fund about
     * 3.1 rage/sec against the 7.5 Bloodthirst and Whirlwind want, which is why the dump has never
     * been affordable.
     *
     * Endless Rage multiplies only the swing-derived income, because that is what it modifies -- it
     * raises rage generated *from damage dealt*, so a flat trickle and a proc that grants a fixed
     * rage point are outside it. Applying it to the total would silently inflate both.
     */
    ragePerSecond += talents.flatRagePerSecond + talents.rageProcsPerMinute / 60

    /*
     * Bloodrage is an ability rather than a talent — every warrior has it from level 10 — so it is
     * baseline income this model was simply missing, and it sits outside Endless Rage for the same
     * reason the flat trickle does: Endless Rage multiplies rage generated *from damage dealt*.
     */
    if (character.className === 'Warrior') ragePerSecond += bloodrageRagePerSecond()

    /*
     * Rage from damage taken. Zero unless the encounter says otherwise, because how much a melee
     * DPS takes is fight-specific and a default would be invented rather than measured. Endless
     * Rage does not apply: upstream's `OnSpellHitTaken` carries no rage multiplier.
     */
    ragePerSecond += rageFromDamageTaken(target.damageTakenPerSecond ?? 0)


    if (mainHandSwingsPerSecond > 0) {
      meleeContext = {
        ragePerSecond,
        mainHandSwingsPerSecond,
        energyPerSecond,
        ragePerMainHandSwing: rageFromOneSwing(mainHandRageInput),
        // Pre-armor, matching every other special's DPS, since mitigation is applied once at the end.
        displacedSwingDamage: mainHandSwingDamage * effectiveMultiplier,
      }
    }

    breakdown = [
      { label: 'Attack power', value: round(apDps) },
      { label: 'Weapon damage', value: round(mainHandWeaponDps + offHandWeaponDps) },
      { label: 'Hit chance', value: toPercent(fullTable.hit) },
      { label: 'Crit chance', value: toPercent(fullTable.crit) },
      { label: 'Miss chance', value: toPercent(fullTable.miss) },
      // Parry and block are zero for a melee DPS, who is behind the target, so this is the dodge row
      // alone. Kept as a sum rather than renamed to `fullTable.dodge` so that a future tank or
      // front-facing caller shows the right total without this line needing to change again.
      { label: 'Dodge chance', value: toPercent(fullTable.dodge + fullTable.parry) },
      { label: 'Glancing blow chance', value: toPercent(fullTable.glance) },
      { label: 'Armor mitigation', value: toPercent(armorMitigation) },
    ]
  }

  /*
   * Yellow (special) damage, layered on top of the white model above — for both paths now.
   *
   * The comment that stood here said the ranged special was excluded because "its sustained rate
   * depends on auto-shot weaving that isn't modelled". That was true when written and is the reason
   * this was worth doing: the weave is now two computable ceilings rather than an unknown, so
   * Steady Shot reaches all three hunter specs. See `computeUsageRate`'s weave branch.
   */
  const resolved = resolveRotation(
    character,
    gear,
    // The specials read melee attack power from here, so the target's share joins it.
    { ...stats, attackPower: stats.attackPower + debuffs.attackerAttackPower },
    skillDiff,
    missReduction,
    rawCritChance,
    meleeContext,
    talents,
    rangedContext,
  )
  // Mangle reaches Shred as well as the bleeds (wowsims' `shred.go`), and no other special.
  const rotation =
    debuffs.bleedDamageTaken === 1
      ? resolved
      : {
          ...resolved,
          specials: resolved.specials.map((special) =>
            special.name === 'Shred' ? { ...special, dps: special.dps * debuffs.bleedDamageTaken } : special,
          ),
        }
  const specialRawDps = rotation.specials.reduce((sum, entry) => sum + entry.dps, 0)

  /*
   * **Kill Command, whose gate is the owner's crit rate rather than its own cooldown.** Upstream
   * opens a 5-second window on any owner crit and fires the spell inside it, so the rate is the
   * cooldown plus the expected wait for the next crit rather than one per cooldown.
   *
   * The crits come from both ranged sources — the auto shot and Steady Shot — which is why this sits
   * after `resolveRotation` and reads the shot's own rate rather than guessing at it. A hunter with
   * nothing in the ranged slot fires neither, gets no crits, and correctly gets no Kill Command.
   */
  const petTalents = {
    damageMultiplier: talents.petDamageMultiplier,
    meleeSpeedMultiplier: talents.petMeleeSpeedMultiplier,
    focusRegenMultiplier: talents.petFocusRegenMultiplier,
    frenzyProcChance: talents.petFrenzyProcChance,
  }

  const killCommand = petContext
    ? estimateHunterPetKillCommand({
        petAttackPower: hunterPetAttackPower(stats.rangedAttackPower),
        specialAttackTableMultiplier: petContext.specialAttackTableMultiplier,
        ownerCritsPerSecond:
          (petContext.autoShotsPerSecond + rotation.specials.reduce((sum, entry) => sum + entry.usesPerSecond, 0)) *
          petContext.rangedCritChance,
        armorMitigation,
        talents: petTalents,
      })
    : undefined

  // And now the pet itself, which needs Kill Command's rate for Frenzy's proc chance.
  if (petContext) {
    hunterPet = estimateHunterPet({
      ownerRangedAttackPower: stats.rangedAttackPower,
      attackTableMultiplier: petContext.attackTableMultiplier,
      specialAttackTableMultiplier: petContext.specialAttackTableMultiplier,
      petCritChance: petContext.petCritChance,
      killCommandUsesPerSecond: killCommand?.usesPerSecond ?? 0,
      armorMitigation,
      talents: petTalents,
    })
  }

  /*
   * Armor reduces physical damage and nothing else, so the Holy total is added **after** mitigation
   * rather than inside it. Before Retribution's seals existed every damage source on this path was
   * physical and the distinction could not arise; folding Holy damage into `rawDps` would have
   * quietly shaved a third off it against a raid boss.
   */
  /*
   * `feralBleeds` has already applied armour to the one half that takes it — Rake's opener — so it
   * joins here rather than on the mitigated side. Sending it through the armour term again would
   * double-mitigate the opener and wrongly mitigate every tick.
   */
  /*
   * The two spell schools on this path take the target's debuffs on their school: a Rogue's poisons
   * are Nature and a Paladin's seal and judgement Holy, so Misery reaches both and Curse of the
   * Elements neither.
   */
  // A seal and a poison are spells to the boss, and its level resists part of them as it does a caster's.
  const resisted = partialResistFactor(target.level - PLAYER_LEVEL)
  const holyTaken = debuffs.schoolDamageTaken.Holy * resisted
  const natureTaken = debuffs.schoolDamageTaken.Nature * resisted
  // Blood Frenzy's physical damage taken reaches every physical source here: swings, specials, the
  // bleeds and the pets.
  const physicalTaken = debuffs.schoolDamageTaken.Physical
  const unmitigatedDps =
    (paladinHoly?.totalDps ?? 0) * holyTaken +
    (roguePoisons?.totalDps ?? 0) * natureTaken +
    (feralBleeds?.totalDps ?? 0) * physicalTaken
  /*
   * A buff damage multiplier scales everything, physical and Holy alike — Ferocious Inspiration is
   * "damage dealt", with no school attached — so it lands on the total rather than inside either half.
   */
  const damageMultiplier = 1 + buffs.damageMultiplier
  /*
   * The player's cooldowns: all of their damage (Avenging Wrath, The Beast Within) or the physical
   * part (Death Wish). Not the pet's, whose own is Bestial Wrath, which the Beast Within is not.
   */
  const ownMultiplier = damageMultiplier * (1 + cooldowns.damageMultiplier)
  const physicalCooldown = 1 + cooldowns.physicalDamageMultiplier
  // Orc Command multiplies the pet's damage on its own, as wowsims does (racialPetDamageMultiplier).
  const petMultiplier = damageMultiplier * (1 + cooldowns.petDamageMultiplier) * racialPetDamageMultiplier(character.race)
  const mitigatedDps =
    ((rawDps + specialRawDps) * (1 - armorMitigation) * physicalTaken * physicalCooldown +
      unmitigatedDps +
      (feralBleeds?.totalDps ?? 0) * physicalTaken * (physicalCooldown - 1)) *
      ownMultiplier +
    ((hunterPet?.dps ?? 0) + (killCommand?.dps ?? 0)) * physicalTaken * petMultiplier

  /*
   * The same total, itemised. Every physical source takes armour and the damage multiplier; the Holy
   * sources take only the multiplier, which is the one asymmetry in this list and the reason it is
   * built here rather than by scaling a flat list uniformly.
   *
   * A test asserts these sum to `mitigatedDps`. That is what makes the decomposition worth having:
   * a source dropped, double-counted, or mitigated on the wrong side of the armour term shows up as
   * a sum that no longer matches the answer, instead of as a plausible row nobody checks.
   */
  const physical = (raw: number) => raw * (1 - armorMitigation) * physicalTaken * physicalCooldown * ownMultiplier
  // Already mitigated by its own model, so it takes the damage multipliers and nothing else.
  const petDps = ((hunterPet?.dps ?? 0) + (killCommand?.dps ?? 0)) * physicalTaken * petMultiplier
  const sources: { name: string; dps: number }[] = [
    ...whiteSources.map((entry) => ({ name: entry.name, dps: physical(entry.raw) })),
    ...rotation.specials.map((special) => ({ name: special.name, dps: physical(special.dps) })),
  ]
  /*
   * The pet is split into its auto attack and each focus ability rather than reported as one row.
   *
   * That split is worth the extra rows because the two halves behave completely differently: the
   * white damage scales with the owner's ranged attack power, while Bite and Claw are flat rolls that
   * do not scale at all. One "Pet" line would hide a source that shrinks as a share of every upgrade
   * behind one that grows, and the whole point of this table is that a change shows up per source.
   */
  const petShare = physicalTaken * petMultiplier
  if (hunterPet && hunterPet.whiteDps > 0) sources.push({ name: 'Pet melee', dps: hunterPet.whiteDps * petShare })
  for (const ability of hunterPet?.abilities ?? []) {
    if (ability.dps > 0) sources.push({ name: `Pet ${ability.name}`, dps: ability.dps * petShare })
  }
  if (killCommand && killCommand.dps > 0) {
    sources.push({ name: `Pet ${HUNTER_PET_KILL_COMMAND.name}`, dps: killCommand.dps * petShare })
  }
  if (feralBleeds) {
    if (feralBleeds.rakeDps > 0) sources.push({ name: 'Rake', dps: feralBleeds.rakeDps * physicalTaken * physicalCooldown * ownMultiplier })
    if (feralBleeds.ripDps > 0) sources.push({ name: 'Rip', dps: feralBleeds.ripDps * physicalTaken * physicalCooldown * ownMultiplier })
  }
  if (roguePoisons) {
    if (roguePoisons.instantDps > 0) {
      sources.push({ name: 'Instant Poison', dps: roguePoisons.instantDps * natureTaken * ownMultiplier })
    }
    if (roguePoisons.deadlyDps > 0) {
      sources.push({ name: 'Deadly Poison', dps: roguePoisons.deadlyDps * natureTaken * ownMultiplier })
    }
  }
  if (paladinHoly) {
    sources.push({ name: paladinHoly.sealName, dps: paladinHoly.sealDps * holyTaken * ownMultiplier })
    sources.push({ name: paladinHoly.judgementName, dps: paladinHoly.judgementDps * holyTaken * ownMultiplier })
  }

  for (const entry of rotation.specials) {
    breakdown.push({ label: `${entry.name} DPS`, value: round(entry.dps * (1 - armorMitigation)) })
  }

  /*
   * Shown rather than kept internal: rage income is what decides whether the dump at the bottom of
   * the priority is worth anything, so a reader can see why it contributes what it does.
   *
   * **Gated on the spec actually having a rage-costed ability**, which it was not. Rage is derived
   * from swings for every melee spec because the arithmetic is the same, so the row appeared for a
   * Combat Rogue (4.1) and an Enhancement Shaman (3.9) — classes with no rage bar at all. The figure
   * was inert either way, since nothing in those rotations spends it, so this was a display bug
   * rather than a wrong number, and reads worse than one: a reader has no way to tell an inert row
   * from a meaningful one.
   */
  const spendsRage = getRotationAbilities(character.className, character.spec).some(
    (ability) => ability.resource?.type === 'Rage',
  )
  if (spendsRage && rotation.ragePerSecond !== undefined && rotation.ragePerSecond > 0) {
    breakdown.push({ label: 'Rage per second', value: round(rotation.ragePerSecond) })
  }

  /*
   * Slice and Dice as an uptime, and the energy that pays for it, for the same reason the pet's focus
   * income is shown: the buff is worth 30% melee speed and nothing else on screen would say where it
   * came from. The Combat Potency row is separate because it explains why the filler rate is what it
   * is — and because a rogue who has one talent and not the other should be able to see which.
   */
  if (feralBleeds && feralBleeds.totalDps > 0) {
    breakdown.push({ label: 'Rake uptime', value: toPercent(feralBleeds.rakeUptime) })
    breakdown.push({ label: 'Rip uptime', value: toPercent(feralBleeds.ripUptime) })
    breakdown.push({ label: 'Bleed energy per second', value: round(feralBleeds.energyPerSecond) })
  }
  if (roguePoisons && roguePoisons.totalDps > 0) {
    breakdown.push({ label: 'Deadly Poison stacks', value: round(roguePoisons.deadlyStacks) })
    breakdown.push({ label: 'Instant Poison procs per minute', value: round(roguePoisons.instantProcsPerSecond * 60) })
  }
  if (sliceAndDiceReport) {
    breakdown.push({ label: 'Slice and Dice uptime', value: toPercent(sliceAndDiceReport.uptime) })
    breakdown.push({ label: 'Slice and Dice duration', value: round(sliceAndDiceReport.durationSeconds) })
    if (sliceAndDiceReport.combatPotencyEnergy > 0) {
      breakdown.push({ label: 'Combat Potency energy per second', value: round(sliceAndDiceReport.combatPotencyEnergy) })
    }
  }

  /*
   * Named individually rather than as one "Holy damage" line, because which seal a paladin is running
   * is a faction fact a reader will want to see stated rather than inferred from a number.
   */
  if (hunterPet) {
    breakdown.push({ label: 'Pet DPS', value: round(petDps) })
    breakdown.push({ label: 'Pet attack power', value: round(hunterPet.attackPower) })
    /*
     * Shown for the same reason the hunter's own mana drain is: the ability rate is derived from
     * this number and is bounded by it rather than by the global cooldown, so a reader who wants to
     * know why Bite lands as rarely as it does needs the income in front of them.
     */
    if (hunterPet.abilityDps > 0) {
      breakdown.push({ label: 'Pet focus per second', value: round(hunterPet.focusPerSecond) })
      for (const ability of hunterPet.abilities) {
        breakdown.push({ label: `Pet ${ability.name} per minute`, value: round(ability.usesPerSecond * 60) })
      }
    }
    /*
     * Kill Command is reported by rate rather than folded into the focus rows, because it spends
     * neither focus nor the pet's global cooldown — it is the owner's mana and the owner's crits.
     * Showing it beside them without saying so would imply it competes with Bite and Claw.
     */
    if (killCommand && killCommand.dps > 0) {
      breakdown.push({
        label: `Pet ${HUNTER_PET_KILL_COMMAND.name} per minute`,
        value: round(killCommand.usesPerSecond * 60),
      })
    }
    /*
     * Frenzy as an uptime rather than a multiplier, because that is the number a reader can check
     * against a log. It reaches the auto attack alone — the abilities are focus-bound, not
     * speed-bound — so it is reported beside the pet rather than beside the shot rates.
     */
    if (hunterPet.frenzyMultiplier > 1) {
      const uptime = (hunterPet.frenzyMultiplier - 1) / (HUNTER_PET_FRENZY_HASTE - 1)
      breakdown.push({ label: 'Pet Frenzy uptime', value: toPercent(uptime) })
    }
  }

  if (paladinHoly && paladinHoly.totalDps > 0) {
    breakdown.push({ label: `${paladinHoly.sealName} DPS`, value: round(paladinHoly.sealDps) })
    breakdown.push({ label: `${paladinHoly.judgementName} DPS`, value: round(paladinHoly.judgementDps) })
  }

  /*
   * Windfury is folded into white damage rather than layered as a special, so without this row a
   * reader would see a shaman's total move with no line saying why.
   */
  if (windfury && windfury.dps > 0) {
    breakdown.push({ label: 'Windfury Weapon DPS', value: round(windfury.dps * (1 - armorMitigation)) })
    // Split by hand, because a log reports it that way and a reader comparing the two wants the
    // same shape rather than one number they have to take on trust.
    if (windfury.offHandDps > 0) {
      breakdown.push({ label: 'Windfury main hand DPS', value: round(windfury.mainHandDps * (1 - armorMitigation)) })
      breakdown.push({ label: 'Windfury off hand DPS', value: round(windfury.offHandDps * (1 - armorMitigation)) })
    }
    breakdown.push({ label: 'Windfury procs per minute', value: round(windfury.procsPerSecond * 60) })
  }

  /*
   * The same treatment for the other direction. `StatBlock` has no mana field, so the shot rate is
   * **not** capped by mana — which means the drain it assumes has to be visible rather than buried,
   * or the estimate would quietly assume infinite mana and say nothing about it. A hunter sustains
   * this with Aspect of the Viper, Judgement of Wisdom and potions, none of which are modelled here.
   */
  const manaPerSecond = (rotation.manaPerSecond ?? 0) + (killCommand?.ownerManaPerSecond ?? 0)
  if (manaPerSecond > 0) {
    breakdown.push({ label: 'Mana per second spent', value: round(manaPerSecond) })
  }

  // Only shown when there is any, so it does not add a permanent 0 row to every melee readout —
  // Phase 2 gear carries no melee haste at all.
  if (hasteFraction > 0) {
    breakdown.push({ label: 'Attack speed increase', value: toPercent(hasteFraction) })
  }

  const modelled = rotation.specials.map((entry) => `${entry.name} (${entry.explanation})`).join(', ')
  const gcdNote = rotation.contended
    ? ' A shared budget — the global cooldown, or energy — rather than their own cooldowns is what caps how often these can be used together.'
    : ''
  const excludedNote = rotation.excluded.length > 0 ? ` ${describeUnmodelledSpecials(character, rotation.excluded)}` : ''

  /*
   * The family is named rather than left implicit. Upstream reads it from a picker this app does not
   * have, and the eight families span 0.91 to 1.1 on damage dealt — so a reader running a Bear needs
   * to be told this number is not about their pet, rather than discovering it by disagreeing with it.
   */
  const petSummary = hunterPet
    ? ` The pet is counted as a second attacker, modelled as a ${HUNTER_PET_DEFAULT_FAMILY} — the damage families span 0.91 to 1.1 upstream and this app has no pet picker — and ${hunterPetUnmodelled({ killCommand: (killCommand?.dps ?? 0) > 0, frenzy: hunterPet.frenzyMultiplier > 1, bestialWrath: cooldowns.petDamageMultiplier > 0 })}`
    : ''

  const holySummary = paladinHoly
    ? ` ${paladinHoly.sealName} rides every landed swing and ${paladinHoly.judgementName} lands on its 10s cooldown; both are Holy, so armor does not reduce them. Which seal you get is decided by faction — Seal of Blood is Horde-only in Phase 2.`
    : ''

  const specialSummary =
    rotation.specials.length > 0
      ? ` Layered on top: ${modelled}, using the special-attack table (no glancing blows, and no dual-wield miss penalty).${gcdNote}${excludedNote}`
      : ` ${describeUnmodelledSpecials(character, rotation.excluded)}`

  return {
    role: 'Physical DPS',
    specNote: specNoteFor(character),
    unmodelledTalentNote,
    missingWeaponNote: describeMissingWeapon(character, gear),
    metricLabel: 'Estimated DPS',
    score: round(mitigatedDps),
    scoreExact: mitigatedDps,
    damageSources: toDamageSources(sources),
    summary: `White-damage attack-table estimate vs. a level ${target.level} target: weapon damage (where known) plus attack power, scaled by miss/dodge/glance/crit outcomes, then reduced by armor mitigation. Attacks are taken from behind the target, so parry and block cannot occur.${specialSummary}${holySummary}${petSummary}`,
    breakdown,
  }
}

/**
 * A caster spec that maintains several damage-over-time effects and fills the gaps with a nuke.
 *
 * **This is the multi-DoT shape `docs/design/ROTATION-SCOPE.md` filed under stage 3, and it turned out not to
 * need a timeline.** DoTs do not compete for a resource the way energy abilities do — they compete
 * for *globals*. A DoT refreshed on its own duration costs `gcd / duration` of every second and
 * returns `damagePerApplication / duration` of damage, both of which are closed-form. Whatever
 * fraction of the second the DoTs do not spend goes to the filler.
 *
 * Two mechanics decide whether the answer is right, and both are TBC-specific:
 *
 * **DoTs cannot crit in TBC.** Periodic damage rolls no crit at all without talents this app does
 * not model, so the crit multiplier applies to the filler and to nothing else. Applying it to the
 * DoTs would have inflated the largest share of an Affliction warlock's damage.
 *
 * **A DoT is applied once per duration, not once per cast.** `totalBaseAmount` is the whole DoT, so
 * dividing it by anything shorter than its duration delivers it more often than the game does — the
 * bug that made Affliction the one spec reading above what players parse.
 */
/** One application of a caster spell before crit: its direct part, its periodic total, and spell power on its coefficient. */
function abilityDamagePerCast(ability: SignatureAbility, spellPower: number) {
  const direct = ability.baseAmount ? (ability.baseAmount.min + ability.baseAmount.max) / 2 : 0
  return direct + (ability.periodic?.totalBaseAmount ?? 0) + spellPower * (ability.scaling.spellPowerCoefficient ?? 0)
}

/**
 * The impact of a spell with one, which crits where its ticks do not (2026-12-14): Immolate's 332
 * and its 0.2 of the coefficient. Before, a hybrid DoT never crit at all, which wowsims does not do:
 * its impact takes `OutcomeFuncMagicHitAndCrit`. Only a spell that records its per-tick coefficient
 * can be split, so one that does not keeps reading no crit.
 */
function impactDamage(ability: SignatureAbility, spellPower: number) {
  if (!ability.baseAmount || !ability.periodic || ability.scaling.spellPowerCoefficientPerTick === undefined) return 0
  return (ability.baseAmount.min + ability.baseAmount.max) / 2 + spellPower * impactCoefficient(ability)
}

function resolveCasterRotation(
  abilities: readonly SignatureAbility[],
  spellPower: number,
  /** Each spell's expected crit factor, 1 + crit chance × (crit multiplier - 1): talents make it per spell. */
  critFactor: (ability: SignatureAbility) => number,
  hastePercent: number,
  /** A warlock's mana, bought back with Life Tap (`lifeTap.ts`). Absent, mana is free. */
  mana?: ManaFromTaps,
): {
  dots: { name: string; dps: number }[]
  filler?: { name: string; dps: number; castsPerSecond: number }
  gcdShare: number
  tapShare: number
} {
  /*
   * **A channel is a filler, not a maintained DoT**, and `channeled` is what separates them. You
   * re-channel Mind Flay continuously in whatever globals are spare; you do not "keep it up" the way
   * Shadow Word: Pain is kept up. Counting it as a maintained DoT would credit its whole damage every
   * 3 seconds *and* charge 3 seconds of global for it, which is the same double-count in both
   * directions.
   */
  const dots = abilities.filter((ability) => ability.effectType === 'DoT' && ability.periodic && !ability.channeled)
  const channel = abilities.find((ability) => ability.channeled && ability.periodic)

  /*
   * A direct cast on a cooldown is pressed on cooldown, not used as filler — Mind Blast is the spike
   * a Shadow priest clips a channel to catch. It takes its own share of the globals, and what is left
   * after the DoTs and it goes to the filler.
   */
  const cooldowns = abilities.filter((ability) => ability.effectType === 'Direct Damage' && ability.cooldownSeconds)
  const filler = abilities.find((ability) => ability.effectType === 'Direct Damage' && !ability.cooldownSeconds) ?? channel

  let gcdShare = 0
  const resolved: { name: string; dps: number }[] = []

  for (const dot of dots) {
    const duration = dot.periodic!.durationSeconds
    if (duration <= 0) continue

    /*
     * A hybrid DoT lands part of its damage on impact — Immolate is 332 Fire immediately and 615 more
     * over 15 seconds — so `baseAmount` counts alongside the periodic total. Reading only the
     * periodic half would drop a third of that spell on the floor.
     */
    const perApplication =
      abilityDamagePerCast(dot, spellPower) + impactDamage(dot, spellPower) * (critFactor(dot) - 1)

    /*
     * The global a refresh costs, as a share of each second. An instant DoT costs its GCD; one with a
     * cast time costs the cast, since that is the longer of the two and is what the caster is
     * actually occupied for.
     */
    const occupies = Math.max(dot.gcdSeconds || 1.5, dot.castTimeSeconds) / (1 + hastePercent)
    gcdShare += occupies / duration

    resolved.push({ name: dot.name, dps: perApplication / duration })
  }

  /*
   * Cooldowns next, before the filler, because they take priority in the real rotation and the filler
   * is by definition what happens with the time nothing else wants.
   */
  const onCooldown: { name: string; dps: number }[] = []
  for (const ability of cooldowns) {
    const cooldown = ability.cooldownSeconds ?? 0
    if (cooldown <= 0) continue

    const occupies = Math.max(ability.gcdSeconds || 1.5, ability.castTimeSeconds) / (1 + hastePercent)
    gcdShare += occupies / cooldown

    const base = ability.baseAmount ? (ability.baseAmount.min + ability.baseAmount.max) / 2 : 0
    // Direct damage, so this one *does* crit — it is the only critable spell a Shadow priest has.
    const perCast = (base + spellPower * (ability.scaling.spellPowerCoefficient ?? 0)) * critFactor(ability)
    onCooldown.push({ name: ability.name, dps: perCast / cooldown })
  }

  if (!filler) return { dots: [...resolved, ...onCooldown], gcdShare, tapShare: 0 }

  /*
   * The filler gets whatever is left of the second. Clamped at zero because a spec whose DoTs alone
   * overrun the global budget has no room for one — that does not happen with these four, and a
   * negative cast rate would be worse than no filler at all.
   */
  const freeShare = Math.max(0, 1 - gcdShare)
  const castTime = Math.max(filler.castTimeSeconds, filler.gcdSeconds || 1.5) / (1 + hastePercent)
  // The mana the maintained spells spend each second, which the taps pay for along with the filler's.
  const fixedSpend =
    dots.reduce((sum, dot) => sum + manaCost(dot) / dot.periodic!.durationSeconds, 0) +
    cooldowns.reduce((sum, ability) => sum + (ability.cooldownSeconds ? manaCost(ability) / ability.cooldownSeconds : 0), 0)
  const { castsPerSecond, tapsPerSecond } = mana
    ? fillerCastsWithTaps(freeShare, castTime, manaCost(filler), fixedSpend, mana)
    : { castsPerSecond: castTime > 0 ? freeShare / castTime : 0, tapsPerSecond: 0 }

  /*
   * A channel delivers its `periodic` total over the channel; a hard cast delivers its `baseAmount`
   * in one lump. Both are "damage per cast" once you know which field to read.
   */
  const base = filler.periodic
    ? (filler.periodic.totalBaseAmount ?? 0)
    : filler.baseAmount
      ? (filler.baseAmount.min + filler.baseAmount.max) / 2
      : 0

  /*
   * **Crit reaches direct damage and nothing else.** TBC gives no crit to periodic damage, and a
   * channel is periodic — Mind Flay's ticks could not crit until a later expansion. So a Shadow
   * priest's filler is uncritable where an Affliction warlock's Shadow Bolt is not, and applying one
   * spec's rule to the other would have been wrong in whichever direction it was copied.
   */
  const critMultiplier = filler.effectType === 'Direct Damage' ? critFactor(filler) : 1
  const perCast = (base + spellPower * (filler.scaling.spellPowerCoefficient ?? 0)) * critMultiplier

  return {
    dots: [...resolved, ...onCooldown],
    filler: { name: filler.name, dps: perCast * castsPerSecond, castsPerSecond },
    gcdShare,
    tapShare: mana ? tapsPerSecond * mana.tapSeconds : 0,
  }
}

function manaCost(ability: SignatureAbility) {
  return ability.resource?.type === 'Mana' ? ability.resource.cost : 0
}

function calculateCasterDps(
  character: CharacterProfile,
  stats: StatBlock,
  target: SimulationTarget,
  debuffs: ReturnType<typeof aggregateTargetDebuffs>,
  talents: TalentModifiers = noTalentModifiers,
  unmodelledTalentNote?: string,
  buffs: ReturnType<typeof aggregateBuffEffects> = { hastePercent: 0, damageMultiplier: 0 },
  cooldowns: Required<CooldownEffect> = NO_COOLDOWNS,
  oneCharge: readonly OneChargeCooldown[] = [],
  /** The build's talents by id, for the ones that change particular spells (`spellTalents.ts`). */
  talentPoints: Readonly<Record<number, number>> = {},
): SimulationResult {
  // Bane, Shadow and Flame, Ruin and the rest: each spell as this build casts it.
  const talented = (ability: SignatureAbility) => talentedSpell(ability, character.className, talentPoints)
  const signature = getSignatureAbility(character.className, character.spec)
  const singleTalents = signature && isSpellCast(signature) ? talented(signature) : undefined
  const cast = resolveCastProfile(character, GENERIC_NUKE_CAST_TIME, singleTalents?.ability)
  // Arcane Power and the like, averaged: the caster's own, multiplied on the whole of their spells.
  const cooldownDamage = (1 + cooldowns.damageMultiplier) * (1 + cooldowns.spellDamageMultiplier)
  const levelDiff = target.level - PLAYER_LEVEL
  /*
   * Talent hit joins the *rating-derived* figure rather than the finished chance, because
   * `computeSpellHitChance` floors miss at 1% and talent hit has to sit on the same side of that
   * floor. Added to the result instead, a hit-capped caster would be pushed past 100%.
   */
  const hitFromGearAndTalents = ratingToFraction(stats.spellHitRating, RATING_PER_PERCENT.spellHit) + talents.spellHitChance
  // A spell's own hit talents (Arcane Focus, Shadow Focus, Elemental Precision) join it under the same floor.
  const hitChanceWith = (ownHit = 0) => computeSpellHitChance(levelDiff, hitFromGearAndTalents + ownHit)
  // The spell this spec is known by: what the single-cast path casts, and what the breakdown shows.
  const singleHitChance = hitChanceWith(singleTalents?.hitChance)
  const spellCritChance =
    computeSpellCritChance(ratingToFraction(stats.spellCritRating, RATING_PER_PERCENT.spellCrit) + talents.spellCritChance) +
    debuffs.spellCritTakenBonus
  /*
   * A school's own crit on top, Winter's Chill's Frost 10%, for the one spell the single-ability path
   * casts. The rotation path rolls one crit chance for every spell in it and does not take this; no
   * rotation casts Frost, so nothing is lost today.
   */
  const singleSchool = cast.ability?.spellSchool
  const singleCritChance = Math.min(
    1,
    spellCritChance + (singleSchool ? debuffs.schoolCritTaken[singleSchool] : 0) + (singleTalents?.critChance ?? 0),
  )
  const singleCritMultiplier = spellCritWorth(SPELL_CRIT_DAMAGE_MULTIPLIER, singleTalents)
  // Percentage haste from buffs is not rating and does not pass through the conversion: Bloodlust is
  // 30% of cast speed whatever the gear says, exactly as it is 30% of swing speed for a melee spec.
  // Icy Veins joins it the same way, averaged over its cooldown.
  const hastePercent = ratingToFraction(stats.spellHasteRating, RATING_PER_PERCENT.spellHaste) + buffs.hastePercent + cooldowns.castSpeed
  /*
   * Nature's Grace: every crit takes half a second off the next cast, and a spec that casts one spell
   * back to back spends each before it can earn another, so the average cast is that much shorter times
   * the chance to crit. No rotation below casts a spell that has it.
   */
  const savedByCrits = (singleTalents?.castTimeAfterCrit ?? 0) * singleHitChance * singleCritChance
  const effectiveCastTime = (cast.castTimeSeconds - savedByCrits) / (1 + hastePercent)
  // A warlock buys its mana back with Life Tap, a global each (`lifeTap.ts`); every other caster's is free.
  const mana: ManaFromTaps | undefined =
    character.className === 'Warlock'
      ? {
          manaPerTap: lifeTapMana(stats.spellPower, talentPoints[LIFE_TAP.improvedLifeTapTalentId] ?? 0),
          tapSeconds: Math.max(1, 1.5 / (1 + hastePercent)),
          regenPerSecond: stats.mp5 / 5,
        }
      : undefined
  const singleTaps =
    mana && cast.ability ? fillerCastsWithTaps(1, effectiveCastTime, manaCost(cast.ability), 0, mana) : undefined
  const castsPerSecond = singleTaps ? singleTaps.castsPerSecond : 1 / effectiveCastTime
  const damagePerCast = (cast.baseAmount + stats.spellPower * cast.coefficient) * talents.spellDamageMultiplier
  const expectedDamagePerCast = damagePerCast * (1 + singleCritChance * (singleCritMultiplier - 1))
  /*
   * A buff damage multiplier scales the finished figure. School-scoped ones are still refused —
   * Sanctity Aura is Holy only and a buff has no school field — so what lands is the school-agnostic
   * kind, which today is Ferocious Inspiration.
   */
  const singleAbilityDps = expectedDamagePerCast * singleHitChance * castsPerSecond * (1 + buffs.damageMultiplier) * cooldownDamage

  const breakdown: SimulationBreakdownEntry[] = [
    { label: 'Base damage per cast', value: round(cast.baseAmount) },
    { label: 'Spell power scaling', value: round(stats.spellPower * cast.coefficient * castsPerSecond) },
    { label: 'Spell hit chance', value: toPercent(singleHitChance) },
    { label: 'Spell crit chance', value: toPercent(singleCritChance) },
    { label: 'Casts per second', value: round(castsPerSecond) },
  ]

  /*
   * A spec that maintains several DoTs is a different calculation from one that repeats a nuke, and
   * the single-ability figure above is simply wrong for it — not imprecise. Where the ability data
   * describes a multi-spell rotation, that is what gets scored.
   */
  /*
   * **Demonic Sacrifice's bonus is gated on actually sacrificing**, not on owning the talent, which
   * is the same `DemonicSacrifice && SacrificeSummon` upstream writes. A Demonology warlock spends 41
   * points in the tree, owns the talent, and still keeps the Felguard — so it must not also collect
   * the +15%, which upstream's `else` makes impossible.
   *
   * Without this a Demonology warlock read 968 rather than 855, holding both halves of an either/or.
   * A measurement caught that, not a test.
   */
  const talentSchoolMultiplier = (school: SpellSchool) => {
    if (character.className === 'Warlock' && !sacrificesDemon(character.spec)) return 1
    return talents.schoolDamageMultipliers[school] ?? 1
  }
  /*
   * And the target's debuffs on that school, multiplied in rather than added: Curse of the Elements,
   * Misery, Shadow Weaving and Improved Scorch each reach their own schools and stack as wowsims
   * stacks them. A spell with no school takes none of them.
   */
  const schoolMultiplier = (school: SpellSchool) => talentSchoolMultiplier(school) * debuffs.schoolDamageTaken[school]

  const talentedRotation = getRotationAbilities(character.className, character.spec).map(talented)
  const rotationAbilities = talentedRotation.map((spell) => spell.ability)
  const talentsOn = (name: string) => talentedRotation.find((spell) => spell.ability.name === name)
  const hitOn = (name: string) => hitChanceWith(talentsOn(name)?.hitChance)
  const resistOn = (ability: SignatureAbility | undefined) => partialResistFactor(levelDiff, ability?.binary)
  /*
   * A rotation is "one or more maintained DoTs plus something else", not "two or more DoTs" — the
   * first version required two and quietly left Destruction on the single-ability path, where its one
   * maintained Immolate could not reach the estimate at all.
   */
  const maintainedDots = rotationAbilities.filter((ability) => ability.effectType === 'DoT' && !ability.channeled)
  const multiSpell = maintainedDots.length >= 1 && rotationAbilities.length > 1
  const rotation = multiSpell
    ? resolveCasterRotation(
        rotationAbilities,
        stats.spellPower,
        (ability) => {
          const spell = talentsOn(ability.name)
          const multiplier = spellCritWorth(SPELL_CRIT_DAMAGE_MULTIPLIER, spell)
          return 1 + Math.min(1, spellCritChance + (spell?.critChance ?? 0)) * (multiplier - 1)
        },
        hastePercent,
        mana,
      )
    : undefined

  /*
   * The single-ability path takes the same treatment, because a spec without a multi-spell rotation
   * still casts something with a school. Applied here rather than inside `damagePerCast` so the two
   * paths read the multiplier from one place.
   */
  const singleSchoolFactor =
    (singleSchool ? schoolMultiplier(singleSchool) : 1) *
    (singleTalents?.damageMultiplier ?? 1) *
    // Lightning Overload: a landed bolt's free copy, which has to land as well.
    (1 + singleHitChance * (singleTalents?.freeCopy ?? 0)) *
    resistOn(cast.ability)
  let dps = singleAbilityDps * singleSchoolFactor
  let casterSources: { name: string; dps: number }[] = [{ name: cast.label, dps }]

  /*
   * **The one-charge cooldowns** (`oneChargeCooldowns`), each priced as one better cast per cycle and
   * added to the spell it is spent on: Combustion, Elemental Mastery, Nature's Swiftness and Presence of Mind on the spec's
   * own cast here, Inner Focus and Amplify Curse on a rotation spell below. The global a charge's cast
   * takes is hasted and floored at one second, as wowsims floors it (`GCDMin`).
   */
  const gcdSeconds = Math.max(1, 1.5 / (1 + hastePercent))
  const chargedNames: string[] = []
  const chargeBreakdown: SimulationBreakdownEntry[] = []
  const chargeOn = new Map<string, number>()
  const addCharge = (cooldown: OneChargeCooldown, on: string, gain: { damage: number; cycleSeconds: number }) => {
    const perSecond = gain.cycleSeconds > 0 ? gain.damage / gain.cycleSeconds : 0
    chargeOn.set(on, (chargeOn.get(on) ?? 0) + perSecond)
    chargedNames.push(cooldown.name)
    chargeBreakdown.push({ label: `${cooldown.name} DPS, once per ${Math.round(gain.cycleSeconds)}s on ${on}`, value: round(perSecond) })
  }
  const takesCharge = (cooldown: OneChargeCooldown, school: SpellSchool | undefined) =>
    !cooldown.schools || (school !== undefined && cooldown.schools.includes(school))

  if (!rotation && cast.ability?.effectType === 'Direct Damage') {
    for (const cooldown of oneCharge) {
      if (cooldown.spentOn || !takesCharge(cooldown, singleSchool)) continue
      // Presence of Mind takes a spell under ten seconds' cast, and an instant has nothing to save.
      if (cooldown.effect.kind === 'instantCast' && !(cast.castTimeSeconds > 0 && cast.castTimeSeconds < 10)) continue
      addCharge(
        cooldown,
        cast.label,
        oneChargeGain(cooldown, {
          hitDamage: damagePerCast * (1 + buffs.damageMultiplier) * cooldownDamage * singleSchoolFactor,
          critChance: singleCritChance,
          hitChance: singleHitChance,
          critMultiplier: singleCritMultiplier,
          castSeconds: effectiveCastTime,
          gcdSeconds,
          streamDps: singleAbilityDps * singleSchoolFactor,
        }),
      )
    }
    const charged = chargeOn.get(cast.label) ?? 0
    dps += charged
    casterSources = [{ name: cast.label, dps }]
  }

  if (rotation) {
    const shared = talents.spellDamageMultiplier * (1 + buffs.damageMultiplier) * cooldownDamage
    /*
     * **School-scoped multipliers, applied per spell rather than to the total** — which is the whole
     * point of `spellSchool` existing. Demonic Sacrifice grants 15% to Shadow or to Fire, and folding
     * it into `shared` would hand it to every spell a spec casts regardless of school. That happens
     * to give the same answer for Affliction and Destruction today, because each casts one school
     * only, and would stop the moment a spec mixed two.
     */
    const schoolFactor = (name: string) => {
      const spell = talentsOn(name)
      const school = spell?.ability.spellSchool
      // And the spell's own talents (Shadow Mastery, Contagion, Emberstorm), and what the boss's level resists of it.
      return (
        (school ? schoolMultiplier(school) : 1) *
        (spell?.damageMultiplier ?? 1) *
        (1 + hitOn(name) * (spell?.freeCopy ?? 0)) *
        resistOn(spell?.ability)
      )
    }
    const dotDps =
      rotation.dots.reduce((sum, dot) => sum + dot.dps * schoolFactor(dot.name) * hitOn(dot.name), 0) * shared
    const fillerDps =
      (rotation.filler ? rotation.filler.dps * schoolFactor(rotation.filler.name) * hitOn(rotation.filler.name) : 0) * shared

    // The charges spent on one spell of the rotation: Inner Focus before Mind Blast, Amplify Curse before Curse of Agony.
    for (const cooldown of oneCharge) {
      const ability = cooldown.spentOn ? rotationAbilities.find((entry) => entry.name === cooldown.spentOn) : undefined
      if (!ability || !takesCharge(cooldown, ability.spellSchool)) continue
      addCharge(
        cooldown,
        ability.name,
        oneChargeGain(cooldown, {
          hitDamage: abilityDamagePerCast(ability, stats.spellPower) * schoolFactor(ability.name) * shared,
          // Periodic damage does not crit in TBC, so a charge on a DoT reads no crit.
          critChance:
            ability.effectType === 'Direct Damage' ? Math.min(1, spellCritChance + (talentsOn(ability.name)?.critChance ?? 0)) : 0,
          hitChance: hitOn(ability.name),
          critMultiplier: spellCritWorth(SPELL_CRIT_DAMAGE_MULTIPLIER, talentsOn(ability.name)),
          castSeconds: Math.max(ability.gcdSeconds || 1.5, ability.castTimeSeconds) / (1 + hastePercent),
          gcdSeconds,
          streamDps: 0,
        }),
      )
    }
    const charged = (name: string) => chargeOn.get(name) ?? 0
    dps = dotDps + fillerDps + [...chargeOn.values()].reduce((sum, value) => sum + value, 0)

    /*
     * Every spell in the rotation, itemised. The caster path is the easy half of this: the resolver
     * already returns each DoT and the filler separately, so the decomposition is the same numbers
     * the total is built from rather than a second derivation.
     */
    casterSources = [
      ...rotation.dots.map((dot) => ({
        name: dot.name,
        dps: dot.dps * schoolFactor(dot.name) * hitOn(dot.name) * shared + charged(dot.name),
      })),
      ...(rotation.filler ? [{ name: rotation.filler.name, dps: fillerDps + charged(rotation.filler.name) }] : []),
    ]

    for (const dot of rotation.dots) {
      breakdown.push({
        label: `${dot.name} DPS`,
        value: round(dot.dps * schoolFactor(dot.name) * hitOn(dot.name) * shared + charged(dot.name)),
      })
    }
    if (rotation.filler) {
      breakdown.push({ label: `${rotation.filler.name} DPS`, value: round(fillerDps + charged(rotation.filler.name)) })
      breakdown.push({ label: `${rotation.filler.name} casts per second`, value: round(rotation.filler.castsPerSecond) })
    }
    breakdown.push({ label: 'Globals spent refreshing DoTs', value: toPercent(rotation.gcdShare) })
    if (rotation.tapShare > 0) breakdown.push({ label: 'Time spent on Life Tap', value: toPercent(rotation.tapShare) })
  }
  if (!rotation && mana && singleTaps && singleTaps.tapsPerSecond > 0) {
    breakdown.push({ label: 'Time spent on Life Tap', value: toPercent(singleTaps.tapsPerSecond * mana.tapSeconds) })
  }
  breakdown.push(...chargeBreakdown)

  /*
   * **The demon, and this is the plumbing the caster path did not have** — exactly as
   * `calculatePhysicalDps` had no pet concept before the hunter needed one. A demon is a second
   * actor with its own weapon, attack table and attack power, none of which a cast profile can hold.
   *
   * **Only Demonology gets one, and upstream's own branch is why.** A warlock either keeps the demon
   * or sacrifices it for a school-scoped damage multiplier, never both; Affliction and Destruction
   * take the sacrifice, whose multiplier `talentSchoolMultiplier` applies to their spells' school.
   * Summon Felguard is the 41-point Demonology talent, so for that spec the demon *is* the spec.
   */
  let warlockPet: ReturnType<typeof estimateWarlockPet> | undefined
  if (character.className === 'Warlock' && character.spec === 'Demonology') {
    /*
     * Its own table, on its own crit. A demon inherits spell power and turns it into attack power;
     * it inherits none of the owner's crit, so reading the warlock's would overstate it badly — the
     * same mistake the hunter pet's table exists to avoid.
     */
    const demonTable = buildWhiteAttackTable({
      skillDiff: computeSkillDiff(target.level),
      dualWield: false,
      expertiseSkillPoints: 0,
      missReduction: 0,
      rawCritChance: felguardCritChance() + talents.demonCritChance,
      attacksFromBehind: true,
    })
    const demonGlance = computeGlanceDamageRange(computeSkillDiff(target.level))
    warlockPet = estimateWarlockPet({
      ownerSpellPower: stats.spellPower,
      attackTableMultiplier:
        demonTable.hit +
        demonTable.block +
        demonTable.crit * MELEE_CRIT_DAMAGE_MULTIPLIER +
        demonTable.glance * ((demonGlance.low + demonGlance.high) / 2),
      armorMitigation: computeArmorMitigation(target.armor, PLAYER_LEVEL),
      talents: { damageMultiplier: talents.demonDamageMultiplier, critChance: talents.demonCritChance },
    })

    if (warlockPet.dps > 0) {
      // The Felguard's axe is physical, so Blood Frenzy reaches it as it reaches a Warrior's.
      const felguardDps =
        warlockPet.dps * debuffs.schoolDamageTaken.Physical * (1 + buffs.damageMultiplier) * racialPetDamageMultiplier(character.race)
      dps += felguardDps
      casterSources = [...casterSources, { name: 'Felguard', dps: felguardDps }]
      breakdown.push({ label: 'Felguard DPS', value: round(felguardDps) })
      breakdown.push({ label: 'Felguard attack power', value: round(warlockPet.attackPower) })
    }
  }

  const demonSummary = warlockPet
    ? ` A Felguard is counted as a second attacker, scaling off 57% of your spell power rather than any attack power you have, and ${WARLOCK_PET_UNMODELLED}`
    : ''

  const rotationSummary = rotation
    ? ` ${rotation.dots.length} damage-over-time effects maintained on their own durations, costing ${toPercent(rotation.gcdShare)}% of the globals, with ${rotation.filler?.name ?? 'nothing'} filling the rest. **DoTs do not crit in TBC**, so the crit multiplier reaches the filler only.`
    : ''

  const chargeSummary = chargedNames.length
    ? ` ${inWords(chargedNames)} ${chargedNames.length > 1 ? 'are each' : 'is'} priced as one better cast each time ${chargedNames.length > 1 ? 'they come' : 'it comes'} off cooldown.`
    : ''

  const summary = cast.ability
    ? `Spell hit/crit table vs. a level ${target.level} target using TBC rating conversions, modeling ${cast.label} at its real ${cast.castTimeSeconds}s cast, ${round(cast.baseAmount)} base damage, and ${cast.coefficient} spell-power coefficient.${rotationSummary || " Single-ability approximation: procs and multi-spell rotation priority aren't modeled, and timed cooldowns are averaged over their cooldown."}${chargeSummary}${demonSummary}`
    : `Spell hit/crit table vs. a level ${target.level} target using TBC rating conversions, assuming a ${cast.label}. Scales from spell power only — this spec has no modeled signature cast.${demonSummary}`


  return {
    role: 'Caster DPS',
    specNote: specNoteFor(character),
    unmodelledTalentNote,
    metricLabel: 'Estimated DPS',
    score: round(dps),
    scoreExact: dps,
    damageSources: toDamageSources(casterSources),
    summary,
    breakdown,
  }
}

function calculateHealing(
  character: CharacterProfile,
  stats: StatBlock,
  talents: TalentModifiers = noTalentModifiers,
  unmodelledTalentNote?: string,
): SimulationResult {
  const cast = resolveCastProfile(character, GENERIC_HEAL_CAST_TIME)
  const hastePercent = ratingToFraction(stats.spellHasteRating, RATING_PER_PERCENT.spellHaste)
  const effectiveCastTime = cast.castTimeSeconds / (1 + hastePercent)
  const castsPerSecond = 1 / effectiveCastTime
  const critChance = computeSpellCritChance(
    ratingToFraction(stats.spellCritRating, RATING_PER_PERCENT.spellCrit) + talents.spellCritChance,
  )
  const healPerCast = cast.baseAmount + stats.healingPower * cast.coefficient
  const expectedHealPerCast = healPerCast * (1 + critChance * (SPELL_CRIT_DAMAGE_MULTIPLIER - 1))
  const hps = expectedHealPerCast * castsPerSecond

  const breakdown: SimulationBreakdownEntry[] = [
    { label: 'Base healing per cast', value: round(cast.baseAmount) },
    { label: 'Healing power scaling', value: round(stats.healingPower * cast.coefficient * castsPerSecond) },
    { label: 'Crit chance', value: toPercent(critChance) },
    { label: 'Casts per second', value: round(castsPerSecond) },
    { label: 'MP5', value: stats.mp5 },
  ]

  /*
   * The mana term. This estimate used to have none at all — a healer casting forever — which is the
   * single largest reason the Simulation tab is hidden.
   *
   * The deficit is reported rather than used to throttle the headline. Both a healer who casts flat
   * out until empty and one who paces to the sustainable rate are real, and picking one silently
   * would replace an overstated number with a differently wrong one. What was actually missing was
   * any statement that the rate costs more than it earns, and by how much.
   */
  const manaCost = cast.ability?.resource?.type === 'Mana' ? cast.ability.resource.cost : 0
  const mana =
    manaCost > 0
      ? computeManaBudget({
          manaCostPerCast: manaCost,
          castsPerSecond,
          healPerCast: expectedHealPerCast,
          mp5: stats.mp5,
          spirit: stats.spirit,
          intellect: stats.intellect,
          spiritRegenWhileCasting: talents.spiritRegenWhileCasting,
        })
      : undefined

  if (mana) {
    breakdown.push(
      { label: 'Mana per second spent', value: round(mana.spentPerSecond) },
      { label: 'Mana per second regained', value: round(mana.regenPerSecond) },
      { label: 'Healing per point of mana', value: round(mana.healingPerMana) },
      { label: 'Share of this rate regen can fund', value: toPercent(mana.sustainableFraction) },
    )
  }

  /*
   * Spirit's worth is a fact about the *build*, not about the app, and that is the whole reason this
   * sentence is computed rather than written. It used to say Spirit "prices near zero here" because
   * Meditation and its equivalents "are not modelled" — true when written, false the moment they
   * were, and precisely the rot this repo keeps finding. Now it reports which case the player is in.
   */
  const spiritNote = mana
    ? mana.spiritRegenPerSecond > 0
      ? ` Meditation and its equivalents keep ${toPercent(talents.spiritRegenWhileCasting)}% of Spirit regen running while casting, worth ${round(mana.spiritRegenPerSecond)} mana/sec of the figure above.`
      : ' With no points in Meditation or its equivalents, none of your Spirit regen continues while casting, so MP5 is the whole of it and Spirit is worth nothing to this number — real TBC, not a gap in the model.'
    : ''

  const manaNote = mana
    ? mana.deficitPerSecond > 0
      ? ` **This rate is not sustainable.** ${cast.label} costs ${manaCost} mana and at ${round(castsPerSecond)} casts/sec that is ${round(mana.spentPerSecond)} mana/sec against ${round(mana.regenPerSecond)} regained — a shortfall of ${round(mana.deficitPerSecond)}/sec, so regen alone funds ${toPercent(mana.sustainableFraction)}% of it.${spiritNote} How long you last before running dry is deliberately not given — that needs a mana pool, and class base mana is not in the pinned source.`
      : ` At ${round(castsPerSecond)} casts/sec this costs ${round(mana.spentPerSecond)} mana/sec against ${round(mana.regenPerSecond)} regained, so it is sustainable indefinitely.${spiritNote}`
    : ' Mana is not modelled for this spec — its signature ability records no mana cost.'

  const summary = cast.ability
    ? `Heal crit/haste estimate modeling ${cast.label} at its real ${cast.castTimeSeconds}s cast, ${round(cast.baseAmount)} base healing, and ${cast.coefficient} healing coefficient. Single-ability approximation — no downranking, HoT overlap, or triage decisions.${manaNote}`
    : `Heal crit/haste estimate assuming a ${cast.label}. Scales from healing power only — this spec has no modeled signature cast.`

  return {
    role: 'Healer',
    specNote: specNoteFor(character),
    unmodelledTalentNote,
    metricLabel: 'Estimated Healing',
    score: round(hps),
    scoreExact: hps,
    summary,
    breakdown,
  }
}

/** Sourced from wowsims/tbc: `CanParry` is set unconditionally for these four and never for Druid, Mage, Priest or Warlock. Shaman gets it only from the Enhancement talent Spirit Weapons, which this project does not model. */
const PARRY_CAPABLE_CLASSES: ReadonlySet<TbcClass> = new Set<TbcClass>(['Warrior', 'Paladin', 'Rogue', 'Hunter'])

/**
 * Agility for +1% dodge at level 70. Only the three classes TBC actually tanks with have an
 * Agility-to-dodge dependency in wowsims at all; Rogue, Hunter and Shaman are absent rather than
 * guessed at.
 *
 * **Druid is not reachable today.** `roleForSpec` maps only Protection Warrior and Protection
 * Paladin to Tank, so no Druid spec reaches this calculation — the entry is here because the value
 * is sourced and it goes live unchanged when the Feral bear/cat split lands. Note also that Druids
 * cannot parry in any form, including Dire Bear, which `PARRY_CAPABLE_CLASSES` already handles.
 */
const AGILITY_PER_PERCENT_DODGE: Partial<Record<TbcClass, number>> = {
  Warrior: 30,
  Paladin: 25,
  Druid: 14.7059,
}

function calculateTankSurvivability(
  character: CharacterProfile,
  gear: EquippedGear,
  stats: StatBlock,
  target: SimulationTarget,
  talents: TalentModifiers = noTalentModifiers,
  unmodelledTalentNote?: string,
): SimulationResult {
  const baseline = buildDefenderAvoidanceBaseline(target.level)
  /*
   * Anticipation is added as **skill points**, alongside the figure derived from rating, for the same
   * reason `expertiseSkillPoints` is: upstream grants it in points and the table converts rating to
   * points anyway. It is much the most valuable of the three tank talents modelled, because a single
   * Defense skill point moves miss, dodge, parry, block *and* the boss's crit chance at once — which
   * is exactly why it is added here, before `fromDefense` is derived, rather than to one term.
   */
  const defenseSkillPoints = stats.defenseRating / DEFENSE_RATING_PER_SKILL_POINT + talents.defenseSkillPoints
  // One Defense Skill point moves each outcome by the same 0.04%, so this is added to every
  // avoidance term separately rather than summed once and scaled. The old code multiplied a single
  // combined bonus by 3, which happened to land near the right total while making the per-outcome
  // rows below meaningless.
  const fromDefense = defenseSkillPoints * AVOIDANCE_PER_DEFENSE_SKILL_POINT

  const agilityPerPercentDodge = AGILITY_PER_PERCENT_DODGE[character.className]
  const dodgeFromAgility = agilityPerPercentDodge ? stats.agility / agilityPerPercentDodge / 100 : 0
  const dodgeChance = Math.max(
    0,
    dodgeFromAgility + baseline.dodgeLevelPenalty + ratingToFraction(stats.dodgeRating, RATING_PER_PERCENT.dodge) + fromDefense,
  )

  const canParry = PARRY_CAPABLE_CLASSES.has(character.className)
  const parryChance = canParry
    ? Math.max(0, baseline.parry + ratingToFraction(stats.parryRating, RATING_PER_PERCENT.parry) + fromDefense + talents.parryChance)
    : 0

  /*
   * Block is unavailable without a shield no matter how much block rating is stacked — and Shield
   * Specialization is inside that gate deliberately. A Protection Warrior who unequips the shield
   * loses the talent's benefit too, which is what the game does and what the surrounding rule
   * already encodes for rating.
   */
  const hasShield = gear['Off Hand']?.item.weaponType === 'Shield'
  const blockChance = hasShield
    ? Math.max(0, baseline.block + ratingToFraction(stats.blockRating, RATING_PER_PERCENT.block) + fromDefense + talents.blockChance)
    : 0

  // A swing that misses is avoided damage exactly as a dodge is, so it belongs in the total. The
  // previous model left it out entirely.
  const missChance = Math.max(0, baseline.miss + fromDefense)

  // Defense Skill and resilience both eat into the boss's crit; neither touches crushing blows.
  const bossCritChance = Math.max(
    0,
    computeAttackerBaseCritChance(target.level) -
      fromDefense -
      ratingToFraction(stats.resilienceRating, RATING_PER_PERCENT.resilience),
  )
  const canBeCrushed = target.level - PLAYER_LEVEL >= CRUSHING_BLOW_LEVEL_GAP

  // Resolved as one ordered roll rather than summed. Summing let the parts total more than a single
  // swing can actually produce, and hid the fact that piling on avoidance is what pushes crushing
  // blows off the bottom of the table.
  const table = buildIncomingAttackTable({
    missChance,
    dodgeChance,
    parryChance,
    blockChance,
    critChance: bossCritChance,
    crushChance: canBeCrushed ? CRUSHING_BLOW_CHANCE : 0,
  })

  const totalAvoidance = table.miss + table.dodge + table.parry + table.block

  const armorMitigation = computeArmorMitigation(stats.armor, target.level)
  const critTakenReduction = toPercent(defenseSkillPoints * AVOIDANCE_PER_DEFENSE_SKILL_POINT)

  // What an average swing actually lands for, relative to an unmitigated hit. A blocked swing still
  // connects — block reduces it by a flat block value rather than a fraction — so it counts here as
  // a full hit, which makes this a slight overestimate for a shield tank.
  const damagePerSwing =
    (table.hit +
      table.block +
      table.crit * MELEE_CRIT_DAMAGE_MULTIPLIER +
      table.crush * CRUSHING_BLOW_DAMAGE_MULTIPLIER) *
    (1 - armorMitigation)

  const breakdown: SimulationBreakdownEntry[] = [
    { label: 'Total avoidance', value: toPercent(totalAvoidance) },
    { label: 'Dodge', value: toPercent(table.dodge) },
    { label: canParry ? 'Parry' : 'Parry (this class cannot parry)', value: toPercent(table.parry) },
    { label: hasShield ? 'Block' : 'Block (no shield equipped)', value: toPercent(table.block) },
    { label: 'Boss miss chance', value: toPercent(table.miss) },
    { label: 'Crit taken', value: toPercent(table.crit) },
    { label: canBeCrushed ? 'Crushing blows taken' : 'Crushing blows (target too low to crush)', value: toPercent(table.crush) },
    { label: 'Armor mitigation', value: toPercent(armorMitigation) },
    { label: 'Damage taken per swing vs. unmitigated', value: toPercent(damagePerSwing) },
    { label: 'Health from Stamina', value: stats.stamina * HEALTH_PER_STAMINA },
    { label: 'Stamina', value: stats.stamina },
    { label: 'Block value', value: stats.blockValue },
    { label: 'Crit-taken reduction from Defense', value: critTakenReduction },
  ]

  /**
   * Effective Health: how much raw boss damage this character absorbs before dying, once avoidance,
   * block, armor and the severity of crits and crushes are all accounted for. Health divided by the
   * fraction of a swing that actually lands.
   *
   * This replaced a composite of `avoidance*2 + armor*1.5 + stamina*0.1`, whose weights were
   * invented. Effective Health is the metric TBC tanks were actually compared on, it has no free
   * parameters, and every tank stat earns its place in it rather than being assigned an importance.
   *
   * Two honest caveats. Classic Effective Health deliberately *excludes* avoidance, because avoidance
   * is random and does not save you from a burst sequence — including it here makes this an
   * average-case figure rather than a worst-case one, so it reads optimistic against exactly the
   * spike damage that kills tanks. And only Stamina-derived health is counted; a level 70's base
   * health is not modelled, which understates the absolute number and slightly overstates how much
   * each point of Stamina is worth.
   */
  const healthFromStamina = stats.stamina * HEALTH_PER_STAMINA
  const effectiveHealth = damagePerSwing > 0 ? healthFromStamina / damagePerSwing : healthFromStamina

  return {
    role: 'Tank',
    specNote: specNoteFor(character),
    unmodelledTalentNote,
    metricLabel: 'Effective Health',
    score: round(effectiveHealth),
    scoreExact: effectiveHealth,
    summary: `Effective Health — the raw boss damage you absorb before dying — against a level ${target.level} attacker. Swings resolve as one ordered roll (miss, dodge, parry, block, crit, crushing blow, hit) using the defender-side base chances, so a level gap lowers your avoidance rather than raising it, and crushing blows can only be pushed off the bottom of that table rather than reduced directly. Uncrittable still requires 490 total Defense Skill. Two caveats: avoidance is averaged in, where the classic metric excludes it because avoidance doesn't save you from a burst, so this reads optimistic against spike damage; and only Stamina-derived health is counted, since a level 70's base health isn't modelled.`,
    breakdown,
  }
}

/**
 * `talentPoints` reaches the simulation, and since 2026-08-20 the stat pipeline as well.
 *
 * It was confined here first on purpose — routing talents into `calculateStats` moves the
 * always-visible stat rail, every gear ranking and the upgrade finder at once — and widening it was
 * held back until the stat pipeline itself had been sourced rather than hand-written. The two are
 * now consistent by construction: the `stats` this function receives already carry the build, so the
 * estimate and the rail cannot disagree the way they did by design until then.
 *
 * What still stops here is everything that is **not** a stat — crit chance, hit chance, damage and
 * attack-speed multipliers, and the whole rage model. Those have no `StatBlock` field to land in,
 * which is the same reason `TalentModifiers` was never shaped like one.
 */
export function calculateSimulation(
  character: CharacterProfile,
  gear: EquippedGear,
  stats: StatBlock,
  role: CharacterRole,
  activeTargetDebuffIds: readonly string[] = [],
  target: SimulationTarget = defaultSimulationTarget,
  talentPoints: TalentPoints = {},
  /**
   * The same list `calculateStats` was given. Stats already arrive folded into `stats`; this is here
   * for the buff effects that are **not** stats — percentage haste and a damage multiplier — which
   * have no `StatBlock` field and so could not travel that way.
   */
  activeBuffIds: readonly string[] = [],
): SimulationResult {
  const debuffs = aggregateTargetDebuffs(activeTargetDebuffIds)
  // `talentEffects.json` covers all nine classes. A talent with no ingested effect derives the
  // identity modifiers, so an unmodelled one contributes nothing rather than a wrong answer, and the
  // ingest reports every talent group it refused and why.
  //
  // All four paths below receive this. The tank path reads Defense skill, parry and block chance from
  // it; Toughness and Vitality reach it through `stats` instead, and its note names both.
  const talents = deriveTalentModifiers(talentPoints)

  const talentNote = unmodelledTalentNoteFor(character, talentPoints, role)

  /*
   * Buff effects that are not stats. The healer and tank paths deliberately do not take them: this
   * project is for DPS, and wiring a damage multiplier into a survivability score would be a claim
   * nobody has checked.
   */
  const buffs = aggregateBuffEffects(activeBuffIds)
  // The character's own cooldowns, priced at duration ÷ cooldown (`classCooldowns.ts`). DPS paths only.
  const cooldowns = averagedCooldownEffect(character.className, character.spec, talentPoints, character.race)

  // And the one-charge ones (Combustion, Elemental Mastery, Nature's Swiftness, Presence of Mind, Inner Focus, Amplify Curse).
  const oneCharge = oneChargeCooldownsFor(character.className, talentPoints)

  if (role === 'Caster DPS')
    return calculateCasterDps(character, stats, target, debuffs, talents, talentNote, buffs, cooldowns, oneCharge, talentPoints)
  if (role === 'Healer') return calculateHealing(character, stats, talents, talentNote)
  if (role === 'Tank') return calculateTankSurvivability(character, gear, stats, target, talents, talentNote)
  return calculatePhysicalDps(character, gear, stats, target, debuffs, talents, talentNote, buffs, cooldowns)
}
