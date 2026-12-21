import {
  farmHash, gatheringNodes, guideFor, materialsForRange, milestonesWithin, nodesForRange, nodesWithoutSpawnData,
  professionsWithGatheringGuides, stepIndexAt,
  type GatheringGuide, type GatheringNode, type Profession,
} from '../../../src/domain/professions'
import { searchText } from '../../../src/domain/search'
import { SUGGESTIONS, quoted, type Suggestion } from '../find'
import { APP, columns, type Reply } from '../reply'

/** What a profession is called in chat. Each word names one profession. */
const CALLED: Readonly<Record<string, Profession>> = {
  mining: 'Mining', mine: 'Mining', miner: 'Mining',
  herbalism: 'Herbalism', herbalist: 'Herbalism', herbing: 'Herbalism', herb: 'Herbalism', herbs: 'Herbalism',
  skinning: 'Skinning', skin: 'Skinning', skinner: 'Skinning',
  fishing: 'Fishing', fish: 'Fishing',
}
const FILLER = new Set(['at', 'skill', 'level', 'lvl', 'from', 'to'])
/** An ore is asked for by its bar or its vein as often as by its name. */
const FORM = /( (ores?|bars?|veins?|deposits?|nodes?))+$/

/** The levelling guide calls these bonuses on another ore's route: they take its spots, so their counts flatter them. */
const RARE = new Set(['Silver Ore', 'Truesilver Ore', 'Khorium Ore'])

const MAX_SKILL = 375

const materials = [...new Set(gatheringNodes.map((node) => node.material))]
const nodesOf = (material: string) =>
  gatheringNodes.filter((node) => node.material === material).sort((a, b) => a.requiredSkill - b.requiredSkill)
const stem = (name: string) => searchText(name).replace(FORM, '')
const namesOf = (material: string) => [material, ...nodesOf(material).map((node) => node.name)]

/** "iron" is Iron Ore before it is Fel Iron Ore; "thorium" is both of its veins. */
function findMaterials(typed: string): string[] {
  const wanted = stem(typed)
  if (!wanted) return []
  const exact = materials.filter((material) => namesOf(material).some((name) => stem(name) === wanted))
  if (exact.length) return exact
  return materials.filter((material) =>
    namesOf(material).some((name) => wanted.split(' ').every((word) => ` ${searchText(name)} `.includes(` ${word}`))),
  )
}

type Asked = { profession?: Profession; skill?: number; rest: string }

function read(text: string): Asked {
  const words = searchText(text).split(' ').filter(Boolean)
  const profession = words.map((word) => (Object.hasOwn(CALLED, word) ? CALLED[word] : undefined)).find(Boolean)
  const number = words.find((word) => /^\d+$/.test(word))
  const rest = words.filter((word) => !Object.hasOwn(CALLED, word) && !/^\d+$/.test(word) && !FILLER.has(word))
  return { profession, skill: number === undefined ? undefined : Number(number), rest: rest.join(' ') }
}

const link = (label: string, profession: Profession, skill: number) => ({
  label,
  url: `${APP.origin}${APP.pathname}${farmHash({ profession, skill })}`,
})
const hasMap = (profession: Profession) => gatheringNodes.some((node) => node.profession === profession)
const window = ([low, high]: readonly [number, number]) => `${low}-${high}`

/** `/farm mining`: the whole climb, one line a range. */
function climb(profession: Profession, guide: GatheringGuide): Reply {
  return {
    heading: `${profession} 1-${MAX_SKILL}`,
    lines: columns([['Skill', 'Best zones'], ...guide.ranges.map((range) => [window(range.skillRange), range.zones.slice(0, 3).join(', ')] as const)]),
    notes: [`Add your skill for more, like \`/farm ${profession.toLowerCase()} 150\`.`],
    link: link(`${profession} in Project Defeat`, profession, 1),
  }
}

/** `/farm mining 150`: the range that skill is in. */
function atSkill(profession: Profession, guide: GatheringGuide, skill: number): Reply {
  const index = stepIndexAt(guide.ranges, skill)
  const range = guide.ranges[index]
  const nodes = nodesForRange(profession, range.skillRange)
  const gathers = nodes.length ? nodes.map((node) => `${node.name} (${node.requiredSkill})`) : materialsForRange(profession, range)
  const training = milestonesWithin(profession, range.skillRange, index === guide.ranges.length - 1)
  return {
    heading: `${profession} ${skill}`,
    lines: [
      `Range: ${window(range.skillRange)}, for characters level ${range.recommendedCharacterLevel}`,
      `Gathers: ${gathers.join(', ')}`,
      `Best zones: ${range.zones.join(', ')}`,
      ...training.map(({ tier, atSkill: from, requiredCharacterLevel }) => `Learn ${tier}: from skill ${from}, character level ${requiredCharacterLevel}`),
    ],
    ...(range.needsVerification || training.some((milestone) => milestone.needsVerification) ? { notes: ["Part of this isn't fully verified yet."] } : {}),
    link: link(hasMap(profession) ? 'Open the route map' : 'Open the guide', profession, skill),
  }
}

