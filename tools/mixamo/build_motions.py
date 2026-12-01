#!/usr/bin/env python3
# Build tools/mixamo/cyanide_motions.json from the identify evidence (tools/mixamo/evidence/*.json, made by identify.mjs) and the library's
# files.json (../retarget-anims/library/files.json: stem -> Mixamo id, name, duration, in place).
#   python3 tools/mixamo/build_motions.py
# The motion ids come from the library; WHICH motion each game clip is was decided by data (pose match), never by name.
import json, os, collections
H = os.path.dirname(os.path.abspath(__file__)); EV = os.path.join(H, 'evidence')
LIB = json.load(open(os.path.join(H, '../../../retarget-anims/library/files.json')))
BY = {f['stem']: f for f in LIB}
BYHASH = collections.defaultdict(list)
for f in LIB: BYHASH[f.get('hash')].append(f)
BYNAME = collections.defaultdict(list)
for f in LIB: BYNAME[f.get('name')].append(f)
ev = lambda n: {r['clip']: r for r in json.load(open(os.path.join(EV, n)))}
FBX, CG2, JAX = ev('hero_source_fbx.json'), ev('cybergirl2_glb.json'), ev('jax_glb.json')

# where every game clip came from (tools/rig_*.sh), and what the game does with it
SRC = {
 'legs_f': 'animations/Fast Run (2).fbx', 'jog': 'animations/Running (1).fbx', 'walk': 'animations/Walking (7).fbx', 'legs_b': 'animations/Running Backward (2).fbx',
 'legs_l': 'animations/Left Strafe (2).fbx', 'legs_r': 'animations/Right Strafe (2).fbx', 'float': 'animations/Floating (3).fbx', 'float_back': 'animations/Floating (5).fbx',
 'float_belly': 'animations/Floating (4).fbx', 'up_back': 'animations/Getting Up (1).fbx', 'up_belly': 'animations/Standing Up.fbx', 'roll': 'animations/Sprinting Forward Roll (2).fbx',
 'slide': 'animations/Running Slide (1).fbx', 'hitback': 'animations/Getting Hit Backwards.fbx', 'hithead1': 'animations/Big Hit To Head (1).fbx', 'hithead2': 'animations/Big Hit To Head (2).fbx',
 'fallroll': 'animations/Falling To Roll (1).fbx', 'calm': 'animations/Idle (4).fbx', 'idle2': 'animations/Idle (5).fbx',
 **{k: 'animations/Lite Rifle Pack.zip: ' + v for k, v in dict(idle='idle aiming', run_f='run forward', run_fl='run forward left', run_fr='run forward right', run_l='run left', run_r='run right', run_b='run backward', run_bl='run backward left', run_br='run backward right').items()},
 **{k: 'animations/Pistol_Handgun Locomotion Pack.zip: ' + v for k, v in dict(p_idle='pistol idle', p_run='pistol run', p_runb='pistol run backward', p_strl='pistol strafe', p_strr='pistol strafe (2)').items()},
 **{k: 'retarget-anims library (Y Bot)' for k in 'jump fall flip land chop sweep throw swap'.split()},
 **{k: "Korajin's heroine (korajin/models/characters/heroine_game.glb)" for k in 'tuck flip_open slam katana_spin katana_slash_1 katana_combo3 katana_360h katana_slash_3 katana_down katana_jump_attack katana_idle melee_01 melee_02 melee_03 melee_05 flying_kick hurricane_kick slide_kick'.split()},
}
USE = {  # what the game does with it (07_player / 08_select / 09_combat)
 'idle': 'rifle / RPG aim stance, upper body', 'calm': 'her own idle (ownIdle), grenade out', 'idle2': 'second idle', 'jog': 'jog', 'walk': 'walk',
 'legs_f': 'legs: run forward', 'legs_b': 'legs: run back', 'legs_l': 'legs: strafe left', 'legs_r': 'legs: strafe right',
 'float': 'air, upper + legs (Y pinned)', 'float_back': 'knock-down fall, on the back', 'float_belly': 'knock-down fall, on the belly', 'up_back': 'get up from the back (kd.backFrom / backTo are times in THIS clip)',
 'up_belly': 'get up from the belly (kd.bellyFrom / bellyTo)', 'roll': 'dodge roll', 'slide': 'slide', 'hitback': 'big hit, thrown back', 'hithead1': 'hit react 1', 'hithead2': 'hit react 2', 'fallroll': 'land from a big fall',
 'p_idle': 'PISTOL upper body idle (+ additive on his pose)', 'p_run': 'PISTOL upper body run', 'p_runb': 'PISTOL run back', 'p_strl': 'PISTOL strafe left', 'p_strr': 'PISTOL strafe right',
 'jump': 'jump', 'fall': 'falling', 'flip': 'double-jump flip', 'land': 'landing', 'chop': 'melee chop', 'sweep': 'melee sweep', 'throw': 'grenade throw', 'swap': 'weapon swap',
 'tuck': 'held pose for the code-driven air flip', 'flip_open': 'held pose before a landing', 'slam': 'air slam',
}
for k in 'run_f run_fl run_l run_bl run_b run_br run_r run_fr'.split(): USE[k] = 'RIFLE / RPG upper body while moving (8 sectors, + additive on his RPG pose)'
for k in 'katana_spin katana_slash_1 katana_combo3 katana_360h katana_slash_3 katana_down katana_jump_attack katana_idle'.split(): USE[k] = 'katana (MIRRORED at load: the left arm leads)'
for k in 'melee_01 melee_02 melee_03 melee_05 flying_kick hurricane_kick slide_kick'.split(): USE[k] = 'unarmed melee'
NOTMIX = {  # no confident library match (pose error > 25 with no name agreement, mirrored tried too): keep the current bake
 'tuck': 'a HELD POSE from Korajin (not a Mixamo motion)', 'flip_open': 'a HELD POSE from Korajin (not a Mixamo motion)',
 'slam': "Korajin's weapon_melee_finish -- no match (best Standing Melee Run Jump Attack 36)", 'melee_01': 'no match (best 47, edited or not Mixamo)',
 'melee_03': 'no match (best Kicking 44)', 'hurricane_kick': 'the NAME says Hurricane Kick but the pose is 49 off (also mirrored): edited -- keep the bake',
}
ORDER = ['idle', 'calm', 'idle2', 'walk', 'jog', 'legs_f', 'legs_b', 'legs_l', 'legs_r', 'run_f', 'run_fl', 'run_l', 'run_bl', 'run_b', 'run_br', 'run_r', 'run_fr',
 'p_idle', 'p_run', 'p_runb', 'p_strl', 'p_strr', 'jump', 'fall', 'flip', 'land', 'roll', 'slide', 'float', 'float_back', 'float_belly', 'up_back', 'up_belly',
 'hitback', 'hithead1', 'hithead2', 'fallroll', 'chop', 'sweep', 'throw', 'swap', 'katana_idle', 'katana_spin', 'katana_slash_1', 'katana_combo3', 'katana_360h',
 'katana_slash_3', 'katana_down', 'katana_jump_attack', 'melee_02', 'melee_05', 'flying_kick', 'slide_kick', 'tuck', 'flip_open', 'slam', 'melee_01', 'melee_03', 'hurricane_kick']

