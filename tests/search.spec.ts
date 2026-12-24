import { expect, test, type Page } from '@playwright/test'
import { allItems } from '../src/domain/gear/itemCatalogue'
import { isObtainable } from '../src/domain/gear/obtainability'
import { CURRENT_PHASE } from '../src/domain/phase'
import { allProfessions } from '../src/domain/professions/sampleProfessions'
import { getBossesForRaid, lootKey, lootSources, sampleRaids } from '../src/domain/raids'
import { searchEntries, searchIndex, searchText } from '../src/domain/search'
import { allSpecs } from '../src/domain/tierlists/specStanding'

/*
 * Search across the whole app, on Ctrl K (docs/design/UI-REFRESH-PLAN.md 3.1): what can be found, what
 * comes first, and that opening a result lands on it with the keyboard and the eye in the same place.
 */

const search = (query: string) => searchEntries(query, searchIndex())
/** The groups in order, each with its first result. */
const leads = (query: string) => search(query).map((group) => [group.label, group.entries[0].name])
const first = (query: string) => search(query)[0]?.entries[0].name

test('everything the app has can be found, once, and nothing past its phase', () => {
  const index = searchIndex()
  const keys = index.map((entry) => entry.key)
  expect(new Set(keys).size, 'one entry a thing').toBe(keys.length)

  const count = (group: string) => index.filter((entry) => entry.group === group).length
  expect(count('raid')).toBe(sampleRaids.length)
  expect(count('boss')).toBe(sampleRaids.flatMap((raid) => getBossesForRaid(raid.id)).length)
  expect(count('spec')).toBe(allSpecs.length)
  expect(count('profession')).toBe(allProfessions.length)

  // Every drop in the loot tables is there by name, whether or not the catalogue has it.
  const names = new Set(index.filter((entry) => entry.group === 'item').map((entry) => entry.name))
  const drops = sampleRaids.flatMap((raid) => lootSources(raid).flatMap((source) => source.entries))
  expect(drops.filter((entry) => !names.has(entry.name)).map((entry) => entry.name)).toEqual([])

  // And an item that cannot be had yet, or ever, is not.
  const dropped = new Set(drops.map(lootKey))
  const out = allItems.filter((item) => !dropped.has(String(item.wowItemId)) && ((item.phase ?? 0) > CURRENT_PHASE || !isObtainable(item)))
  expect(out.length, 'the catalogue does hold such items').toBeGreaterThan(0)
  const known = new Set(keys)
  expect(out.filter((item) => known.has(`item:${item.wowItemId}`)).map((item) => item.name)).toEqual([])
})

test('the best answer comes first: people and places before the items named after them', () => {
  expect(leads('vashj')).toEqual([
    ['Bosses', 'Lady Vashj'],
    ['Items', 'Fang of Vashj'],
  ])
  expect(leads('gruul').slice(0, 2)).toEqual([
    ['Bosses', 'Gruul the Dragonkiller'],
    ['Raids', "Gruul's Lair"],
  ])
  expect(first('fury')).toBe('Fury Warrior')
  expect(first('warrior')).toBe('Arms Warrior')
  expect(first('enchanting')).toBe('Enchanting')

  // An item leads when nothing else begins with the search, or when its whole name is typed.
  expect(first('dragon')).not.toBe('Gruul the Dragonkiller')
  expect(first('eye of gruul')).toBe('Eye of Gruul')
})

test('it is found as players type it: no apostrophe, words out of order, short names, a boss and a slot', () => {
  expect(searchText('GRUUL’S  Lair!')).toBe('gruuls lair')
  expect(first('gruuls lair')).toBe("Gruul's Lair")
  expect(first("Gruul's Lair")).toBe("Gruul's Lair")
  expect(first('alar')).toBe("Al'ar")
  expect(first('paladin holy')).toBe('Holy Paladin')
  expect(first('bm')).toBe('Beast Mastery Hunter')
  expect(leads('ssc').some(([group, name]) => group === 'Raids' && name === 'Serpentshrine Cavern')).toBe(true)
  expect(leads('tk').some(([group, name]) => group === 'Raids' && name === 'Tempest Keep: The Eye')).toBe(true)
  expect(search('gruul trinket')[0].entries.map((entry) => entry.name)).toEqual(['Dragonspine Trophy', 'Eye of Gruul'])

  expect(search('v'), 'one letter is not a search').toEqual([])
  expect(search('zzzz')).toEqual([])
})

const dialog = (page: Page) => page.getByTestId('search-dialog')
const options = (page: Page) => dialog(page).getByRole('option')
const active = (page: Page) => dialog(page).getByRole('option', { selected: true })

async function find(page: Page, query: string) {
  await page.keyboard.press('Control+k')
  await expect(page.getByTestId('search-input')).toBeFocused()
  await page.getByTestId('search-input').fill(query)
}

async function createDefaultCharacter(page: Page) {
  for (let step = 0; step < 3; step++) await page.getByTestId('creator-next').click()
  await page.getByTestId('creator-confirm').click()
}

