---
type: module
layer: domain
source: src/domain/simulation/spellTalents.ts
lines: 235
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.simulation.spellTalents

`src/domain/simulation/spellTalents.ts` · **domain** layer · 235 lines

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
> The warlock batch is first, because its spell files were read and every warlock spec casts what
> it changes. Procs (Improved Shadow Bolt, Nightfall) are not here: they need a timeline.

## Exports

**function** — `impactCoefficient`, `spellCritMultiplierWith`, `talentedSpell`

**const** — `spellTalents`

**type** — `SpellTalent`, `SpellTalentEffect`, `TalentedSpell`

## Imports

- [[domain.abilities.abilityTypes]] — `src/domain/abilities/abilityTypes.ts`
- [[domain.character.characterTypes]] — `src/domain/character/characterTypes.ts`

## Imported by

- [[features.simulator.calculateSimulation]] — `src/features/simulator/calculateSimulation.ts`

## Concepts & phases

_None._

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
