# Rebuild audit and milestone plan

Audit date: 20 December 2026. Starting point: `bcdfa7c` (merged physics/art pass).

## Architecture audit

- `src/scenes/GameScene.js` owns the facility map, water zones, interaction dispatch, puzzle lifecycle, player and creature update loops, and rendered effects. This is the main integration seam; replacing the scene wholesale would put the save/settings/platform flow at risk.
- `src/main.js` builds the Phaser 3/Vite game, keeps local settings, and initializes the guarded CrazyGames adapter. Keep this bootstrap and SDK lifecycle intact.
- `src/style.css` owns the 16:9 game shell, HTML overlays/HUD, and coarse-pointer mobile controls. It is independent of in-world physics.
- `src/ui/interface.js` owns title/notes/settings/pause/puzzle/result overlays, `localStorage` best time, and visual HUD. Existing prompts/puzzles should remain while onboarding is improved later.
- `src/systems/water.js` contains compact, deterministic player/creature water speed and traversability rules.
- `src/puzzles/logic.js` contains deterministic puzzle validation and run-placement helpers; do not duplicate it in the scene.
- `src/platform/crazygames.js` guards initialization, mute propagation, and gameplay lifecycle; no change is needed for collision work.

## Existing implementation findings and current status

The inherited pass removed direct player x/y stepping and added Arcade actors, static room/obstacle/door bodies, and F3. This turn retuned and verified the player footprint against the actual Phaser Arcade world; detailed repeatable coverage is in `tests/browser-physics.test.js` and collision findings are recorded below.

1. **Resolved:** the older tests only covered a toy room union and mocked door flag. The latest browser suite launches Phaser in headless Chromium, sweeps 50 explicit room/connector wall bodies and 18 obstacles (including four locker-bank footprints), checks the player body and movement, tests all seven full room traversals in both directions open and closed, plus both near/far jamb lanes, route clearance, and real E interactions.
2. **Resolved:** the player body is now `52×40` source pixels, with offset `(22,104)` at scale `0.58`; this yields a measured `30.16×23.20` world-unit footprint with its lower edge aligned to the worker's feet. Automated sweeps stop at the reception obstacle (`top=158`), west wall (`left=46`), and north wall (`top=56`).
3. **Improved, with a remaining limitation:** creature route planning now resolves connector zones to their adjacent rooms and searches only links whose door is open and whose water state is traversable. Browser coverage verifies an open west connector gives a doorway waypoint and a closed one does not. The creature has Arcade colliders against every wall, obstacle, and door, but it does not yet compute intra-room paths around obstacles; an unreachable target can still cause it to press into an obstacle until its target changes.
4. **Resolved for the actual map:** all seven door slabs span their connector aperture (WEST 18×120, LOCKER 125×18, FLUME 18×130, LOWER 205×18, DRAIN 120×18, SERVICE 130×18, PIPE 18×120). Real Arcade tests prove each blocks closed and the full route is passable open; actual E interaction toggles the live WEST CONCOURSE collider.
5. **Resolved for the actual map:** room walls are generated from explicit room geometry with connector openings; passage side walls constrain detours around closed doors. Doorway widths, wall/obstacle intrusion and no-wall cores have map-data tests. This is browser automation, not a full human playthrough.
6. **Still outstanding:** generated directional poses are inconsistent and existing sprite-sheet motion phases are positional shifts rather than coherent hand-drawn animation. Do not present them as satisfying the requested final art standard.
7. **Still outstanding:** randomized components are not pinned to a first-minute tutorial, and pickups/valves do not yet have a sufficiently strong contextual highlight. Proceed with onboarding work after the environment/art review, while preserving current interactions.
8. **Still outstanding:** flashlight remains a translucent triangle rather than an occluding/directional light system.

### Milestone 2 collision report (20 December 2026)

