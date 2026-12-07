# BUNNY's skins go here

Drop `1.webp`, `2.webp`, `3.webp` in this folder; they appear in the game with no code change. Each is her full albedo map painted on the same UVs as
`models/characters/bunny.glb` (webp, 2048 square is plenty; phones get 1024).

Optional `skins.json` here names them:
`[{ "file": "1.webp", "name": "NEON", "rarity": "rare" }, { "file": "2.webp", "name": "CHROME" }, { "file": "3.webp", "name": "TOXIC" }]`

Each one is a cosmetics item `skin_bunny_<n>`: wearable when owned (DEV UNLOCK ALL shows all of them).
The same works for any hero: `images/skins/<hero id>/`.
