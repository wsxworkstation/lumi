/* 星环防线 — music and sound effects. window.RescueAudio:
   setup({key,music,preload}) · unlock() (after a tap) · mode 'all' | 'sfx' | 'off' ·
   music('main1' | 'main2' | 'main3' | 'boss' | null) · sfx(name) · jingle('win'|'lose') · tick(n) ·
   for the listening page: SLOTS, LABEL, versions(name), audition(name,v), stopAudition(), loadAll().

   Two kinds of sound:
   1. Sound files (SOUND_FILES, in dist/rescue/sound/): when a name is listed there and the file loads, it is played.
      A list means several versions: effects pick one at random, music plays them one after another.
      Phones only fetch the effects; music is fetched by the teacher's computer (setup preload:'all').
   2. Otherwise the sound is made by the program (Web Audio), so the game always has sound and needs no download.
      2026-11-29: the teacher found the first loop (four bars over and over) boring and ugly. The made-up music is now
      written while it plays: 8-bar sections (intro, groove, melody, break…) that pick a chord progression, an arpeggio
      and a new melody each time, so it never repeats the same way; waves 1–3 speed it up and add layers; the Meteor King
      has its own darker song; a soft echo gives it space. The effects are softer and rounder. */
(root=>{
  'use strict';
  /* ── Sound files (Codex): name → file name, or a list of versions ── */
  // 2026-11-29: Codex's music and effects (made by its own synthesis scripts; sources in design-samples/star-ring-sound-2026-11-29/).
  // Not from Codex yet: the skill sounds (orb, power, beam, cannon) — the made-up ones play.
  const SOUND_FILES={
    main1:['main1-1.mp3','main1-2.mp3'],main2:'main2.mp3',main3:'main3.mp3',boss:'boss.mp3',
    win:'win.mp3',lose:'lose.mp3',tick:'tick.mp3',tick3:'tick3.mp3',
    tap:'tap.mp3',laser:['laser-1.mp3','laser-2.mp3','laser-3.mp3'],empty:'empty.mp3',hit:['hit-1.mp3','hit-2.mp3'],boom:['boom-1.mp3','boom-2.mp3','boom-3.mp3'],
    big:'big.mp3',ring:'ring.mp3',gold:'gold.mp3',reload:'reload.mp3',wrong:'wrong.mp3',full:'full.mp3',go:'go.mp3',count:'count.mp3',wave:'wave.mp3',
    ufo:'ufo.mp3',zap:'zap.mp3',fleet:'fleet.mp3',blast:'blast.mp3',rage:'rage.mp3',warn:'warn.mp3',king:'king.mp3',
    // third batch (2026-12-02): skill orbs and the new enemies, two versions each — the made-up one plays until the teacher picks
    orb:['orb-1.mp3','orb-2.mp3'],power:['power-1.mp3','power-2.mp3'],beam:['beam-1.mp3','beam-2.mp3'],cannon:['cannon-1.mp3','cannon-2.mp3'],snake:['snake-1.mp3','snake-2.mp3'],shield:['shield-1.mp3','shield-2.mp3'],ting:['ting-1.mp3','ting-2.mp3'],thief:['thief-1.mp3','thief-2.mp3'],steal:['steal-1.mp3','steal-2.mp3']};
  /* Which version each sound uses (name → 0 the made-up one, n the n-th file; not listed → every file in turn).
     DEFAULT_PICK: the teacher's choice on the listening page, 2026-11-29. The same on every computer and phone: the
     listening page only plays (its clicks once changed the teacher's computer alone, so it sounded different from the phones). */
  const DEFAULT_PICK={main1:2,main2:1,main3:0,boss:0,win:0,lose:1,tick:1,tick3:0,tap:0,laser:3,empty:1,hit:2,boom:0,big:0,ring:1,gold:0,
    reload:1,wrong:0,full:1,go:1,count:1,wave:0,ufo:1,zap:1,fleet:1,blast:0,rage:1,warn:0,king:1,
    orb:1,power:2,beam:1,cannon:1,snake:1,shield:0,ting:0,thief:2,steal:1};
  const PICK={...DEFAULT_PICK};
  const want=n=>PICK[n]>0?PICK[n]-1:undefined;   // only that file is fetched
  const MUSIC_KEYS=['main','main1','main2','main3','boss'];
  const CHAIN={main1:['main1','main'],main2:['main2','main1','main'],main3:['main3','main2','main1','main'],boss:['boss']};
  const VARY=new Set(['laser','hit','boom','tap','empty','full']);   // played very often: a little higher or lower each time
  const FILE_GAIN={music:0.6,sfx:0.8};                                // files are mastered louder than the made-up sounds
  // Codex's effects measured 2–4 times louder than the made-up ones (the ones heard all the time most of all): each one's own level
  const FILE_VOL={ting:.5,beam:.6,laser:.45,hit:.45,tap:.5,empty:.5,full:.35,count:.45,tick:.45,tick3:.4,ufo:.35,rage:.3,warn:.4,zap:.45,fleet:.45,gold:.45,
    reload:.6,wrong:.55,go:.5,wave:.6,king:.6,win:.65,lose:.65,boom:.8};
  const fv=n=>FILE_GAIN.sfx*(FILE_VOL[n]??1);
  const LABEL={main1:'第 1 波',main2:'第 2 波',main3:'第 3 波',boss:'陨石王',win:'赢了',lose:'输了',tick:'最后 10 秒滴答',tick3:'最后 3 秒滴答',
    tap:'按按钮',laser:'开枪',empty:'没子弹了',hit:'打中',boom:'击碎陨石',big:'击碎大陨石／陨石王',ring:'基地被撞',gold:'金色陨石',reload:'答对装弹',
    wrong:'答错',full:'子弹满了',go:'开始',count:'倒数 3、2、1',wave:'新的一波',ufo:'飞碟出现',zap:'飞碟雷射',fleet:'外星舰队出现',
    blast:'炸弹陨石爆炸',rage:'暴走陨石发红',warn:'陨石王警报',king:'陨石王出现',orb:'技能球出现',power:'拿到技能',beam:'穿透雷射',cannon:'巨炮',warp:'黑洞陨石闪现',
    snake:'太空蛇出现',shield:'护盾机出现',ting:'子弹被护盾弹开',thief:'偷弹飞碟锁定',steal:'子弹被偷走',ice:'冰冻陨石碎裂',chain:'连锁闪电',shock:'炮台被电到',rift:'时空裂缝出现',riftopen:'时空裂缝打开',riftok:'裂缝封印成功',beat:'巨大裂缝：最后 3 秒心跳'};
  const BASE=(()=>{try{return new URL('./sound/',document.currentScript.src).href;}catch{return './sound/';}})();
  const VER=(()=>{try{return (document.currentScript.src.match(/[?&]v=([^&#]+)/)||[])[1]||'';}catch{return '';}})();

  let ctx=null,master=null,musicBus=null,sfxBus=null,echoIn=null,mode='all',level=0.45,key='lumi-rescue-sound',playing=null,timer=0,noiseBuf=null,song=null,
    preload='sfx',cur=null;
  const BUF={},LOADING={};
  const midi=n=>440*Math.pow(2,(n-69)/12);
  function setup(o={}){key=o.key||key;if(o.music!=null)level=o.music;if(o.preload)preload=o.preload;
    try{const m=localStorage.getItem(key);if(m==='all'||m==='sfx'||m==='off')mode=m;}catch{}}
  function unlock(){
    if(!ctx){const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;
      try{ctx=new AC();}catch{return;}
      const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ctx.destination);
      master=ctx.createGain();master.gain.value=0.9;master.connect(comp);
      sfxBus=ctx.createGain();sfxBus.connect(master);
      const mlp=ctx.createBiquadFilter();mlp.type='lowpass';mlp.frequency.value=7000;mlp.connect(master);
      musicBus=ctx.createGain();musicBus.connect(mlp);
      // a soft echo (notes that ask for it send a little here)
      echoIn=ctx.createGain();const d=ctx.createDelay(1);d.delayTime.value=0.32;const fb=ctx.createGain();fb.gain.value=0.3;const wet=ctx.createGain();wet.gain.value=0.22;
      const elp=ctx.createBiquadFilter();elp.type='lowpass';elp.frequency.value=2600;
      echoIn.connect(d);d.connect(elp);elp.connect(fb);fb.connect(d);elp.connect(wet);wet.connect(master);
      apply();
      // effects at once; music (big files, teacher's computer only) one song after another, the first wave's first
      // (a sound set to the made-up version is never fetched; a picked version alone)
      for(const n of Object.keys(SOUND_FILES))if(!MUSIC_KEYS.includes(n)&&PICK[n]!==0)load(n,want(n));
      if(preload==='all'){let p=Promise.resolve();for(const n of ['main1','main','main2','main3','boss'])if(SOUND_FILES[n]&&PICK[n]!==0)p=p.then(()=>load(n,want(n)));}
      if(playing){const p=playing;playing=null;music(p);}}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function apply(){if(!ctx)return;sfxBus.gain.value=mode==='off'?0:1;musicBus.gain.value=mode==='all'?level*1.4:0;}
  const ok=()=>ctx&&ctx.state!=='closed';

  /* ── Files: fetch, decode, cut the silence at both ends (MP3 adds a little), play ── */
  function trim(b){
    if(!b)return null;const n=b.length,th=0.002;let s=n,e=0;
    for(let c=0;c<b.numberOfChannels;c++){const a=b.getChannelData(c);let i=0;while(i<n&&Math.abs(a[i])<th)i++;if(i<s)s=i;let j=n-1;while(j>i&&Math.abs(a[j])<th)j--;if(j>e)e=j;}
    return e>s?{b,s:s/b.sampleRate,e:(e+1)/b.sampleRate}:null;
  }
  // fetch a sound's files (only: just that one); BUF[name][i] is the i-th file (kept in place, so version n stays the n-th file)
  function load(name,only){
    const list=[].concat(SOUND_FILES[name]||[]);if(!list.length||!ctx)return Promise.resolve();
    return Promise.all((only==null?list.map((_,i)=>i):[only]).filter(i=>list[i]).map(i=>{const key=name+'#'+i;
      return LOADING[key]||(LOADING[key]=fetch(BASE+list[i]+(VER?'?v='+VER:'')).then(r=>r.ok?r.arrayBuffer():null)
        .then(b=>b&&new Promise((res,rej)=>ctx.decodeAudioData(b,res,rej))).then(trim).catch(()=>null)
        .then(x=>{(BUF[name]||(BUF[name]=[]))[i]=x;}));}));
  }
  const loadAll=()=>Promise.all(Object.keys(SOUND_FILES).map(load));
  // the loaded versions to play for a name (null: play the made-up one)
  function bufs(n){const a=BUF[n];if(!a)return null;const v=PICK[n];if(v===0)return null;
    const list=v>0&&a[v-1]?[a[v-1]]:a.filter(Boolean);return list.length?list:null;}
  const has=n=>!!bufs(n);
  const any=a=>a[Math.floor(Math.random()*a.length)];
  function playBuf(x,{bus=sfxBus,v=FILE_GAIN.sfx,rate=1,loop=false}={}){
    const t=ctx.currentTime,s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=x.b;s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(bus);
    if(loop){s.loop=true;s.loopStart=x.s;s.loopEnd=x.e;s.start(t,x.s);}else s.start(t,x.s,x.e-x.s);
    return s;
  }

  /* ── Made-up sounds: one note = oscillator → (low-pass) → envelope (attack a, then a smooth fall) → bus (+ echo) ── */
  function tone(f,d,{type='sine',v=0.2,at=0,f2=0,a=0.006,bus=sfxBus,lp=0,lp2=0,det=0,send=0}={}){
    const t=ctx.currentTime+Math.max(0,at),o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(det)o.detune.value=det;if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setTargetAtTime(0.0001,t+a,Math.max(0.01,(d-a)/3.2));
    let out=o;if(lp){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(lp,t);if(lp2)fl.frequency.exponentialRampToValueAtTime(lp2,t+d);o.connect(fl);out=fl;}
    out.connect(g);g.connect(bus);if(send&&echoIn){const s=ctx.createGain();s.gain.value=send;g.connect(s);s.connect(echoIn);}
    o.start(t);o.stop(t+d+0.1);
  }
  function noise(d,{v=0.2,at=0,f=1200,f2=0,q=1,type='bandpass',bus=sfxBus,send=0}={}){
    if(!noiseBuf){noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
    const t=ctx.currentTime+Math.max(0,at),s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.005);g.gain.setTargetAtTime(0.0001,t+0.005,Math.max(0.01,d/3.5));
    s.connect(fl);fl.connect(g);g.connect(bus);if(send&&echoIn){const e=ctx.createGain();e.gain.value=send;g.connect(e);e.connect(echoIn);}
    s.start(t);s.stop(t+d+0.1);
  }
  const SFX={
    tap(){tone(1700,0.04,{v:0.035});},
    laser(){tone(1150,0.1,{type:'triangle',v:0.05,f2:360});noise(0.04,{f:5000,type:'highpass',v:0.025});},
    empty(){tone(330,0.05,{type:'triangle',v:0.05});tone(260,0.06,{type:'triangle',v:0.05,at:0.07});},
    hit(){tone(1500,0.07,{v:0.06,f2:950});noise(0.03,{f:6500,type:'highpass',v:0.04});},
    boom(){noise(0.5,{f:1300,f2:130,type:'lowpass',v:0.28,send:0.25});tone(120,0.4,{v:0.3,f2:45});},
    big(){noise(1.3,{f:950,f2:60,type:'lowpass',v:0.42,send:0.35});tone(80,1.1,{v:0.5,f2:28});tone(160,0.5,{type:'triangle',v:0.08,f2:60});},
    ring(){tone(72,0.6,{v:0.48,f2:34});noise(0.5,{f:520,f2:110,type:'lowpass',v:0.28});tone(660,0.22,{v:0.05,at:0.08,send:0.3});tone(494,0.3,{v:0.05,at:0.26,send:0.3});},
    gold(){[1047,1319,1568,2093,2637].forEach((f,i)=>tone(f,0.35,{v:0.06,at:i*0.055,send:0.45}));},
    reload(){noise(0.03,{f:4500,type:'highpass',v:0.12});noise(0.035,{f:3000,type:'highpass',v:0.12,at:0.08});tone(420,0.2,{type:'triangle',v:0.06,f2:900,at:0.05});
      tone(784,0.2,{v:0.07,at:0.1,send:0.3});tone(1175,0.28,{v:0.06,at:0.18,send:0.3});},
    wrong(){tone(220,0.3,{type:'triangle',v:0.12,f2:150});},
    full(){tone(990,0.08,{type:'triangle',v:0.05});tone(1320,0.1,{type:'triangle',v:0.04,at:0.08});},
    go(){[60,64,67,72].forEach((n,i)=>tone(midi(n+12),0.3,{type:'triangle',v:0.09,at:i*0.08,send:0.3}));},
    count(){tone(880,0.16,{type:'triangle',v:0.09,send:0.2});},
    wave(){noise(0.9,{f:300,f2:3500,v:0.1,q:0.6});[57,64,69].forEach(n=>tone(midi(n+12),0.8,{type:'triangle',v:0.06,at:0.8,send:0.4}));tone(midi(45),1,{type:'sawtooth',v:0.05,lp:700,at:0.8});},
    ufo(){for(let i=0;i<5;i++)tone(i%2?640:860,0.16,{v:0.05,at:i*0.13,send:0.25});},
    zap(){tone(2200,0.32,{type:'sawtooth',v:0.05,f2:160,lp:4200});noise(0.28,{f:2600,f2:500,v:0.1});},
    fleet(){[45,45,43,40].forEach((n,i)=>{tone(midi(n),0.25,{type:'triangle',v:0.1,at:i*0.32});noise(0.12,{f:180,type:'lowpass',v:0.12,at:i*0.32});});},
    blast(){noise(1.1,{f:1600,f2:80,type:'lowpass',v:0.45,send:0.35});tone(105,0.9,{v:0.45,f2:30});},
    rage(){tone(95,0.5,{type:'sawtooth',v:0.07,f2:300,lp:1000});},
    warn(){for(let i=0;i<3;i++){tone(520,0.45,{v:0.07,f2:820,at:i*0.7,send:0.2});tone(820,0.3,{v:0.06,f2:520,at:i*0.7+0.4});}},
    king(){[33,40,45].forEach(n=>tone(midi(n),2.6,{type:'sawtooth',v:0.07,lp:420,lp2:110,a:0.3}));noise(1.8,{f:140,f2:500,v:0.12});tone(midi(44),2,{type:'sawtooth',v:0.04,lp:500,at:0.4,a:0.4});},
    // skill orbs: one appears (a shimmer), someone takes one (a power-up rise), a laser beam (a hum), a big shell (a thump)
    orb(){[1568,2093,2637,2093].forEach((f,i)=>tone(f,0.25,{v:0.04,at:i*0.07,send:0.5}));},
    power(){tone(330,0.5,{type:'sawtooth',v:0.06,f2:1320,lp:2600});[0,4,7,12].forEach((n,i)=>tone(midi(72+n),0.3,{type:'triangle',v:0.08,at:0.18+i*0.06,send:0.4}));},
    beam(){tone(220,0.4,{type:'sawtooth',v:0.05,f2:240,lp:1800});tone(880,0.35,{type:'triangle',v:0.04,f2:900});noise(0.3,{f:3000,q:2,v:0.04});},
    cannon(){tone(140,0.35,{v:0.3,f2:50});noise(0.25,{f:900,f2:200,type:'lowpass',v:0.18});},
    warp(){tone(900,0.45,{type:'sawtooth',v:0.05,f2:90,lp:2200});noise(0.4,{f:3000,f2:200,q:3,v:0.08});tone(120,0.4,{type:'triangle',v:0.07,f2:1100,at:0.5,send:0.4});noise(0.3,{f:300,f2:3500,q:3,v:0.06,at:0.5});},
    // the new enemies (2026-12-02): a snake comes (a rattle and a hiss), a shield drone comes (a rising hum), a bullet bounces off
    // a shield (a bright ping), a thief UFO locks on (a wobbling siren), bullets stolen (falling notes)
    snake(){for(let i=0;i<7;i++)noise(0.05,{f:5200,type:'highpass',v:0.05,at:i*0.06});noise(0.6,{f:6000,f2:3000,q:2,v:0.05,at:0.45});tone(110,0.5,{type:'sawtooth',v:0.05,lp:600,at:0.4});},
    shield(){tone(220,0.6,{type:'sawtooth',v:0.04,f2:660,lp:1600});tone(440,0.6,{type:'triangle',v:0.05,f2:1320,send:0.4});[0,7,12].forEach((n,i)=>tone(midi(76+n),0.2,{v:0.04,at:0.5+i*0.05,send:0.4}));},
    ting(){tone(2400,0.12,{v:0.035,f2:2600,send:0.3});tone(3600,0.08,{v:0.02,at:0.01});},
    thief(){for(let i=0;i<4;i++)tone(700,0.2,{type:'triangle',v:0.05,f2:1100,at:i*0.22});},
    steal(){[1318,1047,784,523].forEach((f,i)=>tone(f,0.14,{type:'triangle',v:0.06,at:i*0.07}));noise(0.2,{f:2000,f2:400,v:0.05});},
    // (2026-12-03) ice: a glassy crack and a cold shimmer · chain: crackling zaps · shock: a buzz · rift: a deep rising rumble ·
    // rift opening: a boom and a falling roar · rift sealed: a bright rising chord
    ice(){noise(0.12,{f:6000,type:'highpass',v:0.12});[88,95,100,107].forEach((n,i)=>tone(midi(n),0.4,{type:'triangle',v:0.035,at:0.04+i*0.04,send:0.5}));},
    chain(){for(let i=0;i<5;i++){noise(0.06,{f:4000,q:1.5,v:0.09,at:i*0.06});tone(1800-i*200,0.06,{type:'square',v:0.025,f2:400,at:i*0.06,lp:3500});}},
    shock(){tone(90,0.4,{type:'sawtooth',v:0.07,lp:900});noise(0.35,{f:2500,q:3,v:0.06});},
    rift(){tone(55,1.1,{type:'sawtooth',v:0.07,f2:165,lp:700});tone(110,1.1,{type:'triangle',v:0.05,f2:330,send:0.5});noise(0.9,{f:300,f2:2000,q:2,v:0.05});},
    // (2026-12-08) the giant rift's last 3 s: a heavy heartbeat; its burst also gets a deep sub boom
    beat(){tone(58,0.22,{v:0.42,f2:40});tone(52,0.2,{v:0.3,f2:36,at:0.17});noise(0.12,{f:180,type:'lowpass',v:0.12});},
    riftopen(){tone(38,1.6,{v:0.42,f2:24});noise(1.2,{f:420,f2:60,type:'lowpass',v:0.22});tone(70,0.8,{v:0.3,f2:35});noise(0.7,{f:1200,f2:150,type:'lowpass',v:0.2});tone(400,0.9,{type:'sawtooth',v:0.05,f2:80,lp:1500,at:0.1});},
    riftok(){[60,64,67,72,76].forEach((n,i)=>tone(midi(n+12),0.5,{type:'triangle',v:0.06,at:i*0.06,send:0.4}));}
  };
  const JINGLE={
    win(){[[60,0],[64,0.14],[67,0.28],[72,0.42],[76,0.62],[79,0.8]].forEach(([n,at])=>tone(midi(n+12),0.55,{type:'triangle',v:0.1,at,send:0.35}));
      [48,55,60,64].forEach(n=>tone(midi(n),2,{type:'sawtooth',v:0.03,lp:1400,at:0.8,a:0.05}));},
    lose(){[[69,0],[67,0.35],[64,0.7],[62,1.05],[57,1.5]].forEach(([n,at])=>tone(midi(n),0.7,{type:'triangle',v:0.1,at,send:0.35}));}
  };
  const TICK=n=>tone(n<=3?1568:1175,0.08,{type:'triangle',v:n<=3?0.08:0.05});
  function sfx(name){if(!ok()||mode==='off')return;
    try{const b=bufs(name);if(b)playBuf(any(b),{v:fv(name),rate:VARY.has(name)?0.95+Math.random()*0.1:1});else SFX[name]?.();}catch{}}
  function jingle(name){if(!ok()||mode==='off')return;try{const b=bufs(name);if(b)playBuf(b[0],{v:fv(name)});else JINGLE[name]?.();}catch{}}
  function tick(n){if(!ok()||mode==='off')return;const k=n<=3?'tick3':'tick',b=bufs(k);try{if(b)playBuf(any(b),{v:fv(k)});else TICK(n);}catch{}}

  /* ── Made-up music, written while it plays ── */
  const Mi=n=>[n,n+3,n+7],Ma=n=>[n,n+4,n+7];   // minor / major chords
  const SONGS={
    main:{scale:[0,2,3,5,7,8,10],root:57,sections:['intro','A','B','A','break','B'],
      progs:[[Mi(57),Ma(53),Ma(48),Ma(55)],[Mi(57),Ma(55),Ma(53),Ma(52)],[Ma(53),Ma(55),Mi(57),Mi(57)],[Mi(50),Ma(53),Ma(48),Ma(55)],[Mi(57),Mi(52),Ma(53),Ma(55)]]},
    boss:{scale:[0,2,3,5,7,8,10],root:50,sections:['A','B','B','break','A','B'],
      progs:[[Mi(50),Ma(46),Ma(48),Ma(45)],[Mi(50),Mi(43),Ma(45),Mi(50)],[Mi(50),Ma(48),Ma(46),Ma(45)]]}};
  const TEMPO={main1:112,main2:120,main3:128,boss:136},LAYER={main1:1,main2:2,main3:3,boss:3};
  const ARPS=[[0,1,2,1,0,1,2,1],[0,2,1,2,0,2,1,2],[0,1,2,3,2,1,0,1],[2,1,0,1,2,1,0,1]];
  let seed=Date.now()%100000+1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  function section(){
    const S=SONGS[song.kind];song.type=S.sections[song.sec%S.sections.length];
    song.prog=S.progs[Math.floor(rnd()*S.progs.length)];song.arp=ARPS[Math.floor(rnd()*ARPS.length)];song.oct=rnd()<0.5?12:24;
    // a new melody for this section: a 2-bar motif (eighth notes from the scale), played with small changes
    const sc=S.scale,motif=[];for(let i=0;i<16;i++)motif.push(rnd()<(i%4===0?0.85:0.45)?sc[Math.floor(rnd()*sc.length)]+(rnd()<0.2?12:0):null);
    song.motif=motif;song.secBar=song.bar;
  }
  function schedule(){
    if(!song||!ok())return;
    const S=SONGS[song.kind];
    while(song.next<ctx.currentTime+0.35){
      const sixteenth=60/TEMPO[song.name]/4,s=song.step,st=s%16,bar=Math.floor(s/16);song.bar=bar;
      if(st===0&&bar-song.secBar>=8){song.sec++;section();}
      const inSec=bar-song.secBar,ch=song.prog[inSec%4],at=song.next-ctx.currentTime,L=LAYER[song.name],T=song.type;
      const drums=T!=='intro'&&T!=='break',busy=L+(T==='B'?1:0);
      // pad: the chord, held for the bar
      if(st===0)ch.forEach(n=>tone(midi(n),sixteenth*16*1.05,{type:'sawtooth',v:0.018,at,a:0.25,lp:T==='break'?600:900,bus:musicBus,det:(n%2?7:-7),send:0.25}));
      // arpeggio (eighths; sixteenths when it gets busy)
      if(st%(busy>=2?1:2)===0){const i=song.arp[(st>>1)%8],n=ch[i%3]+(i===3?12:0)+song.oct;tone(midi(n),sixteenth*2.2,{type:'triangle',v:T==='break'?0.03:0.04,at,bus:musicBus,send:0.35});}
      // bass
      if(T!=='intro'&&(st%4===0||(busy>=2&&st%4===2)))tone(midi(ch[0]-12),sixteenth*(busy>=2?1.8:3.6),{type:'sawtooth',v:0.11,at,lp:420,lp2:180,bus:musicBus});
      if(T==='intro'&&st===0)tone(midi(ch[0]-12),sixteenth*15,{v:0.12,at,bus:musicBus});
      // drums
      if(drums){if(st%8===0||(L>=2&&st%4===0)||(L>=3&&st===14))tone(150,0.3,{v:0.45,at,f2:42,bus:musicBus});
        if(busy>=1&&(st===4||st===12)){noise(0.16,{f:1900,q:0.8,v:0.12,at,bus:musicBus});tone(190,0.1,{type:'triangle',v:0.05,at,f2:140,bus:musicBus});}
        if(st%2===0)noise(0.04,{f:9000,type:'highpass',v:st%4===2?0.035:0.02,at,bus:musicBus});}
      // the melody, in B sections and the break
      if((T==='B'||T==='break')&&st%2===0){const m=song.motif[((inSec%2)*8)+(st>>1)];if(m!=null){const n=S.root+12+m+(inSec>=4&&rnd()<0.3?12:0);
        tone(midi(n),sixteenth*(T==='break'?5:2.6),{type:song.kind==='boss'?'sawtooth':'square',v:T==='break'?0.028:0.035,at,lp:song.kind==='boss'?1800:2400,bus:musicBus,send:0.45});}}
      song.step++;song.next+=sixteenth;
    }
  }
  function startProc(name){
    const kind=name==='boss'?'boss':'main';
    if(song&&song.kind===kind){song.name=name;return;}   // waves 1 → 2 → 3: the same song goes on, faster and fuller
    stopProc();song={kind,name,step:0,sec:0,bar:0,secBar:0,next:ctx.currentTime+0.12};section();timer=setInterval(schedule,90);schedule();
  }
  function stopProc(){clearInterval(timer);timer=0;song=null;}

  /* ── Music from files (one loops; several play one after another), with a short cross-fade ── */
  function stopFile(fade=1.2){
    if(!cur)return;const c=cur;cur=null;
    try{const t=ctx.currentTime;c.g.gain.cancelScheduledValues(t);c.g.gain.setValueAtTime(c.g.gain.value,t);c.g.gain.linearRampToValueAtTime(0,t+fade);
      if(c.src){c.src.onended=null;c.src.stop(t+fade+0.05);}}catch{}
  }
  function startFile(k,list=bufs(k)){
    if(!list||!list.length)return false;
    stopFile();stopProc();
    const g=ctx.createGain(),t=ctx.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(FILE_GAIN.music,t+1);g.connect(musicBus);
    const me={k,g,i:0,src:null};cur=me;
    const next=()=>{if(cur!==me)return;const x=list[me.i%list.length];me.i++;me.src=playBuf(x,{bus:g,v:1,loop:list.length===1});if(list.length>1)me.src.onended=next;};
    next();return true;
  }
  // the file song for a wave (wave 3 without its own file plays wave 2's …), unless this computer picked the made-up one
  const fileFor=name=>PICK[name]===0?null:(CHAIN[name]||[name]).find(k=>SOUND_FILES[k])||null;
  function music(name){
    if(name==='main')name='main1';name=name||null;if(name===playing)return;playing=name;
    if(!name){stopProc();stopFile();return;}
    if(!ctx)return;
    const k=fileFor(name);
    if(!k){stopFile();startProc(name);return;}
    if(cur&&cur.k===k)return;
    if(bufs(k)){startFile(k);return;}
    startProc(name);load(k,want(k)).then(()=>{if(playing===name&&!(cur&&cur.k===k)&&bufs(k))startFile(k);});
  }

  /* ── The listening page: version 0 = made by the program, 1… = the files listed in SOUND_FILES ── */
  const SLOTS={music:['main1','main2','main3','boss'],end:['win','lose','tick','tick3'],sfx:Object.keys(SFX)};
  const versions=name=>1+[].concat(SOUND_FILES[name]||[]).length;
  function stopAudition(){playing=null;if(ctx){stopProc();stopFile(0.3);}}
  function audition(name,v){
    if(!ok())return;
    if(CHAIN[name]){stopAudition();playing=name;if(v===0)startProc(name);else{const x=BUF[name]?.[v-1];if(x)startFile(name+'#'+v,[x]);}return;}
    if(v>0){const x=BUF[name]?.[v-1];if(x)playBuf(x,{v:fv(name)});return;}
    if(name==='tick')TICK(5);else if(name==='tick3')TICK(2);else if(JINGLE[name])JINGLE[name]();else SFX[name]?.();
  }
  /* The giant rift's hum (2026-12-08, pressure): a low drone that grows louder, brighter and a little higher as the rift
     opens and in its last 3 s; silent when there is no rift. o 0…1, heat 0…1, soft: the phone (quieter). */
  let hum=null;
  function riftHum(o,heat,soft){
    if(!ctx||ctx.state!=='running')return;const v=o>0&&mode!=='off'?(0.025+0.08*o+0.09*heat)*(soft?0.45:1):0;
    if(!hum){if(!v)return;const g=ctx.createGain(),f=ctx.createBiquadFilter(),a=ctx.createOscillator(),b=ctx.createOscillator(),d=ctx.createOscillator();
      g.gain.value=0;f.type='lowpass';f.Q.value=5;f.frequency.value=200;a.type='sawtooth';a.frequency.value=41.2;b.type='sine';b.frequency.value=55;d.type='sawtooth';d.frequency.value=61.9;
      a.connect(f);d.connect(f);f.connect(g);b.connect(g);g.connect(sfxBus);a.start();b.start();d.start();hum={g,f,a,b,d};}
    const t=ctx.currentTime;hum.g.gain.setTargetAtTime(v,t,0.35);hum.f.frequency.setTargetAtTime(150+450*o+700*heat,t,0.3);
    hum.a.frequency.setTargetAtTime(41.2*(1+0.12*heat),t,0.3);hum.d.frequency.setTargetAtTime(61.9*(1+0.12*heat),t,0.3);
  }
  root.RescueAudio={setup,unlock,sfx,riftHum,music,jingle,tick,SLOTS,LABEL,FILES:SOUND_FILES,DEFAULT_PICK,versions,audition,stopAudition,loadAll,
    get mode(){return mode;},set mode(m){mode=m;try{localStorage.setItem(key,m);}catch{}apply();},
    get playing(){return playing;},set musicLevel(v){level=v;apply();}};
})(globalThis);
