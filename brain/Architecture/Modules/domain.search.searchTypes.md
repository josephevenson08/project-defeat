---
type: module
layer: domain
source: src/domain/search/searchTypes.ts
lines: 52
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.search.searchTypes

`src/domain/search/searchTypes.ts` · **domain** layer · 52 lines

From the top of the file:

> What a search result opens.
> 
> **It names the thing, never the screen it is on.** Which tab holds a boss or a spec is the app's to
> decide, and `domain/` cannot see the app. `screen` is the one exception, and its id is the app's own:
> the app hands its screens in, and gets the same id back.

## Exports

**type** — `SearchEntry`, `SearchGroup`, `SearchGroupId`, `SearchTarget`

## Imports

- [[domain.character.characterTypes]] — `src/domain/character/characterTypes.ts`
- [[domain.gear.gearSlots]] — `src/domain/gear/gearSlots.ts`
- [[domain.gear.itemTypes]] — `src/domain/gear/itemTypes.ts`
- [[domain.professions.index]] — `src/domain/professions/index.ts`

## Imported by

- [[domain.search.index]] — `src/domain/search/index.ts`
- [[domain.search.searchEntries]] — `src/domain/search/searchEntries.ts`
- [[domain.search.searchIndex]] — `src/domain/search/searchIndex.ts`

## Concepts & phases

_None._

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
