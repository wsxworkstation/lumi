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
// guards are switched off unless a test asks for them (they would cuff the thieves other tests set up)
function started(n=2,seed,cops){const g=game(seed);for(let i=0;i<n;i++)g.join('s'+i,'S'+i);g.start();if(!cops)g.cops.length=0;run(g,C.COUNT+10);assert.equal(g.ph,'play');return g;}
const P=(g,id)=>g.players.get(id);
const place=(g,id,x,y)=>{const p=P(g,id);p.x=x;p.y=y;p.dx=p.dy=0;return p;};
const right=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:qs[p.q].answer});};
const wrong=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:[9]});};
const inObstacle=(x,y)=>C.OBST.some(([ox,oy,r])=>Math.hypot(x-ox,y-oy)<r+C.R-1e-6);
const REF=Math.max(...C.VAULT.REFILL.slice(1).map(r=>r[1]))+200;   // long enough for any vault to fill again
const byTier=(g,t)=>g.vaults.find(v=>v.tier===t);

test('the square: walking stays on the map and out of the fountains and bushes; vaults in three rings', () => {
  const r=G.rng(3);
  for(let i=0;i<3000;i++){const p=G.confine(r()*1400-100,r()*900-100);
    assert.ok(p.x>=C.R-1e-9&&p.x<=C.W-C.R+1e-9&&p.y>=C.R-1e-9&&p.y<=C.H-C.R+1e-9);assert.ok(!inObstacle(p.x,p.y),'out of the obstacles');}
  // a long walk straight at a fountain stops at its rim
  const [ox,oy,or]=C.OBST[0],p=G.walk(ox,oy-150,0,1,400);assert.ok(p.y<=oy-or-C.R+1e-6,'stopped by the fountain');
  for(const [x,y,t] of C.SPOTS){assert.ok(!inObstacle(x,y));assert.ok(!G.inGuard(x,y),'not in a safe house or its ring');assert.ok(t>=1&&t<=3);}
  // the further in, the richer: gold in the middle, bronze out by the safe houses
  const d=([x,y])=>Math.hypot(x-600,y-337),ring=t=>C.SPOTS.filter(s=>s[2]===t).map(d);
  assert.ok(Math.max(...ring(3))<Math.min(...ring(2)));assert.ok(Math.max(...ring(2))<Math.min(...ring(1))+60);
  assert.deepEqual(C.GEMS.TIER.slice(1),[1,2,4]);
  for(const [x,y] of C.SAFE)assert.ok(G.inSafe(x,y));
  assert.equal(G.vaultCount(1),16);assert.equal(G.vaultCount(10),18);assert.equal(G.vaultCount(30),34);assert.equal(G.vaultCount(40),C.SPOTS.length);assert.equal(C.SPOTS.length,36);
  const g=started(10);assert.equal(g.vaults.length,18);assert.ok([1,2,3].every(t=>g.vaults.some(v=>v.tier===t)),'all three rings');
});

test('robots find their way round the obstacles', () => {
  let x=420,y=90;const tx=420,ty=320;   // from above a fountain to below it
  for(let i=0;i<400&&Math.hypot(tx-x,ty-y)>12;i++){const w=G.route(x,y,tx,ty),[dx,dy]=G.unit(w.x-x,w.y-y);const p=G.walk(x,y,dx,dy,8);x=p.x;y=p.y;}
  assert.ok(Math.hypot(tx-x,ty-y)<=12,'arrived');
});

