#!/usr/bin/env node
/**
 * Generates the Obsidian "brain" — a linked note network under `brain/` that Obsidian's graph view
 * can render as a live map of this project.
 *
 * Three layers, cross-linked:
 *   Architecture/  one note per source module, with real import/importer edges
 *   Project/       roadmap phases, decisions, provenance, session log, and the UI refresh prototypes (Design/)
 *   Domain/        TBC knowledge derived from the actual domain data (classes, specs, raids, bosses,
 *                  professions) plus curated concept notes
 *
 * Run with `npm run brain`. Safe to re-run: everything below the `<!-- brain:manual -->` marker in
 * any note is preserved verbatim, so hand-written notes survive regeneration.
 *
 * Data is read from the real TypeScript sources rather than duplicated here. Because the project
 * uses extensionless bundler-style imports that Node's ESM loader will not resolve, the domain
 * modules are first bundled with the rolldown already present as a Vite dependency — no extra
 * package is needed.
 */

import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const REPO_ROOT = path.resolve(import.meta.dirname, '../..')
const SRC_ROOT = path.join(REPO_ROOT, 'src')
const VAULT_ROOT = path.join(REPO_ROOT, 'brain')

/**
 * Everything after this marker in an existing note is treated as hand-written and preserved.
 *
 * The match is anchored to its own line: notes are allowed to *mention* the marker inline (the vault
 * guide does), and an unanchored search would treat that prose as the start of the manual section
 * and duplicate the note's tail on every run.
 */
const MANUAL_MARKER = '<!-- brain:manual -->'
const MANUAL_MARKER_LINE = /^<!-- brain:manual -->\s*$/m

const stats = { written: 0, unchanged: 0, preserved: 0 }

// ---------------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------------

/**
 * Obsidian forbids these in filenames; every generated note title is run through this. Colons are
 * handled separately from the rest so `Tempest Keep: The Eye` reads as `Tempest Keep - The Eye`
 * rather than collapsing into a stray hyphen.
 */
function safeTitle(value) {
  return value
    .replace(/:\s*/g, ' - ')
    .replace(/[\\/*?"<>|#^[\]]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
}

function link(title, display) {
  const safe = safeTitle(title)
  return display && display !== safe ? `[[${safe}|${display}]]` : `[[${safe}]]`
}

function bullets(items) {
  return items.length > 0 ? items.map((item) => `- ${item}`).join('\n') : '_None._'
}

function frontmatter(fields) {
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0))
    .map(([key, value]) => {
      if (Array.isArray(value)) return `${key}: [${value.join(', ')}]`
      if (typeof value === 'string' && /[:#]/.test(value)) return `${key}: "${value.replace(/"/g, '\\"')}"`
      return `${key}: ${value}`
    })
  return `---\n${lines.join('\n')}\n---`
}

function sortUnique(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b))
}

/**
 * Writes a note, preserving any hand-written tail. Returns without touching the file when the
 * generated part is byte-identical, so re-running the generator does not churn mtimes (which
 * matters when the vault lives in OneDrive).
 */
async function writeNote(relativePath, body) {
  const absolute = path.join(VAULT_ROOT, relativePath)
  await mkdir(path.dirname(absolute), { recursive: true })

  let manualTail = ''
  if (existsSync(absolute)) {
    const existing = await readFile(absolute, 'utf8')
    const marker = existing.match(MANUAL_MARKER_LINE)
    if (marker?.index !== undefined) {
      manualTail = existing.slice(marker.index)
      stats.preserved += 1
    }
  }

  const generated = `${body.trimEnd()}\n`
  const next = manualTail
    ? `${generated}\n${manualTail.trimEnd()}\n`
    : `${generated}\n${MANUAL_MARKER}\n\n## Notes\n\n_Anything you write below the marker above is kept when the brain is regenerated._\n`

  if (existsSync(absolute)) {
    const current = await readFile(absolute, 'utf8')
    if (current === next) {
      stats.unchanged += 1
      return
    }
  }

  await writeFile(absolute, next, 'utf8')
  stats.written += 1
}

// ---------------------------------------------------------------------------------------------
// Layer 1: the module graph, read straight out of the source tree
// ---------------------------------------------------------------------------------------------

const LAYER_BY_PREFIX = [
  ['domain/', 'domain'],
  ['features/', 'features'],
  ['components/', 'components'],
  ['data/', 'data'],
  ['lib/', 'lib'],
]

/** `src/domain/raids/raidTypes.ts` -> `domain.raids.raidTypes`, which is unique and reads like a module path. */
function moduleTitle(relativeToSrc) {
  return relativeToSrc.replace(/\.(tsx?|css)$/, '').split('/').join('.')
}

function layerOf(relativeToSrc) {
  for (const [prefix, layer] of LAYER_BY_PREFIX) {
    if (relativeToSrc.startsWith(prefix)) return layer
  }
  return 'app'
}

async function walk(directory) {
  const results = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) results.push(...(await walk(absolute)))
    else results.push(absolute)
  }
  return results
}

function cleanDocComment(raw) {
  return raw
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, '').trimEnd())
    .join('\n')
    .trim()
}

/**
 * Pulls the block comment at the top of the file, for context in the module note.
 *
 * A file header that precedes the imports wins outright. Failing that, the first block comment after
 * the imports is used — but only when it spans multiple lines, because in this codebase a one-liner
 * there is a field/type description (`/** Armour tier a raid rewards. *\/`) rather than anything that
 * describes the module. Purely presentational; a missing comment just means a shorter note.
 */
function leadingDocComment(source) {
  const header = source.match(/^\s*\/\*\*([\s\S]*?)\*\//)
  if (header) return cleanDocComment(header[1])

  const afterImports = source.match(/^(?:\s*(?:\/\/[^\n]*\n|import[^\n]*\n|\n))*\/\*\*([\s\S]*?)\*\//)
  if (!afterImports) return undefined
  const cleaned = cleanDocComment(afterImports[1])
  return cleaned.includes('\n') ? cleaned : undefined
}

function exportedSymbols(source) {
  const symbols = []
  const patterns = [
    [/^export\s+(?:async\s+)?function\s+([A-Za-z0-9_$]+)/gm, 'function'],
    [/^export\s+const\s+([A-Za-z0-9_$]+)/gm, 'const'],
    [/^export\s+type\s+([A-Za-z0-9_$]+)/gm, 'type'],
    [/^export\s+interface\s+([A-Za-z0-9_$]+)/gm, 'interface'],
    [/^export\s+class\s+([A-Za-z0-9_$]+)/gm, 'class'],
  ]
  for (const [pattern, kind] of patterns) {
    for (const match of source.matchAll(pattern)) symbols.push({ name: match[1], kind })
  }
  // Barrel re-exports (`export { a, b } from './x'`) carry the module's real public surface.
  for (const match of source.matchAll(/^export\s+(?:type\s+)?\{([^}]+)\}\s+from/gm)) {
    for (const raw of match[1].split(',')) {
      const name = raw.trim().split(/\s+as\s+/).pop()?.trim()
      if (name) symbols.push({ name, kind: 're-export' })
    }
  }
  return symbols
}

/** Resolves a relative import specifier to a path under src, trying the same extensions Vite does. */
function resolveImport(fromRelative, specifier, known) {
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(fromRelative), specifier))
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`, `${base}.css`]
  return candidates.find((candidate) => known.has(candidate))
}

async function scanModules() {
  const files = (await walk(SRC_ROOT))
    .map((absolute) => path.relative(SRC_ROOT, absolute).split(path.sep).join('/'))
    .filter((relative) => /\.(tsx?|css)$/.test(relative))
    .sort()

  const known = new Set(files)
  const modules = new Map()

  for (const relative of files) {
    const source = await readFile(path.join(SRC_ROOT, relative), 'utf8')
    const specifiers = [
      ...source.matchAll(/(?:from\s+|import\s+)['"](\.[^'"]+)['"]/g),
    ].map((match) => match[1])

    modules.set(relative, {
      relative,
      title: moduleTitle(relative),
      layer: layerOf(relative),
      lines: source.split('\n').length,
      doc: leadingDocComment(source),
      exports: exportedSymbols(source),
      imports: sortUnique(
        specifiers.map((specifier) => resolveImport(relative, specifier, known)).filter(Boolean),
      ),
      importedBy: [],
    })
  }

  for (const module of modules.values()) {
    for (const target of module.imports) modules.get(target)?.importedBy.push(module.relative)
  }
  for (const module of modules.values()) module.importedBy = sortUnique(module.importedBy)

  return modules
}

// ---------------------------------------------------------------------------------------------
// Layer 2: the real domain data, bundled out of src so nothing is duplicated here
// ---------------------------------------------------------------------------------------------

const DOMAIN_ENTRY = `
export { tbcClasses, getRoleForSpec } from '../../src/domain/character/tbcClasses'
export { racesByFaction, racesByClass } from '../../src/domain/character/races'
export { getBaseStats } from '../../src/domain/character/baseStats'
export { default as talentEffects } from '../../src/domain/talents/talentEffects.json' with { type: 'json' }
export { gearSlots } from '../../src/domain/gear/gearSlots'
export { sampleItems } from '../../src/domain/gear/sampleItems'
export { allItems } from '../../src/domain/gear/itemCatalogue'
export { sampleRaids } from '../../src/domain/raids/sampleRaids'
export { sampleRaidBosses } from '../../src/domain/raids/sampleRaidBosses'
export { sampleAttunements } from '../../src/domain/raids/sampleAttunements'
export { sampleSignatureAbilities } from '../../src/domain/abilities/sampleSignatureAbilities'
export { bisLists } from '../../src/domain/bis/bisLists'
export { allProfessions, sampleProfessions } from '../../src/domain/professions/sampleProfessions'
export { gatheringGuides } from '../../src/domain/professions/gatheringGuides'
export { sampleBuffs } from '../../src/domain/buffs/sampleBuffs'
export { sampleTargetDebuffs } from '../../src/domain/buffs/sampleTargetDebuffs'
export { sampleConsumables } from '../../src/domain/consumables/sampleConsumables'
export { sampleEnchants } from '../../src/domain/enchants/sampleEnchants'
export { sampleGems } from '../../src/domain/gems/sampleGems'
`

async function loadDomainData() {
  const { rolldown } = await import('rolldown')
  const scratch = await mkdtemp(path.join(tmpdir(), 'brain-'))
  const inside = path.join(REPO_ROOT, 'node_modules', '.brain')
  await mkdir(inside, { recursive: true })

  // The entry has to sit inside the repo so its relative imports resolve; the bundle output can go
  // anywhere. `node_modules/.brain` is already ignored by git and by every tsconfig include.
  const entry = path.join(inside, 'entry.ts')
  await writeFile(entry, DOMAIN_ENTRY, 'utf8')

  const bundle = await rolldown({ input: entry, platform: 'node', logLevel: 'silent' })
  const { output } = await bundle.generate({ format: 'esm' })
  await bundle.close?.()

  const bundlePath = path.join(scratch, 'domain-data.mjs')
  await writeFile(bundlePath, output[0].code, 'utf8')
  const data = await import(pathToFileURL(bundlePath).href)

  await rm(scratch, { recursive: true, force: true })
  await rm(inside, { recursive: true, force: true })
  return data
}

// ---------------------------------------------------------------------------------------------
// Curated concept notes. Prose lives here; the links into it are generated.
// ---------------------------------------------------------------------------------------------

const CONCEPTS = [
  {
    title: 'Attack Table',
    summary: 'The ordered roll that decides what a physical swing does.',
    body: `TBC resolves every physical attack against a single ordered table — miss, dodge, parry, glance, block, crit, hit — rather than rolling each outcome independently. Because the table is ordered and sums to 100%, adding avoidance to the target *pushes crit off the bottom*, which is why hit and expertise are worth so much more than their raw percentages suggest.

Glancing blows only apply to white swings against a higher-level target and cannot be avoided by any amount of gear, which is the single biggest reason a level-70 melee's white DPS against a level-73 boss is lower than the same character's damage in a level-70 duel.`,
    modules: ['domain/simulation/attackTable.ts', 'domain/simulation/combatConstants.ts'],
    related: ['Spell Table', 'Stat Weights', 'Armor Mitigation'],
  },
  {
    title: 'Spell Table',
    summary: 'The spell-side equivalent: hit capped by level difference, then crit.',
    body: `Spells use a much simpler table than physical attacks: they either miss or land, and a landed spell can crit. There is no dodge, parry, glance, or block on the spell side.

Base spell miss against a target three levels above the caster is 17% in TBC, which is where the famous 202 spell-hit-rating cap comes from — 16% of it is removable by gear and the last 1% is not. Talents that grant spell hit (Elemental Precision, Suppression) reduce the amount of rating needed, so the practical cap is spec-dependent.`,
    modules: ['domain/simulation/spellTable.ts', 'domain/simulation/combatConstants.ts'],
    related: ['Attack Table', 'Spell Coefficients', 'Stat Weights'],
  },
  {
    title: 'Spell Coefficients',
    summary: 'How much of your spell power a given ability actually receives.',
    body: `TBC derives almost every spell coefficient from one formula rather than storing it per spell:

- Direct damage and healing: \`castTime / 3.5\`, with the cast time first clamped to [1.5s, 7s]. Every instant cast therefore shares the 1.5/3.5 = 0.4286 floor, and a 3.5s cast reaches 1.0.
- Periodic effects: \`duration / 15\`, split evenly across ticks. An 18s DoT carries 1.2 total.
- Channels use the channel duration in place of a cast time.

Two modifiers explain most values that look wrong at first glance: area-effect abilities receive only **half** the computed coefficient, and each additional non-damage effect (a slow, a stun) costs a further **5%** multiplicatively. Frostbolt's 0.8143 is exactly \`(3.0 / 3.5) * 0.95\` because of its slow.

A handful of abilities are hardcoded exceptions the formula gets wrong — Fireball keeps a full 1.0 on its direct component while its DoT tail scales with nothing. That is why the simulator reads each ability's researched coefficient where one exists instead of recomputing it.`,
    modules: ['domain/simulation/damageFormulas.ts', 'domain/abilities/abilityTypes.ts'],
    related: ['Spell Table', 'Signature Abilities'],
  },
  {
    title: 'Tank Avoidance',
    summary: 'The defender side of the attack table — and the one place this project is knowingly wrong.',
    body: `Avoidance is not symmetric, and TBC uses two genuinely different tables rather than one formula run in both directions. A level-70 player fighting a level-73 boss is the under-skilled party either way: the boss avoids more of the player's attacks, and the player avoids less of the boss's. The level gap therefore enters the two tables with **opposite sign**.

Attacker side (the player swinging at the boss) scales *up* with the gap — the boss reaches 6.5% dodge and 14% parry at three levels above. Defender side (the boss swinging at the player) scales *down*: miss, parry and block each start at a flat 5% and lose 0.2% per attacker level, reaching 4.4% at level 73, while dodge has no flat base at all and takes a straight -0.6% penalty on top of whatever Agility and dodge rating provide.

This project reused the attacker-side helpers for both directions until an audit caught it, which handed the player the boss's own 14% parry and made a *wider* level gap look like better tanking. Both tables are now modelled separately.

Defense Skill is the other half. One point moves five things at once by 0.04%: it adds to dodge, parry and block, adds to the attacker's miss chance, and subtracts from the attacker's crit chance. That last term is where 490 Defense Skill for uncrittable comes from — a level-73 boss crits for 5.6% raw, and 0.056 / 0.0004 is 140 points above the 350 a level 70 already has.

All of it resolves as **one ordered roll**, not a sum: miss, dodge, parry, block, crit, crushing blow, hit. That ordering is the whole mechanic behind uncrushable. A crushing blow is a flat 15% for 150% damage from a three-level-higher attacker, and Defense Rating does nothing to it — the only defence is stacking enough miss/dodge/parry/block that the roll is exhausted before it reaches the crush row. That is why TBC Warriors could become uncrushable through Shield Block and Paladins and Druids could not.

Summing the outcomes instead, which this project did at first, quietly overstates survivability: the parts add up to more than one swing can produce, and the reason avoidance is valuable stops being visible.

What the score still does not do is price *severity*. It weights avoidance, armor and stamina, so it treats a crit and a plain hit as equally bad once they land. The damage-per-swing figure in the breakdown is the number that accounts for crit and crush multipliers, and it counts a blocked swing as a full hit because block subtracts a flat block value rather than a fraction — a slight overestimate for a shield tank.`,
    modules: ['domain/simulation/attackTable.ts', 'features/simulator/calculateSimulation.ts'],
    related: ['Attack Table', 'Armor Mitigation', 'Stat Weights'],
  },
  {
    title: 'Armor Mitigation',
    summary: 'Diminishing physical damage reduction, capped at 75%.',
    body: `Physical damage reduction from armor follows \`armor / (armor + K)\` where K depends on the attacker's level, and is hard-capped at 75%. The curve means each point of armor is worth less than the last, so stacking armor past raid-boss levels returns very little — which is why TBC tank gearing pushes stamina and avoidance rather than raw armor once uncrittable is met.

The same formula runs in both directions in this project: the player's mitigation against a boss, and the boss's mitigation against the player's white damage.`,
    modules: ['domain/simulation/damageFormulas.ts', 'domain/simulation/combatConstants.ts'],
    related: ['Attack Table', 'Tank'],
  },
  {
    title: 'Stat Weights',
    summary: 'Marginal value of one point of a stat, measured by re-running the sim.',
    body: `Stat weights here are computed rather than authored: the simulator runs once for the current build, then once more per stat with a small amount of that stat added, and the difference is the weight. That makes them automatically correct for whatever the sim actually models — and equally, silently blind to whatever it does not.

Weights are reported relative to the best stat, which is the form that is useful while gearing ("is this +hit piece better than that +crit piece?"). Absolute per-point values are also shown because relative weights hide how flat a build's curve is.

The honest caveat: a stat the simulator does not model gets a weight of zero, not a low weight. Anything in the unmodeled list on the panel should be read as "unknown", not "worthless".`,
    modules: ['features/simulator/calculateStatWeights.ts', 'features/simulator/StatPriority.tsx'],
    related: ['Attack Table', 'Spell Table', 'Best in Slot'],
  },
  {
    title: 'Best in Slot',
    summary: 'Per-spec ranked item lists, phase-scoped.',
    body: `A BiS list in this project is a ranked list per class/spec/phase/slot, not a single answer. Each entry carries its source (raid, boss, vendor, reputation, crafting) so the list doubles as an acquisition plan rather than just a target.

All 27 specs have Phase 1/2 starter rankings. They are guide-shaped rather than tooltip-audited: items whose stats were approximated are flagged so the UI can say so. See [[Needs Verification]].`,
    modules: ['domain/bis/bisTypes.ts', 'domain/bis/bisLists.ts', 'domain/bis/rankedGear.ts', 'features/bis/RankedGearPanel.tsx'],
    related: ['Needs Verification', 'Content Phases', 'Stat Weights'],
  },
  {
    title: 'Sockets and Gems',
    summary: 'Socket colours, socket bonuses, and the meta-gem activation rule.',
    body: `TBC introduced sockets. Each socket has a colour (Red/Yellow/Blue/Meta); matching every socket's colour grants the item's socket bonus, which is often worth more than upgrading one gem.

Meta gems are the interesting constraint: each carries an activation requirement expressed in coloured gems already socketed elsewhere ("at least 2 Red gems", "more Blue than Yellow"), so a meta gem can be equipped and still be inactive. That coupling between one slot's gem and the rest of the set is why gem choice cannot be optimised slot by slot.`,
    modules: ['domain/gems/gemTypes.ts', 'domain/gems/sampleGems.ts', 'domain/gear/itemTypes.ts'],
    related: ['Best in Slot', 'Enchants', 'Jewelcrafting'],
  },
  {
    title: 'Enchants',
    summary: 'Permanent slot upgrades, with real Phase 1/2 availability gaps.',
    body: `Enchants are modelled per slot with role targeting. The gaps matter as much as the entries: casters and healers had no cloak or leg-armour enchant this early in TBC, so their absence in the data is intentional rather than missing coverage.

Weapon enchants are the largest single upgrade in the system — Mongoose for physical DPS, Soulfrost/Sunfire for casters — and several drop as formulas from raid bosses rather than being trainable.`,
    modules: ['domain/enchants/enchantTypes.ts', 'domain/enchants/sampleEnchants.ts'],
    related: ['Sockets and Gems', 'Best in Slot', 'Enchanting'],
  },
  {
    title: 'Buffs Debuffs and Consumables',
    summary: 'Raid buffs, target debuffs, and flask/elixir/food, all fed into the stat pipeline.',
    body: `Three separate mechanics share one panel because they all resolve into the same stat pipeline:

- **Buffs** apply to the player, as flat stats or percentage multipliers.
- **Target debuffs** modify the *target*, not the player — armor reduction, physical and spell crit taken, spell damage taken. These are why raid DPS is superadditive: Winter's Chill and Improved Scorch make everyone else's damage go up.
- **Consumables** are flasks, elixirs, and food, each carrying its Alchemy or Cooking provenance so the planner can answer "who makes this?".

The distinction that trips people up: buffs multiply your own numbers, debuffs multiply everyone's.`,
    modules: [
      'domain/buffs/buffTypes.ts',
      'domain/buffs/sampleBuffs.ts',
      'domain/buffs/sampleTargetDebuffs.ts',
      'domain/consumables/consumableTypes.ts',
      'features/buffs/BuffsPanel.tsx',
    ],
    related: ['Stat Weights', 'Alchemy', 'Cooking'],
  },
  {
    title: 'Attunement',
    summary: 'The quest chains that gate raid entry, and why they shape the raid week.',
    body: `TBC gates its raids behind attunement chains rather than item level. The chains run through heroic dungeons and earlier raids, which is why Karazhan, Gruul's Lair, and Magtheridon's Lair stay in the weekly rotation long after their loot stops mattering — they hold the keys to Serpentshrine Cavern and Tempest Keep.

Three of the five raids have their full ordered chain step by step (Karazhan, Serpentshrine Cavern and Tempest Keep), shown on each raid's "About the raid" page in the Raids tab; Gruul's Lair and Magtheridon's Lair need none, and their page says so.`,
    modules: ['domain/raids/raidTypes.ts', 'domain/raids/sampleAttunements.ts', 'features/raids/RaidAbout.tsx'],
    related: ['Content Phases', 'Serpentshrine Cavern', 'Tempest Keep'],
  },
  {
    title: 'Content Phases',
    summary: 'What content is current, and why the data is phase-scoped.',
    body: `TBC Classic releases content in phases, so "best in slot" is only meaningful with a phase attached. Phase 1 covers Karazhan, Gruul's Lair, and Magtheridon's Lair (T4); Phase 2 adds Serpentshrine Cavern and Tempest Keep (T5).

Every item, BiS entry, and raid in this project carries a phase field for exactly this reason. Note the distinction the raid data draws: a raid's \`phase\` is the phase it was *current content* for, not the phase it is still worth running in.`,
    modules: ['domain/gear/itemTypes.ts', 'domain/raids/raidTypes.ts', 'domain/bis/bisTypes.ts'],
    related: ['Best in Slot', 'Attunement'],
  },
  {
    title: 'Needs Verification',
    summary: 'The project-wide honesty flag on approximated data.',
    body: `Any value that was not read off a real source is flagged \`needsVerification: true\` and surfaced in the UI rather than silently presented as fact. This applies to item stats, weapon damage dice, BiS placements, raid drops not yet in the catalog, and the tank avoidance baseline.

The reason it exists: Wowhead's guide pages are JavaScript-rendered, so stat blocks were cross-checked against static summaries and prior knowledge rather than scraped. The flag is what keeps "approximated" from quietly becoming "sourced". Clearing flags is real, ongoing work — see the roadmap phases.`,
    modules: ['domain/gear/itemTypes.ts', 'domain/raids/raidTypes.ts', 'domain/abilities/abilityTypes.ts'],
    related: ['Data Provenance', 'Best in Slot'],
  },
  {
    title: 'Gear Slots',
    summary: 'The 18-slot TBC paperdoll, including the spec-dependent Ranged/Relic swap.',
    body: `The slot model is the full TBC paperdoll, including paired slots (two rings, two trinkets) and the Ranged/Relic slot that swaps meaning by class: Shamans see Totem, Paladins Libram, Druids Idol, and everyone else a bow/gun/crossbow.

Slot *visibility* is therefore spec-aware rather than fixed, and slot *compatibility* has to understand that Finger 1 and Finger 2 accept the same items while respecting unique-equipped.`,
    modules: [
      'domain/gear/gearSlots.ts',
      'domain/gear/slotVisibility.ts',
      'domain/gear/slotCompatibility.ts',
      'domain/gear/characterItemRules.ts',
    ],
    related: ['Best in Slot', 'Sockets and Gems'],
  },
  {
    title: 'Signature Abilities',
    summary: 'One real ability per spec, standing in for a full rotation.',
    body: `Each of the 27 specs has one researched signature ability — a filler nuke, a maintained DoT, a spam heal, or a tank's primary threat button — recorded with its real cast time, base amount, coefficient, resource cost, and rank at level 70.

This is deliberately *not* a rotation model. It exists to replace the generic 3s-nuke and 2.5s-heal placeholders in the simulator with something spec-specific, and every entry's notes say how far that approximation sits from the spec's real rotation. Multi-ability priority, cooldown usage, proc modelling, and talent scaling are all still ahead.

Specs whose signature ability is a physical special (Bloodthirst, Mutilate, Steady Shot) keep the generic cast on the spell side, because those scale off attack power and weapon damage and belong to the physical path instead — where the melee ones are now layered on through a separate yellow attack table.`,
    modules: ['domain/abilities/abilityTypes.ts', 'features/simulator/calculateSimulation.ts'],
    related: ['Spell Coefficients', 'Stat Weights'],
  },
  {
    title: 'Build Serialization',
    summary: 'Turning a planned character into something shareable.',
    body: `A build is character profile + equipped gear + gems + enchants + active buffs, consumables, and target debuffs. Serialization exists so a build can be saved, exported, and re-imported without a backend — the whole point of staying local-first.

This is the foundation the planned CurseForge addon import lands on: the addon exports live in-game state, the site parses it into the same build shape, and every existing panel then works against the player's actual character instead of a hand-picked one.`,
    modules: ['domain/builds/buildTypes.ts', 'domain/builds/buildSerialization.ts'],
    related: ['Phase 5 - Planner Workflows', 'Phase 6 - In-Game Import'],
  },
]

// ---------------------------------------------------------------------------------------------
// Roadmap phases. Status text is authored; module links are generated.
// ---------------------------------------------------------------------------------------------

const PHASES = [
  {
    number: 1,
    title: 'Phase 1 - Local Foundation',
    status: 'complete',
    summary: 'A local React/Vite app with every class and spec, the full slot model, and prototype stat calculation.',
    done: [
      'Local React + TypeScript + Vite app',
      'All nine classes and 27 specs represented',
      'Faction-aware race selection with real TBC race/class legality',
      'Full 18-slot TBC gear model',
      'Prototype stat calculation with role-aware results',
      'Anime.js polish with reduced-motion support',
      'Playwright flow coverage',
    ],
    remaining: [],
    modules: ['domain/character/tbcClasses.ts', 'domain/character/races.ts', 'domain/gear/gearSlots.ts', 'features/stats/calculateStats.ts'],
  },
  {
    number: 2,
    title: 'Phase 2 - Gear Gems Enchants',
    status: 'mostly complete',
    summary: 'Structured item data with sources, sockets, legality rules, and per-spec rankings for every spec.',
    done: [
      'Structured item data with quality, source, phase, sockets, and socket bonuses',
      'Source/farming metadata: instance, boss, vendor, reputation, crafting profession',
      'Full crafting detail on crafted items: skill, specialization, recipe source, per-material farm spots',
      'Class/weapon/relic legality checks, including the cross-slot rule that a two-hander leaves the off hand empty',
      'Phase 2 starter BiS for all 27 specs, including role meta gems and role-appropriate enchants',
      'Spec-aware slot labels and hidden-slot rules for every class',
      'Real item and gem icons: 4,741 entries mapped to 1,238 vendored files, offline and with no runtime network calls',
    ],
    remaining: ['Reconcile every `needsVerification` item against a real Wowhead tooltip'],
    modules: [
      'domain/gear/itemTypes.ts',
      'domain/gear/sampleItems.ts',
      'domain/bis/bisLists.ts',
      'domain/gems/sampleGems.ts',
      'domain/enchants/sampleEnchants.ts',
      'domain/icons/icons.ts',
      'features/gear/ItemIcon.tsx',
    ],
  },
  {
    number: 3,
    title: 'Phase 3 - Character Systems',
    status: 'partial',
    summary: 'Buffs, debuffs, and consumables are wired into the stat pipeline. Talents are not started.',
    done: [
      'Buffs as flat stats and percentage multipliers',
      'Target debuffs: armor reduction, crit taken, spell damage taken',
      'Consumables with Alchemy/Cooking provenance',
      'All 13 professions: skill tiers, trainer requirements, material farm locations, leveling paths',
      'Wowhead Phase 2 spec tier lists (DPS, healer, tank) as their own section — 28 placements covering all 27 specs',
      'Talent trees for all nine classes: 579 talents across 27 trees, with icons, per-rank descriptions and prerequisite gating',
      "Professions on the character: a two-slot picker in the rail, gating TBC's one always-on profession stat bonus. Enchanting's ring enchants are Enchanter-only and now reach both fingers rather than neither being gated and only one being offered",
      'Racial traits: 28 across all ten races, applied in calculateStats, including the weapon-conditional ones (Sword, Mace, Axe, Gun and Bow specialization), the class-split Draenei hit auras, and since 2026-12-12 Blood Fury and Berserking averaged over their cooldowns and Orc Command on both simulated pets',
      'The TBC race/class matrix, checked row by row against sources rather than remembered. Draenei Mage was refused on a code comment calling it a Cataclysm addition; it was a launch combination, and the pinned upstream had modelled it all along',
    ],
    remaining: [
      'Feral bear/cat mode split',
    ],
    modules: [
      'domain/buffs/sampleBuffs.ts',
      'domain/consumables/sampleConsumables.ts',
      'domain/professions/sampleProfessions.ts',
      'domain/professions/characterProfessions.ts',
      'domain/enchants/sampleEnchants.ts',
      'features/buffs/BuffsPanel.tsx',
      'domain/tierlists/tierLists.ts',
      'features/tierlists/TierListsPanel.tsx',
    ],
  },
  {
    number: 4,
    title: 'Phase 4 - Simulation',
    status: 'partial',
    summary: 'Real TBC attack-table and spell-table mechanics, plus per-spec signature abilities. No rotation model yet.',
    done: [
      'Real attack table: miss/dodge/parry/glance/block/crit with skill differentials',
      'Real spell table: level-based miss, rating conversions, spell crit',
      'Armor mitigation and per-weapon damage dice',
      'Target model that active debuffs actually modify',
      'Per-spec signature abilities feeding the caster and healer estimates',
      'Configurable encounter settings and computed stat weights',
      'Rage income from auto attacks, implementing the wowsims formula, with swing-replacing abilities netting off both the damage and the rage of the swing they displace',
      'Melee and ranged haste: white damage and rage income both scale with attack speed (no Phase 2 item carries any, so it changes nothing today)',
      'Trinket and weapon effects: 49 procs and on-use buttons ingested from wowsims, folded into the stat totals at their uptime',
      'Healer mana: spend against MP5 regen, with the deficit reported rather than used to throttle the headline',
      'Meta gem activation: all 18 colour conditions ingested, an unmet meta grants nothing, and the panel says why',
    ],
    remaining: [
      'Talent scaling — the real blocker on rage income, since Flurry\'s 30% attack speed after a crit is where a Fury warrior\'s swing rate actually comes from',
      'Rage income beyond auto attacks: Bloodrage, Unbridled Wrath and damage taken are all unmodelled, so no rage dump can be afforded',
      'Multi-ability rotation priority, and cooldowns on a fight clock (they are averaged today, `classCooldowns.ts`)',
      'Effects StatBlock cannot express: damage procs, mana returns and health-only buffs are skipped rather than approximated (48 of them)',
      'Time to out of mana — needs a mana pool, and class base mana is not in the pinned wowsims source',
      'Multi-iteration variance',
      'Result charts',
    ],
    modules: ['domain/simulation/attackTable.ts', 'domain/simulation/spellTable.ts', 'features/simulator/calculateSimulation.ts', 'features/simulator/calculateStatWeights.ts'],
  },
  {
    number: 5,
    title: 'Phase 5 - Planner Workflows',
    status: 'partial',
    summary: 'Upgrade planning, side-by-side gear comparison, named saves, import/export, shareable build links, source-and-cost planning and a phone layout all work. There is no autosave, by design, and no account or cloud copy.',
    done: [
      'Upgrade finder: per-slot candidate scan scored against the live sim',
      'Side-by-side gear comparison: two items for one slot, each swapped into the worn set so set and socket bonuses count, with the stat difference and the role metric delta. Item against item rather than build against build, and both sides gemmed alike — deliberately unlike the upgrade finder, which scores your baseline as-is',
      'Build serialization foundation (types + encode/decode)',
      'Export to a portable JSON snapshot and import it back, with per-slot issues reported',
      'Named build slots stored in the browser. The autosave they once sat beside was removed when a load started clean on purpose',
      'Shareable build links: the whole build, deflate-compressed, in the URL fragment so it never reaches a server. A link opens straight into the planner wearing the build; the fullest build fits a 2,000-character Discord message',
      'Farming links: #farm=mining-300 opens Professions on that skill with its route map in view, which is how the Discord bot answers /farm',
      'Empty slots round-trip. They used to import as eighteen "no longer in the catalog" warnings and come back filled from the default gear',
      'Planner split into six sub-tabs instead of one ~15-screen column, with the stat rail persisting across all six',
      'Stat rail scoped to the spec — 12 rows rather than 26 on a Fury Warrior — with a toggle that restores every stat',
      'Search across the whole app on Ctrl K (2026-12-21): every item up to the app\'s phase, raid drop, boss, raid, spec, profession and screen, each opened where it lives, from any screen including the front door. Gems, enchants, consumables, talents and recipes are not in it',
      'Source planning: the guide Source column parsed into structured data and joined to raid loot and the catalogue, so 90.1% of recommended items say where they come from against 32.7% before',
      'Laid out for a phone: below 900px the rail becomes a band with the stats and professions behind one-line disclosures, both tab bars are a three-column grid that keeps every tab visible, every control in the rail, the tab bars, the gear popup, Raid Composition and the profession guides is a 44px target, the gear panel starts on the first screen, and no section scrolls sideways at 375px',
    ],
    remaining: [
      'No account or cloud copy of a build — a link is how one crosses devices, by design, so a build nobody saved or shared is gone on reload',
      'Build-against-build comparison — the comparison panel is item against item, by choice; comparing two whole builds is a separate question it does not answer',
      'Moving a player between raid groups is drag-only, and HTML5 drag support on touch browsers is uneven — untested on a real phone, and a tap-to-move control is the fix if it fails',
      'The ranked-gear panel is still 9.4 screens on its own — sub-tabs fixed navigation, not that panel\'s length',
    ],
    modules: [
      'features/simulator/findUpgrades.ts',
      'features/simulator/BestUpgrades.tsx',
      'features/gear/compareItems.ts',
      'features/gear/ComparePanel.tsx',
      'domain/builds/buildSerialization.ts',
      'domain/builds/shareLink.ts',
      'features/builds/ShareNotice.tsx',
      'features/builds/buildStorage.ts',
      'features/builds/BuildPanel.tsx',
      'domain/search/searchIndex.ts',
      'domain/search/searchEntries.ts',
      'features/search/SearchDialog.tsx',
    ],
  },
  {
    number: 6,
    title: 'Phase 6 - In-Game Import',
    status: 'not started',
    summary: 'A companion WoW addon that exports live character state for the planner to read.',
    done: [],
    remaining: [
      'Build the CurseForge addon that reads equipped gear, gems, enchants, talents, professions, recipes',
      'Export to a copyable blob or SavedVariables file',
      'Parse the blob client-side and diff it against the spec BiS list',
      'Run the simulator against real gear instead of a hand-picked build',
    ],
    modules: ['domain/builds/buildSerialization.ts'],
  },
]

