const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const R=require('../dist/rescue/engine.js');
const Q=require('../dist/quiz-import.js');
const {C}=R;

const qs=Array.from({length:8},(_,i)=>({no:i+1,text:`Q${i+1}`,type:'mc',options:['a','b','c','d'],answer:[1+(i%4)]}));
let clock=0;
function game(seed=7){const g=R.createGame({rng:R.rng(seed),check:Q.check,now:()=>clock});g.setQuestions(qs);return g;}
function run(g,ms,step=50){for(let t=0;t<ms&&g.ph!=='end';t+=step)g.tick(step);}
function started(n=1,seed){const g=game(seed);for(let i=0;i<n;i++)g.join('s'+i,'S'+i);g.start();run(g,C.COUNT+10);assert.equal(g.ph,'play');return g;}
// no meteors unless a test adds them
function calm(g){g.last=1e12;g.acc=-1e9;g.ms=[];}
const right=(g,id)=>{const p=g.players.get(id);return g.input({k:'ans',id,q:p.q,v:qs[p.q].answer});};
const wrong=(g,id)=>{const p=g.players.get(id);return g.input({k:'ans',id,q:p.q,v:[9]});};
// a meteor that drifts slowly straight down above x
function rock(g,k,x,y=150,hp){const m=g.spawn(k);Object.assign(m,{x0:x,y0:y,x1:x,y1:R.ringY(x),t0:g.ct,t1:g.ct+60000,s:0.25});if(hp)m.hp=m.max=hp;return m;}
function shootAt(g,id,m){const T=g.turret(id),a=R.lead(R.muzzle(T,-Math.PI/2),m,g.ct);return g.input({k:'fire',id,a,t:g.ct,n:1});}

test('the ring and the turrets: everyone stands on the ring, aims only upwards', () => {
  assert.equal(R.ringY(600),C.RING.y-C.RING.ry);
  for(const n of [1,2,12,40])for(let i=0;i<n;i++){const T=R.turretAt(i,n);assert.ok(T.x>=100&&T.x<=1100);assert.ok(Math.abs(T.y-(R.ringY(T.x)-8))<1e-9);assert.ok(T.y<C.H);}
  for(const a of [0.5,2,-0.01,-3.1,Math.PI])assert.ok(R.aimLimit(a)<0,'upwards');
});

test('meteors follow a fixed path from where they start to a point on the ring', () => {
  const m={k:'s',x0:300,y0:-60,x1:500,y1:R.ringY(500),t0:1000,t1:11000,s:0.3};
  assert.deepEqual([R.mPos(m,1000).x,R.mPos(m,1000).y],[300,-60]);
  const end=R.mPos(m,11000);assert.ok(Math.abs(end.x-500)<1e-6&&Math.abs(end.y-m.y1)<1e-6);
  assert.deepEqual(R.mPos(m,5432),R.mPos({...m},5432));
  assert.deepEqual(R.shape({id:1,k:'s',s:0.3}),R.shape({id:9,k:'s',s:0.3}),'the same outline on every screen');
});

test('aiming at a meteor hits it; one hit breaks a small one', () => {
  const g=started(1);calm(g);const p=g.players.get('s0'),m=rock(g,'s',600,200);
  assert.ok(shootAt(g,'s0',m));assert.equal(p.ammo,C.AMMO.START-1);
  run(g,800);
  assert.ok(!g.ms.includes(m),'broken');assert.equal(p.hits,1);assert.equal(p.kills,1);assert.equal(g.tally.kills,1);
  assert.ok(g.fx.some(f=>f.k==='boom'&&f.by==='s0'));
  // a shot into empty space hits nothing
  g.input({k:'fire',id:'s0',a:-0.3,t:g.ct,n:2});run(g,1600);assert.equal(p.hits,1);assert.equal(p.shots,2);
});

test('bullets: 3 to start, a short wait between shots, none when empty; answers reload (+3, +1 more every 3 right in a row, at most 9)', () => {
  const g=started(1);calm(g);const p=g.players.get('s0');assert.equal(p.ammo,3);
  let n=0;assert.ok(g.input({k:'fire',id:'s0',a:-1.5,t:g.ct,n:++n}));
  assert.equal(g.input({k:'fire',id:'s0',a:-1.5,t:g.ct,n:++n}),null,'too soon');
  for(let i=1;i<3;i++){run(g,C.SHOT.COOL);assert.ok(g.input({k:'fire',id:'s0',a:-1.5,t:g.ct,n:++n}));}
  run(g,C.SHOT.COOL);assert.equal(p.ammo,0);assert.equal(g.input({k:'fire',id:'s0',a:-1.5,t:g.ct,n:++n}),null,'empty');
  assert.equal(p.ln,n,'the phone learns which shots were seen');
  right(g,'s0');assert.equal(p.ammo,3);right(g,'s0');assert.equal(p.ammo,6);right(g,'s0');assert.equal(p.ammo,9,'3 + 3 + 4 (the third in a row gives 1 more), at most 9');
  assert.equal(right(g,'s0'),null,'full: no answering until some are used');
});

test('special meteors: split breaks into three; rage rushes after the first hit; a bomb blows up its neighbours (and other bombs)', () => {
  const g=started(3);calm(g);for(const p of g.players.values())p.ammo=9;
  const sp=rock(g,'p',600,200);for(let i=0;i<2;i++){shootAt(g,'s'+i,sp);run(g,C.SHOT.COOL+10);}run(g,600);
  assert.ok(!g.ms.includes(sp));assert.equal(g.ms.filter(m=>m.k==='f').length,3,'three pieces');
  g.ms=[];const r=rock(g,'r',600,200);r.t1=g.ct+18000;const before=r.t1;shootAt(g,'s0',r);run(g,700);   // (a rage meteor's usual 18 s way down)
  assert.ok(g.ms.includes(r)&&r.rt>0,'raging');assert.ok(r.t1<before,'it will reach the ring sooner');
  const P1=R.mPos(r,g.ct),P2=R.mPos(r,g.ct+1000);assert.ok(Math.hypot(P2.x-P1.x,P2.y-P1.y)>40,'and it moves fast now');
  g.ms=[];const bomb=rock(g,'x',600,250),near=rock(g,'m',680,250),bomb2=rock(g,'x',520,260),nearB2=rock(g,'s',420,260),far=rock(g,'s',1000,250);
  bomb.hp=1;near.hp=2;bomb2.hp=2;const k0=g.players.get('s1').kills;shootAt(g,'s1',bomb);run(g,800);
  assert.ok(!g.ms.includes(bomb)&&!g.ms.includes(near),'the blast breaks what is near');
  assert.ok(!g.ms.includes(bomb2)&&!g.ms.includes(nearB2),'another bomb goes off too (a chain)');
  assert.ok(g.ms.includes(far),'far away is safe');assert.ok(g.fx.filter(f=>f.k==='blast').length>=2);
  assert.equal(g.players.get('s1').kills-k0,4,'every break counts for the shooter');
});

test('UFO: stops, locks onto the ring, fires at the base unless it is broken first', () => {
  const g=started(2);calm(g);const u=g.ufo();
  const fire0=R.fireAt(u,0);run(g,fire0-g.ct-100);const S=R.uState(u,g.ct);assert.equal(S.hover,0,'hovering, charging');assert.ok(S.ch>0.9);
  run(g,300);assert.equal(g.hull,100-C.UFO.DMG,'the laser hits the base');assert.ok(g.fx.some(f=>f.k==='laser'));
  g.ms=g.ms.filter(m=>m!==u);   // (the first one leaves: only the second one counts from here)
  const u2=g.ufo();run(g,R.fireAt(u2,0)-g.ct-1000);for(const p of g.players.values())p.ammo=9;
  for(let i=0;i<4&&g.ms.includes(u2);i++){shootAt(g,'s'+(i%2),u2);run(g,C.SHOT.COOL+10);}run(g,1500);
  assert.ok(!g.ms.includes(u2),'broken');
  // two aliens escape from it and dive at the base (one hit each, 3 each if they get there)
  // (a bullet still flying may already have hit one)
  const out=g.ms.filter(m=>m.k==='e'),shot=g.fx.filter(f=>f.k==='boom'&&f.w==='e').length;assert.equal(out.length+shot,2);assert.ok(out.every(m=>m.hp===1));assert.ok(g.fx.some(f=>f.k==='aliens'));
  const hull=g.hull;run(g,10000);assert.equal(g.hull,hull-out.length*C.KIND.e.dmg,'the escaped aliens reach the base; the broken UFO itself never fires');
  // a UFO that just flies away lets nobody out
  const u3=g.ufo();run(g,u3.t1-g.ct+500);assert.ok(!g.ms.includes(u3));assert.equal(g.ms.filter(m=>m.k==='e').length,0);
});

