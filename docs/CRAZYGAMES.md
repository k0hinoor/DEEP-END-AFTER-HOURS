# CrazyGames HTML5 SDK integration

## Current implementation

The browser bundle includes the official SDK v3 bootstrap from `https://sdk.crazygames.com/crazygames-sdk-v3.js` in `index.html`. The platform-specific code is isolated in `src/platform/crazygames.js`.

The adapter:

- Awaits `window.CrazyGames.SDK.init()` before using any SDK module.
- Uses `SDK.game.gameplayStart()` when a run begins/resumes and `gameplayStop()` at menus, pause, puzzle/result breaks.
- Applies `SDK.game.settings.muteAudio` and listens with `addSettingsChangeListener`; platform mute takes priority over local volume controls.
- Guards every SDK lifecycle call and falls back to local browser play when the SDK is absent, disabled, or initialization fails.
- Defines an official SDK midgame-ad entry point for future portal-reviewed natural breaks, but **does not invoke ads in this build**. CrazyGames Basic Launch disables ads; there are no third-party ads or simulated ad behavior.

The game remains usable when the SDK host is unreachable. Platform Full Launch readiness is not asserted: no CrazyGames developer-portal session was available to test lifecycle events, mute settings, or actual portal behavior.

## Official references consulted

- [HTML5 SDK introduction / v3 initialization](https://docs.crazygames.com/sdk/intro/)
- [Game module: lifecycle and settings](https://docs.crazygames.com/sdk/game/)
- [Technical requirements](https://docs.crazygames.com/requirements/technical/)
- [Gameplay requirements](https://docs.crazygames.com/requirements/gameplay/)
- [Game covers requirements](https://docs.crazygames.com/requirements/game-covers/)

Documentation was checked during implementation on 20 December 2026. CrazyGames can change its requirements; re-check the links in the developer portal immediately before submission. Current technical guidance surfaced by the official docs: relative bundle paths, a 50 MB initial-download ceiling (20 MB for mobile-homepage eligibility), 250 MB total bundle ceiling, and no more than 1,500 files. This project is far below those limits.

## Local validation

The official SDK is not bundled. In a browser outside the CrazyGames portal, its environment may resolve as disabled; the adapter deliberately avoids SDK calls in that case. A local `SDK`/portal simulation is not included. Actual Full Launch validation must be done in CrazyGames' developer portal.
