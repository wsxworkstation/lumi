// 地板是岩浆 · 闯关 (level mode): dist/lava/levels.js with the referee of engine.js
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../dist/lava/engine.js');
const V=require('../dist/lava/levels.js');
const Q=require('../dist/quiz-import.js');
const {N}=V;
const qs=Array.from({length:8},(_,i)=>({no:i+1,text:`Q${i+1}`,type:'mc',options:['a','b','c','d'],answer:[1+(i%4)]}));
const P=(g,id)=>g.players.get(id);
function run(g,ms,step=50){for(let t=0;t<ms&&g.ph!=='end';t+=step)g.tick(step);}
// the door after a wave: opened by the teacher
const door=g=>{if(g.L?.gate){g.reveal();run(g,V.READY+60);}};
const PLANS=[['easy',[2,5,6]],['medium',[4,3,8]],['hard',[7,9,10]],['medium',[11,12,13]]];
function at(lv,n=4,seed=7,bots=false,list=qs){const g=G.createGame({rng:G.rng(seed),check:Q.check,now:()=>0});g.setQuestions(list);g.mode='level';
  const [df,plan]=PLANS.find(([,a])=>a.includes(lv)),k=plan.indexOf(lv);g.diff=df;g.plan=plan;   // (a fixed three instead of the draw)
  for(let i=0;i<n;i++)g.join('s'+i,'S'+i,{bot:bots});g.start();for(let i=0;i<k;i++){g.skip();run(g,900);door0(g);}assert.equal(g.L.k,k+1);return g;}
const door0=g=>{if(g.L?.gate)g.reveal();};   // (before a level: its own countdown follows)
const live=(...a)=>{const g=at(...a);run(g,V.INTRO+20);assert.equal(g.L.st,'go');return g;};
let seq=0;
const mv=(g,id,h,o={})=>{const p=P(g,id);return g.input({k:'mv',id,s:++seq,x:p.x,y:p.y,dx:0,dy:0,t:g.ct,pn:p.pn,L:g.L.id,w:g.L.w,h,a:0,...o});};
const bn=(g,id)=>{const p=P(g,id);p.prot=0;return g.input({k:'bn',id,L:g.L.id,t:g.ct,x:p.x,y:p.y,pn:p.pn});};
const right=(g,id)=>{const p=P(g,id);return g.input({k:'ans',id,q:p.q,v:qs[p.q].answer});};
const blues=(g,tm)=>[...V.layout(g.L).blue].map((b,i)=>b&&(!tm||b===tm)&&!V.has(g.L.got,i)?i:-1).filter(i=>i>=0);

test('floors: every blue tile can be reached without stepping on red or on another colour', () => {
  for(const lv of [2,3,5,7,9,10,12])for(let seed=1;seed<=25;seed++)for(const n of [1,8,30]){
    const L={seed,lv,w:seed%3,n,ez:0,tms:lv===5?4:0},{blue,red}=V.layout(L);
    assert.ok(blue.some(Boolean),`level ${lv} has targets`);for(let i=0;i<N;i++)assert.ok(!(blue[i]&&red[i]));
    if(lv!==2&&lv!==5)continue;
    const open=i=>lv===2?!red[i]:!blue[i],s=[...Array(N).keys()].find(open),seen=new Set([s]),q=[s];
    while(q.length)for(const j of V.near(q.pop()))if(open(j)&&!seen.has(j)){seen.add(j);q.push(j);}
    for(let i=0;i<N;i++)if(blue[i])assert.ok(seen.has(i)||V.near(i).some(j=>seen.has(j)),`level ${lv} seed ${seed} tile ${i}`);}
});

test('stepping out the blue tiles: each counts once; the last one brings the next wave, then the level is won and the next begins', () => {
  const g=live(2,2);const all=blues(g);assert.ok(!V.layout(g.L).red.some(Boolean),'the first wave has no red');assert.ok(V.layout(g.L,1).red.some(Boolean));
  mv(g,'s0',[all[0]]);mv(g,'s1',[all[0]]);assert.equal(P(g,'s0').score,1);assert.equal(P(g,'s1').score,0,'only the first');
  mv(g,'s0',[all[1]],{w:9});assert.ok(!V.has(g.L.got,all[1]),'a message from another wave is ignored');
  mv(g,'s0',[-1,999,'x',1.5]);
  for(let w=0;w<g.L.nw;w++){assert.equal(g.L.w,w);const b=blues(g);for(let k=0;k<b.length;k+=40)mv(g,'s0',b.slice(k,k+40));door(g);}
  assert.equal(g.L.st,'win');assert.deepEqual(g.won,[1]);
  run(g,V.AFTER+60);assert.equal(g.L.lv,5);assert.equal(g.L.k,2);assert.equal(g.L.st,'intro');assert.ok(g.L.gate,'a question before the next level');
});

