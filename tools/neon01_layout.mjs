// Check the authored jump sequence without loading WebGL.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const part = name => readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
const world = part('12s_world1');
const tables = world.slice(world.indexOf('const W1Base ='),world.indexOf('/* BLOCKOUT COLOURS'));
const load = search => runInNewContext(part('12s_neon01')+'\n'+tables+'\nW1T',{location:{search},URLSearchParams});
const original = load('?sb=world1');
const district = load('?sb=neon01&go=1');
assert.equal(district.size,480);
const route = district.boxes.slice(-4);
assert.equal(route.length,4);
assert.equal(district.boxes.filter(row=>row[6]==='wall').length,3);
assert.ok(!district.boxes.some(([a,b,c,d,y])=>a < -111 && c > -117 && b < -178.5 && d > -181.5 && y < 5));
route.unshift(original.boxes.find(([x,z])=>x===-99 && z===-105));
for (const [i, gap] of [5,9,5,9].entries()) {
  const a=route[i], b=route[i+1], axis=i<2?0:1;
  assert.equal(a[5],b[5]);
  assert.equal(b[axis]-a[axis+2],gap);
  assert.ok(Math.min(a[3-axis],b[3-axis])-Math.max(a[1-axis],b[1-axis])>=6);
}
for (const roof of route.slice(1)) {
  for (const box of original.boxes) {
    if (box[5]<=roof[4] || box[4]>=roof[5]) continue;
    assert.ok(roof[0]>=box[2] || roof[2]<=box[0] || roof[1]>=box[3] || roof[3]<=box[1]);
  }
}
console.log('Neon District: 480 m sector, four level roof gaps (5/9/5/9 m), no overlapping buildings');

// Check the actual lift motion at phone and desktop timesteps. Ground contact
// carries the rider, jumping releases them and the lower deck can be recalled.
const {motion,zs}=runInNewContext(part('12s_neon01')+'\n({motion:neonPulseMotion,zs:NEON_LINE})',{location:{search:'?sb=neon01'},URLSearchParams});
assert.equal(zs[1]-zs[0]-8,4.5);
assert.equal(zs[2]-zs[1]-8,8.5);
for(const fps of [24,30,60,120]){
  const decks=zs.map((z,i)=>({z,top:[.16,5,9][i],collider:{max:{}},
    matrix:{makeTranslation(x,y,z){this.y=y;}}}));
  const step=motion(decks,[0,0,1600]);
  const rider={pos:{x:-114,y:.16,z:1600+zs[0]},grounded:true};
  const run=(n)=>{
    for(let i=0;i<n*fps;i++){
      step(rider,1/fps);
      for(const d of decks.slice(0,2)) {
        assert.equal(d.top,d.collider.max.y);
        assert.equal(d.top,d.matrix.y);
      }
    }
  };
  run(2);
  assert.ok(Math.abs(rider.pos.y-5)<1e-5);
  rider.pos.z=1600+zs[1];
  run(2);
  assert.ok(Math.abs(rider.pos.y-9)<1e-5);
  assert.equal(decks[0].top,.16);
  rider.grounded=false;
  run(3);
  assert.ok(Math.abs(rider.pos.y-9)<1e-5);
  assert.ok(Math.abs(decks[1].top-5)<1e-5);
}
console.log('Pulse line: synchronized deck and collision, carry, release and return at 24/30/60/120 Hz');
