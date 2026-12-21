import { expect, test } from '@playwright/test'
import { commands, findCommand } from '../discord-bot/src/commands'
import { answer, commandDefinitions, handle, toMessage, type Message } from '../discord-bot/src/discord'
import { MESSAGE_LIMIT, messageText, type Reply } from '../discord-bot/src/reply'
import { decodeBuildFromLink, readShareValue } from '../src/domain/builds/shareLink'
import { gatheringNodes, professionsWithGatheringGuides, readFarmLink } from '../src/domain/professions'
import { sampleRaids } from '../src/domain/raids'
import { searchIndex } from '../src/domain/search'

/*
 * The Discord bot's answers (discord-bot/PLAN.md), read off the app's own data. No Discord and no token:
 * each command is a function from text to a reply, and Discord's side is stood in for. Only the last test
 * opens a page, to follow a link the bot sends.
 */

const ask = (command: string, text: string) => findCommand(command)!.reply(text)
const text = async (command: string, typed: string) => messageText(await ask(command, typed))

test('/bis fury warrior: 17 lines, both weapons enchanted, no ring enchant, and a link that opens the same set', async () => {
  const reply = await ask('bis', 'fury warrior')
  expect(reply.heading).toBe('Fury Warrior BIS')
  expect(reply.lines).toHaveLength(17)
  expect(reply.lines).toContain('Head: Destroyer Battle-Helm + Glyph of Ferocity')
  expect(reply.lines).toContain('Main Hand: Dragonstrike + Mongoose')
  expect(reply.lines).toContain('Off Hand: Talon of Azshara + Mongoose')
  for (const ring of reply.lines.filter((line) => line.startsWith('Ring'))) expect(ring).not.toContain('+')

  const url = new URL(reply.link!.url)
  expect(url.origin + url.pathname).toBe('https://josephevenson08.github.io/project-defeat/')
  const opened = await decodeBuildFromLink(readShareValue(url.hash)!)
  if (!opened.ok) throw new Error(opened.error)
  expect(opened.build.character).toMatchObject({ className: 'Warrior', spec: 'Fury' })
  expect(opened.issues, 'nothing in the set is refused by the app').toEqual([])
  expect(opened.build.gear['Main Hand']?.itemId).toBe('dragonstrike')
})

test('specs answer to what players call them, and a name that fits two asks which', async () => {
  for (const [typed, heading] of [
    ['resto druid', 'Restoration Druid BIS'], ['BM', 'Beast Mastery Hunter BIS'], ['boomkin', 'Balance Druid BIS'],
    ['ret pally', 'Retribution Paladin BIS'], ['destro lock', 'Destruction Warlock BIS'], ['fury', 'Fury Warrior BIS'],
  ]) expect((await ask('bis', typed)).heading, typed).toBe(heading)

  const holy = await ask('bis', 'holy')
  expect(holy.quiet).toBe(true)
  expect(holy.lines.slice(1)).toEqual(['- Holy Paladin', '- Holy Priest'])
})

test('/whodrops gives the boss, the price, the token or the recipe, and says so when nothing is recorded', async () => {
  expect(await text('whodrops', 'dragonspine')).toContain("Drops from: Gruul the Dragonkiller (Gruul's Lair)")
  expect(await text('whodrops', 'Necklace of Eternal Hope')).toContain("Vendor: G'eras, 25x Badge of Justice")
  expect(await text('whodrops', 'belt of deep shadow')).toMatch(/Crafted: Leatherworking 375\nNeeds: .*2x Nether Vortex/)
  expect(await text('whodrops', 'cataclysm helm')).toContain('Token drops from: Lady Vashj (Serpentshrine Cavern)')

  const missing = await ask('whodrops', 'no such thing')
  expect(missing).toMatchObject({ quiet: true })
  expect(missing.lines[0]).toMatch(/"no such thing".* Phase \d/)
})

test('/loot shows a raid as a table, and a boss in full', async () => {
  const raid = await ask('loot', 'kara')
  expect(raid.heading).toBe('Karazhan Loot')
  // The heading row, eleven encounters and the trash, with the loot column starting in one place.
  expect(raid.lines).toHaveLength(13)
  const column = raid.lines[0].indexOf('Loot')
  for (const line of raid.lines) expect(line.slice(column - 2, column), line).toBe('  ')
  // The drops named are the wanted ones, not the first of the alphabet.
  expect(raid.lines.find((line) => line.startsWith('Prince'))).not.toContain('Adornment of Stolen Souls, Farstrider')

  expect((await ask('loot', 'SSC')).heading).toBe('Serpentshrine Cavern Loot')
  const prince = await text('loot', 'prince')
  expect(prince).toMatch(/Gorehowl +Main Hand/)
  expect(prince).toMatch(/Helm of the Fallen Hero +Tier token/)
  expect((await ask('loot', 'gruul')).lines.slice(1)).toEqual(["- Gruul's Lair", '- Gruul the Dragonkiller'])
})