/** `/farm fel iron`: what it needs, and the zones with the most of it. */
function forMaterial(material: string): Reply {
  const nodes = nodesOf(material)
  const { profession } = nodes[0]
  const zones = (node: GatheringNode) => node.zones.map(({ zone, count }) => `${zone} (${count})`).join(', ')
  return {
    heading: material,
    lines: nodes.flatMap((node) => [
      `${nodes.length > 1 ? `${node.name}: ` : 'Skill needed: '}${profession} ${node.requiredSkill}`,
      `Zones: ${zones(node)}`,
    ]),
    notes: [
      'Up to three zones, busiest first, with the spawns Wowhead has recorded in each.',
      ...(RARE.has(material) ? ['A rare ore on spots it shares with others, so it is up far less often than the numbers suggest.'] : []),
      `Levelling? \`/farm ${profession.toLowerCase()} ${nodes[0].requiredSkill}\` picks zones for your character's level.`,
    ],
    link: link('Open the route map', profession, nodes[0].requiredSkill),
  }
}

/** `/farm <skill level or material>`: the Professions page's levelling ranges, or one ore or herb. */
export async function farm(text: string): Promise<Reply> {
  const { profession, skill, rest } = read(text)
  if (rest) {
    const found = findMaterials(rest)
    if (found.length === 1) return forMaterial(found[0])
    if (found.length) {
      const shown = found.slice(0, 5)
      return {
        quiet: true,
        lines: [
          `${quoted(text)} could be any of these. Ask again with the full name:`,
          ...shown.map((material) => `- ${material}`),
          ...(found.length > shown.length ? [`+${found.length - shown.length} more`] : []),
        ],
      }
    }
    const unmapped = nodesWithoutSpawnData.find(({ name }) => searchText(name).includes(stem(rest)))
    if (unmapped) return { quiet: true, lines: [`Wowhead lists no spawns for ${unmapped.name}, so I can't say where it grows.`] }
    const skinned = professionsWithGatheringGuides.find((name) => !hasMap(name) && guideFor(name)?.ranges.some((range) => range.materials?.some((material) => searchText(material).includes(stem(rest)))))
    if (skinned) return { quiet: true, lines: [`I only know where ores and herbs spawn. For ${skinned}, ask by skill, like \`/farm ${skinned.toLowerCase()} 300\`.`] }
    if (!profession) return { quiet: true, lines: [`No ore or herb matches ${quoted(text)}. Try one like \`/farm fel iron\`, or your skill, like \`/farm mining 150\`.`] }
  }
  const guide = profession && guideFor(profession)
  if (!guide) return { quiet: true, lines: ['Which profession? Ask like `/farm mining 150`, or for an ore or herb, like `/farm fel iron`.'] }
  if (skill === undefined) return climb(profession, guide)
  if (skill < 1 || skill > MAX_SKILL) return { quiet: true, lines: [`${profession} goes from 1 to ${MAX_SKILL}.`] }
  return atSkill(profession, guide, skill)
}

/** Professions first, then each of their ranges, then ores and herbs. Picking one sends what a person could have typed. */
export function suggestFarm(text: string): Suggestion[] {
  const { profession, skill, rest } = read(text)
  const typed = searchText(text)
  const offers: Suggestion[] = []
  if (profession && !rest) {
    if (skill !== undefined && skill >= 1 && skill <= MAX_SKILL) offers.push({ name: `${profession} ${skill}`, value: `${profession} ${skill}` })
    offers.push({ name: `${profession}, the whole climb`, value: profession })
    for (const range of guideFor(profession)?.ranges ?? []) offers.push({ name: `${profession} ${window(range.skillRange)}`, value: `${profession} ${range.skillRange[0]}` })
  } else {
    for (const name of professionsWithGatheringGuides) {
      if (searchText(name).startsWith(typed)) offers.push({ name: `${name}, the whole climb`, value: name })
    }
    for (const material of rest ? findMaterials(rest) : []) {
      const { profession: from, requiredSkill } = nodesOf(material)[0]
      offers.push({ name: `${material} (${from} ${requiredSkill})`, value: material })
    }
  }
  return offers.filter(({ value }, at) => offers.findIndex((other) => other.value === value) === at).slice(0, SUGGESTIONS)
}
