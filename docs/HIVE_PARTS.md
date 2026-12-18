# Hive parts for Tripo (cube base / board hives)

Hives are built from pieces: the builder robot carries the big ones, the small details fly in, everything snaps on a **hex plate**.
Make each piece as its own Tripo model, export **GLB**, **weld** it (merge by distance) before anything else, and keep the pivot / origin where it says below.
Units: metres. Y is up (the plate's normal), +Z is the hive's FRONT (where units come out). Every piece snaps by its origin onto a named **socket** on the piece under it.

Style: chunky cyberpunk machine, bevelled (no clean box edges), panel lines, greebles; neon only on thin STRIPS / SLITS / RINGS (the game tints them the team colour, so paint those
areas pure white or mark them as a separate material named `glow`). Body colours neutral (gunmetal / steel / dark violet): the team colour comes in as a tint + the neon.

## Shared (every hive)
| piece | size (w x h x d) | origin / pivot | snaps onto | notes |
|---|---|---|---|---|
| `hex_plate` | 4.0 across flats x 0.25 | centre of its bottom face | the board's hex cell | the base every built thing sits on; a recessed socket ring on top; edge glow strip |
| `base_ring` | 3.2 across x 0.35 | centre bottom | `hex_plate` top | the foundation ring: 8 or 6 armoured segments with gaps (it can be 8 separate `base_seg` pieces) |
| `core_socket` | 1.4 x 0.25 x 1.4 | centre bottom | `base_ring` centre | the round / octagon seat the core drops into |
| `vent` (x4) | 0.4 x 0.4 x 0.12 | centre of its BACK face | the core's side sockets | louvres + a glow slit |
| `pylon` (x4, optional) | 0.3 x 2.4 x 0.3 | centre bottom | the ring's corner sockets | a tall strut with a glow strip down its inner face |
| `beacon` | 0.3 x 0.25 x 0.3 | centre bottom | the top socket | the hive's light: a lens / prism in `glow` |

## FLYER hive (a tower ~3.4 m: launches flyers from the top)
| piece | size | origin / pivot | snaps onto | notes |
|---|---|---|---|---|
| `fly_core_low` | 1.3 x 0.7 x 1.3 | centre bottom | `core_socket` | the heavy lower drum, vent sockets on 4 sides |
| `fly_band` (x2) | 1.4 x 0.08 x 1.4 | centre bottom | between drums | a thin neon band ring |
| `fly_core_mid` | 1.05 x 0.7 x 1.05 | centre bottom | `fly_core_low` top | |
| `fly_core_top` | 0.85 x 0.6 x 0.85 | centre bottom | `fly_core_mid` top | |
| `fly_mouth` | 1.3 x 0.3 x 1.3 | centre bottom | `fly_core_top` top | the SPAWN MOUTH: a dark round opening inside a lit ring, 4 bars round it; flyers rise out of its centre |
| `fly_fin` (x4) | 0.08 x 0.5 x 0.4 | centre bottom | the mouth's corners | antenna fins |

## CRAWLER hive (a low mound ~2 m: crawlers come out of a FRONT mouth)
| piece | size | origin / pivot | snaps onto | notes |
|---|---|---|---|---|
| `cr_dome_low` | 2.0 x 0.55 x 1.7 | centre bottom | `core_socket` | the armoured shell, stepped |
| `cr_dome_mid` | 1.6 x 0.4 x 1.3 | centre bottom | `cr_dome_low` top (shifted 0.1 back) | |
| `cr_dome_top` | 1.1 x 0.3 x 0.9 | centre bottom | `cr_dome_mid` top (shifted 0.1 back) | |
| `cr_band` (x2) | dome size x 0.06 | centre bottom | between the dome tiers | neon bands |
| `cr_mouth` | 1.2 x 1.0 x 0.4 | centre of its BACK face, bottom | the dome's FRONT (+Z) socket | the SPAWN MOUTH: posts + a jaw over a dark maw, lit lips top + bottom; crawlers walk out of it |
| `cr_stack` (x2) | 0.25 x 0.8 x 0.25 | centre bottom | the dome's back sockets | exhaust stacks, glow tips |
| `cr_sensor` | 0.35 x 0.2 x 0.35 | centre bottom | the top socket | a scanner with a glow slit |

## Sockets
Put an empty node (or tell me the coordinates) for every socket a piece offers, named `sock_<what>` (e.g. `sock_top`, `sock_vent_1`..`_4`, `sock_front`, `sock_corner_1`..`_4`):
its position = where the next piece's origin goes, its +Y = that piece's up. The builder routine reads those, so new parts drop in without code changes.

## Today's stand-in
Until the pieces arrive the game builds the same layout from bevelled blocks (12l CBK: flyer 41 blocks, crawler 30), with the same names / order, so the swap is one table.
