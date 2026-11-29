# CRUMBLEWORKS build notes

CRUMBLEWORKS is an offline Canvas 2D construction-yard sandbox using the vendored Matter.js 0.20.0 build. The eight parts share a budget and combine through stiff joints, wheel axles, and ropes. Collisions drive the impact HUD, debris, camera shake, and synthesized audio. The Payload bay brakes the crate once it fits fully within the marked area.

## Play-tested in desktop Chrome

- **Demolition** — dragged out a steel girder, aimed at the tower base, and fired a cannon shot. All six marked blocks cleared the cut line and the contract completion screen appeared.
- **Payload** — advanced from Demolition, aimed the cannon at the crate, and fired. The crate entered the bay and the completion screen appeared.
- **Free build** — used the toolbar and keyboard to place, scale, rotate, and salvage parts, detonated TNT with a click, then filed the invoice. Tested keep building, clear with confirmation, and restart.

The four listed shot modes were rendered in headless Chrome through `node serve.ts`, inspected as 1280×800 PNGs, and captured directly as JPEGs under 256 KiB each. Repeat navigation produced byte-identical PNGs. The optional `?shot=demolition&seed=1` and `?shot=free&seed=1` modes also reached their completion screens. Chrome reported no uncaught page exceptions or external page requests during the run.

Every JavaScript module passed `node --check`. Two packaging runs produced identical game, screenshot, and dossier bytes.