/**
 * The UI redesign lives in docs/, not src/: research, a plan, and static HTML prototypes the owner walks through
 * tab by tab. None of it can be read off the source tree, so it is curated here, and each note links to the
 * documents that hold the detail rather than restating them. `docs` are repo paths to Markdown files, linked as
 * path wikilinks so they join the graph; `modules` are the live-app files the prototype work changed. Both are
 * checked: a path that does not exist fails the run.
 */
const PROTOTYPES_URL = 'https://josephevenson08.github.io/project-defeat/prototypes/'
const DESIGN_NOTES = [
  {
    title: 'UI Refresh',
    summary: 'The redesign: research into 25 gaming platforms, a plan, then clickable prototypes of every tab, walked through with the owner.',
    body: `**The live app is taking the decided designs, tab by tab, since 2026-10-12** (${link('Port to the Live App')}): first the look (glass, Marcellus and Figtree, a colour per tab), then each tab's layout. The prototypes themselves are static HTML in \`docs/design/prototypes/\`, published beside the app at ${PROTOTYPES_URL} (2026-10-10). Before the port, what reached the app were the data and rule fixes the prototype work turned up (see ${link('Step 2 Walkthrough')}).

**How it got here:**
1. **Research (2026-10-02):** how 25 gaming companies and player tools design their sites, 2024 to 2026. The strongest trend: print the phase, the source and the data's age beside the numbers.
2. **A plan** that turns the research's twelve recommendations (R1–R12) into work on the app. Its own status still reads "planned, not started"; the prototypes are where the design is being settled first.
3. **Four rounds of prototypes (2026-10-03):** ten directions, of which the owner picked Launcher and Portal; those two in six styles; then 3D, motion and neumorphism pushed as far as they go. Round 4 combined the 3D Portal's Serpentshrine scene with the Motion Portal's motion, and is the style every tab is built in.
4. **Step 1 (2026-10-04):** one page per tab of the site, seven in all, linked as one clickable site (${link('Tab Prototypes')}).
5. **Step 2:** tab by tab, three designs per step, and the owner picks (${link('Step 2 Walkthrough')}).

**The owner's standing rules for the prototypes:**
- Every page is dark. A tab's identity comes from its scene colour, never from a light page.
- No Blizzard art except the spell and item icons the live app already ships. No sound.
- Motion and 3D can each be switched off, reduced motion gets a still frame, and every page works without WebGL.
- The app targets TBC Anniversary Phase 2 on purpose, even though Phase 3 is live.`,
    docs: [
      ['docs/research/gaming-ui/README', 'Gaming UI research'],
      ['docs/design/UI-REFRESH-PLAN', 'UI refresh plan'],
      ['docs/design/prototypes/README', 'Prototype rounds 1–3'],
      ['docs/design/prototypes/round4/README', 'Round 4, the chosen style'],
      ['docs/design/prototypes/tabs/NEXT-SESSION-PLAN', 'Where the prototype work picks up'],
    ],
    modules: [],
    related: ['Tab Prototypes', 'Step 2 Walkthrough', 'Port to the Live App', 'TBC Motion Kit', 'Prototype Publishing', 'Roadmap Board'],
  },
  {
    title: 'Port to the Live App',
    summary: 'Bringing the decided designs into src/: the look first, then one tab per commit, and the 3D scene last as an optional layer. All eight steps are in (2026-10-24).',
    body: `The plan the owner approved on 2026-10-12 (\`docs/design/PORT-PLAN.md\`). **Option C:** the prototypes' look first, with a still backdrop per tab; the 3D scene comes last, lazy-loaded and optional. Then the tabs in order: the foundation, Spec Tier Lists, Raids, Professions, Simulation, Raid Composition, and the Character Planner one sub-tab per commit. Each step is a rewrite into React against the app's own state and domain functions, works for all 27 specs, turns the prototype's hands-on check into Playwright tests, and is pushed only after the owner says so.

**Step 0, the foundation (2026-10-12):**
- **The tab is the theme.** \`data-tab\` on \`<html>\` gives each screen its colour and its still backdrop: Home and Raids teal, Planner sky blue, Simulation gold over violet, Raid Composition warm gold, Tier Lists emerald, Professions amber. The faction no longer recolours the page (the owner's call).
- **Every tab took the new look at once:** the old token names point at the new values, so un-ported tabs have glass panels and the new type before their layouts change.
- **Type:** Marcellus, Figtree and JetBrains Mono, vendored with their licences (64 KB against the old 94 KB).
- **The top bar:** the wordmark (back to the front door, keeping the character), the sections, and under the bar the phase chip and each tab's sources.
- **Shared parts:** \`PhaseChip\`, \`Provenance\`, \`ViewSwitch\`, \`SpecIcon\`.

**Step 1, Spec Tier Lists (2026-10-12):** the tier board with a card for any spec (its place on every list, archon.gg's DPS, what it brings to a raid, its signature ability, how many are in your saved raid), and "Against the logs" behind a switch. The standings come from \`domain/tierlists/specStanding.ts\`; the tier lists now record when they were fetched.

**Step 2, Raids (2026-10-13):** the boss journal (one boss at a time, "Loot for" any spec with its ranks, the fight, the raid's attunement), "For my raid" (who in your saved raid, or the labelled example, wants each drop, and what is contested), a search across all five raids, and the game-style item tooltip the planner tabs will share. The picker screen and the rail of raids are gone; the tab takes each raid's colour.

**The maps rework** has a plan of its own (\`docs/design/MAPS-PLAN.md\`). The Professions maps were retail, post-Cataclysm art under TBC coordinates, so nodes landed in the sea; the owner decided on 2026-10-13 to swap in Wowhead's TBC-era maps at once (Step A, done: all 42 zones, Alterac Mountains included, and a test that the spawns land on land), to keep routes covering a whole skill window, to draw ground routes as straight lines with a note, and to have the tbc-researcher confirm the missing nodes before they are ingested (Step B). Step B's research is done and the node ingest is rewritten for it (extra object ids per node, seven new nodes, zones kept by share or by a range naming them, no write unless every node resolves), but Wowhead began refusing scripted requests in October 2026 and the ingest does not get around that, so \`nodeSpawns.json\` is unchanged (the owner chose to wait and retry); the guide text that was wrong regardless was corrected. Step C, the route algorithm, is done on today's nodes (2026-10-14, \`routeLoop.ts\`): records merged into spawn points, clusters a rider takes in from one spot, a loop through the clusters worth their detour (2-opt and Or-opt, outliers dropped, no crossings), measured in each zone's 3:2 shape, and every map says how many spawn points its loop passes and how long a lap is, and whether the straight line is flown (Outland at 70) or ridden on the ground. **Step 3, Professions, is built** (2026-10-17): the profession window (recipes coloured at your skill from their own thresholds, now on each step of \`craftingPaths.json\`; trainer stops in the list; a recipe's reagents; a range's loop on its TBC map) with "Which two" behind a switch, whose pair is the character's two professions; the helpers are in \`professionWindow.ts\`.

**Step 4, Simulation (2026-10-17):** "What to do next": your stat priority from the real weights ("Gem and enchant for Strength, then…"), your best upgrades with Equip, then the estimate against what players of your spec average on archon.gg, with what it misses for you, the damage sources (which sum to it), how it was computed, and every DPS spec's best case against the logs. No Run button: the three are worked out while the tab is on screen and are always current. The best-case harness moved from the tests into \`features/simulator/bestCase.ts\`, so the trust panel and the calibration test read one function; the range (1.05× to 2.13× low) and the lowest spec are computed, which showed the prototype's hand-written "Demonology" was stale (it is Destruction).

**Step 5, Raid Composition (2026-10-17):** the planning table as decided. The live panel already had the palette, aiming, Move and drag, names and the PNG export, so they stayed and the page was rebuilt around the decided layout: a hero whose counts are the data's, the raid table with a roster tag, the folded raid details, the palette's next seat and "Fill in order", groups with a coverage ring, seats with a pencil and Move and Remove, Undo after anything that removes people, and the example roster labelled as the example (and as edited). Under it: role balance, what one more seat would add with a one-press seat, what is missing and who fixes it, and the coverage lists with each buff's reach tagged, from \`domain/raidcomp/raidAdvice.ts\`.

**Step 6, the Character Planner, began with Build (2026-10-18):** the share card for the build on screen (\`features/builds/buildSummary.ts\`), its link always current, named saves with their facts, and one box for a link, build text or the addon's export that reads first: a report of what came in, the spec question, and only then "Load into the planner". The port found that an addon load emptied the Buffs tab while the report promised it would keep its own; it keeps them now.

**Step 6 continued with Ranked Gear (2026-10-18):** Wowhead's Phase 2 order for the character's own spec, slot by slot as game tooltips (the slot picker shows what you wear; each item fitted out with the guide's enchant and gems, marked when worn, with Equip), and "Where it drops" behind a switch counting the upgrades left: every item once, grouped by raid and boss in kill order, then world bosses, crafting and the rest, with "Only upgrades". The logic is \`domain/bis/rankedGear.ts\`, for all 27 specs. The port found two things: many classes' tier pieces have no boss in the loot tables, so a piece now takes the boss whose token for that slot it is bought with; and a floating tooltip inside a glass panel was placed against the panel rather than the screen, so \`FloatingTip\` now draws into the body.

**Then Compare (2026-10-19):** what you wear against another item for the same slot, as side-by-side game tooltips with the trade in one sentence ("You gain +6 Crit and lose −8 Hit…") and the simulated score. The other item comes from the spec's Wowhead list for the slot or any item it takes, and it opens on the guide's best one you do not wear. The score is still \`compareItems\`, the app's simulator, not the prototype's example weights; Equip applies what it assumed. Ranked Gear's slot picker and tooltip builder became shared (\`features/gear/SlotStrip.tsx\`, \`fittedItemTip.ts\`).

**Then Buffs (2026-10-19):** your buffs filled in from who is in your raid: pick the raid (the Raid Composition roster, an example 25 or 10, or just you) and your seat, and each buff sits under how far it reaches or under Missing with what it needs. The raid's Paladins each give the Blessing you assign; any buff can still be switched by hand; consumables take one slot each. The counting is \`domain/buffs/raidBuffs.ts\` (one buff of an exclusive set per provider, Blessings by role). The tab opens By hand with nothing on, since the app starts clean.

**Then Gear (2026-10-19):** the game's character sheet (armour left, jewellery right, weapons along the bottom, each slot with its item level, gem dots, enchant and a game tooltip), its middle column holding the character, set pips, what the gear alone adds (\`domain/gear/gearStats.ts\`, which \`calculateStats\` now uses too), the hit cap in plain words and four counts that open "What's left": a row per slot with what it still needs and a one-press fix, "Only what's left", and the targets by raid and boss. The hit cap is new for every spec (\`domain/simulation/hitCap.ts\`): special attacks, ranged attacks or spells by role, read from the simulator's own tables, less talents, race, buffs and Improved Faerie Fire; none for a healer. Building it showed the simulator's base miss against a level 73 boss was 8%, not TBC's 9% (the 1% hit suppression past a 10-point skill gap); the owner had it fixed in the port, so the sheet's 142 (95 with Precision 3/3) and the estimate agree, and melee and ranged best cases dropped 0.1–1.0%. The checklist is \`domain/bis/gearChecklist.ts\`. Slots open the app's own slot pane beside the sheet, restyled (the owner's call), so every legal item and the profession-gated enchants stay. The port found that a guide can gem against a socket bonus on purpose (a Protection Warrior's), which is not a to-do, and that the recommended set leaves a Hunter's off hand unenchanted (the guide's advice is attached before the ranks are made dense).

**Then Talents, which finished step 6 (2026-10-22):** the game's talent window for every class: three trees side by side on dark grounds with the spec's icon behind each (one at a time on a phone, with tree tabs), real icons with their rank (gold full, green open, grey locked), arrows from each prerequisite, click to learn and right-click to unlearn with the game's reason when it refuses, a tooltip on hover or focus and the chosen talent's under the frame with − and +, each tree one tab stop moved with the arrow keys. Every tooltip says what the simulator reads from the talent, in plain words (\`features/talents/talentWords.ts\`). The hit cap line follows Precision (95 at 3/3, 111 at 2/3). It opens untalented, as the app starts clean (the owner's call); "Load the <spec> preset" puts in wowsims' preset as stored for the 17 specs that have one, and "What's off" lists each rule a build breaks with a one-press fix ("Add Enrage to 5/5" fixes two of the Fury preset's three) or "Show where", then the unspent points. The rules are \`domain/talents/talentWindow.ts\`; \`whyCannotRemove\` now gives the reason a point cannot come out.

**Step 7, the scene, finished the port (2026-10-24):** the prototypes' crystal-and-water scene and their motion (${link('TBC Motion Kit')}) as one optional layer, on by default with a "3D scene" switch in the top bar that is remembered. It costs the main bundle about 1.2 KB gzipped (the switch, the rules and a loader, held under the owner's budget by a test: 1.5 KB, raised to 2 KB on 2026-10-26 since the measurement moves about 500 bytes with unrelated content); \`three\` (0.186) and the scene are their own 143 KB chunk, fetched when the browser is idle and only where the scene will run, and the DOM motion is a 1.5 KB chunk of Web Animations. Reduced motion loads neither and keeps the still backdrop; so do WebGL off or in software, under 4 GB of memory, two cores or fewer and Data Saver, and the scene gives itself up if even its lowest quality runs under 25 frames a second; the switch says why. Every tab has the prototype's colour and detail: Planner bubbles, Simulation's crystal pillars, one light per raid group, rank rings, ore glints, and each raid lit its own way. It is drawn to look as it did on three r128 (colour management off, lights scaled by π, r128's light falloff put back into the shader). The front door has its own art and no 3D, so the scene rests there. The motion each step had left out is in: tiles landing, panels rising, routes drawing, a ring of light on a seat or a slot's pane, a learned talent's pulse, the swell on a 41-point talent, a hit-cap buff, new raid coverage and Equip, and a slow tint on the hit number while it is short. The control is \`features/scene/sceneControl.ts\`; tabs call \`cue()\` from \`lib/motion.ts\`.`,
    docs: [
      ['docs/design/PORT-PLAN', 'The port plan, with each step as built'],
      ['docs/design/MAPS-PLAN', 'The maps and routes rework plan'],
    ],
    modules: [
      'App.tsx',
      'components/layout/AppShell.tsx',
      'components/layout/SectionPicker.tsx',
      'components/ui/PhaseChip.tsx',
      'components/ui/Provenance.tsx',
      'components/ui/ViewSwitch.tsx',
      'components/ui/SpecIcon.tsx',
      'domain/phase.ts',
      'domain/tierlists/specStanding.ts',
      'features/tierlists/TierListsPanel.tsx',
      'features/tierlists/TierBoard.tsx',
      'features/tierlists/AgainstTheLogs.tsx',
      'domain/raids/raidLoot.ts',
      'features/raids/RaidsPanel.tsx',
      'features/raids/BossJournal.tsx',
      'features/raids/ForMyRaid.tsx',
      'components/ui/ItemTooltip.tsx',
      'domain/professions/routeLoop.ts',
      'features/professions/FarmingRouteMap.tsx',
      'domain/professions/professionWindow.ts',
      'features/professions/ProfessionsPanel.tsx',
      'features/professions/ProfessionWindow.tsx',
      'features/professions/WhichTwo.tsx',
      'features/simulator/SimulationPanel.tsx',
      'features/simulator/bestCase.ts',
      'features/simulator/TrustPanel.tsx',
      'domain/raidcomp/raidAdvice.ts',
      'features/raidcomp/RaidCompositionPanel.tsx',
      'features/raidcomp/RaidAdvice.tsx',
      'features/builds/buildSummary.ts',
      'features/builds/BuildPanel.tsx',
      'domain/bis/rankedGear.ts',
      'features/bis/RankedGearPanel.tsx',
      'features/bis/SlotBySlot.tsx',
      'features/bis/WhereItDrops.tsx',
      'features/gear/ComparePanel.tsx',
      'features/gear/SlotStrip.tsx',
      'domain/buffs/raidBuffs.ts',
      'features/buffs/BuffsPanel.tsx',
      'domain/simulation/hitCap.ts',
      'domain/bis/gearChecklist.ts',
      'domain/gear/gearStats.ts',
      'features/gear/GearPanel.tsx',
      'features/gear/GearSheet.tsx',
      'features/gear/WhatsLeft.tsx',
      'domain/talents/talentWindow.ts',
      'features/talents/TalentsPanel.tsx',
      'features/talents/talentWords.ts',
      'lib/motion.ts',
      'features/scene/sceneControl.ts',
      'features/scene/SceneSwitch.tsx',
      'features/scene/waterScene.ts',
      'features/scene/motionLayer.ts',
    ],
    related: ['UI Refresh', 'Step 2 Walkthrough', 'Tab Prototypes', 'TBC Motion Kit'],
  },
  {
    title: 'Tab Prototypes',
    summary: 'Seven pages, one per tab of the site, each with its own scene colour over the same crystal and water.',
    body: `Each page shares one scene, a naaru-like crystal over water, and gives it its own colour and one small detail (decided 2026-10-05, built 2026-10-07). The Dark Portal designs for Home were dropped that day. Since 2026-10-10 each page's links, headings and buttons take its own colour too.

| Tab | Page | Scene | Accent | Where it stands |
| --- | --- | --- | --- | --- |
| Home | \`home.html\` | Teal, the original; one soft crystal swell per session | Teal | Settled |
| Character Planner | \`planner.html\` | Deep sea blue, rising bubbles | Sky blue | All six sub-tabs decided |
| Simulation | \`simulation.html\` | Gold over violet, crystal pillars | Gold | Decided; runs the live app's real simulator |
| Raid Composition | \`raid-composition.html\` | Warm white-gold, one light per raid group | Gold | Decided |
| Spec Tier Lists | \`tier-lists.html\` | Emerald, rank rings under the crystal | Emerald | Decided; Wowhead's tiers beside the logs |
| Raids | \`raids.html\` | Follows the chosen raid | Follows the raid | Decided; reads the live app's raid data |
| Professions | \`professions.html\` | Amber, ore veins up the pillars | Amber | Decided; the profession window and which two to take |

Moving between tabs is a plain link. A full-screen curtain was tried and removed at the owner's request (2026-10-08).`,
    docs: [
      ['docs/design/prototypes/tabs/README', 'Tab prototypes: every decision and check'],
      ['docs/design/prototypes/tabs/TABS-BRIEF', 'The brief for the seven pages'],
    ],
    modules: [],
    related: ['UI Refresh', 'TBC Motion Kit', 'Step 2 Walkthrough'],
  },
  {
    title: 'Step 2 Walkthrough',
    summary: 'Three designs per step, built as the whole page with one part swapped; the owner picks one, often borrowing from another.',
    body: `**How a step is done:** research the live app's version and its real data; build three designs, each a copy of the whole page with only that part swapped (\`make-*-pages.mjs\`); test each hands-on in a browser (\`checks/*-handson.mjs\`); show them side by side; then build the pick into the tab's page. The designs that lost stay as references, and the gallery shows the decision.

**Decided so far:**
- **Home (2026-10-05):** none of the three Dark Portal designs. Back to the original crystal over teal water, with every tab getting its own colour.
- **Raid Composition (2026-10-07, 08):** design A's planning table, made dark, filled from a palette of spec icons, with a pencil to name players. B is kept for reference; C was dropped unbuilt.
- **Planner · Gear (2026-10-09):** B, the character sheet, with C's "What's left" checklist.
- **Planner · Compare (2026-10-09):** A, side-by-side tooltips, with B's one-sentence summary.
- **Planner · Talents (2026-10-09):** A, the game's talent window, with C's "What's off" list.
- **Planner · Buffs (2026-10-09):** C, the buffs your raid brings, with A's icon tiles and a Blessing per Paladin.
- **Planner · Ranked Gear (2026-10-10):** A, Wowhead's order slot by slot as tooltips, with C's "Where it drops" (by raid and boss, upgrades marked) as a second view. B, sorted by an example score, was left out: illustrative weights can't price procs, and the Simulation tab already ranks swaps with the simulator.
- **Planner · Build (2026-10-10):** A, the share card, with C's read-first "What came in" report on its paste box. It speaks the live app's own build format, so its share link opens the same character in the live app.
- **Simulation (2026-10-11):** C, what to do next (stat priority, best upgrades, then the estimate and how far to trust it), with A's damage-source table. It runs the live app's own simulator in the page (\`gen-sim-engine.mjs\` bundles it from \`src/\`), so its numbers match the app's to the decimal.

- **The live app's front door (2026-10-11):** A, doors with a glimpse, with B's goal line on each door ("Gear my character →"), built straight into the live app's section picker: each door named by its title, a real glimpse and a counted fact on each, Simulation with a door of its own, and the import beside the Character Planner.
- **Raids (2026-10-11):** A, the boss journal (one boss at a time with the owner's art, the loot as tooltips, your spec's picks ranked from Wowhead's Phase 2 lists), with C's raid view behind a switch ("For me / For my raid"): who in your Raid Composition raid wants each drop, and which drops are contested. B, an attunement tracker, was not picked. It reads the live app's raid data (\`gen-raid-data.mjs\` bundles it from \`src/\`) and every drop's rank on all 27 specs' lists.
- **Spec Tier Lists (2026-10-12):** A, the tier board (Wowhead's three lists as rows of spec icons, a card for any spec with its place on every list, what the logs say and what it brings to a raid), with B's chart behind a switch: Wowhead's tiers against archon.gg's observed DPS for the 20 damage specs (they agree on 9). C, a raid-building view of what each spec brings, was not picked. It reads the live app's data (\`gen-tier-data.mjs\`).
- **Professions (2026-10-12):** A, the profession window (set your skill and every recipe on the path to 375 takes its colour, with reagents, vendor prices and gathering routes on a plain grid), with B's comparison behind a switch: every profession by what it gives a level 70 character, led by what it makes for your spec from Wowhead's lists, and a pair to pick. C, the road to 375 with a shopping list, was not picked. It reads the live app's data (\`gen-prof-data.mjs\`).

**Every tab of the walkthrough is decided** (2026-10-12). Building the tier lists found that the app's buff data leaves out caster-side debuffs and mana (Shadow Priest's, for one); not changed yet.

**Rules the owner set along the way,** now in the live app too (2026-10-10): Heroism is raid-wide (Anniversary patch 2.5.5); Shamans bring totems by spec; Gift of the Wild, Fortitude and Arcane Brilliance reach any group. Building against real data also found wrong data in the app: talent presets that break the game's row rules, a point that could be removed from under a deeper talent, tank loot tagged for DPS, and stale Felguard text. All are fixed. The Simulation workbench then found the upgrade finder scoring two-handers with the off hand still equipped (fixed 2026-10-11), and the Raids step two Al'ar drops tagged caster and tank that are physical DPS gear, and Tempest Keep's heroic keys listed at Honored where Phase 2 needed Revered (fixed 2026-10-11).`,
    docs: [
      ['docs/design/prototypes/tabs/README', 'Each decision, with its checks'],
      ['docs/dev-log/HANDOFF', 'Handoff: where this is right now'],
    ],
    modules: [
      'domain/talents/talentTypes.ts',
      'domain/buffs/buffScope.ts',
      'domain/buffs/sampleBuffs.ts',
      'domain/raidcomp/buffCoverage.ts',
      'domain/raids/serpentshrineCavernBosses.ts',
      'domain/raids/tempestKeepBosses.ts',
      'domain/raids/sampleAttunements.ts',
      'domain/simulation/warlockPet.ts',
      'features/raidcomp/RaidCompositionPanel.tsx',
      'features/simulator/findUpgrades.ts',
      'components/layout/SectionPicker.tsx',
    ],
    related: ['UI Refresh', 'Tab Prototypes', 'Buffs Debuffs and Consumables', 'Content Phases', 'Stat Weights'],
  },
  {
    title: 'TBC Motion Kit',
    summary: 'tbc-kit.js: the shared crystal-and-water scene and every animation, all procedural, shared by all seven tab pages.',
    body: `Built once and exposed as \`window.TBCKit\`; each page hands it its Three.js scene through the \`window.SCENE\` contract written at the top of the file. Its motion is tuned to TBC by the motion research.

- **Themes:** the five raid scenes (Serpentshrine, Tempest Keep, Hellfire, Blade's Edge, Karazhan) and the four tab themes, each with its detail: bubbles, one light per raid group, rank rings and ore glints. Themes crossfade over 1.2s.
- **Effects:** a crystal swell, embers, a rune ring, entry rings, a rebirth burst, a taint tint and a lift, each tied to a real action (equip, import, simulate).
- **Fallbacks:** a Motion switch and a 3D switch, a still frame for reduced motion, a CSS gradient in each tab's colour when WebGL is off, and performance tiers that settle after about two seconds of real frames.
- **No Blizzard art and no sound.** Everything is drawn in code.
- **In the live app since 2026-10-24** (port step 7, ${link('Port to the Live App')}): the scene and the themes ported to three 0.186 as \`features/scene/waterScene.ts\`, the DOM effects as Web Animations in \`motionLayer.ts\`, both loaded on demand. Left in the prototypes: the portal ignition, the rune ring, the rebirth burst and the lift, and the separate Motion switch (the app's motion follows reduced motion).`,
    docs: [
      ['docs/research/wow-tbc-motion/README', 'TBC motion research'],
      ['docs/research/wow-tbc-motion/recommendations', 'What the kit was built from'],
    ],
    modules: [],
    related: ['UI Refresh', 'Tab Prototypes'],
  },
  {
    title: 'Prototype Publishing',
    summary: `The prototypes are published beside the app on GitHub Pages, and checked in a real browser.`,
    body: `**Published (2026-10-10):** the deploy copies the prototypes into the built site after \`npm run build\` (\`tools/publish/copy-prototypes.mjs\`), so the gallery is at ${PROTOTYPES_URL}. It leaves out the checks, the page generators and the notes. The pages pick their icon folder from where they are opened: the repo's \`public/icons/\`, or the app's own published \`/icons/\`. The app does not link to the prototypes.

**Checks** live in \`docs/design/prototypes/tabs/checks/\` and run Playwright on the system's Edge, from the repo root:
- \`published.mjs\` opens the gallery and every page it links to as the site serves them, and checks every icon comes back as an image. \`BASE=\` points it at the live site.
- \`check-bg.mjs\` runs every tab at 1280px, at 400px, with reduced motion and with WebGL off.
- \`gear\`, \`compare\`, \`talents\` and \`buffs-handson.mjs\` press every control of each design (\`p\` for the planner's chosen tab); \`rc-handson.mjs\` and \`rc-taps.mjs\` do Raid Composition, including phone tap sizes.

**To look at them locally:** the \`prototypes\` server in \`.claude/launch.json\` serves the repo on port 8765; open \`/docs/design/prototypes/index.html\`.`,
    docs: [['docs/design/prototypes/tabs/README', 'Tab prototypes, with the publishing details']],
    modules: [],
    related: ['UI Refresh', 'Tab Prototypes'],
  },
]

