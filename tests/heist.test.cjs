const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const G=require('../dist/heist/engine.js');
const Q=require('../dist/quiz-import.js');
const {C}=G;

const qs=Array.from({length:8},(_,i)=>({no:i+1,text:`Q${i+1}`,type:'mc',options:['a','b','c','d'],answer:[1+(i%4)]}));
let clock=0;
function game(seed=7){const g=G.createGame({rng:G.rng(seed),check:Q.check,now:()=>clock});g.setQuestions(qs);return g;}
function run(g,ms,step=50){for(let t=0;t<ms&&g.ph!=='end';t+=step)g.tick(step);}
function started(n=2,seed){const g=game(seed);for(let i=0;i<n;i++)g.join('s'+i,'S'+i);g.start();run(g,C.COUNT+10);assert.equal(g.ph,'play');g.nextGold=1e12;return g;}
const P=(g,id)=>g.players.get(id);
const place=(g,id,x,y)=>{const p=P(g,id);p.x=x;p.y=y;p.dx=p.dy=0;return p;};
const right=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:qs[p.q].answer});};
const wrong=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:[9]});};
const inBuilding=(x,y)=>C.BLOCKS.some(([bx,by,bw,bh])=>x>bx&&x<bx+bw&&y>by&&y<by+bh);

test('the town: walking stays on the map and never goes into or through a building', () => {
  const r=G.rng(3);
  for(let i=0;i<3000;i++){const p=G.confine(r()*1400-100,r()*900-100);
    assert.ok(p.x>=C.R-1e-9&&p.x<=C.W-C.R+1e-9&&p.y>=C.R-1e-9&&p.y<=C.H-C.R+1e-9);
    for(const [bx,by,bw,bh] of C.BLOCKS){const cx=Math.max(bx,Math.min(p.x,bx+bw)),cy=Math.max(by,Math.min(p.y,by+bh));assert.ok(Math.hypot(p.x-cx,p.y-cy)>=C.R-1e-6,'out of the building');}}
  // a long walk straight at a building stops at its wall
  const p=G.walk(390,90,0,1,400);assert.ok(p.y<=150-C.R+1e-6,'stopped by the museum');
  for(const [x,y] of C.SPOTS){assert.ok(!inBuilding(x,y));const q=G.confine(x,y);assert.ok(Math.hypot(q.x-x,q.y-y)<1e-6,'a vault on the street');assert.ok(!G.inSafe(x,y),'not in a safe house');}
  for(const [x,y] of C.SAFE)assert.ok(G.inSafe(x,y));
  assert.equal(G.vaultCount(1),6);assert.equal(G.vaultCount(10),10);assert.equal(G.vaultCount(40),C.SPOTS.length);
});

test('robots find their way round the buildings', () => {
  let x=390,y=90;const tx=390,ty=590;   // from above the museum to below the jewellery shop
  for(let i=0;i<400&&Math.hypot(tx-x,ty-y)>12;i++){const w=G.route(x,y,tx,ty),[dx,dy]=G.unit(w.x-x,w.y-y);const p=G.walk(x,y,dx,dy,8);x=p.x;y=p.y;}
  assert.ok(Math.hypot(tx-x,ty-y)<=12,'arrived');
});

test('everyone starts in a safe house; a vault opens next to it and a right answer gives 2 gems', () => {
  const g=started(2);
  for(const p of g.players.values())assert.ok(G.inSafe(p.x,p.y));
  const v=g.vaults[0],p=place(g,'s0',v.x+40,v.y);
  assert.equal(g.input({k:'open',id:'s0',v:v.id}).id,'s0');
  assert.equal(p.in,v.id);assert.equal(v.st,1);assert.equal(v.by,'s0');
  // nobody else gets in, and you can't walk while inside
  place(g,'s1',v.x-30,v.y);assert.equal(g.input({k:'open',id:'s1',v:v.id}),null);
  g.input({k:'mv',id:'s0',s:1,x:v.x,y:v.y,dx:1,dy:0,t:g.ct});run(g,500);assert.deepEqual([p.x,p.y],[v.x,v.y]);
  assert.ok(right(g,'s0'));
  assert.equal(p.in,0);assert.equal(p.bag,C.GEMS.N);assert.equal(p.score,0,'carried, not banked yet');assert.equal(p.opened,1);
  assert.equal(v.st,2,'empty');assert.ok(p.sh>=g.ct+C.OUT-1,'a moment to get away');
  assert.ok(g.fx.some(f=>f.k==='open'&&f.by==='s0'));
  run(g,C.VAULT.REFILL[1]+100);assert.equal(v.st,0,'filled again');
  // too far away: no
  place(g,'s1',v.x+300,v.y);assert.equal(g.input({k:'open',id:'s1',v:v.id}),null);
});

