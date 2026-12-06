Jet bake (Dec 6 2026). Blender 4.0 (apt) + python3-numpy. W = a scratch dir holding canopy.json.
  blender -b --python canopy_fit.py            -> canopy.json (rigid fit that seats Tripo's floating canopy closed)
  blender -b --python build.py -- W            -> W/jet.glb (weld, decimate, smart UV 2K, 2-pass raycast bake, split, rig, far LOD)
  blender -b --python render.py -- W ; render_ex.py ; python3 compose.py   -> images/feedback/jet_bake_*.png
Source: models/vehicles/jet_unsegmented.glb (textured) -> target jet_segmented.glb (parts, untextured). build_log.json = last run's stats.
