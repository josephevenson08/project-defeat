import { Client, Events, GatewayIntentBits } from 'discord.js'
import { searchIndex } from '../../src/domain/search'
import { commandDefinitions, handle } from './discord'

const token = process.env.DISCORD_TOKEN
if (!token) {
  console.error('DISCORD_TOKEN is not set. Copy .env.example to .env and put the bot token in it (see SETUP.md).')
  process.exit(1)
}

// Slash commands need no permission to read anyone's messages.
const client = new Client({ intents: [GatewayIntentBits.Guilds] })

client.once(Events.ClientReady, async (ready) => {
  // Built once here, or the first person to ask would wait for it.
  const things = searchIndex().length
  // Replaces the whole list, so a renamed or removed command is gone after the next start.
  await ready.application.commands.set(commandDefinitions)
  console.log(`${ready.user.tag} is ready: ${commandDefinitions.length} commands, ${things} things to look up.`)
})
client.on(Events.InteractionCreate, (interaction) => void handle(interaction))
client.on(Events.Error, console.error)

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void client.destroy().finally(() => process.exit(0)))
}

try {
  await client.login(token)
} catch (error) {
  console.error(`Could not sign in to Discord: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
}
