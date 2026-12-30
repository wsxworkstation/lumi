/* 第 13 楼 (walk-out version): the maps, the hunting toys, the questions, and how it is wired in. */
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const E=require('../dist/floor13/engine.js'),C=E.C;
const file=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ALL=Object.fromEntries([...C.KINDS,'king'].map(k=>[k,1])),hyp=Math.hypot;

/* A careful student: walks to the nearest part and back, shuts the door; when hunted: runs for the lift, shines at the
   rabbit, stands still for the dancer. opt.monsters=false: nobody hunts. */
function play(o={}){
  const run=E.create({seed:1,total:9,known:ALL,...o}),{s,p}=run,log=[],levels=[];let t=0,tap=0,lt=0;const max=o.max||9e5;run.begin();
  const go=(x,y,fast)=>{const f=E.field(s.L.g,Math.floor(x),Math.floor(y)),cx=Math.floor(p.x),cy=Math.floor(p.y);let gx=x,gy=y;if(f[cy][cx]>0){let b=f[cy][cx];for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const q=f[cy+dy]?.[cx+dx];if(q<b){b=q;gx=cx+dx+.5;gy=cy+dy+.5;}}}
    p.a=Math.atan2(gy-p.y,gx-p.x);run.move(0,-1,fast);};
  const hit=()=>{run.move(0,0,false);if(t-tap>190){tap=t;run.act();}};
  while(t<max&&s.ph!=='win'&&s.ph!=='over'){
    t+=33;run.step(33);for(const e of run.ev.splice(0)){log.push(e.k);o.on?.(e,run,t);}
    if(s.ph==='card'){run.go();continue;}
    if(s.ph==='ride'){while(run.need()>0)run.answer(true);levels.push(t-lt);lt=t;run.next();continue;}
    if(s.ph!=='level'||o.idle)continue;const m=s.m;if(o.monsters===false&&!s.boss){m.st='hide';m.t=0;}
    if(p.hid){run.act();continue;}
    if(s.boss){const n=run.near();if(n&&p.y<n.q.y-.25&&m.y>n.q.y+1){hit();continue;}const q=s.L.gates.find(q=>!q.pass);if(q)go(q.x+(p.x>q.x+1?1.5:.5),q.y-.5,true);else{const e=s.L.gates[4];go(e.x+.5,e.y-1.5,true);}continue;}
    const d=hyp(m.x-p.x,m.y-p.y),hunted=m.st==='chase'||m.st==='rear',done=s.got>=C.PARTS;
    if(m.k==='dancer'&&!s.music&&!m.rush){run.move(0,0,false);continue;}
    if(o.monsters!==false&&m.k==='rabbit'&&d<2.6&&E.sight(s.L.g,m.x,m.y,p.x,p.y)&&!(m.away>0)){run.move(0,0,false);p.a=Math.atan2(m.y-p.y,m.x-p.x);continue;}
    if(done||hunted){if(p.inLift&&p.y>s.L.ly+.4)hit();else go(s.L.lx+.5,s.L.ly+.55,hunted);continue;}
    if(s.hold>0){run.move(0,0,false);continue;}
    const q=s.L.parts.find(q=>!q.got);go(q.x,q.y,m.k==='wood');
  }
  return {run,s,p,log,t,levels};
}
module.exports={play};

