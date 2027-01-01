# Project Defeat — handoff

**Started 2026-08-09, substantially rewritten 2026-08-15, current to 2027-01-01 (the port complete and live; the move to Phase 4 waits on Wowhead pages the owner saves by hand).** A self-contained brief for picking
this up in a fresh chat. If `git log` disagrees with this file, trust git.

**Start here:** read "Where this is right now", directly below. It covers everything needed to continue. The port's
plan is [`docs/design/PORT-PLAN.md`](../design/PORT-PLAN.md), and the next steps are also at the top of
[`docs/design/prototypes/tabs/NEXT-SESSION-PLAN.md`](../design/prototypes/tabs/NEXT-SESSION-PLAN.md). Everything
further down this file is the record of how earlier decisions were reached, newest first.

---

## Where this is right now (2027-01-01 — READ THIS FIRST)

### For the next chat, in one paragraph

**The app is finished and live for Phase 2; the open work is moving it to Phase 4, and that waits on saved Wowhead pages.** The redesign port is complete (see "Where this was on 2026-10-24" below). The plan is [`PLAN_FOR_CURRENT_ITERATION.md`](../../PLAN_FOR_CURRENT_ITERATION.md), kept current by a scheduled run each morning (Day 60 on 2027-01-01). **Track A** (packages 1 to 3: one phase module, room in the types, a catalogue spot-check) is built and merged into `main`. **Track B** (the new loot, rankings and tier lists) needs Wowhead's pages, and Wowhead refuses the ingest scripts, so the owner saves them by hand; they are in a ZIP on the owner's other computer, to be dropped in the owner's Downloads folder. While that waits, whole-app search (Ctrl K), a Discord bot, three Gear tab fixes and the casters' spell talents were built; each has a section below. **Sunwell is dated 2027-01-14**, two weeks out. **The owner has given standing permission to commit and push finished work**; pushing `main` redeploys the live site.

### Done on 2027-01-01: the other casters' spell talents, partial resists, and four specs above the logs

On the branch `caster-spell-talents`, pushed. **It waits for the owner's word to merge into `main`** (merging redeploys the site), because it lets four specs read above real players, and exempting a spec from that check has always been the owner's call.

- **The mage's, shaman's, priest's and druid's per-spell talents are in `spellTalents.ts`** beside the warlock's: 36 rows, each from the pinned spell file and the tooltip, the tooltip winning where they disagree (Elemental Precision on Frostbolt: wowsims doubles it, the tooltip does not). New kinds of effect: a spell's own hit, a burn that is a share of the crit (Ignite), a free copy (Lightning Overload), a shorter cast after a crit (Nature's Grace), extra ticks and a shorter cooldown.
- **Partial resists** (`partialResistFactor` in `spellTable.ts`, from wowsims' `spell_resistances.go`): a level 73 boss takes 6% off every spell that is not binary (Frostbolt and Mind Flay are), poisons and seals included. This was a cost left out everywhere, so the warlocks, the rogues and Retribution went down a little.
- **Survival of the Fittest's 3% to all attributes** is read for Feral (it had been refused as crit reduction only).
- **The Gear tab's hit cap counts a talent that helps the spec's own spells hit:** Arcane and Shadow need 76 rating, not 202; Fire and Frost 164.
- **Best cases** (reference): Arcane 1,153 → 1,273 (2,092), Fire 1,112 → 1,874 (1,436), Frost 927 → 1,648 (1,152), Elemental 857 → 1,533 (1,429), Balance 913 → 1,592 (1,408), Shadow 858 → 1,234 (1,337), Destruction 1,643 → 1,544 (1,845), Affliction 1,607 → 1,510 (1,643), Demonology 1,037 → 981 (1,687), Retribution 1,163 → 1,151, Combat 1,432 → 1,427, Assassination 1,423 → 1,418, Subtlety 1,388 → 1,384, Feral 1,115 → 1,127. Fifteen specs read 1.01× to 1.72× low (Demonology lowest), four read above.
- **Why the four are believed.** wowsims' own stored results are above the same percentiles for the same four, in Phase 1 gear (Fire 1,570, Frost 1,633, Elemental 1,512; Balance 1,439 in Phase 2's). With wowsims' final stats fed into this model, ours over theirs is, at 300 and 60 seconds: Fire 1.08 / 0.83, Frost 0.80 / 0.68, Elemental 0.93 / 0.88, Balance 0.94 / 0.92, Shadow 0.97 / 0.95, Destruction 0.91 / 0.83. Fire's 1.08 is mana: theirs runs out. Both checks are tests now (`wowsimsRuns` in `tests/planner.spec.ts`), and a fifth spec going above fails.
- **On screen:** the trust panel and "What is modelled" say how many read below and name the ones above, with the reason, all computed (`trustRange`, `namedAbove`).
- **The 3D scene's device check moved into its lazy chunk** (`unavailable` in `motionLayer.ts`). The scene layer has a 2 KB budget in the main bundle (the owner's, 2026-10-26), and `main` was already at 2,045 of 2,048 bytes: the figure moves by hundreds with unrelated content, and this work tipped it over. It measures 1,796 now with the same test and limit. The switch says "on" for a moment longer before it says "unavailable" on a device that can't run it.
- **Next in the same vein:** a mana budget for the casters that are not warlocks. It is what would bring the four down in a long fight, and what Arcane (1.64× low) needs before Arcane Blast's stacks can be priced. Then Moonfire and Insect Swarm in Balance's rotation, and the Water Elemental.

### Next, in order (2027-01-01)

0. **Merge `caster-spell-talents`, or not** (above).
1. **When the owner says the ZIP is here:** unpack it into a new, empty folder (it is downloaded data), move the pages into `tools/ingest/saved-pages/` (ignored by git: the pages are Wowhead's, never commit them), run `node tools/ingest/saved-pages.mjs` and report which of the 47 are missing. Then packages 7 (tier lists, keeping Phase 2's beside the new ones), 6 (Phase 4 guides) and 4 (raid loot); see "Track B" below.
2. **The Discord bot needs the owner's token** in `discord-bot/.env` (never committed); `discord-bot/SETUP.md` has the steps. Signing in, the link card and the Raspberry Pi files are untested until then.
3. **Does Karazhan's door still need The Master's Key?** Only someone in the game can settle it. The answer goes in `today` in `sampleAttunements.ts`, and the site and the bot follow.
4. The owner's open questions in the table below, and Cold Blood and Shadowstep.

### What the owner has to decide, in this order

Nothing moves until the first two are answered; the daily run adds questions but never decides.

| Order | Question | Why it is first |
| --- | --- | --- |
| ~~21, 22~~ | **Answered 2026-12-14: on a branch, started now.** Track A (packages 1 to 3) is built on `track-a-phase-foundations`, not merged; see the section below. | — |
| ~~10, 19~~ | **Answered 2026-12-18: save the pages by hand** (Wowhead stays the one source). `node tools/ingest/saved-pages.mjs` lists the 47 pages wanted and which are saved. | G1 passed: packages 4, 6 and 7 can start once pages are saved. |
| ~~1, 2, 14, 17~~ | **Answered 2026-12-18:** one phase, the whole app moves (Phase 2 stays in the repo, hidden); target **Phase 4 directly**; **one ranking per spec, Wowhead's Phase 4 list**; Karazhan, Serpentshrine and Tempest Keep attunement chains **stay as they are** (Blizzard removed only Hyjal's and Black Temple's). | G2 passed. |
| 23 | A target date, or a smaller first release (Zul'Aman plus badge gear, say). | With Sunwell dated, a smaller first release may be the realistic shape. |

**Apart from the plan, one simulator call:** price Cold Blood and Shadowstep, the two one-charge cooldowns left (see below)? Each puts a rogue spec above its 95th-percentile reference (Assassination reads 1,423 against 1,434, Subtlety 1,388 against 1,391), so it means arguing a second `thin` reference, modelling the finishers Cold Blood is spent on first, or leaving them refused.

### Search across the whole app, Ctrl K (2026-12-21)

The last item of the October UI plan (3.1), built while the saved Wowhead pages wait. `src/domain/search/` holds the index (3,450 or so entries read off the data the app ships, built on the first search in about 10 ms) and the ranking; `src/features/search/` holds the dialog and the recents; `App.tsx`'s `openSearchTarget` decides where each kind of result goes. Three things to know:

- **An entry names a thing, not a screen.** `SearchTarget` says "this boss", and `App` maps that to a tab, so `domain/` stays clear of `features/`. The app hands its own screens in.
- **It follows the phase by itself.** The raids come from `sampleRaids` and the items through `isWithinDefaultPhase`, so raising `CURRENT_PHASE` opens Phase 4 here too. Only a raid's letters that are not its initials are typed (`RAID_LETTERS`, "SSC"): add "BT" only if the initials rule misses it (it does not).
- **Items give way to people and places** (`standing` in `searchEntries.ts`), or "vashj" leads with a quest item. The order is pinned in `tests/search.spec.ts`.

### Attunements re-checked, and the bot's `/attune` (2026-12-24)

- **All three chains were read again** against Blizzard's attunement post, Warcraft Wiki's quest pages and Warcraft Tavern. Corrected: Tempest Keep's title is "Champion of the Naaru", and needs Serpentshrine's chain too (it said "Hand of A'dal"); the Arcatraz key's chain runs through The Mechanar and The Botanica, not The Shattered Halls and The Steamvault; the Mercy timer starts at the gauntlet, and the axe comes from the Executioner; Karazhan's chain opens at 68; the Blackened Urn's dungeons are Heroic. "Every raider gets a signet" had no source and is gone.
- **Each chain now has `today`, `checkedAt` and `sources`.** The app is set in Phase 2, when all three were required, and the game has moved on, so both the raid's About page and `/attune` say whether it is still needed. Serpentshrine and Tempest Keep: no, since 2026-08-27, from [Kaivax's post](https://us.forums.blizzard.com/en/wow/t/new-raids-open-at-300-pm-pdt-on-august-27/2340643/44). That settles what `PLAN_FOR_CURRENT_ITERATION.md` still lists as "Tavern summary only".
- **Karazhan stays flagged.** One site says it opened with the others, another says its key is the one still needed, and Kaivax's posts in that thread never name it. A test keeps the flag and an "unclear" `today` together.

### Discord bot: `/bis`, `/whodrops`, `/loot`, `/farm`, `/import` (2026-12-21)

Built while the ZIP of saved Wowhead pages waits on the owner's other computer. In `discord-bot/`, with its own `package.json` so the website never installs discord.js.

- **A command is a function from text to a `Reply`** (`src/replies/`), `src/discord.ts` turns that into a message, and `src/bot.ts` is the only file that imports discord.js. `tests/bot.spec.ts` runs all of it but `bot.ts`, asking for every spec, item, raid and boss there is. Print an answer with `npm run try --prefix discord-bot -- bis fury warrior`, after a build.
- **It adds no data.** Names and suggestions come from the Ctrl K index, the set from `buildRecommendedSet`, and the phase from `phase.ts`, so Phase 4 reaches the bot when it reaches the app.
- **Not proven:** signing in, the build link as a card, and the Raspberry Pi files in `pi/`. They need the owner's token; `SETUP.md` has the steps.
- **`/farm` ends in a link the site had to learn:** `#farm=mining-300` (`domain/professions/farmLink.ts`), read beside `#build=` in `App.tsx`, opens Professions on that skill and scrolls to the map through the same `arrival` step as Ctrl K. Khorium's 246 spawns in Hellfire are real data: 242 sit on Fel Iron's spots, so the guide's "every mining node in Hellfire is Fel Iron" now says so.
- **`/import` is the Gear tab's checklist in a message** (`checkSlot`), except that it also puts each main-hand pick on before reading the off hand, so a one-hander opens it. It found two faults in `addonImport.ts`, both fixed: "constructor" passed as a race, and a broken gear entry threw.
- **Next:** `/import` can take a second ranking source once one's terms are checked.

### Two weak rings or trinkets (2026-12-22)

The Gear tab offered the same #1 ring for both slots, because each slot was read on its own. `gearChecklist` now reads a pair together: the weaker slot (`weakestFirst` in `rankedGear.ts`) is offered the best pick, and the other is read as if that were already on. So a #2 beside something worse now counts as best, not as a slot to fix. `checkSlot` alone still reads one slot against the gear as it is; use `gearChecklist` for anything a player sees.

### Gear newer than the lists (2026-12-21)

The Gear and Ranked Gear tabs offered Phase 2's best as an upgrade on Phase 3 gear, because they read "not on the list" as "worse than everything on it". `isNewerThanLists` in `rankedGear.ts` is the one rule now: `wornRank` gives such an item 0, above every rank, and a `SlotCheck` marks it `newer` and leaves it out of "best of ranked". The bot's `/import` uses the same rule. It follows `CURRENT_PHASE`, so moving the app to Phase 4 starts judging Phase 3 gear with no change here.

### Gear rules: what a class can wear (2026-12-21)

- **`domain/gear/classProficiency.ts` says what each class *can* use**, transcribed from wowsims/tbc at the catalogue's pinned commit. It replaced per-class lists of what a class could *not* use, which offered whatever they forgot: 27 wands to a Warrior, shields to a Druid and a Priest, plate to a Mage, and a one-hander in every class's off hand.
- **`isItemAllowedForCharacter` takes the slot** when the item is going somewhere other than its own slot. Only the off hand needs it: a sword is legal for a Mage and a sword in the off hand is not.
- **A spec's guide outranks the hand-written tags** (`bis/guidePicks.ts`). `roles` and `allowedSpecs` in `sampleItems.ts` refused 23 guide picks to the spec whose guide ranks them. A Fire or Frost Mage who equipped the guide's set lost its #1 legs on the next reload.
- **16 rows that are not gear are left out of the ingest** (`EXCLUDED_NAME` in `ingest-items.mjs`): 14 "QR <quest number>" rewards, "Creature - Maiev's Glaive", and a staff marked UNUSED.

**If `git status` shows hundreds of renamed copies (`<file>-<computer name>.<ext>`), it is OneDrive, not work.** Until 2026-12-21 this repo sat in a OneDrive folder; the working copy is now `C:\Users\josep\Projects\Project Defeat`, and the one still in OneDrive is old and not to be worked in. That day a sync put older cloud versions over 131 tracked files and moved `main` back a month, keeping the current versions as renamed copies. Everything pushed was safe: compare with `origin/main`, back up, restore the branch and the files from it, and only then remove the copies.

### Track B: saving the pages (2026-12-18)

**What the owner does next:** save Wowhead pages into `tools/ingest/saved-pages/` (ignored by git). Open each, press Ctrl+S, choose **"Webpage, HTML Only"**. File names do not matter: a page is recognised by the address it states in its own source. Run `node tools/ingest/saved-pages.mjs` to see the list and which are done:

- **3 tier lists** (package 7): same three addresses as Phase 2; Wowhead updates them in place.
- **24 Phase 4 BiS guides** for 27 specs (package 6): the checklist links 23 of them, from the plan's reads and Day 47's search titles. Marksmanship Hunter has no known address, so the checklist names the words its page title must contain.
- **20 boss pages** for Mount Hyjal, Black Temple and Zul'Aman (package 4): found by boss name. The Illidari Council's loot may sit on one member's page; package 4 settles which from what is saved.

**How the ingests use them** (`tools/ingest/saved-pages.mjs`): the guide, tier-list and raid-loot fetchers read a saved page first, then their cache, then the network; with `--saved` they never touch the network and name each missing page with instructions. A saved page's provenance date is when it was saved. Tested: a saved copy of a cached page was read and gave byte-identical output, and a `--saved` raid run with nothing saved stopped at the first boss without fetching.

**Not built yet, and waits for the pages:** package 7 keeping the Phase 2 lists beside the new ones (the tier ingest still writes one set); package 6's Phase 4 guide table (the Phase 4 addresses are flat, `guide/<spec>-<class>-<role>-za-phase-4-…`, unlike Phase 2's `guide/classes/…`) and keeping Phase 2 lists; package 4's raid entries, whose NPC ids and zone ids will come from the saved pages' own addresses and data. Questions 11 (Badge of Justice rows), 12 (timed Zul'Aman loot) and 23 (date) are still open.

### Track A: built on `track-a-phase-foundations`, now in `main` (2026-12-14)

**The owner answered questions 21 and 22 on 2026-12-14: Track A on a branch, started now.** Packages 1 to 3 are done there and the branch is pushed; **it has since been merged into `main`** (the branch holds nothing `main` lacks), and nothing a player sees changes on it (the phase is still 2). The plan's own advice after package 3 is to stop and report, and not to start Track B until questions 10 and 19 are answered.

- **Package 1, one phase module** (`src/domain/phase.ts`): the one place the phase is stored. Lists the five phases by the catalogue's numbering with each update's Blizzard title, raids and Anniversary date; `defaultMaxPhase`, the addon import's warning and the on-screen "Phase 2" wording all read `CURRENT_PHASE`. A test fails if any other file in `src/` stores a phase number. It also lists what reads the ceiling and what does not (gems, enchants, consumables, buffs: questions 27 to 29). Full suite 438/438 with no expected value edited.
- **Screen text follows the phase (2026-12-18, the plan's question 33 taken as "now").** The plan's Day 44 check found package 1's claim only half true: 19 screen files still typed "Phase 2", and `WhereItDrops` chose "This tier" with `raid.phase === 2`. Swept, with nothing on screen changing: text about the ranked and tier lists reads `CURRENT_PHASE` (or the list's own `phase`), text about the Warcraft Logs figures reads `DPS_REFERENCE_PHASE` (the phase those logs were read for, stored with the read like its date), and `WhereItDrops` says "Earlier tiers" for raids two phases back. Two lines stay literal because they state a Phase 2 game fact (Seal of Blood is Horde-only; question 16). The phase test now fails on "Phase 2" typed into `src/features` or `src/components`. **Left for package 8:** `raidsSession` opens on Serpentshrine, and `raidLook` colours by raid; both need a choice when new raids appear.
- **Package 2, room for new content:** ranked lists and tier lists are looked up by phase (`allBisLists`/`bisLists`, `allSpecTierLists`/`specTierLists`, a `phase` argument typed `PhaseId`, so `.map(getTierList)` no longer compiles; that exact call had broken the tier board). Raids sit in `allRaids` and `sampleRaids` shows those up to the phase. `RaidTier` takes `T6`. Badge of Justice prices already worked (21 G'eras items).
- **Decisions taken on the way, each reversible:** Zul'Aman, which drops no tier set, has no `tier` rather than a made-up one; **builds record no phase** (question 9 at its default, written at `BUILD_FORMAT_VERSION`); phases are keyed 1 to 5 by the catalogue's numbering and nothing displays a number for the Zul'Aman and Sunwell updates (question 6).
- **Package 3, the catalogue check** ([`docs/research/track-a-catalogue-check.md`](../research/track-a-catalogue-check.md)): 39 phase 3, 4 and 5 items against Wowhead's TBC tooltips. **Every name, slot, item level and phase tag matches.** Two findings for the owner:
  - **The badge-gear phase dispute is inside Wowhead**, not the catalogue: its tooltips tag 14 level-128 G'eras items phase 3 and its Phase 4 guide says they are sold in the Zul'Aman update. A ceiling of 3 shows them early; 4 hides three the guide sells. A choice, not an error.
  - **Healing is overstated on healing gear, today's included.** Where a tooltip says "healing up to *X* and damage up to *Y*", the catalogue holds *X* + *Y* (wowsims' own data does). 12 of 12 healing items in the sample, two of them Phase 2; 895 catalogue items have the shape, 604 in phases 0 to 2. No DPS number reads healing. **Fixed the same day at the owner's word**: the item ingest takes the damage half back off, only where that lands exactly on the tooltip (all 895 did), and a test pins it. Re-pinning wowsims (question 8 proper) is still open. The hand-sourced Scarab of the Infinite Cycle (28190), which had kept only the healing half, records its 24 spell damage since 2026-12-18.

### Done on 2026-12-14: the warlock's spell talents, Shadow Bolt for Destruction, and Life Tap

- **Per-spell talents have a table now** (`src/domain/simulation/spellTalents.ts`), because the talent ingest reads only wowsims' `talents.go` and these live in the spell files. The warlock batch: Bane, Shadow and Flame, Devastation, Ruin, Improved Immolate, Emberstorm, Shadow Mastery, Contagion, Empowered Corruption, each from the pinned spell file (3301fca: `shadowbolt.go`, `immolate.go`, `incinerate.go`, `corruption.go`, `curses.go`, `unstable_affliction.go`, `siphon_life.go`) and the tooltip in `warlockTalents.json`. **Where they disagree the tooltip wins**, and the entry says so: wowsims gives Immolate Ruin only *without* Ruin (the flag is inverted), gives Immolate Shadow and Flame, gives Emberstorm to Immolate's impact only, and gives Contagion to Siphon Life. The ingest lists the ten as a new `spell` kind, so the caveat stops naming them; Improved Shadow Bolt stays refused as a proc.
- **Destruction casts Shadow Bolt, not Incinerate.** This app's Destruction talents are wowsims' `defaultDestroTalents` point for point, and wowsims' rotation for them is `PrimarySpell: Shadowbolt` with Immolate, the Succubus sacrificed for +15% Shadow. Casting Incinerate under that build left its own sacrifice reaching nothing. Incinerate stays the spec's signature (`inRotation: false`). **This is a judgment call the owner can reverse**: a Fire build (Imp sacrificed, Incinerate) is a real TBC build, and the earlier session had recorded the mismatch without choosing.
- **A hybrid DoT's impact crits now** (Immolate's 332 and its 0.2 of the coefficient), as wowsims' `OutcomeFuncMagicHitAndCrit` does. Before, Immolate never crit.
- **Life Tap** (`src/domain/simulation/lifeTap.ts`). With the talents in, Affliction and Destruction went *above* their 95th-percentile references (1,776 and 1,876), because no warlock estimate had ever paid for mana. Now what a warlock spends above MP5 comes back through Life Tap (582 + 0.8 × spell power, Improved Life Tap's 20% on all of it per its tooltip; wowsims raises only the 582), and each tap is a global the filler loses: 11 to 13% of the time. The opening mana pool and potions are left out.
- **Best cases:** Affliction 1,264 → 1,607 (ref 1,643), Destruction 1,043 → 1,643 (ref 1,845), Demonology 974 → 1,037 (ref 1,687). Nothing else moves; the range stays **1.00× to 1.81×** (Arcane is still the low end). Affliction now reads within 2.2% of its reference.
- **Next in the same vein:** the other casters' per-spell talents (Improved Fireball, Improved Frostbolt, Empowered Fireball/Frostbolt, Lightning Mastery, Concussion, Call of Thunder, Moonfury, Vengeance...) go in the same table. Arcane (1.81×), Elemental (1.67×) and Balance (1.54×) are the specs it would move. Each needs its spell files read at the pin first, and the same check for a missing cost when a spec crosses its reference.

### Done on 2026-12-12: the one-charge cooldowns priced (simulator work that needs no go)

- **Combustion, Elemental Mastery, Nature's Swiftness, Presence of Mind, Inner Focus and Amplify Curse are priced as one better cast per use** (`src/domain/simulation/classCooldowns.ts`, `oneChargeCooldowns`), the rule the handoff set for batch 2. Each lands on the spell wowsims spends it on: the spec's own cast for the first four, Mind Blast for Inner Focus, Curse of Agony for Amplify Curse. Every mechanic was read at the pinned wowsims commit (3301fca, the talent ingest's cache plus `curses.go`, `rotations.go` and `shadow/rotation.go` fetched for it) and the tooltips by the tbc-researcher.
- **What wowsims settled:** Combustion stacks on every landed Fire hit, crit or not, from zero, and ends on the third crit; its window is worked out exactly (`stackingCritWindow`), not simulated. Combustion, Elemental Mastery, Nature's Swiftness and Inner Focus start their cooldown when the charge is spent, so a cycle is the cooldown plus that wait. A miss spends Elemental Mastery, Inner Focus and Amplify Curse (no `Landed()` check, where Combustion's has one). Amplify Curse multiplies Curse of Agony's whole damage, spell power included. None triggers the global; the instant cast Presence of Mind and Nature's Swiftness make still takes one, hasted and floored at 1 second.
- **Best cases:** Affliction 1,254.1 → 1,264.2, Fire 1,103.8 → 1,111.8, Arcane 1,147.4 → 1,153.1, Elemental 854.1 → 856.7, Shadow 857.5 → 858.5; nothing else moves (the Elemental preset takes no Nature's Swiftness). The range is **1.00× to 1.81×** (Arcane was 1.82×).
- **The talent ingest** lists the six as `cooldown` with their own notes, so the caveat stops naming them; 99 refused groups (was 101), effects unchanged. Cold Blood's refusal now says why it waits.
- **Then the racials, by the same rules:** Blood Fury's stats at duration ÷ cooldown (`onUse` in `sampleRacialTraits.ts`), by its three TBC versions read off Wowhead's tooltips: attack power for Warrior, Hunter and Rogue (20572), spell damage for Warlock (33702), melee attack power and spell damage for Shaman (33697), at wowsims' level-70 figures (282 and 143). Berserking at 10%, the full-health figure, for 10 s of every 180 (`racialCooldowns`): attack speed for Rogue and Warrior, casting speed too for the rest. Orc Command's 5% on the hunter pet and the Felguard (its note had said no pet was simulated). The best cases use Alliance races, so no ratio moves.

### What changed since this file was last current (2026-11-19)

- **Sunwell has a date: 2027-01-14** (Day 34). Until then every daily run had reported "no Blizzard date"; the estimates in the earlier log entries are superseded.
- **All 24 of the app's guides now have one Phase 4 gear list read** (Day 39): 20 on Wowhead, and Feral DPS, Marksmanship, Enhancement and Demonology on Warcraft Tavern only. **This is not an ingest** — they are one-off page reads, no source is chosen, and the current DPS and tank tier letters are still unconfirmed. The blocker is unchanged.
- **Reissued holiday items are a real gap in *today's* app, not only in the Phase 4 work** (question 31, Days 38 to 40). The Anniversary reissued Brewfest, Midsummer (Ahune) and now Hallow's End rewards under **new item ids at new item levels** — for example the Horseman's Signet Ring at 281911 and The Horseman's Blade at 281923, both item level 141 — and the app holds only the old records. The Ahune items date from the Phase 2 period, so a player wearing one today is wearing something the catalogue cannot name.
  - **This was found independently once before.** On 2026-09-28 the first real in-game export, from the owner's own shaman, carried trinket **281739 — Empty Mug of Direbrew** — and the import reported it as not in the catalogue. The planning run reached the same item from the other direction. Two routes to one gap is the strongest evidence in the plan for answering question 31.

### The suite (2027-01-01)

**473 tests** (Edge, 4 workers, 4.5 to 8 minutes depending on what else is running; longer with the game open). The last full run, 2027-01-01, passed all 473 (6.6 minutes at 3 workers, with the game open). A 44px button at a fractional position can measure 43.99976, so the nine 44px checks now ask for 43.99. Two things a fresh checkout can hit: if `three` fails to resolve after a pull, run `npm install`; and `tests/scene.spec.ts` can lose its 15-second wait on a software renderer (SwiftShader) while other tests share the machine, which is not a code fault.

### Housekeeping

- **Three stashes are sitting on this checkout** (`git stash list`): two are doc edits from 2026-10-16 that were never committed (step 3's port-plan section, the README table, `docs/features.md`, the brain note) and are now almost certainly stale, since the port finished and those docs were written by later sessions; one older is "weapon dps engine wiring" and is not from that session. Read them before dropping them.
- `SOURCES-AND-LICENSES.md` is still deliberately uncommitted (the owner's call, 2026-09-24). Do not commit it. Also left out on purpose: `.obsidian/` workspace files, `DarkSoulsFightAI` and `adaptive_boss_demo.py`.
- The in-game export addon (`addon/`) is built, published-ready and documented in [`addon/README.md`](../../addon/README.md). Still outstanding for CurseForge: a 400x400 avatar and a description. Everything else on their checklist is satisfied.

## Where this was on 2026-10-24 (the port, as it finished)

### For the next chat, in one paragraph

**The port is complete: every step of [`docs/design/PORT-PLAN.md`](../design/PORT-PLAN.md) is live.** Steps 0 to 5 (the look, Spec Tier Lists, Raids, Professions, Simulation `62d9522`, Raid Composition `c8229e7`), step 6's six planner sub-tabs (Build `c76d7a4`, Ranked Gear `efc6cac`, Compare `ff62d37`, Buffs `aa06c9a`, Gear `632d73c`, Talents `4da2509`) and step 7, the optional scene (`c3e2a7b`, pushed 2026-10-25: `three` plus the app's anime.js, on by default with a "3D scene" switch, the main bundle up 1,241 bytes gzipped against the owner's budget, 1.5 KB and raised to 2 KB on 2026-10-26 because the measurement moves about 500 bytes with unrelated content). Also live: the guide's gem and enchant advice on each slot's final rank 1 (`0500559`) and the talent caveat naming every refused talent (`c2f7ace`). Also live (pushed 2026-10-26, origin/main at `8bccd3c`): every talent modelled, refused or explained (`17f2c57`) and the tank note saying what Effective Health reads (`dc62b27`), with the scene's bundle budget raised to 2 KB (the owner's call: the measurement moves about 500 bytes with unrelated content). **Done and pushed on 2026-10-29: the owner's quick wins (`c297464`, `56411a3`, `f919045`). Pushed on 2026-11-01: Rogue Dual Wield Specialization with Subtlety measured at a Subtlety build (`64432b1`), and the caster-side raid debuffs by spell school (`53b321c`). Pushed 2026-11-02: the references as Warcraft Logs' 95th percentiles (`e8f7d84`) and the physical debuffs with Marksmanship exempt (`4ceb779`). See "Next, in order".** The maps rework's Steps A and C are live; Step B (the node data) waits for Wowhead to answer the ingest again (the owner chose to wait and retry). The owner kept Buffs opening By hand with nothing on (2026-10-19), and Compare's gem rule as it is (2026-10-19): it scores and equips with the simulator's best gem of each colour, where Ranked Gear uses Wowhead's. **Ask before each push.** **Answer in caveman mode:** the owner asked (2026-10-15) for short, direct answers, so invoke the `caveman:caveman` skill at the start of the chat and keep it on until they ask for normal answers. Measured on the 2026-10-15 chat, the replies were 0.3% of the context and tool output 93%, so caveman saves under half a percent; the real savers are a fresh chat before the context passes about 250,000–400,000 tokens, reading only the parts of files and logs that are needed, and agents for heavy reading.

### In short

- **The live app looks new since 2026-10-12** (step 0): dark glass panels, Marcellus and Figtree, a colour and a still backdrop per tab, the "TBC Classic · Phase 2" chip on every screen, and a wordmark that goes back to the front door. The owner chose: the tab's colour replaces the faction theme, every tab takes the new look at once (the old token names point at the new values until each tab is ported), and the fonts are vendored with their licences. Details: the port plan's "Step 0, as built".
- **Spec Tier Lists is the decided design** (step 1): the tier board with a card for any spec, and "Against the logs" behind a switch. Details: the port plan's "Step 1, as built".
- **Raids is the decided design** (step 2): the boss journal (one boss at a time, "Loot for" any spec with its ranks, the fight, the raid's attunement on its About page), "For my raid" (who in the saved raid, or a labelled example raid, wants each drop), a search across all five raids, and the game-style item tooltip the planner tabs will reuse. The "Which raid?" picker, the rail of raids and the boss cards are gone, and the shell has no rail at all now. Each raid has its own colour. Details: the port plan's "Step 2, as built".
- **The maps** (see the maps plan): all 42 zones now use Wowhead's TBC-era art (`wow.zamimg.com/images/wow/tbc/maps/enus/zoom/<areaId>.jpg`), and a test reads the map under the spawns to prove they land on land. The owner's decisions: maps fixed first, routes cover a skill window, ground routes are straight lines with a note, the tbc-researcher confirms nodes before ingest; and for Step B, Ragveil gets no map with the reason given, Dark Iron is in and marked optional, Nethercite is out.
- **Professions is the decided design** (step 3): the profession window (recipes coloured at your skill from their own thresholds, trainer stops in the list, a recipe's reagents and vendor prices, a range's loop on its TBC map) with "Which two" behind a switch (every profession by what it makes for your spec, who feeds whom, and your two, which are the character's professions, so the planner and this tab share one pair). Details: the port plan's "Step 3, as built".
- **Simulation is the decided design** (step 4, 2026-10-17): "What to do next" (your stat priority, your best upgrades with Equip, then the estimate against archon.gg with what it misses, the damage sources, how it was computed and every DPS spec's best case against the logs). No Run button: the estimate, the weights and the finder are worked out while the tab is on screen and are always current. The best-case harness moved from the tests to `src/features/simulator/bestCase.ts`. Two calls made in the build, both confirmed by the owner on 2026-11-19: no Run button, and the missing-weapon note first. Details: the port plan's "Step 4, as built".
- **Raid Composition is the decided design** (step 5, 2026-10-17): the planning table (the palette fills group 1 first or the group you aim at, a coverage ring per group, a pencil for names, Move and drag, Undo after Remove, a resize that drops players, Clear or loading the example, and the example roster labelled as such), then role balance, what one more seat would add, what is missing and who fixes it, and the coverage lists with reach tags (`domain/raidcomp/raidAdvice.ts`). Everything the live panel had stayed, with its test ids. Details: the port plan's "Step 5, as built".
- **The crystal-and-water scene is in** (step 7, `c3e2a7b`, 2026-10-25, pushed): the prototypes' scene and their motion as one optional layer (`src/features/scene/`), on by default with a "3D scene" switch in the top bar, remembered. `three` 0.186 and the scene are their own 143 KB gzipped chunk, fetched when the browser is idle and only where the scene runs; the DOM motion is a 1.5 KB chunk; the main bundle grew 1,241 bytes gzipped, under the owner's 1.5 KB (raised to 2 KB on 2026-10-26, because the measurement moves about 500 bytes with unrelated content: merging the talent data moved the same layer, unchanged, from 1,241 to 1,723 bytes), and a test holds it there. Reduced motion loads nothing and nothing moves; WebGL off or in software, under 4 GB, two cores or fewer, Data Saver or under 25 frames a second keep the still backdrop, and the switch says why. Each tab has the prototype's colour and detail and each raid its own light; the front door keeps its art and no 3D, so the scene rests there. The motion each step left out is in, Talents' pulse and 41-point swell among it; tabs call `cue()` from `src/lib/motion.ts`. Details: the port plan's "Step 7, the scene, as built".
- **The planner's Talents tab is the decided design** (step 6, 2026-10-22, pushed): the game's talent window for every class (three trees side by side on dark grounds with the spec's icon behind each, one at a time on a phone with tree tabs; real icons with their rank, gold, green or grey; arrows from each prerequisite, across a row and round an elbow too), click to learn and right-click to unlearn with the game's reason when it refuses, a tooltip on hover or focus saying what the simulator reads, the chosen talent's under the frame with − and +, one tab stop per tree with the arrow keys, and the hit cap line as Precision moves it. **It opens untalented, as the owner decided (2026-10-19)**: "Load the <spec> preset" puts in wowsims' preset as stored for the 17 specs that have one (the other ten say there is none), and "What's off" lists each rule a build breaks with a one-press fix ("Add Enrage to 5/5") or "Show where". Logic in `domain/talents/talentWindow.ts` and `features/talents/talentWords.ts`. Details: the port plan's "Step 6, Character Planner · Talents, as built".
- **The planner's Gear tab is the decided design** (step 6, 2026-10-19, pushed): the game's character sheet (armour left, jewellery right, weapons along the bottom, each slot with its item level, gem dots, enchant and a game tooltip), the middle column with what the gear alone adds, **the hit cap in plain words for every spec** (`domain/simulation/hitCap.ts`, from the simulator's own tables: 142 for a Fury Warrior, 95 with Precision 3/3) and four counts that open "What's left": every slot with what it still needs and a one-press fix, "Only what's left", and the targets by raid and boss. As the owner decided: the app's slot pane, restyled, opens beside the sheet (not the prototype's flyout); no part-geared example; and the simulator's attack table now misses 9% against a level 73 boss, not 8% (TBC's 1% hit suppression), so the sheet and the estimate agree; melee and ranged best cases dropped 0.1–1.0%. Logic in `domain/bis/gearChecklist.ts` and `domain/gear/gearStats.ts` (which `calculateStats` now uses). Details: the port plan's "Step 6, Character Planner · Gear, as built".
- **The planner's Buffs tab is the decided design** (step 6, 2026-10-19, pushed): your buffs filled in from your raid (the Raid Composition roster, an example 25 or 10, or just you) and your seat in it, with design A's icon tiles; Missing says what each gap needs; the raid's Paladins each give the Blessing you assign; any buff by hand; consumables one per slot. Logic in `domain/buffs/raidBuffs.ts`. It opens By hand with nothing on, since the app starts clean (a decision in the port, which the owner kept; the prototype filled the example raid). Details: the port plan's "Step 6, Character Planner · Buffs, as built".
- **The planner's Compare tab is the decided design** (step 6, 2026-10-19, pushed): your item's tooltip beside another's for the same slot, as the game's Shift-compare, with the trade in one sentence and the simulator's score; the other item from the spec's Wowhead list or any item the slot takes; Equip. Ranked Gear's slot picker and tooltip builder are shared now (`features/gear/SlotStrip.tsx`, `fittedItemTip.ts`). Details: the port plan's "Step 6, Character Planner · Compare, as built".
- **The planner's Ranked Gear tab is the decided design** (step 6, 2026-10-18, pushed): Wowhead's order for your own spec slot by slot as game tooltips (a slot picker of your gear, each item fitted with the guide's enchant and gems, Equip), and "Where it drops" behind a switch counting the upgrades left (every item once by raid and boss in kill order, then world bosses, crafting and the rest, with "Only upgrades"). Logic in `domain/bis/rankedGear.ts`, for all 27 specs. Found in the port: tier pieces the loot tables don't place now take the boss whose token buys them, and `FloatingTip` draws into the body (inside a glass panel it was placed off screen). Details: the port plan's "Step 6, Character Planner · Ranked Gear, as built".
- **The planner's Build tab is the decided design** (step 6, 2026-10-18): the share card, the link always current, named saves with their facts, and a read-first report on the paste box with the spec question and "Load into the planner". An addon load now keeps the Buffs tab's buffs (it emptied them, against what the report said). Details: the port plan's "Step 6, Character Planner · Build, as built".
- **The routes are new** (Step C, 2026-10-14, `src/domain/professions/routeLoop.ts`): Wowhead's records merged into spawn points (the same spawn recorded twice is one), clusters a rider takes in from one spot, a loop through the clusters worth their detour (2-opt and Or-opt, far pockets dropped, no crossings), measured in the zone's 3:2 shape. Every map says how many spawn points its loop passes, how long a lap is against the zone's width, and whether the line is flown (Outland at 70) or ridden on the ground. A zone's loop is computed when its tab is first drawn. Details: the maps plan's Step C, as built.
- **The node data is unchanged** (45 nodes) until Step B gets a data source. The research is in the maps plan: Felwood's and Blasted Lands' own object ids, the missing herbs (Bloodthistle, Ghost Mushroom, Gromsblood, Plaguebloom), the ooze-covered veins and Dark Iron, and a second-source check that agrees with Wowhead.
- **The app targets TBC Anniversary Phase 2 on purpose,** even though Phase 3 is live.
- `DarkSoulsFightAI/` and `adaptive_boss_demo.py` are unrelated untracked files: leave them alone.

### Next, in order

1. **The owner's quick wins (2026-10-29) are pushed** (origin/main at `6beceea`): `c297464` (the roadmap's stale statuses), `56411a3` (the test warm-up), `f919045` (the talent wins), then a "Refresh the daily log" commit. Checked together: a full run from a cold server passed 431 of 431 with no timeouts (10.7 minutes); `tsc -b`, lint and build clean; `docs/features.md`, `featureFlags.ts` and `docs/known-limitations.md` quote no refusal counts or names that moved (they assert counts from the data); `npm run brain` updated the counts (94 effects, 104 refused groups).
   - **The test warm-up** (`56411a3`): `tests/global-setup.ts` visits the dev server once before the workers start, since Vite's first transform on OneDrive outlasts a test's 30 s; `playwright.config.ts` points at it; the gear sheet's icon poll waits 15 s, not 5.
   - **The talent wins** (`f919045`): the ingest now extracts Paladin Two-Handed Weapon Specialization (`twoHandedDamageMultiplier`) and the stat factors of Hunter Combat Experience, Druid Living Spirit and Heart of the Wild's Intellect half, Paladin Divine Intellect, Sacred Duty and Combat Expertise's Stamina half, Priest Enlightenment and Spirit of Redemption, and Warlock Demonic Embrace (Spirit down). 80 effects → 94; 106 refused groups → 104. **Rogue Dual Wield Specialization was tried and put back** (Subtlety read 1,295 against its 1,292 reference); its refusal says so.
   - Leave alone: `.obsidian/*` (changed by Obsidian, not by a session), `DarkSoulsFightAI/`, `adaptive_boss_demo.py`.
2. **Rogue Dual Wield Specialization is modelled and Subtlety is measured at a Subtlety build (2026-10-31, `64432b1`, pushed 2026-11-01).** Nothing was counted twice: the talent adds exactly half the off hand and moves nothing else. wowsims' Subtlety preset (`HemoTalents`) is a 0/40/21 Combat-majority build, which a log files as Combat, so it was compared with players of another tree. As the owner chose (2026-10-31), the best case now uses Warcraft Tavern's 20/0/41 (`src/domain/talents/calibrationBuilds.ts`, decoded from the guide's calculator link by the tbc-researcher and again here), and the Talents tab keeps wowsims' preset. Best cases: Combat 1,283.9, Assassination 1,298.2, Subtlety 1,267.3 (1.02×, the new low end; tests, `featureFlags.ts` and `docs/features.md` say 1.02× to 2.13×). archon.gg, Warcraft Logs and Icy Veins refuse scripted reads, and the in-app browser was refused for archon, so the spec rule (most points wins) rests on search snippets and the build's ranks on the decode; opening the Tavern link once in a browser would confirm them. **Watch:** Subtlety has the most left unmodelled (Lethality on Hemorrhage, finishers, Hemorrhage's debuff) and its reference is a niche spec's average, so it is the likeliest to cross 1,292 next; check the build before hunting a double count.
3. **The caster-side raid debuffs are in (2026-11-01, `53b321c`, pushed).** Target debuffs now reach the spells of their school and multiply, as wowsims applies them (`TargetDebuff.schoolDamageTakenMultipliers`, `schoolCritTakenBonus`): Curse of the Elements on Arcane, Fire, Frost and Shadow only (Elemental no longer takes it), Misery on every magic school (a Rogue's poisons and Retribution's Holy too), Shadow Weaving, Improved Scorch, and Winter's Chill applied at last. Listed and credited, not applied: Vampiric Touch (a party buff), Judgement of Wisdom, Improved Shadow Bolt, Stormstrike's debuff, and, **held out by the owner's choice (2026-11-01)**, Blood Frenzy, Hunter's Mark, Improved Hunter's Mark, Expose Armor and Mangle. Trust range 1.02× (Subtlety) to 1.90× (Arcane). Sourced by the tbc-researcher; Wowhead's tooltips (the scope ingest fetched them) confirmed every value. Follow-ups:
   - **Ten crafting-path icons the Professions tab named were never vendored** (Greater Nether Essence, Raw Whitescale Salmon, Coyote Meat, a ring, food and five potions). `fetch-icons.mjs` found them while fetching Judgement of Wisdom's; the owner approved them and they are in (`98276cc`, 1,983 icons).
   - **What a best case is measured against: settled 2026-11-02 (`e8f7d84`, `4ceb779`, pushed).** The references were always each spec's 95th percentile, never an average: archon's page says so, and Warcraft Logs' Phase 2 statistics (SSC / TK, all bosses, 95th) match the August archon figures within about 1%. `dpsReference.ts` now holds Warcraft Logs' Phase 2 95th percentiles with parse counts (archon now lists only Phase 3; its August tier letters are kept), and every "average" in the Simulation and Spec Tier Lists tabs says 95th percentile. The physical debuffs are applied (Blood Frenzy, Hunter's Mark and its Improved half, Expose Armor overwriting Sunder, Mangle on ticks and Shred). Marksmanship is measured at Warcraft Tavern's 14/44/3 (`calibrationBuilds.ts`; it had only the one-tree fill) and, **as the owner chose, exempt**: it reads 1,578 against 1,386 from 5,495 parses of an F-tier spec, so its reference carries `thin` and the range leaves it out. Trust range 1.00× (Subtlety) to 1.91× (Arcane). **Watch Subtlety (1,388 vs 1,391) and Assassination (1,423 vs 1,434)**: thinner references than Marksmanship's, passing by under 1%; the next change to either crosses, and a second `thin` has to be argued, not added.
   - Heroic Presence (Draenei, +1% hit to the party) is not in: a buff's provider is a class, and this one is a race.
4. **What else is left, by size:** ~~global search (Ctrl K)~~ (built 2026-12-21); the simulator's largest gaps, which are **not** multi-ability rotations as this line used to say (`docs/design/ROTATION-SCOPE.md` measured the single-nuke casters as near-exact on that count): Arcane Blast's stacking cast time, which is mana-limited and needs a caster mana pool (Arcane, 1.91×); activated cooldowns, **whose timed half is priced since 2026-11-02 (`d52b6e4`, pushed)**: Arcane Power, Icy Veins, Rapid Fire, Bestial Wrath, The Beast Within, Death Wish, Recklessness, Avenging Wrath, Adrenaline Rush and Blade Flurry at duration ÷ cooldown (`src/domain/simulation/classCooldowns.ts`, the owner's choice of rule; trust range now 1.00× to 1.82×). Still to do, as batch 2: the one-charge cooldowns (Combustion, Cold Blood, Elemental Mastery, Presence of Mind, Inner Focus, Amplify Curse, Shadowstep), each worth one better cast per use; Cold Blood touches Assassination at 1.01×. Pets with unread damage (Water Elemental, Fire Elemental Totem, Treants, Shadowfiend) and the racials (Blood Fury, Berserking) are left; and Destruction casting Incinerate where wowsims and the Phase 2 meta cast Shadow Bolt (1.77×); the Discord bot (roadmap phase 7, not started); the addon's release and reading WoWSims JSON (roadmap phase 6's last stages).
2. **The scene is live** (`c3e2a7b`). If it does not earn its weight, the switch's default is one line in `sceneControl.ts`, and dropping it is that folder, `lib/motion.ts`, the cues and the dependency.
3. **Alongside: retry the node ingest now and then** (the owner chose to wait, 2026-10-13). Retried 2026-11-02: object pages still answer a scripted request with an empty 202, though spell pages answer (the buff scope and icon ingests ran on 2026-11-01). When it succeeds, in the order the maps plan's "When the data arrives" gives: the guides' new zones, the ingest, the new zones' maps, the tab cap, the tests and docs. The routes need nothing: they take whatever nodes the data holds.
4. Optional: `gen-prof-data.mjs` could read each recipe's colours from `craftingPaths.json` now, instead of the 2 MB ingest file.

### How each port step is done (what steps 0 to 3 did)

- Read the prototype page and its scripts, and its hands-on check; reuse the shared parts in `src/components/ui/` (`PhaseChip`, `Provenance`, `ViewSwitch`, `SpecIcon`, and since step 2 `ItemTooltip` with `itemTipModel.ts`, `FloatingTip` and `useHoverTip` for any tooltip).
- Pure logic in `src/domain/` (step 1: `tierlists/specStanding.ts`; step 2: `raids/raidLoot.ts`; step 3: `professions/professionWindow.ts`), components in `src/features/<tab>/`, styles as one block in `src/styles/global.css` using the new token names, a tab's sources passed to `AppShell` as `provenance` from `App.tsx`.
- Turn the prototype's check into `tests/<tab>.spec.ts` with its real numbers; update the older tests whose markup changed.
- Screenshots at 1280px and 400px (the in-app browser's screenshots were unreliable this session; a small Playwright script on Edge worked), then the full suite, `tsc -b`, lint and build.
- Update the port plan ("Step N, as built"), `docs/features.md`, the README's redesign table, the brain's "Port to the Live App" note in `tools/brain/generate-brain.mjs`, then `npm run brain`; commit, `npm run changelog`, a "Refresh the daily log" commit, and push when the owner says so.
- After a change to how the app looks, `node tools/publish/readme-screenshots.mjs` (with the dev server up) retakes the README's screenshots and the link preview.

### Done from 2026-10-12, newest first

| What | Commit | Notes |
| --- | --- | --- |
| **Housekeeping: every DPS spec has a talent preset; two Simulation calls confirmed** | `8346fa4`, 2026-11-19, not yet pushed | The build ingest reads wowsims' UI presets (`ui/<class>/presets.ts`, same pinned commit, Wowhead's calculator code) where its Go files have none: Marksmanship 17/44/0, Affliction 40/0/21, Demonology 1/41/19, all legal. The Talents tab loads a preset for all 20 DPS specs; Affliction's and Demonology's best cases leave the one-tree fill and read the same (every talent where the real builds differ is one the model refuses); Marksmanship's best case keeps Warcraft Tavern's, the owner's call. The owner kept no Run button and the missing-weapon note first. The README was rewritten to where the project is (`43c1a1f`). |
| **The timed class cooldowns, priced at duration ÷ cooldown** | `d52b6e4`, 2026-11-02, pushed | Ten cooldowns sourced from Wowhead tooltips and wowsims; talent-gated or class-gated; a `cooldown` kind in the talent ingest so the caveat stops naming them; Cold Blood and Presence of Mind stay refused (one-charge). Arcane 1,097 to 1,147, Beast Mastery 1,887 to 1,978, Arms 1,452 to 1,511. Range 1.00× to 1.82×. The Blood Fury note corrected. 434 of 434; tsc, lint and build clean. |
| **The references are 95th percentiles; the physical debuffs applied; Marksmanship exempt** | `e8f7d84`, `4ceb779`, 2026-11-02, pushed | The August archon figures were each spec's 95th percentile, labelled "average"; Warcraft Logs' Phase 2 statistics confirm it and replace them (thin specs moved most: Subtlety 1,292 to 1,391). Blood Frenzy, Hunter's Mark, Improved Hunter's Mark, Expose Armor and Mangle applied. Marksmanship at a guide build (14/44/3) still reads above its thin reference and is exempt by the owner's choice. Range 1.00× to 1.91×; Fury's best case 1,481.5. 432 of 432 across the two runs (the pet-share brackets recentred). tsc, lint and build clean. |
| **The caster-side raid debuffs, by spell school; the mana and physical ones listed** | `53b321c`, 2026-11-01, pushed | A Shadow Priest's seat credited nothing a raid brings one for. Misery, Shadow Weaving, Improved Scorch and Winter's Chill are applied to their schools and multiply with Curse of the Elements, which now misses Nature; Vampiric Touch, Judgement of Wisdom, Improved Shadow Bolt and Stormstrike's debuff are listed; Blood Frenzy, Hunter's Mark, Improved Hunter's Mark, Expose Armor and Mangle are listed and held out by the owner's choice. Casters' best cases rise (Destruction 864 to 1,043), Elemental falls (895 to 854). Eight "no spell school" claims corrected. 431 of 432 in a full run; the one failure, the docs' icon count moved by ten extra icons left out of the commit, passed with them set aside. tsc, lint and build clean. |
| **Rogue Dual Wield Specialization, and Subtlety measured at a Subtlety build** | `64432b1`, 2026-10-31, pushed | Subtlety reading 1,295 against 1,292 with the talent was its build, not a double count: wowsims' Hemo preset is Combat-majority. The best case uses Warcraft Tavern's 20/0/41 for Subtlety (`calibrationBuilds.ts`); the Talents tab keeps wowsims'. Every dual-wielding rogue's estimate rises by half its off hand (about 135 DPS at best case). Trust range 1.02× (Subtlety) to 2.13×. 430 of 431 in a full run; the one failure, a front-door page-load timeout in an unrelated layout test, passed twice on its own. tsc, lint and build clean. |
| **The owner's quick wins: the roadmap's statuses, the test warm-up, the expressible talents** | `c297464`, `56411a3`, `f919045`, 2026-10-29, pushed | The roadmap's Phase 6 (the import) and Phase 8 (the UI refresh) now say what shipped. A global setup warms the dev server once before the workers start, so a cold run no longer loses its first tests to Vite's first transform on OneDrive. Every talent whose refusal said "expressible, not yet ingested" is extracted (Paladin Two-Handed Weapon Specialization and ten stat factors across five classes), except Rogue Dual Wield Specialization, which put Subtlety above its reference and stays refused until what is counted twice is found. 431 of 431 in a full run from a cold server; tsc, lint and build clean. |
| **The tank note says what Effective Health reads and names the refused tank talents you took** | `dc62b27`, merged into main 2026-10-26 with the row below, pushed 2026-10-26 | The tank note said "Toughness and Vitality are not counted", false since `App` hands talents to `calculateStats` (Toughness multiplies item armour, Vitality Stamina, and Effective Health reads both), and it returned before naming any refusal, so Last Stand, Improved Shield Block, Holy Shield, Ardent Defender and the rest were never named. It now reads "Effective Health reads Deflection, Anticipation, Shield Specialization, Vitality and Toughness, and no other talent" (Paladin: Deflection, Anticipation and Toughness), then names this build's refused talents via `unmodelledTalentsInBuild`. The read list is derived from `talentEffects.json` (`talentsWithEffect` in `talentModifiers.ts`, filtered by the kinds and stats the tank path reads), so a newly extracted tank talent is named without editing the sentence. Paladin's Shield Specialization (block value) stays out of the read list and is named as refused. Stale comments in `calculateSimulation.ts` and `ingest-talent-effects.mjs` corrected. Test: the Mage caveat test's tank block now uses Protection builds, pins both read lists, "no other talent", the refusals, Cruelty unnamed, and that Toughness and Vitality each raise Effective Health. The brain's note that called Toughness and Vitality refused was corrected in the merge. 426 of 426 in a full Edge run (own port, 5191); tsc, lint and build clean. |
| **Port step 7: the scene** | `c3e2a7b`, 2026-10-25, pushed | The prototypes' crystal-and-water scene and motion as one optional layer, on by default with a switch; `three` 0.186 in its own 143 KB gzipped chunk, the main bundle +1,241 bytes gzipped; the still backdrop with reduced motion, without WebGL or on a weak device; each tab's colour and detail, each raid's light, the front door left without 3D; the motion each step left out. `tests/scene.spec.ts` (5 tests); the suite starts each test with the scene off (`playwright.config.ts`), since the test browser has a real GPU. 429 of 429 in a full run; tsc, lint and build clean. Earlier full runs each lost one or two tests to a first page load that waited out Vite's 30-45 second dependency scan on OneDrive, as the talent fix's run did; each passed on a warm server. |
| **Every talent is modelled, refused, or says why nothing reads it** | `17f2c57`, merged into main 2026-10-26, pushed 2026-10-26 | Merging it moved the scene layer's measured main-bundle cost from 1,241 to 1,723 bytes with no scene code changed, so the owner raised that budget to 2 KB (`tests/scene.spec.ts`). The merge's full run: 427 of 431, the budget test (fixed so) and three cold-start timeouts (Vite's first transform on OneDrive) that pass on a warm server; tsc, lint and build clean. The last silent gap after the caveat fix below: 435 talents were neither extracted nor refused, so the caveat never named them and the tooltip called them "a cost, a cooldown or utility" (a Frost Mage's Elemental Precision, Ice Shards and Piercing Ice; no Frost Mage talent is modelled). `ingest-talent-effects.mjs` refuses 257 more in 63 groups, each with a reason and plain words in `talentWords.ts`; lists the rest in `talentEffects.json` `notRead` (14 abilities an estimate includes, Seal of Command and Summon Felguard among them; 12 Buffs-tab entries; 153 utility, mana for caster DPS included since that estimate tracks no mana); and refuses to write when a talent is in none. The tooltip reads `notRead`; the caveat's last sentence now points at the tooltips. Effects unchanged. Three refusals that still said no spell school is recorded reworded. Not done: none extracted, though Rogue Dual Wield Specialization, Paladin Two-Handed Weapon Specialization and several stat factors fit existing fields (the reasons say which); the tank note was fixed in the row above. 426 of 426 in a full run on Edge (own port, this change alone); tsc, lint and build clean. |
| **The Simulation tab's talent caveat names every refused talent you took** | `c2f7ace`, 2026-10-24, pushed | Found in the Talents port. The ingest filed refusals under labels the caveat split back into names, and "Mace/Sword/Poleaxe Specialization", "Winters Chill" and "Empowered Fireball / Frostbolt" missed Sword Specialization, Winter's Chill and Empowered Frostbolt. `ingest-talent-effects.mjs` now lists each refusal's real talent names, resolves them to ids against the class's tree and refuses to write on a name it can't find, a talent refused whole that also has an effect, or one refused twice; `talentEffects.json`'s `skipped` gains `talents` (ids), its effects unchanged. `unmodelledTalentsInBuild` and the Talents tab's tooltip (`talentWords.ts`) match by id. Two refusals are partial and say so: "Focused Fire (Kill Command half)" and "Stormstrike (Nature debuff)", whose strike is in Enhancement's rotation (it was "Stormstrike cooldowns"). Still open: talents neither modelled nor refused (a Frost Mage's Elemental Precision, Ice Shards, Piercing Ice) get no caveat, and the tooltip calls them cost, cooldown or utility. 424 of 424: a full run on HEAD plus this fix alone, in a scratch worktree on its own port, passed 422, and the two page-load timeouts passed twice each on their own (a run in the shared folder hit the step 7 session's edits in progress: Vite's error overlay); tsc, lint and build clean. |
| **The guide's gem and enchant advice on each slot's final rank 1** | `0500559`, merged 2026-10-22 | Every Hunter's off hand now takes the guide's enchant, so the recommended set leaves nothing in "What's left"; the trust range's low end is 1.04× (Marksmanship); `featureFlags.ts`'s pet figures corrected to 17.5%, 2.1% and 3.4%. 423 of 423 in a full run on top of Talents; tsc, lint and build clean. |
| **Port step 6: Talents** | `4da2509`, pushed | The game's talent window for every class; opens untalented with "Load the <spec> preset" for wowsims' 17; "What's off" with one-press fixes and Show where; the tooltip says what the simulator reads; the hit cap line follows Precision. 422 of 422 in a full run. |
| **Port step 6: Gear** | `632d73c`, pushed | The character sheet with the hit cap in plain words for every spec; "What's left" with one-press fixes and the targets by raid and boss; the app's slot pane, restyled, beside the sheet; the attack table's 9% miss at +3. 407 of 407 in a full run. |
| **Port step 6: Buffs** | `aa06c9a`, pushed | From your raid and your seat, with icons; Missing with what each needs; the Paladins' Blessings by role; by hand; one consumable per slot; opens By hand with nothing on. 397 of 397 in a full run. |
| **Port step 6: Compare** | `ff62d37`, pushed | Side-by-side tooltips with the trade in one sentence and the simulator's score; any item for the slot; Equip; the slot picker and tooltip builder shared with Ranked Gear. 385 of 385 in a full run. |
| **Port step 6: Ranked Gear** | `efc6cac`, pushed | Slot by slot as tooltips and "Where it drops" for all 27 specs; tier pieces under their token's boss; `FloatingTip` drawn into the body. 375 of 375 in a full run. |
| **Port step 6: Build** | `c76d7a4`, pushed | The share card, the always-current link, saves with facts, the read-first report; an addon load keeps the buffs. 362 of 362 in a full run, after the image test learned to wait for its icons. |
| **Port step 5: Raid Composition** | `c8229e7`, pushed | The planning table as decided around the live panel's mechanics; Undo; the example roster; one more seat; missing and who fixes it; reach tags. 355 of 355: the full run passed 354; the one failure was the known timing-sensitive image test (the Raids journal's lazy icons), which passed twice on its own. |
| **Port step 4: Simulation** | `62d9522`, pushed | "What to do next" with the damage sources and the trust panel; no Run button; the best-case harness in `src`; the three old panels and about 390 lines of their styles removed. 348 of 348 (the full run passed 346; the two older tests that still named the old panels were fixed and pass). |
| **Port step 3: Professions** | `e319d2c` and the 2026-10-17 finish | The profession window and "Which two"; step colours on the crafting paths; your two are the character's; the old grid, page, picker, progressions, plan tables, payoff panel and their styles removed. 340 of 340 tests. |
| **Maps Step C: the route algorithm** | `a1ffce6` | Spawn points instead of records, clusters, a prize-collecting loop with 2-opt and Or-opt and no crossings, the 3:2 measure, how many spawn points each loop passes and how long a lap is, the flown-or-ridden note, loops computed per tab. 334 of 334 tests. |
| **Maps Step B, part one** | `151f12a` | The node ingest rewritten for the research (extra ids, seven new nodes, zones kept by share or by a range naming them, no partial writes, no cached empty replies), tested offline; the guide text corrected. The data refresh itself is blocked: Wowhead refuses scripted requests. |
| **Maps Step A: the TBC zone maps** | `4d83fd3` | All 42 zones on Wowhead's TBC-era art, Alterac Mountains included; a test that spawns land on land. Pushed and live. |
| **Port step 2: Raids** | `65d84b0` | The boss journal, "For my raid", the search, the item tooltip and each raid's colour; the picker, the rail and the boss cards removed. The BiS rankings record their fetch date. 330 of 330 tests. |
| **Port step 1: Spec Tier Lists** | `edfe2fb` | The tier board, the spec card, the tooltip and "Against the logs", on the app's own data. Also: the phone wordmark's missing space (from step 0), and the tier lists' fetch date. 318 of 318 tests. |
| **Port step 0: the look** | `fca3cfe` | Tokens, a colour and backdrop per tab, glass, the three faces, the top bar, the shared parts, the page's title and preview, creation on a phone. 308 of 308 tests. |
| **The maps plan** | `9ee4d7f` | `docs/design/MAPS-PLAN.md`: the retail-art finding, the node gaps, and a new route algorithm, with four decisions for the owner. |
| **The port plan** | `0a9f90f` | `docs/design/PORT-PLAN.md`, approved by the owner. |
| **Two data cleanups** | `b806f06` | The gloves' stale note and the crafting paths' trainer recipes. |
| **Professions** | `206c0a7` | The last step of the design walkthrough. |

Each work commit is followed by a "Refresh the daily log" commit.

### Open items, not started

- **Step B's data refresh** (above): waiting for Wowhead to answer the ingest again.
- **Fixed (2026-10-20) and merged into main (2026-10-22, `0500559`): the guide's gem and enchant advice now sits on each slot's final rank 1** (`bisLists.ts`, `withAdvice`, run after the ranks are made dense; it used to follow the guide's own #1). Only the Hunters moved: Claw of the Phoenix in the off hand takes the guide's Agility, so the recommended set leaves nothing in "What's left" for any spec, and their best cases rise 0.6–0.7% (Beast Mastery 1,599.3 → 1,609.3, Marksmanship 1,275.7 → 1,284.1, Survival 1,261.3 → 1,269.5). Marksmanship is the lowest ratio, so the trust panel now reads **1.04×** to 2.13× low; `featureFlags.ts`, `docs/features.md` and the tests say so. The pet's share of a Beast Mastery hunter fell 17.55% → 17.49%, under the pet test's 17.5% floor, which showed `featureFlags.ts`'s "18.4%" (and 2.2%, 3.5%) already stale: now 17.5%, 2.1% and 3.4%, bracket recentred.
- **The app's buff data** leaves out caster-side debuffs and mana (Shadow Priest's, for one), so Raid Composition and the tier cards show only what it counts. Fixing it needs the tbc-researcher.
- **A timing-sensitive test, now waiting properly:** "no image in the app is painted larger than the file it comes from" failed in full runs on 2026-10-17 and 18 (the Raids journal measured 7 or 8 of its 10 lazy icons) and passed on its own. Since the Build step it waits for each screen's floor before measuring. If it fails again in a full run, look at the count it reached.

### How to check things

- **The app's suite:** `npx playwright test -c playwright.edge.config.ts` (Playwright's own Chromium isn't installed, so it runs on Edge; the count and time are under "The suite" above; `tests/global-setup.ts` warms the dev server first). Stop any dev server you started first: the suite starts its own on 127.0.0.1:5173.
- **Prototype checks** (`docs/design/prototypes/tabs/checks/`, run from the repo root on Edge): `<step>-handson.mjs a|b|c|p` for each step, with `WIDTH=400` for a phone and `RM=1` for reduced motion; `check-bg.mjs`; `published.mjs` against a local build or the live site (`BASE=`).
- **Generated prototype data,** to re-run when `src/` changes: `gen-gear-data.mjs`, `gen-talent-data.mjs`, `gen-buff-data.mjs`, `gen-sim-engine.mjs`, `gen-front-data.mjs`, `gen-raid-data.mjs`, `gen-tier-data.mjs`, `gen-prof-data.mjs`; and `npm run brain` for the vault.
- **Deploy gate:** `tsc -b`, `npm run lint` and `npm run build` run in `deploy.yml` before every deploy.

---

## Before the port (2026-10-12): the walkthrough finished

### Professions (decided, built and committed 2026-10-12 as `206c0a7`)

- **The pick:** design A, the profession window (set your skill and every recipe on the path to 375 takes its colour, orange, yellow, green or grey; a recipe shows its reagents, who gathers them and what a vendor charges; a gathering profession shows its ranges with the route on a plain grid), with design B's comparison behind a switch ("Level it / Which two"): every profession by what it gives a level 70 character, led by what it makes for your spec, and a pair to pick. C, the road to 375, was not picked. It is now `tabs/professions.html` (built with `make-prof-pages.mjs --tab`). Details are in `tabs/README.md`.
- **The owner's rule from this step:** routes are drawn on a plain grid; the prototypes don't use the live app's Blizzard zone maps.
- **New files:** `gen-prof-data.mjs` → `prof-data.js` (from `src/domain/professions`, `tools/ingest/data/professionRecipes.json` for the skill colours, and `bisRankings.json`), `profs-common.js` (`window.ProfKit`), `profs-a/b/c.js`, `make-prof-pages.mjs` and `checks/profs-handson.mjs a|b|c|p`.
- **No live-app change** in this step.
- **Checks run:** `profs-handson.mjs a|b|c|p` pass at 1280px, 400px and reduced motion; all three designs work with WebGL off; `check-bg.mjs` passes all seven tabs; `npm run brain` is updated. `published.mjs` passed every page on a local build (1,563 icons).

### Spec Tier Lists (decided, built and committed 2026-10-12 as `0b6e00f`)

- **The pick:** design A, the tier board (Wowhead's three lists as rows of spec icons; a card for any spec with its place on every list, what the logs say, what it brings to a raid and its signature ability), with design B's chart behind a switch ("The board / Against the logs"): the 20 damage specs by archon.gg's observed DPS with both tier letters. C, what each spec brings, was not picked. It is now `tabs/tier-lists.html` (built with `make-tier-pages.mjs --tab`). Details are in `tabs/README.md`.
- **New files:** `gen-tier-data.mjs` → `tier-data.js` (from `src/domain`: tier lists, `dpsReference.ts`, raid builds and their spec icons, `seatContributions`, signature abilities), `tiers-common.js` (`window.TierKit`), `tiers-a/b/c.js`, `make-tier-pages.mjs` and `checks/tiers-handson.mjs a|b|c|p`.
- **No live-app change** in this step. **Found, not changed:** the app's buff data leaves out caster-side debuffs and mana (Shadow Priest's, for one), so Raid Composition and the tier card show only what it counts. Raise it with the owner; it would need the tbc-researcher.
- **Checks run:** `tiers-handson.mjs a|b|c|p` pass at 1280px, 400px and reduced motion; all three designs work with WebGL off; `check-bg.mjs` passes all seven tabs; `npm run brain` is updated. `published.mjs` passed every page on a local build (1,353 icons).

### Raids (decided and built 2026-10-11, committed 2026-10-12 as `4ced560`)

- **The pick:** design A, the boss journal, with design C's raid view behind a switch ("For me / For my raid"). It is now `tabs/raids.html` (built with `make-raids-pages.mjs --tab`). B, an attunement tracker like the Attune addon, was not picked. Details are in `tabs/README.md` under "Raids".
- **New files:** `gen-raid-data.mjs` → `raid-data.js` (the live app's raid data, bundled from `src/`, with every drop's rank on all 27 specs' Wowhead lists; regenerate after `src/domain/raids`, the catalogue or `bisRankings.json` change), `raids-common.js` (picker, scene, search, tooltips, motion), `raids-a/b/c.js`, `make-raids-pages.mjs` and `checks/raids-handson.mjs a|b|c|p`.
- **Live-app fixes, checked by the tbc-researcher** (with a new test in `tests/planner.spec.ts`, "Al'ar's agility drops are tagged for the specs that rank them..."):
  - `tempestKeepBosses.ts`: Gloves of the Searing Grip → `['Physical DPS', 'Tank']`, Netherbane → `['Physical DPS']`.
  - `sampleAttunements.ts`: Tempest Keep's heroic keys need Revered (was "Honored or better"). Every chain says it counts for the whole account on Anniversary realms. The notes record that Blizzard staff ended the SSC and TK attunements at Phase 3 (2026-08-27) and that Karazhan's removal is only secondary-sourced. SSC's "or a guild member who is" is gone.
- **Checks run:** `raids-handson.mjs a|b|c|p` pass at 1280px, 400px and reduced motion; all three designs work with WebGL off; `check-bg.mjs` passes all seven tabs; `tsc -b`, `npm run lint` and `npm run build` are clean; `npm run brain` is updated (Step 2 Walkthrough, Tab Prototypes, and the Al'ar and attunement notes). The app's whole Playwright suite passed 301 of 301 on Edge with the new test, and `published.mjs` passed every page against a local build.

### Done from 2026-10-10 to 12, newest first

| What | Commit | Notes |
| --- | --- | --- |
| **Professions** | `206c0a7` | Design A (the profession window) with design B's Which two, on the live app's data. See "Professions" above. |
| **Spec Tier Lists** | `0b6e00f` | Design A (the tier board) with design B's chart against the logs, on the live app's data. See "Spec Tier Lists" above. |
| **Raids** | `4ced560` | Design A (the boss journal) with design C's raid view, on the live app's raid data; plus the Al'ar role tags and attunement text in the live app. See "Raids" above. |
| **The live app's front door** | `a8fb27b` | The owner asked for it. Design A (doors with a glimpse) with design B's goal lines, built into `src/components/layout/SectionPicker.tsx`: Character Planner as the big door, a Simulation door, the import beside them, a real glimpse and counted fact on each, each named by its title. Prototypes `tabs/front-a/b/c.html`. |
| **Simulation** | `1c0b887` | Design C (what to do next) with design A's damage-source table. Runs the live app's real simulator in the page (`gen-sim-engine.mjs` → `sim-engine.js`), matching the app to the decimal. |
| **Upgrade finder fix (live app)** | `260b92d` | `findUpgrades.ts` scored two-handers with the off hand still equipped (Twinblade of the Phoenix: +145.8 promised, −177 delivered). Found by the Simulation workbench. |
| **Build** | `f8d9f93` | Design A (share card) with design C's read-first import report. Speaks the app's own build format: its link opens the same character in the live app. |
| **Ranked Gear** | `4a49d96` | Design A (the guide slot by slot) with design C's "Where it drops" view. Also fixed the prototype gear data's Kael'thas/Solarian boss mix-up. |
| **Obsidian notes** | `9fe81ab` | Five generated notes under `brain/Project/Design/`, curated in `DESIGN_NOTES` in the brain generator. Update them after each decision and run `npm run brain`. |
| **Prototypes on GitHub Pages** | `4a61eae` | `tools/publish/copy-prototypes.mjs` runs in `deploy.yml`; `tabs/checks/published.mjs` checks the built site. |
| **Text accents per tab, gallery always dark** | `0b69bbc` | Planner sky blue, Tier Lists emerald, Professions amber. |
| **Live-app fixes from the prototype work** | `9be91c1` | See "Earlier: the live-app fixes" below. |

Each work commit is followed by a "Refresh the daily log" commit.

### Earlier: the live-app fixes from the prototype work (committed 2026-10-10, `9be91c1`)

All the fixes the prototype work found are in the live app, with tests, and committed and pushed on 2026-10-10 (the
work commit right after `58652aa`). They are listed in `docs/design/prototypes/tabs/README.md` under "Data
corrections". In short:
- **Talents:** `canRemovePoint` follows the game's rule (`pointsAboveRow`), and `ruleBreaks` lists what a build breaks. The 17 stored presets record `legal` and `gaps`. The live app never shows them, so nothing on screen changed.
- **Text:** the stale Felguard text is fixed, and so are the Soul Link and Master Demonologist comments.
- **Raid reach** (`buffScope.ts`):
  - Gift of the Wild, Fortitude, Arcane Brilliance and Prayer of Spirit reach any group (`castOnAnyGroup`).
  - Heroism is raid-wide (`anniversaryRaidWide`).
  - Totems come from the Shaman spec (`sampleBuffs.ts`), and Tranquil Air is gone (32 buffs).
  - The Raid Composition intro computes its count.
- **Data:** Vashj's helms and Leotheras' tank gloves, the elixir notes (`ingest-consumables.mjs`), and the zone-map credit.
- **The Raid Composition prototype** has the same reach and totem rules, with an "Any group" tag.

**How it was checked:**
- **The app's whole Playwright suite: 297 of 297 passed on Edge (2026-10-10).** The first run, on 2026-10-09, failed 4 tests that pinned the old rules: Gift of the Wild in a group row (2), one Shaman listing every air totem, and `features.md`'s 719, now 720. All 4 were updated.
- `tsc -b`, `npm run lint` and `npm run build` are clean.
- `rc-handson.mjs a` passes at 1280px and 400px, and `buffs-handson.mjs p` passes (11 of 11).


### Before that: the Buffs tab (committed and pushed, `cd78079`)

The owner picked Buffs design C (from your raid) with design A's icon tiles on 2026-10-09. A fresh planner opens at
140 / 48, because the example raid's Balance Druid brings Improved Faerie Fire. The step also changed
`gear-common.js`: the hit cap now takes Improved Faerie Fire off as well as Precision.

**The owner's rules from this step (2026-10-09):**
- Heroism/Bloodlust is raid-wide (Anniversary patch 2.5.5).
- Shamans bring totems by spec (Enhancement: Strength of Earth, Grace of Air, Windfury).
- Paladins are assigned a Blessing each on the Buffs screen.

**Next, in order:**
1. Text accents follow each tab's colour.
2. The gallery always dark.
3. The prototypes on GitHub Pages (plan the build change first).
4. Obsidian notes on the prototype work.
5. Then the walkthrough: Ranked Gear and Build.

The owner said yes to all of these on 2026-10-09.

### Before that: the Talents tab (committed and pushed)

The owner picked Talents design A (the talent window) with design C's "What's off" list, on 2026-10-09. It is built into
`planner.html`, every check passes, and the gallery shows the decision. It is committed and pushed: the work commit is
`7e1bc21`, followed by a "Refresh the daily log" commit, so a fresh chat starts clean. The same commit includes:
- **The hit cap now follows Precision on every planner tab:** 142 without it, 95 at 3/3. `gear-common.js` reads `TalentKit.precision()`.
- **Compare's wording:** hit past the cap now "only helps white swings", instead of being "wasted".
- **"Change character"** no longer opens on load.
- **The Gear and Compare tests** are updated for the new cap.

**How commits are done here:**
- Commit and push only when the owner says so; they always confirm first.
- Each commit message ends with the Co-Authored-By line.
- After each work commit, run `npm run changelog` and make a separate "Refresh the daily log" commit.
- `DarkSoulsFightAI/` and `adaptive_boss_demo.py` are unrelated untracked files. Leave them alone.

### Where each prototype tab stands (`docs/design/prototypes/tabs/`)

| Tab | Page | State |
| --- | --- | --- |
| Home | `home.html` | Original teal crystal over water. The Dark Portal designs were dropped. A soft crystal swell plays once per session. |
| Character Planner | `planner.html` | Deep sea blue. **Buffs (decided 2026-10-09):** design C, from your raid, with design A's icons; a Blessing per Paladin. **Gear (decided 2026-10-09):** design B, the character sheet, with design C's "What's left" checklist. **Compare (decided 2026-10-09):** design A, side-by-side tooltips, with design B's one-sentence summary. **Talents (decided 2026-10-09):** design A, the talent window, with design C's "What's off" list. **Ranked Gear (decided 2026-10-10):** design A, the guide slot by slot as tooltips, with design C's "Where it drops" view. The hit cap follows Precision and Improved Faerie Fire (48 with the example raid). **Build (decided 2026-10-10):** design A, the share card, with design C's "What came in" report; its link opens the same character in the live app. Every sub-tab is decided. |
| Simulation | `simulation.html` | Gold over violet. **Decided 2026-10-11:** design C, what to do next, with design A's damage-source table; runs the live app's real simulator (`sim-engine.js`) on the planner's character. |
| Raid Composition | `raid-composition.html` | **Decided 2026-10-07/08:** design A's table, made dark, with a click-to-fill palette of real spec icons (group 1 first, or press a group to aim) and a pencil to name players. White-gold water with one light per group. |
| Spec Tier Lists | `tier-lists.html` | Emerald. **Decided 2026-10-12:** design A, the tier board, with design B's "Against the logs" chart behind a switch. Reads the live app's data (`tier-data.js`). |
| Raids | `raids.html` | The scene follows the raid. **Decided 2026-10-11:** design A, the boss journal (one boss at a time, loot as tooltips, your spec's picks ranked), with design C's "For my raid" view behind a switch (who in your Raid Composition raid wants each drop). Reads the live app's raid data (`raid-data.js`). |
| Front door (live app) | `front-a/b/c.html` | **Decided 2026-10-11 and built into the live app's `SectionPicker.tsx`:** design A, doors with a glimpse, with design B's goal lines. |
| Professions | `professions.html` | Amber with ore veins. **Decided 2026-10-12:** design A, the profession window, with design B's "Which two" behind a switch. Reads the live app's data (`prof-data.js`). |

- **Moving between tabs:** plain links. The full-screen curtain was removed 2026-10-08 at the owner's request.
- **The gallery** ([`docs/design/prototypes/index.html`](../design/prototypes/index.html)) lists the current tabs first, then each decision's designs, including the dropped ones. Its live previews load only near the screen, because too many 3D previews make the browser drop scenes.

### Next, in order

Every tab is decided; ask the owner what comes next.

### How a walkthrough step is done (the pattern Gear, Compare and Talents followed)

1. **Research:** read the prototype's current version of the sub-tab and the live app's feature (`src/features/...`), and find the real data in `src/domain`.
2. **Propose three distinct directions** in chat, with an AskUserQuestion to confirm. So far the owner has chosen "Build all three".
3. **Build** each design as a full copy of `planner.html` with only that sub-tab swapped.
   - Shared logic goes in `<name>-common.js`, and each design in `<name>-a/b/c.js`.
   - A builder, `make-<name>-pages.mjs` (copy `make-compare-pages.mjs`), makes the pages and refuses to run once the pick is in `planner.html`.
4. **Test:** write `checks/<name>-handson.mjs a|b|c|p` (copy `compare-handson.mjs`).
   - Run it at 1280px, at 400px (`WIDTH=400`) and with reduced motion (`RM=1`).
   - Then run `checks/check-bg.mjs` for all seven tabs.
   - Check real numbers (for example, hit rating), 44px tap targets at phone width, and no sideways scroll.
5. **Show the owner:**
   - Add the designs to the top of the gallery as "pick one".
   - Send a side-by-side screenshot, a short comparison table and a recommendation, then ask an AskUserQuestion. The owner has picked the recommended merge both times.
6. **Build the pick into `planner.html`.** Then:
   - Move the gallery section to "decided".
   - Update `tabs/README.md`, the next-session plan, this file and the READMEs.
   - Ask to commit and push.

### Key files

- **Motion kit:** `tabs/tbc-kit.js` is the shared motion kit, plus the per-tab scene themes (`planner`, `raidcomp`, `tiers` and `profs`).
- **Gear data:** `gear-data.js` holds real Fury Warrior Phase 2 data. It is generated by `gen-gear-data.mjs` (run from the repo root) from `src/domain`: rankings, recommendations, catalogues, icons and the raid loot tables.
- **Gear tab:**
  - `gear-common.js` holds the shared rules and the **shared character**. It uses one store per page (`window.GEAR_STORE_KEY = "planner"`) and fires `gear:change` when the character changes. Every planner tab should read gear from it.
  - `gear-planner.js` handles the Gear tab's buttons and its view switch.
  - `gear-b.js` and `gear-c.js` draw the two views.
- **Compare tab:** `compare-common.js` holds the shared rules, and `compare-a.js` draws the tab. `window.COMPARE_IN_PLANNER` turns on design B's summary.
- **Talents:**
  - `talent-data.js` is generated by `gen-talent-data.mjs` from `src/domain/talents`.
  - `talent-common.js` holds the rules, the shared build (`pd-talents-planner`, fires `talents:change`), tooltips, the tree grid and `precision()` for the hit cap. `planner.html` already loads both, before the gear scripts.
  - `talents-a/b/c.js` are the three designs, built into pages by `make-talent-pages.mjs` (now retired).
  - The planner uses `talents-a.js` with `window.TALENTS_IN_PLANNER`, which swaps in C's "What's off" box (`offHTML` and `offClick` in `talent-common.js`).
- **Raids:**
  - `raid-data.js` is generated by `gen-raid-data.mjs` from `src/domain` (raids, the catalogue, icons, raid builds and `bisRankings.json`).
  - `raids-common.js` is the shell (`window.RaidKit`): picker and hash, scene, the cross-raid search, tooltips and motion. A design calls `RaidKit.start({render, annotate, open, sub})`.
  - `raids.html` loads `raids-c.js` then `raids-a.js` with `window.RAIDS_IN_TAB`: A starts the page and draws C (`window.RaidsC`) behind its "For me / For my raid" switch.
- **Spec Tier Lists:** `tier-data.js` (from `gen-tier-data.mjs`), `tiers-common.js` (`window.TierKit`: scene, motion, spec chips, tooltip, card, the Raid Composition raid) and `tier-lists.html`, which loads `tiers-b.js` then `tiers-a.js` with `window.TIERS_IN_TAB`: A starts the page and draws B (`window.TiersB`) behind its switch.
- **Professions:** `prof-data.js` (from `gen-prof-data.mjs`), `profs-common.js` (`window.ProfKit`: scene, motion, icons, skill colours, grid routes, shopping maths, your skill per profession) and `professions.html`, which loads `profs-b.js` then `profs-a.js` with `window.PROFS_IN_TAB`: A starts the page and draws B (`window.ProfsB`) behind its switch.
- **Icons:** real item, gem and spec icons come from `public/icons`, via `../../../../public/icons/`. The owner approved this on 2026-10-08.
- **Checks:** `tabs/checks/` holds `check-bg.mjs`, `rc-handson.mjs`, `rc-taps.mjs`, a `<step>-handson.mjs` for each step since Gear (`raids-handson.mjs` is the newest), `published.mjs` and `scene-only.mjs`.
  - Run them one at a time. Several at once starve the software 3D, and the clicks time out.
  - They run from the repo root with Playwright on system Edge (`channel: "msedge"`), because Playwright's own browsers aren't installed.
  - Run `npx playwright install chromium` to use `npm run test` normally.

### Viewing the prototypes

The in-app browser pane opens local files as static snapshots, without icons or scripts.
- Start the `prototypes` entry in `.claude/launch.json` (`python -m http.server 8765`; `launch.json` is gitignored, so it exists only on this machine).
- Open http://localhost:8765/docs/design/prototypes/index.html.
- The pane is sometimes hidden on the owner's side. They open it from the app's toolbar.

### Owner preferences (keep)

- **Phase 2 on purpose.** Don't flag Phase 2 copy as stale.
- **Plan before structural changes**, and ask before committing and pushing. The owner usually answers "commit and push".
- **Every page is dark.** A tab's identity comes from its scene colour, never from a light page.
- **No sound.** No full-screen curtain between tabs.
- **Real WoW icons from `public/icons` are fine.** No other Blizzard art. Reference screenshots are described in words, never committed.
- **Likes clicking icons** (direct manipulation) and a game-like look. Often picks one design plus a feature from another.
- **Often stops mid-task** ("stop for now, note where you left off"). Before stopping, update the top of `NEXT-SESSION-PLAN.md` and this file.
- **Plain, short updates.** Explain in words, not code.

### Known quirks

- **Slow page loads:** CDN scripts sometimes load slowly in automated runs. The tests use a 30s navigation timeout, and a single timeout that passes on a re-run is a slow load, not a bug.
- **Redrawn tables:** some pages redraw on every click. In tests, click and then re-read the page, rather than calling `uncheck()` or `check()` on the old element.
- **Pointer parallax:** it is off below 700px on every tab, because it pushed panels 1px past the screen edge.
- **Type checking:** `tsc --noEmit` checks nothing in this repo. `tsc -b` is the real check, and `npm run build` runs it.
- **Obsidian vault:** `brain/` matches the code (`npm run brain` changes nothing), but it has no notes on the prototype work.
- **Discord bot:** five commands built 2026-12-21; see "Discord bot" near the top.

### Earlier, 2026-09-30 to 2026-10-05

- **Repo cleanup:**
  - Docs moved into `docs/`, and the README became a short front page.
  - `npm run changelog` writes `docs/dev-log/daily-log.md`.
  - The doc-figures test reads `docs/features.md`, `docs/ROADMAP.md`, this file and `docs/known-limitations.md`.
- **Data fix:** weapon enchants and ranged scopes are recommended for Warrior and Rogue (`tools/ingest/ingest-bis-recommendations.mjs`).
- **Research, every claim cited:** `docs/research/gaming-ui/` (25 platforms) and `docs/research/wow-tbc-motion/` (TBC's look, fan-content rules, and the motion kit).
- **Design rounds 1–4** picked the style: Round 4's Three.js crystal-and-water scene with GSAP motion. Step 1 then built all seven tabs in it on real app data.

---

## Where this was on 2026-09-26


**The planner was rebuilt around what it is for, and all five of the owner's heuristic findings are
answered.** They rated the post-creation screen's density a major problem and said to fix that first;
this is that, plus the two "visibility" findings it made cheap. Full record in
[`HEURISTIC-EVALUATION.md`](../research/HEURISTIC-EVALUATION.md).

Measured at 1440×900, a planner with nothing equipped: **46 controls → 32**, page height **980px →
900px**, two stat readouts → one, and 17 gear cards three lines tall → 17 rows one line tall.

| Fixed | What changed |
|---|---|
| **The rail is gone from the planner** | Who you are is one line at the top with the four selects folded behind "Change character" — swapping spec to compare rankings must not mean walking creation again. The stats are one sticky bar: six for the role, the full table on request, and the six are **absent** while the table is open so no number is on screen twice. Professions moved to the Professions tab; the strip names whichever two you hold, because Enchanting's ring enchants move your stats and the cause has to be visible where the effect lands. |
| **The paperdoll became a list** | One line per slot, two columns filled top-to-bottom. **The trade is real and was made deliberately:** position was the label, so you found the boots by looking where boots go. It is worse at everything else that screen does — 17 three-line cards reading "Empty / No enchant" is 51 lines of nothing arranged as a person — and the two columns keep the whole character on one screen where the body grid needed 1,174px. |
| **An empty planner has one thing to do** | "Equip the recommended set" fills every slot from the spec's ranked list with the enchants and gems it recommends: 480 attack power to 1,788 in one press for a fresh Fury Warrior. The offer disappears once taken, because density has to be earned by content. |
| **The gear popup is a pane beside the list** | Nothing covers the list you are choosing for, so the row updating *is* the confirmation and there is nothing to confirm. It says what to do when you arrive, takes focus with it, gives focus back to the row on close, and Escape still dismisses it. |
| **Creation says what you are choosing between** | Each race lists the classes it can play in the class colours; each spec states its role and signature ability — "Physical DPS · Bloodthirst", "Healer · Circle of Healing". Both come from functions this repo already tests, so nothing was invented. |
| **454 lines of dead CSS** | The rail's and the paperdoll's rules, swept with a script that checks each class against `src/` first — which is how `RaidRail`'s two borrowed classes survived. |

**Five bugs this work produced or uncovered, none visible in a screenshot:**

- Rings and trinkets were left empty by the first version of the set-equip, because a ranked list
  names a pair once and both entries are rings. It walks the ranking per pair now.
- A plain `focus()` scrolls, which sent a phone 385px down its own planner after creation.
- `scrollIntoView` moved the page on every slot click, because the pane is taller than the viewport.
- The sticky stat bar covered the pane's close button on a phone: a tap 20px above the × hit the bar.
- `.gear-row` and `.gear-list` already existed in the stylesheet, orphaned from an in-place gear
  editor that no longer exists, and silently restyled the new list into cards.

**And one thing about this repo's tooling, worth knowing before trusting a green run:** `tsc --noEmit`
checks **nothing** here. The root `tsconfig.json` is `{"files": [], "references": [...]}`, so the
command exits 0 on anything. **`tsc -b` is the real check** — it immediately caught a broken import
that `--noEmit` had waved through. `npm run build` uses `tsc -b`; nothing else did.

**Test churn was large and deliberate.** 151 call sites now reach the character selects and the stat
rows through helpers rather than through a rail that no longer exists, and where a test asked about
something gone, it keeps its question and points at whatever answers it now. Two could not survive
honestly — the rail's sticky-column geometry and the phone-only stat disclosure — and became "does
the gear list start on the first screen" and "does the bar read the same at every width".

## The keyboard and focus work (2026-09-26, earlier)

**A keyboard can reach the navigation, and a screen reader is told when the screen changes.** This was
the study's one outright access failure, and it is the last of its high-severity findings.

| Fixed | What changed |
|---|---|
| **The rail buried the section tabs** | `AppShell` opens with a **"Skip to the main content"** link, off-screen until focused, pointing at `#app-main` (which carries `tabIndex={-1}` so it can receive focus without joining the tab order). From the top of the document it is the first Tab stop, and following it puts the next press on a section tab instead of the first of twenty-odd rail controls. |
| **Focus fell to the page body on every screen change** | `src/lib/useScreenFocus.ts` moves focus into a screen when the app swaps one whole screen for another — front page to shell, shell to creation, creation back to shell. **Only on a swap:** a module-level flag skips the first screen of a page load, so nothing drags a visitor off the top of the document on arrival. **Never on tab changes:** the strip stays mounted, so the pressed button keeps focus, which is where a keyboard user wants to be. |
| **A phone scrolled 385px on finishing creation** | My own regression, caught by the existing 44px tap-target test: a plain `focus()` scrolls its target into view, and on a phone the main pane starts below the rail, so the rail's heading and its "Start over" link went off the top. `focus({ preventScroll: true })` — where the page sits is `App`'s decision, and it already scrolls to the top. |

Both behaviours have tests driven by real key presses, and both were confirmed to fail without the
change (`git stash push -u -- src/`, red, restored). Full suite: **276 passing**.

**One smaller thing turned up while testing and is open:** closing a gear popup removes the focused
Close button, so the browser drops focus to the top of the document rather than returning it to the slot
that opened it. That is how the skip-link test reaches a document-start traversal at all. The skip link
means this costs one press rather than a rail walk, but the dialog pattern is to restore focus, and the
popup is a `role="dialog"`.

## Before that (2026-09-23)

**The simulator no longer scores a character it was never given.** This was the study's worst finding:
all five participants who ran it were handed a confident 28–76 DPS for a character with no weapon, and
one of them had never made a character at all.

| Fixed | What changed |
|---|---|
| **A number with no weapon behind it** | `describeMissingWeapon` sets `missingWeaponNote` on the result, and the panel prints it **above** the score in warn amber. A hunter's damage is read from the ranged slot, a cat-form druid can never be unarmed, and casters are not covered because their damage is not weapon damage. |
| **"Not included: Whirlwind (used on its 10s cooldown)"** | That was the ability's *usage rate* standing in for the reason it was dropped, and the study's most expert participant read it as the model not having Whirlwind. It now reads "it scales off weapon damage, and no weapon is equipped". The model does have Whirlwind; he had no weapon. |
| **The simulator ran for a character nobody made** | Reaching Simulation without a character now opens creation, the way the planner always has. |
| **A stray 44px** | `.simulation-result strong` was a descendant rule, so it drew the spec note's heading **and every DPS figure in the damage table** at display size in mono, outranking their own styles. Measured on the live page, then scoped to `> strong`. This is why that note looked broken on a phone. |

**Before that, on 2026-09-22: the study's other small bugs.** Each fix has a test, and every test was
confirmed to fail without its fix: the `src/` changes were stashed, the tests went red, and the changes
were restored.

| Fixed | What changed |
|---|---|
| **The top item in an empty gear slot could not be equipped** | The popup's list gained an explicit "— Empty —" option. The root cause is worth knowing: **a controlled `<select>` whose value matches no option gets its first enabled option selected by React**, so clicking that option fires no `change`. The empty placeholder was never in the list, so every empty slot hit this. The test clicks the option like a person does; `selectOption`, which every other gear test uses, would never have noticed. **Do not remove the Empty option:** it is the fix, and it also gives players a way to unequip, which nothing offered before. |
| **Section changes kept the old scroll position; re-tapping the active section did nothing** | Tab changes now go through `changeSection` in `App.tsx`, which scrolls to the top every time and, on a re-tap, returns Professions to its grid (`key={sectionVisit}` remounts the panel) and Raids to its picker. |
| **The character selects had no visible keyboard focus** | `select:focus-visible` draws a 2px accent outline. The global `select` rule sets `outline: none`, and its `:focus` border shift was invisible on the rail's light border. |
| **"The rail carries all twenty-six."** and the garbled Class-step sentence | Now "The full list is under Stats." and "Only the classes your race can play are shown." The Specialization step also says the spec is "the talent tree with most of your points", which a player can check in game. |

## What is left, in one place

Everything outstanding, as of 2026-09-26. **Read this before starting anything.**

### Waiting on the owner — do not start these alone

1. **The in-game import (Phase 6).** Scoped in [`IN-GAME-IMPORT-SCOPE.md`](../design/IN-GAME-IMPORT-SCOPE.md),
   researched against the live 2.5.6 client. **The addon is built** (2026-09-28) — see
   [`addon/README.md`](../../addon/README.md) — and four of the twelve decisions are settled: MIT licence,
   `/pdexport` only, talents as ids plus tree position, spec from the most-pointed tree. What is left
   needs the owner: **one in-game session** to confirm the API assumptions (checklist in the addon
   README), and then the site-side importer, which the plan's stage 0 data fixes should precede.
2. **The credits and licence plan of action.** It lives in `SOURCES-AND-LICENSES.md` in the working
   tree, **deliberately uncommitted** — publishing it is one of the owner's open decisions. Don't
   commit it, and **don't re-run the Wowhead ingest scripts**, without asking. The file says why.
3. **Boss art for 11 of 24 encounters** — Nightbane, and all of Serpentshrine and Tempest Keep. The
   owner's own job: drop files named after the boss into `images for raid bosses/<Raid>/` and run
   `node tools/ingest/prepare-boss-art.mjs`, which now also writes `src/domain/raids/bossArt.json`
   so the app knows what arrived. **The gap no longer looks like a fault** — an encounter with no
   picture renders as a row rather than an empty black panel — so this is a nicety now, not a bug.
4. **The Feral bear/cat split**, the last Phase 3 item. It touches the simulator, which the owner has
   said is not the focus, so ask first.

### Ready to build, in the order worth doing

1. **The rest of the study's findings** ([`USABILITY-STUDY.md`](../research/USABILITY-STUDY.md) marks each one
   fixed, partly fixed or open):
   - the tier list's stale "(Phase 2)" citation label, whose Wowhead page now says Phase 3
   - **one line of playstyle prose per spec** in creation. The step now states each spec's role and
     signature ability, which needed no sourcing because the repo already holds both; prose for all
     27 does need sourcing, and that is what is left
   - a filter on Raid Composition's spec picker: 25 trips through an unfiltered list to seat a raid
2. **A "take the top-ranked item" button inside the slot pane.** The owner chose the whole-set action
   over the per-slot one when asked, so this is deliberately absent rather than missed;
   `buildRecommendedSet` already has the logic if it is wanted. The same function would give Ranked
   Gear an "equip this whole list" button, which two study participants asked for by name.
3. **Act on the payload audit** ([`PAYLOAD-AUDIT.md`](../architecture/PAYLOAD-AUDIT.md), 2026-09-27). Nothing in it
   is done yet. Two items are worth doing whatever else happens: **code-splitting the panels**, which
   an estimate puts at 72% off the landing download, and **using the `backdrop.webp` already sitting
   in the repo**, which is one line for 190 KB. The rest is ranked there with its costs.
4. **Re-point the catalogue's ingest at `wowsims/tbc-new`.** The pinned upstream, `wowsims/tbc`, has
   carried an "outdated" bar since 2026-07-24, so fixes made upstream never reach the catalogue.
   **Promoted by the first real in-game export (2026-09-28):** a trinket the owner is wearing — Empty
   Mug of Direbrew, added in patch 2.5.6 itself — cannot be in a catalogue ingested from a pre-2.5.6
   snapshot, and the owner chose re-pointing over patching it by hand. This now blocks the import's
   item coverage, so it comes before the site-side importer.
5. **Four duplicate enchant slugs**, which the BiS recommendations point at rather than their ingested
   twins. Today this makes a "missing vs BiS" comparison wrong; it also blocks stage 0 of the import
   plan. Details in `IN-GAME-IMPORT-SCOPE.md` §B.3.

### Worth knowing before touching anything

- **The full suite is 274 tests and about 6 minutes.** Gate commits on Playwright's own exit code, not
  on a piped `grep` — that mistake nearly pushed a red tree on 2026-09-22.
- **Don't run a second dev server while the suite runs**, and don't edit `src/` mid-run.
- **The owner edits on GitHub between sessions** — three times now. `git fetch` before assuming local
  is current, and fast-forward before committing.

---

## Where this was on 2026-09-21 (three pieces of work, and no app code changed)

**Three pieces of work, and no app code changed.** The owner asked for three things: a plan for the
in-game import, an audit of every source the project uses, and a usability study with 10–15 simulated
participants. All three are done. The study found real bugs, which are listed below and **not yet
fixed**, by the owner's choice: they want to walk through the results first.

### 1. The in-game import is scoped: [`IN-GAME-IMPORT-SCOPE.md`](../design/IN-GAME-IMPORT-SCOPE.md) (committed)

It was researched against the live **2.5.6.69795** client, interface **20506**. The three claims the
design leans on hardest were re-checked independently. The plan runs in five stages:

0. Enchant data fixes.
1. A paste box that also reads WoWSims exporter JSON.
2. A one-file Lua addon with no libraries, whose `/pdexport` produces about 1.2 KB of JSON with no
   name, realm or GUID.
3. One in-game `/dump` session.
4. GitHub Releases.

**Twelve decisions are the owner's; nothing is built.** Two things found along the way are true today:

- **Four enchants exist twice**, and the BiS recommendations point at the duplicates.
- **The catalogue's upstream, `wowsims/tbc`, is marked outdated** in favour of `wowsims/tbc-new`.

### 2. A source and licence audit: `SOURCES-AND-LICENSES.md` (local only, by choice)

It audits every third-party source the project draws on against that source's own terms. **It lives
only in the working tree, uncommitted.** Whether to publish it is one of the owner's open decisions,
so **do not commit it without the owner**. It ends in a **plan of action, to be done eventually**, that
the owner agreed on:

- **The owner's decisions:** publishing the audit, and choosing a licence (needed before the addon
  ships).
- **Mechanical credit and notice fixes,** ready for whenever the owner says go.

**Do not re-run the Wowhead ingest scripts without asking the owner.** The local file says why.

The raid art and front-page backdrop are the owner's own **ChatGPT generations**. That is settled;
don't re-ask.

### 3. The usability study: [`USABILITY-STUDY.md`](../research/USABILITY-STUDY.md) (committed)

Twelve simulated participants each walked the live site on their own device and access mode, while an
instrumented harness recorded every action ([`tools/usability-study/`](../../tools/usability-study)).
**Bugs it found and the observer verified — none fixed yet:**

1. **The top item in an empty gear slot cannot be equipped by clicking it.** A controlled `<select>`
   whose value matches no option has its first option selected by React, so clicking that option
   fires no `change`. The suggested fix is an explicit "Empty" option, which also gives players a way
   to unequip.
2. **The simulator returns a confident DPS for a character with no weapon**, or for the default Fury
   Warrior when nobody has built a character, with no warning. All five participants who ran it hit
   this. Its "Not included" line gives Whirlwind the reason "(used on its 10s cooldown)" instead of
   "no weapon".
3. **Changing section keeps the old scroll position**, so pages open at their bottom.
4. **Keyboard access:**
   - the rail comes before the section tabs in tab order
   - focus drops to the page body on screen changes
   - the four character dropdowns have no visible focus ring
5. **Developer text shown to visitors.** "The rail carries all twenty-six." stopped five of twelve.
6. **The tier list's source link is stale.** It is labelled Phase 2, but the Wowhead page is now
   Phase 3.

**Five harness artifacts were caught and discounted, one of them a phantom keyboard trap.** The study
document lists each, with how it was checked. **When reading the transcripts, trust the observer notes
over a participant's "the site failed".**

### Open, ranked, as of this writing

1. **Walk through the three documents with the owner.** They asked to; nothing gets built before that.
2. **The study's verified bugs** (above). Bugs 1 to 3 are small and self-contained.
3. **Boss art for 11 of 24 encounters**, which is the owner's own job. The study found the empty boss
   cards read to a visitor as a broken page.
4. **The Feral bear/cat split** — ask first.

---

## Where this was earlier on 2026-09-20 (tap-to-move for raid groups)

**A raid chart that could only be rearranged by dragging could not be rearranged at all on a phone,
or from a keyboard.**

`main` is green and pushed: **268 tests, lint and build clean.** The owner picked this off the ranked
list below, where it sat as "raid-group drag on a real phone — untested on a device".

### The finding, which is stronger than the open item said

That item read: *unverified on a real device; if drag fails on a phone, a tap-to-move control is the
fix.* It could not have worked. **HTML5 drag-and-drop is defined over mouse events, touch browsers do
not synthesise them, and `dragstart` therefore never fires from a finger.** Not "uneven support" —
absent. The same fact made the panel unusable from a keyboard, which is WCAG 2.1.1 outright, and that
half was never written down at all.

So the device test was not worth waiting for, and nothing here is conditional on one.

### What landed

Each filled seat has a **Move** button beside its ×. Pressing it arms that seat; the next press on any
seat lands the player there, swapping if that seat is taken. Escape or the same button — which reads
**Cancel** while it is holding somebody — calls it off. Drag is untouched, for the mouse users already
reaching for it.

Decisions worth knowing before changing it, all in `RaidCompositionPanel.tsx` and the raidcomp CSS:

- **A destination is one button covering the whole seat, not an overlay.** The seat's name and remove
  buttons sit 8px apart — the reason the phone pass grew them in place rather than with pseudo-element
  targets — and a target laid across that pair would silently take taps meant for either. One button
  per seat also gives one 44px target per seat for free, with no nested interactive elements.
- **The seats stay readable while armed.** A destination renders the same icon and two lines of text
  the seat already showed, via a shared `SeatIdentity`. A raid leader is reading the chart *while*
  choosing, so the seats cannot go blank the moment a move starts.
- **The button reads "Move" and changes to "Cancel"** rather than keeping one label and swapping the
  `aria-label`. The panel copy tells you to press Move, so that word has to be on screen, and a button
  whose visible label contradicts its accessible name cannot be driven by voice — WCAG 2.5.3.
- **Escape is bound to the window**, not to the seats: arming a move moves focus onto buttons that
  stop existing the moment it ends, so there is no element reliably focused when someone changes
  their mind.
- **The armed seat's contribution card is suppressed.** It opens on `:focus-within`, so pressing Move
  unfurled eight totems directly over the seats being chosen between. **That rule has to sit after the
  reveal rule it fights** — they tie on specificity, and written beside the other move styles 400
  lines earlier it lost and the card still opened. Same trap the file already records further down.
- **Resizing or clearing the roster disarms it**, because 25 → 10 can delete the seat being held.

### The bug it exposed, which is the seat card's twin

Verifying at 375px showed the page scrolling sideways — **456px against a 375px viewport** — armed or
not, so not this feature's doing. Each icon in a group's buff row carries a 170px hover card that was
`visibility: hidden`, which suppresses painting but **not scrollable overflow**. That is the exact
defect already diagnosed and fixed for `.raidcomp-seat-card`, left in place on its neighbour twenty
lines away.

`display: none` fixes it. The reflow test only ever seated one Druid, whose buff row is too short to
reach the edge; it now fills a group of five, and **was confirmed to fail without the fix** rather than
merely pass with it.

### Two harness artifacts that cost time, both worth not rediscovering

- **The Browser pane delivers `key` presses with `e.key` empty.** Enter on a focused button therefore
  never became a click, and keyboard activation looked broken when it was fine. Verified in Playwright
  instead, where `page.keyboard.press('Enter')` works — and that is where the assertion belongs anyway.
- **Reading the DOM in the same `javascript_tool` call that clicked is a lie.** State reads come back
  pre-render. Clicking and measuring in one call reported "nothing happened" twice, once while the
  change had in fact applied. Split the click and the read into separate calls.

Also: the pane's `find` returned a `ref` whose click landed on a different seat than its own label
named. Drive this panel by `data-testid`, which was exact every time.

### Open, ranked, as of this writing

1. **Boss art for 11 of 24 encounters** — the owner's own job. Missing: Nightbane, and all of
   Serpentshrine and Tempest Keep. Drop files named after the boss into
   `images for raid bosses/<Raid>/` and run `node tools/ingest/prepare-boss-art.mjs`.
2. **The Feral bear/cat mode split** — the last Phase 3 item. It touches the simulator, which the
   owner has said is not the focus this round, so ask first.
3. **In-game character import** (Phase 6) — the biggest remaining roadmap item, and offered twice
   now without being chosen. Plumbing before data if it is: design the export format and build the
   site-side parser first, Lua addon after.
4. **Phase 2 item verification** — ROADMAP still calls reconciling items against real tooltips the
   remaining Phase 2 work, on the strength of 48 of 48 audited items being wrong. The catalogue is
   ingest-backed now, so **check whether that gap still exists before committing to a batch.**
5. **Build-against-build comparison** — declined. **Five-design boards** — cold. **Rotations, tank
   weighting, variance** — deprioritised.

---

## Where this was earlier on 2026-09-20 (builds became shareable as links)

**Builds can be shared as links — and building that exposed a save/load bug every build had.**

`main` is green and pushed: **264 tests, lint and build clean.** The owner chose share links as the
next feature.

### What landed, and how it was checked

| | |
|---|---|
| `5c98cc1` | Share links, plus the empty-slot save/load fix they exposed |
| `5078983` | Docs for both, and the autosave claims removed |
| `ddd6a29` | Daily log refreshed |

Sitting on the owner's own `495ef72`, a README edit made on GitHub on 2026-09-19 — see the fetch
rule below, which this is the second occurrence of.

**Verified past green, not just green.** The deploy succeeded *and* the live site serves the exact
asset hashes the local build produced (`index-CDFsegXW.css`, `index-CZh-OdXm.js`), so what is
deployed is the bundle the suite ran against. Worth repeating for anything user-facing: the CI
workflow runs `tsc`, lint and build, and **never runs Playwright**, so a green deploy is not a
statement that the app works.

### Share links

The Build tab has **Copy share link** (and **Share…** where the browser offers a share sheet). The
link carries the whole build — character, professions, gear, gems, enchants, talents, buffs,
consumables — and opening it lands straight in the planner wearing the build, skipping the front page
and character creation, with a notice saying a shared build was loaded.

Decisions worth knowing before changing it, all in `src/domain/builds/shareLink.ts`:

- **The build is in the fragment (`#build=`)**, which browsers never send to a server — GitHub Pages
  never sees a shared build — and which cannot collide with `?simulation=1`.
- **Deflate-compressed with the browser's own `CompressionStream`, because it has to be.** The fullest
  realistic build is 3,171 bytes of JSON: 4,228 characters as a plain link, 1,424 compressed. Discord
  caps a message at 2,000, and sending a build to a raid leader is the case this is for. A test asserts
  the fullest build's full Pages address stays under 2,000.
- **Decoding goes through `validateBuild`**, the same checks a pasted import gets, and never throws:
  every failure — cut off, altered, unknown format, absurdly long, or a small payload claiming to
  inflate to megabytes — is a sentence the front page shows.
- **The fragment is removed once read**, loaded or not. This app forgets on reload by design, and a
  link left in the address bar would be the one thing that did not — a reload would re-import it over
  any changes.
- **The intro holds until the link is decoded** on a fresh load, so the front page never flashes
  before the planner. Links pasted into an open tab arrive as `hashchange` and load without that hold.
- **`savedAt` is left out**, so one build always makes one link.
- **The link shown in the panel is withdrawn when the build changes**, keyed on a fingerprint of the
  build, rather than left describing a character that no longer exists.

### The bug it exposed

**Saving and reloading any build with an empty slot was broken, and every new character is all empty
slots.** An empty slot saves as its placeholder id (`empty-slot:Head`), which the item catalogue has
never held. So `validateBuild` reported each one as "no longer in the catalog" — **eighteen warnings
for an untouched character** — and `gearFromBuild` rebuilt the gear on `defaultGear`, so every one of
those slots came back wearing an item nobody had equipped: **seventeen of them**, Crown of the Sun and
The Darkener's Grasp among them. Named saves and JSON import were both affected; share links would
have made it the common case.

It dates from the app switching to open with empty gear. The save format was never taught that empty
is a value, and the importer's baseline still assumed the old default. Fixed in both places, with a
test that exports an untouched character, imports it, and expects a clean report and an empty head.

**The empty baseline also changed what a dropped slot looks like, and that is deliberate.** Before, an
item the import dropped — say, caster wristbands on a Fury Warrior — was silently replaced with a legal
default, while the report said the slot was dropped. Now it is left empty, which is what the report
says. Two tests failed on this, because the `equipDefaultGear` helper fed the class-agnostic
`defaultGear` and relied on that silent swap to arm the Warrior; it now imports
`normalizeGearForCharacter(defaultGear, …)`, the set that swap used to produce. **Do not restore the
default baseline to make a test pass** — the screen would go back to contradicting the import report.

### Also corrected

The Build panel told players their build was "saved to this browser automatically and restored next
visit", with "encounter settings". **Nothing in the app autosaves** — that was removed when a load
started clean on purpose — and the encounter is fixed. ROADMAP and the brain's Phase 5 entry said the
same. All three now say there is no autosave, and a test checks the panel does not promise one.

### Open, ranked, as of this writing

1. **Boss art for 11 of 24 encounters** — the owner's own job. Missing: Nightbane, and all of
   Serpentshrine and Tempest Keep. Drop files named after the boss into
   `images for raid bosses/<Raid>/` and run `node tools/ingest/prepare-boss-art.mjs`.
2. **Raid-group drag on a real phone** — untested on a device; a tap-to-move control if it fails.
3. **The Feral bear/cat mode split** — the last Phase 3 item. It touches the simulator, which the
   owner has said is not the focus this round, so ask first.
4. **In-game character import** (Phase 6) — offered alongside share links and not chosen this time.
5. **Build-against-build comparison** — declined. **Five-design boards** — cold. **Rotations, tank
   weighting, variance** — deprioritised.

---

## Where this was earlier on 2026-09-16 (the phone panel was never on the first screen)

`main` was green and pushed at **257 tests** by this point. There is now a day-by-day log of
the work in `CHANGELOG.md` — see the rule below about refreshing it — and the GitHub repo has a
description, the live-site link and topics, which it had none of.

### The finding

The 2026-09-14 phone pass reported the gear panel starting on the first screen with 352px visible.
**It started at y=937 on an 812px screen, with nothing visible.** The figure was the top of `<main>`,
and `<main>` opens with both tab bars — 248px of them. The phone test asserted the same wrong thing:
its message said "the panel you came for starts on the first screen", and its measurement was of
`<main>`. It stayed green through what came next, which made it worse: the profession picker went
into the rail after that measurement and added another 160px.

The test now measures the first panel and requires at least 120px of it on the first screen — a floor
the picker alone would have broken.

### What closed the gap, all below 900px

The 937px was the rail at 616 and the two tab bars at 248.

- **The profession picker collapses** to a one-line summary of what you hold ("Enchanting, Mining" or
  "None"), the same pattern as the stat readout.
- **The rail's spacing tightens**, and the four select labels are **clipped, not removed**: the values
  name themselves, and a test checks each combobox is still announced as Faction, Race, Class and
  Specialization. (The Browser pane's `find` tool lists comboboxes by their *value* even with labels
  fully visible, so do not use it to judge this — Playwright's `getByRole` is the check.)
- **Both tab bars become a three-column grid.** A previous session deliberately made them wrap rather
  than scroll, so a raid leader never has to swipe to discover Raids, and that reason still holds —
  the grid keeps every tab visible. What changes is that the section bar's six labels total 611px
  against 343px of width, so no gap setting got a wrapping row below three; the grid gives two rows,
  every tab a 44px target.
- **The last small targets grow**: the professions disclosure to 44px, and "Start over" and the gear
  popup's close button (drawn at 13px and 28px) through a pseudo-element, so their rows keep their
  size. Tests check those by hit-testing points outside the visible box, because a bounding box cannot
  see a pseudo-element.

Result at 375x812: the gear panel starts at **y=640 with 172px visible**; every control in the rail,
the tab bars and the gear popup is a 44px target; no section scrolls sideways. Desktop is unchanged —
verified at 1440.

**Then the deeper panels, the same day.** A sweep of every section found two never sized for a
finger: Raid Composition (61 of 67 controls under 44px) and each profession's guide (35 of 41, 33 of
them zone tabs at 25px). Both now measure zero. They grew in place rather than through pseudo-element
targets, because a seat's name and remove button sit 8px apart and enlarged targets would overlap —
a test checks each still takes its own tap. Raids, the professions grid and tier lists were already
fine; the tier lists' inline source links are exempt, as links in running text.

**Not verified on a real phone:** moving a player between raid groups is drag-only, and HTML5 drag on
touch browsers is uneven. The owner can check it in seconds; if it fails, a tap-to-move control is
the fix, and that is a feature rather than a sizing change.

**`elementFromPoint` returns nothing for a point below the viewport.** A hit-test of a seat 2,400px
down reported its controls as unreachable; scrolled into view, both were fine. Scroll first.

### Remember the emulation artifact

Resizing the Browser pane's viewport delivers no `resize` or `change` events, so after a resize the
rail can show its phone layout at desktop width until something re-renders. That is the harness, not
the app — `useMediaQuery` re-reads on every render precisely so a missed event costs one frame. Click
any tab after a resize before measuring React-rendered state.

### Open, ranked, as of this writing

1. **Boss art for 11 of 24 encounters** — the owner's own job. Missing: Nightbane, and all of
   Serpentshrine and Tempest Keep. Drop files named after the boss into
   `images for raid bosses/<Raid>/` and run `node tools/ingest/prepare-boss-art.mjs`.
2. **The Feral bear/cat mode split** — the last Phase 3 item. It touches the simulator, which the
   owner has said is not the focus this round, so ask before starting.
3. **Raid-group drag on a real phone** — untested on a device; a tap-to-move control if it fails.
4. **Build-against-build comparison** — declined in favour of item-against-item.
5. **Five-design boards** — cold. **Rotations, tank weighting, variance** — deprioritised.

---

## Where this was earlier on 2026-09-16 (a Draenei could not be a Mage)

`main` is green and pushed: **251 tests, lint and build clean.** Also pulled in on arrival: the
owner's one-word README edit (`cada7aa`), made from GitHub's web editor between sessions — so
**`git fetch` before assuming local is current**, because the owner does edit remotely.

### The finding

Phase 3 listed "race/class-specific assumptions beyond legality checks" as unstarted. It was not:
**28 racial traits have reached `calculateStats` since 2026-08-01**, weapon-conditional ones
included. The item was stale.

Checking it turned up a real bug. `racesByClass` gave Mage to Human, Gnome, Undead, Troll and Blood
Elf — **not Draenei**. And `baseStats.ts` carried this comment:

> Upstream carries one combination TBC does not have — Draenei Mage, added in Cataclysm — which is
> harmless because `racesByClass` never offers it

**Draenei Mage was a TBC launch combination.** The pinned upstream, wowsims/tbc, was right and had
modelled it all along; the comment was a remembered fact that reclassified correct data as a quirk.
The racial followed the same belief: Inspiring Presence listed Priest and Shaman only, because no
Draenei Mage existed to exercise it.

Sources, all agreeing:

- warcraft.wiki.gg's draenei page: "Hunter, Mage, Paladin, Priest, Shaman, Warrior" at patch 2.0.3.
- warcraft.wiki.gg's mage page: draenei marked with the Burning Crusade icon.
- Warcraft Tavern's TBC race guide: the same six, and Inspiring Presence as "Mages/Priests/Shaman
  only".
- wowsims/tbc @3301fca5: Draenei Mage base stats, 152 Int and 147 Spirit.

### The whole matrix was checked, not just the wrong row

One wrong row is a reason to distrust the table, so all ten races were verified the same day and are
now **pinned in a test as verified**, with the sources in its comment. Nine were already right.

**Worth knowing if you ever redo this: the class pages' race tables are a trap.** Their expansion
markers are icons, and extracting them reported Human Hunters, Gnome and Orc Priests and Dwarf
Warlocks as TBC — every one a Cataclysm addition. Applied as corrections, that would have introduced
four bugs to fix one. The race pages' patch-history prose and the TBC-specific guide are what agree,
and a Warcraft Tavern extraction still produced one garbled row (Human copied from Draenei) that the
human page's patch history corrected. **When an extraction contradicts well-established history,
suspect the extraction first.**

### What changed

- `races.ts`: Mage gains Draenei, with a comment saying why it was missing.
- `sampleRacialTraits.ts`: Inspiring Presence gains Mage.
- `baseStats.ts`: the wrong comment is corrected, and **the guard now throws in both directions**.
  It used to check only that every legal combination had base stats; a combination the upstream
  models and the app refuses was annotated away. Now that throws too, so the next disagreement gets
  looked at against a source on the day it appears. Upstream and app agree exactly today.
- Two tests: the verified matrix, and a Draenei Mage made in the rail carrying the same spell hit as
  a Draenei Shaman and more than a Draenei Warrior.

### Also cleaned up

`characterHasProfession`, exported in the previous commit and called by nothing — the enchant gate
inlines the same check. Removed.

### Open, ranked, as of this writing

1. **Boss art for 11 of 24 encounters** — the owner's own job. Missing: Nightbane, and all of
   Serpentshrine and Tempest Keep. Drop files named after the boss into
   `images for raid bosses/<Raid>/` and run `node tools/ingest/prepare-boss-art.mjs`.
2. **A phone-*designed* layout** — tap targets at 33-38px against a 44px guideline, and tab bars that
   wrap to three rows. Both trade against the density this app is built on; ask first.
3. **The Feral bear/cat mode split** — the last Phase 3 item. It touches the simulator, which the
   owner has said is not the focus this round, so it is worth asking before starting.
4. **Build-against-build comparison** — declined in favour of item-against-item.
5. **Five-design boards** — cold. **Rotations, tank weighting, variance** — deprioritised.

---

## Where this was on 2026-09-14 (ring enchants were wrong in both directions)

`main` is green and pushed: **249 tests, lint and build clean.** Three things landed that day — gear
comparison, the phone layout, and professions on the character.

### The finding, which is not what the roadmap item said

Phase 3 carried "Profession stat bonuses in the *simulator* — ... `CharacterProfile` carries no
professions, so Enchanting's ring enchants do not reach `calculateStats`". Measured, that framing was
wrong: the ring enchants are ordinary catalogue entries with real stats and they **already reached
`calculateStats`**. The defect was the opposite, and it was two-sided:

- **They carried no profession restriction at all**, so every character was offered them. A Fury
  Warrior who had never had a profession could take Ring - Stats for +4 to five stats. Wowhead's
  spell 27927 is flagged "target must be own item" — nobody can apply these for you.
- **Every one was filed `slot: 'Finger 1'` with no `allowedSlots`**, and `enchantFitsSlot` falls back
  to `[enchant.slot]` — so **Finger 2 was offered nothing at all**, on every character, forever.
  Verified by loading the module: `Finger 1: 4 enchants, Finger 2: 0`.

`professionPayoffs.ts` has said the right thing in its own copy the whole time: "+4 all stats per
ring, **so +8 across both**". The app was reading its own sourced data and delivering half of it to
the wrong people.

**The two errors pointed opposite ways, which is why neither ever read as an obviously wrong total** —
it understated an Enchanter by a ring and overstated everyone else by one. It also means **fixing the
slot half alone would have made the other half worse**, handing every non-Enchanter two free ring
enchants instead of one. They had to move together.

### What the roadmap item got right, and what it got wrong

Right: professions belong on `CharacterProfile`. Wrong: the original wording was "profession *bonuses
to stats* (e.g. extra sockets from Blacksmithing)" — **that is Wrath.** So are Herbalism's Lifeblood,
Mining's Toughness and Leatherworking's Fur Lining. `professionPayoffs.ts` settled this when it was
written: in TBC exactly **one** profession puts an always-on stat bonus on a level 70 character, and
it is Enchanting. Everything else is access. So the whole feature only has to reach the enchant
filter, which is why it is as small as it is.

### What was built

- `CharacterProfile.professions` — **optional**, up to two, so every build saved before today loads
  unchanged and correctly has none.
- A **two-slot picker in the rail**, ten primary professions. Secondary ones (Cooking, First Aid,
  Fishing) are excluded: everyone can take all three, so they are not a choice, and none touches a
  stat. Picking a third **replaces the oldest** rather than being refused.
- An **overlay** in `sampleEnchants.ts` giving the four ring enchants `profession: 'Enchanting'` and
  both finger slots. An overlay because both JSON files are *generated* — a hand-edited field would
  survive until the next ingest and then vanish silently. **It throws at import if an id stops
  matching**, because a rename would otherwise quietly restore the original bug.
- `dropIllegalEnchants`, run wherever the character changes.

### The part that is easy to miss: a picker filter is not a restriction

Gating the picker changes what you can *choose*. The equipped `enchantId` lives on the gear, and
nothing re-examined it — so taking Enchanting, enchanting both rings and dropping the profession left
**+8 to five stats applied to a character the app would no longer offer it to anywhere**. A saved
build was the same: `enchantId` came back on a `typeof === "string"` check with no legality test.

`normalizeGearForCharacter` has solved exactly this problem for *items* since early on and had never
looked at enchants. `dropIllegalEnchants` sits beside it on the same choke point and closes one
pre-existing hole as a side effect — one enchant in the catalogue is class-restricted and survived a
class switch the same way.

**The general rule, now in the Decision Log: when you add a rule about what a character may have,
find every place the old answer is already stored.** The picker is where it is chosen, not where it
lives.

### Measured, end to end in the browser

| | Finger 1 | Finger 2 |
|---|---|---|
| before | 4 enchants, any character | **0**, any character |
| no professions | 0, with a line naming Enchanting | 0 |
| Enchanter | 4 | 4 |

Ring - Stats on both hands moves Strength 145 → 153, Stamina 133 → 141, Agility 96 → 104 — +8 each,
exactly what the sourced data says. Dropping Enchanting reverts all three and clears both slots.

### Open, ranked, as of this writing

1. **Boss art for 11 of 24 encounters** — the owner's own job; they make the images. Missing:
   Nightbane, and all of Serpentshrine and Tempest Keep. Drop files named after the boss into
   `images for raid bosses/<Raid>/` and run `node tools/ingest/prepare-boss-art.mjs`.
2. **A phone-*designed* layout** — the app fits a phone now but was not designed for one. Tap targets
   are 33-38px against the 44px guideline and the tab bars wrap to three rows. Both trade against the
   density this app is built on, so they are worth asking about rather than guessing.
3. **Build-against-build comparison** — the comparison panel answers the item question by choice.
4. **Five-design boards for the remaining tabs** — **cold, not pending.** Do not restart without asking.
5. **Deprioritised and not to be picked up unasked** — rotations, tank score weighting,
   multi-iteration variance.

Phase 3's remaining items are now just race/class-specific assumptions beyond legality checks, and
the Feral bear/cat mode split.

---

## Where this was on 2026-09-14 (the phone layout was never running)

`main` is green and pushed: **245 tests, lint and build clean.** Two features landed by this point today — gear
comparison (below) and the phone layout.

### The finding: a dead CSS rule, and four months of a broken phone layout

The app "was never designed for a phone" was the standing description, and the open item said it
**did not overflow at 375px**. Both were wrong in the same direction. Measured rather than assumed:

- `.app-shell` collapses its two grid tracks to one below 900px. That rule was written as a bare
  `.app-shell` — **one class against the two of `.app-shell:not(.app-shell-no-rail)`**, which sets the
  desktop tracks. A media query contributes no specificity, so the collapse matched, its query
  applied, and it lost the cascade at every width from the moment that `:not()` scoping landed.
- So on a 375px phone the rail kept a **fixed 288px** and the entire app was laid out in the **87px**
  that remained. The gear paperdoll computed to **1px wide**. 128 elements sat past the right edge,
  and the window could not scroll horizontally, so none of it was reachable.
- Every mobile rule written for anything *below* the shell had therefore never run — the paperdoll's
  single-column layout and its reordered summary among them. They were correct and dead.

**A phone-overflow test existed the whole time and passed.** `the layout reflows to phone width
without overflowing` sets a 375px viewport and asserts no horizontal scroll, which is the right
property. It opens **Raid Composition**, which carries `app-shell-no-rail` — the one shell variant
the bug could not touch, because nothing outranks its single-column rule. The planner and Simulation
are the sections with a rail and nothing had ever looked at them at that width.

That is the reusable lesson and it is now in the Decision Log twice over: a scoped selector raises
the bar for every later rule targeting that element, and a responsive test proves only the surface it
actually opened.

### What was fixed, in the order the fixes became visible

Each of these was only measurable once the one before it was done, which is why they are listed as a
sequence rather than a checklist.

1. **The shell collapse, by matching the specificity it had to beat.** Overflow at 375px went
   **213px → 0**, wide elements **128 → 0**.
2. **The rail stopped being sticky and full-height when stacked.** `height: 100vh` with
   `position: sticky` is right beside the page and wrong on top of it: it pinned the rail to a full
   screen whatever it held, so content began exactly one swipe down. Rail 812px → 612px.
3. **The stat readout collapses behind a disclosure below 900px, and the character selects go
   two-up.** Rail 612px → **457px**, so the gear panel now starts on the first screen with 352px of it
   visible. The selects were 378px on their own — more than the stats above them.
   **Corrected 2026-09-16: it did not.** The 352px was measured to the top of `<main>`, which opens
   with both tab bars; the panel itself began at y=937 on an 812px screen. See the 2026-09-16 entry.
4. **The upgrade row stacks its controls.** Three columns could not shrink below 336px of content
   inside a 289px parent: the last real overflow, at 4px.

All **eleven surfaces measure zero horizontal overflow at 375px**, and the desktop layout is
unchanged (`288px 1152px` at 1440, rail sticky, stats always visible, no disclosure).

### Two things worth knowing before touching it

**The rail gives up "always visible" on a phone, deliberately.** The rail's premise is that the stat
totals stay on screen while you move between panels. Below 900px it is a band *above* the content, so
nothing about it was visible alongside anything anyway — the trade is one tap to read the stats in
exchange for the thing you came to do being above the fold. `StatsRail` says so; it is not an
oversight to be "restored".

**`useMediaQuery` uses `useSyncExternalStore`, and the reason is a measurement.** The first version
kept the answer in state and updated it from the `MediaQueryList` `change` event — the documented
API, and genuinely reliable in a real browser. Under **CDP viewport emulation**, which is how this app
gets checked at 375px, changing the emulated viewport from 1425px to 375px delivered **zero** `resize`
and **zero** `change` events while `matchMedia(...).matches` flipped correctly. An event-only hook
therefore renders a mobile rail on a desktop viewport indefinitely, which is what happened. Reading
the snapshot on every render means a missed event costs a stale frame that the next render repairs —
verified by switching planner sub-tab and watching the desktop rail come back with no event having
fired.

### What is still not done on the phone

Fitting a phone is not the same as being designed for one, and the README and ROADMAP both say so
rather than claiming the item is closed:

- **Tap targets are 33-38px** against the usual 44px guideline. The stats disclosure is the only
  control built to 44px.
- **The tab bars wrap to three rows** at 375px — six sections, then six planner sub-tabs.
- Neither was touched, because both are design decisions about a phone rather than defects.

### Open, ranked, as of this writing

1. **Boss art for 11 of 24 encounters** — the owner's own job; they make the images. Missing:
   Nightbane, and all of Serpentshrine and Tempest Keep. Drop files named after the boss into
   `images for raid bosses/<Raid>/` and run `node tools/ingest/prepare-boss-art.mjs`.
2. **A phone-*designed* layout** — the two items above. Worth asking what they want rather than
   guessing: bigger targets cost density, and this app is deliberately dense.
3. **Build-against-build comparison** — the panel answers the item question by choice.
4. **Five-design boards for the remaining tabs** — **cold, not pending.** Do not restart it without
   asking.
5. **Deprioritised and not to be picked up unasked** — rotations, tank score weighting,
   multi-iteration variance.

---

## Where this was earlier on 2026-09-14 (gear comparison landed)

`main` is green and pushed: **245 tests, lint and build clean.** The working tree carries only the
owner's own `.obsidian/graph.json` and `Untitled.canvas`.

**Gear comparison landed**, which was the top of the open list and is now off it. It is the sixth
planner sub-tab: pick a slot and two items, and each is swapped into the set you are actually wearing
so set bonuses, socket bonuses and the talent scaling of primary stats all count. It reports the
stat-by-stat difference and the change in the role's headline number.

### Why this is item-against-item and not build-against-build

The handoff described it as "two items **or** two builds", which are different features, so the owner
was asked and chose items. That is the question the upgrade finder structurally cannot answer: the
finder ranks what beats your current kit, so it cannot show a pair where one side is a downgrade,
cannot compare two items you do not own, and reports one score where what you want is the stat line
underneath it. Build-against-build is now written down as a *remaining* Phase 5 item rather than as
part of this one.

### Three decisions to know before touching it

**Both sides are gemmed alike, and that deliberately diverges from `findUpgrades`.** The finder scores
its baseline with the gems actually socketed and its candidates with the best ones, because it is
answering "what should I chase from here?". This panel asks "which of these two items is better", so
giving one side its real gemming and the other an ideal one would fold "you have not gemmed yet" into
an answer about the items. The consequence is real and worth expecting: **the same pair can read
differently in the two panels.** Both numbers are right for their own question, the panel says on
screen which one it is answering, and a test pins the divergence — otherwise a later session finds the
discrepancy and "fixes" it. `pickBestGemPerColor` is exported from `findUpgrades.ts` and shared, so
the two surfaces cannot drift on what a socket is worth even though they disagree on what to gem.

**The score is a DPS surface; the stat table is not.** Same call `featureFlags.ts` records for the
Simulation tab, same reason — a headline number a Healer would read as authoritative, out of a model
this project does not aim at them. The stat comparison is shown to every spec, because those totals
are the ones already on the rail beside the panel. It is the simulated score, not the arithmetic, that
the role rule is about. `?simulation=1` still forces it on, and the test asserts the gate *without*
the flag, since asserting it through `openApp` would assert nothing.

**Catalogue order is not a usable default.** `getItemsForSlotAndCharacter` spans all of Classic as
well as TBC, so the first two Head entries are a pair of vanilla tier-2 helms — the panel opened on
exactly that until `defaultComparisonPair` was written. It is the same trap `getDefaultItemForSlot`
documents, reached by a different route, and the fix is the same: highest item level is not a claim
about what is best, it just keeps the pair in roughly the right era. Left defaults to what you are
wearing whenever that is a real item; a newly created character wears nothing, so it falls through.

### The defect worth retelling: three true numbers that do not add up

This shipped twice inside one session, in both halves of the panel. The stat table printed **56 and
66 beside a difference of +9.9**. The score row printed **35.0 → 42.0 beside +7.1**. Every figure was
individually correct, and not one of the rows added up.

The cause both times was rounding each side independently and then showing the *exact* delta. The
fix is to derive the shown delta from the shown pair, and the rule generalises: **anything a reader
can check by eye has to be self-consistent, even at the cost of a tenth of a point of precision.**
It also decides which rows exist at all — stat rows are filtered on the *rounded* values, so a pair
differing by less than half a point does not occupy a row reading "8 8 +0".

Both are now asserted. The first version of this feature was verified in the browser and *looked*
right in a screenshot; the arithmetic was wrong in the DOM behind it. Reading the rendered numbers
back and checking they add up is what caught it.

### Open, ranked, as of this writing

1. **A real mobile layout** — the app does not overflow at 375px and was never *designed* for a
   phone, which is where the owner reads it. Now the top of the list. The comparison panel's own
   pickers and columns do collapse to one column under 720px, but that is one panel, not a layout.
2. **Boss art for 11 of 24 encounters** — the owner's own job; they make the images. Missing:
   Nightbane, and all of Serpentshrine and Tempest Keep. Drop files named after the boss into
   `images for raid bosses/<Raid>/` and run `node tools/ingest/prepare-boss-art.mjs`.
3. **Build-against-build comparison** — newly written down rather than newly open. The panel answers
   the item question by choice; "was my old build better?" is a different surface.
4. **Five-design boards for the remaining tabs** — the owner asked for tier lists and then redirected
   ("lets not implement the pictures on every tab"), so this thread is **cold, not pending**. Do not
   restart it without asking.
5. **Deprioritised by the owner and not to be picked up unasked** — rotations (5 of 27 specs press
   more than one button), tank score weighting, multi-iteration variance. The README says the
   simulation model is explicitly not the focus this round.

### How the owner works, from this session

They give short directives — "sure" is a full go-ahead — and expect the work finished end to end, with
docs and tests, then pushed. They answer a focused multiple-choice question readily and find repeated
questions annoying: ask only when the answer changes what gets built, and otherwise decide and say
what you decided. They will say "continue" and mean "pick the next thing yourself".

**When they choose a design that is less accurate than what it replaces, build it and say so on the
screen.** See the raid-composition entry below.

---

## Where this was on 2026-09-13 (the raid data went complete)

`main` is green and pushed: **238 tests, lint and build clean.** The working tree carries only the
owner's own `.obsidian/graph.json` and `Untitled.canvas`.

### The last five commits, newest first

| | |
|---|---|
| `1989284` | Cost planning — 117 of 119 crafted/bought BiS picks priced |
| `603446a` | The other four raids' loot tables completed |
| `57cb273` | Karazhan's loot table completed |
| `18b5114` | Raid Composition rebuilt on Wowhead's counting model |
| `3f098b1` | One boss card per row; scrim-over-text bug fixed |

### What the app can now say, with the numbers that back it

- **Raid loot is complete.** 467 drops across all 24 encounters, against 272 curated ones before.
  344 resolve to a catalogue item; the other 123 are 80 recipes, 30 tier tokens and 13 quest items
  and mounts — real drops that are not equippable gear.
- **Where a BiS pick comes from**: 503 of 557 items (90.3%), and 719 of the 1,427 ranked rows name
  the actual encounter.
- **What it costs**: 117 priced (69 crafted, 48 vendor). Only the two Violet Signet rings are
  unpriced, and no vendor sells those.

### The three ingest scripts this rests on, and why they are worth keeping

`tools/ingest/ingest-raid-loot.mjs`, `apply-raid-loot.mts`, `ingest-acquisition-cost.mts`. All three
read the JSON Wowhead renders its *own* pages from, so nothing here is a reading of rendered HTML and
nothing is remembered. Three hard-won details live in them:

1. **The loot merge is a union, never a replace.** A boss's drop table cannot see the tier set pieces
   its token is traded for, the quest rewards it hands out, or Kael'thas's seven encounter weapons.
   Replacing would have deleted 32 curated Tempest Keep rows.
2. **NPC ids are pinned by zone, not by name or drop count.** Kael'thas has a second entry in Sunwell
   Plateau whose table is *larger*; a name search for Al'ar returns Void Reaver first. Both would
   have imported the wrong raid silently.
3. **The cost ingest refuses to write a smaller dataset than the one on disk.** It once wrote a file
   of zero costs over 109 good ones at exit code 0 — Wowhead throttled the run and every page came
   back HTTP 200 without its JSON. It now also checks for a `WH.Gatherer` block as proof it got what
   it came for, since the status code was useless.

### Open, ranked, as of this writing

1. **Gear comparison** — verified unstarted. Side-by-side of two items or two builds with the stat
   and DPS delta. `findUpgrades` already does the scoring; this is the view on top of it. The
   smallest and most self-contained of what is left.
2. **A real mobile layout** — the app does not overflow at 375px and was never *designed* for a
   phone, which is where the owner reads it.
3. **Boss art for 11 of 24 encounters** — the owner's own job; they make the images. Missing:
   Nightbane, and all of Serpentshrine and Tempest Keep. Drop files named after the boss into
   `images for raid bosses/<Raid>/` and run `node tools/ingest/prepare-boss-art.mjs`.
4. **Five-design boards for the remaining tabs** — the owner asked for tier lists and then redirected
   ("lets not implement the pictures on every tab"), so this thread is **cold, not pending**. Do not
   restart it without asking.
5. **Deprioritised by the owner and not to be picked up unasked** — rotations (5 of 27 specs press
   more than one button), tank score weighting, multi-iteration variance. The README says the
   simulation model is explicitly not the focus this round.

### How the owner works, from this session

They give short directives and expect the work finished end to end, with docs and tests, then pushed.
They answer a focused multiple-choice question readily and find repeated questions annoying — ask
only when the answer changes what gets built, and otherwise decide and say what you decided. They
will say "continue" and mean "pick the next thing yourself".

**When they choose a design that is less accurate than what it replaces, build it and say so on the
screen.** That happened twice here; see the raid-composition entry below.

---

## Raid Composition follows Wowhead now, deliberately less accurately (2026-09-12)

Rebuilt against `wowhead.com/tbc/raid-composition` at the owner's request, in this app's theme. Most
of the layout already matched — spec palette by class, groups as columns, a party-buff icon row under
each, count-led lists that dim to grey at zero. Two things changed.

**Per-seat buff assignment is gone** — the pickers, `assignments` on a seat, and `assignBuff`. Nothing
is capped, so there is nothing to assign.

**Coverage counts who *could* cast a buff, not what will be up.** One Paladin lights up all six
Greater Blessings. That is Wowhead's model, verified against the live page, and it is **less truthful
about TBC than the capped version it replaced** — in the game a Paladin holds one Blessing and one
aura. The owner chose it knowingly when asked.

Three things pay for that, and they are the pattern to repeat:

- The screen states that counts are "who could cast it, not what will be up", and **a test asserts
  that line is present**, so the app never claims coverage in its own voice that it cannot stand behind.
- `buffExclusivity.ts` still holds the sourced rule and is still tested — against `applyExclusivity`
  directly now, since coverage became the wrong place to ask.
- The reversal is written down in the code, the Decision Log and here, because a later session
  reading only the old comments would "fix" it straight back.

---

## Boss cards, and one decision deliberately reversed (2026-09-12)

Inside a raid, the encounters are **cards with their own artwork**, and each one's loot table opens
behind a click on it. The owner made the art; `tools/ingest/prepare-boss-art.mjs` places it.

**This reverses "everything is expanded", which was itself a deliberate choice, so the reasoning
matters.** The accordion that was removed showed a stack of identical grey headers — the page's whole
subject was one click away behind rows that gave you no reason to press any of them. With artwork the
closed page is no longer empty: you arrive at Karazhan and see Attumen, Moroes, the Curator. What
costs a click now is one loot table rather than the entire point of the tab. If the art ever goes
away, this should go back.

### Things worth knowing before touching it

**One card per row, table directly beneath it.** It was two across for a day, and that version had a
real problem: the table had to break out of the grid to get its measure, so opening two bosses put
their tables in a stack that no longer sat under the picture they belonged to. One per row makes the
relationship structural instead. The grid is capped at **1152px — the width of the narrowest boss
panel** — so a full-width card still never magnifies its art, and the cards are `aspect-ratio: 2.6`
rather than the picker's 1.85 because eleven full-width 1.85 cards is six thousand pixels of Karazhan.

**Art is optional and its absence is a state, not a fault.** A boss with no panel keeps its card and
simply has no background, which is what lets Serpentshrine and Tempest Keep read as unfinished. The
image guard asserts the missing set *by name* (`missingArt` on each screen), so a newly broken path
fails and so does art arriving without the line being removed.

**`prepare-boss-art.mjs` matches on the filename, so new art only has to be named after its boss.**
Drop `Serpentshrine/Lady Vashj.jpg` in and re-run; the folder name picks the raid. A file it cannot
place is an **error, not a skip** — silently ignoring one is how art ends up never reaching the
screen. It also copies anything already inside the 1200px cap byte for byte rather than re-encoding:
the first run re-encoded the Karazhan panels and they came out *larger* (309 KB → 314 KB) while
losing a generation of quality. Only a resize earns a re-encode.

**The source folder is gitignored.** `images for raid bosses/` is the owner's masters, in OneDrive;
the repo carries the sized output in `public/raids/bosses/`. Committing both would store the same
3.7 MB twice, since most are copied through unchanged.

**Attumen the Huntsman's panel arrived as `grok-image-8b0e7773…jpg` and was identified by looking at
it** — an armoured warrior with a great axe and a dark horned steed behind him, which is Attumen and
Midnight; Karazhan's only other unillustrated encounter is Nightbane, a skeletal dragon. **Worth
re-checking with the owner.** Nightbane still has no art.

**A scrim was painting over the card text, and a contrast check missed it.** `::after` is a later
sibling in tree order, so a plate left at `z-index: auto` is drawn *underneath* the card's own scrim.
The boss name computed as `rgb(255,255,255)` and the brightest pixel actually painted inside it was
`rgb(57,57,57)`. **The raid picker had the same bug and had shipped with it** — its name painted
`rgb(126,126,126)`, its drop count `rgb(56,59,61)`. Both plates now carry `z-index: 1`.

**It survived an earlier contrast pass because that pass measured the ground, not the ink.** Sampling
what sits behind a line and comparing it to the *declared* colour measures a ratio the page never
rendered — and it then sent the fix in the wrong direction, darkening the wash to fix something the
wash was not causing. The probe now hides the glyphs, screenshots the bare plate, and compares that
ground to the declared colour; the painted ink is checked separately against what was declared. Worst
line is **9.26:1** across all four illustrated raids.

**If a plate's text ever looks washed out again, screenshot it and read the pixel before touching a
colour.** Declared and painted are different questions and only one of them is what a reader sees.

---

## The raid art was too big for the raid art (2026-09-11)

The owner reported two things about the raids page and they turned out to be one thing: the boss
panels looked "really pixelated and blurry", and the page lagged.

**Both were the card being wider than the image in it.** A card filled the panel — 1353 CSS pixels on
a 1440px window, 2706 device pixels on a 2x display — while two of the five panels only exist at
690px. Those two were being magnified nearly 2x, which is the blur. All five were being repainted at
that size on every scroll frame, which is the lag: **24 of 108 frames over 32ms, worst 67ms**, versus
**0 over 32ms** once the cards came down. One cause, two symptoms, one fix.

Numbers are from a rAF frame-timing probe run against the dev server before and after, on the same
machine in the same session. Worth re-running rather than re-arguing if this comes up again.

### What changed

| | Before | After |
|---|---|---|
| Card | 1353 × 620, one per row | 582 × 315, two per row |
| Picker width | the whole panel | `min(100%, 1180px)`, centred |
| Card shape | `min-height: min(78vh, 620px)` | `aspect-ratio: 1.85` + a 240px floor |
| SSC / Tempest Keep art | 690px | 1180px |
| Art scale at 2x | 3.9x | 1.0x |

**1180 is not a taste number.** It is the width of the narrowest panel, so two cards across means
each is served 1:1 on a 2x display and downsampled everywhere else. Raising it puts both problems
back, which is why the CSS says so where someone would go to change it.

**1.85 is the aspect the two weak panels already are**, so they fill a card with nothing cropped and
nothing stretched; the three 1536×1024 ones spare 19% top and bottom to `background-position`.

**Four tracks, each card spanning two** — that is what centres the odd fifth card rather than
orphaning it left or stretching it to double width. Same arrangement, same reason, as the front door.

### Three traps in this, all now guarded or written down

**`aspect-ratio` plus `min-height` is secretly a `min-width`.** The ratio reads the height and works
backwards, so a 240px floor meant a 444px minimum width, and a 390px phone got a card hanging off the
side of the screen. Fixed by stating `width: 100%` so the ratio runs height-from-width instead. The
same thing bit the grid *track* first: an implicit `auto` track sized itself to that phantom minimum,
which is why the reel is `minmax(0, 1fr)`.

**A `max-width` on a grid item with auto side margins does nothing useful.** Auto margins make the
item fit-content rather than stretched, so `max-width: 960px` left the reel 629px wide — the width of
its longest line of plate text. It needs `width`.

**Upscaling the two weak panels was worth doing, and is not pretending to add detail.** The card
shrinking is the real fix; the resample only buys back HiDPI, where a 582px card still asks for 1164
device pixels. `tools/ingest/upscale-raid-art.mjs` climbs to the target in ≤1.25x steps (one bicubic
jump across a 1.7x gap goes soft) and then unsharp-masks with a threshold, because every 8×8 JPEG
block boundary is an edge as far as a sharpening filter is concerned. It skips anything already at
1180px, so it is safe to re-run. Browser canvas, not `sharp` — same reasoning as `split-raid-art.mjs`.

**The guard is `no image in the app is painted larger than the file it comes from`**, plus a narrow
companion, `the raid picker fits a phone, and still never magnifies its art`. They measure the scale
factor between each painted box and its own file — every `<img>` and every `background-image`,
`::before` and `::after` included, which is where this app keeps most of its artwork. That protects
the outcome rather than the constant: a later change that re-magnifies the art by some other route
still trips it. Both were verified to fail against the old layout before being left passing.

**It started as a raid-only test and was widened after an audit of the rest of the app**, which found
nothing — the zone maps are already capped at 718px against 772px files, at every width up to 3440px.
A clean sweep is worth having as a standing check rather than a one-off.

**The coverage assertions inside it are load-bearing, and the reason is embarrassing.** The first
version reached the zone maps by clicking the first profession card. The first card is Alchemy, which
is a crafting profession and draws no maps, so it reported "nothing magnified" over **zero maps** and
would have gone on reporting it. Each screen now declares what it must have actually measured before
its silence counts. The same pass also flagged four Karazhan icons as undecodable when they were
merely `loading="lazy"` and below the fold; the walk-the-page step and an `img.complete` check are
what make "did not decode" mean what it says.

---

## The layout pass (2026-09-11 evening — read this second)

The retheme entry below covers the *look*. This covers the *layouts*, which is where the work stopped
and where it picks up.

### The working method, because it is the thing to keep doing

The owner asked for **parallel designs before implementation** — five options per page, rendered as
real CSS rather than described, then one picked and built. That has worked well and should continue.
Two design boards are published and still live:

| Board | URL |
|---|---|
| Gear page, five layouts | `https://claude.ai/code/artifact/91e00994-e29d-4b73-aa05-50dd54478b1c` |
| Professions page, five layouts | `https://claude.ai/code/artifact/b9d8a64f-6b1b-48da-a5f7-319ac585f021` |

Earlier boards (theme direction, faction themes) are at `b0ab6375-7596-4303-9e7e-1ed142b47f09`.
**Screenshots did not reach the owner reliably** — 2000px-wide PNGs failed on their phone. Publishing
a responsive artifact is the format that worked; prefer it over `SendUserFile` for anything wide.

### What was built, and the reasoning that is not obvious from the diff

**Gear page — layout C.** The paperdoll's centre column holds six stat totals rather than the
silhouette that was there. The anatomy still reads (head top, feet bottom, right side mirrored); what
changed is that the number you are moving now sits between the two columns of slots you move it with.
Six of twenty-six, chosen per role, **then filtered through the same `statRelevance` rules the rail
uses** — a per-role list is a guess and `statRelevance` knows the per-*spec* exceptions. Stats are
passed from `App`, never recomputed: `calculateStats` already runs for the rail on every gear change.

**Professions — layout B.** The whole-climb table is a sticky left column; ranges scroll past it. It
drops its "Where" column at 300px because the range beside it names those zones as tabs. Below
1100px it stops being a sidebar entirely — a sticky column on a phone covers what it is meant to help
you navigate. Crafting got the same split and earns it harder: Blacksmithing is 33 steps.

**Inside a raid — a card per encounter, loot behind a click.** Added 2026-09-12; see *Boss cards, and
one decision deliberately reversed* at the top.

**Raids — two to a row, sized by the artwork.** This started as a reel, one raid per screen, and was
cut down on 2026-09-11 because the cards had grown larger than the images behind them. See *The raid
art was too big for the raid art* below; the short version is that the picker is now a two-up grid
capped at 1180px — the width of the narrowest panel — with the odd fifth card centred on four tracks,
the same arrangement the front door uses. Snapping survives only below 760px, where the layout is
still one-per-screen and still behaves like a reel; there it is `proximity`, **not `mandatory`**,
because mandatory hijacks a trackpad flick meant to carry past two raids.

**Front door.** Three cards across, two centred beneath, on six equal tracks. `auto-fit` was wrong for
a fixed set of five the same way it was wrong for the raids: it packs what fits and orphans the rest.
Both factions are named in their own colours — this is the one screen that exists before a character
does, so it is the only place the app can say "both" without picking one.

**Colour.** Creator options wear the colour of the thing they are: faction blue/red, class colours,
spec taking its class's. **Race is deliberately the exception** — the game gives races no colour and
inventing nine would be this app asserting something the game does not. Tier-list chips wear class
colour too; the tier *letters* stay neutral, which the saturation guard enforces.

**The faction theme follows the creator's draft, not the saved character.** Picking Horde turns the
frame to iron immediately. The cleanup restoring the committed faction has to live in
`CharacterCreator`, not `App` — App's effect is keyed on the committed value, so cancelling a
half-made Horde character never changes it, never re-runs, and the page would stay iron.

### Two traps this session fell into, both now guarded

**A duplicate `style` prop silently deleted half a layout.** `GearPanel` set `style={{ gridArea }}`
and eleven lines later set `style={{ '--slot-quality' }}` on the same button. JSX keeps the last and
drops the first without a word. `tsc` passed — duplicate JSX attributes are legal TypeScript — and
ESLint passed because `react/jsx-no-duplicate-props` lives in `eslint-plugin-react`, which this
project does not install. There is a test for it now, built on the TypeScript compiler API (a regex
cannot match balanced braces inside attribute values). **If a style stops applying for no reason,
this is the first thing to check.**

**A guard was rewritten rather than satisfied.** "Tier letters stay out of the item quality palette"
asserted `r === g === b`, which was the old palette's *definition* of neutral rather than the
requirement — every neutral now carries a deliberate hue bias. It measures saturation now, bounded at
0.20, and also asserts the quality colours stay clear of that bound so the check cannot quietly stop
meaning anything.

### How the artwork got in, because it is not obvious

The owner's images were **attachments on the conversation, not files on disk**. Claude Code stores
those as base64 in the session transcript at
`~/.claude/projects/<project>/<session>.jsonl`. A streaming extractor pulls them out; the scratchpad
copy is `extract.mjs`.

**Images from one message come back in reverse order.** The walker pops a stack. Checking two panels
against what they actually depict — rather than trusting position — is the only reason Kael'thas is
not sitting behind Karazhan. **Always verify visually before placing.**

Image cropping and format conversion is done in a **Playwright browser canvas**, not with `sharp`.
Cropping a JPEG means decoding it; `sharp` is a native dependency with a build step, added to a
project with no image pipeline, for a job that runs once. Playwright is already a devDependency.
Pass bytes as a **data URL** — a `file://` image on `about:blank` is refused as cross-origin and
taints the canvas so `toDataURL` throws. `tools/ingest/split-raid-art.mjs` does this for a 3-over-2
sheet and is the reusable version.

Scrims were **tuned against the real images, not guessed**. The front door started at 0.70→0.86 and
turned the battle scene into a dark smudge, which is worse than no image. It is 0.42→0.66 now. The
raid plate carries a heavier wash of its own because a raid's art cannot be relied on to be dark
where the text lands — Karazhan's moon and Tempest Keep's violet both sit exactly there.

### Open, in the order it was left

*(Superseded — the current list is at the top of this file. Kept for the reasoning, not the ranking.)*

1. ~~Five-design boards for the remaining tabs.~~ **Cold as of 2026-09-12.** Tier lists was chosen and
   then the owner redirected — "lets not implement the pictures on every tab" — and Raid Composition
   was rebuilt directly from Wowhead instead. Do not restart this without asking.
2. ~~Serpentshrine Cavern and Tempest Keep art is still ~690px.~~ **Closed 2026-09-11** — the cards
   were shrunk to fit the art rather than the art stretched to fit the cards, and those two files
   were resampled to 1180px offline. Still the smallest panels, and still the number that sets the
   card width. A genuine high-resolution pair would let the cap rise; nothing else would.
3. **A later batch of all five panels at ~455px was deliberately not used.** For three of the five it
   would be a downgrade from 1536x1024; for the other two it is the same source already placed. If
   someone "fixes" this by using them, the page gets worse.
4. **The professions step-through (board option E) was offered and not chosen** — B won. E remains a
   reasonable answer to "the page is nine screens tall" if that ever comes back.

### Suite behaviour worth knowing

264 tests, **~4.5 minutes when the machine is free** and ~5.5 under load. Three failure modes seen,
none a real defect:

- A second dev server running (the Browser pane preview) slows it badly and produces spurious
  `locator.click` timeouts. **Stop the preview before a full run** — on 2026-09-13 this produced a
  single image-guard failure that passed in isolation and passed again with the preview stopped.
- A browser crash mid-run reports a *contiguous block* of failures with `browserContext.newPage`
  timeouts and "browser has been closed". Those are lifecycle errors, not assertion errors. Re-run
  the named tests in isolation before believing them.
- Any test that walks a page for lazy images needs the page scrolled first; "not loaded yet" and
  "failed to load" are different states and only one is a defect.

---

## Start here (2026-09-11, the app looks like the game now)

**A complete retheme, replacing a design that was deliberately the opposite.** What was here was
monochrome and industrial — hairline rules, no gradients, system fonts, item quality as the only
colour in the interface. That was coherent and it is gone on purpose: this is a tool for a game with
a very specific look, and looking like the game is worth more here than looking like an instrument.

Panels are framed plates with a bevelled metal edge and corner brackets. Cinzel carries every heading
and both navs. The palette follows the character's faction.

### Three things survived the change, and they are the ones to not undo

| Kept | Why |
|---|---|
| Item quality is the only colour assigned to data the app didn't choose | Epic purple and rare blue carry meaning a player reads instantly. Every theme colour was picked to sit beside them without competing |
| Every ink clears WCAG AA on every ground | Measured before written, not after. The old file recorded a 3.88:1 failure; that lesson is why |
| No third-party request | Fonts are vendored, not fetched. This is what the old "system stacks on purpose" note was actually protecting |

### The faction is the theme, and it is only tokens

`data-faction` on `<html>`, driven from the character you already chose — see `useFactionTheme` in
`App.tsx`. Alliance is brass and steel with royal blue and gold; Horde is iron and blood. **No
selector below the token block knows which faction it is rendering**, which is what stops a retheme
becoming a second stylesheet. It has to be the root element rather than a wrapper: `:root` paints the
body background, and a Horde character on an Alliance-blue ground would show a warm panel on a cool
page in exactly the gap the app does not control.

### Two things that look like they could be simplified and cannot

**The metal frame sits inside each panel's border rather than replacing it.** The role accent lives
on `border-top` and a test asserts its colour there. A `border-image` would leave `border-top-color`
computing correctly while the gradient painted over it — the test would pass and the accent would be
invisible, which is worse than either failing outright.

**Only the three entry grids are framed.** The landing page's five sections, the raid picker's five
raids and the professions grid's thirteen are all doors you click to go somewhere. If every card in
the app had a bevel it would stop meaning "this is a door", and the app has a lot of cards that are
not doors.

### One guard was rewritten rather than satisfied

"Tier letters stay out of the item quality palette" asserted `r === g === b`. That was the old
palette's *definition* of neutral rather than the requirement — every neutral now carries a
deliberate hue bias, cool for Alliance and warm for Horde, which is what makes brass read as metal
rather than as yellow. `--text` at rgb(205, 210, 214) is nine points of spread, unmistakably grey,
and failed exact equality.

The replacement measures saturation, bounded at 0.20. The four quality colours measure 0.79 to 1.00
and the app's most saturated neutral is 0.14, so the gap is not close — and the test now also asserts
the quality colours stay clear of that bound, so the check cannot quietly stop meaning anything.
Falsified by painting the tier letters Legendary orange.

### Incidental finds

- **Cinzel is a variable font** served by Google under three identical filenames. Shipping all three
  would have cost 52 KB for nothing; it is one file with a `font-weight: 400 700` range. 104 KB for
  four faces total.
- **`Inter` was never loaded.** The old stylesheet asked for it, no font file existed and no `<link>`
  fetched it, so every visitor saw their system sans rather than the typeface the design was written
  for. Nothing depended on it, so this was invisible.
- Two stale values: `#0a0a0a` was the *old* `--surface-0` hardcoded in two button rules, and
  `#fbbf24` was a second amber doing `--warn`'s job in two more.

### What the theme does not yet do

The item-quality colours for rare and epic come in under AA at 3.96:1 and 3.90:1 on the panel ground.
They did on the old palette too (3.89 and 3.84) — slightly better now — and they are Blizzard's
colours, not ours. Repainting them to pass a contrast check would break the one thing the whole
palette is built around, so they stay and this is the note saying the trade was deliberate.

---

## Start here (2026-09-11, the gathering pages became guides)

**The professions pages had a section per material and now have one per decision.** Eleven sections
for Mining, nineteen for Herbalism, and they overlapped — Tin runs 65-125 while Silver runs 75-125,
so two sections covered nearly the same window and a player standing at 80 had to work out which one
they were in. Gold had a block of its own, which is the clearest symptom: Gold Veins sit in Iron's
zones and you pick them up on the Iron lap, so a section to itself described a trip nobody takes.

Nine ranges for Mining, ten for Herbalism, seven for Skinning, six for Fishing. Each owns a skill
window, the zones worth riding in it, and every node that window unlocks.

### The one structural decision worth keeping

**Which nodes a range covers is derived from `requiredSkill`; only the tab *order* is authored.**

| Question | Decided by | Why |
|---|---|---|
| Which nodes are in this range | `requiredSkill`, from the ingest | A range cannot offer an ore you cannot mine yet, and a re-ingest re-files it |
| Which zones earn a tab | Spawn counts, ≥15% of the busiest | A merged range drags in noise — 7 Nightmare Vine spawns against 189 |
| What order the tabs go in | **Written down** | Silver's busiest zones are level 30-40; a player mining Silver is level 20 |

That third row is the one that will look like a bug to the next person. Sorting the nav by spawn
count is the obvious "fix" and it hands a level 20 player Arathi Highlands. There is a guard, and
its failure message says so.

### Two live bugs fell out of the rewrite

**`routesForMaterials` resolved each name with `find`.** Two ingested nodes share a material name and
differ only by requirement — Small Thorium Vein at 245 against Rich Thorium at 275, Adamantite at 325
against Rich Adamantite at 350 — so first-match-wins made the rich variants' coordinates unreachable
from anywhere in the app. Four of the nine mining ranges draw from them. `routesForNodes` takes the
skill as half the key. Same lesson as the display-label join that cost 28 maps: **a name is not a
key.**

**Cooking, First Aid and Fishing claimed the trainer breakpoints.** All three gate Expert on a book,
Artisan on a quest at skill 225 and character level 35, and Master on a second book at 300 — none of
it a trainer visit, and none of it the 200/275 the trainer professions use. Cooking had no override
at all and told players to visit a city trainer for two tiers no trainer teaches; First Aid's own
wording read "requires level 35 and skill 225" beside a number that said 200. It survived because the
tier table was five identical-looking rows at the top of a page. The new summary table prints the
gate as a sentence, which is where a wrong number starts sending somebody to Stormwind for a quest in
Gadgetzan.

### What was checked, and what did not move

All thirteen ore and thirty-two herb skill requirements from icy-veins.com and warcrafttavern.com
agree with each other **and** with the `requiredSkill` this repo read off Wowhead during the node
ingest — 45 of 45, nothing to correct. One web-search summary put Fel Iron at 275; three detailed
sources and the ingest say 300, so the summary is wrong. Recorded in `gatheringGuides.ts` because "I
checked and nothing moved" is a result, and the next person should be able to see it was done.

One name *was* wrong and the ingest caught it: **Zangarmarsh Sporefish is not an item.** The school is
a Sporefish School; the fish is `Zangarian Sporefish`. The icon ingest had been printing "1 missing"
and nobody was reading the line. Its count is an assertion now.

### Deleted rather than kept alongside

`sampleGatheringMaterials.ts`, `MaterialFarmSpot`, `materialFarming`, `supplementaryNodes`,
`routesForMaterials` and `mappableMaterials` are all gone. Two models of one fact is how the
display-label join bug survived as long as it did.

`supplementaryNodes` is the interesting one. It existed to place five herbs — Arthas' Tears,
Firebloom, Flame Cap, Grave Moss, Purple Lotus — that had full coordinates and no row naming them.
Deriving a range's contents from `requiredSkill` makes that orphan **impossible to create** rather
than merely caught, so the patch goes with the problem it patched.

### The crafting pages got the spine too

Same summary table, derived from the computed steps, and the same containment rule for trainer
stops — `milestonesWithin` is shared, so four placements across two page types cannot disagree.
That matters more on the crafting side than the gathering one: crafting step boundaries are
*computed* rather than hand-written and asserted to tile, so a milestone falling down a gap between
two steps is a live possibility rather than a theoretical one. The test covers all nine paths.

Blacksmithing's table is thirty-three rows against Mining's nine, because a crafting step is a recipe
rather than a skill window. That is still the right shape — a row you scan past costs nothing, a card
you scroll past costs a screen.

### Still open here

Crafting 1-300 is nine placeholder rows — unchanged by this work, which added a table above them
rather than itemising them. The ingest keeps each node's three busiest zones, so standard advice like Thousand Needles for
125-175 mining has no map; the page now names those zones under the tabs rather than staying silent,
which is the honest version of the same limitation rather than a fix for it.

---

## Start here (2026-09-10, the sweep reached the code comments)

**Four more stale counts, this time inside `src/`.** Three were written days earlier by the very work
that moved the data underneath them.

| Comment | Said | Actually |
|---|---|---|
| `sampleItems.ts` flagged entries matching an ingest | 119 of 120 | **all 120** |
| `itemTypes.ts` flagged items with sourced stats | 141 of 142 | **all 142** |
| `icons.ts` mapping | 4,740 → 1,238 | **4,779 → 1,245** |
| `BisPanel.tsx` slot groups | 288 of 398 | **281 of 402** |

The first two moved together for one reason: deleting 23 invented items and sourcing Blessed Book of
Nagrand removed the last entry that had unverified stats, so both "all but one" phrasings became
"all". The icon mapping moved when crafting artwork was fetched.

**A stale comment is worse than a stale document line**, because a comment is read by whoever is
editing that code, at the moment they are deciding what it does.

### One of the four is deliberately not guarded

`BisPanel`'s figures justify a **UI default** — how many entries a slot shows before it needs opening
— rather than stating something the app's correctness rests on. Pinning it would fail the suite for a
change that misleads nobody, and **a guard that fires on harmless drift teaches people to disable
it.** It is corrected and left unpinned, on purpose.

### The scan, so nobody repeats it

146 numeric claims sit in `src` comments. Almost all are **game constants** — 25 energy, 73 boss
level, 30% haste — which do not rot, because the game does not change. The ones that rot are counts
*of this repo's own data*, and there are far fewer of them. That is the filter worth applying if this
is ever swept again: is the number a fact about TBC, or a fact about us?

### Two measurement errors caught before they reached the docs

Both were mine, and both produced plausible numbers:

- Counting flagged curated entries that "match an ingested row" by `wowItemId` alone gave **23 of
  120**, which looked like a catastrophe. The merge also falls back to slug matching, so the real
  figure is 120 of 120. Measuring what was easy to measure rather than what the sentence claimed.
- The multi-ability count earlier the same day, corrected in the entry below.

**Both were caught by reading the code that produces the number, not by the number looking wrong.**
23 of 120 looked exactly as alarming as a real finding would.

---

## Start here (2026-09-10, the limitations page was underselling the app)

**Two bullets in `knownlimitations` were false, and both understated what the estimate does.**

| Bullet said | Measured |
|---|---|
| Multi-ability covers "only Fury and Arms Warrior" | **5 specs of 27** — the two warriors, Affliction, Shadow, Destruction |
| One weapon carries Feral Attack Power | **26 weapons**, 285 to 1,459 |

The Feral spread reaches the stat rail: swapping the lowest for the highest moves a Feral druid's
attack power by **1,079**. So Feral weapon comparisons differentiate properly, and the real remaining
gap is narrower — a weapon *without* the stat still looks like one that has none.

### The first correction to that first row was itself wrong, which is the part worth reading

It was corrected to **"15 of 20 DPS specs"** before being corrected again to 5 of 27. The 15 came from
counting **damage sources** rather than rotational abilities — a hunter's pet, a rogue's poison, a
paladin's seal and Enhancement's Windfury all add a source, and none of them is a button a rotation
presses. The sentence said "rotations"; the measurement answered a different question and happened to
produce a larger number.

**`featureFlags.ts` had the right figure the whole time** — "Rotations cover 5 specs of 27" — because
that file pins every numeric claim it makes to an assertion, by its own stated policy after being
wrong twice. The file with the discipline was right; the file without it was wrong in both directions
within an hour.

**Widening a definition to make a number bigger is the same failure as letting it go stale**, and it
is harder to catch: the number is defensible, the sentence is not, and nothing about the arithmetic
looks wrong. The guard row now counts entries in `sampleSignatureAbilities` per spec, which is what
`resolveRotation` actually presses.

### A limitations file rots faster than any other, and structurally

Everything else here describes something that exists, and a thing that exists tends to break loudly
when it changes. **A limitation is a claim about absence, and nothing fails when an absence quietly
fills in.** Both bullets had been false for weeks against a fully green suite. That file is now in the
doc guard alongside README and ROADMAP, and it is the one that needed it most.

The two guard rows are measured **end to end rather than from the data files** — the multi-ability
count runs a real simulation per DPS spec and counts non-white damage sources. A claim about what the
estimate does has to be checked against the estimate, not against the ability list feeding it.

### One claim held, and checking it was the point

"Rage-costed abilities with no cooldown are still excluded" is correct. Heroic Strike sits in both
warriors' ability data and contributes **zero DPS** — the exclusion working, not a gap. Worth stating
because the data alone looks like the opposite: the ability is right there in the list.

### And a measurement bug caught before it reached the docs

The first sweep counted specials with `source.label`; the field is `source.name`. Every row came back
`undefined`, the white-damage filter matched nothing, and every count was inflated by one. It happened
to reach the same 15 — the threshold was `> 1` and one extra row rarely crosses it — so a wrong probe
produced a right answer, which is the most dangerous kind.

**Checking the field name against a printed row is what caught it**, not the plausibility of the
result. A number that looks reasonable is not evidence the measurement was reasonable.

---

## Start here (2026-09-10, the hand-written numbers now defend themselves)

**Four figures in README and ROADMAP had gone stale, and three of them this week's own commits made
stale.** Fetching crafting icons moved the icon count; deleting 23 invented items moved the catalogue
size. Neither commit touched the sentence quoting it.

| Claim | Said | Actually |
|---|---|---|
| Vendored icons | 1,713 files, 3.0 MB | **1,963 files, 3.4 MB** |
| BiS ranked entries | 1,428 | **1,427** |
| Catalogue size | 4,554 | **4,531** |
| Items with a real WoW id | 99.5% | **100%** |

The last one moved in the good direction: the invented entries were most of what lacked an id, so
deleting them took the share to 100%.

**Six other checkable figures were correct** — 2,079 recipes, 45 nodes, 14,091 coordinates, 41 zone
maps, 212 gems, 91 enchants. This is not a document full of lies; it is a document where a number
drifts every time the data behind it moves and nothing says so.

### The fix is a guard, not a correction

Correcting four numbers buys nothing — they rot again on the next ingest. Each figure is now tied to
the measurement it claims, and **adding a number to README or ROADMAP means adding a row to that
test**. That cost is deliberate: writing a figure into prose should carry the cost of keeping it true.

**Generated documents need none of this**, which is why nothing from `brain/` is in the list. Roadmap
Board derives its counts from the data already, and deriving beats asserting — the guard exists only
for the two documents a human types.

Two details that make it usable rather than annoying:

- **Whitespace is normalised before matching.** Prose gets reflowed constantly, and a multi-line
  pattern that breaks when a sentence crosses a line break would fail for a change that altered no
  claim. A claim should depend on its words, not on where the paragraph wrapped.
- **A missing match fails as loudly as a wrong number.** The row and the sentence are meant to move
  together; if one was edited alone the guard has stopped guarding, and silently passing is the worst
  thing it could do.

### And a misreading worth not repeating

Playwright prints `Received + 3` for a one-element array — that is the **line count of the diff**
(`Array [`, the entry, `]`), not three failures. Two falsification runs were read as "three claims are
broken" before isolating it to one. When an assertion diff reports a count, check whether it is
counting failures or counting lines.

---

## Start here (2026-09-06, the suite runs in under four minutes)

**232 tests, 232.7 seconds, slowest test 5.9s.** It was ~9 minutes with a three-minute silence in the
middle, and the fix was one test.

### The assertion machinery was the runtime

"No spec can equip an unobtainable item" sweeps 27 specs across every slot, which reaches **65,566
gear options**, and called `expect` on each. Measured: the domain work underneath runs in **115ms**,
and each `expect` costs about **2.5ms**. So 99.9% of that test was Playwright building matcher
context for assertions that all passed.

Collecting the violations into an array and asserting once takes it to **4.5 seconds**. It checks
nothing less closely and is better when it fires, naming every offender rather than stopping at the
first.

**A scan for the same shape found no second instance** — the distribution is flat now, so this was one
test rather than a habit. Worth knowing before anyone goes looking for more of them.

### The speedup was verified by breaking it

A faster test that stops catching the bug is worth less than the slow one, and nothing about a green
run tells you which you have. So `isObtainable` was stubbed to return `true`, the rewritten test was
confirmed to **fail**, and the stub was reverted. That is the check that makes the rewrite safe to
believe.

### And it retired a warning in this file

The 2026-09-04 entry told the next person that three minutes of silence is normal and to expect a
nine-minute suite. Both were true and are now false, so that paragraph is struck through rather than
left to mislead. What survives is the part that still holds: **a node process burning CPU steadily is
alive**, whatever the reporter shows, and that is what to check before killing a run.

---

## Start here (2026-09-06, the cost metric can tell buying from farming)

**The known limitation printed on the crafting pages is half fixed, and the half that is left is
stated more precisely.** The metric counted one Coarse Thread — ten copper, infinite at a vendor — as
equal to one Primal Might. 42 reagents are now known to be vendor staples, excluded from the count
that chooses a recipe, and priced separately at a figure that is a game constant rather than a market.

### Three obvious discriminators, all wrong, all wrong the same way

Tested against known items before anything was built:

| Signal | Fires wrongly on |
|---|---|
| "sold by NPCs" in the page description | Linen Cloth, Peacebloom |
| `buyprice > 0` | those, plus Mote of Air at 16s |
| `source` **contains** 5 | those again |

Every one is true of anything a vendor stocks *at all*, including three-at-a-time limited stock. The
rule that holds is **`source === [5]` exactly** — a vendor is the only source, which is what makes
supply unlimited and price fixed. Confirmed in both directions: 1 is crafted and 2 is dropped, so
every farmed reagent carries a 1 or a 2 and an exact `[5]` is unambiguous.

The 42 it finds are threads, dyes, vials, flux, spices, parchment, wood stock — every classic
reagent-vendor staple and nothing else.

**And `buyprice` on those is a real number this repo is allowed to keep.** Coarse Thread is ten copper
on every realm forever. `avgbuyout` sits in the same payload and is ignored: it is realm-specific and
weekly, exactly the kind of plausible unverifiable figure this project removes rather than adds.

### Copper breaks ties and never joins the total

There is no honest exchange rate between a copper and a unit of farming effort, so vendor cost cannot
be added to an item count. It orders recipes that tie on farmed cost, and each step carries its own
vendor bill for the page to show. **What is still not modelled is now narrower and said plainly**: ten
Netherweave Cloth against two Primal Might are still counted alike, because pricing *that* needs
auction data.

### Discounting vendor mats had one degenerate consequence

**Basic Campfire consumes one vendor-bought Simple Wood and produces nothing.** With vendor reagents
free, its farmed cost was zero, so it beat every real recipe and took 42 skill points — the Cooking
path read *"make 217 campfires for 82 gold"*. True, useless, and completely confident.

A path headed "what to craft" should name things you end up holding, so a recipe that creates nothing
is no longer eligible — **except in Enchanting**, the one TBC profession whose product is not an item.
Excluding enchants there would leave an enchanter unable to level at all. The carve-out is one named
profession with the reason attached, and a test asserts both halves.

**The general shape is worth keeping: making one cost free exposes everything that was only ever
winning because it was expensive.** Zero is not a small number, it is a different kind of number.

### The paths moved, and one of them agrees with the guide

Six of nine professions changed recipe choices. Tailoring independently arrived at **Reinforced Linen
Cape for 70-75**, which is the item the reference guide uses at 67-75 — reached from reagent counts
and colour breakpoints rather than by copying it.

---

## Start here (2026-09-05, the last two roadmap gaps were both non-gaps)

**BiS depth is closed, and closing it took a measurement rather than any data work.** That makes two
in a row: item-catalogue verification the same afternoon, and this.

### 37 thin slots, none of them thin because of us

402 ranked slots across 27 specs, 37 offering a single item. The roadmap listed that as remaining
work. It is not:

| Qualifier on the lone entry | count |
|---|---|
| `BiS` | 31 |
| `Best` | 3 |
| `Best OH` | 2 |
| `Best OH - Personal DPS` | 1 |

**Every one is a settled recommendation.** Not one says "Best Until Tier 5" or "Optional" — the
qualifiers that would mean the guide had more to give and the ingest lost it. Wowhead simply has one
answer for those slots.

**A count alone could not have told the difference**, which is the reason this sat on the board for
weeks looking like work. "37 slots have one option" reads identically whether the source is
definitive or the ingest is truncated, and only the qualifier separates them.

### The guard is the useful artefact

A test now asserts the distinction rather than the count: **a lone entry may never be provisional**,
and more generally an entry calling itself a stopgap must have a better-ranked sibling to be a
stopgap *for*. Eleven entries say "…Until…" today and all eleven do.

That fires if a future ingest truncates a slot, which is the failure the old prose was worried about
and could not detect.

### What is actually left

Nothing on the roadmap that is not simulation work the owner deprioritised on 2026-09-01, plus tank
scoring, which is out of scope for a DPS planner. The crafting-path cost metric is the one open
question, and it is **not** a coding task: it counts reagent items rather than gold, the obvious fix
would mean baking in realm-specific auction prices that are neither facts nor stable, and the
defensible version — weighting vendor-buyable reagents near zero — needs a vendor-availability ingest
of roughly 300 items. Whether the paths *feel* right is a judgement only someone who has levelled the
profession can make.

---

## Start here (2026-09-05, the invented gear is gone)

**23 items with made-up stats were deleted from the catalogue, and the last real one was sourced.**
They were the Phase 1 prototype starter set — one placeholder per gear slot, still equippable years
later: Girdle of Testing, Cloak of Practice, Prototype Adventurer Helm, Orb of Prototype Power.

| | before | after |
|---|---|---|
| catalogue items | 4,554 | **4,531** |
| curated entries with no ingested match | 28 | **5** |
| items with invented stats | 26 | **2** |
| items with invented stats a player can reach | 24 | **0** |

The two that remain are `No Relic Recommended` and `No Ranged Weapon Recommended` — the "None"
options for slots a class cannot fill. They carry no stats because they represent an empty slot, not
because anyone guessed.

### Deleting data needs the checks done first, and they were

Nothing referenced them: **zero** BiS entries, **zero** raid-loot rows. The justification in
`itemCatalogue.ts` — kept "so existing BiS and raid-loot references keep resolving" — had expired
when the Wowhead ingest replaced the hand-written rankings, and nothing noticed. The default loadout
used none of them, and removing them left **no visible slot empty**.

That last check mattered more than it looked. Removing them empties fifteen *slot/spec* combinations
— every one of them the Relic slot for Hunter, Mage, Priest and Rogue, classes with no relic in TBC.
`getVisibleGearSlotsForSpec` hides that slot for exactly those classes, so nothing user-facing broke,
but the raw count would have read as fifteen regressions to anyone checking without it.

### Blessed Book of Nagrand was real the whole time

It carried a genuine item id, 25644, and sat between 25643 and 25645 — **both already in the
supplement's list**. So it was an off-by-one gap rather than a missing item. Adding it gives ilvl 103
and an empty stat block, which is correct: it is a Libram, and TBC relics carry spell-specific
bonuses rather than stats. Its two neighbours are the same.

### Three more tests were using the invented gear as fixtures

The suite came back **226 passed, 3 failed**, all of them equipping a deleted placeholder: a caster
robe and staff, healer gloves, a tank chest. Repointed at real Phase 2 items chosen to suit the role
each test asserts — spell power under a caster sim, healing power under a healing enchant, 1,825
armour under a tank assertion.

There is precedent in the file for exactly this: a comment records that Shield of Rehearsal was
removed as fictional and replaced with Aldori Legacy Defender, because "a test asserting real block
mechanics must rest on an item that exists". Same reasoning, four more fixtures.

**One of them found another invented number.** The crafting-detail test asserted 350 skill and 4x
Spellcloth, read off the invented Spellfire Training Robe. The real Spellfire recipes are **375 skill
and 2x Spellcloth**, which is what it asserts now against the genuine Spellfire Gloves. The test was
green for as long as it checked fabricated data against itself.

### Two tests had to change, and one of them was asserting the bug

The disclosure guard from earlier the same day asserted that estimated-stat items stay *selectable*,
so the warning stays reachable. With the invented items deleted there are none to select, and the
right assertion inverts: **no item a player can reach has invented stats.** That is a stronger claim
than the one it replaced.

The other is worth flagging as a habit to avoid. A test asserted "more than ten items have invented
stats and no provenance flag", which was written to capture the size of the bug and therefore
**asserted the bug's continued existence**. Deleting the placeholders failed it. It now asserts the
property that actually matters — that neither flag implies the other — without depending on how many
of either exist.

---

## Start here (2026-09-05, the app was vouching for numbers it invented)

**25 items with made-up stats were being reported to the player as "sourced".** Found while checking
whether the roadmap's "120 items still need verification" was a real gap or a stale claim. It was
neither.

### One flag was answering two questions

`itemCatalogue.ts` takes everything mechanical from the ingest and layers the curated entry's
provenance on top, `needsVerification` among it via `PROVENANCE_FIELDS`. So the flag means **"we are
not sure where this drops"** — and says nothing at all about the stats.

`findUpgrades.ts` read it as "the stats are estimated" when labelling a comparison `sourced`,
`estimated` or `skewed`. That is wrong in both directions at once:

| | count | consequence |
|---|---|---|
| Flagged, stats fully ingested | **141** | over-warns; trains a reader to ignore the warning |
| Stats invented, no flag at all | **25** | **the app vouches for data it made up** |

The second row is the one that matters. Those 25 are `unmatchedCurated` rows — entries the
catalogue's own comment calls *"the least trustworthy entries in the project (the audit found
invented names and at least one item that does not exist)"* — kept only so BiS and raid-loot
references keep resolving. They carry no provenance flag, so nothing marked them, and several have no
item level at all: Prototype Adventurer Helm, Cloak of Practice, Spellfire Training Robe.

### The fix is a second field, not a wider one

`statsEstimated` is set at merge time on exactly the entries that reached the catalogue with no
ingested counterpart — 26 of 4,554. `findUpgrades` reads that instead, and `ItemPopup` now makes two
separate admissions: *"These stats are unverified"* and *"Drop source/rank needs verification"*.

**Keeping them separate is the finding, so a test asserts they stay independent**: an item with
ingested stats is never marked estimated however unsure its drop data is, and the two populations
overlap in exactly one row. Merging them back would put the bug straight back.

### The test that caught the fix was itself watching the wrong thing

**228 passed, one failed** — the guard asserting the upgrade finder's estimated-data disclosure is
"still reachable rather than quietly dead". It swept every spec's default gear and required that some
candidate came back not `sourced`. With the signal corrected it went to zero.

**That is the classification working, and the test could not tell.** The 26 estimated-stat entries are
placeholder rows with no item level, so they never beat real gear and never reach a candidate list —
while the old signal fired on 142 items including 141 with sourced stats, which is why a sweep found
one easily. The test was asserting an incidental property of the catalogue, not the mechanism.

It drives the mechanism now: equip an item whose stats are estimated, and every sourced upgrade off
it must come back `skewed`. It also asserts those items stay *selectable*, since the picker is where
the disclosure actually earns its keep — a player can equip one, and the popup is what tells them the
numbers are invented. A future filter hiding them would now fail here rather than making the warning
quietly unreachable.

**Worth generalising: a test that waits for a condition to occur naturally will pass for the wrong
reason and fail for the wrong reason.** This one passed for years because a broken signal was noisy
enough to trip it.

### And the roadmap item that started this was wrong in a third way

`Roadmap Board` says *"120 of 226 items still carry needsVerification, so 106 are now sourced against
real tooltips"*, implying 120 items have unverified stats. Measured: **one** did. The other 141
flagged items have ingested stats and unconfirmed drop data. The real gap was never the one written
down, and it is a quarter the size — 26 items rather than 120.

---

## Start here (2026-09-05, the shopping list goes all the way down)

**A quarter of every crafting step's reagents were things the same profession makes**, and the list
stopped at them. "39 Bolt of Linen Cloth" is a true reagent and a useless shopping list, because
nobody farms bolts — it is 78 Linen Cloth. 97 of 380 step reagents now carry that second number,
flattened past however many levels to what the profession cannot craft.

**Offered, never substituted.** The reagent keeps its own quantity and the expansion sits under it as
"if you craft it". That distinction is the whole design, and the reason is in the next section.

### Two failures, and both produced output that looked fine

**The recursion returned a record and the caller iterated it as a list.** Loud, immediate, fixed in a
minute — the cheap kind.

**The expensive kind: expanding things that should not be expanded.** Alchemy's transmutes form a
genuine ring — Earth to Life and Life to Earth both exist — and the first version walked straight
into it. The cycle guard stopped infinite recursion but then emitted the blocked material as its own
leaf, so the list read **"31 Essence of Earth ← 31 Essence of Earth"**. Dropping self-referential
chains fixed that and was still not enough: with one recipe in the ring blocked, **the next one
answered instead**, giving "23 Essence of Earth ← 23 Essence of Water". True, and useless — both are
world drops of the same tier, so the expansion reduces nothing and reads as advice to go transmute.

The rule that actually holds: **a transmute is a lateral swap, not an intermediate craft.** There are
25 of them and Blizzard names every one "Transmute: X to Y", which is a fact in the data rather than
a guess about item tiers. They never source an expansion now, and a test pins it.

**The general shape is worth keeping**: a guard against infinite recursion is not a guard against
meaningless output. The first fix made the loop terminate; it took a second look to notice that
terminating on nonsense is still nonsense.

### Depth earns its keep, on a case that is not obvious

**Dark Leather Gloves genuinely consumes Fine Leather Gloves** — an upgrade recipe that eats the
lower-tier item. So the expansion runs gloves → leather → scraps and lands on **312 Ruined Leather
Scraps, 26 Light Hide, 26 Salt, 52 Coarse Thread**. A single-level version would have stopped at "26
Fine Leather Gloves" and helped nobody.

The arithmetic is pinned on a case anyone can check: Bolt of Linen Cloth is two Linen Cloth, so 39
bolts is 78 cloth — the same 1:2 ratio published guides quote, arrived at from the reagent list
rather than copied from them.

---

## Start here (2026-09-04, the maps have the game's own art under them)

**41 zone maps vendored, every spawn plotted on them, and the route snapped onto real nodes.** The
farming maps were bare density squares because this repo treated Blizzard's zone art as
un-vendorable. The owner lifted that on 2026-09-04; Blizzard's Game Content Usage Rules permit a
non-commercial fan project to use game assets with attribution, and the attribution ships on every
map and in `zoneMaps.json`.

### The old constraint is why the new version was a day's work rather than a rewrite

The bare square was built on **percentages of each zone's own extent**, because that was the only
frame available without a map. Wowhead's zone art covers exactly that space. So the art went
underneath with **no transform, no calibration and no per-zone fudge factor** — an ingest and a CSS
layer.

That is the reusable lesson and it is in the Decision Log: *when you cannot have the thing, build in
the units the thing would have used.* A workaround that stays in the real coordinate system is one
you can delete later; one that invents its own frame is a fork you maintain forever.

### Three things that would each have put every dot in the wrong place

- **The maps are not square.** 772x515 or 772x579, two aspect ratios across 41 zones. The frame takes
  its shape from the JPEG's own header, read by walking to the SOF marker rather than pulling in an
  image library for two numbers. A square frame with `object-fit: cover` would have cropped the art
  out from under coordinates that address the whole image — every dot subtly, invisibly wrong.
- **`preserveAspectRatio="none"`** on the overlay, because the two axes are independent percentages.
  An SVG defending its own 1:1 would drift further off true the wider the zone.
- **Stops were grid-cell centres, which are coordinates rather than places.** A cell centre is the
  average of a cluster and on a real map can sit in a lake or inside a wall. `snapToSpawns` moves each
  stop onto the nearest actual spawn, then 2-opt runs again because moving the stops changes which
  order is shortest. Invisible on a bare square; obvious the moment there is terrain underneath.

### And one thing that was drawn correctly and could not be followed

The route line took the profession accent, a muted green, and the spawn dots were pale green. Over
forest-and-parchment artwork **the route disappeared into its own nodes** — drawn right, unusable,
which is the same failure as not drawing it. The line and its stops are cyan now, chosen because
nothing in a WoW zone map is cyan: that palette is earth, forest and water, and the route has to beat
all three. The repo's rule that saturated colour belongs to item quality binds where item quality is
on screen, and on a profession map none is.

The spawn dots went smaller and more transparent in the same pass. They are the background layer —
they describe the farmable shape, and the route has to be readable over them.

### The art was dimmed on an assumption, and the measurement said the opposite

The first pass filtered the maps to **55% brightness**, on the reasoning that Blizzard's zone art is
parchment-bright and would drown the overlay. The Barrens came out a black square with dots on it.

Measured across all 41 vendored maps, mean luma runs **80 to 112 out of 255, median 92** — they are
uniformly *dark* already, which is why they work as a background at all. The assumption was backwards
and multiplying by 0.55 took the darkest to about 50.

**The narrow spread is the reusable part.** 32 points of variation across every zone in the game
means one filter genuinely serves all of them, and the per-zone normalisation that looked necessary
is not. It is now `brightness(1.15)`, which puts the median near 106 and the darkest near 92:
terrain, roads and zone labels readable, still well below the cyan route.

### Alterac Mountains has no map, and that is recorded rather than patched

Area 36 is a 404 at Wowhead's CDN at every size, while Alterac Valley next door is fine. So Wintersbite
keeps the bare density square, which makes the pre-2026-09-04 rendering a **live fallback rather than
dead code**. It is named in `zoneMaps.json` under `withoutArt` rather than counted, so a second such
zone is a visible change instead of a background that quietly stops appearing.

---

## Start here (2026-09-02, the Professions tab is a book rather than a wall)

**Pick a profession, get its own page.** The tab was a thirteen-card picker with the whole selected
profession printed underneath it — a tier table, nineteen farm rows and up to thirty maps, all
competing with the choice of profession. It is now an entry grid of icon-and-name cards that opens
one page per profession, laid out the way a levelling guide actually reads: a skill range, what you
gather or craft in it, and the trainer visit that gates the next one.

### The bug this found, which is the fourth instance of a rule this repo wrote down itself

**28 of 43 ingested node materials never reached the screen**, and the data had been right the whole
time. `ProfessionsPanel` joined a route to a row with `node.material === spot.material` — exact string
equality against a *display label*:

```
"Liferoot / Fadeleaf / Goldthorn"          -> matched nothing (all three had full coordinates)
"Thorium Ore (incl. Rich Thorium Vein…)"   -> matched nothing (Thorium Ore had full coordinates)
```

Eight of Herbalism's nineteen rows and two of Mining's eleven silently drew nothing, so **the entire
1-300 herb progression was mapless on screen** in the same session that shipped 14,091 coordinates.

| | Before | After |
|---|---|---|
| Farm rows drawing a map | 15 | **25** |
| Zone maps reachable | 29 | **90** |
| Node materials reached | 15 / 43 | **38 / 43** |

**Every profession test passed throughout, and that is the part worth keeping.** They asserted the
*data* — 45 nodes, no crates, sampling preserves zone width — and not one asserted that a node
reaches a surface. That is precisely "data wired to nothing", which the Decision Log names as this
project's signature failure and lists three prior instances of. This is the fourth, and it landed in
the same commit that wrote the rule down. There is now a reachability test, and the declared-gap list
in it is named rather than counted so adding a gap fails rather than losing a map.

The fix is `MaterialFarmSpot.materials` — the individual names, listed explicitly rather than parsed
out of the label at render time. A split on "/" would have worked until a label contained one for
another reason.

### What each page carries now

- **A skill range is the unit**, because it is what a player matches against their own skill bar.
- **Zones are tabs, not stacked maps.** A 1-100 range spans six starting zones; six near-identical
  squares in a column is the same information at six times the height.
- **One map per range, merging every material in it.** At 1-100 you are picking Peacebloom,
  Silverleaf *and* Earthroot on the same lap of Durotar, so that is one loop over three merged clouds
  rather than three pictures of the same ride. The caption names which herbs the zone actually
  carries and how many of each — 352 spawns, 31 stops, Silverleaf (150) · Peacebloom (117) ·
  Earthroot (85).
- **The tier table is gone and its content is not.** `trainingMilestones` turns it into markers
  placed in the progression at the skill where the bar stops moving — "Train Expert at skill 125".
  The field it reads is `minSkillToTrainNext`, whose name reads backwards from what it holds: on
  Expert it is 125, the skill Expert becomes *trainable* at, not where Expert ends. Reading
  `skillRange[0]` would have told a player to train at 150, fifty points after they got stuck.
- **Crafting steps keep their shape** — `300-325 · 496x Bolt of Netherweave · 2,976 Netherweave
  Cloth` — which the 300-375 data already had.

### Routes are 11.5% shorter, and that is 2-opt rather than a better heuristic

Nearest-neighbour leaves crossings, and a crossing is the one route error a player sees immediately:
it reads as "why am I riding back past where I just was". 2-opt reverses segments while that shortens
the loop. Measured across every real node cloud: **25,925 → 22,942**. Still a heuristic, still says so
on screen — the caption now reads "visits the busiest clusters nearest-first, then uncrosses itself —
a strong starting line rather than a proven optimum".

### Material icons, from a source already vendored

`materialIcons.json` joins material *name* to icon, because trade goods are not in the item catalogue
and never will be — nobody equips Peacebloom. It reads the same MIT-licensed wowsims CSV at the same
pinned commit as the item icons, so the two cannot describe different item sets. **69 of 73 resolve**;
the four that do not are recorded under `missing` rather than discovered later, and are cases where
the node and the item it yields are named differently (Netherdust Bush yields Netherdust Pollen).

### Three things this deliberately did not do — and all three were then done

Left open at the end of the UI rebuild, and closed in the same session. Recorded rather than deleted,
because the order matters: the shell existed first and the data landed into it, which is the
sequencing this repo's Decision Log argues for.

- ~~**Crafting 1-300 is nine placeholder rows.**~~ **Done.** All nine professions now carry a computed
  path from their first recipe to 375 — see the next section.
- ~~**Five ingested herbs are named by no farm row.**~~ **Done.** They attach to the range whose skill
  window unlocks them, each with its own map.
- ~~**Crafting materials get no icons.**~~ **Done.** The recipe ingest carries an icon per reagent, so
  they never needed the prose `keyMaterials` to be parsed at all.

### Two things that cost this session time, both worth not rediscovering

~~**A suite run goes silent for 2.8 minutes and it is not hung.**~~ **Fixed 2026-09-06 — the silence
is gone rather than explained.** "No spec can equip an unobtainable item" swept 65,566 gear options
calling `expect` on each; the assertion machinery was the whole runtime, since the domain work under
it runs in 115ms. Collecting the violations and asserting once took the test to **4.5 seconds** and
the suite from ~9 minutes to **under 4**, with the slowest remaining test at 5.9s.

The advice that outlives it: **a node process burning CPU steadily is alive**, whatever the reporter
is showing, and that is the thing to check before killing a run. This session killed a healthy one.

**Only Tirisfal Glades carries all three starter herbs.** Durotar has Peacebloom and neither of the
others. A new test asserted three herbs in Durotar, and the suite failed it — 222 passed, that one
did not, and the data was right. The merge is correctly selective per zone, which is a feature: a
zone tab shows what is actually there rather than what the range names. The assertion now covers both
directions, because the original could not have failed in the direction that mattered — a merge
wrongly claiming every herb in every zone would have passed it.

### The crafting path is computed, which is what makes it ours to publish

**2,079 recipes ingested, nine paths derived, and not one craft count copied.** The blocker was never
the data — it was that a levelling path *is* the guide, and transcribing wow-professions.com's is
exactly what `professionTypes.ts` has forbidden since it was written.

The way through is the same one the farming routes took: **go one level below the guide and derive
it.** Wowhead publishes, per recipe, what it consumes and the four skill points where it turns
orange, yellow, green and grey. Those are facts. The craft count is not published anywhere — every
guide quoting "102x Bolt of Linen Cloth" worked it out, and so does this.

| | |
|---|---|
| Model | chance = (grey − skill) / (grey − yellow) between yellow and grey, 1 below yellow |
| Craft count | the reciprocal summed across the range, rounded up |
| Recipe choice | fewest reagent **items** per skill point, trainer-taught preferred |

**The cost metric counts items, not gold, and the page says so.** This repo has no price data, and
inventing one would be inventing the answer. A path that saves ten Netherweave Cloth by spending two
Primal Might is worse than it looks here — that is a real limitation, printed above the steps rather
than buried.

**Two failures worth keeping, both of which produced plausible output.**

- **The wrong URL does not 404.** Cooking and First Aid live under `secondary-skills/`, not
  `professions/`, and Wowhead answers the wrong path with a generic listing capped at 1,000 rows —
  identical for both, full of Tailoring and Leatherworking. Filed by name alone, all 1,000 would have
  become Cooking recipes. The declared skill id rejected every one, which is the same discipline the
  node ingest uses when it declares the name Wowhead must return.
- **Dropping "noise" punched holes in the path.** The first coalescing pass discarded any step under
  five skill points. They were not noise: Tailoring claimed to run 1 to 375 while silently skipping
  74-75, 121-125 and 135, skill points where recipes were demonstrably available. **A fragmented path
  looks fragmented; a holed one looks finished.** Fragmentation is handled at the source now — the
  chosen recipe is sticky, so a rival must beat it by a real margin — and a contiguity check refuses
  to write a path with a hole. A test asserts the same thing.

**And a second test assumption the data corrected**, after Durotar earlier the same day: not every
profession starts at skill 1. Jewelcrafting's earliest recipe is Heavy Copper Ring at 5, and there is
nothing to make below it.

### Still open on the professions tab

- ~~**Intermediate crafts are named but not expanded.**~~ **Done 2026-09-05.** 97 of 380 step
  reagents now carry what they cost if you make them rather than buy them, flattened to what the
  profession cannot craft — see the 2026-09-05 entry at the top of this file.
- **The curated 300-375 rows survive only as notes.** Their editorial detail — which trainer, which
  vendor, "buy the other pattern on the same trip" — is attached to the computed step whose range it
  overlaps. Their skill ranges and craft counts are no longer rendered, so the two provenance stories
  no longer sit side by side claiming the same thing.

### And the owner's steer on sourcing, recorded

The two wow-professions.com guides are the **reference for shape, not the source for content**. The
repo's standing rule — routes linked, never copied — is unchanged, and the same move that made the
maps possible applies to the crafting half when it is filled in: take recipe materials and skill-up
colours as facts and *compute* the craft counts, rather than transcribing a published "102x Bolt of
Linen Cloth". The existing 300-375 rows describe themselves as transcribed, which is closer to that
line than the rest of the repo sits, and is worth revisiting when they are next touched.

---

## Start here (2026-09-02, the owner set the priority and it is not the simulator)

**The README was edited by the repo owner on 2026-09-01, and it is a scope decision this file was
contradicting.** `6c618fc` is the only commit since the Professions work, it touches the README and
nothing else, and it says the simulation rule model is **"not my top priority with this project"**
right now — that it gets implemented "later on into this planner", and that the target is **phase 2
of The Burning Crusade**, usable for phase 2 and beyond once the model works.

No code changed. What changed is which open item is next, and two sentences in this file said the
wrong thing about that:

- **"25 of 27 specs are still single-ability approximations, which is now the top of the queue"** —
  written 2026-08-21, true then, and since overruled by the owner. The count is still right; the
  queue position is not.
- **"Rotations are the biggest remaining gap"** — still true as a *modelling* gap and left standing
  as one. A modelling gap and the next piece of work are different claims, and this file had been
  using the first to assert the second.

Both are corrected in place below rather than deleted, because the reasoning that put rotations at
the top of the modelling queue is still the right reasoning *about rotations*. What it is not is a
statement about what to build next.

### "Phase 2" means the game's phase, not this roadmap's

Worth pinning before it gets misread, because the two numbers collide on the same word:

| Where | "Phase 2" means |
|---|---|
| `ROADMAP.md` | This project's second milestone — Gear, Gems, Enchants |
| `README.md`, the owner | **TBC content phase 2** — Serpentshrine Cavern and Tempest Keep |

They are unrelated numbering schemes. The BiS data has always targeted the *content* phase, so the
README is confirming the existing data target rather than moving it.

### Today's focus is the Professions tab and its logic

Stated by the owner at the top of this session, ahead of a walkthrough that has not happened yet —
two attempts to start the dev server were interrupted, and a third session died on a full context
window before the handoff edit landed. That edit is this section.

The tab is at its largest and has never been looked at by its owner in a browser: **45 nodes, 14,091
spawn coordinates, 29 route maps** (11 Herbalism, 18 Mining) across all 13 professions. Expect the
next work to come out of that walkthrough rather than out of this file's queue.

---

## Start here (2026-08-30, the Professions tab has farming routes)

**Every gathering node in the game, and a route drawn from where they actually spawn.** 45 nodes,
**14,091 real spawn coordinates**, covering the whole 1-375 climb rather than Outland alone.

### It is an ingest because the alternative was taking someone's work

`professionTypes.ts` has recorded since it was written that wow-professions.com's routes are
**"linked, never copied"** — they are that site's craft. That decision still stands, and this does not
touch it. Wowhead publishes the **spawn coordinates** of every gathering node as plain data, and a
loop computed from those points is our own work rather than theirs.

**And Blizzard's zone art cannot be vendored**, which turned out to be a design rather than a
limitation: coordinates are percentages of a zone's own extent, so plotting them on a bare square
reproduces the shape of the farmable region without reproducing the map. The node cloud *is* the
picture. A player who knows the zone recognises it instantly.

> **Superseded 2026-09-04 — the art is vendored now**, by the owner's decision, under Blizzard's Game
> Content Usage Rules with attribution on every map. The paragraph above is left standing because the
> groundwork it describes is exactly what made the overlay trivial: the percentage coordinate space it
> was built around is the space the zone art covers, so the maps went underneath with no transform,
> no calibration and no per-zone fudge. See the 2026-09-04 entry at the top of this file.

### How a route is computed

Spawns bucket into a **16x16 density grid**; cells at 35% or more of the busiest earn a stop;
nearest-neighbour orders them into a circuit. Felweed in Hellfire Peninsula: 245 spawns, 81 cells,
26 stops. Copper in the Barrens: 13 stops.

It is a heuristic and **the caption says so on screen**, not only in the source — "a starting line
rather than an optimal one". The optimum is a travelling-salesman problem nobody needs solved here.

Density is **opacity on one neutral**, and the route takes the profession accent the card already
carries. A red-to-green heat ramp would break the one rule this design is built on: item quality owns
saturated colour and nothing competes with it.

### Only two professions have maps, and that is the game rather than a gap

**Herbalism (11 maps) and Mining (18)** are the professions with world nodes. Skinning comes off mobs,
Fishing off pools, and the eight crafting professions consume materials rather than gathering them.

**All thirteen still carry information**, which was the requirement: tiers and trainer levels for every
one, zones plus skill range plus character level for the four gathering ones, and recipe paths for the
eight crafting ones.

### Three things the ingest caught, and one it got wrong

- **Crates.** The first pass swept a range of object ids and kept whatever came back, which pulled in
  a Crumpled Map, a Dalaran Crate and an Excavation Supply Crate — objects sitting between the herb
  ids. Every node is declared with the name Wowhead must return now, so a wrong id fails.
- **The sampling stride.** Wowhead returns coordinates sorted by x, so thinning 2.3 MB down for the
  bundle by slicing the first N would have cut the eastern half off every zone and the map would have
  confidently shown nodes in the wrong place. Sampled by stride, asserted against synthetic data.
- **Two nodes have no spawn data at all** — Ragveil and Ancient Lichen both return an empty
  `g_mapperData`, checked live rather than from cache. Recorded so the absence reads as known.
- **And one assertion I had to walk back**: I claimed every zone spans more than 20% of its width, and
  a real one spans 1.7%. That is a legitimately tight cluster, not truncation. The real-data check is
  scoped to sampled zones now.

### Three suite runs died before one gave a verdict, all my fault

Worth recording because each failed differently and the second masked the first:

1. **Edited `src` during a running suite** — that run described no single version of the code.
2. **Started a second suite while the first was still going** — `reuseExistingServer: true` meant it
   adopted the first run's dev server, and the first took that server down on exit. Result: 21
   failures across planner panels, raid composition and layout, every one
   `net::ERR_CONNECTION_REFUSED`. It looked exactly like a broad regression.
3. **The session ended mid-run**, killing it at 221/221 before the summary printed.

The compromised run also reported **"exit code 0"** through the task notification while
`SUITE_EXIT=1` sat inside the file — the wrapper's exit, not the suite's. That is precisely the case
the repo's "never gate on a piped tail" rule exists for, arriving through a channel the rule does not
name. **Read the exit code the suite itself wrote.**

---

## Start here (2026-08-27, the harness measures a build a raider plays)

**The calibration harness used a build nobody plays.** It filled a spec's primary tree in listed
order to 61 points — not realistic, and **not a ceiling either**, because a real 41/20 split can be
worth more than 61 points down one tree. It cost a measurable number twice in one hour before this:
it handed a Demonology warlock a talent that spec does not use, and it made Demonic Sacrifice read
as exactly zero for the two specs that take it, because they take it out of a second tree.

`tools/ingest/ingest-talent-builds.mjs` reads **wowsims' own presets for 17 of the 20 DPS specs**.

### It is an ingest because upstream writes builds as named fields

Not opaque talent strings, which is what made this tractable:

```go
var defaultDestroTalents = &proto.WarlockTalents{
    ImprovedShadowBolt: 5,
    Shadowburn:         true,
}
```

Field names are matched to the Wowhead-ingested trees by stripping everything but letters and digits,
so one rule handles apostrophes, spaces and hyphens alike. Anything unmatched **fails the run** rather
than being dropped — the same discipline the effects ingest already uses.

### Two conflicts the ingest caught, and how each was settled

- **`PiercingIce: 5` against a 3-rank talent.** An allocation the game would not accept. Clamped to
  the ingested tree's cap and **reported**, because the Wowhead trees are the game's own data on what
  a talent can hold. Two presets do it.
- **`FaerieFire` against "Faerie Fire (Feral)".** A genuine naming difference, handled by an explicit
  alias rather than fuzzy matching — a near-match is exactly how an effect ends up keyed to the wrong
  talent, and this repo has already had to get that particular distinction right once before.

### What moved, and it was not small

    Warrior Arms          1166 -> 1325   (1.5x -> 1.3x)
    Hunter Survival       1201 -> 1263   (1.4x -> 1.3x)
    Mage Arcane            995 -> 1045   (2.1x -> 2.0x)
    Rogue Combat          1098 -> 1151
    Druid Feral            879 ->  927
    Paladin Retribution    966 ->  999
    Rogue Subtlety        1220 -> 1167   (down)

### The three specs with no preset keep the old rule

Hunter Marksmanship, Warlock Affliction and Warlock Demonology, on the repo owner's call — a stated
fallback rather than an invented build. The calibration test **prints which specs use which**, because
a sourced spec and a synthetic one are not the same measurement and mixing them silently would make
the column look more uniform than it is.

### Two honest consequences, asserted rather than smoothed over

- **Upstream's Subtlety preset spends 38 of 61 points.** So that spec is measured at a genuinely
  incomplete build and reads *lower* than it would at a full one — a talent gap the ratio will
  attribute to the model. It went 1220 → 1167 for that reason and no other.
- **Upstream's Destruction build takes Demonic Sacrifice for +15% Shadow, which reaches none of this
  repo's Destruction rotation** — Immolate and Incinerate are both Fire. Upstream's Destruction casts
  Shadow Bolt and ours does not. The talent is in the build, correctly applied, and worth zero.

Neither is a model defect, and both are reasons a ratio can move for a reason that is not the model.
That is worth knowing before reading the next table.

---

## Start here (2026-08-27, spell school, and a measurement that caught an either/or)

**`SignatureAbility` records a spell school now**, for all 18 caster abilities that have one, each read
off its own `SpellSchool` upstream rather than inferred from the class. That matters for the ones
that surprise: a Druid's **Starfire is Arcane**, not Nature, and a Shaman's **Lightning Bolt is
Nature** rather than the Frost its icon suggests.

`TalentModifiers.schoolDamageMultipliers` is the field it unlocks — structured like `statFactors`,
keyed by school, `{}` as the identity — and **Demonic Sacrifice is its first user**.

### The measurement caught a bug no test would have

Wiring it up, Demonology jumped 855 → **968**. That looked like a win and was not: the best-case
harness fills a spec's primary tree, so a Demonology warlock owns Demonic Sacrifice — and was
collecting the +15% **while also keeping the Felguard**, which upstream's `else` makes impossible.

**Owning the talent is not using it.** Upstream gates the bonus on `DemonicSacrifice &&
SacrificeSummon` — the talent *and* the choice — and a Demonology warlock spent those 41 points on
Summon Felguard. `sacrificesDemon(spec)` is now the one place that either/or is decided, used by both
the pet and the multiplier, and Demonology is back to a correct 855.

Worth recording how it surfaced: **a number moving in the right direction for the wrong reason**. No
assertion existed to catch it, because the bug was a spec holding two mutually exclusive things and
every individual value was right. Measuring after every change is what found it.

### The feature is correct and currently invisible, and that is worth saying plainly

At best case it moves **nothing**, because the harness fills one tree: only Demonology reaches Demonic
Sacrifice, and Demonology is the one spec that does not use it. A real Affliction or Destruction
warlock dips into Demonology for exactly this talent — a build the one-tree harness cannot express.

So the mechanism is asserted directly instead: an Affliction warlock handed the talent gains exactly
**1.15x** (every spell it casts is Shadow), a Destruction warlock gains **nothing** from a Shadow
bonus (every spell it casts is Fire), and a Demonology warlock gains nothing at all. That second
assertion is the one with teeth — folding the multiplier into the shared term would pass the first
and fail it.

### What is left

1. **The rest of what spell school unblocks.** Shadow Weaving, Improved Shadow Bolt, Ignite — the
   per-spell talent groups that make up most of the 43 still refused by name. The field they were
   waiting on exists now.
2. **A best-case harness that can express a real build.** It fills one tree to 61, which no TBC
   warlock actually plays. This is the first time that has cost a measurable number, and it will cost
   more as per-spell talents land.
3. **Cleave and Intercept**, the Felguard's own abilities, and Demonic Frenzy as a real stacking aura.
4. **Weapon-enchant and damage procs**, **Mangle**, and the assorted buff items.

---

## Start here (2026-08-27, the demon, and half of it is blocked)

**Demonology gets its Felguard.** 752 → 855, a 2.2x → **1.9x** ratio. The caster path had no pet
concept at all before this — exactly as `calculatePhysicalDps` did not before 2026-08-23 — so the
plumbing was most of the work, which is the order this repo insists on for the same reason every
time: shipping data nothing reads is its recurring failure.

### A demon is either a pet or a damage multiplier, never both

`sim/warlock/warlock.go` makes it one branch:

```go
if warlock.Talents.DemonicSacrifice && warlock.Options.SacrificeSummon {
    Succubus -> ShadowDamageDealtMultiplier *= 1.15
    Imp      -> FireDamageDealtMultiplier   *= 1.15
    Felguard -> ShadowDamageDealtMultiplier *= 1.10
} else {
    warlock.Pet = warlock.NewWarlockPet()
}
```

**So only Demonology gets a pet here, and that is sourced rather than chosen.** Affliction and
Destruction sacrifice — upstream's *only* preset is a Destruction warlock sacrificing a Succubus —
and what the sacrifice buys is a **school-scoped** multiplier this simulator cannot express. That is
one more item on the list spell school already blocks, and the most valuable one on it: it is worth
15% of a caster's damage.

Summon Felguard is the 41-point Demonology talent, so for that spec the demon *is* the spec.

### The structural difference from the hunter's pet

**Attack power comes from the owner's spell power**: `(SpellPower + ShadowSpellPower) * 0.57`. A demon
scales off the stat its owner already stacks, which is why it could not simply reuse `hunterPet.ts`.

Then a flat **1.65x on the finished attack power** — `ap * 1.5 * 1.1`, which upstream comments as
"demonic frenzy + hidden 10% boost". The 1.5 is a Demonic Frenzy upstream says it is *simulating* as
pre-stacked rather than modelling; the 1.1 is labelled only as hidden. Both carried across as read,
on the same principle as the hunter pet's unexplained `0.85`.

**Its conversions are its own.** Strength at `(strength - 10) * 2` — the offset is not a typo — and
Agility at 0.04 crit percent a point, against the hunter pet's one percent per 33. Two pets, two
conversions; a test asserts they differ, because assuming they shared one was the easy mistake.

**There is no family damage multiplier.** Both `PetConfig.DamageMultiplier` and the line applying it
are **commented out** upstream, so a demon needs none of the assumed-family treatment the hunter pet
carries. Pinned, so nobody copies that across on the assumption every pet has one.

### What is left

1. **Spell school**, which is now the single highest-value item on the list. It blocks Demonic
   Sacrifice (+15% to a school, for two of the three warlock specs), the per-spell talent groups
   Ignite and Shadow Weaving sit in, and partial resists.
2. **Cleave and Intercept**, the Felguard's own abilities, and Demonic Frenzy as a real stacking aura
   rather than a pre-stacked constant.
3. **Weapon-enchant and damage procs** — 0 of 91 enchants carry one.
4. **Mangle**, whose prerequisite the bleeds just met.
5. **Windfury Totem, Expose Weakness, Deep Wounds, Elemental Weapons.**

---

## Start here (2026-08-27, Feral bleeds and a new worst spec)

**Rake and Rip land, and Feral stops being the outlier.** 728 → 879, a 2.3x → **1.9x** ratio.

### Bleeds ignore armor, and upstream says so in a comment

`sim/core/spell_resistances.go`:

```go
if spell.SpellSchool.Matches(SpellSchoolPhysical) {
    // All physical dots (Bleeds) ignore armor.
    if spellEffect.IsPeriodic { return }
    spellEffect.Damage *= attackTable.ArmorDamageReduction
}
```

Worth about **26% of every tick** against this app's 7,700-armour target, and getting it wrong would
have been silent. It took four fetches to find — armour is applied in `applyResistances`, not in the
outcome applier or the damage calculator where you would look first — and it was worth every one,
because the alternative was recalling it.

**Rake's opening hit is not periodic, so it takes armour while its own ticks do not.** A split inside
one ability, which is why `estimateFeralBleeds` returns the halves separately and the test asserts
the loss from armour is *exactly* the opener.

**Rip's opening cast deals nothing at all** — `OutcomeFuncMeleeSpecialHit()` with no base damage. The
cast exists only to apply the dot and spend the points, so all of Rip is six ticks that ignore armour.

### A bleed is not priced like a special

A special's rate is how often you can afford it; **a bleed's is how often it falls off**, because
refreshing early throws the remainder away. So each is modelled at one cast per its own duration, and
the ceilings decide whether even that is affordable — which for Rip means combo points as well as
energy, since it is a finisher.

They compete with Shred for the same energy, which is the trade `ROTATION-SCOPE.md` already warns
about. **What makes these worth it where Mangle was not is the armour split**: Shred loses a quarter
to armour and a bleed tick loses none, so a bleed's effective return per energy beats its raw one.

### Two things this pass got wrong first

- **The bleed block was nested inside the rogue branch.** I anchored the insertion to a comment that
  happened to sit inside `if (className === 'Rogue')`, so it never ran for a druid — and the symptom
  was Feral reading *exactly* unchanged, which is a much better failure than reading slightly wrong.
- **Shred had no combo-point value**, so Rip was unaffordable and silently sat at zero uptime. One
  point a cast, read from `AddComboPoints` in `shred.go` rather than assumed.

### Ferocity is a fourth shared talent name, and the sharpest yet

**Hunter's Ferocity grants the pet crit; Druid's discounts Rake by one energy a rank.** Same name,
different classes, unrelated effects. They cannot collide because effects are keyed by talent id and
every extractor is cross-checked against its own class's tree — the same protection Precision, Weapon
Mastery and Dual Wield Specialization already rely on. A test asserts both directions.

### The worst spec is Warlock Demonology now, at 2.15x

Feral improving pushed the calibration's upper bracket, so `featureFlags.ts` was rewritten for the
**fourth** time the bracket has forced. The range is now **1.05x to 2.15x**.

And what Demonology is missing is the same thing the hunter was: **a pet**. Its demon is unmodelled,
which is why Master Demonologist is still refused with "No pet model here" — now the one place that
phrase is still true. The hunter pet work is a fairly direct template for it.

### What is left in stage 3

1. **Mangle**, whose prerequisite is now met — its `PeriodicPhysicalDamageTakenMultiplier *= 1.3` has
   two bleeds to multiply at last. The existing test's measurement still holds (Shred returns more per
   energy than Mangle *directly*); whether the 30% on two bleeds pays that back is the open question,
   and the test comment says so rather than being deleted.
2. **Weapon-enchant and damage procs** — 0 of 91 enchants carry one; Mongoose is the recommended
   main-hand for three specs.
3. **Warlock's demon**, now the largest single gap in the table — and **already sourced**, so the next
   session can start building rather than fetching. `sim/warlock/pet.go` and `pet_abilities.go` are
   cached. What it says:

   - **The inheritance is from spell power, not attack power**, which is the one structural difference
     from the hunter: `AttackPower = (SpellPower + ShadowSpellPower) * 0.57` and
     `SpellPower = same * 0.15`, plus Stamina 0.3, Intellect 0.3, Armor 0.35. So a demon scales off
     the caster stat its owner already has, and the existing `hunterPet.ts` shape transfers almost
     directly.
   - **Three demons, and the spec decides which.** Felguard (Demonology) is melee — an 83.4-123.4
     weapon on a 2.0s swing, base AP 20 / Str 153 / Agi 108, Cleave and Intercept. Succubus is melee
     with Lash of Pain. Imp is a caster with Firebolt. Each carries its own base `stats.Stats` block.
   - **There is no family damage multiplier.** Both `PetConfig.DamageMultiplier` and the line that
     would apply it are **commented out** upstream — so unlike the hunter pet, nothing here needs the
     assumed-family treatment. Worth knowing before someone copies that part across.
   - The blocker is the same one the hunter had before 2026-08-23: `calculateCasterDps` has no pet
     concept at all, exactly as `calculatePhysicalDps` did not.
4. **Windfury Totem, Expose Weakness, Deep Wounds, Elemental Weapons**, and **spell school**.

---

## Start here (2026-08-27, poisons close the rogue)

**The three that make a rogue a rogue are all in.** Poisons are the second unmitigated damage source
this model has, after Retribution's seals, and the first that is not physical *and* not a swing.

    Rogue Combat          1033 -> 1098   (1.7x -> 1.6x)
    Rogue Assassination   1050 -> 1161   (1.3x -> 1.2x)
    Rogue Subtlety        1160 -> 1220   (1.1x)

Assassination gains most, and that is the model working rather than a coincidence: **all three poison
talents live in its tree** — Improved Poisons, Vile Poisons and Master Poisoner.

### Nature damage, on the spell table, and both halves matter

**They do not take armour.** Upstream gives them `SpellSchoolNature`, so they join `unmitigatedDps`
beside the Paladin seals rather than the physical path. Against this app's 7,700-armour target that
is about a quarter of them, and a test moves the target's armour and asserts the physical rows move
while the two poison rows do not.

**They roll on the spell table**, `OutcomeFuncMagicHitAndCrit` rather than the melee one — so they use
**spell hit**, which a rogue has essentially none of. That is exactly why Master Poisoner exists, and
why its +5% a rank is its own `poisonSpellHitChance` field rather than the shared one: it is scoped to
two spells rather than to the actor.

**The dot cannot crit and Instant Poison can.** The ticks get `OutcomeFuncTick()`, a plain hit. Handing
the dot a crit multiplier would be exactly the quiet overstatement the damage table exists to expose,
so a test pins the asymmetry.

### The imbue-slot gap, named rather than guessed

Upstream reads which poison sits on which hand from `Consumes.MainHandImbue` — a player choice, and
this app has no weapon-imbue slot, the same gap Windfury Weapon already names. Rather than reason
about which pairing is better, this takes the one `presets.go` ships as `FullConsumes`: **Instant
Poison main hand, Deadly Poison off hand**.

The hand is not cosmetic. `GetMeleeProcMaskForHands` builds each poison's proc mask from the hands
carrying it, and the two weapons swing at different speeds, so swapping them changes both rates.

### Deadly Poison's steady state is sustained, not assumed

Five stacks is the cap, and the model returns **the stacks the proc rate can sustain** capped there
rather than asserting the cap. A slow off-hand or a heavily missing rogue genuinely holds fewer, and
asserting five would hide that. What is not modelled is the ramp — roughly the first seventeen seconds
of a several-minute fight, in the understating direction.

### What is left in stage 3

1. **Weapon-enchant and damage procs** — 0 of 91 enchants carry a proc effect, and Mongoose is the
   recommended main-hand for three specs at 53.48% measured uptime.
2. **Windfury Totem, Expose Weakness, Deep Wounds, Elemental Weapons.**
3. **Spell school**, which blocks four separate things.
4. **Feral is now the clear outlier at 2.3x** and still needs bleeds — Rake and Rip, with the measured
   warning that adding Mangle before them is a DPS loss.

---

## Start here (2026-08-27, stage 3 begins with the rogue)

**Slice and Dice and Combat Potency, and every rogue spec gained about a fifth.** This is the top of
the architecture report's leverage order, and it is the first work in this project on a spec other
than the hunter in a while.

    Rogue Combat          846 -> 1033   (2.0x -> 1.7x)
    Rogue Assassination   867 -> 1050   (1.6x -> 1.3x)
    Rogue Subtlety        960 -> 1160   (1.3x -> 1.1x)

### Slice and Dice is a finisher that deals no damage

Which is why it fits nowhere in `SignatureAbility`: it spends 25 energy and five combo points to make
the rogue swing **30% faster**. The ability schema describes things that hit; this changes how often
everything else does. It lives in `domain/simulation/sliceAndDice.ts` for the same reason
`weaponImbues.ts` exists — a buff folded into white damage rather than layered on top.

**Three ceilings, and the combo-point one is the interesting one.** A refresh needs energy, a global
cooldown (**1 second, not 1.5**, and `IgnoreHaste`), and five combo points. The points are what can
actually bind, because five points is five fillers and the filler's own rate is energy-bound.

**Relentless Strikes makes it exactly free**, and that is two constants cancelling rather than an
approximation: it hands back 25 energy against a 25 energy cost. A talented rogue pays only the
global cooldown and the points, which is why the buff sits at 100% without visibly costing anything.

### The fixed point the architecture report predicted is real

Slice and Dice speeds both hands → faster off-hand swings → more Combat Potency procs → more energy →
a higher filler rate → the combo points to refresh Slice and Dice. Iterated in three passes, the same
treatment Frenzy got.

**Combat Potency reads landed off-hand hits and nothing else** — upstream checks `Landed()` and then
`ProcMaskMeleeOH`, citing the spell's own mask of 8838608. Main-hand swings and specials return zero,
which is exactly why the talent is worth what the off-hand swing rate is worth, and why it and
Improved Slice and Dice sit in the same tree.

### One field was worth 30 percentage points of uptime

Assuming one combo point per filler read an Assassination rogue at **70%** Slice and Dice uptime
against a real 100%, because **Mutilate grants two**. `SignatureAbility` gained `comboPointsPerUse`,
read from `AddComboPoints` in each ability's own upstream file — Mutilate 2, Sinister Strike 1,
Hemorrhage 1. Assassination went 987 → 1050 on that one field.

**And my recollection of which tree holds what was wrong**, which is worth recording because the repo
already has a rule about it. I expected Improved Slice and Dice in Assassination; the ingested
Wowhead data puts it in **Combat**, row 1. The ingest won, as it has every previous time this project
has tested curated memory against sourced data.

### The line-ending trap fired again

`abilityTypes.ts` is `w/crlf` while `signatureAbilitiesRogue.ts` is `w/lf`, in the same directory. A
scripted edit matching `...Cost\n` found nothing in the first and reported success. `git ls-files
--eol` before the edit is the rule, and it is the rule because this keeps happening.

### What is left in stage 3

1. **Poisons** — Instant (26891, 146-194, 20%+2%/rank proc) and Deadly (27186, 30%+2%/rank, a 4-tick
   12s DoT stacking to 5 at 180/4 a tick). Both **Nature damage**, so they are unmitigated by armour
   and take the same care Retribution's Holy damage needed. Both are sourced in
   `sim_rogue_poisons.go`, already cached. The open question is which poison sits on which hand:
   upstream reads `Consumes.MainHandImbue`, and this app has no weapon-imbue slot — the same gap
   Windfury Weapon already names.
2. **Weapon-enchant and damage procs** — 0 of 91 enchants carry a proc effect, and Mongoose is the
   recommended main-hand for three specs.
3. **Windfury Totem, Expose Weakness, Deep Wounds, Elemental Weapons.**
4. **Spell school**, which blocks four separate things and would also settle where poisons belong.

---

## Start here (2026-08-27, and the pet is finished)

**Frenzy and Focused Fire land, and that closes the hunter pet.** Beast Mastery **1500 → 1565**, a
1.4x → **1.3x** ratio; the pet is **18.4%** of a best-case BM hunter, up from ~6% when this queue item
opened. Marksmanship and Survival are unchanged, because both talents are Beast Mastery.

### Frenzy is not Flurry, and that is the whole modelling content

Flurry is three stacks a white hit *consumes*, so its uptime is a Markov chain over the stack count.
Frenzy is a fixed 8-second duration any proc *refreshes* and nothing consumes — so the question is
"was there a proc in the last 8 seconds", which for a Poisson process is `1 - exp(-8λ)`, and the
multiplier is simply `1 + 0.3 · uptime`. A duration aura needs no swing-weighting, because the clock
runs the same either way.

**It has a fixed point, and it is iterated rather than solved.** λ counts the pet's crits, and those
come partly from auto attacks whose rate Frenzy itself raises — faster swings, more crits, more
uptime, faster swings. Substituting gives a transcendental equation, so three passes are taken; the
third moves the answer by under 1e-4 at every rate this model produces. Ability crits enter λ as a
constant, since none of their rates depend on melee speed.

**It reaches the auto attack alone** — worth +25.5% on pet melee. The aura is `MeleeSpeedMultiplier`,
every pet ability is `IgnoreHaste: true`, and Kill Command has no cast at all, so a frenzied pet
swings more and presses its buttons exactly as often. A test asserts Bite, Claw and Kill Command are
byte-identical across it.

### Three gates, pointing at three different things

This is the sentence to keep: **Bite and Claw are gated on the pet's focus, Kill Command on the
owner's crits, Frenzy on the pet's crits.** Kill Command and Frenzy sit five lines apart in
`sim/hunter/talents.go` and point at different actors.

That forces one evaluation order with no cycle — rotation, then Kill Command, then the pet's auto
attack — because Frenzy counts Kill Command's crits and Kill Command counts Steady Shot's. The hunter
branch now carries a `petContext` forward rather than deriving the tables twice.

### Focused Fire is half expressible, and the half that is not is named

The hunter half — `DamageDealtMultiplier *= 1 + 0.01·rank`, gated on owning a pet — is taken as
`rangedDamageMultiplier`. **That is a judgement rather than a reading**, and it is written down as
one: every hunter here has a pet and every point of *hunter* damage this model computes is ranged, so
a blanket multiplier and a ranged one coincide today. It would need splitting if hunter melee were
ever modelled.

The other half is `BonusCritRating` on the pet's Kill Command **specifically** — a per-spell crit
bonus, where every field in `TalentModifiers` is shaped like an *actor*. It stays refused with that
reason, and a test checks the reason rather than just the absence.

### What is left on the pet

**Bestial Wrath / The Beast Within only**, and it needs a cooldown usage policy this model has none
of — the same reason Rapid Fire and Readiness are refused. Everything else the pet does is in.

### Still true, and still the thing to read first

Marksmanship sits at **1.05x** and neither talent here touched it. The warning in the section below
stands: the next pet improvement may push it above its reference, and the answer is to find the
double-count rather than loosen the bound.

---

## Start here (2026-08-27, latest)

**Kill Command lands, and the one pet ability that scales beats the two that do not.** 54.1 DPS
against Bite and Claw's 34.9 combined, on a best-case Beast Mastery hunter, despite firing 7.7 times
a minute against their 21.6. The section below predicted that from one line of upstream and the
prediction held.

    Hunter Marksmanship   1239 -> 1277   (1.1x -> 1.0x)
    Hunter Beast Mastery  1440 -> 1494   (1.4x)
    Hunter Survival       1164 -> 1201   (1.4x)

The pet is **16.5%** of a best-case BM hunter now, up from 13.3%, against an attributed share nearer
a third.

### The parts worth knowing

- **Two spells, one attack, competing with nothing.** `kill_command.go` registers 34026 on the owner
  (75 mana, 5s cooldown) whose only effect is to fire the pet's 34027. It costs the pet no focus and
  takes none of its 1.5s global cooldown, so it does not contend with Bite and Claw. Its mana joins
  the reported drain rather than capping anything, on Steady Shot's grounds.
- **The gate is the owner's crit rate, not the cooldown.** Upstream opens a 5-second window on any
  owner crit and fires inside it, so the rate is `1 / (5 + 1/λ)` — about **half** what the cooldown
  alone allows. It degrades correctly at both ends, and the weak point is named: real crits are not
  Poisson, so the wait is less variable than assumed and this **understates**.
- **`ResolvedSpecial` gained `usesPerSecond`**, because the owner's crits come from the auto shot
  *and* Steady Shot, and the shot's rate had to leave `resolveRotation`. Dividing DPS by
  damage-per-use to recover it would reconstruct a number that function already knows.
- **The multiplier asymmetry is now proven rather than argued.** Kill Command sets
  `DamageMultiplier: hp.config.DamageMultiplier` explicitly where every focus ability sets `1`. That
  is the source line showing the family multiplier is not inherited. It does not take the `0.85`.
- **Focused Fire is a real understatement**, not an absence: upstream gives this spell 10% crit a
  rank and the talent has no ingested effect here.

### Two assertions broke and both were right to

- **"The pet inherits no crit"** compared the aggregate `Pet DPS` row. Kill Command's *rate* is gated
  on the **owner** critting, so that row now moves with owner crit while the pet's own attacks do
  not. Two opposite truths one aggregate row cannot express — it is asserted per source now, which is
  the argument for itemising the pet at all.
- **The Bestial Discipline ratio** counted every non-melee pet row as a focus ability; Kill Command
  spends no focus.

### Marksmanship crossed the calibration bracket — read this before touching the pet again

**1.05x low**, from 1.1x, so `featureFlags.ts` was rewritten for the third time the bracket has
forced. **No spec reads above its reference** (1277 against 1341), so this is an improvement, not a
double-count.

But Marksmanship has the least left to model — auto shot, Steady Shot and a pet, all three in — so
**the next pet improvement may push it above 1341 and trip the one assertion with real teeth.** If
that happens, find the double-count rather than loosening the bound: every previous crossing was
something genuinely counted twice.

### What is left on the pet

1. **Frenzy** — 20% a rank on a pet crit, +30% melee speed for 8s. Wants `1 - exp(-λ·8)` rather than
   a Markov chain over stacks, since it is a fixed-duration refreshing aura rather than a consumed
   one. λ is the pet's own crit rate across melee, Bite, Claw and Kill Command, all of which exist
   now.
2. **Focused Fire** — 10% crit a rank on Kill Command specifically, plus 1% a rank to the hunter's
   own damage. Both halves are expressible now that Kill Command is modelled; it is the last Beast
   Mastery talent refused for a reason that is about to stop being true.
3. **Bestial Wrath / The Beast Within** — still needs a cooldown usage policy this model has none of.

---

## Start here (2026-08-27, later)

**The pet presses its buttons now, and they are worth much less than this file predicted.** Bite and
Claw are modelled, along with Bestial Discipline. The section below said "the abilities are most of
what is still missing"; that was wrong, and the reason is one fact.

    Hunter Marksmanship   1225 -> 1239   (1.1x)
    Hunter Beast Mastery  1405 -> 1440   (1.5x -> 1.4x)
    Hunter Survival       1150 -> 1164   (1.5x)

**`BaseDamageConfigRoll(108, 132)`. The pet's abilities are flat rolls with no attack power scaling
at all** — unlike Kill Command, which uses `BaseDamageConfigMeleeWeapon`. So gear moves one half of
the pet and leaves the other where it was: they add **2.4%** to a Beast Mastery hunter and about 1.1%
to the other two. The pet is **13.3%** of a best-case BM hunter now, against the ~28% the
architecture report attributed to it.

**What moves the abilities is Bestial Discipline, not gear, and a test caught me getting that
backwards.** The first share assertion compared a naked untalented hunter against a best-case one and
expected the ability share of the pet to *fall*; it rose, 17.45% to 18.14%. Held apart: gear alone
takes it **17.5% → 15.1%**, Bestial Discipline alone **17.5% → 27.8%**. The talent dominates, and the
flat-roll claim is now asserted where it can be exact — ability DPS not moving at all when the owner
gains 2,000 attack power.

So the remaining pet gap is **Frenzy, Kill Command and Bestial Wrath** — or the ~28% attribution is
high, which that report already flagged about its own number. Either way the abilities were never
going to close it, and the damage table now shows that per source rather than inside one total.

### The parts worth knowing

- **Three ceilings; focus binds by a wide margin.** Own cooldown, the pet's 1.5s GCD (`IgnoreHaste:
  true` — the Steady Shot finding, one actor over), and focus. At 5 focus/sec against costs of 35 and
  25, the two abilities come to ~0.16 uses/sec where the GCD would allow 0.67. **The GCD ceiling is
  applied anyway and a test proves it** by handing the model an absurd focus income — an unbounded
  version would agree everywhere it is used today and stop agreeing the moment a cheaper family
  existed.
- **The budget is spent greedily in `PetConfigs` order**, matching upstream's `OnGCDReady`. Bite
  takes what its 10s cooldown allows, Claw divides the rest. Bite returns 3.4 damage per focus
  against Claw's 2.6, which is why upstream lists it first.
- **Bestial Discipline moves Claw and not Bite**, and that asymmetry is the mechanism: Bite is
  already cooldown-capped at base focus, so every extra point goes to the ability with no cooldown.
  Claw goes 3.6 → 15.6 uses a minute and overtakes Bite. A model that scaled the whole budget would
  raise both and look just as plausible, so the test asserts the asymmetry rather than the total.
  It is also the one pet talent read out of `pet.go` rather than `talents.go`, because upstream
  applies it at construction rather than in `ApplyTalents`.
- **A multiplier trap, caught by reading rather than by a failure.** Happiness is
  `PseudoStats.DamageDealtMultiplier` (unit-wide) but the family multiplier and the `0.85` are
  `AutoAttacks.MHEffect.DamageMultiplier` — **the auto attack alone**. Every ability carries
  `DamageMultiplier: 1`, and Kill Command re-applies the family multiplier *explicitly*, which is the
  proof. Handing the abilities the white chain would have overstated them ~6%.
- **What is not modelled is the starvation.** On a real timeline Claw can spend the pet below 35
  focus just as Bite comes off cooldown; the closed form lets Bite take its cooldown rate first. A
  small overstatement, named rather than discovered.

### What is left on the pet

1. **Frenzy** — 20% a rank on a pet crit, +30% melee speed for 8s. The ability rate exists now, so
   the block is gone. It wants `1 - exp(-λ·8)` rather than a Markov chain over stacks, because it is
   a fixed-duration refreshing aura rather than a consumed one.
2. **Kill Command** — `BaseDamageConfigMeleeWeapon(MainHand, false, 127, 1, true)`, so it **does**
   scale, which makes it the more promising of the two. 5s cooldown, 75 mana, gated on the owner
   critting within the last 5 seconds. At raid crit rates that window is essentially always open, so
   the honest closed form is "on cooldown", which is stateable.
3. **Bestial Wrath / The Beast Within** — needs a cooldown usage policy this model has none of.

Everything under **What is left** in the section below still stands, minus the pet items.

---

## Start here (2026-08-27)

**The pet is finished as far as white damage goes, and the two sourcing jobs were three.** The queue
item said "finish the pet, which is two sourcing jobs rather than modelling" — the focus economy and
the pet-scaling talents. Both were done and both were smaller than billed. The third job was not on
the list at all, and it was the biggest: **the pet's white damage was missing three multipliers**,
worth about +21%, none of them a talent.

    Hunter Marksmanship   1209 -> 1225   (1.1x)
    Hunter Beast Mastery  1325 -> 1405   (1.6x -> 1.5x)
    Hunter Survival       1133 -> 1150   (1.5x)

The pet's share of a best-case hunter went from about **6% to 11.2%** for Beast Mastery (7.7% for
Marksmanship, 8.2% for Survival), against archon's rotation data putting a real one nearer a third.
So the abilities are most of what is still missing, which the previous pass guessed and this one can
measure.

### 1. The focus economy was never unreadable — it was in the wrong package

The handoff said the base regeneration "is passed to `EnableFocusBar` as a *multiplier* rather than a
rate", and told the next person to find where `EnableFocusBar` is defined before modelling anything.
That instruction was exactly right and the conclusion drawn from it was not.

`EnableFocusBar` is defined in **`sim/hunter/focus.go`**, not in `sim/core`, and that file carries
every constant: `MaxFocus = 100`, `tickDuration = 5s`, `BaseFocusPerTick = 25`. So the base is **5
focus per second**, and `1.0 + 0.5*BestialDiscipline` scales it.

**The reason it went unsourced is the part worth keeping.** The previous pass looked in
`sim/core/energy.go`, found the rogue and druid energy constants and no focus ones, and read that as
the constants not existing anywhere. A search of the wrong package returns the same empty result as a
search for something that is not there.

Every pet ability is sourced now too, from `sim/hunter/pet_abilities.go` — Bite 35 focus / 10s
cooldown / 108-132, Claw 25 / 54-76, Gore 25 / 37-61 with a 50% chance to double, Screech 20 / 33-61,
all on a GCD locked at 1.5s by `IgnoreHaste: true`. **None is modelled**, and that gap is now a rate
model rather than a missing number.

### 2. Three multipliers were missing, and this is the finding

`pet.go` applies four multipliers within ten lines of each other. This model had one.

| | Upstream | Was modelled |
|---|---|---|
| Happiness | `PseudoStats.DamageDealtMultiplier *= 1.25` | yes |
| "Cobra reflexes" | `PseudoStats.MeleeSpeedMultiplier *= 1.3` | **no** |
| Family damage | `MHEffect.DamageMultiplier *= petConfig.DamageMultiplier` | **no** |
| Uncommented | `MHEffect.DamageMultiplier *= 0.85` | **no** |

All three are unconditional — not gated on a talent, a family or anything. The one worth naming is
the **`0.85`, which upstream applies with no comment at all**. It is carried across as read: a
constant nobody can explain is still a constant the reference implementation uses, and dropping it
for lacking a justification would have overstated every pet by 18%.

**The family multiplier needed a decision rather than a lookup.** `PetConfigs` spans 0.91 (Bear) to
1.1 (Cat, Raptor, Ravager) and this app has no pet picker, so the **Cat is assumed and the estimate
says so out loud**. A test pins that the family named in the prose and the multiplier it is priced at
cannot drift apart — the same shape as every other caveat assertion here.

### 3. The talents were the easy half, and one of them is two talents

Four reach the pet now, on their own `pet*` fields: Ferocity (+2% pet crit a rank), Animal Handler
(+2% pet hit), Unleashed Fury (+4% pet damage), Serpent's Swiftness (+4% pet melee speed). Effects
went **63 → 67**.

**Separate fields are the mechanism, not tidiness.** A pet inherits attack power, spell power,
stamina and armour and *nothing else* — no crit, hit or haste. Folding Ferocity into the shared
`meleeCritChance` would have handed the hunter crit they have not earned, and it would have raised
the total, which reads as progress. The test asserts Auto Shot is **byte-identical** across each pet
talent; that is the half that catches it.

**Serpent's Swiftness is one talent id with two extractors.** Upstream writes two separate lines —
`RangedSpeedMultiplier` on the hunter, `pet.PseudoStats.MeleeSpeedMultiplier` on the pet — at the
same coefficient. One extractor would have silently dropped whichever half it did not match, and the
ingest reports success either way.

### 4. Two of this repo's own claims were wrong

- **Kill Command is implemented upstream.** `sim/hunter/kill_command.go`, spell 34026 on the hunter
  and 34027 on the pet. This repo said it was not — in `hunterPet.ts`'s module doc, in the
  user-facing estimate, and in `ROTATION-SCOPE.md`. It is still not modelled here, because it fires
  off the owner's crits and needs a timeline, but the reason is now the true one.
- **The ingest refused six Hunter talents as "there is no pet in this model".** True when written,
  false from the moment `hunterPet.ts` shipped on 2026-08-23 — the same rot `featureFlags.ts` has
  demonstrated twice. Four are ingested now; Frenzy and Bestial Discipline stay refused and **both
  new reasons are about the ability rate**, not about the pet. A test fails if any Hunter refusal
  claims it again, scoped to Hunter because Warlock's "No pet model here" is still true.

### 5. Doc rot found in the sweep, none of it caused by this work

**The worst one was on screen, and only driving the app found it.** The Simulation panel's own intro
told every player "**two specs** layer their real special attacks on top of auto attacks, and the
rest are modeled from a single signature ability". The real figure is **5 and 22**.

What makes it worth retelling is that the number was already known to be wrong. `planner.spec.ts`
asserts the list of five specs, and **its own comment said "the panel says two specs"** — so the
stale figure was written down, twice, next to the assertion that contradicted it, and nothing
connected them. That is this repo's recurring failure in its purest form.

`SimulatorPanel` now **derives both figures from `getRotationAbilities`** at module scope rather than
carrying them in the JSX, so adding a rotation moves the sentence on screen in the same commit. The
test keeps its assertion because it names *which* specs, which a count cannot.

The lesson is the one already in the rules and it earned another instance: **a caveat needs something
that fails when it stops being true**, and "we wrote an assertion nearby" is not that.

- **README carried two contradictory bullets about talents, side by side.** One said talents have
  reached the always-visible stat rail since 2026-08-21; the next said "**Talents do not reach the
  always-visible stat rail**". The second is a leftover the 2026-08-21 pass did not delete, and it
  also named Toughness and Vitality as refused when both have been ingested since. Corrected.
- **ROADMAP said "Rotations cover 2 specs of 27"** where the real figure is 5 and is asserted in a
  test. Three specs gained rotations underneath that sentence without it moving.
- **ROADMAP said "62 machine-readable effects"** where the file held 63, and now 67. Both counts are
  replaced by pointers to the assertions, which is the rule this repo already states and these two
  sentences were quietly breaking.

### What is left

**1. The pet's abilities, which is now a rate model rather than sourcing.** Every constant is in
hand. The shape of the problem: the pet acts on a 1.5s GCD it cannot haste, spending from 5 focus/sec
against costs of 20-35, so focus rather than the GCD is the binding constraint at a base rate — which
is what makes Bestial Discipline worth having and why it is refused until the abilities exist. Bite's
10s cooldown is a second ceiling on the only ability with one. Note the same trap the resolver
already taught: **a second ability spending the same focus moves damage rather than adding it**
unless it returns more per point.

**2. Frenzy, once the ability rate exists.** 20% a rank on a pet crit, +30% melee speed for 8s. It is
`flurrySpeedMultiplier`-shaped but not the same shape — a fixed-duration refreshing aura rather than
a consumed stack, so it wants `1 - exp(-λ·8)` rather than a Markov chain over stacks. Pricing it off
white swings alone would understate it once most of a pet's attacks are abilities.

**3. The rest of the stage 3 list is untouched** and still in the architecture report's leverage
order: Slice and Dice / poisons / Combat Potency, weapon-enchant and damage procs, Windfury Totem,
Expose Weakness, Deep Wounds, Elemental Weapons, Flurry with specials, and **spell school**.

**4. Feral is still the worst spec at 2.3x and still needs bleeds first.**

**5. Not simulator work, still open:** the website walkthrough the owner asked for and has not had.

### One trap this session hit

**The repo's documented heredoc trap is real and it fires on `<<'EOF'` too.** Writing a TypeScript
file through a quoted bash heredoc died with `unexpected EOF while looking for matching '` before
writing a byte. The file was untouched, which is the good outcome, but the failure looks like a
syntax error in the command rather than in the content. The rule already in this file — write the
patch to a file and run it, or use an editor tool — is the answer, and quoting the delimiter does not
buy an exemption.

---

## Start here (2026-08-23)

**The simulator stopped being unfalsifiable.** `39758d9..HEAD`, thirty commits, 208 tests passing,
`tsc`/`lint`/`build` clean on real exit codes, ingests and the brain idempotent, all on `origin/main`.

The headline: this project used to claim it was "roughly 4x low" on one person's judgement, with
nothing able to check it. It now measures itself against **observed parses for all 20 DPS specs** and
reads **1.1x to 2.3x low**, with a regression guard that has already caught three real defects.

### The calibration table, which is the thing to look at first

`src/domain/simulation/dpsReference.ts` holds archon.gg's observed averages for the SSC/TK phase. A
test dresses each spec in rank-1 BiS with its recommended gems and enchants, every buff and
consumable, its primary tree to the 61-point cap and every modelled target debuff, then prints:

| Spec | Model | Target | Ratio | Spec | Model | Target | Ratio |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hunter Marksmanship | 1209 | 1341 | **1.1x** | Warrior Fury | 1305 | 2053 | 1.6x |
| Shaman Enhancement | 1305 | 1693 | **1.3x** | Hunter Beast Mastery | 1325 | 2068 | 1.6x |
| Rogue Subtlety | 960 | 1292 | 1.3x | Rogue Assassination | 867 | 1362 | 1.6x |
| Mage Frost | 831 | 1120 | 1.3x | Priest Shadow | 742 | 1330 | 1.8x |
| Warrior Arms | 1166 | 1706 | 1.5x | Paladin Retribution | 966 | 1785 | 1.8x |
| Hunter Survival | 1133 | 1696 | 1.5x | Rogue Combat | 846 | 1731 | 2.0x |
| Warlock Affliction | 1086 | 1629 | 1.5x | Mage Arcane | 995 | 2084 | 2.1x |
| Shaman Elemental | 866 | 1422 | 1.6x | Warlock Destruction | 864 | 1838 | 2.1x |
| Druid Balance | 870 | 1401 | 1.6x | Warlock Demonology | 752 | 1619 | 2.2x |
| Mage Fire | 897 | 1413 | 1.6x | **Druid Feral** | 728 | 1655 | **2.3x** |

**The one assertion with teeth is one-directional: no spec may read *above* its reference.** The
model understates everywhere, so a spec reading high is a double-count — and that has now happened
twice, catching Affliction delivering an 18-second DoT every 1.5 seconds, and upstream's Windfury
proc constant predicting nearly double the procs a real log shows.

### Read `SIMULATION-ARCHITECTURE.md` before doing more simulator work

A research agent audited the engine against wowsims and wrote it. The recommendation is a **two-tier
engine**: keep `calculateSimulation` as the fast analytic scorer that ranks gear and derives stat
weights, add an event loop behind the Run button as the accurate headline, and calibrate the first
against the second.

The load-bearing argument: an event loop is cheap for **one** number (3,000 iterations in 275 ms) and
impossible for **2,700** — `findUpgrades` scores ~2,500 candidates live in a `useMemo` on every gear
change. wowsims never faces this because its UI has no upgrade finder. Its six-stage migration path
puts the loop at **stage 4**, and argues the work before it is the same work either way.

### What actually closed the gap, and it was mostly not rotations

Ranked by what each was worth, because the order is not what anyone predicted:

- **The calibration harness was wrong twice, both times flattering the model.** First it fought a boss
  with **no armour debuffs** (42.2% mitigation against the 25.9% every real raid has). Then it dressed
  every spec in raid gear with **empty sockets, bare weapons and no second ring**. Between them, about
  half the apparent gap. A rig that understates makes every later change look like progress.
- **Shared buff machinery**: Flurry for Shaman (refused for a rank-scale reason that turned out to be
  a single `+5%` constant), Unleashed Rage, Bloodlust, Ferocious Inspiration.
- **Whole damage sources nobody had modelled**: Windfury on both hands, Retribution's seals and
  judgement (more than half that spec's output, faction-split by a factor of four), hunter pets.
- **Multi-spell rotations** for Affliction, Shadow and Destruction — which `ROTATION-SCOPE.md` had
  scoped as needing an event timeline and which turned out to be arithmetic: DoTs compete for
  **globals**, not for a resource.

### Two pieces of infrastructure worth knowing about

- **`SimulationResult.damageSources`** — every source, its DPS, its share, **summing to `scoreExact`**,
  asserted for all 20 specs and rendered in the panel like a log's damage table. This is what makes
  every later change falsifiable *per source* rather than per total.
- **The bracketed range assertion.** `featureFlags.ts` quotes the calibration range, and the test
  brackets it on **both** sides so improving the model *fails* and forces the prose to be rewritten.
  That sentence has gone stale three times; the bracket caught the third before a human did.

### 1. Faerie Fire — the decision was taken, and the requested restriction was inverted

The walkthrough asked to restrict Faerie Fire to **Balance/Dreamstate Druids**. That is not what
shipped, because this repo's own ingested talent trees say it is backwards: **Improved Faerie Fire is
Balance** (row 6, 3 ranks), **Faerie Fire (Feral) is Feral Combat** (row 4, 1 rank), and
**Restoration — the tree Dreamstate lives in — has neither**. Restricting the base spell would have
credited the one Druid tree with no Faerie Fire talent while excluding the one with a dedicated one.

Base Faerie Fire is trainer-taught to every Druid, so it **stays class-wide**. The Balance-only half
the request was really about is now its own entry — **Improved Faerie Fire, spell 33602** — on the
same principle as Trueshot Aura and Power Infusion.

**The +3% is modelled, not just named.** `physicalHitTakenBonus` is a new `TargetDebuff` field; the
old note said the app "has no field for" it, which was true when written. It is attacker hit rather
than target avoidance, so it joins the same `missReduction` term as hit rating and talent hit — one
term reaching white swings, specials and the ranged table, each flooring miss at zero. Measured on
the reference Fury Warrior: miss **6.9% → 3.9%**, DPS **215.3 → 221.6 (+3.0%)**. A test pins that a
Fire Mage's spell hit and score are byte-identical with it active, because the tooltip says melee and
ranged.

### 2. The assignment picker is general now, and the blocker was the seat shape

The domain had assigned any exclusive buff since totems got a group. The **interface** was gated on
`className === 'Paladin'`, so three of the four groups were decided by the priority order with no way
to say otherwise.

**Ungating it was not enough, and this is the part worth knowing.** `RosterSlot.blessingId` held one
answer and a Paladin has two — they bring a Blessing *and* an aura — so assigning the aura would have
silently cleared the Blessing. Assignments are now keyed by `ExclusiveGroup.id`, `assignBlessing`
became `assignBuff(roster, ref, groupId, buffId)`, and coverage reads every group's assignment while
still checking the seat can actually provide the buff. **A group key is never trusted on its own.**

Saved rosters migrate on read: `blessingId` is looked up through `exclusiveGroupFor` rather than
assumed to be a Blessing, so no branch can file it under the wrong group. Option labels are derived
by `trimSharedWords` — the version it replaced was a literal `.replace(/^Greater Blessing of /, '')`,
correct for the one group the picker could reach and silently wrong for the three it could not.

### 3. The attunement tab already existed; Karazhan's chain did not

Worth knowing before trusting a queue item's framing: the tab, component, styles and a test had
shipped with the raids rework. The gap was **data** — only SSC and Tempest Keep had chains, while
SSC's own prerequisites already assumed you had done Karazhan's.

Karazhan now has **eight steps, each cited to the Wowhead quest id its wording came from** (9824,
9825, 9826, 9829, 9831, 9832, 9836, 9837 → The Master's Key, item 24490), cross-checked against Icy
Veins. Still `needsVerification`, and the note says precisely what is unsettled — the level the chain
requires, and whether Anniversary realms drop it in 2.4 — rather than flagging it vaguely.

**README and ROADMAP were both claiming per-role callouts the Raids tab has not rendered since the
loot-only rework.** Corrected rather than edited around; the mechanics data is still there and
deliberately unsurfaced, and ROADMAP now says so.

### 4. Rotation stage 1 — a hunter now fires the button they press all fight

**Steady Shot reached the simulation nowhere**, and the cause was one word: `resolveRotation`
filtered on the literal `'Melee Special'`. The ability was catalogued, sourced and correct the whole
time. `featureFlags.ts` was calling the other 25 specs "a single-ability approximation" when for the
three hunter specs the count was **zero** — that correction is in the file rather than quietly fixed.

**The rate is two ceilings, both read off wowsims rather than judged.** The obvious model — cast time
bounds the rate — is wrong in the overstating direction. The **hunter GCD is locked at 1.5s and
ranged haste does not reduce it** (`IgnoreHaste: true` upstream), while the cast time *is* hasted and
so stops being the constraint. The other is **one shot per auto-shot cycle**: casting delays the next
auto rather than clipping it, upstream prices that delay and avoids paying it.

**Mana is deliberately not a third ceiling** — `StatBlock` has no mana field, so a cap would mean
inventing the income too. The drain is reported in the breakdown instead.

Measured: Marksmanship **102.8 → 277.2 DPS**, one shot per 3.0s, 36.7 mana/sec. A ranged special
rolls on the **ranged** table (no dodge, parry, block or glance) and scales off ranged attack power.

Also sourced: **Ranged Weapon Specialization reaches Steady Shot** — a blanket
`RangedDamageDealtMultiplier` with no proc mask. This repo's `rangedDamageMultiplier` field
documented itself as white-only and was wrong about its own scope.

**One existing test failed, and that was it doing its job** — it pinned "Steady Shot is not
included". `ROTATION-SCOPE.md` predicted that in advance.

### 5. Rotation stage 2 — re-scoped, and the premise was the error

Stage 2 read "Feral, Retribution, Enhancement and Protection get their second and third buttons; the
resolver already handles the budgets". **The resolver does not share a budget — it spends it greedily
in priority order.** The first ability takes what its own rate allows and later ones divide what is
left, so a second ability costing the *same* resource **moves** damage rather than adding it, and
only pays off if the new use returns more per point of resource. That reframes the stage from "add
entries" to "prove the swap is a gain", and it lands on stage 4's Rogue plan too.

All four specs then failed for four different reasons:

- **Protection is out of scope.** The doc was written 2026-08-18; the DPS-only rule was taken
  2026-08-21. Nothing to do.
- **Feral loses about 4% if Mangle is added before bleeds exist**, measured: Shred returns 11.8 damage
  per energy against 10.6 for Mangle. The repo's own note said Mangle applies a "+30% Shred/bleed
  debuff" — **in TBC it is bleeds only** (`PeriodicPhysicalDamageTakenMultiplier *= 1.3`), and the
  "Shred and Ravage" wording is a later expansion's. With no bleed modelled the debuff multiplies
  nothing. **Rake is the prerequisite, not the sibling.** A test pins the per-energy comparison.
- **Retribution needs a new effect type**, not an entry — Judgement of Blood is Holy damage off spell
  power rolling crit on the melee table. Its own notes already said so.
- **Enhancement's gap is Windfury Weapon**, a white-swing proc, not a rotational button.

### 6. Windfury Weapon — the one real mechanism inside stage 2, now built

The Shaman ability notes had said it for as long as they existed: Stormstrike is a 10s cooldown and a
small share of the output, while "Enhancement damage is dominated by Windfury Weapon procs on white
swings". The model counted none of them. **Worth 25.8 DPS on the default set** — 149.9 → 175.7,
against 36 for Stormstrike.

**A weapon imbue is not a rotational ability**, so there is no `SignatureAbility` entry. It lives in
`domain/simulation/weaponImbues.ts` and is folded into white damage. **Two ceilings, neither on the
tooltip**, both from `sim/shaman/weapon_imbues.go`: 20% per **landed** main-hand swing (so miss,
dodge and parry cannot roll it, while glance and block can), and a **3s internal cooldown**. The
cooldown does not bind at Phase 2 speeds and is tested directly anyway, because a bare percentage
would overstate any future fast-weapon build.

The closed form holds because **the extra attacks cannot re-proc** (`ProcMaskEmpty` upstream), so the
rate is linear in the swing rate. Each proc is two extra main-hand attacks at **+475 attack power**.

**Two things are stated rather than modelled:** the main hand is *assumed* to carry the imbue, since
there is no weapon-imbue slot to read, and **Elemental Weapons is not applied** — it multiplies
Windfury by 13.33% per point upstream but has no ingested talent effect here.

**A wording bug came out of driving the app rather than reading the code.** The mana-drain row
appears for an Enhancement shaman too, because Stormstrike is mana-costed — correct behaviour, but
three docs described the disclosure as a hunter thing. Corrected, and pinned by a test on both paths.

### 7. Retribution's Holy damage — stage 2 closed, and the prediction was wrong again

**The seal is where Ret's damage is, not the judgement.** Seal of Blood adds 35% of weapon damage to
**every** landed white hit; Seal of Command adds 70% at 7 PPM. With the judgement that is **112.5 DPS
Horde / 70.6 Alliance**, on a spec that was reading about 197.

**It needed neither a type change nor an entry**, which is what the scope doc predicted. A seal is a
30s self-buff riding on white hits — the repo's notes said these "do not fit this schema at all" and
stopped there, which is true of `SignatureAbility` and not of the simulator. It lives in
`domain/simulation/paladinSeals.ts` and `resolveRotation` was untouched.

**Faction-split, and the gap is a factor of four.** Seal of Blood is Horde-only in Phase 2. Judgement
of Blood deals 295-325; Judgement of Command deals 68-73. The model reads `character.faction`.

**Holy damage is not reduced by armor** — the first unmitigated damage on the physical path, added
after mitigation rather than inside it. Anything non-physical added later must make the same
distinction or it loses ~42% silently. A test moves target armor and asserts the physical rows move
while the Holy rows do not.

Two of the repo's own claims corrected: the judgement **does** trigger the GCD, and Judgement of
Command is not implemented upstream at all, so it has one source and no invented coefficient.

### 8. Two defects found by driving the app rather than reading it

- **The hidden hover card scrolled the page sideways at phone width.** `visibility: hidden` suppresses
  painting, not scrollable overflow, so an absolutely positioned card at `left: 100%` extended the
  document to 534px against a 375px viewport. `display: none` now, with `allow-discrete` keeping the
  fade. The reflow test missed it because it never filled a seat. **And a cascade trap:** the phone
  override first went in ~90 lines *before* the rules it overrides, so at equal specificity it
  silently did nothing.
- **`**bold**` in the researched notes rendered as literal asterisks** on the one surface whose job is
  being read. Twenty-one markers across four ability files; the oldest predates this session by
  months.

### 9. The DPS gap was measured, and it is talents plus imbues rather than rotations alone

Prompted by the repo owner: a Phase 2 BiS Enhancement shaman should read far higher than the app
says. Measured, with rank-1 BiS in every slot the list names:

- **BiS gear only: 245 DPS**, 1,214 attack power
- **+ all 33 buffs and all 31 consumables: 437**, 2,543 attack power, 33.8% crit
- **+ every Enhancement talent maxed: 522**, 38.8% crit, 11.8% miss

**The inputs are fine** — 2,543 AP and 38.8% crit are realistic Phase 2 numbers — so this is the
damage model, at about the 4x `featureFlags.ts` already advertises.

**Calibrated against a real parse the same day.** The repo owner supplied their own Hydross (SSC) log:
116s, boss-only, **1,709.3 DPS**. Per-source, the model is 3.2x low on white damage, **5.7x low on
Windfury**, 1.6x on Stormstrike, and models Earth Shock / Flame Shock / Fire Nova / Flamecap at zero
(150.3 DPS, 8.8%, between them). Two mechanical facts came straight out of it: **Windfury is on both
weapons** (two log rows at a 2:1 damage ratio, and no Flametongue at all), so the 36% two-imbue rate
applies and off-hand Windfury is uncounted; and **Flurry runs at 94.16% uptime**, which is why real
swing rate is 1.17/sec against the 1.10x multiplier the model produces. `ROTATION-SCOPE.md` carries
the full table and the resulting order of work. `ROTATION-SCOPE.md` now carries
the full breakdown; the headline is that **talents reach three fields out of twenty-one**, and
**Shaman's Flurry is refused by name** for a rank-scale reason rather than a mechanism one, which
makes it the biggest single item and a tractable one — the melee path already calls
`flurrySpeedMultiplier`.

Also unmodelled: Flametongue Weapon, Windfury on the off hand (upstream uses **36%** when both hands
are imbued, against the 20% modelled), Earth Shock and Lightning Shield.

**And one actual bug:** two Shaman talent refusals still say `calculateCasterDps` "takes no talents
yet", which stopped being true on 2026-08-19. The test named *"no talent is refused for a reason the
code no longer has"* does not catch it, which is the more interesting half.

### What is left

**1. Finish the pet, which is two sourcing jobs rather than modelling.** The pet is in and adds about
**6%** of a hunter's total where archon's rotation data puts a real one nearer a third. Both gaps are
named in the estimate itself:

- **The focus economy.** Bite, Claw, Gore and Screech are focus-costed, and upstream passes the base
  regeneration to `EnableFocusBar` as a *multiplier* rather than a rate. `sim/core/energy.go` has the
  energy constants (20.2 per 2.02s, confirming this repo's 10/sec) but no focus ones. Find where
  `EnableFocusBar` is defined before modelling any pet ability.
- **Pet-scaling talents, none of which are ingested.** All four are already sourced in
  `sim/hunter/talents.go`: Unleashed Fury `+0.04` damage/rank, Serpent's Swiftness `+0.04` attack
  speed/rank, Ferocity `+0.02` crit/rank, Animal Handler `+0.02` hit/rank. This needs **pet fields on
  `TalentModifiers`** and matching ingest extractors — the same shape `baseBonus` took for Flurry.
  Note `HUNTER_SKIPPED` still says "There is no pet in this model", which is now false.

**2. The rest of the stage 3 list**, in the architecture report's leverage order: Slice and Dice /
poisons / Combat Potency (the three that make a Rogue a Rogue — Combat is 2.0x, and all of it is rate
arithmetic); weapon-enchant and damage procs (**0 of 91 enchants carry a proc effect**, and Mongoose
is the recommended main-hand for three specs at 53.48% measured uptime); Windfury Totem, Expose
Weakness, Deep Wounds, Elemental Weapons; Flurry with specials in the Markov chain; and **spell
school**, which now blocks four separate things.

**3. Feral is the worst spec at 2.3x and needs bleeds first.** Rake and Rip, and note the measured
finding that **adding Mangle before bleeds exist is a DPS loss** — Shred returns more per energy, and
Mangle's debuff multiplies periodic physical damage the spec currently has none of. A test pins that.

**4. Stage 4 onward is the event loop**, and `SIMULATION-ARCHITECTURE.md` has the port list, the
skip list, and the Web Worker requirement. Do not start it before stage 3: the report's case is that
the loop needs every one of those mechanics implemented anyway, just as callbacks instead of terms.

**5. Not simulator work, still open:** the website walkthrough the owner asked for and has not had
yet, and a stray empty `Untitled.canvas` in the repo root that nobody has claimed.

### One trap this session hit

**Python eats `\'` inside a triple-quoted string**, so a patch script writing TypeScript emitted
`'Cedric's reply'` and produced sixty parse errors. The repo already records the backtick version of
this; this is the same failure through a different quote. Write the TS string double-quoted instead
of escaping the apostrophe — and note that escaping it through a *bash heredoc* does not work either,
because the backslash is eaten a layer earlier. The reliable fix is to **write the patch script to a
file and run it**, or to avoid the apostrophe in the prose altogether.

**`cat > file` with no stdin hangs forever.** A stray `cat > /tmp/probe.ts 2>/dev/null;` at the front
of a command chain blocked on stdin, which read as a slow test run rather than as a hang, and the
rest of the chain never executed.

---

## Start here (2026-08-22)

**Thirteen commits, and the through-line is that the app was confidently wrong about numbers a player
reads on every screen.** `0ee9148..f0cfcef`. 180 tests passing, `tsc`/`lint`/`build` clean, every
ingest and the brain idempotent, everything on `origin/main`.

**This project is for DPS.** Owner's call, 2026-08-21: healers and tanks are out of scope. Their math
still exists, still runs and is still tested — nothing was deleted — but neither is somewhere to spend
effort, and neither is put on screen as a headline. The Simulation tab is gated on role because of it.

---

### The stat pipeline was inventing numbers, and that came first

`calculateStats` ended with **six hand-written lines that were the app's only attribute conversions**,
uncited, predating the ingest era. Three of the five were not TBC mechanics:

- **Intellect and Spirit never grant spell power in TBC.** Every such conversion is talent-gated
  upstream (Lunar Guidance, Mind Mastery, Spiritual Guidance); there is no baseline. `intellect * 0.8`
  was inventing **46% of a Fire Mage's spell power and 52% of a Holy Priest's**.
- **The rates are class-specific.** Strength is 2 attack power to a Warrior, **1** to a Rogue. Agility
  is melee AP for Rogues and cat-form Druids, *ranged* AP for Hunters, nothing for anyone else — the
  flat `agility * 0.35` matched no class.
- **Agility-to-crit is a per-class divisor**, so `agility * 0.1` understated melee crit **five to seven
  times**: a geared Fury Warrior was missing ~5.5% crit.

Three conversions were missing outright, including the **universal Agility-to-Armor** (2 a point — a
geared Rogue was short 500+ armor on a row the rail never hides). Base stats were invented too, and
are **race+class** rather than class alone: all 52 blocks now come from the pinned commit, with an
import-time guard covering the 51 combinations creation can reach.

**The finding most likely to be re-broken is upstream's.** wowsims applies Human's +10% Spirit and
Gnome's +5% Intellect as runtime dependencies, so its base tables are meant to be racial-free — and it
says so, in a comment dividing Gnome Mage Intellect by 1.05. But it leaves **The Human Spirit baked
into five of its six Human rows** while applying the multiplier again. Those five are divided back out
at ingest, each decision printed.

**Gnome Intellect is deliberately NOT corrected**, and the measurement is why: its rows measure 1.02x
(Mage), 1.08x (Warlock), 1.18x (Rogue), 1.21x (Warrior) against their peers — a real racial bonus on
small integers, not one multiplier applied inconsistently. A "divide when it moves closer to the peers"
rule was written first and **would have wrongly corrected three of the four**. Correcting a source
needs evidence for the specific row.

### Talents then reached `calculateStats` — the decision this file had listed as the owner's

Spending points now moves the stat rail, gear rankings, stat weights and upgrade finder. Verified:
Protection Warrior armour **+9.6%**, strength **+10%**; Holy Priest spell power **+17.7%**; Fire Mage
**+23.4%**; Combat Rogue agility **+20.8%**. The empty-tree identity is asserted across **all 27 specs**
— that is what made widening it safe.

**Toughness raises armour from items only**, which is the subtlest thing here. Upstream reads
`Equip.Stats()[stats.Armor]`, so the Agility-derived armour is *not* multiplied — that is why the
Warrior's total moves 9.6% rather than 10%. The test gives the character 500 extra Agility and asserts
the bonus is unchanged.

Ingest went **49 → 62 effects**, refusals **49 → 44**. The Fury Warrior reference figures moved to
**215.3 untalented / 254.7 talented (+18.3%)**.

### Then a walkthrough, and thirteen pieces of feedback

Nine are done. Each commit message carries the reasoning; the ones worth knowing:

- **A character starts bare.** Creation runs on every load, the paperdoll is empty, no talents spent.
  The autosave was **removed** rather than left writing something nothing reads — named builds and
  export/import are the persistence now. **An accidental refresh loses an unsaved build**, which is the
  tradeoff and was accepted deliberately.
- **Two Dragonstrikes** was reported as unique-equipped. It is not — the tooltip says so. It is **Main
  Hand only**, and wowsims types it `OneHand`. 706 weapons cross-checked against their own cached
  tooltips, 698 agree, **8 corrected** (the two Outland crafted chains plus Fool's Bane and The
  Decapitator). A first attempt ingesting Unique-Equipped was **reverted**: all 155 such items already
  carried wowsims' `Unique: true`, so it was 155 redundant flags changing nothing.
- **Every raid loot row has an icon** (39 → 0). One line passed the catalogue item's id where the entry
  had its own; 37 rows name items the gear catalogue will never hold. A row named "Cosmic Infuser /
  Devastation / Infinity Blade / …" could not resolve because six items is not one item — splitting it
  revealed **all six were in the catalogue the whole time**.
- **Karazhan is in clear order.** Illhoof, Netherspite and Nightbane carried `optional: true` and no
  position, and the sort sends anything positionless to the end — so all three rendered after Prince.
  Optional and out-of-order are different claims. Prince is 10th (last **required**); Nightbane is 11th.
- **One Shaman was credited with all four air totems.** They share one slot and there was no exclusivity
  group — the same over-credit the Blessings had. Note the reported "Enhancement drops Grace of Air and
  Windfury" is **not possible**: both are Air.
- **Four buffs came from a talent and were attributed to the whole class** — Trueshot Aura
  (Marksmanship), Power Infusion (Discipline), Improved Seal of the Crusader (Retribution), and
  **Expose Weakness was missing entirely** (Survival). Checked against this repo's own talent trees.

### What is left, in order

1. ~~**Faerie Fire on Balance/Dreamstate only.**~~ **Done 2026-08-23 — asked, and the answer was to
   split.** The base debuff stays class-wide; Improved Faerie Fire is a separate Balance entry whose
   +3% melee and ranged hit is modelled. The requested restriction was inverted — see the top of this
   file.
2. ~~**Generalise the assignment picker.**~~ **Done 2026-08-23.** Larger than "small" looked: the
   domain was ready, but a seat held one `blessingId` and a Paladin needs two.
3. ~~**The attunement tab.**~~ **Done 2026-08-23 — and it already existed.** The gap was Karazhan's
   chain, which was missing from the data entirely.
4. **The simulation rebuild.** Still the big one, still `ROTATION-SCOPE.md`: 25 of 27 specs are a single
   ability on repeat, and the app has **no timeline at all**. Matching WoWSims means building that
   engine, then a rotation per spec. Multiple sessions, and the honest reason DPS reads ~4x low.

### Three traps this session hit that are not yet elsewhere in this file

- **`grep -c` exits 1 when the count is zero**, so `grep -c foo file && next-command` silently skips
  `next-command`. Cost one round of tests that were never appended and a confusing "0 tests in 0 files".
- **Backticks inside a JS template literal** break a patch script written to stdout. Hit four times.
  Escape them, or avoid code formatting in strings a script generates.
- **A `.replace()` on a marker two types share takes the first.** `icon` and `guideUrl` landed on
  `ProfessionTier` instead of `ProfessionProfile` because both end with the same two optional lines.
  Anchor on something only the target has.

---

## Start here (2026-08-21, later)

**This project is for DPS.** The repo owner's call: healers and tanks are out of scope. The math for
both still exists, still runs and is still tested — nothing was deleted — but neither is somewhere to
spend effort, and neither is put on screen as a headline number.

**Decision 1 is therefore taken too, and taken per role rather than globally.** The Simulation tab is
**shown for the 20 DPS specs and hidden for the 5 Healer and 2 Tank specs**. The old argument for
hiding it outright — a caveat under a confident-looking number is not enough, because people read the
number and skip the caveat — is unchanged; what changed is that a DPS spec is the audience the
estimate was built for. `?simulation=1` still forces it on for any role, and is now explicitly an
escape hatch for development and for the browser tests that exercise the healer and tank math, not a
second product decision.

The tab is **derived, not corrected**: `currentTab` falls back to the planner when the active tab is
one the bar no longer offers, instead of an effect writing state back. That path is a guard rather
than one a player can walk — the character selects live on the planner's rail and the Simulation tab
has no rail, so the spec cannot change while that tab is on screen — and the comment says so rather
than implying otherwise.

**Two follow-ups from the talent pass are dropped by this rule**, and are recorded as dropped rather
than pending: the healing half of Spiritual Guidance and Lunar Guidance, and any tank mitigation work.
What is still worth doing on the talent side is DPS-only — Hunter's Combat Experience, Warlock's Fel
Stamina, and Heart of the Wild's Intellect half for Balance.

**A bug this introduced and the linter caught:** the stat-weights `useMemo` read `talentPoints`
without depending on it, so spending points would have left the stat priority showing the untalented
ordering until something else moved. Worth noting because `react-hooks/exhaustive-deps` is a warning
rather than an error here — it was only visible because the same run flagged a `setState` in an
effect as an error and made someone read the output.

---

## Start here (2026-08-21)

**Decision 2 is taken: talents reach `calculateStats`.** Spending points now moves the always-visible
stat rail, the gear rankings, the stat weights and the upgrade finder, not the hidden estimate alone.
The two surfaces used to disagree *by design*, and this file listed that as the single named reason a
talented tank read low. It is closed.

**It was done in this order deliberately: the base first, the talents second.** Layering talents onto
the stat pipeline while that pipeline still invented half of every caster's spell power would have
produced a number that moved for the right reason and landed in the wrong place.

**The mechanism is three shapes, not fifteen fields.** `TalentModifiers` was shaped after the debuff
record precisely because almost nothing a talent does fits `StatBlock` — but the stat-routed half
genuinely does, so it gains `statFactors` (multiply a stat), `statConversions` (so much of one stat
per point of another) and `itemArmorMultiplier`. The first two are **the same two shapes the sourced
base rates already use**, which is why `applyAttributeConversions` needed one extra argument rather
than a second mechanism.

**13 effects across six classes**, taking the ingest from 49 to **62**, and the refusal list from 49
groups to **43**:

| | | |
|---|---|---|
| Warrior | Vitality, Toughness | stamina x1.05, strength x1.10, item armour x1.10 at 5 points |
| Paladin | Divine Strength, Toughness | strength x1.10, item armour x1.10 |
| Rogue | Vitality, Sinister Calling | agility x1.05 and x1.15, **compounding to x1.2075** |
| Mage | Arcane Mind, Mind Mastery | intellect x1.15, then 0.25 spell power per Intellect |
| Priest | Spiritual Guidance | 0.25 spell power per point of Spirit |
| Druid | Lunar Guidance, Thick Hide | 0.25 spell power per Intellect, item armour x1.167 |

Measured against the app's own default sets: Protection Warrior **armour +9.6%, strength +10%,
stamina +5%**; Holy Priest **spell power +17.7%**; Fire Mage **spell power +23.4%, intellect +15%**;
Combat Rogue **agility +20.8%, crit +12.7%**.

**Toughness raises armour from items and nothing else**, which is the subtlest thing here and the
easiest to get invisibly wrong. Upstream reads `Equip.Stats()[stats.Armor]`, so the Agility-derived
armour this app added in the previous pass is *not* multiplied — that is why the Warrior's total moves
9.6% rather than 10%. The test gives a character 500 extra Agility and asserts the Toughness bonus is
**unchanged**; falsified by moving the multiplier after the conversions, which inflated it by exactly
the 100 armour that Agility's 1000 should not have earned.

**The empty-tree identity is asserted across all 27 specs**, not just Fury Warrior. It is what made
widening this safe: `talentPoints` defaults to `{}` everywhere, so if the modifiers were not exactly
the identity at zero points, every stat expectation in the suite would move at once.

**Three disclosures had already gone false, and one was a count in prose.** `featureFlags.ts` said
"**49 talent groups are refused by name**" — a number that went stale the instant the ingest changed,
with nothing failing, which is the repo's own rule about counts in prose proving itself again. The
count is now asserted from the data instead. `calculateSimulation`'s header said `talentPoints`
"reaches the simulation and **deliberately nothing else**". And **three refusal reasons still named
`calculateStats` as the blocker** — a test now asserts that none may, since it is not one any more.

**A talent that is both ingested and refused is the failure this pass could most easily have shipped**,
and it very nearly did: Paladin's Toughness was extracted while its "this is a product decision, not
an ingest" refusal stayed in place. The test that compares the two lists caught it. Nothing else would
have — the JSON would simply have contained a working effect and prose swearing it did not exist.

**Two talents carry a caveat rather than a second number.** Spiritual Guidance and Lunar Guidance
raise spell damage *and healing* in game, but wowsims has **no healer implemented for either class**
at the pinned commit — only Shadow Priest — so upstream models the damage half alone. The sourced half
is ingested; the healing half is recorded as a caveat rather than guessed, so a healer's estimate
still reads low by it. Sourcing that needs the tooltip, which is a different ingest.

**Thick Hide is read from the `else` branch on purpose.** Upstream gives 0.5/3 a rank in Bear form
and 0.1/3 otherwise; this app models Feral as **cat**, the same call that gates `feralAttackPower` and
the cat-form attribute conversions. Matching the Bear branch would have handed every druid, Balance
and Restoration included, a bear's armour.

**Still open:** the Health and Mana talents (Survivalist, Fel Intellect, Mental Strength) have no
`StatBlock` field to land in and stay refused. Combat Experience, Fel Stamina and Heart of the Wild's
Intellect half are **expressible now and simply not ingested yet** — the refusals say so in those
words rather than claiming they are blocked.

---

## Start here (2026-08-20)

**The stat rail was wrong about gear, and it had nothing to do with talents.** The session opened on
the `calculateStats` decision — should talents reach the always-visible rail — and the audit that
preceded it found the rail was misreporting *gear* first, for reasons that decision does not touch.
The decision is still open and is now worth taking against numbers that are true.

`calculateStats` ended with six hand-written lines that were the app's **only** attribute
conversions. They were the one uncited block in a file where every other decision carries a sourced
paragraph, and they predate the ingest era. Three of the five were not TBC mechanics:

1. **Intellect and Spirit never grant spell power or healing power in TBC.** Every Int-to-spell-power
   conversion upstream is talent-gated (Lunar Guidance, Mind Mastery) and every Spirit one is
   Spiritual Guidance; there is no baseline. `intellect * 0.8 + spirit * 0.15` was **inventing 46%
   of a Fire Mage's spell power and 52% of a Holy Priest's**, on the surface that is always on screen.
2. **The rates are class-specific.** Strength is 2 attack power to a Warrior and **1** to a Rogue or
   Hunter. Agility is melee attack power for Rogues and cat-form Druids, *ranged* attack power for
   Hunters, and nothing for anyone else — the flat `agility * 0.35` matched no class in the game.
3. **Agility-to-crit is a per-class divisor** (Warrior 33, Druid/Paladin/Shaman 25, Rogue/Hunter 40),
   so `agility * 0.1` understated melee crit **five to seven times over**: a geared Fury Warrior was
   missing about 5.5% crit, a Combat Rogue the same.

Three conversions were **missing outright**: the *universal* Agility-to-Armor at 2 a point (a geared
Rogue was short over 500 armor on a row the rail never hides), Agility-to-Dodge, and Warrior
Strength-to-Block-Value.

**Base stats were invented too, and are race+class rather than class alone.** The app carried one
hand-written block per class — its Druid had 52 Strength against a real Night Elf Druid's 73, and
granted 72 spell power and 86 healing power that no druid has ever had. All **52 race+class blocks**
are now read from the pinned commit, and an import-time guard fails if any of the 51 combinations the
character creator can reach lacks one.

**What moved, measured against the app's own default sets:**

| | Spell Power was | now | of which was invented |
|---|---|---|---|
| Fire Mage | 1110 | **602** | 508 |
| Holy Priest | 819 | **393** | 426 |
| Resto Shaman | 674 | **305** | 369 |

Crit went the other way: a Fury Warrior's Agility-derived crit rating **21 → 143**, a Combat Rogue's
**27 → 150**, a Fire Mage's Intellect-derived spell crit **35 → 119**. The Fury Warrior reference
figures this file quotes moved with them — **192.3 → 215.3** untalented and **224.3 → 254.7**
talented, so the talent gain reads **+18.3%** where it read +16.6%.

**The finding most likely to be got wrong is upstream's, not this repo's.** wowsims applies Human's
+10% Spirit and Gnome's +5% Intellect as runtime stat dependencies, so its base tables are meant to
be racial-free — and it says so, in a comment dividing Gnome Mage Intellect by 1.05. But it leaves
**The Human Spirit baked into five of its six Human rows** while applying the multiplier again. Taken
at face value this app would have multiplied a third time: a Human Priest's Spirit reading 21% high.
Those five rows are divided back out at ingest, each decision printed with its evidence.

**Gnome Intellect is deliberately *not* corrected, and the measurement is the reason.** The same
double-count looked just as likely, but the Gnome rows measure 1.02x (Mage), 1.08x (Warlock), 1.18x
(Rogue) and 1.21x (Warrior) against their peers — a scatter that is a real racial base bonus on small
integers, not one multiplier applied inconsistently. A "divide when it moves closer to the peers"
rule was written first and **would have wrongly divided three of those four**; the Mage row, the one
upstream states it already divided, is the lowest of the four. Correcting a source needs evidence for
the specific row, not a plausible rule.

**wowsims' silences are not game facts, and the gaps are left as gaps.** It implements what it needs
to simulate, so a Priest has no Strength-to-attack-power entry and a Rogue no Intellect-to-spell-crit
entry. Every one of those falls in a row `statRelevance.ts` already hides for that spec, so none is
visible by default — but they are recorded as absent rather than guessed at.

**Four assertions now pin all of this**, and each was falsified before being trusted: re-adding
`intellect * 0.8` fails the spell-power test on the exact line, and disabling the racial
normalisation fails naming all five inflated rows. The tests also caught that several fixtures built
**Human Druids and Human Hunters** — combinations TBC does not allow, harmless while base stats were
one invented block per class and a hard error once they are read per race.

**Still open, and now worth taking:** whether talents should reach `calculateStats`. Nothing about
that decision changed except that the base it would layer onto is now correct.

---

## Start here (2026-08-19)

**The app is a working TBC Phase 2 planner, deployed and green.** Five sections: Character Planner,
**Raid Composition**, Spec Tier Lists, Raids, Professions. `156 tests passing`, `tsc`/`lint`/`build`
clean, brain idempotent, everything pushed to `origin/main`.

**The last three sessions were dominated by one theme: the app confidently reporting things that were
not true.** Seven false disclosures, a talent-point total that was wrong by 20, buff scopes that
over-credited by 5×, and exclusivity that over-credited a single Paladin by 8 buffs. Every one was
plausible, every one shipped, and most were caught by a person *using* the tool rather than by a
test. That is the pattern to expect, and the reason so much of this file is about verification.

**What most needs doing next**, in order:

1. **Rotations.** 25 of 27 specs are a single-ability approximation — the largest accuracy gap and
   the main reason the Simulation tab stays hidden. Scoped in `ROTATION-SCOPE.md`. **Not an ingest**;
   read that document before estimating it. Hunter first.
2. **The `calculateStats` decision** (owner's call, see §"three decisions"). Talents reach the
   simulation only, so spending points moves the estimate but *not* the stat rail, gear rankings or
   upgrade finder. The two surfaces disagree by design, and this is the single named reason a
   talented tank estimate reads low.
3. **Nothing else is blocking.** The raid planner, phase gating, talents, icons and layout are done.

**Three traps that will cost you an hour each if you do not know them**, all documented in full
below: `tests/planner.spec.ts` is **not type-checked**; the Browser pane does not composite while
hidden (screenshots fail, lazy images never load); and a scripted edit against a CRLF working tree
can match nothing and report success.

---

**The first 2026-08-15 session** shipped: the spec tier-list view; a merge of the target-debuff
rebuild; item and gem icons; planner sub-tabs and a spec-scoped stat rail; talents for all nine
classes; a rage model; the two-hander/off-hand fix and the weapon-proficiency and upgrade-finder
bugs it exposed; melee haste; trinket and weapon effects; the healer mana constraint; and meta gem
activation.

**The second 2026-08-15 session** (`773a8eb..054e035`, 34 commits) did, in order:

1. **Scoped talent scaling before building it** — `TALENT-SCALING-SCOPE.md`, kept precisely because
   the prediction it made turned out half wrong.
2. **Chores**: 19 stale branches deleted locally and on `origin`, both stale worktrees removed, CI
   moved off the deprecated Node 20 actions.
3. **Meta gem procs wired** — two gems that contributed literally zero.
4. **Ranked Gear collapsed per slot**, 9.0 → 6.1 screens, after measuring that this file’s own
   proposed fix would not have worked.
5. **`h3` roles named as tokens**, 62 lines of dead CSS removed.
6. **Curated item audit**: four *fictional* items deleted that were selectable in gear dropdowns,
   two real ones linked to the ingest.
7. **Buffs & Consumables restored** as the fifth planner sub-tab — its 33 sourced raid buffs had
   been reaching no number at all.
8. **Talent scaling built**: 1 spec → **all 11 Physical DPS specs**, six classes, 30 effects.
9. **Rage sources completed** — Bloodrage, Improved Berserker Rage, damage taken as an input.
10. **Encounter fixed to one boss**, zero controls, 7,700 armor.
11. **Six false disclosures found and fixed**, each now behind an assertion. This is the finding
    that outlasts the code — see the caveat rule in Rules, and §1.

**The 2026-08-18 session** was short and did two things, both of them corrections:

1. **A seventh false disclosure, in the file the entry above claims was fixed.** `featureFlags.ts`
   said talent scaling "reaches the simulation nowhere at all" — true on 2026-08-16, false from
   2026-08-17, and still there. Every bullet in that file is now pinned by an assertion, the sharpest
   being that the caster and healer paths must score *identically* with real talent points. Verified
   by falsification. See the caveat rule in Rules, and §1.
2. **The rotations gap scoped — `ROTATION-SCOPE.md` — and this file's hypothesis about it was wrong.**
   Rotations are **not** an ingest. Talents were cheap because upstream had already reduced each one
   to a number; a rotation upstream is an imperative state machine over a timeline this simulator does
   not have. Recommendation is a per-spec closed-form extension on a short list, Hunter first — its
   three specs are excluded by an effect-type filter rather than by missing data, though the
   derivation of Steady Shot's rate against auto-shot weaving is still real work.

Also corrected: **"7 caster and 2 healer specs" was wrong in four places** and was never right — the
split is 9 Caster DPS, 5 Healer, 11 Physical DPS, 2 Tank. It is asserted now, not written.

**The 2026-08-19 session** audited the app against its own "Phase 2 and only Phase 2" target, and the
headline is that the gate was **already right where it mattered** — `getItemsForSlot` applies
`defaultMaxPhase = 2`, so the picker, the default set and the upgrade finder never offered later
content, and 1,196 of the 4,554 catalogued items are hidden by it. Raids are the correct five. Tier
sets stop at T5. There is no phase selector to get wrong.

What leaked was narrower and worse: **three paths resolve items by id and so skip the gate entirely**
— the Ranked Gear panel's Equip button, restoring a saved build, and importing one. All three could
seat Phase 3+ gear that the Gear panel would then refuse to list, counted in every stat total. Closed
with `isWithinDefaultPhase`, kept deliberately distinct from `isItemAllowedForCharacter` so an import
says "is Phase 3 gear" rather than blaming the class.

And **Wowhead's Phase 2 BiS guides genuinely rank five items Phase 2 cannot reach.** Both were traced
to their real source before touching them — Band of Eternity needs Scale of the Sands (Mount Hyjal,
Phase 3) and Hailstone Pendant drops from Ahune's Ice Chest (2.4) — so this was Wowhead being
forward-looking, not a bad ingest. Dropped, and the count exported as `excludedByPhase` so the filter
is asserted rather than silent. See §"Findings" for both, and for why an item-level rule would have
been wrong.

**Talents then reached the caster and healer paths**, closing the item this file had listed as the
top of the queue. `calculateCasterDps` and `calculateHealing` now take `TalentModifiers`, all nine
classes are ingested (**30 → 49 effects**), and coverage goes **11 → all 27 specs** once the tank
path followed. The plumbing went first on purpose: ingesting Mage effects with no caster talent
argument to reach would have been this repo's signature failure, data wired to nothing.

**Coverage is not the same as completeness, and the second number is the honest one: a named list of
talent groups is still refused.** (That sentence said "49" until 2026-08-21, when six of them started
applying and the number quietly became wrong — it is computed from the data now, in four places that
used to write it down.) Two kinds dominated — per-spell talents needing a spell school this
simulator does not record, and stat-pipeline talents (Toughness, Vitality) whose route runs through
`calculateStats`, which is the owner's open decision. A talented estimate still reads low.

The gains are deliberately modest — **+1.5% to +7.6%** — because only the character-global half is
expressible. Per-spell talents (Ignite, Shadow Weaving, Ruin) need a spell school and a per-spell
coefficient, neither of which exists here, so **45 groups are refused by name**. The exception is
**Meditation**, which changes what a *stat* is worth: it takes a Holy Priest's mid-cast regen from
**11.6 to 24.6 mana/sec**, and Spirit stops pricing at zero.

**The documentation was then audited end to end**, which found more rot than the code did. `ROADMAP.md`
was 13 days stale and still described the *pre-ingest* era — "item stat blocks are best-effort
approximations", "no talent scaling anywhere", a `training-sword` bug fixed by deleting the fictional
item, and `src/data`, which no longer exists. `README.md` still said "No talent trees". The generated
Known Limitations still called the catalogue "largely representative sample gear".

**Six process patterns were recorded in `ROADMAP.md` under "How decisions get made here"**, and
eight new entries in the Decision Log. They are written as process rather than outcome because the
outcomes keep changing and these have not: measure before designing, plumbing before data, verify
before correcting, coverage is not completeness, a caveat needs something that fails, and falsify an
invariant before trusting it.

**Buff exclusivity was the last correctness gap, and the biggest** (2026-08-19, spotted by the repo
owner using the tool). One Paladin credited a raid with **all five Greater Blessings and all three
auras**; one Warrior with both shouts. `domain/buffs/buffExclusivity.ts` now caps each group at the
number of providers, in a stated priority order, and records whether the constraint is a **game
rule** (Paladin blessings and auras — both quoted from tooltips) or a **raid convention** (Warrior
shouts — neither tooltip states exclusivity, so this is what rosters actually run rather than what
the client enforces).

The planner also gained a **fillable header** — title, date, start time, description — drawn onto the
exported PNG at a deliberate type scale: title largest, when it is next, description smallest. That
work also fixed a real export bug the owner had hit: the filename was constant, so every export
after the first landed as `…(1).png` and opening the plain name returned the *first chart ever made*.

**`TALENT_POINTS_AT_70` was 61 all along and the code said 41** (fixed 2026-08-19, spotted by the repo
owner). 41 is the points needed to reach the bottom of *one* tree; the total available at 70 is 61.
The old comment gave the right derivation and the wrong answer — "one per level from 10 to 70" is 61
levels. Anchored rather than recalled: Wowhead's **level-60** Classic guides publish builds as 17/34/0
and 20/31/0, all summing to **51**, and 60 − 9 = 51. Same formula gives 61 at 70.

**That page was reached through a `/tbc/` URL and served Classic** — title "WoW Classic", 71
`/classic/` links, zero `/tbc/` ones. The same wrong-expansion redirect this file already records for
the enchant guides. Its 51 is right *for level 60*; taking it as TBC's figure would have swapped one
wrong number for another.

**Raid builds are a raidcomp-local concept, deliberately not new `TbcSpec` members** (2026-08-19). A
roster asks *what are you bringing tonight*, which distinguishes a bear from a cat where a gear
planner does not. Widening `TbcSpec` would have meant inventing a BiS list and a talent tree for
something Blizzard never shipped as a spec, so `RaidBuild` maps back to a real `(class, spec)` pair
and **buff coverage matches on that pair, never on the build** — a bear and a cat are one talent tree
in two forms and bring the same Leader of the Pack. **Role is the one axis that does differ**, and
reading it from the spec is what made a seated bear report "0 Tank".

29 builds: 27 specs, with Feral *replaced* by Bear and Cat, and Dreamstate *added* alongside
Restoration. The difference matters — an earlier version had Dreamstate replacing Restoration, which
silently removed Restoration Druid from the picker.

**Dreamstate does not bring Moonkin Aura, and that is the fact most likely to be got wrong.** It is a
**Balance** talent at row 6 (*"Regenerate mana equal to 10% of your Intellect every 5 sec, even while
casting"*), so the build spends ~25 points in Balance and the rest in Restoration — which makes it
tempting to model as Balance. But the aura only radiates in Moonkin Form, and a druid in Moonkin Form
cannot cast healing spells in TBC, so a Dreamstate healer is never in the form that grants it.
Modelled as Restoration, asserted both ways.

**Spec icons are curated, not derived.** The deepest-talent rule was deterministic and
unrecognisable — `inv_sword_11` for Protection Warrior, `inv_misc_head_dragon_01` for Fire Mage. They
are now the conventional TBC spec icons, and `fetch-icons.mjs` downloads every name so a typo cannot
ship as a broken image. **Build icons live in their own map** and were initially left out of that
fetch, which named the bear paw without ever downloading it.

**The planner then gained icons, drag-and-drop and player names** (2026-08-19, by request). Specs and
buffs both render real artwork; granted buffs sit under each group as an icon row, the way Wowhead
shows them, because 24 buff names under one group is a wall of text nobody reads.

**A spec has no icon of its own in TBC.** The convention is the tree's deepest talent — Mangle for
Feral, Shadowstep for Subtlety, Avenger's Shield for Protection Paladin — so spec icons are *derived
from talent data already in the repo*, with the source talent recorded so the choice stays auditable.
Buff icons come from each spell's id-keyed Wowhead payload, cross-checked on `name_enus`.

**One icon looks like a bug and is not.** Greater Blessing of Might's file is literally
`spell_holy_greaterblessingofkings` — Blizzard reused a misleadingly named asset. An earlier pass
assumed the parser had grabbed a neighbour and nearly "corrected" accurate data. A test now pins it,
including that Kings itself uses the *different* `spell_magic_` file.

**Two real bugs surfaced only by driving the UI**, neither visible to `tsc`. The name field was
uncontrolled, so any roster re-render discarded what had been typed; it is controlled now. And
`loadRoster` validated each seat by rebuilding it from class and spec alone, **silently dropping every
player name on reload** — the roster came back looking correct, just anonymous.

**Then the raid planner was rebuilt around groups, because the first version was wrong about TBC.**
24 of the 33 raid buffs are **party-scoped** — every totem, every aura, both Warrior shouts, Arcane
Brilliance, Gift of the Wild — and reach only the caster's group of five. Treating them as raid-wide
told a raid leader Battle Shout was covered when **five of twenty-five** players had it. In TBC,
composition *is* group assignment, which is exactly why Wowhead's tool has groups.

The scopes are **sourced, not recalled**: `tools/ingest/ingest-buff-scope.mjs` reads each spell's own
tooltip. Battle Shout says "all party members within 20 yards"; Greater Blessing of Might says "all
members of the raid or group". 38 of 39 resolved from the tooltip alone; Unleashed Rage is a cited
override because spell 30806's page carries no description at all. Final split: **Party 24, Raid 5
(exactly the Greater Blessings), Single 4, Target 6.**

The planner is now a seating chart — five groups of five, party buffs listed under each group — plus
**roster persistence** and a **PNG export**. The image deliberately carries the seating only: on
screen the buff lists are the decision surface, but what a raid wants pasted into Discord is "am I in
group 3", and forty lines of buff annotation would bury it.

**A raid-composition planner was added** (2026-08-19, by request, modelled on Wowhead's TBC tool). A
fifth section: pick 10 or 25, add specs, see which of the 33 raid buffs and 8 target debuffs the
roster actually brings, plus role balance and what one more seat would buy you.

**It was cheap for one reason worth repeating: the data was already sourced and already correct.**
The feature invents nothing — it is the same 33 buffs and 6 debuffs the Buffs panel shows, each cited
to a spell rank. And it is the surface where **`notModelled` stops mattering**: 15 of the 33 cannot be
expressed as a stat change, so `calculateStats` can only apply 18 — but a raid leader planning around
Bloodlust does not care whether the simulator can price it. This is the first place that dataset is
worth all of itself.

**The one real change underneath was typing `providedBy`.** It was a display string — "Warrior",
"Feral Druid" — which is fine for printing and wrong for matching. Coverage now compares
`providedByClass` and `providedBySpec` exactly, because the failure mode of a near-miss is silent:
the buff is never credited, coverage under-reports, and a raid leader recruits for a seat they had.
The display string is now *derived* by `describeProvider`, so the two cannot drift. All 39 entries
round-tripped back to their original strings before the old field was removed.

Then, on the owner's call, **main-hand and off-hand picks were separated into their own rankings.**
A one-hander is catalogued `Main Hand` but is legal in either hand, so every one-hander the guide
ranked under "Off Hand" was being filed as a main hand — a Fury warrior's Main Hand read
`#1 #1 #2 #2 #3 #3 #4 #4`. The section now decides the slot unless the item cannot go there, six
entries move, and ranks are made dense per slot. **Rank density is now asserted across every list**,
which was not possible before.

The Simulation tab is **still hidden**; that decision was deliberately left to the repo owner, and
was re-confirmed on 2026-08-18.

Repo: `C:\Users\josep\Projects\Project Defeat` (moved out of OneDrive on 2026-12-21), on GitHub as
`josephevenson08/project-defeat`. Working tree is clean apart from `Untitled.canvas`, which is the
owner’s own file — leave it alone. **Read `git log -1` for the current commit rather than trusting a
SHA written here**; this line has named a stale one twice.

---

## Live site

**https://josephevenson08.github.io/project-defeat/** — deployed by `.github/workflows/deploy.yml`
on every push to `main`, gated on `tsc`/`lint`/`build`. Playwright is deliberately not run in CI (it
needs browser downloads and a dev server); it runs locally before a push, which is what the commit
gate rule below is about.

`vite.config.ts` sets `base` **for builds only**. Pages serves this as a project site under
`/project-defeat/`, but the dev server and the whole Playwright suite address the app at `/`, so
setting `base` globally sends every test to a path nothing serves.

## Rules

- **Push to `origin/main` after each completed feature.** No branches or PRs unless asked.
- **Refresh the daily log before the last push of a session: `npm run changelog`, then commit
  `CHANGELOG.md` on its own.** The owner reads it on GitHub to see what was worked on each day.
  The generator skips commits that touch only `CHANGELOG.md`, which is what lets a refresh commit
  exist without making the file permanently one commit behind — so commit it *alone*, or the
  refresh will list itself and the next run will change the file again.
- **`git fetch` at the start of a session, and again before pushing.** The owner edits on GitHub
  directly and it is not a one-off: README fixes on **2026-09-15** and **2026-09-19** each left
  `origin/main` a commit ahead. Fast-forward *before* committing — once there is a local commit the
  branches have diverged and it takes `git pull --rebase` instead, which refuses to run while
  anything is unstaged. `git -c rebase.autoStash=true pull --rebase origin main` handles that and
  puts the owner's own files (`.obsidian/graph.json`) back untouched. Their edits are theirs:
  rebase onto them, never over them.
- **Gate commits on the real test exit code**, never a piped `tail` — the pipe reports the tail's
  status, and a red commit was pushed that way once.
- **Do not edit `src/` while the suite is running, and do not read its progress with `tail`.** Two
  separate traps, both hit on 2026-08-18. Editing during a run triggers Vite HMR on every open page
  and took the suite from **8.9m to 19.6m** — comment-only edits, so the result stayed valid, but a
  behavioural edit mid-run would have produced a result describing no version of the code. Do
  doc-only work while it runs, or wait.

  The second trap looks exactly like a hang: the line reporter overwrites one line with cursor-up
  codes (`\x1b[1A\x1b[2K`), so `tail` on the redirected file shows whatever chunk it lands on and can
  sit at the same test number for minutes while the run advances normally. `grep -o "\[[0-9]\+/[0-9]\+\]"
  | sort -n | tail -1` reads the real position; `stat -c %y` on the file distinguishes a stall from a
  slow test in one command.
- **If a test run dies partway with `ERR_CONNECTION_REFUSED`, it is the dev server, not the tests.**
  Seen twice in a row from a worktree: tests 1-40 pass, then every remaining test fails to reach
  127.0.0.1:5173 because the Playwright-managed Vite server has exited. The fix is to start the
  server yourself on 5173 first — `reuseExistingServer: true` means Playwright adopts it instead of
  managing its own — after which the full suite passes. Read the exit code, but read the *failure
  mode* too: a dead server and a broken assertion both come back as exit 1.

  **One cause is now known: never run two suites at once.** `reuseExistingServer: true` means the
  second run adopts the first run's server, and when the first finishes it takes that server down
  mid-flight, so the second collapses into `ERR_CONNECTION_REFUSED` from wherever it had got to.
  Start one server by hand and run one suite against it.
- **Line endings: check, never assume — and `git ls-files --eol` is the only answer worth trusting.**
  `core.autocrlf` is **true** here, so *every* file is stored LF in the index and the working-tree
  copy is whatever last wrote it. That means the working-tree endings drift: this file and
  `tests/planner.spec.ts` are currently `w/crlf`, `README.md` and `src/App.tsx` are `w/lf`, and a
  fresh clone would hand you CRLF for all of them. An earlier version of this rule asserted
  "planner.spec.ts is LF" as a fact about the repo; it was only ever a fact about one working tree at
  one moment, and it stopped being true without anything going wrong.

  What still bites is the same thing in either direction: a pattern containing `\n` matched against a
  CRLF file finds nothing and "succeeds". So run `git ls-files --eol <path>` before any scripted
  edit, and prefer patterns that cannot care — single-line matches, `\r?\n`, or appending with the
  endings the file already has. **Committed bytes are unaffected either way**, so a working-tree flip
  is not itself a defect to chase.

- **A scripted edit must count what changed, not what it meant to change.** This cost a full test
  run: a script that inserted a line after `await openApp(page)\n` incremented its counter on the
  *marker test* and then called `.replace()`, which matched nothing against the CRLF working tree. It
  cheerfully reported "4 tests patched" having written the file unmodified, and the failure only
  surfaced two ten-minute suites later. Compare the string before and after, report from that, and
  verify the result with an independent `grep` rather than trusting the script's own tally.
- **`npm run brain` must stay idempotent** (a second run reports `0 written`). The repo lives in
  OneDrive, so churn matters.
- **Wowhead rate-limits (HTTP 403)** once a run checks several candidate pages per lookup. Every
  ingest script caches to `tools/ingest/.cache/` — reuse it rather than re-fetching.
- **Leave `Untitled.canvas` alone**, it's the user's own file.
- **Never invent data.** Anything not read off a real source gets `needsVerification: true`. This
  project's whole history is recovering from plausible-looking invented values.
- **A caveat needs something that fails when it stops being true.** Six user-facing statements were
  found *wrong* in one session — `featureFlags.ts`, the rotation summary's list of unmodelled rage
  sources, the stat-weights "haste is not modelled" flag, the upgrade finder's "most of this catalog
  is estimated", a restored encounter target the player could not change, and a tank note that
  implied talents were counted. **Every one was true when written.** Closing a gap never forces the
  text describing it to change, so the text rots silently — and a confident wrong caveat is worse
  than no caveat. Write the assertion with the sentence: a flagged-unmodelled stat must score zero,
  the "two specs" figure must match the ability data, and so on.

  **`featureFlags.ts` then rotted a second time, one day after being fixed** (found 2026-08-18,
  §1) — so the rule's real lesson is that *fixing* an instance buys nothing on its own. Only the
  assertion does. Prose corrected without one has a demonstrated half-life here of about a day.

  **A count in prose is the same defect wearing different clothes.** "7 caster and 2 healer specs"
  appeared in this file twice, in `featureFlags.ts` and in a test comment; the real split is 9 and 5,
  with 2 tanks, and nothing had to change for it to become wrong — it was miscounted at writing and
  then copied. Counts belong in assertions computed from the data, which is the same rule the repo
  already states as "counts are computed, never written into prose".

## Verify you're where this describes

```bash
npx tsc -b                            # exit 0
npm run lint                          # exit 0
npm run build                         # exit 0
npx playwright test --reporter=line   # 274 passed, 0 skipped, 0 failed
npm run brain                         # "all wikilinks resolve"
npm run brain                         # "0 written" — idempotent
npm run changelog                     # "unchanged" once the log is committed
```

---

## What the app is

A local-first React + TypeScript + Vite planner for WoW TBC Classic, targeting Phase 2 (SSC/TK,
Tier 5). No backend, no runtime network calls — typed data and generated JSON in the repo.

**Layout:** intro → a **section picker** (Character Planner / Raid Composition / Spec Tier Lists / Raids / Professions)
→ the chosen section, with a tab bar for moving between them afterwards. Discord skeleton underneath:
a left rail, one main pane, popups layered over rather than modes you travel between. Tesla's
restraint in the palette, Nothing's detailing: flat surfaces, hairline rules, tracked uppercase mono
labels, tabular figures, no gradients.

**The planner is a second level of tabs** — Gear / Talents / Ranked Gear / Build — each rendering
only its own panel. See §2b for why, and for the measurements behind it.

**The rail is section-specific.** Planner: the character selects plus the stat readout. Raids: the
raid switcher. Raid Composition, Tier lists and Professions: none. A rail of numbers beside a loot table would describe
something not on screen. The stat rail is also **scoped to the spec** — 12 rows on a Fury Warrior
rather than 26 — with a "show all" toggle; again §2b.

**Entering the planner runs character creation** — four steps, faction → race → class → spec, each
committing immediately so an earlier change re-narrows everything after it. A restored build skips
it; the rail's "Start over" reopens it.

**Colour policy:** item quality colour is information, not decoration, so it stays and everything
else is near-monochrome *specifically so quality reads first*. Socket colours likewise. Role accents
keep a muted hue. Audited: the only saturated colours anywhere are item quality and the warn amber.

## The data

Every dataset is real and from a pinned source. Regenerate any of them:

```bash
node tools/ingest/ingest-items.mjs              # 4,489 items from wowsims/tbc @3301fca5
node tools/ingest/supplement-items.mjs          # +23 Wowhead-only items
node tools/ingest/ingest-gems-enchants.mjs      # 212 gems, 79 enchants
node tools/ingest/supplement-enchants.mjs       # +15 Wowhead-only enchants
node tools/ingest/ingest-consumables.mjs        # 31 flasks/elixirs/foods
node tools/ingest/ingest-bis.mjs                # BiS rankings, 27 specs
node tools/ingest/ingest-bis-recommendations.mjs # gem + enchant picks per spec
node tools/ingest/validate-sample.mjs --sample 32 --max-phase 2 --quality Epic
node tools/ingest/reconcile-curated.mjs --check-wowhead
node tools/ingest/ingest-talents.mjs --class Warrior  # one class; 9 classes = 579 talents
node tools/ingest/ingest-talent-builds.mjs      # wowsims raiding builds for 17 of 20 DPS specs
node tools/ingest/ingest-node-spawns.mjs        # 45 gathering nodes, 14,091 spawn coordinates
node tools/ingest/link-raid-loot.mjs            # links raid loot to the catalogue by exact name
node tools/ingest/wowhead-lookup.mjs --spell-name "Battle Shout"  # read-only lookup aid
node tools/ingest/ingest-buff-scope.mjs         # party vs raid scope for all 39 buffs/debuffs
node tools/ingest/ingest-raidcomp-icons.mjs     # 39 buff icons + 27 spec icons (deepest talent)
node tools/ingest/ingest-tier-lists.mjs         # 3 spec tier lists, 28 placements
node tools/ingest/ingest-item-effects.mjs       # 49 trinket/weapon procs and on-use effects
node tools/ingest/ingest-meta-gems.mjs          # colour conditions for all 18 meta gems
node tools/ingest/ingest-icons.mjs              # icon *names* for 4,741 items and gems
node tools/ingest/fetch-icons.mjs               # the artwork itself -> public/icons/ (1,238 files)
```

| | Was | Now |
|---|---|---|
| Items | 230, inferred | **4,554** merged, validated |
| BiS entries | 463, only 2 deeper than rank 1 | **1,428** across 27 specs |
| Gems | 11 | **212** |
| Enchants | 22 | **91** |
| Consumables | 14 | **31** |
| Gem/enchant recommendations | none | **107 + 274** |
| Raid buffs | 14, all unverified | **33**, each cited to a spell rank |
| Target debuffs | 6, all unverified | **6**, each cited to a spell rank |
| Tier set bonuses | 9 sets, partly paraphrased | **34 sets** (T4 + T5), 71 bonuses, verbatim |
| Talents | none | **579** across all 9 classes, 27 trees |
| Talent *effects* | none | **49** across all 9 classes, reaching all 27 specs |
| Spec tier lists | none | **3 lists**, 28 placements, all 27 specs |
| Icons | none, two-letter glyphs | **1,609 files** vendored, 2.8 MB — items, gems and talents |
| Item effects | 14 curated, 0 ingested | **55 items**, 46 of 175 trinkets |
| Meta gem conditions | never checked | **18 of 18**, enforced and explained in the panel |

---

## Findings worth not rediscovering

- **The old catalogue was inferred, not sourced.** Of 98 hand-written entries matching an ingested
  item, 87 disagreed; all 119 verifiable conflicts went to live Wowhead tooltips and scored
  **curated 0, ingested 119**. `sampleItems.ts` is now a *provenance* layer only — drop location,
  roles, crafting, trinket effects. Never add mechanical data there.
- **TBC gem colours are not socket colours.** Sockets are Red/Yellow/Blue/Meta; gems add three
  hybrids and they are the majority (118 of 212). `gemFitsSocket` encodes it: a hybrid counts as
  *both* its component colours.
- **Wowhead guides are client-rendered but their source is in the served HTML** as escaped BBCode
  inside the page's JSON. Parsing that beats driving a browser and is reproducible.
- **Wowhead redirects can serve the wrong expansion.** Several spec-specific enchant-guide URLs 301
  to the *Cataclysm* version. `ingest-bis-recommendations.mjs` checks each page's title; TBC pages
  say either "TBC Classic" or "Burning Crusade Classic 2.5.1".
- **Names are the classic trap.** Ingestion corrected "Cataclysm Headguard" → *Cataclysm Helm*,
  "The Nexus-Key" → *The Nexus Key*, "Voidheart Cover" (fictional) → *Voidheart Crown*, and
  "Elixir of Major Fire Power" → *Elixir of Major Firepower*.
- **Three BiS slots have no ranking, correctly** — Feral and Retribution swing two-handers, and the
  Holy Paladin guide publishes no Libram section. Recorded in `RANKING_GAPS` in the test file.
- **The raid buffs were the last invented dataset, and five of the fourteen were wrong** — not
  approximate, wrong. Gift of the Wild was modelled as +5% to all stats when it is a flat +14; Wrath
  of Air Totem as spell haste when it is spell power (haste is the WotLK version of that totem);
  Totem of Wrath as 141 spell power when it grants none at all. Now 33 entries, each with the
  `spellId` of the rank its numbers were read from.
- **Wowhead's *listing* page is what makes spell selection unambiguous.** The earlier attempt failed
  partly on picking the right spell. `/tbc/spells/name:X` carries rank, level and required class per
  row, which is enough to take the max rank a raid uses and reject the NPC copies. The rows live in
  a `var listviewspells = [...]` assignment in the served HTML — the `new Listview({...})` call
  further down only references the variable, so reading that call gets you an identifier, not data.
  The rows are JS object literals, not JSON (`quality:-1` is unquoted), and spell names contain
  colons, so bare keys have to be quoted with a scanner rather than a regex.
- **Individual spell pages carry the tooltip in `g_spells[<id>].tooltip_enus`**, and item pages in
  `g_items[<id>].tooltip_enus` — an item tooltip embeds its whole set listing and every "(2) Set:"
  line, so one piece sources a set's bonuses. Both are far more reliable than the prose the old
  parser was fighting. `tools/ingest/wowhead-lookup.mjs` does the fetching, decoding and
  rank-disambiguation; it prints and writes nothing, because the reading is the part that has to
  stay human.
- **"Improved <totem>" spell names in the 37xxx range are Tier 4 set bonuses, not talents.** 37223
  "Improved Strength of Earth", 37210 "Improved Mana Spring Totem" and 37212 "Improved Wrath of Air
  Totem" are the Cyclone 2-piece bonuses. This is easy to get backwards because the real talents
  reach similar numbers by a different route — Enhancing Totems (2 ranks, +15%) takes Strength of
  Earth to the same 98 the set bonus reaches by adding a flat 12. The talent that raises Mana Spring
  is called **Restorative Totems**, not "Improved Mana Spring Totem"; there is no Improved Wrath of
  Air Totem talent at all.
- **The upstream item database is the game's item table, not a list of wearable gear — and that put
  encounter props in every default loadout.** `getDefaultItemForSlot` picks by highest item level, so
  before `domain/gear/obtainability.ts` existed **all 27 specs opened holding one of Kael'thas's
  Tempest Keep encounter weapons**. Every stat total, simulation and stat weight in the app started
  from a weapon that cannot be held, and the upgrade finder never proposed a weapon because nothing
  beats ilvl 175. The evidence is in the data, not recall: those seven are the **only** items at ilvl
  175 in a 4,505-item catalogue, eleven levels above ilvl 164, which is Sunwell and the highest
  obtainable gear in all of TBC. Trashbringer is likewise alone at 155 with no Wowhead source tab.
  Excluded at `isItemAllowedForCharacter` **and** in `defaultGear.ts`, because the starting set is
  built before any character exists and never passes through that gate.
- **Two tests were codifying that bug** and are worth not "fixing" back: one asserted Warp Slicer was
  a Combat Rogue main-hand option, and one required the upgrade finder to flag at least one row as
  resting on estimated stats. The second stopped holding for the *right* reason — Fury Warrior's
  defaults became real sourced epics, so its upgrades compare sourced against sourced. Fury is the
  only one of 27 specs in that position, and a domain test now pins that the disclosure still fires
  for the other 26.
- **The default gear set used to equip a two-hander and an off-hand at once — in 18 of the 27
  specs.** `defaultGear` fills each slot independently by highest item level, so a Fury Warrior
  opened holding a two-handed sword *and* a one-handed mace, and every caster a staff *and* a sword.
  Not cosmetic: the off-hand's stats were counted (+52 attack power for melee, +28 stamina for
  casters) and `isDualWield` added a whole phantom off-hand's white damage on top. Fixed —
  `twoHanderOccupiesOffHand` plus an `EMPTY_OFF_HAND` placeholder, applied in `defaultGear`, in
  `normalizeGearForCharacter` and in `applyWeaponSlotRules` on every manual gear change. Melee DPS
  fell to its honest value: **Fury 196.5 → 165.6, Arms 233.7 → 203.2, Combat Rogue 205.6 → 185.6**,
  and Combat Rogue then fell again to **157.4** when the proficiency fix below took its two-hander
  away and gave it two one-handers. Feral is unchanged, correctly, because cat form swings its own
  weapon.

  **Those were the current figures against the 10,643-armor target.** They were then 192.3 / 236 /
  185.6-ish against 7,700, and moved again on 2026-08-20 with the sourced base stats (Fury 215.3) — the fix they describe is still real, but read the numbers as a record of
  what that fix did rather than as today's readouts.

  **The reverse rule is what the first attempt got wrong, and it is the subtle half.** An empty off
  hand is legal *only* beside a two-hander, but the placeholder passes `isItemAllowedForCharacter` —
  it has no restrictions to fail — so nothing ever replaced it. Switching to a one-handed spec left
  the slot empty forever, which cost a **Protection Warrior its shield** and with it every block term
  in Effective Health. `normalizeGearForCharacter` now refills an empty off hand whenever the main
  hand is not two-handed, and a test asserts both directions.

  `EquippedGear` is a `Record<GearSlot, EquippedSlot>`, so "empty" is not otherwise representable —
  hence a placeholder rather than an optional slot, which would have rippled through every consumer.

  **The fix surfaced two more real bugs**, both of which had been hiding behind the illegal pairing:

  - **Rogues were being handed two-handed weapons.** TBC gives one- and two-handed swords, axes and
    maces the *same* `weaponType`, so "Rogues may use swords" silently admitted two-handers, and the
    default Rogue opened holding Twinblade of the Phoenix. The same hole would offer a Mage or
    Warlock a two-handed sword, since neither class's illegal list mentions swords at all.
    `TWO_HANDED_PROFICIENCIES` now states, per class, which types are legal in two-handed form —
    Rogue is an empty set, deliberately, because "none at all" is the rule.
  - **The upgrade finder recommended upgrades that cannot be equipped.** With the off hand held shut
    by a two-hander it holds `EMPTY_OFF_HAND`, so every one-hander in the catalogue scored as an
    enormous gain against nothing and topped the list at **+31 DPS** — an upgrade the player cannot
    take, and one `applyWeaponSlotRules` undoes the moment they try.
- **Melee haste used to reach no output at all** — `weaponDiceToWhiteDps` is `avg/speed` and
  `attackPowerToWhiteDps` is `AP/14`, and neither read `hasteRating`, so the rail displayed a stat
  that did nothing and the stat-weight engine priced it at exactly zero. Fixed: white damage scales
  by `(1 + haste)` and rage income with it. **It changes no current number**, because only 78 of
  4,554 items carry melee haste and none is Phase 2 raid gear — so the test injects 158 rating
  (exactly +10%) rather than equipping something. Worth knowing before "fixing" it again: the
  absence is real TBC, not missing data.
- **Icon names come from the upstream the catalogue already uses, not from scraping Wowhead.**
  `assets/item_data/all_item_tooltips.csv` in wowsims/tbc, at the same pinned commit, carries an
  `"icon"` field for ~30,000 items — one request for the whole mapping. Two dead ends first: wowsims'
  `all_items.go` has no icon field at all, and Wowhead's item *listviews* carry `displayid` rather
  than an icon name, cap out around 1,720 rows, and apply their URL category filters client-side —
  `/tbc/items/head/quality:4` and `/tbc/items/quality:4` return byte-identical HTML.
- **`allItems` is 4,515 while `itemCatalogue.json` is 4,489** (2026-12-21, after 16 placeholder rows were left
  out of the ingest; it was 4,531 against 4,505 the day before). This figure read **4,560** until
  2026-08-19, and the six-item drift is fully accounted for rather than merely corrected: **four**
  fictional curated items were deleted (curated 230 → 226) and **two** real ones — Choker of Vile
  Intent and The Sun King's Talisman — were given their `wowItemId`, so they now *match* an ingested
  row instead of merging as separate entries. Read the count off `catalogueMeta.mergedCount`, which
  is computed, rather than from prose. `itemCatalogue.ts` merges the ingested
  catalogue, the Wowhead-only supplement and the curated provenance layer. Any script deriving a
  per-item dataset must read `allItems`, not the JSON — reading the JSON silently missed "Blessed
  Book of Nagrand", which reached the paperdoll with no icon.
- **Raid loot notes reading "not yet in the item catalog" went stale without anything editing them.**
  That data was written when the catalogue held 230 hand-written items; it now holds 4,554, and 85 of
  the 124 unlinked entries named an item that was already present. They carried no `itemId`, so they
  drew the `??` frame and the note was simply false. `tools/ingest/link-raid-loot.mjs` links by exact
  unique name — never guessing where a name matches two items — and trims only that one stale
  sentence, so notes carrying something else real ("Wizard of Oz variant only") keep it. Resolution
  went 148 → **233 of 272**; Karazhan 19 → 35 of 45. The remaining 39 are correctly unresolved:
  mounts, enchanting formulas and tier tokens are not gear and should not draw a gear icon.
- **One provider supplies ONE buff from an exclusive group, and ignoring that was the largest
  over-credit this tool ever had.** A single Paladin used to credit a raid with **all five Greater
  Blessings and all three auras** — the difference between bringing one Paladin and bringing four,
  reported as "you are fine". Both are game rules with tooltip evidence: spell 27141 says *"Players
  may only have one Blessing on them per Paladin at any one time"*, and rank 8 Devotion Aura says
  *"Only one Paladin aura can be active per Paladin"*. `domain/buffs/buffExclusivity.ts` caps each
  group at the provider count, in a stated priority order.
- **`basis` on an exclusive group is load-bearing, not decoration.** Paladin blessings and auras are
  **game rules**; Warrior shouts are a **raid convention** — neither shout tooltip states exclusivity
  and wowsims applies both independently, so one warrior *could* maintain both. Raids do not, so the
  planner models one shout per warrior and says outright that this is a default rather than a
  mechanic. Keeping the two labels distinct is what stops an opinion hardening into a fact.
- **Exclusivity is per group, not per raid.** Two warriors in one party cover both shouts; the same
  two split across two parties give each party one. That is the seating decision the tool exists to
  make visible, and it is why `coverageForGroup` applies the constraint separately from `sectionFor`
  — it originally had its own loop and missed it, so a lone Fury warrior showed both shouts in the
  group row and one in the checklist.
- **The exported PNG wrote the same filename every time.** `25-player-raid.png` for every roster ever
  made, so each new export landed as `…(1).png` and opening the plain name gave you the **first**
  chart you had ever exported — indistinguishable from a stale export. The filename now carries the
  title and date. Separately, `revokeObjectURL` ran synchronously after `click()`, a race that can
  cancel the download outright; it is deferred now.
- **`tests/planner.spec.ts` is NOT type-checked.** `tsconfig.app.json` includes only `src`, so a
  missing import in a test surfaces as a runtime `is not defined` **mid-suite**, minutes in, rather
  than at `tsc`. That has now happened three times. Run the targeted test before trusting a green
  `tsc` on test-only changes.
- **The per-group buff row is party-scoped only, and that reads as a missing buff.** A Druid's Faerie
  Fire lands on the boss, so it is correctly absent from "what group 1 receives" — and correctly
  puzzling if you seated that Druid to get it. The coverage was always right (it shows under Debuffs);
  the problem was purely where a raid leader was looking. Answered with a **per-seat hover card**
  listing everything that player brings, split Party / Raid-wide / Debuffs so the distinction the
  planner is built on survives being answered. Revealed by CSS on `:hover` and `:focus-within`, so it
  needs no JS state and stays keyboard-reachable.
- **A new `.app-shell` rule placed after `.app-shell-no-rail` silently wins the cascade.** Both are
  one class, so source order decides, and the later rule reinstated the 288px rail track on every
  section that has no rail — Raid Composition, tier lists, professions rendered as a ~208px strip
  with the rest of the page empty. Scoped with `:not(.app-shell-no-rail)` now, and falsifying it
  reproduces the 208px exactly.
- **`.content` is a two-track grid and every view is now a single panel**, so a lone panel took one
  track and left the other blank. The talents page showed its three trees in a 557px box, wrapping
  the third underneath. Fixed by spanning a lone panel across both tracks; asserted on rendered
  geometry (all three trees share a `top`) rather than on CSS, because every rule involved was
  individually valid and only the outcome was wrong.
- **Verify a layout change at the width people actually use.** Both regressions above shipped because
  the checks were done at 375px and in a narrow preview pane — never at desktop width, which is where
  the app is used and where both were glaring.
- **`loadRoster` rebuilds each seat field by field, so any new field is silently dropped.** This has
  now bitten twice: `playerName` (restored rosters came back anonymous) and `buildId` (every Feral
  tank came back a cat, and the tank count read zero). Both validated cleanly and looked right.
  Rebuilding is still the correct shape — copying unvalidated storage into the model is worse — but
  **anything added to `RosterSlot` must be added there too.**
- **The app is fluid now, and the floor was the tab bar.** Fixed 940px containers and a hard
  two-column `.content` grid set a ~806px minimum; the last 95px after fixing those was five
  top-level tabs refusing to wrap. Measured at 375px: zero overflow.
- **Greater Blessing of Might's icon file is called `spell_holy_greaterblessingofkings`.** Not a
  mis-read: Blizzard reused a misleadingly named asset, and Wowhead's payload for spell 27141 says so
  with `name_enus` confirming the spell. Kings itself uses `spell_magic_greaterblessingofkings` — a
  different prefix — which is the only thing that makes the two distinguishable. A pass here assumed
  the parser had grabbed a neighbouring entry and nearly "corrected" accurate data; a test pins it now.
- **Raid-planner buffs render as icons, so assert their accessible name, not visible text.** A test
  written against `getByText` passed while the buffs were text rows and broke the moment they became
  icons. `getByAltText` is the stronger assertion regardless: an icon with no alt text fails it, and
  fails a screen reader for the same reason.
- **A "+9" in the raid planner's suggestions is buffs *and* debuffs together.** A Holy Paladin covers
  **8 buffs and 1 debuff**, and reading that as nine buffs is a mistake the first version of its own
  test made. The two counters are separate on screen; only the suggestion list totals them.
- **Suggestions collapse only where specs are genuinely interchangeable.** All nine Paladin entries
  are class-wide, so Holy, Protection and Retribution add an identical set and render as one "Any
  Paladin" row. The three Shaman specs do *not* collapse — each adds the same seven class totems plus
  one thing only it brings — and their spec-specific entry is sorted **first** so the truncated list
  shows the difference. Before that, three rows led with the same four totems and looked like a
  duplication bug while actually describing three different recruitment problems.
- **The app has a fixed minimum width of about 806px and is not mobile-responsive.** Measured at a
  375px viewport, every section overflows to the same figure, so this is a property of the shell
  rather than of any one panel. Worth knowing before "fixing" a panel that is merely matching it.
- **The ten files in `src/domain/raids/` were marked read-only on disk**, alone in the whole repo —
  an artifact of the worktree agent that created them on 2026-07-30. Any scripted edit there fails
  with `EPERM` until the attribute is cleared. Nothing else under `src/` has it.
- **The Phase 2 gate was real but partial, and the hole was every path that resolves an item by id**
  (2026-08-19). `defaultMaxPhase = 2` is applied inside `getItemsForSlot`, so the picker, the default
  set and the upgrade finder were always correct — the catalogue carries **1,196 later-phase items**
  (540 P3, 137 P4, 519 P5) and hides all of them. But `getItemById` / `getItemByWowItemId` are bare
  map lookups, and three surfaces used them: the Ranked Gear panel's **working Equip button**,
  restoring a saved build, and importing someone else's. Gear the Gear panel refuses to list could
  sit equipped and be counted in every stat total.

  **Item level is not the test, and an ilvl rule would have been wrong.** Tier 5 tops out at 141, but
  **Embrace of the Twisting Nether** and **Bulwark of the Ancient Kings** are genuinely Phase 1-2
  crafted epics at **ilvl 146**. The `phase` field is the authority; ilvl is a red herring. (The only
  other things above 141 are the eight already excluded as unobtainable.)

  Fixed with `isWithinDefaultPhase` applied at the three id-resolving paths, kept deliberately
  separate from `isItemAllowedForCharacter` — build import reports "is Phase 3 gear" rather than
  "isn't legal for a Beast Mastery Hunter", because the item *is* legal and the reason is the phase.
- **Wowhead's Phase 2 BiS guides rank five items Phase 2 cannot reach**, labelled in their own notes
  as "Optional", "Alternative" and "Seasonal". Both were verified to their real source rather than
  trusted from the phase number, because getting it backwards deletes legitimate rankings:

  - **Band of Eternity** (29294/29298) rewards the quest *Champion's Pledge*, which requires **Scale
    of the Sands** — the Mount Hyjal faction, and Hyjal is **Phase 3**. The quest text gives it away:
    the ring "will grow in power as you prove yourself to the Scale of the Sands", which is the
    29294 → 29295 → 29296 upgrade chain.
  - **Hailstone Pendant** (35511) comes from the **Ice Chest** that **Ahune** drops in the Slave Pens
    during the Midsummer event, added in **2.4** — Phase 5.

  wowsims' phase values are right in both cases. The entries are dropped in `bisLists.ts` rather than
  greyed out in the panel, because those rows carry an Equip button and the Gear panel will not list
  the items — so keeping them offers gear the rest of the app then refuses to acknowledge.
  `excludedByPhase` exports the count (**5**) so the filter is asserted rather than silent.
- **A one-hander is catalogued `Main Hand`, and taking that as the whole answer collided two
  rankings into one slot** (fixed 2026-08-19). The guides publish a "Main Hand" and an "Off Hand"
  section, and **the section says which hand the pick is for** — real information the build was
  discarding, because it let the catalogue's slot win unconditionally.

  The symptom: a Fury warrior's Main Hand read **`#1 #1 #2 #2 #3 #3 #4 #4`**, all four off-hand picks
  stacked on all four main-hand picks, while the off hand showed a *synthesised* fallback list rather
  than the four weapons the guide names for it. Arms read `[1, 2, 3, 3, 4, 4, 5, 6, 7]` the same way.

  **An intermediate diagnosis in this file was wrong and is worth not repeating:** it said the
  duplicates came from "two guide sections, one per weapon style". They do not — every section is
  named after a *slot*. The two-hander/one-hander split inside Arms' Main Hand list (ranks 1-3 versus
  4-7) is Wowhead's own ordering within a single section, and is left exactly as published.

  The rule is now **honour the section unless the item cannot physically go there**, which keeps the
  case the old rule existed for: "Claw of the Phoenix" is ranked in Hunter's *Main Hand* section and
  is off-hand only, so it still moves. `isItemCompatibleWithGearSlot` already encodes the asymmetry.
  **Exactly six entries move**, all one-handers returning to the off hand.
- **Ranks are made dense per final slot, as the last step of the build.** Two things open gaps: a
  phase drop removes a rank, and an item can change slots (Hunter's Main Hand read `#1 #3 #4` with
  nothing to explain the missing #2). Relative order is untouched. Done *after* the off-hand fan-out,
  because that can add entries too. A test now asserts density across every slot of every list —
  which only became assertable once the collision above was fixed.
- **Wowhead's tier lists are markup, not prose, which makes them the easiest ingest in the repo.**
  `[tier-list=rows]` wraps `[tier]` blocks carrying `[tier-label bg=qN]S[/tier-label]` and a
  `[tier-content]` of `[spec-badge=arcane-mage]` slugs. Read the spec from the **badge**, never from
  the `[url guide= hash=]` wrapped around it: on the healer page the Discipline Priest badge sits
  inside a link whose hash says `holy-priest`, because Wowhead publishes one shared Priest healing
  guide. Trusting the hash files Discipline under Holy and silently loses a spec.
- **The same spec can hold two different tier placements, and that is not a conflict.** Feral Druid is
  C-tier on the DPS list and S-tier on the tank list. Tier data is keyed by (role, spec) for this
  reason; the app's own `CharacterRole` is a *different* axis that classifies Feral once, as
  `Physical DPS`, so the two cannot be merged.
- **Wowhead draws tier letters in item-quality colours and this app deliberately does not.** S is
  `q5`, A is `q4`, B is `q3` on their pages. Reusing quality colour to mean "this spec is strong"
  would make the one chromatic signal in this interface ambiguous, so rank reads through the text
  ramp instead. Five tiers against four text tokens is why the rule beside each row steps down half a
  beat after the ink does — without that, B and C rendered identically, which only a measurement of
  the running page caught.
- **wowsims is not infallible where it disagrees with a tooltip.** It models Blessing of Wisdom at
  42 mp5; spells 27142 and 27143 both say 41. That was the only outright conflict across all 33 —
  everything else agreed to the digit — but it is the reason the tooltip is the tie-breaker.
- **The six target debuffs went the same way, and five of the six were wrong.** The three armor
  debuffs were stored as *fractions* of the target's armor (20%, 8%, 5%) and TBC has no percentage
  armor debuff: Sunder Armor is 520 flat per stack (2600 at 5), Faerie Fire 610, Curse of
  Recklessness 800, and they all stack. `armorReductionPercent` was therefore the wrong *shape*, not
  just the wrong number, and is now `armorReduction` in flat points. Winter's Chill was giving +10%
  crit to every caster when it is Frost-only, and Improved Seal of the Crusader was physical-only
  when its tooltip says "all attacks". Curse of the Elements' 10% was the one value that survived.
- **The tooltip-vs-wowsims tie-breaker went unused on the debuffs** — all six agreed to the digit,
  including every number that overturned what had shipped. Two sources agreeing is what makes a
  correction safe to make against data that already looked plausible.
- **Spell school is the thing the simulation cannot express.** Nothing in `SignatureAbility` or the
  simulator records whether a cast is Frost or Shadow, which is the whole reason Winter's Chill is
  `notModelled` rather than applied. Curse of the Elements is school-scoped too but stays modelled
  because it covers every modelled caster except Elemental Shaman. Adding schools would let both be
  exact.
- **Fifteen of the 33 buffs cannot be expressed as stats at all** (threat, maximum health,
  resistances, damage multipliers, weapon procs, timed cooldowns). They carry `notModelled` and
  render without a checkbox rather than being omitted. Adding any of them to the model properly
  means new `StatBlock` fields or simulation plumbing, not a data edit.

---

## What's left

### 1. The simulation's own known gaps

Now visible on the Simulation tab, so its limitations are visible too. Still open: rotations cover
2 specs of 27, and there is no multi-iteration variance or result charting.

**The encounter is fixed and has no controls** (2026-08-15, by request). It was a target-level
select, an armor field, three armor presets and a damage-taken input; the tab exists to gear a
character and press Run, which is what the reference TBC simulators do. One target: **level 73,
7,700 armor**. The panel still *names* it, which is not the same as configuring it — a DPS figure
means nothing without knowing what it was measured against.

Two consequences worth knowing before touching this:

- **The armor was 10,643 and is now 7,700**, settled by the repo owner. While three presets existed,
  10,643 was the one labelled "Heavily armored boss" against 7,700 for "Typical raid boss" — so
  keeping it as the *only* target meant every physical DPS number was quoted against the heavy end.
  **Every DPS figure in the app moved up when this changed**: armor mitigation 50.2% → 42.2%, Fury
  165.6 → 192.3, Arms 203.2 → 236. Both values are community approximations rather than
  tooltip-exact, which is why the encounter still carries `needsVerification`.
- **Damage-taken rage is unreachable from the UI.** `SimulationTarget.damageTakenPerSecond` survives
  with its tests, but nothing sets it, so it is pinned at 0 and Fury's rotation still cannot fund
  Heroic Strike. That is the honest cost of zero configuration.

**Removing a control twice left the state behind it live.** Worth watching for, because both were
invisible until something exercised the second path:

- `App.tsx` went on restoring `target` from the saved build, so a build saved while the presets
  existed came back with 3,500 armor and the panel confidently announced a target the player never
  chose and could not change. `buildSerialization` accepts any `{ level, armor }`, so an *imported*
  build reached it too. `target` is now a constant; it stays in the payload for compatibility and is
  never read back.
- The same shape as §1's stale disclosures below: a change closes one path and leaves a second open.

### The disclosures rot, and that is the pattern rather than the instances

**Four of the simulator's self-descriptions were false in one sitting, all true when written.** The
cause is structural and will recur: *closing a gap never forces the text describing that gap to
change*, so the text rots silently — and on a surface whose case for being shown rests on describing
itself honestly, a **wrong** caveat is worse than no caveat.

**"Will recur" was not a figure of speech — three more were found on 2026-08-18**, the first of them
in `featureFlags.ts` for the second time, one day after that file was corrected. The last three rows
below are that session; the first four are the original sitting.

| Claim | Reality when found |
|---|---|
| `featureFlags.ts`: rage unmodelled, no healer mana, procs unpopulated | all three fixed long before |
| Rotation summary: "Bloodrage, Unbridled Wrath, damage taken, Flurry-driven haste are unmodelled" | all four modelled |
| Stat weights: "Haste Rating — not modeled yet" | modelled, and worth **0.059/pt**, above Agility |
| Upgrade finder: "most of this catalog is still stat-budget estimates" | **96.9% sourced** |
| *(2026-08-18)* `featureFlags.ts` again: talent scaling "reaches the simulation nowhere at all" | wired in one day after the sentence was written; **11 specs** covered |
| *(2026-08-18)* `calculateSimulation.ts`: "Warrior-only for now … covers one class" | **six classes**, 30 effects |
| *(2026-08-18)* Test comment: "ingested for Warrior and Rogue only" | **six classes** |

So each now has an assertion that fails when it stops being true:

- **A stat flagged `notModeledYet` must score exactly zero.** A stat the engine does not read cannot
  move the result, so a flagged stat scoring anything is a self-contradiction. Verified by
  reintroducing the haste bug — it fails naming the stat and the value. Runs across four roles. Only
  the forward direction is asserted: an unflagged stat may legitimately score zero by being capped,
  which is the distinction the panel exists to draw.
- **Exactly 2 specs have multi-ability rotations and 25 are single-ability**, the figure the panel
  prose quotes.
- **The catalogue's sourced share stays above 90%**, as a band so verification work does not break it.

If you add a caveat to any of these surfaces, give it something that fails when it stops being true.

**All three of the reasons `featureFlags.ts` gives for hiding the tab have now been addressed** —
rage, item procs and the healer mana constraint. **The flag's reasoning has been rewritten to match**
(2026-08-15) — it used to claim "rage is not modelled at all", which would have sent the next reader
off to re-fix something already done. The flag's *value* is untouched: whether the numbers are now
defensible enough to show is a judgement, not a blocker, and it has still not been taken.
(Re-confirmed 2026-08-18: still hidden, by the repo owner's decision.)

**Then it rotted again, in the same file, within a day — this is the seventh instance and the
strongest evidence the pattern is structural rather than a run of carelessness.** The 2026-08-15
rewrite closed with "talent scaling … reaches the simulation nowhere at all". True when written.
`37e2cf2` wired talents into `calculateSimulation` on 2026-08-17 and `fba60c8` took them to all 11
Physical DPS specs on 2026-08-18, and the sentence sat there through both. It was the load-bearing
one, too: it is the file the owner reads to take decision #1, and it argued for staying hidden on
the strength of a defect that had been fixed.

**Fixed 2026-08-18, and this time every bullet in that file is pinned by an assertion.** The sharpest
is `tests/planner.spec.ts` → "the caster and healer paths are talent-blind": it scores a Shaman
Elemental and a Paladin Holy with real talent points and requires the result **not** to move.
Shaman and Paladin are chosen because both *have* ingested effects, so an unchanged score proves the
**path** ignores them rather than that the data is missing — a Mage would have passed the test
forever, including after the plumbing landed. Verified by falsification: threading talents into
`calculateCasterDps` makes it fail, naming the caster path.

**The healer mana term** is `domain/simulation/manaModel.ts`, from wowsims `sim/core/mana.go`:
`MP5/5` per second, Spirit regen as `0.001 + Spirit*sqrt(Intellect)*0.009327`, and `Intellect*15-280`
of maximum mana. The load-bearing detail is that wowsims adds Spirit regen **while casting** only
when `SpiritRegenRateCasting` is non-zero, and that comes from talents — so untalented, **MP5 is the
entire regen mid-cast and Spirit prices at zero**. Real TBC, not a shortcut.

The deficit is *reported*, not used to throttle the headline: a healer who casts flat out until empty
and one who paces to the sustainable rate are both real, so picking one silently would swap an
overstated number for a differently wrong one. A Holy Paladin reads 336 mana/sec spent against 6.8
regained. **No time-to-empty is offered** — that needs a mana pool, and class base mana is not in the
wowsims tree at this commit (only `racials.go` is), so `manaFromIntellect` exists and is tested but
nothing divides by it.

**Meta gem activation** is checked now. All 18 TBC meta gems carry a colour condition, read from each
gem's own Wowhead tooltip by `tools/ingest/ingest-meta-gems.mjs`; wowsims models what a meta *does*
and leaves the condition to the player, so it is no use here. Two shapes: minimum counts per colour,
and "more X than Y". Hybrids count toward **both** their colours, meta gems count toward none, and an
unmet meta grants **nothing** rather than a reduced amount. The panel says so in `--warn` amber —
this project has already been bitten once by a gem check failing silently, and a meta failing because
of gems in *other items* is worse again.

**One trap in that ingest:** these Wowhead pages carry user comments, and item 25890's comments
restate the requirements. A loose search of the page text finds player-written text and treats it as
authoritative — only the `g_items[<id>].tooltip_enus` assignment is the item itself. Note it is an
*assignment*, not a JSON key, which is what defeats the obvious `"tooltip_enus":` regex.

**Item effects are no longer one of them.** `tools/ingest/ingest-item-effects.mjs` reads
`sim/common/*.go` from the pinned wowsims commit: **49 effects, 31 on-use and 18 procs**, taking the
catalogue from **0 of 4,505 items** carrying one to 55 overall and **46 of 175 trinkets**. It matters
outside the hidden simulator — `calculateStats` folds an effect in at `duration / cooldown`, so this
moves the always-visible stat rail. Bloodlust Brooch went from 72 attack power to 118: 72 flat plus
278 at a 20/120 uptime.

Two things about that ingest worth keeping:

- **It refuses what it cannot express.** 48 further effects are damage procs, mana returns, mob-type
  conditionals, or grant only Health — which `StatBlock` derives from Stamina and has no field for.
  Those are reported and skipped rather than given an invented stat bonus. Hand of Justice grants an
  extra attack, not stats, and correctly has no effect at all.
- **Procs without an internal cooldown use a procs-per-minute rate.** wowsims expresses some as
  `NewPPMManager(1.0, …)`, meaning one proc a minute on average, so the mean gap is `60 / ppm`
  seconds — which drops straight into `effectUptime`. That recovered Madness of the Betrayer and one
  other that would otherwise have been dropped for having no ICD.
- Curated effects still win over ingested ones. Those were read off real tooltips and several carry a
  `notModelled` explanation this ingest cannot produce — The Lightning Capacitor's charge mechanic is
  the clearest.

**On the low melee DPS — the diagnosis has changed.** This was recorded as "rotation modelling is
the acknowledged gap", but investigating it found the larger cause was an attack-table bug, now
fixed: the player's white and special tables applied **parry and block** to a melee DPS. Both
require the defender to be *facing* the attacker, and a melee DPS is behind the boss all fight, so
against a level 73 target that deleted 14% parry plus 5% block from every swing. Fixing it moved a
Fury Warrior from 125 to 148 DPS at the time and took hit chance from 21.7% to 39.2%. (That 148 is
history, and so is the 165.6 it became after the unobtainable-item and two-hander fixes changed
which weapons it holds. That character read **192.3** after the boss armor moved to 7,700, and
**215.3** since base stats and the attribute conversions were sourced on 2026-08-20.) `attacksFromBehind` is now
a required input on both builders, so a future front-facing caller has to state its position.

**Rage is now modelled, and the result was not the one expected.** `domain/simulation/rageModel.ts`
implements wowsims/tbc `sim/core/rage.go` at the pinned commit — `damage*(3.75/274.7) +
HitFactor*BaseSwingSpeed`, main-hand factor `3.5/2` and off-hand `1.75/2`, doubled on a crit, nothing
at all on a miss but full value on a dodge or parry. Heroic Strike is in the ability data too, from
`heroic_strike_cleave.go`: 15 rage, main-hand damage +176 flat, **unnormalized**, off the GCD, and
`replacesMainHandSwing`.

**It still contributes nothing, and now the simulator says why in numbers.** Auto attacks fund about
**3.1 rage/sec** on the default set — it was 3.7 before the two-hander fix below removed a phantom
off-hand that was generating rage it had no right to — while Bloodthirst and Whirlwind need **7.5**. There
is no surplus for a dump. What is missing is not the dump — it is rage *income*: **Bloodrage,
Unbridled Wrath, damage taken, and Flurry**.

**Haste is now modelled and it is not the unlock it looked like.** White damage scales by
`(1 + haste)` and rage income with it, so the mechanism is in place — but only **78 of 4,554**
catalogued items carry melee haste and **none at Phase 2 raid item level**, which is faithful to TBC
rather than a data gap: the expansion put almost no haste rating on early gear. So modelling it moved
no current number.

**The rage shortfall was blamed on talent scaling. That has now been built and tested, and the blame
was only half right.** Talents reach the simulation as of 2026-08-15. A talented Fury build takes
rage income from **3.4 to 5.4 rage/sec** against the 7.5 Bloodthirst and Whirlwind want — real, and
still short, with Heroic Strike still excluded.

**Endless Rage is easy to implement wrong, and this code did.** The tooltip reads "you generate 25%
more rage from damage dealt", but `sim/core/rage.go` writes
`damage*(3.75/RageFactor) + HitFactor*BaseSwingSpeed*rageMultiplier` — the multiplier belongs to the
**swing-speed term only**, and the damage-proportional half is untouched. Applying it to the whole
swing put talented rage at 5.8 when it is 5.4. `WhiteSwingRageInput.rageMultiplier` now carries it to
the right term, and a test asserts the delta equals exactly 25% of the swing-speed term rather than
merely "went up".

**Every expressible rage source is now in, and the gap still does not close.** Bloodrage
(`bloodrage.go`: 10 rage plus ten 1-rage ticks on a 60s cooldown) and Improved Berserker Rage
(`berserker_rage.go`: 5 rage per rank on a 30s cooldown) were the two that remained, worth a third of
a rage per second each. Bloodrage is an **ability, not a talent**, so it raises the untalented
baseline too — the figure this file used to quote as 3.1 rage/sec is really **3.4**.

**What is left is now an input rather than a gap.** The only remaining rage in TBC is from *damage
taken* — `damage * 2.5 / 274.7`, and note upstream applies **no** rage multiplier to it, so Endless
Rage does not touch it. A closed-form model of a DPS has no incoming-damage stream, so
`SimulationTarget.damageTakenPerSecond` declares it instead, with a field on the Encounter panel.

**It defaults to 0 on purpose.** How much a melee DPS takes is entirely fight-specific, so any other
default would be an invented number wearing a measurement's clothes. Zero understates rage income and
the panel says so rather than leaving the reader to infer it. Measured, on the default Fury set:

| damage taken/sec | rage/sec | Heroic Strike |
|---|---|---|
| 0 (default) | 5.4 | excluded |
| 200 | 7.3 | excluded |
| **300** | 8.2 | **fires** |
| 500 | 10.0 | 8.1 DPS |

**The rotation becomes self-funding at roughly 250-300 damage/sec taken.** That number is the honest
statement of how much of a real fight the zero default leaves out.

Flurry's
nominal 25% attack speed turns out to be worth **+7.4%** at the crit a Phase 2 Fury warrior actually
has, because it is gated on crit and Phase 2 crit is 13%. It was never going to be the unlock.

Two design decisions in there worth not re-litigating:

- **Rage-costed *cooldowns* are deliberately not throttled by this income.** Modelled income covers
  one source of several, and treating a partial constraint as a complete one would throttle abilities
  a real warrior presses on cooldown and report a DPS *loss* as an accuracy gain. Verified by
  stashing the change and re-measuring: the rage model moved **no DPS number at all**. The figures
  did move afterwards — Fury 196.5 → 165.6 — but from the two-hander fix below, not from this.
- **A swing-replacing ability is worth only the difference it makes**, and it also gives back the rage
  of the swing it displaced, since main-hand specials generate none. `rageDumpUsesPerSecond` solves
  `uses = surplus / (cost + suppressedRage)` in closed form rather than iterating. Counting Heroic
  Strike's full damage as additional damage roughly doubles it.

The remaining gap for melee is therefore **not** talents and **not** a priority-list engine. It is
the rage sources this model still has none of — **Bloodrage, damage taken**, and rage from abilities
the rotation does not carry.

### 2. UI — the requested rework is done

Everything below shipped this session, each as its own commit. What is left is listed at the end.

- **Section picker** in front of the tab bar; **stat rail scoped to the planner**.
- **Character creation journey**; the Character panel is gone from the tab and its four selects live
  in the rail. The role card and racial traits list were removed by request — the role still drives
  every accent and `applyRacialTraits` still feeds the totals, they are just not restated.
- **Gear paperdoll** — armour left, everything else right, weapons across the bottom, right column
  mirrored so glyphs sit on the outer edge. Spec filtering is unchanged.
- **Gem sockets** show the gem, its stats, and whether the socket bonus is *earned right now*.
- **Ranked-gear rows** rebuilt: frame, one identity line, filled Equip. Farm and Notes removed,
  crafting kept.
- **Gear popup split in two** — picker left, the choice's stats, rank, enchant, sockets and source
  right. It previously never showed item stats at all.
- **Warrior talents**, ingested. See below.
- **Raids rebuilt** — a picker first, loot only, other raids in the rail. Boss mechanics and role
  notes deliberately removed; attunement chains kept, since access is not a fight guide.
- **Colour**: section, raid and talent-tree accents; real gem colours; item quality as a hairline on
  each paperdoll slot; enchants in the game's green.

**Buffs & Consumables is back; only the Simulation tab is still hidden.** `src/featureFlags.ts`
explains the simulation one, and `?simulation=1` brings it back for the tests.

**Hiding the buffs panel was worse than it looked, and this is the reason to be wary of hiding a
surface whose data something else consumes.** The two tabs were hidden together, but for different
reasons: the simulation numbers were known to be wrong, whereas the buff data is real and sourced —
33 raid buffs each cited to the spell rank its numbers were read from, 31 consumables, 6 target
debuffs — and `calculateStats` was applying it the whole time. With nothing rendering the toggles,
the three id lists defaulted to empty and could never be changed, so **that entire dataset reached no
number in the app**. Not wrong, just unreachable, and nothing about the interface said so.

It is now the fifth planner sub-tab, between Talents and Ranked Gear — both are "what you bring",
ahead of the rankings you check against. `App` holds one shared `toggleId` helper rather than three
near-identical callbacks, since only the target state differs.

A test pins the exact arithmetic rather than the direction: Battle Shout is a flat **+306** melee
attack power at rank 8, so the assertion is `after - before === 306` and that unticking restores the
original total exactly. "Went up" would pass just as happily with the buff applied twice.

### 2a. Earlier UI audit — three fixes applied, two findings retracted

A measured audit of the running app (not a stylesheet read) found and fixed:

- **`--text-faint` failed WCAG AA.** `#6e6e6e` measured **3.88:1** on `--surface-0`, and it carries
  every uppercase eyebrow plus the rail's group headers — all 11-12px, none large text. Now
  `#858585`, 5.37:1 on `--surface-0` and 5.08:1 on the rail.
- **14 hardcoded `color: #ffffff`** bypassed the token system — an undocumented fourth text level.
  Named as `--text-strong` rather than flattened, because the emphasis was doing real work.
- **`small` was the browser default** 0.8333em → 13.3333px, a size nobody chose. Pinned to 13px.
- **Panel section headings** were 14px in two places and 15px in a third. Unified to 15px.

**Two findings did not survive verification, and are recorded so they are not "re-found":**

- The buff checkboxes look like 31 sub-minimum tap targets at 13x13, but the `<label>` wraps the
  input and *is* the target, at 405x58 with a pointer cursor. WCAG 2.2 SC 2.5.8 already passed.
- Apparent 158-character line lengths were short labels in wide containers. Only one element
  (`.panel-copy`) genuinely ran long, at ~117 chars/line; it is now capped at `72ch`.

Both design decisions that were parked here have since been taken, and are recorded in §2b below.
Still open:

- ~~**`h3` is styled at five sizes**~~ — **resolved by naming the roles, not by flattening them.**
  The four heading sizes were each doing a real and different job: 20px detail-page title
  (professions, raids), 15px panel section heading, 13px amber callout title
  (`.stat-weights-unmodeled`), and the 11px tracked mono label (`.bis-slot-heading`). The problem was
  never that there were four, it was that `h3` alone told you nothing about which you would get —
  every rule was a *descendant* selector keyed on the container. So they are now
  `--heading-detail` / `--heading-section` / `--heading-callout` tokens, with the label pattern
  staying on `--label-size` and deliberately not counted as a heading size: marking a group label up
  as a heading is correct semantics, and visual weight is a separate decision.

  **The real defect was the missing bare rule, and it was latent rather than live.** There was no
  `h3 { }` at all, so an `h3` in any new container would have inherited the browser's `1.17em`
  (~18.7px) — a size nobody chose, sitting between the 15px and 20px steps, close enough to both to
  read as sloppiness rather than as a bug. Exactly the `small` finding one level up. Measured before
  and after across every view: **20 `h3` elements, all landing on a chosen size, identical both
  times** — nothing rendered differently, which is the point.

- **62 lines of dead CSS removed with it.** `.racials` / `.racial-*` was referenced by **zero**
  components — left behind when the racial traits list was removed by request (§2). Worth noting it
  contained `#4ade80`, a saturated green, so the colour audit's claim that "the only saturated
  colours anywhere are item quality and the warn amber" was true of the *rendered* app but not of the
  stylesheet.
- Base surface is `#0a0a0a`, near-pure black. Material and Smashing both recommend ~`#121212`;
  pure black maximises halation and spends the darkest value available. Left alone — it is a
  deliberate part of the stated aesthetic and the contrast measurements all pass.

### 2b. The two parked design decisions, now taken

**The planner is four sub-tabs, not one column.** Measure first: it was **11,206px / 15.6 screens** at
1280×720, not the ~25,000px recorded above — the hidden Buffs panel and the gear rebuild had already
shrunk it. But the useful finding was the shape rather than the total: **Ranked Gear was 59% of the
scroll and Talents 26%**, so two panels were 85% of it. `PLANNER_VIEWS` in `App.tsx` now splits Gear
/ Talents / Ranked Gear / Build, each rendering *only* its own panel. (**It is five now** — Buffs &
Consumables was restored between Talents and Ranked Gear later the same session, as §2 records.) The
rail is what makes this
affordable — the stat totals stay on screen across all four, so nothing the single column provided is
lost.

Sub-tabs rather than collapsible panels because these are four different activities, not four views
of one thing. Collapsing would have kept the scroll and added a second thing to manage.

**Ranked Gear's own length is now dealt with — and the fix proposed here was the wrong one.** This
used to say "capping each slot's ranking at a few entries with a show-all is the remaining move".
Measuring first said otherwise, twice over:

- **The length is entry *count*, not entry height.** The panel measured **6,458px, 9.0 screens** at
  1280x720, from **64 entries across 15 slot groups** — but the median entry is only **61px**, which
  is already tight. There is nothing to shrink; there are just a lot of rows.
- **"A few" would not have worked.** Entries per slot across all 27 specs run min 1, **median 4**,
  max 8, and **288 of the 398 slot groups hold exactly 4**. So capping at 3 hides only **22.9%** of
  entries and lands at ~7.4 screens. Measured: 3 → ~7.4 screens, 2 → ~6.1, 1 → ~4.8.

`DEFAULT_VISIBLE_PER_SLOT` in `BisPanel.tsx` is **2**, giving a measured **4,367px / 6.1 screens**, a
32% cut, with a per-slot "Show all N". Two rather than one because the panel is called *Ranked* Gear:
a #1 with a #2 under it still reads as a ranking, where a single row reads as a pick. The constant is
the only thing to change to move along that curve.

Two things worth not rediscovering. Expanding one slot deliberately does **not** expand the others —
the reason to open a slot is to compare inside it, not to restore the wall. And **all three Rogue
specs rank ≤2 in every slot**, so they show no toggles at all and always did fit; any test asserting
toggle counts has to pick its spec deliberately.

**The rail is spec-aware, with an escape hatch.** A Fury Warrior went from 26 rows to **12**; a
Protection Warrior gets 18, a Mage 11, a Holy Priest 12, a Feral Druid 13. `domain/stats/statRelevance.ts`
holds the rules, and two of them are worth restating: **attributes and armor are never hidden**,
because the in-game character sheet shows them to every class and hiding them would surprise more
than the noise it saves; and **nothing is deleted, only defaulted away** — a "Show N more" toggle
restores all 26. That toggle is the answer to every arguable case, such as Enhancement Shaman getting
real value from spell power.

The worst row was never the zeroes. It was **Healing Power 411 on a Fury Warrior**, which reads as a
bug rather than as an irrelevant row.

**This interacts with one test in a way worth not rediscovering:** the Draenei racial test reads
*spell* hit off the rail for a **Warrior** — a number a Warrior has no normal reason to look at, and
now hidden. It opens the toggle first. Hiding a stat can break a legitimate read, which is exactly
why the toggle exists.

**Three things about testing sub-tabs, each of which cost a full suite run:**

- **`expect(locator).toHaveCount(0)` is vacuously true wherever the panel is not rendered.** With one
  column that could not happen; with sub-tabs a test that drifted onto the wrong view would keep
  passing while asserting nothing. `expectSlotHidden` and `expectNoRankingHeading` exist to force the
  right view first, and any new absence assertion should go through something similar.
- **Playwright's `name` option matches substrings.** `getByRole('region', { name: 'Gear' })` also
  matches "BiS / Ranked Gear"; `{ name: 'Talents' }` matches all three "<Spec> talents" trees;
  `{ name: 'Build' }` matches "Saved builds". Use `exact: true` on every region lookup here.
- **`build-export-output` is inside a collapsed `<details>`**, so it is legitimately hidden and is
  the wrong thing to assert visibility on. The other build tests only ever read it with
  `.inputValue()`, which does not check visibility, which is why this never surfaced before.

### 3. The requested rework — all three remaining items are now done

Nothing is outstanding here. Kept as a record of what each one turned out to involve, since two of
the three were mis-scoped going in.

- ~~Professions levelling guides~~ — **done, all 9.** Every crafting profession has a sourced
  300-375 path with real craft counts and material quantities. Remaining `needsVerification` flags in
  `sampleCraftingGuides.ts` are all on pre-300 vanilla ranges, which are deliberately out of scope.

- ~~Spec tier-list view~~ — **done.** Its own section and tab, 28 placements across the three Wowhead
  Phase 2 lists, covering all 27 specs. `tools/ingest/ingest-tier-lists.mjs` regenerates it. As
  suspected, these rank *specs*, not items, and nothing wires them into the per-slot BiS lists.

- ~~Item and gem icons~~ — **done, vendored.** The size estimate that made this look like a hard
  call was wrong by an order of magnitude: 4,741 catalogued entries share only **1,238 distinct
  icons**, and at Wowhead's 56×56 "large" that is **2.1 MB**, not 15-25. Vendoring therefore costs
  little and keeps the no-runtime-network-calls invariant intact, so the hotlinking option was never
  actually worth its downside.

### 4. Talents — all nine classes, with icons

**579 talents across 27 trees**, ingested by `tools/ingest/ingest-talents.mjs`. Warrior was built end
to end first to prove the parser; the other eight then came from the same payload with **no parser
change at all**, only tree ids. Every talent renders its real icon. The "class has no talents yet"
path in `TalentsPanel` is now unreachable and kept only as a guard.

**Six of the 27 trees are named something else in the payload**, in Vanilla-era internal terms, and
every one was confirmed by *reading the tree's contents* rather than trusting the label:

| Payload | Actually | Confirmed by |
|---|---|---|
| Paladin `Combat` | Retribution | holds Benediction, Improved Seal of the Crusader |
| Warlock `Curses` | Affliction | holds Suppression, Improved Corruption |
| Warlock `Summoning` | Demonology | holds Demonic Embrace, Improved Imp |
| Shaman `ElementalCombat` | Elemental | holds Convection, Concussion |
| Druid `FeralCombat` | Feral | holds Ferocity, Feral Aggression |
| Hunter `BeastMastery` | Beast Mastery | unspaced only |

The tree ids themselves are **not** hand-written either — they are read off the payload's own `trees`
map, where each entry's `description` is an unspaced "WarriorArms". A test asserts each class's three
tree specs match the app's spec names, so a mis-mapping fails loudly rather than mislabelling a tree.

The calculator page is an empty shell. The trees come from
`nether.wowhead.com/tbc/data/talents-classic` as **two payloads that must be joined**: a
`WH.setPageData` grid with rows, columns, ranks and prerequisites, and a `WH.Gatherer.addData(6, …)`
call further down the same file with the spell rows. The grid never names a talent — a talent is
named after its rank-1 spell.

`canRemovePoint` keeps a row-requirement guard that **provably cannot fire**: a row needs `row * 5`
points counting the deep point itself, so placing one always leaves the total a point clear of the
gate. Documented in place, and a test pins the reasoning so it is not mistaken for reachable code.

### 5. Polish

- Tier set bonuses now cover **all 34 sets of Tier 4 and Tier 5** — 17 each, 71 bonuses — read
  verbatim off the Wowhead item page in `sourcedFrom`. The other 188 ingested set names (Tier 6,
  dungeon, PvP) are deliberately undefined and show nothing rather than inventing bonuses. Tier 6 is
  the next batch if wanted, though it is past this app's stated Phase 2 target.
- ~~The BiS and Buffs panels still use the older layout shapes~~ — **this note predates the work it
  asks for, and half of it is unbuildable.** The BiS panel already got the treatment: §2 lists
  "Ranked-gear rows rebuilt — frame, one identity line, filled Equip" as shipped, and that is what
  the code has (`.bis-item-frame` with icon and item-level badge, a single `.bis-entry-meta` identity
  line, a filled Equip button), plus the per-slot collapse added later. There is no dated markup left
  in it — zero `<dl>`, `<dt>`, `<dd>` or `<table>` across BisPanel, BuffsPanel and GearPanel alike.

  The Buffs panel was a different problem: nothing rendered it, so restyling it would have been work
  on a module nothing renders — which this file's own conventions forbid. That question has since
  been answered by bringing the panel back as the fifth planner sub-tab (§2), which is the
  prerequisite any layout work on it needed.

---

## Repo conventions that encode real, repeated mistakes

- `domain/` never imports from `features/` or `components/`. The only architectural invariant.
- **Never ship a module nothing renders.** This repo has done it three times.
- When `npx tsc -b` flags an unused import, find out what it was for before deleting it — that is how
  half-finished work gets discovered here.
- Counts are computed, never written into prose. `brain/Project/Roadmap Board.md` computes them.
- **`npm run brain` does not prune orphaned notes.** Delete a source file and its
  `brain/Architecture/Modules/*.md` stays on disk describing a file that no longer exists — the run
  still reports "all wikilinks resolve", because nothing links to it any more. Delete the note by
  hand. A blanket prune would be wrong: the generator manages 240 of the 269 notes in the vault and
  the rest are hand-written.
- Node ESM cannot resolve this repo's extensionless imports. Scripts that import app code use
  `registerHooks` to retry with `.ts`, and `pathToFileURL` because Windows drive letters parse as a
  URL scheme. Copy that pattern — **and include the `/index.ts` fallback**, or any script reaching a
  barrel import like `../../domain/abilities` dies with `ERR_MODULE_NOT_FOUND` on a path that looks
  perfectly correct:

  ```js
  registerHooks({
    resolve(spec, ctx, next) {
      try { return next(spec, ctx) } catch (err) {
        if (!spec.startsWith('.')) throw err
        try { return next(`${spec}.ts`, ctx) } catch { return next(`${spec}/index.ts`, ctx) }
      }
    },
  })
  ```
- `.claude/agents/` is not registered as agent types in every environment. Dispatch a
  `general-purpose` agent and paste the agent file's contents into the prompt instead.
- **Verify in the browser, not just in the diff.** A grep using a non-capturing group silently
  under-reported and left a legacy surface behind; the browser audit is what caught it.
- **The Browser pane does not composite when it is hidden.** `requestAnimationFrame` never fires
  there, so anime.js entrance animations sit at `opacity: 0` forever and `loading="lazy"` images
  never load. Both look exactly like real bugs. Screenshots also fail outright. Read the DOM instead,
  and force `loading="eager"` before asserting an image loaded.

---

## If you are picking this up now

Everything below is open. Nothing is half-finished — every commit was green before it was pushed,
and each item here is a decision or a fresh piece of work.

### Decisions only the repo owner can take

**Two of the three below were taken on 2026-08-21 and are struck through.** What is open now is the
boss armor figure, and one new one:

0. ~~**Should Faerie Fire be restricted to Balance and Dreamstate Druids?**~~ **Taken 2026-08-23 —
   split base from improved.** Of the three options offered, the owner chose the one that keeps the
   base debuff class-wide (which is what the game does) and gives Balance its own entry carrying the
   +3% melee and ranged hit, modelled rather than named. The restriction as requested would have been
   inverted: Dreamstate is a Restoration talent, and Restoration is the one Druid tree with no Faerie
   Fire talent at all.

**Decision 2 was taken on 2026-08-21 and is no longer open.** Toughness, Vitality and Divine
Strength were the named list it gated; all three now apply, and a talented tank no longer reads low
for that reason. What remains refused for a stat reason is narrower and honest: Health and Mana have
no `StatBlock` field.

1. ~~**Unhide the Simulation tab?**~~ **Taken 2026-08-21, per role.** Shown for the 20 DPS specs,
   hidden for the 5 Healer and 2 Tank ones, because this project is for DPS. `?simulation=1` remains
   an escape hatch for development and tests. **25 of 27 specs are still single-ability
   approximations**, which was a reason to keep working rather than a reason to hide the tab. It was
   written here as "the top of the queue"; **the owner overruled that on 2026-09-01** — see the
   2026-09-02 entry at the top of this file.
2. ~~**Should talents reach `calculateStats`?**~~ **Taken 2026-08-21 — yes.** They now move the
   always-visible stat rail, gear rankings, stat weights and the upgrade finder. "An empty tree
   reproduces today's numbers exactly" is a hard invariant, asserted across all 27 specs.
3. **Is 7,700 the right boss armor?** Set this session, replacing 10,643. Both are community
   approximations rather than tooltip-exact, which is why the encounter still carries
   `needsVerification`.

### The work, in the order it is worth doing

~~**Caster and healer talents are blocked on plumbing, not data.**~~ **Done 2026-08-19.**
`calculateCasterDps` and `calculateHealing` now take `TalentModifiers`, and all nine classes are
ingested — **49 effects** at the time, up from 30, and more since; the live figure is asserted from
`talentEffects.json` rather than written here. Talents reach **all 27 specs**: the tank path followed the
caster and healer ones the same day, so every one of the four role paths now takes `TalentModifiers`.

The plumbing came first deliberately, and the ingest second, because this repo's recurring failure is
shipping data nothing reads — a Mage effect with no caster talent argument to reach would have been
exactly that.

**What the caster half carries is narrow, and saying so is the honest part.** Four kinds only: spell
crit, spell hit, spell damage multiplier, and the Spirit regen that keeps running mid-cast. Measured
gains are modest and should be: Mage Fire **+7.6%**, Druid Balance **+6.3%**, Warlock Destruction
**+3.8%**, Shaman Elemental **+3.6%**, Priest Holy **+2.5%**, Priest Shadow **+2.4%**, Paladin Holy
**+1.5%**. The larger half — Ignite, Shadow Weaving, Ruin, every "Improved &lt;nuke&gt;" line — is
**per-spell**, and this simulator models one generic cast per spec and records no spell school, so
**45 talent groups are refused by name** with a reason each rather than approximated.

**The one that changes a stat's whole worth is Meditation.** wowsims gates Spirit regen during
casting entirely behind `SpiritRegenRateCasting`, which comes only from talents — Meditation, Arcane
Meditation, Intensity. Untalented it is exactly zero, which is why this project correctly priced
Spirit at nothing for healers. With rank 3, a Holy Priest's mid-cast regen goes **11.6 → 24.6
mana/sec**. The estimate's sentence about it is now *computed from the build* rather than written
about the app: it used to say those talents "are not modelled", which was true when written and
false the moment they were.

**Two branches went unreachable and are kept as guards**, matching how `TalentsPanel` handles the
same situation: `unmodelledTalentNoteFor`'s "this class has no ingested effects" path can no longer
fire, and a test asserts it does not.

**The "7 caster and 2 healer" figure was wrong wherever it appeared** (2026-08-18), which was this
file twice, `featureFlags.ts` and a test comment. Counted from `getRoleForSpec` — the same source
`App.tsx:175` feeds the simulator — the 27 specs are **11 Physical DPS, 9 Caster DPS, 5 Healer, 2
Tank**. So talents reach 11 and the uncovered remainder is 16. The split is now asserted in
`tests/planner.spec.ts` rather than written in prose, because prose is exactly how it drifted.

**Rotations are the biggest remaining gap and the reason the tab reads as indicative** — the
biggest *modelling* gap, which since 2026-09-01 is no longer the same thing as the next work. 25 of 27
specs are modelled from a single signature ability. ~~wowsims has full ability implementations for
all nine classes at the pinned commit, so this may be an ingest rather than a research project.~~
**Scoped 2026-08-18, and that hypothesis is wrong — `ROTATION-SCOPE.md`.** Talents were cheap because
a talent is a *number* upstream had already reduced; a rotation is an imperative state machine
reading live simulation state — current energy, combo points, aura remaining duration, stack counts,
time left in the fight — and **the mechanism is the entire content**. This simulator has no timeline
at all. The recommendation is a per-spec closed-form extension on a short list, starting with Hunter
(three specs, blocked only by an effect-type filter), not an ingest and not a general engine.

~~**Protection Warrior's tank path reads no talents.**~~ **Done 2026-08-19 — all four role paths now
take them, so talent coverage is 27 of 27.** `calculateTankSurvivability` reads **Anticipation**
(+4 Defense skill/rank), **Deflection** (+1% parry/rank) and, for Warrior only, **Shield
Specialization** (+1% block/rank). Measured: Warrior Protection **12,790.9 → 14,118.5 (+10.4%)**,
Paladin Protection **11,607.6 → 12,791.8 (+10.2%)**, avoidance 22.1% → 29.5%.

Anticipation carries most of that on its own, because one Defense skill point moves miss, dodge,
parry, block **and** the boss's crit chance together — so it is added before `fromDefense` is derived
rather than to any single term.

**Two tank talents are still refused, and the reason is a decision rather than a gap.** Toughness and
Vitality multiply armour, stamina and strength, which `calculateStats` owns — reaching them means
talents reaching the always-visible stat rail, gear rankings and upgrade finder, which is the product
decision this file lists as the owner's. The estimate now names them specifically rather than
claiming the path reads nothing.

**Paladin's Shield Specialization is deliberately not modelled and must not be named.** It raises
block **value**, where Warrior's raises block **chance**; the incoming-attack table rolls the chance
and does not track how much a block absorbs. The first version of the tank note listed it for both
classes — a wrong caveat in the confident direction, caught before it shipped, and a test now asserts
a Paladin is never told it is read.

The superseded framing follows. Talents are applied in `calculatePhysicalDps`,
and a tank is scored by `calculateTankSurvivability`. A test pins this so it reads as a decision. The
seven formulas are already surveyed in §1.

**The rage dump still never fires.** Income reaches 5.4/sec against the 7.5 Bloodthirst and
Whirlwind want. Every expressible source is in; the remainder is rage from damage taken, which is an
encounter input defaulting to 0 and no longer reachable from the UI since the encounter was fixed.

**Known-wrong data still standing:** 123 of 226 curated items carry `needsVerification` — but read
the §"curated flags" note first, because 119 of those cannot affect the app at all.

**The gem procs are wired now, and they were not a tidy-up.** `ingest-item-effects.mjs` reads
`metagems.go`, so it always extracted **Mystical Skyfire Diamond (25893)** and **Thundering Skyfire
Diamond (32410)**
— but those are gems, and `Gem` had no `effect` field, so nothing consumed them.

**The severity was understated here as "wiring it is small".** Both gems carry `stats: {}` in the
catalogue, because wowsims models them purely as procs — so socketing either contributed **exactly
zero** and the panel told the player "No stats this app models". Mystical Skyfire Diamond was a
caster staple in TBC. `Gem.effect` now reuses the item `ItemEffect` shape, `sampleGems` layers it on
by `wowItemId` from the same `itemEffects.json`, `calculateStats` folds it in at `effectUptime`
**behind the meta-condition early return** — an inactive meta's proc is part of the nothing it grants
— and the panel states the proc with its uptime rather than at face value, which would overstate
Mystical Skyfire roughly sevenfold (320 spell haste for 4s on a 35s internal cooldown is 11% uptime).

Separately, 48 upstream effects are skipped as inexpressible
(damage procs, mana returns, health-only buffs) and the ingest reports each one — worth reading
before assuming an item has no effect.

**Talent scaling is built, and it did not do what this file predicted.** Stage 1 shipped 2026-08-15:
Warrior talents reach `calculateSimulation` and **deliberately nothing else**, so the always-visible
stat rail, gear rankings and upgrade finder are untouched. Widening that is a separate decision.

- **Source.** `tools/ingest/ingest-talent-effects.mjs` reads `sim/warrior/talents.go` at the pinned
  `3301fca5` — the framing below, that this needed prose extraction, was wrong: wowsims implements
  talents as *code*. 10 effects extracted, 9 talent groups refused by name with a reason each.
- **Result.** Fury DPS **192.3 → 224.3 (+16.6%)**, crit 8.1% → 13.1%, rage **3.4 → 5.4/sec**.
  (Both figures moved to **215.3 → 254.7, +18.3%** on 2026-08-20 when base stats and the attribute
  conversions stopped being hand-written. The talent effect is unchanged; the base it applies to was
  wrong.)
  (Post-7,700-armor figures. Against the old 10,643 target they read 165.6 → 193.2.)
- **Stage 2 is complete for every spec that can receive talents.** All **11 Physical DPS specs** are
  covered — Warrior Arms and Fury, all three Rogue, all three Hunter, Shaman Enhancement, Druid Feral,
  Paladin Retribution. **30 effects** across six classes (Warrior 11, Rogue 4, Hunter 5, Shaman 4,
  Druid 3, Paladin 3), with 33 talent groups refused by name and a reason each.
  Cheap because **talent ids are globally unique**, so one effects list serves every class and
  `deriveTalentModifiers` never changed. Largest gain is Hunter Beast Mastery **106.1 → 148.1
  (+39.6%)**, because **Serpent's Swiftness is +4% ranged attack speed a rank**.

  **Stage 3 closed the caster, healer and tank halves on 2026-08-19**, taking the ingest to **49
  effects across all nine classes** and coverage to **all 27 specs**. The paragraph that used to sit
  here said those paths "take no talent argument at all" — true when written, and the reason the
  plumbing went first each time. What remains is not coverage but **expressiveness**: a named list of
  talent groups is refused, dominated by per-spell effects. The ones routing through
  `calculateStats` left that list on 2026-08-21, when talents reached the stat pipeline.
  (This paragraph also said "7 caster and 2 healer" until 2026-08-18; the real split is 9 Caster DPS,
  5 Healer, 2 Tank, and it is asserted now rather than written.)

  **Shared talent names across classes are real, and not always the same effect.** Three classes have
  a **Precision** (Warrior max 3, Rogue max 5, Paladin max 3 — same effect, different caps). Warrior
  and Shaman both have **Weapon Mastery** — dodge reduction for one, physical damage for the other —
  and **Dual Wield Specialization** — off-hand damage for one, hit for the other. Effects are keyed by
  talent id and every extractor is cross-checked against its own class's tree; that is the only
  reason these do not cross-contaminate, and tests assert both directions.

  Two upstream shapes worth knowing before adding a class. **Paladin writes no coefficient at all**
  (`MeleeCritRatingPerCritChance*float64(Talents.X)`), which means 1 — the patterns anchor on the
  talent *and* the rating constant with nothing between, so a coefficient appearing later breaks the
  match rather than being ignored. **Druid scales by character level** (`rank * 0.5 * CharacterLevel`),
  folded in at 70 since that is the only level modelled.
- **It covers Arms too, free.** `deriveTalentModifiers` is keyed by **talent id** and
  `warriorTalents.json` carries all three trees, so any spec sharing the class shares the effects —
  nothing about the mechanism is Fury-specific. Arms measured **236 → 271.6**. Adding a class means
  adding its extractors, not its specs.
- **Protection gets nothing, and that is the honest gap.** Talents are applied in
  `calculatePhysicalDps`; a Protection Warrior is scored by `calculateTankSurvivability`, which never
  receives them. So Toughness, Vitality, Anticipation, Defiance and the shield talents reach nothing.
  The ingest already refuses them by name with that reason, so the *data* side is consistent — it is
  the application side that stops at the DPS path. A test pins this so it reads as a decision rather
  than an oversight. Their formulas are already surveyed in `sim/warrior/talents.go` if it is picked
  up: Anticipation +4 Defense/rank, Toughness armour ×(1+0.02·rank) on items only, Vitality stamina
  ×(1+0.01·rank) and strength ×(1+0.02·rank), Defiance +2 expertise/rank, Deflection +1% parry/rank,
  Shield Specialization +1% block/rank, Shield Mastery block value ×(1+0.1·rank).
- **The falsification test half failed, which is the point of having written it first.** The scope
  required DPS to move *and* the rage gap to close. It did not close: 5.2 against 7.5, and Heroic
  Strike is still excluded. **Talents are a major missing piece but they are not the rage fix.**
- **Why:** Flurry is gated on crit. The stack chain solves to a closed form (Markov chain over the
  3-stack aura; `π₀ = (1-c)³`), and at 13% crit a "+25% attack speed" talent is worth **+7.4%**.
- **A bug worth the retelling.** `rageGeneratedMultiplier` was in neither dispatch map, so Endless
  Rage contributed nothing and the first measured rage figure was 4.2 rather than 5.2. It surfaced
  only because a test asserted the modifier's *value*; asserting "DPS went up" would have passed with
  the talent doing nothing. `talentModifiers.ts` now throws at import if any ingested effect kind has
  no destination.

Superseded framing kept for contrast — it gates rage income (Flurry's 25% attack
speed after a crit is where a Fury warrior's swing rate really comes from), and it is what keeps
melee DPS low. The talent *data* is already ingested for all nine classes — but as **prose**
(`rankDescriptions`), not machine-readable effects, so this needs an extraction or authoring step
first. **Now scoped — `TALENT-SCALING-SCOPE.md`**, which corrects the framing in this paragraph:
talent *effects* are machine-readable in wowsims at the already-pinned `3301fca5` (all nine classes;
four warrior files are already in the ingest cache), so this is an ingest like item effects, not a
prose-extraction job. The recommendation is one spec — Fury Warrior, character-global talents only —
with a falsification test stated up front. One product decision is open and gates the size: whether
talents reach `calculateStats` and therefore the always-visible stat rail, or only the hidden
simulator.

**Both chores are done.** The 19 stale local branches are **deleted** (2026-08-15): 18 via
`git branch -d --merged main`, and `worktree-agent-afb0a902111f3a642` via `-D` after checking that
every file it added is already present in `main` — the raids rebuild superseded it.

**The ten that also existed on `origin` are deleted too**, on the repo owner's say-so, since this is
a public repo and removing a published branch is a decision rather than a cleanup. All ten were
ancestors of `origin/main`, so nothing was lost; their tips are recorded here in case GitHub's
restore window ever lapses:

```
agent/integration-tbc-foundation 96ec2ab   feature/shaman-elemental-restoration-bis af50465
data/expand-tbc-items-bis-foundation b686e9d  feature/spec-aware-bis-sources-enhancement 657774c
feature/animejs-loading-polish 00c68cf     feature/spec-aware-slot-visibility cc0d3dc
feature/bis-panel-equip-from-list b36bce3  feature/warrior-arms-fury-protection-bis 1e099b5
feature/race-class-legality-and-crafting-data 0527e72   local-mvp-simulator fcade15
```

**Both stale worktrees are gone as well.** `.claude/worktrees/lucid-cartwright-9d8b8c` was detached
at `68aae34`, reachable from `main`, so its work was merged and the checkout was only costing
OneDrive sync; `agent-afb0a902111f3a642` was already an empty husk git no longer tracked. `git
branch -a` is now `main` and `origin/main`, and `git worktree list` is the one checkout.

**CI is off the deprecated Node 20** (2026-08-15). `deploy.yml` went `checkout` v4→v7,
`setup-node` v4→v7, `configure-pages` v5→v6, `upload-pages-artifact` v3→v5 and `deploy-pages` v4→v5,
all now on Node 24. **Verified end to end**, not just green: the run succeeded and the live site
serves the same asset hashes the local build produced.

Two hazards were checked rather than assumed, because this workflow publishes the live site.
`upload-pages-artifact` **v4 stopped including dotfiles** in the artifact — this `dist` has none, so
nothing is dropped; and `deploy-pages` v4+ **only accepts artifacts from `upload-pages-artifact` v3
or newer**, which v5 satisfies. `actions: read` was also added: `deploy-pages` has required it since
v4, because build and deploy are separate jobs here and the deploy fetches the artifact by id
through the Actions API. Deploys were succeeding without it, so that closed a documented gap rather
than a live break.

`node-version` stays at **22** deliberately — the Node an *action* runs on is a different thing from
the Node the app is built with, and changing the latter is its own decision.

An earlier version of this note named `upload-artifact@v4`, which this
workflow does not use, and omitted `deploy-pages@v4` entirely — so check the file, not the note.

**The curated `needsVerification` flags were audited, and the count was never the point.** It looked
like 124 Wowhead lookups. Measuring what the flag still *governs* said otherwise, and that is the
finding worth keeping:

- **119 of the 120 remaining flags cannot affect the app.** Those entries match an ingested row, so
  `itemCatalogue.ts` builds the item from the ingest and overlays only `PROVENANCE_FIELDS` — their
  stat blocks are dead weight. **118 of their notes still say "stats are approximate pending final
  Wowhead audit"**, which was true when this file *was* the catalogue and now describes unused data.
  Read those as "drop location, vendor and roles unverified". The semantics are documented in
  `sampleItems.ts`'s own header rather than by rewriting 118 notes.
- **The risk was always the *unmatched* entries**, which ship whole with their invented numbers.
  `catalogueMeta.unmatchedCuratedCount` is the number to watch; it went **33 → 28**, and
  load-bearing flags went **7 → 1**.

**Four fictional items were selectable in gear dropdowns** and are now deleted: Training Sword,
Practice Longbow, Shield of Rehearsal ("COULD NOT BE LOCATED"), and **Voidheart Cover — which this
very file already recorded as invented**. None was referenced by any BiS ranking, so the stated
reason for keeping unmatched entries ("so BiS and raid-loot references keep resolving") applied to
none of them. Curated count 230 → **226**.

**Voidheart Cover was a chain, not a single bad row.** It was also SSC raid loot labelled a Warlock
T5 helm. Voidheart is the Warlock **T4** set (ilvl 120); T5 is **Corruptor Raiment**. The real piece
is **Hood of the Corruptor** (30212, ilvl 133), which is what its four sibling T5 helms in that same
loot table look like — every one of them a real item with a `wowItemId` at ilvl 133. The fictional
entry was the only one without one, which is the tell worth reusing.

**Two more were real items that had simply never been given a `wowItemId`**, which is exactly why
they never matched and shipped invented stats:

| | Curated claimed | Real |
|---|---|---|
| Choker of Vile Intent | ilvl 115, 18 crit rating | **29381**, ilvl 110, no crit — plus **42 attack power and 42 ranged attack power** the entry missed entirely |
| The Sun King's Talisman | ilvl 128, 54 spell power | **30015**, ilvl 138, 41 spell power, plus 22 stamina and 41 healing power missed |

**One flag is deliberately kept.** Blessed Book of Nagrand ships whole and is flagged for a *schema
gap*, not a doubt: its value is confirmed (no stats; it adds 79 healing to Flash of Light
specifically) and nothing in `StatBlock` can express a spell-specific effect.

Still standing: 39 raid loot entries name items the catalogue does not hold — mounts, enchant
formulas and tier tokens, correctly absent rather than missing.

**Deleting an item can make a test pass for the worst reason.** Removing Shield of Rehearsal left an
assertion that it was *absent* from an Enhancement Shaman's off-hand list — which would then have
held however broken the filtering became. It now names Aldori Legacy Defender, a real Tank shield a
Protection Warrior **is** offered (247 off-hand options against an Enhancement Shaman's 126), so the
absence proves the filter rather than the deletion.

**Do not count that one with grep — load the module.** An earlier pass through this file "corrected"
124 to 123 on the strength of a grep, and the grep was what was wrong. Three ways to count it
disagreed:

- A bare `needsVerification: true` returns **163**, because `crafting` blocks and individual
  `crafting.materials[]` entries carry their own flags.
- Anchoring to the item indent (`^    needsVerification`) returned **123**, because
  `arcanite-steam-pistol` had its flag and `boss` written at **zero** indentation. Functionally fine,
  invisible to the eye, and silently one short. That formatting is now fixed, so the anchored grep and
  the real figure agree at 124 — but only by luck of nobody writing the next one crookedly.
- Importing `sampleItems` and filtering `needsVerification === true` returns **124**, and is the only
  method that cannot be defeated by whitespace.

The wider point is the one the repo already makes about scripted edits: a pattern that matches
nothing, or matches nearly everything, reports success either way. Count structured data by parsing
it.
