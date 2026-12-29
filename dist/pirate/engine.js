/* 海盗金库 PIRATE VAULT — the rules, shared by the teacher's console (host.js) and the students' phones (player.js).
   Everyone plays alone, each at their own pace. Answer a question; a right answer opens a choice of treasure chests:
     木箱 wood / 金箱 gold / 神秘箱 mystery — the same things with the same chances (only the look differs, POOL):
       some gold, a lot of gold, gold ×2, a loss of 10 or 20 %, nothing, or a card: steal 20 % from someone, swap gold with
       someone, lock half your gold in your 保险箱 (safe for good), set a trap (whoever comes for you next is robbed
       instead), a magnifier (see inside one chest next time)
     皇冠箱 crown — only on a streak: always good
   Three right answers in a row give a fourth chest; every fifth one in a row, a crown chest. A question answered wrong
   before and right now (订正) opens only two chests: a first-try right answer is worth more.
   A wrong answer: 3 s wait, the streak is gone, the question comes back three questions later.
   Stealing or swapping is not certain: the victim's phone jumps to a little game of a few seconds (记密码 remember a code,
   按顺序点 tap the coins in order, 找不同 find the odd chest, 滑方向 swipe the arrows; one at random, harder for the
   leader) — win it, and the attack is blocked. Robbed: 30 s to take revenge (twice as much back, no blocking).
   The leader carries a bounty (robbing them takes 30 %). Nobody can be attacked again for 8 s after an attack, nor by the
   same pirate within 15 s.
   Events about every minute, announced 3 s ahead: 黄金时间 (15 s of double gold), 巨型宝箱 (the class answers N questions
   together in 40 s, everyone who helped shares the treasure), 海盗收税 (the top three pay 10 % to the bottom five).
   The last 60 s: the ranking is hidden; the last 30 s: no more swaps (a swap card steals instead). The most gold
   (in hand + in the safe) wins.
   The teacher's computer is the referee: it runs createGame, checks every answer (phones never get the answers), rolls
   the chests (the phone gets them closed, already rolled, so opening one shows at once) and decides every attack. */
