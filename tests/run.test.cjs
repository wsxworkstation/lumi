// 霓虹冲刺 NEON DASH (was 像素冲刺): the rules (engine.js), the pictures (art.js) and the cloud functions' prices, without a browser.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const E=require('../dist/run/engine.js');
const A=require('../dist/run/art.js');
const {C}=E;
const root=path.join(__dirname,'..');

const QS=[
  {type:'mc',options:['a','b','c','d']},{type:'mc',options:['对','错']},{type:'multi',options:['a','b','c']},
  {type:'fill',options:[]},{type:'mc',options:['1','2','3','4','5']},{type:'mc',options:['x','y','z']},
];
const ANS=[1,0,null,null,4,2];     // the right door for each question (0-based)

/* A careful runner: dodges crates, jumps hurdles, slides under bars; at doors goes to the given door. */
function drive(r,{answer=(gi)=>ANS[gi],cloud=(gi,choice)=>choice===ANS[gi],maxMs=600000,dodge=true}={}){
  const s=r.s;let t=0;
  r.start();
  while(s.ph!=='end'&&t<maxMs){
    if(s.ph==='over'){if(!r.revive())break;r.start();}
    if(dodge&&s.ph==='run'){
      const ahead=r.T.obs.filter(o=>!o.hit&&!o.gone&&o.z+(o.len||0)>s.z&&o.z<s.z+14);   // a hole counts until its end
      const rowZ=ahead.length?ahead[0].z:null;
      if(rowZ!=null){
        const row=ahead.filter(o=>Math.abs(o.z-rowZ)<0.01);
        const at=l=>row.find(o=>o.lane===l);
        // pick a lane: free > low/high > block
        const cost=l=>!at(l)?0:E.SOLID[at(l).k]?9:1;
        const best=[0,1,2].sort((a,b)=>cost(a)-cost(b)||Math.abs(a-s.lane)-Math.abs(b-s.lane))[0];
        if(cost(best)<cost(s.lane)||(cost(s.lane)>0&&best!==s.lane&&cost(best)===0)){if(best<s.lane)r.input('left');else if(best>s.lane)r.input('right');}
        const o=at(s.lane),d=rowZ-s.z;
        if(o&&o.k==='low'&&d<s.v*0.32&&s.y===0)r.input('up');
        if(row.some(x=>x.k==='tire')&&d<s.v*0.3&&s.y===0)r.input('up');
        if(o&&o.k==='high'&&d<s.v*0.3&&s.slide===0)r.input('down');
      }
    }
    if(s.ph==='choose'){
      const want=answer(s.gi);
      if(s.slot<want)r.input('right');else if(s.slot>want)r.input('left');
      else if(Math.abs(s.x-E.slotX(want,r.gate().n))<0.01)r.input('go');
    }
    for(const e of r.drain()){
      if(e.k==='answer')r.result(cloud(e.gate,e.choice));
      if(e.k==='ready'&&!e.door)r.result(true);
    }
    r.tick(16);t+=16;
  }
  return t;
}

test('the road: one gate per question (doors for choice questions, a booth for the rest), clear space around gates', () => {
  const T=E.buildTrack(QS,42);
  assert.equal(T.gates.length,QS.length);
  assert.deepEqual(T.gates.map(g=>g.kind),['door','door','booth','booth','door','door']);
  assert.deepEqual(T.gates.map(g=>g.n),[4,2,0,0,5,3]);
  for(const g of T.gates){
    const near=T.obs.filter(o=>o.z>g.z-C.CLEAR&&o.z<g.z+C.AFTER);
    assert.equal(near.length,0,'nothing in the way near gate '+g.i);
  }
  const last=T.gates[T.gates.length-1];
  assert.equal(T.obs.filter(o=>o.z>last.z).length,0,'the home stretch has only coins');
  assert.ok(T.coins.filter(c=>c.z>last.z).length>=20);
  // every row of obstacles can be passed: never three crates
  const rows=new Map();for(const o of T.obs)(rows.get(o.z)||rows.set(o.z,[]).get(o.z)).push(o);
  for(const row of rows.values()){assert.ok(row.filter(o=>o.k==='block').length<=2,'a row is never all crates');assert.ok(new Set(row.map(o=>o.lane)).size===row.length);}
  // no coin inside a crate
  for(const c of T.coins)assert.ok(!T.obs.some(o=>o.k==='block'&&o.lane===c.lane&&Math.abs(o.z-c.z)<1.2),'coin clear of crates');
  assert.deepEqual(E.buildTrack(QS,42),E.buildTrack(QS,42),'same seed, same road');
});