test('everyone starts in a safe house; a vault opens next to it and a right answer gives its ring\'s gems', () => {
  const g=started(2);
  for(const p of g.players.values())assert.ok(G.inSafe(p.x,p.y));
  const v=byTier(g,2),p=place(g,'s0',v.x+40,v.y);
  assert.equal(g.input({k:'open',id:'s0',v:v.id}).id,'s0');
  assert.equal(p.in,v.id);assert.equal(v.st,1);assert.equal(v.by,'s0');
  // nobody else gets in, and you can't walk while inside
  place(g,'s1',v.x-30,v.y);assert.equal(g.input({k:'open',id:'s1',v:v.id}),null);
  g.input({k:'mv',id:'s0',s:1,x:v.x,y:v.y,dx:1,dy:0,t:g.ct});run(g,500);assert.deepEqual([p.x,p.y],[v.x,v.y]);
  assert.ok(right(g,'s0'));
  assert.equal(p.in,0);assert.equal(p.bag,2);assert.equal(p.score,0,'carried, not banked yet');assert.equal(p.opened,1);
  assert.equal(v.st,2,'empty');assert.ok(p.sh>=g.ct+C.OUT-1,'a moment to get away');
  assert.ok(g.fx.some(f=>f.k==='open'&&f.by==='s0'));
  run(g,REF);assert.equal(v.st,0,'filled again');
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
  for(let i=0;i<3;i++){right(g,'s0');run(g,REF);g.input({k:'open',id:'s0',v:v2.id});}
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

test('the leader carries a bounty: robbing them gives 5 more and their sack bursts; banking raises it', () => {
  const g=started(3),a=place(g,'s0',300,337),b=place(g,'s1',400,337);
  b.score=10;P(g,'s2').score=4;b.bag=4;a.charges=1;run(g,50);assert.equal(g.leader,'s1');assert.equal(g.bounty,C.BOUNTY.BASE);
  g.input({k:'dash',id:'s0',x:300,y:337,dx:1,dy:0,t:g.ct});run(g,300);
  assert.equal(a.stole,2+C.BOUNTY.BASE,'2 + the bounty');assert.equal(b.bag,0,'the rest bursts onto the ground');assert.ok(g.drops.length>=1);
  assert.equal(b.lost,4);assert.ok(g.hl.steal&&g.hl.steal.frames.length>=1,'kept for the replay');
  place(g,'s1',C.SAFE[0][0]+200,C.SAFE[0][1]);b.bag=2;run(g,10);place(g,'s1',C.SAFE[0][0],C.SAFE[0][1]);run(g,50);assert.equal(g.bounty,C.BOUNTY.BASE+C.BOUNTY.UP,'banking raises it');
  P(g,'s2').score=b.score;run(g,50);assert.equal(g.leader,'','two level: nobody');
});

test('dashing needs a charge: one at the start, one for each right answer (at most 2), used up missed or not', () => {
  const g=started(2),p=place(g,'s0',600,75);
  assert.equal(p.charges,1,'one to start with');p.charges=0;assert.equal(g.input({k:'dash',id:'s0',dx:1,dy:0,t:g.ct}),null,'no charge');
  const v=g.vaults[0];
  for(let i=0;i<3;i++){place(g,'s0',v.x,v.y+20);run(g,REF);g.input({k:'open',id:'s0',v:v.id});right(g,'s0');}
  assert.equal(p.charges,C.DASH.MAX,'at most 2');
  place(g,'s0',600,75);g.input({k:'open',id:'s0',v:v.id});
  run(g,REF);place(g,'s0',v.x,v.y+20);g.input({k:'open',id:'s0',v:v.id});wrong(g,'s0');assert.equal(p.charges,2,'a wrong answer gives none');
  run(g,C.VAULT.COOL+C.OUT);place(g,'s0',600,75);
  assert.ok(g.input({k:'dash',id:'s0',dx:1,dy:0,t:g.ct}));assert.equal(p.charges,1,'missed, still used');
  run(g,C.DASH.COOL+50);assert.ok(g.input({k:'dash',id:'s0',dx:-1,dy:0,t:g.ct}));run(g,C.DASH.COOL+50);
  assert.equal(g.input({k:'dash',id:'s0',dx:1,dy:0,t:g.ct}),null,'none left');
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.p.find(x=>x.id==='s0').charges,0);
});

test('gold +4, silver +2, bronze +1; every third right answer in a row gives one more', () => {
  const g=started(1),p=P(g,'s0');
  for(const t of [3,1,2]){const v=byTier(g,t);place(g,'s0',v.x,v.y+20);run(g,REF);assert.ok(g.input({k:'open',id:'s0',v:v.id}));right(g,'s0');}
  assert.equal(p.streak,3);assert.equal(p.bag,4+1+2+C.GEMS.BONUS);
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
  assert.equal(e.players.find(p=>p.id==='s1').stole,5);assert.equal(e.players.find(p=>p.id==='s0').opened,4);
  e.players[3].bot=true;
  const tsv=G.resultTable(e).split('\n');assert.equal(tsv.length,4,'robots are left out');assert.match(tsv[0],/宝石/);
});

test('the last 60 s: one safe house open, no door protection, every vault gives double', () => {
  const g=started(3);g.len=3;g.nextEv=1e12;run(g,G.lenMs(3)-C.FINAL.T-200);assert.equal(g.final,-1);
  run(g,400);assert.ok(g.final>=0&&g.final<4);assert.ok(g.fx.some(f=>f.k==='last'&&f.w===String(g.final)));
  const open=g.final,closed=(open+1)%4,p=P(g,'s0');
  // banking only in the open one
  p.bag=5;place(g,'s0',...C.SAFE[closed]);run(g,50);assert.equal(p.bag,5,'a closed safe house banks nothing');
  place(g,'s0',...C.SAFE[open]);run(g,50);assert.equal(p.bag,0);assert.equal(p.score,5);
  // the doors lose their protection (only inside the open one is safe)
  const b=P(g,'s1'),[sx,sy]=C.SAFE[open];b.bag=3;place(g,'s1',sx+C.SAFE_R+10,sy);assert.ok(g.stealable('s2','s1'),'at the door');
  place(g,'s1',...C.SAFE[closed]);assert.ok(g.stealable('s2','s1'),'inside a closed one');
  place(g,'s1',sx,sy);assert.ok(!g.stealable('s2','s1'),'inside the open one');
  // double gems
  const v=g.vaults.find(v=>v.tier===2&&v.st===0);place(g,'s2',v.x,v.y+20);g.input({k:'open',id:'s2',v:v.id});right(g,'s2');assert.equal(P(g,'s2').bag,4);
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.fs,open);
});

