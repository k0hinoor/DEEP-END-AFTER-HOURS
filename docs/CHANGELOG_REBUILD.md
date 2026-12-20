# Rebuild changelog

Branch: `arena/9a564022-deep-end-after-hours`  
Base: `bcdfa7c0e23e3599fe052aed7b7b330cf93fe8f4`  
Current checkpoint: Milestones 1–2 complete; environment/art milestone is next.

## Current checkpoint — 20 December 2026

### Physics, doors, and creature navigation

- Changed the worker Arcade footprint from a small `36×22` source-pixel box to `52×40`, offset `(22,104)`. At sprite scale `0.58`, the browser reports `30.16×23.20` world units; the lower edge coincides with the feet. Collision remains independent of the sprite artwork.
- Expanded and aligned all seven dynamic door collider slabs to fill their connecting passage dimensions: WEST CONCOURSE `18×120`, LOCKER PASSAGE `105×18`, FLUME WALK `18×95`, LOWER PASSAGE `205×18`, DRAIN WALK `120×18`, SERVICE HALL `130×18`, PIPE LINK `18×120`.
- Replaced the creature's static room-zone graph with a breadth-first room-link search that considers the actual connector region, open/closed door state, and `canCreatureEnter` water-state rules. The creature continues to collide with the physical wall, obstacle, and door groups. Full in-room obstacle pathfinding is not implemented.
- Exposed the scene's zone data for observable QA and gameplay integrations.
- Added `tests/browser-physics.test.js` and `npm run test:browser`. With `CHROMIUM_PATH` set, the test starts Vite, launches headless Chromium, and validates live Phaser Arcade bodies rather than a mock-only geometry model. It sweeps every wall (52) and obstacle (16), checks diagonal normalization/walking/sprint speed, all seven door states and their full passage widths, open/closed route results, actual E-key toggling, and page errors.
- Captured `docs/qa/arcade-physics-browser.png` and `docs/qa/packaged-gameplay.png`.

### Verification run

- `npm install` — completed; 29 packages audited, 0 vulnerabilities.
- `npm test` — 11 passed, 0 failed, 1 skipped. The browser test is skipped here when no `CHROMIUM_PATH` is supplied; it was also run explicitly and passed.
- `CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib npm run test:browser` — 1 passed, 0 failed. All 52 wall bodies and all 16 obstacle bodies blocked their tested sweeps; seven doors blocked closed and traversed open; E opened/closed the live door. Player body measured `30.16×23.20`; walking `131.1`, diagonal peak `130.6`, sprint `194.1` world-units/sec. No browser page errors.
- `npm run build` — passed (Vite production build).
- `npm run package` — passed; generated `crazygames-upload.zip`, 21 files, 0.72 MB; archive root contains `index.html` and the optimized bundle/assets.
- Extracted the ZIP under `.package-check/extracted`, served those exact extracted files over HTTP, and loaded/started the game in headless Chromium: title `DEEP END — AFTER HOURS`, gameplay mode active, one canvas, expected player and 52/16/7 collision groups, all four primary character/environment textures present, no failed local requests and no page errors. Screenshot: `docs/qa/packaged-gameplay.png`.

## Inherited work preserved

Phaser 3, JavaScript, Vite, localStorage settings/best-time flow, CrazyGames lifecycle/fallback, water zones, pump components and puzzles, creature, hiding and decoys, secrets, escape, Nightmare mode, keyboard/mobile controls, and existing art files remain in the codebase.

## Remaining milestones and limitations

- Environment art review/refinement; current assets include generated directional frames and painted/texture props that still require a coherence and quality pass.
- Replace inconsistent worker/creature animation frames with coherent directional authored art; improve lighting beyond the current translucent beam.
- Improve first-minute onboarding and contextual item/valve interaction highlights.
- Creature avoids walls and obstacles physically and plans between traversable rooms, but does not plan around obstacles within one room.
- No full human playthrough, CrazyGames portal review, upload, or approval is claimed. The external SDK can be blocked in this environment; the local fallback is in use.
