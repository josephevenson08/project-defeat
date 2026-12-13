import type { SpellSchool } from '../abilities/abilityTypes'
import type { TbcClass, TbcRace, TbcSpec } from '../character/characterTypes'
import { effectUptime } from './combatConstants'

/**
 * The timed damage cooldowns the DPS specs press, priced the way on-use trinkets already are: pressed
 * on cooldown, worth `duration ÷ cooldown` of their effect (`effectUptime`). The owner's call, 2026-11-02.
 *
 * **Why this rule and not a timeline.** The model has no fight clock, so a cooldown is either averaged
 * or left out, and leaving it out understates by the whole of it. Averaging is the same trade Bloodlust
 * and every on-use trinket already make. It is a **steady state**: a real fight of three to five minutes
 * presses each cooldown at the pull (wowsims does, `tryActivateHelper`), so a long cooldown is worth a
 * little more in a short fight than this gives it. Recklessness's 30 minutes is the extreme: once a
 * fight in practice, 0.8% here.
 *
 * Each figure is the tooltip's (nether.wowhead.com, the host the talent ingest reads), cross-checked
 * against wowsims/tbc @3301fca, sourced by the tbc-researcher on 2026-11-02. They agree on every value.
 *
 * **Timed buffs here; one-charge cooldowns below.** Combustion, Elemental Mastery, Nature's Swiftness,
 * Presence of Mind, Inner Focus and Amplify Curse are worth one better cast per use, not an uptime, and are priced that way in
 * `oneChargeCooldowns` (2026-12-12). Cold Blood and Shadowstep stay refused: the rogue estimate casts
 * none of the finishers Cold Blood is spent on, and pricing either puts Assassination or Subtlety above
 * its reference, a call for the owner. Pets whose damage is unread (Water Elemental, Fire
 * Elemental Totem, Force of Nature, Shadowfiend), Tiger's Fury (bound by energy, not its 1-second
 * cooldown) and Shamanistic Rage (no damage) are out.
 */
export type CooldownEffect = {
  /** All damage the player deals, as a fraction: Avenging Wrath's 0.3, The Beast Within's 0.1. Not a pet's. */
  damageMultiplier?: number
  /** Spell damage only: Arcane Power's 0.3. */
  spellDamageMultiplier?: number
  /** Physical damage only: Death Wish's 0.2. */
  physicalDamageMultiplier?: number
  /** Spell casting speed, as a fraction: Icy Veins' 0.2. */
  castSpeed?: number
  /** Ranged attack speed: Rapid Fire's 0.4. */
  rangedAttackSpeed?: number
  /** Melee attack speed: Blade Flurry's 0.2, its single-target half. */
  meleeAttackSpeed?: number
  /** Energy regeneration, as a fraction: Adrenaline Rush's 1.0 (double). */
  energyRegen?: number
  /** The pet's damage: Bestial Wrath's 0.5. */
  petDamageMultiplier?: number
  /** Melee and ranged crit chance: Recklessness's 1.0. */
  meleeCritChance?: number
}

export type ClassCooldown = {
  id: string
  name: string
  /** The spell id the values were read from. */
  spellId: number
  className: TbcClass
  /** Baseline cooldowns a spec presses, where the class's other specs do not. */
  specs?: readonly TbcSpec[]
  /** A talent cooldown applies only when the build has a point in it (Wowhead talent id). */
  talentId?: number
  durationSeconds: number
  cooldownSeconds: number
  /** A talent that shortens the cooldown, per rank: Rapid Killing's 60 seconds off Rapid Fire. */
  cooldownReduction?: { talentId: number; secondsPerRank: number }
  effect: CooldownEffect
  notes: string
}

