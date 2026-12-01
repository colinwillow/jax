// m1843: ONLINE, STAGE 1 (NETPLAY.md). His Robits relay (colinwillow/robits-server, a ~250-line room relay on Render) carries it -- the server
// knows nothing about games, so KORAJIN shares it under its own room codes (`KJ-...`). What is sent is NOT inputs or clip names: it is his
// FINISHED POSE -- the drawn root (position + rotation) and every bone's rotation, quantised to int16 and base64'd, `hz` times a second.
// So every flip, wall run, ledge IK, katana pose and cape spring arrives exactly as his phone drew it, with no second animation system
// to keep in agreement (the back-and-forth Robits paid for). The other side draws a PUPPET: a clone of the hero model, its bones set from
// the two snapshots that bracket `delay` s ago (interpolated), so 15 packets a second play smooth at 60. Stage 1 = see each other; no hits.
const NET = { url: 'wss://robits-server.onrender.com', prefix: 'KJ-', hz: 15, delay: .13, keep: 8, on: 0, room: '', ws: null, myId: null, peers: {}, bones: null, sendT: 0, seq: 0, rx: 0, rxN: 0, rxT: 0, st: 'off', err: '' };
try { const q = new URLSearchParams(location.search); if (q.get('net')) NET.url = q.get('net'); const rz = q.get('online') || (q.get('room') && (!q.get('zone') || q.get('zone') === 'duel') ? q.get('room') : ''); if (rz) NET.autoRoom = rz.toUpperCase(); } catch (e) {}     /* m-shrine50: `room=` is ALSO a zone's room (propplat room=sky): it auto-joined ONLINE room KJ-SKY + its chip on his screen. Online auto-join = `?online=CODE`, or `room=` with no zone / the duel pit */
function netZone() { try { const q = new URLSearchParams(location.search); return (q.get('w') || '') + '/' + (q.get('zone') || ''); } catch (e) { return ''; } }
function netBones(model) { const out = []; model.traverse(o => { if (o.isBone) out.push(o); }); return out; }
function netJoin(code) { netLeave(); const room = NET.prefix + String(code || Math.random().toString(36).slice(2, 6)).toUpperCase().replace(/^KJ-/, ''); NET.room = room; NET.on = 1; NET.st = 'waking'; NET.tries = 0;
  try { fetch(NET.url.replace(/^ws/, 'http'), { mode: 'no-cors' }).catch(() => {}); } catch (e) {}     // Render's free tier sleeps: an HTTP touch starts the wake
  netOpen(); return room; }
function netOpen() { if (!NET.on) return; let ws; try { ws = new WebSocket(NET.url); } catch (e) { NET.st = 'bad url'; return; } NET.ws = ws; NET.st = NET.tries ? 'waking ' + NET.tries : 'connecting';
  const fail = setTimeout(() => { if (ws.readyState !== 1) { try { ws.close(); } catch (e) {} } }, 20000);
  ws.onopen = () => { clearTimeout(fail); NET.st = 'joined'; ws.send(JSON.stringify({ type: 'join', room: NET.room, name: NET.name || 'Grumbo', char: HERO.pick })); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (er) { return; } netMsg(m); };
  ws.onclose = () => { clearTimeout(fail); if (NET.ws !== ws) return; NET.ws = null; NET.myId = null; if (NET.on) { NET.tries++; NET.st = 'retry ' + NET.tries; setTimeout(netOpen, Math.min(8000, 1500 * NET.tries)); } }; }
