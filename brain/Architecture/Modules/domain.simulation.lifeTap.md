---
type: module
layer: domain
source: src/domain/simulation/lifeTap.ts
lines: 61
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.simulation.lifeTap

`src/domain/simulation/lifeTap.ts` · **domain** layer · 61 lines

From the top of the file:

> **A warlock's mana, priced as time** (2026-12-14). Until the spell talents were read, no warlock
> estimate had a mana term at all: every spell was free, and the estimates were low enough for
> nothing to show it. Pricing Bane, Ruin and the rest took Affliction and Destruction above their
> 95th-percentile references, which is what an estimate with infinite mana does once nothing else
> holds it down.
> 
> A warlock does not run out of mana; it buys it back with health. So the cost is time, not a cap:
> whatever the rotation spends above its regeneration comes back through Life Tap, and each tap is a
> global the filler does not get. That is a steady state, like the cooldowns: the opening mana pool
> and potions are left out, which a long fight makes small and which understates a short one.
> 
> wowsims (`sim/warlock/lifetap.go` @3301fca): spell 27222, 582 mana, plus 0.8 of spell power, on
> the global, and its rotation taps whenever mana runs short. Wowhead's TBC tooltip: "Converts 582
> health into 582 mana." Improved Life Tap's tooltip: "Increases the amount of Mana awarded by your
> Life Tap spell by 20%" at 2. wowsims raises only the 582 by it; the tooltip says the mana awarded,
> so the whole tap is raised here.

## Exports

**function** — `fillerCastsWithTaps`, `lifeTapMana`

**const** — `LIFE_TAP`

**type** — `ManaFromTaps`

## Imports

_None._

## Imported by

- [[features.simulator.calculateSimulation]] — `src/features/simulator/calculateSimulation.ts`

## Concepts & phases

_None._

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
