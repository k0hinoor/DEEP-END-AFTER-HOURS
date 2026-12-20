# Supplied locker references — visual study

Inspected all three user-supplied images before creating or changing locker artwork.

## Shared visual cues to adapt

- **Perspective:** references 1 and 3 use an elevated three-quarter/isometric view with substantial top planes; reference 2 is a compact overhead pixel-art treatment with front faces still legible. The game is a largely orthographic top-down view, so the new assets use a shallow visible cap plus a deep front plane, rather than importing the isometric room pixels or copying a photographed cabinet.
- **Cabinet mass and modularity:** long banks are assembled from repeated, narrow individual units with shared side framing, not one uninterrupted printed image. The repeated upright divisions, individually bounded doors, top cap, bottom plinth, and end panels define the bank silhouette.
- **Door language:** every door is a separate slab, inset into a dark frame. Each has a readable vent group, a small metal pull/lock, and visible hinge hardware. Open leaves must reveal a near-black interior rather than simply changing the bank image.
- **Material:** subdued blue-green/gray painted steel, dark recessed seams, worn rubbed edges, low-contrast water marks and small warm-metal hardware. Avoid the bright blue/olive asset colors from the references; tint these toward the existing game's cold, desaturated pool palette.
- **Depth and grounding:** top cap, visible side return, plinth and soft offset contact shadow establish volume. A narrow top plane catches a cool highlight; the side return is darker. The ground shadow stays separate from the cabinet face.
- **Integration:** place banks against locker-room walls, with the door faces looking inward and an unobstructed central route. Use separate short/long banks so the layout feels built into the room instead of pasted across its floor.

## Original implementation

`public/assets/props/locker-carcass.svg`, `locker-door.svg`, and `locker-interior.svg` are authored specifically for this game using those cues: one carcass and dark compartment per module, one independently animated door leaf per module, and a separate interior. The supplied reference files remain only in the temporary ignored `.package-check/references/` directory and are not shipped or embedded.
