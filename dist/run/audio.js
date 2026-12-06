/* 像素冲刺 PIXEL DASH: 8-bit music and sounds, all made here (square waves, a triangle bass, noise drums).
   No sound files, nothing to download.
   The music is written while it plays so it does not loop the same tune: every 8 bars a new chord progression and a
   new melody (A A B A'), every 16 bars a key change. While the student is thinking at a door it goes quiet and calm
   (only a soft arpeggio and bass); when they run again the drums and melody come back.
   Sound setting (localStorage lumi-run-sound): 0 music + sounds, 1 sounds only, 2 off. */
(function(){
  'use strict';
  const KEY='lumi-run-sound';
  let mode=+(localStorage.getItem(KEY)||0)||0;
  let ctx=null,master,musicBus,sfxBus,noiseBuf,waves={};
  function init(){
    if(ctx)return ctx.state==='suspended'?ctx.resume():null;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    ctx=new AC();
    master=ctx.createGain();master.gain.value=0.55;
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
    master.connect(comp);comp.connect(ctx.destination);
    musicBus=ctx.createGain();musicBus.connect(master);sfxBus=ctx.createGain();sfxBus.connect(master);
    noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const pulse=duty=>{const n=32,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)im[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*duty);return ctx.createPeriodicWave(re,im);};
    waves={sq50:pulse(0.5),sq25:pulse(0.25),sq12:pulse(0.125)};
    applyMode();
  }
  function applyMode(){
    if(!ctx)return;const t=ctx.currentTime;
    musicBus.gain.setTargetAtTime(mode===0?musicVol:0,t,0.05);
    sfxBus.gain.setTargetAtTime(mode===2?0:1,t,0.05);
  }
  let musicVol=0.5;
  const f=n=>440*Math.pow(2,(n-69)/12);   // midi note → Hz
  function tone(t,freq,dur,o={}){
    if(!ctx)return;
    const osc=ctx.createOscillator(),g=ctx.createGain();
    if(o.wave==='tri')osc.type='triangle';else osc.setPeriodicWave(waves[o.wave||'sq50']);
    osc.frequency.setValueAtTime(freq,t);
    if(o.to)osc.frequency.exponentialRampToValueAtTime(o.to,t+dur);
    const v=o.vol??0.2,a=0.004,rel=o.rel??0.03;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);
    if(o.decay)g.gain.exponentialRampToValueAtTime(Math.max(0.0005,v*o.decay),t+dur);else g.gain.setValueAtTime(v,t+dur);
    g.gain.linearRampToValueAtTime(0,t+dur+rel);
    osc.connect(g);g.connect(o.bus||sfxBus);osc.start(t);osc.stop(t+dur+rel+0.02);
  }
  function noise(t,dur,o={}){
    if(!ctx)return;
    const s=ctx.createBufferSource(),flt=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=noiseBuf;flt.type=o.type||'highpass';flt.frequency.value=o.freq||1000;
    if(o.to)flt.frequency.exponentialRampToValueAtTime(o.to,t+dur);
    const v=o.vol??0.2;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    s.connect(flt);flt.connect(g);g.connect(o.bus||sfxBus);s.start(t,Math.random()*0.5);s.stop(t+dur+0.02);
  }
  /* ---------- sounds ---------- */
  let coinRun=0,coinAt=0;
  const SFX={
    coin(t){if(t-coinAt>0.5)coinRun=0;coinAt=t;const b=84+Math.min(coinRun++,7);tone(t,f(b),0.05,{wave:'sq25',vol:0.12});tone(t+0.05,f(b+7),0.09,{wave:'sq25',vol:0.12,decay:0.2});},
    jump(t){tone(t,f(62),0.14,{wave:'sq25',vol:0.14,to:f(79)});},
    slide(t){noise(t,0.22,{freq:3000,to:600,vol:0.12,type:'bandpass'});},
    land(t){noise(t,0.05,{freq:400,type:'lowpass',vol:0.12});},
    hit(t){noise(t,0.25,{freq:1600,to:200,type:'lowpass',vol:0.35});tone(t,f(52),0.25,{wave:'sq50',vol:0.16,to:f(36),decay:0.3});},
    smash(t){noise(t,0.18,{freq:2500,to:300,type:'lowpass',vol:0.25});tone(t,f(72),0.08,{wave:'sq12',vol:0.1});},
    slot(t){tone(t,f(76),0.04,{wave:'sq12',vol:0.12});},
    go(t){[67,71,74,79].forEach((n,i)=>tone(t+i*0.04,f(n),0.05,{wave:'sq25',vol:0.12}));},
    right(t){noise(t,0.3,{freq:1200,to:5000,vol:0.2});[72,76,79,84].forEach((n,i)=>tone(t+0.05+i*0.06,f(n),0.08,{wave:'sq50',vol:0.13}));tone(t+0.29,f(88),0.25,{wave:'sq25',vol:0.12,decay:0.2});},
    combo(t){[79,83,86,91].forEach((n,i)=>tone(t+0.36+i*0.05,f(n),0.06,{wave:'sq12',vol:0.1}));},
    wrong(t){noise(t,0.12,{freq:300,type:'lowpass',vol:0.35});tone(t,f(48),0.16,{wave:'sq50',vol:0.18});tone(t+0.17,f(43),0.3,{wave:'sq50',vol:0.18,decay:0.3});},
    board(t){tone(t,f(83),0.06,{wave:'sq25',vol:0.1});tone(t+0.08,f(88),0.1,{wave:'sq25',vol:0.1});},
    count(t){tone(t,f(72),0.12,{wave:'sq50',vol:0.14});},
    start(t){tone(t,f(84),0.35,{wave:'sq50',vol:0.15,decay:0.3});},
    finish(t){const m=[[72,0],[76,.12],[79,.24],[84,.36],[79,.6],[84,.72]];m.forEach(([n,d])=>{tone(t+d,f(n),0.11,{wave:'sq50',vol:0.14});tone(t+d,f(n-12),0.11,{wave:'tri',vol:0.2});});tone(t+0.84,f(88),0.6,{wave:'sq25',vol:0.14,decay:0.2});tone(t+0.84,f(60),0.6,{wave:'tri',vol:0.22,decay:0.3});},
    buy(t){[84,88,91,96].forEach((n,i)=>tone(t+i*0.05,f(n),0.07,{wave:'sq25',vol:0.12}));noise(t,0.15,{freq:6000,vol:0.08});},
    tap(t){tone(t,f(81),0.03,{wave:'sq12',vol:0.08});},
    nice(t){[79,86].forEach((n,i)=>tone(t+i*0.05,f(n),0.06,{wave:'sq25',vol:0.12}));noise(t,0.1,{freq:5000,vol:0.06});},
    power(t){[72,76,79,84,88].forEach((n,i)=>tone(t+i*0.035,f(n),0.05,{wave:'sq50',vol:0.11}));tone(t+0.18,f(91),0.2,{wave:'sq25',vol:0.1,decay:0.2});},
    rocket(t){noise(t,0.9,{freq:300,to:3000,type:'bandpass',vol:0.3});tone(t,f(48),0.6,{wave:'sq12',vol:0.12,to:f(84)});},
    fall(t){tone(t,f(84),0.4,{wave:'sq25',vol:0.08,to:f(60)});},
    shield(t){tone(t,f(88),0.05,{wave:'sq12',vol:0.12});tone(t+0.05,f(95),0.18,{wave:'sq25',vol:0.12,decay:0.2});noise(t,0.2,{freq:6000,vol:0.1});},
    crush(t){noise(t,0.6,{freq:900,to:80,type:'lowpass',vol:0.6});tone(t,f(40),0.5,{wave:'sq50',vol:0.2,to:f(24),decay:0.3});tone(t+0.35,f(76),0.1,{wave:'sq12',vol:0.1});tone(t+0.45,f(71),0.1,{wave:'sq12',vol:0.1});tone(t+0.55,f(67),0.2,{wave:'sq12',vol:0.1});},
    honk(t){[0,0.16].forEach(d=>{tone(t+d,f(64),0.11,{wave:'sq50',vol:0.1});tone(t+d,f(67),0.11,{wave:'sq50',vol:0.08});});},
    whistle(t){tone(t,f(96),0.55,{wave:'sq12',vol:0.07,to:f(72)});},
    // mystery boxes and items
    box(t){[76,83,79,86,91].forEach((n,i)=>tone(t+i*0.045,f(n),0.05,{wave:'sq25',vol:0.11}));noise(t,0.25,{freq:5000,vol:0.07});},
    full(t){tone(t,f(60),0.07,{wave:'sq50',vol:0.08});tone(t+0.08,f(60),0.07,{wave:'sq50',vol:0.08});},
    wave(t){noise(t,0.7,{freq:120,to:2400,type:'bandpass',vol:0.55});tone(t,f(36),0.5,{wave:'sq50',vol:0.22,to:f(24),decay:0.2});[84,91,96].forEach((n,i)=>tone(t+0.08+i*0.05,f(n),0.08,{wave:'sq12',vol:0.09}));},
    slow(t){tone(t,f(84),0.9,{wave:'sq25',vol:0.12,to:f(48),decay:0.4});noise(t,0.9,{freq:3000,to:300,type:'bandpass',vol:0.12});},
    slowEnd(t){tone(t,f(48),0.35,{wave:'sq25',vol:0.1,to:f(84)});},
    giant(t){[48,55,60,67].forEach((n,i)=>{tone(t+i*0.09,f(n),0.12,{wave:'sq50',vol:0.16});tone(t+i*0.09,f(n-12),0.12,{wave:'tri',vol:0.25});});noise(t+0.36,0.3,{freq:200,type:'lowpass',vol:0.4});},
    stomp(t){noise(t,0.14,{freq:160,type:'lowpass',vol:0.45});tone(t,f(40),0.1,{wave:'tri',vol:0.3,to:f(30)});},
    heart(t){[72,79,84,88].forEach((n,i)=>tone(t+i*0.06,f(n),0.1,{wave:'sq50',vol:0.11,decay:0.4}));},
    fever(t){[72,76,79,84,88,91,96].forEach((n,i)=>tone(t+i*0.04,f(n),0.06,{wave:'sq25',vol:0.11}));noise(t,0.5,{freq:2000,to:8000,vol:0.12});tone(t+0.3,f(96),0.4,{wave:'sq12',vol:0.1,decay:0.3});},
    // events
    alarm(t){for(let i=0;i<3;i++){tone(t+i*0.32,f(81),0.15,{wave:'sq50',vol:0.13});tone(t+i*0.32+0.15,f(74),0.15,{wave:'sq50',vol:0.13});}},
    boom(t){noise(t,0.6,{freq:1200,to:60,type:'lowpass',vol:0.6});tone(t,f(38),0.4,{wave:'sq50',vol:0.18,to:f(22),decay:0.2});},
    fallin(t){tone(t,f(79),0.5,{wave:'sq25',vol:0.12,to:f(40)});noise(t+0.35,0.25,{freq:300,type:'lowpass',vol:0.3});},
    roll(t){noise(t,0.9,{freq:180,to:90,type:'lowpass',vol:0.4});},
    beam(t){tone(t,f(90),0.08,{wave:'sq12',vol:0.06,to:f(96)});},
    cleared(t){[79,84,88].forEach((n,i)=>tone(t+i*0.07,f(n),0.08,{wave:'sq25',vol:0.1}));},
  };
  /* the boulder: a low rumble, louder the closer it is (0…1) */
  let rum=null,rumV=0;
  function rumble(v){
    if(!ctx||mode===2){if(rum&&rumV){rum.g.gain.setTargetAtTime(0,ctx.currentTime,0.1);rumV=0;}return;}
    if(!rum&&v>0){
      const src=ctx.createBufferSource(),flt=ctx.createBiquadFilter(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();
      src.buffer=noiseBuf;src.loop=true;flt.type='lowpass';flt.frequency.value=110;g.gain.value=0;
      lfo.frequency.value=7;lg.gain.value=40;lfo.connect(lg);lg.connect(flt.frequency);
      src.connect(flt);flt.connect(g);g.connect(sfxBus);src.start();lfo.start();rum={g,flt};
    }
    if(!rum)return;
    v=Math.round(v*20)/20;if(v===rumV)return;rumV=v;
    rum.g.gain.setTargetAtTime(v*0.9,ctx.currentTime,0.15);rum.flt.frequency.setTargetAtTime(90+v*160,ctx.currentTime,0.2);
  }
  function play(name){if(!ctx||mode===2)return;const fn=SFX[name];if(fn)fn(ctx.currentTime+0.005);}

  /* ---------- music ---------- */
  const PROGS=[[0,7,9,5],[9,5,0,7],[0,9,5,7],[2,7,0,9],[5,7,4,9],[0,5,7,5],[9,7,5,7]];   // chord roots in a major key
  const MINOR=new Set([2,4,9]);
  const SCALE=[0,2,4,5,7,9,11];
  const RHYTHMS=[   // 8 eighth-note steps per bar: 1 = note, 2 = held
    [1,0,1,0,1,1,0,1],[1,1,0,1,1,0,1,0],[1,2,1,0,1,2,1,1],[1,0,1,1,2,0,1,0],[1,1,1,0,1,0,2,0],[1,0,0,1,1,0,1,1]];
  let on=false,state='run',timer=null,next=0,step=0,bpm=144,key=0,prog=PROGS[0],phrase=[],seed=1;
  const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
  const pick=a=>a[Math.floor(rnd()*a.length)];
  function chordNotes(root){const m=MINOR.has(root);return [root,root+(m?3:4),root+7];}
  function makeBar(root,prev){
    const r=pick(RHYTHMS),cn=chordNotes(root),notes=[];let last=prev??(72+key+cn[0]);
    r.forEach((v,i)=>{
      if(v!==1){notes.push(v===2?-1:null);return;}
      let n;
      if(i%4===0){const opts=cn.map(c=>72+key+c).flatMap(x=>[x,x-12,x+12]).filter(x=>x>=64+key&&x<=88+key);n=opts.reduce((b,x)=>Math.abs(x-last)<Math.abs(b-last)?x:b,opts[0]);if(rnd()<0.3)n=pick(opts);}
      else{const deg=SCALE.map(s=>72+key+s).flatMap(x=>[x-12,x,x+12]);const near=deg.filter(x=>Math.abs(x-last)<=4&&x!==last);n=near.length?pick(near):last;}
      notes.push(n);last=n;
    });
    return notes;
  }
  function newSection(){
    prog=pick(PROGS);
    const A=[makeBar(prog[0]),null],B=[];
    A[1]=makeBar(prog[1],A[0].filter(Boolean).pop());
    B.push(makeBar(prog[2]),makeBar(prog[3]));
    const A2=[A[0],makeBar(prog[1],A[0].filter(Boolean).pop())];
    phrase=[A[0],A[1],A[0],A[1],B[0],B[1],A2[0],A2[1]];   // 8 bars
  }
  function schedule(){
    if(!ctx)return;
    const now=ctx.currentTime,spb=60/bpm/2;   // seconds per eighth note
    if(next<now)next=now+0.05;
    while(next<now+0.25){
      const bar=Math.floor(step/8),pos=step%8,inSec=bar%8;
      if(pos===0&&inSec===0){if(bar%16===0&&bar>0)key=[0,2,5,-3,3][Math.floor(rnd()*5)];newSection();}
      const root=prog[Math.floor(inSec/2)%4]+key,t=next,calm=state!=='run';
      const cn=chordNotes(root-key).map(c=>c+key);
      // bass: root, octave
      if(!calm||pos%4===0)tone(t,f(36+root+(pos%2&&!calm?12:0)),calm?spb*3.6:spb*0.8,{wave:'tri',vol:calm?0.22:0.3,bus:musicBus});
      // arpeggio (sixteenths)
      for(let k=0;k<2;k++){const n=60+cn[(pos*2+k)%3]+((pos*2+k)%6>2?12:0);tone(t+k*spb/2,f(n),spb/2*0.8,{wave:'sq12',vol:calm?0.045:0.05,bus:musicBus});}
      if(!calm){
        // drums
        if(pos===0||pos===4||(pos===7&&rnd()<0.5)||(pos===3&&inSec%2))noise(t,0.12,{freq:140,type:'lowpass',vol:0.6,bus:musicBus}),tone(t,f(40),0.08,{wave:'tri',vol:0.35,to:f(28),bus:musicBus});
        if(pos===2||pos===6)noise(t,0.13,{freq:1800,vol:0.22,bus:musicBus});
        noise(t,0.03,{freq:8000,vol:pos%2?0.05:0.08,bus:musicBus});
        // melody
        const m=phrase[inSec]&&phrase[inSec][pos];
        if(typeof m==='number'&&m>0){let len=1;while(pos+len<8&&phrase[inSec][pos+len]===-1)len++;tone(t,f(m),spb*len*0.9,{wave:'sq25',vol:0.085,bus:musicBus,decay:0.5});tone(t,f(m+12),spb*len*0.5,{wave:'sq12',vol:0.02,bus:musicBus,decay:0.3});}
      }
      next+=spb;step++;
    }
  }
  function music(s){
    // s: 'run' (full), 'think' (calm), 'off'
    if(s==='off'){on=false;clearInterval(timer);timer=null;return;}
    state=s;
    if(!on&&ctx){on=true;seed=(Date.now()&0xffff)+1;step=0;key=0;newSection();next=ctx.currentTime+0.1;timer=setInterval(schedule,50);}
  }
  function setMode(m){mode=m;try{localStorage.setItem(KEY,m);}catch{}applyMode();}
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume();});
  window.RunAudio={init,play,music,setMode,rumble,get mode(){return mode;},setTempo(b){bpm=b;}};
})();
