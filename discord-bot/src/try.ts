import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { commands, findCommand } from './commands'
import { messageText } from './reply'

/**
 * `npm run try -- bis fury warrior`: prints what the bot would answer, with no Discord and no token.
 * `npm run try -- import @export.txt [spec]` reads the export from a file, since a shell mangles its quotes.
 */
const [name = '', ...words] = process.argv.slice(2)
const command = findCommand(name.replace(/^\//, ''))
if (!command) {
  console.log(`Try one of: ${commands.map((known) => `${known.name} <${known.option.name}>`).join(', ')}`)
  process.exitCode = 1
} else {
  const [first = '', ...others] = words
  // npm runs this in the bot's folder; the file was named from where the person is.
  const reply = first.startsWith('@')
    ? await command.reply(readFileSync(resolve(process.env.INIT_CWD ?? '.', first.slice(1)), 'utf8'), others.join(' '))
    : await command.reply(words.join(' '))
  console.log(messageText(reply))
  if (reply.link) console.log(`\n[${reply.link.label}]\n${reply.link.url}`)
}
