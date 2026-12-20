# Game design and systems

## Design pillars

1. **Read the water.** Depth is a readable, room-based simulation, not a fluid solver. Deep zones are fast creature corridors and slow player terrain; shallow zones moderate both; dry ground blocks the creature. Valve and repair feedback immediately redraws the zone.
2. **Sound is a choice.** Running, splashing, repairs, and thrown decoys create investigation cues. A visual threat status and ripple rings provide a headphone-free equivalent.
3. **No combat.** The player survives with routes, hiding, and two floating distractions.

## Map

The authored facility links reception, locker room, wave pool, slide corridor, maintenance tunnels, central pump room, service passages, and exit. The rectangles in `GameScene.js` specify walkable floors; separate wall/obstacle details make recognizable rooms. A fixed connection graph constrains the creature to traversable water connections. The player can cross flooded floor, but the creature only advances through zones whose state is not DRY.

## Run flow

- **Discovery:** start in reception; learn movement, water status, and interaction prompts while gathering randomized parts.
- **Survival:** each of three stations has a different repair interaction, the creature investigates sound and pursues a visible player in connected flooded zones, and valves alter safe routes.
- **Escape:** restore all pumps, discover optional night logs if desired, and interact with the marked exit. Three logs reveal a separate ending. A result screen reports time, grade, repairs, collectibles, and decoys. Winning unlocks a more active Nightmare shift.

The world stays deterministic in layout and topology. Component and log placements, initial water profiles, and patrol destinations are randomized from a curated set so objectives remain reachable.

## Puzzle rules

- **Station 1 — pipe route:** rotate three pipe segments; the open channel must face left/right through the whole route.
- **Station 2 — pressure balance:** reproduce the visible maintenance-stencil order of three labeled valves.
- **Station 3 — electrical restoration:** pair each numbered source with its matching numbered socket.

Each puzzle is closable without losing the run. Incorrect attempts show a corrective hint; success restores its station. Logic checks are kept in `src/puzzles/logic.js` and covered by unit tests; water-state and movement rules are in `src/systems/water.js`.

## UI and accessibility

The HUD keeps the current objective, pump markers, water state, flashlight charge, decoys, and threat cue visible. Context prompts describe nearby actions. Settings persist per device and provide separate master, ambience, and effects levels plus reduced shake/flashing preferences. All essentials have a visual cue. Touch players get a joystick, sprint, use, light, and decoy buttons; pause is available from the HUD.