function netLeave() { NET.on = 0; NET.st = 'off'; if (NET.ws) { const w = NET.ws; NET.ws = null; try { w.close(); } catch (e) {} } for (const id in NET.peers) netDrop(id); NET.myId = null; }
function netSend(o) { if (NET.ws && NET.ws.readyState === 1) NET.ws.send(JSON.stringify(o)); }
function netMsg(m) {
  if (m.type === 'room_state') { NET.myId = m.yourId; NET.st = 'in ' + NET.room; NET.slot = Math.max(0, (m.playerCount || 1) - 1); if (DUELZ.on) duelSpawn(); return; }
  if (m.type === 'player_left') { netDrop(m.id); return; }
  if (m.type === 'event' && m.e === 'hit' && m.to === NET.myId) { netHurt(m); return; }
  if (m.type === 'event' && m.e === 'ko' && m.to === NET.myId) { NET.kos = (NET.kos || 0) + 1; duelBanner('K.O.!', '#ffd84a'); snd('clang', { g: 1, r: .6 }); return; }
  if (m.type === 'event' && m.e === 'sw' && NET.peers[m.id]) { const P = NET.peers[m.id]; snd('swoosh', { r: 1.1, g: .5, x: P.root.position.x, z: P.root.position.z }); return; }     // stage 2: their swing's sound
  if (m.type === 'state' && m.id && m.id !== NET.myId) { NET.rxN++; const P = netPeer(m.id); if (!P) return; P.zone = m.z; P.hero = m.h; P.k = m.k; P.sw = m.sw; P.fire = m.f; if (m.hp != null && m.hp !== P.hp) { P.hp = m.hp; netTag(P); }
    const raw = atob(m.B), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i); const q = new Int16Array(u8.buffer), Q = new Float32Array(q.length); for (let i = 0; i < q.length; i++) Q[i] = q[i] / 32767;
    P.buf.push({ t: performance.now(), P: m.P, Q, seq: m.s }); if (P.buf.length > NET.keep) P.buf.shift(); P.lastT = performance.now(); } }
function netPeer(id) { let P = NET.peers[id]; if (P) return P; if (!rig.model) return null;
  const root = new THREE.Group(), m = skeletonClone(rig.model); root.add(m); m.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); scene.add(root);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#5affe0'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 6; const nm = 'P' + (Object.keys(NET.peers).length + 2); c.strokeText(nm, 128, 46); c.fillText(nm, 128, 46);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true })); tag.scale.set(1.2, .3, 1); tag.position.y = RIG.height + .55; tag.renderOrder = 70; root.add(tag);
  const weap = []; m.traverse(o => { if (/^weapon:/.test(o.name)) weap.push(o); });     // m1846 (stage 2): every worn weapon came along in the clone; the packet's `k` picks which one shows
  P = NET.peers[id] = { id, root, model: m, bones: netBones(m), buf: [], name: nm, lastT: performance.now(), weap, k: '', tag, cv }; return P; }
function netTag(P) { const c = P.cv.getContext('2d'); c.clearRect(0, 0, 256, 64); c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.7)'; c.fillStyle = '#5affe0'; c.strokeText(P.name, 128, 30); c.fillText(P.name, 128, 30);
  if (netVersus() && P.hp != null) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(48, 40, 160, 16); c.fillStyle = P.hp > 35 ? '#5aff7a' : '#ff5a3a'; c.fillRect(50, 42, 156 * Math.max(0, P.hp) / HEALTH.max, 12); }
  P.tag.material.map.needsUpdate = true; }
