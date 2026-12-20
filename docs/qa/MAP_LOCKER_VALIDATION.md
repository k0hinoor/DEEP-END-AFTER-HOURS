# Critical map navigation and locker redesign — validation record

**Branch:** `arena/b4a0086d-deep-end-after-hours` (based on merge commit `b95c3043bf4838c893df0cd972f418badf466433`).

## Reference study and art

All three attached images were inspected before any locker asset changes. Their shared cues and the top-down adaptation are recorded in [`locker-reference-analysis.md`](locker-reference-analysis.md): modular individual doors, rolled top cap, dark recesses, hinges/metal pulls, desaturated painted steel, visible side return/top plane, plinth/contact shadow, and authored variation between bank lengths. The isometric/pixel references were not copied or used as a flat background.

Replaced the in-scene cutout and primitive cabinet rows with three original, layered assets: `public/assets/props/locker-carcass.svg`, `locker-door.svg`, `locker-interior.svg`, plus a separate `locker-shadow.svg`. Nine static locker modules form four physically colliding banks of lengths **3, 2, 2, 2**. Each leaf is its own sprite, fixed at a hinge and eased through CLOSED → OPENING → OPEN → CLOSING. Opening exposes the dark interior; doors use the existing metal-door sound. The selected module receives a subtle outline; one designated module reuses the existing hide mechanic. Leaving it restores the player body and closes the door. A nearby chasing creature causes low rattles. The old `locker-bank-cutout.png` and duplicate primitive cabinet rendering were removed.

The locker-room banks sit against the north, west and east walls. Their static footprints match the actual illustrated bank extents and leave a continuous center aisle plus an unobstructed southern connector. Player/carcass depth is sorted by Y so the worker renders behind/forward of cabinets depending on foot position.

## Geometry and doorway results

Walkable floors are now `ROOMS`/`CONNECTORS` in `src/systems/worldLayout.js`; physical room partitions are generated separately in `buildRoomWallSegments()` in `src/systems/collisionMap.js`. Connector openings are cut from both adjoining room outlines; only the connector side walls remain along each passage. The dynamic door slab is the sole cross-passage blocker; when open, it is disabled and there is no room-wall, side-wall, environmental-obstacle, or locker collision in the verified path core. World bounds remain enabled. F3 toggles Arcade debug and the navigation overlay: green walkable floors, red solid walls, blue passages, and orange obstacles.

Player Arcade body is `30.16×23.20` world units. Minimum clear width below subtracts the two 11-unit side-wall insets and the cross-axis player body; every connector exceeds the requested 64 units.

| Connection | Passage width | Remaining clear width | E2E open | E2E closed |
|---|---:|---:|---|---|
| Reception ↔ Wave pool | 120 | 74.80 | Both directions pass | Both directions blocked |
| Reception ↔ Locker room | 125 | 72.84 | Both directions pass | Both directions blocked |
| Wave pool ↔ Slide corridor | 130 | 84.80 | Both directions pass | Both directions blocked |
| Locker room ↔ Maintenance tunnels | 205 | 152.84 | Both directions pass | Both directions blocked |
| Wave pool ↔ Maintenance tunnels | 120 | 67.84 | Both directions pass | Both directions blocked |
| Slide corridor ↔ Pump room | 130 | 77.84 | Both directions pass | Both directions blocked |
| Maintenance tunnels ↔ Pump room | 120 | 74.80 | Both directions pass | Both directions blocked |

Map adjustments widen the locker-room width to align with its 205-unit southern passage, extend the maintenance-tunnel entrance to that passage, and widen the Flume walk to 130. The pipe-link obstacle was moved out of the doorway core. Collision geometry checks verify no world wall, obstacle, or locker bank intrudes into any connector core.

## Browser test evidence

Run with a real browser executable, e.g. `CHROMIUM_PATH=/path/to/chromium npm run test:browser`.

The real Phaser/Arcade Chromium suite passed:

- **14/14** complete room-to-room open traversals (seven links, both directions), using velocity-driven movement and `World.update()`.
- **14/14** closed-door traversals blocked.
- **14/14** near/far-side doorway lanes pass, demonstrating clearance at both jamb sides.
- Full locker route from Reception through the locker-room aisle and Lower Passage to Maintenance Tunnels passes.
- Wall-corner approach, movement along the west/east wall sides, diagonal movement, sprint, the original wall/obstacle sweeps, an actual E toggle on a room door, and initial scene page errors are checked.
- Locker browser checks cover closed, opening, fully open, hide, leave/closing, exposed interior, body remains solid during animation, player-body restoration after hiding, Y-depth ordering, and the nine independent leaves/four bank footprints.
- F3 debug is toggled and captured.

## Screenshots

- Normal locker-room camera: `docs/qa/locker-room-gameplay.png`
- Closed highlighted locker: `docs/qa/locker-closed.png`
- Door opening: `docs/qa/locker-opening.png`
- Fully open/interior visible: `docs/qa/locker-open.png`
- Player hidden in locker: `docs/qa/locker-hiding.png`
- Closing animation after exit: `docs/qa/locker-closing.png`
- F3 navigation/collision overlay: `docs/qa/locker-debug.png`

These are Chromium captures of the live game; they are not hand-painted mockups. The final production ZIP is separately extracted, served, and smoke-tested after `npm run package`.

## Remaining caveats

The automated route harness advances the actual Phaser Arcade world with the player’s velocity movement method; it is deterministic and repeatable, but does not replace a full human playthrough across every room. The extracted package started into gameplay with one canvas, player physics, all four locker texture keys, no page errors, and no failed local requests. The harness deliberately aborted the external CrazyGames SDK request because the SDK host is outside this workspace’s network allowlist; the existing SDK fallback is the intended behavior in that case. No CrazyGames portal review/approval is claimed.
