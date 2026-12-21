/**
 * The last few things opened from the search, newest first, kept in this browser.
 *
 * **Keys only, never names or places.** An entry is looked up in today's index each time, so a recent
 * item always shows today's data, and one that has left the app simply stops being listed.
 */
const STORAGE_KEY = 'project-defeat:recent-searches:v1'
const LIMIT = 6

/** Storage can throw rather than return nothing (private windows, a full quota); then there are no recents. */
export function loadRecentSearches(): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === 'string').slice(0, LIMIT) : []
  } catch {
    return []
  }
}

export function rememberSearch(key: string) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([key, ...loadRecentSearches().filter((known) => known !== key)].slice(0, LIMIT)))
  } catch {
    // Not remembered, which costs nothing but the shortcut.
  }
}
