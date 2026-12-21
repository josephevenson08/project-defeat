import { getClassDefinition, tbcClassNames } from '../character/tbcClasses'
import type { CharacterProfile } from '../character/characterTypes'
import { gearSlots } from '../gear/gearSlots'
import type { GearSlot } from '../gear/gearSlots'
import { defaultMaxPhase, getItemById, isWithinDefaultPhase } from '../gear/itemCatalogue'
import { isItemAllowedForCharacter } from '../gear/characterItemRules'
import type { EquippedGear } from '../gear/itemTypes'
import { emptyItemForSlot } from '../gear/slotCompatibility'
import { isClassLegalForRace, racesByFaction } from '../character/races'
import { PRIMARY_PROFESSION_LIMIT, primaryProfessions } from '../professions/characterProfessions'
import type { Profession } from '../professions/professionTypes'
import { defaultSimulationTarget } from '../simulation/sampleEncounters'
import { BUILD_FORMAT_VERSION, type BuildImportIssue, type BuildImportResult, type SavedBuild } from './buildTypes'

export type BuildState = {
  character: CharacterProfile
  gear: EquippedGear
  activeBuffIds: readonly string[]
  activeConsumableIds: readonly string[]
  activeTargetDebuffIds: readonly string[]
  talentPoints: Readonly<Record<number, number>>
  target: SavedBuild['target']
}

export function serializeBuild(state: BuildState): SavedBuild {
  const gear: SavedBuild['gear'] = {}

  gearSlots.forEach((slot) => {
    const equipped = state.gear[slot]
    if (!equipped) return
    gear[slot] = {
      itemId: equipped.item.id,
      gemIds: [...equipped.gemIds],
      ...(equipped.enchantId ? { enchantId: equipped.enchantId } : {}),
    }
  })

  return {
    version: BUILD_FORMAT_VERSION,
    savedAt: new Date().toISOString(),
    character: { ...state.character },
    gear,
    activeBuffIds: [...state.activeBuffIds],
    activeConsumableIds: [...state.activeConsumableIds],
    activeTargetDebuffIds: [...state.activeTargetDebuffIds],
    talentPoints: { ...state.talentPoints },
    target: { ...state.target },
  }
}

/** Talent points arrive as an id-keyed map; anything else in that field is discarded rather than trusted. */
function isPointMap(value: unknown): value is Record<number, number> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.entries(value).every(([key, entry]) => Number.isFinite(Number(key)) && typeof entry === 'number' && entry >= 0)
  )
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string')
}

function validateCharacter(value: unknown): CharacterProfile | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const candidate = value as Partial<CharacterProfile>
  const { faction, race, className, spec } = candidate

  if (faction !== 'Alliance' && faction !== 'Horde') return undefined
  if (typeof race !== 'string' || !racesByFaction[faction].includes(race)) return undefined
  if (typeof className !== 'string' || !tbcClassNames.includes(className)) return undefined
  if (!isClassLegalForRace(className, race)) return undefined
  if (typeof spec !== 'string' || !getClassDefinition(className).specs.includes(spec)) return undefined

  /*
   * Professions are **dropped when wrong rather than rejecting the build**, unlike everything above.
   * The fields above decide who the character is, and a build naming an illegal race/class pair
   * describes nobody. Professions decide which profession-locked enchant they may carry: a build
   * from before this field existed simply has none, and one carrying junk is a build whose gear and
   * talents are still perfectly good. Refusing it outright would throw away far more than it
   * protects.
   *
   * Over-long lists are truncated rather than dropped whole, for the same reason. The enchant filter
   * reads membership, so a third profession would otherwise widen what the character can take.
   */
  const professions = validateProfessions(candidate.professions)

  return professions ? { faction, race, className, spec, professions } : { faction, race, className, spec }
}

function validateProfessions(value: unknown): readonly Profession[] | undefined {
  if (!Array.isArray(value)) return undefined
  const valid = value.filter(
    (entry): entry is Profession => typeof entry === 'string' && primaryProfessions.includes(entry as Profession),
  )
  const unique = [...new Set(valid)].slice(0, PRIMARY_PROFESSION_LIMIT)
  return unique.length > 0 ? unique : undefined
}

/**
 * Parses a pasted/stored build defensively. Anything structurally wrong is rejected outright, but a
 * build referencing gear that no longer exists (or that's illegal for the character it was saved
 * with) is still loaded — the offending slots are dropped and reported as issues, so a catalog
 * change can't render an otherwise-good saved build unusable.
 */
export function parseBuild(raw: string): BuildImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: "That doesn't look like a build — it isn't valid JSON." }
  }

  return validateBuild(parsed)
}

/**
 * The validation half of `parseBuild`, split out so already-parsed builds (named slots read back
 * from storage as one JSON object) go through exactly the same checks as a pasted string, rather
 * than a second, subtly different implementation that could drift.
 */
