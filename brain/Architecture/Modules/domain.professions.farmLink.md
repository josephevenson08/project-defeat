---
type: module
layer: domain
source: src/domain/professions/farmLink.ts
lines: 26
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.professions.farmLink

`src/domain/professions/farmLink.ts` · **domain** layer · 26 lines

From the top of the file:

> A link that opens the Professions tab on one gathering profession at one skill, `#farm=mining-300`.
> 
> The Discord bot's `/farm` ends in one, since a chat reply cannot show the map. It is in the fragment
> beside `#build=`, so opening it asks the server for nothing but the page.

## Exports

**function** — `readFarmLink`

**const** — `FARM_HASH_KEY`, `farmHash`

**type** — `FarmLink`

## Imports

- [[domain.professions.gatheringPlan]] — `src/domain/professions/gatheringPlan.ts`
- [[domain.professions.professionTypes]] — `src/domain/professions/professionTypes.ts`

## Imported by

- [[domain.professions.index]] — `src/domain/professions/index.ts`

## Concepts & phases

_None._

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
