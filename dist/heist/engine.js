/* 午夜怪盗 NIGHT HEIST — the rules, shared by the teacher's console (host.js) and the students' phones (player.js).
   Everyone plays alone. An open square at night with a safe house in each corner, four small obstacles to dodge round
   (two fountains, two bushes) and vaults in three rings: bronze near the safe houses (+1 gem), silver (+2) and gold in
   the middle (+4) — the further from home, the richer, and the longer and more dangerous the way back. Walk up to a
   vault and crack it (= answer a question, no time limit; while you are inside a vault nobody can touch you). The gems
   only count once you carry them into a safe house: on the way, anyone can dash into you and grab half of what you
   carry. Banked gems can never be taken. The leader (the most banked gems) is "wanted": robbing them gives one more.
   Dashing needs a charge, and charges come only from right answers (1 each, at most 2): waiting outside a safe house to
   rob people without answering doesn't work. Fair play: a robbed thief has 3 s of shield, the same thief can't rob the
   same person again for 10 s, coming out of a vault after a right answer gives 1.5 s to get away, and nobody can be
   robbed in the ring round a safe house.
   Skills (2026-11-30, the teacher's ideas): banking 3 gems or more gives one (one at a time): shield 8 s (nothing can
   touch you), invisible 5 s (other phones don't show you, nobody can rob or hit you; a dash ends it), speed boots 5 s,
   a banana skin (the first enemy on it slips: 1.5 s still and 1 gem dropped), slime (a puddle for 5 s, enemies in it
   are slow), the police car (point a line: it turns red for 1 s with a siren, then a car drives along it right across
   the square; whoever it hits drops everything they carry and stands still 5 s). Dropped gems lie on the ground for
   anyone to pick up (30 s).
   More thrill (2026-11-30, "还是没那么刺激"): every ~50 s an event, announced 3 s ahead — gem rain (gems all over the
   ground), a super vault in the middle (+10 to the first right answer), a police sweep (cars cross the square on their
   own), a blackout (phones only see round their own thief). The last 60 s: only one safe house stays open, the doors
   lose their protection and every vault gives double. Thieves carrying 6 gems or more glow (a target for everyone);
   robbing the same person again waits only 5 s; everyone starts with one dash.
   The teacher's computer is the referee: it runs createGame, checks every answer (phones never get the answers), moves
   everyone else between messages and decides every steal and hit. A phone walks its own thief and is trusted with where
   it is; it tells the computer when it starts, stops or turns; everyone else is drawn from the snapshots. */
