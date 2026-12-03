// The students' game pages must never zoom (2026-12-02: phones kept zooming in and out until students could not play).
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const dist=path.join(__dirname,'../dist');
const GAMES=['hook','rescue','heist','paint','pirate'];
const guard=fs.readFileSync(path.join(dist,'touch-guard.js'),'utf8');

test('every game page for students loads the touch guard first (before its styles and scripts)', () => {
  for(const g of GAMES){
    const html=fs.readFileSync(path.join(dist,g,'index.html'),'utf8');
    const at=html.indexOf('<script src="../touch-guard.js?v=__V__"></script>');assert.ok(at>0,g+': loads the guard');
    assert.ok(at>html.indexOf('name="viewport"'),g+': after the viewport line');
    for(const tag of ['<link rel="stylesheet"','<script src="./'])assert.ok(at<html.indexOf(tag),g+': before '+tag);
    assert.match(html,/user-scalable=no/,g+': still says no zooming (most Android browsers listen)');
  }
  const wf=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8');
  for(const g of GAMES)assert.ok(wf.includes(`dist/${g}/index.html`),g+': the deploy stamps its version');
});

test('the guard: no zoom gestures (touch-action, iPhone gesture events, several fingers, a quick second tap), a way back when zoomed anyway', () => {
  for(const s of ['touch-action:pan-x pan-y','gesturestart','gesturechange','touchmove','e.touches.length>1','dblclick','touchend','visualViewport','tg-free','#tgZoom','电脑版网站'])
    assert.ok(guard.includes(s),s);
  assert.ok(/addEventListener\('touchmove'.*\},opt\);/.test(guard)&&/opt=\{passive:false,capture:true\}/.test(guard),'touchmove can be stopped (not passive)');
});

test('each game draws its canvas for the real screen (fewer pixels when the page is shown smaller, as in 「电脑版网站」)', () => {
  for(const f of ['heist/player.js','paint/player.js','hook/player.js','rescue/stage.js'])
    assert.ok(fs.readFileSync(path.join(dist,f),'utf8').includes('TouchGuard.scale()'),f);
});

// The guard's own reckoning, in a pretend browser
function browser({sw,sh,cw,ch,scale=1,vw=cw,coarse=true,mobile}){
  const listeners=[];const doc={readyState:'complete',documentElement:{clientWidth:cw,clientHeight:ch,classList:{add(){},remove(){}}},
    head:{appendChild(){}},body:{classList:{contains:()=>false},appendChild(){}},createElement:()=>({style:{},set textContent(v){},set innerHTML(v){},querySelector:()=>({}),remove(){}}),
    addEventListener:(t)=>listeners.push(t)};
  const w={document:doc,screen:{width:sw,height:sh},innerWidth:cw,innerHeight:ch,visualViewport:{scale,width:vw,height:ch,offsetLeft:0,offsetTop:0,addEventListener(){}},
    matchMedia:()=>({matches:coarse}),navigator:{userAgent:'x',userAgentData:mobile==null?undefined:{mobile}},sessionStorage:{getItem:()=>'1',setItem(){}},setInterval(){}};
  w.window=w;vm.runInNewContext(guard,w);return {TG:w.TouchGuard,listeners};
}
test('「电脑版网站」 on a phone is noticed; a normal phone, a tablet or a computer is not; the drawing scale follows the page', () => {
  const phone=browser({sw:412,sh:915,cw:412,ch:915});assert.equal(phone.TG.desktop(),false);assert.equal(phone.TG.scale(),1);
  assert.ok(['gesturestart','touchmove','dblclick','touchend'].every(t=>phone.listeners.includes(t)));
  assert.equal(browser({sw:412,sh:915,cw:915,ch:412}).TG.desktop(),false,'a phone held sideways');
  const desk=browser({sw:412,sh:915,cw:980,ch:2178,scale:412/980});assert.equal(desk.TG.desktop(),true,'desktop site, upright');
  assert.ok(Math.abs(desk.TG.scale()-412/980)<1e-9,'drawn at the real screen size');
  const zoomed=browser({sw:412,sh:915,cw:980,ch:2178,scale:412/980*2,vw:490});assert.ok(Math.abs(zoomed.TG.scale()-412/980)<1e-9,'zooming in does not change it');assert.equal(zoomed.TG.zoomed(),true);
  assert.equal(browser({sw:412,sh:915,cw:980,ch:441,scale:915/980,mobile:false}).TG.desktop(),true,'desktop site, sideways (the browser says it is not a phone)');
  assert.equal(browser({sw:800,sh:1280,cw:1280,ch:800,mobile:false}).TG.desktop(),false,'a tablet');
  assert.equal(browser({sw:1920,sh:1080,cw:1920,ch:950,coarse:false,mobile:false}).TG.desktop(),false,'a computer');
});
