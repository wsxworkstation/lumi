/* 第 13 楼: rules (every monster can be beaten by its own move and not by doing nothing), questions, and how it is wired in. */
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const E=require('../dist/floor13/engine.js');
const file=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ALL=Object.fromEntries([...E.C.ORDER,'king'].map(k=>[k,1]));

/* A student: looks for `react` ms, then does the right move with `tps` taps a second. */
function play({seed=1,total=10,start=0,mild=false,react=600,tps=5,idle=false,known=ALL,max=2e6,right=()=>true}={}){
  const run=E.create({seed,total,start,mild,known}),s=run.s,log=[];let t=0,tap=0;run.begin();
  while(t<max&&s.ph!=='win'&&s.ph!=='over'){
    t+=16;run.step(16);
    for(const e of run.ev.splice(0))log.push(e);
    if(s.ph==='card'){run.go();continue;}
    if(s.ph==='ride'){while(run.need()>0){const ok=right(s.q);if(!ok)run.wrong();run.answer(ok);}run.arrive();continue;}
    if(s.ph!=='visit'){run.release();run.touch(false);run.light(false);continue;}
    if(idle||s.v.t<react)continue;
    const v=s.v,due=t-tap>=1000/tps,hit=()=>{if(due){tap=t;run.press();run.release();run.touch(false);}};
    if(v.k==='bear'||v.k==='mimic')hit();
    else if(v.k==='dancer'){if(v.on||v.off<250)hit();}
    else if(v.k==='arm'){if(!s.btn)run.press();}
    else if(v.k==='rabbit'){const a=E.place(v.z,v.x),cy=a.y-a.h*0.55;run.light(true,s.lx+(a.x-s.lx)*0.08,s.ly+(cy-s.ly)*0.08);}
    else if(v.k==='thread')run.drag(0.03);
  }
  return {run,s,log,t};
}

test('floor13: a student who does the right moves escapes, on every seed and length',()=>{
  let scares=0,n=0;
  for(const total of [1,3,6,10,15,30])for(let seed=1;seed<=12;seed++){const r=play({seed,total});assert.equal(r.s.ph,'win',`total ${total} seed ${seed}`);assert.equal(r.s.q,total);scares+=r.s.scares;n++;}
  assert.ok(scares/n<1,'good play is rarely caught: '+scares/n);
  for(let seed=1;seed<=12;seed++)assert.equal(play({seed,total:12,mild:true,react:900,tps:4}).s.ph,'win','gentle mode is kinder');
});
test('floor13: doing nothing loses; every monster catches someone who does nothing except the wooden one',()=>{
  const r=play({seed:3,idle:true});assert.equal(r.s.ph,'over');
  const kinds=new Set();for(let seed=1;seed<30;seed++){const run=E.create({seed,total:12,known:ALL});run.begin();run.s.hearts=99;
    for(let t=0;t<3e5&&!run.s.boss;t+=16){run.step(16);for(const e of run.ev.splice(0))if(e.k==='scare')kinds.add(e.kind);if(run.s.ph==='ride'){while(run.need())run.answer(true);run.arrive();}}}
  assert.deepEqual([...kinds].sort(),['arm','bear','dancer','mimic','rabbit']);
});
test('floor13: touching the screen brings the wooden doll closer, a slow hand is caught',()=>{
  const run=E.create({seed:1,total:6,known:ALL});run.begin();while(!(run.s.ph==='visit'&&run.s.v.k==='wood')){run.step(16);if(run.s.ph==='visit'&&run.s.v.k!=='wood'){run.s.hearts=3;run.s.d=1;run.s.v.k='bear';}if(run.s.ph==='ride'){while(run.need())run.answer(true);run.arrive();}}
  for(let i=0;i<70;i++)run.step(16);const z=run.s.v.z;run.touch(true);run.touch(false);assert.ok(run.s.v.z<z-0.1);
  run.touch(true);for(let i=0;i<200&&run.s.ph==='visit';i++)run.step(16);assert.equal(run.s.ph,'scare');
});
test('floor13: guests come in, refusing one costs power, three guests mend a heart; poking what is wrong exposes a mimic',()=>{
  const at=(kind,seed=1)=>{const run=E.create({seed,total:6,known:ALL});run.begin();run.s.v.k=kind;run.s.v.odd=kind==='mimic'?'eye':null;while(run.s.ph==='open')run.step(16);return run;};
  let r=at('guest');r.s.hearts=2;r.s.guests=2;while(r.s.ph==='visit')r.step(16);assert.equal(r.s.v.how,'in');assert.equal(r.s.hearts,3);
  r=at('guest');r.s.power=2;while(r.s.ph==='visit'){r.press();r.step(16);}assert.equal(r.s.v.how,'refused');assert.equal(r.s.power,1);
  r=at('mimic');for(let i=0;i<60;i++)r.step(16);const a=E.place(r.s.v.z,0),[ox,oy]=E.SPOT.eye;r.poke(a.x-0.9,a.y);assert.equal(r.s.ph,'visit');r.poke(a.x+ox*a.h,a.y+oy*a.h);assert.equal(r.s.v.how,'poke');
});
test('floor13: every question is asked once, before the big bear; a half-done practice goes on from there; no clock while answering',()=>{
  for(const total of [1,5,6,7,13,40]){let sum=0;for(let i=0;i<E.stopsFor(total);i++)sum+=E.endOf(i,total)-(i?E.endOf(i-1,total):0);assert.equal(sum,total);}
  const r=play({total:10,start:7});assert.equal(r.s.ph,'win');assert.equal(r.s.answered,3);
  const run=E.create({seed:1,total:6,known:ALL});run.begin();run.s.ph='ride';const time=run.s.time;for(let i=0;i<1e4;i++)run.step(16);assert.equal(run.s.time,time);assert.equal(run.s.ph,'ride');run.arrive();assert.equal(run.s.ph,'ride','no arriving before the question is answered');
});
test('floor13: out of hearts keeps the answers and goes on at the same visitor',()=>{
  const r=play({seed:3,total:10,idle:true}),q=r.s.q;r.run.revive();assert.equal(r.s.hearts,3);assert.equal(r.s.q,q);assert.equal(r.s.ph,'open');assert.equal(r.s.continues,1);
});
test('floor13: the first time a visitor comes its rule card is shown and waits',()=>{
  const r=play({known:{},total:8});assert.deepEqual(r.log.filter(e=>e.k==='card').map(e=>e.id),[...E.C.ORDER,'king']);
});
test('floor13: wired into the practice page, the teacher page, the deploy and the cloud',()=>{
  const g=file('dist/floor13/game.js'),q=file('dist/quiz-app.js'),app=file('dist/app.js'),sql=file('supabase/setup.sql');
  assert.match(file('dist/floor13/index.html'),/touch-guard\.js/);
  assert.match(q,/floor13\//);assert.match(app,/\['floor13',/);
  assert.match(file('.github/workflows/pages.yml'),/dist\/floor13\/index\.html/);
  for(const f of ['lumi_quiz_start','lumi_quiz_answer','lumi_quiz_check','lumi_quiz_via'])assert.match(g,new RegExp(f));
  assert.match(g,/quiz\.html#hw/);assert.match(g,/quiz\.run===false/);assert.match(sql,/p_via not in \('run', 'quiz', 'floor'\)/);
});
