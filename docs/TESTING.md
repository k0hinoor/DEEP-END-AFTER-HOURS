# Testing report

Date: 20 December 2026.

## Executed

- `npm ci`: completed from the lockfile; npm reported zero vulnerabilities.
- `npm test`: Node's test runner covers pipe, pressure, wiring, deterministic item-shuffle logic, zone water/movement rules, and the SDK adapter using a mocked SDK object.
- `npm run build`: Vite production bundle completed successfully.
- `node scripts/make-covers.mjs`: emitted PNG covers at exactly 1920×1080, 800×1200, and 800×800; image dimensions were checked with `identify`.
- GitHub Actions run `50620734485`: passed `npm ci`, all eight tests, production package build, and artifact upload.
- GitHub prerelease `v1.0.0-preview` was created. `gh release upload` could not complete because the sandbox's network returned EOF for GitHub's release-upload host (`uploads.github.com`); the release notes link to the ZIP committed at the tag instead. No attached release asset is claimed.
- Vite dev server: started successfully on `0.0.0.0:5173`; host allowlisting was configured for the Arena preview proxy.

## Not completed / not claimed

- A real interactive browser session could not be completed: a temporary headless Chromium binary was available, but it exited before launch because this environment lacks the system library `libnspr4.so`. Therefore player movement, rendering, mobile touch, puzzle UX, creature AI, audio, and end-to-end progression have **not** been browser-verified.
- CrazyGames SDK behavior has not been tested in the actual CrazyGames portal; no ad or gameplay event is claimed as portal-verified.
- `npm run package`: completed; `unzip -tq crazygames-upload.zip` reported no errors. A separate archive check confirmed `index.html` at root and the built CSS/JS assets exist. The production preview returned HTTP 200 at `/` and the referenced bundle files passed local existence checks. Re-run `npm run package` after any source change.

## Manual QA still required

1. Launch the production ZIP and exercise each of: menu, movement/collision, pickup/interact, water valve cycling, all three repair puzzles, creature patrol/investigation/chase, hiding, decoys, death/retry, exit, all-log ending, local save, audio/settings, and refresh.
2. Test touch targets, aspect ratios, mute behavior, and pause/resume on a real mobile browser.
3. Test SDK v3 init, gameplay start/stop, mute setting propagation, and developer-portal preview in CrazyGames.
4. Profile ordinary Chromebook/mobile hardware for stable frame rate and memory use.

Passing unit tests and a production build do not substitute for this manual checklist.
