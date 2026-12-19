import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const {chromium} = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route(/src\/12r_court\.js/,async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:await response.text()+'\n;window.neonTest={player,cells,explode,THREE,CONSD};\n'});
  });
  await page.addInitScript(()=>{localStorage.setItem('jax.fpschip','0');localStorage.setItem('jax.spkc','0');});
  await page.goto('http://127.0.0.1:8000/index.html?sb=neon01&go=1&noacct');
  await page.waitForFunction(()=> window.JAX?.w1?.W1.err || (window.JAX?.w1?.inst?.P && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold),null,{timeout:900000});
  const probe = await page.evaluate(async()=>{
    const {W1,inst:S}=JAX.w1;
    if(W1.err) throw Error(W1.err);
    const {player,cells,explode,THREE}=window.neonTest;
    window.neonTest.CONSD.ph=null;
    JAX.w1.place(false);
    const wait=async n=>{for(let i=0;i<n;i++) await new Promise(requestAnimationFrame);};
    JAX.dt=1/30; await wait(14);
    const point=(x,y,z)=>new THREE.Vector3(x,y,z).add(new THREE.Vector3(...S.O));
    const before=cells.size;
    explode(point(-114,1,-181.25),2.3);
    const after=cells.size;
    const gate=S.neon;
    const closed=gate.stop.min.y;
    player.pos.copy(point(-114,.1,-239)); player.vel.set(0,0,0);
    JAX.camHook=cam=>{cam.position.copy(point(-114,3,-243));cam.lookAt(point(-114,3.6,-225));};
    await wait(15);
    return {before,after,closed,err:W1.err};
  });
  console.log(probe);
  await page.addStyleTag({content:'body > :not(canvas) {visibility:hidden!important}'});
  await page.setViewportSize({width:760,height:500});
  await page.waitForTimeout(3000);
  await page.screenshot({path:'/tmp/relay-final.png',timeout:90000});
  const gate=await page.evaluate(()=>{
    const {inst:S}=JAX.w1;
    const visitor={pos:S.neon.plate.getWorldPosition(new window.neonTest.THREE.Vector3())};
    for(let i=0;i<60;i++) S.neon.tick(visitor,1/30);
    return [S.neon.stop.min.y,S.neon.shutter.position.y];
  });
  console.log(gate);
  assert.ok(probe.before>probe.after);
  assert.equal(probe.closed,0);
  assert.deepEqual(gate,[7.1,7.1]);
  await page.screenshot({path:'/tmp/relay-open.png'});
  const result=await page.evaluate(()=>{
    const {W1,inst:S,beat}=JAX.w1;
    if(W1.err) throw Error(W1.err);
    const pads=S.P.pads;
    const state=()=>[...pads.launchers.map(l=>l.live),pads.exit.live];
    const states=[state()];
    for(const id of ['fight1','cube','sphere','core','hive']) {beat(id);states.push(state());}
    return {log:S.P.log,size:S.T.size,placed:W1.placed,states};
  });
  console.log(result,errors);
  assert.deepEqual(errors,[]);
  assert.equal(result.size,480);
  assert.equal(result.placed,true);
  assert.deepEqual(result.log,['cube ok','sphere ok','core ok','pads ok']);
  assert.deepEqual(result.states.map(row=>row.filter(Boolean).length),[0,2,3,4,4,5]);
} finally {await browser.close();}
