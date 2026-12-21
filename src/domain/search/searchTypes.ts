import type { TbcClass, TbcSpec } from '../character/characterTypes'
import type { ItemQuality } from '../gear/itemTypes'
import type { GearSlot } from '../gear/gearSlots'
import type { Profession } from '../professions'

/**
 * What a search result opens.
 *
 * **It names the thing, never the screen it is on.** Which tab holds a boss or a spec is the app's to
 * decide, and `domain/` cannot see the app. `screen` is the one exception, and its id is the app's own:
 * the app hands its screens in, and gets the same id back.
 */
export type SearchTarget =
  | { kind: 'screen'; id: string }
  | { kind: 'raid'; raidId: string }
  | { kind: 'boss'; raidId: string; bossId: string }
  | { kind: 'spec'; className: TbcClass; spec: TbcSpec }
  | { kind: 'profession'; profession: Profession }
  /** A raid drop, opened where it drops: at its boss, or in the raid's trash. */
  | { kind: 'drop'; raidId: string; bossId?: string; loot: string }
  /** An item no raid on the app drops. */
  | { kind: 'item'; itemId: string; slot: GearSlot }

/** What the results are grouped by. A raid drop is an item to whoever is looking for it. */
export type SearchGroupId = 'screen' | 'raid' | 'boss' | 'spec' | 'profession' | 'item'

export type SearchEntry = {
  /** Stable from one visit to the next, so a recent search can be found again. */
  key: string
  group: SearchGroupId
  name: string
  /** The line under the name: where it is, or what it is. */
  detail: string
  target: SearchTarget
  /** Other things it answers to: initials, a boss's raid, an item's slot and boss. */
  about?: readonly string[]
  /** Orders two entries that match equally well, highest first. */
  weight?: number
  /** For the picture beside it. */
  icon?: string
  wowItemId?: number
  quality?: ItemQuality
}

export type SearchGroup = {
  id: SearchGroupId
  label: string
  entries: readonly SearchEntry[]
  /** How many matched, which can be more than `entries` holds. */
  total: number
}
