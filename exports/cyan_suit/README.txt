CYAN'S SUIT FOR CINEMA 4D

OPEN
  cyan_suit.obj        the armour, one object per plate. This is the one to change.
  cyan_reference.obj   her in tank, shorts and corset, the back unit, tubes, lamps and pistons. Merge it into
                       the same scene and lock its layer: it is only there to fit against. It never comes back.
  Import settings: 1 unit = 1 metre, Y up, normals and UVs on. She is about 1.6 m tall. Her bare feet are at 0, the boot soles reach 4.5 cm below.
  If she comes in tiny, set the import scale to metres (or 100). The way back works out the size by itself.

NAMES
  hip_shield_L = her left side, hip_shield_R = her right side. No ending = a piece across her middle.
  Materials: MAIN (pink), SECOND (deep pink), DARK, METAL, LIGHT (the glowing lines). The picture is cyan_suit.jpg.
  Everything is triangles. "Untriangulate" is fine, quads come back too.

YOU MAY
  - move points as you like
  - change ONE side only: the other side becomes its mirror
  - add or remove points, cut, bevel, extrude
  - delete a plate (delete _L and _R)
  - add a plate: a new name, best with _L. It moves with the nearest plate
  - give a face another of the five materials (on new faces; old ones keep their place on the picture)

KEEP
  - the object names. Renamed = the old plate counts as deleted and a new one appears
  - the place: leave the whole suit where it stands on her, do not turn or scale it as a whole
  - the UVs of the plates, or their lines and wear slide
  - moved points only = the light version for the phone follows by itself. A plate with NEW points is used as it is
    on the phone too, so stay near the old number of points there (the whole suit: about 12,000 triangles)

BACK
  Export as OBJ (Wavefront) with object names, UVs and materials on. Save it as
      exports/cyan_suit/colin.obj
  and tell the suit worker, or run:   node tools/suit_import.mjs exports/cyan_suit/colin.obj
  It lists every plate it found changed. In the game: performance panel, HERO, SUIT SHAPE: COLIN / CODE.

IF THE SUIT WAS CHANGED IN THE GAME AFTER YOU TOOK YOUR FILE
  Go on with your file. The way back finds which version it was made from and takes only what you changed.
  The boots and ankle cuffs were rebuilt on Dec 23: a file from before that gets the new boots by itself.
  To work on the new boots, open this folder's cyan_suit.obj.
