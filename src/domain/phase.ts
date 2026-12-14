/**
 * The game and phase every number in the app is for, and the one place the phase is stored.
 *
 * **Phase 2 on purpose.** Later content is live on the Anniversary realms, and the app still targets
 * Phase 2 (Serpentshrine Cavern and Tempest Keep) by the owner's choice: its rankings, loot and tier
 * lists are all Phase 2 data. Saying so on every screen is what stops a later-phase player reading
 * them as current.
 *
 * **One source of truth** (Track A, package 1 of `PLAN_FOR_CURRENT_ITERATION.md`, 2026-12-14). The
 * label, the gear ceiling the pickers and rankings filter on (`defaultMaxPhase` in `itemCatalogue.ts`)
 * and the phase the addon import warns past (`addonImport.ts`) all read `CURRENT_PHASE` from here, so
 * moving phase is one edit. Raising it is Track C and needs the owner's go: today's data is Phase 2.
 *
 * What reads the ceiling and what does not, so a single constant is not read as "everything is
 * gated" (the plan's check 1e):
 * - **Read it:** the slot pickers and item search (`getItemsForSlot` and friends, via
 *   `defaultMaxPhase`), the ranked lists (entries above it are dropped, `bisLists.ts`), the saved-build
 *   and addon-import warnings, and the label on every screen.
 * - **Do not:** gems (`sampleGems.ts`: all of them, phase 3 and 5 ones included, plan question 27),
 *   enchants (question 28), consumables and buffs (no phase field at all, question 29). Each waits on
 *   the owner.
 */
export const GAME_NAME = 'TBC Classic'

/**
 * A phase by the numbering the item catalogue uses. The catalogue is ingested from wowsims, which
 * tags items 1 to 5 (Hyjal and Black Temple 3, Zul'Aman 4, Sunwell 5), so that numbering is the key:
 * an item's `phase` and this id compare directly.
 *
 * **Not the numbering on screen for 4 and 5.** Blizzard's posts give the Zul'Aman and Sunwell
 * updates no number, and the outlets disagree (Zul'Aman is "3.5" to Blizzard Watch and "4" to
 * Wowhead and Warcraft Tavern; Sunwell is "4" or "5" accordingly). What the app calls them is the
 * owner's question 6, so `name` carries Blizzard's own title for the update and nothing here
 * displays a number for those two.
 */
export type PhaseId = 1 | 2 | 3 | 4 | 5

export type GamePhase = {
  id: PhaseId
  /** The update's own title, as Blizzard announced it. */
  name: string
  /** The raids it opened. */
  raids: readonly string[]
  /** When it opened on the Anniversary realms (ISO date, Pacific). */
  anniversaryDate: string
}

/**
 * The five, from the plan's phase timeline (`PLAN_FOR_CURRENT_ITERATION.md`, "Where the game is"),
 * where each date carries the sources that agree on it. Recorded so a later phase is an edit to
 * `CURRENT_PHASE` and data, not a new table; nothing renders the list yet.
 */
export const PHASES: readonly GamePhase[] = [
  { id: 1, name: 'The Burning Crusade', raids: ["Karazhan", "Gruul's Lair", "Magtheridon's Lair"], anniversaryDate: '2026-02-05' },
  { id: 2, name: 'Overlords of Outland', raids: ['Serpentshrine Cavern', 'Tempest Keep: The Eye'], anniversaryDate: '2026-05-14' },
  { id: 3, name: 'Black Temple', raids: ['Battle for Mount Hyjal', 'Black Temple'], anniversaryDate: '2026-08-27' },
  { id: 4, name: "The Gods of Zul'Aman", raids: ["Zul'Aman"], anniversaryDate: '2026-10-22' },
  { id: 5, name: 'Fury of the Sunwell', raids: ['Sunwell Plateau'], anniversaryDate: '2027-01-14' },
]

/** The phase the app targets: its data, its label and its gear ceiling. */
export const CURRENT_PHASE: PhaseId = 2

export function getPhase(id: PhaseId): GamePhase {
  return PHASES.find((phase) => phase.id === id)!
}

export const PHASE_LABEL = `${GAME_NAME} · Phase ${CURRENT_PHASE}`