// ---------------------------------------------------------------------------------------------
// Note writers
// ---------------------------------------------------------------------------------------------

/** A wikilink to a Markdown file elsewhere in the repo, by its path, so it shows up in the graph. */
function docLink(repoPath, display) {
  return `[[${repoPath}|${display}]]`
}

function moduleLinks(relatives, modules) {
  return relatives
    .map((relative) => modules.get(relative))
    .filter(Boolean)
    .map((module) => `${link(module.title)} — \`src/${module.relative}\``)
}

async function writeModuleNotes(modules) {
  for (const module of modules.values()) {
    const grouped = new Map()
    for (const symbol of module.exports) {
      if (!grouped.has(symbol.kind)) grouped.set(symbol.kind, [])
      grouped.get(symbol.kind).push(symbol.name)
    }

    const exportLines = [...grouped.entries()].map(
      ([kind, names]) => `**${kind}** — ${sortUnique(names).map((name) => `\`${name}\``).join(', ')}`,
    )

    const conceptLinks = CONCEPTS.filter((concept) => concept.modules.includes(module.relative)).map((concept) =>
      link(concept.title),
    )
    const phaseLinks = PHASES.filter((phase) => phase.modules.includes(module.relative)).map((phase) => link(phase.title))
    const designLinks = DESIGN_NOTES.filter((note) => note.modules.includes(module.relative)).map((note) => link(note.title))

    const body = [
      frontmatter({
        type: 'module',
        layer: module.layer,
        source: `src/${module.relative}`,
        lines: module.lines,
        generated: true,
        tags: [`brain/architecture`, `layer/${module.layer}`],
      }),
      '',
      `# ${module.title}`,
      '',
      `\`src/${module.relative}\` · **${module.layer}** layer · ${module.lines} lines`,
      '',
      module.doc
        ? `From the top of the file:\n\n> ${module.doc.split('\n').join('\n> ')}`
        : '_No doc comment at the top of this file._',
      '',
      '## Exports',
      '',
      exportLines.length > 0 ? exportLines.join('\n\n') : '_Nothing exported (side-effect or style module)._',
      '',
      '## Imports',
      '',
      bullets(moduleLinks(module.imports, modules)),
      '',
      '## Imported by',
      '',
      bullets(moduleLinks(module.importedBy, modules)),
      '',
      '## Concepts & phases',
      '',
      bullets([...conceptLinks, ...phaseLinks, ...designLinks]),
      '',
      `Up: ${link('Architecture Map')}`,
    ].join('\n')

    await writeNote(path.join('Architecture', 'Modules', `${safeTitle(module.title)}.md`), body)
  }
}

async function writeArchitectureMap(modules) {
  const byLayer = new Map()
  for (const module of modules.values()) {
    if (!byLayer.has(module.layer)) byLayer.set(module.layer, [])
    byLayer.get(module.layer).push(module)
  }

  const layerOrder = ['app', 'components', 'features', 'domain', 'data', 'lib']
  const layerBlurb = {
    app: 'Entry points and the root composition. Owns which tab is showing and holds the planner state every panel reads.',
    components: 'Presentational shell and primitives. No domain knowledge — these would work unchanged in a different app.',
    features: 'Per-feature panels plus the calculation functions that drive them. This is where domain data becomes a number on screen.',
    domain: 'Typed TBC knowledge: rules, formulas, and data. Nothing here imports from `features` or `components`, which is what keeps the domain reusable.',
    data: 'Older guide-oriented data that predates the domain model and is not yet migrated into it.',
    lib: 'Cross-cutting helpers with no domain meaning.',
  }

  // Most-depended-on modules are the ones worth knowing about first.
  const hubs = [...modules.values()]
    .sort((a, b) => b.importedBy.length - a.importedBy.length)
    .slice(0, 12)

  const sections = layerOrder
    .filter((layer) => byLayer.has(layer))
    .map((layer) => {
      const entries = byLayer
        .get(layer)
        .sort((a, b) => a.title.localeCompare(b.title))
        .map((module) => `- ${link(module.title)} · ${module.importedBy.length} importers`)
      return `### ${layer} (${byLayer.get(layer).length})\n\n${layerBlurb[layer] ?? ''}\n\n${entries.join('\n')}`
    })

  const body = [
    frontmatter({ type: 'moc', generated: true, tags: ['brain/architecture', 'moc'] }),
    '',
    '# Architecture Map',
    '',
    `${modules.size} modules across ${byLayer.size} layers. Every module note lists its real imports and importers, so Obsidian's graph view of this folder *is* the dependency graph.`,
    '',
    '## Dependency rule',
    '',
    'The one architectural invariant worth protecting: **`domain/` never imports from `features/` or `components/`.** Domain modules hold typed TBC knowledge that should stay usable outside this UI; features compose it. If that edge ever appears in a module note, it is a regression, not a shortcut.',
    '',
    '## Hubs',
    '',
    'The modules everything else leans on — change these carefully.',
    '',
    hubs.map((module) => `- ${link(module.title)} — ${module.importedBy.length} importers`).join('\n'),
    '',
    '## By layer',
    '',
    sections.join('\n\n'),
    '',
    `Up: ${link('Project Defeat Brain')}`,
  ].join('\n')

  await writeNote(path.join('Architecture', 'Architecture Map.md'), body)
}

