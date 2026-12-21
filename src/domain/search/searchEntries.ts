import type { SearchEntry, SearchGroup, SearchGroupId } from './searchTypes'

/** Fewer letters than this match too much to be a search. */
export const MIN_QUERY = 2

const GROUPS: readonly { id: SearchGroupId; label: string; limit: number }[] = [
  { id: 'screen', label: 'Go to', limit: 5 },
  { id: 'boss', label: 'Bosses', limit: 5 },
  { id: 'raid', label: 'Raids', limit: 5 },
  { id: 'spec', label: 'Specs', limit: 5 },
  { id: 'profession', label: 'Professions', limit: 5 },
  { id: 'item', label: 'Items', limit: 8 },
]

/**
 * Text as it is compared: lower case, accents and apostrophes dropped, everything else that is not a
 * letter or digit a space. "Gruul's Lair", "gruuls lair" and "GRUUL’S LAIR" are the same search.
 */
export function searchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

type Prepared = { name: string; about: string; aliases: ReadonlySet<string> }

/** An entry's text never changes, so it is worked out once and kept with it. */
const prepared = new WeakMap<SearchEntry, Prepared>()

function prepare(entry: SearchEntry): Prepared {
  const known = prepared.get(entry)
  if (known) return known
  const about = (entry.about ?? []).map(searchText).filter(Boolean)
  // Padded with spaces, so "starts a word" is one `includes` rather than a pattern per word.
  const next = { name: ` ${searchText(entry.name)} `, about: ` ${about.join(' ')} `, aliases: new Set(about) }
  prepared.set(entry, next)
  return next
}

/** The whole name, letter for letter. */
const EXACT = 7

/**
 * How well an entry answers a search, 0 for not at all: the whole name, then whole words that begin it,
 * whole words inside it (or another name for it, "SSC"), the start of the name, the start of a word in
 * it, every word somewhere in it, and last, words found only in what it is about ("gruul trinket").
 */
function matchStrength(entry: SearchEntry, query: string, words: readonly string[]): number {
  const { name, about, aliases } = prepare(entry)
  if (name === ` ${query} `) return EXACT
  if (name.startsWith(` ${query} `)) return 6
  if (name.includes(` ${query} `)) return 5
  // An item's slot and boss are not other names for it, so only the rest can be found by an alias.
  if (entry.group !== 'item' && aliases.has(query)) return 5
  if (name.startsWith(` ${query}`)) return 4
  if (words.every((word) => name.includes(` ${word}`))) return 3
  if (words.every((word) => word.length > 1 && name.includes(word))) return 2
  if (words.every((word) => name.includes(` ${word}`) || about.includes(` ${word}`))) return 1
  return 0
}

/**
 * Where a group stands, by its best match.
 *
 * **Items give way.** There are a hundred items for every boss, and dozens of them carry a boss's or a
 * spec's name, so on equal terms "vashj" led with Vashj's Vial Remnant and buried Lady Vashj. An item
 * leads only when its whole name was typed, or when nothing else begins with the search.
 */
const standing = (id: SearchGroupId, best: number) => (id === 'item' && best < EXACT ? Math.min(best, 3.5) : best)

/**
 * The entries that answer a search, grouped by what they are, the group holding the best match first.
 * The first entry of the first group is the best answer there is, and the one Enter opens.
 */
export function searchEntries(text: string, entries: Iterable<SearchEntry>): SearchGroup[] {
  const query = searchText(text)
  if (query.length < MIN_QUERY) return []
  const words = query.split(' ')

  const found = new Map<SearchGroupId, { entry: SearchEntry; strength: number }[]>()
  for (const entry of entries) {
    const strength = matchStrength(entry, query, words)
    if (!strength) continue
    const group = found.get(entry.group)
    if (group) group.push({ entry, strength })
    else found.set(entry.group, [{ entry, strength }])
  }

  return GROUPS.flatMap(({ id, label, limit }) => {
    const matches = found.get(id)
    if (!matches) return []
    matches.sort(
      (a, b) => b.strength - a.strength || (b.entry.weight ?? 0) - (a.entry.weight ?? 0) || a.entry.name.localeCompare(b.entry.name),
    )
    return [{ standing: standing(id, matches[0].strength), group: { id, label, total: matches.length, entries: matches.slice(0, limit).map((match) => match.entry) } }]
  })
    .sort((a, b) => b.standing - a.standing)
    .map(({ group }) => group)
}
