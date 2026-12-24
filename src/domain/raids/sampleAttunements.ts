import type { AttunementChain } from './raidTypes'

/**
 * The attunement chains a Phase 2 player actually has to grind. Each is gated behind other
 * attunements — Karazhan for SSC, the Arcatraz key for TK, and Karazhan's own chain behind three
 * dungeon keys — which is why the prerequisites are listed separately from the steps. The steps
 * alone badly understate how long any of this takes.
 *
 * **Karazhan's chain was missing until 2026-08-23**, which was the conspicuous gap: it is the first
 * attunement every TBC character grinds, and Serpentshrine's own prerequisites already referred to
 * having done it. Its eight steps are each cited to the Wowhead quest id the wording was read from,
 * so a reader can check any line without trusting this file.
 *
 * Gruul's Lair and Magtheridon's Lair have no chains here because they have none in the game — both
 * open to any level 70 raid, which is why they are where a fresh 25-player group starts.
 *
 * All three are required during Phase 2, the phase this app targets (2026-05-14 on Anniversary realms).
 * Blizzard ended the SSC and TK attunements when Phase 3 opened on 2026-08-27 (Kaivax, 2026-08-24). No
 * Blizzard text read names Karazhan, and the sites that do disagree, so its `today` says so. On
 * Anniversary realms an attunement counts for every character on the Battle.net account.
 *
 * Re-checked 2026-12-24 against Blizzard's own attunement post, Warcraft Wiki's quest pages and Warcraft
 * Tavern's guides. That corrected Tempest Keep's title (it said "Hand of A'dal"), the Arcatraz key's
 * chain (it named two dungeons the chain never enters) and how the Mercy timer starts.
 */

const BLIZZARD_GUIDE = {
  name: 'Blizzard, "Get Attuned and Face the Overlords of Outland"',
  url: 'https://news.blizzard.com/en-us/article/23716331/get-attuned-and-face-the-overlords-of-outland',
}
const BLIZZARD_REMOVAL = {
  name: "Blizzard's Kaivax on the forums, 2026-08-24",
  url: 'https://us.forums.blizzard.com/en/wow/t/new-raids-open-at-300-pm-pdt-on-august-27/2340643/44',
}

