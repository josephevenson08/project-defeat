import { expect, test, type Page } from '@playwright/test'
import {
  afflictionWarlockPhase2Bis,
  arcaneMagePhase2Bis,
  armsWarriorPhase2Bis,
  assassinationRoguePhase2Bis,
  balanceDruidPhase2Bis,
  beastMasteryHunterPhase2Bis,
  combatRoguePhase2Bis,
  demonologyWarlockPhase2Bis,
  disciplinePriestPhase2Bis,
  destructionWarlockPhase2Bis,
  elementalShamanPhase2Bis,
  enhancementShamanPhase2Bis,
  feralDruidPhase2Bis,
  fireMagePhase2Bis,
  frostMagePhase2Bis,
  bisLists,
  furyWarriorPhase2Bis,
  getBisListForSpec,
  holyPaladinPhase2Bis,
  holyPriestPhase2Bis,
  marksmanshipHunterPhase2Bis,
  protectionPaladinPhase2Bis,
  protectionWarriorPhase2Bis,
  restorationDruidPhase2Bis,
  restorationShamanPhase2Bis,
  retributionPaladinPhase2Bis,
  shadowPriestPhase2Bis,
  subtletyRoguePhase2Bis,
  survivalHunterPhase2Bis,
} from '../src/domain/bis'
import { factions } from '../src/domain/character/races'
import { racesByClass, getClassesForRace, getRacesForClassAndFaction } from '../src/domain/character/races'
import type { BisList } from '../src/domain/bis'
import { getClassDefinition, getRoleForSpec, tbcClasses } from '../src/domain/character/tbcClasses'
import { anniversaryRaidWide, castOnAnyGroup, isPartyScoped } from '../src/domain/buffs/buffScope'
import {
  addToGroup,
  computeCoverage,
  emptyRoster,
  filledSlots,
  getBuffIcon,
  getBuffScope,
  getSpecIcon,
  getSpecIconSource,
  getRaidBuild,
  moveSeat,
  raidBuilds,
  raidBuildsByClass,
  seatContributions,
  renameSeat,
  resizeRoster,
  setRosterMeta,
  seatAt,
} from '../src/domain/raidcomp'
import { applyExclusivity, exclusiveGroups } from '../src/domain/buffs/buffExclusivity'
import type { CharacterProfile, Faction, TbcClass, TbcRace, TbcSpec } from '../src/domain/character/characterTypes'
import { calculateStats } from '../src/features/stats/calculateStats'
import { sampleSignatureAbilities } from '../src/domain/abilities/sampleSignatureAbilities'
import iconMap from '../src/domain/icons/icons.json' with { type: 'json' }
import { sampleItems } from '../src/domain/gear/sampleItems'
import { calculateSimulation } from '../src/features/simulator/calculateSimulation'
import { bestCaseSimulation } from '../src/features/simulator/bestCase'
import { findUpgrades } from '../src/features/simulator/findUpgrades'
import { calculateStatWeights } from '../src/features/simulator/calculateStatWeights'
import { getEnchantById } from '../src/domain/enchants/sampleEnchants'
import { deriveItemArmor } from '../src/domain/gear/armorValues'
import { getItemsForSlotAndCharacter } from '../src/domain/gear/characterItemRules'
import { gearSlots } from '../src/domain/gear/gearSlots'
import { getVisibleGearSlotsForSpec } from '../src/domain/gear/slotVisibility'
import { getSignatureAbility } from '../src/domain/abilities'
import { hasBossArt } from '../src/domain/raids/bossArt'
import { parseAddonExport } from '../src/domain/builds/addonImport'
import realExport from '../addon/verify/real-export.json' with { type: 'json' }
import bossArtManifest from '../src/domain/raids/bossArt.json' with { type: 'json' }
import { RATING_PER_PERCENT, SPELL_CRIT_DAMAGE_MULTIPLIER, effectUptime } from '../src/domain/simulation/combatConstants'
import { getBuffById, modelledBuffs, sampleBuffs, unmodelledBuffs } from '../src/domain/buffs/sampleBuffs'
import {
  getTargetDebuffById,
  modelledTargetDebuffs,
  sampleTargetDebuffs,
  unmodelledTargetDebuffs,
} from '../src/domain/buffs/sampleTargetDebuffs'
import { computeArmorMitigation } from '../src/domain/simulation/damageFormulas'
import { defaultSimulationTarget } from '../src/domain/simulation/sampleEncounters'
import {
  buildDefenderAvoidanceBaseline,
  buildIncomingAttackTable,
  buildSpecialAttackTable,
  buildWhiteAttackTable,
  computeAttackerBaseCritChance,
} from '../src/domain/simulation/attackTable'
import {
  CAT_FORM_WEAPON,
  ENERGY_PER_SECOND,
  OFF_HAND_DAMAGE_PENALTY,
  averageSwingDamage,
  computeSpecialDamagePerUse,
  computeUsageRate,
} from '../src/domain/simulation/specialAttacks'
import {
  allItems,
  defaultMaxPhase,
  getItemById,
  getItemByWowItemId,
  getItemsForSlot,
  isWithinDefaultPhase,
} from '../src/domain/gear/itemCatalogue'
import {
  excludedByPhase,
  getGuideRecommendation,
  parseRankedSource,
  raidDropIndexSize,
  resolveAcquisition,
  UNCLASSIFIED_INSTANCES,
} from '../src/domain/bis'
import rawRankings from '../src/domain/bis/bisRankings.json' with { type: 'json' }
import { acquisitionCostCounts, getAcquisitionCost } from '../src/domain/gear/acquisitionCost'
import { DPS_REFERENCE_SOURCE, dpsReference, getDpsReference } from '../src/domain/simulation/dpsReference'
import {
  HUNTER_PET_ATTACK_POWER_INHERITANCE,
  HUNTER_PET_AUTO_ATTACK_MULTIPLIER,
  HUNTER_PET_BASE_STRENGTH,
  HUNTER_PET_DEFAULT_FAMILY,
  HUNTER_PET_FAMILY_DAMAGE_MULTIPLIER,
  HUNTER_PET_FLAT_ATTACK_POWER,
  HUNTER_PET_FOCUS_PER_SECOND,
  HUNTER_PET_FOCUS_PER_TICK,
  HUNTER_PET_FOCUS_TICK_SECONDS,
  HUNTER_PET_HAPPINESS_MULTIPLIER,
  HUNTER_PET_MELEE_SPEED_MULTIPLIER,
  HUNTER_PET_BITE,
  HUNTER_PET_CLAW,
  HUNTER_PET_FRENZY_DURATION_SECONDS,
  HUNTER_PET_FRENZY_HASTE,
  HUNTER_PET_GCD_SECONDS,
  HUNTER_PET_KILL_COMMAND,
  HUNTER_PET_STRENGTH_TO_ATTACK_POWER,
  estimateHunterPet,
  hunterPetCritChance,
  estimateHunterPetKillCommand,
  frenzySpeedMultiplier,
  hunterPetAbilityRates,
  killCommandUsesPerSecond,
} from '../src/domain/simulation/hunterPet'
import { validateBuild } from '../src/domain/builds/buildSerialization'
import { BUILD_FORMAT_VERSION } from '../src/domain/builds/buildTypes'
import { sampleItemSets } from '../src/domain/gear/itemSets'
import { getPairedGearSlots, isItemCompatibleWithGearSlot } from '../src/domain/gear/slotCompatibility'
import { normalizeGearForCharacter } from '../src/domain/gear/characterItemRules'
import { defaultGear } from '../src/domain/gear/defaultGear'
import type { SpawnPoint } from '../src/domain/professions'
import {
  DENSITY_GRID,
  REACH,
  densityCells,
  farmingLoop,
  gatheringNodes,
  loopLength,
  nodesWithoutSpawnData,
  pointsWithinReach,
  routesForNodes,
  shortenLoop,
  spawnClusters,
  spawnPoints,
  zoneAspect,
  zoneDistance,
  gatheringGuides,
  guideFor,
  nodesForRange,
  materialsForRange,
  routesForRange,
  recommendedWithoutMaps,
  planRows,
  trainingOutsideRanges,
} from '../src/domain/professions'
import ts from 'typescript'
import zoneMaps from '../src/domain/professions/zoneMaps.json' with { type: 'json' }
import materialIcons from '../src/domain/professions/materialIcons.json' with { type: 'json' }
import rawCatalogueJson from '../src/domain/gear/itemCatalogue.json' with { type: 'json' }
import rawSupplementJson from '../src/domain/gear/itemSupplement.json' with { type: 'json' }
import craftingPathFile from '../src/domain/professions/craftingPaths.json' with { type: 'json' }
import professionRecipes from '../tools/ingest/data/professionRecipes.json' with { type: 'json' }
import talentBuilds from '../src/domain/talents/talentBuilds.json' with { type: 'json' }
import { calibrationBuildFor } from '../src/domain/talents/calibrationBuilds'
import { talentProblems } from '../src/domain/talents/talentWindow'
import {
  SLICE_AND_DICE_BASE_DURATIONS,
  SLICE_AND_DICE_COMBO_POINTS,
  SLICE_AND_DICE_ENERGY_COST,
  SLICE_AND_DICE_GCD_SECONDS,
  SLICE_AND_DICE_HASTE,
  combatPotencyEnergyPerSecond,
  estimateSliceAndDice,
} from '../src/domain/simulation/sliceAndDice'
import {
  DEADLY_POISON,
  DEADLY_POISON_HAND,
  INSTANT_POISON,
  INSTANT_POISON_HAND,
  estimateRoguePoisons,
} from '../src/domain/simulation/roguePoisons'
import { RAKE, RIP, estimateFeralBleeds } from '../src/domain/simulation/feralBleeds'
import {
  FELGUARD_ATTACK_POWER_MULTIPLIER,
  FELGUARD_BASE,
  FELGUARD_HAS_FAMILY_MULTIPLIER,
  FELGUARD_SPELL_POWER_TO_ATTACK_POWER,
  FELGUARD_STRENGTH_OFFSET,
  FELGUARD_STRENGTH_TO_ATTACK_POWER,
  estimateWarlockPet,
  felguardAttackPower,
  felguardCritChance,
  sacrificesDemon,
} from '../src/domain/simulation/warlockPet'

/*
 * Gear editing moved into a popup, so a slot's controls only exist while its overlay is open. These
 * helpers open the slot, act, and close again, which keeps the call sites in the tests one line long
 * and stops a stray open overlay from blocking the next click behind its backdrop.
 */

/**
 * Simulation lives on its own tab, so anything asserting on the simulator, the encounter settings,
 * stat weights or the upgrade finder has to go there first.
 */
/**
 * The app now opens on a section picker rather than landing inside a tab, so every test has to make
 * the same choice a user does before it can assert anything.
 *
 * Tests enter through Character Planner because that is where most of them work. The ones that want
 * Raids or Professions click the tab afterwards, which is also what a user would do — the picker is
 * a way in, not the only way to move between sections.
 */
async function openApp(page: Page, section: 'planner' | 'raidcomp' | 'tierlists' | 'raids' | 'professions' = 'planner') {
  /*
   * `?simulation=1` is on for every test, which is the escape hatch `featureFlags.ts` describes.
   *
   * It is set here, once, rather than by reloading mid-test. The Simulation tab is offered to DPS
   * specs only, so a test working on a Healer or Tank used to have to reload with the flag to reach
   * it — and that reload now **resets the character**, because a load starts clean since the autosave
   * was removed. A test that switched to Holy Priest and then reloaded would have quietly gone back
   * to simulating a Fury Warrior.
   *
   * The role rule itself is asserted directly, both as a pure function over all 27 specs and against
   * the DOM without this flag, so nothing is lost by having it on here.
   */
  await page.goto('/?simulation=1')
  await page.getByTestId(`section-${section}`).click()

  // The planner runs character creation first, and every test starts with empty storage so it always
  // appears. The four steps open on the defaults — Alliance, Human, Warrior, Fury — which is the
  // character the suite has always assumed, so this walks through without choosing anything. Tests
  // that want a different character change it afterwards through the rail, exactly as before.
  if (section === 'planner') await completeCharacterCreation(page)
}

/**
 * Walks the four creation steps on their defaults — Alliance, Human, Warrior, Fury — which is the
 * character this suite has always assumed.
 *
 * Its own function because creation now runs on **every** load, not just the first: a reload no
 * longer restores an autosaved build, so any test that reloads has to walk it again before the
 * planner is on screen at all.
 */
async function completeCharacterCreation(page: Page) {
  for (let step = 0; step < 3; step++) await page.getByTestId('creator-next').click()
  await page.getByTestId('creator-confirm').click()
}

/**
 * Fills every slot with the old starting set, for the few tests that need a dressed paperdoll.
 *
 * A newly created character now wears nothing, which is the point — but "does the paperdoll draw
 * real item icons" is a question about items, and it needs some. Driven through import rather than
 * by clicking nineteen slots.
 */
async function equipDefaultGear(page: Page) {
  await openPlannerView(page, 'Build')
  const exported = JSON.parse(await page.getByTestId('build-export-output').inputValue())

  /*
   * **The default set resolved for this character, not `defaultGear` as written.** `defaultGear` is the
   * highest-item-level item per slot for nobody in particular, so for a Fury Warrior six visible slots
   * hold things he cannot use — caster wristbands, a caster staff. The import rightly drops those and
   * says so. This helper used to pass them anyway and rely on the importer quietly refilling each
   * dropped slot from the default set, which put items on screen that the import report never
   * mentioned. The importer no longer does that (a dropped slot is left empty, as the report says), so
   * the helper asks for the legal set directly — which is exactly what that refill used to produce.
   */
  const { className, spec } = exported.character as CharacterProfile
  const resolved = normalizeGearForCharacter(defaultGear, className, spec)
  exported.gear = Object.fromEntries(
    gearSlots.map((slot) => [slot, { itemId: resolved[slot].item.id, gemIds: resolved[slot].gemIds.map(() => '') }]),
  )
  await page.getByTestId('build-import-input').fill(JSON.stringify(exported))
  await page.getByTestId('build-import-button').click()
  await page.getByTestId('build-import-load').click()
  await openPlannerView(page, 'Gear')
}

async function openSimulationTab(page: Page) {
  /*
   * Just a click now. `openApp` carries `?simulation=1`, so the tab is present whatever the role and
   * there is nothing to reload — which matters because a reload no longer preserves anything a test
   * set beforehand.
   */
  await page.getByRole('button', { name: 'Simulation', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'What to do next' })).toBeVisible()
}

/**
 * Back to the planner. Several tests interleave the two — change a stat, read the result, change
 * another — so the switch has to work in both directions rather than once per test.
 */
async function openPlannerTab(page: Page) {
  await page.getByRole('button', { name: 'Character Planner', exact: true }).click()
  // Which sub-tab you were last on is session state that survives a trip to Simulation, so coming
  // back does not necessarily land on Gear. Ask for it rather than assuming it.
  await openPlannerView(page, 'Gear')
  // The panel used to carry an "Equipped / Gear" header. It does not: the sub-tab says Gear and the
  // strip says whose. The list is the thing that proves the view is open.
  await expect(page.locator('.gear-list')).toBeVisible()
}

/**
 * The planner's four panels are sub-tabs now rather than one 15-screen column, so a test that wants
 * Talents, Ranked Gear or Build has to ask for it the way a user does. Gear is the default view, so
 * the many gear-only tests need no call at all.
 *
 * Idempotent by design — the helpers below call it freely, and clicking the tab you are already on
 * is a no-op rather than something a test has to track.
 */
async function openPlannerView(page: Page, view: 'Gear' | 'Compare' | 'Talents' | 'Buffs' | 'Ranked Gear' | 'Build') {
  await page.getByRole('navigation', { name: 'Planner sections' }).getByRole('button', { name: view, exact: true }).click()
}

/**
 * Asserts a spec is not offered a slot at all.
 *
 * This exists rather than a bare `expect(slotCell(...)).toHaveCount(0)` because that assertion is
 * **vacuously true on any view where the gear grid is not rendered**. With the panels behind
 * sub-tabs, a test that drifted onto Ranked Gear would keep passing while asserting nothing, which
 * is the worst possible failure for a test whose whole subject is slot visibility.
 */
async function expectSlotHidden(page: Page, slot: string) {
  await openPlannerView(page, 'Gear')
  await expect(slotCell(page, slot)).toHaveCount(0)
}

/** Asserts the ranked-gear panel is showing a given spec's list, switching to that view first. */
async function expectRankedList(page: Page, title: string) {
  await openPlannerView(page, 'Ranked Gear')
  await expect(page.getByText(title)).toBeVisible()
}

/**
 * The Ranked Gear slot picker's button for a slot, by the label that spec uses for it ("Totem").
 * Named "Totem: Totem of the Astral Winds" when the slot holds something, "Totem, empty" when not.
 */
function rankingSlotButton(page: Page, label: string) {
  return page.getByRole('group', { name: 'Slot', exact: true }).getByRole('button', { name: new RegExp(`^${label}[:,]`) })
}

/**
 * Asserts the ranking has a list for a slot, under the label that spec uses for it.
 *
 * Since port step 6 the ranking shows one slot at a time ("Slot by slot"), so this picks the slot
 * and reads its heading. The slot display name is a *heading* only in the ranking — the gear grid
 * renders it as a span — so these assertions belong to that view and nowhere else.
 */
async function expectRankingHeading(page: Page, label: string) {
  await openPlannerView(page, 'Ranked Gear')
  await page.getByTestId('view-slot').click()
  await rankingSlotButton(page, label).click()
  await expect(page.locator('.ranked-head').getByRole('heading', { name: label, exact: true })).toBeVisible()
  await expect(page.locator('.ranked-card').first(), `${label} has ranked items`).toBeVisible()
}

/** The absence form, which needs the view switch even more: elsewhere it passes vacuously. */
async function expectNoRankingHeading(page: Page, label: string) {
  await openPlannerView(page, 'Ranked Gear')
  await page.getByTestId('view-slot').click()
  await expect(page.getByRole('group', { name: 'Slot', exact: true })).toBeVisible()
  await expect(rankingSlotButton(page, label)).toHaveCount(0)
}

/*
 * `readSimulationScore` lived here — run the simulation, read the score, return to the planner. Its
 * only caller was the buff-toggle test, which now works against `calculateStats` directly because
 * the Buffs & Consumables panel it used to click is no longer rendered. Reading a DPS number through
 * two tab switches was always the indirect way to assert that buffs reach the stat totals.
 */

/**
 * Switches to the simulation tab, where the result is always current. There is no Run button since
 * port step 4 (2026-10-17): the tab leads with the stat weights and the upgrade finder, which re-ran
 * the model on every change already, so the estimate does too.
 */
async function runSimulation(page: Page) {
  await openSimulationTab(page)
}

/** The slot's row in the gear grid. Slot *presence* is now this button, not a select. */
function slotCell(page: Page, slot: string) {
  return page.getByRole('button', { name: `${slot} slot`, exact: true })
}

async function openSlot(page: Page, slot: string) {
  // Every gear interaction routes through here, so putting the view switch in one place is what
  // keeps the tests that interleave gear and rankings from having to track which tab they are on.
  await openPlannerView(page, 'Gear')
  await slotCell(page, slot).click()
  // A pane beside the list rather than a dialog over it, since 2026-09-26.
  await expect(page.locator('.slot-pane')).toBeVisible()
}

async function closeSlot(page: Page) {
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.slot-pane')).toHaveCount(0)
}

async function selectSlotItem(page: Page, slot: string, value: string) {
  await openSlot(page, slot)
  await page.getByLabel(slot, { exact: true }).selectOption(value)
  await closeSlot(page)
}

async function selectSlotEnchant(page: Page, slot: string, value: string) {
  await openSlot(page, slot)
  await page.getByLabel(`${slot} enchant`).selectOption(value)
  await closeSlot(page)
}

async function selectSlotGem(page: Page, slot: string, colour: string, value: string) {
  await openSlot(page, slot)
  await page.getByLabel(`${slot} ${colour} socket`).selectOption(value)
  await closeSlot(page)
}

/**
 * Runs the simulation for a spec straight through the domain, with no browser involved.
 *
 * The simulator is hidden from the UI (`isSimulationEnabled` in src/featureFlags.ts), but the findings asserted
 * with this are about the engine rather than the panels — cat form swinging its own weapon, specials
 * layering onto white damage — so they are worth keeping and belong against the functions directly.
 */
/**
 * A race the class can actually be, chosen deterministically.
 *
 * Several tests below used `'Human'` for every class, which TBC does not allow for Druid, Hunter or
 * Shaman. That was harmless while base stats were one invented block per class; it is a hard error
 * now that they are read per race *and* class, which is the guard doing its job rather than a
 * regression. Every first entry in `racesByClass` is an Alliance race, so the `faction: 'Alliance'`
 * these fixtures pass alongside it stays correct.
 */
const legalRaceFor = (className: TbcClass): TbcRace => racesByClass[className][0]

function simulateSpec(className: TbcClass, spec: TbcSpec, race: TbcRace, faction: Faction) {
  const character: CharacterProfile = { faction, race, className, spec }
  const gear = normalizeGearForCharacter(defaultGear, className, spec)
  const role = getRoleForSpec(className, spec)
  const stats = calculateStats(character, gear)
  return { character, gear, role, stats, result: calculateSimulation(character, gear, stats, role) }
}

/** Pulls one labelled row out of a simulation breakdown. */
function breakdownValue(result: { breakdown: readonly { label: string; value: number }[] }, label: RegExp) {
  return result.breakdown.find((entry) => label.test(entry.label))?.value
}

/**
 * Slots a spec legitimately has no ranking for, now that rankings come from the Wowhead guides rather
 * than from hand-written lists that filled every slot by construction.
 *
 * Feral druids and Retribution paladins swing two-handers, so an off-hand ranking would be
 * meaningless rather than missing. The Holy Paladin guide publishes no Libram section at all — that
 * one is a real gap in the source, recorded here rather than papered over with an invented pick.
 */
const RANKING_GAPS = new Set(['Druid|Feral|Off Hand', 'Paladin|Retribution|Off Hand', 'Paladin|Holy|Relic'])

/** Asserts a BiS list covers every slot its spec actually shows, bar the documented gaps above. */
function expectRankedSlotCoverage(list: BisList) {
  const ranked = new Set(list.entries.map((entry) => entry.slot))
  for (const slot of getVisibleGearSlotsForSpec(list.className, list.spec)) {
    if (RANKING_GAPS.has(`${list.className}|${list.spec}|${slot}`)) continue
    // A paired slot counts as ranked when its partner is: one "Trinkets" list serves both trinket
    // sockets, and the panel offers an equip button for each rather than repeating the list.
    const covered = getPairedGearSlots(slot).some((paired) => ranked.has(paired))
    expect(covered, `missing ${list.spec} ${list.className} ranking for ${slot}`).toBe(true)
  }
}

/** Runs assertions against a slot's open popup, then closes it. */
async function withSlotOpen(page: Page, slot: string, assertions: () => Promise<void>) {
  await openSlot(page, slot)
  await assertions()
  await closeSlot(page)
}
import { getGemById, sampleGems, socketBonusIsActive } from '../src/domain/gems/sampleGems'
import { countGemColors, metaGemIsActive } from '../src/domain/gems/gemTypes'
import type { SocketColor } from '../src/domain/gear/itemTypes'
import { classesWithTalents, getTalentData, talentIconNames } from '../src/domain/talents/sampleTalents'
import { POINTS_PER_ROW, TALENT_POINTS_AT_70, canRemovePoint, pointsAboveRow, pointsInTree, pointsSpent, ruleBreaks, whyBlocked } from '../src/domain/talents/talentTypes'
import {
  classHasTalentEffects,
  deriveTalentModifiers,
  flurrySpeedMultiplier,
  noTalentModifiers,
  unmodelledTalents,
  unmodelledTalentsInBuild,
} from '../src/domain/talents/talentModifiers'
import { applyRacialTraits, racialPetDamageMultiplier } from '../src/domain/character/applyRacialTraits'
import { fillerCastsWithTaps, lifeTapMana, LIFE_TAP } from '../src/domain/simulation/lifeTap'
import { emptyStats } from '../src/domain/stats/statTypes'
import { impactCoefficient, spellCritMultiplierWith, spellCritWorth, spellHitTalents, spellTalents, talentedSpell } from '../src/domain/simulation/spellTalents'
import { partialResistFactor } from '../src/domain/simulation/spellTable'
import { createEmptyStats } from '../src/domain/stats/statUtils'
import {
  averagedCooldownEffect,
  classCooldowns,
  cooldownUptime,
  cooldownsFor,
  racialCooldownsFor,
  oneChargeCooldowns,
  oneChargeCooldownsFor,
  oneChargeGain,
  stackingCritWindow,
} from '../src/domain/simulation/classCooldowns'
import { sampleRaidBosses } from '../src/domain/raids/sampleRaidBosses'
import { sampleRaids } from '../src/domain/raids/sampleRaids'
import { formatRaidDate } from '../src/features/raidcomp/exportRosterImage'
import {
  allProfessions,
  getProfessionProfile,
  craftingPathFor,
  craftingPathModel,
  craftingPlanRows,
  craftingTrainingOutsideSteps,
  professionsWithCraftingPaths,
  professionPayoffs,
  payoffFor,
  professionsWithStatPayoff,
  trainingMilestones,
} from '../src/domain/professions'
import type { Profession } from '../src/domain/professions'
import { getBossesForRaid } from '../src/domain/raids/sampleRaidBosses'
import { getAttunementChainForRaid, sampleAttunements } from '../src/domain/raids/sampleAttunements'
import { allSpecTierLists, getPlacementsForSpec, getTierList, specTierLists } from '../src/domain/tierlists'
import { CURRENT_PHASE, getPhase, PHASE_LABEL, PHASES } from '../src/domain/phase'
import { allRaids, type RaidTier } from '../src/domain/raids'
import { allBisLists, requireBisList } from '../src/domain/bis/bisLists'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { distinctIconCount, getIconName, mappedIconCount } from '../src/domain/icons/icons'
import { isObtainable, unobtainableItems, unobtainableWowItemIds } from '../src/domain/gear/obtainability'
import { relevantStats } from '../src/domain/stats/statRelevance'
import { statLabels } from '../src/domain/stats/statTypes'
import {
  MAIN_HAND_HIT_FACTOR,
  OFF_HAND_HIT_FACTOR,
  RAGE_CONVERSION_FACTOR,
  RAGE_PER_POINT_OF_DAMAGE,
  bloodrageRagePerSecond,
  rageDumpUsesPerSecond,
  rageFromDamageTaken,
  rageFromOneSwing,
  ragePerSecondFromWeapon,
} from '../src/domain/simulation/rageModel'
import { getRotationAbilities } from '../src/domain/abilities'
import {
  SEAL_OF_COMMAND_PROCS_PER_MINUTE,
  estimatePaladinHolyDamage,
} from '../src/domain/simulation/paladinSeals'
import {
  WINDFURY_BONUS_ATTACK_POWER,
  WINDFURY_EXTRA_ATTACKS,
  WINDFURY_INTERNAL_COOLDOWN_SECONDS,
  WINDFURY_PROC_CHANCE,
  estimateWindfury,
} from '../src/domain/simulation/weaponImbues'
import { computeManaBudget, manaFromIntellect, mp5RegenPerSecond, spiritRegenPerSecond } from '../src/domain/simulation/manaModel'
import { EMPTY_OFF_HAND, isEmptySlotItem } from '../src/domain/gear/slotCompatibility'
import { applyWeaponSlotRules } from '../src/domain/gear/characterItemRules'


function readStatValue(text: string) {
  const match = text.match(/-?\d+/)
  return match ? Number(match[0]) : 0
}

test('user can run a basic local physical DPS simulation', async ({ page }) => {
  await openApp(page)

  // The site's own name used to head the rail; the planner's heading is the character it is about.
  await expect(page.getByTestId('character-name')).toHaveText('Human Fury Warrior')
  await expect(page.getByRole('region', { name: 'Stats' })).toBeVisible()
  await expect(page.locator('.gear-list')).toBeVisible()
  /*
   * Simulation **is** offered here, and this assertion flipped on 2026-08-21 rather than being
   * dropped. The default character is a Fury Warrior, and the tab is now shown to DPS specs and
   * hidden from Healer and Tank ones — see `SIMULATION_ROLES` in src/featureFlags.ts.
   *
   * It stays asserted in both directions for the same reason it was asserted as absent before: the
   * rule should change because someone decided to change it, not because it drifted.
   */
  await expect(page.getByRole('button', { name: 'Simulation', exact: true })).toHaveCount(1)

  await expect(await characterField(page, 'Class')).toHaveValue('Warrior')
  await expect(await characterField(page, 'Specialization')).toHaveValue('Fury')
  // Deliberately not pinned to a specific item. The default is whichever legal item the catalogue
  // offers first, which legitimately moves whenever the catalogue is re-ingested; what this test
  // actually cares about is that a legal weapon is equipped at all.
  await withSlotOpen(page, 'Main Hand', async () => {
    await expect(page.getByLabel('Main Hand', { exact: true })).not.toHaveValue('')
  })

  // Regression check: Warriors have no Relic slot, and the default gear should not silently
  // inherit phantom spell/healing power from an illegally-equipped Totem/Libram/Idol.
  await expectSlotHidden(page, 'Relic')
  // This used to assert zero spell power on the page. That stopped isolating the bug it was written
  // for once the catalogue grew to ~4,500 items: the first legal item for a slot can now be a caster
  // piece a warrior may legitimately wear, so a non-zero reading is no longer evidence of anything.
  // The real invariant — no relic ever reaches a warrior's gear — is asserted against the domain.
  // Warriors do legitimately hold the zero-stat "No Relic Recommended" placeholder, so the invariant
  // is not "no relic" but "no stats from a relic" — a real totem/libram/idol must never survive here.
  const warriorDefaults = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const relicStats = Object.values(warriorDefaults)
    .filter((slot) => slot.item.armorType === 'Relic')
    .flatMap((slot) => Object.values(slot.item.stats ?? {}))
    .filter((value) => value !== 0)
  expect(relicStats, 'a warrior must not inherit stats from a totem/libram/idol').toEqual([])

  // And the simulation itself still runs for the default character.
  await openSimulationTab(page)
  await expect(page.getByText(/estimated dps/i)).toBeVisible()
  await expect(page.getByTestId('simulation-score')).toContainText(/\d/)
})

test('class, faction, race, gems, and caster simulation flow work', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Faction')).selectOption('Horde')
  await expect(await characterField(page, 'Race')).toHaveValue('Orc')
  await (await characterField(page, 'Race')).selectOption('Blood Elf')
  await (await characterField(page, 'Class')).selectOption('Mage')
  await expect(await characterField(page, 'Specialization')).toHaveValue('Arcane')
  await (await characterField(page, 'Specialization')).selectOption('Fire')

  // The panel used to restate the character as "Blood Elf Fire Mage" under the selects. That summary
  // has been removed, so the selects themselves are the record of what was chosen — and they are the
  // thing the rest of this test depends on being right.
  await expect(await characterField(page, 'Race')).toHaveValue('Blood Elf')
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')
  await expect(await characterField(page, 'Specialization')).toHaveValue('Fire')

  // Real Phase 2 caster gear, replacing the invented "Spellfire Training Robe" and "Apprentice Focus
  // Staff" fixtures deleted on 2026-09-05 — the same reason Shield of Rehearsal went below. A test
  // exercising the caster path should rest on items that exist and actually carry spell power.
  await selectSlotItem(page, 'Chest', 'vestments-of-the-sea-witch')
  await selectSlotItem(page, 'Main Hand', 'the-nexus-key')
  // Equip a head piece known to have a red socket rather than assuming the default one does — the
  // default moved when the catalogue was re-ingested, and socketing is the point of this test.
  await selectSlotItem(page, 'Head', 'crown-of-the-sea-witch')
  await selectSlotGem(page, 'Head', 'Red', 'Runed Living Ruby')
  await selectSlotEnchant(page, 'Head', 'Glyph of Power')

  // The rail is always on screen; the simulation result is a tab away.
  await expect(await statRow(page, 'spell-power')).toBeVisible()
  await runSimulation(page)
  await expect(page.getByText(/Estimated DPS/i)).toBeVisible()
  await expect(page.getByText(/Spell hit\/crit table/i)).toBeVisible()
  await expect(page.getByText('Spell power scaling', { exact: true })).toBeVisible()
})

test('healer and tank roles produce role-specific results', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Class')).selectOption('Priest')
  await expect(await characterField(page, 'Specialization')).toHaveValue('Discipline')
  await (await characterField(page, 'Specialization')).selectOption('Holy')
  // Real healing gloves, replacing the invented "Healer's Grace Gloves" fixture. The enchant applied
  // below is a healing enchant, so the item under it has to carry healing power for the assertion to
  // mean anything.
  await selectSlotItem(page, 'Hands', 'gloves-of-the-avatar')
  await selectSlotEnchant(page, 'Hands', 'Gloves - Major Healing')

  // Gear on the planner, results on the simulation tab, and back again for the tank half.
  await runSimulation(page)
  await expect(page.getByText(/Estimated Healing/i)).toBeVisible()
  await expect(page.getByText(/Heal crit\/haste estimate/i)).toBeVisible()

  await openPlannerTab(page)
  await (await characterField(page, 'Class')).selectOption('Paladin')
  await (await characterField(page, 'Specialization')).selectOption('Protection')
  // Real plate, replacing the invented "Bulwark Chestguard" fixture — 1,825 armour and 56 stamina,
  // which is what a tank assertion needs underneath it.
  await selectSlotItem(page, 'Chest', 'bulwark-of-the-ancient-kings')
  // Aldori Legacy Defender rather than the old Shield of Rehearsal fixture, which could not be found
  // in Wowhead's TBC database at all and has since been deleted from the catalogue as fictional.
  // A test asserting real block mechanics must rest on an item that exists.
  await selectSlotItem(page, 'Off Hand', 'aldori-legacy-defender')

  await runSimulation(page)

  // The tank path has to use the *defender-side* base chances. It previously reused the
  // attacker-side formulas symmetrically, which handed the player the boss's own 14% parry and made
  // a bigger level gap *raise* the player's avoidance.
  await expect(page.getByText(/defender-side base chances/i)).toBeVisible()

  // Avoidance is broken out per outcome rather than lumped into one number, so a wrong term can be
  // seen rather than hiding inside a total.
  const tankBreakdown = page.locator('.breakdown-list')
  await expect(tankBreakdown).toContainText(/Dodge/i)
  await expect(tankBreakdown).toContainText(/Boss miss chance/i)

  // A Paladin with the shield equipped above must have both parry and block credited — those are
  // gated on class and on actually holding a shield.
  await expect(tankBreakdown).not.toContainText(/cannot parry/i)
  await expect(tankBreakdown).not.toContainText(/no shield equipped/i)

  // Range sanity. The tank model has now been rewritten twice, and the failure mode of a bad
  // avoidance term is not a missing row — it is a plausible-looking row with an impossible number in
  // it. These are invariants of the mechanic, not of any particular model, so they should hold
  // through future changes too.
  const percentRow = async (label: RegExp) => {
    // Values are grouped ("12,345") since port step 4, so the commas go before the number is read.
    const text = (await tankBreakdown.locator('div', { hasText: label }).first().innerText()).replace(/,/g, '')
    return Number(text.match(/(-?[\d.]+)\s*%?\s*$/)?.[1] ?? 'NaN')
  }

  const totalAvoidance = await percentRow(/Total avoidance/i)
  expect(totalAvoidance).toBeGreaterThan(0)
  // One swing produces one outcome, so avoidance cannot exceed the whole roll.
  expect(totalAvoidance).toBeLessThanOrEqual(100)

  // Crushing blows are a flat 15% at most, and only what survives the rest of the ordered table.
  const crushing = await percentRow(/Crushing blows/i)
  expect(crushing).toBeGreaterThanOrEqual(0)
  expect(crushing).toBeLessThanOrEqual(15)

  // A swing that lands can crit for 2x, so this can exceed 100% — but not by an order of magnitude,
  // and it can never be negative.
  const perSwing = await percentRow(/Damage taken per swing/i)
  expect(perSwing).toBeGreaterThan(0)
  expect(perSwing).toBeLessThan(200)

  // Effective Health is health divided by the fraction of a swing that actually lands, so it must
  // come out at least as large as the health itself — mitigation and avoidance can only stretch a
  // health pool, never shrink it. If this ever inverts, the multiplier has been applied upside down.
  const healthFromStamina = await percentRow(/Health from Stamina/i)
  const effectiveHealth = Number((await page.getByTestId('simulation-score').innerText()).replace(/,/g, ''))
  expect(healthFromStamina).toBeGreaterThan(0)
  expect(effectiveHealth).toBeGreaterThanOrEqual(healthFromStamina)
})

test('expanded gear foundation has multiple options for every slot', async ({ page }) => {
  await openApp(page)

  // Default character is Warrior/Fury, which has no Relic slot in TBC (only Shaman/Paladin/Druid do),
  // so ask the domain which slots are actually rendered rather than hardcoding the exception.
  const visibleSlotsForDefaultCharacter = getVisibleGearSlotsForSpec('Warrior', 'Fury')

  for (const slot of gearSlots) {
    const itemOptions = getItemsForSlot(slot)
    expect(itemOptions.length, `${slot} should have multiple data options`).toBeGreaterThan(1)
  }

  // Every visible slot must render a cell, and opening one must offer real options. The exhaustive
  // per-slot check is the domain loop above; repeating it through 16 popup open/close cycles would
  // cost about five seconds to re-prove the same thing.
  for (const slot of visibleSlotsForDefaultCharacter) {
    await expect(slotCell(page, slot), `${slot} should render a gear cell`).toHaveCount(1)
  }

  await withSlotOpen(page, 'Chest', async () => {
    await expect(page.getByLabel('Chest', { exact: true }).locator('option')).not.toHaveCount(0)
  })
})

test('Enhancement Shaman Phase 2 starter ranking resolves to catalog items', async () => {
  expectRankedSlotCoverage(enhancementShamanPhase2Bis)

  for (const entry of enhancementShamanPhase2Bis.entries) {
    const item = getItemById(entry.itemId)
    expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
    expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
    if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
  }

  expect(getItemById('cataclysm-helm')?.notes).toMatch(/set-bonus/i)
  expect(getItemById('true-aim-stalker-bands')?.slot).toBe('Wrists')
  expect(getItemById('dragonstrike')?.craftedBy).toBe('Blacksmithing')
  expect(getItemById('totem-of-the-astral-winds')?.allowedClasses).toContain('Shaman')
})

test('Enhancement Shaman can pick expanded Phase 2 options and still simulate', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Faction')).selectOption('Horde')
  await (await characterField(page, 'Race')).selectOption('Troll')
  await (await characterField(page, 'Class')).selectOption('Shaman')
  await (await characterField(page, 'Specialization')).selectOption('Enhancement')

  const before = readStatValue(await (await statRow(page, 'attack-power')).innerText())

  await selectSlotItem(page, 'Head', 'cataclysm-helm')
  await selectSlotItem(page, 'Wrists', 'true-aim-stalker-bands')
  await selectSlotItem(page, 'Main Hand', 'talon-of-the-phoenix')
  await selectSlotItem(page, 'Off Hand', 'rod-of-the-sun-king')
  await selectSlotItem(page, 'Totem', 'totem-of-the-astral-winds')

  await withSlotOpen(page, 'Main Hand', async () => {
    await expect(page.getByLabel('Main Hand', { exact: true })).toHaveValue('talon-of-the-phoenix')
  })
  await withSlotOpen(page, 'Main Hand', async () => {
    await expect(page.getByLabel('Main Hand', { exact: true }).locator('option', { hasText: 'Dragonstrike' })).toHaveCount(1)
  })

  // Not "greater than": the starting gear is now the highest item level the catalogue offers for each
  // slot, so deliberately equipping a specific Tier 5 set piece can legitimately lower a stat. What
  // has to hold is that the picks reach the stat pipeline at all.
  const after = readStatValue(await (await statRow(page, 'attack-power')).innerText())
  expect(after).toBeGreaterThan(0)
  expect(after, 'equipping five different items must move attack power').not.toBe(before)
})

test('Enhancement Shaman filters gear, relics, enchants, and source details by spec', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Faction')).selectOption('Horde')
  await (await characterField(page, 'Race')).selectOption('Troll')
  await (await characterField(page, 'Class')).selectOption('Shaman')
  await (await characterField(page, 'Specialization')).selectOption('Enhancement')

  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: 'Rod of the Sun King' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Off Hand', async () => {
    // Aldori Legacy Defender rather than the old Shield of Rehearsal fixture. That item has since
    // been deleted as fictional, which would have made this assertion pass for the worst possible
    // reason — an absence test against something that does not exist proves nothing about filtering.
    // This one is a real Tank shield a Protection Warrior *is* offered (247 off-hand options against
    // an Enhancement Shaman's 126), so its absence here is the filter actually working.
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: 'Aldori Legacy Defender' })).toHaveCount(0)
  })

  await withSlotOpen(page, 'Main Hand', async () => {
    await expect(page.getByLabel('Main Hand enchant')).toContainText('Weapon - Mongoose')
  })
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand enchant')).toContainText('Weapon - Mongoose')
  })
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand enchant')).not.toContainText('Shield - Major Stamina')
  })

  await expectSlotHidden(page, 'Ranged')
  await expect(page.getByText('No Ranged Weapon Recommended')).toHaveCount(0)

  await withSlotOpen(page, 'Totem', async () => {
    await expect(page.getByLabel('Totem', { exact: true }).locator('option', { hasText: 'Totem of the Astral Winds' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Totem', async () => {
    await expect(page.getByLabel('Totem', { exact: true }).locator('option', { hasText: 'Idol of Testing' })).toHaveCount(0)
  })
  await withSlotOpen(page, 'Totem', async () => {
    await expect(page.getByLabel('Totem', { exact: true }).locator('option', { hasText: 'Libram of Testing' })).toHaveCount(0)
  })
  await expectRankingHeading(page, 'Totem')
  await expectNoRankingHeading(page, 'Ranged')

  // Where an item drops is Ranked Gear's second view since port step 6: every ranked item grouped by
  // raid and boss, so Leotheras' drops sit under him inside Serpentshrine Cavern.
  await page.getByTestId('view-where').click()
  const leotheras = page.getByTestId('ranked-group-serpentshrine-cavern').locator('.ranked-boss', { hasText: 'Leotheras the Blind' })
  await expect(leotheras.locator('.ranked-row').first()).toBeVisible()
  // A pick the data flags is still said to need checking, on its card: the top ring here.
  await page.getByTestId('view-slot').click()
  await rankingSlotButton(page, 'Finger 1').click()
  await expect(page.getByText(/Needs source\/rank verification/i).first()).toBeVisible()
})

test('BiS panel shows Enhancement Shaman rankings and equips a listed item', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Ranked Gear')

  await expect(page.getByRole('heading', { name: 'Ranked Gear', exact: true })).toBeVisible()

  await (await characterField(page, 'Faction')).selectOption('Horde')
  await (await characterField(page, 'Race')).selectOption('Troll')
  await (await characterField(page, 'Class')).selectOption('Shaman')
  await (await characterField(page, 'Specialization')).selectOption('Enhancement')

  await expect(page.getByTestId('bis-panel')).toBeVisible()
  await expectRankedList(page, 'Enhancement Shaman Phase 2 Ranked List')
  await expectRankingHeading(page, 'Head')
  // Each pick is its game tooltip since port step 6, ranked on its card: Cataclysm Helm is Head's #1.
  await expect(page.getByTestId('ranked-card-cataclysm-helm')).toContainText('#1')
  await expect(page.getByTestId('ranked-card-cataclysm-helm').locator('.item-tip')).toContainText('Cataclysm Helm')

  const before = readStatValue(await (await statRow(page, 'attack-power')).innerText())
  await page.getByRole('button', { name: /Equip Cataclysm Helm/i }).click()

  await withSlotOpen(page, 'Head', async () => {
    await expect(page.getByLabel('Head', { exact: true })).toHaveValue('cataclysm-helm')
  })
  // Checking the gear grid moved us back to the Gear view; the Equipped button lives on the ranking.
  await openPlannerView(page, 'Ranked Gear')
  await expect(page.getByRole('button', { name: /Equipped/i }).first()).toBeDisabled()

  const after = readStatValue(await (await statRow(page, 'attack-power')).innerText())
  expect(after).toBeGreaterThan(before)
})

test('BiS panel can equip paired trinket targets without duplicating unique items', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Faction')).selectOption('Horde')
  await (await characterField(page, 'Race')).selectOption('Troll')
  await (await characterField(page, 'Class')).selectOption('Shaman')
  await (await characterField(page, 'Specialization')).selectOption('Enhancement')

  // One list for both trinkets, shown for whichever trinket slot is picked, so each card equips into
  // that slot: the ranking is not duplicated across Trinket 1 and Trinket 2.
  const dragonspineCard = page.getByTestId('ranked-card-dragonspine-trophy')
  const bloodlustCard = page.getByTestId('ranked-card-bloodlust-brooch')

  // This test alternates between the ranking and the gear grid, which are separate sub-tabs now.
  // `withSlotOpen` moves to Gear on its own, so each return to a card has to ask for Ranked Gear.
  await openPlannerView(page, 'Ranked Gear')
  await rankingSlotButton(page, 'Trinket 1').click()
  await dragonspineCard.getByRole('button', { name: 'Equip Dragonspine Trophy in Trinket 1' }).click()
  await withSlotOpen(page, 'Trinket 1', async () => {
    await expect(page.getByLabel('Trinket 1', { exact: true })).toHaveValue('dragonspine-trophy')
  })

  // The second trinket cannot take a second Dragonspine.
  await openPlannerView(page, 'Ranked Gear')
  await rankingSlotButton(page, 'Trinket 2').click()
  await expect(dragonspineCard.getByRole('button', { name: 'Unique: already in Trinket 1' })).toBeDisabled()

  await bloodlustCard.getByRole('button', { name: 'Equip Bloodlust Brooch in Trinket 2' }).click()
  await withSlotOpen(page, 'Trinket 2', async () => {
    await expect(page.getByLabel('Trinket 2', { exact: true })).toHaveValue('bloodlust-brooch')
  })
})

test('paired ring and trinket slots share compatible options and block duplicate unique items', async ({ page }) => {
  await openApp(page)

  await withSlotOpen(page, 'Trinket 1', async () => {
    await expect(page.getByLabel('Trinket 1', { exact: true }).locator('option', { hasText: 'Dragonspine Trophy' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Trinket 2', async () => {
    await expect(page.getByLabel('Trinket 2', { exact: true }).locator('option', { hasText: 'Dragonspine Trophy' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Trinket 1', async () => {
    await expect(page.getByLabel('Trinket 1', { exact: true }).locator('option', { hasText: 'Bloodlust Brooch' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Trinket 2', async () => {
    await expect(page.getByLabel('Trinket 2', { exact: true }).locator('option', { hasText: 'Bloodlust Brooch' })).toHaveCount(1)
  })

  await selectSlotItem(page, 'Trinket 1', 'dragonspine-trophy')
  await withSlotOpen(page, 'Trinket 2', async () => {
    await expect(page.getByLabel('Trinket 2', { exact: true }).locator('option[value="dragonspine-trophy"]')).toHaveAttribute('disabled', '')
  })
  await selectSlotItem(page, 'Trinket 2', 'bloodlust-brooch')

  await withSlotOpen(page, 'Trinket 1', async () => {
    await expect(page.getByLabel('Trinket 1', { exact: true })).toHaveValue('dragonspine-trophy')
  })
  await withSlotOpen(page, 'Trinket 2', async () => {
    await expect(page.getByLabel('Trinket 2', { exact: true })).toHaveValue('bloodlust-brooch')
  })

  await withSlotOpen(page, 'Finger 1', async () => {
    await expect(page.getByLabel('Finger 1', { exact: true }).locator('option', { hasText: 'Ring of a Thousand Marks' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Finger 2', async () => {
    await expect(page.getByLabel('Finger 2', { exact: true }).locator('option', { hasText: 'Ring of a Thousand Marks' })).toHaveCount(1)
  })

  await selectSlotItem(page, 'Finger 1', 'ring-of-a-thousand-marks')
  await withSlotOpen(page, 'Finger 2', async () => {
    await expect(page.getByLabel('Finger 2', { exact: true }).locator('option[value="ring-of-a-thousand-marks"]')).toHaveAttribute('disabled', '')
  })
  await selectSlotItem(page, 'Finger 2', 'garonas-signet-ring')

  await withSlotOpen(page, 'Finger 1', async () => {
    await expect(page.getByLabel('Finger 1', { exact: true })).toHaveValue('ring-of-a-thousand-marks')
  })
  await withSlotOpen(page, 'Finger 2', async () => {
    await expect(page.getByLabel('Finger 2', { exact: true })).toHaveValue('garonas-signet-ring')
  })
})

test('Elemental and Restoration Shaman Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [elementalShamanPhase2Bis, restorationShamanPhase2Bis]) {
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('every class has a legal race in both factions, and every race maps back to its classes', async () => {
  for (const { className } of tbcClasses) {
    for (const faction of factions) {
      expect(getRacesForClassAndFaction(className, faction).length, `${className} should have a legal race in ${faction}`).toBeGreaterThan(0)
    }
  }

  for (const [className, races] of Object.entries(racesByClass)) {
    for (const race of races) {
      expect(getClassesForRace(race), `${race} should list ${className} as playable`).toContain(className)
    }
  }
})

test('Arms, Fury, and Protection Warrior Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [armsWarriorPhase2Bis, furyWarriorPhase2Bis, protectionWarriorPhase2Bis]) {
    // Warriors have no Relic slot in TBC, so only the other 17 slots are expected to be ranked.
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('race/class selection enforces real TBC legality in the UI', async ({ page }) => {
  await openApp(page)

  // Default is Alliance/Human; Human cannot be a Shaman, so Shaman should not be a selectable class yet.
  await expect((await characterField(page, 'Class')).locator('option', { hasText: 'Shaman' })).toHaveCount(0)

  await (await characterField(page, 'Race')).selectOption('Draenei')
  await expect((await characterField(page, 'Class')).locator('option', { hasText: 'Shaman' })).toHaveCount(1)

  await (await characterField(page, 'Class')).selectOption('Shaman')
  await expect(await characterField(page, 'Specialization')).toHaveValue('Elemental')

  // Switching faction should keep the class legal by picking a valid race for it (Draenei -> Horde has no Draenei,
  // so it should land on a Horde race that can still be a Shaman: Orc, Tauren, or Troll).
  await (await characterField(page, 'Faction')).selectOption('Horde')
  await expect(await characterField(page, 'Race')).toHaveValue(/Orc|Tauren|Troll/)
  await expect(await characterField(page, 'Class')).toHaveValue('Shaman')
})

test('crafted items show recipe source, required skill, and material farm locations', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Class')).selectOption('Mage')

  /*
   * **Spellfire Gloves, the real set piece, rather than the invented "Spellfire Training Robe" this
   * test used to equip.** That entry was deleted on 2026-09-05 along with the rest of the Phase 1
   * placeholder gear, and the numbers it carried show why: it claimed 350 skill and 4x Spellcloth,
   * where the real Spellfire recipes are 375 and 2x. The assertions below are the item's actual
   * crafting data, which is the only kind worth asserting on a panel whose job is to report it.
   */
  await selectSlotItem(page, 'Hands', 'spellfire-gloves')

  await openSlot(page, 'Hands')
  const craftingDetails = page.getByLabel('Hands crafting details')
  await expect(craftingDetails).toContainText('Tailoring')
  await expect(craftingDetails).toContainText('375 skill')
  await expect(craftingDetails).toContainText('Spellfire Tailoring')
  await expect(craftingDetails).toContainText('Gidge Spellweave')
  await expect(craftingDetails).toContainText('2x Spellcloth')
  await expect(craftingDetails).toContainText('Primal Mana')
})

test('item quality renders with the standard WoW rarity color', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Faction')).selectOption('Horde')
  await (await characterField(page, 'Race')).selectOption('Troll')
  await (await characterField(page, 'Class')).selectOption('Shaman')
  await (await characterField(page, 'Specialization')).selectOption('Enhancement')
  await selectSlotItem(page, 'Head', 'cataclysm-helm')

  // Quality is carried by colour on the item name itself now, rather than spelled out in a caption.
  // That is the whole reason quality is the one chromatic signal left in the interface, so the colour
  // is the assertion that matters.
  const itemName = page.getByRole('button', { name: 'Head slot', exact: true }).locator('.gear-row-item')
  await expect(itemName).toHaveText('Cataclysm Helm')
  await expect(itemName).toHaveCSS('color', 'rgb(163, 53, 238)')
})

test('character role sets a distinct accent color across Character, Stats, and Simulator panels', async ({ page }) => {
  await openApp(page)

  // The accents are the muted set now. They were amber-500/violet-500/teal-400/blue-400, which
  // competed with epic purple and rare blue for attention; role is real information, but item quality
  // has to stay the loudest colour on screen. Values come from roleAccentColors.
  const physicalDps = 'rgb(156, 115, 70)'
  const healer = 'rgb(77, 138, 128)'

  /*
   * On the planner the accent is a 3px mark before the character's name — read off the pseudo-element
   * because that is where it lives. It used to be a border across the top of the rail's Character
   * panel; the panel went with the rail, and a strip one line tall cannot spend a whole edge on a
   * colour without becoming the loudest thing on the screen.
   */
  const nameAccent = () =>
    page.getByTestId('character-name').evaluate((el) => getComputedStyle(el, '::before').backgroundColor)
  expect(await nameAccent()).toBe(physicalDps)

  await (await characterField(page, 'Class')).selectOption('Priest')
  await (await characterField(page, 'Specialization')).selectOption('Holy')

  // Holy Priest is a Healer, and the accent carries to the simulator too.
  expect(await nameAccent()).toBe(healer)

  await openSimulationTab(page)
  await expect(page.getByRole('region', { name: 'What to do next' })).toHaveCSS('border-top-color', healer)
})

test('Elemental and Restoration Shaman get Totem/Ranged spec-aware slot treatment and their own BiS list', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Faction')).selectOption('Horde')
  await (await characterField(page, 'Race')).selectOption('Troll')
  await (await characterField(page, 'Class')).selectOption('Shaman')
  await (await characterField(page, 'Specialization')).selectOption('Elemental')

  await expectSlotHidden(page, 'Ranged')
  await expectRankingHeading(page, 'Totem')
  await expectRankedList(page, 'Elemental Shaman Phase 2 Ranked List')
  await withSlotOpen(page, 'Main Hand', async () => {
    await expect(page.getByLabel('Main Hand', { exact: true }).locator('option', { hasText: 'The Nexus Key' })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Restoration')

  await expectSlotHidden(page, 'Ranged')
  await expectRankingHeading(page, 'Totem')
  await expectRankedList(page, 'Restoration Shaman Phase 2 Ranked List')
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: 'Aegis of the Vindicator' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: 'Rod of the Sun King' })).toHaveCount(0)
  })
})

test('Warrior specs hide the Relic slot and each get their own BiS list', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Class')).selectOption('Warrior')
  await (await characterField(page, 'Specialization')).selectOption('Arms')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Arms Warrior Phase 2 Ranked List')
  await withSlotOpen(page, 'Main Hand', async () => {
    await expect(page.getByLabel('Main Hand', { exact: true }).locator('option', { hasText: 'Twinblade of the Phoenix' })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Protection')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Protection Warrior Phase 2 Ranked List')
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: 'Aldori Legacy Defender' })).toHaveCount(1)
  })

  await selectSlotItem(page, 'Chest', 'destroyer-chestguard-tank')
})

test('Holy, Protection, and Retribution Paladin Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [holyPaladinPhase2Bis, protectionPaladinPhase2Bis, retributionPaladinPhase2Bis]) {
    // Paladin has a Relic (Libram) slot but no Ranged slot (they share the same physical slot in TBC).
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('Paladin specs hide the Ranged slot, label Relic as Libram, and each get their own BiS list', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Class')).selectOption('Paladin')
  await (await characterField(page, 'Specialization')).selectOption('Holy')

  await expectSlotHidden(page, 'Ranged')
  // Asserted on the gear slot rather than a BiS heading: the Holy Paladin guide publishes no Libram
  // section, so there is no ranking to head — but the slot itself must still be labelled Libram.
  await expect(slotCell(page, 'Libram')).toHaveCount(1)
  await expectRankedList(page, 'Holy Paladin Phase 2 Ranked List')
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: 'Aegis of the Vindicator' })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Protection')

  await expectSlotHidden(page, 'Ranged')
  await expectRankingHeading(page, 'Libram')
  await expectRankedList(page, 'Protection Paladin Phase 2 Ranked List')

  await (await characterField(page, 'Specialization')).selectOption('Retribution')

  await expectSlotHidden(page, 'Ranged')
  await expectRankingHeading(page, 'Libram')
  await expectRankedList(page, 'Retribution Paladin Phase 2 Ranked List')
})

test('Discipline, Holy, and Shadow Priest Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [disciplinePriestPhase2Bis, holyPriestPhase2Bis, shadowPriestPhase2Bis]) {
    // Priests have no Relic slot in TBC (only Shaman/Paladin/Druid do); they use a real Ranged wand instead.
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('Priest specs hide the Relic slot, use a real Ranged wand, and each get their own BiS list', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Class')).selectOption('Priest')
  await (await characterField(page, 'Specialization')).selectOption('Holy')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Holy Priest Phase 2 Ranked List')
  await withSlotOpen(page, 'Ranged', async () => {
    await expect(page.getByLabel('Ranged', { exact: true }).locator('option', { hasText: 'Luminescent Rod of the Naaru' })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Discipline')
  await expectRankedList(page, 'Discipline Priest Phase 2 Ranked List')

  await (await characterField(page, 'Specialization')).selectOption('Shadow')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Shadow Priest Phase 2 Ranked List')
  await withSlotOpen(page, 'Ranged', async () => {
    await expect(page.getByLabel('Ranged', { exact: true }).locator('option', { hasText: 'Wand of the Forgotten Star' })).toHaveCount(1)
  })
})

test('Balance, Feral, and Restoration Druid Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [balanceDruidPhase2Bis, feralDruidPhase2Bis, restorationDruidPhase2Bis]) {
    // Druid has a Relic (Idol) slot but no Ranged slot (they share the same physical slot in TBC).
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('Druid specs hide the Ranged slot, label Relic as Idol, and each get their own BiS list', async ({ page }) => {
  await openApp(page)

  // Druid is only legal for Night Elf (Alliance) and Tauren (Horde); pick Night Elf before Class so it's offered.
  await (await characterField(page, 'Race')).selectOption('Night Elf')
  await (await characterField(page, 'Class')).selectOption('Druid')
  await (await characterField(page, 'Specialization')).selectOption('Balance')

  await expectSlotHidden(page, 'Ranged')
  await expectRankingHeading(page, 'Idol')
  await expectRankedList(page, 'Balance Druid Phase 2 Ranked List')

  await (await characterField(page, 'Specialization')).selectOption('Feral')

  await expectSlotHidden(page, 'Ranged')
  await expectRankingHeading(page, 'Idol')
  await expectRankedList(page, 'Feral Druid Phase 2 Ranked List')

  await (await characterField(page, 'Specialization')).selectOption('Restoration')

  await expectSlotHidden(page, 'Ranged')
  await expectRankingHeading(page, 'Idol')
  await expectRankedList(page, 'Restoration Druid Phase 2 Ranked List')
})

test('Beast Mastery, Marksmanship, and Survival Hunter Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [beastMasteryHunterPhase2Bis, marksmanshipHunterPhase2Bis, survivalHunterPhase2Bis]) {
    // Hunter has no Relic slot (only Shaman/Paladin/Druid do); Ranged is the primary damage slot.
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('Hunter specs hide the Relic slot, keep Ranged as the primary weapon, and each get their own BiS list', async ({ page }) => {
  await openApp(page)

  // Hunter is not legal for the default Human race; pick Dwarf first so Hunter is offered.
  await (await characterField(page, 'Race')).selectOption('Dwarf')
  await (await characterField(page, 'Class')).selectOption('Hunter')
  await (await characterField(page, 'Specialization')).selectOption('Beast Mastery')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Beast Mastery Hunter Phase 2 Ranked List')
  await withSlotOpen(page, 'Ranged', async () => {
    await expect(page.getByLabel('Ranged', { exact: true }).locator('option', { hasText: 'Sunfury Bow of the Phoenix' })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Marksmanship')
  await expectRankedList(page, 'Marksmanship Hunter Phase 2 Ranked List')

  await (await characterField(page, 'Specialization')).selectOption('Survival')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Survival Hunter Phase 2 Ranked List')
  await withSlotOpen(page, 'Hands', async () => {
    await expect(page.getByLabel('Hands', { exact: true }).locator('option', { hasText: 'Gloves of Dexterous Manipulation' })).toHaveCount(1)
  })
})

test('Arcane, Fire, and Frost Mage Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [arcaneMagePhase2Bis, fireMagePhase2Bis, frostMagePhase2Bis]) {
    // Mage has no Relic slot in TBC (only Shaman/Paladin/Druid do); Ranged holds a wand.
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('Mage specs hide the Relic slot, use a real Ranged wand, and each get their own BiS list', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Class')).selectOption('Mage')
  await (await characterField(page, 'Specialization')).selectOption('Arcane')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Arcane Mage Phase 2 Ranked List')
  await withSlotOpen(page, 'Ranged', async () => {
    await expect(page.getByLabel('Ranged', { exact: true }).locator('option', { hasText: 'Eredar Wand of Obliteration' })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Fire')
  await expectRankedList(page, 'Fire Mage Phase 2 Ranked List')

  await (await characterField(page, 'Specialization')).selectOption('Frost')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Frost Mage Phase 2 Ranked List')
  await withSlotOpen(page, 'Ranged', async () => {
    await expect(page.getByLabel('Ranged', { exact: true }).locator('option', { hasText: 'Wand of the Forgotten Star' })).toHaveCount(1)
  })
})

test('every class and spec now resolves to a Phase 2 BiS list', async () => {
  for (const { className, specs } of tbcClasses) {
    for (const spec of specs) {
      const bisList = getBisListForSpec(className, spec)
      expect(bisList, `missing a Phase 2 BiS list for ${spec} ${className}`).toBeTruthy()
    }
  }
})

test('every recommended gem and enchant across all BiS lists resolves to a real catalog entry', async () => {
  for (const bisList of bisLists) {
    for (const entry of bisList.entries) {
      for (const gemId of entry.recommendedGemIds ?? []) {
        expect(getGemById(gemId), `${gemId} recommended by ${bisList.id}/${entry.slot} should exist in sampleGems`).toBeTruthy()
      }
      if (entry.recommendedEnchantId) {
        expect(getEnchantById(entry.recommendedEnchantId), `${entry.recommendedEnchantId} recommended by ${bisList.id}/${entry.slot} should exist in sampleEnchants`).toBeTruthy()
      }
    }
  }
})

test("the guide's gem and enchant advice sits on each slot's final rank 1, and nowhere else", async () => {
  /*
   * It used to follow the guide's own #1, read before the ranks were made dense per slot, so an entry
   * promoted to rank 1 came without it: every Hunter's off hand (Claw of the Phoenix, #2 in the
   * guide's weapons table) went unenchanted in the recommended set and in the best case.
   */
  for (const bisList of bisLists) {
    const guide = getGuideRecommendation(bisList.className, bisList.spec)
    for (const entry of bisList.entries) {
      const where = `${bisList.id}/${entry.slot} #${entry.rank}`
      if (entry.rank !== 1) {
        expect(entry.recommendedEnchantId, where).toBeUndefined()
        expect(entry.recommendedGemIds, where).toBeUndefined()
        continue
      }
      expect(entry.recommendedEnchantId, where).toBe(guide?.enchants[entry.slot])
    }
  }
  const claw = beastMasteryHunterPhase2Bis.entries.find((entry) => entry.slot === 'Off Hand' && entry.rank === 1)
  expect(claw?.itemId).toBe('claw-of-the-phoenix')
  expect(claw?.recommendedEnchantId).toBe('weapon-agility')
})

// The recommendations now come from the separate enchants-and-gems guides, so this runs again.
test('Tank BiS lists recommend a Meta-colored gem for their Head Meta socket', async () => {
  for (const bisList of [protectionPaladinPhase2Bis, protectionWarriorPhase2Bis]) {
    const headEntry = bisList.entries.find((entry) => entry.slot === 'Head' && entry.rank === 1)
    const item = headEntry ? getItemById(headEntry.itemId) : undefined
    const sockets = item?.sockets ?? []

    // Gems are recommended per socket, in the item's own socket order, so the meta gem sits wherever
    // the meta socket is — not necessarily first. Asserting index 0 only worked by luck.
    const metaIndex = sockets.indexOf('Meta')
    expect(metaIndex, `${bisList.id} head piece should have a Meta socket`).toBeGreaterThanOrEqual(0)

    const metaGem = getGemById(headEntry?.recommendedGemIds?.[metaIndex])
    expect(metaGem?.color, `${bisList.id} Meta socket should get a Meta gem`).toBe('Meta')

    // And the other sockets must not be given a meta gem, which fits nothing else.
    sockets.forEach((socket, index) => {
      if (socket === 'Meta') return
      const gem = getGemById(headEntry?.recommendedGemIds?.[index])
      if (gem) expect(gem.color, `${bisList.id} ${socket} socket should not get a Meta gem`).not.toBe('Meta')
    })
  }
})

test('Assassination, Combat, and Subtlety Rogue Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [assassinationRoguePhase2Bis, combatRoguePhase2Bis, subtletyRoguePhase2Bis]) {
    // Rogue has no Relic slot (only Shaman/Paladin/Druid do); every spec dual-wields into Off Hand.
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('Rogue specs hide the Relic slot, support full dual-wield, and each get their own BiS list', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Class')).selectOption('Rogue')
  await (await characterField(page, 'Specialization')).selectOption('Assassination')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Assassination Rogue Phase 2 Ranked List')
  await withSlotOpen(page, 'Main Hand', async () => {
    await expect(page.getByLabel('Main Hand', { exact: true }).locator('option', { hasText: 'Fang of Vashj' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: 'Heartrazor' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Ranged', async () => {
    await expect(page.getByLabel('Ranged', { exact: true }).locator('option', { hasText: 'Arcanite Steam-Pistol' })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Combat')
  await expectRankedList(page, 'Combat Rogue Phase 2 Ranked List')
  await withSlotOpen(page, 'Main Hand', async () => {
    // Was 'Warp Slicer', which is one of Kael'thas's encounter weapons and is no longer offered to
    // anyone — see domain/gear/obtainability.ts. Rod of the Sun King is a real ilvl 141 Tempest Keep
    // drop and an actual Combat Rogue main-hand, so it tests the same thing without asserting a bug.
    await expect(page.getByLabel('Main Hand', { exact: true }).locator('option', { hasText: 'Rod of the Sun King' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: "Latro's Shifting Sword" })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Subtlety')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Subtlety Rogue Phase 2 Ranked List')
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: "Latro's Shifting Sword" })).toHaveCount(1)
  })
})

test('Affliction, Demonology, and Destruction Warlock Phase 2 starter rankings resolve to catalog items', async () => {
  for (const bisList of [afflictionWarlockPhase2Bis, demonologyWarlockPhase2Bis, destructionWarlockPhase2Bis]) {
    // Warlock has no Relic slot (only Shaman/Paladin/Druid do); Ranged holds a wand.
    expectRankedSlotCoverage(bisList)

    for (const entry of bisList.entries) {
      const item = getItemById(entry.itemId)
      expect(item, `${entry.itemId} should exist in the item catalogue`).toBeTruthy()
      expect(item && isItemCompatibleWithGearSlot(item, entry.slot), `${entry.itemId} should fit ${entry.slot}`).toBe(true)
      if (entry.wowItemId) expect(item?.wowItemId).toBe(entry.wowItemId)
    }
  }
})

test('Warlock specs hide the Relic slot, use a real Ranged wand, and each get their own BiS list', async ({ page }) => {
  await openApp(page)

  await (await characterField(page, 'Class')).selectOption('Warlock')
  await (await characterField(page, 'Specialization')).selectOption('Affliction')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Affliction Warlock Phase 2 Ranked List')
  await withSlotOpen(page, 'Main Hand', async () => {
    await expect(page.getByLabel('Main Hand', { exact: true }).locator('option', { hasText: 'Fang of the Leviathan' })).toHaveCount(1)
  })
  // A Warlock's default main hand is a staff, which occupies both hands — so the off hand offers
  // nothing until a one-hander is equipped. Equip one first, then check the off-hand options; that
  // is the capability the assertion is actually about.
  await selectSlotItem(page, 'Main Hand', 'fang-of-the-leviathan')
  await withSlotOpen(page, 'Off Hand', async () => {
    await expect(page.getByLabel('Off Hand', { exact: true }).locator('option', { hasText: 'Fathomstone' })).toHaveCount(1)
  })
  await withSlotOpen(page, 'Ranged', async () => {
    await expect(page.getByLabel('Ranged', { exact: true }).locator('option', { hasText: 'Wand of the Forgotten Star' })).toHaveCount(1)
  })

  await (await characterField(page, 'Specialization')).selectOption('Demonology')
  await expectRankedList(page, 'Demonology Warlock Phase 2 Ranked List')

  await (await characterField(page, 'Specialization')).selectOption('Destruction')

  await expectSlotHidden(page, 'Relic')
  await expectRankedList(page, 'Destruction Warlock Phase 2 Ranked List')
  await expectRankingHeading(page, 'Head')
  // "Voidheart Cover", which this used to assert, does not exist — it was one of the invented names
  // in the old hand-written lists. The real set piece is Voidheart Crown, and the guide's top head
  // pick for Destruction is the engineering helm.
  await expect(page.locator('.ranked-card').first()).toContainText('Destruction Holo-gogs')
})

test('Professions opens on the profession window, and every profession is one press away', async ({ page }) => {
  await openApp(page)

  await expect(page.getByTestId('character-name')).toBeVisible()
  await page.getByRole('button', { name: 'Professions', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Professions', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Character', exact: true })).toHaveCount(0)

  /*
   * **The window is the page** (port step 3, 2026-10-15). The grid of thirteen cards that each opened
   * a page of its own is gone: the icons sit above the window and a press swaps what it shows. With
   * no profession held it opens on Blacksmithing, as the decided design does.
   */
  await expect(page.getByRole('heading', { name: 'Blacksmithing', exact: true })).toBeVisible()
  await expect(page.getByTestId('profession-pick-blacksmithing')).toHaveAttribute('aria-pressed', 'true')

  await page.getByTestId('profession-pick-mining').click()
  await expect(page.getByRole('heading', { name: 'Mining', exact: true })).toBeVisible()
  await expect(page.getByText('Copper Ore').first()).toBeVisible()

  /*
   * **The landing page has promised this since the tab was built.** Its blurb reads "how to take a
   * profession to 375 without wasting materials, and what each one is actually worth at 70": the
   * verdict sits under the window's title, and the perks behind "What you get, in full".
   */
  await expect(page.getByTestId('profession-verdict')).toContainText('Worth at 70')
  await page.getByTestId('profession-payoff').locator('summary').click()
  await expect(page.getByTestId('profession-payoff').locator('li').first()).toBeVisible()

  /*
   * **A range draws a map, and the map covers the whole range rather than one ore.** The join used to
   * be `node.material === spot.material` against a display label, so "Thorium Ore (incl. Rich Thorium
   * Vein at 275+)" matched nothing and drew nothing — see `GatheringNodeRef`.
   */
  await expect(page.getByTestId('gathering-range')).toBeVisible()
  await expect(page.locator('svg.farming-route-map').first()).toBeVisible()

  /*
   * **The map says how good its loop is and how it is ridden** (Step C of the maps plan): spawn
   * points, how many the loop passes, the lap against the zone's width, and, for Azeroth, that the
   * straight line is ridden on the ground.
   */
  const caption = page.locator('.farming-route figcaption').first()
  await expect(caption).toContainText('spawn points')
  await expect(caption).toContainText('the loop passes')
  await expect(caption).toContainText('a lap is')
  await expect(caption.locator('.farming-route-travel')).toContainText('ridden on the ground')

  /*
   * **The tier table is gone and its content is not.** Training requirements are rows in the list,
   * at the skill where the bar stops moving, and ticks on the bar itself.
   */
  await expect(page.getByTestId('training-marker').first()).toBeVisible()
  await expect(page.getByText('Train Journeyman at 50 · level 10')).toBeVisible()

  await page.getByTestId('profession-pick-alchemy').click()
  await expect(page.getByRole('heading', { name: 'Alchemy', exact: true })).toBeVisible()
  await expect(page.getByTestId('profession-row').first()).toBeVisible()
  await expect(page.getByTestId('gathering-range')).toHaveCount(0)
  await expect(page.getByText('Copper Ore')).toHaveCount(0)

  await page.getByRole('button', { name: 'Character Planner', exact: true }).click()
  await expect(page.getByTestId('character-name')).toBeVisible()
})

test('stat weights rank stats correctly and separate unmodeled stats from capped ones', async ({ page }) => {
  await openApp(page)

  // Default character is a Fury Warrior (melee physical DPS).
  await openSimulationTab(page)
  const weights = page.getByTestId('stat-weights')
  await expect(weights).toBeVisible()

  // Strength grants exactly 2 attack power per point in calculateStats, so its weight relative to
  // attack power must come out at exactly 2.00. This is the load-bearing assertion: it proves the
  // probe is applied *before* the primary-stat derivations rather than after them, which is the
  // whole reason `bonusStats` exists.
  await expect(page.getByTestId('stat-weight-strength')).toContainText('2.00')
  await expect(page.getByTestId('stat-weight-attackPower')).toContainText('1.00')

  // Melee never reads ranged attack power, so it should not be probed at all for a Warrior.
  await expect(page.getByTestId('stat-weight-rangedAttackPower')).toHaveCount(0)

  /*
   * Armor penetration genuinely is not read by the engine, so it must be called out as unmodeled
   * rather than silently listed as worth zero.
   *
   * **Haste used to be on that list and no longer belongs there.** White damage has scaled by
   * `(1 + haste)` since melee haste was modelled; `CONSUMED_STATS` was simply never updated, so the
   * panel went on telling players the engine did not read a stat it did read. This assertion used to
   * pin the stale claim — worth flagging, because it is the reverse of the two tests in this file
   * that codify real bugs and must NOT be "fixed".
   *
   * It matters beyond the label: probed, haste comes out above Agility and near Expertise, so the
   * panel was hiding a strong stat. Separately and still true, Phase 2 gear carries almost none to
   * find — what a point is worth and how many points exist are different questions.
   */
  const unmodeled = page.locator('.stat-weights-unmodeled')
  await expect(unmodeled).toContainText('Armor Pen')
  await expect(unmodeled, 'haste is modelled and must not be listed as unmodelled').not.toContainText('Haste Rating')
  await expect(page.getByTestId('stat-weight-hasteRating')).toHaveCount(1)
})

test('stat weights follow the character role and class', async ({ page }) => {
  await openApp(page)

  // Hunters run the ranged attack table, so ranged attack power replaces melee AP as the reference.
  await (await characterField(page, 'Race')).selectOption('Dwarf')
  await (await characterField(page, 'Class')).selectOption('Hunter')
  await openSimulationTab(page)
  await expect(page.getByTestId('stat-weight-rangedAttackPower')).toContainText('1.00')
  await expect(page.getByTestId('stat-weight-strength')).toHaveCount(0)
  await expect(page.getByTestId('stat-weight-agility')).toBeVisible()

  // Casters switch to the spell stat set entirely.
  await openPlannerTab(page)
  await (await characterField(page, 'Race')).selectOption('Gnome')
  await (await characterField(page, 'Class')).selectOption('Mage')
  await openSimulationTab(page)
  await expect(page.getByTestId('stat-weight-spellPower')).toContainText('1.00')
  await expect(page.getByTestId('stat-weight-spellCritRating')).toBeVisible()
  await expect(page.getByTestId('stat-weight-attackPower')).toHaveCount(0)

  // Healers normalize against healing power and surface MP5 as not-yet-modeled. Gnomes can't be
  // Priests in TBC, so the race has to move first — the Class dropdown genuinely won't offer it.
  await openPlannerTab(page)
  await (await characterField(page, 'Race')).selectOption('Human')
  await (await characterField(page, 'Class')).selectOption('Priest')
  await (await characterField(page, 'Specialization')).selectOption('Holy')
  await openSimulationTab(page)
  await expect(page.getByTestId('stat-weight-healingPower')).toContainText('1.00')
  await expect(page.locator('.stat-weights-unmodeled')).toContainText('MP5')

  // Tanks normalize against stamina and get the avoidance stat set.
  await openPlannerTab(page)
  await (await characterField(page, 'Class')).selectOption('Warrior')
  await (await characterField(page, 'Specialization')).selectOption('Protection')
  await openSimulationTab(page)
  await expect(page.getByTestId('stat-weight-stamina')).toContainText('1.00')
  await expect(page.getByTestId('stat-weight-defenseRating')).toBeVisible()
})

test('the encounter is disclosed by the result, not by a panel of its own', async ({ page }) => {
  /*
   * The Encounter panel is gone (2026-08-21, by request). It had already lost its controls — a target
   * level select, an armor field and three presets — and what was left was a card restating a fixed
   * value above the button you came to press.
   *
   * Removing it must not remove the reader's ability to know what the number means, which is the
   * whole reason the panel survived its own controls. So the assertion moves to where the figure now
   * lives: **the estimate names its own target**, and nothing on the tab offers to change it.
   */
  await openApp(page)
  await openSimulationTab(page)

  await expect(page.getByRole('region', { name: 'Encounter', exact: true }), 'the panel is gone').toHaveCount(0)
  await expect(page.getByTestId('encounter-armor-mitigation')).toHaveCount(0)

  await expect(page.getByText(/vs\. a level 73 target/i), 'the estimate still says what it ran against').toBeVisible()
})

test('armor and target level still reach the simulation, now that nothing sets them by hand', () => {
  /*
   * The coverage the removed encounter test used to provide, kept against the domain instead of the
   * controls. Armor and level are load-bearing inputs — armor decides how much damage survives, the
   * level gap drives the whole attack table — so a wiring break would be invisible from the UI now
   * that nothing adjusts them.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)
  const run = (target: typeof defaultSimulationTarget) =>
    calculateSimulation(character, gear, stats, 'Physical DPS', [], target).scoreExact

  const standard = run(defaultSimulationTarget)
  const lightlyArmored = run({ ...defaultSimulationTarget, armor: 3500 })
  const evenLevel = run({ ...defaultSimulationTarget, level: 70 })

  expect(lightlyArmored, 'less armor must let more damage through').toBeGreaterThan(standard)
  expect(evenLevel, 'an even-level target cannot glance or dodge as much').toBeGreaterThan(standard)

  // And the fixed target really is the level 73 boss the panel names.
  expect(defaultSimulationTarget.level).toBe(73)
  expect(defaultSimulationTarget.armor).toBe(7700)
})

test('upgrade finder ranks real swaps, spans slots, and equipping delivers the promised gain', async ({ page }) => {
  await openApp(page)
  await openSimulationTab(page)
  const list = page.getByTestId('upgrade-list')
  await expect(list).toBeVisible()

  const rows = list.locator('.upgrade-row')
  await expect(rows.first()).toBeVisible()

  // A single weak slot must not monopolise the list — the per-slot cap should surface several slots.
  const slotLabels = await list.locator('.upgrade-slot').allInnerTexts()
  expect(new Set(slotLabels).size).toBeGreaterThan(1)

  // Deltas are strictly positive (only genuine upgrades are listed) and sorted descending.
  const deltas = (await list.locator('.upgrade-delta strong').allInnerTexts()).map((text) => Number(text.replace('+', '')))
  expect(deltas[0]).toBeGreaterThan(0)
  expect([...deltas]).toEqual([...deltas].sort((a, b) => b - a))

  // Socketed candidates are scored gemmed, and the row has to say which gems it assumed — otherwise
  // the delta silently depends on a decision the player never sees.
  const gemNotes = list.locator('.upgrade-socket-note')
  if ((await gemNotes.count()) > 0) {
    await expect(gemNotes.first()).toContainText(/Assumes .+/)
  }

  // A ranking built on estimated stats has to say so rather than presenting every delta as equally
  // solid. This used to require at least one flagged row here, which stopped being true for the
  // right reason: excluding the unobtainable items moved Fury Warrior's starting weapons from
  // Kael'thas's ilvl 175 props to real sourced Phase 2 epics, so its upgrades now compare sourced
  // against sourced and correctly have nothing to warn about. Fury is the only one of the 27 specs
  // in that position — `dataQuality` reachability is pinned separately below, so the disclosure
  // cannot quietly die while this test still passes.
  for (const text of await list.locator('.upgrade-data-note').allInnerTexts()) {
    expect(text).toMatch(/likely overstated|approximate/)
  }

  // The headline claim has to hold: equipping the top pick should move the simulation by
  // approximately the advertised amount. Because equipping applies the same gems the score assumed,
  // this also catches a candidate being scored gemmed but equipped bare. The estimate is always
  // current, so it is read again once it has moved.
  const score = async () => Number((await page.getByTestId('simulation-score').innerText()).replace(/,/g, ''))
  const before = await score()

  const topDelta = deltas[0]
  await rows.first().getByRole('button', { name: /equip/i }).click()
  await expect.poll(score).not.toBe(before)
  const after = await score()

  expect(after - before).toBeGreaterThan(0)
  expect(Math.abs(after - before - topDelta)).toBeLessThan(0.5)
})

test('every upgrade the finder lists is worth what it promises once equipped, two-handers included', () => {
  /*
   * **The test above only equips the top pick on a fresh character, whose top pick is a one-hander.**
   * A Fury warrior dual-wields, and the finder used to score a two-hander in the main hand with the
   * off-hand weapon still in place — a pairing the game does not allow and equipping undoes
   * (`applyWeaponSlotRules` empties the off hand). On rank-1 gear it listed Twinblade of the Phoenix
   * as +145.8 DPS; equipping it cost 177. Found on 2026-10-11 by the Simulation prototype's
   * workbench, which equips each swap and re-runs. So every listed candidate is equipped here the
   * way the app equips it, and the gain it delivers has to be the gain it promised.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const role = getRoleForSpec('Warrior', 'Fury')
  let gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  for (const entry of getBisListForSpec('Warrior', 'Fury')?.entries ?? []) {
    const item = getItemById(entry.itemId)
    if (entry.rank !== 1 || !item) continue
    gear = { ...gear, [entry.slot]: { item, gemIds: entry.recommendedGemIds ?? [], ...(entry.recommendedEnchantId ? { enchantId: entry.recommendedEnchantId } : {}) } }
  }
  expect(gear['Off Hand'].item.handType, 'the rank-1 set dual-wields, which is the case that matters').toBe('One Hand')
  expect(
    getItemsForSlotAndCharacter('Main Hand', 'Warrior', 'Fury').some((item) => item.handType === 'Two Hand'),
    'two-handers are among the main-hand options the finder considers',
  ).toBe(true)

  const buffIds = sampleBuffs.map((buff) => buff.id)
  const scoreFor = (candidateGear: typeof gear) =>
    calculateSimulation(character, candidateGear, calculateStats(character, candidateGear, buffIds, [], undefined, deriveStatTalents({})), role, [], undefined, {}, buffIds).scoreExact
  const baseline = scoreFor(gear)
  const report = findUpgrades(character, gear, role, buffIds)
  expect(report.candidates.length, 'the rank-1 set still has something to chase').toBeGreaterThan(0)

  for (const candidate of report.candidates) {
    const equipped = applyWeaponSlotRules({ ...gear, [candidate.slot]: { item: candidate.item, gemIds: [...candidate.gemIds], ...(candidate.enchantId ? { enchantId: candidate.enchantId } : {}) } })
    const delivered = scoreFor(equipped) - baseline
    expect(Math.abs(delivered - candidate.scoreDelta), `${candidate.item.name} in ${candidate.slot}: promised ${candidate.scoreDelta.toFixed(1)}, delivers ${delivered.toFixed(1)}`).toBeLessThan(0.01)
    expect(delivered, `${candidate.item.name} is listed, so equipping it has to help`).toBeGreaterThan(0)
  }
})

test('a reload starts clean, and a named build is what brings one back', async ({ page }) => {
  /*
   * This used to assert the opposite: that the working build autosaved and came back on reload. That
   * was removed on 2026-08-21 — a load now runs character creation and opens on an empty paperdoll
   * with no talents spent, because opening as whoever you were last time made the character feel
   * assumed rather than chosen.
   *
   * The test is rewritten rather than deleted, because the new promise is the one worth pinning: an
   * unsaved build is **gone** after a refresh, and a named slot is the thing that survives. If that
   * ever silently reverts, someone should have to see this fail.
   */
  await openApp(page)
  await expect(await characterField(page, 'Class')).toHaveValue('Warrior')

  await (await characterField(page, 'Class')).selectOption('Mage')
  await (await characterField(page, 'Specialization')).selectOption('Fire')
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')

  await openPlannerView(page, 'Build')
  await page.getByTestId('build-slot-name').fill('Fire alt')
  await page.getByTestId('build-slot-save').click()
  await expect(page.getByTestId('build-slot-list')).toContainText('Fire alt')

  // The reload drops everything: the section choice, the sub-tab, and the character itself.
  await page.reload()
  await page.getByTestId('section-planner').click()
  await completeCharacterCreation(page)
  await expect((await characterField(page, 'Class')), 'a reload does not reopen as the Mage').toHaveValue('Warrior')

  // The named slot is what brings it back, and it is deliberate rather than automatic.
  await openPlannerView(page, 'Build')
  await page.getByTestId('build-slot-load-Fire alt').click()
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')
  await expect(await characterField(page, 'Specialization')).toHaveValue('Fire')
})
test('a build can be exported and imported back', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Build')

  // Capture the default Warrior build, then change the character away from it.
  const exported = await page.getByTestId('build-export-output').inputValue()
  expect(JSON.parse(exported).version).toBe(1)
  expect(JSON.parse(exported).character.className).toBe('Warrior')

  await (await characterField(page, 'Class')).selectOption('Mage')
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')

  // Pasting the captured build back must restore the original character.
  await page.getByTestId('build-import-input').fill(exported)
  await page.getByTestId('build-import-button').click()
  await page.getByTestId('build-import-load').click()

  await expect(await characterField(page, 'Class')).toHaveValue('Warrior')
  await expect(page.getByTestId('build-status')).toContainText(/Build loaded/i)
})

test('an invalid build is rejected without changing the current character', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Build')

  await (await characterField(page, 'Class')).selectOption('Mage')
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')

  await page.getByTestId('build-import-input').fill('this is not a build')
  await page.getByTestId('build-import-button').click()

  await expect(page.getByTestId('build-status')).toContainText(/Nothing was changed/i)
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')

  // A structurally valid build from an unknown format version is refused too, rather than
  // half-applied.
  await page.getByTestId('build-import-input').fill(JSON.stringify({ version: 999, character: {} }))
  await page.getByTestId('build-import-button').click()
  await expect(page.getByTestId('build-status')).toContainText(/Unsupported build version/i)
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')
})

test('a build referencing a missing item still loads, reporting the dropped slot', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Build')

  const exported = JSON.parse(await page.getByTestId('build-export-output').inputValue())
  exported.gear.Head = { itemId: 'an-item-that-was-removed-from-the-catalog', gemIds: [] }

  await page.getByTestId('build-import-input').fill(JSON.stringify(exported))
  await page.getByTestId('build-import-button').click()
  await page.getByTestId('build-import-load').click()

  const status = page.getByTestId('build-status')
  await expect(status).toContainText(/Build loaded/i)
  await expect(status).toContainText(/no longer in the catalog/i)
  // The rest of the build must survive rather than the whole import failing.
  await expect(await characterField(page, 'Class')).toHaveValue('Warrior')
})

test('melee specials are layered onto white damage, and unmodelled ones say so', async () => {
  // Asserted against the engine rather than the simulator panel, which is currently hidden. The
  // finding is about how specials are layered, and that does not depend on anything being rendered.

  // Fury Warrior: Bloodthirst is cooldown-bound, so its rate is defensible and it is modelled.
  const fury = simulateSpec('Warrior', 'Fury', 'Human', 'Alliance')
  const bloodthirstDps = breakdownValue(fury.result, /Bloodthirst DPS/i)
  expect(bloodthirstDps, 'Bloodthirst must appear in the breakdown').toBeGreaterThan(0)
  expect(fury.result.summary).toMatch(/used on its 6s cooldown/i)

  // Fury presses more than one computable button. Whirlwind has its own 10s cooldown and must be
  // layered on alongside Bloodthirst — modelling only the signature ability understates the spec,
  // which is the gap the rotation work exists to close.
  const whirlwindDps = breakdownValue(fury.result, /Whirlwind DPS/i)
  expect(whirlwindDps, 'Whirlwind must be layered on alongside Bloodthirst').toBeGreaterThan(0)
  expect(fury.result.summary).toMatch(/used on its 10s cooldown/i)

  // Both are real contributions on top of white damage, and neither may swallow the whole estimate.
  expect(fury.result.scoreExact).toBeGreaterThan((bloodthirstDps ?? 0) + (whirlwindDps ?? 0))

  // Combat Rogue: no cooldown, but a fixed energy cost against a fixed regen rate is computable.
  const combat = simulateSpec('Rogue', 'Combat', 'Human', 'Alliance')
  expect(breakdownValue(combat.result, /Sinister Strike DPS/i)).toBeGreaterThan(0)
  expect(combat.result.summary).toMatch(/energy against 10\/sec regen/i)

  /*
   * Hunter: this assertion used to read the other way round, and it was right to. Steady Shot is
   * mana-costed with no cooldown, so its rate was described as depending on "auto-shot weaving that
   * isn't modelled" and it was named as excluded rather than silently omitted.
   *
   * ROTATION-SCOPE stage 1 modelled the weave, so the exclusion note is now the false claim and the
   * shot is layered on like any other special. **The test failing is the test doing its job** — the
   * scope doc said in advance that closing this gap should break the assertions describing it.
   */
  const hunter = simulateSpec('Hunter', 'Beast Mastery', 'Dwarf', 'Alliance')
  expect(breakdownValue(hunter.result, /Steady Shot DPS/i)).toBeGreaterThan(0)
  expect(hunter.result.summary).not.toMatch(/Steady Shot is not included/i)
  expect(hunter.result.summary, 'and it says which ceiling set the rate').toMatch(/woven one per auto shot/i)
})

test('Raids opens on the boss journal, one boss at a time, with every raid a press away', async ({ page }) => {
  /*
   * The raids panel is one of three things this repo has historically shipped that nothing rendered,
   * so this covers that it still renders, and that it renders the decided design (2026-10-11, ported
   * 2026-10-13): the boss journal. It replaced a picker screen, a rail of raids and a card per boss
   * whose loot sat behind a click; the five raids are now one row of buttons in the tab's header,
   * and the page shows one boss with its loot laid out.
   */
  await openApp(page)
  await page.getByRole('button', { name: 'Raids', exact: true }).click()

  const journal = page.getByTestId('journal-page')
  await expect(journal).toBeVisible()
  await expect(page.locator('aside.rail'), 'no rail any more').toHaveCount(0)

  await page.getByTestId('journal-page-lady-vashj').click()
  await expect(page.locator('#journal-title')).toHaveText('Lady Vashj')

  // A loot table of names alone says what drops but not whether you want it: each drop has its
  // icon in a quality frame and its stat line.
  const firstDrop = journal.locator('.journal-item').first()
  await expect(firstDrop).toBeVisible()
  await expect(firstDrop.locator('.loot-icon')).toBeVisible()
  await expect(journal.locator('.journal-item-stats').first()).toBeVisible()

  // The fight is a tab of its own, beside the loot.
  await page.getByRole('tab', { name: 'The fight' }).click()
  await expect(page.locator('#journal-body')).not.toBeEmpty()
  await page.getByRole('tab', { name: 'Loot' }).click()

  // Another raid is one press, and switching never leaves the page.
  await page.getByTestId('raid-pick-tempest-keep').click()
  await expect(page.locator('#journal-title')).toHaveText(/Al'ar|Void Reaver|Kael/)

  // Attunement chains are access information, on the raid's About page.
  await page.getByTestId('journal-page-about').click()
  const chain = page.getByTestId('attunement-chain')
  await expect(chain).toBeVisible()
  await expect(chain.locator('.journal-steps li').first()).toBeVisible()
})

test('the raid every character attunes for first has its chain, and the ones with none say so', async ({
  page,
}) => {
  /*
   * Karazhan's chain was the conspicuous hole in this data. The attunement view has existed since the
   * raids rework, but only Serpentshrine and Tempest Keep had anything to show — so the first
   * attunement every TBC character actually grinds was the one the app could not describe, while
   * Serpentshrine's own prerequisites already assumed you had done it.
   *
   * Gruul's Lair and Magtheridon's Lair have no chain because they have none in the game. That is a
   * fact about TBC rather than missing data, and the journal says "no attunement" rather than showing
   * an empty chain.
   */
  await openApp(page, 'raids')
  await page.getByTestId('raid-pick-karazhan').click()
  await page.getByTestId('journal-page-about').click()

  const chain = page.getByTestId('attunement-chain')
  await expect(chain).toBeVisible()
  await expect(chain).toContainText("The Master's Key")

  // Eight steps, and the ones that decide whether a group can start at all.
  await expect(chain.locator('.journal-steps li')).toHaveCount(8)
  await expect(chain).toContainText('Arcane Disturbances')
  await expect(chain).toContainText('Return to Khadgar')

  /*
   * The prerequisites are the point of listing them separately: the eight quests are not what makes
   * this long, the three keys you must already hold are.
   */
  await expect(chain.locator('.journal-before')).toContainText('Arcatraz')

  // A raid with no attunement says so, and shows no chain at all rather than an empty one.
  await page.getByTestId('raid-pick-gruuls-lair').click()
  await expect(page.getByTestId('journal-page-about')).toContainText('Getting in · no attunement')
  await page.getByTestId('journal-page-about').click()
  await expect(page.getByTestId('raid-about')).toBeVisible()
  await expect(page.getByTestId('attunement-chain')).toHaveCount(0)
})

test('every attunement step says where it happens and cites what it was read from', () => {
  /*
   * The chain is only worth having if a reader can check it. Every step therefore carries a location
   * and a requirement, and Karazhan's carry the Wowhead quest id each was read from — this repo's
   * recurring failure is confident recall presented as sourced, and a quest id is the cheapest
   * possible defence against it.
   */
  expect(sampleAttunements.map((chain) => chain.raidId).sort()).toEqual([
    'karazhan',
    'serpentshrine-cavern',
    'tempest-keep',
  ])

  for (const chain of sampleAttunements) {
    expect(chain.prerequisites.length, `${chain.name} must say what is needed before step 1`).toBeGreaterThan(0)
    expect(chain.reward, `${chain.name} must say what completing it grants`).toBeTruthy()

    // Steps are numbered from 1 with no gaps, because the UI renders them in this order and a
    // duplicate `order` is a React key collision as well as a wrong walkthrough.
    expect(chain.steps.map((step) => step.order)).toEqual(chain.steps.map((_, index) => index + 1))

    for (const step of chain.steps) {
      expect(step.location, `${chain.name} step ${step.order} must say where`).toBeTruthy()
      expect(step.requirement, `${chain.name} step ${step.order} must say what to do`).toBeTruthy()
    }
  }

  const karazhan = getAttunementChainForRaid('karazhan')!
  expect(karazhan.steps).toHaveLength(8)

  // Every Karazhan step names the quest it is, and cites the id that wording came from.
  for (const step of karazhan.steps) {
    expect(step.questName, `Karazhan step ${step.order} is a quest and should name it`).toBeTruthy()
    expect(step.notes ?? '', `Karazhan step ${step.order} must cite its Wowhead quest id`).toMatch(/\b9(8[0-9]{2})\b/)
  }

  /*
   * And it stays flagged: no Blizzard text read says whether Karazhan still needs its key today. The other
   * two are settled, by Blizzard's own words, so a flag and an unsettled `today` always go together.
   */
  expect(karazhan.needsVerification, 'sourced is not the same as verified').toBe(true)
  expect(karazhan.notes ?? '').toMatch(/Wowhead/)
  for (const chain of sampleAttunements) {
    expect(chain.today.needed, chain.name).toBe(chain.needsVerification ? 'unclear' : 'no')
    expect(chain.checkedAt, chain.name).toMatch(/^2026-\d\d-\d\d$/)
    expect(chain.sources.length, chain.name).toBeGreaterThan(1)
    for (const { url } of chain.sources) expect(url).toMatch(/^https:\/\/[^/]*(blizzard\.com|warcraft\.wiki\.gg|warcrafttavern\.com)\//)
    if (chain.today.needed === 'no') expect(chain.sources[0].url, chain.name).toContain('forums.blizzard.com')
  }

  /*
   * Three things re-reading the sources on 2026-12-24 corrected. The title is "Champion of the Naaru" and
   * takes both chains; the Arcatraz key's shards are in The Mechanar and The Botanica, and its chain never
   * enters The Shattered Halls or The Steamvault; and the Mercy timer starts at the gauntlet, not the door.
   */
  const [ssc, tk] = ['serpentshrine-cavern', 'tempest-keep'].map((raidId) => getAttunementChainForRaid(raidId)!)
  for (const chain of [ssc, tk]) expect(chain.reward).toContain('Champion of the Naaru')
  expect(JSON.stringify([tk.steps, tk.reward])).not.toContain("Hand of A'dal")
  const arcatraz = tk.prerequisites.find((each) => each.includes('Key to the Arcatraz'))!
  expect(arcatraz).toMatch(/Mechanar and The Botanica/)
  expect(arcatraz).not.toMatch(/Shattered Halls|Steamvault/)
  expect(tk.steps[1].requirement).toMatch(/after Grand Warlock Nethekurse/)
})

test('Al’ar’s agility drops are tagged for the specs that rank them, and Tempest Keep’s heroic keys need Revered', () => {
  /*
   * Until 2026-10-11 Gloves of the Searing Grip were tagged Caster DPS and Netherbane Tank. Neither
   * carries a caster or tank stat: the gloves are leather with Agility, Attack Power and Expertise, and
   * Netherbane is an Agility axe. Wowhead's Phase 2 lists agree, so the tags are checked against them:
   * every list that ranks either item belongs to a role its tag names. The gloves are ranked by Feral,
   * Retribution, Arms, Enhancement and Fury, and by Protection Warriors for threat; Netherbane by the
   * three Hunter specs and by Fury as an off hand, and by no tank. (Checked by the tbc-researcher.)
   */
  const alar = getBossesForRaid('tempest-keep').find((boss) => boss.id === 'alar')!
  const specs = rawRankings.specs as Record<string, { className: string; spec: string; slots: Record<string, { wowItemId: number }[]> }>
  for (const [itemId, roles] of [
    ['gloves-of-the-searing-grip', ['Physical DPS', 'Tank']],
    ['netherbane', ['Physical DPS']],
  ] as const) {
    const entry = alar.loot.find((drop) => drop.itemId === itemId)!
    expect(entry.roles, itemId).toEqual(roles)
    const rankedBy = Object.values(specs).filter((list) =>
      Object.values(list.slots).some((places) => places.some((place) => place.wowItemId === entry.wowItemId)),
    )
    expect(rankedBy.length, `${itemId} is on Wowhead lists`).toBeGreaterThan(0)
    for (const list of rankedBy) {
      const role = getRoleForSpec(list.className as TbcClass, list.spec as TbcSpec)
      expect(roles as readonly string[], `${list.spec} ${list.className} ranks ${itemId}`).toContain(role)
    }
  }

  /*
   * The heroic keys the Trial of the Naaru runs through needed Revered with each faction for all of
   * Phase 2; this said Honored until 2026-10-11. And every chain now says it is account-wide on
   * Anniversary realms, which is the first thing an alt asks.
   */
  const tempestKeep = getAttunementChainForRaid('tempest-keep')!
  expect(tempestKeep.prerequisites.join(' ')).toMatch(/Revered/)
  expect(tempestKeep.prerequisites.join(' ')).not.toMatch(/Honored or better/)
  for (const chain of sampleAttunements) expect(chain.reward, chain.name).toMatch(/every character on your account/)
})

test('the Warrior talent trees are complete and their spending rules hold', async () => {
  // Ingested from Wowhead's TBC talent calculator, joining the grid payload (row, column, ranks,
  // prerequisites) to the spell payload that carries each rank's name and description.
  const data = getTalentData('Warrior')
  expect(data, 'Warrior talents must be ingested').toBeTruthy()
  expect(data!.trees.map((tree) => tree.spec)).toEqual(['Arms', 'Fury', 'Protection'])

  for (const tree of data!.trees) {
    // Nine rows, 0-indexed. The deepest is the 41-point tier, and it is the talent a build is
    // usually named after — the panel rendered eight rows at first and dropped it from all three.
    const deepest = tree.talents.filter((talent) => talent.row === 8)
    expect(deepest.length, `${tree.spec} must have a 41-point talent`).toBe(1)

    for (const talent of tree.talents) {
      expect(talent.name, `${tree.spec} talent ${talent.id} needs a name`).toBeTruthy()
      expect(talent.rankDescriptions.length, `${talent.name} needs one description per rank`).toBe(talent.maxRank)
      expect(talent.spellIds.length).toBe(talent.maxRank)
      expect(talent.column).toBeGreaterThanOrEqual(0)
      expect(talent.column).toBeLessThanOrEqual(3)
    }
  }

  const arms = data!.trees[0]
  const fury = data!.trees[1]
  expect(fury.talents.find((talent) => talent.row === 8)!.name).toBe('Rampage')

  // A row is gated on points already in that tree, and the gate is stated rather than just disabling.
  const deepArms = arms.talents.find((talent) => talent.row === 8)!
  expect(whyBlocked(data!.trees, arms, deepArms, {})).toMatch(/Needs 40 points in Arms/)

  // Filling row 0 opens row 1 but nothing deeper.
  const firstRow = arms.talents.find((talent) => talent.row === 0)!
  const secondRow = arms.talents.find((talent) => talent.row === 1)!
  const fiveInRowOne = { [firstRow.id]: firstRow.maxRank, [arms.talents.filter((t) => t.row === 0)[1]?.id ?? -1]: 5 - firstRow.maxRank }
  expect(whyBlocked(data!.trees, arms, secondRow, fiveInRowOne)).toBeUndefined()

  // The 41-point budget is global, not per tree. Spending it all in Arms must close Fury.
  const allSpent: Record<number, number> = {}
  let left = TALENT_POINTS_AT_70
  for (const talent of [...arms.talents].sort((a, b) => a.row - b.row)) {
    if (left <= 0) break
    const take = Math.min(talent.maxRank, left)
    allSpent[talent.id] = take
    left -= take
  }
  expect(pointsSpent(data!.trees, allSpent)).toBe(TALENT_POINTS_AT_70)
  expect(whyBlocked(data!.trees, fury, fury.talents[0], allSpent)).toBe('No points left.')

  // Removal is refused where the game would refuse it. `allSpent` is a legitimately reachable state
  // — it was filled from row 0 downward — which matters, because a hand-built state that already
  // violates the row rules makes every removal illegal and proves nothing.
  const deepestFilled = [...arms.talents].filter((talent) => (allSpent[talent.id] ?? 0) > 0).sort((a, b) => b.row - a.row)[0]
  expect(canRemovePoint(arms, deepestFilled, allSpent), 'the deepest spent talent is always removable').toBe(true)

  // A point can't come out from above a deeper talent that needs it. Five points in row 1 and one in
  // row 2: taking a row-1 point back leaves six in the tree, but only four *above* row 2, and the deep
  // point can't count towards its own gate. Until 2026-10-09 this asserted the opposite ("five points
  // remain"), which counted the row-2 point itself; the game's calculators refuse it.
  const rowZero = arms.talents.filter((talent) => talent.row === 0)
  const tight: Record<number, number> = {}
  let toPlace = POINTS_PER_ROW
  for (const talent of rowZero) {
    const take = Math.min(talent.maxRank, toPlace)
    if (take > 0) tight[talent.id] = take
    toPlace -= take
  }
  tight[secondRow.id] = 1
  expect(pointsInTree(arms, tight)).toBe(POINTS_PER_ROW + 1)
  expect(pointsAboveRow(arms, secondRow.row, tight)).toBe(POINTS_PER_ROW)
  expect(canRemovePoint(arms, rowZero[0], tight), 'only four would be left above row 2').toBe(false)
  expect(canRemovePoint(arms, secondRow, tight), 'the row-2 point itself can always come out').toBe(true)

  // And a prerequisite cannot be emptied while the talent it gates is still spent into.
  const gated = arms.talents.find((talent) => talent.requires.length > 0)
  if (gated) {
    const prerequisite = arms.talents.find((talent) => talent.id === gated.requires[0].id)!
    const holding = { ...allSpent, [prerequisite.id]: prerequisite.maxRank, [gated.id]: 1 }
    expect(canRemovePoint(arms, prerequisite, holding), `${prerequisite.name} still holds up ${gated.name}`).toBe(false)
  }
})

test('a point cannot come out from above a 41-point talent', () => {
  // The case the old rule let through: 40 points in Fury's first eight rows and Rampage in the ninth.
  // Counting the whole tree after the removal (40) says Rampage still has its 40; counting the rows
  // above it (39) says it doesn't, and the game refuses the removal.
  const data = getTalentData('Warrior')!
  const fury = data.trees.find((tree) => tree.spec === 'Fury')!
  const named = (name: string) => fury.talents.find((talent) => talent.name === name)!
  const ranks: [string, number][] = [
    ['Cruelty', 5], ['Unbridled Wrath', 5], ['Commanding Presence', 5], ['Enrage', 5], ['Dual Wield Specialization', 5],
    ['Sweeping Strikes', 1], ['Weapon Mastery', 2], ['Improved Slam', 2], ['Flurry', 5], ['Improved Berserker Rage', 2],
    ['Precision', 3], ['Bloodthirst', 1], ['Improved Whirlwind', 2], ['Improved Berserker Stance', 5], ['Rampage', 1],
  ]
  const points = Object.fromEntries(ranks.map(([name, rank]) => [named(name).id, rank]))
  const rampage = named('Rampage')
  expect(ruleBreaks(data.trees, points), 'a legal 49-point Fury tree').toEqual([])
  expect(pointsAboveRow(fury, rampage.row, points)).toBeGreaterThanOrEqual(40)

  // Take points out of the top rows until exactly 40 sit above Rampage, then try one more.
  const trimmed = { ...points }
  for (const name of ['Dual Wield Specialization', 'Improved Whirlwind', 'Improved Berserker Rage']) {
    while (pointsAboveRow(fury, rampage.row, trimmed) > 40 && trimmed[named(name).id] > 0) trimmed[named(name).id] -= 1
  }
  expect(pointsAboveRow(fury, rampage.row, trimmed)).toBe(40)
  expect(pointsInTree(fury, trimmed), 'the whole tree still reads 41').toBe(41)
  // Improved Berserker Stance sits in row 8, just above Rampage, so nothing else rides on its points.
  expect(canRemovePoint(fury, named('Improved Berserker Stance'), trimmed), 'Rampage would be left with 39 above it').toBe(false)
  expect(canRemovePoint(fury, rampage, trimmed), 'Rampage itself can come out').toBe(true)
})

test('the stored wowsims presets are simulator presets, and record what they leave out', () => {
  // wowsims lists only the talents its simulator reads, so every stored preset leaves out the filler
  // points that open its deeper rows. They are kept as upstream wrote them (the simulator reads the
  // same talents either way) and each records its gaps, which must match the rules exactly.
  for (const build of talentBuilds.builds) {
    const data = getTalentData(build.className)!
    const points = Object.fromEntries(Object.entries(build.points).map(([id, rank]) => [Number(id), rank]))
    const breaks = ruleBreaks(data.trees, points)
    expect(build.legal, `${build.className} ${build.spec} is marked as a simulator preset`).toBe(breaks.length === 0)
    expect(build.gaps.length, `${build.className} ${build.spec} lists a gap per tree or prerequisite`).toBeGreaterThan(breaks.length ? 0 : -1)
    for (const brk of breaks) {
      const named = build.gaps.some((gap: string) => gap.includes(brk.talent))
      expect(named, `${build.className} ${build.spec}: the gaps name ${brk.talent}`).toBe(true)
    }
    // Removing a point from a preset must never be blocked by a rule the preset already breaks.
    for (const tree of data.trees) {
      const deepest = [...tree.talents].filter((talent) => (points[talent.id] ?? 0) > 0).sort((a, b) => b.row - a.row)[0]
      if (deepest) expect(canRemovePoint(tree, deepest, points), `${build.spec}: ${deepest.name} can come out`).toBe(true)
    }
  }
  const fury = talentBuilds.builds.find((build) => build.spec === 'Fury')!
  expect(fury.gaps.some((gap: string) => /Flurry needs Enrage at 5\/5/.test(gap)), 'Fury records Flurry without Enrage').toBe(true)
})

test('a hybrid gem earns the socket bonus it satisfies', async () => {
  // The gem dropdown offers hybrids for a socket — an Orange gem is legal in a red socket and, per
  // TBC's rules, satisfies a red socket bonus. calculateStats disagreed: it kept a private copy of
  // this check that compared `gem.color === socket` outright, so every hybrid was offered, accepted,
  // and then silently denied the bonus. Hybrids are 118 of the 212 gems, so this was the common case.
  const red: SocketColor[] = ['Red']

  const orange = sampleGems.find((gem) => gem.color === 'Orange')
  const yellow = sampleGems.find((gem) => gem.color === 'Yellow')
  const pureRed = sampleGems.find((gem) => gem.color === 'Red')
  expect(orange && yellow && pureRed, 'catalogue must carry all three colours to test this').toBeTruthy()

  expect(socketBonusIsActive(red, [pureRed!.id]), 'a red gem in a red socket').toBe(true)
  expect(socketBonusIsActive(red, [orange!.id]), 'an Orange gem counts as red — this was the bug').toBe(true)
  expect(socketBonusIsActive(red, [yellow!.id]), 'a yellow gem does not satisfy a red socket').toBe(false)
  expect(socketBonusIsActive(red, ['']), 'an empty socket earns nothing').toBe(false)
  expect(socketBonusIsActive([], []), 'an item with no sockets has no bonus to earn').toBe(false)

  // Meta is exclusive in both directions, and is the one case the old exact-match check got right.
  const meta = sampleGems.find((gem) => gem.color === 'Meta')
  expect(socketBonusIsActive(['Meta'], [meta!.id])).toBe(true)
  expect(socketBonusIsActive(['Meta'], [pureRed!.id])).toBe(false)
  expect(socketBonusIsActive(red, [meta!.id])).toBe(false)

  // Every socket must be satisfied, not just the first.
  expect(socketBonusIsActive(['Red', 'Yellow'], [orange!.id, yellow!.id])).toBe(true)
  expect(socketBonusIsActive(['Red', 'Yellow'], [orange!.id, pureRed!.id])).toBe(false)
})

test('the front door names each door by its title, and says its job and a counted fact', async ({ page }) => {
  /*
   * **A door's accessible name is its title alone.** In the 2026-09-21 usability study each card's
   * name was the whole button — tagline, title and sentence run together — so the screen-reader user
   * heard five paragraph-long names before anything else. The rest is the description now, which is
   * also where the job in the visitor's words lives, since the study found the goal chose the first
   * click. Simulation has a door of its own: the study's theorycrafter found nothing that mentioned it.
   */
  await page.goto('/')
  const doors = [
    ['Character Planner', 'Gear my character'],
    ['Simulation', 'Simulate my DPS'],
    ['Raid Composition', 'Plan a raid'],
    ['Spec Tier Lists', 'See where my spec stands'],
    ['Raids', 'Find what drops where'],
    ['Professions', 'Level a profession'],
  ] as const
  for (const [name, goal] of doors) {
    const door = page.getByRole('button', { name, exact: true })
    await expect(door, `one door named exactly "${name}"`).toHaveCount(1)
    await expect(door, `${name} says its job`).toHaveAccessibleDescription(new RegExp(goal))
  }

  // The facts are counted from the data, never written down, so they follow it.
  const raidIds = ['serpentshrine-cavern', 'tempest-keep', 'karazhan', 'gruuls-lair', 'magtheridons-lair']
  const bosses = sampleRaidBosses.filter((boss) => raidIds.includes(boss.raidId))
  const drops = bosses.reduce((sum, boss) => sum + boss.loot.length, 0)
  expect(sampleRaids.filter((raid) => raidIds.includes(raid.id)), 'every raid the door counts exists').toHaveLength(5)
  await expect(page.getByTestId('section-raids')).toContainText(`5 raids · ${bosses.length} bosses · ${drops} drops`)

  // A source link, which the study's developer looked for and found nowhere.
  await expect(page.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', /github\.com\/josephevenson08\/project-defeat/)
})

test('the Simulation door leads through character creation into the simulator', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('section-simulation').click()
  // The estimate is about a character, so, as with the planner, there is one to make first.
  await completeCharacterCreation(page)
  await expect(page.getByRole('heading', { name: 'What to do next' })).toBeVisible()
  // No Run button since port step 4: the estimate is there on arrival.
  await expect(page.getByTestId('simulation-score')).toContainText(/\d/)
})

test('the app opens on a section picker, and the planner names its character', async ({ page }) => {
  // The app used to land inside a tab. It now asks which of the four things you came to do, because
  // gearing a character, reading a tier list, reading a loot table and levelling a profession have
  // nothing to do with each other.
  await page.goto('/')
  await expect(page.getByTestId('section-planner')).toBeVisible()
  await expect(page.getByTestId('section-tierlists')).toBeVisible()
  await expect(page.getByTestId('section-raids')).toBeVisible()
  await expect(page.getByTestId('section-professions')).toBeVisible()
  // The tab bar is a way *between* sections, not the way in, so it is not on this screen.
  await expect(page.locator('.tab-nav')).toHaveCount(0)

  // Entering through Raids must land on Raids, not on whichever tab happens to be first.
  await page.getByTestId('section-raids').click()
  await expect(page.locator('.tab-nav')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Character summary' }), 'no character is in play on Raids, so no stat rail').toHaveCount(0)

  /*
   * Reaching the planner means creating a character first, which is the point of the creator: the
   * tab is about a character, so there is nothing to show until there is one.
   *
   * **And the planner has no rail.** It carried the character and the stats until the 2026-09-26
   * redesign; both are bands across the top of the pane now, which is what took that screen from
   * forty-six controls to thirty-two.
   */
  await page.getByRole('button', { name: 'Character Planner', exact: true }).click()
  await expect(page.getByTestId('character-creator')).toBeVisible()
  for (let step = 0; step < 3; step++) await page.getByTestId('creator-next').click()
  await page.getByTestId('creator-confirm').click()

  await expect(page.locator('.rail'), 'no rail on the planner either').toHaveCount(0)
  await expect(page.getByTestId('character-name')).toHaveText('Human Fury Warrior')
  await expect(page.getByRole('region', { name: 'Stats' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Head slot', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Professions', exact: true }).click()
  await expect(page.locator('.rail')).toHaveCount(0)
})

test('buffs and consumables still reach the stat totals with the panel hidden', async () => {
  // This used to click the Buffs & Consumables panel. The panel is no longer rendered, but the three
  // id lists behind it are still carried in the saved build and still read by calculateStats,
  // calculateSimulation, the stat weights and the upgrade finder. With the panel gone that wiring is
  // exactly what could quietly become a no-op, so the test moves down to it rather than being dropped
  // along with the UI it happened to be driving.
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')

  const base = calculateStats(character, gear, [], [])
  const withShout = calculateStats(character, gear, ['battle-shout'], [])
  expect(withShout.attackPower - base.attackPower, 'Battle Shout is a flat +306 attack power').toBe(306)

  const withFlask = calculateStats(character, gear, ['battle-shout'], ['flask-of-relentless-assault'])
  expect(withFlask.attackPower, 'a flask stacks on top of the buff rather than replacing it').toBeGreaterThan(withShout.attackPower)

  // Clearing the ids must return the original totals exactly — a buff that applies but never clears
  // would look right on the way up and be wrong for the rest of the session.
  expect(calculateStats(character, gear, [], [])).toEqual(base)

  // An unmodelled buff carries no stats at all, so it must change nothing rather than contributing
  // some incidental value. Bloodlust is a raid cooldown this engine cannot express.
  expect(calculateStats(character, gear, ['bloodlust'], [])).toEqual(base)
})

test('every raid buff is sourced to a spell rank and is either applied or explicitly not modelled', async () => {
  // All 33 buffs were rebuilt by hand off Wowhead tooltips, replacing 14 entries that carried
  // `needsVerification` and invented numbers. This is the check that stops the file drifting back:
  // a buff must cite the spell rank its numbers came from, and must either contribute stats or say
  // in words why it cannot. An entry that does neither is the failure mode this repo keeps hitting —
  // it looks like data and applies nothing.
  const problems: string[] = []
  const seen = new Set<string>()

  for (const buff of sampleBuffs) {
    if (seen.has(buff.id)) problems.push(`${buff.id}: duplicate id`)
    seen.add(buff.id)

    if (!buff.spellId) problems.push(`${buff.id}: no spellId, so its numbers cannot be traced to a rank`)
    if (buff.needsVerification) problems.push(`${buff.id}: still flagged needsVerification`)

    // `statMultipliersAfterConversion` counts as applying, and forgetting it here is how a buff that
    // does contribute gets reported as contributing nothing — which is what happened the day
    // Unleashed Rage was modelled.
    const applies = Boolean(
      buff.stats || buff.statMultipliers || buff.statMultipliersAfterConversion || buff.hastePercent || buff.damageMultiplier,
    )
    if (applies && buff.notModelled) problems.push(`${buff.id}: both applies stats and claims to be unmodelled`)
    if (!applies && !buff.notModelled) problems.push(`${buff.id}: contributes nothing and does not say why`)
  }

  expect(problems, problems.join(' | ')).toEqual([])
  expect(modelledBuffs.length + unmodelledBuffs.length).toBe(sampleBuffs.length)
  // 33 until 2026-10-09, when Tranquil Air Totem came out: no Shaman spec runs it in a raid. 33 again
  // on 2026-11-01, with Vampiric Touch.
  expect(sampleBuffs.length, 'TBC Phase 2 has 33 raid buffs here').toBe(33)
})

test('the percentage auras are stored as the rating that actually buys that percentage', async () => {
  // Moonkin Aura, Leader of the Pack and Totem of Wrath are written in the tooltip as flat
  // percentages, but everything downstream reads rating — so they are stored converted. Reversing
  // the conversion has to land back on the tooltip number, or the aura is quietly worth something
  // else. The old values (34 crit rating for a 5% aura) were neither one thing nor the other.
  const backToPercent = (rating: number, perPercent: number) => rating / perPercent

  expect(backToPercent(getBuffById('moonkin-aura')?.stats?.spellCritRating ?? 0, RATING_PER_PERCENT.spellCrit)).toBeCloseTo(5, 10)
  expect(backToPercent(getBuffById('leader-of-the-pack')?.stats?.critRating ?? 0, RATING_PER_PERCENT.meleeCrit)).toBeCloseTo(5, 10)

  const totemOfWrath = getBuffById('totem-of-wrath')
  expect(backToPercent(totemOfWrath?.stats?.spellCritRating ?? 0, RATING_PER_PERCENT.spellCrit)).toBeCloseTo(3, 10)
  expect(backToPercent(totemOfWrath?.stats?.spellHitRating ?? 0, RATING_PER_PERCENT.spellHit)).toBeCloseTo(3, 10)

  // Totem of Wrath grants no spell power in TBC. It used to carry 141, which is the shape of the
  // Wrath of the Lich King version of the totem, not this one.
  expect(totemOfWrath?.stats?.spellPower ?? 0).toBe(0)
})

test('the buff corrections that had real wrong values stay corrected', async () => {
  // Each assertion here is a value that was wrong in the shipped data and was fixed against a named
  // Wowhead spell. They are pinned individually because each was wrong in a different way, and a
  // careless re-ingest could reintroduce any one of them alone.

  // Spell 26991: flat +14 to all attributes and +340 armor. Was modelled as +5% to every primary
  // stat, which is not a TBC effect at any rank of this spell.
  const giftOfTheWild = getBuffById('mark-of-the-wild')
  expect(giftOfTheWild?.statMultipliers, 'Gift of the Wild is flat, not a percentage').toBeUndefined()
  expect(giftOfTheWild?.stats?.strength).toBe(14)
  expect(giftOfTheWild?.stats?.spirit).toBe(14)
  expect(giftOfTheWild?.stats?.armor).toBe(340)

  // Spell 3738: "spell damage and healing increased by up to 101" — spell power. The haste version
  // of this totem is a Wrath of the Lich King change.
  const wrathOfAir = getBuffById('wrath-of-air-totem')
  expect(wrathOfAir?.stats?.spellPower).toBe(101)
  expect(wrathOfAir?.stats?.spellHasteRating ?? 0).toBe(0)

  // Spell 25392: 79 stamina, not 66.
  expect(getBuffById('prayer-of-fortitude')?.stats?.stamina).toBe(79)

  // Spells 27142 and 27143 both read 41 mana every 5 seconds. wowsims models 42; the tooltip wins.
  expect(getBuffById('blessing-of-wisdom')?.stats?.mp5).toBe(41)

  // Both of these read "attack power" unqualified and so apply to ranged as well. The missing ranged
  // half understated every Hunter.
  expect(getBuffById('trueshot-aura')?.stats?.rangedAttackPower).toBe(125)
  expect(getBuffById('blessing-of-might')?.stats?.rangedAttackPower).toBe(220)

  // Battle Shout is the counter-example and is deliberately melee-only: "increasing the melee attack
  // power of all party members". A ranged half here would be an invention.
  expect(getBuffById('battle-shout')?.stats?.attackPower).toBe(306)
  expect(getBuffById('battle-shout')?.stats?.rangedAttackPower ?? 0).toBe(0)
})

test('every unmodelled buff carries text a panel could render', async () => {
  // This asserted that unmodelled buffs reach the screen without a checkbox. The Buffs & Consumables
  // panel is no longer rendered, so that premise is gone — but the data contract it was really
  // protecting is not: an unmodelled buff has to explain itself in words, or restoring the panel
  // would put 15 rows on screen with a name and nothing else.
  // 15 until Unleashed Rage was modelled on 2026-08-23: its own note said an attack-power multiplier
  // would land before attack power was derived, and `statMultipliersAfterConversion` answered that.
  // 12 until Tranquil Air Totem came out on 2026-10-09, and 12 again with Vampiric Touch (2026-11-01).
  expect(unmodelledBuffs.length, '12 of the 33 cannot be expressed as stats').toBe(12)

  for (const buff of unmodelledBuffs) {
    expect(buff.stats, `${buff.id} must contribute no stats`).toBeUndefined()
    expect(buff.statMultipliers, `${buff.id} must contribute no multipliers`).toBeUndefined()
    expect(buff.notModelled!.length, `${buff.id} needs a real explanation, not a placeholder`).toBeGreaterThan(40)
  }

  /*
   * Sanctity Aura is the exemplar now: its explanation has to carry the actual effect rather than
   * just saying it is unsupported.
   *
   * This used to pin Bloodlust, which was the buff a reader would most expect to find here. It is
   * modelled as of 2026-08-23, at 30% haste weighted by the 34.51% uptime a real parse measured, so
   * it is no longer an example of anything unmodelled. Sanctity Aura is refused for a reason that
   * has not moved: it is a **school-scoped** multiplier, and nothing in this simulator records a
   * spell school.
   */
  expect(getBuffById('sanctity-aura')?.notModelled).toContain('10%')
  expect(getBuffById('bloodlust')?.notModelled, 'Bloodlust is modelled now').toBeUndefined()
})

test('the target-debuff corrections that had real wrong values stay corrected', async () => {
  // Same shape as the buff assertions above, same reason: all six debuffs were flagged
  // "approximate pending final Wowhead audit" and five were wrong rather than approximate. Each is
  // pinned individually against the spell rank its number came from.

  // The three armor debuffs were stored as fractions of the target's armor. TBC has no percentage
  // armor debuff — all three are flat, and a fraction silently scaled them with the target.
  const sunder = getTargetDebuffById('sunder-armor')
  const faerieFire = getTargetDebuffById('faerie-fire')
  const recklessness = getTargetDebuffById('curse-of-recklessness')

  // Spell 25225: "reducing it by 520 per Sunder Armor ... up to 5 times" — 2600 at a full stack.
  expect(sunder?.armorReduction).toBe(2600)
  // Spell 26993: "Decrease the armor of the target by 610".
  expect(faerieFire?.armorReduction).toBe(610)
  // Spell 27226: "reducing armor by 800".
  expect(recklessness?.armorReduction).toBe(800)

  // A value below 1 here means someone has put a fraction back into a flat-armor field, which is
  // exactly how the original numbers (0.2, 0.05, 0.08) read.
  for (const debuff of sampleTargetDebuffs) {
    if (debuff.armorReduction === undefined) continue
    expect(debuff.armorReduction, `${debuff.name} must be flat armor points, not a fraction`).toBeGreaterThan(1)
  }

  // Spell 20337: "the critical strike chance of all attacks made against that target". "All
  // attacks" is literal — this was modelled as physical-only, so casters got nothing from it.
  const crusader = getTargetDebuffById('improved-seal-of-the-crusader')
  expect(crusader?.physicalCritTakenBonus).toBe(0.03)
  expect(crusader?.spellCritTakenBonus, 'Improved SotC is not physical-only').toBe(0.03)

  // Spell 28595 is Frost-only, and was being applied to every spell school. Since spells record a
  // school (2026-11-01) it is applied to Frost and nothing else.
  const wintersChill = getTargetDebuffById('winters-chill')
  expect(wintersChill?.spellCritTakenBonus ?? 0, "Winter's Chill is Frost-only and must not apply to every spell").toBe(0)
  expect(wintersChill?.schoolCritTakenBonus).toEqual({ Frost: 0.1 })
  expect(wintersChill?.notModelled).toBeUndefined()

  // Spell 27228: the one value that survived the audit unchanged, on the four schools it names.
  expect(getTargetDebuffById('curse-of-elements')?.schoolDamageTakenMultipliers).toEqual({ Arcane: 0.1, Fire: 0.1, Frost: 0.1, Shadow: 0.1 })

  // Every entry now cites the rank it was read from, and nothing is left unverified.
  for (const debuff of sampleTargetDebuffs) {
    expect(debuff.spellId, `${debuff.name} must cite the spell rank its numbers came from`).toBeGreaterThan(0)
    expect(debuff.needsVerification ?? false, `${debuff.name} is sourced and should not be flagged`).toBe(false)
  }
})

test('a school debuff reaches only its school, and school debuffs multiply', () => {
  /*
   * Curse of the Elements was applied to every spell for want of a school, so an Elemental Shaman's
   * Nature took a curse that excludes Nature. Spells record a school now (2026-11-01): each target
   * debuff reaches the schools it names, and they multiply as wowsims applies them (`*=`, in
   * `applyTargetModifiers`), so Curse of the Elements with Misery is 1.1 × 1.05, not 1.15.
   */
  const caster = (className: TbcClass, spec: TbcSpec, race: CharacterProfile['race']) => {
    const character: CharacterProfile = { faction: 'Alliance', race, className, spec }
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const stats = calculateStats(character, gear)
    return (debuffs: string[]) => calculateSimulation(character, gear, stats, 'Caster DPS', debuffs).scoreExact
  }

  const fire = caster('Mage', 'Fire', 'Human')
  expect(fire(['curse-of-elements']) / fire([])).toBeCloseTo(1.1, 10)
  expect(fire(['curse-of-elements', 'misery']) / fire([]), 'multiplied, not added').toBeCloseTo(1.1 * 1.05, 10)
  expect(fire(['curse-of-elements', 'misery', 'improved-scorch']) / fire([])).toBeCloseTo(1.1 * 1.05 * 1.15, 10)
  expect(fire(['shadow-weaving']), 'Shadow Weaving does not reach Fire').toBe(fire([]))

  // Lightning Bolt is Nature: the curse misses it and Misery does not.
  const elemental = caster('Shaman', 'Elemental', 'Draenei')
  expect(elemental(['curse-of-elements']), 'Curse of the Elements excludes Nature').toBe(elemental([]))
  expect(elemental(['misery']) / elemental([])).toBeCloseTo(1.05, 10)

  // A Shadow Priest's whole rotation is Shadow, so the three Shadow debuffs reach all of it.
  const shadow = caster('Priest', 'Shadow', 'Human')
  expect(shadow(['curse-of-elements', 'misery', 'shadow-weaving']) / shadow([])).toBeCloseTo(1.1 * 1.05 * 1.1, 10)

  // Winter's Chill is Frost crit: a Frost Mage gains, a Fire Mage does not.
  const frost = caster('Mage', 'Frost', 'Human')
  expect(frost(['winters-chill'])).toBeGreaterThan(frost([]))
  expect(fire(['winters-chill'])).toBe(fire([]))

  // Misery reaches the spell schools on the physical path too: a Rogue's Nature poisons.
  const rogue: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Rogue', spec: 'Combat' }
  const rogueGear = normalizeGearForCharacter(defaultGear, 'Rogue', 'Combat')
  const rogueStats = calculateStats(rogue, rogueGear)
  const poisonsOf = (debuffs: string[]) =>
    calculateSimulation(rogue, rogueGear, rogueStats, 'Physical DPS', debuffs)
      .damageSources!.filter((source) => /Poison/.test(source.name))
      .reduce((sum, source) => sum + source.dps, 0)
  if (poisonsOf([]) > 0) expect(poisonsOf(['misery']) / poisonsOf([])).toBeCloseTo(1.05, 10)
  expect(poisonsOf(['curse-of-elements']), 'and the curse misses Nature there too').toBeCloseTo(poisonsOf([]), 10)

  // A listed debuff applies nothing, wherever it is ticked.
  expect(fire(['improved-shadow-bolt', 'judgement-of-wisdom', 'stormstrike'])).toBe(fire([]))
})

test('the physical debuffs: Expose overwrites Sunder, Blood Frenzy reaches every physical source, the mark and Mangle only theirs', () => {
  const physical = (className: TbcClass, spec: TbcSpec, race: TbcRace) => {
    const character: CharacterProfile = { faction: 'Alliance', race, className, spec }
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const stats = calculateStats(character, gear)
    return (debuffs: string[]) => calculateSimulation(character, gear, stats, 'Physical DPS', debuffs)
  }

  // Sunder and Expose Armor share wowsims' SunderExpose tag: with both, the higher one counts, not the sum.
  const fury = physical('Warrior', 'Fury', 'Human')
  const target = defaultSimulationTarget
  const mitigationAt = (armor: number) => Math.round(computeArmorMitigation(target.armor - armor, 70) * 100 * 10) / 10
  expect(breakdownValue(fury(['sunder-armor', 'expose-armor']), /Armor mitigation/)).toBe(mitigationAt(3075))
  expect(breakdownValue(fury(['expose-armor', 'faerie-fire']), /Armor mitigation/), 'and every other armour debuff still adds').toBe(
    mitigationAt(3075 + 610),
  )

  // Blood Frenzy multiplies every physical source by 1.04, and nothing else.
  expect(fury(['blood-frenzy']).scoreExact / fury([]).scoreExact).toBeCloseTo(1.04, 10)
  const retribution = physical('Paladin', 'Retribution', 'Human')
  const holyOf = (result: ReturnType<typeof retribution>) =>
    result.damageSources!.filter((source) => /Seal|Judgement/.test(source.name)).reduce((sum, source) => sum + source.dps, 0)
  expect(holyOf(retribution(['blood-frenzy'])), "a Paladin's Holy seal is not physical").toBeCloseTo(holyOf(retribution([])), 10)

  // Hunter's Mark is the Hunter's shots' ranged attack power, not the pet's; Improved Hunter's Mark is melee.
  const hunter = physical('Hunter', 'Marksmanship', 'Night Elf')
  const petOf = (result: ReturnType<typeof hunter>) =>
    result.damageSources!.filter((source) => source.name.startsWith('Pet')).reduce((sum, source) => sum + source.dps, 0)
  expect(hunter(['hunters-mark']).scoreExact).toBeGreaterThan(hunter([]).scoreExact)
  expect(petOf(hunter(['hunters-mark'])), 'the pet reads its owner, not the mark').toBeCloseTo(petOf(hunter([])), 10)
  expect(fury(['hunters-mark']).scoreExact, 'a Warrior does not shoot').toBe(fury([]).scoreExact)
  expect(fury(['improved-hunters-mark']).scoreExact).toBeGreaterThan(fury([]).scoreExact)

  // Mangle is +30% on bleed ticks and Shred: Rip is all ticks, so it moves by exactly 1.3.
  const feral = physical('Druid', 'Feral', 'Night Elf')
  const sourceOf = (result: ReturnType<typeof feral>, name: string) => result.damageSources!.find((source) => source.name === name)?.dps ?? 0
  const [bare, mangled] = [feral([]), feral(['mangle'])]
  if (sourceOf(bare, 'Rip') > 0) expect(sourceOf(mangled, 'Rip') / sourceOf(bare, 'Rip')).toBeCloseTo(1.3, 10)
  if (sourceOf(bare, 'Shred') > 0) expect(sourceOf(mangled, 'Shred') / sourceOf(bare, 'Shred')).toBeCloseTo(1.3, 10)
  // Rake's opener is a direct hit and does not take it, so Rake as a whole moves by less.
  if (sourceOf(bare, 'Rake') > 0) {
    const rakeRatio = sourceOf(mangled, 'Rake') / sourceOf(bare, 'Rake')
    expect(rakeRatio).toBeGreaterThan(1)
    expect(rakeRatio).toBeLessThan(1.3)
  }
  expect(fury(['mangle']).scoreExact, 'nothing else bleeds').toBe(fury([]).scoreExact)
})

test('class cooldowns are priced at duration over cooldown, only for the builds that press them', () => {
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  // Rapid Fire is baseline; Rapid Killing takes a minute a rank off its five.
  const rapidFire = classCooldowns.find((cooldown) => cooldown.id === 'rapid-fire')!
  expect(cooldownUptime(rapidFire, {})).toBeCloseTo(15 / 300, 10)
  expect(cooldownUptime(rapidFire, { [idOf('Hunter', 'Rapid Killing')]: 1 })).toBeCloseTo(15 / 240, 10)
  expect(cooldownUptime(rapidFire, { [idOf('Hunter', 'Rapid Killing')]: 2 })).toBeCloseTo(15 / 180, 10)

  // A talent cooldown needs the talent; a baseline one only the class (and, where it says, the spec).
  const names = (className: TbcClass, spec: TbcSpec, points: Record<number, number>) =>
    cooldownsFor(className, spec, points).map((cooldown) => cooldown.name)
  expect(names('Warrior', 'Fury', {}), 'every DPS Warrior has Recklessness, no Fury Warrior Death Wish').toEqual(['Recklessness'])
  expect(names('Warrior', 'Arms', { [idOf('Warrior', 'Death Wish')]: 1 })).toEqual(['Death Wish', 'Recklessness'])
  expect(names('Warrior', 'Protection', {}), 'a tank presses none of these').toEqual([])
  expect(names('Mage', 'Arcane', {}), 'Arcane Power is a talent').toEqual([])
  expect(names('Paladin', 'Retribution', {})).toEqual(['Avenging Wrath'])

  // And on the estimate: Death Wish is +20% physical for 30 s of every 180, so an Arms Warrior's damage
  // rises by exactly that average, everything else equal.
  const arms: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Arms' }
  const armsGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Arms')
  const armsStats = calculateStats(arms, armsGear)
  const armsScore = (points: Record<number, number>) =>
    calculateSimulation(arms, armsGear, armsStats, 'Physical DPS', [], undefined, points).scoreExact
  expect(armsScore({ [idOf('Warrior', 'Death Wish')]: 1 }) / armsScore({})).toBeCloseTo(1 + 0.2 * (30 / 180), 6)

  // Arcane Power multiplies a Mage's spells by 1 + 0.3 x 15/180, on top of whatever Icy Veins adds.
  const mage: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Mage', spec: 'Arcane' }
  const mageGear = normalizeGearForCharacter(defaultGear, 'Mage', 'Arcane')
  const mageStats = calculateStats(mage, mageGear)
  const mageScore = (points: Record<number, number>) =>
    calculateSimulation(mage, mageGear, mageStats, 'Caster DPS', [], undefined, points).scoreExact
  expect(mageScore({ [idOf('Mage', 'Arcane Power')]: 1 }) / mageScore({})).toBeCloseTo(1 + 0.3 * (15 / 180), 6)

  // The cooldown talents are no longer refused, so the caveat stops naming them.
  const combat = talentBuilds.builds.find((build) => build.spec === 'Combat')!.points as Record<string, number>
  const combatPoints = Object.fromEntries(Object.entries(combat).map(([id, rank]) => [Number(id), rank]))
  expect(unmodelledTalentsInBuild('Rogue', combatPoints)).not.toContain('Adrenaline Rush')
  expect(unmodelledTalentsInBuild('Rogue', combatPoints)).not.toContain('Blade Flurry')
})

test('one-charge cooldowns are priced as one better cast per use, on the spell each is spent on', () => {
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  /*
   * Combustion's window, against an independent forward walk over the same states (stacks, crits so
   * far): the recursion in `stackingCritWindow` and this walk must agree, and with a certain crit the
   * window is exactly three casts that bring nothing extra.
   */
  const walkedCasts = (crit: number, hit: number) => {
    let states = new Map<string, number>([['0|0', 1]])
    let casts = 0
    for (let step = 0; step < 3000 && states.size > 0; step++) {
      const next = new Map<string, number>()
      const add = (key: string, chance: number) => {
        if (chance > 1e-15) next.set(key, (next.get(key) ?? 0) + chance)
      }
      for (const [key, chance] of states) {
        casts += chance
        const [stacks, crits] = key.split('|').map(Number)
        const critChance = Math.min(1, crit + 0.1 * stacks)
        add(key, chance * (1 - hit))
        if (crits + 1 < 3) add(`${stacks + 1}|${crits + 1}`, chance * hit * critChance)
        add(`${stacks + 1}|${crits}`, chance * hit * (1 - critChance))
      }
      states = next
    }
    return casts
  }
  for (const [crit, hit] of [[0.2, 1], [0.3, 0.96], [0.05, 0.83]]) {
    expect(stackingCritWindow(crit, hit, 0.1, 3).casts).toBeCloseTo(walkedCasts(crit, hit), 9)
  }
  expect(stackingCritWindow(1, 1, 0.1, 3)).toEqual({ casts: 3, extraCrits: 0 })

  // Each kind, on one made-up cast: 1,000 a hit, 20% crit, 90% hit, a 2.5 s cast, a 1.5 s global.
  const cast = { hitDamage: 1000, critChance: 0.2, hitChance: 0.9, critMultiplier: 1.5, castSeconds: 2.5, gcdSeconds: 1.5, streamDps: 400 }
  const byId = (id: string) => oneChargeCooldowns.find((cooldown) => cooldown.id === id)!
  // A miss spends Elemental Mastery and Inner Focus, and their cooldowns start when the charge is spent.
  expect(oneChargeGain(byId('elemental-mastery'), cast)).toEqual({ damage: 0.9 * 0.8 * 0.5 * 1000, cycleSeconds: 182.5 })
  expect(oneChargeGain(byId('inner-focus'), cast).damage).toBeCloseTo(0.9 * 0.25 * 0.5 * 1000, 9)
  expect(oneChargeGain(byId('inner-focus'), { ...cast, critChance: 0.9 }).damage, 'crit cannot pass 100%').toBeCloseTo(0.9 * 0.1 * 0.5 * 1000, 9)
  // Amplify Curse on a DoT (no crit): half again one landed application; its cooldown starts at the press.
  expect(oneChargeGain(byId('amplify-curse'), { ...cast, critChance: 0 })).toEqual({ damage: 0.9 * 0.5 * 1000, cycleSeconds: 180 })
  // An instant cast frees its cast time less the global; Nature's Swiftness waits that global before its cooldown starts.
  expect(oneChargeGain(byId('presence-of-mind'), cast)).toEqual({ damage: 400, cycleSeconds: 180 })
  expect(oneChargeGain(byId('natures-swiftness'), cast)).toEqual({ damage: 400, cycleSeconds: 181.5 })
  const window = stackingCritWindow(0.2, 0.9, 0.1, 3)
  expect(oneChargeGain(byId('combustion'), cast).damage).toBeCloseTo(window.extraCrits * 0.5 * 1000, 9)
  expect(oneChargeGain(byId('combustion'), cast).cycleSeconds).toBeCloseTo(180 + window.casts * 2.5, 9)

  // Each is a talent: no point, no charge.
  expect(oneChargeCooldownsFor('Mage', {})).toEqual([])
  expect(
    oneChargeCooldownsFor('Mage', { [idOf('Mage', 'Combustion')]: 1, [idOf('Mage', 'Presence of Mind')]: 1 }).map((cooldown) => cooldown.name),
  ).toEqual(['Combustion', 'Presence of Mind'])

  /*
   * On the estimate, against each spec's stored preset with and without the talent: the gain lands on
   * the one spell the charge is spent on, every other source is unchanged, and the breakdown line
   * names it.
   */
  const presetPoints = (spec: TbcSpec) =>
    Object.fromEntries(
      Object.entries(talentBuilds.builds.find((build) => build.spec === spec)!.points as Record<string, number>).map(([id, rank]) => [Number(id), rank]),
    ) as Record<number, number>
  const cases: [TbcClass, TbcSpec, string, string][] = [
    ['Shaman', 'Elemental', 'Elemental Mastery', 'Lightning Bolt'],
    ['Priest', 'Shadow', 'Inner Focus', 'Mind Blast'],
    ['Warlock', 'Affliction', 'Amplify Curse', 'Curse of Agony'],
    ['Mage', 'Fire', 'Combustion', 'Fireball'],
    ['Mage', 'Arcane', 'Presence of Mind', 'Arcane Blast'],
  ]
  for (const [className, spec, talent, spell] of cases) {
    const character: CharacterProfile = { faction: 'Alliance', race: legalRaceFor(className), className, spec }
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const stats = calculateStats(character, gear)
    const withIt = presetPoints(spec)
    expect(withIt[idOf(className, talent)], `the ${spec} preset takes ${talent}`).toBe(1)
    const without = { ...withIt, [idOf(className, talent)]: 0 }
    const run = (points: Record<number, number>) => calculateSimulation(character, gear, stats, 'Caster DPS', [], undefined, points)
    const charged = run(withIt)
    const plain = run(without)
    const source = (result: ReturnType<typeof calculateSimulation>, name: string) => result.damageSources.find((entry) => entry.name.startsWith(name))?.dps ?? 0
    const gain = charged.scoreExact - plain.scoreExact
    expect(gain, `${talent} adds damage`).toBeGreaterThan(0)
    expect(source(charged, spell) - source(plain, spell), `all of it on ${spell}`).toBeCloseTo(gain, 6)
    for (const entry of plain.damageSources.filter((each) => !each.name.startsWith(spell))) {
      expect(source(charged, entry.name), `${entry.name} is untouched by ${talent}`).toBeCloseTo(entry.dps, 6)
    }
    expect(breakdownValue(charged, new RegExp(`^${talent} DPS, once per \\d+s on ${spell}`))).toBeCloseTo(gain, 1)
    expect(unmodelledTalentsInBuild(className, withIt), `the caveat stops naming ${talent}`).not.toContain(talent)
  }

  // The rogue's two stay refused, so the caveat still names Cold Blood for an Assassination build.
  expect(oneChargeCooldownsFor('Rogue', presetPoints('Assassination'))).toEqual([])
  expect(unmodelledTalentsInBuild('Rogue', presetPoints('Assassination'))).toContain('Cold Blood')
})

test('the racial cooldowns are priced like the class ones, and Command reaches both simulated pets', () => {
  // Blood Fury is three spells in TBC, one per class group; 15 s of every 120 is an eighth of each figure.
  const bloodFury = (className: TbcClass) => applyRacialTraits(createEmptyStats(), 'Orc', className, undefined)
  expect(bloodFury('Warrior')).toMatchObject({ attackPower: 282 / 8, rangedAttackPower: 282 / 8, spellPower: 0 })
  expect(bloodFury('Hunter')).toMatchObject({ attackPower: 282 / 8, rangedAttackPower: 282 / 8, spellPower: 0 })
  expect(bloodFury('Warlock'), "the Warlock's is spell damage only").toMatchObject({ attackPower: 0, spellPower: 143 / 8 })
  expect(bloodFury('Shaman'), "the Shaman's is melee attack power and spell damage").toMatchObject({
    attackPower: 282 / 8,
    rangedAttackPower: 0,
    spellPower: 143 / 8,
  })
  expect(applyRacialTraits(createEmptyStats(), 'Tauren', 'Warrior', undefined).attackPower, 'no other race has it').toBe(0)

  // Berserking: 10% for 10 s of every 180, attack speed for a Rogue or Warrior, casting speed too for the rest.
  expect(racialCooldownsFor('Troll', 'Warrior').map((cooldown) => cooldown.spellId)).toEqual([26297])
  expect(racialCooldownsFor('Troll', 'Priest').map((cooldown) => cooldown.spellId)).toEqual([20554])
  expect(racialCooldownsFor('Orc', 'Warrior')).toEqual([])
  const rogue = averagedCooldownEffect('Rogue', 'Combat', {}, 'Troll')
  expect(rogue.meleeAttackSpeed).toBeCloseTo(0.1 * (10 / 180), 12)
  expect(rogue.castSpeed).toBe(0)
  expect(averagedCooldownEffect('Mage', 'Frost', {}, 'Troll').castSpeed).toBeCloseTo(0.1 * (10 / 180), 12)
  expect(averagedCooldownEffect('Rogue', 'Combat', {}).meleeAttackSpeed, 'no race, no racial').toBe(0)

  /*
   * On the estimate, with the stats held fixed so only the race differs: Command multiplies the pet's
   * sources by exactly 1.05 and touches nothing the player deals, for a Hunter and for a Felguard.
   */
  expect(racialPetDamageMultiplier('Orc')).toBe(1.05)
  expect(racialPetDamageMultiplier('Troll')).toBe(1)
  const sourcesFor = (race: TbcRace, other: TbcRace, className: TbcClass, spec: TbcSpec) => {
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const stats = calculateStats({ faction: 'Horde', race: other, className, spec }, gear)
    const run = (each: TbcRace) =>
      calculateSimulation({ faction: 'Horde', race: each, className, spec }, gear, stats, getRoleForSpec(className, spec)).damageSources
    const mine = run(race)
    return run(other).map((source) => ({ name: source.name, ratio: mine.find((each) => each.name === source.name)!.dps / source.dps }))
  }
  for (const [className, spec, other] of [['Hunter', 'Beast Mastery', 'Tauren'], ['Warlock', 'Demonology', 'Undead']] as const) {
    const ratios = sourcesFor('Orc', other, className, spec)
    expect(ratios.some((source) => Math.abs(source.ratio - 1.05) < 1e-9), `an Orc ${spec} pet deals 5% more`).toBe(true)
    for (const source of ratios) {
      expect([1, 1.05].some((factor) => Math.abs(source.ratio - factor) < 1e-9), `${source.name} moves by Command or not at all`).toBe(true)
    }
  }

  // And Berserking reaches a Troll Rogue's swings, where an Orc Rogue with the same stats has nothing like it.
  const combatGear = normalizeGearForCharacter(defaultGear, 'Rogue', 'Combat')
  const combatStats = calculateStats({ faction: 'Horde', race: 'Orc', className: 'Rogue', spec: 'Combat' }, combatGear)
  const combatScore = (race: TbcRace) =>
    calculateSimulation({ faction: 'Horde', race, className: 'Rogue', spec: 'Combat' }, combatGear, combatStats, 'Physical DPS').scoreExact
  expect(combatScore('Troll')).toBeGreaterThan(combatScore('Orc'))
})

test('the armor debuffs subtract flat armor and stack with each other', async () => {
  // The shape change has to reach the math, not just the data file. Under the old percentage model
  // these three removed 33% of whatever the target had; they remove a fixed 4010 regardless.
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)
  const armorDebuffs = ['sunder-armor', 'curse-of-recklessness', 'faerie-fire']

  const withDebuffs = calculateSimulation(character, gear, stats, 'Physical DPS', armorDebuffs)
  const target = defaultSimulationTarget

  const expectedArmor = target.armor - (2600 + 800 + 610)
  const expectedMitigation = Math.round(computeArmorMitigation(expectedArmor, 70) * 100 * 10) / 10
  expect(breakdownValue(withDebuffs, /Armor mitigation/)).toBe(expectedMitigation)

  // And pin it against what the old model produced, so a revert to a fraction fails here rather
  // than quietly changing every physical DPS number.
  const percentageModelMitigation = Math.round(computeArmorMitigation(target.armor * (1 - 0.33), 70) * 100 * 10) / 10
  expect(expectedMitigation).not.toBe(percentageModelMitigation)

  // Three separate debuffs, three separate subtractions: no exclusivity between them. Only Sunder
  // and Expose Armor are exclusive in TBC, and Expose Armor is not in this dataset.
  const sunderOnly = calculateSimulation(character, gear, stats, 'Physical DPS', ['sunder-armor'])
  const sunderMitigation = Math.round(computeArmorMitigation(target.armor - 2600, 70) * 100 * 10) / 10
  expect(breakdownValue(sunderOnly, /Armor mitigation/)).toBe(sunderMitigation)
  expect(breakdownValue(withDebuffs, /Armor mitigation/)!).toBeLessThan(breakdownValue(sunderOnly, /Armor mitigation/)!)
})

test('Improved Faerie Fire is split from the base debuff, and only the Balance half is spec-restricted', () => {
  /*
   * A walkthrough asked for Faerie Fire to be restricted to "Balance/Dreamstate". It is not, and this
   * repo's own ingested talent trees are the reason: Improved Faerie Fire is Balance (row 6, 3 ranks),
   * Faerie Fire (Feral) is Feral Combat (row 4, 1 rank), and Restoration — the tree Dreamstate lives
   * in — has neither. The requested restriction is inverted: it would credit the one tree with no
   * Faerie Fire talent at all and exclude the one with a dedicated one.
   *
   * So the base spell stays class-wide, which is what the game does, and the Balance-only half it was
   * really asking about became its own entry.
   */
  const base = getTargetDebuffById('faerie-fire')
  const improved = getTargetDebuffById('improved-faerie-fire')

  expect(base?.providedByClass).toBe('Druid')
  expect(base?.providedBySpec, 'every Druid is taught Faerie Fire, so the base debuff is class-wide').toBeUndefined()
  expect(base?.armorReduction).toBe(610)
  expect(base?.physicalHitTakenBonus, 'the hit bonus is the talent, not the base spell').toBeUndefined()

  expect(improved?.providedByClass).toBe('Druid')
  expect(improved?.providedBySpec).toBe('Balance')
  expect(improved?.spellId, 'rank 3/3 is the rank the 3% is read from').toBe(33602)
  expect(improved?.physicalHitTakenBonus).toBe(0.03)

  // The armor lives on exactly one of the two. Repeating it here would double-count it as soon as a
  // raid ticks both, which is the normal case rather than an edge one.
  expect(improved?.armorReduction, 'the armor is the base spell and must not be repeated').toBeUndefined()
})

test('Improved Faerie Fire reaches the melee and ranged attack tables but not the spell one', () => {
  /*
   * The tooltip says "melee and ranged attacks", and this is the assertion that keeps it there. Spell
   * hit is a separate table with its own 1% miss floor, and a debuff leaking across into it is
   * exactly the error Winter's Chill was corrected for in the other direction.
   */
  const fury: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const furyGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const furyStats = calculateStats(fury, furyGear)
  const withoutMelee = calculateSimulation(fury, furyGear, furyStats, 'Physical DPS', [])
  const withMelee = calculateSimulation(fury, furyGear, furyStats, 'Physical DPS', ['improved-faerie-fire'])

  // Three percentage points off miss, because it is attacker hit rather than target avoidance.
  expect(breakdownValue(withoutMelee, /Miss chance/)! - breakdownValue(withMelee, /Miss chance/)!).toBeCloseTo(3, 1)
  expect(withMelee.scoreExact, 'landing more swings has to raise the estimate').toBeGreaterThan(withoutMelee.scoreExact)

  // Ranged reads the same term, so a Hunter gets it too.
  // Night Elf rather than Human: Humans cannot be Hunters in TBC, and `getBaseStats` throws on the pair.
  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Marksmanship' }
  const hunterGear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Marksmanship')
  const hunterStats = calculateStats(hunter, hunterGear)
  const withoutRanged = calculateSimulation(hunter, hunterGear, hunterStats, 'Physical DPS', [])
  const withRanged = calculateSimulation(hunter, hunterGear, hunterStats, 'Physical DPS', ['improved-faerie-fire'])
  expect(breakdownValue(withoutRanged, /Miss chance/)! - breakdownValue(withRanged, /Miss chance/)!).toBeCloseTo(3, 1)

  // And the caster path must not move at all.
  const mage: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Mage', spec: 'Fire' }
  const mageGear = normalizeGearForCharacter(defaultGear, 'Mage', 'Fire')
  const mageStats = calculateStats(mage, mageGear)
  const withoutSpell = calculateSimulation(mage, mageGear, mageStats, 'Caster DPS', [])
  const withSpell = calculateSimulation(mage, mageGear, mageStats, 'Caster DPS', ['improved-faerie-fire'])
  expect(breakdownValue(withSpell, /Spell hit chance/), 'melee and ranged only').toBe(
    breakdownValue(withoutSpell, /Spell hit chance/),
  )
  expect(withSpell.scoreExact).toBe(withoutSpell.scoreExact)
})

test('a debuff that cannot be modelled is separated from the ones that can be', () => {
  // Same treatment the fifteen unmodelled raid buffs get, for the same reason: Winter's Chill is a
  // real raid debuff, and dropping it would read as an oversight rather than a stated limit.
  //
  // This arrived as a UI test that drove the Buffs & Consumables panel. That panel is no longer
  // rendered — it is hidden, not deleted, alongside the simulation tab — so the assertion moves down
  // to the split it was really about, exactly as the buff/consumable test above did when the same
  // thing happened to it. BuffsPanel still reads these two lists and still renders the unmodelled
  // ones without a checkbox; what no longer exists is a page to click.
  expect(unmodelledTargetDebuffs.map((debuff) => debuff.id).sort()).toEqual([
    'expose-weakness',
    'improved-shadow-bolt',
    'judgement-of-wisdom',
    'stormstrike',
  ])

  /*
   * Winter's Chill was the first entry here, waiting on a spell school; it is applied to Frost since
   * 2026-11-01. What is left are different kinds of gap, kept distinct. **Expose Weakness's value is
   * another player's Agility**, and this app models one character. Improved Shadow Bolt and Stormstrike
   * run on charges and an uptime nothing here plays out. Judgement of Wisdom is mana. The five physical
   * ones (Blood Frenzy, Hunter's Mark and its Improved half, Expose Armor, Mangle) were listed here
   * from 2026-11-01 and applied on 2026-11-02.
   */
  const reasonOf = (id: string) => unmodelledTargetDebuffs.find((debuff) => debuff.id === id)!.notModelled!
  expect(reasonOf('expose-weakness'), "the reason is another player's stat, not a field").toMatch(/Agility/)
  expect(reasonOf('improved-shadow-bolt')).toMatch(/uptime/)
  expect(reasonOf('stormstrike')).toMatch(/charges/i)
  expect(reasonOf('judgement-of-wisdom')).toMatch(/[Mm]ana/)

  // A listed debuff carries its effect in words only, so nothing can apply it by accident.
  for (const debuff of unmodelledTargetDebuffs) {
    for (const field of ['armorReduction', 'physicalCritTakenBonus', 'physicalHitTakenBonus', 'spellCritTakenBonus', 'schoolDamageTakenMultipliers', 'schoolCritTakenBonus']) {
      expect(debuff, `${debuff.id} is listed, so it must not also carry ${field}`).not.toHaveProperty(field)
    }
  }

  // The modelled ones carry flat armor, not a fraction. TBC has no percentage armor debuff, and
  // reading these as percentages is the bug this dataset was rebuilt to fix.
  const sunder = modelledTargetDebuffs.find((debuff) => debuff.id === 'sunder-armor')
  expect(sunder?.armorReduction, 'Sunder Armor is 520 per stack at 5 stacks').toBe(2600)
  for (const debuff of modelledTargetDebuffs) {
    expect(debuff, `${debuff.id} must not carry a percentage armor reduction`).not.toHaveProperty('armorReductionPercent')
  }
})

test('every spec can fill every gear slot the UI shows it', async () => {
  // A slot the interface offers but has nothing to put in is a dead end the user hits, not a
  // limitation they can read about. This walks all 27 specs against their own visible slot list —
  // slot visibility is spec-aware (Rogues hide Relic, Warlocks hide it, Hunters keep Ranged), so a
  // hole only counts where the app actually asks the player to choose something.
  const empty: string[] = []
  const single: string[] = []

  for (const entry of tbcClasses) {
    for (const spec of entry.specs) {
      for (const slot of getVisibleGearSlotsForSpec(entry.className, spec)) {
        const count = getItemsForSlotAndCharacter(slot, entry.className, spec).length
        if (count === 0) empty.push(`${entry.className} ${spec} ${slot}`)
        else if (count === 1) single.push(`${entry.className} ${spec} ${slot}`)
      }
    }
  }

  expect(empty, `gear slots offered with nothing to equip: ${empty.join(' | ')}`).toEqual([])

  // Slots with exactly one option are not a failure — the catalog is still small — but a planner
  // whose "choice" is forced everywhere is not planning anything. Recorded rather than asserted so
  // this test reports the shape of the gap instead of blocking on it.
  console.log(`slots with only one option (${single.length}): ${single.join(", ")}`)
})

test('armor comes from the catalogue, and the derivation only fills genuine gaps', async () => {
  // History: the old catalogue recorded armor on 5 of ~143 armour pieces, so it was derived from item
  // level, armour class, slot and quality instead. The ingested catalogue carries real armor on all
  // 2,899 armour pieces, which retires that gap — and independently vindicates the formula, because
  // the values it predicted for these two anchors (181 and 759) are exactly what the real data says.
  const clothHelm = getItemById('cowl-of-tirisfal')
  expect(clothHelm?.itemLevel).toBe(133)
  expect(clothHelm?.stats.armor).toBe(181)

  const mailHelm = getItemById('rift-stalker-helm')
  expect(mailHelm?.itemLevel).toBe(133)
  expect(mailHelm?.stats.armor).toBe(759)

  // An item stating its own armor must never be overridden — a sourced value has to beat the
  // formula, or verifying an item would stop being an improvement. Now that every ingested armour
  // piece states its armor, this is the path that actually runs in production.
  expect(deriveItemArmor(clothHelm!)).toBeUndefined()
  expect(deriveItemArmor(mailHelm!)).toBeUndefined()

  const shield = getItemById('aldori-legacy-defender')
  expect(shield?.stats.armor).toBe(5279)
  expect(deriveItemArmor(shield!)).toBeUndefined()

  // The formula still has to work for anything that reaches the UI without an armor value, such as
  // the curated entries that never matched an ingested item.
  const noArmor = { ...clothHelm!, stats: {} }
  expect(deriveItemArmor(noArmor)).toBe(181)

  // Feral druid tank leather sits on a separate, inflated armor track that was never fitted.
  // Deriving it from the ordinary leather line would understate it badly, so it declines to guess.
  const feralTank = { ...clothHelm!, armorType: 'Leather' as const, roles: ['Tank' as const], stats: {} }
  expect(deriveItemArmor(feralTank)).toBeUndefined()
})

test('equipped tier pieces surface their set bonuses, and say they are not scored', async ({ page }) => {
  await openApp(page)
  await (await characterField(page, 'Class')).selectOption('Warrior')
  await (await characterField(page, 'Specialization')).selectOption('Fury')

  await selectSlotItem(page, 'Head', 'destroyer-battle-helm')
  await selectSlotItem(page, 'Chest', 'destroyer-breastplate')

  const sets = page.getByTestId('set-bonuses')
  await expect(sets).toBeVisible()
  // Deliberately not pinned to an exact count: every verification batch that links another piece to
  // its set raises it, and this test should track the feature rather than the catalog's current size.
  const setLine = await sets.locator('.set-bonus-name').first().innerText()
  const [, equipped, total] = setLine.match(/Destroyer Battlegear \((\d+)\/(\d+)\)/) ?? []
  expect(Number(equipped), 'the two pieces selected above must at least be counted').toBeGreaterThanOrEqual(2)
  expect(Number(total)).toBe(5)

  // The 2-piece is met and must be shown as active; the 4-piece is not yet and must not claim to be.
  await expect(sets.locator('.set-bonus-active')).toContainText(/Overpower/)
  await expect(sets.locator('.set-bonus-inactive')).toContainText(/5 less rage/)

  // Four pieces was unreachable while only Head and Chest of each set were catalogued. All five
  // slots of all seventeen Tier 5 sets now carry a setId, so the 4-piece threshold is real and the
  // bonus has to cross from inactive to active when it is met.
  await selectSlotItem(page, 'Hands', 'destroyer-gauntlets')
  await selectSlotItem(page, 'Legs', 'destroyer-greaves')
  // Filtered rather than asserted against the whole locator, which now matches both bonuses at once.
  await expect(sets.locator('.set-bonus-active').filter({ hasText: '5 less rage' })).toHaveCount(1)
  await expect(sets.locator('.set-bonus-inactive').filter({ hasText: '5 less rage' })).toHaveCount(0)

  // The whole point of showing these is that the score does NOT include them. If that caveat ever
  // disappears, the panel starts implying tier pieces are being valued when they are not.
  await expect(sets).toContainText(/None of these bonuses are included in the stat totals/i)
  await expect(sets).toContainText(/undervalues tier pieces/i)
})

test('a melee attacker behind the target cannot be parried or blocked', async () => {
  // Parry and block both require the defender to be facing the attacker. A melee DPS is behind the
  // boss for the whole fight, so both rows are zero — not reduced, impossible. The simulator applied
  // them anyway, which against a level 73 target removed 14% parry plus 5% block from every swing:
  // nearly a fifth of a melee spec's damage deleted for a positional reason that never happens.
  const shared = { skillDiff: 15, expertiseSkillPoints: 0, missReduction: 0, rawCritChance: 0.25 }

  const behind = buildWhiteAttackTable({ ...shared, dualWield: true, attacksFromBehind: true })
  const inFront = buildWhiteAttackTable({ ...shared, dualWield: true, attacksFromBehind: false })

  expect(behind.parry).toBe(0)
  expect(behind.block).toBe(0)
  expect(inFront.parry, 'a level 73 target parries 14% of front attacks').toBeCloseTo(0.14, 10)
  expect(inFront.block).toBeCloseTo(0.05, 10)

  // The freed probability has to reappear in the landing rows, not vanish: an ordered table always
  // sums to 1, so the only question is which outcomes it lands in.
  const total = (t: { miss: number; dodge: number; parry: number; glance: number; block: number; crit: number; hit: number }) =>
    t.miss + t.dodge + t.parry + t.glance + t.block + t.crit + t.hit
  expect(total(behind)).toBeCloseTo(1, 10)
  expect(total(inFront)).toBeCloseTo(1, 10)
  expect(behind.hit + behind.crit).toBeCloseTo(inFront.hit + inFront.crit + 0.19, 10)

  // Dodge survives from behind, which is what keeps Expertise worth anything to a melee DPS.
  expect(behind.dodge).toBeGreaterThan(0)
  expect(behind.dodge).toBeCloseTo(inFront.dodge, 10)

  // The special table is a separate function and had the same bug.
  const specialBehind = buildSpecialAttackTable({ ...shared, attacksFromBehind: true })
  const specialFront = buildSpecialAttackTable({ ...shared, attacksFromBehind: false })
  expect(specialBehind.parry).toBe(0)
  expect(specialBehind.block).toBe(0)
  expect(specialFront.parry).toBeGreaterThan(0)
  expect(specialBehind.hit + specialBehind.crit).toBeGreaterThan(specialFront.hit + specialFront.crit)
})

test('a set with two bonuses at the same threshold renders both', async ({ page }) => {
  // Voidheart Raiment splits its 2-piece across shadow and fire. That made `bonus.pieces` stop being
  // a unique React key, and duplicate keys let React drop a child — so the second bonus could vanish
  // silently while every other assertion still passed. React only warns in the console, which no
  // test reads, hence checking the rendered count directly.
  const consoleErrors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })

  await openApp(page)
  await (await characterField(page, 'Class')).selectOption('Warlock')
  await selectSlotItem(page, 'Head', 'voidheart-crown')
  await selectSlotItem(page, 'Chest', 'voidheart-robe')

  const sets = page.getByTestId('set-bonuses')
  await expect(sets.locator('.set-bonus-name')).toContainText('Voidheart Raiment (2/5)')
  await expect(sets.locator('.set-bonus-active'), 'both 2-piece bonuses are met, so both must show').toHaveCount(2)
  await expect(sets.locator('.set-bonus-active').filter({ hasText: 'shadow damage' })).toHaveCount(1)
  await expect(sets.locator('.set-bonus-active').filter({ hasText: 'fire damage' })).toHaveCount(1)
  await expect(sets.locator('.set-bonus-inactive')).toHaveCount(1)

  expect(consoleErrors.filter((text) => text.includes('same key')), 'duplicate React keys').toEqual([])
})

test('every tier set bonus is sourced, reachable, and honest about not being scored', async () => {
  // The set list went from 9 sets to all 17 of Tier 5, each bonus read verbatim off the Wowhead item
  // page in `sourcedFrom`. Three things have to stay true together, and each has failed somewhere in
  // this repo's history: the text must be traceable, the set must actually exist in the catalogue
  // (a bonus for a set nothing can equip is a dead entry), and nothing may claim to be scored when
  // the simulator applies none of them.
  const problems: string[] = []
  const setIdsInCatalogue = new Set(allItems.filter((item) => item.setId).map((item) => item.setId))

  for (const set of sampleItemSets) {
    if (!set.sourcedFrom && !set.needsVerification) {
      problems.push(`${set.id}: no sourcedFrom and not flagged needsVerification`)
    }
    if (!setIdsInCatalogue.has(set.id)) {
      problems.push(`${set.id}: no catalogued item carries this setId, so the set is unreachable`)
    }

    // Most sets are one 2-piece and one 4-piece, but not all, so this checks the thresholds rather
    // than the shape: Voidheart Raiment splits its 2-piece across shadow and fire, and Malorne
    // Harness splits both tiers across Bear and Cat form. An earlier version of this test asserted
    // an exact [2, 4] and would have quietly forced those extra bonuses to be dropped.
    const pieceCounts = set.bonuses.map((bonus) => bonus.pieces)
    expect(new Set(pieceCounts), `${set.id} defines bonuses at thresholds other than 2 and 4`).toEqual(new Set([2, 4]))
    expect(pieceCounts, `${set.id} bonuses must be listed in ascending piece order`).toEqual([...pieceCounts].sort((a, b) => a - b))

    for (const bonus of set.bonuses) {
      if (bonus.modelled) problems.push(`${set.id} ${bonus.pieces}pc: claims to be modelled, but nothing applies set bonuses`)
      if (!bonus.modelled && !bonus.whyNotModelled) problems.push(`${set.id} ${bonus.pieces}pc: unmodelled without saying why`)
      if (!bonus.description.trim()) problems.push(`${set.id} ${bonus.pieces}pc: empty description`)
    }
  }

  expect(problems, problems.join(' | ')).toEqual([])

  // 17 sets per tier, one per class per role. Tier 4 sits at almost exactly the same item level as
  // the 17 Gladiator PvP sets, so a batch selected by item level alone picks up both — this pins the
  // count that says only the tier sets were taken.
  expect(sampleItemSets.filter((set) => set.tier === 4).length, 'TBC Tier 4 is 17 sets').toBe(17)
  expect(sampleItemSets.filter((set) => set.tier === 5).length, 'TBC Tier 5 is 17 sets').toBe(17)

  // A full set must be assemblable, or the 4-piece bonus can never fire. Five distinct slots.
  for (const set of sampleItemSets) {
    const pieces = allItems.filter((item) => item.setId === set.id)
    const slots = new Set(pieces.map((item) => item.slot))
    expect(slots.size, `${set.id} has ${slots.size} distinct slots, so ${set.totalPieces} pieces cannot be worn at once`).toBe(set.totalPieces)
  }
})

test('item procs and on-use effects contribute at their average uptime', async () => {
  // An on-use is pressed the moment it is available, so uptime is duration over cooldown. Icon of
  // the Silver Crescent is 20s on a 2 minute cooldown — a sixth of the fight.
  expect(effectUptime(20, 120)).toBeCloseTo(1 / 6, 10)

  // A proc's internal cooldown starts when it FIRES and runs concurrently with the buff, so the
  // denominator is the cooldown alone, not cooldown plus duration. Sextant of Unstable Currents is
  // 15s against a 45s internal cooldown — a third of the fight, not a quarter.
  expect(effectUptime(15, 45)).toBeCloseTo(1 / 3, 10)

  // An effect that outlasts its own cooldown is simply always up, and can never exceed that. This
  // case is the one that caught the original formula: it had procs asymptotically approaching full
  // uptime but never reaching it, which is wrong once the cooldown runs concurrently with the buff.
  expect(effectUptime(30, 20)).toBe(1)
  expect(effectUptime(60, 10)).toBe(1)

  // No duration means nothing to average — this is how effects that cannot be expressed as a stat
  // bonus at all are recorded without silently contributing.
  expect(effectUptime(0, 45)).toBe(0)

  // The catalog's trinkets must actually carry these, or the model is wired to nothing. Every
  // trinket audited turned out to be effect-driven, so this is the item class that depends on it.
  const sextant = getItemById('sextant-of-unstable-currents')
  expect(sextant?.effect?.kind).toBe('proc')
  expect(sextant?.effect?.statBonus.spellPower).toBe(190)

  // And an effect with no stat bonus must say why, rather than looking like an oversight.
  const capacitor = getItemById('the-lightning-capacitor')
  expect(capacitor?.effect?.notModelled, 'a non-stat effect must explain itself').toBeTruthy()
  expect(Object.keys(capacitor?.effect?.statBonus ?? {})).toHaveLength(0)
})

test('a feral druid swings cat form\'s own weapon, not the equipped one', async () => {
  // Asserted against the engine rather than the simulator panel, which is currently hidden.
  const feral = simulateSpec('Druid', 'Feral', 'Night Elf', 'Alliance')

  // TBC substitutes a fixed internal weapon in cat form — 43.5-66.5 damage on a 1.0s swing, so 55
  // weapon DPS — and every cat ability reads that rather than the equipped item. Reading the equipped
  // weapon's dice meant a Feral druid's damage scaled off a staff the form never actually swings.
  expect(breakdownValue(feral.result, /Weapon damage/i)).toBeCloseTo(55, 1)

  // What the equipped weapon *does* give a Feral druid is Feral Attack Power, an explicit stat TBC
  // prints on druid weapons. It adds 1:1 into attack power, so its weight must land exactly on the
  // reference stat's 1.00 — anything else means the conversion picked up a stray multiplier.
  const feralWeights = calculateStatWeights(feral.character, feral.gear, feral.role)
  const feralApWeight = feralWeights.entries.find((entry) => entry.stat === 'feralAttackPower')
  expect(feralApWeight?.relative).toBeCloseTo(1, 2)

  // And it must not be offered to classes that can't shapeshift. For them it isn't an unmodeled
  // stat the sim might learn later, it's genuinely worthless, so it should not be probed at all.
  const fury = simulateSpec('Warrior', 'Fury', 'Human', 'Alliance')
  const furyWeights = calculateStatWeights(fury.character, fury.gear, fury.role)
  expect(furyWeights.entries.some((entry) => entry.stat === 'feralAttackPower')).toBe(false)
})

test('a both-weapons special halves its off-hand swing but not its flat bonus', async () => {
  // Mutilate and Stormstrike strike with each hand, and the engine used to treat the off-hand as a
  // straight mirror of the main hand. TBC halves the off-hand's weapon damage — including the attack
  // power folded into the swing window — while leaving the ability's flat bonus intact.
  const mutilate = getSignatureAbility('Rogue', 'Assassination')
  expect(mutilate?.scaling.hitsBothWeapons, 'Mutilate must still be flagged as striking both weapons').toBe(true)

  const dagger = getItemById('nathrezim-mindblade')
  expect(dagger?.weaponDamageMin, 'test needs a catalogued dagger with real weapon damage').toBeTruthy()
  if (!mutilate || !dagger) return

  const attackPower = 1200
  const mainHandOnly = computeSpecialDamagePerUse(mutilate, dagger, undefined, attackPower)
  const bothHands = computeSpecialDamagePerUse(mutilate, dagger, dagger, attackPower)
  const offHandContribution = bothHands - mainHandOnly

  // Identical weapons in both hands, so an unpenalised off-hand would contribute exactly as much as
  // the main hand. It must contribute strictly less.
  expect(offHandContribution).toBeLessThan(mainHandOnly)

  // Specifically: half the swing, plus the whole flat bonus.
  const flatBonus = mutilate.scaling.flatWeaponDamageBonus ?? 0
  const swing = averageSwingDamage(dagger, attackPower, mutilate.scaling.normalizedWeaponDamage === true)
  expect(offHandContribution).toBeCloseTo(swing * OFF_HAND_DAMAGE_PENALTY + flatBonus, 6)
  expect(mainHandOnly).toBeCloseTo(swing + flatBonus, 6)
})

test('the incoming attack table is ordered, and avoidance is what pushes crushing blows off it', async () => {
  // The engine spent a while summing these chances instead of resolving them in order, which let the
  // parts total more than a single swing can produce. These assertions are why that can't come back.
  const total = (table: { miss: number; dodge: number; parry: number; block: number; crit: number; crush: number; hit: number }) =>
    table.miss + table.dodge + table.parry + table.block + table.crit + table.crush + table.hit

  // An under-geared tank reaches the bottom of the table, so a crush lands on its full flat 15%.
  // Defense Rating cannot reduce that number directly — nothing can.
  const undergeared = buildIncomingAttackTable({
    missChance: 0.044,
    dodgeChance: 0.05,
    parryChance: 0.044,
    blockChance: 0.044,
    critChance: 0.056,
    crushChance: 0.15,
  })
  expect(undergeared.crush).toBeCloseTo(0.15, 10)
  expect(total(undergeared)).toBeCloseTo(1, 10)

  // Stack enough avoidance and the roll is exhausted before crushing blows are reached. This is the
  // only route to uncrushable in TBC, and it's why a Warrior could get there via Shield Block while
  // a Paladin or Druid could not.
  const uncrushable = buildIncomingAttackTable({
    missChance: 0.1,
    dodgeChance: 0.35,
    parryChance: 0.3,
    blockChance: 0.3,
    critChance: 0.056,
    crushChance: 0.15,
  })
  expect(uncrushable.crush).toBe(0)
  expect(uncrushable.crit).toBe(0)
  expect(uncrushable.hit).toBe(0)
  expect(total(uncrushable)).toBeCloseTo(1, 10)

  // The defender-side baseline must fall as the attacker out-levels the player. Reusing the
  // attacker-side formulas made it rise, handing the player the boss's own 14% parry.
  const equalLevel = buildDefenderAvoidanceBaseline(70)
  const raidBoss = buildDefenderAvoidanceBaseline(73)
  expect(equalLevel.parry).toBeCloseTo(0.05, 10)
  expect(raidBoss.parry).toBeCloseTo(0.044, 10)
  expect(raidBoss.parry).toBeLessThan(equalLevel.parry)
  expect(raidBoss.dodgeLevelPenalty).toBeCloseTo(-0.006, 10)

  // 5.6% raw boss crit is what makes 490 the uncrittable number: 0.056 / 0.0004 = 140 over the 350
  // a level 70 already has.
  expect(computeAttackerBaseCritChance(73)).toBeCloseTo(0.056, 10)
  expect(computeAttackerBaseCritChance(70)).toBeCloseTo(0.05, 10)
})

test('the item catalog and the raid data agree on where every drop comes from', async () => {
  // These two datasets were researched separately and drifted: six items named a boss or instance
  // that the raid data contradicted, which made BiS lists double as *wrong* acquisition plans. This
  // check is the reason that can't silently happen again.
  const raidById = new Map(sampleRaids.map((raid) => [raid.id, raid]))
  const disagreements: string[] = []

  for (const boss of sampleRaidBosses) {
    for (const loot of boss.loot) {
      if (!loot.itemId) continue

      const item = allItems.find((entry) => entry.id === loot.itemId)
      expect(item, `raid loot references unknown item "${loot.itemId}"`).toBeTruthy()
      if (!item) continue

      const raid = raidById.get(boss.raidId)
      expect(raid, `boss ${boss.name} references unknown raid "${boss.raidId}"`).toBeTruthy()
      if (!raid) continue

      // The catalog and the raid browser use different spellings of the same instance
      // ("Tempest Keep" vs "The Eye"), which is why the raid carries every alias it goes by.
      if (item.instance && !raid.instanceNames.includes(item.instance)) {
        disagreements.push(`${item.id}: catalog instance "${item.instance}" is not one of ${raid.name}'s names`)
      }

      // Only boss drops pin a boss. A tier token or trash drop legitimately doesn't.
      if (loot.dropType === 'Boss' && item.boss) {
        /*
         * **An item can drop from more than one encounter, and this used to assume it could not.**
         *
         * Earthsoul Leggings drops off Moroes *and* the Opera Event — Wowhead's own item page lists
         * both, 2,869 of 21,907 kills for Moroes and a separate count for the Big Bad Wolf. The
         * assumption held only because the hand-curated tables listed each item once; completing
         * Karazhan from the real drop data on 2026-09-13 surfaced it immediately.
         *
         * So the catalogue's single `boss` field has to be *one of* the encounters that drop it,
         * rather than the only one. That is still a real check — it catches a catalogue entry naming
         * an encounter the raid data has never associated with the item, which is the drift this
         * test was written for — without asserting something TBC does not do.
         */
        const dropsFromThisItem = sampleRaidBosses.filter((candidate) =>
          candidate.loot.some((row) => row.itemId === loot.itemId && row.dropType === 'Boss'),
        )
        if (!dropsFromThisItem.some((candidate) => candidate.name === item.boss)) {
          disagreements.push(
            `${item.id}: catalog boss "${item.boss}" is not among the encounters that drop it (${dropsFromThisItem
              .map((candidate) => candidate.name)
              .join(', ')})`,
          )
        }
      }
    }
  }

  expect(disagreements, `item catalog disagrees with raid data: ${disagreements.join(' | ')}`).toEqual([])

  /*
   * The falsification: an item genuinely on two tables, so the loosened rule above is not vacuous.
   * If this ever becomes a single entry, either the data lost a row or the game changed.
   */
  const multiDrop = sampleRaidBosses.filter((boss) =>
    boss.loot.some((row) => row.itemId === 'earthsoul-leggings' && row.dropType === 'Boss'),
  )
  expect(
    multiDrop.map((boss) => boss.name).sort(),
    'Earthsoul Leggings is on two encounters’ tables, which is why the check allows it',
  ).toEqual(['Moroes', 'Opera Event'])
})

test('racial traits apply to stats, and weapon-conditional ones follow the equipped weapon', async ({ page }) => {
  await openApp(page)

  // Default is a Human Fury Warrior. Human Sword Specialization is conditional on a sword, so equip
  // one explicitly — this used to lean on the default main hand happening to be a sword, which
  // stopped being true when the catalogue was re-ingested.
  // The traits list has been removed from the Character panel, so this now reads the racial where it
  // actually matters — the stat totals on the rail. That is the stronger assertion of the two
  // anyway: the old version could pass on a correct label while the stats went unchanged.
  await selectSlotItem(page, 'Main Hand', 'iblis-blade-of-the-fallen-seraph')

  const expertiseWithSword = readStatValue(await (await statRow(page, 'expertise')).innerText())
  expect(expertiseWithSword, 'Sword Specialization is +5 Expertise while a sword is equipped').toBeGreaterThan(0)

  // Swap to a non-sword main hand: the racial must switch off and the expertise must actually drop.
  // It has to be an axe, not the mace this once used — Humans get Mace Specialization too, so a mace
  // keeps expertise up and hides the very regression this assertion exists to catch.
  await selectSlotItem(page, 'Main Hand', 'crulshorukh-edge-of-chaos')
  expect(readStatValue(await (await statRow(page, 'expertise')).innerText())).toBeLessThan(expertiseWithSword)
})

test('changing race changes the racial list and the resulting stats', async ({ page }) => {
  await openApp(page)

  // Gnome's Expansive Mind is a flat +5% Intellect, so it should move Intellect for any class.
  await (await characterField(page, 'Race')).selectOption('Gnome')
  await (await characterField(page, 'Class')).selectOption('Mage')
  const gnomeIntellect = readStatValue(await (await statRow(page, 'intellect')).innerText())

  // Undead has no passive stat racial at all, so the same Mage should end up with less Intellect.
  // Asserted through the rail rather than a traits list, which no longer exists on this panel.
  await (await characterField(page, 'Faction')).selectOption('Horde')
  await (await characterField(page, 'Race')).selectOption('Undead')
  await (await characterField(page, 'Class')).selectOption('Mage')

  expect(readStatValue(await (await statRow(page, 'intellect')).innerText())).toBeLessThan(gnomeIntellect)
})

test('named build slots survive a character switch that would overwrite the autosave', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Build')
  await expect(page.getByTestId('build-slots-empty')).toBeVisible()

  // Set up a Fury Warrior and save it under a name.
  await expect(await characterField(page, 'Class')).toHaveValue('Warrior')
  await page.getByTestId('build-slot-name').fill('Fury main')
  await page.getByTestId('build-slot-save').click()
  await expect(page.getByTestId('build-status')).toContainText(/Saved as/i)
  await expect(page.getByTestId('build-slot-list')).toContainText('Fury main')

  // Switch to a completely different character. This is exactly what used to destroy the build,
  // because the autosave holds only one and overwrites it on every change.
  await (await characterField(page, 'Class')).selectOption('Mage')
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')

  // The named slot is untouched, and loading it restores the original character.
  await expect(page.getByTestId('build-slot-list')).toContainText('Fury main')
  await page.getByTestId('build-slot-load-Fury main').click()
  await expect(await characterField(page, 'Class')).toHaveValue('Warrior')
  await expect(await characterField(page, 'Specialization')).toHaveValue('Fury')

  // Slots persist across a reload, since they live in storage rather than component state. Neither
  // the section choice nor the planner sub-tab does — both are session state — so re-enter both
  // before looking for them.
  await page.reload()
  await page.getByTestId('section-planner').click()
  await completeCharacterCreation(page)
  await openPlannerView(page, 'Build')
  await expect(page.getByTestId('build-slot-list')).toContainText('Fury main')

  await page.getByTestId('build-slot-delete-Fury main').click()
  await expect(page.getByTestId('build-slots-empty')).toBeVisible()
})

test('Draenei get the hit racial matching their class, not both', async ({ page }) => {
  await openApp(page)
  await (await characterField(page, 'Race')).selectOption('Draenei')

  // Spell Hit is one of the rows the rail now hides for a physical spec, which is correct and is
  // exactly why this test has to open the full readout: the subject here is a Warrior's *spell* hit,
  // a number a Warrior has no normal reason to look at. The toggle is how you see it.
  await showAllStats(page)

  // Warriors get Heroic Presence (melee/ranged hit) and must NOT also get the caster version, so a
  // Draenei Warrior's spell hit stays where a non-Draenei's would be. Read off the rail: the traits
  // list this used to check is gone from the Character panel, and the stat totals were always the
  // real subject — granting both racials would show up here and nowhere else.
  await (await characterField(page, 'Class')).selectOption('Warrior')
  const warriorSpellHit = readStatValue(await (await statRow(page, 'spell-hit')).innerText())

  // Shamans get Inspiring Presence (spell hit) instead — the two are separate racials in TBC, and
  // granting both would hand every Draenei twice the hit they actually have.
  await (await characterField(page, 'Class')).selectOption('Shaman')
  expect(readStatValue(await (await statRow(page, 'spell-hit')).innerText())).toBeGreaterThan(warriorSpellHit)
})

test('every spec appears on a tier list, and a spec can hold two placements at once', () => {
  // The union across the three lists must be every spec the app knows. A spec missing from all three
  // would render as a silent gap in the view with no explanation, and the ingest asserts the same
  // thing at generation time — this pins it against the committed data.
  const known = tbcClasses.flatMap((entry) => entry.specs.map((spec) => `${entry.className}|${spec}`))
  const placed = new Set(
    specTierLists.flatMap((list) => list.tiers.flatMap((tier) => tier.placements.map((p) => `${p.className}|${p.spec}`))),
  )
  expect([...known].filter((key) => !placed.has(key)), 'every spec should be ranked somewhere').toEqual([])

  // Every placement has to name a spec the app actually has. A Wowhead rename would otherwise write
  // a spec nothing can select into the domain.
  for (const list of specTierLists) {
    for (const tier of list.tiers) {
      for (const placement of tier.placements) {
        const definition = tbcClasses.find((entry) => entry.className === placement.className)
        expect(definition, `${placement.slug} names an unknown class`).toBeTruthy()
        expect(definition?.specs, `${placement.slug} names a spec ${placement.className} does not have`).toContain(placement.spec)
      }
    }
  }

  // The reason placements are keyed by (role, spec) rather than by spec. Feral Druid is a mediocre
  // damage spec and the best tank in the phase; collapsing the two axes would force one of those two
  // true statements to be discarded.
  const feral = getPlacementsForSpec('Druid', 'Feral')
  expect(feral.map((p) => `${p.role} ${p.label}`).sort()).toEqual(['DPS C', 'Tank S'])

  // Discipline Priest is the parser's trap: its badge sits inside a link whose hash reads
  // "holy-priest", because Wowhead publishes one shared Priest healing guide. Reading the hash rather
  // than the badge would file it under Holy and lose the spec entirely.
  expect(getPlacementsForSpec('Priest', 'Discipline').map((p) => `${p.role} ${p.label}`)).toEqual(['Healer B'])
  expect(getPlacementsForSpec('Priest', 'Holy').map((p) => `${p.role} ${p.label}`)).toEqual(['Healer S'])

  // All three lists are Phase 2, which is what the rest of the app targets. The ingest refuses to
  // write a page whose title says otherwise, so this catches data swapped in by other means.
  for (const list of specTierLists) {
    expect(list.phase, `${list.role} list should be Phase 2`).toBe(2)
    expect(list.sourceUrl, `${list.role} list should cite its source page`).toMatch(/^https:\/\/www\.wowhead\.com\/tbc\/guide\//)
  }
})

test('the tier list view shows all three lists and marks the current spec on every list it appears on', async ({ page }) => {
  await openApp(page)

  // Feral Druid is the spec worth driving this with: it is the only one on two lists. Race first —
  // the class list is filtered by race and the default Human cannot be a Druid, which is the app
  // enforcing real TBC legality rather than anything going wrong.
  await (await characterField(page, 'Race')).selectOption('Night Elf')
  await (await characterField(page, 'Class')).selectOption('Druid')
  await (await characterField(page, 'Specialization')).selectOption('Feral')
  await page.getByRole('button', { name: 'Spec Tier Lists', exact: true }).click()

  await expect(page.getByRole('region', { name: 'DPS tier list' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Healer tier list' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Tank tier list' })).toBeVisible()

  // Marked twice, at two different tiers, which is the whole point of the (role, spec) keying.
  const marked = page.locator('.tier-tile[data-current]')
  await expect(marked).toHaveCount(2)
  await expect(page.getByRole('region', { name: 'DPS tier list' }).locator('.tier-row[data-depth="3"] .tier-tile[data-current]')).toHaveCount(1)
  await expect(page.getByRole('region', { name: 'Tank tier list' }).locator('.tier-row[data-depth="0"] .tier-tile[data-current]')).toHaveCount(1)

  // Named in words, not signalled by the accent alone: a "You" tag on the tile, and "your spec" in its
  // name, since a colour-only mark would fail SC 1.4.1.
  await expect(marked.first().locator('.tier-you')).toHaveText('You')
  await expect(marked.first()).toHaveAccessibleName(/, your spec$/)

})

test('no spec is marked on the tier lists until a character has been chosen', async ({ page }) => {
  // Highlighting the default Fury Warrior for someone who never picked it would answer "where do I
  // stand" with a spec they never named — the same class of invention this project keeps undoing.
  //
  // This is its own test rather than a reload at the end of the previous one, because a reload does
  // not reproduce the condition: the planner autosaves, and App treats a *restored* build as a
  // deliberate choice on purpose, so coming back to a saved character marks it and should. The state
  // being asserted here is genuinely "storage is empty", which is only true at the start of a test.
  await page.goto('/')
  await page.getByTestId('section-tierlists').click()

  await expect(page.getByRole('region', { name: 'DPS tier list' })).toBeVisible()
  await expect(page.locator('.tier-tile[data-current]')).toHaveCount(0)
  await expect(page.locator('.tier-you')).toHaveCount(0)
})

test('tier letters stay out of the item quality palette', async ({ page }) => {
  await openApp(page, 'tierlists')

  /*
   * Wowhead draws S in q5 orange, A in q4 purple and B in q3 blue. This app spends quality colour on
   * exactly one thing — "this item is epic" — and borrowing it to mean "this spec is strong" would
   * make the loudest colour on the page ambiguous. Rank reads through ink weight instead, so every
   * tier letter has to stay neutral.
   *
   * **This asserted `r === g && g === b` until the 2026-09-11 retheme, and that check was the old
   * palette's definition of neutral rather than the requirement.** Every neutral in the app now
   * carries a deliberate hue bias — cool for Alliance, warm for Horde — which is what makes brass
   * read as metal against them rather than as yellow. `--text` is rgb(205, 210, 214): nine points of
   * spread, unmistakably grey, and it failed an exact-equality check.
   *
   * So the check measures saturation, which is what "neutral" actually meant. The bound is 0.20 and
   * the gap it has to police is not close: the four quality colours measure 0.79 to 1.00, and the
   * app's most saturated neutral is Horde's --text-dim at 0.14. A tier letter painted any quality
   * colour still fails this, which is the only thing the test was ever for.
   */
  const letters = page.getByRole('region', { name: 'DPS tier list' }).locator('.tier-letter')
  await expect(letters).toHaveCount(5)

  const NEUTRAL_MAX = 0.2
  for (const color of await letters.evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).color))) {
    const [r, g, b] = color.match(/\d+/g)!.slice(0, 3).map(Number)
    const saturation = Math.max(r, g, b) === 0 ? 0 : (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b)
    expect(
      saturation,
      `tier letter drawn in ${color}, saturation ${saturation.toFixed(2)} — that reads as a hue, not a neutral`,
    ).toBeLessThan(NEUTRAL_MAX)
  }

  /*
   * And the bound is checked against the thing it is protecting, rather than trusted. If a quality
   * colour ever drifted under 0.20 the assertion above would stop meaning anything, and it would do
   * so silently.
   */
  for (const [name, hex] of [
    ['uncommon', '#1eff00'],
    ['rare', '#0070dd'],
    ['epic', '#a335ee'],
    ['legendary', '#ff8000'],
  ] as const) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const saturation = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b)
    expect(saturation, `${name} must stay well clear of the neutral bound`).toBeGreaterThan(NEUTRAL_MAX)
  }

  // And the ramp has to actually distinguish all five tiers. Since the 2026-10-12 board the letter's
  // box carries the rank with its ink: the top tier boldest, each step lighter, the bottom two dashed
  // and dotted. Without the last step, C and D would draw identically.
  const steps = await page
    .getByRole('region', { name: 'DPS tier list' })
    .locator('.tier-row')
    .evaluateAll((rows) =>
      rows.map((row) => {
        const box = getComputedStyle(row.querySelector('.tier-letter')!)
        return `${box.color}|${box.borderTopColor}|${box.borderTopStyle}|${box.borderTopWidth}`
      }),
    )
  expect(new Set(steps).size, 'each tier should be visually distinct from the others').toBe(5)
})

test('every catalogued item with a real item id resolves to a vendored icon file', () => {
  // Two halves, and both matter. The mapping is generated from MIT-licensed upstream data, but the
  // artwork is vendored by a separate script — so a name that maps to no file on disk is the exact
  // failure mode of vendoring, and it would render as an empty frame rather than an error.
  const missingName: string[] = []
  const missingFile: string[] = []
  const seen = new Set<string>()

  for (const item of allItems) {
    if (!item.wowItemId) continue
    const icon = getIconName(item.wowItemId)
    if (!icon) {
      missingName.push(`${item.id} (${item.wowItemId})`)
      continue
    }
    if (seen.has(icon)) continue
    seen.add(icon)
    if (!existsSync(resolve(process.cwd(), 'public/icons', `${icon}.jpg`))) missingFile.push(icon)
  }

  expect(missingName, 'every catalogued item with a wowItemId should have an icon name').toEqual([])
  expect(missingFile, 'every icon name in use should have a vendored file behind it').toEqual([])

  // Items share artwork heavily, which is the whole reason vendoring is ~2 MB rather than tens of
  // megabytes. If this ever inverts, the vendoring decision deserves revisiting.
  expect(seen.size).toBeLessThan(allItems.length / 2)

  /*
   * These used to read `toBe(1238)` and `toBe(4741)`, and both broke the moment raid loot icons were
   * added — legitimately, since the mapping had genuinely grown. A written-down count pins the size
   * of the data rather than any property of it, which is the defect this repo already names about
   * counts in prose; it just happened to be wearing a test.
   *
   * What is worth asserting is that the **published counts describe the file they ship in**. A stale
   * `mappedCount` is a real failure — it is what the panel would quote — and it cannot be caught by
   * comparing against a number someone typed.
   */
  const iconNames = allItems.map((item) => item.wowItemId).filter((id): id is number => Boolean(id)).map((id) => getIconName(id))
  expect(mappedIconCount, 'the published mapping covers at least every catalogued item').toBeGreaterThanOrEqual(
    new Set(allItems.filter((item) => item.wowItemId).map((item) => item.wowItemId)).size,
  )
  expect(distinctIconCount, 'and the distinct count is not larger than the mapping it summarises').toBeLessThanOrEqual(mappedIconCount)
  expect(new Set(iconNames.filter(Boolean)).size, 'the catalogue alone accounts for most of the distinct icons').toBeLessThanOrEqual(
    distinctIconCount,
  )
})

test('the gear list renders real item icons rather than the placeholder glyphs', async ({ page }) => {
  await openApp(page)
  await equipDefaultGear(page)

  // The frames were always sized to the icon that would replace the two-letter glyph, so this is the
  // assertion that the swap actually happened rather than the glyph still being there.
  const icons = page.locator('.gear-row-icon img.item-icon')
  expect(await icons.count(), 'every visible slot should carry an icon').toBeGreaterThan(10)

  // One fallback is expected and correct: the default Fury Warrior wields a two-hander, so the off
  // hand holds EMPTY_OFF_HAND, which has no item id and therefore no icon. Asserting zero would be
  // asserting that an empty slot draws artwork.
  const fallbacks = page.locator('.gear-row-icon .item-icon-fallback')
  const emptySlots = await page
    .locator('.gear-row')
    .filter({ hasText: 'empty' })
    .count()
  expect(await fallbacks.count(), 'only genuinely empty slots may fall back to a glyph').toBe(emptySlots)

  // Present in the DOM is not the same as loaded. A wrong path 404s and still renders an <img>.
  /*
   * Gear arrives mid-test now rather than at mount, so the icons begin loading the moment the import
   * lands and this assertion would otherwise race them. Waiting for every image to report complete is
   * what separates "the file is missing" from "the file had not arrived yet" — the suite reported
   * twelve perfectly valid icons as broken before this, and only when run alongside everything else.
   */
  await expect.poll(async () => icons.evaluateAll((nodes) => nodes.every((n) => (n as HTMLImageElement).complete))).toBe(true)

  // Reports the filenames rather than a count: a bare  tells you an icon is missing and
  // leaves you to find out which of nineteen it was.
  const broken = await icons.evaluateAll((nodes) =>
    nodes
      .filter((n) => !(n as HTMLImageElement).complete || (n as HTMLImageElement).naturalWidth === 0)
      .map((n) => n.getAttribute('src')),
  )
  expect(broken, 'no icon should fail to load').toEqual([])

  // Wowhead's "large" is 56x56, and the frames are 40-44px. Downscaling is deliberate; if this ever
  // reports 36 the fetch script has quietly switched to "medium" and the paperdoll is upscaling.
  const naturalWidths = await icons.evaluateAll((nodes) => [...new Set(nodes.map((n) => (n as HTMLImageElement).naturalWidth))])
  expect(naturalWidths).toEqual([56])

  // The slot an icon lands in has to match the item in it — a mapping keyed on the wrong id would
  // still load 19 perfectly valid images.
  const headSrc = await page
    .getByRole('button', { name: 'Head slot', exact: true })
    .locator('img.item-icon')
    .getAttribute('src')
  const headItem = getItemById(defaultGear.Head.item.id)
  expect(headSrc).toContain(getIconName(headItem?.wowItemId))
})

test('a raid loot row with no catalogued item still renders a frame', async ({ page }) => {
  await openApp(page, 'raids')
  await page.getByTestId('raid-pick-karazhan').click()

  // 124 of the 272 raid loot entries across all five raids name an item the catalogue does not carry,
  // which predates icons entirely. Real icons make the gap visible rather than causing it, and the
  // empty quality frame is what keeps an unresolved row from collapsing. Not pinned to an exact count:
  // supplementing the catalogue should lower it, and this test should track the frame working, not
  // the size of the backlog. Every page of the journal is walked, since it shows one boss at a time.
  const pages = page.getByRole('navigation', { name: 'Karazhan: bosses' }).getByRole('button')
  let rows = 0
  let frames = 0
  let icons = 0
  for (let index = 1; index < (await pages.count()); index += 1) {
    await pages.nth(index).click()
    const loot = page.getByTestId('journal-page').locator('.journal-item')
    rows += await loot.count()
    frames += await loot.locator('.loot-icon').count()
    icons += await loot.locator('.loot-icon img').count()
  }
  expect(rows).toBeGreaterThan(0)
  expect(frames, 'every loot row gets exactly one frame').toBe(rows)
  expect(icons, 'the catalogued ones should show real art').toBeGreaterThan(0)
})

test('no spec can equip, default to, or be upgraded into an unobtainable item', () => {
  // The bug this pins: getDefaultItemForSlot picks by highest item level, and Kael'thas's encounter
  // weapons sit at ilvl 175 — the only items at that level in a 4,505-item catalogue, eleven above
  // Sunwell, which is the highest obtainable gear in all of TBC. Before they were excluded, all 27
  // specs opened holding one, so every stat total and every simulation in the app started from a
  // weapon that cannot be held.
  for (const entry of unobtainableItems) {
    const item = allItems.find((candidate) => candidate.wowItemId === entry.wowItemId)
    // Still present as data on purpose — raid loot and provenance may name these. Only equipping is
    // barred, which is why this asserts the item exists AND that no character is offered it.
    expect(item, `${entry.name} should still be in the catalogue as data`).toBeTruthy()
    if (item) expect(isObtainable(item), `${entry.name}: ${entry.why}`).toBe(false)
  }

  /*
   * **Collected and asserted once, which took this test from 2.8 minutes to under a second.**
   *
   * The sweep is 27 specs across every slot, which reaches 65,566 gear options. Calling `expect` on
   * each cost about 2.5ms — the domain work underneath it all runs in 115ms — so the assertion
   * machinery *was* the test's runtime. Three minutes of silence in the middle of a suite reads as a
   * hang, and a session already killed a healthy run because of it.
   *
   * Nothing is checked less closely. Every offender is still named, and gathering them all reports
   * the full set rather than stopping at the first, which is strictly more useful when it fires.
   */
  const offered: string[] = []
  for (const definition of tbcClasses) {
    for (const spec of definition.specs) {
      for (const slot of gearSlots) {
        for (const option of getItemsForSlotAndCharacter(slot, definition.className, spec)) {
          if (option.wowItemId !== undefined && unobtainableWowItemIds.has(option.wowItemId)) {
            offered.push(`${definition.className} ${spec} is offered "${option.name}" in ${slot}`)
          }
        }
      }
    }
  }
  expect(offered, 'no spec is offered an item nobody can acquire').toEqual([])

  // And the starting set, which is built before any character exists and so never passes through
  // isItemAllowedForCharacter — the exact hole that put encounter weapons in every default loadout.
  const unobtainableDefaults = Object.entries(defaultGear)
    .filter(([, equipped]) => !isObtainable(equipped.item))
    .map(([slot, equipped]) => `default ${slot} is "${equipped.item.name}"`)
  expect(unobtainableDefaults, 'the starting set is obtainable').toEqual([])
})

test('the planner never offers gear whose stats were invented', () => {
  /*
   * **This assertion replaced a disclosure test, because the thing being disclosed is gone.**
   *
   * The catalogue used to carry 26 entries with no ingested counterpart — one placeholder per gear
   * slot, left over from the Phase 1 prototype: Girdle of Testing, Cloak of Practice, Prototype
   * Adventurer Helm. Their stats were invented, they were equippable, and until 2026-09-05 the
   * upgrade finder reported comparisons against them as "sourced".
   *
   * 23 were deleted once it was established that nothing referenced them, no visible slot emptied
   * and the default loadout did not touch them. Blessed Book of Nagrand was real all along and got
   * sourced through the supplement instead — its id sat between two that were already there.
   *
   * So the honest guard is no longer "the warning still fires somewhere". It is that **no item a
   * player can reach has invented stats at all**, which is a stronger claim and the one worth
   * defending.
   */
  const reachable: string[] = []
  for (const definition of tbcClasses) {
    for (const spec of definition.specs) {
      for (const slot of getVisibleGearSlotsForSpec(definition.className, spec)) {
        for (const option of getItemsForSlotAndCharacter(slot, definition.className, spec)) {
          if (option.statsEstimated) reachable.push(`${definition.className} ${spec} ${slot}: ${option.name}`)
        }
      }
    }
  }
  expect(reachable, 'no reachable item has invented stats').toEqual([])

  /*
   * **The mechanism stays, and so does the field**, because the next hand-written entry that fails to
   * match an ingested row will be marked by the same merge step. What is asserted is that the
   * remainder are not gear: the two that survive are the "None" options for slots a class cannot
   * fill, which carry no stats because they represent an empty slot rather than an invented item.
   */
  const stillEstimated = allItems.filter((item) => item.statsEstimated)
  expect(stillEstimated.every((item) => item.name.startsWith('No ')), 'only the empty-slot options remain').toBe(true)
})

test('every raid loot entry that names a catalogued item is linked to it', () => {
  // The raid data was written when the catalogue held 230 hand-written items. It now holds 4,560
  // ingested ones, so 85 entries named an item that was present while still carrying no itemId and a
  // note reading "not yet in the item catalog" — false, and visible as a "??" frame where an icon
  // should be. tools/ingest/link-raid-loot.mjs closed that gap; this stops it reopening as the
  // catalogue keeps growing.
  const catalogueIdsByName = new Map<string, string[]>()
  for (const item of allItems) {
    const key = item.name.toLowerCase()
    catalogueIdsByName.set(key, [...(catalogueIdsByName.get(key) ?? []), item.id])
  }

  const unlinked: string[] = []
  const staleNotes: string[] = []

  for (const raid of sampleRaids) {
    const bosses = sampleRaidBosses.filter((boss) => boss.raidId === raid.id)
    for (const entry of [...bosses.flatMap((boss) => boss.loot), ...(raid.notableTrashLoot ?? [])]) {
      const matches = catalogueIdsByName.get(entry.name.toLowerCase())

      // An entry whose name resolves to exactly one catalogue item must say so. More than one is
      // left alone on purpose — choosing between them would be a guess.
      if (!entry.itemId && matches?.length === 1) unlinked.push(`${raid.name}: "${entry.name}" -> ${matches[0]}`)

      // And nothing that IS linked may still claim to be missing from the catalogue.
      if (entry.itemId && /not (?:yet )?in the item catalog/i.test(entry.notes ?? '')) {
        staleNotes.push(`${raid.name}: "${entry.name}"`)
      }
    }
  }

  expect(unlinked, 'these loot entries name a catalogued item but carry no itemId').toEqual([])
  expect(staleNotes, 'these are linked but still say they are not in the catalogue').toEqual([])

  const stillUnresolved = sampleRaids.flatMap((raid) => {
    const bosses = sampleRaidBosses.filter((boss) => boss.raidId === raid.id)
    return [...bosses.flatMap((boss) => boss.loot), ...(raid.notableTrashLoot ?? [])].filter((entry) => !entry.itemId)
  })

  /*
   * **What the unresolved entries are, rather than how many there are.**
   *
   * This was `toBeLessThan(60)` and it broke the day the loot tables were completed from Wowhead's
   * real drop data — 272 rows became 467, and the unresolved tail grew with them to 123. The ceiling
   * was measuring the size of the dataset, not its health, so it failed on an improvement.
   *
   * The thing actually worth protecting is that nothing *equippable* goes unlinked: the gear
   * catalogue holds gear, so a piece of gear with no `itemId` means a real join failure, while a
   * recipe or a tier token having none is simply what those are. Classifying each one says that
   * directly and keeps saying it however far the tables grow.
   */
  const RECIPE = /^(Formula|Pattern|Plans|Schematic|Design|Recipe):/
  const TIER_TOKEN = /of the (Fallen|Vanquished) (Champion|Defender|Hero|Protector|Conqueror)$/
  /** Quest items, crafting reagents and mounts an encounter hands out. None of these is gear. */
  const NOT_GEAR = new Set([
    'Blazing Signet',
    'Earthen Signet',
    "Magtheridon's Head",
    "Pit Lord's Satchel",
    'Nether Vortex',
    'Scroll of the Maelstrom',
    "Vashj's Vial Remnant",
    'Ashes of Al’ar',
    "Ashes of Al'ar",
    'Scroll of the Sun',
    'Verdant Sphere',
    "Fiery Warhorse's Reins",
  ])

  const unexplained = stillUnresolved
    .filter((entry) => !RECIPE.test(entry.name) && !TIER_TOKEN.test(entry.name) && !NOT_GEAR.has(entry.name))
    .map((entry) => entry.name)
  expect(
    [...new Set(unexplained)],
    'an unlinked loot row must be a recipe, a tier token, or a named non-gear item — anything else is a real join failure',
  ).toEqual([])

  // And every one still has to say why it has no stats, because a blank stat line otherwise reads
  // as "this item has none".
  for (const entry of stillUnresolved) {
    expect(entry.notes, `"${entry.name}" is unresolved and should say why`).toBeTruthy()
  }

  /*
   * The falsification: this would pass just as well over an empty list. The tables are complete now,
   * so the resolved majority is the number worth pinning as a floor.
   */
  const allRows = sampleRaids.flatMap((raid) => {
    const bosses = sampleRaidBosses.filter((boss) => boss.raidId === raid.id)
    return [...bosses.flatMap((boss) => boss.loot), ...(raid.notableTrashLoot ?? [])]
  })
  expect(allRows.length, 'every raid loot table is the full one, not a curated sample').toBeGreaterThan(450)
  expect(
    allRows.filter((entry) => entry.itemId).length,
    'and most rows resolve to a catalogued item',
  ).toBeGreaterThan(330)
})

test('all nine classes have three ingested talent trees, and every icon is vendored', () => {
  // Warrior was built end to end first to prove the parser; the other eight then came from the same
  // payload with no parser change, only tree ids. This asserts the set is complete and well-formed
  // rather than trusting that a nine-way re-run did what it looked like it did.
  expect([...classesWithTalents].sort()).toEqual([...tbcClasses.map((entry) => entry.className)].sort())

  let total = 0
  for (const definition of tbcClasses) {
    const data = getTalentData(definition.className)
    expect(data, `${definition.className} should have talent data`).toBeTruthy()
    if (!data) continue

    // Three trees, and their specs must be the app's spec names — not the payload's internal ones.
    // Six of the 27 trees are labelled differently at source (Paladin "Combat" is Retribution,
    // Warlock "Curses" is Affliction, "Summoning" is Demonology, Shaman "ElementalCombat",
    // Druid "FeralCombat", Hunter "BeastMastery"), so this is the check that the mapping held.
    expect(data.trees).toHaveLength(3)
    expect([...data.trees.map((tree) => tree.spec)].sort()).toEqual([...definition.specs].sort())

    for (const tree of data.trees) {
      expect(tree.talents.length, `${definition.className} ${tree.spec} should have talents`).toBeGreaterThan(15)
      for (const talent of tree.talents) {
        expect(talent.name, `a ${definition.className} talent has no name`).toBeTruthy()
        expect(talent.rankDescriptions.length, `${talent.name} should describe each rank`).toBe(talent.maxRank)
        // The whole point of the icon pass: a slug with no file behind it renders an empty box.
        expect(
          existsSync(resolve(process.cwd(), 'public/icons', `${talent.icon}.jpg`)),
          `${definition.className} "${talent.name}" wants icon ${talent.icon}, which is not vendored`,
        ).toBe(true)
        total += 1
      }
    }
  }

  expect(total, 'talents across all nine classes').toBe(579)

  // Talents share a lot of art with items, which is why adding 426 talent icons only cost 171 files.
  expect(talentIconNames.length).toBeLessThan(total)
})

test('the talent tree renders real icons for a class other than the one built first', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Talents')

  // Night Elf Druid: a class that did not exist in this panel until the nine-way ingest, and whose
  // trees are the ones the payload labels "FeralCombat".
  await (await characterField(page, 'Race')).selectOption('Night Elf')
  await (await characterField(page, 'Class')).selectOption('Druid')

  await expect(page.getByRole('region', { name: 'Balance talents' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Feral talents' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Restoration talents' })).toBeVisible()
  await expect(page.getByTestId('talents-unavailable')).toHaveCount(0)

  const icons = page.locator('.talent-icon')
  expect(await icons.count(), 'every talent cell should carry an icon').toBeGreaterThan(50)

  // Lazy by design — three trees of ~62 talents run well past the fold. That means "not loaded yet"
  // is the correct state for most of them, so asking whether they are all loaded races the viewport
  // rather than testing anything. Pin the laziness, then force the whole set to load and require
  // every URL to resolve; that is the invariant worth having, and it covers icons no scroll reaches.
  expect(await icons.first().getAttribute('loading')).toBe('lazy')

  const broken = await icons.evaluateAll(async (nodes) => {
    await Promise.all(
      nodes.map((node) => {
        const image = node as HTMLImageElement
        image.loading = 'eager'
        const source = image.src
        image.src = ''
        image.src = source
        return image.decode().catch(() => undefined)
      }),
    )
    return nodes
      .filter((n) => !(n as HTMLImageElement).complete || (n as HTMLImageElement).naturalWidth === 0)
      .map((n) => (n as HTMLImageElement).getAttribute('src'))
  })
  expect(broken, 'no talent icon should fail to load').toEqual([])

  // Decorative: the button already names the talent and its rank, so an alt here would make a screen
  // reader say the name twice.
  expect(await icons.first().getAttribute('alt')).toBe('')
})

test('the planner shows one panel at a time instead of a single long column', async ({ page }) => {
  await openApp(page)

  // Stacked, these four came to about 15 screen-heights, and two of them were 85% of it: the ranked
  // list at 59% and the talent trees at 26%. Reaching Build meant scrolling past 19 gear slots and
  // three talent trees.
  const nav = page.getByRole('navigation', { name: 'Planner sections' })
  await expect(nav).toBeVisible()
  await expect(nav.getByRole('button')).toHaveText(['Gear', 'Compare', 'Talents', 'Buffs', 'Ranked Gear', 'Build'])

  // Gear is where you land, so the many gear-only tests need no navigation at all.
  await expect(page.getByRole('region', { name: 'Gear', exact: true })).toBeVisible()
  await expect(page.getByTestId('bis-panel')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Talents', exact: true })).toHaveCount(0)

  // Each view renders its own panel and *only* its own — the point is the other three are not in the
  // document, not merely scrolled past.
  const views = [
    { view: 'Compare' as const, present: page.getByRole('region', { name: 'Compare with what you wear' }), absent: page.getByRole('region', { name: 'Gear', exact: true }) },
    { view: 'Talents' as const, present: page.getByRole('region', { name: 'Talents', exact: true }), absent: page.getByRole('region', { name: 'Compare with what you wear' }) },
    { view: 'Buffs' as const, present: page.getByTestId('buffs-panel'), absent: page.getByRole('region', { name: 'Talents', exact: true }) },
    { view: 'Ranked Gear' as const, present: page.getByTestId('bis-panel'), absent: page.getByTestId('buffs-panel') },
    // The Build panel's region, not its export textarea — that lives inside a collapsed <details>,
    // so it is legitimately hidden until you open it. `exact` because "Saved builds" is a region
    // too, and Playwright's name option matches substrings by default.
    { view: 'Build' as const, present: page.getByRole('region', { name: 'Build', exact: true }), absent: page.getByTestId('bis-panel') },
    { view: 'Gear' as const, present: page.getByRole('region', { name: 'Gear', exact: true }), absent: page.getByRole('region', { name: 'Build', exact: true }) },
  ]
  for (const { view, present, absent } of views) {
    await openPlannerView(page, view)
    await expect(present, `${view} should render its own panel`).toBeVisible()
    await expect(absent, `${view} should not render the previous panel`).toHaveCount(0)
  }

  // The rail is what makes splitting these affordable: the stat totals stay on screen throughout, so
  // moving between the four does not cost you the numbers you were reading.
  for (const view of ['Gear', 'Compare', 'Talents', 'Buffs', 'Ranked Gear', 'Build'] as const) {
    await openPlannerView(page, view)
    await expect(page.getByRole('region', { name: 'Stats' }), `the stat rail should survive ${view}`).toBeVisible()
  }
})

test('the stat table hides rows the spec cannot use, and the toggle brings them back', async ({ page }) => {
  await openApp(page)
  // Opened here rather than through `statRow`, because this test asks about rows that are *absent*
  // and the helper would read that as "collapsed" and press the toggle, closing what it opened.
  await page.getByTestId('stat-bar-toggle').click()

  // A Fury Warrior was shown all 26 rows, of which roughly half carried nothing: the entire Spell
  // group, Feral attack power, and six defensive rows reading 0. Healing Power 411 on a Warrior is
  // the worst of them — it reads as a bug rather than as an irrelevant row.
  const rows = page.locator('.stat-row')
  const before = await rows.count()
  expect(before).toBeLessThan(15)

  await expect(page.getByTestId('stat-healing-power')).toHaveCount(0)
  await expect(page.getByTestId('stat-feral-ap')).toHaveCount(0)
  await expect(page.getByTestId('stat-ranged-ap')).toHaveCount(0)
  await expect(page.getByTestId('stat-spell-power')).toHaveCount(0)
  // Attributes and Armor are never hidden — the in-game character sheet shows them to every class.
  await expect(page.getByTestId('stat-strength')).toBeVisible()
  await expect(page.getByTestId('stat-armor')).toBeVisible()
  // And what a Fury Warrior does read stays.
  await expect(page.getByTestId('stat-attack-power')).toBeVisible()
  await expect(page.getByTestId('stat-expertise')).toBeVisible()

  // Nothing is deleted, only defaulted away. This is the escape hatch for any spec where the
  // relevance call is arguable — Enhancement Shaman does get something from spell power.
  const toggle = page.getByTestId('stat-show-all')
  await expect(toggle).toContainText(`Show ${26 - before} more`)
  await toggle.click()
  await expect(rows).toHaveCount(26)
  await expect(page.getByTestId('stat-healing-power')).toBeVisible()

  await toggle.click()
  await expect(rows).toHaveCount(before)
})

test('stat relevance follows the role, with the carve-outs it claims', () => {
  // Pinned against the domain rather than the DOM so all 27 specs are covered rather than the few a
  // browser test can afford to click through.
  const rowsFor = (className: TbcClass, spec: TbcSpec) =>
    relevantStats(
      statLabels.map(([key]) => key),
      getRoleForSpec(className, spec),
      className,
      spec,
    )

  // Every spec keeps the five attributes and armor, and every spec loses something.
  for (const definition of tbcClasses) {
    for (const spec of definition.specs) {
      const rows = rowsFor(definition.className, spec)
      for (const always of ['strength', 'agility', 'stamina', 'intellect', 'spirit', 'armor'] as const) {
        expect(rows, `${definition.className} ${spec} should always show ${always}`).toContain(always)
      }
      expect(rows.length, `${definition.className} ${spec} should hide something`).toBeLessThan(statLabels.length)
    }
  }

  // Physical DPS drops the spell group; casters and healers drop the physical one.
  expect(rowsFor('Warrior', 'Fury')).not.toContain('spellPower')
  expect(rowsFor('Mage', 'Arcane')).not.toContain('attackPower')
  expect(rowsFor('Priest', 'Holy')).not.toContain('attackPower')

  // Healing power is a healer's row. On a Shadow Priest it is the same noise it is on a Warrior.
  expect(rowsFor('Priest', 'Holy')).toContain('healingPower')
  expect(rowsFor('Priest', 'Shadow')).not.toContain('healingPower')
  expect(rowsFor('Warrior', 'Fury')).not.toContain('healingPower')

  // Feral AP only exists in Druid forms; ranged AP only drives damage for a Hunter.
  expect(rowsFor('Druid', 'Feral')).toContain('feralAttackPower')
  expect(rowsFor('Druid', 'Balance')).not.toContain('feralAttackPower')
  expect(rowsFor('Hunter', 'Survival')).toContain('rangedAttackPower')
  expect(rowsFor('Rogue', 'Combat')).not.toContain('rangedAttackPower')

  // A tank is the one role that both swings and is hit, so it is the only one keeping two groups.
  expect(rowsFor('Warrior', 'Protection')).toContain('defenseRating')
  expect(rowsFor('Warrior', 'Protection')).toContain('attackPower')
  expect(rowsFor('Warrior', 'Fury')).not.toContain('defenseRating')
  expect(rowsFor('Paladin', 'Protection')).toContain('blockValue')
})

test('rage income follows the sourced formula, including the parts that are easy to get wrong', () => {
  // Constants read off wowsims/tbc sim/core/rage.go at the pinned commit, not from memory.
  expect(RAGE_CONVERSION_FACTOR).toBe(274.7)
  expect(RAGE_PER_POINT_OF_DAMAGE).toBeCloseTo(3.75 / 274.7, 10)
  expect(MAIN_HAND_HIT_FACTOR).toBe(3.5 / 2)
  expect(OFF_HAND_HIT_FACTOR).toBe(1.75 / 2)

  const base = {
    damagePerLandedSwing: 400,
    swingsPerSecond: 1 / 2.6,
    baseSwingSpeed: 2.6,
    isOffHand: false,
    glanceMultiplier: 0.75,
  }
  const allHits = { miss: 0, dodge: 0, parry: 0, glance: 0, block: 0, crit: 0, hit: 1 }

  // A clean hit: damage*3.75/274.7 + 1.75*2.6.
  expect(rageFromOneSwing({ ...base, outcomes: allHits })).toBeCloseTo(400 * (3.75 / 274.7) + 1.75 * 2.6, 6)

  // A miss generates nothing whatsoever — not even the swing-speed term.
  expect(rageFromOneSwing({ ...base, outcomes: { ...allHits, hit: 0, miss: 1 } })).toBe(0)

  // A dodge still pays out, on the damage the swing WOULD have done. This is the detail a
  // from-memory implementation drops, and it is worth real rage over a fight.
  const dodged = rageFromOneSwing({ ...base, outcomes: { ...allHits, hit: 0, dodge: 1 } })
  expect(dodged).toBeCloseTo(rageFromOneSwing({ ...base, outcomes: allHits }), 6)

  // A crit doubles the hit-factor term but is otherwise the 2x damage it already is.
  const crit = rageFromOneSwing({ ...base, outcomes: { ...allHits, hit: 0, crit: 1 } })
  expect(crit).toBeCloseTo(400 * 2 * (3.75 / 274.7) + 1.75 * 2.6 * 2, 6)

  // The off-hand factor is half the main hand's, and nothing else differs.
  const offHand = rageFromOneSwing({ ...base, isOffHand: true, outcomes: allHits })
  expect(offHand).toBeCloseTo(400 * (3.75 / 274.7) + 0.875 * 2.6, 6)

  // Haste is not part of the swing-speed term: it raises income by swinging more often, and the
  // per-swing value uses the weapon's BASE speed.
  const perSwing = rageFromOneSwing({ ...base, outcomes: allHits })
  expect(ragePerSecondFromWeapon({ ...base, outcomes: allHits })).toBeCloseTo(perSwing / 2.6, 6)
})

test('a swing-replacing rage dump pays for the rage it suppresses, not just its own cost', () => {
  // Heroic Strike replaces the main-hand swing, and a main-hand special generates no rage. So each
  // use costs its rage AND the rage that swing would have made. Ignoring the second term is the
  // easiest way to overstate a rage dump, so this pins the solved form.
  const surplus = 10
  const cost = 15
  const suppressed = 5

  const uses = rageDumpUsesPerSecond({
    surplusRagePerSecond: surplus,
    cost,
    ragePerSuppressedSwing: suppressed,
    mainHandSwingsPerSecond: 10,
  })
  expect(uses).toBeCloseTo(surplus / (cost + suppressed), 10)
  // Strictly fewer uses than the naive cost-only answer, which is the whole point.
  expect(uses).toBeLessThan(surplus / cost)

  // It is an on-next-swing ability, so it can never be used more often than the weapon swings.
  const swingCapped = rageDumpUsesPerSecond({
    surplusRagePerSecond: 1000,
    cost,
    ragePerSuppressedSwing: suppressed,
    mainHandSwingsPerSecond: 0.4,
  })
  expect(swingCapped).toBe(0.4)

  // No surplus, no dump — and no negative uses.
  expect(rageDumpUsesPerSecond({ surplusRagePerSecond: 0, cost, ragePerSuppressedSwing: suppressed, mainHandSwingsPerSecond: 1 })).toBe(0)
  expect(rageDumpUsesPerSecond({ surplusRagePerSecond: -5, cost, ragePerSuppressedSwing: suppressed, mainHandSwingsPerSecond: 1 })).toBe(0)
})

test('Heroic Strike is in the rotation, and says in numbers why it still contributes nothing', () => {
  // The ability data exists now, sourced from wowsims heroic_strike_cleave.go: 15 rage, main-hand
  // weapon damage +176 flat, unnormalized, off the global cooldown, replacing the swing.
  const heroicStrike = getRotationAbilities('Warrior', 'Fury').find((ability) => ability.name === 'Heroic Strike')
  expect(heroicStrike, 'Heroic Strike should be in the Fury rotation').toBeTruthy()
  expect(heroicStrike?.resource).toEqual({
    type: 'Rage',
    cost: 15,
    note: 'reduced by 1 per point of Improved Heroic Strike and of Focused Rage',
  })
  expect(heroicStrike?.offGlobalCooldown).toBe(true)
  expect(heroicStrike?.replacesMainHandSwing).toBe(true)
  expect(heroicStrike?.scaling.flatWeaponDamageBonus).toBe(176)
  // Unnormalized, unlike Whirlwind — a slow weapon keeps its advantage on Heroic Strike.
  expect(heroicStrike?.scaling.normalizedWeaponDamage).toBe(false)

  // It must stay LAST in the priority: it is a dump for surplus, so anything ahead of it claims
  // rage first. If it ever sorts ahead of Bloodthirst the whole budget argument inverts.
  const names = getRotationAbilities('Warrior', 'Fury').map((ability) => ability.name)
  expect(names[0]).toBe('Bloodthirst')
  expect(names[names.length - 1]).toBe('Heroic Strike')

  /*
   * And the honest part. This used to read "with only auto-attack rage modelled"; that is no longer
   * why the dump is unfunded. Swings, Bloodrage, Anger Management, Unbridled Wrath, Endless Rage and
   * Flurry-driven haste are all counted now. What is left out is rage from damage taken, and that is
   * a *declared zero* — an encounter setting — rather than a missing model.
   *
   * The summary has to say which, because "unmodelled" and "you left the input at 0" call for
   * completely different responses from a reader.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)
  const result = calculateSimulation(character, gear, stats, 'Physical DPS')

  expect(result.breakdown.some((row) => row.label === 'Rage per second' && row.value > 0), 'rage income should be shown').toBe(true)
  expect(result.summary).toContain('Heroic Strike')
  expect(result.summary, 'the actual income figure belongs in the message').toMatch(/rage income is [\d.]+\/sec/)
  expect(result.summary, 'the sources that ARE counted should be named').toMatch(/Bloodrage/)
  expect(result.summary, 'and the one that is not, with why').toMatch(/damage taken/)
  expect(result.summary, 'naming it as an encounter default rather than a gap').toMatch(/defaults to 0/)

  // The cooldown priority must NOT be throttled by this partial income — doing so would report a
  // DPS loss as an accuracy gain. Bloodthirst and Whirlwind both still land.
  const specialLabels = result.breakdown.map((row) => row.label)
  expect(specialLabels).toContain('Bloodthirst DPS')
  expect(specialLabels).toContain('Whirlwind DPS')
})

test('a two-handed weapon leaves the off hand empty, for every spec', () => {
  // defaultGear fills each slot independently by item level, which paired a two-hander with a
  // one-hander in 18 of the 27 specs: a Fury Warrior holding a two-handed sword AND a one-handed
  // mace, every caster holding a staff AND a sword. Not cosmetic — the off-hand's stats were counted
  // and isDualWield added a whole phantom off-hand's white damage on top.
  const illegal: string[] = []

  for (const definition of tbcClasses) {
    for (const spec of definition.specs) {
      const gear = normalizeGearForCharacter(defaultGear, definition.className, spec)
      const mainHand = gear['Main Hand'].item
      const offHand = gear['Off Hand'].item

      if (mainHand.handType === 'Two Hand' && !isEmptySlotItem(offHand)) {
        illegal.push(`${definition.className} ${spec}: ${mainHand.name} (2H) with ${offHand.name}`)
      }

      // And the reverse, which is what the first version of this fix broke: an empty off hand is
      // legal ONLY beside a two-hander. The placeholder passes isItemAllowedForCharacter -- it has
      // no restrictions to fail -- so without a refill a Protection Warrior lost its shield slot
      // permanently, and with it every block term in Effective Health.
      if (mainHand.handType !== 'Two Hand' && isEmptySlotItem(offHand)) {
        illegal.push(`${definition.className} ${spec}: one-handed ${mainHand.name} but the off hand was left empty`)
      }
    }
  }

  expect(illegal).toEqual([])

  // The placeholder has to be inert wherever it is read, or it trades one wrong number for another.
  expect(EMPTY_OFF_HAND.stats).toEqual({})
  expect(EMPTY_OFF_HAND.weaponType).toBeUndefined()
  expect(EMPTY_OFF_HAND.armorType).toBeUndefined()
  expect(EMPTY_OFF_HAND.itemLevel).toBeUndefined()

  // Equipping a two-hander by hand must clear the off hand too, not only a spec switch.
  const dualWielded = normalizeGearForCharacter(defaultGear, 'Shaman', 'Enhancement')
  expect(isEmptySlotItem(dualWielded['Off Hand'].item), 'Enhancement dual-wields, so this starts filled').toBe(false)

  const twoHander = allItems.find((item) => item.handType === 'Two Hand' && item.slot === 'Main Hand')
  expect(twoHander).toBeTruthy()
  const afterSwap = applyWeaponSlotRules({ ...dualWielded, 'Main Hand': { item: twoHander!, gemIds: [] } })
  expect(isEmptySlotItem(afterSwap['Off Hand'].item), 'equipping a two-hander should empty the off hand').toBe(true)

  // Idempotent, since it runs on every gear change.
  expect(applyWeaponSlotRules(afterSwap)).toEqual(afterSwap)
})

test('the empty off hand contributes no stats and no phantom off-hand damage', () => {
  // The bug cost real numbers: +52 attack power to melee and a whole extra weapon's white damage.
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  expect(gear['Main Hand'].item.handType).toBe('Two Hand')
  expect(isEmptySlotItem(gear['Off Hand'].item)).toBe(true)

  // Swapping the placeholder for a real one-hander is exactly the state the app used to open in;
  // the stat totals must differ, which is what proves the placeholder is contributing nothing.
  const oneHander = allItems.find((item) => item.handType === 'One Hand' && (item.stats.attackPower ?? 0) > 0)
  expect(oneHander).toBeTruthy()
  const withPhantom = { ...gear, 'Off Hand': { item: oneHander!, gemIds: [] } }

  const clean = calculateStats(character, gear)
  const inflated = calculateStats(character, withPhantom)
  expect(inflated.attackPower).toBeGreaterThan(clean.attackPower)

  // And the simulator must not treat the placeholder as a dual-wielded weapon.
  const result = calculateSimulation(character, gear, clean, 'Physical DPS')
  const inflatedResult = calculateSimulation(character, withPhantom, inflated, 'Physical DPS')
  expect(inflatedResult.scoreExact).toBeGreaterThan(result.scoreExact)
})

test('melee haste raises white damage and rage income, in proportion', () => {
  // Haste rating used to reach no output whatsoever: white damage is weaponDice/speed plus AP/14 and
  // neither formula read it, so the rail displayed a stat that did nothing and the stat-weight engine
  // priced it at exactly zero. No catalogued Phase 2 item carries melee haste -- only 78 of 4,560
  // items do, none of them raid gear -- so this has to be tested by injecting it rather than by
  // equipping something.
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')

  const base = calculateStats(character, gear)
  expect(base.hasteRating, 'Phase 2 gear carries no melee haste, which is faithful to TBC').toBe(0)

  // 15.8 rating per 1%, so 158 rating is exactly +10% attack speed.
  const hasted = { ...base, hasteRating: 158 }
  const expected = 1 + 158 / RATING_PER_PERCENT.meleeHaste / 100
  expect(expected).toBeCloseTo(1.1, 6)

  const without = calculateSimulation(character, gear, base, 'Physical DPS')
  const withHaste = calculateSimulation(character, gear, hasted, 'Physical DPS')
  expect(withHaste.scoreExact).toBeGreaterThan(without.scoreExact)

  // Haste does not make a swing hit harder, it makes swings more frequent — so white damage scales
  // by exactly (1 + haste). The specials do not: they sit on cooldowns and the GCD, and melee haste
  // reduces neither. That is why the totals move by less than 10% even though white damage moves by
  // exactly 10%.
  const whiteOnly = (result: typeof without) => {
    const ap = result.breakdown.find((row) => row.label === 'Attack power')?.value ?? 0
    const weapon = result.breakdown.find((row) => row.label === 'Weapon damage')?.value ?? 0
    return ap + weapon
  }
  // The breakdown rows are the unscaled inputs, so they should NOT move; the score should.
  expect(whiteOnly(withHaste)).toBeCloseTo(whiteOnly(without), 6)
  expect(withHaste.scoreExact / without.scoreExact).toBeGreaterThan(1)
  expect(withHaste.scoreExact / without.scoreExact).toBeLessThan(expected)

  // Rage income scales with swing frequency too, which is the whole reason rageModel keeps
  // swingsPerSecond and baseSwingSpeed as separate inputs.
  const rageOf = (result: typeof without) => result.breakdown.find((row) => row.label === 'Rage per second')?.value ?? 0
  expect(rageOf(withHaste)).toBeGreaterThan(rageOf(without))

  // And it is surfaced rather than silently folded in.
  expect(withHaste.breakdown.some((row) => row.label === 'Attack speed increase' && row.value === 10)).toBe(true)
  expect(without.breakdown.some((row) => row.label === 'Attack speed increase'), 'no permanent 0 row').toBe(false)
})

test('trinket procs and on-use effects are ingested, and reach the stat totals', () => {
  // The ingested catalogue carried an effect on NONE of its 4,505 items; only 14 hand-curated
  // entries had one. Since not one TBC trinket is a pure stat stick, that priced the whole item
  // class near zero everywhere calculateStats folds an effect in at its uptime -- including the
  // always-visible stat rail, not just the hidden simulator.
  const withEffect = allItems.filter((item) => item.effect)
  expect(withEffect.length).toBeGreaterThan(40)

  const trinkets = allItems.filter((item) => String(item.slot).startsWith('Trinket'))
  expect(trinkets.filter((item) => item.effect).length, 'most catalogued trinkets should carry one').toBeGreaterThan(30)

  // Every ingested effect must be usable by effectUptime: a real duration and a real rate.
  for (const item of withEffect) {
    const effect = item.effect!
    if (effect.notModelled) continue
    expect(['proc', 'onUse']).toContain(effect.kind)
    expect(effect.durationSeconds, `${item.name} has no duration`).toBeGreaterThan(0)
    expect(effect.cooldownSeconds, `${item.name} has no cooldown`).toBeGreaterThan(0)
    expect(Object.keys(effect.statBonus).length, `${item.name} grants nothing`).toBeGreaterThan(0)
  }

  // Read off wowsims melee_trinkets.go rather than recalled: +278 AP for 20s on a 2 minute cooldown.
  const brooch = getItemByWowItemId(29383)
  expect(brooch?.name).toBe('Bloodlust Brooch')
  expect(brooch?.effect).toEqual({
    kind: 'onUse',
    statBonus: { attackPower: 278, rangedAttackPower: 278 },
    durationSeconds: 20,
    cooldownSeconds: 120,
  })

  // And it actually lands in the totals, averaged by uptime rather than at face value.
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const before = calculateStats(character, gear)
  const after = calculateStats(character, { ...gear, 'Trinket 1': { item: brooch!, gemIds: [] } })

  // 72 flat, plus 278 at a 20/120 uptime.
  const expectedGain = 72 + 278 * (20 / 120)
  expect(after.attackPower - before.attackPower).toBeCloseTo(expectedGain, 4)
})

test('effects that cannot be expressed as a stat bonus are left absent, not approximated', () => {
  // 48 of the wowsims effects are damage procs, mana returns, mob-type conditionals or health-only
  // buffs. StatBlock has no field for any of them, and the ingest reports and skips rather than
  // inventing a stat bonus -- which is the failure mode this project keeps undoing.

  // Hand of Justice is an extra-attack proc, not a stat buff.
  expect(getItemByWowItemId(11815)?.effect, 'Hand of Justice grants an extra attack, not stats').toBeUndefined()
  // Shadowmoon Insignia grants only Health, which StatBlock derives from Stamina and cannot hold.
  expect(getItemByWowItemId(32501)?.effect).toBeUndefined()

  // A curated effect still wins over an ingested one: those were read off real tooltips and several
  // carry a notModelled explanation the ingest cannot produce.
  const capacitor = allItems.find((item) => item.id === 'the-lightning-capacitor')
  expect(capacitor?.effect?.notModelled, 'the curated explanation must survive the merge').toBeTruthy()
  expect(capacitor?.effect?.statBonus).toEqual({})
})

test('mana regen follows the sourced formulas, and Spirit is worth nothing mid-cast', () => {
  // Read off wowsims sim/core/mana.go at the pinned commit rather than recalled.
  expect(mp5RegenPerSecond(100)).toBeCloseTo(20, 10)
  expect(spiritRegenPerSecond(300, 400)).toBeCloseTo(0.001 + 300 * Math.sqrt(400) * 0.009327, 10)
  // Above the first 20 points each Intellect is 15 mana: intellect*15 + (20 - 15*20).
  expect(manaFromIntellect(400)).toBe(400 * 15 - 280)

  // The load-bearing detail: wowsims adds Spirit regen while casting only when
  // SpiritRegenRateCasting is non-zero, and that comes from talents this project does not model. So
  // an untalented healer mid-cast regenerates from MP5 alone, and Spirit prices near zero.
  const budget = computeManaBudget({ manaCostPerCast: 840, castsPerSecond: 0.4, healPerCast: 3600, mp5: 100 })
  expect(budget.regenPerSecond, 'MP5 only — no Spirit term while casting').toBeCloseTo(20, 10)
  expect(budget.spentPerSecond).toBeCloseTo(336, 10)
  expect(budget.deficitPerSecond).toBeCloseTo(316, 10)
  expect(budget.sustainableFraction).toBeCloseTo(20 / 336, 10)
  expect(budget.healingPerMana).toBeCloseTo(3600 / 840, 10)

  // A rate regen can cover reports no deficit and never exceeds 100% sustainable.
  const cheap = computeManaBudget({ manaCostPerCast: 10, castsPerSecond: 0.4, healPerCast: 100, mp5: 100 })
  expect(cheap.deficitPerSecond).toBe(0)
  expect(cheap.sustainableFraction).toBe(1)
})

test('the healing estimate states its mana cost instead of assuming mana is free', () => {
  // "Healer HPS has no mana constraint" is one of the three reasons the Simulation tab is hidden.
  // The deficit is reported rather than used to throttle the headline: a healer who casts flat out
  // until empty and one who paces to the sustainable rate are both real, so replacing one wrong
  // number with a differently wrong one would not be progress.
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Paladin', spec: 'Holy' }
  const gear = normalizeGearForCharacter(defaultGear, 'Paladin', 'Holy')
  const stats = calculateStats(character, gear)
  const result = calculateSimulation(character, gear, stats, 'Healer')

  const row = (label: string) => result.breakdown.find((entry) => entry.label === label)?.value
  // Holy Light is 840 mana on a 2.5s cast, so 0.4 casts/sec spends 336.
  expect(row('Mana per second spent')).toBeCloseTo(840 * (1 / 2.5), 1)
  expect(row('Mana per second regained')).toBeCloseTo(stats.mp5 / 5, 1)
  expect(row('Healing per point of mana')).toBeGreaterThan(0)
  expect(row('Share of this rate regen can fund')).toBeGreaterThan(0)

  expect(result.summary).toContain('not sustainable')
  // The two caveats that stop the number being read as more than it is.
  expect(result.summary, 'Spirit being talent-gated is why it prices at zero').toMatch(/Spirit/)
  expect(result.summary, 'no time-to-empty, because class base mana is not in the pinned source').toMatch(/mana pool/)

  // The headline is untouched — still the unconstrained rate, now stated as such.
  expect(result.scoreExact).toBeGreaterThan(0)
})

test('a meta gem grants nothing until its colour condition is met', () => {
  // Nothing checked this before: a meta's stats applied the moment it was socketed, whether or not
  // the player had the gems it demands. It is the one gem rule a player can actually get wrong.
  const metas = sampleGems.filter((gem) => gem.color === 'Meta')
  expect(metas).toHaveLength(18)
  expect(metas.every((gem) => gem.metaRequirement), 'every TBC meta gem has a colour condition').toBe(true)

  const red = sampleGems.find((gem) => gem.color === 'Red')!
  const yellow = sampleGems.find((gem) => gem.color === 'Yellow')!
  const blue = sampleGems.find((gem) => gem.color === 'Blue')!
  const orange = sampleGems.find((gem) => gem.color === 'Orange')!

  // A hybrid counts toward BOTH its colours at once, which is the whole reason to socket one.
  expect(countGemColors([orange, orange])).toEqual({ Red: 2, Yellow: 2, Blue: 0, Meta: 0 })
  // Meta gems never count toward a colour requirement, including their own.
  expect(countGemColors(metas)).toEqual({ Red: 0, Yellow: 0, Blue: 0, Meta: 0 })

  // Read off the gem's own Wowhead tooltip: 2 of each colour.
  const relentless = metas.find((gem) => gem.name === 'Relentless Earthstorm Diamond')!
  expect(relentless.metaRequirement?.kind).toBe('minimums')
  expect(metaGemIsActive(relentless, [])).toBe(false)
  expect(metaGemIsActive(relentless, [red, red, yellow, yellow, blue])).toBe(false)
  expect(metaGemIsActive(relentless, [red, red, yellow, yellow, blue, blue])).toBe(true)
  // Three Orange gems satisfy the red and yellow halves but not the blue one.
  expect(metaGemIsActive(relentless, [orange, orange, orange])).toBe(false)

  // The comparison shape, which is the other thing tooltips say.
  const comparison = metas.find((gem) => gem.metaRequirement?.kind === 'moreThan')!
  expect(comparison.metaRequirement?.text).toMatch(/more .* than/i)
})

test('an unmet meta gem reaches no stat total, and the panel says why', async ({ page }) => {
  // Domain first: the stats must actually be withheld.
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')

  const meta = sampleGems.find((gem) => gem.color === 'Meta' && (gem.stats.critRating ?? 0) > 0)!

  // The default set has no Meta socket, so one has to be equipped first — Destroyer Battle-Helm is
  // a real Fury Warrior head with Meta + Blue.
  const helm = getItemById('destroyer-battle-helm')!
  expect(helm.sockets).toContain('Meta')
  const withHelm = { ...gear, Head: { item: helm, gemIds: helm.sockets!.map(() => '') } }

  // Socket the meta on its own — nothing else gemmed, so no condition can be satisfied.
  const withLoneMeta = {
    ...withHelm,
    Head: { item: helm, gemIds: helm.sockets!.map((socket) => (socket === 'Meta' ? meta.id : '')) },
  }

  const bare = calculateStats(character, withHelm)
  const withMeta = calculateStats(character, withLoneMeta)
  expect(withMeta.critRating, 'an unmet meta must contribute nothing at all').toBe(bare.critRating)
  expect(metaGemIsActive(meta, [])).toBe(false)

  // And the panel has to say so. A meta failing because of gems in OTHER items is close to
  // impossible to work out from a stat total that simply reads lower than expected -- this project
  // has already been bitten once by a gem check that failed silently.
  await openApp(page)
  await selectSlotItem(page, 'Head', 'destroyer-battle-helm')
  await selectSlotGem(page, 'Head', 'Meta', meta.id)
  await withSlotOpen(page, 'Head', async () => {
    await expect(page.getByText(/Inactive —/)).toBeVisible()
    await expect(page.getByText(/grants nothing until it is/)).toBeVisible()
  })
})

test('the two pure-proc meta gems reach the stat total, at their uptime', async ({ page }) => {
  /*
   * `ingest-item-effects.mjs` reads wowsims' `metagems.go`, so it always extracted these two — but
   * `Gem` had no `effect` field, so nothing consumed them. Both carry `stats: {}`, which means that
   * until this wiring existed, socketing either contributed exactly nothing and the panel said so in
   * as many words. Their whole value is the proc.
   */
  const mystical = getGemById('mystical-skyfire-diamond')!
  const thundering = getGemById('thundering-skyfire-diamond')!

  for (const gem of [mystical, thundering]) {
    expect(Object.keys(gem.stats), `${gem.name} is a pure proc, with no flat stats`).toHaveLength(0)
    expect(gem.effect, `${gem.name} must carry its proc`).toBeDefined()
  }

  // Read off the ingest rather than assumed: 320 spell haste for 4s on a 35s internal cooldown.
  expect(mystical.effect).toMatchObject({ kind: 'proc', durationSeconds: 4, cooldownSeconds: 35 })
  expect(mystical.effect?.statBonus.spellHasteRating).toBe(320)

  /*
   * A Warrior wears the test helm, which is the odd-looking part: Mystical Skyfire is a caster gem.
   * It does not matter — spell haste rating is class-neutral arithmetic here, and reusing the proven
   * Destroyer Battle-Helm setup keeps this test about the gem rather than about gear legality.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const helm = getItemById('destroyer-battle-helm')!
  expect(helm.sockets).toEqual(['Meta', 'Blue'])

  // Pure Blue, so it counts toward Blue only. Mystical Skyfire wants more Blue gems than Yellow.
  const blue = sampleGems.find((gem) => gem.color === 'Blue')!
  const head = (gemIds: string[]) => ({ ...gear, Head: { item: helm, gemIds } })

  const bare = calculateStats(character, head(['', '']))
  const blueOnly = calculateStats(character, head(['', blue.id]))
  const metaAlone = calculateStats(character, head([mystical.id, '']))
  const metaAndBlue = calculateStats(character, head([mystical.id, blue.id]))

  // Condition met: 1 Blue against 0 Yellow. The blue gem is held constant across both sides, so the
  // difference is the meta's proc and nothing else -- the helm's socket bonus is Strength, which
  // cannot reach spell haste either way.
  expect(metaGemIsActive(mystical, [blue])).toBe(true)
  expect(metaAndBlue.spellHasteRating - blueOnly.spellHasteRating).toBeCloseTo(320 * effectUptime(4, 35), 6)

  // Condition unmet: 0 Blue is not "more than" 0 Yellow. A proc is part of the nothing an inactive
  // meta grants, so it must not leak through on its own.
  expect(metaGemIsActive(mystical, [])).toBe(false)
  expect(metaAlone.spellHasteRating).toBe(bare.spellHasteRating)

  // And the panel has to show it, or the gem still reads as worthless to anyone choosing one.
  await openApp(page)
  await selectSlotItem(page, 'Head', 'destroyer-battle-helm')
  await selectSlotGem(page, 'Head', 'Meta', mystical.id)
  await withSlotOpen(page, 'Head', async () => {
    const effect = page.getByTestId('gem-effect-Head-0')
    await expect(effect).toBeVisible()
    await expect(effect).toContainText('11% uptime')
    // Scoped to the chip rather than the page: an absence assertion against the whole document
    // would pass just as happily if the chip had not rendered at all.
    await expect(page.getByTestId('gem-chip-Head-0')).not.toContainText('No stats this app models')
  })
})

test('the ranked list shows one slot at a time, every rank in it, with no control to open more', async ({ page }) => {
  /*
   * The list was 6,458px — 9.0 screens at 1280x720 — from 64 entries across 15 slot groups, and was
   * cut to the top two per slot with a "Show all" per slot. Since port step 6 the decided design shows
   * one slot at a time, picked from your own gear, with every rank of it on screen: a ranking you can
   * read whole without the nine-screen wall, and nothing left behind a control.
   */
  await openApp(page)
  await openPlannerView(page, 'Ranked Gear')

  const panel = page.getByTestId('bis-panel')
  // Fury's 17 slots in the picker, and Head's three ranks, all of them.
  await expect(page.getByRole('group', { name: 'Slot', exact: true }).getByRole('button')).toHaveCount(17)
  await expect(panel.locator('.ranked-card')).toHaveCount(3)
  await expect(panel.locator('[data-testid^="bis-show-all-"]')).toHaveCount(0)

  await rankingSlotButton(page, 'Main Hand').click()
  await expect(panel.locator('.ranked-card')).toHaveCount(4)

  // A Combat Rogue's Head ranks one item, and the rings two.
  await (await characterField(page, 'Class')).selectOption('Rogue')
  await (await characterField(page, 'Specialization')).selectOption('Combat')
  await expectRankedList(page, 'Combat Rogue Phase 2 Ranked List')
  await rankingSlotButton(page, 'Head').click()
  await expect(panel.locator('.ranked-card')).toHaveCount(1)
  await rankingSlotButton(page, 'Finger 1').click()
  await expect(panel.locator('.ranked-card')).toHaveCount(2)
})

test('Buffs & Consumables is reachable again, and a toggle moves the totals', async ({ page }) => {
  /*
   * The panel was hidden alongside the Simulation tab, but for a different reason and with a worse
   * consequence. Its data is real and sourced — 33 raid buffs each cited to the spell rank its
   * numbers were read from — and `calculateStats` was applying it the whole time. With nothing
   * rendering the toggles the three id lists defaulted to empty and could never be changed, so that
   * whole dataset reached no number in the app.
   */
  await openApp(page)
  await openPlannerView(page, 'Buffs')
  await expect(page.getByTestId('buffs-panel')).toBeVisible()

  // Battle Shout is +306 attack power at rank 8, melee only. Asserting the exact delta rather than
  // "went up" is the point: it proves the sourced value reaches the total intact, and would catch a
  // buff being applied twice or scaled by something it should not be.
  const readAp = async () => readStatValue(await (await statRow(page, 'attack-power')).innerText())

  const before = await readAp()
  await page.getByTestId('buff-toggle-battle-shout').click()
  const after = await readAp()
  expect(after - before, 'Battle Shout is a flat +306 melee attack power').toBe(306)

  // And it has to come back off — a toggle that only adds is a filter, not a toggle.
  await page.getByTestId('buff-toggle-battle-shout').click()
  expect(await readAp(), 'unticking must restore the unbuffed total exactly').toBe(before)

  // The rail survives the new view, like the other four.
  await expect(page.getByRole('region', { name: 'Stats' })).toBeVisible()
})

test('an empty talent tree reproduces the untalented numbers exactly', () => {
  /*
   * The hard invariant of this whole pass. `talentPoints` defaults to `{}` everywhere, so if the
   * modifiers were not exactly identity at zero points, every existing expectation in this file
   * would move at once and the cause would be almost impossible to isolate.
   */
  expect(deriveTalentModifiers({})).toEqual(noTalentModifiers)

  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)

  const omitted = calculateSimulation(character, gear, stats, 'Physical DPS')
  const empty = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, {})
  expect(empty.scoreExact, 'passing an empty tree must equal passing nothing').toBe(omitted.scoreExact)

  /*
   * And it must still be the figure the handoff records, so a drift here is visible immediately.
   *
   * **192.3 until 2026-08-20**, when base stats and the attribute conversions were sourced from
   * wowsims rather than hand-written. A Human Fury Warrior's base Strength was 92 against a real
   * 145, and Agility converted to crit at a rate no class uses. The old number was never a
   * measurement of TBC; this one is.
   *
   * **215.3 until 2026-10-19**, when the attack table's miss against a level 73 boss became TBC's 9%
   * rather than 8% (the 1% hit suppression past a 10-point skill gap).
   *
   * **213.1 until 2026-11-02**, when Recklessness, baseline for every DPS Warrior, joined at its
   * averaged 0.8% of a fight (+100% crit for 15 s every 30 minutes).
   */
  expect(empty.score).toBe(214.9)
})

test('main-hand and off-hand picks are separate rankings, not one collided list', () => {
  /*
   * The guides publish a "Main Hand" and an "Off Hand" section, and the section says which hand the
   * pick is *for*. That was being thrown away: a **one-hander is catalogued `Main Hand`** but is
   * legal in either hand, so every one-hander ranked under "Off Hand" was filed as a main hand.
   *
   * The visible symptom was two rankings stacked in one slot. A Fury warrior's Main Hand read
   * `#1 #1 #2 #2 #3 #3 #4 #4` — all four off-hand picks landed on top of all four main-hand picks —
   * and the off hand showed a fallback list synthesised from main-hand one-handers instead of the
   * four weapons the guide actually names for it.
   *
   * The rule is now: honour the section when the item fits it, fall back to the catalogue when it
   * cannot. The fallback direction still matters and is asserted below — "Claw of the Phoenix" is
   * ranked in Hunter's *Main Hand* section and is off-hand only, so it must move.
   */
  const listFor = (className: string, spec: string) =>
    bisLists.find((entry) => entry.className === className && entry.spec === spec)!
  const inSlot = (className: string, spec: string, slot: string) =>
    listFor(className, spec)
      .entries.filter((entry) => entry.slot === slot)
      .sort((a, b) => a.rank - b.rank)
      .map((entry) => getItemById(entry.itemId)!.name)

  // Fury is the case that collided completely: four against four, no overlap between the lists.
  const furyMain = inSlot('Warrior', 'Fury', 'Main Hand')
  const furyOff = inSlot('Warrior', 'Fury', 'Off Hand')
  expect(furyMain).toEqual(['Dragonstrike', 'Dragonmaw', 'Rod of the Sun King', 'Talon of the Phoenix'])
  expect(furyOff[0], "the guide's top off-hand pick must be the one it names").toBe('Talon of Azshara')
  expect(furyOff).toHaveLength(4)

  // Arms keeps its two-handers ahead of its one-handers — that ordering is Wowhead's, not ours.
  const armsMain = inSlot('Warrior', 'Arms', 'Main Hand')
  expect(armsMain.slice(0, 3)).toEqual([
    'Twinblade of the Phoenix',
    'Lionheart Executioner',
    "Merciless Gladiator's Greatsword",
  ])
  for (const name of armsMain.slice(0, 3)) {
    expect(allItems.find((item) => item.name === name)!.handType, `${name} should be two-handed`).toBe('Two Hand')
  }
  expect(inSlot('Warrior', 'Arms', 'Off Hand')[0]).toBe("Merciless Gladiator's Quickblade")

  /*
   * The other direction: an off-hand-only item ranked in a Main Hand section must still move, or the
   * panel offers a main hand it can never occupy. This is the case the original rule existed for, and
   * keeping it is why the rule is "section unless impossible" rather than "section always".
   */
  expect(inSlot('Hunter', 'Beast Mastery', 'Off Hand')).toContain('Claw of the Phoenix')
  expect(inSlot('Hunter', 'Beast Mastery', 'Main Hand')).not.toContain('Claw of the Phoenix')

  // No slot may rank the same item twice, which is what a collided list produced.
  for (const list of bisLists) {
    const seen = new Set<string>()
    for (const entry of list.entries) {
      const key = `${entry.slot}|${entry.itemId}`
      expect(seen.has(key), `${list.className} ${list.spec} ranks ${entry.itemId} twice in ${entry.slot}`).toBe(false)
      seen.add(key)
    }
  }
})

test('nothing the planner recommends comes from a later phase than it covers', () => {
  /*
   * **This test used to assert that later-phase gear could never be equipped. That reversed on
   * 2026-09-28** — see parts 3 and 4 — when the first real in-game export turned out to be half
   * Phase 3 and the old rule produced a gutted copy of the owner's own character. The line moved:
   * the planner *wears* what a player wears, and stops its **recommendations** at Phase 2.
   *
   * Parts 1 and 2 are unchanged and now carry the whole promise. The picker, the default set and the
   * upgrade finder were always correct because `getItemsForSlot` filters them; what these check is
   * everything that resolves an item by **id** and never passes through a slot query.
   *
   * Verified against real sources rather than trusting the phase number, because getting this
   * backwards would have deleted legitimate rankings: Band of Eternity rewards *Champion's Pledge*,
   * which requires Scale of the Sands — Mount Hyjal, Phase 3 — and Hailstone Pendant comes from the
   * Ice Chest Ahune drops in the Slave Pens during Midsummer, added in 2.4.
   *
   * Note item level is NOT the test. Two genuinely Phase 1-2 crafted epics sit at ilvl 146, above the
   * Tier 5 ceiling of 141, and an ilvl rule would wrongly strip both.
   */
  const outOfPhase = allItems.filter((item) => !isWithinDefaultPhase(item))
  expect(outOfPhase.length, 'the catalogue still carries later-phase gear, deliberately').toBeGreaterThan(1000)

  // 1. No ranked list may name one.
  const ranked = bisLists.flatMap((list) =>
    list.entries
      .map((entry) => ({ list, entry, item: getItemById(entry.itemId) }))
      .filter(({ item }) => item && !isWithinDefaultPhase(item))
      .map(({ list, entry, item }) => `${list.className} ${list.spec} ${entry.slot}: ${item!.name} (phase ${item!.phase})`),
  )
  expect(ranked, 'no ranked entry may name gear from a later phase').toEqual([])
  expect(excludedByPhase, 'and the ones dropped are counted rather than silently lost').toBe(5)

  // 2. Every slot group is a dense 1..N ranking. See the dedicated test below for why this holds.
  for (const list of bisLists) {
    const bySlot = new Map<string, number[]>()
    for (const entry of list.entries) {
      if (!bySlot.has(entry.slot)) bySlot.set(entry.slot, [])
      bySlot.get(entry.slot)!.push(entry.rank)
    }
    for (const [slot, ranks] of bySlot) {
      const sorted = [...ranks].sort((a, b) => a - b)
      expect(sorted, `${list.className} ${list.spec} ${slot} ranks must be dense`).toEqual(
        sorted.map((_, index) => index + 1),
      )
    }
  }

  /*
   * 3. **Normalisation keeps one, and this is the assertion that flipped.**
   *
   * It used to require that normalisation *replaced* out-of-phase gear. It did — not by emptying the
   * slot but by substituting a different item, so an imported Phase 3 character came back wearing
   * four things its owner had never chosen. Keeping it is what lets a spec change survive an import.
   */
  const bandOfEternity = getItemByWowItemId(29298)!
  expect(bandOfEternity.phase, 'the fixture must still be out of phase, or this proves nothing').toBe(3)

  // Dwarf, not Human — Humans cannot be Hunters in TBC, and `validateBuild` rejects the whole build
  // on an illegal race/class pair, which would make the per-slot assertion below unreachable.
  const character = { faction: 'Alliance', race: 'Dwarf', className: 'Hunter', spec: 'Beast Mastery' } as const
  const smuggled = {
    ...normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery'),
    'Finger 1': { item: bandOfEternity, gemIds: [] },
  }
  const cleaned = normalizeGearForCharacter(smuggled, 'Hunter', 'Beast Mastery')
  expect(cleaned['Finger 1'].item.id, 'normalisation leaves a later-phase item where the player put it').toBe(
    bandOfEternity.id,
  )

  // But class legality is still enforced, which is the rule normalisation actually exists for.
  const illegal = { ...smuggled, 'Main Hand': { item: getItemByWowItemId(30120)!, gemIds: [] } }
  expect(
    normalizeGearForCharacter(illegal, 'Hunter', 'Beast Mastery')['Main Hand'].item.id,
    "a plate helm in a hunter's main hand is still replaced",
  ).not.toBe(getItemByWowItemId(30120)!.id)

  /*
   * 4. Importing one is **kept and noted**, and the note says which half of the app stops at Phase 2.
   * A drop here would have meant a build saved after an in-game import lost gear the app had already
   * accepted — the same item legal through one door and stripped through another.
   */
  const imported = validateBuild({
    version: BUILD_FORMAT_VERSION,
    character,
    gear: { 'Finger 1': { itemId: bandOfEternity.id, gemIds: [] } },
  })
  expect(imported.ok, 'the build itself must be valid, or the slot issue below is unreachable').toBe(true)
  expect(imported.ok && imported.build.gear['Finger 1']?.itemId, 'the item is worn').toBe(bandOfEternity.id)
  const phaseIssue = imported.ok ? imported.issues.find((issue) => issue.slot === 'Finger 1') : undefined
  expect(phaseIssue, 'and the phase is still reported').toBeDefined()
  expect(phaseIssue!.message, 'as a note about rankings, not a class-legality problem').toMatch(
    new RegExp(`Phase 3 gear.*rankings only cover Phase ${defaultMaxPhase}`),
  )
  expect(phaseIssue!.message).not.toMatch(/isn't legal for/)
})

test('talents reach all 27 specs, and each role path reads only its own fields', () => {
  /*
   * This test used to assert the exact opposite, and that is the point of it.
   *
   * It was written to pin `featureFlags.ts`'s claim that only 11 specs receive talents, with a note
   * saying "when someone threads talents into either path, this test fails — and the failure is the
   * reminder to rewrite the flag's text". That happened, deliberately, so the assertion is inverted
   * and the flag rewritten with it.
   *
   * Shaman and Paladin remain the sharp fixtures for a different reason now: both classes have
   * *melee* effects that a caster or healer spec must **not** pick up. Weapon Mastery is physical
   * damage — an Elemental Shaman taking it must move by exactly nothing, while Nature's Guidance
   * moves the same spec's spell hit. That is what proves the fields are routed rather than merely
   * summed.
   */
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  const scoreFor = (className: TbcClass, spec: TbcSpec, role: CharacterRole, points: Record<number, number>) => {
    const character: CharacterProfile = { faction: 'Alliance', race: legalRaceFor(className), className, spec }
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const stats = calculateStats(character, gear)
    return calculateSimulation(character, gear, stats, role, [], undefined, points).scoreExact
  }

  // Every caster and healer class must now move on its own spell talents.
  const movers: ReadonlyArray<readonly [TbcClass, TbcSpec, CharacterRole, Record<number, number>]> = [
    ['Mage', 'Fire', 'Caster DPS', { [idOf('Mage', 'Arcane Instability')]: 3, [idOf('Mage', 'Playing with Fire')]: 3 }],
    ['Warlock', 'Destruction', 'Caster DPS', { [idOf('Warlock', 'Backlash')]: 3 }],
    ['Priest', 'Shadow', 'Caster DPS', { [idOf('Priest', 'Force of Will')]: 5 }],
    ['Priest', 'Holy', 'Healer', { [idOf('Priest', 'Force of Will')]: 5 }],
    ['Druid', 'Balance', 'Caster DPS', { [idOf('Druid', 'Natural Perfection')]: 3 }],
    ['Shaman', 'Elemental', 'Caster DPS', { [idOf('Shaman', "Nature's Guidance")]: 3 }],
    ['Paladin', 'Holy', 'Healer', { [idOf('Paladin', 'Sanctified Seals')]: 3 }],
  ]
  for (const [className, spec, role, points] of movers) {
    expect(
      scoreFor(className, spec, role, points),
      `${className} ${spec} must benefit from its own spell talents`,
    ).toBeGreaterThan(scoreFor(className, spec, role, {}))
  }

  /*
   * Routing, not summing. A melee talent must reach a caster spec's score by exactly zero — the same
   * class, the same call, a different field.
   */
  const weaponMastery = { [idOf('Shaman', 'Weapon Mastery')]: 5 }
  expect(deriveTalentModifiers(weaponMastery)).not.toEqual(noTalentModifiers)
  expect(
    scoreFor('Shaman', 'Elemental', 'Caster DPS', weaponMastery),
    "a physical-damage talent must not touch a caster's score",
  ).toBe(scoreFor('Shaman', 'Elemental', 'Caster DPS', {}))

  /*
   * Both tanks now respond too, which closes the last of the four paths. Anticipation is the fixture
   * because it is the one that moves everything: a Defense skill point shifts miss, dodge, parry,
   * block and the boss's crit chance at once.
   */
  for (const className of ['Warrior', 'Paladin'] as const) {
    const points = { [idOf(className, 'Anticipation')]: 5, [idOf(className, 'Deflection')]: 5 }
    expect(
      scoreFor(className, 'Protection', 'Tank', points),
      `${className} Protection must benefit from its avoidance talents`,
    ).toBeGreaterThan(scoreFor(className, 'Protection', 'Tank', {}))
  }

  /*
   * And the routing check on the tank side: a pure DPS talent must move a tank score by exactly
   * nothing. Cruelty is melee crit, which the survivability table never rolls.
   */
  const cruelty = { [idOf('Warrior', 'Cruelty')]: 5 }
  expect(deriveTalentModifiers(cruelty)).not.toEqual(noTalentModifiers)
  expect(
    scoreFor('Warrior', 'Protection', 'Tank', cruelty),
    'a melee crit talent must not move Effective Health',
  ).toBe(scoreFor('Warrior', 'Protection', 'Tank', {}))

  /*
   * The figure `featureFlags.ts` quotes, computed rather than trusted. Every class is ingested and
   * every one of the four role paths now takes `TalentModifiers`, so the count is all 27.
   */
  let specs = 0
  for (const entry of tbcClasses) {
    for (const _spec of entry.specs) {
      specs++
      expect(classHasTalentEffects(entry.className), `${entry.className} must have ingested effects`).toBe(true)
    }
  }
  expect(specs, 'the "27 specs of 27" figure featureFlags.ts quotes').toBe(27)
})

test('Meditation is what makes Spirit worth anything to a healer, and the estimate says which case it is in', () => {
  /*
   * The load-bearing detail of the whole mana model, and the one place a talent changes what a *stat*
   * is worth rather than how big a number is. wowsims applies Spirit regen during casting only when
   * `SpiritRegenRateCasting` is non-zero, and that comes solely from talents. Untalented, MP5 is the
   * entire mid-cast regen and Spirit prices at exactly zero — real TBC, not a modelling shortcut.
   *
   * The estimate used to state that as a property of *the app* ("which are not modelled"). It is now
   * a property of the *build*, computed, so it cannot rot: the sentence is chosen by the number.
   */
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Priest', spec: 'Holy' }
  const gear = normalizeGearForCharacter(defaultGear, 'Priest', 'Holy')
  const stats = calculateStats(character, gear)
  const resultFor = (points: Record<number, number>) =>
    calculateSimulation(character, gear, stats, 'Healer', [], undefined, points)

  const regenOf = (result: ReturnType<typeof resultFor>) =>
    result.breakdown.find((entry) => entry.label === 'Mana per second regained')!.value

  const bare = resultFor({})
  const meditated = resultFor({ [idOf('Priest', 'Meditation')]: 3 })

  /*
   * The exact arithmetic is asserted on `computeManaBudget` rather than on the breakdown row, because
   * the row is rounded for display and rounding would hide the difference between applying the share
   * once, twice, or at the wrong rank. "Went up" would pass in all three cases.
   */
  const spirit = spiritRegenPerSecond(stats.spirit, stats.intellect)
  const budget = (share: number) =>
    computeManaBudget({
      manaCostPerCast: 100,
      castsPerSecond: 1,
      healPerCast: 1,
      mp5: stats.mp5,
      spirit: stats.spirit,
      intellect: stats.intellect,
      spiritRegenWhileCasting: share,
    })

  expect(budget(0).spiritRegenPerSecond, 'untalented, Spirit contributes exactly nothing').toBe(0)
  expect(budget(0).regenPerSecond).toBeCloseTo(stats.mp5 / 5, 10)
  expect(budget(0.3).spiritRegenPerSecond).toBeCloseTo(spirit * 0.3, 10)
  expect(budget(0.3).regenPerSecond).toBeCloseTo(stats.mp5 / 5 + spirit * 0.3, 10)

  // And the rendered estimate reflects it.
  expect(regenOf(bare)).toBeCloseTo(stats.mp5 / 5, 1)
  expect(bare.summary, 'the estimate must state it as a fact about the build').toMatch(/no points in Meditation/i)
  expect(regenOf(meditated)).toBeGreaterThan(regenOf(bare))
  expect(meditated.summary).toMatch(/Meditation and its equivalents keep 30% of Spirit regen/i)
  expect(meditated.summary, 'the old "not modelled" wording must be gone').not.toMatch(/are not modelled/i)
})

test('Flurry is solved analytically, and its value is gated hard by crit chance', () => {
  /*
   * wowsims models Flurry as a 3-stack aura on an event timeline: any melee crit sets 3 stacks, only
   * a white hit removes one. This simulator has no timeline, so the aura becomes the stationary
   * distribution of a Markov chain over the stack count — see `flurrySpeedMultiplier`.
   *
   * The boundaries are what make the derivation checkable without re-deriving it.
   */
  expect(flurrySpeedMultiplier(1, 0.3), 'untalented must be exact identity').toBe(1)
  // At 100% crit the stacks refresh every swing and can never run out, so the aura is permanent and
  // the multiplier is the full bonus. Any formula that misses this boundary is wrong.
  expect(flurrySpeedMultiplier(1.25, 1)).toBeCloseTo(1.25, 10)
  expect(flurrySpeedMultiplier(1.25, 0), 'it never procs without crits').toBe(1)

  // Monotonic in crit, which is the qualitative claim the talent is about.
  const curve = [0.05, 0.1, 0.2, 0.3, 0.5].map((crit) => flurrySpeedMultiplier(1.25, crit))
  for (let i = 1; i < curve.length; i++) expect(curve[i]).toBeGreaterThan(curve[i - 1])

  /*
   * The finding worth pinning: at the crit a Phase 2 Fury warrior actually has, a "+25% attack
   * speed" talent is worth about +7%. The handoff treated Flurry as the unlock that would close the
   * rage gap. It is not, and this is the number that says why.
   */
  expect(flurrySpeedMultiplier(1.25, 0.131)).toBeCloseTo(1.0738, 3)
})

/** The modelled Fury allocation, by talent name, resolved against the ingested tree. */
function furyTalentPoints(entries: readonly (readonly [string, number])[]) {
  const data = getTalentData('Warrior')!
  const byName = new Map<string, number>()
  for (const tree of data.trees) for (const talent of tree.talents) byName.set(talent.name, talent.id)

  const points: Record<number, number> = {}
  for (const [name, rank] of entries) {
    const id = byName.get(name)
    expect(id, `${name} must exist in the ingested Warrior tree`).toBeDefined()
    points[id!] = rank
  }
  return points
}

test('talent modifiers come from the ingest, and reach the melee estimate', () => {
  const points = furyTalentPoints([
    ['Cruelty', 5],
    ['Precision', 3],
    ['Flurry', 5],
    ['Improved Berserker Stance', 5],
    ['Dual Wield Specialization', 5],
    ['Unbridled Wrath', 5],
    ['Weapon Mastery', 2],
    ['Endless Rage', 1],
    ['Anger Management', 1],
  ])

  // Every value below is `sim/warrior/talents.go` at the pinned commit, not a tooltip reading.
  const modifiers = deriveTalentModifiers(points)
  expect(modifiers.meleeCritChance).toBeCloseTo(0.05, 10)
  expect(modifiers.meleeHitChance).toBeCloseTo(0.03, 10)
  expect(modifiers.attackPowerMultiplier).toBeCloseTo(1.1, 10)
  expect(modifiers.offHandDamageMultiplier).toBeCloseTo(1.25, 10)
  expect(modifiers.targetDodgeReduction).toBeCloseTo(0.02, 10)
  expect(modifiers.flurryBonus).toBeCloseTo(1.25, 10)
  expect(modifiers.rageGeneratedMultiplier).toBeCloseTo(1.25, 10)
  expect(modifiers.flatRagePerSecond, 'Anger Management is 1 rage every 3 seconds').toBeCloseTo(1 / 3, 10)
  expect(modifiers.rageProcsPerMinute, 'Unbridled Wrath is 3 procs per minute per rank').toBeCloseTo(15, 10)

  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)

  const before = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, {})
  const after = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, points)

  // Cruelty is a flat +5% crit chance, so the crit row moves by exactly five points.
  const critOf = (result: typeof before) => result.breakdown.find((entry) => entry.label === 'Crit chance')!.value
  expect(critOf(after) - critOf(before)).toBeCloseTo(5, 6)

  expect(after.scoreExact, 'talents must raise melee DPS').toBeGreaterThan(before.scoreExact)
  // 224.3 before the base stats and attribute conversions were sourced, and 254.7 before the 9% miss
  // against a level 73 boss (2026-10-19), and 252.4 before Recklessness (2026-11-02) — see the untalented figure.
  expect(after.score).toBe(254.8)
})

test('talents do NOT close the rage gap, which is what this pass set out to test', () => {
  /*
   * Recorded as a result rather than a defect. The scope committed in advance to a falsification
   * test: a talented Fury build should move DPS substantially AND close the rage shortfall. The
   * first held — 215.3 to 254.7, +18.3%. The second did not.
   *
   * Swings plus Bloodrage fund 3.4 rage/sec untalented. **Every talent-side source takes that to
   * 5.4** — Endless Rage scales the swing-speed term, Flurry raises the swing rate that income is
   * built on, Anger Management adds a flat 1/3, Unbridled Wrath's 15 procs a minute add 0.25, and
   * Improved Berserker Rage another 1/3. Against the 7.5 Bloodthirst and Whirlwind want, the dump
   * stays unaffordable.
   *
   * **The remainder is not another talent.** What is left is rage from damage taken, which a
   * closed-form model of a DPS cannot derive — it has no incoming-damage stream. That is now an
   * encounter input defaulting to 0, so this assertion is about the default: with no incoming damage
   * declared, the rotation does not fund its dump.
   *
   * What is still missing is therefore NOT talent scaling. It is Bloodrage, damage taken, and rage
   * from sources this model does not carry. Flurry was expected to be the unlock and is not, because
   * it is gated on crit and Phase 2 crit is 13%.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)

  const points = furyTalentPoints([
    ['Flurry', 5],
    ['Endless Rage', 1],
    ['Anger Management', 1],
    ['Unbridled Wrath', 5],
    ['Cruelty', 5],
  ])

  const result = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, points)
  const rage = result.breakdown.find((entry) => entry.label === 'Rage per second')!.value

  expect(rage, 'talent rage income is real').toBeGreaterThan(3.4)
  expect(rage, 'but it does not reach the 7.5 the rotation wants').toBeLessThan(7.5)
  expect(result.summary, 'and the estimate must still say the dump is unfunded').toMatch(/no surplus to dump/i)
})

test('Bloodrage is baseline warrior income, and is not multiplied by Endless Rage', () => {
  /*
   * An ability rather than a talent — every warrior has it from level 10 — so it raises the
   * *untalented* baseline too, which is why the figure this file used to quote as 3.1 is now 3.4.
   *
   * `sim/warrior/bloodrage.go`: 10 rage instantly plus ten 1-rage ticks, on a 60s cooldown. Reduced
   * to a sustained rate on the assumption it is pressed on cooldown, which is what upstream does
   * whenever rage is under 70.
   */
  expect(bloodrageRagePerSecond()).toBeCloseTo(20 / 60, 10)
  // Improved Bloodrage is a Protection talent, so a Fury build never sees this branch — but the
  // ability itself scales, and the constant is sourced rather than assumed.
  expect(bloodrageRagePerSecond(2)).toBeCloseTo(26 / 60, 10)

  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)
  const untalented = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, {})
  const rage = untalented.breakdown.find((entry) => entry.label === 'Rage per second')!.value

  /*
   * Bloodrage is granted outright, so Endless Rage must not touch it — and Endless Rage does not
   * scale a whole swing either, only the swing-speed half of one. Both mistakes show up the same
   * way: the total rising by a full 25% of swing income. It must rise by strictly less than that,
   * and by strictly more than nothing.
   */
  const points = furyTalentPoints([['Endless Rage', 1]])
  const withEndlessRage = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, points)
  const talentedRage = withEndlessRage.breakdown.find((entry) => entry.label === 'Rage per second')!.value
  const swingIncome = rage - bloodrageRagePerSecond()

  expect(talentedRage, 'Endless Rage is worth something').toBeGreaterThan(rage)
  expect(
    talentedRage,
    'but not a full 25% of swing income — that would mean it scaled Bloodrage, or the damage half of a swing',
  ).toBeLessThan(swingIncome * 1.25 + bloodrageRagePerSecond())
})

test('the talents this model cannot express are reported rather than dropped', () => {
  // The ingest refuses what the closed-form model has nowhere to put, and says so per talent. That
  // list is the honest statement of what a Fury number is still missing.
  expect(unmodelledTalents.length).toBeGreaterThan(0)
  const named = unmodelledTalents.map((entry) => entry.talent).join(' ')
  expect(named).toMatch(/Deep Wounds/)
  // Death Wish was the cooldown named here until it was priced (2026-11-02); the one-charge ones still are refused.
  expect(named).toMatch(/Cold Blood/)
  expect(named).not.toMatch(/Death Wish/)
  for (const entry of unmodelledTalents) {
    expect(entry.reason.length, `${entry.talent} needs a real reason, not a placeholder`).toBeGreaterThan(20)
  }
})

test('damage taken is an encounter input, and it is what funds the rage dump', async () => {
  /*
   * The last rage source in TBC, and the only one a closed-form model of a DPS cannot derive: rage
   * is granted for damage **taken** as well as dealt. wowsims computes it per incoming hit, from a
   * damage stream this simulator does not have.
   *
   * So it is declared rather than guessed. The default is 0, which understates rage income and says
   * so, because how much a melee DPS takes is entirely fight-specific — any other default would be
   * an invented number wearing a measurement's clothes.
   */
  expect(rageFromDamageTaken(0)).toBe(0)
  // `damage * 2.5 / 274.7`, straight from sim/core/rage.go.
  expect(rageFromDamageTaken(274.7)).toBeCloseTo(2.5, 10)
  expect(rageFromDamageTaken(-100), 'negative incoming damage is not a thing').toBe(0)

  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)
  const points = furyTalentPoints([
    ['Cruelty', 5],
    ['Precision', 3],
    ['Flurry', 5],
    ['Improved Berserker Stance', 5],
    ['Dual Wield Specialization', 5],
    ['Unbridled Wrath', 5],
    ['Weapon Mastery', 2],
    ['Endless Rage', 1],
    ['Anger Management', 1],
    ['Improved Berserker Rage', 2],
  ])

  const at = (damageTakenPerSecond: number) =>
    calculateSimulation(character, gear, stats, 'Physical DPS', [], { ...defaultSimulationTarget, damageTakenPerSecond }, points)
  const rageOf = (result: ReturnType<typeof at>) => result.breakdown.find((entry) => entry.label === 'Rage per second')!.value
  const heroicStrikeOf = (result: ReturnType<typeof at>) => result.breakdown.find((entry) => /Heroic Strike/i.test(entry.label))?.value

  // Omitting the field must behave exactly as declaring zero, or the default is a hidden assumption.
  const omitted = calculateSimulation(character, gear, stats, 'Physical DPS', [], defaultSimulationTarget, points)
  expect(rageOf(omitted)).toBe(rageOf(at(0)))

  // At the default the rotation still cannot fund its dump — the finding this whole pass produced.
  expect(heroicStrikeOf(at(0)), 'no incoming damage means no surplus').toBeUndefined()
  expect(rageOf(at(0))).toBeLessThan(7.5)

  // Enough incoming damage and it does. The crossover sits around 250-300/sec, which is the number
  // worth knowing: it says how much of a real fight the zero default is leaving out.
  expect(heroicStrikeOf(at(500)), 'heavy incoming damage funds the dump').toBeGreaterThan(0)
  expect(rageOf(at(500))).toBeGreaterThan(7.5)

  /*
   * Linear in the coefficient rather than merely "goes up". Compared across a wide span and at low
   * precision on purpose: breakdown values are rounded to one decimal for display, so differencing
   * two of them carries up to 0.1 of rounding error — tight enough tolerance on a narrow span would
   * be testing the rounding rather than the model.
   */
  expect(rageOf(at(500)) - rageOf(at(100))).toBeCloseTo(rageFromDamageTaken(400), 0)
})

test('Endless Rage scales only the swing-speed term, not the whole swing', () => {
  /*
   * Easy to get wrong, and this code did get it wrong first: the tooltip reads "you generate 25% more
   * rage from damage dealt", but upstream writes
   *
   *     damage*(3.75/RageFactor) + HitFactor*BaseSwingSpeed*rageMultiplier
   *
   * so the damage-proportional half is untouched. Applying the multiplier to the whole swing
   * overstated the talent by enough to matter — it put talented rage income at 5.8 when it is 5.4.
   */
  const outcomes = { miss: 0.08, dodge: 0.065, parry: 0, glance: 0.24, block: 0, crit: 0.13, hit: 0.485 }
  const base = {
    damagePerLandedSwing: 400,
    swingsPerSecond: 0.5,
    baseSwingSpeed: 2.6,
    isOffHand: false,
    outcomes,
    glanceMultiplier: 0.75,
  }

  const untalented = rageFromOneSwing(base)
  const talented = rageFromOneSwing({ ...base, rageMultiplier: 1.25 })

  expect(talented).toBeGreaterThan(untalented)
  // If it multiplied the whole swing, this would be exactly 1.25.
  expect(talented / untalented, 'the damage half must not scale').toBeLessThan(1.25)

  // The difference must be exactly 25% of the swing-speed term alone.
  const swingSpeedTerm = MAIN_HAND_HIT_FACTOR * base.baseSwingSpeed * (1 - outcomes.miss + outcomes.crit)
  expect(talented - untalented).toBeCloseTo(0.25 * swingSpeedTerm, 10)
})

/*
 * ---------------------------------------------------------------------------------------------
 * Disclosure invariants.
 *
 * The Simulation tab's whole case for being worth showing is that it describes its own limits
 * honestly. Four of those descriptions turned out to be false in one sitting — the feature flag's
 * three reasons, the rotation summary's list of "unmodelled" rage sources, the stat-weights panel's
 * claim that haste is unread, and the upgrade finder's claim that most of the catalogue is
 * estimated. Every one had been true when written.
 *
 * That is the pattern worth fixing rather than the four instances: closing a gap never forces the
 * text describing it to change, so the text rots silently and a *wrong* caveat is worse than none.
 * These tests give each claim something that fails when it stops being true.
 * ---------------------------------------------------------------------------------------------
 */

test('a stat called unmodelled must actually score zero', () => {
  /*
   * The invariant that would have caught the haste bug on the day it appeared. `notModeledYet` says
   * "the engine does not read this", and a stat the engine does not read cannot move the result. So
   * a flagged stat scoring anything at all is a self-contradiction — which is exactly what haste was
   * doing, at 0.059 per point, while the panel told players it was unread.
   *
   * Only asserted in that direction. The reverse is not a defect: an unflagged stat can legitimately
   * score zero by being capped, which is the distinction the panel exists to draw.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')

  for (const [className, spec, race, faction] of [
    ['Warrior', 'Fury', 'Human', 'Alliance'],
    ['Hunter', 'Beast Mastery', 'Dwarf', 'Alliance'],
    ['Mage', 'Fire', 'Human', 'Alliance'],
    ['Priest', 'Holy', 'Human', 'Alliance'],
  ] as const) {
    const profile: CharacterProfile = { faction, race, className, spec }
    const specGear = normalizeGearForCharacter(defaultGear, className, spec)
    const role = getRoleForSpec(className, spec)
    const weights = calculateStatWeights(profile, specGear, role)

    for (const entry of weights.entries) {
      if (!entry.notModeledYet) continue
      expect(
        entry.perPoint,
        `${className} ${spec}: ${entry.label} is flagged "not modelled" but moves the result by ${entry.perPoint}`,
      ).toBe(0)
    }
  }

  // And the default character must still surface at least one genuinely unread stat, or the panel's
  // explanation is being rendered for an empty list.
  const furyWeights = calculateStatWeights(character, gear, 'Physical DPS')
  expect(furyWeights.entries.some((entry) => entry.notModeledYet)).toBe(true)
})

test('the rotation-coverage claim on the Simulation panel matches the ability data', () => {
  /*
   * The panel says how many specs layer real special attacks and how many run from a single
   * signature ability. That used to be a number **typed into the JSX** — and this comment used to
   * say "the panel says two specs" while the assertion below said five, which is the whole failure
   * in one place: the count was known to be wrong, written down twice, and connected to nothing.
   *
   * The Simulation tab (`WhatIsModelled` since port step 4) derives both figures from `getRotationAbilities`, so the sentence a player
   * reads cannot drift from this list. The assertion stays because it names *which* specs, which a
   * count cannot.
   */
  const multiAbility: string[] = []
  let singleAbility = 0

  for (const entry of tbcClasses) {
    for (const spec of entry.specs) {
      const count = getRotationAbilities(entry.className, spec).length
      expect(count, `${entry.className} ${spec} should have at least one rotational ability`).toBeGreaterThan(0)
      if (count > 1) multiAbility.push(`${entry.className} ${spec}`)
      else singleAbility += 1
    }
  }

  /*
   * Three since 2026-08-23, when Affliction got the rest of its rotation — Corruption, Curse of
   * Agony, Siphon Life and a Shadow Bolt filler alongside Unstable Affliction. Sorted rather than
   * listed in iteration order, so adding a class does not reorder the expectation.
   */
  expect([...multiAbility].sort(), 'five specs have a real multi-ability rotation').toEqual([
    'Priest Shadow',
    'Warlock Affliction',
    'Warlock Destruction',
    'Warrior Arms',
    'Warrior Fury',
  ])
  expect(singleAbility, 'and the other 22 are single-ability approximations').toBe(22)
})

test('a hunter fires the button they press all fight, at a rate with two stated ceilings', () => {
  /*
   * ROTATION-SCOPE stage 1. Steady Shot was catalogued, sourced and correct, and reached the
   * simulation nowhere: `resolveRotation` filtered on the literal `'Melee Special'`, so a hunter's
   * estimate was white auto-shot damage and did not so much as name the shot. Not missing data and
   * not a missing mechanism — one word in a filter.
   *
   * The rate is bounded by two things, both read off wowsims at the pinned commit rather than
   * judged here:
   *
   *   1. **The hunter GCD is locked at 1.5s and ranged haste does not reduce it** — upstream sets
   *      `IgnoreHaste: true` with that comment. The cast time *is* hasted, so it drops below the GCD
   *      and stops being the constraint.
   *   2. **One shot per auto-shot cycle.** Casting delays the next auto rather than clipping it, and
   *      upstream prices that delay and avoids paying it. A second shot inside one cycle would buy
   *      its damage by pushing a white shot back.
   */
  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Marksmanship' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Marksmanship')
  const stats = calculateStats(hunter, gear)
  const result = calculateSimulation(hunter, gear, stats, 'Physical DPS')

  // Named in the breakdown, which is the half that was missing entirely.
  const steady = result.breakdown.find((entry) => /Steady Shot/.test(entry.label))
  expect(steady, 'Steady Shot must reach the estimate, not just the catalogue').toBeDefined()
  expect(steady!.value, 'and contribute damage').toBeGreaterThan(0)

  // The white shot is still there underneath it: this layers on top rather than replacing.
  expect(result.breakdown.find((entry) => entry.label === 'Attack power')?.value).toBeGreaterThan(0)

  /*
   * The falsification test ROTATION-SCOPE asked for, stated before the work: the modelled rate must
   * not exceed the budget the spec actually has. Both ceilings are asserted rather than the one that
   * happens to bind with this gear.
   */
  const steadyShot = getRotationAbilities('Hunter', 'Marksmanship').find((a) => a.name === 'Steady Shot')!
  const rangedSpeed = gear['Ranged']?.item?.weaponSpeed
  expect(rangedSpeed, 'the default hunter set must have something to shoot with').toBeGreaterThan(0)

  const rate = computeUsageRate(steadyShot, { rangedSwingSeconds: rangedSpeed }).usesPerSecond
  expect(rate, 'never more often than the 1.5s hunter GCD allows').toBeLessThanOrEqual(1 / 1.5 + 1e-9)
  expect(rate, 'and never more than one per auto-shot cycle').toBeLessThanOrEqual(1 / rangedSpeed! + 1e-9)
  expect(computeUsageRate(steadyShot, { rangedSwingSeconds: rangedSpeed }).basis).toBe('weave')

  /*
   * The GCD ceiling is the one that binds only at speeds no TBC bow reaches, so it is exercised
   * directly rather than left to a gear change to discover.
   */
  const fast = computeUsageRate(steadyShot, { rangedSwingSeconds: 0.8 })
  expect(fast.usesPerSecond).toBeCloseTo(1 / 1.5, 6)
  expect(fast.explanation, 'and it says which ceiling it hit').toMatch(/global cooldown/)

  // Nothing equipped to shoot with is a stated exclusion, not a silent zero.
  const bare = computeUsageRate(steadyShot, {})
  expect(bare.usesPerSecond).toBe(0)
  expect(bare.basis).toBe('unmodelled')
  expect(bare.explanation).toMatch(/ranged slot/)
})

test('all three hunter specs gain the shot, and no other spec moves', () => {
  /*
   * All three trees run the same Steady Shot weave in TBC — the specs differ in what they layer on
   * top, which their own notes record — so all three must gain it. And the refactor that let a
   * ranged special through must not have touched the melee path it shares a function with, which is
   * the other half of what this asserts.
   */
  const gearFor = (spec: TbcSpec) => normalizeGearForCharacter(defaultGear, 'Hunter', spec)

  for (const spec of ['Beast Mastery', 'Marksmanship', 'Survival'] as const) {
    const character: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec }
    const gear = gearFor(spec)
    const stats = calculateStats(character, gear)
    const result = calculateSimulation(character, gear, stats, 'Physical DPS')

    expect(
      result.breakdown.some((entry) => /Steady Shot/.test(entry.label)),
      `${spec} should fire Steady Shot`,
    ).toBe(true)

    /*
     * The mana the rate assumes is shown rather than buried. `StatBlock` has no mana field, so the
     * shot is not capped by mana — and an estimate that quietly assumed infinite mana without saying
     * so would be exactly the kind of confident silence this project keeps correcting.
     */
    const mana = result.breakdown.find((entry) => entry.label === 'Mana per second spent')
    expect(mana, `${spec} must show what the rate costs`).toBeDefined()
    expect(mana!.value).toBeGreaterThan(0)
  }

  // A melee spec shares `resolveRotation` and must be untouched: no ranged special, no mana row.
  const fury: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const furyGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const furyResult = calculateSimulation(fury, furyGear, calculateStats(fury, furyGear), 'Physical DPS')
  expect(furyResult.breakdown.some((entry) => /Steady Shot/.test(entry.label))).toBe(false)
  expect(furyResult.breakdown.some((entry) => entry.label === 'Mana per second spent')).toBe(false)
  expect(furyResult.breakdown.some((entry) => /Bloodthirst/.test(entry.label)), 'its own specials still land').toBe(true)
})

test('a second energy ability would cost a cat more than it pays, until a bleed exists', () => {
  /*
   * ROTATION-SCOPE listed Feral in stage 2 as "gets its second and third buttons", on the reasoning
   * that Mangle (Cat) is sourced and computable from a fixed energy cost. Both halves of that are
   * true and the conclusion is still wrong, which is why this is a test rather than a paragraph.
   *
   * **Energy is the binding budget and Shred is the more efficient way to spend it.** The resolver
   * hands the budget out in priority order, so a second energy ability does not add damage — it
   * moves damage from a better use to a worse one.
   *
   * **And Mangle's debuff does not pay the difference back**, which is the part that was mis-recorded
   * in this repo's own data. Upstream implements the TBC aura as
   * `PeriodicPhysicalDamageTakenMultiplier *= 1.3` for 12s: **periodic physical damage only**. Shred
   * is direct damage and is not multiplied by it. The "Shred and Ravage" wording people remember is
   * from a later expansion.
   *
   * So Rake was the prerequisite rather than the sibling.
   *
   * **That prerequisite is met now**, and this comment is kept rather than deleted because the
   * conclusion it reached has changed while the measurement it made has not. Rake and Rip landed on
   * 2026-08-27, so Mangle's debuff finally has periodic physical damage to multiply — the reason it
   * was refused is gone. What is asserted below still holds and is still worth holding: Shred returns
   * more damage per point of energy than Mangle does *directly*. Whether the 30% on two bleeds now
   * pays that difference back is an open question and the next piece of Feral work, not something
   * this test answers.
   */
  const shred = getRotationAbilities('Druid', 'Feral').find((ability) => ability.name === 'Shred')!
  expect(shred.resource?.type).toBe('Energy')

  const attackPower = 1100

  /*
   * Mangle is not in the ability data — that is the point — so it is built here from the constants
   * this repo already sourced into Shred's own notes: rank 3, spell 33983, 45 energy, 160% of
   * un-normalised cat-form weapon damage plus a flat 264.
   */
  const mangle = {
    ...shred,
    name: 'Mangle (Cat)',
    spellId: 33983,
    resource: { type: 'Energy' as const, cost: 45 },
    scaling: {
      basis: 'weapon damage' as const,
      weaponDamageMultiplier: 1.6,
      normalizedWeaponDamage: false,
      flatWeaponDamageBonus: 264,
    },
  }

  const perEnergy = (ability: typeof shred) =>
    computeSpecialDamagePerUse(ability, CAT_FORM_WEAPON, undefined, attackPower) / ability.resource!.cost

  const shredPerEnergy = perEnergy(shred)
  const manglePerEnergy = perEnergy(mangle)

  expect(shredPerEnergy, 'Shred is the more efficient use of a cat\'s energy').toBeGreaterThan(manglePerEnergy)

  /*
   * Quantified, because "worse" and "4% worse" are different claims and only one of them is
   * checkable. Maintaining Mangle on its 12s debuff costs 45/12 = 3.75 of the 10 energy/sec.
   */
  const shredOnly = shredPerEnergy * ENERGY_PER_SECOND
  const mangleUpkeep = 45 / 12
  const withMangle = manglePerEnergy * mangleUpkeep + shredPerEnergy * (ENERGY_PER_SECOND - mangleUpkeep)

  expect(withMangle, 'maintaining Mangle is a net loss while nothing bleeds').toBeLessThan(shredOnly)
  expect((shredOnly - withMangle) / shredOnly).toBeCloseTo(0.037, 2)

  // And the resolver really does spend the whole budget on the first ability, which is what makes
  // the priority order decisive rather than cosmetic.
  const rate = computeUsageRate(shred)
  expect(rate.basis).toBe('energy')
  expect(rate.usesPerSecond * shred.resource!.cost).toBeCloseTo(ENERGY_PER_SECOND, 6)
})

test('an Enhancement shaman is paid for the imbue their damage actually comes from', () => {
  /*
   * ROTATION-SCOPE filed Enhancement under "gets its second and third buttons". It does not need
   * one: the spec's own ability notes already said its damage "is dominated by Windfury Weapon procs
   * on white swings", and the model counted none of them. A weapon imbue is not a rotational
   * ability, which is why this is not a `SignatureAbility` and why the stage was re-scoped.
   */
  const shaman: CharacterProfile = { faction: 'Alliance', race: 'Draenei', className: 'Shaman', spec: 'Enhancement' }
  const gear = normalizeGearForCharacter(defaultGear, 'Shaman', 'Enhancement')
  const stats = calculateStats(shaman, gear)
  const result = calculateSimulation(shaman, gear, stats, 'Physical DPS')

  const windfury = result.breakdown.find((entry) => entry.label === 'Windfury Weapon DPS')
  expect(windfury, 'Windfury must reach the estimate').toBeDefined()
  expect(windfury!.value).toBeGreaterThan(0)

  // The proc rate is reported too, because a damage figure with no rate behind it cannot be checked.
  const rate = result.breakdown.find((entry) => entry.label === 'Windfury procs per minute')
  expect(rate, 'the rate has to be visible for the damage to be checkable').toBeDefined()
  expect(rate!.value).toBeGreaterThan(0)

  /*
   * Stormstrike is still there underneath it. Windfury is white damage folded into the swing model
   * rather than a special layered on top, and the two must not have displaced each other.
   */
  expect(result.breakdown.some((entry) => /Stormstrike DPS/.test(entry.label))).toBe(true)

  /*
   * And the mana row reaches this spec too. It was added for the hunter shot weave, but Stormstrike
   * is mana-costed as well and nothing caps either on mana, so the disclosure belongs on both —
   * verified in the running app rather than assumed, which is how the hunter-only wording in the
   * docs was caught.
   */
  const mana = result.breakdown.find((entry) => entry.label === 'Mana per second spent')
  expect(mana, 'Stormstrike costs mana and nothing caps it, so the drain must be visible').toBeDefined()
  expect(mana!.value).toBeGreaterThan(0)

  // No other melee class carries the imbue — a Warrior must show no such row.
  const fury: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const furyGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const furyResult = calculateSimulation(fury, furyGear, calculateStats(fury, furyGear), 'Physical DPS')
  expect(furyResult.breakdown.some((entry) => /Windfury/.test(entry.label))).toBe(false)
})

test('Windfury is bounded by the swing rate and by its internal cooldown, whichever is slower', () => {
  /*
   * Same shape as the hunter shot weave, and asserted the same way: the ceiling that binds today is
   * not the only one that has to be right. Both constants are read from wowsims at the pinned commit
   * rather than from the tooltip, which states neither.
   */
  const damagePerExtraAttack = 500

  // A Phase 2 main hand: roughly one proc per 17 seconds, nowhere near the cooldown ceiling.
  const slow = estimateWindfury({
    mainHandSwingsPerSecond: 1 / 2.7,
    landedFraction: 0.7,
    damagePerExtraAttack,
  })
  expect(slow.procsPerSecond).toBeCloseTo((1 / 2.7) * 0.7 * WINDFURY_PROC_CHANCE, 6)
  expect(slow.limitedByInternalCooldown, 'no Phase 2 weapon speed reaches the cap').toBe(false)
  expect(slow.dps).toBeCloseTo(slow.procsPerSecond * WINDFURY_EXTRA_ATTACKS * damagePerExtraAttack, 6)

  /*
   * Pushed past it, the 3s internal cooldown takes over. This is the branch a bare percentage model
   * would have got wrong, and nothing in Phase 2 gear exercises it — which is exactly why it is
   * tested directly rather than left for a future weapon to discover.
   */
  const fast = estimateWindfury({
    mainHandSwingsPerSecond: 10,
    landedFraction: 1,
    damagePerExtraAttack,
  })
  expect(fast.procsPerSecond).toBeCloseTo(1 / WINDFURY_INTERNAL_COOLDOWN_SECONDS, 6)
  expect(fast.limitedByInternalCooldown).toBe(true)

  /*
   * Linear in the swing rate below the cap, which is the closed form's load-bearing assumption: the
   * extra attacks carry `ProcMaskEmpty` upstream and cannot re-proc, so there is no cascade.
   */
  const half = estimateWindfury({ mainHandSwingsPerSecond: 0.2, landedFraction: 0.7, damagePerExtraAttack })
  const double = estimateWindfury({ mainHandSwingsPerSecond: 0.4, landedFraction: 0.7, damagePerExtraAttack })
  expect(double.procsPerSecond).toBeCloseTo(half.procsPerSecond * 2, 6)

  // A swing that never lands cannot roll the proc, because upstream gates it on Landed().
  expect(estimateWindfury({ mainHandSwingsPerSecond: 1, landedFraction: 0, damagePerExtraAttack }).dps).toBe(0)

  // And the bonus attack power is the rank 5 figure, not the relic-boosted one.
  expect(WINDFURY_BONUS_ATTACK_POWER, 'Totem of the Astral Winds raises this to 555 and is not modelled').toBe(475)
})

test('a Retribution paladin is paid for the Holy damage that is most of their output', () => {
  /*
   * The spec's own notes said it before this existed: "Retribution's actual damage is dominated by
   * auto attacks with Seal of Blood (Horde) or Seal of Command (Alliance) proccing on them, plus
   * Judgement on cooldown". None of it was counted, and the same notes called Ret "the physical spec
   * where the special-attack share of damage is smallest" without noticing that the missing share was
   * not special-attack damage at all.
   */
  const forFaction = (faction: 'Alliance' | 'Horde', race: TbcRace) => {
    const character: CharacterProfile = { faction, race, className: 'Paladin', spec: 'Retribution' }
    const gear = normalizeGearForCharacter(defaultGear, 'Paladin', 'Retribution')
    return calculateSimulation(character, gear, calculateStats(character, gear), 'Physical DPS')
  }

  const horde = forFaction('Horde', 'Blood Elf')
  const alliance = forFaction('Alliance', 'Human')

  // Each faction is told which seal it is actually running, rather than a generic "Holy damage" row.
  expect(horde.breakdown.some((entry) => entry.label === 'Seal of Blood DPS')).toBe(true)
  expect(horde.breakdown.some((entry) => entry.label === 'Judgement of Blood DPS')).toBe(true)
  expect(alliance.breakdown.some((entry) => entry.label === 'Seal of Command DPS')).toBe(true)
  expect(alliance.breakdown.some((entry) => entry.label === 'Judgement of Command DPS')).toBe(true)

  // And never the other faction's seal, which is the whole point of splitting them.
  expect(alliance.breakdown.some((entry) => /Blood/.test(entry.label))).toBe(false)
  expect(horde.breakdown.some((entry) => /Command/.test(entry.label))).toBe(false)

  /*
   * The gap is enormous and it is real: Judgement of Blood deals 295-325 where Judgement of Command
   * deals 68-73, which is why Horde Retribution led for the whole of early TBC. Modelling one seal
   * for both factions would have been wrong by roughly a factor of four on that component.
   */
  const judgement = (result: typeof horde, label: string) =>
    result.breakdown.find((entry) => entry.label === label)!.value

  expect(judgement(horde, 'Judgement of Blood DPS')).toBeGreaterThan(
    judgement(alliance, 'Judgement of Command DPS') * 3,
  )
  expect(horde.scoreExact, 'and it reaches the headline').toBeGreaterThan(alliance.scoreExact)
})

test('Holy damage is not reduced by armor, and the physical damage beside it still is', () => {
  /*
   * The invariant this whole change turns on, and the one that would have been silently wrong if the
   * seal had been folded into `rawDps` like every other damage source on this path: **armor reduces
   * physical damage and nothing else**. Against this app's own target that is a ~42% difference.
   *
   * Asserted by moving the target's armor rather than by reading the code — three armor debuffs
   * strip 4,010 points, so the physical rows must move and the Holy rows must not.
   */
  const character: CharacterProfile = { faction: 'Horde', race: 'Blood Elf', className: 'Paladin', spec: 'Retribution' }
  const gear = normalizeGearForCharacter(defaultGear, 'Paladin', 'Retribution')
  const stats = calculateStats(character, gear)

  const bare = calculateSimulation(character, gear, stats, 'Physical DPS')
  const sundered = calculateSimulation(character, gear, stats, 'Physical DPS', [
    'sunder-armor',
    'curse-of-recklessness',
    'faerie-fire',
  ])

  const row = (result: typeof bare, label: string) => result.breakdown.find((entry) => entry.label === label)!.value

  // The armor debuffs did what they say, so this is a real comparison rather than two identical runs.
  expect(row(sundered, 'Armor mitigation')).toBeLessThan(row(bare, 'Armor mitigation'))

  // Physical: Crusader Strike lands harder through thinner armor.
  expect(row(sundered, 'Crusader Strike DPS')).toBeGreaterThan(row(bare, 'Crusader Strike DPS'))

  // Holy: identical, because armor was never touching it.
  expect(row(sundered, 'Seal of Blood DPS'), 'Holy damage ignores armor entirely').toBe(
    row(bare, 'Seal of Blood DPS'),
  )
  expect(row(sundered, 'Judgement of Blood DPS')).toBe(row(bare, 'Judgement of Blood DPS'))

  // And the summary says so, since a number that behaves differently needs to explain itself.
  expect(bare.summary).toMatch(/armor does not reduce them/i)
})

test('a procs-per-minute rate is normalised for weapon speed, and is not multiplied by it again', () => {
  /*
   * The easy way to get PPM wrong. Chance per swing is `PPM * speed / 60`, so the rate per second is
   * `PPM / 60` whatever is equipped — multiplying by the swing rate as well would hand a fast weapon
   * a proc rate it does not have. Seal of Command is the only PPM effect in this simulator, so the
   * unit is pinned here rather than left implicit.
   */
  const base = {
    faction: 'Alliance' as const,
    landedFraction: 1,
    mainHandSwingDamage: 1000,
    spellPower: 0,
    critChance: 0,
  }

  const slow = estimatePaladinHolyDamage({ ...base, mainHandSwingsPerSecond: 1 / 3.6 })
  const fast = estimatePaladinHolyDamage({ ...base, mainHandSwingsPerSecond: 1 / 1.8 })
  expect(fast.sealDps, 'a faster weapon does not proc Seal of Command more often').toBe(slow.sealDps)

  // The rate itself: 7 PPM at full landing is 7/60 procs per second, at 70% of a 1000 swing.
  expect(slow.sealDps).toBeCloseTo((SEAL_OF_COMMAND_PROCS_PER_MINUTE / 60) * 1000 * 0.7, 6)

  /*
   * Seal of Blood is the opposite shape and must scale with the swing rate, because it fires on every
   * landed hit rather than on a proc. Asserting both together is what keeps the two from being
   * "simplified" into one code path later.
   */
  const hordeSlow = estimatePaladinHolyDamage({ ...base, faction: 'Horde', mainHandSwingsPerSecond: 1 / 3.6 })
  const hordeFast = estimatePaladinHolyDamage({ ...base, faction: 'Horde', mainHandSwingsPerSecond: 1 / 1.8 })
  expect(hordeFast.sealDps).toBeCloseTo(hordeSlow.sealDps * 2, 6)

  // A swing that never lands carries no Holy damage with it, for either seal.
  const whiffing = estimatePaladinHolyDamage({ ...base, mainHandSwingsPerSecond: 1, landedFraction: 0 })
  expect(whiffing.sealDps).toBe(0)
  // The judgement is on a cooldown rather than a swing, so it keeps going regardless.
  expect(whiffing.judgementDps).toBeGreaterThan(0)
})

test('the emphasis in a spec note renders as emphasis, not as asterisks', async ({ page }) => {
  /*
   * The researched notes are authored with `**bold**` and were rendered as plain text, so a player
   * read the asterisks. A small thing, on the one surface whose entire job is being read — and the
   * oldest of them ("**Feral Attack Power**") had been sitting there since the Feral weapon model
   * was written.
   *
   * Retribution is the note with the most of them, and the one a reader is most likely to need,
   * because Holy damage behaving differently from everything else on the page has to explain itself.
   */
  await openApp(page)
  await (await characterField(page, 'Class')).selectOption('Paladin')
  await (await characterField(page, 'Specialization')).selectOption('Retribution')

  await runSimulation(page)

  const note = page.getByTestId('simulation-spec-note')
  await expect(note).toBeVisible()
  await expect(note, 'the note really is the Retribution one').toContainText(/Crusader Strike/i)
  await expect(note, 'no raw markers reach the reader').not.toContainText('**')
  await expect(note.locator('strong'), 'and the emphasis is real markup').not.toHaveCount(0)

  /*
   * The assertion above would pass just as happily on a note with no emphasis in it, so this pins
   * that there was something to render. Exactly two specs carry emphasis today; the count is
   * deliberately not asserted, because adding emphasis to a note should not fail a test.
   */
  const authored = getSignatureAbility('Paladin', 'Retribution')?.notes ?? ''
  expect(authored, 'the source note is authored with emphasis').toContain('**')
})

test('Shaman Flurry is ingested, and carries the constant that made it Warrior-shaped', () => {
  /*
   * Flurry sat in `SHAMAN_SKIPPED` with a precise reason: "Shaman has its own Flurry at a different
   * rank scale; the analytic derivation is Warrior-shaped and would need re-checking against the
   * Shaman ranks before being reused."
   *
   * Checked, and the difference is a single constant. Upstream computes
   * `bonus := 1.05 + 0.05*float64(shaman.Talents.Flurry)` against the Warrior's
   * `bonus := 1 + 0.05*...` — the same slope plus a flat 5% for owning the talent, which is why the
   * Shaman ranks read 10/15/20/25/30% where the Warrior reads 5/10/15/20/25%. `baseBonus` carries it,
   * and the 3-stack aura derivation was reusable untouched.
   *
   * This matters out of proportion to its size: the reference parse has Flurry at **94.16% uptime**,
   * and it scales white damage *and* the Windfury proc rate, so it sits underneath both of the two
   * largest gaps in the model.
   */
  const flurry = rawTalentEffects.effects.find((effect) => effect.className === 'Shaman' && effect.talent === 'Flurry')
  expect(flurry, 'Shaman Flurry must be ingested rather than skipped').toBeDefined()
  expect(flurry!.kind).toBe('flurryHaste')
  expect(flurry!.perRank).toBe(0.05)
  expect(flurry!.baseBonus, 'the constant is what made this a different rank scale').toBe(0.05)

  // 5/5 is +30%, which is the in-game value and the thing a wrong shape would have missed by 5%.
  const maxed = deriveTalentModifiers({ [flurry!.talentId]: 5 })
  expect(maxed.flurryBonus).toBeCloseTo(1.3, 6)

  // Rank 1 is +10%, not +5% — the half of the scale a Warrior-shaped derivation would have got wrong.
  expect(deriveTalentModifiers({ [flurry!.talentId]: 1 }).flurryBonus).toBeCloseTo(1.1, 6)

  // And no points is still the identity, which is the invariant the whole talent system rests on.
  expect(deriveTalentModifiers({}).flurryBonus).toBe(1)

  // Warrior's is untouched by the new field: same slope, no constant.
  const warrior = rawTalentEffects.effects.find((effect) => effect.className === 'Warrior' && effect.talent === 'Flurry')!
  expect(warrior.baseBonus ?? 0, 'the Warrior version has no constant').toBe(0)
  expect(deriveTalentModifiers({ [warrior.talentId]: 5 }).flurryBonus).toBeCloseTo(1.25, 6)
})

test('Windfury rolls on both hands, and the proc rate is the one a real log shows', () => {
  /*
   * Calibrated against the repo owner's Hydross parse rather than against upstream's constants, and
   * the two disagree — which is the point of having a log.
   *
   * The parse: 136 melee swings in 116 seconds, 118 of them landing, and 41 `Windfury Attack` hits
   * across two rows. At two attacks per proc that is **20.5 procs, or 10.6 per minute**, against
   * 1.017 landed swings per second — an implied **17.4%** per landed swing.
   *
   * Upstream carries 0.2 for one imbued hand and **0.36 for both**. Taken literally as a per-swing
   * chance, 0.36 predicts 18.3 procs per minute — nearly double what the log records. 0.2 on each
   * hand predicts 10.1, inside 5% of observed. So the model rolls 20% per landed swing per hand, and
   * `weaponImbues.ts` says why it declines the 0.36.
   */
  const perHandSwings = 0.5
  const landedFraction = 0.868

  const dual = estimateWindfury({
    mainHandSwingsPerSecond: perHandSwings,
    offHandSwingsPerSecond: perHandSwings,
    landedFraction,
    damagePerExtraAttack: 1000,
    damagePerOffHandExtraAttack: 500,
  })

  // Both hands roll, so the rate is driven by the combined landed swings.
  const expected = (perHandSwings * 2 * landedFraction) * WINDFURY_PROC_CHANCE
  expect(dual.procsPerSecond).toBeCloseTo(expected, 6)
  expect(dual.procsPerSecond * 60, 'within a proc a minute of the parse').toBeCloseTo(10.4, 0)

  // The off hand contributes real damage, at half the main hand's, matching the 2.0k/962.2 the log
  // reports for the two rows.
  expect(dual.offHandDps).toBeCloseTo(dual.mainHandDps / 2, 6)
  expect(dual.dps).toBeCloseTo(dual.mainHandDps + dual.offHandDps, 6)

  /*
   * A single imbued hand halves the proc rate, because the off hand is no longer rolling. This is the
   * behaviour the model had for every shaman before the parse showed two Windfury rows.
   */
  const single = estimateWindfury({
    mainHandSwingsPerSecond: perHandSwings,
    landedFraction,
    damagePerExtraAttack: 1000,
  })
  expect(single.procsPerSecond).toBeCloseTo(dual.procsPerSecond / 2, 6)
  expect(single.offHandDps).toBe(0)

  /*
   * **One internal cooldown, shared between the hands.** Upstream registers a single aura holding
   * both spells, so a dual-wielder cannot roll two independent cooldowns — capping per hand would
   * have allowed twice the procs the aura permits.
   */
  const fast = estimateWindfury({
    mainHandSwingsPerSecond: 10,
    offHandSwingsPerSecond: 10,
    landedFraction: 1,
    damagePerExtraAttack: 1000,
    damagePerOffHandExtraAttack: 500,
  })
  expect(fast.procsPerSecond).toBeCloseTo(1 / WINDFURY_INTERNAL_COOLDOWN_SECONDS, 6)
  expect(fast.limitedByInternalCooldown).toBe(true)
})

/*
 * `bestCaseSimulation` lived here: a spec in its own rank-1 BiS with every buff, consumable and target
 * debuff and its sourced talents, the strongest character this app can describe. It moved, unchanged,
 * to `src/features/simulator/bestCase.ts` in port step 4 (2026-10-17), because the Simulation tab's
 * "how far to trust it" panel draws the same table this test pins. The reasons behind each choice in
 * it went with it.
 */

/**
 * wowsims' own stored results at the pinned commit (`sim/<class>/Test<Spec>.results` @3301fca), full
 * buffs, one target: the stats it worked out (`CharacterStats-Default`, its school's spell power added),
 * and the DPS it got over its two fight lengths, 300 and 60 seconds (`test_utils.go`). Fire, Frost and
 * Elemental wear Phase 1 gear, as does the first Balance; Shadow Phase 3; Destruction Phase 4.
 *
 * A second yardstick beside the logs, read on 2027-01-01, because it answers a question the logs cannot:
 * whether a spec that reads high is counted twice. `aboveLogs` is the highest of its stored results for
 * the spec in Phase 1 or 2 gear, which is what shows that an ideal fight passes the 95th percentile.
 */
const wowsimsRuns: readonly {
  className: TbcClass
  spec: TbcSpec
  race: TbcRace
  stats: { spellPower: number; spellHitRating: number; spellCritRating: number; spellHasteRating?: number; mp5: number }
  debuffs: readonly string[]
  /** Bloodlust and Drums of Battle, where its buff list has them. */
  lust?: true
  drums?: true
  /** Its improved Curse of the Elements is 13%, this app's 10%. */
  improvedCurse?: true
  long: number
  short: number
  aboveLogs?: number
}[] = [
  { className: 'Mage', spec: 'Fire', race: 'Troll', stats: { spellPower: 978 + 351, spellHitRating: 197, spellCritRating: 592, mp5: 100 }, debuffs: ['curse-of-elements', 'misery', 'improved-scorch', 'improved-seal-of-the-crusader'], lust: true, drums: true, improvedCurse: true, long: 1569.8, short: 2356.3, aboveLogs: 1569.8 },
  { className: 'Mage', spec: 'Frost', race: 'Troll', stats: { spellPower: 978 + 80, spellHitRating: 197, spellCritRating: 592, mp5: 100 }, debuffs: ['curse-of-elements', 'misery', 'winters-chill', 'improved-seal-of-the-crusader'], lust: true, drums: true, improvedCurse: true, long: 1633.2, short: 2215.9, aboveLogs: 1633.2 },
  { className: 'Shaman', spec: 'Elemental', race: 'Troll', stats: { spellPower: 1157 + 123, spellHitRating: 112, spellCritRating: 693, mp5: 334 }, debuffs: ['misery', 'improved-seal-of-the-crusader'], lust: true, drums: true, long: 1512, short: 1858.3, aboveLogs: 1512 },
  { className: 'Druid', spec: 'Balance', race: 'Tauren', stats: { spellPower: 1003 + 352, spellHitRating: 160, spellCritRating: 536, mp5: 228 }, debuffs: ['curse-of-elements', 'misery'], drums: true, improvedCurse: true, long: 1307.8, short: 1356.3, aboveLogs: 1439.4 },
  { className: 'Priest', spec: 'Shadow', race: 'Undead', stats: { spellPower: 1323 + 238, spellHitRating: 175, spellCritRating: 559, spellHasteRating: 177, mp5: 142 }, debuffs: ['curse-of-elements', 'misery', 'shadow-weaving'], improvedCurse: true, long: 1519.7, short: 1543.3 },
  { className: 'Warlock', spec: 'Destruction', race: 'Human', stats: { spellPower: 1463 + 134, spellHitRating: 189, spellCritRating: 596, spellHasteRating: 208, mp5: 50 }, debuffs: ['curse-of-elements', 'misery'], lust: true, drums: true, improvedCurse: true, long: 1827.9, short: 2297 },
]

test("on wowsims' own stats, no caster reads above what wowsims gets", () => {
  /*
   * **The check for something counted twice, and it needs no players.** The same stats, debuffs and
   * talents into both models: what this one leaves out (trinkets, a meta gem's crit damage, the Water
   * Elemental, cooldowns lined up with Bloodlust) makes it read low, and nothing but a double count or
   * a cost left out makes it read high. Bloodlust and Drums are averaged over the fight by hand here,
   * because the app's own Bloodlust assumes a fight of 116 seconds.
   *
   * Over 60 seconds mana is no limit to either, so every spec must read below. Over 300, wowsims' Fire
   * Mage runs out (it drinks Flame Caps instead of mana gems) and this model has no mana to run out
   * of, so it is allowed the tenth it reads above.
   */
  const ratios: string[] = []
  for (const run of wowsimsRuns) {
    const points = talentBuilds.builds.find((build) => build.className === run.className && build.spec === run.spec)!.points as Record<number, number>
    const at = (seconds: 300 | 60) => {
      const drums = run.drums ? (80 * Math.ceil(seconds / 120) * 30) / seconds : 0
      const lust = run.lust ? (30 * 40) / seconds : 0
      const stats = {
        ...emptyStats,
        ...run.stats,
        spellHasteRating: (run.stats.spellHasteRating ?? 0) + drums + lust * RATING_PER_PERCENT.spellHaste,
      }
      const character: CharacterProfile = { faction: 'Horde', race: run.race, className: run.className, spec: run.spec }
      const { scoreExact } = calculateSimulation(character, defaultGear, stats, 'Caster DPS', run.debuffs, undefined, points)
      return (scoreExact * (run.improvedCurse ? 1.13 / 1.1 : 1)) / (seconds === 300 ? run.long : run.short)
    }
    const [long, short] = [at(300), at(60)]
    ratios.push(`${run.spec} ${long.toFixed(2)} / ${short.toFixed(2)}`)
    const name = `${run.spec} ${run.className}`
    expect(short, `${name} over 60 seconds: above wowsims is something counted twice`).toBeLessThan(1)
    expect(long, `${name} over 300 seconds`).toBeLessThan(run.spec === 'Fire' ? 1.12 : 1)
    expect(long, `${name} is the same spec, not a fraction of it`).toBeGreaterThan(0.75)
  }
  console.log(`\nOn wowsims' stats, this model over wowsims (300s / 60s): ${ratios.join(', ')}`)
})

test('every DPS spec is measured against what players actually parse', () => {
  /*
   * **The simulator had no way to be wrong.** Every number it produced was internally consistent and
   * nothing compared any of them to reality, so a spec reading 522 where players do 1,693 looked
   * exactly like a spec reading correctly. `featureFlags.ts` has claimed "roughly 4x low" on one
   * person's judgement for months.
   *
   * This is that judgement turned into a measurement, against `dpsReference` — each spec's 95th
   * percentile in the logs for the phase this app is scoped to. The table it prints is the point of the test; the
   * assertions below are the parts that can fail.
   */
  const rows: { spec: string; modelled: number; target: number; ratio: number; slots: number; thin?: string }[] = []

  for (const entry of tbcClasses) {
    for (const spec of entry.specs) {
      const role = getRoleForSpec(entry.className, spec)
      const reference = getDpsReference(entry.className, spec)

      if (role !== 'Physical DPS' && role !== 'Caster DPS') {
        expect(reference, `${entry.className} ${spec} is not DPS and must not have a DPS reference`).toBeUndefined()
        continue
      }

      expect(reference, `${entry.className} ${spec} is a DPS spec and needs a reference`).toBeDefined()

      const { result, slots } = bestCaseSimulation(entry.className, spec, role)
      rows.push({
        spec: `${entry.className} ${spec}`,
        modelled: Math.round(result.scoreExact),
        target: reference!.dps,
        ratio: reference!.dps / result.scoreExact,
        slots,
        thin: reference!.thin,
      })
    }
  }

  rows.sort((a, b) => b.ratio - a.ratio)
  console.log(`\nDPS calibration vs ${DPS_REFERENCE_SOURCE}`)
  console.log('spec'.padEnd(26), 'modelled'.padStart(9), 'target'.padStart(7), 'ratio'.padStart(6), 'bis slots'.padStart(10))
  for (const row of rows) {
    console.log(
      row.spec.padEnd(26),
      String(row.modelled).padStart(9),
      String(row.target).padStart(7),
      (row.ratio.toFixed(1) + 'x').padStart(6),
      String(row.slots).padStart(10),
    )
  }

  /*
   * **Which specs are measured against a real build, and which are not.** Printed beside the table
   * because the two are not the same measurement: a sourced spec is compared at a build a raider
   * plays, and a spec without one at a synthetic one-tree fill. Mixing them silently would make the
   * column look more uniform than it is. Since 2026-11-19 none is left on the fill: wowsims' UI files
   * gave Marksmanship, Affliction and Demonology their builds.
   */
  console.log(
    `
${talentBuilds.buildCount - 2} of 20 specs use a wowsims raiding build, Subtlety and Marksmanship a guide's; one-tree fill: ` +
      talentBuilds.unsourced
        .filter((u) => !calibrationBuildFor(u.className, u.spec))
        .map((u) => `${u.className} ${u.spec}`)
        .join(', '),
  )
  // Twenty stored presets, which the Talents tab loads; the best case swaps Subtlety's and Marksmanship's (below).
  // Seventeen from the Go files, and three more from wowsims' UI files since 2026-11-19.
  expect(talentBuilds.buildCount, 'twenty sourced builds').toBe(20)
  expect(talentBuilds.unsourced, 'and none without one').toHaveLength(0)

  /*
   * **Two honest consequences of using real builds, recorded rather than smoothed over.**
   *
   * Upstream's Subtlety preset is not a Subtlety build. wowsims' `HemoTalents` lists 38 points and 34
   * of them are Combat, so a log, which files a spec by the tree holding the most points, would call
   * it Combat, and measuring it against what Subtlety players parse compared a Combat build with
   * them. Once Dual Wield Specialization was modelled (2026-10-31) it read 1,295 against their 1,292
   * and failed the bound below, with nothing counted twice. So Subtlety is measured at Warcraft
   * Tavern's 20/0/41 instead (`calibrationBuilds.ts`), and the Talents tab keeps wowsims' preset.
   * And upstream's Destruction build takes Demonic Sacrifice for **+15% Shadow**, which reaches none
   * of this repo's Destruction rotation, because that rotation is Immolate and Incinerate and both
   * are Fire. Upstream's own Destruction casts Shadow Bolt; ours does not. Neither is a defect in the
   * model, and both are reasons a ratio can move for a reason that is not the model.
   */
  const rogueTrees = getTalentData('Rogue')!.trees
  const pointsByTree = (points: Record<string | number, number>) =>
    Object.fromEntries(
      rogueTrees.map((tree) => [tree.spec, tree.talents.reduce((sum, talent) => sum + (points[talent.id] ?? 0), 0)]),
    ) as Record<'Assassination' | 'Combat' | 'Subtlety', number>
  const storedSubtlety = pointsByTree(talentBuilds.builds.find((build) => build.spec === 'Subtlety')!.points)
  expect(storedSubtlety.Combat, "upstream's Subtlety preset is Combat-majority, which is why it is not measured").toBeGreaterThan(
    storedSubtlety.Subtlety,
  )
  const guide = calibrationBuildFor('Rogue', 'Subtlety')!
  const guideSplit = pointsByTree(guide.points)
  expect(`${guideSplit.Assassination}/${guideSplit.Combat}/${guideSplit.Subtlety}`, 'the guide build is what it says').toBe(guide.split)
  expect(guideSplit.Subtlety, 'and a log would file it as Subtlety').toBeGreaterThan(Math.max(guideSplit.Assassination, guideSplit.Combat))
  expect(talentProblems(rogueTrees, guide.points as Record<number, number>), 'and the game would allow it').toEqual([])

  // Marksmanship had no preset at all, only the one-tree fill; it is measured at a guide's 14/44/3 now.
  const hunterTrees = getTalentData('Hunter')!.trees
  const marks = calibrationBuildFor('Hunter', 'Marksmanship')!
  const marksSplit = hunterTrees.map((tree) => tree.talents.reduce((sum, talent) => sum + (marks.points[talent.id] ?? 0), 0))
  expect(marksSplit.join('/'), 'the Marksmanship guide build is what it says').toBe(marks.split)
  expect(talentProblems(hunterTrees, marks.points as Record<number, number>), 'and the game would allow it').toEqual([])
  // wowsims' UI preset (17/44/0, the same 44 Marksmanship points) is stored for the Talents tab; the best case keeps the guide's.
  expect(talentBuilds.builds.find((build) => build.spec === 'Marksmanship')!.source).toMatch(/^ui\/hunter\/presets\.ts/)
  for (const build of talentBuilds.builds) {
    expect(build.pointsSpent, `${build.spec} cannot exceed the level-70 budget`).toBeLessThanOrEqual(61)
    expect(build.pointsSpent, `${build.spec} must spend something`).toBeGreaterThan(0)
  }

  // Every DPS spec has a reference, and the reference set covers nothing else.
  expect(rows).toHaveLength(20)
  expect(dpsReference).toHaveLength(20)

  /*
   * **No spec may read above its reference unless wowsims does too**, and this is the assertion with teeth.
   *
   * A spec that suddenly reads *high* is not good news by itself: it has been a double count, a multiplier
   * applied twice, and a proc rate taken literally (upstream's 0.36 Windfury constant predicted nearly
   * double the procs a real log shows). So the bound holds for every spec but the ones shown to be
   * neither: wowsims' stored result for the spec is above the same 95th percentile, and on wowsims' own
   * stats this model reads below it (the test above). Four casters, since their spell talents were
   * priced (2027-01-01). A best case stands still with every buff and mana that never runs out, and
   * the top 5% of real fights do not.
   */
  const aboveLogs = rows.filter((row) => !row.thin && row.modelled >= row.target)
  for (const row of aboveLogs) {
    const run = wowsimsRuns.find((each) => `${each.className} ${each.spec}` === row.spec)
    expect(run?.aboveLogs ?? 0, `${row.spec} reads above what players parse, and nothing shows it is not counted twice`).toBeGreaterThan(row.target)
  }
  expect(aboveLogs.map((row) => row.spec).sort(), 'exactly these, until something is read or fixed').toEqual([
    'Druid Balance',
    'Mage Fire',
    'Mage Frost',
    'Shaman Elemental',
  ])

  /*
   * **One spec is exempt, by the owner's call (2026-11-02), and the exemption is data, not a skip.**
   * Marksmanship, at a sourced raid build with the raid's physical debuffs, reads above its 95th
   * percentile, which comes from 5,495 parses of a spec the guides rate F-tier in PvE. Its reference
   * carries `thin` with that reason, so the trust range leaves it out and the panel says why. Only it:
   * a second thin reference has to be argued for, not added here.
   */
  expect(rows.filter((row) => row.thin).map((row) => row.spec)).toEqual(['Hunter Marksmanship'])
  expect(rows.find((row) => row.thin)!.modelled, 'and it does read above its reference, or it would not need the exemption').toBeGreaterThan(
    rows.find((row) => row.thin)!.target,
  )

  // And every spec produced a real number rather than a zero from an empty BiS list.
  for (const row of rows) {
    expect(row.modelled, `${row.spec} produced no damage at all`).toBeGreaterThan(0)
  }

  /*
   * **The range `featureFlags.ts` quotes, asserted rather than written down.** That file says the
   * model reads "1.4x to 2.6x low", and it has already carried a stale version of this exact
   * sentence — it said 3.1x for a while after Shadow and Destruction improved, which is the fourth
   * stale disclosure this project has found in a file whose whole job is describing its own limits.
   *
   * Pinned loosely on purpose: the bound is what the prose claims, so improving the model fails this
   * and forces the sentence to be rewritten, which is the point.
   */
  const firm = rows.filter((row) => !row.thin && row.ratio >= 1)
  const best = Math.min(...firm.map((row) => row.ratio))
  const worst = Math.max(...firm.map((row) => row.ratio))

  /*
   * Bracketed on both sides rather than bounded on one, and that is deliberate. A one-sided bound
   * passes silently while the model improves underneath it — which is exactly what happened the
   * first time this was added: the harness gained gems and enchants, every spec moved, and the
   * "1.4x to 2.6x" sentence went stale again without failing anything.
   *
   * Failing on an improvement is the feature. It is the only thing that has reliably forced this
   * project's prose to keep up with its code.
   */
  expect(best, 'featureFlags.ts claims the closest spec below its players is around 1.01x').toBeGreaterThan(1)
  expect(best).toBeLessThan(1.1)
  expect(worst, 'featureFlags.ts claims the worst spec is around 1.72x').toBeGreaterThan(1.65)
  expect(worst).toBeLessThan(1.8)
  const highest = Math.max(...rows.filter((row) => !row.thin).map((row) => 1 / row.ratio))
  expect(highest, 'and that the furthest above, Frost, is around 1.43x').toBeGreaterThan(1.35)
  expect(highest).toBeLessThan(1.5)
})

test('a multiplier on a derived stat is applied after the stat is derived', () => {
  /*
   * Unleashed Rage was refused for two reasons and both are answered rather than argued away.
   *
   * It is "a proc with no fixed uptime" — true until the repo owner's Hydross parse measured that
   * uptime at **94.18%**, which is what it is now weighted by. And "a percentage multiplier on attack
   * power would be applied before attack power is derived from Strength and Agility, so it would
   * multiply only the flat portion from gear" — also true, and the reason
   * `statMultipliersAfterConversion` exists.
   *
   * The distinction is silent when you get it wrong: the total still looks plausible, just small. So
   * this asserts the *size* of the delta, not merely that it moved.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Draenei', className: 'Shaman', spec: 'Enhancement' }
  const gear = normalizeGearForCharacter(defaultGear, 'Shaman', 'Enhancement')

  const without = calculateStats(character, gear)
  const withRage = calculateStats(character, gear, ['unleashed-rage'])

  // 9.4% of the *finished* attack power, which is mostly Strength and Agility converted.
  expect(withRage.attackPower).toBeCloseTo(without.attackPower * 1.094, 4)

  /*
   * And the number that proves the ordering: most of this character's attack power comes from
   * attributes, so a multiplier applied before the conversion would have moved the total by a small
   * fraction of what it should. Asserted against the attribute-derived share rather than a literal.
   */
  const delta = withRage.attackPower - without.attackPower
  expect(delta, 'the derived half has to be inside the multiplier').toBeGreaterThan(without.strength * 0.05)

  // Melee attack power only — a hunter's ranged attack power is a different stat and must not move.
  expect(withRage.rangedAttackPower).toBe(without.rangedAttackPower)

  // Primary stats are untouched: this multiplies a derived stat, so nothing upstream of it changes.
  expect(withRage.strength).toBe(without.strength)
  expect(withRage.agility).toBe(without.agility)

  // The buff is no longer listed as unmodelled, which is the claim a reader checks.
  const rage = getBuffById('unleashed-rage')!
  expect(rage.notModelled, 'it is modelled now, so it must not still say otherwise').toBeUndefined()
  expect(rage.statMultipliersAfterConversion?.attackPower).toBe(0.094)
})

test('buff effects that are not stats reach the simulator, and only through the simulator', () => {
  /*
   * Percentage haste and a damage multiplier have no `StatBlock` field, which is the entire reason
   * every buff of that shape was `notModelled`. The caveats described a missing field rather than a
   * missing mechanic, and `aggregateBuffEffects` is the field.
   *
   * **The failure mode this guards is silent.** Stat buffs arrive folded into `stats` whether or not
   * the id list also reaches `calculateSimulation`, so a caller that passes buffs to `calculateStats`
   * and forgets the simulator still produces a plausible number with the haste and damage halves
   * missing. That is exactly what happened the first time Bloodlust was modelled: the calibration
   * table did not move by a single point.
   */
  const melee: CharacterProfile = { faction: 'Alliance', race: 'Draenei', className: 'Shaman', spec: 'Enhancement' }
  const gear = normalizeGearForCharacter(defaultGear, 'Shaman', 'Enhancement')
  const stats = calculateStats(melee, gear)

  const withoutBuffIds = calculateSimulation(melee, gear, stats, 'Physical DPS', [], undefined, {})
  const withBuffIds = calculateSimulation(melee, gear, stats, 'Physical DPS', [], undefined, {}, [
    'bloodlust',
    'ferocious-inspiration',
  ])

  // Same stats both times — only the non-stat effects differ, which isolates what is being tested.
  expect(withBuffIds.scoreExact, 'haste and damage multipliers must reach the estimate').toBeGreaterThan(
    withoutBuffIds.scoreExact,
  )

  /*
   * Bloodlust is haste and Ferocious Inspiration is damage, so together they multiply. Asserted
   * loosely because the haste half runs through the attack table rather than scaling the total.
   */
  const ratio = withBuffIds.scoreExact / withoutBuffIds.scoreExact
  expect(ratio).toBeGreaterThan(1.05)
  expect(ratio, 'and cannot exceed what the two buffs actually grant').toBeLessThan(1.104 * 1.029 + 0.01)

  // Casters take the same path: Bloodlust is cast speed for them, and the damage multiplier applies.
  const caster: CharacterProfile = { faction: 'Alliance', race: 'Draenei', className: 'Shaman', spec: 'Elemental' }
  const casterGear = normalizeGearForCharacter(defaultGear, 'Shaman', 'Elemental')
  const casterStats = calculateStats(caster, casterGear)
  const casterBare = calculateSimulation(caster, casterGear, casterStats, 'Caster DPS', [], undefined, {})
  const casterBuffed = calculateSimulation(caster, casterGear, casterStats, 'Caster DPS', [], undefined, {}, [
    'bloodlust',
  ])
  expect(casterBuffed.scoreExact, 'Bloodlust is cast speed too').toBeGreaterThan(casterBare.scoreExact)

  // Both are sourced to a measured uptime rather than applied whole, which is the honest half.
  expect(getBuffById('bloodlust')?.hastePercent).toBe(0.104)
  expect(getBuffById('ferocious-inspiration')?.damageMultiplier).toBe(0.029)
  expect(getBuffById('bloodlust')?.notModelled, 'it is modelled now').toBeUndefined()
})

test('a multi-DoT caster is scored as a rotation, and its DoTs do not crit', () => {
  /*
   * `docs/design/ROTATION-SCOPE.md` filed this under stage 3 and expected it to need a timeline. It does not.
   * **DoTs compete for globals, not for a resource** — a DoT refreshed on its own duration costs
   * `gcd / duration` of every second and returns `damagePerApplication / duration` of damage, both
   * closed form, and the filler takes whatever fraction of the second is left.
   *
   * Affliction was the spec this mattered most for: modelled on Unstable Affliction alone it read
   * 183 against a 1,629 target, the worst in the game by a factor of three.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Gnome', className: 'Warlock', spec: 'Affliction' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warlock', 'Affliction')
  const stats = calculateStats(character, gear)
  const result = calculateSimulation(character, gear, stats, 'Caster DPS')

  const row = (label: RegExp) => result.breakdown.find((entry) => label.test(entry.label))?.value

  // Every DoT the rotation maintains, and the filler that fills the gaps between them.
  for (const name of ['Unstable Affliction', 'Corruption', 'Curse of Agony', 'Siphon Life']) {
    expect(row(new RegExp(`^${name} DPS`)), `${name} must contribute`).toBeGreaterThan(0)
  }
  expect(row(/^Shadow Bolt DPS/), 'the filler is what makes this a rotation rather than a sum').toBeGreaterThan(0)

  /*
   * The globals the DoTs spend has to be a real fraction. Above 100% would mean the spec cannot
   * maintain what it is being credited with, which is the failure a sum-of-DoTs model cannot see.
   */
  const gcdShare = row(/Globals spent refreshing/)!
  expect(gcdShare).toBeGreaterThan(0)
  expect(gcdShare, 'a rotation that overruns the global budget is not a rotation').toBeLessThan(100)

  /*
   * **DoTs cannot crit in TBC.** Periodic damage rolls no crit without talents this app does not
   * model, so spell crit must move the filler and leave every DoT row untouched. This is the
   * assertion that would catch the crit multiplier being applied to the largest share of the spec's
   * damage — which is where an Affliction warlock's damage actually is.
   */
  const critty = calculateStats(character, gear, [], [], { spellCritRating: 500 })
  const withCrit = calculateSimulation(character, gear, critty, 'Caster DPS')
  const critRow = (label: RegExp) => withCrit.breakdown.find((entry) => label.test(entry.label))?.value

  expect(critRow(/^Spell crit chance/), 'the crit actually landed').toBeGreaterThan(row(/^Spell crit chance/)!)
  expect(critRow(/^Corruption DPS/), 'a DoT must not crit').toBe(row(/^Corruption DPS/))
  expect(critRow(/^Curse of Agony DPS/)).toBe(row(/^Curse of Agony DPS/))
  expect(critRow(/^Shadow Bolt DPS/), 'but the filler must').toBeGreaterThan(row(/^Shadow Bolt DPS/)!)

  // And the summary says which of the two it did, since the numbers behave differently.
  expect(result.summary).toMatch(/DoTs do not crit in TBC/i)
})

test('a channel is the filler, not a DoT to be maintained', () => {
  /*
   * Shadow is the same multi-DoT shape as Affliction with one difference that decides the answer:
   * its filler is a **channel**. You re-channel Mind Flay in whatever globals are spare; you do not
   * "keep it up" the way Shadow Word: Pain is kept up.
   *
   * Counting it as a maintained DoT would be a double-count in both directions at once — crediting
   * its whole damage every 3 seconds *and* charging 3 seconds of global for it. `channeled` is the
   * field that separates the two, and it was already on the entry.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Priest', spec: 'Shadow' }
  const gear = normalizeGearForCharacter(defaultGear, 'Priest', 'Shadow')
  const stats = calculateStats(character, gear)
  const result = calculateSimulation(character, gear, stats, 'Caster DPS')
  const row = (label: RegExp) => result.breakdown.find((entry) => label.test(entry.label))?.value

  // The two maintained DoTs, and Mind Flay filling what they leave.
  expect(row(/^Shadow Word: Pain DPS/)).toBeGreaterThan(0)
  expect(row(/^Vampiric Touch DPS/)).toBeGreaterThan(0)
  expect(row(/^Mind Flay DPS/), 'the channel is the filler').toBeGreaterThan(0)
  expect(row(/^Mind Flay casts per second/)).toBeGreaterThan(0)

  /*
   * **A channel is periodic, so it cannot crit in TBC either** — Mind Flay's ticks stayed uncritable
   * until a later expansion. That makes Shadow's filler behave differently from Affliction's Shadow
   * Bolt, and copying either spec's rule to the other would have been wrong.
   */
  const critty = calculateStats(character, gear, [], [], { spellCritRating: 500 })
  const withCrit = calculateSimulation(character, gear, critty, 'Caster DPS')
  const critRow = (label: RegExp) => withCrit.breakdown.find((entry) => label.test(entry.label))?.value

  expect(critRow(/^Spell crit chance/), 'the crit landed').toBeGreaterThan(row(/^Spell crit chance/)!)
  expect(critRow(/^Mind Flay DPS/), 'a channel does not crit in TBC').toBe(row(/^Mind Flay DPS/))

  /*
   * And Vampiric Touch's 0.2 a tick is sourced. It was flagged as derived from duration/15 until
   * 2027-01-01, on the belief that wowsims had no file for it at the pinned commit; `vampiric_touch.go`
   * is there and says `BaseDamageConfigMagicNoRoll(650/5, 0.2)`.
   */
  const vt = getRotationAbilities('Priest', 'Shadow').find((ability) => ability.name === 'Vampiric Touch')!
  expect(vt.needsVerification, 'read, not derived').toBeFalsy()
  expect(vt.scaling.basis).toBe('duration/15')
  expect(vt.scaling.spellPowerCoefficientPerTick).toBe(0.2)
  expect(vt.periodic).toMatchObject({ ticks: 5, tickIntervalSeconds: 3, perTickBaseAmount: 130 })
})

test('only a spec with a rage bar is told its rage income', () => {
  /*
   * Rage is derived from swings for every melee spec, because the arithmetic is identical whatever
   * the class. The breakdown row was gated on the number being above zero and nothing else, so a
   * **Combat Rogue read "Rage per second 4.1"** and an Enhancement Shaman 3.9 — classes with no rage
   * bar at all.
   *
   * The figure was inert either way, since nothing in those rotations spends rage, which is what
   * makes it worse rather than better: a reader has no way to tell an inert row from a meaningful
   * one, and this panel's whole claim is that its numbers mean something.
   */
  const rageRow = (className: TbcClass, spec: TbcSpec) => {
    const character: CharacterProfile = { faction: 'Alliance', race: legalRaceFor(className), className, spec }
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const result = calculateSimulation(character, gear, calculateStats(character, gear), 'Physical DPS')
    return result.breakdown.find((entry) => entry.label === 'Rage per second')
  }

  // A Warrior spends rage, and Heroic Strike's affordability is exactly what the row exists to explain.
  expect(rageRow('Warrior', 'Fury'), 'a Fury warrior spends rage').toBeDefined()

  // Nobody else does.
  expect(rageRow('Rogue', 'Combat'), 'a rogue has energy, not rage').toBeUndefined()
  expect(rageRow('Shaman', 'Enhancement'), 'a shaman has mana, not rage').toBeUndefined()
  expect(rageRow('Paladin', 'Retribution'), 'a paladin has mana, not rage').toBeUndefined()
  expect(rageRow('Druid', 'Feral'), 'cat form runs on energy').toBeUndefined()

  /*
   * Gated on the data rather than on a class list, so a spec that gains a rage-costed ability starts
   * reporting income without anyone remembering to add it here.
   */
  const warriorSpends = getRotationAbilities('Warrior', 'Fury').some((ability) => ability.resource?.type === 'Rage')
  expect(warriorSpends, 'the gate reads the ability data').toBe(true)
})

test('the damage breakdown is complete, and adds up to the answer', () => {
  /*
   * `breakdown` mixes inputs with outputs — attack power and crit chance sit beside
   * `Windfury Weapon DPS` — so it cannot be summed and cannot be compared against a log.
   * `damageSources` is the other half: every source, its DPS, its share, and **it sums to
   * `scoreExact`**.
   *
   * That invariant is the whole value. "The total is 3.3x low" and "white damage is 3.2x low while
   * Windfury is 5.7x low" are different pieces of information and only the second says what to fix —
   * the reference parse in `docs/design/ROTATION-SCOPE.md` is exactly that comparison, worked out by hand. A
   * source dropped, double-counted, or mitigated on the wrong side of the armour term shows up here
   * as a sum that stops matching, rather than as a plausible row nobody checks.
   */
  for (const entry of tbcClasses) {
    for (const spec of entry.specs) {
      const role = getRoleForSpec(entry.className, spec)
      if (role !== 'Physical DPS' && role !== 'Caster DPS') continue

      const character: CharacterProfile = {
        faction: 'Alliance',
        race: legalRaceFor(entry.className),
        className: entry.className,
        spec,
      }
      const gear = normalizeGearForCharacter(defaultGear, entry.className, spec)
      const result = calculateSimulation(character, gear, calculateStats(character, gear), role)

      const sources = result.damageSources ?? []
      expect(sources.length, `${entry.className} ${spec} must decompose its damage`).toBeGreaterThan(0)

      const summed = sources.reduce((total, source) => total + source.dps, 0)
      expect(summed, `${entry.className} ${spec}: sources must sum to the score`).toBeCloseTo(result.scoreExact, 6)

      // Shares are a real distribution, not decoration.
      const shares = sources.reduce((total, source) => total + source.share, 0)
      expect(shares, `${entry.className} ${spec}: shares must sum to 1`).toBeCloseTo(1, 6)

      // Sorted biggest first, which is the order a log reports and the order a reader scans.
      const dpsValues = sources.map((source) => source.dps)
      expect([...dpsValues].sort((a, b) => b - a)).toEqual(dpsValues)

      // Nothing contributes zero: an ability that does is reported through `excluded` with a reason,
      // and a silent 0% row would say the same thing while explaining nothing.
      for (const source of sources) expect(source.dps, `${source.name} is a 0% row`).toBeGreaterThan(0)
    }
  }
})

test('the healer and tank paths report no damage sources at all', () => {
  /*
   * They score healing and effective health, so a damage decomposition would be a category error
   * rather than an empty list. Asserted because "absent" and "empty" read the same in the UI and
   * mean different things.
   */
  const healer: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Priest', spec: 'Holy' }
  const healerGear = normalizeGearForCharacter(defaultGear, 'Priest', 'Holy')
  expect(
    calculateSimulation(healer, healerGear, calculateStats(healer, healerGear), 'Healer').damageSources,
  ).toBeUndefined()

  const tank: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Protection' }
  const tankGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Protection')
  expect(calculateSimulation(tank, tankGear, calculateStats(tank, tankGear), 'Tank').damageSources).toBeUndefined()
})

test('the damage table reaches the panel, not just the result object', async ({ page }) => {
  /*
   * This project's signature failure is researched, correct data that reaches no surface — the
   * decision log has a note about it and it has happened at least three times. A complete damage
   * decomposition that only a test can see would be the fourth.
   */
  await openApp(page)
  /*
   * Dressed first. A bare character's Whirlwind contributes nothing — it scales off a weapon there is
   * none of — and is correctly filtered out, so an undressed run is a thinner table than the one this
   * is checking the shape of.
   */
  await equipDefaultGear(page)
  await runSimulation(page)

  const table = page.getByTestId('simulation-damage-sources')
  await expect(table).toBeVisible()

  // The default character is a Fury Warrior, so white damage and both cooldowns should be listed.
  await expect(table).toContainText('Melee main hand')
  await expect(table).toContainText('Bloodthirst')
  await expect(table).toContainText('Whirlwind')

  // Shares are rendered as percentages, which is the column a reader compares against a log.
  await expect(table).toContainText('%')

  const rows = table.locator('.damage-source')
  await expect(rows.first()).toBeVisible()

  /*
   * Biggest first. A log sorts its damage table and so does this, because the first question anyone
   * asks it is "what is the largest thing here".
   */
  const shares = await rows.evaluateAll((nodes) =>
    nodes.map((node) => Number((node.querySelector('.damage-source-share')?.textContent ?? '0').replace('%', ''))),
  )
  expect(shares.length).toBeGreaterThan(1)
  expect([...shares].sort((a, b) => b - a)).toEqual(shares)
  expect(shares.reduce((sum, share) => sum + share, 0), 'the shares are a distribution').toBeCloseTo(100, 0)
})

test('a hunter fights with a pet, and the pet rolls its own crit rather than the hunter’s', () => {
  /*
   * A pet is a **second attacker**, not an ability — its own attack power, its own crit, its own
   * weapon, none of which `SignatureAbility` can express. Every hunter estimate before this described
   * a hunter standing alone.
   *
   * The mechanic that decides whether the number is right: **a pet inherits no crit at all.**
   * Upstream inherits attack power, spell power, stamina and armour and nothing else, so a pet rolls
   * on its own base crit — 1.1515 + 1.8 flat, plus 127 Agility at one percent per 33 — and putting it
   * on the hunter's crit would have overstated it badly.
   */
  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Beast Mastery' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery')
  const stats = calculateStats(hunter, gear)
  const result = calculateSimulation(hunter, gear, stats, 'Physical DPS')

  const petDps = result.breakdown.find((entry) => entry.label === 'Pet DPS')
  expect(petDps, 'a hunter brings a pet').toBeDefined()
  expect(petDps!.value).toBeGreaterThan(0)

  /*
   * It appears in the damage table as its own sources — the auto attack and each focus ability
   * separately, because the two halves behave differently: white damage scales with the owner's
   * ranged attack power and Bite and Claw are flat rolls that do not scale at all.
   */
  expect(result.damageSources?.some((source) => source.name === 'Pet melee')).toBe(true)

  /*
   * **Attack power is 22% of the hunter's ranged attack power, plus the pet's own.** Asserted against
   * the arithmetic rather than a literal, so a change to either constant fails here.
   */
  const reported = result.breakdown.find((entry) => entry.label === 'Pet attack power')!.value
  const expected =
    HUNTER_PET_FLAT_ATTACK_POWER +
    HUNTER_PET_BASE_STRENGTH * HUNTER_PET_STRENGTH_TO_ATTACK_POWER +
    stats.rangedAttackPower * HUNTER_PET_ATTACK_POWER_INHERITANCE
  expect(reported).toBeCloseTo(Math.round(expected * 10) / 10, 1)

  /*
   * The pet scales with the hunter's *ranged* attack power and nothing else — not melee, and not
   * crit. Handing it 500 crit rating must move the hunter and leave the pet alone.
   */
  const critty = calculateStats(hunter, gear, [], [], { critRating: 500 })
  const withCrit = calculateSimulation(hunter, gear, critty, 'Physical DPS')
  expect(withCrit.scoreExact, 'the hunter benefits from crit').toBeGreaterThan(result.scoreExact)

  /*
   * **Asserted per source rather than on the pet total, and Kill Command is why.**
   *
   * This used to compare the aggregate `Pet DPS` row and it broke the moment Kill Command landed —
   * correctly. The pet's own attacks still inherit no crit, but Kill Command's *rate* is gated on the
   * **owner** critting, so more owner crit really does buy more of it. Two opposite truths that the
   * one aggregate row cannot express, which is the argument for itemising the pet in the first place.
   */
  const petSource = (sim: typeof result, name: string) =>
    sim.damageSources?.find((source) => source.name === name)?.dps ?? 0

  for (const name of ['Pet melee', 'Pet Bite', 'Pet Claw']) {
    expect(petSource(withCrit, name), `${name} inherits none of the owner's crit`).toBeCloseTo(
      petSource(result, name),
      10,
    )
  }
  expect(
    petSource(withCrit, 'Pet Kill Command'),
    'but Kill Command is gated on owner crits, so it moves the other way',
  ).toBeGreaterThan(petSource(result, 'Pet Kill Command'))

  /*
   * And the estimate says what it models and what it left out. It used to say "white damage only"
   * and name all four focus abilities as missing; Bite and Claw are modelled now, so the sentence
   * names those two and the three real remaining gaps instead.
   */
  expect(result.summary, 'the modelled abilities are named').toMatch(/Bite and Claw/)

  /*
   * **The summary must not claim a pet ability that did not fire**, which is what a browser pass
   * caught and the tests could not: every number was right and only the prose was lying. A hunter
   * with no ranged weapon fires no shots, lands no crits and so gets no Kill Command at all, and an
   * untalented one has no Frenzy — and the old fixed sentence asserted both on every hunter.
   *
   * Asserted against the damage table rather than against a literal, so the sentence and the number
   * cannot drift apart: if Kill Command contributes nothing it must not be named as something the
   * pet presses, and if it contributes it must be.
   */
  const namesKillCommand = /presses[^.]*Kill Command/.test(result.summary)
  const firesKillCommand = (result.damageSources ?? []).some((source) => source.name === 'Pet Kill Command')
  expect(namesKillCommand, 'the summary names Kill Command exactly when it fired').toBe(firesKillCommand)

  const claimsFrenzy = /Frenzy is speeding/.test(result.summary)
  const frenzyRow = result.breakdown.some((entry) => entry.label === 'Pet Frenzy uptime')
  expect(claimsFrenzy, 'and claims Frenzy exactly when it is talented').toBe(frenzyRow)
  expect(result.summary, 'and so are the ones that are not').toMatch(/Frenzy/)
  expect(result.summary, 'Kill Command is named as unmodelled, not as unimplemented').toMatch(/Kill Command/)
  expect(result.summary, 'the flat-roll caveat is the one that decides what they are worth').toMatch(
    /do not scale with attack power/i,
  )

  /*
   * **The family is named in the estimate, and the name has to match the constant it is priced at.**
   *
   * Upstream reads the family from a picker this app does not have, and the eight families span 0.91
   * to 1.1 on damage dealt. So one is assumed — and an assumed 1.1 that the reader is never told
   * about is the exact shape of caveat this repo keeps finding wrong after the fact. Asserted
   * against the constant rather than the literal string, so renaming the default pet without
   * repricing it fails here.
   */
  expect(result.summary, 'the assumed pet family is stated').toContain(HUNTER_PET_DEFAULT_FAMILY)
  expect(HUNTER_PET_FAMILY_DAMAGE_MULTIPLIER, 'the Cat sits in the 1.1 damage tier').toBeCloseTo(1.1, 10)

  /*
   * **Three multipliers this model used to be missing**, all in `pet.go` within ten lines of the
   * happiness bonus it did model: `MeleeSpeedMultiplier *= 1.3` ("Cobra reflexes", ungated),
   * `AutoAttacks.MHEffect.DamageMultiplier *= 0.85` (uncommented upstream), and the family
   * multiplier. Net about +21%, in the understating direction.
   *
   * Asserted as a **ratio against a deliberately un-multiplied recomputation**, not as a literal:
   * the point is that all three are applied exactly once each, which a literal would confirm today
   * and stop confirming the moment the pet's attack power changes for any other reason.
   */
  const petSample = estimateHunterPet({
    ownerRangedAttackPower: stats.rangedAttackPower,
    attackTableMultiplier: 1,
    armorMitigation: 0,
  })
  const petWeaponDps = (42 + 68) / 2 / 2.0
  const unmultiplied = petWeaponDps + petSample.attackPower / 14
  expect(petSample.whiteDps / unmultiplied, 'speed and damage multipliers are each applied once').toBeCloseTo(
    HUNTER_PET_MELEE_SPEED_MULTIPLIER *
      HUNTER_PET_HAPPINESS_MULTIPLIER *
      HUNTER_PET_AUTO_ATTACK_MULTIPLIER *
      HUNTER_PET_FAMILY_DAMAGE_MULTIPLIER,
    10,
  )

  /*
   * The focus economy, which is sourced now even though nothing spends it. It lives in
   * `sim/hunter/focus.go` rather than `sim/core` — the reason it stayed unsourced is that a search of
   * core comes back empty and reads as an absence. 25 focus every 5 seconds is 5 a second, and
   * Bestial Discipline multiplies *that* rather than replacing it.
   */
  expect(HUNTER_PET_FOCUS_PER_TICK / HUNTER_PET_FOCUS_TICK_SECONDS).toBe(HUNTER_PET_FOCUS_PER_SECOND)
  expect(HUNTER_PET_FOCUS_PER_SECOND, 'BaseFocusPerTick 25 on a 5s tick').toBe(5)

  /*
   * **Kill Command is implemented upstream**, and this file claimed the opposite for as long as the
   * pet existed. `sim/hunter/kill_command.go` registers spell 34026 on the hunter and 34027 on the
   * pet. It is still not modelled here — it fires off the owner's crits, which needs a timeline —
   * but the estimate must not say it is missing from wowsims.
   */
  expect(result.summary, 'the wrong reason for skipping Kill Command is gone').not.toMatch(
    /Kill Command is not implemented upstream/i,
  )

  // Nobody else gets one.
  const fury: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const furyGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const furyResult = calculateSimulation(fury, furyGear, calculateStats(fury, furyGear), 'Physical DPS')
  expect(furyResult.breakdown.some((entry) => entry.label === 'Pet DPS')).toBe(false)
})

test('a pet talent moves the pet and not the hunter, and Serpent’s Swiftness moves both', () => {
  /*
   * The four Beast Mastery talents that scale a pet reach it now. They sat refused for as long as
   * the ingest existed under the reason "there is no pet in this model" — true when written, false
   * from the moment `hunterPet.ts` shipped, and exactly the kind of stale refusal this repo keeps
   * finding after the fact.
   *
   * **What decides whether they are wired correctly is which actor moves.** A pet inherits attack
   * power, spell power, stamina and armour from its owner and *nothing else* — no crit, no hit, no
   * haste. So Ferocity is crit the pet has and the hunter does not, and putting it on the shared
   * melee field would silently hand the hunter crit they have not earned. Separate fields are the
   * whole mechanism, and this is the test that proves they stayed separate.
   */
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  const ferocity = idOf('Hunter', 'Ferocity')
  const animalHandler = idOf('Hunter', 'Animal Handler')
  const unleashedFury = idOf('Hunter', 'Unleashed Fury')
  const serpentsSwiftness = idOf('Hunter', "Serpent's Swiftness")

  // Each lands on its own pet field, at the coefficient upstream writes, and on no other field.
  const fero = deriveTalentModifiers({ [ferocity]: 5 })
  expect(fero.petCritChance, 'Ferocity is +2% pet crit a rank').toBeCloseTo(0.1, 10)
  expect(fero.meleeCritChance, 'and none of it reaches the hunter').toBe(0)
  expect(fero.rangedCritChance).toBe(0)

  const handler = deriveTalentModifiers({ [animalHandler]: 2 })
  expect(handler.petHitChance, 'Animal Handler is +2% pet hit a rank, max 2').toBeCloseTo(0.04, 10)
  expect(handler.meleeHitChance).toBe(0)

  const fury = deriveTalentModifiers({ [unleashedFury]: 5 })
  expect(fury.petDamageMultiplier, 'Unleashed Fury is +4% pet damage a rank').toBeCloseTo(1.2, 10)
  expect(fury.rangedDamageMultiplier, 'the hunter’s own damage is untouched').toBe(1)

  /*
   * **Serpent's Swiftness is one talent id with two effects**, and that is the case worth pinning.
   * Upstream writes two separate lines — `RangedSpeedMultiplier` for the hunter and
   * `pet.PseudoStats.MeleeSpeedMultiplier` for the pet — at the same coefficient. A single extractor
   * would have silently dropped whichever half it did not match.
   */
  const swift = deriveTalentModifiers({ [serpentsSwiftness]: 5 })
  expect(swift.rangedAttackSpeedMultiplier, 'the hunter half').toBeCloseTo(1.2, 10)
  expect(swift.petMeleeSpeedMultiplier, 'the pet half, same coefficient').toBeCloseTo(1.2, 10)

  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Beast Mastery' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery')
  const stats = calculateStats(hunter, gear)
  const petDpsWith = (points: Record<number, number>) => {
    const sim = calculateSimulation(hunter, gear, stats, 'Physical DPS', [], undefined, points)
    return {
      // Summed across every pet row, because the pet is itemised into melee plus each focus ability.
      pet: sim
        .damageSources!.filter((source) => source.name.startsWith('Pet'))
        .reduce((sum, source) => sum + source.dps, 0),
      autoShot: sim.damageSources!.find((source) => source.name === 'Auto Shot')!.dps,
    }
  }

  const bare = petDpsWith({})

  /*
   * Ferocity, Animal Handler and Unleashed Fury each raise the pet's damage and leave Auto Shot
   * **byte-identical**. That second half is the assertion that would catch a pet field being wired
   * into a hunter term — a mistake that raises the total and so looks like progress.
   */
  for (const [name, points] of [
    ['Ferocity', { [ferocity]: 5 }],
    ['Animal Handler', { [animalHandler]: 2 }],
    ['Unleashed Fury', { [unleashedFury]: 5 }],
  ] as const) {
    const talented = petDpsWith(points)
    expect(talented.pet, `${name} raises the pet`).toBeGreaterThan(bare.pet)
    expect(talented.autoShot, `${name} must not touch the hunter's own shot`).toBeCloseTo(bare.autoShot, 10)
  }

  // And the one that is meant to move both, moves both.
  const swiftened = petDpsWith({ [serpentsSwiftness]: 5 })
  expect(swiftened.pet, 'the pet swings faster').toBeGreaterThan(bare.pet)
  expect(swiftened.autoShot, 'and so does the hunter').toBeGreaterThan(bare.autoShot)

  /*
   * Unleashed Fury at 5 ranks is exactly +20% on the pet, and asserting the *size* rather than the
   * direction is what caught Endless Rage contributing nothing: a modifier with no destination still
   * passes "DPS went up" if anything else in the build moved.
   */
  expect(petDpsWith({ [unleashedFury]: 5 }).pet / bare.pet).toBeCloseTo(1.2, 6)
})

test('the pet spends a focus budget in priority order, and the abilities do not take the white multipliers', () => {
  /*
   * Bite and Claw, out of a focus bar. **Three ceilings, and which one binds is the finding**: an
   * ability is limited by its own cooldown, by the pet's 1.5s global cooldown, and by focus — and at
   * the base 5 focus a second, against costs of 35 and 25, focus binds by a wide margin. The two
   * together come to about 0.16 uses a second where the GCD would allow 0.67.
   */
  expect(HUNTER_PET_BITE.focusCost).toBe(35)
  expect(HUNTER_PET_BITE.cooldownSeconds).toBe(10)
  expect(HUNTER_PET_CLAW.focusCost).toBe(25)
  expect(HUNTER_PET_CLAW.cooldownSeconds, 'Claw has no cooldown; focus is its only limit').toBeUndefined()

  /*
   * At base focus the budget is fully spent and Bite takes its cooldown rate first, which is the
   * greedy priority order upstream's `OnGCDReady` produces by trying the primary and falling through.
   */
  const base = hunterPetAbilityRates(HUNTER_PET_FOCUS_PER_SECOND)
  const spent = base.reduce((sum, entry) => sum + entry.usesPerSecond * entry.ability.focusCost, 0)
  expect(spent, 'every point of focus is spent').toBeCloseTo(HUNTER_PET_FOCUS_PER_SECOND, 10)
  expect(base[0].usesPerSecond, 'Bite is capped by its own 10s cooldown, not by focus').toBeCloseTo(0.1, 10)
  expect(base[1].usesPerSecond, 'Claw divides what Bite leaves: 1.5 focus a second over a 25 cost').toBeCloseTo(0.06, 10)

  // And the GCD ceiling is nowhere near binding, which is why Bestial Discipline is worth having.
  const totalUses = base.reduce((sum, entry) => sum + entry.usesPerSecond, 0)
  expect(totalUses).toBeLessThan(1 / HUNTER_PET_GCD_SECONDS)

  /*
   * **The GCD ceiling is still applied, and this is what proves it.** No family in TBC has abilities
   * cheap enough to reach it at a realistic focus income, so an unbounded model would agree with this
   * one everywhere it is currently used — and quietly stop agreeing the moment anything changed.
   */
  const absurd = hunterPetAbilityRates(1000, [HUNTER_PET_CLAW])
  expect(absurd[0].usesPerSecond, 'the global cooldown caps it once focus stops being the constraint').toBeCloseTo(
    1 / HUNTER_PET_GCD_SECONDS,
    10,
  )

  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Beast Mastery' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery')
  const stats = calculateStats(hunter, gear)
  const result = calculateSimulation(hunter, gear, stats, 'Physical DPS')

  // Each ability is its own row, so a change shows up per source rather than inside one "Pet" total.
  for (const name of ['Pet melee', 'Pet Bite', 'Pet Claw']) {
    expect(
      result.damageSources?.some((source) => source.name === name),
      `${name} is itemised`,
    ).toBe(true)
  }

  /*
   * **The abilities must not take the auto-attack multipliers**, and this is the assertion that
   * earns its keep. Upstream writes happiness as `PseudoStats.DamageDealtMultiplier`, which is
   * unit-wide, but the family multiplier and the unexplained `0.85` as
   * `AutoAttacks.MHEffect.DamageMultiplier`, which is the auto attack alone — and Kill Command
   * re-applies the family multiplier **explicitly**, which is the proof it is not inherited.
   *
   * Checked against the arithmetic rather than a literal: Bite's expected damage is its average roll
   * times its rate times the special table times happiness, and nothing else.
   */
  const petOnly = estimateHunterPet({
    ownerRangedAttackPower: 0,
    attackTableMultiplier: 0,
    specialAttackTableMultiplier: 1,
    armorMitigation: 0,
  })
  const bite = petOnly.abilities.find((entry) => entry.name === 'Bite')!
  expect(bite.dps).toBeCloseTo(
    bite.usesPerSecond * ((HUNTER_PET_BITE.damage.min + HUNTER_PET_BITE.damage.max) / 2) * HUNTER_PET_HAPPINESS_MULTIPLIER,
    10,
  )
  // Stated the other way round too, because the failure mode is a factor quietly appearing.
  expect(bite.dps, 'the family multiplier must not reach an ability').not.toBeCloseTo(
    bite.usesPerSecond *
      ((HUNTER_PET_BITE.damage.min + HUNTER_PET_BITE.damage.max) / 2) *
      HUNTER_PET_HAPPINESS_MULTIPLIER *
      HUNTER_PET_FAMILY_DAMAGE_MULTIPLIER *
      HUNTER_PET_AUTO_ATTACK_MULTIPLIER,
    4,
  )

  /*
   * **The abilities are flat rolls with no attack power scaling**, which is what decides their whole
   * worth: the pet's white damage grows with the owner's ranged attack power and these do not, so
   * they shrink as a share with every upgrade. Handing the pet 2,000 more attack power must move the
   * melee row and leave Bite and Claw exactly where they were.
   */
  const geared = estimateHunterPet({
    ownerRangedAttackPower: 2000,
    attackTableMultiplier: 1,
    specialAttackTableMultiplier: 1,
    armorMitigation: 0,
  })
  const bare = estimateHunterPet({
    ownerRangedAttackPower: 0,
    attackTableMultiplier: 1,
    specialAttackTableMultiplier: 1,
    armorMitigation: 0,
  })
  expect(geared.whiteDps, 'white damage scales with the owner').toBeGreaterThan(bare.whiteDps)
  expect(geared.abilityDps, 'the abilities do not').toBeCloseTo(bare.abilityDps, 10)
})

test('Bestial Discipline buys ability rate rather than ability size', () => {
  /*
   * The one pet talent that multiplies an **income**. Upstream passes it straight into
   * `EnableFocusBar(1.0 + 0.5*rank)`, which scales `BaseFocusPerTick` — so it cannot make Bite hit
   * harder, only more often, and only until the global cooldown starts binding instead.
   *
   * It is also the one pet talent read out of `pet.go` rather than `talents.go`, because upstream
   * applies it at construction rather than in `ApplyTalents`.
   */
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id
  const bestialDiscipline = idOf('Hunter', 'Bestial Discipline')

  const maxed = deriveTalentModifiers({ [bestialDiscipline]: 2 })
  expect(maxed.petFocusRegenMultiplier, '+50% a rank, max 2').toBeCloseTo(2, 10)
  expect(deriveTalentModifiers({}).petFocusRegenMultiplier, 'identity when untalented').toBe(1)
  // It must not leak into anything that scales damage, which is the whole point of a separate field.
  expect(maxed.petDamageMultiplier).toBe(1)
  expect(maxed.petMeleeSpeedMultiplier).toBe(1)

  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Beast Mastery' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery')
  const stats = calculateStats(hunter, gear)
  const read = (points: Record<number, number>) => {
    const sim = calculateSimulation(hunter, gear, stats, 'Physical DPS', [], undefined, points)
    const source = (name: string) => sim.damageSources!.find((entry) => entry.name === name)?.dps ?? 0
    return { melee: source('Pet melee'), bite: source('Pet Bite'), claw: source('Pet Claw') }
  }

  const bare = read({})
  const talented = read({ [bestialDiscipline]: 2 })

  /*
   * **Bite does not move and Claw does**, and that asymmetry is the mechanism rather than a detail.
   * Bite is already capped by its own 10s cooldown at base focus, so a larger income cannot buy more
   * of it — every extra point goes to Claw, which has no cooldown at all. A model that simply scaled
   * the whole ability budget by the talent would raise both and look just as plausible.
   */
  expect(talented.bite, 'Bite is cooldown-capped, so more focus buys none of it').toBeCloseTo(bare.bite, 10)
  expect(talented.claw, 'Claw has no cooldown, so it takes the whole surplus').toBeGreaterThan(bare.claw)
  expect(talented.melee, 'and focus does not touch the auto attack').toBeCloseTo(bare.melee, 10)
})

test('Kill Command is gated on the owner’s crits, not on its own cooldown', () => {
  /*
   * **Two spells and one attack.** The hunter casts 34026 — 75 mana, a 5s cooldown — and its only
   * effect is to fire the pet's 34027. So it costs the pet no focus, takes none of the pet's global
   * cooldown, and does not compete with Bite and Claw for anything.
   *
   * **The gate is the owner's crit rate.** `applyKillCommand` opens a 5-second window on any owner
   * crit and calls `TryKillCommand` in the same breath, so the spell fires on the first crit after
   * the cooldown comes up rather than the instant it does. Treating crits as a Poisson process, the
   * cycle is `cooldown + 1/λ`.
   */
  expect(HUNTER_PET_KILL_COMMAND.cooldownSeconds).toBe(5)
  expect(HUNTER_PET_KILL_COMMAND.ownerManaCost).toBe(75)

  // A hunter who never crits never fires it, which is the upstream gate rather than a guard clause.
  expect(killCommandUsesPerSecond(0), 'no crits, no Kill Command').toBe(0)

  /*
   * The two ends of the curve, which is what makes this a rate model rather than a cooldown. At an
   * absurd crit rate it approaches one per cooldown and never exceeds it; at a realistic one it is
   * roughly half that, because the expected wait for a crit is comparable to the cooldown itself.
   */
  expect(killCommandUsesPerSecond(1000)).toBeCloseTo(1 / HUNTER_PET_KILL_COMMAND.cooldownSeconds, 3)
  expect(killCommandUsesPerSecond(1000)).toBeLessThan(1 / HUNTER_PET_KILL_COMMAND.cooldownSeconds)
  // 0.25 crits a second is a 4s expected wait on top of the 5s cooldown: one per 9s.
  expect(killCommandUsesPerSecond(0.25)).toBeCloseTo(1 / 9, 10)

  /*
   * **It takes the family multiplier and not the auto-attack 0.85**, which is the asymmetry that
   * makes this worth its own assertion: upstream writes `DamageMultiplier: hp.config.DamageMultiplier`
   * on this spell explicitly and `DamageMultiplier: 1` on every focus ability, which is the proof the
   * family multiplier is not inherited by an ability that does not ask for it.
   */
  const estimate = estimateHunterPetKillCommand({
    petAttackPower: 700,
    specialAttackTableMultiplier: 1,
    ownerCritsPerSecond: 0.25,
    armorMitigation: 0,
  })
  const expectedPerUse = (42 + 68) / 2 + (700 / 14) * 2 + HUNTER_PET_KILL_COMMAND.flatBonusDamage
  expect(estimate.damagePerUse, 'a non-normalised weapon swing plus 127').toBeCloseTo(expectedPerUse, 10)
  expect(estimate.dps).toBeCloseTo(
    (1 / 9) * expectedPerUse * HUNTER_PET_HAPPINESS_MULTIPLIER * HUNTER_PET_FAMILY_DAMAGE_MULTIPLIER,
    10,
  )
  expect(estimate.dps, 'the auto-attack 0.85 must not reach it').not.toBeCloseTo(
    (1 / 9) *
      expectedPerUse *
      HUNTER_PET_HAPPINESS_MULTIPLIER *
      HUNTER_PET_FAMILY_DAMAGE_MULTIPLIER *
      HUNTER_PET_AUTO_ATTACK_MULTIPLIER,
    4,
  )

  /*
   * **And unlike Bite and Claw, it scales**, which is the whole reason it is worth more than both of
   * them combined. `BaseDamageConfigMeleeWeapon` against their `BaseDamageConfigRoll`.
   */
  const geared = estimateHunterPetKillCommand({
    petAttackPower: 1400,
    specialAttackTableMultiplier: 1,
    ownerCritsPerSecond: 0.25,
    armorMitigation: 0,
  })
  expect(geared.damagePerUse, 'attack power reaches it').toBeGreaterThan(estimate.damagePerUse)

  // The owner's mana, reported rather than enforced, on the same grounds as Steady Shot's.
  expect(estimate.ownerManaPerSecond).toBeCloseTo((1 / 9) * 75, 10)

  /*
   * End to end: it appears as its own damage row, and a hunter with nothing in the ranged slot has
   * no auto shot, therefore no crits, therefore no Kill Command — which is the gate working rather
   * than a special case, since the same arithmetic produces both.
   */
  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Beast Mastery' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery')
  const result = calculateSimulation(hunter, gear, calculateStats(hunter, gear), 'Physical DPS')
  const row = result.damageSources?.find((source) => source.name === 'Pet Kill Command')
  expect(row, 'a hunter with a ranged weapon fires it').toBeDefined()
  expect(row!.dps).toBeGreaterThan(0)

  const bare = Object.fromEntries(
    Object.entries(gear as Record<string, unknown>).filter(([slot]) => slot !== 'Ranged'),
  ) as typeof gear
  const noShot = calculateSimulation(hunter, bare, calculateStats(hunter, bare), 'Physical DPS')
  expect(
    noShot.damageSources?.some((source) => source.name === 'Pet Kill Command'),
    'no ranged weapon means no crits to open the window',
  ).toBe(false)
})

test('warlock spell talents change the spells they name, and a warlock pays for mana in Life Tap globals', () => {
  /*
   * The talents the ingest cannot read, because they live in wowsims' spell files rather than
   * talents.go, priced by hand in `spellTalents.ts` (2026-12-14). Each is listed in the ingest as a
   * `spell` talent so the caveat stops naming it, and the two lists must name the same talents. The
   * mage's, shaman's, priest's and druid's joined them on 2027-01-01.
   */
  for (const entry of spellTalents) {
    const talents = getTalentData(entry.className)!.trees.flatMap((tree) => tree.talents)
    expect(talents.find((talent) => talent.id === entry.talentId)?.name, `${entry.talent} is that talent`).toBe(entry.talent)
  }
  const listed = rawTalentEffects.notRead.filter((each) => each.kind === 'spell').map((each) => each.talentId)
  expect(new Set(listed), 'the ingest lists exactly these, plus Improved Life Tap').toEqual(
    new Set([...spellTalents.map((entry) => entry.talentId), LIFE_TAP.improvedLifeTapTalentId]),
  )

  const pointsOf = (spec: TbcSpec) => talentBuilds.builds.find((build) => build.className === 'Warlock' && build.spec === spec)!.points
  const spell = (spec: TbcSpec, name: string, from: TbcSpec = spec) =>
    talentedSpell(
      sampleSignatureAbilities.find((ability) => ability.className === 'Warlock' && ability.spec === from && ability.name === name)!,
      'Warlock',
      pointsOf(spec),
    )

  // Destruction's Shadow Bolt: Bane's half second, Shadow and Flame's 0.2, Devastation's 5%, Ruin's doubled bonus.
  const bolt = spell('Destruction', 'Shadow Bolt')
  expect(bolt.ability.castTimeSeconds).toBeCloseTo(2.5, 10)
  expect(bolt.ability.scaling.spellPowerCoefficient).toBeCloseTo(0.8571 + 0.2, 10)
  expect(bolt.critChance).toBeCloseTo(0.05, 10)
  expect(spellCritMultiplierWith(SPELL_CRIT_DAMAGE_MULTIPLIER, bolt.critBonus), 'Ruin: a 100% crit bonus').toBeCloseTo(2, 10)
  expect(bolt.damageMultiplier, 'no Shadow Mastery in this build').toBe(1)

  // Its Immolate: Improved Immolate on the impact only, Emberstorm on all of it, and no Shadow and Flame (the tooltip names Shadow Bolt and Incinerate).
  const immolate = spell('Destruction', 'Immolate')
  expect(immolate.ability.castTimeSeconds).toBeCloseTo(1.5, 10)
  expect(impactCoefficient(immolate.ability), 'the impact carries 0.2, raised a quarter').toBeCloseTo(0.25, 10)
  expect(immolate.ability.scaling.spellPowerCoefficient).toBeCloseTo(0.85 + 0.05, 10)
  expect(immolate.ability.baseAmount).toEqual({ min: 415, max: 415 })
  expect(immolate.ability.periodic, 'the DoT is untouched').toEqual(
    sampleSignatureAbilities.find((ability) => ability.spec === 'Destruction' && ability.name === 'Immolate')!.periodic,
  )
  expect(immolate.damageMultiplier).toBeCloseTo(1.1, 10)

  // Affliction's Corruption: Empowered Corruption's 0.36 across the six ticks, Shadow Mastery and Contagion multiplied.
  const corruption = spell('Affliction', 'Corruption')
  expect(corruption.ability.scaling.spellPowerCoefficient).toBeCloseTo(0.936 + 0.36, 10)
  expect(corruption.ability.scaling.spellPowerCoefficientPerTick).toBeCloseTo(0.156 + 0.06, 10)
  expect(corruption.damageMultiplier).toBeCloseTo(1.1 * 1.05, 10)
  expect(spell('Affliction', 'Siphon Life').damageMultiplier, 'Contagion does not name Siphon Life').toBeCloseTo(1.1, 10)
  expect(spell('Destruction', 'Incinerate').ability.castTimeSeconds, "Emberstorm's tenth off Incinerate").toBeCloseTo(2.25, 10)
  expect(talentedSpell(bolt.ability, 'Mage', pointsOf('Destruction')).talents, 'another class takes none').toEqual([])

  // Incinerate stays Destruction's signature, but the rotation casts wowsims' Shadow Bolt.
  expect(getSignatureAbility('Warlock', 'Destruction')?.name).toBe('Incinerate')
  expect(getRotationAbilities('Warlock', 'Destruction').map((ability) => ability.name).sort()).toEqual(['Immolate', 'Shadow Bolt'])

  /*
   * Life Tap: 582 and 0.8 of spell power, raised 20% by Improved Life Tap 2/2, and the filler
   * rate that leaves. The two equations it must satisfy, checked as equations: the time adds up
   * to the share there was, and the taps return exactly the mana spent above regeneration.
   */
  expect(lifeTapMana(1000, 2)).toBeCloseTo((582 + 800) * 1.2, 10)
  const mana = { manaPerTap: 1658.4, tapSeconds: 1.5, regenPerSecond: 20 }
  const paced = fillerCastsWithTaps(0.9, 2.5, 420, 60, mana)
  expect(paced.castsPerSecond * 2.5 + paced.tapsPerSecond * 1.5, 'the time adds up').toBeCloseTo(0.9, 10)
  expect(paced.tapsPerSecond * 1658.4, 'and so does the mana').toBeCloseTo(60 + paced.castsPerSecond * 420 - 20, 10)
  expect(fillerCastsWithTaps(1, 2.5, 420, 0, { ...mana, regenPerSecond: 500 }), 'regeneration that covers it changes nothing').toEqual({
    castsPerSecond: 0.4,
    tapsPerSecond: 0,
  })

  // On the estimate: every warlock spec spends globals tapping, and no other caster does.
  for (const spec of ['Affliction', 'Demonology', 'Destruction'] as const) {
    const tapping = bestCaseSimulation('Warlock', spec, 'Caster DPS').result.breakdown.find((row) => row.label === 'Time spent on Life Tap')
    expect(Number(tapping?.value), `${spec} taps for a tenth of the fight or so`).toBeGreaterThan(5)
    expect(Number(tapping?.value)).toBeLessThan(20)
  }
  expect(bestCaseSimulation('Mage', 'Fire', 'Caster DPS').result.breakdown.some((row) => row.label === 'Time spent on Life Tap')).toBe(false)
})

test("the other casters' spell talents change the spells they name, by what wowsims and the tooltip say", () => {
  const pointsOf = (className: TbcClass, spec: TbcSpec) =>
    talentBuilds.builds.find((build) => build.className === className && build.spec === spec)!.points as Record<number, number>
  const spell = (className: TbcClass, spec: TbcSpec, name: string) =>
    talentedSpell(
      sampleSignatureAbilities.find((ability) => ability.className === className && ability.spec === spec && ability.name === name)!,
      className,
      pointsOf(className, spec),
    )
  const worth = (each: ReturnType<typeof spell>) => spellCritWorth(SPELL_CRIT_DAMAGE_MULTIPLIER, each)

  // Arcane Blast: Arcane Focus's 10% hit, Arcane Impact's 6% crit, Spell Power's half again the crit bonus.
  const blast = spell('Mage', 'Arcane', 'Arcane Blast')
  expect(blast).toMatchObject({ hitChance: 0.1, critBonus: 0.5, damageMultiplier: 1, critBurn: 0 })
  expect(blast.critChance).toBeCloseTo(0.06, 10)
  expect(worth(blast)).toBeCloseTo(1.75, 10)

  // Fireball: 3.0 seconds, 1.15 of spell power, 9% crit, 10% damage, 3% hit, and Ignite's 40% of the whole crit: 1.5 × 1.4.
  const fireball = spell('Mage', 'Fire', 'Fireball')
  expect(fireball.ability.castTimeSeconds).toBeCloseTo(3, 10)
  expect(fireball.ability.scaling.spellPowerCoefficient).toBeCloseTo(1.15, 10)
  expect(fireball.critChance).toBeCloseTo(0.09, 10)
  expect(fireball.damageMultiplier).toBeCloseTo(1.1, 10)
  expect(fireball.hitChance, "the tooltip's 3%, not doubled").toBeCloseTo(0.03, 10)
  expect(worth(fireball), 'Ignite is a share of the crit, not of its bonus').toBeCloseTo(2.1, 10)

  // Frostbolt: 2.5 seconds, 0.1 more of spell power, a 100% crit bonus, 6% and 5% multiplied; binary, so nothing resisted in part.
  const frostbolt = spell('Mage', 'Frost', 'Frostbolt')
  expect(frostbolt.ability.castTimeSeconds).toBeCloseTo(2.5, 10)
  expect(frostbolt.ability.scaling.spellPowerCoefficient).toBeCloseTo(0.8143 + 0.1, 10)
  expect(frostbolt.damageMultiplier).toBeCloseTo(1.06 * 1.05, 10)
  expect(worth(frostbolt)).toBeCloseTo(2, 10)
  expect(frostbolt.ability.binary).toBe(true)

  // Lightning Bolt: 2.0 seconds, 10% crit from two trees, Elemental Fury's 100%, and a fifth of bolts fire a second at half damage.
  const bolt = spell('Shaman', 'Elemental', 'Lightning Bolt')
  expect(bolt.ability.castTimeSeconds).toBeCloseTo(2, 10)
  expect(bolt.critChance).toBeCloseTo(0.1, 10)
  expect(bolt.hitChance).toBeCloseTo(0.06, 10)
  expect(bolt.damageMultiplier).toBeCloseTo(1.05, 10)
  expect(bolt.freeCopy).toBeCloseTo(0.2 * 0.5, 10)
  expect(worth(bolt)).toBeCloseTo(2, 10)

  // Starfire: 3.0 seconds, 1.2 of spell power, 4% crit, a 100% crit bonus, and Nature's Grace's half second after a crit.
  const starfire = spell('Druid', 'Balance', 'Starfire')
  expect(starfire.ability.castTimeSeconds).toBeCloseTo(3, 10)
  expect(starfire.ability.scaling.spellPowerCoefficient).toBeCloseTo(1.2, 10)
  expect(starfire.critChance).toBeCloseTo(0.04, 10)
  expect(starfire.castTimeAfterCrit).toBe(0.5)
  expect(worth(starfire)).toBeCloseTo(2, 10)
  // No rotation casts a spell with it: the estimate shortens the average cast on the single-spell path only.
  for (const { className, specs } of tbcClasses) {
    for (const spec of specs) {
      const rotation = getRotationAbilities(className, spec)
      if (rotation.length < 2) continue
      for (const ability of rotation) expect(talentedSpell(ability, className, { 789: 1 }).castTimeAfterCrit, `${spec} ${ability.name}`).toBe(0)
    }
  }

  // Shadow: Darkness and Shadowform on everything, Mind Blast every 5.5 seconds, Shadow Word: Pain two ticks longer.
  const mindBlast = spell('Priest', 'Shadow', 'Mind Blast')
  expect(mindBlast.ability.cooldownSeconds).toBeCloseTo(5.5, 10)
  expect(mindBlast.critChance).toBeCloseTo(0.12, 10)
  const pain = spell('Priest', 'Shadow', 'Shadow Word: Pain')
  expect(pain.ability.periodic).toMatchObject({ ticks: 8, durationSeconds: 24, totalBaseAmount: 8 * 206, perTickBaseAmount: 206 })
  expect(pain.ability.scaling.spellPowerCoefficient).toBeCloseTo(8 * 0.183, 10)
  for (const each of [mindBlast, pain, spell('Priest', 'Shadow', 'Mind Flay'), spell('Priest', 'Shadow', 'Vampiric Touch')]) {
    expect(each.damageMultiplier, each.ability.name).toBeCloseTo(1.1 * 1.15, 10)
    expect(each.hitChance, each.ability.name).toBeCloseTo(0.1, 10)
  }

  // And what helps a spell hit is named for the Gear tab.
  expect(spellHitTalents(blast.ability, 'Mage', pointsOf('Mage', 'Arcane'))).toEqual([{ talent: 'Arcane Focus', value: 0.1 }])
  expect(spellHitTalents(fireball.ability, 'Mage', { 76: 5 }), 'Arcane Focus does nothing for Fire').toEqual([])

  // No damage caster is told these are missing any more, and each says it is priced.
  for (const [className, spec] of [['Mage', 'Fire'], ['Mage', 'Frost'], ['Shaman', 'Elemental'], ['Priest', 'Shadow'], ['Druid', 'Balance']] as const) {
    const note = bestCaseSimulation(className, spec, 'Caster DPS').result.unmodelledTalentNote ?? ''
    for (const entry of spellTalents.filter((each) => each.className === className)) expect(note, `${spec}: ${entry.talent}`).not.toContain(entry.talent)
  }
})

test("a boss's level takes 6% off a spell in partial resists, and nothing off one that slows", () => {
  // wowsims: 28 resistance at level 73 over a cap of 350, a coefficient of 0.08, on its table's first stretch.
  const [quarter, half, most] = [0.55, 0.18, 0.03].map((atAThird) => atAThird * 0.24)
  expect(partialResistFactor(3)).toBeCloseTo(1 - (0.25 * quarter + 0.5 * half + 0.75 * most), 10)
  expect(partialResistFactor(3)).toBeCloseTo(0.94, 3)
  expect(partialResistFactor(3, true), 'Frostbolt and Mind Flay are all or nothing').toBe(1)
  expect(partialResistFactor(0), 'and an equal has no level on you').toBe(1)
  expect(
    sampleSignatureAbilities.filter((ability) => ability.binary).map((ability) => ability.name).sort(),
    "the two wowsims flags SpellFlagBinary",
  ).toEqual(['Frostbolt', 'Mind Flay'])
})

test('a school multiplier reaches the spells of that school and no others', () => {
  /*
   * **The field four features were waiting on.** A school-scoped multiplier cannot be applied without
   * knowing which spells it reaches, so until `spellSchool` existed the honest answer was to refuse
   * every one of them by name.
   *
   * Sourced per ability rather than inferred from the class, which matters for the ones that
   * surprise: a Druid's **Starfire is Arcane**, not Nature, and a Shaman's **Lightning Bolt is
   * Nature** rather than the Frost its icon suggests.
   */
  const schoolOf = (className: TbcClass, spec: TbcSpec, name: string) =>
    getRotationAbilities(className, spec).find((ability) => ability.name === name)?.spellSchool

  expect(schoolOf('Druid', 'Balance', 'Starfire'), 'Starfire is Arcane, not Nature').toBe('Arcane')
  expect(schoolOf('Shaman', 'Elemental', 'Lightning Bolt'), 'Lightning Bolt is Nature').toBe('Nature')
  expect(schoolOf('Warlock', 'Destruction', 'Immolate')).toBe('Fire')
  expect(schoolOf('Warlock', 'Destruction', 'Shadow Bolt'), "Destruction's filler since 2026-12-14").toBe('Shadow')
  expect(schoolOf('Warlock', 'Affliction', 'Corruption')).toBe('Shadow')
  expect(schoolOf('Mage', 'Frost', 'Frostbolt')).toBe('Frost')
  expect(schoolOf('Paladin', 'Protection', 'Consecration'), 'Holy, and on the tank spec').toBe('Holy')

  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id
  const sacrifice = { [idOf('Warlock', 'Demonic Sacrifice')]: 1 }

  expect(
    deriveTalentModifiers(sacrifice).schoolDamageMultipliers.Shadow,
    'Demonic Sacrifice is +15% to one school',
  ).toBeCloseTo(1.15, 10)
  expect(deriveTalentModifiers({}).schoolDamageMultipliers, 'and {} is the identity').toEqual({})

  /*
   * **Applied per spell, not to the total**, which is the point of having the school at all. An
   * Affliction warlock casts nothing but Shadow, so every row moves; a Destruction warlock casts
   * Shadow Bolt and a Fire Immolate, so the bolt moves and the Immolate does not. That second half
   * is the assertion with teeth — folding the multiplier into the shared term would move both.
   * (Until 2026-12-14 Destruction cast Incinerate, so nothing of it moved at all, and the sacrifice
   * its own talents take reached nothing.)
   */
  const simulate = (spec: TbcSpec, points: Record<number, number>) => {
    const character: CharacterProfile = { faction: 'Alliance', race: 'Gnome', className: 'Warlock', spec }
    const gear = normalizeGearForCharacter(defaultGear, 'Warlock', spec)
    return calculateSimulation(character, gear, calculateStats(character, gear), 'Caster DPS', [], undefined, points)
  }
  const read = (spec: TbcSpec, points: Record<number, number>) => simulate(spec, points).scoreExact
  const source = (spec: TbcSpec, points: Record<number, number>, name: string) =>
    simulate(spec, points).damageSources.find((each) => each.name === name)!.dps

  expect(read('Affliction', sacrifice) / read('Affliction', {}), 'every Affliction spell is Shadow').toBeCloseTo(
    1.15,
    4,
  )
  expect(source('Destruction', sacrifice, 'Shadow Bolt') / source('Destruction', {}, 'Shadow Bolt'), 'the Shadow Bolt takes it').toBeCloseTo(1.15, 6)
  expect(source('Destruction', sacrifice, 'Immolate'), 'a Shadow bonus cannot reach a Fire spell').toBeCloseTo(
    source('Destruction', {}, 'Immolate'),
    6,
  )

  /*
   * **Owning Demonic Sacrifice is not the same as using it**, and this is what a measurement caught
   * rather than a test. A Demonology warlock spends 41 points in the tree, so the best-case harness
   * hands them the talent — but they keep the Felguard, and upstream's `else` makes the two mutually
   * exclusive. Without the gate they read 968 against a correct 855, holding both halves at once.
   */
  expect(read('Demonology', sacrifice), 'a spec that keeps its demon collects no sacrifice bonus').toBeCloseTo(
    read('Demonology', {}),
    6,
  )
  expect(sacrificesDemon('Demonology')).toBe(false)
  expect(sacrificesDemon('Affliction')).toBe(true)
  expect(sacrificesDemon('Destruction')).toBe(true)

  /*
   * **And this is why the calibration table does not move.** The harness fills a spec's *primary*
   * tree, so only Demonology reaches Demonic Sacrifice — and Demonology is the one spec that does not
   * use it. A real Affliction or Destruction warlock dips into Demonology for exactly this talent,
   * which is a build the one-tree harness cannot express. The mechanism is asserted above rather than
   * through the table, because the table cannot show it.
   */
  const { result } = bestCaseSimulation('Warlock', 'Affliction', 'Caster DPS')
  expect(result.scoreExact, 'best case reaches no Demonology talents at all').toBeGreaterThan(0)
})

test('only Demonology keeps its demon, because the other two sacrifice it', () => {
  /*
   * **A warlock's demon is either a pet or a damage multiplier, never both**, and upstream's branch
   * is the whole reason this is scoped to one spec:
   *
   *     if DemonicSacrifice && SacrificeSummon { school multiplier } else { pet }
   *
   * Affliction and Destruction take the sacrifice — upstream's only preset is a Destruction warlock
   * sacrificing a Succubus for +15% shadow — and what that buys is a **school-scoped** multiplier
   * this simulator cannot express, because it records no spell school. Summon Felguard is the
   * 41-point Demonology talent, so for that spec the demon is the spec.
   */
  const demonRow = (spec: TbcSpec) => {
    const { result } = bestCaseSimulation('Warlock', spec, 'Caster DPS')
    return result.damageSources?.find((source) => source.name === 'Felguard')
  }
  expect(demonRow('Demonology'), 'Demonology keeps it').toBeDefined()
  expect(demonRow('Affliction'), 'Affliction sacrifices it').toBeUndefined()
  expect(demonRow('Destruction'), 'and so does Destruction').toBeUndefined()

  /*
   * **Attack power comes from the owner's SPELL power**, which is the structural difference from the
   * hunter's pet and the reason this could not reuse that module. A demon scales off the stat its
   * owner already stacks.
   */
  const bare = estimateWarlockPet({ ownerSpellPower: 0, attackTableMultiplier: 1, armorMitigation: 0 })
  const geared = estimateWarlockPet({ ownerSpellPower: 1000, attackTableMultiplier: 1, armorMitigation: 0 })
  expect(geared.dps, 'spell power reaches the demon').toBeGreaterThan(bare.dps)

  /*
   * Checked against the arithmetic rather than a literal, so a change to any constant fails here:
   * base attack power plus `(strength - 10) * 2`, plus 57% of spell power, all times the flat 1.65.
   *
   * **The `- 10` is not a typo and the 1.65 is two constants** — `ap * 1.5 * 1.1`, which upstream
   * comments as "demonic frenzy + hidden 10% boost". The 1.5 is a Demonic Frenzy upstream says it is
   * *simulating* as pre-stacked rather than modelling, and the 1.1 is labelled only as hidden. Both
   * are carried across as read, on the same principle as the hunter pet's unexplained 0.85.
   */
  const own = FELGUARD_BASE.attackPower + (FELGUARD_BASE.strength - FELGUARD_STRENGTH_OFFSET) * FELGUARD_STRENGTH_TO_ATTACK_POWER
  expect(felguardAttackPower(1000)).toBeCloseTo(
    (own + 1000 * FELGUARD_SPELL_POWER_TO_ATTACK_POWER) * FELGUARD_ATTACK_POWER_MULTIPLIER,
    6,
  )
  expect(FELGUARD_ATTACK_POWER_MULTIPLIER).toBeCloseTo(1.5 * 1.1, 10)

  /*
   * **Its Agility conversion is its own, and it is not the hunter pet's.** A demon gets 0.04 crit
   * percent a point where a hunter pet gets one percent per 33 Agility — two pets, two conversions,
   * and assuming they shared one would have been the easy mistake.
   */
  expect(felguardCritChance()).toBeCloseTo((FELGUARD_BASE.agility * 0.04) / 100, 10)
  expect(felguardCritChance()).not.toBeCloseTo(hunterPetCritChance(), 3)

  /*
   * **There is no family damage multiplier**, unlike the hunter's pet — `PetConfig.DamageMultiplier`
   * and the line applying it are both commented out upstream. Pinned so nobody copies the hunter's
   * assumed-family treatment across on the assumption that every pet has one.
   */
  expect(FELGUARD_HAS_FAMILY_MULTIPLIER).toBe(false)

  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id
  const unholy = deriveTalentModifiers({ [idOf('Warlock', 'Unholy Power')]: 5 })
  expect(unholy.demonDamageMultiplier, '+4% a rank').toBeCloseTo(1.2, 10)

  /*
   * **Demonic Tactics is one talent with two destinations** — the demon's crit and the warlock's own
   * spell crit — the same shape Serpent's Swiftness has for the hunter. Two extractors, one id.
   */
  const tactics = deriveTalentModifiers({ [idOf('Warlock', 'Demonic Tactics')]: 5 })
  expect(tactics.demonCritChance, 'the demon half').toBeCloseTo(0.05, 10)
  expect(tactics.spellCritChance, 'and the warlock half').toBeCloseTo(0.05, 10)

  // And the estimate says what it left out, including why the other two specs have nothing.
  const { result } = bestCaseSimulation('Warlock', 'Demonology', 'Caster DPS')
  expect(result.summary).toMatch(/Felguard/)
  /*
   * **The demon summary must not still say spell school is unrecorded.** It said exactly that, and
   * it stopped being true one commit later when `spellSchool` landed — the same rot this repo has
   * now caught four times. Affliction and Destruction get no demon because they *sacrifice* it for a
   * multiplier that is modelled, not because the school is missing.
   */
  expect(result.summary, 'the reason the other two specs have no demon is the sacrifice').toMatch(
    /sacrifices it for a school-scoped damage multiplier/,
  )
  expect(result.summary, 'and not a claim that spell school is unrecorded').not.toMatch(
    /records no spell school|no spell school at all/i,
  )
})

test('bleeds ignore armor, and Rake’s opener does not', () => {
  /*
   * **The fact this whole piece turns on, and upstream states it in a comment rather than leaving it
   * to be inferred** — `sim/core/spell_resistances.go`:
   *
   *     if spell.SpellSchool.Matches(SpellSchoolPhysical) {
   *         // All physical dots (Bleeds) ignore armor.
   *         if spellEffect.IsPeriodic { return }
   *         spellEffect.Damage *= attackTable.ArmorDamageReduction
   *     }
   *
   * Worth about 26% of every tick against this app's 7,700-armour target. **Rake's opening hit is not
   * periodic**, so it takes armour while its own ticks do not — a split inside one ability, and the
   * reason the module returns the halves separately.
   */
  const base = {
    attackPower: 2000,
    specialAttackTableMultiplier: 1,
    armorMitigation: 0,
    energyPerSecond: 10,
    comboPointsPerSecond: 5,
    rakeCostReduction: 0,
  }

  const soft = estimateFeralBleeds(base)
  const hard = estimateFeralBleeds({ ...base, armorMitigation: 0.5 })

  expect(hard.ripDps, 'Rip is all ticks, so armor cannot touch it').toBeCloseTo(soft.ripDps, 10)
  expect(hard.rakeDps, 'Rake loses only its opener to armor').toBeLessThan(soft.rakeDps)

  /*
   * And the size of that loss is exactly the opener, which is the assertion that would catch the
   * ticks being mitigated too: half the armour takes half the opener and nothing else.
   */
  const opener = RAKE.initialFlat + RAKE.initialAttackPowerCoefficient * base.attackPower
  const rakeCasts = 1 / (RAKE.ticks * RAKE.tickSeconds)
  expect(soft.rakeDps - hard.rakeDps).toBeCloseTo(rakeCasts * opener * 0.5, 6)

  /*
   * **Rip's opening cast deals nothing at all.** Upstream gives it `OutcomeFuncMeleeSpecialHit()`
   * with no base damage — the cast exists only to apply the dot and spend the points. So Rip's whole
   * damage is six ticks of `(1554 + 0.24 * AP) / 6`, which is that total over its 12 seconds.
   */
  const ripTotal = RIP.byComboPoints[5].flat + RIP.byComboPoints[5].attackPowerCoefficient * base.attackPower
  expect(soft.ripDps).toBeCloseTo(ripTotal / (RIP.ticks * RIP.tickSeconds), 6)

  /*
   * **Rip is a finisher, so combo points are a real ceiling** — and Rake is kept first when either
   * currency runs short, which is both the cheaper choice and the priority every Feral guide gives.
   */
  const noPoints = estimateFeralBleeds({ ...base, comboPointsPerSecond: 0 })
  expect(noPoints.ripUptime, 'no combo points, no Rip').toBe(0)
  expect(noPoints.rakeUptime, 'but Rake needs none').toBeCloseTo(1, 10)

  const starved = estimateFeralBleeds({ ...base, energyPerSecond: 2 })
  expect(starved.rakeUptime, 'Rake is maintained first out of a thin budget').toBeGreaterThan(starved.ripUptime)

  // Ferocity is the DRUID talent of that name — one energy off Rake, not the hunter's pet crit.
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id
  const druidFerocity = deriveTalentModifiers({ [idOf('Druid', 'Ferocity')]: 5 })
  expect(druidFerocity.rakeEnergyCostReduction, 'one energy a rank').toBe(5)
  expect(druidFerocity.petCritChance, "and none of the hunter's Ferocity").toBe(0)
  expect(deriveTalentModifiers({ [idOf('Hunter', 'Ferocity')]: 5 }).rakeEnergyCostReduction).toBe(0)

  /*
   * End to end: both bleeds are their own damage rows, and only a Feral druid has them. Shred needed
   * a combo-point value for Rip to be affordable at all — one point a cast, read from upstream.
   */
  const { result } = bestCaseSimulation('Druid', 'Feral', 'Physical DPS')
  for (const name of ['Rake', 'Rip']) {
    expect(
      result.damageSources?.some((source) => source.name === name),
      `${name} is its own row`,
    ).toBe(true)
  }
  expect(
    getRotationAbilities('Druid', 'Feral').find((ability) => ability.name === 'Shred')?.comboPointsPerUse,
  ).toBe(1)

  const fury: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const furyGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const furyResult = calculateSimulation(fury, furyGear, calculateStats(fury, furyGear), 'Physical DPS')
  expect(furyResult.damageSources?.some((source) => source.name === 'Rake' || source.name === 'Rip')).toBe(false)
})

test('rogue poisons are Nature damage on the spell table, so armor does not touch them', () => {
  /*
   * **The second unmitigated source this model has**, after Retribution's seals — and the reason that
   * distinction was built. Poisons roll `OutcomeFuncMagicHitAndCrit` upstream, not the melee table,
   * and they are Nature school. A poison taking armour mitigation would lose about a quarter of
   * itself against this app's 7,700-armour target, silently.
   */
  const rogue: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Rogue', spec: 'Assassination' }
  const gear = normalizeGearForCharacter(defaultGear, 'Rogue', 'Assassination')
  const stats = calculateStats(rogue, gear)

  const at = (armor: number) => {
    const result = calculateSimulation(rogue, gear, stats, 'Physical DPS', [], { ...defaultSimulationTarget, armor })
    const source = (name: string) => result.damageSources?.find((entry) => entry.name === name)?.dps ?? 0
    return { mainHand: source('Melee main hand'), instant: source('Instant Poison'), deadly: source('Deadly Poison') }
  }

  const soft = at(3000)
  const hard = at(12000)

  expect(hard.mainHand, 'armor reduces the physical rows').toBeLessThan(soft.mainHand)
  expect(hard.instant, 'and does not touch Instant Poison').toBeCloseTo(soft.instant, 10)
  expect(hard.deadly, 'or Deadly Poison').toBeCloseTo(soft.deadly, 10)
  expect(soft.instant).toBeGreaterThan(0)
  expect(soft.deadly).toBeGreaterThan(0)

  /*
   * **Instant on the main hand, Deadly on the off hand**, taken from upstream's own `FullConsumes`
   * preset rather than reasoned about — this app has no weapon-imbue slot, the same gap Windfury
   * Weapon already names, so a pairing has to be assumed and the sourced one is the honest choice.
   * The hand matters because the two weapons swing at different speeds.
   */
  expect(INSTANT_POISON_HAND).toBe('Main Hand')
  expect(DEADLY_POISON_HAND).toBe('Off Hand')
  expect(INSTANT_POISON.baseProcChance).toBe(0.2)
  expect(DEADLY_POISON.baseProcChance).toBe(0.3)

  const base = {
    mainHandSwingsPerSecond: 1,
    offHandSwingsPerSecond: 1,
    spellHitChance: 1,
    spellCritChance: 0,
    spellCritMultiplier: 1.5,
    bonusProcChance: 0,
    damageMultiplier: 1,
  }

  /*
   * **The dot cannot crit and Instant can**, which is the asymmetry worth pinning: upstream gives the
   * ticks `OutcomeFuncTick()`, a plain hit, and only Instant Poison rolls for a crit. Handing the dot
   * a crit multiplier would be exactly the quiet overstatement the damage table exists to expose.
   */
  const noCrit = estimateRoguePoisons(base)
  const withCrit = estimateRoguePoisons({ ...base, spellCritChance: 0.5 })
  expect(withCrit.instantDps, 'Instant Poison crits').toBeGreaterThan(noCrit.instantDps)
  expect(withCrit.deadlyDps, 'the dot does not').toBeCloseTo(noCrit.deadlyDps, 10)

  /*
   * **Spell hit, not melee hit.** A rogue carries almost no spell hit, which is why Master Poisoner
   * exists at all — and why this is a separate field from the shared `spellHitChance`.
   */
  expect(estimateRoguePoisons({ ...base, spellHitChance: 0.5 }).totalDps).toBeCloseTo(noCrit.totalDps / 2, 6)

  /*
   * Deadly Poison's steady state is the stacks the proc rate sustains, capped at five rather than
   * assumed to be five: a slow off-hand or a heavily missing rogue genuinely holds fewer.
   */
  expect(estimateRoguePoisons({ ...base, offHandSwingsPerSecond: 5 }).deadlyStacks, 'capped at five').toBe(5)
  const slow = estimateRoguePoisons({ ...base, offHandSwingsPerSecond: 0.1 })
  expect(slow.deadlyStacks, '0.1 swings a second at 30% over a 12s dot').toBeCloseTo(0.1 * 0.3 * 12, 10)
  expect(slow.deadlyStacks).toBeLessThan(DEADLY_POISON.maxStacks)

  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id
  const talented = deriveTalentModifiers({
    [idOf('Rogue', 'Improved Poisons')]: 5,
    [idOf('Rogue', 'Vile Poisons')]: 5,
    [idOf('Rogue', 'Master Poisoner')]: 2,
  })
  expect(talented.poisonProcChance, '+2% a rank, both poisons').toBeCloseTo(0.1, 10)
  expect(talented.poisonDamageMultiplier, '+4% a rank').toBeCloseTo(1.2, 10)
  expect(talented.poisonSpellHitChance, '+5% a rank, poisons only').toBeCloseTo(0.1, 10)
  // Scoped to the poisons rather than the actor, so a shared spell-hit field must stay untouched.
  expect(talented.spellHitChance, 'Master Poisoner is not general spell hit').toBe(0)

  // Nobody but a rogue is poisoned: a Fury warrior has no imbue and no poison rows.
  const fury: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const furyGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const furyResult = calculateSimulation(fury, furyGear, calculateStats(fury, furyGear), 'Physical DPS')
  expect(furyResult.damageSources?.some((entry) => /Poison/.test(entry.name))).toBe(false)
})

test('Slice and Dice is a finisher that deals no damage, and three ceilings decide whether it stays up', () => {
  /*
   * **A finisher that deals no damage at all**, which is why it fits nowhere in `SignatureAbility`:
   * it spends 25 energy and five combo points to make the rogue swing 30% faster. The multiplier
   * belongs in the white-damage swing rate beside gear haste and Flurry, not in the damage table.
   */
  expect(SLICE_AND_DICE_HASTE).toBe(1.3)
  expect(SLICE_AND_DICE_ENERGY_COST).toBe(25)
  // A one-second global cooldown, not the usual 1.5 — read off the cast config rather than assumed.
  expect(SLICE_AND_DICE_GCD_SECONDS).toBe(1)
  expect(SLICE_AND_DICE_BASE_DURATIONS[SLICE_AND_DICE_COMBO_POINTS]).toBe(21)

  const plenty = {
    durationMultiplier: 1,
    energyRefundPerFinisher: 0,
    energyPerSecond: 10,
    gcdBudgetPerSecond: 1,
    comboPointsPerSecond: 5,
  }
  expect(estimateSliceAndDice(plenty).uptime, 'affordable in every currency').toBeCloseTo(1, 10)
  expect(estimateSliceAndDice(plenty).speedMultiplier).toBeCloseTo(SLICE_AND_DICE_HASTE, 10)

  /*
   * **Relentless Strikes makes it exactly free, and that is two constants cancelling rather than an
   * approximation**: 25 energy handed back against a 25 energy cost. A rogue who has it pays only
   * the global cooldown and the combo points.
   */
  expect(estimateSliceAndDice({ ...plenty, energyRefundPerFinisher: 25 }).netEnergyPerSecond).toBe(0)

  /*
   * **The combo-point ceiling is the one that actually binds**, which is why the model takes a
   * generation rate at all. Starve the points and the uptime falls in proportion; starve the energy
   * and it does the same. Asserted as sizes rather than directions, because a ceiling wired to the
   * wrong term still moves the answer downward.
   */
  // A five-point refresh every 21s needs 5/21 combo points a second. Half that is half the uptime.
  const pointsNeeded = SLICE_AND_DICE_COMBO_POINTS / SLICE_AND_DICE_BASE_DURATIONS[SLICE_AND_DICE_COMBO_POINTS]
  const starvedPoints = estimateSliceAndDice({ ...plenty, comboPointsPerSecond: pointsNeeded / 2 })
  expect(starvedPoints.uptime, 'half the points needed is half the uptime').toBeCloseTo(0.5, 10)
  expect(
    estimateSliceAndDice({ ...plenty, comboPointsPerSecond: pointsNeeded }).uptime,
    'and exactly enough is exactly full',
  ).toBeCloseTo(1, 10)
  const starvedEnergy = estimateSliceAndDice({ ...plenty, energyPerSecond: 0.5 })
  expect(starvedEnergy.uptime).toBeLessThan(1)
  expect(starvedEnergy.uptime).toBeCloseTo(0.5 / SLICE_AND_DICE_ENERGY_COST / (1 / 21), 6)

  // Improved Slice and Dice buys duration, so it buys uptime for a points-starved rogue.
  expect(
    estimateSliceAndDice({ ...plenty, comboPointsPerSecond: 0.5, durationMultiplier: 1.45 }).uptime,
  ).toBeGreaterThan(starvedPoints.uptime)

  /*
   * **Combat Potency reads landed OFF-HAND hits and nothing else.** Upstream checks `Landed()` and
   * then `ProcMaskMeleeOH`, citing the spell's own mask — so main-hand swings and specials return
   * zero, and that is what makes the talent worth exactly what the off-hand swing rate is worth.
   */
  expect(combatPotencyEnergyPerSecond(2, 15)).toBeCloseTo(2 * 0.2 * 15, 10)
  expect(combatPotencyEnergyPerSecond(2, 0), 'untalented returns nothing').toBe(0)

  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id
  const modifiers = deriveTalentModifiers({
    [idOf('Rogue', 'Combat Potency')]: 5,
    [idOf('Rogue', 'Improved Slice and Dice')]: 3,
    [idOf('Rogue', 'Relentless Strikes')]: 1,
  })
  expect(modifiers.offHandEnergyPerProc, '3 energy a rank').toBe(15)
  expect(modifiers.sliceAndDiceDurationMultiplier, '+15% duration a rank').toBeCloseTo(1.45, 10)
  expect(modifiers.finisherEnergyRefund, 'flat 25, because it is a one-point talent').toBe(25)

  /*
   * **Mutilate grants two combo points where the other two fillers grant one**, and that one field
   * is the difference between an Assassination rogue reading 70% Slice and Dice uptime and reading
   * 100%. Read from `AddComboPoints` in each ability's own file upstream.
   */
  const cpOf = (spec: TbcSpec) =>
    getRotationAbilities('Rogue', spec).find((ability) => ability.resource?.type === 'Energy')?.comboPointsPerUse
  expect(cpOf('Assassination'), 'Mutilate').toBe(2)
  expect(cpOf('Combat'), 'Sinister Strike').toBe(1)
  expect(cpOf('Subtlety'), 'Hemorrhage').toBe(1)

  /*
   * End to end: every rogue holds it at 100%, which is what real rogues do, and it moves **white
   * damage only**. The specials are bounded by energy and the global cooldown, neither of which
   * melee haste touches — so a rogue swinging 30% faster presses exactly as many buttons. That is
   * the assertion which would catch the multiplier being wired into the wrong term.
   */
  for (const spec of ['Combat', 'Assassination', 'Subtlety'] as const) {
    const { result } = bestCaseSimulation('Rogue', spec, 'Physical DPS')
    const uptime = result.breakdown.find((entry) => entry.label === 'Slice and Dice uptime')
    expect(uptime, `${spec} reports its uptime`).toBeDefined()
    expect(uptime!.value, `${spec} holds Slice and Dice up`).toBe(100)
  }

  // Nobody else gets it: a Fury warrior has no energy bar and no finishers.
  const fury: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const furyGear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const furyResult = calculateSimulation(fury, furyGear, calculateStats(fury, furyGear), 'Physical DPS')
  expect(furyResult.breakdown.some((entry) => entry.label === 'Slice and Dice uptime')).toBe(false)
})

test('Frenzy is a refreshing aura, not a consumed stack, and it reaches the auto attack alone', () => {
  /*
   * **Why this is not Flurry**, which is the whole reason it needed its own closed form.
   *
   * Flurry is three stacks that a white hit *consumes*, so its uptime is a Markov chain over the
   * stack count. Frenzy is a fixed 8-second duration that any proc *refreshes* and nothing consumes,
   * so the question is "was there a proc in the last 8 seconds" — for a Poisson process of rate λ,
   * `1 - exp(-8λ)`, and the multiplier is `1 + 0.3 · uptime`.
   */
  expect(HUNTER_PET_FRENZY_HASTE).toBe(1.3)
  expect(HUNTER_PET_FRENZY_DURATION_SECONDS).toBe(8)

  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  // 0.2 a rank, so rank 5 is certainty — and 0, not 1, is the untalented identity, because it is a
  // probability rather than a factor.
  expect(deriveTalentModifiers({ [idOf('Hunter', 'Frenzy')]: 5 }).petFrenzyProcChance).toBeCloseTo(1, 10)
  expect(deriveTalentModifiers({}).petFrenzyProcChance).toBe(0)

  // Untalented is exactly 1, which is what an empty tree has to reproduce.
  expect(
    frenzySpeedMultiplier({ procChance: 0, petCritChance: 0.2, baseSwingsPerSecond: 1, abilityUsesPerSecond: 0.5 }),
  ).toBe(1)

  /*
   * The closed form, checked against the arithmetic at a rate where the fixed point does not bite:
   * with no auto attacks at all, λ is just the ability rate and the answer is exact rather than
   * iterated. That isolates the formula from the iteration.
   */
  const abilitiesOnly = frenzySpeedMultiplier({
    procChance: 1,
    petCritChance: 0.2,
    baseSwingsPerSecond: 0,
    abilityUsesPerSecond: 0.5,
  })
  const expectedUptime = 1 - Math.exp(-0.5 * 0.2 * HUNTER_PET_FRENZY_DURATION_SECONDS)
  expect(abilitiesOnly).toBeCloseTo(1 + (HUNTER_PET_FRENZY_HASTE - 1) * expectedUptime, 10)

  /*
   * **The fixed point, which is the part that could not be solved in closed form.** λ counts the
   * pet's crits, and the pet's crits come partly from auto attacks whose rate Frenzy itself raises.
   * More swings must mean more uptime, and the result must stay bounded by the 1.3 the aura grants —
   * an iteration that diverged would sail past it.
   */
  const slow = frenzySpeedMultiplier({ procChance: 1, petCritChance: 0.15, baseSwingsPerSecond: 0.4, abilityUsesPerSecond: 0 })
  const fast = frenzySpeedMultiplier({ procChance: 1, petCritChance: 0.15, baseSwingsPerSecond: 1.2, abilityUsesPerSecond: 0 })
  expect(fast, 'a faster pet procs it more often').toBeGreaterThan(slow)
  expect(fast, 'and it can never exceed the haste the aura grants').toBeLessThan(HUNTER_PET_FRENZY_HASTE)
  expect(
    frenzySpeedMultiplier({ procChance: 1, petCritChance: 1, baseSwingsPerSecond: 100, abilityUsesPerSecond: 0 }),
    'at certainty it approaches the full 30% and stops',
  ).toBeCloseTo(HUNTER_PET_FRENZY_HASTE, 6)

  /*
   * **It reaches the auto attack and nothing else**, which is the assertion that would catch it being
   * wired into the wrong term. The aura is `MeleeSpeedMultiplier`; every pet ability is
   * `IgnoreHaste: true` on its cast and Kill Command has no cast at all, so a frenzied pet swings
   * more and presses its buttons exactly as often.
   */
  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Beast Mastery' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery')
  const stats = calculateStats(hunter, gear)
  const read = (points: Record<number, number>) => {
    const sim = calculateSimulation(hunter, gear, stats, 'Physical DPS', [], undefined, points)
    const source = (name: string) => sim.damageSources!.find((entry) => entry.name === name)?.dps ?? 0
    return {
      melee: source('Pet melee'),
      bite: source('Pet Bite'),
      claw: source('Pet Claw'),
      killCommand: source('Pet Kill Command'),
      uptime: sim.breakdown.find((entry) => entry.label === 'Pet Frenzy uptime')?.value,
    }
  }

  const bare = read({})
  const frenzied = read({ [idOf('Hunter', 'Frenzy')]: 5 })

  expect(frenzied.melee, 'the auto attack speeds up').toBeGreaterThan(bare.melee)
  for (const key of ['bite', 'claw', 'killCommand'] as const) {
    expect(frenzied[key], `${key} is focus- or cooldown-bound, not speed-bound`).toBeCloseTo(bare[key], 10)
  }

  // The uptime is reported rather than only the multiplier, because that is the figure a log shows.
  expect(bare.uptime, 'no row at all when untalented').toBeUndefined()
  expect(frenzied.uptime).toBeDefined()
  expect(frenzied.uptime!).toBeGreaterThan(0)
  expect(frenzied.uptime!).toBeLessThan(100)
})

test('Focused Fire reaches the hunter, and only the half this model has a field for', () => {
  /*
   * Two halves, and only one is expressible. Upstream writes
   * `PseudoStats.DamageDealtMultiplier *= 1.0 + 0.01*rank` on the **hunter**, gated on owning a pet,
   * and separately a `BonusCritRating` of 10% a rank on the **pet's Kill Command specifically**.
   *
   * The first is taken as `rangedDamageMultiplier`, which is a judgement rather than a reading: every
   * hunter here has a pet and every point of hunter damage this model computes is ranged, so a
   * blanket multiplier and a ranged one coincide. The second is a per-spell crit bonus and this
   * record has no field shaped like a spell, so it stays refused with that reason.
   */
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  const focusedFire = idOf('Hunter', 'Focused Fire')
  const maxed = deriveTalentModifiers({ [focusedFire]: 2 })
  expect(maxed.rangedDamageMultiplier, '+1% a rank, max 2').toBeCloseTo(1.02, 10)
  // It must not leak onto the pet, which is the actor it is *named* after but does not scale.
  expect(maxed.petDamageMultiplier).toBe(1)
  expect(maxed.petCritChance).toBe(0)

  const hunter: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Beast Mastery' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery')
  const stats = calculateStats(hunter, gear)
  const read = (points: Record<number, number>) => {
    const sim = calculateSimulation(hunter, gear, stats, 'Physical DPS', [], undefined, points)
    const source = (name: string) => sim.damageSources!.find((entry) => entry.name === name)?.dps ?? 0
    return { autoShot: source('Auto Shot'), petMelee: source('Pet melee'), killCommand: source('Pet Kill Command') }
  }

  const bare = read({})
  const talented = read({ [focusedFire]: 2 })

  expect(talented.autoShot, "the hunter's own shot gains 2%").toBeCloseTo(bare.autoShot * 1.02, 6)
  expect(talented.petMelee, 'and the pet gains nothing, because the multiplier is the owner’s').toBeCloseTo(
    bare.petMelee,
    10,
  )

  /*
   * **The refused half is still refused, and for the right reason.** A test asserting a talent is
   * ingested proves nothing about the part that was left out, and this repo's recurring failure is
   * prose that stops matching the code — so the reason is checked, not just the absence.
   */
  const refusal = rawTalentEffects.skipped.find(
    (entry) => entry.className === 'Hunter' && /Focused Fire/.test(entry.talent),
  )
  expect(refusal, 'the per-spell half is named rather than silently dropped').toBeDefined()
  expect(refusal!.reason).toMatch(/per-spell|Kill Command/i)
})

test('the pet shares featureFlags quotes are the shares the model produces', () => {
  /*
   * `featureFlags.ts` says the pet's abilities are worth "about 2.4%" of a Beast Mastery hunter and
   * the pet as a whole "13.3% of the total". Its own header forbids adding a numeric bullet there
   * without an assertion behind it — the file has been wrong twice by not moving when the model
   * improved, and both times the sentence carried a number nothing checked.
   *
   * Bracketed on **both** sides rather than bounded below, for the same reason the calibration range
   * is: a one-sided bound passes silently while the model changes underneath it. Improving the pet is
   * supposed to fail this and force the sentence to be rewritten.
   *
   * Measured at best case — rank-1 BiS, every buff and consumable, the tree filled to 61 — because
   * that is the character `featureFlags.ts` is describing and the one the calibration table uses.
   */
  const { result } = bestCaseSimulation('Hunter', 'Beast Mastery', 'Physical DPS')
  const sources = result.damageSources ?? []
  const petRows = sources.filter((source) => source.name.startsWith('Pet'))
  const focusRows = petRows.filter((source) => source.name === 'Pet Bite' || source.name === 'Pet Claw')
  const killCommandRow = petRows.find((source) => source.name === 'Pet Kill Command')

  expect(petRows.map((source) => source.name).sort(), 'every pet source is itemised').toEqual([
    'Pet Bite',
    'Pet Claw',
    'Pet Kill Command',
    'Pet melee',
  ])

  const share = (rows: typeof sources) => rows.reduce((sum, source) => sum + source.dps, 0) / result.scoreExact

  // Recentred on 2026-11-02, when Hunter's Mark lifted the Hunter's shots and not the pet's: 2.1% and
  // 3.4% became 1.9% and 3.1%, then 2.0% and 3.2% with Bestial Wrath.
  expect(share(focusRows), 'featureFlags says the focus abilities are about 2.0%').toBeGreaterThan(0.015)
  expect(share(focusRows)).toBeLessThan(0.023)
  expect(share([killCommandRow!]), 'featureFlags says Kill Command is about 3.2%').toBeGreaterThan(0.026)
  expect(share([killCommandRow!])).toBeLessThan(0.036)
  // Recentred on 2026-10-20 (it was 0.175 to 0.195, around 18.4%): the off hand's enchant took the
  // owner up and the pet's share from 17.55% to 17.49%, under a floor the prose had already left.
  // And again on 2026-11-02: 17.5% to 16.0%, for the same reason, then 16.5% with Bestial Wrath.
  expect(share(petRows), 'featureFlags says the pet as a whole is about 16.5%').toBeGreaterThan(0.15)
  expect(share(petRows)).toBeLessThan(0.17)

  /*
   * **The comparison featureFlags leans on: Kill Command beats Bite and Claw together.** It lands
   * about 7.7 times a minute against their 21.6, and still wins, because it is the only pet ability
   * that scales with the owner's attack power. That single fact is why the previous pass's
   * conclusion — that the focus abilities were the pet's remaining gap — was wrong.
   */
  expect(killCommandRow!.dps, 'the one that scales beats the two that do not').toBeGreaterThan(
    focusRows.reduce((sum, source) => sum + source.dps, 0),
  )

  /*
   * **And the one that decides whether the abilities matter at all is Bestial Discipline, not gear.**
   *
   * The first version of this assertion compared a naked untalented hunter against a best-case one
   * and expected the ability share of the pet to *fall*, on the reasoning that flat rolls cannot
   * follow attack power. It failed, and it was right to: 17.45% against 18.14%. The comparison
   * conflated two effects pulling opposite ways.
   *
   * Held apart, both are real. Gear alone takes the share **17.45% → 15.12%**, which is the flat-roll
   * mechanism. Bestial Discipline alone takes it **17.45% → 27.75%**, because doubling focus income
   * doubles the ability rate, and that is much the larger of the two. So the controlled comparison is
   * same gear, different talents — and the claim about gear is asserted where it can be exact, in the
   * unit test above, as the ability DPS not moving at all when the owner gains 2,000 attack power.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Night Elf', className: 'Hunter', spec: 'Beast Mastery' }
  const gear = normalizeGearForCharacter(defaultGear, 'Hunter', 'Beast Mastery')
  const stats = calculateStats(character, gear)
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  /*
   * **Scoped to the focus abilities**, not to every pet row. Kill Command is a pet source too and it
   * spends no focus at all — it is the owner's mana and the owner's crits — so counting it here
   * would dilute a ratio that is supposed to be about focus income, and it did: this assertion broke
   * the moment Kill Command landed, which is the filter earning its comment.
   */
  const focusAbilityShareOfPet = (points: Record<number, number>) => {
    const sim = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, points)
    const rows = (sim.damageSources ?? []).filter((source) => source.name.startsWith('Pet'))
    const focus = rows.filter((source) => source.name === 'Pet Bite' || source.name === 'Pet Claw')
    return focus.reduce((sum, s) => sum + s.dps, 0) / rows.reduce((sum, s) => sum + s.dps, 0)
  }

  expect(
    focusAbilityShareOfPet({ [idOf('Hunter', 'Bestial Discipline')]: 2 }),
    'Bestial Discipline is what makes the focus abilities worth counting',
  ).toBeGreaterThan(focusAbilityShareOfPet({}) * 1.5)
})

test('a farming route is computed from real spawns, and the sampling keeps the zone’s shape', () => {
  /*
   * **The route is ours and the coordinates are Wowhead's**, which is the whole reason this can exist
   * at all: `professionTypes.ts` records that wow-professions.com's routes are linked and never
   * copied, because they are that site's craft. Spawn coordinates are facts; a loop derived from them
   * is our own work.
   */
  expect(gatheringNodes.length, 'every gathering node across 1-375').toBe(45)
  expect(
    gatheringNodes.filter((node) => node.profession === 'Herbalism').length +
      gatheringNodes.filter((node) => node.profession === 'Mining').length,
    'and all of them belong to a gathering profession',
  ).toBe(gatheringNodes.length)

  /*
   * **No crates.** A first pass swept a range of object ids and kept whatever came back, which pulled
   * in a Crumpled Map, a Dalaran Crate and an Excavation Supply Crate — objects sitting between the
   * herb ids. The ingest declares the name it expects now, so a wrong id fails rather than shipping.
   */
  expect(gatheringNodes.filter((node) => /Crate|Crumpled|Supply/.test(node.name))).toEqual([])

  // The two nodes Wowhead publishes nothing for are recorded, so the gap reads as known.
  expect(nodesWithoutSpawnData.map((n) => n.name).sort()).toEqual(['Ancient Lichen', 'Ragveil'])

  /*
   * **The sampling stride is the assertion that matters most here.** Wowhead returns coordinates
   * sorted by x, so thinning by slicing the first N would cut the eastern half off every zone and the
   * density map would confidently show nodes in the wrong place. Every sampled zone must still span
   * most of its own width — a truncated one would bunch into the low-x end.
   */
  const sampled = gatheringNodes.flatMap((node) => node.zones.filter((zone) => zone.sampled))
  for (const zone of sampled) {
    const xs = zone.coords.map(([x]) => x)
    expect(Math.max(...xs) - Math.min(...xs), `${zone.zone} must still span its zone after sampling`).toBeGreaterThan(
      40,
    )
  }

  /*
   * The property matters more than the one zone that currently trips it, so it is asserted against
   * the stride itself: thinning an evenly spread set must keep both ends. A `slice(0, n)` passes
   * every other check in this test and fails only this one.
   *
   * **A tight cluster is not a truncation**, which is why the real-data check above is scoped to
   * sampled zones. Some nodes legitimately spawn in a single 2%-wide pocket of a secondary zone, and
   * asserting a minimum spread across every zone called that a defect.
   */
  const ascending: [number, number][] = Array.from({ length: 1000 }, (_, i) => [i / 10, 50])
  const stride = ascending.length / 320
  const thinned = Array.from({ length: 320 }, (_, i) => ascending[Math.floor(i * stride)])
  expect(thinned[0][0], 'sampling keeps the western end').toBeCloseTo(0, 5)
  expect(thinned[thinned.length - 1][0], 'and the eastern one').toBeGreaterThan(99)

  /*
   * Density buckets the spawns into a coarse grid, and intensity is relative to the busiest cell, so
   * the map reads the same whether a zone holds 50 nodes or 500.
   */
  const cells = densityCells([
    [0, 0],
    [1, 1],
    [99.9, 99.9],
  ])
  expect(cells.length, 'two corners, two cells').toBe(2)
  // The boundary point must land in the last cell rather than one past it.
  expect(cells.every((cell) => cell.x < DENSITY_GRID && cell.y < DENSITY_GRID)).toBe(true)
  expect(Math.max(...cells.map((cell) => cell.intensity)), 'the busiest cell is 1').toBe(1)

  const route = routesForNodes([{ material: 'Felweed', atSkill: 300 }])[0]
  expect(route.zone, 'busiest zone first').toBe('Hellfire Peninsula')
  expect(route.stops.length).toBeGreaterThan(5)
  expect(route.routeLength).toBeGreaterThan(0)

  // Every stop is inside the zone, since coordinates are percentages of its own extent.
  for (const [x, y] of route.stops) {
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x).toBeLessThanOrEqual(100)
    expect(y).toBeGreaterThanOrEqual(0)
    expect(y).toBeLessThanOrEqual(100)
  }
  // And visited once each, which is what makes it a loop rather than a wander.
  expect(new Set(route.stops.map(([x, y]) => `${x},${y}`)).size).toBe(route.stops.length)
})

test('the upgrade finder no longer claims most of the catalogue is estimated', () => {
  /*
   * It used to, and that was written when the catalogue held 230 hand-written items. It now holds
   * 4,554, overwhelmingly ingested — the claim had inverted without anyone touching it.
   *
   * `dataQuality` on every upgrade row is driven by `needsVerification`, so this is the same figure
   * the panel's prose quotes.
   */
  const flagged = allItems.filter((item) => item.needsVerification === true)
  const sourcedShare = (allItems.length - flagged.length) / allItems.length

  expect(allItems.length).toBeGreaterThan(4000)
  expect(sourcedShare, 'the catalogue is overwhelmingly sourced, and the panel says so').toBeGreaterThan(0.9)
  // Kept as a band rather than an exact number: it should move as data is verified, but a jump back
  // past 10% would mean the prose is wrong again.
  expect(flagged.length / allItems.length).toBeLessThan(0.1)
})

test('a saved build cannot bring back a different encounter target', async ({ page }) => {
  /*
   * The failure this pins was introduced by fixing the encounter and not following it through.
   * `target` was restored from the saved build, which outlived the controls that set it: a build
   * saved while the armor presets existed would come back carrying 3,500 armor, and the panel would
   * announce "one fixed target — level 73 with 3,500 armor" while telling the reader there was
   * nothing to configure. Two players would get different numbers for a reason neither could see.
   *
   * `buildSerialization` accepts any `{ level, armor }`, so this is reachable by importing a build
   * as well as by having saved one earlier — it is not only a migration concern.
   */
  await openApp(page)

  /*
   * Driven through **import** rather than through the autosave, which no longer exists — a load
   * starts clean since 2026-08-21. That is not a weakening of this test: the comment above already
   * said the autosave was only one of the two ways in, and import is the one that survives, because
   * anyone can paste a build exported before the encounter was fixed.
   */
  await openPlannerView(page, 'Build')
  const exported = await page.getByTestId('build-export-output').inputValue()
  const stale = JSON.parse(exported)
  stale.target = { id: 'stale', name: 'Stale caster target', level: 70, armor: 3500 }

  await page.getByTestId('build-import-input').fill(JSON.stringify(stale))
  await page.getByTestId('build-import-button').click()
  await page.getByTestId('build-import-load').click()

  await openSimulationTab(page)

  // The planted target must not surface anywhere.
  await expect(page.getByText(/3,500/)).toHaveCount(0)

  // And the estimate itself must run against the fixed boss, not the planted one. This is the whole
  // assertion now that the Encounter panel is gone — it was the sharper half of it anyway, since a
  // panel could have shown the right number while the model used the planted one.
  await expect(page.getByText(/vs\. a level 73 target/i)).toBeVisible()
})

test('every spec says what its own estimate misses, and none of them say the same thing', () => {
  /*
   * All 31 signature abilities carry researched prose about how far a single-ability approximation
   * sits from that spec's real rotation — that a Beast Mastery hunter's damage largely bypasses
   * Steady Shot, that Survival is brought for Expose Weakness rather than personal DPS. Every word of
   * it was written and **none of it reached the interface**, which is the same failure as the buffs
   * panel: real, sourced content wired to nothing.
   *
   * It matters most precisely where the estimate is weakest. 25 of 27 specs are single-ability
   * approximations, so for almost every spec this note *is* the honest part of the readout.
   */
  const races: Record<string, TbcRace> = {
    Warrior: 'Human',
    Paladin: 'Human',
    Hunter: 'Dwarf',
    Rogue: 'Human',
    Priest: 'Human',
    Shaman: 'Draenei',
    Mage: 'Human',
    Warlock: 'Human',
    Druid: 'Night Elf',
  }

  const notes = new Set<string>()
  let specs = 0

  for (const entry of tbcClasses) {
    for (const spec of entry.specs) {
      specs += 1
      const character: CharacterProfile = { faction: 'Alliance', race: races[entry.className], className: entry.className, spec }
      const gear = normalizeGearForCharacter(defaultGear, entry.className, spec)
      const stats = calculateStats(character, gear)
      const result = calculateSimulation(character, gear, stats, getRoleForSpec(entry.className, spec))

      expect(result.specNote, `${entry.className} ${spec} must say what its estimate misses`).toBeTruthy()
      expect(result.specNote!.length, `${entry.className} ${spec}'s note must be a real explanation`).toBeGreaterThan(60)
      notes.add(result.specNote!)
    }
  }

  expect(specs).toBe(27)
  // Distinct per spec. A shared note would mean the caveat had become boilerplate, which is the
  // failure mode this whole area keeps falling into — a caveat nobody reads is a caveat nobody acts
  // on, and an identical one across 27 specs earns that.
  expect(notes.size, 'each spec needs its own caveat, not a shared one').toBe(27)
})

test('the spec caveat is rendered with the result, not just computed', async ({ page }) => {
  await openApp(page)
  await openSimulationTab(page)

  const note = page.getByTestId('simulation-spec-note')
  await expect(note).toBeVisible()
  await expect(note).toContainText('What this estimate misses for your spec')
  // The default character is a Fury Warrior, so the note has to be Fury's rather than a generic one.
  await expect(note).toContainText(/Bloodthirst/i)
})

test('the estimate names unmodelled talents you actually took, and stays quiet otherwise', () => {
  /*
   * `unmodelledTalents` existed for an hour with a test as its only consumer — the same failure this
   * session kept finding elsewhere: real, written content reaching no user. The ingest refuses nine
   * talent groups it cannot express and records a reason for each; this is the player-facing half of
   * that decision.
   *
   * The silence matters as much as the message. Warning someone about talents they do not have is
   * noise, and noise is how a caveat stops being read — which is exactly how the four stale
   * disclosures earlier today managed to sit there being false.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Fury')
  const stats = calculateStats(character, gear)
  const noteFor = (points: Record<number, number>) =>
    calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, points).unmodelledTalentNote

  expect(noteFor({}), 'nothing spent, nothing to warn about').toBeUndefined()

  // Talents the model DOES express must not produce a warning either.
  expect(noteFor(furyTalentPoints([['Cruelty', 5], ['Flurry', 5]])), 'modelled talents are not a gap').toBeUndefined()

  // And when an unmodelled one is taken it is named specifically.
  const note = noteFor(furyTalentPoints([['Cruelty', 5], ['Deep Wounds', 3], ['Impale', 2]]))
  expect(note).toBeTruthy()
  expect(note).toContain('Deep Wounds')
  expect(note).toContain('Impale')
  expect(note, 'talents that ARE modelled must not be listed as gaps').not.toContain('Cruelty')
  expect(note, 'and it should say which way the estimate is wrong').toMatch(/low by/i)
})

test('the caveat names refused talents that share a group, by id rather than by the group label', () => {
  /*
   * Found in the Talents port: the ingest filed refusals under labels ("Mace/Sword/Poleaxe
   * Specialization", "Ignite / Combustion / Winters Chill", "Empowered Fireball / Frostbolt"), the
   * caveat split those back into names, and Sword Specialization, Winter's Chill and Empowered
   * Frostbolt came out as names no talent has. So a player who took them was never told. The ingest
   * now resolves each refusal to talent ids against the class's tree and fails on a name it can't find.
   */
  const pointsFor = (className: TbcClass, entries: readonly (readonly [string, number])[]) => {
    const byName = new Map(getTalentData(className)!.trees.flatMap((tree) => tree.talents).map((talent) => [talent.name, talent.id]))
    const points: Record<number, number> = {}
    for (const [name, rank] of entries) {
      expect(byName.get(name), `${name} must exist in the ingested ${className} tree`).toBeDefined()
      points[byName.get(name)!] = rank
    }
    return points
  }
  const noteFor = (className: TbcClass, spec: TbcSpec, points: Record<number, number>) => {
    const character: CharacterProfile = { faction: 'Alliance', race: legalRaceFor(className), className, spec }
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const stats = calculateStats(character, gear)
    return calculateSimulation(character, gear, stats, getRoleForSpec(className, spec), [], undefined, points).unmodelledTalentNote
  }

  const arms = noteFor('Warrior', 'Arms', pointsFor('Warrior', [['Two-Handed Weapon Specialization', 5], ['Sword Specialization', 5]]))
  expect(arms).toContain('Sword Specialization')
  expect(arms, 'the talent taken, not the group it is filed under').not.toMatch(/Mace|Poleaxe/)
  expect(arms, 'a modelled talent is not a gap').not.toContain('Two-Handed')

  const frost = noteFor('Mage', 'Frost', pointsFor('Mage', [['Arcane Instability', 3], ["Winter's Chill", 5], ['Summon Water Elemental', 1]]))
  expect(frost).toContain("Winter's Chill")
  expect(frost).toContain('Summon Water Elemental')
  expect(frost, 'nor its group mates').not.toMatch(/Empowered Arcane Missiles|Pyroblast|Blast Wave/)
  expect(frost, 'a modelled talent is not a gap').not.toContain('Arcane Instability')

  // Without them the same specs stay quiet: their modelled talents alone are no gap.
  expect(noteFor('Warrior', 'Arms', pointsFor('Warrior', [['Two-Handed Weapon Specialization', 5]]))).toBeUndefined()
  expect(noteFor('Mage', 'Frost', pointsFor('Mage', [['Arcane Instability', 3]]))).toBeUndefined()

  // A talent refused only in part is named with its part, since the rest is in the estimate.
  expect(noteFor('Hunter', 'Beast Mastery', pointsFor('Hunter', [['Focused Fire', 2]]))).toContain('Focused Fire (Kill Command half)')
  expect(noteFor('Shaman', 'Enhancement', pointsFor('Shaman', [['Stormstrike', 1]]))).toContain('Stormstrike (Nature debuff)')

  // Every refusal covers at least one real talent of its class, so none can go unnamed again.
  for (const entry of unmodelledTalents) {
    const ids = new Set(getTalentData(entry.className)!.trees.flatMap((tree) => tree.talents).map((talent) => talent.id))
    expect(entry.talents.length, `${entry.talent} covers a talent`).toBeGreaterThan(0)
    for (const { talentId } of entry.talents) expect(ids.has(talentId), `${entry.talent}: ${talentId} is a ${entry.className} talent`).toBe(true)
  }
})

test('a Frost Mage is told about the damage talents the estimate leaves out', () => {
  /*
   * The last silent gap: talents the ingest neither extracted nor refused reached no caveat at all.
   * Elemental Precision, Ice Shards and Piercing Ice were the ones this named until they were priced
   * per spell (2027-01-01). The Water Elemental is what a Frost Mage's estimate still leaves out.
   */
  const byName = new Map(getTalentData('Mage')!.trees.flatMap((tree) => tree.talents).map((talent) => [talent.name, talent.id]))
  const pointsFor = (entries: readonly (readonly [string, number])[]) =>
    Object.fromEntries(entries.map(([name, rank]) => [byName.get(name)!, rank])) as Record<number, number>
  const character: CharacterProfile = { faction: 'Alliance', race: legalRaceFor('Mage'), className: 'Mage', spec: 'Frost' }
  const gear = normalizeGearForCharacter(defaultGear, 'Mage', 'Frost')
  const stats = calculateStats(character, gear)
  const noteFor = (points: Record<number, number>) => calculateSimulation(character, gear, stats, 'Caster DPS', [], undefined, points).unmodelledTalentNote

  const note = noteFor(pointsFor([['Summon Water Elemental', 1], ['Molten Fury', 2], ['Ice Shards', 5], ['Arcane Instability', 3]]))
  expect(note).toContain('Summon Water Elemental')
  expect(note).toContain('Molten Fury')
  expect(note, 'a talent priced on its spells is not a gap').not.toContain('Ice Shards')
  expect(note, 'nor is a modelled one').not.toContain('Arcane Instability')
  expect(note, 'and it points to where each reason is').toMatch(/tooltip on the Talents tab says why/)

  // One alone is enough to be named, and utility alone stays quiet.
  expect(noteFor(pointsFor([['Summon Water Elemental', 1]]))).toContain('Summon Water Elemental')
  expect(noteFor(pointsFor([['Frostbite', 3], ['Improved Frost Nova', 2], ['Permafrost', 3]])), 'crowd control is not a gap').toBeUndefined()
})

test('talent scaling covers both Warrior DPS specs, and the tank reads its own', () => {
  /*
   * The scope described stage 1 as "Fury Warrior". Arms gets it free, and that is worth pinning
   * rather than leaving as a happy accident: `deriveTalentModifiers` is keyed by **talent id**, and
   * `warriorTalents.json` carries all three trees, so any spec that shares the class shares the
   * effects. Nothing about the mechanism is Fury-specific.
   *
   * Protection used to be the honest gap, and this test asserted it received nothing at all. Since
   * 2026-08-19 `calculateTankSurvivability` takes talents too, so the assertion below flipped: a
   * *DPS* talent must still not move a tank score, which is the sharper claim. Toughness and Vitality
   * reach it too, through the armour and Stamina `calculateStats` hands it; the caveat test below
   * pins that.
   */
  const talents = getTalentData('Warrior')!
  const byName = new Map<string, number>()
  for (const tree of talents.trees) for (const talent of tree.talents) byName.set(talent.name, talent.id)

  const points: Record<number, number> = {}
  for (const [name, rank] of [
    ['Cruelty', 5],
    ['Precision', 3],
    ['Two-Handed Weapon Specialization', 5],
    ['Improved Berserker Stance', 5],
  ] as const) {
    const id = byName.get(name)
    if (id !== undefined) points[id] = rank
  }

  const scoreFor = (spec: TbcSpec, role: CharacterRole, talentPoints: Record<number, number>) => {
    const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec }
    const gear = normalizeGearForCharacter(defaultGear, 'Warrior', spec)
    const stats = calculateStats(character, gear)
    return calculateSimulation(character, gear, stats, role, [], undefined, talentPoints).scoreExact
  }

  for (const spec of ['Arms', 'Fury'] as const) {
    const bare = scoreFor(spec, 'Physical DPS', {})
    const talented = scoreFor(spec, 'Physical DPS', points)
    expect(talented, `${spec} must benefit from talents`).toBeGreaterThan(bare)
  }

  /*
   * The DPS points above are Cruelty, Flurry and the rage talents — none of which the survivability
   * table rolls. A tank scored with them must not move at all, which is what proves the fields are
   * routed by destination rather than summed into one number.
   */
  expect(
    scoreFor('Protection', 'Tank', points),
    'DPS talents must not move Effective Health — the tank reads its own fields',
  ).toBe(scoreFor('Protection', 'Tank', {}))

  // And the talents it *does* read must move it, or the line above passes for the wrong reason.
  const anticipation = talents.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === 'Anticipation')!
  expect(
    scoreFor('Protection', 'Tank', { [anticipation.id]: 5 }),
    'Anticipation is Defense skill, which the tank table does roll',
  ).toBeGreaterThan(scoreFor('Protection', 'Tank', {}))
})

test('Rogue talents are ingested per class, and two classes can share a talent name safely', () => {
  /*
   * Stage 2. The ingest was Warrior-hardcoded; it is now class-parameterised, and Rogue is the first
   * class through it. Every Rogue value lands on a field Warrior already established, which was the
   * point — adding a class is adding extractors, not machinery.
   *
   * **Precision exists in both classes.** Different tree, different id, different max rank (Warrior 3,
   * Rogue 5). The ingest cross-checks each extracted name against that class's own tree, which is
   * what stops a name-based lookup resolving to the wrong talent — the classic trap this repo already
   * has a section about.
   */
  const warriorPrecision = getTalentData('Warrior')!.trees.flatMap((tree) => tree.talents).find((t) => t.name === 'Precision')!
  const roguePrecision = getTalentData('Rogue')!.trees.flatMap((tree) => tree.talents).find((t) => t.name === 'Precision')!
  expect(warriorPrecision.id).not.toBe(roguePrecision.id)
  expect(warriorPrecision.maxRank).toBe(3)
  expect(roguePrecision.maxRank).toBe(5)

  // Each resolves to its own effect, at its own max rank, rather than one shadowing the other.
  expect(deriveTalentModifiers({ [warriorPrecision.id]: 3 }).meleeHitChance).toBeCloseTo(0.03, 10)
  expect(deriveTalentModifiers({ [roguePrecision.id]: 5 }).meleeHitChance).toBeCloseTo(0.05, 10)

  const byName = new Map<string, number>()
  for (const tree of getTalentData('Rogue')!.trees) for (const talent of tree.talents) byName.set(talent.name, talent.id)
  const points: Record<number, number> = {}
  for (const [name, rank] of [['Malice', 5], ['Precision', 5], ['Deadliness', 5], ['Weapon Expertise', 2]] as const) {
    const id = byName.get(name)
    expect(id, `${name} must exist in the ingested Rogue tree`).toBeDefined()
    points[id!] = rank
  }

  const modifiers = deriveTalentModifiers(points)
  expect(modifiers.meleeCritChance, 'Malice is 1% crit per rank').toBeCloseTo(0.05, 10)
  expect(modifiers.attackPowerMultiplier, 'Deadliness is 2% attack power per rank').toBeCloseTo(1.1, 10)
  expect(modifiers.expertiseSkillPoints, 'Weapon Expertise is 5 expertise SKILL per rank').toBeCloseTo(10, 10)

  // All three Rogue specs benefit, because effects are keyed by talent id and the whole class tree is
  // ingested. That is the economics of stage 2: a class buys its specs.
  for (const spec of ['Assassination', 'Combat', 'Subtlety'] as const) {
    const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Rogue', spec }
    const gear = normalizeGearForCharacter(defaultGear, 'Rogue', spec)
    const stats = calculateStats(character, gear)
    const bare = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, {})
    const talented = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, points)

    expect(talented.scoreExact, `${spec} must benefit`).toBeGreaterThan(bare.scoreExact)

    // Expertise reaches the attack table as skill points: 10 points at 0.25% each is 2.5%, which more
    // than covers the 1.8% dodge a level 73 target has. Asserting the dodge row went to zero proves
    // it landed on the table rather than being counted as damage somewhere.
    const dodgeOf = (r: typeof bare) => r.breakdown.find((entry) => entry.label === 'Dodge chance')!.value
    expect(dodgeOf(bare)).toBeGreaterThan(0)
    expect(dodgeOf(talented), 'talent expertise must reach the attack table').toBe(0)
  }
})

test('every role says what talents do for it, and the tank message is not the DPS one', () => {
  /*
   * A Mage spending 45 points watched the estimate go 462.5 -> 462.5 with nothing to explain it.
   * All nine classes are ingested now, and the caster and healer paths receive them as of 2026-08-19
   * — so the remaining silence is the **tank** path, plus the per-spell caster talents no closed-form
   * model can express. Each gets its own sentence, and the point of this test is that they stay
   * different: the tank message must never be the DPS one, because listing only the skipped talents
   * would imply the rest are counted.
   *
   * The tank case is the one worth pinning hardest, because the first version of this got it wrong in
   * the confident direction: it gave Protection the DPS message, which names only the *skipped*
   * talents and so implies the rest are counted. The tank path receives none of the DPS ones. A
   * caveat that is wrong is worse than no caveat, which is the lesson this file has now recorded
   * seven times: the seventh was the tank note itself, which said Toughness and Vitality were not
   * counted long after they were.
   */
  const spendFirstTree = (className: string) => {
    const data = getTalentData(className)!
    const points: Record<number, number> = {}
    let spent = 0
    for (const talent of data.trees[0].talents) {
      if (spent >= TALENT_POINTS_AT_70) break
      points[talent.id] = talent.maxRank
      spent += talent.maxRank
    }
    return points
  }

  const noteFor = (className: TbcClass, spec: TbcSpec, role: CharacterRole, points: Record<number, number>) => {
    const character: CharacterProfile = { faction: 'Alliance', race: legalRaceFor(className), className, spec }
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const stats = calculateStats(character, gear)
    return calculateSimulation(character, gear, stats, role, [], undefined, points).unmodelledTalentNote
  }

  /*
   * A Mage used to get the "no ingested effects for this class" message. That branch is now
   * unreachable — all nine classes are ingested — so the Mage falls through to the per-build note,
   * which names the talents it *took* that still reach nothing. That is a strictly better message and
   * a strictly harder one to keep true, which is why it is asserted by content rather than by shape.
   */
  const mage = noteFor('Mage', 'Fire', 'Caster DPS', spendFirstTree('Mage'))
  expect(mage, 'a Mage spending points must still be told what does not reach the estimate').toBeTruthy()
  expect(mage, 'the dead "no effects for this class" branch must not fire').not.toMatch(/only ingested for/i)
  expect(mage).toMatch(/spent but not modelled/i)

  // The tank gets its own message: what Effective Health reads, then the refusals this build took.
  /*
   * The "must not be the DPS message" half is the point of the test: the generic note names only the
   * refusals, which implies everything unlisted is counted, and most of a tank's unlisted talents are
   * ones Effective Health has no use for. So the tank note says what it reads and "no other talent".
   *
   * It used to say Toughness and Vitality were not counted, and stop there. Both were false by then:
   * they reach Effective Health through `calculateStats`, and returning early hid Last Stand and
   * Improved Shield Block, which the ingest refuses. The build below takes all four plus Cruelty, which
   * is modelled for DPS and read by nothing here, so it is the talent "no other" has to cover.
   */
  const protWarrior = Object.fromEntries(
    (
      [
        ['Anticipation', 5],
        ['Shield Specialization', 5],
        ['Toughness', 5],
        ['Vitality', 5],
        ['Last Stand', 1],
        ['Improved Shield Block', 1],
        ['Cruelty', 5],
      ] as const
    ).map(([name, rank]) => [talentId('Warrior', name), rank]),
  )
  const tank = noteFor('Warrior', 'Protection', 'Tank', protWarrior)
  const [tankReads] = tank!.split('. ')
  for (const read of ['Anticipation', 'Deflection', 'Shield Specialization', 'Toughness', 'Vitality']) {
    expect(tankReads, `the tank message must say Effective Health reads ${read}`).toContain(read)
  }
  expect(tankReads, 'and that it reads no other talent').toMatch(/and no other talent$/)
  expect(tank, 'and name the refused talents this build took').toContain('Last Stand and Improved Shield Block are spent here but not modelled')
  expect(tank, 'a talent neither read nor refused is covered by "no other", not named').not.toContain('Cruelty')
  expect(tank, 'and it must NOT be the DPS message').not.toMatch(/spent but not modelled/i)
  expect(tank, 'and must not repeat the old false claim').not.toMatch(/not counted/i)

  // The claim behind the note: Toughness and Vitality move Effective Health once the stats carry them.
  const effectiveHealth = (points: Record<number, number>) => {
    const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Protection' }
    const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Protection')
    return calculateSimulation(character, gear, statsFor('Warrior', 'Protection', points), 'Tank', [], undefined, points).scoreExact
  }
  for (const name of ['Toughness', 'Vitality']) {
    expect(effectiveHealth({ [talentId('Warrior', name)]: 5 }), `${name} must raise Effective Health`).toBeGreaterThan(effectiveHealth({}))
  }

  /*
   * Paladin's Shield Specialization raises block value, which the table does not model, so it must
   * not be in what Effective Health reads. It is refused, so a Paladin who takes it is told among the
   * refusals, with Holy Shield and Ardent Defender.
   */
  const protPaladin = Object.fromEntries(
    (
      [
        ['Anticipation', 5],
        ['Toughness', 5],
        ['Shield Specialization', 3],
        ['Holy Shield', 1],
        ['Ardent Defender', 5],
      ] as const
    ).map(([name, rank]) => [talentId('Paladin', name), rank]),
  )
  const paladinTank = noteFor('Paladin', 'Protection', 'Tank', protPaladin)
  const [paladinReads, paladinRefused] = paladinTank!.split(', and no other talent. ')
  // Sacred Duty and Combat Expertise multiply Stamina since 2026-10-29, so the derived list names them.
  expect(paladinReads).toBe('Effective Health reads Deflection, Anticipation, Sacred Duty, Combat Expertise and Toughness')
  expect(paladinRefused, 'Shield Specialization is named as refused instead').toMatch(/^Shield Specialization, Holy Shield and Ardent Defender are spent here but not modelled/)

  // Points spent on nothing refused still get the read list, because "no other talent" is the news.
  expect(noteFor('Warrior', 'Protection', 'Tank', { [talentId('Warrior', 'Cruelty')]: 5 })).toBe(
    'Effective Health reads Deflection, Anticipation, Shield Specialization, Vitality and Toughness, and no other talent.',
  )

  // Silence when there is nothing to say, which is what keeps the others readable.
  expect(noteFor('Mage', 'Fire', 'Caster DPS', {}), 'no points, no note').toBeUndefined()
  expect(noteFor('Warrior', 'Protection', 'Tank', {}), 'no points, no note').toBeUndefined()
})

test('Hunter and Shaman talents land, and a shared talent name does not cross classes', () => {
  /*
   * Two classes now share a talent NAME with Warrior while doing something completely different:
   * Shaman's Weapon Mastery is physical damage where Warrior's reduces the target's dodge, and its
   * Dual Wield Specialization is hit where Warrior's raises off-hand damage.
   *
   * Keying effects by class-checked talent id rather than by name is what stops one silently becoming
   * the other. A stronger test of that than Rogue's Precision was — there the effect at least
   * matched, so a mix-up would have been invisible.
   */
  const idOf = (className: string, name: string) =>
    getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

  const warriorWeaponMastery = idOf('Warrior', 'Weapon Mastery')
  const shamanWeaponMastery = idOf('Shaman', 'Weapon Mastery')
  expect(warriorWeaponMastery).not.toBe(shamanWeaponMastery)

  // Warrior's reduces dodge and leaves damage alone; Shaman's does the exact opposite.
  const warriorSide = deriveTalentModifiers({ [warriorWeaponMastery]: 2 })
  expect(warriorSide.targetDodgeReduction).toBeCloseTo(0.02, 10)
  expect(warriorSide.physicalDamageMultiplier, "Warrior's must not grant damage").toBe(1)

  const shamanSide = deriveTalentModifiers({ [shamanWeaponMastery]: 5 })
  expect(shamanSide.physicalDamageMultiplier).toBeCloseTo(1.1, 10)
  expect(shamanSide.targetDodgeReduction, "Shaman's must not reduce dodge").toBe(0)

  // Same again for Dual Wield Specialization, which differs just as sharply.
  const warriorDw = deriveTalentModifiers({ [idOf('Warrior', 'Dual Wield Specialization')]: 5 })
  const shamanDw = deriveTalentModifiers({ [idOf('Shaman', 'Dual Wield Specialization')]: 3 })
  expect(warriorDw.offHandDamageMultiplier).toBeCloseTo(1.25, 10)
  expect(warriorDw.meleeHitChance).toBe(0)
  expect(shamanDw.meleeHitChance).toBeCloseTo(0.06, 10)
  expect(shamanDw.offHandDamageMultiplier).toBe(1)

  /*
   * And the Rogue's, the third of that name: off-hand damage like the Warrior's, at twice the rate
   * (10% a rank). Its delta on a best case is exactly half the off hand, and nothing else moves,
   * which is what showed Subtlety's crossing its reference (2026-10-29) was its build and not this.
   */
  const rogueDwId = idOf('Rogue', 'Dual Wield Specialization')
  const rogueDw = deriveTalentModifiers({ [rogueDwId]: 5 })
  expect(rogueDw.offHandDamageMultiplier).toBeCloseTo(1.5, 10)
  expect(rogueDw.meleeHitChance).toBe(0)
  const combatPoints = talentBuilds.builds.find((build) => build.spec === 'Combat')!.points as Record<string, number>
  expect(combatPoints[String(rogueDwId)], 'the Combat preset takes it').toBe(5)
  const rogue: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Rogue', spec: 'Combat' }
  const rogueGear = normalizeGearForCharacter(defaultGear, 'Rogue', 'Combat')
  const simulateRogue = (points: Record<number, number>) =>
    calculateSimulation(rogue, rogueGear, calculateStats(rogue, rogueGear, [], [], undefined, deriveTalentModifiers(points)), 'Physical DPS', [], undefined, points)
  const offHandOf = (result: ReturnType<typeof simulateRogue>) => result.damageSources!.find((source) => source.name === 'Melee off hand')!.dps
  const off = simulateRogue({ ...combatPoints, [rogueDwId]: 0 })
  const on = simulateRogue({ ...combatPoints })
  expect(offHandOf(on)).toBeCloseTo(offHandOf(off) * 1.5, 6)
  expect(on.scoreExact - off.scoreExact, 'and the off hand is all it moves').toBeCloseTo(offHandOf(off) * 0.5, 6)

  /*
   * Hunter is the only class whose specs all run the ranged branch, so its effects land on ranged
   * fields. Serpent's Swiftness is the largest single talent in the model at +4% ranged attack speed
   * per rank.
   */
  const hunterPoints = {
    [idOf('Hunter', 'Lethal Shots')]: 5,
    [idOf('Hunter', "Serpent's Swiftness")]: 5,
    [idOf('Hunter', 'Ranged Weapon Specialization')]: 5,
  }
  const hunter = deriveTalentModifiers(hunterPoints)
  expect(hunter.rangedCritChance).toBeCloseTo(0.05, 10)
  expect(hunter.rangedAttackSpeedMultiplier).toBeCloseTo(1.2, 10)
  expect(hunter.rangedDamageMultiplier).toBeCloseTo(1.05, 10)
  // Ranged crit must NOT leak into the melee figure, or a melee spec would inherit a hunter talent.
  expect(hunter.meleeCritChance).toBe(0)

  const shamanPoints = { [shamanWeaponMastery]: 5, [idOf('Shaman', 'Thundering Strikes')]: 5 }
  const cases: readonly (readonly [TbcClass, TbcSpec, TbcRace, Record<number, number>])[] = [
    ['Hunter', 'Beast Mastery', 'Dwarf', hunterPoints],
    ['Hunter', 'Marksmanship', 'Dwarf', hunterPoints],
    ['Shaman', 'Enhancement', 'Draenei', shamanPoints],
  ]
  for (const [className, spec, race, points] of cases) {
    const character: CharacterProfile = { faction: 'Alliance', race, className, spec }
    const gear = normalizeGearForCharacter(defaultGear, className, spec)
    const stats = calculateStats(character, gear)
    const bare = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, {})
    const talented = calculateSimulation(character, gear, stats, 'Physical DPS', [], undefined, points)
    expect(talented.scoreExact, `${className} ${spec} must benefit from talents`).toBeGreaterThan(bare.scoreExact)
  }
})

test('every Physical DPS spec has talent effects, and three classes share a talent name', () => {
  /*
   * The milestone this pass was aiming at: talent scaling reaches every spec that *can* receive it.
   * All 11 Physical DPS specs are covered — Warrior Arms and Fury, all three Rogue, all three Hunter,
   * Shaman Enhancement, Druid Feral, Paladin Retribution.
   *
   * The other 16 specs are uncovered, and that is a *different* gap: those paths take no talent
   * argument at all, so ingesting their effects would produce data reaching nothing — the failure
   * this session kept finding. The estimate tells those players so directly.
   *
   * That figure is asserted rather than written down because it was wrong in prose for a while: this
   * comment, docs/dev-log/HANDOFF.md and featureFlags.ts all said "7 caster and 2 healer", which is 9 specs
   * against the real 16. Counting from `getRoleForSpec` is the only method that cannot drift.
   */
  const physical: string[] = []
  const uncoveredPhysical: string[] = []
  const byRole = new Map<string, number>()

  for (const entry of tbcClasses) {
    for (const spec of entry.specs) {
      const role = getRoleForSpec(entry.className, spec)
      byRole.set(role, (byRole.get(role) ?? 0) + 1)
      if (role !== 'Physical DPS') continue
      physical.push(`${entry.className} ${spec}`)
      if (!classHasTalentEffects(entry.className)) uncoveredPhysical.push(`${entry.className} ${spec}`)
    }
  }

  expect(physical).toHaveLength(11)
  expect(uncoveredPhysical, 'every Physical DPS spec must have ingested talent effects').toEqual([])

  // The split featureFlags.ts quotes: 11 covered, and 16 that cannot be until their paths take talents.
  expect(Object.fromEntries([...byRole].sort()), 'the role split featureFlags.ts quotes').toEqual({
    'Caster DPS': 9,
    Healer: 5,
    'Physical DPS': 11,
    Tank: 2,
  })

  /*
   * Three classes now have a talent called Precision — Warrior, Rogue and Paladin. Same effect in all
   * three, but different ids and different rank caps, so a name-keyed lookup would silently give a
   * Paladin the Rogue's five ranks. Effects are keyed by id, and each extractor is cross-checked
   * against its own class's tree.
   */
  const precisionIds = (['Warrior', 'Rogue', 'Paladin'] as const).map((className) => {
    const talent = getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((t) => t.name === 'Precision')!
    return { className, id: talent.id, maxRank: talent.maxRank }
  })
  expect(new Set(precisionIds.map((entry) => entry.id)).size, 'three distinct talents').toBe(3)
  expect(precisionIds.find((e) => e.className === 'Rogue')!.maxRank).toBe(5)
  expect(precisionIds.find((e) => e.className === 'Paladin')!.maxRank).toBe(3)

  // Each resolves to hit at its own cap, rather than one shadowing the others.
  for (const { id, maxRank } of precisionIds) {
    expect(deriveTalentModifiers({ [id]: maxRank }).meleeHitChance).toBeCloseTo(0.01 * maxRank, 10)
  }

  // Druid's Predatory Strikes is flat attack power, folded to level 70 from upstream's level scaling.
  const predatory = getTalentData('Druid')!.trees.flatMap((t) => t.talents).find((t) => t.name === 'Predatory Strikes')!
  expect(deriveTalentModifiers({ [predatory.id]: 3 }).flatAttackPower).toBeCloseTo(105, 10)
})

test('every buff names a provider that actually exists, class and spec alike', () => {
  /*
   * The invariant the raid-composition planner rests on. `providedByClass` and `providedBySpec`
   * replaced a display string precisely so a roster can be matched against them exactly — and the
   * failure mode of getting one wrong is silent: the buff is simply never credited, the planner
   * under-reports coverage, and a raid leader goes recruiting for a slot they already filled.
   *
   * A spec that is not one of *that class's* specs is the sharp case. "Restoration" is a real spec
   * name and a real Shaman spec, but a Warlock entry naming it would match nothing for ever.
   */
  const entries = [...sampleBuffs, ...sampleTargetDebuffs]

  /*
   * A floor rather than an exact count. `toHaveLength(39)` broke the moment Expose Weakness was added
   * — a correct addition failing a test that was only ever pinning the size of the dataset, which is
   * this repo's own rule about counts in prose wearing a test. What the check below actually needs is
   * that the list is not empty; the properties are what matter.
   */
  expect(entries.length, 'every buff and debuff, and there are plenty').toBeGreaterThanOrEqual(39)

  for (const entry of entries) {
    const definition = tbcClasses.find((candidate) => candidate.className === entry.providedByClass)
    expect(definition, `${entry.name} names class "${entry.providedByClass}", which does not exist`).toBeDefined()
    if (entry.providedBySpec) {
      expect(
        definition!.specs as readonly string[],
        `${entry.name} names ${entry.providedBySpec}, which is not a ${entry.providedByClass} spec`,
      ).toContain(entry.providedBySpec)
    }
  }

  // Seven are spec-specific and the rest are class-wide; a drift either way changes who covers what.
  /*
   * Non-vacuous rather than exact. This read `toHaveLength(7)` and broke when four more entries were
   * correctly restricted to a spec — Trueshot Aura to Marksmanship, Power Infusion to Discipline,
   * Improved Seal of the Crusader to Retribution, and Expose Weakness added for Survival. Pinning the
   * *number* of spec-restricted buffs pins nothing about them; the loop below is the real check.
   */
  const restricted = entries.filter((entry) => entry.providedBySpec !== undefined)
  expect(restricted.length, 'a good few buffs come from one spec, not a whole class').toBeGreaterThanOrEqual(11)
})


test('buff scope is sourced for every entry, and party scope dominates', () => {
  /*
   * The fact the whole composition tool rests on. In TBC most buffs reach only the caster's group of
   * five — every totem, every aura, both Warrior shouts — and treating them as raid-wide tells a raid
   * leader Battle Shout is covered when five of twenty-five players have it.
   *
   * Each scope is read from that spell's own Wowhead tooltip by `tools/ingest/ingest-buff-scope.mjs`,
   * never inferred from the buff's name or class. The counts are asserted because a silent drift here
   * would change every answer the planner gives while still looking plausible.
   */
  const entries = [...sampleBuffs, ...sampleTargetDebuffs]
  for (const entry of entries) {
    expect(getBuffScope(entry.id), `${entry.name} has no sourced scope`).toBeDefined()
  }

  const counts = entries.reduce<Record<string, number>>((acc, entry) => {
    const scope = getBuffScope(entry.id)!
    return { ...acc, [scope]: (acc[scope] ?? 0) + 1 }
  }, {})
  // Target went 6 to 7 when Expose Weakness was added, and 7 to 8 when Improved Faerie Fire was split
  // off the base debuff. Kept exact rather than loosened: this pins the *sourced split*, which is the
  // claim the test is making, and party scope dominating is the point.
  // Party went 24 to 23 when Tranquil Air Totem came out on 2026-10-09. This is the *tooltip* scope;
  // how far a buff reaches in a raid is `isPartyScoped`, pinned in the test after next.
  // Party 23 to 24 and Target 8 to 19 on 2026-11-01: Vampiric Touch, and the caster-side, mana and
  // physical debuffs (Misery, Shadow Weaving, Improved Scorch and eight listed ones).
  expect(counts).toEqual({ Party: 24, Raid: 5, Single: 4, Target: 19 })

  /*
   * The five Raid-scoped buffs are exactly the Greater Blessings, which is what "Greater" buys — the
   * single-target Blessings are a different spell. Named rather than counted, because "5" would still
   * pass if the wrong five were scoped.
   */
  const raidWide = sampleBuffs
    .filter((buff) => getBuffScope(buff.id) === 'Raid')
    .map((buff) => buff.name)
    .sort()
  expect(raidWide).toEqual([
    'Greater Blessing of Kings',
    'Greater Blessing of Might',
    'Greater Blessing of Salvation',
    'Greater Blessing of Sanctuary',
    'Greater Blessing of Wisdom',
  ])

  // Every totem is party-scoped. This is the group the seating chart exists to serve.
  for (const buff of sampleBuffs.filter((entry) => entry.name.includes('Totem'))) {
    expect(getBuffScope(buff.id), `${buff.name} must be party-scoped`).toBe('Party')
  }
})

test('a party buff reaches its own group and no other', () => {
  /*
   * The behaviour that separates this from a checklist, and the bug the first version shipped: a
   * Shaman in group 1 buffs group 1. Asserting the *absence* in groups 2-5 matters more than the
   * presence in group 1, because treating buffs as raid-wide passes the presence check too. The
   * Shaman is Enhancement because totems come from the spec that runs them (2026-10-09).
   */
  let roster = emptyRoster(25)
  roster = addToGroup(roster, 0, { className: 'Shaman', spec: 'Enhancement' })

  const report = computeCoverage(roster)
  const totemIn = (index: number) =>
    report.groups[index].partyBuffs.some((buff) => buff.name === 'Strength of Earth Totem')

  expect(totemIn(0), "the Shaman's own group receives the totem").toBe(true)
  for (const index of [1, 2, 3, 4]) {
    expect(totemIn(index), `group ${index + 1} must not receive a totem from group 1`).toBe(false)
  }

  /*
   * The raid-wide tally still counts it as present, because the raid *does* have it. Both readings
   * are true and answer different questions — "do we have one" versus "who gets it" — which is why
   * the panel shows both.
   */
  expect(report.partyScoped.covered.some((entry) => entry.entry.name === 'Strength of Earth Totem')).toBe(true)
})

test('a buff cast on a chosen group reaches every group, and Heroism the whole raid', () => {
  /*
   * Gift of the Wild, Prayer of Fortitude, Arcane Brilliance and Prayer of Spirit are party-scoped by
   * their tooltips, but each says "the target's party": the caster picks the group, so one caster
   * covers every group with a cast each. Until 2026-10-09 the planner treated them as reaching only
   * the caster's group, and told a raid it lacked Fortitude in four groups with a Priest in one.
   *
   * Heroism and Bloodlust are raid-wide on the Anniversary realms (Blizzard's patch 2.5.5 notes),
   * although the original tooltip says party.
   */
  for (const id of ['mark-of-the-wild', 'prayer-of-fortitude', 'arcane-intellect', 'prayer-of-spirit']) {
    expect(getBuffScope(id), `${id}: the tooltip says party`).toBe('Party')
    expect(castOnAnyGroup(id), `${id}: "the target's party"`).toBe(true)
    expect(isPartyScoped(id), `${id} reaches any group`).toBe(false)
  }
  expect(isPartyScoped('bloodlust'), 'Heroism reaches the whole raid').toBe(false)
  expect(anniversaryRaidWide.bloodlust).toMatch(/2\.5\.5/)
  for (const id of ['battle-shout', 'strength-of-earth-totem', 'devotion-aura', 'leader-of-the-pack']) {
    expect(isPartyScoped(id), `${id} still reaches only the caster's group`).toBe(true)
  }

  let roster = addToGroup(emptyRoster(25), 0, { className: 'Druid', spec: 'Balance' })
  roster = addToGroup(roster, 0, { className: 'Shaman', spec: 'Restoration' })
  const report = computeCoverage(roster)
  const raidWide = report.raidWide.covered.map((entry) => entry.entry.name)
  expect(raidWide, 'one Druid covers the raid').toContain('Gift of the Wild')
  expect(raidWide, 'one Shaman gives the raid Heroism').toContain('Bloodlust')
  for (const group of report.groups) expect(group.partyBuffs.map((buff) => buff.name)).not.toContain('Gift of the Wild')

  // And a Restoration Shaman brings Mana Spring, not Strength of Earth: totems come from the spec.
  expect(report.groups[0].partyBuffs.map((buff) => buff.name)).toContain('Mana Spring Totem')
  expect(report.partyScoped.covered.map((entry) => entry.entry.name)).not.toContain('Strength of Earth Totem')
})

test('raid coverage is exact, and an empty roster covers nothing', () => {
  const empty = computeCoverage(emptyRoster(25))
  expect(empty.raidWide.covered, 'nobody in the raid, nothing covered').toEqual([])
  expect(empty.partyScoped.covered).toEqual([])
  expect(empty.debuffs.missing).toHaveLength(sampleTargetDebuffs.length)
  expect(empty.remaining).toBe(25)
  for (const group of empty.groups) expect(group.partyBuffs).toEqual([])

  /*
   * One of every spec reaches every buff **that a roster of that shape can maintain**.
   *
   * This used to assert nothing was missing at all, and that assertion was encoding the
   * over-crediting: three Paladins cannot hold five Greater Blessings, so two are legitimately out of
   * reach. What still must hold is that nothing is missing for want of a *provider* — a typo in
   * `providedBySpec` would name somebody no player can be, and that is what this catches.
   */
  let full = emptyRoster(25)
  let seat = 0
  for (const definition of tbcClasses) {
    for (const spec of definition.specs) {
      const group = Math.floor(seat / 5)
      if (group < full.groups.length) full = addToGroup(full, group, { className: definition.className, spec })
      seat++
    }
  }
  const total = computeCoverage(full)

  /*
   * **A roster holding every spec in the game is missing nothing**, and that assertion got stronger
   * when the exclusivity capping came out on 2026-09-12.
   *
   * It used to allow a tail of "missing because the Paladins are holding other Blessings", which
   * meant the check could only ever say *why* something was absent, not that nothing was. Now the
   * whole point is reachable: if any buff or debuff has no provider among all 27 specs, either the
   * roster construction above is wrong or a buff names a class that cannot cast it.
   */
  expect(
    total.raidWide.missing.map((entry) => `${entry.entry.name} — ${entry.needs}`),
    'every raid-wide buff has a provider somewhere in a roster of every spec',
  ).toEqual([])
  expect(
    total.partyScoped.missing.map((entry) => entry.entry.name),
    'and so does every party buff',
  ).toEqual([])
  expect(total.debuffs.missing, 'and every debuff').toEqual([])

  // All five Greater Blessings, from three Paladins — the Wowhead count, not the in-game one.
  const blessings = total.raidWide.covered.filter((entry) => entry.entry.name.startsWith('Greater Blessing'))
  expect(blessings.length, 'a Paladin lights up every Blessing under this model').toBeGreaterThanOrEqual(5)
})

test('a missing buff names who would bring it, at the right specificity', () => {
  /*
   * The difference that decides a recruitment message. Any Shaman brings Heroism; only an Enhancement
   * one brings Strength of Earth (totems come from the spec that runs them, since 2026-10-09).
   */
  let roster = emptyRoster(25)
  let seat = 0
  for (const definition of tbcClasses) {
    if (definition.className === 'Shaman') continue
    for (const spec of definition.specs) {
      const group = Math.floor(seat / 5)
      if (group < roster.groups.length) roster = addToGroup(roster, group, { className: definition.className, spec })
      seat++
    }
  }

  const report = computeCoverage(roster)
  const needFor = (name: string) => report.partyScoped.missing.find((entry) => entry.entry.name === name)?.needs

  expect(needFor('Strength of Earth Totem'), 'a totem names the spec that runs it').toBe('an Enhancement Shaman')
  expect(report.raidWide.missing.find((entry) => entry.entry.name === 'Bloodlust')?.needs, 'class-wide reads "any"').toBe('any Shaman')
  expect(needFor('Totem of Wrath'), 'spec-specific names the spec').toBe('an Elemental Shaman')
  expect(needFor('Mana Tide Totem')).toBe('a Restoration Shaman')
})

test('resizing a roster keeps the groups that fit', () => {
  /*
   * A raid leader mis-clicking 10-player must not lose the whole evening's planning. Going down drops
   * groups 3-5 and there is no honest way around that; going back up adds empty groups rather than
   * resurrecting anything.
   */
  let roster = emptyRoster(25)
  roster = addToGroup(roster, 0, { className: 'Shaman', spec: 'Restoration' })
  roster = addToGroup(roster, 4, { className: 'Mage', spec: 'Fire' })
  expect(filledSlots(roster)).toHaveLength(2)

  const shrunk = resizeRoster(roster, 10)
  expect(shrunk.groups).toHaveLength(2)
  expect(filledSlots(shrunk), 'the group-5 Mage goes with its group').toHaveLength(1)
  expect(filledSlots(shrunk)[0].className).toBe('Shaman')

  const regrown = resizeRoster(shrunk, 25)
  expect(regrown.groups).toHaveLength(5)
  expect(filledSlots(regrown)).toHaveLength(1)
})

test('the raid composition planner seats a raid, and buffs land per group', async ({ page }) => {
  // Straight into the section: it needs no character, which is why it is not a planner panel.
  await openApp(page, 'raidcomp')

  await expect(page.getByTestId('raidcomp-panel')).toBeVisible()
  await expect(page.getByTestId('raidcomp-filled')).toContainText('0 of 25')
  await expect(page.getByTestId('raidcomp-group-1')).toBeVisible()
  await expect(page.getByTestId('raidcomp-group-5')).toBeVisible()

  /*
   * A Shaman in group 1 gives group 1 its totems and gives group 2 nothing. Asserted through the UI
   * as well as the domain because this is the claim the whole screen makes. Enhancement, because
   * totems come from the spec that runs them.
   */
  await page.getByTestId('raidcomp-add-shaman-enhancement').click()
  await expect(page.getByTestId('raidcomp-filled')).toContainText('1 of 25')

  /*
   * Granted buffs render as icons, the way Wowhead shows them, so this asserts the *accessible* name
   * rather than visible text — which is the stronger check anyway: an icon with no alt text would
   * pass a text query never and a screen reader never, and this catches both.
   */
  const group1 = page.getByTestId('raidcomp-group-1')
  const group2 = page.getByTestId('raidcomp-group-2')
  await expect(group1.getByAltText('Strength of Earth Totem')).toBeVisible()
  await expect(group2.getByAltText('Strength of Earth Totem')).toHaveCount(0)
  await expect(group2.getByText('Empty group')).toBeVisible()

  // Removing the seat takes the buffs with it.
  await page.getByRole('button', { name: /Remove Enhancement Shaman/ }).click()
  await expect(page.getByTestId('raidcomp-filled')).toContainText('0 of 25')
  await expect(group1.getByAltText('Strength of Earth Totem')).toHaveCount(0)
})

test('every spec and every buff has a real vendored icon', () => {
  /*
   * Icons are names in `domain/` and files in `public/icons/`, and the two drift silently: a missing
   * file renders as a broken image, which looks like a styling bug rather than a data one. Both halves
   * are asserted together so neither can rot alone.
   *
   * A spec has no icon of its own in TBC — the convention is the tree's deepest talent, which is why
   * these are derived from talent data rather than fetched.
   */
  const iconDir = resolve(process.cwd(), 'public/icons')
  const onDisk = new Set(readdirSync(iconDir).map((file) => file.replace(/\.jpg$/, '')))

  for (const definition of tbcClasses) {
    for (const spec of definition.specs) {
      const icon = getSpecIcon(definition.className, spec)
      expect(icon, `${spec} ${definition.className} has no icon`).toBeDefined()
      expect(onDisk.has(icon!), `${icon}.jpg is named but not vendored`).toBe(true)
      // The talent it came from is recorded, so the choice stays auditable rather than magic.
      expect(getSpecIconSource(definition.className, spec)).toBeTruthy()
    }
  }

  for (const entry of [...sampleBuffs, ...sampleTargetDebuffs]) {
    const icon = getBuffIcon(entry.id)
    expect(icon, `${entry.name} has no icon`).toBeDefined()
    expect(onDisk.has(icon!), `${icon}.jpg is named but not vendored`).toBe(true)
  }
})

test("Greater Blessing of Might really does use the Kings icon file", () => {
  /*
   * Kept as a test because it looks exactly like a bug and is not one. Blizzard reused a misleadingly
   * named asset: Wowhead's payload for spell 27141, with `name_enus` confirming the spell, gives the
   * icon as `spell_holy_greaterblessingofkings`. An earlier pass here assumed the parser had grabbed a
   * neighbouring entry and nearly "corrected" accurate data.
   *
   * Kings itself uses a different file — `spell_magic_…` rather than `spell_holy_…` — which is the
   * detail that makes the two distinguishable at all.
   */
  expect(getBuffIcon('blessing-of-might')).toBe('spell_holy_greaterblessingofkings')
  expect(getBuffIcon('blessing-of-kings')).toBe('spell_magic_greaterblessingofkings')
  expect(getBuffIcon('blessing-of-might')).not.toBe(getBuffIcon('blessing-of-kings'))
})

test('dragging a seat onto an occupied one swaps rather than overwrites', () => {
  /*
   * Swap is what a raid leader means by dragging one player onto another — they are trading places.
   * Overwriting would silently delete somebody, which is the one outcome that loses work, and
   * refusing would make reorganising a full raid impossible without emptying a seat first.
   */
  let roster = emptyRoster(25)
  roster = addToGroup(roster, 0, { className: 'Shaman', spec: 'Restoration' })
  roster = addToGroup(roster, 1, { className: 'Mage', spec: 'Fire' })

  const from = { groupIndex: 0, seatIndex: 0 }
  const to = { groupIndex: 1, seatIndex: 0 }
  const swapped = moveSeat(roster, from, to)

  expect(seatAt(swapped, to)?.className, 'the dragged player arrives').toBe('Shaman')
  expect(seatAt(swapped, from)?.className, 'and the displaced one takes the empty seat').toBe('Mage')
  expect(filledSlots(swapped), 'nobody is lost in a swap').toHaveLength(2)

  // Moving onto an empty seat just moves; nothing comes back the other way.
  const moved = moveSeat(roster, from, { groupIndex: 4, seatIndex: 3 })
  expect(seatAt(moved, from)).toBeUndefined()
  expect(seatAt(moved, { groupIndex: 4, seatIndex: 3 })?.className).toBe('Shaman')
  expect(filledSlots(moved)).toHaveLength(2)
})

test('a party buff follows the player when they change group', () => {
  /*
   * The point of drag-and-drop in a TBC planner: moving the Shaman moves the totems. Asserted through
   * coverage rather than through the roster, because that is the thing a raid leader is watching.
   */
  let roster = emptyRoster(25)
  roster = addToGroup(roster, 0, { className: 'Shaman', spec: 'Restoration' })

  const before = computeCoverage(roster)
  expect(before.groups[0].partyBuffs.length).toBeGreaterThan(0)
  expect(before.groups[3].partyBuffs).toEqual([])

  const after = computeCoverage(moveSeat(roster, { groupIndex: 0, seatIndex: 0 }, { groupIndex: 3, seatIndex: 0 }))
  expect(after.groups[0].partyBuffs, 'the old group loses them').toEqual([])
  expect(after.groups[3].partyBuffs.length, 'and the new group gains them').toBeGreaterThan(0)
})

test('a player can be moved by tapping, which is the only way a phone can move one', async ({ page }) => {
  /*
   * **Drag is a pointer feature and nothing else.** HTML5 drag-and-drop is built on mouse events,
   * touch browsers do not synthesise them, and `dragstart` therefore never fires from a finger — so
   * for as long as moving a player was drag-only, the group someone sat in was fixed on a phone. The
   * raid leader pasting a chart into Discord is the person most likely to be on one.
   *
   * Two steps rather than an emulated drag: press Move, then press the seat. Driven here at phone
   * width because that is the case it exists for, though nothing about it is width-specific.
   */
  await page.setViewportSize(PHONE)
  await openApp(page, 'raidcomp')

  await page.getByTestId('raidcomp-add-shaman-enhancement').click()
  await page.getByTestId('raidcomp-add-warrior-fury').click()

  const group1 = page.getByTestId('raidcomp-group-1')
  const group2 = page.getByTestId('raidcomp-group-2')
  const group2Buffs = group2.locator('.raidcomp-group-buffs-label')
  await expect(group1).toContainText('Enhancement Shaman')
  await expect(group2Buffs).toHaveText(/^Receives 0 of \d+/)

  // The panel says how to do this. If the control is ever renamed, this is what notices.
  await expect(page.getByTestId('raidcomp-panel')).toContainText(
    'To move a player, press Move on their seat and then the seat you want them in',
  )

  // Nothing is armed until Move is pressed, so the chart is never covered in destinations it does
  // not need.
  await expect(page.getByTestId('raidcomp-moving')).toHaveCount(0)
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(0)

  await page.getByTestId('raidcomp-move-1-1').click()
  await expect(page.getByTestId('raidcomp-moving')).toContainText('Moving Enhancement Shaman')

  /*
   * Every seat but the one being held becomes a destination — 24 of them in a 25-player raid — and
   * each says what pressing it will do. "Seat 3" on its own is not something anyone can act on
   * without the chart in front of them, and an occupied seat is a swap rather than a move.
   */
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(24)
  await expect(
    page.getByRole('button', { name: 'Swap Enhancement Shaman with Fury Warrior in group 1, seat 2' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Move Enhancement Shaman to group 2, seat 1' }).click()

  await expect(group1).not.toContainText('Enhancement Shaman')
  await expect(group2).toContainText('Enhancement Shaman')
  // The totems go with them, which is the entire reason a raid leader moves anybody in TBC.
  await expect(group2Buffs).not.toHaveText('Party buffs · 0')

  // And the chart goes back to being a chart.
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(0)
  await expect(page.getByTestId('raidcomp-moving')).toHaveCount(0)

  /*
   * Landing on an occupied seat trades the two, the same rule a drop has always followed: refusing
   * would make reorganising a full raid impossible, and overwriting would delete somebody.
   */
  await page.getByTestId('raidcomp-move-2-1').click()
  await page.getByRole('button', { name: 'Swap Enhancement Shaman with Fury Warrior in group 1, seat 2' }).click()

  await expect(group1).toContainText('Enhancement Shaman')
  await expect(group2).toContainText('Fury Warrior')
  await expect(page.getByTestId('raidcomp-filled')).toContainText('2 of 25 seats')
})

test('the move control works from the keyboard, which the drag never did', async ({ page }) => {
  /*
   * The same gap as the phone and for the same reason: `dragstart` comes from a pointer, so a
   * keyboard user could seat a raid and then never reorganise it. That is WCAG 2.1.1 in its plainest
   * form, and it was true of this panel from the day it was built.
   *
   * Real key presses rather than clicks, because keyboard operation is the whole of the claim.
   */
  await openApp(page, 'raidcomp')
  await page.getByTestId('raidcomp-add-shaman-enhancement').click()

  await page.getByTestId('raidcomp-move-1-1').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('raidcomp-moving')).toContainText('Moving Enhancement Shaman')

  const destination = page.getByRole('button', { name: 'Move Enhancement Shaman to group 4, seat 1' })
  await destination.focus()
  await page.keyboard.press('Enter')

  await expect(page.getByTestId('raidcomp-group-4')).toContainText('Enhancement Shaman')
  await expect(page.getByTestId('raidcomp-group-1')).not.toContainText('Enhancement Shaman')
})

test('an armed move can be called off two ways, and neither of them moves anybody', async ({ page }) => {
  await openApp(page, 'raidcomp')
  await page.getByTestId('raidcomp-add-shaman-enhancement').click()

  // Escape, bound to the window because arming a move puts focus on a button that then stops
  // existing the moment the move ends.
  await page.getByTestId('raidcomp-move-1-1').click()
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(24)
  await page.keyboard.press('Escape')
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(0)

  /*
   * Or the same button again. It reads "Cancel" while it is holding somebody rather than staying
   * "Move" with a different `aria-label`: a button whose visible label contradicts its accessible
   * name cannot be operated by voice, which is WCAG 2.5.3.
   */
  await page.getByTestId('raidcomp-move-1-1').click()
  await expect(page.getByTestId('raidcomp-move-1-1')).toHaveText('Cancel')
  await expect(page.getByRole('button', { name: 'Cancel moving Enhancement Shaman' })).toBeVisible()

  await page.getByTestId('raidcomp-move-1-1').click()
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(0)
  await expect(page.getByTestId('raidcomp-move-1-1')).toHaveText('Move')

  await expect(page.getByTestId('raidcomp-group-1')).toContainText('Enhancement Shaman')
  await expect(page.getByTestId('raidcomp-filled')).toContainText('1 of 25 seats')
})

test('removing the player being moved puts the move down with them', async ({ page }) => {
  /*
   * The armed seat keeps its × — it is still an ordinary seat — and `moving` holds a seat *address*
   * rather than a copy of the player. So the address can outlive the player it named, and the next
   * person to land in that seat gets picked up silently: destinations across the whole chart, holding
   * somebody the raid leader never pressed Move on. Reachable in three presses, which is why it is
   * pinned rather than reasoned about.
   */
  await openApp(page, 'raidcomp')
  await page.getByTestId('raidcomp-add-shaman-enhancement').click()

  await page.getByTestId('raidcomp-move-1-1').click()
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(24)

  await page.getByRole('button', { name: 'Remove Enhancement Shaman' }).click()
  await expect(page.getByTestId('raidcomp-moving')).toHaveCount(0)
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(0)

  // The seat is free again, so the next spec added lands in it. Still nothing armed.
  await page.getByTestId('raidcomp-add-warrior-fury').click()
  await expect(page.getByTestId('raidcomp-group-1')).toContainText('Fury Warrior')
  await expect(page.getByTestId('raidcomp-moving')).toHaveCount(0)
  await expect(page.locator('.raidcomp-seat-place')).toHaveCount(0)
})

test('naming a seat is optional, clearable, and never changes coverage', () => {
  /*
   * A Shaman brings Strength of Earth whether or not you typed "Dave". Keeping names out of the
   * coverage model is what stops the planner quietly becoming a database of other people's details,
   * and it means an unnamed roster is fully functional.
   */
  let roster = emptyRoster(25)
  roster = addToGroup(roster, 0, { className: 'Shaman', spec: 'Restoration' })
  const ref = { groupIndex: 0, seatIndex: 0 }

  const baseline = computeCoverage(roster).groups[0].partyBuffs.length

  const named = renameSeat(roster, ref, '  Dave  ')
  expect(seatAt(named, ref)?.playerName, 'trimmed on the way in').toBe('Dave')
  expect(computeCoverage(named).groups[0].partyBuffs).toHaveLength(baseline)

  // An empty string clears the field rather than storing "".
  const cleared = renameSeat(named, ref, '   ')
  expect(seatAt(cleared, ref)?.playerName).toBeUndefined()
  expect('playerName' in seatAt(cleared, ref)!).toBe(false)
})

test('a seat can be named through the UI, and the name survives a reload', async ({ page }) => {
  await openApp(page, 'raidcomp')

  await page.getByTestId('raidcomp-add-shaman-restoration').click()
  await expect(page.getByTestId('raidcomp-filled')).toContainText('1 of 25')

  /*
   * The naming field is controlled rather than uncontrolled, and this test is why. The first version
   * used `defaultValue`, which lost whatever was typed whenever the roster re-rendered underneath it
   * — real, and invisible until driven.
   */
  await page.getByRole('button', { name: /Name the Restoration Shaman/ }).click()
  const input = page.getByTestId('raidcomp-name-input-1-1')
  await input.fill('Dave')
  await input.press('Enter')

  // On the seat. The line under the table says it too ("Named the Restoration Shaman … Dave").
  const group1 = page.getByTestId('raidcomp-group-1')
  await expect(group1.getByText('Dave')).toBeVisible()

  /*
   * Persisted, not merely rendered — asserted on the stored payload first so a failure says which
   * half broke. A roster that renders but does not save, and one that saves but does not reload,
   * fail the same visible assertion for opposite reasons.
   */
  const stored = await page.evaluate(() => localStorage.getItem('project-defeat:roster:v1'))
  expect(stored, 'the roster must reach storage').toContain('Dave')

  await page.reload()
  await page.getByTestId('section-raidcomp').click()
  await expect(group1.getByText('Dave')).toBeVisible()
})

test('a roster saved with the old per-seat buff assignments still loads', async ({ page }) => {
  /*
   * Two generations of a field that no longer exists: `blessingId` on a seat, then `assignments`
   * keyed by exclusive group. Both went on 2026-09-12 with the capping they served — see
   * `buffCoverage.sectionFor` — and this test changed with them.
   *
   * It used to assert the stored value reappeared in a picker. There are no pickers, so what matters
   * now is the thing that would actually hurt a user: **a roster saved by an older build must still
   * open.** A validator that rejects an unknown field would throw away a raid leader's seating over a
   * key nobody reads any more.
   */
  await openApp(page, 'raidcomp')

  await page.evaluate(() => {
    localStorage.setItem(
      'project-defeat:roster:v1',
      JSON.stringify({
        size: 25,
        groups: [
          [
            { className: 'Paladin', spec: 'Holy', playerName: 'Dave', blessingId: 'blessing-of-salvation' },
            { className: 'Shaman', spec: 'Enhancement', assignments: { 'shaman-air-totem': 'wrath-of-air-totem' } },
            { className: 'Warrior', spec: 'Fury', assignments: { 'paladin-blessings': 'battle-shout' } },
          ],
        ],
      }),
    )
  })

  await page.reload()
  await page.getByTestId('section-raidcomp').click()

  // Every seat survives, names included.
  await expect(page.getByText('Dave')).toBeVisible()
  await expect(page.getByTestId('raidcomp-filled')).toContainText('3')
  await expect(page.getByTestId('raidcomp-group-1')).toContainText('Enhancement Shaman')
  await expect(page.getByTestId('raidcomp-group-1')).toContainText('Fury Warrior')

  // And the dead field does not come back as a control.
  await expect(page.locator('[data-testid^="raidcomp-assign-"]')).toHaveCount(0)
})


test('raid builds split Feral and add Dreamstate without touching the spec union', () => {
  /*
   * A raid roster asks a different question from a gear planner: *what are you bringing tonight*. The
   * answer distinguishes a bear from a cat where `TbcSpec` does not, and `TbcSpec` must not learn to —
   * BiS rankings, talent trees and tier lists all key off it, so adding "Feral Tank" there would mean
   * inventing a BiS list for something Blizzard never shipped as a spec.
   */
  expect(raidBuilds).toHaveLength(29)

  const druid = raidBuildsByClass.find((entry) => entry.className === 'Druid')!
  expect(druid.builds.map((build) => build.label)).toEqual([
    'Balance',
    'Feral (Bear)',
    'Feral (Cat)',
    'Restoration',
    'Dreamstate',
  ])

  /*
   * Feral *replaces* its spec — a druid is a bear or a cat, and an undifferentiated third option
   * would be a seat that means nothing. Dreamstate *adds* to Restoration, because a raid can field
   * both and they are different players. An earlier version had Dreamstate replacing Restoration,
   * which silently removed Restoration Druid from the picker.
   */
  expect(druid.builds.filter((build) => build.spec === 'Feral').map((b) => b.role)).toEqual([
    'Tank',
    'Physical DPS',
  ])
  expect(druid.builds.filter((build) => build.spec === 'Restoration')).toHaveLength(2)

  // Every build resolves to a real spec of its own class, or buff matching silently finds nothing.
  for (const build of raidBuilds) {
    const definition = tbcClasses.find((entry) => entry.className === build.className)!
    expect(definition.specs as readonly string[], `${build.id} names a spec its class lacks`).toContain(build.spec)
    expect(build.icon, `${build.id} has no icon`).toBeTruthy()
  }
})

test('a Feral bear and a Feral cat bring the same buffs but different roles', () => {
  /*
   * The whole point of the split, and the line it must not cross. They are the same talent tree
   * wearing different forms, so Leader of the Pack comes either way — matching buffs on the *build*
   * rather than the spec would have quietly halved it. Role is the one axis that does differ, and
   * getting it from the spec is what made a seated bear read as "0 Tank".
   */
  const bear = getRaidBuild('druid-feral-tank')!
  const cat = getRaidBuild('druid-feral-cat')!
  expect(bear.spec).toBe(cat.spec)
  expect(bear.role).toBe('Tank')
  expect(cat.role).toBe('Physical DPS')

  const withBear = computeCoverage(addToGroup(emptyRoster(25), 0, { className: 'Druid', spec: 'Feral', buildId: bear.id }))
  const withCat = computeCoverage(addToGroup(emptyRoster(25), 0, { className: 'Druid', spec: 'Feral', buildId: cat.id }))

  const buffNames = (report: ReturnType<typeof computeCoverage>) =>
    report.groups[0].partyBuffs.map((buff) => buff.name).sort()
  expect(buffNames(withBear), 'same tree, same buffs').toEqual(buffNames(withCat))
  expect(buffNames(withBear)).toContain('Leader of the Pack')

  expect(withBear.roleCounts.Tank).toBe(1)
  expect(withBear.roleCounts['Physical DPS']).toBe(0)
  expect(withCat.roleCounts.Tank).toBe(0)
  expect(withCat.roleCounts['Physical DPS']).toBe(1)
})

test('Dreamstate heals and does not bring Moonkin Aura', () => {
  /*
   * The load-bearing fact about this build, and the one most likely to be got wrong.
   *
   * Dreamstate is a **Balance** talent at row 6 — "Regenerate mana equal to 10% of your Intellect
   * every 5 sec, even while casting" — so the build spends ~25 points in Balance and the rest in
   * Restoration. That makes it tempting to model as a Balance druid, which would credit the raid with
   * Moonkin Aura. It must not: the aura only radiates in Moonkin Form, and a druid in Moonkin Form
   * cannot cast healing spells at all in TBC, so a Dreamstate healer is never in the form that grants
   * it.
   */
  const dreamstate = getRaidBuild('druid-dreamstate')!
  expect(dreamstate.role).toBe('Healer')
  expect(dreamstate.spec, 'modelled as Restoration, because that is what it casts as').toBe('Restoration')

  const report = computeCoverage(
    addToGroup(emptyRoster(25), 0, { className: 'Druid', spec: dreamstate.spec, buildId: dreamstate.id }),
  )
  const names = report.groups[0].partyBuffs.map((buff) => buff.name)
  // Gift of the Wild is cast on any group (its tooltip says "the target's party"), so it is raid-wide
  // here rather than in the group row, since 2026-10-09.
  expect(report.raidWide.covered.map((row) => row.entry.name), 'the class-wide druid buffs still come').toContain('Gift of the Wild')
  expect(names, 'but not the one that needs Moonkin Form').not.toContain('Moonkin Aura')
  expect(names, 'nor the one that needs cat or bear form').not.toContain('Leader of the Pack')
})

test('every spec icon is a real vendored file, and the two Feral builds differ', () => {
  /*
   * Spec icons used to be derived from each tree's deepest talent, which was deterministic and
   * unrecognisable — `inv_sword_11` for Protection Warrior. They are curated now, and curation only
   * stays honest if the files actually exist.
   */
  const onDisk = new Set(readdirSync(resolve(process.cwd(), 'public/icons')).map((file) => file.replace(/\.jpg$/, '')))

  for (const build of raidBuilds) {
    expect(onDisk.has(build.icon), `${build.id}: ${build.icon}.jpg is named but not vendored`).toBe(true)
  }

  expect(getRaidBuild('druid-feral-tank')!.icon).toBe('ability_racial_bearform')
  expect(getRaidBuild('druid-feral-cat')!.icon).toBe('ability_druid_ferociousbite')
  expect(getRaidBuild('druid-dreamstate')!.icon).toBe('ability_druid_dreamstate')
})

test('a level 70 TBC character has 61 talent points', () => {
  /*
   * This read **41** until 2026-08-19, which made every build in the app unbuildable — 41 is the
   * points needed to reach the bottom of one tree, not the total available. The old comment gave the
   * right derivation and the wrong answer: "one per level from 10 to 70" is 61 levels.
   *
   * Anchored rather than recalled: Wowhead's level-60 Classic talent guides publish builds as 17/34/0
   * and 20/31/0, every one summing to 51, and 60 - 9 = 51. The same formula gives 61 at level 70.
   */
  expect(TALENT_POINTS_AT_70).toBe(61)

  /*
   * And it has to be spendable. A tree's deepest row needs `(row - 1) * 5` points in that tree, so a
   * 41-point budget could not fund the classic deep-plus-secondary builds the guides publish.
   */
  const warrior = getTalentData('Warrior')!
  const deepestRow = Math.max(...warrior.trees.flatMap((tree) => tree.talents.map((talent) => talent.row)))
  expect((deepestRow - 1) * POINTS_PER_ROW).toBeLessThan(TALENT_POINTS_AT_70)
})

test('a single-panel view fills the width, and the talent trees sit side by side', async ({ page }) => {
  /*
   * Both halves of a regression that shipped and had to be caught by eye.
   *
   * `.content` is a two-track grid, which was right when a tab stacked several panels. Every view is
   * now one panel behind a sub-tab, so the panel took one track and left the other empty — the
   * talents page rendered its three trees in a 557px box, wrapping the third underneath, with half
   * the screen blank beside it.
   *
   * Asserted on the *rendered geometry* rather than on CSS, because the bug was entirely a layout
   * outcome: every rule involved was individually valid.
   */
  await page.setViewportSize({ width: 1600, height: 900 })
  await openApp(page)
  // The planner sub-tabs are buttons, not ARIA tabs — see the nav assertion further up this file.
  await page.getByRole('button', { name: 'Talents', exact: true }).click()

  const trees = page.locator('.talent-tree')
  await expect(trees).toHaveCount(3)

  const boxes = await trees.evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect()
      return { top: Math.round(rect.top), width: Math.round(rect.width) }
    }),
  )

  // Side by side means one row: identical tops, and none of them squeezed.
  expect(new Set(boxes.map((box) => box.top)).size, 'all three trees share a row').toBe(1)
  for (const box of boxes) expect(box.width, 'a tree squeezed into a column is the symptom').toBeGreaterThan(300)

  // The panel itself must be using the width it was given, not half of it.
  const panelWidth = await page.locator('.content > .panel').evaluate((node) => Math.round(node.getBoundingClientRect().width))
  const contentWidth = await page.locator('.content').evaluate((node) => Math.round(node.getBoundingClientRect().width))
  expect(panelWidth, 'the lone panel spans both tracks').toBeGreaterThan(contentWidth * 0.85)
})

test('a section with no rail uses the whole shell', async ({ page }) => {
  /*
   * The other half of the same regression, and a pure cascade bug: a new `.app-shell` rule was added
   * *after* `.app-shell-no-rail` with equal specificity, so it silently won and reinstated the 288px
   * rail track on every section that has no rail. Their content rendered as a narrow strip with the
   * rest of the page empty.
   */
  await page.setViewportSize({ width: 1600, height: 900 })
  await openApp(page, 'raidcomp')

  const shell = page.locator('.app-shell')
  await expect(shell).toHaveClass(/app-shell-no-rail/)

  const [shellWidth, panelWidth] = await Promise.all([
    shell.evaluate((node) => Math.round(node.getBoundingClientRect().width)),
    page.locator('.raidcomp').evaluate((node) => Math.round(node.getBoundingClientRect().width)),
  ])
  expect(panelWidth, 'the panel uses the shell rather than a rail-sized track').toBeGreaterThan(shellWidth * 0.85)

  // And the five groups sit in one row, which is the whole point of the width.
  const tops = await page
    .locator('.raidcomp-group')
    .evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)))
  expect(tops).toHaveLength(5)
  expect(new Set(tops).size, 'all five groups share a row at 1600px').toBe(1)
})

test('the layout reflows to phone width without overflowing', async ({ page }) => {
  /*
   * The app had a hard ~806px floor: fixed 940px containers, a two-column content grid, and a
   * five-tab bar that would not wrap. Horizontal scroll is the symptom worth pinning, because it is
   * what makes a page unusable on a phone rather than merely cramped.
   */
  await page.setViewportSize({ width: 375, height: 812 })
  await openApp(page, 'raidcomp')

  const overflow = async () =>
    page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
    }))

  const empty = await overflow()
  expect(empty.scroll, 'no horizontal scroll at 375px').toBeLessThanOrEqual(empty.client)

  /*
   * **With a seat filled**, which is what this test missed for as long as it existed. An empty
   * roster has no seat cards, and the card is the thing that overflowed: absolutely positioned at
   * `left: 100%`, it extended the document scroll area to 534px even while invisible, because
   * `visibility: hidden` suppresses painting and not scrollable overflow.
   */
  await page.getByTestId('raidcomp-add-druid-dreamstate').click()
  await expect(page.locator('.raidcomp-seat-card')).toHaveCount(1)

  const filled = await overflow()
  expect(filled.scroll, 'a hidden hover card must not widen the page').toBeLessThanOrEqual(filled.client)

  // And it still must not, once the card is actually shown — on a phone it sits under the seat.
  await page.locator('.raidcomp-seat-body').first().hover()
  await expect(page.locator('.raidcomp-seat-card').first()).toBeVisible()

  const hovered = await overflow()
  expect(hovered.scroll, 'nor when it is open').toBeLessThanOrEqual(hovered.client)

  /*
   * **And with a group's buff row**, which is the second thing this missed for the same reason.
   *
   * Each icon in that row carries its own hover card, absolutely positioned and 170px wide, and those
   * were still `visibility: hidden` — the exact defect fixed above for the seat card and left in
   * place on its neighbour. One Druid does not produce enough of a row to reach the edge; a group of
   * four does, and pushed the page to 410px against 375 with nothing visible out there.
   */
  for (const spec of ['shaman-enhancement', 'warrior-fury', 'mage-fire', 'paladin-retribution']) {
    await page.getByTestId(`raidcomp-add-${spec}`).click()
  }
  await expect(page.locator('.raidcomp-buff-icons > li').first()).toBeVisible()

  const buffRow = await overflow()
  expect(buffRow.scroll, "nor with a group's buff row and its hidden cards").toBeLessThanOrEqual(buffRow.client)
})

test('a seat shows everything that player brings, including what the group row cannot', () => {
  /*
   * The group row under each party deliberately lists **party-scoped buffs only**, which is correct —
   * a debuff on the boss is not something group 1 "receives". The cost is that a Druid's Faerie Fire
   * is invisible exactly where you are seating that Druid, which reads as a missing buff rather than
   * as a category boundary. This is the per-seat answer to that.
   *
   * Split by reach rather than merged into one list, so answering the question does not flatten the
   * party-versus-raid distinction the whole planner is built on.
   */
  const dreamstate = seatContributions({ className: 'Druid', spec: 'Restoration', buildId: 'druid-dreamstate' })

  // Gift of the Wild reaches any group, so it sits with the raid-wide buffs since 2026-10-09.
  expect(dreamstate.raidWide.map((buff) => buff.name)).toEqual(expect.arrayContaining(['Gift of the Wild', 'Thorns', 'Innervate']))
  expect(dreamstate.party.map((buff) => buff.name)).not.toContain('Gift of the Wild')
  expect(
    dreamstate.debuffs.map((debuff) => debuff.name),
    'Faerie Fire is the one that went looking for a home',
  ).toContain('Faerie Fire')

  // Every druid brings Faerie Fire — it is class-wide, so the build must not narrow it.
  for (const buildId of ['druid-balance', 'druid-feral-tank', 'druid-feral-cat', 'druid-restoration', 'druid-dreamstate']) {
    const build = getRaidBuild(buildId)!
    const contributions = seatContributions({ className: build.className, spec: build.spec, buildId })
    expect(contributions.debuffs.map((d) => d.name), `${buildId} should bring Faerie Fire`).toContain('Faerie Fire')
  }

  /*
   * And the split stays honest: Leader of the Pack is party-scoped and Feral-only, so it appears in
   * exactly one bucket for exactly the builds that have it.
   */
  const bear = seatContributions({ className: 'Druid', spec: 'Feral', buildId: 'druid-feral-tank' })
  expect(bear.party.map((buff) => buff.name)).toContain('Leader of the Pack')
  expect(bear.raidWide.map((buff) => buff.name)).not.toContain('Leader of the Pack')
  expect(dreamstate.party.map((buff) => buff.name)).not.toContain('Leader of the Pack')
})

test('the seat contribution card is present and hidden until hover', async ({ page }) => {
  await openApp(page, 'raidcomp')
  await page.getByTestId('raidcomp-add-druid-dreamstate').click()

  /*
   * Hidden by CSS rather than unmounted, so it needs no JS state — which is why the assertion is on
   * visibility rather than on presence.
   *
   * It used to say "costs no layout" as well, and that half was wrong: `visibility: hidden` still
   * contributes to scrollable overflow, so the hidden card scrolled the page sideways at phone
   * width. It is `display: none` now, and the reflow test pins the consequence.
   */
  const card = page.locator('.raidcomp-seat-card').first()
  await expect(card).toHaveCount(1)
  await expect(card).toBeHidden()

  await page.locator('.raidcomp-seat-body').first().hover()
  await expect(card).toBeVisible()
  await expect(card).toContainText('Faerie Fire')
  await expect(card).toContainText('Gift of the Wild')
})

test('the exclusivity rule still holds, even though raid coverage no longer applies it', () => {
  /*
   * **This is the sourced game rule, kept under test after the screen that used it stopped calling
   * it.** One Paladin holds one Greater Blessing and one aura; one Shaman drops one totem per
   * element; one Warrior runs one shout. Spell tooltips and the reasoning are quoted in
   * `buffExclusivity.ts`, and none of that stopped being true on 2026-09-12 — what changed is that
   * the raid-composition screen moved to Wowhead's model, which counts what a roster *could* cast.
   *
   * Two tests used to assert the cap through `computeCoverage`. They were deleted rather than
   * adjusted, because coverage is now the wrong place to ask: it would be asserting the absence of a
   * behaviour instead of the presence of a rule. This asks `applyExclusivity` directly, so the
   * knowledge is still defended and is ready the day anything wants to apply it again.
   */
  for (const group of exclusiveGroups) {
    const everyBuff = [...group.buffIds]

    // One provider: one buff out of the group, whichever the priority order names first.
    const one = applyExclusivity(everyBuff, () => 1)
    const keptByOne = everyBuff.filter((id) => one.has(id))
    expect(keptByOne, `one provider covers one of ${group.label}`).toHaveLength(1)

    // Two providers: two buffs, so a second Paladin is what puts a second Blessing up.
    const two = applyExclusivity(everyBuff, () => 2)
    const keptByTwo = everyBuff.filter((id) => two.has(id))
    expect(keptByTwo.length, `two providers cover two of ${group.label}`).toBe(Math.min(2, everyBuff.length))

    // Enough providers: the cap stops binding rather than capping at some invented ceiling.
    const many = applyExclusivity(everyBuff, () => everyBuff.length)
    expect(everyBuff.filter((id) => many.has(id)), `${group.label} uncaps at its own size`).toEqual(everyBuff)

    // And none: a group with nobody to cast it contributes nothing.
    const none = applyExclusivity(everyBuff, () => 0)
    expect(everyBuff.filter((id) => none.has(id)), `no provider covers none of ${group.label}`).toEqual([])
  }

  // The Warrior shouts specifically, because that group is a raid convention rather than a tooltip
  // rule and is the one most likely to be "corrected" by someone reading only the spell data.
  const shouts = exclusiveGroups.find((group) => group.id === 'warrior-shouts')!
  expect(shouts.buffIds.sort()).toEqual(['battle-shout', 'commanding-shout'])
  expect(shouts.basis).toBe('raid convention')
})


test('every exclusive group names real buffs and states its basis', () => {
  /*
   * A group naming a buff id that does not exist would silently constrain nothing — the failure mode
   * is invisible, which is why it is asserted. `basis` is checked too: a game rule quotes a tooltip,
   * a raid convention is a defensible default, and collapsing the two would let an opinion pass as a
   * mechanic.
   */
  const knownIds = new Set([...sampleBuffs, ...sampleTargetDebuffs].map((entry) => entry.id))

  for (const group of exclusiveGroups) {
    expect(group.buffIds.length, `${group.id} needs at least two competing buffs`).toBeGreaterThan(1)
    expect(group.evidence.length, `${group.id} must say where the constraint comes from`).toBeGreaterThan(40)
    expect(['game rule', 'raid convention']).toContain(group.basis)
    for (const id of group.buffIds) {
      expect(knownIds.has(id), `${group.id} names "${id}", which is not a buff`).toBe(true)
    }
  }

  // The two Paladin groups are game rules; the shouts are explicitly not.
  expect(exclusiveGroups.find((group) => group.id === 'paladin-blessings')!.basis).toBe('game rule')
  expect(exclusiveGroups.find((group) => group.id === 'paladin-auras')!.basis).toBe('game rule')
  expect(exclusiveGroups.find((group) => group.id === 'warrior-shouts')!.basis).toBe('raid convention')
})

test('raid details are optional, persist, and reach the exported chart', () => {
  /*
   * The export used to write the same filename every time — `25-player-raid.png` for every roster
   * ever made — so each new one landed as `…(1).png` and opening the plain name gave you the *first*
   * chart you had ever exported. It looked exactly like a stale export.
   */
  let roster = emptyRoster(25)
  expect(roster.meta, 'an untouched roster carries no metadata at all').toBeUndefined()

  roster = setRosterMeta(roster, 'title', '  SSC Progression  ')
  expect(roster.meta?.title, 'trimmed on the way in').toBe('SSC Progression')

  roster = setRosterMeta(roster, 'date', 'Tue 12 Aug')
  roster = setRosterMeta(roster, 'startTime', '7:30pm ST')
  roster = setRosterMeta(roster, 'description', 'Invites 7:15')

  // Clearing every field drops the block rather than leaving empty strings behind.
  let cleared = roster
  for (const field of ['title', 'date', 'startTime', 'description'] as const) {
    cleared = setRosterMeta(cleared, field, '')
  }
  expect(cleared.meta).toBeUndefined()

  // Resizing must not discard it — rebuilding `{ size, groups }` dropped it once already.
  const resized = resizeRoster(roster, 10)
  expect(resized.meta?.title).toBe('SSC Progression')
  expect(resized.groups).toHaveLength(2)
})

import { getBaseStats } from '../src/domain/character/baseStats'
import { getAttributeConversions } from '../src/domain/character/attributeConversions'
import { racesByFaction } from '../src/domain/character/races'

/**
 * Equips the default set, then re-runs with one attribute nudged, and reports what moved.
 *
 * `bonusStats` is folded in before the conversions run, which is the whole reason it exists — so a
 * delta measured this way is exactly the conversion rate, per point.
 */
function conversionDelta(
  className: TbcClass,
  spec: TbcSpec,
  race: TbcRace,
  bonus: Record<string, number>,
): Record<string, number> {
  const faction: Faction = racesByFaction.Alliance.includes(race) ? 'Alliance' : 'Horde'
  const character: CharacterProfile = { faction, race, className, spec }
  const gear = normalizeGearForCharacter(defaultGear, className, spec)

  const base = calculateStats(character, gear, [], [])
  const probed = calculateStats(character, gear, [], [], bonus)

  const delta: Record<string, number> = {}
  for (const key of Object.keys(base)) delta[key] = probed[key as keyof typeof probed] - base[key as keyof typeof base]
  return delta
}

test('attributes convert at the class-specific rates wowsims publishes, and never into spell power', async () => {
  /*
   * This replaces six uncited lines that were the app's only attribute conversions and were the
   * always-visible rail's largest error. Each assertion below pins one of them to
   * `tools/ingest/ingest-base-stats.mjs`, because the lesson this repo keeps relearning is that
   * fixing an instance buys nothing — only the assertion does.
   */

  // Strength is 2 attack power to a Warrior and 1 to a Rogue. The old code used 2 for everyone,
  // overstating every Rogue and Hunter.
  expect(conversionDelta('Warrior', 'Fury', 'Human', { strength: 100 }).attackPower).toBeCloseTo(200, 6)
  expect(conversionDelta('Rogue', 'Combat', 'Orc', { strength: 100 }).attackPower).toBeCloseTo(100, 6)

  // Agility is melee attack power for a Rogue and *nothing at all* for a Warrior. The old flat
  // `agility * 0.35` was a rate no class has, and it handed a Fury Warrior attack power it never had.
  expect(conversionDelta('Rogue', 'Combat', 'Orc', { agility: 100 }).attackPower).toBeCloseTo(100, 6)
  expect(conversionDelta('Warrior', 'Fury', 'Human', { agility: 100 }).attackPower).toBeCloseTo(0, 6)

  // A Hunter's Agility goes to *ranged* attack power, and to melee not at all — and at 1 a point,
  // where the old code used 1.8 for every class alike.
  const hunter = conversionDelta('Hunter', 'Beast Mastery', 'Orc', { agility: 100 })
  expect(hunter.rangedAttackPower).toBeCloseTo(100, 6)
  expect(hunter.attackPower).toBeCloseTo(0, 6)

  // 33 Agility is one percent of melee crit for a Warrior. The old `agility * 0.1` made it 0.15%,
  // understating a geared Warrior by around five and a half percent crit.
  expect(conversionDelta('Warrior', 'Fury', 'Human', { agility: 33 }).critRating).toBeCloseTo(RATING_PER_PERCENT.meleeCrit, 1)

  // Agility grants 2 Armor to *every* class. Nothing in this app modelled it at all before, which
  // cost a geared Rogue over 500 armor on a row the rail never hides.
  for (const classOption of tbcClasses) {
    const race = racesByClass[classOption.className][0]
    const delta = conversionDelta(classOption.className, classOption.specs[0], race, { agility: 100 })
    expect(delta.armor, `${classOption.className} gets 2 armor per point of Agility`).toBeCloseTo(200, 6)
  }

  /*
   * The headline: **Intellect and Spirit grant no spell power and no healing power in TBC.** Every
   * conversion of either into spell power is talent-gated upstream — Lunar Guidance, Mind Mastery,
   * Spiritual Guidance — so there is no baseline one. The old code added `intellect * 0.8` and
   * `spirit * 0.15`, which was inventing 46% of a Fire Mage's spell power and 52% of a Holy Priest's
   * on the one surface that is always on screen.
   */
  const caster = conversionDelta('Mage', 'Fire', 'Gnome', { intellect: 1000, spirit: 1000 })
  expect(caster.spellPower, 'Intellect and Spirit are not spell power in TBC').toBeCloseTo(0, 6)
  expect(caster.healingPower, 'Intellect and Spirit are not healing power in TBC').toBeCloseTo(0, 6)

  /*
   * ...and the falsification, without which the two lines above would pass just as happily if the
   * probe never reached the conversions at all. Intellect *does* buy spell crit, so a run that moves
   * nothing is a broken probe rather than a proof.
   */
  expect(caster.spellCritRating, 'Intellect still buys spell crit, so the probe is reaching the conversions').toBeGreaterThan(0)
})

test('base stats are race-specific, and no class is born with spell power', async () => {
  /*
   * The app carried one hand-written block per class. They were invented — its Druid had 52 Strength
   * against a real Night Elf Druid's 73 — and, worse, several granted spell power and healing power
   * that TBC gives no one. `getBaseStats` reads all 52 race+class blocks from the pinned commit.
   */

  // Base stats depend on race, not just class. One block per class cannot express this.
  const nightElf = getBaseStats('Priest', 'Night Elf')
  const dwarf = getBaseStats('Priest', 'Dwarf')
  expect(nightElf).not.toEqual(dwarf)
  expect(nightElf.agility, 'a Night Elf is the more agile Priest').toBeGreaterThan(dwarf.agility)

  // Nobody starts with spell power, healing power or armor. The old blocks granted all three —
  // a Mage 132 spell power, a Priest 124 healing power, a Warrior 1400 armor — none of which exists.
  const problems: string[] = []
  for (const classOption of tbcClasses) {
    for (const race of racesByClass[classOption.className]) {
      const base = getBaseStats(classOption.className, race)
      for (const stat of ['spellPower', 'healingPower', 'armor'] as const) {
        if (base[stat] !== 0) problems.push(`${race} ${classOption.className} has base ${stat} ${base[stat]}`)
      }
    }
  }
  expect(problems, 'no class is born with spell power, healing power or armor in TBC').toEqual([])

  // Every combination the character creator can reach must have a block, or that character silently
  // reads low on the always-visible rail rather than failing.
  for (const classOption of tbcClasses) {
    for (const race of racesByClass[classOption.className]) {
      expect(getBaseStats(classOption.className, race).stamina, `${race} ${classOption.className}`).toBeGreaterThan(0)
    }
  }
})

test('a conversion this app cannot source is absent rather than guessed', async () => {
  /*
   * wowsims implements what it needs to simulate, so its silences are not statements about TBC: a
   * Priest has no Strength-to-attack-power entry because a Priest's melee swing does not affect
   * healing output. Those gaps are left absent deliberately. This pins the two properties that make
   * that safe — every gap falls in a row `statRelevance.ts` already hides, and no conversion anywhere
   * produces spell power.
   */
  const spellPowerConversions: string[] = []
  for (const classOption of tbcClasses) {
    for (const spec of classOption.specs) {
      for (const conversion of getAttributeConversions(classOption.className, spec)) {
        if (conversion.to === 'spellPower' || conversion.to === 'healingPower') {
          spellPowerConversions.push(`${classOption.className}/${spec}: ${conversion.upstream}`)
        }
      }
    }
  }
  expect(spellPowerConversions, 'spell power comes from gear and talents in TBC, never from an attribute').toEqual([])

  // Feral is the one spec with conversions its own class does not otherwise get, because cat form
  // is what makes Agility and Feral Attack Power into attack power at all.
  const feral = getAttributeConversions('Druid', 'Feral').map((conversion) => `${conversion.from}->${conversion.to}`)
  const balance = getAttributeConversions('Druid', 'Balance').map((conversion) => `${conversion.from}->${conversion.to}`)
  expect(feral).toContain('feralAttackPower->attackPower')
  expect(feral).toContain('agility->attackPower')
  expect(balance).not.toContain('feralAttackPower->attackPower')
  expect(balance).not.toContain('agility->attackPower')
})

test('a racial this app applies itself is not also baked into the base stats', async () => {
  /*
   * wowsims applies Human's +10% Spirit and Gnome's +5% Intellect as stat dependencies in
   * `sim/core/racials.go`, so its base tables are meant to be racial-free — and this app applies
   * both itself, in `applyRacialTraits`. Where upstream forgets to divide one out, taking the row at
   * face value multiplies it twice: a Human Priest's Spirit would read 21% high on the always-visible
   * rail.
   *
   * Upstream forgets for Human Spirit in five of its six classes. The ingest divides those rows back
   * out and reports every decision; this is what stops the correction being quietly dropped.
   *
   * **Gnome's Intellect is deliberately not corrected and must not start being.** Its rows measure
   * 1.02x (Mage), 1.08x (Warlock), 1.18x (Rogue) and 1.21x (Warrior) against their peers — a scatter
   * that is a real racial base bonus on small integers, not one multiplier applied inconsistently.
   * The Mage row, the one upstream says it already divided by 1.05, is the lowest of the four.
   */
  const median = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b)
    const middle = Math.floor(sorted.length / 2)
    return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
  }

  const problems: string[] = []
  let compared = 0
  for (const classOption of tbcClasses) {
    const races = racesByClass[classOption.className]
    if (!races.includes('Human')) continue

    const human = getBaseStats(classOption.className, 'Human').spirit
    const peers = races.filter((race) => race !== 'Human').map((race) => getBaseStats(classOption.className, race).spirit)
    const ratio = human / median(peers)
    compared += 1

    // A real racial base difference between two races is a small integer. Ten percent of one stat,
    // on the one stat this app multiplies for Humans anyway, is the racial counted twice.
    if (ratio > 1.05) {
      problems.push(`${classOption.className}: Human base Spirit ${human} is ${((ratio - 1) * 100).toFixed(1)}% above its peers`)
    }
  }

  expect(compared, 'six classes a Human can be').toBe(6)
  expect(problems, 'The Human Spirit is applied by applyRacialTraits, so it must not also sit in the base').toEqual([])
})

import { deriveTalentModifiers as deriveStatTalents, noTalentModifiers as noStatTalents } from '../src/domain/talents/talentModifiers'
import rawTalentEffects from '../src/domain/talents/talentEffects.json' with { type: 'json' }

/** Talent id by class and name, the same lookup the other talent tests use. */
const talentId = (className: string, name: string) =>
  getTalentData(className)!.trees.flatMap((tree) => tree.talents).find((talent) => talent.name === name)!.id

function statsFor(className: TbcClass, spec: TbcSpec, points: Record<number, number> = {}) {
  const character: CharacterProfile = { faction: 'Alliance', race: legalRaceFor(className), className, spec }
  const gear = normalizeGearForCharacter(defaultGear, className, spec)
  return calculateStats(character, gear, [], [], undefined, deriveStatTalents(points))
}

test('an empty talent tree leaves the stat totals byte-for-byte unchanged', async () => {
  /*
   * The invariant that made widening talents into `calculateStats` safe to do at all. Talents used
   * to reach the hidden simulator alone; they now reach the always-visible rail, the gear rankings
   * and the upgrade finder. `talentPoints` defaults to `{}` everywhere, so if the modifiers were not
   * exactly the identity at zero points, every stat expectation in this file would move at once.
   */
  for (const classOption of tbcClasses) {
    for (const spec of classOption.specs) {
      const character: CharacterProfile = {
        faction: 'Alliance',
        race: legalRaceFor(classOption.className),
        className: classOption.className,
        spec,
      }
      const gear = normalizeGearForCharacter(defaultGear, classOption.className, spec)

      const untalented = calculateStats(character, gear, [], [])
      const emptyTree = calculateStats(character, gear, [], [], undefined, deriveStatTalents({}))
      const explicitIdentity = calculateStats(character, gear, [], [], undefined, noStatTalents)

      expect(emptyTree, `${classOption.className} ${spec} with an empty tree`).toEqual(untalented)
      expect(explicitIdentity, `${classOption.className} ${spec} with the identity modifiers`).toEqual(untalented)
    }
  }
})

test('Toughness raises armour from items only, never armour from Agility', async () => {
  /*
   * Upstream reads `Equip.Stats()[stats.Armor]`, so the multiplier applies to gear and nothing else.
   * Folding it into the total instead would overpay every tank, and would do so invisibly — the
   * number would simply be a bit high.
   */
  const toughness = { [talentId('Warrior', 'Toughness')]: 5 }
  const plain = statsFor('Warrior', 'Protection')
  const talented = statsFor('Warrior', 'Protection', toughness)

  const gain = talented.armor - plain.armor
  expect(gain, 'five points of Toughness is worth something').toBeGreaterThan(0)

  /*
   * The load-bearing half: a character carrying *more Agility* must get the same Toughness bonus,
   * because Agility's 2-armor-a-point is not item armour. If the multiplier were applied to the
   * total, this extra Agility would inflate the bonus and these two would differ.
   */
  const character: CharacterProfile = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Protection' }
  const gear = normalizeGearForCharacter(defaultGear, 'Warrior', 'Protection')
  const bonus = { agility: 500 }
  const plainWithAgility = calculateStats(character, gear, [], [], bonus)
  const talentedWithAgility = calculateStats(character, gear, [], [], bonus, deriveStatTalents(toughness))

  expect(talentedWithAgility.armor - plainWithAgility.armor, 'Agility armour is not multiplied by Toughness').toBeCloseTo(gain, 6)
  expect(plainWithAgility.armor - plain.armor, '500 Agility is 1000 armour, at 2 a point').toBeCloseTo(1000, 6)
})

test('the talents that multiply an attribute reach the rail, and multiply the right one', async () => {
  // Warrior Vitality: 1% Stamina and 2% Strength a rank, which is 5% and 10% at five points.
  const plain = statsFor('Warrior', 'Protection')
  const vitality = statsFor('Warrior', 'Protection', { [talentId('Warrior', 'Vitality')]: 5 })
  expect(vitality.stamina / plain.stamina).toBeCloseTo(1.05, 6)
  expect(vitality.strength / plain.strength).toBeCloseTo(1.1, 6)

  // Strength cascades into attack power, which is the point of it reaching `calculateStats` at all.
  expect(vitality.attackPower).toBeGreaterThan(plain.attackPower)

  // Paladin's Divine Strength is Strength alone — it must not move Stamina.
  const paladinPlain = statsFor('Paladin', 'Protection')
  const divineStrength = statsFor('Paladin', 'Protection', { [talentId('Paladin', 'Divine Strength')]: 5 })
  expect(divineStrength.strength / paladinPlain.strength).toBeCloseTo(1.1, 6)
  expect(divineStrength.stamina).toBeCloseTo(paladinPlain.stamina, 6)

  // Two talents multiplying the same attribute compound rather than adding: Rogue Vitality is 1% a
  // rank and Sinister Calling 3% a rank, so five of each is 1.05 * 1.15, not 1.20.
  const roguePlain = statsFor('Rogue', 'Combat')
  const rogueBoth = statsFor('Rogue', 'Combat', {
    [talentId('Rogue', 'Vitality')]: 5,
    [talentId('Rogue', 'Sinister Calling')]: 5,
  })
  expect(rogueBoth.agility / roguePlain.agility).toBeCloseTo(1.05 * 1.15, 6)
})

test('a talent is the only thing in TBC that turns an attribute into spell power', async () => {
  /*
   * The other half of the base-stat pass. Intellect and Spirit grant no spell power at all in TBC —
   * and these are the talents that are the exception, which is exactly why they could not apply
   * while talents reached the hidden simulator alone.
   */
  const priestPlain = statsFor('Priest', 'Holy')
  const guidance = statsFor('Priest', 'Holy', { [talentId('Priest', 'Spiritual Guidance')]: 5 })

  // Rank 5 is 25% of Spirit, and Spirit itself is untouched.
  expect(guidance.spirit).toBeCloseTo(priestPlain.spirit, 6)
  expect(guidance.spellPower - priestPlain.spellPower).toBeCloseTo(priestPlain.spirit * 0.25, 6)

  /*
   * Multipliers have to run before conversions, or Mind Mastery would read an Intellect total that
   * Arcane Mind had not raised yet. Asserted against the *post-multiplier* Intellect, which is the
   * only figure that distinguishes the two orders.
   */
  const magePlain = statsFor('Mage', 'Fire')
  const mage = statsFor('Mage', 'Fire', {
    [talentId('Mage', 'Arcane Mind')]: 5,
    [talentId('Mage', 'Mind Mastery')]: 5,
  })
  expect(mage.intellect / magePlain.intellect).toBeCloseTo(1.15, 6)
  expect(mage.spellPower - magePlain.spellPower).toBeCloseTo(mage.intellect * 0.25, 6)
  expect(mage.spellPower - magePlain.spellPower, 'and not the Intellect before Arcane Mind raised it').not.toBeCloseTo(
    magePlain.intellect * 0.25,
    6,
  )
})

test('no talent is both ingested and refused by name', async () => {
  /*
   * The refusal list said ten groups routed through `calculateStats` and so could not apply. Six of
   * those now do. A talent left in both places would be the repo's own recurring failure wearing new
   * clothes: data that applies, described by prose saying it does not.
   */
  const ingested = new Set(rawTalentEffects.effects.map((effect) => `${effect.className}/${effect.talent}`))

  const contradictions: string[] = []
  for (const entry of rawTalentEffects.skipped) {
    // A skip entry can name a group ("Toughness / Vitality"), so each side is checked on its own.
    for (const name of entry.talent.split(' / ')) {
      if (ingested.has(`${entry.className}/${name}`)) {
        contradictions.push(`${entry.className}/${name} is ingested and also refused: "${entry.reason}"`)
      }
    }
  }
  expect(contradictions, 'a talent is either applied or refused, never both').toEqual([])

  // And the six that moved really are gone from the refusals, rather than merely reworded.
  for (const [className, talent] of [
    ['Warrior', 'Toughness'],
    ['Warrior', 'Vitality'],
    ['Paladin', 'Divine Strength'],
    ['Rogue', 'Sinister Calling'],
    ['Mage', 'Mind Mastery'],
    ['Priest', 'Spiritual Guidance'],
  ] as const) {
    expect(ingested.has(`${className}/${talent}`), `${className} ${talent} reaches the stat rail now`).toBe(true)
  }
})

test('no talent is refused for a reason the code no longer has', async () => {
  /*
   * Ten refusal reasons said, in words, that a talent could not apply because it routed through
   * `calculateStats` and talents reached the hidden simulator alone. Every one of them became false
   * on 2026-08-20 when that route opened. A confident wrong caveat is worse than no caveat, and this
   * repo has watched `featureFlags.ts` rot twice for exactly this reason — so the sentence is pinned
   * rather than merely corrected.
   */
  const stale = rawTalentEffects.skipped.filter((entry) => /calculateStats/i.test(entry.reason))
  expect(
    stale.map((entry) => `${entry.className}/${entry.talent}: ${entry.reason}`),
    'talents reach calculateStats now, so nothing may still be refused for not reaching it',
  ).toEqual([])

  /*
   * The count belongs in an assertion computed from the data, never in prose. `featureFlags.ts` said
   * "49 talent groups are refused by name" until this pass moved six of them, and nothing failed —
   * which is precisely how the repo's own rule about counts in prose got written.
   */
  expect(rawTalentEffects.effectCount, 'the published count matches the list it describes').toBe(rawTalentEffects.effects.length)

  // Health and Mana are the honest remaining stat-shaped gap: `StatBlock` has no field for either.
  const remaining = rawTalentEffects.skipped.filter((entry) => /Health|Mana/i.test(entry.reason))
  expect(remaining.length, 'the stat-shaped refusals that are left are the Health and Mana ones').toBeGreaterThan(0)

  /*
   * **The same rot, one class over.** Six Hunter talents were refused as "Pet talents. There is no
   * pet in this model" — true when written, and false from the moment `hunterPet.ts` shipped a pet.
   * Nothing failed, because closing a gap never forces the sentence describing it to change.
   *
   * Four of the six are ingested now. The two that are not — Frenzy and Bestial Discipline — are
   * refused for reasons about the *ability rate*, which genuinely does not exist yet. So no Hunter
   * refusal may still claim the model has no pet.
   *
   * **Scoped to Hunter deliberately** when written, because Warlock's Master Demonologist was refused
   * with "No pet model here". That went stale the same way on 2026-08-29, when the Felguard landed,
   * and was reworded on 2026-10-09; the Warlock check below pins it.
   */
  const noPet = rawTalentEffects.skipped.filter(
    (entry) => entry.className === 'Hunter' && /no pet/i.test(entry.reason),
  )
  expect(
    noPet.map((entry) => `${entry.className}/${entry.talent}: ${entry.reason}`),
    'a hunter has a pet now, so no Hunter talent may be refused for the model not having one',
  ).toEqual([])

  const warlockNoPet = rawTalentEffects.skipped.filter((entry) => entry.className === 'Warlock' && /no pet/i.test(entry.reason))
  expect(warlockNoPet.map((entry) => entry.talent), 'the Felguard is a pet, so no Warlock talent may be refused for the model not having one').toEqual([])

  const ingestedNames = new Set(rawTalentEffects.effects.map((effect) => `${effect.className}/${effect.talent}`))
  for (const talent of ['Ferocity', 'Animal Handler', 'Unleashed Fury', "Serpent's Swiftness"]) {
    expect(ingestedNames.has(`Hunter/${talent}`), `${talent} reaches the pet now`).toBe(true)
  }
})

import { isSimulationEnabled } from '../src/featureFlags'

test('the Simulation tab is offered to DPS specs and to nobody else', async () => {
  /*
   * The repo owner's call on 2026-08-21: the estimate answers "how much damage does this build do",
   * which is a question only a damage spec is asking. The healer and tank paths are still computed
   * and still tested — the math did not go anywhere — but neither is put on screen as a headline.
   *
   * Asserted over every spec rather than over a couple of examples, because the rule is about the
   * role and there are four of them.
   */
  const offered: string[] = []
  const withheld: string[] = []

  for (const classOption of tbcClasses) {
    for (const spec of classOption.specs) {
      const role = getRoleForSpec(classOption.className, spec)
      const label = `${classOption.className} ${spec} (${role})`
      // No query string: this is what a visitor to the deployed site gets.
      if (isSimulationEnabled(role, '')) offered.push(label)
      else withheld.push(label)
    }
  }

  const wrongOffers = offered.filter((label) => label.includes('(Healer)') || label.includes('(Tank)'))
  expect(wrongOffers, 'a healer or tank must never be offered the Simulation tab').toEqual([])

  const wrongWithholds = withheld.filter((label) => label.includes('DPS'))
  expect(wrongWithholds, 'every DPS spec is offered it').toEqual([])

  // Both sides are non-empty, or one of the two assertions above would hold vacuously.
  expect(offered.length, 'the 20 DPS specs').toBe(20)
  expect(withheld.length, 'the 5 healer and 2 tank specs').toBe(7)
})

test('the simulation URL override is an escape hatch, not a second product decision', async () => {
  /*
   * `?simulation=1` still forces the tab on for any role, which is how the browser tests here reach
   * the healer and tank math. It is deliberately not role-aware — if it became so, those tests would
   * start silently exercising nothing.
   */
  expect(isSimulationEnabled('Healer', '')).toBe(false)
  expect(isSimulationEnabled('Tank', '')).toBe(false)
  expect(isSimulationEnabled('Healer', '?simulation=1')).toBe(true)
  expect(isSimulationEnabled('Tank', '?simulation=1')).toBe(true)

  // And a DPS spec does not need it.
  expect(isSimulationEnabled('Physical DPS', '')).toBe(true)
  expect(isSimulationEnabled('Caster DPS', '')).toBe(true)
})

test('a Main Hand weapon is never offered to the off hand, whatever upstream typed it as', async () => {
  /*
   * Reported from the app: two copies of Dragonstrike could be equipped at once. The reason was not
   * the one it looked like — Dragonstrike is **not** Unique-Equipped, its tooltip says so — but that
   * wowsims types it `HandTypeOneHand` while the game makes it **Main Hand only**. `isOffHandEligible`
   * lets any one-hander into the off hand, so the wrong type is enough to allow the pairing.
   *
   * Eight weapons disagreed, and they are exactly the two Outland crafted upgrade chains plus two
   * dungeon maces. The ingest cross-checks all 706 catalogued weapons against their own tooltips and
   * corrects only where they disagree, which is what makes this a repair rather than a guess.
   */
  const mainHandOnly = [
    [28431, 'The Planar Edge'],
    [28432, 'Black Planar Edge'],
    [28433, 'Wicked Edge of the Planes'],
    [28437, 'Drakefist Hammer'],
    [28438, 'Dragonmaw'],
    [28439, 'Dragonstrike'],
    [28657, "Fool's Bane"],
    [28767, 'The Decapitator'],
  ] as const

  for (const [wowItemId, name] of mainHandOnly) {
    const item = getItemByWowItemId(wowItemId)
    expect(item, `${name} is in the catalogue`).toBeDefined()
    expect(item!.name).toBe(name)
    expect(item!.handType, `${name} is Main Hand only`).toBe('Main Hand')
    expect(isItemCompatibleWithGearSlot(item!, 'Off Hand'), `${name} must not be dual-wieldable`).toBe(false)
    expect(isItemCompatibleWithGearSlot(item!, 'Main Hand'), `${name} still belongs in the main hand`).toBe(true)
  }

  /*
   * And the falsification: a genuine one-hander must still reach the off hand. Without this the
   * assertions above would pass just as happily if `isOffHandEligible` had been broken outright, and
   * every dual-wielding spec would quietly have lost its second weapon.
   */
  const oneHanders = getItemsForSlot('Main Hand').filter((item) => item.handType === 'One Hand')
  expect(oneHanders.length, 'the catalogue still holds real one-handers').toBeGreaterThan(100)
  expect(
    oneHanders.every((item) => isItemCompatibleWithGearSlot(item, 'Off Hand')),
    'every true one-hander is still dual-wieldable',
  ).toBe(true)
})

test('every raid lists its bosses in clear order, with nothing left to sort by accident', async () => {
  /*
   * Karazhan rendered Prince Malchezaar eighth of eleven, with Terestian Illhoof, Netherspite and
   * Nightbane after him. None of them was misplaced on purpose: `getBossesForRaid` sorts on
   * `encounterOrder` and pushes anything without one to the end, and those three carried only
   * `optional: true`.
   *
   * **Optional and out-of-order are different claims.** A skippable boss still stands at a definite
   * point in a clear. Requiring a contiguous 1..N is what stops the two being conflated again — a
   * boss with no order would otherwise land at the end and look deliberate.
   */
  const problems: string[] = []

  for (const raid of sampleRaids) {
    const bosses = getBossesForRaid(raid.id)
    const orders = bosses.map((boss) => boss.encounterOrder)

    const missing = bosses.filter((boss) => boss.encounterOrder === undefined).map((boss) => boss.name)
    if (missing.length > 0) problems.push(`${raid.name}: no clear-order position for ${missing.join(', ')}`)

    const expected = bosses.map((_, index) => index + 1)
    if (missing.length === 0 && JSON.stringify(orders) !== JSON.stringify(expected)) {
      problems.push(`${raid.name}: orders are ${orders.join(',')} rather than a contiguous ${expected.join(',')}`)
    }
  }

  expect(problems, 'every boss sits at a stated point in the clear').toEqual([])

  /*
   * And the specific thing that was reported. Prince is the last boss anyone has to kill; Nightbane
   * follows him in every published order but is summoned with the Blackened Urn rather than standing
   * in the way, so it is last *and* optional — which is why "Prince is last" and "Nightbane is after
   * Prince" are both true and neither is the whole answer.
   */
  const karazhan = getBossesForRaid('karazhan')
  const required = karazhan.filter((boss) => !boss.optional)
  expect(required[required.length - 1].name, 'Prince is the last required boss').toBe('Prince Malchezaar')
  expect(karazhan[karazhan.length - 1].name, 'Nightbane is last overall').toBe('Nightbane')
  expect(karazhan[karazhan.length - 1].optional, 'and is marked skippable').toBe(true)
})

test('every raid loot row can draw an icon', async () => {
  /*
   * 39 rows drew a "??" glyph, which reads as a broken icon rather than as an item with no gear
   * stats. Two separate causes, and the split matters because only one of them was a data gap:
   *
   * 1. `RaidLootList` passed the **catalogue** item's id to `ItemIcon` while the line below it
   *    already computed `entry.wowItemId ?? item?.wowItemId` for the id it prints. So an entry
   *    carrying its own id still drew nothing.
   * 2. 37 rows name a real item the gear catalogue will never hold — tier tokens, enchant formulas,
   *    mounts, attunement quest items — because it holds equippable gear and these are not. They are
   *    resolved from the tooltip dump, which covers 29,047 items rather than 4,505.
   *
   * A row naming six items was the last one, and it was not an icon problem at all: splitting it
   * revealed six weapons that were in the catalogue the whole time.
   */
  const problems: string[] = []

  for (const boss of sampleRaidBosses) {
    for (const entry of boss.loot) {
      const item = entry.itemId ? getItemById(entry.itemId) : undefined
      const wowItemId = entry.wowItemId ?? item?.wowItemId

      if (!wowItemId) {
        problems.push(`${boss.name} / ${entry.name}: no wowItemId, so no icon can be found`)
        continue
      }
      if (!getIconName(wowItemId)) problems.push(`${boss.name} / ${entry.name}: id ${wowItemId} maps to no icon`)
    }
  }

  expect(problems, 'every loot row resolves to a real icon').toEqual([])

  /*
   * And the falsification: the assertion above would hold just as well if the loot tables were empty.
   * These are the five the walkthrough named, each a different reason for having been iconless.
   */
  const named = ["Fiery Warhorse's Reins", 'Formula: Enchant Weapon - Mongoose', 'Gloves of the Fallen Champion', 'Helm of the Fallen Hero', 'Blazing Signet']
  const allLoot = sampleRaidBosses.flatMap((boss) => boss.loot)
  for (const name of named) {
    const entry = allLoot.find((candidate) => candidate.name === name)
    expect(entry, `${name} is still in a loot table`).toBeDefined()
    const item = entry!.itemId ? getItemById(entry!.itemId) : undefined
    expect(getIconName(entry!.wowItemId ?? item?.wowItemId), `${name} has artwork`).toBeTruthy()
  }
})

test('every range names only nodes it unlocks, and every ingested node lands in exactly one', () => {
  /*
   * **The reachability guard, rewritten for a model that makes most of it structural.**
   *
   * The version this replaces defended a hand-written list of materials per row against the node
   * ingest, because the two could drift: a row could name a herb that no longer existed, or a herb
   * could exist that no row named. Five did — Arthas' Tears, Firebloom, Flame Cap, Grave Moss and
   * Purple Lotus had full coordinates and no row pointing at them — and they were placed by a
   * `supplementaryNodes` patch that hung them off whichever row's window contained them.
   *
   * `nodesForRange` derives the list from `requiredSkill` instead, so both failures are now
   * impossible to write rather than merely caught, and `supplementaryNodes` is deleted along with
   * the problem it patched. What is left worth asserting is that the derivation itself holds: the
   * windows have to tile the whole climb, or a node falls through a gap between two ranges and
   * disappears exactly as quietly as before.
   */
  for (const guide of gatheringGuides) {
    const ranges = guide.ranges
    expect(ranges.length, `${guide.profession} has ranges`).toBeGreaterThan(3)

    // Ordered, touching, and covering 1 to the cap: any gap is somewhere a node can hide.
    expect(ranges[0].skillRange[0], `${guide.profession} starts at 1`).toBe(1)
    expect(ranges[ranges.length - 1].skillRange[1], `${guide.profession} ends at the cap`).toBe(375)
    for (let i = 1; i < ranges.length; i += 1) {
      expect(
        ranges[i].skillRange[0],
        `${guide.profession} ${ranges[i - 1].skillRange.join('-')} hands over cleanly`,
      ).toBe(ranges[i - 1].skillRange[1])
    }

    for (const range of ranges) {
      const [low, high] = range.skillRange
      expect(high, `${guide.profession} ${low}-${high} runs forwards`).toBeGreaterThan(low)
      for (const node of nodesForRange(guide.profession, range.skillRange)) {
        expect(
          node.requiredSkill,
          `${node.material} needs ${node.requiredSkill} and is offered at ${low}-${high}`,
        ).toBeGreaterThanOrEqual(low)
        expect(node.requiredSkill).toBeLessThanOrEqual(high)
      }
    }
  }

  /*
   * **Every ingested node reaches a surface, and reaches exactly one.** Showing a node twice is two
   * maps of the same herb on one page; showing it zero times is a coordinate sweep nobody can see.
   */
  const placements = new Map<string, number>()
  for (const guide of gatheringGuides) {
    for (const range of guide.ranges) {
      for (const node of nodesForRange(guide.profession, range.skillRange)) {
        const key = `${node.material}@${node.requiredSkill}`
        placements.set(key, (placements.get(key) ?? 0) + 1)
      }
    }
  }
  const everyNode = gatheringNodes.map((node) => `${node.material}@${node.requiredSkill}`)
  expect([...placements.entries()].filter(([, count]) => count !== 1), 'placed once each').toEqual([])
  expect(everyNode.filter((key) => !placements.has(key)), 'no node falls through a gap').toEqual([])
  expect(placements.size, 'all 45 ingested nodes are on a page').toBe(everyNode.length)
})

test('a range draws its whole skill window, including the ores that have no section of their own', () => {
  /*
   * **The point of the whole model, asserted.** Gold used to have a block to itself, which described
   * a trip nobody takes: Gold Veins sit in Iron's zones and you pick them up on the Iron lap. It is
   * now one of the ores the 125-175 range draws, on the 125-175 map.
   */
  const mining = guideFor('Mining')!
  const ironRange = mining.ranges.find((range) => range.skillRange[0] === 125)!
  expect(materialsForRange('Mining', ironRange)).toEqual(['Iron Ore', 'Gold Ore'])

  const arathi = routesForRange('Mining', ironRange).find((route) => route.zone === 'Arathi Highlands')!
  expect(
    arathi.materials.map((entry) => entry.material).sort(),
    'one map, both ores, one loop',
  ).toEqual(['Gold Ore', 'Iron Ore'])
  expect(arathi.spawnCount).toBe(arathi.materials.reduce((sum, entry) => sum + entry.count, 0))

  /*
   * **Addressing a node by name alone silently dropped half the mining climb.** Thorium Ore and
   * Adamantite Ore each name two nodes that differ only by requirement, and the old by-name lookup
   * used `find` — first match wins — so Rich Thorium's and Rich Adamantite's coordinates were
   * unreachable from anywhere in the app. Four of the nine mining ranges draw from them.
   */
  const small = routesForNodes([{ material: 'Thorium Ore', atSkill: 245 }]).map((route) => route.zone)
  const rich = routesForNodes([{ material: 'Thorium Ore', atSkill: 275 }]).map((route) => route.zone)
  expect(small.length).toBeGreaterThan(0)
  expect(rich.length).toBeGreaterThan(0)
  expect(small, 'the two variants are genuinely different zones').not.toEqual(rich)
  expect(rich).toContain('Winterspring')

  const richAdamantite = routesForNodes([{ material: 'Adamantite Ore', atSkill: 350 }])
  expect(richAdamantite.length).toBeGreaterThan(0)
  expect(richAdamantite[0].materials[0].material).toBe('Adamantite Ore')

  /*
   * **A range merges its materials into one loop**, because that is how it is farmed: at 1-70 you
   * pick all four on the same lap. The merge is right to be selective about what it draws: the data
   * keeps each herb's three busiest zones, so only Tirisfal Glades has all three of the first herbs
   * on its map, and Durotar draws one. Silverleaf and Earthroot do grow in Durotar; the range's note
   * says so (Wowhead's 98 and 60, checked 2026-10-13), and the map does not pretend to know more.
   */
  const starter = routesForRange('Herbalism', guideFor('Herbalism')!.ranges[0])
  const tirisfal = starter.find((route) => route.zone === 'Tirisfal Glades')!
  expect(tirisfal.materials.length, 'the one starting zone carrying all three').toBe(3)
  const durotar = starter.find((route) => route.zone === 'Durotar')!
  expect(durotar.materials.map((entry) => entry.material), 'one herb, named as one').toEqual(['Peacebloom'])
})

test('the zone tabs are the range’s recommendation, and nothing points at a tab that is not there', () => {
  /*
   * **Tab order is authored and has to stay authored.** Sorting by spawn count is the obvious
   * "improvement" and it is wrong in a way that gets somebody killed: Silver's busiest recorded
   * zones are Arathi Highlands, Thousand Needles and Desolace, all level 30-40, while a player
   * mining Silver at skill 75 is around level 20. The recommended zones lead whatever their counts.
   */
  const tin = guideFor('Mining')!.ranges.find((range) => range.skillRange[0] === 65)!
  const tabs = routesForRange('Mining', tin)
  expect(tabs[0].zone, 'the recommendation leads, not the biggest pile of nodes').toBe('Loch Modan')
  const arathi = tabs.find((route) => route.zone === 'Arathi Highlands')!
  expect(arathi.spawnCount, 'and it really is out-ranked by a bigger zone').toBeGreaterThan(tabs[0].spawnCount)

  for (const guide of gatheringGuides) {
    for (const range of guide.ranges) {
      const zones = new Set(routesForRange(guide.profession, range).map((route) => route.zone))

      /*
       * A zone note under a tab nobody can select is invisible. This caught two while the ranges
       * were being written — a Thousand Needles note on a range whose Iron data does not reach it,
       * and an Alterac Mountains note pushed off the end of an eight-tab cap.
       */
      for (const note of range.zoneNotes ?? []) {
        expect(zones.has(note.zone), `${guide.profession} ${range.skillRange.join('-')}: ${note.zone}`).toBe(true)
      }

      // The nav stops being a chooser past eight, and one zone needs no nav at all.
      expect(zones.size, `${guide.profession} ${range.skillRange.join('-')} tab count`).toBeLessThanOrEqual(8)

      /*
       * **Recommended-but-unmapped is a claim about our ingest, so it has to be exactly the
       * complement.** Anything else means the page is either hiding a zone it recommends or naming
       * one it has a map for.
       */
      const unmapped = recommendedWithoutMaps(guide.profession, range)
      expect(unmapped.every((zone) => !zones.has(zone))).toBe(true)
      expect(
        range.zones.filter((zone) => !zones.has(zone)),
        `${guide.profession} ${range.skillRange.join('-')} unmapped list is the complement`,
      ).toEqual(unmapped)
    }
  }
})

test('the written half of a gathering guide carries its sources, and only says what it can', () => {
  /*
   * **The prose is the one authored part of a range and the only part that can be wrong in a way no
   * derivation catches.** Everything else comes out of the ingest. So the check is that each range
   * was actually checked: two independent sources minimum, named on the range itself, because a
   * citation nobody can see is a citation nobody can dispute.
   */
  for (const guide of gatheringGuides) {
    expect(guide.intro.length, `${guide.profession} opens with prose`).toBeGreaterThanOrEqual(2)
    for (const range of guide.ranges) {
      const where = `${guide.profession} ${range.skillRange.join('-')}`
      expect(range.guidance.length, `${where} says something`).toBeGreaterThan(80)
      expect(range.sources.length, `${where} was checked twice`).toBeGreaterThanOrEqual(2)
      expect(range.zones.length, `${where} recommends somewhere`).toBeGreaterThan(0)
      expect(range.recommendedCharacterLevel).toMatch(/^\d+-\d+$/)
    }
  }

  /*
   * **`materials` is written by hand only where there is nothing to derive from.** Skinning comes off
   * mobs and Fishing off pools, so neither has a node in the ingest. Mining and Herbalism must not
   * carry one: a hand-written list beside a derived one is two sources of truth, which is this
   * repo's signature failure and the exact thing this model was built to stop.
   */
  for (const guide of gatheringGuides) {
    const hasNodes = gatheringNodes.some((node) => node.profession === guide.profession)
    for (const range of guide.ranges) {
      const written = range.materials !== undefined
      expect(written, `${guide.profession} ${range.skillRange.join('-')} materials`).toBe(!hasNodes)
      if (written) expect(range.materials!.length).toBeGreaterThan(0)
      expect(materialsForRange(guide.profession, range).length).toBeGreaterThan(0)
    }
  }

  /*
   * **A hand-written material name has to be the item's real name, and one of mine was not.**
   *
   * Skinning and Fishing name their materials by hand, because there is no ingest to derive them
   * from — which puts them one typo away from a chip with no artwork. "Zangarmarsh Sporefish" was
   * exactly that: the school in Zangarmarsh is a Sporefish School and the fish it holds is
   * `Zangarian Sporefish`. The icon ingest found it, printed "1 missing", and nothing failed,
   * because nobody was reading that line.
   *
   * So the ingest's own count becomes the assertion. Every name a guide writes resolves to a real
   * item in the pinned upstream, or it is in the file's declared `missing` list and the absence is
   * on the record.
   *
   * **This replaced a check that could not fail.** The version before it asked whether every named
   * material resolved to a *node* or sat in a hand-maintained `knownGaps` set — but only Skinning
   * and Fishing name materials at all, and neither has a node by nature, so every name went in the
   * gap list and the list was a second copy of the material list. It passed by construction and cost
   * an edit in two places. Resolving against the item catalogue is a claim that can actually be
   * wrong.
   */
  const iconedMaterials = new Set(Object.keys(materialIcons.materials))
  const declaredMissing = new Set(materialIcons.missing as readonly string[])
  const iconless = gatheringGuides
    .flatMap((guide) => guide.ranges.flatMap((range) => range.materials ?? []))
    .filter((material) => !iconedMaterials.has(material) && !declaredMissing.has(material))
  expect(iconless, 'every hand-written material name is a real item').toEqual([])
})

test('the summary table and the inline markers put every trainer stop in the same place', () => {
  /*
   * **Two surfaces show training and they must not disagree.** The table says "At 200, train Artisan"
   * inside the 175-245 row; the progression puts a marker inside the same range. They are computed
   * from one function for exactly that reason.
   *
   * The rule is containment, and it is not the rule this page started with. Placing a milestone
   * *before the next range* worked while ranges were one material wide and broke at seventy skill
   * points: Artisan is trainable at 200, mid-way through 175-245, and the old rule pushed its marker
   * below that whole section — past the map the player would have been staring at.
   */
  for (const guide of gatheringGuides) {
    const rows = planRows(guide.profession)
    expect(rows.length).toBe(guide.ranges.length)

    const placed = rows.flatMap((row) => row.training)
    const stranded = trainingOutsideRanges(guide.profession)
    expect(
      placed.length + stranded.length,
      `${guide.profession}: every tier appears once`,
    ).toBe(trainingMilestones(guide.profession).length)
    expect(new Set(placed.map((milestone) => milestone.tier)).size).toBe(placed.length)

    for (const row of rows) {
      for (const milestone of row.training) {
        expect(
          milestone.atSkill,
          `${guide.profession}: ${milestone.tier}@${milestone.atSkill} sits inside ${row.skillRange.join('-')}`,
        ).toBeGreaterThanOrEqual(row.skillRange[0])
        expect(milestone.atSkill).toBeLessThanOrEqual(row.skillRange[1])
      }
    }

    // Nothing should be stranded today; the escape hatch exists so a future range edit says so.
    expect(stranded.map((milestone) => milestone.tier), `${guide.profession} strands nobody`).toEqual([])
  }

  /*
   * **The three secondary professions do not use the trainer breakpoints, and used to claim they
   * did.** Expert is a book, Artisan is a quest at 225 and character level 35, and Master is a second
   * book at 300. Cooking got no override at all and told players to visit a city trainer for two
   * tiers no trainer teaches; First Aid's own wording read "requires level 35 and skill 225" beside a
   * number that said 200.
   */
  for (const profession of ['Cooking', 'First Aid', 'Fishing'] as const) {
    const tiers = trainingMilestones(profession)
    const artisan = tiers.find((tier) => tier.tier === 'Artisan')!
    const master = tiers.find((tier) => tier.tier === 'Master')!
    expect(artisan.atSkill, `${profession} Artisan is a quest at 225`).toBe(225)
    expect(artisan.requiredCharacterLevel).toBe(35)
    expect(master.atSkill, `${profession} Master is a book at 300`).toBe(300)
    for (const tier of tiers.filter((entry) => entry.tier !== 'Journeyman')) {
      expect(tier.trainedFrom, `${profession} ${tier.tier} says it is not a trainer`).toContain(
        'Not a live trainer',
      )
    }
  }

  // And the trainer professions are untouched by that: 200 and 275, from a trainer.
  for (const profession of ['Mining', 'Herbalism', 'Skinning'] as const) {
    const tiers = trainingMilestones(profession)
    expect(tiers.find((tier) => tier.tier === 'Artisan')!.atSkill).toBe(200)
    expect(tiers.find((tier) => tier.tier === 'Master')!.atSkill).toBe(275)
  }

  /*
   * **The crafting side runs the same rule through the same function**, so the two kinds of page
   * cannot disagree about where a player stops. `milestonesWithin` is shared; this asserts that
   * sharing it actually produces a total placement rather than dropping one down a gap between two
   * steps, which a crafting path is far more likely to have than a gathering one — thirty-three
   * steps with computed boundaries against nine hand-written windows that are asserted to tile.
   */
  for (const profession of professionsWithCraftingPaths as readonly Profession[]) {
    const rows = craftingPlanRows(profession)
    expect(rows.length, `${profession} has a computed path`).toBeGreaterThan(5)

    const placed = rows.flatMap((row) => row.training)
    const stranded = craftingTrainingOutsideSteps(profession)
    expect(
      placed.length + stranded.length,
      `${profession}: every tier appears once`,
    ).toBe(trainingMilestones(profession).length)
    expect(new Set(placed.map((milestone) => milestone.tier)).size).toBe(placed.length)

    for (const row of rows) {
      for (const milestone of row.training) {
        expect(
          milestone.atSkill,
          `${profession}: ${milestone.tier}@${milestone.atSkill} sits inside ${row.skillRange.join('-')}`,
        ).toBeGreaterThanOrEqual(row.skillRange[0])
        expect(milestone.atSkill).toBeLessThanOrEqual(row.skillRange[1])
      }
      expect(row.materials.length, `${profession} ${row.name} names what it needs`).toBeGreaterThan(0)
      expect(row.crafts, `${profession} ${row.name} craft count`).toBeGreaterThan(0)
    }
  }
})

test('exactly one TBC profession puts a stat on your character sheet, and it is Enchanting', () => {
  /*
   * **This test is the finding, not a check on it.**
   *
   * The roadmap item this data closes was written as "profession *bonuses to stats* (e.g. extra
   * sockets from Blacksmithing)". Socket Bracer and Socket Gloves need Blacksmithing 400 and do not
   * exist in The Burning Crusade. Neither does Herbalism's Lifeblood, Mining's Toughness, Skinning's
   * Master of Anatomy, Leatherworking's Fur Lining, or Jewelcrafting's bind-on-pickup gems — every
   * one is a Wrath addition, and every one is a thing people are certain TBC has.
   *
   * So the assertion is the count. In TBC exactly one profession gives a level 70 character an
   * always-on stat bonus, and if a future edit makes that two, it is either a real discovery worth
   * stopping for or a Wrath perk leaking back in. Both deserve to fail here rather than ship.
   */
  expect(professionsWithStatPayoff, 'Enchanting, and nothing else').toEqual(['Enchanting'])

  const enchanting = payoffFor('Enchanting')!
  expect(enchanting.perks.filter((perk) => perk.kind === 'stat').length, 'all four ring enchants').toBe(4)
  expect(enchanting.perks.some((perk) => /\+4 all stats per ring/.test(perk.detail))).toBe(true)

  /*
   * **The gathering professions give nothing, and say so.** An empty section would read as data
   * nobody got round to; the sentence explaining that the perk they are thinking of arrived in Wrath
   * is the useful version, and it has to survive somebody "filling in the gap" later.
   */
  for (const profession of ['Herbalism', 'Mining', 'Skinning'] as const) {
    const payoff = payoffFor(profession)!
    expect(payoff.perks.every((perk) => perk.kind === 'feeds'), `${profession} grants nothing`).toBe(true)
    expect(payoff.perks.some((perk) => /Wrath/.test(perk.detail)), `${profession} says why`).toBe(true)
  }

  /* Every profession answers the question, because the landing page promises all thirteen do. */
  expect(professionPayoffs.length, 'one per profession').toBe(allProfessions.length)
  expect(
    allProfessions.filter((profession) => !payoffFor(profession)),
    'no profession is left without an answer',
  ).toEqual([])

  for (const payoff of professionPayoffs) {
    const where = payoff.profession
    expect(payoff.verdict.length, `${where} has a verdict worth reading`).toBeGreaterThan(60)
    expect(payoff.perks.length, `${where} names something`).toBeGreaterThan(0)
    expect(payoff.sources.length, `${where} was checked`).toBeGreaterThan(0)
    for (const perk of payoff.perks) {
      expect(perk.detail.length, `${where}: ${perk.name} explains itself`).toBeGreaterThan(40)
      /*
       * A phase qualifier is not trivia here: this app plans Phase 2, so a perk three phases out is
       * different advice. Where it is recorded it has to be a real TBC phase.
       */
      if (perk.phase !== undefined) expect(perk.phase).toBeGreaterThanOrEqual(1)
      if (perk.phase !== undefined) expect(perk.phase).toBeLessThanOrEqual(5)
    }
  }
})

test('no JSX element sets the same prop twice', () => {
  /*
   * **This exists because a duplicate `style` prop silently deleted half a layout.**
   *
   * `GearPanel` set `style={{ gridArea }}` to place each slot on the body, and eleven lines later set
   * `style={{ '--slot-quality' }}` on the same button. JSX keeps the last one and drops the first
   * without a word: the grid placement vanished, every slot auto-placed into the wrong position, and
   * the paperdoll rendered as three ragged columns.
   *
   * **Nothing caught it.** `tsc --noEmit` passed — duplicate JSX attributes are legal TypeScript.
   * ESLint passed too, because the rule that would catch it (`react/jsx-no-duplicate-props`) lives in
   * `eslint-plugin-react`, which this project does not install. It was found by looking at a
   * screenshot, which is not a method.
   *
   * So the check is here instead, built on the TypeScript compiler API rather than a regex. Matching
   * JSX attributes with a regex means matching balanced braces inside attribute values, which does
   * not work; the parser already knows where every attribute starts and ends. No new dependency —
   * `typescript` is already required to build.
   */
  const files = readdirSync(resolve(process.cwd(), 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => resolve(process.cwd(), 'src', file))

  expect(files.length, 'there are components to check').toBeGreaterThan(20)

  const duplicates: string[] = []
  for (const file of files) {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

    const visit = (node: import('typescript').Node): void => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const seen = new Set<string>()
        for (const attribute of node.attributes.properties) {
          // A spread carries no single name and can legitimately repeat; only named props are checked.
          if (!ts.isJsxAttribute(attribute)) continue
          const name = attribute.name.getText(source)
          if (seen.has(name)) {
            const { line } = source.getLineAndCharacterOfPosition(attribute.getStart(source))
            duplicates.push(`${file.split(/[\\/]/).slice(-2).join('/')}:${line + 1} sets ${name} twice`)
          }
          seen.add(name)
        }
      }
      ts.forEachChild(node, visit)
    }

    visit(source)
  }

  expect(duplicates, 'a repeated prop is silently dropped, so it must not be written').toEqual([])
})

test('every zone a route draws has map art, or is recorded as having none', () => {
  /*
   * **The overlay works because two coordinate spaces already agreed**, and this test is what keeps
   * them agreeing. Spawn coordinates are percentages of a zone's own extent on each axis
   * independently; Wowhead's zone art covers exactly that space. So the art needs no transform — and
   * equally, nothing may quietly change that assumption without failing here.
   */
  const drawn = [...new Set(gatheringNodes.flatMap((node) => node.zones.map((zone) => zone.zone)))]
  const covered = drawn.filter((zone) => zone in zoneMaps.zones)
  const missing = drawn.filter((zone) => !(zone in zoneMaps.zones))

  expect(covered.length, 'every zone has vendored art').toBeGreaterThanOrEqual(42)

  /*
   * **Named, not counted.** On Wowhead's retail map path Alterac Mountains was a 404, so Wintersbite
   * kept the bare density square; the TBC path (2026-10-13) has it. A zone losing its art is listed
   * in `withoutArt`, so it fails this test rather than silently rendering an empty frame.
   */
  expect(missing, 'no zone a route draws is without art').toEqual([])
  expect(zoneMaps.withoutArt).toEqual([])

  /*
   * **The TBC art, not the retail art.** The spawns are Wowhead's TBC coordinates; the retail maps are
   * the post-Cataclysm zones (a flooded Thousand Needles, only the north of Stranglethorn), on which
   * those coordinates land in the sea. See docs/design/MAPS-PLAN.md, Step A.
   */
  expect(zoneMaps.source).toBe('https://wow.zamimg.com/images/wow/tbc/maps/enus/zoom/<areaId>.jpg')

  /*
   * **The art is not square and the frame has to know it.** 772x515 and 772x579 are the two shapes.
   * A frame forced to 1:1 would crop the art out from under coordinates that address the whole
   * image, putting every dot somewhere the node is not — invisible in a screenshot, wrong everywhere.
   */
  for (const [zone, art] of Object.entries(zoneMaps.zones)) {
    expect(art.width, `${zone} records its width`).toBeGreaterThan(100)
    expect(art.height, `${zone} records its height`).toBeGreaterThan(100)
    expect(art.width / art.height, `${zone} is wider than tall, as its art is`).toBeGreaterThan(1.2)
  }

  // Blizzard's artwork is credited, and the credit travels with the data rather than living in CSS.
  expect(zoneMaps.attribution).toMatch(/Blizzard/)
  // "Game Content Usage Rules" is Microsoft's policy, not Blizzard's: the credit must not cite it
  expect(zoneMaps.attribution).not.toMatch(/Game Content Usage Rules/)
  expect(zoneMaps.attribution).toMatch(/non-commercial/)
  expect(zoneMaps.attribution).toMatch(/not affiliated with or endorsed by Blizzard/)
})

test('spawns land on land: the maps are the zones as they were in TBC', async ({ page }) => {
  /*
   * **Measured on the picture, because that is where the bug was.** Until 2026-10-13 the maps were
   * Wowhead's retail art: the post-Cataclysm zones under TBC coordinates. Drawn on them, 20 of
   * Stranglethorn's 163 Gold Veins sat in the sea (retail area 33 is only Northern Stranglethorn) and
   * 60 of Thousand Needles' 189 Silver Veins on a lake the Cataclysm made. On the TBC art none do.
   *
   * The test reads the map pixel under each spawn. Land on these parchment maps is warm (red well above
   * blue); water is grey. That holds for the old world, which is what Cataclysm reshaped; Outland's
   * teal and green land would fool it, so only these two zones are measured.
   */
  await page.goto('/')
  const onWater = async (zone: string, node: string) => {
    const art = (zoneMaps.zones as Record<string, { file: string }>)[zone]
    const coords = gatheringNodes.find((candidate) => candidate.name === node)!.zones.find((entry) => entry.zone === zone)!.coords
    return page.evaluate(
      async ({ file, coords }) => {
        const image = new Image()
        image.src = `/maps/${file}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const context = canvas.getContext('2d')!
        context.drawImage(image, 0, 0)
        let water = 0
        for (const [x, y] of coords) {
          const px = Math.round((x / 100) * canvas.width)
          const py = Math.round((y / 100) * canvas.height)
          const { data } = context.getImageData(Math.max(0, px - 2), Math.max(0, py - 2), 5, 5)
          let red = 0
          let blue = 0
          for (let index = 0; index < data.length; index += 4) {
            red += data[index]
            blue += data[index + 2]
          }
          if ((red - blue) / (data.length / 4) < 30) water += 1
        }
        return { water, total: coords.length }
      },
      { file: art.file, coords },
    )
  }

  for (const [zone, node] of [
    ['Stranglethorn Vale', 'Gold Vein'],
    ['Thousand Needles', 'Silver Vein'],
  ] as const) {
    const { water, total } = await onWater(zone, node)
    expect(total, `${zone} has ${node} spawns to measure`).toBeGreaterThan(100)
    expect(water, `${node} spawns on water in ${zone}`).toBeLessThanOrEqual(Math.floor(total * 0.02))
  }
})

/** True when two legs of a loop cross properly (sharing an end does not count). */
function legsCross(p1: SpawnPoint, p2: SpawnPoint, p3: SpawnPoint, p4: SpawnPoint): boolean {
  const turn = (a: SpawnPoint, b: SpawnPoint, c: SpawnPoint) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const d1 = turn(p3, p4, p1)
  const d2 = turn(p3, p4, p2)
  const d3 = turn(p1, p2, p3)
  const d4 = turn(p1, p2, p4)
  return d1 * d2 < 0 && d3 * d4 < 0
}

function crossings(stops: readonly SpawnPoint[]): number {
  const n = stops.length
  let count = 0
  for (let i = 0; i < n; i += 1) {
    for (let k = i + 2; k < n; k += 1) {
      if (i === 0 && k === n - 1) continue
      if (legsCross(stops[i], stops[i + 1], stops[k], stops[(k + 1) % n])) count += 1
    }
  }
  return count
}

/** Every zone map of every gathering range, Mining and Herbalism. */
function everyRangeRoute() {
  return (['Mining', 'Herbalism'] as const).flatMap((profession) =>
    guideFor(profession)!.ranges.flatMap((range) =>
      routesForRange(profession, range).map((route) => ({ where: `${profession} ${range.skillRange.join('-')} ${route.zone}`, route })),
    ),
  )
}

test('a spawn recorded twice is one spawn point, and every stop is one', () => {
  /*
   * **Wowhead lists the same spawn more than once,** in pairs and quads 0.1-0.2 apart: Felweed's 245
   * Hellfire records are about 155 places. CMaNGOS's spawn table, read for the maps plan's
   * second-source check (2026-10-13), has 152 Felweed spawns in Hellfire, and every one of them has a
   * Wowhead record within 0.3. Counting records as spawns overstated every zone by about half.
   */
  const felweed = gatheringNodes.find((node) => node.name === 'Felweed')!
  const hellfire = felweed.zones.find((zone) => zone.zone === 'Hellfire Peninsula')!
  expect(hellfire.coords.length, "Wowhead's records").toBe(245)
  const points = spawnPoints(hellfire.coords)
  expect(points.length, 'close to the 152 in the spawn table').toBeGreaterThanOrEqual(145)
  expect(points.length).toBeLessThanOrEqual(160)

  // Every record is accounted for by a point, and no two points are the same spawn.
  for (const record of hellfire.coords) {
    expect(points.some((point) => Math.hypot(point[0] - record[0], point[1] - record[1]) <= 0.3 + 1e-9)).toBe(true)
  }
  for (let i = 0; i < points.length; i += 1) {
    for (let k = i + 1; k < points.length; k += 1) {
      expect(Math.hypot(points[i][0] - points[k][0], points[i][1] - points[k][1])).toBeGreaterThan(0.3)
    }
  }

  // The order the records arrive in does not change the answer, and merging twice changes nothing.
  expect(spawnPoints([...hellfire.coords].reverse()).length).toBe(points.length)
  expect(spawnPoints(points)).toEqual(points)

  /*
   * **A stop is a node that exists, not the average of a cluster.** A cluster's mean can land in a
   * lake or inside a wall on the zone art; every stop on every map is a recorded spawn, and no map
   * visits one twice.
   */
  for (const { where, route } of everyRangeRoute()) {
    const recorded = new Set(route.spawns.flatMap((group) => group.coords.map(([x, y]) => `${x},${y}`)))
    for (const [x, y] of route.stops) expect(recorded.has(`${x},${y}`), `${where}: stop ${x},${y}`).toBe(true)
    expect(new Set(route.stops.map(([x, y]) => `${x},${y}`)).size, `${where}: each stop once`).toBe(route.stops.length)
  }
})

test('a zone is measured in its own 3:2 shape, not as a square', () => {
  /*
   * **Coordinates are percentages of each axis on its own,** and every zone map is 3:2 (772 × 515),
   * so 15 points down a zone is the same ground as 10 points across it. The old route measured both
   * axes alike, which made vertical legs look half as long again as they ride.
   */
  expect(zoneAspect('Nagrand')).toBeCloseTo(1.5, 2)
  expect(zoneAspect('A zone with no art')).toBe(1.5)
  expect(zoneDistance([0, 0], [15, 0])).toBeCloseTo(15, 9)
  expect(zoneDistance([0, 0], [0, 15]), '15% of the height is 10% of the width').toBeCloseTo(10, 9)
  expect(loopLength([[0, 0], [30, 0], [30, 45], [0, 45]]), 'a lap measured in zone widths').toBeCloseTo(120, 9)
})

test('a ring of clusters comes out as a ring, a far pocket is left out, and nothing crosses', () => {
  /*
   * **The known answer first.** Sixteen spawns evenly round an ellipse, fed in a scrambled order: the
   * best loop is the ring itself, in order, and anything else crosses or doubles back.
   */
  const ring: SpawnPoint[] = Array.from({ length: 16 }, (_, i) => {
    const angle = (2 * Math.PI * i) / 16
    return [40 + 20 * Math.cos(angle), 50 + 20 * Math.sin(angle)]
  })
  const scrambled = ring.map((_, i) => ring[(i * 7) % 16])
  const loop = farmingLoop(spawnClusters(scrambled), undefined, scrambled).map((stop) => stop.at)
  const angles = loop.map(([x, y]) => Math.atan2(y - 50, x - 40))
  const steps = angles.map((angle, i) => {
    const next = angles[(i + 1) % angles.length]
    return (next - angle + 2 * Math.PI) % (2 * Math.PI)
  })
  const turnsOnce = steps.every((step) => step < Math.PI) || steps.every((step) => step > Math.PI)
  expect(turnsOnce, 'round the ring one way, in order').toBe(true)
  expect(crossings(loop)).toBe(0)

  // Stops the line passes anyway are not drawn as stops, and every spawn on the ring is still passed.
  expect(loop.length).toBeLessThan(16)
  expect(pointsWithinReach(ring, loop)).toBe(16)

  /*
   * **A far pocket is not worth its ride,** even when it is three clusters side by side — which is the
   * case a one-stop-at-a-time rule misses, because leaving out any one of the three still means
   * riding to the other two.
   */
  const pocket: SpawnPoint[] = [[95, 5], [95, 11], [99, 8]]
  const withPocket = [...ring, ...pocket]
  const farmed = farmingLoop(spawnClusters(withPocket), undefined, withPocket).map((stop) => stop.at)
  expect(spawnClusters(pocket).length, 'three clusters, not one').toBe(3)
  expect(pointsWithinReach(pocket, farmed), 'the pocket is left out').toBe(0)
  expect(pointsWithinReach(ring, farmed), 'and the ring is kept').toBe(16)

  /*
   * **And on the real data, no map's loop crosses itself.** Asserted over every range's every zone,
   * because the claim on screen is about the whole feature, not one lucky zone.
   */
  for (const { where, route } of everyRangeRoute()) expect(crossings(route.stops), where).toBe(0)
})

test('taking a stop out of a loop never makes it longer', () => {
  /*
   * **A property rather than a figure.** Skipping a stop is never longer than visiting it (the
   * triangle inequality), and shortening only ever makes a change that shortens; so a loop with one
   * stop fewer, shortened again, must be no longer than the loop it came from. A shortening step that
   * broke this would be making loops worse while claiming to improve them.
   */
  const mining = guideFor('Mining')!
  for (const zone of ['Nagrand', "Blade's Edge Mountains"]) {
    const range = mining.ranges.find((candidate) => candidate.skillRange[0] === 325)!
    const route = routesForRange('Mining', range).find((candidate) => candidate.zone === zone)!
    const aspect = zoneAspect(zone)
    const points = spawnPoints(route.spawns.flatMap((group) => group.coords))
    const loop = farmingLoop(spawnClusters(points, aspect), aspect, points)
    const full = loopLength(loop.map((stop) => stop.at), aspect)
    for (let i = 0; i < loop.length; i += 1) {
      const shorter = shortenLoop(loop.filter((_, other) => other !== i), aspect)
      expect(loopLength(shorter.map((stop) => stop.at), aspect), `${zone} without stop ${i}`).toBeLessThanOrEqual(full + 1e-9)
    }
  }
})

test('every map says how good its loop is, and whether it is flown or ridden', () => {
  /*
   * **The old route could not say how good it was.** Each map now carries the spawn points in the
   * zone, how many of them the loop passes within `REACH`, and the lap's length in zone widths.
   * Pinned on the maps plan's own example, Mining 325-350 through Nagrand and Blade's Edge, as bands:
   * the exact figures are the algorithm's, and the claim is that they are good.
   */
  const range = guideFor('Mining')!.ranges.find((candidate) => candidate.skillRange[0] === 325)!
  for (const zone of ['Nagrand', "Blade's Edge Mountains"]) {
    const route = routesForRange('Mining', range).find((candidate) => candidate.zone === zone)!
    expect(route.onLap / route.spawnPoints, `${zone}: most of the zone's spawns on one lap`).toBeGreaterThan(0.75)
    expect(route.routeLength, `${zone}: a lap of two to four zone widths`).toBeGreaterThan(150)
    expect(route.routeLength).toBeLessThan(400)
    expect(route.stops.length, `${zone}: few enough stops to follow`).toBeLessThanOrEqual(45)
    expect(route.travel).toBe('flying-at-70')
  }

  /*
   * Across every map: the loops take in most of their zones, none is a token ring round one pocket,
   * and none needs more waypoints than a player can follow. The floor is the sparsest case (Dun
   * Morogh's herbs at 1-70 and the Plaguelands at 185-230, about 65%).
   */
  const routes = everyRangeRoute()
  const coverage = routes.map(({ route }) => route.onLap / route.spawnPoints)
  expect(coverage.reduce((sum, share) => sum + share, 0) / coverage.length, 'on average').toBeGreaterThan(0.8)
  for (const { where, route } of routes) {
    expect(route.onLap / route.spawnPoints, where).toBeGreaterThan(0.6)
    expect(route.stops.length, where).toBeLessThanOrEqual(45)
    expect(route.onLap, where).toBeLessThanOrEqual(route.spawnPoints)
    expect(route.spawnPoints, `${where}: points, not records`).toBeLessThanOrEqual(route.spawnCount)
  }

  /*
   * **Straight lines are only the ride where you can fly** (the owner's call in the maps plan: straight
   * lines with a note, no terrain masks). Outland at 70 is flown; everything in Azeroth is ridden.
   */
  const outland = new Set(['Hellfire Peninsula', 'Zangarmarsh', 'Terokkar Forest', 'Nagrand', "Blade's Edge Mountains", 'Netherstorm', 'Shadowmoon Valley'])
  for (const { where, route } of routes) {
    expect(route.travel, where).toBe(outland.has(route.zone) ? 'flying-at-70' : 'ground')
  }
  expect(REACH, 'the one tuning number, recorded in routeLoop.ts with how it was chosen').toBe(3.5)
})

test('every crafting path runs unbroken from 1 to 375 and says how its counts were made', () => {
  /*
   * **The counts here are derived, and the test is mostly about that being safe to do.** Wowhead
   * publishes a recipe's reagents and its orange/yellow/green/grey breakpoints and no craft count at
   * all; `compute-leveling-paths.mjs` does the arithmetic. That is what lets this repo carry a
   * levelling path without transcribing wow-professions.com's, which `professionTypes.ts` has
   * recorded as off-limits since it was written.
   */
  const crafting = [
    'Alchemy',
    'Blacksmithing',
    'Enchanting',
    'Engineering',
    'Jewelcrafting',
    'Leatherworking',
    'Tailoring',
    'Cooking',
    'First Aid',
  ] as const

  for (const profession of crafting) {
    const steps = craftingPathFor(profession)
    expect(steps.length, `${profession} has a computed path`).toBeGreaterThan(5)

    /*
     * **Contiguity is the assertion that matters most, because the bug it catches ships silently.**
     * The first coalescing pass dropped steps shorter than five skill points as noise, which punched
     * holes in the path — Tailoring claimed 1 to 375 while skipping 74-75, 121-125 and 135, all
     * skill points where recipes were demonstrably available. A holed path looks finished.
     */
    /*
     * **Not every profession starts at 1, and asserting that it did was wrong.** Jewelcrafting's
     * earliest recipe is Heavy Copper Ring at skill 5 — there is nothing to make below it — so its
     * path opens at 5 and the data is right. Cooking has a recipe at 0. The claim worth making is
     * that a path starts as early as its profession allows, not that every profession allows 1.
     */
    expect(steps[0].skillRange[0], `${profession} starts at its earliest recipe`).toBeLessThanOrEqual(5)
    expect(steps[steps.length - 1].skillRange[1], `${profession} reaches the cap`).toBe(375)
    for (let i = 1; i < steps.length; i += 1) {
      expect(steps[i].skillRange[0], `${profession} has no hole before ${steps[i].name}`).toBe(
        steps[i - 1].skillRange[1],
      )
    }

    for (const step of steps) {
      expect(step.crafts, `${profession}: ${step.name} takes at least one craft`).toBeGreaterThan(0)
      expect(step.materials.length, `${profession}: ${step.name} consumes something`).toBeGreaterThan(0)
      expect(step.skillRange[1], `${profession}: ${step.name} moves forward`).toBeGreaterThan(step.skillRange[0])
      for (const material of step.materials) {
        expect(material.quantity, `${profession}: ${material.name} has a real quantity`).toBeGreaterThan(0)
        // A reagent named "item 12345" means the pinned CSV had no name for it, which should not reach a page.
        expect(material.name, `${profession}: ${material.name} resolved to a real name`).not.toMatch(/^item \d+$/)
      }
    }
  }

  /*
   * **A derived number has to admit it is derived.** The model string is rendered above the steps, so
   * the page says how the counts were arrived at rather than letting them read as sourced — the same
   * rule the farming maps follow when they call the route a starting line rather than an optimum.
   */
  expect(craftingPathModel).toMatch(/computed, not sourced/)
  expect(craftingPathModel).toMatch(/grey/)
})

type ExpandedMaterial = {
  name: string
  quantity: number
  craftedFrom?: { name: string; quantity: number }[]
}
const craftingPathsAll = craftingPathFile.paths as unknown as Record<
  string,
  {
    spellId: number
    name: string
    vendorCopper?: number
    materials: (ExpandedMaterial & { vendorOnly?: boolean; unitCopper?: number })[]
  }[]
>

test('a step says what its intermediates cost, without telling you to craft a world drop', () => {
  /*
   * **26% of step reagents are things the same profession can make**, and a shopping list that stops
   * at "39 Bolt of Linen Cloth" is one level too shallow: nobody farms bolts. The expansion flattens
   * to what the profession cannot craft, which is what you actually take to the auction house.
   *
   * **It is offered, never substituted.** Alchemy's "31 Primal Air" is a world drop that merely
   * happens to be transmutable, and swapping in the transmute would be worse advice than saying
   * nothing. Only the player knows which they have, so both numbers are shown.
   */
  const withExpansion = Object.values(craftingPathsAll)
    .flat()
    .flatMap((step) => step.materials)
    .filter((material) => material.craftedFrom)

  expect(withExpansion.length, 'a quarter of reagents are intermediates').toBeGreaterThan(50)

  /*
   * **A transmute never sources an expansion**, and this is the assertion that pins it. Alchemy's
   * Earth-to-Life and Life-to-Earth form a ring, so blocking the self-referential chain only made the
   * next recipe in the ring answer instead: the list read "23 Essence of Earth <- 23 Essence of
   * Water". True, and useless — both are world drops of the same tier, so nothing is reduced. These
   * reagents must stand alone.
   */
  const lateral = (craftingPathsAll.Alchemy ?? [])
    .flatMap((step) => step.materials)
    .filter((material) => /^(Essence of|Primal )/.test(material.name) && material.craftedFrom)
  expect(lateral.map((material) => material.name), 'transmutable drops expand to nothing').toEqual([])

  for (const material of withExpansion) {
    expect(material.quantity, 'the reagent keeps its own quantity').toBeGreaterThan(0)
    expect(material.craftedFrom!.length, `${material.name} expands to something`).toBeGreaterThan(0)
    for (const leaf of material.craftedFrom!) {
      expect(leaf.quantity, `${leaf.name} has a real quantity`).toBeGreaterThan(0)
      expect(leaf.name, 'a leaf never repeats its own parent').not.toBe(material.name)
    }
    // Flattened, not a tree: each base material appears once with its total.
    const names = material.craftedFrom!.map((leaf) => leaf.name)
    expect(new Set(names).size, `${material.name} folds duplicates together`).toBe(names.length)
  }

  /*
   * **The arithmetic, pinned on a case anyone can check.** Bolt of Linen Cloth is two Linen Cloth,
   * so a step needing 39 bolts needs 78 cloth — the same 1:2 ratio published guides quote, arrived
   * at here from the reagent list rather than copied from them.
   */
  const bolts = craftingPathsAll.Tailoring.flatMap((step) => step.materials).find(
    (material) => material.name === 'Bolt of Linen Cloth' && material.craftedFrom,
  )!
  const linen = bolts.craftedFrom!.find((leaf) => leaf.name === 'Linen Cloth')!
  expect(linen.quantity).toBe(bolts.quantity * 2)

  /*
   * **Depth is real and worth having.** Dark Leather Gloves genuinely consumes Fine Leather Gloves,
   * which is leather, which is scraps — so the expansion reaches past one level to the things you
   * gather. A single-level version would have stopped at "26 Fine Leather Gloves" and helped nobody.
   */
  const gloves = craftingPathsAll.Leatherworking.flatMap((step) => step.materials).find(
    (material) => material.name === 'Fine Leather Gloves' && material.craftedFrom,
  )
  expect(gloves, 'the deep Leatherworking case still resolves').toBeDefined()
  expect(gloves!.craftedFrom!.some((leaf) => leaf.name === 'Ruined Leather Scraps')).toBe(true)
})

test('an unverified drop source and an invented stat block are different admissions', () => {
  /*
   * **These two were one field, and conflating them failed in both directions at once.**
   *
   * `itemCatalogue.ts` takes everything mechanical from the ingest and layers the curated entry's
   * provenance on top — `needsVerification` among it, via `PROVENANCE_FIELDS`. So the flag means "we
   * are not sure where this drops", and says nothing about the stats.
   *
   * The upgrade finder read it as "the stats are estimated" when labelling a comparison. That
   * over-warned on **141** items whose stats are fully sourced, which is merely noisy — and stayed
   * silent on **25** whose stats were invented, which is not. Those 25 are `unmatchedCurated` rows,
   * the entries this catalogue's own comment calls the least trustworthy in the project, and they
   * carry no provenance flag, so the app reported a comparison against made-up numbers as "sourced".
   */
  const sourcedIds = new Set<number>()
  for (const raw of rawCatalogueJson.items) if (raw.wowItemId) sourcedIds.add(raw.wowItemId)
  for (const raw of rawSupplementJson.items) if (raw.wowItemId) sourcedIds.add(raw.wowItemId)

  const noIngestedCounterpart = allItems.filter(
    (item) => item.wowItemId === undefined || !sourcedIds.has(item.wowItemId),
  )
  const marked = allItems.filter((item) => item.statsEstimated)

  expect(marked.length, 'every item with no ingested counterpart is marked').toBe(noIngestedCounterpart.length)
  expect(marked.every((item) => item.statsEstimated === true)).toBe(true)
  for (const item of noIngestedCounterpart) {
    expect(item.statsEstimated, `${item.name} has no source for its stats and must say so`).toBe(true)
  }

  /*
   * **The two flags must stay independent**, because that independence is the whole finding. Most
   * items with unconfirmed provenance have sourced stats, and most items with invented stats have no
   * provenance flag. A change that made one imply the other would put the bug back.
   */
  const flaggedProvenance = allItems.filter((item) => item.needsVerification)
  const provenanceButSourced = flaggedProvenance.filter((item) => !item.statsEstimated)
  const inventedButUnflagged = marked.filter((item) => !item.needsVerification)

  /*
   * **Independence, asserted without leaning on the size of either population.** An earlier version
   * required more than ten items with invented stats and no provenance flag, which asserted that the
   * bug still existed: deleting the 23 placeholder entries took that count to two and failed it. What
   * matters is that neither flag implies the other, in both directions, whatever the counts become.
   */
  expect(provenanceButSourced.length, 'unconfirmed drop source, sourced stats').toBeGreaterThan(100)
  expect(inventedButUnflagged.length, 'unsourced stats can carry no provenance flag').toBeGreaterThan(0)
  expect(
    flaggedProvenance.some((item) => item.statsEstimated) || marked.some((item) => item.needsVerification),
    'the two are allowed to overlap, but neither is a subset of the other',
  ).toBe(false)

  /*
   * And an item whose stats came from the ingest is never marked, however unsure the drop data is.
   * This is the assertion that would fail if the flags were merged back together.
   */
  for (const item of allItems) {
    if (item.wowItemId !== undefined && sourcedIds.has(item.wowItemId)) {
      expect(item.statsEstimated, `${item.name} has ingested stats and must not claim otherwise`).toBeUndefined()
    }
  }
})

test('a BiS slot with one option is the guide being definitive, not a truncated ingest', () => {
  /*
   * **"BiS lists are thin" has been on the roadmap as remaining work, and it is not a gap.**
   *
   * 37 of the 402 ranked slots offer a single item. Every one of them carries a *definitive*
   * qualifier — "BiS", "Best", "Best OH" — which is the guide saying this slot is settled, not the
   * ingest losing rows. Measured rather than assumed, because the alternative reading (we dropped
   * alternatives) would look identical from a count.
   *
   * The distinction is worth a permanent guard, since a future ingest that truncated a slot would
   * restore exactly the ambiguity this test removes.
   */
  const qualifierOf = (entry: { notes?: string }) => (entry.notes ?? '').split(' — ')[0].trim()

  const slotsOf = (list: (typeof bisLists)[number]) => {
    const bySlot = new Map<string, typeof list.entries[number][]>()
    for (const entry of list.entries) bySlot.set(entry.slot, [...(bySlot.get(entry.slot) ?? []), entry])
    return bySlot
  }

  const singles: { where: string; qualifier: string }[] = []
  for (const list of bisLists) {
    for (const [slot, entries] of slotsOf(list)) {
      if (entries.length === 1) {
        singles.push({ where: `${list.className} ${list.spec} ${slot}`, qualifier: qualifierOf(entries[0]) })
      }
    }
  }

  expect(singles.length, 'a thin tail exists and is small').toBeLessThan(60)

  /*
   * **A lone entry may never be provisional.** "Best Until Tier 5" promises something better in the
   * same slot; if that is the only row, the successor was lost on the way in. This is the assertion
   * that tells a truncated ingest apart from a settled slot.
   */
  const provisionalAndAlone = singles.filter((entry) => /until|optional|alternative/i.test(entry.qualifier))
  expect(provisionalAndAlone, 'no slot is left holding only a stopgap').toEqual([])

  /*
   * And the same rule across every slot, not just the single-entry ones: an entry that calls itself a
   * stopgap must have a better-ranked sibling to be a stopgap *for*. Eleven entries say "…Until…"
   * today and all eleven do.
   */
  const orphanedStopgaps: string[] = []
  for (const list of bisLists) {
    for (const [slot, entries] of slotsOf(list)) {
      for (const entry of entries) {
        if (!/until/i.test(qualifierOf(entry))) continue
        if (!entries.some((other) => other.rank < entry.rank)) {
          orphanedStopgaps.push(`${list.className} ${list.spec} ${slot}: "${qualifierOf(entry)}"`)
        }
      }
    }
  }
  expect(orphanedStopgaps, 'every stopgap has the item it is a stopgap for').toEqual([])
})

test('a vendor staple is bought, a farmed reagent is not, and the metric knows the difference', () => {
  /*
   * **The cost metric used to count one Coarse Thread as equal to one Primal Might.** Thread is ten
   * copper and infinite at a vendor; Primal Might is an evening. `ingest-reagent-sources.mjs` records
   * which reagents a vendor is the *only* source for, and those are excluded from the count that
   * chooses a recipe.
   *
   * **Three simpler discriminators were tried and rejected**, each against known items:
   *
   *   "sold by NPCs" in the page description — true of Linen Cloth and Peacebloom, both farmed.
   *   buyprice > 0                          — same, plus Mote of Air at sixteen silver.
   *   source *contains* 5                   — same again.
   *
   * All three are true of anything a vendor stocks at all, including three-at-a-time limited stock.
   * The rule that holds is `source === [5]` exactly: a vendor is the only way to get it, which is
   * what makes the supply unlimited and the price fixed.
   */
  const materials = Object.values(craftingPathsAll)
    .flat()
    .flatMap((step) => step.materials)

  const vendorNames = new Set(materials.filter((m) => m.vendorOnly).map((m) => m.name))
  const farmedNames = new Set(materials.filter((m) => !m.vendorOnly).map((m) => m.name))

  // The staples, which must be bought.
  for (const staple of ['Coarse Thread', 'Fine Thread']) {
    expect(vendorNames.has(staple), `${staple} is a vendor staple`).toBe(true)
  }

  /*
   * **The false positives, which must not be.** These are the exact items that broke the simpler
   * signals: a vendor does stock them, and they are still farmed goods. If a future change relaxes
   * the rule to "has a vendor", these flip and this fails.
   */
  for (const farmed of ['Linen Cloth', 'Bolt of Linen Cloth']) {
    expect(vendorNames.has(farmed), `${farmed} is farmed, whatever some vendor stocks`).toBe(false)
  }
  expect(farmedNames.size, 'most reagents are farmed').toBeGreaterThan(vendorNames.size)

  // A vendor staple carries a real price; a farmed one carries none, because none is knowable.
  for (const material of materials) {
    if (material.vendorOnly) {
      expect(material.unitCopper, `${material.name} has a vendor price`).toBeGreaterThan(0)
    } else {
      expect(material.unitCopper, `${material.name} must not claim a price`).toBeUndefined()
    }
  }

  /*
   * And the step's vendor bill is the sum of its own parts — an internal check, since the total is
   * computed separately from the per-material figures and could drift from them.
   */
  for (const step of Object.values(craftingPathsAll).flat()) {
    const expected = step.materials.reduce(
      (sum, m) => sum + (m.vendorOnly ? m.quantity * (m.unitCopper ?? 0) : 0),
      0,
    )
    expect(step.vendorCopper ?? 0, `${step.name} totals its own vendor materials`).toBe(expected)
  }
})

test('a levelling path names things you end up holding', () => {
  /*
   * **Discounting vendor staples had one degenerate consequence, and this is the guard against it.**
   *
   * Basic Campfire consumes a single vendor-bought Simple Wood and produces nothing at all. With
   * vendor reagents excluded from the cost its farmed price was zero, so it beat every real recipe
   * and took 42 skill points: the Cooking path read "make 217 campfires for 82 gold". True, useless,
   * and stated with total confidence.
   *
   * A path headed "what to craft" should name things you end up holding, so a recipe that creates
   * nothing is not eligible — **except in Enchanting**, the one TBC profession whose product is not
   * an item. Excluding enchants there would leave an enchanter no way to level at all.
   */
  const producing = (profession: string, step: { spellId: number }) =>
    professionRecipes.professions[profession]?.find((r) => r.spellId === step.spellId)?.creates !== undefined

  const offenders: string[] = []
  for (const [profession, steps] of Object.entries(craftingPathsAll)) {
    if (profession === 'Enchanting') continue
    for (const step of steps) {
      if (!producing(profession, step)) offenders.push(`${profession}: ${step.name}`)
    }
  }
  expect(offenders, 'every step outside Enchanting produces an item').toEqual([])

  // Enchanting is the exception, and it is a real one rather than an untested escape hatch.
  const enchantSteps = craftingPathsAll.Enchanting ?? []
  expect(enchantSteps.some((step) => !producing('Enchanting', step)), 'enchants still level enchanting').toBe(true)
})

test('a recipe a trainer teaches is labelled trainer-taught, and one you loot or buy is not', () => {
  /*
   * Until 2026-10-12 the path read Wowhead's source code 2 as "taught by a trainer". It is a drop:
   * every recipe with code 6 has a training cost and only 45 of the 604 with code 2 do, and most
   * recipes a trainer teaches carry no code at all, only the cost. So 152 of 198 steps said "Recipe
   * found elsewhere" — Linen Bandage and Lesser Healing Potion among them — while Sniper Scope, a
   * drop, said "Trainer-taught", and ties went to the drop.
   */
  const recipe = (profession: string, spellId: number) =>
    (professionRecipes.professions[profession] ?? []).find((r) => r.spellId === spellId) as
      | { trainingCost?: number; source?: number[]; learnedAt: number }
      | undefined
  const step = (profession: string, name: string) => craftingPathFor(profession as Profession).find((s) => s.name === name)

  // A training cost is charged only by a trainer, so every step whose recipe has one says so.
  for (const [profession, steps] of Object.entries(craftingPathsAll)) {
    for (const s of steps) {
      const r = recipe(profession, s.spellId)
      if (r?.trainingCost) expect(craftingPathFor(profession as Profession).find((x) => x.spellId === s.spellId)?.trainerTaught, `${profession}: ${s.name}`).toBe(true)
    }
  }

  // The starters you learn with the profession, and plain trainer recipes.
  expect(step('Blacksmithing', 'Rough Sharpening Stone')?.trainerTaught).toBe(true)
  expect(step('First Aid', 'Linen Bandage')?.trainerTaught).toBe(true)
  expect(step('Alchemy', 'Lesser Healing Potion')?.trainerTaught).toBe(true)
  // A drop and a reputation-vendor recipe are not.
  expect(step('Engineering', 'Sniper Scope')?.trainerTaught).toBe(false)
  expect(step('Leatherworking', 'Drums of Battle')?.trainerTaught).toBe(false)
})

test('the numbers the hand-written docs quote are the numbers the data holds', () => {
  /*
   * **This repo's named recurring failure is prose that was true when written.** The Decision Log
   * calls it out, the handoff has a table of four simulator self-descriptions that all went false in
   * one sitting, and three more were found in a single week: an icon count, a BiS entry count and a
   * catalogue size, every one of them stale because a commit changed the data and not the sentence.
   *
   * A number in a hand-written document cannot defend itself, so this defends it. Each row ties a
   * sentence to the measurement it claims, and adding a claim means adding a row — which is the point:
   * the cost of writing a number into prose should include the cost of keeping it true.
   *
   * Generated documents do not need this. `Roadmap Board` derives its counts, which is strictly
   * better, and is why nothing from the brain appears below.
   */
  /*
   * **Whitespace is normalised before matching, and that is not tidiness.** Prose gets reflowed — a
   * sentence moves across a line break and every multi-line pattern stops matching, failing this
   * test for a change that altered no claim at all. Collapsing runs of whitespace makes a claim
   * depend on its words rather than on where the paragraph happened to wrap.
   */
  const read = (file: string) =>
    readFileSync(resolve(process.cwd(), file), 'utf8').replace(/\s+/g, ' ')
  const parse = (text: string) => Number(text.replace(/,/g, ''))

  const iconCount = readdirSync(resolve(process.cwd(), 'public/icons')).length
  const iconBytes = readdirSync(resolve(process.cwd(), 'public/icons')).reduce(
    (sum, file) => sum + statSync(resolve(process.cwd(), 'public/icons', file)).size,
    0,
  )
  const bisEntries = bisLists.reduce((total, list) => total + list.entries.length, 0)
  const withWowId = allItems.filter((item) => item.wowItemId !== undefined).length

  // The source-planning figures. These are the numbers that justify the feature, so they are the
  // ones most worth pinning — a regression in the parse reads as a percentage quietly falling.
  const rankedEntries = bisLists.flatMap((list) => list.entries)
  const acquisitions = rankedEntries.map((entry) => resolveAcquisition(entry, getItemById(entry.itemId)))
  const recommendedItems = new Set(rankedEntries.map((entry) => entry.itemId)).size
  const locatedItems = new Set(
    rankedEntries
      .filter((_, index) => {
        const found = acquisitions[index]
        return !!(found.instance || found.craftedBy || found.vendor || found.reputation)
      })
      .map((entry) => entry.itemId),
  ).size
  const rowsNamingAnEncounter = acquisitions.filter((found) => found.boss).length

  /*
   * The raid picker's width cap is a derived number wearing a constant's clothes: it is the width of
   * the *narrowest* raid panel, so that two cards to a row are each served at 1:1 on a 2x display.
   * Both the CSS and the handoff say so in prose, and the day someone drops a better Serpentshrine
   * file in, that sentence becomes false and the cap becomes free to rise — which is exactly the
   * moment they need telling. The runtime guard below covers the invariant; this covers the claim.
   */
  const narrowestRaidPanel = Math.min(
    ...readdirSync(resolve(process.cwd(), 'public/raids'))
      .filter((file) => file.endsWith('.jpg'))
      .map((file) => {
        const bytes = readFileSync(resolve(process.cwd(), 'public/raids', file))
        for (let at = 2; at < bytes.length - 8; ) {
          if (bytes[at] !== 0xff) {
            at += 1
            continue
          }
          const marker = bytes[at + 1]
          const startOfFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
          if (startOfFrame) return bytes.readUInt16BE(at + 7)
          at += 2 + bytes.readUInt16BE(at + 2)
        }
        throw new Error(`${file} is not a JPEG this can read`)
      }),
  )

  const claims: { where: string; pattern: RegExp; actual: number; tolerance?: number }[] = [
    {
      where: 'features.md: recommended items with a resolved source',
      pattern: /\*\*([\d,]+) of the [\d,]+ recommended items/,
      actual: locatedItems,
    },
    {
      where: 'features.md: recommended items in total',
      pattern: /\*\*[\d,]+ of the ([\d,]+) recommended items/,
      actual: recommendedItems,
    },
    {
      where: 'features.md: share of recommended items located',
      pattern: /\*\*[\d,]+ of the [\d,]+ recommended items \(([\d.]+)%\)\*\*/,
      actual: Number(((100 * locatedItems) / recommendedItems).toFixed(1)),
      tolerance: 0.05,
    },
    {
      where: 'features.md: ranked rows naming an encounter',
      pattern: /and ([\d,]+) of the [\d,]+ rows name an encounter/,
      actual: rowsNamingAnEncounter,
    },
    {
      where: 'features.md: vendored icon count',
      pattern: /`public\/icons\/` \(([\d,]+) files/,
      actual: iconCount,
    },
    {
      where: 'features.md: vendored icon size in MB',
      pattern: /`public\/icons\/` \([\d,]+ files, ([\d.]+) MB\)/,
      actual: Number((iconBytes / 1024 / 1024).toFixed(1)),
      // Rounded to one decimal in prose, so a tenth either way is the same claim.
      tolerance: 0.05,
    },
    {
      where: 'features.md: gathering nodes',
      pattern: /([\d,]+) gathering nodes/,
      actual: gatheringNodes.length,
    },
    {
      where: 'features.md: spawn coordinates',
      pattern: /([\d,]+) real spawn coordinates/,
      actual: gatheringNodes.reduce(
        (total, node) => total + node.zones.reduce((sum, zone) => sum + zone.coords.length, 0),
        0,
      ),
    },
  ]

  const roadmapClaims: typeof claims = [
    { where: 'ROADMAP: BiS ranked entries', pattern: /There are now \*\*([\d,]+) entries\*\*/, actual: bisEntries },
    { where: 'ROADMAP: catalogue size', pattern: /- \*\*Items\*\* — ([\d,]+),/, actual: allItems.length },
    {
      where: 'ROADMAP: share of items with a real id',
      pattern: /- \*\*Items\*\* — [\d,]+, of which ([\d.]+)% carry a real WoW item ID/,
      actual: Number(((100 * withWowId) / allItems.length).toFixed(0)),
      tolerance: 0.5,
    },
    { where: 'ROADMAP: zone maps vendored', pattern: /([\d,]+) zones vendored/, actual: readdirSync(resolve(process.cwd(), 'public/maps')).length },
  ]

  /*
   * `docs/known-limitations.md` is the file that matters most here and the one that rots worst, because a
   * limitation is a claim about *absence* and nothing fails when an absence quietly fills in. Two of
   * its bullets were false on 2026-09-10: multi-ability rotations still said "only Fury and Arms
   * Warrior" after three more specs gained one, and Feral Attack Power said a single weapon carried
   * it when twenty-six do. Both understated the app — a caveat that undersells is still wrong, and
   * this repo's own rule is that a wrong caveat is worse than none.
   */
  /*
   * **Rotational abilities, not damage sources**, and the difference is the whole reason this row
   * exists. The first version of it counted non-white damage sources and reported 15 — true of
   * sources, false of rotations, because a hunter's pet, a rogue's poison, a paladin's seal and
   * Enhancement's Windfury are attackers and procs rather than buttons anything presses. Widening a
   * definition to make a number larger is the same failure as letting the number go stale.
   */
  const abilitiesPerSpec = new Map<string, number>()
  for (const ability of sampleSignatureAbilities) {
    const key = `${ability.className} ${ability.spec}`
    abilitiesPerSpec.set(key, (abilitiesPerSpec.get(key) ?? 0) + 1)
  }
  const multiAbilitySpecs = [...abilitiesPerSpec.values()].filter((count) => count > 1).length

  const feralWeapons = allItems.filter((item) => (item.stats?.feralAttackPower ?? 0) > 0).length

  const limitationClaims: typeof claims = [
    {
      where: 'known-limitations.md: specs with a multi-ability rotation',
      pattern: /\*\*Multi-ability rotations cover ([\d,]+) specs of 27\*\*/,
      actual: multiAbilitySpecs,
    },
    {
      where: 'known-limitations.md: weapons carrying Feral Attack Power',
      pattern: /\*\*([\d,]+) catalogued weapons now carry a real value\*\*/,
      actual: feralWeapons,
    },
  ]

  /*
   * **Source comments carry numbers too, and they rot the same way.** Four were stale on 2026-09-10,
   * three of them written days earlier by the work that changed the data underneath them: the
   * catalogue's flagged-entry counts moved when 23 invented items were deleted and one was sourced,
   * and the icon mapping moved when crafting artwork was fetched.
   *
   * Only the ones describing *data* are guarded. `BisPanel`'s "281 of 402 slot groups hold exactly
   * four" was stale too and is corrected, but it justifies a UI default rather than stating a fact
   * the app relies on, so pinning it would fail the suite for a change that misleads nobody.
   */
  const flaggedMerged = allItems.filter((item) => item.needsVerification).length
  const iconEntries = Object.keys(iconMap.icons).length
  const distinctIcons = new Set(Object.values(iconMap.icons)).size

  const sourceClaims: typeof claims = [
    {
      where: 'sampleItems.ts: flagged curated entries',
      pattern: /All ([\d,]+) flagged entries match an ingested row/,
      actual: sampleItems.filter((item) => item.needsVerification).length,
    },
    {
      where: 'itemTypes.ts: flagged items with sourced stats',
      pattern: /so all ([\d,]+) items\s+\* carrying this flag have stats that are fully sourced/,
      actual: flaggedMerged,
    },
    { where: 'icons.ts: mapping entries', pattern: /([\d,]+) entries map to [\d,]+ distinct icons/, actual: iconEntries },
    { where: 'icons.ts: distinct icons', pattern: /[\d,]+ entries map to ([\d,]+) distinct icons/, actual: distinctIcons },
  ]

  const handoffClaims: typeof claims = [
    {
      where: 'HANDOFF: raid picker cap equals the narrowest raid panel',
      pattern: /Picker width \| the whole panel \| `min\(100%, ([\d,]+)px\)`, centred \|/,
      actual: narrowestRaidPanel,
    },
  ]

  const features = read('docs/features.md')
  const roadmap = read('docs/ROADMAP.md')
  const handoff = read('docs/dev-log/HANDOFF.md')
  const limitations = read('docs/known-limitations.md')
  const sourceComments =
    read('src/domain/gear/sampleItems.ts') +
    ' ' +
    read('src/domain/gear/itemTypes.ts') +
    ' ' +
    read('src/domain/icons/icons.ts')

  const wrong: string[] = []
  for (const [text, rows] of [
    [features, claims],
    [roadmap, roadmapClaims],
    [handoff, handoffClaims],
    [limitations, limitationClaims],
    [sourceComments, sourceClaims],
  ] as const) {
    for (const claim of rows) {
      const found = claim.pattern.exec(text)
      // A claim that vanished is as much a problem as one that drifted: the row and the sentence
      // are meant to move together, so a missing match means one of them was edited alone.
      if (!found) {
        wrong.push(`${claim.where}: sentence no longer matches its pattern`)
        continue
      }
      const quoted = parse(found[1])
      const ok = Math.abs(quoted - claim.actual) <= (claim.tolerance ?? 0)
      if (!ok) wrong.push(`${claim.where}: prose says ${quoted}, data says ${claim.actual}`)
    }
  }

  expect(wrong, 'every quoted figure matches what the data actually holds').toEqual([])
})

test('every profession has vendored artwork and a guide to send you to', async () => {
  /*
   * The Professions tab was the one screen in the app with no artwork on it at all — thirteen text
   * buttons — which is what made it read as unfinished beside the raid and gear tabs.
   *
   * Two halves, and both can fail silently. An icon *name* that maps to no vendored file renders an
   * empty box rather than an error, which is the same failure the item icons already guard against.
   * And the guide URLs are recorded per profession rather than built from the name, because
   * wow-professions.com's own paths are inconsistent — some end `-tbc-classic`, others
   * `-burning-crusade-classic` — so a constructed URL would 404 for about half of them.
   */
  const missingArtwork: string[] = []
  const wrongHost: string[] = []

  for (const profession of allProfessions) {
    const profile = getProfessionProfile(profession)
    expect(profile, `${profession} has a profile`).toBeDefined()

    if (!existsSync(resolve(process.cwd(), 'public/icons', `${profile!.icon}.jpg`))) {
      missingArtwork.push(`${profession} -> ${profile!.icon}.jpg`)
    }
    for (const url of [profile!.guideUrl, profile!.specializationUrl].filter(Boolean)) {
      if (!url!.startsWith('https://www.wow-professions.com/')) wrongHost.push(`${profession} -> ${url}`)
    }
  }

  expect(missingArtwork, 'every profession icon is vendored on disk').toEqual([])
  expect(wrongHost, 'guides are links out, not content copied in').toEqual([])

  /*
   * The five with specializations in TBC. Named rather than counted, because "5 have one" would pass
   * just as well if the wrong five did — and Jewelcrafting is the one most likely to be added by
   * mistake, since it is a TBC profession that sounds like it should have them.
   */
  const withSpecializations = allProfessions.filter((profession) => getProfessionProfile(profession)?.specializationUrl)
  expect([...withSpecializations].sort()).toEqual(['Alchemy', 'Blacksmithing', 'Engineering', 'Leatherworking', 'Tailoring'])
})

test('raid coverage counts who could cast a buff, not what will be up at once', async ({ page }) => {
  /*
   * **This test asserts the opposite of what four tests here used to assert, on purpose.**
   *
   * Coverage capped every exclusive group: one Paladin covered one Greater Blessing, one Shaman one
   * air totem, one Warrior one shout. That is what a raid actually gets, and those caps were right
   * about the game. The owner asked on 2026-09-12 for this screen to follow Wowhead's
   * raid-composition tool instead, and Wowhead counts a lone Holy Paladin as providing all six
   * Blessings at 1 each — checked against the live page, not assumed. So the cap is gone and the
   * per-seat assignment pickers that existed to resolve it went with it.
   *
   * What that costs is real: a thin roster now reads better here than it will play. The cost is paid
   * by saying so on the screen rather than by hiding it, and the last assertion below is what keeps
   * that sentence from quietly disappearing later.
   *
   * `buffExclusivity.ts` still holds the sourced constraint and is still tested — the game rule did
   * not stop being true, this screen stopped applying it.
   */
  const oneOfEach = (className: TbcClass, spec: TbcSpec) => {
    let roster = emptyRoster(25)
    roster = addToGroup(roster, 0, { className, spec })
    return computeCoverage(roster)
  }

  const coveredIds = (section: { covered: readonly { entry: { id: string } }[] }) =>
    section.covered.map((row) => row.entry.id)

  // One Paladin, every Greater Blessing. In the game they hold exactly one.
  const paladin = oneOfEach('Paladin', 'Holy')
  const blessings = coveredIds(paladin.raidWide).filter((id) => id.startsWith('blessing-of-'))
  expect(blessings.length, 'one Paladin lights up every Greater Blessing').toBeGreaterThan(3)

  // One Shaman, both of its spec's air totems — the case a previous test pinned the other way round.
  // Since 2026-10-09 totems come from the spec that runs them: an Enhancement Shaman twists Windfury
  // and Grace of Air, and Wrath of Air belongs to the Elemental.
  const shaman = oneOfEach('Shaman', 'Enhancement')
  const airTotems = coveredIds(shaman.partyScoped).filter((id) => ['windfury-totem', 'grace-of-air-totem', 'wrath-of-air-totem'].includes(id))
  expect(airTotems.sort(), 'one Enhancement Shaman lists both of its air totems').toEqual(['grace-of-air-totem', 'windfury-totem'])

  // One Warrior, both shouts.
  const warrior = oneOfEach('Warrior', 'Fury')
  const shouts = coveredIds(warrior.partyScoped).filter((id) => id.includes('shout'))
  expect(shouts.sort(), 'one Warrior lists both shouts').toEqual(['battle-shout', 'commanding-shout'])

  /*
   * And the group row agrees with the raid-wide list. These are computed by different code paths —
   * `coverageForGroup` and `sectionFor` — and they disagreed once before, when one applied the cap
   * and the other did not: a lone Fury Warrior showed both shouts in the group row and one in the
   * checklist. Same model or it is the same bug again.
   */
  const groupShouts = warrior.groups[0].partyBuffs.map((buff) => buff.id).filter((id) => id.includes('shout'))
  expect(groupShouts.sort(), 'the group row counts the same way the checklist does').toEqual(shouts.sort())

  /*
   * The caveat has to be on the screen. Without it the app states, in its own voice, that a roster is
   * covered when it is not — which is the one thing this project says it will never do.
   */
  await openApp(page, 'raidcomp')
  const note = page.getByTestId('raidcomp-counting-note')
  await expect(note).toBeVisible()
  await expect(note).toContainText(/could cast/i)
  await expect(note).toContainText(/not what will be up/i)

  // Nothing is assignable any more, which is what the owner asked for.
  await page.getByTestId('raidcomp-add-paladin-holy').click()
  await expect(page.locator('[data-testid^="raidcomp-assign-"]')).toHaveCount(0)
})


test('hovering a party buff says what it does, not just what it is called', async ({ page }) => {
  /*
   * The row under each group was unlabelled icons with the name in a browser `title` — which appears
   * after a delay, cannot be reached by keyboard, and says the name and nothing else. It is the
   * surface a raid leader scans to check coverage, so it has to answer what a buff *does*.
   *
   * Driven by focus rather than hover, which also proves the keyboard path: an icon row nobody can
   * tab through is a row of secrets.
   */
  await openApp(page, 'raidcomp')

  await page.getByTestId('raidcomp-add-warrior-fury').click()

  const battleShout = page.getByTestId('raidcomp-buff-battle-shout').first()
  await expect(battleShout).toBeVisible()

  const card = battleShout.locator('.raidcomp-buff-card')
  await expect(card, 'the card stays out of the way until asked for').toBeHidden()

  await battleShout.focus()
  await expect(card).toBeVisible()
  await expect(card).toContainText('Battle Shout')
  await expect(card).toContainText('Warrior')
  await expect(card, 'the effect is the same number the stat totals use').toContainText('+306 Attack Power')
})

test('a party buff whose value is a multiplier would have no effect line, and none exists', async () => {
  /*
   * The buff card describes flat stats only. That is safe precisely because of this: the one buff in
   * TBC whose whole value is a *multiplier* — Greater Blessing of Kings, +10% to every attribute — is
   * raid-scoped, so it never appears in the party row.
   *
   * A percentage describer was written for the card first and could not fire, which is the "module
   * nothing renders" this repo has shipped three times. It was deleted rather than left in reach of
   * nothing — and this is what stops that decision quietly becoming wrong: if a party-scoped buff
   * ever gains a multiplier, it would render with a blank effect and this fails instead.
   */
  const partyScopedWithMultipliers = sampleBuffs
    .filter((buff) => getBuffScope(buff.id) === 'Party')
    .filter((buff) => buff.statMultipliers && Object.keys(buff.statMultipliers).length > 0)
    .map((buff) => buff.name)

  expect(partyScopedWithMultipliers, 'no party-scoped buff is described by a multiplier alone').toEqual([])

  // And the falsification: the multiplier buff does exist, it is simply not party-scoped.
  const kings = sampleBuffs.find((buff) => buff.id === 'blessing-of-kings')
  expect(kings?.statMultipliers, 'Kings is still a multiplier buff').toBeTruthy()
  expect(getBuffScope('blessing-of-kings'), 'and is still raid-scoped').toBe('Raid')
})

test('the raid date and time are pickers, and the time carries a zone', async ({ page }) => {
  /*
   * These were free text — "Tue 12 Aug", "this Saturday" and "8/12" were all valid. Defensible for a
   * field nobody should be forced to fill, and poor for the field everybody fills the same way.
   *
   * The zone matters more than it looks: a start time is ambiguous the moment the chart leaves the
   * room, which is exactly what exporting a PNG is for.
   */
  await openApp(page, 'raidcomp')

  await expect(page.getByTestId('raidcomp-meta-date')).toHaveAttribute('type', 'date')
  await expect(page.getByTestId('raidcomp-meta-time')).toHaveAttribute('type', 'time')

  const timezone = page.getByTestId('raidcomp-meta-timezone')
  const chosen = await timezone.inputValue()
  const local = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  expect(chosen, 'defaults to the reader\'s own zone rather than asking').toBe(local)

  // And it survives a round trip through storage, which is where this app has lost fields before.
  // The fields are folded away under the export's details since port step 5.
  await page.getByText('Raid details for the exported chart').click()
  await page.getByTestId('raidcomp-meta-date').fill('2026-08-25')
  await timezone.selectOption('UTC')
  await page.reload()
  await page.getByTestId('section-raidcomp').click()

  await expect(page.getByTestId('raidcomp-meta-date')).toHaveValue('2026-08-25')
  await expect(page.getByTestId('raidcomp-meta-timezone'), 'the zone is carried through the validator').toHaveValue('UTC')
})

test('an ISO raid date is written out long, and never a day early', async () => {
  /*
   * The exported chart shows the date to people, and nobody says "the raid is on 2026-08-25".
   *
   * The trap this pins is real and silent: `new Date('2026-08-25')` is **midnight UTC**, so formatting
   * it in any negative-offset zone gives the day *before*. A raid in Chicago would have been
   * advertised on the 24th for a chart made on the 25th — right for the author, wrong for half the
   * readers, and impossible to notice from the code.
   */
  expect(formatRaidDate('2026-08-25')).toBe('Tue, 25 Aug 2026')

  // The falsification: the naive parse really does slip a day, so the UTC handling is load-bearing.
  const naive = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Chicago',
  }).format(new Date('2026-08-25'))
  expect(naive, 'which is why the date is parsed and formatted as UTC').toBe('Mon, 24 Aug 2026')

  // Free text from a roster saved before the picker existed is passed through rather than lost.
  expect(formatRaidDate('this Saturday')).toBe('this Saturday')
  expect(formatRaidDate(undefined)).toBeUndefined()
})

test('every seatable build has vendored artwork, so an exported chart is never half-iconed', async () => {
  /*
   * The exported PNG now draws each seat's spec icon and colours the name by class, replacing a 3px
   * role stripe. The stripe was legible but abstract — it asked the reader to know that teal meant
   * healer — where class colour is the one convention every WoW player reads without being told.
   *
   * The failure this guards is quiet by construction: `drawImage` draws nothing for an image that
   * failed to load, and `loadSeatIcons` resolves a failed load rather than rejecting, because one
   * missing icon should cost that seat its artwork rather than cost the raid leader their chart. So
   * a missing file produces a chart that looks *finished* and is missing a row's icon.
   */
  const missing: string[] = []

  for (const { className, builds } of raidBuildsByClass) {
    for (const build of builds) {
      if (!build.icon) {
        missing.push(`${className} ${build.label}: no icon name at all`)
        continue
      }
      if (!existsSync(resolve(process.cwd(), 'public/icons', `${build.icon}.jpg`))) {
        missing.push(`${className} ${build.label} -> ${build.icon}.jpg`)
      }
    }
  }

  expect(missing, 'every build a seat can hold has artwork on disk').toEqual([])

  // Non-vacuous: these are the 29 builds the picker offers, not an empty list.
  const total = raidBuildsByClass.reduce((count, entry) => count + entry.builds.length, 0)
  expect(total, 'all 29 raid builds were checked').toBe(29)
})

test('a buff that comes from a talent comes from one spec', async () => {
  /*
   * Four of these were attributed to the whole class, so a roster of three Hunters read as bringing
   * Trueshot Aura whatever they had specced. Each is a talent, and the repo's own ingested talent
   * trees are what say which — checked there rather than recalled.
   *
   * Expose Weakness was not in the data at all, which mattered more than the others: it is the reason
   * a raid brings a Survival Hunter, and that spec's own estimate note already said its personal
   * damage is not the point.
   */
  const providerOf = (name: string) => {
    const entry = [...sampleBuffs, ...sampleTargetDebuffs].find((candidate) => candidate.name === name)
    return entry ? { className: entry.providedByClass, spec: entry.providedBySpec } : undefined
  }

  expect(providerOf('Trueshot Aura')).toEqual({ className: 'Hunter', spec: 'Marksmanship' })
  expect(providerOf('Ferocious Inspiration')).toEqual({ className: 'Hunter', spec: 'Beast Mastery' })
  expect(providerOf('Expose Weakness')).toEqual({ className: 'Hunter', spec: 'Survival' })
  expect(providerOf('Power Infusion')).toEqual({ className: 'Priest', spec: 'Discipline' })
  expect(providerOf('Improved Seal of the Crusader')).toEqual({ className: 'Paladin', spec: 'Retribution' })
  expect(providerOf('Improved Faerie Fire')).toEqual({ className: 'Druid', spec: 'Balance' })

  // And the other half of that split: the base spell every Druid is taught stays unrestricted.
  expect(providerOf('Faerie Fire')).toEqual({ className: 'Druid', spec: undefined })

  /*
   * And the check that keeps this honest as the data grows: every spec-restricted entry must name a
   * spec its class actually has. A typo here would silently make the buff unprovidable by anyone,
   * which reads as "nobody brought it" rather than as a broken row.
   */
  const impossible = [...sampleBuffs, ...sampleTargetDebuffs]
    .filter((entry) => entry.providedBySpec)
    .filter((entry) => !getClassDefinition(entry.providedByClass!)?.specs.includes(entry.providedBySpec!))
    .map((entry) => `${entry.name}: ${entry.providedByClass} has no ${entry.providedBySpec}`)

  expect(impossible, 'every restricted buff names a real spec of its class').toEqual([])
})


/**
 * Every image the app paints, measured against the file it comes from.
 *
 * Returns one row per painted image: `<img>` elements and every `background-image`, including the
 * ones on `::before` and `::after`, where this app keeps most of its artwork. `scale` is how much
 * the browser had to stretch the file to fill the box — above 1 it is inventing pixels.
 */
async function paintedImages(page: Page) {
  return page.evaluate(async () => {
    const measure = (url: string) =>
      new Promise<{ width: number; height: number } | null>((done) => {
        const image = new Image()
        image.onload = () => done({ width: image.naturalWidth, height: image.naturalHeight })
        image.onerror = () => done(null)
        image.src = url
      })

    const name = (el: Element) => {
      const classes = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''
      return el.tagName.toLowerCase() + (classes ? `.${classes}` : '')
    }

    type Row = { what: string; src: string; box: [number, number]; nat: [number, number] | null; scale: number | null }
    const rows: Row[] = []

    for (const img of document.querySelectorAll('img')) {
      const box = img.getBoundingClientRect()
      if (!box.width || !box.height) continue
      /*
       * An image that has not finished loading cannot be judged either way, and nearly every icon in
       * this app is `loading="lazy"`. The first version of this reported four perfectly good Karazhan
       * icons as undecodable because they were below the fold — so "not loaded" is skipped, and only
       * `complete` with no intrinsic size is a real failure.
       */
      if (!img.complete) continue
      rows.push({
        what: name(img),
        src: (img.currentSrc || img.src).replace(location.origin, ''),
        box: [box.width, box.height],
        nat: img.naturalWidth ? [img.naturalWidth, img.naturalHeight] : null,
        scale: img.naturalWidth ? Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight) : null,
      })
    }

    for (const el of document.querySelectorAll('*')) {
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height) continue
      for (const pseudo of [null, '::before', '::after']) {
        const style = getComputedStyle(el, pseudo)
        if (!style.backgroundImage.includes('url(')) continue
        for (const match of style.backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
          const url = match[1]
          // Gradients and inlined data carry no resolution to be magnified past.
          if (url.startsWith('data:')) continue
          const nat = await measure(url)
          rows.push({
            what: name(el) + (pseudo ?? ''),
            src: url.replace(location.origin, ''),
            box: [box.width, box.height],
            nat: nat ? [nat.width, nat.height] : null,
            // `contain` fits the smaller axis; everything else here covers.
            scale: nat
              ? style.backgroundSize === 'contain'
                ? Math.min(box.width / nat.width, box.height / nat.height)
                : Math.max(box.width / nat.width, box.height / nat.height)
              : null,
          })
        }
      }
    }

    return rows
  })
}

test('no image in the app is painted larger than the file it comes from', async ({ page }) => {
  /*
   * **The raid reel taught this, and the lesson was not about raids.** Two of the five boss panels
   * only exist at 1180px, and the picker painted them across 1353 CSS pixels — 2706 on a 2x
   * display. It showed up as two complaints that turned out to be one fact: those raids looked soft
   * beside the three that ship at 1536px, and scrolling the page dropped 24 of 108 frames repainting
   * five magnified images. Nothing in the CSS knew how big the files were, so the cards were sized
   * by the room available — the normal way to lay a page out, and the wrong way when the content is
   * a fixed-resolution asset.
   *
   * So this measures the invariant rather than the constant that currently satisfies it: for every
   * painted image anywhere in the app, the scale between the box and the file. A test pinned to
   * `1180px` would pass while someone reintroduced the magnification by another route — and there
   * were two routes available on that page alone, the width cap and the two-up grid.
   *
   * **The coverage assertions below are not decoration.** The first version of this walked to the
   * first profession card to reach the zone maps. The first card is Alchemy, which is a crafting
   * profession and draws no maps at all, so it reported "nothing magnified" over zero maps — and
   * would have gone on reporting it forever. An audit that cannot say what it looked at cannot say
   * it found nothing, which is this repo's own reachability rule pointed at itself.
   */
  const familyOf = (src: string) => src.match(/\/(raids|maps|icons)\//)?.[1] ?? 'other'

  /*
   * Everything on these pages is `loading="lazy"`, so nothing below the fold exists to be measured
   * until something has scrolled past it. Walking the page start to finish is what turns a handful
   * of visible icons into the whole screen's worth.
   */
  const walkThePage = async () => {
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
        scrollTo(0, y)
        await new Promise((settle) => setTimeout(settle, 60))
      }
      scrollTo(0, 0)
    })
    await page.waitForLoadState('networkidle')
  }

  /** What each screen has to have actually measured before its "nothing magnified" means anything. */
  const screens = [
    /*
     * The boss journal (2026-10-13) replaced the raid picker and the boss cards. Its banner draws a
     * boss's art across the page column, which is the one place in the app a fixed-resolution image is
     * sized by the room available — so this is the screen the rule exists for. Karazhan is the raid
     * with art for ten of its eleven encounters: its rail portraits, the banner and the raid's own art
     * all have to be measured, and Prince Malchezaar's page has a long loot table to check icons on
     * (13 of its drops have catalogued art; the floor sits under that so a catalogue fix cannot trip it).
     */
    {
      name: 'raid journal',
      needs: { icons: 10, raids: 10 },
      open: async () => {
        await openApp(page, 'raids')
        await page.getByTestId('raid-pick-karazhan').click()
        await page.getByTestId('journal-page-prince-malchezaar').click()
        await expect(page.locator('#journal-title')).toHaveText('Prince Malchezaar')
        await walkThePage()
      },
    },
    {
      // 120 images on one screen — every spec in the palette, every seat, and an icon per buff and
      // debuff in both the group rows and the three lists. Nothing was checking any of them.
      name: 'raid composition',
      needs: { icons: 60 },
      open: async () => {
        await openApp(page, 'raidcomp')
        for (const build of ['druid-balance', 'paladin-holy', 'shaman-enhancement', 'warrior-fury', 'priest-shadow']) {
          await page.getByTestId(`raidcomp-add-${build}`).click()
        }
        await walkThePage()
      },
    },
    {
      name: 'gathering route',
      // One map: since port step 3 the profession window shows one range's zone at a time.
      needs: { maps: 1 },
      open: async () => {
        await openApp(page, 'professions')
        // Mining rather than the first card, which is Alchemy and has no maps to draw.
        await page.getByTestId('profession-pick-mining').click()
        await expect(page.locator('img.farming-route-art').first()).toBeVisible()
        await walkThePage()
      },
    },
  ]

  const magnified: string[] = []
  const wrongGaps: string[] = []
  const thin: string[] = []

  for (const screen of screens) {
    await screen.open()
    /*
     * Lazy images can still be arriving after the walk when the machine is busy: in a full suite run
     * the raid journal measured 7 and 8 of its 10 icons twice in a row (2026-10-17 and 18), and 10+ on
     * its own each time. So wait for each family's floor before measuring, rather than measuring a page
     * that is half loaded. A floor never reached still fails below, with the count it got to.
     */
    const reached = async () => {
      const rows = await paintedImages(page)
      return Object.entries(screen.needs).every(
        ([family, least]) => new Set(rows.filter((row) => familyOf(row.src) === family).map((row) => row.src)).size >= least,
      )
    }
    await expect.poll(reached, { timeout: 10_000 }).toBe(true).catch(() => undefined)
    const painted = await paintedImages(page)

    const counted = new Map<string, Set<string>>()
    const missing = new Set<string>()
    for (const row of painted) {
      const family = familyOf(row.src)
      if (!counted.has(family)) counted.set(family, new Set())
      counted.get(family)!.add(row.src)

      if (!row.nat) {
        missing.add(row.src.replace(/^https?:\/\/[^/]+/, ''))
        continue
      }
      // A hair over 1 is subpixel rounding on a box that was sized to the file, not a stretch.
      if (row.scale! > 1.01) {
        magnified.push(
          `${screen.name}: ${row.what} at ${row.scale!.toFixed(2)}x — ` +
            `${Math.round(row.box[0])}x${Math.round(row.box[1])} from ${row.nat[0]}x${row.nat[1]} (${row.src})`,
        )
      }
    }

    for (const [family, least] of Object.entries(screen.needs)) {
      const found = counted.get(family)?.size ?? 0
      if (found < least) thin.push(`${screen.name}: expected at least ${least} ${family} images, measured ${found}`)
    }

    // Exactly the declared gaps, in both directions: a new break appears, and a gap that gets filled
    // fails until its line is removed.
    const declared = [...(screen.missingArt ?? [])].sort()
    const actual = [...missing].sort()
    if (JSON.stringify(declared) !== JSON.stringify(actual)) {
      wrongGaps.push(`${screen.name}: declared missing ${JSON.stringify(declared)}, actually missing ${JSON.stringify(actual)}`)
    }
  }

  expect(thin, 'each screen measured the images it exists to show').toEqual([])
  expect(wrongGaps, 'the only images that fail to load are the ones known to have no art yet').toEqual([])
  expect(magnified, 'no image is drawn larger than its own file').toEqual([])
})

test('the boss journal fits a phone, and still never magnifies its art', async ({ page }) => {
  /*
   * The narrow half of the rule above, kept separate because the failure is a different shape: on a
   * phone the banner is narrow and short, and the risk is the layout (a box wider than the screen),
   * not the scale. Both are asserted.
   */
  await page.setViewportSize({ width: 390, height: 844 })
  await openApp(page, 'raids')
  await page.getByTestId('raid-pick-karazhan').click()
  await page.getByTestId('journal-page-attumen-the-huntsman').click()

  const painted = (await paintedImages(page)).filter((row) => row.src.includes('/raids/'))
  expect(painted.length, 'the banner, the portraits and the raid art are all measured').toBeGreaterThan(3)
  expect(
    painted.filter((row) => !row.nat || row.scale! > 1.01).map((row) => `${row.what} at ${row.scale?.toFixed(2)}x`),
    'no raid art is magnified at 390px',
  ).toEqual([])

  const room = await page.evaluate(() => document.documentElement.clientWidth)
  const banner = await page.locator('.journal-banner').boundingBox()
  expect(banner!.x + banner!.width, 'the banner is no wider than the phone it is on').toBeLessThanOrEqual(room + 1)
})

test('the guide’s source column is parsed rather than left as prose, and never guessed at', () => {
  /*
   * **This data was in the repo the whole time and nothing could ask a question of it.** Every one of
   * the 1,427 ranked rows carries Wowhead's own Source cell — `Drop: (Serpentshrine Cavern)`,
   * `Profession: Tailoring - BoP only`, `Vendor: (41 Badges of Justice)` — and `bisLists` folded it
   * into the free-text `notes` field. A reader could see it; a filter could not. "Which of my BiS
   * pieces drop in SSC" was unanswerable against data that already held the answer, and the panel's
   * own `sourceDetails` had been reading `entry.source` and finding it empty since it was written.
   *
   * So the assertions here are about the *parse*, which is the only new thing. Coverage is pinned
   * because it is the number that justifies the feature, and the unparsed tail is named rather than
   * counted — a count passes when one failure is swapped for another.
   */
  const rawSources: string[] = []
  for (const spec of Object.values(rawRankings.specs) as { slots: Record<string, { source?: string }[]> }[]) {
    for (const rows of Object.values(spec.slots)) {
      for (const row of rows) if (row.source) rawSources.push(row.source.replace(/\s+/g, ' ').trim())
    }
  }
  const distinct = [...new Set(rawSources)].filter(Boolean)
  expect(distinct.length, 'the pinned scrape still holds the source column').toBeGreaterThan(200)

  /*
   * **Every instance name must be one this repo recognises.** `UNCLASSIFIED_INSTANCES` fills as a
   * side effect of parsing, and it is the guard on the spelling map: Wowhead spells Serpentshrine
   * Cavern five wrong ways across the 24 guides and writes Magtheridon's Lair as "Liar", so without
   * normalisation a filter for a raid silently misses a third of its own drops. A guide revision
   * that introduces a new instance lands here rather than in the unknown pile.
   */
  for (const source of distinct) parseRankedSource(source)
  expect([...UNCLASSIFIED_INSTANCES], 'every instance the guides name is recognised').toEqual([])

  /*
   * The tail that yields no type, listed rather than counted so that fixing one and breaking another
   * cannot cancel out. Two kinds live here and both are correct:
   *
   *   * cells that lost their content upstream — a lone dash, a bare `41x`, `Drops from` and nothing
   *     after it;
   *   * rows that say an item drops but never say where — `Drop: Trash Mobs`, `Drop: Chess Event`.
   *
   * The second kind used to be typed `'World Drop'`, inferred from the *absence* of an instance. That
   * was wrong in a way the join then made visible: `Drop: Trash Mobs` is Serpentshrine trash, and the
   * panel rendered it "World Drop · Serpentshrine Cavern" once the loot table supplied the place. An
   * absence is not a claim, so these stay untyped here and `resolveAcquisition` recovers them.
   */
  const untyped = distinct.filter((source) => {
    const parsed = parseRankedSource(source)
    return parsed && !parsed.type
  })
  expect(untyped.sort(), 'nothing is typed from an absence').toEqual(
    [
      ', Shattrath City - 25',
      '25x',
      '41x',
      'Conjured:',
      'Drop from -',
      'Drop:',
      'Drop: -',
      'Drop: Chess Event',
      'Drop: Opera Event -',
      'Drop: Trash Mobs',
      'Drop: Trash Mobs)',
      'Drops from',
      'Trash drop - Mobs',
      'from',
    ].sort(),
  )

  /*
   * **Nothing is forced into a category.** `ItemSource` has an `'Other'` member and this parser must
   * not reach for it to avoid saying "unknown" — the catalogue's own `source` field is documented as
   * absent-means-unknown for exactly this reason, and a wrong classification is worse than a blank
   * one because it sends a player somewhere the item is not.
   */
  const guessed = distinct.filter((source) => parseRankedSource(source)?.type === 'Other')
  expect(guessed, "'Other' is not used as a shrug").toEqual(['Drop: (Brewfest Seasonal Event)'])
})

test('where a BiS item comes from is answered by joining three datasets, and the join is measured', () => {
  /*
   * The guide names an instance, the raid loot tables name an encounter inside one, and the catalogue
   * carries crafting reagents. Each holds part of "where do I get this" and none holds all of it.
   *
   * Coverage is pinned because it is the claim the feature rests on: before the parse, 182 of 557
   * recommended items could say where they came from, because only the hand-curated slice of the
   * catalogue carried provenance. A regression in the parse shows up here as a number falling, which
   * a spot check of one item would never catch.
   */
  const entries = bisLists.flatMap((list) => list.entries)
  const located = entries.filter((entry) => {
    const acquired = resolveAcquisition(entry, getItemById(entry.itemId))
    return !!(acquired.instance || acquired.craftedBy || acquired.vendor || acquired.reputation)
  })

  const distinctItems = new Set(entries.map((entry) => entry.itemId))
  const locatedItems = new Set(located.map((entry) => entry.itemId))
  const share = (100 * locatedItems.size) / distinctItems.size

  expect(share, 'most recommended items can say where they come from').toBeGreaterThan(85)
  expect(locatedItems.size, 'and far more than the catalogue alone ever could').toBeGreaterThan(400)

  /*
   * **A boss is only ever claimed from a real loot table.** An earlier version took whatever text sat
   * beside the instance in the guide's cell, which is usually the tier token the item is exchanged
   * for — so the panel announced that Karazhan drops a boss called "Helm of the Fallen Hero". Every
   * boss this resolves must be an encounter that exists.
   */
  const raidBosses = new Set(sampleRaids.flatMap((raid) => getBossesForRaid(raid.id).map((boss) => boss.name)))
  /*
   * The catalogue's own `boss` field is curated and legitimately names five-man encounters the raid
   * data has never heard of — Aeonus, The Maker, Keli'dan the Breaker. Those are fine. What must not
   * appear is a name from neither dataset, which is what a boss derived from guide prose would be.
   */
  const curatedBosses = new Set(allItems.map((item) => item.boss).filter((boss): boss is string => !!boss))
  const invented = [
    ...new Set(
      entries
        .map((entry) => resolveAcquisition(entry, getItemById(entry.itemId)).boss)
        .filter((boss): boss is string => !!boss)
        .filter((boss) => !raidBosses.has(boss) && !curatedBosses.has(boss)),
    ),
  ]
  expect(invented, 'every named boss comes from real data, never from the guide’s prose').toEqual([])

  /*
   * And the other half of that: a boss is only attached when its raid is the instance the guide
   * named, so an item that drops in two places cannot be labelled with the wrong encounter.
   */
  const mismatched = entries
    .map((entry) => resolveAcquisition(entry, getItemById(entry.itemId)))
    .filter((acquired) => acquired.boss && acquired.instance)
    .filter((acquired) => {
      const raid = sampleRaids.find((candidate) => candidate.name === acquired.instance)
      if (!raid) return false
      return !getBossesForRaid(raid.id).some((boss) => boss.name === acquired.boss)
    })
  expect(mismatched, 'no boss is attached to a raid it does not belong to').toEqual([])

  // The index the join runs on, asserted so a raid-data change that empties it is visible.
  expect(raidDropIndexSize.byItemId, 'the raid loot index is populated').toBeGreaterThan(200)
})

test('a crafted or bought BiS pick says what it costs, and the price is never invented', async ({ page }) => {
  /*
   * The second half of "source and cost planning". `resolveAcquisition` answers *where* — this is
   * what you hand over when you get there, which for a crafted robe is 14 Primal Fire and for a
   * trinket is 41 Badges of Justice. Both read as "go and get it" without the number.
   *
   * Everything here comes off Wowhead's own item pages: reagents from the `created-by-spell`
   * listview, prices from `sold-by`. Nothing is estimated, which is why there is no
   * `needsVerification` on this dataset — an item with no entry is absent rather than free, and the
   * panel simply shows no cost line for it.
   */
  expect(acquisitionCostCounts.crafted, 'most crafted picks are priced').toBeGreaterThan(55)
  expect(acquisitionCostCounts.vendor, 'and most bought ones').toBeGreaterThan(35)

  const entries = bisLists.flatMap((list) => list.entries)
  const priced = new Set(
    entries
      .map((entry) => getAcquisitionCost(entry.wowItemId ?? getItemById(entry.itemId)?.wowItemId))
      .filter((cost): cost is NonNullable<typeof cost> => !!cost)
      .map((cost) => cost.wowItemId),
  )
  expect(priced.size, 'and they are reachable from the ranked lists, not an orphaned dataset').toBeGreaterThan(100)

  /*
   * **No placeholder names.** The ingest writes `item-<id>` or `currency-<id>` when it cannot resolve
   * a name, deliberately, so an unresolved id shows up as something to fix rather than vanishing.
   * None must survive into the shipped data — a row reading "41x item-29434" is worse than no row.
   */
  const placeholders: string[] = []
  for (const wowItemId of priced) {
    const cost = getAcquisitionCost(wowItemId)!
    for (const line of [...(cost.reagents ?? []), ...(cost.price ?? [])]) {
      if (/^(item|currency)-\d+$/.test(line.name)) placeholders.push(`${cost.name}: ${line.name}`)
      expect(line.quantity, `${cost.name} lists "${line.name}" with a non-positive quantity`).toBeGreaterThan(0)
    }
    // Every entry must actually carry a price; a shape with neither is a silent parse failure.
    const lines = cost.type === 'Crafted' ? cost.reagents : cost.price
    expect(lines?.length, `${cost.name} has a cost record with nothing in it`).toBeGreaterThan(0)
    expect(cost.source, `${cost.name} must say where its price came from`).toMatch(/wowhead\.com/)
  }
  expect(placeholders, 'every reagent and currency resolved to a real name').toEqual([])

  /*
   * And it reaches the screen. The suite's default character is a Fury Warrior, whose ranked list
   * carries badge-bought trinkets and rings like every other spec's, so no spec switch is needed to
   * find a priced row.
   */
  await openApp(page)
  await openPlannerView(page, 'Ranked Gear')
  // One slot at a time since port step 6: the trinkets carry the badge-bought Bloodlust Brooch.
  await rankingSlotButton(page, 'Trinket 1').click()

  const costLines = page.locator('[data-testid^="bis-cost-"]')
  expect(await costLines.count(), 'the default spec shows at least one priced pick').toBeGreaterThan(0)
  await expect(costLines.first()).toContainText(/\d+x /)

  /*
   * The two cost surfaces are mutually exclusive by construction: the 14 curated crafting records say
   * more (a farm source per reagent) and win, and the ingested line covers everything else. Both
   * rendering would print the reagent list twice on the same row.
   */
  const doubled = await page.evaluate(() =>
    [...document.querySelectorAll('.ranked-card')].filter(
      (card) => card.querySelector('.ranked-crafting') && card.querySelector('.ranked-cost'),
    ).length,
  )
  expect(doubled, 'no row shows both the curated recipe and the ingested cost').toBe(0)
})

/*
 * Gear comparison — what you wear against another item for the same slot, with the stat difference
 * and the change in the role's headline number (since port step 6, design A's side-by-side tooltips
 * with design B's sentence; `tests/compare.spec.ts` has the decided design's own check).
 */

/**
 * A character select, which now folds behind "Change character" on the planner's strip rather than
 * sitting open on a rail.
 *
 * Opens the strip if it is closed, so a test still says *what* it wants to change rather than how to
 * reach it. The fold is the point of the redesign — fifteen controls for decisions you make once
 * were most of what made that screen dense — and hiding it behind a helper keeps that one fact in
 * one place instead of in sixty-six call sites.
 */
async function characterField(page: Page, label: 'Faction' | 'Race' | 'Class' | 'Specialization') {
  if (!(await page.getByTestId('character-fields').isVisible())) await page.getByTestId('character-edit').click()
  return page.getByLabel(label)
}

test('the gear comparison puts two items side by side and its numbers add up on screen', async ({ page }) => {
  await openApp(page)
  await page.getByTestId('equip-recommended').click()
  await openPlannerView(page, 'Compare')

  await expect(page.getByRole('region', { name: 'Compare with what you wear' })).toBeVisible()

  // Two named items rather than an empty frame waiting on pickers nobody has touched: what you wear,
  // and the guide's best one you do not.
  const names = page.locator('.compare-tip .item-tip-name')
  await expect(names).toHaveCount(2)
  const [leftName, rightName] = await names.allInnerTexts()
  expect(leftName.trim(), 'the two sides open on different items').not.toBe(rightName.trim())

  /*
   * **The arithmetic a reader can check by eye has to be self-consistent, and this is what pins it.**
   * Both halves of this panel got it wrong on the first pass, the same way: the stat table printed
   * 56 and 66 beside a difference of +9.9, and the score row printed 35.0 -> 42.0 beside +7.1. Every
   * figure was individually true and not one of them added up, because each side was rounded on its
   * own and then differenced against the exact values. Both deltas are derived from the rounded pair
   * now, and this assertion fails if either reverts. The page writes a real minus sign.
   */
  const asNumber = (text: string) => Number(text.replace('−', '-'))
  const values = page.locator('.compare-score-values strong')
  const left = asNumber(await values.nth(0).innerText())
  const right = asNumber(await values.nth(1).innerText())
  const delta = asNumber((await page.getByTestId('compare-score-delta').innerText()).split(' ')[0])
  expect(Number.isFinite(left) && Number.isFinite(right) && Number.isFinite(delta), 'all three are numbers').toBe(true)
  expect(Math.abs(left + delta - right), `the score row: ${left} + ${delta} should reach ${right}`).toBeLessThan(0.051)

  // The totals behind the sentence are folded since port step 6; open them.
  await page.getByTestId('compare-totals').locator('summary').click()
  const rows = await page
    .locator('.compare-table tbody tr')
    .evaluateAll((trs) => trs.map((tr) => [...tr.children].map((cell) => (cell as HTMLElement).innerText.trim())))
  expect(rows.length, 'two different items differ on at least one modelled stat').toBeGreaterThan(0)
  for (const [label, leftCell, rightCell, deltaCell] of rows) {
    expect(Number(leftCell) + Number(deltaCell), `${label}: ${leftCell} + ${deltaCell} should reach ${rightCell}`).toBe(
      Number(rightCell),
    )
  }
})

test('the comparison opens on the guide\'s pick rather than catalogue order', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Compare')

  /*
   * **Catalogue order is not usable as a default here.** `getItemsForSlotAndCharacter` spans all of
   * Classic as well as TBC, so the first two Head entries are a pair of vanilla tier-2 helms. Since
   * port step 6 the other side opens on the spec's Wowhead list instead — its best item you do not
   * wear — and the picker for any other item is sorted by item level, so neither lands in Classic.
   *
   * **A new character wears nothing**, and the panel still opens on a real item against that nothing
   * rather than falling back to the empty placeholder.
   */
  await expect(page.getByTestId('compare-yours')).toContainText('Nothing in this slot')
  await expect(page.getByTestId('compare-other')).toContainText('Rank 1')
  await expect(page.getByTestId('compare-other')).toContainText('Destroyer Battle-Helm')
  await expect(page.locator('.compare-tip .item-tip-name').filter({ hasText: /^Empty$/ })).toHaveCount(0)

  const options = await page.getByRole('combobox', { name: 'Any item for this slot' }).locator('option').allInnerTexts()
  expect(options.length, 'the Head slot offers plenty to choose between').toBeGreaterThan(2)
  const firstLevel = Number(options[1].match(/\((\d+)\)$/)?.[1])
  expect(firstLevel, 'the first item offered is a TBC one, not a vanilla helm').toBeGreaterThan(100)

  // Changing slot re-defaults the other side to that slot's own list.
  await page.getByTestId('compare-slot-Main Hand').click()
  await expect(page.getByTestId('compare-other')).toContainText('Dragonstrike')
})

test('both sides of a comparison are gemmed the same way, unlike the upgrade finder', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Compare')

  /*
   * **A deliberate divergence from `findUpgrades`, written down so it is not "fixed" back.** The
   * finder scores its baseline with the gems actually socketed and its candidates with the best
   * ones, because its question is "what should I chase from here?". This panel asks "which of these
   * two items is better", so giving one side its real gemming and the other an ideal one would fold
   * "you have not gemmed yet" into an answer about the items. Both get the best colour-matched gems,
   * and the panel says so rather than leaving the reader to assume either convention.
   */
  const copy = page.getByRole('region', { name: 'Compare with what you wear' }).locator('.compare-lead')
  await expect(copy).toContainText(/both sides are scored the same way/i)
  await expect(copy, 'the panel names the surface it can disagree with').toContainText(/upgrade finder/i)

  // Whenever the note appears at all it has to speak for both sides, since that is the claim.
  const note = page.getByTestId('compare-gem-note')
  if (await note.count()) {
    await expect(note).toContainText(/in yours/i)
    await expect(note).toContainText(/in the other/i)
    await expect(note).toContainText(/once gemmed/i)
  }
})

test('the comparison score is a DPS surface, but the stat table is for every spec', async ({ page }) => {
  /*
   * The same call `featureFlags.ts` records for the Simulation tab, and made for the same reason: a
   * headline number a Healer would read as authoritative, out of a model this project does not aim
   * at them. **The stat comparison stays**, because those totals are the ones already on the rail
   * beside this panel — it is the simulated score, not the arithmetic, that the role rule is about.
   *
   * This loads without `?simulation=1` deliberately. `openApp` carries the flag, which forces the
   * score on for every role, so asserting the gate through it would assert nothing.
   */
  await page.goto('/')
  await page.getByTestId('section-planner').click()
  await completeCharacterCreation(page)

  await (await characterField(page, 'Class')).selectOption('Priest')
  await (await characterField(page, 'Specialization')).selectOption('Holy')
  await openPlannerView(page, 'Compare')

  await expect(page.getByTestId('compare-score')).toHaveCount(0)
  await expect(page.getByTestId('compare-score-hidden')).toContainText(/damage specs only/i)
  await expect(page.getByTestId('compare-changes'), 'a healer still gets the stat comparison').toBeVisible()

  /*
   * And a damage spec does get the number, from the same page load, so this pins the gate rather than
   * a load that simply never shows a score whatever the role.
   */
  await (await characterField(page, 'Class')).selectOption('Warrior')
  await (await characterField(page, 'Specialization')).selectOption('Fury')
  await openPlannerView(page, 'Compare')
  await expect(page.getByTestId('compare-score')).toBeVisible()
  await expect(page.getByTestId('compare-score-hidden')).toHaveCount(0)
})

/*
 * Phone layout. These run at 375x812 rather than the suite's default 1280 — every other test in this
 * file describes the desktop layout, and none of them could have caught what these do.
 */

const PHONE = { width: 375, height: 812 } as const

/** How far the page extends past its own viewport. Zero is the only acceptable answer. */
function horizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
}

test('the shell collapses to one column on a phone, and nothing lands past the viewport', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page)

  /*
   * **This is the assertion the whole mobile pass exists for.** `.app-shell` carries a rail track and
   * a content track, and the rule that collapses them below 900px was written as a bare `.app-shell`
   * — one class against the two of `.app-shell:not(.app-shell-no-rail)`, which sets the desktop
   * tracks. A media query contributes no specificity, so the collapse matched, its query applied, and
   * it lost the cascade at every width from the day the `:not()` scoping landed.
   *
   * What that cost is not subtle. The rail kept a fixed 288px on a 375px phone, the whole app was
   * laid out in the 87px left over, the gear paperdoll computed to **1px wide**, and 128 elements
   * were pushed past the right edge — where nothing could scroll to reach them, because the window
   * was not scrollable horizontally either. Measured, not inferred.
   *
   * One track is the claim. Counting tracks rather than matching a string keeps this readable however
   * the widths are later expressed.
   */
  const trackCount = await page.evaluate(() => {
    const shell = document.querySelector('.app-shell')
    if (!shell) throw new Error('no .app-shell')
    return getComputedStyle(shell).gridTemplateColumns.trim().split(/\s+/).length
  })
  expect(trackCount, 'the rail and the content stack instead of sharing a row').toBe(1)

  expect(await horizontalOverflow(page), 'the planner fits its viewport').toBe(0)

  /*
   * A sweep rather than one screen, because the collapse being dead meant *every* panel was being
   * laid out in 87px — so no surface in the app had ever actually been seen at this width, and the
   * mobile rules written for several of them had never run. The upgrade row is here specifically: it
   * was the one real overflow left once the shell was fixed, at 4px, from three columns of controls
   * that could not shrink below 336px inside a 289px parent.
   */
  for (const view of ['Compare', 'Ranked Gear', 'Build'] as const) {
    await openPlannerView(page, view)
    expect(await horizontalOverflow(page), `planner/${view} fits its viewport`).toBe(0)
  }

  await page.getByRole('button', { name: 'Simulation', exact: true }).click()
  await expect(page.getByTestId('upgrade-list')).toBeVisible()
  expect(await horizontalOverflow(page), 'Simulation fits its viewport').toBe(0)

  await page.getByRole('button', { name: 'Professions', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Professions', exact: true })).toBeVisible()
  expect(await horizontalOverflow(page), 'Professions fits its viewport').toBe(0)
})

test('on a phone the first screen carries the offer, then the gear', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page)

  /*
   * **What this used to measure no longer exists.** The planner's rail stacked above the content on a
   * phone, and `height: 100vh` with `position: sticky` pinned it to a full screen whatever was in it,
   * so the gear panel began exactly one swipe down. The rail is gone; the question it was asking is
   * not, because the strip, the stat bar and two tab bars can just as easily eat the first screen.
   *
   * **It also used to measure `<main>`, and that is how a false claim passed.** `<main>` opens with
   * the tab bars, so it began on the first screen while the gear panel began at y=937 on an 812px
   * one. A floor rather than a point, so spacing can be tuned — but high enough that a block the size
   * of the old profession picker landing back on this screen fails here.
   */
  const topOf = (selector: string) =>
    page.evaluate((sel) => {
      const el = document.querySelector(sel)
      if (!el) throw new Error(`no ${sel}`)
      return { y: Math.round(el.getBoundingClientRect().y + window.scrollY), viewport: window.innerHeight, scrolled: window.scrollY }
    }, selector)

  /*
   * **While the planner is empty, the thing you came for is the offer, not the list.** Seventeen rows
   * reading "empty" are not worth a screen; the button that fills them is, so that is what has to be
   * reachable without a swipe. Checked at its bottom edge, because a button half off the screen is
   * not on it.
   */
  const button = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="equip-recommended"]')
    if (!el) throw new Error('no offer')
    return Math.round(el.getBoundingClientRect().bottom)
  })
  const empty = await topOf('.gear-empty')
  expect(empty.scrolled, 'the planner opens at the top').toBe(0)
  expect(button, `the offer is pressable without scrolling (bottom at ${button})`).toBeLessThanOrEqual(empty.viewport)

  /*
   * And once it has been taken, the Gear tab takes the offer's place on the first screen. **Since
   * the port (step 6, 2026-10-19) the gear is the character sheet**, with the tab's tools and the
   * switch to "What's left" above it as the decided design has them, so the sheet itself starts below
   * the first screen on a phone and the floor is on the tab: its tools show at least 120px here, and
   * the sheet follows within the next screen.
   */
  await page.getByTestId('equip-recommended').click()
  const tools = await topOf('.gear-tools')
  expect(
    tools.viewport - tools.y,
    `the Gear tab shows at least 120px on the first screen (starts at ${tools.y})`,
  ).toBeGreaterThanOrEqual(120)
  const sheet = await topOf('.gear-list')
  expect(sheet.y, `the sheet starts within the second screen (at ${sheet.y})`).toBeLessThan(sheet.viewport * 2)
})

test('the stat bar reads the same at every width, and the table is one press away', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page)

  /*
   * **This replaced a phone-only disclosure, and the special case went with it.** The rail listed all
   * twenty-six stats, which measured one full screen tall at 375px, so below 900px it collapsed
   * behind a tap while the desktop showed everything — two behaviours, a media query to choose
   * between them, and a hook whose staleness on resize had its own bug. Six numbers on one line fit
   * a phone, so there is one behaviour now and nothing to keep in sync.
   *
   * Collapsed still means **absent**, not `display: none`: a hidden table would leave a screen reader
   * announcing rows nobody can see.
   */
  const toggle = page.getByTestId('stat-bar-toggle')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('.stat-row'), 'the table is out of the document until asked for').toHaveCount(0)
  await expect(page.getByTestId('stat-attack-power'), 'the headline six are on the bar itself').toBeVisible()
  // Names what is behind it, so a collapsed section never reads as an empty one.
  await expect(toggle).toContainText(/all \d+ stats/i)

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(await page.locator('.stat-row').count(), 'pressing it brings the table').toBeGreaterThan(0)

  /*
   * And the same at desktop width, from the same page rather than a fresh load: the layout used to be
   * chosen from the width at mount and never re-read, so a viewport that crossed the breakpoint kept
   * rendering for the width it started at. Nothing here reads the width at all now, which is what
   * this asserts.
   */
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(page.getByTestId('stat-bar-toggle')).toHaveAttribute('aria-expanded', 'true')
  expect(await page.locator('.stat-row').count(), 'the table stays open across a resize').toBeGreaterThan(0)
  await page.getByTestId('stat-bar-toggle').click()
  await expect(page.getByTestId('stat-attack-power'), 'and folds back to the same six').toBeVisible()
  await expect(page.locator('.stat-row')).toHaveCount(0)
})

/*
 * Professions, which exist for exactly one reason: TBC's ring enchants are Enchanter-only, and they
 * are the single always-on stat bonus any profession gives a level 70 character. Everything else a
 * profession provides is access — gear nobody else can wear, recipes nobody else can make — and
 * `professionPayoffs.ts` carries that with its sourcing.
 */

/** The rail's own number for a stat, which is what a player actually reads. */
/**
 * A stat row, opening the table if the stat is not one of the six on the collapsed bar.
 *
 * The bar shows the role's headline stats and folds the rest away, so "is Strength 145" is now two
 * questions — is the table open, and what does it say. Tests should only have to ask the second.
 */
async function statRow(page: Page, stat: string) {
  const row = page.getByTestId(`stat-${stat}`)
  if (!(await row.isVisible())) await page.getByTestId('stat-bar-toggle').click()
  return row
}

/** Opens the table if it is closed, then asks for every stat rather than the spec's own. */
async function showAllStats(page: Page) {
  const toggle = page.getByTestId('stat-show-all')
  if (!(await toggle.isVisible())) await page.getByTestId('stat-bar-toggle').click()
  await toggle.click()
}

async function railStat(page: Page, stat: string) {
  return (await statRow(page, stat)).locator('.stat-value')
}

function professionChip(page: Page, profession: string) {
  return page.getByTestId(`profession-${profession.toLowerCase().replaceAll(' ', '-')}`)
}

function sectionTab(page: Page, label: string) {
  return page.getByRole('navigation', { name: 'Main sections' }).getByRole('button', { name: label, exact: true })
}

/**
 * Takes a profession, from the Professions tab where the picker now lives, and comes back.
 *
 * The round trip is the point rather than an inconvenience: Enchanting's ring enchants are the one
 * profession effect that moves your stats, so the planner has to show the consequence of a choice
 * made on another screen.
 */
async function toggleProfessionOnItsTab(page: Page, profession: string) {
  await sectionTab(page, 'Professions').click()
  // Your two are picked in "Which two" since port step 3; the tab remembers the view between visits.
  await page.getByTestId('view-which').click()
  await professionChip(page, profession).click()
  await sectionTab(page, 'Character Planner').click()
}

test('ring enchants need Enchanting, and an Enchanter gets one on each hand', async ({ page }) => {
  await openApp(page)

  /*
   * **Two bugs pointing opposite ways, which is why neither showed up as an obviously wrong total.**
   *
   * Every ring enchant was filed `slot: 'Finger 1'` with no `allowedSlots`, and `enchantFitsSlot`
   * falls back to `[enchant.slot]` — so Finger 2 was offered nothing at all, on every character. And
   * none carried a profession restriction, so Finger 1's four were offered to everybody, including a
   * Fury Warrior who has never had a profession. The app understated an Enchanter by a ring and
   * overstated everyone else by one.
   */
  await openSlot(page, 'Finger 1')
  await expect(page.getByLabel('Finger 1 enchant'), 'a character with no professions is offered none').toHaveCount(0)
  await expect(page.getByTestId('pane-enchant-locked'), 'and is told why, rather than just shown nothing').toContainText(
    /Enchanting/,
  )
  await closeSlot(page)

  const strength = await railStat(page, 'strength')
  const before = Number(await strength.innerText())

  await toggleProfessionOnItsTab(page, 'Enchanting')
  await expect(
    page.getByTestId('character-name').locator('xpath=following-sibling::p'),
    'the planner names the profession moving its numbers',
  ).toContainText('Enchanting')

  // Both hands, which is the half the app was losing. `professionPayoffs.ts` says it in its own copy:
  // "+4 all stats per ring, so +8 across both".
  for (const slot of ['Finger 1', 'Finger 2'] as const) {
    await openSlot(page, slot)
    await expect(page.getByLabel(`${slot} enchant`)).toBeVisible()
    await closeSlot(page)
    await selectSlotEnchant(page, slot, 'ring-stats')
  }

  await expect(await railStat(page, 'strength'), 'two rings at +4 Strength each').toHaveText(String(before + 8))
})

test('dropping a profession takes the enchant it unlocked with it', async ({ page }) => {
  await openApp(page)

  /*
   * **A restriction that only filters the picker is not a restriction.** The equipped `enchantId`
   * lives on the gear, and nothing re-examined it when the character changed —
   * `normalizeGearForCharacter` solves exactly this problem for items and had never looked at
   * enchants. So taking Enchanting, enchanting both rings and dropping it again left +8 to five
   * stats applied by a character who could no longer be offered it anywhere.
   */
  await toggleProfessionOnItsTab(page, 'Enchanting')
  const strength = await railStat(page, 'strength')
  const unenchanted = Number(await strength.innerText())

  await selectSlotEnchant(page, 'Finger 1', 'ring-stats')
  await selectSlotEnchant(page, 'Finger 2', 'ring-stats')
  await expect(await railStat(page, 'strength')).toHaveText(String(unenchanted + 8))

  await toggleProfessionOnItsTab(page, 'Enchanting')
  await expect(await railStat(page, 'strength'), 'the bonus goes when the profession does').toHaveText(String(unenchanted))

  // And it is genuinely gone from the slot, not merely uncounted — an enchant shown as equipped but
  // contributing nothing would be its own kind of lie.
  await openSlot(page, 'Finger 1')
  await expect(page.getByLabel('Finger 1 enchant')).toHaveCount(0)
  await closeSlot(page)
})

test('the professions tab holds two professions, and a third replaces the oldest', async ({ page }) => {
  await openApp(page)
  // The picker left the planner's rail in the 2026-09-26 redesign: ten toggles and a three-line note
  // about what professions do not do, on a screen about gear. It lives with the guides now.
  await sectionTab(page, 'Professions').click()
  // Since port step 3 they are picked in "Which two", on each primary profession's card.
  await page.getByTestId('view-which').click()

  const picker = page.getByTestId('profession-picker')
  await expect(picker).toBeVisible()

  // Primary professions only. Cooking, First Aid and Fishing are not a choice — everyone can take all
  // three — and none of them touches a stat, so their cards carry no Pick.
  await expect(page.locator('.wt-pick'), 'ten primaries, no secondaries').toHaveCount(10)
  await expect(professionChip(page, 'Cooking')).toHaveCount(0)

  await professionChip(page, 'Enchanting').click()
  await professionChip(page, 'Mining').click()
  await expect(picker).toContainText('2/2')

  /*
   * A third **replaces** rather than being refused. On a ten-option control where changing your mind
   * is the whole point, refusing the click leaves the player to work out which existing choice is in
   * the way; dropping a profession is destructive in the game and free in a planner.
   */
  await professionChip(page, 'Tailoring').click()
  await expect(picker).toContainText('2/2')
  await expect(professionChip(page, 'Enchanting'), 'the oldest gave way').toHaveAttribute('aria-pressed', 'false')
  await expect(professionChip(page, 'Mining')).toHaveAttribute('aria-pressed', 'true')
  await expect(professionChip(page, 'Tailoring')).toHaveAttribute('aria-pressed', 'true')
})

test('a build carries professions, and one saved before they existed still loads', () => {
  const base = {
    version: BUILD_FORMAT_VERSION,
    savedAt: new Date().toISOString(),
    gear: {},
    activeBuffIds: [],
    activeConsumableIds: [],
    activeTargetDebuffIds: [],
    talentPoints: {},
    target: { level: 73, armor: 7700 },
  }
  const character = { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' }

  const carried = validateBuild({ ...base, character: { ...character, professions: ['Enchanting', 'Mining'] } })
  expect(carried.ok).toBe(true)
  if (carried.ok) expect(carried.build.character.professions).toEqual(['Enchanting', 'Mining'])

  /*
   * **Professions are dropped when wrong rather than rejecting the build**, unlike faction/race/class,
   * which decide who the character is. A build from before this field existed simply has none, and
   * one carrying junk is still a build whose gear and talents are perfectly good — refusing it
   * outright would throw away far more than it protects.
   */
  const legacy = validateBuild({ ...base, character })
  expect(legacy.ok, 'a build with no professions field is not rejected').toBe(true)
  if (legacy.ok) expect(legacy.build.character.professions).toBeUndefined()

  const junk = validateBuild({ ...base, character: { ...character, professions: ['Bartending', 7, 'Mining'] } })
  expect(junk.ok).toBe(true)
  if (junk.ok) expect(junk.build.character.professions, 'the real one survives, the rest are dropped').toEqual(['Mining'])

  // Over-long lists are truncated rather than dropped whole: the enchant filter reads membership, so
  // a third profession would otherwise widen what the character can take.
  const tooMany = validateBuild({
    ...base,
    character: { ...character, professions: ['Enchanting', 'Mining', 'Tailoring'] },
  })
  expect(tooMany.ok).toBe(true)
  if (tooMany.ok) expect(tooMany.build.character.professions).toHaveLength(2)
})

test('the race/class matrix is the TBC one, checked against sources rather than remembered', () => {
  /*
   * **Draenei Mage was refused until 2026-09-16, on a remembered fact.** A comment in `baseStats.ts`
   * said it was "added in Cataclysm", and `racesByClass` was built to match. It was a launch
   * combination. The pinned upstream, wowsims/tbc, had carried Draenei Mage base stats the whole time,
   * and the comment explained that away as upstream modelling something TBC did not have.
   *
   * So every row is pinned here as it was **verified**, not as it was believed:
   * - Draenei: warcraft.wiki.gg's draenei page, patch 2.0.3 — "Hunter, Mage, Paladin, Priest, Shaman,
   *   Warrior" — plus its mage page's Burning Crusade marker and Warcraft Tavern's TBC race guide.
   * - Human: warcraft.wiki.gg's human page, which dates Hunter to patch 4.0.3a.
   * - The other eight: Warcraft Tavern's TBC race guide, each matching the table unchanged.
   *
   * Class-table icon readings were tried first and discarded: they reported Human Hunters, Gnome
   * Priests and Dwarf Warlocks as TBC, all of which are Cataclysm. A source that parses badly is not a
   * source, so nothing here rests on those.
   */
  const verified: Record<string, readonly string[]> = {
    Human: ['Mage', 'Paladin', 'Priest', 'Rogue', 'Warlock', 'Warrior'],
    Dwarf: ['Hunter', 'Paladin', 'Priest', 'Rogue', 'Warrior'],
    'Night Elf': ['Druid', 'Hunter', 'Priest', 'Rogue', 'Warrior'],
    Gnome: ['Mage', 'Rogue', 'Warlock', 'Warrior'],
    Draenei: ['Hunter', 'Mage', 'Paladin', 'Priest', 'Shaman', 'Warrior'],
    Orc: ['Hunter', 'Rogue', 'Shaman', 'Warlock', 'Warrior'],
    Undead: ['Mage', 'Priest', 'Rogue', 'Warlock', 'Warrior'],
    Tauren: ['Druid', 'Hunter', 'Shaman', 'Warrior'],
    Troll: ['Hunter', 'Mage', 'Priest', 'Rogue', 'Shaman', 'Warrior'],
    'Blood Elf': ['Hunter', 'Mage', 'Paladin', 'Priest', 'Rogue', 'Warlock'],
  }

  for (const [race, classes] of Object.entries(verified)) {
    expect([...getClassesForRace(race as TbcRace)].sort(), `${race} can be exactly the TBC classes`).toEqual([...classes].sort())
  }
})

test('a Draenei Mage can be made, and gets the spell-hit racial', async ({ page }) => {
  await openApp(page)
  await (await characterField(page, 'Race')).selectOption('Draenei')

  // Offered at all — the half of the bug a player would actually hit. The creator and the rail both
  // read `getClassesForRace`, so a class missing here was missing everywhere.
  await expect((await characterField(page, 'Class')).locator('option', { hasText: /^Mage$/ })).toHaveCount(1)

  await (await characterField(page, 'Class')).selectOption('Warrior')
  await showAllStats(page)
  const warriorSpellHit = readStatValue(await (await statRow(page, 'spell-hit')).innerText())

  /*
   * **Inspiring Presence listed Priest and Shaman only**, and could not have been noticed: a class the
   * race could not be never exercised it. Warcraft Tavern's TBC guide gives the racial as
   * "Mages/Priests/Shaman only". A Draenei Mage now carries the same spell hit a Draenei Shaman does,
   * and more than a Draenei Warrior, who has Heroic Presence instead.
   */
  await (await characterField(page, 'Class')).selectOption('Mage')
  const mageSpellHit = readStatValue(await (await statRow(page, 'spell-hit')).innerText())
  expect(mageSpellHit, 'a Draenei Mage gets Inspiring Presence').toBeGreaterThan(warriorSpellHit)

  await (await characterField(page, 'Class')).selectOption('Shaman')
  expect(readStatValue(await (await statRow(page, 'spell-hit')).innerText()), 'the same racial a Draenei Shaman gets').toBe(
    mageSpellHit,
  )
})

test('on a phone both tab bars show every tab, in two rows of 44px targets', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page)

  /*
   * These bars wrap rather than scroll, deliberately: a scrolled bar hides the tabs it clips, and a
   * raid leader should not have to discover that Raids exists by swiping. That reason stands. What
   * changed is *how* they wrap. A greedy flex wrap put the section bar on three rows — its six labels
   * total 611px against 343px of width — and left every tab 33-38px tall. A three-column grid keeps
   * all six visible in two rows, each a 44px target.
   */
  const bars = await page.evaluate(() =>
    [...document.querySelectorAll('.tab-nav')].map((nav) => {
      const buttons = [...nav.querySelectorAll('button')]
      return {
        label: nav.getAttribute('aria-label'),
        count: buttons.length,
        rows: new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().y))).size,
        shortest: Math.min(...buttons.map((button) => button.getBoundingClientRect().height)),
        allOnScreen: buttons.every((button) => {
          const rect = button.getBoundingClientRect()
          return rect.width > 0 && rect.left >= 0 && rect.right <= document.documentElement.clientWidth
        }),
      }
    }),
  )

  expect(bars, 'the section bar and the planner bar').toHaveLength(2)
  for (const bar of bars) {
    expect(bar.allOnScreen, `${bar.label}: every tab is visible without scrolling`).toBe(true)
    expect(bar.rows, `${bar.label}: ${bar.count} tabs in two rows`).toBe(2)
    expect(bar.shortest, `${bar.label}: every tab is a 44px target`).toBeGreaterThanOrEqual(43.99)
  }
})

test('on a phone the character selects keep both their labels and their names', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page)

  /*
   * **The labels used to be clipped, and they are not any more.** Four label rows at 23px each were
   * 92px the rail could not spare, so they were hidden visually and left for assistive tech alone —
   * a combobox announced as "Human" rather than "Race" would have been a regression paid for with
   * 46px. The selects now sit behind "Change character" and cost nothing until asked for, so they
   * can say what they are to everybody.
   */
  await page.getByTestId('character-edit').click()

  for (const name of ['Faction', 'Race', 'Class', 'Specialization']) {
    await expect(page.getByRole('combobox', { name }), `${name} is still announced by its label`).toBeVisible()
  }

  const labelHeights = await page
    .locator('.character-strip-fields .field > span')
    .evaluateAll((spans) => spans.map((span) => span.getBoundingClientRect().height))
  expect(labelHeights, 'four labels').toHaveLength(4)
  expect(Math.min(...labelHeights), 'and each one is on screen').toBeGreaterThan(1)
})

test('on a phone the planner carries no profession controls, only what you hold', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page)

  /*
   * **The disclosure this used to test is gone, along with the reason for it.** Open, the picker was
   * 160px of chips and a note in the planner's rail, and on a phone that was a large part of why the
   * gear panel began below the first screen — so it hid behind a summary of what you hold. It is on
   * the Professions tab now, so the planner carries none of it.
   *
   * What a phone still needs is the *fact*: Enchanting moves your stats, so the screen showing the
   * stats has to say you took it.
   */
  await expect(page.locator('.wt-pick'), 'no picker on the planner at all').toHaveCount(0)

  await toggleProfessionOnItsTab(page, 'Enchanting')
  await toggleProfessionOnItsTab(page, 'Mining')
  await expect(page.locator('.character-strip-meta'), 'the strip names both').toContainText('Enchanting, Mining')
})

test('on a phone every planner control is a 44px target, folded away or not', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page)

  /*
   * This used to measure `aside.rail`, and to carry one documented exception: "Start over" was a 13px
   * text link whose tap target came from a pseudo-element, because the rail's heading row could not
   * grow around it. There is no rail and no heading row, so the exception is gone — every control
   * simply asks for 44px.
   *
   * The folded surfaces are opened rather than skipped. A control that is only a target once you have
   * pressed something else is still a control, and both of them are new.
   */
  expect(await undersizedControls(page), 'on arrival').toEqual([])

  await page.getByTestId('character-edit').click()
  expect(await undersizedControls(page), 'with the character fields open').toEqual([])

  await page.getByTestId('stat-bar-toggle').click()
  expect(await undersizedControls(page), 'with the stat table open').toEqual([])
})

test('on a phone the slot pane fits the screen and its close button is a real target', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openApp(page)
  await openSlot(page, 'Head')

  // The surface a phone user opens most. Below 1000px it is a full-width band under the list rather
  // than a column beside it, so "fits" is about the horizontal edges either way.
  const fit = await page.locator('.slot-pane').evaluate((pane) => {
    const rect = pane.getBoundingClientRect()
    return { left: rect.left, right: rect.right, width: document.documentElement.clientWidth }
  })
  expect(fit.left, 'inside the left edge').toBeGreaterThanOrEqual(0)
  expect(fit.right, 'inside the right edge').toBeLessThanOrEqual(fit.width)

  // The button is drawn at 28px and a pseudo-element makes it a 44px target, so check it the way a
  // tap finds it rather than by its box, which cannot see the pseudo-element.
  const tapsLand = await page.getByRole('button', { name: 'Close', exact: true }).evaluate((button) => {
    const rect = button.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    return [
      [-20, 0],
      [20, 0],
      [0, -20],
      [0, 20],
    ].every(([dx, dy]) => {
      const hit = document.elementFromPoint(x + dx, y + dy)
      return hit !== null && (hit === button || button.contains(hit))
    })
  })
  expect(tapsLand, 'a tap 20px from the centre in any direction closes it').toBe(true)
})

/**
 * Controls in `<main>` smaller than a 44px target, for the phone review.
 *
 * Links inside running text are left out, which is WCAG's own exception for target size: a link in a
 * sentence is as tall as the line it sits on, and forcing it to 44px would break the sentence. The
 * tier lists' "source" links are the case that raised it.
 */
function undersizedControls(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('main button, main select, main input, main textarea, main a')]
      .filter((control) => {
        const rect = control.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0 || rect.height >= 44) return false
        return !(control.tagName === 'A' && getComputedStyle(control).display === 'inline')
      })
      .map((control) => `${(control as HTMLElement).dataset.testid ?? control.className} (${Math.round(control.getBoundingClientRect().height)}px)`),
  )
}

test('on a phone Raid Composition and the profession guides are all 44px targets', async ({ page }) => {
  await page.setViewportSize(PHONE)

  /*
   * A review of the panels deeper than the planner found two that were never sized for a finger:
   * Raid Composition, with 61 of 67 controls under 44px — its seat's remove button was 14px by 19px,
   * its name 16px tall — and each profession's guide, with 35 of 41, including 33 zone tabs at 25px.
   * Raids, the professions grid and the tier lists were already fine. Desktop keeps its density: every
   * rule is inside the phone breakpoint.
   */
  await openApp(page, 'raidcomp')
  for (const spec of ['druid-dreamstate', 'druid-balance', 'druid-feral-cat']) {
    await page.getByTestId(`raidcomp-add-${spec}`).click()
  }
  await expect(page.locator('.raidcomp-seat-body')).toHaveCount(3)
  expect(await undersizedControls(page), 'Raid Composition, with seats filled').toEqual([])

  /*
   * A seat holds its name and its remove button side by side, which is why these grew in place rather
   * than through overlapping pseudo-element targets: each still has to receive its own tap. Checked on
   * screen, because `elementFromPoint` finds nothing below the viewport.
   */
  const seat = page.locator('.raidcomp-seat-body').first()
  await seat.scrollIntoViewIfNeeded()
  const ownTaps = await seat.evaluate((row) =>
    ['.raidcomp-seat-label', '.raidcomp-seat-move', '.raidcomp-seat-remove'].map((selector) => {
      const control = row.querySelector(selector)
      if (!control) return `${selector} missing`
      const rect = control.getBoundingClientRect()
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
      return hit !== null && (hit === control || control.contains(hit))
    }),
  )
  expect(ownTaps, 'the name, move and remove buttons each take their own tap').toEqual([true, true, true])

  /*
   * And mid-move, which is the state the tap-to-move control exists for: the held seat carries a
   * third control in a row that already held two, and every other seat has become a destination
   * button of its own. Those are sized by the row rather than by their contents, so an empty seat's
   * destination is the one worth measuring.
   */
  await page.getByTestId('raidcomp-move-1-1').click()
  await expect(page.locator('.raidcomp-seat-place').first()).toBeVisible()
  expect(await undersizedControls(page), 'Raid Composition, mid-move').toEqual([])
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Professions', exact: true }).click()
  await page.getByTestId('profession-pick-mining').click()
  await expect(page.locator('.profession-zone-tab').first()).toBeVisible()
  expect(await undersizedControls(page), 'the Mining guide').toEqual([])
})

import { serializeBuild } from '../src/domain/builds/buildSerialization'
import { decodeBuildFromLink, encodeBuildForLink, readShareValue, shareUrlFor } from '../src/domain/builds/shareLink'
import { getEnchantsForSlot } from '../src/domain/enchants/sampleEnchants'
import { emptyGear } from '../src/domain/gear/slotCompatibility'

/*
 * Shareable build links: the whole build in the URL fragment, so a build made on one device opens on
 * another. Nothing is uploaded — the link is the build.
 */

/** The fullest build a player can realistically make: every slot at its most-socketed legal item. */
function fullestBuild() {
  const character: CharacterProfile = {
    faction: 'Horde',
    race: 'Blood Elf',
    className: 'Paladin',
    spec: 'Retribution',
    professions: ['Enchanting', 'Jewelcrafting'],
  }
  const gear = { ...emptyGear }
  for (const slot of gearSlots) {
    const pick = [...getItemsForSlotAndCharacter(slot, character.className, character.spec)].sort(
      (a, b) => (b.sockets?.length ?? 0) - (a.sockets?.length ?? 0) || (b.itemLevel ?? 0) - (a.itemLevel ?? 0),
    )[0]
    if (!pick) continue
    gear[slot] = {
      item: pick,
      gemIds: (pick.sockets ?? []).map((color) => sampleGems.find((gem) => gem.color === color)?.id ?? ''),
      enchantId: getEnchantsForSlot(slot, character, pick)[0]?.id,
    }
  }
  return serializeBuild({
    character,
    gear: normalizeGearForCharacter(gear, character.className, character.spec),
    activeBuffIds: Array.from({ length: 20 }, (_, index) => `buff-${index}`),
    activeConsumableIds: ['a-flask', 'an-elixir', 'a-food'],
    activeTargetDebuffIds: ['sunder-armor', 'faerie-fire', 'curse-of-recklessness'],
    talentPoints: Object.fromEntries(Array.from({ length: 30 }, (_, index) => [10000 + index, 5])),
    target: { level: 73, armor: 7700 },
  })
}

test('a build link carries the whole build, and fits in a Discord message', async () => {
  const build = fullestBuild()

  const value = await encodeBuildForLink(build)
  const back = await decodeBuildFromLink(value)
  expect(back.ok, 'the link reads back').toBe(true)
  if (!back.ok) return

  const { savedAt: _before, ...sent } = build
  const { savedAt: _after, ...received } = back.build
  expect(received, 'every field survives, professions and talents included').toEqual(sent)
  expect(back.issues, 'a legal build loads without a single dropped slot').toEqual([])

  // The same build always makes the same link: a timestamp in it would make two shares look different.
  expect(await encodeBuildForLink({ ...build, savedAt: '1999-01-01T00:00:00.000Z' })).toBe(value)

  /*
   * **The reason the link is compressed.** The fullest build is about 3,200 bytes of JSON — over 4,200
   * characters as a plain link — and Discord caps a message at 2,000. Sending a build to a raid leader is
   * the case this exists for, so the bound is asserted rather than described: if builds grow past it,
   * this fails before a pasted link gets cut off.
   */
  const url = shareUrlFor(value, { origin: 'https://josephevenson08.github.io', pathname: '/project-defeat/' })
  expect(url.length, 'the fullest build, as a full Pages address').toBeLessThan(2000)
  expect(readShareValue(new URL(url).hash)).toBe(value)
})

test('a damaged build link is refused with a sentence, never an exception', async () => {
  const value = await encodeBuildForLink(fullestBuild())

  /*
   * A link is text somebody else wrote, or text a chat app mangled on the way. Each of these has to come
   * back as something the page can show — and the last is the guard against a small link that claims to
   * inflate into something enormous.
   */
  const damaged = {
    'cut off': value.slice(0, value.length - 40),
    altered: `${value.slice(0, 30)}zzzz${value.slice(34)}`,
    'unknown encoding': `9.${value.slice(2)}`,
    'no encoding at all': 'hello',
    'not base64': '1.@@@@',
    'absurdly long': `1.${'A'.repeat(20_000)}`,
  }
  for (const [label, text] of Object.entries(damaged)) {
    const result = await decodeBuildFromLink(text)
    expect(result.ok, `${label} is refused`).toBe(false)
    if (!result.ok) expect(result.error, `${label} says why`).toMatch(/^That build link could not be read — /)
  }

  // And a fragment that is not a build at all is not mistaken for one.
  expect(readShareValue('')).toBeUndefined()
  expect(readShareValue('#section=raids')).toBeUndefined()
})

test('an untouched character saves and loads as itself, empty slots and all', async ({ page }) => {
  /*
   * **This was broken for every build with an empty slot, which is every build a new character makes.**
   * An empty slot saves as a placeholder id the item catalogue has never held, so importing reported it
   * as "no longer in the catalog" — eighteen times for an untouched character — and then refilled each
   * dropped slot from the default gear. The build came back wearing seventeen items nobody equipped.
   * Share links would have inherited it, and made it the common case.
   */
  const fresh = serializeBuild({
    character: { faction: 'Alliance', race: 'Human', className: 'Warrior', spec: 'Fury' },
    gear: emptyGear,
    activeBuffIds: [],
    activeConsumableIds: [],
    activeTargetDebuffIds: [],
    talentPoints: {},
    target: { level: 73, armor: 7700 },
  })
  const parsed = validateBuild(fresh)
  expect(parsed.ok).toBe(true)
  if (parsed.ok) expect(parsed.issues, 'an empty slot is a value, not a missing item').toEqual([])

  // Through the app, since the refilling happened in how the planner rebuilds imported gear.
  await openApp(page)
  await openPlannerView(page, 'Build')
  await page.getByText('Show build text').click()
  const exported = await page.getByTestId('build-export-output').inputValue()
  await page.getByTestId('build-import-input').fill(exported)
  await page.getByTestId('build-import-button').click()
  await page.getByTestId('build-import-load').click()
  await expect(page.getByTestId('build-status')).toContainText('Every slot resolved cleanly')

  await openPlannerView(page, 'Gear')
  await expect(slotCell(page, 'Head'), 'the head is still empty, not wearing a default helm').toContainText('empty')
})

test('a build link opens straight into the planner wearing the build', async ({ page }) => {
  await openApp(page)
  await (await characterField(page, 'Race')).selectOption('Draenei')
  await (await characterField(page, 'Class')).selectOption('Mage')
  await toggleProfessionOnItsTab(page, 'Enchanting')
  await selectSlotItem(page, 'Head', 'merciless-gladiators-silk-cowl')

  await openPlannerView(page, 'Build')
  await page.getByTestId('build-share-copy').click()
  const link = await page.getByTestId('build-share-link').inputValue()
  expect(link, 'a fragment, so the build never reaches a server').toContain('#build=')

  /*
   * A fresh load of the link. Whoever sent it has already chosen the character, so there is no section
   * picker and no character creation — the planner opens wearing the build, and says why.
   */
  await page.goto(link)
  await expect(page.getByTestId('share-notice')).toContainText('Loaded a shared build')
  await expect(page.getByTestId('section-planner'), 'the front page is skipped').toHaveCount(0)
  await expect(await characterField(page, 'Race')).toHaveValue('Draenei')
  await expect(await characterField(page, 'Class')).toHaveValue('Mage')
  await expect(page.locator('.character-strip-meta'), 'the build brought its profession').toContainText('Enchanting')
  await expect(slotCell(page, 'Head')).toContainText("Merciless Gladiator's Silk Cowl")

  // The fragment is consumed: left in place, a reload would re-import it over any changes since.
  await expect.poll(() => page.evaluate(() => window.location.hash)).toBe('')
})

test('a broken build link says so on the front page, and loads nothing', async ({ page }) => {
  await page.goto('/#build=1.this-was-cut-off-by-a-chat-app')

  const notice = page.getByTestId('share-notice')
  await expect(notice).toHaveAttribute('role', 'alert')
  await expect(notice).toContainText('could not be read')
  await expect(notice).toContainText('Nothing was loaded')
  await expect(page.getByTestId('section-planner'), 'you land where a normal visit does').toBeVisible()

  await page.getByTestId('share-notice-dismiss').click()
  await expect(notice).toHaveCount(0)
})

test('a build link pasted into an open tab loads too', async ({ page }) => {
  const value = await encodeBuildForLink(
    serializeBuild({
      character: { faction: 'Horde', race: 'Troll', className: 'Hunter', spec: 'Marksmanship' },
      gear: emptyGear,
      activeBuffIds: [],
      activeConsumableIds: [],
      activeTargetDebuffIds: [],
      talentPoints: {},
      target: { level: 73, armor: 7700 },
    }),
  )

  // Already in the app as someone else; only the fragment changes, so this arrives as `hashchange`.
  await openApp(page)
  await page.evaluate((hash) => {
    window.location.hash = hash
  }, `build=${value}`)

  await expect(page.getByTestId('share-notice')).toContainText('Loaded a shared build')
  await expect(await characterField(page, 'Class')).toHaveValue('Hunter')
  await expect(await characterField(page, 'Specialization')).toHaveValue('Marksmanship')
})

test('the Build panel shares only the build on screen, and no longer promises an autosave', async ({ page }) => {
  await openApp(page)
  await openPlannerView(page, 'Build')

  /*
   * The panel used to say the build was "saved to this browser automatically and restored next visit".
   * Nothing in the app autosaves — a load starts clean on purpose — so it was promising to keep work it
   * would throw away on the next reload.
   */
  const copy = page.getByTestId('build-panel-copy')
  await expect(copy).toContainText('Nothing is saved automatically')
  await expect(page.getByRole('region', { name: 'Build', exact: true })).not.toContainText('restored next visit')

  // The link is on screen from the start (port step 6, the share card) and is made again whenever the
  // build changes, so it never describes a character that no longer exists.
  const link = page.getByTestId('build-share-link')
  await expect(link).toHaveValue(/#build=/)
  const before = await link.inputValue()
  await (await characterField(page, 'Specialization')).selectOption('Arms')
  await expect(link).not.toHaveValue(before)
  await expect(link).toHaveValue(/#build=/)
})

/*
 * Fixes from the 2026-09-21 usability study (docs/research/USABILITY-STUDY.md). Each problem was seen by a
 * participant and reproduced by the observer before it was fixed, and each test here was confirmed to
 * fail without its fix.
 */

test('the top item in an empty slot can be equipped by clicking it, and Empty takes it off again', async ({ page }) => {
  /*
   * An empty slot's list held a value no option matched, and React answers that by selecting the first
   * enabled option. So the highest item level sat highlighted while the slot said Empty, and clicking
   * it — the item most players reach for first — changed nothing and fired no change event. Two of
   * twelve study participants hit it on their first click.
   *
   * Clicked here the way a person clicks it. `selectOption` sets the value directly, which is why the
   * suite never noticed: every gear test goes through it.
   */
  await openApp(page)
  await openSlot(page, 'Head')
  const list = page.getByLabel('Head', { exact: true })
  await expect(list, 'an empty slot shows as empty, with no item pretending to be chosen').toHaveValue('empty-slot:Head')

  const top = list.locator('option').nth(1)
  const topName = ((await top.textContent()) ?? '').replace(/^\[\d+\]\s*/, '').trim()
  await top.click()
  await expect(list).not.toHaveValue('empty-slot:Head')
  await closeSlot(page)
  await expect(slotCell(page, 'Head')).toContainText(topName)

  await openSlot(page, 'Head')
  await page.getByLabel('Head', { exact: true }).locator('option').first().click()
  await closeSlot(page)
  await expect(slotCell(page, 'Head'), 'choosing Empty takes the item off again').toContainText('empty')
})

test('a section opens at its top, and choosing the section you are in returns to its start', async ({ page }) => {
  /*
   * The address never changes, so the browser carried the last page's scroll into the next section:
   * three study participants landed at the bottom of a page with no heading in sight, one on Raids at
   * 522 of 522px. And choosing the section you were already in did nothing — a participant deep in the
   * Herbalism guide tapped Professions expecting the list, and stayed exactly where she was.
   */
  await openApp(page, 'tierlists')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  expect(await page.evaluate(() => window.scrollY), 'the tier lists are long enough to scroll').toBeGreaterThan(200)

  const main = page.getByRole('navigation', { name: 'Main sections' })
  await main.getByRole('button', { name: 'Raids', exact: true }).click()
  await expect(page.locator('#journal-title')).toHaveText('Hydross the Unstable')
  expect(await page.evaluate(() => window.scrollY), 'Raids opens at its top, not where the tier lists were left').toBe(0)

  // Raids keeps its chosen raid in the app; choosing Raids again goes back to its first raid's first boss.
  await page.getByTestId('raid-pick-karazhan').click()
  await expect(page.locator('#journal-title')).toHaveText('Attumen the Huntsman')
  await main.getByRole('button', { name: 'Raids', exact: true }).click()
  await expect(page.locator('#journal-title')).toHaveText('Hydross the Unstable')

  /*
   * Professions keeps its profession in the app (port step 3): the icons are always at the top of
   * the window, so the same tap returns to the top with the list back on the step your skill is on.
   */
  await main.getByRole('button', { name: 'Professions', exact: true }).click()
  await page.getByTestId('profession-pick-herbalism').click()
  await expect(page.getByRole('heading', { name: 'Herbalism', exact: true })).toBeVisible()
  await page.locator('.pw-row').last().click()
  await expect(page.locator('.pw-row').last()).toHaveAttribute('aria-current', 'true')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await main.getByRole('button', { name: 'Professions', exact: true }).click()
  await expect(page.getByTestId('profession-pick-herbalism'), 'the profession icons, at the top').toBeVisible()
  await expect(page.locator('.pw-row').first(), 'back on the step your skill is on').toHaveAttribute('aria-current', 'true')
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('keyboard focus on the character selects can be seen', async ({ page }) => {
  /*
   * The only mark focus made on a select was a border shift, and on the rail's already-light border it
   * showed nothing: the keyboard-only study participant tabbed onto all four and could not find focus
   * on any. Reached here with Tab from the control before them, because `:focus-visible` is a keyboard
   * question — a programmatic focus would not answer it.
   */
  await openApp(page)
  await page.getByTestId('character-edit').click()
  await page.getByTestId('character-edit').focus()
  await page.keyboard.press('Tab')

  const focused = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const style = getComputedStyle(el)
    return { tag: el.tagName, outline: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) }
  })
  expect(focused.tag, 'Tab from "Change character" lands on the Faction select').toBe('SELECT')
  expect(focused.outline, 'a keyboard-focused select draws an outline').not.toBe('none')
  expect(focused.width).toBeGreaterThanOrEqual(2)
})

test('a boss with no art gets its raid’s art and a number, not an empty black panel', async ({ page }) => {
  /*
   * The study's finding 7, from the participant who read the Serpentshrine page as broken: those
   * cards were 400px of black under a gradient, because the page built every card's background from
   * `raids/bosses/<id>.jpg` whether the file existed or not. Eleven encounters are still waiting on
   * art, and eleven 404s looked exactly like a failed page.
   *
   * In the boss journal (2026-10-13) a boss without art gets the raid's own art behind its banner,
   * under a heavier scrim, and its number in the portrait; nothing is requested that does not exist.
   */
  await page.goto('/?simulation=1')
  await page.getByTestId('section-raids').click()
  await expect(page.getByTestId('raid-pick-serpentshrine-cavern')).toHaveAttribute('aria-pressed', 'true')

  await page.getByTestId('journal-page-the-lurker-below').click()
  await expect(page.locator('.journal-banner')).toHaveClass(/journal-banner-plain/)
  await expect(page.locator('.journal-banner')).toHaveAttribute('style', /raids\/serpentshrine-cavern\.jpg/)

  // It keeps everything it said: the portrait carries the encounter's number instead of a picture.
  const lurker = page.getByTestId('journal-page-the-lurker-below')
  await expect(lurker).toContainText('The Lurker Below')
  await expect(lurker).toContainText(/\d+ drops/)
  await expect(lurker.locator('.journal-portrait')).toHaveText('02')

  // And nothing is requested for art that does not exist, which is what made this look broken.
  const requested = await page.evaluate(() =>
    performance.getEntriesByType('resource').filter((entry) => entry.name.includes('/raids/bosses/')).length,
  )
  expect(requested, 'no 404s behind the bosses').toBe(0)
})

test('a raid with some art shows it, and only the bosses without fall back', async ({ page }) => {
  // Karazhan is the mixed case: ten encounters have panels, Nightbane does not.
  await page.goto('/?simulation=1')
  await page.getByTestId('section-raids').click()
  await page.getByTestId('raid-pick-karazhan').click()

  await page.getByTestId('journal-page-attumen-the-huntsman').click()
  await expect(page.locator('.journal-banner')).not.toHaveClass(/journal-banner-plain/)
  await expect(page.locator('.journal-banner')).toHaveAttribute('style', /raids\/bosses\/attumen-the-huntsman\.jpg/)
  await expect(page.getByTestId('journal-page-attumen-the-huntsman').locator('.journal-portrait')).toHaveAttribute(
    'style',
    /attumen-the-huntsman\.jpg/,
  )

  await page.getByTestId('journal-page-nightbane').click()
  await expect(page.locator('.journal-banner')).toHaveClass(/journal-banner-plain/)
  await expect(page.getByTestId('journal-page-nightbane').locator('.journal-portrait')).not.toHaveAttribute('style', /.+/)
})

test('the boss art manifest matches the files on disk', () => {
  /*
   * The manifest is what the app checks before pointing at a picture, and it is generated by the
   * same script that writes the pictures. Art dropped in without a re-run — or a re-run whose files
   * did not land — would put the two out of step, and the symptom is the black panel this replaced.
   */
  const onDisk = new Set(
    readdirSync(resolve(process.cwd(), 'public/raids/bosses'))
      .filter((file) => file.endsWith('.jpg'))
      .map((file) => file.replace(/\.jpg$/, '')),
  )

  for (const bossId of bossArtManifest.bossIds) {
    expect(onDisk.has(bossId), `${bossId} is in the manifest but not in public/raids/bosses`).toBe(true)
  }
  expect(bossArtManifest.bossIds.length, 'and every vendored panel is listed').toBe(onDisk.size)
  for (const bossId of onDisk) expect(hasBossArt(bossId), `${bossId} is vendored but not listed`).toBe(true)
})

test('the in-game export imports as the character it came from', () => {
  /*
   * The real export from the owner's level 70 Troll Enhancement Shaman, taken on client 2.5.6.69795
   * and committed at `addon/verify/real-export.json`. This is the fixture the converter exists for:
   * a reconstruction proves the code runs, a real string proves the game and the planner agree.
   */
  const result = parseAddonExport(JSON.stringify(realExport))
  if (!result.ok) throw new Error(result.error)

  expect(result.build.character).toMatchObject({
    faction: 'Horde',
    race: 'Troll',
    className: 'Shaman',
    // The game has no spec in TBC. 2 / 45 / 14 across the trees names this one.
    spec: 'Enhancement',
  })
  expect(result.specChoice, 'the talents name the spec outright, so nothing to ask').toBeUndefined()
  expect(result.build.character.professions).toEqual(['Blacksmithing', 'Leatherworking'])

  // 21 talents, 61 points — the level-70 budget spent exactly.
  expect(Object.keys(result.build.talentPoints ?? {})).toHaveLength(21)
  expect(Object.values(result.build.talentPoints ?? {}).reduce((sum, rank) => sum + rank, 0)).toBe(61)

  // Sixteen of seventeen slots filled. The seventeenth is the trinket below.
  expect(Object.keys(result.build.gear)).toHaveLength(16)
  expect(result.build.gear.Head).toMatchObject({ itemId: 'cataclysm-helm', enchantId: 'glyph-of-ferocity' })
  expect(result.build.gear.Head?.gemIds).toHaveLength(2)
  // Slot 18 is Relic for a Shaman and Ranged for everyone else; the game gives both the same id.
  expect(result.build.gear.Relic, 'slot 18 read as a Relic, not a bow').toBeTruthy()
  expect(result.build.gear.Ranged).toBeUndefined()
})

test('the import wears later-phase gear and says the rankings do not cover it', () => {
  /*
   * Eight of the owner's sixteen items are Phase 3, and `validateBuild` would drop every one of
   * them — which would hand someone a half-naked copy of their own character. The decision on
   * 2026-09-28 was to wear them and be honest about which half of the app stops at Phase 2.
   */
  const result = parseAddonExport(JSON.stringify(realExport))
  if (!result.ok) throw new Error(result.error)

  expect(result.build.gear['Main Hand'], "the Vengeful Gladiator's weapon is equipped, not dropped").toBeTruthy()
  expect(result.build.gear['Trinket 2'], 'Madness of the Betrayer too').toBeTruthy()

  const phaseNote = result.issues.find((issue) => issue.message.includes('later phase'))
  expect(phaseNote?.message, 'one sentence for all eight').toContain('8 items are from a later phase')
  expect(phaseNote?.message, 'and it says what still works').toMatch(/equipped and their stats count/)
})

test('the import names what it could not take, rather than leaving a hole', () => {
  // Empty Mug of Direbrew was added in patch 2.5.6 itself, so a catalogue ingested from an earlier
  // snapshot cannot contain it. Reported by id, with the slot, instead of a silently empty trinket.
  const result = parseAddonExport(JSON.stringify(realExport))
  if (!result.ok) throw new Error(result.error)

  const missing = result.issues.find((issue) => issue.message.includes('281739'))
  expect(missing?.slot).toBe('Trinket 1')
  expect(missing?.message).toContain('not in this planner')
  expect(result.build.gear['Trinket 1']).toBeUndefined()
})

test('an export the planner cannot read is refused with a reason', () => {
  expect(parseAddonExport('not json')).toMatchObject({ ok: false, error: expect.stringContaining('valid JSON') })
  expect(parseAddonExport('{"format":"something-else"}')).toMatchObject({
    ok: false,
    error: expect.stringContaining('not a Project Defeat character export'),
  })
  // A newer addon may carry fields this build cannot read; importing the recognised half is how a
  // character arrives subtly wrong.
  expect(parseAddonExport('{"format":"project-defeat-character","formatVersion":99}')).toMatchObject({
    ok: false,
    error: expect.stringContaining('format version 99'),
  })
})

test('the front page takes an in-game export instead of making you build one first', async ({ page }) => {
  /*
   * The arrival that matters: someone who already plays this character should not have to walk four
   * creation steps to build a character they are about to replace. Pasting the export **is**
   * creation, so it skips the picker and the creator together.
   */
  await page.goto('/?simulation=1')

  await page.getByTestId('front-import-open').click()
  await page.getByTestId('front-import-input').fill(JSON.stringify(realExport))
  await page.getByTestId('front-import-submit').click()

  // Straight into the planner, wearing the character — no section picker, no creation steps.
  await expect(page.getByTestId('character-name')).toHaveText('Troll Enhancement Shaman')
  await expect(page.getByTestId('section-planner'), 'the front page is behind us').toHaveCount(0)
  await expect(page.getByTestId('character-creator'), 'and so is creation').toHaveCount(0)

  const notice = page.getByTestId('share-notice')
  await expect(notice, 'the banner says where it came from').toContainText('Loaded your character from the game')
  await expect(notice, 'and carries what could not be taken').toContainText('281739')

  await expect(slotCell(page, 'Head')).toContainText('Cataclysm Helm')
})

test('a bad paste on the front page says so and stays put', async ({ page }) => {
  await page.goto('/?simulation=1')
  await page.getByTestId('front-import-open').click()

  await page.getByTestId('front-import-input').fill('not a character')
  await page.getByTestId('front-import-submit').click()
  await expect(page.getByTestId('front-import-error')).toContainText(/valid JSON/i)
  await expect(page.getByTestId('section-planner'), 'and nothing was loaded').toBeVisible()

  // A saved build is not an in-game export, and the message should not pretend otherwise.
  await page.getByTestId('front-import-input').fill('{"version":1,"character":{}}')
  await page.getByTestId('front-import-submit').click()
  await expect(page.getByTestId('front-import-error')).toContainText(/not a Project Defeat character export/i)
})

test('a character pasted from the addon arrives in the planner', async ({ page }) => {
  /*
   * The whole point of the addon, end to end: the string the owner copied out of the game with
   * /pdexport, pasted into the same box a saved build goes in, produces their character.
   *
   * One box for both formats, because "which of these two boxes does my clipboard belong in" is not
   * a question a player should have to answer.
   */
  await openApp(page)
  await openPlannerView(page, 'Build')

  await page.getByTestId('build-import-input').fill(JSON.stringify(realExport))
  await page.getByTestId('build-import-button').click()
  await page.getByTestId('build-import-load').click()

  const status = page.getByTestId('build-status')
  await expect(status).toContainText(/Build loaded/i)
  await expect(status, 'the notes are notes, not dropped slots').toContainText(/Loaded, with \d+ notes/i)
  await expect(status, 'and it says which half of the app stops at Phase 2').toContainText(/rankings and the upgrade finder only cover Phase 2/i)

  // The character the string came from, not the Fury Warrior the test started as.
  await expect(page.getByTestId('character-name')).toHaveText('Troll Enhancement Shaman')

  await openPlannerView(page, 'Gear')
  await expect(slotCell(page, 'Head')).toContainText('Cataclysm Helm')
  await expect(slotCell(page, 'Head'), 'the enchant came with it').toContainText('Glyph of Ferocity')
  await expect(slotCell(page, 'Main Hand'), 'Phase 3 weapons are worn, not stripped').toContainText(
    "Vengeful Gladiator's Right Ripper",
  )
})

test('an addon export with no spec to infer asks instead of guessing', async ({ page }) => {
  /*
   * TBC has no spec — only three trees and where the points went — so a character who has spent
   * nothing has no answer to infer. A silently wrong spec would drive every ranking on every other
   * screen, which is the class of quiet wrong answer the usability study kept finding.
   */
  await openApp(page)
  await openPlannerView(page, 'Build')

  const untalented = { ...realExport, talents: [] }
  await page.getByTestId('build-import-input').fill(JSON.stringify(untalented))
  await page.getByTestId('build-import-button').click()

  const choice = page.getByTestId('build-spec-choice')
  await expect(choice).toContainText(/spent no talent points/i)
  await expect(choice.getByRole('button')).toHaveCount(3)

  // Asked in the report, before anything loads (port step 6): pick, then load.
  await page.getByTestId('build-spec-restoration').click()
  await page.getByTestId('build-import-load').click()
  await expect(page.getByTestId('character-name')).toHaveText('Troll Restoration Shaman')
})

test('the Race step says which classes each race can play', async ({ page }) => {
  /*
   * The owner's heuristic evaluation, finding 1: the step promises that "your race decides which
   * classes you can take", and then showed nothing about it — so comparing two races meant going
   * forward to the Class step and back for each one.
   *
   * Checked against the same function the Class step filters by, so the two can never disagree.
   */
  await page.goto('/?simulation=1')
  await page.getByTestId('section-planner').click()
  await page.getByTestId('creator-next').click()

  const draenei = page.getByTestId('creator-option-draenei')
  for (const className of getClassesForRace('Draenei')) {
    await expect(draenei, `Draenei can play ${className}`).toContainText(className)
  }
  await expect(draenei, 'and cannot play Warlock').not.toContainText('Warlock')
  await expect(page.getByTestId('creator-option-human'), 'Alliance Shaman is Draenei only').not.toContainText('Shaman')
})

test('the Specialization step says what each spec is for', async ({ page }) => {
  /*
   * A first-time player in the usability study picked Holy because it "sounded like healing", and
   * the owner's evaluation found the same gap from the other side: "there is no information telling
   * me what the difference between the specializations are".
   *
   * The role and the spec's signature ability are facts this repo already holds, so the step can
   * state them without waiting on sourced playstyle prose for all 27 specs.
   */
  await page.goto('/?simulation=1')
  await page.getByTestId('section-planner').click()
  await page.getByTestId('creator-next').click()
  await page.getByTestId('creator-next').click()
  await page.getByTestId('creator-option-priest').click()
  await page.getByTestId('creator-next').click()

  await expect(page.getByTestId('creator-option-holy'), 'Holy really is the healing one').toContainText('Healer')
  await expect(page.getByTestId('creator-option-shadow')).toContainText('Caster DPS')
  // The ability is the other half: it says what the spec actually presses.
  await expect(page.getByTestId('creator-option-shadow')).toContainText(
    getSignatureAbility('Priest', 'Shadow')?.name ?? 'no signature ability recorded',
  )
})

test('choosing an item needs no confirmation, because nothing is covering the answer', async ({ page }) => {
  /*
   * Two of the owner's five findings were about the overlay this replaced. Choosing an item had no
   * confirmation — "the only way for them to know is to click the × or click outside the window,
   * which closes the window and shows the item has been selected" — and opening a slot gave you "a
   * window with a lot of information, nothing of which guides them in a direction they should go".
   *
   * A pane answers the first by construction and the second with a sentence.
   */
  await openApp(page)
  await openSlot(page, 'Head')

  const pane = page.locator('.slot-pane')
  await expect(pane, 'it says what to do here').toContainText('Pick an item')
  await expect(pane, 'and that choices land as you make them').toContainText(/applies as you make it/i)

  // The row is readable while the pane is open: that is the whole difference from an overlay.
  const row = slotCell(page, 'Head')
  await expect(row).toBeVisible()
  await expect(row, 'and it is marked as the one being edited').toHaveAttribute('aria-expanded', 'true')

  const clear = await page.evaluate(() => {
    const list = document.querySelector('.gear-list')!.getBoundingClientRect()
    const box = document.querySelector('.slot-pane')!.getBoundingClientRect()
    return list.right <= box.left || box.right <= list.left
  })
  expect(clear, 'the pane does not cover the list it belongs to').toBe(true)

  /*
   * Choose, and read the answer off the list rather than off a confirmation. Taken by position
   * rather than by item id: which helm tops a Warrior's list is the catalogue's business and moves
   * when it is re-ingested, and this test is about the answer arriving, not about which one it is.
   */
  const picker = page.getByLabel('Head', { exact: true })
  await picker.selectOption({ index: 1 })
  const chosen = (await picker.locator('option:checked').innerText()).replace(/^\[\d+\]\s*/, '')

  await expect(row, 'the row answers, with the pane still open').toContainText(chosen)
  await expect(pane).toBeVisible()
})

test('opening a slot takes the keyboard with it, and Escape gives it back', async ({ page }) => {
  // A dialog had one real advantage: a keyboard user knew where they had arrived. Losing the overlay
  // is not a reason to lose that.
  await openApp(page)
  await slotCell(page, 'Head').click()

  await expect(page.locator('.slot-pane')).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(page.locator('.slot-pane')).toHaveCount(0)

  /*
   * And focus comes back to the row it came from. Without this the browser drops it to the top of
   * the document when the pane stops existing, which is where the keyboard work of 2026-09-26 left
   * the last open item in this group: one press of Tab from the skip link, every time you close a
   * slot.
   */
  await expect(slotCell(page, 'Head'), 'focus returns to the slot that opened it').toBeFocused()
})

test('an empty planner offers to fill itself, and the offer goes once taken', async ({ page }) => {
  /*
   * The owner's heuristic evaluation asked, at the gear popup, "how do I know what item to select".
   * Seventeen empty rows do not answer it, and two participants in the usability study asked for
   * "equip this whole list" by name. This is that, on the screen where the question is asked.
   */
  await openApp(page)

  const offer = page.getByTestId('gear-empty')
  await expect(offer).toBeVisible()
  await expect(offer, 'it names the list it would use').toContainText('Fury Warrior')

  await page.getByTestId('equip-recommended').click()

  await expect(offer, 'and is gone once the screen has something on it').toHaveCount(0)
  await expect(slotCell(page, 'Head')).toContainText('Destroyer Battle-Helm')
  // The enchant the ranked list recommends comes with the item, exactly as the per-item Equip button
  // on Ranked Gear applies it.
  await expect(slotCell(page, 'Head')).toContainText('Glyph of Ferocity')
  await expect(await railStat(page, 'attack-power'), 'the totals move with it').not.toHaveText('480')
})

test('a recommended set fills both rings and both trinkets, not just the first of each', async ({ page }) => {
  /*
   * **Rings and trinkets are named once and worn twice.** A ranked list gives "Finger 1" a rank 1 and
   * a rank 2; both are rings, and the second hand takes the second ring. Keying the set off the slot
   * as written left Finger 2 and Trinket 2 empty with nothing on screen saying why, which reads as
   * the button half working.
   */
  await openApp(page)
  await page.getByTestId('equip-recommended').click()

  const names = await page.locator('.gear-row-item').allInnerTexts()
  expect(names.filter((name) => name === 'empty'), 'every slot the list names is filled').toEqual([])

  const finger1 = await slotCell(page, 'Finger 1').locator('.gear-row-item').innerText()
  const finger2 = await slotCell(page, 'Finger 2').locator('.gear-row-item').innerText()
  expect(finger2, 'the second hand takes the next ring down, not the same one').not.toBe(finger1)

  const trinket1 = await slotCell(page, 'Trinket 1').locator('.gear-row-item').innerText()
  const trinket2 = await slotCell(page, 'Trinket 2').locator('.gear-row-item').innerText()
  expect(trinket2).not.toBe(trinket1)
})

test('a recommended set cannot hand you an enchant your character may not wear', async ({ page }) => {
  // The list recommends ring enchants, which only an Enchanter may wear. Equipping a whole set is no
  // more allowed to apply one than choosing the enchant by hand is.
  await openApp(page)
  await page.getByTestId('equip-recommended').click()

  await expect(slotCell(page, 'Finger 1'), 'no ring enchant without Enchanting').not.toContainText('Ring - Stats')
  await openSlot(page, 'Finger 1')
  await expect(page.getByTestId('pane-enchant-locked')).toContainText(/Enchanting/)
  await closeSlot(page)
})

test('a keyboard reaches the section tabs without walking the page', async ({ page }) => {
  /*
   * The keyboard-only participant in the 2026-09-21 usability study spent his entire 40-action budget
   * inside the rail — four selects, ten profession toggles, the stat list, a "show more" — and never
   * reached the Talents tab he came for. The rail is gone and the skip link stays: it is the bypass
   * for anyone whose traversal starts at the top of the document, and on Raids there is still a list
   * of raids in front of the content.
   *
   * Driven with real key presses, because a skip link is only worth anything to the keyboard.
   *
   * **This used to reach the top of the document by closing a gear popup**, which dropped focus to
   * the body when the Close button stopped existing. Closing a slot now hands focus back to the row
   * it came from, so that route is gone — the fix removed the symptom the test was riding on. Asked
   * backwards instead: what does the keyboard reach *before* the main pane?
   */
  await openApp(page)

  const plannerTab = page
    .getByRole('navigation', { name: 'Main sections' })
    .getByRole('button', { name: 'Character Planner', exact: true })

  // Arriving in the shell leaves focus in the main pane, so the tabs are two presses away: the
  // wordmark (the way back to the front door, since the 2026-10-12 top bar) and then the sections.
  await page.keyboard.press('Tab')
  await expect(page.getByTestId('brand-home'), 'the first press after arriving is the wordmark').toBeFocused()
  await page.keyboard.press('Tab')
  await expect(plannerTab, 'and the second a section tab').toBeFocused()

  // And nothing tabbable sits in front of the main pane except the way past it.
  await page.locator('#app-main').focus()
  await page.keyboard.press('Shift+Tab')
  const skip = page.getByRole('link', { name: /skip to the main content/i })
  await expect(skip, 'the skip link is what precedes the content').toBeFocused()

  // It is parked off-screen until focused, and a skip link nobody can see is no use to a sighted
  // keyboard user, so check it actually arrives in the viewport rather than merely existing.
  const box = await skip.boundingBox()
  expect(box, 'the skip link has a box to show').toBeTruthy()
  expect(box!.x, 'focusing it brings it on screen horizontally').toBeGreaterThanOrEqual(0)
  expect(box!.y, 'and vertically').toBeGreaterThanOrEqual(0)

  await page.keyboard.press('Enter')
  await expect(page.locator('#app-main'), 'following it lands in the main pane').toBeFocused()

  await page.keyboard.press('Tab')
  await expect(page.getByTestId('brand-home'), 'then the wordmark').toBeFocused()
  await page.keyboard.press('Tab')
  await expect(plannerTab, 'so three presses reach the navigation').toBeFocused()

  /*
   * Raids kept a rail of raids in front of the main pane until 2026-10-13; the ported Raids tab picks
   * its raid in its own header, so on Raids too nothing tabbable stands before the main pane but the
   * skip link.
   */
  await sectionTab(page, 'Raids').click()
  await expect(page.locator('aside.rail')).toHaveCount(0)
  await page.locator('#app-main').focus()
  await page.keyboard.press('Shift+Tab')
  await expect(skip, 'the skip link is still what precedes the content').toBeFocused()
})

test('swapping the whole screen takes focus with it', async ({ page }) => {
  /*
   * The app replaces the entire view three times — front page to shell, shell to creation, creation
   * back to shell — and each time the control that was pressed stops existing, so focus fell to the
   * page body. The screen reader participant pressed Enter on a section and heard nothing at all, with
   * no way to know the page had changed.
   */
  await page.goto('/?simulation=1')

  // Front page to a section: focus lands in the new screen, not on the body.
  await page.getByTestId('section-raidcomp').click()
  await expect(page.locator('#app-main')).toBeFocused()

  // Into creation, which is a screen of its own rather than a panel.
  await page.getByRole('navigation', { name: 'Main sections' }).getByRole('button', { name: 'Character Planner', exact: true }).click()
  await expect(page.getByTestId('character-creator')).toBeFocused()

  // And back out of it once the character exists.
  await completeCharacterCreation(page)
  await expect(page.locator('#app-main')).toBeFocused()

  /*
   * Not on a tab change, though. The tab strip stays mounted, so the button keeps focus, and dragging
   * focus into the panel would cost a keyboard user their place in the strip.
   */
  const tabs = page.getByRole('navigation', { name: 'Main sections' })
  await tabs.getByRole('button', { name: 'Raids', exact: true }).click()
  await expect(tabs.getByRole('button', { name: 'Raids', exact: true })).toBeFocused()
})

test('the simulator says when no weapon is equipped, and says why an ability was dropped', async ({ page }) => {
  /*
   * All five participants who ran the simulator in the study had an empty weapon slot, and each was
   * handed a confident number — 28 to 76 DPS — with nothing on screen connecting the two. Two took it
   * for a broken tool. The number was right for what it was given.
   *
   * The dropped-ability reason mattered just as much: "Not included: Whirlwind (used on its 10s
   * cooldown)" is the ability's usage rate, not the reason it was left out, and the study's most
   * expert participant read it as the model not having Whirlwind at all.
   */
  await openApp(page)
  await runSimulation(page)

  const warning = page.getByTestId('simulation-missing-weapon')
  await expect(warning).toContainText('No main-hand weapon is equipped')
  await expect(page.getByTestId('simulation-summary'), 'and the dropped ability says the weapon is why').toContainText(
    'it scales off weapon damage, and no weapon is equipped',
  )

  // Dressed, the warning goes and Whirlwind is in the estimate rather than excluded from it.
  await openPlannerTab(page)
  await equipDefaultGear(page)
  await runSimulation(page)
  await expect(warning).toHaveCount(0)
  await expect(page.getByTestId('simulation-damage-sources')).toContainText('Whirlwind')

  /*
   * The headline figure's 44px mono belongs to the headline figure. Written as a descendant rule it
   * caught every `strong` in the card and outranked their own styles: measured on the live page, the
   * spec note's heading and every DPS figure in the damage table were being drawn at display size,
   * which is what made the note look broken on a phone.
   */
  const sizes = await page.evaluate(() => {
    const px = (selector: string) => {
      const element = document.querySelector(selector)
      return element ? Number.parseFloat(getComputedStyle(element).fontSize) : 0
    }
    return {
      score: px('[data-testid="simulation-score"]'),
      note: px('.simulation-spec-note strong'),
      damage: px('.damage-source-dps'),
    }
  })
  expect(sizes.score, 'the score is the headline figure').toBeGreaterThan(30)
  expect(sizes.note, 'the spec note is prose, not a headline figure').toBeLessThan(20)
  expect(sizes.damage, 'the damage table is a table, not a headline figure').toBeLessThan(20)
})

test('the simulator will not score a character nobody made', async ({ page }) => {
  /*
   * A participant came for the tier list, tapped Simulation out of curiosity without making a
   * character, and was shown an estimate for the default Fury Warrior — Bloodthirst and Whirlwind
   * explained to a Warlock player. The planner has always opened creation first; the simulator is
   * about the same character and now does too.
   */
  await page.goto('/?simulation=1')
  await page.getByTestId('section-tierlists').click()
  await expect(page.getByRole('heading', { name: 'DPS tier list' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Main sections' }).getByRole('button', { name: 'Simulation', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Faction', exact: true }), 'creation, not a stranger’s DPS').toBeVisible()
  await expect(page.getByTestId('simulation-score')).toHaveCount(0)
})

test('the planner points at the rest of the stats in words a visitor knows', async ({ page }) => {
  /*
   * "The rail carries all twenty-six." stopped five of twelve study participants: "rail" is this
   * project's own name for the sidebar, and the count would go stale with the first stat added.
   *
   * The sentence is gone with the sidebar and the second stat block it belonged to. What replaced it
   * has the same job — say where the other stats are — so it gets the same check: no house jargon,
   * and the pointer has to be true.
   */
  await openApp(page)
  const toggle = page.getByTestId('stat-bar-toggle')
  await expect(toggle).toContainText(/^All \d+ stats$/)
  await expect(page.getByRole('main'), 'nothing calls anything a rail').not.toContainText(/rail/i)

  await toggle.click()
  await expect(page.getByTestId('stat-strength'), 'and the stats it promised are there').toBeVisible()
})

test('the phase is stored once, and rankings, tier lists and raids are keyed by it', () => {
  /*
   * Track A of `PLAN_FOR_CURRENT_ITERATION.md` (2026-12-14), packages 1 and 2. Nothing a player sees
   * changes: the phase is still 2. What changes is that moving it is one edit, and that a later
   * phase's data can sit beside today's without showing until it does.
   */
  expect(PHASES.map((phase) => phase.id), "the catalogue's numbering, one to five").toEqual([1, 2, 3, 4, 5])
  expect(CURRENT_PHASE).toBe(2)
  expect(getPhase(CURRENT_PHASE).raids).toEqual(['Serpentshrine Cavern', 'Tempest Keep: The Eye'])
  expect(PHASE_LABEL).toBe('TBC Classic · Phase 2')
  expect(defaultMaxPhase, 'the gear ceiling reads it').toBe(CURRENT_PHASE)

  // Package 1's check (d): no second place in src/ stores the phase as a number.
  const stored = readdirSync(resolve(process.cwd(), 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.(ts|tsx)$/.test(file))
    .filter((file) => /^\s*(export\s+)?const\s+\w*PHASE\w*\s*(:\s*\w+\s*)?=\s*\d/im.test(readFileSync(resolve(process.cwd(), 'src', file), 'utf8')))
    .map((file) => file.replaceAll('\\', '/'))
  // The logs reference also records the phase it was read for, as it records the date: a datum about
  // that read, not the app's phase.
  expect(stored, "only phase.ts stores the app's phase").toEqual(['domain/phase.ts', 'domain/simulation/dpsReference.ts'])

  // And no screen types the phase into its words (the Day 44 Track A check found 19 that did). Two
  // lines state a Phase 2 game fact, Seal of Blood being Horde-only, which question 16 may change.
  const typed = readdirSync(resolve(process.cwd(), 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => /^(features|components)[\\/].*\.(ts|tsx)$/.test(file))
    .flatMap((file) =>
      readFileSync(resolve(process.cwd(), 'src', file), 'utf8')
        .split(/\r?\n/)
        .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
        .filter((line) => /Phase 2\b|phase [!=]== 2\b/.test(line) && !line.includes('Seal of Blood is Horde-only in Phase 2'))
        .map((line) => `${file.replaceAll('\\', '/')}: ${line.trim().slice(0, 80)}`),
    )
  expect(typed, 'screen text reads the phase from phase.ts or from its data').toEqual([])

  // Package 2: every list carries its phase, and the lookups pick by it.
  expect(allBisLists.every((list) => list.phase === 2), 'every ranked list today is Phase 2').toBe(true)
  expect(bisLists).toHaveLength(allBisLists.length)
  expect(getBisListForSpec('Warrior', 'Arms')?.phase).toBe(2)
  expect(getBisListForSpec('Warrior', 'Arms', 3), 'no Phase 3 list exists yet').toBeUndefined()
  expect(() => requireBisList('Warrior', 'Arms', 3)).toThrow('No Phase 3 BiS list for Warrior Arms')
  expect(allSpecTierLists.every((list) => list.phase === 2)).toBe(true)
  expect(getTierList('DPS')?.phase).toBe(2)
  expect(getTierList('DPS', 4)).toBeUndefined()

  // Raids: a later raid would sit in `allRaids` and stay off every screen until the phase reaches it.
  expect(sampleRaids.map((raid) => raid.id)).toEqual(allRaids.filter((raid) => raid.phase <= CURRENT_PHASE).map((raid) => raid.id))
  expect(sampleRaids).toHaveLength(5)
  const t6: RaidTier = 'T6'
  expect(t6, 'room for Hyjal and Black Temple').toBe('T6')
  expect(sampleRaids.every((raid) => raid.tier !== undefined), "every raid today has a tier set; Zul'Aman will not").toBe(true)
})

test("healing gear carries the tooltip's healing, not healing plus spell damage", () => {
  /*
   * wowsims' item data counts the damage half of "Increases healing done by up to X and damage done
   * by up to Y" as healing too, so Skyshatter Helmet came in at 159 healing for a tooltip's 119. The
   * item ingest takes the damage half back off, only where the result lands exactly on the tooltip
   * (895 items, 2026-12-14; `docs/research/track-a-catalogue-check.md`). Symmetric "damage and
   * healing up to Z" lines were always right and are left alone.
   */
  const raw = (wowItemId: number) =>
    (rawCatalogueJson as { items: { wowItemId: number; stats?: { healingPower?: number; spellPower?: number } }[] }).items.find(
      (item) => item.wowItemId === wowItemId,
    )?.stats
  expect(raw(31012), 'Skyshatter Helmet: "healing up to 119 and damage up to 40"').toMatchObject({ healingPower: 119, spellPower: 40 })
  expect(raw(29307), 'Band of Eternity, a Phase 2 ring: "healing up to 55 and damage up to 19"').toMatchObject({ healingPower: 55 })
  expect(raw(16818), 'Netherwind Belt: "damage and healing up to 23", untouched').toMatchObject({ healingPower: 23, spellPower: 23 })
  // The override layer of hand-sourced items always used the tooltip's figure; the two now agree.
  expect(getItemByWowItemId(29991)?.stats.healingPower, 'Sunhawk Leggings, hand-sourced').toBe(108)
  expect(raw(29991)?.healingPower, 'Sunhawk Leggings, ingested').toBe(108)
})
