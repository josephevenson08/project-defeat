import type { WeaponType } from '../gear/itemTypes'
import type { StatBlock } from '../stats/statTypes'
import type { TbcClass, TbcRace } from './characterTypes'

/**
 * Why a racial is or isn't part of the stat/simulation model.
 *
 * `passive` traits are always-on stat effects and are the only kind folded into stats.
 * `conditional` traits are passive but only apply with a specific weapon type equipped (Human Sword
 * Specialization, Orc Axe Specialization, Dwarf Gun Specialization...).
 * `on-use` traits are cooldown abilities (Blood Fury, Berserking, Arcane Torrent). Since 2026-12-12 the
 * ones with throughput are priced as a steady state, pressed whenever ready: Blood Fury's stats through
 * `onUse` at duration ÷ cooldown, as an on-use trinket's are, and Berserking's haste with the class
 * cooldowns (`racialCooldowns` in `classCooldowns.ts`). What they're lined up with is not modelled.
 * `utility` traits have no throughput effect at all (Shadowmeld, Escape Artist, profession bonuses).
 *
 * On-use and utility traits are still listed rather than omitted: a race's page showing nothing is
 * indistinguishable from a race having nothing, and Orcs and Trolls in particular give up real
 * throughput that this model can't price.
 */
export type RacialKind = 'passive' | 'conditional' | 'on-use' | 'utility'

export type RacialTrait = {
  id: string
  name: string
  race: TbcRace
  kind: RacialKind
  /** One line, mechanical rather than flavour. */
  description: string
  /** Flat stats folded in before the primary-stat derivations. Only for passive/conditional traits. */
  stats?: Partial<StatBlock>
  /** Percentage bonuses (0.05 = +5%) applied before derivations, so e.g. +5% Intellect cascades into spell power. */
  statMultipliers?: Partial<Record<keyof StatBlock, number>>
  /** For `conditional` traits: the trait applies only while one of these is equipped in the relevant slot. */
  requiresWeaponTypes?: readonly WeaponType[]
  /**
   * For `conditional` traits granted only to certain classes. Draenei is the case this exists for:
   * Heroic Presence (melee/ranged hit) goes to Warrior/Paladin/Hunter, while Priest/Shaman get a
   * separately-named racial, Inspiring Presence, that gives spell hit instead. Treating it as one
   * trait granting both would hand every Draenei twice the hit they actually get.
   */
  requiresClasses?: readonly TbcClass[]
  /**
   * For an `on-use` trait that grants stats while it lasts: folded in at duration ÷ cooldown, the
   * approximation on-use trinkets make (`effectUptime`). By class, because Blood Fury is three spells
   * in TBC, one per class group; a class with no entry gets nothing.
   */
  onUse?: {
    durationSeconds: number
    cooldownSeconds: number
    statBonusByClass: Partial<Record<TbcClass, Partial<StatBlock>>>
  }
  /** A pet's damage, as a fraction: Orc Command's 0.05. The hunter pet and the Felguard read it. */
  petDamageMultiplier?: number
  needsVerification?: boolean
  notes?: string
}