test('a wrong answer sets off the alarm: out, that vault locked for you 6 s, the question comes back', () => {
  const g=started(2),v=g.vaults[0],p=place(g,'s0',v.x,v.y+30);
  g.input({k:'open',id:'s0',v:v.id});const q=p.q;
  assert.ok(wrong(g,'s0'));
  assert.equal(p.in,0);assert.equal(p.bag,0);assert.equal(v.st,0);assert.ok(g.fx.some(f=>f.k==='alarm'));
  assert.equal(g.input({k:'open',id:'s0',v:v.id}),null,'locked for me');
  place(g,'s1',v.x,v.y-30);assert.ok(g.input({k:'open',id:'s1',v:v.id}),'but not for others');g.input({k:'leave',id:'s1'});
  const v2=g.vaults[1];place(g,'s0',v2.x,v2.y+30);assert.equal(g.input({k:'open',id:'s0',v:v2.id}),null,'no vault for 2.5 s');
  run(g,C.VAULT.COOL+50);assert.ok(g.input({k:'open',id:'s0',v:v2.id}));
  for(let i=0;i<3;i++){right(g,'s0');run(g,C.VAULT.REFILL[1]+200);g.input({k:'open',id:'s0',v:v2.id});}
  assert.equal(p.q,q,'after three others');
});

test('leaving a vault: the same question waits; no shield for leaving', () => {
  const g=started(1),v=g.vaults[0],p=place(g,'s0',v.x,v.y+30);
  g.input({k:'open',id:'s0',v:v.id});const q=p.q;
  assert.ok(g.input({k:'leave',id:'s0'}));assert.equal(p.in,0);assert.equal(v.st,0);assert.equal(p.q,q);assert.ok(p.sh<=g.ct);
});

test('gems count only once carried into a safe house', () => {
  const g=started(1),p=place(g,'s0',300,337);p.bag=5;
  const [sx,sy]=C.SAFE[2];g.input({k:'mv',id:'s0',s:1,x:p.x,y:p.y,dx:-1,dy:0,t:g.ct});
  run(g,400);assert.equal(p.bag,5);
  place(g,'s0',sx+C.SAFE_R+10,sy);g.input({k:'mv',id:'s0',s:2,x:p.x,y:p.y,dx:-1,dy:0,t:g.ct});run(g,400);
  assert.equal(p.bag,0);assert.equal(p.score,5);assert.ok(g.fx.some(f=>f.k==='bank'&&f.w==='5'));
});

test('carrying gems slows you down (at most 45 %)', () => {
  assert.equal(G.speed(0),C.SPEED);assert.ok(G.speed(5)<G.speed(1));assert.equal(G.speed(100),C.SPEED*C.SLOW.MIN);
});

test('a dash into someone carrying gems grabs half (rounded up); they get a shield; the same pair waits 10 s', () => {
  const g=started(3),a=place(g,'s0',300,337),b=place(g,'s1',400,337);b.bag=5;a.charges=2;
  assert.ok(g.input({k:'dash',id:'s0',x:300,y:337,dx:1,dy:0,t:g.ct}));run(g,300);
  assert.equal(b.bag,2);assert.equal(a.bag,3);assert.equal(a.stole,3);assert.equal(b.lost,3);assert.equal(a.steals,1);
  assert.ok(b.sh>g.ct,'shield');assert.ok(g.fx.some(f=>f.k==='steal'&&f.by==='s0'&&f.w==='s1|3|0'));
  // the dash needs its cool-down
  assert.equal(g.input({k:'dash',id:'s0',dx:1,dy:0,t:g.ct}),null);
  // after the shield, the same thief still can't rob the same person (10 s); someone else can
  run(g,C.STEAL.SHIELD+100);assert.ok(!g.stealable('s0','s1'));assert.ok(g.stealable('s2','s1'));
  run(g,C.STEAL.PAIR);assert.ok(g.stealable('s0','s1'));
});

