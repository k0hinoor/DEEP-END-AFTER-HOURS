# DEEP END — AFTER HOURS

A self-contained, top-down survival-horror game for desktop and mobile browsers. You are the overnight maintenance worker in a shuttered indoor waterpark. Restore three pump stations, manage the flooded routes, and reach the emergency exit before the thing beneath the water finds you.

## Play locally

Requirements: Node.js 20+ and npm.

```bash
npm ci
npm run dev
```

Open the Vite URL printed in the terminal. No account, backend, runtime API, or third-party game assets are required. The CrazyGames SDK is loaded from its official host when available; outside CrazyGames the game remains playable with the local fallback.

## Build and package

```bash
npm test
npm run build
npm run package
```

`npm run package` creates `crazygames-upload.zip` from `dist/`. The ZIP has `index.html` at its root and runs as a static HTML5 bundle. `dist/` and the ZIP are included in this repository as requested; `node_modules/` is not.

The three original cover images and their editable SVG sources are in `docs/marketing-covers/`. Rebuild them with `npm run covers`.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD / arrow keys | On-screen joystick |
| Sprint | Hold Shift | RUN |
| Interact / hide | E | USE |
| Flashlight | F | LIGHT |
| Throw a floating distraction | Q | DISTRACT |
| Pause | Esc or HUD pause icon | HUD pause icon |

A short field-notes screen is available from the title menu. The first run also shows contextual interaction prompts.

## How a shift works

- Recover the ceramic seal, impeller key, and copper coil; their locations are shuffled at the beginning of every run.
- Reach each marked station and solve its distinct pipe-routing, pressure-order, or circuit-matching repair.
- Turn marked valves to cycle a zone through **DEEP → SHALLOW → DRY**. Depth alters movement, sound, and which routes the creature can use. Dry ground is impassable to it.
- Use the two floating decoys to redirect attention. Hide in marked alcoves. There are three optional night logs and a hidden ending.
- Restore all pumps, then interact with the emergency exit. Completing a shift unlocks Nightmare mode. Best time and unlock state are stored locally.

## Development notes

- Phaser 3 + JavaScript + Vite; all game visuals are custom-drawn locally with Phaser Graphics and original SVG/Canvas-style artwork; ambience and effects are generated with Web Audio.
- The hand-laid map, room layouts, connections, and object collisions are authored in `src/scenes/GameScene.js`; there is no random maze generation.
- Game rules and puzzle logic: `src/puzzles/logic.js`; CrazyGames integration: `src/platform/crazygames.js`; DOM UI: `src/ui/interface.js`.
- Save data: `localStorage` keys `deep-end-save` and `deep-end-settings`.
- CrazyGames SDK v3 is intentionally isolated in `src/platform/crazygames.js`. No advertisement is shown in the Basic Launch build.

## Tests and limits

Run `npm test` for the automated water-system, puzzle-logic, and mocked SDK-adapter suites. See [the testing report](docs/TESTING.md) for the checks performed in this environment and checks still requiring a real browser / CrazyGames portal. The SDK's actual CrazyGames environment has not been available in this workspace, so this project does not claim portal QA or approval.

## Project documents

- [Game design](docs/GAME_DESIGN.md)
- [CrazyGames SDK integration](docs/CRAZYGAMES.md)
- [Testing report](docs/TESTING.md)
- [Marketing metadata](docs/METADATA.md)
- [Asset and licensing notes](docs/ASSETS.md)
- [Release checklist](docs/RELEASE_CHECKLIST.md)
- [Known issues](docs/KNOWN_ISSUES.md)

## License

Source and original assets are provided for review/submission by the repository owner. No third-party game art, music, logos, or map assets are bundled. See `docs/ASSETS.md` before redistributing.
