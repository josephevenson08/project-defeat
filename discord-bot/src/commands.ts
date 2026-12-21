import { suggest, type Suggestion } from './find'
import { bis } from './replies/bis'
import { farm, suggestFarm } from './replies/farm'
import { loot } from './replies/loot'
import { whodrops } from './replies/whodrops'
import type { Reply } from './reply'

export type Command = {
  name: string
  description: string
  /** Every command takes one thing, typed with suggestions. */
  option: { name: string; description: string }
  reply: (text: string) => Promise<Reply>
  suggest: (text: string) => Suggestion[]
}

export const commands: readonly Command[] = [
  {
    name: 'bis',
    description: 'The best-in-slot set for a spec, with enchants',
    option: { name: 'spec', description: 'A spec, like Fury Warrior or resto druid' },
    reply: bis,
    suggest: (text) => suggest(text, ['spec']),
  },
  {
    name: 'whodrops',
    description: 'Where an item comes from',
    option: { name: 'item', description: 'Part of an item name, like dragonspine' },
    reply: whodrops,
    suggest: (text) => suggest(text, ['item']),
  },
  {
    name: 'loot',
    description: 'What a raid or one boss drops',
    option: { name: 'from', description: 'A raid or a boss, like Karazhan, SSC or Prince' },
    reply: loot,
    suggest: (text) => suggest(text, ['raid', 'boss']),
  },
  {
    name: 'farm',
    description: 'Where to farm an ore or herb, or level a gathering profession',
    option: { name: 'what', description: 'A profession and your skill, like mining 150, or a material, like fel iron' },
    reply: farm,
    suggest: suggestFarm,
  },
]

export const findCommand = (name: string) => commands.find((command) => command.name === name)
