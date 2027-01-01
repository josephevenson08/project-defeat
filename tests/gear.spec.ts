import { expect, test, type Page } from '@playwright/test'
import phase3Export from '../addon/verify/real-export.json' with { type: 'json' }
import { bisLists, checklistTotals, gearChecklist, isNewerThanLists, rankedItems, rankedListsFor } from '../src/domain/bis'
import type { GearItem } from '../src/domain/gear/itemTypes'
import { parseAddonExport } from '../src/domain/builds/addonImport'
import { applySavedGear } from '../src/domain/builds/buildSerialization'
import type { CharacterProfile } from '../src/domain/character/characterTypes'
import { racesByClass } from '../src/domain/character/races'
import { getRoleForSpec, tbcClasses } from '../src/domain/character/tbcClasses'
import { dropIllegalEnchants } from '../src/domain/enchants/sampleEnchants'
import { getItemsForSlotAndCharacter, isItemAllowedForCharacter, normalizeGearForCharacter } from '../src/domain/gear/characterItemRules'
import { gearSlots } from '../src/domain/gear/gearSlots'
import { allItems, getItemById } from '../src/domain/gear/itemCatalogue'
import { sumGearStats } from '../src/domain/gear/gearStats'
import { emptyGear } from '../src/domain/gear/slotCompatibility'
import { getVisibleGearSlotsForSpec } from '../src/domain/gear/slotVisibility'
import { computeBaseMissChance, computeSkillDiff } from '../src/domain/simulation/attackTable'
import { RATING_PER_PERCENT } from '../src/domain/simulation/combatConstants'
import { hitCapFor } from '../src/domain/simulation/hitCap'
import { defaultSimulationTarget } from '../src/domain/simulation/sampleEncounters'
import { getTalentData } from '../src/domain/talents/sampleTalents'
import talentBuilds from '../src/domain/talents/talentBuilds.json' with { type: 'json' }
import { buildRecommendedSet } from '../src/features/gear/equipRecommendedSet'

/*
 * The Character Planner's Gear tab as decided on 2026-10-09 and ported in step 6 of
 * docs/design/PORT-PLAN.md: design B's character sheet, with design C's checklist behind a switch as
 * "What's left". These are the prototype's hands-on check (`checks/gear-handson.mjs`, run as `p`) on
 * the app's own data, with its real numbers: Destroyer Battle-Helm has 21 hit, Furious Gizmatic
 * Goggles 13, Glyph of Ferocity 16, and the recommended set totals 140 for a Fury Warrior. The slot
 * pane is the app's (the owner's call, 2026-10-19), so a swap there comes without gems or an enchant
 * and the checklist's fixes put the guide's back; the prototype's part-geared example is not ported.
 *
 * The hit cap is the simulator's own: the special-attack miss chance against a level 73 boss from
 * `attackTable.ts` (9%, with TBC's 1% hit suppression), at 15.8 rating a percent to the nearest point,
 * less 1% a rank of Precision, Heroic Presence and Improved Faerie Fire: 142 untalented and 95 with
 * Precision 3/3, the prototype's numbers.
 */

/*
 * Until 2026-12-21 each class had a list of what it could *not* use, and whatever a list forgot was
 * offered: 27 wands to a Warrior, shields to a Druid and a Priest, plate to a Mage, and a sword in the
 * off hand of every class. Two of this suite's own tests dressed a Mage and a Priest in plate and
 * passed. The expectations here are written out rather than read from the table they check.
 */
