/* 地板是岩浆 FLOOR IS LAVA — the rules, shared by the teacher's console (host.js) and the students' phones (player.js).
   Everyone plays alone on the floor of a volcano (a grid of stone tiles). Rounds: while the drums play everyone runs
   about freely, picks up items (banana skin, speed boots, a punching glove), shoves people, and can answer a question to
   win an item. Then the music stops all of a sudden: some tiles glow and the lava starts to rise. Stand on a glowing
   tile before it arrives — each tile only holds a few people (it shows 2/3). On a tile: +1 (a gold tile: +3). Caught in
   the lava: −1 and out; a right answer (no time limit) brings you back, from the edge of the floor.
   Surprises (one a round, after the first): fake tiles that go dark, tiles that jump somewhere else, a tile that slides
   across the floor, and gold tiles (+3, room for one). The last round counts double.
   There are two modes: this one ('score', everyone for themselves) and 'level' (闯关: co-operative levels, three to a difficulty), whose
   rules live in levels.js; players, questions, results and the network are shared.
   The teacher's computer is the referee: it runs createGame, checks every answer (phones never get the answers), moves
   the robots, decides who stands where and who burns. A phone walks its own explorer and is trusted with where it is; it
   tells the computer when it starts, stops or turns, and when it steps onto a glowing tile. */
