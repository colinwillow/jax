# holo.json post-merge (real previews step 2): boxes [x0, x1, z, y0, y1] -> strips with the same x-range + y-range on consecutive z rows merged
# into [x0, x1, z0, y0, y1, z1]. Run by tools/capture_places.mjs after each capture; safe to re-run (already-merged files pass through).
import json, sys
for f in sys.argv[1:]:
    J = json.load(open(f)); B = J['boxes']
    if B and len(B[0]) == 6: print(f, 'already merged', len(B)); continue
    B.sort(key=lambda b: (b[0], b[1], b[3], b[4], b[2])); out = []
    for x0, x1, z, y0, y1 in B:
        L = out[-1] if out else None
        if L and L[0] == x0 and L[1] == x1 and L[3] == y0 and L[4] == y1 and L[5] + 1 == z: L[5] = z; continue
        out.append([x0, x1, z, y0, y1, z])
    J['boxes'] = out; json.dump(J, open(f, 'w'), separators=(',', ':')); print(f, len(B), '->', len(out))
