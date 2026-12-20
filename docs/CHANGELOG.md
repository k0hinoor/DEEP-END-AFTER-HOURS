# Changelog

## Active rebuild — 20 December 2026

### Runtime and collision pass
- Replaced the player's hand-stepped x/y translation and point-radius checks with an Arcade Physics `Player` sprite, a compact foot-level body, normalized diagonal input, velocity-based acceleration, water/sprint speed scaling, and world-bound collision.
- Generated a merged perimeter from the union of room and connector rectangles; created static Arcade bodies for exposed walls and authored obstacle rectangles.
- Added seven interactable doors at the narrow room connectors. They start open so every route is available; E toggles their static collision body and the door drawing.
- Added static-body colliders for both player and creature against room boundaries, obstacles, and doors. The creature now has an Arcade body and velocity movement rather than manual coordinate stepping; its existing water-state and zone-graph routing remain in place.
- Added F3 Arcade collision-body debug display.
- Added unit tests for room-union edge generation, wall body geometry, rectangle checks, and open/closed door-body state.

### Art and atmosphere
- Added original generated worker and undertow illustrations; prepared compact 4-direction worker and 4-direction creature sheets, plus simple synthesized gait/tail phase variants. The source figures are not a professionally hand-drawn, frame-by-frame animation set; limitations are recorded in `KNOWN_ISSUES.md`.
- Added procedurally authored SVG bench, reception desk, valve wheel, shutter, slide opening, and wall-strip illustration assets.
- Added concrete and pool-water textures and alpha-cutout locker, pump, and security-door source illustrations. Integrated the floor/water texture layers, desk, lockers, pump stations, valves, slide-mouth, bench, and worker/creature sheets into the scene.
- The asset processing is reproducible with `node scripts/process-game-assets.mjs` (Sharp is a project dependency).

### Compatibility retained
- Preserved existing puzzle logic, three pump objectives, water states, creature states and route graph, hiding, decoys, logs/secrets, escape, nightmare mode, UI, touch controls, local persistence, settings, and guarded CrazyGames adapter without changing their gameplay rules.

### Verification for this rebuild branch
- `npm install`: completed.
- `node scripts/process-game-assets.mjs`: completed; generated worker 576×576 and undertow 384×320 sheets, three cutout props, and optimized 256×256 WebP textures.
- `npm test`: 11/11 Node tests passed.
- `npm run build` and `npm run package`: passed. The production ZIP was archive-tested, extracted, and served for static HTTP smoke checks; see `TESTING.md`.
- Interactive browser play, mobile QA, CrazyGames portal validation, and release approval remain unverified; see `TESTING.md`.