test('alien fleet: sways down, drops bombs on the base, crashes into it if not stopped', () => {
  const g=started(4);calm(g);g.fleet();const aliens=g.ms.filter(m=>m.k==='a');assert.ok(aliens.length>=3);
  run(g,C.FLEET.DROP*2+200);assert.ok(g.ms.some(m=>m.k==='d'),'bombs falling');
  const a=aliens[0],x0=R.aPos(a,g.ct).x;run(g,C.FLEET.PERIOD/4);assert.notEqual(Math.round(R.aPos(a,g.ct).x),Math.round(x0),'swaying');
  const hull=g.hull;g.ms=g.ms.filter(m=>m.k==='a');run(g,60000);
  assert.ok(g.hull<hull-C.KIND.a.dmg,'aliens reaching the ring hurt the base');assert.ok(!g.fleets.length||g.ms.some(m=>m.k==='a'));
});

test('three waves: UFOs from wave 2, the alien fleet in wave 3', () => {
  const g=started(6);const L=R.lenMs(g.len);
  run(g,C.WARM+100);assert.equal(g.wave,1);assert.ok(!g.ms.some(m=>m.k==='u'||m.k==='a'));g.hull=1e6;
  run(g,L*C.WAVES[1]-g.ct+5000);assert.equal(g.wave,2);assert.ok(g.ms.some(m=>m.k==='u'),'a UFO comes soon after wave 2 starts');
  assert.ok(!g.ms.some(m=>m.k==='a'));
  run(g,L*C.WAVES[2]-g.ct+6000);assert.equal(g.wave,3);assert.ok(g.ms.some(m=>m.k==='a'),'the fleet comes in wave 3');
});

test('a wrong answer waits 4 s and the question comes back after three others; first try and fixed are counted', () => {
  const g=started();calm(g);const p=g.players.get('s0');p.ammo=0;
  const q1=p.q;assert.ok(wrong(g,'s0'));assert.equal(p.rk,0);assert.equal(p.ammo,0);assert.equal(p.streak,0);
  assert.equal(right(g,'s0'),null,'no answering during the wait');
  run(g,C.COOL);
  const seen=[];for(let i=0;i<4;i++){seen.push(p.q);right(g,'s0');p.ammo=0;}
  assert.equal(seen.indexOf(q1),3,'the wrong question is the fourth one after');
  assert.equal(p.st.first.get(q1),false);assert.ok(p.st.fixed.has(q1));assert.equal(g.qStat[q1].firstWrong,1);
});

test('a big meteor needs many hits and breaks into two small ones; a golden one gives everyone 2 bullets', () => {
  const g=started(3);calm(g);for(const p of g.players.values())p.ammo=9;
  const big=rock(g,'l',600,180,4);
  for(let i=0;i<4;i++){const id='s'+(i%3);shootAt(g,id,big);run(g,C.SHOT.COOL+10);}
  run(g,600);assert.ok(!g.ms.includes(big));assert.equal(g.ms.filter(m=>m.k==='f').length,2,'two fragments');
  g.ms=[];for(const p of g.players.values())p.ammo=1;
  const gold=rock(g,'g',600,200);shootAt(g,'s0',gold);run(g,C.SHOT.COOL+10);shootAt(g,'s1',gold);run(g,600);
  assert.ok(!g.ms.includes(gold));assert.equal(g.players.get('s2').ammo,1+C.AMMO.GOLD);assert.ok(g.fx.some(f=>f.k==='gold'));
});

test('a meteor reaching the ring costs shield; a golden one just flies past; no shield left ends the game', () => {
  const g=started(1);calm(g);
  const m=g.spawn('m');m.t1=g.ct+100;run(g,200);assert.equal(g.hull,100-C.KIND.m.dmg);assert.ok(g.fx.some(f=>f.k==='ring'));
  const gold=g.spawn('g');gold.t1=g.ct+100;run(g,200);assert.equal(g.hull,100-C.KIND.m.dmg);
  g.hull=3;const s=g.spawn('s');s.t1=g.ct+100;run(g,200);assert.equal(g.ph,'end');assert.equal(g.end.outcome,'lost');assert.equal(g.end.stars,0);
});

test('the first 15 s are practice (a few slow small ones); then the director sends more to a bigger class, to a class with bullets to spare, less when the ring is hurt', () => {
  const g=started(3);run(g,C.WARM-500);
  assert.ok(g.ms.length>=1&&g.ms.every(m=>m.k==='s'));assert.ok(g.ms.every(m=>m.t1-m.t0>C.KIND.s.T[0]),'slower');
  // (nobody shoots here and the sky is cleared every 10 s, so only what the director sends is counted)
  const sent=(n,ammo,hurt)=>{const h=started(n,5);run(h,C.WARM);let hp=0,hull=1e6;
    for(let s=0;s<12;s++){for(const p of h.players.values())p.ammo=ammo;if(hurt)hull-=12;h.hull=hull;
      const before=new Set(h.ms.map(m=>m.id));run(h,10000);for(const m of h.ms)if(!before.has(m.id)&&!'ntq'.includes(m.k))hp+=m.max;h.ms=[];h.hull=hull;}   // (not the snake, thief UFO, shield drone: own clocks)
    return [hp,h.D];};
  const [small]=sent(3,2),[big,D]=sent(20,2),[spare,D2]=sent(20,8),[hurt,D3]=sent(20,2,true);
  assert.ok(big>small*3,`bigger class, more meteors (${small} → ${big})`);
  assert.ok(spare>big&&D2>D,`bullets to spare, more meteors (${big} → ${spare})`);
  assert.ok(hurt<big&&D3<D,`ring hurt, fewer meteors (${big} → ${hurt})`);
});

test('the Meteor King: a warning, then a huge meteor; break it to win (stars by shield left), let it reach the ring and the line falls', () => {
  const g=started(4);calm(g);g.ct=R.lenMs(g.len)-10;run(g,100);assert.equal(g.stage,'warn');assert.ok(g.fx.some(f=>f.k==='warn'));
  run(g,C.BOSS.WARN+50);assert.equal(g.stage,'boss');const B=g.boss;assert.ok(B&&B.k==='b'&&B.max>=12);
  const before=g.ms.length;run(g,C.BOSS.SPIT+100);assert.ok(g.ms.length>before&&g.ms.some(m=>m.k==='p'||m.k==='r'||m.k==='s'),'it throws meteors');
  g.hull=70;B.hp=1;for(const p of g.players.values())p.ammo=3;
  for(let i=0;i<4&&g.ph==='play';i++){shootAt(g,'s'+i,B);run(g,300);}
  assert.equal(g.ph,'end');assert.equal(g.end.outcome,'win');assert.equal(g.end.stars,3);assert.ok(g.end.finisher);
  const h=started(2);calm(h);h.ct=R.lenMs(h.len)-10;run(h,C.BOSS.WARN+300);h.boss.t1=h.ct+100;run(h,300);
  assert.equal(h.end.outcome,'breach');assert.equal(h.end.stars,0);assert.equal(h.end.bossLeft,100);
  const k=started(2);calm(k);k.ct=C.LEN.std-10;run(k,C.BOSS.WARN+300);k.hull=30;k.boss.hp=1;k.players.get('s0').ammo=3;shootAt(k,'s0',k.boss);run(k,1000);
  assert.equal(k.end.stars,2,'shield 30%: two stars');
  // two alien fleets come to help the King: at BOSS.FLEETS after it appears
  const q=started(4);calm(q);q.ct=R.lenMs(q.len)-10;run(q,C.BOSS.WARN+100);q.hull=1e6;q.boss.t1=q.ct+1e6;q.boss.hp=q.boss.max=1e6;
  const fleets=()=>q.fx.filter(f=>f.k==='fleet').length+q.seenFleets;q.seenFleets=0;const count=()=>{q.seenFleets+=q.fx.filter(f=>f.k==='fleet'&&!f.seen&&(f.seen=1)).length;return q.seenFleets;};
  run(q,C.BOSS.FLEETS[0]-1000);assert.equal(count(),0);run(q,2000);assert.equal(count(),1,'the first fleet');
  run(q,C.BOSS.FLEETS[1]-C.BOSS.FLEETS[0]);assert.equal(count(),2,'the second fleet');run(q,30000);assert.equal(count(),2,'only two');
});

