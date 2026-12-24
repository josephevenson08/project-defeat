# Discord bot: plan

**Status: all six commands are built and tested (`/attune` on 2026-12-24, the rest on 2026-12-21); the bot has not signed in
to Discord yet.** That needs the owner's bot token: [SETUP.md](SETUP.md) has the steps, and how to try the replies
without Discord. Written 2026-09-30.

A Discord bot that answers TBC Phase 2 questions in chat, using the same data as the Project Defeat
website. It runs on the owner's Raspberry Pi. Players type a slash command and get a short text
answer, plus a link that opens the result in the live app.

---

## Goals

- **One source of truth.** The bot reads the data in `src/domain/` directly. It never keeps its own
  copy. When a BiS list or loot table is fixed in the repo, the bot picks it up on its next update.
- **Short, readable replies.** Plain text in Discord's monospace blocks, not walls of prose.
- **Honest.** If the data is flagged as unverified, or a slot has no recommendation, the reply
  says so rather than guessing. Same rule as the website.
- **No backend or accounts.** The bot answers questions and stores nothing about users.

## Out of scope (for now)

- **Gems.** Choosing gems means checking which gem gives the most damage for each spec while keeping
  the meta gem's colour requirements satisfied. Not worth doing well in a chat reply yet.
- **Ring enchants.** Only Enchanters can use them, so they are left out of `/bis` replies.
- Raid sign-ups, reminders, or anything else that needs to store data.

---

## Commands

### 1. `/bis <spec>`

The best-in-slot set for a spec, one line per slot, with the enchant where there is one.

```
/bis fury warrior
```

```
\---Fury Warrior BIS---/
Helm: Destroyer Battle-Helm + Glyph of Ferocity
Neck: Pendant of the Perilous
Shoulders: Destroyer Shoulderblades + Might of the Scourge
Back: Black-Iron Battlecloak + Greater Agility
Chest: Destroyer Breastplate + Exceptional Stats
Wrists: Bracers of Eradication + Brawn
Hands: Destroyer Gauntlets + Major Strength
Waist: Belt of One-Hundred Deaths
Legs: Leggings of Murderous Intent + Nethercobra Leg Armor
Feet: Warboots of Obliteration + Cat's Swiftness
Ring 1: Band of the Ranger-General
Ring 2: Ring of Reciprocity
Trinket 1: Dragonspine Trophy
Trinket 2: Badge of the Swarmguard
Main Hand: Dragonstrike + Mongoose
Off Hand: Talon of Azshara + Mongoose
Ranged: Serpent Spine Longbow
Open in Project Defeat: <link>
```

- All 27 specs. Discord autocompletes the spec name as you type.
- **Weapon enchants are included, ring enchants are not, and gems are not.**
- Built on `buildRecommendedSet()` in `src/features/gear/equipRecommendedSet.ts`, the same function
  behind the planner's "Equip the recommended set" button.
- The link at the bottom is a build link, which the app already supports. It opens the planner
  wearing this set.

**Weapon enchants: fixed 2026-09-30.** Arms and Fury Warrior had none and Rogue off hands were bare.
The Wowhead guides did list them, but the ingest didn't recognize the Warrior guide's "Main Hand
Weapon" / "Off Hand Weapon" labels, and it read the Rogue guide's single "Weapon" row as main hand
only. Both are fixed in `tools/ingest/ingest-bis-recommendations.mjs`, which also picked up the
guides' ranged scopes. Every physical DPS spec now has a main-hand enchant, and dual-wielders have one
on the off hand when it is their #1 pick. The one remaining gap: Hunter off hands are a #2 pick, and
only #1 picks carry enchants, the same rule that leaves Ring 2 bare.

### 2. `/whodrops <item>`

Where an item comes from.

```
/whodrops Dragonspine Trophy
```

```
Dragonspine Trophy
Drops from: Gruul the Dragonkiller (Gruul's Lair)
```

```
/whodrops Necklace of Eternal Hope
```

```
Necklace of Eternal Hope
Vendor: 25x Badge of Justice
```

