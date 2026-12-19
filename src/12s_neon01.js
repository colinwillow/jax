// Neon District. Keep the local +Z street aligned with the start bridge.
const neon01 = new URLSearchParams(location.search).get('sb') === 'neon01';
function neonLayout(base) {
  // Reuse the measured sector frame, encounters, jump approach and flight paths.
  // Optional roof route from the east corner of the crossing. At 6.8 m/s the
  // 5 m alley takes a running jump, the 9 m alley takes a double jump.
  const roofs = [
    [-70,-105,-52,-81,.2,9,'bldL'],
    [-43,-105,-25,-81,.2,9,'bldL'],
    [-43,-76,-25,-57,.2,9,'bldL'],
    [-43,-48,-25,-28,.2,9,'bldL']
  ];
  // Leave an actual opening for the breakable infill. A solid box behind the
  // bricks would still block Cyan after the weapon hit.
  const boxes=base.boxes.flatMap(row=>row[6]!=='wall'?[row]:[
    [-126,-181.5,-117,-178.5,0,9,'wall'],
    [-111,-181.5,-102,-178.5,0,9,'wall'],
    [-117,-181.5,-111,-178.5,5,9,'wall']
  ]);
  return { ...base, boxes: [...boxes,...roofs], decorate: neonFacades };
}

function neonConnect(S) {
  const gates = { base: 'fight1', tower: 'fight1', cube: 'cube', sphere: 'sphere' };
  for (const launch of S.P.pads.launchers) {
    const beat = gates[launch.id.split(':').pop()];
    if (!beat) continue;
    lchLive(launch,S.done.has(beat));
    secOn(S,beat,() => lchLive(launch,true));
  }
}