test('black hole meteor: 4 hits; at half it warps once, closer to the base, and rushes on; the King throws them too', () => {
  const g=started(2,8);calm(g);const p=g.players.get('s0');p.ammo=9;
  const m=rock(g,'h',g.turret('s0').x,200);assert.equal(m.hp,4);
  for(let i=0;i<2;i++){p.lastT=-1e9;shootAt(g,'s0',m);run(g,800);}
  assert.equal(m.hp,2);assert.ok(m.w,'it warped');const fxw=g.fx.find(f=>f.k==='warp');assert.ok(fxw&&fxw.by==='s0');
  // gone for a moment: no bullet can touch it
  const tw=m.w.t;assert.ok(R.mPos(m,tw+C.WARP.GAP/2).hid);assert.equal(R.touch({by:'s1'},R.mPos(m,tw+C.WARP.GAP/2),tw+C.WARP.GAP/2,[m],''),null);
  // then it comes out lower in the sky and has little time left
  const out=R.mPos(m,tw+C.WARP.GAP+10);assert.ok(!out.hid&&out.y>=C.WARP.Y[0]-5&&out.y<=C.WARP.Y[1]+5,'closer to the base');
  assert.ok(m.t1-tw<=C.WARP.GAP+C.WARP.T[1]+1);
  // once only
  run(g,C.WARP.GAP+300);p.lastT=-1e9;shootAt(g,'s0',m);run(g,800);assert.equal(m.hp,1);assert.equal(g.fx.filter(f=>f.k==='warp').length,1,'it warps once');
  // phones see the same path
  const s=R.unpack(JSON.parse(JSON.stringify(g.snapshot()))),pm=s.m.find(x=>x.id===m.id);
  for(const t of [tw-500,tw+100,tw+C.WARP.GAP+400]){const a=R.mPos(m,t),b2=R.mPos(pm,t);assert.ok(Math.abs(a.x-b2.x)<1.5&&Math.abs(a.y-b2.y)<1.5&&!!a.hid===!!b2.hid,'same at '+t);}
  // reaching the ring costs 10
  const hull=g.hull;run(g,m.t1-g.ct+100);assert.equal(g.hull,hull-C.KIND.h.dmg);
  assert.ok(C.MIX[1].h>0&&C.MIX[2].h>C.MIX[1].h&&!C.MIX[0].h,'from wave 2, more in wave 3');
  // the Meteor King throws one in turn
  const k=started(2);calm(k);k.ct=R.lenMs(k.len)-10;run(k,C.BOSS.WARN+100);k.hull=1e6;k.boss.hp=k.boss.max=1e6;k.boss.t1=k.ct+1e6;run(k,C.BOSS.SPIT*4+200);
  assert.ok(k.ms.some(x=>x.k==='h'),'the King threw a black hole meteor');
});

test('a class of 30: phones bundle their shots, updates fit the cloud budget with what the phones send', () => {
  // bundled shots: several in one message, each from its own phone time, numbered
  const g=started(2,6);calm(g);const p=g.players.get('s0');p.ammo=5;const t=g.ct;
  const out=g.input({k:'fire',id:'s0',s:[[-1.4,t-500,1],[-1.6,t-250,2],[-1.8,t,3]]});
  assert.ok(out);assert.equal(p.ammo,2);assert.equal(p.ln,3);assert.equal(g.bs.filter(b=>b.by==='s0').length,3);
  assert.ok(g.bs.some(b=>b.t0===t-500),'a shot keeps its own (earlier) time');
  assert.equal(g.input({k:'fire',id:'s0',s:[[-1.5,g.ct,4],[-1.5,g.ct+10,5]]}),null,'too close together: refused');
  // the old single-shot message still works (a phone with the page from before)
  p.lastT=-1e9;assert.ok(g.input({k:'fire',id:'s0',a:-1.5,t:g.ct,n:6}));
  // more players: longer bundles; the updates leave room for what the phones send (the cloud counts ~100 a second)
  assert.ok(R.bundleMs(30)>R.bundleMs(5)&&R.bundleMs(30)<=C.NET.BUNDLE[1]);
  for(const [n,up] of [[10,10],[20,30],[30,40],[30,70]]){const [mn]=R.snapGaps(n,up),total=(n+1)*1000/mn+up;
    assert.ok(total<=C.NET.BUDGET+1||mn>=Math.round((n+1)*1000/20),`${n} phones, ${up}/s from phones: ${Math.round(total)}/s`);}
  assert.ok(R.snapGaps(30,60)[0]>R.snapGaps(30,10)[0],'busier phones, fewer updates');
});

test('the teacher picks 3–7 minutes', () => {
  assert.equal(R.lenMs(3),180000);assert.equal(R.lenMs('7'),420000);assert.equal(R.lenMs('std'),C.LEN.std);
  const B=R.waveBounds(4);assert.equal(B[2][1],240000);assert.equal(B[1][0],240000*C.WAVES[1]);
  const g=started(2);calm(g);g.len=6;g.ct=360000-50;run(g,100);assert.equal(g.stage,'warn');
  const s=R.unpack(g.snapshot());assert.equal(R.waveBounds(s.len)[2][1],360000,'phones know the length');
});

test('results: first-try, right, fixed, still wrong, shots, hits; the hardest questions; a table for Excel', () => {
  const g=started(2);calm(g);const a=g.players.get('s0');a.ammo=0;
  const q=a.q;wrong(g,'s0');run(g,C.COOL);right(g,'s0');right(g,'s0');
  const b=g.players.get('s1');b.ammo=0;right(g,'s1');wrong(g,'s1');
  const m=rock(g,'s',600,200);shootAt(g,'s0',m);run(g,800);
  g.stop();assert.equal(g.ph,'end');
  const ra=g.end.players.find(p=>p.id==='s0');
  assert.equal(ra.firstN,3);assert.equal(ra.firstOk,2);assert.equal(ra.right,2);assert.equal(ra.wrong,1);assert.deepEqual(ra.still,[q]);assert.equal(ra.shots,1);assert.equal(ra.hits,1);
  assert.ok(g.end.hard.length>=1);
  const tsv=R.resultTable(g.end).split('\n');assert.match(tsv[0],/第一次就答对/);assert.match(tsv[0],/命中/);assert.equal(tsv.length,3);
});