function netDrop(id) { const P = NET.peers[id]; if (!P) return; scene.remove(P.root); if (P.trail) scene.remove(P.trail.m); delete NET.peers[id]; }
const _nq1 = new THREE.Quaternion(), _nq2 = new THREE.Quaternion();
function netStep(dt) { if (!NET.on && NET.autoRoom && rig.model) { netJoin(NET.autoRoom); NET.autoRoom = ''; }
  netChip(); duelKoStep(dt); if (!NET.on || !rig.model) return; const now = performance.now();
  if (now - NET.rxT > 1000) { NET.rx = NET.rxN; NET.rxN = 0; NET.rxT = now; }
  // SEND: the drawn root (a scene child, so local = world) + every bone, int16
  if (NET.myId && now - NET.sendT >= 1000 / NET.hz) { NET.sendT = now; if (!NET.bones) NET.bones = netBones(rig.model); const B = NET.bones, q = new Int16Array(B.length * 4);
    for (let i = 0; i < B.length; i++) { const b = B[i].quaternion; q[i * 4] = Math.round(b.x * 32767); q[i * 4 + 1] = Math.round(b.y * 32767); q[i * 4 + 2] = Math.round(b.z * 32767); q[i * 4 + 3] = Math.round(b.w * 32767); }
    const u8 = new Uint8Array(q.buffer); let bin = ''; for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    const R = rig.root, r4 = v => Math.round(v * 1e4) / 1e4; netSend({ type: 'state', s: NET.seq++, h: HERO.pick, z: netZone(), k: (slotNow() || {}).key || '', hp: Math.round(player.hp), sw: player.melee || player.slam || player.chargeGo ? 1 : 0, f: bladeFire() ? 1 : 0,     /* m1908: their blade's fire */ P: [r4(R.position.x), r4(R.position.y), r4(R.position.z), r4(R.quaternion.x), r4(R.quaternion.y), r4(R.quaternion.z), r4(R.quaternion.w)], B: btoa(bin) }); }
  try { netHits(); } catch (e) { NET.err = 'hits ' + e.message; }
  // DRAW: each puppet at `delay` s ago, between the two snapshots that bracket it
  const rt = now - NET.delay * 1000;
  for (const id in NET.peers) { const P = NET.peers[id], bf = P.buf; if (now - P.lastT > 6000) { netDrop(id); continue; } P.root.visible = bf.length > 0 && P.zone === netZone(); if (!bf.length) continue;
    let a = bf[0], b = bf[bf.length - 1], u = 1; for (let i = 0; i < bf.length - 1; i++) if (bf[i].t <= rt && bf[i + 1].t >= rt) { a = bf[i]; b = bf[i + 1]; u = (rt - a.t) / Math.max(1, b.t - a.t); break; }
    if (rt < bf[0].t) { a = b = bf[0]; u = 0; }
    for (const w of P.weap) w.visible = w.name === 'weapon:' + P.k;
    if (P.root.visible) netBlade(P, dt); else if (P.trail) P.trail.m.visible = false;     // m1908 (NETPLAY stage 2): their blade's TRAIL and FIRE, as mine
    const A = a.P, Bp = b.P; P.root.position.set(A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u, A[2] + (Bp[2] - A[2]) * u);
    _nq1.set(A[3], A[4], A[5], A[6]); _nq2.set(Bp[3], Bp[4], Bp[5], Bp[6]); P.root.quaternion.slerpQuaternions(_nq1, _nq2, u);
    const n = Math.min(P.bones.length, a.Q.length / 4, b.Q.length / 4);
    for (let i = 0; i < n; i++) { const k = i * 4; _nq1.set(a.Q[k], a.Q[k + 1], a.Q[k + 2], a.Q[k + 3]).normalize(); _nq2.set(b.Q[k], b.Q[k + 1], b.Q[k + 2], b.Q[k + 3]).normalize(); P.bones[i].quaternion.slerpQuaternions(_nq1, _nq2, u); } } }
// m1846: STAGE 3 -- KNOCK EACH OTHER AROUND (no damage). Each phone owns its own body: MY phone tests MY strike against THEIR puppet (as it is
// drawn here) and, on contact, sends them a HIT; THEIR phone applies it to their own body through `playerHurt` (0 damage) -- so their guard,
// parry and knock-down all answer it, and the stream shows it back to me. Active: a swing (`p.melee` past `NETHIT.wind` s), a slam or a charge
// dash; contact: a hand, a foot or the blade's tip inside their body (`r` round the puppet's root, feet to `tall`); one hit per `cool` s.
const NETHIT = { r: .6, tall: 1.8, wind: .1, cool: .45, swing: { push: 5.5, up: 2.5, stun: .35, knock: .3, dmg: 12 }, heavy: { push: 9, up: 4.5, stun: .6, knock: 1, dmg: 25 } };
const _nhP = new THREE.Vector3();
// m1908 (NETPLAY stage 2 -- his "can I see them swing"): THEIR BLADE as mine looks. A TRAIL: while their swing flag is up (and `hold` s after), the
// puppet's own blade (its weapon group, the hero sword's base / tip in its local Y -- the same model, the same numbers) is sampled each frame; the
// last `n` samples make a ribbon, older ones drawn narrower toward the tip and fainter, in the local trail's blue. FIRE: their `f` flag lights
// the same flame particles along it (`bflPut`) at the local rate.
const NBT = { n: 12, hold: .22, op: .6 };
const _nbA = new THREE.Vector3(), _nbB = new THREE.Vector3();
function netBlade(P, dt) { const W = P.weap.find(w => w.visible), HS = heroSword(); if (!W || !(WEAP.slots.find(q => q.key === P.k) || {}).blade) { if (P.trail) P.trail.m.visible = false; return; }
  W.updateWorldMatrix(true, false); W.localToWorld(_nbA.set(0, HS ? HS.base : BTRAIL.base, 0)); W.localToWorld(_nbB.set(0, HS ? HS.tip : BTRAIL.tip, 0));
  if (P.fire) { const n = BFL.rate * dt * (P.sw ? BFL.swing : 1); for (let i = 0; i < n || Math.random() < n - i; i++) { const u = 1 - Math.pow(1 - Math.random(), 1 + BFL.tipW * 2); bflPut(_nbA.x + (_nbB.x - _nbA.x) * u, _nbA.y + (_nbB.y - _nbA.y) * u, _nbA.z + (_nbB.z - _nbA.z) * u, 0, bflR(BFL.rise), 0, 1 + u * (BFL.tipK - 1), Math.random() < BFL.ember); if (i > 30) break; } }
  const T = P.trail || (P.trail = netTrailMake()); T.hold = P.sw ? NBT.hold : Math.max(0, (T.hold || 0) - dt);
  if (T.hold > 0) { T.pts.unshift([_nbA.x, _nbA.y, _nbA.z, _nbB.x, _nbB.y, _nbB.z]); if (T.pts.length > NBT.n) T.pts.length = NBT.n; } else if (T.pts.length) T.pts.pop();
  const pos = T.m.geometry.attributes.position, m = T.pts.length; T.m.visible = m > 1; if (m < 2) return;
  for (let i = 0; i < NBT.n; i++) { const q = T.pts[Math.min(i, m - 1)], k = Math.min(i, m - 1) / Math.max(1, m - 1), w = 1 - k * .85;     // older = narrower, pulled toward the tip
    pos.setXYZ(i * 2, q[3] + (q[0] - q[3]) * w, q[4] + (q[1] - q[4]) * w, q[5] + (q[2] - q[5]) * w); pos.setXYZ(i * 2 + 1, q[3], q[4], q[5]); }
  pos.needsUpdate = true; T.m.geometry.computeBoundingSphere(); T.m.material.opacity = NBT.op * Math.min(1, T.hold / NBT.hold + .3); }