test('events: announced 3 s ahead, about every 50 s, none in the last 60 s', () => {
  const g=started(2);g.len=5;
  run(g,C.EVENT.FIRST-100);assert.equal(g.ev,null);run(g,200);
  assert.ok(g.ev);assert.ok(g.fx.some(f=>f.k==='event'));assert.equal(g.ev.t0-g.ev.at,C.EVENT.WARN);
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.ev.k,g.ev.k);
  let kinds=new Set([g.ev.k]),last=g.ev.k;
  for(let t=0;t<G.lenMs(5)&&g.ph==='play';t+=500){g.tick(500);if(g.ev&&g.ev.k!==last){assert.notEqual(g.ev.k,last,'never the same twice in a row');last=g.ev.k;kinds.add(last);}
    if(g.final>=0)assert.equal(g.ev,null,'none in the last 60 s');}
  assert.ok(kinds.size>=3,`kinds ${[...kinds]}`);
});

test('gem rain fills the ground; the super vault gives 10 to the first right answer', () => {
  const g=started(2);g.nextEv=1e12;g.startEvent('rain');run(g,C.EVENT.WARN+C.EVENT.RAIN.T+100);
  assert.ok(g.drops.length>=25,`gems on the ground ${g.drops.length}`);assert.equal(g.ev,null,'over');
  g.startEvent('super');run(g,C.EVENT.WARN+50);const v=g.vaults.find(v=>v.super);assert.ok(v&&v.tier===3);
  place(g,'s0',v.x,v.y+20);run(g,REF);g.input({k:'open',id:'s0',v:v.id});right(g,'s0');
  assert.ok(P(g,'s0').bag>=C.EVENT.SUPER.GEMS);assert.ok(!v.super);assert.ok(g.fx.some(f=>f.k==='super'));
});

