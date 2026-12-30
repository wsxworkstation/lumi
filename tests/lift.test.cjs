const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../dist/lift/engine.js'),C=E.C,file=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
/* a student who looks well: waits for people, taps `rate` ms apart once a monster is nearer than `see` */
function play({seed=1,total=8,start=0,mild=false,see=4,rate=190,max=9e5,shutAll=false,idle=false}){
  const run=E.create({seed,total,start,mild}),s=run.s,log=[];let t=0,last=0;run.begin();
  while(t<max&&s.ph!=='win'){
    run.step(33);t+=33;for(const e of run.ev.splice(0))log.push(e.k);
    if(s.ph==='ride'){if(run.need()>0)run.answer(true);else run.next();}
    if(s.ph==='over'){if(idle)break;run.revive();}
    if(s.ph==='level'&&!idle&&t-last>=rate){const o=run.outside().filter(a=>!a.hid),m=o.find(a=>a.bad&&a.z<see),p=o.find(a=>!a.bad&&a.z<(m?m.z:99));if(shutAll||s.boss||m&&(!p||m.z<1)){run.tap();last=t;}}
  }
  return {run,s,log,t};
}
test('lift: a careful student escapes with nearly everybody, whatever the seed and the number of questions',()=>{
  for(const total of [1,3,8,15,40])for(let seed=1;seed<=25;seed++){const {s,run}=play({seed,total});assert.equal(s.ph,'win',`${total}/${seed}`);assert.equal(s.q,total);assert.equal(s.continues,0,`${total}/${seed} ${run.plan}`);assert.ok(s.saved.length>=s.met-1,`${total}/${seed}: ${s.saved.length}/${s.met} ${run.plan}`);assert.equal(s.saved.length+s.missed,s.met);}
});
test('lift: slow students can still do it (a tap every 0.3 s, seeing late), more easily in gentle mode',()=>{
  let c=0,m=0;for(let seed=1;seed<=40;seed++){c+=play({seed,see:2.4,rate:300}).s.caught;m+=play({seed,see:2.4,rate:300,mild:true}).s.caught;}
  assert.ok(c/40<2.5,`caught ${c/40}`);assert.ok(m<=c,`${m} ${c}`);
});
test('lift: always shutting the door saves nobody; never shutting it ends the ride',()=>{
  for(let seed=1;seed<=10;seed++){const a=play({seed,shutAll:true}).s;assert.equal(a.ph,'win');assert.equal(a.saved.length,0);assert.ok(a.missed>0);const b=play({seed,idle:true});assert.ok(b.s.caught>0);}
  for(let seed=1;seed<=60;seed++)assert.equal(play({seed,idle:true}).s.ph,'over',`stuck ${seed}`);
});
test('lift: first a person, then an easy monster, no scene twice running, people on at least a third of the floors',()=>{
  for(let seed=1;seed<=200;seed++){const R=E.rng(seed),d=E.deck(9,R,true);assert.equal(d[0],'calm');assert.equal(d[1],'fake');for(let i=1;i<9;i++)assert.notEqual(d[i],d[i-1]);
    assert.ok(d.some(k=>['mixed','chase'].includes(k)));assert.ok(d.filter(k=>['calm','two','mixed','chase','dark','slow','cat','boo','late'].includes(k)).length>=3,d.join());}
  for(const k of C.SCENES){const L=E.scene(k,E.rng(3));assert.ok(L.actors.length,k);for(const a of L.actors)assert.equal(a.bad,a.k==='person'?!!a.odd:a.k!=='cat',k);}
});
test('lift: every game is different: floors, first visitor, last monster, one trip up, one floor twice',()=>{
  const first=new Set(),fin=new Set(),top=new Set();let up=0,again=0;
  for(let seed=1;seed<=120;seed++)for(const total of [1,8,15]){const {run,s,log}=play({seed,total}),n=run.nums;
    first.add(run.plan[0]);fin.add(s.fin);top.add(n[0]);assert.equal(n.length,run.N);assert.equal(new Set(n).size,run.N,n.join());assert.ok(n.every(v=>v>=3));
    const ups=n.filter((v,i)=>i&&v>n[i-1]).length;assert.ok(ups<=1);up+=ups;again+=log.filter(k=>k==='arrive').length>run.N+1+s.caught;}
  assert.ok(first.size>10);assert.equal(fin.size,3);assert.ok(top.size>20);assert.ok(up>150&&up<330,up);assert.ok(again>150,again);
});
test('lift: a hand in the door needs three more taps; a half-shut door opens again for a person',()=>{
  const at=(type)=>{for(let seed=1;;seed++){const run=E.create({seed,total:8});run.begin();run.s.L=E.scene(type,E.rng(seed));while(run.s.ph!=='level')run.step(33);return run;}};
  let r=at('fake'),a=r.s.L.actors[0];a.z=.5;a.st='rush';r.s.d=.8;r.s.tapAt=r.s.clock;for(let i=0;i<6;i++)r.step(33);assert.equal(a.st,'grab');r.tap();r.tap();assert.equal(r.s.ph,'level');r.tap();assert.equal(r.s.ph,'shut');assert.equal(r.s.blocked,1);
  r=at('calm');a=r.s.L.actors[0];a.z=.6;r.s.d=.8;r.s.tapAt=r.s.clock;for(let i=0;i<200&&r.s.ph==='level';i++)r.step(33);assert.equal(r.s.saved.length,1);
});
test('lift: no clock on questions; half-done practice goes on; out of hearts keeps the answers and the people',()=>{
  for(const n of [1,2,7,8,14,40])assert.equal(E.endOf(E.floorsFor(n)-1,n),n);
  assert.equal(play({total:9,start:5}).s.answered,4);
  const run=E.create({seed:1,total:9});run.begin();run.s.ph='ride';run.s.d=1;const t=run.s.time;for(let i=0;i<4000;i++)run.step(33);assert.equal(run.s.time,t);run.next();assert.equal(run.s.ph,'ride');
  run.s.q=3;run.s.saved=[1,2];run.s.hearts=0;run.s.ph='scare';run.s.t=9e9;run.step(33);assert.equal(run.s.ph,'over');run.revive();assert.equal(run.s.hearts,3);assert.equal(run.s.q,3);assert.equal(run.s.saved.length,2);assert.equal(run.s.ph,'ride');
});
test('lift: wired into the practice page, the teacher page, the deploy and the cloud',()=>{
  const g=file('dist/lift/game.js'),h=file('dist/lift/index.html');
  assert.match(h,/touch-guard\.js/);for(const f of h.matchAll(/(?:src|href)="\.\/([\w.]+)\?v=__V__"/g))assert.ok(fs.existsSync(path.join(__dirname,'../dist/lift',f[1])),f[1]);
  assert.match(file('dist/quiz-app.js'),/\['lift','末班电梯/);assert.match(file('dist/app.js'),/\['lift',/);assert.match(file('.github/workflows/pages.yml'),/dist\/lift\/index\.html/);
  for(const f of ['lumi_quiz_start','lumi_quiz_answer','lumi_quiz_check','lumi_quiz_via'])assert.match(g,new RegExp(f));
  assert.match(g,/quiz\.html#hw/);assert.match(g,/quiz\.run===false/);assert.match(file('supabase/setup.sql'),/p_via not in \([^)]*'lift'/);
});
test('lift: every picture the game asks for is there and small enough for a phone',()=>{
  const art=file('dist/lift/art.js'),n=art.match(/\{zh:'[^']+',en:'[^']+',skin:/g).length;let sum=0;assert.equal(n,16);
  for(const k of ['limb','claws',...Array.from({length:n},(_,i)=>['body-'+i,'head-'+i]).flat(),...['beast','crawl','case','lady','boss','cat'].flatMap(k=>[k+'-1',k+'-2']),...['beast','crawl','case','lady','boss','grin','hollow','noface','eyes'].map(k=>'scare-'+k)])sum+=fs.statSync(path.join(__dirname,'..','dist/lift/img',k+'.webp')).size;assert.ok(sum<3.2e6,`${sum}`);
  // the hotel: read the two lists out of art.js
  const src=art.match(/const LIFT=(\[.*?\]),HOTEL=(\[.*\]);/),hotel=[...eval(src[1]),...eval(src[2])];assert.equal(new Set(hotel).size,69);
  sum=0;for(const k of hotel)sum+=fs.statSync(path.join(__dirname,'..','dist/lift/img',k+'.webp')).size;assert.ok(sum<3e6,`${sum}`);
});
test('lift: every recording is there, small enough, and on the listening page',()=>{
  const a=file('dist/lift/audio.js'),h=file('dist/lift/sound.html'),fx=a.match(/FX='([^']+)'/)[1].split(' '),dir=path.join(__dirname,'../dist/lift/sound/'),size=n=>fs.statSync(dir+n+'.mp3').size;assert.equal(fx.length,39);
  let pick=0;for(const k of ['title','ride','hall','hall-near','chase','boss','win'])pick+=size(k);for(const k of fx){pick+=Math.max(size(k+'-1'),size(k+'-2'));assert.ok(h.includes(`${k.includes('-')?`'${k}'`:k}:[`),k);}assert.ok(pick<2.1e6,`${pick}`);
  assert.match(file('.github/workflows/pages.yml'),/dist\/lift\/sound\.html/);
});
