import { commands, findCommand } from './commands'
import { messageText } from './reply'

/** `npm run try -- bis fury warrior`: prints what the bot would answer, with no Discord and no token. */
const [name = '', ...words] = process.argv.slice(2)
const command = findCommand(name.replace(/^\//, ''))
if (!command) {
  console.log(`Try one of: ${commands.map((known) => `${known.name} <${known.option.name}>`).join(', ')}`)
  process.exitCode = 1
} else {
  const reply = await command.reply(words.join(' '))
  console.log(messageText(reply))
  if (reply.link) console.log(`\n[${reply.link.label}]\n${reply.link.url}`)
}