test('police sweep: cars cross on their own and hit anyone (3 s still); blackout is in the snapshot', () => {
  const g=started(2);g.nextEv=1e12;g.startEvent('sweep');run(g,C.EVENT.WARN+100);
  assert.ok(g.cars.length>=1);const c=g.cars[0];assert.equal(c.by,'');
  const p=place(g,'s0',(c.x0+c.x1)/2,(c.y0+c.y1)/2+C.SKILL.POLICE.BODY);p.bag=4;
  run(g,C.SKILL.POLICE.WARN+50);
  assert.ok(g.input({k:'hit',id:'s0',c:c.id,t:g.ct,x:p.x,y:p.y}),'anyone, a nobody\'s car');
  assert.equal(p.bag,0);assert.ok(p.stun>g.ct&&p.stun<=g.ct+C.EVENT.SWEEP.STUN);
  run(g,C.EVENT.SWEEP.T);g.startEvent('dark');run(g,C.EVENT.WARN+100);
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.ev.k,'dark');assert.ok(s.ct>=s.ev.t0&&s.ct<s.ev.t1);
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

test('robots play a whole game: they crack vaults, rob, bank, use skills, and never end up inside an obstacle', () => {
  for(const n of [3,12]){
    const g=game(11);for(let i=0;i<n;i++)g.join('b'+i,'B'+i,{bot:true});g.len=3;g.start();
    let bad=0,cars=0,drops=0;for(let t=0;t<G.lenMs(3)+C.COUNT+500&&g.ph!=='end';t+=50){g.tick(50);for(const p of g.players.values())if(inObstacle(p.x,p.y))bad++;cars=Math.max(cars,g.cars.length);drops=Math.max(drops,g.drops.length);}
    assert.equal(g.ph,'end');assert.equal(bad,0);
    const T=g.end.tally;assert.ok(T.opened>n*3,`vaults opened ${T.opened}`);assert.ok(T.banked>n*5,`banked ${T.banked}`);assert.ok(T.skills>0,'skills used');
    if(n>=12){assert.ok(T.steals>0);assert.ok(cars>0,'a police car');}
  }
});

test('skills: banking 3 gems or more gives one (one at a time, a different one each time)', () => {
  const g=started(2),p=place(g,'s0',300,337);const [sx,sy]=C.SAFE[2];
  const bank=n=>{p.bag=n;place(g,'s0',sx,sy);run(g,50);place(g,'s0',300,337);};
  bank(2);assert.equal(p.skill,'','2 is not enough');
  bank(3);assert.ok(C.SKILL.LIST.includes(p.skill));assert.ok(g.fx.some(f=>f.k==='skill'&&f.by==='s0'));
  const k=p.skill;bank(5);assert.equal(p.skill,k,'one at a time');
  assert.ok(g.input({k:'use',id:'s0'}));assert.equal(p.skill,'');assert.equal(g.input({k:'use',id:'s0'}),null,'used up');
  bank(4);assert.notEqual(p.skill,k,'a different one');
});

test('shield: 8 s nothing can rob or hit you; invisible: nobody can rob you, a dash ends it; boots: fast whatever the bag', () => {
  const g=started(3),a=place(g,'s0',300,337),b=place(g,'s1',340,337);b.bag=4;
  g.giveSkill('s1','shield');g.input({k:'use',id:'s1'});assert.ok(!g.stealable('s0','s1'));run(g,C.SKILL.SHIELD+50);assert.ok(g.stealable('s0','s1'));
  g.giveSkill('s1','invis');g.input({k:'use',id:'s1'});assert.ok(!g.stealable('s0','s1'),'invisible');
  b.charges=1;g.input({k:'dash',id:'s1',dx:0,dy:1,t:g.ct});assert.equal(b.inv,0,'a dash ends it');
  run(g,300);place(g,'s1',340,337);run(g,C.DASH.COOL);
  g.giveSkill('s1','boots');b.bag=20;assert.equal(G.pace(b,g.ct,g.traps),C.SPEED*C.SLOW.MIN);g.input({k:'use',id:'s1'});
  assert.equal(G.pace(b,g.ct,g.traps),C.SPEED*C.SKILL.BOOTS.K);run(g,C.SKILL.BOOTS.T+50);assert.equal(G.pace(b,g.ct,g.traps),C.SPEED*C.SLOW.MIN);
});

test('banana skin: the first enemy on it slips (1.5 s still) and drops a gem; slime: enemies inside are slow', () => {
  const g=started(3),a=place(g,'s0',300,337),b=place(g,'s1',600,600);b.bag=3;
  g.giveSkill('s0','banana');g.input({k:'use',id:'s0'});run(g,100);assert.equal(g.traps.length,1,'not my own banana');
  const t0=g.ct;place(g,'s1',a.x,a.y+10);run(g,50);
  assert.equal(g.traps.length,0);assert.ok(b.stun>t0);assert.equal(b.bag,2);assert.equal(g.drops.length,1);assert.ok(g.fx.some(f=>f.k==='slip'&&f.w==='s1'));
  g.input({k:'mv',id:'s1',s:1,x:b.x,y:b.y,dx:1,dy:0,t:g.ct});const x0=b.x;run(g,500);assert.equal(b.x,x0,'still while stunned');
  assert.equal(g.input({k:'dash',id:'s1',dx:1,dy:0,t:g.ct}),null);
  run(g,C.SKILL.BANANA.STUN);
  place(g,'s0',900,200);g.giveSkill('s0','slime');g.input({k:'use',id:'s0'});
  const enemy={...P(g,'s1'),x:900,y:210,sh:0,boost:0},me={...a,boost:0};
  assert.equal(G.pace(enemy,g.ct,g.traps),G.speed(enemy.bag)*C.SKILL.SLIME.K);assert.equal(G.pace(me,g.ct,g.traps),G.speed(a.bag),'not my own slime');
  run(g,C.SKILL.SLIME.T+50);assert.equal(g.traps.length,0,'gone after 5 s');
});

test('police car: a red line for 1 s, then a car across; whoever it hits (exactly the red band) drops everything and stands still 5 s', () => {
  const g=game();g.join('s0','Me');g.join('h1','Human');g.join('h2','Far');for(const id of ['b1','b2','b3'])g.join(id,id,{bot:true});
  g.start();g.cops.length=0;for(const p of g.players.values())if(p.bot){p.bt.next=1e12;p.bt.ans=1e12;p.bt.goal=null;}
  run(g,C.COUNT+10);for(const p of g.players.values()){p.dx=p.dy=0;}
  const H=C.SKILL.POLICE.HALF,B=C.SKILL.POLICE.BODY;
  const me=place(g,'s0',200,337),onLine=place(g,'b1',700,337+B),justOut=place(g,'b2',860,337+B+H+4),shielded=place(g,'b3',930,337+B);
  onLine.bag=5;justOut.bag=3;shielded.bag=2;g.giveSkill('b3','shield');g.useSkill('b3');
  const human=place(g,'h1',1000,337+B),far=place(g,'h2',1000,600);human.bag=4;far.bag=2;
  g.giveSkill('s0','police');assert.ok(g.input({k:'use',id:'s0',a:0}));
  const c=g.cars[0];assert.ok(c.x0<0&&c.x1>C.W,'from edge to edge');assert.equal(c.y0,337);
  assert.deepEqual(G.policePath(200,337,0),{x0:c.x0,y0:c.y0,x1:c.x1,y1:c.y1},'the phones draw the same line');
  run(g,C.SKILL.POLICE.WARN-100);assert.equal(onLine.bag,5,'nothing during the warning');
  run(g,1500);
  // robots: checked on this computer, exactly the band
  assert.equal(onLine.bag,0);assert.equal(onLine.lost,5);assert.ok(onLine.stun>g.ct+3000,'5 s still');
  assert.equal(justOut.bag,3,'just outside the band: not hit');assert.equal(shielded.bag,2,'the shield');assert.equal(me.stun||0,0,'not the caller');
  assert.ok(g.fx.some(f=>f.k==='busted'&&f.w==='b1|5'));
  // students: their own phone says so (believed only near the line)
  assert.equal(human.bag,4,'a student is not hit by this computer');
  assert.ok(g.input({k:'hit',id:'h1',c:c.id,t:g.ct-200,x:1000,y:337+B}));assert.equal(human.bag,0);assert.ok(human.stun>g.ct);
  assert.equal(g.input({k:'hit',id:'h1',c:c.id,t:g.ct,x:1000,y:337+B}),null,'once');
  assert.equal(g.input({k:'hit',id:'h2',c:c.id,t:g.ct,x:1000,y:600}),null,'far from the line: not believed');assert.equal(far.bag,2);
  assert.equal(g.input({k:'hit',id:'s0',c:c.id,t:g.ct,x:200,y:337}),null,'not the caller');
  // the same check the phones use
  const t=c.t0+(700-c.x0)/C.SKILL.POLICE.SPEED*1000;
  assert.ok(G.carHits(c,t,700,337+B));assert.ok(!G.carHits(c,t,700,337+B+H+2),'just past the band');assert.ok(!G.carHits(c,t,1100,337+B),'the car is not there yet');
  // gems on the ground: anyone walking over them picks them up
  const d=g.drops[0],n0=g.drops.length;place(g,'h2',d.x,d.y);run(g,50);assert.ok(far.picked>=1);assert.equal(far.bag,2+far.picked);assert.equal(g.drops.length,n0-far.picked);
  run(g,C.DROP.LIFE);assert.equal(g.drops.length,0,'gone after 30 s');
});

test('snapshots carry skills, boots, invisibility, stillness, traps, gems on the ground and police cars', () => {
  const g=started(2),a=place(g,'s0',300,337),b=place(g,'s1',600,500);b.bag=2;
  g.giveSkill('s0','banana');g.input({k:'use',id:'s0'});g.giveSkill('s0','boots');g.input({k:'use',id:'s0'});g.giveSkill('s0','police');g.input({k:'use',id:'s0',a:1});
  g.giveSkill('s1','invis');g.input({k:'use',id:'s1'});g.giveSkill('s1','slime');
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  const A=s.p.find(p=>p.id==='s0'),B=s.p.find(p=>p.id==='s1');
  assert.ok(A.boost>g.ct);assert.ok(B.inv>g.ct);assert.equal(B.skill,'slime');assert.equal(A.skill,'');
  assert.equal(s.tr.length,1);assert.equal(s.tr[0].k,'b');assert.equal(s.cr.length,1);assert.equal(s.cr[0].by,'s0');assert.equal(typeof s.cr[0].t0,'number');
  assert.equal(s.v[0].tier,g.vaults[0].tier);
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
  assert.equal(P(g,'s0').av,4);assert.equal(P(g,'s1').av,9%C.LOOKS);assert.equal(G.look(P(g,'s2').av),P(g,'s2').av,'a new student gets a random outfit code');
  g.input({k:'av',id:'s0',av:-1});assert.equal(P(g,'s0').av,C.LOOKS-1);
  g.start();run(g,C.COUNT+10);
  let s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.p.find(p=>p.id==='s0').av,C.LOOKS-1);
  g.finish('time');s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.end.r.find(p=>p.id==='s0').av,C.LOOKS-1);
});

