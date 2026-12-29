const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const G=require('../dist/lava/engine.js');
const Q=require('../dist/quiz-import.js');
const {C}=G;

const qs=Array.from({length:8},(_,i)=>({no:i+1,text:`Q${i+1}`,type:'mc',options:['a','b','c','d'],answer:[1+(i%4)]}));
function game(seed=7){const g=G.createGame({rng:G.rng(seed),check:Q.check,now:()=>0});g.setQuestions(qs);return g;}
function run(g,ms,step=50){for(let t=0;t<ms&&g.ph!=='end';t+=step)g.tick(step);}
function started(n=4,seed){const g=game(seed);for(let i=0;i<n;i++)g.join('s'+i,'S'+i);g.start();run(g,C.COUNT+10);assert.equal(g.ph,'play');return g;}
const P=(g,id)=>g.players.get(id);
const right=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:qs[p.q].answer});};
const wrong=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:[9]});};
const toStop=g=>run(g,g.round.stop-g.ct+20);
const mid=(T,t)=>G.tileAt(T,t);
const standOn=(g,id,T)=>{const p=P(g,id),m=mid(T,g.ct);p.x=m.x;p.y=m.y;return g.input({k:'st',id,tile:T.id,x:m.x,y:m.y,t:g.ct,pn:p.pn});};
// make a round of a given twist: run until one comes up
function roundWith(tw,n=6){for(let s=1;s<80;s++){const g=started(n,s);for(let k=0;k<8&&g.ph==='play';k++){if(g.round.tw===tw){for(const p of g.players.values())p.out=0;return g;}run(g,g.round.t1+C.LAVA+C.COOL-g.ct+60);}}throw Error('no '+tw);}

test('a round: the music plays 14–22 s, stops, tiles glow, the lava comes; the phone learns the stop only 2 s ahead', () => {
  const g=started(6);const r=g.round;
  assert.ok(r.stop-r.t0>=C.RUN[0]&&r.stop-r.t0<=C.RUN[1]);
  assert.equal(g.stage(),'run');
  let s=G.unpack(g.snapshot());assert.equal(s.r.stop,0,'hidden');assert.equal(s.t.length,0,'no tiles yet');assert.equal(G.stage(s.r,s.ct),'run');
  run(g,r.stop-C.LEAD-g.ct+20);s=G.unpack(g.snapshot());assert.equal(s.r.stop,r.stop,'told ahead');assert.ok(s.t.length>0);
  toStop(g);assert.equal(g.stage(),'grab');
  // room for about 70 % of the players: cap 2 when ≤6 play
  const plain=g.tiles.filter(T=>!T.gold&&!T.off);assert.ok(plain.every(T=>T.cap===2));
  assert.ok(plain.reduce((a,T)=>a+T.cap,0)>=Math.ceil(6*C.SAFE_K));
});

test('standing: only on a glowing tile with room; the one who does not make it burns (−1), the safe get +1', () => {
  const g=started(4);toStop(g);
  const T=g.tiles.find(T=>!T.off&&!T.gold);T.cap=2;
  assert.ok(standOn(g,'s0',T));assert.ok(standOn(g,'s1',T));
  assert.ok(!standOn(g,'s2',T),'full');
  // not on the tile: refused
  const p3=P(g,'s3');assert.ok(!g.input({k:'st',id:'s3',tile:T.id,x:5,y:5,t:g.ct,pn:p3.pn}));
  // the score cannot go below 0
  P(g,'s2').score=3;P(g,'s3').score=0;
  run(g,g.round.t1+C.JUDGE+50-g.ct);
  assert.equal(P(g,'s0').score,1);assert.equal(P(g,'s1').score,1);
  assert.equal(P(g,'s2').score,2);assert.equal(P(g,'s2').out,1);assert.equal(P(g,'s3').score,0);assert.equal(P(g,'s3').out,1);
  // a burned one cannot walk or stand
  assert.ok(!g.input({k:'st',id:'s2',tile:T.id,x:0,y:0,t:g.ct,pn:P(g,'s2').pn}));
});

