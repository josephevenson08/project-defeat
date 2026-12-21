import { CURRENT_PHASE } from '../../src/domain/phase'
import { searchEntries, searchIndex, searchText, type SearchEntry, type SearchGroupId } from '../../src/domain/search'
import type { Reply } from './reply'

/**
 * Turning what someone typed into one spec, item, raid or boss, with the same index as the app's Ctrl K.
 *
 * Picking a suggestion sends its key, which is exact. Typed text is matched on names first, so
 * "karazhan" is the raid and not the eleven bosses who live in it, then on everything else an entry
 * answers to ("SSC", "BM"). Text that fits several things asks which, rather than guessing.
 */

/** What players say for a spec or a raid, where it does not begin the real name or begins another's too. */
const NICKNAMES: Partial<Record<SearchGroupId, Readonly<Record<string, string>>>> = {
  spec: {
    pally: 'paladin', lock: 'warlock', destro: 'destruction', enhance: 'enhancement', mm: 'marksmanship', sv: 'survival',
    boomkin: 'balance druid', moonkin: 'balance druid', cat: 'feral druid', bear: 'feral druid', spriest: 'shadow priest',
  },
  // Fathom-Lord Karathress begins with it as well.
  raid: { kara: 'karazhan' },
}

/** Discord shows at most this many suggestions. */
export const SUGGESTIONS = 25

const inGroups = (groups: readonly SearchGroupId[]) => searchIndex().filter((entry) => groups.includes(entry.group))

const spelledOut = (text: string, groups: readonly SearchGroupId[]) => {
  const known = Object.assign({}, ...groups.map((group) => NICKNAMES[group])) as Record<string, string>
  return searchText(text)
    .split(' ')
    .map((word) => (Object.hasOwn(known, word) ? known[word] : word))
    .join(' ')
}

/** Every word typed begins a word of the name. */
const isNamed = (entry: SearchEntry, words: readonly string[]) => {
  const name = ` ${searchText(entry.name)} `
  return words.every((word) => name.includes(` ${word}`))
}

function matches(text: string, groups: readonly SearchGroupId[]): SearchEntry[] {
  const query = spelledOut(text, groups)
  if (!query) return []
  const pool = inGroups(groups)
  const exact = pool.filter((entry) => searchText(entry.name) === query)
  if (exact.length) return exact.slice(0, 1)
  const named = pool.filter((entry) => isNamed(entry, query.split(' ')))
  if (named.length) {
    return named.sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || (b.weight ?? 0) - (a.weight ?? 0) || a.name.localeCompare(b.name))
  }
  // By another name, one group at a time: "SSC" is the raid before it is that raid's bosses.
  for (const group of groups) {
    const found = searchEntries(query, inGroups([group])).flatMap((result) => result.entries)
    if (found.length) return found
  }
  return []
}

export type Found = { entry: SearchEntry } | { reply: Reply }

/** Typed text is shown back inside a sentence, so it is kept short and without formatting marks. */
export const quoted = (text: string) => `"${text.replace(/[^\p{L}\p{N}' :,.-]/gu, '').slice(0, 60)}"`

export function find(text: string, groups: readonly SearchGroupId[], what: string): Found {
  const picked = inGroups(groups).find((entry) => entry.key === text)
  if (picked) return { entry: picked }

  const found = matches(text, groups)
  if (found.length === 1) return { entry: found[0] }
  if (!found.length) return { reply: { quiet: true, lines: [`No ${what} matches ${quoted(text)}. Try part of the name.${groups.includes('spec') ? '' : ` I know Phase ${CURRENT_PHASE} and earlier.`}`] } }

  const shown = found.slice(0, 5)
  const more = found.length - shown.length
  return {
    reply: {
      quiet: true,
      lines: [`${quoted(text)} could be any of these. Ask again with the full name:`, ...shown.map((entry) => `- ${entry.name}`), ...(more ? [`+${more} more`] : [])],
    },
  }
}

export type Suggestion = { name: string; value: string }

/** What Discord offers while someone types. The name says where an item is from, since many are alike. */
export function suggest(text: string, groups: readonly SearchGroupId[]): Suggestion[] {
  const found = searchText(text) ? matches(text, groups) : groups.includes('item') ? [] : inGroups(groups)
  return found.slice(0, SUGGESTIONS).map((entry) => ({
    name: (entry.group === 'spec' ? entry.name : `${entry.name} (${entry.detail})`).slice(0, 100),
    value: entry.key,
  }))
}