test('a careful runner who knows every answer finishes with all gates first time, no bumps, and coins', () => {
  for(const seed of [1,2,3,4,5]){
    const r=E.createRun({questions:QS,seed});
    drive(r);
    const sum=r.summary();
    assert.equal(r.s.ph,'end','seed '+seed);
    assert.equal(sum.first,QS.length);assert.equal(sum.wrongs,0);
    assert.equal(sum.hits,0,'no bumps, seed '+seed);
    assert.ok(sum.coins>QS.length*C.BONUS_FIRST,'coins '+sum.coins);
    assert.equal(sum.maxCombo,QS.length);
  }
});

test('the runner stops at the line before a door and waits there for as long as it takes', () => {
  const r=E.createRun({questions:QS,seed:3}),s=r.s;r.start();
  let t=0;while(s.ph!=='choose'&&t<60000){r.tick(16);t+=16;}
  assert.equal(s.ph,'choose');
  assert.ok(Math.abs(s.z-(r.gate().z-C.LINE))<0.01);
  const z=s.z;for(let i=0;i<3000;i++)r.tick(16);   // 48 s of thinking
  assert.equal(s.z,z);assert.equal(s.ph,'choose');
  const ev=r.drain().map(e=>e.k);assert.ok(ev.includes('board')&&ev.includes('ready'));
});

test('a wrong door bounces you back and turns grey; you cannot pick it again; a lost connection does not count', () => {
  const r=E.createRun({questions:QS,seed:3}),s=r.s;r.start();
  let t=0;while(s.ph!=='choose'&&t<60000){r.tick(16);t+=16;}
  r.drain();
  while(s.slot>0)r.input('left');
  assert.ok(r.input('go'));assert.equal(s.ph,'dash');
  assert.deepEqual(r.drain().find(e=>e.k==='answer'),{k:'answer',gate:0,choice:0});
  for(let i=0;i<60;i++)r.tick(16);
  assert.equal(s.ph,'wait','reached the door before the cloud answered');
  r.result(false);
  assert.equal(s.ph,'bounce');assert.deepEqual(r.gate().off,[0]);assert.equal(s.wrongs,1);
  for(let i=0;i<60;i++)r.tick(16);
  assert.equal(s.ph,'choose');assert.notEqual(s.slot,0,'moved off the grey door');
  assert.equal(r.input('door',0),false,'the grey door cannot be chosen');
  assert.equal(r.input('left'),false,'nothing enabled to the left');
  // a lost connection: back to the line, nothing marked
  r.input('go');r.result(null);for(let i=0;i<80;i++)r.tick(16);
  assert.equal(s.ph,'choose');assert.deepEqual(r.gate().off,[0]);assert.equal(s.wrongs,1);
  assert.ok(r.drain().some(e=>e.k==='neterr'));
  // tapping a door only picks it (tapping again does nothing); ↑ runs in; right this time but not first try
  r.input('door',1);assert.equal(s.slot,1);r.input('door',1);assert.equal(s.ph,'choose');
  r.input('up');assert.equal(s.ph,'dash');
  r.result(true);for(let i=0;i<60;i++)r.tick(16);
  assert.equal(s.ph,'run');assert.equal(s.gi,1);assert.equal(s.combo,0);
  const right=r.drain().find(e=>e.k==='right');assert.equal(right.first,false);assert.equal(right.bonus,C.BONUS_LATER);
});

test('booths: a wrong answer stays at the booth, a right one goes on', () => {
  const r=E.createRun({questions:[{type:'fill',options:[]},{type:'mc',options:['a','b']}],seed:9}),s=r.s;r.start();
  let t=0;while(s.ph!=='booth'&&t<60000){r.tick(16);t+=16;}
  assert.equal(s.ph,'booth');
  r.result(false);assert.equal(s.ph,'booth');assert.equal(r.gate().wrong,1);
  r.result(true);assert.equal(s.ph,'run');assert.equal(s.gi,1);
});

test('bumps cost 5 coins and slow you down; the dash after a first-try answer cannot be hurt; streaks multiply coins', () => {
  const r=E.createRun({questions:QS,seed:5}),s=r.s;
  // run without dodging: some bumps
  drive(r,{dodge:false});
  assert.ok(s.hits>0,'ran into things');assert.ok(s.lost>0);
  // a bump during the dash smashes through
  const r2=E.createRun({questions:QS,seed:5});r2.start();r2.s.boost=99999;
  for(let i=0;i<300;i++){r2.tick(16);for(const e of r2.drain())if(e.k==='answer')r2.result(true);}
  assert.equal(r2.s.hits,0);
  // multiplier
  const r3=E.createRun({questions:QS,seed:5});r3.s.combo=2;assert.equal(r3.mult(),1);r3.s.combo=3;assert.equal(r3.mult(),2);r3.s.combo=6;assert.equal(r3.mult(),3);
});