test('/farm answers by skill, by profession and by ore or herb, in the words players use', async () => {
  const mining = await ask('farm', 'mining 150')
  expect(mining.heading).toBe('Mining 150')
  expect(mining.lines).toEqual([
    'Range: 125-175, for characters level 30-40',
    'Gathers: Iron Deposit (125), Gold Vein (155)',
    'Best zones: Arathi Highlands, Desolace, Thousand Needles, Stranglethorn Vale, Badlands',
    'Learn Expert: from skill 125, character level 20',
  ])
  // A skill two ranges share belongs to the one it opens, as on the page, and 375 to the last.
  expect((await ask('farm', '300 herb')).lines[0]).toContain('300-325')
  expect((await ask('farm', 'mining 375')).lines[0]).toContain('350-375')
  expect((await ask('farm', 'mining')).lines).toHaveLength(10)

  const felIron = await ask('farm', 'fel iron')
  expect(felIron.lines).toEqual(['Skill needed: Mining 300', 'Zones: Hellfire Peninsula (333), Zangarmarsh (124), Shadowmoon Valley (111)'])
  for (const [typed, heading] of [['fel iron bars', 'Fel Iron Ore'], ['iron', 'Iron Ore'], ['silver', 'Silver Ore'], ['rich thorium vein', 'Thorium Ore'], ['khadgars', "Khadgar's Whisker"]]) {
    expect((await ask('farm', typed)).heading, typed).toBe(heading)
  }
  // Two veins give Thorium, each with its own skill and zones.
  expect(await text('farm', 'thorium')).toMatch(/Small Thorium Vein: Mining 245\nZones: .+\nRich Thorium Vein: Mining 275\nZones: /)
  expect(await text('farm', 'khorium')).toContain('far less often')
  expect(await text('farm', 'fel iron')).not.toContain('far less often')

  for (const [typed, said] of [
    ['lotus', '- Black Lotus'], ['150', 'Which profession?'], ['mining 400', 'from 1 to 375'], ['mining 0', 'from 1 to 375'], ['', 'Which profession?'],
    ['ancient lichen', 'no spawns for Ancient Lichen'], ['knothide', 'For Skinning, ask by skill'], ['primal fire', 'No ore or herb matches "primal fire"'],
  ]) {
    const reply = await ask('farm', typed)
    expect(reply.quiet, typed).toBe(true)
    expect(messageText(reply), typed).toContain(said)
  }

  // Picking a suggestion sends something that is answered.
  const offered = ['', 'mining', 'herb 90', 'thor', 'fel', 'fishing'].flatMap((typed) => findCommand('farm')!.suggest(typed))
  expect(offered.map(({ name }) => name)).toEqual(expect.arrayContaining(['Mining, the whole climb', 'Herbalism 90', 'Thorium Ore (Mining 245)', 'Felweed (Herbalism 300)', 'Fishing 300-350']))
  for (const { value } of offered) expect((await ask('farm', value)).quiet, value).toBeUndefined()
})

