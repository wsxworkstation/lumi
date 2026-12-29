/* 地板是岩浆 — music and sound effects, all made by the program (Web Audio): nothing to download, no rights to worry
   about. window.LavaAudio: setup({key,music}) · unlock() · mode 'all' | 'sfx' | 'off' · music('main' | 'last' | null) ·
   sfx(name) · musicLevel · playing.
   The music (the big screen only) is a volcano drum groove — big low drums, a bouncing bass and a marimba tune on a
   pentatonic scale, written while it plays so it never loops the same. music(null) cuts it dead on the spot: that is
   the signal to run for a glowing tile, so it must stop at once, not fade. 'last' (the last round) is faster. */
(root=>{
  'use strict';
  let ctx=null,master=null,musicBus=null,sfxBus=null,echoIn=null,mode='all',level=0.4,key='lumi-lava-sound',playing=null,timer=0,noiseBuf=null,song=null;
  const midi=n=>440*Math.pow(2,(n-69)/12);
  function setup(o={}){key=o.key||key;if(o.music!=null)level=o.music;try{const m=localStorage.getItem(key);if(m==='all'||m==='sfx'||m==='off')mode=m;}catch{}}
  function newMusicBus(){musicBus=ctx.createGain();musicBus.connect(master);apply();}
  function unlock(){
    if(!ctx){const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;
      try{ctx=new AC();}catch{return;}
      const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ctx.destination);
      master=ctx.createGain();master.gain.value=0.9;master.connect(comp);
      sfxBus=ctx.createGain();sfxBus.connect(master);
      echoIn=ctx.createGain();const d=ctx.createDelay(1);d.delayTime.value=0.27;const fb=ctx.createGain();fb.gain.value=0.25;const wet=ctx.createGain();wet.gain.value=0.2;
      echoIn.connect(d);d.connect(fb);fb.connect(d);d.connect(wet);wet.connect(master);
      newMusicBus();if(playing){const p=playing;playing=null;music(p);}}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function apply(){if(!ctx)return;sfxBus.gain.value=mode==='off'?0:1;musicBus.gain.value=mode==='all'?level*1.5:0;}
  const ok=()=>ctx&&ctx.state!=='closed';
  function tone(f,d,{type='sine',v=0.2,at=0,f2=0,a=0.006,bus=sfxBus,lp=0,send=0}={}){
    const t=ctx.currentTime+Math.max(0,at),o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setTargetAtTime(0.0001,t+a,Math.max(0.01,(d-a)/3.2));
    let out=o;if(lp){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=lp;o.connect(fl);out=fl;}
    out.connect(g);g.connect(bus);if(send&&echoIn){const s=ctx.createGain();s.gain.value=send;g.connect(s);s.connect(echoIn);}
    o.start(t);o.stop(t+d+0.1);
  }
  const nb=()=>{if(!noiseBuf){noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}return noiseBuf;};
  function noise(d,{v=0.2,at=0,f=1200,f2=0,q=1,type='bandpass',bus=sfxBus}={}){
    const t=ctx.currentTime+Math.max(0,at),s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=nb();s.loop=true;fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.005);g.gain.setTargetAtTime(0.0001,t+0.005,Math.max(0.01,d/3.5));
    s.connect(fl);fl.connect(g);g.connect(bus);s.start(t);s.stop(t+d+0.1);
  }
  let stepN=0,stepT=0;
  const SFX={
    tap(){tone(1500,0.04,{v:0.035});},
    count(){tone(660,0.15,{type:'triangle',v:0.1,send:0.2});tone(110,0.2,{v:0.25,f2:60});},
    go(){[60,64,67,72].forEach((n,i)=>tone(midi(n+12),0.25,{type:'square',v:0.05,at:i*0.07,lp:2600,send:0.3}));tone(90,0.5,{v:0.4,f2:40});},
    // the music stops: a record scratch, then a volcano horn
    stop(){noise(0.18,{f:2600,f2:500,q:4,v:0.25});[0,0.32].forEach(at=>{tone(midi(45),0.28,{type:'sawtooth',v:0.09,lp:1600,at:at+0.12});tone(midi(52),0.28,{type:'sawtooth',v:0.07,lp:1600,at:at+0.12});});tone(70,0.8,{v:0.35,f2:40,at:0.1});},
    // the lava arrives: a deep whoosh and rumble
    lava(){noise(1.2,{f:300,f2:90,type:'lowpass',v:0.35});tone(55,1.2,{v:0.35,f2:35});noise(0.5,{f:1800,f2:500,q:0.8,v:0.08,at:0.1});},
    claim(){tone(160,0.18,{v:0.35,f2:90});noise(0.06,{f:900,q:1,v:0.12});[76,83].forEach((n,i)=>tone(midi(n),0.25,{type:'triangle',v:0.07,at:0.06+i*0.07,send:0.3}));},
    full(){tone(220,0.18,{type:'square',v:0.05,lp:1200});tone(180,0.22,{type:'square',v:0.05,lp:1200,at:0.12});},
    safe(){[72,76,79,84].forEach((n,i)=>tone(midi(n),0.3,{type:'triangle',v:0.08,at:i*0.06,send:0.35}));},
    gold(){[72,76,79,84,88,91].forEach((n,i)=>tone(midi(n),0.35,{type:'triangle',v:0.08,at:i*0.05,send:0.4}));noise(0.4,{f:7000,type:'highpass',v:0.05,at:0.2});},
    // burned: a sizzle and a falling groan
    burn(){noise(0.9,{f:5500,q:0.6,v:0.18,type:'highpass'});tone(300,0.7,{type:'sawtooth',v:0.06,f2:80,lp:900});tone(80,0.4,{v:0.3,f2:40});},
    revive(){[60,64,67,72,76].forEach((n,i)=>tone(midi(n+12),0.18,{type:'square',v:0.035,at:i*0.05,lp:3000,send:0.3}));},
    back(){tone(400,0.3,{type:'triangle',v:0.08,f2:900,send:0.3});},
    item(){[79,83,86,91].forEach((n,i)=>tone(midi(n),0.14,{type:'square',v:0.03,at:i*0.045,lp:3400,send:0.3}));},
    boots(){noise(0.45,{f:600,f2:4200,q:0.8,v:0.12});tone(300,0.35,{type:'sawtooth',v:0.04,f2:1200,lp:2400});},
    banana(){tone(500,0.1,{type:'triangle',v:0.08,f2:300});noise(0.08,{f:1500,q:2,v:0.06,at:0.05});},
    slip(){tone(300,0.35,{type:'triangle',v:0.12,f2:1100});tone(1000,0.3,{type:'triangle',v:0.06,f2:300,at:0.3});noise(0.15,{f:700,q:1,v:0.15,at:0.55});},
    punch(){tone(140,0.2,{v:0.45,f2:55});noise(0.1,{f:1500,q:0.8,v:0.3});tone(330,0.3,{type:'triangle',v:0.06,f2:700,at:0.08,send:0.2});},
    shove(){noise(0.12,{f:700,q:1,v:0.22});tone(170,0.15,{v:0.3,f2:90});},
    whiff(){noise(0.22,{f:1600,f2:350,q:1.4,v:0.12});},
    wrong(){tone(230,0.28,{type:'triangle',v:0.12,f2:150});tone(180,0.3,{type:'triangle',v:0.08,f2:120,at:0.12});},
    drop(){tone(700,0.4,{type:'triangle',v:0.08,f2:150});noise(0.2,{f:3000,q:1,v:0.08});},
    round(){tone(110,1.2,{v:0.3,f2:100});tone(220,1,{type:'triangle',v:0.06,send:0.4});},
    last(){[0,0.25,0.5].forEach((at,i)=>[0,7].forEach(d=>tone(midi(57+d),i<2?0.18:0.7,{type:'sawtooth',v:0.06,lp:2400,at,a:0.02})));},
    // 闯关: every tile you put out is the next note of a tune
    step(){const n=[0,2,4,7,9,12,14,16,19,21][stepN++%10];clearTimeout(stepT);stepT=setTimeout(()=>{stepN=0;},1800);tone(midi(72+n),0.2,{type:'triangle',v:0.1,send:0.3});tone(midi(84+n),0.12,{type:'square',v:0.02,lp:4000});},
    heart(){[76,81,88].forEach((n,i)=>tone(midi(n),0.3,{v:0.1,at:i*0.08,send:0.4}));},
    wave(){[60,67,72,79].forEach((n,i)=>tone(midi(n+5),0.2,{type:'sawtooth',v:0.045,at:i*0.055,lp:3200,send:0.3}));noise(0.4,{f:500,f2:5000,q:0.8,v:0.08});},
    lvintro(){tone(65,1.4,{v:0.35,f2:45});[57,60,64,69].forEach((n,i)=>tone(midi(n),0.9,{type:'sawtooth',v:0.035,at:i*0.13,lp:1500,send:0.4}));},
    lvwin(){[72,76,79,84,79,84,88,91].forEach((n,i)=>tone(midi(n),0.3,{type:'square',v:0.05,at:i*0.09,lp:3600,send:0.4}));noise(1.2,{f:6000,type:'highpass',v:0.05,at:0.3});tone(110,0.6,{v:0.35,f2:55,at:0.63});},
    lvfail(){[64,61,58,52].forEach((n,i)=>tone(midi(n),0.5,{type:'sawtooth',v:0.07,at:i*0.26,lp:1300,send:0.3}));tone(60,1.8,{v:0.4,f2:30,at:0.9});noise(1.6,{f:350,f2:80,type:'lowpass',v:0.35,at:0.9});},
    call(){tone(880,0.12,{type:'square',v:0.06,lp:3000});tone(1320,0.22,{type:'square',v:0.06,at:0.12,lp:3000,send:0.3});},
    zap(){tone(1800,0.35,{type:'sawtooth',v:0.05,f2:200,lp:4000});noise(0.3,{f:4500,f2:900,q:1,v:0.12});},
    // the volcano's eye: a gasp and a deep sting when it opens, a soft drop when it shuts; a stone; a switch; all switches
    wake(){[0,0.16,0.32].forEach((at,i)=>tone(midi(58+i),0.14,{type:'square',v:0.05,at,lp:1800}));},
    eyeopen(){tone(62,1.1,{type:'sawtooth',v:0.16,f2:55,lp:700});[63,69].forEach(n=>tone(midi(n),0.9,{type:'sawtooth',v:0.05,lp:2200,send:0.4}));noise(0.35,{f:3500,f2:600,q:0.8,v:0.14});},
    eyeshut(){[67,72,76].forEach((n,i)=>tone(midi(n),0.18,{type:'triangle',v:0.09,at:i*0.05,send:0.3}));},
    stone(){tone(120,0.2,{v:0.4,f2:60});noise(0.12,{f:700,q:0.8,v:0.2});[79,84].forEach((n,i)=>tone(midi(n),0.22,{type:'triangle',v:0.08,at:0.08+i*0.07,send:0.3}));},
    press(){tone(300,0.07,{type:'square',v:0.06,f2:500,lp:2500});tone(midi(84),0.15,{type:'triangle',v:0.07,at:0.05});},
    slam(){tone(75,0.7,{v:0.6,f2:28});noise(0.45,{f:260,f2:70,type:'lowpass',v:0.5});noise(0.12,{f:1400,q:0.7,v:0.15});},
    roar(){tone(95,1.1,{type:'sawtooth',v:0.13,f2:48,lp:600,a:0.1});tone(101,1.1,{type:'sawtooth',v:0.1,f2:52,lp:500,a:0.1});noise(1,{f:320,q:1.5,v:0.2});},
    hit(){tone(210,0.09,{type:'square',v:0.05,f2:110,lp:1500});},
    tick(){tone(1175,0.07,{type:'triangle',v:0.06});},
    tock(){tone(1568,0.08,{type:'triangle',v:0.09});},
    win(){[[60,0],[64,0.12],[67,0.24],[72,0.36],[71,0.56],[72,0.68],[76,0.86]].forEach(([n,at])=>tone(midi(n+12),0.4,{type:'square',v:0.05,at,lp:3000,send:0.35}));},
    end(){[[69,0],[67,0.3],[64,0.6],[62,0.9],[64,1.3]].forEach(([n,at])=>tone(midi(n),0.6,{type:'triangle',v:0.1,at,send:0.35}));}
  };
  function sfx(name){if(!ok()||mode==='off')return;try{SFX[name]?.();}catch{}}

  /* ── The drum groove, written while it plays ── */
  const SCALE=[0,2,4,7,9];let seed=Date.now()%100000+1;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const PROGS=[[45,41,43,40],[45,43,41,43],[45,48,43,41]];
  function section(){song.prog=PROGS[Math.floor(R()*PROGS.length)];song.secBar=song.bar;
    song.motif=Array.from({length:16},(_,i)=>R()<(i%4===0?0.85:0.45)?SCALE[Math.floor(R()*5)]+(R()<0.2?12:0):null);}
  // 闯关: the same drums driven by an arcade synth line, faster from level to level: [beats a minute, arpeggio, kick on every beat]
  const LVM={lv1:[122,0.5,0],lv2:[130,0.8,1],lv3:[138,1,1],boss:[146,1,1]};
  function schedule(){
    if(!song||!ok())return;
    const fast=song.name==='last',lv=LVM[song.name],bpm=lv?lv[0]:fast?132:116;
    while(song.next<ctx.currentTime+0.3){
      const six=60/bpm/4,s=song.step,st=s%16,bar=Math.floor(s/16),at=song.next-ctx.currentTime;song.bar=bar;
      if(st===0&&bar-song.secBar>=8)section();
      const inSec=bar-song.secBar,root=song.prog[inSec%4],B=musicBus;
      // big drums: low on 1 and 3 (and a pickup), toms rolling at the end of every second bar
      if(st===0||st===8||st===14&&inSec%2)tone(90,0.4,{v:0.55,at,f2:42,bus:B});
      if(st===4||st===12){noise(0.12,{f:1200,q:0.8,v:0.14,at,bus:B});tone(180,0.12,{type:'triangle',v:0.1,at,f2:120,bus:B});}
      if(inSec%2&&st>=12)tone(220-(st-12)*25,0.14,{v:0.22,at,f2:100,bus:B});
      if(st%2===0||fast)noise(0.03,{f:8000,type:'highpass',v:st%4===2?0.035:0.018,at,bus:B});
      if(lv){const ar=[0,7,12,7,15,12,7,12][st%8];if(st%2===0||R()<lv[1]*0.6)tone(midi(root+12+ar),six*1.1,{type:'sawtooth',v:0.028,at,a:0.004,lp:900+700*(1+Math.sin(s/40)),bus:B,send:0.2});
        if(lv[2]&&st%4===0&&st%8)tone(95,0.22,{v:0.4,at,f2:45,bus:B});
        if(song.name==='boss'&&(st===0||st===6))tone(midi(root-12),six*5,{type:'sawtooth',v:0.07,at,a:0.02,lp:420,bus:B});}
      // the shaker-like bass bounce
      if([0,3,6,10].includes(st))tone(midi(root-12+(st===10?7:0)),six*1.6,{type:'triangle',v:0.17,at,lp:700,bus:B});
      // the marimba tune
      if(st%2===0){const m=song.motif[(inSec%2)*8+(st>>1)];if(m!=null)tone(midi(root+24+m),six*2.2,{type:'sine',v:0.06,at,a:0.003,bus:B,send:0.25});}
      song.step++;song.next+=six;
    }
  }
  function music(name){
    name=name||null;if(name===playing)return;playing=name;
    if(!name){clearInterval(timer);timer=0;song=null;
      // cut dead: what was already scheduled must not play on
      if(ctx){const old=musicBus;old.gain.cancelScheduledValues(ctx.currentTime);old.gain.setValueAtTime(0,ctx.currentTime);setTimeout(()=>{try{old.disconnect();}catch{}},600);newMusicBus();}
      return;}
    if(!ctx)return;
    if(song){song.name=name;return;}
    song={name,step:0,bar:0,secBar:0,next:ctx.currentTime+0.05};section();timer=setInterval(schedule,80);schedule();
  }
  root.LavaAudio={setup,unlock,sfx,music,
    get mode(){return mode;},set mode(m){mode=m;try{localStorage.setItem(key,m);}catch{}apply();},
    get playing(){return playing;},set musicLevel(v){level=v;apply();}};
})(globalThis);
