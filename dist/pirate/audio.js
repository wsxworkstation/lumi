/* 海盗金库 — sound, made in the browser (Web Audio), plus room for Codex's sound files (dist/pirate/sound/, FILES below).
   2026-12-06, the user: effects scary and thrilling, of the sea; the music gentle — the ocean, birds, ethereal.
   · Music (the teacher's big screen only): waves all the time, a slow pad, no drums. Style A 海边竖琴 (harp, a flute,
     gulls); style B 深海空灵 (glassy bells, whales, bubbles). The last 60 s stay gentle, only a little more mysterious
     (minor chords, a low drone, wind). Written while it plays: new chords every 8 bars, a new tune every 4.
   · Effects (both): the deep — foghorns, growls, creaking hulls, splashes, thunder, horror stings — and bubbly, watery
     versions of the happy ones. Most have two versions; PICK says which the game uses; the listening page sound.html
     plays them all. Phones: effects only (one button: on / off). */
(root=>{
  'use strict';
  let ctx=null,master=null,musicBus=null,sfxBus=null,S=null,M=null,key='lumi-pirate-sound',phone=false,mode='all',musicLevel=0.4;
  const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch{}return null;};
  const MUSIC_K=1.1;   // the music bus: the slider (0–1) × this
  function impulse(sec){   // a soft, dark hall: decaying noise that gets duller as it fades
    const n=Math.floor(ctx.sampleRate*sec),b=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){const a=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const k=0.15+0.75*(i/n);y=y*k+(Math.random()*2-1)*(1-k);a[i]=y*Math.pow(1-i/n,2.4)*1.6;}}
    return b;}
  function busPair(out,ir,wetV){const dry=ctx.createGain(),wet=ctx.createGain(),cv=ctx.createConvolver();cv.buffer=ir;wet.gain.value=wetV;dry.connect(out);wet.connect(cv);cv.connect(out);return {dry,wet};}
  function unlock(){
    if(!ctx){const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;ctx=new AC();
      master=ctx.createGain();master.gain.value=0.9;master.connect(ctx.destination);
      const comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;comp.knee.value=8;comp.connect(master);
      musicBus=ctx.createGain();musicBus.connect(comp);sfxBus=ctx.createGain();sfxBus.gain.value=0.85;sfxBus.connect(comp);
      const ir=impulse(3.6);M=busPair(musicBus,ir,1);S=busPair(sfxBus,ir,1);api.ctx=ctx;applyMode();preload();}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  const sfxOn=()=>mode!=='off';
  const musicOn=()=>!phone&&mode==='all';
  function applyMode(){if(!ctx)return;musicBus.gain.value=musicOn()?musicLevel*MUSIC_K*(bt?0.25:1):0;if(!musicOn())stopMusic();if(!sfxOn())battle(false);}

  /* ── building blocks. o.bus: {dry, wet}; o.w: how much goes to the reverb ── */
  function env(p,t,d,v,a,hold){p.setValueAtTime(0.0001,t);if(a>0.04)p.linearRampToValueAtTime(v,t+a);else p.exponentialRampToValueAtTime(v,t+a);
    if(hold>0)p.setValueAtTime(v,t+a+hold);p.exponentialRampToValueAtTime(0.0001,t+Math.max(d,a+hold+0.03));}
  function route(node,B,w,pan){let n=node;if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;node.connect(p);n=p;}
    n.connect(B.dry);if(w){const s=ctx.createGain();s.gain.value=w;n.connect(s);s.connect(B.wet);}}
  function tone(f,t,d,{type='triangle',v=0.3,f2=null,g2=0,a=0.005,hold=0,bus=null,w=0,q=0,vib=null,pts=null,pan=0}={}){
    const B=bus||S,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
    if(pts)for(const [dt,ff] of pts)o.frequency.linearRampToValueAtTime(ff,t+dt);
    else if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+(g2||d));
    if(vib){const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=vib[0];lg.gain.value=vib[1];l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+d+0.1);}
    env(g.gain,t,d,v,a,hold);o.connect(g);let out=g;
    if(q){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=q;g.connect(fl);out=fl;}
    route(out,B,w,pan);o.start(t);o.stop(t+d+0.1);}
  let noiseBuf=null;
  function noise(t,d,{v=0.2,f=2000,type='bandpass',f2=null,fpts=null,Q=1,a=0.01,hold=0,bus=null,w=0,pan=0}={}){
    if(!noiseBuf){noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const x=noiseBuf.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;}
    const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.Q.value=Q;fl.frequency.setValueAtTime(f,t);
    if(fpts)for(const [dt,ff] of fpts)fl.frequency.linearRampToValueAtTime(ff,t+dt);else if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);
    env(g.gain,t,d,v,a,hold);s.connect(fl);fl.connect(g);route(g,bus||S,w,pan);s.start(t,Math.random()*1.5);s.stop(t+d+0.1);}
  const N=n=>440*Math.pow(2,(n-69)/12);
  const rand=(a,b)=>a+Math.random()*(b-a);
  const pick=a=>a[Math.floor(Math.random()*a.length)];

  // sounds of the sea
  const bub=(t,f,v=0.12,w=0.2,bus)=>tone(f,t,0.09,{type:'sine',v,f2:f*2.4,g2:0.07,w,bus,pan:rand(-0.4,0.4)});
  function bubbles(t,n,span,lo,hi,v=0.1,dir=0,bus){for(let i=0;i<n;i++){const k=i/Math.max(1,n-1),c=dir>0?lo+(hi-lo)*k:dir<0?hi-(hi-lo)*k:rand(lo,hi);bub(t+rand(0,span)*(dir?k:1),c*rand(0.9,1.1),v*rand(0.6,1),0.25,bus);}}
  function wave(t,d,v,bus,lo=260,hi=1100,w=0.25){
    noise(t,d,{v,type:'lowpass',f:lo,fpts:[[d*0.45,hi],[d,lo]],a:d*0.42,bus,w,pan:rand(-0.5,0.5)});
    noise(t+d*0.3,d*0.45,{v:v*0.22,type:'highpass',f:3500,a:d*0.15,bus,w});}   // the foam at the top
  const boom=(t,v=0.55,f=95,f2=30,d=1)=>{tone(f,t,d,{type:'sine',v,f2,w:0.3});noise(t,d*0.6,{v:v*0.45,type:'lowpass',f:220,f2:60,w:0.3});};
  function splash(t,v=0.4){noise(t,0.9,{v,type:'lowpass',f:3800,f2:350,w:0.35});noise(t,0.35,{v:v*0.5,type:'highpass',f:5000,w:0.3});tone(70,t,0.35,{type:'sine',v:v*0.7,f2:40});
    for(let i=0;i<7;i++)bub(t+0.25+rand(0,0.6),rand(500,1200),0.07);}
  const metal=(t,f,v=0.2,d=1.4,w=0.35)=>[1,2.32,4.25,6.63,8.1].forEach((r,i)=>tone(f*r,t,d/(1+i*0.6),{type:'sine',v:v/(1+i*0.7),w}));
  function growl(t,d,f=48,v=0.3,w=0.4){[1,1.013,0.5].forEach((m,i)=>tone(f*m,t,d,{type:'sawtooth',v:v*(i===2?0.8:0.5),a:0.12,hold:d*0.4,q:420,vib:[rand(5,8),f*m*0.07],w}));
    noise(t,d,{v:v*0.35,type:'bandpass',f:180,Q:2,a:0.1,hold:d*0.3,w});}
  const creak=(t,d,v=0.12,f0=22,f1=42)=>{tone(f0,t,d,{type:'sawtooth',v,f2:f1,q:0,a:0.05,hold:d*0.5,w:0.25});noise(t,d,{v:v*0.6,type:'bandpass',f:900,Q:9,fpts:[[d*0.5,1300],[d,700]],a:0.05,hold:d*0.4,w:0.2});};
  const horn=(t,d,f=73,v=0.25)=>{[1,1.5,2.004].forEach((m,i)=>tone(f*m,t,d,{type:'sawtooth',v:v/(1+i),a:0.35,hold:d-0.9,q:520,vib:[0.6,1.2],w:0.55}));};
  function stinger(t,v=0.22,d=1.8){[57,58,63,64,69,70].forEach(n=>tone(N(n)*rand(0.997,1.003),t,d,{type:'sawtooth',v:v/5,a:0.015,q:2600,w:0.55,pan:rand(-0.5,0.5)}));
    tone(N(33),t,d,{type:'sawtooth',v:v*0.6,a:0.01,q:400,w:0.3});boom(t,v*1.2,80,28,1.2);}
  const riser=(t,d,v=0.15)=>{noise(t,d,{v,type:'highpass',f:300,f2:6000,a:d*0.85,w:0.3});[45,52].forEach(n=>tone(N(n),t,d,{type:'sawtooth',v:v*0.5,f2:N(n+7),a:d*0.8,q:1500,w:0.4}));};
  const heart=(t,v=0.4)=>{tone(62,t,0.18,{type:'sine',v,f2:38});tone(58,t+0.22,0.22,{type:'sine',v:v*0.8,f2:34});};
  const crack=(t,v=0.4)=>{noise(t,0.09,{v,type:'highpass',f:2500,w:0.4});tone(140,t,0.12,{type:'square',v:v*0.4,f2:50,q:1800});};
  const coinDing=(t,v=0.2,f=1760)=>{tone(f,t,0.09,{type:'square',v:v*0.5,q:5000});tone(f*1.5,t+0.06,0.32,{type:'square',v:v*0.42,q:6000,w:0.2});};
  const bell=(t,f,v=0.1,d=2.6,w=0.5,bus)=>{tone(f,t,d,{type:'sine',v,w,bus});tone(f*2.76,t,d*0.35,{type:'sine',v:v*0.28,w,bus});tone(f*5.4,t,d*0.15,{type:'sine',v:v*0.12,w,bus});};
  function gull(t,v=0.05,bus=null,w=0.5){const pan=rand(-0.7,0.7),n=2+Math.floor(Math.random()*2);for(let k=0;k<n;k++){const t0=t+k*rand(0.26,0.4),f=rand(1450,1750);
    tone(f,t0,0.34,{type:'triangle',v,a:0.02,pts:[[0.07,f*1.42],[0.32,f*0.82]],q:3200,bus,w,pan});noise(t0,0.28,{v:v*0.25,f:2600,Q:4,bus,w,pan});}}
  function whale(t,v=0.06,bus=null){const f=rand(130,190);tone(f,t,3.6,{type:'sine',v,a:0.7,hold:1.6,pts:[[1.3,f*2.1],[2.5,f*1.45],[3.6,f*1.12]],vib:[3.5,4],bus,w:0.9,pan:rand(-0.5,0.5)});
    tone(f*2,t+0.1,3.2,{type:'sine',v:v*0.3,a:0.8,hold:1.2,pts:[[1.3,f*4.2],[2.4,f*2.9],[3.2,f*2.3]],bus,w:0.9});}

  /* ── the effects: name → versions ── */
  const SFX={
    tap:[t=>bub(t,700,0.3,0.1)],
    right:[t=>{bubbles(t,6,0.25,500,1400,0.08,1);[74,78,81,86].forEach((n,i)=>bell(t+0.05+i*0.07,N(n),0.09,1.2,0.35));}],
    wrong:[t=>{metal(t,N(40),0.22,2.2,0.5);tone(N(46),t+0.05,1.2,{type:'sawtooth',v:0.08,q:700,w:0.5});tone(N(52),t+0.05,1.2,{type:'sawtooth',v:0.07,q:700,w:0.5});},
           t=>{tone(260,t,0.35,{type:'sine',v:0.3,f2:70});noise(t,0.4,{v:0.2,type:'lowpass',f:700,f2:150,w:0.3});growl(t+0.1,0.7,52,0.18);}],
    chest:[t=>{creak(t,0.45,0.12,26,48);tone(90,t+0.42,0.25,{type:'sine',v:0.35,f2:50});noise(t+0.42,0.12,{v:0.2,type:'lowpass',f:900});noise(t+0.5,0.4,{v:0.12,type:'highpass',f:6500,w:0.3});bell(t+0.5,N(86),0.08,1.2);},
           t=>{creak(t,0.75,0.13,18,34);noise(t+0.7,0.15,{v:0.22,type:'lowpass',f:600});bub(t+0.85,900,0.1);bub(t+1.05,1200,0.08);bell(t+0.75,N(81),0.07,1.5);}],
    coin:[t=>{coinDing(t);coinDing(t+0.1,0.16,2093);bub(t+0.05,1100,0.05);}],
    big:[t=>{[62,66,69,74,78,81].forEach((n,i)=>tone(N(n),t,2,{type:'triangle',v:0.05,a:0.3,hold:0.6,w:0.6}));for(let i=0;i<9;i++)coinDing(t+0.15+i*0.07,0.12,1600+i*110);splash(t+0.05,0.18);}],
    lose:[t=>{bell(t,N(45),0.22,2.4,0.6);bubbles(t+0.2,10,1.2,900,250,0.08,-1);tone(N(50),t+0.3,1.4,{type:'triangle',v:0.12,f2:N(38),w:0.4});},
          t=>{wave(t,1.6,0.35,null,400,2600,0.3);growl(t+0.4,1.2,44,0.2);}],
    empty:[t=>{tone(180,t,0.22,{type:'sine',v:0.25,f2:120});tone(140,t+0.12,0.25,{type:'sine',v:0.18,f2:90});bub(t+0.4,1300,0.08,0.7);}],
    card:[t=>{noise(t,0.6,{v:0.08,type:'highpass',f:4000,f2:9000,w:0.5});[81,86,90].forEach((n,i)=>bell(t+i*0.08,N(n),0.06,1.4));bub(t,600,0.08);}],
    sneak:[t=>{[0,1,2,3].forEach(i=>tone(N(38+i),t+i*0.22,0.18,{type:'triangle',v:0.2,q:700,w:0.35}));creak(t+0.1,0.8,0.06,20,30);},
           t=>{[0,0.5].forEach(d=>noise(t+d,0.45,{v:0.22,f:1800,Q:5,a:0.2,w:0.5}));tone(N(35),t,1.1,{type:'sawtooth',v:0.1,q:300,a:0.3,w:0.4});}],
    steal:[t=>{noise(t,0.45,{v:0.22,type:'highpass',f:1500,f2:7000,a:0.05,w:0.3});metal(t+0.38,N(84),0.08,1.2);for(let i=0;i<5;i++)coinDing(t+0.45+i*0.05,0.1,1500+i*150);},
           t=>{noise(t,0.3,{v:0.4,f:600,f2:3500,Q:2,w:0.3});[0,0.12,0.24].forEach((d,i)=>tone(N(43-i),t+0.3+d,0.1,{type:'sawtooth',v:0.25,q:600,w:0.4}));for(let i=0;i<5;i++)coinDing(t+0.6+i*0.05,0.1,1500+i*150);}],
    stolen:[t=>{stinger(t,0.24,1.6);splash(t+0.1,0.22);bubbles(t+0.5,8,1,700,200,0.07,-1);},
            t=>{tone(N(76),t,0.7,{type:'sawtooth',v:0.12,f2:N(91),q:5000,w:0.5});tone(N(77),t,0.7,{type:'sawtooth',v:0.1,f2:N(92),q:5000,w:0.5});boom(t+0.25,0.5);crack(t+0.25,0.3);}],
    swap:[t=>{noise(t,0.8,{v:0.3,f:400,fpts:[[0.4,2400],[0.8,500]],Q:3,w:0.4});bell(t,N(81),0.06,1);bell(t+0.25,N(86),0.06,1);bubbles(t,6,0.6,400,900,0.06);}],
    block:[t=>{metal(t,N(57),0.26,2,0.4);noise(t,0.06,{v:0.35,type:'highpass',f:4000});wave(t+0.05,1.1,0.25,null,500,3000,0.3);},
           t=>{metal(t,N(45),0.3,3,0.6);crack(t,0.35);tone(N(33),t,0.8,{type:'sine',v:0.35,f2:N(28)});}],
    trap:[t=>{crack(t,0.5);metal(t+0.02,N(64),0.15,0.9);[50,53,56].forEach(n=>tone(N(n),t+0.1,1,{type:'sawtooth',v:0.05,q:900,w:0.5}));},
          t=>{noise(t,0.05,{v:0.5,type:'highpass',f:3000});tone(220,t,0.12,{type:'square',v:0.25,f2:60,q:1600});growl(t+0.08,0.9,58,0.22);}],
    alarm:[t=>{horn(t,1,73,0.26);horn(t+1.15,1,69,0.26);heart(t+0.2,0.3);heart(t+1.1,0.35);},
           t=>{for(let i=0;i<5;i++)metal(t+i*0.17,N(76),0.1,0.5,0.25);riser(t,0.9,0.12);stinger(t+0.9,0.14,1);}],
    revenge:[t=>{boom(t,0.7,110,28,1.2);crack(t,0.5);for(let i=0;i<8;i++)noise(t+0.15+rand(0,0.8),0.07,{v:0.1,type:'highpass',f:3000});[45,52,57].forEach(n=>tone(N(n),t+0.05,0.9,{type:'sawtooth',v:0.08,q:1600,w:0.4}));},
             t=>{growl(t,1.2,40,0.34);boom(t+0.3,0.55);splash(t+0.35,0.25);}],
    event:[t=>{horn(t,1.6,62,0.28);riser(t+0.3,1.3,0.1);},
           t=>{[0,0.75,1.5].forEach(d=>bell(t+d,N(38),0.28,2.4,0.7));}],
    tax:[t=>{for(let i=0;i<10;i++)coinDing(t+i*0.06,0.09,2200-i*110);growl(t,0.9,50,0.16);}],
    hide:[t=>{horn(t,2.4,55,0.3);noise(t,3,{v:0.08,f:500,fpts:[[1.5,1100],[3,450]],Q:2,a:1,w:0.5});bell(t+0.6,N(43),0.18,3,0.8);},
          t=>{tone(N(26),t,3,{type:'sine',v:0.3,a:1,hold:1,w:0.4});[62,63,69].forEach(n=>tone(N(n),t+0.4,2.6,{type:'triangle',v:0.04,a:1.2,hold:0.4,w:0.8}));bubbles(t+0.3,8,2,200,500,0.06,1);}],
    count:[t=>bell(t,N(81),0.1,0.8,0.3)],
    go:[t=>{horn(t,1.1,98,0.2);[62,66,69,74].forEach((n,i)=>tone(N(n),t+0.1+i*0.05,1,{type:'triangle',v:0.06,w:0.5}));wave(t+0.2,1.6,0.22,null,500,2500,0.3);gull(t+0.6,0.04);}],
    tick:[t=>bub(t,520,0.3,0.45)],
    tock:[t=>{bub(t,420,0.16,0.5);heart(t+0.05,0.28);}],
    drum:[t=>{for(let i=0;i<22;i++){const k=i/22;tone(i%2?92:72,t+i*0.07,0.16,{type:'sine',v:0.12+0.3*k,f2:40,w:0.25});}crack(t+1.55,0.4);boom(t+1.55,0.55);noise(t+1.6,1.2,{v:0.15,type:'lowpass',f:300,f2:80,w:0.4});}],
    reveal:[t=>{boom(t,0.45,90,35,0.6);noise(t,0.35,{v:0.18,type:'highpass',f:5000,w:0.3});bell(t+0.02,N(76),0.08,1.2);}],
    win:[t=>{[[74,0],[78,0.15],[81,0.3],[86,0.45],[90,0.65],[86,0.9],[90,1.05]].forEach(([n,d])=>bell(t+d,N(n),0.09,1.4,0.4));
      [50,57,62,66].forEach(n=>tone(N(n),t+0.6,2.2,{type:'triangle',v:0.06,a:0.3,hold:0.6,w:0.6}));for(let i=0;i<8;i++)coinDing(t+0.6+i*0.08,0.08,1800+i*100);wave(t+0.5,2.2,0.2);gull(t+1.2,0.045);}],
    end:[t=>{[78,74,71,66,62].forEach((n,i)=>tone(N(n),t+i*0.2,1.4,{type:'triangle',v:0.1,w:0.6}));wave(t+0.4,2.4,0.18);}],
    // the events' big moments (scenes.js)
    kraken:[t=>{growl(t,2.6,38,0.38);tone(N(24),t,2.8,{type:'sine',v:0.4,a:0.4,hold:1.2,f2:N(21),w:0.3});bubbles(t+0.4,14,2,180,450,0.09,1);stinger(t+1.6,0.18,1.6);},
            t=>{const f=rand(55,65);tone(f,t,3.2,{type:'sawtooth',v:0.25,a:0.5,hold:1,pts:[[1.2,f*1.9],[2.2,f*1.3],[3.2,f*0.9]],vib:[4,3],q:600,w:0.6});creak(t+0.3,1.6,0.12,16,30);boom(t+0.1,0.45,60,25,1.6);}],
    // 章鱼来袭 (2026-12-06): cutting an arm (a blade, a wet thwack, a splash), the kraken beaten (brass + a dying roar),
    // the kraken eating gold (a gulp), and its roar now and then while it fights
    chop:[t=>{noise(t,0.16,{v:0.32,type:'highpass',f:1800,f2:7500,a:0.01,w:0.2});metal(t+0.11,N(88),0.06,0.5,0.2);
        noise(t+0.12,0.22,{v:0.4,f:420,Q:1.5,type:'bandpass',f2:180,w:0.2});tone(120,t+0.12,0.2,{type:'sine',v:0.45,f2:45});splash(t+0.2,0.16);}],
    krwin:[t=>{growl(t,1.6,44,0.3);tone(N(31),t,1.8,{type:'sine',v:0.3,f2:N(19),w:0.3});bubbles(t+0.4,16,1.4,900,180,0.09,-1);
        [[62,0.9],[66,0.9],[69,0.9],[74,1.2],[78,1.2],[81,1.2]].forEach(([n,d],i)=>tone(N(n),t+0.8+(i>2?0.32:0),d+0.8,{type:'sawtooth',v:0.07,a:0.02,hold:0.5,q:2400,w:0.45}));
        boom(t+0.8,0.6,100,40,1);boom(t+1.12,0.6,100,40,1.2);for(let i=0;i<8;i++)coinDing(t+1.2+i*0.06,0.1,1760+i*80);}],
    kreat:[t=>{growl(t,1.1,40,0.34);tone(160,t+0.5,0.45,{type:'sine',v:0.5,f2:55,w:0.3});noise(t+0.5,0.4,{v:0.3,type:'lowpass',f:700,f2:120,w:0.3});
        bubbles(t+0.8,10,0.8,500,140,0.09,-1);stinger(t,0.14,1.2);}],
    roar:[t=>{growl(t,1.5,rand(34,44),0.3,0.5);tone(N(26),t,1.6,{type:'sine',v:0.3,a:0.2,f2:N(21),w:0.4});noise(t,1.2,{v:0.1,type:'lowpass',f:300,a:0.3,w:0.5});}],
    squeeze:[t=>{noise(t,0.8,{v:0.3,f:300,fpts:[[0.2,900],[0.4,250],[0.6,800],[0.8,200]],Q:3,w:0.2});crack(t+0.45,0.35);creak(t,0.7,0.1,30,18);},
             t=>{creak(t,1,0.16,14,40);[0.5,0.62,0.7].forEach(d=>crack(t+d,0.28));tone(N(31),t,0.9,{type:'sawtooth',v:0.15,q:300,w:0.3});}],
    rise:[t=>{bubbles(t,22,2.4,150,900,0.1,1);for(let i=0;i<7;i++)metal(t+0.3+i*0.28+rand(0,0.08),rand(500,800),0.05,0.4,0.3);riser(t+0.3,2.2,0.12);},
          t=>{tone(N(26),t,3,{type:'sine',v:0.35,a:1.2,hold:0.8,w:0.4});[50,57,62,66,69].forEach((n,i)=>tone(N(n),t+0.3+i*0.2,2.6,{type:'triangle',v:0.045,a:1,hold:0.6,w:0.8}));bubbles(t,14,2.4,200,800,0.08,1);}],
    splash:[t=>{splash(t,0.5);bubbles(t+0.4,12,1.6,700,150,0.09,-1);tone(N(31),t+0.3,1.6,{type:'sine',v:0.25,f2:N(24),w:0.5});},
            t=>{wave(t,1.8,0.45,null,500,4000,0.3);boom(t+0.1,0.5,70,26,1.4);}],
    thunder:[t=>{crack(t,0.5);noise(t+0.05,2.6,{v:0.45,type:'lowpass',f:280,f2:70,w:0.4});noise(t+0.6,1.8,{v:0.25,type:'lowpass',f:170,f2:60,w:0.4});},
             t=>{crack(t,0.6);crack(t+0.12,0.5);boom(t+0.1,0.6,70,25,2);noise(t+0.2,3.2,{v:0.4,type:'lowpass',f:320,fpts:[[1,140],[3.2,60]],w:0.5});noise(t,3.5,{v:0.06,type:'highpass',f:5000,a:0.5,hold:2,w:0.2});}],
  };
  // which version the game uses (index into the choices: Codex's files first, then the program's versions)
  const PICK={music:0,battle:2,fast:0,kraken:0,roar:0,chop:1,krwin:2,kreat:1,squeeze:0,rise:1,splash:0,big:1,thunder:1,hide:2,event:0,alarm:3,stolen:2,steal:0,block:0,sneak:3,trap:1,revenge:0,right:1,wrong:0,chest:0,coin:1,lose:1,go:0,win:0};   // the user's choices on the listening page (2026-12-07, second round): an index into Codex 1, Codex 2, 程序 A, 程序 B

  /* ── Codex's sound files (2026-12-06, dist/pirate/sound/NAME.mp3, list in docs/pirate-vault-sound.md): they come first
     in each name's choices ('Codex 1', 'Codex 2'), then the program's versions. ── */
  const FILES={music:['main-1','main-2'],fast:['final']};
  for(const k of ['kraken','squeeze','rise','splash','thunder','hide','event','alarm','stolen','steal','block','trap','revenge','sneak','wrong','lose','right','chest','coin','big','go','win','roar','chop','krwin','kreat','battle'])FILES[k]=[k+'-1',k+'-2'];   // (章鱼来袭's five: 2026-12-07)
  const base=(()=>{try{const src=document.currentScript?.src||location.href,u=new URL('./sound/',src),v=new URL(src).searchParams.get('v');return f=>{const x=new URL(f+'.mp3',u);if(v)x.searchParams.set('v',v);return x.href;};}catch{return null;}})();
  const bufs=new Map(),loading=new Map();
  function load(file){if(bufs.has(file))return Promise.resolve(bufs.get(file));if(loading.has(file))return loading.get(file);if(!ctx||!base)return Promise.resolve(null);
    const p=fetch(base(file)).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((res,rej)=>ctx.decodeAudioData(b,res,rej))).then(b=>{bufs.set(file,b);return b;}).catch(()=>null);
    loading.set(file,p);return p;}
  function opts(name){const L=[];(FILES[name]||[]).forEach((f,i)=>L.push({label:'Codex '+(i+1),file:f}));
    if(name==='music')STYLES.forEach((s,i)=>L.push({label:'程序 '+'AB'[i],style:i}));
    else if(name==='fast'||name==='battle')L.push({label:'程序',style:null});   // the program's last minute = the same piece as 平常, darker
    else(SFX[name]||[]).forEach((fn,i)=>L.push({label:SFX[name].length>1?'程序 '+'AB'[i]:'程序版',fn}));return L;}
  const chosen=name=>{const L=opts(name);return L[Math.min(PICK[name]|0,L.length-1)];};
  let preloaded=false;
  function preload(){if(preloaded||!ctx)return;preloaded=true;   // only the chosen files; phones never the music
    const list=Object.keys(FILES).filter(k=>k!=='music'&&k!=='fast').map(k=>chosen(k)?.file);if(!phone)list.push(chosen('music')?.file,chosen('fast')?.file);
    (async()=>{for(const f of [...new Set(list.filter(Boolean))])await load(f);})();}
  const FILE_VOL={coin:0.32,right:0.42,chop:0.42};   // Codex's effects are ~6 dB louder than the program's (measured 2026-12-06); coin plays often
  function playFile(file,vol=0.5){const b=bufs.get(file);if(!b)return false;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=vol;s.connect(g);g.connect(sfxBus);s.start();return true;}
  function run(o,name){if(o.file&&playFile(o.file,FILE_VOL[name]??0.5))return;const fn=o.fn||SFX[name]?.[0];if(fn)try{fn(ctx.currentTime+0.01);}catch{}}
  const last={};
  function sfx(name){if(!ctx||!sfxOn())return;const o=chosen(name);if(!o)return;const now=ctx.currentTime;if(last[name]&&now-last[name]<0.05)return;last[name]=now;run(o,name);}

  /* ── The music: slow (66 bpm), a step = an eighth note; chords every 2 bars, waves all the time ── */
  const STYLES=['海边竖琴','深海空灵'],KEY=62,STEP=60/66/2;
  const CH={I:[0,[0,4,7,11,14]],ii:[2,[0,3,7,10,14]],iii:[4,[0,3,7,10]],IV:[5,[0,4,7,11,14]],V:[7,[0,5,7,10,14]],vi:[9,[0,3,7,10,14]],bVII:[10,[0,4,7,14]]};
  const PROGS={main:[['I','vi','IV','V'],['I','iii','IV','I'],['IV','I','vi','V'],['I','V','vi','IV'],['I','IV','I','V']],
               fast:[['vi','IV','I','iii'],['vi','bVII','IV','I'],['ii','vi','IV','V'],['vi','iii','IV','IV']]};
  const PENTA=[-3,0,2,4,7,9,12,14,16,19];   // D major pentatonic, around the D above middle C
  let mus=null;
  function newMotif(dense){const m=Array(16).fill(null);let d=4+Math.floor(Math.random()*3);const n=dense?5+Math.floor(Math.random()*2):3+Math.floor(Math.random()*2);
    const slots=[0,2,3,4,6,8,10,11,12,14].sort(()=>Math.random()-0.5).slice(0,n).sort((a,b)=>a-b);
    for(const s of slots){d=Math.max(0,Math.min(PENTA.length-1,d+pick([-2,-1,-1,1,1,2])));m[s]=d;}return m;}
  function pad(root,iv,t,d,B,style){
    tone(N(root-24),t,d,{type:'sine',v:0.11,a:2,hold:d-4.5,bus:B,w:0.2});
    for(const x of iv.slice(0,4)){let n=root+x;while(n<57)n+=12;while(n>71)n-=12;
      tone(N(n),t,d,{type:'triangle',v:0.026,a:2.6,hold:d-5.5,q:1300,bus:B,w:0.6,vib:[rand(0.15,0.35),1.1],pan:rand(-0.4,0.4)});
      tone(N(n)*1.005,t,d,{type:'sine',v:0.02,a:3,hold:d-6,bus:B,w:0.7});
      if(style===1)tone(N(n+12),t+0.8,d-0.8,{type:'sine',v:0.008,a:3,hold:d-6,bus:B,w:0.9,vib:[5,2]});}}
  function step(i,t){
    const m=mus,B=m.B,pos=i%8,bar=Math.floor(i/8);
    if(i%64===0)m.prog=pick(PROGS[m.dark?'fast':'main']);
    if(i%32===0){m.motif=newMotif(m.style===1);m.alt=m.motif.slice();const k=m.alt.map((x,j)=>x==null?-1:j).filter(j=>j>=0).pop();if(k!=null&&k>=0)m.alt[k]=Math.max(0,m.alt[k]+pick([-1,1,2]));}
    const [r,iv]=CH[m.prog[Math.floor(bar/2)%4]],root=KEY+r-(r>6?12:0);
    if(pos===0&&bar%2===0)pad(root,iv,t,STEP*16+2.5,B,m.style);
    const tones=[...iv,...iv.map(x=>x+12)].sort((a,b)=>a-b);
    if(m.style===0){   // the harp: up and down the chord
      const sparse=bar%4===3;if(!sparse?Math.random()<0.9:(pos===0||pos===4)){let n=root+12+tones[[0,1,2,3,4,3,2,1][pos]%tones.length];while(n>88)n-=12;
        tone(N(n),t,1.9,{type:'triangle',v:0.045,a:0.004,q:3200,bus:B,w:0.45,pan:rand(-0.35,0.35)});tone(N(n)*2,t,0.5,{type:'sine',v:0.01,bus:B,w:0.4});}}
    else if(Math.random()<0.4){let n=root+24+pick(tones);while(n>93)n-=12;bell(t,N(n),0.014,2.2,0.85,B);}   // glass, far away
    // the tune: a 2-bar motif, played twice with a new last note; style A rests every other phrase
    const phrase=Math.floor(i/32),mo=(i%32<16?m.motif:m.alt)[i%16];
    if(mo!=null&&!(m.style===0&&phrase%2===1)){const f=N(KEY+12+PENTA[mo]);
      if(m.style===0){tone(f,t,STEP*3.2,{type:'sine',v:0.04,a:0.14,hold:STEP*1.6,vib:[5,f*0.006],bus:B,w:0.55});tone(f*2,t,STEP*2,{type:'sine',v:0.006,a:0.2,bus:B,w:0.5});}
      else{bell(t,f,0.05,3.6,0.7,B);bell(t+STEP*3,f*2,0.012,2,0.9,B);}}
    // the sea and its creatures
    if(t>=m.nw){wave(t,rand(6,9),m.style?0.075:0.09,B,m.style?200:260,m.style?800:1100);m.nw=t+rand(3.2,5.5);}
    if(t>=m.ng){gull(t,0.035,B);m.ng=t+(m.style===0?rand(12,24):rand(35,60));}
    if(t>=m.nh){whale(t,0.05,B);m.nh=t+(m.style===1?rand(16,30):rand(40,70));}
    if(m.style===1&&Math.random()<0.03)bubbles(t,4,1.2,300,700,0.025,1,B);
    if(m.dark){if(pos===0&&bar%4===0)tone(N(38),t,STEP*32+1,{type:'sine',v:0.07,a:4,hold:STEP*20,bus:B,w:0.4});   // the last minute: a low drone and some wind
      if(pos===0&&bar%2===1)noise(t,STEP*14,{v:0.03,f:700,fpts:[[STEP*7,1400],[STEP*14,600]],Q:3,a:STEP*5,bus:B,w:0.6});}
  }
  function schedule(){if(!mus||mus.file)return;while(mus.next<ctx.currentTime+0.4){step(mus.i,mus.next);mus.next+=STEP;mus.i++;}}
  function stopMusic(){if(!mus)return;const m=mus;mus=null;clearInterval(m.timer);m.g.gain.setTargetAtTime(0.0001,ctx.currentTime,0.6);setTimeout(()=>{try{m.src?.stop();}catch{}m.g.disconnect();m.wg?.disconnect();},4000);}
  function music(name){
    if(!ctx||!musicOn()){stopMusic();return;}
    if(!name){stopMusic();return;}
    const o=chosen(name==='fast'?'fast':'music'),file=o?.file&&bufs.has(o.file)?o.file:null,style=chosen('music')?.style??0;
    // main ⇄ fast with the program's music: the same piece carries on, only darker or lighter
    if(mus&&!mus.file&&!file){mus.dark=name==='fast';mus.name=name;return;}
    if(mus&&mus.name===name&&(mus.file===file))return;
    stopMusic();
    const g=ctx.createGain();g.gain.value=0.0001;g.gain.setTargetAtTime(1,ctx.currentTime,0.8);g.connect(M.dry);
    if(file){const src=ctx.createBufferSource();src.buffer=bufs.get(file);src.loop=true;src.connect(g);src.start();mus={name,file,src,g};return;}
    const wg=ctx.createGain();wg.connect(M.wet);g.connect(wg);
    const B={dry:g,wet:wg},now=ctx.currentTime;
    mus={name,style,dark:name==='fast',B,g,wg,i:0,next:now+0.15,nw:now+0.1,ng:now+rand(4,10),nh:now+rand(8,20),prog:PROGS.main[0],motif:Array(16).fill(null),alt:Array(16).fill(null)};
    mus.timer=setInterval(schedule,100);schedule();
  }

  /* ── 章鱼来袭: war drums (taiko), a driving low string ostinato, horror brass stabs and screeching strings, on the effects
     bus (so the phones hear it too, quieter); the gentle music ducks under it ── */
  let bt=null;const BSTEP=60/132/2;
  const OST=[0,0,12,0,1,0,3,1,0,0,12,0,1,3,6,1];   // D phrygian, eighths
  function taiko(t,v,f=78){tone(f,t,0.5,{type:'sine',v,f2:f*0.55,w:0.35,bus:bt.B});noise(t,0.22,{v:v*0.5,type:'lowpass',f:420,f2:120,w:0.3,bus:bt.B});noise(t,0.03,{v:v*0.25,type:'highpass',f:2500,bus:bt.B});}
  function bstep(i,t){const pos=i%16,bar=Math.floor(i/16),B=bt.B,v=bt.v;
    if([0,3,6,8,12].includes(pos))taiko(t,0.5*v,pos===0?70:84);
    if(pos===10||pos===14)taiko(t,0.28*v,96);if(pos===15&&bar%2===1){taiko(t,0.25*v,100);taiko(t+BSTEP/2,0.32*v,92);}
    if(pos%2===1)noise(t,0.05,{v:0.05*v,type:'highpass',f:5000,bus:B});   // a rim click between
    const n=38+OST[pos]+(bar%4===3?-2:0);
    tone(N(n),t,BSTEP*0.9,{type:'sawtooth',v:0.13*v,a:0.008,q:850,w:0.2,bus:B});tone(N(n+12),t,BSTEP*0.8,{type:'sawtooth',v:0.05*v,a:0.008,q:1400,w:0.2,bus:B});
    if(pos===0&&bar%2===0)[50,51,57,62].forEach(m=>tone(N(m),t,0.55,{type:'sawtooth',v:0.06*v,a:0.01,q:1800,w:0.45,bus:B}));   // the brass stab
    if(pos===8&&bar%4===2)[81,82,87].forEach(m=>tone(N(m),t,BSTEP*7,{type:'sawtooth',v:0.025*v,a:BSTEP*3,q:4000,pts:[[BSTEP*7,N(m)*0.89]],w:0.6,bus:B,pan:rand(-0.6,0.6)}));   // screeching strings
    if(pos===0&&bar%4===0)tone(N(26),t,BSTEP*16,{type:'sine',v:0.18*v,a:0.4,hold:BSTEP*12,w:0.3,bus:B});}   // the deep drone
  function bsched(){if(!bt)return;while(bt.next<ctx.currentTime+0.35){bstep(bt.i,bt.next);bt.next+=BSTEP;bt.i++;}}
  function battle(on,v=PICK.battle){
    if(on&&!bt){if(!ctx||!sfxOn())return;const g=ctx.createGain(),wg=ctx.createGain();g.gain.value=0.0001;g.gain.setTargetAtTime(1,ctx.currentTime,0.3);
      const o=opts('battle')[v]||opts('battle')[0];
      if(o.file&&bufs.has(o.file)){   // Codex's loop (made at -18 LUFS, a little under the effects)
        const src=ctx.createBufferSource();src.buffer=bufs.get(o.file);src.loop=true;const k=ctx.createGain();k.gain.value=phone?0.38:0.7;src.connect(k);k.connect(g);g.connect(S.dry);src.start();
        bt={g,wg,src,timer:0};}
      else{g.connect(S.dry);wg.connect(S.wet);g.connect(wg);bt={B:{dry:g,wet:wg},g,wg,v:phone?0.55:1,i:0,next:ctx.currentTime+0.1};bt.timer=setInterval(bsched,90);bsched();}
      if(musicBus)musicBus.gain.setTargetAtTime(musicOn()?musicLevel*MUSIC_K*0.25:0,ctx.currentTime,0.4);}
    else if(!on&&bt){const b=bt;bt=null;clearInterval(b.timer);b.g.gain.setTargetAtTime(0.0001,ctx.currentTime,0.5);setTimeout(()=>{try{b.src?.stop();}catch{}b.g.disconnect();b.wg.disconnect();},3000);
      if(musicBus)musicBus.gain.setTargetAtTime(musicOn()?musicLevel*MUSIC_K:0,ctx.currentTime,1);}}

  const api={
    setup(o={}){key=o.key||key;phone=!!o.phone;if(o.music!=null)musicLevel=o.music;const v=store(key);
      mode=phone?(v==='off'?'off':'on'):(['all','sfx','off'].includes(v)?v:'all');},
    unlock,sfx,music,battle,PICK,STYLES,
    // the listening page
    play(name,v=0){unlock();if(!ctx)return;const o=opts(name)[v];if(!o)return;const go=()=>{if(o.file&&!bufs.has(o.file))load(o.file).then(()=>run(o,name));else run(o,name);};ctx.state==='running'?go():ctx.resume().then(go);},
    options:name=>opts(name).map(o=>o.label),versions:name=>opts(name).length,
    prepare(name,v){unlock();const o=opts(name)[v];return o?.file?load(o.file):Promise.resolve();},
    get mode(){return mode;},set mode(v){mode=v;store(key,v);applyMode();},
    get musicLevel(){return musicLevel;},set musicLevel(v){musicLevel=v;applyMode();},
    get playing(){return mus?.name||null;},
    names:Object.keys(SFX),FILES
  };
  root.PirateAudio=api;
})(globalThis);
