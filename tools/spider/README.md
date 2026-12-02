# The spider walker (his walker_raw.glb -> models/enemies/spider_walker.glb)

```
/home/user/arp/bl/bin/python tools/spider/bake_atlas.py -- models/enemies/walker_raw.glb work/spider/parts.glb work/spider/atlas.png 1024
node tools/spider/build.mjs models/enemies/walker_raw.glb work/spider/parts.glb work/spider/rig.glb
/home/user/arp/gt/node_modules/.bin/gltf-transform draco work/spider/rig.glb models/enemies/spider_walker.glb
```
(Blender as `bpy` + gltf-transform: blender-addons/pipeline/setup.sh once per container.)

1. **`bake_atlas.py` (Blender):**
   - **Weld:** every Tripo part is merged by distance first (body 1652 → 619 verts, base 123 → 62, mid 108 → 54, claw 304 → 159).
   - **Keep:** the body (his gap-closing Sphere is joined in) plus **one** leg chain. All six were identical.
   - **Atlas:** a new UV map on the four meshes, smart-projected and packed together. Cycles bakes each part's own colour (his 2 PNGs and the sphere's flat material) into **one 1K atlas**, and all parts then wear one material.
2. **`build.mjs` (gltf-transform, Y-up):** the rigid rig. There's no skin; each part is a separate mesh on its joint node:
   ```
   spider_walker (on the ground)
     body_root          hover / bob / lean (lifted .215 m so the claw tips touch y = 0)
       body             mesh
       socket6_0..5     his six sockets as modelled (ring r .203, y .242 on the body; at 135 / 90 / 37 / -35 / -135 / -90 deg from +Z)
       socket4_0..3     the 4-leg layout: +-50 / +-130 deg from forward, same ring
         legN_hip       BALL joint (yaw about +Y, pitch about +Z)   mesh: base   (starts under socket6_N)
           legN_knee    HINGE about +Z                               mesh: mid
             legN_claw  HINGE about +Z                               mesh: claw
               legN_tip  the claw's point (the foot)
   ```
   - Every leg runs out along its hip's local **−X** and bends down (**−Y**); both hinges turn about local **+Z**.
   - All six legs share **one** base / mid / claw mesh.
   - For the 4-leg layout, reparent `leg0..3_hip` under `socket4_0..3` and hide legs 4 and 5.

**Result:** 200 KB (from 7.2 MB); the body has 1,314 tris and each leg 538, so 4,542 with 6 legs and 3,466 with 4. Nothing is decimated (his rule: never decimate what moves). `evidence/render_sheet.jpg` shows front, side and top with joint axes, for 6 and 4 legs.