export function validateBuild(parsed: unknown): BuildImportResult {
  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'A build must be a JSON object.' }
  }

  const candidate = parsed as Partial<SavedBuild>

  if (candidate.version !== BUILD_FORMAT_VERSION) {
    return {
      ok: false,
      error: `Unsupported build version ${String(candidate.version)}. This app reads version ${BUILD_FORMAT_VERSION}.`,
    }
  }

  const character = validateCharacter(candidate.character)
  if (!character) {
    return { ok: false, error: 'The build has a missing or illegal character (faction/race/class/spec combination).' }
  }

  const issues: BuildImportIssue[] = []
  const gear: SavedBuild['gear'] = {}

  if (typeof candidate.gear === 'object' && candidate.gear !== null) {
    Object.entries(candidate.gear).forEach(([slotKey, value]) => {
      const slot = slotKey as GearSlot
      if (!gearSlots.includes(slot)) {
        issues.push({ message: `Ignored unknown gear slot "${slotKey}".` })
        return
      }
      if (typeof value !== 'object' || value === null || typeof (value as { itemId?: unknown }).itemId !== 'string') {
        issues.push({ slot, message: `Ignored malformed entry for ${slot}.` })
        return
      }

      const saved = value as { itemId: string; gemIds?: unknown; enchantId?: unknown }

      /*
       * **An empty slot is a value, not a missing item.** The app starts every character with nothing
       * equipped, and an empty slot saves as its placeholder id — which the item catalogue has never
       * contained, because the placeholders are built on demand. So every build with an empty slot came
       * back reporting that slot's item as "no longer in the catalog", and an untouched character
       * produced eighteen of those warnings. Worse, the dropped slots were then refilled from the
       * default gear, so the build loaded wearing seventeen items nobody had equipped.
       *
       * Matched per slot, so a placeholder filed under the wrong slot still reads as unknown.
       */
      if (saved.itemId === emptyItemForSlot(slot).id) {
        gear[slot] = { itemId: saved.itemId, gemIds: [] }
        return
      }

      const item = getItemById(saved.itemId)
      if (!item) {
        issues.push({ slot, message: `${slot}: item "${saved.itemId}" is no longer in the catalog.` })
        return
      }
      if (!isItemAllowedForCharacter(item, character.className, character.spec, slot)) {
        issues.push({ slot, message: `${slot}: ${item.name} isn't legal for a ${character.spec} ${character.className}.` })
        return
      }
      /*
       * **Later-phase gear is worn and noted, not dropped.** This used to reject it: the item is
       * real and legal for the class, but past the phase the planner covers, so the slot was emptied
       * and the reason reported.
       *
       * The first real in-game export (2026-09-28) showed what that costs. Half the owner's shaman
       * was Phase 3, and a rule meant to keep the app honest instead handed them a gutted copy of
       * their own character. Wearing it is the honest answer, because the stats are real; what
       * genuinely stops at Phase 2 is the *ranking* half — BiS lists, the upgrade finder, "missing
       * vs BiS" — and saying so is this note's job.
       *
       * The player still cannot pick one by hand: `getItemsForSlotAndCharacter` filters the picker.
       */
      if (!isWithinDefaultPhase(item)) {
        issues.push({
          slot,
          message: `${slot}: ${item.name} is Phase ${item.phase} gear. It is equipped and its stats count, but rankings only cover Phase ${defaultMaxPhase}.`,
        })
      }

      gear[slot] = {
        itemId: saved.itemId,
        gemIds: isStringArray(saved.gemIds) ? saved.gemIds : [],
        ...(typeof saved.enchantId === 'string' ? { enchantId: saved.enchantId } : {}),
      }
    })
  } else {
    issues.push({ message: 'The build had no gear section; falling back to defaults.' })
  }

  const target =
    typeof candidate.target === 'object' &&
    candidate.target !== null &&
    typeof (candidate.target as { level?: unknown }).level === 'number' &&
    typeof (candidate.target as { armor?: unknown }).armor === 'number'
      ? (candidate.target as SavedBuild['target'])
      : defaultSimulationTarget

  return {
    ok: true,
    issues,
    build: {
      version: BUILD_FORMAT_VERSION,
      savedAt: typeof candidate.savedAt === 'string' ? candidate.savedAt : new Date().toISOString(),
      character,
      gear,
      activeBuffIds: isStringArray(candidate.activeBuffIds) ? candidate.activeBuffIds : [],
      activeConsumableIds: isStringArray(candidate.activeConsumableIds) ? candidate.activeConsumableIds : [],
      activeTargetDebuffIds: isStringArray(candidate.activeTargetDebuffIds) ? candidate.activeTargetDebuffIds : [],
      talentPoints: isPointMap(candidate.talentPoints) ? candidate.talentPoints : {},
      target,
    },
  }
}

/** Rebuilds live `EquippedGear` from a saved build, layering saved slots over a supplied baseline. */
export function applySavedGear(baseline: EquippedGear, saved: SavedBuild['gear']): EquippedGear {
  const next: EquippedGear = { ...baseline }

  Object.entries(saved).forEach(([slotKey, value]) => {
    if (!value) return
    const slot = slotKey as GearSlot
    // The placeholder is not in the catalogue, so it has to be recognised before the lookup below
    // discards it — see the same check in `validateBuild`.
    if (value.itemId === emptyItemForSlot(slot).id) {
      next[slot] = { item: emptyItemForSlot(slot), gemIds: [] }
      return
    }
    const item = getItemById(value.itemId)
    if (!item) return
    next[slotKey as GearSlot] = {
      item,
      gemIds: [...value.gemIds],
      ...(value.enchantId ? { enchantId: value.enchantId } : {}),
    }
  })

  return next
}
