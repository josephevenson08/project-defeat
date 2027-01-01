import type { CharacterRole } from './domain/character/characterTypes'

/**
 * Surfaces that are built but deliberately not shown yet.
 *
 * A flag here is a statement that the feature works well enough to keep compiling and testing, but
 * not well enough to put in front of someone as if its output were trustworthy. Deleting the code
 * would lose the work; leaving it visible would present numbers the project knows to be wrong. This
 * is the third option.
 */

/**
 * The roles the Simulation tab is shown for.
 *
 * **The tab is a DPS surface, by the repo owner's call on 2026-08-21.** It answers "how much damage
 * does this build do", which is a question only a damage spec is asking. A Healer's estimate and a
 * Tank's Effective Health are both still computed and still tested — the math did not go anywhere —
 * but neither is put in front of someone as a headline number, because neither is what this project
 * is for.
 */
const SIMULATION_ROLES: ReadonlySet<CharacterRole> = new Set<CharacterRole>(['Physical DPS', 'Caster DPS'])

/**
 * The Simulation tab — the encounter settings, the DPS/HPS estimate, the stat weights derived from
 * re-running it, and the upgrade finder built on those.
 *
 * **This text has now been wrong twice, in the same way both times, and that is the thing to know
 * before editing it.** It first said rage was unmodelled, healer HPS had no mana constraint and
 * procs were unpopulated; all three were fixed and the text was not. It was then rewritten to say
 * talent scaling reached the simulation nowhere — true on 2026-08-16, false on 2026-08-17 when
 * `37e2cf2` wired it in, and still sitting there after `fba60c8` took it to all 11 Physical DPS
 * specs. Closing a gap never forces the sentence describing that gap to change, so **the three
 * claims below that carry a number are each pinned by an assertion in `tests/planner.spec.ts` that
 * fails when they stop being true** — the rotation count, the talent split, and the rage figures.
 * Do not add a numeric bullet here without one.
 *
 * The variance bullet near the end is an absence claim — "no variance" — which nothing can usefully
 * assert, because the assertion would have to name the thing that does not exist. It is instead
 * written so that *adding* the feature makes the sentence obviously false to whoever adds it. That
 * is weaker, and it is called out rather than papered over: this file has twice claimed more rigour
 * than it had. The bullet beside it was the other absence claim, "no spell school", and it proved
 * the point: abilities gained a school and the sentence sat false until 2026-11-01.
 *
 * **Shown for DPS specs since 2026-08-21, hidden for Healer and Tank**, and here is what is
 * actually true about it now.
 *
 * - **Rotations cover 5 specs of 27.** Warrior Arms and Fury press three buttons each; Affliction
 *   maintains four damage-over-time effects with a Shadow Bolt filler; Shadow keeps two DoTs up,
 *   presses Mind Blast on cooldown and channels Mind Flay in the gaps; Destruction maintains Immolate
 *   and fills with Shadow Bolt (Incinerate until 2026-12-14). The other 22 are a single-ability approximation, which understates any
 *   spec whose damage is spread across several buttons. Still the largest remaining gap. See
 *   ROTATION-SCOPE.md.
 * - **The estimate is now measured rather than asserted to be roughly right.** `dpsReference.ts`
 *   holds the logs' 95th percentile for all 20 DPS specs (Warcraft Logs, Phase 2; archon.gg's same
 *   figure until 2026-11-02, mislabelled "averages" here), and a test compares every spec at best case
 *   against them. Fifteen specs read **1.01x to 1.72x low** and four read above, Marksmanship aside
 *   (both below). This file got that range wrong four times by not moving when the model improved, so
 *   the test brackets it on both sides and fails on an improvement, which is the only thing that has
 *   reliably forced this prose to keep up.
 *
 *   **Fire, Frost, Balance and Elemental read above the 95th percentile since 2027-01-01** (Frost
 *   furthest, 1.43x), when the spell talents of every caster were priced and partial resists were taken
 *   off. Until then *no* spec was allowed above its reference, because one that was had been counting
 *   something twice, caught twice. This was checked for that and is not it: wowsims' stored results are
 *   above the same percentiles for the same four, in weaker gear, and on wowsims' own stats this model
 *   reads below wowsims over a minute; over five, Fire alone reads 8% above, where theirs runs out of
 *   mana (`tests/planner.spec.ts`, which now demands both of any spec above the logs).
 *   What is left is what a best case is: every buff, no movement, and mana that never runs out. The
 *   caster estimate has no mana budget outside the warlock's, so these four are the ones to read as a
 *   ceiling rather than a parse.
 *
 *   **Warlock Demonology was the worst spec, and what it was missing is the same thing the hunter
 *   was: a pet.** The Felguard has been modelled since 2026-08-29 (`warlockPet.ts`), for the one spec
 *   that keeps its demon. Master Demonologist is still refused, because its bonus depends on which
 *   demon is out and the Felguard model doesn't read it yet. This paragraph said "Its demon is
 *   unmodelled" until 2026-10-09, contradicting `docs/known-limitations.md`.
 *
 *   **Marksmanship is exempt, the one spec that is (the owner's call, 2026-11-02).** At a sourced
 *   raid build (Warcraft Tavern's 14/44/3, it had only the one-tree fill before) and with the raid's
 *   physical debuffs, it reads 1,578 against a 95th percentile of 1,386 drawn from 5,495 parses of a
 *   spec the guides rate F-tier in PvE; Beast Mastery's has 317,425. No double count was found: Blood
 *   Frenzy alone takes it over. Its reference carries `thin` with that reason, so the check skips it,
 *   the trust range leaves it out and the panel says why. A second exemption has to be argued the
 *   same way, never added to make a test pass. **Subtlety (1,276 parses) and Assassination (2,013)
 *   are thinner still and both sit at 1.01x**: the next change to either will cross.
 *
 *   **The third time was not a double count, and Subtlety was then the closest, at 1.02x** (on the
 *   Warcraft Logs figures with the physical debuffs, 2026-11-02, it is again, at 1.01x). Rogue Dual
 *   Wield Specialization took Subtlety to 1,295 against 1,292 (2026-10-29), and it adds exactly half
 *   the off hand and moves nothing else. The cause was the build: wowsims' Subtlety preset is a
 *   Combat-majority Hemorrhage build, which a log would file as Combat, so it was being compared with
 *   players of a different tree. Subtlety is measured at a guide's 20/0/41 now
 *   (`domain/talents/calibrationBuilds.ts`). Read the next crossing with that in mind too: before
 *   looking for a double count, check the build is the one the reference's players run. Subtlety has
 *   the most still unmodelled (Lethality on Hemorrhage, finishers, Hemorrhage's own debuff), so it is
 *   among the likeliest to cross next, and its reference comes from a niche spec's 1,276 parses.
 * - **And "single-ability approximation" was itself too generous until 2026-08-23**, which is worth
 *   keeping here rather than quietly fixing: the three hunter specs had *no* ability modelled at all.
 *   `resolveRotation` filtered on the literal `'Melee Special'`, so Steady Shot — catalogued,
 *   sourced and correct — reached nothing, and a hunter's estimate was auto shots alone without
 *   naming the button they press all fight. Stage 1 of ROTATION-SCOPE closed it: the shot is bounded
 *   by the 1.5s hunter GCD (which ranged haste does not reduce) and by one shot per auto-shot cycle,
 *   both read off wowsims. It is worth **174 DPS to a Marksmanship hunter on the default set**, which
 *   is the size of the hole a filter literal was hiding.
 * - **A hunter's pet is a second attacker, and it presses three buttons.** Its auto attack is modelled
 *   — its own weapon, its own attack table, 22% of the owner's ranged attack power and no inherited
 *   crit — along with every Beast Mastery talent this model can express, a focus bar spent on Bite
 *   and Claw in priority order, Kill Command, and Frenzy speeding its swings. The pet is **16.5% of a
 *   best-case Beast Mastery hunter** (17.5% until Hunter's Mark lifted the Hunter's own shots and not
 *   the pet's, then Bestial Wrath its own, both 2026-11-02), against an attributed share nearer a third.
 *
 *   **Whether a pet ability scales is what decides its worth, and the two kinds behave oppositely.**
 *   Bite and Claw are `BaseDamageConfigRoll` — flat, with **no attack power scaling at all** — so
 *   they add about 2.0% and gear cannot move them. Kill Command is a real weapon swing plus 127, so
 *   it follows the owner's attack power through the pet's 22% inheritance, and it is worth **3.2%**:
 *   more than Bite and Claw together despite landing only 7.7 times a minute.
 *
 *   **Three gates, pointing at three different things**, which is the part worth holding on to. Bite
 *   and Claw are gated on the pet's **focus**. Kill Command on the **owner's** crits — upstream opens
 *   a 5-second window on any owner crit, so its rate is `1 / (5 + 1/crits per second)`, about half
 *   what the cooldown alone would allow, and its 75 mana joins the reported drain. Frenzy on the
 *   **pet's** crits, as a refreshing 8-second aura whose uptime is `1 - exp(-8λ)` rather than the
 *   Markov chain Flurry needs, and it reaches the auto attack alone because the abilities are
 *   focus-bound rather than speed-bound.
 *
 *   **What moves Bite and Claw is Bestial Discipline, not gear**, and getting that backwards is a
 *   mistake this repo made and a test caught. Gear alone takes them from 17.5% of the pet to 15.1%;
 *   Bestial Discipline takes them to 27.8% by doubling focus income.
 *
 *   Bestial Wrath is priced since 2026-11-02, at its duration over its cooldown like the other class
 *   cooldowns (`classCooldowns.ts`). Still missing: the half of Focused Fire
 *   that grants Kill Command 10% crit a rank — a per-spell bonus, where every field here is shaped
 *   like an actor. The estimate names the pet family it assumes, because the eight families span 0.91
 *   to 1.1 on damage and this app has no picker for them.
 * - **Spells record a school now**, for all 18 caster abilities that have one, each read off its own
 *   `SpellSchool` upstream rather than inferred from the class — a Druid's Starfire is Arcane, not
 *   Nature. That unlocks school-scoped multipliers, of which **Demonic Sacrifice is the first**: a
 *   warlock who sacrifices their demon gets +15% to Shadow or Fire, applied per spell rather than to
 *   the total.
 *
 *   **It moves nothing in the calibration table, and that is a harness limitation rather than a
 *   modelling one.** The best-case harness fills one tree, so only Demonology reaches Demonic
 *   Sacrifice — and Demonology is the one spec that keeps its demon instead of sacrificing it. The
 *   mechanism is asserted directly instead of through the table, because the table cannot show it.
 * - **Slice and Dice is modelled for every rogue, and it deals no damage.** It spends 25 energy and
 *   five combo points to buy **30% melee speed**, so the multiplier lands in the white-damage swing
 *   rate beside gear haste and Flurry rather than in the damage table. It was worth about a fifth to
 *   every rogue spec when it landed on 2026-08-27 — a historical delta rather than a live claim, so it
 *   carries no assertion; the constants below all do. Three ceilings decide whether it stays up — energy, a 1-second global cooldown,
 *   and five combo points — and the points are what can actually bind, because five points is five
 *   fillers and the filler is itself energy-bound. Relentless Strikes hands back exactly the 25 it
 *   costs, so a talented rogue holds it at 100% without visibly paying.
 *
 *   **Combat Potency feeds it, and reads landed off-hand hits only** (`ProcMaskMeleeOH`), so the two
 *   talents form a loop: faster swings, more procs, more energy, more combo points, more Slice and
 *   Dice. It is iterated in three passes. What the haste does **not** do is speed the specials —
 *   those are bounded by energy and the global cooldown, neither of which melee haste touches.
 * - **Retribution's Holy damage is modelled, and it is faction-split.** Seal of Blood adds 35% of
 *   weapon damage to every landed white hit; Seal of Command adds 70% at 7 procs per minute; the
 *   judgement lands on the Judgement button's 10s cooldown. **Seal of Blood is Horde-only in Phase 2**
 *   — Judgement of Blood deals 295-325 where Judgement of Command deals 68-73 — so the model reads
 *   `character.faction`. Worth **112.5 DPS to a Horde Ret and 70.6 to an Alliance one**, which is more
 *   than half of what the spec does.
 * - **Holy damage is the one thing on the physical path that armor does not reduce**, and it is added
 *   after mitigation rather than inside it. Nothing else on that path is unmitigated today; anything
 *   added later that is not physical has to make the same distinction or it loses ~42% silently.
 * - **Windfury Weapon is modelled for Enhancement, and it is not an ability.** It is a proc against
 *   the main-hand swing rate — 20% per landed swing, capped by a 3s internal cooldown, two extra
 *   attacks at +475 attack power — folded into white damage rather than layered as a special. Worth
 *   **25.8 DPS on the default set**, against 36 for Stormstrike. The main hand is *assumed* to carry
 *   the imbue, since there is no weapon-imbue slot to read, and Elemental Weapons is not applied
 *   because it has no ingested talent effect.
 * - **No mana-costed ability is capped by mana, and the readout says so.** `StatBlock` has no mana
 *   field, so the estimate reports the mana per second the modelled rate spends rather than enforcing
 *   a pool it would have to invent. It reaches every mana-costed physical ability, not just the
 *   hunter shot that prompted it — an Enhancement shaman sees it for Stormstrike, which is the spec
 *   where TBC mana pressure actually bites. Aspect of the Viper, Judgement of Wisdom, Shamanistic
 *   Rage and potions are all unmodelled. The warlock is the exception since 2026-12-14: its spend
 *   above MP5 is bought back with Life Tap, a global each (`lifeTap.ts`).
 * - **Talents reach all 27 specs.** All nine classes are ingested and every one of the four role paths
 *   takes them as of 2026-08-19. The effect count is deliberately not written here: this sentence
 *   said "49" while the file held 63, and then 68, which is this file's own recurring failure in
 *   miniature. `talentEffects.json` carries the figure and a test asserts it matches the list. Each reads only its own fields, which is asserted in
 *   both directions: a Shaman's melee talent must move an Elemental score by exactly nothing, and a
 *   Warrior's Cruelty must not move Effective Health.
 * - **What that does *not* mean is that talents are fully modelled**, and the difference matters more
 *   than the coverage figure. Talent groups are still refused by name, each with a reason — but the
 *   **count is asserted from the data rather than written here**, because the figure that used to sit
 *   in this sentence went stale the moment the ingest changed, which is this file's own recurring
 *   failure. The **per-spell** ones — Ignite, every "Improved &lt;nuke&gt;" — are priced in a table of
 *   their own (`spellTalents.ts`), the warlock's since 2026-12-14 and the mage's, shaman's, priest's and
 *   druid's since 2027-01-01. What is refused now is what needs a timeline, and melee abilities' talents.
 * - **The stat-pipeline group is no longer among them** (2026-08-20). Toughness, Vitality, Divine
 *   Strength, Sinister Calling, Arcane Mind and the Intellect- and Spirit-to-spell-power talents now
 *   reach `calculateStats`, so they move the stat rail, the gear rankings and the upgrade finder as
 *   well as the estimate. A talented tank no longer reads low for that reason. What is still refused
 *   for a stat reason is narrower: Health and Mana, which `StatBlock` has no field for.
 * - **Melee DPS still reads low, and the remaining cause is rage income, not talents.** A talented
 *   Fury warrior's income is asserted to sit **above the 3.4/sec an untalented one makes and below
 *   the 7.5 Bloodthirst and Whirlwind want** — a band rather than a point, so verification work does
 *   not break it — and the estimate is required to still say the dump is unfunded. Every expressible
 *   source is modelled; what is left is rage from damage taken, an encounter input pinned at 0 since
 *   the encounter was fixed. (It reads about 5.4 today, which is *not* pinned: only the band is.)
 * - **No multi-iteration variance and no result charting**, so a single point estimate is all there
 *   is to show.
 * - **Spell school is recorded per ability** (`SignatureAbility.spellSchool`), and two things read
 *   it: the talents' school multipliers (Demonic Sacrifice) and, since 2026-11-01, the target's
 *   school debuffs (Curse of the Elements on Arcane, Fire, Frost and Shadow; Misery on every magic
 *   school; Shadow Weaving, Improved Scorch and Winter's Chill on one each), multiplied together as
 *   wowsims applies them. A buff still has no school field, so Sanctity Aura is listed, not applied.
 *
 * **That judgement was taken on 2026-08-21 and it was taken per role, not globally.** The argument
 * against showing it — a caveat under a confident-looking number is not enough when the number is
 * off by this much, because people read the number and skip the caveat — is unchanged. What changed
 * is who sees it: a DPS spec is the audience the estimate was built for, and the tab discloses its
 * own gaps per spec. Healer and Tank stay hidden, so the two role paths whose output nobody is here
 * to read cannot be mistaken for a headline.
 *
 * `?simulation=1` still forces the tab on for any role. It is an escape hatch for development and
 * for the browser tests that exercise the healer and tank math, **not** a second product decision.
 */
export function isSimulationEnabled(
  role: CharacterRole,
  search: string = typeof window === 'undefined' ? '' : window.location.search,
) {
  return SIMULATION_ROLES.has(role) || new URLSearchParams(search).has('simulation')
}
