# Rebuild changelog

Branch: `arena/9a564022-deep-end-after-hours` (prior merged physics checkpoint)
Original base: `bcdfa7c0e23e3599fe052aed7b7b330cf93fe8f4`

## Previous checkpoint — 20 December 2026

### Physics, doors, and creature navigation

- Changed the worker Arcade footprint from a small `36×22` source-pixel box to `52×40`, offset `(22,104)`. At sprite scale `0.58`, the browser reports `30.16×23.20` world units; the lower edge coincides with the feet. Collision remains independent of the sprite artwork.
- Replaced the creature's static room-zone graph with a breadth-first room-link search that considers the actual connector region, open/closed door state, and `canCreatureEnter` water-state rules. The creature continues to collide with physical wall, obstacle, and door groups. Full in-room obstacle pathfinding is not implemented.
- Added `tests/browser-physics.test.js` and `npm run test:browser`, validating live Phaser Arcade bodies rather than a mock-only geometry model.
- Earlier package/build/smoke verification is recorded here for history; the current ZIP is rebuilt and re-tested at the map/locker checkpoint below.

## Latest checkpoint — 20 December 2026 — navigation and locker redesign

- Separated drawn walkable floor rectangles (`ROOMS`, `CONNECTORS`, `FLOOR_RECTS`) from collision architecture and defined all seven room links in `src/systems/worldLayout.js`.
- Generated room-perimeter collision segments with explicit connector mouth cuts plus physical side walls along each corridor. Open doors disable only their full-span dynamic slab; there are no hidden boundary bodies or obstacles underneath the tested opening core. The existing world bounds remain active.
- Widened the Locker Passage to 125, Flume Walk to 130, and aligned the full-width 205 Lower Passage with both adjoining rooms. The Maintenance Tunnels entrance now meets the Lower Passage for its full width. Moved the pipe-link obstacle outside the connector core.
- Added runtime checks for all connection widths: effective free widths after subtracting player footprint and wall insets are 67.84–152.84 world units, above the 64-unit goal.
- Replaced `locker-bank-cutout.png` and duplicate primitive cabinet art with four modular banks (lengths 3, 2, 2, 2), nine independently layered locker units, separate door and interior assets, and separate contact shadows. Asset study is in `docs/qa/locker-reference-analysis.md`; the old cutout is removed.
- Added independent CLOSED/OPENING/OPEN/CLOSING leaf animation, fixed-hinge easing, interior reveal, subtle selection highlight, metal creak via the existing soundscape, hide/leave integration with the existing hide state, auto-close on leaving, low rattle near a chasing creature, physical bank footprints, and Y-based character depth sorting. F3 now shows Arcade bodies and the color-coded navigation overlay.
- Added doorway/world-layout unit tests and live browser tests for all seven full room traversals in both directions open and closed, 14 near/far jamb-side paths, corner/wall movement, diagonal/sprint, the locker-room aisle, cabinet collision, E interaction, open/close/hide, animation/collision separation, body restoration, and Y-depth ordering.
- Browser evidence: 14/14 open traversals, 14/14 closed blocks, 14/14 near/far jamb paths, and Reception → Locker Room → Maintenance Tunnels passed in real headless Chromium. Nine locker units/four physical bank bodies passed the scenario checks. Screenshots: `docs/qa/locker-room-gameplay.png`, `locker-closed.png`, `locker-opening.png`, `locker-open.png`, `locker-hiding.png`, `locker-closing.png`, and `locker-debug.png`.
- Full geometry report: `docs/qa/MAP_LOCKER_VALIDATION.md`.

### Verification results for this checkpoint

- `npm test` — passed: 13 passed, 0 failed; the browser test is skipped by default unless Chromium is configured.
- `CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib npm run test:browser` — passed in real headless Chromium after latest player hide/restore edits and wall/corner/jamb coverage: 1 passed, 0 failed; all 14 open routes, 14 closed blocks, and 14 near/far jamb paths passed. The locker route and nine-door scenario passed.
- `npm run build` — passed as part of `npm run package` (Vite 6.4.6, production output).
- `npm run package` — passed; generated `crazygames-upload.zip`, 24 files, 0.62 MB; ZIP integrity check passed.
- Exact archive extracted to `.package-check/extracted`, served at port 4173, and loaded/started in Chromium. Production title, one canvas, player Arcade body, all four locker SVG texture keys, and gameplay mode were verified; no page errors or failed local requests. The explicitly aborted CrazyGames SDK request is external and the existing fallback is expected. Production screenshot: `docs/qa/packaged-gameplay.png`.

### Preserved scope and caveats

Phaser 3/JavaScript/Vite, localStorage, CrazyGames adapter/fallback, three pumps and components, water management, creature states, decoys, existing puzzles, secrets, escape/Nightmare progression, and desktop/mobile controls remain. This report distinguishes automated browser QA from a complete human playthrough; no CrazyGames portal review or approval is claimed. In-room creature pathfinding around obstacles remains a limitation.
