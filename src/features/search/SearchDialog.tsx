import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { SpecIcon } from '../../components/ui/SpecIcon'
import { getQualityColor } from '../../domain/gear/qualityColors'
import { getIconName } from '../../domain/icons/icons'
import { CURRENT_PHASE } from '../../domain/phase'
import { hasBossArt } from '../../domain/raids/bossArt'
import { MIN_QUERY, searchEntries, searchIndex, searchText, type SearchEntry, type SearchTarget } from '../../domain/search'
import { loadRecentSearches, rememberSearch } from './recentSearches'
import { goesTo, splitAtMatches } from './searchWords'

type SearchDialogProps = {
  /** The app's own screens, which only it knows. */
  screens: readonly SearchEntry[]
  /** Why a result cannot be opened just now, when it cannot: an item your spec has no use for. */
  blocked: (target: SearchTarget) => string | undefined
  onOpen: (target: SearchTarget) => void
  onClose: () => void
}

type Section = { id: string; label: string; entries: readonly SearchEntry[]; total: number }

/**
 * Search across the whole app, on Ctrl K (Cmd K) or the top bar's button.
 *
 * Items, bosses, raids, specs, professions and the app's own screens, each row naming the tab it opens
 * in. Before anything is typed it lists what you opened last and every screen, so the same box is also
 * the quick way around with a keyboard. Raids keeps its own loot search, which shows every drop with
 * its rank for your spec; this one is for getting somewhere.
 *
 * It is the browser's own modal `<dialog>`: the page behind it cannot be reached or read, Escape
 * closes it, and closing puts the focus back where it was. Focus never leaves the text box. The arrow
 * keys move a highlighted row that `aria-activedescendant` names, the pattern a screen reader knows as
 * a combobox.
 */
