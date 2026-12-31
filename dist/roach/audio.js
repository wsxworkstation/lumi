/* 节拍打蟑螂 ROACH BEAT: sound. Written songs are made here; recordings (load) are cut into the same pieces.
   A segment's music (engine.js build().ev) is painted by synth.js into two recordings before it starts: "base" (drums, bass,
   chords, the tune you tap to) and "top" (hi-hats, arpeggio, percussion). They start on the same sample, so timing is
   exact and the phone has nothing to calculate while playing; the combo only turns "top" up. */
(function(){
  'use strict';
  const KEY='lumi-roach-mute';
  let ctx=null,master,music,sfx,noise,mute=localStorage.getItem(KEY)==='1',cur=null,topG=null,calm=null;
  const hz=n=>440*Math.pow(2,(n-69)/12);
  function init(){
    if(!ctx){
      try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}   // iPhone: also heard with the silent switch on
      ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
      master=ctx.createGain();master.gain.value=mute?0:0.9;
      const lim=ctx.createDynamicsCompressor();lim.threshold.value=-5;lim.ratio.value=8;lim.attack.value=0.002;lim.release.value=0.12;
      master.connect(lim);lim.connect(ctx.destination);
      music=ctx.createGain();music.connect(master);sfx=ctx.createGain();sfx.connect(master);
      noise=noiseBuf(ctx);
    }
    if(ctx.state!=='running')ctx.resume();
    return ctx;
  }
  function noiseBuf(c){const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}

  /* one voice: oscillators → filter → loudness curve → out */
  function voice(c,out,t,n,d,o){
    const g=c.createGain(),f=c.createBiquadFilter(),a=o.a??0.004,r=o.r??0.05,v=o.v;
    f.type=o.ft||'lowpass';f.Q.value=o.q??0.7;f.frequency.setValueAtTime(o.f0??9000,t);if(o.f1)f.frequency.exponentialRampToValueAtTime(o.f1,t+(o.fd??d));
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);
    g.gain.setTargetAtTime(v*(o.sus??0.7),t+a,o.dec??0.12);g.gain.setValueAtTime(v*(o.sus??0.7),t+Math.max(a+0.01,d));g.gain.linearRampToValueAtTime(0,t+Math.max(a+0.01,d)+r);
    f.connect(g);g.connect(out);
    for(const [type,det,lv] of o.osc){
      const x=c.createOscillator(),l=c.createGain();x.type=type;x.frequency.setValueAtTime(hz(n),t);x.detune.value=det;
      if(o.slide)x.frequency.exponentialRampToValueAtTime(hz(n+o.slide),t+0.05);
      if(o.vib&&d>0.25){const w=c.createOscillator(),wg=c.createGain();w.frequency.value=5.5;wg.gain.setValueAtTime(0,t);wg.gain.linearRampToValueAtTime(o.vib,t+0.3);w.connect(wg);wg.connect(x.detune);w.start(t);w.stop(t+d+r);}
      l.gain.value=lv;x.connect(l);l.connect(f);x.start(t);x.stop(t+Math.max(a+0.01,d)+r+0.02);
    }
  }
  function hiss(c,out,buf,t,d,v,type,freq,q=0.8,to=0){
    const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;s.loop=true;f.type=type;f.frequency.setValueAtTime(freq,t);f.Q.value=q;if(to)f.frequency.exponentialRampToValueAtTime(to,t+d);
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);s.connect(f);f.connect(g);g.connect(out);s.start(t,(t*7.13)%1.5);s.stop(t+d+0.02);
  }
  function thump(c,out,t,f0,f1,d,v,sweep=0.05){
    const x=c.createOscillator(),g=c.createGain();x.frequency.setValueAtTime(f0,t);x.frequency.exponentialRampToValueAtTime(f1,t+sweep);
    g.gain.setValueAtTime(v,t);g.gain.setTargetAtTime(0,t+d*0.25,d*0.22);x.connect(g);g.connect(out);x.start(t);x.stop(t+d*1.6);
  }
  /* the music is painted by synth.js in a Worker */
  const VER=(document.currentScript?.src.split('?')[1])||'';let worker=null,ids=0;const wait=new Map();
  function ask(d){
    init();
    if(!worker){worker=new Worker('./synth.js'+(VER?'?'+VER:''));worker.onmessage=e=>{const w=wait.get(e.data.id);wait.delete(e.data.id);if(w)e.data.error?w[1](Error(e.data.error)):w[0](e.data.r);};worker.onerror=()=>{for(const w of wait.values())w[1](Error('synth'));wait.clear();worker=null;};}
    return new Promise((ok,no)=>{const id=++ids;wait.set(id,[ok,no]);worker.postMessage({...d,id,sr:ctx.sampleRate});});
  }
  const buffer=(L,R)=>{const b=ctx.createBuffer(2,L.length,ctx.sampleRate);b.getChannelData(0).set(L);b.getChannelData(1).set(R);return b;};
  async function render(ch){const r=await ask({ev:ch.ev,len:ch.end+0.9,style:ch.style,s16:ch.s16});const base=buffer(r[0],r[1]);return {base:ch.rec?lay(base,ch):base,top:buffer(r[2],r[3])};}
  /* a recording: decoded here, never sent anywhere; beat.js writes down its notes and beats */
  const MAX=300;let src=null;
  function hear(tap){return new Promise((ok,no)=>{const b=src.buf,k=Math.max(1,Math.floor(b.sampleRate/22050)),n=Math.floor(b.length/k),x=new Float32Array(n),chs=Array.from({length:Math.min(2,b.numberOfChannels)},(_,c)=>b.getChannelData(c));
    for(let i=0;i<n;i++){let s=0;for(const c of chs)for(let j=0;j<k;j++)s+=c[i*k+j];x[i]=s/k/chs.length;}
    const w=new Worker('./beat.js'+(VER?'?'+VER:''));w.onmessage=e=>{w.terminate();if(e.data.error)return no(Error(e.data.error));src.map=e.data.r;ok(src.map);};w.onerror=()=>{w.terminate();no(Error('beat'));};w.postMessage({x,sr:b.sampleRate/k,tap},[x.buffer]);});}
  async function load(data){
    init();src=null;let b=await ctx.decodeAudioData(data);
    if(b.duration>MAX){const c=ctx.createBuffer(Math.min(2,b.numberOfChannels),MAX*b.sampleRate,b.sampleRate);for(let i=0;i<c.numberOfChannels;i++)c.copyToChannel(b.getChannelData(i).subarray(0,c.length),i);b=c;}   // memory of small phones
    src={buf:b};return hear();
  }
  /* the count-in is already in o; lay the piece of the recording behind it, always equally loud */
  function lay(o,ch){
    const b=src.buf,sr=b.sampleRate,L=Math.round(ch.lead*sr),F=Math.round(ch.rec.from*sr),n=Math.round(ch.rec.to*sr),fade=0.35*sr,tail=1.2*sr;
    const a=[0,1].map(c=>b.getChannelData(Math.min(c,b.numberOfChannels-1)));let e=0,m=0;for(let i=0;i<n;i+=9){const v=a[0][F+i]||0;e+=v*v;m++;}
    const g=Math.min(8,0.2/(Math.sqrt(e/m)||1));
    for(let c=0;c<2;c++){const out=o.getChannelData(c);for(let i=-Math.round(fade);i<n+tail&&L+i<out.length;i++){const s=a[c][F+i];if(s===undefined)continue;
      const x=s*g*(i<0?1+i/fade:i>n?Math.max(0,1-(i-n)/tail):1),y=Math.abs(x);out[L+i]+=y<0.6?x:Math.sign(x)*(0.6+0.36*Math.tanh((y-0.6)/0.36));}}
    return o;
  }
  const loops={};
  async function renderCalm(id){if(!loops[id]){const L=window.RoachEngine.calmLoop(id),r=await ask({ev:L.ev,len:L.len,s16:L.s16,loop:true});loops[id]=buffer(r[0],r[1]);}return loops[id];}
  function stop(fade=0.05){
    if(!cur)return;const {srcs,g}=cur;cur=null;g.gain.setTargetAtTime(0,ctx.currentTime,fade);srcs.forEach(s=>{try{s.stop(ctx.currentTime+fade*6);}catch{}});
  }
  /* returns the moment (ctx time) at which second 0 of the recording sounds */
  function play(bufs,from=0,vol=1){
    stop(0.02);const t=ctx.currentTime+0.12,g=ctx.createGain();g.gain.value=vol;g.connect(music);
    const srcs=[[bufs.base,g],[bufs.top,g]].map(([b,o],i)=>{const s=ctx.createBufferSource();s.buffer=b;
      if(i){const x=ctx.createGain();x.gain.value=0.3;s.connect(x);x.connect(o);topG=x;}else s.connect(o);s.start(t,from);return s;});
    cur={srcs,g};return t-from;
  }
  const layer=combo=>{if(topG)topG.gain.setTargetAtTime(Math.min(1.05,0.3+combo/40),ctx.currentTime,0.25);};
  function calmOn(id){renderCalm(id).then(b=>{if(calm!==id)return;stopCalm.src?.stop();const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;g.gain.setTargetAtTime(0.4,ctx.currentTime,0.4);s.connect(g);g.connect(music);s.start();stopCalm.src=s;stopCalm.g=g;}).catch(()=>{});calm=id;}
  /* while a question is open the recording itself plays on, soft and far away */
  function calmRec(at){stopCalm();const s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();s.buffer=src.buf;s.loop=true;f.type='lowpass';f.frequency.value=1500;g.gain.value=0;g.gain.setTargetAtTime(Math.min(2,0.05/(src.map.level||1)),ctx.currentTime,0.8);s.connect(f);f.connect(g);g.connect(music);s.start(0,at);stopCalm.src=s;stopCalm.g=g;}
  function stopCalm(){calm=null;if(stopCalm.src){stopCalm.g.gain.setTargetAtTime(0,ctx.currentTime,0.12);stopCalm.src.stop(ctx.currentTime+0.7);stopCalm.src=null;}}

  const V=(t,n,d,o)=>voice(ctx,sfx,t,n,d,o),H=(t,d,v,ty,f,q,to)=>hiss(ctx,sfx,noise,t,d,v,ty,f,q,to),B=(t,a,b,d,v,s)=>thump(ctx,sfx,t,a,b,d,v,s);
  const SFX={
    splat(t,q=0){H(t,0.05,0.5,'highpass',1800);B(t,320,85,0.12,0.5,0.04);H(t+0.02,0.13,0.4,'bandpass',900,4,260);if(q===0)V(t,96,0.05,{osc:[['sine',0,1]],v:0.09,sus:0.2,r:0.1});},
    mash(t,i=0){H(t,0.05,0.45,'highpass',1500);B(t,260+i*22,110+i*8,0.1,0.5,0.03);},
    grab(t){H(t,0.04,0.35,'highpass',1800);B(t,240,120,0.1,0.35);},
    air(t){H(t,0.09,0.09,'bandpass',900,1.5,2200);},
    eat(t){for(const x of [0,0.09,0.18])H(t+x,0.055,0.4,'bandpass',700+x*900,2.5,350);V(t+0.02,45,0.16,{osc:[['sawtooth',0,1]],v:0.12,f0:600,slide:-5});},
    lady(t){V(t,76,0.12,{osc:[['triangle',0,1]],v:0.25});V(t+0.13,69,0.28,{osc:[['triangle',0,1]],v:0.25,slide:-3});},
    slip(t){V(t,64,0.14,{osc:[['triangle',0,1]],v:0.16,slide:-7});},
    heal(t){[76,81,88].forEach((n,i)=>V(t+i*0.06,n,0.12,{osc:[['sine',0,1]],v:0.14,sus:0.3}));},
    combo(t){[72,76,79,84].forEach((n,i)=>V(t+i*0.05,n,0.1,{osc:[['square',0,1]],v:0.06,sus:0.4}));},
    item(t){[67,72,76,79,84].forEach((n,i)=>V(t+i*0.055,n,0.14,{osc:[['triangle',0,0.7],['square',0,0.2]],v:0.17,sus:0.3}));},
    spray(t){H(t,0.9,0.35,'highpass',3500,0.8,6500);},
    slipper(t){B(t,90,50,0.4,0.6,0.1);V(t,55,0.4,{osc:[['sawtooth',0,1]],v:0.12,f0:400,f1:3000,slide:12});},
    right(t){[72,76,79].forEach((n,i)=>V(t+i*0.08,n,0.2,{osc:[['triangle',0,0.8],['sine',1200,0.2]],v:0.22,sus:0.35,r:0.2}));},
    wrong(t){V(t,58,0.13,{osc:[['triangle',0,1]],v:0.25});V(t+0.14,54,0.22,{osc:[['triangle',0,1]],v:0.25});},
    tap(t){V(t,79,0.04,{osc:[['sine',0,1]],v:0.12,sus:0.2});},
    dead(t){[64,60,57,52].forEach((n,i)=>V(t+i*0.16,n,0.2,{osc:[['triangle',0,0.8],['sawtooth',0,0.15]],v:0.24}));},
    king(t){V(t,38,0.9,{osc:[['sawtooth',-20,0.5],['sawtooth',20,0.5]],v:0.3,f0:300,f1:1400,fd:0.4,slide:-3});H(t,0.8,0.2,'lowpass',500);},
    crush(t){B(t,150,38,0.7,0.9,0.12);H(t,0.5,0.5,'lowpass',2600,0.7,200);H(t+0.05,0.4,0.35,'bandpass',700,4,180);},
    win(t){[[60,64,67],[65,69,72],[67,71,74],[72,76,79,84]].forEach((c,i)=>c.forEach(n=>V(t+[0,0.18,0.36,0.6][i],n,i===3?0.8:0.15,{osc:[['sawtooth',-8,0.4],['sawtooth',8,0.4]],v:0.085,f0:3500,r:0.3})));},
    tick(t){V(t,84,0.03,{osc:[['square',0,1]],v:0.14,sus:0.3,r:0.03});},
  };
  const sound=(k,arg)=>{if(ctx&&SFX[k])SFX[k](ctx.currentTime+0.001,arg);};
  function setMute(m){mute=m;try{localStorage.setItem(KEY,m?'1':'0');}catch{}if(ctx)master.gain.setTargetAtTime(m?0:0.9,ctx.currentTime,0.02);}
  window.RoachAudio={init,load,hear,calmRec,render,play,stop,layer,calmOn,stopCalm,sound,setMute,get mute(){return mute;},get ctx(){return ctx;},SFX:Object.keys(SFX),
    /* how much later the ear hears it than the clock says */
    get delay(){return ctx?(ctx.outputLatency||ctx.baseLatency||0):0;}};
})();