test('burned: one heart, once; a right answer brings you back protected; a repeated message costs nothing more', () => {
  const g=live(2,3),hp=g.L.hp;assert.ok(bn(g,'s0'));assert.equal(g.L.hp,hp-1);assert.equal(P(g,'s0').out,1);
  assert.ok(!bn(g,'s0'));assert.equal(g.L.hp,hp-1);
  mv(g,'s0',[blues(g)[0]]);   // (tiles from before the burn still count)
  const p=P(g,'s0');g.input({k:'ans',id:'s0',q:p.q,v:[9]});assert.equal(p.out,1);assert.ok(!right(g,'s0'),'wait 3 s');
  run(g,G.C.WRONG+60);assert.ok(right(g,'s0'));assert.equal(p.out,0);assert.ok(p.prot>g.ct);
  assert.ok(!g.input({k:'bn',id:'s0',L:g.L.id,t:g.ct,x:p.x,y:p.y,pn:p.pn}),'protected');assert.equal(g.L.hp,hp-1);
});

test('answering without being burned gives the class a heart, up to the most it can hold', () => {
  const g=live(2,2);P(g,'s0').score=0;const hp=g.L.hp;assert.ok(right(g,'s0'));assert.equal(g.L.hp,hp+1);
  g.L.hp=g.L.cap;assert.ok(!right(g,'s1'));
});

test('hearts gone or time up: the same level again, easier', () => {
  const g=live(3,2);g.L.hp=1;const cap=g.L.cap;bn(g,'s0');assert.equal(g.L.st,'fail');run(g,V.AFTER+60);
  assert.equal(g.L.lv,3);assert.equal(g.L.ez,1);assert.ok(g.L.cap>=cap);assert.equal(P(g,'s0').out,0);assert.deepEqual(g.won,[]);
  run(g,V.INTRO+100);run(g,g.L.tE-g.ct+100);assert.equal(g.L.st,'fail');assert.ok(g.L.late);
});

test('level 3: a wall of lava always leaves a gap; warnings come before the heat', () => {
  const g=live(3,8);const L=g.L;let hot=0;
  for(let t=L.t0;t<L.t0+60000;t+=100){const h=V.heat(L,t);let n=0;for(const v of h)if(v===2)n++;if(n)hot++;assert.ok(n<=26);
    if(t%500===0&&n){const h0=Uint8Array.from(h);const before=V.heat(L,t-400);for(let i=0;i<N;i++)if(h0[i]===2)assert.ok(before[i]>=1,'warned');}}
  assert.ok(hot>200);
});

test('level 4: off the way is deadly though it looks dark; enough of the class across ends the wave', () => {
  const g=live(4,4),L=g.L,{path,goal,blue}=V.layout(L);
  for(let k=1;k<path.length;k++)assert.ok(V.near(path[k]).includes(path[k-1]),'one step apart');
  const off=[...Array(N).keys()].find(i=>!blue[i]&&V.col(i)>0&&V.col(i)<15);
  assert.ok(V.danger(L,g.ct,V.cx(off),V.cy(off),1));assert.ok(!V.danger(L,g.ct,V.cx(path[3]),V.cy(path[3]),1));
  for(const id of ['s0','s1','s2']){mv(g,id,[],{x:V.cx(goal),y:V.cy(goal)});g.tick(50);}
  assert.equal(L.w,1);assert.equal(P(g,'s0').score,3);assert.ok(L.gate);
});