export function SearchDialog({ screens, blocked, onOpen, onClose }: SearchDialogProps) {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  // Read once per opening: picking something closes the dialog, so the list cannot go stale under it.
  const [recent] = useState(loadRecentSearches)

  // A layout effect, because its cleanup still has the dialog in the page: closing it there is what
  // hands the focus back. Removing an open dialog would drop the focus on the body instead.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    inputRef.current?.focus()
    return () => dialog?.close()
  }, [])

  const searching = searchText(query).length >= MIN_QUERY
  const sections = useMemo<readonly Section[]>(() => {
    const everything = [...screens, ...searchIndex()]
    if (searching) return searchEntries(query, everything)

    const opened = recent.flatMap((key) => everything.find((entry) => entry.key === key) ?? [])
    return [
      ...(opened.length ? [{ id: 'recent', label: 'Opened lately', entries: opened, total: opened.length }] : []),
      { id: 'screens', label: 'Go to', entries: screens, total: screens.length },
    ]
  }, [query, searching, screens, recent])

  const rows = sections.flatMap((section) => section.entries.map((entry) => ({ section, entry })))
  const activeIndex = Math.min(active, rows.length - 1)
  const rowId = (index: number) => `${id}-row-${index}`
  const total = sections.reduce((sum, section) => sum + section.total, 0)

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, query])

  function open(entry: SearchEntry) {
    if (blocked(entry.target)) return
    rememberSearch(entry.key)
    onOpen(entry.target)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (rows.length) setActive((activeIndex + (event.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length)
    } else if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      const row = rows[activeIndex]
      if (row) open(row.entry)
    }
  }

  /** The row each section starts at: the arrow keys count straight through them all. */
  const starts = sections.map((_, at) => sections.slice(0, at).reduce((sum, section) => sum + section.entries.length, 0))

  return (
    <dialog
      ref={dialogRef}
      className="search-dialog"
      aria-label="Search the whole app"
      // Escape, and a phone's back gesture.
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The dialog's own box is filled by its contents, so a press that lands on the element itself is on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      data-testid="search-dialog"
    >
      <div className="search-box">
        <div className="search-field">
          <SearchGlyph />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search items, bosses, specs and professions"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={activeIndex >= 0 ? rowId(activeIndex) : undefined}
            aria-autocomplete="list"
            placeholder="Dragonspine Trophy, Gruul, Fury…"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            data-testid="search-input"
          />
          <button type="button" className="search-close" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="search-list" id={`${id}-list`} role="listbox" aria-label="Results" ref={listRef}>
          {sections.map((section, at) => (
            <div key={section.id} role="group" aria-labelledby={`${id}-${section.id}`} className="search-group">
              <div className="search-group-head" id={`${id}-${section.id}`} role="presentation">
                {section.label}
                {section.total > section.entries.length && (
                  <small>
                    {' '}
                    {section.entries.length} of {section.total}
                  </small>
                )}
              </div>
              {section.entries.map((entry, offset) => {
                const row = starts[at] + offset
                const why = blocked(entry.target)
                return (
                  <div
                    key={entry.key}
                    id={rowId(row)}
                    role="option"
                    aria-selected={row === activeIndex}
                    aria-disabled={why ? true : undefined}
                    className="search-row"
                    // On a move, not on entering: a list scrolling under a still pointer must not take the highlight.
                    onMouseMove={() => setActive(row)}
                    onClick={() => open(entry)}
                  >
                    <EntryPicture entry={entry} />
                    <span className="search-row-text">
                      <span className="search-row-name" style={entry.quality ? { color: getQualityColor(entry.quality) } : undefined}>
                        {searching ? splitAtMatches(entry.name, query).map((part, piece) => (piece % 2 ? <mark key={piece}>{part}</mark> : part)) : entry.name}
                      </span>
                      {entry.detail && <span className="search-row-detail">{entry.detail}</span>}
                    </span>
                    <span className="search-row-goes">{why ?? goesTo(entry.target)}</span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        {searching && rows.length === 0 && (
          <p className="search-none" data-testid="search-none">
            Nothing in Phase {CURRENT_PHASE} matches “{query.trim()}”. Try part of a name, such as “trophy”, “vashj” or “resto”.
          </p>
        )}
        <p className="visually-hidden" role="status">
          {searching && rows.length > 0 ? `${total} ${total === 1 ? 'result' : 'results'}` : ''}
        </p>
        <p className="search-keys" aria-hidden="true">
          <kbd>↑</kbd> <kbd>↓</kbd> to choose · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close
        </p>
      </div>
    </dialog>
  )
}

function SearchGlyph() {
  return (
    <svg className="search-glyph" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  )
}

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`

/** The picture beside a row: an item's icon in its quality's frame, a spec's in its class ring, a boss's portrait. */
function EntryPicture({ entry }: { entry: SearchEntry }) {
  const { target } = entry
  if (target.kind === 'spec') return <SpecIcon className={target.className} spec={target.spec} size={28} />

  if (target.kind === 'boss' || target.kind === 'raid') {
    const art = target.kind === 'boss' && hasBossArt(target.bossId) ? `raids/bosses/${target.bossId}.jpg` : `raids/${target.raidId}.jpg`
    return <span className="search-portrait" style={{ backgroundImage: `url(${asset(art)})` }} aria-hidden="true" />
  }

  if (target.kind === 'screen') {
    // A planner view is `planner/gear`, and takes the planner's colour.
    const style = { '--screen': `var(--tab-${target.id.split('/')[0]})` } as CSSProperties
    return <span className="search-portrait search-portrait-screen" style={style} aria-hidden="true" />
  }

  const icon = entry.icon ?? getIconName(entry.wowItemId)
  return (
    <span className={`loot-icon loot-icon-${entry.quality?.toLowerCase() ?? 'none'}`} style={{ '--loot-icon-size': '28px' } as CSSProperties} aria-hidden="true">
      {icon && <img src={asset(`icons/${icon}.jpg`)} alt="" width={28} height={28} loading="lazy" decoding="async" />}
    </span>
  )
}
