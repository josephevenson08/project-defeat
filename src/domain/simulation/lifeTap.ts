/**
 * **A warlock's mana, priced as time** (2026-12-14). Until the spell talents were read, no warlock
 * estimate had a mana term at all: every spell was free, and the estimates were low enough for
 * nothing to show it. Pricing Bane, Ruin and the rest took Affliction and Destruction above their
 * 95th-percentile references, which is what an estimate with infinite mana does once nothing else
 * holds it down.
 *
 * A warlock does not run out of mana; it buys it back with health. So the cost is time, not a cap:
 * whatever the rotation spends above its regeneration comes back through Life Tap, and each tap is a
 * global the filler does not get. That is a steady state, like the cooldowns: the opening mana pool
 * and potions are left out, which a long fight makes small and which understates a short one.
 *
 * wowsims (`sim/warlock/lifetap.go` @3301fca): spell 27222, 582 mana, plus 0.8 of spell power, on
 * the global, and its rotation taps whenever mana runs short. Wowhead's TBC tooltip: "Converts 582
 * health into 582 mana." Improved Life Tap's tooltip: "Increases the amount of Mana awarded by your
 * Life Tap spell by 20%" at 2. wowsims raises only the 582 by it; the tooltip says the mana awarded,
 * so the whole tap is raised here.
 */
export const LIFE_TAP = {
  spellId: 27222,
  baseMana: 582,
  spellPowerCoefficient: 0.8,
  improvedLifeTapTalentId: 1007,
  improvedPerRank: 0.1,
} as const

/** Mana one Life Tap returns. */
export function lifeTapMana(spellPower: number, improvedLifeTapRanks: number): number {
  return (LIFE_TAP.baseMana + LIFE_TAP.spellPowerCoefficient * spellPower) * (1 + LIFE_TAP.improvedPerRank * improvedLifeTapRanks)
}

/** What a rotation needs to buy its mana back: mana per tap, a tap's global, and the regeneration that comes free. */
export type ManaFromTaps = { manaPerTap: number; tapSeconds: number; regenPerSecond: number }

/**
 * How many filler casts a second fit once the taps are paid for, given the share of time the
 * maintained spells leave, the filler's cast time and cost, and the mana per second those
 * maintained spells spend. Taps per second are whatever the spend above regeneration needs:
 *
 *   f × castSeconds + tapSeconds × (fixedSpend + f × cost - regen) / manaPerTap = freeShare
 *
 * and with regeneration that already covers the spend there is no tap and nothing changes.
 */
export function fillerCastsWithTaps(
  freeShare: number,
  castSeconds: number,
  cost: number,
  fixedSpend: number,
  mana: ManaFromTaps,
): { castsPerSecond: number; tapsPerSecond: number } {
  const unpaced = castSeconds > 0 ? freeShare / castSeconds : 0
  if (fixedSpend + unpaced * cost <= mana.regenPerSecond || mana.manaPerTap <= 0) return { castsPerSecond: unpaced, tapsPerSecond: 0 }
  const castsPerSecond = Math.max(
    0,
    (freeShare - (mana.tapSeconds * (fixedSpend - mana.regenPerSecond)) / mana.manaPerTap) /
      (castSeconds + (mana.tapSeconds * cost) / mana.manaPerTap),
  )
  const tapsPerSecond = Math.max(0, fixedSpend + castsPerSecond * cost - mana.regenPerSecond) / mana.manaPerTap
  return { castsPerSecond, tapsPerSecond }
}
