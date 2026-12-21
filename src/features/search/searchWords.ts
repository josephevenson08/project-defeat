import { searchText, type SearchTarget } from '../../domain/search'

/** Where opening a result takes you, printed on its row so the jump is no surprise. */
export function goesTo(target: SearchTarget): string {
  switch (target.kind) {
    case 'screen':
      return ''
    case 'raid':
    case 'boss':
    case 'drop':
      return 'Raids'
    case 'spec':
      return 'Tier lists'
    case 'profession':
      return 'Professions'
    case 'item':
      return 'Compare'
  }
}

/** A name in alternating pieces, the searched-for letters at the odd positions, apostrophes or not. */
export function splitAtMatches(name: string, query: string): string[] {
  const words = searchText(query).split(' ').filter(Boolean)
  if (words.length === 0) return [name]
  // `searchText` leaves only letters and digits, so nothing here needs escaping.
  return name.split(new RegExp(`(${words.map((word) => [...word].join("['’]?")).join('|')})`, 'gi'))
}

const onMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)

/** The shortcut as this keyboard prints it. Either key works on either machine. */
export const SEARCH_SHORTCUT = onMac ? '⌘ K' : 'Ctrl K'