/* a canvas 2D context that accepts every call (the drawings run in Node; it counts what was drawn and checks numbers) */
function fakeCtx(){
  const st={calls:0,bad:0};
  const grad={addColorStop(o,c){if(!(o>=0&&o<=1))st.bad++;}};
  const ctx=new Proxy({},{get(t,k){if(k==='st')return st;if(k in t)return t[k];
    if(/^create(Linear|Radial)Gradient$/.test(k))return (...a)=>{if(a.some(v=>!Number.isFinite(v)))st.bad++;return grad;};
    return (...a)=>{st.calls++;if(a.some(v=>typeof v==='number'&&!Number.isFinite(v)))st.bad++;};},
    set(t,k,v){t[k]=v;return true;}});
  return ctx;
}
test('smooth neon drawings: every skin in every pose, every thing on the road, the boulder and coins; the shop prices match the cloud', () => {
  assert.equal(A.SKINS.length,36);
  assert.deepEqual(A.SKINS.map(k=>k.id),A.SKINS.map((_,i)=>i),'skin IDs are stable array indexes');
  const legendary=A.SKINS.filter(k=>k.legendary);
  assert.equal(legendary.length,10);
  assert.ok(Math.min(...legendary.map(k=>k.price))>Math.max(...A.SKINS.filter(k=>!k.legendary).map(k=>k.price)));
  for(const k of A.SKINS)for(const pose of ['run','jump','fall','slide','flat'])for(const ph of [0,1,2.5,4]){
    const g=fakeCtx();A.runner(g,k.id,{x:100,y:200,k:60,pose,ph,lean:ph>2?0.7:-0.5,t:ph*500});
    assert.ok(g.st.calls>40,`skin ${k.id} ${pose} draws a body`);assert.equal(g.st.bad,0,`skin ${k.id} ${pose}: no NaN`);
  }
  const args={door:[[0,0],[1,0],[2,0],[3,0],[4,0],[2,1]],hover:[[0,0],[1,1],[2,0]],power:['box','heart',...E.POWERS].map(k=>[k])};
  for(const k of ['box','heart',...E.POWERS])assert.ok(A.PWC[k],k+' has a colour');
  assert.deepEqual(Object.keys(A.BOX).sort(),Object.keys(A.P).sort(),'every thing has a box and a drawing');
  for(const name of Object.keys(A.P))for(const a of args[name]||[[]]){const g=fakeCtx();A.P[name](g,40,...a);assert.ok(g.st.calls>5,name+' draws');assert.equal(g.st.bad,0,name+': no NaN');}
  for(const hot of [false,true]){const g=fakeCtx();A.boulder(g,200,600,150,1.3,500,hot);assert.ok(g.st.calls>50);assert.equal(g.st.bad,0);}
  for(const sp of [0,1.57,3]){const g=fakeCtx();A.coin(g,10,10,8,sp);assert.equal(g.st.bad,0);}
  const sql=fs.readFileSync(path.join(root,'supabase/setup.sql'),'utf8');
  const m=sql.match(/prices int\[\] := array\[([\d,]+)\]/);assert.ok(m,'price list in setup.sql');
  assert.deepEqual(m[1].split(',').map(Number),A.SKINS.map(k=>k.price));
  assert.deepEqual(A.SKINS.filter(k=>k.price===0).map(k=>k.id),[0,1],'the two free skins are the default wallet');
  for(const f of ['lumi_quiz_check','lumi_run_wallet','lumi_run_finish','lumi_run_board','lumi_run_buy'])
    assert.ok(new RegExp(`grant execute on function public\\.${f}\\(`).test(sql),f+' is callable by students');
});

