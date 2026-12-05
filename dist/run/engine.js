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
   Five first-try answers in a row give a heart back. */
(function(root,factory){const G=factory();if(typeof module==='object'&&module.exports)module.exports=G;else root.RunEngine=G;})(this,function(){
  'use strict';
  const C={
    ROAD:3,              // half the road's width, metres (the road is 6 m wide, 3 lanes of 2 m)
    V0:11,VSTEP:0.7,VMAX:20,         // running speed: starts at 11 m/s, faster after every gate
    BOOST:1.35,BOOST_MS:1500,        // the dash after a first-try right answer (short: at top speed 3 s covered the whole next stretch)
    FIRST:55,GAP:106,                // first gate, distance between gates (metres)
    LINE:5,SLOW:22,CLEAR:34,         // stop line before a gate; braking distance; no obstacles this close to a gate
    AFTER:16,FINISH:46,              // obstacles start this far after a gate; the finish line after the last gate
    JUMP_V:9.6,GRAV:29,SLIDE_MS:620, // a jump lasts about 0.66 s and goes 1.6 m high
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
  };
  const POWERS=['magnet','shield','rocket','x2'];
  const tireX=(o,t)=>{const u=(t/1000*C.TIRE_HZ+o.ph)%1;return (1-Math.abs(2*u-1))*1.8-0.9;};
  const carZ=(o,z)=>o.hit?o.z:Math.min(o.z+C.CAR_PARK,o.z+C.CAR_K*(o.z-z));   // where a car is when the runner is at z
  const dropY=(o,z)=>{const d=o.z-z;return C.DROP_H*Math.max(0,Math.min(1,(d-C.DROP_LAND)/(C.DROP_SEE-C.DROP_LAND)));};
  const SOLID={block:1,car:1,drop:1};
  function rng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
  const laneX=l=>(l-1)*2/3;                      // lanes 0,1,2 → x −⅔, 0, ⅔ (x is −1…1 across the road)
  const slotX=(i,n)=>-1+(2*i+1)/n;               // door i of n
  const nearLane=x=>Math.max(0,Math.min(2,Math.round(x*1.5+1)));

  /* The road for these questions. qs: [{type:'mc'|'multi'|'fill', options:[…]}]. */
  function buildTrack(qs,seed){
    const r=rng(seed),gates=[],obs=[],coins=[],pws=[];
    const pick=a=>a[Math.floor(r()*a.length)];
    qs.forEach((q,i)=>{
      const door=q.type==='mc'&&q.options&&q.options.length>=2;
      gates.push({i,z:C.FIRST+i*C.GAP,kind:door?'door':'booth',n:door?Math.min(5,q.options.length):0,off:[],open:false,wrong:0});
    });
    const finish=(gates.length?gates[gates.length-1].z:0)+C.FINISH;
    const line=(lane,z0,n,step=3.2,arc=0)=>{for(let k=0;k<n;k++){const t=n>1?k/(n-1):0;coins.push({z:z0+k*step,lane,y:arc?Math.sin(t*Math.PI)*arc:0,got:false});}};
    // the stretch before gate g (or the finish): rows of obstacles, coins leading to a free lane
    for(let g=0;g<gates.length;g++){
      const a=g===0?18:gates[g-1].z+C.AFTER,b=gates[g].z-C.CLEAR;
      const hard=Math.min(1,g/6);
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
      if(spots.length&&r()<0.85){
        const at=pick(spots),lane=pick(at.free),pz=at.z-5;
        let k=pick(POWERS);if(k==='rocket'&&b-pz<Math.min(C.VMAX,C.V0+C.VSTEP*g)*C.FLY_K*C.PW_MS.rocket/1000+12)k=pick(['magnet','shield','x2']);
        pws.push({z:pz,lane,k,got:false});
        for(let i=coins.length-1;i>=0;i--)if(coins[i].lane===lane&&Math.abs(coins[i].z-pz)<1.6)coins.splice(i,1);
      }
    }
    // the home stretch after the last question: no obstacles, three lines of coins
    for(let l=0;l<3;l++)line(l,finish-C.FINISH+12,8,3.4);
    obs.sort((p,q)=>p.z-q.z);coins.sort((p,q)=>p.z-q.z);
    pws.sort((p,q)=>p.z-q.z);
    return {gates,obs,coins,finish,pws};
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
    };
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
      oi=ci=pi=0;
      Object.assign(s,{ph:'ready',z,x:laneX(1),lane:1,y:0,vy:0,slide:0,hit:0,safe:0,boost:0,v:0,coins:0,combo:0,
        bd:C.BD0,crush:0,mag:0,fly:0,x2:0,shield:0,hearts:C.HEARTS,angry:false,rage:0,niceZ:-1});
      emit('revive',{z});return true;
    }
    function input(k,arg){
      const g=gate();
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
        if(s.combo%C.HEART_COMBO===0&&s.hearts<C.HEARTS){s.hearts++;emit('heart',{hearts:s.hearts});}}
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
      const dt=Math.min(ms,50)/1000;s.t+=ms;
      if(s.ph==='ready'||s.ph==='end'||s.ph==='over')return;
      s.boost=Math.max(0,s.boost-ms);s.hit=Math.max(0,s.hit-ms);s.safe=Math.max(0,s.safe-ms);s.slide=Math.max(0,s.slide-ms);
      s.crush=Math.max(0,s.crush-ms);s.x2=Math.max(0,s.x2-ms);if(s.ph==='run')s.mag=Math.max(0,s.mag-ms);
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
        let v=speed()*(s.boost>0?C.BOOST:1)*(s.fly>0?C.FLY_K:1)*(s.hit>0?0.5:1)*(s.crush>0?0.55:1);
        s.v+=(v-s.v)*Math.min(1,dt*6);s.z+=s.v*dt;
        // the boulder: backs off while you run clean, catches you if it gets to 0
        if(s.rage>0&&s.crush<=0){s.rage-=ms;s.bd-=C.RAGE_V*dt;}
        else if(s.hit<=0&&s.crush<=0)s.bd=Math.min(C.BD_MAX,s.bd+C.BD_REC*dt);
        if(s.bd<=0){crush();if(s.ph==='over')return;}
        if(g&&s.z>=g.z-C.LINE-C.SLOW){if(s.fly){s.fly=0;s.vy=0;}s.ph='stop';s.top=s.v;emit('board',{gate:g.i});}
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
    function crush(){
      const lose=Math.round(s.coins*C.CRUSH);s.coins-=lose;s.lost+=lose;s.crushes++;s.hearts=Math.max(0,s.hearts-1);
      s.crush=C.CRUSH_MS;s.safe=Math.max(s.safe,C.CRUSH_MS+900);s.bd=C.BD0;s.slide=0;s.boost=0;s.rage=0;
      emit('crush',{lose,hearts:s.hearts});
      if(s.hearts<=0){s.overs++;emit('over',{coins:s.coins,hard,gi:s.gi});s.ph='over';s.v=0;}
    }
    function power(p){
      p.got=true;s.powers++;
      if(p.k==='shield')s.shield=1;
      else if(p.k==='magnet')s.mag=C.PW_MS.magnet;
      else if(p.k==='x2')s.x2=C.PW_MS.x2;
      else if(p.k==='rocket'){
        s.fly=C.PW_MS.rocket;s.slide=0;s.bd=C.BD_MAX;
        // a line of coins up in the air
        const v=speed()*C.FLY_K,len=v*C.PW_MS.rocket/1000,g=gate(),end=g?g.z-C.LINE-C.SLOW-2:T.finish;
        for(let z=s.z+8;z<Math.min(s.z+len,end);z+=3.6)T.coins.push({z,lane:1,y:C.FLY_Y,got:false,air:true});
        T.coins.sort((p,q)=>p.z-q.z);
      }
      emit('power',{what:p.k});
    }
    // what the runner touched between z0 and z1
    function sweep(z0,z1){
      while(oi<T.obs.length&&T.obs[oi].z<z0-1)oi++;
      for(let i=oi;i<T.obs.length&&T.obs[i].z<=z1;i++){
        const o=T.obs[i];if(o.hit||o.z<=z0)continue;
        if(o.k==='tire'){
          const dx=Math.abs(s.x-tireX(o,s.t));
          if(dx>C.TIRE_W||s.y>0.6||s.fly){if(dx<C.TIRE_W+0.15&&s.y>0.6&&!s.fly)nice(o);continue;}
        }else{
          if(Math.abs(s.x-laneX(o.lane))>0.42){if(SOLID[o.k]&&!s.fly&&s.t-s.seen[o.lane]<C.NICE_MS)nice(o);continue;}
          const clear=s.fly>0||(o.k==='low'?s.y>0.75:o.k==='high'?s.slide>0:false);
          if(clear)continue;
        }
        o.hit=true;
        if(s.boost>0||s.safe>0){emit('smash',{what:o.k});continue;}
        if(s.shield){s.shield=0;s.safe=700;emit('shield',{what:o.k});continue;}
        const lose=Math.min(C.HIT_LOSE,s.coins);s.coins-=lose;s.lost+=lose;s.hits++;s.hit=C.HIT_MS;s.safe=C.SAFE_MS;s.v*=0.5;
        s.bd-=C.BD_HIT;
        emit('hit',{what:o.k,lose,bd:s.bd});
      }
      while(pi<T.pws.length&&T.pws[pi].z<z0-2)pi++;
      for(let i=pi;i<T.pws.length&&T.pws[i].z<=z1+0.5;i++){
        const p=T.pws[i];if(p.got||p.z<z0-0.5)continue;
        if(Math.abs(s.x-laneX(p.lane))<0.45&&s.y<1.6)power(p);
      }
      while(ci<T.coins.length&&T.coins[ci].z<z0-2)ci++;
      for(let i=ci;i<T.coins.length&&T.coins[i].z<=z1+C.PICK;i++){
        const c=T.coins[i];if(c.got)continue;
        if(c.z<z0-C.PICK)continue;
        const near=s.boost>0||s.mag>0||s.fly>0||(Math.abs(s.x-laneX(c.lane))<0.45&&Math.abs(c.y-s.y)<1.1);
        if(!near)continue;
        c.got=true;const v=mult()*(s.x2>0?2:1);s.coins+=v;s.picked++;emit('coin',{v,lane:c.lane,c});
      }
    }
    function nice(o){
      if(o.z===s.niceZ)return;s.niceZ=o.z;s.nices++;s.coins+=C.NICE;emit('nice',{v:C.NICE,what:o.k});
    }
    function summary(){return {coins:s.coins,first:s.first,gates:T.gates.length,wrongs:s.wrongs,hits:s.hits,lost:s.lost,picked:s.picked,maxCombo:s.maxCombo,ms:s.t,crushes:s.crushes,nices:s.nices,powers:s.powers,hearts:s.hearts,overs:s.overs,hard};}
    return {C,T,s,ev,start,revive,input,result,tick,summary,gate,mult,speed,enabled,
      drain(){return ev.splice(0,ev.length);}};
  }
  return {C,rng,hash,laneX,slotX,nearLane,tireX,carZ,dropY,SOLID,POWERS,buildTrack,createRun};
});
