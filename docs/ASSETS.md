# Assets and licensing

- The map, environmental props, player, creature, pickups, water effects, and UI are hand-authored drawing code in this repository. No downloaded or third-party game art is used.
- The three marketing covers are original SVG compositions authored in `scripts/make-covers.mjs` and rendered locally to PNG. Editable SVG and PNG versions are retained in `docs/marketing-covers/`.
- Sound effects and ambient tones are synthesized at runtime with the browser Web Audio API; no music or sound-effect recordings are bundled.
- Runtime fonts use system fallbacks. No external font file or font-hosting service is required.
- The Phaser 3 engine and Vite build tooling are third-party open-source dependencies. Their licenses are provided by npm and should be retained in any redistributed source bundle.
- The CrazyGames SDK is loaded from its official host and is not copied into this repository or ZIP.
- The title, setting, map, story, and creature concept are original to this project. No CrazyGames logo or third-party trademark artwork appears in the covers.
