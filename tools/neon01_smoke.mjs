import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const {chromium} = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8000/index.html?sb=neon01&go=1&noacct');
  await page.waitForFunction(()=> window.JAX?.w1?.W1.err || (window.JAX?.w1?.inst?.P && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold),null,{timeout:900000});
  await page.waitForTimeout(5000);
  await page.screenshot({path:'/tmp/neon01.png'});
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