async function writeDomainNotes(data, modules) {
  const { tbcClasses, getRoleForSpec, racesByClass, racesByFaction, gearSlots, sampleItems, allItems, getBaseStats } = data
  const { sampleRaids, sampleRaidBosses, sampleAttunements, sampleSignatureAbilities } = data
  const { allProfessions, sampleProfessions, gatheringGuides, sampleBuffs, sampleTargetDebuffs, sampleConsumables } = data
  const { sampleEnchants, sampleGems, bisLists } = data

  const specTitle = (className, spec) => (spec === className ? spec : `${spec} ${className}`)

  // --- Roles -----------------------------------------------------------------------------------
  const roleSpecs = new Map()
  for (const entry of tbcClasses) {
    for (const spec of entry.specs) {
      const role = getRoleForSpec(entry.className, spec)
      if (!roleSpecs.has(role)) roleSpecs.set(role, [])
      roleSpecs.get(role).push({ className: entry.className, spec })
    }
  }

  const roleBlurb = {
    'Physical DPS': 'Scores off the attack table: weapon damage plus attack power, run through miss/dodge/parry/glance/crit and then armor mitigation. Hit and expertise punch above their raw percentages because the table is ordered.',
    'Caster DPS': 'Scores off the spell table: spell power scaled by the ability coefficient, gated by spell hit and multiplied by spell crit. The 202 hit-rating cap dominates early gearing.',
    Healer: 'Scores healing throughput from healing power, coefficient, crit, and haste, with MP5 reported alongside. Throughput without a mana model is only half the picture.',
    Tank: 'Scores survivability from avoidance and armor mitigation plus stamina. Uncrittable status still needs ~490 total Defense Skill regardless of the score.',
  }

  for (const [role, specs] of roleSpecs) {
    const body = [
      frontmatter({ type: 'role', generated: true, tags: ['brain/domain', 'domain/role'] }),
      '',
      `# ${role}`,
      '',
      roleBlurb[role] ?? '',
      '',
      `## Specs (${specs.length})`,
      '',
      bullets(specs.map(({ className, spec }) => `${link(specTitle(className, spec))} — ${link(className)}`)),
      '',
      '## Related',
      '',
      bullets([link('Stat Weights'), link('Attack Table'), link('Spell Table'), link('Best in Slot')]),
      '',
      `Up: ${link('TBC Knowledge Map')}`,
    ].join('\n')
    await writeNote(path.join('Domain', 'Roles', `${safeTitle(role)}.md`), body)
  }

  // --- Classes ---------------------------------------------------------------------------------
  for (const entry of tbcClasses) {
    const legalRaces = racesByClass[entry.className] ?? []
    /*
     * Base stats are race *and* class, so a class note has to name which race it is quoting. They
     * used to hang off `tbcClasses` as one invented block per class; they are read per race from
     * the pinned wowsims commit now, and a Night Elf Druid and a Tauren Druid genuinely differ.
     */
    const statsRace = legalRaces[0]
    const notableStats = Object.entries(statsRace ? getBaseStats(entry.className, statsRace) : {})
      .filter(([, value]) => typeof value === 'number' && value > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([key, value]) => `\`${key}\` ${value}`)

    const body = [
      frontmatter({ type: 'class', generated: true, tags: ['brain/domain', 'domain/class'] }),
      '',
      `# ${entry.className}`,
      '',
      `## Specs`,
      '',
      bullets(
        entry.specs.map(
          (spec) => `${link(specTitle(entry.className, spec))} — ${link(getRoleForSpec(entry.className, spec))}`,
        ),
      ),
      '',
      `## Legal races (${legalRaces.length})`,
      '',
      bullets(
        legalRaces.map((race) => {
          const faction = racesByFaction.Alliance.includes(race) ? 'Alliance' : 'Horde'
          return `${link(race)} (${faction})`
        }),
      ),
      '',
      `## Base stats at 70${statsRace ? ` (${statsRace})` : ''}`,
      '',
      notableStats.join(' · '),
      '',
      '## Where this lives in the code',
      '',
      bullets(
        moduleLinks(
          ['domain/character/tbcClasses.ts', 'domain/character/races.ts', 'domain/character/baseStats.ts'],
          modules,
        ),
      ),
      '',
      `Up: ${link('TBC Knowledge Map')}`,
    ].join('\n')
    await writeNote(path.join('Domain', 'Classes', `${safeTitle(entry.className)}.md`), body)
  }

  // --- Races -----------------------------------------------------------------------------------
  for (const [faction, races] of Object.entries(racesByFaction)) {
    for (const race of races) {
      const classes = Object.entries(racesByClass)
        .filter(([, legal]) => legal.includes(race))
        .map(([className]) => className)
      const body = [
        frontmatter({ type: 'race', faction, generated: true, tags: ['brain/domain', 'domain/race'] }),
        '',
        `# ${race}`,
        '',
        `**${faction}**`,
        '',
        `## Legal classes (${classes.length})`,
        '',
        bullets(classes.map((className) => link(className))),
        '',
        '## Where this lives in the code',
        '',
        bullets(moduleLinks(['domain/character/races.ts'], modules)),
        '',
        `Up: ${link('TBC Knowledge Map')}`,
      ].join('\n')
      await writeNote(path.join('Domain', 'Races', `${safeTitle(race)}.md`), body)
    }
  }

  // --- Specs -----------------------------------------------------------------------------------
  for (const entry of tbcClasses) {
    for (const spec of entry.specs) {
      const title = specTitle(entry.className, spec)
      const role = getRoleForSpec(entry.className, spec)
      const ability = sampleSignatureAbilities.find(
        (candidate) => candidate.className === entry.className && candidate.spec === spec,
      )
      const bis = (bisLists ?? []).filter(
        (list) => list.className === entry.className && list.spec === spec,
      )
      const bisEntries = bis.flatMap((list) => list.entries ?? [])

      // Which raids this spec's BiS list actually sends you to — the useful cross-link. An entry's
      // instance can come from the BiS source metadata or from the catalog item it points at.
      const bisSourceRaids = sortUnique(
        bisEntries
          .map(
            (bisEntry) =>
              bisEntry.source?.instance ?? sampleItems.find((item) => item.id === bisEntry.itemId)?.instance,
          )
          .filter(Boolean)
          .map((instance) => sampleRaids.find((raid) => raid.instanceNames.includes(instance))?.name)
          .filter(Boolean),
      )

      const flaggedCount = bisEntries.filter((bisEntry) => bisEntry.needsVerification).length
      const slotsCovered = new Set(bisEntries.map((bisEntry) => bisEntry.slot)).size

      const abilityBlock = ability
        ? [
            `**${ability.name}**${ability.rank ? ` (rank ${ability.rank})` : ''} — spell ID ${ability.spellId}, ${ability.effectType}`,
            '',
            `- Cast: ${ability.castTimeSeconds === 0 ? 'instant' : `${ability.castTimeSeconds}s`}${ability.channeled ? ' (channeled)' : ''} · GCD ${ability.gcdSeconds}s${ability.cooldownSeconds ? ` · CD ${ability.cooldownSeconds}s` : ''}`,
            ability.baseAmount ? `- Base amount: ${ability.baseAmount.min}–${ability.baseAmount.max}` : undefined,
            ability.scaling.spellPowerCoefficient !== undefined
              ? `- Spell power coefficient: ${ability.scaling.spellPowerCoefficient} (basis: ${ability.scaling.basis})`
              : `- Scaling basis: ${ability.scaling.basis}`,
            ability.scaling.attackPowerCoefficient !== undefined
              ? `- Attack power coefficient: ${ability.scaling.attackPowerCoefficient}`
              : undefined,
            ability.resource ? `- Cost: ${ability.resource.cost} ${ability.resource.type}${ability.resource.note ? ` (${ability.resource.note})` : ''}` : undefined,
            // Blank line is required here: a blockquote flush against a list renders as part of it.
            ability.notes ? `\n> ${ability.notes}` : undefined,
          ]
            .filter((line) => line !== undefined)
            .join('\n')
        : '_No signature ability recorded for this spec._'

      const body = [
        frontmatter({
          type: 'spec',
          class: entry.className,
          spec,
          role,
          generated: true,
          tags: ['brain/domain', 'domain/spec', `role/${role.replace(/\s+/g, '-')}`],
        }),
        '',
        `# ${title}`,
        '',
        `${link(entry.className)} · ${link(role)}`,
        '',
        '## Signature ability',
        '',
        abilityBlock,
        '',
        `## Best in slot`,
        '',
        bis.length > 0
          ? bullets(
              bis.map(
                (list) =>
                  `**Phase ${list.phase}** — ${(list.entries ?? []).length} ranked entries across ${slotsCovered} slots · source: ${list.sourceName}`,
              ),
            )
          : '_No BiS list yet._',
        '',
        flaggedCount > 0
          ? `${flaggedCount} of ${bisEntries.length} entries are flagged ${link('Needs Verification')}.`
          : '',
        '',
        bisSourceRaids.length > 0
          ? `Sends you to: ${bisSourceRaids.map((raid) => link(raid)).join(', ')}`
          : '',
        '',
        '## Where this lives in the code',
        '',
        bullets(moduleLinks(['domain/bis/bisLists.ts', 'domain/abilities/sampleSignatureAbilities.ts'], modules)),
        '',
        '## Related',
        '',
        bullets([link('Best in Slot'), link('Signature Abilities'), link('Stat Weights'), link('Needs Verification')]),
        '',
        `Up: ${link('TBC Knowledge Map')}`,
      ].join('\n')
      await writeNote(path.join('Domain', 'Specs', `${safeTitle(title)}.md`), body)
    }
  }

  // --- Raids and bosses ------------------------------------------------------------------------
  for (const raid of sampleRaids) {
    const bosses = sampleRaidBosses
      .filter((boss) => boss.raidId === raid.id)
      .sort((a, b) => (a.encounterOrder ?? 99) - (b.encounterOrder ?? 99))
    const chain = sampleAttunements.find((candidate) => candidate.raidId === raid.id)

    const body = [
      frontmatter({
        type: 'raid',
        tier: raid.tier,
        phase: raid.phase,
        players: raid.playerSize,
        // The item catalog and BiS lists spell some instances more than one way ('Tempest Keep' vs.
        // 'The Eye'), so every spelling becomes an alias and [[Tempest Keep]] resolves either way.
        aliases: raid.instanceNames.filter((name) => safeTitle(name) !== safeTitle(raid.name)),
        generated: true,
        tags: ['brain/domain', 'domain/raid', `tier/${raid.tier}`],
      }),
      '',
      `# ${raid.name}`,
      '',
      `${raid.playerSize}-player · ${raid.tier} · ${link('Content Phases', `Phase ${raid.phase}`)} · ${raid.resetDays}-day lockout`,
      '',
      raid.description,
      '',
      '## Getting there',
      '',
      `**Zone:** ${raid.zone}`,
      '',
      raid.location,
      '',
      '## Attunement',
      '',
      raid.attunement,
      '',
      chain ? `Full chain: ${link(chain.name)} (${chain.steps.length} steps) · ${link('Attunement')}` : link('Attunement'),
      '',
      `## Bosses (${bosses.length})`,
      '',
      bullets(
        bosses.map(
          (boss) =>
            `${link(boss.name)}${boss.optional ? ' _(optional)_' : boss.encounterOrder ? ` — encounter ${boss.encounterOrder}` : ''} · ${boss.loot.length} notable drops`,
        ),
      ),
      '',
      raid.notableTrashLoot?.length
        ? `## Notable trash drops\n\n${bullets(raid.notableTrashLoot.map((entry) => `**${entry.name}**${entry.roles ? ` — ${entry.roles.map((role) => link(role)).join(', ')}` : ''}${entry.notes ? ` · ${entry.notes}` : ''}`))}`
        : '',
      '',
      '## Where this lives in the code',
      '',
      bullets(moduleLinks(['domain/raids/sampleRaids.ts', 'domain/raids/sampleRaidBosses.ts', 'features/raids/RaidsPanel.tsx'], modules)),
      '',
      `Up: ${link('TBC Knowledge Map')}`,
    ].join('\n')
    await writeNote(path.join('Domain', 'Raids', `${safeTitle(raid.name)}.md`), body)

    for (const boss of bosses) {
      const bossBody = [
        frontmatter({
          type: 'boss',
          raid: raid.name,
          order: boss.encounterOrder,
          optional: boss.optional ? true : undefined,
          generated: true,
          tags: ['brain/domain', 'domain/boss'],
        }),
        '',
        `# ${boss.name}`,
        '',
        `${link(raid.name)} · ${boss.optional ? 'optional / off the critical path' : boss.encounterOrder ? `encounter ${boss.encounterOrder}` : 'order varies'}`,
        '',
        '## Mechanics',
        '',
        boss.mechanics,
        '',
        boss.roleNotes?.length
          ? `## Per-role\n\n${bullets(boss.roleNotes.map((note) => `${link(note.role)} — ${note.note}`))}`
          : '',
        '',
        `## Notable drops (${boss.loot.length})`,
        '',
        bullets(
          boss.loot.map((entry) => {
            const roles = entry.roles?.length ? ` — ${entry.roles.map((role) => (role === 'Hybrid' ? 'Hybrid' : link(role))).join(', ')}` : ''
            const flag = entry.itemId ? '' : ` _(not in item catalog — ${link('Needs Verification')})_`
            return `**${entry.name}** (${entry.dropType})${roles}${flag}${entry.notes ? `\n  ${entry.notes}` : ''}`
          }),
        ),
        '',
        boss.notes ? `> ${boss.notes}` : '',
        '',
        `Up: ${link(raid.name)}`,
      ].join('\n')
      await writeNote(path.join('Domain', 'Bosses', `${safeTitle(boss.name)}.md`), bossBody)
    }
  }

  // --- Attunement chains -----------------------------------------------------------------------
  for (const chain of sampleAttunements) {
    const raid = sampleRaids.find((candidate) => candidate.id === chain.raidId)
    const body = [
      frontmatter({ type: 'attunement', raid: raid?.name, generated: true, tags: ['brain/domain', 'domain/attunement'] }),
      '',
      `# ${chain.name}`,
      '',
      raid ? `Unlocks ${link(raid.name)} · ${chain.steps.length} steps` : `${chain.steps.length} steps`,
      '',
      chain.summary,
      '',
      '## Before you start',
      '',
      bullets(chain.prerequisites),
      '',
      '## Steps',
      '',
      chain.steps
        .slice()
        .sort((a, b) => a.order - b.order)
        .map(
          (step) =>
            `${step.order}. **${step.title}** — ${step.location}${step.difficulty ? ` (${step.difficulty})` : ''}\n   ${step.questName ? `_Quest: ${step.questName}_\n   ` : ''}${step.requirement}`,
        )
        .join('\n'),
      '',
      '## Reward',
      '',
      chain.reward,
      '',
      `Related: ${link('Attunement')}`,
      '',
      `Up: ${link('TBC Knowledge Map')}`,
    ].join('\n')
    await writeNote(path.join('Domain', 'Attunements', `${safeTitle(chain.name)}.md`), body)
  }

  // --- Professions -----------------------------------------------------------------------------
  for (const profession of allProfessions) {
    const profile = (sampleProfessions ?? []).find((candidate) => candidate.profession === profession)
    const gathering = (gatheringGuides ?? []).find((candidate) => candidate.profession === profession)
    const body = [
      frontmatter({
        type: 'profession',
        category: profile?.category,
        generated: true,
        tags: ['brain/domain', 'domain/profession'],
      }),
      '',
      `# ${profession}`,
      '',
      profile?.category ? `**${profile.category}** profession` : '',
      '',
      profile?.notes ? `> ${profile.notes}` : '',
      '',
      profile?.tiers?.length
        ? `## Skill tiers\n\n${bullets(profile.tiers.map((tier) => `**${tier.tier}** — skill ${tier.skillRange[0]}–${tier.skillRange[1]}, level ${tier.requiredCharacterLevel}+ · ${tier.trainedFrom}`))}`
        : '',
      '',
      gathering?.ranges?.length
        ? `## Levelling ranges\n\n${bullets(gathering.ranges.map((range) => `**${range.skillRange[0]}–${range.skillRange[1]}** (level ${range.recommendedCharacterLevel}) — ${range.zones.slice(0, 4).join(', ')}`))}`
        : '',
      '',
      profile?.levelingPath?.length
        ? `## Leveling path\n\n${bullets(profile.levelingPath.map((step) => `skill ${step.skillRange[0]}–${step.skillRange[1]}: **${step.recipeOrItem}** — ${step.recipeSource}${step.keyMaterials?.length ? ` · ${step.keyMaterials.join(', ')}` : ''}`))}`
        : '',
      '',
      '## Where this lives in the code',
      '',
      bullets(moduleLinks(['domain/professions/sampleProfessions.ts', 'domain/professions/gatheringGuides.ts', 'features/professions/ProfessionsPanel.tsx'], modules)),
      '',
      `Up: ${link('TBC Knowledge Map')}`,
    ].join('\n')
    await writeNote(path.join('Domain', 'Professions', `${safeTitle(profession)}.md`), body)
  }

  // --- Concepts --------------------------------------------------------------------------------
  for (const concept of CONCEPTS) {
    const body = [
      frontmatter({ type: 'concept', generated: true, tags: ['brain/domain', 'domain/concept'] }),
      '',
      `# ${concept.title}`,
      '',
      `_${concept.summary}_`,
      '',
      concept.body,
      '',
      '## Where this lives in the code',
      '',
      bullets(moduleLinks(concept.modules, modules)),
      '',
      '## Related',
      '',
      bullets(concept.related.map((title) => link(title))),
      '',
      `Up: ${link('TBC Knowledge Map')}`,
    ].join('\n')
    await writeNote(path.join('Domain', 'Concepts', `${safeTitle(concept.title)}.md`), body)
  }

  // --- Knowledge map ---------------------------------------------------------------------------
  const counts = {
    classes: tbcClasses.length,
    specs: tbcClasses.reduce((total, entry) => total + entry.specs.length, 0),
    raids: sampleRaids.length,
    bosses: sampleRaidBosses.length,
    professions: allProfessions.length,
    items: sampleItems.length,
    // Computed, not written down. A hardcoded count here went stale the moment the next sourcing
    // batch landed, while the README promised the vault "cannot drift from the code" — which was
    // only true of the parts that were actually derived from it.
    itemsFlagged: sampleItems.filter((item) => item.needsVerification).length,
    /*
     * Items whose *stats* nothing has checked, which is a different and much smaller set than the
     * ones whose *drop source* is unconfirmed. Conflating the two had the app reporting invented
     * stats as sourced — see `statsEstimated` in `itemTypes.ts`.
     */
    itemsStatsEstimated: allItems.filter((item) => item.statsEstimated).length,
    itemsTotal: allItems.length,
    // Same rule, and the same lesson learned twice: "49 talent groups are refused by name" was
    // written into four documents and the brain generator, and every copy went stale on the day the
    // ingest changed, with nothing failing.
    talentEffects: data.talentEffects.effects.length,
    talentGroupsRefused: data.talentEffects.skipped.length,
    bisEntries: bisLists.reduce((total, list) => total + list.entries.length, 0),
    bisEntriesRankedDeeperThanOne: bisLists.reduce(
      (total, list) => total + list.entries.filter((entry) => entry.rank > 1).length,
      0,
    ),
    /*
     * Depth measured per *slot*, which is the thing a player actually reads. The entry-level count
     * above cannot answer "does this slot offer a choice" — a list can be 1,040 entries deep at rank
     * 2+ while individual slots still show one option. Counting slots is what caught the roadmap
     * claiming BiS was "one item deep" long after the ingest had fixed it.
     */
    bisSlotCount: bisLists.reduce((total, list) => total + new Set(list.entries.map((entry) => entry.slot)).size, 0),
    bisSlotsWithOneOption: bisLists.reduce((total, list) => {
      const perSlot = new Map()
      for (const entry of list.entries) perSlot.set(entry.slot, (perSlot.get(entry.slot) ?? 0) + 1)
      return total + [...perSlot.values()].filter((count) => count === 1).length
    }, 0),
    gems: sampleGems.length,
    enchants: sampleEnchants.length,
    buffs: sampleBuffs.length,
    debuffs: sampleTargetDebuffs.length,
    consumables: sampleConsumables.length,
    abilities: sampleSignatureAbilities.length,
    slots: gearSlots.length,
  }

  const body = [
    frontmatter({ type: 'moc', generated: true, tags: ['brain/domain', 'moc'] }),
    '',
    '# TBC Knowledge Map',
    '',
    'Everything the app knows about The Burning Crusade, as notes. Generated from the real data files, so if a count here looks wrong the data is wrong, not the note.',
    '',
    '## Catalog',
    '',
    Object.entries(counts)
      .map(([key, value]) => `- **${value}** ${key}`)
      .join('\n'),
    '',
    '## Roles',
    '',
    bullets([...roleSpecs.keys()].sort().map((role) => `${link(role)} — ${roleSpecs.get(role).length} specs`)),
    '',
    '## Classes',
    '',
    bullets(tbcClasses.map((entry) => `${link(entry.className)} — ${entry.specs.length} specs`)),
    '',
    '## Raids',
    '',
    bullets(
      sampleRaids.map(
        (raid) =>
          `${link(raid.name)} — ${raid.playerSize}-player ${raid.tier}, ${sampleRaidBosses.filter((boss) => boss.raidId === raid.id).length} bosses`,
      ),
    ),
    '',
    '## Professions',
    '',
    bullets(allProfessions.map((profession) => link(profession))),
    '',
    '## Concepts',
    '',
    bullets(CONCEPTS.map((concept) => `${link(concept.title)} — ${concept.summary}`)),
    '',
    `Up: ${link('Project Defeat Brain')}`,
  ].join('\n')

  await writeNote(path.join('Domain', 'TBC Knowledge Map.md'), body)

  return counts
}