(root=>{
  'use strict';
  const W=1200,H=675;
  const C={W,H,
    R:18,                                   // a thief's size
    SPEED:220,                              // px a second
    SLOW:{PER:0.03,MIN:0.55},               // each gem carried: 3 % slower (at most 45 % slower) — greed has a price
    DASH:{T:220,SPEED:700,COOL:1000,REACH:22,MAX:2,START:1},   // a dash: 0.22 s, about 150 px; touching someone (plus REACH) robs them;
                                            // each dash uses a charge (one a right answer, at most 2), missed or not
    STEAL:{PART:0.5,SHIELD:3000,PAIR:5000,BOUNTY:1},
    OUT:1500,                               // just out of a vault with gems: 1.5 s nobody can rob you
    GEMS:{TIER:[0,1,2,4],STREAK:3,BONUS:1}, // a vault's gems by its ring (bronze, silver, gold); every third right answer in a row: 1 more
    VAULT:{R:20,REACH:64,REFILL:[0,[5000,7000],[6000,9000],[9000,12000]],LOCK:6000,COOL:2500},   // (2026-11-30: more vaults, filled again sooner — 「盒子不够」)   // a wrong answer: that vault is locked for you 6 s, and no vault for 2.5 s
    SAFE:[[95,95],[1105,95],[95,580],[1105,580]],SAFE_R:82,GUARD:50,   // GUARD: the ring round a safe house where nobody can be robbed
    OBST:[[420,200,52,'f'],[780,200,52,'b'],[420,475,52,'b'],[780,475,52,'f']],   // the obstacles: x, y, radius, f fountain / b bush (52: 「水池太小」, 2026-11-30)
    // where vaults stand ([x, y, ring]: 1 bronze, 2 silver, 3 gold), the first ones first; 16 for a small class, 36 at most
    SPOTS:[[600,337,3],[420,337,2],[780,337,2],[250,130,1],[950,545,1],[950,130,1],[250,545,1],[535,160,2],[665,515,2],[130,290,1],[1070,385,1],
      [600,240,3],[535,515,2],[665,160,2],[1070,290,1],[130,385,1],[380,60,1],[820,615,1],[820,60,1],[380,615,1],[600,435,3],[300,337,2],[900,337,2],[600,40,1],
      [505,337,3],[695,337,3],[300,215,2],[900,215,2],[300,460,2],[900,460,2],[600,630,1],[180,205,1],[1020,205,1],[180,470,1],[1020,470,1],[480,60,1]],
    SKILL:{GET:3,LIST:['shield','invis','boots','banana','slime','police'],SHIELD:8000,INVIS:5000,BOOTS:{T:5000,K:1.6},
      BANANA:{R:22,STUN:1500,LIFE:45000},SLIME:{R:60,T:5000,K:0.4},POLICE:{WARN:1000,SPEED:1100,HALF:32,BODY:12,LEN:50,STUN:5000,CLAIM:140}},
    DROP:{LIFE:30000,MAX:110,R:10},         // gems on the ground: 30 s, at most 110, picked up by walking over them
    // (2026-12-03, 「还是少了什么乐趣」) the leader carries a bounty: robbing them gives BASE more (UP more each time they
    // bank, at most MAX) and the rest of their sack bursts onto the ground; levels: every XP right answers or robberies
    // in a row of luck give a level (Lv2 a little faster, Lv3 a longer dash, Lv4 +1 gem a vault and fire on the head),
    // being robbed or hit by a police car loses one; BIG gems in one robbery is a 大劫案
    BOUNTY:{BASE:5,UP:1,MAX:12},LVL:{XP:2,MAX:4,SPEED:1.1,DASH:340,GEM:1},BIG:5,
    // (2026-12-03) patrolling guards: a torch in front; a thief carrying gems in the light is chased, and caught when the
    // guard touches them: handcuffed on the spot until they answer a question right (nobody can touch them meanwhile)
    COP:{R:16,SPEED:105,CHASE:190,SEE:{LEN:170,HALF:0.5},CATCH:30,LOSE:280,MAXCHASE:7000,IGNORE:10000,FREE:2000,WRONG:3000,SLIP:3000,CAR:5000,FINAL:1.2,
      LOOPS:[[[300,140],[600,115],[900,140],[965,337],[900,540],[600,565],[300,540],[235,337]],
        [[600,250],[700,337],[600,425],[500,337]],
        [[900,540],[600,565],[300,540],[235,337],[300,140],[600,115],[900,140],[965,337]],
        [[250,337],[600,285],[950,337],[600,392]],
        [[600,115],[965,337],[600,565],[235,337]]]},
    GLOW:6,                                 // carrying this many: you glow (everyone sees a target)
    FINAL:{T:60000,X:2},                    // the last 60 s: one safe house open, no door protection, every vault gives ×2
    // events: the first at 45 s, then every 45–55 s (none in the last 60 s), each announced WARN ms ahead
    EVENT:{FIRST:45000,EVERY:[45000,55000],WARN:3000,LIST:['rain','super','sweep','dark'],
      RAIN:{T:8000,EVERY:240},SUPER:{GEMS:10,T:25000},SWEEP:{T:10000,EVERY:1300,STUN:3000},DARK:{T:10000,R:170}},
    LOOKS:6,                                // the old six thief looks (2026-11-29); still read, the dress-up code replaced them
    // (2026-12-03) dress-up: an 8-character code — gender m/f, hair 0–4, hair colour 0–7, top 0–3, top colour 0–9,
    // bottom 0–2, bottom colour 0–9, face 0 mask / 1 sunglasses / 2 face mask / 3 nothing. Codex's layered pictures, img/av/.
    AV:{HAIR:5,HAIRC:8,TOP:4,CLOTH:10,BOTTOM:3,FACE:4},
    COUNT:3000,AWAY:10000,MAX_PLAYERS:40,MINUTES:[3,7],LAST:60000,MOVE_OK:260,   // MOVE_OK: a phone's place is taken unless it is this far off
    COLORS:['#ff5c7a','#3dd6ff','#ffd23f','#7dff6b','#ff9a3d','#c08bff','#ff6bd6','#3dffc8','#6b9bff','#ffffff','#ffb3a1','#b8ff3d'],
    BOT:[4000,9000]                         // a robot answers in 4–13 s
  };
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  /* Room numbers count up from 0001: the smallest one nobody is using. */
  function pickRoom(used){for(let n=1;n<10000;n++){const c=String(n).padStart(4,'0');if(!used.has(c))return c;}return '0001';}
  function lenMs(len){const m=Number(len);return m>=1&&m<=30?Math.round(m*60000):300000;}

  /* ── The square: walking stays on the map and out of the obstacles (the same on every screen) ── */
  function confine(x,y){
    const r=C.R;x=clamp(x,r,W-r);y=clamp(y,r,H-r);
    for(const [ox,oy,or] of C.OBST){const dx=x-ox,dy=y-oy,d=Math.hypot(dx,dy),m=or+r;if(d>=m)continue;
      if(d>0.001){x=ox+dx/d*m;y=oy+dy/d*m;}else y=oy-m;}
    return {x,y};
  }
  // d px along (dx,dy), in small steps
  function walk(x,y,dx,dy,d){let p={x,y};if(!(d>0)||(!dx&&!dy))return confine(x,y);const n=Math.ceil(d/12);for(let i=0;i<n;i++)p=confine(p.x+dx*d/n,p.y+dy*d/n);return p;}
  const speed=(bag,lvl)=>C.SPEED*Math.max(C.SLOW.MIN,1-C.SLOW.PER*(bag||0))*((lvl||1)>=2?C.LVL.SPEED:1);
  // inside an enemy's slime puddle (the one who dropped it is not slowed)
  const inSlime=(traps,x,y,id,t)=>!!traps&&traps.some(s=>s.k==='s'&&s.by!==id&&t<s.t1&&(x-s.x)**2+(y-s.y)**2<C.SKILL.SLIME.R**2);
  // how fast a thief walks now: speed boots (fast whatever the bag), an enemy's slime (slow; a shield keeps it off)
  function pace(p,t,traps){let v=(p.boost||0)>t?C.SPEED*C.SKILL.BOOTS.K*((p.lvl||1)>=2?C.LVL.SPEED:1):speed(p.bag,p.lvl);if(!((p.sh||0)>t)&&inSlime(traps,p.x,p.y,p.id,t))v*=C.SKILL.SLIME.K;return v;}
  // a dash {x,y,dx,dy,t0}: where it is at time t
  const dashT=d=>d.T||C.DASH.T;
  const dashLen=lvl=>(lvl||1)>=3?C.LVL.DASH:C.DASH.T;   // Lv3: a longer dash
  const dashPos=(d,t)=>walk(d.x,d.y,d.dx,d.dy,C.DASH.SPEED*clamp(t-d.t0,0,dashT(d))/1000);
  /* The police car's way: the line through (x,y) pointing at a, from the edge behind to the edge in front (60 px past). */
  function policePath(x,y,a){
    const dx=Math.cos(a),dy=Math.sin(a),M=60;let t0=-1e9,t1=1e9;
    for(const [p,d,lo,hi] of [[x,dx,-M,W+M],[y,dy,-M,H+M]]){if(Math.abs(d)<1e-6)continue;let a1=(lo-p)/d,a2=(hi-p)/d;if(a1>a2)[a1,a2]=[a2,a1];t0=Math.max(t0,a1);t1=Math.min(t1,a2);}
    return {x0:Math.round(x+dx*t0),y0:Math.round(y+dy*t0),x1:Math.round(x+dx*t1),y1:Math.round(y+dy*t1)};
  }
  // where a police car is at t (null before it starts driving)
  const carAt=(c,t)=>{if(t<c.t0)return null;const k=clamp((t-c.t0)/Math.max(1,c.t1-c.t0),0,1);return {x:c.x0+(c.x1-c.x0)*k,y:c.y0+(c.y1-c.y0)*k,k};};
  /* Does a police car hit a thief standing at (x,y) at time t? Exactly the red band drawn on the screens (HALF each side
     of the line), measured to the middle of the thief's body (BODY px above where they stand), and the car must be
     there (along the line within its half length). (2026-11-30: the first check reached 18 px past the band and measured
     at the feet — students outside the band were hit.) */
  function carHits(c,t,x,y){
    const P=carAt(c,t);if(!P||P.k>=1)return false;
    const L=Math.hypot(c.x1-c.x0,c.y1-c.y0)||1,ux=(c.x1-c.x0)/L,uy=(c.y1-c.y0)/L,rx=x-P.x,ry=y-C.SKILL.POLICE.BODY-P.y;
    return Math.abs(rx*ux+ry*uy)<C.SKILL.POLICE.LEN&&Math.abs(rx*uy-ry*ux)<C.SKILL.POLICE.HALF;
  }
  const copSpeed=(c,final)=>(c.st===1?C.COP.CHASE:C.COP.SPEED)*(final?C.COP.FINAL:1);
  const inSafe=(x,y)=>C.SAFE.some(([sx,sy])=>(x-sx)**2+(y-sy)**2<C.SAFE_R**2);
  // which safe house a place is in (-1: none)
  const safeAt=(x,y)=>C.SAFE.findIndex(([sx,sy])=>(x-sx)**2+(y-sy)**2<C.SAFE_R**2);
  const inGuard=(x,y)=>C.SAFE.some(([sx,sy])=>(x-sx)**2+(y-sy)**2<(C.SAFE_R+C.GUARD)**2);
  const nearestSafe=(x,y)=>C.SAFE.reduce((a,s)=>Math.hypot(s[0]-x,s[1]-y)<Math.hypot(a[0]-x,a[1]-y)?s:a);
  const vaultCount=n=>clamp(Math.round(10+n*0.8),16,C.SPOTS.length);
  const AV_RE=/^[mf][0-4][0-7][0-3][0-9][0-2][0-9][0-3]$/;
  const randomLook=(r=Math.random)=>{const n=k=>Math.floor(r()*k),A=C.AV;return (r()<0.5?'m':'f')+n(A.HAIR)+n(A.HAIRC)+n(A.TOP)+n(A.CLOTH)+n(A.BOTTOM)+n(A.CLOTH)+n(A.FACE);};
  const look=v=>{if(typeof v==='string'&&AV_RE.test(v))return v;const n=Math.floor(Number(v));return Number.isFinite(n)?((n%C.LOOKS)+C.LOOKS)%C.LOOKS:0;};
  const unit=(dx,dy)=>{dx=Number(dx)||0;dy=Number(dy)||0;const l=Math.hypot(dx,dy);return l>0.01?[dx/l,dy/l]:[0,0];};

  /* Robots find their way round the obstacles on a grid of 25 px squares (a search from the goal). */
  const CELL=25,GX=Math.ceil(W/CELL),GY=Math.ceil(H/CELL);let navOpen=null;
  function nav(){if(navOpen)return navOpen;navOpen=new Uint8Array(GX*GY);
    for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const x=i*CELL+CELL/2,y=j*CELL+CELL/2,p=confine(x,y);navOpen[j*GX+i]=Math.abs(p.x-x)<0.5&&Math.abs(p.y-y)<0.5?1:0;}
    return navOpen;}
  function route(x,y,tx,ty){
    const open=nav(),cell=(x,y)=>clamp(Math.floor(y/CELL),0,GY-1)*GX+clamp(Math.floor(x/CELL),0,GX-1);
    const a=cell(x,y),b=cell(tx,ty);if(a===b)return {x:tx,y:ty};
    const prev=new Int32Array(GX*GY).fill(-1);prev[b]=b;const q=[b];
    for(let h=0;h<q.length&&prev[a]<0;h++){const c=q[h],cx=c%GX,cy=(c-cx)/GX;
      for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=cx+ox,ny=cy+oy;if(nx<0||ny<0||nx>=GX||ny>=GY)continue;
        const n=ny*GX+nx;if(prev[n]>=0||(!open[n]&&n!==a))continue;if(ox&&oy&&(!open[cy*GX+nx]||!open[ny*GX+cx]))continue;prev[n]=c;q.push(n);}}
    if(prev[a]<0)return {x:tx,y:ty};
    let c=a;for(let k=0;k<3&&c!==b;k++)c=prev[c];
    return c===b?{x:tx,y:ty}:{x:(c%GX)*CELL+CELL/2,y:Math.floor(c/GX)*CELL+CELL/2};
  }

  /* A wrong answer for a bot (a number that is never an option, or text no answer key accepts). */
  function botValue(q,ok){if(q.type==='fill')return ok?(q.accept||[''])[0]:'\u0000';return ok?q.answer:[0];}

  /* ── The game (runs on the teacher's computer) ── */
  function createGame(opt={}){
    const rnd=opt.rng||Math.random,check=opt.check||(()=>false),clock=opt.now||(()=>Date.now());
    const g={ph:'lobby',paused:'',cd:0,ct:0,len:5,qs:[],players:new Map(),kicked:[],seq:0,vaults:[],fx:[],id:1,leader:'',lastCall:false,
      traps:[],drops:[],cars:[],qStat:[],end:null,tally:{right:0,steals:0,banked:0,opened:0,skills:0},
      final:-1,ev:null,nextEv:1e12,lastEv:'',evTick:0,bounty:C.BOUNTY.BASE,hist:[],histAt:0,hl:{},cops:[]};
    const here=p=>p.bot||!p.away;
    const live=()=>g.ph==='play';
    const order=()=>[...g.players.values()].sort((a,b)=>a.seq-b.seq);
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
    function fx(k,x,y,by='',w=''){g.fx.push({id:g.id++,k,x:Math.round(x),y:Math.round(y),at:g.ct,by,w:String(w)});}
    g.vault=id=>g.vaults.find(v=>v.id===id);
    const stunned=p=>(p.stun||0)>g.ct;
    const guarded=p=>(p.sh||0)>g.ct;               // a shield: nothing can rob or hit you
    const hidden=p=>(p.inv||0)>g.ct;               // invisible: nobody can rob you or hit you with a police car
    // everyone starts in a safe house (one of the four corners in turn)
    function home(p,i){const [sx,sy]=C.SAFE[i%4],k=Math.floor(i/4),a=k*2.1+(i%4)*1.57,r=Math.min(C.SAFE_R-26,(k%4)*16);const q=confine(sx+Math.cos(a)*r,sy+Math.sin(a)*r);p.x=q.x;p.y=q.y;}

    /* Each thief gets the questions in their own shuffled order; a wrong one comes back after three others. */
    function ready(p,i){
      Object.assign(p,{bag:0,score:0,stole:0,steals:0,lost:0,opened:0,banked:0,in:0,sh:0,dash:null,dcd:0,cd:0,charges:C.DASH.START,dashes:0,dx:0,dy:0,fx:1,fy:0,mseq:0,rs:0,rk:-1,gain:0,streak:0,
        skill:'',lastSkill:'',boost:0,inv:0,stun:0,used:0,picked:0,lvl:1,xp:0,cuff:0,cwait:0,caught:0,
        pairs:new Map(),queue:shuffle(g.qs.map((_,k)=>k)),st:{first:new Map(),fixed:new Set(),right:0,wrong:0},bt:{next:0,ans:0,greed:3+Math.floor(rnd()*6),mean:0.15+rnd()*0.5,mode:'',goal:null,got:0}});
      p.q=p.queue.length?p.queue.shift():-1;home(p,i);
    }
    g.setQuestions=list=>{g.qs=list.slice();};
    g.join=(id,name,o={})=>{
      id=String(id||'');if(!id)return null;let p=g.players.get(id);
      if(!p){if(g.players.size>=C.MAX_PLAYERS)return null;const seq=g.seq++;
        p={id,name:String(name||'').trim().slice(0,24)||'?',seq,col:seq%C.COLORS.length,av:o.av!=null?look(o.av):randomLook(rnd),bot:!!o.bot,dev:o.dev||'',lv:o.lv||'',seen:clock(),away:false,x:0,y:0};
        g.players.set(id,p);if(g.ph!=='lobby')ready(p,g.players.size-1);}
      else{if(name)p.name=String(name).trim().slice(0,24);if(o.dev)p.dev=o.dev;if(o.av!=null)p.av=look(o.av);p.seen=clock();p.away=false;}
      g.kicked=g.kicked.filter(k=>k!==id);
      return p;
    };
    g.kick=id=>{const p=g.players.get(id);if(p&&p.in)leave(p);if(g.players.delete(id))g.kicked.push(id);};
    g.input=m=>{
      if(!m||!m.id)return null;
      if(m.k==='join')return g.join(m.id,m.name,{dev:m.dev,lv:m.lv,av:m.av});
      const p=g.players.get(m.id);if(!p)return null;
      p.seen=clock();p.away=false;
      switch(m.k){
        case 'hi':return p;
        case 'av':p.av=look(m.av);return p;   // a new look (the waiting screen)
        case 'bye':p.seen=0;p.away=true;if(g.ph==='lobby')g.players.delete(p.id);else if(p.in)leave(p);return p;
        case 'mv':return move(p,m)?p:null;
        case 'dash':return dash(p,m)?p:null;
        case 'open':return open(p,Number(m.v))?p:null;
        case 'ans':return answer(p,m)?p:null;
        case 'leave':return leave(p)?p:null;
        case 'use':return useSkill(p,m)?p:null;
        case 'hit':return policeHit(p,m)?p:null;
      }
      return null;
    };
    /* Students silent for 10 s have left (phones say "hi" every 4 s): gone from the lobby; in a game they stand still
       (and anything they carry can still be taken) and leave any vault. */
    g.sweep=()=>{let changed=false;const t=clock();
      for(const p of [...g.players.values()]){if(p.bot)continue;const away=t-p.seen>C.AWAY;
        if(away&&g.ph==='lobby'){g.players.delete(p.id);changed=true;}
        else if(away!==p.away){p.away=away;if(away){p.dx=p.dy=0;if(p.in)leave(p);}changed=true;}}
      return changed;};

    /* Walking. The phone is trusted with where its thief is (unless it is far off: an old message). Its message carries
       the phone's game time, which runs a little behind this computer's; about half the gap is the trip here, so half
       of it is walked on. Standing still after a police car or a banana: the place is not taken. */
    function where(p,m){const x=Number(m.x),y=Number(m.y);if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x-p.x,y-p.y)>C.MOVE_OK)return {x:p.x,y:p.y};return confine(x,y);}
    function move(p,m){
      const s=Number(m.s)||0;if(s<=p.mseq)return false;p.mseq=s;if(p.cuff){p.dx=p.dy=0;return true;}
      const [dx,dy]=unit(m.dx,m.dy);p.dx=dx;p.dy=dy;if(dx||dy){p.fx=dx;p.fy=dy;}
      if(!live()||p.in||p.dash||stunned(p))return true;
      const at=where(p,m),lag=clamp(g.ct-(Number(m.t)||g.ct),0,600)/2,q=walk(at.x,at.y,dx,dy,pace({...p,...at},g.ct,g.traps)*lag/1000);p.x=q.x;p.y=q.y;return true;
    }
    /* A dash, from where the phone was when it started (t, by the phone's game clock). It needs a charge; it ends invisibility. */
    function dash(p,m){
      if(!live()||p.in||p.cuff||p.dash||stunned(p)||!(p.charges>0))return false;
      const t=Number(m.t),t0=Number.isFinite(t)?clamp(t,g.ct-300,g.ct):g.ct;if(t0<p.dcd-80)return false;
      let [dx,dy]=unit(m.dx,m.dy);if(!dx&&!dy){dx=p.fx;dy=p.fy;}
      const at=m.x!=null?where(p,m):{x:p.x,y:p.y};
      p.dash={x:at.x,y:at.y,dx,dy,t0,ck:t0,hit:'',T:dashLen(p.lvl)};p.dcd=t0+C.DASH.COOL;p.fx=dx;p.fy=dy;p.charges--;p.dashes++;p.inv=0;
      return true;
    }
    g.dash=(id,dx,dy)=>{const p=g.players.get(id);return !!p&&dash(p,{dx,dy,t:g.ct});};
    /* Cracking a vault: stand next to a ready one (not locked for you after a wrong answer). Inside, nobody can touch you. */
    function open(p,id){
      const v=g.vault(id);
      if(!live()||!v||p.in||p.cuff||p.dash||stunned(p)||p.q<0||v.st!==0||g.ct<p.cd||(v.lock[p.id]||0)>g.ct)return false;
      if(dist(p,v)>C.VAULT.REACH+40)return false;   // (a little more than the phone allows: this computer sees the walk a moment late)
      v.st=1;v.by=p.id;p.in=v.id;p.x=v.x;p.y=v.y;p.dx=p.dy=0;p.bt.ans=0;
      return true;
    }
    g.open=(id,v)=>{const p=g.players.get(id);return !!p&&open(p,v);};
    function leave(p){const v=g.vault(p.in);if(!p.in)return false;if(v&&v.by===p.id){v.st=0;v.by='';}p.in=0;return true;}
    function answer(p,m){
      if(p.cuff)return freeing(p,m);
      if(!live()||!p.in||p.q<0||Number(m.q)!==p.q)return false;
      const v=g.vault(p.in),i=p.q,ok=!!check(g.qs[i],m.v),S=g.qStat[i];S.tries++;if(!ok)S.wrong++;
      if(!p.st.first.has(i)){p.st.first.set(i,ok);S.first++;if(!ok)S.firstWrong++;}
      else if(ok&&p.st.first.get(i)===false)p.st.fixed.add(i);
      p.gain=0;p.in=0;
      if(ok){p.st.right++;g.tally.right++;p.streak++;
        // the super vault (an event): 10; the last 60 s: double
        p.gain=(v?.super?C.EVENT.SUPER.GEMS:C.GEMS.TIER[v?.tier||1])*(g.final>=0?C.FINAL.X:1)+(p.streak%C.GEMS.STREAK===0?C.GEMS.BONUS:0)+(p.lvl>=4?C.LVL.GEM:0);p.bag+=p.gain;levelUp(p);p.opened++;g.tally.opened++;
        if(v?.super){v.super=false;fx('super',v.x,v.y,p.id,p.gain);}
        p.charges=Math.min(C.DASH.MAX,(p.charges||0)+1);
        p.sh=Math.max(p.sh,g.ct+C.OUT);p.queue.push(i);
        if(v){const R=C.VAULT.REFILL[v.tier||1];v.st=2;v.by='';v.next=g.ct+R[0]+rnd()*(R[1]-R[0]);fx('open',v.x,v.y,p.id,p.gain);}}
      else{p.st.wrong++;p.streak=0;p.xp=0;p.cd=g.ct+C.VAULT.COOL;p.queue.splice(Math.min(3,p.queue.length),0,i);
        if(v){v.st=0;v.by='';v.lock[p.id]=g.ct+C.VAULT.LOCK;fx('alarm',v.x,v.y,p.id);}}
      p.q=p.queue.length?p.queue.shift():-1;p.rs++;p.rk=ok?1:0;
      return true;
    }
    /* Handcuffed by a guard: a right answer frees you (2 s nobody can catch or rob you); a wrong one waits 3 s. */
    function freeing(p,m){
      if(!live()||p.q<0||Number(m.q)!==p.q||g.ct<(p.cwait||0))return false;
      const i=p.q,ok=!!check(g.qs[i],m.v),S=g.qStat[i];S.tries++;if(!ok)S.wrong++;
      if(!p.st.first.has(i)){p.st.first.set(i,ok);S.first++;if(!ok)S.firstWrong++;}else if(ok&&p.st.first.get(i)===false)p.st.fixed.add(i);
      p.gain=0;
      if(ok){p.st.right++;g.tally.right++;p.cuff=0;p.cwait=0;p.sh=Math.max(p.sh||0,g.ct+C.COP.FREE);p.charges=Math.min(C.DASH.MAX,(p.charges||0)+1);p.queue.push(i);fx('free',p.x,p.y,p.id);}
      else{p.st.wrong++;p.cwait=g.ct+C.COP.WRONG;p.queue.splice(Math.min(3,p.queue.length),0,i);}
      p.q=p.queue.length?p.queue.shift():-1;p.rs++;p.rk=ok?11:10;
      if(p.q<0){p.cuff=0;}   // (no question left: let them go)
      return true;
    }
    g.answer=(id,q,v)=>{const p=g.players.get(id);return !!p&&answer(p,{q,v});};

    /* Robbing: who can be robbed, and the robbery itself (half the bag, rounded up; one more from the wanted leader). */
    // (the last 60 s: the doors lose their protection — only being inside the open safe house keeps you safe)
    const doorSafe=q=>g.final>=0?safeAt(q.x,q.y)===g.final:inGuard(q.x,q.y);
    const stealable=(p,q)=>q!==p&&!q.in&&!q.cuff&&q.bag>0&&!guarded(q)&&!hidden(q)&&!doorSafe(q)&&g.ct-(p.pairs.get(q.id)??-1e9)>=C.STEAL.PAIR;
    g.stealable=(a,b)=>{const p=g.players.get(a),q=g.players.get(b);return !!p&&!!q&&stealable(p,q);};
    function steal(p,q){
      const n=Math.max(1,Math.ceil(q.bag*C.STEAL.PART)),bounty=q.id===g.leader,bonus=bounty?g.bounty:0;
      q.bag-=n;q.lost+=n;q.sh=g.ct+C.STEAL.SHIELD;p.bag+=n+bonus;p.stole+=n+bonus;p.steals++;p.pairs.set(q.id,g.ct);g.tally.steals++;
      fx('steal',q.x,q.y,p.id,`${q.id}|${n}|${bonus}`);
      if(bounty){if(q.bag>0)drop(q,q.bag);g.bounty=C.BOUNTY.BASE;}   // the bounty is claimed: the leader's sack bursts
      levelUp(p);levelDown(q);
      highlight('steal',n+bonus,{by:p.id,vid:q.id,n,bonus,x:q.x,y:q.y},[p.id,q.id]);
    }

    /* ── Levels ── */
    function levelUp(p){if(p.lvl>=C.LVL.MAX)return;p.xp=(p.xp||0)+1;if(p.xp>=C.LVL.XP){p.lvl++;p.xp=0;fx('lvl',p.x,p.y,p.id,p.lvl);}}
    function levelDown(p){p.xp=0;if(p.lvl>1){p.lvl--;fx('lvldn',p.x,p.y,p.id,p.lvl);}}
    g.levelUp=id=>{const p=g.players.get(id);if(p)levelUp(p);};
    /* ── 今晚最精彩: where everyone was over the last 3 s (every 150 ms), copied when something worth replaying happens;
       the best robbery, the best escape (a big sack banked) and the latest bank in the last 10 s are kept. ── */
    function record(t){if(t<g.histAt)return;g.histAt=t+150;g.hist.push([t,order().filter(p=>!p.in).map(p=>[p.id,Math.round(p.x),Math.round(p.y),p.bag||0,p.fx<0?-1:1])]);
      while(g.hist.length&&g.hist[0][0]<t-3200)g.hist.shift();}
    function highlight(k,score,info,ids){const o=g.hl[k];if(o&&o.score>score)return;
      g.histAt=0;record(g.ct);
      g.hl[k]={k,score,at:g.ct,...info,ids,frames:g.hist.filter(f=>f[0]>=g.ct-3000).map(f=>[f[0],f[1].map(a=>a.slice())])};}
    /* ── Skills ── got by banking 3 gems or more (one at a time, a different one from the last). */
    function giveSkill(p){const opts=C.SKILL.LIST.filter(k=>k!==p.lastSkill);p.skill=opts[Math.floor(rnd()*opts.length)];p.lastSkill=p.skill;p.bt.got=g.ct;fx('skill',p.x,p.y,p.id,p.skill);}
    g.giveSkill=(id,k)=>{const p=g.players.get(id);if(p){p.skill=k;p.bt.got=g.ct;}};   // (tests and trying things out)
    // gems knocked out of someone lie on the ground round them (anyone can pick them up)
    function drop(p,n){
      for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,r=28+rnd()*36,q=confine(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r);
        g.drops.push({id:g.id++,x:Math.round(q.x),y:Math.round(q.y),t0:g.ct,t1:g.ct+C.DROP.LIFE});}
      while(g.drops.length>C.DROP.MAX)g.drops.shift();
      p.bag-=n;p.lost+=n;
    }
    function busted(q,c,t){c.hit.push(q.id);const n=q.bag;if(n>0)drop(q,n);levelDown(q);q.stun=t+(c.stun||C.SKILL.POLICE.STUN);q.dx=q.dy=0;q.dash=null;fx('busted',q.x,q.y,c.by,`${q.id}|${n}`);}
    // a student's phone says a police car hit them: believed if this computer has them near that car's line
    function policeHit(p,m){
      const c=g.cars.find(c=>c.id===Number(m.c));
      if(!live()||!c||p.bot||c.by===p.id||c.hit.includes(p.id)||p.in||p.cuff||guarded(p)||hidden(p))return false;
      const at=m.x!=null?where(p,m):{x:p.x,y:p.y},L=Math.hypot(c.x1-c.x0,c.y1-c.y0)||1;
      if(Math.abs((at.x-c.x0)*(c.y1-c.y0)-(at.y-c.y0)*(c.x1-c.x0))/L>C.SKILL.POLICE.HALF+C.SKILL.POLICE.CLAIM)return false;
      p.x=at.x;p.y=at.y;busted(p,c,clamp(Number(m.t)||g.ct,c.t0,Math.max(c.t0,g.ct)));return true;
    }
    function useSkill(p,m){
      if(!live()||!p.skill||p.in||p.cuff||stunned(p))return false;
      const k=p.skill,t=g.ct,S=C.SKILL;p.skill='';p.used++;g.tally.skills++;
      if(k==='shield')p.sh=Math.max(p.sh||0,t+S.SHIELD);
      else if(k==='invis')p.inv=t+S.INVIS;
      else if(k==='boots')p.boost=t+S.BOOTS.T;
      else if(k==='banana')g.traps.push({id:g.id++,k:'b',x:Math.round(p.x),y:Math.round(p.y+10),by:p.id,t1:t+S.BANANA.LIFE});
      else if(k==='slime')g.traps.push({id:g.id++,k:'s',x:Math.round(p.x),y:Math.round(p.y+8),by:p.id,t1:t+S.SLIME.T});
      else if(k==='police'){let a=Number(m?.a);if(!Number.isFinite(a))a=Math.atan2(p.fy||0,p.fx||1);
        const P=policePath(p.x,p.y,a),len=Math.hypot(P.x1-P.x0,P.y1-P.y0),t0=t+S.POLICE.WARN;
        g.cars.push({id:g.id++,by:p.id,...P,at:t,t0,t1:Math.round(t0+len/S.POLICE.SPEED*1000),ck:t0,hit:[]});}
      fx('use',p.x,p.y,p.id,k);return true;
    }
    g.useSkill=(id,a)=>{const p=g.players.get(id);return !!p&&useSkill(p,{a});};
    function skills(list,t){
      // banana skins: the first enemy to step on one slips (1.5 s still, 1 gem dropped)
      for(const b of [...g.traps]){
        if(t>=b.t1){g.traps.splice(g.traps.indexOf(b),1);continue;}
        if(b.k!=='b')continue;
        const q=list.find(q=>q.id!==b.by&&!q.in&&!q.cuff&&!guarded(q)&&(q.x-b.x)**2+(q.y-b.y)**2<(C.SKILL.BANANA.R+C.R*0.6)**2);
        if(q){g.traps.splice(g.traps.indexOf(b),1);q.stun=t+C.SKILL.BANANA.STUN;q.dx=q.dy=0;q.dash=null;if(q.bag>0)drop(q,1);fx('slip',q.x,q.y,b.by,q.id);}
      }
      // police cars: whoever they touch (not the caller, not in a vault, not shielded or invisible) drops everything and
      // stands still. Students: their own phone says so (what they see is what counts — this computer sees their walk a
      // moment late); robots: checked here.
      for(const c of [...g.cars]){
        const end=Math.min(t,c.t1);
        while(c.ck<end){c.ck=Math.min(end,c.ck+15);if(!carAt(c,c.ck))break;
          for(const q of list){if(!q.bot||q.id===c.by||q.in||q.cuff||guarded(q)||hidden(q)||c.hit.includes(q.id))continue;
            if(carHits(c,c.ck,q.x,q.y))busted(q,c,c.ck);}}
        if(t>=c.t1+1500)g.cars.splice(g.cars.indexOf(c),1);   // (kept a little longer for a phone's late word)
      }
      // gems on the ground: picked up by walking over them (not while standing still after a hit)
      for(const d of [...g.drops]){
        if(t>=d.t1){g.drops.splice(g.drops.indexOf(d),1);continue;}
        const q=list.find(q=>!q.in&&!q.cuff&&!stunned(q)&&(q.x-d.x)**2+(q.y-d.y)**2<(C.R+C.DROP.R)**2);
        if(q){g.drops.splice(g.drops.indexOf(d),1);q.bag++;q.picked++;}
      }
    }

    /* ── Guards: walk their loop with a torch in front; a thief carrying gems in the light is chased (faster), and caught
       when touched. They give up when the thief gets away, reaches a safe house's ring, banks or drops everything. ── */
    function addCop(i){const L=C.COP.LOOPS[i%C.COP.LOOPS.length],[x,y]=L[0];g.cops.push({id:i+1,li:i%C.COP.LOOPS.length,wi:1,x,y,dx:0,dy:0,fx:1,fy:0,st:0,tg:'',t0:0,stun:0,ign:{},way:null,wayAt:0});}
    g.addCop=addCop;
    const prey=(c,q,t)=>!!q&&!q.in&&!q.cuff&&q.bag>0&&!guarded(q)&&!hidden(q)&&!inGuard(q.x,q.y)&&!((c.ign[q.id]||0)>t);
    function cops(list,t,dt){
      const K=g.final>=0?C.COP.FINAL:1,P=C.COP;
      for(const c of g.cops){
        if(c.stun>t){c.dx=c.dy=0;continue;}
        // a banana skin trips a guard too
        const b=g.traps.find(b=>b.k==='b'&&(c.x-b.x)**2+(c.y-b.y)**2<(C.SKILL.BANANA.R+P.R*0.6)**2);
        if(b){g.traps.splice(g.traps.indexOf(b),1);c.stun=t+P.SLIP;c.st=0;c.tg='';fx('copslip',c.x,c.y,b.by);continue;}
        let goal;
        if(c.st===1){const q=g.players.get(c.tg);
          if(!prey(c,q,t)||Math.hypot(q.x-c.x,q.y-c.y)>P.LOSE||t-c.t0>P.MAXCHASE){if(q)c.ign[q.id]=t+3000;c.st=0;c.tg='';c.way=null;}
          else if(Math.hypot(q.x-c.x,q.y-c.y)<P.CATCH){   // caught: handcuffed until a right answer
            q.cuff=1;q.cwait=0;q.caught=(q.caught||0)+1;q.dx=q.dy=0;q.dash=null;c.ign[q.id]=t+P.IGNORE;c.st=0;c.tg='';c.way=null;fx('cuff',q.x,q.y,'',q.id);continue;}
          else goal={x:q.x,y:q.y};}
        if(c.st===0){
          // look ahead: the nearest thief with gems in the torchlight
          let best=null,bd=P.SEE.LEN;
          for(const q of list){if(!prey(c,q,t))continue;const dx=q.x-c.x,dy=q.y-c.y,d=Math.hypot(dx,dy);if(d>=bd)continue;
            if(d>P.CATCH*1.5&&Math.acos(clamp((dx*c.fx+dy*c.fy)/(d||1),-1,1))>P.SEE.HALF)continue;best=q;bd=d;}
          if(best){c.st=1;c.tg=best.id;c.t0=t;c.way=null;fx('spot',c.x,c.y,'',best.id);goal={x:best.x,y:best.y};}
          else{const L=P.LOOPS[c.li],w=L[c.wi%L.length];if(Math.hypot(w[0]-c.x,w[1]-c.y)<14)c.wi=(c.wi+1)%L.length;const w2=L[c.wi%L.length];goal={x:w2[0],y:w2[1]};}}
        if(!c.way||t>=c.wayAt){c.way=route(c.x,c.y,goal.x,goal.y);c.wayAt=t+(c.st===1?150:400);}
        const [dx,dy]=unit(c.way.x-c.x,c.way.y-c.y);c.dx=dx;c.dy=dy;if(dx||dy){c.fx=dx;c.fy=dy;}
        let v=(c.st===1?P.CHASE:P.SPEED)*K;if(g.traps.some(s=>s.k==='s'&&t<s.t1&&(c.x-s.x)**2+(c.y-s.y)**2<C.SKILL.SLIME.R**2))v*=C.SKILL.SLIME.K;
        const q=walk(c.x,c.y,dx,dy,v*dt/1000);c.x=q.x;c.y=q.y;
        if(Math.hypot(c.way.x-c.x,c.way.y-c.y)<8)c.wayAt=0;
      }
      // police cars knock guards out too
      for(const car of g.cars)for(const c of g.cops)if(c.stun<=t&&carHits(car,t,c.x,c.y+C.SKILL.POLICE.BODY)){c.stun=t+P.CAR;c.st=0;c.tg='';fx('copslip',c.x,c.y,car.by);}
    }

    /* ── Events: announced WARN ms ahead (fx 'event'), then they run from t0 to t1 ── */
    function startEvent(k){
      const t=g.ct,E=C.EVENT;
      if(!k){const opts=E.LIST.filter(x=>x!==g.lastEv);k=opts[Math.floor(rnd()*opts.length)];}
      const dur={rain:E.RAIN.T,super:E.SUPER.T,sweep:E.SWEEP.T,dark:E.DARK.T}[k];
      g.lastEv=k;g.ev={k,at:t,t0:t+E.WARN,t1:t+E.WARN+dur,on:false};g.evTick=0;fx('event',W/2,H/2,'',k);return k;
    }
    g.startEvent=startEvent;
    function events(t){
      const E=C.EVENT,L=lenMs(g.len);
      if(!g.ev){if(t>=g.nextEv&&t<L-C.FINAL.T-E.WARN-8000)startEvent();return;}
      const ev=g.ev;
      if(t<ev.t0)return;
      if(!ev.on){ev.on=true;fx('evgo',W/2,H/2,'',ev.k);
        if(ev.k==='super'){const v=g.vaults.find(v=>v.tier===3)||g.vaults[0];if(v){v.super=true;if(v.st===2){v.st=0;v.next=0;}ev.v=v.id;}}}
      if(t>=ev.t1){if(ev.k==='super'){const v=g.vault(ev.v);if(v)v.super=false;}g.ev=null;g.nextEv=t+E.EVERY[0]+rnd()*(E.EVERY[1]-E.EVERY[0]);return;}
      if(ev.k==='rain'&&t>=g.evTick){g.evTick=t+E.RAIN.EVERY;   // gems fall all over the square
        for(let k=0;k<6;k++){const q=confine(60+rnd()*(W-120),50+rnd()*(H-100));if(inGuard(q.x,q.y))continue;
          g.drops.push({id:g.id++,x:Math.round(q.x),y:Math.round(q.y),t0:t,t1:t+C.DROP.LIFE});break;}
        while(g.drops.length>C.DROP.MAX)g.drops.shift();}
      if(ev.k==='sweep'&&t>=g.evTick){g.evTick=t+E.SWEEP.EVERY;   // police cars cross on their own (from the edge, straight across)
        const across=rnd()<0.5,a=across?(rnd()<0.5?0:Math.PI):(rnd()<0.5?Math.PI/2:-Math.PI/2),x=across?W/2:120+rnd()*(W-240),y=across?90+rnd()*(H-180):H/2;
        const P=policePath(x,y,a),len=Math.hypot(P.x1-P.x0,P.y1-P.y0),t0=t+C.SKILL.POLICE.WARN;
        g.cars.push({id:g.id++,by:'',...P,at:t,t0,t1:Math.round(t0+len/C.SKILL.POLICE.SPEED*1000),ck:t0,hit:[],stun:E.SWEEP.STUN});}
    }

    /* ── Phases ── */
    g.start=()=>{
      if(!g.qs.length)return false;
      for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);
      Object.assign(g,{cops:[],bounty:C.BOUNTY.BASE,hist:[],histAt:0,hl:{},ct:0,fx:[],leader:'',lastCall:false,end:null,traps:[],drops:[],cars:[],tally:{right:0,steals:0,banked:0,opened:0,skills:0},
        final:-1,ev:null,nextEv:C.EVENT.FIRST,lastEv:'',evTick:0,
        qStat:g.qs.map(()=>({first:0,firstWrong:0,tries:0,wrong:0}))});
      g.vaults=C.SPOTS.slice(0,vaultCount(g.players.size)).map(([x,y,tier],i)=>({id:i+1,x,y,tier,st:0,by:'',next:0,lock:{}}));
      order().forEach((p,i)=>ready(p,i));
      const n=g.players.size;for(let i=0;i<(n<=8?2:n<=20?3:4);i++)addCop(i);
      g.ph='count';g.cd=C.COUNT;return true;
    };
    function finish(outcome){
      const pool=order().map(p=>{
        let firstOk=0;const still=[];for(const [i,ok] of p.st?.first||[]){if(ok)firstOk++;else if(!p.st.fixed.has(i))still.push(i);}
        return {id:p.id,name:p.name,col:p.col,av:p.av||0,bot:p.bot,lv:p.lv,score:p.score||0,bag:p.bag||0,stole:p.stole||0,steals:p.steals||0,lost:p.lost||0,opened:p.opened||0,
          firstOk,firstN:p.st?.first.size||0,right:p.st?.right||0,wrong:p.st?.wrong||0,fixed:p.st?.fixed.size||0,still};
      }).sort((a,b)=>b.score-a.score||b.right-a.right||a.name.localeCompare(b.name));
      pool.forEach((p,i)=>{p.rank=i&&p.score===pool[i-1].score?pool[i-1].rank:i+1;});   // the same gems, the same place
      const real=pool.filter(p=>!p.bot),award=(k,list=real.length?real:pool)=>{const b=list.reduce((a,p)=>!a||p[k]>a[k]?p:a,null);return b&&b[k]>0?b.id:'';};
      const hard=g.qStat.map((s,i)=>({i,text:g.qs[i]?.text||'',wrong:s.firstWrong,n:s.first,tries:s.tries}))
        .filter(x=>x.wrong>0).sort((a,b)=>b.wrong-a.wrong||b.wrong/b.n-a.wrong/a.n).slice(0,3);
      g.end={outcome,hl:['steal','escape','late'].map(k=>g.hl[k]).filter(Boolean),players:pool,hard,thief:award('stole'),opener:award('opened'),tally:{...g.tally},len:g.ct};
      for(const p of g.players.values()){p.in=0;p.dash=null;p.dx=p.dy=0;}
      for(const v of g.vaults){if(v.st===1){v.st=0;v.by='';}}
      g.cars=[];g.cops=[];g.ev=null;g.ph='end';for(const p of g.players.values())p.cuff=0;
    }
    g.finish=finish;
    g.stop=()=>{if(g.ph==='pause')g.ph=g.paused;if(g.ph==='lobby'||g.ph==='end')return;finish('stop');};
    g.toLobby=()=>{g.cops=[];g.ph='lobby';g.vaults=[];g.fx=[];g.traps=[];g.drops=[];g.cars=[];g.ev=null;g.final=-1;g.end=null;for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);};
    g.pause=()=>{if(g.ph==='play'||g.ph==='count'){g.paused=g.ph;g.ph='pause';}};
    g.resume=()=>{if(g.ph==='pause')g.ph=g.paused;};

    g.tick=dt=>{
      if(g.ph==='count'){g.cd-=dt;if(g.cd<=0){g.cd=0;g.ph='play';}return;}
      if(!live())return;
      g.ct+=dt;const t=g.ct,list=order();
      for(const p of list){
        if(p.bot)bot(p);
        if(p.in||p.cuff||stunned(p))continue;
        if(p.dash){const d=p.dash,end=Math.min(t,d.t0+dashT(d));
          // along the dash in small steps: the first thief it touches who can be robbed is robbed
          while(!d.hit&&d.ck<end){d.ck=Math.min(end,d.ck+20);const P=dashPos(d,d.ck);
            for(const q of list)if(stealable(p,q)&&Math.hypot(q.x-P.x,q.y-P.y)<=2*C.R+C.DASH.REACH){d.hit=q.id;steal(p,q);break;}}
          const P=dashPos(d,t);p.x=P.x;p.y=P.y;if(t>=d.t0+dashT(d))p.dash=null;}
        else if(p.dx||p.dy){const q=walk(p.x,p.y,p.dx,p.dy,pace(p,t,g.traps)*dt/1000);p.x=q.x;p.y=q.y;}
        // into a safe house: everything carried is banked (3 or more: a skill, if you have none)
        if(p.bag>0&&(g.final>=0?safeAt(p.x,p.y)===g.final:inSafe(p.x,p.y))){const n=p.bag;p.score+=n;p.banked+=n;g.tally.banked+=n;p.bag=0;fx('bank',p.x,p.y,p.id,n);
          if(p.id===g.leader)g.bounty=Math.min(C.BOUNTY.MAX,g.bounty+C.BOUNTY.UP);
          if(n>=8)highlight('escape',n,{by:p.id,n,x:p.x,y:p.y},[p.id]);
          if(lenMs(g.len)-t<=10000)highlight('late',t,{by:p.id,n,x:p.x,y:p.y},[p.id]);
          if(n>=C.SKILL.GET&&!p.skill)giveSkill(p);}
      }
      skills(list,t);
      cops(list,t,dt);
      events(t);
      record(t);
      // the wanted one: the most banked gems (nobody when two are level)
      let best=null,tie=false;for(const p of list){if(!(p.score>0))continue;if(!best||p.score>best.score){best=p;tie=false;}else if(p.score===best.score)tie=true;}
      const ld=best&&!tie?best.id:'';if(ld!==g.leader)g.bounty=C.BOUNTY.BASE;g.leader=ld;
      for(const v of g.vaults)if(v.st===2&&t>=v.next){v.st=0;v.next=0;}
      const L=lenMs(g.len);
      // the last 60 s: only one safe house stays open
      if(!g.lastCall&&t>=L-C.FINAL.T){g.lastCall=true;g.final=Math.floor(rnd()*4);if(g.ev?.k==='super'){const v=g.vault(g.ev.v);if(v)v.super=false;}g.ev=null;
        const [sx,sy]=C.SAFE[g.final];fx('last',sx,sy,'',g.final);addCop(g.cops.length);}
      while(g.fx.length&&g.fx[0].at<t-4000)g.fx.shift();
      if(t>=L)finish('time');
    };

    /* ── Robots (for trying the game alone): crack the nearest worthwhile vault, bank when the bag feels heavy (or near
       the end), pick up gems lying near, rob a carrier who walks close by, use their skill when it helps. ── */
    function botSkill(p){
      const t=g.ct,B=p.bt,k=p.skill,near=[...g.players.values()].filter(q=>q!==p&&!q.in&&dist(p,q)<200);
      const held=t-B.got;
      if(k==='police'){let best=null;for(const q of g.players.values())if(q!==p&&!q.in&&q.bag>=3&&!guarded(q)&&!hidden(q)&&dist(p,q)<520&&(!best||q.bag>best.bag))best=q;
        if(best||held>15000){useSkill(p,{a:best?Math.atan2(best.y-p.y,best.x-p.x):Math.atan2(p.fy,p.fx)});}return;}
      if(k==='boots'){if((B.mode==='bank'&&p.bag>=3)||held>15000)useSkill(p);return;}
      if(p.bag>=3&&near.length||held>15000)useSkill(p);
    }
    function bot(p){
      const t=g.ct,B=p.bt;
      if(stunned(p)){p.dx=p.dy=0;return;}
      if(p.cuff){if(!B.ans)B.ans=t+2000+rnd()*4000;if(t>=B.ans&&t>=(p.cwait||0)){B.ans=0;freeing(p,{q:p.q,v:botValue(g.qs[p.q],rnd()<0.72)});}p.dx=p.dy=0;return;}
      if(p.in){if(!B.ans)B.ans=t+C.BOT[0]+rnd()*C.BOT[1];if(t>=B.ans){B.ans=0;answer(p,{q:p.q,v:botValue(g.qs[p.q],rnd()<0.72)});B.next=0;}return;}
      if(p.dash)return;
      if(p.skill&&t-B.got>1500)botSkill(p);
      if(t>=B.next){B.next=t+350+rnd()*250;const was=B.mode==='hunt'?B.prey:'';B.goal=null;B.mode='';
        const left=lenMs(g.len)-t;
        if(p.bag>0&&(p.bag>=B.greed||left<25000)){const s=g.final>=0?C.SAFE[g.final]:nearestSafe(p.x,p.y);B.goal={x:s[0],y:s[1]};B.mode='bank';}
        else{
          let gem=null,gd=180;for(const d of g.drops){const dd=Math.hypot(d.x-p.x,d.y-p.y);if(dd<gd){gd=dd;gem=d;}}
          let prey=null,pd=200;if(t>=p.dcd&&p.charges>0)for(const q of g.players.values())if(stealable(p,q)&&q.bag>=3){const d=dist(p,q);if(d<pd){pd=d;prey=q;}}
          if(gem){B.goal={x:gem.x,y:gem.y};B.mode='pick';}
          // (each robot has its own temper: some rob a lot, some hardly ever)
          else if(prey&&(was===prey.id||rnd()<B.mean*0.5)){B.goal={x:prey.x,y:prey.y};B.mode='hunt';B.prey=prey.id;}
          else{let best=null,bd=1e9;for(const v of g.vaults){if(v.st!==0||(v.lock[p.id]||0)>t)continue;const d=dist(p,v)-(v.tier-1)*120-(v.super?500:0);if(d<bd){bd=d;best=v;}}
            if(best){B.goal={x:best.x,y:best.y};B.mode='vault';B.v=best.id;}}}
        B.way=B.goal?route(p.x,p.y,B.goal.x,B.goal.y):null;}
      if(!B.goal){p.dx=p.dy=0;return;}
      if(B.mode==='hunt'){const q=g.players.get(B.prey);
        if(q&&stealable(p,q)&&dist(p,q)<130&&t>=p.dcd&&p.charges>0){const [dx,dy]=unit(q.x-p.x,q.y-p.y);dash(p,{dx,dy,t});return;}}
      if(B.mode==='vault'){const v=g.vault(B.v);if(v&&dist(p,v)<C.VAULT.REACH-8&&t>=p.cd){if(open(p,v.id)){p.dx=p.dy=0;return;}B.next=0;}}
      const w=B.way||B.goal,[dx,dy]=unit(w.x-p.x,w.y-p.y);p.dx=dx;p.dy=dy;if(dx||dy){p.fx=dx;p.fy=dy;}
      if(Math.hypot(w.x-p.x,w.y-p.y)<10)B.next=0;
    }

    /* ── Snapshot for the phones (compact arrays) ── */
    const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,ms=v=>Math.round(v||0);
    g.snapshot=()=>{
      const s={ph:g.ph,ct:Math.round(g.ct),cd:Math.round(g.cd),len:g.len,nq:g.qs.length,pz:g.ph==='pause'?g.paused:'',ld:g.leader,bo:g.bounty,
        fs:g.final,ev:g.ev?[g.ev.k,Math.round(g.ev.at),Math.round(g.ev.t0),Math.round(g.ev.t1)]:0,
        v:g.vaults.map(v=>[v.id,v.x,v.y,v.st,v.by,Math.round(v.next),v.tier||1,Object.entries(v.lock).filter(([,u])=>u>g.ct).map(([id,u])=>[id,Math.round(u)]),v.super?1:0]),
        p:order().map(p=>[p.id,p.name,p.col,p.seq,r1(p.x||0),r1(p.y||0),r2(p.dx||0),r2(p.dy||0),p.bag||0,p.score||0,p.in||0,ms(p.sh),
          p.dash?[r1(p.dash.x),r1(p.dash.y),r2(p.dash.dx),r2(p.dash.dy),Math.round(p.dash.t0),p.dash.T]:0,ms(p.dcd),p.q??-1,p.rs||0,p.rk??-1,ms(p.cd),p.gain||0,
          p.away?1:0,p.bot?1:0,p.dev||'',p.stole||0,p.lost||0,p.opened||0,p.streak||0,r2(p.fx??1),r2(p.fy??0),p.mseq||0,p.charges||0,p.av||0,
          p.skill||'',ms(p.boost),ms(p.inv),ms(p.stun),p.lvl||1,p.xp||0,p.cuff?1:0,ms(p.cwait)]),
        cp:g.cops.map(c=>[c.id,r1(c.x),r1(c.y),r2(c.dx),r2(c.dy),c.st,c.tg,ms(c.stun),r2(c.fx),r2(c.fy)]),
        tr:g.traps.map(b=>[b.id,b.k,b.x,b.y,b.by,Math.round(b.t1)]),
        dr:g.drops.map(d=>[d.id,d.x,d.y,Math.round(d.t1),Math.round(d.t0||0)]),
        cr:g.cars.map(c=>[c.id,c.by,c.x0,c.y0,c.x1,c.y1,Math.round(c.at),Math.round(c.t0),Math.round(c.t1)]),
        fx:g.fx.map(f=>[f.id,f.k,f.x,f.y,Math.round(f.at),f.by,f.w]),k:g.kicked.slice(-12)};
      if(g.end){const e=g.end;s.end={o:e.outcome,th:e.thief,op:e.opener,ta:e.tally,
        r:e.players.map(p=>[p.id,p.rank,p.score,p.stole,p.lost,p.opened,p.firstOk,p.firstN,p.right,p.fixed,p.bag,p.name,p.col,p.bot?1:0,p.av||0])};}
      return s;
    };
    return g;
  }
  /* Unpack a snapshot into objects (phones). */
  function unpack(s){
    return {...s,
      v:(s.v||[]).map(a=>({id:a[0],x:a[1],y:a[2],st:a[3],by:a[4],next:a[5],tier:a[6]||1,gold:a[6]===3,lock:Object.fromEntries(a[7]||[]),super:!!a[8]})),
      ev:Array.isArray(s.ev)?{k:s.ev[0],at:s.ev[1],t0:s.ev[2],t1:s.ev[3]}:null,fs:s.fs??-1,
      p:(s.p||[]).map(a=>({id:a[0],name:a[1],col:a[2],seq:a[3],x:a[4],y:a[5],dx:a[6],dy:a[7],bag:a[8],score:a[9],in:a[10],sh:a[11],
        dash:Array.isArray(a[12])?{x:a[12][0],y:a[12][1],dx:a[12][2],dy:a[12][3],t0:a[12][4],T:a[12][5]||C.DASH.T}:null,dcd:a[13],q:a[14],rs:a[15],rk:a[16],cd:a[17],gain:a[18],
        away:!!a[19],bot:!!a[20],dev:a[21],stole:a[22],lost:a[23],opened:a[24],streak:a[25],fx:a[26],fy:a[27],mseq:a[28],charges:a[29]||0,av:a[30]||0,
        skill:a[31]||'',boost:a[32]||0,inv:a[33]||0,stun:a[34]||0,lvl:a[35]||1,xp:a[36]||0,cuff:a[37]||0,cwait:a[38]||0})),
      cp:(s.cp||[]).map(a=>({id:a[0],x:a[1],y:a[2],dx:a[3],dy:a[4],st:a[5],tg:a[6],stun:a[7],fx:a[8],fy:a[9]})),
      tr:(s.tr||[]).map(a=>({id:a[0],k:a[1],x:a[2],y:a[3],by:a[4],t1:a[5]})),
      dr:(s.dr||[]).map(a=>({id:a[0],x:a[1],y:a[2],t1:a[3],t0:a[4]||0})),
      cr:(s.cr||[]).map(a=>({id:a[0],by:a[1],x0:a[2],y0:a[3],x1:a[4],y1:a[5],at:a[6],t0:a[7],t1:a[8]})),
      fx:(s.fx||[]).map(a=>({id:a[0],k:a[1],x:a[2],y:a[3],at:a[4],by:a[5],w:a[6]})),
      end:s.end?{...s.end,r:(s.end.r||[]).map(a=>({id:a[0],rank:a[1],score:a[2],stole:a[3],lost:a[4],opened:a[5],firstOk:a[6],firstN:a[7],right:a[8],fixed:a[9],bag:a[10],name:a[11],col:a[12],bot:!!a[13],av:a[14]||0}))}:null};
  }
  /* Snapshots: Supabase's free plan allows 100 messages a second, and every phone that receives one counts (and so do
     the phones' own walking messages). Returns [the shortest gap after something happened, the regular gap] in ms. */
  function snapGaps(phones){const min=Math.max(150,Math.round((phones+1)*1000/50));return [min,Math.max(min,180,Math.round((phones+1)*1000/38))];}

  /* Results as a table (tab separated, pastes straight into Excel). Robots are left out. */
  function resultTable(end){
    const head=['名字 Name','名次 Rank','宝石 Gems','第一次就答对 First try','第一次答对率 %','一共答对 Right','答错 Wrong','订正 Fixed','还不会的题 Still wrong','开锁 Vaults','偷到 Stole','被偷 Lost'];
    const rows=end.players.filter(p=>!p.bot).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.name,p.rank,p.score,`${p.firstOk}/${p.firstN}`,p.firstN?Math.round(p.firstOk/p.firstN*100):'',
      p.right,p.wrong,p.fixed,p.still.map(i=>i+1).join(' '),p.opened,p.stole,p.lost]);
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
  /* Same interface inside one browser (?local): tabs talk through BroadcastChannel, for testing without the cloud.
     lag (?lag=200): every message waits that long (±25 %), like the real cloud from Malaysia. */
  function createLocalNet(lag=0){
    const chans=new Map(),post=(topic,event,payload)=>{const c=new BroadcastChannel('heist:'+topic);c.postMessage({event,payload});c.close();};
    const send=(topic,event,payload)=>{if(lag>0)setTimeout(()=>post(topic,event,payload),lag*(0.75+Math.random()*0.5));else post(topic,event,payload);return true;};
    return {
      join(topic,fn){const c=new BroadcastChannel('heist:'+topic);c.onmessage=e=>fn(e.data.event,e.data.payload);chans.set(topic,c);},
      leave(topic){chans.get(topic)?.close();chans.delete(topic);},
      push:send,post:(t,e,p)=>Promise.resolve(send(t,e,p)),onStatus:fn=>fn(true),downFor:()=>0,close(){for(const c of chans.values())c.close();}
    };
  }

  /* GitHub Pages lets a browser keep a page for 10 minutes. At start-up, ask for this page again (skipping every cache);
     if it carries a newer version, switch to it once (unless busy() says not now). Returns this page's version. */
  function latestVersion(){
    if(typeof fetch==='undefined'||typeof location==='undefined')return Promise.resolve('');
    return fetch(location.pathname+'?fresh='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'')
      .then(t=>(/name="heist-version" content="([0-9a-f]{7})"/.exec(t)||[])[1]||'').catch(()=>'');
  }
  function freshen(busy=()=>false,onNewer){
    if(typeof document==='undefined')return '';
    const ver=document.querySelector('meta[name="heist-version"]')?.content||'';
    if(!/^[0-9a-f]{7}$/.test(ver)||/[?&]local\b/.test(location.search))return ver;
    latestVersion().then(v=>{
      if(!v||v===ver)return;if(busy()){onNewer?.(v);return;}
      let tried='';try{tried=sessionStorage.getItem('lumi-heist-upd')||'';}catch{}
      if(tried===v){onNewer?.(v);return;}
      try{sessionStorage.setItem('lumi-heist-upd',v);}catch{}
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);
    });
    return ver;
  }

  /* ── Sound lives in audio.js (HeistAudio); without it (the tests) these do nothing. ── */
  const HA=()=>root.HeistAudio;
  const sfx=new Proxy({},{get:(_,k)=>k==='unlock'?()=>HA()?.unlock():()=>HA()?.sfx(k)});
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

  const api={C,W,H,clamp,rng,pickRoom,lenMs,look,randomLook,safeAt,confine,walk,speed,pace,inSlime,copSpeed,policePath,carAt,carHits,dashPos,dashT,dashLen,inSafe,inGuard,nearestSafe,vaultCount,unit,route,botValue,createGame,unpack,snapGaps,resultTable,
    createNet,createLocalNet,freshen,latestVersion,pressFeedback,sfx};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.HeistGame=api;
})(globalThis);
