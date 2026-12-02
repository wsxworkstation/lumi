/* 喷漆大作战 — music and sound effects, all made by the program (Web Audio): nothing to download, no rights to worry
   about. window.PaintAudio:
   setup({key,music}) · unlock() (after a tap) · mode 'all' | 'sfx' | 'off' · music('main' | 'final' | null) ·
   sfx(name) · spray(on) (the hiss while my can is painting) · jingle('win'|'lose') · tick(n) · musicLevel · playing.
   The music is a street beat (boom-bap: kick, snare, swung hats, a bass line and soft keys) written while it plays:
   8-bar sections (intro, beat, hook, break) that each pick their own chords and a new little melody, so it doesn't
   loop the same way; the last 30 seconds ('final') speed it up and add more. */
(root=>{
  'use strict';
  let ctx=null,master=null,musicBus=null,sfxBus=null,echoIn=null,mode='all',level=0.4,key='lumi-paint-sound',playing=null,timer=0,noiseBuf=null,song=null,hiss=null;
  const midi=n=>440*Math.pow(2,(n-69)/12);
  function setup(o={}){key=o.key||key;if(o.music!=null)level=o.music;try{const m=localStorage.getItem(key);if(m==='all'||m==='sfx'||m==='off')mode=m;}catch{}}
  function unlock(){
    if(!ctx){const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;
      try{ctx=new AC();}catch{return;}
      const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ctx.destination);
      master=ctx.createGain();master.gain.value=0.9;master.connect(comp);
      sfxBus=ctx.createGain();sfxBus.connect(master);
      const mlp=ctx.createBiquadFilter();mlp.type='lowpass';mlp.frequency.value=7500;mlp.connect(master);
      musicBus=ctx.createGain();musicBus.connect(mlp);
      echoIn=ctx.createGain();const d=ctx.createDelay(1);d.delayTime.value=0.33;const fb=ctx.createGain();fb.gain.value=0.28;const wet=ctx.createGain();wet.gain.value=0.2;
      const elp=ctx.createBiquadFilter();elp.type='lowpass';elp.frequency.value=2400;
      echoIn.connect(d);d.connect(elp);elp.connect(fb);fb.connect(d);elp.connect(wet);wet.connect(master);
      apply();if(playing){const p=playing;playing=null;music(p);}}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function apply(){if(!ctx)return;sfxBus.gain.value=mode==='off'?0:1;musicBus.gain.value=mode==='all'?level*1.4:0;if(hiss&&mode==='off')spray(false);}
  const ok=()=>ctx&&ctx.state!=='closed';

  /* one note = oscillator → (low-pass) → envelope → bus (+ echo) */
  function tone(f,d,{type='sine',v=0.2,at=0,f2=0,a=0.006,bus=sfxBus,lp=0,lp2=0,det=0,send=0}={}){
    const t=ctx.currentTime+Math.max(0,at),o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(det)o.detune.value=det;if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setTargetAtTime(0.0001,t+a,Math.max(0.01,(d-a)/3.2));
    let out=o;if(lp){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(lp,t);if(lp2)fl.frequency.exponentialRampToValueAtTime(lp2,t+d);o.connect(fl);out=fl;}
    out.connect(g);g.connect(bus);if(send&&echoIn){const s=ctx.createGain();s.gain.value=send;g.connect(s);s.connect(echoIn);}
    o.start(t);o.stop(t+d+0.1);
  }
  const nb=()=>{if(!noiseBuf){noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}return noiseBuf;};
  function noise(d,{v=0.2,at=0,f=1200,f2=0,q=1,type='bandpass',bus=sfxBus,send=0}={}){
    const t=ctx.currentTime+Math.max(0,at),s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=nb();s.loop=true;fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.005);g.gain.setTargetAtTime(0.0001,t+0.005,Math.max(0.01,d/3.5));
    s.connect(fl);fl.connect(g);g.connect(bus);if(send&&echoIn){const e=ctx.createGain();e.gain.value=send;g.connect(e);e.connect(echoIn);}
    s.start(t);s.stop(t+d+0.1);
  }
  const SFX={
    tap(){tone(1600,0.04,{v:0.035});},
    // the can refilled: the ball rattling in the can, a hiss, a bright rising chime
    fill(){for(let i=0;i<5;i++)tone(2400+Math.random()*900,0.03,{type:'square',v:0.025,at:i*0.055,lp:5000});
      noise(0.22,{f:6000,q:0.7,v:0.08,at:0.3});[72,76,79,84].forEach((n,i)=>tone(midi(n),0.25,{type:'triangle',v:0.07,at:0.32+i*0.06,send:0.35}));},
    wrong(){tone(230,0.28,{type:'triangle',v:0.12,f2:150});tone(180,0.3,{type:'triangle',v:0.08,f2:120,at:0.12});},
    // the can runs dry: a sputter
    empty(){for(let i=0;i<4;i++)noise(0.06,{f:3500-i*600,q:1.2,v:0.1-i*0.02,at:i*0.08});tone(300,0.12,{type:'triangle',v:0.05,f2:200,at:0.3});},
    go(){[55,59,62,67].forEach((n,i)=>tone(midi(n+12),0.3,{type:'square',v:0.05,at:i*0.08,lp:2600,send:0.3}));noise(0.5,{f:500,f2:6000,q:0.6,v:0.08,at:0.32});},
    count(){tone(880,0.14,{type:'triangle',v:0.09,send:0.2});},
    join(){tone(660,0.08,{type:'triangle',v:0.06});tone(990,0.1,{type:'triangle',v:0.06,at:0.07});},
    // a new team in front: a record scratch and a stab
    lead(){noise(0.12,{f:800,f2:3500,q:4,v:0.16});noise(0.12,{f:3500,f2:700,q:4,v:0.16,at:0.13});[57,60,64].forEach(n=>tone(midi(n+12),0.35,{type:'sawtooth',v:0.035,lp:2200,at:0.28,send:0.3}));},
    // the last 30 seconds: an air horn
    final(){for(let i=0;i<3;i++)[0,7].forEach(d=>tone(midi(58+d),i<2?0.18:0.6,{type:'sawtooth',v:0.06,lp:2400,at:i*0.22,a:0.02}));},
    steal(){tone(520,0.1,{type:'square',v:0.03,f2:820,lp:2000});},
    // power orbs: one turns up, picked up, and each power's own sound
    orb(){[1568,2093,2637].forEach((f,i)=>tone(f,0.18,{v:0.025,at:i*0.06,send:0.4}));},
    pick(){[67,71,74,79].forEach((n,i)=>tone(midi(n+12),0.14,{type:'square',v:0.035,at:i*0.045,lp:3200,send:0.3}));},
    speed(){noise(0.45,{f:600,f2:4200,q:0.8,v:0.12});tone(300,0.35,{type:'sawtooth',v:0.04,f2:1200,lp:2400});},
    // the knock: a wooden mallet's 咚 and a cartoon boing · nobody hit: a swish · knocked: the 咚 on my head, then birds
    bonk(){tone(150,0.2,{v:0.4,f2:65});noise(0.07,{f:900,q:1.2,v:0.25});tone(330,0.4,{type:'triangle',v:0.07,f2:820,at:0.07,send:0.25});tone(820,0.25,{type:'triangle',v:0.04,f2:500,at:0.3});},
    // a surprise is coming: a rising three-note alarm
    event(){[0,4,7,12].forEach((d,i)=>tone(midi(67+d),0.16,{type:'square',v:0.05,at:i*0.1,lp:3000,send:0.3}));noise(0.4,{f:600,f2:3000,q:1,v:0.06,at:0.3});},
    whiff(){noise(0.24,{f:1600,f2:350,q:1.4,v:0.12});},
    knocked(){tone(130,0.22,{v:0.38,f2:58});noise(0.08,{f:800,q:1,v:0.22});
      for(let i=0;i<5;i++){tone(2300,0.07,{v:0.035,f2:3000,at:0.32+i*0.17,send:0.3});tone(2700,0.06,{v:0.03,f2:2100,at:0.4+i*0.17});}},
    bomb(){noise(0.5,{f:1200,f2:120,type:'lowpass',v:0.32,send:0.25});tone(90,0.4,{v:0.3,f2:35});noise(0.25,{f:3000,f2:800,q:1.2,v:0.1,at:0.05});},
    rocket(){noise(0.9,{f:700,f2:5000,q:3,v:0.07});tone(400,0.9,{type:'triangle',v:0.03,f2:1600});},
    firework(){noise(0.35,{f:2500,f2:600,type:'lowpass',v:0.18,send:0.3});for(let i=0;i<6;i++)noise(0.04,{f:7000,type:'highpass',v:0.05,at:0.12+i*0.06});},
    slime(){tone(180,0.25,{type:'sine',v:0.12,f2:90});tone(260,0.18,{type:'sine',v:0.08,f2:140,at:0.1});},
    roller(){noise(0.6,{f:900,f2:1800,q:1.5,v:0.08});[60,64,67].forEach((n,i)=>tone(midi(n+12),0.2,{type:'triangle',v:0.05,at:0.1+i*0.07,send:0.3}));},
    supply(){[72,76,79,84,88].forEach((n,i)=>tone(midi(n),0.3,{type:'triangle',v:0.06,at:i*0.06,send:0.4}));}
  };
  const JINGLE={
    win(){[[60,0],[64,0.12],[67,0.24],[72,0.36],[71,0.56],[72,0.68],[76,0.86]].forEach(([n,at])=>tone(midi(n+12),0.4,{type:'square',v:0.05,at,lp:3000,send:0.35}));
      [48,55,60,64].forEach(n=>tone(midi(n),1.8,{type:'sawtooth',v:0.03,lp:1400,at:0.86,a:0.05}));noise(0.3,{f:5000,q:0.8,v:0.08,at:0.86});},
    lose(){[[69,0],[67,0.32],[64,0.64],[62,0.96],[57,1.4]].forEach(([n,at])=>tone(midi(n),0.65,{type:'triangle',v:0.1,at,send:0.35}));}
  };
  const TICK=n=>tone(n<=3?1568:1175,0.07,{type:'triangle',v:n<=3?0.08:0.05});
  function sfx(name){if(!ok()||mode==='off')return;try{SFX[name]?.();}catch{}}
  function jingle(name){if(!ok()||mode==='off')return;try{JINGLE[name]?.();}catch{}}
  function tick(n){if(!ok()||mode==='off')return;try{TICK(n);}catch{}}
  /* The hiss of my own can while it paints (fades in and out). */
  function spray(on){
    if(!ok())return;on=on&&mode!=='off';
    if(on&&!hiss){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime;s.buffer=nb();s.loop=true;f.type='bandpass';f.frequency.value=5200;f.Q.value=0.6;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.05,t+0.06);s.connect(f);f.connect(g);g.connect(sfxBus);s.start(t);hiss={s,g};}
    else if(!on&&hiss){const h=hiss,t=ctx.currentTime;hiss=null;try{h.g.gain.cancelScheduledValues(t);h.g.gain.setValueAtTime(h.g.gain.value,t);h.g.gain.linearRampToValueAtTime(0,t+0.08);h.s.stop(t+0.12);}catch{}}
  }

  /* ── The street beat, written while it plays ── */
  const m7=n=>[n,n+3,n+7,n+10],M7=n=>[n,n+4,n+7,n+11],D7=n=>[n,n+4,n+7,n+10];
  const PROGS=[[m7(57),M7(53),m7(50),D7(52)],[m7(57),m7(55),M7(53),D7(52)],[m7(50),m7(57),M7(53),D7(52)],[m7(57),M7(53),M7(48),D7(52)]];
  const SECTIONS=['intro','A','B','A','break','B'];
  const SCALE=[0,3,5,7,10];   // minor pentatonic (A)
  let seed=Date.now()%100000+1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  function section(){
    song.type=SECTIONS[song.sec%SECTIONS.length];song.prog=PROGS[Math.floor(rnd()*PROGS.length)];
    const motif=[];for(let i=0;i<16;i++)motif.push(rnd()<(i%4===0?0.8:0.4)?SCALE[Math.floor(rnd()*SCALE.length)]+(rnd()<0.25?12:0):null);
    song.motif=motif;song.secBar=song.bar;
    // a kick pattern for this section (always on 1, often on the "and" of 2 and on 3)
    song.kick=[0,rnd()<0.5?6:7,rnd()<0.7?10:11,rnd()<0.4?14:-1];
  }
  function schedule(){
    if(!song||!ok())return;
    const fast=song.name==='final',bpm=fast?104:92;
    while(song.next<ctx.currentTime+0.35){
      const six=60/bpm/4,s=song.step,st=s%16,bar=Math.floor(s/16);song.bar=bar;
      if(st===0&&bar-song.secBar>=8){song.sec++;section();}
      const inSec=bar-song.secBar,ch=song.prog[inSec%4],T=song.type,swing=st%2?six*0.18:0,at=song.next-ctx.currentTime+swing;
      const beat=T!=='intro'&&T!=='break';
      // soft keys: the chord on 1 and a push on the "and" of 3
      if(st===0||st===10)ch.forEach((n,i)=>tone(midi(n+12),six*(st?5:9),{type:i%2?'sine':'triangle',v:0.022,at,a:0.01,lp:2400,bus:musicBus,send:0.25}));
      // bass: root on the kicks, a walk-up at the bar's end
      if(T!=='intro'&&(song.kick.includes(st)||st===15&&inSec%2))tone(midi(ch[0]-24+(st===15?2:0)),six*(st===15?1:2.6),{type:'triangle',v:0.16,at,lp:600,bus:musicBus});
      // drums
      if(beat||fast){
        if(song.kick.includes(st))tone(130,0.32,{v:0.5,at,f2:40,bus:musicBus});
        if(st===4||st===12){noise(0.18,{f:1800,q:0.7,v:0.16,at,bus:musicBus,send:0.1});tone(200,0.1,{type:'triangle',v:0.06,at,f2:150,bus:musicBus});}
        if(st%2===0||fast)noise(0.035,{f:8500,type:'highpass',v:st%4===2?0.04:0.022,at,bus:musicBus});
        if(T==='B'&&st===14)noise(0.12,{f:9000,type:'highpass',v:0.03,at,bus:musicBus});}
      else if(st%4===0)noise(0.04,{f:8500,type:'highpass',v:0.02,at,bus:musicBus});
      // a little hook (B sections and the break): a square lead through a filter
      if((T==='B'||T==='break'||fast&&T==='A')&&st%2===0){const m=song.motif[(inSec%2)*8+(st>>1)];
        if(m!=null)tone(midi(69+m),six*1.8,{type:'square',v:T==='break'?0.02:0.026,at,lp:1900,bus:musicBus,send:0.4});}
      // a scratch at the end of a section
      if(st===12&&inSec===7&&T!=='intro'){noise(0.09,{f:900,f2:3800,q:5,v:0.07,at,bus:musicBus});noise(0.09,{f:3800,f2:800,q:5,v:0.07,at:at+0.1,bus:musicBus});}
      song.step++;song.next+=six;
    }
  }
  function music(name){
    name=name||null;if(name===playing)return;playing=name;
    if(!name){clearInterval(timer);timer=0;song=null;return;}
    if(!ctx)return;
    if(song){song.name=name;return;}   // main → final: the same beat goes on, faster
    song={name,step:0,sec:0,bar:0,secBar:0,next:ctx.currentTime+0.12};section();timer=setInterval(schedule,90);schedule();
  }
  root.PaintAudio={setup,unlock,sfx,music,jingle,tick,spray,
    get mode(){return mode;},set mode(m){mode=m;try{localStorage.setItem(key,m);}catch{}apply();},
    get playing(){return playing;},set musicLevel(v){level=v;apply();}};
})(globalThis);