test('nobody can be robbed inside a vault, inside a safe house, with a shield, or with an empty bag', () => {
  const g=started(2),a=place(g,'s0',300,337),b=place(g,'s1',340,337);
  assert.ok(!g.stealable('s0','s1'),'nothing to take');
  b.bag=4;assert.ok(g.stealable('s0','s1'));
  b.sh=g.ct+1000;assert.ok(!g.stealable('s0','s1'),'shield');b.sh=0;
  const [sx,sy]=C.SAFE[0];place(g,'s1',sx,sy);b.bag=4;assert.ok(!g.stealable('s0','s1'),'safe house');
  // the ring round a safe house: waiting at the door to rob people doesn't work
  place(g,'s1',sx+C.SAFE_R+C.GUARD-8,sy);assert.ok(!g.stealable('s0','s1'),'in the guard ring');
  place(g,'s1',sx+C.SAFE_R+C.GUARD+8,sy);assert.ok(g.stealable('s0','s1'),'just outside it');
  a.charges=2;place(g,'s0',sx+C.SAFE_R+C.GUARD+90,sy);place(g,'s1',sx+C.SAFE_R+C.GUARD-10,sy);g.input({k:'dash',id:'s0',x:a.x,y:a.y,dx:-1,dy:0,t:g.ct});run(g,300);assert.equal(b.bag,4,'a dash into the ring takes nothing');
  run(g,C.DASH.COOL);
  const v=g.vaults[0];place(g,'s1',v.x,v.y+20);g.input({k:'open',id:'s1',v:v.id});assert.ok(!g.stealable('s0','s1'),'in a vault');
  place(g,'s0',v.x-60,v.y);g.input({k:'dash',id:'s0',x:v.x-60,y:v.y,dx:1,dy:0,t:g.ct});run(g,300);assert.equal(b.bag,4);
});

test('the leader (most banked gems) is wanted: robbing them gives one more', () => {
  const g=started(3),a=place(g,'s0',300,337),b=place(g,'s1',400,337);
  b.score=10;P(g,'s2').score=4;b.bag=4;a.charges=1;run(g,50);assert.equal(g.leader,'s1');
  g.input({k:'dash',id:'s0',x:300,y:337,dx:1,dy:0,t:g.ct});run(g,300);
  assert.equal(a.bag,3,'2 + 1 bounty');assert.equal(b.bag,2);
  P(g,'s2').score=10;run(g,50);assert.equal(g.leader,'','two level: nobody');
});

test('dashing needs a charge: none at the start, one for each right answer (at most 2), used up missed or not', () => {
  const g=started(2),p=place(g,'s0',600,75);
  assert.equal(p.charges,0);assert.equal(g.input({k:'dash',id:'s0',dx:1,dy:0,t:g.ct}),null,'no charge');
  const v=g.vaults[0];
  for(let i=0;i<3;i++){place(g,'s0',v.x,v.y+20);run(g,C.VAULT.REFILL[1]+100);g.input({k:'open',id:'s0',v:v.id});right(g,'s0');}
  assert.equal(p.charges,C.DASH.MAX,'at most 2');
  place(g,'s0',600,75);g.input({k:'open',id:'s0',v:v.id});
  run(g,C.VAULT.REFILL[1]+100);place(g,'s0',v.x,v.y+20);g.input({k:'open',id:'s0',v:v.id});wrong(g,'s0');assert.equal(p.charges,2,'a wrong answer gives none');
  run(g,C.VAULT.COOL+C.OUT);place(g,'s0',600,75);
  assert.ok(g.input({k:'dash',id:'s0',dx:1,dy:0,t:g.ct}));assert.equal(p.charges,1,'missed, still used');
  run(g,C.DASH.COOL+50);assert.ok(g.input({k:'dash',id:'s0',dx:-1,dy:0,t:g.ct}));run(g,C.DASH.COOL+50);
  assert.equal(g.input({k:'dash',id:'s0',dx:1,dy:0,t:g.ct}),null,'none left');
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.p.find(x=>x.id==='s0').charges,0);
});