// Relay 01. Local positions are in the sector frame. Keep static trim in one
// batch and moving assemblies in their own local frames.
function neonFacades(S) {
  const root = new THREE.Group();
  root.position.set(...S.O);
  S.group.add(root);
  const ink=0x171526, iron=0x373249, steel=0x615974, edge=0x988999;
  const pink=0xff439e, ice=0x67efff, gold=0xffaa43, white=0xffeddb;
  const cube = new THREE.BoxGeometry();
  // A shared enamel panel texture. Mipmaps soften the small fasteners at distance.
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=256;
  const brush=sheet.getContext('2d');
  const enamel=brush.createLinearGradient(0,0,0,256);
  enamel.addColorStop(0,'#fff'); enamel.addColorStop(.15,'#eee');
  enamel.addColorStop(.86,'#dadada'); enamel.addColorStop(1,'#aaa');
  brush.fillStyle=enamel; brush.fillRect(0,0,256,256);
  let seed=14;
  const noise=()=> (seed=seed*16807%2147483647)/2147483647;
  brush.fillStyle='rgba(22,16,45,.08)';
  for(let i=0;i<3200;i++) brush.fillRect(noise()*256,noise()*256,noise()*5,1);
  for(const [margin,color] of [[1,'#666'],[4,'#fff'],[9,'#aaa']]) {
    brush.strokeStyle=color; brush.lineWidth=2;
    brush.strokeRect(margin,margin,256-2*margin,256-2*margin);
  }
  for(const x of [18,238]) for (const y of [18,238]) {
    brush.fillStyle='#777'; brush.fillRect(x-4,y-4,8,8);
    brush.fillStyle='#fff'; brush.fillRect(x-3,y-3,6,3);
  }
  const atlas=new THREE.CanvasTexture(sheet);
  atlas.colorSpace=THREE.SRGBColorSpace;
  const paint = new THREE.MeshBasicMaterial({map:atlas});
  // Bake the top light and cool shadow into the panel normals.
  const colors=[];
  for (let i=0;i<24;i++) {
    const n=cube.attributes.normal, v=.62+.31*n.getY(i)+.15*n.getX(i)-.08*n.getZ(i);
    colors.push(v,v,Math.min(1,v+.08));
  }
  cube.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  paint.vertexColors=true;
  function kit(parent,x=0,y=0,z=0) {
    const group=new THREE.Group(), rows=[];
    group.position.set(x,y,z);
    parent.add(group);
    const box=(x,y,z,w,h,d,col,angle=0)=>rows.push([x,y,z,w,h,d,col,angle]);
    function finish() {
      const mesh=new THREE.InstancedMesh(cube,paint,rows.length), m=new THREE.Matrix4();
      rows.forEach(([x,y,z,w,h,d,col,angle],i)=>{
        mesh.setMatrixAt(i,m.makeRotationZ(angle).scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z));
        const tint=new THREE.Color(col);
        if ([ice,pink,gold,white].includes(col)) tint.multiplyScalar(2.1);
        mesh.setColorAt(i,tint);
      });
      group.add(mesh);
      return mesh;
    }
    return {box,finish,group};
  }
  const city=kit(root), close=new Map();
  let box=city.box;
  // Keep silhouettes and roof lights in one batch. Fine facade trim is
  // submitted only for the blocks near the camera.
  function trimAt(x,z) {
    const key=Math.floor(x/104)+','+Math.floor(z/104);
    if(!close.has(key)) close.set(key,kit(root));
    return close.get(key).box;
  }
  // Staggered industrial blocks around the original route. Keep the two
  // approach streets and the northeast exit corridor clear.
  const solid=(x,y,z,w,h,d)=>{
    const st={min:new THREE.Vector3(x-w/2,y,z-d/2).add(root.position),
      max:new THREE.Vector3(x+w/2,y+h,z+d/2).add(root.position),m:null,surf:'metal',w1:S.id};
    STATIC.push(st); S.statics.push(st); return st;
  };
  function building(a,b,c,d,h,detail) {
    const x=(a+c)/2,z=(b+d)/2,w=c-a,l=d-b;
    const accent=(a+b)%3 ? pink : ice;
    box(x,h/2,z,w+.03,h,l+.03,iron);
    for(const s of [-1,1]) for(const t of [-1,1])
      box(x+s*(w/2-.3),h/2,z+t*(l/2-.3),.93,h,.93,ink);
    // Keep a lit crown on distant buildings even after the bays cull.
    if(!detail) for(const sign of [-1,1]) {
      box(x,h-2,z+sign*l/2,w-3,.55,.21,0x3c9db2);
      box(x+sign*w/2,h-2,z,.21,.55,l-3,0x3c9db2);
    }
    box=trimAt(x,z);
    for(let y=1.9;y<h-.8;y+=detail?3.3:5) {
      box(x,y-.99,z,w+.34,.37,l+.34,ink);
      for(const sign of [-1,1]) {
        const front=z+sign*l/2, side=x+sign*w/2;
        box(x,y,front,w-1.4,1.8,.16,ink);
        box(side,y,z,.16,1.8,l-1.4,ink);
        for(let u=2;u<w-1;u+=detail?2.3:4)
          box(a+u,y,front,detail?1.53:2.8,1.15,.22,Math.sin(u*y+a)>.05?ice:0x345272);
        for(let u=2;u<l-1;u+=detail?2.3:4)
          box(side,y,b+u,.22,1.18,detail?1.4:2.8,Math.sin(u*y+b)>.1?accent:0x403b63);
      }
    }
    const trim=box;
    box=city.box;
    box(x,h-.52,z,w+.65,.72,l+.65,ink);
    box(x,h-.47,z,w+.71,.14,l+.71,accent);
    box(x,h-.1,z,w+.28,.22,l+.28,steel);
    if (!detail) return;
    box=trim;
    // Street-level roller doors, louvered returns and a striped rain hood.
    const facade=b-.26;
    box(x,1.7,facade,6.6,3.4,.32,ink);
    for(let j=0;j<10;j++) box(x,.22+j*.29,facade-.2,5.3,.25,.18,steel);
    box(x,3.5,facade-.22,7,.32,1,edge);
    for(let i=-3;i<=3;i++) box(x+i,3.32,facade-.61,.89,.09,.12,i%2?gold:ink);
    for(let j=0;j<6;j++) box(a+2.5,1.1+j*.26,facade,1.95,.14,.42,steel);
    for(const s of [-1,1]) {
      box(x+s*3,1.65,facade-.21,.18,2.9,.14,ice);
      box(x+s*(w/2-.6),h+.09,z,.45,.16,l-.8,steel);
    }
    // Service cabinets, cooling fins and antennae sit away from the landing lips.
    const rx=x+w*.21, rz=z+l*.21;
    box(rx,h+.8,rz,4,1.6,3,iron); solid(rx,h,rz,4,1.6,3);
    box(rx,h+1.63,rz,4.2,.16,3.15,edge);
    for(let i=-3;i<=3;i++) box(rx+i*.41,h+.83,rz-1.55,.2,1,.15,ink);
    box(rx+1.5,h+3,rz,.14,3,.14,steel);
    box(rx+1.5,h+4.5,rz,.26,.35,.26,pink);
    for(const s of [-1,1]) {
      const sx=x+s*(w/2-.96);
      box(sx,h*.5,b-.18,.5,h-.7,.46,steel);
      for(let y=1;y<h-1;y+=2) box(sx,y,b-.39,.69,.22,.21,edge);
    }
    box=city.box;
  }
  for(const [a,b,c,d,,h,key] of S.T.boxes)
    if(key.startsWith('bld')) building(a,b,c,d,h,true);
  for(const x of [-171,-57,57,171]) for(const z of [-171,-57,57,171]) {
    const side=x<0?-1:1;
    const bx=x+side*25, bz=z+((x+z)%4?19:-19);
    const h=13+Math.abs(x*3+z*7)%26;
    if(x===-57 && z<0) continue;
    building(bx-14,bz-12,bx+14,bz+12,h,false);
    solid(bx,.2,bz,28,h-.2,24);
  }
  // Alternating jump sequence across the roof tops.
  for(const x of [-75,-70,-52,-43]) box(x,9.05,-93,.24,.08,16,pink);
  for(const z of [-81,-76,-57,-48,-28]) box(-34,9.05,z,14,.08,.24,pink);
  // Break up the large empty roof planes with maintenance access tiles.
  for (const [a,b,c,d,,h,key] of S.T.boxes) if(key.startsWith('bld')) {
    const box=trimAt((a+c)/2,(b+d)/2);
    const nx=Math.ceil((c-a)/4), nz=Math.ceil((d-b)/4);
    const w=(c-a)/nx,l=(d-b)/nz;
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++)
      box(a+w*(i+.5),h+.015,b+l*(j+.5),w-.045,.03,l-.045,(i+j)%3?steel:0x524e6e);
  }
  // Boulevard paving, recessed channels, crosswalks and utility lamps.
  for(const side of [-1,1]) {
    const x=-114+side*10;
    box(x,.045,-177,.26,.04,126,ice);
    for(let z=-238;z<-124;z+=4) {
      box(x+side*1.15,.07,z,1.84,.08,3.91,steel);
      box(x+side*.5,.12,z,.23,.05,2.8,ink);
    }
    for(let z=-214;z<-124;z+=21) {
      const sx=x+side*1.2;
      box(sx,2.7,z,.22,5.4,.22,ink);
      box(sx-side*.86,5.4,z,2.1,.22,.44,steel);
      box(sx-side*1.3,5.23,z,1.2,.14,.38,white);
      box(sx,.57,z,.54,1.14,.54,iron);
      box(sx,1.1,z,.58,.14,.58,gold);
    }
  }
  for(let z=-239;z<-126;z+=5) box(-114,.05,z,.16,.035,2,white);
  for(let i=-5;i<=5;i++) box(-114+i*1.7,.055,-126,1,.04,3,0xb6adcc);
  // Actual breakable cells: player weapons, structure collapse and debris use
  // the same grid as free roam. Nothing solid is hidden behind these walls.
  const blocks=(x,z,w,h,d,opts={})=>buildBox(x+S.O[0],0,z+S.O[2],w,h,d,
    (i,j,k)=>j===1||j===Math.round(h*2)-1?gold:(i+j+k)%3?0x9d5035:0xc97947,opts);
  for (const x of [-125,-108]) blocks(x,-208,5,3,1);
  blocks(-117,-198,6,2,1);
  for (const x of [-146,-98]) blocks(x,-234,9,6,8,{hollow:true,windows:true,door:{w:5,h:6}});
  for (const x of [-126,-107]) blocks(x,-143,5,2.5,1);
  blocks(-117,-181.5,6,5,1);
  cellsDirty();
  // Relay gate with a geared rotor, split lifting leaves and a pressure switch.
  const gate=-225, center=-114;
  const shutter=kit(root,center,0,gate);
  const stop=solid(center,0,gate,12,7,1);
  for(const s of [-1,1]) {
    const x=center+s*9;
    solid(x,0,gate,6,13,4);
    box(x,6.5,gate,6,13,4,iron);
    box(x,12.6,gate,6.4,.5,4.4,edge);
    for(const u of [-1,1]) {
      box(x+u*2.46,6.3,gate-2,.62,12.6,.86,ink);
      box(x+u*2.46,6.3,gate-2.46,.17,10.6,.12,pink);
    }
    for(let j=0;j<8;j++) box(x,1+j*.43,gate-2.2,3.76,.23,.54,steel);
  }
  box(center,8.4,gate,13,2.8,3.8,ink);
  solid(center,7,gate,12,2.8,3.8);
  box(center,7.25,gate-2,12,.2,.3,ice);
  // Roof-mounted bus bars and staggered exhaust stacks silhouette the gate.
  for (const s of [-1,1]) {
    const x=center+s*9;
    for (let i=0;i<3;i++) {
      const height=1.5+i*.72, ax=x+s*(i-1)*1.4;
      box(ax,13+height/2,gate,1.14,height,1.65,iron);
      box(ax,13+height,gate,1.3,.18,1.76,steel);
      box(ax,12.7+height,gate,1.2,.16,1.7,gold);
      box(ax,11,gate-2.05,.95,1.33,.23,ink);
      for(let j=0;j<3;j++) box(ax,10.62+j*.35,gate-2.21,.71,.11,.13,ice);
    }
    for(let j=0;j<6;j++) {
      box(x+s*2.54,1+j*1.9,gate-2.21,1,.48,.81,edge);
      box(x-s*2.6,1+j*1.9,gate-2.21,.95,.37,.75,steel);
    }
    // Sagging power lines built from short segments between the stacks.
    for(let i=0;i<20;i++) {
      const t=i/20,u=(i+1)/20;
      const y=v=>14.6+s*.38-8*v*(1-v);
      box(center-9+(i+.5)*.9,(y(t)+y(u))/2,gate+s*.52,
        Math.hypot(.9,y(u)-y(t))+.03,.105,.105,s===1?ink:pink,Math.atan2(y(u)-y(t),.9));
    }
  }
  // The arrival arch frames the relay from the drop pad.
  for(const s of [-1,1]) {
    const x=center+s*5;
    box(x,4,-244,1.6,9,2,iron);
    box(x,4,-245,.55,8,.28,ice);
    box(x,7.9,-244,2.1,1.2,2.6,steel);
    box(x-s*1.5,9.4,-244,4,1,1.8,iron,-s*.68);
    box(x-s*1.5,9.4,-245,3.8,.16,.22,pink,-s*.68);
    for(let n=0;n<5;n++) box(x,1+n*.63,-245.2,1.85,.23,.28,steel);
  }
  box(center,10.6,-244,4.5,.8,1.8,ink);
  box(center,10.6,-245,4.2,.23,.23,pink);
  // Break up the flat wall run with panel seams and luminous rising arrows.
  for(const s of [-1,1]) for(let i=0;i<3;i++) for(let j=0;j<3;j++)
    box(center+s*(4.5+i*3),1.5+j*3,-181.54,2.96,2.96,.12,(i+j)%2?iron:steel);
  box(center,7,-181.54,6,4,.12,iron);
  for(let i=-4;i<=4;i++) box(center+i*.61,5.46,-181.65,.34,.78,.1,gold,-.36);
  for(const i of [-10,-7,7,10]) box(center+i,4.5,-181.63,.19,9,.1,gold);
  for(const lane of [-6,6]) for(const s of [-1,1]) for(let j=0;j<4;j++)
    box(center+lane+s*.97,1+j*2,-181.72,2.23,.32,.1,ice,-s*.53);
  const plate=kit(root,center,.17,-235);
  const rotors=neonMachinery(root,shutter.group,plate.group);
  const sign=document.createElement('canvas');
  sign.width=1024; sign.height=192;
  const ctx=sign.getContext('2d'), map=new THREE.CanvasTexture(sign);
  map.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(11.7,2.2),new THREE.MeshBasicMaterial({map}));
  panel.rotation.y=Math.PI; panel.position.set(center,8.55,gate-2.04); root.add(panel);
  function message(label,color) {
    ctx.fillStyle='#110e1f'; ctx.fillRect(0,0,1024,192);
    ctx.textAlign='center';ctx.fillStyle=color;ctx.font='bold 39px monospace';
    ctx.fillText('N E O N   /   R E L A Y    0 1',512,54);
    ctx.font='900 88px sans-serif'; ctx.fillText(label,512,151,970); map.needsUpdate=true;
  }
  message('STEP ON PAD','#ff78c9');
  // Night line. The suspended tram bends around the approach and crosses
  // above the workshop roofs. Each car follows the tangent independently.
  const track=new THREE.CatmullRomCurve3([
    [-208,26,-202],[-166,26,-211],[-136,26,-207],[-91,26,-178],
    [-65,26,-177],[-41,26,-196],[-55,26,-219],[-124,26,-237],[-204,26,-228]
  ].map(p=>new THREE.Vector3(...p)),true);
  const trackLength=track.getLength();
  function frame(t) {
    const u=(t+1)%1, f=track.getTangentAt(u);
    return {p:track.getPointAt(u),yaw:Math.atan2(f.x,f.z)};
  }
  const railRows=[];
  function railPart(pos,yaw,offset,y,w,h,d,col) {
    railRows.push([pos.x+offset*Math.cos(yaw),pos.y+y,pos.z-offset*Math.sin(yaw),w,h,d,col,yaw]);
  }
  const spans=112, step=trackLength/spans;
  for(let i=0;i<spans;i++) {
    const {p,yaw}=frame(i/spans);
    railPart(p,yaw,0,0,4.6,1.25,step+.65,iron);
    railPart(p,yaw,0,-.71,2.8,.28,step+.4,ink);
    for(const s of [-1,1]) {
      railPart(p,yaw,2.24*s,.32,.32,.22,step+.65,i%6?ice:ink);
      railPart(p,yaw,s*1.51,-.78,.24,.26,step+.45,steel);
    }
    if(i%3===0) railPart(p,yaw,0,-.93,1.64,.09,.37,white);
    solid(p.x,25.35,p.z,4.3,1.3,4.3);
  }
  const rails=new THREE.InstancedMesh(cube,paint,railRows.length);
  railRows.forEach(([x,y,z,w,h,d,col,yaw],i)=>{
    rails.setMatrixAt(i,new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z));
    rails.setColorAt(i,new THREE.Color(col));
  });
  root.add(rails);
  // The train is scenery. Its motor housings, long side glass and individual
  // station lights share the same material as the street.
  const cars=[];
  for(let i=0;i<3;i++) {
    const car=kit(root);
    car.box(0,0,0,3.6,3.1,10,iron);
    car.box(0,1.6,0,3.1,.29,9.2,steel);
    car.box(0,-1.6,0,3,.4,9,ink);
    for(const s of [-1,1]) {
      car.box(s*1.82,-.81,0,.1,.26,10,pink);
      for(let j=-2;j<=2;j++) car.box(s*1.82,.51,j*1.91,.1,1.25,1.62,j===0?gold:ice);
      car.box(s*1.32,-.9,5.05,.54,.32,.14,white);
      car.box(0,.5,s*5,3.1,1.28,.13,0x243b60);
    }
    car.finish(); cars.push(car.group);
  }
  let distance=65;
  // Sample the rail once. Avoid per-frame tangent probes and temporary vectors.
  const pathSamples=Array.from({length:512},(_,i)=>frame(i/512).p);
  function transit(dt) {
    distance=(distance+dt*16)%trackLength;
    cars.forEach((car,i)=>{
      const u=((distance-i*11.4+trackLength)%trackLength)*512/trackLength;
      const n=Math.floor(u), a=pathSamples[n], b=pathSamples[(n+1)%512];
      car.position.lerpVectors(a,b,u-n); car.position.y+=2.52;
      car.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
    });
  }
  transit(0);
  // World-space asphalt and concrete use the game's existing painted maps.
  for(const m of S.cells) {
    const walk=m.material===W1.mats.kerb;
    if(!walk && m.material!==W1.mats.road) continue;
    const {position,uv}=m.geometry.attributes;
    for(let i=0;i<position.count;i++) uv.setXY(i,position.getX(i)/9,position.getZ(i)/9);
    m.material.map=walk?STREETTEX.walk:STREETTEX.asphalt;
    m.material.color.setHex(walk?0x9991ad:0x858199);
    m.material.needsUpdate=true;
  }
  // Soft pools under the street lamps and machinery, batched as a single pass.
  const glow=document.createElement('canvas'); glow.width=glow.height=128;
  const gc=glow.getContext('2d'), halo=gc.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,'#ffffff');halo.addColorStop(.4,'#ffffff77');halo.addColorStop(1,'#ffffff00');
  gc.fillStyle=halo;gc.fillRect(0,0,128,128);
  const pools=[];
  for(const s of [-1,1]) {
    for(let z=-214;z<-124;z+=21) pools.push([center+s*8.5,z,9,14,0x716094]);
    pools.push([center+s*7,-228,9,14,0x992b61],[center+s*4,-237,7,12,0x265d87]);
  }
  const lights=new THREE.InstancedMesh(new THREE.PlaneGeometry().rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(glow),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),pools.length);
  pools.forEach(([x,z,w,d,c],i)=>{
    lights.setMatrixAt(i,new THREE.Matrix4().makeScale(w,1,d).setPosition(x,.08,z));
    lights.setColorAt(i,new THREE.Color(c));
  });
  root.add(lights);
  const pulse=neonPulseLine(S,root,solid,paint);
  city.finish();
  const trimMeshes=Array.from(close.values(),batch=>{
    const mesh=batch.finish();
    mesh.computeBoundingSphere();
    return mesh;
  });
  function cull(view) {
    const dx=view.x-S.O[0], dy=view.y-S.O[1], dz=view.z-S.O[2];
    for(const mesh of trimMeshes) {
      const {center:c,radius}=mesh.boundingSphere;
      mesh.visible=(dx-c.x)**2+(dy-c.y)**2+(dz-c.z)**2 < (radius+93)**2;
    }
    const nearby=(dx+114)**2+(dy-6)**2+(dz+158)**2<135**2;
    pulse.visual.visible=nearby;
    pulse.launch.g.visible=nearby;
  }
  let phase=0;
  S.neon={pulse,cull,tick(P,dt) {
    cull(camera.position);
    if (!GF.local && Math.abs(P.pos.z-S.O[2]+158)<110) pulse.advance(P,dt);
    transit(dt);
    const p=P.pos;
    if (!phase && Math.abs(p.x-S.O[0]-center)<2.05 && Math.abs(p.z-S.O[2]+235)<2.05 && Math.abs(p.y-S.O[1])<1.1) {
      phase=.001; plate.group.position.y=.04; message('GATE ONLINE','#70ffff');
      sfxSet('chime',.8,1,1);
    }
    const spin=dt*(phase?2.8:.5);
    rotors[0].rotation.z+=spin;
    rotors[1].rotation.z-=spin;
    if(phase>0 && phase<1) {
      phase=Math.min(1,phase+dt*.65);
      const lift=7.1*phase*phase*(3-2*phase);
      shutter.group.position.y=lift;
      stop.min.y=S.O[1]+lift; stop.max.y=stop.min.y+7;
    }
  },stop,plate:plate.group,shutter:shutter.group};
}
// A studio reflection map keeps the moving metal readable through the game's
// night cycle without adding dynamic lights or a per-frame environment capture.
function neonMachinery(root,shutter,plate) {
  const V=THREE.Vector3, TAU=Math.PI*2;
  const pixels=new Uint8Array(256*256*4);
  for(let j=0;j<256;j++) for(let i=0;i<256;i++) {
    const x=i/127.5-1,y=j/127.5-1,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const u=2*x*z,v=2*y*z;
    const sky=.23+.31*Math.max(0,v)+.48*Math.exp(-15*(v-.39)**2);
    const glint=1.5*Math.exp(-240*(v-.69)**2)+.44*Math.exp(-115*(v+.47)**2);
    const left=Math.exp(-36*(u+.74)**2),right=Math.exp(-40*(u-.75)**2);
    const l=sky+glint,grain=.98+.02*Math.sin(i*13+j*23);
    [l+right*.89,l*.98+left*.55,l*1.08+left+right*.59].forEach((c,k)=>{
      pixels[(j*256+i)*4+k]=Math.min(255,255*grain*c);
    });
    pixels[(j*256+i)*4+3]=255;
  }
  const env=new THREE.DataTexture(pixels,256,256);
  env.magFilter=env.minFilter=THREE.LinearFilter;env.needsUpdate=true;
  const metal=new THREE.MeshMatcapMaterial({matcap:env,vertexColors:true,side:THREE.DoubleSide});
  const lit=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const gun=0x4e4b67,silver=0xb1b4cd,black=0x201e32,brass=0xe39350,cyan=0x63ecff,rose=0xff439e;
  function shop(parent) {
    const batches=[[],[]];
    function add(geo,c,glow=false) {
      const g=geo.index?geo.toNonIndexed():geo;
      const tint=new THREE.Color(c).multiplyScalar(glow?2:1);
      const colors=new Float32Array(g.attributes.position.count*3);
      for(let i=0;i<colors.length;i+=3) tint.toArray(colors,i);
      g.setAttribute('color',new THREE.BufferAttribute(colors,3));
      batches[+glow].push(g);
    }
    function finish() {
      batches.forEach((list,i)=>{
        if(!list.length)return;
        const mesh=new THREE.Mesh(mergeGeometries(list),i?lit:metal);
        parent.add(mesh);
      });
    }
    function shell(points,depth,bevel=.045) {
      const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
      return new THREE.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1});
    }
    function tube(points,r,c,glow=false) {
      const path=new THREE.CatmullRomCurve3(points.map(p=>new V(...p)));
      add(new THREE.TubeGeometry(path,24,r,8,false),c,glow);
    }
    return {add,finish,shell,tube};
  }
  const frame=shop(root), door=shop(shutter),rotors=[];
  const cylinder=(r,d,x,y,z,n=48)=>new THREE.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2).translate(x,y,z);
  const ring=(r,w,x,y,z)=>new THREE.TorusGeometry(r,w,8,56).translate(x,y,z);
  for(const s of [-1,1]) {
    const x=-114+s*9,y=7.35,z=-227.95;
    // Turned intake lip with a recessed black throat and segmented ceramic collar.
    const lip=[[1.88,.24],[1.89,-.13],[1.94,-.36],[2.09,-.48],[2.34,-.49],[2.48,-.39],[2.62,-.1],[2.64,.42],[2.42,.67],[1.88,.24]];
    frame.add(new THREE.LatheGeometry(lip.map(([r,h])=>new THREE.Vector2(r,h)),64).rotateX(Math.PI/2).translate(x,y,z),silver);
    frame.add(cylinder(2,.12,x,y,z+.21),black);
    frame.add(ring(1.94,.046,x,y,z-.35),cyan,true);
    frame.add(ring(2.45,.065,x,y,z-.42),gun);
    for(let i=0;i<16;i++) {
      const a=i*TAU/16;
      frame.add(cylinder(.085,.1,x+Math.cos(a)*2.23,y+Math.sin(a)*2.23,z-.51,6),black);
      frame.add(new THREE.TorusGeometry(2.59,.134,6,8,.31).rotateZ(a).translate(x,y,z-.2),i%4?gun:brass);
    }
    const rotor=new THREE.Group();root.add(rotor);rotor.position.set(x,y,z);rotors.push(rotor);
    const impeller=shop(rotor);
    // Cambered blades sweep backwards from the shaft. Twist the chord as
    // the radius increases so each face catches the reflected light.
    for(let k=0;k<13;k++) {
      const verts=[],indices=[];
      for(let i=0;i<=10;i++) for(let j=0;j<=4;j++) {
        const t=i/10,q=j/4,r=.4+t*1.45,a=k*TAU/13+.62*t*t+q*(.67-.25*t);
        verts.push(r*Math.cos(a),r*Math.sin(a),-.12+.38*(q-.5)*(1-.48*t)-.09*Math.sin(q*Math.PI));
        const n=i*5+j;
        if(i&&j) indices.push(n-6,n-1,n,n-6,n,n-5);
      }
      const blade=new THREE.BufferGeometry();
      blade.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
      blade.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(verts.length/3*2),2));
      blade.setIndex(indices);blade.computeVertexNormals();impeller.add(blade,silver);
    }
    impeller.add(new THREE.SphereGeometry(.59,24,12).translate(0,0,-.15),gun);
    impeller.add(ring(.49,.055,0,0,-.48),brass);
    impeller.add(cylinder(.29,.18,0,0,-.75,8),black);
    impeller.add(ring(.18,.038,0,0,-.86),rose,true);
    impeller.finish();
    // Paired coolant loops, forked buttresses and slotted heat sinks.
    for(const q of [-1,1]) {
      const dx=q*2.1;
      const path=[[x+dx,0,-227.7],[x+dx,3.9,-227.7],[x+q*2.91,5.8,-227.7],
        [x+q*2.96,9.4,-227.7],[x+dx,11.2,-227.7],[x+dx,13.9,-226.5],[x+dx,14,-224]];
      frame.tube(path,.22,brass);
      frame.tube(path.map(([a,b,c])=>[a+q*.32,b,c]),.115,silver);
      frame.add(frame.shell([[0,0],[1.25,0],[1.25,1],[.69,3.42],[.69,4.76],[0,4.2]],1.55,.1)
        .scale(q,1,1).translate(x+q*1.34,.09,-228.44),gun);
    }
    for(let i=0;i<7;i++) frame.add(new THREE.BoxGeometry(2.5,.12,.62).rotateX(-.36).translate(x,1+i*.37,-227.56),silver);
    // Armored shutter leaves, lower impact shoes and inset ribs.
    const plateGeo=[[.13,.25],[4.71,.25],[5.65,1.22],[5.65,5.74],[4.72,6.74],[.13,6.74]];
    door.add(door.shell(plateGeo,.23,.1).scale(s,1,1).translate(0,0,-.84),gun);
    for(let j=0;j<4;j++) {
      const panel=[[.38,0],[4.25,0],[5.28,.56],[5.28,1.24],[1.2,1.24],[.38,.81]];
      door.add(door.shell(panel,.12,.055).scale(s,1,1).translate(0,.6+1.51*j,-1.07),silver);
      for(let k=0;k<3;k++) door.add(new THREE.BoxGeometry(2.6,.07,.04).translate(3.23*s,1.14+j*1.51+k*.16,-1.15),black);
    }
    door.add(new THREE.BoxGeometry(.095,6.3,.1).translate(s*.22,3.5,-1.18),rose,true);
  }
  door.add(cylinder(1.72,.26,0,3.45,-1.22,12),black);
  door.add(ring(1.52,.11,0,3.45,-1.4),brass);
  door.add(ring(1.29,.04,0,3.45,-1.41),rose,true);
  for(let i=0;i<2;i++) for(const s of [-1,1])
    door.add(new THREE.BoxGeometry(.94,.19,.1).rotateZ(-s*.55).translate(s*.37,3.16+i*.58,-1.45),rose,true);
  // A hydraulic floor plunger with concentric luminous tracks.
  const pad=shop(plate);
  pad.add(new THREE.CylinderGeometry(1.88,2.07,.21,32),gun);
  pad.add(new THREE.CylinderGeometry(1.46,1.56,.1,16).translate(0,.13,0),silver);
  for(const r of [1.65,.91]) pad.add(ring(r,.07,0,0,0).rotateX(Math.PI/2).translate(0,.18,0),rose,true);
  // The relay's sister substations flank the rhythm crossing. Swept copper
  // bus ducts and glow strips bend around projecting inspection galleries.
  const bays=shop(root);
  for(const side of [-1,1]) {
    const x=-114+15*side, z=side<0?-143:-139, h=side<0?10:12;
    for(const dy of [-3.8,-.8]) {
      const pts=[[x,h+dy,z-7],[x-side*1.5,h+dy,z-6],[x-side*2,h+dy,z],
        [x-side*1.5,h+dy,z+6],[x,h+dy,z+7]];
      bays.tube(pts,.28,gun);
      bays.tube(pts.map(([a,b,c])=>[a-side*.25,b+.11,c]),.087,side<0?rose:cyan,true);
    }
    for(let i=-3;i<=3;i++) {
      const dx=1.95-.052*i*i;
      bays.add(new THREE.CylinderGeometry(.09,.13,3.1,6).translate(x-side*dx,h-2.35,z+2*i),silver);
    }
    for(const dz of [-8,8]) {
      bays.tube([[x+side*3,h+1,z+dz],[x,h+.85,z+dz],[x-side*.7,h-1,z+dz],
        [x-side*.7,2,z+dz],[x-side*1.1,.6,z+dz],[x-side*2,.4,z+dz]],.26,brass);
    }
    // Recessed inset glass follows the curved edge of the canopy.
    bays.add(new THREE.CylinderGeometry(26,26,2.62,18,1,true,-side*Math.PI/2-.25,.5)
      .translate(x+side*24.2,h-2.3,z),0x315776);
  }
  bays.finish();
  pad.finish();frame.finish();door.finish();
  return rotors;
}