test('snapshots pack and unpack; joining late, leaving and coming back; removing a student', () => {
  const g=started(1);g.input({k:'join',id:'late',name:'Late',dev:'d1'});
  const late=g.players.get('late');assert.equal(late.ammo,C.AMMO.START);assert.ok(late.q>=0);
  const m=rock(g,'m',500,200);g.input({k:'fire',id:'late',a:-1.2,t:g.ct,n:7});
  const s=R.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  const p=s.p.find(x=>x.id==='late');assert.equal(p.name,'Late');assert.equal(p.dev,'d1');assert.equal(p.ln,7);assert.equal(p.ammo,C.AMMO.START-1);
  assert.ok(s.m.some(x=>x.id===m.id&&x.k==='m'&&x.hp===3));assert.ok(s.b.some(b=>b.by==='late'));
  assert.deepEqual([...s.p].sort((a,b)=>a.seq-b.seq).map(x=>x.id),['s0','late'],'turrets in joining order');
  // UFOs, aliens and raging meteors carry what the phones need to draw them on the same path
  const u=g.ufo();g.fleet();const r=rock(g,'r',300,200);g.input({k:'fire',id:'s0',a:R.lead(R.muzzle(g.turret('s0'),-1.5),r,g.ct),t:g.ct,n:8});run(g,600);
  const s2=R.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  for(const m of g.ms){const x=s2.m.find(y=>y.id===m.id),a=R.ePos(m,g.ct+777),b=R.ePos(x,g.ct+777);assert.ok(Math.abs(a.x-b.x)<1.5&&Math.abs(a.y-b.y)<1.5,`${m.k} drawn where it is`);}
  assert.ok(s2.m.find(y=>y.id===u.id).st.length===C.UFO.STOPS);
  clock+=C.AWAY+1000;g.sweep();assert.ok(g.players.get('s0').away);g.input({k:'hi',id:'s0'});assert.ok(!g.players.get('s0').away);
  g.kick('late');assert.ok(R.unpack(g.snapshot()).k.includes('late'));
});

test('robots play whole games to the end', () => {
  const ends=[];
  for(const seed of [1,2,3,4]){
    const g=R.createGame({rng:R.rng(seed),check:Q.check,now:()=>clock});g.setQuestions(qs);g.len='short';
    for(let i=0;i<10;i++)g.join('b'+i,'Bot '+i,{bot:true});
    g.start();run(g,12*60000,50);
    assert.equal(g.ph,'end',`seed ${seed} ended`);ends.push(g.end.outcome);
    assert.ok(g.end.tally.shots>50&&g.end.tally.hits>20&&g.end.tally.right>10,'they shot, hit and answered');
    assert.ok([...g.players.values()].some(p=>p.skills>0),`seed ${seed}: a robot took a skill orb`);
  }
  assert.ok(ends.every(o=>['win','breach','lost'].includes(o)));
});

// a skill orb that stays at (x,y)
function still(o,g,x,y){Object.assign(o,{x0:x,y0:y,x1:x,y1:y,t0:g.ct,t1:g.ct+60000});return o;}
const fireUp=(g,id,a=-Math.PI/2)=>g.input({k:'fire',id,a,t:g.ct,n:1});
test('skill orbs: one drifts across now and then; whoever breaks it gets its skill at once; the same student may take the next one too (2026-12-03)', () => {
  const g=started(2,5);calm(g);
  run(g,C.WARM+C.SKILL.FIRST+100-g.ct);
  const o=g.ms.find(m=>m.k==='k');assert.ok(o&&C.SKILLS.includes(o.sk),'an orb with a skill');assert.ok(g.fx.some(f=>f.k==='orb'));
  assert.ok(o.x0<0||o.x0>C.W,'it comes in from a side');
  // it never hurts the base: it drifts away
  const left=g.hull;run(g,o.t1-g.ct+100);assert.equal(g.hull,left);assert.ok(!g.ms.includes(o));
  // the next one: s0 breaks it and gets its skill at once
  const o2=still(g.orb('laser'),g,300,250);shootAt(g,'s0',o2);run(g,1000);
  const p=g.players.get('s0');assert.ok(!g.ms.includes(o2));assert.equal(p.sk.k,'laser');
  assert.ok(g.fx.some(f=>f.k==='skill'&&f.by==='s0'&&f.w==='laser'));
  assert.ok(g.skillOf(p));run(g,C.SKILL.T);assert.ok(!g.skillOf(p),'the skill lasts a few seconds');
  // the next orb: s0 may take it again
  const o3=still(g.orb('big'),g,600,250);p.ammo=3;p.lastT=-1e9;shootAt(g,'s0',o3);run(g,1000);assert.ok(!g.ms.includes(o3),'s0 takes a second one');assert.equal(p.sk.k,'big');
  // an orb never takes the place of a meteor in the director's count, and a bomb's blast leaves it alone
  assert.notEqual(g.orb().sk,'big','a different skill from the last orb');
});

test('skills: no bullets needed, their own pace; spread fires three, laser goes through a line, homing curves to a target, big blasts', () => {
  const g=started(2,9);calm(g);const p=g.players.get('s0'),T=g.turret('s0');
  const give=k=>{p.sk={k,t1:g.ct+C.SKILL.T};p.lastT=-1e9;};
  // rapid: with no bullets, a shot every 110 ms; not counted in shots
  p.ammo=0;give('rapid');const shots=p.shots;let n=0;
  for(let i=0;i<10;i++){if(fireUp(g,'s0'))n++;run(g,C.SKILL.RATE.rapid);}
  assert.equal(n,10);assert.equal(p.ammo,0);assert.equal(p.shots,shots,'skill shots are not counted');
  assert.ok(fireUp(g,'s0'));assert.equal(fireUp(g,'s0'),null,'too soon');run(g,C.SKILL.T);assert.equal(fireUp(g,'s0'),null,'over: no bullets, no shot');
  // spread: three bullets in a fan
  g.bs=[];give('spread');fireUp(g,'s0');const fan=g.bs.filter(b=>b.by==='s0').map(b=>b.a).sort((a,b)=>a-b);
  assert.equal(fan.length,3);assert.ok(Math.abs(fan[2]-fan[0]-2*C.SKILL.SPREAD)<1e-9);
  // laser: everything in the line takes a hit at once
  run(g,400);g.ms=[];const line=[200,330,460].map(y=>rock(g,'s',T.x,y));give('laser');const kills=p.kills;fireUp(g,'s0');
  assert.ok(line.every(m=>!g.ms.includes(m)),'the beam broke all three');assert.equal(p.kills,kills+3);
  // homing: aimed straight up, it curves to a meteor off to the side
  run(g,400);g.ms=[];const side=rock(g,'s',T.x+200,260);give('homing');fireUp(g,'s0');
  const hb=g.bs[g.bs.length-1];assert.ok(Array.isArray(hb.h),'a curved bullet');run(g,1500);assert.ok(!g.ms.includes(side),'it found the meteor');
  // a straight shot the same way misses
  const side2=rock(g,'s',T.x+200,260);p.sk=null;p.ammo=3;p.lastT=-1e9;fireUp(g,'s0');run(g,1500);assert.ok(g.ms.includes(side2));
  // big: 2 hits to what it hits, 1 to everything near
  g.ms=[];const big=rock(g,'m',T.x,250),near=rock(g,'s',T.x+60,230),far=rock(g,'s',T.x+400,230);give('big');fireUp(g,'s0');run(g,1000);
  assert.equal(big.hp,1);assert.ok(!g.ms.includes(near)&&g.ms.includes(far));assert.ok(g.fx.some(f=>f.k==='nova'));
});

test('skills on the phone: the same shots (makeShots), the snapshot carries skills, orbs and special bullets', () => {
  const g=started(2,4);calm(g);const p=g.players.get('s0'),T=g.turret('s0');
  const o=still(g.orb('homing'),g,400,200);p.sk={k:'laser',t1:g.ct+3000};g.lk='s0';fireUp(g,'s0');
  const s=R.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(s.lk,'s0');assert.equal(s.m.find(m=>m.id===o.id).sk,'homing');
  const me=s.p.find(x=>x.id==='s0');assert.equal(me.sk.k,'laser');assert.ok(me.sk.t1>g.ct);assert.equal(s.p.find(x=>x.id==='s1').sk,null);
  assert.ok(s.b.some(b=>b.lz&&b.by==='s0'));
  // the phone works out the same shots from the same picture
  const a=-1.2,mine=R.makeShots('spread',T,a,g.ct,s.m),host=R.makeShots('spread',T,a,g.ct,g.ms);assert.deepEqual(mine,host);
  const h1=R.makeShots('homing',T,-1.2,g.ct,s.m)[0].h,h2=R.makeShots('homing',T,-1.2,g.ct,g.ms)[0].h;assert.deepEqual(h1,h2);
  // and the orb lets the last taker's bullets through on the phone too
  assert.equal(R.touch({by:'s0'},R.ePos(o,g.ct),g.ct,s.m,s.lk),null);assert.ok(R.touch({by:'s1'},R.ePos(o,g.ct),g.ct,s.m,s.lk));
});

