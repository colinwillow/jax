// REFERENCE ONLY (not shipped, not loaded): ROBITS' cube / planet walking code, copied from colinwillow/robits index.html @ 7879512 on Dec 1 2026
// for CYANIDE's cube zone. His words: 'I fought this in ROBITS for 30-50 messages' -- this is where it converged. Line numbers = robits/index.html.

// ===== A. THE CUBE ARENA: rounded-shell SDF, gradient, surface walking with iterated re-snap (lines 45781-46000) =====
/*45781*/ function _cubeSDF(x,y,z){   // signed distance to the rounded interior shell (negative inside)
/*45782*/   if(window._platformArena) return -1e5;   // NO-CAGE platform level: there IS no shell. Report "infinitely deep inside" so NOTHING (bullets, barrels, knockback, thrown items, grabs) ever detects a wall to hit/bounce/wall-walk on — they fly off into the void like there's nothing there, which there isn't.
/*45783*/   const C=window._CUBE||_CUBE, hx=C.hx, hz=C.hz, h=C.h, r=Math.min(C.cham,hx*0.9,hz*0.9,h*0.45);
/*45784*/   const px=x, py=y-h*0.5, pz=z;
/*45785*/   const qx=Math.abs(px)-(hx-r), qy=Math.abs(py)-(h*0.5-r), qz=Math.abs(pz)-(hz-r);
/*45786*/   let d = Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0)) + Math.min(Math.max(qx,Math.max(qy,qz)),0) - r;
/*45787*/   // GOAL POCKETS: carve a recessed box out of each ±X wall so the ball + players pass through the perimeter INTO the goal.
/*45788*/   // Union of the interior with a pocket box (both use "negative = open space" -> union is min). Mirrored on |x| for both ends.
/*45789*/   if(window._GOAL_INSET!==false){
/*45790*/     const GHW=(window._GOAL_HW||360), GH=(window._GOAL_H||300), GDP=(window._GOAL_DEPTH||200), OV=(window._GOAL_OVERLAP||(r+60));
/*45791*/     const gcx=hx - OV*0.5 + GDP*0.5, gex=(GDP+OV)*0.5;   // pocket spans |x| in [hx-OV, hx+GDP]
/*45792*/     const bqx=Math.abs(Math.abs(x)-gcx)-gex, bqy=Math.abs(y-GH*0.5)-GH*0.5, bqz=Math.abs(z)-GHW;
/*45793*/     const pocket = Math.hypot(Math.max(bqx,0),Math.max(bqy,0),Math.max(bqz,0)) + Math.min(Math.max(bqx,Math.max(bqy,bqz)),0);
/*45794*/     d = Math.min(d, pocket);
/*45795*/   }
/*45796*/   return d;
/*45797*/ }
/*45798*/ function _cubeGrad(x,y,z,out){ if(!out)out=new THREE.Vector3(); const e=1.5, d=_cubeSDF(x,y,z); out.set(_cubeSDF(x+e,y,z)-d,_cubeSDF(x,y+e,z)-d,_cubeSDF(x,y,z+e)-d); if(out.lengthSq()<1e-9)out.set(0,-1,0); out.normalize(); return out; }   // outward normal (toward the nearest surface); self-allocates out if a caller forgot it
/*45799*/ // PLATFORM LEVEL: pull a SPAWN position inside the floor footprint (so power-ups / stations never float out over the void). Movement is
/*45800*/ // NOT clamped (you can walk off the edge) — this is only for placing things. Returns {x,z} clamped into the footprint minus a margin.
/*45801*/ window._platformClampXZ=function(x,z,margin){ const P=window._platformCol; if(!P||!window._platformArena)return {x,z}; const m=(margin!=null?margin:(window._PLATFORM_SPAWN_MARGIN||120));
/*45802*/   if(P.round){ const R=Math.max(20,P.hx-m), d=Math.hypot(x-P.x,z-P.z); if(d>R){ const s=R/d; return {x:P.x+(x-P.x)*s, z:P.z+(z-P.z)*s}; } return {x,z}; }   // pull inside the DISC
/*45803*/   const hx=Math.max(20,P.hx-m), hz=Math.max(20,P.hz-m); return {x:Math.max(-hx,Math.min(hx,x)), z:Math.max(-hz,Math.min(hz,z))}; };
/*45804*/ function _cubeClampXZ(nx,nz,yh,skin){   // HEIGHT-AWARE containment, computed PER-AXIS from the rounded-box geometry (the old radial version coupled X and Z, so a wide rectangular pitch let you reach the ends but not the sides). On the FLOOR (yh~0) each axis stops at its own chamfer/arc base; as you rise the shell opens out to the walls so you can climb + wall-run.
/*45805*/   if(window._platformArena)return null;   // NO-CAGE platform level: there are no walls to contain you — you can walk off the edge and fall (the _arenaVoid system rings you out)
/*45806*/   skin=(skin!=null?skin:14);
/*45807*/   const C=window._CUBE||_CUBE, hx=C.hx, hz=C.hz, h=C.h, r=Math.min(C.cham,hx*0.9,hz*0.9,h*0.45);
/*45808*/   const qy=Math.abs(yh - h*0.5) - (h*0.5 - r);                                   // how far into the top/bottom rounding this height sits (>0 near floor/ceiling)
/*45809*/   const horiz = qy>0 ? Math.sqrt(Math.max(0, r*r - qy*qy)) : r;                  // horizontal reach of the rounded edge at this height (0 at the very floor -> full r through the mid-band)
/*45810*/   let mx = Math.max(20,(hx - r) + horiz - skin), mz = Math.max(20,(hz - r) + horiz - skin);   // independent half-extents for X (ends) and Z (sides)
/*45811*/   // GOAL MOUTH: in the pocket region (|z|<goal width, y<goal height) let X reach the pocket back wall, and once past the
/*45812*/   // perimeter bound Z to the goal width (the pocket's side walls) so you're inside a recessed goal, not clipping through the wall.
/*45813*/   if(window._GOAL_INSET!==false){
/*45814*/     const GHW=(window._GOAL_HW||360), GH=(window._GOAL_H||300), GDP=(window._GOAL_DEPTH||200);
/*45815*/     if(Math.abs(nz) < GHW - skin && yh < GH){
/*45816*/       mx = hx + GDP - skin;
/*45817*/       if(Math.abs(nx) > (hx - r)) mz = Math.max(20, GHW - skin);
/*45818*/     }
/*45819*/   }
/*45820*/   let cx=nx, cz=nz, hit=false;
/*45821*/   if(cx> mx){cx= mx; hit=true;} else if(cx<-mx){cx=-mx; hit=true;}
/*45822*/   if(cz> mz){cz= mz; hit=true;} else if(cz<-mz){cz=-mz; hit=true;}
/*45823*/   return hit?{x:cx,z:cz}:null;
/*45824*/ }
/*45825*/ // DISLODGED — a 2nd jump in the air drops you off the surface; you fall under TRUE-world gravity to the floor, upright.
/*45826*/ function _cubeDislodgeFall(P,rawX,rawZ,dt){
/*45827*/   dt=Math.min(dt,0.033);
/*45828*/   P._glGrounded=false; P._inPlanetGravity=true; P._cwLeftByAir=true;   // left the wall through the AIR (jump/jet/dislodge) -> the wall->floor 180° cam flip must NOT fire on landing (that's only for WALKING the chamfer)
/*45829*/   P._cwDashT=0; P._wallDashRaw=null;                                   // left the surface -> drop any flip-drift so it can't resume (and override your stick) when you re-catch a wall
/*45830*/   const C=window._CUBE||_CUBE, RIDE=(window._CUBE_RIDE!=null?window._CUBE_RIDE:14);
/*45831*/   let v=new THREE.Vector3(P.vx||0,P.pvy||0,P.vz||0);
/*45832*/   v.y-=(window._CUBE_FALLG||820)*dt;               // world-down gravity (toned down from 1100 — boots free-flight was way heavier/floatier than the normal jetpack)
/*45833*/   if(P._jetting && P.boostFuel>0){                  // JETPACK in free flight -> push straight toward TRUE-world up
/*45834*/     v.y += (window._CUBE_JET_WORLD!=null?window._CUBE_JET_WORLD:1080)*dt;   // net +260/s² up (was +800 -> he rocketed up 5x faster than the normal jetpack)
/*45835*/     P.boostFuel=Math.max(0,P.boostFuel-(window._CUBE_JET_DRAIN||55)*dt); P._jetFlash=1;
/*45836*/     if(typeof ps!=='undefined'&&Math.random()<0.85){ ps._spawn(P.wx+rand(-3,3),P.py-6,P.wz+rand(-3,3), rand(-16,16),-rand(70,150),rand(-16,16), 0.7,0.6+rand(0.3),1,0.05+rand(0.03)); }
/*45837*/     if(window._jetThrust)window._jetThrust();
/*45838*/     if(P.boostFuel<=0){ P._jetting=false; if(typeof announce==='function')announce('NO FUEL','#ff4400'); }
/*45839*/   }
/*45840*/   if(P._jetSoundT>0)P._jetSoundT--;
/*45841*/   if(Math.hypot(rawX,rawZ)>0.05){
/*45842*/     const _cy=Math.cos(CAM.yaw||0), _sy=Math.sin(CAM.yaw||0);
/*45843*/     const sx=_cy*rawX - _sy*rawZ, sz=_sy*rawX + _cy*rawZ;          // recover the RAW screen stick (undo the CAM.yaw rotInput)
/*45844*/     const cr=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0); cr.y=0; if(cr.lengthSq()<1e-5)cr.set(1,0,0); cr.normalize();   // ACTUAL camera right
/*45845*/     const cf=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,2).multiplyScalar(-1); cf.y=0; if(cf.lengthSq()<1e-5)cf.set(0,0,1); cf.normalize();   // ACTUAL camera forward (flattened)
/*45846*/     const _as=(window._CUBE_AIRSTEER||400);   // gentler air push (was 650)
/*45847*/     v.x += (cr.x*sx + cf.x*(-sz))*_as*dt; v.z += (cr.z*sx + cf.z*(-sz))*_as*dt;   // screen-relative: up=away from camera, down=toward camera, left/right match the screen
/*45848*/   }   // air steer — relative to where the camera ACTUALLY looks, so pulling toward you moves him toward the camera
/*45849*/   // DRAG + CAPS so he doesn't keep floating forward faster and faster (there was no horizontal damping -> runaway drift)
/*45850*/   { const _dr=Math.pow((window._CUBE_AIR_DRAG!=null?window._CUBE_AIR_DRAG:0.35),dt); v.x*=_dr; v.z*=_dr;
/*45851*/     const _hs=Math.hypot(v.x,v.z), _hc=(window._CUBE_AIR_MAXH||420); if(_hs>_hc){ v.x=v.x/_hs*_hc; v.z=v.z/_hs*_hc; }
/*45852*/     const _uc=(window._CUBE_AIR_MAXUP||560); if(v.y>_uc)v.y=_uc; const _dc=(window._CUBE_AIR_MAXDN||760); if(v.y<-_dc)v.y=-_dc; }
/*45853*/   P.wx+=v.x*dt; P.py+=v.y*dt; P.wz+=v.z*dt;
/*45854*/   const hx=C.hx-RIDE, hz=C.hz-RIDE;                 // stay inside the walls while falling
/*45855*/   if(P.wx> hx){P.wx=hx;v.x=0;} if(P.wx<-hx){P.wx=-hx;v.x=0;}
/*45856*/   if(P.wz> hz){P.wz=hz;v.z=0;} if(P.wz<-hz){P.wz=-hz;v.z=0;}
/*45857*/   const _ceil=(C.h-RIDE); if(P.py> _ceil){ P.py=_ceil; if(v.y>0)v.y=0; }   // don't fly through the ceiling
/*45858*/   if(P._cwNoCatchT>0)P._cwNoCatchT-=dt;
/*45859*/   // ── CATCH: stick to a nearby surface when not jetting — but only if you're basically on it, drifting INTO it, or nearly stopped, so you can steer AWAY to escape ──
/*45860*/   if(!P._jetting && (P._cwNoCatchT||0)<=0){
/*45861*/     const _sd=_cubeSDF(P.wx,P.py,P.wz);
/*45862*/     const _catch=(window._CUBE_CATCH!=null?window._CUBE_CATCH:10);   // MAGNETIC BOOTS: small contact-only radius (was a big 30u field that sucked you onto walls). You now have to actually reach the surface to stick.
/*45863*/     if(_sd > -(RIDE+_catch)){
/*45864*/       _cubeGrad(P.wx,P.py,P.wz,_cwN);                       // outward normal (toward the surface)
/*45865*/       const _toward=v.x*_cwN.x+v.y*_cwN.y+v.z*_cwN.z;        // >0 = moving INTO the surface
/*45866*/       const _snug=_sd > -(RIDE+(window._CUBE_CATCH_SNUG||9));// basically touching it
/*45867*/       const _slow=Math.hypot(v.x,v.y,v.z) < (window._CUBE_CATCH_SLOW||80);
/*45868*/       if(_snug || _toward>0 || _slow){
/*45869*/         const _corr=_sd+RIDE; P.wx-=_cwN.x*_corr; P.py-=_cwN.y*_corr; P.wz-=_cwN.z*_corr;   // snap to ride height on that surface
/*45870*/         P._cwDislodge=false; P._glGrounded=true; P._cwAir=0; P.vx=0; P.pvy=0; P.vz=0; P._cubeUp=_cwN.clone().multiplyScalar(-1); P._cwGrabT=(window._CUBE_GRAB_EASE!=null?window._CUBE_GRAB_EASE:0.35);   // magnet-grab: ease the body's rotation onto the surface (render slerps gently while this counts down)
/*45871*/         if(typeof Audio!=='undefined')Audio.blip(170,0.13,'square',0.2,90); if(typeof ps!=='undefined')ps.ring(P.wx,P.wz,[0.4,1,0.85],8,64); if(typeof addTrauma==='function')addTrauma(0.07);
/*45872*/         return;
/*45873*/       }
/*45874*/     }
/*45875*/   }
/*45876*/   P.vx=v.x;P.pvy=v.y;P.vz=v.z; P._galSpeed=Math.hypot(v.x,v.z); P._cubeUp=new THREE.Vector3(0,1,0);
/*45877*/   if(typeof _gN!=='undefined') _gN.set(0,1,0);
/*45878*/   if(P.model){ P.model.visible=true; P.model.position.set(P.wx,P.py-RIDE,P.wz);
/*45879*/     let fwd=P._cwLastF?P._cwLastF.clone():new THREE.Vector3(0,0,1); fwd.y=0; if(fwd.lengthSq()<1e-4)fwd.set(0,0,1); fwd.normalize();
/*45880*/     const up=new THREE.Vector3(0,1,0), xA=new THREE.Vector3().crossVectors(up,fwd).normalize();
/*45881*/     P.model.quaternion.slerp(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA,up,fwd)),0.18);
/*45882*/   }
/*45883*/   _cubeCam(new THREE.Vector3(P.wx,P.py,P.wz),dt);
/*45884*/ }
/*45885*/ // Collider box — POSITION rides the hip bone (follows the body in every mode incl. wall-walk & flips), ROTATION = a quaternion.
/*45886*/ function _syncCollider(pl, quat){
/*45887*/   if(window._showCollider!==true || !pl.model){ if(pl._dbgBox)pl._dbgBox.visible=false; return; }
/*45888*/   const _mh=pl._modelH||60;
/*45889*/   if(!pl._dbgBox || pl._dbgBoxH!==_mh){
/*45890*/     if(pl._dbgBox){ scene.remove(pl._dbgBox); if(pl._dbgBox.geometry)pl._dbgBox.geometry.dispose(); }
/*45891*/     const H=window._COLLIDER_H||_mh, W=window._COLLIDER_W||H*(window._COLLIDER_WR||0.4), D=window._COLLIDER_D||H*(window._COLLIDER_DR||0.4);
/*45892*/     let _dbgGeo; try{ const _r=Math.min(W,D)/2, _l=Math.max(0.1, H-2*_r); _dbgGeo=new THREE.WireframeGeometry(new THREE.CapsuleGeometry(_r,_l,4,12)); }catch(_){ _dbgGeo=new THREE.EdgesGeometry(new THREE.BoxGeometry(W,H,D)); }   // capsule viz (the body deflects like a capsule); falls back to a box if CapsuleGeometry is unavailable
/*45893*/     pl._dbgBox=new THREE.LineSegments(_dbgGeo, new THREE.LineBasicMaterial({color:0x00ff88,depthTest:false,transparent:true,opacity:0.8}));
/*45894*/     pl._dbgBox.renderOrder=998; pl._dbgBox.frustumCulled=false; pl._dbgBoxH=_mh; try{scene.add(pl._dbgBox);}catch(_){}
/*45895*/   }
/*45896*/   pl._dbgBox.visible=true;
/*45897*/   if(pl._hipBone===undefined){ pl._hipBone=null; try{ pl.model.traverse(o=>{ if(!pl._hipBone && o.isBone && /Hips$/i.test(o.name||'')) pl._hipBone=o; }); }catch(_){} }
/*45898*/   if(pl._hipBone){
/*45899*/     pl._hipBone.getWorldPosition(pl._dbgBox.position);
/*45900*/     if(window._COLLIDER_USE_HIP!==false){
/*45901*/       pl._hipBone.getWorldQuaternion(pl._dbgBox.quaternion);   // baked-animation hip rotation (e.g. the jump flip) drives the box
/*45902*/       const o=window._COLLIDER_HIP_OFF;                        // optional [rx,ry,rz] degrees to correct the bind-pose tilt
/*45903*/       if(o){ pl._dbgBox.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(o[0]*Math.PI/180,o[1]*Math.PI/180,o[2]*Math.PI/180))); }
/*45904*/     } else { pl._dbgBox.quaternion.copy(quat||pl.model.quaternion); }
/*45905*/   } else {
/*45906*/     pl._dbgBox.position.set(pl.wx, (9+pl.py)+(pl._flipPivotY||_mh*0.5), pl.wz);
/*45907*/     pl._dbgBox.quaternion.copy(quat||pl.model.quaternion);
/*45908*/   }
/*45909*/ }
/*45910*/ const _cwN=new THREE.Vector3();
/*45911*/ function _cubeWalkMove(P,rawX,rawZ,dt){
/*45912*/   dt=Math.min(dt,0.033);
/*45913*/   P._inPlanetGravity=true; P._cwSetGrav=true; P._onPlatform=false;
/*45914*/   if(P._cwDislodge){ return _cubeDislodgeFall(P,rawX,rawZ,dt); }   // dropped off a wall/ceiling -> fall to the floor
/*45915*/   _cubeGrad(P.wx,P.py,P.wz,_cwN);                 // outward (toward wall)
/*45916*/   let N=_cwN.clone().multiplyScalar(-1);          // UP = into the room (toward centre)
/*45917*/   const RIDE=(window._CUBE_RIDE!=null?window._CUBE_RIDE:14);
/*45918*/   const ACC=(window._CUBE_ACC||950), MAXS=(window._CUBE_MAXS||340), GRAV=(window._CUBE_GRAV||720);
/*45919*/   // ── INPUT. The incoming rawX/rawZ are ALREADY camera-transformed (rotInput applied CAM.yaw). UNDO that to recover the raw screen
/*45920*/   //    stick, so the surface basis below (which re-applies the camera) doesn't double-rotate when you spin the camera. ──
/*45921*/   const _cy=Math.cos(CAM.yaw), _sy=Math.sin(CAM.yaw);
/*45922*/   const sx=_cy*rawX - _sy*rawZ, sz=_sy*rawX + _cy*rawZ;     // raw screen stick (x = screen-right, z = screen-down)
/*45923*/   const inMag=Math.hypot(sx,sz); let tanDir=null;
/*45924*/   // surface basis (computed ALWAYS — a flick-dash needs it even when there's no live stick input)
/*45925*/   const cr = (window._ballCam || (player&&player._cubeCamAuth))
/*45926*/     ? new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0)             // BALL/WALL cam: actual camera right (authoritative — not driven by CAM.yaw)
/*45927*/     : new THREE.Vector3(_cy,0,-_sy);                                            // FLOOR (normal cam): screen-right from CAM.yaw
/*45928*/   let prr=cr.addScaledVector(N,-cr.dot(N));                                     // right projected onto the surface plane
/*45929*/   if(prr.lengthSq()<1e-5){ prr.crossVectors(N, P._cwLastTN||new THREE.Vector3(0,0,1)); }
/*45930*/   prr.normalize();
/*45931*/   let pf;
/*45932*/   { const _cu=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1); _cu.addScaledVector(N,-_cu.dot(N));   // camera-UP projected onto the surface = "up on screen" -> stick-up runs up the wall, and it EASES as the camera flips (no snap-reversal on the ground->wall transition)
/*45933*/     if((player&&(player._cubeCamAuth||window._ballCam)) && _cu.lengthSq()>0.04){ pf=_cu.normalize(); }
/*45934*/     else if(player&&player._cubeCamAuth){ pf=new THREE.Vector3(0,1,0); pf.addScaledVector(N,-pf.dot(N));   // camera-up collapsed (cam swung overhead on the wall->floor arc) -> anchor "up" to WORLD-up projected on the surface (= up the wall toward the ceiling). camera-INDEPENDENT, so the surface "down" stays toward the floor and the character can't spin around as the cam swings/flips
/*45935*/       if(pf.lengthSq()<0.02){ pf=new THREE.Vector3().crossVectors(N,prr); } pf.normalize(); }
/*45936*/     else { pf=new THREE.Vector3().crossVectors(N,prr); if(pf.lengthSq()<1e-5){ pf.copy(P._cwLastTN||new THREE.Vector3(0,0,1)); pf.addScaledVector(N,-pf.dot(N)); } pf.normalize(); } }   // floor (or degenerate): forward = N × right
/*45937*/   if(inMag>0.05){
/*45938*/     tanDir=pf.clone().multiplyScalar(-sz).addScaledVector(prr,sx);
/*45939*/     if(tanDir.lengthSq()>1e-4){ tanDir.normalize(); P._cwLastTN=pf.clone(); } else tanDir=null;
/*45940*/   }
/*45941*/   // ── CUBE DASH (left-stick flick) — a timed velocity burst along the surface in the flicked screen direction ──
/*45942*/   let dashDir=null;
/*45943*/   if((P._cwDashT||0)>0){
/*45944*/     P._cwDashT-=dt;                                                              // ALWAYS count down -> the flip-drift can never get stuck "on" and override your stick forever
/*45945*/     if(P._wallDashRaw && P._cwDashT>0){
/*45946*/       const dsx=P._wallDashRaw[0], dsy=P._wallDashRaw[1], dm=Math.hypot(dsx,dsy)||1;
/*45947*/       dashDir=prr.clone().multiplyScalar(dsx/dm).addScaledVector(pf, -(dsy/dm));   // screen-right -> prr, screen-up (-dsy) -> forward pf
/*45948*/       if(dashDir.lengthSq()>1e-4){ dashDir.normalize(); } else dashDir=null;
/*45949*/     }
/*45950*/     if(P._cwDashT<=0){ P._cwDashT=0; P._wallDashRaw=null; }                       // expired -> clear the flick so nothing lingers into the next step
/*45951*/   }
/*45952*/   let v=new THREE.Vector3(P.vx||0,P.pvy||0,P.vz||0);
/*45953*/   const grounded=(P._cwAir||0)<=0;
/*45954*/   // ── JUMP. On the FLOOR -> normal up-jump (arcs back down). On a WALL/CEILING -> magnetic release: kick off the surface and FALL to the floor (no wall-gravity arcing you back). ──
/*45955*/   if(grounded && P._jumpTapped){ P._jumpTapped=false;
/*45956*/     if(N.y > (window._CUBE_FLOORJUMP_NY!=null?window._CUBE_FLOORJUMP_NY:0.6)){
/*45957*/       v.addScaledVector(N,(window._CUBE_JUMP||300)); P._cwAir=(window._CUBE_AIRT||0.85); if(typeof Audio!=='undefined')Audio.blip(300,0.3,'sine',0.12,500);
/*45958*/     } else {
/*45959*/       v.addScaledVector(N,(window._CUBE_WALLJUMP_KICK||150)); P._cwDislodge=true; P._cwAir=0; P._cwNoCatchT=(window._CUBE_NOCATCH!=null?window._CUBE_NOCATCH:0.35); P.vx=v.x; P.pvy=v.y; P.vz=v.z;   // brief no-catch window so the magnets don't instantly re-grab the wall you just left
/*45960*/       if(typeof Audio!=='undefined')Audio.blip(220,0.18,'sawtooth',0.14,120);
/*45961*/       return _cubeDislodgeFall(P,rawX,rawZ,dt);   // release the magnets -> world-down fall to the floor
/*45962*/     }
/*45963*/   }
/*45964*/   if(P._jetting && P.boostFuel>0){ P._cwAir=0; P._cwDislodge=true; if(typeof Audio!=='undefined')Audio.blip(240,0.14,'sawtooth',0.12,120); return _cubeDislodgeFall(P,rawX,rawZ,dt); }   // JETPACK -> break off the surface into FREE FLIGHT; thrust is toward TRUE-world up (handled in the fall controller), not "off the wall"
/*45965*/   if((P._cwAir||0)>0){                              // ── AIRBORNE ──
/*45966*/     if(P._jumpTapped){ P._jumpTapped=false; P._cwAir=0; P._cwDislodge=true; P._cwNoCatchT=(window._CUBE_NOCATCH!=null?window._CUBE_NOCATCH:0.35); if(typeof Audio!=='undefined')Audio.blip(200,0.18,'sawtooth',0.16,90); return _cubeDislodgeFall(P,rawX,rawZ,dt); }   // 2nd jump mid-air -> dislodge, fall to the floor
/*45967*/     P._cwAir-=dt; P._glGrounded=false;
/*45968*/     v.addScaledVector(N,-GRAV*dt);                  // gravity toward the wall
/*45969*/     if(P._jetSoundT>0)P._jetSoundT--;
/*45970*/     if(tanDir) v.addScaledVector(tanDir,320*Math.min(1,inMag)*dt);
/*45971*/     if(v.length()>920) v.setLength(920);
/*45972*/     P.wx+=v.x*dt; P.py+=v.y*dt; P.wz+=v.z*dt;
/*45973*/     const d=_cubeSDF(P.wx,P.py,P.wz);
/*45974*/     if(!P._jetting && d>=-RIDE && v.dot(_cwN)>=0){ P._cwAir=0; }   // descended back to ride height -> land (don't land while jetting)
/*45975*/     else { P.vx=v.x;P.pvy=v.y;P.vz=v.z; P._galSpeed=v.length(); P._cubeUp=N.clone(); _cubeWalkRender(P,N,tanDir,dt,false); return; }
/*45976*/   }
/*45977*/   // ── GROUNDED: DIRECT movement (no momentum/coast for now) — velocity = input dir × speed, hard stop on release ──
/*45978*/   P._glGrounded=true;
/*45979*/   P.boostFuel=Math.min(P.boostMax||100, (P.boostFuel||0)+(window._CUBE_JET_RECHARGE||40)*dt);   // refill jet fuel while standing on a surface
/*45980*/   const TOP=(window._CUBE_MAXS||300)*(window._SPEED_SCALE||0.6);   // cube floor/wall walk speed — now honours the global speed scale (was bypassing it, which is why 75% felt unchanged in the cube)
/*45981*/   if(dashDir){ v.copy(dashDir).multiplyScalar(P._cwDashSpd||(window._CUBE_DASH_SPD||820)); P._cwDashing=true; }   // gentle flip drift (or legacy dash speed if _cwDashSpd unset)
/*45982*/   else if(tanDir){ v.copy(tanDir).multiplyScalar(TOP*Math.min(1,inMag)); P._cwDashing=false; }   // move straight in the input direction
/*45983*/   else { v.set(0,0,0); P._cwDashing=false; }                            // release -> stop
/*45984*/   P.wx+=v.x*dt; P.py+=v.y*dt; P.wz+=v.z*dt;
/*45985*/   // RE-SNAP to ride height — MULTIPLE Newton steps (was ONE). One step doesn't converge on the tightly-curved corner
/*45986*/   // chamfers, so the player drifted off the surface and STUCK on the curve rounding wall->wall. Iterating rounds the edge
/*45987*/   // smoothly onto the next wall (matches the spider's multi-step cube crawl). window._CUBE_RESNAP_ITERS to tune.
/*45988*/   for(let _it=0;_it<(window._CUBE_RESNAP_ITERS||4);_it++){ _cubeGrad(P.wx,P.py,P.wz,_cwN); const _corr=_cubeSDF(P.wx,P.py,P.wz)+RIDE; P.wx-=_cwN.x*_corr; P.py-=_cwN.y*_corr; P.wz-=_cwN.z*_corr; if(Math.abs(_corr)<(window._CUBE_RESNAP_EPS||0.4))break; }
/*45989*/   N=_cwN.clone().multiplyScalar(-1);
/*45990*/   { const _vn=v.dot(_cwN); if(Math.abs(_vn)>1e-4) v.addScaledVector(_cwN,-_vn); }   // keep the velocity tangent to the (now-rotated) surface so the momentum reads AROUND the corner, not into it
/*45991*/   if(N.y < (window._CUBE_WALK_NY||0.7)) P._cwLeftByAir=false;   // grounded & walking on a wall/upper-chamfer -> this is a WALK exit (flip enabled); only a dislodge-fall keeps the air flag set onto the floor
/*45992*/   P.vx=v.x;P.pvy=v.y;P.vz=v.z; P._galSpeed=v.length(); P._cubeUp=N.clone(); window._cwSpeed=Math.round(v.length());
/*45993*/   _cubeWalkRender(P,N,tanDir,dt,grounded);
/*45994*/ }
/*45995*/ // ── ROCKET-LEAGUE MOMENTUM DRIVE (no boots) — carry speed into the chamfer and you round the arc + drive up the wall; run out of speed on a wall and gravity peels you off into a fall. Reuses the boots surface-follow (re-snap to ride height = the climb) + _cubeWalkRender (wall cam/orientation), but with WORLD gravity (tangential) instead of magnetic. ──
/*45996*/ const _cwNm=new THREE.Vector3();
/*45997*/ function _cubeMomentumOn(P){ return GS.zone===-19 && P && P._driveActive && !(P._hasBoots&&P._bootsEquipped) && !P._ballActive && P.alive!==false; }
/*45998*/ function _driveDetach(P){ P._driveActive=false; P._inPlanetGravity=false; P._cwSetGrav=false; P._cwDislodge=false; P._glGrounded=false;   // hand back to normal physics: world velocity is preserved; containment + gravity carry the fall to the floor
/*45999*/   if(window._DRIVE_CAM_EASE!==false && typeof _camFxBegin==='function') _camFxBegin();   // freeze the current (drive) cam pose and EASE into the normal chase cam over _CAM_BLEND_DUR — kills the one-frame pose pop that read as a "lip" when the ride hands back to walking
/*46000*/   if(P._driveWallAnim){ P._driveWallAnim=false; if(typeof _wallRunPose==='function')_wallRunPose(false); }   // hand the wall-run clip back to the locomotion selector

// ===== B. PLATFORM / SLAB WALKING: sampler, recover, attached state, edge wrap, direction lock, ledge-ahead (lines 46186-46445) =====
/*46186*/ function _platSurfSample(px,py,pz,soi,prevN){
/*46187*/   const cols=window._arenaAssetCols; if(!cols||!cols.length) return null;
/*46188*/   let col=null; for(const c of cols){ if(c&&c._asset==='platform_02.glb'){ col=c; break; } } if(!col) return null;
/*46189*/   const surf=col._meshes; if(!surf||!surf.length) return null;   // raycast the walkable collider mesh (proven to hit), not the fill
/*46190*/   if(Math.abs(px-col.x)>col.hw+soi||Math.abs(pz-col.z)>col.hd+soi) return null;
/*46191*/   const _vtop=(col._curTop!=null?col._curTop:(col.top!=null?col.top:99999)), _vbot=(col._curBottom!=null?col._curBottom:(col.bottom!=null?col.bottom:0));   // LIVE bounds from the bake loop — the deck BOBS, so the spawn-time box is wrong most of the time (riding high, the stale reject killed every sample near the lip = the side->top block)
/*46192*/   if(py < _vbot-soi-40 || py > _vtop+soi+40) return null;   // cheap VERTICAL reject -> no raycast when far below/above the deck (e.g. standing on the floor under its huge footprint) — this was the boots-near-platform framerate crash
/*46193*/   if(!window._pwRay){ window._pwRay=new THREE.Raycaster(); window._pwO=new THREE.Vector3(); window._pwD=new THREE.Vector3(); }
/*46194*/   const rc=window._pwRay, sm=col._skin||surf[0], BO=(window._PLAT_WALK_BACK||16);
/*46195*/   if(col._wind==null){   // CALIBRATE the winding sign ONCE: the deck TOP face outward normal must be +Y. Cast straight down onto the deck centre from well above; the sign that makes that face point up is the outward sign for the whole mesh (winding is consistent + constant under the up/down animation).
/*46196*/     try{ window._pwD.set(0,-1,0); rc.set(window._pwO.set(col.x,(col.top!=null?col.top:py)+400,col.z),window._pwD); rc.far=3000;
/*46197*/       const ch=rc.intersectObjects(surf,false);
/*46198*/       if(ch.length && ch[0].face){ const chf=ch[0].face; let wny=(chf.normal?chf.normal.y:1);
/*46199*/         if(sm && sm.isSkinnedMesh && typeof _skinnedVertexWorld==='function'){ const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(); _skinnedVertexWorld(sm,chf.a,A); _skinnedVertexWorld(sm,chf.b,B); _skinnedVertexWorld(sm,chf.c,C); wny=C.sub(A).cross(B.sub(A)).y; }   // (C-A)×(B-A).y — same formula _try uses
/*46200*/         col._wind=(wny>=0?1:-1); }
/*46201*/     }catch(_){ }
/*46202*/   }
/*46203*/   const _try=(ux,uy,uz)=>{ window._pwD.set(ux,uy,uz); rc.set(window._pwO.set(px-ux*BO,py-uy*BO,pz-uz*BO),window._pwD); rc.far=soi+BO;
/*46204*/     const hits=rc.intersectObjects(surf,false); if(!hits.length) return null; const h=hits[0], eff=h.distance-BO, hf=h.face;
/*46205*/     // TRUE WORLD normal from the SKINNED triangle (bind-pose face.normal is wrong on an animated mesh -> that was the "rotation halfway into the object")
/*46206*/     let nx=0,ny=1,nz=0, ccx=h.point.x, ccz=h.point.z;
/*46207*/     if(hf && sm && sm.isSkinnedMesh && typeof _skinnedVertexWorld==='function'){
/*46208*/       if(!window._pnA){ window._pnA=new THREE.Vector3(); window._pnB=new THREE.Vector3(); window._pnC=new THREE.Vector3(); window._pnN=new THREE.Vector3(); window._pnE=new THREE.Vector3(); }
/*46209*/       _skinnedVertexWorld(sm,hf.a,window._pnA); _skinnedVertexWorld(sm,hf.b,window._pnB); _skinnedVertexWorld(sm,hf.c,window._pnC);
/*46210*/       window._pnE.subVectors(window._pnB,window._pnA); window._pnN.subVectors(window._pnC,window._pnA).cross(window._pnE);   // (C-A) × (B-A)
/*46211*/       if(window._pnN.lengthSq()>1e-9){ window._pnN.normalize(); nx=window._pnN.x; ny=window._pnN.y; nz=window._pnN.z; }
/*46212*/       ccx=(window._pnA.x+window._pnB.x+window._pnC.x)/3; ccz=(window._pnA.z+window._pnB.z+window._pnC.z)/3;   // skinned face centroid -> horizontal carry
/*46213*/     } else if(hf && hf.normal){ nx=hf.normal.x; ny=hf.normal.y; nz=hf.normal.z; const nl=Math.hypot(nx,ny,nz)||1; nx/=nl; ny/=nl; nz/=nl; }
/*46214*/     // OUTWARD normal via the calibrated winding SIGN (col._wind). Winding is CONSTANT as the deck animates up/down, so this gives a correct outward normal on EVERY face with no stale slab-centre (the animating centre is exactly what inverted the top). Fallback (uncalibrated): orient away from the slab centre.
/*46215*/     if(col._wind){ nx*=col._wind; ny*=col._wind; nz*=col._wind; }
/*46216*/     else { const _cty=(col.top!=null&&col.bottom!=null)?(col.top+col.bottom)*0.5:py; if(nx*(h.point.x-col.x)+ny*(h.point.y-_cty)+nz*(h.point.z-col.z)<0){ nx=-nx; ny=-ny; nz=-nz; } }
/*46217*/     const _fdot=(px-h.point.x)*nx+(py-h.point.y)*ny+(pz-h.point.z)*nz;   // where is the player relative to this OUTWARD face?
/*46218*/     if(_fdot < (window._PLAT_FRONT_EPS!=null?window._PLAT_FRONT_EPS:-6)) return null;   // player is BEHIND the face -> that would be INSIDE the solid -> not a valid surface (this is what disambiguates top vs underside on a thin slab: on top you're in front of the up-face and behind the down-face, so only the top is valid)
/*46219*/     return { px:h.point.x, py:h.point.y, pz:h.point.z, nx, ny, nz, dist:Math.max(0,eff), fi:h.faceIndex, ccx, ccz };
/*46220*/   };
/*46221*/   // PRIMARY: lock to the surface you're ALREADY on (cast INTO it) for continuity — no frame-to-frame face flip.
/*46222*/   if(prevN){ const r=_try(-prevN.x,-prevN.y,-prevN.z); if(r && r.dist<=soi) return r; }
/*46223*/   // Otherwise pick the NEAREST face across all 6 axes. (Was "straight-DOWN first", which on a thin slab grabbed the far UNDERSIDE below you instead of the near SIDE beside you the instant you stepped off the top edge — that's why it favoured the bottom and skipped the side.)
/*46224*/   let best=null,bestD=soi; for(const a of _PW_AXES){ const dl=Math.hypot(a[0],a[1],a[2])||1; const r=_try(a[0]/dl,a[1]/dl,a[2]/dl); if(r && r.dist<bestD){ best=r; bestD=r.dist; } }
/*46225*/   return best;
/*46226*/ }
/*46227*/ window._platSurfSample=_platSurfSample;
/*46228*/ function _platFaceCentroid(fi,out){   // CURRENT world centroid of proxy triangle fi — read from the freshly-baked proxy positions, so the face you stood on LAST frame can still be tracked THIS frame even after you've crossed onto a different face (that's what lets the carry survive seams/triangle crossings)
/*46229*/   if(fi==null||fi<0) return null;
/*46230*/   const cols=window._arenaAssetCols; if(!cols) return null;
/*46231*/   let col=null; for(const c of cols){ if(c&&c._asset==='platform_02.glb'){ col=c; break; } } if(!col) return null;
/*46232*/   const m=col._meshes&&col._meshes[0]; if(!m||!m.geometry) return null;
/*46233*/   const g=m.geometry, pos=g.attributes.position, idx=g.index; if(!pos) return null;
/*46234*/   let ia,ib,ic; if(idx){ const b=fi*3; if(b+2>=idx.count) return null; ia=idx.getX(b); ib=idx.getX(b+1); ic=idx.getX(b+2); } else { ia=fi*3; ib=ia+1; ic=ia+2; if(ic>=pos.count) return null; }
/*46235*/   out=out||{}; out.x=(pos.getX(ia)+pos.getX(ib)+pos.getX(ic))/3; out.y=(pos.getY(ia)+pos.getY(ib)+pos.getY(ic))/3; out.z=(pos.getZ(ia)+pos.getZ(ib)+pos.getZ(ic))/3;
/*46236*/   return out;
/*46237*/ }
/*46238*/ window._platFaceCentroid=_platFaceCentroid;
/*46239*/ function _platRecover(P,T){   // NEVER-FALL recovery: when every normal sample misses (mid-corner, mesh animating), cast from the player TOWARD the slab — the last face you rode at its CURRENT baked position, else the deck bounds centre. MOVEMENT-AWARE: with a held direction T the aim is biased AHEAD along T, so the fallback RATCHETS you around the corner instead of rubber-banding you back to the old face (holding up at the lip used to pin at steady 'recover': the cast aimed at the face BELOW and pulled you back down exactly as fast as you climbed).
/*46240*/   let tx=null,ty,tz;
/*46241*/   if(P._pwFace>=0 && typeof _platFaceCentroid==='function'){ const c=_platFaceCentroid(P._pwFace, window._pwRC||(window._pwRC={})); if(c){ tx=c.x; ty=c.y; tz=c.z; } }
/*46242*/   if(tx==null){ const cols=window._arenaAssetCols; let col=null; if(cols)for(const c of cols){ if(c&&c._asset==='platform_02.glb'){ col=c; break; } } if(!col) return null; tx=col.x; ty=((col.top!=null&&col.bottom!=null)?(col.top+col.bottom)*0.5:P.py); tz=col.z; }
/*46243*/   if(T){ const _ra=(window._PLAT_RECOVER_AHEAD||44); tx+=T.x*_ra; ty+=T.y*_ra; tz+=T.z*_ra; }   // pull the aim ahead of the climb -> each recover hit lands FARTHER around the corner, not anchored below you
/*46244*/   let dx=tx-P.wx, dy=ty-P.py, dz=tz-P.wz; const l=Math.hypot(dx,dy,dz); if(l<1e-3) return null;
/*46245*/   return _platSurfSample(P.wx,P.py,P.wz,(window._PLAT_RECOVER_SOI||170),new THREE.Vector3(-dx/l,-dy/l,-dz/l));   // prevN=-dir -> the sampler's primary ray casts +dir = toward the slab
/*46246*/ }
/*46247*/ window._platRecover=_platRecover;
/*46248*/ function _platWalkOn(P){
/*46249*/   // DISQUALIFIERS -> if you were side-walking (had the magnets) when one of these fires (boots taken off, stunned, launched, feature toggled off), DETACH CLEANLY: drop back to normal gravity + ease the camera, instead of freezing stuck to the face (the "unequip mid-side-walk and you can't move" bug).
/*46250*/   const _disq=(window._PLAT_WALK_MAGNETIC===false) || (window._PLAT_WALK===false) || !(GS.zone===-19 && P && P._hasBoots && P._bootsEquipped) || (P&&(P._launched||(P._kbStun||0)>0));
/*46251*/   if(_disq){ if(P && (P._platUp||P._platCamOwn||P._crestBlend)){ if(typeof _camFxBegin==='function')_camFxBegin(); P._platUp=null; P._platSample=null; P._extEye=null; P._platCamOwn=false; P._crestBlend=null; P._inPlanetGravity=false; P._cwSetGrav=false; } return false; }
/*46252*/   if(P._crestBlend) return true;   // a crest-blend is in flight (rolling side->top) -> keep _platWalkMove running so it can finish the roll
/*46253*/   if(typeof _platTopWalk==='function' && _platTopWalk(P)) return false;   // on the top -> normal walking owns it (the hook clears our state + eases the cam)
/*46254*/   if((P._cwNoCatchT||0)>0){ P._cwNoCatchT=Math.max(0,P._cwNoCatchT-0.016); P._platUp=null; P._platSample=null; return false; }   // brief window after a jump-off so the magnets don't instantly re-grab
/*46255*/   if(P._platUp) return true;   // ATTACHED IS A STATE, not a ray result: magnetic boots NEVER drop you on a missed sample (that grace-expiry mid-corner is exactly why the upward seams kept dying). You are always one of TOP/SIDE/UNDER; _platWalkMove re-finds the surface every frame (fresh sample -> edge wrap -> recover-cast toward the slab). ONLY jump (above) or the disqualifiers release the magnets.
/*46256*/   const _recentTop=(P._onTopT && typeof performance!=='undefined' && (performance.now()-P._onTopT) < (window._PLAT_BRIDGE_MS||200));   // just stepped off the top
/*46257*/   const _soi = _recentTop ? (window._PLAT_BRIDGE_SOI||90) : (window._PLAT_WALK_SOI||34);   // BRIDGE: widen the reach for a moment after leaving the top so a FAST wrap catches the (thin) side/underside across the gap
/*46258*/   const s=_platSurfSample(P.wx,P.py,P.wz,_soi,null);   // FIRST catch only on CONTACT (short range so it never grabs mid-air)
/*46259*/   if(s){
/*46260*/     if(s.ny > (window._PLAT_MAG_MAXNY||0.45) || (window._PLAT_UNDER===false && s.ny < -(window._PLAT_MAG_UNDER||0.35))){ P._platSample=null; P._platUp=null; P._extEye=null; P._platCamOwn=false; return false; }   // up-ISH = top/ground (top-walk/normal owns it). Down-ISH = UNDERSIDE, now safe: the outward-normal + front-face gate in _platSurfSample stops the thin-slab top/bottom confusion. Disable with window._PLAT_UNDER=false.
/*46261*/     P._platSample=s; P._platGrace=(window._PLAT_WALK_GRACE||0.2); return true; }
/*46262*/   // EDGE-CATCH: ran off the TOP edge (recently top-walking, NOT rising = not a jump) -> cast INWARD toward the deck centre to grab the side face you just overran, so you roll onto the side instead of falling off. Jump still frees you (magnetic model), so it isn't over-sticky. Toggle: _PLAT_EDGE_CATCH=false.
/*46263*/   if(!s && window._PLAT_EDGE_CATCH!==false && P._onTopT && typeof performance!=='undefined' && (performance.now()-P._onTopT)<(window._PLAT_EDGE_MS||320) && Math.max(P.vy||0,P.pvy||0)<(window._PLAT_EDGE_MAXVY||60)){
/*46264*/     let _col=null; const _cols=window._arenaAssetCols; if(_cols)for(const c of _cols){ if(c&&c._asset==='platform_02.glb'){ _col=c; break; } }
/*46265*/     const dcx=_col?_col.x:(window._platDeform?window._platDeform.cx:0), dcz=_col?_col.z:(window._platDeform?window._platDeform.cz:0);
/*46266*/     let ox=P.wx-dcx, oz=P.wz-dcz; const ol=Math.hypot(ox,oz);
/*46267*/     if(ol>1){ ox/=ol; oz/=ol;
/*46268*/       const es=_platSurfSample(P.wx,P.py,P.wz,(window._PLAT_EDGE_SOI||54),new THREE.Vector3(ox,0,oz));   // prevN=outward -> primary ray casts INWARD (toward the deck centre) = into the side face you just ran over
/*46269*/       const _underOK=(window._PLAT_UNDER!==false);
/*46270*/       if(es && es.ny<=(window._PLAT_MAG_MAXNY||0.45) && (es.ny>=-(window._PLAT_MAG_UNDER||0.35) || _underOK)){ P._platSample=es; P._platGrace=(window._PLAT_WALK_GRACE||0.2); P._onTopT=0; return true; }   // grab the side OR (thin slab) wrap straight onto the underside — either way, don't drop to AIR
/*46271*/     }
/*46272*/   }
/*46273*/   if(P._platUp && (P._platGrace||0)>0){ P._platGrace=Math.max(0,P._platGrace-0.016); return true; }   // COYOTE: a single missed ray on the moving mesh shouldn't drop you -> hold the magnets briefly (kills the fall-through/re-grab flicker)
/*46274*/   P._platSample=null; P._platUp=null; P._extEye=null; P._platCamOwn=false; return false;
/*46275*/ }
/*46276*/ window._platWalkOn=_platWalkOn;
/*46277*/ function _platWalkMove(P,rawX,rawZ,dt){
/*46278*/   dt=Math.min(dt,0.033);
/*46279*/   // ── CREST BLEND: smoothly ROLL from the side up onto the deck — ease position (side -> deck) AND the up-vector (side normal -> world-up) over a short window, orienting the body via the same render slerp, then hand to normal top-walk. Removes the side->top orientation "pop".
/*46280*/   if(P._crestBlend){
/*46281*/     const cb=P._crestBlend; cb.t=Math.min(1, cb.t+dt/(window._PLAT_CREST_DUR||0.22));
/*46282*/     const e=cb.t*cb.t*(3-2*cb.t);
/*46283*/     P.wx=cb.sx+(cb.tx-cb.sx)*e; P.py=cb.sy+(cb.ty-cb.sy)*e; P.wz=cb.sz+(cb.tz-cb.sz)*e;
/*46284*/     const tu=cb.toUp||new THREE.Vector3(0,1,0);
/*46285*/     const bUp=cb.fromUp.clone().lerp(tu, e); if(bUp.lengthSq()<1e-6)bUp.copy(tu); bUp.normalize();
/*46286*/     P._inPlanetGravity=true; P._cwSetGrav=true; P._glGrounded=true; P._platUp=bUp; P._cubeUp=bUp.clone(); P.pvy=0; P.vx=0; P.vz=0; P._galSpeed=0;
/*46287*/     if(typeof _cubeWalkRender==='function') _cubeWalkRender(P,bUp,null,dt,true,true);
/*46288*/     if(typeof _platExtCam==='function') _platExtCam(P,bUp,dt);
/*46289*/     if(cb.t>=1){
/*46290*/       P._crestBlend=null;
/*46291*/       if(cb.mode==='under'){ P._platUp=tu.clone(); P._platSample=null; }   // UNDERSIDE: stay magnetic -> next frame re-samples the underside and continues the magnetic walk (no hand-off to top-walk)
/*46292*/       else { if(P._platCamOwn && typeof _camFxBegin==='function')_camFxBegin(); P._inPlanetGravity=false; P._cwSetGrav=false; P._platUp=null; P._platSample=null; P._extEye=null; P._platCamOwn=false; P._pwFace=-1; }   // TOP: hand to normal deck-walking + ease cam
/*46293*/     }
/*46294*/     return;
/*46295*/   }
/*46296*/   let s0=P._platSample||_platSurfSample(P.wx,P.py,P.wz,(window._PLAT_WALK_HOLD||46),P._platUp);
/*46297*/   if(!s0 && P._platUp && typeof _platRecover==='function') s0=_platRecover(P);   // attached -> recover the surface instead of dropping
/*46298*/   if(!s0){ P._inPlanetGravity=false; P._platUp=null; P._platSample=null; P._platCamOwn=false; return; }   // truly nothing (deck gone) -> release
/*46299*/   P._inPlanetGravity=true; P._cwSetGrav=true; P._onPlatform=false;
/*46300*/   if(!P._platUp){ P._pwLockT=0; P._pwTan=null; P._pwTanUp=null; P._pwStallT=0; if(P._pwStick){ P._pwStick[0]=0; P._pwStick[1]=0; } }   // FRESH attach -> the direction-lock starts CLEAN. A stale held-direction from the last magnetic session, transported onto the new face, is a garbage first move that flings you off at the attach moment (the top->side fall-off).
/*46301*/   if(!P._platUp && P._onTopT && typeof performance!=='undefined' && (performance.now()-P._onTopT)<(window._PLAT_SEED_MS||400)){ P._platUp=new THREE.Vector3(0,1,0); }   // fresh attach right after leaving the TOP -> seed the up-vector UPRIGHT so the normal smoothing ROLLS you 90° onto the side (continuous 45° sweep) instead of snapping instantly sideways
/*46302*/   let N=new THREE.Vector3(s0.nx,s0.ny,s0.nz);
/*46303*/   const RIDE=(window._PLAT_WALK_RIDE||13), TOP=(window._CUBE_MAXS||300)*(window._SPEED_SCALE||0.6);
/*46304*/   // JUMP / JET -> release the magnets, hand back to normal world gravity so you fall/fly off
/*46305*/   if(P._jumpTapped){ P._jumpTapped=false; if(P._platCamOwn && typeof _camFxBegin==='function')_camFxBegin(); P.vx=(P.vx||0)+N.x*(window._PLAT_WALK_JUMP||230); P.pvy=(P.pvy||0)+N.y*(window._PLAT_WALK_JUMP||230); P.vz=(P.vz||0)+N.z*(window._PLAT_WALK_JUMP||230); P._inPlanetGravity=false; P._platUp=null; P._platSample=null; P._extEye=null; P._platCamOwn=false; P._cwNoCatchT=(window._PLAT_WALK_NOCATCH||0.4); P._platLeftUntil=(typeof performance!=='undefined'?performance.now():0)+(window._PLAT_LEAVE_MS||700); if(typeof Audio!=='undefined')Audio.blip(240,0.16,'sawtooth',0.12,120); return; }   // jump = magnetic release -> free-fall/fly (the _platLeftUntil window keeps the cube-shell magnets off so you don't teleport to the floor)
/*46306*/   // input -> raw screen stick (undo cam yaw), same as the cube walk
/*46307*/   const _cy=Math.cos(CAM.yaw), _sy=Math.sin(CAM.yaw);
/*46308*/   const sx=_cy*rawX - _sy*rawZ, sz=_sy*rawX + _cy*rawZ, inMag=Math.hypot(sx,sz);
/*46309*/   const cr=(window._ballCam||(player&&player._cubeCamAuth))?new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0):new THREE.Vector3(_cy,0,-_sy);
/*46310*/   let prr=cr.addScaledVector(N,-cr.dot(N)); if(prr.lengthSq()<1e-5){ prr.crossVectors(N,P._cwLastTN||new THREE.Vector3(0,0,1)); } prr.normalize();
/*46311*/   let pf; { const _cu=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1); _cu.addScaledVector(N,-_cu.dot(N)); if(_cu.lengthSq()>0.04) pf=_cu.normalize(); else { pf=new THREE.Vector3().crossVectors(N,prr); pf.normalize(); } }
/*46312*/   let tanDir=null; if(inMag>0.05){ tanDir=pf.clone().multiplyScalar(-sz).addScaledVector(prr,sx); if(tanDir.lengthSq()>1e-4){ tanDir.normalize(); P._cwLastTN=pf.clone(); } else tanDir=null; }
/*46313*/   // ── DIRECTION-LOCK (persistent parallel transport) — the LOOP-CONTINUITY model. The stick is normally remapped through the camera every frame, so wrapping a face flips what a held input MEANS (underside "down" = toward camera; the instant you wrap onto the side that same "down" walks you back under). Instead: COMMIT "forward" in the surface's own frame when you first push, then carry it around the geometry (rotate by the surface-up delta each frame) for as long as you hold that direction — flat, corner, or a full LOOP. Forward stays forward the entire way. Only RELEASING or clearly TURNING the stick re-syncs to the camera mapping. Disable with window._PLAT_DIRLOCK=false.
/*46314*/   if(window._PLAT_DIRLOCK!==false && inMag>0.05){
/*46315*/     const _sd=P._pwStick, _hadStick=!!(_sd&&(Math.hypot(_sd[0],_sd[1])>0.05));
/*46316*/     const _sdot=_hadStick ? ((sx*_sd[0]+sz*_sd[1])/((Math.hypot(sx,sz)||1)*(Math.hypot(_sd[0],_sd[1])||1))) : -1;   // how steady the held stick is vs last frame
/*46317*/     const _steady=_hadStick && _sdot > (window._PLAT_LOCK_STICK||0.55);                                            // same direction held -> keep the committed forward
/*46318*/     if(_steady && P._pwTan && P._pwTanUp && P._pwTanUp.lengthSq()>1e-6){
/*46319*/       const _q=new THREE.Quaternion().setFromUnitVectors(P._pwTanUp,N);                                            // rotate the committed direction by the surface-up delta = parallel transport
/*46320*/       const _tt=P._pwTan.clone().applyQuaternion(_q); _tt.addScaledVector(N,-_tt.dot(N));                          // keep it in the tangent plane
/*46321*/       if(_tt.lengthSq()>1e-4){ _tt.normalize(); tanDir=_tt; }                                                     // hold forward (ignore the camera remap while committed)
/*46322*/     }   // else: fresh push or a real turn -> tanDir stays camera-derived, then re-commits below
/*46323*/     if(!P._pwStick)P._pwStick=[0,0]; P._pwStick[0]=sx; P._pwStick[1]=sz;
/*46324*/   } else if(P._pwStick){ P._pwStick[0]=0; P._pwStick[1]=0; }
/*46325*/   if(tanDir){ P._pwTan=(P._pwTan||new THREE.Vector3()).copy(tanDir); P._pwTanUp=(P._pwTanUp||new THREE.Vector3()).copy(N); }   // commit the current world forward + the up it's expressed in (for next frame's transport)
/*46326*/   // GROUNDED direct move (stage 1: no airborne arc yet — magnets hold you to the surface)
/*46327*/   let v; if(tanDir){ v=tanDir.clone().multiplyScalar(TOP*Math.min(1,inMag)); } else v=new THREE.Vector3(0,0,0);
/*46328*/   P.wx+=v.x*dt; P.py+=v.y*dt; P.wz+=v.z*dt;
/*46329*/   // RE-SNAP to ride height on the freshly-sampled surface (this is what carries you across the curve / onto the underside)
/*46330*/   let s2=_platSurfSample(P.wx,P.py,P.wz,(window._PLAT_WALK_HOLD||60),N); if(s2)P._pwEvt='near';
/*46331*/   // ── EDGE WRAP: ONE generic mechanism for EVERY convex 90° seam (top->side, side->top, side->under, under->side).
/*46332*/   // Fresh sample missed = the face you're on ran out at an edge. Probe a point wrapped AROUND the corner in your
/*46333*/   // movement direction (ahead along T, pulled in past the old surface plane: Q = P + T*step - N*drop) and cast BACK
/*46334*/   // along -T: from there the ADJACENT face is in front of you, so the ray hits it from OUTSIDE (front-face gate holds).
/*46335*/   // The normal then EASES through the corner via the smoothing below -> a continuous 45° roll, not a 90° snap.
/*46336*/   if(!s2 && tanDir){
/*46337*/     const _st=(window._PLAT_WRAP_STEP||26);
/*46338*/     for(const _dp of (window._PLAT_WRAP_DROPS||[30,14])){   // two pull-in depths: deep for tall faces, shallow for the THIN slab (deep would overshoot past the far surface)
/*46339*/       const w=_platSurfSample(P.wx+tanDir.x*_st-N.x*_dp, P.py+tanDir.y*_st-N.y*_dp, P.wz+tanDir.z*_st-N.z*_dp, (window._PLAT_WRAP_SOI||120), tanDir);   // prevN=T -> primary ray casts -T from Q, back into the adjacent face
/*46340*/       if(w){ s2=w; P._pwEvt='wrap'; break; }
/*46341*/     }
/*46342*/   }
/*46343*/   if(!s2 && typeof _platRecover==='function'){ s2=_platRecover(P,tanDir); if(s2)P._pwEvt='recover'; }   // wrap missed too (deep corner, mesh mid-animation) -> recover-cast toward the slab, aimed AHEAD of the held direction; the magnets hold
/*46344*/   if(!s2){ s2=s0; P._pwEvt='stale'; }
/*46345*/   // ── LEDGE-AHEAD (PROGRESSIVE): while moving, sample where the floor should be one step ahead. If the face ahead is ALREADY TILTING (a beveled lip returns in-between angles that used to pass the old "same plane" test -> neither the wrap nor the old ledge check ever fired -> pinned at the lip = the side->top block), FEED IT INTO THE ROLL so a bevel is a continuous progression, not a dead zone. If the floor ahead is GONE entirely, wrap the corner now.
/*46346*/   if(tanDir && inMag>0.25 && s2){
/*46347*/     const _same=(s2.nx*N.x+s2.ny*N.y+s2.nz*N.z);
/*46348*/     const _ah=(window._PLAT_AHEAD||22);
/*46349*/     const _ahd=_platSurfSample(P.wx+tanDir.x*_ah, P.py+tanDir.y*_ah, P.wz+tanDir.z*_ah, (window._PLAT_WALK_RIDE||13)+28, N);   // prevN=N -> casts -N into where the floor ahead should be
/*46350*/     if(_ahd && (_ahd.nx*N.x+_ahd.ny*N.y+_ahd.nz*N.z) < (window._PLAT_AHEAD_DOT||0.92)){ s2=_ahd; P._pwEvt='ahead'; }   // the surface ahead is already turning -> roll onto it NOW (continuous bevel progression)
/*46351*/     else if(!_ahd && _same > 0.7){   // floor ahead is flat-out GONE while we're still on the old plane -> hard edge, wrap the corner
/*46352*/       const _sw2=(window._PLAT_WRAP_STEP||26);
/*46353*/       for(const _dp2 of (window._PLAT_WRAP_DROPS||[30,14])){
/*46354*/         const w2=_platSurfSample(P.wx+tanDir.x*_sw2-N.x*_dp2, P.py+tanDir.y*_sw2-N.y*_dp2, P.wz+tanDir.z*_sw2-N.z*_dp2, (window._PLAT_WRAP_SOI||120), tanDir);
/*46355*/         if(w2 && (w2.nx*N.x+w2.ny*N.y+w2.nz*N.z) < 0.7){ s2=w2; P._pwEvt='ledge'; break; }
/*46356*/       }
/*46357*/     }
/*46358*/   }
/*46359*/   // ── STALL -> FORCE WRAP (backstop): pinned with held input and no REAL motion for ~0.12s -> wrap anyway. Motion is measured MINUS the deck-carry so the bob can't mask a stall.
/*46360*/   if(tanDir && inMag>0.3 && P._pwPos){
/*46361*/     const _ccx=(P._pwCarry?P._pwCarry[0]:0), _ccy=(P._pwCarry?P._pwCarry[1]:0), _ccz=(P._pwCarry?P._pwCarry[2]:0);
/*46362*/     const _asp=Math.hypot(P.wx-P._pwPos[0]-_ccx,P.py-P._pwPos[1]-_ccy,P.wz-P._pwPos[2]-_ccz)/Math.max(dt,1e-3);   // actual speed over the last frame, deck motion removed
/*46363*/     if(_asp < TOP*(window._PLAT_STALL_FRAC||0.25)) P._pwStallT=(P._pwStallT||0)+dt; else P._pwStallT=0;
/*46364*/     if((P._pwStallT||0) > (window._PLAT_STALL_T||0.12)){
/*46365*/       const _sw=(window._PLAT_WRAP_STEP||26);
/*46366*/       for(const _dp of (window._PLAT_WRAP_DROPS||[30,14])){
/*46367*/         const w=_platSurfSample(P.wx+tanDir.x*_sw-N.x*_dp, P.py+tanDir.y*_sw-N.y*_dp, P.wz+tanDir.z*_sw-N.z*_dp, (window._PLAT_WRAP_SOI||120), tanDir);
/*46368*/         if(w && (w.nx*N.x+w.ny*N.y+w.nz*N.z) < 0.7){ s2=w; P._pwEvt='stall'; P._pwStallT=0; break; }
/*46369*/       }
/*46370*/     }
/*46371*/   } else P._pwStallT=0;
/*46372*/   // SMOOTH the normal (moving/curved mesh + face flicker made the orientation + camera jitter) — ease from the previous up toward the sample
/*46373*/   let Nn=new THREE.Vector3(s2.nx,s2.ny,s2.nz);
/*46374*/   if(P._platUp && P._platUp.lengthSq()>1e-6){ Nn.copy(P._platUp).lerp(new THREE.Vector3(s2.nx,s2.ny,s2.nz), Math.min(1,dt*(window._PLAT_WALK_NK||12))); if(Nn.lengthSq()<1e-6)Nn.set(s2.nx,s2.ny,s2.nz); }
/*46375*/   Nn.normalize(); N.copy(Nn);
/*46376*/   // ── CREST (side -> top): a HARD top edge has no rounded corner to rotate you onto the deck, so climbing up the side you'd just stall at the lip. When moving UP a side face, probe up-and-INWARD (toward the deck centre) for the top surface; if it's there at ~your height, step onto it and hand to normal top-walking. Guards (climbing + on a side + the hit is at/above your feet) stop it firing mid-face or grabbing the underside from inside.
/*46377*/   if(window._PLAT_TCREST===true && v.y > (window._PLAT_CREST_VY||30) && N.y < (window._PLAT_CREST_MAXNY||0.6)){   // DISABLED by default: superseded by the generic EDGE WRAP above (which rolls the corner smoothly instead of teleport-stepping onto the deck). Re-enable with window._PLAT_TCREST=true if the wrap ever misses the lip.
/*46378*/     let inx=-N.x, inz=-N.z; const il=Math.hypot(inx,inz);
/*46379*/     if(il>0.2){ inx/=il; inz/=il;
/*46380*/       const cx=P.wx+inx*(window._PLAT_CREST_IN||26), cz=P.wz+inz*(window._PLAT_CREST_IN||26), cyp=P.py+(window._PLAT_CREST_UP||34);
/*46381*/       const ts=_platSurfSample(cx,cyp,cz,(window._PLAT_CREST_SOI||70),_PW_DOWN);
/*46382*/       if(ts && ts.ny>(window._PLAT_TOP_NY||0.35) && ts.py > P.py-(window._PLAT_CREST_BELOW||16)){
/*46383*/         if(typeof Audio!=='undefined')Audio.blip(300,0.1,'square',0.1,520);
/*46384*/         if(window._PLAT_CREST_BLEND!==false){ P._crestBlend={ t:0, mode:'top', toUp:new THREE.Vector3(0,1,0), fromUp:N.clone(), sx:P.wx, sy:P.py, sz:P.wz, tx:cx, ty:ts.py+RIDE, tz:cz }; return; }   // SMOOTH roll onto the deck (blend block up top takes over)
/*46385*/         if(P._platCamOwn && typeof _camFxBegin==='function')_camFxBegin();   // fallback (blend disabled): instant snap
/*46386*/         P.wx=cx; P.wz=cz; P.py=ts.py+(window._PLAT_CREST_LIFT||8); P.pvy=0; P.vx=0; P.vz=0;
/*46387*/         P._inPlanetGravity=false; P._cwSetGrav=false; P._platUp=null; P._platSample=null; P._extEye=null; P._platCamOwn=false; P._pwFace=-1;
/*46388*/         return;   // next frame _platTopWalk catches -> normal deck walking
/*46389*/       }
/*46390*/     }
/*46391*/   }
/*46392*/   // ── CREST (side -> UNDERSIDE): mirror of the top crest at the BOTTOM edge. Descending a side face, probe down-and-INWARD for the down-facing underside; if it's there at ~your height, roll onto it (stay magnetic — the underside is magnetic walk, not normal walk). Same guards, flipped vertically.
/*46393*/   if(window._PLAT_UCREST===true && v.y < -(window._PLAT_CREST_VY||30) && Math.abs(N.y) < (window._PLAT_CREST_MAXNY||0.6)){   // DISABLED by default: on a thin slab the underside is always within probe range, so this snapped you to the bottom the instant you moved down the side (couldn't hold the side). Side<->underside now flows continuously via the nearest-face sampler + normal smoothing at the ACTUAL bottom edge. Re-enable with window._PLAT_UCREST=true.
/*46394*/     let inx=-N.x, inz=-N.z; const il=Math.hypot(inx,inz);
/*46395*/     if(il>0.2){ inx/=il; inz/=il;
/*46396*/       const ux=P.wx+inx*(window._PLAT_CREST_IN||26), uz=P.wz+inz*(window._PLAT_CREST_IN||26), uyp=P.py-(window._PLAT_CREST_UP||34);
/*46397*/       const us=_platSurfSample(ux,uyp,uz,(window._PLAT_CREST_SOI||70),_PW_UP);   // cast UP to find the underside from below
/*46398*/       if(us && us.ny < -(window._PLAT_TOP_NY||0.35) && us.py < P.py+(window._PLAT_CREST_BELOW||16)){
/*46399*/         if(typeof Audio!=='undefined')Audio.blip(220,0.1,'square',0.1,420);
/*46400*/         if(window._PLAT_CREST_BLEND!==false){ P._crestBlend={ t:0, mode:'under', toUp:new THREE.Vector3(0,-1,0), fromUp:N.clone(), sx:P.wx, sy:P.py, sz:P.wz, tx:ux, ty:us.py-RIDE, tz:uz }; return; }
/*46401*/         P.wx=ux; P.wz=uz; P.py=us.py-RIDE; P.pvy=0; P.vx=0; P.vz=0; P._platUp=new THREE.Vector3(0,-1,0); P._platSample=null; P._pwFace=-1;
/*46402*/         return;   // instant fallback -> next frame the underside magnetic walk continues
/*46403*/       }
/*46404*/     }
/*46405*/   }
/*46406*/   if(N.y > (window._PLAT_MAG_CARRY_MAXNY||0.95) || (window._PLAT_UNDER===false && N.y < -(window._PLAT_MAG_UNDER||0.35))){ if(P._platCamOwn && typeof _camFxBegin==='function')_camFxBegin(); P._inPlanetGravity=false; P._platUp=null; P._platSample=null; P._extEye=null; P._platCamOwn=false; P._pwFace=-1; return; }   // HARD GUARD: ride the magnets through the WHOLE side->top roll until nearly upright (ny>0.95, ~18° left — was 0.82/~35°, which handed off mid-roll = a visible snap), THEN release -> _platTopWalk takes the deck. UNDERSIDE (ny<0) is walkable. Disable with _PLAT_UNDER=false.
/*46407*/   // EASE toward ride height instead of hard-snapping every frame -> no glitchy pop as the deck animates under you
/*46408*/   const tx=s2.px+N.x*RIDE, ty=s2.py+N.y*RIDE, tz=s2.pz+N.z*RIDE, pk=Math.min(1,dt*(window._PLAT_WALK_PK||18));
/*46409*/   P.wx+=(tx-P.wx)*pk; P.py+=(ty-P.py)*pk; P.wz+=(tz-P.wz)*pk;
/*46410*/   // CARRY — ride the deck's animation in FULL 3D (vertical bob included). Track the face you stood on LAST frame by re-reading its CURRENT centroid from the freshly-baked proxy and shifting by its delta — this works even when the face index CHANGES (seams, triangle crossings). The old carry required the SAME face two frames running and was horizontal-only, so exactly at the seams it dropped out and you held world position while the deck animated under you = the seam twitch/resistance. Applied AFTER the ride-snap so it isn't undone.
/*46411*/   if(!P._pwCarry)P._pwCarry=[0,0,0]; P._pwCarry[0]=0; P._pwCarry[1]=0; P._pwCarry[2]=0;
/*46412*/   if(P._pwFace>=0 && P._pwPrev && typeof _platFaceCentroid==='function'){
/*46413*/     const _fc=_platFaceCentroid(P._pwFace, window._pwFC||(window._pwFC={}));
/*46414*/     if(_fc){ const _dx=_fc.x-P._pwPrev[0], _dy=_fc.y-P._pwPrev[1], _dz=_fc.z-P._pwPrev[2];
/*46415*/       if(Math.hypot(_dx,_dy,_dz)<(window._PLAT_CARRY_MAX||40)){ P.wx+=_dx; P.py+=_dy; P.wz+=_dz; P._pwCarry[0]=_dx; P._pwCarry[1]=_dy; P._pwCarry[2]=_dz; } }   // record the applied deck-carry so the stall detector can subtract it (deck motion must not read as player motion)
/*46416*/   }
/*46417*/   if(s2.fi!=null && typeof _platFaceCentroid==='function'){ const _fc2=_platFaceCentroid(s2.fi, window._pwFC2||(window._pwFC2={})); if(_fc2){ P._pwFace=s2.fi; if(!P._pwPrev)P._pwPrev=[0,0,0]; P._pwPrev[0]=_fc2.x; P._pwPrev[1]=_fc2.y; P._pwPrev[2]=_fc2.z; } else P._pwFace=-1; } else P._pwFace=-1;   // re-anchor to the face under you NOW (post-carry) for next frame's delta
/*46418*/   if(!P._pwPos)P._pwPos=[0,0,0]; P._pwPos[0]=P.wx; P._pwPos[1]=P.py; P._pwPos[2]=P.wz;   // end-of-frame position -> next frame's stall detector
/*46419*/   P._platUp=N.clone(); P._platSample=s2; P.boostFuel=Math.min(P.boostMax||100,(P.boostFuel||0)+(window._CUBE_JET_RECHARGE||40)*dt);
/*46420*/   P.vx=v.x; P.pvy=v.y; P.vz=v.z; P._galSpeed=v.length(); P._cubeUp=N.clone(); P._glGrounded=true;
/*46421*/   if(typeof _cubeWalkRender==='function') _cubeWalkRender(P,N,tanDir,dt,true,true);   // skipCam -> the platform is an EXTERIOR surface, so it needs its own outside-looking-in camera, not the cube's interior cam
/*46422*/   if(typeof _platExtCam==='function') _platExtCam(P,N,dt);
/*46423*/ }
/*46424*/ window._platWalkMove=_platWalkMove;
/*46425*/ // EXTERIOR surface camera (opposite of the interior cube cam): sits OUTSIDE the surface along the outward normal, world-up, looking IN at the player with a downward tilt.
/*46426*/ // Stays to the SIDE via the normal's HORIZONTAL component so walking onto the underside just lowers the angle (never flips the camera underneath you). Like walking the outside of a building.
/*46427*/ function _platExtCam(P,N,dt){
/*46428*/   if(typeof camera==='undefined') return;
/*46429*/   if(window._ballCam){ if(typeof _ballCam==='function')_ballCam(new THREE.Vector3(P.wx,P.py,P.wz),dt); if(player)player._cubeCamAuth=false; return; }
/*46430*/   const dist=(window._PLAT_EXT_DIST||230), high=(window._PLAT_EXT_H||200), looky=(window._PLAT_EXT_LOOKY||8);   // match the normal cam's dist/height so it's not zoomed in on the character
/*46431*/   let sx=N.x, sz=N.z, sl=Math.hypot(sx,sz);
/*46432*/   if(sl<(window._PLAT_EXT_MINH||0.22)){   // normal near-vertical (top/underside) -> keep the cam to the SIDE using the last good side (else outward from the deck centre) so it never swings under you
/*46433*/     if(P._extSide){ sx=P._extSide[0]; sz=P._extSide[1]; sl=Math.hypot(sx,sz)||1; }
/*46434*/     else { const cx=(window._platDeform?window._platDeform.cx:0), cz=(window._platDeform?window._platDeform.cz:0); sx=P.wx-cx; sz=P.wz-cz; sl=Math.hypot(sx,sz)||1; }
/*46435*/   }
/*46436*/   sx/=sl; sz/=sl; if(!P._extSide)P._extSide=[0,0]; P._extSide[0]=sx; P._extSide[1]=sz;   // remember the side so the underside inherits it
/*46437*/   if(!P._extEye)P._extEye=(typeof camera!=='undefined'&&camera.position)?camera.position.clone():new THREE.Vector3(P.wx+sx*dist,P.py+high,P.wz+sz*dist);   // ease IN from wherever the camera was (no snap on the ground->side transition)
/*46438*/   P._extEye.lerp(new THREE.Vector3(P.wx+sx*dist, P.py+high, P.wz+sz*dist), Math.min(1,dt*(window._PLAT_EXT_K||6)));
/*46439*/   camera.up.set(0,1,0); camera.position.copy(P._extEye); camera.lookAt(P.wx, P.py+looky, P.wz);
/*46440*/   if(typeof CAM!=='undefined'){ CAM.yaw=CAM.tyaw=Math.atan2(P._extEye.x-P.wx, P._extEye.z-P.wz); }   // sync CAM.yaw in the NORMAL cam's convention (camera sits at focus + dir(yaw)*d, i.e. the player->camera bearing). Was the OPPOSITE (camera->player = view dir), 180deg off -> the normal cam re-placed itself on the far side on hand-off = the side->top camera WHIP (which also inverted "up"->"down" so you walked back off). Now the two cams agree on where the camera is, so there's nothing to whip.
/*46441*/   if(player){ player._cubeCamAuth=true; player._platCamOwn=true; }   // own the camera -> updateCamera defers (decoupled from _cubeWalkOn so it survives the deep-interior bail)
/*46442*/ }
/*46443*/ window._platExtCam=_platExtCam;
/*46444*/ // ════════════════════════════ PROCEDURAL ANALYTIC LOOP (skate/Sonic loop) ════════════════════════════
/*46445*/ // A vertical circle you run around the INSIDE of. Unlike the imported slab, the surface is a MATH function:

// ===== C. GRID-LAB PLANETS: localized planet gravity (enter / exit / tick, sphere + cube), camera blend (lines 49125-49560) =====
/*49125*/ let _glGravOn=false; let _glGVel=new THREE.Vector3(); let _glLastN=new THREE.Vector3(0,1,0);   // localized planet gravity on the lab sphere
/*49126*/ let _glRoot=null, _glWarp=false, _glWarpS=1, _glWarpV=0, _glWarpT=0;
/*49127*/ const _GL_KINDS=['platform','wall','cube'];
/*49128*/ function _glClearSheets(){ for(const s of _glSheets) s.dispose(); _glSheets=[]; if(_glRoot){ scene.remove(_glRoot); _glRoot=null; } _glWarp=false; }
/*49129*/ function _glStartWarp(){ if(!_glRoot)return; _glWarpS=0.05; _glWarpV=0; _glWarp=true; _glWarpT=0; _glRoot.scale.setScalar(0.05); }
/*49130*/ // ── Persistent perimeter wall (the arena cylinder) ──
/*49131*/ let _glWallSheets=[], _glWallRoot=null, _glWallMeta=null, _glWallS=1, _glWallV=0, _glWallWarp=false;
/*49132*/ function _glClearWall(){ for(const s of _glWallSheets) s.dispose(); _glWallSheets=[]; if(_glWallRoot){ scene.remove(_glWallRoot); _glWallRoot=null; } _glWallWarp=false; _glWallMeta=null; }
/*49133*/ function _glBuildWall(){
/*49134*/   _glClearWall();
/*49135*/   const R=560, H=180, segs=20, cell=18;
/*49136*/   const chord=2*R*Math.sin(Math.PI/segs);
/*49137*/   const cols=Math.max(6,Math.round(chord/cell)+1), rows=Math.round(H/cell)+1;
/*49138*/   for(let i=0;i<segs;i++){ const ang=(i/segs)*TAU, ca=Math.cos(ang), sa=Math.sin(ang);
/*49139*/     const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(sa,0,-ca), new THREE.Vector3(-ca,0,-sa), new THREE.Vector3(0,1,0));
/*49140*/     const q=new THREE.Quaternion().setFromRotationMatrix(m);
/*49141*/     _glWallSheets.push(new GridSheet({cols,rows,cell, position:new THREE.Vector3(ca*R,H/2,sa*R), quaternion:q, palette:'green', fill:false}));
/*49142*/   }
/*49143*/   const C=new THREE.Vector3(0,H/2,0);
/*49144*/   _glWallRoot=new THREE.Group(); _glWallRoot.position.copy(C); scene.add(_glWallRoot);
/*49145*/   for(const s of _glWallSheets){ scene.remove(s.group); s.group.position.sub(C); _glWallRoot.add(s.group); }
/*49146*/   _glWallS=0.05; _glWallV=0; _glWallWarp=true; _glWallRoot.scale.setScalar(0.05);
/*49147*/   _glWallMeta={R,H,cy:H/2};
/*49148*/ }
/*49149*/ // ── Four open-trapezoid cover platforms at the cardinal points (open side -> centre) ──
/*49150*/ let _glPlatSheets=[];
/*49151*/ function _glClearPlatforms(){ for(const s of _glPlatSheets) s.dispose(); _glPlatSheets=[]; }
/*49152*/ function _glBuildPlatforms(){
/*49153*/   _glClearPlatforms();
/*49154*/   // open-trapezoid ribbon laid FLAT, raised high, as a solid 3D slab (top + underside + walls)
/*49155*/   const Rp=300, SM=120, LB=300, zTop=70, zBase=-70, BAND=64, Y=110, THICK=26, cell=20, cellS=24;
/*49156*/   const sideWall=(ax,az,bx,bz)=>{ const dx=bx-ax,dz=bz-az,w=Math.hypot(dx,dz)||1;
/*49157*/     const tan=new THREE.Vector3(dx/w,0,dz/w), nrm=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),tan).normalize();
/*49158*/     const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tan,nrm,new THREE.Vector3(0,1,0)));
/*49159*/     const cols=Math.max(3,Math.round(w/cellS)+1), rows=Math.max(2,Math.round(THICK/cellS)+1);
/*49160*/     _glPlatSheets.push(new GridSheet({cols,rows,cell:cellS, position:new THREE.Vector3((ax+bx)/2,Y-THICK/2,(az+bz)/2), quaternion:q, palette:'orange'}));
/*49161*/   };
/*49162*/   for(let i=0;i<4;i++){
/*49163*/     const th=i*(Math.PI/2), ct=Math.cos(th), st=Math.sin(th);
/*49164*/     const Px=ct*Rp, Pz=st*Rp, lxX=-st, lxZ=ct, lzX=ct, lzZ=st;
/*49165*/     const toW=(x,z)=>[Px+lxX*x+lzX*z, Pz+lxZ*x+lzZ*z];
/*49166*/     const segs=[ [[-SM/2,zTop],[SM/2,zTop]], [[-SM/2,zTop],[-LB/2,zBase]], [[SM/2,zTop],[LB/2,zBase]] ];
/*49167*/     for(let si=0;si<segs.length;si++){ const sg=segs[si];
/*49168*/       const W1=toW(sg[0][0],sg[0][1]), W2=toW(sg[1][0],sg[1][1]);
/*49169*/       const sx=W2[0]-W1[0], sz=W2[1]-W1[1];
/*49170*/       const tan=new THREE.Vector3(sx,0,sz).normalize();
/*49171*/       const perp=new THREE.Vector3().crossVectors(tan,new THREE.Vector3(0,1,0)).normalize();
/*49172*/       // overlap neighbours at the bends so the solid fill closes the corner gaps (weld)
/*49173*/       const OV=24, ext1=OV, ext2=(si===0)?OV:0;
/*49174*/       const E1=[W1[0]-tan.x*ext1, W1[1]-tan.z*ext1], E2=[W2[0]+tan.x*ext2, W2[1]+tan.z*ext2];
/*49175*/       const width=Math.hypot(E2[0]-E1[0],E2[1]-E1[1])||1;
/*49176*/       const cx=(E1[0]+E2[0])/2, cz=(E1[1]+E2[1])/2, yOff=si*0.45;   // stagger avoids coplanar z-fight in overlaps
/*49177*/       const cols=Math.max(4,Math.round(width/cell)+1), rows=Math.max(3,Math.round(BAND/cell)+1);
/*49178*/       const qTop=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tan,new THREE.Vector3(0,1,0),perp));
/*49179*/       const top=new GridSheet({cols,rows,cell, position:new THREE.Vector3(cx,Y-yOff,cz), quaternion:qTop, palette:'orange'});
/*49180*/       top._platTop=true; top._platY=Y; _glPlatSheets.push(top);                                  // walkable top
/*49181*/       const qBot=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tan,new THREE.Vector3(0,-1,0),perp.clone().negate()));
/*49182*/       _glPlatSheets.push(new GridSheet({cols,rows,cell, position:new THREE.Vector3(cx,Y-THICK-yOff,cz), quaternion:qBot, palette:'orange'}));  // underside
/*49183*/       const pE=BAND/2;   // side walls follow the true (unextended) outline
/*49184*/       const o1=[W1[0]+perp.x*pE, W1[1]+perp.z*pE], o2=[W2[0]+perp.x*pE, W2[1]+perp.z*pE];
/*49185*/       const n1=[W1[0]-perp.x*pE, W1[1]-perp.z*pE], n2=[W2[0]-perp.x*pE, W2[1]-perp.z*pE];
/*49186*/       sideWall(o1[0],o1[1], o2[0],o2[1]);                 // outer edge wall
/*49187*/       sideWall(n1[0],n1[1], n2[0],n2[1]);                 // inner edge wall
/*49188*/       if(si>0) sideWall(o2[0],o2[1], n2[0],n2[1]);        // end cap at each wing tip
/*49189*/     }
/*49190*/   }
/*49191*/   for(const sh of _glPlatSheets){ sh._dBias=20; }   // keep platforms as bright/glowing as the sphere
/*49192*/ }
/*49193*/ function _glPrepCubeMorph(){
/*49194*/   // spherify the cube: each node maps to its normalized position on a sphere of radius R (same verts)
/*49195*/   const R=96, P=new THREE.Vector3(), T=new THREE.Vector3();
/*49196*/   for(const s of _glSheets){
/*49197*/     s._cU=new Float32Array(s.ru); s._cV=new Float32Array(s.rv);                 // cube rest (snapshot)
/*49198*/     s._sU=new Float32Array(s.n); s._sV=new Float32Array(s.n); s._sY=new Float32Array(s.n);
/*49199*/     const gp=s.group.position, gq=s.group.quaternion, iq=gq.clone().invert();
/*49200*/     for(let i=0;i<s.n;i++){
/*49201*/       P.set(s.ru[i],0,s.rv[i]).applyQuaternion(gq).add(gp);                     // node in shape-centre space
/*49202*/       const len=P.length()||1; T.copy(P).multiplyScalar(R/len).sub(gp).applyQuaternion(iq);  // sphere target -> face local
/*49203*/       s._sU[i]=T.x; s._sY[i]=T.y; s._sV[i]=T.z;
/*49204*/     }
/*49205*/     s._morphable=true;
/*49206*/   }
/*49207*/ }
/*49208*/ function _glBuildShapes(){
/*49209*/   _glClearSheets(); _glMorphT=0; _glMorphTo=0;
/*49210*/   const kind=_GL_KINDS[((_glKind%_GL_KINDS.length)+_GL_KINDS.length)%_GL_KINDS.length];
/*49211*/   const V=(x,y,z)=>new THREE.Vector3(x,y,z);
/*49212*/   const Q=(nx,ny,nz)=>new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(nx,ny,nz));
/*49213*/   if(kind==='platform'){
/*49214*/     _glSheets.push(new GridSheet({cols:16,rows:16,cell:14, position:V(0,46,0)}));
/*49215*/     _glMeta={kind, H:46, hw:105, hd:105};
/*49216*/   } else if(kind==='wall'){
/*49217*/     _glSheets.push(new GridSheet({cols:16,rows:12,cell:14, position:V(0,80,0), quaternion:Q(0,0,1)}));
/*49218*/     _glMeta={kind, hw:105, hh:77, cy:80};
/*49219*/   } else if(kind==='cube'){
/*49220*/     const S=144, h=S/2, cy=h, cell=S/11;   // grounded (bottom=0)
/*49221*/     const faces=[[0,1,0, 0,h,0],[0,-1,0, 0,-h,0],[1,0,0, h,0,0],[-1,0,0, -h,0,0],[0,0,1, 0,0,h],[0,0,-1, 0,0,-h]];
/*49222*/     for(const f of faces) _glSheets.push(new GridSheet({cols:12,rows:12,cell, position:V(f[3],cy+f[4],f[5]), quaternion:Q(f[0],f[1],f[2]), palette:'orange'}));
/*49223*/     _glMeta={kind, cy, h};
/*49224*/   } else {   // cylinder — perimeter wall, ring of vertical panels, no roof
/*49225*/     const R=560, H=180, segs=20, cell=18;
/*49226*/     const chord=2*R*Math.sin(Math.PI/segs);
/*49227*/     const cols=Math.max(6,Math.round(chord/cell)+1), rows=Math.round(H/cell)+1;
/*49228*/     for(let i=0;i<segs;i++){ const ang=(i/segs)*TAU, ca=Math.cos(ang), sa=Math.sin(ang);
/*49229*/       // local basis: X=tangent, Y=inward normal, Z=world up
/*49230*/       const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(sa,0,-ca), new THREE.Vector3(-ca,0,-sa), new THREE.Vector3(0,1,0));
/*49231*/       const q=new THREE.Quaternion().setFromRotationMatrix(m);
/*49232*/       _glSheets.push(new GridSheet({cols,rows,cell, position:V(ca*R,H/2,sa*R), quaternion:q, palette:'green'}));
/*49233*/     }
/*49234*/     _glMeta={kind:'cylinder', R, wallH:H, cy:H/2};
/*49235*/   }
/*49236*/   // Parent all sheets under a root at the shape centre, then warp it in from a point.
/*49237*/   const cyc=(_glMeta.H!=null?_glMeta.H:_glMeta.cy);
/*49238*/   const C=V(0,cyc,0);
/*49239*/   _glRoot=new THREE.Group(); _glRoot.position.copy(C); scene.add(_glRoot);
/*49240*/   for(const s of _glSheets){ scene.remove(s.group); s.group.position.sub(C); _glRoot.add(s.group); }
/*49241*/   if(kind==='cube') _glPrepCubeMorph();
/*49242*/   _glStartWarp();
/*49243*/   if(typeof announce==='function') announce('GRID LAB · '+kind.toUpperCase()+' — warping in','#ff9a3c');
/*49244*/ }
/*49245*/ function _glBuildMorphButton(){
/*49246*/   if(_glMorphBtn){ for(const m of [_glMorphBtn.mesh,_glMorphBtn.ring,_glMorphBtn.glow]) if(m)scene.remove(m); _glMorphBtn=null; }
/*49247*/   const wx=0, wz=140;
/*49248*/   const mesh=new THREE.Mesh(new THREE.CylinderGeometry(20,24,7,10),
/*49249*/     new THREE.MeshBasicMaterial({color:0xff3ce0,transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false}));
/*49250*/   mesh.position.set(wx,3.5,wz); scene.add(mesh);
/*49251*/   const ring=new THREE.Mesh(new THREE.RingGeometry(24,30,24),
/*49252*/     new THREE.MeshBasicMaterial({color:0xff3ce0,transparent:true,opacity:0.6,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));
/*49253*/   ring.rotation.x=-Math.PI/2; ring.position.set(wx,1.2,wz); scene.add(ring);
/*49254*/   const glow=new THREE.Mesh(new THREE.CylinderGeometry(5,5,48,8),
/*49255*/     new THREE.MeshBasicMaterial({color:0xff3ce0,transparent:true,opacity:0.16,blending:THREE.AdditiveBlending,depthWrite:false}));
/*49256*/   glow.position.set(wx,24,wz); scene.add(glow);
/*49257*/   _glMorphBtn={wx,wz,mesh,ring,glow,t:0,armed:true};
/*49258*/ }
/*49259*/ function _segHitsBox(p0,p1, cx,cy,cz, ex,ey,ez){
/*49260*/   let tmin=0, tmax=1;
/*49261*/   const ax=[[p0.x,p1.x,cx,ex],[p0.y,p1.y,cy,ey],[p0.z,p1.z,cz,ez]];
/*49262*/   for(const a of ax){ const o=a[0]-a[2], d=a[1]-a[0], e=a[3];
/*49263*/     if(Math.abs(d)<1e-6){ if(o<-e||o>e) return false; }
/*49264*/     else { let t1=(-e-o)/d, t2=(e-o)/d; if(t1>t2){ const tt=t1;t1=t2;t2=tt; } if(t1>tmin)tmin=t1; if(t2<tmax)tmax=t2; if(tmin>tmax) return false; } }
/*49265*/   return true;
/*49266*/ }
/*49267*/ function _glGhostOccluders(){
/*49268*/   if(!player || typeof camera==='undefined') return;
/*49269*/   const camP=camera.position;
/*49270*/   _occV.set(player.wx, player.py + (player._inPlanetGravity?6:16), player.wz);   // aim at the player's chest
/*49271*/   const seg=_occV.clone().sub(camP); const segLen=seg.length()||1; seg.multiplyScalar(1/segLen);
/*49272*/   const occL=[];
/*49273*/   for(const s of _glSheets) occL.push(s);
/*49274*/   for(const s of _glPlatSheets) occL.push(s);
/*49275*/   for(const s of _glWallSheets) occL.push(s);
/*49276*/   for(const s of occL){
/*49277*/     if(s._occR===undefined){ let r=60; if(s.fill&&s.fill.geometry){ s.fill.geometry.computeBoundingSphere(); r=(s.fill.geometry.boundingSphere?.radius||60); } s._occR=r+14; }
/*49278*/     s.group.getWorldPosition(_occW);
/*49279*/     _occW.sub(camP); const t=_occW.dot(seg);
/*49280*/     let occ=false;
/*49281*/     if(t>14 && t<segLen-22){ const perp=_occW.addScaledVector(seg,-t).length(); if(perp < s._occR) occ=true; }
/*49282*/     if(_glCubeSeeThru && _glSheets.includes(s)) occ=true;
/*49283*/     s._ghost=(s._ghost||0)+((occ?1:0)-(s._ghost||0))*0.18;
/*49284*/     const g=s._ghost;
/*49285*/     if(s.fill){ if(!s.fill.material.transparent) s.fill.material.transparent=true; s.fill.material.opacity=1-g*0.94; s.fill.material.depthWrite=(g<0.5); }
/*49286*/     if(s.lines)     s.lines.material.opacity     = 1   - g*0.82;
/*49287*/     if(s.glowLines) s.glowLines.material.opacity = 0.7*(1 - g*0.82);
/*49288*/   }
/*49289*/   // CITY: per-building BOX test. Fade the WHOLE building only when the camera->player line passes through its box
/*49290*/   // (or the camera is inside it) -> tall towers stop blacking out the screen and stop vanishing when merely nearby.
/*49291*/   // Never fade the building you're crawling on.
/*49292*/   if(typeof _cityBoxes!=='undefined' && _cityBoxes.length){
/*49293*/     const _PB=30;   // pull the player-end of the cam->player ray back toward the camera: a building you walk into / touch (on the FAR side of you from the camera) must NOT fade -> only true occluders between you and the camera ghost out
/*49294*/     _occEnd.copy(camP).addScaledVector(seg, Math.max(8, segLen-_PB));
/*49295*/     for(const b of _cityBoxes){
/*49296*/       const occ=(player._inPlanetGravity && b===_cgBox) ? false : _segHitsBox(camP,_occEnd, b.x,b.top/2,b.z, b.hw+8,b.top/2+12,b.hd+8);
/*49297*/       for(const s of b.sheets){
/*49298*/         s._ghost=(s._ghost||0)+((occ?1:0)-(s._ghost||0))*0.2;
/*49299*/         const g=s._ghost;
/*49300*/         if(s.fill){ if(!s.fill.material.transparent) s.fill.material.transparent=true; s.fill.material.opacity=1-g*0.96; s.fill.material.depthWrite=(g<0.5); }
/*49301*/         if(s.lines)     s.lines.material.opacity     = 1   - g*0.82;
/*49302*/         if(s.glowLines) s.glowLines.material.opacity = 0.7*(1 - g*0.82);
/*49303*/       }
/*49304*/     }
/*49305*/   }
/*49306*/ }
/*49307*/ function _glUpdateMorphButton(dt){
/*49308*/   const b=_glMorphBtn; if(!b||!player) return;
/*49309*/   b.t+=dt;
/*49310*/   const toSphere=_glMorphTo<0.5;                              // a press from "cube" makes a sphere
/*49311*/   const col=toSphere?0xff3ce0:0x33ddff;                       // magenta = will make a sphere, cyan = will make a cube
/*49312*/   b.mesh.material.color.setHex(col); b.ring.material.color.setHex(col); b.glow.material.color.setHex(col);
/*49313*/   b.ring.material.opacity=0.35+0.3*Math.sin(b.t*4); b.ring.scale.setScalar(1+0.12*Math.sin(b.t*3));
/*49314*/   b.glow.material.opacity=0.10+0.10*Math.sin(b.t*5);
/*49315*/   const d=Math.hypot(player.wx-b.wx, player.wz-b.wz);
/*49316*/   if(b.armed && !_glGravOn && player.py<14 && d<22){           // triggers only when standing ON it (low to the ground)
/*49317*/     b.armed=false;
/*49318*/     _glMorphTo = toSphere?1:0;                                 // toggle
/*49319*/     ps.ring(b.wx,b.wz, toSphere?[1,0.24,0.88]:[0.2,0.87,1], 18, 90);
/*49320*/     gridSheetsBlast(b.wx,4,b.wz,8,80);
/*49321*/     if(typeof Audio!=='undefined') Audio.blip(660,0.3,'sine',0.28,1320);
/*49322*/     if(typeof announce==='function') announce(toSphere?'MORPH \u2192 SPHERE':'MORPH \u2192 CUBE', toSphere?'#ff3ce0':'#33ddff');
/*49323*/   }
/*49324*/   if(!b.armed && (d>34 || player.py>24)) b.armed=true;          // re-arm if you step away OR jump up (so landing back re-triggers)
/*49325*/ }
/*49326*/ function buildGridLab(){
/*49327*/   _glClearSheets(); GS.survival=false; GS.boss=null; _glKind=2; _glBuildShapes(); _glBuildWall(); _glBuildPlatforms(); _glBuildMorphButton();
/*49328*/   const b=document.getElementById('gl-build'); if(b) b.style.display='none';   // removed: the physical pad handles morph now
/*49329*/   const sb=document.getElementById('gl-shape'); if(sb)sb.style.display='none';   // replaced by the physical walk-over pad
/*49330*/ }
/*49331*/ function _glOrbitCam(C, P, DIM, dt){
/*49332*/   // The "chef's kiss" planet camera: world-up (always LEVEL, never rolls), only yaws around Y to face whichever
/*49333*/   // side you're on. side.y*=0.35 damps the vertical so top/bottom don't flip it; high angle looks down at the shape.
/*49334*/   if(typeof camera==='undefined') return;
/*49335*/   camera.up.set(0,1,0);
/*49336*/   let side=P.clone().sub(C); side.y*=0.35; if(side.lengthSq()<1) side.set(Math.sin(CAM.yaw),0,Math.cos(CAM.yaw)); side.normalize();
/*49337*/   const eye=C.clone().addScaledVector(side,DIM*3.4); eye.y+=DIM*1.8;
/*49338*/   const ltx=C.x+(P.x-C.x)*0.25, lty=C.y+DIM*0.1+(P.y-C.y)*0.25, ltz=C.z+(P.z-C.z)*0.25;
/*49339*/   if(_glCamLook.lengthSq()<1e-6)_glCamLook.set(ltx,lty,ltz);
/*49340*/   _glCamLook.x+=(ltx-_glCamLook.x)*0.12; _glCamLook.y+=(lty-_glCamLook.y)*0.12; _glCamLook.z+=(ltz-_glCamLook.z)*0.12;
/*49341*/   if(_glCamBlend<1){ _glCamBlend=Math.min(1,_glCamBlend+dt/0.55); const e=_glCamBlend<0.5?2*_glCamBlend*_glCamBlend:1-Math.pow(-2*_glCamBlend+2,2)/2; camera.position.lerpVectors(_glCamFrom,eye,e); }
/*49342*/   else camera.position.lerp(eye,0.16);
/*49343*/   camera.lookAt(_glCamLook.x,_glCamLook.y,_glCamLook.z);
/*49344*/   CAM.focus.set(C.x,C.y,C.z); CAM.tfocus.set(C.x,C.y,C.z); CAM.trauma=Math.max(0,CAM.trauma-dt*3.2);
/*49345*/ }
/*49346*/ function _glFaceCam(C, F, H, P, dt){
/*49347*/   // EDGE-ANCHORED LEVEL camera. Parks at the vertical EDGE between two adjacent side faces (3/4 perspective).
/*49348*/   // While you're on either of that edge's two faces it just re-aims (tilts); only when you cross onto a THIRD face
/*49349*/   // does it swing to a new edge (between the face you left and the one you entered). Top/bottom keep the edge and
/*49350*/   // re-aim only (top adds a slight Y lift; bottom fades the cube). World-up (never rolls).
/*49351*/   if(typeof camera==='undefined') return;
/*49352*/   camera.up.set(0,1,0);
/*49353*/   const ax=Math.abs(F.x),ay=Math.abs(F.y),az=Math.abs(F.z);
/*49354*/   const Fcur=(ax>=ay&&ax>=az)?new THREE.Vector3(Math.sign(F.x)||1,0,0):(ay>=az)?new THREE.Vector3(0,Math.sign(F.y)||1,0):new THREE.Vector3(0,0,Math.sign(F.z)||1);
/*49355*/   _glCubeSeeThru = (Fcur.y < -0.5);
/*49356*/   // 8-SECTION augmented-follow anchor: quantise the player's angle around the vertical axis into 8 sectors
/*49357*/   // (45 deg each) with hysteresis, then EASE the camera to that anchor direction. Crossing a section line
/*49358*/   // (e.g. the centre line of a face) swings the camera toward the next corner. Rotates only around Y,
/*49359*/   // world-up, never rolls -- so it follows the player but stays in the locked-axis style we designed.
/*49360*/   { const px=P.x-C.x, pz=P.z-C.z;
/*49361*/     if(px*px+pz*pz > 4){                                  // skip when essentially on the vertical axis (dead-centre of top/bottom)
/*49362*/       const ang=Math.atan2(pz,px), tgt=new THREE.Vector3(Math.cos(ang),0,Math.sin(ang));   // CONTINUOUS follow: anchor straight to the player's angle around the vertical axis; the lerp below provides the smoothing/lag
/*49363*/       _glEdge.lerp(tgt,0.045); if(_glEdge.lengthSq()<1e-4)_glEdge.copy(tgt); _glEdge.normalize();
/*49364*/     }
/*49365*/   }
/*49366*/   const D=_GL_CAM_D;
/*49367*/   // FACE BLEND: ease the framing from the side edge-anchor up to a high look-down as the (continuous) normal rolls onto the roof.
/*49368*/   // Driven by the live normal F.y -> no frozen "stuck on the side" framing once you reach the top.
/*49369*/   const topness=Math.max(0,Math.min(1,(F.y-0.35)/0.5));
/*49370*/   const roofY=C.y+H;
/*49371*/   const xzk=(H+D*0.86)+((D*0.45)-(H+D*0.86))*topness;       // pull the eye in over the roof as you reach the top
/*49372*/   const eye=C.clone().addScaledVector(_glEdge, xzk);
/*49373*/   eye.y=(C.y+D*0.54)+((roofY+D*1.05)-(C.y+D*0.54))*topness; // mid-height on a side -> high above the roof on top
/*49374*/   // LOOK: shape centre nudged toward the player; nudge harder on the roof so the player stays centred in the look-down
/*49375*/   const NUDGE=0.35+0.4*topness;
/*49376*/   const ltx=C.x+(P.x-C.x)*NUDGE, lty=C.y+(P.y-C.y)*NUDGE, ltz=C.z+(P.z-C.z)*NUDGE;
/*49377*/   if(_glCamLook.lengthSq()<1e-6)_glCamLook.set(ltx,lty,ltz);
/*49378*/   _glCamLook.x+=(ltx-_glCamLook.x)*0.06; _glCamLook.y+=(lty-_glCamLook.y)*0.06; _glCamLook.z+=(ltz-_glCamLook.z)*0.06;
/*49379*/   if(_glCamBlend<1){
/*49380*/     _glCamBlend=Math.min(1,_glCamBlend+dt/0.9); const e=_glCamBlend<0.5?2*_glCamBlend*_glCamBlend:1-Math.pow(-2*_glCamBlend+2,2)/2;
/*49381*/     camera.position.lerpVectors(_glCamFrom,eye,e);
/*49382*/     camera.lookAt(_glCamLookFrom.x+(ltx-_glCamLookFrom.x)*e, _glCamLookFrom.y+(lty-_glCamLookFrom.y)*e, _glCamLookFrom.z+(ltz-_glCamLookFrom.z)*e);   // ease LOOK in sync with position (matches the smooth exit) -> no entry chop
/*49383*/   } else {
/*49384*/     camera.position.lerp(eye,0.07);
/*49385*/     camera.lookAt(_glCamLook.x,_glCamLook.y,_glCamLook.z);
/*49386*/   }
/*49387*/   CAM.focus.copy(_glCamLook); CAM.tfocus.copy(_glCamLook); CAM.trauma=Math.max(0,CAM.trauma-dt*3.2);
/*49388*/ }
/*49389*/ function _glChaseCam(P, N, fwd, dt){
/*49390*/   if(typeof camera==='undefined') return;
/*49391*/   const Nn=N.clone().normalize();
/*49392*/   // trail direction follows the player's facing, kept tangent to the surface (parallel-transported, so crossing a pole never snaps)
/*49393*/   if(_glCamFwd.lengthSq()<1e-6) _glCamFwd.copy(fwd);
/*49394*/   _glCamFwd.lerp(fwd,0.04);
/*49395*/   _glCamFwd.addScaledVector(Nn,-_glCamFwd.dot(Nn));
/*49396*/   if(_glCamFwd.lengthSq()<1e-5){ _glCamFwd.set(0,1,0).addScaledVector(Nn,-Nn.y); if(_glCamFwd.lengthSq()<1e-5)_glCamFwd.set(1,0,0).addScaledVector(Nn,-Nn.x); }
/*49397*/   _glCamFwd.normalize();
/*49398*/   // up eases from whatever it was (world-up on entry) toward the surface normal — never parallel to the view dir, so no 180 gimbal
/*49399*/   _glCamUp.lerp(Nn,0.10); if(_glCamUp.lengthSq()<1e-5)_glCamUp.copy(Nn); _glCamUp.normalize();
/*49400*/   const BACK=220, UP=180, LOOKUP=26, LOOKAHEAD=46;   // ~matches the normal cam (dist 230 / height 200)
/*49401*/   const eye=P.clone().addScaledVector(_glCamFwd,-BACK).addScaledVector(Nn,UP);
/*49402*/   const lx=P.x+_glCamFwd.x*LOOKAHEAD+Nn.x*LOOKUP, ly=P.y+_glCamFwd.y*LOOKAHEAD+Nn.y*LOOKUP, lz=P.z+_glCamFwd.z*LOOKAHEAD+Nn.z*LOOKUP;
/*49403*/   camera.up.copy(_glCamUp);
/*49404*/   if(_glCamBlend<1){ _glCamBlend=Math.min(1,_glCamBlend+dt/0.6); const e=_glCamBlend<0.5?2*_glCamBlend*_glCamBlend:1-Math.pow(-2*_glCamBlend+2,2)/2; camera.position.lerpVectors(_glCamFrom,eye,e); }
/*49405*/   else camera.position.lerp(eye,0.16);
/*49406*/   camera.lookAt(lx,ly,lz);
/*49407*/   CAM.focus.set(P.x,P.y,P.z); CAM.tfocus.set(P.x,P.y,P.z); CAM.trauma=Math.max(0,CAM.trauma-dt*3.2);
/*49408*/ }
/*49409*/ function _glExitGrav(P,V){
/*49410*/   _glGravOn=false; if(player){ player._inPlanetGravity=false; player._onPlatform=false; player._galSpeed=0; }
/*49411*/   if(P&&player){ player.wx=P.x; player.wz=P.z; player.py=Math.max(0,P.y); player.vx=(V?V.x:0)*0.6; player.vz=(V?V.z:0)*0.6; player.pvy=V?V.y:0; }
/*49412*/   _gN.set(0,1,0); if(player) player._wallDashRaw=null; player._aim3DActive=false; if(typeof camera!=='undefined'){ camera.up.set(0,1,0); _glExitFrom.copy(camera.position); _glExitLookFrom.copy(_glCamLook); _glExitBlend=0; }
/*49413*/   if(player){ player._camFocY=4+Math.max(0,player.py)*0.55+Math.max(0,player.py-50)*0.45; CAM.tfocus.set(player.wx,player._camFocY,player.wz); }   // track the player's height on exit and let focus EASE in (no snap)
/*49414*/   if(player){ player._glOrientBlend=0.5; }   // ease the model from planet-aligned back to upright in the flat update (no snap)
/*49415*/ }
/*49416*/ // Self-contained Mario-Galaxy-style gravity well around the lab sphere. Owns the player only while captured.
/*49417*/ function updateLabGravity(dt){
/*49418*/   if(!player) return;
/*49419*/   { const _gd=document.getElementById("grav-dbg"); if(_gd) _gd.remove(); }
/*49420*/   if(!player.alive) return;
/*49421*/   // ════════ CUBE MAGNETIC WALKING (electric boots) ════════
/*49422*/   if(_glMeta && _glMeta.kind==='cube' && _glRoot && _glMorphT < 0.5){
/*49423*/     const C=new THREE.Vector3(_glRoot.position.x,_glRoot.position.y,_glRoot.position.z);
/*49424*/     const H=72, PR=9, surfN=H+PR;
/*49425*/     const P=new THREE.Vector3(player.wx,player.py,player.wz);
/*49426*/     const r0=P.clone().sub(C);
/*49427*/     const cheb=Math.max(Math.abs(r0.x),Math.abs(r0.y),Math.abs(r0.z));
/*49428*/     if(!_glGravOn){                                   // ENTER: jumped/jetted up next to a face
/*49429*/       if(!player._jetting && player.py>18 && cheb < surfN+52 && cheb > H*0.4){
/*49430*/         _glGravOn=true; player._inPlanetGravity=true; _glCamLook.copy(CAM.focus); { const _f=new THREE.Vector3(); camera.getWorldDirection(_f); _glCamLookFrom.copy(camera.position).addScaledVector(_f, camera.position.distanceTo(CAM.focus)||120); } _glCamFrom.copy(camera.position); _glCamBlend=0; { const _ea=Math.atan2(P.z-C.z,P.x-C.x); _glEdge.set(Math.cos(_ea),0,Math.sin(_ea)).normalize(); } { const _cd=P.clone().sub(C); if(_cd.lengthSq()>1) _glCamDir.copy(_cd).normalize(); } if(typeof camera!=='undefined'){ camera.getWorldDirection(_glCamFwd); _glCamUp.copy(camera.up); }
/*49431*/         const ax=Math.abs(r0.x),ay=Math.abs(r0.y),az=Math.abs(r0.z);
/*49432*/         _glCubeN.copy((ax>=ay&&ax>=az)?new THREE.Vector3(Math.sign(r0.x)||1,0,0):(ay>=az)?new THREE.Vector3(0,Math.sign(r0.y)||1,0):new THREE.Vector3(0,0,Math.sign(r0.z)||1));
/*49433*/         _glGVel.set(player.vx||0, player.pvy||0, player.vz||0); gridSheetsBlast(P.x,P.y,P.z,7,60);   // carry momentum into the well (no dead stop) -> arcs onto the face
/*49434*/         for(const m of [player._shadowMesh,player._lineIndicator,player._arrowIndicator]) if(m&&m.material) m.material.opacity=0;
/*49435*/       } else return;
/*49436*/     }
/*49437*/     if(_glCubeN.lengthSq()<0.5) _glCubeN.set(0,1,0);
/*49438*/     let N=_glCubeN.clone();
/*49439*/     let r=P.clone().sub(C); let nC=r.dot(N); let tang=r.clone().addScaledVector(N,-nC);
/*49440*/     const AX=[new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)];
/*49441*/     const grounded = nC <= surfN+2; player._glGrounded=grounded;
/*49442*/     if(player._jetting){ _glExitGrav(P,null); return; }   // JETPACK firing => leave orbit: dislodge & CANCEL trajectory (jetpack-only path from rest). Release within the SOI to be recaptured.
/*49443*/     if(grounded){
/*49444*/       // EDGE WRAP: walked past a face edge -> step onto the adjacent face (walking only)
/*49445*/       let wrapA=null,wrapS=1,over=0;
/*49446*/       for(const a of AX){ if(Math.abs(a.dot(N))>0.5) continue; const c=tang.dot(a),o=Math.abs(c)-H; if(o>over){ over=o; wrapA=a; wrapS=Math.sign(c)||1; } }
/*49447*/       if(wrapA && over>2){ N=wrapA.clone().multiplyScalar(wrapS); _glCubeN.copy(N); r=P.clone().sub(C); nC=r.dot(N); tang=r.clone().addScaledVector(N,-nC); }
/*49448*/       // clamp in-plane to the face (ride the edge, do not fly off)
/*49449*/       for(const a of AX){ if(Math.abs(a.dot(N))>0.5) continue; const c=tang.dot(a),cc=Math.max(-H,Math.min(H,c)); if(cc!==c) tang.addScaledVector(a,cc-c); }
/*49450*/     } else {
/*49451*/       // AIRBORNE: bind to the NEAREST face so a jump arcs over the edge and lands on the next plane (no teleport slam)
/*49452*/       const aX=Math.abs(r.x),aY=Math.abs(r.y),aZ=Math.abs(r.z);
/*49453*/       const Ng=(aX>=aY&&aX>=aZ)?new THREE.Vector3(Math.sign(r.x)||1,0,0):(aY>=aZ)?new THREE.Vector3(0,Math.sign(r.y)||1,0):new THREE.Vector3(0,0,Math.sign(r.z)||1);
/*49454*/       N=Ng; _glCubeN.copy(Ng); nC=r.dot(N); tang=r.clone().addScaledVector(N,-nC);
/*49455*/     }
/*49456*/     // input -> camera-relative direction on the face plane
/*49457*/     let rx=moveIn.x, ry=moveIn.y;
/*49458*/     if(!IS_TOUCH){ if(keys['KeyD']||keys['ArrowRight'])rx+=1; if(keys['KeyA']||keys['ArrowLeft'])rx-=1; if(keys['KeyW']||keys['ArrowUp'])ry-=1; if(keys['KeyS']||keys['ArrowDown'])ry+=1; }
/*49459*/     rx=Math.max(-1,Math.min(1,rx)); ry=Math.max(-1,Math.min(1,ry));
/*49460*/     const inMag=Math.hypot(rx,ry); let tanDir=null;
/*49461*/     if(inMag>0.05){
/*49462*/       const cr=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);   // camera RIGHT (stays stable & horizontal)
/*49463*/       let prr=cr.addScaledVector(N,-cr.dot(N)); if(prr.lengthSq()<1e-5){ prr.crossVectors(N,_glLastTN); } prr.normalize();
/*49464*/       let pf=new THREE.Vector3().crossVectors(N,prr); if(pf.lengthSq()<1e-5){ pf.copy(_glLastTN); pf.addScaledVector(N,-pf.dot(N)); } pf.normalize();   // forward = N x right -> consistent handedness, never flips on the underside
/*49465*/       tanDir=pf.clone().multiplyScalar(-ry).addScaledVector(prr,rx); if(tanDir.lengthSq()>1e-4){ tanDir.normalize(); _glLastTN.copy(pf); } else tanDir=null;
/*49466*/     }
/*49467*/     const ACC=950, MAXS=210, GRAV=720;
/*49468*/     if(grounded){
/*49469*/       if(tanDir) _glGVel.addScaledVector(tanDir, ACC*Math.min(1,inMag)*dt);
/*49470*/       _glGVel.addScaledVector(N,-_glGVel.dot(N));
/*49471*/       if(!tanDir) _glGVel.multiplyScalar(0.80);
/*49472*/       if(_glGVel.length()>MAXS) _glGVel.setLength(MAXS);
/*49473*/       tang.addScaledVector(_glGVel,dt);                 // move in-plane (overshoot triggers wrap next frame)
/*49474*/       P.copy(C).add(tang).addScaledVector(N,surfN);
/*49475*/       player._galSpeed=_glGVel.length();
/*49476*/       player._jetCool=Math.max(0,(player._jetCool||0)-dt); if(player._jetCool<=0) player.boostFuel=Math.min(player.boostMax,player.boostFuel+26*dt);   // recharge only after a short delay
/*49477*/       if(tanDir){ player._glStepT=(player._glStepT||0)-dt; if(player._glStepT<=0){ gridSheetsBlast(P.x,P.y,P.z,3,40); player._glStepT=0.3; } }
/*49478*/       if(player._jumpTapped){ _glGVel.addScaledVector(N,275); player._jumpTapped=false; P.addScaledVector(N,4); gridSheetsBlast(P.x,P.y,P.z,8,60); if(typeof Audio!=='undefined')Audio.blip(300,0.4,'sine',0.14,500); }
/*49479*/       player._jetting=false;   // standing on the cube never jets (aim/shoot only)
/*49480*/     } else {
/*49481*/       /* boost-exit handled before the grounded/airborne split */
/*49482*/       _glGVel.addScaledVector(N,-GRAV*dt);
/*49483*/       if(tanDir) _glGVel.addScaledVector(tanDir,320*Math.min(1,inMag)*dt);
/*49484*/       if(_glGVel.length()>920) _glGVel.setLength(920);
/*49485*/       P.addScaledVector(_glGVel,dt); player._galSpeed=0;
/*49486*/       const r2=P.clone().sub(C), nC2=r2.dot(N); const t2=r2.clone().addScaledVector(N,-nC2);
/*49487*/       let inExt=true; for(const a of AX){ if(Math.abs(a.dot(N))>0.5) continue; if(Math.abs(t2.dot(a))>H+1){ inExt=false; break; } }
/*49488*/       if(nC2<=surfN && inExt){ P.copy(C).add(t2).addScaledVector(N,surfN); _glGVel.addScaledVector(N,-_glGVel.dot(N)); }   // land only when actually over the face
/*49489*/     }
/*49490*/     if(P.clone().sub(C).length() > H*3.6){ _glExitGrav(P,_glGVel); return; }   // EXIT (jet out; a jump stays on the shape)
/*49491*/     player.wx=P.x; player.py=P.y; player.wz=P.z; _gN.copy(N);
/*49492*/     let fwd = tanDir? tanDir.clone() : (_glLastTN.lengthSq()>1e-4?_glLastTN.clone():new THREE.Vector3(1,0,0));
/*49493*/     fwd.addScaledVector(N,-fwd.dot(N)); if(fwd.lengthSq()<1e-4) fwd.set(1,0,0); fwd.normalize();
/*49494*/     const xA=new THREE.Vector3().crossVectors(N,fwd).normalize();
/*49495*/     const tq=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA,N,fwd));
/*49496*/     if(player.model){ player.model.visible=true; player.model.position.set(P.x,P.y,P.z); player.model.quaternion.slerp(tq, grounded?0.22:0.12); }
/*49497*/     _glFaceCam(C, _glCubeN, H, P, dt);
/*49498*/     return;
/*49499*/   }
/*49500*/   const sphereReady = _glMeta && _glMeta.kind==='cube' && _glRoot && _glMorphT>0.6;
/*49501*/   if(!sphereReady){ if(_glGravOn) _glExitGrav(); return; }
/*49502*/   const C=_gsV2.set(_glRoot.position.x,_glRoot.position.y,_glRoot.position.z);
/*49503*/   const R=96, PR=9, surfD=R+PR;
/*49504*/   const P=new THREE.Vector3(player.wx,player.py,player.wz);
/*49505*/   let dist=P.distanceTo(C)||1;
/*49506*/   // ── ENTER: jumped into the well, OR somehow ended up inside the shell ──
/*49507*/   if(!_glGravOn){
/*49508*/     if(!player._jetting && dist < surfD+52 && player.py > 18){   // grab on when you've jumped up to it AND aren't jetting (jetpack keeps you free)
/*49509*/       _glGravOn=true; player._inPlanetGravity=true; _glCamLook.copy(CAM.focus); { const _f=new THREE.Vector3(); camera.getWorldDirection(_f); _glCamLookFrom.copy(camera.position).addScaledVector(_f, camera.position.distanceTo(CAM.focus)||120); } _glCamFrom.copy(camera.position); _glCamBlend=0; { const _ea=Math.atan2(P.z-C.z,P.x-C.x); _glEdge.set(Math.cos(_ea),0,Math.sin(_ea)).normalize(); } { const _cd=P.clone().sub(C); if(_cd.lengthSq()>1) _glCamDir.copy(_cd).normalize(); } if(typeof camera!=='undefined'){ camera.getWorldDirection(_glCamFwd); _glCamUp.copy(camera.up); }   // seed the eased camera handoff on the player's side
/*49510*/       // SNAP onto the surface immediately along a safe normal — never let the player reach the dead centre
/*49511*/       let Nl=P.clone().sub(C);
/*49512*/       if(Nl.lengthSq()<9){ Nl.set(player.vx, Math.max(0.1,player.pvy), player.vz); }   // near centre -> use travel dir (favours up)
/*49513*/       if(Nl.lengthSq()<1e-5) Nl.set(0,1,0);
/*49514*/       Nl.normalize(); _glLastN.copy(Nl);
/*49515*/       // DON'T snap to the surface — keep the player where they are and carry their momentum into the
/*49516*/       // well, so gravity arcs them down onto the shell (no teleport, no camera pop).
/*49517*/       _glGVel.set(player.vx||0, player.pvy||0, player.vz||0);
/*49518*/       gridSheetsBlast(P.x,P.y,P.z,7,60);
/*49519*/       for(const m of [player._shadowMesh,player._lineIndicator,player._arrowIndicator]) if(m&&m.material) m.material.opacity=0;
/*49520*/     } else { return; }
/*49521*/   }
/*49522*/   // safe gravity-up; never degenerate at the dead centre
/*49523*/   let _toC=P.clone().sub(C), _d2=_toC.lengthSq(), N;
/*49524*/   if(_d2>0.25){ N=_toC.multiplyScalar(1/Math.sqrt(_d2)); _glLastN.copy(N); } else { N=_glLastN.clone(); }
/*49525*/   if(P.distanceTo(C) < surfD*0.85){ P.copy(C).addScaledVector(N,surfD); _glGVel.addScaledVector(N,-_glGVel.dot(N)); }  // deep inside -> eject to surface (kills the stuck-at-centre trap)
/*49526*/   const grounded = P.distanceTo(C) <= surfD+1.5; player._glGrounded=grounded;
/*49527*/   if(player._jetting){ _glExitGrav(P,null); return; }   // JETPACK firing => leave orbit: dislodge & CANCEL trajectory (jetpack-only path from rest). Release within the SOI to be recaptured.
/*49528*/   // (movement is planet-relative now -> orbit cam must NOT drive CAM.yaw, or the flat cam inherits a 90deg-rotated yaw on exit)
/*49529*/   // ── input -> tangent (planet-relative: forward = toward the pole, right = east) ──
/*49530*/   let rx=moveIn.x, ry=moveIn.y;
/*49531*/   if(!IS_TOUCH){ if(keys['KeyD']||keys['ArrowRight'])rx+=1; if(keys['KeyA']||keys['ArrowLeft'])rx-=1;
/*49532*/     if(keys['KeyW']||keys['ArrowUp'])ry-=1; if(keys['KeyS']||keys['ArrowDown'])ry+=1; }
/*49533*/   rx=Math.max(-1,Math.min(1,rx)); ry=Math.max(-1,Math.min(1,ry));
/*49534*/   const inMag=Math.hypot(rx,ry); let tan=null;
/*49535*/   if(inMag>0.05){
/*49536*/     // map the stick to the camera's screen axes -> up is always "toward the top of the screen" on every face/pole
/*49537*/     const camRight=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
/*49538*/     let pr=camRight.addScaledVector(N,-camRight.dot(N));
/*49539*/     if(pr.lengthSq()<1e-5){ pr.crossVectors(N,_glLastTN); }   // camera edge-on -> carry last heading
/*49540*/     pr.normalize();
/*49541*/     let pf=new THREE.Vector3().crossVectors(N,pr);            // forward = N x right -> consistent handedness, never flips under the sphere
/*49542*/     if(pf.lengthSq()<1e-5){ pf.copy(_glLastTN); pf.addScaledVector(N,-pf.dot(N)); }
/*49543*/     pf.normalize();
/*49544*/     tan=pf.clone().multiplyScalar(-ry).addScaledVector(pr, rx);             // up = toward top of screen
/*49545*/     if(tan.lengthSq()>1e-4){ tan.normalize(); _glLastTN.copy(pf); } else tan=null;
/*49546*/   }
/*49547*/   const ACC=950, MAXS=260, GRAV=760, FR=0.80;
/*49548*/   if(grounded){
/*49549*/     if(tan) _glGVel.addScaledVector(tan, ACC*Math.min(1,inMag)*dt);
/*49550*/     _glGVel.addScaledVector(N,-_glGVel.dot(N));               // keep purely tangential
/*49551*/     if(!tan) _glGVel.multiplyScalar(FR);
/*49552*/     if(_glGVel.length()>MAXS) _glGVel.setLength(MAXS);
/*49553*/     P.addScaledVector(_glGVel,dt);
/*49554*/     { const _rd=P.clone().sub(C); if(_rd.lengthSq()>0.25){ P.copy(C).addScaledVector(_rd.normalize(),surfD); } else { P.copy(C).addScaledVector(N,surfD); } }   // glue to surface (centre-safe)
/*49555*/     player._galSpeed=_glGVel.length();
/*49556*/     player._jetCool=Math.max(0,(player._jetCool||0)-dt); if(player._jetCool<=0) player.boostFuel=Math.min(player.boostMax,player.boostFuel+26*dt);
/*49557*/     if(tan){ player._glStepT=(player._glStepT||0)-dt; if(player._glStepT<=0){ gridSheetsBlast(P.x,P.y,P.z,3,40); player._glStepT=0.3; } }
/*49558*/     if(player._jumpTapped){ _glGVel.addScaledVector(N,275); P.addScaledVector(N,4);
/*49559*/       player._jumpTapped=false; player._jumpCharge=0; gridSheetsBlast(P.x,P.y,P.z,8,60);
/*49560*/       if(typeof Audio!=='undefined') Audio.blip(300,0.4,'sine',0.14,500); }

// ===== D. updateGridLab -- THE MARIO-GALAXY PLANET LOOP (cube <-> sphere morph, run + jump off, caught in its gravity, orbit, land) (lines 49560-49700) =====
/*49561*/     player._jetting=false;   // standing on the surface never jets — holding the stick is aim/shoot. (To leave: hop, then hold while airborne.)
/*49562*/   } else {
/*49563*/     /* boost-exit handled before the grounded/airborne split */
/*49564*/     if(player._jumpTapped){ player._jumpTapped=false; _glGVel.addScaledVector(N,210); _glExitGrav(P,_glGVel); return; }   // tap jump while airborne -> pop off the planet (reliable dislodge)
/*49565*/     _glGVel.addScaledVector(N,-GRAV*dt);
/*49566*/     if(tan) _glGVel.addScaledVector(tan, 420*Math.min(1,inMag)*dt);
/*49567*/     { const vN=_glGVel.dot(N); const vt=_glGVel.clone().addScaledVector(N,-vN); _glGVel.addScaledVector(vt, -Math.min(0.2, 0.15*dt)); }   // whisper of orbital drag: momentum carries so you can extend a wide orbit, but it still slowly settles (and gravity pulls sub-orbital jumps straight back)
/*49568*/     if(_glGVel.length()>920) _glGVel.setLength(920);
/*49569*/     P.addScaledVector(_glGVel,dt);
/*49570*/     player._galSpeed=0;
/*49571*/     if(P.distanceTo(C) < surfD*0.6){                          // safety: punched deep inside -> shove back out
/*49572*/       let Nl=P.clone().sub(C); if(Nl.lengthSq()<1e-4) Nl.copy(N); Nl.normalize();
/*49573*/       P.copy(C).addScaledVector(Nl,surfD); _glGVel.addScaledVector(Nl,-_glGVel.dot(Nl));
/*49574*/     }
/*49575*/     if(P.distanceTo(C)<=surfD){                               // landed
/*49576*/       const Nl=P.clone().sub(C).normalize(), impact=Math.max(0,-_glGVel.dot(Nl));
/*49577*/       P.copy(C).addScaledVector(Nl,surfD); _glGVel.addScaledVector(Nl,-_glGVel.dot(Nl));
/*49578*/       if(impact>50){ gridSheetsBlast(P.x,P.y,P.z,Math.min(20,4+impact*0.05),70); if(impact>140&&typeof addTrauma==='function')addTrauma(0.07); }
/*49579*/     }
/*49580*/   }
/*49581*/   // ── EXIT: escaped the well ──
/*49582*/   if(P.distanceTo(C) > R*3.4){ _glExitGrav(P,_glGVel); return; }
/*49583*/   player.wx=P.x; player.py=P.y; player.wz=P.z;
/*49584*/   _gN.copy(P.clone().sub(C).normalize());
/*49585*/   // orientation: up = N, forward = travel (or aim)
/*49586*/   let fwd = tan? tan.clone() : new THREE.Vector3(Math.cos(player.aim),0,Math.sin(player.aim));
/*49587*/   fwd.addScaledVector(_gN,-fwd.dot(_gN)); if(fwd.lengthSq()<1e-4) fwd.set(1,0,0); fwd.normalize();
/*49588*/   const xA=new THREE.Vector3().crossVectors(_gN,fwd).normalize();
/*49589*/   const tq=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA,_gN,fwd));
/*49590*/   if(player.model){ player.model.visible=true; player.model.position.set(P.x,P.y,P.z); player.model.quaternion.slerp(tq, grounded?0.25:0.12); }
/*49591*/   _glFaceCam(C, _gN, R, P, dt);
/*49592*/ }
/*49593*/ function updateGridLab(dt){
/*49594*/   // ── always-on debug overlay (fps / spiders / particles / draws) ──
/*49595*/   if(frame%6===0){ let h=document.getElementById('lab-hud');
/*49596*/     if(!h){ h=document.createElement('div'); h.id='lab-hud'; h.style.cssText='position:fixed;right:6px;top:96px;z-index:99998;font:11px/1.45 monospace;color:#7dffce;background:rgba(0,0,0,0.6);padding:5px 9px;border-radius:6px;pointer-events:none;white-space:pre;text-align:right'; document.body.appendChild(h); }
/*49597*/     try{ let pc=0; if(typeof ps!=='undefined'&&ps&&ps.life){ const N=ps.n||0; for(let i=0;i<N;i++) if(ps.life[i]>0) pc++; }
/*49598*/       const ri=renderer.info;
/*49599*/       let _gd=''; try{ if(_glRoot&&_glMeta&&_glMeta.kind==='cube'&&player){ const _cy=_glRoot.position.y, _dd=Math.hypot(player.wx,player.py-_cy,player.wz); _gd='\n— sphere —\nmorphT '+(_glMorphT||0).toFixed(2)+'\ncenterY '+_cy.toFixed(0)+'\ngravOn '+(_glGravOn?1:0)+'\ndist '+_dd.toFixed(0)+'\npy '+player.py.toFixed(0); } }catch(e){}
/*49600*/       h.textContent='fps '+(_perfFps||0).toFixed(0);
/*49601*/     }catch(e){}
/*49602*/   }
/*49603*/   // ── persistent perimeter wall ──
/*49604*/   if(_glWallRoot) _glWallRoot.updateMatrixWorld(true);
/*49605*/   for(const s of _glWallSheets) s.update(dt);
/*49606*/   if(_glWallWarp && _glWallRoot){ _glWallV+=(1-_glWallS)*0.055; _glWallV*=0.80; _glWallS+=_glWallV; _glWallRoot.scale.setScalar(Math.max(0.02,_glWallS)); if(Math.abs(_glWallV)<0.002&&Math.abs(1-_glWallS)<0.008){ _glWallRoot.scale.setScalar(1); _glWallWarp=false; } }
/*49607*/   if(!_glWallWarp && _glWallMeta && player){ const lim=_glWallMeta.R-12, pr=Math.hypot(player.wx,player.wz);
/*49608*/     if(pr>lim){ const n=pr||1,ux=player.wx/n,uz=player.wz/n; player.wx=ux*lim; player.wz=uz*lim; const vr=player.vx*ux+player.vz*uz; if(vr>0){ player.vx-=vr*ux; player.vz-=vr*uz; } }
/*49609*/     if(GS.enemies) for(const e of GS.enemies){ const er=Math.hypot(e.wx,e.wz); if(er>lim){ const n=er||1; e.wx=e.wx/n*lim; e.wz=e.wz/n*lim; if(e.syncMesh)e.syncMesh(); } }
/*49610*/   }
/*49611*/   // ── cover platforms ──
/*49612*/   for(const s of _glPlatSheets) s.update(dt);
/*49613*/   if(_glPlatSheets.length && player && !_glGravOn){
/*49614*/     for(const sh of _glPlatSheets){ if(!sh._platTop) continue;       // land on the raised flat top
/*49615*/       _gsV.set(player.wx, player.py, player.wz); sh.group.worldToLocal(_gsV);
/*49616*/       if(Math.abs(_gsV.x)<sh.hw && Math.abs(_gsV.z)<sh.hd && player.pvy<=0 && _gsV.y<=10 && _gsV.y>-30){
/*49617*/         const impV=player.pvy;
/*49618*/         player.py=sh._platY; player.pvy=0; player._onPlatform=true;
/*49619*/         if(impV<-30){ const p=Math.min(1.8,Math.max(0.3,-impV/100))*9; gridSheetsBlast(player.wx,sh._platY,player.wz,p,150,(typeof _playerGridCol==='function'?_playerGridCol():null),(window._MOVE_GRID_TINT||0.5)); } // landing shockwave paints your colour
/*49620*/       }
/*49621*/     }
/*49622*/   }
/*49623*/   _glUpdateMorphButton(dt);
/*49624*/   // ── center shape ──
/*49625*/   if(_glRoot) _glRoot.updateMatrixWorld(true);
/*49626*/   if(_glSheets.length && _glSheets[0]._morphable){
/*49627*/     if(_glMorphT!==_glMorphTo){                                                  // morph cube <-> sphere live
/*49628*/       _glMorphT += (_glMorphTo>_glMorphT?1:-1)*dt*1.25; _glMorphT=Math.max(0,Math.min(1,_glMorphT));
/*49629*/       if(Math.abs(_glMorphT-_glMorphTo)<0.02) _glMorphT=_glMorphTo;
/*49630*/       const e=_glMorphT<0.5?2*_glMorphT*_glMorphT:1-Math.pow(-2*_glMorphT+2,2)/2;  // easeInOut
/*49631*/       for(const s of _glSheets){ if(!s._morphable)continue;
/*49632*/         for(let i=0;i<s.n;i++){ s.ru[i]=s._cU[i]+(s._sU[i]-s._cU[i])*e; s.rv[i]=s._cV[i]+(s._sV[i]-s._cV[i])*e; s.ry[i]=s._sY[i]*e; }
/*49633*/         s.beat=Math.min(1,s.beat+0.02); }
/*49634*/     }
/*49635*/     const ef=_glMorphT<0.5?2*_glMorphT*_glMorphT:1-Math.pow(-2*_glMorphT+2,2)/2;
/*49636*/     if(_glRoot && _glMeta) _glRoot.position.y = _GL_CUBE_Y + (_GL_SPHERE_Y-_GL_CUBE_Y)*ef;   // float height reflects the morph state (cube low end, sphere high end)
/*49637*/   }
/*49638*/   for(const s of _glSheets) s.update(dt);
/*49639*/   // ── Dimensional warp-in: spring-overshoot scale from a point + node wiggle that grows with size ──
/*49640*/   if(_glWarp && _glRoot){
/*49641*/     _glWarpT+=dt;
/*49642*/     _glWarpV += (1-_glWarpS)*0.055; _glWarpV*=0.80; _glWarpS+=_glWarpV;
/*49643*/     _glRoot.scale.setScalar(Math.max(0.02,_glWarpS));
/*49644*/     const wk=Math.min(Math.abs(_glWarpV)*7,1.4);
/*49645*/     if(wk>0.02){ for(const s of _glSheets){ for(let n=0;n<s.n;n++){ s.vy[n]+=Math.sin(n*2.3+_glWarpT*9)*wk; } s.beat=Math.min(1,s.beat+0.03); } }
/*49646*/     if(Math.abs(_glWarpV)<0.002 && Math.abs(1-_glWarpS)<0.008){ _glRoot.scale.setScalar(1); _glWarp=false; for(const s of _glSheets) s.shock(0,0,3); if(typeof addTrauma==='function')addTrauma(0.03); }
/*49647*/   }
/*49648*/   if(_glMeta&&_glMeta.kind==='cube'&&_glRoot&&GS.bullets){   // subtle gravitational influence — projectiles curve a little near the shape, then fly on (no capture)
/*49649*/     const Cx=_glRoot.position.x,Cy=_glRoot.position.y,Cz=_glRoot.position.z;
/*49650*/     const isSphere=_glMorphT>0.6, RAD=isSphere?96:72, SOI=RAD*3.2, STR=isSphere?560:520;   // both shapes curve projectiles now
/*49651*/     const pull=(b)=>{
/*49652*/       if(!b||b.wx===undefined||b.dead||(b.life!==undefined&&b.life<=0)) return;
/*49653*/       const by=(b.y!==undefined?b.y:9); if(by<40) return;                       // leave flat-arena shots alone
/*49654*/       const dx=Cx-b.wx, dy=Cy-by, dz=Cz-b.wz, d=Math.hypot(dx,dy,dz);
/*49655*/       if(d>SOI || d<RAD*0.4) return;
/*49656*/       const sp=Math.hypot(b.vx,b.vy||0,b.vz)||1, inv=1/(d||1), f=STR*(1-d/SOI)*dt*Math.min(3,Math.max(1,sp/300));   // pull scales with speed so FAST bullets curve like slow rockets
/*49657*/       if(b.vy===undefined)b.vy=0;
/*49658*/       b.vx+=dx*inv*f; b.vy+=dy*inv*f; b.vz+=dz*inv*f;
/*49659*/     };
/*49660*/     for(const b of GS.bullets) pull(b);
/*49661*/     if(GS.missiles) for(const m of GS.missiles) pull(m);
/*49662*/     if(GS.dropBombs) for(const b of GS.dropBombs) pull(b);
/*49663*/   }
/*49664*/   // (sphere bullet-curve removed — shots fire straight off the sphere along the aim)
/*49665*/   updateLabGravity(dt);
/*49666*/   _glGhostOccluders();
/*49667*/   // ── Colliders (disabled mid-warp while the shape is still materialising) ──
/*49668*/   if(_glWarp || !player || !_glMeta) return;
/*49669*/   if(_glGravOn) return;                 // planet gravity owns the player; skip flat colliders
/*49670*/   const M=_glMeta;
/*49671*/   if(M.kind==='platform'){
/*49672*/     if(Math.abs(player.wx)<M.hw && Math.abs(player.wz)<M.hd && player.pvy<=0 && player.py<=M.H+8 && player.py>M.H-44){ const imp=Math.abs(player.pvy); player.py=M.H; player.pvy=0; player._onPlatform=true;
/*49673*/       if(imp>40){ const str=clamp(imp/110,0.1,1.6); gridSheetsBlast(player.wx,M.H,player.wz,str*8,60); if(str>0.4&&typeof addTrauma==='function')addTrauma(str*0.06); } }
/*49674*/   } else if(M.kind==='cube' && _glMorphT<0.12){
/*49675*/     const h=M.h, cy=M.cy, top=cy+h, bottom=cy-h;
/*49676*/     const inXZ=Math.abs(player.wx)<h+2 && Math.abs(player.wz)<h+2;
/*49677*/     if(inXZ && player.pvy<=0 && player.py<=top+10 && player.py>top-12){
/*49678*/       const imp=Math.abs(player.pvy); player.py=top; player.pvy=0; player._onPlatform=true;            // land on top
/*49679*/       if(imp>40){ const str=clamp(imp/110,0.1,1.6); gridSheetsBlast(player.wx,top,player.wz,str*8,60); if(str>0.4&&typeof addTrauma==='function')addTrauma(str*0.06); }
/*49680*/     } else if(inXZ && player.py<=top-12 && player.py>bottom-34){
/*49681*/       const px=h-Math.abs(player.wx), pz=h-Math.abs(player.wz);        // side block — bottom=0 so it works from the ground
/*49682*/       if(px<pz){ player.wx=(player.wx<0?-h:h); player.vx*=0.2; } else { player.wz=(player.wz<0?-h:h); player.vz*=0.2; }
/*49683*/     }
/*49684*/   } else if(M.kind==='wall'){
/*49685*/     if(Math.abs(player.wx)<M.hw && player.py<M.cy+M.hh && Math.abs(player.wz)<12){ player.wz=(player.wz<0?-12:12); player.vz*=0.25; }
/*49686*/   } else if(M.kind==='cylinder'){
/*49687*/     const lim=M.R-12, pr=Math.hypot(player.wx,player.wz);
/*49688*/     if(pr>lim){ const n=pr||1, ux=player.wx/n, uz=player.wz/n; player.wx=ux*lim; player.wz=uz*lim; const vr=player.vx*ux+player.vz*uz; if(vr>0){ player.vx-=vr*ux; player.vz-=vr*uz; } }
/*49689*/     if(GS.enemies){ for(const e of GS.enemies){ const er=Math.hypot(e.wx,e.wz); if(er>lim){ const n=er||1; e.wx=e.wx/n*lim; e.wz=e.wz/n*lim; if(e.syncMesh)e.syncMesh(); } } }
/*49690*/   }
/*49691*/ }
/*49692*/ function _disposeGridLab(hideBtns){ if(hideBtns===undefined)hideBtns=true; _glGravOn=false; if(player)player._inPlanetGravity=false; _glClearSheets(); _glClearWall(); _glClearPlatforms(); _glMeta=null; if(_glMorphBtn){ for(const m of [_glMorphBtn.mesh,_glMorphBtn.ring,_glMorphBtn.glow]) if(m)scene.remove(m); _glMorphBtn=null; } { const _h=document.getElementById('lab-hud'); if(_h)_h.remove(); const _gd=document.getElementById('grav-dbg'); if(_gd)_gd.remove(); }
/*49693*/   if(hideBtns){ const b=document.getElementById('gl-build'); if(b)b.style.display='none'; const sb=document.getElementById('gl-shape'); if(sb)sb.style.display='none'; } }
/*49694*/ window._gridLabBuild=function(){ _glStartWarp(); };                       // WARP: replay the dimension pop-in
/*49695*/ window._gridLabShape=function(){
/*49696*/   const len=_GL_KINDS.length, cur=_GL_KINDS[((_glKind%len)+len)%len];
/*49697*/   if(cur==='cube'){ _glMorphTo=_glMorphTo===1?0:1;                               // morph instead of rebuild
/*49698*/     if(typeof announce==='function') announce(_glMorphTo? 'GRID LAB · CUBE → SPHERE':'GRID LAB · SPHERE → CUBE','#ff9a3c'); return; }
/*49699*/   _glKind++; _glBuildShapes();
/*49700*/ };
