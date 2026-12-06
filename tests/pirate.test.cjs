// 海盗金库 PIRATE VAULT: the rules (engine.js), checked without a browser.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const G=require('../dist/pirate/engine.js');
const Q=require('../dist/quiz-import.js');
const {C}=G;

const qs=Array.from({length:10},(_,i)=>({no:i+1,text:`Q${i+1}`,type:'mc',options:['a','b','c','d'],answer:[1+(i%4)]}));
let clock=0;
function game(seed=7){const g=G.createGame({rng:G.rng(seed),check:Q.check,now:()=>clock});g.setQuestions(qs);return g;}
function run(g,ms,step=50){for(let t=0;t<ms&&g.ph!=='end';t+=step){g.tick(step);clock+=step;}}
function started(n=3,seed){const g=game(seed);for(let i=0;i<n;i++)g.join('s'+i,'S'+i);g.start();run(g,C.COUNT+10);assert.equal(g.ph,'play');return g;}
const P=(g,id)=>g.players.get(id);
const right=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:qs[p.q].answer});};
const wrong=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:[9]});};
// put a card in someone's box and open it
const give=(g,id,card,to='')=>{const p=P(g,id);p.bx++;p.box={id:p.bx,cards:[card],peek:-1};return g.input({k:'pick',id,b:p.bx,i:0,v:to});};

test('a right answer opens three chests (wood, gold, mystery); a wrong one waits 3 s and the question comes back', () => {
  const g=started();const p=P(g,'s0'),q0=p.q;
  assert.ok(right(g,'s0'));assert.equal(p.rk,1);assert.equal(p.box.cards.length,3);
  assert.deepEqual(p.box.cards.map(c=>c.t).sort(),['g','m','w']);
  assert.notEqual(p.q,q0,'the next question is ready');
  const q1=p.q;assert.ok(wrong(g,'s0'));assert.equal(p.rk,0);assert.equal(p.streak,0);assert.ok(p.wait>g.ct);
  assert.ok(!g.input({k:'ans',id:'s0',q:p.q,v:qs[p.q].answer}),'not before the wait is over');
  run(g,C.WRONG);assert.ok(p.queue.slice(0,4).includes(q1)||p.q===q1,'the wrong question comes back soon');
  assert.equal(g.input({k:'ans',id:'s0',q:p.q+1,v:[1]}),null,'only the question it was asked');
});

test('a streak of 3 gives a fourth chest, every fifth a crown; a corrected answer gets only two chests', () => {
  const g=started();const p=P(g,'s0');
  const kinds=[];for(let i=0;i<5;i++){right(g,'s0');kinds.push(p.box.cards.map(c=>c.t));}
  assert.equal(kinds[1].length,3);assert.equal(kinds[2].length,4);assert.ok(kinds[4].includes('c'),'crown on the 5th');
  for(const c of kinds[4].filter(t=>t==='c'))assert.ok(['c'].includes(c));
  // a corrected answer
  const g2=started(2,3),r=P(g2,'s0'),q=r.q;wrong(g2,'s0');run(g2,C.WRONG+10);
  while(r.q!==q){right(g2,'s0');}
  right(g2,'s0');assert.equal(r.box.cards.length,2);assert.ok(r.box.cards.every(c=>'wgm'.includes(c.t)));
  // every crown card is good
  const rnd=G.rng(5);for(let i=0;i<200;i++){const c=G.roll('c',20,rnd,false);assert.ok(G.cardGain(c,0,20,false)>0);}
  // wood, gold and mystery hold the same things with the same chances (only the look differs)
  const count=t=>{const r=G.rng(11),n={};for(let i=0;i<6000;i++){const c=G.roll(t,20,r,false);const k=c.k+(c.k==='lose'?c.n:c.k==='add'?(c.n>=160?'+':'-'):'');n[k]=(n[k]||0)+1;}return n;};
  const W=count('w'),Gd=count('g'),M=count('m');assert.deepEqual(Object.keys(W).sort(),Object.keys(M).sort());
  for(const k of Object.keys(W)){assert.equal(W[k],Gd[k],k);assert.equal(W[k],M[k],k);}
  assert.equal(G.POOL.reduce((a,[w])=>a+w,0),100);
  assert.ok(W.steal>0&&W.swap>0&&W.mul>0&&W['lose0.2']>0,'any chest can steal, swap, double or lose');
  assert.ok(!Object.keys(W).some(k=>k.startsWith('lose')&&Number(k.slice(4))>0.2),'never loses more than 20 %');
});

