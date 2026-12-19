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
  return { ...base, boxes: [...base.boxes,...roofs], decorate: neonFacades };
}

// One instanced batch for window bays, rooflines and inlaid street markings.
function neonFacades(S) {
  const tiles = [];
  const strip = (...args) => tiles.push(args);
  const pink = 0xff479f, blue = 0x51dfff;
  for (const [a,b,c,d,,h,key] of S.T.boxes) {
    if (!key.startsWith('bld') && key !== 'wall') continue;
    for (const z of [b,d]) {
      strip((a+c)/2,h-.55,z,c-a,.19,.12,pink);
      for (let y=2; y<h-1; y+=3) for (let x=a+1.5; x<c-1; x+=2.5)
        strip(x,y,z,1.45,1.2,.09,(x+y)%5 ? blue : pink);
    }
    for (const x of [a,c]) {
      strip(x,h-.55,(b+d)/2,.12,.19,d-b,pink);
      for (let y=2; y<h-1; y+=3) for (let z=b+1.5; z<d-1; z+=2.5)
        strip(x,y,z,.09,1.2,1.45,blue);
    }
  }
  // Pink landing edges lead east across two alleys, then north toward the tower.
  for (const x of [-75,-70,-52,-43]) strip(x,9.04,-93,.24,.06,16,pink);
  for (const z of [-81,-76,-57,-48,-28]) strip(-34,9.04,z,14,.06,.24,pink);
  for (const x of [-125,-103]) strip(x,.04,-177,.14,.04,126,pink);
  for (let z=-239; z<-127; z+=5) strip(-114,.05,z,.22,.04,2,0xe5d7fc);
  for (let i=-5; i<=5; i++) strip(-114+i*2,.05,-126,1.2,.04,3,0xddd8fa);
  const batch = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), tiles.length);
  tiles.forEach(([x,y,z,w,h,d,color],i) => {
    const [wx,wz] = secTf(S,x,z);
    batch.setMatrixAt(i,new THREE.Matrix4().makeScale(w,h,d).setPosition(wx,S.O[1]+y,wz));
    batch.setColorAt(i,new THREE.Color(color));
  });
  S.group.add(batch);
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
