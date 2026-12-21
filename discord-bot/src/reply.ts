/**
 * What a command answers, before Discord has anything to do with it.
 *
 * Every command is a function from what was typed to one of these, so each is tested without Discord
 * and `npm run try` can print it in a terminal.
 */
export type Reply = {
  /** "Fury Warrior BIS", drawn as `\---Fury Warrior BIS---/` over the lines. */
  heading?: string
  /** The answer, in a monospace block when it has a heading. */
  lines: readonly string[]
  /** Small print under the block: where the data is from, or what to be careful of. */
  notes?: readonly string[]
  /** Opens the result in the app. Sent as its own card: a build link alone is about 1,500 characters. */
  link?: { label: string; url: string }
  /** Only the person who asked sees it: nothing was found, or the question needs narrowing. */
  quiet?: boolean
}

export const APP = { origin: 'https://josephevenson08.github.io', pathname: '/project-defeat/' }

/** Discord refuses a message longer than this. */
export const MESSAGE_LIMIT = 2000

/**
 * The reply as one Discord message, never over the limit. The tests hold every real reply under it; the
 * cut is there so that a longer loot table one day is a shorter answer and not a failed one.
 */
export function messageText({ heading, lines, notes = [] }: Reply): string {
  const small = notes.map((note) => `-# ${note}`).join('\n')
  const compose = (shown: readonly string[]) => {
    const body = heading ? ['```', `\\---${heading}---/`, ...shown, '```'] : shown
    return [body.join('\n'), small].filter(Boolean).join('\n')
  }
  let shown = lines
  while (compose(shown).length > MESSAGE_LIMIT && shown.length > 1) {
    const kept = shown.length - (shown === lines ? 1 : 2)
    shown = [...lines.slice(0, kept), `+${lines.length - kept} more lines`]
  }
  return compose(shown)
}

/** Two columns, the first padded so the second lines up. */
export function columns(rows: readonly (readonly [string, string])[]): string[] {
  const width = Math.max(...rows.map(([left]) => left.length)) + 2
  return rows.map(([left, right]) => (right ? left.padEnd(width) + right : left))
}
