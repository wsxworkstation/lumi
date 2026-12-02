/* 喷漆大作战 SPRAY WARS: the yard, walking and painting (the phone and the teacher's computer must agree), paint and
   answers, points, teams, robots, snapshots and the pages. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const P=require('../dist/paint/engine.js');
const Q=require('../dist/quiz-import.js');
const {C}=P;

const qs=Array.from({length:8},(_,i)=>({no:i+1,text:`Q${i+1}`,type:'mc',options:['a','b','c','d'],answer:[1+(i%4)]}));
function game(seed=7,nt=2){const g=P.createGame({rng:P.rng(seed),check:Q.check,now:()=>0});g.setQuestions(qs);if(nt===3)g.setTeams(3);return g;}
function run(g,ms,step=50){for(let t=0;t<ms&&g.ph!=='end';t+=step)g.tick(step);}
function started(n=2,nt=2,seed){const g=game(seed,nt);for(let i=0;i<n;i++)g.join('s'+i,'S'+i);g.start();run(g,C.COUNT+10);assert.equal(g.ph,'play');return g;}
const right=(g,id)=>{const p=g.players.get(id);return g.input({k:'ans',id,q:p.q,v:qs[p.q].answer});};
const wrong=(g,id)=>{const p=g.players.get(id);return g.input({k:'ans',id,q:p.q,v:[9]});};
const own=(g,t)=>{let n=0;for(let i=0;i<C.N;i++)if(g.grid[i]===t+1&&g.L.pad[i]<0)n++;return n;};

test('the yard: crates and pads in place, the same both ways round; everyone starts clear of walls and crates', () => {
  for(const nt of [2,3]){const L=P.layout(nt);let blocks=0,pads=0;for(let i=0;i<C.N;i++){if(L.block[i])blocks++;if(L.pad[i]>=0)pads++;}
    assert.equal(L.free,C.N-blocks-pads);
    for(let t=0;t<nt;t++)for(let k=0;k<14;k++){const s=P.spawnAt(nt,t,k);assert.ok(!P.hits(s.x,s.y),`team ${t} #${k} starts clear`);}}
  // the crates are point-symmetric: neither side of a two-team game has an easier yard
  const L=P.layout(2);for(let i=0;i<C.N;i++)assert.equal(L.block[i],L.block[C.N-1-i]);
  for(let i=0;i<C.N;i++)if(P.layout(2).pad[i]>=0)assert.equal(P.layout(2).pad[C.N-1-i],1-P.layout(2).pad[i]);
});

test('walking: walls and crates stop you (you slide along them); the spray colours the cells around you', () => {
  const [c,r]=C.BLOCKS[0],x0=C.OX+(c-1)*C.CELL,y=C.OY+(r+1.5)*C.CELL;
  const q=P.walk(x0,y,1,0,200);assert.ok(q.x<C.OX+c*C.CELL-C.PR+0.01,'stopped by the container');assert.equal(q.y,y);
  const s=P.walk(x0,y,0.71,0.71,300);assert.ok(s.y>y,'slides along it');
  const w=P.walk(C.OX+30,C.OY+30,-1,-1,500);assert.ok(w.x>=C.OX+C.PR&&w.y>=C.OY+C.PR,'the walls hold');
  const L=P.layout(2),grid=P.newGrid(2),x=C.OX+20*C.CELL+12,yy=C.OY+5*C.CELL+12;
  const got=[];const n=P.spray(grid,L,0,x,yy,99,(i,b)=>got.push([i,b]));
  assert.ok(n>=5&&n<=12,`a spray colours a handful of cells (${n})`);assert.equal(got.length,n);assert.ok(got.every(([i,b])=>grid[i]===1&&b===0));
  assert.equal(P.spray(grid,L,0,x,yy,99),0,'your own colour costs nothing');
  assert.equal(P.spray(grid,L,1,x,yy,3),3,'at most the paint left');
  // pads and crates never change colour
  const pad=P.spray(grid,L,1,C.OX+1.5*C.CELL,C.OY+12.5*C.CELL,99);const g2=P.newGrid(2);
  for(let i=0;i<C.N;i++)if(L.pad[i]>=0)assert.equal(grid[i],g2[i]);assert.ok(pad>=0);
  for(let i=0;i<C.N;i++)if(L.block[i])assert.equal(grid[i],0);
});

test('speed: what is in front of you decides — your colour fast, another team\'s slow, bare concrete normal', () => {
  const grid=P.newGrid(2),x=C.OX+15*C.CELL+12,y=C.OY+8*C.CELL+12,ahead=P.cellOf(x+C.AHEAD,y);
  assert.equal(P.speedK(grid,0,x,y,1,0),1);
  grid[ahead]=1;assert.equal(P.speedK(grid,0,x,y,1,0),C.FAST);
  grid[ahead]=2;assert.equal(P.speedK(grid,0,x,y,1,0),C.SLOW);
  assert.equal(P.speedK(grid,1,x,y,1,0),C.FAST);
  assert.equal(P.speedK(grid,0,x,y,0,0),1,'standing still');
  assert.ok(C.AHEAD>C.BRUSH+C.CELL*0.71,'the cell that decides is never one the spray has just coloured');
});

test('teams: dealt out evenly as students join; 3 teams deals everyone again; the teacher can move someone; balanced at the start', () => {
  const g=game();for(let i=0;i<7;i++)g.join('s'+i,'S'+i);
  const size=t=>[...g.players.values()].filter(p=>p.team===t).length;
  assert.deepEqual([size(0),size(1)],[4,3]);
  g.setTeams(3);assert.deepEqual([size(0),size(1),size(2)],[3,2,2]);
  g.setTeams(2);for(const id of ['s0','s2','s4'])g.players.get(id).team=1;   // (moved by the teacher)
  g.players.get('s6').team=1;g.start();
  assert.ok(Math.abs(size(0)-size(1))<=1,'evened out at the start');
  assert.equal(g.setTeams(3),false,'not during a game');
});

/* A phone in miniature: walks itself on its own floor and paints it at once (the same functions as player.js), keeps the
   points of its way (every 80 ms, and at every turn) and sends them every 350 ms — some batches late, out of order. */
