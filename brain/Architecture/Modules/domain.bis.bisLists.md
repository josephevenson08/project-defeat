---
type: module
layer: domain
source: src/domain/bis/bisLists.ts
lines: 271
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.bis.bisLists

`src/domain/bis/bisLists.ts` · **domain** layer · 271 lines

From the top of the file:

> Phase 2 BiS rankings, generated from the Wowhead class guides by `tools/ingest/ingest-bis.mjs`.
> 
> These replace 27 hand-written files that were one item deep — nearly every slot offered a single
> option while the panel labelled it "1 ranked", presenting one guess as a considered ranking. The
> guides carry four or five real options per slot, which is what the feature was missing.
> 
> Entries are keyed by `wowItemId` in the generated data and resolved to catalogue ids here, so a
> ranking survives the catalogue being re-ingested under different slugs. An entry whose item is not
> in the catalogue is dropped rather than rendered as a dead id — `tools/ingest/supplement-items.mjs`
> exists to keep that count at zero, and the test suite asserts it.

## Exports

**function** — `getBisListForSpec`, `getGuideRecommendation`, `requireBisList`

**const** — `allBisLists`, `bisLists`, `bisRankingsFetchedAt`

## Imports

- [[domain.bis.bisTypes]] — `src/domain/bis/bisTypes.ts`
- [[domain.bis.rankedSource]] — `src/domain/bis/rankedSource.ts`
- [[domain.character.characterTypes]] — `src/domain/character/characterTypes.ts`
- [[domain.gear.gearSlots]] — `src/domain/gear/gearSlots.ts`
- [[domain.gear.itemCatalogue]] — `src/domain/gear/itemCatalogue.ts`
- [[domain.gear.slotCompatibility]] — `src/domain/gear/slotCompatibility.ts`
- [[domain.gear.slotVisibility]] — `src/domain/gear/slotVisibility.ts`
- [[domain.phase]] — `src/domain/phase.ts`

## Imported by

- [[domain.bis.gearChecklist]] — `src/domain/bis/gearChecklist.ts`
- [[domain.bis.index]] — `src/domain/bis/index.ts`
- [[domain.bis.rankedGear]] — `src/domain/bis/rankedGear.ts`
- [[features.professions.professionSources]] — `src/features/professions/professionSources.ts`
- [[features.simulator.bestCase]] — `src/features/simulator/bestCase.ts`

## Concepts & phases

- [[Best in Slot]]
- [[Phase 2 - Gear Gems Enchants]]

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