test('floor13: every part, doll and cupboard can be reached from the lift, on every kind of floor',()=>{
  for(const kind of C.KINDS)for(let seed=1;seed<60;seed++){const L=E.department(kind,seed%3/2,E.rng(seed)),f=E.field(L.g,L.lx,L.ly);
    assert.equal(L.parts.length,3);assert.ok(L.lockers.length>=2,kind+' '+seed+' cupboards');
    for(const q of [...L.parts,...L.dolls,...L.lockers,L.spawn])assert.ok(f[Math.floor(q.y)][Math.floor(q.x)]<1e8,`${kind} ${seed}`);
    const k=[...L.parts].map(q=>q.x+','+q.y);assert.equal(new Set(k).size,3);}
  for(let seed=1;seed<60;seed++){const L=E.escape(E.rng(seed)),f=E.field(L.g,L.lx,L.ly);assert.equal(L.gates.length,5);for(const q of L.gates)assert.ok(f[q.y][q.x]<1e8,'gate '+seed);}
});
test('floor13: with nobody hunting a student can finish every floor and outrun the king by shutting the gates',()=>{
  for(const total of [1,6,9,15,30])for(let seed=1;seed<=6;seed++){const r=play({seed,total,monsters:false});assert.equal(r.s.ph,'win',`total ${total} seed ${seed} at ${r.s.lv} ${r.s.boss}`);assert.equal(r.s.q,total);}
});
test('floor13: no toy is unbeatable: a simple careful student gets through each kind most of the time',()=>{
  for(const first of C.KINDS){let ok=0,c=0;for(let seed=1;seed<=20;seed++){let pass=false;const r=play({seed,total:9,first,max:240000,on:(e,run)=>{if(e.k==='safe'&&run.s.lv===0)pass=true;}});if(pass)ok++;c+=r.s.caught;}
    assert.ok(ok>=12,`${first}: ${ok}/20`);}
});
test('floor13: every toy catches a student who just stands outside, except the ceiling doll, the mimic and the still-loving dancer',()=>{
  const bad=new Set();for(const first of C.KINDS)for(let seed=1;seed<=8;seed++){const run=E.create({seed,total:9,known:ALL,first});run.begin();for(let t=0;t<120000&&run.s.ph!=='scare';t+=33){run.step(33);if(run.s.ph==='level'&&run.p.inLift){run.p.x=run.s.L.lx+.5;run.p.y=run.s.L.ly-1.5;run.p.inLift=false;}}if(run.s.ph==='scare')bad.add(first);}
  for(const k of ['bear','wood','rabbit'])assert.ok(bad.has(k),k);
});
test('floor13: a cupboard hides you unless the toy saw you get in; the lift door keeps it out',()=>{
  const at=()=>{const run=E.create({seed:4,total:9,known:ALL,first:'bear'});run.begin();while(run.s.ph!=='level')run.step(33);return run;};
  let r=at(),q=r.s.L.lockers[0];r.p.x=q.x;r.p.y=q.y;r.s.m.st='roam';r.p.inLift=false;r.act();assert.ok(r.p.hid);for(let i=0;i<1500;i++)r.step(33);assert.equal(r.s.ph,'level');
  r=at();q=r.s.L.lockers[0];r.p.x=q.x;r.p.y=q.y;Object.assign(r.s.m,{x:q.x-q.dx*.2,y:q.y-q.dy*.2,st:'chase'});r.p.inLift=false;r.act();for(let i=0;i<60&&r.s.ph==='level';i++)r.step(33);assert.equal(r.s.ph,'scare');
  r=at();for(let i=0;i<8;i++){r.act();r.step(33);}assert.ok(r.s.hold>0,'the door is shut');Object.assign(r.s.m,{x:r.s.L.lx+.5,y:r.s.L.ly-.5,st:'chase'});for(let i=0;i<40;i++)r.step(33);assert.equal(r.s.ph,'level');
});
test('floor13: the wooden man stands still while you look; the torch drives the rabbit away; the dancer runs only at what moves in silence',()=>{
  const at=(first,mx=0)=>{const run=E.create({seed:2,total:9,known:ALL,first});run.begin();while(run.s.ph!=='level')run.step(33);const L=run.s.L;for(let y=1;y<L.h-1;y++)L.g[y][L.lx]=0;Object.assign(run.p,{x:L.lx+.5,y:L.ly-.6});Object.assign(run.s.m,{x:L.lx+.5,y:L.ly-3.6,st:'roam',t:0,tx:L.lx+.5,ty:L.ly-3.6});return run;};
  let r=at('wood'),y=r.s.m.y;for(let i=0;i<60;i++)r.step(33);assert.equal(r.s.m.y,y);r.look(Math.PI,0);for(let i=0;i<20;i++)r.step(33);assert.ok(r.s.m.y>y+.3);
  r=at('rabbit');for(let i=0;i<60;i++)r.step(33);assert.ok(r.s.m.away>0||r.ev.some(e=>e.k==='fled'));
  r=at('dancer');r.s.music=false;r.s.m.sw=1e5;r.s.m.quiet=0;for(let i=0;i<60;i++)r.step(33);assert.ok(!r.s.m.rush);r.move(1,0,false);r.step(33);r.move(-1,0,false);for(let i=0;i<5;i++)r.step(33);assert.ok(r.s.m.rush);
});
test('floor13: questions: all asked once before the king; a half-done practice goes on; no clock; caught and out of hearts keeps them',()=>{
  for(const n of [1,2,5,9,14,40])assert.equal(E.endOf(E.levelsFor(n)-1,n),n);
  const r=play({total:9,start:4,monsters:false});assert.equal(r.s.ph,'win');assert.equal(r.s.answered,5);
  const run=E.create({seed:1,total:9,known:ALL});run.begin();run.s.ph='ride';const t=run.s.time;for(let i=0;i<5000;i++)run.step(33);assert.equal(run.s.time,t);run.next();assert.equal(run.s.ph,'ride');
  run.s.ph='level';run.s.got=2;run.s.L.parts[0].got=run.s.L.parts[1].got=true;run.s.q=3;run.s.hearts=0;run.s.ph='scare';run.s.t=9999;run.step(33);assert.equal(run.s.ph,'over');run.revive();assert.equal(run.s.hearts,3);assert.equal(run.s.q,3);assert.equal(run.s.got,2);assert.equal(run.s.ph,'arrive');
});
test('floor13: caught by the king: go on from the last gate',()=>{
  const r=play({seed:3,total:3,monsters:false,on:(e,run)=>{if(e.k==='through'&&run.s.gate===2&&!run.hit){run.hit=1;run.s.ph='scare';run.s.t=0;run.s.hearts=2;}}});assert.equal(r.s.ph,'win');assert.ok(r.log.includes('wake'));
});
test('floor13: taken off the student and teacher pages (2026-12-30); the game itself still works by its link',()=>{
  const g=file('dist/floor13/game.js'),q=file('dist/quiz-app.js'),app=file('dist/app.js'),sql=file('supabase/setup.sql');
  assert.match(file('dist/floor13/index.html'),/touch-guard\.js/);
  assert.doesNotMatch(q,/floor13/);assert.doesNotMatch(app,/\['floor13',/);
  assert.match(file('.github/workflows/pages.yml'),/dist\/floor13\/index\.html/);
  for(const f of ['lumi_quiz_start','lumi_quiz_answer','lumi_quiz_check','lumi_quiz_via'])assert.match(g,new RegExp(f));
  assert.match(g,/quiz\.html#hw/);assert.match(g,/quiz\.run===false/);assert.match(sql,/p_via not in \('run', 'quiz', 'floor'/);
});