function phone(g,id,{late=[],slow=1}={}){
  const p=g.players.get(id),ph={x:p.x,y:p.y,dir:[0,0],grid:Uint8Array.from(g.grid),cells:new Set(),out:[],held:[],lastPt:-1e9,lastSend:0,seg:false,paint:p.paint,n:0};
  const point=(t,force,moving)=>{if(!force&&t-ph.lastPt<80)return;ph.out.push([t,ph.x,ph.y,ph.seg?1:0]);ph.lastPt=t;ph.seg=moving&&ph.paint>=1;};
  const send=()=>{const m={k:'pt',id,p:ph.out.splice(0),dx:ph.dir[0],dy:ph.dir[1],mv:ph.dir[0]||ph.dir[1]?1:0};ph.lastSend=g.ct;
    if(late.includes(++ph.n))ph.held.push(m);else{g.input(m);while(ph.held.length&&!late.includes(ph.n+1))g.input(ph.held.shift());}};
  ph.turn=(dx,dy)=>{const moving=!!(dx||dy);point(g.ct,true,moving);ph.dir=P.unit(dx,dy);if(!moving)send();};
  ph.walk=ms=>{for(let t=0;t<ms;t+=50){g.tick(50);
    if(ph.dir[0]||ph.dir[1]){let left=C.SPEED*P.speedK(ph.grid,p.team,ph.x,ph.y,ph.dir[0],ph.dir[1])*0.05*slow;let moved=false;
      while(left>1e-9){const s=Math.min(left,C.STEP);left-=s;const q=P.walk(ph.x,ph.y,ph.dir[0],ph.dir[1],s);if(q.x===ph.x&&q.y===ph.y)break;ph.x=q.x;ph.y=q.y;moved=true;
        if(ph.paint>=1)ph.paint-=P.spray(ph.grid,g.L,p.team,ph.x,ph.y,Math.floor(ph.paint),i=>ph.cells.add(i));}
      if(moved)point(g.ct,false,true);}
    if(g.ct-ph.lastSend>=350&&ph.out.length)send();}};
  ph.flush=()=>{while(ph.held.length)g.input(ph.held.shift());};
  return ph;
}

test('the teacher\'s computer follows the phone\'s own way exactly (any direction, a slow phone too) and paints the same floor', () => {
  for(const slow of [1,0.35]){
    const g=started(2),p=g.players.get('s0'),ph=phone(g,'s0',{slow});
    ph.turn(1,0);ph.walk(700);ph.turn(0.8,0.6);ph.walk(500);ph.turn(-0.2,-1);ph.walk(600);ph.turn(1,0.3);ph.walk(400);ph.turn(0,0);ph.walk(C.DELAY+300);
    assert.ok(Math.hypot(p.x-ph.x,p.y-ph.y)<0.2,`same place (${p.x.toFixed(1)},${p.y.toFixed(1)}) vs (${ph.x.toFixed(1)},${ph.y.toFixed(1)})`);
    for(const i of ph.cells)assert.equal(g.grid[i],p.team+1,'every cell the phone painted is painted here');
    assert.equal(p.cells,ph.cells.size);assert.equal(p.paint,ph.paint,'the same paint left');
    assert.equal(g.counts[p.team],own(g,p.team));assert.equal(p.mv,0);
  }
});

test('late and out-of-order batches still fit in; the phones are told how far the computer has followed', () => {
  const g=started(2),p=g.players.get('s0'),ph=phone(g,'s0',{late:[2,3]});
  ph.turn(1,0);ph.walk(1500);ph.turn(0,1);ph.walk(600);
  const u=P.unpack(JSON.parse(JSON.stringify(g.snapshot()))).p.find(x=>x.id==='s0');
  assert.ok(u.mv&&u.lt>u.rt,'walking: the newest point is ahead of where the computer has got to');
  assert.ok(Math.abs(u.lx-ph.x)<40&&u.tr.length>3&&u.tr.every(q=>q.t>u.rt-200&&q.t<=u.lt)&&u.tr[u.tr.length-1].t===u.lt,'the newest points, with their times');
  ph.flush();ph.turn(0,0);ph.walk(C.DELAY+300);
  assert.ok(Math.hypot(p.x-ph.x,p.y-ph.y)<0.2);
  for(const i of ph.cells)assert.equal(g.grid[i],p.team+1,'nothing the phone painted is missing');
  // a phone that goes quiet while walking is shown standing; points from long ago are ignored
  ph.turn(1,0);ph.walk(400);run(g,C.STALE+200);assert.equal(p.mv,0);
  const x=p.x;g.input({k:'pt',id:'s0',p:[[1,500,300,1]],dx:1,dy:0,mv:1});run(g,C.DELAY+100);assert.equal(p.x,x);
});

