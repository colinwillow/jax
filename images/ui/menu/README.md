# Ring menu plates

Each title ring-menu block shows a BUTTON PLATE as its face: `images/ui/menu/plates/<id>.webp`.

## Making a plate

- **Contents:** a complete button with its frame, icon and word, on a transparent background.
- **Aspect:** about 2.4:1. The face takes the image's own aspect, so it is never stretched.
- **Size:** about 580x240 px is full size; up to 650x260 works.
- **Smaller on purpose:** a plate made narrower shows smaller on its block. Width scales from 580 px, between 0.55x and 1.12x, e.g. the dev / sandbox plates at ~370x180.
- **Colour:** the block's edge strips take the plate's main neon colour, read from the image.
- Perf LOOK `PLATE COLOUR: BRAND` previews every plate shifted to the cyan / magenta brand palette.

## Ids

The id is the item's label in lower case, with every run of other characters replaced by `_`.

- Main ring: `play_story`, `online`, `robugs` (not made yet: the block shows text), `character`, `locker`, `options`, `dev`.
- DEV ring: `sandbox`, `extras`. CUBE ZONE lives in the SANDBOX list only.
- Sub-rings:
  - every sub-ring: `back`;
  - ONLINE ring: `1v1`, `2v2`, `3v3`, `free_for_all`, `private_match`, `co_op`;
  - CO-OP ring: `host_co_op`, `join`, `quick_co_op`;
  - PRIVATE MATCH ring: `host`, `join`;
  - ROBUGS ring: `solo`, `online`.
- `survival.webp` is kept, but nothing shows it: the mode is now ROBUGS.

Until a plate exists, its block shows the painted text label.