function netTrailMake() { const n = NBT.n, g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3)); for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(BTRAIL.col[0], BTRAIL.col[1], BTRAIL.col[2]), transparent: true, opacity: NBT.op, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 60; scene.add(m); return { m, pts: [], hold: 0 }; }
function netHits() { const p = player; if (!NET.myId) return; const heavy = !!(p.slam || p.chargeGo), act = heavy || (p.melee && (p.meleeT || 0) > NETHIT.wind); if (act && !NET.wasAct) netSend({ type: 'event', e: 'sw' }); NET.wasAct = act; if (!act || p.koT > 0) return;
  const pts = []; if (rig.bones) for (const n of ['RightHand', 'LeftHand', 'RightFoot', 'LeftFoot']) { const b = rig.bones['mixamorig_' + n]; if (b) pts.push(b.getWorldPosition(new THREE.Vector3())); }
  const w = WEAP.worn[(slotNow() || {}).key]; if (w && w.muzzle && w.host) pts.push(muzzleWorld().clone());
  const now = performance.now();
  for (const id in NET.peers) { const P = NET.peers[id]; if (!P.root.visible || now - (P.hitT || 0) < NETHIT.cool * 1000) continue; const R = P.root.position;
    for (const q of pts) { if (q.y < R.y - .2 || q.y > R.y + NETHIT.tall || Math.hypot(q.x - R.x, q.z - R.z) > NETHIT.r) continue;
      P.hitT = now; const h = p.faceH;     /* the blow goes the way he swings (measured: the lunge carried him PAST them, so 'from me to them' pushed them back at him) */ netSend({ type: 'event', e: 'hit', to: id, h, heavy: heavy ? 1 : 0 });
      meleeHit(null, q.x, q.y, q.z, heavy ? 1.2 : .8); NET.hitsOut = (NET.hitsOut || 0) + 1; break; } } }
function netHurt(m) { const K = m.heavy ? NETHIT.heavy : NETHIT.swing, p = player; NET.hitsIn = (NET.hitsIn || 0) + 1; if (p.koT > 0) return;
  const vs = netVersus(), dmg = vs ? K.dmg : 0; playerHurt(dmg, m.h, K.push, K.up, K.stun, vs && p.hp - dmg <= 0 ? 1 : K.knock);
  if (vs && p.hp <= 0) { p.koT = DUELPIT.koT; p.hurtWait = 99; NET.deaths = (NET.deaths || 0) + 1; netSend({ type: 'event', e: 'ko', to: m.id }); duelBanner('KNOCKED OUT', '#ff5a3a'); } }
