---
type: spec
class: Mage
spec: Fire
role: Caster DPS
generated: true
tags: [brain/domain, domain/spec, role/Caster-DPS]
---

# Fire Mage

[[Mage]] · [[Caster DPS]]

## Signature ability

**Fireball** (rank 13) — spell ID 27070, Direct Damage

- Cast: 3.5s · GCD 1.5s
- Base amount: 649–821
- Spell power coefficient: 1 (basis: hardcoded exception)
- Cost: 425 Mana

> Fireball is the Fire mage filler. The real rotation also keeps a Scorch stack up for Improved Scorch and weaves Fire Blast, which this does not cast. Ignite is priced on every crit since 2027-01-01 (`spellTalents.ts`). Improved Fireball shortens the cast by up to 0.5s; as of patch 2.3 this does not reduce the coefficient, which is why the 3.5s value is safe to keep at 1.0.

## Best in slot

- **Phase 2** — 61 ranked entries across 15 slots · source: Fire Mage DPS Best in Slot (BiS) Phase 2 Gear Guide



Sends you to: [[Gruul's Lair]], [[Karazhan]], [[Magtheridon's Lair]], [[Serpentshrine Cavern]]

## Where this lives in the code

- [[domain.bis.bisLists]] — `src/domain/bis/bisLists.ts`
- [[domain.abilities.sampleSignatureAbilities]] — `src/domain/abilities/sampleSignatureAbilities.ts`

## Related

- [[Best in Slot]]
- [[Signature Abilities]]
- [[Stat Weights]]
- [[Needs Verification]]

Up: [[TBC Knowledge Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