- Autocompletes item names from the gear catalogue.
- Covers raid drops, vendors (with cost, e.g. "41x Badge of Justice"), crafted items (profession
  and reagents), and dungeon drops.
- Built on `resolveAcquisition()` in `src/domain/bis/acquisition.ts` and the raid loot tables.
- If the source is unknown, say "source not recorded yet" rather than leaving it blank.

### 3. `/attune <raid>`

The attunement steps for Karazhan, Serpentshrine Cavern or Tempest Keep.

```
/attune karazhan
```

```
\---Karazhan Attunement---/
1. <quest name>: <giver, where>
2. ...
Last checked: <date>
```

- Data: `src/domain/raids/sampleAttunements.ts`.
- **Built 2026-12-24**, after re-checking every chain against Blizzard's own attunement post, Warcraft Wiki and
  Warcraft Tavern. It opens with whether you still need the attunement, since that is the question now:
  Blizzard ended Serpentshrine Cavern's and Tempest Keep's on 2026-08-27 (Kaivax, 2026-08-24), and no
  Blizzard text read says what happened to Karazhan's, so that one answers "you may still need it".
- Every reply shows the date it was last checked and links its first source. Change `today` and `checkedAt` in
  the data file, and the site and the bot both follow.

### 4. `/loot <raid or boss>`

A raid's loot, laid out as a table: boss on the left, drops on the right.

```
/loot karazhan
```

```
\---Karazhan Loot---/
Boss                     Loot
Attumen the Huntsman     Steelhawk Crossbow, Worgen Claw Necklace, Gloves of Saintly Blessings, +12 more
Moroes                   Emerald Ripper, Brooch of Unquenchable Fury, Royal Cloak of Arathi Kings, +N more
Maiden of Virtue         ...
...
```

- `/loot prince` (one boss) gives that boss's full list.
- Data: the boss files in `src/domain/raids/`, which hold complete loot tables for all five
  Phase 1 and 2 raids.
- **Discord's 2,000-character message limit.** A whole raid's loot will not fit in one message.
  Options, to decide when building:
  - Show the first few items per boss with "+N more", and let `/loot <boss>` show the rest.
  - Split across several messages, or use page buttons.
- Put the table in a code block so the columns line up.

### 5. `/farm <skill level or material>`

Where to farm, for Mining and Herbalism. Two ways to ask:

```
/farm mining 150
```

```
\---Mining 150---/
Range: <the skill range 150 falls in, and its ores>
Best zones: <zones, in the order the Professions page recommends>
Map: <link to the Professions page>
```

```
/farm fel iron
```

```
\---Fel Iron Ore---/
Skill needed: 300
Zones: Hellfire Peninsula, Zangarmarsh, Shadowmoon Valley, ...
```

- **By skill:** uses the levelling ranges in `src/domain/professions/gatheringGuides.ts` and
  `gatheringPlan.ts`, the same ranges the Professions page shows.
- **By material:** uses `src/domain/professions/nodeSpawns.json`, which has 45 gathering nodes, each
  with its required skill and the zones it spawns in, ordered by spawn count.
- Accept common names: "thorium", "fel iron", "adamantite", "felweed".
- Link to the matching route map on the website, since a chat reply cannot show the map.

### 6. `/import <string>`

Paste the string from the in-game addon (`/pdexport`). The bot reads your equipped gear and lists
upgrades.

```
/import <string from /pdexport>
```

```
\---Upgrades for Human Fury Warrior---/
Head: you wear <item>. Upgrade: Destroyer Battle-Helm (Prince Malchezaar, Karazhan)
Trinket 2: you wear <item>. Upgrade: Badge of the Swarmguard (<source>)
...
Already best-in-slot: Neck, Back, Main Hand
Open your character in Project Defeat: <link>
```

- Parsing: `src/domain/builds/addonImport.ts`, the same code the website's import uses.
- For each slot, compare what you wear with the ranked list for your spec. Anything ranked above
  your item is an upgrade. Show where it drops, using the same lookup as `/whodrops`.