test('level 5: only your own colour; a colour whose players all left is taken over', () => {
  const g=live(5,4),L=g.L;assert.equal(L.tms,2);const a=P(g,'s0'),other=blues(g,3-a.tm)[0];
  mv(g,'s0',[other]);assert.ok(!V.has(L.got,other));
  assert.ok(V.danger(L,L.wt+800,V.cx(other),V.cy(other),a.tm));assert.ok(!V.danger(L,L.wt+800,V.cx(other),V.cy(other),3-a.tm));
  for(const p of [...g.players.values()])if(p.tm!==a.tm)g.input({k:'bye',id:p.id});g.tick(50);
  assert.ok([...g.players.values()].some(p=>!p.away&&p.tm===3-a.tm));
});

test('level 6: when the call ends, everything burns except the called colour', () => {
  const g=live(6,4),L=g.L,o=V.isle(L,L.t0+600),{z,call}=V.isles(L,o.k),h=V.heat(L,o.hot+50);
  for(let i=0;i<N;i++)assert.equal(h[i]===2,z[i]!==call);
  for(let k=0;k<4;k++){run(g,20000);door(g);}run(g,30000);assert.ok(L.st==='win'||g.ph==='end');
});

test('level 8: no time limit; revealed when all stand still, or by the teacher; mostly wrong costs hearts', () => {
  const g=live(8,4),L=g.L;run(g,120000);assert.equal(L.st,'go','waits');assert.equal(L.qt,0);
  const stand=z=>{const k=L.q[1],i=[...Array(N).keys()].find(i=>V.zoneOf(i,k)===z);for(const p of g.players.values())mv(g,p.id,[],{x:V.cx(i),y:V.cy(i)});};
  stand(qs[L.q[0]].answer[0]);run(g,1700);assert.ok(L.qt>0,'counting down');const hp=L.hp;run(g,3200);assert.equal(L.an,qs[L.q[0]].answer[0]);assert.equal(L.hp,hp);
  run(g,3800);assert.equal(L.an,0,'next question');stand(qs[L.q[0]].answer[0]%4+1);g.reveal();run(g,3200);assert.ok(L.hp<hp);
  const none=at(8,2,7,false,[{no:1,text:'q',type:'fill',options:[],answer:[],accept:['1']}]);assert.equal(none.L.lv,7,'no multiple choice: lasers instead');assert.equal(none.L.k,3);
});

test('level 9: the snake moves one tile at a time and phones know its way at least 2 s ahead', () => {
  const g=live(9,3);run(g,9000);for(const s of g.L.sn){for(let k=1;k<s.c.length;k++)assert.ok(V.near(s.c[k]).includes(s.c[k-1]));
    assert.ok(s.t0+(s.c.length-1)*s.ms-g.ct>2000);assert.ok(s.c.length<40);}
});

test('level 10: each tile hurts the giant; beating it ends the game', () => {
  const g=live(10,1);const hp=g.L.b[0];mv(g,'s0',[blues(g)[0]]);assert.equal(g.L.b[0],hp-1);
  let guard=0;while(g.L.st==='go'&&guard++<60){door(g);mv(g,'s0',blues(g).slice(0,40));}
  assert.equal(g.L.st,'win');run(g,V.AFTER+100);assert.equal(g.ph,'end');assert.equal(g.end.outcome,'clear');assert.equal(g.end.cleared,1,'the skipped ones do not count');assert.deepEqual(g.end.won,[3]);assert.equal(g.end.df,'hard');
  assert.match(G.resultTable(g.end),/踩灭格子/);
});

test('every game draws three levels of the difficulty, the ones shown least first; hard always ends with the giant; more hearts on easy', () => {
  for(const [d,D] of Object.entries(V.DIFFS).filter(([,D])=>D.lvs.length)){for(const l of D.lvs)assert.ok(V.LEVELS[l].name);
    const g=G.createGame({rng:G.rng(3),check:Q.check,now:()=>0});g.setQuestions(qs);g.mode='level';g.diff=d;g.join('a','A');const met=new Set();
    for(let k=0;k<4;k++){g.start();run(g,3200);assert.equal(new Set(g.lvs).size,3);if(D.last)assert.equal(g.lvs[2],D.last);g.lvs.forEach(l=>met.add(l));
      if(!k)assert.ok(g.lvs.some(l=>l>10),'a new level in the first game');g.stop();g.toLobby();}
    for(const l of D.lvs)assert.ok(met.has(l),`${d}: ${l} came up`);}
  for(const n of [1,10,30])assert.ok(V.heartsFor(n,0,'easy')>V.heartsFor(n,0,'medium')&&V.heartsFor(n,0,'medium')>V.heartsFor(n,0,'hard'));
});