test('rear-view atlas selects the right frame in each pose and ignores an invalid sheet', () => {
  const isolated={module:{exports:{}}};
  require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'dist/run/art.js'),'utf8'),isolated);
  const art=isolated.module.exports;
  const sheet={width:432,height:384};
  assert.equal(art.setRunnerSheet(0,{width:432,height:192}),false);
  assert.equal(art.setRunnerSheet(99,sheet),false);
  assert.equal(art.setRunnerSheet(0,sheet),true);
  for(const [pose,phase,x,y] of [
    ['run',0,144,0],['run',Math.PI/2,0,0],['run',3*Math.PI/2,288,0],
    ['jump',0,0,192],['fall',0,144,192],['slide',0,288,192],['flat',0,0,0],
  ]){
    const calls=[];
    const g=fakeCtx();
    g.drawImage=(...args)=>calls.push(args);
    art.runner(g,0,{x:100,y:200,k:60,pose,ph:phase});
    assert.equal(calls.length,1,pose);
    assert.deepEqual(calls[0].slice(0,5),[sheet,x,y,144,192],pose);
  }
});

test('the page: loads the zoom guard first, is stamped on deploy, and the practice list links to it', () => {
  const html=fs.readFileSync(path.join(root,'dist/run/index.html'),'utf8');
  assert.ok(html.indexOf('../touch-guard.js?v=__V__')>0&&html.indexOf('../touch-guard.js')<html.indexOf('run.css'));
  for(const f of ['engine.js','art.js','audio.js','game.js','run.css'])assert.ok(html.includes(`./${f}?v=__V__`),f);
  const yml=fs.readFileSync(path.join(root,'.github/workflows/pages.yml'),'utf8');assert.ok(yml.includes('dist/run/index.html'));
  const quiz=fs.readFileSync(path.join(root,'dist/quiz-app.js'),'utf8');assert.ok(quiz.includes('./${k}/?quiz=')&&quiz.includes("['run','霓虹冲刺"));
  assert.ok(fs.readFileSync(path.join(root,'dist/quiz.html'),'utf8').includes('name="lumi-version" content="__V__"'));
});

const LONG=Array.from({length:10},(_,i)=>({type:'mc',options:['a','b','c']}));
test('later stretches have cars, falling boxes and rolling tires; every row still has a way through', () => {
  const T=E.buildTrack(LONG,7);
  const kinds=new Set();for(const sd of [7,8,9])for(const o of E.buildTrack(LONG,sd).obs)kinds.add(o.k);
  for(const k of ['car','drop','tire'])assert.ok(kinds.has(k),k);
  const firstStretch=T.obs.filter(o=>o.z<T.gates[0].z);
  assert.ok(firstStretch.every(o=>['block','low','high'].includes(o.k)),'the first stretch is plain');
  const rows=new Map();for(const o of T.obs)(rows.get(o.z)||rows.set(o.z,[]).get(o.z)).push(o);
  for(const row of rows.values())assert.ok(row.filter(o=>E.SOLID[o.k]).length<=2);
  // a car drives at you and reaches its row exactly when you do; a box lands before you get there
  const car=T.obs.find(o=>o.k==='car');
  assert.equal(E.carZ(car,car.z-200),car.z+C.CAR_PARK);assert.equal(E.carZ(car,car.z),car.z);
  assert.ok(E.carZ(car,car.z-20)>E.carZ(car,car.z-10));
  const box=T.obs.find(o=>o.k==='drop');
  assert.equal(E.dropY(box,box.z-40),C.DROP_H);assert.equal(E.dropY(box,box.z-C.DROP_LAND),0);
  assert.ok(T.pws.length>=5,'power-ups on the road');
  for(const p of T.pws)assert.ok(!T.obs.some(o=>o.lane===p.lane&&Math.abs(o.z-p.z)<2&&E.SOLID[o.k]),'power-up not inside a crate');
  // the careful bot still finishes with no bumps
  for(const seed of [7,8]){const r=E.createRun({questions:LONG,seed});drive(r,{answer:()=>0,cloud:(g,c)=>c===0});assert.equal(r.s.ph,'end');assert.equal(r.s.hits,0,'seed '+seed);assert.equal(r.s.crushes,0);}
});

