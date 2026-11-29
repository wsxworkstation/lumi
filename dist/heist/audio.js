/* 午夜怪盗 — sound effects, all made by the program (Web Audio): nothing to download, no copyright questions.
   window.HeistAudio: setup({key}) · unlock() (after a tap) · mode 'on' | 'off' · sfx(name).
   (A rough first version: no music yet. Sound files can be added later the way 星环防线 does it.) */
(root=>{
  'use strict';
  let ac=null,out=null,mode='on',key='lumi-heist-sound',noiseBuf=null;
  const A={};
  A.setup=(o={})=>{key=o.key||key;try{const m=localStorage.getItem(key);if(m==='on'||m==='off')mode=m;}catch{}};
  Object.defineProperty(A,'mode',{get:()=>mode,set:m=>{mode=m==='off'?'off':'on';try{localStorage.setItem(key,mode);}catch{}}});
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
    gold:()=>{[784,988,1175,1568,1976].forEach((f,i)=>tone('triangle',f,i*0.06,0.22,0.07));},
    last:()=>{for(let i=0;i<3;i++)tone('square',1046,i*0.22,0.12,0.06);},
    empty:()=>tone('triangle',[300,200],0,0.12,0.06),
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
  A.names=Object.keys(SFX);
  root.HeistAudio=A;
})(globalThis);