test('golden vaults (5 gems) and every third right answer in a row gives one more', () => {
  const g=started(1),p=P(g,'s0');g.nextGold=g.ct;run(g,50);
  const v=g.vaults.find(v=>v.gold);assert.ok(v,'a golden vault');assert.ok(g.fx.some(f=>f.k==='gold'));
  place(g,'s0',v.x,v.y+20);g.input({k:'open',id:'s0',v:v.id});right(g,'s0');assert.equal(p.bag,C.GEMS.GOLD);assert.ok(!v.gold);
  const w=g.vaults.find(x=>x.st===0);for(let i=0;i<2;i++){place(g,'s0',w.x,w.y+20);run(g,C.VAULT.REFILL[1]+100);g.input({k:'open',id:'s0',v:w.id});right(g,'s0');}
  assert.equal(p.streak,3);assert.equal(p.bag,C.GEMS.GOLD+C.GEMS.N+C.GEMS.N+C.GEMS.BONUS);
});

test('walking: moves from the phone, with the time they took; an old far-away place is not taken', () => {
  const g=started(1),p=place(g,'s0',600,75);
  g.input({k:'mv',id:'s0',s:1,x:600,y:75,dx:1,dy:0,t:g.ct-200});
  assert.ok(Math.abs(p.x-(600+C.SPEED*0.1))<1,'half of the 0.2 s gap (the trip here) walked on');
  // the phone is trusted: a place a little off from where this computer had the thief is taken as it is
  g.input({k:'mv',id:'s0',s:2,x:p.x+120,y:75,dx:1,dy:0,t:g.ct});assert.ok(Math.abs(p.x-(600+C.SPEED*0.1+120))<1);place(g,'s0',600,75);
  g.input({k:'mv',id:'s0',s:1,x:900,y:75,dx:0,dy:0,t:g.ct});assert.ok(p.x<700,'an old message (same number) is ignored');
  g.input({k:'mv',id:'s0',s:3,x:1000,y:75,dx:0,dy:0,t:g.ct});assert.ok(p.x<700,'too far from where it is: not taken');
  run(g,1000);assert.ok(p.x<700,'stopped');
});

test('time up: the most banked gems wins; carried gems do not count; the same gems share a place', () => {
  const g=started(4);g.len=3;
  P(g,'s0').score=8;P(g,'s1').score=12;P(g,'s2').score=8;P(g,'s3').score=1;place(g,'s3',600,337).bag=20;P(g,'s1').stole=5;P(g,'s0').opened=4;
  run(g,G.lenMs(3));assert.equal(g.ph,'end');
  const e=g.end;assert.deepEqual(e.players.map(p=>[p.id,p.rank]),[['s1',1],['s0',2],['s2',2],['s3',4]]);
  assert.equal(e.players[3].bag,20,'still carried: not counted');
  assert.equal(e.thief,'s1');assert.equal(e.opener,'s0');
  e.players[3].bot=true;
  const tsv=G.resultTable(e).split('\n');assert.equal(tsv.length,4,'robots are left out');assert.match(tsv[0],/宝石/);
});

test('the last 30 seconds are announced', () => {
  const g=started(1);g.len=3;run(g,G.lenMs(3)-C.LAST+100);assert.ok(g.fx.some(f=>f.k==='last'));
});