test('from the front door, Ctrl K goes straight to a boss, then to a drop, and remembers both', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('section-planner')).toBeVisible()

  await find(page, 'vashj')
  await expect(active(page)).toContainText('Lady Vashj')
  await expect(active(page)).toContainText('Raids')
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.getByTestId('journal-page').getByRole('heading', { name: 'Lady Vashj' })).toBeInViewport()
  await expect(page.locator('#app-main')).toBeFocused()

  // A drop opens at its boss, marked and holding the focus.
  await find(page, 'dragonspine')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('journal-page').getByRole('heading', { name: 'Gruul the Dragonkiller' })).toBeVisible()
  const trophy = page.locator('[data-loot="28830"]')
  await expect(trophy).toBeFocused()
  await expect(trophy).toBeInViewport()

  // Before anything is typed: what was opened last, newest first, and then every screen.
  await page.keyboard.press('Control+k')
  await expect(dialog(page).getByRole('group', { name: 'Opened lately' }).getByRole('option')).toContainText(['Dragonspine Trophy', 'Lady Vashj'])
  await expect(dialog(page).getByRole('group', { name: 'Go to' }).getByRole('option')).toHaveCount(12)
  await page.keyboard.press('Control+k')
  await expect(dialog(page), 'the same keys close it').toHaveCount(0)

  // Kept for the next visit, and looked up afresh: a key this app does not know is not a row.
  await page.evaluate(() => {
    const key = 'project-defeat:recent-searches:v1'
    localStorage.setItem(key, JSON.stringify(['item:gone', ...JSON.parse(localStorage.getItem(key)!)]))
  })
  await page.reload()
  await expect(page.getByTestId('section-planner')).toBeVisible()
  await page.keyboard.press('Control+k')
  await expect(dialog(page).getByRole('group', { name: 'Opened lately' }).getByRole('option')).toHaveCount(2)
})

test('it works from the keyboard as a combobox, and closing it gives the focus back', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('section-tierlists').click()
  await page.getByTestId('search-open').click()
  const input = page.getByTestId('search-input')
  await expect(input).toBeFocused()
  await expect(input).toHaveRole('combobox')

  await input.fill('warrior')
  await expect(active(page)).toContainText('Arms Warrior')
  await expect(input).toHaveAttribute('aria-activedescendant', (await active(page).getAttribute('id'))!)
  await page.keyboard.press('ArrowDown')
  await expect(active(page)).toContainText('Fury Warrior')
  await expect(input, 'the text box keeps the focus').toBeFocused()

  // Up from the first row goes to the last, across the groups, and it scrolls into view.
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(options(page).last()).toHaveAttribute('aria-selected', 'true')
  await expect(options(page).last()).toBeInViewport()

  await expect(dialog(page).getByRole('status')).toHaveText(/^\d+ results$/)
  await input.fill('zzzz')
  await expect(page.getByTestId('search-none')).toContainText(`Nothing in Phase ${CURRENT_PHASE} matches “zzzz”`)
  await page.keyboard.press('Enter')
  await expect(dialog(page), 'Enter on nothing does nothing').toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.getByTestId('search-open')).toBeFocused()

  // A press outside the box closes it too.
  await page.getByTestId('search-open').click()
  await page.mouse.click(8, 8)
  await expect(dialog(page)).toHaveCount(0)
})

test('an item no raid drops opens in Compare, after character creation when there is nobody yet', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('section-planner')).toBeVisible()
  await find(page, 'breastplate of righteous fury')
  await expect(active(page)).toContainText('Compare')
  await page.keyboard.press('Enter')
  await createDefaultCharacter(page)
  await expect(page.getByTestId('compare-slot-Chest')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('compare-other')).toContainText('Breastplate of Righteous Fury')

  // Now there is a Fury Warrior, a Paladin's libram is found and says why it cannot be opened.
  await find(page, 'libram of avengement')
  await expect(active(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(active(page)).toContainText('Not for Fury Warrior')
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeVisible()

  // The app's own screens are results as well.
  await page.getByTestId('search-input').fill('talents')
  await active(page).click()
  await expect(page.getByRole('navigation', { name: 'Planner sections' }).getByRole('button', { name: 'Talents', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )

  await find(page, 'jewelcrafting')
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-tab', 'professions')
  await expect(page.getByRole('heading', { name: /Jewelcrafting/ }).first()).toBeVisible()
})

test('a jump clears a loot search left open in Raids, and leaves “For my raid” for the boss’s own page', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('section-raids').click()
  await page.getByRole('button', { name: /For my raid/ }).click()
  await page.getByTestId('loot-search').fill('mongoose')
  await expect(page.getByTestId('loot-search-results')).toBeVisible()

  await find(page, 'void reaver')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('loot-search-results')).toHaveCount(0)
  await expect(page.getByTestId('loot-search')).toHaveValue('')
  await expect(page.getByTestId('journal-page').getByRole('heading', { name: 'Void Reaver' })).toBeInViewport()
})

test('on a phone the button shares the wordmark’s row, the dialog fits, and a spec’s card is scrolled to', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.getByTestId('section-raids').click()

  const button = page.getByTestId('search-open')
  const box = (await button.boundingBox())!
  const brand = (await page.getByTestId('brand-home').boundingBox())!
  expect(Math.min(box.width, box.height), 'a thumb-sized target').toBeGreaterThanOrEqual(43.99)
  expect(Math.abs(box.y - brand.y)).toBeLessThan(12)
  await expect(button).toHaveAccessibleName('Search')

  await button.click()
  await page.getByTestId('search-input').fill('shadow priest')
  const frame = (await dialog(page).boundingBox())!
  expect(frame.x).toBeGreaterThanOrEqual(0)
  expect(frame.x + frame.width).toBeLessThanOrEqual(375)
  expect((await active(page).boundingBox())!.height).toBeGreaterThanOrEqual(43.99)
  await active(page).click()

  await expect(page.getByRole('complementary', { name: 'Shadow Priest' })).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'nothing runs off the side').toBe(375)
})
