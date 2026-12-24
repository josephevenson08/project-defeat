import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { commands, findCommand } from '../discord-bot/src/commands'
import { answer, commandDefinitions, handle, suggestions, toMessage, type Message } from '../discord-bot/src/discord'
import { EMBED_URL_LIMIT, MESSAGE_LIMIT, messageText, type Reply } from '../discord-bot/src/reply'
import { bisLists, rankedListsFor } from '../src/domain/bis'
import { decodeBuildFromLink, readShareValue } from '../src/domain/builds/shareLink'
import type { TbcClass, TbcSpec } from '../src/domain/character/characterTypes'
import { getItemById } from '../src/domain/gear/itemCatalogue'
import { gatheringNodes, professionsWithGatheringGuides, readFarmLink } from '../src/domain/professions'
import { sampleAttunements, sampleRaids } from '../src/domain/raids'
import { searchIndex } from '../src/domain/search'

/*
 * The Discord bot's answers (discord-bot/PLAN.md), read off the app's own data. No Discord and no token:
 * each command is a function from text to a reply, and Discord's side is stood in for. Only the last test
 * opens a page, to follow a link the bot sends.
 */

const ask = (command: string, text: string, extra?: string) => findCommand(command)!.reply(text, extra)
const suggest = (command: string, text: string) => findCommand(command)!.option.suggest!(text)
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

