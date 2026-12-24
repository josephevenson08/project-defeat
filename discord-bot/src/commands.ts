import { suggest, type Suggestion } from './find'
import { attune } from './replies/attune'
import { bis } from './replies/bis'
import { farm, suggestFarm } from './replies/farm'
import { importCharacter } from './replies/import'
import { loot } from './replies/loot'
import { whodrops } from './replies/whodrops'
import type { Reply } from './reply'

export type Option = {
  name: string
  description: string
  /** What Discord offers while someone types. Left out for something pasted. */
  suggest?: (text: string) => Suggestion[]
}

export type Command = {
  name: string
  description: string
  /** What a command is asked about. */
  option: Option
  /** A second thing it can be told, never required. */
  extra?: Option
  reply: (text: string, extra?: string) => Promise<Reply>
}

export const commands: readonly Command[] = [
  {
    name: 'bis',
    description: 'The best-in-slot set for a spec, with enchants',
    option: { name: 'spec', description: 'A spec, like Fury Warrior or resto druid', suggest: (text) => suggest(text, ['spec']) },
    reply: bis,
  },
  {
    name: 'whodrops',
    description: 'Where an item comes from',
    option: { name: 'item', description: 'Part of an item name, like dragonspine', suggest: (text) => suggest(text, ['item']) },
    reply: whodrops,
  },
  {
    name: 'loot',
    description: 'What a raid or one boss drops',
    option: { name: 'from', description: 'A raid or a boss, like Karazhan, SSC or Prince', suggest: (text) => suggest(text, ['raid', 'boss']) },
    reply: loot,
  },
  {
    name: 'attune',
    description: 'Whether a raid still needs an attunement, and the steps',
    option: { name: 'raid', description: 'A raid, like Karazhan, SSC or TK', suggest: (text) => suggest(text, ['raid']) },
    reply: attune,
  },
  {
    name: 'farm',
    description: 'Where to farm an ore or herb, or level a gathering profession',
    option: { name: 'what', description: 'A profession and your skill, like mining 150, or a material, like fel iron', suggest: suggestFarm },
    reply: farm,
  },
  {
    name: 'import',
    description: 'Upgrades for your own character, from the addon. Only you see the answer',
    option: { name: 'export', description: 'Everything /pdexport gives you in game, or a Project Defeat build link' },
    extra: { name: 'spec', description: 'Only if your talents are split, or to check another spec', suggest: (text) => suggest(text, ['spec']) },
    reply: importCharacter,
  },
]

export const findCommand = (name: string) => commands.find((command) => command.name === name)