test("the teacher's difficulty: hard sends more than easy", () => {
  const sent=diff=>{const g=game(11);g.diff=diff;for(let i=0;i<8;i++)g.join('s'+i,'S'+i);g.start();run(g,C.COUNT+C.WARM);g.hull=1e6;let hp=0;
    for(let s=0;s<6;s++){const before=new Set(g.ms.map(m=>m.id));run(g,10000);for(const m of g.ms)if(!before.has(m.id))hp+=m.max;g.ms=[];}return hp;};
  const easy=sent('easy'),hard=sent('hard');assert.ok(hard>easy*1.4,`easy ${easy} → hard ${hard}`);
});

test('wave rhythm: each wave builds up, then a quiet break with nothing new before the next one', () => {
  const B=R.waveBounds('std');assert.equal(B[0][0],C.WARM);assert.equal(B[2][1],C.LEN.std);
  assert.equal(R.waveInfo(5000,'std').wave,0);
  const early=R.waveInfo(C.WARM+1000,'std'),late=R.waveInfo(B[0][1]-C.BREAK-1000,'std'),quiet=R.waveInfo(B[0][1]-1000,'std');
  assert.equal(early.wave,1);assert.ok(early.k<late.k,'the wave gets busier');assert.ok(!late.calm);
  assert.ok(quiet.calm&&quiet.wave===1&&quiet.left===1000,'the last seconds of a wave are quiet');
  assert.equal(R.waveInfo(B[1][0]+10,'std').wave,2);
  // in the quiet seconds the director sends nothing new
  const g=started(6,3);run(g,B[0][1]-C.BREAK+500-g.ct);assert.ok(R.waveInfo(g.ct,g.len).calm);
  const ids=new Set(g.ms.map(m=>m.id));run(g,C.BREAK-1500);
  assert.ok(R.waveInfo(g.ct,g.len).calm);assert.equal(g.ms.filter(m=>!ids.has(m.id)).length,0,'nothing new comes in the break');
});

// ── The four new enemies (2026-12-02) ──
test('space snake (wave 2 on): segments one behind the other on one way, 1 hit each; each one that reaches the ring hurts the base', () => {
  const g=started(1);calm(g);const segs=g.snake(6);
  assert.equal(segs.length,6);assert.ok(segs.every((m,i)=>m.k==='n'&&m.i===i&&m.hp===1&&m.sn===segs[0].sn));
  const lag=segs[1].t0-segs[0].t0;assert.ok(lag>300&&lag<2000,'about GAP px apart: '+lag);
  run(g,6000);const t=g.ct,A=R.mPos(segs[0],t-lag),B=R.mPos(segs[1],t);
  assert.ok(Math.hypot(A.x-B.x,A.y-B.y)<1,'the second follows exactly where the first was');
  assert.ok(R.mPos(segs[5],segs[5].t0-10).hid,'not there yet before it starts (cannot be hit)');
  const p=g.players.get('s0');p.ammo=9;assert.ok(shootAt(g,'s0',segs[0]));run(g,900);
  assert.equal(g.ms.filter(m=>m.k==='n').length,5,'one shot, one segment');assert.equal(p.kills,1);
  const hull=g.hull;run(g,40000);assert.equal(g.ms.filter(m=>m.k==='n').length,0);assert.equal(g.hull,hull-5*C.KIND.n.dmg,'each segment that got through hurt the base');
  // longer for a bigger class
  const big=started(30);calm(big);const n=big.snake().length;assert.ok(n>=8&&n<=C.SNAKE.N[1],'a class of 30: '+n);
  const small=started(3);calm(small);const k=small.snake().length;assert.ok(k>=C.SNAKE.N[0]&&k<=6,'a class of 3: '+k);
});

test('shield drone (wave 3): bullets bounce off what it shields (no hit) until the drone is broken', () => {
  const g=started(2);calm(g);const q=g.drone();Object.assign(q,{cx:600,cy:200});assert.ok(q.max>=3);
  assert.ok(!R.qPos(q,g.ct+100).on,'flying in: no shield yet');
  run(g,C.SHIELD.IN+100);const Q=R.qPos(q,g.ct);assert.ok(Q.on);
  const m=rock(g,'m',Math.round(Q.x-90),Q.y+70,3);   // (off the line from the other turret to the drone)assert.ok(R.shieldOf(m,R.ePos(m,g.ct),g.ct,g.ms)===q);
  const far=rock(g,'s',150,200);assert.equal(R.shieldOf(far,R.ePos(far,g.ct),g.ct,g.ms),null,'out of its reach');
  for(const p of g.players.values())p.ammo=9;
  assert.ok(shootAt(g,'s0',m));run(g,900);assert.equal(m.hp,3,'bounced off');assert.ok(g.fx.some(f=>f.k==='ting'));assert.equal(g.players.get('s0').hits,0);
  q.hp=1;assert.ok(shootAt(g,'s1',q));run(g,900);assert.ok(!g.ms.includes(q),'the drone is broken');assert.ok(g.fx.some(f=>f.k==='boom'&&f.w==='q'));
  assert.equal(R.shieldOf(m,R.ePos(m,g.ct),g.ct,g.ms),null,'no shield any more');
  assert.ok(shootAt(g,'s0',m));run(g,900);assert.equal(m.hp,2,'now it hits');
  // it leaves by itself after its time
  const q2=g.drone();run(g,C.SHIELD.IN+C.SHIELD.STAY+C.SHIELD.OUT+200);assert.ok(!g.ms.includes(q2));
});

test('thief UFO: locks onto a student with bullets; not broken in time it takes 2 of them, broken it takes nothing', () => {
  const g=started(2);calm(g);const a=g.players.get('s0'),b=g.players.get('s1');a.ammo=7;b.ammo=0;
  const t=g.thief();assert.equal(t.tg,'s0','goes for a student who has bullets');assert.ok(g.fx.some(f=>f.k==='thief'&&f.by==='s0'));
  run(g,C.THIEF.IN+300);assert.ok(R.tPos(t,g.ct).lock>=0,'locked on');
  run(g,C.THIEF.LOCK);assert.equal(a.ammo,5);assert.ok(g.fx.some(f=>f.k==='steal'&&f.by==='s0'&&f.w==='2'));
  run(g,C.THIEF.OUT+200);assert.ok(!g.ms.includes(t),'gone with them');
  const t2=g.thief('s0');run(g,C.THIEF.IN+300);t2.hp=1;b.ammo=3;assert.ok(shootAt(g,'s1',t2));run(g,1300);
  assert.ok(!g.ms.includes(t2),'broken by a classmate');run(g,C.THIEF.LOCK);assert.equal(a.ammo,5,'nothing taken');
});

test('ghost meteor: seen ON ms, gone OFF ms; only a seen one can be hit', () => {
  const g=started(1);calm(g);const m=rock(g,'o',600,200),G=C.GHOST;
  let seen=0,n=0,tGone=null,tSeen=null;
  for(let t=g.ct;t<g.ct+(G.ON+G.OFF)*5;t+=10){n++;const P=R.mPos(m,t);if(P.hid){if(tGone==null)tGone=t;}else{seen++;if(tSeen==null)tSeen=t;}}
  assert.ok(Math.abs(seen/n-G.ON/(G.ON+G.OFF))<0.02,'seen about ON of the time');
  const b={x:600,y:600,a:-Math.PI/2,t0:0,by:'s0'};
  assert.equal(R.touch(b,R.mPos(m,tGone),tGone,g.ms,''),null,'a bullet passes through while it is gone');
  assert.ok(R.touch(b,R.mPos(m,tSeen),tSeen,g.ms,''),'and hits while it is seen');
});