export const classCooldowns: readonly ClassCooldown[] = [
  {
    id: 'arcane-power',
    name: 'Arcane Power',
    spellId: 12042,
    className: 'Mage',
    talentId: 87,
    durationSeconds: 15,
    cooldownSeconds: 180,
    effect: { spellDamageMultiplier: 0.3 },
    notes:
      'Tooltip: "your spells deal 30% more damage while costing 30% more mana". wowsims: `registerArcanePowerCD`, `DamageDealtMultiplier` and `CostMultiplier` ×1.3 for 15 s. The mana half is not priced: the caster estimates track no mana pool.',
  },
  {
    id: 'icy-veins',
    name: 'Icy Veins',
    spellId: 12472,
    className: 'Mage',
    talentId: 69,
    durationSeconds: 20,
    cooldownSeconds: 180,
    effect: { castSpeed: 0.2 },
    notes:
      'Tooltip: "increasing spell casting speed by 20%". wowsims: `registerIcyVeinsCD`, `MultiplyCastSpeed(1.2)` for 20 s. Cold Snap resets it for a Frost Mage; that extra use is not priced.',
  },
  {
    id: 'rapid-fire',
    name: 'Rapid Fire',
    spellId: 3045,
    className: 'Hunter',
    durationSeconds: 15,
    cooldownSeconds: 300,
    cooldownReduction: { talentId: 1819, secondsPerRank: 60 },
    effect: { rangedAttackSpeed: 0.4 },
    notes:
      'Tooltip: "Increases ranged attack speed by 40% for 15 sec." Baseline for every Hunter. Rapid Killing takes 1 minute off a rank ("Reduces the cooldown of your Rapid Fire ability by 1 min"), so 3 minutes at 2/2. wowsims: `registerRapidFireCD`, `RangedSpeedMultiplier *= 1.4`, cooldown `5 min - 1 min × RapidKilling`. Readiness resetting it for Survival is not priced.',
  },
  {
    id: 'bestial-wrath',
    name: 'Bestial Wrath',
    spellId: 19574,
    className: 'Hunter',
    talentId: 1386,
    durationSeconds: 18,
    cooldownSeconds: 120,
    effect: { petDamageMultiplier: 0.5 },
    notes:
      'Tooltip: "Send your pet into a rage causing 50% additional damage for 18 sec." The pet\'s damage only. wowsims: `registerBestialWrathCD`, the pet\'s `DamageDealtMultiplier` ×1.5 for 18 s.',
  },
  {
    id: 'the-beast-within',
    name: 'The Beast Within',
    spellId: 34692,
    className: 'Hunter',
    talentId: 1803,
    // No cooldown of its own: it fires with Bestial Wrath, so it shares that one's timing.
    durationSeconds: 18,
    cooldownSeconds: 120,
    effect: { damageMultiplier: 0.1 },
    notes:
      'Tooltip: "causing 10% additional damage and reducing mana costs of all spells by 20%", for the Hunter while Bestial Wrath is up. wowsims applies it with Bestial Wrath when `TheBeastWithin` is set: damage ×1.1, cost ×0.8. The mana half is not priced.',
  },
  {
    id: 'death-wish',
    name: 'Death Wish',
    spellId: 12292,
    className: 'Warrior',
    talentId: 133,
    durationSeconds: 30,
    cooldownSeconds: 180,
    effect: { physicalDamageMultiplier: 0.2 },
    notes:
      'Tooltip: "increases your physical damage by 20%". An Arms talent, row 5; the Fury preset does not reach it. wowsims: `registerDeathWishCD`, `PhysicalDamageDealtMultiplier` ×1.2 for 30 s (and 5% more damage taken, which a damage estimate does not read).',
  },
  {
    id: 'recklessness',
    name: 'Recklessness',
    spellId: 1719,
    className: 'Warrior',
    specs: ['Arms', 'Fury'],
    durationSeconds: 15,
    cooldownSeconds: 1800,
    effect: { meleeCritChance: 1 },
    notes:
      'Tooltip: "The warrior will cause critical hits with most attacks". +100% melee and ranged crit for 15 s on a 30-minute cooldown, in Berserker Stance; both wowsims DPS presets use it. Averaged it is 0.8% of a fight; a real fight presses it once, at the pull, so it is worth more than this gives it.',
  },
  {
    id: 'avenging-wrath',
    name: 'Avenging Wrath',
    spellId: 31884,
    className: 'Paladin',
    specs: ['Retribution'],
    durationSeconds: 20,
    cooldownSeconds: 180,
    effect: { damageMultiplier: 0.3 },
    notes:
      'Tooltip: "Increases all damage caused by 30% for 20 sec." Baseline. wowsims: `sim/paladin/avenging_wrath.go`, `DamageDealtMultiplier` ×1.3, used on cooldown. Its Forbearance only blocks defensives.',
  },
  {
    id: 'adrenaline-rush',
    name: 'Adrenaline Rush',
    spellId: 13750,
    className: 'Rogue',
    talentId: 205,
    durationSeconds: 15,
    cooldownSeconds: 300,
    effect: { energyRegen: 1 },
    notes:
      'Tooltip: "Increases your Energy regeneration rate by 100% for 15 sec." wowsims: `registerAdrenalineRushCD`, `EnergyTickMultiplier = 2`, pressed nearly on cooldown (it waits while energy is near full).',
  },
  {
    id: 'blade-flurry',
    name: 'Blade Flurry',
    spellId: 13877,
    className: 'Rogue',
    talentId: 223,
    durationSeconds: 15,
    cooldownSeconds: 120,
    effect: { meleeAttackSpeed: 0.2 },
    notes:
      'Tooltip: "Increases your attack speed by 20%." Its second-target half does nothing against one boss, and wowsims skips it with fewer than two targets. wowsims: `registerBladeFlurryCD`.',
  },
]