test('cards: gold, ×2, losses, the safe and golden time', () => {
  const g=started();const p=P(g,'s0');
  give(g,'s0',{t:'w',k:'add',n:40});assert.equal(p.gold,40);
  give(g,'s0',{t:'g',k:'mul',n:40});assert.equal(p.gold,80);
  give(g,'s0',{t:'g',k:'lose',n:0.25});assert.equal(p.gold,60);
  give(g,'s0',{t:'m',k:'safe'});assert.equal(p.safe,30);assert.equal(p.gold,30);assert.equal(g.score(p),60);
  give(g,'s0',{t:'g',k:'lose',n:0.5});assert.equal(p.gold,15);assert.equal(p.safe,30,'the safe is safe');
  g.ev={k:'gold',t0:g.ct-1,t1:g.ct+5000,n:0,got:0,help:new Map(),done:false};
  give(g,'s0',{t:'w',k:'add',n:20});assert.equal(p.gold,55,'golden time doubles a gain');
  assert.ok(!g.input({k:'pick',id:'s0',b:p.bx,i:0}),'a chest opens once');
});

const solve=d=>G.miniGame(d.g,d.s,d.h).ans;
test('stealing: the victim gets a little game — won blocks it, lost or too slow lets it through; revenge takes twice back', () => {
  const g=started(3);const a=P(g,'s0'),v=P(g,'s1');v.gold=1000;a.gold=100;
  give(g,'s0',{t:'m',k:'steal'},'s1');
  assert.ok(v.def,'the victim plays');assert.ok(G.MINI_KINDS.includes(v.def.g));assert.equal(v.gold,1000,'nothing taken yet');
  assert.ok(!g.canHit('s2','s1'),'nobody else can attack meanwhile');
  g.input({k:'def',id:'s1',d:v.def.id,v:solve(v.def)});
  assert.equal(v.def,null);assert.equal(v.gold,1000);assert.equal(v.blocks,1);assert.ok(g.fx.some(f=>f.k==='block'));
  // the same pirate can't try again at once; someone else can after the victim's short protection
  assert.ok(!g.canHit('s0','s1'));run(g,C.DEF.AFTER+10);assert.ok(g.canHit('s2','s1'));
  // too slow: it goes through (20 %, 30 % from the leader)
  const lead=g.leader==='s1';give(g,'s2',{t:'m',k:'steal'},'s1');run(g,v.def.t1-g.ct+60);
  const n=Math.floor(1000*(lead?C.BOUNTY:C.STEAL));assert.equal(v.gold,1000-n);assert.equal(P(g,'s2').gold,n);
  assert.ok(v.rev&&v.rev.by==='s2'&&v.rev.n===n);
  g.input({k:'rev',id:'s1'});assert.equal(v.gold,1000-n+Math.min(n,n*2));assert.equal(P(g,'s2').gold,0);assert.equal(v.rev,null);
  assert.ok(!g.input({k:'rev',id:'s1'}),'revenge once');
});

test('swapping, traps and the last 30 s without swaps', () => {
  const g=started(3);const a=P(g,'s0'),v=P(g,'s1');a.gold=50;v.gold=900;
  give(g,'s0',{t:'m',k:'swap'},'s1');g.input({k:'def',id:'s1',d:v.def.id,v:[9]});
  assert.equal(a.gold,900);assert.equal(v.gold,50);
  // a trap: the attacker is robbed instead, no question
  const t=P(g,'s2');t.trap=true;give(g,'s0',{t:'m',k:'steal'},'s2');
  assert.equal(t.def,null);assert.equal(t.trap,false);assert.equal(a.gold,900-Math.floor(900*C.TRAP));
  // the last 30 s: a swap card steals
  g.ct=G.lenMs(g.len)-C.NOSWAP+10;run(g,50);
  P(g,'s1').gold=0;P(g,'s1').shield=0;P(g,'s1').pairs.clear();a.pairs.clear();v.shield=0;
  const before=a.gold;give(g,'s1',{t:'m',k:'swap'},'s0');run(g,a.def.t1-g.ct+60);
  assert.equal(P(g,'s1').gold,Math.floor(before*C.STEAL)+0||Math.floor(before*C.BOUNTY),'stole instead of swapping');
});