test('/attune says first whether you still need it, then the steps, in the order the app has them', async () => {
  // Blizzard ended these two, so nobody is told to go and get ready for them.
  for (const [typed, heading, quest] of [
    ['ssc', 'Serpentshrine Cavern Attunement', "The Cudgel of Kar'desh"],
    ['the eye', 'Tempest Keep Attunement', 'Trial of the Naaru: Mercy'],
  ]) {
    const reply = await ask('attune', typed)
    expect(reply.heading).toBe(heading)
    expect(reply.lines[0]).toBe("You don't need it any more: Blizzard ended it on August 27, 2026.")
    expect(reply.lines.join('\n')).toContain(quest)
    expect(reply.lines).not.toContain('Before you start:')
    expect(reply.notes!.join(' ')).toMatch(/Last checked 2026-12-24\. Source: \[Blizzard.*us\.forums\.blizzard\.com/)
  }
  // Karazhan is not settled, and says so rather than picking a side.
  const kara = await ask('attune', 'kara')
  expect(kara.lines[0]).toMatch(/^You may still need it/)
  expect(kara.lines).toContain('Before you start:')
  expect(kara.lines.filter((line) => /^\d\. /.test(line))).toEqual(sampleAttunements[0].steps.map((step) => `${step.order}. ${step.questName}`))
  expect(kara.lines).toContain('   Collect 10 Ghostly Essence')

  // Picked up and handed in under one name: the last step is not the first one again.
  expect((await ask('attune', 'ssc')).lines).toContain("4. Turn in to Skar'this")
  expect((await ask('attune', 'gruul')).lines).toEqual(['None. Any level 70 can walk in.'])
  expect(await ask('attune', 'nowhere')).toMatchObject({ quiet: true })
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
  const offered = ['', 'mining', 'herb 90', 'thor', 'fel', 'fishing'].flatMap((typed) => suggest('farm', typed))
  expect(offered.map(({ name }) => name)).toEqual(expect.arrayContaining(['Mining, the whole climb', 'Herbalism 90', 'Thorium Ore (Mining 245)', 'Felweed (Herbalism 300)', 'Fishing 300-350']))
  for (const { value } of offered) expect((await ask('farm', value)).quiet, value).toBeUndefined()
})

/* ── /import ─────────────────────────────────────────────────────────────────────────────────── */

const RACE: Record<TbcClass, string> = {
  Warrior: 'Orc', Paladin: 'Human', Hunter: 'Orc', Rogue: 'Human', Priest: 'Human', Shaman: 'Orc', Mage: 'Human', Warlock: 'Orc', Druid: 'Tauren',
}
const SLOT_ID: Record<string, number> = {
  Head: 1, Neck: 2, Shoulders: 3, Chest: 5, Waist: 6, Legs: 7, Feet: 8, Wrists: 9, Hands: 10, 'Finger 1': 11, 'Finger 2': 12,
  'Trinket 1': 13, 'Trinket 2': 14, Back: 15, 'Main Hand': 16, 'Off Hand': 17, Ranged: 18, Relic: 18,
}
/** What the addon writes for a level 70 wearing these, by slot. */
const exported = (className: TbcClass, gear: Record<string, number>, more: object = {}) =>
  JSON.stringify({
    format: 'project-defeat-character', formatVersion: 1, addon: '1.0.0', client: '2.5.6.69795', level: 70, race: RACE[className],
    class: className.toUpperCase(), professions: [], talents: [], gear: Object.entries(gear).map(([slot, item]) => ({ slot: SLOT_ID[slot], item })), ...more,
  })
const listsOf = (className: TbcClass, spec: TbcSpec) => rankedListsFor(bisLists.find((list) => list.className === className && list.spec === spec)!)
const furyRings = () => listsOf('Warrior', 'Fury').find(({ label }) => label === 'Rings')!.entries
const upgradesIn = (reply: Reply) => reply.lines.filter((line) => /^[A-Z][\w ]+: /.test(line) && !/^(Already best|Too new|Items I|No enchant|Empty sockets)/.test(line))

test('/import lists what is ranked above your gear, and opens your character', async () => {
  const example = readFileSync('addon/verify/fixture-export.json', 'utf8')
  const reply = await ask('import', example)
  expect(reply.heading).toBe('Upgrades for Orc Fury Warrior')
  expect(reply.quiet, "someone's own gear is only shown to them").toBe(true)
  expect(reply.lines.slice(0, 4)).toEqual([
    'Back: Black-Iron Battlecloak', '  World boss. You wear Vengeance Wrap (#2).',
    'Ring 2: Ring of Reciprocity', '  World boss. You wear Ring of a Thousand Marks (#3).',
  ])
  expect(reply.lines).toContain('No enchant: Ranged')
  expect(messageText(reply)).toMatch(/Already best: Head, Neck, .*Main Hand, Off Hand, Ranged/)

  const link = reply.link!.url
  const opened = await decodeBuildFromLink(readShareValue(new URL(link).hash)!)
  if (!opened.ok) throw new Error(opened.error)
  expect(opened.build.character).toMatchObject({ race: 'Orc', className: 'Warrior', spec: 'Fury' })
  expect(opened.build.gear['Finger 2']?.itemId).toBe('ring-of-a-thousand-marks')
  // The link reads back to the same answer.
  expect((await ask('import', link)).lines).toEqual(reply.lines)
})

test('/import leaves alone what it cannot judge: newer gear, and items it does not know', async () => {
  // A real character, in Phase 3 gear. Phase 2's best is not an upgrade on it.
  const reply = await ask('import', readFileSync('addon/verify/real-export.json', 'utf8'))
  expect(upgradesIn(reply)).toEqual(['Ring 1: Band of the Ranger-General'])
  expect(reply.lines).toContain('Too new for the list: Neck, Shoulders, Wrists, Feet, Ring 2, Trinket 2, Main Hand, Off Hand')
  expect(reply.lines).toContain("Items I don't know: Trinket 1")
  expect(reply.lines).toContain('Empty sockets: Waist (2)')

  // An enchant or gem it does not know is not a missing one.
  const odd = await ask('import', exported('Warrior', {}, { gear: [{ slot: 1, item: 30120, enchant: 999999, gems: [999999, 999999] }] }), 'fury')
  expect(odd.lines.join('\n')).not.toMatch(/No enchant|Empty sockets/)
  expect(messageText(await ask('import', exported('Warrior', {}, { level: 64 }), 'fury'))).toContain('This character is level 64')
})

test('/import never suggests one ring for both hands, or a ring already worn', async () => {
  const [first, second, third] = furyRings().map(({ wowItemId, itemId }) => ({ id: wowItemId!, name: getItemById(itemId)!.name }))
  const rings = async (gear: Record<string, number>) => upgradesIn(await ask('import', exported('Warrior', gear), 'fury')).filter((line) => line.startsWith('Ring'))

  expect((await rings({})).map((line) => line.replace(/^Ring \d: /, '').replace(/ \(.*$/, '')).sort()).toEqual([first.name, second.name].sort())
  // The weaker one is replaced, whichever finger it is on, and the second-best stays.
  expect(await rings({ 'Finger 1': second.id, 'Finger 2': third.id })).toEqual([expect.stringContaining(`Ring 2: ${first.name}`)])
  expect(await rings({ 'Finger 1': third.id, 'Finger 2': second.id })).toEqual([expect.stringContaining(`Ring 1: ${first.name}`)])
  expect(await rings({ 'Finger 1': second.id, 'Finger 2': first.id })).toEqual([])
})

test('/import asks for the spec when the talents do not say, and takes one when told', async () => {
  const priest = exported('Priest', {})
  const asked = await ask('import', priest)
  expect(asked.lines.slice(1)).toEqual(['- Discipline Priest', '- Holy Priest', '- Shadow Priest'])
  // "holy" is a Paladin too, but this is a Priest. A suggestion sends the search's own key.
  for (const [typed, heading] of [['holy', 'Holy Priest'], ['Shadow Priest', 'Shadow Priest'], ['disc', 'Discipline Priest'], [suggest('bis', 'shadow priest')[0].value, 'Shadow Priest']]) {
    expect((await ask('import', priest, typed)).heading, typed).toBe(`Upgrades for Human ${heading}`)
  }
  for (const typed of ['fury warrior', 'fury', 'holy paladin', 'nonsense']) {
    const reply = await ask('import', priest, typed)
    expect(reply.lines[0], typed).toBe(`That export is a Priest, and "${typed}" isn't one of its specs. Ask again with \`spec\` set to one of these:`)
    expect(reply.lines, typed).toHaveLength(4)
  }
  // Told a spec, it ranks for that one even though the talents say another.
  expect((await ask('import', readFileSync('addon/verify/fixture-export.json', 'utf8'), 'arms')).heading).toBe('Upgrades for Orc Arms Warrior')
})

test('/import fits in a message for every spec, in no gear and in the worst the guide ranks', async () => {
  const wrong: string[] = []
  for (const { className, spec } of bisLists) {
    const worst = Object.fromEntries(
      listsOf(className, spec).flatMap(({ slots, entries }) => slots.map((slot, index) => [slot, entries.at(-1 - index)?.wowItemId] as const).filter(([, id]) => id)),
    ) as Record<string, number>
    for (const [wearing, gear] of [['nothing', {}], ['the worst', worst]] as const) {
      const name = `${spec} ${className} in ${wearing}`
      const reply = await ask('import', exported(className, gear), `${spec} ${className}`)
      const { content, embeds } = toMessage(reply)
      if (reply.heading !== `Upgrades for ${RACE[className] === 'Tauren' ? 'Tauren' : RACE[className]} ${spec} ${className}`) wrong.push(`${name}: ${content}`)
      if (content.length > MESSAGE_LIMIT || /\+\d+ more lines|undefined|NaN|Infinity/.test(content)) wrong.push(`${name}: ${content}`)
      if (embeds.length !== 1 || embeds[0].url.length > EMBED_URL_LIMIT) wrong.push(`${name} has no link`)
      if (wearing === 'nothing' && upgradesIn(reply).length < 14) wrong.push(`${name} is told of only ${upgradesIn(reply).length}`)
    }
  }
  expect(wrong.slice(0, 5)).toEqual([])
})

test('/import answers a bad paste in a sentence, and repeats nothing harmful from it', async () => {
  const good = readFileSync('addon/verify/fixture-export.json', 'utf8')
  const nasty = '@everyone ```<@1> [x](https://evil.example)'.repeat(200)
  for (const pasted of [
    '', 'hello', '{}', '[]', 'null', good.slice(0, 700), good.replace('"formatVersion":1', '"formatVersion":9'),
    exported('Mage', {}, { race: nasty }), exported('Mage', {}, { class: nasty }), exported('Mage', {}, { race: 'constructor' }), exported('Mage', {}, { class: 'constructor' }),
    exported('Mage', {}, { race: { toString: 1 } }), exported('Mage', {}, { gear: 'none', talents: 7, professions: {} }), exported('Mage', {}, { gear: [null, 5, { slot: 1 }] }),
    'https://josephevenson08.github.io/project-defeat/#build=1.cut-off', `#build=${nasty}`,
  ]) {
    const faults: unknown[] = []
    const { content, flags } = toMessage(await answer('import', pasted, '', (error) => faults.push(error)))
    expect(flags, content).toBe(64)
    expect(content.length, content).toBeLessThan(1000)
    expect(content.length).toBeGreaterThan(20)
    expect(content).not.toMatch(/@|<|https?:\/\/|\]\(|```|native code/)
    expect(faults, pasted.slice(0, 300)).toEqual([])
  }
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
  const groups: Record<string, string[]> = { bis: ['spec'], whodrops: ['item'], loot: ['raid', 'boss'], attune: ['raid'] }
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
  // The export is pasted, so only the spec beside it is typed with suggestions.
  expect(commandDefinitions.find(({ name }) => name === 'import')!.options).toEqual([
    expect.objectContaining({ name: 'export', required: true, autocomplete: false }),
    expect.objectContaining({ name: 'spec', required: false, autocomplete: true }),
  ])
  expect(suggestions('import', 'spec', 'holy').map(({ name }) => name)).toEqual(['Holy Paladin', 'Holy Priest'])
  expect(suggestions('import', 'export', 'holy')).toEqual([])
  for (const { name, description, options } of commandDefinitions) {
    expect(name).toMatch(/^[a-z]{1,32}$/)
    for (const { description: line } of [{ description }, ...options]) expect(line.length).toBeLessThanOrEqual(100)
  }
  for (const command of commands.filter(({ option }) => option.suggest)) {
    for (const typed of ['', 'a', 'ho', 'the', 'of', '???']) {
      const offers = suggest(command.name, typed)
      expect(offers.length).toBeLessThanOrEqual(25)
      for (const { name, value } of offers) expect(name.length > 0 && name.length <= 100 && value.length <= 100, name).toBe(true)
      expect(new Set(offers.map(({ value }) => value)).size).toBe(offers.length)
    }
  }

  // Someone types, picks what was offered, and gets the answer in the channel.
  const offered: { name: string; value: string }[][] = []
  await handle({ isAutocomplete: () => true, isChatInputCommand: () => false, commandName: 'loot', options: { getFocused: () => ({ name: 'from', value: 'mal' }) }, respond: async (offers: typeof offered[0]) => void offered.push(offers) } as never)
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
  const broken = await answer('gone', 'x', '', (error) => logged.push(error))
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
