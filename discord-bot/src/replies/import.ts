import {
  bisRankingsFetchedAt, checkSlot, getBisListForSpec, guideFitting, listForSlot, rankedListsFor, whereFrom, whereText, wornItem, wornRank,
  type RankedList, type SlotPick,
} from '../../../src/domain/bis'
import { applySavedGear } from '../../../src/domain/builds/buildSerialization'
import type { SavedBuild } from '../../../src/domain/builds/buildTypes'
import { encodeBuildForLink, shareUrlFor } from '../../../src/domain/builds/shareLink'
import type { TbcClass, TbcSpec } from '../../../src/domain/character/characterTypes'
import { getClassDefinition } from '../../../src/domain/character/tbcClasses'
import type { GearSlot } from '../../../src/domain/gear/gearSlots'
import { isWithinDefaultPhase } from '../../../src/domain/gear/itemCatalogue'
import type { EquippedGear } from '../../../src/domain/gear/itemTypes'
import { emptyGear } from '../../../src/domain/gear/slotCompatibility'
import { getGearSlotDisplayName, getVisibleGearSlotsForSpec } from '../../../src/domain/gear/slotVisibility'
import { CURRENT_PHASE } from '../../../src/domain/phase'
import { readPaste } from '../../../src/features/builds/buildSummary'
import { find, quoted } from '../find'
import { APP, EMBED_URL_LIMIT, fits, plain, type Reply } from '../reply'
import { sourceOf } from './whodrops'

const HOW = 'In game, type `/pdexport`, copy all of it, and paste it here. A Project Defeat build link works too.'

/** Which spec to rank for: the one asked for, or the one the talents name. */
function chooseSpec(className: TbcClass, inferred: TbcSpec, candidates: readonly TbcSpec[] | undefined, asked: string): { spec: TbcSpec } | { reply: Reply } {
  const pick = (said: string, specs: readonly TbcSpec[]) => ({
    reply: { quiet: true, lines: [`${said} Ask again with \`spec\` set to one of these:`, ...specs.map((spec) => `- ${spec} ${className}`)] },
  })
  if (!asked) return candidates ? pick("Your talents don't say which spec you play.", candidates) : { spec: inferred }

  // "holy" fits a Priest and a Paladin until the export says which this is.
  for (const typed of [asked, `${asked} ${className}`]) {
    const found = find(typed, ['spec'], 'spec')
    if ('entry' in found && found.entry.target.kind === 'spec' && found.entry.target.className === className) return { spec: found.entry.target.spec }
  }
  return pick(`That export is a ${className}, and ${quoted(asked)} isn't one of its specs.`, getClassDefinition(className).specs)
}

type Upgrade = SlotPick & { slot: GearSlot }

/**
 * The best pick for every slot that is not on it yet. Each pick is put on before the next slot is read, the
 * weaker ring or trinket first, so a pair is never told to get the same one twice and a one-hander opens
 * the off hand. `skip` holds slots nothing can be said about: what they hold is newer than the list, or unknown.
 */
function findUpgrades(character: SavedBuild['character'], worn: EquippedGear, lists: readonly RankedList[], skip: ReadonlySet<GearSlot>) {
  const slots = getVisibleGearSlotsForSpec(character.className, character.spec)
  const rank = (slot: GearSlot) => {
    const list = listForSlot(lists, slot)
    return list ? wornRank(list, slot, worn) : Infinity
  }
  // Paired slots sit side by side, so only their own order changes.
  const order = [...slots].sort((a, b) => {
    const together = listForSlot(lists, a)?.slots.includes(b)
    const weaker = rank(a) === rank(b) ? 0 : rank(b) - rank(a)
    return (together ? weaker : 0) || slots.indexOf(a) - slots.indexOf(b)
  })
  const gear = { ...worn }
  const upgrades: Upgrade[] = []
  const best: GearSlot[] = []
  for (const slot of order) {
    if (skip.has(slot)) continue
    const check = checkSlot(character, slot, gear, lists)
    if (check.ranked && check.best) best.push(slot)
    if (!check.upgrade) continue
    upgrades.push({ slot, ...check.upgrade })
    gear[slot] = guideFitting(character, slot, check.upgrade.item, gear)
  }
  const inOrder = (a: GearSlot, b: GearSlot) => slots.indexOf(a) - slots.indexOf(b)
  return { slots, upgrades: upgrades.sort((a, b) => inOrder(a.slot, b.slot)), best: best.sort(inOrder) }
}