- `npm run test:browser` with headless Chromium: **pass**; 52/52 wall bodies and 16/16 obstacles blocked the tested Arcade sweeps; 7/7 door bodies blocked closed and allowed passage open; real E interaction toggled a door; no JavaScript page errors.
- Player body measured `30.16×23.20` world units (source `52×40`, scale `0.58`), bottom edge aligned with the sprite's feet.
- West/north world-map boundaries and reception obstacle stopped the player at their collision faces. Diagonal speed normalized to about `130.6`, matching walking `131.1`; sprint reached `194.1`.
- Creature route checks distinguished open vs closed west connector. Actual bodies collide with walls and obstacles; room-to-room path selection honors open doors and traversable water zones. Intra-room obstacle avoidance remains future work.
- Screenshots: `docs/qa/arcade-physics-browser.png` (after collision test) and `docs/qa/packaged-gameplay.png` (extracted final ZIP running in headless Chromium).

### Latest map-and-locker QA checkpoint (20 December 2026)

`src/systems/worldLayout.js` now separates six room floors and seven explicit connector rectangles; `src/systems/collisionMap.js` emits physical room walls with cut connector mouths and matching connector-side walls. The locker-room and maintenance-tunnel extents were widened/aligned with their passage openings, the Flume connector widened, and the pipe-link obstacle moved out of the traversable core. The exact passage clearances and acceptance table are documented in `docs/qa/MAP_LOCKER_VALIDATION.md`.

Real Chromium results: **14/14 open directions reached the destination; 14/14 closed directions stayed in the source room; 14/14 near/far jamb paths passed.** The full Reception → Locker Room → Maintenance Tunnels aisle route passed. The locker redesign uses nine per-door sprites in four separate static bank footprints, custom layered SVGs, Y-depth sorting, hinge animation, interior reveal, highlighting, creak/rattle effects, and existing hide/leave flow. Closed/open/opening/hiding/closing/gameplay/F3 captures are in `docs/qa/locker-*.png`.

### Milestones / stop gates

### 1. Audit and plan — complete
This document records architecture, inherited defects, preservation constraints, and gates.

### 2. Physics and collision — verified; milestone gate passed
- Retained velocity-only movement; retuned the scaled foot body and widened/lengthened door slabs to span the connected passages.
- Added actual headless Phaser/Arcade browser regression coverage for all live wall and obstacle bodies, player movement/sprint, all door states, interaction-driven toggling, and creature room-route changes.
- Creature path selection respects room connectivity, open doors, and traversable water; its Arcade body is physically blocked by walls/obstacles. In-room obstacle pathfinding remains a known limitation, not a collision-through defect.
- Gameplay and collision scenes were inspected from Chromium screenshots; this is automated visual inspection, not portal or complete manual-gameplay QA.

### 3. Environment art — next milestone
Review the existing illustrated textures and props for visual coherence, legibility, and repeated/geometric placeholder feel. Preserve already-integrated coherent assets and existing gameplay/data; don't create more gameplay systems during the art pass.

### 4. Directional character/creature art and light — blocked pending 2–3
Replace the inconsistent procedural-phase sprite sheets with consistent authored frame sets before claiming directional animation. Keep light effects performant and readable.

### 5. Onboarding and interactions — blocked pending physics and art
Add reliable first-minute guidance, objective-specific item highlighting, contextual prompts, and legible progress.

### 6. Final verification — blocked pending prior gates
Run install/tests/build/package; extract and serve the final ZIP; use browser automation/screenshots if the environment supports it. Clearly distinguish automated unit tests, static HTTP smoke checks, and actual playtesting.

## Preservation checklist

Keep all three pump/component objectives; water zones and states; creature patrol/investigation/chase; hiding and decoys; three distinct puzzles; secrets; emergency escape; nightmare unlock; local best-time/settings; Phaser/Vite; keyboard and mobile controls; and guarded CrazyGames SDK adapter. Maintain save compatibility and avoid adding a backend or paid service.
