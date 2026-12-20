# Known issues and limitations

1. **Browser QA remains open.** The current sandbox has no Chromium executable, so the game could not be played end-to-end here. See `TESTING.md`; do not treat a successful bundle as browser QA.
2. **SDK portal validation remains open.** SDK v3 is integrated defensively, but Full Launch events, mute behavior, and platform lifecycle must be verified on CrazyGames.
3. **Art/audio are procedural.** The custom Phaser Graphics illustration and Web Audio soundscape are light and self-contained, but they are intentionally stylized rather than hand-painted sprites or recorded Foley/music.
4. **Performance target is unprofiled.** The production bundle is small compared with portal limits, but 60 FPS on low-end Chromebook/mobile needs real-device profiling.
5. **Settings toggles for reduced shake/flashing are stored; the present game uses minimal shake and no intense flashes.** A later visual pass can connect those options to additional effects if introduced.
6. **Release asset upload is incomplete.** The GitHub prerelease exists and its notes link to the ZIP at the tag, but the API's separate `uploads.github.com` host was unreachable from this environment. The ZIP is in the repository and CI artifact; a true attached release asset still needs upload from a network that can reach that host.

These are transparent validation/polish limitations, not claims of CrazyGames approval or publication.
