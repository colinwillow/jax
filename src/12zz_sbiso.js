// ================================================================ A SANDBOX ON ITS OWN (SBISO, 00_core): what is left of the city under a floating sandbox
// 00 SBISO.list names the sandboxes that float; 01 / 10 build, stream and spawn no city for them. Here: (1) the hub's hand-made pieces (streets, the arrival
// platform, pads, the ground sheet) leave the scene at load, BEFORE the loader's warm-up, so they never compile or upload; (2) the ambient spawners + sector
// hives stay quiet; (3) sbIsoPlace(): the two sandboxes that waited for the loader to be GONE before they built (the drive lot, the road kit: Colin saw the
// city, then the camera flying up) are built under it. JAX.sbiso() = what was taken out. Nothing here runs in the normal game.
function sbIsoCity(o) {   /* is this top-level object a piece of the city's hub? (only asked while nothing of the sandbox stands below y 50) */
  if (!o || o.isLight || o === GFROOT || o === farG || o === nightG || o === launcher || mtnL.includes(o)) return false; const by = o.userData._by || '', nm = o.name || '';
  if (o === ground || o === SL.group || (SL.hubPads && SL.hubPads.includes(o)) || (PADI.ms && PADI.ms.includes(o)) || (PORTAL && (o === PORTAL.g || o === PORTAL.disc || o === PORTAL.ring)) || ORBS.some(q => q.g === o) || /^(street_|slm )/.test(nm)) return true;
  if (/^(hubPad|hubSump|arrMake|rbkBuild|addCrystals|addLamp)$/.test(by)) return true;
  if (/^hzn|sky|warm/i.test(nm) || !o.visible || !o.frustumCulled || !(o.isMesh || o.isGroup) || o.isSkinnedMesh) return false;
  let n = 0; o.traverse(q => { if (q.isMesh) n++; }); if (!n) return false; const B = new THREE.Box3().setFromObject(o); if (B.isEmpty()) return false;
  const x = (B.min.x + B.max.x) / 2, z = (B.min.z + B.max.z) / 2, d = Math.hypot(x, z); return d > 8 && d < 150 && B.max.x - B.min.x < 80 && B.max.z - B.min.z < 80 && B.min.y > -20 && B.max.y < 50; }
function sbIsoClear() { if (!SBISO.on) return; for (const o of scene.children.slice()) try { if (sbIsoCity(o)) { scene.remove(o); SBISO.gone.push(o.name || o.userData._by || o.type); } } catch (e) { SBISO.err = String(e && e.message || e); }
  for (const m of staticGroup.children.slice()) if (m.position.y < 50) staticGroup.remove(m);
  for (let i = STATIC.length - 1; i >= 0; i--) if (STATIC[i].max && STATIC[i].max.y < 50) { STATIC.splice(i, 1); SBISO.box++; } }   /* its colliders too: nobody stands down there */
function sbIsoPlace() { if (!SBISO.on) return; sbIsoClear();   /* (again: the arrival platform + the portal come in as files) */
  try { if (DRV.sb && !DRV.built) drvBuild(); else if (RD.sb && !RD.built) rdBuild('sb');
    if ((DRV.sb || RD.sb) && TRK.on && !TRK.built) { if (!TRK.root) tkModel(); TRK.built = true; } } catch (e) { SBISO.err = 'place ' + String(e && e.message || e); console.warn('[sbiso] place', e); } }   /* (TRK.built: their own ticks park it next frame, still covered) */
if (SBISO.on) { QUIET.r = 1e9; HIVE.built = 1; setTimeout(sbIsoClear, 0); }
setTimeout(() => { if (window.JAX) { window.JAX.sbiso = () => ({ on: SBISO.on, sb: SBISO.sb, gone: SBISO.gone.length, box: SBISO.box, err: SBISO.err, what: [...new Set(SBISO.gone)].slice(0, 40) });
    window.JAX.cityState = () => ({ iso: SBISO.on, chunks: chunks.size, cells: cells.size, golems: golems.length, robots: robots.length, kasas: kasas.length, wasps: wasps.length, flyers: flyers.length, barrels: barrels.length, lamps: LAMPS.length, crystals: CRYSTALS.length, gone: SBISO.gone.length, err: SBISO.err }); }
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SANDBOX ALONE: ' + (SBISO.want ? 'ON (a floating sandbox has no city under it)' : 'OFF (the city builds + streams under it, as before)') + (SBISO.sb && !SBISO.list.includes(SBISO.sb) ? ' -- this one stands in the city' : '') + ' -- next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SBISO.want = !SBISO.want; try { localStorage.setItem('jax.sbiso', SBISO.want ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