test('every spec is offered only what its class can wear', () => {
  const weights = ['Cloth', 'Leather', 'Mail', 'Plate']
  const heaviest: Record<string, string> = {
    Mage: 'Cloth', Priest: 'Cloth', Warlock: 'Cloth', Druid: 'Leather', Rogue: 'Leather',
    Hunter: 'Mail', Shaman: 'Mail', Paladin: 'Plate', Warrior: 'Plate',
  }
  const only: Record<string, string[]> = {
    Wand: ['Mage', 'Priest', 'Warlock'],
    Shield: ['Paladin', 'Shaman', 'Warrior'],
    Libram: ['Paladin'], Totem: ['Shaman'], Idol: ['Druid'],
    Bow: ['Hunter', 'Rogue', 'Warrior'], Thrown: ['Hunter', 'Rogue', 'Warrior'],
    Polearm: ['Hunter', 'Paladin', 'Warrior'],
  }
  const wrong = new Set<string>()
  const seen = new Set<string>()
  for (const { className, specs } of tbcClasses) {
    for (const spec of specs) {
      const dualWields = ['Hunter', 'Rogue', 'Warrior'].includes(className) || spec === 'Enhancement'
      for (const slot of gearSlots) {
        for (const item of getItemsForSlotAndCharacter(slot, className, spec)) {
          const type = item.weaponType ?? ''
          seen.add(`${className} ${item.armorType}`).add(`${className} ${type}`)
          if (weights.indexOf(item.armorType ?? '') > weights.indexOf(heaviest[className])) wrong.add(`${className}: ${item.armorType}`)
          if (only[type] && !only[type].includes(className)) wrong.add(`${className}: ${type}`)
          if (className === 'Rogue' && item.handType === 'Two Hand') wrong.add(`Rogue: two-handed ${type}`)
          if (slot === 'Off Hand' && !dualWields && type && !['Shield', 'Held In Off-hand', 'Other'].includes(type)) wrong.add(`${spec} ${className}: ${type} in the off hand`)
        }
      }
    }
  }
  expect([...wrong]).toEqual([])
  // And nothing went too far the other way: each class is still offered its own.
  for (const [className, armor] of Object.entries(heaviest)) expect(seen, className).toContain(`${className} ${armor}`)
  for (const [type, classes] of Object.entries(only)) for (const className of classes) expect(seen, type).toContain(`${className} ${type}`)

  // Wearing nothing is legal for everyone, or a new character is handed something it never picked.
  for (const { className, specs } of tbcClasses) {
    for (const spec of specs) expect(normalizeGearForCharacter(emptyGear, className, spec), `${spec} ${className}`).toEqual(emptyGear)
  }

  // The same sword: either hand for Fury, the main hand only for a Mage.
  const sword = getItemsForSlotAndCharacter('Main Hand', 'Mage', 'Fire').find((item) => item.weaponType === 'Sword' && item.handType === 'One Hand')!
  expect(isItemAllowedForCharacter(sword, 'Mage', 'Fire', 'Off Hand')).toBe(false)
  expect(isItemAllowedForCharacter(sword, 'Warrior', 'Fury', 'Off Hand')).toBe(true)
})

test('nothing a guide recommends is refused, and no item is a placeholder', () => {
  const refused: string[] = []
  for (const list of bisLists) {
    for (const entry of list.entries) {
      const item = getItemById(entry.itemId ?? '')
      if (item && !isItemAllowedForCharacter(item, list.className, list.spec, entry.slot)) refused.push(`${list.spec} ${list.className} ${entry.slot}: ${item.name}`)
    }
  }
  expect(refused).toEqual([])

  // So the set the guide recommends is still on after a reload, which normalises it again.
  for (const list of bisLists) {
    const character = { faction: 'Alliance' as const, race: racesByClass[list.className][0], className: list.className, spec: list.spec }
    const { gear } = buildRecommendedSet(character, normalizeGearForCharacter(emptyGear, list.className, list.spec))!
    const names = (set: typeof gear) => Object.entries(set).map(([slot, worn]) => `${slot}: ${worn.item.name}`)
    expect(names(normalizeGearForCharacter(gear, list.className, list.spec)), `${list.spec} ${list.className}`).toEqual(names(gear))
  }

  // "QR 9863 Warrior Chest" and "Creature - Maiev's Glaive" are rows in the game's item table, not gear.
  expect(allItems.filter((item) => /^QR \d|^Creature - | UNUSED$/.test(item.name)).map((item) => item.name)).toEqual([])
})

/** The special-attack miss chance against the boss, in percent, as the attack table has it. */
const SPECIAL_MISS = Math.round(computeBaseMissChance(computeSkillDiff(73)) * 1e4) / 100
const capFor = (percent: number) => Math.round(percent * RATING_PER_PERCENT.meleeHit)
const CAP = {
  untalented: capFor(SPECIAL_MISS),
  precision: capFor(SPECIAL_MISS - 3),
  precisionAndFaerieFire: capFor(SPECIAL_MISS - 6),
  draenei: capFor(SPECIAL_MISS - 1),
}
/** "2 under the cap", "45 over the cap", as the sheet says it. */
const standing = (hit: number, cap: number) => (hit > cap ? `${hit - cap} over the cap` : hit < cap ? `${cap - hit} under the cap` : 'at the cap')

async function openGear(page: Page, { dressed = true } = {}) {
  await page.goto('/')
  await page.getByTestId('section-planner').click()
  for (let step = 0; step < 3; step++) await page.getByTestId('creator-next').click()
  await page.getByTestId('creator-confirm').click()
  if (dressed) await page.getByTestId('equip-recommended').click()
}

const view = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Planner sections' }).getByRole('button', { name, exact: true }).click()
const slot = (page: Page, name: string) => page.getByRole('button', { name: `${name} slot`, exact: true })
const hit = (page: Page) => page.getByTestId('gear-hit')
const message = (page: Page) => page.getByTestId('gear-message')

async function characterField(page: Page, label: 'Faction' | 'Race' | 'Class' | 'Specialization') {
  if (!(await page.getByTestId('character-fields').isVisible())) await page.getByTestId('character-edit').click()
  return page.getByLabel(label)
}