test('the phone sees the same danger as the teacher’s computer', () => {
  const g=live(9,6,3,true);for(let k=0;k<40&&g.ph==='play';k++){run(g,200);const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));
    assert.deepEqual([...V.heat({...s.L,id:-1},s.ct)],[...V.heat(g.L,Math.round(g.ct))]);}
});

test('robots get through level after level; 30 players’ snapshots stay small', () => {
  const g=at(2,10,5,true);run(g,400000);assert.equal(g.end?.outcome,'clear');assert.equal(g.end.cleared,3);
  const big=live(9,30,2);run(big,5000);const n=JSON.stringify(big.snapshot()).length;assert.ok(n<9000,'snapshot '+n);
});

test('late joiners get in at once; skip and stop work; 抢分 is untouched', () => {
  const g=live(2,2);g.join('new','New');assert.equal(P(g,'new').out,0);assert.ok(P(g,'new').prot>g.ct);
  g.skip();run(g,1000);assert.equal(g.L.lv,5);assert.deepEqual(g.won,[],'skipping is not clearing');
  g.stop();assert.equal(g.ph,'end');g.toLobby();g.mode='score';g.start();assert.equal(g.ph,'count');assert.equal(g.L,null);
});

test('a phone that reloaded its page (its message numbers start again) can walk and step at once', () => {
  const g=live(2,2),id='s0';for(let k=0;k<9;k++)mv(g,id,[]);g.join(id,'S0',{dev:'d'});const b=blues(g)[0],p=P(g,id);
  g.input({k:'mv',id,s:1,x:V.cx(b),y:V.cy(b),dx:1,dy:0,t:g.ct,pn:p.pn,L:g.L.id,w:g.L.w,h:[b],a:0});assert.ok(V.has(g.L.got,b));assert.equal(p.x,V.cx(b));
});

test('level 11: there is always a way up; the lava climbs from below; a right answer adds a stone; too few up → the climb again', () => {
  for(let seed=1;seed<=40;seed++)for(const n of [1,12,30])for(let w=0;w<5;w++){const L={seed,lv:11,w,n,ez:0,df:'medium',wt:0},{open}=V.layout(L),q=[];
    for(let c=0;c<16;c++)q.push(c+8*16);const from=new Set(q);while(q.length)for(const j of V.near(q.pop()))if(open[j]&&!from.has(j)){from.add(j);q.push(j);}
    assert.ok([...from].some(i=>V.row(i)===0),`seed ${seed}`);for(let r=8;r>1;r--)assert.ok(V.rowAt(L,r-1)>V.rowAt(L,r));}
  const g=live(11,4),L=g.L;run(g,300);const x=L.xs.length;assert.ok(right(g,'s0'),'may answer without being burned, hearts full or not');assert.equal(L.xs.length,x+1);
  assert.equal(V.heat(L,V.rowAt(L,8)+10)[8*16],2);assert.ok(V.heat(L,V.rowAt(L,8)-10)[8*16]<2);
  for(const p of g.players.values())p.prot=1e9;run(g,V.rowAt(L,1)-g.ct+1700);assert.equal(L.redo,1);assert.equal(L.w,0);assert.equal(L.xs.length,0);run(g,1400);
  for(const id of ['s0','s1','s2']){mv(g,id,[],{x:V.cx(5),y:V.cy(5)});}g.tick(50);assert.equal(L.w,1);
});

test('level 12: open eye: moving burns, standing does not, and there is a warning and a moment of grace first', () => {
  const g=live(12,4),L=g.L;let t=L.t0,o;for(;;t+=20){o=V.eye(L,t);if(o.st==='open')break;}
  assert.equal(V.eye(L,o.at-10).st,'wake');assert.ok(!V.danger(L,o.at+100,V.cx(0),V.cy(0),1,true),'grace');
  assert.ok(V.danger(L,o.at+700,V.cx(0),V.cy(0),1,true));assert.ok(!V.danger(L,o.at+700,V.cx(0),V.cy(0),1,false));
  assert.ok(!V.danger(L,o.until+20,V.cx(0),V.cy(0),1,true),'shut again');
});

