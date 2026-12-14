---
type: module
layer: domain
source: src/domain/builds/buildTypes.ts
lines: 52
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.builds.buildTypes

`src/domain/builds/buildTypes.ts` · **domain** layer · 52 lines

From the top of the file:

> Bumped whenever the shape below changes incompatibly. Import refuses anything it doesn't
> recognise rather than silently half-loading a build from a future or ancient version.
> 
> **A build records no phase** (the plan's question 9, taken at its default by Track A, package 2,
> 2026-12-14). A build is item ids, and an item carries its own phase, so a build made today still
> loads when the app's phase moves: gear past the ceiling is worn and noted, never dropped. Adding a
> phase would mean bumping this version for nothing a build cannot already say. The owner can
> still choose otherwise.

## Exports

**const** — `BUILD_FORMAT_VERSION`

**type** — `BuildImportIssue`, `BuildImportResult`, `SavedBuild`, `SavedGearSlot`

## Imports

- [[domain.character.characterTypes]] — `src/domain/character/characterTypes.ts`
- [[domain.gear.gearSlots]] — `src/domain/gear/gearSlots.ts`
- [[domain.simulation.encounterTypes]] — `src/domain/simulation/encounterTypes.ts`

## Imported by

- [[App]] — `src/App.tsx`
- [[domain.builds.addonImport]] — `src/domain/builds/addonImport.ts`
- [[domain.builds.buildSerialization]] — `src/domain/builds/buildSerialization.ts`
- [[domain.builds.shareLink]] — `src/domain/builds/shareLink.ts`
- [[features.builds.BuildPanel]] — `src/features/builds/BuildPanel.tsx`
- [[features.builds.buildStorage]] — `src/features/builds/buildStorage.ts`
- [[features.builds.buildSummary]] — `src/features/builds/buildSummary.ts`
- [[features.builds.ShareNotice]] — `src/features/builds/ShareNotice.tsx`

## Concepts & phases

- [[Build Serialization]]

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
