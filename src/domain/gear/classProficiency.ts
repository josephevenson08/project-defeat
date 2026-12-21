import type { TbcClass, TbcSpec } from '../character/characterTypes'
import type { ArmorType, GearItem, WeaponType } from './itemTypes'
import { isEmptySlotItem } from './slotCompatibility'

/**
 * What each class can put on: its heaviest armour, the weapons it can hold and which of those in two
 * hands, and what goes in its ranged or relic slot.
 *
 * **Transcribed from wowsims/tbc at the commit the item catalogue is pinned to**
 * (`3301fca5`, `ui/core/proto_utils/utils.ts`: `classToMaxArmorType`, `classToEligibleWeaponTypes`,
 * `classToEligibleRangedWeaponTypes`, `dualWieldSpecs`), and checked against that file row by row by a
 * script on 2026-12-21.
 *
 * It says what a class **can** use, so anything not listed is refused. The rules it replaced said what
 * a class could *not* use, one list a class, and a list like that is wrong by default: the Warrior had
 * none at all and was offered 27 wands, the Druid's and the Priest's left out shields, and nobody's
 * mentioned armour, so a Mage was offered plate.
 */
type Proficiency = {
  armor: ArmorType
  oneHanded: readonly WeaponType[]
  twoHanded: readonly WeaponType[]
  /** The ranged slot, or the relic slot for the three classes that have one instead. */
  ranged: readonly WeaponType[]
}

export const CLASS_PROFICIENCY: Readonly<Record<TbcClass, Proficiency>> = {
  Druid: {
    armor: 'Leather',
    oneHanded: ['Dagger', 'Fist Weapon', 'Mace', 'Held In Off-hand'],
    twoHanded: ['Mace', 'Staff'],
    ranged: ['Idol'],
  },
  Hunter: {
    armor: 'Mail',
    oneHanded: ['Axe', 'Dagger', 'Fist Weapon', 'Sword', 'Held In Off-hand'],
    twoHanded: ['Axe', 'Polearm', 'Sword', 'Staff'],
    ranged: ['Bow', 'Crossbow', 'Gun', 'Thrown'],
  },
  Mage: {
    armor: 'Cloth',
    oneHanded: ['Dagger', 'Sword', 'Held In Off-hand'],
    twoHanded: ['Staff'],
    ranged: ['Wand'],
  },
  Paladin: {
    armor: 'Plate',
    oneHanded: ['Axe', 'Mace', 'Sword', 'Shield', 'Held In Off-hand'],
    twoHanded: ['Axe', 'Mace', 'Polearm', 'Sword'],
    ranged: ['Libram'],
  },
  Priest: {
    armor: 'Cloth',
    oneHanded: ['Dagger', 'Mace', 'Held In Off-hand'],
    twoHanded: ['Staff'],
    ranged: ['Wand'],
  },
  Rogue: {
    armor: 'Leather',
    oneHanded: ['Dagger', 'Fist Weapon', 'Mace', 'Sword', 'Held In Off-hand'],
    twoHanded: [],
    ranged: ['Bow', 'Crossbow', 'Gun', 'Thrown'],
  },
  Shaman: {
    armor: 'Mail',
    oneHanded: ['Axe', 'Dagger', 'Fist Weapon', 'Mace', 'Shield', 'Held In Off-hand'],
    twoHanded: ['Axe', 'Mace', 'Staff'],
    ranged: ['Totem'],
  },
  Warlock: {
    armor: 'Cloth',
    oneHanded: ['Dagger', 'Sword', 'Held In Off-hand'],
    twoHanded: ['Staff'],
    ranged: ['Wand'],
  },
  Warrior: {
    armor: 'Plate',
    oneHanded: ['Axe', 'Dagger', 'Fist Weapon', 'Mace', 'Sword', 'Shield', 'Held In Off-hand'],
    twoHanded: ['Axe', 'Mace', 'Polearm', 'Staff', 'Sword'],
    ranged: ['Bow', 'Crossbow', 'Gun', 'Thrown'],
  },
}

/** Lightest to heaviest. A class wears its own weight and anything lighter: a Fury Warrior in leather is ordinary. */
const ARMOR_WEIGHT: readonly (ArmorType | undefined)[] = ['Cloth', 'Leather', 'Mail', 'Plate']

/** Whether the class can use the item at all, in the slot the item is made for. */
export function isProficient(item: GearItem, className: TbcClass): boolean {
  if (isEmptySlotItem(item)) return true
  const { armor, oneHanded, twoHanded, ranged } = CLASS_PROFICIENCY[className]
  // Cloaks, jewellery and weapons have no weight, which is -1 here and never too heavy.
  if (ARMOR_WEIGHT.indexOf(item.armorType) > ARMOR_WEIGHT.indexOf(armor)) return false

  // 'Other' is a placeholder such as "No Relic Recommended", which is nobody's in particular.
  if (item.weaponType === 'Other') return true
  // The one ranged item with no type is Master Firestone, which a Warlock conjures.
  if (!item.weaponType) return item.slot !== 'Ranged' || className === 'Warlock'
  if (item.slot === 'Ranged' || item.slot === 'Relic') return ranged.includes(item.weaponType)
  return (item.handType === 'Two Hand' ? twoHanded : oneHanded).includes(item.weaponType)
}

/** Every Hunter, Rogue and Warrior; and Enhancement, whose Dual Wield is a talent the other Shamans do not reach. */
export function canDualWield(className: TbcClass, spec: TbcSpec): boolean {
  return className === 'Hunter' || className === 'Rogue' || className === 'Warrior' || (className === 'Shaman' && spec === 'Enhancement')
}

/** Whether an item in the off hand is a second weapon, rather than a shield or something held. */
export function isSecondWeapon(item: GearItem): boolean {
  return item.weaponType !== undefined && !['Shield', 'Held In Off-hand', 'Other'].includes(item.weaponType)
}
