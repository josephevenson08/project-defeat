import { raidShortName } from '../../../src/domain/bis/rankedGear'
import {
  getBossesForRaid, lootItem, lootKind, lootKindLabel, lootRanks, lootSources, raidLootFetchedAt, sampleRaids, sortLoot,
  type LootSource, type Raid, type RaidLootEntry,
} from '../../../src/domain/raids'
import { find } from '../find'
import { columns, type Reply } from '../reply'

/** How many drops a boss gets in the table for a whole raid. */
const SHOWN = 3

/** What the boss drops: a tier token is one drop, not the five pieces it buys. */
const dropped = (entries: readonly RaidLootEntry[]) => sortLoot(entries).filter((entry) => lootKind(entry) !== 'set-piece')

const firsts = (entry: RaidLootEntry) => lootRanks(entry).filter(({ rank }) => rank === 1).length

/** For the short row: what the most guides rank first, then what the most guides rank at all. */
const worthNaming = (entries: readonly RaidLootEntry[]) =>
  dropped(entries).sort((a, b) => firsts(b) - firsts(a) || lootRanks(b).length - lootRanks(a).length)

/** "Ring" for Finger 1, "Trinket" for Trinket 2, or what it is when it is not gear. */
const kindOf = (entry: RaidLootEntry) =>
  lootKindLabel(entry) ?? lootItem(entry)?.slot.replace(/ [12]$/, '').replace('Finger', 'Ring') ?? ''

function wholeRaid(raid: Raid): Reply {
  const rows = lootSources(raid).map(({ boss, entries }): [string, string] => {
    const all = worthNaming(entries)
    const named = all.slice(0, SHOWN).map((entry) => entry.name)
    return [boss?.name ?? 'Trash', [...named, ...(all.length > SHOWN ? [`+${all.length - SHOWN} more`] : [])].join(', ')]
  })
  return {
    heading: `${raidShortName(raid)} Loot`,
    lines: columns([['Boss', 'Loot'], ...rows]),
    notes: [
      'The drops named are the ones the most best-in-slot guides want.',
      `Ask for one boss to see everything, like \`/loot ${getBossesForRaid(raid.id)[0].name}\`. Read from Wowhead ${raidLootFetchedAt}.`,
    ],
  }
}

function oneBoss({ raid, boss, entries }: LootSource): Reply {
  const all = dropped(entries)
  const unchecked = all.filter((entry) => entry.needsVerification).length
  return {
    heading: `${boss?.name ?? 'Trash'} Loot`,
    lines: columns(all.map((entry) => [entry.name, kindOf(entry)] as const)),
    notes: [
      `${raidShortName(raid)}. Read from Wowhead ${raidLootFetchedAt}.`,
      ...(unchecked ? [`${unchecked} of ${all.length} aren't fully verified yet.`] : []),
    ],
  }
}

/** `/loot <raid or boss>`: a raid's table, a few drops a boss, or everything one boss drops. */
export async function loot(text: string): Promise<Reply> {
  const found = find(text, ['raid', 'boss'], 'raid or boss')
  if ('reply' in found) return found.reply
  const { target } = found.entry
  if (target.kind !== 'raid' && target.kind !== 'boss') throw new Error(`${found.entry.key} is not a raid or a boss`)

  const raid = sampleRaids.find(({ id }) => id === target.raidId)
  if (!raid) throw new Error(`No raid ${target.raidId}`)
  if (target.kind === 'raid') return wholeRaid(raid)
  const source = lootSources(raid).find(({ boss }) => boss?.id === target.bossId)
  if (!source) throw new Error(`No loot for ${target.bossId}`)
  return oneBoss(source)
}
