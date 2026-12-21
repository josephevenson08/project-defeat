import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/*
 * Bundles the bot with the project's own data into plain JavaScript, so the Pi runs one file and needs
 * no TypeScript at run time. Vite comes from the project's root `node_modules`; discord.js stays out of
 * the bundle and comes from this folder's.
 */
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  root: here('.'),
  publicDir: false,
  build: {
    ssr: true,
    outDir: here('dist'),
    emptyOutDir: true,
    target: 'node22',
    rolldownOptions: { input: { bot: here('src/bot.ts'), try: here('src/try.ts') }, external: ['discord.js'] },
  },
})