test('a swap is only with someone richer: the richest, or picking a poorer one, steals instead', () => {
  const g=started(3);const a=P(g,'s0'),b=P(g,'s1'),c=P(g,'s2');
  const lose=id=>{const v=P(g,id);run(g,v.def.t1-g.ct+60);};   // the victim doesn't play the little game
  // the richest in hand: a swap card steals
  a.gold=1000;b.gold=400;c.gold=100;give(g,'s0',{t:'m',k:'swap'},'s1');assert.equal(b.def.k,'steal');lose('s1');
  assert.ok(a.gold>1000&&b.gold<400,'stole, not swapped');
  // someone richer exists but the phone picked a poorer one: a steal on that one
  a.pairs.clear();b.shield=c.shield=0;a.gold=300;b.gold=900;c.gold=100;give(g,'s0',{t:'m',k:'swap'},'s2');assert.equal(c.def.k,'steal');lose('s2');
  // richer when picked, poorer by the time the little game is lost: a steal
  a.pairs.clear();b.shield=c.shield=0;a.gold=300;b.gold=900;give(g,'s0',{t:'m',k:'swap'},'s1');assert.equal(b.def.k,'swap');
  b.gold=200;lose('s1');assert.ok(a.gold>300&&a.gold<500,'no swap with someone poorer');
  // the phone already showed it as a steal
  a.pairs.clear();b.shield=0;a.gold=100;b.gold=900;const p=a;p.bx++;p.box={id:p.bx,cards:[{t:'m',k:'swap'}],peek:-1};
  g.input({k:'pick',id:'s0',b:p.bx,i:0,v:'s1',as:'steal'});assert.equal(b.def.k,'steal');
});

test('events: the giant chest pays everyone who helped', () => {
  const g=started(8);
  g.ev={k:'giant',t0:g.ct,t1:g.ct+C.EVENT.GIANT.T,n:3,got:0,help:new Map(),done:false};
  right(g,'s0');right(g,'s0');right(g,'s1');
  assert.ok(g.ev.done);assert.ok(g.fx.some(f=>f.k==='giant'));
  // each phone finds its own share in the fx (ids hold ':')
  const gf=g.fx.find(f=>f.k==='giant'),sh=gf.w.split('|')[1].split(';').map(x=>/^(.*)~(\d+)~(\d+)$/.exec(x));
  assert.deepEqual(sh.map(m=>[m[1],Number(m[2])]).sort(),[['s0',2],['s1',1]]);
  const u=G.unit(g.ct);assert.equal(P(g,'s0').gold,2*C.EVENT.GIANT.PAY*u);assert.equal(P(g,'s1').gold,C.EVENT.GIANT.PAY*u);
  g.ev=null;
  // events come on their own about every minute, none at the very end
  const h=started(6,9);const seen=new Set();for(let t=0;t<G.lenMs(h.len)-1000&&h.ph==='play';t+=100){run(h,100);if(h.ev)seen.add(h.ev.k);}
  assert.ok(seen.size>=2,'several kinds');
});

