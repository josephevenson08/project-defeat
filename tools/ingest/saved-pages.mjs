// Pages saved by hand from a browser, read in place of fetching.
//
// Why this exists
// ---------------
// Wowhead refuses this project's scripts (since 2026-10-13). On 2026-12-18 the owner chose to save the
// pages by hand (the plan's questions 10 and 19) rather than switch sources or wait, so the data keeps
// coming from the same site as everything already in the app. The ingests read a saved page first,
// then their own cache, and only then the network; with `--saved` they never touch the network and
// name each page that is still missing.
//
// How a page is recognised
// ------------------------
// By its content, never its file name: a browser names the file after the page title, and the owner
// should not have to rename sixty files. Every Wowhead page states its own address in
// `<link rel="canonical">` (and `og:url`), and a page saved as "Webpage, Complete" also carries a
// `<!-- saved from url=... -->` comment. Any of the three identifies it.
//
// Save pages with Ctrl+S as **"Webpage, HTML Only"**. That keeps the page source as the site sent it,
// which is where Wowhead embeds the data the ingests read (the guide BBCode, the loot `Listview`).
// Each ingest checks for its own marker and stops with a clear message if a saved file lacks it.
//
// Run `node tools/ingest/saved-pages.mjs` for the list of pages wanted and which are already saved.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

/** Where the owner drops saved pages. Ignored by git: these are Wowhead's pages, not ours to publish. */
export const SAVED_DIR = resolve(HERE, 'saved-pages')

/** `--saved` (or `PD_SAVED_PAGES=1`): read saved pages and the cache only, never the network. */
export const SAVED_ONLY = process.argv.includes('--saved') || process.env.PD_SAVED_PAGES === '1'

/** `https://www.wowhead.com/tbc/guide/x/?a=1#b` -> `https://www.wowhead.com/tbc/guide/x` */
export function normalizeUrl(url) {
  const parsed = new URL(url)
  const path = parsed.pathname.replace(/\/+$/, '')
  return `https://${parsed.hostname.toLowerCase()}${path}`
}

/** The address a saved page states for itself, or undefined. */
export function statedUrl(html) {
  const found =
    html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i)?.[1] ??
    html.match(/<link[^>]+href="([^"]+)"[^>]+rel="canonical"/i)?.[1] ??
    html.match(/<meta[^>]+property="og:url"[^>]+content="([^"]+)"/i)?.[1] ??
    html.match(/<!-- saved from url=\(\d+\)(\S+) -->/i)?.[1]
  if (!found) return undefined
  try {
    return normalizeUrl(found.replaceAll('&amp;', '&'))
  } catch {
    return undefined
  }
}

let index

/** Every saved page, keyed by the address it states. Read once per run. */
export function savedIndex() {
  if (index) return index
  index = new Map()
  if (!existsSync(SAVED_DIR)) return index
  for (const name of readdirSync(SAVED_DIR)) {
    if (!/\.html?$/i.test(name)) continue
    const file = resolve(SAVED_DIR, name)
    const html = readFileSync(file, 'utf8')
    const url = statedUrl(html)
    const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? ''
    const entry = { file, name, url, title, html, savedAt: statSync(file).mtime }
    const key = url ?? `unrecognised:${name}`
    // Two saves of one page: the newer wins, and the run says so rather than picking silently.
    const seen = index.get(key)
    if (seen) console.warn(`saved twice: ${seen.name} and ${name} both state ${url}; using the newer`)
    if (!seen || seen.savedAt < entry.savedAt) index.set(key, entry)
  }
  return index
}

/** The saved page for `url`, or undefined. */
export function savedPage(url) {
  return savedIndex().get(normalizeUrl(url))
}

/** The error an ingest raises under `--saved` for a page nobody has saved yet. */
export function notSavedError(url) {
  return new Error(
    `not saved: ${url}\n  Open it in a browser, press Ctrl+S, choose "Webpage, HTML Only", save it into tools/ingest/saved-pages/, and run again.`,
  )
}

/** Guide pages wanted for Track B, by the owner's 2026-12-18 answers (Phase 4 directly, one list per spec). */
const PHASE_4_GUIDE = (slug) => `https://www.wowhead.com/tbc/guide/${slug}-za-phase-4-best-in-slot-gear-burning-crusade`

/**
 * What to save. `url` where the plan records the address (read on Days 7 to 38, or seen in search
 * titles on Day 47), so the checklist can link it; otherwise `find`, words the page title must contain, and the owner finds the
 * page from Wowhead's guide index. Guessed addresses are not listed as addresses. Boss names are the
 * plan's (Day 4 and 6 reads); the Illidari Council's loot may sit on a member's page rather than one
 * titled for the Council, and package 4 settles which from the saved pages.
 */
