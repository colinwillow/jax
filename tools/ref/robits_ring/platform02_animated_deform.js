    const SURF=_surfAmb, sAmp=(window._SURF_AMP!=null?window._SURF_AMP:20), sK=(window._SURF_K||0.006), sK2=(window._SURF_K2||0.0042), sSpd=(window._SURF_SPD||1.5);
    if(SURF)active=true;
    for(let gi=0;gi<G;gi++){
      if(IDLE) vd[gi]+=iAmp*Math.sin(wR[gi*3]*0.03 + e.t*iSpd + gi*0.6)*dt;
      let v=(vd[gi]+(0-d[gi])*STIFF)*DAMP, dd=d[gi]+v;
      if(dd>_maxdW){dd=_maxdW; v=0;} else if(dd<-_maxdW){dd=-_maxdW; v=0;}
      vd[gi]=v; d[gi]=dd;
      if(!active && (v>0.0015||v<-0.0015||dd>0.01||dd<-0.01)) active=true;
      const g3=gi*3; let dtot=dd;
      if(SURF) dtot += sAmp*Math.sin(wR[g3]*sK - e.t*sSpd) * Math.cos(wR[g3+2]*sK2 - e.t*sSpd*0.6);   // ambient swell -> the raycast reads this too, so you ride it
      const ox=dL[g3]*dtot, oy=dL[g3+1]*dtot, oz=dL[g3+2]*dtot, verts=groups[gi].verts;
      let cr,cg,cb; if(wc){ let t=(dtot<0?-dtot:dtot)*_ws/(e._colScale||COLSCALE); if(t>1)t=1; const seg=t*3, si=seg<2?(seg|0):2, f=seg-si, a=_ADEF_PAL[si], b=_ADEF_PAL[si+1]; cr=(a[0]+(b[0]-a[0])*f)*WB; cg=(a[1]+(b[1]-a[1])*f)*WB; cb=(a[2]+(b[2]-a[2])*f)*WB;   // colour ramps on WORLD displacement (x_ws) — a scaled-up GLB's local wobble is tiny, so without this the colours never changed on the big platform
        if(e._rEdge){ const _re=e._rEdge[gi], vis=(_re>t?_re:t); cr*=vis; cg*=vis; cb*=vis; } }   // radial fade: rim visible, centre invisible — but lit wherever displaced (walked on / warped)
      for(let vi=0;vi<verts.length;vi++){ const iv=verts[vi], i3=iv*3; pos[i3]=rL[i3]+ox; pos[i3+1]=rL[i3+1]+oy; pos[i3+2]=rL[i3+2]+oz; if(wc){ wc[i3]=cr; wc[i3+1]=cg; wc[i3+2]=cb; } }
    }
    e._settled=!active; e.posAttr.needsUpdate=true; if(e.wcol)e.wcol.needsUpdate=true; if(e.mesh.geometry) e.mesh.geometry.boundingSphere=null;
  }
}
window._updateArenaDeformers=_updateArenaDeformers;
// Generalized: load ANY custom GLB, render it as deforming quads (black fill + rainbow wire), place it, and optionally
// register a walkable flat-top collider matching its footprint. opts={pos:{x,z}, y(bottom), size, collide, label, colPad}.
window._arenaAssetCols = window._arenaAssetCols || [];
// ── DRAW-CALL KILLER — deform GLBs are authored as hundreds of tiny separate meshes (each becoming a fill + a wireframe =
//    ~1000+ draw calls for the platform alone, the #1 perf hog per the draw audit). Since they're STATIC and all share one
//    fill material, bake every sub-mesh into ONE indexed geometry up front. The wire/deform/collider code downstream then
//    sees a single mesh and builds a single wire + single deform entry — identical visuals, ~2 draw calls instead of ~1161.
//    Skipped for skinned/animated assets (they need their bones). Disable with window._MERGE_DEFORM=false. ──
function _mergeDeformRoot(root){
  root.updateMatrixWorld(true);
  const meshes=[]; let skinned=false;
  root.traverse(o=>{ if(o.isSkinnedMesh)skinned=true; else if(o.isMesh&&o.geometry&&o.geometry.attributes.position)meshes.push(o); });
  if(skinned||meshes.length<=1) return null;   // nothing to gain / can't safely bake bones
  const rootInv=new THREE.Matrix4().copy(root.matrixWorld).invert();
  const parts=[]; let vTotal=0,iTotal=0; const _m=new THREE.Matrix4(), _nm=new THREE.Matrix3();
  for(const o of meshes){
    let g=o.geometry; if(!g.attributes.normal){ g=g.clone(); g.computeVertexNormals(); }
    const pos=g.attributes.position, nrm=g.attributes.normal, vc=pos.count;
    const idx=g.index?g.index.array:null, ic=idx?idx.length:vc;
    _m.multiplyMatrices(rootInv,o.matrixWorld); _nm.getNormalMatrix(_m);
    parts.push({pos,nrm,idx,vc,ic,m:_m.clone(),nm:_nm.clone()}); vTotal+=vc; iTotal+=ic;
  }
  const P=new Float32Array(vTotal*3), N=new Float32Array(vTotal*3);
  const I=(vTotal>65535)?new Uint32Array(iTotal):new Uint16Array(iTotal);
  let vo=0,io=0; const _v=new THREE.Vector3();
  for(const pt of parts){
    for(let i=0;i<pt.vc;i++){
      _v.set(pt.pos.getX(i),pt.pos.getY(i),pt.pos.getZ(i)).applyMatrix4(pt.m);
      P[(vo+i)*3]=_v.x; P[(vo+i)*3+1]=_v.y; P[(vo+i)*3+2]=_v.z;
      _v.set(pt.nrm.getX(i),pt.nrm.getY(i),pt.nrm.getZ(i)).applyMatrix3(pt.nm); const l=_v.length()||1; _v.multiplyScalar(1/l);
      N[(vo+i)*3]=_v.x; N[(vo+i)*3+1]=_v.y; N[(vo+i)*3+2]=_v.z;
    }
    if(pt.idx){ for(let i=0;i<pt.ic;i++) I[io+i]=pt.idx[i]+vo; } else { for(let i=0;i<pt.ic;i++) I[io+i]=vo+i; }
    vo+=pt.vc; io+=pt.ic;
  }
  const mg=new THREE.BufferGeometry();
  mg.setAttribute('position',new THREE.BufferAttribute(P,3));
  mg.setAttribute('normal',new THREE.BufferAttribute(N,3));
  mg.setIndex(new THREE.BufferAttribute(I,1));
  const merged=new THREE.Mesh(mg, meshes[0].material);
  for(const o of meshes){ if(o.parent)o.parent.remove(o); try{ if(o.geometry&&o.geometry!==mg)o.geometry.dispose(); }catch(_){} }
  root.add(merged);
  console.log('[merge] '+meshes.length+' meshes -> 1  ('+vTotal+' verts)');
  return merged;
}
function _placeDeformAsset(gltf, opts){
  opts=opts||{};
  let root; if(opts.noClone){ root=gltf.scene; } else { try{ root=gltf.scene.clone(true); }catch(_){ root=gltf.scene; } }   // noClone: skinned meshes break under Object3D.clone -> keep the real scene
  if(window._MERGE_DEFORM!==false && !opts.noClone && !opts.animate){ try{ _mergeDeformRoot(root); }catch(e){ console.warn('[merge] failed, using per-mesh',e); } }   // collapse hundreds of static sub-meshes into one BEFORE wire/deform/collider processing
  // BLACK fill behind a glowing QUAD wireframe — matches the grid sheets (fill sits slightly behind the wire via polygonOffset).
  const _fop=(opts.fillOp!=null?opts.fillOp:(window._ADEF_FILL_OP!=null?window._ADEF_FILL_OP:0.5)), _fsolid=_fop>=0.9;   // fillOp near 1 -> write depth so the panel TRULY occludes the busy space behind it (a big floor at 0.5 reads as see-through)
  const FILL=new THREE.MeshBasicMaterial({color:(window._ADEF_FILL!=null?window._ADEF_FILL:0x000000),transparent:!_fsolid,opacity:_fop,side:THREE.DoubleSide,depthWrite:_fsolid,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:2});
  const meshes=[];
  root.traverse(o=>{ if(o.isMesh&&o.geometry){ if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals(); o.material=FILL; o.frustumCulled=false;
    try{ const eidx=(window._ADEF_QUAD_WIRE!==false)?_quadEdgesFromGeo(o.geometry):_edgeIndexFromGeo(o.geometry); const lg=new THREE.BufferGeometry(); lg.setAttribute('position',o.geometry.attributes.position);
      const np=o.geometry.attributes.position.count, wcol=new THREE.BufferAttribute(new Float32Array(np*3),3);   // per-vertex colour -> the wire ramps cyan->magenta by displacement, live
      const c0=_ADEF_PAL[0], wb=(window._ADEF_WIRE_BRIGHT||1.0); for(let i=0;i<np;i++){ wcol.array[i*3]=c0[0]*wb; wcol.array[i*3+1]=c0[1]*wb; wcol.array[i*3+2]=c0[2]*wb; }
      lg.setAttribute('color',wcol); lg.setIndex(eidx);
      const wire=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:(window._ADEF_WIRE_OP||0.95),blending:THREE.AdditiveBlending,depthWrite:false})); wire.frustumCulled=false; wire.renderOrder=2; o.add(wire); o._wcol=wcol; }catch(_){}
    meshes.push(o); } });
  if(!meshes.length){ console.warn('[deform asset] no meshes in',opts.label); return; }
  if(opts.rot){ root.rotation.set(opts.rot.x||0,opts.rot.y||0,opts.rot.z||0); root.updateMatrixWorld(true); }   // safety valve if an export imports sideways (e.g. Z-up)
  let box=new THREE.Box3().setFromObject(root); const size=new THREE.Vector3(); box.getSize(size);
  const maxD=Math.max(size.x,size.y,size.z)||1, sc=(opts.size||170)/maxD; root.scale.setScalar(sc);
  root.updateMatrixWorld(true);
  if(opts.flattenY){ let fb=new THREE.Box3().setFromObject(root); const yext=(fb.max.y-fb.min.y)||1, tgt=(typeof opts.flattenY==='number'?opts.flattenY:40); root.scale.y *= tgt/yext; root.updateMatrixWorld(true); }   // squash the vertical axis to a thin PLATFORM so the walkable top sits on the geometry, not high above it (uniform scaling made it a thick band)
  box=new THREE.Box3().setFromObject(root); const c=box.getCenter(new THREE.Vector3());
  const P=opts.pos||{x:0,z:0}; root.position.x += P.x - c.x; root.position.z += P.z - c.z;
  if(opts.topY!=null) root.position.y += opts.topY - box.max.y;   // seat the walkable TOP at topY (flat platform floor rests its top at ground level, like the disc stage)
  else if(opts.centerY!=null) root.position.y += opts.centerY - (box.min.y+box.max.y)*0.5;   // center the asset's mid-height at centerY (float it), instead of resting its base at y
  else root.position.y += (opts.y!=null?opts.y:0) - box.min.y;
  root.updateMatrixWorld(true); if(typeof scene!=='undefined') scene.add(root);
  box=new THREE.Box3().setFromObject(root); const ctr=box.getCenter(new THREE.Vector3()), rad=box.getSize(new THREE.Vector3()).length()*0.5;
  // noDeform: keep the STATIC quad wireframe (no ripple). The deform's displacement clamp is in LOCAL units, so a tiny native GLB
  // scaled up massively (e.g. the flat platform: 8.5u -> ~1960u = 230x) turns a ±24 local wobble into a ±5500 WORLD explosion that
  // flings the wire across space. For big scaled-up floors, a static neon grid reads far better than that runaway ripple.
  let grpN=0; if(!opts.noDeform){ for(const o of meshes){ o.updateMatrixWorld(true); const en=_buildDeformEntry(o); en.root=root; en.center=ctr.clone(); en.radius=rad; en._label=opts.label; en._surf=!!opts.surf; grpN+=en.groups.length;
    if(opts.reachCap!=null)en._reachCap=opts.reachCap; if(opts.bandCap!=null)en._bandCap=opts.bandCap; if(opts.colScale!=null)en._colScale=opts.colScale;   // per-asset LOCAL ripple + colour tuning (a big-radius floor otherwise ripples/colours across the WHOLE disc instead of locally where you land)
    if(opts.maxd!=null)en._maxd=opts.maxd; if(opts.injectK!=null)en._injectK=opts.injectK;   // per-asset AMPLITUDE (max world displacement) + injection punch — a GROUND floor needs grid-sheet-grade reactivity, not the subtle floating-panel wobble
    if(opts.radialFade){   // GROUND-STYLE VISIBILITY: fade the grid from invisible at the CENTRE to visible at the RIM (a radial gradient), so the platform reads as "invisible floor" but you can always see its edge. The deform still lights it up wherever it's walked on/warped (vis = max(radial, displacement) in the tick).
      const G=en.groups.length, re=new Float32Array(G), cx=en.center.x, cz=en.center.z, R=(opts.radialR||en.radius)||1, pw=(opts.radialPow!=null?opts.radialPow:1.7), inr=(opts.radialInner||0), fl=(opts.radialFloor||0);
      for(let gi=0;gi<G;gi++){ const dx=en.wRest[gi*3]-cx, dz=en.wRest[gi*3+2]-cz; let dr=Math.hypot(dx,dz)/R; if(dr>1)dr=1; let w=(dr<=inr)?0:((dr-inr)/(1-inr||1)); w=Math.pow(w<0?0:w,pw); re[gi]=fl+(1-fl)*w; }
      en._rEdge=re;
      if(en.wcol){ const arr=en.wcol.array; for(let gi=0;gi<G;gi++){ const w=re[gi], vs=en.groups[gi].verts; for(let k=0;k<vs.length;k++){ const i3=vs[k]*3; arr[i3]*=w; arr[i3+1]*=w; arr[i3+2]*=w; } } en.wcol.needsUpdate=true; }   // pre-bake the rest gradient (tick skips settled entries)
    }
    window._arenaDeformers.push(en); } }
  // WALKABLE COLLIDER: a standable flat-top platform matching the footprint (walk on top, jump up through, tap down to drop).
  if(opts.collide){ const pad=(opts.colPad||0), col={x:P.x, z:P.z, hw:(box.max.x-box.min.x)*0.5+pad, hd:(box.max.z-box.min.z)*0.5+pad, top:box.max.y, bottom:box.min.y, _asset:opts.label, _solid:(opts.solid!==false)};
    // BOX SDF (world space) — the ONE primitive every "smart asset" shares: player side-blocking, bullet/rocket ride-up, and reactivity all read it.
    col.sdf=function(px,py,pz){ const qx=Math.abs(px-this.x)-this.hw, qy=Math.abs(py-(this.bottom+this.top)*0.5)-(this.top-this.bottom)*0.5, qz=Math.abs(pz-this.z)-this.hd;
      const ax=Math.max(qx,0),ay=Math.max(qy,0),az=Math.max(qz,0); return Math.hypot(ax,ay,az)+Math.min(0,Math.max(qx,qy,qz)); };
    col.grad=function(px,py,pz,out){ const e=1.2; const d=this.sdf(px,py,pz); out=out||new THREE.Vector3();
      out.set(this.sdf(px+e,py,pz)-this.sdf(px-e,py,pz), this.sdf(px,py+e,pz)-this.sdf(px,py-e,pz), this.sdf(px,py,pz+e)-this.sdf(px,py,pz-e)); const l=out.length()||1; out.multiplyScalar(1/l); return out; };
    if(opts.ring){ let rmin=1e9,rmax=0; const _rv=new THREE.Vector3();   // RING: derive the walkable annulus (inner/outer radius) from the mesh, so the hole stays open (you fall through the middle)
      for(const o of meshes){ const pa=o.geometry.attributes.position; o.updateMatrixWorld(true); for(let i=0;i<pa.count;i++){ _rv.set(pa.getX(i),pa.getY(i),pa.getZ(i)).applyMatrix4(o.matrixWorld); const rr=Math.hypot(_rv.x-P.x,_rv.z-P.z); if(rr<rmin)rmin=rr; if(rr>rmax)rmax=rr; } }
      col.ring={rIn:rmin+(window._RING_IN_PAD||8), rOut:rmax+(window._RING_OUT_PAD||10)}; console.log('[ring] annulus rIn='+Math.round(col.ring.rIn)+' rOut='+Math.round(col.ring.rOut)); }
    if(opts.meshCollide){ col._meshes=meshes; col._surf=!!opts.surf; }   // MESH collider: raycast straight down onto the actual triangles. _surf -> ease the ride height so wave motion isn't jerky.
    window._arenaAssetCols.push(col);   // persistent list the player-landing check consults alongside _cubePlatforms (survives arena rebuilds of that array)
    window._arenaPlatformInfo={x:P.x,z:P.z,top:Math.round(col.top),hw:Math.round(col.hw),hd:Math.round(col.hd)}; }
  if(typeof announce==='function') announce((opts.label||'asset')+' · QUADS · '+grpN+' pts'+(opts.collide?' · WALKABLE':''),'#33e0ff');
  console.log('[deform asset]',opts.label,{pts:grpN,meshes:meshes.length,pos:P,collide:!!opts.collide,top:box.max.y});
  if(opts.animate && gltf.animations && gltf.animations.length){ try{ const mx=new THREE.AnimationMixer(root); const _cl=gltf.animations; let _clip=(window._APLAT_CLIP?_cl.find(c=>c.name===window._APLAT_CLIP):null) || _cl.find(c=>/move|level|loop/i.test(c.name||'')) || _cl.reduce((a,b)=>((b.duration||0)>(a.duration||0)?b:a),_cl[0]); const _act=mx.clipAction(_clip); _act.setLoop(THREE.LoopRepeat,Infinity); _act.play(); window._animPlatMixer=mx; console.log('[platform_02] playing clip:',_clip&&_clip.name,'dur',_clip&&_clip.duration); }catch(e){ console.warn('platform anim',e); } }   // play the ONE real clip (level_move), looped
  if(opts.captureJoints){ const j={}; root.traverse(o=>{ if(o.name&&/powerup/i.test(o.name))j[o.name]=o; }); window._platJoints=j; }   // powerup_* joints -> spawn anchors
  return root;
}
function _spawnDeformGLB(file, cacheKey, enabledFlag, opts){
  if(window[enabledFlag]===false) return;
  if(window[cacheKey]){ try{ _placeDeformAsset(window[cacheKey],opts); }catch(e){ console.warn('deform asset',opts.label,e); } return; }
  try{ const loader=new GLTFLoader(); loader.load(file, g=>{ window[cacheKey]=g; try{ _placeDeformAsset(g,opts); }catch(e){ console.warn('deform asset',opts.label,e); } }, undefined, err=>{ console.warn(file+' load failed:',err); if(typeof announce==='function')announce(opts.label+' FAILED to load','#ff4466'); }); }catch(e){ console.warn(file+' loader:',e); }
}
function _spawnArenaCube(){
  _spawnDeformGLB('models/cube.glb','_cubeAssetGltf','_ARENA_CUBE',{ pos:(window._ADEF_POS||{x:450,z:0}), y:(window._ADEF_Y!=null?window._ADEF_Y:0), size:(window._ADEF_SIZE||170), collide:(window._ADEF_COLLIDE!==false), colPad:(window._ADEF_COLPAD||0), label:'cube.glb' });
}
// ── CORNER WALLS (corner_wall.glb) — STRUCTURAL LEVEL GEOMETRY TEST ──────────────────────────────────────────────
// Four of them stood around the perimeter of the void platform, through the EXACT same pipeline cube.glb uses
// (_spawnDeformGLB -> _placeDeformAsset), so they inherit the whole smart-asset contract for free:
//   · quad wireframe over a translucent fill, cyan->magenta by displacement
//   · welded per-vertex ripple along each face's own averaged normal — shoot one and it deforms where you hit it
//   · a box SDF collider: you can't run through it, you can stand on top, and projectiles ride UP the face
//     (_assetProjStick) instead of dying on it
//   · bots climb it like a building, pickups get pushed out of it, blasts wave through it
// Placed on the four axis directions rather than the diagonals so each wall's collider AABB is EXACT rather than
// an oversized diagonal box — a 45deg wall would block a foot of empty air on each side.
// Knobs: _CORNER_WALLS=false off · _CWALL_N count · _CWALL_SIZE · _CWALL_R_K radius fraction · _CWALL_ROT_OFF spin.
function _spawnCornerWalls(R, topY){
  if(window._CORNER_WALLS===false) return;
  const N=(window._CWALL_N||4), rr=(R||400)*(window._CWALL_R_K!=null?window._CWALL_R_K:0.78);
  const y=(topY||0)+(window._CWALL_DY||0), off=(window._CWALL_ROT_OFF||0), a0=(window._CWALL_A0||0);
  const place=(g)=>{ if(window._platformArena!==true) return;   // the fetch is async — the arena can be gone by the time it lands
    for(let i=0;i<N;i++){ const a=a0+(i/N)*Math.PI*2;
      // rot.y = PI - a puts the panel's thin axis (local X) on the radius and its wide axis (local Z) tangential, so
      // each wall faces the middle of the deck and you can shoot it head-on from anywhere on the platform.
      try{ _placeDeformAsset(g,{ pos:{x:Math.cos(a)*rr, z:Math.sin(a)*rr}, y,
        size:(window._CWALL_SIZE||190), rot:{x:0,y:Math.PI-a+off,z:0},
        collide:true, colPad:(window._CWALL_COLPAD||0), label:'corner_wall.glb#'+i,
        // A FLAT PANEL needs a tighter wave than a cube shell. The default band (0.34 x bounding radius = 43u) is
        // wider than the wall is deep, so one shock swept 83% of its surface into the displacement clamp at once —
        // a slab pulse, not a ripple. Narrow the band and drop the amplitude so it reads like the cube's ripple.
        maxd:(window._CWALL_MAXD!=null?window._CWALL_MAXD:11),
        bandCap:(window._CWALL_BAND!=null?window._CWALL_BAND:26),
        reachCap:(window._CWALL_REACH!=null?window._CWALL_REACH:145) });
      }catch(e){ console.warn('[corner wall]',i,e); } } };
  if(window._cornerWallGltf){ place(window._cornerWallGltf); return; }
  // ONE fetch, four clones — _placeDeformAsset clones the scene per placement, so the four walls are independent
  // deform entries with their own colliders off a single download.
  try{ new GLTFLoader().load('models/corner_wall.glb', g=>{ window._cornerWallGltf=g; place(g); },
    undefined, err=>{ console.warn('corner_wall.glb load failed:',err); if(typeof announce==='function')announce('corner_wall.glb FAILED to load','#ff4466'); });
  }catch(e){ console.warn('corner wall loader:',e); }
}
window._spawnCornerWalls=_spawnCornerWalls;
// RING PLATFORM: sized so its widest span = the arena's SHORTER horizontal dimension (touches the nearer walls), floating centred
// at half the arena height. Deforming quads + a WALKABLE ANNULUS collider (hole open) — perimeter track you can run around.
function _spawnRingPlatform(){
  const C=window._CUBE||_CUBE; const span=Math.min(2*C.hx,2*C.hz)*(window._RING_FIT!=null?window._RING_FIT:0.98);   // shorter of length/width, tiny inset
  const cy=(C.h||650)*(window._RING_Y_FRAC!=null?window._RING_Y_FRAC:0.6);   // centre it vertically at half height
  const _rx=(window._RING_ROT_X!=null?window._RING_ROT_X:0);   // the GLB's own node hierarchy already lays the ring FLAT (Y-up) -> no extra tilt. Set _RING_ROT_X if an export comes in sideways.
  const _flat=(window._RING_THICK!=null?window._RING_THICK:0);   // 0 = keep the model's TRUE shape (walk its real surfaces); set >0 to squash to a thin slab
  _spawnDeformGLB('models/ring_platform.glb','_ringAssetGltf','_ARENA_RING',{ pos:{x:0,z:0}, centerY:cy, size:span, flattenY:(_flat>0?_flat:undefined), collide:true, solid:false, meshCollide:true, rot:{x:_rx,y:(window._RING_ROT_Y||0),z:(window._RING_ROT_Z||0)}, colPad:(window._RING_COLPAD||0), label:'ring_platform.glb' });
}
window._spawnRingPlatform=_spawnRingPlatform;   // console: force-spawn the ring without rebuilding the arena
// SURF PLANE — a big subdivided ground mesh that ROLLS ambient ocean swells (+ your wake/blasts ripple it). It runs through the
// SAME deform + real-mesh raycast collider as the ring, so you literally ride the waves up and down. Toggle: window._spawnSurfPlane().
