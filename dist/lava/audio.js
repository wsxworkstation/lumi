/* 地板是岩浆 — music and sound effects, all made by the program (Web Audio): nothing to download, no rights to worry
   about. window.LavaAudio: setup({key,music}) · unlock() · mode 'all' | 'sfx' | 'off' · music('main' | 'last' | null) ·
   sfx(name) · musicLevel · playing · NAMES (for the
   listening page). 闯关 mini-games each have their own music, music('g9:2') = the kind of floor and its difficulty 0–3,
   and 'gate' is the calm loop while everyone answers at the door.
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
  let stepN=0,stepT=0,chargeN=0;
  function tier(k){for(let i=0;i<k;i++){noise(0.35,{f:500,f2:2600,q:0.9,v:0.14,at:i*0.24});tone(midi(45+i*5),0.5,{type:'sawtooth',v:0.07,lp:1500,at:i*0.24,send:0.3});tone(85,0.25,{v:0.4,f2:45,at:i*0.24});}
    [0,4,7].forEach(d=>tone(midi(57+k*2+d-(k>2&&d===4?1:0)),0.9,{type:'sawtooth',v:0.035,at:k*0.24,lp:2200,send:0.4}));}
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
    // the door after a wave: stone falls shut; one more right answer (each a step higher); it grinds open
    gate(){tone(70,0.9,{v:0.5,f2:36});noise(0.35,{f:300,f2:90,type:'lowpass',v:0.4});noise(0.5,{f:2400,q:6,v:0.05,at:0.05});[67,62].forEach((n,i)=>tone(midi(n),0.7,{type:'triangle',v:0.08,at:0.25+i*0.18,send:0.5}));chargeN=0;},
    charge(){const n=[0,2,4,7,9,12,14,16][Math.min(7,chargeN++)];tone(midi(67+n),0.4,{type:'triangle',v:0.1,send:0.5});tone(midi(79+n),0.25,{v:0.05,at:0.04,send:0.4});noise(0.15,{f:3000,f2:7000,q:2,v:0.03});},
    open(){noise(0.9,{f:180,f2:420,type:'lowpass',v:0.4});tone(48,0.9,{v:0.35,f2:80});[60,64,67,72,76].forEach((n,i)=>tone(midi(n),0.8,{type:'sawtooth',v:0.035,at:0.25+i*0.05,lp:2400,send:0.5}));},
    // before a level: one more flame for each difficulty; Inferno: a siren over a deep drone
    tier1(){tier(1);},tier2(){tier(2);},tier3(){tier(3);},
    tier4(){tone(41,2.4,{type:'sawtooth',v:0.16,f2:39,lp:300,a:0.3});[0,0.6,1.2].forEach(at=>{tone(330,0.55,{type:'sawtooth',v:0.05,f2:620,lp:1800,at,a:0.05,send:0.4});tone(75,0.4,{v:0.5,f2:38,at});});noise(2,{f:200,f2:900,type:'lowpass',v:0.22});[57,58,64].forEach(n=>tone(midi(n),1.2,{type:'sawtooth',v:0.04,at:1.5,lp:1500,send:0.5}));},
    over(){[57,56,52,45].forEach((n,i)=>tone(midi(n),0.9,{type:'sawtooth',v:0.07,at:i*0.38,lp:900,send:0.4}));tone(55,2.6,{v:0.4,f2:27,at:1.1});},
    // the last ten seconds: a hard wooden tick, two on the last three
    hurry(){tone(1900,0.05,{type:'square',v:0.05,lp:5000});tone(820,0.08,{type:'triangle',v:0.12});},
    hurry3(){[0,0.14].forEach(at=>{tone(2300,0.05,{type:'square',v:0.06,lp:5000,at});tone(980,0.09,{type:'triangle',v:0.14,at});});},
    warn(){[0,0.18].forEach(at=>tone(740,0.13,{type:'square',v:0.05,lp:2400,at}));},
    // the snake: a rattle, and its bite
    hiss(){for(let i=0;i<9;i++)noise(0.05,{f:5200+i%2*1400,q:3,v:0.05+i*0.006,at:i*0.055});noise(0.6,{f:6500,f2:3800,q:0.7,v:0.09,at:0.45});},
    bite(){noise(0.07,{f:2600,q:1,v:0.4});tone(190,0.16,{type:'square',v:0.12,f2:60,lp:1200});noise(0.07,{f:1400,q:1,v:0.35,at:0.11});noise(0.7,{f:5500,q:0.6,v:0.12,type:'highpass',at:0.18});},
    // the eye: caught moving; it only pretended to wake
    stare(){[74,75,80].forEach(n=>tone(midi(n),0.7,{type:'sawtooth',v:0.05,lp:3000,send:0.4}));tone(90,0.5,{v:0.4,f2:40});noise(0.6,{f:5500,q:0.6,v:0.12,type:'highpass',at:0.1});},
    fake(){[70,66,62].forEach((n,i)=>tone(midi(n),0.16,{type:'square',v:0.045,at:i*0.13,f2:midi(n)*0.93,lp:1700}));tone(midi(50),0.4,{type:'triangle',v:0.12,at:0.42,f2:midi(43)});},
    crumble(){for(let i=0;i<6;i++)noise(0.06+0.02*i,{f:900-i*110,q:1.5,v:0.18,at:i*0.06+Math.random()*0.03});tone(110,0.5,{v:0.25,f2:45,at:0.2});},
    // switches: the next number unlocks; they are about to jump; a locked one
    unlock(){tone(1500,0.04,{type:'square',v:0.05});noise(0.05,{f:3200,q:4,v:0.12,at:0.05});[79,86].forEach((n,i)=>tone(midi(n),0.35,{type:'triangle',v:0.09,at:0.09+i*0.09,send:0.4}));},
    jump(){noise(0.45,{f:500,f2:4500,q:1.2,v:0.14});[60,67,74].forEach((n,i)=>tone(midi(n),0.12,{type:'square',v:0.045,at:i*0.07,lp:2600}));},
    locked(){[0,0.12].forEach(at=>tone(140,0.1,{type:'square',v:0.1,lp:900,at}));noise(0.5,{f:5500,q:0.6,v:0.12,type:'highpass',at:0.1});},
    // lasers start up, and turn round
    laseron(){tone(90,1.1,{type:'sawtooth',v:0.09,f2:880,lp:2600,a:0.1});noise(0.4,{f:2000,f2:6000,q:2,v:0.07,at:0.75});},
    turn(){tone(700,0.35,{type:'sawtooth',v:0.05,f2:240,lp:2400});tone(240,0.35,{type:'sawtooth',v:0.05,f2:700,lp:2400,at:0.32});},
    // a wall of lava sets off; the way lights up; your colour changes; the colours go dark; a call that says NOT
    surge(){noise(1,{f:180,f2:1500,type:'lowpass',v:0.5});tone(60,0.9,{v:0.4,f2:95,a:0.1});},
    glow(){[0,4,7,11,14].forEach((n,i)=>tone(midi(76+n),0.7,{v:0.1,at:i*0.07,send:0.5}));},
    swap(){[[67,0],[74,0.1],[70,0.2],[79,0.3]].forEach(([n,at])=>tone(midi(n),0.2,{type:'square',v:0.09,at,lp:3200,send:0.3}));noise(0.3,{f:900,f2:5000,q:1,v:0.15});},
    veil(){tone(700,0.5,{type:'triangle',v:0.22,f2:220,send:0.4});noise(0.4,{f:4000,f2:500,q:0.8,v:0.12});},
    callnot(){[0,0.16].forEach(at=>tone(330,0.13,{type:'square',v:0.13,lp:1800,at}));tone(247,0.35,{type:'square',v:0.13,lp:1500,at:0.32,send:0.3});},
    squash(){tone(80,0.5,{v:0.6,f2:30});noise(0.2,{f:500,q:0.8,v:0.4});tone(420,0.35,{type:'triangle',v:0.09,f2:140,at:0.08});},
    tick(){tone(1175,0.07,{type:'triangle',v:0.06});},
    tock(){tone(1568,0.08,{type:'triangle',v:0.09});},
    win(){[[60,0],[64,0.12],[67,0.24],[72,0.36],[71,0.56],[72,0.68],[76,0.86]].forEach(([n,at])=>tone(midi(n+12),0.4,{type:'square',v:0.05,at,lp:3000,send:0.35}));},
    // the results: a stone sinks; the drums before the last one; everybody hops; the volcano; an award turns over
    sink(){tone(210,0.5,{type:'triangle',v:0.16,f2:70});noise(0.5,{f:900,f2:250,q:0.8,v:0.2,at:0.08});[520,640,780].forEach((f,i)=>tone(f,0.08,{v:0.06,at:0.3+i*0.09,f2:f*1.4}));},
    drum(){for(let i=0;i<34;i++){const k=i/34;noise(0.06,{f:240+k*200,q:0.9,type:'lowpass',v:0.1+k*0.32,at:i*0.052});}tone(62,2,{v:0.1,f2:92,a:1.4});tone(80,0.7,{v:0.55,f2:36,at:1.85});},
    hop(){tone(260,0.22,{type:'triangle',v:0.16,f2:620});tone(150,0.16,{v:0.3,f2:80,at:0.42});noise(0.07,{f:800,q:1,v:0.12,at:0.42});},
    erupt(){noise(2.6,{f:140,f2:700,type:'lowpass',v:0.55});tone(50,2.2,{v:0.5,f2:30});noise(0.5,{f:1600,f2:300,q:0.7,v:0.2});for(let i=0;i<7;i++)noise(0.12,{f:2200+i*500,q:2,v:0.07,at:0.35+i*0.2});},
    flip(){noise(0.14,{f:700,f2:1700,q:1,v:0.16});tone(130,0.2,{v:0.4,f2:70,at:0.2});[76,81,85,88].forEach((n,i)=>tone(midi(n),0.4,{type:'triangle',v:0.1,at:0.26+i*0.06,send:0.45}));},
    end(){[[69,0],[67,0.3],[64,0.6],[62,0.9],[64,1.3]].forEach(([n,at])=>tone(midi(n),0.6,{type:'triangle',v:0.1,at,send:0.35}));}
  };
  // measured against the music: the short cues need this much more to be heard over it
  const VOL={sink:2.2,warn:3,step:2.5,press:3,hurry:5,hurry3:1.6,jump:2.5,charge:2.2,wave:2.5,hiss:2.5,turn:2.5,wake:2.5,zap:4,hit:4,tock:4,tick:3,item:2,back:2.5,revive:2,drop:2,call:2,eyeshut:1.7,win:1.6,wrong:1.5,whiff:3,boots:2.5,banana:3,slip:1.6,laseron:1.4,full:1.6,unlock:1.5};
  function sfx(name){if(!ok()||mode==='off')return;const b=sfxBus;
    try{if(VOL[name]){sfxBus=ctx.createGain();sfxBus.gain.value=VOL[name];sfxBus.connect(b);}SFX[name]?.();}catch{}sfxBus=b;}

  /* ── The drum groove, written while it plays ── */
  const SCALE=[0,2,4,7,9];let seed=Date.now()%100000+1;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const PROGS=[[45,41,43,40],[45,43,41,43],[45,48,43,41]];
  function section(){song.prog=PROGS[Math.floor(R()*PROGS.length)];song.secBar=song.bar;
    song.motif=Array.from({length:16},(_,i)=>R()<(i%4===0?0.85:0.45)?SCALE[Math.floor(R()*5)]+(R()<0.2?12:0):null);}
  /* The mini-games: bpm at Easy, four roots, the arpeggio (16 steps, null = rest), its sound, and what makes it that game */
  const STYLE={
    g9:{bpm:112,prog:[45,46,45,43],arp:[0,null,1,0,null,4,3,1,0,null,1,0,7,null,6,4],w:'triangle',v:0.09,lp:1800,x:'rattle'},   // slithering half steps, a rattle
    g12:{bpm:100,prog:[45,45,41,44],arp:[0,null,null,3,null,null,7,null,6,null,null,3,null,2,null,null],w:'triangle',v:0.13,lp:1400,x:'tiptoe'},   // on tiptoe
    g11:{bpm:118,prog:[45,48,50,52],arp:[0,3,5,7,10,12,15,17,3,5,7,10,12,15,17,19],w:'square',v:0.035,lp:2200,x:'rise'},   // always climbing
    g13:{bpm:108,prog:[45,50,43,48],arp:[12,null,7,null,12,null,7,null,15,null,7,null,14,12,7,null],w:'square',v:0.035,lp:2600,x:'clock'},   // clockwork
    g7:{bpm:126,prog:[45,45,41,43],arp:[0,0,12,0,0,10,0,12,0,0,12,0,15,12,10,7],w:'sawtooth',v:0.05,lp:1500,x:'techno'},
    g10:{bpm:92,prog:[40,40,41,38],arp:[0,null,null,null,0,null,1,null,0,null,null,null,6,null,5,1],w:'sawtooth',v:0.07,lp:700,x:'taiko'},
    g2:{bpm:116,prog:[45,43,48,50],arp:[0,null,12,null,7,null,12,10,null,7,null,3,5,null,7,null],w:'square',v:0.035,lp:2000,x:'rattle'},   // hopping
    g3:{bpm:122,prog:[40,43,45,43],arp:[0,0,7,0,12,0,7,0,0,0,10,0,12,10,7,3],w:'sawtooth',v:0.045,lp:1300,x:'rise'},   // surf
    g4:{bpm:88,prog:[45,41,48,43],arp:[12,null,null,15,null,null,19,null,null,15,null,null,14,null,null,null],w:'triangle',v:0.12,lp:2200,x:'tiptoe'},   // a music box
    g5:{bpm:120,prog:[48,45,41,43],arp:[0,null,4,null,7,null,12,7,null,4,null,7,16,null,12,null],w:'square',v:0.035,lp:2600,x:'clock'},   // a happy one
    g6:{bpm:128,prog:[43,48,43,50],arp:[0,4,7,null,12,null,7,4,0,4,7,null,14,12,7,null],w:'square',v:0.035,lp:2800,x:'rattle'},   // musical chairs
    g8:{bpm:84,prog:[45,50,43,48],arp:[0,null,null,null,7,null,null,null,12,null,null,null,10,null,7,null],w:'triangle',v:0.13,lp:1300,x:'tiptoe'}};   // a quiz show, thinking
  function mini(S,lvl,at,st,bar,six){
    const B=musicBus,root=S.prog[bar%4],hot=lvl/3,n=S.arp[st],lead=bar%8>=4;
    if(n!=null)tone(midi(root+12+n),six*(S.x==='tiptoe'?0.8:1.2),{type:S.w,v:S.v,at,a:0.004,lp:S.lp*(1+hot*0.8),bus:B,send:0.25});
    if([0,3,8,11].includes(st))tone(midi(root-12),six*2,{type:'triangle',v:0.2,at,lp:600,bus:B});
    if(S.x==='taiko'){if([0,6,8].includes(st)||lvl>1&&st===14)tone(st?84:66,0.5,{v:0.6,at,f2:38,bus:B});if(st===0)[0,7].forEach(d=>tone(midi(root+d),six*7,{type:'sawtooth',v:0.05,at,a:0.05,lp:700+lvl*200,bus:B,send:0.3}));}
    else if(S.x!=='tiptoe'||lvl){if(st%(S.x==='techno'||lvl>1?4:8)===0)tone(95,0.3,{v:0.5,at,f2:44,bus:B});}
    if((st===4||st===12)&&S.x!=='tiptoe')noise(0.12,{f:1300,q:0.8,v:0.13,at,bus:B});
    if(S.x==='tiptoe'&&(st===4||st===12))noise(0.03,{f:2600,q:3,v:0.12,at,bus:B});   // finger clicks
    if(S.x==='rattle'&&st%2&&(bar%2||lvl))noise(0.035,{f:6200,q:2,v:0.045,at,bus:B});
    if(S.x==='clock'){tone(st%8?2100:1500,0.03,{type:'square',v:st%2?0:0.03,at,bus:B});if(st===0)tone(midi(root+36),0.7,{v:0.05,at,bus:B,send:0.5});}
    if(st%2===0&&(lvl||S.x==='techno'))noise(0.03,{f:8500,type:'highpass',v:0.025,at,bus:B});
    if(st===0&&bar%8===7)noise(six*16,{f:400,f2:5000,q:0.8,v:0.05,at,bus:B});   // a sweep into every eighth bar
    // the tune, on the second half of every eight bars; from Hard on with an octave under it, on Inferno a siren too
    if(lead&&st%2===0){const m=song.motif[(bar%2)*8+(st>>1)];if(m!=null){tone(midi(root+24+m),six*2,{type:'square',v:0.035,at,lp:2800,bus:B,send:0.35});if(lvl>1)tone(midi(root+12+m),six*2,{type:'sawtooth',v:0.03,at,lp:1400,bus:B});}}
    if(lvl===3&&st===0&&bar%4===2)tone(midi(root+19),six*14,{type:'sawtooth',v:0.028,at,a:0.2,f2:midi(root+25),lp:1600,bus:B,send:0.3});
  }
  // at the door: soft chords, a slow music box and a clock far away; nothing that hurries anybody
  function calm(at,st,bar,six){
    const B=musicBus,c=[[45,60,64,67],[41,57,60,64],[48,55,60,64],[43,55,59,62]][bar%4];
    if(st===0)c.forEach((n,i)=>tone(midi(n+(i?0:0)),six*17,{type:'triangle',v:i?0.035:0.09,at,a:0.35,lp:900,bus:B,send:0.3}));
    if(st%4===2&&R()<0.7)tone(midi(c[1+Math.floor(R()*3)]+12*(R()<0.4?2:1)),six*5,{v:0.045,at,bus:B,send:0.5});
    if(st===0||st===8)tone(st?900:1100,0.03,{type:'triangle',v:0.03,at,bus:B});
  }
  function schedule(){
    if(!song||!ok())return;
    const fast=song.name==='last',[gk,gl]=String(song.name).split(':'),S=STYLE[gk],bpm=S?S.bpm+gl*9:gk==='gate'?76:fast?132:116;
    while(song.next<ctx.currentTime+0.3){
      const six=60/bpm/4,s=song.step,st=s%16,bar=Math.floor(s/16),at=song.next-ctx.currentTime;song.bar=bar;
      if(st===0&&bar-song.secBar>=8)section();
      if(S||gk==='gate'){if(S)mini(S,Number(gl)||0,at,st,bar,six);else calm(at,st,bar,six);song.step++;song.next+=six;continue;}
      const inSec=bar-song.secBar,root=song.prog[inSec%4],B=musicBus;
      // big drums: low on 1 and 3 (and a pickup), toms rolling at the end of every second bar
      if(st===0||st===8||st===14&&inSec%2)tone(90,0.4,{v:0.55,at,f2:42,bus:B});
      if(st===4||st===12){noise(0.12,{f:1200,q:0.8,v:0.14,at,bus:B});tone(180,0.12,{type:'triangle',v:0.1,at,f2:120,bus:B});}
      if(inSec%2&&st>=12)tone(220-(st-12)*25,0.14,{v:0.22,at,f2:100,bus:B});
      if(st%2===0||fast)noise(0.03,{f:8000,type:'highpass',v:st%4===2?0.035:0.018,at,bus:B});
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
    if(song){if(song.name.split(':')[0]!==name.split(':')[0]){song.step=0;song.bar=song.secBar=0;song.next=Math.max(song.next,ctx.currentTime+0.05);section();}song.name=name;return;}
    song={name,step:0,bar:0,secBar:0,next:ctx.currentTime+0.05};section();timer=setInterval(schedule,80);schedule();
  }
  root.LavaAudio={names:Object.keys(SFX),setup,unlock,sfx,music,
    get mode(){return mode;},set mode(m){mode=m;try{localStorage.setItem(key,m);}catch{}apply();},
    get playing(){return playing;},set musicLevel(v){level=v;apply();}};
})(globalThis);
