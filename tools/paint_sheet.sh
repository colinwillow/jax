#!/bin/bash
# PAINT A TEXTURE SHEET IN THE HOUSE STYLE (docs/PAINTED_STYLE.md): bash tools/paint_sheet.sh <out.png> "<what each cell shows>" [concept.png|jpg|webp ...]
# Colin's style picture always goes along; add the place's own concept picture so the sheet matches it. ~1 min, 1536 x 1536, 4 x 4 cells unless the text says otherwise.
set -e; R=$(cd "$(dirname "$0")/.." && pwd); out=$1; what=$2; shift 2; T=$(mktemp -d); a=(); n=0
for f in "$R/images/reference/style_guide/kuro_store_painted_style.webp" "$@"; do python3 -I -c "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2])" "$f" "$T/$n.png"; a+=(-F "image[]=@$T/$n.png;type=image/png"); n=$((n+1)); done
ST="Use the first attached picture (a girl in a shop) ONLY as the STYLE guide, do not draw her: modern hand-painted anime background art. Confident ink linework with varying thickness, flat cel-shaded shadow shapes with crisp edges, visible dry-brush strokes and fine paper grain, soft colour gradients inside each shape, bright chipped-paint edges, sharp cool cyan rim highlights along edges, rich dark shadows, colours slightly muted so the accents pop. NOT photo-real, NOT noise, NOT blurry splotches, NOT vector clip-art. Any further picture shows the place this belongs to: match its world. Colours: hot pink, acid green, cyan, mustard on near-black violet; dumb funny junk culture, everything old, scratched, stickered. No real brands; only pretend scribbles for writing."
curl -s --max-time 230 https://api.openai.com/v1/images/edits -H "Authorization: Bearer sk-dummy" --form-string model=gpt-image-2.6-flare --form-string size=1536x1536 --form-string quality=high --form-string "prompt=A TEXTURE ATLAS for a game: an exact 4 by 4 grid of 16 equal square cells filling the whole image edge to edge, no gaps, no labels. Every cell is flat and seen perfectly front-on, evenly lit, no perspective. $ST The cells, row by row: $what" "${a[@]}" -o "$T/r.json"
python3 -I -c "
import json,base64,sys
d=json.load(open(sys.argv[1]))
if 'data' not in d: sys.exit(json.dumps(d)[:600])
open(sys.argv[2],'wb').write(base64.b64decode(d['data'][0]['b64_json']));print('painted',sys.argv[2])" "$T/r.json" "$out"