async function writeProjectNotes(modules, counts) {
  for (const phase of PHASES) {
    const body = [
      frontmatter({
        type: 'phase',
        number: phase.number,
        status: phase.status,
        generated: true,
        tags: ['brain/project', 'project/phase', `status/${phase.status.replace(/\s+/g, '-')}`],
      }),
      '',
      `# ${phase.title}`,
      '',
      `**Status: ${phase.status}**`,
      '',
      phase.summary,
      '',
      '## Done',
      '',
      bullets(phase.done),
      '',
      '## Remaining',
      '',
      bullets(phase.remaining),
      '',
      '## Key modules',
      '',
      bullets(moduleLinks(phase.modules, modules)),
      '',
      '## Neighbours',
      '',
      bullets(
        [
          phase.number > 1 ? link(PHASES[phase.number - 2].title, 'Previous phase') : undefined,
          phase.number < PHASES.length ? link(PHASES[phase.number].title, 'Next phase') : undefined,
        ].filter(Boolean),
      ),
      '',
      `Up: ${link('Roadmap Board')}`,
    ].join('\n')
    await writeNote(path.join('Project', 'Phases', `${safeTitle(phase.title)}.md`), body)
  }

  const statusIcon = { complete: '✅', 'mostly complete': '🟢', partial: '🟡', 'not started': '⬜' }

  await writeNote(
    path.join('Project', 'Roadmap Board.md'),
    [
      frontmatter({ type: 'moc', generated: true, tags: ['brain/project', 'moc'] }),
      '',
      '# Roadmap Board',
      '',
      'The long-term goal: a local-first TBC Classic Anniversary simulator/planner covering every class and spec, gear, enchants, gems, talents, buffs, debuffs, consumables, rotations, encounter settings, saved builds, import/export, and gear comparison.',
      '',
      '| Phase | Status | Remaining items |',
      '| --- | --- | --- |',
      ...PHASES.map(
        (phase) =>
          `| ${link(phase.title)} | ${statusIcon[phase.status] ?? ''} ${phase.status} | ${phase.remaining.length} |`,
      ),
      '',
      '## Next honest step',
      '',
      'Build save/load is now wired, so the largest remaining gap is an accuracy one rather than a reachability one. Ranked by size of gap, not by build order — the repo owner set the priority on 2026-09-01 and the simulation model is explicitly not it, so these are the honest *gaps*, not the honest *next commit*:',
      '',
      `1. **Multi-ability rotations** — started, and **5 specs of 27 press more than one button**: Arms and Fury Warrior, Affliction and Destruction Warlock, and Shadow Priest. The other 22 are a single-ability approximation, and every spec still loses any special whose sustained rate is not computable (rage-costed abilities with no cooldown, and Steady Shot), so they remain understated by differing amounts. The engine handles arbitrary ability lists; what gates the rest is sourced ability data. Still the biggest accuracy gap in ${link('Phase 4 - Simulation')}.`,
      `2. **Tank score severity weighting** — the tank path now resolves one ordered incoming table including crushing blows (see ${link('Tank Avoidance')}), but the headline Survivability Score still weights avoidance, armor and stamina without pricing how much worse a crit or a crush is than a plain hit. The breakdown carries a damage-per-swing figure that does account for it; folding that into the score is a metric redesign and deliberately hasn't been done unilaterally.`,
      `3. **Item catalog stat provenance — closed 2026-09-05** — ${counts.itemsStatsEstimated} of ${counts.itemsTotal} catalogue items have stats nothing has checked, and neither is gear: they are the \"None\" options for slots a class cannot fill, which carry no stats because they represent an empty slot. The 23 that were real entries with invented stats — the Phase 1 prototype set, one placeholder per slot — were deleted once it was established that no BiS entry, raid-loot row or default loadout touched them and no visible slot emptied. This item previously read \"120 of 226 items still carry needsVerification\", which counted an item's *drop source* rather than its stats and so measured a gap four times the real one.`,
      `4. **BiS depth — closed 2026-09-05** — ${counts.bisEntries} ranked entries cover ${counts.bisSlotCount} slots across all 27 specs, and the ${counts.bisSlotsWithOneOption} that offer a single option are the guide being definitive rather than the ingest losing rows. Every one carries a settled qualifier — \"BiS\", \"Best\", \"Best OH\" — and none is a stopgap left without the item it is a stopgap for, which is the difference between a complete slot and a truncated one and is asserted rather than assumed. This item used to read \"BiS lists are one item deep\", true of the 27 hand-written lists and false since the Wowhead ingest replaced them; the thin tail that remained after that was never a gap either.`,
      '',
      '## Related',
      '',
      bullets([link('Decision Log'), link('Data Provenance'), link('Known Limitations'), link('Architecture Map')]),
      '',
      `Up: ${link('Project Defeat Brain')}`,
    ].join('\n'),
  )

  await writeNote(
    path.join('Project', 'Data Provenance.md'),
    [
      frontmatter({ type: 'reference', generated: true, tags: ['brain/project'] }),
      '',
      '# Data Provenance',
      '',
      'Wowhead and WoWSims are the primary research sources for item data, BiS rankings, and simulation formulas.',
      '',
      "The practical problem: Wowhead's guide pages are JavaScript-rendered, so item stat blocks could not simply be read off the page. They were cross-checked against static summaries and prior knowledge instead, which is good enough to build against and not good enough to present as fact.",
      '',
      `That gap is what ${link('Needs Verification')} exists for. Every approximated value carries the flag until someone checks it against a real item tooltip, and the UI shows the flag rather than hiding it.`,
      '',
      '## What is sourced vs. approximated',
      '',
      '- **Sourced:** TBC combat mechanics — attack table, spell table, rating conversions, coefficient formulas, armor mitigation. These come from well-documented, stable formulas.',
      '- **Sourced:** signature ability cast times, ranks, base amounts, and coefficients, including the hardcoded exceptions.',
      '- **Approximated:** most item stat blocks, weapon damage dice on non-canonical items, BiS placements, the tank avoidance baseline.',
      '- **Known wrong:** `training-sword`\'s `wowItemId` (28034) resolves to an unrelated real item.',
      '',
      '## Related',
      '',
      bullets([link('Needs Verification'), link('Known Limitations'), link('Best in Slot')]),
      '',
      `Up: ${link('Project Defeat Brain')}`,
    ].join('\n'),
  )

  await writeNote(
    path.join('Project', 'Known Limitations.md'),
    [
      frontmatter({ type: 'reference', generated: true, tags: ['brain/project'] }),
      '',
      '# Known Limitations',
      '',
      'Kept deliberately blunt. A planner that overstates its accuracy is worse than one that admits where it guesses.',
      '',
      '## Simulation',
      '',
      `- **Rotations cover 2 specs of 27** — Warrior Arms and Fury. Every other spec is modelled from a single signature ability, which understates any spec whose damage is spread across several buttons. This is the largest remaining gap. It is **not** why the Simulation tab is hidden for some roles: that tab is shown for the 20 DPS specs and hidden for the 5 Healer and 2 Tank ones because this project is for DPS.`,
      `- **"Single-ability approximation" overstated hunter coverage until 2026-08-23**, when the real count was zero — the rotation resolver filtered on \`'Melee Special'\` and never looked at Steady Shot. It is modelled now, bounded by the 1.5s hunter global cooldown and by one shot per auto-shot cycle.`,
      `- **Retribution's seals and judgement are modelled, and are faction-split** — Seal of Blood is Horde-only in Phase 2, and its judgement deals 295-325 against Judgement of Command's 68-73. Their Holy damage is **not** reduced by armor, which makes it the only unmitigated damage on the physical path. Seal of the Martyr, the Alliance equivalent added in 2.4, is out of scope with the rest of that patch.`,
      `- **Windfury Weapon is modelled for Enhancement as a proc, not an ability** — 20% per landed main-hand swing, capped by a 3s internal cooldown. The main hand is *assumed* to carry the imbue, because there is no weapon-imbue slot to read, and Elemental Weapons is not applied since it has no ingested talent effect. Flametongue on the off-hand is not modelled either.`,
      `- **No mana-costed ability is capped by mana.** \`StatBlock\` has no mana field, so the estimate reports the mana per second the modelled rate spends rather than enforcing a pool it would have to invent. It reaches every mana-costed physical ability — the hunter shot that prompted it, and an Enhancement shaman's Stormstrike. The warlock is the exception (2026-12-14): its spend above MP5 comes back through Life Tap, a global a tap (\`lifeTap.ts\`).`,
      `- The caster and healer paths model one real ability per spec (${link('Signature Abilities')}) — cooldowns priced (timed ones averaged, one-charge ones as one better cast per use), but no procs, downranking, or multi-spell priority beyond the five rotation specs.`,
      '- No multi-iteration variance and no result charts, so every number is a point estimate with no error bar.',
      '- Per-spell caster talents are priced for all five caster classes (`spellTalents.ts`; the warlock 2026-12-14, the rest 2027-01-01). Mana is not, outside the warlock\'s Life Tap, so Fire, Frost, Elemental and Balance read above their 95th percentile: a ceiling, not a parse.',
      '',
      '## Talents',
      '',
      `- Talents reach all 27 specs, but **coverage is not completeness**: ${counts.talentGroupsRefused} talent groups are refused by name, each with a reason. What is left needs a timeline, or changes one melee ability.`,
      '- Every refusal carries its own reason (per-spell effects, procs, cooldowns, utility). Stat-pipeline talents such as Toughness and Vitality are modelled: talents reach `calculateStats`, and the tank note names what Effective Health reads.',
      '- **Two talents that raise healing are modelled for their damage half only.** Spiritual Guidance and Lunar Guidance raise spell damage *and* healing in game, but wowsims implements no healer for either class at the pinned commit, so only the sourced half is ingested. A healer estimate reads low by it.',
      '',
      '## Data',
      '',
      `- The catalogue is ingested from a pinned upstream commit rather than authored, and 99.5% of entries carry a real item ID. The curated layer contributes provenance only. See ${link('Data Provenance')}.`,
      `- ${link('Needs Verification')} remains on part of the curated layer, but most of those flags govern stat blocks the ingest overrides and so cannot affect the app. The figure to watch is the unmatched curated count.`,
      '',
      '## Scope',
      '',
      '- **Phase 2 and only Phase 2.** 1,196 later-phase items are present but gated out of every reachable path.',
      '- Feral Druid is treated as physical DPS; bear/cat mode is not split.',
      '- **The app has a fixed minimum width of roughly 806px and is not mobile-responsive.** This is the shell rather than any one panel.',
      '- No backend by design. The app stays local-first; shareable links or account sync would be the only reasons to add one.',
      '',
      '## Related',
      '',
      bullets([link('Data Provenance'), link('Roadmap Board'), link('Stat Weights')]),
      '',
      `Up: ${link('Project Defeat Brain')}`,
    ].join('\n'),
  )

  // The decision log is generated once and then owned by hand — every entry below the marker
  // survives regeneration, so this note is a real running log rather than a rewritten stub.
  await writeNote(
    path.join('Project', 'Decision Log.md'),
    [
      frontmatter({ type: 'log', generated: true, tags: ['brain/project'] }),
      '',
      '# Decision Log',
      '',
      'Architectural decisions worth not re-litigating. Add new entries below the manual marker; the generated section above only carries the ones baked into the code today.',
      '',
      '## Local-first, no backend',
      '',
      'Everything runs in the browser against typed data in the repo. This is what makes the project cheap to iterate on and what shapes Phase 6: the addon import parses a pasted blob client-side rather than uploading it anywhere.',
      '',
      '## `domain/` never imports `features/`',
      '',
      `Typed TBC knowledge lives in \`domain/\` and stays free of UI concerns; \`features/\` composes it into panels. See ${link('Architecture Map')} for the full layer breakdown.`,
      '',
      '## Approximated data is flagged, not hidden',
      '',
      `${link('Needs Verification')} is a first-class field on items, raid loot, abilities, and profession tiers, and the UI surfaces it. The alternative — quietly shipping guesses — makes the whole planner untrustworthy.`,
      '',
      '## Per-class BiS files rather than one big table',
      '',
      'BiS data is split one file per class/spec/phase. It keeps diffs reviewable while 27 specs get filled in independently, at the cost of a barrel file that has to stay in sync.',
      '',
      '## Signature ability, not a rotation engine',
      '',
      'One researched ability per spec replaces the generic filler-cast placeholder. This is explicitly an intermediate step: it buys real per-spec cast times and coefficients now, without pretending to be a rotation model.',
      '',
      '## Three ways to answer a systematic gap: derive, surface, or decline',
      '',
      'Three whole-catalog gaps were closed in one pass, and each needed a different answer. That pattern is more reusable than the individual fixes.',
      '',
      '**Derive it** — armor was recorded on 5 of ~143 armour pieces, so tank mitigation read far too low. TBC armor turns out to be deterministic given item level, armour class, slot and quality, so one formula fixed dozens of items at once. Deriving is legitimate when the underlying value genuinely is a function of things already known; it is invented precision when it is not, and the difference has to be established before building, not assumed.',
      '',
      '**Surface it** — of sixteen Tier 5 set bonuses researched, not one is a flat stat addition. They attach to named abilities, to resource costs, or to the party. Recording them as stats would have invented value, so they are listed with their effects and marked as not scored. The honest fix for an invisible bias is to make it visible.',
      '',
      '**Decline it** — the Feral cat rotation is a dynamic conditional priority system tracking energy, time to next energy tick, combo points and fight duration. This engine is closed-form and never advances a clock, so that cannot be approximated inside it. The blocker is architectural, and pretending otherwise would have produced a confidently wrong number.',
      '',
      '## Effective Health, not a weighted survivability score',
      '',
      `The tank metric was \`avoidance*2 + armor*1.5 + stamina*0.1\`, where all three weights were invented. It is now Effective Health — health divided by the fraction of a swing that lands — which has no free parameters and is what TBC tanks were actually compared on. Raw damage-taken-per-second was rejected for a structural reason as much as a theorycrafting one: \`score\` is consumed by the stat-weight engine and the upgrade finder, both of which assume higher is better, so a lower-is-better headline would have silently broken both for one role. See ${link('Tank Avoidance')}.`,
      '',
      '## Item effects are averaged by uptime, or declined outright',
      '',
      'Trinkets are not stat sticks — a flat-stats model priced that entire item class at nearly zero. Procs and on-use effects contribute at `duration / cooldown`, ingested from wowsims rather than authored. Where the value is not a stat bonus at all — a damage proc, a heal, a buff on the healing target rather than the wearer — the entry records why it is unmodelled instead of approximating it into a stat. Procs with no internal cooldown use a procs-per-minute rate, which is what recovered the ones that would otherwise have been dropped.',
      '',
      '## Cooldowns are a steady state, priced two ways',
      '',
      "There is no fight clock, so a cooldown is averaged or left out, and leaving it out understates by all of it. **Timed** cooldowns (Arcane Power, Death Wish, Rapid Fire and the rest) are worth their effect for duration ÷ cooldown, the rule on-use trinkets use (the owner's call, 2026-11-02). **One-charge** cooldowns (Combustion, Elemental Mastery, Nature's Swiftness, Presence of Mind, Inner Focus, Amplify Curse) empower one cast, so each is priced as what it adds to that cast once per cycle, the cycle starting where wowsims starts it: at the press, or when the charge is spent (2026-12-12). Combustion's window is worked out exactly from its stacking crit, not simulated. The racials follow the same rules (2026-12-12): Blood Fury's stats at duration ÷ cooldown, by its three class versions, and Berserking at 10%, its full-health figure. Both understate a cooldown pressed at the pull of a short fight. Cold Blood and Shadowstep wait for the owner: the rogue estimate casts none of the finishers Cold Blood is spent on, and either puts Assassination or Subtlety above its reference.",
      '',
      '## The phase is stored once, and a later phase waits beside today\'s',
      '',
      "On 2026-12-14 Track A of the current-content plan was built on the branch `track-a-phase-foundations` (the owner's call: on a branch, started now). `src/domain/phase.ts` is the one place the phase is stored, and a test fails if any other file stores one. Ranked lists, tier lists and raids keep every phase and show the app's, so new content can land without showing early. The phase argument is typed `PhaseId`, because `.map(getTierList)` silently passed an array index as a phase and emptied the tier board. Builds record no phase: an item carries its own. A 39-item check against Wowhead's tooltips matched every name, level and phase tag, and found that healing gear's healing was overstated (wowsims' data adds the spell damage in). At the owner's word the item ingest now takes it back off, only where the result equals the tooltip: all 895 items did. On 2026-12-18 the screen text followed: a check found 19 screens still typing 'Phase 2', so text about the lists now reads the phase, and text about the logs reads the phase those logs were read for, a datum kept with the read.",
      '',
      '## A search result names a thing, and the app decides where it lives',
      '',
      "The app-wide search (2026-12-21) is an index and a ranking in `domain/search`, which cannot import a feature, so an entry says \"this boss\" or \"this drop\" and `App.tsx` turns that into a tab, a view and a scroll. A screen moving to another tab changes one switch statement and no data. In the ranking, items give way to bosses, raids and specs unless their whole name is typed: there are over a hundred items for every boss, and dozens carry a boss's name, so on equal terms \"vashj\" led with a quest item. Raids kept its own loot search because it answers a different question, how each drop ranks for your spec.",
      '',
      '## A cost goes in with the gain it holds down',
      '',
      "On 2026-12-14 the warlock's spell talents were priced from wowsims' spell files (Bane, Shadow and Flame, Devastation, Ruin, Improved Immolate, Emberstorm, Shadow Mastery, Contagion, Empowered Corruption), and Destruction switched to the Shadow Bolt filler its own talents (wowsims' Destruction preset, Succubus sacrificed) cast. Every figure was right, and Affliction and Destruction went above their 95th-percentile references, because the estimate had never charged a warlock for mana: nothing had been large enough to show it. Life Tap went in with them, as a steady state (what the rotation spends above MP5 comes back through taps, a global each), and all three land under their references: Affliction 1,264 → 1,607, Destruction 1,043 → 1,643, Demonology 974 → 1,037. **The trust range is a test of the whole model, so a correct gain that crosses it is evidence of a missing cost, not a reason to drop the gain.** Where wowsims and the tooltip disagree (Ruin on Immolate, Shadow and Flame on Immolate, Emberstorm on the DoT, Contagion on Siphon Life, Improved Life Tap on the spell-power half), the tooltip wins and the entry says so.",
      '',
      '## Above the logs is a question, and a second simulator answers it',
      '',
      "On 2027-01-01 the mage's, shaman's, priest's and druid's spell talents were priced like the warlock's, and four specs went above their 95th-percentile references: Frost 927 → 1,648 (1,152), Fire 1,112 → 1,874 (1,436), Balance 913 → 1,592 (1,408), Elemental 857 → 1,533 (1,429). A missing cost was found first, as the entry above says to look for (partial resists, 6% off every spell that is not all-or-nothing, which took 6% off the warlock too), and it was not enough. So the question the logs cannot answer, whether something is counted twice, was put to wowsims: **its own stored results are above the same percentiles for the same four specs, in weaker gear, and with its own stats fed into this model, this model reads below it over one minute.** Over five, Fire alone reads 8% above, and mana is why: wowsims' Fire Mage runs dry and this one cannot. The rule is now that a spec may read above its reference only when both of those hold, and a test checks both. Averaging the logs down to fit, or refusing a sourced talent because it crosses a line, would have hidden a right number.",
      '',
      '## Inferred data is uniformly plausible, which is why it has to be replaced rather than audited',
      '',
      'The original catalogue was written by inferring what an item *should* look like for its role. Six sourcing batches audited 48 entries against real tooltips and **every single one was wrong** — stats invented, sockets fabricated in both directions, item level flat across a whole slot. When the whole catalogue was finally checked against an ingest, **87 of 98 overlapping entries disagreed** and all 119 verifiable conflicts resolved **curated 0, ingested 119**.',
      '',
      'The lesson generalises past items: plausibility is not evidence, and a dataset produced by inference cannot be fixed by spot-checking it, because the errors are individually reasonable. It is now ingested from pinned sources, and the curated layer contributes **provenance only** — drop location, roles, crafting. Mechanical data is never authored by hand.',
      '',
      '## Plumbing before data, because data wired to nothing is this project\'s signature failure',
      '',
      'It has happened three times: 33 sourced raid buffs reaching no number because nothing rendered the panel that set them, two meta gems modelled purely as procs while `Gem` had no `effect` field, and researched per-spec ability prose that reached no surface. So when talents were extended to casters and healers, the argument was threaded through `calculateCasterDps` and `calculateHealing` **first**, and the ingest followed. Ingesting Mage effects with no caster talent argument to reach would have been the same failure a fourth time.',
      '',
      '## Coverage is not completeness, and the refusal count goes next to it',
      '',
      `Talents reach 27 of 27 specs *and* ${counts.talentGroupsRefused} talent groups are refused by name, each with a reason. Quoting only the first figure would be true and misleading. Every ingest in this repo reports what it skipped, and the surfaces that quote a coverage number quote the refusal beside it — computed from the data, because the version of this note that wrote the number down was stale within a day of the ingest changing.`,
      '',
      '## Verify before correcting, even when the data looks obviously wrong',
      '',
      'Five BiS entries named items Phase 2 cannot reach, which reads like a bad ingest. Tracing them to source showed Band of Eternity requires Scale of the Sands — the Mount Hyjal faction, Phase 3 — and Hailstone Pendant drops from Ahune during the Midsummer event added in 2.4. The phase data was right; Wowhead was being forward-looking. Correcting the "obvious" way would have deleted legitimate rankings.',
      '',
      '## Match on typed data, never on a display string',
      '',
      'Buffs recorded who provides them as prose — "Warrior", "Feral Druid" — which is fine for printing and wrong for matching. The raid-composition planner compares a roster against it, and the failure mode of a near-miss is *silent*: the buff is never credited, coverage under-reports, and a raid leader recruits for a seat they already filled. The provider is now typed and the display string is derived from it, so the two cannot drift.',
      '',
      '## Counts are computed, never written down',
      '',
      'A hardcoded "214 needsVerification flags remain" survived six sourcing batches inside this generator, while the README promised the vault could not drift from the code. It could — the guarantee only ever covered what was actually derived. Coverage figures are now computed from the data, and prose should point at them rather than restate them.',
      '',
      '## A caveat needs something that fails when it stops being true',
      '',
      'Seven user-facing statements have been found **wrong** here, and every one of them was true when written. That is the whole mechanism: closing a gap never forces the sentence describing that gap to change, so the text rots silently — and on a surface whose case for existing is describing its own limits, a confident wrong caveat is worse than no caveat.',
      '',
      'So a claim carrying a number gets an assertion rather than a promise. A stat flagged unmodelled must score exactly zero. "2 specs of 27" must match the ability data. The test pinning the caster path as talent-blind was written *to fail* on the day someone wired it, as the reminder to rewrite the flag — and when that day came, it did.',
      '',
      '## A shared budget is spent greedily, so a second button moves damage rather than adding it',
      '',
      'The rotation resolver does not divide a resource between abilities — it hands it out in priority order, first ability first, later ones dividing what is left. So adding a second ability that costs the *same* resource is not additive: it moves damage from one use to another, and only pays off if the new use returns more per point of resource than the old one.',
      '',
      'This overturned a planned piece of work rather than being a note about one. Adding Mangle (Cat) alongside Shred was queued as straightforward data, and it is a **measured 4% loss**: Shred returns 11.8 damage per energy against 10.6 for Mangle, and the Mangle debuff multiplies periodic physical damage, of which the Feral model has none. The right question for any second button is therefore "is the swap a gain", not "is the ability sourced". See [[Feral Druid]].',
      '',
      '## A buff that comes from a talent belongs to the spec, never to the class',
      '',
      'Trueshot Aura is Marksmanship, Power Infusion is Discipline, Expose Weakness is Survival — attributing them to the class credited a roster with buffs nobody in it had specced. The same rule split **Improved Faerie Fire** out of Faerie Fire: the base spell is trainer-taught to every Druid and stays class-wide, while the Balance talent that improves it became its own entry.',
      '',
      'The counterpart rule is what stopped that going too far. A walkthrough asked to restrict *base* Faerie Fire to Balance and Dreamstate Druids, which would encode a raid convention as a game rule — and it was inverted besides, since Dreamstate is a Restoration talent and Restoration is the one Druid tree with no Faerie Fire talent at all. `ExclusiveGroup.basis` exists to keep game rules and raid conventions apart, and the same distinction applies to provider attribution.',
      '',
      '## Model what a seat competes in, not what one class happens to need',
      '',
      'Seat assignments were a single `blessingId`, which was the shape of the first thing that needed one. A Paladin competes in **two** exclusive groups at once — a Blessing and an aura — so one answer per seat made two decisions fight over one field, and assigning the aura would have silently cleared the Blessing.',
      '',
      'Assignments are now keyed by `ExclusiveGroup.id`. The tell that the original shape was wrong was visible long before it broke: the domain had been able to assign *any* exclusive buff since totems got a group, and a test was already assigning an air totem through a function called `assignBlessing`.',
      '',
      '## Falsify an invariant before trusting it',
      '',
      'A test that has never been seen to fail is a hypothesis. This repo has already shipped a green suite that asserted nothing: `expect(locator).toHaveCount(0)` is vacuously true wherever the panel is not rendered, which only became possible once the planner grew sub-tabs. Every invariant added since is checked by breaking the thing it guards and confirming the failure names the real defect.',
      '',
      '## A constant nobody can explain is still a constant the reference uses',
      '',
      'The hunter pet carries an ungated `DamageMultiplier *= 0.85` that wowsims applies with **no comment at all**, alongside a `MeleeSpeedMultiplier *= 1.3` commented only as "Cobra reflexes". Neither is a talent, a family gate or a conditional. Both were absent from this model, and dropping the unexplained one for lacking a justification would have overstated every pet by 18%.',
      '',
      'So an unexplained constant is carried across as read, and the fact that it is unexplained is written down next to it. The alternative — modelling only the constants that come with a rationale — silently substitutes this project’s reasoning for the reference implementation’s behaviour, in whichever direction the missing rationale happens to point.',
      '',
      '## A second actor gets its own fields, never the shared ones',
      '',
      'A hunter pet inherits attack power, spell power, stamina and armour from its owner and **nothing else** — no crit, no hit, no haste. So the four Beast Mastery talents that scale it land on `petCritChance`, `petHitChance`, `petDamageMultiplier` and `petMeleeSpeedMultiplier` rather than on the melee fields they resemble.',
      '',
      'Sharing a field would have handed the *hunter* crit they had not earned, and it would have raised the total — which reads as progress. The test that catches it asserts the owner’s Auto Shot is byte-identical across each pet talent, because a separation bug looks exactly like an improvement from the total alone.',
      '',
      '## Split a damage source when its halves scale differently',
      '',
      'The hunter pet reports as `Pet melee`, `Pet Bite` and `Pet Claw` rather than one `Pet` row. The auto attack grows with 22% of the owner’s ranged attack power; Bite and Claw are flat rolls with no attack power scaling at all, so they shrink as a share with every upgrade the hunter equips.',
      '',
      'One row would have hidden a shrinking source behind a growing one, and the whole point of `damageSources` summing to `scoreExact` is that a change shows up **per source** rather than as a plausible total nobody can check. The test for the split asserts that 2,000 extra attack power moves the melee row and leaves the two abilities exactly where they were.',
      '',
      '## Name the actor a gate points at, not just the gate',
      '',
      'The hunter pet has three abilities and three gates that look alike and are not: Bite and Claw are limited by the **pet’s focus**, Kill Command by the **owner’s** crits, and Frenzy by the **pet’s** crits. Kill Command and Frenzy sit five lines apart in `sim/hunter/talents.go` and read different units.',
      '',
      'That distinction decides the evaluation order rather than being a detail of it: Frenzy counts Kill Command’s crits, and Kill Command counts the owner’s Steady Shot, so the pet is priced after the rotation and after Kill Command. A field named for what it does (`petCritChance`) rather than who it belongs to would have made two of these interchangeable, and the resulting number would still have looked plausible.',
      '',
      '## A cooldown is not a rate when something else gates the ability',
      '',
      'Kill Command has a 5-second cooldown, and it fires about **7.7 times a minute** rather than 12. Upstream opens a 5-second window on any **owner crit** and casts inside it, so the spell goes off on the first crit *after* the cooldown comes up rather than the instant it does. The rate is `1 / (cooldown + 1/λ)`, where λ is the rate of the gating event.',
      '',
      'The closed form is worth preferring over "on cooldown" because it degrades correctly at both ends: a character critting constantly approaches one per cooldown and never exceeds it, and one who never crits gets none at all, which is exactly the upstream gate. Where it is weak is named rather than left to be discovered — real crits are not Poisson, so the wait is less variable than this assumes and the model therefore understates.',
      '',
      '## Apply a ceiling before it binds, not after',
      '',
      'The pet ability rate is capped by focus, by each ability’s own cooldown, and by the pet’s 1.5s global cooldown. At every realistic focus income the GCD ceiling is nowhere near binding — the abilities come to roughly 0.16 uses a second where it would allow 0.67 — so a model that simply omitted it would agree with this one everywhere it is currently used.',
      '',
      'It is applied anyway, and a test proves it by handing the model an absurd focus income. A ceiling left out because nothing reaches it is indistinguishable from one that was forgotten, and it stops being harmless the moment the inputs move.',
      '',
      '## When you cannot use the expression, compute your own from the facts',
      '',
      'The Professions tab needed farming routes, and two things stood in the way. `professionTypes.ts` records that wow-professions.com’s routes are **linked, never copied** — they are that site’s craft. And Blizzard’s zone art cannot be vendored, so there was no map to draw a line on.',
      '',
      'Both were dodged by dropping a level. **Facts are not anyone’s expression**: Wowhead publishes the spawn coordinates of every gathering node as plain data, so a density grid and a nearest-neighbour circuit over those points is our own work. And coordinates are percentages of a zone’s own extent — which means the node cloud *is* the picture, and the farmable region draws its own shape with no map underneath.',
      '',
      'The general form: when the thing you want is someone else’s to give, look for the primary data underneath it and build the expression yourself. It is usually more honest and often better, because the result is derived rather than transcribed and cannot go stale when they correct something.',
      '',
      '## Measure against the reference’s own configuration, not a synthetic ideal',
      '',
      'The calibration harness dressed each spec in its primary talent tree filled to 61 points. That is not a build any TBC raider plays, and it is not a ceiling either — a real 41/20 split can be worth more than 61 points down one tree. It hid a working feature completely and made a wrong number look plausible, both in the same hour.',
      '',
      'It reads wowsims’ own raiding presets now, for the 17 of 20 DPS specs that have one. The three without keep the old rule rather than getting an invented build, and the calibration output **names which specs use which**, because a sourced spec and a synthetic one are not the same measurement and a single column would imply they were.',
      '',
      '## When two sourced datasets disagree, say which is authoritative for what',
      '',
      'wowsims writes `PiercingIce: 5` for a talent the ingested Wowhead tree caps at three ranks — an allocation the game would not accept. Neither source is simply wrong: wowsims is authoritative for coefficients and mechanics, and the Wowhead trees are the game’s own data on what a talent can *hold*.',
      '',
      'So the rank is clamped to the tree and the clamp is **reported on every run**, rather than trusting the higher number or silently dropping the talent. Splitting authority by *which fact* rather than by *which source* is what makes that decidable instead of a coin toss.',
      '',
      '## Owning a talent is not using it',
      '',
      'A Demonology warlock spends 41 points in a tree that contains Demonic Sacrifice, so a build reader hands them the talent — and upstream gates its bonus on `DemonicSacrifice && SacrificeSummon`, the talent **and** the choice. Those points bought Summon Felguard, so the demon is kept and the bonus never applies. Without that distinction the warlock collected a pet and a sacrifice bonus at once, which upstream’s `else` makes impossible.',
      '',
      'The tell was a number moving in the right direction for the wrong reason, and no assertion would have caught it: every individual value was correct and the error was one actor holding two mutually exclusive things. Measuring after every change is what found it.',
      '',
      '## A feature can be correct and invisible, and the honest move is to say so',
      '',
      'Spell school and Demonic Sacrifice landed together, both correct, and moved **no spec** in the calibration table — because the only spec whose build reaches the talent is the one spec that does not use it. The temptation is to reach for a number that makes the work look like it did something.',
      '',
      'Instead the mechanism is asserted directly — a warlock handed the talent gains exactly 1.15x, one whose spells are all a different school gains nothing — and the limitation is written where the next reader will hit it. A feature nobody can see is still a feature; a feature described as having moved something it did not is a rotted claim on day one.',
      '',
      '## Look in the right package before concluding a constant does not exist',
      '',
      'The pet focus economy sat unmodelled for a pass because a search of `sim/core/energy.go` found the rogue and druid energy constants and no focus ones, and that absence was read as the numbers being unreadable. They are all in `sim/hunter/focus.go` — 25 focus every 5 seconds, a 100 cap — one package over.',
      '',
      'A search of the wrong place returns the same empty result as a search for something that is not there. When the conclusion is going to be "this cannot be sourced", the search itself is the thing to check first.',
      '',
      '## Two surfaces may answer the same question differently, if each says which question it asked',
      '',
      'The upgrade finder scores its baseline with the gems actually socketed and its candidates with the best ones, because it asks "what should I chase from here?". The comparison panel gems **both** sides alike, because it asks "which of these two items is better" — giving one side real gemming and the other an ideal one would fold "you have not gemmed yet" into an answer about the items.',
      '',
      'So the same pair of items can show different deltas in the two panels, which looks exactly like a bug. It is resolved by disclosure rather than by forcing agreement: each panel states the question it is answering, a test pins the divergence so it reads as a decision, and `pickBestGemPerColor` is shared so they cannot drift on what a socket is *worth* even while they disagree on what to gem. Reconciling them would make one of the two answers wrong.',
      '',
      '## Round before differencing, so the arithmetic on screen adds up',
      '',
      'The comparison panel shipped twice, in one session, showing three true numbers that did not add up: a stat table printing 56 and 66 beside a difference of +9.9, and a score row printing 35.0 → 42.0 beside +7.1. Both came from rounding each side independently and then displaying the *exact* delta.',
      '',
      'The delta a reader sees is derived from the pair they see, at the cost of up to a tenth of a point. It also decides which rows exist: stat rows are filtered on the rounded values, so a pair differing by less than half a point does not occupy a row reading "8 8 +0" — a difference the table asserts and then cannot show. Anything checkable by eye has to survive being checked.',
      '',
      '## A scoped selector raises the bar for every later rule, media queries included',
      '',
      '`.app-shell:not(.app-shell-no-rail)` was written to stop the rail column being reinstated on the sections that have no rail. It fixed that — and silently killed the rule that collapses the same grid to one column below 900px, which was a bare `.app-shell`. **A media query contributes no specificity**, so the collapse matched, its query applied, and it lost the cascade at every width.',
      '',
      'The cost was the whole phone layout: the rail held a fixed 288px on a 375px screen, the app was laid out in the 87px left over, the gear paperdoll computed to 1px wide, and the mobile rules written for panels *below* the shell had never run at all. The lesson is not "avoid `:not()`" — it is that raising a selector\'s specificity is a change to every other rule targeting that element, and the ones inside media queries are the easiest to forget because they read as though they win by context.',
      '',
      '## A responsive test proves only the width and the surface it actually opened',
      '',
      'A test named "the layout reflows to phone width without overflowing" passed throughout the period the planner was unusable on a phone. It sets a 375px viewport and asserts no horizontal scroll, which is the right property — but it opens Raid Composition, and that section carries `app-shell-no-rail`, the one shell variant the bug could not affect. The two sections with a rail were the broken ones and nothing ever looked at them.',
      '',
      'Neither the viewport nor the assertion was wrong. The coverage was: one section stood in for an app whose layout differs by section. A test at a breakpoint should name which surfaces it swept, and a layout bug that only appears in one shell variant is exactly what a single-surface check cannot see.',
      '',
      '## Two errors pointing opposite ways hide each other',
      '',
      "TBC's ring enchants were filed `slot: 'Finger 1'` with no `allowedSlots`, so the second ring could never be enchanted — and they carried no profession restriction, so the first ring's four were offered to every character alive. The app understated an Enchanter by a ring and overstated everyone else by one.",
      '',
      'Neither surfaced as an obviously wrong number, because a total that is too low for one player and too high for another looks merely unfamiliar rather than broken. The practical consequence is a rule about sequencing: **fixing the slot half alone would have made the profession half worse**, handing every non-Enchanter two free ring enchants instead of one. When a defect has two sides, check whether closing one widens the other before shipping either.',
      '',
      '## A restriction that only filters the picker is not a restriction',
      '',
      'Gating ring enchants behind Enchanting filtered what the gear popup offered — and nothing else. The equipped `enchantId` lives on the gear, so taking Enchanting, enchanting both rings and dropping the profession again left +8 to five stats applied to a character the app would no longer offer it to anywhere. A saved build was the same story: `enchantId` came back on a `typeof === "string"` check with no legality test at all.',
      '',
      "`normalizeGearForCharacter` had solved exactly this problem for *items* since early on, and had never looked at enchants. The fix is `dropIllegalEnchants` beside it on the same choke point. The general form: when you add a rule about what a character may have, find every place the old answer is already stored, because the picker is only where it is chosen — not where it lives.",
      '',
      '## A comment that explains away a disagreement with a source is the bug',
      '',
      '`baseStats.ts` noticed that the pinned TBC simulator carried a race/class combination the app refused, and resolved it in prose: upstream models "Draenei Mage, added in Cataclysm", which is harmless because the app never offers it. The combination was a TBC launch one. The upstream was right, the comment was a remembered fact, and `racesByClass` had been built on the same memory — so a legal character could not be made, and the spell-hit racial never listed Mage because no Draenei Mage existed to exercise it.',
      '',
      'Two things follow. **When the pinned source and the app disagree, the disagreement is a finding to check against a third source, not an anomaly to annotate.** The guard now throws in that direction too, so the next one gets looked at the day it appears. And **verifying one wrong row is a reason to verify the table**: the other nine were checked the same day and pinned in a test as verified rather than as believed.',
      '',
      '## A source that parses badly is not a source',
      '',
      "Verifying that matrix, the first pass read each class page's race table, whose expansion markers are icons. The extraction reported Human Hunters, Gnome and Orc Priests and Dwarf Warlocks as TBC — all Cataclysm. Applied as corrections, they would have introduced four bugs to fix one.",
      '',
      "The race pages' patch-history prose and a TBC-specific guide agreed with each other and with the app on every row but one, and those are what the test cites. The rule: when an extraction contradicts well-established history, suspect the extraction first — and when two sources disagree, prefer the one that states the fact in words over the one that encodes it in an image.",
      '',
      '## Measure the thing the sentence names',
      '',
      'A phone test asserted "the panel you came for starts on the first screen" and measured where `<main>` began. `<main>` opens with both tab bars, 248px of them, so the assertion passed while the gear panel sat at y=937 on an 812px screen with nothing of it showing. The docs repeated the passing number, and the test then stayed green while a new block in the rail pushed the panel another 160px down.',
      '',
      'Neither the assertion nor the number was careless in isolation — `<main>` is a reasonable proxy until something is inserted at its top. The rule is to measure the element the claim is about, and to give a layout assertion a floor with meaning (at least 120px of the panel visible) rather than a bare "less than the viewport", which a panel one pixel onto the screen satisfies.',
      '',
      '## Changing a default changes every reader of the old one',
      '',
      'The planner switched from opening with a full default gear set to opening empty, deliberately. The save format never heard about it. An empty slot serialises as a placeholder id the item catalogue does not hold, so every import reported it as a removed item — eighteen warnings for an untouched character — and the planner rebuilt imported gear on top of the *default* set, so each of those slots came back wearing an item nobody chose.',
      '',
      'Nothing failed loudly, because each half was reasonable alone: the catalogue lookup was right to reject unknown ids, and the default baseline was right when the app opened on defaults. It surfaced only when share links made "export a half-geared build" the common case. When a default changes, the code that assumed the old one — baselines, fallbacks, "missing" checks — is where the new state goes wrong.',
      '',
      '## Related',
      '',
      bullets([link('Architecture Map'), link('Roadmap Board'), link('Data Provenance')]),
      '',
      `Up: ${link('Project Defeat Brain')}`,
    ].join('\n'),
  )

  await writeNote(
    path.join('Project', 'Vault Guide.md'),
    [
      frontmatter({ type: 'reference', generated: true, tags: ['brain/project'] }),
      '',
      '# Vault Guide',
      '',
      'How this vault works, so future-you does not have to reverse-engineer it.',
      '',
      '## Regenerating',
      '',
      '```bash\nnpm run brain\n```',
      '',
      'The generator reads the real source tree and the real domain data — module edges come from actual import statements, and class/spec/raid/boss/profession notes come from the data files themselves. Nothing about the project is duplicated by hand, so the vault cannot drift from the code without the code changing.',
      '',
      '## Hand-written notes survive',
      '',
      `Every note ends with a \`${MANUAL_MARKER}\` marker. Anything you write below it is preserved verbatim on regeneration. Anything above it will be overwritten.`,
      '',
      '## Reading the graph',
      '',
      '- **Architecture/Modules** — the dependency graph. Hubs are visible as high-degree nodes; a `domain → features` edge here is a layering regression.',
      '- **Domain** — the TBC knowledge wiki. Class → spec → role → raid → boss chains, plus concept notes for the mechanics.',
      '- **Project** — roadmap phases, decisions, provenance, limitations, and under Project/Design the UI refresh prototypes, which link out to the design docs in `docs/` by path.',
      '',
      'Graph colour groups are configured in `.obsidian/graph.json` so each layer reads at a glance.',
      '',
      '## Note naming',
      '',
      'Module notes use dotted module paths (`domain.raids.raidTypes`) because basenames collide across folders — there are several `index.ts` and two `characterTypes.ts`. Spec notes are `<Spec> <Class>` because spec names are not unique either: Holy, Protection, and Restoration are each shared by two classes.',
      '',
      `Up: ${link('Project Defeat Brain')}`,
    ].join('\n'),
  )

  return counts
}

