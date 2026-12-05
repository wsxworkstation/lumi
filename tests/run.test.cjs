// 像素冲刺 PIXEL DASH: the rules (engine.js), the pictures (art.js) and the cloud functions' prices, without a browser.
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
    if(dodge&&s.ph==='run'){
      const ahead=r.T.obs.filter(o=>!o.hit&&o.z>s.z&&o.z<s.z+14);
      const rowZ=ahead.length?ahead[0].z:null;
      if(rowZ!=null){
        const row=ahead.filter(o=>Math.abs(o.z-rowZ)<0.01);
        const at=l=>row.find(o=>o.lane===l);
        // pick a lane: free > low/high > block
        const cost=l=>!at(l)?0:at(l).k==='block'?9:1;
        const best=[0,1,2].sort((a,b)=>cost(a)-cost(b)||Math.abs(a-s.lane)-Math.abs(b-s.lane))[0];
        if(cost(best)<cost(s.lane)||(cost(s.lane)>0&&best!==s.lane&&cost(best)===0)){if(best<s.lane)r.input('left');else if(best>s.lane)r.input('right');}
        const o=at(s.lane),d=rowZ-s.z;
        if(o&&o.k==='low'&&d<s.v*0.32&&s.y===0)r.input('up');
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
  // tap a door to choose it, tap again to run in; right this time but not first try
  r.input('door',1);assert.equal(s.slot,1);r.input('door',1);assert.equal(s.ph,'dash');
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
  assert.ok(s.hits>0,'ran into things');assert.ok(s.lost>0&&s.lost<=s.hits*C.HIT_LOSE);
  // a bump during the dash smashes through
  const r2=E.createRun({questions:QS,seed:5});r2.start();r2.s.boost=99999;
  for(let i=0;i<300;i++){r2.tick(16);for(const e of r2.drain())if(e.k==='answer')r2.result(true);}
  assert.equal(r2.s.hits,0);
  // multiplier
  const r3=E.createRun({questions:QS,seed:5});r3.s.combo=2;assert.equal(r3.mult(),1);r3.s.combo=3;assert.equal(r3.mult(),2);r3.s.combo=6;assert.equal(r3.mult(),3);
});

test('pixel art: every skin draws every frame; the shop prices match the cloud', () => {
  assert.equal(A.SKINS.length,10);
  for(const k of A.SKINS)for(const f of ['a','b','jump','slide']){
    const g=A.runner(k.id,f);assert.equal(g.w,18);assert.equal(g.h,27);
    assert.ok(g.d.filter(Boolean).length>150,`skin ${k.id} ${f} has a body`);
  }
  for(let i=0;i<5;i++){assert.ok(A.door(i,false).d.some(Boolean));assert.ok(A.door(i,true).d.some(Boolean));}
  const sql=fs.readFileSync(path.join(root,'supabase/setup.sql'),'utf8');
  const m=sql.match(/prices int\[\] := array\[([\d,]+)\]/);assert.ok(m,'price list in setup.sql');
  assert.deepEqual(m[1].split(',').map(Number),A.SKINS.map(k=>k.price));
  assert.deepEqual(A.SKINS.filter(k=>k.price===0).map(k=>k.id),[0,1],'the two free skins are the default wallet');
  for(const f of ['lumi_quiz_check','lumi_run_wallet','lumi_run_finish','lumi_run_board','lumi_run_buy'])
    assert.ok(new RegExp(`grant execute on function public\\.${f}\\(`).test(sql),f+' is callable by students');
});

test('the page: loads the zoom guard first, is stamped on deploy, and the practice list links to it', () => {
  const html=fs.readFileSync(path.join(root,'dist/run/index.html'),'utf8');
  assert.ok(html.indexOf('../touch-guard.js?v=__V__')>0&&html.indexOf('../touch-guard.js')<html.indexOf('run.css'));
  for(const f of ['engine.js','art.js','audio.js','game.js','run.css'])assert.ok(html.includes(`./${f}?v=__V__`),f);
  const yml=fs.readFileSync(path.join(root,'.github/workflows/pages.yml'),'utf8');assert.ok(yml.includes('dist/run/index.html'));
  const quiz=fs.readFileSync(path.join(root,'dist/quiz-app.js'),'utf8');assert.ok(quiz.includes('./run/?quiz='));
  assert.ok(fs.readFileSync(path.join(root,'dist/quiz.html'),'utf8').includes('name="lumi-version" content="__V__"'));
});
