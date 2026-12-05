/* 海盗金库 — every sound made in the browser (Web Audio), no sound files. A sea-shanty style tune on the teacher's big
   screen (6/8, accordion-ish lead over oom-pah bass; faster in the last minute); effects on both: chests creaking open,
   coins, a sneaky steal, the alarm when someone comes for you, a shield clang, a trap snapping, the drum roll of the
   reveal. Phones: effects only (one button: on / off). */
(root=>{
  'use strict';
  let ctx=null,master=null,musicBus=null,sfxBus=null,key='lumi-pirate-sound',phone=false,mode='all',musicLevel=0.4;
  const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch{}return null;};
  function unlock(){
    if(!ctx){const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;ctx=new AC();
      master=ctx.createGain();master.gain.value=0.9;master.connect(ctx.destination);
      const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(master);
      musicBus=ctx.createGain();musicBus.gain.value=musicLevel*0.55;musicBus.connect(comp);
      sfxBus=ctx.createGain();sfxBus.gain.value=0.8;sfxBus.connect(comp);applyMode();}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  const sfxOn=()=>phone?mode!=='off':mode!=='off';
  const musicOn=()=>!phone&&mode==='all';
  function applyMode(){if(!ctx)return;musicBus.gain.value=musicOn()?musicLevel*0.55:0;if(!musicOn())stopMusic();}

  /* building blocks */
  function tone(f,t,d,{type='triangle',v=0.3,f2=null,a=0.005,bus=sfxBus,q=0}={}){
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    let out=g;if(q){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=q;g.connect(fl);out=fl;}
    o.connect(g);out.connect(bus);o.start(t);o.stop(t+d+0.05);}
  let noiseBuf=null;
  function noise(t,d,{v=0.2,f=2000,type='bandpass',f2=null,bus=sfxBus,Q=1}={}){
    if(!noiseBuf){noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
    const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,t);fl.Q.value=Q;if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    s.connect(fl);fl.connect(g);g.connect(bus);s.start(t);s.stop(t+d+0.05);}
  const N=n=>440*Math.pow(2,(n-69)/12);
  const rand=(a,b)=>a+Math.random()*(b-a);
  const coinDing=(t,v=0.22,f=1760)=>{tone(f,t,0.09,{type:'square',v:v*0.5,q:5000});tone(f*1.5,t+0.06,0.28,{type:'square',v:v*0.45,q:6000});};

  const FX={
    tap:t=>tone(900,t,0.05,{type:'sine',v:0.12}),
    right:t=>{[72,76,79,84].forEach((n,i)=>tone(N(n),t+i*0.06,0.18,{type:'triangle',v:0.22}));},
    wrong:t=>{tone(N(52),t,0.22,{type:'sawtooth',v:0.16,q:900});tone(N(47),t+0.18,0.35,{type:'sawtooth',v:0.16,q:700});},
    chest:t=>{noise(t,0.35,{v:0.18,f:500,f2:1400,Q:6});tone(140,t,0.3,{type:'sawtooth',v:0.1,f2:260,q:600});noise(t+0.3,0.25,{v:0.25,f:6000,type:'highpass'});tone(N(84),t+0.32,0.4,{type:'sine',v:0.15});},
    coin:t=>{coinDing(t);coinDing(t+0.1,0.18,2093);},
    big:t=>{[60,64,67,72,76,79,84].forEach((n,i)=>tone(N(n),t+i*0.05,0.5,{type:'square',v:0.11,q:4000}));for(let i=0;i<6;i++)coinDing(t+0.35+i*0.07,0.14,1600+i*120);},
    lose:t=>{tone(N(67),t,0.25,{type:'triangle',v:0.2});tone(N(63),t+0.2,0.25,{type:'triangle',v:0.2});tone(N(58),t+0.4,0.6,{type:'triangle',v:0.2,f2:N(52)});noise(t+0.1,0.7,{v:0.1,f:400,f2:200,type:'lowpass'});},
    empty:t=>{tone(300,t,0.2,{type:'sine',v:0.15,f2:200});tone(250,t+0.15,0.25,{type:'sine',v:0.12,f2:160});},
    card:t=>{noise(t,0.12,{v:0.15,f:3000});[79,83,86].forEach((n,i)=>tone(N(n),t+0.05+i*0.07,0.25,{type:'sine',v:0.18}));},
    sneak:t=>{[0,1,2].forEach(i=>tone(N(50+i*2),t+i*0.14,0.12,{type:'triangle',v:0.16,q:1200}));},
    steal:t=>{noise(t,0.18,{v:0.2,f:4000,f2:1500});for(let i=0;i<5;i++)coinDing(t+0.1+i*0.05,0.12,1500+i*150);tone(N(74),t+0.35,0.3,{type:'square',v:0.08,q:3000});},
    stolen:t=>{noise(t,0.3,{v:0.22,f:2000,f2:300});tone(N(64),t,0.18,{type:'sawtooth',v:0.15,q:1200});tone(N(57),t+0.15,0.4,{type:'sawtooth',v:0.15,q:900,f2:N(50)});},
    swap:t=>{tone(400,t,0.35,{type:'sine',v:0.2,f2:1200});tone(1200,t+0.15,0.35,{type:'sine',v:0.2,f2:400});noise(t,0.4,{v:0.1,f:2500});},
    block:t=>{tone(N(88),t,0.6,{type:'square',v:0.08,q:7000});tone(N(81),t,0.6,{type:'triangle',v:0.2});noise(t,0.08,{v:0.3,f:5000});tone(N(93),t+0.08,0.5,{type:'sine',v:0.12});},
    trap:t=>{noise(t,0.06,{v:0.4,f:3000,type:'highpass'});tone(180,t,0.15,{type:'square',v:0.2,f2:70,q:1500});tone(N(76),t+0.12,0.2,{type:'triangle',v:0.15});tone(N(83),t+0.22,0.3,{type:'triangle',v:0.15});},
    alarm:t=>{for(let i=0;i<4;i++){tone(880,t+i*0.22,0.11,{type:'square',v:0.12,q:3000});tone(660,t+i*0.22+0.11,0.11,{type:'square',v:0.12,q:3000});}},
    revenge:t=>{tone(N(45),t,0.3,{type:'sawtooth',v:0.2,q:1000});[57,60,64,69].forEach((n,i)=>tone(N(n),t+0.1+i*0.06,0.3,{type:'square',v:0.1,q:3000}));noise(t,0.3,{v:0.2,f:800});},
    event:t=>{[67,72,76].forEach((n,i)=>tone(N(n),t+i*0.12,0.35,{type:'square',v:0.1,q:3500}));tone(N(79),t+0.36,0.6,{type:'square',v:0.12,q:3500});},
    tax:t=>{[0,1,2,3,4,5,6,7].forEach(i=>coinDing(t+i*0.06,0.1,2200-i*120));tone(N(48),t,0.5,{type:'triangle',v:0.2});},
    hide:t=>{tone(N(38),t,1.2,{type:'sawtooth',v:0.2,q:500});tone(N(45),t+0.05,1.2,{type:'sawtooth',v:0.12,q:600});noise(t,1.2,{v:0.1,f:200,f2:1200,type:'lowpass'});},
    count:t=>tone(N(72),t,0.15,{type:'square',v:0.12,q:3000}),
    go:t=>{[72,76,79].forEach(n=>tone(N(n),t,0.5,{type:'square',v:0.1,q:3500}));tone(N(84),t+0.12,0.6,{type:'square',v:0.12,q:3500});},
    tick:t=>tone(1400,t,0.05,{type:'square',v:0.08,q:4000}),
    tock:t=>{tone(1800,t,0.06,{type:'square',v:0.12,q:5000});tone(900,t+0.12,0.06,{type:'square',v:0.08,q:4000});},
    drum:t=>{for(let i=0;i<22;i++){const k=i/22;noise(t+i*0.07,0.08,{v:0.08+0.18*k,f:180,type:'lowpass'});}noise(t+1.55,0.9,{v:0.3,f:7000,type:'highpass'});tone(60,t+1.55,0.4,{type:'sine',v:0.4,f2:40});},
    reveal:t=>{tone(60,t,0.3,{type:'sine',v:0.4,f2:40});noise(t,0.5,{v:0.22,f:6000,type:'highpass'});tone(N(76),t+0.02,0.4,{type:'square',v:0.08,q:4000});},
    win:t=>{const m=[[67,0],[72,0.15],[76,0.3],[79,0.45],[84,0.6],[79,0.85],[84,1.0]];m.forEach(([n,d])=>tone(N(n),t+d,0.4,{type:'square',v:0.11,q:4000}));
      [48,55,60].forEach(n=>tone(N(n),t+0.6,1.2,{type:'triangle',v:0.15}));for(let i=0;i<8;i++)coinDing(t+0.6+i*0.08,0.09,1800+i*100);noise(t+0.6,1,{v:0.18,f:7000,type:'highpass'});},
    end:t=>{[72,67,64,60].forEach((n,i)=>tone(N(n),t+i*0.18,0.4,{type:'triangle',v:0.18}));},
    // the events' big moments (scenes.js)
    kraken:t=>{tone(N(28),t,2.2,{type:'sawtooth',v:0.32,q:220,f2:N(24)});tone(N(35),t+0.1,2,{type:'sawtooth',v:0.18,q:300});noise(t,2.4,{v:0.22,f:180,type:'lowpass'});
      for(let i=0;i<9;i++)tone(rand(180,420),t+0.4+i*0.17,0.12,{type:'sine',v:0.12,f2:rand(500,900)});},
    squeeze:t=>{tone(N(31),t,0.7,{type:'sawtooth',v:0.25,q:260,f2:N(26)});noise(t,0.5,{v:0.25,f:300,f2:120,type:'lowpass'});tone(N(40),t+0.35,0.5,{type:'square',v:0.1,q:400,f2:N(34)});},
    rise:t=>{noise(t,2.6,{v:0.16,f:300,f2:900,type:'lowpass'});for(let i=0;i<14;i++)tone(rand(220,600),t+i*0.16,0.1,{type:'sine',v:0.1,f2:rand(700,1300)});tone(N(43),t+0.2,2.4,{type:'triangle',v:0.12,f2:N(55)});},
    splash:t=>{noise(t,0.7,{v:0.4,f:2500,f2:500,type:'lowpass'});noise(t+0.05,0.4,{v:0.2,f:6000,type:'highpass'});tone(N(36),t,0.4,{type:'sine',v:0.25,f2:N(30)});},
    thunder:t=>{noise(t,0.12,{v:0.45,f:5000,type:'highpass'});noise(t+0.05,2.4,{v:0.4,f:260,f2:70,type:'lowpass'});noise(t+0.5,1.6,{v:0.25,f:160,f2:60,type:'lowpass'});},
  };
  const last={};
  function sfx(name){if(!ctx||!sfxOn())return;const f=FX[name];if(!f)return;const now=ctx.currentTime;if(last[name]&&now-last[name]<0.05)return;last[name]=now;try{f(now+0.01);}catch{}}

  /* ── The shanty: 6/8, bars of two dotted beats. Each 8-bar part picks chords and a melody shape; never quite the same. ── */
  let musicOnNow=null,timer=0,nextBar=0,bar=0,speed=1;
  const PROG=[[0,5,7,0],[0,3,7,5],[9,5,7,0],[0,7,9,5]],SCALE=[0,2,4,5,7,9,11,12,14,16];
  let prog=PROG[0],motif=[];
  function newPart(){prog=PROG[Math.floor(Math.random()*PROG.length)];motif=Array.from({length:6},()=>Math.floor(Math.random()*7));}
  function playBar(t){
    const bpm=(musicOnNow==='fast'?150:122),beat=60/bpm,e=beat/3*1.5;   // a dotted quarter = 3 eighths; e = one eighth
    if(bar%8===0)newPart();
    const root=50+prog[Math.floor(bar/2)%4]-(prog[Math.floor(bar/2)%4]>6?12:0),bus=musicBus;
    // oom-pah: bass on 1 and 4, chord on 2-3, 5-6
    tone(N(root-12),t,e*2.4,{type:'triangle',v:0.32,bus});tone(N(root-5),t+e*3,e*2.4,{type:'triangle',v:0.26,bus});
    for(const k of [1,2,4,5])[0,4,7].forEach(iv=>tone(N(root+12+iv),t+e*k,e*0.7,{type:'square',v:0.035,q:2200,bus}));
    // a light drum: kick on 1 & 4, tap on 3 & 6
    tone(90,t,0.12,{type:'sine',v:0.35,f2:45,bus});tone(90,t+e*3,0.12,{type:'sine',v:0.3,f2:45,bus});
    noise(t+e*2,0.05,{v:0.06,f:6000,type:'highpass',bus});noise(t+e*5,0.05,{v:0.06,f:6000,type:'highpass',bus});
    // the accordion-ish lead: two voices a third apart, on most bars
    if(bar%8!==7){const rhythm=bar%2?[0,2,3,5]:[0,1,2,3,5];
      rhythm.forEach((k,i)=>{const deg=(motif[(i+bar)%motif.length]+(bar%4===3?2:0))%SCALE.length,n=root+24+SCALE[deg];
        tone(N(n),t+e*k,e*(k===5?1.6:0.9),{type:'sawtooth',v:0.05,q:1800,bus});tone(N(n+(deg<5?4:3)),t+e*k,e*(k===5?1.6:0.9),{type:'sawtooth',v:0.03,q:1600,bus});});}
    bar++;return e*6;
  }
  function schedule(){if(!ctx||!musicOnNow)return;while(nextBar<ctx.currentTime+0.6){nextBar+=playBar(nextBar);}}
  function stopMusic(){musicOnNow=null;clearInterval(timer);timer=0;}
  function music(name){
    if(!ctx||!musicOn()){if(musicOnNow)stopMusic();return;}
    if(name===musicOnNow)return;
    if(!name){stopMusic();return;}
    const was=musicOnNow;musicOnNow=name;
    if(!was){bar=0;nextBar=ctx.currentTime+0.1;clearInterval(timer);timer=setInterval(schedule,150);schedule();}
  }

  const api={
    setup(o={}){key=o.key||key;phone=!!o.phone;if(o.music!=null)musicLevel=o.music;const v=store(key);
      mode=phone?(v==='off'?'off':'on'):(['all','sfx','off'].includes(v)?v:'all');},
    unlock,sfx,music,
    get mode(){return mode;},set mode(v){mode=v;store(key,v);applyMode();},
    get musicLevel(){return musicLevel;},set musicLevel(v){musicLevel=v;applyMode();},
    names:Object.keys(FX)
  };
  root.PirateAudio=api;
})(globalThis);