test('everything that can be asked gets an answer that fits in a Discord message', async () => {
  const wrong: string[] = []
  for (const typed of [
    ...gatheringNodes.flatMap(({ material, name }) => [material, name]),
    ...professionsWithGatheringGuides.flatMap((name) => [name, ...Array.from({ length: 375 }, (_, index) => `${name} ${index + 1}`)]),
  ]) {
    const reply = await ask('farm', typed)
    const { content, embeds } = toMessage(reply)
    if (reply.quiet || content.length > MESSAGE_LIMIT || /undefined|NaN|: \n|\+\d+ more lines/.test(content)) wrong.push(`/farm ${typed}: ${content}`)
    if (!readFarmLink(new URL(embeds[0].url).hash)) wrong.push(`/farm ${typed} links to ${embeds[0].url}`)
  }
  const groups: Record<string, string[]> = { bis: ['spec'], whodrops: ['item'], loot: ['raid', 'boss'] }
  let asked = 0
  for (const [command, kinds] of Object.entries(groups)) {
    for (const entry of searchIndex().filter(({ group }) => kinds.includes(group))) {
      asked += 1
      // The key is what picking a suggestion sends.
      const reply = await ask(command, entry.key).catch((error: Error): Reply => ({ lines: [], quiet: true, notes: [String(error)] }))
      const { content, embeds } = toMessage(reply)
      if (reply.quiet) wrong.push(`/${command} ${entry.name}: ${content}`)
      if (/undefined|NaN|\[object|\+\d+ more lines/.test(content)) wrong.push(`/${command} ${entry.name}: ${content}`)
      if (content.length > MESSAGE_LIMIT || embeds.some(({ url, title }) => url.length > 2048 || title.length > 256)) wrong.push(`/${command} ${entry.name} is too long`)
      if (entry.key.length > 100) wrong.push(`${entry.key} is too long to be a suggestion`)
    }
  }
  expect(wrong.slice(0, 10)).toEqual([])
  expect(asked).toBeGreaterThan(3000)
  expect(sampleRaids.length).toBeGreaterThan(0)

  // A longer table one day is cut at a line, and says so.
  const long = messageText({ heading: 'Long', lines: Array.from({ length: 200 }, (_, index) => `line ${index} of a long answer`), notes: ['kept'] })
  expect(long.length).toBeLessThanOrEqual(MESSAGE_LIMIT)
  expect(long).toMatch(/\+\d+ more lines\n```\n-# kept$/)
})

test('Discord gets valid commands, suggestions within its limits, and never an unanswered question', async () => {
  for (const { name, description, options } of commandDefinitions) {
    expect(name).toMatch(/^[a-z]{1,32}$/)
    for (const { description: line } of [{ description }, ...options]) expect(line.length).toBeLessThanOrEqual(100)
  }
  for (const command of commands) {
    for (const typed of ['', 'a', 'ho', 'the', 'of', '???']) {
      const offers = command.suggest(typed)
      expect(offers.length).toBeLessThanOrEqual(25)
      for (const { name, value } of offers) expect(name.length > 0 && name.length <= 100 && value.length <= 100, name).toBe(true)
      expect(new Set(offers.map(({ value }) => value)).size).toBe(offers.length)
    }
  }

  // Someone types, picks what was offered, and gets the answer in the channel.
  const offered: { name: string; value: string }[][] = []
  await handle({ isAutocomplete: () => true, isChatInputCommand: () => false, commandName: 'loot', options: { getFocused: () => 'mal' }, respond: async (offers: typeof offered[0]) => void offered.push(offers) } as never)
  const prince = offered[0].find(({ name }) => name === 'Prince Malchezaar (Karazhan)')!
  const sent: Message[] = []
  const command = (name: string, typed: string) => ({
    isAutocomplete: () => false, isChatInputCommand: () => true, commandName: name,
    options: { getString: (option: string) => (option === findCommand(name)?.option.name ? typed : null) },
    reply: async (message: Message) => void sent.push(message),
  }) as never
  await handle(command('loot', prince.value))
  expect(sent[0].content).toContain('Prince Malchezaar Loot')
  expect(sent[0].flags).toBeUndefined()

  // Nothing typed can ping a channel or break out of the sentence, and only the asker sees a miss.
  await handle(command('whodrops', '@everyone `x` <@1>'))
  expect(sent[1]).toMatchObject({ flags: 64, allowedMentions: { parse: [] } })
  expect(sent[1].content).not.toMatch(/[@`<]/)

  // A fault is an answer and a log line, and a reply Discord refuses does not stop the bot.
  const logged: unknown[] = []
  const broken = await answer('gone', 'x', (error) => logged.push(error))
  expect(broken.quiet).toBe(true)
  await handle({ isAutocomplete: () => false, isChatInputCommand: () => true, commandName: 'loot', options: { getString: () => 'kara' }, reply: async () => { throw new Error('late') } } as never, (error) => logged.push(error))
  expect(logged).toHaveLength(1)
})

test('the link under /farm opens the Professions page on that skill, from a new tab and an open one', async ({ page }) => {
  const hash = async (typed: string) => new URL((await ask('farm', typed)).link!.url).hash
  await page.goto(`/${await hash('mining 330')}`)
  const professions = page.getByTestId('profession-window')
  await expect(professions).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('profession-skill')).toHaveValue('330')
  await expect(page.getByTestId('gathering-range')).toContainText('Adamantite')
  await expect(page.locator('.profession-zone-tabs'), 'the map is what the link promises').toBeInViewport()
  expect(new URL(page.url()).hash, 'the address is cleared, so a reload is not stuck here').toBe('')

  // Pasted into a tab that is already open.
  const felweed = await hash('felweed')
  await page.evaluate((next) => { window.location.hash = next }, felweed)
  await expect(page.getByTestId('profession-skill')).toHaveValue('300')
  await expect(page.getByTestId('gathering-range')).toContainText('Felweed')

  // Nonsense is left alone and the app opens as usual.
  for (const bad of ['#farm=mining-999', '#farm=tailoring-100', '#farm=', '#farm=mining', '#build=x', '']) expect(readFarmLink(bad), bad).toBeUndefined()
  await page.goto('about:blank')
  await page.goto('/#farm=mining-999')
  await expect(page.getByTestId('section-professions')).toBeVisible({ timeout: 15_000 })
})