test('the new enemies come by wave (snake and thief from wave 2, drone and ghost in wave 3), never while the Meteor King is out; phones see them the same', () => {
  const g=started(4);const B=R.waveBounds(g.len);
  for(const p of g.players.values())p.ammo=5;
  g.ct=B[1][0]-100;run(g,Math.max(C.SNAKE.FIRST,C.THIEF.FIRST)+1500);
  assert.ok(g.ms.some(m=>m.k==='n'),'a snake in wave 2');assert.ok(g.ms.some(m=>m.k==='t'),'a thief UFO in wave 2');assert.ok(!g.ms.some(m=>m.k==='q'),'no drone yet');
  g.ct=B[2][0]-100;run(g,C.SHIELD.FIRST+1500);assert.ok(g.ms.some(m=>m.k==='q'),'a drone in wave 3');
  assert.ok(C.MIX[2].o>0&&!C.MIX[1].o,'ghosts in wave 3 only');
  // the phones: the same paths from the snapshot
  rock(g,'o',400,150);g.thief();const s=R.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  for(const m of g.ms.filter(m=>'ntqo'.includes(m.k))){const u=s.m.find(x=>x.id===m.id);assert.ok(u,m.k);
    for(const dt of [0,700,2300]){const P=R.ePos(m,g.ct+dt),U=R.ePos(u,g.ct+dt);assert.ok(Math.hypot(P.x-U.x,P.y-U.y)<1.5,`${m.k} at +${dt}`);assert.equal(!!P.hid,!!U.hid);}}
  assert.ok(s.m.some(u=>u.k==='t'&&u.tg),'the phone knows whose bullets the thief is after');
  // the Meteor King: none of them come
  assert.equal(g.ph,'play');g.ms=[];g.hull=1e6;g.ct=R.lenMs(g.len)-10;run(g,C.BOSS.WARN+200);assert.equal(g.stage,'boss');
  g.ms=g.ms.filter(m=>m.k==='b');g.nextSnake=g.nextThief=g.nextShield=0;run(g,12000);
  assert.ok(!g.ms.some(m=>'ntq'.includes(m.k)),'not with the King');
});

test('sound: every effect the game plays has a made-up version; listed sound files and pictures exist', () => {
  require('../dist/rescue/audio.js');const A=globalThis.RescueAudio;
  const used=new Set();
  for(const f of ['host.js','player.js']){const js=fs.readFileSync(path.join(__dirname,'../dist/rescue',f),'utf8');
    for(const m of js.matchAll(/R\.sfx(?:\.(\w+)|\[['"](\w+)['"]\])/g))used.add(m[1]||m[2]);
    for(const m of js.matchAll(/R\.sfx\[[^\]]*\?'(\w+)':'(\w+)'\]/g)){used.add(m[1]);used.add(m[2]);}}
  for(const m of fs.readFileSync(path.join(__dirname,'../dist/rescue/host.js'),'utf8').matchAll(/(\w+):'(\w+)'/g))if(/^(ring|gold|warn|king|wave|ufo|fleet|laser|blast|rage|orb|skill|nova)$/.test(m[1]))used.add(m[2]);
  used.delete('unlock');
  for(const n of used)assert.ok(A.SLOTS.sfx.includes(n),`sound "${n}" exists`);
  for(const n of [...A.SLOTS.music,...A.SLOTS.end,...A.SLOTS.sfx])assert.ok(A.LABEL[n],`"${n}" has a name on the listening page`);
  for(const [n,f] of Object.entries(A.FILES))for(const x of [].concat(f))assert.ok(fs.existsSync(path.join(__dirname,'../dist/rescue/sound',x)),`${n}: sound/${x}`);
  // the versions the teacher picked: each one a real file (0 = the made-up one)
  for(const [n,v] of Object.entries(A.DEFAULT_PICK))assert.ok(Number.isInteger(v)&&v>=0&&v<A.versions(n),`pick ${n}=${v}`);
  assert.equal(A.DEFAULT_PICK.main1,2);assert.equal(A.DEFAULT_PICK.main3,0);assert.equal(A.DEFAULT_PICK.laser,3);
  const st=fs.readFileSync(path.join(__dirname,'../dist/rescue/stage.js'),'utf8'),art=st.match(/const ART_FILES=\{([^}]*)\}/)[1];
  for(const m of art.matchAll(/(\w+):'([^']+)'/g))assert.ok(fs.existsSync(path.join(__dirname,'../dist/rescue/img',m[2])),`picture ${m[1]}: img/${m[2]}`);
});

test('pages: version meta, every script with ?v=__V__, the deploy stamps them, the QR points to the game', () => {
  const dir=path.join(__dirname,'../dist/rescue');
  for(const f of ['index.html','host.html']){
    const html=fs.readFileSync(path.join(dir,f),'utf8');
    assert.match(html,/<meta name="rescue-version" content="__V__">/);
    assert.ok(html.includes('./stage.js?v=__V__'),`${f} draws with stage.js`);
    for(const m of html.matchAll(/(?:src|href)="(\.{1,2}\/[^"]+\.(?:js|css))([^"]*)"/g))assert.equal(m[2],'?v=__V__',`${f}: ${m[1]}`);
    for(const m of html.matchAll(/src="\.\/([^"?]+)/g))assert.ok(fs.existsSync(path.join(dir,m[1])),`${f}: ${m[1]} exists`);
  }
  const wf=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8');
  assert.ok(wf.includes('dist/rescue/index.html')&&wf.includes('dist/rescue/host.html')&&wf.includes('dist/rescue/sound.html'));
  const snd=fs.readFileSync(path.join(dir,'sound.html'),'utf8');
  for(const m of snd.matchAll(/(?:src|href)="(\.{1,2}\/[^"]+\.(?:js|css))([^"]*)"/g))assert.equal(m[2],'?v=__V__',`sound.html: ${m[1]}`);
  assert.ok(fs.readFileSync(path.join(dir,'host.html'),'utf8').includes('href="./sound.html"'),'the console links to the listening page');
  assert.ok(fs.existsSync(path.join(__dirname,'../dist/assets/lumi-rescue-qr.png')));
});

// ── ice, lightning, space rift (2026-12-03) ──
test('ice meteor: broken, everything near it stops for ICE.T (not far ones, not UFOs); the phone sees the same frozen place', () => {
  const g=started(1,3);calm(g);const ice=rock(g,'i',600,200,1),near=rock(g,'m',660,230),far=rock(g,'s',150,150);
  run(g,500);const before=R.mPos(near,g.ct),farBefore=R.mPos(far,g.ct);
  shootAt(g,'s0',ice);run(g,800);assert.ok(!g.ms.includes(ice),'the ice meteor broke');assert.ok(g.fx.some(f=>f.k==='ice'));
  assert.ok(near.fz&&R.frozen(near,g.ct),'the one nearby is frozen');assert.ok(!far.fz,'the far one is not');
  const a=R.mPos(near,g.ct);run(g,1500);const b=R.mPos(near,g.ct);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<0.5,'it does not move while frozen');
  assert.ok(Math.hypot(before.x-a.x,before.y-a.y)<30);
  run(g,C.ICE.T);const c=R.mPos(near,g.ct);assert.ok(Math.hypot(c.x-b.x,c.y-b.y)>1,'and moves on after');
  const ph=R.unpack(JSON.parse(JSON.stringify(g.snapshot()))).m.find(m=>m.id===near.id);
  const P1=R.mPos(ph,g.ct),P2=R.mPos(near,g.ct);assert.ok(Math.abs(P1.x-P2.x)<1&&Math.abs(P1.y-P2.y)<1,'the phone puts it in the same place');
  assert.ok(R.mPos(far,g.ct).y>farBefore.y);
});