test('a late message still counts if sent before the lava came (JUDGE grace), not after', () => {
  const g=started(3);toStop(g);const T=g.tiles.find(T=>!T.off&&!T.gold),t1=g.round.t1;
  run(g,t1-g.ct+200);assert.equal(g.stage(),'lava');
  const p=P(g,'s0'),m=mid(T,t1-100);
  assert.ok(g.input({k:'st',id:'s0',tile:T.id,x:m.x,y:m.y,t:t1-100,pn:p.pn}),'sent in time, arrived 200 ms late');
  run(g,C.JUDGE);assert.ok(g.round.judged);assert.equal(P(g,'s0').out,0);
  assert.ok(!g.input({k:'st',id:'s1',tile:T.id,x:m.x,y:m.y,t:t1-100,pn:P(g,'s1').pn}),'too late after judging');
});

test('a stale position (before a knock / respawn) is ignored: pn', () => {
  const g=started(2);const p=P(g,'s0'),x0=p.x;
  assert.ok(g.input({k:'mv',id:'s0',s:1,x:300,y:300,dx:1,dy:0,pn:p.pn}));assert.equal(p.x,300);
  g.input({k:'mv',id:'s0',s:2,x:500,y:300,dx:0,dy:0,pn:p.pn-1});assert.equal(p.x,300,'old pn: not moved');
  assert.ok(x0!==undefined);
});

test('fake tiles go dark and drop whoever stood on them; swap tiles move; a runner slides and carries its riders', () => {
  let g=roundWith('fake');toStop(g);let F=g.tiles.find(T=>T.off&&!T.gold);assert.ok(F);
  assert.ok(standOn(g,'s0',F));run(g,F.off-g.ct+60);assert.equal(P(g,'s0').tile,0,'dropped');
  assert.ok(g.fx.some(f=>f.k==='drop'&&f.by==='s0'));
  g=roundWith('swap');toStop(g);
  const early=g.tiles.filter(T=>T.off),late=g.tiles.filter(T=>T.on>g.round.stop);
  assert.ok(early.length&&early.length===late.length);
  assert.ok(!G.alive(late[0],g.ct),'not yet');run(g,late[0].on-g.ct+10);assert.ok(G.alive(late[0],g.ct));assert.ok(!G.alive(early[0],g.ct));
  g=roundWith('run');toStop(g);const R=g.tiles.find(T=>T.run);assert.ok(R);
  assert.ok(standOn(g,'s0',R));const x0=P(g,'s0').x;run(g,600);assert.notEqual(Math.round(P(g,'s0').x),Math.round(x0),'carried');
  assert.ok(Math.abs(P(g,'s0').x-mid(R,g.ct).x)<C.TW/2,'still on it');
});

test('gold tile: +3, room for one; the last round counts double', () => {
  const g=roundWith('gold');toStop(g);const T=g.tiles.find(T=>T.gold);assert.equal(T.cap,1);
  assert.ok(standOn(g,'s0',T));assert.ok(!standOn(g,'s1',T));
  g.round.last=true;run(g,g.round.t1+C.JUDGE+50-g.ct);
  assert.equal(P(g,'s0').score,C.PTS.GOLD*C.PTS.LAST);assert.equal(P(g,'s0').golds,1);
});

test('burned: a right answer brings you back (from the edge, at once while the music plays, else next round); wrong waits 3 s', () => {
  const g=started(3);toStop(g);run(g,g.round.t1+C.JUDGE+50-g.ct);
  const p=P(g,'s0');assert.equal(p.out,1);
  assert.ok(wrong(g,'s0'));assert.equal(p.rk,10);assert.ok(!right(g,'s0'),'wait');
  run(g,C.WRONG+20);assert.ok(right(g,'s0'));assert.equal(p.rk,11);assert.equal(p.out,2,'waiting for the next round');
  const pn=p.pn;run(g,g.round.t1+C.LAVA+C.COOL-g.ct+60);assert.equal(p.out,0);assert.ok(p.pn>pn,'placed at the edge');
  // during the music, early enough: back at once
  P(g,'s1').out=1;P(g,'s1').cwait=0;assert.equal(g.stage(),'run');assert.ok(right(g,'s1'));assert.equal(P(g,'s1').out,0);
});