test('the boulder: bumps bring it closer, clean running pushes it back, it catches you for 20 % of your coins; it waits at doors', () => {
  const r=E.createRun({questions:LONG,seed:4}),s=r.s;
  assert.equal(s.bd,C.BD0);
  const fa=C.FEVER_AT;C.FEVER_AT=99;   // (fever would make this runner untouchable)
  try{drive(r,{dodge:false,answer:()=>0,cloud:(g,c)=>c===0});}finally{C.FEVER_AT=fa;}
  assert.ok(s.hits>3);assert.ok(s.crushes>=1,'ran into enough things to get caught');
  const ev=[];const r2=E.createRun({questions:LONG,seed:4});r2.start();r2.s.coins=100;r2.s.bd=-0.1;
  r2.tick(16);const crush=r2.drain().find(e=>e.k==='crush');
  assert.ok(crush);assert.equal(crush.lose,20);assert.equal(r2.s.coins,80);assert.equal(r2.s.bd,C.BD0);assert.ok(r2.s.safe>0);
  // at a door it does not move, and a wrong door brings it closer but never to you
  const r3=E.createRun({questions:LONG,seed:4}),s3=r3.s;r3.start();
  let t=0;while(s3.ph!=='choose'&&t<60000){r3.tick(16);t+=16;}
  const bd=s3.bd;for(let i=0;i<500;i++)r3.tick(16);assert.equal(s3.bd,bd);
  for(let k=0;k<2;k++){r3.input(k?'left':'right');r3.input('go');r3.drain();r3.result(false);for(let i=0;i<60;i++)r3.tick(16);}
  assert.ok(s3.bd>=C.BD_DOOR&&s3.bd<bd);assert.equal(s3.crushes,0);
});

test('mystery boxes: kept on the item button until pressed, one at a time; a heart only when one is lost', () => {
  const r=E.createRun({questions:LONG,seed:4}),s=r.s;r.start();
  const box=()=>{const p={k:'box',lane:s.lane,z:s.z+0.3,got:false};r.T.pws=[p];r.tick(50);return p;};
  const p1=box();assert.ok(p1.got);assert.ok(E.POWERS.includes(s.item),'got '+s.item);
  const ev=r.drain().find(e=>e.k==='power');assert.equal(ev.what,s.item);
  const had=s.item,p2=box();assert.equal(p2.got,false,'hands full: it stays on the road');assert.equal(s.item,had);
  assert.ok(r.drain().some(e=>e.k==='full'));
  // never the same twice in a row; hearts only when hurt
  const seen=new Set();
  for(let i=0;i<40;i++){const last=s.item;s.item=null;box();assert.notEqual(s.item,last);assert.notEqual(s.item,'heart');seen.add(s.item);}
  assert.ok(seen.size>=4,'all kinds turn up');
  s.item=null;s.hearts=1;let hearts=0;for(let i=0;i<20;i++){s.item=null;const h=s.hearts;box();if(s.hearts>h)hearts++;s.hearts=1;}
  assert.ok(hearts>=5,'hurt: boxes often hold a heart ('+hearts+')');
  // pressing the button only works while running
  s.item='shield';s.ph='choose';assert.equal(r.input('item'),false);s.ph='run';
  assert.ok(r.input('item'));assert.equal(s.item,null);assert.equal(s.shield,1);assert.equal(r.input('item'),false,'nothing left');
});

test('items: shock wave clears the road ahead, slow motion slows the world, giant smashes for coins, shield, rocket', () => {
  const r=E.createRun({questions:LONG,seed:4}),s=r.s;r.start();for(let i=0;i<30;i++)r.tick(16);
  // shock wave
  r.T.obs=[{k:'block',lane:0,z:s.z+12,hit:false},{k:'low',lane:2,z:s.z+30,hit:false},{k:'block',lane:1,z:s.z+40,hit:false},{k:'car',lane:1,z:s.z+36,c:0,hit:false}];
  const far={k:'block',lane:1,z:s.z+C.WAVE_LEN+5,hit:false};r.T.obs.push(far);
  const ahead=r.T.obs.filter(o=>o.z<s.z+C.WAVE_LEN);
  s.bd=3;s.item='wave';r.input('item');
  assert.ok(ahead.every(o=>o.gone));assert.ok(!far.gone,'only the road ahead');assert.equal(s.bd,C.BD_MAX);
  assert.equal(r.drain().find(e=>e.k==='wave').n,ahead.length);
  // slow motion: the same real time covers less road
  const r2=E.createRun({questions:LONG,seed:4}),s2=r2.s;r2.start();r2.T.obs=[];for(let i=0;i<20;i++)r2.tick(16);
  const v=s2.v;let z=s2.z;for(let i=0;i<30;i++)r2.tick(16);const normal=s2.z-z;
  s2.item='slow';r2.input('item');z=s2.z;for(let i=0;i<30;i++)r2.tick(16);
  assert.ok(s2.z-z<normal*0.6,'slow motion '+(s2.z-z)+' < '+normal);assert.ok(v>0);
  for(let i=0;i<400;i++)r2.tick(16);assert.equal(s2.slowmo,0,'ends after 5 s');
  // giant: running into a crate smashes it for coins, no bump
  const r3=E.createRun({questions:LONG,seed:4}),s3=r3.s;r3.start();r3.tick(16);
  s3.item='giant';r3.input('item');s3.lane=1;s3.x=0;const c0=s3.coins;
  r3.T.obs=[{k:'block',lane:1,z:s3.z+0.4,hit:false}];r3.tick(50);
  assert.equal(s3.hits,0);assert.equal(s3.coins-c0,C.SMASH_COIN);assert.ok(r3.drain().some(e=>e.k==='smash'&&e.big));
  // shield takes one bump
  s3.giant=0;s3.item='shield';r3.input('item');r3.T.obs=[{k:'block',lane:1,z:s3.z+0.4,hit:false}];r3.tick(50);
  assert.equal(s3.hits,0);assert.equal(s3.shield,0);
  // rocket: flies over everything, never past the next gate's stop
  const r4=E.createRun({questions:LONG,seed:4}),s4=r4.s;r4.start();r4.tick(16);
  s4.item='rocket';r4.input('item');assert.ok(s4.fly>0);assert.equal(s4.bd,C.BD_MAX);
  for(let i=0;i<80;i++)r4.tick(16);assert.ok(s4.y>2.5,'up in the air');assert.equal(s4.hits,0);
  for(let i=0;i<400;i++)r4.tick(16);assert.equal(s4.fly,0);assert.equal(s4.y,0,'landed');
});

