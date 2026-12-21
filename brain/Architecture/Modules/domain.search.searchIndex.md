---
type: module
layer: domain
source: src/domain/search/searchIndex.ts
lines: 159
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.search.searchIndex

`src/domain/search/searchIndex.ts` · **domain** layer · 159 lines

From the top of the file:

> Everything the app can be searched for, read off the data it already ships: the raids, bosses and
> drops of the app's phase and earlier, every spec, every profession, and every item that can be had.
> 
> Nothing here is written by hand except `RAID_LETTERS`, so new content is searchable the day it is
> ingested, and raising `CURRENT_PHASE` opens the later raids here as it does everywhere else.

## Exports

**function** — `searchIndex`

## Imports

- [[domain.character.tbcClasses]] — `src/domain/character/tbcClasses.ts`
- [[domain.gear.itemCatalogue]] — `src/domain/gear/itemCatalogue.ts`
- [[domain.gear.itemTypes]] — `src/domain/gear/itemTypes.ts`
- [[domain.gear.obtainability]] — `src/domain/gear/obtainability.ts`
- [[domain.professions.index]] — `src/domain/professions/index.ts`
- [[domain.raids.index]] — `src/domain/raids/index.ts`
- [[domain.search.searchTypes]] — `src/domain/search/searchTypes.ts`
- [[domain.tierlists.specStanding]] — `src/domain/tierlists/specStanding.ts`

## Imported by

- [[domain.search.index]] — `src/domain/search/index.ts`

## Concepts & phases

- [[Phase 5 - Planner Workflows]]

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
