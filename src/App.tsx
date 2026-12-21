import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppShell } from './components/layout/AppShell'
import { LoadingIntro } from './components/layout/LoadingIntro'
import { SectionPicker } from './components/layout/SectionPicker'
import { RankedGearPanel } from './features/bis/RankedGearPanel'
import { initialRankedSession, rankedSources, type RankedSession } from './features/bis/rankedSession'
import { getBisListForSpec } from './domain/bis'
import { BuildPanel } from './features/builds/BuildPanel'
import { applySavedGear, type BuildState } from './domain/builds/buildSerialization'
import { decodeBuildFromLink, readShareValue } from './domain/builds/shareLink'
import { parseAddonExport } from './domain/builds/addonImport'
import { ShareNotice, type ShareNoticeState } from './features/builds/ShareNotice'
import type { SavedBuild } from './domain/builds/buildTypes'
import { CharacterCreator } from './features/character/CharacterCreator'
import { CharacterStrip } from './features/character/CharacterStrip'
import { TalentsPanel } from './features/talents/TalentsPanel'
import type { TalentPoints } from './domain/talents/talentTypes'
import { deriveTalentModifiers } from './domain/talents/talentModifiers'
import { getRoleForSpec } from './features/character/characterData'
import type { CharacterProfile } from './features/character/characterTypes'
import { applyWeaponSlotRules, emptyGear, normalizeGearForCharacter } from './features/gear/gearData'
import { dropIllegalEnchants } from './domain/enchants/sampleEnchants'
import { ComparePanel } from './features/gear/ComparePanel'
import { compareSources, initialCompareSession, type CompareSession } from './features/gear/compareSession'
import { gearSources, initialGearSession, type GearSession } from './features/gear/gearSession'
import { hitCapFor } from './domain/simulation/hitCap'
import { buildRecommendedSet } from './features/gear/equipRecommendedSet'
import { GearPanel } from './features/gear/GearPanel'
import type { EquippedGear, EquippedSlot, GearSlot } from './features/gear/gearTypes'
import { calculateSimulation } from './features/simulator/calculateSimulation'
import { isSimulationEnabled } from './featureFlags'
import { calculateStatWeights } from './features/simulator/calculateStatWeights'
import { findUpgrades } from './features/simulator/findUpgrades'
import { SimulationPanel } from './features/simulator/SimulationPanel'
import { simulationSources } from './features/simulator/simFormat'
import { raidcompSources } from './features/raidcomp/raidcompSources'
import { defaultSimulationTarget } from './domain/simulation/sampleEncounters'
import { calculateStats } from './features/stats/calculateStats'
import { StatBar } from './features/stats/StatBar'
import { readFarmLink } from './domain/professions'
import { ProfessionsPanel } from './features/professions/ProfessionsPanel'
import { RaidCompositionPanel } from './features/raidcomp/RaidCompositionPanel'
import { TierListsPanel, type TierListsView } from './features/tierlists/TierListsPanel'
import { tierListSources } from './features/tierlists/tierFormat'
import type { SpecRef } from './domain/tierlists/specStanding'
import { Provenance } from './components/ui/Provenance'
import { RaidsPanel } from './features/raids/RaidsPanel'
import { initialRaidsSession, raidLook, type RaidsSession } from './features/raids/raidsSession'
import { raidSources } from './features/raids/raidSources'
import { initialProfessionsSession, type ProfessionsSession } from './features/professions/professionsSession'
import { professionSources } from './features/professions/professionSources'
import { getRaidById } from './domain/raids'
import { TabNav, type TabDefinition } from './components/layout/TabNav'
import { BuffsPanel } from './features/buffs/BuffsPanel'
import { initialBuffsSession, type BuffsSession } from './features/buffs/buffsSession'
import { buffsSources } from './features/buffs/buffWords'
import { initialTalentsSession, type TalentsSession } from './features/talents/talentsSession'
import { talentsSources } from './features/talents/talentWords'
import { cue } from './lib/motion'
import { isItemAllowedForCharacter } from './domain/gear/characterItemRules'
import { getItemById } from './domain/gear/itemCatalogue'
import type { SearchEntry, SearchTarget } from './domain/search'
import { comparableSlotsFor } from './features/gear/compareItems'
import { SearchDialog } from './features/search/SearchDialog'
import { SEARCH_SHORTCUT } from './features/search/searchWords'

/**
 * The screen's colour is stamped on `<html>` as `data-tab`, not on a wrapper inside the app.
 *
 * **It has to be the root element or the page's own ground is the wrong colour.** `:root` paints the
 * page and the still backdrop behind it, so stamping the document element means the ground, the
 * backdrop, the scrollbar and every panel change together.
 *
 * **The tab is the theme, not the faction** (the owner's call, 2026-10-12, with the Step 2 look):
 * each section has its colour, and the front door and the loading screen take Home's teal. Until
 * then the whole app was themed by the character's faction, which made a Horde player's tier list
 * look different from an Alliance player's for no reason that had to do with tier lists.
 */