test('items: answering while the music plays gives one (not while holding one); boots, banana, glove, shove', () => {
  const g=started(3);const a=P(g,'s0'),b=P(g,'s1');
  assert.ok(right(g,'s0'));assert.ok(a.item);assert.equal(a.rk,1);assert.ok(!right(g,'s0'),'already holding one');
  a.item='boots';assert.ok(g.input({k:'use',id:'s0'}));assert.ok(G.pace(a,g.ct)>C.SPEED);
  // glove: knocks the nearest one in front, 230 px, stunned
  a.item='glove';a.x=300;a.y=300;b.x=360;b.y=300;const pn=b.pn;
  assert.ok(g.input({k:'use',id:'s0',a:0}));assert.ok(b.x>=300+C.GLOVE.PUSH-5||b.x>=C.OX+C.COLS*C.TW-C.R-1);assert.ok(b.pn>pn);assert.ok(b.stun>g.ct);
  // a knocked one is safe for a moment
  a.shv=0;a.x=b.x-40;a.y=b.y;const bx=b.x;g.input({k:'shove',id:'s0'});assert.equal(b.x,bx,'protected');
  // banana: the next other player who steps on it slips
  a.item='banana';a.x=600;a.y=400;assert.ok(g.input({k:'use',id:'s0'}));assert.equal(g.traps.length,1);
  const c=P(g,'s2');c.stun=0;c.x=g.traps[0].x;c.y=g.traps[0].y;g.tick(20);assert.ok(c.stun>g.ct);assert.equal(g.traps.length,0);
  // shove: every 4 s
  c.stun=0;c.kbSafe=0;a.shv=0;a.x=c.x-30;a.y=c.y;assert.ok(g.input({k:'shove',id:'s0'}));assert.ok(!g.input({k:'shove',id:'s0'}),'cooling down');
});

test('a knock off a tile during the grab: off the tile, has to find another', () => {
  const g=started(3);toStop(g);const T=g.tiles.find(T=>!T.off&&!T.gold);
  assert.ok(standOn(g,'s1',T));const a=P(g,'s0'),b=P(g,'s1');a.x=b.x-30;a.y=b.y;a.shv=0;
  assert.ok(g.input({k:'shove',id:'s0'}));assert.equal(b.tile,0);assert.ok(!T.who.includes('s1'));
});

test('items on the floor appear while the music plays and are picked up by walking over', () => {
  const g=started(2);run(g,C.ITEM.FIRST+100);assert.ok(g.items.length>=1);
  const it=g.items[0],p=P(g,'s0');p.item='';p.x=it.x;p.y=it.y;g.tick(20);assert.ok(p.item);assert.ok(!g.items.includes(it));
});

test('robots play a whole game; rounds end with the time; results and the teacher table', () => {
  const g=game(11);for(let i=0;i<12;i++)g.join('b'+i,'Bot'+i,{bot:true});g.join('s0','Ann');g.len=3;g.start();
  run(g,4*60000,50);assert.equal(g.ph,'end');assert.equal(g.end.outcome,'time');
  const e=g.end;assert.ok(e.tally.rounds>=5,'rounds '+e.tally.rounds);assert.ok(e.tally.safe>0&&e.tally.burn>0);
  const bots=e.players.filter(p=>p.bot);assert.ok(bots.some(p=>p.score>0));assert.ok(bots.some(p=>p.right>0),'robots answered');
  assert.equal(e.players[0].rank,1);
  const s=G.unpack(g.snapshot());assert.equal(s.end.r.length,13);
  const tsv=G.resultTable(s.end.r?e:e);assert.equal(tsv.split('\n').length,2,'Ann only, robots left out');
});

