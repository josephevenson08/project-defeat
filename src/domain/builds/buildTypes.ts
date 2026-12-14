import type { CharacterProfile } from '../character/characterTypes'
import type { GearSlot } from '../gear/gearSlots'
import type { SimulationTarget } from '../simulation/encounterTypes'

/**
 * Bumped whenever the shape below changes incompatibly. Import refuses anything it doesn't
 * recognise rather than silently half-loading a build from a future or ancient version.
 *
 * **A build records no phase** (the plan's question 9, taken at its default by Track A, package 2,
 * 2026-12-14). A build is item ids, and an item carries its own phase, so a build made today still
 * loads when the app's phase moves: gear past the ceiling is worn and noted, never dropped. Adding a
 * phase would mean bumping this version for nothing a build cannot already say. The owner can
 * still choose otherwise.
 */
export const BUILD_FORMAT_VERSION = 1

/**
 * Gear is stored as ids, never as inlined item objects. A saved build should track the catalog as it
 * evolves — if an item's stats are corrected later, a re-imported build should pick up the
 * correction instead of resurrecting stale numbers.
 */
export type SavedGearSlot = {
  itemId: string
  gemIds: string[]
  enchantId?: string
}

export type SavedBuild = {
  version: number
  savedAt: string
  character: CharacterProfile
  gear: Partial<Record<GearSlot, SavedGearSlot>>
  activeBuffIds: string[]
  activeConsumableIds: string[]
  activeTargetDebuffIds: string[]
  /**
   * Points per talent id. Optional because every build saved before talents existed omits it, and
   * those builds must keep loading — an older save is a valid save, not a corrupt one.
   */
  talentPoints?: Record<number, number>
  target: SimulationTarget
}

export type BuildImportIssue = {
  slot?: GearSlot
  message: string
}

export type BuildImportResult =
  | { ok: true; build: SavedBuild; issues: BuildImportIssue[] }
  | { ok: false; error: string }