/** Fury points down to Precision 3/3, a rank a click, in row order as the trees require. */
async function spendFuryToPrecision(page: Page) {
  const fury = getTalentData('Warrior')!.trees.find((tree) => tree.spec === 'Fury')!
  const ranks: [string, number][] = [
    ['Cruelty', 5],
    ['Unbridled Wrath', 5],
    ['Commanding Presence', 5],
    ['Enrage', 5],
    ['Dual Wield Specialization', 5],
    ['Weapon Mastery', 2],
    ['Improved Slam', 2],
    ['Flurry', 5],
    ['Precision', 3],
  ]
  await view(page, 'Talents')
  for (const [name, rank] of ranks) {
    const talent = fury.talents.find((entry) => entry.name === name)!
    for (let n = 0; n < rank; n++) await page.getByTestId(`talent-${talent.id}`).click()
  }
  await view(page, 'Gear')
}

/*
 * Rings and trinkets share one list, and each slot used to be read on its own, so two weak rings were both
 * told to get the same #1. Every spec, both pairs, every way of wearing the listed items or nothing.
 */
test('two weak rings or trinkets are offered two different items, the better one for the weaker slot', () => {
  let bothWeak = 0
  for (const bis of bisLists) {
    const character = { faction: 'Horde', race: 'Orc', className: bis.className, spec: bis.spec, level: 70 } as const
    const lists = rankedListsFor(bis)
    for (const list of lists.filter((each) => each.slots.length > 1)) {
      const [first, second] = list.slots
      const items: (GearItem | undefined)[] = [undefined, ...list.entries.map((entry) => getItemById(entry.itemId)!)]
      const rank = (item?: GearItem) => list.entries.find((entry) => entry.itemId === item?.id)?.rank ?? Infinity
      for (const a of items) for (const b of items) {
        if (a && a === b) continue
        const where = `${bis.spec} ${bis.className}: ${a?.name ?? 'empty'} + ${b?.name ?? 'empty'}`
        const wear = (one?: GearItem, two?: GearItem) => ({
          ...emptyGear,
          ...(one ? { [first]: { item: one, gemIds: [] } } : {}),
          ...(two ? { [second]: { item: two, gemIds: [] } } : {}),
        })
        const [one, two] = gearChecklist(character, list.slots, wear(a, b), lists)
        const after = [one.upgrade?.item ?? a, two.upgrade?.item ?? b]
        // Doing what both slots say ends on the guide's top two, with nothing left to get.
        expect(after.map(rank).sort(), where).toEqual(list.entries.slice(0, 2).map((entry) => entry.rank))
        expect(gearChecklist(character, list.slots, wear(after[0], after[1]), lists).map(({ best, upgrade }) => [best, upgrade]), where).toEqual([
          [true, undefined],
          [true, undefined],
        ])
        for (const check of [one, two]) expect(check.best, where).toBe(!check.upgrade)
        if (one.upgrade && two.upgrade) {
          bothWeak += 1
          expect(rank(one.upgrade.item) < rank(two.upgrade.item), where).toBe(rank(a) >= rank(b))
        }
      }
    }
  }
  expect(bothWeak).toBeGreaterThan(200)
})

test('two weak rings on the page: one press each, and both end on the best pair', async ({ page }) => {
  await openGear(page)
  const fury = bisLists.find((list) => list.className === 'Warrior' && list.spec === 'Fury')!
  const rings = rankedListsFor(fury).find((list) => list.label === 'Rings')!.entries.map((entry) => getItemById(entry.itemId)!)
  for (const [name, item] of [['Finger 1', rings.at(-1)!], ['Finger 2', rings.at(-2)!]] as const) {
    await slot(page, name).click()
    await page.getByLabel(name, { exact: true }).selectOption(item.id)
    await page.keyboard.press('Escape')
  }
  await page.getByTestId('view-left').click()
  await expect(page.getByTestId('gear-fix-equip-Finger 1')).toContainText(rings[0].name)
  await expect(page.getByTestId('gear-fix-equip-Finger 2')).toContainText(rings[1].name)
  // The second slot's first: what the other slot is offered does not move.
  await page.getByTestId('gear-fix-equip-Finger 2').click()
  await expect(page.getByTestId('gear-fix-equip-Finger 1')).toContainText(rings[0].name)
  await page.getByTestId('gear-fix-equip-Finger 1').click()
  await expect(page.getByTestId('gear-fix-equip-Finger 1')).toHaveCount(0)
  await expect(page.getByTestId('gear-fix-equip-Finger 2')).toHaveCount(0)
  await expect(page.getByTestId('gear-tile-best')).toContainText('17 / 17')
  await page.getByTestId('gear-show-left').click()
  await expect(page.getByText('Nothing left to do: every slot is best on the list, enchanted and fully gemmed.')).toBeVisible()
})

/*
 * A real character in Phase 3 gear, which the Phase 2 lists don't rank. Both tabs used to read "not on the
 * list" as "worse than everything on it", and offered Phase 2's best for each of the eight items.
 */
const NEWER = ['Neck', 'Shoulders', 'Wrists', 'Feet', 'Finger 2', 'Trinket 2', 'Main Hand', 'Off Hand']

