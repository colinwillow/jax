# HOW TO MAKE A NEW HERO'S BODY (one page, for Colin)

Make this one body, and every garment in the game is cut again to fit it, by one command. You do not have to make any clothes.

**What you make: one body in plain fitted undergarments, standing still, with bones.**

| | |
|---|---|
| **Pose** | An A pose: arms straight, hanging out at 35 to 50 degrees from the body (not a T). Legs straight, feet 25 to 50 cm apart, toes forward. Left and right are mirrors. She looks at you. |
| **Feet** | FLAT on the floor, heel and toes. Not as if in high heels (that was the trouble with Cyan's first body). Bare feet, no shoes. |
| **Undergarments** | Plain, fitted, one colour that is clearly not skin: a cropped top that covers the whole chest and shorts that cover the hips. Painted on or modelled close to the skin. They are never removed and always drawn, so she is covered whatever she wears. No straps, frills, belts or loose cloth. |
| **Hands** | Open and relaxed, five separate fingers, a little space between them. No gloves, no rings. |
| **Head** | Her hair and face are part of the body. Short or tied-up hair is easiest: hats and collars need room. Headphones, horns or ears may stay on if she always has them. |
| **Nothing else** | No armour, no jacket, no bag, no weapon. Those are garments or gear. |
| **Texture** | One picture, 1024 x 1024 (2048 is the most). Flat colours and soft painted shade; no strong shadows painted in. |
| **Size** | 5,000 to 8,000 triangles, all in ONE mesh with ONE material. Cyan has 5,517. Any height is fine. |
| **Bones** | Mixamo's bones: upload the body to Mixamo, put the markers on, take "Standard Skeleton (65)" and download it with the skin. |
| **File** | One `.glb` with the texture packed in, named after her in small letters: `nova_base.glb`. |
| **Where** | Push it to `models/incoming/` on main, and say so. That is all. |

**If you generate the picture first** (then make it 3D from that): *"full body, front view, A pose with arms 40 degrees from the body, flat bare feet slightly apart, plain fitted dark sports top and plain fitted dark shorts, open relaxed hands, plain grey background, even light"*. Make the front and the back.

**Then somebody runs:**

```
cd tools && npm i
node hero_import.mjs ../models/incoming/nova_base.glb nova check     # seconds: is the file right?
node hero_import.mjs ../models/incoming/nova_base.glb nova           # two to three minutes: cuts every garment on her
```

It says in plain words what is wrong with the file (**STOP** = it will not work, **look** = it works but is odd), and at the end which garments do not fit and by how many centimetres.

## What it can and cannot do

- It measures the body itself (how thick each arm and leg is, all the way round), so longer legs, broader shoulders and more or less flesh all work.
- Tested on a stretched copy of Cyan (`tools/outfits/stretch.mjs`: legs 12% longer, arms 6%, back 5%, shoulders and hips 12% wider, flesh 8% thicker). 46 garments were made; of the 26 that are measured by numbers 21 passed, and the other five are over by at most 0.6 cm at the thigh (jeans, cargo, hazard suit, dungarees) or 73 triangles (jumpsuit). Picture: `images/feedback/bigpush/clothes/stretched_body.webp`.
- **Not tested:** a body made by somebody else, a man's body, a very big or very small one, a tail or wings.
- Hats and glasses are cut to Cyan's hair and headphones. On another head they follow the size of the head but want a look by eye, and maybe a nudge.
- The armour is Cyan's own. Another hero gets the clothes, not the armour.
- The game itself still needs her line in the list of heroes, her moves and her voice: `docs/NEW_HERO.md`. The last lines of the command say exactly what to add.
