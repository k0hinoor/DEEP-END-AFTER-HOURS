# Testing report — active rebuild branch

Date: 20 December 2026. Branch: `arena/84b84d43-deep-end-after-hours`.

## Executed on this branch

- `npm install`: completed; 27 packages added, zero reported vulnerabilities.
- `node scripts/process-game-assets.mjs`: completed. Generated 576×576 worker and 384×320 creature sheets, three alpha-cutout props, two 256×256 WebP textures, and an authored wall-strip SVG.
- `node --check` for the modified scene, player entity, and collision helper: passed at the time of initial integration; scene syntax was checked again in the latest batch.
- `npm test`: 11/11 Node tests passed, including new collision geometry and dynamic door-state tests.
- `npm run build`: passed; Vite built the production app. Latest bundle: 1.53 MB uncompressed JS (about 358 KB gzip).

## Package and extracted launch

- `npm run package`: passed; produced a 21-file `crazygames-upload.zip` (759,772 bytes, approximately 0.72 MiB compressed).
- `unzip -tq crazygames-upload.zip`: passed. Extracted to `.package-check/`; verified root `index.html`, both HTML-referenced bundles, and all 13 packaged art files.
- Launched the extracted ZIP contents using a static HTTP server on port 4178. HTTP smoke requests for `/`, the JS bundle, and both character sheets returned successfully. This is a static launch/smoke check, not an interactive gameplay session.

## Not yet completed for this branch

- No interactive browser or mobile-device playtest was run. Rendering, Arcade contact resolution, body alignment, input feel, all progression paths, audio, save persistence, and touchscreen behavior remain unverified.
- CrazyGames portal SDK, lifecycle, mute, and approval checks have not been performed. A prior branch's CI result does not verify this rebuild.

## Required manual QA

1. Launch the production archive and verify WASD/arrows and virtual stick, normalized diagonal movement, wall/obstacle contact, boundaries, and each E-toggle door. Use F3 to inspect collision bodies.
2. Confirm creature wall/door blocking and route progress across each randomized water profile; inspect body/texture frame alignment.
3. Test all three parts and pump puzzles, water valves and shifts, logs, hiding, decoys, chase/death/retry, escape/nightmare, local best-time persistence, settings, audio, pause/resume, and mobile layouts.
4. Validate SDK v3 behavior in a CrazyGames developer preview; do not infer approval from local packaging.

Passing unit tests and a build do not substitute for live-game QA.