def idof(f):  # a stem with no id of its own takes its byte-identical twin's (same animation hash)
    if f.get('id'): return f['id']
    for g in BYHASH.get(f.get('hash'), []):
        if g.get('id'): return g['id']
# Mixamo's own catalogue (tools/mixamo/mixamo_index.json, from the bulk download's manifests: id, name, Mixamo's duration, sliders)
IDX = {m['id']: m for m in json.load(open(os.path.join(H, 'mixamo_index.json')))}
IDXN = collections.defaultdict(list)
for m in IDX.values(): IDXN[m['name']].append(m)
def mixalts(i):  # every OTHER Mixamo motion of the same name and a similar MIXAMO duration -- the ones an id could have been confused with
    m = IDX.get(i)
    if not m or not m['duration']: return []
    return [x['id'] for x in IDXN[m['name']] if x['id'] != i and x['duration'] and abs(x['duration'] - m['duration']) <= .15 * m['duration'] + .05]
def alts(f):  # other library motions of the same NAME and a similar length: the browser script fetches these too when the id is not sure
    return [idof(g) for g in BYNAME[f['name']] if g is not f and idof(g) and idof(g) != idof(f) and abs(g['duration'] - f['duration']) <= .15 * f['duration'] + .05]

def entry(game, r, setname, chars, herbody):
    t = r['top']; a = t[0]; f = BY[a['stem']]
    sec = next((x for x in t[1:] if BY[x['stem']].get('hash') != f.get('hash')), None)
    ratio = sec['err'] / a['err'] if sec else 9
    e = dict(id=idof(f), mixamoName=f['name'], gameName=game, inPlace=True, fps=30, set=setname, chars=chars)
    # in place: the game strips the hips' X / Z itself (stripRootXZ); keep what the game's copy had: in place unless it really travels
    # (the library itself was downloaded "in place where offered"; the script asks for in place only where Mixamo offers it)
    e['inPlace'] = True if not herbody else (r['travel'] < .5 or game.startswith(('run_', 'p_')))
    w = a.get('win'); trim = None
    if w and w['of'] > 0 and (w['from'] > .1 or w['of'] - w['to'] > .1) and w['err'] <= a['err'] + 1.5:
        trim = [round(100 * max(0, w['from']) / w['of'], 1), round(min(100, 100 * (w['to'] + 1 / 30) / w['of']), 1)]
    e['trim'] = trim
    e['libDuration'] = f['duration']; e['gameDuration'] = r['dur']
    good, ok = (14, 26) if herbody else (8, 15)
    if game in NOTMIX: conf = 'none'
    elif a['err'] <= good and ratio >= 1.15: conf = 'sure'
    elif a['err'] <= ok: conf = 'likely'
    else: conf = 'none'
    # a name shared with other motions: the stem -> id link in the library was made by DURATION, so check it at download time
    e['mixDuration'] = (IDX.get(e['id']) or {}).get('duration')
    e['alts'] = mixalts(e['id']); e['idSure'] = not e['alts']
    e['confidence'] = conf
    e['match'] = dict(stem=a['stem'], err=a['err'], runnerUp=(sec['stem'], sec['err']) if sec else None, how=a['how'])
    notes = [USE.get(game, '')]
    if game == 'swap': notes.append('ties with "Grab And Put Back Rifle" (the same motion listed twice on Mixamo): either id gives the same clip'); conf = e['confidence'] = 'sure'
    G3 = [-1, -.5, 0, .5, 1]
    if setname == 'hero' and game in ('float_back', 'float_belly'):  # Mixamo has ONE "Floating" (sliders Posture / Lean / Movement Range): his (4) / (5) are it with the sliders moved
        notes.append('Mixamo has only ONE "Floating" (3.57 s) -- his "Floating (4)/(5)" are it with its SLIDERS moved (Posture / Lean): the script downloads a Posture x Lean sweep (shared by both), pack.py picks the variant + window by pose')
        conf = e['confidence'] = 'likely'; e['idSure'] = False; e['trim'] = None; e['sweep'] = {'Posture': G3, 'Lean': G3}
    if setname == 'hero' and game == 'up_belly':  # no library Standing Up matched: every Mixamo "Standing Up" + the slider one (Stance / Injury); pack.py takes the best window
        notes.append('his "Standing Up.fbx" matches no library motion at the default sliders: the script fetches every Mixamo "Standing Up" plus a Stance x Injury sweep of the one with sliders; pack.py picks the motion + window by pose')
        conf = e['confidence'] = 'likely'; e['idSure'] = False; e['search'] = 'Standing Up'; e['mixamoName'] = 'Standing Up'; e['trim'] = None
        su = [m for m in IDXN['Standing Up'] if 'Stance' in m['params']]
        e['id'] = su[0]['id'] if su else None; e['mixDuration'] = su[0]['duration'] if su else None; e['sweep'] = {'Stance': [-1, 0, 1], 'Injury': [-1, 0, 1]}
    if trim: notes.append('pack.py re-finds the window by pose too, so a trim that is a frame off does not matter')
    if game == 'hitback': notes.append('name and data agree (Getting Hit Backwards, unique name) but the pose error is high (41): his copy is trimmed and he lands differently on her body'); conf = e['confidence'] = 'likely'
    if game == 'legs_r': notes.append('Right Strafe (unique name; the file name agrees) -- error 21 on her body, the left strafe is 9: still the only candidate')
    if game.startswith('katana'): notes.append("Korajin's heroine wore Mixamo's Great Sword set: downloading it on the new body fits it to him; the sword line (swordQ) is measured on the bind pose, so it carries over")
    if trim: notes.append('TRIMMED in Mixamo to %s%%-%s%% of %.2f s (the game\'s copy is %.2f s)' % (trim[0], trim[1], f['duration'], r['dur']))
    if e['alts'] and conf != 'none': notes.append('%d Mixamo motions are named "%s", %d more of about this length: the library paired file and id by duration, so the script fetches those look-alikes too and pack.py keeps the one that matches the game clip' % (len(IDXN[f['name']]), f['name'], len(e['alts'])))
    if conf == 'none': notes.append(NOTMIX.get(game, 'no confident match') + ' -- NOT downloaded; tools/mixamo/pack.py carries it over from the current bake')
    e['source'] = SRC.get(game, 'retarget-anims library (Y Bot)')
    e['notes'] = ' | '.join(n for n in notes if n)
    if conf == 'none': e['id'] = None; e['alts'] = []
    return e

