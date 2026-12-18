// Shared fetch/unescape helpers for the BiS guide scripts.
//
// Kept separate so importing them does not drag in another script's top-level report as a side
// effect — which is exactly what happened when the ingester imported the discovery pass.

import { mkdirSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GUIDE_BASE } from './bis-guides.mjs'
import { notSavedError, SAVED_ONLY, savedPage } from './saved-pages.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const CACHE = resolve(HERE, '.cache/bis')

/**
 * Wowhead renders these guides client-side, but the source markup is already in the served HTML as
 * escaped BBCode inside the page's JSON payload. Unescaping the document wholesale is enough to parse
 * it — the BBCode tags are distinctive and nothing else in the page looks like them.
 */
export function unescapePage(raw) {
  return raw.replaceAll('\\/', '/').replaceAll('\\"', '"').replaceAll('\\r\\n', '\n').replaceAll('\\n', '\n')
}

/** When a guide's cached copy was fetched, or undefined if it is not cached. */
export function cachedAt(path) {
  const saved = savedPage(GUIDE_BASE + path)
  if (saved) return saved.savedAt
  const file = resolve(CACHE, `${path.replaceAll('/', '_')}.html`)
  return existsSync(file) ? statSync(file).mtime : undefined
}

/** Fetches a guide, caching to disk so re-runs and re-parses do not re-hit the site. */
export async function fetchGuide(path) {
  // A page the owner saved by hand comes first (saved-pages.mjs), then the cache, then the network.
  const saved = savedPage(GUIDE_BASE + path)
  if (saved) return saved.html
  mkdirSync(CACHE, { recursive: true })
  const file = resolve(CACHE, `${path.replaceAll('/', '_')}.html`)
  if (existsSync(file)) return readFileSync(file, 'utf8')
  if (SAVED_ONLY) throw notSavedError(GUIDE_BASE + path)

  const res = await fetch(GUIDE_BASE + path, { headers: { 'User-Agent': 'project-defeat-bis-ingest' } })
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
  const text = await res.text()
  writeFileSync(file, text)
  await new Promise((r) => setTimeout(r, 400))
  return text
}
