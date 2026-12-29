/* 星环防线 STAR RING — the rules, shared by the teacher's console (host.js) and the students' phones (player.js).
   The whole class defends one base: a glowing ring along the bottom of the screen, with one health bar. Every student
   is a turret on the ring. Enemies come down; students drag to aim and release to shoot. Out of bullets → answer a
   question: right = 3 bullets (no time limit, so maths questions are fine).
   Three waves, then the Meteor King. Wave 1: meteors of three levels (pink 1 hit, orange 3, red many) and split
   meteors (break into three small ones). Wave 2 adds rage meteors (the first hit makes them rush), bomb meteors (blow
   up what is near them) and UFOs (they stop, lock onto the ring and fire a laser at the base). Wave 3 adds big red
   meteors and an alien fleet that sways down dropping bombs. Golden meteors give everyone bullets. If the base's
   health runs out the game is lost; the Meteor King must be broken before it reaches the ring.
   The teacher's computer is the referee: it runs createGame, checks every answer (phones never get the answers) and
   decides every hit. Every enemy follows a path worked out from its start (ePos), so phones draw them smoothly
   between snapshots (no network per frame). A "director" keeps every class busy (see DIRECTOR). */
(root=>{
  'use strict';
  const W=1200,H=675,TAU=Math.PI*2;
  // The ring (the base): the top of a wide ellipse along the bottom of the screen.
  const RING={x:600,y:780,rx:640,ry:190};
  const ringY=x=>{const k=(x-RING.x)/RING.rx;return k*k>=1?H+60:RING.y-RING.ry*Math.sqrt(1-k*k);};
  const C={W,H,RING,
    // 3 bullets a right answer (+1 more on every third right in a row), at most 9. (5 a question was too easy.)
    AMMO:{START:3,ANSWER:3,MAX:9,STREAK:3,BONUS:1,GOLD:2},
    // BACK: how far back a shot may start (the phone's own time): phones bundle their shots (NET), so a shot can arrive late
    SHOT:{SPEED:950,R:5,LIFE:1500,COOL:250,BACK:1700},
    // The cloud (Supabase free plan) allows 100 messages a second for everything, and every phone receiving an update counts.
    // A class of 30 went over it (2026-12-01: 「很卡」): phones bundle their shots (BUNDLE ms, more with more players) and the
    // referee spaces its updates so updates + what the phones send stay under BUDGET.
    NET:{BUDGET:85,BUNDLE:[60,1000]},
    COOL:4000,COUNT:3000,AWAY:10000,MAX_PLAYERS:40,
    WARM:15000,                                       // the first 15 s: a few slow small meteors to learn aiming
    LEN:{short:180000,std:300000,long:420000},        // then the Meteor King (old names; the teacher now picks 3–7 minutes: MINUTES)
    MINUTES:[3,7],
    // the teacher's difficulty: how hard the director pushes, UFOs, fleets, the King. (A class of 10 found the old standard (1) too easy:
    // real students shoot better than the robots used to tune it, so everything moved up.)
    DIFF:{easy:1,std:1.4,hard:1.8},
    WAVES:[0,0.3,0.62],                               // wave 2 starts at 30 % of that time, wave 3 at 62 %
    // Each wave builds up (few at first, more and more), then the last BREAK ms of it are calm (nothing new comes, a countdown
    // to the next wave): the class can reload and see the rhythm. (The teacher found the old flow uneven: sometimes few, sometimes many.)
    BREAK:6000,
    // What each wave sends (weights): s level 1 · m level 2 · l level 3 · p split · r rage · x bomb · g golden
    // (o ghost meteor in wave 3; the space snake, the shield drone and the thief UFO come on their own clocks: SNAKE, SHIELD, THIEF —
    //  in robot games a class that clears the sky fast got almost only small fillers, so a snake in the mix hardly ever came)
    MIX:[{s:50,m:28,p:17,g:5},{s:28,m:22,p:12,r:16,x:12,h:5,g:5,i:3,z:3},{s:18,m:18,l:9,p:11,r:12,x:10,h:6,o:12,g:4,i:3,z:3}],
    COST:{s:1,m:3,p:4,r:2,x:2,g:1,h:5,o:3,i:5,z:7},
    // (2026-12-03, the teacher's ideas) i ice meteor: broken, everything within R stops for T ms (not the King, UFOs, aliens, drones)
    ICE:{R:140,T:2500},
    // z lightning meteor: every JUMP ms it flashes up to SIDE px sideways (in MOVE ms). Broken: lightning jumps to the CHAIN
    //   nearest enemies one after another (within REACH of the last), 1 hit each. Reaching the ring: the NEAR turrets can't fire for STUN ms.
    ZAP:{JUMP:1500,SIDE:120,MOVE:110,CHAIN:4,REACH:280,STUN:1500,NEAR:1},
    // v space rift (wave 2 on): hangs in the sky for T ms. Broken in time: everyone gets AMMO bullets. Not: it opens and lets out
    //   N (by class size) special meteors (KINDS), a little slower, taken from the director's budget so the class can still cope.
    RIFT:{T:10000,FIRST:20000,EVERY:80000,MIN:55000,AMMO:2,N:[3,5],KINDS:['p','r','o','s','f','z'],Y:[130,220]},
    // New enemies (2026-12-02, the teacher said yes to all four; none of them come while the Meteor King is out):
    // n space snake (wave 2 on): N segments (more for a bigger class: 3 students 5–6, 10 about 6–7, 30 about 9), 1 hit each, wriggling down one behind the other (GAP px apart); every segment
    //   that reaches the ring hurts the base. The front one has the head: break it and the next one is the head.
    SNAKE:{N:[5,9],GAP:24,T:[19000,23000],SWAY:70,F:3.4,FIRST:7000,EVERY:40000,MIN:28000},
    // q shield drone (wave 3): hovers in the sky for STAY ms; meteors within R of it are shielded — bullets bounce off — until
    //   the drone is broken (its hits come from the class size). It never hurts the base itself.
    SHIELD:{R:150,FIRST:8000,EVERY:30000,IN:2500,STAY:22000,OUT:2500,SWAY:110,PERIOD:7000},
    // t thief UFO (wave 2 on): flies over one student's turret, locks on for LOCK ms, then takes STEAL bullets and leaves,
    //   unless the class breaks it first
    THIEF:{FIRST:12000,EVERY:30000,MIN:20000,IN:2200,LOCK:3000,OUT:1800,STEAL:2,Y:[250,330]},
    // o ghost meteor (wave 3): flickers — seen for ON ms, gone for OFF ms; only a seen one can be hit
    GHOST:{ON:1300,OFF:900},
    // black hole meteor (h, from wave 2; the teacher's idea): 4 hits; after half of them it warps once — gone for GAP ms, then it
    // comes out somewhere lower in the sky (closer to the base: Y) and rushes at the ring in T ms
    WARP:{GAP:500,T:[5500,7000],Y:[330,470]},   // (robot games: 10 damage and 4.5 s after the warp made wave 3 too hard)                   // in hits (a split one counts its three pieces); level 3: its own hits
    // the Meteor King's hits: (0.95 × the class's hits in the last minute + 2 a student) × its own difficulty (DIFF). It throws meteors every 5 s.
    // (2026-12-01: a class of 30 on hard got a King of 515 — too long; the teacher wanted about 400. It used the general difficulty
    //  1 / 1.4 / 1.8 on top of the harder waves; now its own, smaller: that class would get about 250 / 330 / 400.)
    // Which boss comes at the end (2026-12-03, the teacher's idea: pick one, or random). hp: × the King's health.
    //  rift: a giant space rift — stays up, lets out a special meteor every SPIT ms and a burst every BURST ms; jumps to a new place
    //        after every quarter of its health (hidden JUMP ms). Not broken in time: it collapses onto the base.
    //  mother: the alien mothership — sways and sinks; sends a fleet every FLEET ms; charges its cannon every LASER ms for CH ms:
    //        the class lands NEED hits in that time to stop it, or the base takes DMG.
    //  eye: the black hole eye — open OPEN ms (only then it can be hit), shut SHUT ms (it lets out meteors); each time it opens
    //        the class lands NEED hits before it shuts, or it stares at the base (DMG).
    //  snake: the serpent king — a long body wriggles across the sky; only the head can be hurt (the body blocks bullets);
    //        its tail throws meteors every SPIT ms.
    //  whale: the space whale — swims back and forth; golden meteors fall from its back every GOLD ms; every MOUTH ms its
    //        mouth opens for OPEN ms and swallows bullets near it (GULP px), then spits meteors back (one per 3 swallowed, at most 5).
    // (2026-12-03 the teacher: the mothership and the eye were too weak — the mothership now fires slow missiles (w) and lets out
    //  mini UFOs (y) instead of a fleet; the eye, while shut, grows charge orbs (c) beside it that hit the base when full unless broken.)
    BOSSES:['king','rift','mother','eye','snake','whale'],
    BV:{king:{n:'陨石王',e:'METEOR KING',hp:1},
      rift:{n:'巨大时空裂缝',e:'GIANT RIFT',hp:0.95,SPIT:3600,BURST:17000,BN:[4,10],JUMP:700,
        // (2026-12-08 the teacher's idea) smaller rifts open around it (k 'v' with vs 's'/'m'):
        //  S small: every EVERY ms (at most MAX open), HP hits, R radius; not broken in T ms it lets out one meteor and closes.
        //  M medium: after every burst (N[0], N[1] from 12 students; at most MAX open); hits crew×HP (2–8); lets out a meteor
        //    every SPIT ms while open (T ms at most, then two more and it closes). While one is open the giant rift is
        //    shielded (bullets bounce off). Broken: everyone gets AMMO bullets.
        //  A class under FULL students gets them less often (× crew/FULL, at least LOW) and at most 1 + crew/PER small ones.
        MINI:{FULL:10,LOW:0.4,PER:7,S:{EVERY:8000,FIRST:5000,T:5000,HP:2,R:24,MAX:3},M:{HP:0.2,N:[1,2],SPIT:3000,T:30000,R:34,MAX:2,AMMO:1}}},
      mother:{n:'外星母舰',e:'MOTHERSHIP',hp:1,MISSILE:2600,MINI:9000,MINIS:2,LASER:9000,CH:3000,DMG:7,NEED:0.5},
      eye:{n:'黑洞魔眼',e:'BLACK HOLE EYE',hp:0.58,BIG:1.1,OPEN:3200,SHUT:2600,DMG:3,NEED:0.25,ORB:{T:6000,N:2,HP:0.15},
        // (2026-12-09 the teacher: too plain) every time it shuts it lets out N small black hole meteors (k 'h', +1 from BIG students):
        // HP hits (they warp after the first), DMG on the ring, SPEED × the usual time to fall; under FEW students only every other time
        HOLES:{N:1,BIG:15,FEW:6,HP:2,DMG:3,SPEED:0.85},WAVE:650},   // WAVE: ms for its shockwave to reach the base
      snake:{n:'太空巨蛇王',e:'SERPENT KING',hp:0.75,SEG:12,LAG:260,SPIT:3500,R:46,BODY:30},
      whale:{n:'太空鲸',e:'SPACE WHALE',hp:1.5,GOLD:12000,MOUTH:11000,OPEN:3200,GULP:210,R:110,
        // (2026-12-07 the teacher's idea) escort fish (j) circle the whale (an ellipse RX×RY, once per ORBIT ms) and take the bullets
        // meant for it; every DIVE ms one or two flash red for WARN ms, then leave the ring and dive at a turret in T ms;
        // the whale lets out a new one every REFILL ms (N, +1 from 8 students, +2 from 15)
        FISH:{N:4,RX:205,RY:148,ORBIT:7000,REFILL:8000,DIVE:6000,WARN:900,T:3200}}},
    TEST:{IN:3000,HITS:7},   // test boss: the boss comes 3 s in; its health as if every student hit 7 times a minute
    BOSS:{WARN:4000,T:80000,SPIT:4000,DMG:60,RATE:0.95,PER:2,FLEETS:[25000,50000],DIFF:{easy:1,std:1.3,hard:1.6}},   // two alien fleets come to help the King (s after it appears)
    // D: hits' worth of meteors per student per minute, checked every 5 s against the last 20 s: the base lost over HURT % → ×EASE,
    // over OK % → ×LESS; otherwise the class holds over 45 % of the bullet limit each → ×MORE; the base wasn't touched → ×CALM; over 28 % → ×LITTLE.
    // So every class gets close calls: it settles where the base takes a small hit now and then (about 1–3 % every 20 s).
    // (Counting only the bullets earned doesn't work: with an empty sky nobody needs to answer, so fewer meteors come and the sky empties.)
    DIRECTOR:{START:1.5,MIN:0.4,MAX:9,MORE:1.1,CALM:1.06,LITTLE:1.03,EASE:0.85,LESS:0.93,HURT:6,OK:3},
    // r radius, hp hits to break (0: worked out from the class), T how long it takes to reach the ring, dmg to the base
    KIND:{
      s:{r:16,hp:1,T:[15000,19000],dmg:4,pts:1},     // level 1, pink
      m:{r:25,hp:3,T:[18000,23000],dmg:8,pts:3},     // level 2, orange
      l:{r:42,hp:0,T:[23000,28000],dmg:18,pts:8},    // level 3, red (hits from the class size; breaks into two small ones)
      p:{r:23,hp:2,T:[16000,20000],dmg:6,pts:3},     // split, purple: breaks into three small fast ones
      r:{r:21,hp:2,T:[17000,21000],dmg:8,pts:3},     // rage, dark red: the first hit makes it rush at the ring
      x:{r:23,hp:2,T:[17000,21000],dmg:10,pts:3},    // bomb, yellow stripes: blows up everything near it
      g:{r:19,hp:2,T:[11000,13000],dmg:0,pts:2},     // golden: everyone gets bullets; flies past if missed
      f:{r:11,hp:1,T:[6500,8500],dmg:3,pts:1},       // a piece of a broken one
      d:{r:8,hp:1,T:[0,0],dmg:2,pts:1},              // an alien's bomb, falling straight down
      u:{r:26,hp:3,T:[0,0],dmg:0,pts:5},             // UFO
      a:{r:25,hp:2,T:[0,0],dmg:8,pts:2},             // alien
      b:{r:95,hp:0,T:[80000,80000],dmg:60,pts:30},   // the Meteor King
      k:{r:26,hp:1,T:[0,0],dmg:0,pts:0},             // a skill orb (never hurts the base)
      e:{r:24,hp:1,T:[5000,6500],dmg:3,pts:1},      // an alien escaping from a broken UFO: dives at the base
      h:{r:24,hp:4,T:[18000,22000],dmg:8,pts:4},    // black hole meteor: warps once, at half
      n:{r:15,hp:1,T:[0,0],dmg:2,pts:1},            // a space snake's segment
      q:{r:22,hp:0,T:[0,0],dmg:0,pts:4},            // shield drone (hits from the class size)
      t:{r:24,hp:2,T:[0,0],dmg:0,pts:3},            // thief UFO
      o:{r:21,hp:2,T:[17000,21000],dmg:6,pts:3},    // ghost meteor
      i:{r:22,hp:3,T:[17000,21000],dmg:6,pts:3},    // ice meteor: broken, it freezes everything near it (ICE)
      z:{r:20,hp:2,T:[18000,22000],dmg:6,pts:4},    // lightning meteor: jumps sideways now and then; broken, lightning chains on (ZAP)
      v:{r:46,hp:0,T:[0,0],dmg:0,pts:6},
      j:{r:18,hp:1,T:[0,0],dmg:3,pts:1},           // the space whale's escort fish (FISH)           // space rift: break it in time or it opens (RIFT)
      w:{r:12,hp:1,T:[9500,11500],dmg:4,pts:1},     // the mothership's slow missile
      y:{r:18,hp:2,T:[9000,11000],dmg:5,pts:2},     // a mini UFO from the mothership: zigzags down to the base
      c:{r:30,hp:0,T:[0,0],dmg:6,pts:3}},           // the eye's charge orb: grows beside it; full, it hits the base           // space rift: break it in time or it opens (RIFT)
    RAGE:0.35,                                       // hit once, a rage meteor covers the rest of its way in 35 % of the time
    BLAST:{R:150,DMG:2},                             // a bomb meteor's blast: 2 hits to everything within 150
    // UFO: flies in, stops 3 times; at each stop it locks onto the ring for 2 s, then fires (DMG to the base) unless broken
    // (UFOs and fleets come more often when the class is doing well and less when it struggles: EVERY × START/D, 0.7–2.5 times)
    UFO:{TRAVEL:2600,HOVER:3000,STOPS:3,DMG:3,EVERY:[0,24000,18000],MAX:[0,1,2]},
    // alien fleet (wave 3): sways down DOWN px/s; one of them drops a bomb every ~DROP ms; reaching the ring costs 8 each
    FLEET:{EVERY:32000,DROP:3500,DOWN:14,SWAY:150,PERIOD:9000,BOMB:170},
    // Skill orbs (2026-11-29, the teacher's idea): an orb drifts across the sky about every 30 s (every 20 s in wave 3 and against
    // the Meteor King). Whoever's bullet breaks it gets its skill at once for T ms: shots cost no bullets and keep coming while the
    // finger is down (RATE ms apart). The same student can't take two in a row (their bullets pass through the next orb).
    // Skill shots don't count in shots / hits (the teacher's hit rate stays honest); what they break counts.
    // spread: three bullets in a fan · rapid: a machine gun · laser: a beam through everything in line · homing: bullets curve to
    // the enemy nearest the aim · big: a big shell, 2 hits and 1 to everything near it.
    SKILL:{FIRST:8000,EVERY:16000,FAST:11000,CROSS:[9000,11000],T:4000,   // (2026-12-03 teacher: more orbs, shorter skills, anyone may take the next one)
     
      RATE:{spread:280,rapid:110,laser:200,homing:220,big:380},SPREAD:0.17,LASER:180,HOME:0.9,BIG:{R:15,DMG:2,SPLASH:95},
      // (2026-12-07 teacher: a skill melted the boss in seconds) against a boss's body a skill counts for less: other skills 50%
      // (whole hits carried over), a laser once per LZ ms per boss, a big shell 1; while a boss is out an orb comes every EVERY ms
      BOSS:{K:0.5,LZ:400,BIG:1,EVERY:16000}},
    SKILLS:['spread','rapid','laser','homing','big'],
    MAXM:22,GAP:800,GOLD_GAP:25000,FLOOR:2,FLOOR_GAP:1400,   // at least 2 (+1 per 3 students) things in the sky
    COLORS:['#2ef2ff','#ff3df0','#a6ff3d','#ffe53d','#ff8a3d','#9d7bff','#ff5c8a','#3dffb5','#3d8bff','#ff6b6b','#e8f1ff','#ffc83d'],
    BOT:[8000,14000]                                   // a robot answers in 8–22 s (about a student's pace)
  };
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  /* Room numbers count up from 0001: the smallest one nobody is using. */
  function pickRoom(used){for(let n=1;n<10000;n++){const c=String(n).padStart(4,'0');if(!used.has(c))return c;}return '0001';}

  const ease=k=>k*k*(3-2*k);
  /* ── Paths ── A meteor flies from (x0,y0) to a point on the ring, swaying a little (golden ones a lot). A rage meteor that
     was hit at rt (at rk of its way) covers the rest by its new t1. */
  const SWAY={j:70,w:0,y:110,c:0,g:70,b:40,l:12,d:0,f:14,p:18,k:45,e:30,h:26,o:20};
  const along=(x0,y0,x1,y1,k,s,A,f)=>{const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1,w=Math.sin(k*Math.PI*f+s*6.283)*A*Math.sin(k*Math.PI);return {x:x0+dx*k-dy/len*w,y:y0+dy*k+dx/len*w,k};};
  // frozen time (an ice meteor): while frozen an enemy's own clock stands still (fz: [from, to] in game time)
  const frz=(m,t)=>{if(!m.fz)return t;let s=t;for(const [a,b] of m.fz){if(t>=b)s-=b-a;else if(t>a)s-=t-a;}return s;};
  const NOFREEZE={u:1,a:1,q:1,t:1,b:1,k:1,v:1,j:1};
  const frozen=(m,t)=>!!m.fz&&m.fz.some(([a,b])=>t>=a&&t<b);
  const hash=(s,i)=>{const v=Math.sin((i+1)*12.9898+s*78.233)*43758.5453;return v-Math.floor(v);};
  function mPos(m,t){
    t=frz(m,t);
    // a black hole meteor that warped (w): its first way up to w.t; hidden for WARP.GAP; then from where it came out to its new point on the ring
    if(m.w){const W=m.w;
      if(t<W.t)return along(m.x0,m.y0,W.ox1,W.oy1,clamp((t-m.t0)/Math.max(1,W.ot1-m.t0),0,1),m.s,SWAY.h,1.6);
      const t2=W.t+C.WARP.GAP;if(t<t2)return {x:W.nx,y:W.ny,k:0,hid:true};
      return along(W.nx,W.ny,m.x1,m.y1,clamp((t-t2)/Math.max(1,m.t1-t2),0,1),m.s,SWAY.h*0.4,1.6);}
    // a snake segment: all of them follow the same wriggling way, each a little later (not there yet before its t0)
    if(m.k==='n'){const P=along(m.x0,m.y0,m.x1,m.y1,clamp((t-m.t0)/Math.max(1,m.t1-m.t0),0,1),m.s,C.SNAKE.SWAY,C.SNAKE.F);if(t<m.t0)P.hid=true;return P;}
    let k;if(m.rt&&t>=m.rt)k=m.rk+(t-m.rt)/Math.max(1,m.t1-m.rt)*(1-m.rk);else k=(t-m.t0)/Math.max(1,(m.to||m.t1)-m.t0);
    const P=along(m.x0,m.y0,m.x1,m.y1,clamp(k,0,1),m.s,SWAY[m.k]??22,m.k==='g'?3:1.6);
    // a lightning meteor: every JUMP ms it flashes sideways (zj: in the middle of a jump)
    if(m.k==='z'){const Z=C.ZAP,e=Math.max(0,t-m.t0),i=Math.floor(e/Z.JUMP),off=j=>j<=0?0:(hash(m.s,j)-0.5)*2*Z.SIDE,mv=Math.min(1,(e-i*Z.JUMP)/Z.MOVE),fade=1-Math.pow(P.k,3);
      P.x=clamp(P.x+(off(i-1)+(off(i)-off(i-1))*mv)*fade,40,W-40);if(i>0&&mv<1){P.zj=1;P.zx=P.x-(off(i)-off(i-1))*mv*fade;}}
    // a ghost meteor, while it is gone, can't be hit (gh: drawn faintly)
    if(m.k==='o'&&!ghostSeen(m,t)){P.hid=true;P.gh=true;}
    return P;
  }
  function ghostSeen(m,t){const G=C.GHOST,c=G.ON+G.OFF;return ((t-m.t0+m.s*c)%c+c)%c<G.ON;}
  /* A shield drone: comes in, hovers swaying for SHIELD.STAY (on: its shield works), goes out. */
  function qPos(q,t){
    const S=C.SHIELD,e=t-q.t0,end=q.t1-q.t0,hx=q.cx+S.SWAY*Math.sin(e/S.PERIOD*TAU+q.s*TAU),hy=q.cy+Math.sin(e/900)*6;
    if(e<S.IN){const k=ease(clamp(e/S.IN,0,1));return {x:q.x0+(hx-q.x0)*k,y:q.y0+(hy-q.y0)*k,on:false,k:0};}
    if(e>end-S.OUT){const k=ease(clamp((e-end+S.OUT)/S.OUT,0,1));return {x:hx+(q.x1-hx)*k,y:hy+(q.y1-hy)*k,on:false,k:0};}
    return {x:hx,y:hy,on:true,k:0};
  }
  /* The drone shielding an enemy at M (time t), if any. Not shielded: orbs, drones, UFOs, the Meteor King. */
  const BARE={k:1,q:1,u:1,t:1,b:1,v:1};
  function shieldOf(m,M,t,ms){
    if(BARE[m.k])return null;
    for(const q of ms){if(q.k!=='q'||q.hp<=0||t<q.t0)continue;const Q=qPos(q,t);if(!Q.on)continue;
      const r=C.SHIELD.R+C.KIND[m.k].r*0.5;if((Q.x-M.x)**2+(Q.y-M.y)**2<=r*r)return q;}
    return null;
  }
  /* A thief UFO: flies to (hx,hy) over its student's turret, locks on (lock 0→1), then leaves with the bullets. */
  function tPos(m,t){
    const S=C.THIEF,e=t-m.t0;
    if(e<S.IN){const k=ease(clamp(e/S.IN,0,1));return {x:m.x0+(m.hx-m.x0)*k,y:m.y0+(m.hy-m.y0)*k,lock:-1,k:0};}
    if(e<S.IN+S.LOCK)return {x:m.hx,y:m.hy+Math.sin((e-S.IN)/160)*3,lock:(e-S.IN)/S.LOCK,k:0};
    const k=ease(clamp((e-S.IN-S.LOCK)/S.OUT,0,1));return {x:m.hx+(m.x1-m.hx)*k,y:m.hy+(m.y1-m.hy)*k,lock:-1,k:0,gone:true};
  }
  /* A UFO: flies in, stops at each of its stops ([x, y, where on the ring it aims]), hovers there charging, flies out. */
  function uState(u,t){
    const T=C.UFO.TRAVEL,Hv=C.UFO.HOVER,e=t-u.t0,n=u.st.length,kk=clamp(e/Math.max(1,u.t1-u.t0),0,1);let prev=[u.x0,u.y0];
    for(let i=0;i<n;i++){const s=i*(T+Hv),P=u.st[i];
      if(e<s+T){const k=ease(clamp((e-s)/T,0,1));return {x:prev[0]+(P[0]-prev[0])*k,y:prev[1]+(P[1]-prev[1])*k,hover:-1,ch:0,k:kk};}
      if(e<s+T+Hv)return {x:P[0],y:P[1]+Math.sin((e-s-T)/180)*3,hover:i,ch:(e-s-T)/Hv,tx:P[2],k:kk};
      prev=P;}
    const k=ease(clamp((e-n*(T+Hv))/T,0,1));return {x:prev[0]+(u.x1-prev[0])*k,y:prev[1]+(u.y1-prev[1])*k,hover:-1,ch:0,k:kk};
  }
  const fireAt=(u,i)=>u.t0+i*(C.UFO.TRAVEL+C.UFO.HOVER)+C.UFO.TRAVEL+C.UFO.HOVER;
  /* An alien: its fleet sways left and right while sinking; each alien keeps its place in the fleet. */
  function aPos(a,t){const e=t-a.t0;return {x:a.gx+a.ox+a.ga*Math.sin(e/a.gw*TAU),y:a.gy+a.oy+a.gv*e/1000,k:clamp(e/Math.max(1,a.t1-a.t0),0,1)};}
  /* The waves in time: [start, end] of waves 1–3 (wave 1 starts after the practice), and where t is in them.
     calm: the quiet seconds before the next wave (or before the Meteor King's warning). k: how far into the wave's build-up. */
  // a game's length in ms: 3–7 minutes as the teacher picks (or the old short / std / long)
  function lenMs(len){if(C.LEN[len])return C.LEN[len];const m=Number(len);return m>=1&&m<=30?Math.round(m*60000):C.LEN.std;}
  function waveBounds(len){const L=lenMs(len),a=L*C.WAVES[1],b=L*C.WAVES[2];return [[C.WARM,a],[a,b],[b,L]];}
  function waveInfo(t,len){
    const B=waveBounds(len);if(t<C.WARM)return {wave:0,k:0,calm:false,left:C.WARM-t,next:C.WARM};
    const i=t<B[1][0]?0:t<B[2][0]?1:t<B[2][1]?2:-1;if(i<0)return {wave:4,k:1,calm:false,left:0,next:B[2][1]};
    const [s,e]=B[i];return {wave:i+1,k:clamp((t-s)/Math.max(1,e-C.BREAK-s),0,1),calm:t>=e-C.BREAK,left:e-t,next:e};
  }
  /* Where any enemy is at time t. */
  // a space rift: hangs where it opened, trembling more as its time runs out
  function vPos(m,t){const k=clamp((t-m.t0)/Math.max(1,m.t1-m.t0),0,1),e=t-m.t0,sh=k*k*5;return {x:m.x0+Math.sin(e/37)*sh,y:m.y0+Math.cos(e/53)*sh,k};}
  /* The bosses: where each one is (the same on the phones: from its start, its health and the jump time jt). */
  const bossCyc=()=>C.BV.eye.OPEN+C.BV.eye.SHUT;
  // (2026-12-09) where the eye stares in cycle i: worked out from its seed, so the phones can draw the red warning line ahead of time
  const eyeTarget=(m,i)=>{const v=Math.sin((i+1)*12.9898+(m.s||0)*78.233)*43758.5453;return Math.round(150+900*(v-Math.floor(v)));};
  function riftSpot(m,q){return {x:Math.round(260+hash(m.s,q*3+1)*680),y:Math.round(140+hash(m.s,q*3+2)*130)};}
  const rOf=m=>m.k==='b'?(C.BV[m.bv]?.R||C.KIND.b.r):m.k==='v'&&m.vs?C.BV.rift.MINI[m.vs==='s'?'S':'M'].R:C.KIND[m.k].r;
  // the serpent king: where its head was at time t (its body follows the same way, LAG ms behind each)
  function snakeAt(m,t){const e=t-m.t0,k=clamp(e/Math.max(1,m.t1-m.t0),0,1);
    return {x:600+430*Math.sin(e/9500*TAU+m.s*TAU),y:Math.min(150,-120+e/1500*270)+80*Math.sin(e/4300*TAU)+240*Math.pow(k,1.3),k};}
  function snakeBody(m,t){const V=C.BV.snake,out=[];for(let i=1;i<=V.SEG;i++){const u=t-i*V.LAG;if(u<m.t0)break;out.push(snakeAt(m,u));}return out;}
  // the whale: its facing (dir) and whether its mouth is open; the mouth is in front of it
  function whaleAt(m,t){const V=C.BV.whale,e=t-m.t0,k=clamp(e/Math.max(1,m.t1-m.t0),0,1),a=e/16000*TAU+m.s*TAU,dir=Math.cos(a)>=0?1:-1;
    const x=600+420*Math.sin(a),y=Math.min(175,-140+e/1500*315)+26*Math.sin(e/3100)+200*Math.pow(k,1.4),ph=e%V.MOUTH,open=e>3000&&ph>=V.MOUTH-V.OPEN;
    return {x,y,k,dir,open,mx:x+dir*135,my:y+12};}
  // an escort fish: on its orbit around the whale (bt0, bt1, bs: the whale's), swimming out from it at first; from dv it dives
  // at (x1, y1) on the ring, arriving at t1 (wn: about to dive)
  function jPos(m,t){const F=C.BV.whale.FISH,wh={t0:m.bt0,t1:m.bt1,s:m.bs},orb=u=>{const Wh=whaleAt(wh,u),a=m.oa+(u-m.t0)/F.ORBIT*TAU,k=ease(clamp((u-m.t0)/700,0,1));
      return {x:Wh.x+Math.cos(a)*F.RX*k,y:Wh.y+Math.sin(a)*F.RY*k};};
    if(!m.dv||t<m.dv){const P=orb(t);P.k=0;if(m.dv&&t>=m.dv-F.WARN)P.wn=1;return P;}
    const S=orb(m.dv),P=along(S.x,S.y,m.x1,m.y1,clamp((t-m.dv)/Math.max(1,m.t1-m.dv),0,1),m.s,SWAY.j,1.2);P.dive=1;return P;}
  function bossPos(m,t){
    const bv=m.bv||'king';if(bv==='king')return mPos(m,t);
    const e=t-m.t0,k=clamp(e/Math.max(1,m.t1-m.t0),0,1);
    if(bv==='rift'){const q=clamp(Math.floor((1-m.hp/m.max)*4),0,3),P=riftSpot(m,q),sh=k*k*6;
      const o={x:P.x+Math.sin(e/37)*sh,y:P.y+Math.cos(e/53)*sh,k,q};if(m.jt&&t-m.jt<C.BV.rift.JUMP&&t>=m.jt)o.hid=true;
      if(e<1200){o.y=-120+(P.y+120)*ease(clamp(e/1200,0,1));}return o;}
    if(bv==='mother'){const yy=Math.min(175,-120+e/1500*295);return {x:600+340*Math.sin(e/11000*TAU+m.s*TAU)*Math.min(1,e/2500),y:yy+220*Math.pow(k,1.4),k};}
    if(bv==='eye'){const c=bossCyc(),ph=((e%c)+c)%c,open=e>=1500&&ph<C.BV.eye.OPEN;
      const o={x:600+220*Math.sin(e/13000*TAU+m.s*TAU),y:Math.min(210,-120+e/1500*330)+40*Math.sin(e/7000*TAU)+120*k,k,open,ph};if(!open)o.hid=true;return o;}
    if(bv==='snake')return snakeAt(m,t);
    if(bv==='whale')return whaleAt(m,t);
    return mPos(m,t);
  }
  const ePos=(m,t)=>m.k==='b'?bossPos(m,t):m.k==='j'?jPos(m,t):m.k==='u'?uState(m,t):m.k==='a'?aPos(m,t):m.k==='q'?qPos(m,t):m.k==='t'?tPos(m,t):m.k==='v'?vPos(m,t):mPos(m,t);
  /* Where a bullet is at time t: straight along its angle, or (homing, h=[cx,cy,px,py,dur]) along a curve that leaves along
     the aim and reaches (px,py) after dur ms, then straight on. */
  const bPos=(b,t)=>{const e=Math.max(0,t-b.t0);
    if(b.h){const [cx,cy,px,py,dur]=b.h;if(e<=dur){const k=e/Math.max(1,dur),u=1-k;return {x:u*u*b.x+2*u*k*cx+k*k*px,y:u*u*b.y+2*u*k*cy+k*k*py};}
      const a=Math.atan2(py-cy,px-cx),d=C.SHOT.SPEED*(e-dur)/1000;return {x:px+Math.cos(a)*d,y:py+Math.sin(a)*d};}
    const d=C.SHOT.SPEED*e/1000;return {x:b.x+Math.cos(b.a)*d,y:b.y+Math.sin(b.a)*d};};
  const offScreen=p=>p.x<-60||p.x>W+60||p.y<-90||p.y>H+20;
  /* Turrets stand on the ring, spread evenly in joining order. */
  function turretAt(i,n){const x=n<=1?600:150+i*(900/(n-1));return {x,y:ringY(x)-8};}
  const muzzle=(T,a)=>({x:T.x+Math.cos(a)*20,y:T.y+Math.sin(a)*20});
  const aimLimit=a=>{a=Math.atan2(Math.sin(a),Math.cos(a));if(a>0)a=a>Math.PI/2?-Math.PI+0.12:-0.12;return clamp(a,-Math.PI+0.12,-0.12);};   // always upwards
  /* A meteor's outline (the same on every screen): corners at slightly different distances. */
  function shape(m){const r=rng(Math.floor(m.s*1e6)+7),n=m.k==='b'?14:m.k==='x'?8:9;return Array.from({length:n},(_,i)=>[i*Math.PI*2/n,0.78+r()*0.34]);}
  /* Where to aim to meet a moving enemy (used by robots). */
  function lead(from,m,t){let tf=0,p=ePos(m,t);for(let i=0;i<3;i++){tf=Math.hypot(p.x-from.x,p.y-from.y)/C.SHOT.SPEED*1000;p=ePos(m,t+tf);}return Math.atan2(p.y-from.y,p.x-from.x);}

  /* ── Skills: what one press fires. The same on the phone (it draws its shots at once) and on the teacher's computer. ── */
  const angDiff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  // homing: the enemy nearest to where the student aims (within HOME); the bullet leaves along the aim and curves to meet it
  function homeCurve(from,a,t0,ms){
    let best=null,bd=C.SKILL.HOME;
    for(const m of ms){if(m.k==='k'||m.hp<=0||t0<m.t0)continue;const P=ePos(m,t0);if(P.hid||P.y<-20||P.x<0||P.x>W||shieldOf(m,P,t0,ms))continue;
      const d=angDiff(Math.atan2(P.y-from.y,P.x-from.x),a);if(d<bd){bd=d;best=m;}}
    if(!best)return null;
    let P=ePos(best,t0),c=from,dur=0;
    for(let i=0;i<4;i++){const dist=Math.hypot(P.x-from.x,P.y-from.y);c={x:from.x+Math.cos(a)*dist*0.45,y:from.y+Math.sin(a)*dist*0.45};
      dur=(Math.hypot(c.x-from.x,c.y-from.y)+Math.hypot(P.x-c.x,P.y-c.y))/C.SHOT.SPEED*1000;P=ePos(best,t0+dur);}
    return [Math.round(c.x),Math.round(c.y),Math.round(P.x),Math.round(P.y),Math.round(dur)];
  }
  function makeShots(sk,T,a,t0,ms){
    const S=C.SKILL,one=(ang,o={})=>{const f=muzzle(T,ang);return {x:f.x,y:f.y,a:ang,t0,...o};};
    if(sk==='spread')return [-S.SPREAD,0,S.SPREAD].map(d=>one(aimLimit(a+d),{sk:1}));
    if(sk==='laser')return [one(a,{sk:1,lz:1,te:t0+S.LASER})];
    if(sk==='big')return [one(a,{sk:1,bg:1})];
    if(sk==='homing'){const h=homeCurve(muzzle(T,a),a,t0,ms);return [one(a,h?{sk:1,h}:{sk:1})];}
    return [one(a,sk?{sk:1}:{})];
  }
  // the first enemy a bullet touches at time s (an orb lets through the student who took the last one: lk);
  // a third item: the shield drone it bounced off (no hit)
  function touch(b,P,s,ms,lk){
    const br=b.bg?C.SKILL.BIG.R:C.SHOT.R;
    for(const m of ms){if(m.hp<=0||s<m.t0||(m.k==='k'&&b.by===lk))continue;const M=ePos(m,s),r=rOf(m)+br;if(M.hid)continue;
      if((M.x-P.x)**2+(M.y-P.y)**2<=r*r){const q=shieldOf(m,M,s,ms);return q?[m,M,q]:[m,M];}
      if(m.bv==='snake'){const rb=C.BV.snake.BODY+br;for(const B of snakeBody(m,s))if((B.x-P.x)**2+(B.y-P.y)**2<=rb*rb)return [m,B,m];}}
    return null;
  }
  // everything a laser beam crosses at time t
  function beam(b,t,ms,lk){
    const out=[],dx=Math.cos(b.a),dy=Math.sin(b.a);
    for(const m of ms){if(m.hp<=0||t<m.t0||(m.k==='k'&&b.by===lk))continue;const M=ePos(m,t);if(M.hid||offScreen(M)||shieldOf(m,M,t,ms))continue;
      const u=(M.x-b.x)*dx+(M.y-b.y)*dy;if(u<0)continue;
      if(Math.abs((M.x-b.x)*dy-(M.y-b.y)*dx)<=rOf(m)+8)out.push([m,M]);}
    return out;
  }

  /* A wrong answer for a bot (a number that is never an option, or text no answer key accepts). */
  function botValue(q,ok){if(q.type==='fill')return ok?(q.accept||[''])[0]:'\u0000';return ok?q.answer:[0];}

  /* ── The game (runs on the teacher's computer) ── */
  function createGame(opt={}){
    const rnd=opt.rng||Math.random,check=opt.check||(()=>false),clock=opt.now||(()=>Date.now());
    const g={ph:'lobby',paused:'',cd:0,ct:0,len:5,diff:'std',bossPick:'king',bv:'king',test:false,stage:'main',wave:0,qs:[],players:new Map(),kicked:[],seq:0,
      hull:100,ms:[],bs:[],fx:[],made:[],acc:0,last:0,lastGold:-1e9,nextUfo:1e12,nextFleet:1e12,nextShield:1e12,nextThief:1e12,nextSnake:1e12,nextRift:1e12,tingAt:-1e9,fleets:[],id:1,boss:null,bossAt:0,spit:0,spits:0,finisher:'',
      D:C.DIRECTOR.START,dAt:0,hulls:[],hitLog:[],next:'',nextOrb:1e12,lk:'',lastSk:'',
      tally:{right:0,shots:0,hits:0,kills:0,score:0},qStat:[],end:null};
    const here=p=>p.bot||!p.away;
    const active=()=>g.ph==='play';
    function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
    function fx(k,x,y,by='',w=''){g.fx.push({id:g.id++,k,x:Math.round(x),y:Math.round(y),at:g.ct,by,w});}
    const order=()=>[...g.players.values()].sort((a,b)=>a.seq-b.seq);
    g.turret=id=>{const list=order(),i=list.findIndex(p=>p.id===id);return turretAt(Math.max(0,i),list.length);};

    /* Each student gets the questions in their own shuffled order; a wrong one comes back after three others. */
    function ready(p){
      Object.assign(p,{ammo:C.AMMO.START,cd:0,rs:0,rk:-1,gain:0,streak:0,lastShot:-1e9,lastT:-1e9,sk:null,skills:0,aim:-Math.PI/2,shots:0,hits:0,kills:0,
        queue:shuffle(g.qs.map((_,i)=>i)),st:{first:new Map(),fixed:new Set(),right:0,wrong:0},botNext:0,botShot:0});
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
    g.kick=id=>{if(g.players.delete(id))g.kicked.push(id);};
    g.input=m=>{
      if(!m||!m.id)return null;
      if(m.k==='join')return g.join(m.id,m.name,{dev:m.dev,lv:m.lv});
      const p=g.players.get(m.id);if(!p)return null;
      p.seen=clock();p.away=false;
      switch(m.k){
        case 'hi':return p;
        case 'bye':p.seen=0;p.away=true;if(g.ph==='lobby')g.players.delete(p.id);return p;
        case 'ans':return answer(p,m)?p:null;
        // n: the phone numbers its shots, so it knows which ones this computer has seen (its bullet count stays right)
        // one shot, or several bundled: s=[[angle, phone time, shot number], …]
        case 'fire':{const list=Array.isArray(m.s)?m.s.slice(0,24):[[m.a,m.t,m.n]];let ok=false;
          for(const [a,t,n] of list){p.ln=Math.max(p.ln||0,Number(n)||0);if(fire(p,Number(a),Number(t)))ok=true;}
          return ok?p:null;}
      }
      return null;
    };
    /* Students silent for 10 s have left (phones say "hi" every 4 s): gone from the lobby, greyed out in a game. */
    g.sweep=()=>{let changed=false;const t=clock();
      for(const p of [...g.players.values()]){if(p.bot)continue;const away=t-p.seen>C.AWAY;
        if(away&&g.ph==='lobby'){g.players.delete(p.id);changed=true;}else if(away!==p.away){p.away=away;changed=true;}}
      return changed;};

    function answer(p,m){
      if(!active()||p.q<0||Number(m.q)!==p.q||g.ct<p.cd||p.ammo>=C.AMMO.MAX)return false;
      const i=p.q,ok=!!check(g.qs[i],m.v),S=g.qStat[i];S.tries++;if(!ok)S.wrong++;
      if(!p.st.first.has(i)){p.st.first.set(i,ok);S.first++;if(!ok)S.firstWrong++;}
      else if(ok&&p.st.first.get(i)===false)p.st.fixed.add(i);
      p.gain=0;
      if(ok){p.st.right++;g.tally.right++;p.streak++;p.gain=C.AMMO.ANSWER+(p.streak%C.AMMO.STREAK===0?C.AMMO.BONUS:0);
        const before=p.ammo;p.ammo=Math.min(C.AMMO.MAX,p.ammo+p.gain);g.made.push([g.ct,p.ammo-before]);p.queue.push(i);}
      else{p.st.wrong++;p.streak=0;p.cd=g.ct+C.COOL;p.queue.splice(Math.min(3,p.queue.length),0,i);}
      p.q=p.queue.shift();p.rs++;p.rk=ok?1:0;
      return true;
    }
    /* A shot. t is when the phone fired by its own clock (a little behind this computer's): the bullet starts then, so it
       hits what the student saw. The gap between shots is measured on that clock too, so shots bunched up on the way still
       count. With a skill: no bullet used, the skill's own gap, and what makeShots fires. */
    const skillOf=(p,grace=0)=>p.sk&&g.ct<p.sk.t1+grace?p.sk.k:'';
    g.skillOf=skillOf;
    function fire(p,a,t){
      if(!active()||!Number.isFinite(a))return false;
      const sk=skillOf(p,300),cool=sk?C.SKILL.RATE[sk]:C.SHOT.COOL,t0=Number.isFinite(t)?clamp(t,g.ct-C.SHOT.BACK,g.ct):g.ct;
      if((!sk&&p.ammo<=0)||t0-p.lastT<cool-60)return false;
      if(p.stun&&g.ct<p.stun)return false;   // zapped by a lightning meteor
      a=aimLimit(a);
      for(const s of makeShots(sk,g.turret(p.id),a,t0,g.ms)){const b={id:g.id++,by:p.id,te:0,ck:t0,...s};g.bs.push(b);
        if(b.lz){for(const [m,M] of beam(b,t0,g.ms,g.lk)){
          if(m.k==='b'){if(g.ct-(m.lzAt||-1e9)<C.SKILL.BOSS.LZ)continue;m.lzAt=g.ct;damage(m,1,p.id,M,false);}else damage(m,1,p.id,M,false);}}
        else fly(b,g.ct);}
      if(!sk){p.ammo--;p.shots++;g.tally.shots++;}
      p.lastShot=g.ct;p.lastT=t0;p.aim=a;return true;
    }
    /* Move a bullet up to time t in small steps; the first enemy it touches takes a hit (a big shell: 2, and 1 to all near). */
    function fly(b,t){
      while(!b.te&&b.ck<t){
        const s=Math.min(t,b.ck+14);b.ck=s;const P=bPos(b,s);
        if(offScreen(P)||s-b.t0>C.SHOT.LIFE){b.te=s;break;}
        const wb=g.boss;if(wb&&wb.bv==='whale'&&wb.hp>0&&g.ms.includes(wb)){const W=whaleAt(wb,s);
          if(W.open&&Math.hypot(P.x-W.mx,P.y-W.my)<C.BV.whale.GULP){b.te=s;b.gulp=1;wb.gulp=(wb.gulp||0)+1;if(g.ct-(wb.gfx||0)>250){wb.gfx=g.ct;fx('gulp',W.mx,W.my);}break;}}
        const h=touch(b,P,s,g.ms,g.lk);if(!h)continue;
        const [m,M,q]=h;b.te=s;
        if(q){if(g.ct-g.tingAt>120){g.tingAt=g.ct;fx('ting',P.x,P.y,b.by);}break;}   // bounced off a shield (one spark at a time is enough)
        b.hit=m.id;
        if(b.bg){damage(m,m.k==='b'?C.SKILL.BOSS.BIG:C.SKILL.BIG.DMG,b.by,M,false);splash(P,m,b.by);}else damage(m,1,b.by,M,!b.sk,b.sk);
      }
    }
    function splash(P,hit,by){fx('nova',P.x,P.y,by);
      for(const e of [...g.ms]){if(e===hit||e.k==='k')continue;const Q=ePos(e,g.ct);if(Q.hid||shieldOf(e,Q,g.ct,g.ms))continue;if(Math.hypot(Q.x-P.x,Q.y-P.y)<=C.SKILL.BIG.SPLASH+C.KIND[e.k].r)damage(e,1,by,Q,false,1);}}
    const hitsLastMinute=()=>{while(g.hitLog.length&&g.hitLog[0]<=g.ct-60000)g.hitLog.shift();return g.hitLog.length;};
    /* n hits on an enemy (a bullet, or a bomb meteor's blast). */
    function damage(m,n,by,M,bullet,skill){
      if(!g.ms.includes(m)||m.hp<=0)return;
      if(skill&&m.k==='b'){bossHit(m,n,M);m.sacc=(m.sacc||0)+n*C.SKILL.BOSS.K;n=Math.floor(m.sacc+1e-9);m.sacc-=n;if(!n){fx('hit',M.x,M.y,by,m.k);return;}}
      else if(m.k==='b')bossHit(m,n,M);   // (hits still count to stop a charge / punish the eye; only the damage is cut)
      const p=g.players.get(by);
      if(bullet){g.tally.hits++;if(p)p.hits++;g.hitLog.push(g.ct);}
      m.hp-=n;
      if(m.k==='b'&&m.bv==='rift'&&m.hp>0){const q0=clamp(Math.floor((1-(m.hp+n)/m.max)*4),0,3),q1=clamp(Math.floor((1-m.hp/m.max)*4),0,3);
        if(q1!==q0){m.jt=Math.round(g.ct);const P=riftSpot(m,q1);fx('bjump',M.x,M.y,by,P.x+','+P.y);}}
      if(m.hp>0){if(m.k==='r'&&!m.rt)enrage(m);fx('hit',M.x,M.y,by,m.k);if(m.k==='h'&&!m.w&&m.hp<=m.max/2)warp(m,by);return;}
      // a skill orb: its skill goes to whoever broke it, at once
      if(m.k==='k'){g.ms.splice(g.ms.indexOf(m),1);if(p){p.sk={k:m.sk,t1:g.ct+C.SKILL.T};p.skills=(p.skills||0)+1;}fx('skill',M.x,M.y,by,m.sk);return;}
      g.tally.kills++;g.tally.score+=C.KIND[m.k].pts;if(p)p.kills++;
      g.ms.splice(g.ms.indexOf(m),1);fx('boom',M.x,M.y,by,m.k);
      if(m.k==='l')for(const dx of [-60,60])spawn('f',{x:M.x,y:M.y},M.x+dx*3);
      if(m.k==='p')for(const dx of [-1,0,1])spawn('f',{x:M.x,y:M.y},M.x+dx*220);
      if(m.k==='g'){for(const q of g.players.values())q.ammo=Math.min(C.AMMO.MAX,(q.ammo||0)+C.AMMO.GOLD);fx('gold',M.x,M.y,by);}
      if(m.k==='x')blast(M,by);
      if(m.k==='i')freeze(M,by);
      if(m.k==='z')chain(M,by);
      if(m.k==='v'&&m.vs!=='s'){const n=m.vs==='m'?C.BV.rift.MINI.M.AMMO:C.RIFT.AMMO;for(const q of g.players.values())q.ammo=Math.min(C.AMMO.MAX,(q.ammo||0)+n);fx('riftok',M.x,M.y,by,String(n));}
      if(m.k==='u'){fx('aliens',M.x,M.y,by);for(const d of [-1,1])spawn('e',{x:M.x+d*16,y:M.y+8},M.x+d*(90+rnd()*140));}
      if(m.k==='b'){g.finisher=by;finish('win');}
    }
    // A rage meteor hit once: it glows and rushes at the ring.
    // A black hole meteor at half: it vanishes and comes out somewhere lower in the sky (closer to the base), rushing on.
    function warp(m,by){const t=frz(m,g.ct),P=mPos(m,g.ct),Y=C.WARP.Y,T=C.WARP.T,nx=Math.round(220+rnd()*760),ny=Math.round(Y[0]+rnd()*(Y[1]-Y[0])),x1=Math.round(clamp(nx+(rnd()-0.5)*300,150,1050));
      m.w={t,ox1:m.x1,oy1:m.y1,ot1:m.t1,nx,ny};m.x1=x1;m.y1=Math.round(ringY(x1));m.t1=t+C.WARP.GAP+T[0]+rnd()*(T[1]-T[0]);fx('warp',P.x,P.y,by,nx+','+ny);}
    g.warp=warp;
    function enrage(m){const t=frz(m,g.ct);m.to=m.t1;m.rk=clamp((t-m.t0)/Math.max(1,m.to-m.t0),0,1);m.rt=t;m.t1=t+(m.to-t)*C.RAGE;const P=mPos(m,g.ct);fx('rage',P.x,P.y);}
    // An ice meteor broken: everything near it stops for ICE.T (a second freeze just makes it longer).
    function freeze(M,by){const t=Math.round(g.ct),out=[];
      for(const e of g.ms){if(NOFREEZE[e.k]||e.hp<=0||t<e.t0)continue;const P=ePos(e,t);if(P.hid)continue;
        if(Math.hypot(P.x-M.x,P.y-M.y)>C.ICE.R+C.KIND[e.k].r)continue;
        e.fz=e.fz||[];const last=e.fz[e.fz.length-1];if(last&&last[1]>t)last[1]=t+C.ICE.T;else e.fz.push([t,t+C.ICE.T]);if(e.fz.length>4)e.fz.splice(0,e.fz.length-4);out.push(e.id);}
      fx('ice',M.x,M.y,by,String(out.length));}
    // A lightning meteor broken: the lightning jumps from enemy to enemy (nearest first), 1 hit each.
    function chain(M,by){const pts=[],done=new Set();let from=M;
      for(let i=0;i<C.ZAP.CHAIN;i++){let best=null,bd=C.ZAP.REACH,bp=null;
        for(const e of g.ms){if(done.has(e)||e.k==='k'||e.hp<=0||g.ct<e.t0)continue;const P=ePos(e,g.ct);if(P.hid||offScreen(P)||shieldOf(e,P,g.ct,g.ms))continue;
          const d=Math.hypot(P.x-from.x,P.y-from.y);if(d<bd){bd=d;best=e;bp=P;}}
        if(!best)break;done.add(best);pts.push(Math.round(bp.x)+','+Math.round(bp.y));from=bp;damage(best,1,by,bp,false);}
      fx('chain',M.x,M.y,by,pts.join(';'));}
    // A lightning meteor reaching the ring: the turrets nearest it can't fire for a moment.
    function shock(x){const list=order().filter(here).map(p=>({p,d:Math.abs(g.turret(p.id).x-x)})).sort((a,b)=>a.d-b.d).slice(0,C.ZAP.NEAR);
      for(const {p} of list)p.stun=g.ct+C.ZAP.STUN;fx('shock',x,ringY(x),'',list.map(o=>o.p.id).join(','));}
    // A space rift opening (nobody broke it in time): special meteors pour out of it, one after another.
    function riftOpen(m){const R=C.RIFT,n=clamp(R.N[0]+Math.round(crew()/8),R.N[0],R.N[1]);
      for(let i=0;i<n;i++){const k=R.KINDS[Math.floor(rnd()*R.KINDS.length)],e=spawn(k,{x:m.x0+(rnd()-0.5)*50,y:m.y0+(rnd()-0.5)*20},150+rnd()*900),d=i*260;
        e.t1=Math.round(g.ct+d+(e.t1-e.t0)*1.5);e.t0=Math.round(g.ct+d);g.acc-=2*(C.COST[k]||2);}
      fx('riftopen',m.x0,m.y0,'',String(n));}
    // the giant rift's small and medium rifts
    function miniRift(vs,B){const V=C.BV.rift.MINI[vs==='s'?'S':'M'],t=Math.round(g.ct);let x0=600,y0=200;
      for(let i=0;i<12;i++){x0=Math.round(120+rnd()*960);y0=Math.round(110+rnd()*220);if(Math.hypot(x0-B.x,(y0-B.y)*1.6)>260&&!g.ms.some(o=>o.k==='v'&&Math.hypot(o.x0-x0,o.y0-y0)<120))break;}
      const hp=vs==='s'?V.HP:clamp(Math.round(crew()*V.HP),2,8);
      const m={id:g.id++,k:'v',vs,x0,y0,x1:x0,y1:y0,t0:t,t1:t+V.T,s:rnd(),hp,max:hp,sp:t+1200};g.ms.push(m);fx('minirift',x0,y0,'',vs);return m;}
    g.miniRift=miniRift;
    function miniOut(m,P,d){const k=C.RIFT.KINDS[Math.floor(rnd()*C.RIFT.KINDS.length)],s=spawn(k,{x:P.x+(rnd()-0.5)*30,y:P.y+10},150+rnd()*900);
      s.t1=Math.round(g.ct+d+(s.t1-s.t0)*1.4);s.t0=Math.round(g.ct+d);return s;}
    function miniOpen(m){const P=vPos(m,g.ct),n=m.vs==='s'?1:2;for(let i=0;i<n;i++)miniOut(m,P,i*250);fx('minipop',P.x,P.y,'',String(n));}
    // A bomb meteor's blast: two hits to everything near it (other bomb meteors go off too).
    function blast(M,by){fx('blast',M.x,M.y,by);
      for(const e of [...g.ms]){if(e.k==='k')continue;const P=ePos(e,g.ct);if(P.hid||shieldOf(e,P,g.ct,g.ms))continue;if(Math.hypot(P.x-M.x,P.y-M.y)<=C.BLAST.R+C.KIND[e.k].r)damage(e,C.BLAST.DMG,by,P,false);}}

    /* ── The other bosses ── */
    const need=f=>clamp(Math.round(crew()*f),2,14);
    // hits during the mothership's charge or while the eye is open count towards stopping its attack
    function bossHit(m,n,M){
      if(m.bv==='mother'&&m.cg&&g.ct<m.cg[0]+C.BV.mother.CH){m.cg[2]+=n;if(m.cg[2]>=m.cg[1]){fx('bstop',M.x,M.y);m.cg=0;}}
      if(m.bv==='eye'){const c=Math.floor((g.ct-m.t0)/bossCyc());if(!m.og||m.og[0]!==c)m.og=[c,0,need(C.BV.eye.NEED)];m.og[1]+=n;}
    }
    function bossTick(m,t){
      const V=C.BV[m.bv],e=t-m.t0,P=ePos(m,t);
      if(m.bv==='rift'){
        if(e>1500&&t-g.spit>=V.SPIT){g.spit=t;const k=C.RIFT.KINDS[Math.floor(rnd()*C.RIFT.KINDS.length)],s=spawn(k,{x:P.x+(rnd()-0.5)*60,y:P.y+30},150+rnd()*900);s.t1=s.t0+(s.t1-s.t0)*1.35;}
        const i=Math.floor(e/V.BURST);if(i>(m.bi||0)){m.bi=i;const n=clamp(V.BN[0]+Math.round(crew()/6),V.BN[0],V.BN[1]);
          for(let j=0;j<n;j++){const k=C.RIFT.KINDS[Math.floor(rnd()*C.RIFT.KINDS.length)],s=spawn(k,{x:P.x+(rnd()-0.5)*80,y:P.y+(rnd()-0.5)*30},120+rnd()*960),d=j*220;
            s.t1=Math.round(t+d+(s.t1-s.t0)*1.5);s.t0=Math.round(t+d);}
          fx('riftopen',P.x,P.y,'',String(n));
          const M=V.MINI.M,open=g.ms.filter(o=>o.k==='v'&&o.vs==='m').length;for(let j=0;j<Math.min(M.MAX-open,crew()>=12?M.N[1]:M.N[0]);j++)miniRift('m',P);}
        // (a small class gets them less often: robot games with 3–6 students lost most of the time at the full rate)
        const S=V.MINI.S,few=clamp(crew()/V.MINI.FULL,V.MINI.LOW,1),smax=Math.min(S.MAX,1+Math.floor(crew()/V.MINI.PER));
        if(e>=S.FIRST&&t-(m.mr||0)>=S.EVERY/few&&g.ms.filter(o=>o.k==='v'&&o.vs==='s').length<smax){m.mr=t;miniRift('s',P);}
        for(const o of g.ms)if(o.k==='v'&&o.vs==='m'&&t>=o.sp){o.sp=t+V.MINI.M.SPIT/few;miniOut(o,vPos(o,t),0);fx('mspit',o.x0,o.y0);}
        return;}
      if(m.bv==='mother'){
        if(e>2500&&t-(m.mt||0)>=V.MISSILE){m.mt=t;const list=order(),tx=list.length?turretAt(Math.floor(rnd()*list.length),list.length).x:200+rnd()*800;
          for(const d of [-1,1])if(rnd()<0.6)spawn('w',{x:P.x+d*95,y:P.y+30},tx+(rnd()-0.5)*160);fx('missile',P.x,P.y);}
        if(e>4000&&t-(m.ut||0)>=V.MINI){m.ut=t;for(let i=0;i<V.MINIS+(crew()>=15?1:0);i++)spawn('y',{x:P.x+(i-0.5)*70,y:P.y+40},150+rnd()*900);fx('minis',P.x,P.y);}
        if(m.cg&&t>=m.cg[0]+V.CH){const tx=m.cg[3];m.cg=0;hurt(V.DMG,tx);fx('laser',P.x,P.y+40,'',String(tx));}
        if(!m.cg&&e>3000&&t-g.spit>=V.LASER){g.spit=t;const list=order();const tx=list.length?Math.round(turretAt(Math.floor(rnd()*list.length),list.length).x):600;
          m.cg=[Math.round(t),need(V.NEED),0,tx];fx('charge',P.x,P.y,'',String(tx));}
        return;}
      if(m.bv==='eye'){
        const c=bossCyc(),i=Math.floor(e/c),ph=e-i*c;
        if(m.ew&&t>=m.ew[0]){hurt(V.DMG,m.ew[1]);m.ew=0;}   // its shockwave reaches the base
        // it just shut: was it hit enough while open?
        if(e>=1500&&ph>=V.OPEN&&(m.di??-1)<i){m.di=i;const got=m.og&&m.og[0]===i?m.og[1]:0;
          if(got<need(V.NEED)){const tx=eyeTarget(m,i);m.ew=[t+V.WAVE,tx];fx('ewave',P.x,P.y,'',String(tx));}else fx('bstop',P.x,P.y);
          if(crew()>=V.HOLES.FEW||i%2===0){const Hh=V.HOLES;for(let j=0;j<Hh.N+(crew()>=Hh.BIG?1:0);j++){const h=spawn('h',{x:P.x+(j%2?40:-40),y:P.y+20});h.hp=h.max=Hh.HP;h.dm=Hh.DMG;h.t1=Math.round(h.t0+(h.t1-h.t0)*Hh.SPEED);}}
          const O=V.ORB,hp=clamp(Math.round(crew()*O.HP),2,6);
          for(let j=0;j<O.N+(crew()>=8?1:0);j++){const side=j%2?1:-1,ox=clamp(P.x+side*(150+Math.floor(j/2)*80),70,1130),oy=clamp(P.y+30+(rnd()-0.5)*60,110,330);
            const c=spawn('c',{x:ox,y:oy},ox);Object.assign(c,{x1:ox,y1:oy,t1:Math.round(t+O.T+j*400),hp,max:hp,tx:Math.round(150+rnd()*900)});}}
        return;}
      if(m.bv==='snake'){
        if(e>2500&&t-g.spit>=V.SPIT){g.spit=t;const body=snakeBody(m,t),T=body[body.length-1]||P;for(const k of (rnd()<0.5?['s','s']:['p']))spawn(k,{x:T.x+(rnd()-0.5)*40,y:T.y+20});fx('tail',T.x,T.y);}
        return;}
      if(m.bv==='whale'){
        const F=V.FISH,ring=g.ms.filter(f=>f.k==='j'&&!f.dv),most=F.N+(crew()>=15?2:crew()>=8?1:0);
        const fish=oa=>{const f=spawn('j',{x:P.x,y:P.y},600);Object.assign(f,{t0:Math.round(t),t1:1e12,bt0:Math.round(m.t0),bt1:Math.round(m.t1),bs:m.s,oa:Math.round(oa*1000)/1000,dv:0});return f;};
        if(e>2500&&!m.fi){m.fi=1;for(let j=0;j<most;j++)fish(j*TAU/most+rnd()*0.3);g.nextFish=t+F.REFILL;g.nextDive=t+F.DIVE*0.8;fx('fish',P.x,P.y,'',String(most));}
        if(m.fi&&t>=g.nextFish){g.nextFish=t+F.REFILL;const n=Math.min(most-ring.length,most-ring.length>=3?2:1);
          for(let j=0;j<n;j++)fish(rnd()*TAU);if(n>0)fx('fish',P.x,P.y,'',String(n));}
        if(m.fi&&t>=g.nextDive&&ring.length){g.nextDive=t+F.DIVE*(0.85+rnd()*0.3);const n=Math.min(ring.length,crew()>=15?2:rnd()<0.35?2:1),list=order();
          for(let j=0;j<n;j++){const f=ring.splice(Math.floor(rnd()*ring.length),1)[0],tx=list.length?turretAt(Math.floor(rnd()*list.length),list.length).x:200+rnd()*800;
            f.dv=Math.round(t+F.WARN);f.t1=f.dv+F.T;f.x1=Math.round(clamp(tx+(rnd()-0.5)*60,110,1090));f.y1=Math.round(ringY(f.x1));const Q=jPos(f,t);fx('dive',Math.round(Q.x),Math.round(Q.y),'',String(f.x1));}}
        if(e>3000&&t-g.spit>=V.GOLD){g.spit=t;for(const d of [-1,1])spawn('g',{x:P.x-P.dir*40+d*30,y:P.y-30},P.x+d*(150+rnd()*250));fx('spout',P.x-P.dir*30,P.y-50);}   // two golden meteors at a time (2026-12-08 the teacher)
        const i=Math.floor(e/V.MOUTH);if(!P.open&&(m.mi??0)<i&&m.gulp){const n=Math.min(7,Math.ceil(m.gulp/2));
          for(let j=0;j<n;j++)spawn(rnd()<0.5?'m':'s',{x:P.mx,y:P.my},150+rnd()*900);fx('spit',P.mx,P.my,'',String(n));m.gulp=0;}
        if(!P.open)m.mi=i;
        return;}
    }

    /* ── The director ── rate() — bullets earned in the last minute — is a number for the teacher and the tests. */
    function rate(){
      const t=g.ct,w=60000;while(g.made.length&&g.made[0][0]<=t-w)g.made.shift();
      let n=0;for(const p of g.players.values())if(here(p))n++;
      let b=0;for(const m of g.made)b+=m[1];
      return Math.max(3,b+Math.max(1,n)*3*(1-Math.min(1,t/w)));
    }
    g.rate=rate;
    const crew=()=>{let n=0;for(const p of g.players.values())if(here(p))n++;return Math.max(1,n);};
    const bigHp=()=>clamp(Math.round(crew()*0.5),6,20);
    // A meteor (from the top or a side, or from a point: a piece of a broken one, an alien's bomb). x1: where it lands.
    function spawn(k,from,x1){
      const K=C.KIND[k],s=rnd();let x0,y0;x1=clamp(x1??150+rnd()*900,110,1090);
      if(from){x0=from.x;y0=from.y;}
      else if(k!=='b'&&rnd()<0.25){const left=rnd()<0.5;x0=left?-50:W+50;y0=40+rnd()*220;}
      else{x0=80+rnd()*(W-160);y0=-60;}
      if(k==='b'){x0=600;y0=-130;x1=600;}
      if(k==='d')x1=clamp(x0,60,1140);
      let T=k==='d'?Math.max(800,(ringY(x1)-y0)/C.FLEET.BOMB*1000):K.T[0]+rnd()*(K.T[1]-K.T[0]);if(g.ct<C.WARM&&k==='s')T*=1.3;
      // the Meteor King: about what this class hit in the last minute (answering pace and aim both count), plus a few each
      const hp=k==='l'?bigHp():k==='b'?clamp(Math.round(((g.test?crew()*C.TEST.HITS:hitsLastMinute())*C.BOSS.RATE+crew()*C.BOSS.PER)*(C.BOSS.DIFF[g.diff]||C.BOSS.DIFF.std)*(C.BV[g.bv]||C.BV.king).hp*(crew()>=20&&(C.BV[g.bv]||{}).BIG||1)),12,600):K.hp;
      const m={id:g.id++,k,x0,y0,x1,y1:ringY(x1),t0:g.ct,t1:g.ct+T,s,hp,max:hp};if(k==='b'){m.bv=g.bv;m.jt=0;m.cg=0;m.og=0;m.s=Math.round(m.s*1000)/1000;}
      g.ms.push(m);if(k!=='f'&&k!=='d')g.last=g.ct;if(k==='g')g.lastGold=g.ct;return m;
    }
    g.spawn=spawn;
    function ufo(){
      const left=rnd()<0.5,n=C.UFO.STOPS,st=[],list=order();let x=left?60:1140;
      for(let i=0;i<n;i++){x=clamp(x+(left?1:-1)*(200+rnd()*180),140,1060);
        const tx=list.length?turretAt(Math.floor(rnd()*list.length),list.length).x:200+rnd()*800;st.push([Math.round(x),Math.round(90+rnd()*190),Math.round(tx)]);}
      const m={id:g.id++,k:'u',x0:left?-60:W+60,y0:Math.round(110+rnd()*80),x1:left?W+60:-60,y1:Math.round(80+rnd()*120),t0:g.ct,t1:g.ct+n*(C.UFO.TRAVEL+C.UFO.HOVER)+C.UFO.TRAVEL,
        s:rnd(),hp:C.KIND.u.hp,max:C.KIND.u.hp,st,nf:0};
      g.ms.push(m);g.nextUfo=g.ct+C.UFO.EVERY[Math.max(1,g.wave-1)]*slowness();fx('ufo',m.x0,m.y0);return m;
    }
    g.ufo=ufo;
    function fleet(){
      // its size follows the class: more students and a class doing well → a bigger fleet
      const F=C.FLEET,n=clamp(Math.round((2+crew()/4)*clamp(g.D/C.DIRECTOR.START,0.6,1.3)),3,10),cols=Math.min(5,n),id=g.id++,gx=600+(rnd()-0.5)*160,gy=-30;
      for(let i=0;i<n;i++){const col=i%cols,row=Math.floor(i/cols),inRow=Math.min(cols,n-row*cols),ox=(col-(inRow-1)/2)*84,oy=-row*68;
        const reach=Math.max(5000,(ringY(gx+ox)-(gy+oy))/F.DOWN*1000);
        g.ms.push({id:g.id++,k:'a',fl:id,gx,gy,ga:F.SWAY,gw:F.PERIOD,gv:F.DOWN,ox,oy,x0:gx+ox,y0:gy+oy,x1:gx+ox,y1:ringY(gx+ox),t0:g.ct,t1:g.ct+reach+30000,s:rnd(),hp:C.KIND.a.hp,max:C.KIND.a.hp});}
      g.fleets.push({id,next:g.ct+F.DROP});g.nextFleet=g.ct+F.EVERY*slowness();fx('fleet',gx,0);
    }
    g.fleet=fleet;
    // a skill orb drifts across the sky from one side to the other (a different skill from the last one)
    function orb(sk){
      const left=rnd()<0.5,y0=Math.round(90+rnd()*170),T=C.SKILL.CROSS[0]+rnd()*(C.SKILL.CROSS[1]-C.SKILL.CROSS[0]);
      if(!sk){const opts=C.SKILLS.filter(s=>s!==g.lastSk);sk=opts[Math.floor(rnd()*opts.length)];}
      g.lastSk=sk;
      const m={id:g.id++,k:'k',x0:left?-40:W+40,y0,x1:left?W+40:-40,y1:Math.round(clamp(y0+(rnd()-0.5)*140,80,300)),t0:g.ct,t1:g.ct+T,s:rnd(),hp:1,max:1,sk};
      g.ms.push(m);fx('orb',left?20:W-20,y0,'',sk);return m;
    }
    g.orb=orb;
    // a space snake: its segments follow one way, each GAP px behind the one in front
    function snake(n){
      const S=C.SNAKE,sn=g.id++,x0=Math.round(160+rnd()*880),x1=Math.round(clamp(x0+(rnd()-0.5)*500,150,1050)),y0=-40,y1=Math.round(ringY(x1)),
        T=S.T[0]+rnd()*(S.T[1]-S.T[0]),s=rnd(),lag=S.GAP/(Math.hypot(x1-x0,y1-y0)/T);
      n=n||clamp(S.N[0]+Math.round(crew()/8)+Math.floor(rnd()*2),S.N[0],S.N[1]);const out=[];   // a longer snake for a bigger class
      for(let i=0;i<n;i++){const m={id:g.id++,k:'n',sn,i,x0,y0,x1,y1,t0:Math.round(g.ct+i*lag),t1:Math.round(g.ct+T+i*lag),s,hp:1,max:1};g.ms.push(m);out.push(m);}
      g.acc-=n;   // (it takes the place of that many hits' worth of meteors: the class's load stays the same)
      g.last=g.ct;g.nextSnake=g.ct+Math.max(S.MIN,S.EVERY*slowness());fx('snake',x0,20);return out;
    }
    g.snake=snake;
    // a shield drone: hovers somewhere in the upper sky, swaying
    function drone(){
      const S=C.SHIELD,left=rnd()<0.5,hp=clamp(Math.round(2+crew()/6),3,7);
      const m={id:g.id++,k:'q',x0:left?-50:W+50,y0:Math.round(80+rnd()*80),x1:left?W+50:-50,y1:Math.round(60+rnd()*80),cx:Math.round(300+rnd()*600),cy:Math.round(150+rnd()*110),
        t0:g.ct,t1:g.ct+S.IN+S.STAY+S.OUT,s:rnd(),hp,max:hp};
      g.acc-=hp;   // (like the snake: in place of that many hits' worth of meteors)
      g.ms.push(m);g.nextShield=g.ct+(S.IN+S.STAY+S.OUT)+S.EVERY*slowness();fx('shield',m.x0<0?20:W-20,m.y0);return m;
    }
    g.drone=drone;
    // a thief UFO: goes for a student who has bullets (anyone if nobody has)
    function thief(who){
      const S=C.THIEF,list=order().filter(here),rich=list.filter(p=>(p.ammo||0)>=2),pool=rich.length?rich:list;if(!pool.length)return null;
      const p=who?g.players.get(who):pool[Math.floor(rnd()*pool.length)];if(!p)return null;
      const T=g.turret(p.id),left=rnd()<0.5,hx=Math.round(clamp(T.x,110,1090)),hy=Math.round(S.Y[0]+rnd()*(S.Y[1]-S.Y[0]));
      const m={id:g.id++,k:'t',tg:p.id,tx:Math.round(T.x),ty:Math.round(T.y),hx,hy,x0:left?-60:W+60,y0:Math.round(120+rnd()*100),x1:left?W+60:-60,y1:-70,
        t0:g.ct,t1:g.ct+S.IN+S.LOCK+S.OUT,s:rnd(),hp:C.KIND.t.hp,max:C.KIND.t.hp,done:0};
      g.acc-=C.KIND.t.hp+1;
      g.ms.push(m);g.nextThief=g.ct+Math.max(S.MIN,S.EVERY*slowness());fx('thief',hx,hy,p.id);return m;
    }
    g.thief=thief;
    // a space rift: opens in the upper sky; the class has RIFT.T to break it
    function rift(){const R=C.RIFT,hp=clamp(Math.round(crew()*0.4),5,14),x0=Math.round(300+rnd()*600),y0=Math.round(R.Y[0]+rnd()*(R.Y[1]-R.Y[0]));
      const m={id:g.id++,k:'v',x0,y0,x1:x0,y1:y0,t0:Math.round(g.ct),t1:Math.round(g.ct+R.T),s:rnd(),hp,max:hp};
      g.acc-=Math.round(hp/2);g.ms.push(m);g.nextRift=g.ct+Math.max(R.MIN,R.EVERY*slowness());fx('rift',x0,y0);return m;}
    g.rift=rift;
    // a struggling class (low D) gets UFOs, fleets and bombs less often; a strong one more often (0.7–2.5 times the gap)
    const hard=()=>C.DIFF[g.diff]||1;
    const slowness=()=>clamp(C.DIRECTOR.START/g.D,0.7,3)/hard();
    function pick(mix){let sum=0;for(const v of Object.values(mix))sum+=v;let r=rnd()*sum;for(const [k,v] of Object.entries(mix)){r-=v;if(r<=0)return k;}return 's';}
    function director(dt){
      const t=g.ct;if(g.stage!=='main')return;
      const n=g.ms.filter(m=>m.k!=='k').length;   // (a skill orb is not an enemy)
      if(t<C.WARM){if(n<3&&t-g.last>3000)spawn('s');return;}
      const wi=waveInfo(t,g.len);if(wi.calm)return;   // the quiet seconds before the next wave
      if(t-g.dAt>=5000){g.dAt=t;g.hulls.push(g.hull);if(g.hulls.length>5)g.hulls.shift();
        let sum=0,k=0;for(const p of g.players.values())if(here(p)){sum+=p.ammo||0;k++;}
        const avg=k?sum/k:0,loss=g.hulls[0]-g.hull,D=C.DIRECTOR,M=C.AMMO.MAX;
        g.D*=loss>D.HURT?D.EASE:loss>D.OK?D.LESS:avg>M*0.45?D.MORE:loss<1?D.CALM:avg>M*0.28?D.LITTLE:1;
        g.D=clamp(g.D,D.MIN,D.MAX);}
      g.acc=Math.min(g.acc+crew()*g.D*hard()*(0.6+0.8*wi.k)*dt/60000,30);   // each wave builds up: 0.6 → 1.4
      // UFOs (from wave 2) and the alien fleet (wave 3) come on their own clocks
      const w=g.wave-1;
      if(C.UFO.MAX[w]&&g.ms.filter(m=>m.k==='u').length<C.UFO.MAX[w]&&t>=g.nextUfo)ufo();
      if(g.wave>=3&&!g.fleets.length&&t>=g.nextFleet)fleet();
      // the space snake and the thief UFO (from wave 2) and the shield drone (wave 3), one of each at a time
      if(g.wave>=2&&t>=g.nextSnake&&!g.ms.some(m=>m.k==='n'))snake();
      if(g.wave>=2&&t>=g.nextThief&&!g.ms.some(m=>m.k==='t'))thief();
      if(g.wave>=3&&t>=g.nextShield&&!g.ms.some(m=>m.k==='q'))drone();
      if(g.wave>=2&&t>=g.nextRift&&!g.ms.some(m=>m.k==='v'))rift();
      // never an empty sky: below the floor a small one comes anyway (borrowed from what comes next); a struggling class gets a lower floor
      const floor=Math.round((C.FLOOR+crew()/3)*clamp(g.D/C.DIRECTOR.START,0.5,1.2)*hard());
      // (the same mix as the wave, so the special ones keep coming; these drift slower)
      // (short of budget: still a mix, from the cheap ones — rage and bomb meteors take 2 hits like a golden one)
      if(n<floor&&t-g.last>=C.FLOOR_GAP&&g.acc>-6){let k=pick(g.acc<0?(g.wave>=3?{s:5,r:2,x:2,o:2,g:1}:g.wave>=2?{s:5,r:2,x:2,g:1}:{s:6,g:1}):C.MIX[Math.max(0,w)]);if(k==='l')k='m';if(k==='g'&&t-g.lastGold<C.GOLD_GAP)k='s';
        g.acc-=C.COST[k];const m=spawn(k);m.t1=m.t0+(m.t1-m.t0)*1.6;return;}
      if(t-g.last<C.GAP||n>=C.MAXM+Math.floor(crew()/3))return;
      if(!g.next){g.next=pick(C.MIX[Math.max(0,w)]);if(g.next==='g'&&t-g.lastGold<C.GOLD_GAP)g.next='s';}
      const cost=g.next==='l'?bigHp():C.COST[g.next];
      if(g.acc<cost)return;
      g.acc-=cost;spawn(g.next);g.next='';
    }

    /* ── Phases ── */
    g.start=()=>{
      if(!g.qs.length)return false;
      Object.assign(g,{ct:0,stage:'main',wave:0,hull:100,ms:[],bs:[],fx:[],made:[],acc:0,last:-1e9,lastGold:-1e9,nextUfo:1e12,nextFleet:1e12,fleets:[],next:'',
        boss:null,bossAt:0,spit:0,spits:0,kingFleets:0,finisher:'',end:null,nextShield:1e12,nextThief:1e12,nextSnake:1e12,nextRift:1e12,tingAt:-1e9,D:C.DIRECTOR.START,dAt:0,hulls:[],hitLog:[],nextOrb:C.WARM+C.SKILL.FIRST,lk:'',lastSk:'',
        tally:{right:0,shots:0,hits:0,kills:0,score:0},qStat:g.qs.map(()=>({first:0,firstWrong:0,tries:0,wrong:0}))});
      for(const p of [...g.players.values()]){if(!here(p)){g.players.delete(p.id);continue;}ready(p);}
      g.bv=C.BV[g.bossPick]?g.bossPick:C.BOSSES[Math.floor(rnd()*C.BOSSES.length)];
      if(g.test){g.stage='warn';g.bossAt=C.TEST.IN-C.BOSS.WARN;g.nextOrb=6000;for(const p of g.players.values())p.ammo=C.AMMO.MAX;}
      g.ph='count';g.cd=C.COUNT;return true;
    };
    function finish(outcome){
      const stars=outcome==='win'?(g.hull>=60?3:g.hull>=25?2:1):0;
      const players=order().map(p=>{
        let firstOk=0;const still=[];for(const [i,ok] of p.st?.first||[]){if(ok)firstOk++;else if(!p.st.fixed.has(i))still.push(i);}
        return {id:p.id,name:p.name,col:p.col,bot:p.bot,lv:p.lv,firstOk,firstN:p.st?.first.size||0,right:p.st?.right||0,wrong:p.st?.wrong||0,fixed:p.st?.fixed.size||0,still,
          shots:p.shots||0,hits:p.hits||0,kills:p.kills||0};
      });
      const top=[...players].sort((a,b)=>b.hits-a.hits);top.forEach((p,i)=>{const o=top[i-1];p.rank=o&&o.hits===p.hits?o.rank:i+1;});
      const hard=g.qStat.map((s,i)=>({i,text:g.qs[i]?.text||'',wrong:s.firstWrong,n:s.first,tries:s.tries}))
        .filter(x=>x.wrong>0).sort((a,b)=>b.wrong-a.wrong||b.wrong/b.n-a.wrong/a.n).slice(0,3);
      const boss=g.boss?g.boss.hp/g.boss.max:1;   // how much of the Meteor King was left (0 when it was broken)
      g.end={outcome,stars,hull:Math.round(g.hull),tally:{...g.tally},players,hard,finisher:g.finisher,bossLeft:Math.round(Math.max(0,boss)*100),bv:g.bv,test:g.test,wave:g.wave,len:g.ct};
      g.ph='end';g.ms=[];
    }
    g.finish=finish;
    g.stop=()=>{if(g.ph==='pause')g.ph=g.paused;if(g.ph==='lobby'||g.ph==='end')return;finish('stop');};
    g.toLobby=()=>{g.ph='lobby';g.ms=[];g.bs=[];g.fx=[];g.end=null;for(const p of [...g.players.values()])if(!here(p))g.players.delete(p.id);};
    g.pause=()=>{if(g.ph==='play'||g.ph==='count'){g.paused=g.ph;g.ph='pause';}};
    g.resume=()=>{if(g.ph==='pause')g.ph=g.paused;};
    const hurt=(dmg,x)=>{g.hull=Math.max(0,g.hull-dmg);fx('ring',x,ringY(x),'',String(dmg));};

    g.tick=dt=>{
      if(g.ph==='count'){g.cd-=dt;if(g.cd<=0){g.cd=0;g.ph='play';}return;}
      if(!active())return;
      g.ct+=dt;const t=g.ct;
      for(const b of g.bs)fly(b,t);
      if(g.ph!=='play')return;   // the Meteor King was broken by a bullet
      for(const m of [...g.ms]){
        if(!g.ms.includes(m))continue;
        if(m.k==='u'){   // a UFO fires at the end of each stop, then leaves
          while(m.nf<m.st.length&&t>=fireAt(m,m.nf)){const P=uState(m,fireAt(m,m.nf)),tx=m.st[m.nf][2];m.nf++;hurt(C.UFO.DMG,tx);fx('laser',P.x,P.y,'',String(tx));}
          if(t>=m.t1)g.ms.splice(g.ms.indexOf(m),1);continue;}
        if(m.k==='q'){if(t>=m.t1)g.ms.splice(g.ms.indexOf(m),1);continue;}   // a shield drone leaves
        if(m.k==='t'){   // a thief UFO not broken in time takes its student's bullets, then leaves
          if(!m.done&&t>=m.t0+C.THIEF.IN+C.THIEF.LOCK){m.done=1;const p=g.players.get(m.tg),P=tPos(m,t);
            if(p){const n=Math.min(C.THIEF.STEAL,Math.max(0,p.ammo||0));p.ammo-=n;fx('steal',P.x,P.y,p.id,String(n));}}
          if(t>=m.t1)g.ms.splice(g.ms.indexOf(m),1);continue;}
        if(m.k==='v'){if(t>=m.t1){g.ms.splice(g.ms.indexOf(m),1);if(m.vs)miniOpen(m);else riftOpen(m);}continue;}   // a space rift nobody broke opens
        if(m.k==='a'){const P=aPos(m,t);   // an alien reaching the ring crashes into the base
          if(P.y>=ringY(P.x)-C.KIND.a.r){g.ms.splice(g.ms.indexOf(m),1);hurt(C.KIND.a.dmg,P.x);}else if(t>=m.t1)g.ms.splice(g.ms.indexOf(m),1);continue;}
        if(frz(m,t)<m.t1)continue;
        g.ms.splice(g.ms.indexOf(m),1);
        if(m.k==='k')continue;                           // a skill orb nobody broke just drifts away
        if(m.k==='g'){fx('away',m.x1,m.y1);continue;}
        if(m.k==='c'){hurt(C.KIND.c.dmg,m.tx||600);fx('stare',m.x0,m.y0,'',String(m.tx||600));continue;}   // a golden meteor nobody broke just flies past
        hurt(m.dm||C.KIND[m.k].dmg,m.x1);
        if(m.k==='z')shock(m.x1);
        if(m.k==='b')return finish('breach');
      }
      // the alien fleets drop bombs; a fleet with nobody left is gone
      for(const f of [...g.fleets]){const alive=g.ms.filter(m=>m.k==='a'&&m.fl===f.id);
        if(!alive.length){g.fleets.splice(g.fleets.indexOf(f),1);continue;}
        if(t>=f.next){f.next=t+C.FLEET.DROP*(0.7+rnd()*0.6)*slowness();const a=alive[Math.floor(rnd()*alive.length)],P=aPos(a,t);if(P.y>0)spawn('d',{x:P.x,y:P.y+14});}}
      if(g.hull<=0)return finish('lost');
      // waves
      if(g.stage==='main'&&t>=C.WARM){const f=t/lenMs(g.len),w=f<C.WAVES[1]?1:f<C.WAVES[2]?2:3;
        if(w!==g.wave){g.wave=w;fx('wave',600,200,'',String(w));if(w===2){g.nextUfo=t+3000;g.nextThief=t+C.THIEF.FIRST;g.nextSnake=t+C.SNAKE.FIRST;g.nextRift=t+C.RIFT.FIRST;}if(w===3){g.nextFleet=t+4000;g.nextShield=t+C.SHIELD.FIRST;}}}
      director(dt);
      // a skill orb now and then (one at a time; not in a quiet break or the warning before the King: nothing to use it on)
      if(t>=g.nextOrb&&g.stage!=='warn'&&!(g.stage==='main'&&waveInfo(t,g.len).calm)&&!g.ms.some(m=>m.k==='k')){orb();g.nextOrb=t+(g.stage==='boss'?C.SKILL.BOSS.EVERY:g.wave>=3?C.SKILL.FAST:C.SKILL.EVERY);}
      if(g.stage==='main'&&t>=lenMs(g.len)){g.stage='warn';g.bossAt=t;fx('warn',600,200);}
      if(g.stage==='warn'&&t-g.bossAt>=C.BOSS.WARN){g.stage='boss';g.boss=spawn('b');g.spit=t;fx('king',600,0);}
      // alien fleets come to help the King (BOSS.FLEETS after it appears)
      if(g.stage==='boss'&&g.boss&&g.ms.includes(g.boss)&&g.bv!=='king')bossTick(g.boss,t);
      if(g.bv==='king'&&g.stage==='boss'&&g.boss&&g.ms.includes(g.boss)&&g.kingFleets<C.BOSS.FLEETS.length&&t-g.bossAt-C.BOSS.WARN>=C.BOSS.FLEETS[g.kingFleets]){g.kingFleets++;fleet();}
      // the Meteor King throws meteors: split, rage, then two small ones, in turn
      if(g.bv==='king'&&g.stage==='boss'&&g.boss&&g.ms.includes(g.boss)&&t-g.spit>=C.BOSS.SPIT){g.spit=t;const B=ePos(g.boss,t);
        const kinds=[['p'],['r'],['h'],['s','s']][g.spits++%4];kinds.forEach((k,i)=>spawn(k,{x:B.x+(i?50:-50),y:B.y+50}));}
      for(const p of g.players.values())if(p.bot)bot(p);
      g.bs=g.bs.filter(b=>!b.te||t-b.te<600);
      while(g.fx.length&&g.fx[0].at<t-4000)g.fx.shift();
    };

    /* ── Robots (for trying the game alone): shoot at the most dangerous enemy, leading it, not perfectly; answer when out. ── */
    g.botAim=0.12;   // how far off a robot's aim can be (radians)
    g.botReact=1500; // a robot needs 1.5–3 s to notice something (like a student finding it and aiming)
    function threat(m,P){
      if(m.k==='k')return 0.75;
      if(m.k==='e')return 0.5+P.k;
      if(m.k==='h')return P.hid?-9:P.k+0.3;
      if(m.k==='o')return P.hid?-9:P.k+0.1;
      if(m.k==='n')return P.hid?-9:P.k+0.15;
      if(m.k==='v')return m.vs==='m'?1.6:1.3+P.k;
      if(m.k==='c')return 1.2+P.k;
      if(m.k==='j')return P.dive?0.9+P.k:P.wn?0.8:0.35;   // a diving fish first; the others are in the way
      if(m.k==='w'||m.k==='y')return P.k+0.3;                    // the rift first: it is a race
      if(m.k==='i')return P.k+0.35;
      if(m.k==='q')return P.on?1.5:0.2;               // students learn to break the drone first
      if(m.k==='t')return P.lock>=0?1.4+P.lock:P.gone?-9:0.5;
      if(m.k==='u')return P.hover>=0?1.2+P.ch:0.4;
      if(m.k==='a')return 0.3+P.y/700;
      if(m.k==='d')return 0.6+P.k*0.6;
      return P.k+(m.k==='b'?0.4:m.k==='g'?0.5:m.k==='l'?0.25:m.k==='r'&&m.rt?0.9:m.k==='x'?0.2:0);
    }
    function botTarget(p,T,t){
      let best=null,bs=-1;
      for(const m of g.ms){if(m.k==='k'&&p.id===g.lk)continue;const M=ePos(m,t);if(M.hid||M.y<10||M.x<0||M.x>W||t-m.t0<g.botReact*(1+(m.id*7%10)/10))continue;
        const s=threat(m,M)-Math.abs(M.x-T.x)/2000+rnd()*0.3-(shieldOf(m,M,t,g.ms)?1.2:0);if(s>bs){bs=s;best=m;}}
      return best;
    }
    function bot(p){
      const t=g.ct,sk=skillOf(p);
      // with a skill: keep firing at its pace (no bullets needed)
      if(sk){if(t-p.lastShot>=C.SKILL.RATE[sk]){const T=g.turret(p.id),m=botTarget(p,T,t);if(m)fire(p,lead(muzzle(T,-Math.PI/2),m,t)+(rnd()-0.5)*2*g.botAim,t);}return;}
      if(p.ammo<=0){if(!p.botNext)p.botNext=t+C.BOT[0]+rnd()*C.BOT[1];
        if(t>=p.botNext&&t>=p.cd&&p.q>=0){answer(p,{q:p.q,v:botValue(g.qs[p.q],rnd()<0.72)});p.botNext=p.ammo>0?0:t+C.BOT[0]+rnd()*C.BOT[1];}
        return;}
      if(t<p.botShot)return;p.botShot=t+800+rnd()*1200;
      const T=g.turret(p.id),best=botTarget(p,T,t);
      if(best)fire(p,lead(muzzle(T,-Math.PI/2),best,t)+(rnd()-0.5)*2*g.botAim,t);
    }

    /* ── Snapshot for the phones (compact arrays) ── */
    const extra=m=>m.k==='v'&&m.vs?[m.vs]:m.k==='b'?[m.bv||'king',m.jt||0,m.cg||0,m.og||0]:m.k==='u'?[m.st,m.nf]:m.k==='a'?[m.gx,m.gy,m.ga,m.gw,m.gv,m.ox,m.oy,m.fl]:m.k==='k'?[m.sk]:m.k==='n'?[m.sn,m.i]:m.k==='q'?[m.cx,m.cy]:m.k==='j'?[m.bt0,m.bt1,m.bs,m.oa,m.dv||0]:
      m.k==='t'?[m.tg,m.tx,m.ty,m.hx,m.hy,m.done]:m.w?[Math.round(m.w.t),m.w.ox1,m.w.oy1,Math.round(m.w.ot1),m.w.nx,m.w.ny]:m.rt?[Math.round(m.to),Math.round(m.rt),Math.round(m.rk*1000)/1000]:0;
    g.snapshot=()=>{
      const s={ph:g.ph,ct:Math.round(g.ct),cd:Math.round(g.cd),hull:Math.round(g.hull*10)/10,len:g.len,st:g.stage,wv:g.wave,ba:Math.round(g.bossAt),nq:g.qs.length,bv:g.stage==='main'&&g.bossPick==='random'?'?':g.bv,ts:g.test?1:0,pz:g.ph==='pause'?g.paused:'',
        sc:g.tally.kills,lk:g.lk,
        m:g.ms.map(m=>[m.id,m.k,Math.round(m.x0),Math.round(m.y0),Math.round(m.x1),Math.round(m.y1),Math.round(m.t0),Math.round(m.t1),Math.round(m.s*1000)/1000,m.hp,m.max,extra(m),m.fz||0]),
        // (8th: a laser beam 'z', a big shell 'g', or a homing bullet's curve)
        b:g.bs.map(b=>[b.id,b.by,Math.round(b.x*10)/10,Math.round(b.y*10)/10,Math.round(b.a*1000)/1000,Math.round(b.t0),Math.round(b.te),b.lz?'z':b.bg?'g':b.h||0]),
        p:order().map(p=>[p.id,p.name,p.col,p.seq,p.ammo??C.AMMO.START,p.q??-1,p.rs||0,p.rk??-1,Math.round(p.cd||0),p.streak||0,p.shots||0,p.hits||0,p.kills||0,
          p.away?1:0,p.bot?1:0,p.dev||'',p.gain||0,Math.round((p.aim??-Math.PI/2)*100)/100,p.ln||0,skillOf(p)?[p.sk.k,Math.round(p.sk.t1)]:0,p.stun&&g.ct<p.stun?Math.round(p.stun):0]),
        fx:g.fx.map(f=>[f.id,f.k,f.x,f.y,Math.round(f.at),f.by,f.w]),k:g.kicked.slice(-12)};
      if(g.end){const e=g.end;s.end={o:e.outcome,s:e.stars,hull:e.hull,ta:e.tally,bl:e.bossLeft,fin:e.finisher,bv:e.bv,rv:e.shown?1:0,pz:e.prizes||[],
        me:e.players.map(p=>[p.id,p.firstOk,p.firstN,p.right,p.shots,p.hits,p.kills,p.fixed,p.rank,p.still.slice(0,3)])};}
      return s;
    };
    return g;
  }
  /* Unpack a snapshot into objects (phones). */
  function unpack(s){
    return {...s,
      m:(s.m||[]).map(a=>{const m={id:a[0],k:a[1],x0:a[2],y0:a[3],x1:a[4],y1:a[5],t0:a[6],t1:a[7],s:a[8],hp:a[9],max:a[10]},e=a[11];if(Array.isArray(a[12]))m.fz=a[12];
        if(Array.isArray(e)){if(m.k==='u'){m.st=e[0];m.nf=e[1];}else if(m.k==='b')[m.bv,m.jt,m.cg,m.og]=e;else if(m.k==='a')[m.gx,m.gy,m.ga,m.gw,m.gv,m.ox,m.oy,m.fl]=e;else if(m.k==='k')m.sk=e[0];else if(m.k==='n')[m.sn,m.i]=e;else if(m.k==='q')[m.cx,m.cy]=e;else if(m.k==='j')[m.bt0,m.bt1,m.bs,m.oa,m.dv]=e;else if(m.k==='v')m.vs=e[0];
        else if(m.k==='t')[m.tg,m.tx,m.ty,m.hx,m.hy,m.done]=e;else if(m.k==='h'){const [t,ox1,oy1,ot1,nx,ny]=e;m.w={t,ox1,oy1,ot1,nx,ny};}else [m.to,m.rt,m.rk]=e;}
        return m;}),
      b:(s.b||[]).map(a=>{const b={id:a[0],by:a[1],x:a[2],y:a[3],a:a[4],t0:a[5],te:a[6]},e=a[7];
        if(e==='z')b.lz=1;else if(e==='g')b.bg=1;else if(Array.isArray(e))b.h=e;if(e)b.sk=1;return b;}),
      p:(s.p||[]).map(a=>({id:a[0],name:a[1],col:a[2],seq:a[3],ammo:a[4],q:a[5],rs:a[6],rk:a[7],cd:a[8],streak:a[9],shots:a[10],hits:a[11],kills:a[12],away:!!a[13],bot:!!a[14],dev:a[15],gain:a[16]||0,aim:a[17],ln:a[18]||0,
        sk:Array.isArray(a[19])?{k:a[19][0],t1:a[19][1]}:null,stun:a[20]||0})),
      fx:(s.fx||[]).map(a=>({id:a[0],k:a[1],x:a[2],y:a[3],at:a[4],by:a[5],w:a[6]})),
      end:s.end?{...s.end,me:new Map((s.end.me||[]).map(a=>[a[0],{firstOk:a[1],firstN:a[2],right:a[3],shots:a[4],hits:a[5],kills:a[6],fixed:a[7],rank:a[8],still:a[9]||[]}]))}:null};
  }
  /* Snapshots: Supabase's free plan allows 100 messages a second, and every phone that receives one counts.
     Returns [the shortest gap after something happened, the regular gap] in ms for this many phones. */
  // up: messages a second the phones are sending now; the updates get what's left of the budget (at least 20 a second)
  function snapGaps(phones,up=0){const budget=Math.max(20,C.NET.BUDGET-up),min=Math.max(180,Math.round((phones+1)*1000/budget));
    return [min,Math.max(min,phones<=8?300:Math.round(min*1.3))];}
  // how long a phone collects its shots before sending them together: longer with more players
  const bundleMs=players=>clamp(players*32,C.NET.BUNDLE[0],C.NET.BUNDLE[1]);

  /* Results as a table (tab separated, pastes straight into Excel). Robots are left out. */
  function resultTable(end){
    const head=['名字 Name','第一次就答对 First try','第一次答对率 %','一共答对 Right','答错 Wrong','订正 Fixed','还不会的题 Still wrong','开枪 Shots','命中 Hits','击碎 Kills'];
    const rows=end.players.filter(p=>!p.bot).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.name,`${p.firstOk}/${p.firstN}`,p.firstN?Math.round(p.firstOk/p.firstN*100):'',p.right,p.wrong,p.fixed,
      p.still.map(i=>i+1).join(' '),p.shots,p.hits,p.kills]);
    return [head,...rows].map(r=>r.join('\t')).join('\n');
  }

  /* ── Network: Supabase Realtime (Phoenix websocket) for listening and the host's pushes; REST broadcast for phones'
     messages. (The same small client as Hook Rush, kept separate so the two games never break each other.) ── */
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
  function createLocalNet(){
    const chans=new Map(),send=(topic,event,payload)=>{const c=new BroadcastChannel('rescue:'+topic);c.postMessage({event,payload});c.close();return true;};
    return {
      join(topic,fn){const c=new BroadcastChannel('rescue:'+topic);c.onmessage=e=>fn(e.data.event,e.data.payload);chans.set(topic,c);},
      leave(topic){chans.get(topic)?.close();chans.delete(topic);},
      push:send,post:(t,e,p)=>Promise.resolve(send(t,e,p)),onStatus:fn=>fn(true),downFor:()=>0,close(){for(const c of chans.values())c.close();}
    };
  }

  /* GitHub Pages lets a browser keep a page for 10 minutes. At start-up, ask for this page again (skipping every cache);
     if it carries a newer version, switch to it once (unless busy() says not now). Returns this page's version. */
  function latestVersion(){
    if(typeof fetch==='undefined'||typeof location==='undefined')return Promise.resolve('');
    return fetch(location.pathname+'?fresh='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'')
      .then(t=>(/name="rescue-version" content="([0-9a-f]{7})"/.exec(t)||[])[1]||'').catch(()=>'');
  }
  function freshen(busy=()=>false,onNewer){
    if(typeof document==='undefined')return '';
    const ver=document.querySelector('meta[name="rescue-version"]')?.content||'';
    if(!/^[0-9a-f]{7}$/.test(ver)||/[?&]local\b/.test(location.search))return ver;
    latestVersion().then(v=>{
      if(!v||v===ver)return;if(busy()){onNewer?.(v);return;}
      let tried='';try{tried=sessionStorage.getItem('lumi-rescue-upd')||'';}catch{}
      if(tried===v){onNewer?.(v);return;}
      try{sessionStorage.setItem('lumi-rescue-upd',v);}catch{}
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);
    });
    return ver;
  }

  /* ── Sound lives in audio.js (RescueAudio); without it (the tests) these do nothing. ── */
  const RA=()=>root.RescueAudio;
  const sfx=new Proxy({},{get:(_,k)=>k==='unlock'?()=>RA()?.unlock():()=>RA()?.sfx(k)});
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

  const api={C,W,H,RING,ringY,waveBounds,waveInfo,clamp,rng,pickRoom,frz,frozen,vPos,mPos,snakeAt,snakeBody,whaleAt,jPos,rOf,eyeTarget,bossCyc,uState,aPos,ePos,qPos,tPos,shieldOf,ghostSeen,fireAt,bPos,offScreen,turretAt,muzzle,aimLimit,shape,lead,botValue,createGame,unpack,snapGaps,bundleMs,resultTable,
    makeShots,homeCurve,touch,beam,lenMs,
    createNet,createLocalNet,freshen,latestVersion,pressFeedback,sfx};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.RescueGame=api;
})(globalThis);
