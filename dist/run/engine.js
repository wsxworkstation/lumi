/* 像素冲刺 PIXEL DASH: the rules, with no drawing and no network (so the tests can run them in Node).
   One student runs alone along a road with 3 lanes. Between doors: coins to pick up, crates to dodge, hurdles to jump,
   bars to slide under. Every question of the teacher's online practice is a gate:
   - a choice question (2–5 options) is a row of doors marked A, B, C…: the runner stops at a line, the student moves
     to a door (no time limit) and swipes up to run into it. The cloud checks the answer: right = the door breaks and
     the run goes on; wrong = the door is a wall, the runner bounces back and that door turns grey.
   - a "choose all" or "fill in" question is a booth: the runner stops and answers on a card.
   Coins are the score. Right the first time = +10 × combo bonus and a 3 s dash (faster, cannot be hurt, pulls coins).
   Hitting something costs 5 coins and slows you down for a moment; you never die, so the homework always gets done.
   (2026-12-05, the user: "no excitement") A giant boulder rolls after you: every bump brings it closer, running clean
   pushes it back; if it catches you it squashes you and takes 20 % of your coins (then you bounce on — still no dying).
   It waits while you think at a door. Also: cars driving at you, tires rolling across, boxes dropping from the sky
   (their shadow shows first), power-ups (magnet, shield, rocket, ×2), faster after every gate, NICE! for close dodges.
   (2026-12-06, the user: "still not exciting — should you lose?") Three hearts. Being caught by the boulder costs one
   (bumps do not). A wrong answer makes it angry: it comes much closer and keeps coming for 3 s after the gate.
   No hearts left = GAME OVER:
   - homework run (opts.hard false): the coins and the streak of this run are gone, you go again from the last gate you
     passed with 3 hearts — the answers already right stay handed in, so a slow pair of thumbs never blocks the homework.
   - challenge run (opts.hard, a finished practice played again): the whole run starts over; only these count on the
     leaderboard.
   Five first-try answers in a row give a heart back.
   (2026-12-06, the user: "the power-ups are useless, no surprises, boring") Power-ups are now mystery boxes: what is
   inside is rolled when you pick it up and it is kept for later (one at a time) until you press the item button:
   冲击波 shock wave (everything ahead breaks, the boulder is thrown back), 慢动作 slow motion (5 s), 巨人 giant (5 s, smash
   through everything for coins), 护盾 shield, 火箭 rocket; a heart is used at once when you have lost one.
   Every second stretch is an event (longer, announced as you pass the gate): 雷射扫射 laser beams across the whole road
   (jump / slide), 地面塌陷 the road falls away lane by lane, 迎面滚石 boulders rolling at you, 无人机轰炸 bombs from a drone,
   金币隧道 a coin tunnel (no obstacles, coins ×2). Three first-try answers in a row = 狂热 FEVER until the next gate:
   faster, cannot be hurt, smash for coins, coins fly to you, the boulder falls far behind. */