test('events: every stretch after the first, all five kinds in any five in a row, announced; each one can be run through with no bumps', () => {
  const T=E.buildTrack(LONG,3);
  assert.deepEqual(T.evs.map(e=>e.g),LONG.map((q,i)=>i).slice(1));
  for(let seed=1;seed<6;seed++){const ks=E.buildTrack(LONG,seed).evs.map(e=>e.k);
    assert.deepEqual(ks.slice(0,5).sort(),[...E.EVENTS].sort(),'the first five are all different');}
  // after every gate: about 2 s of open road (coins only) before the first obstacle
  for(let seed=1;seed<6;seed++){const t=E.buildTrack(LONG,seed);
    t.gates.slice(0,-1).forEach((g,i)=>{const v=Math.min(C.VMAX,C.V0+C.VSTEP*(i+1)),open=C.SAFE_S*v-0.6;
      assert.equal(t.obs.filter(o=>o.z>g.z&&o.z<g.z+open).length,0,'open road after gate '+i);
      assert.ok(t.coins.some(c=>c.z>g.z&&c.z<g.z+open),'coins on the open road');});}
  for(const e of T.evs){const g=T.gates[e.g];assert.ok(e.z1<g.z-C.CLEAR+3,'over before the gate');}
  // collapse: always a lane that is not falling away
  for(let seed=1;seed<8;seed++){const t=E.buildTrack(LONG,seed);const by=new Map();for(const h of t.holes)(by.get(h.z)||by.set(h.z,[]).get(h.z)).push(h.lane);
    for(const l of by.values())assert.ok(l.length<=2);}
  // the careful runner (no fever, no dash) gets through every event without a bump; every event is announced
  const save=[C.FEVER_AT,C.BOOST_MS];C.FEVER_AT=99;C.BOOST_MS=0;
  try{for(const seed of [1,2,3,4,5,6]){const r=E.createRun({questions:LONG,seed}),told=[];
    const drain=r.drain;r.drain=()=>{const ev=drain();for(const e of ev)if(e.k==='event')told.push(e.what);return ev;};
    drive(r,{answer:()=>0,cloud:(g,c)=>c===0});
    assert.equal(r.s.ph,'end');assert.equal(r.s.hits,0,'seed '+seed);assert.deepEqual(told,r.T.evs.map(e=>e.k));}}
  finally{[C.FEVER_AT,C.BOOST_MS]=save;}
});