test('gear newer than the lists is left alone: not ranked, not a to-do, and nothing is an upgrade on it', () => {
  const read = parseAddonExport(JSON.stringify(phase3Export))
  if (!read.ok) throw new Error(read.error)
  const { character } = read.build
  const lists = rankedListsFor(bisLists.find((list) => list.className === character.className && list.spec === character.spec)!)
  const gear = applySavedGear(emptyGear, read.build.gear)
  const checks = gearChecklist(character, getVisibleGearSlotsForSpec(character.className, character.spec), gear, lists)

  expect(checks.filter((check) => check.newer).map(({ slot }) => slot)).toEqual(NEWER)
  for (const check of checks.filter((each) => each.newer)) expect(check, check.slot).toMatchObject({ ranked: false, best: false })
  // Ring of Lethality is #2, and Trinket 1 is an item the catalogue doesn't have: the only two with something to get.
  expect(checks.filter((check) => check.upgrade).map((check) => [check.slot, check.upgrade!.item.name])).toEqual([
    ['Finger 1', 'Band of the Ranger-General'],
    ['Trinket 1', 'Dragonspine Trophy'],
  ])
  expect(checklistTotals(checks)).toMatchObject({ best: 7, ranked: 9, left: 5 })
  // Its missing enchants still count, whatever phase the weapon is from.
  expect(checks.filter((check) => check.missingEnchant).map(({ slot }) => slot)).toEqual(['Main Hand', 'Off Hand'])

  // Ranked Gear: only the ring and trinket lists hold an upgrade, and Equip never aims at the newer one of the pair.
  const above = rankedItems(lists, gear).filter((item) => item.standing === 'above')
  expect([...new Set(above.flatMap((item) => item.on.map(({ list }) => list.label)))].sort()).toEqual(['Rings', 'Trinkets'])
  expect([...new Set(above.map((item) => item.target))].sort()).toEqual(['Finger 1', 'Trinket 1'])

  // An older item the list doesn't rank is still below all of it, and no list ranks something newer than itself.
  const plain = getItemsForSlotAndCharacter('Neck', character.className, character.spec).find((item) => !lists.some((list) => list.entries.some((entry) => entry.itemId === item.id)))!
  const neck = gearChecklist(character, ['Neck'], { ...gear, Neck: { item: plain, gemIds: [] } }, lists)[0]
  expect(neck).toMatchObject({ newer: false, ranked: true, best: false, todo: true })
  for (const list of bisLists) for (const entry of list.entries) expect(isNewerThanLists(getItemById(entry.itemId)!), entry.itemId).toBe(false)
})

test('a Phase 3 character on the page: both tabs say which gear is newer, and offer nothing for it', async ({ page }) => {
  await openGear(page, { dressed: false })
  await view(page, 'Build')
  await page.getByTestId('build-import-input').fill(JSON.stringify(phase3Export))
  await page.getByTestId('build-import-button').click()
  await page.getByTestId('build-import-load').click()

  await view(page, 'Gear')
  await expect(page.getByTestId('gear-count-best')).toContainText("7 of 9 slots best on Wowhead's list")
  await slot(page, 'Neck').hover()
  await expect(page.getByTestId('gear-tip')).toContainText("Newer than Wowhead's Phase 2 Enhancement Shaman list")
  await page.getByTestId('view-left').click()
  await expect(page.getByTestId('gear-tile-best')).toContainText('7 / 9')
  for (const name of NEWER) {
    await expect(page.getByTestId(`gear-check-${name}`), name).toContainText('Newer than the Phase 2 list')
    await expect(page.getByTestId(`gear-fix-equip-${name}`), name).toHaveCount(0)
  }
  await expect(page.getByTestId('gear-left')).toContainText('8 items you wear are from a later phase than the list, so they are left out of "best"')
  await page.getByTestId('gear-group-where').click()
  await page.getByTestId('gear-show-left').click()
  await expect(page.locator('.gear-loot')).toHaveCount(2)
  // With both got, the page doesn't claim the other eight are best.
  await page.getByRole('button', { name: /^Got it: equip Band of the Ranger-General/ }).click()
  await page.getByRole('button', { name: /^Got it: equip Dragonspine Trophy/ }).click()
  await expect(page.getByText('Nothing left to get: every slot this list can judge holds the best item on the list.')).toBeVisible()

  await view(page, 'Ranked Gear')
  await page.getByTestId('view-slot').click()
  await page.getByTestId('ranked-slot-Neck').click()
  await expect(page.locator('.ranked-head')).toContainText('what you wear is newer than this list')
  await page.getByTestId('view-where').click()
  await expect(page.getByTestId('ranked-summary')).toContainText('No upgrades left: you wear the top pick in every slot this list can judge')
  await expect(page.getByTestId('bis-panel')).toContainText('You wear 8 items from a later phase than this list, and nothing on it counts as an upgrade on those.')
  await expect(page.locator('.ranked-row.is-above')).toHaveCount(0)
})

