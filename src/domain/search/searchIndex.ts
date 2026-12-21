import { getRoleForSpec } from '../character/tbcClasses'
import { allItems, isWithinDefaultPhase } from '../gear/itemCatalogue'
import type { GearItem } from '../gear/itemTypes'
import { isObtainable } from '../gear/obtainability'
import { sampleProfessions } from '../professions'
import { getBossesForRaid, lootItem, lootKey, lootKindLabel, lootSources, lootWowItemId, sampleRaids, type Raid, type RaidBoss, type RaidLootEntry } from '../raids'
import { allSpecs } from '../tierlists/specStanding'
import type { SearchEntry } from './searchTypes'

/**
 * Everything the app can be searched for, read off the data it already ships: the raids, bosses and
 * drops of the app's phase and earlier, every spec, every profession, and every item that can be had.
 *
 * Nothing here is written by hand except `RAID_LETTERS`, so new content is searchable the day it is
 * ingested, and raising `CURRENT_PHASE` opens the later raids here as it does everywhere else.
 */

/** The letters players use for a raid where they are not its initials. */
const RAID_LETTERS: Readonly<Record<string, string>> = { 'serpentshrine-cavern': 'SSC' }

/** "Tempest Keep" → "TK". One word has none. */
function initials(name: string): string[] {
  const words = name.split(/[^A-Za-z']+/).filter(Boolean)
  return words.length > 1 ? [words.map((word) => word[0]).join('')] : []
}

/** The short names a raid goes by: "TK", "SSC". */
const raidLetters = (raid: Raid) => [...raid.instanceNames.flatMap(initials), RAID_LETTERS[raid.id] ?? '']

/** The slot as players say it: "Finger", not "Finger 1". */
const slotWord = (slot: string) => slot.replace(/ [12]$/, '')

/** Tempest Keep rather than "Tempest Keep: The Eye", on a line that has to fit a phone. */
const raidName = (raid: Raid) => raid.instanceNames[0] ?? raid.name

function raidEntries(): SearchEntry[] {
  return sampleRaids.map((raid) => ({
    key: `raid:${raid.id}`,
    group: 'raid',
    name: raid.name,
    detail: [`${raid.playerSize} players`, raid.tier, raid.zone].filter(Boolean).join(' · '),
    target: { kind: 'raid', raidId: raid.id },
    about: [...raid.instanceNames, ...raidLetters(raid), raid.tier ?? '', raid.zone, 'raid'],
    weight: raid.phase,
  }))
}

function bossEntries(): SearchEntry[] {
  return sampleRaids.flatMap((raid) =>
    getBossesForRaid(raid.id).map((boss) => ({
      key: `boss:${boss.id}`,
      group: 'boss' as const,
      name: boss.name,
      detail: raidName(raid),
      target: { kind: 'boss' as const, raidId: raid.id, bossId: boss.id },
      about: [raid.name, ...raidLetters(raid), 'boss'],
      weight: raid.phase,
    })),
  )
}

function specEntries(): SearchEntry[] {
  return allSpecs.map(({ className, spec }) => {
    const role = getRoleForSpec(className, spec)
    return {
      key: `spec:${className}|${spec}`,
      group: 'spec',
      name: `${spec} ${className}`,
      detail: role,
      target: { kind: 'spec', className, spec },
      about: [role, ...initials(spec)],
    }
  })
}

function professionEntries(): SearchEntry[] {
  return sampleProfessions.map((profile) => ({
    key: `profession:${profile.profession}`,
    group: 'profession',
    name: profile.profession,
    detail: `${profile.category} profession`,
    target: { kind: 'profession', profession: profile.profession },
    about: [profile.category, 'profession'],
    icon: profile.icon,
  }))
}

/** What an item is, for a search such as "plate head": its slot, armour and weapon type. */
const itemKind = (item: GearItem | undefined) => (item ? [slotWord(item.slot), item.armorType ?? '', item.weaponType ?? ''] : [])

type Place = { raid: Raid; boss?: RaidBoss }

/**
 * Raid drops and the rest of the catalogue, one entry per item.
 *
 * A drop several bosses share is one entry that names them all and opens the first. Drops go first
 * among equal matches: they are what this app has the most to say about, and the catalogue holds a
 * few thousand levelling items whose names read much the same.
 */
function itemEntries(): SearchEntry[] {
  const drops = new Map<string, { entry: RaidLootEntry; places: Place[] }>()
  for (const raid of sampleRaids) {
    for (const { boss, entries } of lootSources(raid)) {
      for (const entry of entries) {
        const key = lootKey(entry)
        const known = drops.get(key)
        if (known) known.places.push({ raid, boss })
        else drops.set(key, { entry, places: [{ raid, boss }] })
      }
    }
  }

  // Magtheridon's Head is two items, one a faction, and one line to anyone looking for it.
  const seen = new Set<string>()
  const fromRaids = [...drops].flatMap(([key, { entry, places }]): SearchEntry[] => {
    const item = lootItem(entry)
    const [first] = places
    const where = [...new Set(places.map(({ raid, boss }) => `${boss ? boss.name : 'Trash'}, ${raidName(raid)}`))]
    const line = [entry.name, ...where].join('|')
    if (seen.has(line)) return []
    seen.add(line)
    return [{
      key: `item:${key}`,
      group: 'item',
      name: entry.name,
      detail: [item ? slotWord(item.slot) : (lootKindLabel(entry) ?? ''), where.join(' · ')].filter(Boolean).join(' · '),
      target: { kind: 'drop', raidId: first.raid.id, ...(first.boss ? { bossId: first.boss.id } : {}), loot: key },
      about: [...itemKind(item), lootKindLabel(entry) ?? '', ...where, ...places.flatMap(({ raid }) => raidLetters(raid))],
      weight: 1000 + (item?.itemLevel ?? 0),
      wowItemId: lootWowItemId(entry),
      quality: item?.quality,
    }]
  })

  const others = allItems
    .filter((item) => item.wowItemId !== undefined && !drops.has(String(item.wowItemId)) && isWithinDefaultPhase(item) && isObtainable(item))
    .map((item): SearchEntry => ({
      key: `item:${item.wowItemId}`,
      group: 'item',
      name: item.name,
      detail: [slotWord(item.slot), item.itemLevel ? `item level ${item.itemLevel}` : ''].filter(Boolean).join(' · '),
      target: { kind: 'item', itemId: item.id, slot: item.slot },
      about: itemKind(item),
      weight: item.itemLevel ?? 0,
      wowItemId: item.wowItemId,
      quality: item.quality,
    }))

  return [...fromRaids, ...others]
}

let built: readonly SearchEntry[] | undefined

/** The index, built the first time anyone searches: about four thousand entries nobody needs at load. */
export function searchIndex(): readonly SearchEntry[] {
  built ??= [...raidEntries(), ...bossEntries(), ...specEntries(), ...professionEntries(), ...itemEntries()]
  return built
}
