---
type: module
layer: domain
source: src/domain/gear/classProficiency.ts
lines: 111
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.gear.classProficiency

`src/domain/gear/classProficiency.ts` · **domain** layer · 111 lines

From the top of the file:

> What each class can put on: its heaviest armour, the weapons it can hold and which of those in two
> hands, and what goes in its ranged or relic slot.
> 
> **Transcribed from wowsims/tbc at the commit the item catalogue is pinned to**
> (`3301fca5`, `ui/core/proto_utils/utils.ts`: `classToMaxArmorType`, `classToEligibleWeaponTypes`,
> `classToEligibleRangedWeaponTypes`, `dualWieldSpecs`), and checked against that file row by row by a
> script on 2026-12-21.
> 
> It says what a class **can** use, so anything not listed is refused. The rules it replaced said what
> a class could *not* use, one list a class, and a list like that is wrong by default: the Warrior had
> none at all and was offered 27 wands, the Druid's and the Priest's left out shields, and nobody's
> mentioned armour, so a Mage was offered plate.

## Exports

**function** — `canDualWield`, `isProficient`, `isSecondWeapon`

**const** — `CLASS_PROFICIENCY`

## Imports

- [[domain.character.characterTypes]] — `src/domain/character/characterTypes.ts`
- [[domain.gear.itemTypes]] — `src/domain/gear/itemTypes.ts`
- [[domain.gear.slotCompatibility]] — `src/domain/gear/slotCompatibility.ts`

## Imported by

- [[domain.gear.characterItemRules]] — `src/domain/gear/characterItemRules.ts`

## Concepts & phases

_None._

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
