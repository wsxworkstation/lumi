/* 第 13 楼: every sound is made here with Web Audio (nothing to download).
   An empty store at night: a low hum, a draught, creaks, and a far, out-of-tune music box. A heartbeat gets faster when a
   toy is near. While the student answers a question it is quiet: only the lift's hum and a soft music box.
   Sound setting (localStorage lumi-floor13-sound): 0 all, 1 sounds only, 2 off. */
(function(){
  'use strict';
  const KEY='lumi-floor13-sound';let mode=0;try{mode=+(localStorage.getItem(KEY)||0)||0;}catch{}
  let ctx=null,master,music,sfx,wet,noiseBuf,scene='off',mild=false,timer=0,near=0,beatAt=0,noteAt=0,noteI=0,creakAt=0,bed=null,box=null,dst=null;
  const f=n=>440*Math.pow(2,(n-69)/12);
  function init(){
    if(ctx){if(ctx.state==='suspended')ctx.resume();return;}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();
    master=ctx.createGain();master.gain.value=.8;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=6;master.connect(comp);comp.connect(ctx.destination);
    music=ctx.createGain();sfx=ctx.createGain();music.connect(master);sfx.connect(master);
    noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const n=ctx.sampleRate*1.8,ir=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const b=ir.getChannelData(c);for(let i=0;i<n;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6);}
    wet=ctx.createConvolver();wet.buffer=ir;const w=ctx.createGain();w.gain.value=.35;wet.connect(w);w.connect(master);
    apply();timer=setInterval(tick,60);
  }
  function apply(){if(!ctx)return;music.gain.setTargetAtTime(mode===0?1:0,ctx.currentTime,.05);sfx.gain.setTargetAtTime(mode===2?0:mild?.6:1,ctx.currentTime,.05);}
  function env(g,t,v,a,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
  function tone(t,fr,d,o={}){const s=ctx.createOscillator(),g=ctx.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(fr,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);if(o.det)s.detune.value=o.det;
    env(g,t,o.vol??.2,o.a??.005,d);let last=g;s.connect(g);if(o.lp){const l=ctx.createBiquadFilter();l.type='lowpass';l.frequency.value=o.lp;g.connect(l);last=l;}last.connect(o.bus||dst||sfx);if(o.wet)last.connect(wet);s.start(t);s.stop(t+(o.a??.005)+d+.05);return s;}
  function noise(t,d,o={}){const s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;s.loop=true;q.type=o.type||'lowpass';q.frequency.setValueAtTime(o.f||800,t);if(o.to)q.frequency.exponentialRampToValueAtTime(o.to,t+d);q.Q.value=o.q??1;env(g,t,o.vol??.2,o.a??.005,d);s.connect(q);q.connect(g);g.connect(o.bus||dst||sfx);if(o.wet)g.connect(wet);s.start(t,Math.random());s.stop(t+(o.a??.005)+d+.05);}
  const bell=(t,n,v=.1,o={})=>{tone(t,f(n),1.5,{vol:v,det:o.det||0,bus:o.bus,wet:1});tone(t,f(n)*2.76,.5,{vol:v*.35,bus:o.bus});tone(t,f(n)*5.4,.12,{vol:v*.2,bus:o.bus});};
  const thump=(t,v=.5,fr=62)=>{tone(t,fr*1.9,.22,{to:fr*.6,vol:v});noise(t,.07,{f:300,vol:v*.4});};

  const SFX={
    foot(t){noise(t,.05,{f:420,vol:.5});},footrun(t){noise(t,.07,{f:620,vol:.7});thump(t,.1,80);},
    stomp(t){thump(t,.55,48);noise(t,.09,{f:340,vol:.3});},hopfar(t){tone(t,170,.1,{to:260,vol:.22});noise(t+.1,.05,{f:600,vol:.35});},
    part(t){[76,81,88].forEach((n,i)=>bell(t+i*.07,n,.15));noise(t,.05,{type:'highpass',f:3000,vol:.12});},
    torch(t){noise(t,.025,{type:'bandpass',f:2400,q:3,vol:.6});},hide(t){noise(t,.45,{type:'bandpass',f:380,to:260,q:12,vol:1,a:.12});thump(t+.45,.35,85);},
    sniff(t){for(const d of [0,.35,.8])noise(t+d,.22,{type:'bandpass',f:1300,to:2100,q:2.500,vol:.42,a:.06});},
    heard(t){tone(t,88,.4,{type:'sawtooth',to:120,vol:.22,lp:480,a:.05,wet:1});},
    spot(t){if(mild){SFX.rear(t);return;}for(const [f0,d] of [[233,0],[247,8],[466,-9]])tone(t,f0,.7,{type:'sawtooth',to:f0*1.500,det:d,vol:.3,lp:2600,wet:1});SFX.rear(t);noise(t,.3,{type:'bandpass',f:1200,to:2600,vol:.35});},
    crash(t){thump(t,.9,45);for(let i=0;i<7;i++)noise(t+i*.06,.12,{type:'bandpass',f:700+Math.random()*2400,q:4,vol:.6});},
    stuck(t){noise(t,.5,{type:'bandpass',f:900,to:300,q:9,vol:1.200,a:.02});thump(t+.1,.8,44);},
    drop(t){tone(t,520,1.100,{type:'sawtooth',to:90,vol:.1,lp:1200});noise(t,1.100,{type:'bandpass',f:500,to:1600,q:2,vol:.3,a:.3});},
    tap(t){noise(t,.05,{f:900,vol:.32});tone(t,150,.08,{type:'square',to:90,vol:.1,lp:700});},
    dud(t){tone(t,95,.09,{type:'square',vol:.07,lp:500});},
    ding(t){bell(t,84,.16);bell(t+.26,79,.14);},
    open(t){noise(t,.85,{type:'bandpass',f:500,to:900,q:3,vol:.16,a:.1});tone(t,70,.8,{type:'sawtooth',to:92,vol:.07,lp:300});SFX.ding(t);},
    slam(t){thump(t,.75,70);noise(t,.3,{f:1400,to:200,vol:.4,wet:1});tone(t,310,.5,{type:'triangle',vol:.06,wet:1});},
    bang(t){thump(t,.8,48);noise(t,.2,{f:500,vol:.35,wet:1});thump(t+.32,.55,46);},
    rear(t){tone(t,60,.5,{type:'sawtooth',to:130,vol:.2,lp:500,a:.1,wet:1});noise(t,.5,{type:'bandpass',f:200,to:500,q:4,vol:.8,a:.15});},
    run(t){for(let i=0;i<8;i++)thump(t+i*.14,.28+i*.045,55);noise(t,1.1,{type:'bandpass',f:180,to:900,q:2,vol:.25,a:.7});},
    grab(t){for(let i=0;i<3;i++)noise(t+i*.09,.06,{type:'bandpass',f:2200-i*300,q:6,vol:1.1});SFX.scrape(t+.2);},
    scrape(t){noise(t,.9,{type:'bandpass',f:1700,to:900,q:14,vol:1.3,a:.2,wet:1});},
    step(t){for(let i=0;i<3;i++){tone(t+i*.09,520-i*70,.05,{type:'square',vol:.22,lp:1500,wet:1});noise(t+i*.09,.03,{type:'bandpass',f:1400,q:5,vol:.7});}},
    lit(t){noise(t,.4,{type:'highpass',f:3800,vol:.12,wet:1});tone(t,1250,.3,{type:'sawtooth',to:700,vol:.035});},
    hop(t){tone(t,210,.12,{to:360,vol:.16});noise(t+.12,.05,{f:500,vol:.2});},
    hush(t){tone(t,900,.35,{type:'triangle',to:240,vol:.12});noise(t,.12,{type:'bandpass',f:2600,q:8,vol:.25});},
    lure(t){tone(t,440,.18,{type:'square',vol:.06,lp:1500});tone(t+.22,440,.18,{type:'square',vol:.06,lp:1500});},
    seen(t){tone(t,f(40),1.6,{type:'sawtooth',vol:.07,lp:420,a:.3,wet:1});tone(t,f(46),1.6,{type:'sawtooth',vol:.05,lp:420,a:.4,wet:1});},
    guest(t){[72,76,79,84].forEach((n,i)=>bell(t+i*.08,n,.1));},
    giggle(t){for(let i=0;i<4;i++)tone(t+i*.08,620+(i%2)*160,.07,{type:'triangle',vol:.12,wet:1});},
    refused(t){tone(t,392,.3,{type:'triangle',to:330,vol:.16});tone(t+.28,311,.5,{type:'triangle',to:262,vol:.16});},
    blocked(t){SFX.slam(t);SFX.bang(t+.3);[67,72].forEach((n,i)=>bell(t+.75+i*.1,n,.08));},
    poke(t){tone(t,880,.12,{type:'square',to:220,vol:.12,lp:2200});},
    heart(t){[76,79,83,88].forEach((n,i)=>bell(t+i*.09,n,.13));},
    right(t){bell(t,79,.15);bell(t+.1,84,.15);bell(t+.2,88,.12);},
    wrong(t){tone(t,196,.25,{type:'triangle',to:165,vol:.18});for(let i=0;i<4;i++)noise(t+.1+i*.07,.03,{type:'highpass',f:3000,vol:.12});},
    rip(t){noise(t,.3,{type:'bandpass',f:900,to:3600,q:2,vol:1.3});},
    card(t){noise(t,.25,{type:'bandpass',f:1500,q:2,vol:.12});bell(t+.1,72,.08);},
    boss(t){SFX.bang(t);SFX.rear(t+.5);tone(t+.4,41,1.8,{type:'sawtooth',to:58,vol:.32,lp:380,a:.3,wet:1});noise(t+.4,1.6,{type:'bandpass',f:240,to:120,q:2,vol:.5,a:.3,wet:1});},
    scare(t){   // loud, but the limiter keeps it safe
      if(mild){tone(t,300,.25,{type:'triangle',to:620,vol:.2});tone(t+.2,620,.25,{type:'triangle',to:300,vol:.15});return;}
      for(const [fr,dt] of [[740,0],[784,9],[1047,-14],[1109,20],[233,0]])tone(t,fr,1.1,{type:'sawtooth',to:fr*.72,det:dt,vol:.15,a:.004,lp:4200,wet:1});
      noise(t,.9,{type:'bandpass',f:2600,to:500,q:.8,vol:.55});thump(t,.8,45);thump(t+.13,.8,40);tone(t+.1,70,.9,{type:'sawtooth',to:38,vol:.3,lp:500});},
    over(t){[60,58,55,51,48].forEach((n,i)=>bell(t+i*.42,n,.13,{det:-i*18}));},
    win(t){[60,64,67,72,76,79,84,88].forEach((n,i)=>bell(t+i*.13,n,.14));[72,76,79,84].forEach(n=>bell(t+1.25,n,.1));},
  };
  function play(k){init();if(!ctx||mode===2||!SFX[k])return;SFX[k](ctx.currentTime+.01);}
  function at(k,pan,gain){   // heard from one side, softer when far
    init();if(!ctx||mode===2||!SFX[k]||gain<.02)return;const v=ctx.createGain();v.gain.value=Math.min(1.300,gain);let n=v;if(ctx.createStereoPanner){n=ctx.createStereoPanner();n.pan.value=Math.max(-1,Math.min(1,pan));v.connect(n);}n.connect(sfx);dst=v;try{SFX[k](ctx.currentTime+.01);}finally{dst=null;}setTimeout(()=>n.disconnect(),4000);
  }

  /* ---------- what is always there ---------- */
  function startBed(){
    if(bed||!ctx)return;const g=ctx.createGain();g.gain.value=.0001;g.connect(music);
    const a=[];for(const [fr,v] of [[41,.16],[41.6,.14],[61.5,.05]]){const o=ctx.createOscillator(),q=ctx.createGain();o.type='triangle';o.frequency.value=fr;q.gain.value=v;o.connect(q);q.connect(g);o.start();a.push(o);}
    const w=ctx.createBufferSource(),b=ctx.createBiquadFilter(),q=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();w.buffer=noiseBuf;w.loop=true;b.type='bandpass';b.frequency.value=320;b.Q.value=1.6;q.gain.value=.07;lfo.frequency.value=.11;lg.gain.value=170;lfo.connect(lg);lg.connect(b.frequency);w.connect(b);b.connect(q);q.connect(g);w.start();lfo.start();a.push(w,lfo);
    bed={g,a};
  }
  // a small waltz in A minor for the far music box; it goes flat and slow, like a tired spring
  const TUNE=[69,72,76,75,76,72, 71,74,77,76,74,71, 69,72,76,81,80,76, 77,74,71,68,71,64];
  function tick(){
    if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime;
    if(scene==='off'){if(bed)bed.g.gain.setTargetAtTime(.0001,t,.4);return;}
    startBed();bed.g.gain.setTargetAtTime(scene==='ride'?.5:scene==='title'?.7:1.1,t,.5);
    if(scene!=='play'||near<.05){if(t>noteAt){noteAt=t+(scene==='ride'?.42:.56)+Math.random()*.05+(noteI%6===5?.4:0);const n=TUNE[noteI++%TUNE.length];if(scene!=='play'||noteI%24<14)bell(t+.02,n,scene==='play'?.018:.034,{bus:music,det:-25+Math.sin(noteI/5)*22});}}
    if(box&&box.on&&t>box.at){box.at=t+.17;const n=[76,79,84,79,83,79,81,77,84,77,81,76][box.i++%12];bell(t+.01,n+(box.king?-12:0),.13);}
    if(scene==='play'){
      if(near>.12&&t>beatAt){beatAt=t+1.05-near*.66;const v=.12+near*.38;thump(t,v,50);thump(t+.16,v*.7,46);}
      if(t>creakAt){creakAt=t+3+Math.random()*6;if(Math.random()<.6)noise(t,.7,{type:'bandpass',f:420+Math.random()*500,to:300,q:18,vol:.28,a:.2,wet:1,bus:music});else thump(t,.12,70);}
    }
  }
  window.Floor13Audio={init,play,at,
    get mode(){return mode;},setMode(m){mode=m;try{localStorage.setItem(KEY,m);}catch{}apply();},
    setMild(m){mild=m;apply();},scene(s){scene=s;near=0;box=null;},near(v){near=Math.max(0,Math.min(1,v));},
    box(on,king){if(on==null){box=null;return;}if(!box)box={i:0,at:0};box.on=on;box.king=king;},
    pause(p){if(ctx)p?ctx.suspend():ctx.resume();}};
})();