test('snapshots unpack to the same state', () => {
  const g=started(2),v=g.vaults[0];place(g,'s0',v.x,v.y+20);g.input({k:'open',id:'s0',v:v.id});wrong(g,'s0');
  const b=place(g,'s1',300,337);b.bag=3;b.charges=2;g.input({k:'dash',id:'s1',x:300,y:337,dx:1,dy:0,t:g.ct});
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(s.v.length,g.vaults.length);assert.equal(s.v[0].lock.s0,Math.round(v.lock.s0));
  const p=s.p.find(x=>x.id==='s1');assert.equal(p.bag,3);assert.ok(p.dash);assert.equal(p.dash.dx,1);assert.equal(p.mseq,0);assert.equal(p.charges,1);
  assert.ok(s.fx.some(f=>f.k==='alarm'));
  g.finish('time');const e=G.unpack(JSON.parse(JSON.stringify(g.snapshot()))).end;assert.equal(e.r.length,2);assert.equal(typeof e.r[0].rank,'number');
});

test('a phone that goes quiet leaves its vault; kicked thieves are listed', () => {
  const g=started(2),v=g.vaults[0];place(g,'s0',v.x,v.y+20);g.input({k:'open',id:'s0',v:v.id});
  clock+=C.AWAY+1000;g.players.get('s1').seen=clock;g.sweep();
  assert.ok(P(g,'s0').away);assert.equal(P(g,'s0').in,0);assert.equal(v.st,0);
  g.kick('s1');assert.ok(g.snapshot().k.includes('s1'));
});

test('robots play a whole game: they crack vaults, rob, bank, and never end up inside a building', () => {
  for(const n of [3,12]){
    const g=game(11);for(let i=0;i<n;i++)g.join('b'+i,'B'+i,{bot:true});g.len=3;g.start();
    let bad=0;for(let t=0;t<G.lenMs(3)+C.COUNT+500&&g.ph!=='end';t+=50){g.tick(50);for(const p of g.players.values())if(inBuilding(p.x,p.y))bad++;}
    assert.equal(g.ph,'end');assert.equal(bad,0);
    const T=g.end.tally;assert.ok(T.opened>n*3,`vaults opened ${T.opened}`);assert.ok(T.banked>n*5,`banked ${T.banked}`);
    if(n>=12)assert.ok(T.steals>0);
  }
});

test('pages: version meta, every script with ?v=__V__, the deploy stamps them, the QR points to the game', () => {
  for(const f of ['index.html','host.html']){
    const html=fs.readFileSync(path.join(__dirname,'../dist/heist',f),'utf8');
    assert.match(html,/<meta name="heist-version" content="__V__">/);
    assert.ok(html.includes('./stage.js?v=__V__'));
    for(const m of html.matchAll(/(?:src|href)="(\.{1,2}\/[^"]+\.(?:js|css))([^"]*)"/g))assert.equal(m[2],'?v=__V__',`${f}: ${m[1]}`);
  }
  const wf=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8');
  assert.ok(wf.includes('dist/heist/index.html')&&wf.includes('dist/heist/host.html'));
  assert.ok(fs.statSync(path.join(__dirname,'../dist/assets/lumi-heist-qr.png')).size>500);
});

test('looks: six of them, picked on joining or changed later, carried in snapshots and results', () => {
  const g=game();g.join('s0','S0',{av:4});g.join('s1','S1',{av:9});g.join('s2','S2');
  assert.equal(P(g,'s0').av,4);assert.equal(P(g,'s1').av,9%C.LOOKS);assert.ok(P(g,'s2').av>=0&&P(g,'s2').av<C.LOOKS);
  g.input({k:'av',id:'s0',av:-1});assert.equal(P(g,'s0').av,C.LOOKS-1);
  g.start();run(g,C.COUNT+10);
  let s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.p.find(p=>p.id==='s0').av,C.LOOKS-1);
  g.finish('time');s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.end.r.find(p=>p.id==='s0').av,C.LOOKS-1);
});

test('pictures: every file the game asks for is in dist/heist/img, and every file there is used', () => {
  require('../dist/heist/stage.js');
  const files=globalThis.HeistStage.ART_FILES,dir=path.join(__dirname,'../dist/heist/img');
  const extra=['cover.webp','logo.png'];   // (used by the pages' CSS and HTML)
  assert.deepEqual(fs.readdirSync(dir).sort(),[...new Set([...Object.values(files),...extra])].sort());
  for(let i=0;i<C.LOOKS;i++)assert.ok(files['thief-'+i]&&files[`thief-${i}-tint`],`look ${i}`);
});