test("every spec: the recommended set's checklist, and the hit cap its role uses", () => {
  // The prototype's caps: 9% against a level 73 boss is 142 rating, 95 with Precision 3/3.
  expect(SPECIAL_MISS).toBe(9)
  expect(CAP).toEqual({ untalented: 142, precision: 95, precisionAndFaerieFire: 47, draenei: 126 })

  for (const list of bisLists) {
    const character = { faction: 'Alliance' as const, race: racesByClass[list.className][0], className: list.className, spec: list.spec }
    const set = buildRecommendedSet(character, normalizeGearForCharacter(emptyGear, list.className, list.spec))!
    const gear = dropIllegalEnchants(set.gear, character)
    const slots = getVisibleGearSlotsForSpec(list.className, list.spec)
    const checks = gearChecklist(character, slots, gear, rankedListsFor(list))
    const totals = checklistTotals(checks)
    const name = `${list.spec} ${list.className}`

    // Each slot the guide ranks holds its best item, with every socket filled.
    expect(totals.best, name).toBe(totals.ranked)
    expect(totals.filled, name).toBe(totals.sockets)
    /*
     * And nothing is left. Hunters had one to-do here until the lists hung the guide's advice on each
     * slot's rank 1 after the ranks were made dense rather than before: their off hand (Claw of the
     * Phoenix, #2 in the guide's weapons table) came unenchanted and this offered the guide's Agility.
     */
    const left = checks.filter((check) => check.todo).map((check) => `${check.slot}${check.missingEnchant ? ' enchant' : ''}`)
    expect(left, name).toEqual([])

    const role = getRoleForSpec(list.className, list.spec)
    const cap = hitCapFor({ character, role, gear, talentPoints: {}, activeBuffIds: [], activeTargetDebuffIds: [], target: defaultSimulationTarget })
    if (role === 'Healer') expect(cap, name).toBeUndefined()
    else expect(cap?.kind, name).toBe(role === 'Caster DPS' ? 'spell' : list.className === 'Hunter' ? 'ranged' : 'special')
  }

  // Fury's numbers, as the prototype's: 17 of 17, 11 enchants, 10 sockets, 5 bonuses, 140 hit.
  const fury = bisLists.find((list) => list.className === 'Warrior' && list.spec === 'Fury')!
  const human = { faction: 'Alliance' as const, race: 'Human' as const, className: 'Warrior' as const, spec: 'Fury' as const }
  const gear = dropIllegalEnchants(buildRecommendedSet(human, normalizeGearForCharacter(emptyGear, 'Warrior', 'Fury'))!.gear, human)
  const totals = checklistTotals(gearChecklist(human, getVisibleGearSlotsForSpec('Warrior', 'Fury'), gear, rankedListsFor(fury)))
  expect(totals).toMatchObject({ best: 17, ranked: 17, enchanted: 11, enchantable: 11, filled: 10, sockets: 10, bonusesOn: 5, withBonus: 5, left: 0 })
  expect(sumGearStats(gear).hitRating).toBe(140)

  // A Protection Warrior's guide puts Solid Star of Elune in every socket, so its bonuses stay off by design, not as a to-do.
  const prot = bisLists.find((list) => list.className === 'Warrior' && list.spec === 'Protection')!
  const tank = { ...human, spec: 'Protection' as const }
  const tankGear = dropIllegalEnchants(buildRecommendedSet(tank, normalizeGearForCharacter(emptyGear, 'Warrior', 'Protection'))!.gear, tank)
  const tankChecks = gearChecklist(tank, getVisibleGearSlotsForSpec('Warrior', 'Protection'), tankGear, rankedListsFor(prot))
  expect(checklistTotals(tankChecks)).toMatchObject({ bonusesOn: 1, withBonus: 9, bonusesLeft: 0, left: 0 })
  expect(tankChecks.filter((check) => check.socketBonusOff)).toHaveLength(8)

  // Spells: 17% at level 73, down to the 1% floor, less Inspiring Presence for a Draenei Shaman: 15% at 12.6 a percent.
  const elemental = { faction: 'Alliance' as const, race: 'Draenei' as const, className: 'Shaman' as const, spec: 'Elemental' as const }
  const spell = hitCapFor({ character: elemental, role: 'Caster DPS', gear: emptyGear, talentPoints: {}, activeBuffIds: [], activeTargetDebuffIds: [], target: defaultSimulationTarget })
  expect(spell).toMatchObject({ kind: 'spell', missPercent: 16, leftPercent: 15, cap: 189 })
  expect(spell?.sources).toEqual([{ kind: 'race', name: 'Inspiring Presence', percent: 1 }])
  // Totem of Wrath's 3% spell hit comes off it too, and Improved Faerie Fire does not (melee and ranged only).
  const totem = hitCapFor({
    character: elemental,
    role: 'Caster DPS',
    gear: emptyGear,
    talentPoints: {},
    activeBuffIds: ['totem-of-wrath'],
    activeTargetDebuffIds: ['improved-faerie-fire'],
    target: defaultSimulationTarget,
  })
  expect(totem?.cap).toBe(Math.round(12 * RATING_PER_PERCENT.spellHit))

  /*
   * A talent that helps the spec's own spells hit comes off it as well (2027-01-01). Until then an Arcane
   * Mage and a Shadow Priest were told to find 202 rating, when 10% of the 16 is Arcane Focus or Shadow Focus.
   */
  const buildOf = (className: string, spec: string) =>
    talentBuilds.builds.find((build) => build.className === className && build.spec === spec)!.points as Record<number, number>
  const capOf = (character: CharacterProfile) =>
    hitCapFor({ character, role: 'Caster DPS', gear: emptyGear, talentPoints: buildOf(character.className, character.spec), activeBuffIds: [], activeTargetDebuffIds: [], target: defaultSimulationTarget })!
  const arcane = capOf({ faction: 'Alliance', race: 'Human', className: 'Mage', spec: 'Arcane' })
  expect(arcane.sources).toEqual([{ kind: 'talent', name: 'Arcane Focus', percent: 10 }])
  expect(arcane.cap).toBe(76)
  expect(capOf({ faction: 'Horde', race: 'Undead', className: 'Priest', spec: 'Shadow' }).cap).toBe(76)
  // Elemental Precision 3/3 gives a Fire Mage 3%; the Arcane build above has it too, and Arcane Blast gets nothing from it.
  expect(capOf({ faction: 'Alliance', race: 'Human', className: 'Mage', spec: 'Fire' })).toMatchObject({ leftPercent: 13, cap: 164 })
})

