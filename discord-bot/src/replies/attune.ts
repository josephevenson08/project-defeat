import { raidShortName } from '../../../src/domain/bis/rankedGear'
import { getAttunementChainForRaid, sampleRaids, type AttunementChain } from '../../../src/domain/raids'
import { find } from '../find'
import { fits, type Reply } from '../reply'

/** Each step by its quest, or by what to do where it is a kill and not a quest of its own, then where. */
function steps({ steps: all }: AttunementChain, detailed: boolean): string[] {
  return all.flatMap((step, index) => {
    // Serpentshrine's quest is picked up and handed in under one name.
    const repeated = all.slice(0, index).some(({ questName }) => questName === step.questName)
    const name = step.questName && !repeated ? step.questName : step.title
    return [
      `${step.order}. ${name}`,
      ...(detailed && name !== step.title ? [`   ${step.title}`] : []),
      `   ${step.location}${step.difficulty === 'Heroic' ? ', Heroic' : ''}`,
    ]
  })
}

/** `/attune <raid>`: whether you still need it, which is most of what anyone is asking, then the chain. */
export async function attune(text: string): Promise<Reply> {
  const found = find(text, ['raid'], 'raid')
  if ('reply' in found) return found.reply
  const { target } = found.entry
  const raid = target.kind === 'raid' ? sampleRaids.find(({ id }) => id === target.raidId) : undefined
  if (!raid) throw new Error(`${found.entry.key} is not a raid`)

  const heading = `${raidShortName(raid)} Attunement`
  const chain = getAttunementChainForRaid(raid.id)
  if (!chain) return { heading, lines: [raid.attunement] }

  const ended = chain.today.needed === 'no'
  const [source] = chain.sources
  const reply = (detailed: boolean): Reply => ({
    heading,
    lines: [
      chain.today.line,
      '',
      // What to have ready only helps someone who may still be going to do it.
      ...(ended ? [] : ['Before you start:', ...chain.prerequisites.map((each) => `- ${each}`), '']),
      `${ended ? 'How it went' : 'The steps'}, for ${chain.name}:`,
      ...steps(chain, detailed),
    ],
    notes: [chain.today.detail, `Last checked ${chain.checkedAt}. Source: [${source.name}](<${source.url}>).`],
  })
  return fits(reply(true)) ? reply(true) : reply(false)
}