test('the last 60 s are hidden; the end ranks by gold + safe with awards; robots play a whole game', () => {
  const g=game(11);for(let i=0;i<12;i++)g.join('b'+i,'B'+i,{bot:true});g.join('s0','Me');g.len=4;g.start();
  run(g,C.COUNT+10);run(g,G.lenMs(4)-C.HIDE+100);assert.ok(G.hidden(g.ct,g.len));assert.ok(g.fx.some(f=>f.k==='hide'));
  run(g,C.HIDE+500);assert.equal(g.ph,'end');
  const e=g.end;assert.equal(e.outcome,'time');
  for(let i=1;i<e.players.length;i++)assert.ok(e.players[i-1].score>=e.players[i].score);
  assert.ok(e.tally.right>40,'robots answered');assert.ok(e.tally.steals+e.tally.blocks+e.tally.swaps>0,'robots attacked');
  const me=e.players.find(p=>p.id==='s0');assert.equal(me.right,0);
  const tsv=G.resultTable(e);assert.ok(tsv.startsWith('名字'));assert.equal(tsv.trim().split('\n').length,2,'robots are left out');
  // the snapshot round trip
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.ph,'end');assert.equal(s.end.r.length,13);
});

test('snapshots: chests travel closed but rolled; budget for 40 phones', () => {
  const g=started(3);right(g,'s0');
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot()))),m=s.p.find(p=>p.id==='s0');
  assert.equal(m.box.cards.length,3);assert.equal(m.rs,1);assert.equal(m.rk,1);
  assert.ok(!JSON.stringify(g.snapshot()).includes('"answer"'),'no answers in a snapshot');
  const [min,every]=G.snapGaps(40,24);assert.ok((41*1000/every)+24<=100,'40 phones stay under the cloud limit');assert.ok(min>=150);
});

test('the pages: the student page loads the guard, the deploy stamps both pages, the QR code is there', () => {
  const dist=path.join(__dirname,'../dist');
  for(const f of ['index.html','host.html']){const h=fs.readFileSync(path.join(dist,'pirate',f),'utf8');assert.ok(h.includes('name="pirate-version" content="__V__"'));
    for(const s of h.matchAll(/src="\.\/([a-z]+\.js)\?v=__V__"/g))assert.ok(fs.existsSync(path.join(dist,'pirate',s[1])),s[1]);}
  assert.ok(fs.existsSync(path.join(dist,'assets/lumi-pirate-qr.png')));
  const wf=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8');assert.ok(wf.includes('dist/pirate/host.html'));
});

test('a phone message names the teacher page as "to", so the victim travels as "v"', () => {
  const g=started(3);const v=P(g,'s1');v.gold=500;const a=P(g,'s0');a.bx++;a.box={id:a.bx,cards:[{t:'m',k:'steal'}],peek:-1};
  g.input({k:'pick',id:'s0',b:a.bx,i:0,v:'s1',to:'hostpage'});
  assert.ok(v.def&&v.def.by==='s0','the attack reached the right student');
});

test('the four little games: the same seed gives the same game, only the right answer blocks, the leader gets a harder one', () => {
  for(const k of G.MINI_KINDS){const a=G.miniGame(k,123,false),b=G.miniGame(k,123,false),h=G.miniGame(k,123,true);
    assert.deepEqual(a,b);assert.ok(a.T>=3000&&a.T<=6000,k+' takes a few seconds');
    assert.ok(G.miniCheck(k,123,false,a.ans),k+' right');assert.ok(!G.miniCheck(k,123,false,null),k+' nothing');
    if(Array.isArray(a.ans)){assert.ok(h.ans.length>a.ans.length,k+' hard is longer');const w=a.ans.slice();w[0]=(w[0]+1)%(k==='swipe'?4:10);assert.ok(!G.miniCheck(k,123,false,w));}
    else{assert.ok(h.n>a.n&&Math.abs(h.d)<Math.abs(a.d),'odd: more chests, closer colour');assert.ok(!G.miniCheck(k,123,false,(a.ans+1)%a.n));}}
  const o=G.miniGame('order',9,false);assert.equal(new Set(o.cells).size,o.cells.length,'coins on different cells');
  // the leader gets the hard one; a victim never gets the same game twice in a row
  const g=started(3);const a=P(g,'s0'),v=P(g,'s1');v.gold=900;run(g,100);assert.equal(g.leader,'s1');
  let last='';for(let i=0;i<6;i++){a.pairs.clear();v.shield=0;give(g,'s0',{t:'m',k:'steal'},'s1');assert.ok(v.def.h,'harder for the leader');
    assert.notEqual(v.def.g,last);last=v.def.g;g.input({k:'def',id:'s1',d:v.def.id,v:solve(v.def)});v.gold=900;run(g,100);}
  // the phone sees the game in the snapshot
  a.pairs.clear();v.shield=0;give(g,'s0',{t:'m',k:'steal'},'s1');
  const m=G.unpack(JSON.parse(JSON.stringify(g.snapshot()))).p.find(p=>p.id==='s1');
  assert.deepEqual([m.def.g,m.def.s,m.def.h],[v.def.g,v.def.s,true]);
});