(function(root,factory){const G=factory();if(typeof module==='object'&&module.exports)module.exports=G;else root.RunEngine=G;})(this,function(){
  'use strict';
  const C={
    ROAD:3,              // half the road's width, metres (the road is 6 m wide, 3 lanes of 2 m)
    V0:11,VSTEP:0.7,VMAX:20,         // running speed: starts at 11 m/s, faster after every gate
    BOOST:1.35,BOOST_MS:1500,        // the dash after a first-try right answer (short: at top speed 3 s covered the whole next stretch)
    FIRST:55,GAP:106,                // first gate, distance between gates (metres)
    LINE:5,SLOW:22,CLEAR:34,         // stop line before a gate; braking distance; no obstacles this close to a gate
    AFTER:16,FINISH:46,              // obstacles start this far after a gate; the finish line after the last gate
    JUMP_V:11,GRAV:31,SLIDE_MS:620,  // a jump lasts about 0.71 s and goes 2 m high (2026-12-30: 1.6 m was hard to see)
    HIT_MS:850,SAFE_MS:1500,HIT_LOSE:5,
    DASH_V:11,BOUNCE_MS:520,
    LANE_V:8,                        // how fast the runner slides sideways (road-width units per second)
    PICK:1.0,                        // a coin is picked up this close (metres along the road)
    BONUS_FIRST:10,BONUS_LATER:3,
    BD0:7,BD_MAX:12,BD_REC:0.3,BD_HIT:2.6,BD_WRONG:2.5,BD_DOOR:1.2,   // the boulder: metres behind you; back off per second; closer per bump / wrong door
    CRUSH:0.2,CRUSH_MS:900,          // caught: lose 20 % of the coins, squashed for 0.9 s
    CAR_K:0.55,CAR_PARK:30,          // a car waits 30 m past its row, then drives at you at 0.55 × your speed (it reaches its row when you do)
    DROP_SEE:22,DROP_LAND:7,DROP_H:9,// a box falls from 9 m when you are 22 m away and lands when you are 7 m away
    TIRE_HZ:0.42,TIRE_W:0.3,         // a tire rolls across the road and back about every 2.4 s; jump over it
    PW_MS:{magnet:6000,rocket:4000,x2:8000},FLY_Y:3,FLY_K:1.3,
    NICE:2,NICE_MS:420,              // a dodge this late is a NICE (+2)
    HEARTS:3,HEART_COMBO:5,          // three hearts; every 5 first-try answers in a row give one back
    RAGE_MS:3000,RAGE_V:0.45,        // after a wrong answer the boulder keeps closing in (m/s) for 3 s once you leave the gate
    RESTART:4,                       // GAME OVER in a homework run: go again from this far past the last gate passed
    ITEM_MS:{slow:5000,giant:5000},SLOW_K:0.45,WAVE_LEN:90,SMASH_COIN:2,   // items; slow motion runs the world at 0.45×
    FEVER_K:1.25,FEVER_REC:1.6,FEVER_AT:3,  // fever: 3 first-try answers in a row; faster; the boulder falls back 1.6 m/s
    EV_LEN:84,EV_WARN:14,            // every stretch after the first ends in an event: 84 m of it, starting 14 m after the warning spot
    SAFE_S:2,PART:42,                // after a gate: about 2 s of open road (coins only), then 42 m of ordinary rows, then the event
    HOLE_LEN:10,HOLE_GAP:9,          // the road falls away in 10 m pieces with 9 m of solid road between
    SINK_MS:600,HOP_V:5,             // falling into a hole takes 0.6 s; fever / giant / dash bounce across a hole instead
    ROCK_K:1.0,ROCK_PARK:45,BEAM_GAP:16,BOMB_GAP:12,TUNNEL_X:2,
  };
  const POWERS=['wave','slow','giant','shield','rocket'];   // what a mystery box can hold (and a heart when you lost one)
  const EVENTS=['laser','collapse','rocks','drone','tunnel'];
  const rockZ=(o,z)=>o.hit?o.z:Math.min(o.z+C.ROCK_PARK,o.z+C.ROCK_K*(o.z-z));   // a boulder rolling at you reaches its row when you do
  const tireX=(o,t)=>{const u=(t/1000*C.TIRE_HZ+o.ph)%1;return (1-Math.abs(2*u-1))*1.8-0.9;};
  const carZ=(o,z)=>o.hit?o.z:Math.min(o.z+C.CAR_PARK,o.z+C.CAR_K*(o.z-z));   // where a car is when the runner is at z
  const dropY=(o,z)=>{const d=o.z-z;return C.DROP_H*Math.max(0,Math.min(1,(d-C.DROP_LAND)/(C.DROP_SEE-C.DROP_LAND)));};
  const SOLID={block:1,car:1,drop:1,rock:1,bomb:1,hole:1};
  function rng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
  const laneX=l=>(l-1)*2/3;                      // lanes 0,1,2 → x −⅔, 0, ⅔ (x is −1…1 across the road)
  const slotX=(i,n)=>-1+(2*i+1)/n;               // door i of n
  const nearLane=x=>Math.max(0,Math.min(2,Math.round(x*1.5+1)));

  /* The road for these questions. qs: [{type:'mc'|'multi'|'fill', options:[…]}]. */
  function buildTrack(qs,seed){
    const r=rng(seed),gates=[],obs=[],coins=[],pws=[];
    const pick=a=>a[Math.floor(r()*a.length)];
    const evs=[],tunnels=[];
    // stretch g (the road before gate g) is run at about this speed; the open road after a gate lasts about 2 s at it
    const vAt=g=>Math.min(C.VMAX,C.V0+C.VSTEP*g),safeLen=g=>Math.max(C.AFTER,Math.round(C.SAFE_S*vAt(g)));
    let gz=C.FIRST;
    qs.forEach((q,i)=>{
      const door=q.type==='mc'&&q.options&&q.options.length>=2;
      if(i>0)gz+=safeLen(i)+C.PART+C.EV_WARN+C.EV_LEN+C.CLEAR;
      gates.push({i,z:gz,kind:door?'door':'booth',n:door?Math.min(5,q.options.length):0,off:[],open:false,wrong:0});
    });
    let bag=[];
    const nextEv=()=>{if(!bag.length)bag=EVENTS.slice().sort(()=>r()-.5);return bag.pop();};
    const finish=(gates.length?gates[gates.length-1].z:0)+C.FINISH;
    const line=(lane,z0,n,step=3.2,arc=0)=>{for(let k=0;k<n;k++){const t=n>1?k/(n-1):0;coins.push({z:z0+k*step,lane,y:arc?Math.sin(t*Math.PI)*arc:0,got:false});}};
    // the stretch before gate g: open road with coins (after a gate), rows of obstacles, then an event (not before the first gate)
    for(let g=0;g<gates.length;g++){
      const b=gates[g].z-C.CLEAR,hard=Math.min(1,g/6);
      if(g===0){buildRows(18,b,g,hard,true);continue;}
      const g0=gates[g-1].z,a=g0+safeLen(g),k=nextEv();
      const n=Math.floor((a-2-(g0+6))/3)+1;line(Math.floor(r()*3),g0+6,n,3);   // the open road: one line of coins
      buildRows(a,a+C.PART,g,hard,k==='tunnel');
      buildEvent(k,a+C.PART,b,hard,g);
    }
    /* ordinary rows of obstacles from a to b, coins leading to a free lane; maybe a mystery box */
    function buildRows(a,b,g,hard,box){
      let z=a+4;const rows=[];
      const kinds=['block','block','low','high','mix'].concat(g>=1?['car','drop']:[],g>=2?['tire','car']:[],g>=3?['drop']:[]);
      while(z<b-2){
        const kind=pick(kinds);
        const lanes=[0,1,2].sort(()=>r()-.5);
        let row=[];
        if(kind==='block')row=lanes.slice(0,r()<0.35+hard*0.4?2:1).map(l=>({k:'block',lane:l}));
        else if(kind==='low')row=lanes.slice(0,1+Math.floor(r()*(2+hard))).map(l=>({k:'low',lane:l}));
        else if(kind==='high')row=lanes.slice(0,1+Math.floor(r()*(2+hard))).map(l=>({k:'high',lane:l}));
        else if(kind==='car'){row=[{k:'car',lane:lanes[0],c:Math.floor(r()*3)}];if(hard>0.4&&r()<0.5)row.push({k:'block',lane:lanes[1]});}
        else if(kind==='drop')row=[{k:'drop',lane:lanes[0],y:9}].concat(r()<0.4?[{k:'low',lane:lanes[1]}]:[]);
        else if(kind==='tire')row=[{k:'tire',lane:-1,ph:r()}];
        else row=[{k:'block',lane:lanes[0]},{k:pick(['low','high']),lane:lanes[1]}];
        const blocked=new Set(row.filter(o=>SOLID[o.k]).map(o=>o.lane));
        const free=row.some(o=>o.k==='tire')?[]:[0,1,2].filter(l=>!row.some(o=>o.lane===l));
        row.forEach(o=>obs.push({...o,z,hit:false}));rows.push({z,free});
        // coins: a line leading into a free lane, or an arc over a hurdle
        const lowLane=row.find(o=>o.k==='low');
        if(lowLane&&r()<0.6)line(lowLane.lane,z-3.6,4,2.4,1.9);
        else{const l=free.length?pick(free):pick([0,1,2].filter(x=>!blocked.has(x)));if(l!=null)line(l,z-9,3,2.6);}
        z+=13+r()*5-hard*2;
      }
      // one power-up in most stretches, in a free lane before a row
      const spots=rows.slice(1).filter(x=>x.free.length);
      if(box&&spots.length&&r()<0.85){
        const at=pick(spots),lane=pick(at.free),pz=at.z-5;
        pws.push({z:pz,lane,k:'box',got:false});
        for(let i=coins.length-1;i>=0;i--)if(coins[i].lane===lane&&Math.abs(coins[i].z-pz)<1.6)coins.splice(i,1);
      }
    }
    /* an event stretch from a to b */
    function buildEvent(k,a,b,hard,g){
      const z0=a+C.EV_WARN;let z=z0,end=z0;
      const shuffle=()=>[0,1,2].sort(()=>r()-.5);
      if(k!=='tunnel'){const lane=Math.floor(r()*3);pws.push({z:a+5,lane,k:'box',got:false});}   // a mystery box just before it
      if(k==='laser'){
        let last=null;
        while(z<b-3){
          const kind=last?(r()<0.7?(last==='low'?'high':'low'):last):pick(['low','high']);
          for(let l=0;l<3;l++)obs.push({k:kind,lane:l,z,beam:1,hit:false});
          if(kind==='low')line(1,z-3.6,4,2.4,1.9);else line(Math.floor(r()*3),z-2.6,3,1.8);
          last=kind;end=z;z+=C.BEAM_GAP;
        }
      }else if(k==='collapse'){
        let safe=Math.floor(r()*3);
        while(z+C.HOLE_LEN<b-2){
          if(r()<0.7)safe=pick([0,1,2].filter(l=>l!==safe));
          const others=[0,1,2].filter(l=>l!==safe),holes=r()<0.55+0.3*hard?others:[pick(others)];
          for(const l of holes)obs.push({k:'hole',lane:l,z,len:C.HOLE_LEN,hit:false});
          line(safe,z+1.5,3,3);
          end=z+C.HOLE_LEN;z+=C.HOLE_LEN+C.HOLE_GAP;
        }
      }else if(k==='rocks'){
        while(z<b-2){
          const ls=shuffle(),n=r()<0.3+0.3*hard?2:1;
          for(let i=0;i<n;i++)obs.push({k:'rock',lane:ls[i],z,hit:false});
          line(ls[2],z-8,3,2.6);end=z;z+=15+r()*4;
        }
      }else if(k==='drone'){
        while(z<b-2){
          const ls=shuffle(),n=r()<0.4+0.2*hard?2:1;
          for(let i=0;i<n;i++)obs.push({k:'bomb',lane:ls[i],z,hit:false});
          line(ls[2],z-7,3,2.4);end=z;z+=C.BOMB_GAP+r()*4;
        }
      }else{   // tunnel: only coins, worth double
        const n=Math.floor((b-z0+6)/2.4);for(let l=0;l<3;l++)line(l,z0-6,n,2.4,0);
        end=b;tunnels.push({z0:z0-6,z1:b});
      }
      evs.push({k,z0,z1:end+2,g});
    }
    // the home stretch after the last question: no obstacles, three lines of coins
    for(let l=0;l<3;l++)line(l,finish-C.FINISH+12,8,3.4);
    obs.sort((p,q)=>p.z-q.z);coins.sort((p,q)=>p.z-q.z);
    pws.sort((p,q)=>p.z-q.z);
    return {gates,obs,coins,finish,pws,evs,tunnels,holes:obs.filter(o=>o.k==='hole')};
  }

  /* One run. opts: {questions, seed}. The game asks for answers through events; the page calls result(correct). */
  function createRun(opts){
    const qs=opts.questions||[],hard=!!opts.hard;
    const T=buildTrack(qs,opts.seed==null?1:opts.seed);
    const s={
      ph:'ready',t:0,z:0,x:0,lane:1,y:0,vy:0,slide:0,hit:0,safe:0,boost:0,v:0,
      gi:0,slot:0,coins:0,combo:0,maxCombo:0,first:0,wrongs:0,hits:0,lost:0,picked:0,
      bounce:0,from:0,pending:null,result:undefined,   // result undefined = the cloud has not answered yet
      bd:C.BD0,crush:0,crushes:0,mag:0,fly:0,x2:0,shield:0,nices:0,powers:0,seen:[-1e9,-1e9,-1e9],niceZ:-1,
      hearts:C.HEARTS,overs:0,angry:false,rage:0,hard,
      item:null,lastItem:null,slowmo:0,giant:0,fever:false,fevers:0,used:0,sink:0,ev:null,
    };
    const roll=rng(((opts.seed==null?1:opts.seed)^0x5bd1e995)>>>0);
    const ev=[];
    const emit=(k,o={})=>ev.push({k,...o});
    const gate=()=>T.gates[s.gi];
    const mult=()=>s.combo>=6?3:s.combo>=3?2:1;
    const speed=()=>Math.min(C.VMAX,C.V0+C.VSTEP*s.gi);
    const enabled=g=>[...Array(g.n).keys()].filter(i=>!g.off.includes(i));
    let oi=0,ci=0,pi=0;   // first obstacle / coin / power-up not yet passed

    function start(){if(s.ph==='ready'){s.ph='run';s.v=speed();emit('go');}}
    /* GAME OVER in a homework run: this run's coins and streak are gone, go again from just past the last gate passed. */
    function revive(){
      if(s.ph!=='over'||hard)return false;
      const z=s.gi>0?T.gates[s.gi-1].z+C.RESTART:0;
      for(const o of T.obs)if(o.z>z)o.hit=false;
      T.coins=T.coins.filter(c=>!c.air);for(const c of T.coins)if(c.z>z)c.got=false;
      for(const p of T.pws)if(p.z>z)p.got=false;
      for(const o of T.obs)if(o.z+(o.len||0)>z)o.gone=false;
      for(const e of T.evs)if(e.z1>z){e.told=false;e.done=false;}
      for(const p of T.pws)if(p.z>z)p.full=false;
      oi=ci=pi=0;
      Object.assign(s,{ph:'ready',z,x:laneX(1),lane:1,y:0,vy:0,slide:0,hit:0,safe:0,boost:0,v:0,coins:0,combo:0,
        bd:C.BD0,crush:0,fly:0,shield:0,hearts:C.HEARTS,angry:false,rage:0,niceZ:-1,
        slowmo:0,giant:0,fever:false,sink:0,ev:null});
      emit('revive',{z});return true;
    }
    function input(k,arg){
      const g=gate();
      if(k==='item')return useItem();
      if(s.ph==='run'||s.ph==='stop'){
        if(k==='left')s.lane=Math.max(0,s.lane-1);
        else if(k==='right')s.lane=Math.min(2,s.lane+1);
        else if(k==='up'&&s.ph==='run'){if(s.y<=0.01&&!s.fly&&!s.crush){s.vy=C.JUMP_V;s.slide=0;emit('jump');}}
        else if(k==='down'&&s.ph==='run'){if(s.fly||s.crush)return true;if(s.y>0.05)s.vy=Math.min(s.vy,-14);s.slide=C.SLIDE_MS;emit('slide');}
        else return false;
        return true;
      }
      if(s.ph==='choose'&&g){
        const on=enabled(g);
        if(k==='left'||k==='right'){
          const d=k==='left'?-1:1;let i=s.slot+d;
          while(i>=0&&i<g.n&&g.off.includes(i))i+=d;
          if(i<0||i>=g.n)return false;
          s.slot=i;emit('slot',{i});return true;
        }
        if(k==='door'){
          if(arg==null||arg<0||arg>=g.n||g.off.includes(arg))return false;
          if(arg!==s.slot){s.slot=arg;emit('slot',{i:arg});}
          return true;   // tapping a door only picks it; ↑ / Space / the GO button runs in (2026-12-05: it "jumped by itself")
        }
        if(k==='up'||k==='go'){
          if(!on.includes(s.slot))return false;
          s.ph='dash';s.pending=s.slot;s.result=undefined;
          emit('answer',{gate:g.i,choice:s.slot});return true;
        }
      }
      return false;
    }
    /* The cloud's answer: true (right), false (wrong) or null (could not reach it — try again, not counted). */
    function result(ok){
      const g=gate();if(!g)return;
      if(s.ph==='booth'){
        if(ok===true)pass(g);
        else if(ok===false){g.wrong++;s.wrongs++;s.combo=0;anger();emit('wrong',{gate:g.i,booth:true,bd:s.bd});}
        return;
      }
      if(s.ph==='dash'||s.ph==='wait'){s.result=ok===true||ok===false?ok:null;if(s.ph==='wait')resolve();}
    }
    function anger(){s.bd=Math.max(C.BD_DOOR,s.bd-C.BD_WRONG);s.angry=true;}
    function pass(g){
      g.open=true;g.at=s.slot;
      if(s.angry){s.angry=false;s.rage=C.RAGE_MS;}
      if(g.wrong===0){s.first++;s.combo++;s.maxCombo=Math.max(s.maxCombo,s.combo);const b=C.BONUS_FIRST*mult();s.coins+=b;s.boost=C.BOOST_MS;emit('right',{gate:g.i,first:true,bonus:b,combo:s.combo});
        if(s.combo%C.HEART_COMBO===0&&s.hearts<C.HEARTS){s.hearts++;emit('heart',{hearts:s.hearts});}
        if(s.combo>=C.FEVER_AT){s.fever=true;s.fevers++;emit('fever',{combo:s.combo});}}
      else{s.combo=0;s.coins+=C.BONUS_LATER;emit('right',{gate:g.i,first:false,bonus:C.BONUS_LATER,combo:0});}
      s.gi++;s.ph='run';s.lane=nearLane(s.x);s.pending=null;
    }
    function resolve(){
      const g=gate(),ok=s.result;s.result=undefined;
      if(ok===true){pass(g);return;}
      if(ok===false){g.off.push(s.pending);g.wrong++;s.wrongs++;s.combo=0;anger();emit('wrong',{gate:g.i,choice:s.pending,bd:s.bd});}
      else emit('neterr',{gate:g.i});
      s.ph='bounce';s.bounce=C.BOUNCE_MS;s.from=s.z;
    }
    function tick(ms){
      if(s.ph==='ready'||s.ph==='end'||s.ph==='over'){s.t+=ms;return;}
      if(s.slowmo>0){s.slowmo=Math.max(0,s.slowmo-ms);if(s.ph==='run')ms*=C.SLOW_K;if(s.slowmo<=0)emit('slowEnd');}   // counts real time
      const dt=Math.min(ms,50)/1000;s.t+=ms;
      if(s.giant>0){s.giant=Math.max(0,s.giant-ms);if(s.giant<=0)emit('giantEnd');}
      s.sink=Math.max(0,s.sink-ms);
      s.boost=Math.max(0,s.boost-ms);s.hit=Math.max(0,s.hit-ms);s.safe=Math.max(0,s.safe-ms);s.slide=Math.max(0,s.slide-ms);
      s.crush=Math.max(0,s.crush-ms);
      if(s.fly>0&&s.ph==='run'){s.fly-=ms;if(s.fly<=0){s.fly=0;s.vy=0;s.safe=Math.max(s.safe,900);emit('fall');}}
      // sideways
      const g=gate();
      const tx=(s.ph==='choose'||s.ph==='dash'||s.ph==='wait'||s.ph==='bounce')&&g&&g.kind==='door'?slotX(s.slot,g.n):laneX(s.lane);
      const dx=tx-s.x,stepX=C.LANE_V*dt;s.x+=Math.abs(dx)<=stepX?dx:Math.sign(dx)*stepX;
      // up and down
      for(let l=0;l<3;l++)if(Math.abs(s.x-laneX(l))<0.42)s.seen[l]=s.t;
      if(s.fly>0){s.y+=(C.FLY_Y-s.y)*Math.min(1,dt*5);s.vy=0;}
      else if(s.y>0||s.vy>0){s.vy-=C.GRAV*dt;s.y+=s.vy*dt;if(s.y<=0){s.y=0;s.vy=0;emit('land');}}
      const z0=s.z;
      if(s.ph==='run'){
        let v=speed()*(s.boost>0?C.BOOST:1)*(s.fly>0?C.FLY_K:1)*(s.fever?C.FEVER_K:1)*(s.hit>0?0.5:1)*(s.crush>0?0.55:1);
        s.v+=(v-s.v)*Math.min(1,dt*6);s.z+=s.v*dt;
        // the boulder: backs off while you run clean, catches you if it gets to 0
        if(s.rage>0&&s.crush<=0){s.rage-=ms;s.bd-=C.RAGE_V*dt;}
        else if(s.hit<=0&&s.crush<=0)s.bd=Math.min(C.BD_MAX,s.bd+(s.fever||s.giant>0||inTunnel()?C.FEVER_REC:C.BD_REC)*dt);
        holes();events();
        if(s.bd<=0){crush();if(s.ph==='over')return;}
        if(g&&s.z>=g.z-C.LINE-C.SLOW){if(s.fly){s.fly=0;s.vy=0;}s.ph='stop';s.top=s.v;
          if(s.fever){s.fever=false;emit('feverEnd');}
          emit('board',{gate:g.i});}
        else if(!g&&s.z>=T.finish){s.z=T.finish;s.ph='end';emit('finish',summary());}
      }else if(s.ph==='stop'){
        const left=g.z-C.LINE-s.z;
        s.v=Math.max(1.4,s.top*Math.sqrt(Math.max(0,left)/C.SLOW));
        s.z=Math.min(g.z-C.LINE,s.z+s.v*dt);
        if(s.z>=g.z-C.LINE-0.001){
          s.v=0;s.y=0;s.vy=0;s.slide=0;
          if(g.kind==='door'){s.ph='choose';const on=enabled(g);s.slot=on.reduce((b,i)=>Math.abs(slotX(i,g.n)-s.x)<Math.abs(slotX(b,g.n)-s.x)?i:b,on[0]);emit('ready',{gate:g.i,door:true});}
          else{s.ph='booth';emit('ready',{gate:g.i,door:false});}
        }
      }else if(s.ph==='dash'){
        s.v=C.DASH_V;s.z=Math.min(g.z-0.9,s.z+C.DASH_V*dt);
        if(s.z>=g.z-0.9){if(s.result===undefined){s.ph='wait';s.v=0;}else resolve();}
      }else if(s.ph==='bounce'){
        s.bounce-=ms;const k=Math.max(0,s.bounce)/C.BOUNCE_MS,line=g.z-C.LINE;
        s.z=line+(s.from-line)*k*k;s.v=0;
        if(s.bounce<=0){s.z=line;s.ph='choose';const on=enabled(g);if(!on.includes(s.slot))s.slot=on.reduce((b,i)=>Math.abs(i-s.slot)<Math.abs(b-s.slot)?i:b,on[0]);}
      }
      if(s.z>z0)sweep(z0,s.z);
    }
    const inTunnel=()=>T.tunnels.some(u=>s.z>=u.z0&&s.z<=u.z1);
    const tough=()=>s.fever||s.giant>0||s.boost>0||s.fly>0;
    /* the road under you is gone: you fall in and come back up on a lane that is still there. In the air or flying you
       pass over; in fever, giant or a dash you bounce across. Just hit or with a shield: you still fall (so a hole never
       looks like solid road, the user 2026-12-30), but it costs nothing. */
    function holes(){
      if(s.y>0.05||s.sink>0)return;
      for(const o of T.holes){
        if(o.gone||s.z<o.z||s.z>o.z+o.len||Math.abs(s.x-laneX(o.lane))>0.3)continue;
        if(tough()){s.vy=Math.max(s.vy,C.HOP_V);return;}
        const bad=new Set(T.holes.filter(h=>!h.gone&&h.z===o.z).map(h=>h.lane));
        const to=[0,1,2].filter(l=>!bad.has(l)).sort((p,q)=>Math.abs(laneX(p)-s.x)-Math.abs(laneX(q)-s.x))[0];
        s.fallX=s.x;s.sink=C.SINK_MS;if(to!=null){s.lane=to;s.x=laneX(to);}
        if(s.safe>0){emit('fall',{what:'hole'});return;}
        if(s.shield){s.shield=0;s.safe=900;emit('shield',{what:'hole'});return;}
        const lose=Math.min(C.HIT_LOSE,s.coins);s.coins-=lose;s.lost+=lose;s.hits++;s.hit=C.HIT_MS;s.safe=C.SAFE_MS;s.v*=0.5;
        s.bd-=C.BD_HIT;
        emit('hit',{what:'hole',lose,bd:s.bd});return;
      }
    }
    /* events are announced as you come out of the gate before them */
    function events(){
      s.ev=null;
      for(const e of T.evs){
        if(!e.told&&s.z>=e.z0-C.EV_WARN-26&&s.z<e.z1){e.told=true;emit('event',{what:e.k});}
        if(e.told&&!e.done&&s.z>e.z1){e.done=true;emit('eventEnd',{what:e.k});}
        if(s.z>=e.z0-C.EV_WARN-26&&s.z<=e.z1)s.ev=e.k;
      }
    }
    /* a mystery box: what is inside is decided now (a heart only when you have lost one, never the same twice in a row) */
    function rollItem(){
      const g=gate(),room=(g?g.z-C.LINE-C.SLOW:T.finish)-s.z;
      let pool=POWERS.filter(k=>k!==s.lastItem&&(k!=='rocket'||room>45));
      if(s.hearts<C.HEARTS)pool=pool.concat(Array(2*(C.HEARTS-s.hearts)).fill('heart'));
      return pool[Math.floor(roll()*pool.length)];
    }
    function useItem(){
      if(s.ph!=='run'||!s.item||s.crush>0)return false;
      const k=s.item;s.item=null;s.used++;
      if(k==='shield')s.shield=1;
      else if(k==='slow')s.slowmo=C.ITEM_MS.slow;
      else if(k==='giant')s.giant=C.ITEM_MS.giant;
      else if(k==='rocket'){
        const v=speed()*C.FLY_K,g=gate(),end=g?g.z-C.LINE-C.SLOW-2:T.finish;
        s.fly=Math.max(1200,Math.min(C.PW_MS.rocket,(end-s.z-6)/v*1000));s.slide=0;s.bd=C.BD_MAX;
        for(let z=s.z+8;z<Math.min(s.z+v*s.fly/1000,end);z+=3.6)T.coins.push({z,lane:1,y:C.FLY_Y,got:false,air:true});
        T.coins.sort((p,q)=>p.z-q.z);ci=0;
      }else if(k==='wave'){
        const g=gate(),end=Math.min(s.z+C.WAVE_LEN,g?g.z-C.LINE:T.finish),hit=[];
        for(const o of T.obs){if(o.z+(o.len||0)<s.z-1)continue;if(o.z>end)break;if(o.hit||o.gone)continue;
          o.gone=true;o.hit=true;hit.push({z:o.k==='car'?carZ(o,s.z):o.k==='rock'?rockZ(o,s.z):o.z,lane:o.lane,k:o.k});}
        s.bd=C.BD_MAX;s.rage=0;s.angry=false;
        emit('wave',{hit,n:hit.length});
      }
      emit('item',{what:k});return true;
    }
    function crush(){
      const lose=Math.round(s.coins*C.CRUSH);s.coins-=lose;s.lost+=lose;s.crushes++;s.hearts=Math.max(0,s.hearts-1);
      s.crush=C.CRUSH_MS;s.safe=Math.max(s.safe,C.CRUSH_MS+900);s.bd=C.BD0;s.slide=0;s.boost=0;s.rage=0;s.fever=false;
      emit('crush',{lose,hearts:s.hearts});
      if(s.hearts<=0){s.overs++;emit('over',{coins:s.coins,hard,gi:s.gi});s.ph='over';s.v=0;}
    }
    function power(p){
      if(s.item){if(!p.full){p.full=true;emit('full',{have:s.item});}return;}   // one at a time: it stays on the road
      p.got=true;s.powers++;
      const k=rollItem();
      if(k==='heart'){s.hearts=Math.min(C.HEARTS,s.hearts+1);emit('heart',{hearts:s.hearts,box:true});return;}
      s.item=k;s.lastItem=k;emit('power',{what:k});
    }
    // what the runner touched between z0 and z1
    function sweep(z0,z1){
      while(oi<T.obs.length&&T.obs[oi].z<z0-1)oi++;
      for(let i=oi;i<T.obs.length&&T.obs[i].z<=z1;i++){
        const o=T.obs[i];if(o.hit||o.gone||o.z<=z0||o.k==='hole')continue;
        if(o.k==='tire'){
          const dx=Math.abs(s.x-tireX(o,s.t));
          if(dx>C.TIRE_W||s.y>0.6||s.fly){if(dx<C.TIRE_W+0.15&&s.y>0.6&&!s.fly)nice(o);continue;}
        }else{
          if(Math.abs(s.x-laneX(o.lane))>0.42){if(SOLID[o.k]&&!s.fly&&s.t-s.seen[o.lane]<C.NICE_MS)nice(o);continue;}
          const clear=s.fly>0||(o.k==='low'?s.y>0.75:o.k==='high'?s.slide>0:false);
          if(clear)continue;
        }
        o.hit=true;
        if(s.fever||s.giant>0){s.coins+=C.SMASH_COIN;s.bd=Math.min(C.BD_MAX,s.bd+0.6);emit('smash',{what:o.k,v:C.SMASH_COIN,big:true,lane:o.lane});continue;}
        if(s.boost>0||s.safe>0){emit('smash',{what:o.k});continue;}
        if(s.shield){s.shield=0;s.safe=700;emit('shield',{what:o.k});continue;}
        const lose=Math.min(C.HIT_LOSE,s.coins);s.coins-=lose;s.lost+=lose;s.hits++;s.hit=C.HIT_MS;s.safe=C.SAFE_MS;s.v*=0.5;
        s.bd-=C.BD_HIT;
        emit('hit',{what:o.k,lose,bd:s.bd});
      }
      while(pi<T.pws.length&&T.pws[pi].z<z0-2)pi++;
      for(let i=pi;i<T.pws.length&&T.pws[i].z<=z1+0.5;i++){
        const p=T.pws[i];if(p.got||p.z<z0-0.5)continue;
        if(Math.abs(s.x-laneX(p.lane))<(s.giant>0?1.1:0.45)&&s.y<1.6)power(p);
      }
      while(ci<T.coins.length&&T.coins[ci].z<z0-2)ci++;
      for(let i=ci;i<T.coins.length&&T.coins[i].z<=z1+C.PICK;i++){
        const c=T.coins[i];if(c.got)continue;
        if(c.z<z0-C.PICK)continue;
        const near=s.boost>0||s.fever||s.fly>0||(Math.abs(s.x-laneX(c.lane))<(s.giant>0?1.1:0.45)&&Math.abs(c.y-s.y)<(s.giant>0?2:1.1));
        if(!near)continue;
        c.got=true;const v=mult()*(inTunnel()?C.TUNNEL_X:1);s.coins+=v;s.picked++;emit('coin',{v,lane:c.lane,c});
      }
    }
    function nice(o){
      if(o.z===s.niceZ)return;s.niceZ=o.z;s.nices++;s.coins+=C.NICE;emit('nice',{v:C.NICE,what:o.k});
    }
    function summary(){return {coins:s.coins,first:s.first,gates:T.gates.length,wrongs:s.wrongs,hits:s.hits,lost:s.lost,picked:s.picked,maxCombo:s.maxCombo,ms:s.t,crushes:s.crushes,nices:s.nices,powers:s.powers,used:s.used,fevers:s.fevers,hearts:s.hearts,overs:s.overs,hard};}
    return {C,T,s,ev,start,revive,input,result,tick,summary,gate,mult,speed,enabled,
      drain(){return ev.splice(0,ev.length);}};
  }
  return {C,rng,hash,laneX,slotX,nearLane,tireX,carZ,rockZ,dropY,SOLID,POWERS,EVENTS,buildTrack,createRun};
});
