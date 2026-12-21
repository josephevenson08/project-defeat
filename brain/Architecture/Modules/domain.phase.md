---
type: module
layer: domain
source: src/domain/phase.ts
lines: 69
generated: true
tags: [brain/architecture, layer/domain]
---

# domain.phase

`src/domain/phase.ts` · **domain** layer · 69 lines

From the top of the file:

> The game and phase every number in the app is for, and the one place the phase is stored.
> 
> **Phase 2 on purpose.** Later content is live on the Anniversary realms, and the app still targets
> Phase 2 (Serpentshrine Cavern and Tempest Keep) by the owner's choice: its rankings, loot and tier
> lists are all Phase 2 data. Saying so on every screen is what stops a later-phase player reading
> them as current.
> 
> **One source of truth** (Track A, package 1 of `PLAN_FOR_CURRENT_ITERATION.md`, 2026-12-14). The
> label, the gear ceiling the pickers and rankings filter on (`defaultMaxPhase` in `itemCatalogue.ts`)
> and the phase the addon import warns past (`addonImport.ts`) all read `CURRENT_PHASE` from here, so
> moving phase is one edit. Raising it is Track C and needs the owner's go: today's data is Phase 2.
> 
> What reads the ceiling and what does not, so a single constant is not read as "everything is
> gated" (the plan's check 1e):
> - **Read it:** the slot pickers and item search (`getItemsForSlot` and friends, via
>   `defaultMaxPhase`), the ranked lists (entries above it are dropped, `bisLists.ts`), the saved-build
>   and addon-import warnings, and the label on every screen.
> - **Do not:** gems (`sampleGems.ts`: all of them, phase 3 and 5 ones included, plan question 27),
>   enchants (question 28), consumables and buffs (no phase field at all, question 29). Each waits on
>   the owner.

## Exports

**function** — `getPhase`

**const** — `CURRENT_PHASE`, `GAME_NAME`, `PHASE_LABEL`, `PHASES`

**type** — `GamePhase`, `PhaseId`

## Imports

_None._

## Imported by

- [[components.layout.SectionPicker]] — `src/components/layout/SectionPicker.tsx`
- [[components.ui.ItemTooltip]] — `src/components/ui/ItemTooltip.tsx`
- [[components.ui.PhaseChip]] — `src/components/ui/PhaseChip.tsx`
- [[domain.bis.bisLists]] — `src/domain/bis/bisLists.ts`
- [[domain.builds.addonImport]] — `src/domain/builds/addonImport.ts`
- [[domain.gear.itemCatalogue]] — `src/domain/gear/itemCatalogue.ts`
- [[domain.raids.sampleRaids]] — `src/domain/raids/sampleRaids.ts`
- [[domain.simulation.dpsReference]] — `src/domain/simulation/dpsReference.ts`
- [[domain.tierlists.tierLists]] — `src/domain/tierlists/tierLists.ts`
- [[features.bis.RankedGearPanel]] — `src/features/bis/RankedGearPanel.tsx`
- [[features.bis.rankedSession]] — `src/features/bis/rankedSession.ts`
- [[features.bis.SlotBySlot]] — `src/features/bis/SlotBySlot.tsx`
- [[features.bis.WhereItDrops]] — `src/features/bis/WhereItDrops.tsx`
- [[features.character.CharacterStrip]] — `src/features/character/CharacterStrip.tsx`
- [[features.gear.compareSession]] — `src/features/gear/compareSession.ts`
- [[features.gear.GearPanel]] — `src/features/gear/GearPanel.tsx`
- [[features.gear.gearSession]] — `src/features/gear/gearSession.ts`
- [[features.gear.GearSheet]] — `src/features/gear/GearSheet.tsx`
- [[features.gear.WhatsLeft]] — `src/features/gear/WhatsLeft.tsx`
- [[features.professions.professionSources]] — `src/features/professions/professionSources.ts`
- [[features.raidcomp.exportRosterImage]] — `src/features/raidcomp/exportRosterImage.ts`
- [[features.raids.BossJournal]] — `src/features/raids/BossJournal.tsx`
- [[features.raids.ForMyRaid]] — `src/features/raids/ForMyRaid.tsx`
- [[features.raids.raidSources]] — `src/features/raids/raidSources.ts`
- [[features.raids.RaidsPanel]] — `src/features/raids/RaidsPanel.tsx`
- [[features.search.SearchDialog]] — `src/features/search/SearchDialog.tsx`
- [[features.simulator.SimulationPanel]] — `src/features/simulator/SimulationPanel.tsx`
- [[features.tierlists.tierFormat]] — `src/features/tierlists/tierFormat.ts`
- [[features.tierlists.TierListsPanel]] — `src/features/tierlists/TierListsPanel.tsx`

## Concepts & phases

- [[Port to the Live App]]

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
