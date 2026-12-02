/* 午夜怪盗 — music and sound effects, all made by the program (Web Audio): nothing to download, no copyright questions.
   window.HeistAudio: setup({key}) · unlock() (after a tap) · mode 'all' (music and effects) | 'sfx' | 'off' · sfx(name) ·
   music('main' | 'fast' | null) · musicLevel.
   The music (the teacher's computer only; 2026-11-30): a sneaky groove written while it plays — kick, snare, hats, a
   plucked bass line and a sparse melody over a chord progression that changes every two bars; a new progression every
   eight bars and a new melody every four, so it never loops the same way. 'fast' (the last 60 s) is quicker and busier. */
(root=>{
  'use strict';
  let ac=null,out=null,mode='all',key='lumi-heist-sound',noiseBuf=null,musLevel=0.4;
  const A={};
  const norm=m=>m==='off'?'off':m==='sfx'?'sfx':'all';   // (old settings said 'on')
  A.setup=(o={})=>{key=o.key||key;if(o.music!=null)musLevel=o.music;try{const m=localStorage.getItem(key);if(m)mode=norm(m);}catch{}};
  Object.defineProperty(A,'mode',{get:()=>mode,set:m=>{mode=norm(m);try{localStorage.setItem(key,mode);}catch{}if(mode!=='all')A.music(null);}});
  Object.defineProperty(A,'musicLevel',{get:()=>musLevel,set:v=>{musLevel=v;if(mus)mus.gain.gain.setTargetAtTime(v,ac.currentTime,0.1);}});
  A.unlock=()=>{
    if(typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined')return;
    if(!ac){ac=new (root.AudioContext||root.webkitAudioContext)();out=ac.createGain();out.gain.value=0.5;
      const comp=ac.createDynamicsCompressor();out.connect(comp);comp.connect(ac.destination);
      noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
    if(ac.state==='suspended')ac.resume();
  };
  // one note: type, frequency (or [from, to]), start (s from now), length, volume
  function tone(type,f,at,len,vol){
    const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;
    if(Array.isArray(f)){o.frequency.setValueAtTime(f[0],t);o.frequency.exponentialRampToValueAtTime(f[1],t+len);}else o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    o.connect(g);g.connect(out);o.start(t);o.stop(t+len+0.02);
  }
  // a burst of noise through a band filter (whooshes, clicks)
  function noise(at,len,vol,f0,f1,q=1.2){
    const t=ac.currentTime+at,s=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;bp.type='bandpass';bp.Q.value=q;
    bp.frequency.setValueAtTime(f0,t);bp.frequency.exponentialRampToValueAtTime(f1,t+len);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    s.connect(bp);bp.connect(g);g.connect(out);s.start(t);s.stop(t+len+0.02);
  }
  const coins=(at,n=3,base=1568)=>{for(let i=0;i<n;i++){tone('sine',base*(1+i*0.26),at+i*0.06,0.18,0.12);tone('triangle',base*2*(1+i*0.26),at+i*0.06,0.08,0.04);}};
  const SFX={
    tap:()=>tone('triangle',880,0,0.05,0.06),
    count:()=>tone('square',660,0,0.12,0.06),
    go:()=>{[523,659,784,1046].forEach((f,i)=>tone('square',f,i*0.07,0.14,0.06));},
    enter:()=>{noise(0,0.04,0.25,3000,2000,4);noise(0.09,0.04,0.25,2600,1800,4);tone('triangle',330,0.12,0.1,0.06);},   // into a vault: the lock clicks
    open:()=>{tone('triangle',784,0,0.1,0.1);tone('triangle',1175,0.08,0.18,0.1);coins(0.16,4);},                       // right: the door swings open, gems
    alarm:()=>{for(let i=0;i<3;i++){tone('square',[880,660],i*0.18,0.16,0.07);}},                                       // wrong
    dash:()=>noise(0,0.18,0.35,500,2400,0.9),
    steal:()=>{noise(0,0.12,0.3,1200,3000,1);coins(0.08,3,1760);},
    stolen:()=>{tone('sawtooth',[620,260],0,0.32,0.07);noise(0,0.14,0.2,1800,600,1);},
    bank:()=>{tone('sine',1760,0,0.25,0.1);tone('sine',2637,0.05,0.3,0.08);coins(0.12,5,1319);},
    bigheist:()=>{tone('sawtooth',[220,880],0,0.35,0.07);[523,659,784,1046,1319].forEach((f,i)=>tone('square',f,0.3+i*0.07,0.18,0.06));coins(0.5,8,1568);},   // 大劫案
    lvl:()=>{[523,784,1046,1568].forEach((f,i)=>tone('triangle',f,i*0.07,0.2,0.08));tone('sine',[1568,2093],0.3,0.3,0.06);},   // a level up
    whistle:()=>{tone('sine',[2400,2600],0,0.12,0.06);tone('sine',[2400,2700],0.16,0.28,0.06);},   // a guard has seen you
    cuff:()=>{noise(0,0.05,0.3,3500,2500,4);tone('square',[700,500],0.05,0.12,0.05);noise(0.14,0.05,0.3,3200,2200,4);},   // click-clack
    gold:()=>{[784,988,1175,1568,1976].forEach((f,i)=>tone('triangle',f,i*0.06,0.22,0.07));},
    last:()=>{for(let i=0;i<3;i++)tone('square',1046,i*0.22,0.12,0.06);},
    empty:()=>tone('triangle',[300,200],0,0.12,0.06),
    event:()=>{[660,880,1175].forEach((f,i)=>{tone('square',f,i*0.16,0.12,0.06);tone('square',f,0.55+i*0.16,0.12,0.06);});},   // an event is coming
    rain:()=>{for(let i=0;i<9;i++)tone('sine',1400+Math.random()*1600,i*0.05,0.15,0.06);},
    dark:()=>{tone('sawtooth',[600,60],0,0.7,0.08);noise(0,0.5,0.15,2000,200,0.8);},
    beat:()=>{tone('sine',[90,50],0,0.16,0.3);tone('sine',[80,45],0.2,0.18,0.22);},   // a heartbeat (carrying a lot)
    skill:()=>{[659,880,1175,1568].forEach((f,i)=>tone('triangle',f,i*0.05,0.16,0.07));},
    shield:()=>{tone('sine',[440,880],0,0.3,0.09);tone('sine',[660,1320],0.05,0.3,0.05);},
    invis:()=>{noise(0,0.35,0.18,3000,600,0.8);tone('sine',[900,300],0,0.35,0.05);},
    boots:()=>{noise(0,0.2,0.25,600,3200,1);tone('square',[300,900],0,0.18,0.04);},
    banana:()=>{tone('triangle',[900,250],0,0.28,0.09);noise(0.02,0.1,0.15,2000,800,2);},
    slime:()=>{tone('sine',[180,90],0,0.25,0.12);noise(0,0.18,0.2,500,200,1.5);},
    siren:()=>{for(let i=0;i<4;i++)tone('sawtooth',i%2?[960,760]:[760,960],i*0.22,0.2,0.04);},
    busted:()=>{noise(0,0.3,0.35,1500,300,0.7);tone('square',[400,120],0,0.3,0.06);coins(0.12,3,1200);},
    win:()=>{[523,659,784,1046,784,1046,1318].forEach((f,i)=>tone('square',f,i*0.12,i===6?0.5:0.14,0.06));},
    end:()=>{[784,659,523,392].forEach((f,i)=>tone('triangle',f,i*0.14,0.22,0.08));}
  };
  A.sfx=name=>{if(mode==='off'||!ac||ac.state!=='running'||!SFX[name])return;try{SFX[name]();}catch{}};

  /* ── The music ── */
  let mus=null;
  const midi=n=>440*Math.pow(2,(n-69)/12);
  const PROGS=[[0,-4,-2,-5],[0,5,3,-2],[0,-2,-4,-5],[0,3,-2,5],[0,-5,-4,-2]];   // chord roots (semitones from A) for each two bars
  const PENTA=[0,3,5,7,10,12,15];
  function hit(dest,type,f,t,len,vol){const o=ac.createOscillator(),g=ac.createGain();o.type=type;
    if(Array.isArray(f)){o.frequency.setValueAtTime(f[0],t);o.frequency.exponentialRampToValueAtTime(f[1],t+len);}else o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.006);g.gain.exponentialRampToValueAtTime(0.0001,t+len);o.connect(g);g.connect(dest);o.start(t);o.stop(t+len+0.02);}
  function hiss(dest,t,len,vol,f,type='highpass'){const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;fl.type=type;fl.frequency.value=f;
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.004);g.gain.exponentialRampToValueAtTime(0.0001,t+len);s.connect(fl);fl.connect(g);g.connect(dest);s.start(t,Math.random()*0.5);s.stop(t+len+0.02);}
  function newMelody(){const m=[];for(let i=0;i<32;i++)m.push(Math.random()<(i%4===0?0.5:0.22)?PENTA[Math.floor(Math.random()*PENTA.length)]:null);return m;}
  function step(i,t){
    const M=mus,s=i%16,fast=M.name==='fast',D=M.gain;
    if(i%128===0)M.prog=PROGS[Math.floor(Math.random()*PROGS.length)];
    if(i%64===0)M.mel=newMelody();
    const root=45+M.prog[Math.floor(i/32)%4];
    if(s===0||s===8||(fast&&(s===4||s===12))||(s===10&&Math.random()<0.35))hit(D,'sine',[130,42],t,0.2,0.55);          // kick
    if(s===4||s===12)hiss(D,t,0.12,0.22,1700,'bandpass');                                                               // snare
    if(fast||s%2===0)hiss(D,t,s%4===2?0.06:0.03,s%4===2?0.09:0.05,7000);                                                // hats
    const bass={0:0,3:0,6:7,8:0,11:3,14:5}[s];if(bass!=null)hit(D,'triangle',midi(root+bass),t,0.17,0.32);               // plucked bass
    const n=M.mel[i%32];if(n!=null&&(fast||s%2===0)){hit(D,'square',midi(root+24+n),t,0.09,0.035);hit(D,'triangle',midi(root+24+n),t+0.18,0.08,0.015);}   // the melody (and a soft echo)
    if(fast&&s===0&&Math.floor(i/16)%2===0)hit(D,'sawtooth',[midi(root+36),midi(root+31)],t,0.35,0.03);              // a siren-like stab
  }
  function schedule(){if(!mus)return;while(mus.next<ac.currentTime+0.25){step(mus.i,mus.next);mus.next+=60/mus.bpm/4;mus.i++;}}
  A.music=name=>{
    if(!ac||ac.state!=='running'||mode!=='all')name=null;
    if((mus?.name||null)===(name||null))return;
    if(mus){clearInterval(mus.timer);const g=mus.gain;g.gain.setTargetAtTime(0.0001,ac.currentTime,0.3);setTimeout(()=>g.disconnect(),2000);mus=null;}
    if(!name)return;
    const gain=ac.createGain();gain.gain.value=musLevel;gain.connect(out);
    mus={name,gain,i:0,next:ac.currentTime+0.12,bpm:name==='fast'?134:104,prog:PROGS[0],mel:newMelody(),timer:0};
    mus.timer=setInterval(schedule,40);schedule();
  };
  Object.defineProperty(A,'playing',{get:()=>!!mus});
  A.names=Object.keys(SFX);
  root.HeistAudio=A;
})(globalThis);