/**
 * Fails the run on a curated note that names a module or document that does not exist. `moduleLinks` would
 * otherwise drop a mistyped path without a word, and the note would quietly lose its link to the code.
 */
function checkCuratedPaths(modules) {
  const missing = []
  for (const note of [...CONCEPTS, ...PHASES, ...DESIGN_NOTES]) {
    for (const relative of note.modules) if (!modules.has(relative)) missing.push(`${note.title}: src/${relative}`)
  }
  for (const note of DESIGN_NOTES) {
    for (const [repoPath] of note.docs) {
      if (!existsSync(path.join(REPO_ROOT, `${repoPath}.md`))) missing.push(`${note.title}: ${repoPath}.md`)
    }
  }
  return missing
}

async function writeDesignNotes(modules) {
  for (const note of DESIGN_NOTES) {
    const isMap = note.title === 'UI Refresh'
    const body = [
      frontmatter({ type: isMap ? 'moc' : 'design', generated: true, tags: ['brain/project', 'project/design', ...(isMap ? ['moc'] : [])] }),
      '',
      `# ${note.title}`,
      '',
      `_${note.summary}_`,
      '',
      note.body,
      '',
      '## Documents',
      '',
      bullets(note.docs.map(([repoPath, display]) => `${docLink(repoPath, display)} — \`${repoPath}.md\``)),
      ...(note.modules.length > 0 ? ['', '## Live-app code it changed', '', bullets(moduleLinks(note.modules, modules))] : []),
      '',
      '## Related',
      '',
      bullets(note.related.map((title) => link(title))),
      '',
      `Up: ${link(isMap ? 'Project Defeat Brain' : 'UI Refresh')}`,
    ].join('\n')
    await writeNote(path.join('Project', 'Design', `${safeTitle(note.title)}.md`), body)
  }
}