test('falling into a hole: a bump, and you are put back on a lane that is still there; jumping or a shield saves you', () => {
  const r=E.createRun({questions:LONG,seed:4}),s=r.s;r.start();r.tick(16);
  r.T.obs=[];r.T.holes=[{k:'hole',lane:1,z:s.z+0.5,len:10,hit:false},{k:'hole',lane:2,z:s.z+0.5,len:10,hit:false}];
  s.lane=1;s.x=0;s.boost=0;for(let i=0;i<10;i++)r.tick(16);
  assert.equal(s.hits,1);assert.equal(s.lane,0,'moved to the lane that is still there');assert.ok(r.drain().some(e=>e.k==='hit'&&e.what==='hole'));
  const r2=E.createRun({questions:LONG,seed:4}),s2=r2.s;r2.start();r2.tick(16);
  r2.T.holes=[{k:'hole',lane:1,z:s2.z+0.5,len:3,hit:false}];s2.lane=1;s2.x=0;s2.item='shield';r2.input('item');
  for(let i=0;i<15;i++)r2.tick(16);assert.equal(s2.hits,0);assert.equal(s2.shield,0);
  assert.ok(s2.sink>0||s2.lane!==1,'a shield still drops you through (no cost), it does not walk on air');
  // just hit: you still fall (a hole never looks like solid road) but it costs nothing; fever bounces across
  const r3=E.createRun({questions:LONG,seed:4}),s3=r3.s;r3.start();r3.tick(16);r3.T.obs=[];
  r3.T.holes=[{k:'hole',lane:1,z:s3.z+0.5,len:10,hit:false}];s3.lane=1;s3.x=0;s3.boost=0;s3.safe=2000;const c0=s3.coins;
  for(let i=0;i<10;i++)r3.tick(16);assert.equal(s3.hits,0);assert.equal(s3.coins,c0);assert.notEqual(s3.lane,1);assert.ok(s3.sink>0);
  const r4=E.createRun({questions:LONG,seed:4}),s4=r4.s;r4.start();r4.tick(16);r4.T.obs=[];
  r4.T.holes=[{k:'hole',lane:1,z:s4.z+0.5,len:10,hit:false}];s4.lane=1;s4.x=0;s4.fever=true;let up=0;
  for(let i=0;i<60;i++){r4.tick(16);if(s4.y>0.05)up++;}assert.equal(s4.hits,0);assert.equal(s4.sink,0);assert.ok(up>10,'bounces');
});

test('fever: three first-try answers in a row; faster, cannot be hurt, smash for coins; ends at the next gate; a coin tunnel pays double', () => {
  const r=E.createRun({questions:LONG,seed:4}),s=r.s;
  let fevers=0,ends=0;const drain=r.drain;r.drain=()=>{const ev=drain();for(const e of ev){if(e.k==='fever')fevers++;if(e.k==='feverEnd')ends++;}return ev;};
  drive(r,{answer:()=>0,cloud:(g,c)=>c===0});   // dodging: a bot that never dodges can be caught until GAME OVER, which ends the streak
  assert.equal(s.overs,0);assert.equal(fevers,LONG.length-2,'from the 3rd answer on');assert.ok(ends>=fevers-1);
  assert.equal(r.summary().fevers,fevers);
  const r2=E.createRun({questions:LONG,seed:4}),s2=r2.s;r2.start();r2.tick(16);s2.fever=true;s2.boost=0;s2.lane=1;s2.x=0;
  r2.T.obs=[{k:'block',lane:1,z:s2.z+0.4,hit:false}];const c0=s2.coins;r2.tick(50);assert.equal(s2.hits,0);assert.equal(s2.coins-c0,C.SMASH_COIN);
  // tunnel coins ×2
  const r3=E.createRun({questions:LONG,seed:4}),s3=r3.s;r3.start();r3.tick(16);s3.lane=1;s3.x=0;
  r3.T.tunnels=[{z0:s3.z-1,z1:s3.z+50}];r3.T.coins=[{z:s3.z+0.3,lane:1,y:0,got:false}];const c1=s3.coins;r3.tick(50);assert.equal(s3.coins-c1,C.TUNNEL_X);
});

test('a late dodge past a crate is a NICE (+2)', () => {
  const r=E.createRun({questions:LONG,seed:4}),s=r.s;r.start();
  r.T.obs=[{k:'block',lane:1,z:s.z+1.5,hit:false}];s.lane=1;s.x=0;
  r.tick(30);r.input('right');for(let i=0;i<20;i++)r.tick(16);
  const n=r.drain().find(e=>e.k==='nice');assert.ok(n);assert.equal(s.hits,0);assert.equal(s.nices,1);
});

test('pictures: the optional Codex pictures listed in game.js are all in the brief, and each has a drawing in code', () => {
  const src=fs.readFileSync(path.join(root,'dist/run/game.js'),'utf8');
  const m=src.match(/HD_FILES=(\[[^\]]+\])/);assert.ok(m,'list of pictures in game.js');
  const names=eval(m[1]);
  const doc=fs.readFileSync(path.join(root,'docs/neon-dash-art.md'),'utf8');
  for(const n of names)assert.ok(doc.includes(n),n+' is in the brief for Codex');
  const draws={'laser-low':'laserLow','laser-high':'laserHigh'};
  for(const n of names.filter(n=>!/^sky-/.test(n))){const k=draws[n]||n.replace(/^pw-.*/,'power').replace(/^hover-\d/,'hover');assert.ok(A.P[k],n+' is drawn in code too');}
  assert.ok(!/Press\+Start/.test(fs.readFileSync(path.join(root,'dist/run/index.html'),'utf8')),'no pixel font');
});

