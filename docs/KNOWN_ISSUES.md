# Known issues and limitations

1. **Browser QA remains open.** The current sandbox has no Chromium executable, so the game could not be played end-to-end here. See `TESTING.md`; do not treat a successful bundle as browser QA.
2. **SDK portal validation remains open.** SDK v3 is integrated defensively, but Full Launch events, mute behavior, and platform lifecycle must be verified on CrazyGames.
3. **Generated character art is not production-quality animation.** The worker direction source figures vary in viewpoint; the gait sheet uses small positional shifts rather than hand-drawn motion, and the creature directions are rotations of one generated view. Background removal is automated and may leave tiny colored edge specks. Playable sprites and selected illustrated props are integrated, but this does not satisfy a fully coherent, hand-drawn directional animation set yet.
4. **Physics integration needs live playtesting.** Unit tests validate room-boundary geometry helpers and door state, not Arcade's real contact resolution. F3 is available to inspect body alignment; test doorway clearance, obstacle corners, wall sliding, and creature detours in-browser before treating the navigation as release-verified.
5. **Performance target is unprofiled.** The production bundle is small compared with portal limits, but 60 FPS on low-end Chromebook/mobile needs real-device profiling.
6. **Settings toggles for reduced shake/flashing are stored; the present game uses minimal shake and no intense flashes.** A later visual pass can connect those options to additional effects if introduced.
7. **Release asset upload is incomplete.** The GitHub prerelease exists and its notes link to the ZIP at the tag, but the API's separate `uploads.github.com` host was unreachable from this environment. The ZIP is in the repository and CI artifact; a true attached release asset still needs upload from a network that can reach that host.

These are transparent validation/polish limitations, not claims of CrazyGames approval or publication.