/** `/import <export> [spec]`: what Wowhead's guide ranks above what you wear, and where to get it. */
export async function importCharacter(text: string, asked = ''): Promise<Reply> {
  const read = await readPaste(text)
  // The error can repeat a piece of what was pasted.
  if (!read.ok) return { quiet: true, lines: [`I couldn't read that. ${plain(read.error, 200)}`, HOW] }

  const { className } = read.build.character
  const chosen = chooseSpec(className, read.build.character.spec, read.specChoice?.candidates, asked.trim())
  if ('reply' in chosen) return chosen.reply
  const character = { ...read.build.character, spec: chosen.spec }
  const list = getBisListForSpec(className, character.spec)
  if (!list) return { quiet: true, lines: [`No best-in-slot list for ${character.spec} ${className} yet.`] }

  const lists = rankedListsFor(list)
  // Worn as exported: the game already decided this character can wear it.
  const worn = applySavedGear(emptyGear, read.build.gear)
  const label = (slot: GearSlot) => getGearSlotDisplayName(slot, className, character.spec).replace('Finger', 'Ring')
  const named = (slots: readonly GearSlot[]) => slots.map(label).join(', ')

  // Slots the import could not read in full. What it left empty is not known to be empty.
  const unread = new Set(read.issues.flatMap(({ slot }) => (slot ? [slot] : [])))
  const unknown = new Set([...unread].filter((slot) => !wornItem(worn, slot)))
  const newer = new Set(getVisibleGearSlotsForSpec(className, character.spec).filter((slot) => {
    const item = wornItem(worn, slot)
    return item !== undefined && !isWithinDefaultPhase(item)
  }))
  const { slots, upgrades, best } = findUpgrades(character, worn, lists, new Set([...unknown, ...newer]))

  const checks = slots.filter((slot) => !unread.has(slot)).map((slot) => checkSlot(character, slot, worn, lists))
  const bare = checks.filter((check) => check.missingEnchant).map(({ slot }) => slot)
  const sockets = checks.filter((check) => check.emptySockets > 0).map((check) => `${label(check.slot)} (${check.emptySockets})`)

  const now = ({ slot }: Upgrade) => {
    const item = wornItem(worn, slot)
    if (!item) return 'The slot is empty.'
    const place = wornRank(listForSlot(lists, slot)!, slot, worn)
    return `You wear ${item.name}${Number.isFinite(place) ? ` (#${place})` : ', not on the list'}.`
  }
  const source = ({ entry, item }: Upgrade) => {
    const where = whereFrom(entry, item)
    return where.kind === 'raid' ? whereText(where) : sourceOf(item)
  }
  const rest = [
    ...(upgrades.length ? [] : ['Nothing on the list is better than what you wear.']),
    ...(best.length ? [`Already best: ${named(best)}`] : []),
    ...(newer.size ? [`Too new for the list: ${named([...newer])}`] : []),
    ...(unknown.size ? [`Items I don't know: ${named([...unknown])}`] : []),
    ...(bare.length ? [`No enchant: ${named(bare)}`] : []),
    ...(sockets.length ? [`Empty sockets: ${sockets.join(', ')}`] : []),
  ]
  const level = read.issues.find(({ message }) => message.startsWith('This character is level'))
  const url = shareUrlFor(await encodeBuildForLink({ ...read.build, character }), APP)

  const reply = (lines: readonly string[]): Reply => ({
    heading: `Upgrades for ${character.race} ${character.spec} ${className}`,
    // Someone's own gear, so they choose whether to show it.
    quiet: true,
    lines: [...lines, ...(lines.length && rest.length ? [''] : []), ...rest],
    notes: [
      `Ranked by [Wowhead's Phase ${list.phase} guide](<${list.sourceUrl}>), read ${bisRankingsFetchedAt}.`,
      ...(newer.size ? [`I only rank Phase ${CURRENT_PHASE} and earlier, so newer items are left alone.`] : []),
      ...(level ? [level.message] : []),
    ],
    ...(url.length <= EMBED_URL_LIMIT ? { link: { label: 'Open your character in Project Defeat', url } } : {}),
  })
  const full = reply(upgrades.flatMap((upgrade) => [`${label(upgrade.slot)}: ${upgrade.item.name}`, `  ${source(upgrade)}. ${now(upgrade)}`]))
  // Someone starting out has an upgrade in every slot, which only fits without what they wear now.
  return fits(full) ? full : reply(upgrades.map((upgrade) => `${label(upgrade.slot)}: ${upgrade.item.name} (${source(upgrade)})`))
}