test('paint: new cells cost, your own are free; an empty can paints nothing; a right answer fills it, a wrong one waits 3 s', () => {
  const g=started(2),p=g.players.get('s0');
  assert.equal(right(g,'s0'),null,'a full can: no answering');
  p.paint=12;const ph=phone(g,'s0');ph.paint=12;ph.turn(1,0);ph.walk(2500);ph.turn(0,0);ph.walk(C.DELAY+100);
  assert.ok(p.paint<1,'walked it dry');const cells=p.cells;assert.equal(cells,12,'one cell of paint a cell');
  run(g,1500);assert.equal(p.cells,cells,'nothing more without paint');
  const q=p.q;assert.ok(wrong(g,'s0'));assert.equal(p.paint,0);assert.equal(wrong(g,'s0'),null,'waiting 3 s');
  assert.notEqual(p.q,q);assert.equal(p.queue.indexOf(q),2,'the wrong question comes back after three others');
  run(g,C.COOL);assert.ok(right(g,'s0'));assert.equal(p.paint,C.PAINT.FULL);assert.equal(g.tally.right,1);
  assert.ok(g.fx.some(f=>f.k==='fill'&&f.by==='s0'));
  const st=p.st;assert.equal(st.first.get(q),false);
});

test('points: every second each team gets its cells ÷ RATE; the team with the most points wins (a tie is a draw)', () => {
  const g=started(2);g.counts=[100,40,0];const before=g.score.slice();run(g,1000);
  assert.ok(Math.abs(g.score[0]-before[0]-100/C.RATE)<1e-6&&Math.abs(g.score[1]-before[1]-40/C.RATE)<1e-6);
  g.score=[500.4,300,0];g.finish('time');assert.equal(g.end.win,0);assert.deepEqual(g.end.scores,[500,300]);
  const h=started(2);h.score=[200.2,200.7,0];h.finish('time');assert.equal(h.end.win,-1,'a draw');
  // the game ends by itself when the time is up
  const k=started(2);k.len=3;k.ct=3*60000-100;run(k,300);assert.equal(k.ph,'end');assert.equal(k.end.outcome,'time');
});

test('who leads and the last 30 seconds are announced', () => {
  const g=started(2);g.counts=[0,50,0];run(g,9500);
  assert.equal(g.lead,1);assert.ok(!g.fx.some(f=>f.k==='lead'),'not in the first seconds (somebody is always first)');
  g.counts=[300,50,0];run(g,6000);assert.ok(g.fx.some(f=>f.k==='lead'&&f.w==='0'),'a new leader');
  g.ct=P.lenMs(g.len)-C.FINAL-10;run(g,100);assert.ok(g.fx.some(f=>f.k==='final'));
});

test('snapshots: the floor and everyone travel to the phones and come back the same', () => {
  const g=started(3,3);run(g,2000);g.grid[100]=2;g.grid[101]=3;
  const s=JSON.parse(JSON.stringify(g.snapshot())),u=P.unpack(s);
  assert.deepEqual(Array.from(u.grid),Array.from(g.grid));assert.equal(s.g.length,C.N);
  assert.equal(u.nt,3);assert.equal(u.p.length,3);const p=g.players.get('s1'),q=u.p.find(x=>x.id==='s1');
  assert.equal(q.team,p.team);assert.ok(Math.abs(q.x-p.x)<0.1);assert.equal(q.paint,Math.floor(p.paint));
  assert.deepEqual([q.mv,q.lx,q.ly],[0,q.x,q.y],'standing: the newest point is where it stands');
  g.finish('time');const e=P.unpack(JSON.parse(JSON.stringify(g.snapshot()))).end;
  assert.equal(e.sc.length,3);assert.ok(e.me.get('s0'));assert.equal(e.me.get('s0').team,g.players.get('s0').team);
});

test('robots play whole games (2 and 3 teams): every team paints, points add up, results list everyone', () => {
  for(const [n,nt] of [[6,2],[13,3],[30,2]]){
    const g=game(3,nt);g.len=3;for(let i=0;i<n;i++)g.join('b'+i,'B'+i,{bot:true});g.join('s0','Ali');g.start();
    run(g,3*60000+C.COUNT+500);assert.equal(g.ph,'end');
    const e=g.end;assert.equal(e.scores.length,nt);assert.ok(e.scores.every(s=>s>100),`${n} robots, ${nt} teams: ${e.scores}`);
    assert.ok(e.tally.right>n,'robots answer');assert.ok(e.tally.steals>0,'and take each other\'s floor');
    for(let t=0;t<nt;t++)assert.equal(e.counts[t],own(g,t),'the counts follow the floor');
    assert.equal(e.players.length,n+1);
    const tsv=P.resultTable(e).split('\n');assert.equal(tsv.length,2,'robots are left out of the table');assert.match(tsv[1],/^Ali\t/);
  }
});