test('pictures: every file the game asks for is in dist/heist/img, and every file there is used', () => {
  require('../dist/heist/stage.js');
  const files=globalThis.HeistStage.ART_FILES,dir=path.join(__dirname,'../dist/heist/img');
  const extra=['cover.webp','logo.png'];   // (used by the pages' CSS and HTML)
  const all=fs.readdirSync(dir).flatMap(f=>f==='av'?fs.readdirSync(path.join(dir,'av')).map(x=>'av/'+x):[f]);
  assert.deepEqual(all.sort(),[...new Set([...Object.values(files),...extra])].sort());
  for(let i=0;i<C.LOOKS;i++)assert.ok(files['thief-'+i]&&files[`thief-${i}-tint`],`look ${i}`);
});

test('levels: two right answers or robberies a level (faster, longer dash, +1 gem), robbed or hit loses one', () => {
  const g=started(2),a=P(g,'s0');assert.equal(a.lvl,1);
  g.levelUp('s0');assert.equal(a.lvl,1);g.levelUp('s0');assert.equal(a.lvl,2);assert.ok(g.fx.some(f=>f.k==='lvl'&&f.w==='2'));
  assert.ok(G.speed(0,2)>G.speed(0,1));
  g.levelUp('s0');g.levelUp('s0');assert.equal(a.lvl,3);assert.equal(G.dashLen(3),C.LVL.DASH);
  a.charges=1;g.input({k:'dash',id:'s0',x:a.x,y:a.y,dx:1,dy:0,t:g.ct});assert.equal(a.dash.T,C.LVL.DASH);
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.p.find(x=>x.id==='s0').lvl,3);assert.equal(s.p.find(x=>x.id==='s0').dash.T,C.LVL.DASH);
  run(g,600);g.levelUp('s0');g.levelUp('s0');assert.equal(a.lvl,4);g.levelUp('s0');g.levelUp('s0');assert.equal(a.lvl,4,'at most 4');
  const v=g.vaults.find(v=>v.tier===1);place(g,'s0',v.x,v.y+20);a.streak=0;g.input({k:'open',id:'s0',v:v.id});g.answer('s0',a.q,qs[a.q].answer);assert.equal(a.gain,1+C.LVL.GEM,'Lv4: +1 a vault');
  const b=place(g,'s1',600,337);b.lvl=3;b.bag=3;const c=place(g,'s0',520,337);c.charges=1;run(g,3000);
  g.input({k:'dash',id:'s0',x:520,y:337,dx:1,dy:0,t:g.ct});run(g,400);assert.equal(b.lvl,2,'robbed: one level down');
});