// Pulse line. The deck is eight metres across. Edge gaps of 4.5 and 8.5 m
// leave 1.2 and 1.5 m of margin at a run (docs/MOVE_TABLE.md).
const NEON_LINE=[-170,-157.5,-141];
function neonPulseMotion(decks,origin) {
  let cycle=0, charge=0;
  const ease=t=>t*t*(3-2*t);
  return function advance(P,dt) {
    const x=P.pos.x-origin[0]+114, z=P.pos.z-origin[2], y=P.pos.y-origin[1];
    const standing=i=>P.grounded && Math.abs(y-decks[i].top)<.19 &&
      Math.abs(x)<4.24 && Math.abs(z-NEON_LINE[i])<4.24;
    // First lift stays up for the approach. Stepping off onto the street
    // calls it back. A player jumping from the wall can land on it too.
    const ride=standing(0), board=standing(1);
    const call=ride || (Math.abs(x)<5 && Math.abs(z-NEON_LINE[0])<5 && y>1);
    charge=Math.min(1,Math.max(0,charge+dt*(call ? .68 : -.9)));
    cycle=(cycle+dt)%7;
    const stroke=Math.min(1,Math.max(0,Math.min((cycle-2)/1.5,(7-cycle)/1.5)));
    function move(d,top,rider) {
      if(rider) P.pos.y+=top-d.top;
      d.top=top;
      d.matrix.makeTranslation(-114,top,d.z);
      d.collider.max.y=origin[1]+top;

    }
    move(decks[0],.16+4.84*ease(charge),ride);
    move(decks[1],5+4*ease(stroke),board);
  };
}