(root=>{
  'use strict';
  const C={
    COUNT:3000,AWAY:10000,MAX_PLAYERS:45,MINUTES:[4,5,6,7,8,10],LEN:7,
    WRONG:3000,                             // a wrong answer: wait 3 s
    STREAK:{MORE:3,CROWN:5},                // 3 right in a row: a fourth chest; every 5th in a row: a crown chest
    STEAL:0.2,BOUNTY:0.3,TRAP:0.25,SAFE:0.5,
    DEF:{GRACE:1500,PAIR:15000,AFTER:8000}, // the victim's little game (its own time + 1.5 s for the network); the same pirate on the same victim: 15 s; anybody on a victim just attacked: 8 s
    BOT_BLOCK:[0.5,0.35],                   // robots win the little game half the time (the leader's harder one: 35 %)
    REV:{T:30000,X:2},                      // revenge: 30 s, twice what was taken
    EVENT:{FIRST:60000,EVERY:[55000,70000],WARN:3000,END:75000,LIST:['gold','giant','tax'],GOLD:15000,GIANT:{T:40000,PER:1.2,MIN:8,PAY:6},KRAKEN:{T:25000,ARMS:3,PAY:2,WIN:5,EAT:0.05,OUT:3500},DUR:{giant:46000,gold:18000,tax:32000},MIN_GAP:12000},
    HIDE:60000,NOSWAP:30000,                // the last 60 s: the ranking is hidden; the last 30 s: no swaps
    COLORS:['#ff5d5d','#2fb5ff','#ffc93c','#4fd67a','#ff8a3d','#b07cff','#ff6fb5','#2ee0c6','#6f8dff','#e0e0e0','#ff9f8a','#b6e04a'],
    NET:{BUDGET:80},                        // the free cloud: about 100 messages a second, sending and every receiver both count
    BOT:[4000,9000],BOT_OK:0.72
  };
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  function pickRoom(used){for(let n=1;n<10000;n++){const c=String(n).padStart(4,'0');if(!used.has(c))return c;}return '0001';}
  function lenMs(len){const m=Number(len);return m>=1&&m<=30?Math.round(m*60000):C.LEN*60000;}
  // the size of a chest's gold grows with the game: 10 at the start, +4 a minute (rounded to 5)
  const unit=ct=>Math.max(10,Math.round((10+4*ct/60000)/5)*5);
  const noSwap=(ct,len)=>lenMs(len)-ct<=C.NOSWAP;
  const hidden=(ct,len)=>lenMs(len)-ct<=C.HIDE;

  /* The little games that block an attack. Each is built from a seed, so the phone draws it and the teacher's computer
     checks the answer the same way. h: hard (the victim is the leader, with the bounty). Times in ms; the phone keeps its
     own clock from the moment the game shows up (fair whatever the network), the teacher's computer allows GRACE more.
       code  — 4 digits (hard 5) shown for a moment, then typed back on a keypad
       order — coins numbered 1..4 (hard 6) scattered on a grid, tapped in order
       odd   — 9 chests (hard 16), one a slightly different colour (hard: closer), tap it
       swipe — 4 arrows (hard 5), swiped one by one */
  const MINI={
    code:{zh:'记密码',en:'Remember the code',n:[4,5],show:[1200,1400],T:[4000,4500]},
    order:{zh:'按顺序点',en:'Tap in order',n:[4,6],T:[3000,3800],cols:4,rows:4},
    odd:{zh:'找不同',en:'Find the odd one',n:[9,16],T:[3200,3200],d:[34,22],l:[11,7]},   // hue and lightness apart (2026-12-06: 18° hue alone was invisible in greens/blues)
    swipe:{zh:'滑方向',en:'Swipe the arrows',n:[4,5],T:[4000,4500]}
  };
  const MINI_KINDS=Object.keys(MINI);
  function miniGame(k,seed,h){
    const M=MINI[k],i=h?1:0,r=rng(seed),n=M.n[i];
    const g={k,h:!!h,T:(M.show?M.show[i]:0)+M.T[i],show:M.show?M.show[i]:0};
    if(k==='code')g.ans=Array.from({length:n},()=>Math.floor(r()*10));
    else if(k==='order'){const cells=[...Array(M.cols*M.rows).keys()];for(let j=cells.length-1;j>0;j--){const x=Math.floor(r()*(j+1));[cells[j],cells[x]]=[cells[x],cells[j]];}
      g.cells=cells.slice(0,n);g.cols=M.cols;g.rows=M.rows;g.ans=Array.from({length:n},(_,j)=>j+1);}
    else if(k==='odd'){g.n=n;g.hue=Math.floor(r()*360);g.d=M.d[i]*(r()<0.5?-1:1);g.l=M.l[i]*(r()<0.5?-1:1);g.odd=Math.floor(r()*n);g.ans=g.odd;}
    else if(k==='swipe'){g.ans=[];let last=-1;for(let j=0;j<n;j++){let a;do a=Math.floor(r()*4);while(a===last&&r()<0.7);g.ans.push(a);last=a;}}
    return g;
  }
  function miniCheck(k,seed,h,v){const a=miniGame(k,seed,h).ans;return Array.isArray(a)?Array.isArray(v)&&v.length===a.length&&a.every((x,j)=>Number(v[j])===x):Number(v)===a&&v!==null&&v!=='';}

  /* What a card does to its owner's gold (g: gold in hand). Returns the change (steal/swap/safe/trap/mag: 0 here). */
  function cardGain(c,g,u,golden){
    let n=0;
    if(c.k==='add')n=c.n;
    else if(c.k==='mul')n=Math.max(g,c.n||4*u);     // ×2 (at least a little gold when you have almost none)
    else if(c.k==='lose')n=-Math.floor(g*c.n);
    return golden&&n>0?n*2:n;
  }
  /* The words on a card (the phone, the big screen). */
  function cardText(c,swapOff){
    switch(c.k){
      case 'add':return `+${c.n}`;
      case 'mul':return '金币 ×2';
      case 'lose':return `失去 ${Math.round(c.n*100)}%`;
      case 'none':return '空的';
      case 'steal':return '偷 20%';
      case 'swap':return swapOff?'偷 20%':'交换金币';
      case 'safe':return '保险箱';
      case 'trap':return '陷阱';
      case 'mag':return '放大镜';
    }
    return '';
  }

  /* Rolling one chest. Wood, gold and mystery all hold the same things with the same chances (2026-12-05, the user:
     otherwise students learn which colour pays and always pick it) — the colour is only the look. Only the crown
     chest (every fifth right answer in a row) is special: always something good. */
  const POOL=[        // [chance %, card]
    [35,'add'],[11,'big'],[7,'mul'],[6,'lose10'],[4,'lose20'],[8,'none'],      // losses: at most 20 % (the user: half was too much)
    [10,'steal'],[4,'swap'],[6,'safe'],[5,'trap'],[4,'mag']];
  function roll(t,u,rnd,swapOff){
    const pick=a=>a[Math.floor(rnd()*a.length)];
    if(t==='c')return rnd()<0.5?{t,k:'add',n:u*pick([12,14,16,18,20])}:{t,k:'mul',n:10*u};
    let r=rnd()*100,k='none';for(const [w,x] of POOL){if(r<w){k=x;break;}r-=w;}
    if(k==='add')return {t,k,n:u*pick([2,3,4,5])};
    if(k==='big')return {t,k:'add',n:u*pick([8,10,12,14])};
    if(k==='mul')return {t,k,n:4*u};
    if(k.startsWith('lose'))return {t,k:'lose',n:Number(k.slice(4))/100};
    if(k==='swap'&&swapOff)return {t,k:'steal'};
    return {t,k};
  }
  /* The chests after a right answer: three (wood, gold, mystery — only their looks differ) in a random order, a fourth
     on a streak of 3+, a crown on every fifth in a row; a corrected answer (wrong first) gets only two. */
  function chestKinds(streak,fixed,rnd){
    const a=['w','g','m'];
    for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    if(fixed)return a.slice(0,2);
    if(streak>=C.STREAK.MORE){const x=streak%C.STREAK.CROWN===0?'c':['w','g','m'][Math.floor(rnd()*3)];a.splice(Math.floor(rnd()*4),0,x);}
    return a;
  }
  const botValue=(q,ok)=>q.type==='fill'?(ok?(q.accept||[''])[0]:'\u0000'):ok?q.answer:[0];

  function createGame(opt={}){
    const rnd=opt.rng||Math.random,check=opt.check||(()=>false),clock=opt.now||(()=>Date.now());
    const g={ph:'lobby',paused:'',cd:0,ct:0,len:C.LEN,qs:[],players:new Map(),kicked:[],seq:0,fx:[],id:1,leader:'',
      ev:null,nextEv:1e12,lastEv:'',evBag:[],qStat:[],end:null,tally:{right:0,steals:0,swaps:0,blocks:0,gold:0,revenge:0},defId:1};
    const here=p=>p.bot||!p.away;
    const live=()=>g.ph==='play';
    const order=()=>[...g.players.values()].sort((a,b)=>a.seq-b.seq);
    const score=p=>(p.gold||0)+(p.safe||0);
    g.score=score;
    function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
    function fx(k,by='',w=''){g.fx.push({id:g.id++,k,at:g.ct,by,w:String(w)});if(g.fx.length>60)g.fx.splice(0,g.fx.length-60);}
    const golden=()=>g.ev&&g.ev.k==='gold'&&g.ct>=g.ev.t0&&g.ct<g.ev.t1;

    function ready(p){
      Object.assign(p,{gold:0,safe:0,streak:0,best:0,rs:0,rk:-1,box:null,bx:0,pk:0,wait:0,def:null,att:'',rev:null,trap:false,mag:0,shield:0,
        stole:0,lost:0,blocks:0,revenged:0,swaps:0,chests:0,give:0,
        pairs:new Map(),queue:shuffle(g.qs.map((_,k)=>k)),st:{first:new Map(),fixed:new Set(),right:0,wrong:0,good:new Set()},
        bt:{next:clock()+C.BOT[0]+rnd()*C.BOT[1],act:0,def:0,rev:0}});
      p.q=p.queue.length?p.queue.shift():-1;
    }
    g.setQuestions=list=>{g.qs=list.slice();};
    g.join=(id,name,o={})=>{
      id=String(id||'');if(!id)return null;let p=g.players.get(id);
      if(!p){if(g.players.size>=C.MAX_PLAYERS)return null;const seq=g.seq++;
        p={id,name:String(name||'').trim().slice(0,24)||'?',seq,col:seq%C.COLORS.length,bot:!!o.bot,dev:o.dev||'',lv:o.lv||'',seen:clock(),away:false};
        g.players.set(id,p);if(g.ph!=='lobby')ready(p);}
      else{if(name)p.name=String(name).trim().slice(0,24);if(o.dev)p.dev=o.dev;p.seen=clock();p.away=false;}
      g.kicked=g.kicked.filter(k=>k!==id);
      return p;
    };
    g.kick=id=>{const p=g.players.get(id);if(!p)return;cancelAttacks(p);g.players.delete(id);g.kicked.push(id);};
    g.input=m=>{
      if(!m||!m.id)return null;
      if(m.k==='join')return g.join(m.id,m.name,{dev:m.dev,lv:m.lv});
      const p=g.players.get(m.id);if(!p)return null;
      p.seen=clock();p.away=false;
      switch(m.k){
        case 'hi':return p;
        case 'bye':p.seen=0;p.away=true;if(g.ph==='lobby')g.players.delete(p.id);return p;
        case 'ans':if(m.pick)pick(p,m.pick);return answer(p,m)?p:null;
        case 'pick':return pick(p,m)?p:null;
        case 'def':return defend(p,m)?p:null;
        case 'rev':return revenge(p)?p:null;
      }
      return null;
    };
    g.sweep=()=>{let changed=false;const t=clock();
      for(const p of [...g.players.values()]){if(p.bot)continue;const away=t-p.seen>C.AWAY;
        if(away&&g.ph==='lobby'){g.players.delete(p.id);changed=true;}
        else if(away!==p.away){p.away=away;changed=true;}}
      return changed;};

    /* ── Answering ── */
    function answer(p,m){
      if(!live()||p.q<0||Number(m.q)!==p.q||g.ct<p.wait-300)return false;
      if(p.box)p.box=null;   // a chest never opened (the phone moved on): gone
      const i=p.q,ok=!!check(g.qs[i],m.v),S=g.qStat[i];S.tries++;if(!ok)S.wrong++;
      const wasWrong=p.st.first.get(i)===false&&!p.st.fixed.has(i);
      if(!p.st.first.has(i)){p.st.first.set(i,ok);S.first++;if(!ok)S.firstWrong++;}
      else if(ok&&wasWrong)p.st.fixed.add(i);
      if(ok){p.st.right++;p.st.good.add(i);g.tally.right++;p.streak++;p.best=Math.max(p.best,p.streak);p.queue.push(i);
        // 章鱼来袭: held by the kraken, a right answer cuts an arm straight away (no chest: on to the next question);
        // free, it opens a chest as usual and also cuts an arm off whoever is held the most
        if(!krakenChop(p)){const u=unit(g.ct),sw=noSwap(g.ct,g.len),kinds=chestKinds(p.streak,wasWrong,rnd);
          p.bx++;p.box={id:p.bx,cards:kinds.map(t=>roll(t,u,rnd,sw)),peek:-1};
          if(p.mag>0){p.mag--;p.box.peek=Math.floor(rnd()*p.box.cards.length);}
          krakenHelp(p);}
        giantHelp(p);}
      else{p.st.wrong++;p.streak=0;p.wait=g.ct+C.WRONG;p.queue.splice(Math.min(3,p.queue.length),0,i);}
      p.q=p.queue.length?p.queue.shift():-1;p.rs++;p.rk=ok?1:0;
      return true;
    }
    /* Opening a chest: i, the chest; to, the victim for a steal or a swap. */
    function pick(p,m){
      const b=p.box;if(!live()||!b||Number(m.b)!==b.id)return false;
      const c=b.cards[Number(m.i)];if(!c)return false;
      p.box=null;p.pk=b.id;p.chests++;
      const u=unit(g.ct);let k=c.k;
      // a swap is only with someone holding more gold in hand (it always helps): nobody richer, the last 30 s, the
      // phone already showing it as a steal, or the chosen one no longer richer → a steal
      if(k==='swap'){const v=g.players.get(String(m.v||''));if(noSwap(g.ct,g.len)||m.as==='steal'||!richerThan(p)||(v&&v.gold<=p.gold))k='steal';}
      if(k==='steal'||k==='swap'){attack(p,k,String(m.v||''));return true;}
      if(k==='safe'){const n=Math.floor(p.gold*C.SAFE);p.gold-=n;p.safe+=n;fx('safe',p.id,n);return true;}
      if(k==='trap'){p.trap=true;fx('trap',p.id);return true;}
      if(k==='mag'){p.mag++;fx('mag',p.id);return true;}
      const n=cardGain({...c,k},p.gold,u,golden());p.gold=Math.max(0,p.gold+n);if(n>0)g.tally.gold+=n;
      fx(n>0?'gain':n<0?'loss':'none',p.id,`${n}|${c.t}|${k}`);
      if(c.t==='c'&&n>0)fx('crown',p.id,n);
      return true;
    }
    const richerThan=p=>[...g.players.values()].some(v=>v!==p&&(v.gold||0)>(p.gold||0));
    /* Who can be attacked by p right now (the phone shows the same list). */
    const canHit=(p,v)=>v&&v!==p&&!(v.def)&&(v.shield||0)<=g.ct&&((p.pairs.get(v.id)||0)<=g.ct);
    g.canHit=(a,b)=>canHit(g.players.get(a),g.players.get(b));
    function attack(p,k,to){
      const v=g.players.get(to);
      if(!canHit(p,v)){fx('miss',p.id,k);return false;}
      p.pairs.set(v.id,g.ct+C.DEF.PAIR);
      if(v.trap){   // a trap: the attacker is robbed instead
        v.trap=false;const n=Math.floor(p.gold*C.TRAP);p.gold-=n;v.gold+=n;p.lost+=n;v.stole+=n;v.shield=g.ct+C.DEF.AFTER;
        fx('trapped',v.id,`${p.id}|${n}`);return true;}
      // the victim's little game: a different one from last time, harder for the leader
      const kinds=MINI_KINDS.filter(m=>m!==v.lastMini),gk=kinds[Math.floor(rnd()*kinds.length)],h=v.id===g.leader&&!hidden(g.ct,g.len),seed=1+Math.floor(rnd()*2e9);
      v.lastMini=gk;
      v.def={id:g.defId++,by:p.id,k,g:gk,s:seed,h,t0:g.ct,t1:g.ct+miniGame(gk,seed,h).T+C.DEF.GRACE};p.att=v.id;
      v.bt.def=clock()+1500+rnd()*2500;
      fx('try',p.id,`${v.id}|${k}`);
      return true;
    }
    function defend(p,m){
      const d=p.def;if(!live()||!d||Number(m.d)!==d.id)return false;
      resolve(p,miniCheck(d.g,d.s,d.h,m.v));return true;
    }
    function resolve(v,blocked){
      const d=v.def;v.def=null;const a=g.players.get(d.by);if(a&&a.att===v.id)a.att='';
      v.shield=g.ct+C.DEF.AFTER;
      if(blocked){v.blocks++;g.tally.blocks++;fx('block',v.id,`${d.by}|${d.k}`);return;}
      if(!a)return;
      // a swap (the victim no longer richer by now: a steal instead)
      if(d.k==='swap'&&!noSwap(g.ct,g.len)&&v.gold>a.gold){const x=a.gold;a.gold=v.gold;v.gold=x;a.swaps++;g.tally.swaps++;fx('swap',a.id,`${v.id}|${a.gold-v.gold}`);return;}
      const rate=v.id===g.leader&&!hidden(g.ct,g.len)?C.BOUNTY:C.STEAL,n=Math.floor(v.gold*rate);
      v.gold-=n;a.gold+=n;a.stole+=n;v.lost+=n;g.tally.steals++;
      if(n>0)v.rev={by:a.id,n,t1:g.ct+C.REV.T};
      v.bt.rev=clock()+1000+rnd()*3000;
      fx('steal',a.id,`${v.id}|${n}|${rate===C.BOUNTY?1:0}`);
    }
    function cancelAttacks(p){
      if(p.def){const a=g.players.get(p.def.by);if(a)a.att='';p.def=null;}
      for(const v of g.players.values())if(v.def&&v.def.by===p.id)v.def=null;
    }
    function revenge(p){
      const r=p.rev;if(!live()||!r||g.ct>r.t1)return false;
      p.rev=null;const t=g.players.get(r.by);if(!t)return false;
      const n=Math.min(t.gold,r.n*C.REV.X);t.gold-=n;p.gold+=n;p.revenged+=n;t.lost+=n;g.tally.revenge++;
      fx('revenge',p.id,`${t.id}|${n}`);return true;
    }

    /* ── Events ── */
    // the three events take turns (a shuffled bag), so every game sees all of them; the tax waits in the bag until there are 3 pirates
    const evOk=()=>true;
    function pickEv(){
      if(!g.evBag.length){g.evBag=shuffle([...C.EVENT.LIST]);if(g.evBag[0]===g.lastEv)g.evBag.push(g.evBag.shift());}
      const i=g.evBag.findIndex(evOk);if(i>=0)return g.evBag.splice(i,1)[0];
      const alt=C.EVENT.LIST.filter(k=>evOk(k)&&k!==g.lastEv);return alt[Math.floor(rnd()*alt.length)]||'gold';}
    // the wait after an event: shorter when the turns still to come would not fit before the last 75 seconds
    function evGap(){const E=C.EVENT,normal=E.EVERY[0]+rnd()*(E.EVERY[1]-E.EVERY[0]),left=g.evBag.length;if(!left)return normal;
      const room=lenMs(g.len)-E.END-g.ct-g.evBag.reduce((a,k)=>a+E.DUR[k],0);return Math.round(Math.min(normal,Math.max(E.MIN_GAP,room/left)));}
    function startEvent(force){
      let k;if(C.EVENT.LIST.includes(force)){k=force;const i=g.evBag.indexOf(k);if(i>=0)g.evBag.splice(i,1);}else k=pickEv();g.lastEv=k;
      const t0=g.ct+C.EVENT.WARN,T=k==='gold'?C.EVENT.GOLD:k==='giant'?C.EVENT.GIANT.T:C.EVENT.KRAKEN.T;
      // 章鱼来袭 (k 'tax', the old name kept inside): every pirate here is held by 3 arms; a right answer cuts one
      const grip=new Map();if(k==='tax')for(const p of g.players.values())if(!p.away)grip.set(p.id,C.EVENT.KRAKEN.ARMS);
      g.ev={k,t0,t1:t0+T,n:k==='giant'?Math.max(C.EVENT.GIANT.MIN,Math.round(g.players.size*C.EVENT.GIANT.PER)):k==='tax'?grip.size*C.EVENT.KRAKEN.ARMS:0,got:0,help:new Map(),grip,done:false};
      fx('ev',k,k);
    }
    g.startEvent=k=>{if(g.ph!=='play'||g.ev)return false;startEvent(k);return true;};   // (the teacher's 试看 buttons, the tests)
    function giantHelp(p){const e=g.ev;if(!e||e.k!=='giant'||e.done||g.ct<e.t0||g.ct>=e.t1)return;
      e.got++;e.help.set(p.id,(e.help.get(p.id)||0)+1);if(e.got>=e.n)giantOpen();}
    function giantOpen(){const e=g.ev;e.done=true;e.t1=g.ct+3000;const u=unit(g.ct);let total=0;
      const share=[];   // who helped how much and got what: each phone shows its own share ("id~n~gold;…" — ids hold ':')
      for(const [id,n] of e.help){const p=g.players.get(id);if(!p)continue;const add=n*C.EVENT.GIANT.PAY*u;p.gold+=add;total+=add;share.push(`${id}~${n}~${add}`);}
      g.tally.gold+=total;fx('giant',`${e.help.size}`,`${total}|${share.join(';')}`);}
    // 章鱼来袭: a right answer cuts one of your arms (+ a little gold); all cut = the kraken is beaten (everyone held gets a
    // reward); time up = every arm still holding eats 5% of that pirate's gold, shared by those who cut themselves free
    const krFight=()=>{const e=g.ev;return e&&e.k==='tax'&&!e.done&&g.ct>=e.t0&&g.ct<e.t1?e:null;};
    function krakenChop(p){const e=krFight(),K=C.EVENT.KRAKEN;if(!e)return false;
      const left=e.grip.get(p.id)||0;if(!left)return false;e.grip.set(p.id,left-1);e.got++;e.help.set(p.id,(e.help.get(p.id)||0)+1);
      const add=K.PAY*unit(g.ct);p.gold+=add;g.tally.gold+=add;fx('chop',p.id,`${left-1}|${add}|${e.got}|${e.n}|`);
      if(e.got>=e.n)krakenEnd(true);return true;}
    function krakenHelp(p){const e=krFight();if(!e)return;let best=null,most=0;
      for(const [id,n] of e.grip)if(n>most||(n===most&&n>0&&rnd()<0.5)){best=id;most=n;}
      if(!best)return;e.grip.set(best,most-1);e.got++;e.help.set(p.id,(e.help.get(p.id)||0)+1);
      fx('chop',best,`${most-1}|0|${e.got}|${e.n}|${p.id}`);   // w[4]: who cut it for them
      if(e.got>=e.n)krakenEnd(true);}
    function krakenEnd(win){const e=g.ev,K=C.EVENT.KRAKEN,u=unit(g.ct);e.done=true;e.t1=g.ct+K.OUT;
      if(win){const add=K.WIN*u;let n=0;for(const id of e.grip.keys()){const p=g.players.get(id);if(p){p.gold+=add;n++;}}g.tally.gold+=add*n;fx('kraken','win',`${add}|${n}`);return;}
      let pot=0;const eaten=[],free=[];
      for(const [id,left] of e.grip){const p=g.players.get(id);if(!p)continue;
        if(left>0){const n=Math.floor((p.gold||0)*K.EAT*left);p.gold-=n;p.lost+=n;pot+=n;eaten.push(`${id}~${left}~${n}`);}else free.push(p);}
      const each=free.length?Math.floor(pot/free.length):0;for(const p of free)p.gold+=each;
      fx('kraken','lose',`${pot}|${each}|${eaten.join(';')}|${free.map(p=>p.id).join(';')}`);}

    /* ── Robots ── */
    function botTick(p,t){
      if(p.def&&t>=p.bt.def){resolve(p,rnd()<C.BOT_BLOCK[p.def.h?1:0]);return;}
      if(p.rev&&t>=p.bt.rev){if(rnd()<0.75)revenge(p);else p.rev=null;}
      if(t<p.bt.next||g.ct<p.wait)return;
      if(p.box){const b=p.box,i=b.peek>=0&&b.cards[b.peek].k!=='lose'&&b.cards[b.peek].k!=='none'?b.peek:Math.floor(rnd()*b.cards.length),c=b.cards[i];
        let to='';if(c.k==='steal'||c.k==='swap'){const list=[...g.players.values()].filter(v=>canHit(p,v)&&(c.k!=='swap'||v.gold>p.gold||!richerThan(p))).sort((a,b)=>score(b)-score(a)).slice(0,5);to=list.length?list[Math.floor(rnd()*list.length)].id:'';}
        pick(p,{b:b.id,i,v:to});p.bt.next=t+600+rnd()*1500;return;}
      if(p.q<0)return;
      answer(p,{q:p.q,v:botValue(g.qs[p.q],rnd()<C.BOT_OK)});
      p.bt.next=t+C.BOT[0]+rnd()*C.BOT[1];
    }

    /* ── Phases ── */
    g.start=()=>{
      if(!g.qs.length)return false;
      for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);
      Object.assign(g,{ct:0,fx:[],leader:'',end:null,ev:null,hid:false,ns:false,nextEv:C.EVENT.FIRST,lastEv:'',evBag:[],defId:1,
        tally:{right:0,steals:0,swaps:0,blocks:0,gold:0,revenge:0},qStat:g.qs.map(()=>({first:0,firstWrong:0,tries:0,wrong:0}))});
      order().forEach(p=>ready(p));
      g.ph='count';g.cd=C.COUNT;return true;
    };
    g.tick=dt=>{
      if(g.ph==='count'){g.cd-=dt;if(g.cd<=0){g.ph='play';g.ct=0;}return;}
      if(!live())return;
      g.ct+=dt;const L=lenMs(g.len),t=clock();
      // the victims' little games run out: the attack goes through
      for(const p of g.players.values())if(p.def&&g.ct>=p.def.t1)resolve(p,false);
      for(const p of g.players.values())if(p.rev&&g.ct>p.rev.t1)p.rev=null;
      for(const p of g.players.values())if(p.bot)botTick(p,t);
      // events
      if(!g.ev&&g.ct>=g.nextEv&&L-g.ct>C.EVENT.END)startEvent();
      const e=g.ev;
      if(e){if(e.k==='tax'&&!e.done&&g.ct>=e.t1)krakenEnd(false);
        if(e.k==='giant'&&!e.done&&g.ct>=e.t1){e.done=true;fx('giantfail','',`${e.got}|${e.n}`);}
        if(g.ct>=e.t1){g.ev=null;g.nextEv=g.ct+evGap();}}
      // the leader (with the bounty)
      let best=null;for(const p of g.players.values())if(score(p)>0&&(!best||score(p)>score(best)||score(p)===score(best)&&p.seq<best.seq))best=p;
      g.leader=best?best.id:'';
      if(!g.hid&&hidden(g.ct,g.len)){g.hid=true;fx('hide');}
      if(!g.ns&&noSwap(g.ct,g.len)){g.ns=true;fx('noswap');}
      if(g.ct>=L)finish('time');
    };
    function finish(outcome){
      for(const p of g.players.values())if(p.def)resolve(p,false);
      const pool=order().map(p=>{
        let firstOk=0;const still=[];for(const [i,ok] of p.st?.first||[]){if(ok)firstOk++;else if(!p.st.fixed.has(i))still.push(i);}
        return {id:p.id,name:p.name,col:p.col,bot:p.bot,lv:p.lv,score:score(p),gold:p.gold||0,safe:p.safe||0,stole:p.stole||0,lost:p.lost||0,blocks:p.blocks||0,
          revenged:p.revenged||0,best:p.best||0,chests:p.chests||0,firstOk,firstN:p.st?.first.size||0,right:p.st?.right||0,wrong:p.st?.wrong||0,fixed:p.st?.fixed.size||0,still};
      }).sort((a,b)=>b.score-a.score||b.right-a.right||a.name.localeCompare(b.name));
      pool.forEach((p,i)=>{p.rank=i&&p.score===pool[i-1].score?pool[i-1].rank:i+1;});
      const real=pool.filter(p=>!p.bot),award=(k,list=real.length?real:pool)=>{const b=list.reduce((a,p)=>!a||p[k]>a[k]?p:a,null);return b&&b[k]>0?b.id:'';};
      const hard=g.qStat.map((s,i)=>({i,text:g.qs[i]?.text||'',wrong:s.firstWrong,n:s.first,tries:s.tries}))
        .filter(x=>x.wrong>0).sort((a,b)=>b.wrong-a.wrong||b.wrong/b.n-a.wrong/a.n).slice(0,3);
      g.end={outcome,players:pool,hard,tally:{...g.tally},len:g.ct,
        aw:{thief:award('stole'),victim:award('lost'),revenge:award('revenged'),streak:award('best'),block:award('blocks')}};
      for(const p of g.players.values()){p.box=null;p.def=null;p.rev=null;p.att='';}
      g.ev=null;g.ph='end';
    }
    g.finish=finish;
    g.stop=()=>{if(g.ph==='pause')g.ph=g.paused;if(g.ph==='lobby'||g.ph==='end')return;finish('stop');};
    g.toLobby=()=>{g.ph='lobby';g.fx=[];g.ev=null;g.end=null;g.hid=false;g.ns=false;for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);};
    g.pause=()=>{if(g.ph==='play'||g.ph==='count'){g.paused=g.ph;g.ph='pause';}};
    g.resume=()=>{if(g.ph==='pause')g.ph=g.paused;};

    /* ── Snapshot for the phones ── */
    const encBox=b=>b?[b.id,b.peek,b.cards.map(c=>[c.t,c.k,c.n||0])]:0;
    g.snapshot=()=>{
      const e=g.ev;
      const s={ph:g.ph==='pause'?'pause':g.ph,was:g.paused,ct:Math.round(g.ct),cd:Math.round(g.cd),len:g.len,ld:g.leader,u:unit(g.ct),
        ev:e?[e.k,Math.round(e.t0),Math.round(e.t1),e.n,e.got,e.done?1:0]:0,
        p:order().map(p=>[p.id,p.name,p.col,p.gold||0,p.safe||0,p.streak||0,p.q??-1,p.rs||0,p.rk??-1,encBox(p.box),p.pk||0,
          p.def?[p.def.id,p.def.by,p.def.k,p.def.g,p.def.s,p.def.h?1:0,Math.round(p.def.t1)]:0,p.rev?[p.rev.by,p.rev.n,Math.round(p.rev.t1)]:0,p.trap?1:0,p.mag||0,
          Math.round(p.shield||0),p.away?1:0,p.bot?1:0,p.dev||'',p.att||'',Math.round(p.wait||0),p.best||0,p.blocks||0,p.stole||0,p.lost||0,e&&e.k==='tax'&&!e.done?e.grip.get(p.id)||0:0]),
        fx:g.fx.filter(f=>g.ct-f.at<12000||g.ph!=='play').slice(-30).map(f=>[f.id,f.k,Math.round(f.at),f.by,f.w]),k:g.kicked.slice(-12)};
      if(g.end){const x=g.end;s.end={o:x.outcome,rv:x.shown?1:0,pz:x.prizes||[],aw:x.aw,ta:x.tally,hd:x.hard.map(h=>[h.i,h.wrong,h.n]),
        r:x.players.map(p=>[p.id,p.rank,p.score,p.gold,p.safe,p.stole,p.lost,p.blocks,p.revenged,p.best,p.firstOk,p.firstN,p.right,p.name,p.col,p.bot?1:0,p.fixed,p.still.slice(0,3)])};}
      return s;
    };
    g.pairsOf=id=>g.players.get(id)?.pairs;
    return g;
  }
  /* Unpack a snapshot into objects (phones). */
  function unpack(s){
    return {...s,
      ev:Array.isArray(s.ev)?{k:s.ev[0],t0:s.ev[1],t1:s.ev[2],n:s.ev[3],got:s.ev[4],done:!!s.ev[5]}:null,
      p:(s.p||[]).map(a=>({id:a[0],name:a[1],col:a[2],gold:a[3],safe:a[4],score:a[3]+a[4],streak:a[5],q:a[6],rs:a[7],rk:a[8],
        box:a[9]?{id:a[9][0],peek:a[9][1],cards:a[9][2].map(c=>({t:c[0],k:c[1],n:c[2]}))}:null,pk:a[10],
        def:a[11]?{id:a[11][0],by:a[11][1],k:a[11][2],g:a[11][3],s:a[11][4],h:!!a[11][5],t1:a[11][6]}:null,rev:a[12]?{by:a[12][0],n:a[12][1],t1:a[12][2]}:null,
        trap:!!a[13],mag:a[14],shield:a[15],away:!!a[16],bot:!!a[17],dev:a[18],att:a[19],wait:a[20],best:a[21],blocks:a[22],stole:a[23],lost:a[24],grip:a[25]||0})),
      fx:(s.fx||[]).map(a=>({id:a[0],k:a[1],at:a[2],by:a[3],w:a[4]})),
      end:s.end?{...s.end,r:(s.end.r||[]).map(a=>({id:a[0],rank:a[1],score:a[2],gold:a[3],safe:a[4],stole:a[5],lost:a[6],blocks:a[7],revenged:a[8],best:a[9],firstOk:a[10],firstN:a[11],right:a[12],name:a[13],col:a[14],bot:!!a[15],fixed:a[16]||0,still:a[17]||[]}))}:null};
  }
  /* Snapshots: every phone that receives one counts against the cloud's ~100 a second, and so do the phones' own
     messages (twice: sent, and received by the teacher's computer). up: what the phones send a second ×2. */
  function snapGaps(phones,up=0){const budget=Math.max(20,C.NET.BUDGET-up),min=Math.max(150,Math.round((phones+1)*1000/budget));
    return [min,Math.max(min,phones<=8?400:Math.round(min*1.5))];}

  /* Results as a table (tab separated, pastes straight into Excel). Robots are left out. */
  function resultTable(end){
    const head=['名字 Name','名次 Rank','金币 Gold','第一次就答对 First try','第一次答对率 %','一共答对 Right','答错 Wrong','订正 Fixed','还不会的题 Still wrong','最长连对 Best streak','偷到 Stole','被偷 Lost','挡住 Blocked'];
    const rows=end.players.filter(p=>!p.bot).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.name,p.rank,p.score,`${p.firstOk}/${p.firstN}`,p.firstN?Math.round(p.firstOk/p.firstN*100):'',
      p.right,p.wrong,p.fixed,p.still.map(i=>i+1).join(' '),p.best,p.stole,p.lost,p.blocks]);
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
    const chans=new Map(),post=(topic,event,payload)=>{const c=new BroadcastChannel('pirate:'+topic);c.postMessage({event,payload});c.close();};
    const send=(topic,event,payload)=>{if(lag>0)setTimeout(()=>post(topic,event,payload),lag*(0.75+Math.random()*0.5));else post(topic,event,payload);return true;};
    return {
      join(topic,fn){const c=new BroadcastChannel('pirate:'+topic);c.onmessage=e=>fn(e.data.event,e.data.payload);chans.set(topic,c);},
      leave(topic){chans.get(topic)?.close();chans.delete(topic);},
      push:send,post:(t,e,p)=>Promise.resolve(send(t,e,p)),onStatus:fn=>fn(true),downFor:()=>0,close(){for(const c of chans.values())c.close();}
    };
  }
  /* GitHub Pages lets a browser keep a page for 10 minutes: look for a newer version once at start-up. */
  function latestVersion(){
    if(typeof fetch==='undefined'||typeof location==='undefined')return Promise.resolve('');
    return fetch(location.pathname+'?fresh='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'')
      .then(t=>(/name="pirate-version" content="([0-9a-f]{7})"/.exec(t)||[])[1]||'').catch(()=>'');
  }
  function freshen(busy=()=>false,onNewer){
    if(typeof document==='undefined')return '';
    const ver=document.querySelector('meta[name="pirate-version"]')?.content||'';
    if(!/^[0-9a-f]{7}$/.test(ver)||/[?&]local\b/.test(location.search))return ver;
    latestVersion().then(v=>{
      if(!v||v===ver)return;if(busy()){onNewer?.(v);return;}
      let tried='';try{tried=sessionStorage.getItem('lumi-pirate-upd')||'';}catch{}
      if(tried===v){onNewer?.(v);return;}
      try{sessionStorage.setItem('lumi-pirate-upd',v);}catch{}
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);
    });
    return ver;
  }
  /* ── Sound lives in audio.js (PirateAudio); without it (the tests) these do nothing. ── */
  const PA=()=>root.PirateAudio;
  const sfx=new Proxy({},{get:(_,k)=>k==='unlock'?()=>PA()?.unlock():()=>PA()?.sfx(k)});
  function pressFeedback(){
    if(typeof document==='undefined')return;
    const sel='button,.btn,[role="button"]';let held=null;
    const off=()=>{if(held){held.classList.remove('pressed');held=null;}};
    document.addEventListener('pointerdown',e=>{const b=e.target.closest?.(sel);if(!b||b.disabled)return;off();held=b;b.classList.add('pressed');
      if(b.hasAttribute('data-quiet'))return;sfx.unlock();sfx.tap();if(navigator.vibrate)try{navigator.vibrate(8);}catch{}},true);
    for(const ev of ['pointerup','pointercancel','dragstart'])document.addEventListener(ev,off,true);
    document.addEventListener('touchstart',()=>{},{passive:true});
  }

  const api={C,POOL,MINI,MINI_KINDS,miniGame,miniCheck,clamp,rng,pickRoom,lenMs,unit,noSwap,hidden,cardGain,cardText,roll,chestKinds,botValue,createGame,unpack,snapGaps,resultTable,
    createNet,createLocalNet,freshen,latestVersion,pressFeedback,sfx};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.PirateGame=api;
})(globalThis);
