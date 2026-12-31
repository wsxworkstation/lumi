const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../dist/roach/engine.js');
const each=fn=>{for(const s of E.SONGS)for(let d=0;d<3;d++)for(const n of [1,3,8])for(let i=0;i<=n;i++)fn(E.build(s.id,i,n,d,5),s,d,i,n);};

test('every bar of every tune is exactly 16 sixteenths and every chord exists',()=>{
  for(const s of E.SONGS)for(const k of 'ABC'){if(!s[k]){assert.equal(k,'C');continue;}assert.equal(s[k].m.length,8);s[k].m.forEach((m,i)=>assert.equal(E.bar(m).len,16,`${s.id} ${k}${i+1}`));
    const ch=s[k].ch.split(' ');assert.equal(ch.length,8);ch.forEach(c=>assert.ok(E.CH[c],c));}
});
test('a bug always lands on a sound you hear',()=>each((c,s,d,i)=>{
  const loud=c.ev.filter(e=>!e.top);
  for(const n of c.notes)if(n.k!=='lady')assert.ok(loud.some(e=>Math.abs(e.t-n.t)<1e-6),`${s.id} ${d} ${i} ${n.k} ${n.t}`);
}));
test('bugs can be played: enough time between them, nothing under a train or a fat bug, ladybugs keep away',()=>each((c,s,d,i)=>{
  const real=c.notes.filter(n=>n.k!=='lady');assert.ok(real.length>=(d?10:8),`${s.id} ${d} ${i}: ${real.length}`);
  assert.ok(c.notes[0].t>=c.lead-1e-6);
  for(let j=1;j<real.length;j++){const a=real[j-1],b=real[j];if(a.t===b.t)assert.notEqual(a.lane,b.lane);else assert.ok(b.t-a.t>=E.DIFF[d].gap-1e-6);if(a.te)assert.ok(b.t>=a.te-1e-6,`${s.id} ${d} ${i} ${a.k}`);}
  for(const l of c.notes.filter(n=>n.k==='lady'))for(const n of real)if(n.lane===l.lane&&n.k!=='king')assert.ok(l.t<n.t-0.4||l.t>(n.te||n.t)+0.4);
  assert.equal(c.notes.some(n=>n.k==='king'),c.king);
}));
test('a perfect player clears everything, someone who does nothing loses the cake and gets fewer bugs next time',()=>{
  each((c,s,d,i)=>{
    const R=new E.Run();R.start(c);const acts=[];
    for(const n of c.notes){if(n.k==='lady')continue;if(n.need)for(let j=0;j<n.need;j++)acts.push([n.t+(n.te-n.t)*j/n.need,'tap',n.lane]);else{acts.push([n.t,'tap',n.lane]);if(n.te)acts.push([n.te-0.05,'release',n.lane]);}}
    acts.sort((a,b)=>a[0]-b[0]);for(const [t,k,L] of acts){R.step(t);R[k](L,t);}R.step(c.end);
    assert.equal(R.miss,0,`${s.id} ${d} ${i}`);assert.equal(R.hp,E.C.HP);assert.equal(R.accuracy,1);assert.ok(c.notes.every(n=>n.lane>=0&&n.lane<3));assert.equal(R.kills,c.notes.filter(n=>n.k!=='lady').length);
  });
  const c=E.build('rave',2,6,1),R=new E.Run();R.start(c);for(let t=0;t<c.end;t+=0.02)R.step(t);assert.ok(R.dead);
  const easier=E.build('rave',2,6,1,1,2);assert.ok(easier.notes.length<c.notes.length);
  R.retry(easier);assert.equal(R.hp,E.C.HP);assert.equal(R.miss,0);
});
const mini=(notes,o={})=>{const R=new E.Run();R.start({win:1,notes:notes.map((n,i)=>({id:i,k:'bug',v:0,...n})),...o});return R;};
test('timing, ladybug, train and items',()=>{
  let R=mini([{t:1,lane:0},{t:2,lane:1},{t:3,lane:2}]);
  R.tap(0,1.03);R.tap(1,2.09);R.tap(2,3.14);assert.deepEqual([R.perfect,R.good,R.ok],[1,1,1]);
  R=mini([{t:1,lane:0}]);R.tap(1,1);assert.equal(R.kills,0);R.step(1.2);assert.equal(R.hp,E.C.HP-1);
  R=mini([{t:1,lane:0},{t:2,lane:1,k:'lady'}]);R.tap(0,1);R.tap(1,2);assert.equal(R.combo,0);assert.equal(R.hp,E.C.HP);
  R=mini([{t:1,lane:0},{t:2,lane:1,k:'lady'}]);R.tap(0,1);R.step(3);assert.equal(R.combo,1);
  R=mini([{t:1,lane:0,k:'train',te:2}]);R.tap(0,1);R.release(0,1.4);assert.equal(R.kills,0);assert.equal(R.miss,1);assert.equal(R.hp,E.C.HP);
  R=mini([{t:1,lane:0,k:'train',te:2}]);R.tap(0,1);R.step(2);assert.equal(R.kills,1);
  R=mini([{t:1,lane:0},{t:1.5,lane:2}]);R.items=['slipper'];R.use(0,0.5);R.tap(1,1);assert.equal(R.kills,1);
  R=mini([{t:1,lane:0},{t:2,lane:2,k:'lady'},{t:9,lane:1}]);R.items=['spray'];R.use(0,0.5);assert.equal(R.kills,1);
  R=mini([{t:1,lane:0}]);R.items=['cake'];assert.equal(R.use(0,0),'full');assert.equal(R.items.length,1);R.hp=3;R.use(0,0);assert.equal(R.hp,7);
});
test('new kinds join one by one and surely turn up; a lid needs two taps, a golden bug that escapes takes no cake',()=>{
  const seen=new Set();let news=0;
  for(const s of E.SONGS)for(let seed=1;seed<9;seed++)for(let i=0;i<=8;i++){const c=E.build(s.id,i,8,1,seed);c.notes.forEach(n=>seen.add(n.k));
    news+=!!c.fresh;if(c.fresh)assert.ok(c.notes.some(n=>n.k===c.fresh),`${s.id} ${seed} ${i} ${c.fresh}`);
    for(const n of c.notes.filter(n=>n.k==='twin'))assert.equal(c.notes.filter(o=>o.k==='twin'&&o.t===n.t).length,2);}
  assert.ok(news>9*8*6*0.93,String(news));
  for(const k of ['bug','fat','train','lady','king','twin',...E.TRICKS])assert.ok(seen.has(k),k);
  let R=mini([{t:1,lane:0,k:'lid',need:2,te:1.5}]);R.tap(0,1);assert.equal(R.kills,0);R.tap(0,1.3);assert.equal(R.kills,1);
  R=mini([{t:1,lane:0,k:'gold'}]);R.step(2);assert.equal(R.hp,E.C.HP);assert.equal(R.miss,0);
});
test('every question is asked once, from where the student stopped',()=>{
  for(const [s,n] of [[0,6],[3,20],[19,20],[0,1],[5,5]])assert.deepEqual(E.breaks(s,n).flat(),Array.from({length:n-s},(_,i)=>s+i));
  assert.ok(E.breaks(0,30).length<=8);
});
test('the page loads the zoom guard first and gets a version at every deploy',()=>{
  const root=path.join(__dirname,'..'),h=fs.readFileSync(path.join(root,'dist/roach/index.html'),'utf8');
  assert.ok(h.includes('../touch-guard.js?v=__V__'));for(const f of h.matchAll(/(?:src|href)="\.\/([\w.]+)\?v=__V__"/g))assert.ok(fs.existsSync(path.join(root,'dist/roach',f[1])),f[1]);
  assert.ok(fs.readFileSync(path.join(root,'.github/workflows/pages.yml'),'utf8').includes('dist/roach/index.html'));
});
test('the synth: every sound a song asks for exists, nothing is broken or too loud, tune and top layer are audible',()=>{
  const Y=require('../dist/roach/synth.js'),sr=16000,P=Y.painter(sr),src=fs.readFileSync(path.join(__dirname,'../dist/roach/synth.js'),'utf8');
  const rms=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);
  for(const s of E.SONGS)for(const seg of [0,3]){const c=E.build(s.id,seg,3,1);
    for(const i of new Set(c.ev.map(e=>e.i)))assert.match(src,new RegExp(`[\\s,{]${i}\\(e\\)\\{`),i);
    const r=Y.job({ev:c.ev,len:c.end+0.9,style:c.style,s16:c.s16,sr},P);assert.equal(r.length,4);
    for(const a of r)assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));assert.ok(rms(r[0])>0.08);assert.ok(rms(r[2])>0.02);
    // the tune must not drown in the drums: how much of the recording is the tune (it once was a tenth, and sounded bad)
    const L=Y.job({ev:c.ev.filter(e=>e.i==='lead'),len:c.end+0.9,style:c.style,s16:c.s16,sr},P)[0],part=L.reduce((q,x,i)=>q+x*r[0][i],0)/L.length/rms(L)/rms(r[0]);
    assert.ok(part>0.4,`${s.id} ${seg} ${part}`);
    assert.ok(rms(Y.job({ev:c.ev.filter(e=>e.i==='lead'),len:c.end,style:c.style,s16:c.s16,sr},P)[0])>0.03);
  }
});

