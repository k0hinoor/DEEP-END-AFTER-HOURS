# Release checklist

## Local package

- [x] Vite production output generated in `dist/`.
- [x] ZIP packaging script requires `dist/index.html` at archive root and checks archive integrity.
- [x] Browser paths remain relative; official CrazyGames SDK is an external optional portal script.
- [x] Game cover variants and metadata draft are included.
- [ ] Launch `crazygames-upload.zip` in a real browser and complete the manual checklist in `TESTING.md`.
- [ ] Profile performance on low-end mobile/Chromebook.

## CrazyGames submission

- [x] Official SDK v3 lifecycle/mute adapter is present; ads are not simulated or shown in Basic Launch.
- [ ] Verify SDK behavior and mute setting in CrazyGames developer portal.
- [ ] Submit metadata, covers, and the ZIP through the developer portal.
- [ ] Complete platform review and resolve reviewer feedback.
- [ ] Do not describe the title as approved or published until CrazyGames confirms it.

## GitHub

- [x] Push source and production package to the current Arena branch.
- [x] Verify the GitHub Actions CI build.
- [x] Create GitHub prerelease `v1.0.0-preview`; the tagged repository ZIP is linked in its notes.
- [ ] Attach `crazygames-upload.zip` as a binary GitHub Release asset. Upload attempts returned EOF from the sandbox's restricted `uploads.github.com` connection; retry from an environment with that host available.
