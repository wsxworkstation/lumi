/* 末班电梯: Codex's recordings (sound/) where PICK says so; every sound also has a version made here with Web Audio, used
   until the file is there.
   While the lift moves (and the student answers) a tired old lift tune plays, a little out of tune. With the door open the
   tune stops: a hum, a draught, creaks, footsteps, and a heartbeat that gets faster when a monster comes near.
   Sound setting (localStorage lumi-lift-sound): 0 all, 1 sounds only, 2 off. */
(function(){
  'use strict';
  const KEY='lumi-lift-sound';let mode=0;try{mode=+(localStorage.getItem(KEY)||0)||0;}catch{}
  let ctx=null,master,music,sfx,wet,noiseBuf,scene='off',mild=false,timer=0,near=0,beatAt=0,noteAt=0,noteI=0,creakAt=0,bed=null,dst=null;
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
    walk(t){tone(t,150,.05,{type:'triangle',to:70,vol:.8});noise(t,.05,{f:900,vol:.7,wet:1});},odd(t){noise(t,.16,{type:'bandpass',f:700,to:260,q:3,vol:1.5,wet:1});thump(t+.06,.4,58);},
    beast(t){for(let i=0;i<4;i++)noise(t+i*.055,.035,{type:'bandpass',f:1700+i*260,q:5,vol:2.2,wet:1});},crawl(t){for(let i=0;i<3;i++)tone(t+i*.07,460-i*60,.04,{type:'square',vol:.4,lp:1500,wet:1});},wheel(t){noise(t,.3,{type:'bandpass',f:2300,q:12,vol:2.2,a:.05});},
    pad(t){noise(t,.05,{f:900,vol:.6});},meow(t){tone(t,520,.16,{type:'sawtooth',to:820,vol:.16,lp:2200,a:.05});tone(t+.17,820,.34,{type:'sawtooth',to:460,vol:.16,lp:1800});},
    buzz(t){noise(t,.16,{type:'highpass',f:3600,vol:.14,wet:1});tone(t,118,.2,{type:'sawtooth',vol:.09,lp:900});},
    saved(t){[72,76,79].forEach((n,i)=>bell(t+i*.09,n,.13));},knock(t){for(let i=0;i<3;i++)thump(t+i*.17,.55,95);},help(t){tone(t,400,.22,{type:'triangle',to:520,vol:.16,wet:1});tone(t+.24,520,.3,{type:'triangle',to:380,vol:.15,wet:1});},
    ask(t){noise(t,.05,{type:'bandpass',f:1500,q:4,vol:.4});tone(t+.03,660,.1,{type:'triangle',vol:.12});},weird(t){for(const [n,d] of [[52,0],[53,14],[58,-10]])tone(t,f(n),.9,{type:'sawtooth',to:f(n)*.94,det:d,vol:.11,lp:900,a:.08,wet:1});},
    siren(t){for(let i=0;i<4;i++)tone(t+i*.34,f(57),.3,{type:'sawtooth',to:f(63),vol:mild?.03:.09,lp:1300,a:.03,wet:1});},crack(t){for(let i=0;i<5;i++)noise(t+i*.03+Math.random()*.02,.05,{type:'highpass',f:3200+i*500,vol:.22,wet:1});},
    lock(t){thump(t,.5,120);noise(t+.02,.12,{type:'bandpass',f:2600,q:6,vol:.6});},
    foot(t){noise(t,.05,{f:420,vol:.5});},    stomp(t){thump(t,.55,48);noise(t,.09,{f:340,vol:.3});},hide(t){noise(t,.45,{type:'bandpass',f:380,to:260,q:12,vol:1,a:.12});thump(t+.45,.35,85);},
    spot(t){if(mild){SFX.rear(t);return;}for(const [f0,d] of [[233,0],[247,8],[466,-9]])tone(t,f0,.7,{type:'sawtooth',to:f0*1.500,det:d,vol:.3,lp:2600,wet:1});SFX.rear(t);noise(t,.3,{type:'bandpass',f:1200,to:2600,vol:.35});},
    stuck(t){noise(t,.5,{type:'bandpass',f:900,to:300,q:9,vol:1.200,a:.02});thump(t+.1,.8,44);},
    drop(t){tone(t,520,1.100,{type:'sawtooth',to:90,vol:.1,lp:1200});noise(t,1.100,{type:'bandpass',f:500,to:1600,q:2,vol:.3,a:.3});},
    tap(t){noise(t,.05,{f:900,vol:.32});tone(t,150,.08,{type:'square',to:90,vol:.1,lp:700});},
    dud(t){tone(t,95,.09,{type:'square',vol:.07,lp:500});},
    ding(t){bell(t,84,.16);bell(t+.26,79,.14);},
    open(t){noise(t,.85,{type:'bandpass',f:500,to:900,q:3,vol:.16,a:.1});tone(t,70,.8,{type:'sawtooth',to:92,vol:.07,lp:300});SFX.ding(t);},
    slam(t){thump(t,.75,70);noise(t,.3,{f:1400,to:200,vol:.4,wet:1});tone(t,310,.5,{type:'triangle',vol:.06,wet:1});},
    bang(t){thump(t,.8,48);noise(t,.2,{f:500,vol:.35,wet:1});thump(t+.32,.55,46);},
    rear(t){tone(t,60,.5,{type:'sawtooth',to:130,vol:.2,lp:500,a:.1,wet:1});noise(t,.5,{type:'bandpass',f:200,to:500,q:4,vol:.8,a:.15});},
    grab(t){for(let i=0;i<3;i++)noise(t+i*.09,.06,{type:'bandpass',f:2200-i*300,q:6,vol:1.1});SFX.scrape(t+.2);},
    scrape(t){noise(t,.9,{type:'bandpass',f:1700,to:900,q:14,vol:1.3,a:.2,wet:1});},
    giggle(t){for(let i=0;i<4;i++)tone(t+i*.08,620+(i%2)*160,.07,{type:'triangle',vol:.12,wet:1});},
    refused(t){tone(t,392,.3,{type:'triangle',to:330,vol:.16});tone(t+.28,311,.5,{type:'triangle',to:262,vol:.16});},
    blocked(t){SFX.slam(t);SFX.bang(t+.3);[67,72].forEach((n,i)=>bell(t+.75+i*.1,n,.08));},
    heart(t){[76,79,83,88].forEach((n,i)=>bell(t+i*.09,n,.13));},
    right(t){bell(t,79,.15);bell(t+.1,84,.15);bell(t+.2,88,.12);},
    wrong(t){tone(t,196,.25,{type:'triangle',to:165,vol:.18});for(let i=0;i<4;i++)noise(t+.1+i*.07,.03,{type:'highpass',f:3000,vol:.12});},
    card(t){noise(t,.25,{type:'bandpass',f:1500,q:2,vol:.12});bell(t+.1,72,.08);},
    boss(t){SFX.bang(t);SFX.rear(t+.5);tone(t+.4,41,1.8,{type:'sawtooth',to:58,vol:.32,lp:380,a:.3,wet:1});noise(t+.4,1.6,{type:'bandpass',f:240,to:120,q:2,vol:.5,a:.3,wet:1});},
    scare(t){   // loud, but the limiter keeps it safe
      if(mild){tone(t,300,.25,{type:'triangle',to:620,vol:.2});tone(t+.2,620,.25,{type:'triangle',to:300,vol:.15});return;}
      for(const [fr,dt] of [[740,0],[784,9],[1047,-14],[1109,20],[233,0]])tone(t,fr,1.1,{type:'sawtooth',to:fr*.72,det:dt,vol:.15,a:.004,lp:4200,wet:1});
      noise(t,.9,{type:'bandpass',f:2600,to:500,q:.8,vol:.55});thump(t,.8,45);thump(t+.13,.8,40);tone(t+.1,70,.9,{type:'sawtooth',to:38,vol:.3,lp:500});},
    over(t){[60,58,55,51,48].forEach((n,i)=>bell(t+i*.42,n,.13,{det:-i*18}));},
    win(t){[60,64,67,72,76,79,84,88].forEach((n,i)=>bell(t+i*.13,n,.14));[72,76,79,84].forEach(n=>bell(t+1.25,n,.1));},
  };

  /* ---------- the recordings: PICK is 0 = made here, 1 or 2 = that file ---------- */
  const LEN={title:32,ride:40,hall:24,'hall-near':24,chase:16,boss:24,win:12},FX='walk odd beast crawl wheel pad weird buzz spot siren rear grab bang crack blocked scrape giggle boss-hit scare scare-mild tap ding open slam lock drop stuck dud help ask saved refused meow knock heart right wrong card over'.split(' ');
  const PICK={...Object.fromEntries(['title','ride','hall','chase','boss','win',...FX].map(k=>[k,1])),pad:2,weird:2,spot:2,ask:2,refused:2,over:0},VOL={title:.85,ride:.75,hall:1.2,chase:1.3,boss:1.4,win:1.1,walk:1.4,odd:1.4,beast:1.4,crawl:1.6,wheel:1.6,pad:1.3,tap:.35,ask:.4,siren:.35,lock:.4,ding:.45,buzz:.5,weird:.8,spot:.9,rear:.8,grab:.8,'boss-hit':.8,scare:.8,'scare-mild':1.3,giggle:1.2},buf={},asked={};
  const fx=k=>k==='boss'?'boss-hit':mild&&k==='scare'?'scare-mild':mild&&k==='spot'?'rear':k,files=k=>!PICK[k]?[]:k==='hall'?['hall','hall-near']:[LEN[k]?k:`${k}-${PICK[k]}`];
  function get(n){return asked[n]||(asked[n]=(async()=>{for(let i=0;i<3;i++)try{const r=await fetch(`./sound/${n}.mp3?v=${document.querySelector('meta[name="lift-version"]')?.content||''}`);if(!r.ok)throw 0;const d=await r.arrayBuffer(),O=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    buf[n]=await new Promise((ok,no)=>new O(1,1,44100).decodeAudioData(d,ok,no));return;}catch{await new Promise(w=>setTimeout(w,1500));}asked[n]=null;})());}
  async function load(){await Promise.all(FX.flatMap(files).map(get));for(const k of ['title','ride','hall','chase','boss','win'])await Promise.all(files(k).map(get));}
  function file(k,bus,late=0){const b=buf[files(k)[0]];if(!b)return false;const s=ctx.createBufferSource();s.buffer=b;const g=ctx.createGain();g.gain.value=(VOL[k]??.6)*(mild&&k==='siren'?.35:1);g.connect(bus);s.connect(g);s.start(ctx.currentTime+late);return true;}

  let cur=null,won=false,mood='',hush=0;const left={};
  function track(n){   // one piece of music at a time; the lift tune goes on where it stopped
    if((cur?.n||null)===n)return;const t=ctx.currentTime;
    if(cur){const c=cur;left[c.n]=(c.off+t-c.at)%LEN[c.n];c.g.gain.cancelScheduledValues(t);c.g.gain.setTargetAtTime(0,t,n==='chase'||n==='boss'?.04:.25);for(const s of c.src){s.onended=null;s.stop(t+1.5);}cur=null;}
    if(!n)return;const g=ctx.createGain(),at=t+.03,off=n==='ride'?left.ride||0:0;g.gain.setValueAtTime(.0001,at);g.gain.setTargetAtTime(VOL[n],at,n==='chase'?.02:.12);g.connect(music);cur={n,g,at,off,src:[],top:null};
    for(const k of n==='hall'?['hall','hall-near']:[n]){const s=ctx.createBufferSource(),b=buf[k],pad=b.duration>LEN[k]+.01?.02506:0;s.buffer=b;let to=g;   // some browsers keep the silence an MP3 starts with
      if(k==='hall-near'){to=cur.top=ctx.createGain();to.gain.value=0;to.connect(g);}s.connect(to);if(k!=='win'){s.loop=true;s.loopStart=pad;s.loopEnd=Math.min(b.duration,pad+LEN[k]);}else s.onended=()=>{won=true;};s.start(at,pad+off);cur.src.push(s);}
  }
  function recorded(t){   // true: a recording plays, the synthesiser rests
    const n=scene==='off'?'':scene==='play'?mood||'hall':scene==='win'&&won?'title':scene,ok=n&&files(n).length&&files(n).every(k=>buf[k]);track(ok&&t>=hush?n:null);if(cur?.top)cur.top.gain.setTargetAtTime(near,t,.15);return ok||t<hush;
  }

  function play(k,late=0){init();if(!ctx||mode===2||!SFX[k])return;if(k==='win'&&PICK.win&&buf.win)return;if(k==='over')hush=ctx.currentTime+2.4;const n=fx(k);if(!file(n,sfx,late))SFX[k](ctx.currentTime+.01+late);}
  function at(k,pan,gain){   // heard from one side, softer when far
    init();if(!ctx||mode===2||!SFX[k]||gain<.02)return;const v=ctx.createGain();v.gain.value=Math.min(1.300,gain);let n=v;if(ctx.createStereoPanner){n=ctx.createStereoPanner();n.pan.value=Math.max(-1,Math.min(1,pan));v.connect(n);}n.connect(sfx);if(!file(fx(k),v)){dst=v;try{SFX[k](ctx.currentTime+.01);}finally{dst=null;}}setTimeout(()=>n.disconnect(),4000);
  }

  /* ---------- what is always there ---------- */
  function startBed(){
    if(bed||!ctx)return;const g=ctx.createGain();g.gain.value=.0001;g.connect(music);
    const a=[];for(const [fr,v] of [[41,.16],[41.6,.14],[61.5,.05]]){const o=ctx.createOscillator(),q=ctx.createGain();o.type='triangle';o.frequency.value=fr;q.gain.value=v;o.connect(q);q.connect(g);o.start();a.push(o);}
    const w=ctx.createBufferSource(),b=ctx.createBiquadFilter(),q=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();w.buffer=noiseBuf;w.loop=true;b.type='bandpass';b.frequency.value=320;b.Q.value=1.6;q.gain.value=.07;lfo.frequency.value=.11;lg.gain.value=170;lfo.connect(lg);lg.connect(b.frequency);w.connect(b);b.connect(q);q.connect(g);w.start();lfo.start();a.push(w,lfo);
    bed={g,a};
  }
  // the lift tune: four bossa chords, an electric piano, a double bass and a tired vibraphone; every chorus is a little different
  const CH=[[50,[60,64,65,69]],[55,[59,64,65,69]],[48,[59,62,64,67]],[45,[58,61,64,67]],[50,[60,65,69,72]],[43,[59,62,65,69]],[52,[59,62,67,71]],[45,[61,64,67,70]]],HIT=[0,3,6,10,13],MEL=[76,74,72,69,72,74,76,79,77,76,74,71,72,69,67,64];
  function lounge(t,i){   // sixteen steps a bar
    const b=Math.floor(i/16),k=i%16,[ba,no]=CH[b%8],det=-18+Math.sin(i/23)*14,v=scene==='ride'?.85:1;
    if(k===0||k===6||k===8||k===14)tone(t,f(ba-(k===6||k===14?5:0)),.3,{vol:.17*v,bus:music,det:det/2,lp:420,type:'triangle'});
    if(HIT.includes(k))no.forEach(n=>{tone(t,f(n),.42,{vol:.028*v,bus:music,det,a:.008,wet:1});tone(t,f(n)*2,.12,{vol:.008*v,bus:music,det});});
    if(k%2===0)noise(t,.03,{type:'highpass',f:6500,vol:(k%4?.012:.02)*v,bus:music});if(k===4||k===12)noise(t,.05,{type:'bandpass',f:1900,q:5,vol:.05*v,bus:music});
    if(b%16>=4&&(k===0||k===5||k===8||k===13)&&(b*7+k)%5)bell(t,MEL[(b*3+k+(b>>3)*5)%16],.026*v,{bus:music,det:det*1.2});
  }
  function tick(){
    if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime;
    if(recorded(t)||scene==='off'){if(bed)bed.g.gain.setTargetAtTime(.0001,t,.4);return;}
    startBed();bed.g.gain.setTargetAtTime(scene==='play'?1.1:.45,t,.5);
    if(scene!=='play'){if(noteAt<t-1)noteAt=t+.05;while(noteAt<t+.15){lounge(noteAt,noteI++);noteAt+=noteI%2?.142:.122;}}
    else{
      if(t>noteAt){   // low strings that never rest: slow while the corridor is empty, faster and higher as something comes
        const b=noteI++%16,v=.05+near*.1,n=[33,33,34,33,33,36,34,33,33,33,34,33,39,38,34,32][b];noteAt=t+.3-near*.15;
        tone(t,f(n),.16,{type:'sawtooth',vol:v*1.5,lp:360+near*900,bus:music});tone(t,f(n+12),.1,{type:'sawtooth',vol:v*.5,lp:700+near*1200,bus:music,det:9});if(near>.3)thump(t,near*.22,58);
        if(b%8===0){const h=[69,70,72,70][(noteI>>3)%4]+(near>.45?12:0);for(const q of [0,1])tone(t,f(h+q),2.2,{type:'sawtooth',vol:.007+near*.016,lp:2600,a:.7,bus:music,wet:1});}}
      if(near>.12&&t>beatAt){beatAt=t+1.05-near*.66;const v=.12+near*.38;thump(t,v,50);thump(t+.16,v*.7,46);}
      if(t>creakAt){creakAt=t+3+Math.random()*6;if(Math.random()<.6)noise(t,.7,{type:'bandpass',f:420+Math.random()*500,to:300,q:18,vol:.28,a:.2,wet:1,bus:music});else thump(t,.12,70);}
    }
  }
  window.LastLiftAudio={init,play,at,load,get,PICK,FX,files,
    get mode(){return mode;},setMode(m,once){mode=m;if(!once)try{localStorage.setItem(KEY,m);}catch{}apply();},
    setMild(m){mild=m;apply();},scene(s){if(s!==scene)won=false;scene=s;near=0;mood='';},near(v,m=''){near=Math.max(0,Math.min(1,v));mood=m;},
    pause(p){if(ctx)p?ctx.suspend():ctx.resume();}};
})();