test('30 players: snapshots stay small and the message budget holds', () => {
  const g=game(5);for(let i=0;i<30;i++)g.join('s'+i,'Student '+i);g.start();run(g,C.COUNT+10);toStop(g);
  const bytes=JSON.stringify(g.snapshot()).length;assert.ok(bytes<9000,'snapshot '+bytes);
  const [a,b]=G.snapGaps(30);const per=1000/a*30;assert.ok(per<=60,'snapshots '+per+'/s');assert.ok(b>=a);
});

test('pages: version stamp, touch-guard first, every script exists, QR code', () => {
  const dir=path.join(__dirname,'../dist/lava');
  const idx=fs.readFileSync(path.join(dir,'index.html'),'utf8'),host=fs.readFileSync(path.join(dir,'host.html'),'utf8');
  assert.match(idx,/name="lava-version" content="__V__"/);assert.match(host,/name="lava-version" content="__V__"/);
  assert.ok(idx.indexOf('touch-guard.js')<idx.indexOf('engine.js'));
  for(const html of [idx,host])for(const [,src] of html.matchAll(/src="\.\/([^"?]+)\?v=/g))assert.ok(fs.existsSync(path.join(dir,src)),src);
  assert.ok(fs.existsSync(path.join(__dirname,'../dist/assets/lumi-lava-qr.png')));
  const yml=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8');assert.match(yml,/dist\/lava\/index\.html/);assert.match(yml,/dist\/lava\/host\.html/);
});

test('awards: three at most, each once, to different people first, never a robot while somebody real played, not always the same ones', () => {
  const pl=(id,o={})=>({id,bot:false,safe:0,burns:0,right:0,firstOk:0,fixed:0,golds:0,used:0,close:0,...o});
  const e={mode:'score',players:[pl('a',{safe:9,burns:1,right:6,firstOk:5}),pl('b',{safe:4,burns:7,right:4,fixed:3}),pl('c',{safe:5,golds:2,used:4,close:120}),pl('r',{bot:true,safe:99,right:99,golds:99})]};
  const seen=new Set();
  for(let i=0;i<60;i++){const l=G.awards(e,G.rng(i+1));assert.equal(l.length,3);assert.equal(new Set(l.map(a=>a[0])).size,3);assert.equal(new Set(l.map(a=>a[1])).size,3);assert.ok(l.every(a=>a[1]!=='r'));
    for(const a of l){seen.add(a[0]);const w=G.awardOf(a,false);assert.ok(w.name&&w.ico&&w.say&&!/undefined|NaN/.test(w.say),a[0]);}}
  assert.ok(seen.size>=8,[...seen].join());
  assert.deepEqual(G.awards({mode:'level',players:[pl('x')]}),[],'nothing done, no award');
  assert.ok(G.awards({mode:'level',players:e.players},G.rng(3)).every(a=>!['golds','used','close'].includes(a[0])));
});
test('results: the phones wait until the big screen has shown them, and get what to practise', () => {
  const g=G.createGame();g.setQuestions([{text:'q',type:'mc',options:['1','2'],answer:[1]}]);g.mode='score';g.join('a','Ann');g.start();g.players.get('a').st.first=new Map([[0,false]]);g.finish('time');
  let s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.end.rv,0);assert.deepEqual(s.end.r[0].still,[0]);
  g.end.shown=true;s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.end.rv,1);
  const read=f=>require('fs').readFileSync(require('path').join(__dirname,'..','dist','lava',f),'utf8');
  assert.ok(read('host.html').indexOf('results.js')<read('host.html').indexOf('host.js'));
  for(const n of ['sink','drum','hop','erupt','flip'])assert.ok(read('audio.js').includes(`    ${n}(){`)&&read('sound.html').includes(`${n}:[`),n);
});
