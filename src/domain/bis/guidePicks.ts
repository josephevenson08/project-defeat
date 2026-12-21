import type { TbcClass, TbcSpec } from '../character/characterTypes'
import type { GearItem } from '../gear/itemTypes'
import rawRankings from './bisRankings.json' with { type: 'json' }

/**
 * Whether a spec's own guide ranks an item.
 *
 * Apart from `bisLists.ts`, and reading the raw rankings, because the gear rules ask it: the lists are
 * built from the catalogue, so asking them would have the two modules load each other.
 */
const picks = new Set(
  Object.values(rawRankings.specs).flatMap(({ className, spec, slots }) =>
    Object.values(slots).flatMap((rows) => rows.map((row) => `${className}|${spec}|${row.wowItemId}`)),
  ),
)

export function isGuidePick(item: GearItem, className: TbcClass, spec: TbcSpec): boolean {
  return picks.has(`${className}|${spec}|${item.wowItemId}`)
}