test('level 13: enough people on the switches at the same time open the next set; in a big class two share one; leavers never block it', () => {
  assert.deepEqual(V.needs({m:3}),[1,1,1]);assert.equal(V.needs({m:18}).reduce((a,b)=>a+b),18);
  const g=live(13,5),L=g.L;run(g,1500);assert.equal(L.m,3);const {sw}=V.layout(L),on=k=>mv(g,'s'+k,[],{x:V.cx(sw[k]),y:V.cy(sw[k])});
  on(0);on(1);run(g,1200);assert.equal(L.w,0);assert.deepEqual(L.pr,[2,3]);on(2);run(g,900);assert.equal(L.w,1);
  for(const id of ['s0','s1','s2','s3'])g.input({k:'bye',id});run(g,1500);assert.equal(L.m,1);
});

test('stars: through, hardly burned, quick; near-miss text; the class total goes to the phones', () => {
  const g=live(2,2);for(let w=0;w<g.L.nw;w++){const b=blues(g);for(let k=0;k<b.length;k+=40)mv(g,'s0',b.slice(k,k+40));door(g);}
  assert.deepEqual(g.L.star,[1,1,1]);assert.deepEqual(g.stars,[3,0,0]);g.stop();assert.deepEqual(G.unpack(JSON.parse(JSON.stringify(g.snapshot()))).end.st,[3,0,0]);
  const h=live(2,2);bn(h,'s0');h.L.w=h.L.nw-1;const all=blues(h);for(const i of all.slice(3))h.L.got=V.put(h.L.got,i);assert.equal(V.miss(h.L,h.ct),'差一点点！最后一波只剩 3 格');
  mv(h,'s1',all);assert.equal(h.L.star[1],0,'someone was burned');
});

test('animals: chosen on the phone, wrong numbers ignored, sent to everyone; every picture is there', () => {
  const g=at(2,2);g.input({k:'av',id:'s0',av:7});g.input({k:'av',id:'s0',av:99});g.input({k:'av',id:'s0',av:'1);x'});assert.equal(P(g,'s0').av,7);
  assert.equal(G.unpack(JSON.parse(JSON.stringify(g.snapshot()))).p.find(p=>p.id==='s0').av,7);
  const fs=require('fs'),dir=require('path').join(__dirname,'..','dist','lava','img');
  for(const f of [...Array(G.C.ANIMALS).keys()].map(i=>`animal-${i}.webp`).concat('bg.webp','cover.webp','volcano.webp','volcano-glow.webp','logo.png','logo-mark.png'))assert.ok(fs.existsSync(dir+'/'+f),f);
  const art=fs.readFileSync(dir+'/../led.js','utf8').match(/for\(const k of \[('eye-shut'[^\]]+)\]/)[1].split(',').map(s=>s.slice(1,-1));assert.equal(art.length,20);for(const k of art)assert.ok(fs.existsSync(`${dir}/${k}.png`),k);
});


/* ── The mini-games with four difficulties, and the door ── */
const KS=Object.keys(V.KINDS).map(Number);
function kind(lv,tier=0,n=4,bots=false,seed=7){const g=G.createGame({rng:G.rng(seed),check:Q.check,now:()=>0});g.setQuestions(qs);g.mode='level';g.kind=lv;g.tier=tier;
  for(let i=0;i<n;i++)g.join('s'+i,'S'+i,{bot:bots});g.start();return g;}
const clear=g=>{g.L.st='go';for(let i=0;i<200&&g.L.st==='go';i++){if(g.L.gate){door(g);continue;}const b=blues(g);if(!b.length)break;mv(g,'s0',b.slice(0,40));}};