test('the network budget: snapshots leave room for what the phones send (Supabase free plan: 100 a second)', () => {
  for(const n of [1,5,10,20,30,40])for(const up of [0,20,45]){const gap=P.snapGap(n,up);const rate=(n+1)*1000/gap+up;
    assert.ok(gap>=250,'never faster than 4 a second');assert.ok(rate<=Math.max(92,(n+1)*1000/250+up)||gap===Math.round((n+1)*1000/25),`${n} phones, ${up} up: ${rate.toFixed(0)}/s`);}
  assert.equal(P.snapDir(0.9,0.1).join(),'1,0');assert.equal(P.snapDir(0.6,0.6).join(),'0.71,0.71');assert.equal(P.snapDir(0.1,0.1).join(),'0,0');
});

test('pages: version meta, every script with ?v=__V__, the deploy stamps them, the QR exists, every sound exists', () => {
  const dir=path.join(__dirname,'../dist/paint');
  for(const f of ['index.html','host.html']){
    const html=fs.readFileSync(path.join(dir,f),'utf8');
    assert.match(html,/<meta name="paint-version" content="__V__">/);
    assert.ok(html.includes('./stage.js?v=__V__')&&html.includes('./engine.js?v=__V__'),`${f} loads the game`);
    for(const m of html.matchAll(/(?:src|href)="(\.{1,2}\/[^"]+\.(?:js|css))([^"]*)"/g))assert.equal(m[2],'?v=__V__',`${f}: ${m[1]}`);
    for(const m of html.matchAll(/src="(\.{1,2}\/[^"?]+)/g))assert.ok(fs.existsSync(path.join(dir,m[1])),`${f}: ${m[1]} exists`);
  }
  const wf=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages.yml'),'utf8');
  assert.ok(wf.includes('dist/paint/index.html')&&wf.includes('dist/paint/host.html'));
  assert.ok(fs.existsSync(path.join(__dirname,'../dist/assets/lumi-paint-qr.png')));
  // Codex's pictures: all there, within the size agreed (docs/spray-wars-art.md), the cover too
  const pics=['bg.webp','container.png','dumpster.png','crates.png','pad.png','fill.png','cover.webp'];
  for(const tm of ['pink','blue','lime'])for(const b of ['','b'])for(const d of ['d','u','s'])for(const s of [0,1])pics.push(`p-${tm}${b}-${d}${s}.png`);
  let bytes=0;for(const f of pics){const fp=path.join(dir,'img',f);assert.ok(fs.existsSync(fp),`img/${f}`);bytes+=fs.statSync(fp).size;}
  assert.ok(bytes<=750000,`pictures ${bytes} bytes`);
  // the second and third batch (power orbs, effects, slime, oil drums, tyres): all there, small
  const more=['barrels.png','tires.png','fx-blast.png','fx-bomb.png','fx-firework.png','fx-rocket.png','fx-speed.png','fx-supply.png','slime-0.png','slime-1.png','slime-2.png'].concat(C.POWERS.map(k=>`orb-${k}.png`));
  let more2=0;for(const f of more){const fp=path.join(dir,'img',f);assert.ok(fs.existsSync(fp),`img/${f}`);more2+=fs.statSync(fp).size;}assert.ok(more2<=300000,`batch 2–3: ${more2} bytes`);
  const stage=fs.readFileSync(path.join(dir,'stage.js'),'utf8');for(const f of ['bg.webp','container.png','pad.png','fill.png'])assert.ok(stage.includes(`'${f}'`),f);
  assert.ok(fs.readFileSync(path.join(dir,'player.js'),'utf8').includes('./img/cover.webp'));
  const audio=fs.readFileSync(path.join(dir,'audio.js'),'utf8'),used=new Set();
  for(const f of ['host.js','player.js','engine.js'])for(const m of fs.readFileSync(path.join(dir,f),'utf8').matchAll(/\bP\.sfx\.(\w+)/g))used.add(m[1]);
  used.add('tap');used.delete('unlock');
  for(const n of used)assert.match(audio,new RegExp(`\\n\\s+${n}\\(\\)\\{`),`sound "${n}" is made in audio.js`);
});

