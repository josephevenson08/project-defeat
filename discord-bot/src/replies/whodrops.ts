import { bisLists, type RankedGearEntry } from '../../../src/domain/bis'
import { raidShortName, whereFrom, type RankedWhere } from '../../../src/domain/bis/rankedGear'
import { describeCost, getAcquisitionCost } from '../../../src/domain/gear/acquisitionCost'
import { getItemById } from '../../../src/domain/gear/itemCatalogue'
import type { GearItem } from '../../../src/domain/gear/itemTypes'
import { lootKey, lootKind, lootSources, sampleRaids, setPiecesFor, whereItDrops, type RaidLootEntry } from '../../../src/domain/raids'
import { find } from '../find'
import type { Reply } from '../reply'

const drops = sampleRaids.flatMap((raid) => lootSources(raid).flatMap((source) => source.entries))
const UNCHECKED = "This one isn't fully verified yet."

/** "Lady Vashj (Serpentshrine Cavern)", one per place it drops. */
const places = (entry: RaidLootEntry) => [...new Set(whereItDrops(entry).map(({ raid, boss }) => `${boss?.name ?? 'Trash'} (${raidShortName(raid)})`))]

function fromRaid(entry: RaidLootEntry): string[] {
  const where = places(entry).join(', ')
  const token = lootKind(entry) === 'set-piece' ? drops.find((drop) => setPiecesFor(drop).includes(entry)) : undefined
  if (token) return [`Bought with: ${token.name}`, `Token drops from: ${places(token).join(', ')}`]
  return [`Drops from: ${where}`]
}

/** What each guide that ranks an item says about where it is from. They word it differently, and some leave it blank. */
const rankedBy = (item: GearItem): RankedGearEntry[] =>
  bisLists.flatMap((list) => list.entries).filter((entry) => entry.wowItemId !== undefined && entry.wowItemId === item.wowItemId)

/** A real cost first, then the guide that says most, then what the catalogue holds, then an honest nothing. */
function fromElsewhere(item: GearItem): string[] {
  const cost = getAcquisitionCost(item.wowItemId)
  const price = describeCost(cost)
  if (cost?.type === 'Crafted') return [`Crafted: ${cost.profession ?? 'profession not recorded'}${cost.requiredSkill ? ` ${cost.requiredSkill}` : ''}`, ...(price ? [`Needs: ${price}`] : [])]
  if (cost && (cost.vendor || price)) return [`Vendor: ${[cost.vendor, price].filter(Boolean).join(', ')}`]

  const told = [...rankedBy(item), undefined].map((entry) => whereFrom(entry, item))
  const known = (where: RankedWhere) => where.kind !== 'other' || where.text !== 'Source not recorded'
  const best = told.find((where) => where.kind === 'raid' && where.boss) ?? told.find(known)
  if (!best) return ['Source not recorded yet.']
  if (best.kind !== 'raid') return [best.text]
  const place = best.boss ? `${best.boss.name} (${raidShortName(best.raid)})` : raidShortName(best.raid)
  return best.token ? [`Bought with: ${best.token}`, `Token drops from: ${place}`] : [`Drops from: ${place}`]
}

/** The same answer in a few words, for a list of items. */
export const sourceOf = (item: GearItem) => fromElsewhere(item)[0].replace(/^Drops from: /, '').replace(/\.$/, '')

/** `/whodrops <item>`: the boss, the vendor and price, or the profession and what it needs. */
export async function whodrops(text: string): Promise<Reply> {
  const found = find(text, ['item'], 'item')
  if ('reply' in found) return found.reply
  const { target, name } = found.entry

  if (target.kind === 'drop') {
    const entry = drops.find((drop) => lootKey(drop) === target.loot)
    if (!entry) throw new Error(`${found.entry.key} is in the search and not in the loot tables`)
    return { heading: name, lines: fromRaid(entry), ...(entry.needsVerification ? { notes: [UNCHECKED] } : {}) }
  }
  const item = target.kind === 'item' ? getItemById(target.itemId) : undefined
  if (!item) throw new Error(`${found.entry.key} is in the search and not in the catalogue`)
  return { heading: name, lines: fromElsewhere(item) }
}