test('events take turns: every game length shows all three, the teacher can call one', () => {
  for(const len of [4,5,6,7,8,10])for(const seed of [1,2,3,4,5]){
    const g=game(seed);g.len=len;for(let i=0;i<3;i++)g.join('s'+i,'S'+i);g.start();run(g,C.COUNT+10);
    const seen=new Set();for(let t=0;t<G.lenMs(len)&&g.ph==='play';t+=100){run(g,100);if(g.ev)seen.add(g.ev.k);}
    assert.equal(seen.size,3,`len ${len} seed ${seed}: ${[...seen]}`);}
  const g=started(4);assert.ok(g.startEvent('gold'));assert.equal(g.startEvent('tax'),false,'not while another event runs');
  const host=fs.readFileSync(path.join(__dirname,'../dist/pirate/host.html'),'utf8');for(const k of ['tax','giant','gold'])assert.ok(host.includes(`data-ev="${k}"`),k);
});

test('章鱼来袭: every pirate is held by 3 arms, a right answer cuts one; all cut beats it, time up eats 5% an arm', () => {
  const K=C.EVENT.KRAKEN;
  // beaten: everyone cuts their 3 arms
  let g=started(3);g.startEvent('tax');run(g,C.EVENT.WARN+50);assert.equal(g.ev.n,9);assert.equal(g.snapshot().p[0][25],3);
  const u=G.unit(g.ct);for(const id of ['s0','s1','s2'])for(let i=0;i<3;i++)right(g,id);
  assert.ok(g.ev.done);const f=g.fx.find(x=>x.k==='kraken');assert.equal(f.by,'win');
  assert.equal(P(g,'s0').gold,3*K.PAY*u+K.WIN*u);assert.equal(g.fx.filter(x=>x.k==='chop').length,9);
  right(g,'s0');assert.equal(g.fx.filter(x=>x.k==='chop').length,9,'no more arms after the end');
  // time up: s0 free, s1 one arm left, s2 all three
  g=started(3,5);[...g.players.values()].forEach(p=>{p.gold=1000;});g.startEvent('tax');run(g,C.EVENT.WARN+50);
  for(let i=0;i<3;i++)right(g,'s0');for(let i=0;i<2;i++)right(g,'s1');
  const g0=P(g,'s0').gold,g1=P(g,'s1').gold;run(g,K.T+100);
  const k=g.fx.find(x=>x.k==='kraken');assert.equal(k.by,'lose');
  const eat1=Math.floor(g1*K.EAT),eat2=Math.floor(1000*K.EAT*3);assert.equal(P(g,'s1').gold,g1-eat1);assert.equal(P(g,'s2').gold,1000-eat2);
  assert.equal(P(g,'s0').gold,g0+eat1+eat2,'the one who cut free gets what was eaten');
  run(g,K.OUT+100);assert.equal(g.ev,null);
  // held: a right answer gives no chest (straight on); free: a chest, and an arm cut off whoever is held the most
  g=started(3,7);g.startEvent('tax');run(g,C.EVENT.WARN+50);
  right(g,'s0');assert.equal(P(g,'s0').box,null,'held: no chest');right(g,'s0');right(g,'s0');
  right(g,'s1');right(g,'s0');assert.ok(P(g,'s0').box,'free: a chest as usual');
  const help=g.fx.filter(x=>x.k==='chop').pop();assert.equal(help.by,'s2','cut off the one held the most');assert.equal(help.w.split('|')[4],'s0');
  assert.equal(g.snapshot().p.find(r=>r[0]==='s2')[25],2);
  // the phones' code: the shaking card, the war drums, the new sounds
  const dir=path.join(__dirname,'../dist/pirate');
  const pl=fs.readFileSync(path.join(dir,'player.js'),'utf8'),css=fs.readFileSync(path.join(dir,'pirate.css'),'utf8');
  assert.ok(pl.includes('krakenHold')&&pl.includes('kr-held')&&css.includes('@keyframes qshake'));
  require(path.join(dir,'audio.js'));for(const k of ['chop','krwin','kreat','roar'])assert.ok(globalThis.PirateAudio.names.includes(k),k);
  assert.equal(typeof globalThis.PirateAudio.battle,'function');
  for(const k of ['roar','chop','krwin','kreat','battle'])assert.equal(globalThis.PirateAudio.FILES[k].length,2,'Codex files for '+k);
  const sc=fs.readFileSync(path.join(dir,'scenes.js'),'utf8');for(let i=1;i<=8;i++)assert.ok(sc.includes(`'tentacle-${i}'`)&&fs.existsSync(path.join(dir,'img',`tentacle-${i}.png`)),'tentacle '+i);
});

