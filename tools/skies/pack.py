# THE SKY SET, step 1: python3 tools/skies/pack.py [id ...]   (docs/SKIES.md; both steps: bash tools/skies/make.sh)
# images/reference/sky/set/<sheet>.webp = two painted panoramas, one above the other -> $OUT/<id>.png, 2048 x 1024: the upper half = the painting (the front of the sky), the lower half = the rest of the round.
# The rest is made of quiet pieces of the same painting laid over each other (never mirrored edge to edge: that makes symmetrical mountains), the one focal point covered first. Each edge is ragged for the brush strokes and wide
# and soft for the large colours, and the pieces lie over the painting's own two ends, so there is no join.
import sys, os, json, numpy as np, cv2
R = os.path.abspath(os.path.dirname(__file__) + '/../..'); SRC = R + '/images/reference/sky/set/'; OUT = os.environ.get('OUT', '/tmp/skies'); os.makedirs(OUT, exist_ok=True)
# a fifth entry = a painting made for the back [sheet, half], used instead of the front's quiet pieces
# id: sheet, half, cover: [focal box x0 x1 y0 y1, quiet box laid over it] (0..1, y down), the back's pieces: [x0, x1, flipped]
S = { 'torn':   ['wall_acid', 0, [], [[.60, 1., 0], [.50, .96, 0], [.36, 1., 1]]],
      'acid':   ['wall_acid', 1, [([.0, .80, .0, .80], [.60, 1.0, .0, .80])], [[.06, .97, 0], [.30, .98, 0]]],
      'galaxy': ['galaxy_moon', 0, [([.02, .99, .0, 1.0], [.74, 1.0, .36, 1.0])], [[.08, .92, 0], [.30, .96, 0]]],
      'moon':   ['galaxy_moon', 1, [([.06, .70, .0, 1.0], [.66, 1.0, .0, 1.0])], [[.0, 1., 0], [.0, .74, 0]], ['moon_sea_back', 0]],
      'comet':  ['comet_sea', 0, [([.16, .72, .0, .74], [.62, .97, .0, .74])], [[.03, .95, 0], [.25, .97, 0]]],
      'sea':    ['comet_sea', 1, [([.03, .60, .0, 1.0], [.60, .98, .0, 1.0])], [[.0, 1., 0], [.0, .74, 0]], ['moon_sea_back', 1]] }
W, H, FW, FH = 2048, 512, 3072, 1024; rnd = np.random.RandomState(5)
lo = lambda t, s: cv2.GaussianBlur(t.astype(np.float32), (0, 0), s); sm = lambda t: (lambda u: u * u * (3 - 2 * u))(np.clip(t, 0, 1))
def noise(w, h):
    n = sum(cv2.resize(rnd.rand(max(2, h // c), max(2, w // (c * 3))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * a for c, a in ((210, .55), (70, .3), (22, .15))); return n
def half(sheet, k):
    im = cv2.imread(SRC + sheet + '.webp', cv2.IMREAD_COLOR); h = im.shape[0] // 2
    im = (im[8:h - 8] if k == 0 else im[h + 8:2 * h - 6])[:, 10:-10]                                  # off the cut line and the paper's edge
    return cv2.resize(im, (FW, FH), interpolation=cv2.INTER_AREA)
def cover(im, f, q):
    h, w = im.shape[:2]; X0, X1, Y0, Y1 = [int(v * s) for v, s in zip(f, (w, w, h, h))]; a, b, c, d = [int(v * s) for v, s in zip(q, (w, w, h, h))]
    p = cv2.resize(im[c:d, a:b], (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_CUBIC); n = noise(X1 - X0, Y1 - Y0); yy, xx = np.mgrid[0:Y1 - Y0, 0:X1 - X0].astype(np.float32); e = np.minimum(xx, X1 - X0 - xx) / (X1 - X0) * 5
    if Y1 < h: e = np.minimum(e, (Y1 - Y0 - yy) / (Y1 - Y0) * 4)
    if Y0 > 0: e = np.minimum(e, yy / (Y1 - Y0) * 4)
    m = np.clip((e - .10 - .35 * n) * 3, 0, 1)[..., None]; L, Rr = lo(im[Y0:Y1, max(0, X0 - 60):X0 + 20], 40).mean(1, keepdims=True), lo(im[Y0:Y1, X1 - 20:min(w, X1 + 60)], 40).mean(1, keepdims=True); t = (xx / (X1 - X0))[..., None]
    q2 = p.astype(np.float32) + (L * (1 - t) + Rr * t - lo(p, 170)) * .75; im = im.copy(); im[Y0:Y1, X0:X1] = np.clip(im[Y0:Y1, X0:X1] * (1 - m) + q2 * m, 0, 255).astype(np.uint8); return im
def lay(C, p, at, ov, right):                                                                        # a piece onto the round canvas C (it wraps), its left ov columns over what is there; right: its right end too
    w = p.shape[1]; ix = (at + np.arange(w)) % C.shape[1]; o = C[:, ix].astype(np.float32); p = p.astype(np.float32); x = np.arange(w, dtype=np.float32)[None]
    t = x / ov; t = np.minimum(t, (w - 1 - x) / ov) if right else t; t = np.repeat(np.clip(t, 0, 1), C.shape[0], 0); n = noise(w, C.shape[0]); a = sm(t)[..., None]; b = sm((t - .5) * 3.4 + .5 + (n - n.mean()) * 9) * sm(t * 5); b = (1 - (1 - b) * sm((1 - t) * 5))[..., None]  # strokes reach far into each other: no line
    ol, pl = lo(o, 45), lo(p, 45); C[:, ix] = np.clip(ol * (1 - a) + pl * a + (o - ol) * (1 - b) + (p - pl) * b, 0, 255).astype(np.uint8)
info = {}
for k in (sys.argv[1:] or S):
    sh, hf, foc, back = S[k][:4]; im = half(sh, hf); bk = im
    if len(S[k]) > 4: bk = half(*S[k][4]).astype(np.float32); bk = np.clip(bk + (cv2.GaussianBlur(im.astype(np.float32), (0, 0), 60).mean(1, keepdims=True) - cv2.GaussianBlur(bk, (0, 0), 60).mean(1, keepdims=True)) * .85, 0, 255).astype(np.uint8)  # the same light at every height
    else:
        for f, q in foc: bk = cover(bk, f, q)
    P = [(lambda q: q[:, ::-1] if fl else q)(bk[:, int(a * FW):int(b * FW)]) for a, b, fl in back]; ov = 560; N = FW + sum(q.shape[1] for q in P) - ov * (len(P) + 1)
    C = np.zeros((FH, N, 3), np.uint8); C[:, :FW] = im; C[:, FW:] = np.hstack([bk, bk])[:, :N - FW]; at = FW - ov  # the blend is over before the painting's edge, or the edge shows as a step
    for i, q in enumerate(P):
        if i < len(P) - 1: lay(C, q, at, ov, False)
        else: q = q[:, :N + ov - at] if q.shape[1] >= N + ov - at else cv2.resize(q, (N + ov - at, FH)); lay(C, q, at, ov, True)
        at += q.shape[1] - ov
    out = np.vstack([cv2.resize(t, (W, H), interpolation=cv2.INTER_AREA) for t in (C[:, :FW], C[:, FW:])]); cv2.imwrite(f'{OUT}/{k}.png', out); g = (out[..., ::-1] / 255.) @ [.299, .587, .114]
    info[k] = [round(float(np.percentile(g, p)), 3) for p in (3, 50, 98)]; print(k, 'light', info[k], 'back is', round(N / FW - 1, 2), 'paintings wide', flush=True)
