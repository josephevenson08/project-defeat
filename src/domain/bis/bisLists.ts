import rawRankings from './bisRankings.json' with { type: 'json' }
import rawRecommendations from './bisRecommendations.json' with { type: 'json' }
import type { TbcClass, TbcSpec } from '../character/characterTypes'
import type { GearSlot } from '../gear/gearSlots'
import { getItemByWowItemId, isWithinDefaultPhase } from '../gear/itemCatalogue'
import { isItemCompatibleWithGearSlot } from '../gear/slotCompatibility'
import { getVisibleGearSlotsForSpec } from '../gear/slotVisibility'
import type { BisList, RankedGearEntry } from './bisTypes'
import { parseRankedSource } from './rankedSource'
import { CURRENT_PHASE, type PhaseId } from '../phase'

/**
 * Phase 2 BiS rankings, generated from the Wowhead class guides by `tools/ingest/ingest-bis.mjs`.
 *
 * These replace 27 hand-written files that were one item deep — nearly every slot offered a single
 * option while the panel labelled it "1 ranked", presenting one guess as a considered ranking. The
 * guides carry four or five real options per slot, which is what the feature was missing.
 *
 * Entries are keyed by `wowItemId` in the generated data and resolved to catalogue ids here, so a
 * ranking survives the catalogue being re-ingested under different slugs. An entry whose item is not
 * in the catalogue is dropped rather than rendered as a dead id — `tools/ingest/supplement-items.mjs`
 * exists to keep that count at zero, and the test suite asserts it.
 */

type RawEntry = {
  rank: number
  wowItemId: number
  note?: string
  source?: string
  section: string
}

type RawSpec = {
  className: string
  spec: string
  phase: number
  sourceName: string
  sourceUrl: string
  slots: Record<string, RawEntry[]>
}

type RawRecommendation = { gems: Record<string, string>; enchants: Record<string, string> }

/**
 * Gem and enchant picks per spec, from the Wowhead enchants-and-gems guides.
 *
 * These are published separately from the BiS gear guides — a discovery pass over all 24 of those
 * found no gem or enchant section at all — so they arrive as their own dataset and are attached here.
 */
const recommendationsBySpec = rawRecommendations.specs as Record<string, RawRecommendation>

function recommendationFor(spec: RawSpec): RawRecommendation | undefined {
  return recommendationsBySpec[`${spec.className}|${spec.spec}`]
}

/**
 * The entry with the guide's gem and enchant advice when it is the top pick, and without it otherwise.
 *
 * Only the top pick carries it. The guides recommend one enchant per slot and one gem per socket
 * colour for the spec as a whole, not per ranked alternative, so hanging them off every row would
 * imply a precision the source does not have.
 *
 * **Applied after the ranks are made dense, not while the rows are read.** Reading `raw.rank` here
 * gave the advice to the guide's #1, which is not always the slot's #1 once phase drops and slot
 * moves are settled: Claw of the Phoenix is #2 in Hunter's weapons table and the only off hand, so
 * every Hunter's off hand came out unenchanted and "Equip the recommended set" left it that way.
 */
function withAdvice(entry: RankedGearEntry, spec: RawSpec): RankedGearEntry {
  if (entry.rank !== 1) return entry

  const recommended = recommendationFor(spec)
  const sockets = getItemByWowItemId(entry.wowItemId ?? 0)?.sockets
  const enchantId = recommended?.enchants[entry.slot]
  const gemIds = sockets?.length ? sockets.map((socket) => recommended?.gems[socket] ?? '') : undefined

  return {
    ...entry,
    ...(enchantId ? { recommendedEnchantId: enchantId } : {}),
    ...(gemIds?.some(Boolean) ? { recommendedGemIds: gemIds } : {}),
  }
}