test('the events\' big scenes: both pages load scenes.js, it has every scene, the new sounds exist, the teacher can start an event', () => {
  const dir=path.join(__dirname,'../dist/pirate');
  for(const f of ['index.html','host.html'])assert.ok(fs.readFileSync(path.join(dir,f),'utf8').includes('./scenes.js?v=__V__'),f);
  const s=fs.readFileSync(path.join(dir,'scenes.js'),'utf8');
  for(const k of ['krakenIn','krakenGrab','krakenOut','giantRise','giantOpen','giantSink','gold','fog','clear'])assert.ok(s.includes(k),k);
  require(path.join(dir,'audio.js'));for(const k of ['kraken','squeeze','rise','splash','thunder'])assert.ok(globalThis.PirateAudio.versions(k)>=2,k);
  const css=fs.readFileSync(path.join(dir,'pirate.css'),'utf8');assert.equal((css.match(/@keyframes blink\b/g)||[]).length,1,'one blink animation (the clock and live dot use it)');
  const g=started(4);g.startEvent('tax');assert.equal(g.ev&&g.ev.k,'tax');
});

test('sound: every effect the game asks for exists, PICK points at a real version, the listening page is deployed', () => {
  const dir=path.join(__dirname,'../dist/pirate');require(path.join(dir,'audio.js'));const PA=globalThis.PirateAudio;
  const code=['engine.js','host.js','player.js','scenes.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
  const used=new Set([...code.matchAll(/sfx\.([a-z]+)\(/g)].map(m=>m[1]).filter(k=>k!=='unlock'));
  for(const k of ['kraken','squeeze','rise','splash','thunder','tick','tock','win','reveal','end','big','coin'])used.add(k);
  for(const k of used)assert.ok(PA.versions(k)>=1,'missing sound '+k);
  for(const [k,v] of Object.entries(PA.PICK))assert.ok(v<PA.versions(k),k+' pick '+v);
  assert.ok(PA.versions('music')>=2,'two music styles');
  for(const fs_ of Object.values(PA.FILES))for(const f of fs_)assert.ok(fs.existsSync(path.join(dir,'sound',f+'.mp3')),'sound file '+f);
  const sc=fs.readFileSync(path.join(dir,'scenes.js'),'utf8').match(/for\(const n of (\[[^\]]+\])/);assert.ok(sc,'scenes picture list');
  for(const n of JSON.parse(sc[1].replace(/'/g,'"')))assert.ok(fs.existsSync(path.join(dir,'img',n+'.png')),'scene picture '+n);
  assert.ok(fs.readFileSync(path.join(dir,'sound.html'),'utf8').includes('./audio.js?v=__V__'));
  assert.ok(fs.readFileSync(path.join(dir,'host.html'),'utf8').includes('./sound.html'));
  assert.ok(fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8').includes('dist/pirate/sound.html'));
});
