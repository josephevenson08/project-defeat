import { professionsWithGatheringGuides } from './gatheringPlan'
import type { Profession } from './professionTypes'

/**
 * A link that opens the Professions tab on one gathering profession at one skill, `#farm=mining-300`.
 *
 * The Discord bot's `/farm` ends in one, since a chat reply cannot show the map. It is in the fragment
 * beside `#build=`, so opening it asks the server for nothing but the page.
 */
export type FarmLink = { profession: Profession; skill: number }

export const FARM_HASH_KEY = 'farm'

const MAX_SKILL = 375

export const farmHash = ({ profession, skill }: FarmLink) => `#${FARM_HASH_KEY}=${profession.toLowerCase()}-${skill}`

/** What a fragment asks for, or nothing for any other fragment and for a profession or skill there is no guide to. */
export function readFarmLink(hash: string): FarmLink | undefined {
  const value = new URLSearchParams(hash.replace(/^#/, '')).get(FARM_HASH_KEY)
  const [, name, digits] = /^([a-z]+)-(\d{1,3})$/.exec(value ?? '') ?? []
  const profession = professionsWithGatheringGuides.find((known) => known.toLowerCase() === name)
  const skill = Number(digits)
  return profession && skill >= 1 && skill <= MAX_SKILL ? { profession, skill } : undefined
}
