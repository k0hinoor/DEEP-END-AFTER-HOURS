# Assets and licensing

- The map geometry, collision shapes, pickups, UI, and several props are authored in code/SVG in this repository. Additional character, creature, texture, and prop illustrations were generated specifically for this game and processed locally; they are not licensed stock/downloaded assets.
- `art-source/characters/worker-{down,left,right,up}.png` are generated source figures. `worker-sheet.png` is a 4-row directional sheet with walk/run phase variants synthesized by a local Sharp script. The four source poses have differing viewpoints and the phases are small image translations, not hand-drawn cel animation; this is a known quality limitation.
- `art-source/creatures/undertow.png` is the generated source illustration; `undertow-sheet.png` contains four rotated directions and small tail-shift phases. Rotation is a runtime presentation aid, not a four-view custom creature drawing.
- `art-source/environments/*-tile.png` are generated texture sources. Their processed 256×256 WebP versions are used in the scene. `art-source/props/*.png` are generated source illustrations; `public/assets/props/*-cutout.png` are locally matted runtime versions. The illustrated bench, reception desk, valve wheel, wall strip, shutter, and slide opening are authored SVGs.
- Run `node scripts/process-game-assets.mjs` to regenerate sprite sheets, cutouts, WebP textures, and wall-strip SVG. It requires the installed Sharp dev dependency.

- The three marketing covers are original SVG compositions authored in `scripts/make-covers.mjs` and rendered locally to PNG. Editable SVG and PNG versions are retained in `docs/marketing-covers/`.
- Sound effects and ambient tones are synthesized at runtime with the browser Web Audio API; no music or sound-effect recordings are bundled.
- Runtime fonts use system fallbacks. No external font file or font-hosting service is required.
- The Phaser 3 engine and Vite build tooling are third-party open-source dependencies. Their licenses are provided by npm and should be retained in any redistributed source bundle.
- The CrazyGames SDK is loaded from its official host and is not copied into this repository or ZIP.
- The title, setting, map, story, and creature concept are original to this project. No CrazyGames logo or third-party trademark artwork appears in the covers.
