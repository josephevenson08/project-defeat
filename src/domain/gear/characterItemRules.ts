import { isGuidePick } from '../bis/guidePicks'
import type { TbcClass, TbcSpec } from '../character/characterTypes'
import { getRoleForSpec } from '../character/tbcClasses'
import type { GearSlot } from './gearSlots'
import type { EquippedGear, GearItem, WeaponType } from './itemTypes'

import { canDualWield, isProficient, isSecondWeapon } from './classProficiency'
import { getItemsForSlot } from './itemCatalogue'
import { isObtainable } from './obtainability'
import {
  EMPTY_OFF_HAND,
  getDefaultItemForSlot,
  isEmptySlotItem,
  isUniqueRestricted,
  twoHanderOccupiesOffHand,
} from './slotCompatibility'

/**
 * Things a spec can equip and the app does not offer it, on purpose: nobody plays them, and since a slot
 * is refilled with its highest item level, offering them puts a caster's orb in a Rogue's hand.
 */
const NOT_OFFERED: Partial<Record<TbcClass, (spec: TbcSpec) => readonly WeaponType[]>> = {
  Hunter: () => ['Held In Off-hand'],
  Rogue: () => ['Held In Off-hand'],
  Shaman: (spec) => (spec === 'Enhancement' ? ['Held In Off-hand', 'Shield', 'Staff'] : []),
}

/**
 * Whether a character can wear an item.
 *
 * `slot` is where it would go, for the one rule the item alone cannot answer: a one-handed sword is
 * legal for a Mage, and a one-handed sword in a Mage's off hand is not. Left out, it is the slot the
 * item is made for.
 */
export function isItemAllowedForCharacter(item: GearItem, className: TbcClass, spec: TbcSpec, slot: GearSlot = item.slot) {
  // First, and for every class alike: an item nobody can acquire is not gear. This gate is here
  // rather than in the catalogue so the items stay readable as data — raid loot and provenance can
  // still name them — while nothing can equip, default to, or be upgraded into one. See
  // `obtainability.ts` for why each entry is on that list.
  if (!isObtainable(item)) return false

  if (!isProficient(item, className)) return false
  if (slot === 'Off Hand' && isSecondWeapon(item) && !canDualWield(className, spec)) return false
  if (item.weaponType && NOT_OFFERED[className]?.(spec).includes(item.weaponType)) return false

  if (item.allowedClasses && !item.allowedClasses.includes(className)) return false

  /*
   * What is left is who the item is *for*, from the tags in `sampleItems.ts`. They were written by hand
   * for whichever spec was being filled in that day, so a spec's own guide outranks them: Leggings of
   * Tirisfal are tagged Arcane and are #1 for Fire and Frost, and a Fire Mage who equipped the guide's
   * set lost them on the next reload.
   */
  if (isGuidePick(item, className, spec)) return true
  if (item.allowedSpecs && !item.allowedSpecs.includes(spec)) return false
  const role = getRoleForSpec(className, spec)
  return !item.roles || item.roles.includes(role) || item.roles.includes('Hybrid')
}

export function getItemsForSlotAndCharacter(slot: GearSlot, className: TbcClass, spec: TbcSpec) {
  return getItemsForSlot(slot).filter((item) => isItemAllowedForCharacter(item, className, spec, slot))
}

/**
 * Replacement for an item the character cannot legally wear. Shares `getDefaultItemForSlot`'s
 * highest-item-level rule rather than taking the first match — otherwise switching class silently
 * dropped the affected slots back to Classic-era greens while the untouched slots stayed at Tier 5.
 */
export function getFallbackItemForCharacter(slot: GearSlot, className: TbcClass, spec: TbcSpec) {
  return getDefaultItemForSlot(slot, getItemsForSlotAndCharacter(slot, className, spec))
}

/**
 * Enforces the one weapon rule that spans two slots: a two-hander leaves the off hand empty.
 *
 * Applied wherever gear changes rather than only at normalisation, because equipping a two-hander by
 * hand has to clear the off hand just as switching spec into one does. Idempotent, so calling it
 * twice is free.
 */
export function applyWeaponSlotRules(gear: EquippedGear): EquippedGear {
  if (!twoHanderOccupiesOffHand(gear['Main Hand']?.item)) return gear
  if (gear['Off Hand']?.item.id === EMPTY_OFF_HAND.id) return gear
  return { ...gear, 'Off Hand': { item: EMPTY_OFF_HAND, gemIds: [] } }
}