function toEntry(raw: RawEntry, slot: GearSlot, spec: RawSpec): RankedGearEntry | undefined {
  const item = getItemByWowItemId(raw.wowItemId)
  if (!item) return undefined

  // The guide's own label ("Best Overall", "Threat Alternative") is kept verbatim: it carries the
  // reason a pick sits where it does, which a bare rank number throws away.
  //
  // **The source text stays in the note as well as being parsed, and that is deliberate.** The
  // structured `source` below is what the app can filter and group on, but it is an interpretation —
  // the note keeps the guide's own words, so a placement can always be checked against what Wowhead
  // actually wrote rather than against what this repo made of it.
  const notes = [raw.note, raw.source].filter(Boolean).join(' — ') || undefined

  /*
   * Where the item comes from, lifted out of that same string into something queryable.
   *
   * Every ranked row has carried this text since the guides were first ingested, and until now it
   * only ever reached the screen as prose — which meant "which of my BiS pieces drop in Serpentshrine"
   * and "what do I need to craft" were unanswerable against data that already held both answers. The
   * panel's `sourceDetails` has been reading `entry.source` the whole time and finding it empty.
   */
  const source = parseRankedSource(raw.source)

  return {
    className: spec.className as TbcClass,
    spec: spec.spec as TbcSpec,
    phase: spec.phase,
    slot,
    rank: raw.rank,
    itemId: item.id,
    wowItemId: raw.wowItemId,
    sourceName: spec.sourceName,
    sourceUrl: spec.sourceUrl,
    notes,
    ...(raw.note ? { label: raw.note } : {}),
    ...(raw.source ? { sourceText: raw.source } : {}),
    ...(source ? { source } : {}),
  }
}

/**
 * Ranked entries dropped for naming gear later than `defaultMaxPhase` in `itemCatalogue`.
 *
 * Exported so it is asserted rather than described. A silent filter is exactly the kind of thing that
 * would quietly grow — if raising the phase ceiling ever opens these up, this reaching 0 is the
 * signal, and a test pins the current figure so a change has to be deliberate.
 */
export let excludedByPhase = 0

function buildLists(): BisList[] {
  const lists: BisList[] = []
  excludedByPhase = 0

  for (const spec of Object.values(rawRankings.specs) as RawSpec[]) {
    const entries: RankedGearEntry[] = []
    for (const [section, rows] of Object.entries(spec.slots)) {
      /*
       * Wowhead's Phase 2 guides rank a few items Phase 2 cannot reach, labelled in their own notes
       * as "Optional", "Alternative" or "Seasonal". Both were verified against the item's real source
       * rather than trusted from the phase number: Band of Eternity is the reward from *Champion's
       * Pledge*, which requires Scale of the Sands — the Mount Hyjal faction, Phase 3 — and Hailstone
       * Pendant comes from the Ice Chest that Ahune drops in the Slave Pens during the Midsummer
       * event, added in 2.4. wowsims' phase values are right in both cases.
       *
       * They are dropped rather than shown greyed out, because this panel's rows carry a working
       * Equip button and the Gear panel will not list these items at all — so leaving them in offers
       * a player gear the rest of the app then refuses to acknowledge. Dropped *here* rather than in
       * the panel so every consumer sees one consistent Phase 2 list.
       */
      const inPhase = rows.filter((row) => {
        const item = getItemByWowItemId(row.wowItemId)
        return item ? isWithinDefaultPhase(item) : true
      })
      excludedByPhase += rows.length - inPhase.length

      for (const row of inPhase.slice().sort((a, b) => a.rank - b.rank)) {
        const item = getItemByWowItemId(row.wowItemId)
        if (!item) continue

        /*
         * **The section decides the slot, unless the item physically cannot go there.**
         *
         * An earlier rule said the item's own slot always wins, and that was half right. It is right
         * for "Claw of the Phoenix", which Wowhead files under a Hunter *Main Hand* heading while the
         * item is off-hand only — trusting the heading would offer it as a main hand it can never
         * occupy. It is wrong in the other direction, which is the common one: a **one-hander is
         * catalogued `Main Hand`** but is perfectly legal in the off hand, so every one-hander the
         * guide ranked in its "Off Hand" section was being filed under Main Hand instead.
         *
         * That threw away the guide's whole point — which hand the pick is *for* — and collided two
         * rankings in one slot. A Fury warrior's Main Hand read `#1 #1 #2 #2 #3 #3 #4 #4`, because
         * all four off-hand picks landed on top of all four main-hand picks.
         *
         * `isItemCompatibleWithGearSlot` already encodes the asymmetry, including the one-hander
         * case, so the rule is simply: honour the section when the item fits it, fall back to the
         * catalogue when it does not. Exactly six entries move, all of them one-handers returning to
         * the off hand where the guide ranked them.
         *
         * Paired slots are deliberately *not* duplicated. The guides publish one "Ring Jewelry" or
         * "Trinkets" list because a player picks two from it, and the BiS panel already renders an
         * equip button per paired slot on each row. Listing the entry under both Trinket 1 and
         * Trinket 2 showed every trinket twice for no added information.
         */
        const sectionSlot = section as GearSlot
        const slot = isItemCompatibleWithGearSlot(item, sectionSlot) ? sectionSlot : item.slot

        const entry = toEntry(row, slot, spec)
        if (entry) entries.push(entry)
      }
    }

    // The guides publish a single "Weapons" section for dual-wielding specs, covering both hands. If
    // the spec shows an off-hand slot and the guide gave it no list of its own, the one-handers it
    // ranked for the main hand are legitimate off-hand picks — a two-hander or a main-hand-only
    // weapon is not, so those are left out rather than fanned across.
    const hasOffHand = entries.some((entry) => entry.slot === 'Off Hand')
    if (!hasOffHand && getVisibleGearSlotsForSpec(spec.className as TbcClass, spec.spec as TbcSpec).includes('Off Hand')) {
      const oneHanders = entries.filter(
        (entry) => entry.slot === 'Main Hand' && getItemByWowItemId(entry.wowItemId ?? 0)?.handType === 'One Hand',
      )
      entries.push(...oneHanders.map((entry, index) => ({ ...entry, slot: 'Off Hand' as GearSlot, rank: index + 1 })))
    }

    /*
     * Ranks are made dense **per final slot**, which is the grouping the panel actually renders, and
     * the last step because everything above can change which slot an entry lands in.
     *
     * Two things leave gaps otherwise. A phase drop removes a rank outright. And an item can move
     * slots — "Claw of the Phoenix" is ranked #2 in Hunter's Main Hand section and is off-hand only,
     * so Main Hand was left reading `#1 #3 #4` with nothing to explain the missing #2.
     *
     * Relative order is untouched; this only closes holes. It can move an entry to rank 1, which is
     * why `withAdvice` runs after it: the advice is published per spec rather than per item, so it
     * belongs on whatever is genuinely best in the slot rather than on a row that is no longer in it.
     */
    const nextRankBySlot = new Map<GearSlot, number>()
    for (const entry of [...entries].sort((a, b) => a.rank - b.rank)) {
      const next = (nextRankBySlot.get(entry.slot) ?? 0) + 1
      nextRankBySlot.set(entry.slot, next)
      entry.rank = next
    }

    lists.push({
      id: `${spec.className}-${spec.spec}-phase-${spec.phase}`.toLowerCase().replaceAll(' ', '-'),
      className: spec.className as TbcClass,
      spec: spec.spec as TbcSpec,
      phase: spec.phase,
      title: `${spec.spec} ${spec.className} Phase ${spec.phase} Ranked List`,
      sourceName: spec.sourceName,
      sourceUrl: spec.sourceUrl,
      entries: entries.map((entry) => withAdvice(entry, spec)),
    })
  }

  return lists.sort((a, b) => a.className.localeCompare(b.className) || a.spec.localeCompare(b.spec))
}