out = []
for g in ORDER:
    r = FBX.get(g) or CG2.get(g)
    herbody = g in FBX or g in ('p_idle', 'p_run', 'run_bl') or SRC[g].startswith('Korajin')
    out.append(entry(g, r, 'hero', ['cyber', 'cyber2', 'NEW HERO'], herbody))
# Jax + Gillie wear Y Bot library clips (tools/rig_gillie.sh): their own set where it differs from the hero's
HERO = {e['gameName']: e['id'] for e in out}
for g, r in JAX.items():
    e = entry(g, r, 'jax', ['jax', 'gillie'], False)
    if HERO.get(g) == e['id']: continue
    out.append(e)
json.dump(out, open(os.path.join(H, 'cyanide_motions.json'), 'w'), indent=1)
c = collections.Counter((e['set'], e['confidence']) for e in out)
print('wrote', len(out), dict(c))
for e in out:
    print('%-5s %-18s %-34s %-7s idSure=%-5s alts=%d trim=%-14s inPlace=%-5s err=%s' % (e['set'], e['gameName'], e['mixamoName'], e['confidence'], e['idSure'], len(e['alts']), e['trim'], e['inPlace'], e['match']['err']))

# the one-shot browser script with the list EMBEDDED (only what it needs; the full record stays in cyanide_motions.json)
KEEP = ('id', 'mixamoName', 'gameName', 'set', 'inPlace', 'trim', 'idSure', 'alts', 'search', 'sweep', 'mixDuration', 'libDuration', 'gameDuration', 'confidence')
emb = [{k: e[k] for k in KEEP if k in e} for e in out if e['id'] or e.get('search')]
tpl = open(os.path.join(H, 'mixamo_set.template.js')).read()
open(os.path.join(H, 'mixamo_set.js'), 'w').write(tpl.replace('/*MOTIONS*/[]', json.dumps(emb, separators=(',', ':')).replace('},{', '},\n {')))
print('wrote mixamo_set.js with', len(emb), 'motions')