export const sampleAttunements: readonly AttunementChain[] = [
  {
    id: 'karazhan-attunement',
    raidId: 'karazhan',
    name: "The Master's Key",
    summary:
      "Eight quests that cross two continents and four dungeons. The quest chain itself is not the expensive part — three of its steps need dungeon keys or attunements you must already hold, and the last one is a full Black Morass clear where Medivh has to survive eighteen waves.",
    prerequisites: [
      'Level 68 to start. The quests and their dungeons are level 70.',
      'The Shadow Labyrinth Key, from Talon King Ikiss in Sethekk Halls, for the first fragment. One person in the group is enough, or a rogue with 350 Lockpicking.',
      'The Key to the Arcatraz, itself a quest chain through Netherstorm, The Mechanar and The Botanica, for the third fragment. One person is enough, or a rogue with 350 Lockpicking. Everyone needs to fly to reach the door.',
      'Access to The Black Morass, by finishing the Caverns of Time quests through Old Hillsbrad (Escape from Durnholde), for the final step.',
      'A group for four level-70 dungeons: Shadow Labyrinth, The Steamvault, The Arcatraz and The Black Morass.',
    ],
    steps: [
      {
        order: 1,
        questName: 'Arcane Disturbances',
        title: 'Take two crystal readings under Karazhan',
        requirement:
          "Accept from Archmage Alturus at the foot of Karazhan's steps, then use the Violet Scrying Crystal at the Underground Well and the Underground Pond in the Master's Cellar and return to him.",
        location: 'Deadwind Pass',
        difficulty: 'Outdoor',
        notes: 'Wowhead quest 9824. Given alongside Restless Activity, and the cellar is the same trip, so they are done together rather than in sequence. Blizzard\'s own guide starts one step earlier, with Apprentice Tasserel in Shattrath\'s Lower City, who sends you to Alturus.',
      },
      {
        order: 2,
        questName: 'Restless Activity',
        title: 'Collect 10 Ghostly Essence',
        requirement:
          'Kill the ghosts in the same cellar until you have 10 Ghostly Essence, and hand them to Archmage Alturus.',
        location: 'Deadwind Pass',
        difficulty: 'Outdoor',
        notes: 'Wowhead quest 9825.',
      },
      {
        order: 3,
        questName: 'Contact from Dalaran',
        title: "Carry Alturus's Report to Dalaran",
        requirement: "Take Alturus's Report to Archmage Cedric, outside the Dalaran dome in the Alterac Mountains.",
        location: 'Alterac Mountains',
        difficulty: 'Outdoor',
        notes: 'Wowhead quest 9826. A long ride north through the Eastern Kingdoms, and the reason people run this chain with a mage or a hearthstone plan.',
      },
      {
        order: 4,
        questName: 'Khadgar',
        title: 'Report to Khadgar in Shattrath',
        requirement: "Take Cedric's reply through the Dark Portal to Khadgar, in the centre of Shattrath City.",
        location: 'Shattrath City (Terokkar Forest)',
        difficulty: 'Outdoor',
        notes: 'Wowhead quest 9829.',
      },
      {
        order: 5,
        questName: 'Entry Into Karazhan',
        title: 'Loot the First Key Fragment',
        requirement:
          'Clear Shadow Labyrinth to Murmur and take the First Key Fragment from the arcane container in his chamber, then return to Khadgar.',
        location: 'Shadow Labyrinth (Auchindoun, Terokkar Forest)',
        difficulty: 'Normal',
        notes: 'Wowhead quest 9831. Normal difficulty is enough for all three fragments — none of this chain needs Heroic.',
      },
      {
        order: 6,
        questName: 'The Second and Third Fragments',
        title: 'Loot the remaining two fragments',
        requirement:
          "Take the Second Key Fragment from an arcane container in The Steamvault, in the pool just before Hydromancer Thespia's room, and the Third from an arcane container in The Arcatraz, in the right-hand corner of the first room past the staircase. Return both to Khadgar.",
        location: 'The Steamvault (Zangarmarsh) and The Arcatraz (Netherstorm)',
        difficulty: 'Normal',
        notes:
          "Wowhead quest 9832, which words them as Khadgar's own hiding places: the second at the bottom of Serpent Lake before Coilfang drained it, the third in a Tempest Keep chamber that \"has become a prison\". The Arcatraz needs its key, which is why that is listed as a prerequisite rather than as part of this step.",
      },
      {
        order: 7,
        questName: "The Master's Touch",
        title: 'Have Medivh charge the key',
        requirement:
          "Take the Restored Apprentice's Key into the Black Morass and defend Medivh through all eighteen waves. He enables the key when the portal closes.",
        location: 'The Black Morass (Caverns of Time, Tanaris)',
        difficulty: 'Normal',
        notes:
          'Wowhead quest 9836. The step that fails groups: if Medivh dies the event starts over, so a wipe on the last waves costs the whole run rather than a corpse walk.',
      },
      {
        order: 8,
        questName: 'Return to Khadgar',
        title: "Turn in for The Master's Key",
        requirement:
          "Show the charged key to Khadgar in Shattrath City. He hands back The Master's Key, which is the permanent attunement.",
        location: 'Shattrath City (Terokkar Forest)',
        difficulty: 'Outdoor',
        notes: 'Wowhead quest 9837, rewarding item 24490.',
      },
    ],
    reward:
      "The Master's Key — permanent access to Karazhan. Serpentshrine Cavern's attunement passes through here too, at Nightbane. On Anniversary realms it counts for every character on your account.",
    today: {
      needed: 'unclear',
      line: 'You may still need it: nobody has confirmed whether the door still wants the key.',
      detail:
        "When Blizzard ended Serpentshrine Cavern's and Tempest Keep's attunements on August 27, 2026, it did not mention Karazhan, and the sites that do disagree. Bring someone who has The Master's Key.",
    },
    checkedAt: '2026-12-24',
    sources: [
      BLIZZARD_GUIDE,
      { name: 'Warcraft Wiki, The Master\'s Key', url: "https://warcraft.wiki.gg/wiki/The_Master's_Key" },
      { name: 'Warcraft Tavern, Karazhan attunement', url: 'https://www.warcrafttavern.com/tbc/guides/karazhan-attunement/' },
    ],
    needsVerification: true,
    notes:
      'Quest names, ids, givers and objectives were read from Wowhead\'s TBC Classic quest pages (9824, 9825, 9826, 9829, 9831, 9832, 9836, 9837), and the order, level and fragment locations agree with Blizzard\'s guide, Warcraft Wiki and Warcraft Tavern. What is not settled is whether Karazhan still needs its key since Phase 3 opened on 2026-08-27: one site says it opened with the others, another says its key is the one still needed, and no Blizzard text read names it.',
  },
  {
    id: 'serpentshrine-cavern-attunement',
    raidId: 'serpentshrine-cavern',
    name: "The Cudgel of Kar'desh",
    summary:
      'A short chain by TBC standards — two raid items and a walk back to a heroic dungeon — but it is expensive because both items come from Phase 1 raid bosses, one of which (Nightbane) needs its own quest chain and Violet Eye reputation before it can even be summoned.',
    prerequisites: [
      'Level 70.',
      'Revered with Cenarion Expedition, for the Reservoir Key that opens the Heroic Coilfang dungeons. On Anniversary realms the key is shared across your account: once one character is Revered, the others buy it at Friendly.',
      'A raid group able to kill Gruul the Dragonkiller (25-player).',
      'A Karazhan group with someone who holds the Blackened Urn, which requires Honored with The Violet Eye and the Medivh\'s Journal quest chain. One person holding it is enough.',
    ],
    steps: [
      {
        order: 1,
        questName: "The Cudgel of Kar'desh",
        title: 'Pick up the quest from Skar\'this the Heretic',
        requirement:
          "Clear Heroic The Slave Pens as far as Mennu the Betrayer, then talk to the caged naga Skar'this the Heretic just past him and accept the quest.",
        location: 'The Slave Pens, Coilfang Reservoir (Zangarmarsh)',
        difficulty: 'Heroic',
        notes: 'Heroic difficulty specifically — Skar\'this is not present on normal.',
      },
      {
        order: 2,
        title: 'Loot the Earthen Signet',
        requirement: "With the quest in your log, kill Gruul the Dragonkiller and loot the Earthen Signet from his corpse. Gruul and Nightbane can be done in either order.",
        location: "Gruul's Lair (Blade's Edge Mountains)",
        difficulty: 'Raid',
      },
      {
        order: 3,
        title: 'Loot the Blazing Signet',
        requirement:
          "Summon Nightbane on Medivh's Terrace with the Blackened Urn and kill him, then loot the Blazing Signet. Nightbane is optional content, so most groups schedule this deliberately rather than stumbling into it.",
        location: 'Karazhan (Deadwind Pass)',
        difficulty: 'Raid',
        notes: 'The Blackened Urn itself comes from the Medivh\'s Journal chain, which needs Honored with The Violet Eye plus Heroic runs of Sethekk Halls (Darkweaver Syth) and The Shattered Halls (Grand Warlock Nethekurse).',
      },
      {
        order: 4,
        questName: "The Cudgel of Kar'desh",
        title: "Turn in to Skar'this",
        requirement:
          "Return to Skar'this the Heretic in Heroic The Slave Pens with both signets and hand in the quest. He casts The Mark of Vashj on you, which is the permanent attunement.",
        location: 'The Slave Pens, Coilfang Reservoir (Zangarmarsh)',
        difficulty: 'Heroic',
      },
    ],
    reward:
      'The Mark of Vashj — permanent access to Serpentshrine Cavern. With Tempest Keep\'s attunement done as well, the title "Champion of the Naaru". On Anniversary realms it counts for every character on your account.',
    today: {
      needed: 'no',
      line: "You don't need it any more: Blizzard ended it on August 27, 2026.",
      detail: 'Since then a raid can also skip straight to Lady Vashj.',
    },
    checkedAt: '2026-12-24',
    sources: [
      BLIZZARD_REMOVAL,
      BLIZZARD_GUIDE,
      { name: "Warcraft Wiki, The Cudgel of Kar'desh", url: 'https://warcraft.wiki.gg/wiki/The_Cudgel_of_Kar%27desh' },
      { name: 'Warcraft Tavern, Serpentshrine Cavern attunement', url: 'https://www.warcrafttavern.com/tbc/guides/serpentshrine-cavern-attunement/' },
    ],
    notes:
      "The Reservoir Key stayed at Revered with Cenarion Expedition through Phase 2 (Warcraft Tavern's attunement and Cenarion Expedition guides); Blizzard lowered Heroic keys to Honored on 2026-10-22. No source read says whether every raider on the quest gets a signet from one kill, so this no longer says so.",
  },
  {
    id: 'tempest-keep-attunement',
    raidId: 'tempest-keep',
    name: 'The Trial of the Naaru',
    summary:
      'The long one. Three trials across four Heroic dungeons and then a Magtheridon kill, all gated behind the Cipher of Damnation questline in Shadowmoon Valley, about 25 quests, and the Arcatraz key. Budget several evenings, and note that every trial but the last is Heroic only, so the whole group needs keys and gear before this can start.',
    prerequisites: [
      'Level 70.',
      'The Cipher of Damnation questline in Shadowmoon Valley completed — A\'dal will not offer the trials until it is done. It starts with The Hand of Gul\'dan, from Earthmender Sophurus (Alliance, Wildhammer Stronghold) or Earthmender Splinthoof (Horde, Shadowmoon Village).',
      'The Key to the Arcatraz, or a rogue with 350 Lockpicking. The key comes from A\'dal at the end of the Netherstorm chain that starts with Assisting the Consortium, for shards from the last bosses of The Mechanar and The Botanica.',
      'Heroic keys for Hellfire Citadel, Coilfang Reservoir, Auchindoun, and Tempest Keep (Revered with each of the relevant factions in Phase 2; Honored since October 22, 2026).',
      'A raid group able to kill Magtheridon (25-player).',
    ],
    steps: [
      {
        order: 1,
        questName: 'The Tempest Key',
        title: "Speak to Khadgar and A'dal",
        requirement: "Finishing The Cipher of Damnation brings a letter to see Khadgar in Shattrath City. Take 'The Tempest Key' from him, which sends you to A'dal to begin the trials.",
        location: 'Shattrath City (Terokkar Forest)',
        difficulty: 'Outdoor',
      },
      {
        order: 2,
        questName: 'Trial of the Naaru: Mercy',
        title: 'Save the prisoners in Shattered Halls',
        requirement:
          'Reach the Shattered Hand Executioner in Heroic The Shattered Halls before he has killed all three prisoners, kill him, and loot the Unused Axe of the Executioner. The timer starts at the gauntlet after Grand Warlock Nethekurse, so clear up to there at your own pace and hurry from then on.',
        location: 'The Shattered Halls, Hellfire Citadel',
        difficulty: 'Heroic',
      },
      {
        order: 3,
        questName: 'Trial of the Naaru: Strength',
        title: 'Two heroic final bosses',
        requirement: "Loot Kalithresh's Trident from Warlord Kalithresh in Heroic The Steamvault and Murmur's Essence from Murmur in Heroic Shadow Labyrinth. Both are needed, in either order.",
        location: 'The Steamvault (Coilfang Reservoir) and Shadow Labyrinth (Auchindoun)',
        difficulty: 'Heroic',
      },
      {
        order: 4,
        questName: 'Trial of the Naaru: Tenacity',
        title: 'Keep Millhouse Manastorm alive',
        requirement:
          'Kill Harbinger Skyriss in Heroic The Arcatraz with Millhouse Manastorm still alive. He pulls aggro constantly and stands in everything, which is what makes this the trial groups fail most.',
        location: 'The Arcatraz, Tempest Keep',
        difficulty: 'Heroic',
      },
      {
        order: 5,
        questName: 'Trial of the Naaru: Magtheridon',
        title: 'Kill Magtheridon',
        requirement: "Kill Magtheridon in Magtheridon's Lair and return to A'dal.",
        location: "Magtheridon's Lair, Hellfire Citadel",
        difficulty: 'Raid',
      },
    ],
    reward:
      "The Tempest Key (access to The Eye) and the Phoenix-fire Band. With Serpentshrine Cavern's attunement done as well, the title \"Champion of the Naaru\". On Anniversary realms the attunement counts for every character on your account.",
    today: {
      needed: 'no',
      line: "You don't need it any more: Blizzard ended it on August 27, 2026.",
      detail: "Since then a raid can also skip straight to Kael'thas Sunstrider.",
    },
    checkedAt: '2026-12-24',
    sources: [
      BLIZZARD_REMOVAL,
      BLIZZARD_GUIDE,
      { name: 'Warcraft Wiki, The Tempest Key', url: 'https://warcraft.wiki.gg/wiki/The_Tempest_Key_(quest)' },
      { name: 'Warcraft Tavern, Tempest Keep attunement', url: 'https://www.warcrafttavern.com/tbc/guides/tempest-keep-the-eye-attunement/' },
    ],
    notes:
      'The Heroic keys needed Revered with each faction through Phase 2, not Honored as this file said until 2026-10-11. The title was "Hand of A\'dal" here until 2026-12-24; Blizzard and Warcraft Wiki both say "Champion of the Naaru", for this chain and Serpentshrine Cavern\'s together. Warcraft Wiki gives two lengths for the Mercy timer, so none is stated.',
  },
]

export function getAttunementChainById(id: string): AttunementChain | undefined {
  return sampleAttunements.find((chain) => chain.id === id)
}

export function getAttunementChainForRaid(raidId: string): AttunementChain | undefined {
  return sampleAttunements.find((chain) => chain.raidId === raidId)
}