test('patrol guards: chase a thief with gems, cuff on touch; cuffed = untouchable until a right answer', () => {
  const g=started(2,3,true);const C=G.C;
  assert.ok(g.cops.length>=2);
  const c=g.cops[0];c.x=600;c.y=300;c.fx=1;c.fy=0;c.way=null;c.wayAt=0;
  const a=place(g,'s0',680,300);a.bag=3;const b=place(g,'s1',300,600);b.bag=0;
  for(let i=0;i<60&&!a.cuff;i++)g.tick(50);
  assert.equal(a.cuff,1,'caught when the guard touches');assert.equal(a.bag,3,'gems stay');
  b.x=a.x-20;b.y=a.y;b.charges=1;g.input({k:'dash',id:'s1',a:Math.PI});g.input({k:'dash',id:'s1',a:0});run(g,400);
  assert.equal(a.bag,3,'nobody can rob a cuffed thief');
  g.input({k:'move',id:'s0',dx:1,dy:0,x:a.x,y:a.y});const x0=a.x;run(g,300);assert.equal(a.x,x0,'cannot move while cuffed');
  wrong(g,'s0');assert.equal(a.cuff,1);assert.ok(a.cwait>g.ct);
  run(g,C.COP.WRONG+50);right(g,'s0');assert.equal(a.cuff,0,'a right answer frees');assert.ok(a.sh>g.ct);
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.ok(s.cp.length===g.cops.length&&s.cp[0].x!==undefined);
  assert.equal(s.p.find(x=>x.id==='s0').cuff,0);
});

test('dress-up looks: an 8-character code is kept, a bad one is not; robots get a random outfit', () => {
  const g=game();g.join('s0','A',{av:'f2314071'});g.join('s1','B',{av:'x9999999'});g.join('b1','R',{bot:true});
  assert.equal(P(g,'s0').av,'f2314071');assert.equal(typeof P(g,'s1').av,'number','not a code: an old look number');
  assert.match(P(g,'b1').av,/^[mf][0-4][0-7][0-3][0-9][0-2][0-9][0-3]$/);
  g.input({k:'av',id:'s0',av:'m0000003'});assert.equal(P(g,'s0').av,'m0000003');
  for(let i=0;i<50;i++)assert.equal(G.look(G.randomLook()).length,8);
  g.start();const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.p.find(x=>x.id==='s0').av,'m0000003');
});