- **Rankings from more than one source.** The rankings today come from Wowhead's guides. The goal is
  to also compare against other sources and show agreement, e.g. *"ranked higher by 3 of 3
  sources"*. Candidates to research first: Icy Veins guides, the wowsims presets, and BiS addons
  that players already use. For each one, check that its data is allowed to be reused, and that it
  covers TBC Phase 2 for Anniversary realms.
- The import string carries no name, realm or character ID, and the bot does not store it.

---

## How it's built

- **Language:** TypeScript on Node.js, using the discord.js library. That way the bot can import the
  project's `src/domain` code directly.
- **Where the code lives:** this `discord-bot/` folder, inside the Project Defeat repo, so the bot
  and the website always share the same data.
- **Replies are pure functions.** Each command is a function that takes the arguments and returns
  text, tested without Discord. The Discord part is a thin layer on top.
- **Tests:** a test per command checking the reply against real data, e.g. `/bis fury warrior` has
  17 lines, no ring enchant, and a weapon enchant on both hands.

## Running it on the Raspberry Pi

- **Keep it running:** a systemd service (or pm2) that starts on boot and restarts if it crashes.
- **Stay up to date:** a scheduled job pulls `main` from GitHub, and restarts the bot only when
  something changed. Push a data fix and the bot has it within the hour.
- **The bot token** lives in a `.env` file on the Pi only. It is never committed (`.env` is
  already in `.gitignore`). The owner creates the bot and its token in the Discord Developer Portal.
- **TunezBot vs a new bot:** undecided. Separate is simpler to reason about. Adding commands to
  TunezBot means one fewer process on the Pi.

## Build order

1. ~~**Data fixes:** weapon enchants~~ (done 2026-09-30), ~~the attunements~~ (re-checked 2026-12-24).
2. **Set up the bot:** ~~project skeleton~~ (done 2026-12-21), Discord app, running on the Pi, updating itself.
3. ~~**`/bis`**~~ (done 2026-12-21)
4. ~~**`/whodrops`** and **`/loot`**~~ (done 2026-12-21)
5. ~~**`/attune`**~~ (done 2026-12-24)
6. ~~**`/farm`**~~ (done 2026-12-21)
7. **`/import`** ~~with Wowhead rankings first~~ (done 2026-12-21), then add more ranking sources.

## Decided while building (2026-12-21)

The owner can change any of these.

- **A separate bot**, not new commands in TunezBot. The commands do not depend on Discord
  (`src/commands.ts`), so they could still move there.
- **Hunter scopes count** as weapon enchants in `/bis`: the bow is a hunter's weapon.
- **`/loot <raid>` shows three drops a boss and "+N more"**, naming the ones the most guides want, and
  `/loot <boss>` shows everything. Every raid and boss fits in one message; the longest is about 1,800
  characters.
- **Answers are visible to the channel.** "Nothing matches" and "which one did you mean" are only shown to
  the person who asked.
- **`/farm` also levels Skinning and Fishing**, since the app has those ranges, but only ores and herbs can be
  asked for by name. `/farm mining` alone lists the whole climb. A material names its three busiest zones, which
  is all the app keeps, and points to `/farm mining 75` for zones picked for your level: Silver's busiest are
  level 30 to 40.
- **The site has a new link for it**, `#farm=mining-300`, which opens the Professions page on that range's map.
- **`/import` answers only the person who asked.** It is their own gear, so they choose whether to show it.
- **It has a second, optional box, `spec`,** for talents that are split evenly and for checking another spec.
- **Gear newer than the app's phase is left out of the comparison**, and the reply says which slots. The owner's
  own Shaman wears eight Phase 3 items, and Phase 2's best is not an upgrade on them.
- **An upgrade names what you wear and its place on the list.** With one in nearly every slot that can be too long
  for a message, so then it names only the item and where it is from.
- **The build link is its own card** under `/bis`. It is about 1,500 characters, so the set and the link do
  not fit in one 2,000-character message.

## Open decisions

- Which extra ranking sources `/import` should use, once their terms are checked.
- Most of the catalogue (about 2,600 of 3,400 items, all but one of them gear no guide ranks) has no
  source recorded, so `/whodrops` says so. Filling it in needs a source.