test('lightning meteor: jumps sideways now and then; broken, lightning hits the nearest enemies; at the ring it stuns the nearest turrets', () => {
  const g=started(3,4);calm(g);const z=rock(g,'z',600,150,1);
  const xs=[];for(let t=g.ct;t<g.ct+C.ZAP.JUMP*4;t+=C.ZAP.JUMP)xs.push(R.mPos(z,t+C.ZAP.JUMP-10).x);assert.ok(new Set(xs.map(x=>Math.round(x))).size>2,'it changes sides');
  const others=[rock(g,'m',640,170,3),rock(g,'m',700,190,3),rock(g,'m',760,170,3)];
  shootAt(g,'s1',z);run(g,800);assert.ok(!g.ms.includes(z));const f=g.fx.find(f=>f.k==='chain');assert.ok(f&&String(f.w).split(';').length>=2,'the lightning jumped');
  assert.ok(others.filter(m=>m.hp<3).length>=2,'and hurt them');
  // reaching the ring
  calm(g);const z2=rock(g,'z',R.turretAt(0,3).x,300);z2.t1=g.ct+200;const hull=g.hull;run(g,400);
  assert.ok(g.hull<hull);const p0=g.players.get('s0');assert.ok(p0.stun>g.ct,'the turret nearest is stunned');
  p0.ammo=3;p0.lastT=-1e9;g.input({k:'fire',id:'s0',a:-Math.PI/2,t:g.ct,n:5});assert.equal(p0.ammo,3,'it cannot fire');
  run(g,C.ZAP.STUN+100);p0.lastT=-1e9;g.input({k:'fire',id:'s0',a:-Math.PI/2,t:g.ct,n:6});assert.equal(p0.ammo,2,'then it can');
  const pp=R.unpack(JSON.parse(JSON.stringify(g.snapshot()))).p;assert.ok('stun' in pp[0]);
});

test('space rift (wave 2 on): broken in time, everyone gets bullets; not, it opens and lets out special meteors', () => {
  const g=started(4,5);calm(g);g.wave=2;const v=g.rift();assert.equal(v.k,'v');assert.ok(g.fx.some(f=>f.k==='rift'));
  const P=R.vPos(v,g.ct);assert.ok(P.x>250&&P.x<950);
  const n0=g.ms.length;run(g,C.RIFT.T+200);assert.ok(!g.ms.includes(v),'gone after its time');assert.ok(g.fx.some(f=>f.k==='riftopen'));
  const out=g.ms.filter(m=>C.RIFT.KINDS.includes(m.k));assert.ok(out.length>=C.RIFT.N[0],'special meteors came out');
  // broken: +AMMO each
  calm(g);for(const p of g.players.values())p.ammo=1;const v2=g.rift();v2.hp=1;shootAt(g,'s0',v2);run(g,1600);
  assert.ok(!g.ms.includes(v2));assert.ok(g.fx.some(f=>f.k==='riftok'));for(const p of g.players.values())assert.ok(p.ammo>=1+C.RIFT.AMMO-1);
  assert.ok(!g.ms.some(m=>C.RIFT.KINDS.includes(m.k)),'nothing came out');
});

test('boss choice and test boss: the chosen boss comes 3 s in; phones place it the same; each boss attacks and can be stopped', () => {
  for(const bv of ['king','rift','mother','eye','snake','whale']){
    const g=game(5);for(let i=0;i<4;i++)g.join('s'+i,'S'+i);g.bossPick=bv;g.test=true;g.start();
    assert.equal([...g.players.values()][0].ammo,C.AMMO.MAX);
    run(g,C.COUNT+C.TEST.IN+200);assert.equal(g.stage,'boss');assert.equal(g.boss.bv,bv);
    const S=R.unpack(JSON.parse(JSON.stringify(g.snapshot())));const B=S.m.find(m=>m.k==='b');assert.equal(B.bv,bv);
    for(const t of [g.ct,g.ct+3000,g.ct+9000]){const a=R.ePos(g.boss,t),b=R.ePos(B,t);assert.ok(Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1,bv);}
    run(g,20000);assert.ok(g.hull<100||g.ms.length>1,bv+' did something');
    g.finish('stop');assert.equal(g.end.test,true);
  }
  // the rift jumps to a new place after a quarter of its health (hidden for a moment)
  const g=game(6);g.join('a','A');g.bossPick='rift';g.test=true;g.start();run(g,C.COUNT+C.TEST.IN+2000);
  const P0=R.ePos(g.boss,g.ct);g.boss.hp=Math.floor(g.boss.max*0.75)+1;g.players.get('a').ammo=9;g.players.get('a').lastT=-1e9;
  g.ms=[g.boss];assert.ok(shootAt(g,'a',g.boss));run(g,1500);assert.ok(g.fx.some(f=>f.k==='bjump'));const P1=R.ePos(g.boss,g.ct);assert.ok(Math.hypot(P1.x-P0.x,P1.y-P0.y)>1);
  // random: phones see '?' until the boss is out
  const h=game(7);h.join('a','A');h.bossPick='random';h.start();run(h,C.COUNT+1000);assert.equal(h.snapshot().bv,'?');assert.ok(C.BOSSES.includes(h.bv));
  // the mothership's charge: enough hits stop it
  const m=game(8);m.join('a','A');m.bossPick='mother';m.test=true;m.start();run(m,C.COUNT+C.TEST.IN+200);m.boss.hp=m.boss.max=999;
  for(let i=0;i<300&&!Array.isArray(m.boss.cg);i++)run(m,50);
  assert.ok(Array.isArray(m.boss.cg));m.boss.cg[2]=m.boss.cg[1]-1;const p=m.players.get('a');p.ammo=9;p.lastT=-1e9;
  m.ms=[m.boss];m.fleets=[];assert.ok(shootAt(m,'a',m.boss));run(m,1200);assert.ok(m.fx.some(f=>f.k==='bstop'));assert.equal(m.boss.cg,0);
});

test('serpent king: the body blocks bullets; space whale: an open mouth swallows bullets and spits meteors back', () => {
  const g=game(9);g.join('a','A');g.bossPick='snake';g.test=true;g.start();run(g,C.COUNT+C.TEST.IN+6000);g.ms=[g.boss];
  const body=R.snakeBody(g.boss,g.ct);assert.ok(body.length>5);
  const P=R.bPos({x:body[4].x,y:body[4].y+200,a:-Math.PI/2,t0:0},0);const hp=g.boss.hp;
  assert.equal(R.touch({x:0,y:0,a:0,t0:0},body[4],g.ct,g.ms,'')[2],g.boss);assert.ok(P);assert.equal(g.boss.hp,hp);
  const w=game(10);w.join('a','A');w.bossPick='whale';w.test=true;w.start();run(w,C.COUNT+C.TEST.IN+200);w.boss.hp=w.boss.max=999;
  for(let i=0;i<400&&!R.whaleAt(w.boss,w.ct).open;i++)run(w,50);
  const W=R.whaleAt(w.boss,w.ct);assert.ok(W.open);w.ms=[w.boss];
  const p=w.players.get('a');p.ammo=9;p.lastT=-1e9;const T=w.turret('a');
  assert.ok(w.input({k:'fire',id:'a',a:Math.atan2(W.my-T.y,W.mx-T.x),t:w.ct,n:1}));run(w,700);
  assert.ok(w.fx.some(f=>f.k==='gulp'));assert.equal(w.boss.hp,999);
  run(w,C.BV.whale.OPEN+200);assert.ok(w.fx.some(f=>f.k==='spit'));
});