/** A cooldown's uptime for a build: its duration over its cooldown, shortened by any talent that does. */
export function cooldownUptime(cooldown: ClassCooldown, points: Readonly<Record<number, number>>): number {
  const reduction = cooldown.cooldownReduction ? (points[cooldown.cooldownReduction.talentId] ?? 0) * cooldown.cooldownReduction.secondsPerRank : 0
  return effectUptime(cooldown.durationSeconds, cooldown.cooldownSeconds - reduction)
}

/** The cooldowns a character presses: its class's, gated on the talent or the spec. */
export function cooldownsFor(className: TbcClass, spec: TbcSpec, points: Readonly<Record<number, number>>): readonly ClassCooldown[] {
  return classCooldowns.filter(
    (cooldown) =>
      cooldown.className === className &&
      (!cooldown.specs || cooldown.specs.includes(spec)) &&
      (cooldown.talentId === undefined || (points[cooldown.talentId] ?? 0) > 0),
  )
}

/**
 * **Racial cooldowns, by the same rule** (2026-12-12). Berserking is the one with a speed effect; Blood
 * Fury grants stats, so it is averaged where stats are (`onUse` in `sampleRacialTraits.ts`).
 *
 * Wowhead's TBC tooltips: 26297 (Rogue) and 26296 (Warrior) raise attack speed, 20554 (every other
 * class) casting and attack speed, "10% to 30%", 10 seconds, 3 minutes. wowsims (`sim/core/racials.go`
 * @3301fca) offers a 10% and a 30% Troll; this takes 10%, the full-health figure, since a damage dealer
 * at low health is not the steady state. Its cost (energy, rage or mana) is not priced.
 */
export type RacialCooldown = {
  id: string
  name: string
  spellId: number
  race: TbcRace
  /** The classes this version is for; absent, every class no other version of the same name names. */
  classes?: readonly TbcClass[]
  durationSeconds: number
  cooldownSeconds: number
  effect: CooldownEffect
  notes: string
}

export const racialCooldowns: readonly RacialCooldown[] = [
  {
    id: 'berserking-attack',
    name: 'Berserking',
    spellId: 26297,
    race: 'Troll',
    classes: ['Rogue', 'Warrior'],
    durationSeconds: 10,
    cooldownSeconds: 180,
    effect: { meleeAttackSpeed: 0.1, rangedAttackSpeed: 0.1 },
    notes: 'Tooltip (26297 Rogue, 26296 Warrior): "Increases your attack speed by 10% to 30%." wowsims: `MultiplyAttackSpeed`, melee and ranged.',
  },
  {
    id: 'berserking',
    name: 'Berserking',
    spellId: 20554,
    race: 'Troll',
    durationSeconds: 10,
    cooldownSeconds: 180,
    effect: { castSpeed: 0.1, meleeAttackSpeed: 0.1, rangedAttackSpeed: 0.1 },
    notes: 'Tooltip (20554): "Increases your casting and attack speed by 10% to 30%." wowsims: `MultiplyCastSpeed` and `MultiplyAttackSpeed`.',
  },
]

/** The racial cooldowns a character presses: for each one its race has, the version for its class. */
export function racialCooldownsFor(race: TbcRace, className: TbcClass): readonly RacialCooldown[] {
  const ofRace = racialCooldowns.filter((cooldown) => cooldown.race === race)
  const named = ofRace.filter((cooldown) => cooldown.classes?.includes(className))
  return ofRace.filter(
    (cooldown) => named.includes(cooldown) || (!cooldown.classes && !named.some((each) => each.name === cooldown.name)),
  )
}

