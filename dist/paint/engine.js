/* 喷漆大作战 SPRAY WARS — the rules, shared by the teacher's console (host.js) and the students' phones (player.js).
   Two or three teams on a concrete yard. Every student is a sprayer: drag on the phone to walk, and the floor you walk
   over takes your team's colour while there is paint in your can. A right answer fills the can (no time limit; a wrong
   one waits 3 s). Walking over another team's colour takes those cells. Your speed comes from what is just in front
   of you: your own colour is fast, another team's is slow, bare concrete is normal.
   Points: every second each team gets (its cells ÷ RATE), so holding ground for a long time counts, not just the last
   seconds (the teacher's worry about a plain "most floor at the end").
   The teacher's computer is the referee: it runs createGame, checks every answer (phones never get the answers) and
   paints the floor. Every phone walks its own sprayer and paints its own floor at once; it sends the points of its way
   (where it was, when, and whether it was painting) a few times a second. The computer follows exactly those points a
   little behind real time (DELAY) and paints the same cells, so what a student painted stays painted, even on a slow
   phone or a slow network (2026-11-29: the first version worked out the way from the turns alone; on real phones that
   drifted, and paint the phone had shown disappeared again). */
(root=>{
  'use strict';
  const W=1200,H=675,CELL=24,COLS=46,ROWS=25,OX=48,OY=38,N=COLS*ROWS;
  const C={W,H,CELL,COLS,ROWS,OX,OY,N,AW:COLS*CELL,AH:ROWS*CELL,
    PR:12,                    // a sprayer's body (for walls and crates)
    SPEED:165,                // px a second on bare concrete
    FAST:1.15,SLOW:0.8,       // in front of you: your team's colour / another team's (the phone eases between them)
    AHEAD:44,                 // how far in front decides the speed (further than the spray reaches, so it is never your fresh paint)
    BRUSH:26,                 // the spray colours the cells within this of you
    STEP:9,                   // walking is worked out in steps this small (no gaps in the paint)
    PAINT:{FULL:80},          // a full can colours 80 cells (about 5 seconds of walking on new ground)
    COOL:3000,                // a wrong answer: the next question after 3 s
    COUNT:3000,AWAY:10000,MAX_PLAYERS:40,
    DELAY:800,                // the computer follows phones' ways at least this far behind (so their points are already here: phone, cloud, computer)
    // The cloud's budget (Supabase free plan). Measured 2026-12-01 over 75 s: every message counts once when sent and once
    // more for each phone or computer that receives it, about 100 a second on average over a minute; above that some are
    // refused (429) or quietly lost (62 sent + 62 received a second: 14 % lost; 4 a second to 30 phones: 18 % lost).
    // B: what a room plans to use (room for answers and bursts); netPlan() spreads it between the phones' ways and the
    // snapshots. (A paid plan allows 500 a second: B could then be about 400.)
    NET:{B:85,MIN_U:350,MIN_S:300,MARGIN:150},
    STALE:3000,               // a walking phone that has said nothing for this long is shown standing
    MINUTES:[3,7],
    RATE:10,                  // points a second = cells ÷ 10
    FINAL:30000,              // "the last 30 seconds"
    FINAL_K:1.2,              // everyone walks 20 % faster then (2026-12-03, the teacher)
    /* Surprises (2026-12-03, the teacher found the game samey): about every EVERY ms one of these, announced WARN ms
       before (a countdown on every screen), never two the same in a row, none in the last 30 s. gold: a block of the
       yard glows, its cells count K× for T ms · rain: T ms of paint that costs nothing · storm: a cloud drifts across
       the yard in T ms and washes the floor R px round its way back to concrete (everyone grabs it again). */
    EVENT:{FIRST:25000,EVERY:30000,WARN:3000,KINDS:['gold','rain','storm'],ODDS:{gold:1,rain:1,storm:2},GOLD:{T:15000,W:9,H:7,K:3},RAIN:{T:10000},STORM:{T:4500,R:72}},
    // street-spray colours: neon pink, electric blue, lime
    TEAMS:[{zh:'粉队',en:'PINK',color:'#ff2e88',dark:'#a8004f',light:'#ffa3cf'},
      {zh:'蓝队',en:'BLUE',color:'#1e9bff',dark:'#00509e',light:'#a3d6ff'},
      {zh:'绿队',en:'LIME',color:'#86e10e',dark:'#3d7d00',light:'#d2f79a'}],
    // crates and a container on the yard (cells: column, row, width, height), the same for two or three teams; what
    // each one is (its picture). 2026-11-30: 9 instead of 5 (the teacher asked for more) — oil drums and tyres added.
    BLOCKS:[[21,11,4,3],[9,5,3,2],[34,5,3,2],[9,18,3,2],[34,18,3,2],[16,2,2,2],[28,21,2,2],[28,2,2,2],[16,21,2,2]],
    BLOCK_KIND:['container','dumpster','crates','crates','dumpster','barrels','barrels','tires','tires'],
    // each team's home pad (always its colour; nobody can paint it; not counted)
    PADS:{2:[[0,11,3,3],[43,11,3,3]],3:[[0,0,3,3],[43,0,3,3],[21,22,4,3]]},
    BOT:[4000,8000],          // a robot answers in 4–8 s
    /* Power orbs (2026-11-30, the teacher's idea): they turn up next to the crates. Walking into one picks it up into
       your item slot (one at a time: with something in hand you walk through orbs); you use it with the item button
       when you like (2026-11-30: at first they worked the moment you touched them — a blast with nobody near was
       wasted, so the teacher asked for a button). At most MAX on the yard; the first ones after FIRST ms, then one more
       every EVERY ms while there are fewer than MAX. Every kind is equally likely (no help for the team behind).
       speed: 5 s at ×1.6 · bomb: thrown the way you face, lands THROW px away and splashes a big blot of your colour (radius 5 cells, with
       spokes and drops), free · fireworks: a second later five blobs of your colour land around the yard · slime:
       thrown like the bomb, a big pool of goo for 6 s; other teams walk at half speed in it · roller: for 6 s your
       spray is twice as wide and costs nothing · supply: everybody in your team gets +50 % paint. */
    // 2026-11-30 (the teacher, after playing): orbs came too slowly — one more every 6 s now, and more of them with more
    // students (MAX + 1 for every PER students, at most TOP); the blast is no longer an orb but everyone's own button (now the knock).
    ORB:{MAX:4,PER:5,TOP:10,FIRST:4000,EVERY:6000,R:28},
    POWERS:['speed','bomb','fireworks','slime','roller','supply'],
    /* 敲晕 the knock (2026-12-02, the teacher: instead of the blast, which pushed everyone near away): everyone's own
       button, ready again COOL ms after it is pressed — pressed with nobody near, it is used up too (the teacher: 按了就按了).
       It hits the one nearest sprayer of another team within R px (about 3 cells, as the presser's phone shows them;
       the teacher's computer allows SLACK more for the network). They can't walk or paint for STUN ms (no paint lost),
       and can't be knocked again for SAFE ms from the knock. */
    KNOCK:{COOL:25000,R:80,SLACK:40,STUN:2500,SAFE:5000},
    POW:{speed:{T:5000,K:1.6},bomb:{R:120,SPOKES:7,THROW:110,FLY:600},fireworks:{N:5,R:48,WAIT:1000},
      slime:{R:84,LIFE:6000,K:0.5},roller:{T:6000,BRUSH:52},supply:{ADD:0.5}},
    POWER_ZH:{speed:'加速',bomb:'颜料炸弹',fireworks:'颜色烟花',slime:'粘液',roller:'大滚筒',supply:'全队补给'},
    SKINS:['#f6d2b4','#e8b48c','#c98d62','#a86b44','#7d4a2c','#f1c39b']
  };
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  /* Room numbers count up from 0001: the smallest one nobody is using. */
  function pickRoom(used){for(let n=1;n<10000;n++){const c=String(n).padStart(4,'0');if(!used.has(c))return c;}return '0001';}
  const lenMs=len=>{const m=Number(len);return m>=1&&m<=30?Math.round(m*60000):4*60000;};

  /* ── The yard ── */
  const RECTS=C.BLOCKS.map(([c,r,w,h])=>({x:OX+c*CELL,y:OY+r*CELL,w:w*CELL,h:h*CELL}));
  const layouts={};
  function layout(nt){
    nt=nt===3?3:2;if(layouts[nt])return layouts[nt];
    const block=new Uint8Array(N),pad=new Int8Array(N).fill(-1);
    for(const [c,r,w,h] of C.BLOCKS)for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++)block[y*COLS+x]=1;
    C.PADS[nt].forEach(([c,r,w,h],t)=>{for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++)pad[y*COLS+x]=t;});
    let free=0;for(let i=0;i<N;i++)if(!block[i]&&pad[i]<0)free++;
    return layouts[nt]={nt,block,pad,free};
  }
  const cellOf=(x,y)=>{const c=Math.floor((x-OX)/CELL),r=Math.floor((y-OY)/CELL);return c<0||r<0||c>=COLS||r>=ROWS?-1:r*COLS+c;};
  const cellXY=i=>({x:OX+(i%COLS+0.5)*CELL,y:OY+(Math.floor(i/COLS)+0.5)*CELL});
  // A fresh floor: bare, with the home pads in their teams' colours.
  function newGrid(nt){const L=layout(nt),g=new Uint8Array(N);for(let i=0;i<N;i++)if(L.pad[i]>=0)g[i]=L.pad[i]+1;return g;}
  /* Does a sprayer standing at (x,y) touch a wall or a crate? */
  function hits(x,y){
    const r=C.PR;if(x<OX+r||x>OX+C.AW-r||y<OY+r||y>OY+C.AH-r)return true;
    for(const b of RECTS){const qx=clamp(x,b.x,b.x+b.w),qy=clamp(y,b.y,b.y+b.h);if((qx-x)**2+(qy-y)**2<r*r)return true;}
    return false;
  }
  /* Walk dist px along (dx,dy) from (x,y), sliding along walls and crates: each small step, anything overlapping a wall
     or a crate is pushed back out (round a corner along its normal), so nobody sticks on an edge or a corner.
     (2026-11-30: moving one axis at a time stuck on crate corners when the way was a hair off straight.) */
  function pushOut(x,y){
    const r=C.PR;x=clamp(x,OX+r,OX+C.AW-r);y=clamp(y,OY+r,OY+C.AH-r);
    for(const b of RECTS){const qx=clamp(x,b.x,b.x+b.w),qy=clamp(y,b.y,b.y+b.h),ex=x-qx,ey=y-qy,d2=ex*ex+ey*ey;if(d2>=r*r)continue;
      if(d2>1e-12){const d=Math.sqrt(d2);x=qx+ex/d*r;y=qy+ey/d*r;}
      else{const l=x-b.x,rr=b.x+b.w-x,t=y-b.y,bt=b.y+b.h-y,m=Math.min(l,rr,t,bt);if(m===l)x=b.x-r;else if(m===rr)x=b.x+b.w+r;else if(m===t)y=b.y-r;else y=b.y+b.h+r;}}
    return {x,y};
  }
  function walk(x,y,dx,dy,dist){
    let left=dist;
    while(left>1e-9){const s=Math.min(left,C.STEP);left-=s;const q=pushOut(x+dx*s,y+dy*s);x=q.x;y=q.y;}
    return {x,y};
  }
  /* How fast: what is AHEAD px in front decides (your colour fast, another team's slow, bare concrete normal). */
  function speedK(grid,team,x,y,dx,dy){
    if(!dx&&!dy)return 1;
    let i=cellOf(x+dx*C.AHEAD,y+dy*C.AHEAD);if(i<0)i=cellOf(x,y);
    const v=i<0?0:grid[i];return v===team+1?C.FAST:v?C.SLOW:1;
  }
  /* Spray: the cells within BRUSH of (x,y) take the team's colour, at most budget of them (cells already that colour
     cost nothing; pads and crates never change). on(i, before) for each. Returns how many. */
  function spray(grid,L,team,x,y,budget,on,R=C.BRUSH){
    const v=team+1;let n=0;if(budget<1)return 0;
    const c0=Math.max(0,Math.floor((x-R-OX)/CELL)),c1=Math.min(COLS-1,Math.floor((x+R-OX)/CELL));
    const r0=Math.max(0,Math.floor((y-R-OY)/CELL)),r1=Math.min(ROWS-1,Math.floor((y+R-OY)/CELL));
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      const i=r*COLS+c;if(grid[i]===v||L.block[i]||L.pad[i]>=0)continue;
      const cx=OX+(c+0.5)*CELL,cy=OY+(r+0.5)*CELL;if((cx-x)**2+(cy-y)**2>R*R)continue;
      const before=grid[i];grid[i]=v;n++;if(on)on(i,before);if(n>=budget)return n;
    }
    return n;
  }
  /* Surprises: ev {k, s (starts), e (ends), d (gold: [c,r,w,h]; storm: [x0,y0,x1,y1])}, game times */
  const evOn=(ev,k,t)=>!!ev&&ev.k===k&&t>=ev.s&&t<ev.e;
  const inRain=(ev,t)=>evOn(ev,'rain',t);
  const finalK=(len,t)=>t>=lenMs(len)-C.FINAL?C.FINAL_K:1;
  function stormAt(ev,t){const [x0,y0,x1,y1]=ev.d,k=Math.max(0,Math.min(1,(t-ev.s)/(ev.e-ev.s)));return {x:x0+(x1-x0)*k,y:y0+(y1-y0)*k};}
  // the storm washes the cells round its way between t0 and t1 back to concrete; on(i, before) for each
  function wipeStorm(grid,L,ev,t0,t1,on){
    if(!ev||ev.k!=='storm')return 0;const a=Math.max(t0,ev.s),b=Math.min(t1,ev.e);if(b<=a)return 0;const R=C.EVENT.STORM.R;let n=0;
    for(let t=a;;t=Math.min(b,t+40)){const q=stormAt(ev,t);
      const c0=Math.max(0,Math.floor((q.x-R-OX)/CELL)),c1=Math.min(COLS-1,Math.floor((q.x+R-OX)/CELL)),r0=Math.max(0,Math.floor((q.y-R-OY)/CELL)),r1=Math.min(ROWS-1,Math.floor((q.y+R-OY)/CELL));
      for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const i=r*COLS+c;if(!grid[i]||L.block[i]||L.pad[i]>=0)continue;
        if((OX+(c+0.5)*CELL-q.x)**2+(OY+(r+0.5)*CELL-q.y)**2>R*R)continue;const before=grid[i];grid[i]=0;n++;if(on)on(i,before);}
      if(t>=b)break;}
    return n;
  }
  // did the storm pass over (x, y) between t0 and t1? (a phone's own paint laid before it came is gone)
  function stormHits(ev,x,y,t0,t1){
    if(!ev||ev.k!=='storm')return false;const a=Math.max(t0,ev.s),b=Math.min(t1,ev.e);if(b<=a)return false;const R=C.EVENT.STORM.R+C.CELL*0.7;
    for(let t=a;;t=Math.min(b,t+40)){const q=stormAt(ev,t);if((q.x-x)**2+(q.y-y)**2<=R*R)return true;if(t>=b)return false;}
  }
  /* Where team t's k-th sprayer starts: just off its home pad, towards the middle, in rows of four. */
  function spawnAt(nt,t,k){
    const [c,r,w,h]=C.PADS[nt===3?3:2][t],px=OX+(c+w/2)*CELL,py=OY+(r+h/2)*CELL,mx=OX+C.AW/2,my=OY+C.AH/2;
    const d=Math.hypot(mx-px,my-py)||1,ux=(mx-px)/d,uy=(my-py)/d,row=Math.floor(k/4),col=k%4-1.5;
    let x=px+ux*(62+row*32)-uy*col*32,y=py+uy*(62+row*32)+ux*col*32;
    x=clamp(x,OX+C.PR+1,OX+C.AW-C.PR-1);y=clamp(y,OY+C.PR+1,OY+C.AH-C.PR-1);
    for(let s=0;s<40&&hits(x,y);s++){const a=s*2.4,rr=8+s*3;x=clamp(x+Math.cos(a)*rr,OX+C.PR+1,OX+C.AW-C.PR-1);y=clamp(y+Math.sin(a)*rr,OY+C.PR+1,OY+C.AH-C.PR-1);}
    return {x,y};
  }
  /* Where power orbs turn up: next to the middle of each side of every crate (clear of walls and crates). */
  const ORB_SPOTS=RECTS.flatMap(b=>{const cx=b.x+b.w/2,cy=b.y+b.h/2,o=C.PR+18;
    return [[cx,b.y-o],[cx,b.y+b.h+o],[b.x-o,cy],[b.x+b.w+o,cy]].filter(([x,y])=>!hits(x,y)).map(([x,y])=>({x:Math.round(x),y:Math.round(y)}));});
  /* Is (x,y) on another team's slime? (spots: [{x,y,team,end}], now: the game's clock) */
  function inSlime(pools,team,x,y,now){for(const s of pools||[]){const R=(s.r||C.POW.slime.R)+C.PR*0.5;if(s.team!==team&&s.end>now&&(s.x-x)**2+(s.y-y)**2<R*R)return true;}return false;}
  /* Where a thrown bomb or slime lands: THROW px the way you face, inside the yard. */
  function throwTo(x,y,a){const T=C.POW.bomb.THROW;return {x:clamp(x+Math.cos(a)*T,OX+20,OX+C.AW-20),y:clamp(y+Math.sin(a)*T,OY+20,OY+C.AH-20)};}
  /* The grid travels as text: one digit a cell (0 bare, 1–3 a team). */
  const gridStr=g=>{let s='';for(let i=0;i<N;i+=230)s+=String.fromCharCode.apply(null,Array.from(g.subarray(i,i+230),v=>48+v));return s;};
  const gridFrom=(s,out=new Uint8Array(N))=>{for(let i=0;i<N;i++){const v=(s.charCodeAt(i)||48)-48;out[i]=v>=0&&v<=3?v:0;}return out;};
  // only the 8 directions (the phones snap the joystick to them)
  const DIRS=[[1,0],[0.71,0.71],[0,1],[-0.71,0.71],[-1,0],[-0.71,-0.71],[0,-1],[0.71,-0.71]];
  const unit=(dx,dy)=>{dx=Number(dx)||0;dy=Number(dy)||0;const l=Math.hypot(dx,dy);return l<0.3?[0,0]:[dx/l,dy/l];};
  function snapDir(dx,dy){dx=Number(dx)||0;dy=Number(dy)||0;if(Math.hypot(dx,dy)<0.3)return [0,0];const k=Math.round(Math.atan2(dy,dx)/(Math.PI/4));return DIRS[(k%8+8)%8];}

  /* A wrong answer for a bot (a number that is never an option, or text no answer key accepts). */
  function botValue(q,ok){if(q.type==='fill')return ok?(q.accept||[''])[0]:'\u0000';return ok?q.answer:[0];}

  /* ── The game (runs on the teacher's computer) ── */
  function createGame(opt={}){
    const rnd=opt.rng||Math.random,check=opt.check||(()=>false),clock=opt.now||(()=>Date.now());
    const g={ph:'lobby',paused:'',cd:0,ct:0,T:0,len:4,nt:2,qs:[],players:new Map(),kicked:[],seq:0,
      L:layout(2),grid:newGrid(2),counts:[0,0,0],score:[0,0,0],fx:[],id:1,ver:0,lead:-1,leadAt:0,finalSaid:false,
      tally:{right:0,cells:0,steals:0},qStat:[],end:null,orbs:[],nextOrb:1e12,slime:[],fires:[],flying:[]};
    const here=p=>p.bot||!p.away;
    const order=()=>[...g.players.values()].sort((a,b)=>a.seq-b.seq);
    g.order=order;
    function fx(k,x,y,by='',w=''){g.fx.push({id:g.id++,k,x:Math.round(x),y:Math.round(y),at:g.ct,by,w});}
    const teamSize=t=>{let n=0;for(const p of g.players.values())if(p.team===t)n++;return n;};
    function pickTeam(){let best=0;for(let t=1;t<g.nt;t++)if(teamSize(t)<teamSize(best))best=t;return best;}
    /* Two or three teams (in the room only): everyone is dealt out again in joining order. */
    g.setTeams=n=>{if(g.ph!=='lobby')return false;g.nt=n===3?3:2;g.L=layout(g.nt);g.grid=newGrid(g.nt);g.ver++;order().forEach((p,i)=>{p.team=i%g.nt;});return true;};
    // Teams stay within one of each other: when some have left, the newest of the biggest team moves.
    function balance(){
      for(let k=0;k<50;k++){const size=[0,1,2].slice(0,g.nt).map(teamSize),big=size.indexOf(Math.max(...size)),small=size.indexOf(Math.min(...size));
        if(size[big]-size[small]<=1)return;const p=order().filter(q=>q.team===big).pop();p.team=small;}
    }
    function ready(p,k){
      const at=spawnAt(g.nt,p.team,k);
      Object.assign(p,{x:at.x,y:at.y,dx:0,dy:0,paint:C.PAINT.FULL,cd:0,rs:0,rk:-1,cells:0,steals:0,path:[],recent:[],cur:{t:0,x:at.x,y:at.y},done:0,lt:0,lx:at.x,ly:at.y,vx:at.x,vy:at.y,vLast:-1e9,vfast:0,vstun:0,pw:null,roll:0,item:null,itemAt:0,uses:[],useAt:0,un:0,kbT:-1e9,kbAt:-1e9,kbWait:0,safe:0,kt:0,dz:0,kby:'',kos:0,powers:0,mv:0,heard:0,walked:false,fx:p.team%2?-1:1,fy:0.3,simT:0,
        queue:shuffle(g.qs.map((_,i)=>i)),st:{first:new Map(),fixed:new Set(),right:0,wrong:0},botNext:0,goal:null,goalAt:0,stuck:null});
      p.q=p.queue.length?p.queue.shift():-1;
    }
    function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
    g.setQuestions=list=>{g.qs=list.slice();};
    g.plan=netPlan(1);
    g.setPlan=pl=>{if(pl&&pl.dl>0)g.plan=pl;};
    g.join=(id,name,o={})=>{
      id=String(id||'');if(!id)return null;let p=g.players.get(id);
      if(!p){if(g.players.size>=C.MAX_PLAYERS)return null;const seq=g.seq++;
        p={id,name:String(name||'').trim().slice(0,24)||'?',seq,team:pickTeam(),bot:!!o.bot,dev:o.dev||'',lv:o.lv||'',seen:clock(),away:false,x:0,y:0,dx:0,dy:0,paint:C.PAINT.FULL,cells:0,steals:0};
        g.players.set(id,p);
        if(g.ph!=='lobby'){ready(p,teamSize(p.team)-1);p.simT=g.ct;p.cur.t=g.T;p.done=g.T;p.lt=g.T;p.vLast=g.ct;}}
      else{if(name)p.name=String(name).trim().slice(0,24);if(o.dev)p.dev=o.dev;p.seen=clock();p.away=false;}
      g.kicked=g.kicked.filter(k=>k!==id);
      return p;
    };
    g.kick=id=>{if(g.players.delete(id))g.kicked.push(id);};
    g.input=m=>{
      if(!m||!m.id)return null;
      if(m.k==='join')return g.join(m.id,m.name,{dev:m.dev,lv:m.lv});
      const p=g.players.get(m.id);if(!p)return null;
      p.seen=clock();p.away=false;
      switch(m.k){
        case 'hi':return p;
        case 'bye':p.seen=0;p.away=true;if(g.ph==='lobby')g.players.delete(p.id);else{p.mv=0;p.path=[];}return p;
        case 'ans':return answer(p,m)?p:null;
        case 'pt':{const ok=queuePath(p,m);if(Array.isArray(m.u))for(const u of m.u.slice(0,4))if(u)queueUse(p,u);return ok?p:null;}
        case 'use':return queueUse(p,m)?p:null;
      }
      return null;
    };
    /* Students silent for 10 s have left (phones say "hi" every 4 s): gone from the room, standing still in a game. */
    g.sweep=()=>{let changed=false;const t=clock();
      for(const p of [...g.players.values()]){if(p.bot)continue;const away=t-p.seen>C.AWAY;
        if(away&&g.ph==='lobby'){g.players.delete(p.id);changed=true;}
        else if(away!==p.away){p.away=away;if(away){p.mv=0;if(p.path)p.path=[];}changed=true;}}
      return changed;};

    function answer(p,m){
      if(g.ph!=='play'||p.q<0||Number(m.q)!==p.q||g.ct<p.cd||p.paint>=C.PAINT.FULL)return false;
      const i=p.q,ok=!!check(g.qs[i],m.v),S=g.qStat[i];S.tries++;if(!ok)S.wrong++;
      if(!p.st.first.has(i)){p.st.first.set(i,ok);S.first++;if(!ok)S.firstWrong++;}
      else if(ok&&p.st.first.get(i)===false)p.st.fixed.add(i);
      if(ok){p.st.right++;g.tally.right++;p.paint=C.PAINT.FULL;p.queue.push(i);fx('fill',p.x,p.y,p.id,String(p.team));}
      else{p.st.wrong++;p.cd=g.ct+C.COOL;p.queue.splice(Math.min(3,p.queue.length),0,i);}
      p.q=p.queue.shift();p.rs++;p.rk=ok?1:0;
      return true;
    }

    /* ── Walking ── A phone's message: points of its way [t (its game time), x, y, painting?], the way it is heading
       (dx, dy) and whether it is walking. Points are kept in time order (a late message still fits in) and followed when
       the replay reaches them. */
    function queuePath(p,m){
      if(g.ph!=='play'&&g.ph!=='pause')return false;
      for(const a of Array.isArray(m.p)?m.p.slice(0,60):[]){
        const t=Number(a?.[0]),x=Number(a?.[1]),y=Number(a?.[2]);if(!Number.isFinite(t)||!Number.isFinite(x)||!Number.isFinite(y))continue;
        if(t<=p.cur.t||t>g.ct+1500)continue;
        const q={t,x:clamp(x,OX+C.PR,OX+C.AW-C.PR),y:clamp(y,OY+C.PR,OY+C.AH-C.PR),f:a[3]?1:0};
        let i=p.path.length;while(i>0&&p.path[i-1].t>t)i--;if(i>0&&p.path[i-1].t===t)continue;p.path.splice(i,0,q);addRecent(p,q);
        if(t>=p.lt){p.lt=t;p.lx=q.x;p.ly=q.y;}
        p.lag=Math.round(g.ct-t);   // (how late points arrive: for checking the network)
      }
      [p.dx,p.dy]=unit(m.dx,m.dy);p.mv=m.mv&&(p.dx||p.dy)?1:0;p.heard=g.ct;
      // knocked: the phone says when it really stopped (it heard of the knock a moment after it; the stars are drawn from then)
      const z=Number(m.z);if(Number.isFinite(z)&&p.kt&&z>=p.kt-500&&z<=g.ct+1500&&z>g.ct-15000)p.dz=z;
      return true;
    }
    // The newest points of everyone's way (they go to the phones, which draw the others along them)
    function addRecent(p,q){const r=p.recent;let i=r.length;while(i>0&&r[i-1].t>q.t)i--;if(i>0&&r[i-1].t===q.t)return;r.splice(i,0,q);if(r.length>60)r.shift();}
    // Paint where p stands (if the can isn't empty).
    const counted=p=>(i,before)=>{if(before){g.counts[before-1]--;p.steals++;g.tally.steals++;}g.counts[p.team]++;p.cells++;g.tally.cells++;};
    function paintAt(p){
      const roll=p.roll>g.T,free=roll||inRain(g.ev,g.T);if(!free&&p.paint<1)return;
      const n=spray(g.grid,g.L,p.team,p.x,p.y,free?1e9:Math.floor(p.paint),counted(p),roll?C.POW.roller.BRUSH:C.BRUSH);
      if(n){if(!free)p.paint-=n;g.ver++;}
    }
    // free paint (a bomb, a firework): a circle of p's colour
    function splash(p,x,y,R){if(spray(g.grid,g.L,p.team,x,y,1e9,counted(p),R))g.ver++;}
    // A straight line to (x,y) in small steps, painting if the phone was painting (a jump if it is far: the phone was asleep).
    function lineTo(p,x,y,f){
      const d=Math.hypot(x-p.x,y-p.y);if(d<1e-6)return;
      p.walked=true;p.fx=(x-p.x)/d;p.fy=(y-p.y)/d;
      if(d>120){p.x=x;p.y=y;if(f)paintAt(p);grab(p);return;}
      const n=Math.ceil(d/C.STEP),x0=p.x,y0=p.y;for(let i=1;i<=n;i++){p.x=x0+(x-x0)*i/n;p.y=y0+(y-y0)*i/n;if(f)paintAt(p);grab(p);}
    }
    // walking into an orb (checked at every step of the way, not only where the replay stops this tick: points that come
    // late are walked in one go, and an orb passed on the way was missed — the phone, which had it, then gave it back)
    function grab(p){
      if(p.item||(p.away&&!p.bot)||!g.orbs.length||g.ph!=='play')return;
      for(const o of g.orbs)if((o.x-p.x)**2+(o.y-p.y)**2<C.ORB.R**2){g.orbs.splice(g.orbs.indexOf(o),1);take(p,o,g.T);return;}
    }
    // A student: along the phone's own points up to T (and part of the way to the next one).
    function follow(p,T){
      while(p.path.length&&p.path[0].t<=T){const q=p.path.shift();lineTo(p,q.x,q.y,q.f);p.cur={t:q.t,x:q.x,y:q.y};p.done=q.t;}
      const q=p.path[0];
      if(q&&T>p.cur.t){const k=(T-p.cur.t)/(q.t-p.cur.t),x=p.cur.x+(q.x-p.cur.x)*k,y=p.cur.y+(q.y-p.cur.y)*k;lineTo(p,x,y,q.f);p.cur={t:T,x,y};}
    }

    /* ── Robots (to try the game alone): a robot is a phone run by this computer. It walks ahead on its own (vx, vy, on
       the computer's clock) and leaves points like a phone; the replay follows them like everybody's, so robots and
       students are drawn and painted the same way on every screen. It walks to ground that isn't its team's and answers
       when the can is empty. ── */
    function botPoint(p,t,f=1){const q={t,x:p.vx,y:p.vy,f};p.path.push(q);addRecent(p,q);p.vLast=t;p.lt=t;p.lx=q.x;p.ly=q.y;}
    function botWalk(p,to){
      while(p.simT<to){const dt=Math.min(to-p.simT,50);p.simT+=dt;if(!p.dx&&!p.dy)continue;
        let left=C.SPEED*finalK(g.len,p.simT)*speedK(g.grid,p.team,p.vx,p.vy,p.dx,p.dy)*(p.simT<p.vfast?C.POW.speed.K:1)*(inSlime(g.slime,p.team,p.vx,p.vy,p.simT)?C.POW.slime.K:1)*dt/1000;
        while(left>1e-9){const s=Math.min(left,C.STEP);left-=s;const q=walk(p.vx,p.vy,p.dx,p.dy,s);if(q.x===p.vx&&q.y===p.vy)break;p.vx=q.x;p.vy=q.y;}
        if(p.simT-p.vLast>=80)botPoint(p,p.simT);}
    }
    function botHead(p,t,d){if(d[0]===p.dx&&d[1]===p.dy)return;botPoint(p,t);[p.dx,p.dy]=d;p.mv=p.dx||p.dy?1:0;}
    function pickGoal(p,T){
      // a power orb close by: often go and get it
      const near=g.orbs.filter(o=>Math.hypot(o.x-p.vx,o.y-p.vy)<300);if(near.length&&rnd()<0.6){const o=near[Math.floor(rnd()*near.length)];p.goal={i:-1,x:o.x,y:o.y};p.goalAt=T;return;}
      let best=null,bs=1e9;
      for(let k=0;k<18;k++){const i=Math.floor(rnd()*N);if(g.L.block[i]||g.L.pad[i]>=0||g.grid[i]===p.team+1)continue;
        const c=cellXY(i),d=Math.hypot(c.x-p.vx,c.y-p.vy)*(g.grid[i]?0.75:1)+rnd()*120;if(d<bs){bs=d;best={i,x:c.x,y:c.y};}}
      p.goal=best||{i:-1,...cellXY(Math.floor(rnd()*N))};p.goalAt=T;
    }
    function bot(p,T){
      if(T<p.vstun){p.dx=p.dy=0;p.mv=0;return;}
      if(p.paint<1){botHead(p,T,[0,0]);
        if(!p.botNext)p.botNext=g.ct+C.BOT[0]+rnd()*(C.BOT[1]-C.BOT[0]);
        if(g.ct>=p.botNext&&g.ct>=p.cd&&p.q>=0){answer(p,{q:p.q,v:botValue(g.qs[p.q],rnd()<0.75)});p.botNext=p.paint>=1?0:g.ct+C.BOT[0]+rnd()*(C.BOT[1]-C.BOT[0]);}
        return;}
      const G=p.goal;
      if(!G||Math.hypot(G.x-p.vx,G.y-p.vy)<16||T-p.goalAt>6000||(G.i>=0&&g.grid[G.i]===p.team+1&&rnd()<0.1))pickGoal(p,T);
      if(p.stuck&&T-p.stuck.t>700){if(Math.hypot(p.stuck.x-p.vx,p.stuck.y-p.vy)<6)pickGoal(p,T);p.stuck=null;}
      if(!p.stuck)p.stuck={t:T,x:p.vx,y:p.vy};
      botHead(p,T,snapDir(p.goal.x-p.vx,p.goal.y-p.vy));
    }

    /* ── Power orbs ── */
    function spawnOrb(){
      const free=ORB_SPOTS.filter(s=>!g.orbs.some(o=>Math.hypot(o.x-s.x,o.y-s.y)<60));if(!free.length)return null;
      const s=free[Math.floor(rnd()*free.length)],o={id:g.id++,k:C.POWERS[Math.floor(rnd()*C.POWERS.length)],x:s.x,y:s.y};
      g.orbs.push(o);fx('orb',o.x,o.y,'',o.k);return o;
    }
    g.spawnOrb=spawnOrb;
    const orbMax=()=>{let n=0;for(const p of g.players.values())if(p.bot||!p.away)n++;return Math.min(C.ORB.TOP,C.ORB.MAX+Math.floor(n/C.ORB.PER));};
    g.orbMax=orbMax;
    function powers(T){
      if(g.ct>=g.nextOrb){if(g.orbs.length<orbMax()){spawnOrb();if(g.ct<C.ORB.FIRST+100)spawnOrb();}g.nextOrb=g.ct+C.ORB.EVERY;}
      // whoever's replay walks into an orb takes it (everybody is followed on the same clock: the first one there gets it)
      for(const p of order()){if((p.away&&!p.bot)||p.item)continue;
        for(const o of [...g.orbs])if((o.x-p.x)**2+(o.y-p.y)**2<C.ORB.R**2){g.orbs.splice(g.orbs.indexOf(o),1);take(p,o,T);break;}}
      for(const p of g.players.values()){
        if(p.bot&&p.item&&g.ct>=p.useAt)botUse(p,T);
        // robots knock when one of another team is close (where it really is now, like a phone), a while after the last time
        if(p.bot&&g.ct-p.kbAt>=C.KNOCK.COOL+p.kbWait&&g.ct>=p.vstun){const q=botTarget(p);if(q){p.kbAt=g.ct;p.kbWait=rnd()*6000;hit(p,q,g.ct,p.vx,p.vy);}}
        // a phone's use waits until its item is here (the replay may not have reached the pick-up yet)
        while(p.uses.length){const u=p.uses[0];
          if(g.ct-u.got>3000+g.plan.dl){p.uses.shift();continue;}
          if(p.item!==u.k)break;
          p.uses.shift();use(p,u,T);}}
      for(const b of [...g.flying])if(g.ct>=b.at){g.flying.splice(g.flying.indexOf(b),1);land(b);}
      for(const f of [...g.fires])if(g.ct>=f.at){g.fires.splice(g.fires.indexOf(f),1);const p=g.players.get(f.by)||{team:f.team,steals:0,cells:0};
        for(const [x,y] of f.spots){splash({...p,team:f.team,steals:0,cells:0},x,y,C.POW.fireworks.R);fx('firework',x,y,f.by,String(f.team));}}
      if(g.slime.length&&g.slime[0].end<=g.ct)g.slime=g.slime.filter(s=>s.end>g.ct);
    }
    g.take=(id,k)=>{const p=g.players.get(id);if(p)take(p,{id:g.id++,k,x:p.x,y:p.y},g.T);};   // (tests)
    g.use=(id,a=0)=>{const p=g.players.get(id);if(p&&p.item)use(p,{k:p.item,t:g.T,x:p.x,y:p.y,a},g.T);};   // (tests)
    // picked up: into the item slot (robots use theirs a moment later)
    function take(p,o,T){
      p.item=o.k;p.itemAt=g.ct;p.powers++;fx('pick',o.x,o.y,p.id,o.k+'|'+o.id);
      if(p.bot)p.useAt=g.ct+400+rnd()*1600;
    }
    // a phone pressed its item button: [k, t (its game time), x, y (where it was), a (the way it faced)]
    function queueUse(p,m){
      const t=Number(m.t),x=Number(m.x),y=Number(m.y),a=Number(m.a),n=Number(m.n);
      if(Number.isFinite(n)){if(n<=(p.un||0))return false;p.un=n;}   // (sent again until acknowledged: once only)
      // everyone's own knock (not an item): at most once every KNOCK.COOL on the phone's own clock. It is settled at once
      // (not when the replay gets there), so the one knocked hears of it soon; `to`: who it hit on the presser's phone,
      // `ag`: how far in the past that phone drew the others
      if(m.it==='knock'){if(g.ph!=='play')return false;const tt=Number.isFinite(t)?clamp(t,g.ct-6000,g.ct+1500):g.ct;if(tt-p.kbT<C.KNOCK.COOL-300)return false;
        p.kbT=tt;knock(p,tt,Number.isFinite(x)?clamp(x,OX,OX+C.AW):p.lx,Number.isFinite(y)?clamp(y,OY,OY+C.AH):p.ly,String(m.to||''),clamp(Number(m.ag)||g.plan.dl,0,6000),n);return true;}
      if(g.ph!=='play'||!C.POWERS.includes(m.it)||p.uses.length>3)return false;
      p.uses.push({k:m.it,t:Number.isFinite(t)?t:g.T,x:Number.isFinite(x)?clamp(x,OX,OX+C.AW):p.x,y:Number.isFinite(y)?clamp(y,OY,OY+C.AH):p.y,a:Number.isFinite(a)?a:0,got:g.ct});
      return true;
    }
    function botUse(p,T){
      // throw towards the nearest sprayer of another team (or the way it walks)
      let a=Math.atan2(p.dy||0.01,p.dx||1),best=1e9;
      for(const q of g.players.values())if(q.team!==p.team){const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<best&&d<260){best=d;a=Math.atan2(q.y-p.y,q.x-p.x);}}
      use(p,{k:p.item,t:T,x:p.x,y:p.y,a},T);
    }
    function use(p,u,T){
      const W=C.POW,k=u.k;if(p.item!==k)return;p.item=null;
      const timed=d=>{p.pw={k,until:u.t+d};};
      if(k==='speed'){timed(W.speed.T);p.vfast=g.ct+W.speed.T;}
      else if(k==='roller'){timed(W.roller.T);p.roll=u.t+W.roller.T;}
      else if(k==='supply'){for(const q of g.players.values())if(q.team===p.team)q.paint=Math.min(C.PAINT.FULL,(q.paint||0)+C.PAINT.FULL*W.supply.ADD);fx('supply',p.x,p.y,p.id,String(p.team));}
      else if(k==='bomb'||k==='slime'){const to=throwTo(u.x,u.y,u.a);
        g.flying.push({k,at:g.ct+W.bomb.FLY,x:to.x,y:to.y,team:p.team,by:p.id});fx('throw',u.x,u.y,p.id,`${k}|${p.team}|${Math.round(to.x)},${Math.round(to.y)}`);}
      else if(k==='fireworks'){const spots=[];
        for(let n=0;n<60&&spots.length<W.fireworks.N;n++){const i=Math.floor(rnd()*N);if(g.L.block[i]||g.L.pad[i]>=0)continue;const c=cellXY(i);
          if(spots.some(([x,y])=>Math.hypot(x-c.x,y-c.y)<140))continue;spots.push([Math.round(c.x),Math.round(c.y)]);}
        g.fires.push({at:g.ct+W.fireworks.WAIT,team:p.team,by:p.id,spots});fx('rocket',p.x,p.y,p.id,p.team+'|'+spots.flat().join(','));}
    }
    /* ── 敲晕 the knock ── Settled as soon as the press is heard (the one knocked stops on their own phone when the next
       snapshot tells it; waiting for the replay would let them walk on for a second or two more). Who: the presser's
       phone names the one it hit (the nearest of another team in reach, as it showed them `ago` ms in the past); this
       computer checks they really were near then, on another team, and not just knocked. Robots pick for themselves. */
    // where q was at time t, along the newest points of its way (past the newest: there)
    function whereAt(q,t){const r=q.recent||[];if(!r.length)return {x:q.x,y:q.y};if(t<=r[0].t)return r[0];
      for(let i=1;i<r.length;i++)if(r[i].t>=t){const a=r[i-1],b=r[i],k=(t-a.t)/Math.max(1,b.t-a.t);return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k};}return r[r.length-1];}
    const knockable=(p,q)=>q&&q!==p&&q.team!==p.team&&!(q.away&&!q.bot)&&g.ct>=q.safe;
    function knock(p,t,x,y,to,ago,n){
      let q=to?g.players.get(to):null;
      if(q&&!(knockable(p,q)&&Math.min(Math.hypot(whereAt(q,t-ago).x-x,whereAt(q,t-ago).y-y),Math.hypot(q.x-x,q.y-y))<=C.KNOCK.R+C.KNOCK.SLACK))q=null;
      hit(p,q,t,x,y,n);
    }
    // a robot: the nearest of another team in reach (the robot where it really is; them at their newest point)
    function botTarget(p){let best=null,bd=C.KNOCK.R*0.9;
      for(const q of g.players.values()){if(!knockable(p,q))continue;const d=Math.hypot((q.bot?q.vx:q.lx??q.x)-p.vx,(q.bot?q.vy:q.ly??q.y)-p.vy);if(d<bd){bd=d;best=q;}}
      return best;}
    // q (or nobody: a miss) knocked by p, pressed at t (game time) where p stood (x, y). The fx is drawn when the replay
    // gets to that moment (at: t + how far behind the replay runs); the phones hear of it at once. w: who|team|n|t
    function hit(p,q,t,x,y,n=0){
      const K=C.KNOCK;p.knocks=(p.knocks||0)+1;
      if(q){q.safe=g.ct+K.SAFE;q.kt=t;q.dz=0;q.kby=p.id;p.kos=(p.kos||0)+1;
        if(q.bot){botPoint(q,q.simT);q.vstun=q.simT+K.STUN;q.dz=q.simT;q.dx=q.dy=0;q.mv=0;}}
      g.fx.push({id:g.id++,k:'bonk',x:Math.round(x),y:Math.round(y),at:Math.max(g.ct,t+(g.ct-g.T)),by:p.id,w:`${q?q.id:''}|${p.team}|${n||0}|${Math.round(t)}`});
    }
    g.knock=(id,to)=>{const p=g.players.get(id),q=g.players.get(to);if(p)hit(p,q&&knockable(p,q)?q:null,g.ct,p.x,p.y);};   // (tests)
    // a thrown bomb or slime lands
    function land(b){
      const p=g.players.get(b.by)||{team:b.team,steals:0,cells:0},who={...p,team:b.team,steals:0,cells:0};
      if(b.k==='bomb'){const W=C.POW.bomb;splash(p.id?p:who,b.x,b.y,W.R);
        // a splat, not a circle: spokes of paint and drops flung out
        for(let s=0;s<W.SPOKES;s++){const a=s*Math.PI*2/W.SPOKES+rnd()*0.6,len=W.R+30+rnd()*50;
          for(let d=W.R*0.7;d<=len;d+=14)splash(p.id?p:who,b.x+Math.cos(a)*d,b.y+Math.sin(a)*d,15);
          splash(p.id?p:who,b.x+Math.cos(a)*(len+16),b.y+Math.sin(a)*(len+16),17);}
        fx('bomb',b.x,b.y,b.by,String(b.team));}
      else{g.slime.push({x:Math.round(b.x),y:Math.round(b.y),r:C.POW.slime.R,team:b.team,end:g.ct+C.POW.slime.LIFE});fx('goo',b.x,b.y,b.by,String(b.team));}
    }

    /* ── Surprises ── */
    function surprises(T){
      const E=C.EVENT,L=lenMs(g.len);
      if(g.ev&&g.ct>g.ev.e+1500)g.ev=null;
      if(!g.ev&&g.ct>=g.nextEv){g.nextEv=g.ct+E.EVERY;
        const ks=E.KINDS.filter(k=>k!==g.lastEv),tot=ks.reduce((a,k)=>a+(E.ODDS[k]||1),0);let r0=rnd()*tot,k=ks[ks.length-1];for(const kk of ks){r0-=E.ODDS[kk]||1;if(r0<0){k=kk;break;}}const s=g.ct+E.WARN,T2=k==='gold'?E.GOLD.T:k==='rain'?E.RAIN.T:E.STORM.T;
        if(s+T2<=L-C.FINAL){let d=[];
          if(k==='gold'){const G=E.GOLD;d=[3+Math.floor(rnd()*(COLS-6-G.W)),1+Math.floor(rnd()*(ROWS-2-G.H)),G.W,G.H];}
          else if(k==='storm'){const R=E.STORM.R,yy=()=>OY+90+rnd()*(C.AH-180);d=rnd()<0.5?[OX-R,yy(),OX+C.AW+R,yy()]:[OX+C.AW+R,yy(),OX-R,yy()];d=d.map(Math.round);}
          g.ev={k,s,e:s+T2,d,wiped:s};g.lastEv=k;fx('ev',600,300,'',k);}}
      // the storm washes the floor where the replay has it (the same clock the phones paint on)
      if(g.ev&&g.ev.k==='storm'&&T>g.ev.wiped){wipeStorm(g.grid,g.L,g.ev,g.ev.wiped,T,(i,b)=>{g.counts[b-1]--;g.ver++;});g.ev.wiped=T;}
    }
    g.surprise=(k,at=g.ct)=>{g.lastEv='';g.ev=null;g.nextEv=at;const ks=C.EVENT.KINDS;C.EVENT.KINDS=[k];surprises(g.T);C.EVENT.KINDS=ks;return g.ev;};   // (tests)

    /* ── Phases ── */
    g.start=()=>{
      if(!g.qs.length)return false;
      for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);
      balance();
      Object.assign(g,{ct:0,T:0,grid:newGrid(g.nt),L:layout(g.nt),counts:[0,0,0],score:[0,0,0],fx:[],end:null,lead:-1,leadAt:0,finalSaid:false,
        orbs:[],nextOrb:C.ORB.FIRST,slime:[],fires:[],flying:[],ev:null,nextEv:C.EVENT.FIRST,lastEv:'',
        tally:{right:0,cells:0,steals:0},qStat:g.qs.map(()=>({first:0,firstWrong:0,tries:0,wrong:0}))});
      g.ver++;
      const k=[0,0,0];for(const p of order())ready(p,k[p.team]++);
      g.ph='count';g.cd=C.COUNT;return true;
    };
    function finish(outcome){
      // the last moment of every walk
      for(const p of g.players.values())if(p.path)follow(p,g.ct);
      const scores=g.score.slice(0,g.nt).map(v=>Math.floor(v)),top=Math.max(...scores),win=scores.filter(s=>s===top).length>1?-1:scores.indexOf(top);
      const players=order().map(p=>{
        let firstOk=0;const still=[];for(const [i,ok] of p.st?.first||[]){if(ok)firstOk++;else if(!p.st.fixed.has(i))still.push(i);}
        return {id:p.id,name:p.name,team:p.team,bot:p.bot,lv:p.lv,firstOk,firstN:p.st?.first.size||0,right:p.st?.right||0,wrong:p.st?.wrong||0,fixed:p.st?.fixed.size||0,still,
          cells:p.cells||0,steals:p.steals||0,powers:p.powers||0,seq:p.seq};
      }).sort((a,b)=>b.cells-a.cells);
      for(const p of players)p.rank=1+players.filter(q=>q.cells>p.cells).length;
      const hard=g.qStat.map((s,i)=>({i,text:g.qs[i]?.text||'',wrong:s.firstWrong,n:s.first,tries:s.tries}))
        .filter(x=>x.wrong>0).sort((a,b)=>b.wrong-a.wrong||b.wrong/b.n-a.wrong/a.n).slice(0,3);
      g.end={outcome,win,scores,counts:g.counts.slice(0,g.nt),free:g.L.free,players,hard,tally:{...g.tally},len:g.ct};
      g.ph='end';
    }
    g.finish=finish;
    g.stop=()=>{if(g.ph==='pause')g.ph=g.paused;if(g.ph==='lobby'||g.ph==='end')return;finish('stop');};
    g.toLobby=()=>{g.ph='lobby';g.fx=[];g.end=null;g.grid=newGrid(g.nt);g.ver++;for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);};
    g.pause=()=>{if(g.ph==='play'||g.ph==='count'){g.paused=g.ph;g.ph='pause';for(const p of g.players.values())if(!p.bot)p.mv=0;}};
    g.resume=()=>{if(g.ph==='pause')g.ph=g.paused;};

    g.tick=dt=>{
      if(g.ph==='count'){g.cd-=dt;if(g.cd<=0){g.cd=0;g.ph='play';}return;}
      if(g.ph!=='play')return;
      g.ct+=dt;
      // the replay runs g.plan.dl behind; a longer delay (more phones joined) is eased in at half speed, a shorter one
      // caught up at 1.25×, so the replay never runs backwards
      const want=Math.max(0,g.ct-g.plan.dl);
      if(want>=g.T+dt*0.5)g.T=Math.min(want,g.T+dt*1.25);else if(g.T>0||want>0)g.T+=dt*0.5;
      const T=g.T;
      for(const p of g.players.values()){
        p.walked=false;
        if(p.bot){bot(p,g.ct);botWalk(p,g.ct);p.heard=g.ct;}
        follow(p,T);
        if(p.mv&&g.ct-p.heard>C.STALE)p.mv=0;
      }
      powers(T);surprises(T);
      for(let t=0;t<g.nt;t++)g.score[t]+=g.counts[t]*dt/1000/C.RATE;
      // the gold block: its cells count K× while it glows
      if(evOn(g.ev,'gold',g.ct)){const [c,r,w,h]=g.ev.d,n=[0,0,0];for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++){const v=g.grid[y*COLS+x];if(v&&g.L.pad[y*COLS+x]<0)n[v-1]++;}
        for(let t=0;t<g.nt;t++)g.score[t]+=n[t]*(C.EVENT.GOLD.K-1)*dt/1000/C.RATE;}
      // who leads (said when it changes, at most every 4 s)
      if(g.ct-g.leadAt>=1000){g.leadAt=g.ct;const s=g.score.slice(0,g.nt),top=Math.max(...s),lead=s.indexOf(top);
        if(top>=1&&s.filter(v=>top-v<1).length===1&&lead!==g.lead){if(g.lead>=0||g.ct>8000)fx('lead',600,300,'',String(lead));g.lead=lead;}}
      const L=lenMs(g.len);
      if(!g.finalSaid&&L>=120000&&g.ct>=L-C.FINAL){g.finalSaid=true;fx('final',600,300);}
      if(g.ct>=L)return finish('time');
      if(g.fx.length&&g.fx[0].at<g.ct-4000)g.fx=g.fx.filter(f=>f.at>=g.ct-4000);
    };

    /* ── Snapshot for the phones (compact arrays) ── */
    g.snapshot=()=>{
      const s={ph:g.ph,ct:Math.round(g.ct),T:Math.round(g.T),dl:Math.round(g.ct-g.T),ug:g.plan.ug,pg:g.plan.pg,cd:Math.round(g.cd),len:g.len,nt:g.nt,nq:g.qs.length,pz:g.ph==='pause'?g.paused:'',
        sc:g.score.slice(0,g.nt).map(v=>Math.floor(v)),cn:g.counts.slice(0,g.nt),free:g.L.free,g:gridStr(g.grid),
        // (also how far the computer has followed each one (rt), their newest point (lt, lx, ly) and their newest points
        //  with times (tr: [t − ct, x, y, painting]), so phones draw the others along their real way)
        p:order().map(p=>{const r1=v=>Math.round(v*10)/10,rt=p.done||0;return [p.id,p.name,p.team,p.seq,r1(p.x),r1(p.y),Math.round((p.dx||0)*100)/100,Math.round((p.dy||0)*100)/100,
          Math.floor(p.paint),p.q??-1,p.rs||0,p.rk??-1,Math.round(p.cd||0),p.away?1:0,p.bot?1:0,p.dev||'',p.cells||0,p.steals||0,
          p.mv||0,Math.round(rt),Math.round(p.lt||0),r1(p.lx??p.x),r1(p.ly??p.y),
          (p.recent||[]).filter(q=>q.t>rt-150).slice(0,48).flatMap(q=>[Math.round(q.t-g.ct),Math.round(q.x),Math.round(q.y),q.f]),
          p.pw&&p.pw.until>g.T?[p.pw.k,Math.round(p.pw.until-g.ct)]:0,p.powers||0,p.item||0,p.un||0,
          p.kt&&g.ct-p.kt<15000?[Math.round(p.kt-g.ct),p.dz?Math.round(p.dz-g.ct):0,p.kby||'']:0,Math.max(0,Math.round((p.safe||0)-g.ct))];}),
        fx:g.fx.map(f=>[f.id,f.k,f.x,f.y,Math.round(f.at),f.by,f.w]),k:g.kicked.slice(-12),
        o:g.orbs.map(o=>[o.id,o.k,o.x,o.y]),sl:g.slime.map(s=>[s.x,s.y,s.team,Math.round(s.end-g.ct),s.r||0]),ev:g.ev?[g.ev.k,Math.round(g.ev.s),Math.round(g.ev.e),g.ev.d]:0};
      if(g.end){const e=g.end;s.end={o:e.outcome,win:e.win,sc:e.scores,cn:e.counts,free:e.free,ta:e.tally,rv:e.shown?1:0,pz:e.prizes||[],
        me:e.players.map(p=>[p.id,p.firstOk,p.firstN,p.right,p.cells,p.steals,p.fixed,p.team,p.powers||0,p.rank,p.still.slice(0,3)])};}
      return s;
    };
    return g;
  }
  const points=(a,ct)=>{const out=[];if(Array.isArray(a))for(let i=0;i+4<=a.length;i+=4)out.push({t:ct+a[i],x:a[i+1],y:a[i+2],f:a[i+3]});return out;};
  /* Unpack a snapshot into objects (phones). */
  function unpack(s){
    return {...s,grid:gridFrom(s.g||''),
      p:(s.p||[]).map(a=>({id:a[0],name:a[1],team:a[2],seq:a[3],x:a[4],y:a[5],dx:a[6],dy:a[7],paint:a[8],q:a[9],rs:a[10],rk:a[11],cd:a[12],away:!!a[13],bot:!!a[14],dev:a[15],
        cells:a[16]||0,steals:a[17]||0,mv:a[18]||0,rt:a[19]||0,lt:a[20]||0,lx:a[21]??a[4],ly:a[22]??a[5],tr:points(a[23],s.ct),
        pw:Array.isArray(a[24])?{k:a[24][0],until:s.ct+a[24][1]}:null,powers:a[25]||0,item:a[26]||null,un:a[27]||0,
        kt:Array.isArray(a[28])?s.ct+a[28][0]:0,dz:Array.isArray(a[28])&&a[28][1]?s.ct+a[28][1]:0,kby:Array.isArray(a[28])?a[28][2]:'',safe:a[29]?s.ct+a[29]:0})),
      orbs:(s.o||[]).map(a=>({id:a[0],k:a[1],x:a[2],y:a[3]})),slime:(s.sl||[]).map(a=>({x:a[0],y:a[1],team:a[2],end:s.ct+a[3],r:a[4]||C.POW.slime.R})),ev:Array.isArray(s.ev)?{k:s.ev[0],s:s.ev[1],e:s.ev[2],d:s.ev[3]}:null,
      fx:(s.fx||[]).map(a=>({id:a[0],k:a[1],x:a[2],y:a[3],at:a[4],by:a[5],w:a[6]})),
      end:s.end?{...s.end,me:new Map((s.end.me||[]).map(a=>[a[0],{firstOk:a[1],firstN:a[2],right:a[3],cells:a[4],steals:a[5],fixed:a[6],team:a[7],powers:a[8]||0,rank:a[9]||0,still:a[10]||[]}]))}:null};
  }
  /* Dizzy stars over someone knocked at kt who really stopped at dz (their phone's word; until it is heard: about 1.5 s
     after the knock), on a screen showing time td: from the knock until STUN after they stopped. */
  function dazed(kt,dz,td){return kt>0&&td>=kt&&td<(dz||kt+1500)+C.KNOCK.STUN;}
  /* Snapshots: Supabase's free plan allows 100 messages a second, and every phone that receives one counts.
     The regular gap for this many phones, given how many messages a second the phones are sending up (up). */
  function snapGap(phones,up=0){const room=Math.max(20,C.NET.B-1-2*up);return Math.max(C.NET.MIN_S,Math.round((phones+1)*1000/room));}
  /* For n phones: how often each phone sends the points of its way (ug ms), how often the snapshot goes out (sg), how far
     apart its points may be when walking straight (pg), and how far behind the computer replays everyone — and so how
     far in the past phones draw the others (dl: a point must reach the computer (ug) and come back in a snapshot (sg)
     before it is drawn). Costs a second: each phone's message 2 (sent, received by the computer), each snapshot n + 1,
     answers and the rest about 1 + n/5. For the least delay ug/sg = √(2n/(n+1)). */
  function netPlan(n){
    n=Math.max(1,Math.round(n)||1);const N=C.NET,room=N.B-1-0.2*n,r=Math.sqrt(2*n/(n+1));
    let sg=Math.max(N.MIN_S,(2*n/r+n+1)/room*1000),ug=r*sg;
    if(sg<=N.MIN_S)ug=2*n*1000/(room-(n+1)*1000/sg);
    ug=Math.max(N.MIN_U,Math.ceil(ug/10)*10);sg=Math.ceil(sg/10)*10;
    return {ug,sg,dl:Math.max(C.DELAY,ug+sg+N.MARGIN),pg:Math.min(200,Math.max(80,Math.round(ug/60)*10))};
  }

  /* Results as a table (tab separated, pastes straight into Excel). Robots are left out. */
  function resultTable(end){
    const head=['名字 Name','队 Team','第一次就答对 First try','第一次答对率 %','一共答对 Right','答错 Wrong','订正 Fixed','还不会的题 Still wrong','涂了几格 Cells','抢了几格 Taken','道具 Powers'];
    const rows=end.players.filter(p=>!p.bot).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.name,C.TEAMS[p.team]?.zh||'',`${p.firstOk}/${p.firstN}`,p.firstN?Math.round(p.firstOk/p.firstN*100):'',
      p.right,p.wrong,p.fixed,p.still.map(i=>i+1).join(' '),p.cells,p.steals,p.powers||0]);
    return [head,...rows].map(r=>r.join('\t')).join('\n');
  }

  /* ── Network: Supabase Realtime (Phoenix websocket) for listening and the host's pushes; REST broadcast for phones'
     messages. (The same small client as the other games, kept separate so they never break each other.) ── */
  function createNet(cfg){
    const handlers=new Map(),joinRefs=new Map();let ws=null,ref=0,hb=null,closed=false,open=false,status=()=>{},downSince=Date.now();
    const raw=(topic,event,payload,jr)=>{if(open)ws.send(JSON.stringify({topic,event,payload,ref:String(++ref),join_ref:jr}));};
    const joinMsg=topic=>{const jr=String(++ref);joinRefs.set(topic,jr);raw('realtime:'+topic,'phx_join',{config:{broadcast:{self:false,ack:false},presence:{key:''},postgres_changes:[],private:false}},jr);};
    function connect(){
      ws=new WebSocket(cfg.url.replace(/^http/,'ws')+`/realtime/v1/websocket?apikey=${encodeURIComponent(cfg.key)}&vsn=1.0.0`);
      ws.onopen=()=>{open=true;for(const t of handlers.keys())joinMsg(t);clearInterval(hb);hb=setInterval(()=>raw('phoenix','heartbeat',{}),25000);status(true);};
      ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}
        if(m.event==='broadcast'){const h=handlers.get(String(m.topic).replace(/^realtime:/,''));if(h)h(m.payload.event,m.payload.payload);}
        else if(m.event==='phx_error'||m.event==='phx_close'){const t=String(m.topic).replace(/^realtime:/,'');if(!closed&&handlers.has(t))setTimeout(()=>handlers.has(t)&&joinMsg(t),1000);}};
      ws.onclose=()=>{if(open)downSince=Date.now();open=false;clearInterval(hb);status(false);setTimeout(()=>{if(!closed)connect();},1000);};
      ws.onerror=()=>{};
    }
    return {
      join(topic,fn){handlers.set(topic,fn);if(!ws)connect();else if(open)joinMsg(topic);},
      leave(topic){if(open&&joinRefs.has(topic))raw('realtime:'+topic,'phx_leave',{},joinRefs.get(topic));handlers.delete(topic);joinRefs.delete(topic);},
      push(topic,event,payload){if(!open)return false;raw('realtime:'+topic,'broadcast',{type:'broadcast',event,payload},joinRefs.get(topic));return true;},
      post(topic,event,payload){return fetch(cfg.url+'/realtime/v1/api/broadcast',{method:'POST',keepalive:true,headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify({messages:[{topic,event,payload}]})}).then(r=>r.ok,()=>false);},
      onStatus(fn){status=fn;if(open)fn(true);},
      downFor(){return open?0:Date.now()-downSince;},
      close(){closed=true;clearInterval(hb);ws?.close();}
    };
  }
  /* Same interface inside one browser (?local): tabs talk through BroadcastChannel, for testing without the cloud. */
  // (lag: test only — every message arrives this many ms late, give or take 30 %, like a phone on a slow network)
  function createLocalNet(lag=0,loss=0){
    const chans=new Map(),now=(topic,event,payload)=>{const c=new BroadcastChannel('paint:'+topic);c.postMessage({event,payload});c.close();};
    const send=(topic,event,payload)=>{if(loss>0&&Math.random()<loss)return true;if(lag>0){const copy=JSON.parse(JSON.stringify(payload));setTimeout(()=>now(topic,event,copy),lag*(0.7+Math.random()*0.6));}else now(topic,event,payload);return true;};
    return {
      join(topic,fn){const c=new BroadcastChannel('paint:'+topic);c.onmessage=e=>fn(e.data.event,e.data.payload);chans.set(topic,c);},
      leave(topic){chans.get(topic)?.close();chans.delete(topic);},
      push:send,post:(t,e,p)=>Promise.resolve(send(t,e,p)),onStatus:fn=>fn(true),downFor:()=>0,close(){for(const c of chans.values())c.close();}
    };
  }

  /* GitHub Pages lets a browser keep a page for 10 minutes. At start-up, ask for this page again (skipping every cache);
     if it carries a newer version, switch to it once (unless busy() says not now). Returns this page's version. */
  function latestVersion(){
    if(typeof fetch==='undefined'||typeof location==='undefined')return Promise.resolve('');
    return fetch(location.pathname+'?fresh='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'')
      .then(t=>(/name="paint-version" content="([0-9a-f]{7})"/.exec(t)||[])[1]||'').catch(()=>'');
  }
  function freshen(busy=()=>false,onNewer){
    if(typeof document==='undefined')return '';
    const ver=document.querySelector('meta[name="paint-version"]')?.content||'';
    if(!/^[0-9a-f]{7}$/.test(ver)||/[?&]local\b/.test(location.search))return ver;
    latestVersion().then(v=>{
      if(!v||v===ver)return;if(busy()){onNewer?.(v);return;}
      let tried='';try{tried=sessionStorage.getItem('lumi-paint-upd')||'';}catch{}
      if(tried===v){onNewer?.(v);return;}
      try{sessionStorage.setItem('lumi-paint-upd',v);}catch{}
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);
    });
    return ver;
  }

  /* ── Sound lives in audio.js (PaintAudio); without it (the tests) these do nothing. ── */
  const PA=()=>root.PaintAudio;
  const sfx=new Proxy({},{get:(_,k)=>k==='unlock'?()=>PA()?.unlock():()=>PA()?.sfx(k)});
  /* Every button shows it was pressed: it squashes (class "pressed", also on iPhones), a tiny tick, a short buzz on Android. */
  function pressFeedback(){
    if(typeof document==='undefined')return;
    const sel='button,.btn,[role="button"]';let held=null;
    const off=()=>{if(held){held.classList.remove('pressed');held=null;}};
    document.addEventListener('pointerdown',e=>{const b=e.target.closest?.(sel);if(!b||b.disabled)return;off();held=b;b.classList.add('pressed');
      if(b.hasAttribute('data-quiet'))return;sfx.unlock();sfx.tap();if(navigator.vibrate)try{navigator.vibrate(8);}catch{}},true);
    for(const ev of ['pointerup','pointercancel','dragstart'])document.addEventListener(ev,off,true);
    document.addEventListener('touchstart',()=>{},{passive:true});
  }

  const api={C,clamp,rng,pickRoom,lenMs,layout,cellOf,cellXY,newGrid,hits,walk,speedK,spray,spawnAt,gridStr,gridFrom,snapDir,unit,inSlime,throwTo,ORB_SPOTS,botValue,createGame,unpack,snapGap,netPlan,dazed,inRain,finalK,stormAt,wipeStorm,stormHits,resultTable,
    createNet,createLocalNet,freshen,latestVersion,pressFeedback,sfx};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.PaintGame=api;
})(globalThis);