function useScreenTheme(screen: 'home' | AppTab, raid?: 'ssc' | 'tk' | 'p1', raidId?: string) {
  useEffect(() => {
    const root = document.documentElement
    root.dataset.tab = screen
    // Raids follows the raid it shows: Serpentshrine teal, Tempest Keep gold over violet, Phase 1 torchlight.
    if (raid) root.dataset.raid = raid
    else delete root.dataset.raid
    // The 3D scene (port step 7) goes further and lights each Phase 1 raid its own way.
    if (raidId) root.dataset.raidId = raidId
    else delete root.dataset.raidId
  }, [screen, raid, raidId])
}

const initialCharacter: CharacterProfile = {
  faction: 'Alliance',
  race: 'Human',
  className: 'Warrior',
  spec: 'Fury',
}

type AppTab = 'planner' | 'simulation' | 'raidcomp' | 'tierlists' | 'raids' | 'professions'

/**
 * Simulation is its own tab rather than more panels under the planner.
 *
 * It is a different activity from gearing — you gear for a while, then ask what the gear is worth —
 * and the planner tab already carries five panels. Splitting them is what the persistent rail makes
 * affordable: the stat totals stay on screen while you simulate, so moving between the two does not
 * cost you the numbers you were reading.
 *
 * Everything the simulator computes lives here together: the encounter it runs against, the result,
 * the stat weights derived from re-running it, and the upgrade finder built on those.
 */
const APP_TABS: readonly TabDefinition<AppTab>[] = [
  { id: 'planner', label: 'Character Planner' },
  { id: 'simulation', label: 'Simulation' },
  { id: 'raidcomp', label: 'Raid Composition' },
  { id: 'tierlists', label: 'Spec Tier Lists' },
  { id: 'raids', label: 'Raids' },
  { id: 'professions', label: 'Professions' },
]

/**
 * Simulation is currently hidden — see `isSimulationEnabled` for why. Filtered here rather than
 * removed from `APP_TABS` so the tab's definition, and this comment, stay next to the others.
 */
function visibleTabs(simulationEnabled: boolean) {
  return APP_TABS.filter((tab) => tab.id !== 'simulation' || simulationEnabled)
}

type PlannerView = 'gear' | 'compare' | 'talents' | 'buffs' | 'bis' | 'build'

/**
 * The planner's four panels, as a second level of tabs rather than one column.
 *
 * Stacked, they came to about 15 screen-heights, and two of them were 85% of it: the ranked-gear
 * list at 59% and the talent trees at 26%. Reaching Build meant scrolling past 19 gear slots and 27
 * talent trees. The rail already solved "don't lose your numbers when you move between tabs", which
 * is what makes splitting these affordable — the stat totals stay on screen throughout, so this
 * costs nothing that the single column was providing.
 *
 * Sub-tabs rather than collapsible panels because these are different activities, not several views
 * of one thing: you gear, then you spend talent points, then you check a ranking. Collapsing would
 * have kept the scroll and added a second thing to manage.
 *
 * Buffs & Consumables is back as the fifth. It was hidden along with the Simulation tab, but for a
 * different reason and with a worse consequence: its data is real and sourced — 33 raid buffs each
 * cited to the spell rank its numbers were read from, 31 consumables, 6 target debuffs — and
 * `calculateStats` has been applying it the whole time. With nothing rendering the toggles, every
 * one of those defaulted off and could not be turned on, so a sourced dataset reached no number in
 * the app. It sits next to Talents because both are "what you bring", ahead of the rankings you
 * check against.
 *
 * **Compare sits directly after Gear because it is part of gearing**, not a separate activity the way
 * talents and rankings are — you equip something, then ask whether the other drop was better. It is
 * deliberately not folded into the Gear panel itself: the paperdoll is about what you are wearing,
 * and a comparison is about two things you are not.
 */
const PLANNER_VIEWS: readonly TabDefinition<PlannerView>[] = [
  { id: 'gear', label: 'Gear' },
  { id: 'compare', label: 'Compare' },
  { id: 'talents', label: 'Talents' },
  { id: 'buffs', label: 'Buffs' },
  { id: 'bis', label: 'Ranked Gear' },
  { id: 'build', label: 'Build' },
]

/** Every screen the search can go to: the sections, and the planner's own. */
function searchScreens(simulationEnabled: boolean): readonly SearchEntry[] {
  const screen = (id: string, name: string, detail: string): SearchEntry => ({
    key: `screen:${id}`,
    group: 'screen',
    name,
    detail,
    target: { kind: 'screen', id },
  })
  return visibleTabs(simulationEnabled).flatMap((tab) => [
    screen(tab.id, tab.label, ''),
    ...(tab.id === 'planner' ? PLANNER_VIEWS.map((view) => screen(`planner/${view.id}`, view.label, tab.label)) : []),
  ])
}