test('three hearts: the boulder catching you costs one, bumps do not; homework GAME OVER keeps the answers and goes on from the last gate', () => {
  const r=E.createRun({questions:LONG,seed:4}),s=r.s;r.start();
  assert.equal(s.hearts,C.HEARTS);
  // run to the first door, answer it, then get caught three times
  let t=0;while(s.ph!=='choose'&&t<60000){r.tick(16);t+=16;}
  while(s.slot>0)r.input('left');r.input('go');r.result(true);for(let i=0;i<80;i++)r.tick(16);
  assert.equal(s.gi,1);assert.equal(s.ph,'run');
  s.coins=50;const hits0=s.hits;r.T.obs=[];r.T.holes=[];
  for(let k=0;k<2;k++){s.bd=-0.1;r.tick(16);assert.equal(s.hearts,C.HEARTS-1-k);for(let i=0;i<120;i++)r.tick(16);}
  assert.equal(s.ph,'run','still running with one heart');
  s.bd=-0.1;r.tick(16);
  const ev=r.drain();assert.ok(ev.some(e=>e.k==='over'&&!e.hard));
  assert.equal(s.ph,'over');assert.equal(s.hearts,0);
  assert.equal(s.hits,hits0,'a crush is not a bump');
  const z=s.z;for(let i=0;i<100;i++)r.tick(16);assert.equal(s.z,z,'frozen while GAME OVER shows');
  assert.ok(r.revive());
  assert.equal(s.ph,'ready');assert.equal(s.coins,0,'this run\'s coins are gone');assert.equal(s.combo,0);assert.equal(s.hearts,C.HEARTS);
  assert.equal(s.gi,1,'the answered gate stays answered');assert.equal(s.z,r.T.gates[0].z+C.RESTART);
  assert.ok(r.T.obs.filter(o=>o.z>s.z).every(o=>!o.hit),'the road ahead is fresh');
  r.start();for(let i=0;i<100;i++)r.tick(16);assert.ok(s.z>r.T.gates[0].z+C.RESTART,'running again');
  assert.equal(s.overs,1);
});

test('challenge runs (a finished practice played again) cannot be revived; five first-try answers in a row give a heart back', () => {
  const r=E.createRun({questions:LONG,seed:4,hard:true}),s=r.s;r.start();r.tick(16);
  s.hearts=1;s.bd=-0.1;r.tick(16);
  assert.equal(s.ph,'over');assert.ok(r.drain().some(e=>e.k==='over'&&e.hard));
  assert.equal(r.revive(),false,'starts over instead');
  const r2=E.createRun({questions:LONG,seed:4}),s2=r2.s;
  drive(r2,{answer:()=>0,cloud:(g,c)=>{if(g===0)s2.hearts=1;return c===0;}});
  assert.equal(s2.ph,'end');
  assert.ok(s2.hearts>=2,'got a heart back after 5 in a row: '+s2.hearts);
});

test('a wrong answer makes the boulder angry: much closer, and it keeps closing in for 3 s after the gate', () => {
  const r=E.createRun({questions:LONG,seed:4}),s=r.s;r.start();
  let t=0;while(s.ph!=='choose'&&t<60000){r.tick(16);t+=16;}
  const bd=s.bd;
  r.input('right');r.input('go');r.drain();r.result(false);for(let i=0;i<60;i++)r.tick(16);
  assert.ok(Math.abs(s.bd-Math.max(C.BD_DOOR,bd-C.BD_WRONG))<1e-9);assert.ok(s.angry);
  const w=r.drain().find(e=>e.k==='wrong');assert.ok(w&&w.bd===s.bd);
  for(let i=0;i<300;i++)r.tick(16);assert.equal(s.ph,'choose','never caught while thinking');
  while(s.slot>0)r.input('left');r.input('go');r.result(true);for(let i=0;i<40;i++)r.tick(16);
  assert.equal(s.ph,'run');assert.ok(s.rage>0);const b1=s.bd;
  for(let i=0;i<60;i++)r.tick(16);
  assert.ok(s.bd<b1,'still coming after the gate');
  for(let i=0;i<200;i++)r.tick(16);assert.ok(s.rage<=0,'calms down after 3 s');
});