/* ── Power orbs (2026-11-30): picked up into the item slot, used with the item button ── */
test('power orbs: they turn up beside the crates, more with more students; walking in picks one up (one at a time); every kind about as likely', () => {
  assert.equal(C.BLOCKS.length,9,'nine crates');assert.ok(!C.POWERS.includes('blast'),'the blast is everyone\'s button now, not an orb');
  for(const [n,most] of [[4,4],[10,6],[20,8],[30,10],[45,10]]){const h=game(3);for(let i=0;i<n;i++)h.join('s'+i,'S'+i);assert.equal(h.orbMax(),most,`${n} students: ${most} orbs at most`);}
  const g=started(2);g.join('b0','B0',{bot:true});
  run(g,C.ORB.FIRST+100);assert.equal(g.orbs.length,2,'two to begin with');
  for(const o of g.orbs)assert.ok(P.ORB_SPOTS.some(s=>s.x===o.x&&s.y===o.y)&&!P.hits(o.x,o.y),'beside a crate, clear of it');
  g.players.delete('b0');run(g,C.ORB.EVERY*6);assert.ok(g.orbs.length<=C.ORB.MAX&&g.orbs.length>=3,`${g.orbs.length} orbs`);
  const p=g.players.get('s0');g.orbs.length=0;g.orbs.push({id:999,k:'bomb',x:p.x+12,y:p.y},{id:998,k:'speed',x:p.x-12,y:p.y});
  run(g,100);assert.equal(p.item,'bomb','in my hand, not used yet');assert.equal(p.powers,1);assert.ok(g.fx.some(f=>f.k==='pick'&&f.by==='s0'&&f.w==='bomb|999'));
  assert.equal(g.orbs.length,1,'hands full: the other orb stays');
  // the bomb is thrown the way I face and lands a moment later: a big splat of my colour (free)
  const to=P.throwTo(p.x,p.y,0);g.use('s0',0);assert.equal(p.item,null);assert.ok(g.fx.some(f=>f.k==='throw'));
  run(g,C.POW.bomb.FLY-100);assert.ok(!g.fx.some(f=>f.k==='bomb'),'still in the air');run(g,200);assert.ok(g.fx.some(f=>f.k==='bomb'));
  for(let i=0;i<C.N;i++){const q=P.cellXY(i);if(!g.L.block[i]&&g.L.pad[i]<0&&Math.hypot(q.x-to.x,q.y-to.y)<C.POW.bomb.R-6)assert.equal(g.grid[i],p.team+1,'a big circle (radius 5 cells)');}
  assert.equal(p.paint,C.PAINT.FULL,'free');
  const n={},h=game(9);h.start();for(let i=0;i<1800;i++){h.orbs.length=0;const o=h.spawnOrb();n[o.k]=(n[o.k]||0)+1;}
  for(const k of C.POWERS)assert.ok(n[k]>220&&n[k]<380,`${k}: ${n[k]} of 1800`);assert.ok(!n.blast);
});

test('powers when used: speed and roller last a while; supply fills the team; fireworks land; slime is a pool', () => {
  const g=started(4),[a,b,c]=['s0','s1','s2'].map(id=>g.players.get(id));
  assert.equal(a.team,c.team);assert.notEqual(a.team,b.team);
  const both=(id,k,ang=0)=>{g.take(id,k);g.use(id,ang);};
  both('s0','speed');let u=P.unpack(JSON.parse(JSON.stringify(g.snapshot()))).p.find(q=>q.id==='s0');assert.equal(u.pw.k,'speed');
  a.paint=0;const cells=a.cells;both('s0','roller');
  g.input({k:'pt',id:'s0',p:[[g.ct+10,a.x,a.y,1],[g.ct+600,a.x+100,a.y,1]],dx:1,dy:0,mv:1});run(g,C.DELAY+800);
  assert.ok(a.cells-cells>=25,`wide: ${a.cells-cells} cells for 100 px`);assert.equal(a.paint,0,'free');
  a.paint=10;c.paint=70;b.paint=10;both('s0','supply');assert.equal(a.paint,50);assert.equal(c.paint,C.PAINT.FULL);assert.equal(b.paint,10,'not the other team');
  const mine=own(g,a.team);both('s0','fireworks');run(g,C.POW.fireworks.WAIT-200);assert.equal(g.fx.filter(f=>f.k==='firework').length,0);
  run(g,400);assert.equal(g.fx.filter(f=>f.k==='firework').length,C.POW.fireworks.N);assert.ok(own(g,a.team)-mine>=20);
  // slime: thrown, lands as a big pool; the other team walks at half speed in it, my team doesn't; it dries up
  both('s2','slime',Math.PI/2);run(g,C.POW.bomb.FLY+60);assert.equal(g.slime.length,1);const s=g.slime[0];
  assert.ok(s.r>=60&&P.inSlime(g.slime,b.team,s.x+s.r*0.6,s.y,g.ct)&&!P.inSlime(g.slime,a.team,s.x,s.y,g.ct));
  run(g,C.POW.slime.LIFE);assert.ok(!P.inSlime(g.slime,b.team,s.x,s.y,g.ct),'it dries up');
  g.orbs.push({id:5,k:'roller',x:300,y:300});const z=P.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  assert.deepEqual(z.orbs.at(-1),{id:5,k:'roller',x:300,y:300});assert.ok(Array.isArray(z.slime));
});

test('a phone\'s item button: its use waits for the pick-up the replay hasn\'t reached yet', () => {
  const g=started(2),p=g.players.get('s0');g.orbs.length=0;
  // the phone took a bomb and threw it at once (its messages are ahead of the replay)
  g.input({k:'use',id:'s0',it:'bomb',t:g.ct,x:p.x,y:p.y,a:0});run(g,100);assert.ok(!g.fx.some(f=>f.k==='throw'),'not without the bomb');
  g.take('s0','bomb');run(g,60);assert.ok(g.fx.some(f=>f.k==='throw'&&f.by==='s0'),'thrown as soon as the bomb is in hand');
  // a use nobody's item matches is dropped after a while
  g.input({k:'use',id:'s0',it:'speed',t:g.ct,x:p.x,y:p.y,a:0});run(g,3200+g.plan.dl);assert.equal(p.uses.length,0);
  // robots use what they pick up
  const h=game(5);for(let i=0;i<6;i++)h.join('b'+i,'B'+i,{bot:true});h.start();run(h,90000);
  assert.ok(h.fx.length>=0);let used=0;for(const q of h.players.values())used+=q.powers;assert.ok(used>=3,`robots picked up ${used}`);
  assert.ok([...h.players.values()].every(q=>!q.item||h.ct-q.itemAt<7000),'and use them');
});