test('the door: everything stops; four in five right answers open it; the clock and the hazards go on from where they were', () => {
  const g=kind(9,1,5);run(g,V.INTRO+4000);const L=g.L;assert.equal(L.st,'go');const left=L.tE-g.ct,snake=Math.floor((g.ct-L.sn[0].t0)/L.sn[0].ms);
  for(const p of g.players.values())p.prot=1e9;for(const b of [blues(g)])for(let k=0;k<b.length;k+=40)mv(g,'s0',b.slice(k,k+40));
  assert.ok(L.gate);assert.equal(L.w,1);assert.deepEqual(L.gd,[0,4]);assert.ok([...g.players.values()].every(p=>p.must));
  assert.ok(V.heat(L,g.ct).every(v=>!v),'nothing burns');P(g,'s0').prot=0;assert.ok(!bn(g,'s0'),'a late burn does not count');
  run(g,60000);assert.ok(L.gate,'no time limit');assert.ok(!V.isTarget(L,blues(g)[0],1,g.ct));
  const p=P(g,'s0'),hp=L.hp;g.input({k:'ans',id:'s0',q:p.q,v:[9]});assert.ok(p.must);run(g,G.C.WRONG+60);assert.ok(right(g,'s0'));assert.ok(!p.must);assert.equal(L.hp,hp);
  assert.ok(right(g,'s0'),'another one');assert.equal(L.hp,Math.min(L.cap,hp+1),'wins a heart');
  for(const id of ['s1','s2'])right(g,id);run(g,100);assert.equal(L.op,0);right(g,'s3');run(g,100);assert.ok(L.op>g.ct,'3, 2, 1');run(g,V.READY+50);assert.equal(L.gate,0);
  assert.ok(Math.abs(L.tE-g.ct-left)<200);assert.ok(Math.abs(Math.floor((g.ct-L.sn[0].t0)/L.sn[0].ms)-snake)<=1);
  assert.ok(P(g,'s4').must,'the last one still answers');assert.ok(right(g,'s4'));assert.ok(!P(g,'s4').must);assert.ok(P(g,'s4').prot>g.ct);
});

test('the door: a burned player answers once for both; people who left are not waited for; the phones are told', () => {
  const g=kind(9,0,4);run(g,V.INTRO+100);bn(g,'s0');assert.equal(P(g,'s0').out,1);const b=blues(g);for(let k=0;k<b.length;k+=40)mv(g,'s1',b.slice(k,k+40));
  assert.ok(right(g,'s0'));assert.equal(P(g,'s0').out,0);assert.ok(!P(g,'s0').must);
  const s=G.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.ok(s.L.gate);assert.equal(s.p.find(p=>p.id==='s1').must,1);assert.equal(s.p.find(p=>p.id==='s0').must,0);assert.equal(s.kd,9);
  for(const id of ['s1','s2','s3'])g.input({k:'bye',id});run(g,V.READY+200);assert.equal(g.L.gate,0);
});

test('a mini-game goes up Easy, Medium, Hard, Inferno; passing Inferno clears it; three failures in a row end it', () => {
  const g=kind(9,0,2);for(let k=1;k<=4;k++){assert.equal(g.L.k,k);assert.equal(g.L.df,V.TIERS[k-1]);door0(g);run(g,V.INTRO+100);clear(g);assert.equal(g.L.st,'win');run(g,V.AFTER+100);}
  assert.equal(g.end.outcome,'clear');assert.deepEqual(g.end.won,[1,2,3,4]);assert.equal(g.end.stars.length,4);
  const h=kind(7,2,2);assert.equal(h.L.k,3);for(let i=0;i<3;i++){run(h,V.INTRO+100);h.L.hp=1;bn(h,'s0');assert.equal(h.L.st,'fail');run(h,V.AFTER+100);}
  assert.equal(h.end.outcome,'over');assert.deepEqual(h.end.won,[]);assert.equal(h.end.kind,7);
});

test('every mini-game on every difficulty: rules to show, somewhere to stand, and robots play it without an error', () => {
  for(const lv of KS)for(let q=0;q<4;q++){assert.ok(V.KINDS[lv][q]);const g=kind(lv,q,6,true,lv+q);assert.match(V.cardHtml(g.L),/<li/);run(g,45000);
    assert.ok(JSON.stringify(g.snapshot()).length<5000);assert.ok(V.musicOf({...g.L||{lv,tr:q,kd:1,st:'go'}},false)!==undefined);}
});