(root=>{
  'use strict';
  const W=1200,H=675;
  const C={W,H,
    R:16,SPEED:240,
    // the floor: COLS×ROWS stone tiles, each TW×TH, starting at (OX,OY)
    COLS:10,ROWS:6,TW:108,TH:96,OX:60,OY:50,
    RUN:[14000,22000],      // the music plays this long (random), then stops
    GRAB:4000,GRAB_MIN:3000,GRAB_STEP:150,   // time to reach a glowing tile (a little less each round)
    LAVA:2600,JUDGE:500,COOL:1300,            // the lava stays this long; who burned is decided JUDGE ms after it arrives (late messages)
    LEAD:2000,              // phones are told about the coming stop this much ahead (so they stop on time, not a message late)
    SAFE_K:0.7,             // glowing places for this share of the players still in
    PTS:{SAFE:1,GOLD:3,BURN:1,LAST:2},
    TWISTS:['fake','swap','run','gold'],FAKE:{OFF:1700,N:[1,2]},SWAP:{AT:1500,PLUS:1300},RUN_PLUS:600,
    ITEM:{EVERY:5000,FIRST:3000,R:14,LIST:['banana','boots','glove']},
    BOOTS:{T:5000,K:1.6},BANANA:{R:20,STUN:1600,LIFE:40000},
    GLOVE:{REACH:140,HALF:1.2,NEAR:90,PUSH:230,STUN:900},
    SHOVE:{REACH:60,PUSH:110,STUN:250,COOL:4000},
    KB:{T:320,SAFE:2000},   // a knock flies this long; a knocked player can't be knocked again for SAFE ms
    WRONG:3000,             // a wrong answer: wait this long for the next question
    ANIMALS:10,             // img/animal-0…9: a student picks one
    COUNT:3000,AWAY:10000,MAX_PLAYERS:40,MINUTES:[3,7],
    COLORS:['#ff5c7a','#3dd6ff','#ffd23f','#7dff6b','#ff9a3d','#c08bff','#ff6bd6','#3dffc8','#6b9bff','#ffffff','#ffb3a1','#b8ff3d'],
    BOT:[2000,4000]         // a robot answers in 2–6 s
  };
  const AV=v=>Number.isInteger(v)&&v>=0&&v<C.ANIMALS?v:null;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  function pickRoom(used){for(let n=1;n<10000;n++){const c=String(n).padStart(4,'0');if(!used.has(c))return c;}return '0001';}
  function lenMs(len){const m=Number(len);return m>=1&&m<=30?Math.round(m*60000):300000;}
  const unit=(dx,dy)=>{dx=Number(dx)||0;dy=Number(dy)||0;const l=Math.hypot(dx,dy);return l>0.01?[dx/l,dy/l]:[0,0];};
  // the floor's edges (players stay on it)
  const X0=C.OX,Y0=C.OY,X1=C.OX+C.COLS*C.TW,Y1=C.OY+C.ROWS*C.TH;
  const confine=(x,y)=>({x:clamp(x,X0+C.R,X1-C.R),y:clamp(y,Y0+C.R,Y1-C.R)});
  const walk=(x,y,dx,dy,d)=>confine(x+dx*(d||0),y+dy*(d||0));
  const pace=(p,t)=>C.SPEED*((p.boost||0)>t?C.BOOTS.K:1);
  const roundLen=n=>Math.max(C.GRAB_MIN,C.GRAB-(n-1)*C.GRAB_STEP);
  /* A tile: {id, c, r, cap, gold, on, off (0: never), run:[c0,c1] (slides along its row from on to t1), t1}.
     Where its middle is at time t, whether it glows then, and whether (x,y) stands on it. */
  function tileAt(T,t){
    let c=T.c;if(T.run){const k=clamp((t-T.on)/Math.max(1,T.t1-T.on),0,1);c=T.run[0]+(T.run[1]-T.run[0])*k;}
    return {x:C.OX+(c+0.5)*C.TW,y:C.OY+(T.r+0.5)*C.TH};
  }
  const alive=(T,t)=>t>=T.on&&!(T.off&&t>=T.off);
  function onTile(T,t,x,y,slack=0){const m=tileAt(T,t);return Math.abs(x-m.x)<C.TW/2-2+slack&&Math.abs(y-m.y)<C.TH/2-2+slack;}
  // the round's stage at time t: run (music), grab (find a tile), lava, cool (the lava goes down)
  function stage(r,t){if(!r)return '';if(!r.stop||t<r.stop)return 'run';if(t<r.t1)return 'grab';if(t<r.t1+C.LAVA)return 'lava';return 'cool';}
  // where someone (re)starts: the floor's outer ring of tiles, spread round it
  function edgeSpot(i,n){
    const per=2*(C.COLS+C.ROWS)-4,k=((i/Math.max(1,n))*per+0.5)%per;let c,r;const a=Math.floor(k),f=k-a;
    if(a<C.COLS){c=a;r=0;}else if(a<C.COLS+C.ROWS-1){c=C.COLS-1;r=a-C.COLS+1;}else if(a<2*C.COLS+C.ROWS-2){c=C.COLS-1-(a-C.COLS-C.ROWS+2);r=C.ROWS-1;}else{c=0;r=C.ROWS-1-(a-2*C.COLS-C.ROWS+3);}
    const x=C.OX+(c+0.5)*C.TW,y=C.OY+(r+0.5)*C.TH,ex=c===0?-1:c===C.COLS-1?1:0,ey=r===0?-1:r===C.ROWS-1?1:0;
    return confine(x+ex*30+(f-0.5)*(ey?40:0),y+ey*28+(f-0.5)*(ex?40:0));
  }
  function botValue(q,ok){if(q.type==='fill')return ok?(q.accept||[''])[0]:'\u0000';return ok?q.answer:[0];}

  /* ── The game (runs on the teacher's computer) ── */
  function createGame(opt={}){
    const rnd=opt.rng||Math.random,check=opt.check||(()=>false),clock=opt.now||(()=>Date.now());
    const g={ph:'lobby',paused:'',cd:0,ct:0,len:5,mode:'score',diff:'easy',kind:0,tier:0,won:[],stars:[0,0,0],el:0,lvs:[],plan:null,seen:{2:1,3:1,4:1,5:1,6:1,7:1,8:1,9:1},L:null,qs:[],players:new Map(),kicked:[],seq:0,fx:[],id:1,
      round:null,tiles:[],items:[],traps:[],nextItem:0,bag:[],qStat:[],end:null,tally:{safe:0,burn:0,right:0,items:0}};
    const here=p=>p.bot||!p.away;
    const order=()=>[...g.players.values()].sort((a,b)=>a.seq-b.seq);
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
    function fx(k,x,y,by='',w=''){g.fx.push({id:g.id++,k,x:Math.round(x),y:Math.round(y),at:g.ct,by,w:String(w)});}
    // 闯关 (levels.js), made when first needed
    let lvl=null;const LV=()=>lvl||(lvl=root.LavaLevels.host(g,{rnd,fx,order,here}));const levels=()=>g.mode==='level';
    g.skip=()=>levels()&&LV().skip();g.reveal=()=>levels()&&LV().reveal();
    const stunned=p=>(p.stun||0)>g.ct;
    const inPlay=p=>!p.out&&here(p);
    g.tile=id=>g.tiles.find(T=>T.id===id);
    g.stage=()=>stage(g.round,g.ct);

    function ready(p,out){
      Object.assign(p,{score:0,out:out?2:0,tile:0,item:'',lastItem:'',boost:0,stun:0,shv:0,kbSafe:0,kb:null,pn:(p.pn||0)+1,dx:0,dy:0,fx:1,fy:0,mseq:0,
        rs:0,rk:-1,cd:0,cwait:0,tm:1,prot:0,bub:0,must:0,done:0,safe:0,golds:0,burns:0,used:0,close:0,got:'',
        queue:shuffle(g.qs.map((_,k)=>k)),st:{first:new Map(),fixed:new Set(),right:0,wrong:0},bt:{next:0,ans:0,goal:null,react:0,k:0.72+rnd()*0.28,use:0}});
      p.q=p.queue.length?p.queue.shift():-1;
    }
    function place(p,i,n){const s=edgeSpot(i,n);p.x=s.x;p.y=s.y;p.dx=p.dy=0;p.pn++;p.kb=null;}
    g.setQuestions=list=>{g.qs=list.slice();};
    g.join=(id,name,o={})=>{
      id=String(id||'');if(!id)return null;let p=g.players.get(id);
      if(!p){if(g.players.size>=C.MAX_PLAYERS)return null;const seq=g.seq++;
        p={id,name:String(name||'').trim().slice(0,24)||'?',seq,col:seq%C.COLORS.length,bot:!!o.bot,dev:o.dev||'',lv:o.lv||'',seen:clock(),away:false,x:0,y:0,pn:0,av:AV(o.av)??AV(seq%C.ANIMALS)};
        g.players.set(id,p);if(g.ph!=='lobby'){ready(p,!levels());if(levels())LV().spawn(p);else place(p,Math.floor(rnd()*30),30);}}   // joining late: in from the next round
      else{if(name)p.name=String(name).trim().slice(0,24);if(o.dev)p.dev=o.dev;if(AV(o.av)!=null)p.av=AV(o.av);p.mseq=0;p.seen=clock();p.away=false;}
      g.kicked=g.kicked.filter(k=>k!==id);
      return p;
    };
    g.kick=id=>{if(g.players.delete(id)){g.kicked.push(id);for(const T of g.tiles)T.who=T.who.filter(x=>x!==id);}};
    g.input=m=>{
      if(!m||!m.id)return null;
      if(m.k==='join')return g.join(m.id,m.name,{dev:m.dev,lv:m.lv,av:m.av});
      const p=g.players.get(m.id);if(!p)return null;
      p.seen=clock();p.away=false;
      switch(m.k){
        case 'hi':return p;
        case 'av':if(AV(m.av)==null)return null;p.av=AV(m.av);return p;   // another animal
        case 'bye':p.seen=0;p.away=true;if(g.ph==='lobby')g.players.delete(p.id);else release(p);return p;
        case 'mv':return move(p,m)?p:null;
        case 'bn':return levels()&&g.ph==='play'&&Number(m.L)===g.L?.id&&(moveLv(p,m),LV().burn(p))?p:null;
        case 'st':return stand(p,m)?p:null;
        case 'ans':return answer(p,m)?p:null;
        case 'use':return useItem(p,m)?p:null;
        case 'shove':return shove(p,m)?p:null;
      }
      return null;
    };
    /* Students silent for 10 s have left (phones say "hi" every 4 s). */
    g.sweep=()=>{let changed=false;const t=clock();
      for(const p of [...g.players.values()]){if(p.bot)continue;const away=t-p.seen>C.AWAY;
        if(away&&g.ph==='lobby'){g.players.delete(p.id);changed=true;}
        else if(away!==p.away){p.away=away;if(away){p.dx=p.dy=0;release(p);}changed=true;}}
      return changed;};

    /* ── Walking. The phone is trusted with where it is, unless the message is from before this computer moved the
       player (a knock, a new round): pn tells. Standing on a tile, stunned, or after the lava came: no walking. ── */
    const frozen=p=>p.out||p.tile||stunned(p)||g.ph!=='play'||['lava','cool'].includes(g.stage());
    // 闯关: where the phone has it, the tiles it stepped on, and whether its question card (a safe bubble) is open
    function moveLv(p,m){
      const x=Number(m.x),y=Number(m.y),old=Number(m.pn)!==p.pn;
      if(!old&&!p.out&&g.L?.st!=='intro'&&Number.isFinite(x)&&Number.isFinite(y)){const q=root.LavaLevels.confine(x,y);p.x=q.x;p.y=q.y;}
      if(old||p.out)p.dx=p.dy=0;p.bub=m.a?1:0;if(g.ph==='play')LV().steps(p,m);
    }
    function move(p,m){
      const s=Number(m.s)||0;if(s<=p.mseq)return false;p.mseq=s;
      const [dx,dy]=unit(m.dx,m.dy);p.dx=dx;p.dy=dy;if(dx||dy){p.fx=dx;p.fy=dy;}
      if(levels()){moveLv(p,m);return true;}
      if(frozen(p)){p.dx=p.dy=0;return true;}
      if(Number(m.pn)===p.pn){const x=Number(m.x),y=Number(m.y);if(Number.isFinite(x)&&Number.isFinite(y)){const q=confine(x,y);p.x=q.x;p.y=q.y;}}
      return true;
    }
    /* Stepping onto a glowing tile (the phone says when, by its own clock): taken if the tile glowed then, the phone had
       the player on it and there is still room. Messages up to JUDGE ms after the lava came still count, if sent before. */
    function claim(p,T,t,x,y){
      p.tile=T.id;T.who.push(p.id);p.x=x;p.y=y;p.dx=p.dy=0;p.onAt=t;const m=tileAt(T,t);p.ox=x-m.x;p.oy=y-m.y;fx('claim',x,y,p.id,T.id);
    }
    function stand(p,m){
      const r=g.round,T=g.tile(Number(m.tile));if(!r||!T||g.ph!=='play'||p.out||p.tile||stunned(p)||Number(m.pn)!==p.pn)return false;
      const st=g.stage();if(st!=='grab'&&!(st==='lava'&&g.ct<r.t1+C.JUDGE))return false;
      const t=clamp(Number(m.t)||g.ct,r.stop,Math.min(g.ct,r.t1));
      const x=Number(m.x),y=Number(m.y);if(!Number.isFinite(x)||!Number.isFinite(y))return false;
      if(!alive(T,t)||!onTile(T,t,x,y,12)||T.who.length>=T.cap)return false;
      const at=tileAt(T,g.ct),m0=tileAt(T,t);claim(p,T,g.ct,x+at.x-m0.x,y+at.y-m0.y);p.onAt=t;return true;
    }
    function release(p){if(!p.tile)return;const T=g.tile(p.tile);if(T)T.who=T.who.filter(x=>x!==p.id);p.tile=0;}

    /* ── Questions: out in the lava → a right answer brings you back; otherwise (while the music plays, no item in hand)
       a right answer gives an item. A wrong answer: wait 3 s, the question comes back after three others. ── */
    function answer(p,m){
      if(g.ph!=='play'||p.q<0||Number(m.q)!==p.q||g.ct<(p.cwait||0))return false;
      const revive=p.out===1;
      if(levels()?!LV().canAnswer(p):!revive&&(p.out||p.item||g.stage()!=='run'||g.ct<(p.cd||0)))return false;
      const i=p.q,ok=!!check(g.qs[i],m.v),S=g.qStat[i];S.tries++;if(!ok)S.wrong++;
      if(!p.st.first.has(i)){p.st.first.set(i,ok);S.first++;if(!ok)S.firstWrong++;}
      else if(ok&&p.st.first.get(i)===false)p.st.fixed.add(i);
      if(ok){p.st.right++;g.tally.right++;p.queue.push(i);
        if(levels())LV().answered(p,revive);
        else if(revive){p.out=2;if(g.stage()==='run'&&g.ct<g.round.stop-1500){comeBack(p);}fx('revive',p.x,p.y,p.id);}
        else giveItem(p,'');}
      else{p.st.wrong++;p.queue.splice(Math.min(3,p.queue.length),0,i);p.cwait=g.ct+C.WRONG;p.cd=g.ct+C.WRONG;}
      p.q=p.queue.length?p.queue.shift():-1;p.rs++;p.rk=(revive?10:0)+(ok?1:0);
      if(p.q<0&&p.out===1)p.out=levels()?0:2;   // (no question left: let them back)
      return true;
    }
    g.answer=(id,q,v)=>{const p=g.players.get(id);return !!p&&answer(p,{q,v});};
    function comeBack(p){p.out=0;place(p,Math.floor(rnd()*40),40);fx('back',p.x,p.y,p.id);}

    /* ── Items: picked up from the floor or won with a right answer, one at a time ── */
    function giveItem(p,k){const L=C.ITEM.LIST.filter(x=>x!==p.lastItem);p.item=k||L[Math.floor(rnd()*L.length)];p.lastItem=p.item;p.got=g.ct;fx('item',p.x,p.y,p.id,p.item);}
    g.giveItem=(id,k)=>{const p=g.players.get(id);if(p)giveItem(p,k);};
    // knock q away from (x,y): flies PUSH px, can't move for a moment, falls off any tile
    function knock(q,x,y,push,stun,by){
      const [dx,dy]=unit(q.x-x,q.y-y),d=dx||dy?[dx,dy]:[1,0],e=walk(q.x,q.y,d[0],d[1],push);
      q.kb=[Math.round(q.x),Math.round(q.y),Math.round(e.x),Math.round(e.y),Math.round(g.ct)];q.x=e.x;q.y=e.y;q.dx=q.dy=0;q.pn++;
      q.stun=Math.max(q.stun||0,g.ct+Math.max(stun,C.KB.T));q.kbSafe=g.ct+C.KB.SAFE;release(q);fx('knock',q.x,q.y,by,q.id);
    }
    const target=p=>q=>q!==p&&inPlay(q)&&!(q.kbSafe>g.ct);
    function useItem(p,m){
      if(levels()||g.ph!=='play'||!p.item||p.out||stunned(p)||['lava','cool'].includes(g.stage()))return false;
      const k=p.item,t=g.ct;p.item='';p.used++;g.tally.items++;
      if(k==='boots')p.boost=t+C.BOOTS.T;
      else if(k==='banana')g.traps.push({id:g.id++,x:Math.round(p.x),y:Math.round(p.y+8),by:p.id,t1:t+C.BANANA.LIFE});
      else if(k==='glove'){let a=Number(m?.a);if(!Number.isFinite(a))a=Math.atan2(p.fy,p.fx);
        // the nearest one in front (or right next to you)
        let best=null,bd=1e9;for(const q of g.players.values()){if(!target(p)(q))continue;const d=dist(p,q);if(d>C.GLOVE.REACH)continue;
          const off=Math.abs(Math.atan2(Math.sin(Math.atan2(q.y-p.y,q.x-p.x)-a),Math.cos(Math.atan2(q.y-p.y,q.x-p.x)-a)));
          if((off<C.GLOVE.HALF||d<C.GLOVE.NEAR)&&d<bd){bd=d;best=q;}}
        if(best)knock(best,p.x,p.y,C.GLOVE.PUSH,C.GLOVE.STUN,p.id);else fx('whiff',p.x,p.y,p.id);}
      fx('use',p.x,p.y,p.id,k);return true;
    }
    g.useItem=(id,a)=>{const p=g.players.get(id);return !!p&&useItem(p,{a});};
    // the shove (everyone, every 4 s): the nearest one right next to you
    function shove(p){
      if(levels()||g.ph!=='play'||p.out||stunned(p)||g.ct<(p.shv||0)||['lava','cool'].includes(g.stage()))return false;
      p.shv=g.ct+C.SHOVE.COOL;let best=null,bd=C.SHOVE.REACH+C.R;
      for(const q of g.players.values()){if(!target(p)(q))continue;const d=dist(p,q);if(d<bd){bd=d;best=q;}}
      if(best)knock(best,p.x,p.y,C.SHOVE.PUSH,C.SHOVE.STUN,p.id);else fx('whiff',p.x,p.y,p.id);
      return true;
    }
    g.shove=id=>{const p=g.players.get(id);return !!p&&shove(p);};

    /* ── Rounds ── */
    const pickTwist=()=>{if(!g.bag.length)g.bag=shuffle(C.TWISTS.slice());return g.bag.pop();};
    function newRound(){
      const n=(g.round?.n||0)+1,t0=g.ct,L=lenMs(g.len),run=C.RUN[0]+rnd()*(C.RUN[1]-C.RUN[0]);
      const tw=n===1?'':pickTwist(),grab=roundLen(n)+(tw==='swap'?C.SWAP.PLUS:tw==='run'?C.RUN_PLUS:0);
      const stop=Math.round(t0+run),t1=stop+grab,last=t1+C.LAVA+C.COOL+C.RUN[0]>=L;
      const r={n,t0,stop,t1,tw,last};g.round=r;
      // everyone back in: the ones who answered right while the lava was up come in from the edge
      for(const p of g.players.values()){p.tile=0;if(p.out===2)comeBack(p);}
      g.items=[];g.nextItem=t0+C.ITEM.FIRST;
      // the glowing tiles: room for SAFE_K of those still in
      const ins=[...g.players.values()].filter(inPlay).length,cap=ins<=6?2:3,need=Math.max(1,Math.ceil(ins*C.SAFE_K));
      const cells=shuffle([...Array(C.COLS*C.ROWS).keys()]);let ci=0;
      const mk=(o={})=>{const k=cells[ci++%cells.length];return {id:g.id++,c:k%C.COLS,r:Math.floor(k/C.COLS),cap,gold:0,on:stop,off:0,t1,who:[],...o};};
      const tiles=[];for(let i=0;i<Math.ceil(need/cap);i++)tiles.push(mk());
      if(tw==='fake'){const f=C.FAKE.N[0]+Math.floor(rnd()*(C.FAKE.N[1]-C.FAKE.N[0]+1));for(let i=0;i<f;i++)tiles.push(mk({off:stop+C.FAKE.OFF}));}
      if(tw==='swap'){const n2=tiles.length;for(let i=0;i<n2;i++){tiles[i].off=stop+C.SWAP.AT;tiles.push(mk({on:stop+C.SWAP.AT}));}}
      if(tw==='run'){const T=tiles[0],right=T.c<C.COLS/2;T.c=right?0:C.COLS-1;T.run=[T.c,right?C.COLS-1:0];}
      if(tw==='gold'||(n>2&&rnd()<0.35))tiles.push(mk({gold:1,cap:1}));
      g.tiles=tiles;fx('round',W/2,H/2,'',`${n}|${tw}|${last?1:0}`);
    }
    function judge(){
      const r=g.round;if(r.judged)return;r.judged=true;const k=r.last?C.PTS.LAST:1;
      for(const p of order()){
        if(!inPlay(p))continue;const T=p.tile&&g.tile(p.tile);
        if(T&&alive(T,r.t1)){const n=(T.gold?C.PTS.GOLD:C.PTS.SAFE)*k;p.score+=n;p.safe++;p.close=Math.min(p.close||1e9,Math.max(50,r.t1-p.onAt));if(T.gold)p.golds++;g.tally.safe++;fx('safe',p.x,p.y,p.id,n);}
        else{p.out=1;p.tile=0;p.dx=p.dy=0;p.cwait=0;p.burns++;g.tally.burn++;p.score=Math.max(0,p.score-C.PTS.BURN*k);fx('burn',p.x,p.y,p.id,C.PTS.BURN*k);}
      }
    }

    /* ── Phases ── */
    g.start=()=>{
      if(!g.qs.length)return false;
      for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);
      Object.assign(g,{ct:0,fx:[],end:null,round:null,tiles:[],items:[],traps:[],bag:[],tally:{safe:0,burn:0,right:0,items:0},
        qStat:g.qs.map(()=>({first:0,firstWrong:0,tries:0,wrong:0}))});
      const list=order();list.forEach((p,i)=>{ready(p,false);place(p,i,list.length);});
      g.L=null;if(levels()){LV().reset();g.ph='play';LV().tick(0);return true;}
      g.ph='count';g.cd=C.COUNT;return true;
    };
    function finish(outcome){
      const pool=order().map(p=>{
        let firstOk=0;const still=[];for(const [i,ok] of p.st?.first||[]){if(ok)firstOk++;else if(!p.st.fixed.has(i))still.push(i);}
        return {id:p.id,name:p.name,col:p.col,av:p.av,bot:p.bot,lv:p.lv,score:p.score||0,safe:p.safe||0,golds:p.golds||0,burns:p.burns||0,used:p.used||0,close:p.close||0,
          firstOk,firstN:p.st?.first.size||0,right:p.st?.right||0,wrong:p.st?.wrong||0,fixed:p.st?.fixed.size||0,still};
      }).sort((a,b)=>b.score-a.score||b.safe-a.safe||a.name.localeCompare(b.name));
      pool.forEach((p,i)=>{p.rank=i&&p.score===pool[i-1].score?pool[i-1].rank:i+1;});
      const hard=g.qStat.map((s,i)=>({i,text:g.qs[i]?.text||'',wrong:s.firstWrong,n:s.first,tries:s.tries}))
        .filter(x=>x.wrong>0).sort((a,b)=>b.wrong-a.wrong||b.wrong/b.n-a.wrong/a.n).slice(0,3);
      g.end={outcome,mode:g.mode,kind:levels()?g.kind:0,cleared:levels()?g.won.length:0,won:levels()?g.won.slice():[],stars:levels()?g.stars.slice():[],el:Math.round(g.el),lvs:levels()?g.lvs.slice():[],df:g.diff,players:pool,hard,tally:{...g.tally,rounds:g.round?.n||0},len:g.ct};
      g.end.awards=awards(g.end,rnd);
      for(const p of g.players.values()){p.dx=p.dy=0;p.tile=0;}
      g.round=null;g.L=null;g.tiles=[];g.ph='end';
    }
    g.finish=finish;
    g.stop=()=>{if(g.ph==='pause')g.ph=g.paused;if(g.ph==='lobby'||g.ph==='end')return;finish('stop');};
    g.toLobby=()=>{g.ph='lobby';g.round=null;g.L=null;g.tiles=[];g.items=[];g.traps=[];g.fx=[];g.end=null;for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);};
    g.pause=()=>{if(g.ph==='play'||g.ph==='count'){g.paused=g.ph;g.ph='pause';}};
    g.resume=()=>{if(g.ph==='pause')g.ph=g.paused;};

    g.tick=dt=>{
      if(g.ph==='count'){g.cd-=dt;if(g.cd<=0){g.cd=0;g.ph='play';newRound();}return;}
      if(g.ph!=='play')return;
      g.ct+=dt;
      if(levels()){const over=LV().tick(dt);if(over)finish(over);while(g.fx.length&&g.fx[0].at<g.ct-4000)g.fx.shift();return;}
      const t=g.ct,r=g.round,list=order();
      let st=stage(r,t);
      if(st==='grab'&&!r.told){r.told=true;fx('stop',W/2,H/2,'',r.tw);}
      if(st==='lava'&&!r.hot){r.hot=true;fx('lava',W/2,H/2);}
      if(st==='lava'&&t>=r.t1+C.JUDGE)judge();
      if(st==='cool'&&t>=r.t1+C.LAVA+C.COOL){if(r.last){finish('time');return;}newRound();st='run';}
      // tiles that went dark drop whoever stood on them; a sliding tile carries its riders
      for(const T of g.tiles){
        if(T.off&&t>=T.off&&T.who.length){for(const id of T.who){const p=g.players.get(id);if(p&&p.tile===T.id){p.tile=0;fx('drop',p.x,p.y,id,T.id);}}T.who=[];}
        if(T.run&&T.who.length){const m=tileAt(T,t);for(const id of T.who){const p=g.players.get(id);if(p){const q=confine(m.x+(p.ox||0),m.y+(p.oy||0));p.x=q.x;p.y=q.y;}}}
      }
      for(const p of list){
        if(p.bot)bot(p,st);
        if(frozen(p)||!(p.dx||p.dy))continue;
        const q=walk(p.x,p.y,p.dx,p.dy,pace(p,t)*dt/1000);p.x=q.x;p.y=q.y;
      }
      // items on the floor: while the music plays, one every few seconds (more for a big class)
      if(st==='run'&&t>=g.nextItem){g.nextItem=t+C.ITEM.EVERY;
        if(g.items.length<Math.max(3,Math.ceil(list.length/5))){const k=C.ITEM.LIST[Math.floor(rnd()*3)];
          g.items.push({id:g.id++,k,x:Math.round(X0+50+rnd()*(X1-X0-100)),y:Math.round(Y0+50+rnd()*(Y1-Y0-100))});}}
      for(const it of [...g.items]){const p=list.find(p=>inPlay(p)&&!p.item&&!stunned(p)&&Math.hypot(p.x-it.x,p.y-it.y)<C.R+C.ITEM.R);
        if(p){g.items.splice(g.items.indexOf(it),1);giveItem(p,it.k);}}
      // banana skins: the first other player on one slips
      for(const b of [...g.traps]){if(t>=b.t1){g.traps.splice(g.traps.indexOf(b),1);continue;}
        const q=list.find(q=>q.id!==b.by&&inPlay(q)&&!q.tile&&Math.hypot(q.x-b.x,q.y-b.y)<C.BANANA.R+C.R*0.6);
        if(q){g.traps.splice(g.traps.indexOf(b),1);q.stun=t+C.BANANA.STUN;q.dx=q.dy=0;fx('slip',q.x,q.y,b.by,q.id);}}
      while(g.fx.length&&g.fx[0].at<t-4000)g.fx.shift();
    };

    /* ── Robots (for trying the game alone): wander and pick up items while the music plays; when it stops, run (a
       moment later, some slower than others) to the nearest glowing tile with room. ── */
    function bot(p,st){
      const t=g.ct,B=p.bt;
      if(p.out===1){if(!B.ans)B.ans=t+C.BOT[0]+rnd()*C.BOT[1];if(t>=B.ans&&t>=(p.cwait||0)){B.ans=0;answer(p,{q:p.q,v:botValue(g.qs[p.q],rnd()<0.72)});}return;}
      if(p.out||stunned(p)||p.tile){p.dx=p.dy=0;return;}
      if(p.item&&t-p.got>1200&&t>=B.use){B.use=t+500;
        const near=[...g.players.values()].filter(q=>target(p)(q)&&dist(p,q)<C.GLOVE.REACH-10).sort((a,b)=>dist(p,a)-dist(p,b))[0];
        if(p.item==='glove'?near&&(near.tile||rnd()<0.3):p.item==='boots'?st==='grab'||rnd()<0.05:rnd()<0.08)useItem(p,{a:near?Math.atan2(near.y-p.y,near.x-p.x):undefined});}
      if(t>=(p.shv||0)&&rnd()<0.01&&[...g.players.values()].some(q=>target(p)(q)&&dist(p,q)<C.SHOVE.REACH+C.R))shove(p);
      let goal=null;
      if(st==='grab'){
        if(!B.react)B.react=g.round.stop+300+rnd()*1400;
        if(t<B.react){p.dx=p.dy=0;return;}
        let best=null,bd=1e9;for(const T of g.tiles){if(!alive(T,t)||T.who.length>=T.cap)continue;const m=tileAt(T,t),d=Math.hypot(m.x-p.x,m.y-p.y);if(d<bd){bd=d;best=T;}}
        if(best){const m=tileAt(best,t);if(onTile(best,t,p.x,p.y,-6)){claim(p,best,t,p.x,p.y);return;}goal=m;}
      }else{B.react=0;
        if(st!=='run'){p.dx=p.dy=0;return;}
        if(t>=B.next||!B.goal){B.next=t+1500+rnd()*2500;
          const it=!p.item&&g.items.reduce((a,i)=>!a||Math.hypot(i.x-p.x,i.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y)?i:a,null);
          B.goal=it&&rnd()<0.6?{x:it.x,y:it.y}:{x:X0+40+rnd()*(X1-X0-80),y:Y0+40+rnd()*(Y1-Y0-80)};}
        goal=B.goal;if(Math.hypot(goal.x-p.x,goal.y-p.y)<10){B.goal=null;p.dx=p.dy=0;return;}}
      if(!goal){p.dx=p.dy=0;return;}
      const [dx,dy]=unit(goal.x-p.x,goal.y-p.y);p.dx=dx*B.k;p.dy=dy*B.k;if(dx||dy){p.fx=dx;p.fy=dy;}
    }

    /* ── Snapshot for the phones (compact arrays). The coming stop and its tiles are only told LEAD ms ahead. ── */
    const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,ms=v=>Math.round(v||0);
    g.snapshot=()=>{
      const r=g.round,shown=!!r&&g.ct>=r.stop-C.LEAD;
      const s={ph:g.ph,ct:Math.round(g.ct),cd:Math.round(g.cd),len:g.len,nq:g.qs.length,pz:g.ph==='pause'?g.paused:'',md:g.mode,kd:g.kind,L:g.L||0,
        r:r?[r.n,r.t0,shown?r.stop:0,shown?r.t1:0,r.tw&&shown?r.tw:'',r.last?1:0]:0,
        t:shown?g.tiles.map(T=>[T.id,T.c,T.r,T.cap,T.gold,T.on,T.off,T.run||0,T.who.slice()]):[],
        p:order().map(p=>[p.id,p.name,p.col,p.seq,r1(p.x||0),r1(p.y||0),r2(p.dx||0),r2(p.dy||0),p.score||0,p.out||0,p.tile||0,p.item||'',ms(p.boost),ms(p.stun),p.pn||0,
          p.kb||0,p.q??-1,p.rs||0,p.rk??-1,ms(p.cd),ms(p.cwait),p.away?1:0,p.bot?1:0,p.dev||'',p.mseq||0,p.safe||0,p.burns||0,ms(p.shv),r2(p.fx??1),r2(p.fy??0),p.tm||1,ms(p.prot),p.bub||0,p.done||0,p.av,p.must||0]),
        i:g.items.map(i=>[i.id,i.k,i.x,i.y]),tr:g.traps.map(b=>[b.id,b.x,b.y,b.by,Math.round(b.t1)]),
        fx:g.fx.map(f=>[f.id,f.k,f.x,f.y,Math.round(f.at),f.by,f.w]),k:g.kicked.slice(-12)};
      if(g.end){const e=g.end;s.end={o:e.outcome,md:e.mode,kd:e.kind,wn:e.won,cl:e.cleared,st:e.stars,df:e.df,ta:e.tally,rv:e.shown?1:0,aw:e.awards,
        r:e.players.map(p=>[p.id,p.rank,p.score,p.safe,p.golds,p.burns,p.firstOk,p.firstN,p.right,p.fixed,p.name,p.col,p.bot?1:0,p.av,p.still.slice(0,3)])};}
      return s;
    };
    return g;
  }
  /* Unpack a snapshot into objects (phones). */
  function unpack(s){
    const r=Array.isArray(s.r)?{n:s.r[0],t0:s.r[1],stop:s.r[2]||0,t1:s.r[3]||0,tw:s.r[4]||'',last:!!s.r[5]}:null;
    return {...s,r,L:s.L||null,
      t:(s.t||[]).map(a=>({id:a[0],c:a[1],r:a[2],cap:a[3],gold:a[4],on:a[5],off:a[6],run:a[7]||null,who:a[8]||[],t1:r?.t1||0})),
      p:(s.p||[]).map(a=>({id:a[0],name:a[1],col:a[2],seq:a[3],x:a[4],y:a[5],dx:a[6],dy:a[7],score:a[8],out:a[9],tile:a[10],item:a[11],boost:a[12],stun:a[13],pn:a[14],
        kb:Array.isArray(a[15])?a[15]:null,q:a[16],rs:a[17],rk:a[18],cd:a[19],cwait:a[20],away:!!a[21],bot:!!a[22],dev:a[23],mseq:a[24],safe:a[25],burns:a[26],shv:a[27],fx:a[28],fy:a[29],tm:a[30]||1,prot:a[31]||0,bub:a[32]||0,done:a[33]||0,av:a[34]||0,must:a[35]||0})),
      i:(s.i||[]).map(a=>({id:a[0],k:a[1],x:a[2],y:a[3]})),tr:(s.tr||[]).map(a=>({id:a[0],x:a[1],y:a[2],by:a[3],t1:a[4]})),
      fx:(s.fx||[]).map(a=>({id:a[0],k:a[1],x:a[2],y:a[3],at:a[4],by:a[5],w:a[6]})),
      end:s.end?{...s.end,r:(s.end.r||[]).map(a=>({id:a[0],rank:a[1],score:a[2],safe:a[3],golds:a[4],burns:a[5],firstOk:a[6],firstN:a[7],right:a[8],fixed:a[9],name:a[10],col:a[11],bot:!!a[12],av:a[13]||0,still:a[14]||[]}))}:null};
  }
  // where a knocked player is drawn while flying ([x0,y0,x1,y1,t0])
  function kbPos(kb,t){if(!kb||t>=kb[4]+C.KB.T)return null;const k=clamp((t-kb[4])/C.KB.T,0,1),e=1-(1-k)*(1-k);return {x:kb[0]+(kb[2]-kb[0])*e,y:kb[1]+(kb[3]-kb[1])*e,h:Math.sin(k*Math.PI)*26};}
  /* Snapshots: Supabase's free plan allows about 100 messages a second, and every phone that receives one counts. */
  function snapGaps(phones){const min=Math.max(150,Math.round((phones+1)*1000/50));return [min,Math.max(min,180,Math.round((phones+1)*1000/38))];}

  /* The awards of one game: three drawn from everything somebody earned, so it is not the same people every time.
     [key, player id, number]; the words are in AWARDS. Robots win only when nobody real played. */
  const AWARDS={
    safe:{ico:'👣',name:'踩格子王',say:n=>`踩灭 ${n} 格`,ico2:'🗿',name2:'稳如石头',say2:n=>`站对 ${n} 次`},
    cool:{ico:'🧊',name:'最不怕烫',say:n=>n?`只被烫 ${n} 次`:'一次都没被烫'},
    phoenix:{ico:'🔥',name:'浴火重生',say:n=>`被烫 ${n} 次，还是回来了`},
    brain:{ico:'🧠',name:'答题王',say:n=>`答对 ${n} 题`},
    first:{ico:'🎯',name:'一次就对',say:n=>`${n} 题第一次就答对`},
    never:{ico:'💪',name:'永不放弃',say:n=>`答错后再答对 ${n} 题`},
    golds:{ico:'👑',name:'黄金脚',say:n=>`站上黄金格子 ${n} 次`},
    used:{ico:'🎒',name:'道具大师',say:n=>`用了 ${n} 个道具`},
    close:{ico:'😱',name:'最惊险',say:n=>`岩浆来前 ${(n/1000).toFixed(1)} 秒才站上`}};
  const awardOf=([k,,n],level)=>{const a=AWARDS[k];return {ico:!level&&a.ico2||a.ico,name:!level&&a.name2||a.name,say:(!level&&a.say2||a.say)(n)};};
  function awards(e,rnd=Math.random){
    const real=e.players.filter(p=>!p.bot),list=real.length?real:e.players,lvl=e.mode==='level',taken=new Set(),out=[];
    const rules=[['safe',p=>p.safe,1],['phoenix',p=>p.burns,3],['brain',p=>p.right,3],['first',p=>p.firstOk,3],['never',p=>p.fixed,1],
      ['cool',p=>p.safe>=3?100-p.burns:0,95],...(lvl?[]:[['golds',p=>p.golds,1],['used',p=>p.used,2],['close',p=>p.close&&p.close<1500?2000-p.close:0,1]])];
    for(let i=rules.length;i>1;){const j=Math.floor(rnd()*i--);[rules[i],rules[j]]=[rules[j],rules[i]];}
    for(const again of [false,true])for(const [k,v,min] of rules){   // somebody new first; the same person twice only to fill up
      if(out.length>=3||out.some(a=>a[0]===k))continue;
      const best=Math.max(0,...list.map(v));if(best<min)continue;
      const who=list.filter(p=>v(p)===best&&(again||!taken.has(p.id)));if(!who.length)continue;
      const p=who[Math.floor(rnd()*who.length)];taken.add(p.id);out.push([k,p.id,k==='cool'?p.burns:k==='close'?p.close:best]);}
    return out;
  }

  /* Results as a table (tab separated, pastes straight into Excel). Robots are left out. */
  function resultTable(end){
    const head=['名字 Name','名次 Rank','分数 Points','第一次就答对 First try','第一次答对率 %','一共答对 Right','答错 Wrong','订正 Fixed','还不会的题 Still wrong',end.mode==='level'?'踩灭格子 Tiles':'站对 Safe','被烫 Burned'];
    const rows=end.players.filter(p=>!p.bot).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.name,p.rank,p.score,`${p.firstOk}/${p.firstN}`,p.firstN?Math.round(p.firstOk/p.firstN*100):'',
      p.right,p.wrong,p.fixed,p.still.map(i=>i+1).join(' '),p.safe,p.burns]);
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
  function createLocalNet(lag=0){
    const chans=new Map(),post=(topic,event,payload)=>{const c=new BroadcastChannel('lava:'+topic);c.postMessage({event,payload});c.close();};
    const send=(topic,event,payload)=>{if(lag>0)setTimeout(()=>post(topic,event,payload),lag*(0.75+Math.random()*0.5));else post(topic,event,payload);return true;};
    return {
      join(topic,fn){const c=new BroadcastChannel('lava:'+topic);c.onmessage=e=>fn(e.data.event,e.data.payload);chans.set(topic,c);},
      leave(topic){chans.get(topic)?.close();chans.delete(topic);},
      push:send,post:(t,e,p)=>Promise.resolve(send(t,e,p)),onStatus:fn=>fn(true),downFor:()=>0,close(){for(const c of chans.values())c.close();}
    };
  }
  /* GitHub Pages lets a browser keep a page for 10 minutes: at start-up, ask again; a newer version → switch to it once. */
  function latestVersion(){
    if(typeof fetch==='undefined'||typeof location==='undefined')return Promise.resolve('');
    return fetch(location.pathname+'?fresh='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'')
      .then(t=>(/name="lava-version" content="([0-9a-f]{7})"/.exec(t)||[])[1]||'').catch(()=>'');
  }
  function freshen(busy=()=>false,onNewer){
    if(typeof document==='undefined')return '';
    const ver=document.querySelector('meta[name="lava-version"]')?.content||'';
    if(!/^[0-9a-f]{7}$/.test(ver)||/[?&]local\b/.test(location.search))return ver;
    latestVersion().then(v=>{
      if(!v||v===ver)return;if(busy()){onNewer?.(v);return;}
      let tried='';try{tried=sessionStorage.getItem('lumi-lava-upd')||'';}catch{}
      if(tried===v){onNewer?.(v);return;}
      try{sessionStorage.setItem('lumi-lava-upd',v);}catch{}
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);
    });
    return ver;
  }
  /* ── Sound lives in audio.js (LavaAudio); without it (the tests) these do nothing. ── */
  const LA=()=>root.LavaAudio;
  const sfx=new Proxy({},{get:(_,k)=>k==='unlock'?()=>LA()?.unlock():()=>LA()?.sfx(k)});
  function pressFeedback(){
    if(typeof document==='undefined')return;
    const sel='button,.btn,[role="button"]';let held=null;
    const off=()=>{if(held){held.classList.remove('pressed');held=null;}};
    document.addEventListener('pointerdown',e=>{const b=e.target.closest?.(sel);if(!b||b.disabled)return;off();held=b;b.classList.add('pressed');
      if(b.hasAttribute('data-quiet'))return;sfx.unlock();sfx.tap();if(navigator.vibrate)try{navigator.vibrate(8);}catch{}},true);
    for(const ev of ['pointerup','pointercancel','dragstart'])document.addEventListener(ev,off,true);
    document.addEventListener('touchstart',()=>{},{passive:true});
  }

  const api={C,W,H,clamp,rng,pickRoom,lenMs,unit,confine,walk,pace,tileAt,alive,onTile,stage,edgeSpot,kbPos,botValue,createGame,unpack,snapGaps,resultTable,awards,awardOf,
    createNet,createLocalNet,freshen,latestVersion,pressFeedback,sfx};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.LavaGame=api;
})(globalThis);
