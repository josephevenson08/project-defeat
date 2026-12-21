import { bisRankingsFetchedAt, getBisListForSpec } from '../../../src/domain/bis'
import { serializeBuild } from '../../../src/domain/builds/buildSerialization'
import { encodeBuildForLink, shareUrlFor } from '../../../src/domain/builds/shareLink'
import type { CharacterProfile } from '../../../src/domain/character/characterTypes'
import { racesByClass, racesByFaction } from '../../../src/domain/character/races'
import { dropIllegalEnchants, getEnchantById } from '../../../src/domain/enchants/sampleEnchants'
import { normalizeGearForCharacter } from '../../../src/domain/gear/characterItemRules'
import { emptyGear, isEmptySlotItem } from '../../../src/domain/gear/slotCompatibility'
import { getGearSlotDisplayName, getVisibleGearSlotsForSpec } from '../../../src/domain/gear/slotVisibility'
import { defaultSimulationTarget } from '../../../src/domain/simulation/sampleEncounters'
import { buildRecommendedSet } from '../../../src/features/gear/equipRecommendedSet'
import { find } from '../find'
import { APP, type Reply } from '../reply'

/** "Enchant Cloak - Greater Agility" → "Greater Agility": the slot is already at the start of the line. */
const enchantName = (name: string) => name.replace(/^(Enchant )?(2H )?(Cloak|Chest|Bracer|Gloves|Boots|Weapon|Shield) - /, '')

/** `/bis <spec>`: the set the planner's "Equip the recommended set" puts on, and a link that opens it. */
export async function bis(text: string): Promise<Reply> {
  const found = find(text, ['spec'], 'spec')
  if ('reply' in found) return found.reply
  const target = found.entry.target
  if (target.kind !== 'spec') throw new Error(`${found.entry.key} is not a spec`)
  const { className, spec } = target

  const list = getBisListForSpec(className, spec)
  // The link needs somebody to wear it: the class's first race, with no professions, so no ring enchants.
  const race = racesByClass[className][0]
  const character: CharacterProfile = { className, spec, race, faction: racesByFaction.Alliance.includes(race) ? 'Alliance' : 'Horde' }
  const set = buildRecommendedSet(character, normalizeGearForCharacter(emptyGear, className, spec))
  if (!list || !set) return { quiet: true, lines: [`No best-in-slot list for ${found.entry.name} yet.`] }
  const gear = dropIllegalEnchants(set.gear, character)

  const lines = getVisibleGearSlotsForSpec(className, spec).map((slot) => {
    const { item, enchantId } = gear[slot]
    const label = getGearSlotDisplayName(slot, className, spec).replace('Finger', 'Ring')
    // A two-hander leaves the off hand empty on purpose; any other gap is one the guide left.
    if (isEmptySlotItem(item)) return `${label}: ${slot === 'Off Hand' && gear['Main Hand'].item.handType === 'Two Hand' ? 'none, the weapon is two-handed' : 'no recommendation'}`
    const enchant = enchantId ? getEnchantById(enchantId) : undefined
    return `${label}: ${item.name}${enchant ? ` + ${enchantName(enchant.name)}` : ''}`
  })

  const build = serializeBuild({
    character, gear, activeBuffIds: [], activeConsumableIds: [], activeTargetDebuffIds: [], talentPoints: {}, target: defaultSimulationTarget,
  })
  return {
    heading: `${found.entry.name} BIS`,
    lines,
    notes: [`From [Wowhead's Phase ${list.phase} guide](<${list.sourceUrl}>), read ${bisRankingsFetchedAt}. The link has the gems too.`],
    link: { label: 'Open in Project Defeat', url: shareUrlFor(await encodeBuildForLink(build), APP) },
  }
}