test('Inferno floors: red tiles or locked switches never cut anything off; stones crumble with a warning first', () => {
  for(let seed=1;seed<=25;seed++)for(const lv of [12,13]){const L={seed,lv,w:2,n:20,ez:0,tr:3,m:12},{red,sw,blue}=V.layout(L),shut=i=>red[i]||sw.includes(i)&&lv===13||lv===12&&V.eyeCell(i);
    const open=[...Array(N).keys()].filter(i=>!shut(i)),seen=new Set([open[0]]),q=[open[0]];while(q.length)for(const j of V.near(q.pop()))if(!shut(j)&&!seen.has(j)){seen.add(j);q.push(j);}
    assert.equal(seen.size,open.length,`${lv}/${seed}`);if(lv===13)assert.ok(sw.length>=10);else assert.ok(red.some(Boolean)&&!blue.some((b,i)=>b&&red[i]));}
  const L={id:1,seed:4,lv:11,w:0,n:9,ez:0,tr:3,df:'inferno',wt:0,t0:0,st:'go',xs:[]};let n=0;for(let i=16;i<128;i++)for(let t=0;t<14000;t+=50)if(V.crumble(L,i,t+50)===2&&V.crumble(L,i,t)!==2){n++;assert.equal(V.crumble(L,i,t),1);assert.equal(V.crumble(L,i,t-800),1);}
  assert.ok(n);
});

test('numbered switches open in order; moving ones change places on time', () => {
  const g=kind(13,3,5);run(g,V.INTRO+2000);const L=g.L,{sw}=V.layout(L);assert.equal(L.m,3);assert.equal(L.nx,1);assert.equal(V.heat(L,g.ct)[sw[1]],2,'locked: hot');
  for(const p of g.players.values())p.prot=1e9;mv(g,'s0',[],{x:V.cx(sw[0]),y:V.cy(sw[0])});run(g,100);assert.equal(L.nx,2);assert.equal(V.heat(L,g.ct)[sw[1]],0);
  const h=kind(13,2,5);run(h,V.INTRO+1000);const M=h.L,a=V.swAt(M,M.wt+100),b=V.swAt(M,M.wt+9100);assert.ok(!a.some(i=>b.includes(i)));assert.equal(V.soon(M,M.wt+7000).text,'开关要换位置');
});

test('sounds: every name the game asks for exists; the listening page and the page list know them', () => {
  const fs=require('fs'),dir=require('path').join(__dirname,'..'),read=f=>fs.readFileSync(dir+'/'+f,'utf8'),audio=read('dist/lava/audio.js'),has=n=>new RegExp('\\b'+n+'\\(\\)\\{').test(audio);
  const heard=new Set(),cue=V.cues(),L={id:1,w:0,lv:12,seed:5,st:'go',t0:0,wt:0,tE:70000,tr:2,df:'hard',n:4};for(let t=0;t<70000;t+=50)cue(L,t,k=>heard.add(k));
  for(const k of ['wake','eyeopen','eyeshut','fake','hurry','hurry3'])assert.ok(heard.has(k),k);
  for(const k of [...heard,'gate','charge','open','tier1','tier2','tier3','tier4','warn','jump','unlock','laseron','turn','crumble',...KS.map(lv=>V.burnSound({lv,seed:1,n:1,w:0,tr:0},100,60))])assert.ok(has(k),k);
  for(const lv of KS)assert.ok(audio.includes(`g${lv}:{bpm`));assert.ok(read('.github/workflows/pages.yml').includes('dist/lava/sound.html'));
});

test('the six newer mini-games: what takes turns gives a warning first, never lands on a blue tile, and the mix of three stays as it was', () => {
  for(let seed=1;seed<=12;seed++)for(const [lv,tr] of [[2,2],[8,1],[8,2],[8,3]]){const {blue,reds}=V.layout({seed,lv,tr,kd:1,w:2,n:20,ez:0});assert.equal(reds.length,4);
    for(const set of reds){assert.ok(set.some(Boolean));const open=[...Array(N).keys()].filter(i=>!set[i]),seen=new Set([open[0]]),q=[open[0]];while(q.length)for(const j of V.near(q.pop()))if(!set[j]&&!seen.has(j)){seen.add(j);q.push(j);}
      assert.equal(seen.size,open.length);for(let i=0;i<N;i++)assert.ok(!set[i]||!blue[i]&&(lv!==8||V.row(i)<7));}}
  // nothing turns red without having blinked half a second before
  for(const [lv,tr] of [[2,2],[2,3],[8,3],[3,0],[3,2],[3,3],[6,2],[6,3]]){const L={id:900+lv*10+tr,seed:3,lv,tr,kd:1,w:0,n:9,ez:0,st:'go',t0:0,wt:0,df:'hard',q:[0,4],tms:0,got:V.none()};let reds=0;
    for(let t=1000;t<40000;t+=50){const a=V.heat(L,t).slice(),b=V.heat(L,t+50);for(let i=0;i<N;i++)if(a[i]<2&&b[i]===2){reds++;assert.equal(a[i],1,`${lv}/${tr} at ${t}`);assert.ok(V.heat(L,t-250)[i]>=1,`${lv}/${tr} at ${t} early`);}}
    assert.ok(reds,`${lv}/${tr}`);}
  const m={seed:5,lv:2,tr:2,w:1,n:9,ez:0};assert.equal(V.layout(m).reds.length,0);assert.equal(V.isleN({lv:6,tr:2}),6);assert.equal(V.isleN({lv:6,tr:2,kd:1}),8);
});