function neonPulseLine(S,root,solid,paint) {
  // Shared chamfered deck, concentric actuator sleeves and luminous indexing
  // marks. Only the group transforms move. No mesh rebuild on the stroke.
  const parts=[], marks=[];
  function part(g,color,lit=false) {
    const geo=g.index?g.toNonIndexed():g, c=new THREE.Color(lit?0xffffff:color).multiplyScalar(lit?1.7:1);
    const a=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)c.toArray(a,i);
    geo.setAttribute('color',new THREE.BufferAttribute(a,3));
    (lit?marks:parts).push(geo);
  }
  const corners=[[-3.4,-4],[3.4,-4],[4,-3.4],[4,3.4],[3.4,4],[-3.4,4],[-4,3.4],[-4,-3.4]];
  const shape=new THREE.Shape(corners.map(([x,z])=>new THREE.Vector2(x,z)));
  function layer(scale,y,h,c,lit) {
    const g=new THREE.ExtrudeGeometry(shape,{depth:h,bevelSegments:1,bevelSize:.045,bevelThickness:.035});
    part(g.rotateX(-Math.PI/2).scale(scale,1,scale).translate(0,y,0),c,lit);
  }
  layer(1,-.83,.59,0x38324f);
  layer(.998,-.23,.08,0xff409d,true);
  layer(.99,-.14,.105,0x8a819c);
  const sleeve=(r,y,h,c)=>part(new THREE.CylinderGeometry(r,r,h,24).translate(0,y,0),c);
  sleeve(3.55,-.93,.32,0x211e35);
  sleeve(3.2,-1.15,.28,0xbdb5cd);
  sleeve(2.82,-5.3,8.1,0x47475e);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    part(new THREE.BoxGeometry(.38,7.95,.32).translate(0,-5.3,2.84).rotateY(a),0xa68768);
    part(new THREE.BoxGeometry(.18,7.81,.1).translate(0,-5.3,3.03).rotateY(a),0x62eeff,true);
    part(new THREE.BoxGeometry(.23,.05,.66).translate(0,.045,2.81).rotateY(a),0xff65bb,true);
  }
  for(const r of [2.24,3.36])
    part(new THREE.TorusGeometry(r,.062,5,40).rotateX(Math.PI/2).translate(0,.055,0),0xff55ba,true);
  for(const s of [-1,1]) for(const z of [-.58,.58])
    part(new THREE.BoxGeometry(1.67,.06,.34).rotateY(s*.57).translate(s*.68,.07,z),0xffecba,true);
  // Broken brass skirt and recessed vents around the motor.
  for(let i=0;i<8;i++) {
    const yaw=Math.PI*i/4;
    part(new THREE.TorusGeometry(3.16,.16,5,7,.57).rotateZ(yaw).rotateX(Math.PI/2).translate(0,-1.29,0),0xda965b);
    if(i<4) for(const s of [-1,1])
      part(new THREE.BoxGeometry(.36,.28,.15).translate(s*.49,-.52,4).rotateY(yaw*2),0x221b39);
  }
  part(new THREE.TorusGeometry(3.47,.105,6,32).rotateX(Math.PI/2).translate(0,-.94,0),0xffab44,true);
  const visual=new THREE.Group();
  root.add(visual);
  const body=new THREE.InstancedMesh(mergeGeometries(parts),paint,3);
  const signal=new THREE.InstancedMesh(mergeGeometries(marks),new THREE.MeshBasicMaterial({vertexColors:true}),3);
  visual.add(body,signal);
  const decks=NEON_LINE.map((z,i)=>{
    const top=[.16,5,9][i];
    return {top,z,matrix:new THREE.Matrix4().makeTranslation(-114,top,z),
      collider:solid(-114,-.2,z,8,top+.2,8)};
  });
  // Both batches have the same three translations. Fixed bounds enclose
  // the entire stroke so the low starting pose never culls a raised lift.
  signal.instanceMatrix=body.instanceMatrix;
  for(const mesh of [body,signal]) mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(-114,1,-156),24);
  const point=(x,y,z)=>new THREE.Vector3(...S.O).add(new THREE.Vector3(x,y,z));
  const launch=lchMake({id:S.id+':pulse',p:point(-114,9,-141),to:{p:point(-114,.35,-119)},apex:5,steerR:2});
  const motion=neonPulseMotion(decks,S.O);
  const tint=new THREE.Color(0xff65bb);
  for(let i=0;i<3;i++) {
    body.setMatrixAt(i,decks[i].matrix);
    signal.setColorAt(i,tint);
  }
  let previous=-1;
  return {decks,visual,body,launch,advance(P,dt){
    const a=decks[0].top,b=decks[1].top;
    motion(P,dt);
    if(a!==decks[0].top || b!==decks[1].top) {
      for(let i=0;i<2;i++) body.setMatrixAt(i,decks[i].matrix);
      body.instanceMatrix.needsUpdate=true;
    }
    const state=decks[1].top>8.7?2:decks[1].top<5.3?0:1;
    if(previous!==state) {
      // Cool cyan at boarding, amber in transit, pink for the double jump.
      signal.setColorAt(1,tint.setHex([0x67ffff,0xffac51,0xff479f][state]));
      signal.instanceColor.needsUpdate=true;
      previous=state;
    }
  }};
}
