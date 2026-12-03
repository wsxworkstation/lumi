/* 午夜怪盗 — music and sound effects, all made by the program (Web Audio): nothing to download, no copyright questions.
   window.HeistAudio: setup({key, phone}) · unlock() (after a tap) · mode 'all' | 'sfx' | 'off' (the phone: 'on' | 'off') ·
   sfx(name) · play(name, version) (the listening page) · music(name | null) · mood({chase, dark}) · musicLevel · PICK.
   (2026-12-03 「紧张感、刺激音乐、关于偷窃」) A spy / heist score written while it plays, two styles to choose from
   (A 怪盗爵士: a creeping chromatic pizzicato bass, finger snaps, brushes, vibraphone and brass stabs; B 潜行电子: a pulsing
   bass, ticking hats, dark pads and plucked arpeggios). Layers follow the game: a guard chasing → tremolo strings and toms;
   the blackout → everything muffled; the last 60 s ('fast') → quicker and fuller. The phones play no background music,
   only two short tense loops: 'chase' (a guard is after me) and 'tick' (the last 10 s).
   Most effects have two versions; PICK says which one the game uses (the listening page sound.html plays them all). */
(root=>{
  'use strict';
  let ac=null,out=null,bus=null,lp=null,mode='all',key='lumi-heist-sound',noiseBuf=null,musLevel=0.4,phone=false;
  const A={};
  // the versions the game uses (index into each list; the listening page shows them all)
  // (2026-12-03, the user's picks on the listening page: files first — 0 = Codex 1, 1 = Codex 2 — then the program's versions)
  const PICK={music:2,fast:0,open:0,steal:3,stolen:2,bank:0,alarm:1,dash:2,whistle:1,cuff:3,free:2,bigheist:2,win:0,end:0,enter:1,tick:0,copslip:1,tock:1};
  A.PICK=PICK;
  const norm=m=>m==='off'?'off':m==='sfx'?'sfx':'all';   // (old settings said 'on')
  A.setup=(o={})=>{key=o.key||key;phone=!!o.phone;if(o.music!=null)musLevel=o.music;if(phone)musLevel=0.3;try{const m=localStorage.getItem(key);if(m)mode=norm(m);}catch{}};
  Object.defineProperty(A,'mode',{get:()=>mode,set:m=>{mode=norm(m);try{localStorage.setItem(key,mode);}catch{}if(mode==='off'||(!phone&&mode!=='all'))A.music(null);}});
  Object.defineProperty(A,'musicLevel',{get:()=>musLevel,set:v=>{musLevel=v;if(mus)mus.gain.gain.setTargetAtTime(v,ac.currentTime,0.1);}});
  A.unlock=()=>{
    if(typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined')return;
    if(!ac){ac=new (root.AudioContext||root.webkitAudioContext)();out=ac.createGain();out.gain.value=0.85;
      const comp=ac.createDynamicsCompressor();out.connect(comp);comp.connect(ac.destination);
      // the music goes through its own low-pass (the blackout muffles it)
      lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=18000;lp.Q.value=0.7;bus=ac.createGain();bus.gain.value=2.6;bus.connect(lp);lp.connect(out);
      noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
    if(ac.state==='suspended')ac.resume();
    preload();
  };
  const ok=()=>ac&&ac.state==='running';

  /* ── Building blocks ── */
  // one note: type, frequency (or [from, to]), start (s from now, or an absolute time with o.abs), length, volume
  function tone(type,f,at,len,vol,dest=out,o={}){
    const t=o.abs?at:ac.currentTime+at,osc=ac.createOscillator(),g=ac.createGain();osc.type=type;if(o.det)osc.detune.value=o.det;
    if(Array.isArray(f)){osc.frequency.setValueAtTime(f[0],t);osc.frequency.exponentialRampToValueAtTime(f[1],t+len);}else osc.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(o.att||0.008));g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    let n=osc;if(o.lp){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.Q.value=o.q||1;
      if(Array.isArray(o.lp)){fl.frequency.setValueAtTime(o.lp[0],t);fl.frequency.exponentialRampToValueAtTime(o.lp[1],t+(o.lpT||len*0.4));if(o.lp[2])fl.frequency.exponentialRampToValueAtTime(o.lp[2],t+len);}
      else fl.frequency.value=o.lp;osc.connect(fl);n=fl;}
    n.connect(g);g.connect(dest);osc.start(t);osc.stop(t+len+0.03);
  }
  // a burst of noise through a filter (whooshes, clicks, hats)
  function noise(at,len,vol,f0,f1,q=1.2,dest=out,o={}){
    const t=o.abs?at:ac.currentTime+at,s=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;bp.type=o.type||'bandpass';bp.Q.value=q;
    bp.frequency.setValueAtTime(f0,t);if(f1!==f0)bp.frequency.exponentialRampToValueAtTime(f1,t+len);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(o.att||0.004));g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    s.connect(bp);bp.connect(g);g.connect(dest);s.start(t,Math.random()*0.5);s.stop(t+len+0.03);
  }
  const midi=n=>440*Math.pow(2,(n-69)/12);
  const coins=(at,n=3,base=1568)=>{for(let i=0;i<n;i++){tone('sine',base*(1+i*0.26),at+i*0.06,0.18,0.12);tone('triangle',base*2*(1+i*0.26),at+i*0.06,0.08,0.04);}};
  const click=(at,f=3000,v=0.3)=>noise(at,0.035,v,f,f*0.7,5);
  const dial=(at,n=4)=>{for(let i=0;i<n;i++)click(at+i*0.07,2600+i*250,0.22);};                 // a safe's dial turning
  const thud=(at,v=0.5)=>{tone('sine',[150,45],at,0.25,v);noise(at,0.08,0.25,700,200,1);};
  const brass=(f,at,len,vol)=>{tone('sawtooth',f,at,len,vol,out,{lp:[500,3200,900],lpT:0.06,q:2});tone('sawtooth',f,at,len,vol*0.6,out,{lp:[500,3000,800],lpT:0.06,det:12});};
  const vibe=(f,at,len,vol)=>{tone('sine',f,at,len,vol);tone('sine',f*4,at,len*0.3,vol*0.25);};

  /* ── Effects: each a list of versions; PICK chooses ── */
  const SFX={
    tap:[()=>tone('triangle',880,0,0.05,0.06)],
    count:[()=>{tone('square',660,0,0.12,0.06);click(0,1800,0.15);}],
    go:[()=>{brass(midi(52),0,0.18,0.07);brass(midi(59),0.16,0.18,0.07);brass(midi(64),0.32,0.45,0.08);noise(0.32,0.3,0.12,5000,3000,0.6);}],
    // into a vault: the dial turns
    enter:[()=>{dial(0,4);thud(0.3,0.25);},
           ()=>{dial(0,6);tone('triangle',[300,420],0.42,0.12,0.06);}],
    // a right answer: the door swings open, the gems
    open:[()=>{dial(0,3);noise(0.2,0.25,0.12,900,300,1.5);tone('triangle',784,0.22,0.12,0.1);tone('triangle',1175,0.3,0.2,0.1);coins(0.38,4);},
          ()=>{thud(0,0.35);[659,784,988,1319].forEach((f,i)=>vibe(f,0.12+i*0.07,0.5,0.08));coins(0.42,3,1976);}],
    // a wrong answer: the alarm
    alarm:[()=>{for(let i=0;i<3;i++)tone('square',[880,660],i*0.18,0.16,0.07);},
           ()=>{for(let i=0;i<2;i++){tone('sawtooth',[620,980],i*0.32,0.16,0.06);tone('sawtooth',[980,620],i*0.32+0.16,0.16,0.06);}click(0,1200,0.25);}],
    dash:[()=>noise(0,0.18,0.35,500,2400,0.9),
          ()=>{noise(0,0.14,0.3,3000,600,1.4);tone('sine',[500,1400],0,0.12,0.05);}],
    // robbing someone: a sly sweep and coins
    steal:[()=>{noise(0,0.12,0.3,1200,3000,1);coins(0.08,3,1760);tone('triangle',[523,784],0.1,0.15,0.06);},
           ()=>{tone('square',[300,1200],0,0.12,0.05,out,{lp:2500});[784,988,1175].forEach((f,i)=>vibe(f,0.1+i*0.06,0.35,0.08));coins(0.28,4,2093);}],
    stolen:[()=>{tone('sawtooth',[620,260],0,0.32,0.07);noise(0,0.14,0.2,1800,600,1);},
            ()=>{tone('triangle',[700,300],0,0.25,0.09);tone('triangle',[500,200],0.12,0.3,0.07);for(let i=0;i<4;i++)tone('sine',1800-i*250,0.1+i*0.06,0.1,0.05);}],
    // into the safe house: the vault door shuts, money counted
    bank:[()=>{tone('sine',1760,0,0.25,0.1);tone('sine',2637,0.05,0.3,0.08);coins(0.12,5,1319);},
          ()=>{thud(0,0.45);noise(0.02,0.18,0.15,400,150,1);for(let i=0;i<6;i++)click(0.2+i*0.045,4200,0.12);tone('triangle',1568,0.5,0.3,0.07);}],
    bigheist:[()=>{tone('sawtooth',[220,880],0,0.35,0.07);[523,659,784,1046,1319].forEach((f,i)=>tone('square',f,0.3+i*0.07,0.18,0.06));coins(0.5,8,1568);},
              ()=>{brass(midi(52),0,0.14,0.08);brass(midi(55),0.14,0.14,0.08);brass(midi(59),0.28,0.14,0.08);brass(midi(64),0.42,0.6,0.09);
                   thud(0.42,0.4);coins(0.5,9,1760);noise(0.42,0.6,0.1,6000,2500,0.6);}],
    lvl:[()=>{[523,784,1046,1568].forEach((f,i)=>tone('triangle',f,i*0.07,0.2,0.08));tone('sine',[1568,2093],0.3,0.3,0.06);}],
    // a guard has seen you
    whistle:[()=>{tone('sine',[2400,2600],0,0.12,0.07);tone('sine',[2400,2700],0.16,0.3,0.07);},
             ()=>{tone('sine',[2600,2500],0,0.5,0.06,out,{att:0.02});tone('sine',[2620,2520],0,0.5,0.03,out,{det:30});noise(0,0.5,0.05,2600,2600,8);}],
    // handcuffs
    cuff:[()=>{noise(0,0.05,0.3,3500,2500,4);tone('square',[700,500],0.05,0.12,0.05);noise(0.14,0.05,0.3,3200,2200,4);},
          ()=>{for(const at of [0,0.12])for(let i=0;i<3;i++)click(at+i*0.025,3800-i*300,0.28);tone('triangle',[420,280],0.2,0.25,0.06);}],
    // freed: the cuffs fall off, run!
    free:[()=>{click(0,3000,0.25);tone('triangle',[600,1200],0.05,0.15,0.08);[784,1046].forEach((f,i)=>tone('square',f,0.2+i*0.08,0.12,0.05));},
          ()=>{noise(0,0.06,0.3,4000,2500,4);noise(0.08,0.25,0.25,800,3000,1);tone('sine',[500,1500],0.08,0.2,0.06);}],
    copslip:[()=>{tone('triangle',[600,150],0,0.3,0.1);thud(0.25,0.35);for(let i=0;i<3;i++)tone('sine',[2400,2900],0.35+i*0.1,0.07,0.04);}],
    gold:[()=>{[784,988,1175,1568,1976].forEach((f,i)=>tone('triangle',f,i*0.06,0.22,0.07));}],
    last:[()=>{for(let i=0;i<3;i++)tone('square',1046,i*0.22,0.12,0.06);brass(midi(40),0.66,0.5,0.08);}],
    // the last 10 s, once a second (the last 3 sharper)
    tick:[()=>{click(0,2400,0.32);tone('sine',[1200,900],0,0.05,0.05);},
          ()=>{tone('square',1568,0,0.04,0.05,out,{lp:4000});click(0.25,1800,0.18);}],
    tock:[()=>{click(0,3200,0.4);tone('square',[1760,1320],0,0.09,0.07);}],
    empty:[()=>tone('triangle',[300,200],0,0.12,0.06)],
    event:[()=>{[660,880,1175].forEach((f,i)=>{tone('square',f,i*0.16,0.12,0.06);tone('square',f,0.55+i*0.16,0.12,0.06);});}],
    rain:[()=>{for(let i=0;i<9;i++)tone('sine',1400+Math.random()*1600,i*0.05,0.15,0.06);}],
    dark:[()=>{tone('sawtooth',[600,60],0,0.7,0.08);noise(0,0.5,0.15,2000,200,0.8);click(0,900,0.4);}],
    beat:[()=>{tone('sine',[90,50],0,0.16,0.3);tone('sine',[80,45],0.2,0.18,0.22);}],   // a heartbeat (carrying a lot)
    skill:[()=>{[659,880,1175,1568].forEach((f,i)=>tone('triangle',f,i*0.05,0.16,0.07));}],
    shield:[()=>{tone('sine',[440,880],0,0.3,0.09);tone('sine',[660,1320],0.05,0.3,0.05);}],
    invis:[()=>{noise(0,0.35,0.18,3000,600,0.8);tone('sine',[900,300],0,0.35,0.05);}],
    boots:[()=>{noise(0,0.2,0.25,600,3200,1);tone('square',[300,900],0,0.18,0.04);}],
    banana:[()=>{tone('triangle',[900,250],0,0.28,0.09);noise(0.02,0.1,0.15,2000,800,2);}],
    slime:[()=>{tone('sine',[180,90],0,0.25,0.12);noise(0,0.18,0.2,500,200,1.5);}],
    siren:[()=>{for(let i=0;i<4;i++)tone('sawtooth',i%2?[960,760]:[760,960],i*0.22,0.2,0.04);}],
    busted:[()=>{noise(0,0.3,0.35,1500,300,0.7);tone('square',[400,120],0,0.3,0.06);coins(0.12,3,1200);}],
    // the end: the winner's swagger, everyone else's 收工
    win:[()=>{[523,659,784,1046,784,1046,1318].forEach((f,i)=>tone('square',f,i*0.12,i===6?0.5:0.14,0.06));},
         ()=>{[[0,0],[0.18,3],[0.36,7],[0.54,10],[0.8,12]].forEach(([t,n],i)=>brass(midi(52+n),t,i===4?0.9:0.16,0.08));
              [0,0.36,0.8].forEach(t=>thud(t,0.3));noise(0.8,0.8,0.1,6000,2500,0.6);coins(0.85,6,1760);}],
    end:[()=>{[784,659,523,392].forEach((f,i)=>tone('triangle',f,i*0.14,0.22,0.08));},
         ()=>{[[0,67],[0.2,66],[0.4,64],[0.7,59]].forEach(([t,n],i)=>vibe(midi(n),t,i===3?0.9:0.3,0.09));tone('triangle',midi(40),0.7,0.9,0.12);}]
  };
  /* ── Codex's sound files (2026-12-03, dist/heist/sound/, list in docs/night-heist-sound.md). Each name's choices are
     its files first ('Codex 1', 'Codex 2'), then the program's versions; PICK is an index into that list (0 = the first
     file). A file not loaded yet plays the program's first version instead. ── */
  const FILES={enter:['enter-1','enter-2'],open:['open-1','open-2'],alarm:['alarm-1','alarm-2'],bank:['bank-1','bank-2'],dash:['dash-1','dash-2'],
    steal:['steal-1','steal-2'],stolen:['stolen-1','stolen-2'],whistle:['whistle-1','whistle-2'],cuff:['cuff-1','cuff-2'],
    bigheist:['bigheist'],free:['free'],copslip:['copslip'],siren:['siren'],busted:['busted'],lvl:['lvl'],skill:['skill'],event:['event'],dark:['dark'],
    tick:['tick'],tock:['tock'],win:['win'],end:['end'],last:['last'],go:['go'],
    music:['main-1','main-2'],fast:['final']};
  const MUSIC_FILES=['main-1','main-2','final','chase'],PHONE_FILES=['phone-chase','phone-tick'];
  const base=(()=>{try{const src=document.currentScript?.src||location.href,u=new URL('./sound/',src),v=new URL(src).searchParams.get('v');return f=>{const x=new URL(f+'.mp3',u);if(v)x.searchParams.set('v',v);return x.href;};}catch{return null;}})();
  const bufs=new Map(),loading=new Map();
  function load(file){if(bufs.has(file))return Promise.resolve(bufs.get(file));if(loading.has(file))return loading.get(file);if(!ac||!base)return Promise.resolve(null);
    const p=fetch(base(file)).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((res,rej)=>ac.decodeAudioData(b,res,rej))).then(b=>{bufs.set(file,b);return b;}).catch(()=>null);
    loading.set(file,p);return p;}
  let preloaded=false;
  function preload(){if(preloaded||!ac)return;preloaded=true;
    // the effects first (small), then the picked music, then the rest one at a time; phones never load the background music
    const chosen=k=>opts(k)[PICK[k]|0]?.file;
    const sfx=Object.keys(FILES).filter(k=>k!=='music'&&k!=='fast').map(chosen).filter(Boolean);
    const list=phone?[...sfx,...PHONE_FILES]:[...sfx,chosen('music'),chosen('music')?'chase':null,chosen('fast')].filter(Boolean);
    (async()=>{for(const f of [...new Set(list)])await load(f);})();}
  // the choices for a name: [{label, file} | {label, fn}]
  function opts(name){const L=[];(FILES[name]||[]).forEach((f,i)=>L.push({label:'Codex '+(i+1),file:f}));
    if(name==='music'||name==='fast')['程序 A','程序 B'].forEach((l,i)=>L.push({label:l,style:i}));else(SFX[name]||[]).forEach((fn,i)=>L.push({label:SFX[name].length>1?'程序 '+'AB'[i]:'程序版',fn}));return L;}
  function playFile(file,vol=0.9){const b=bufs.get(file);if(!b)return false;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=vol;s.connect(g);g.connect(out);s.start();return true;}
  function run(o,name){if(o.file&&playFile(o.file))return;const fn=o.fn||SFX[name]?.[0];if(fn)try{fn();}catch{}}
  A.sfx=name=>{if(mode==='off'||!ok())return;const L=opts(name);if(!L.length)return;run(L[Math.min(PICK[name]||0,L.length-1)],name);};
  A.play=(name,v=0)=>{A.unlock();if(!ac)return;const o=opts(name)[v];if(!o)return;
    const go=()=>{if(o.file&&!bufs.has(o.file))load(o.file).then(()=>run(o,name));else run(o,name);};ac.state==='running'?go():ac.resume().then(go);};
  A.options=name=>opts(name).map(o=>o.label);
  A.prepare=(name,v)=>{A.unlock();const o=opts(name)[v];return o?.file?load(o.file):Promise.resolve();};
  A.loadFile=f=>{A.unlock();return load(f);};
  A.versions=name=>opts(name).length;
  A.names=[...new Set([...Object.keys(FILES).filter(k=>k!=='music'&&k!=='fast'),...Object.keys(SFX)])];

  /* ── The music: written while it plays, a sixteenth-note step at a time ── */
  let mus=null,moodNow={chase:false,dark:false};
  // E minor. Chord roots (semitones from E) for each two bars: i – iv – VI – V (with a creeping chromatic line)
  const PROGS=[[0,5,8,7],[0,8,5,7],[0,3,5,7],[0,5,3,-1]];
  const MINOR=[0,2,3,5,7,8,10,12,14,15];
  function newMelody(dense){const m=[];for(let i=0;i<32;i++)m.push(Math.random()<(i%8===0?0.55:i%2?0.1:dense?0.35:0.2)?MINOR[Math.floor(Math.random()*MINOR.length)]:null);return m;}
  function pz(D,f,t,len,vol){tone('triangle',f,t,len,vol,D,{abs:1,lp:1100});tone('sine',f,t,len*0.6,vol*0.6,D,{abs:1});}   // plucked bass
  function snap(D,t,vol){noise(t,0.05,vol,2600,2200,3,D,{abs:1});noise(t,0.02,vol*0.6,6000,6000,1,D,{abs:1,type:'highpass'});}
  function hat(D,t,len,vol){noise(t,len,vol,7500,7500,0.7,D,{abs:1,type:'highpass'});}
  function kick(D,t,vol){tone('sine',[130,42],t,0.22,vol,D,{abs:1});}
  function tom(D,t,f,vol){tone('sine',[f,f*0.55],t,0.25,vol,D,{abs:1});}
  function stab(D,f,t,len,vol){tone('sawtooth',f,t,len,vol,D,{abs:1,lp:[500,2800,700],lpT:0.04,q:2});tone('sawtooth',f*1.5,t,len,vol*0.5,D,{abs:1,lp:[500,2400,600],lpT:0.04});}
  function strings(D,f,t,len,vol,trem){
    for(const det of [-8,8]){const o=ac.createOscillator(),g=ac.createGain(),fl=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;o.detune.value=det;
      fl.type='lowpass';fl.frequency.value=2200;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.03);g.gain.setValueAtTime(vol,t+len-0.05);g.gain.linearRampToValueAtTime(0.0001,t+len);
      if(trem){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=13;lg.gain.value=vol*0.8;l.connect(lg);lg.connect(g.gain);l.start(t);l.stop(t+len+0.03);}
      o.connect(fl);fl.connect(g);g.connect(D);o.start(t);o.stop(t+len+0.03);}
  }
  function pad(D,f,t,len,vol){for(const m of [1,1.5,2]){const o=ac.createOscillator(),g=ac.createGain(),fl=ac.createBiquadFilter();o.type='triangle';o.frequency.value=f*m;
    fl.type='lowpass';fl.frequency.value=900;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol/m,t+len*0.4);g.gain.linearRampToValueAtTime(0.0001,t+len);
    o.connect(fl);fl.connect(g);g.connect(D);o.start(t);o.stop(t+len+0.03);}}

  // Style A — 怪盗爵士 (sneaky jazz)
  function stepJazz(M,i,t){
    const s=i%16,D=M.gain,fast=M.name==='fast',chase=moodNow.chase,bar=Math.floor(i/16);
    const root=40+M.prog[Math.floor(i/32)%4];
    // the creeping bass: root, root, the half step up, back (a different shape every other bar)
    // a driving eighth-note bass that creeps up by half steps (the heist ostinato)
    const OST=bar%2?[0,0,3,0,6,5,3,2]:[0,0,1,0,3,2,1,-1];
    if(s%2===0)pz(D,midi(root+OST[s>>1]),t,0.16,0.34);
    if(s===0||s===8||(fast&&(s===4||s===12))||(s===14&&bar%2))kick(D,t,0.5);
    if(s===4||s===12){snap(D,t,0.32);noise(t,0.13,0.2,1900,1500,1.2,D,{abs:1});}
    hat(D,t,s%4===2?0.05:0.025,s%4===2?0.08:0.045);
    if(s%4===0)strings(D,midi(root+12+(bar%2&&s===8?1:0)),t,M.st*1.4,0.03,false);                  // staccato strings
    if(fast&&s%2===1)strings(D,midi(root+19),t,M.st*0.9,0.02,false);
    const n=M.mel[i%32];if(n!=null&&(s%2===0||fast)){const f=midi(root+24+n);tone('sine',f,t,0.45,0.05,D,{abs:1});tone('sine',f*4,t,0.12,0.012,D,{abs:1});}   // the vibraphone
    if((s===14&&bar%2===1)||(s===0&&bar%4===0))stab(D,midi(root+12),t,0.22,0.06);                   // brass hits
    if(fast&&s===0&&bar%2===0)stab(D,midi(root+12),t,0.3,0.04);
    if(chase){if(s%2===0)strings(D,midi(root+12+(s%8<4?0:1)),t,M.st*1.9,0.022,false);if(s===12||s===14)tom(D,t,s===12?160:120,0.3);}
  }
  // Style B — 潜行电子 (stealth electronic)
  function stepElec(M,i,t){
    const s=i%16,D=M.gain,fast=M.name==='fast',chase=moodNow.chase,bar=Math.floor(i/16);
    const root=40+M.prog[Math.floor(i/32)%4];
    if(s%2===0)tone('sawtooth',midi(root+(s%8===6?7:0)),t,M.st*1.6,s%4===0?0.09:0.05,D,{abs:1,lp:[300,900,300],lpT:0.03,q:4});   // the pulsing bass
    if(s===0||s===10||(fast&&s===8))kick(D,t,0.5);
    if(s===4||s===12)noise(t,0.14,0.16,1800,1400,1.2,D,{abs:1});
    hat(D,t,s%4===2?0.05:0.02,s%4===2?0.07:0.035);
    if(s===0&&bar%2===0)pad(D,midi(root+12),t,M.st*32,0.05);
    const arp=[0,3,7,10,12,7,3,7],n=M.mel[i%32];
    if(s%2===1||fast)tone('square',midi(root+24+arp[(i>>1)%8]),t,0.08,n!=null?0.03:0.016,D,{abs:1,lp:2400});
    if(n!=null&&s%4===0)tone('triangle',midi(root+31+n),t,0.25,0.03,D,{abs:1});
    if(fast&&s===14)noise(t,0.25,0.06,1000,6000,1,D,{abs:1});                                          // a rising sweep
    if(chase){if(s%2===0)strings(D,midi(root+12+(s%8<4?0:1)),t,M.st*1.9,0.02,false);if(s%4===3)tom(D,t,140,0.25);}
  }
  // the phone's short loops: 'chase' (strings and drums) and 'tick' (a low pulse and ticks)
  function stepChase(M,i,t){const s=i%16,D=M.gain,root=40;
    if(s%2===0)strings(D,midi(root+12+[0,0,1,0,3,1,0,-1][(i>>1)%8]),t,M.st*1.9,0.035,false);
    if(s===0||s===6||s===8)kick(D,t,0.5);if(s===4||s===12)noise(t,0.12,0.18,1800,1400,1.2,D,{abs:1});if(s%2===1)hat(D,t,0.03,0.05);
    if(s%4===0)pz(D,midi(root),t,0.15,0.3);}
  function stepTick(M,i,t){const s=i%16,D=M.gain;
    if(s%4===0){pz(D,midi(40),t,0.3,0.35);tone('sine',[90,50],t,0.16,0.3,D,{abs:1});}
    if(s%2===0)noise(t,0.03,s%4===0?0.25:0.12,3000,2400,5,D,{abs:1});
    if(s===8)strings(D,midi(64+((i>>4)%2)),t,M.st*8,0.025,true);}
  const STYLES=[stepJazz,stepElec];
  function step(i,t){
    const M=mus;
    if(i%128===0)M.prog=PROGS[Math.floor(Math.random()*PROGS.length)];
    if(i%64===0)M.mel=newMelody(M.name==='fast');
    (M.name==='chase'?stepChase:M.name==='tick'?stepTick:STYLES[M.style])(M,i,t);
  }
  function schedule(){if(!mus||mus.file)return;
    const bpm=mus.base*(moodNow.chase&&mus.name==='main'?1.08:1);mus.st=60/bpm/4;
    while(mus.next<ac.currentTime+0.25){step(mus.i,mus.next);mus.next+=mus.st;mus.i++;}}
  const BPM={main:[118,116],fast:[138,140],chase:[148,148],tick:[120,120]};
  // which file a piece of music would use (null = the program's music)
  function musicFile(name){
    if(name==='chase')return 'phone-chase';if(name==='tick')return 'phone-tick';
    const o=opts(name==='fast'?'fast':'music')[(name==='fast'?PICK.fast:PICK.music)|0];return o?.file||null;}
  A.music=name=>{
    if(!ok()||mode==='off'||(!phone&&mode!=='all'))name=null;
    const file=name?musicFile(name):null;
    if((mus?.name||null)===(name||null)&&!(mus?.waiting&&bufs.has(file)))return;   // (a file that has just loaded replaces the program's stand-in)
    if(mus){clearInterval(mus.timer);const g=mus.gain;g.gain.setTargetAtTime(0.0001,ac.currentTime,0.25);setTimeout(()=>{try{mus0?.src?.stop();mus0?.layer?.stop();}catch{}g.disconnect();},1500);const mus0=mus;mus=null;}
    if(!name)return;
    if(file&&bufs.has(file)){
      const gain=ac.createGain();gain.gain.value=0.0001;gain.gain.setTargetAtTime(musLevel*(phone?2.2:1.25),ac.currentTime,0.15);gain.connect(lp);
      const t0=ac.currentTime+0.05,src=ac.createBufferSource();src.buffer=bufs.get(file);src.loop=name!=='tick';src.connect(gain);src.start(t0);
      mus={name,gain,src,file:true,timer:0};
      // the chase layer: same tempo and key, started on the same beat, silent until a guard chases someone
      if(name==='main'&&bufs.has('chase')){const lg=ac.createGain();lg.gain.value=0;lg.connect(gain);const l=ac.createBufferSource();l.buffer=bufs.get('chase');l.loop=true;l.connect(lg);l.start(t0);mus.layer=l;mus.layerG=lg;
        if(moodNow.chase)lg.gain.setTargetAtTime(0.5,ac.currentTime,0.3);}
      return;}
    if(file&&!phone)load(file);
    if(file&&phone){load(file);mus={name,gain:ac.createGain(),waiting:true,timer:0};return;}   // a phone waits for its file (no program loop)
    const gain=ac.createGain();gain.gain.value=0.0001;gain.gain.setTargetAtTime(musLevel,ac.currentTime,0.15);gain.connect(bus);
    const style=opts(name==='fast'?'fast':'music')[(name==='fast'?PICK.fast:PICK.music)|0]?.style??0;
    mus={name,gain,style,i:0,next:ac.currentTime+0.12,base:(BPM[name]||BPM.main)[style],st:0.15,prog:PROGS[0],mel:newMelody(name==='fast'),timer:0};
    if(file)mus.waiting=true;
    mus.timer=setInterval(schedule,40);schedule();
  };
  // the game's state: a guard chasing someone (strings and toms join), the blackout (the music goes muffled)
  A.mood=(m={})=>{if(!ac)return;const dark=!!m.dark;if(mus?.layerG&&!!m.chase!==moodNow.chase)mus.layerG.gain.setTargetAtTime(m.chase?0.5:0,ac.currentTime,m.chase?0.3:0.8);
    moodNow={chase:!!m.chase,dark};
    lp.frequency.setTargetAtTime(dark?520:18000,ac.currentTime,dark?0.25:0.4);};
  Object.defineProperty(A,'playing',{get:()=>mus?.name||null});
  A.STYLES=['怪盗动作','潜行电子'];
  root.HeistAudio=A;
})(globalThis);