async function writeHome(modules, counts) {
  const body = [
    frontmatter({ type: 'moc', generated: true, tags: ['brain/home', 'moc'] }),
    '',
    '# Project Defeat Brain',
    '',
    'A local-first TBC Classic Anniversary simulator and gear planner, mapped as a graph. Start here.',
    '',
    '## The maps',
    '',
    `- ${link('Architecture Map')} — ${modules.size} modules with their real import edges. The dependency graph, browsable.`,
    `- ${link('TBC Knowledge Map')} — ${counts.classes} classes, ${counts.specs} specs, ${counts.raids} raids, ${counts.bosses} bosses, ${counts.professions} professions, and the mechanics behind them.`,
    `- ${link('Roadmap Board')} — six phases, what is done, and what is honestly still missing.`,
    `- ${link('UI Refresh')} — the redesign, still in prototypes: research, a plan, and every tab walked through with the owner.`,
    '',
    '## Orientation',
    '',
    `- ${link('Vault Guide')} — how to regenerate this vault and how hand-written notes survive.`,
    `- ${link('Decision Log')} — the calls already made, so they do not get re-argued.`,
    `- ${link('Data Provenance')} — what is sourced, what is approximated, and why.`,
    `- ${link('Known Limitations')} — where the numbers are wrong and by roughly how much.`,
    '',
    '## Repo entry points',
    '',
    `- [[README]] at the repo root and [[ROADMAP]] in \`docs/\` are part of this vault too, so they show up in the graph.`,
    `- ${link('App')} is the root composition: three tabs (Character Planner, Raids, Professions) over shared planner state.`,
    '',
    '## Start reading here',
    '',
    `If you are picking this project back up cold: ${link('Roadmap Board')} for where things stand, then ${link('Architecture Map')} for the layer rules, then whichever ${link('TBC Knowledge Map')} branch the next feature touches.`,
    '',
    `---\n\n_Generated from the source tree and the domain data. Regenerate with \`npm run brain\`._`,
  ].join('\n')

  await writeNote('Project Defeat Brain.md', body)
}

/**
 * The Obsidian vault root is the repo root, not `brain/` — that is what lets notes link out to
 * README.md and docs/ROADMAP.md. The cost is that Obsidian would otherwise index the entire working tree:
 * `node_modules` alone carries over a hundred package READMEs, which drown real notes in search and
 * add a cloud of orphan nodes to the graph.
 *
 * These are the folders that are never notes. Source files are left visible on purpose — being able
 * to jump from a module note to the file it documents is most of the point of rooting the vault here.
 */
const VAULT_IGNORE_FILTERS = ['node_modules/', 'dist/', 'test-results/', 'playwright-report/', '.claude/', 'coverage/']

/**
 * Owns only `userIgnoreFilters`, so a vault opened on a fresh machine is usable immediately rather
 * than requiring someone to rediscover the exclusion list in settings. Anything else the user sets
 * in app.json is preserved.
 */
async function updateAppConfig() {
  const configPath = path.join(REPO_ROOT, '.obsidian', 'app.json')
  if (!existsSync(configPath)) return

  const config = JSON.parse(await readFile(configPath, 'utf8'))
  const existing = Array.isArray(config.userIgnoreFilters) ? config.userIgnoreFilters : []
  // Preserve anything the user added themselves; only guarantee ours are present.
  const merged = [...new Set([...VAULT_IGNORE_FILTERS, ...existing])]

  const unchanged = existing.length === merged.length && existing.every((entry, index) => entry === merged[index])
  if (unchanged) return

  config.userIgnoreFilters = merged
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8')
}

/**
 * Obsidian's graph is unreadable without colour groups at this note count, so the generator owns
 * that part of the config. Everything else in graph.json is left as the user set it.
 */
async function updateGraphConfig() {
  const configPath = path.join(REPO_ROOT, '.obsidian', 'graph.json')
  if (!existsSync(configPath)) return

  const config = JSON.parse(await readFile(configPath, 'utf8'))
  config.colorGroups = [
    { query: 'path:"brain/Architecture/Modules" layer/domain', color: { a: 1, rgb: 6534764 } },
    { query: 'path:"brain/Architecture/Modules" layer/features', color: { a: 1, rgb: 15637086 } },
    { query: 'path:"brain/Architecture/Modules" layer/components', color: { a: 1, rgb: 6799576 } },
    { query: 'path:"brain/Domain/Specs"', color: { a: 1, rgb: 16755370 } },
    { query: 'path:"brain/Domain/Raids" OR path:"brain/Domain/Bosses"', color: { a: 1, rgb: 15029510 } },
    { query: 'path:"brain/Domain/Concepts"', color: { a: 1, rgb: 6803964 } },
    { query: 'path:"brain/Project"', color: { a: 1, rgb: 16766720 } },
    { query: 'tag:#moc', color: { a: 1, rgb: 16777215 } },
  ]
  config.collapse_color_groups = false
  // The default 250 link distance packs 300 notes into a hairball; loosen it.
  config.linkDistance = 120
  config.repelStrength = 14
  config.showTags = false

  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8')
}

/** Fails loudly on a wikilink that points at a note that does not exist. Aliases count as targets. */
async function checkLinks() {
  const files = (await walk(VAULT_ROOT)).filter((file) => file.endsWith('.md'))
  const titles = new Set(files.map((file) => path.basename(file, '.md')))
  // README.md and docs/ROADMAP.md live outside brain/ but are inside the Obsidian vault.
  for (const rootNote of ['README.md', 'docs/ROADMAP.md']) {
    if (existsSync(path.join(REPO_ROOT, rootNote))) titles.add(path.basename(rootNote, '.md'))
  }

  for (const file of files) {
    const aliasLine = (await readFile(file, 'utf8')).match(/^aliases: \[([^\]]*)\]$/m)
    if (!aliasLine) continue
    for (const alias of aliasLine[1].split(',')) {
      const trimmed = alias.trim()
      if (trimmed) titles.add(trimmed)
    }
  }

  const broken = []
  for (const file of files) {
    const content = await readFile(file, 'utf8')
    for (const match of content.matchAll(/\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/g)) {
      const target = match[1].trim()
      // a path link (see docLink) names a Markdown file by its place in the repo
      const resolves = target.includes('/') ? existsSync(path.join(REPO_ROOT, `${target}.md`)) : titles.has(target)
      if (!resolves) {
        broken.push(`${path.relative(VAULT_ROOT, file)} -> [[${target}]]`)
      }
    }
  }
  return { total: titles.size, broken: sortUnique(broken) }
}

// ---------------------------------------------------------------------------------------------

async function main() {
  const modules = await scanModules()
  const data = await loadDomainData()

  const missingPaths = checkCuratedPaths(modules)
  if (missingPaths.length > 0) {
    console.error(`brain: ${missingPaths.length} curated path(s) that do not exist:`)
    for (const entry of missingPaths) console.error(`  ${entry}`)
    process.exitCode = 1
    return
  }

  await writeModuleNotes(modules)
  await writeArchitectureMap(modules)
  const counts = await writeDomainNotes(data, modules)
  await writeProjectNotes(modules, counts)
  await writeDesignNotes(modules)
  await writeHome(modules, counts)
  await updateGraphConfig()
  await updateAppConfig()

  const { broken } = await checkLinks()

  console.log(
    `brain: ${stats.written + stats.unchanged} notes (${stats.written} written, ${stats.unchanged} unchanged, ${stats.preserved} with preserved manual sections)`,
  )
  console.log(`brain: ${modules.size} modules mapped`)

  if (broken.length > 0) {
    console.error(`brain: ${broken.length} broken wikilink(s):`)
    for (const entry of broken) console.error(`  ${entry}`)
    process.exitCode = 1
    return
  }
  console.log('brain: all wikilinks resolve')
}

await main()