test('own colour from Hard on: the colours change for everyone at once; the last step before it still counts; no burning in the first moment', () => {
  const g=kind(5,2,4);run(g,V.INTRO+500);const L=g.L,p=P(g,'s0');assert.ok(L.tms>=3);const c0=V.tmOf(L,p.tm,g.ct);assert.equal(c0,p.tm);assert.equal(V.soon(L,L.wt+7000).text,'你的颜色要换了');
  run(g,L.wt+9100-g.ct);const c1=V.tmOf(L,p.tm,g.ct);assert.equal(c1,c0%L.tms+1);const {blue}=V.layout(L),old=blue.findIndex(b=>b===c0),mine=blue.findIndex(b=>b===c1);
  assert.ok(!V.danger(L,g.ct,V.cx(old),V.cy(old),p.tm));assert.ok(V.danger(L,L.wt+10500,V.cx(old),V.cy(old),p.tm));assert.ok(!V.danger(L,L.wt+10500,V.cx(mine),V.cy(mine),p.tm));
  mv(g,'s0',[old]);assert.ok(V.has(L.got,old));mv(g,'s0',[mine]);assert.ok(V.has(L.got,mine));
  assert.ok(V.veiled({...L,tr:3},L.wt+4000));assert.ok(!V.veiled(L,L.wt+4000));
});

test('the safe islands: 不要 turns it round; Inferno writes the word in another colour', () => {
  const L={seed:9,lv:6,tr:3,kd:1,t0:0,wt:0,st:'go',ez:0,got:V.none(),w:0,n:5},I=V.isles(L,1);assert.ok(I.not);assert.notEqual(I.ink,I.call);
  for(let i=0;i<N;i++)assert.equal(!!I.safe(i),I.z[i]>0&&I.z[i]!==I.call);let t=0;while(V.isle(L,t).k<1)t+=50;t=V.isle(L,t).s+50;
  const c=V.status(L,t).call;assert.match(c.name,/^不要.* NOT /);assert.equal(c.col,V.TEAMS[I.ink-1].col);const h=V.heat(L,V.isle(L,t).hot+50);for(let i=0;i<N;i++)assert.equal(h[i]===2,!I.safe(i));
});

test('memory floor: shown again only after a right answer from Hard on; the answer floor asks for more people on harder ones', () => {
  const g=kind(4,2,4);run(g,V.INTRO+100);const L=g.L;assert.equal(V.pathLit(L,L.wt+1000),'all');assert.equal(V.pathLit(L,L.wt+30000),null);run(g,6000);assert.equal(V.pathLit(L,g.ct),null);
  assert.ok(right(g,'s0'));assert.equal(V.pathLit(L,g.ct+100),'all');assert.equal(typeof V.pathLit({...L,tr:3,sh:0},L.wt+500),'number');
  const h=kind(8,2,10);run(h,V.INTRO+200);const M=h.L,ans=qs[M.q[0]].answer[0],put=(id,z)=>{const p=P(h,id),c=[...Array(N).keys()].find(i=>V.zoneOf(i,4)===z&&!V.heat(M,h.ct)[i]);p.x=V.cx(c);p.y=V.cy(c);p.prot=1e9;};
  for(let i=0;i<10;i++)put('s'+i,i<6?ans:ans%4+1);h.reveal();run(h,3100);assert.equal(M.good,0,'six of ten are not enough on Hard');
});
