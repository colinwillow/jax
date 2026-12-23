# THE MENU ICONS traced from the models: python3 tools/guns/icon.py uzi rifle_auto ...  -> prints ARZ.icon entries (48 x 24 box, as 12qb has them)
import subprocess, sys, json, tempfile, os, cv2, numpy as np
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); T = tempfile.mkdtemp(); g = sys.argv[1:]
json.dump([{'gun': n, 'label': ' ', 'sil': 1, 'bg': 0xffffff, 'yaw': 90, 'pitch': 0, 'span': 1.8, 'at': [0, .06, .2]} for n in g], open(T + '/s.json', 'w'))
subprocess.check_call(['node', R + '/tools/guns/view.mjs', T + '/s.json', T + '/o.jpg', '1', '1440', '720'])
im = cv2.imread(T + '/o.jpg', 0)
for i, n in enumerate(g):
    m = (im[i * 720:(i + 1) * 720] < 128).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); y, x = np.where(m); x0, x1, y0, y1 = x.min(), x.max(), y.min(), y.max(); k = min(46.4 / (x1 - x0), 21.4 / (y1 - y0)); ox = 24 - (x0 + x1) / 2 * k; oy = 12 - (y0 + y1) / 2 * k
    cs, h = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); d = ''
    for c, hh in zip(cs, h[0]):
        if cv2.contourArea(c) * k * k < .7: continue
        c = cv2.approxPolyDP(c, .22 / k, True)[:, 0]
        if len(c) > 2: d += 'M' + 'L'.join('%g %g' % (round(px * k + ox, 1), round(py * k + oy, 1)) for px, py in c) + 'z'
    print(n + ': ' + repr(d))