test('every picture the game asks for is there',()=>{const fs=require('node:fs'),d=__dirname+'/../dist/roach/',src=fs.readFileSync(d+'art.js','utf8'),names=[...src.match(/const ART=\[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);assert.equal(names.length,26);for(const n of [...names,'logo'])assert.ok(fs.existsSync(d+'img/'+n+'.webp'),n);});

/* recordings: beat.js must hear what synth.js played, because there the right answer is known */
const B=require('../dist/roach/beat.js');
const listen=(id,seg=2)=>{const Y=require('../dist/roach/synth.js'),sr=22050,c=E.build(id,seg,4,1,3),r=Y.job({ev:c.ev,len:c.end+0.9,style:c.style,s16:c.s16,sr},Y.painter(sr));return {c,map:B.analyse(r[0].map((v,i)=>(v+r[1][i])/2),sr)};};
test('beat.js hears the notes of a song within 30 ms and finds its beats',()=>{
  for(const id of ['canon','ode','rave','arcade']){const {c,map}=listen(id),near=t=>Math.min(...map.notes.map(n=>Math.abs(n.t-t))),lead=c.ev.filter(e=>e.i==='kick'||e.i==='lead').map(e=>e.t);
    assert.ok(lead.filter(t=>near(t)<0.03).length/lead.length>0.85,id);assert.ok(Math.abs(map.bpm-c.bpm)<=3,`${id} ${map.bpm} ${c.bpm}`);}
});
test('bugs on a recording: always on a heard note, playable at every level, even when the musician speeds up and slows down',()=>{
  const r=E.rng(4),beats=[],notes=[];for(let i=0,t=2;i<300;i++){beats.push(t);const d=0.5+0.14*Math.sin(i/9)+0.03*r();for(const q of [0,0.25,0.5,0.75])if(r()<(q?0.55:0.9))notes.push({t:t+d*q+0.02*r(),v:0.5+r()*2,p:15+r()*25});t+=d;}
  const map={beats,notes,bpm:120,level:0.1,dur:beats.at(-1)+1};
  for(const n of [1,3,8])for(let d=0;d<3;d++)for(let i=0;i<=n;i++)for(const calm of [0,2]){const c=E.build({id:'x',map},i,n,d,7,calm),real=c.notes.filter(x=>x.k!=='lady'),at=`${n} ${d} ${i} ${calm}`;
    assert.ok(real.length>=8,at);assert.ok(c.ev.every(e=>e.i==='stick'));assert.equal(real.some(x=>x.k==='king'),i===n);
    for(const x of real)if(x.k!=='king')assert.ok(notes.some(m=>Math.abs(m.t-c.rec.from+c.lead-x.t)<1e-6),at);
    for(let j=1;j<real.length;j++){const a=real[j-1],b=real[j];if(a.t!==b.t)assert.ok(b.t-a.t>=E.DIFF[d].gap-1e-6,at);if(a.te&&b.t>a.t)assert.ok(a.te>a.t&&a.te<=b.t,at);}}
  assert.throws(()=>E.build({id:'x',map:{...map,beats:beats.slice(0,9)}},0,1,0),/SHORT/);
});
test('the music page offers only files that are there, each with player and source',()=>{const d=__dirname+'/../dist/roach/',h=fs.readFileSync(d+'music.html','utf8'),rows=[...h.matchAll(/^      \['([\w]+)','[^']+','[^']+','([^']+)','(sa\d|pd)',/gm)];assert.ok(rows.length>7);for(const [,k] of rows)assert.ok(fs.existsSync(d+'music/'+k+'.mp3'),k);});
