import { commands, findCommand } from './commands'
import type { Suggestion } from './find'
import { messageText, type Reply } from './reply'

/**
 * Between a reply and Discord, in plain objects, so it is tested without the library or a token.
 * `bot.ts` is the only file that talks to Discord.
 */

const STRING_OPTION = 3
/** Shown only to whoever asked. */
const EPHEMERAL = 64

/** The slash commands as Discord wants them registered. */
export const commandDefinitions = commands.map(({ name, description, option, extra }) => ({
  name,
  description,
  options: [option, ...(extra ? [extra] : [])].map((each) => ({
    type: STRING_OPTION,
    name: each.name,
    description: each.description,
    required: each === option,
    autocomplete: each.suggest !== undefined,
  })),
}))

export type Message = {
  flags?: typeof EPHEMERAL
  content: string
  embeds: { title: string; url: string }[]
  /** Item names and typed text must never ping anybody. */
  allowedMentions: { parse: [] }
}

export const toMessage = (reply: Reply): Message => ({
  content: messageText(reply),
  embeds: reply.link ? [{ title: reply.link.label, url: reply.link.url }] : [],
  allowedMentions: { parse: [] },
  ...(reply.quiet ? { flags: EPHEMERAL } : {}),
})

const TROUBLE: Reply = { quiet: true, lines: ['Something went wrong answering that. It has been logged.'] }

/** Answers one command. A fault is logged and answered in a sentence, so Discord never shows "did not respond". */
export async function answer(name: string, text: string, extra = '', log: (error: unknown) => void = console.error): Promise<Reply> {
  try {
    const command = findCommand(name)
    if (!command) return { quiet: true, lines: ["I don't know that command."] }
    return await command.reply(text, extra)
  } catch (error) {
    log(error)
    return TROUBLE
  }
}

/** The part of discord.js's interactions the bot uses, so the tests can stand in for Discord. */
export type Interaction = {
  isAutocomplete: () => boolean
  isChatInputCommand: () => boolean
}
type Typing = { commandName: string; options: { getFocused: (full: true) => { name: string; value: string } }; respond: (offers: Suggestion[]) => Promise<unknown> }
type Asking = { commandName: string; options: { getString: (name: string) => string | null }; reply: (message: Message) => Promise<unknown> }

export async function handle(interaction: Interaction, log: (error: unknown) => void = console.error): Promise<void> {
  try {
    if (interaction.isAutocomplete()) {
      const typing = interaction as Interaction & Typing
      const { name, value } = typing.options.getFocused(true)
      await typing.respond(suggestions(typing.commandName, name, value, log))
    } else if (interaction.isChatInputCommand()) {
      const asking = interaction as Interaction & Asking
      const command = findCommand(asking.commandName)
      const typed = (option?: { name: string }) => (option && asking.options.getString(option.name)) ?? ''
      await asking.reply(toMessage(await answer(asking.commandName, typed(command?.option), typed(command?.extra), log)))
    }
  } catch (error) {
    // Discord gives a reply three seconds and refuses a late one. That is one lost answer, not a reason to stop.
    log(error)
  }
}

export function suggestions(name: string, option: string, text: string, log: (error: unknown) => void = console.error): Suggestion[] {
  try {
    const command = findCommand(name)
    return [command?.option, command?.extra].find((each) => each?.name === option)?.suggest?.(text) ?? []
  } catch (error) {
    log(error)
    return []
  }
}