/**
 * Rebuilds a full gear set from a saved build, normalized against the character it was saved for.
 *
 * **The baseline is empty gear, not the default set.** A slot missing from a saved build is one the
 * import dropped — its item left the catalogue, or is not legal for this character — and the report
 * says so. Refilling it from `defaultGear` put an item there the player never chose and the report
 * never mentioned. The app starts every character empty, so a dropped slot returns to that.
 */
function gearFromBuild(build: SavedBuild): EquippedGear {
  const baseline = normalizeGearForCharacter(emptyGear, build.character.className, build.character.spec)
  const normalized = normalizeGearForCharacter(applySavedGear(baseline, build.gear), build.character.className, build.character.spec)
  // A saved `enchantId` is carried across on a type check alone, so a build from before professions
  // existed can arrive holding a ring enchant its character is not entitled to.
  return dropIllegalEnchants(normalized, build.character)
}

function App() {
  /*
   * **A load starts clean, deliberately.** The app used to restore the autosaved build at mount, so
   * it opened as whoever you were last time, already wearing the highest-item-level item in every
   * slot and holding whatever talents you had spent.
   *
   * Three things were wrong with that. Creation is where you say who you are, and skipping it made
   * the character feel assumed rather than chosen. A full set of gear nobody picked makes every
   * number on the stat rail describe someone else. And talents carried across a reload without
   * anyone asking for them.
   *
   * Builds still persist — through **named saves and export/import in the Build panel**, which is
   * explicit. What was removed is the implicit restore, not the ability to keep a build.
   */
  const [introComplete, setIntroComplete] = useState(false)
  const [sectionChosen, setSectionChosen] = useState(false)
  /** Whether the character has been chosen this session. Always false at mount — creation runs first. */
  const [characterChosen, setCharacterChosen] = useState(false)
  const [activeTab, setActiveTab] = useState<AppTab>('planner')
  // Session state, like `activeTab`. Which panel you were last reading is not part of the build.
  const [plannerView, setPlannerView] = useState<PlannerView>('gear')
  // The same for Spec Tier Lists: its view and the spec whose card is open survive a visit elsewhere.
  const [tierListsView, setTierListsView] = useState<TierListsView>('board')
  const [tierListsSpec, setTierListsSpec] = useState<SpecRef>()
  const [character, setCharacter] = useState<CharacterProfile>(initialCharacter)

  const [gear, setGear] = useState<EquippedGear>(emptyGear)
  const [activeBuffIds, setActiveBuffIds] = useState<readonly string[]>([])
  const [activeConsumableIds, setActiveConsumableIds] = useState<readonly string[]>([])
  const [activeTargetDebuffIds, setActiveTargetDebuffIds] = useState<readonly string[]>([])
  const [talentPoints, setTalentPoints] = useState<TalentPoints>({})
  /*
   * Where the Raids tab is: the raid, "For me" or "For my raid", the page open in each raid's
   * journal and the spec its loot is ranked for. Session state, so a visit to another tab keeps it.
   */
  const [raidsSession, setRaidsSession] = useState<RaidsSession>(initialRaidsSession)
  const [professionsSession, setProfessionsSession] = useState<ProfessionsSession>(initialProfessionsSession)
  // Ranked Gear's view, slot and "Only upgrades", kept the same way.
  const [rankedSession, setRankedSession] = useState<RankedSession>(initialRankedSession)
  // The Gear tab's view, and in "What's left" its filter and grouping.
  const [gearSession, setGearSession] = useState<GearSession>(initialGearSession)
  // And Compare's slot and the item held against yours.
  const [compareSession, setCompareSession] = useState<CompareSession>(initialCompareSession)
  // And Buffs': the raid your buffs come from, your seat in it and its Paladins' Blessings.
  const [buffsSession, setBuffsSession] = useState<BuffsSession>(initialBuffsSession)
  // And Talents': the tree shown on a phone and the talent whose tooltip sits under the frame.
  const [talentsSession, setTalentsSession] = useState<TalentsSession>(initialTalentsSession)
  /*
   * The encounter is fixed, so this is a constant rather than state.
   *
   * It used to restore `restoredBuild?.target`, which quietly outlived the controls that set it: a
   * build saved while the armor presets existed would come back carrying 3,500 armor, and the panel
   * would announce "one fixed target — level 73 with 3,500 armor" while telling the reader there was
   * nothing to configure. Every number would differ from another player's for a reason neither could
   * see or change. A fixed target has to be fixed for restored builds too.
   *
   * `target` stays in the saved payload, so old builds still parse and new ones still round-trip. It
   * is simply no longer read back.
   */
  const target = defaultSimulationTarget

  const buildState: BuildState = { character, gear, activeBuffIds, activeConsumableIds, activeTargetDebuffIds, talentPoints, target }

  // Stable, because the shared-link loader below depends on it and every call inside is a setter.
  const importBuild = useCallback((build: SavedBuild) => {
    setCharacter(build.character)
    setGear(gearFromBuild(build))
    setActiveBuffIds(build.activeBuffIds)
    setActiveConsumableIds(build.activeConsumableIds)
    setActiveTargetDebuffIds(build.activeTargetDebuffIds)
    setTalentPoints(build.talentPoints ?? {})
  }, [])

  /*
   * **A build link opens straight into the planner, wearing the build.** Whoever sent it has already
   * chosen the character, so the section picker and character creation are skipped — the same thing
   * loading a named save does, arrived at from outside.
   *
   * The intro stays on screen until the link is decoded, which takes milliseconds against the intro's
   * seconds; without that hold the section picker could flash before the planner replaced it.
   *
   * The fragment is removed once read, whatever the outcome. Left in place, a reload would re-import it
   * over anything changed since — and this app deliberately forgets on reload, so the link would be
   * the one thing that did not. `hashchange` is handled too, for a link pasted into a tab that is
   * already open. The `cancelled` guard is for StrictMode's double-run in development, which would
   * otherwise apply one link twice.
   */
  const [sharePending, setSharePending] = useState(
    () => typeof window !== 'undefined' && readShareValue(window.location.hash) !== undefined,
  )
  const [shareNotice, setShareNotice] = useState<ShareNoticeState>()
  /**
   * Where a search or a `#farm=` link landed, and the part of the page to bring into view. Counted, so
   * going to the same place twice still moves the focus.
   */
  const [arrival, setArrival] = useState<{ count: number; show?: string }>({ count: 0 })

  useEffect(() => {
    let cancelled = false

    async function applySharedBuild(value: string) {
      const result = await decodeBuildFromLink(value)
      if (cancelled) return

      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
      if (result.ok) {
        importBuild(result.build)
        setActiveTab('planner')
        setPlannerView('gear')
        setSectionChosen(true)
        setCharacterChosen(true)
        setShareNotice({ kind: 'loaded', issues: result.issues })
      } else {
        setShareNotice({ kind: 'error', message: result.error })
      }
      setSharePending(false)
    }

    /** A `#farm=mining-300` link from the Discord bot: that profession, on the range that skill is in. */
    function openFarmLink() {
      const farm = readFarmLink(window.location.hash)
      if (!farm) return
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
      const { profession, skill } = farm
      setActiveTab('professions')
      setSectionChosen(true)
      setProfessionsSession((current) => ({
        ...current,
        view: 'level',
        profession,
        skills: { ...current.skills, [profession]: skill },
        picks: { ...current.picks, [profession]: undefined },
      }))
      window.scrollTo(0, 0)
      // The bot promises the map, which is below the fold on the way in.
      setArrival(({ count }) => ({ count: count + 1, show: '.pw-range' }))
    }

    openFarmLink()
    const initial = readShareValue(window.location.hash)
    if (initial !== undefined) void applySharedBuild(initial)

    // No loading hold here: the player is already in the app, and bringing the intro back mid-session
    // for a few milliseconds of decoding would be a flash of the wrong screen.
    function onHashChange() {
      openFarmLink()
      const value = readShareValue(window.location.hash)
      if (value !== undefined) void applySharedBuild(value)
    }

    window.addEventListener('hashchange', onHashChange)
    return () => {
      cancelled = true
      window.removeEventListener('hashchange', onHashChange)
    }
  }, [importBuild])

  const dismissShareNotice = useCallback(() => setShareNotice(undefined), [])
  const shareNoticeBanner = shareNotice ? <ShareNotice notice={shareNotice} onDismiss={dismissShareNotice} /> : null

  const role = getRoleForSpec(character.className, character.spec)

  /*
   * The hit rating the gear has to bring, from the simulator's own tables, less what talents, race,
   * buffs and the boss's debuffs already give (the Gear tab's "Hit 140 / 95"). Nothing for a healer.
   */
  const hitCap = useMemo(
    () => hitCapFor({ character, role, gear, talentPoints, activeBuffIds, activeTargetDebuffIds, target }),
    [character, role, gear, talentPoints, activeBuffIds, activeTargetDebuffIds, target],
  )

  // A buff that moves the hit cap (Improved Faerie Fire, Totem of Wrath) swells the scene, as on the prototype's Buffs tab.
  const capBefore = useRef<number>(undefined)
  useEffect(() => {
    if (plannerView === 'buffs' && capBefore.current !== undefined && hitCap && hitCap.cap !== capBefore.current) cue({ kind: 'swell' })
    capBefore.current = hitCap?.cap
  }, [hitCap, plannerView])

  /*
   * Recomputed per render rather than read once at mount, because it now depends on the character:
   * the Simulation tab is a DPS surface, so changing spec from Fury to Protection takes it away.
   *
   * `currentTab` is **derived** rather than corrected afterwards. Storing `'simulation'` and fixing
   * it up in an effect would leave one render where the tab bar and the pane disagree, and would put
   * a `setState` inside an effect for something that is already a pure function of state.
   *
   * It is a guard rather than a path a player can walk today: the character selects live on the
   * planner's rail, and the Simulation tab has no rail, so the spec cannot change while that tab is
   * the one on screen. Saying so is the point — `activeTab` is session state that could be
   * persisted later, and this is what stops that becoming a blank pane.
   */
  const simulationEnabled = isSimulationEnabled(role)
  const currentTab: AppTab = activeTab === 'simulation' && !simulationEnabled ? 'planner' : activeTab
  // Character creation takes the colour of the section it leads into; the way in takes Home's.
  const shownRaid = getRaidById(raidsSession.raidId)
  useScreenTheme(
    introComplete && !sharePending && sectionChosen ? currentTab : 'home',
    sectionChosen && currentTab === 'raids' && shownRaid ? raidLook(shownRaid.id, shownRaid.phase) : undefined,
    sectionChosen && currentTab === 'raids' ? shownRaid?.id : undefined,
  )

  /**
   * Moving between sections, from the tab bar.
   *
   * **A section opens at its top.** The address never changes, so the browser kept the last page's
   * scroll offset: in the 2026-09-21 usability study three participants landed at the bottom of the
   * next section with no heading in sight, one on Raids at 522 of 522px.
   *
   * **Choosing the section you are already in takes you to its start.** A participant deep in the
   * Herbalism guide tapped Professions expecting the profession list, stayed exactly where she was,
   * and thought she had broken something. Since port step 3 the profession icons are always at the
   * top of the window, so Professions goes back to the step your skill is on in each profession.
   * Raids keeps its place here, and goes back to its first raid's first boss.
   */
  function changeSection(tab: AppTab) {
    if (tab === currentTab) {
      if (tab === 'raids') setRaidsSession((current) => ({ ...current, raidId: initialRaidsSession.raidId, pages: {} }))
      if (tab === 'professions') setProfessionsSession((current) => ({ ...current, picks: {} }))
    } else {
      setActiveTab(tab)
    }
    window.scrollTo(0, 0)
  }

  /*
   * Talents now reach the stat rail, the gear rankings and the upgrade finder, not the hidden
   * simulator alone. An empty tree is the identity, so an untalented character reads exactly as it
   * did before — which is the invariant that made widening this safe to do at all.
   */
  const talentModifiers = useMemo(() => deriveTalentModifiers(talentPoints), [talentPoints])

  const stats = useMemo(
    () => calculateStats(character, gear, activeBuffIds, activeConsumableIds, undefined, talentModifiers),
    [character, gear, activeBuffIds, activeConsumableIds, talentModifiers],
  )
  /*
   * **What the Simulation tab shows, worked out only while it is on screen.** The estimate, the stat
   * weights (a dozen re-runs of the model) and the upgrade finder (a re-run for every legal item in
   * every slot) are always current there, with no Run button (port step 4): the tab leads with what to
   * act on, which needs all three. Until then the finder re-ran over the whole catalogue on every gear
   * change in the planner too, where nothing reads it.
   */
  const simulating = currentTab === 'simulation' && simulationEnabled
  const statWeights = useMemo(
    () =>
      simulating
        ? calculateStatWeights(character, gear, role, activeBuffIds, activeConsumableIds, activeTargetDebuffIds, target, talentPoints)
        : undefined,
    [simulating, character, gear, role, activeBuffIds, activeConsumableIds, activeTargetDebuffIds, target, talentPoints],
  )

  function updateGear(slot: GearSlot, equippedSlot: EquippedSlot) {
    // Equipping a two-hander has to empty the off hand, the same way switching spec into one does.
    // Without this the rule would hold only until the first manual weapon change.
    setGear((current) => applyWeaponSlotRules({ ...current, [slot]: equippedSlot }))
  }

  /**
   * Fills every slot from the spec's ranked list, in one press.
   *
   * Enchants are re-examined on the way in for the same reason a character change does it: the list
   * recommends ring enchants that only an Enchanter may wear, and equipping a set is no more allowed
   * to apply one than picking an item by hand is.
   */
  function equipRecommendedSet() {
    const recommended = buildRecommendedSet(character, gear)
    if (!recommended) return undefined
    setGear(dropIllegalEnchants(recommended.gear, character))
    return recommended
  }

  /** "Empty every slot" on the Gear tab: the character's own slots, each empty, as a new character starts. */
  function emptyAllGear() {
    setGear(normalizeGearForCharacter(emptyGear, character.className, character.spec))
  }

  function updateCharacter(nextCharacter: CharacterProfile) {
    // Talents belong to a class. Keeping them across a class change would leave points sitting on
    // talent ids that the new class's trees do not contain.
    if (nextCharacter.className !== character.className) setTalentPoints({})
    setCharacter(nextCharacter)
    setGear((current) =>
      // Enchants as well as items: dropping Enchanting has to take the ring enchant with it, or the
      // picker stops offering something the stat rail is still counting.
      dropIllegalEnchants(normalizeGearForCharacter(current, nextCharacter.className, nextCharacter.spec), nextCharacter),
    )
  }

  /*
   * The three id lists feed `calculateStats`, `findUpgrades` and the saved-build format. Since port
   * step 6 the Buffs tab sets them whole: a raid fills the buffs and debuffs that reach your seat, and
   * a switch by hand or a consumable slot writes the list it changes.
   */
  const setRaidBuffs = useCallback((buffIds: readonly string[], debuffIds: readonly string[]) => {
    setActiveBuffIds(buffIds)
    setActiveTargetDebuffIds(debuffIds)
  }, [])

  const upgradeReport = useMemo(
    () =>
      simulating
        ? findUpgrades(character, gear, role, activeBuffIds, activeConsumableIds, activeTargetDebuffIds, target, talentPoints)
        : undefined,
    [simulating, character, gear, role, activeBuffIds, activeConsumableIds, activeTargetDebuffIds, target, talentPoints],
  )

  // `stats` already carries the talent build, so the estimate and the rail agree by construction
  // rather than by coincidence. They disagreed by design until 2026-08-20.
  const simulation = useMemo(
    () =>
      simulating
        ? calculateSimulation(character, gear, stats, role, activeTargetDebuffIds, target, talentPoints, activeBuffIds)
        : undefined,
    [simulating, character, gear, stats, role, activeTargetDebuffIds, target, talentPoints, activeBuffIds],
  )

  const completeIntro = useCallback(() => {
    setIntroComplete(true)
  }, [])

  /*
   * The search across the whole app (UI refresh 3.1). It is the app's rather than a tab's because it
   * goes to all of them, and it works from the front door and character creation too: someone who came
   * for one trinket should not have to pick a section first.
   */
  const [searchOpen, setSearchOpen] = useState(false)
  const searchReady = introComplete && !sharePending
  const screens = useMemo(() => searchScreens(simulationEnabled), [simulationEnabled])

  useEffect(() => {
    if (!searchReady) return
    function onKey(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'k') return
      // Firefox puts its own search bar on this key.
      event.preventDefault()
      if (!event.repeat) setSearchOpen((open) => !open)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [searchReady])

  /** Only an item can be out of reach, and only once there is a character to be the wrong one for it. */
  function searchBlocked(searchTarget: SearchTarget): string | undefined {
    if (searchTarget.kind !== 'item' || !characterChosen) return undefined
    const item = getItemById(searchTarget.itemId)
    const usable =
      item && isItemAllowedForCharacter(item, character.className, character.spec) && comparableSlotsFor(character, gear).includes(searchTarget.slot)
    return usable ? undefined : `Not for ${character.spec} ${character.className}`
  }

  /** The raid drop a search landed on, which Raids puts the focus on itself. */
  const arrivingDrop = useRef<string>(undefined)
  const takeArrivingDrop = useCallback(() => {
    const loot = arrivingDrop.current
    arrivingDrop.current = undefined
    return loot
  }, [])

  function openSearchTarget(searchTarget: SearchTarget) {
    setSearchOpen(false)
    setSectionChosen(true)
    window.scrollTo(0, 0)
    // The part of the screen that was asked for, scrolled to if it starts below the fold.
    let show: string | undefined

    switch (searchTarget.kind) {
      case 'screen': {
        const [tab, view] = searchTarget.id.split('/')
        setActiveTab(tab as AppTab)
        if (view) setPlannerView(view as PlannerView)
        break
      }
      case 'raid':
        setActiveTab('raids')
        setRaidsSession((current) => ({ ...current, raidId: searchTarget.raidId }))
        break
      case 'boss':
      case 'drop':
        setActiveTab('raids')
        setRaidsSession((current) => ({
          ...current,
          raidId: searchTarget.raidId,
          // The boss's own page is in "For me"; "For my raid" lists the whole raid at once.
          view: 'me',
          pages: { ...current.pages, [searchTarget.raidId]: searchTarget.bossId ?? 'trash' },
        }))
        if (searchTarget.kind === 'drop') arrivingDrop.current = searchTarget.loot
        else show = '.journal-page'
        break
      case 'spec':
        setActiveTab('tierlists')
        setTierListsView('board')
        setTierListsSpec({ className: searchTarget.className, spec: searchTarget.spec })
        show = '.tier-card-pane'
        break
      case 'profession':
        setActiveTab('professions')
        setProfessionsSession((current) => ({ ...current, view: 'level', profession: searchTarget.profession }))
        break
      case 'item':
        setActiveTab('planner')
        setPlannerView('compare')
        setCompareSession({ slot: searchTarget.slot, otherId: searchTarget.itemId })
        show = '.compare-panel-shell'
        break
    }
    setArrival(({ count }) => ({ count: count + 1, show }))
  }

  /*
   * After a search, the keyboard and the screen reader go where the eye does. Closing the dialog hands
   * the focus back to whatever opened it, which is right for Escape and wrong for a jump. A raid drop
   * is left alone: Raids has already put the focus on the drop itself.
   */
  useEffect(() => {
    if (!arrival.count) return
    const main = document.getElementById('app-main')
    if (!main || document.activeElement?.closest('[data-loot]')) return
    main.focus({ preventScroll: true })
    const part = arrival.show ? document.querySelector(arrival.show) : null
    if (part && part.getBoundingClientRect().top > window.innerHeight * 0.6) part.scrollIntoView({ block: 'start' })
    // `introComplete`: a link's arrival happens behind the loading screen, before there is a page to move on.
  }, [arrival, introComplete])

  const searchDialog =
    searchReady && searchOpen ? (
      <SearchDialog screens={screens} blocked={searchBlocked} onOpen={openSearchTarget} onClose={() => setSearchOpen(false)} />
    ) : null

  if (!introComplete || sharePending) return <LoadingIntro onComplete={completeIntro} />

  // The way in. Choosing a section is a real decision — gearing a character, reading a loot table and
  // levelling a profession have nothing to do with each other — so it is made once, deliberately,
  // rather than by landing in whichever tab happened to be first. The tab bar still moves you
  // between them afterwards.
  if (!sectionChosen) {
    return (
      <>
        {shareNoticeBanner}
        {searchDialog}
        <SectionPicker
          onSelect={(section) => {
            setActiveTab(section)
            setSectionChosen(true)
            // The front page can be scrolled on a phone; the section starts at its top all the same.
            window.scrollTo(0, 0)
          }}
          /*
           * Pasting an in-game export **is** character creation, so it skips the four steps and the
           * section picker together and lands in the planner wearing the character — the same
           * arrival a shared build link produces, for the same reason: whoever sent it, or exported
           * it, has already made every choice those screens would ask for.
           */
          onImportCharacter={(raw) => {
            const result = parseAddonExport(raw)
            if (!result.ok) return result.error

            importBuild(result.build)
            setActiveTab('planner')
            setPlannerView('gear')
            setSectionChosen(true)
            setCharacterChosen(true)
            setShareNotice({
              kind: 'loaded',
              source: 'addon',
              issues: result.specChoice
                ? [
                    ...result.issues,
                    {
                      // No prompt on this path, deliberately: the planner is one press away from
                      // "Change character", and a modal on the way in would be a worse first screen
                      // than a sentence and a wrong-but-stated spec.
                      message: `The talents do not name a spec, so ${result.build.character.spec} was assumed. Change character to correct it.`,
                    },
                  ]
                : result.issues,
            })
            window.scrollTo(0, 0)
            return undefined
          }}
        />
      </>
    )
  }

  /*
   * Creation runs before the planner rather than inside it: the whole tab is about a character, so
   * there is nothing worth showing until there is one. Reachable again from the rail's "Start over".
   *
   * **The simulator is gated the same way**, and was not. A participant in the 2026-09-21 usability
   * study came for the tier list, tapped Simulation out of curiosity, and was shown an estimate for
   * the default Fury Warrior — Bloodthirst and Whirlwind explained to a Warlock player who had never
   * made a character. A number nobody's character produced is worse than no number.
   */
  if ((currentTab === 'planner' || currentTab === 'simulation') && !characterChosen) {
    return (
      <>
        {searchDialog}
        <CharacterCreator
          initial={character}
          onComplete={(chosen) => {
            updateCharacter(chosen)
            setCharacterChosen(true)
            // The planner starts at its top, like any other screen. Creation is a full-screen step of its
            // own, and on a phone it left the page scrolled wherever its last step had reached — far
            // enough down that the rail's own heading and "Start over" sat above the screen.
            window.scrollTo(0, 0)
          }}
          onCancel={() => setSectionChosen(false)}
        />
      </>
    )
  }

  return (
    <AppShell
      tabs={visibleTabs(simulationEnabled)}
      activeTab={currentTab}
      onTabChange={changeSection}
      // Each ported tab names where its numbers come from, on the line under the top bar.
      provenance={
        currentTab === 'tierlists' ? (
          <Provenance sources={tierListSources} />
        ) : currentTab === 'raids' ? (
          <Provenance sources={raidSources} />
        ) : currentTab === 'professions' ? (
          <Provenance sources={professionSources} />
        ) : currentTab === 'simulation' ? (
          <Provenance sources={simulationSources} />
        ) : currentTab === 'raidcomp' ? (
          <Provenance sources={raidcompSources} />
        ) : currentTab === 'planner' && plannerView === 'gear' ? (
          <Provenance sources={gearSources(getBisListForSpec(character.className, character.spec))} />
        ) : currentTab === 'planner' && plannerView === 'bis' ? (
          <Provenance sources={rankedSources(getBisListForSpec(character.className, character.spec))} />
        ) : currentTab === 'planner' && plannerView === 'buffs' ? (
          <Provenance sources={buffsSources} />
        ) : currentTab === 'planner' && plannerView === 'talents' ? (
          <Provenance sources={talentsSources} />
        ) : currentTab === 'planner' && plannerView === 'compare' ? (
          <Provenance sources={compareSources(getBisListForSpec(character.className, character.spec))} />
        ) : undefined
      }
      onHome={() => {
        // Back to the front door, keeping everything: the character, the gear and which section you
        // were in are session state, and the doors lead straight back to them.
        setSectionChosen(false)
        window.scrollTo(0, 0)
      }}
      onSearch={() => setSearchOpen(true)}
      searchShortcut={SEARCH_SHORTCUT}
    >
      {searchDialog}
      {shareNoticeBanner}
      {currentTab === 'planner' && (
        <>
          {/* Who you are, then what that adds up to, then what you are doing about it. */}
          <CharacterStrip character={character} onChange={updateCharacter} onRestart={() => setCharacterChosen(false)} />
          <StatBar stats={stats} role={role} className={character.className} spec={character.spec} />
          <TabNav
            tabs={PLANNER_VIEWS}
            activeTab={plannerView}
            onChange={setPlannerView}
            ariaLabel="Planner sections"
            className="tab-nav tab-nav-sub"
          />
          {plannerView === 'gear' && (
            <GearPanel
              character={character}
              role={role}
              gear={gear}
              onChange={updateGear}
              onEquipRecommended={equipRecommendedSet}
              onEmpty={emptyAllGear}
              onImport={() => setPlannerView('build')}
              hitCap={hitCap}
              session={gearSession}
              onSession={setGearSession}
            />
          )}
          {plannerView === 'compare' && (
            <ComparePanel
              character={character}
              gear={gear}
              role={role}
              activeBuffIds={activeBuffIds}
              activeConsumableIds={activeConsumableIds}
              activeTargetDebuffIds={activeTargetDebuffIds}
              target={target}
              talentPoints={talentPoints}
              session={compareSession}
              onSession={setCompareSession}
              onEquip={updateGear}
            />
          )}
          {plannerView === 'talents' && (
            <TalentsPanel
              character={character}
              points={talentPoints}
              onChange={setTalentPoints}
              hitCap={hitCap}
              gear={gear}
              session={talentsSession}
              onSession={setTalentsSession}
            />
          )}
          {plannerView === 'buffs' && (
            <BuffsPanel
              character={character}
              activeBuffIds={activeBuffIds}
              activeConsumableIds={activeConsumableIds}
              activeTargetDebuffIds={activeTargetDebuffIds}
              onSetBuffs={setRaidBuffs}
              onSetConsumables={setActiveConsumableIds}
              session={buffsSession}
              onSession={setBuffsSession}
            />
          )}
          {plannerView === 'bis' && (
            <RankedGearPanel character={character} gear={gear} onEquip={updateGear} session={rankedSession} onSession={setRankedSession} />
          )}
          {plannerView === 'build' && <BuildPanel state={buildState} role={role} onImport={importBuild} />}
        </>
      )}
      {currentTab === 'simulation' && simulation && statWeights && upgradeReport && (
        <SimulationPanel
          character={character}
          gear={gear}
          talentPoints={talentPoints}
          buffCount={activeBuffIds.length}
          consumableCount={activeConsumableIds.length}
          debuffCount={activeTargetDebuffIds.length}
          target={target}
          result={simulation}
          weights={statWeights}
          upgrades={upgradeReport}
          onEquip={updateGear}
          onOpenPlanner={() => changeSection('planner')}
        />
      )}
      {/* The character is passed only once it has been chosen deliberately. Marking the default Fury
          Warrior on the lists for someone who never picked it would answer "where do I stand" with a
          spec they never named. */}
      {currentTab === 'raidcomp' && <RaidCompositionPanel />}
      {currentTab === 'tierlists' && (
        <TierListsPanel
          highlight={characterChosen ? character : undefined}
          view={tierListsView}
          onViewChange={setTierListsView}
          selected={tierListsSpec}
          onSelect={setTierListsSpec}
        />
      )}
      {currentTab === 'raids' && (
        <RaidsPanel
          // A jump from the app's search starts the tab afresh, which clears a loot search left open over it.
          key={arrival.count}
          takeArrival={takeArrivingDrop}
          session={raidsSession}
          onSession={setRaidsSession}
          yours={characterChosen ? { className: character.className, spec: character.spec } : undefined}
          onPlanRaid={() => changeSection('raidcomp')}
        />
      )}
      {currentTab === 'professions' && (
        <ProfessionsPanel
          session={professionsSession}
          onSession={setProfessionsSession}
          character={characterChosen ? character : undefined}
          onChangeCharacter={updateCharacter}
        />
      )}
    </AppShell>
  )
}

export default App
