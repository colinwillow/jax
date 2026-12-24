# The plan to scale, cut from the real shapes (no drawing by hand): python3 tools/racegarage/plan.py out.webp
import subprocess, json, sys, os
from PIL import Image, ImageDraw, ImageFont
R = os.path.abspath(os.path.dirname(__file__) + '/../..'); W, H = 900, 430
sec = dict(cam=[0, 7.6, 60], at=[0, 7.6, 0], ortho=10.6, cut=60, w=W, h=H)
T = 0.785
S = [
 ('1  PICK: everybody in his own bay (the lit room on the right). The iris in the ceiling is shut', dict(bay=1, inbay=1, only=1)),
 ('2  NEXT: the door folds up, you drive onto the plate, nose in. The others come from their doors', dict(bay=1, doors=[1, 1, 1, 1])),
 ('3  ALL READY, 0 to 5 s: the iris slides open, the plate turns 45 degrees and rises 13 m', dict(iris=1, lift=.45, turn=.45)),
 ('4  5 s: flush with the road. 5 to 7 s: the ring opens into the starting row, on the plate', dict(iris=1, lift=1, turn=0, u=1, flap=1)),
 ('5  From 7.3 s the cars roll off. Behind them the empty ring folds back and sinks', dict(iris=.8, lift=.62, turn=0, go=33)),
 ('6  11 s: the iris is shut, the puck comes up flush: the hall is let go. 3 2 1 GO', dict(iris=0, puck=1, lift=.1, turn=0, go=33)),
]
top = dict(cam=[0, 80, 0], at=[0, 13, 0], ortho=16, top=1, w=W, h=H)
P = [('From above: the ring comes out of the ground (hole 22.8 m, road 24 m)', dict(top, iris=1, lift=1, turn=.2)),
     ('The hinges open at the front ...', dict(top, iris=1, lift=1, turn=0, u=.55)),
     ('... into the starting row', dict(top, iris=1, lift=1, turn=0, u=1, flap=1)),
     ('The iris closing', dict(top, iris=.45, lift=0, turn=0, go=80))]
shots = [dict(sec, **s) for _, s in S] + [s for _, s in P]; tmp = '/tmp/rgplan.png'
print(subprocess.run(['node', R + '/tools/racegarage/view.mjs', tmp, json.dumps(shots), '2'], capture_output=True, text=True).stdout[:300]); I = Image.open(tmp).convert('RGB')
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17); b = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30); L = 34; o = Image.new('RGB', (2 * W + 60, 5 * (H + L + 14) + 90), (24, 18, 34)); d = ImageDraw.Draw(o); d.text((24, 22), 'THE RACE GARAGE UNDER THE TRACK: cuts through the ground, to scale', font=b, fill=(255, 255, 255))
for k, (t, _) in enumerate(S + P):
    x, y = 20 + (k % 2) * (W + 20), 80 + (k // 2) * (H + L + 14); d.text((x + 4, y + 6), t, font=f, fill=(255, 214, 80)); o.paste(I.crop(((k % 2) * W, (k // 2) * H, (k % 2 + 1) * W, (k // 2 + 1) * H)), (x, y + L)); m = W / (2 * (10.6 if k < 6 else 16) * W / H) * 5; d.line([(x + 14, y + L + H - 14), (x + 14 + m, y + L + H - 14)], fill=(255, 255, 255), width=4); d.text((x + 20 + m, y + L + H - 26), '5 m', font=f, fill=(255, 255, 255))
o.save(sys.argv[1], quality=88); print(o.size)