test('the sheet: 17 slots in the game\'s layout with real icons, the gear\'s stats and Hit 140', async ({ page }) => {
  await openGear(page)
  const sheet = page.getByTestId('gear-sheet')
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole('list', { name: 'Armour' }).locator('.gear-slot')).toHaveCount(6)
  await expect(sheet.locator('.gear-slot-cosmetic')).toHaveCount(2)
  await expect(sheet.getByRole('list', { name: 'Hands, waist, legs, feet, rings and trinkets' }).locator('.gear-slot')).toHaveCount(8)
  await expect(sheet.getByRole('list', { name: 'Weapons' }).locator('.gear-slot')).toHaveCount(3)

  // Real icons, loaded.
  const icons = sheet.locator('.gear-slot-icon img.item-icon')
  await expect(icons).toHaveCount(17)
  // 15 s rather than the default 5: with every worker loading icons at once, 17 of them can take longer.
  await expect
    .poll(() => icons.evaluateAll((nodes) => nodes.every((n) => (n as HTMLImageElement).complete && (n as HTMLImageElement).naturalWidth > 0)), {
      timeout: 15_000,
    })
    .toBe(true)

  await expect(slot(page, 'Head')).toContainText('Destroyer Battle-Helm')
  await expect(slot(page, 'Head')).toContainText('Glyph of Ferocity')
  await expect(sheet.locator('.gear-sheet-set')).toContainText('Destroyer Battlegear')
  await expect(hit(page)).toHaveText(`140 / ${CAP.untalented}`)
  await expect(page.getByTestId('gear-hit-line')).toContainText(`Hit 140 / ${CAP.untalented}, ${standing(140, CAP.untalented)}`)
  await expect(page.getByTestId('gear-hit-line')).toContainText(`The hit cap for special attacks against a level 73 boss is ${SPECIAL_MISS}%`)
  await expect(page.getByTestId('gear-count-best')).toHaveText("17 of 17 slots best on Wowhead's list")
  await expect(page.getByTestId('gear-count-enchants')).toHaveText('11 of 11 enchants')
  await expect(page.getByTestId('gear-count-sockets')).toHaveText('10 of 10 sockets filled')
  await expect(page.getByTestId('gear-count-bonuses')).toHaveText('5 of 5 socket bonuses on')
  await expect(page.getByTestId('view-left')).toHaveAccessibleName("What's left")

  // The tooltip, fitted as worn, with its rank and where it drops.
  await slot(page, 'Head').hover()
  const tip = page.getByTestId('gear-tip')
  await expect(tip).toBeVisible()
  await expect(tip).toContainText('Destroyer Battle-Helm')
  await expect(tip).toContainText('Glyph of Ferocity')
  await expect(tip).toContainText("Rank 1 of 3 on Wowhead's Fury Warrior list")
  await expect(tip).toContainText('Lady Vashj, Serpentshrine Cavern')
})

