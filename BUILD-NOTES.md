# CRUMBLEWORKS build notes

CRUMBLEWORKS is an offline Canvas 2D construction-yard sandbox using the vendored Matter.js 0.20.0 build. The eight parts share a budget and combine through stiff joints, wheel axles, and ropes. Collisions drive the impact HUD, debris, camera shake, and synthesized audio. The Payload bay brakes the crate once it fits fully within the marked area.

## Round 3 changes

The masthead and invoice share one calculation: $120 per marked block that fully clears the cut line for the first time, $180 per TNT detonation, and $25 per cannon shot. The build budget tracks placement spending separately. Removing the unused-budget rebate makes the damage bill start at $0.00 and ensures the three displayed charges sum to TOTAL BILLED. Floating tags show charges as they accrue and combine nearby events of the same type.

The demolition tower is a 30-part, two-span frame including six marked blocks and two TNT barrels. The preassembled pieces start asleep and wake on impacts and the TNT blast. The collapse stage fires the cannon at the first barrel and freezes after 46 physics steps, the first step with four blocks fully below the line. Two upper blocks are still above it. The goal and demolition stages fire the same shot and continue to contract completion with smoke particles still present.

The invoice heading uses two lines. The cut line and label render above the parts, effects, and event tags. The build stage leaves the crate clear by removing the lone wheel. The footer shows SIMULATION HELD for title, completion, and staged stills, and SIMULATION PAUSED when paused. Local checks and critique material are ignored by Git.

## Round 3 verification

- The Node integration check exercised the game actions and vendored Matter.js. All 31 initial bodies, including the cannon, held identical positions and angles for 15 idle frames. Demolition completed with six blocks, two detonations, and one shot for $1,105.00. Payload completed with one shot for $25.00. Free build filed after one detonation for $180.00. Captured Canvas text matched the item amounts and both totals for all three.
- The staged collapse showed 4 / 6 BELOW LINE, two detonations, one shot, and $865.00, with three floating charges and a cannon trail in the game state. Build, title, and staged Free build showed $0.00. Goal and Demolition showed $1,105.00. Repeat runs produced identical Canvas text for all six shot modes.
- All 12 game modules passed `node --check`. Two local dossier runs produced identical SHA-256 manifests across 19 files, including the 1,151,953-byte dossier and four existing JPEGs under 256 KiB.
- The workspace sandbox denied the localhost server bind with `EPERM` and Chrome aborted on restricted socket operations. Fresh captures, visual inspection, browser request and exception checks, and PNG determinism remain pending. The stored JPEGs are from the prior round. P1 was deferred.