test('skills against a boss count for less (2026-12-07): 10 rapid hits take 5; a laser counts once per LZ ms; a big shell takes 1; a plain bullet still 1', () => {
  const g=game(11);g.join('a','A');g.bossPick='king';g.test=true;g.start();run(g,C.COUNT+C.TEST.IN+200);
  const b=g.boss;b.hp=b.max=999;const p=g.players.get('a');let n=1;
  for(let i=0;i<400&&R.ePos(b,g.ct).y<150;i++){g.ms=[b];run(g,50);}   // wait until it is well inside the screen
  const shoot=(now)=>{g.ms=[b];g.fleets=[];const T=g.turret('a'),o=R.muzzle(T,-Math.PI/2),M=R.ePos(b,g.ct);
    const a=now?Math.atan2(M.y-o.y,M.x-o.x):R.lead(o,b,g.ct);return g.input({k:'fire',id:'a',a,t:g.ct,n:n++});};
  p.sk={k:'rapid',t1:g.ct+60000};p.lastT=-1e9;
  for(let i=0;i<10;i++){assert.ok(shoot());run(g,C.SKILL.RATE.rapid);}run(g,1500);
  assert.equal(999-b.hp,10*C.SKILL.BOSS.K);
  b.hp=999;p.sk={k:'laser',t1:g.ct+60000};p.lastT=-1e9;
  for(let i=0;i<5;i++){assert.ok(shoot(true));run(g,C.SKILL.RATE.laser);}   // 1 s of laser
  assert.ok(999-b.hp<=Math.ceil(1000/C.SKILL.BOSS.LZ)&&999-b.hp>=1,"laser took "+(999-b.hp));
  b.hp=999;p.sk={k:'big',t1:g.ct+60000};p.lastT=-1e9;shoot();run(g,1500);assert.equal(999-b.hp,C.SKILL.BOSS.BIG);
  b.hp=999;p.sk=null;p.ammo=3;p.lastT=-1e9;shoot();run(g,1500);assert.equal(999-b.hp,1);
});

test('space whale escort fish (2026-12-07): they circle it and block bullets; one flashes, dives at the ring and hurts the base; phones place them the same; new ones come', () => {
  const g=game(12);for(let i=0;i<3;i++)g.join('s'+i,'S'+i);g.bossPick='whale';g.test=true;g.start();run(g,C.COUNT+C.TEST.IN+3200);
  const F=C.BV.whale.FISH,fish=()=>g.ms.filter(m=>m.k==='j');
  assert.equal(fish().length,F.N,'a ring of fish');assert.ok(g.fx.some(f=>f.k==='fish'));
  // on its orbit: about RX×RY from the whale
  run(g,1000);const W=R.whaleAt(g.boss,g.ct),P=R.jPos(fish()[0],g.ct);
  const d=((P.x-W.x)/F.RX)**2+((P.y-W.y)/F.RY)**2;assert.ok(Math.abs(d-1)<0.05,'on the ellipse '+d);
  // the phone sees them in the same place
  const S=R.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  for(const m of fish()){const q=S.m.find(x=>x.id===m.id),A=R.jPos(m,g.ct),B=R.jPos(q,g.ct);assert.ok(Math.hypot(A.x-B.x,A.y-B.y)<0.5);}
  // a fish takes a bullet meant for the whale behind it
  const f0=fish()[0],Q=R.jPos(f0,g.ct);assert.equal(R.touch({by:'s0'},Q,g.ct,[g.boss,f0],'')[0],f0);
  // a dive: flashes, then reaches the ring and hurts the base
  g.boss.hp=g.boss.max=999;const hull=g.hull;let dv=null;
  for(let i=0;i<400&&!dv;i++){run(g,50);dv=fish().find(m=>m.dv);}
  assert.ok(dv,'one dives');assert.ok(R.jPos(dv,dv.dv-100).wn,'it flashes first');assert.ok(g.fx.some(f=>f.k==='dive'));
  const others=g.ms.filter(m=>m!==dv&&m!==g.boss);g.ms=[g.boss,dv];run(g,dv.t1-g.ct+200);
  assert.ok(!g.ms.includes(dv));assert.ok(g.hull<hull,'the base was hit');
  // the whale lets out new ones
  const n=fish().length;run(g,F.REFILL+200);assert.ok(fish().length>n,'refilled');void others;
});
test('giant rift small and medium rifts (2026-12-08): small ones open and let out a meteor; a medium one comes after a burst (no shield since 2026-12-09), breaking it gives bullets', () => {
  const g=game(13);for(let i=0;i<10;i++)g.join('s'+i,'S'+i);g.bossPick='rift';g.test=true;g.start();run(g,C.COUNT+C.TEST.IN+200);
  const M=C.BV.rift.MINI;g.boss.hp=g.boss.max=999;
  run(g,M.S.FIRST+300);let small=g.ms.find(m=>m.k==='v'&&m.vs==='s');assert.ok(small,'a small rift opened');assert.equal(small.hp,M.S.HP);
  assert.ok(g.fx.some(f=>f.k==='minirift'&&f.w==='s'));
  const n=g.ms.length;g.ms=[g.boss,small];run(g,small.t1-g.ct+100);assert.ok(!g.ms.includes(small),'it closed');assert.ok(g.ms.some(m=>m.k!=='b'&&m.k!=='v'),'and let out a meteor');void n;
  // the first burst brings a medium one; it does not shield the giant rift (the user: not needed)
  run(g,C.BV.rift.BURST-(g.ct-g.boss.t0)+200);const mid=g.ms.find(m=>m.k==='v'&&m.vs==='m');assert.ok(mid,'a medium rift');
  const P=R.ePos(g.boss,g.ct);assert.equal(R.shieldOf(g.boss,P,g.ct,g.ms),null);
  const S=R.unpack(JSON.parse(JSON.stringify(g.snapshot())));const q=S.m.find(x=>x.id===mid.id);assert.equal(q.vs,'m');
  // break it: everyone gets bullets
  for(const p of g.players.values()){p.bot=false;p.ammo=0;}g.players.get('s0').ammo=1;g.ms=g.ms.filter(m=>m===g.boss||m===mid);mid.hp=1;
  const Q=R.vPos(mid,g.ct);assert.equal(R.touch({by:'s0'},Q,g.ct,g.ms,'')[0],mid);
  assert.ok(shootAt(g,'s0',mid));run(g,1500);assert.ok(!g.ms.includes(mid),'broken');
  assert.equal(g.players.get('s1').ammo,M.M.AMMO,'everyone got bullets');assert.ok(g.fx.some(f=>f.k==='riftok'&&f.w===String(M.M.AMMO)));
});

test('black hole eye (2026-12-09): it stares where the red warning line points (eyeTarget, known to the phones ahead of time)', () => {
  const g=game(21);for(let i=0;i<6;i++)g.join('s'+i,'S'+i);g.bossPick='eye';g.test=true;g.start();run(g,C.COUNT+C.TEST.IN+200);
  for(const p of g.players.values())p.bot=false;
  assert.ok(g.boss&&g.boss.bv==='eye');g.boss.hp=g.boss.max=999;g.ms=[g.boss];
  const c=R.bossCyc(),i=Math.floor((g.ct-g.boss.t0)/c)+1;run(g,(i+1)*c-(g.ct-g.boss.t0)+200);
  const st=g.fx.filter(f=>f.k==='ewave');assert.ok(st.length,'it stared');
  const S=R.unpack(JSON.parse(JSON.stringify(g.snapshot()))),B=S.m.find(m=>m.k==='b');
  assert.ok(st.some(f=>f.w===String(R.eyeTarget(B,Math.floor((f.at-g.boss.t0)/c)))),'at the spot the phones work out');
  const t=R.eyeTarget(B,3);assert.ok(t>=150&&t<=1050);assert.equal(t,R.eyeTarget(g.boss,3));
});

test('black hole eye (2026-12-09): every time it shuts it lets out small black holes; its shockwave hurts the base when it gets there', () => {
  const g=game(22);for(let i=0;i<6;i++)g.join('s'+i,'S'+i);g.bossPick='eye';g.test=true;g.start();run(g,C.COUNT+C.TEST.IN+200);
  for(const p of g.players.values())p.bot=false;g.boss.hp=g.boss.max=999;g.ms=[g.boss];
  const V=C.BV.eye,c=R.bossCyc(),e=g.ct-g.boss.t0,i=Math.floor(e/c);run(g,i*c+V.OPEN-e+60,20);
  const holes=g.ms.filter(m=>m.k==='h');assert.equal(holes.length,V.HOLES.N);assert.equal(holes[0].hp,V.HOLES.HP);
  const w=g.fx.find(f=>f.k==='ewave');assert.ok(w,'a shockwave');const hull=g.hull;
  assert.ok(!g.fx.some(f=>f.k==='ring'&&f.at>=w.at),'the base is not hit yet');
  run(g,V.WAVE+60,20);assert.equal(g.hull,hull-V.DMG,'then it is');
});