test('the goggles on Head: 140 → 116 bare, the checklist puts the Glyph back (132) and the helm (140)', async ({ page }) => {
  await openGear(page)

  // The pane swaps the item alone: −21 for the helm and −16 for its Glyph, +13 for the goggles.
  await slot(page, 'Head').click()
  await page.getByLabel('Head', { exact: true }).selectOption('furious-gizmatic-goggles')
  await expect(slot(page, 'Head')).toContainText('Furious Gizmatic Goggles')
  await expect(slot(page, 'Head')).toContainText('no enchant')
  await expect(hit(page)).toHaveText(`116 / ${CAP.untalented}`)
  await expect(page.getByTestId('gear-hit-line')).toContainText(`${CAP.untalented - 116} under the cap`)
  await expect(page.getByTestId('gear-count-best')).toHaveText("16 of 17 slots best on Wowhead's list")
  await expect(page.getByTestId('gear-count-enchants')).toHaveText('10 of 11 enchants')
  await expect(page.getByTestId('gear-count-sockets')).toHaveText('8 of 10 sockets filled')

  // Escape closes the pane and hands focus back to the slot.
  await page.keyboard.press('Escape')
  await expect(page.locator('.slot-pane')).toHaveCount(0)
  await expect(slot(page, 'Head')).toBeFocused()

  // One slot has something left, on the switch; a count opens the checklist filtered to it.
  await expect(page.getByTestId('view-left')).toHaveAccessibleName("What's left, 1 slot with something left")
  await page.getByTestId('gear-count-enchants').click()
  await expect(page.getByTestId('gear-left')).toBeVisible()
  await expect(page.getByTestId('gear-show-left')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('gear-show-left')).toBeFocused()
  const rows = page.locator('.gear-check')
  await expect(rows).toHaveCount(1)
  const head = page.getByTestId('gear-check-Head')
  await expect(head).toContainText('Destroyer Battle-Helm · T5 token · Lady Vashj, Serpentshrine Cavern')
  await expect(page.getByTestId('gear-tile-hit')).toContainText(`116 / ${CAP.untalented}`)

  // The guide's enchant: +16.
  await page.getByTestId('gear-fix-enchant-Head').click()
  await expect(message(page)).toHaveText('Head: enchanted with Glyph of Ferocity.')
  await expect(page.getByTestId('gear-tile-hit')).toContainText(`132 / ${CAP.untalented}`)
  // The guide's gems, which turn the bonus on.
  await page.getByTestId('gear-fix-gems-Head').click()
  await expect(page.getByTestId('gear-tile-sockets')).toContainText('10 / 10')
  // And the helm: back to 140 and nothing left.
  await page.getByTestId('gear-fix-equip-Head').click()
  await expect(message(page)).toHaveText('Head: equipped Destroyer Battle-Helm.')
  await expect(page.getByTestId('gear-tile-hit')).toContainText(`140 / ${CAP.untalented}`)
  await expect(rows).toHaveCount(0)
  await expect(page.getByText('Nothing left to do: every slot is best on the list, enchanted and fully gemmed.')).toBeVisible()
  await expect(page.getByTestId('view-left')).toHaveAccessibleName("What's left")
  await page.getByTestId('view-sheet').click()
  await expect(slot(page, 'Head')).toContainText('Glyph of Ferocity')
})

test("Where it drops: the slot's target under its raid and boss, and Got it equips it", async ({ page }) => {
  await openGear(page)
  await slot(page, 'Head').click()
  await page.getByLabel('Head', { exact: true }).selectOption('warbringer-battle-helm')
  await page.keyboard.press('Escape')

  await page.getByTestId('view-left').click()
  await page.getByTestId('gear-group-where').click()
  await page.getByTestId('gear-show-left').click()
  const ssc = page.getByTestId('gear-where-serpentshrine-cavern')
  await expect(ssc).toContainText('1 upgrade still to get')
  await expect(ssc.locator('.gear-where-boss')).toHaveCount(1)
  await expect(ssc.locator('.gear-where-boss h5')).toHaveText('Lady Vashj')
  await expect(page.getByTestId('gear-loot-Head')).toContainText('replaces Warbringer Battle-Helm (rank 3)')
  await page.getByRole('button', { name: 'Got it: equip Destroyer Battle-Helm in Head' }).click()
  await expect(page.getByText('Nothing left to get: every slot holds the best item on the list.')).toBeVisible()

  // Every slot again, grouped: Lady Vashj's three drops, ticked.
  await page.getByTestId('gear-show-all').click()
  await expect(page.getByTestId('gear-where-serpentshrine-cavern')).toContainText('everything here is equipped')
  await expect(page.getByTestId('gear-loot-Head')).toContainText('✓ equipped')
})

test('unique rings: Finger 2 cannot take the ring Finger 1 wears', async ({ page }) => {
  await openGear(page)
  await slot(page, 'Finger 2').click()
  await expect(page.getByLabel('Finger 2', { exact: true }).locator('option', { hasText: 'Band of the Ranger-General' })).toHaveJSProperty('disabled', true)
})