// m1855 (stage 4): VERSUS in the Duel Pit -- hits do damage (`NETHIT.*.dmg`), no regen there, at 0 he is KNOCKED OUT (the knock-down, `koT` s),
// then back on his feet at his own spawn, full health; the KO goes to the one who landed it (their score). Elsewhere online it stays no-damage.
function netVersus() { return !!(DUELZ.on && NET.on); }
function duelKoStep(dt) { const p = player; if (!(p.koT > 0)) return; p.koT -= dt; if (p.koT <= 0) { p.koT = 0; const S = DUELPIT.spawns[NET.slot % DUELPIT.spawns.length]; p.pos.set(S[0], S[1], S[2]); p.vel.set(0, 0, 0); p.hp = HEALTH.max; p.hurtWait = 0; p.knock = null; p.faceH = p.heading = Math.atan2(-S[0], -S[2]); duelBanner('', ''); } }
function duelBanner(t, c) { if (!NET.ban) { const d = NET.ban = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;top:28%;transform:translateX(-50%);font:900 34px/1 sans-serif;letter-spacing:.06em;text-shadow:0 3px 0 #000,0 0 18px #000;z-index:31;pointer-events:none;white-space:nowrap'; document.body.appendChild(d); }
  NET.ban.textContent = t; NET.ban.style.color = c; NET.ban.style.display = t ? 'block' : 'none'; clearTimeout(NET.banT); if (t) NET.banT = setTimeout(() => { if (NET.ban) NET.ban.style.display = 'none'; }, 1800); }
function netChip() { if (!NET.chip) { if (!NET.on) return; const d = NET.chip = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);font:600 12px/1.3 monospace;color:#5affe0;background:rgba(10,14,20,.7);padding:4px 9px;border-radius:6px;z-index:30;pointer-events:none'; document.body.appendChild(d); }
  const n = Object.keys(NET.peers).length, t = NET.on ? 'ONLINE ' + NET.room + '  ' + NET.st + '  ' + (n + 1) + ' here  rx ' + NET.rx + '/s' + (NET.hitsOut || NET.hitsIn ? '  hits ' + (NET.hitsOut || 0) + '>' + (NET.hitsIn || 0) + '<' : '') + (netVersus() ? '  KO ' + (NET.kos || 0) + ' : ' + (NET.deaths || 0) + '  HP ' + Math.round(player.hp) : '') + (NET.err ? '  ERR ' + NET.err : '') : '';
  NET.chip.style.display = t ? 'block' : 'none'; if (NET.chip.textContent !== t) NET.chip.textContent = t; }
// m1850 (pass 3): THE TIGHTROPE is a BEAM (the balance-beam system: lean, counter-push, fall) with its own height, length, a faster walk
// (`speed`), more wobble (`noiseK`), a SAG that follows him (`beamY`) and a slow SWAY that pushes him about mid-span. Drawn as a rope that
// takes the same shape: a V under his feet when he is on it, a shallow hang when he is not, swinging sideways with him.
const GROPE = { n: 40, slack: .35, list: [] };
function gymRopeMake(S) { const ax = Math.sin(S.yaw), az = Math.cos(S.yaw); const B = Object.assign({ g: new THREE.Group(), ax, az, nx: az, nz: -ax, boxes: [] }, S);
  const n = GROPE.n, pos = new Float32Array((n + 1) * 2 * 3 * 2), idx = []; for (let i = 0; i < n; i++) for (const o of [0, 2 * (n + 1)]) { const a = o + i * 2, b = a + 2; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xd8c08a, side: THREE.DoubleSide })); m.frustumCulled = false; B.g.add(m); B.mesh = m; scene.add(B.g);
  BEAM.list.push(B); GROPE.list.push(B); gymRopeStep(0); return B; }
function gymRopeStep(dt) { for (const B of GROPE.list) { const p = player, on = p.beam && p.beam.B === B, S = on ? p.beam : null, L = B.len, n = GROPE.n, P = B.mesh.geometry.attributes.position.array;
  const uP = S ? S.u : 0, d = S ? B.sag * beamLoad(B, uP) : 0, sw = S ? (S.sw || 0) : 0, w = .045;
  for (let i = 0; i <= n; i++) { const u = -L / 2 + L * i / n, t = 2 * u / L, hang = GROPE.slack * (1 - t * t);
    const v = S ? (u < uP ? (u + L / 2) / Math.max(.01, uP + L / 2) : (L / 2 - u) / Math.max(.01, L / 2 - uP)) : 0, y = B.h - .02 - hang * (S ? .3 : 1) - d * v, lat = sw * v;
    const x = B.x + B.ax * u + B.nx * lat, z = B.z + B.az * u + B.nz * lat, o1 = i * 6, o2 = (n + 1) * 6 + i * 6;
    P[o1] = x; P[o1 + 1] = y + w; P[o1 + 2] = z; P[o1 + 3] = x; P[o1 + 4] = y - w; P[o1 + 5] = z;     // a vertical strip