test('敲晕 the knock: the one named is knocked at once (not my team, not one far off, not one just knocked); dizzy 2.5 s, no paint lost; once every 25 s, even when nobody was hit', () => {
  assert.equal(C.KNOCK.COOL,25000);assert.equal(C.KNOCK.STUN,2500);assert.equal(C.KNOCK.SAFE,5000);
  const g=started(4),[a,b,c,d]=['s0','s1','s2','s3'].map(id=>g.players.get(id));g.orbs.length=0;g.nextOrb=1e12;run(g,1500);
  assert.equal(a.team,c.team);assert.notEqual(a.team,b.team);assert.equal(b.team,d.team);
  const put=(q,x,y)=>g.input({k:'pt',id:q.id,p:[[g.ct-50,x,y,0]],dx:0,dy:0,mv:0});
  const press=(id,to)=>{const p=g.players.get(id);return g.input({k:'use',id,it:'knock',t:g.ct,x:p.x,y:p.y,to,ag:g.ct-g.T});};
  const bonk=id=>g.fx.filter(f=>f.k==='bonk'&&f.by===id).at(-1),hitWho=id=>bonk(id).w.split('|')[0];
  put(b,a.x+40,a.y);put(c,a.x+30,a.y);put(d,a.x+500,a.y);
  // my teammate: nobody knocked — and the button is used up all the same (按了就按了)
  assert.ok(press('s0','s2'));assert.equal(hitWho('s0'),'','not my teammate');assert.equal(c.kt,0);
  const n0=g.fx.length;assert.ok(!press('s0','s1'),'used up: 25 s to wait');assert.equal(g.fx.length,n0);assert.equal(b.kt,0);
  run(g,C.KNOCK.COOL);put(d,a.x+500,a.y);press('s0','s3');assert.equal(hitWho('s0'),'','one far off: not knocked');
  run(g,C.KNOCK.COOL);put(b,a.x+40,a.y);const paint=b.paint,t0=g.ct;
  press('s0','s1');const f=bonk('s0');assert.equal(hitWho('s0'),'s1','knocked at once');
  assert.ok(f.at>=g.ct+C.DELAY-60,'drawn when the replay gets to that moment');
  assert.equal(b.kt,t0);assert.equal(b.safe,g.ct+C.KNOCK.SAFE);assert.equal(b.paint,paint,'no paint lost');
  // b's phone says when it really stopped: everyone is told; stars from the knock until 2.5 s after that
  g.input({k:'pt',id:'s1',p:[[g.ct+300,a.x+40,a.y,0]],dx:0,dy:0,mv:0,z:g.ct+300});
  const u=P.unpack(JSON.parse(JSON.stringify(g.snapshot()))).p.find(q=>q.id==='s1');
  assert.equal(u.kt,t0);assert.equal(u.dz,t0+300);assert.equal(u.kby,'s0');assert.equal(u.safe,b.safe);
  assert.ok(!P.dazed(u.kt,u.dz,t0-1)&&P.dazed(u.kt,u.dz,t0)&&P.dazed(u.kt,u.dz,t0+2799)&&!P.dazed(u.kt,u.dz,t0+2800));
  assert.ok(P.dazed(t0,0,t0+3999)&&!P.dazed(t0,0,t0+4000),'before the phone says: about 1.5 s after the knock');
  // just knocked: safe for 5 s
  press('s2','s1');assert.equal(hitWho('s2'),'','b is safe for 5 s');
  run(g,C.KNOCK.SAFE+50);g.knock('s0','s1');assert.equal(hitWho('s0'),'s1','and can be knocked again after');
  // a robot knocked: it stops where it is for 2.5 s
  g.join('r0','R0',{bot:true});const r=g.players.get('r0');r.team=b.team;r.item=null;r.recent=[];r.x=r.vx=a.x+40;r.y=r.vy=a.y;r.paint=44;
  g.knock('s0','r0');assert.equal(hitWho('s0'),'r0');assert.equal(r.vstun-r.simT,C.KNOCK.STUN);assert.equal(r.paint,44,'no paint lost');
  const rx=r.vx,ry=r.vy;run(g,2300);assert.ok(r.vx===rx&&r.vy===ry,'the robot stands still');
  // robots knock the other team when one is close, no more often than every 25 s
  const h=game(5);for(let i=0;i<8;i++)h.join('b'+i,'B'+i,{bot:true});h.start();run(h,90000);
  let n=0;for(const q of h.players.values()){n+=q.kos||0;assert.ok((q.knocks||0)<=Math.ceil(90000/C.KNOCK.COOL),'no more often than the cool-down');}
  assert.ok(n>=3,`robots knocked ${n} times`);
  assert.ok(h.fx.every(f=>f.k!=='bonk'||f.w.split('|')[0]),'robots only press with someone there');
});

