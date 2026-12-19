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
  const city=kit(root), box=city.box;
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
    box(x,h-.52,z,w+.65,.72,l+.65,ink);
    box(x,h-.47,z,w+.71,.14,l+.71,accent);
    box(x,h-.1,z,w+.28,.22,l+.28,steel);
    if (!detail) return;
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
  function transit(dt) {
    distance=(distance+dt*16)%trackLength;
    cars.forEach((car,i)=>{
      const {p,yaw}=frame((distance-i*11.4)/trackLength);
      car.position.copy(p); car.position.y+=2.52; car.rotation.y=yaw;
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
  city.finish();
  let phase=0;
  S.neon={tick(P,dt) {
    transit(dt);
    const p=P.pos;
    if (!phase && Math.abs(p.x-S.O[0]-center)<2.05 && Math.abs(p.z-S.O[2]+235)<2.05 && Math.abs(p.y-S.O[1])<1.1) {
      phase=.001; plate.group.position.y=.04; message('GATE ONLINE','#70ffff');
      sfxSet('chime',.8,1,1);
    }
    for(const [i,r] of rotors.entries()) r.rotation.z+=dt*(i===1?-1:1)*(phase?2.8:.5);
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
  pad.finish();frame.finish();door.finish();
  return rotors;
}