test('Empty every slot brings the offer back with hit 0, and the recommended set restores 140', async ({ page }) => {
  await openGear(page)
  await page.getByTestId('gear-empty-all').click()
  await expect(message(page)).toHaveText('Emptied every slot.')
  await expect(page.getByTestId('gear-empty')).toBeVisible()
  await expect(hit(page)).toHaveText(`0 / ${CAP.untalented}`)
  await expect(slot(page, 'Head')).toContainText('empty')
  await expect(page.getByTestId('view-left')).toHaveAccessibleName("What's left, 17 slots with something left")

  await page.getByTestId('equip-recommended').click()
  await expect(message(page)).toContainText("Equipped the recommended set: Wowhead's rank 1 in every slot")
  await expect(hit(page)).toHaveText(`140 / ${CAP.untalented}`)

  // Import your character goes to the Build tab.
  await page.getByTestId('gear-import').click()
  await expect(page.getByRole('navigation', { name: 'Planner sections' }).getByRole('button', { name: 'Build', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
})

test('the cap follows the Talents and Buffs tabs: Precision 3/3 lowers it, Improved Faerie Fire lower still', async ({ page }) => {
  await openGear(page)
  await spendFuryToPrecision(page)
  await expect(hit(page)).toHaveText(`140 / ${CAP.precision}`)
  await expect(page.getByTestId('gear-hit-line')).toContainText(`Hit 140 / ${CAP.precision}, ${standing(140, CAP.precision)}.`)
  await expect(page.getByTestId('gear-hit-line')).toContainText(`3% from Precision`)
  await expect(page.getByTestId('gear-hit-line')).toContainText(`${CAP.precision} rating`)

  await view(page, 'Buffs')
  await page.getByTestId('target-debuff-toggle-improved-faerie-fire').click()
  await view(page, 'Gear')
  await expect(hit(page)).toHaveText(`140 / ${CAP.precisionAndFaerieFire}`)
  await expect(page.getByTestId('gear-hit-line')).toContainText('3% from Precision and 3% from Improved Faerie Fire')
})

test("a Draenei's Heroic Presence, a caster's spell cap and Totem, and a healer's no cap", async ({ page }) => {
  await openGear(page, { dressed: false })
  await (await characterField(page, 'Race')).selectOption('Draenei')
  await expect(hit(page)).toHaveText(`0 / ${CAP.draenei}`)
  await expect(page.getByTestId('gear-hit-line')).toContainText('1% from Heroic Presence')

  // An Elemental Shaman: a Totem, the spell cap, 15% after Inspiring Presence.
  await (await characterField(page, 'Class')).selectOption('Shaman')
  await (await characterField(page, 'Specialization')).selectOption('Elemental')
  await expect(slot(page, 'Totem')).toBeVisible()
  await page.getByTestId('equip-recommended').click()
  await expect(page.getByTestId('gear-sheet').locator('dt', { hasText: 'Spell Hit' })).toBeVisible()
  await expect(hit(page)).toHaveText(/^\d+ \/ 189$/)
  await expect(page.getByTestId('gear-hit-line')).toContainText('The hit cap for spells against a level 73 boss is 16%: 1% from Inspiring Presence')

  // A Restoration Shaman: no cap to show.
  await (await characterField(page, 'Specialization')).selectOption('Restoration')
  await expect(page.getByTestId('gear-hit-line')).toHaveCount(0)
  await expect(hit(page)).toHaveCount(0)

})

test('the view, the filter and the grouping are kept across a visit to another tab, and the sources are named', async ({ page }) => {
  await openGear(page)
  await expect(page.getByTestId('provenance')).toContainText(`"best" from Wowhead's Fury Warrior Phase 2 list`)
  await expect(page.getByTestId('provenance')).toContainText("the hit cap from this app's simulator")
  await page.getByTestId('view-left').click()
  await page.getByTestId('gear-show-left').click()
  await page.getByTestId('gear-group-where').click()
  await view(page, 'Compare')
  await view(page, 'Gear')
  await expect(page.getByTestId('view-left')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('gear-show-left')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('gear-group-where')).toHaveAttribute('aria-pressed', 'true')

  // Change opens the slot pane beside the checklist too.
  await page.getByTestId('gear-group-slot').click()
  await page.getByTestId('gear-show-all').click()
  await page.getByRole('button', { name: 'Change Head', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Head options' })).toBeVisible()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Change Head', exact: true })).toBeFocused()
})

test('a phone: no sideways scroll, the character first, and every control at least 44px', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 860 })
  await openGear(page)
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(await overflow()).toBeLessThanOrEqual(0)

  const mid = await page.locator('.gear-sheet-mid').boundingBox()
  const head = await slot(page, 'Head').boundingBox()
  expect(mid!.y, 'the middle column comes first').toBeLessThan(head!.y)
  await expect(page.locator('.gear-slot-cosmetic').first()).toBeHidden()

  const short = async () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.gear-panel button')]
        .filter((el) => (el as HTMLElement).offsetParent && el.getBoundingClientRect().height < 43.5)
        .map((el) => `${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)} ${Math.round(el.getBoundingClientRect().height)}`),
    )
  expect(await short()).toEqual([])

  await slot(page, 'Chest').click()
  expect(await short()).toEqual([])
  await page.keyboard.press('Escape')

  await page.getByTestId('view-left').click()
  expect(await overflow()).toBeLessThanOrEqual(0)
  expect(await short()).toEqual([])
  await page.getByTestId('gear-group-where').click()
  expect(await overflow()).toBeLessThanOrEqual(0)
  expect(await short()).toEqual([])
})