/** Every effect a character's cooldowns add, each weighted by its uptime. Fractions, summed. */
export function averagedCooldownEffect(
  className: TbcClass,
  spec: TbcSpec,
  points: Readonly<Record<number, number>>,
  /** The character's race, for Berserking. Absent, no racial cooldown. */
  race?: TbcRace,
): Required<CooldownEffect> {
  const total: Required<CooldownEffect> = {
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
  for (const cooldown of cooldownsFor(className, spec, points)) {
    const uptime = cooldownUptime(cooldown, points)
    for (const key of Object.keys(total) as (keyof CooldownEffect)[]) total[key] += (cooldown.effect[key] ?? 0) * uptime
  }
  for (const cooldown of race ? racialCooldownsFor(race, className) : []) {
    const uptime = effectUptime(cooldown.durationSeconds, cooldown.cooldownSeconds)
    for (const key of Object.keys(total) as (keyof CooldownEffect)[]) total[key] += (cooldown.effect[key] ?? 0) * uptime
  }
  return total
}

/**
 * **The one-charge cooldowns**: each empowers the next cast and is spent, so it is priced as what it adds
 * to that one cast, once per cycle. The rule the handoff set for this batch ("one better cast per use"),
 * the counterpart of duration ÷ cooldown above. Like that rule it is a steady state: each is pressed
 * whenever it is ready, as wowsims presses them.
 *
 * Every mechanic is read off wowsims/tbc @3301fca, the commit the talent ingest pins: `sim/mage/talents.go`
 * (Presence of Mind, Combustion), `sim/shaman/talents.go` (Elemental Mastery, Nature's Swiftness), `sim/priest/talents.go` and
 * `sim/priest/shadow/rotation.go` (Inner Focus, pressed before Mind Blast), `sim/warlock/talents.go`,
 * `curses.go` and `rotations.go` (Amplify Curse, pressed before Curse of Agony). The effects and the
 * three-minute cooldowns are the Wowhead TBC tooltips (the talent data, and nether.wowhead.com read by the
 * tbc-researcher on 2026-12-12). None of the six triggers the global cooldown (no `GCD` in its cast).
 *
 * **When the cooldown starts matters, and wowsims is specific.** Combustion, Elemental Mastery, Nature's
 * Swiftness and Inner Focus start theirs when the charge is spent, not when pressed, so a cycle is the cooldown plus the time
 * the charge waits; Presence of Mind and Amplify Curse start at the press.
 *
 * **A miss spends the charge** for Elemental Mastery, Inner Focus and Amplify Curse: their hooks run on
 * any outcome (Combustion's checks `Landed()` explicitly, which is how the others are known not to).
 * Combustion ignores a miss: no stack, no crit counted.
 */
export type OneChargeEffect =
  /** Elemental Mastery: the next spell is a certain crit. */
  | { kind: 'certainCrit' }
  /** Inner Focus: the next spell's crit chance, raised by a fraction (0.25). */
  | { kind: 'critChance'; amount: number }
  /** Presence of Mind: the next cast is instant, so it takes a global instead of its cast time. */
  | { kind: 'instantCast' }
  /** Combustion: each landed hit adds crit chance (0.1 a stack, from 0) until that many crits (3). */
  | { kind: 'stackingCrit'; perHit: number; crits: number }
  /** Amplify Curse: the next curse's whole application, spell power included, multiplied (0.5 more). */
  | { kind: 'damageMultiplier'; amount: number }

export type OneChargeCooldown = {
  id: string
  name: string
  /** The spell id the values were read from. */
  spellId: number
  className: TbcClass
  /** Wowhead talent id: each is a talent, so it applies only to a build with the point. */
  talentId: number
  cooldownSeconds: number
  /** The cooldown starts when the charge is spent (wowsims' `CD.Use` in the spend hook), not at the press. */
  cooldownFromSpend: boolean
  /** The rotation spell it is spent on, by name. Absent: the spec's own cast, on the single-ability path. */
  spentOn?: string
  /** The schools whose spells take the charge. Absent: any. */
  schools?: readonly SpellSchool[]
  effect: OneChargeEffect
  notes: string
}

export const oneChargeCooldowns: readonly OneChargeCooldown[] = [
  {
    id: 'combustion',
    name: 'Combustion',
    spellId: 11129,
    className: 'Mage',
    talentId: 36,
    cooldownSeconds: 180,
    cooldownFromSpend: true,
    schools: ['Fire'],
    effect: { kind: 'stackingCrit', perHit: 0.1, crits: 3 },
    notes:
      'Tooltip: "each of your Fire damage spell hits to increase your critical strike chance with Fire damage spells by 10%. This effect lasts until you have caused 3 critical strikes". wowsims: `registerCombustionCD`, a stack on every landed Fire hit, crit or not, added after the hit is rolled; it ends on the third crit and the 3-minute cooldown starts then (`OnExpire` calls `cd.Use`). Ignite is excluded upstream and is not modelled here.',
  },
  {
    id: 'presence-of-mind',
    name: 'Presence of Mind',
    spellId: 12043,
    className: 'Mage',
    talentId: 86,
    cooldownSeconds: 180,
    cooldownFromSpend: false,
    effect: { kind: 'instantCast' },
    notes:
      'Tooltip: "your next Mage spell with a casting time less than 10 sec becomes an instant cast spell." wowsims: `registerPresenceOfMindCD` casts the rotation spell (Pyroblast when talented, else Fireball, Frostbolt or Arcane Blast) with its cast time zeroed, still on its global. Priced on the spec\'s own cast, which here is never Pyroblast. The Aldor Regalia 4-piece takes 24 seconds off; not priced, as set bonuses on abilities are not.',
  },
  {
    id: 'elemental-mastery',
    name: 'Elemental Mastery',
    spellId: 16166,
    className: 'Shaman',
    talentId: 573,
    cooldownSeconds: 180,
    cooldownFromSpend: true,
    schools: ['Fire', 'Frost', 'Nature'],
    effect: { kind: 'certainCrit' },
    notes:
      'Tooltip: "gives your next Fire, Frost, or Nature damage spell a 100% critical strike chance and reduces the mana cost by 100%." wowsims: `registerElementalMasteryCD`, +100% spell crit until a Shock or Lightning spell hits, then the 3-minute timer is set. The mana half is not priced: the caster estimates track no mana pool.',
  },
  {
    id: 'natures-swiftness',
    name: "Nature's Swiftness",
    spellId: 16188,
    className: 'Shaman',
    talentId: 591,
    cooldownSeconds: 180,
    cooldownFromSpend: true,
    schools: ['Nature'],
    effect: { kind: 'instantCast' },
    notes:
      'Tooltip: "your next Nature spell with a casting time less than 10 sec. becomes an instant cast spell." A Restoration talent an Elemental build can reach. wowsims: `registerNaturesSwiftnessCD`, a DPS cooldown spent on Lightning Bolt (the 3-minute timer is set when that cast completes), held while a temporary haste effect such as Bloodlust is up; that hold is not priced.',
  },
  {
    id: 'inner-focus',
    name: 'Inner Focus',
    spellId: 14751,
    className: 'Priest',
    talentId: 348,
    cooldownSeconds: 180,
    cooldownFromSpend: true,
    spentOn: 'Mind Blast',
    effect: { kind: 'critChance', amount: 0.25 },
    notes:
      'Tooltip: "reduces the mana cost of your next spell by 100% and increases its critical effect chance by 25%". wowsims: `registerInnerFocus`, +25% spell crit until the next hit, then `CD.Use`; the Shadow rotation presses it just before Mind Blast (`sim/priest/shadow/rotation.go`). The mana half is not priced.',
  },
  {
    id: 'amplify-curse',
    name: 'Amplify Curse',
    spellId: 18288,
    className: 'Warlock',
    talentId: 1061,
    cooldownSeconds: 180,
    cooldownFromSpend: false,
    spentOn: 'Curse of Agony',
    effect: { kind: 'damageMultiplier', amount: 0.5 },
    notes:
      'Tooltip: "Increases the effect of your next Curse of Doom or Curse of Agony by 50%". wowsims: `setupAmplifyCurse`, a 30-second aura; `curses.go` multiplies Curse of Agony\'s whole damage calculator (`BaseDamageConfigMagicNoRoll`, flat damage and spell power both) by 1.5 and the cast spends it, landed or not; `rotations.go` presses it just before Curse of Agony.',
  },
]

/** The one-charge cooldowns a build has the talent for. */
export function oneChargeCooldownsFor(className: TbcClass, points: Readonly<Record<number, number>>): readonly OneChargeCooldown[] {
  return oneChargeCooldowns.filter((cooldown) => cooldown.className === className && (points[cooldown.talentId] ?? 0) > 0)
}

/**
 * Combustion's window, worked out exactly rather than simulated: the expected casts from the press to the
 * last crit, and the crits it brings beyond those the same casts would have brought anyway.
 *
 * A cast misses with `1 - hitChance` (nothing changes); lands and crits with `crit + perHit × stacks`,
 * capped at 1; and either way adds a stack. The window ends on the `crits`-th crit, so it always brings
 * exactly that many, against `hitChance × critChance` a cast without it.
 */
export function stackingCritWindow(
  critChance: number,
  hitChance: number,
  perHit: number,
  crits: number,
): { casts: number; extraCrits: number } {
  if (hitChance <= 0 || crits <= 0) return { casts: 0, extraCrits: 0 }
  const memo = new Map<string, number>()
  const castsFrom = (stacks: number, scored: number): number => {
    if (scored >= crits) return 0
    const chance = Math.min(1, Math.max(0, critChance + perHit * stacks))
    // At a certain crit every landed cast scores, so the rest is plain arithmetic, and the recursion ends.
    if (chance >= 1) return (crits - scored) / hitChance
    const key = `${stacks}|${scored}`
    const known = memo.get(key)
    if (known !== undefined) return known
    // 1 / hitChance casts to land one; then it crit or it did not, and a stack is added either way.
    const value = 1 / hitChance + chance * castsFrom(stacks + 1, scored + 1) + (1 - chance) * castsFrom(stacks + 1, scored)
    memo.set(key, value)
    return value
  }
  const casts = castsFrom(0, 0)
  return { casts, extraCrits: Math.max(0, crits - hitChance * critChance * casts) }
}

/** The cast a one-charge cooldown is spent on, as the estimate already prices it. */
export type ChargedCast = {
  /** One landed cast's damage before crit, every multiplier in. */
  hitDamage: number
  /** Its crit chance; 0 for a damage-over-time effect, which cannot crit in TBC. */
  critChance: number
  hitChance: number
  critMultiplier: number
  /** Its hasted cast time, or the global for an instant. */
  castSeconds: number
  /** The hasted global, floored at wowsims' one second (`GCDMin`). */
  gcdSeconds: number
  /** What the spec's stream of this spell deals a second, for the time Presence of Mind frees. */
  streamDps: number
}

/** One use of a one-charge cooldown: the damage it adds and how long one cycle of it takes. */
export function oneChargeGain(cooldown: OneChargeCooldown, cast: ChargedCast): { damage: number; cycleSeconds: number } {
  const { hitDamage, critChance, hitChance, critMultiplier, castSeconds } = cast
  const critBonus = critMultiplier - 1
  // A charge spent on a cast waits for that cast; Combustion waits for its whole window instead (below).
  const waits = cooldown.cooldownFromSpend ? castSeconds : 0
  const effect = cooldown.effect
  switch (effect.kind) {
    case 'certainCrit':
      return { damage: hitChance * (1 - critChance) * critBonus * hitDamage, cycleSeconds: cooldown.cooldownSeconds + waits }
    case 'critChance':
      return {
        damage: hitChance * Math.min(effect.amount, 1 - critChance) * critBonus * hitDamage,
        cycleSeconds: cooldown.cooldownSeconds + waits,
      }
    case 'stackingCrit': {
      const window = stackingCritWindow(critChance, hitChance, effect.perHit, effect.crits)
      return {
        damage: window.extraCrits * critBonus * hitDamage,
        cycleSeconds: cooldown.cooldownSeconds + (cooldown.cooldownFromSpend ? window.casts * castSeconds : 0),
      }
    }
    case 'instantCast':
      // The instant cast still takes its global, and a charge spent on it waits that long.
      return {
        damage: Math.max(0, castSeconds - cast.gcdSeconds) * cast.streamDps,
        cycleSeconds: cooldown.cooldownSeconds + (cooldown.cooldownFromSpend ? cast.gcdSeconds : 0),
      }
    case 'damageMultiplier':
      return {
        damage: hitChance * effect.amount * hitDamage * (1 + critChance * critBonus),
        cycleSeconds: cooldown.cooldownSeconds + waits,
      }
  }
}
