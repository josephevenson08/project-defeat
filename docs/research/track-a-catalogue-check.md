# Track A, package 3: the catalogue against Wowhead's tooltips

Read on 2026-12-14 for package 3 of [`PLAN_FOR_CURRENT_ITERATION.md`](../../PLAN_FOR_CURRENT_ITERATION.md). **No data file was edited** (question 8 is the owner's).

**Source.** Wowhead's TBC tooltip for each item (`nether.wowhead.com/tbc/tooltip/item/<id>`), one request each, read by a throwaway script that compared name, slot, item level, the tooltip's own "Phase N" line and every equip stat against `src/domain/gear/itemCatalogue.json` (wowsims, pinned 3301fca). On-use and chance-on-hit lines are effects, not stats, and were left out. Set bonuses were left out.

**Sample (39 items).** Both Warglaives; Band of Eternity at two levels; ten Tier 6 helms, one per set word; four Zul'Aman drops; two Black Temple trinkets; the plan's correction list (every level-128 item tagged phase 3, which Wowhead's Phase 4 guide has G'eras selling in the Zul'Aman update, and the two disputed phase-5 items, Cloak of Swift Reprieve and both Battlemaster's Alacrity records); and two Phase 2 healing rings as a control.

## What it found

1. **Every name, slot, item level and phase tag matches**, 39 of 39. That includes the 14 level-128 badge items tagged phase 3 and the 3 phase-5 records: Wowhead's own tooltips tag them the same way. So the disagreement the plan recorded (Day 25) is not between the catalogue and Wowhead. It is between Wowhead's item tags and Wowhead's Phase 4 guide, which says G'eras sells those items in the Zul'Aman update. **A ceiling of 3 would show 14 badge items a phase before the guide says they are sold, and a ceiling of 4 would hide 3 the guide says are.** Which one to follow is a choice for the owner, not a data error.
2. **Every stat matches except one, and that one is systematic: healing.** On an item whose tooltip says "Increases healing done by up to *X* and damage done by up to *Y*", the catalogue's healing is *X* + *Y*, not *X* (Skyshatter Helmet: 159 against the tooltip's 119, the difference being its 40 spell damage). wowsims' own record (`all_items.go`, `HealingPower: 159`) carries it, so the ingest copied it faithfully. **12 of the 12 healing items in the sample have it, including two Phase 2 rings in today's app** (Band of Eternity 29307 and Phoenix-Ring of Rebirth 29920: 74 against 55). 895 catalogue items have healing above their spell damage, 604 of them phases 0 to 2, so this very likely reaches every healing item the app shows. It overstates a healer's healing by about a third of each such item's bonus; no DPS number reads healing.
   **Fixed on 2026-12-14, at the owner's word.** `tools/ingest/ingest-items.mjs` now reads each item's Equip lines from the tooltip dump wowsims ships with its data (the same file it already used to correct eight hand types) and takes the damage half of every "healing up to *X* and damage up to *Y*" line back off healing, only where the result equals the tooltip's healing exactly. That held for all 895 items and none was left at upstream's figure; the re-run changed only `healingPower` lines. Afterwards all 2,176 items with healing or spell damage match the dump's tooltips, the 39 live Wowhead reads above match, and 5 more hand-sourced items agree with the ingest (conflicts 89 to 84).
3. Nothing else differed: no other stat or armour value was off on any item.

## Rows

`p3/wh3` is the catalogue's phase and the tooltip's. A difference reads "catalogue vs tooltip".

| Item id | Name | Slot | Item level | Phase | Result |
| --- | --- | --- | --- | --- | --- |
| 32837 | Warglaive of Azzinoth | Main Hand | 156 | p3/wh3 | match |
| 32838 | Warglaive of Azzinoth | Off Hand | 156 | p3/wh3 | match |
| 29294 | Band of Eternity | Finger 1 | 128 | p3/wh3 | match |
| 29295 | Band of Eternity | Finger 1 | 136 | p3/wh3 | match |
| 30972 | Onslaught Battle-Helm | Head | 146 | p3/wh3 | match |
| 30987 | Lightbringer Faceguard | Head | 146 | p3/wh3 | match |
| 31003 | Gronnstalker's Helmet | Head | 146 | p3/wh3 | match |
| 31012 | Skyshatter Helmet | Head | 146 | p3/wh3 | healingPower 159 vs 119 |
| 31027 | Slayer's Helm | Head | 146 | p3/wh3 | match |
| 31037 | Thunderheart Helmet | Head | 146 | p3/wh3 | healingPower 156 vs 117 |
| 31051 | Hood of the Malefic | Head | 146 | p3/wh3 | match |
| 31056 | Cowl of the Tempest | Head | 146 | p3/wh3 | match |
| 33666 | Vengeful Gladiator's Chain Helm | Head | 146 | p3/wh3 | match |
| 33191 | Jungle Stompers | Feet | 128 | p4/wh4 | match |
| 33214 | Akil'zon's Talonblade | Main Hand | 132 | p4/wh4 | match |
| 33464 | Hex Lord's Voodoo Pauldrons | Shoulders | 133 | p4/wh4 | healingPower 88 vs 66 |
| 32483 | The Skull of Gul'dan | Trinket 1 | 151 | p3/wh3 | match |
| 32496 | Memento of Tyrande | Trinket 1 | 151 | p3/wh3 | healingPower 155 vs 118 |
| 33287 | Gnarled Ironwood Pauldrons | Shoulders | 128 | p3/wh3 | healingPower 98 vs 73 |
| 33483 | Life-step Belt | Waist | 128 | p3/wh3 | healingPower 100 vs 75 |
| 33538 | Shallow-grave Trousers | Legs | 128 | p3/wh3 | match |
| 33539 | Trickster's Stickyfingers | Hands | 128 | p3/wh3 | match |
| 33540 | Master Assassin Wristwraps | Wrists | 128 | p3/wh3 | match |
| 33552 | Pants of Splendid Recovery | Legs | 128 | p3/wh3 | healingPower 115 vs 86 |
| 33557 | Gargon's Bracers of Peaceful Slumber | Wrists | 128 | p3/wh3 | healingPower 74 vs 55 |
| 33559 | Starfire Waistband | Waist | 128 | p3/wh3 | match |
| 33566 | Blessed Elunite Coverings | Chest | 128 | p3/wh3 | match |
| 33577 | Moon-walkers | Feet | 128 | p3/wh3 | match |
| 33578 | Armwraps of the Kaldorei Protector | Wrists | 128 | p3/wh3 | match |
| 33579 | Vestments of Hibernation | Chest | 128 | p3/wh3 | match |
| 33580 | Band of the Swift Paw | Wrists | 128 | p3/wh3 | match |
| 33582 | Footwraps of Wild Encroachment | Feet | 128 | p3/wh3 | match |
| 33583 | Waistguard of the Great Beast | Waist | 128 | p3/wh3 | match |
| 33589 | Wristguards of Tranquil Thought | Wrists | 128 | p3/wh3 | healingPower 74 vs 55 |
| 35324 | Cloak of Swift Reprieve | Back | 136 | p5/wh5 | healingPower 68 vs 51 |
| 35326 | Battlemaster's Alacrity | Trinket 1 | 133 | p5/wh5 | match |
| 35327 | Battlemaster's Alacrity | Trinket 1 | 133 | p5/wh5 | match |
| 29307 | Band of Eternity | Finger 1 | 128 | p2/wh2 | healingPower 74 vs 55 |
| 29920 | Phoenix-Ring of Rebirth | Finger 1 | 128 | p2/wh2 | healingPower 74 vs 55 |