export const WANTED = [
  { group: 'Tier lists (package 7)', label: 'DPS tier list', url: 'https://www.wowhead.com/tbc/guide/dps-rankings-tier-list-pve-burning-crusade-classic-wow' },
  { group: 'Tier lists (package 7)', label: 'Healer tier list', url: 'https://www.wowhead.com/tbc/guide/healer-rankings-tier-list-pve-burning-crusade-classic-wow' },
  { group: 'Tier lists (package 7)', label: 'Tank tier list', url: 'https://www.wowhead.com/tbc/guide/tank-rankings-tier-list-pve-burning-crusade-classic-wow' },

  ...[
    ['Balance Druid', 'balance-druid-dps'],
    ['Feral Druid', 'feral-druid-dps'],
    ['Restoration Druid', 'druid-healer'],
    ['Beast Mastery Hunter', 'beast-mastery-hunter-dps'],
    ['Marksmanship Hunter', null],
    ['Survival Hunter', 'survival-hunter-dps'],
    ['Arcane Mage', 'arcane-mage-dps'],
    ['Fire Mage', 'fire-mage-dps'],
    ['Frost Mage', 'frost-mage-dps'],
    ['Holy Paladin', 'holy-paladin-healer'],
    ['Protection Paladin', 'paladin-tank'],
    ['Retribution Paladin', 'retribution-paladin-dps'],
    ['Discipline and Holy Priest (one guide)', 'priest-healer'],
    ['Shadow Priest', 'shadow-priest-dps'],
    ['Rogue, all three specs (one guide)', 'rogue-dps'],
    ['Elemental Shaman', 'elemental-shaman-dps'],
    ['Enhancement Shaman', 'enhancement-shaman-dps'],
    ['Restoration Shaman', 'shaman-healer'],
    ['Affliction Warlock', 'affliction-warlock-dps'],
    ['Demonology Warlock', 'demonology-warlock-dps'],
    ['Destruction Warlock', 'destruction-warlock-dps'],
    ['Arms Warrior', 'arms-warrior-dps'],
    ['Fury Warrior', 'fury-warrior-dps'],
    ['Protection Warrior', 'protection-warrior-tank'],
  ].map(([label, slug]) => ({
    group: 'Phase 4 BiS guides (package 6)',
    label,
    ...(slug ? { url: PHASE_4_GUIDE(slug) } : { find: [...label.split(' ').slice(0, 2), 'Phase 4'] }),
  })),

  ...[
    ['Mount Hyjal', ['Rage Winterchill', 'Anetheron', "Kaz'rogal", 'Azgalor', 'Archimonde']],
    ['Black Temple', ["High Warlord Naj'entus", 'Supremus', 'Shade of Akama', 'Teron Gorefiend', 'Gurtogg Bloodboil', 'Reliquary of Souls', 'Mother Shahraz', 'Illidari Council', 'Illidan Stormrage']],
    ["Zul'Aman", ["Akil'zon", 'Nalorakk', "Jan'alai", 'Halazzi', 'Hex Lord Malacrass', "Zul'jin"]],
  ].flatMap(([raid, bosses]) =>
    bosses.map((boss) => ({ group: `${raid} boss pages (package 4)`, label: boss, find: [boss] })),
  ),
]

function matches(want, entry) {
  if (!entry.url) return false
  if (want.url) return entry.url === normalizeUrl(want.url)
  // Wowhead writes some names with a typographic apostrophe; compare without caring which.
  const plain = (text) => text.toLowerCase().replaceAll('\u2019', "'")
  const title = plain(entry.title)
  return want.find.every((words) => title.includes(plain(words)))
}

// CLI: the checklist.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const saved = [...savedIndex().values()]
  const used = new Set()
  let group
  let have = 0
  for (const want of WANTED) {
    if (want.group !== group) {
      group = want.group
      console.log(`\n${group}`)
    }
    const hit = saved.find((entry) => matches(want, entry))
    if (hit) {
      have++
      used.add(hit)
    }
    const where = want.url ?? `find on Wowhead: title with "${want.find.join('", "')}"`
    console.log(`  ${hit ? '[x]' : '[ ]'} ${want.label.padEnd(40)} ${hit ? `${hit.name} (saved ${hit.savedAt.toISOString().slice(0, 10)})` : where}`)
  }
  const other = saved.filter((entry) => !used.has(entry))
  if (other.length) {
    console.log('\nSaved but not on the list (or not recognised):')
    for (const entry of other) console.log(`  ${entry.name}: ${entry.url ?? 'states no address; save it as "Webpage, HTML Only"'}`)
  }
  console.log(`\n${have} of ${WANTED.length} saved, in ${SAVED_DIR}`)
}