/**
 * Whether an already-equipped item may stay put through a normalisation pass.
 *
 * Two independent reasons to replace one, and they are deliberately checked together here because
 * every caller of this function wants both: the character cannot *wear* it, or the content it comes
 * from is not open yet.
 *
 * The phase half is the one that was missing, and it was reachable three ways — restoring a saved
 * build, importing someone else's, and equipping straight off the Ranked Gear panel, which resolves
 * by id and so never passes the slot query that filters by phase. The result was gear the Gear panel
 * would not list and the upgrade finder would not consider, sitting equipped and counted in every
 * stat total. `EMPTY_OFF_HAND` is exempt: it is a placeholder with no phase, and the off-hand refill
 * below is what decides its fate.
 */
function isKeepable(item: GearItem, className: TbcClass, spec: TbcSpec, slot: GearSlot): boolean {
  /*
   * **Class legality only. The phase is no longer a reason to take something off a character.**
   *
   * This used to also require `isWithinDefaultPhase`, and the substitution below meant a later-phase
   * item was not merely dropped but *replaced* — the player ended up wearing something they never
   * chose. The first real in-game export (2026-09-28) made the cost obvious: half the owner's shaman
   * was Phase 3, and importing it produced a character in four items they had never seen.
   *
   * The decision that day was to wear what the player wears and stop the *rankings* at Phase 2
   * instead. The picker still refuses to offer later-phase gear — `getItemsForSlotAndCharacter`
   * filters it — so nobody can put it on by hand; this only stops the app taking off something that
   * arrived from the game, including on the next spec change.
   */
  return isItemAllowedForCharacter(item, className, spec, slot)
}

export function normalizeGearForCharacter(gear: EquippedGear, className: TbcClass, spec: TbcSpec): EquippedGear {
  // Unique items already surviving the switch are withheld from the fallbacks. Two illegal paired
  // slots would otherwise both fall back to the same highest-item-level option and produce a doubled
  // unique — a state the gear panel refuses to let a player build by hand.
  const usedUniqueIds = new Set(
    Object.entries(gear)
      .filter(([slot, equipped]) => isKeepable(equipped.item, className, spec, slot as GearSlot) && isUniqueRestricted(equipped.item))
      .map(([, equipped]) => equipped.item.id),
  )

  const normalized = Object.fromEntries(
    Object.entries(gear).map(([slot, equippedSlot]) => {
      const gearSlot = slot as GearSlot
      if (isKeepable(equippedSlot.item, className, spec, gearSlot)) return [gearSlot, equippedSlot]

      const options = getItemsForSlotAndCharacter(gearSlot, className, spec).filter((item) => !usedUniqueIds.has(item.id))
      const fallback = getDefaultItemForSlot(gearSlot, options)
      if (fallback && isUniqueRestricted(fallback)) usedUniqueIds.add(fallback.id)

      return [
        gearSlot,
        fallback
          ? {
              item: fallback,
              gemIds: fallback.sockets?.map(() => '') ?? [],
            }
          : equippedSlot,
      ]
    }),
  ) as EquippedGear

  // Last, because the fallbacks above choose each hand independently and can themselves produce the
  // illegal pairing — a spec switching into a two-hander is exactly when this fires.
  if (twoHanderOccupiesOffHand(normalized['Main Hand']?.item)) return applyWeaponSlotRules(normalized)

  /*
   * And the reverse. An empty off hand is legal only next to a two-hander, so switching *out* of one
   * has to fill it again — otherwise the placeholder survives `isItemAllowedForCharacter`, which has
   * no restrictions to fail, and the slot stays empty forever. That cost a Protection Warrior its
   * shield, and with it every block calculation in Effective Health.
   *
   * **Gated on the main hand holding something**, which is what makes it a *restore* rather than a
   * fabrication. A newly created character has both hands empty, and without this gate the rule read
   * that as "switched out of a two-hander" and handed them an off-hand weapon they never picked —
   * the only item on an otherwise bare paperdoll, quietly worth 52 attack power and 20 expertise on
   * the stat rail.
   */
  if (isEmptySlotItem(normalized['Off Hand']?.item) && !isEmptySlotItem(normalized['Main Hand']?.item)) {
    const options = getItemsForSlotAndCharacter('Off Hand', className, spec).filter((item) => !usedUniqueIds.has(item.id))
    const fallback = getDefaultItemForSlot('Off Hand', options)
    if (fallback) {
      return { ...normalized, 'Off Hand': { item: fallback, gemIds: fallback.sockets?.map(() => '') ?? [] } }
    }
  }

  return normalized
}
