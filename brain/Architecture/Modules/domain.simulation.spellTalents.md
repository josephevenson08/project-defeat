---
type: module
layer: domain
source: src/domain/simulation/spellTalents.ts
lines: 628
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.simulation.spellTalents

`src/domain/simulation/spellTalents.ts` · **domain** layer · 628 lines

From the top of the file:

> **Talents that change particular spells** (2026-12-14): a cast time, a coefficient, one spell's
> damage, crit chance or crit damage. The talent ingest reads only upstream's `talents.go`, and these
> live in the spell files instead, so they are written out here by hand, as the cooldowns are in
> `classCooldowns.ts`, each from the pinned wowsims spell file (3301fca) and the Wowhead TBC tooltip
> stored in the talent JSON. Where the two disagree the tooltip wins, and the entry says so.
> 
> Every effect is per rank. Within a talent ranks add; between talents the multipliers multiply,
> which is how wowsims writes them (`DamageMultiplier: 1 * (1 + …) * (1 + …)`).
> 
> The warlock's came first; the mage's, shaman's, priest's and druid's followed on 2027-01-01.
> 
> **A proc is here only where its average is exact.** Ignite's burn is a fixed share of every crit,
> Lightning Overload a fixed chance on every landed bolt, and Nature's Grace one faster cast per
> crit, so none of them needs a timeline. Improved Shadow Bolt and Nightfall do, and are not here.

## Exports

**function** — `impactCoefficient`, `spellCritMultiplierWith`, `spellCritWorth`, `spellHitTalents`, `talentedSpell`

**const** — `spellTalents`

**type** — `SpellTalent`, `SpellTalentEffect`, `TalentedSpell`

## Imports

- [[domain.abilities.abilityTypes]] — `src/domain/abilities/abilityTypes.ts`
- [[domain.character.characterTypes]] — `src/domain/character/characterTypes.ts`

## Imported by

- [[domain.simulation.hitCap]] — `src/domain/simulation/hitCap.ts`
- [[features.simulator.calculateSimulation]] — `src/features/simulator/calculateSimulation.ts`

## Concepts & phases

_None._

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