test('the cloud\'s budget (about 100 messages a second, sent + received): every room size stays within it; more phones, a longer delay', () => {
  let last=0;
  for(let n=1;n<=40;n++){const q=P.netPlan(n),cost=2*n*1000/q.ug+(n+1)*1000/q.sg+1+0.2*n;
    assert.ok(cost<=C.NET.B+0.5,`${n} phones: ${cost.toFixed(1)} a second`);
    assert.equal(q.dl,Math.max(C.DELAY,q.ug+q.sg+C.NET.MARGIN));assert.ok(q.dl>=last,'never less delay for more phones');last=q.dl;
    assert.ok(q.ug>=C.NET.MIN_U&&q.sg>=C.NET.MIN_S&&q.pg>=80&&q.pg<=200);}
  for(const n of [1,4,8])assert.deepEqual(P.netPlan(n),{ug:350,sg:300,dl:800,pg:80},'a small room as before');
  assert.ok(P.netPlan(30).dl<2600&&P.netPlan(40).dl<3500);
  // the snapshot tells the phones
  const g=started(2);g.setPlan(P.netPlan(30));const s=P.unpack(JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(s.ug,P.netPlan(30).ug);assert.equal(s.pg,P.netPlan(30).pg);assert.equal(s.dl,Math.round(g.ct-g.T));
});

test('a new delay is eased in: the replay never runs backwards, and catches up when the delay gets shorter', () => {
  const g=started(2);run(g,1500);assert.equal(Math.round(g.ct-g.T),C.DELAY);
  let prev=g.T;const step=()=>{g.tick(50);assert.ok(g.T>=prev-1e-9,'never backwards');prev=g.T;};
  const big=P.netPlan(30);g.setPlan(big);for(let i=0;i<40;i++)step();assert.ok(g.ct-g.T<big.dl,'eased in, not at once');
  for(let i=0;i<120;i++)step();assert.ok(Math.abs(g.ct-g.T-big.dl)<1,`then ${Math.round(g.ct-g.T)} ms behind`);
  g.setPlan(P.netPlan(2));for(let i=0;i<160;i++)step();assert.ok(Math.abs(g.ct-g.T-C.DELAY)<1,'caught up');
});

test('敲晕 counts who was in reach on the presser\'s phone (it draws the others ago ms in the past); it rides along with the points, once only', () => {
  const g=started(2),a=g.players.get('s0'),b=g.players.get('s1');assert.notEqual(a.team,b.team);g.orbs.length=0;g.nextOrb=1e12;run(g,1200);
  // b was next to a, then walked far off; a pressed when b was already far — but on a's phone (a big room: drawn 1.7 s
  // in the past) b was still next to a
  const t0=g.ct,ago=1700;
  g.input({k:'pt',id:'s1',p:[[t0+100,a.x+40,a.y,0],[t0+700,a.x+45,a.y,0],[t0+1100,a.x+300,a.y,0]],dx:1,dy:0,mv:0});
  run(g,2100);assert.ok(Math.hypot(b.x-a.x,b.y-a.y)>C.KNOCK.R+C.KNOCK.SLACK,'b really is far off');
  const msg=n=>({k:'pt',id:'s0',p:[],dx:0,dy:0,mv:0,u:[{it:'knock',t:g.ct,x:a.x,y:a.y,a:0,to:'s1',ag:ago,n}]});
  g.input(msg(1));assert.ok(g.fx.some(f=>f.k==='bonk'&&f.w.startsWith('s1|')),'but on a\'s phone b was in reach: knocked');
  // sent again until acknowledged: counted once
  g.input(msg(1));assert.equal(g.fx.filter(f=>f.k==='bonk').length,1);
  assert.equal(P.unpack(JSON.parse(JSON.stringify(g.snapshot()))).p.find(q=>q.id==='s0').un,1);
  // later, b far off on a's phone too: a miss
  run(g,C.KNOCK.COOL);g.fx.length=0;g.input(msg(2));assert.ok(g.fx.some(f=>f.k==='bonk'&&f.by==='s0'&&f.w.startsWith('|')),'nobody in reach');
});

test('an orb passed in a late batch of points is still picked up (checked all along the way, not only where the replay stops)', () => {
  const g=started(2),a=g.players.get('s0');g.orbs.length=0;g.nextOrb=1e12;run(g,1500);
  // a phone's points of 1.2 s of walking arrive all at once, after the replay is already past them
  const t0=g.ct,x0=a.x,y0=a.y,pts=[];for(let i=1;i<=15;i++)pts.push([t0+i*80,x0+i*12,y0,0]);
  g.orbs.push({id:777,k:'speed',x:x0+90,y:y0+20});   // touched on the way (20 px off the line), not where it stops
  run(g,1200+C.DELAY+200);g.fx.length=0;
  g.input({k:'pt',id:'s0',p:pts,dx:1,dy:0,mv:0});g.tick(30);
  assert.equal(a.item,'speed','picked up on the way');assert.ok(g.fx.some(f=>f.k==='pick'&&f.by==='s0'&&f.w==='speed|777'));
  assert.ok(Math.abs(a.x-(x0+180))<1,'and walked on to the end');
});

test('a use carries a number: sent again (a lost message), it is used once; the snapshot says which number arrived', () => {
  const g=started(2),a=g.players.get('s0');g.orbs.length=0;g.take('s0','supply');a.paint=10;
  const u={it:'supply',t:g.ct,x:a.x,y:a.y,a:0,n:1};
  g.input({k:'pt',id:'s0',p:[],dx:0,dy:0,mv:0,u:[u]});g.input({k:'pt',id:'s0',p:[],dx:0,dy:0,mv:0,u:[u]});run(g,100);
  assert.equal(a.item,null);assert.equal(g.fx.filter(f=>f.k==='supply'&&f.by==='s0').length,1,'once');
  const me=P.unpack(JSON.parse(JSON.stringify(g.snapshot()))).p.find(p=>p.id==='s0');assert.equal(me.un,1);
  // points sent again with new ones: each point once
  const t=g.ct;g.input({k:'pt',id:'s0',p:[[t+80,a.x+10,a.y,0]],dx:1,dy:0,mv:1});g.input({k:'pt',id:'s0',p:[[t+80,a.x+10,a.y,0],[t+160,a.x+20,a.y,0]],dx:1,dy:0,mv:1});
  assert.equal(a.path.filter(q=>q.t>t).length,2);
});

/* ── Surprises (2026-12-03): gold block, paint rain, storm; the last 30 s everyone walks faster ── */
test('surprises: about every 45 s, never the same twice in a row, none in the last 30 s; announced 3 s before', () => {
  const g=started(2);const seen=[];let last=null;
  for(let t=0;t<lenMsOf(g)&&g.ph==='play';t+=50){g.tick(50);if(g.ev&&g.ev!==last){last=g.ev;seen.push([g.ev.k,g.ev.s,g.ev.e]);}}
  assert.ok(seen.length>=3,`${seen.length} surprises in 4 min`);
  for(let i=1;i<seen.length;i++)assert.notEqual(seen[i][0],seen[i-1][0]);
  for(const [k,s,e] of seen)assert.ok(e<=P.lenMs(4)-C.FINAL&&s>=C.EVENT.FIRST+C.EVENT.WARN,`${k} ${s}–${e}`);
  assert.ok(g.fx.length>=0);
});
function lenMsOf(g){return P.lenMs(g.len);}
test('gold block counts 3×; paint rain costs nothing; the storm washes its way back to concrete (the phone and the computer the same)', () => {
  const g=started(2),a=g.players.get('s0');g.orbs.length=0;g.nextOrb=1e12;g.nextEv=1e12;run(g,1000);
  // gold: fill the block with team a, the score grows ~3× as fast as the cells alone
  const ev=g.surprise('gold');run(g,C.EVENT.WARN+10);const [c,r,w,h]=ev.d;let n=0;
  for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++){const i=y*C.COLS+x;if(g.L.block[i]||g.L.pad[i]>=0)continue;if(g.grid[i]!==a.team+1){g.grid[i]=a.team+1;g.counts[a.team]++;}n++;}
  const s0=g.score[a.team],cells=g.counts[a.team];run(g,1000);const got=g.score[a.team]-s0;
  assert.ok(Math.abs(got-(cells+2*n)/C.RATE)<1,`${got.toFixed(1)} points in a second for ${cells} cells, ${n} of them gold`);
  // rain: walking paints but the can stays full
  g.surprise('rain');run(g,C.EVENT.WARN+10);a.paint=10;const t0=g.ct;
  g.input({k:'pt',id:'s0',p:[[t0+10,a.x,a.y,1],[t0+700,a.x+110,a.y,1]],dx:1,dy:0,mv:1});run(g,C.DELAY+900);
  assert.equal(a.paint,10,'no paint used in the rain');assert.ok(a.cells>=15);
  // storm: everything on its way is concrete again, counts follow; a phone wiping the same floor gets the same cells
  run(g,C.EVENT.RAIN.T);const st=g.surprise('storm');const L=g.L;for(let i=0;i<C.N;i++)if(!L.block[i]&&L.pad[i]<0)g.grid[i]=1+(i%2);
  g.counts=[0,0,0];for(let i=0;i<C.N;i++)if(g.grid[i]&&L.pad[i]<0)g.counts[g.grid[i]-1]++;
  const phone=g.grid.slice();run(g,C.EVENT.WARN+C.EVENT.STORM.T+C.DELAY+300);
  P.wipeStorm(phone,L,st,st.s,st.e);assert.deepEqual([...phone],[...g.grid],'phone and computer wash the same cells');
  let zero=0;for(let i=0;i<C.N;i++)if(!g.grid[i]&&!L.block[i]&&L.pad[i]<0)zero++;assert.ok(zero>=150,`${zero} cells washed`);
  let cnt=[0,0,0];for(let i=0;i<C.N;i++)if(g.grid[i]&&L.pad[i]<0)cnt[g.grid[i]-1]++;assert.deepEqual(cnt.slice(0,2),g.counts.slice(0,2));
  const s=P.unpack(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(s.ev.k,'storm');assert.deepEqual(s.ev.d,st.d);
  assert.ok(P.stormHits(st,(st.d[0]+st.d[2])/2,(st.d[1]+st.d[3])/2,0,1e9));
});
test('the last 30 s: everyone walks 20 % faster', () => {
  assert.equal(P.finalK(4,P.lenMs(4)-C.FINAL-1),1);assert.equal(P.finalK(4,P.lenMs(4)-C.FINAL),1.2);
});