/**
 * Every phase's ranked lists, and the app's phase's. Each list carries the phase its guide was for,
 * so a later phase's lists can sit beside today's and the lookups pick by phase (Track A, package 2,
 * 2026-12-14). Every list today is Phase 2, so the two are the same.
 */
export const allBisLists: readonly BisList[] = buildLists()
export const bisLists: readonly BisList[] = allBisLists.filter((list) => list.phase === CURRENT_PHASE)

/** When Wowhead's 27 Phase 2 guides were fetched, as an ISO date, for the source lines under the top bar. */
export const bisRankingsFetchedAt: string | undefined = rawRankings.fetchedAt

/**
 * The guide's gem for each socket colour and enchant for each slot, for one spec.
 *
 * Published for the spec as a whole rather than per item, so Ranked Gear fits every item in a slot
 * out with them, the way a player would; the lists themselves still hang them on rank 1 only.
 */
export function getGuideRecommendation(className: TbcClass, spec: TbcSpec): RawRecommendation | undefined {
  return recommendationsBySpec[`${className}|${spec}`]
}

export function getBisListForSpec(className: TbcClass, spec: TbcSpec, phase: PhaseId = CURRENT_PHASE) {
  return allBisLists.find((list) => list.className === className && list.spec === spec && list.phase === phase)
}

/** Throws rather than returning undefined, so a missing spec fails at import instead of rendering empty. */
export function requireBisList(className: TbcClass, spec: TbcSpec, phase: PhaseId = CURRENT_PHASE): BisList {
  const list = getBisListForSpec(className, spec, phase)
  if (!list) throw new Error(`No Phase ${phase} BiS list for ${className} ${spec}`)
  return list
}
