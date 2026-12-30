/* 霓虹冲刺 NEON DASH (was 像素冲刺 PIXEL DASH): the student's page. Opened from 线上练习 (quiz.html) as run/?quiz=ID; run/?demo plays sample
   questions without the cloud (for the teacher to try).
   - Homework mode (not finished yet): every door / booth answer goes to lumi_quiz_answer, exactly like the normal page,
     so finishing the run hands the homework in (the teacher's app marks it 已交 / 迟交 and sees the wrong counts).
   - Practice mode (already finished): answers are checked with lumi_quiz_check, nothing about the homework changes;
     the student plays for a better coin record.
   Coins, skins and each practice's best record are kept in the cloud (lumi_run_*). Until the teacher has run the new
   setup.sql they are kept on this phone instead (and practice mode is not available). */
(() => {
  'use strict';
  const E=window.RunEngine,A=window.RunArt,S=window.RunAudio,C=E.C;
  const cfg=window.STUDYLOG_CLOUD||{},qs=new URLSearchParams(location.search);
  const DEMO=qs.has('demo'),QUIZ=qs.get('quiz')||'';
  const $=s=>document.querySelector(s);
  const ui=$('#ui'),cv=$('#cv'),g2=cv.getContext('2d'),stage=$('#stage');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const me=(()=>{if(DEMO)return {id:'demo',name:'试玩 Demo',level:''};try{return JSON.parse(localStorage.getItem('lumi-student')||'null');}catch{return null;}})();
  const LETTER='ABCDE';

  /* ---------------- cloud (or the sample questions) ---------------- */
  const DEMO_Q=[
    {text:'2 + 3 × 4 = ?',type:'mc',options:['20','14','24','10'],a:[2]},
    {text:'太阳从东边升起。The sun rises in the east.',type:'mc',options:['对 True','错 False'],a:[1]},
    {text:'哪一个是质数？Which one is a prime number?',type:'mc',options:['9','15','21','23','27'],a:[4]},
    {text:'选出所有偶数 Choose all even numbers',type:'multi',options:['2','5','8','11'],a:[1,3]},
    {text:'水的化学式是？The chemical formula of water?',type:'fill',options:[],accept:['h2o']},
    {text:'1 公里 = ? 米  1 km = ? m',type:'mc',options:['10','100','1000'],a:[3]},
  ];
  // the same as lumi_fill_norm in setup.sql: case, spaces, 0 vs O, full-width / subscript digits do not matter
  const fillNorm=t=>String(t??'').replace(/[０-９Ａ-Ｚａ-ｚ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/[₀-₉]/g,c=>String(c.charCodeAt(0)-0x2080)).replace(/[⁰¹²³⁴-⁹]/g,c=>String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).toLowerCase().replace(/[\s　]+/g,'').replace(/0/g,'o');
  let runCloud=!DEMO;   // false once we learn the lumi_run_* functions are not there yet
  async function rpc(name,body={}){
    const res=await fetch(`${cfg.url}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const json=await res.json().catch(()=>null);
    if(!res.ok){const e=Error(json?.message||res.statusText);e.missing=res.status===404||json?.code==='PGRST202';throw e;}
    return json;
  }
  const local={
    key:k=>`lumi-run-${k}-${me?.id||'x'}`,
    get(k,d){try{return JSON.parse(localStorage.getItem(this.key(k)))??d;}catch{return d;}},
    set(k,v){try{localStorage.setItem(this.key(k),JSON.stringify(v));}catch{}},
  };
  const demoProgress={step:0};
  const api={
    async start(){
      if(DEMO)return {title:'示范题目 Sample questions',questions:DEMO_Q.map(({text,type,options})=>({text,type,options})),step:0,done:false};
      return rpc('lumi_quiz_start',{p_quiz:QUIZ,p_student:me.id});
    },
    async answer(i,ans,replay){
      if(DEMO){const q=DEMO_Q[i];const ok=q.type==='fill'?q.accept.some(a=>fillNorm(a)===fillNorm(ans)):JSON.stringify([...ans].sort())===JSON.stringify(q.a);return {correct:ok};}
      if(replay)return rpc('lumi_quiz_check',{p_quiz:QUIZ,p_student:me.id,p_step:i,p_answer:ans});
      const r=await rpc('lumi_quiz_answer',{p_quiz:QUIZ,p_student:me.id,p_answer:ans});
      if(!this.via){this.via=true;rpc('lumi_quiz_via',{p_quiz:QUIZ,p_student:me.id,p_via:'run'}).catch(()=>{});}   // the teacher sees 🏃
      return r;
    },
    async canReplay(){
      if(DEMO)return true;
      try{await rpc('lumi_quiz_check',{p_quiz:QUIZ,p_student:me.id,p_step:0,p_answer:[]});return true;}catch{return false;}
    },
    async wallet(){
      if(runCloud){try{return await rpc('lumi_run_wallet',{p_student:me.id});}catch(e){if(e.missing)runCloud=false;else throw e;}}
      return local.get('wallet',{coins:0,earned:0,skins:[0,1],skin:0});
    },
    async finish(coins,rank){   // only challenge runs go on the leaderboard
      if(runCloud){try{return await rpc('lumi_run_finish',{p_quiz:QUIZ,p_student:me.id,p_coins:coins,p_rank:!!rank});}catch(e){if(e.missing)runCloud=false;else throw e;}}
      const w=local.get('wallet',{coins:0,earned:0,skins:[0,1],skin:0}),best=local.get('best-'+(QUIZ||'demo'),0);
      w.coins+=coins;w.earned+=coins;local.set('wallet',w);
      const nb=rank?Math.max(best,coins):best;local.set('best-'+(QUIZ||'demo'),nb);
      return {best:nb,before:best,coins:w.coins,local:true};
    },
    async board(){
      if(!runCloud||DEMO)return null;
      try{return await rpc('lumi_run_board',{p_quiz:QUIZ,p_student:me.id});}catch{return null;}
    },
    async best(){
      if(runCloud){try{const b=await rpc('lumi_run_board',{p_quiz:QUIZ,p_student:me.id});return b?.mine??0;}catch(e){if(e.missing)runCloud=false;}}
      return local.get('best-'+(QUIZ||'demo'),0);
    },
    async buy(id){
      if(runCloud){try{return await rpc('lumi_run_buy',{p_student:me.id,p_skin:id});}catch(e){if(e.missing)runCloud=false;else throw e;}}
      const w=local.get('wallet',{coins:0,earned:0,skins:[0,1],skin:0}),k=A.SKINS[id];
      if(!k)return w;
      if(!w.skins.includes(id)){if(w.coins<k.price)throw Error('NOT_ENOUGH');w.coins-=k.price;w.skins.push(id);}
      w.skin=id;local.set('wallet',w);return w;
    },
  };

  /* ---------------- pictures ----------------
     平滑霓虹 smooth neon (2026-12-06, the user: "can it be not pixel?"). Everything is drawn in code (art.js). A thing on
     the road is painted once at the size it is needed (sizes go up in steps of 12 %) and that picture is reused.
     Pictures from Codex (img/hd/, docs/neon-dash-art.md) are used instead when they are there. */
  const VER=document.querySelector('meta[name="run-version"]')?.content||'';
  const HD_FILES=['sky-0','sky-1','sky-2','cube','laser-low','laser-high','hover-0','hover-1','hover-2','wheel','pod',
    'pw-shield','pw-rocket','palm','sign','pylon','gate','finish'];
  const HD_HAVE=HD_FILES.slice();   // Codex delivered all 20 into img/hd/ (2026-12-06); only names listed here are downloaded
  // the boulder (4 frames rolling towards you, plain and angry) and the drone bomb's fire (docs/neon-dash-art-2.md, 2026-12-30)
  for(let i=0;i<4;i++)HD_HAVE.push('boulder-'+i,'boulder-hot-'+i,'boom-'+i);
  for(let i=0;i<6;i++)HD_HAVE.push('fire-'+i);HD_HAVE.push('crater');
  const HD={};
  for(const n of HD_HAVE){const im=new Image();im.onload=()=>{HD[n]=im;pic.clear();if(n.startsWith('sky-'))skyPic=null;};im.src=`./img/hd/${n}.png?v=${VER}`;}
  /* the boulder: Codex's picture (ball 480 of 512 px), a frame every half radian of roll; drawn in code until it loads */
  function boulderAt(x,y,r,rot,now,hot){
    const im=HD[(hot?'boulder-hot-':'boulder-')+((Math.floor(rot*2)%4+4)%4)];
    if(!im){A.boulder(g2,x,y,r,rot,now,hot);return;}
    const d=r*2*512/480;g2.drawImage(im,x-d/2,y-d/2,d,d);
  }
  const runnerLoads=new Map();
  function loadRunner(skin){
    if(!A.SKINS[skin])return true;
    if(runnerLoads.has(skin))return runnerLoads.get(skin);
    runnerLoads.set(skin,false);
    const image=new Image();
    image.onload=()=>{A.setRunnerSheet(skin,image);runnerLoads.set(skin,true);};
    image.onerror=()=>runnerLoads.set(skin,true);
    image.src=`./img/characters/${skin}.webp?v=${VER}`;
    return false;
  }
  const HD_NAME={cube:'cube',laserLow:'laser-low',laserHigh:'laser-high',hover:a=>'hover-'+a[0],wheel:'wheel',pod:'pod',power:a=>'pw-'+a[0],palm:'palm',sign:'sign',pylon:'pylon',gate:'gate',finish:'finish'};
  const hdFor=(name,args)=>{const f=HD_NAME[name];if(!f)return null;if(name==='hover'&&args[1])return null;return HD[typeof f==='function'?f(args):f]||null;};
  const pic=new Map();
  /* the picture of thing `name` (art.js P[name], with args) for k CSS pixels per metre */
  function spr(name,args,k){
    let b=Math.round(Math.log(Math.max(0.05,k))/Math.log(1.12));
    const [bw,bh]=A.BOX[name],pad=A.PAD;
    while(b>0&&(bw+2*pad)*Math.pow(1.12,b)*dpr>2048)b--;
    const key=name+'|'+args.join()+'|'+b+'|'+dpr;let c=pic.get(key);if(c)return c;
    const u=Math.pow(1.12,b)*dpr;
    c=document.createElement('canvas');c.width=Math.max(1,Math.ceil((bw+2*pad)*u));c.height=Math.max(1,Math.ceil((bh+2*pad)*u));
    const g=c.getContext('2d');g.scale(c.width/(bw+2*pad),c.height/(bh+2*pad));g.translate(pad,pad);
    A.P[name](g,u,...args);
    if(pic.size>1200)pic.clear();pic.set(key,c);return c;
  }
  /* draw thing `name` standing on p (anchor: 1 = its bottom on p, 0.5 = its middle), sc × its box size; returns its box */
  function put(name,args,p,sc=1,anchor=1){
    const [bw,bh]=A.BOX[name],k=p.s*sc,w=bw*k,h=bh*k;if(w>W*4||w<0.5)return null;
    const x=p.x-w/2,y=p.y-bh*anchor*k,pd=A.PAD*k;   // a Codex picture has the same margin around it as ours
    g2.drawImage(hdFor(name,args)||spr(name,args,k),x-pd,y-pd,w+2*pd,h+2*pd);
    return {x,y,w,h};
  }
  const PWC=A.PWC;
  const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`;};
  /* three neon sceneries, fixed per practice: sky colours (top → horizon), ground (far → near), grid lines, road,
     road edge, lane marks, horizon glow, roadside thing */
  const THEMES=[
    {name:'sunset',sky:['#0d0221','#2b0f54','#7b2ff7','#ff6ec7','#ffb3a6'],ground:['#3d1a78','#120430'],grid:'#ff2a6d',road:['#0d0221','#1a0838'],edge:'#05d9e8',lane:'#ff6ec7',horizon:'#ff6ec7',deco:'palm',speed:'#ff6ec7'},
    {name:'city',sky:['#05010f','#0d0221','#2b0f54','#5b2aa8','#b967ff'],ground:['#2b0f54','#0d0221'],grid:'#01c0d6',road:['#0a0119','#170735'],edge:'#ff6ec7',lane:'#05d9e8',horizon:'#05d9e8',deco:'sign',speed:'#05d9e8'},
    {name:'grid',sky:['#05010f','#0d0221','#190a3d','#2b0f54','#1a6b5a'],ground:['#0f3a3a','#05010f'],grid:'#39ff14',road:['#0d0221','#1c0b3a'],edge:'#39ff14',lane:'#05d9e8',horizon:'#39ff14',deco:'pylon',speed:'#39ff14'},
  ];
  let theme=THEMES[0];
  document.fonts?.load?.('900 100px Orbitron').then(()=>pic.clear()).catch(()=>{});

  /* ---------------- screen size ----------------
     Drawn at the phone's real resolution (at most 2×; lower if the phone is slow). Lengths are in CSS pixels;
     U = CSS pixels per 1/144 of the column, so F (1 m beside the runner) stays the same share of the screen. */
  let W=400,H=700,U=2.7,F=270,HY0=210,CH0=6,dpr=1,qual=1,skyPic=null;
  const PX=1,CAMD=4.2;
  function resize(){
    const vw=innerWidth,vh=innerHeight;dpr=Math.max(0.75,Math.min(2,window.devicePixelRatio||1)*qual);
    W=Math.min(vw,Math.round(vh*0.75));H=vh;U=W/144;
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';
    HY0=Math.round(H*0.30);F=100*U;CH0=(H*0.86-HY0)*CAMD/F;
    skyPic=null;gcCache=null;pic.clear();
  }
  /* the sky: drawn once per screen size */
  function makeSky(){
    const h=Math.round(H*0.62),c=document.createElement('canvas');c.width=Math.round(W*dpr);c.height=Math.round(h*dpr);
    const x=c.getContext('2d');x.scale(dpr,dpr);
    const r=E.rng(7),ti=THEMES.indexOf(theme),hd=HD['sky-'+ti];
    x.fillStyle=A.lin(x,0,0,0,h,theme.sky);x.fillRect(0,0,W,h);
    if(hd){const k=Math.max(W/hd.width,h/hd.height);x.drawImage(hd,(W-hd.width*k)/2,h-hd.height*k,hd.width*k,hd.height*k);skyPic=c;return;}
    // stars
    for(let i=0;i<(theme.name==='sunset'?40:90);i++){const sx=r()*W,sy=h*(0.3+r()*(theme.name==='sunset'?0.35:0.6)),s=r()<0.1?1.6:0.5+r()*0.8;
      x.globalAlpha=0.35+r()*0.65;x.fillStyle=r()<0.2?'#05d9e8':'#ffffff';x.beginPath();x.arc(sx,sy,s,0,Math.PI*2);x.fill();}
    x.globalAlpha=1;
    const ridge=(base,amp,step,fill,edge,wire)=>{   // a mountain range standing on the horizon, glowing along the top
      const pts=[];for(let px=-step;px<=W+step;px+=step*(0.7+r()*0.6))pts.push([px,h-base-r()*amp]);
      x.beginPath();x.moveTo(-10,h);pts.forEach(p=>x.lineTo(p[0],p[1]));x.lineTo(W+10,h);x.closePath();x.fillStyle=fill;x.fill();
      if(wire){x.save();x.clip();x.strokeStyle=rgba(wire,0.35);x.lineWidth=0.7;x.beginPath();for(let y=h-2;y>h-base-amp;y-=4)x.moveTo(0,y),x.lineTo(W,y);for(const p of pts){x.moveTo(p[0],p[1]);x.lineTo(p[0]+(p[0]-W/2)*0.3,h);}x.stroke();x.restore();}
      x.save();x.shadowColor=edge;x.shadowBlur=8;x.strokeStyle=edge;x.lineWidth=1.4;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();x.restore();};
    if(theme.name==='sunset'){
      // a striped synthwave sun sinking behind the hills
      const sr=W*0.25,cx=W/2,cy=h-sr*0.32;
      const gl=x.createRadialGradient(cx,cy,sr*0.6,cx,cy,sr*2.2);gl.addColorStop(0,'rgba(255,110,199,.55)');gl.addColorStop(1,'rgba(255,110,199,0)');x.fillStyle=gl;x.fillRect(0,0,W,h);
      x.save();x.beginPath();x.arc(cx,cy,sr,0,Math.PI*2);x.clip();x.fillStyle=A.lin(x,0,cy-sr,0,cy+sr*0.4,['#fff4b8','#f9c80e','#ff9f1c','#ff2a6d']);
      let y=cy-sr;x.fillRect(cx-sr,y,sr*2,sr*0.9);y+=sr*0.9;for(let k=0;y<h;k++){const gap=sr*(0.03+k*0.025),bar=sr*0.13;y+=gap;x.fillRect(cx-sr,y,sr*2,bar);y+=bar;}
      x.restore();
      ridge(h*0.02,h*0.12,W*0.09,'#190a3d','#ff2a6d','#7b2ff7');
    }else if(theme.name==='city'){
      // a moon, then two rows of skyscrapers with lit windows and neon signs
      const mx=W*0.24,my=h*0.66,mr=W*0.08;
      x.save();x.shadowColor='#ffb3e6';x.shadowBlur=30;x.fillStyle='#ffd6ec';x.beginPath();x.arc(mx,my,mr,0,Math.PI*2);x.fill();x.restore();
      x.save();x.beginPath();x.arc(mx,my,mr+0.5,0,Math.PI*2);x.clip();x.fillStyle='rgba(43,15,84,.92)';x.beginPath();x.arc(mx+mr*0.5,my-mr*0.25,mr*0.92,0,Math.PI*2);x.fill();x.restore();
      for(const [col,lo,hi,lit] of [['#2b0f54',0.12,0.3,0.12],['#120430',0.05,0.2,0.22]]){
        for(let px=-4;px<W;){const bw=W*(0.05+r()*0.07),bh=h*(lo+r()*(hi-lo));
          x.fillStyle=col;x.fillRect(px,h-bh,bw,bh);x.fillStyle=rgba('#b967ff',0.35);x.fillRect(px,h-bh,bw,1);
          if(r()<0.3){x.fillStyle=col;x.fillRect(px+bw/2-1,h-bh-8,2,8);x.fillStyle='#ff2a6d';x.beginPath();x.arc(px+bw/2,h-bh-8,1.5,0,7);x.fill();}
          for(let wy=h-bh+5;wy<h-3;wy+=5)for(let wx=px+3;wx<px+bw-3;wx+=4)if(r()<lit){x.fillStyle=['#05d9e8','#ff6ec7','#f9c80e'][Math.floor(r()*3)];x.globalAlpha=0.5+r()*0.5;x.fillRect(wx,wy,2,2.5);x.globalAlpha=1;}
          if(lit>0.15&&r()<0.4){const sc=['#ff2a6d','#05d9e8','#39ff14','#f9c80e'][Math.floor(r()*4)],sy=h-bh+6+r()*Math.max(4,bh-20);x.save();x.shadowColor=sc;x.shadowBlur=8;x.fillStyle=sc;x.fillRect(px+3,sy,bw-6,3);x.restore();}
          px+=bw+r()*3;}
      }
    }else{
      // a huge striped planet with a ring, and green wireframe mountains
      const pr=W*0.15,cx=W*0.66,cy=h*0.7;
      x.save();x.strokeStyle='#05d9e8';x.lineWidth=2;x.shadowColor='#05d9e8';x.shadowBlur=10;x.beginPath();x.ellipse(cx,cy,pr*1.75,pr*0.33,-0.18,Math.PI,Math.PI*2);x.stroke();x.restore();
      x.save();x.beginPath();x.arc(cx,cy,pr,0,Math.PI*2);x.shadowColor='#b967ff';x.shadowBlur=30;x.fillStyle=A.lin(x,cx-pr,cy-pr,cx+pr,cy+pr,['#efdcff','#b967ff','#5418c4','#190a3d']);x.fill();
      x.clip();x.shadowBlur=0;x.fillStyle='rgba(255,110,199,.25)';for(let k=-4;k<5;k++)x.fillRect(cx-pr,cy+k*pr*0.22,pr*2,pr*0.07);x.restore();
      x.save();x.strokeStyle='#05d9e8';x.lineWidth=2;x.shadowColor='#05d9e8';x.shadowBlur=10;x.beginPath();x.ellipse(cx,cy,pr*1.75,pr*0.33,-0.18,0,Math.PI);x.stroke();x.restore();
      ridge(h*0.02,h*0.17,W*0.12,'#05010f','#39ff14','#1a9c3e');
    }
    // haze at the horizon
    const hz=x.createLinearGradient(0,h*0.8,0,h);hz.addColorStop(0,rgba(theme.horizon,0));hz.addColorStop(1,rgba(theme.horizon,0.45));x.fillStyle=hz;x.fillRect(0,h*0.8,W,h*0.2);
    skyPic=c;
  }

  /* ---------------- the run ---------------- */
  let quiz=null,replay=false,hard=false,run=null,mode='title',paused=false,startStep=0,wallet=null,bestBefore=0,doorRects=[],shake=0,flash=0;
  let zoom=0;        // 0 running … 1 standing at a gate (the camera comes closer so the doors are big)
  let bdShow=C.BD0,lastX=0,lean=0,crushAnim=0,jumpAt=-1e9,landAt=-1e9,jumpZ=0,jumpX=0;const honked=new Set();
  const wrongAt=new Set();   // questions answered wrong in this run
  const parts=[];    // little pixel particles in world space
  function beginRun(){
    const questions=quiz.questions.slice(startStep);
    run=E.createRun({questions,hard,seed:E.hash((QUIZ||'demo')+':'+Date.now())});
    wrongAt.clear();mode='play';paused=false;zoom=0;parts.length=0;bdShow=C.BD0;honked.clear();lastX=0;shownHearts=-1;feverFx=waveFx=0;
    document.body.classList.add('playing');
    ui.innerHTML='';showHud(true);
    S.setTempo(144);
    countdown(()=>{run.start();S.music('run');
      const t=hard?'挑战模式：3 颗心用完就从头来！':'被滚石追上扣 1 颗心 · 后面有滚石！';
      const seen=+localStorage.getItem('lumi-run-hints')||0;if(seen>=2)return;localStorage.setItem('lumi-run-hints',seen+1);   // only the first two runs: it covered the road (2026-12-30)
      if(DESK)hint('← → 换跑道 · ↑ 跳 · ↓ 滑 · '+t,'Arrow keys / WASD: move, jump, slide. Run from the boulder!',3500);
      else hint('滑动：换跑道 · 跳 · 滑 · '+t,'Swipe to move, jump, slide. Run from the boulder!',3500);});
  }
  function countdown(done){
    const box=$('#count');let n=3;
    const step=()=>{if(n===0){box.textContent='GO!';S.play('start');setTimeout(()=>{box.classList.add('hidden');},500);done();return;}
      box.textContent=n;box.classList.remove('hidden');box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop');S.play('count');n--;setTimeout(step,650);};
    step();
  }
  const absIdx=i=>startStep+i;   // gate i of this run → question number in the quiz
  function onEvents(){
    for(const e of run.drain()){
      switch(e.k){
        case 'coin':S.play('coin');if(e.c&&(e.c.air||Math.abs(E.laneX(e.c.lane)-run.s.x)>0.45))flyCoin(e.c);break;
        case 'jump':S.play('jump');jumpAt=now0();jumpZ=run.s.z;jumpX=run.s.x*C.ROAD;burst(run.s.z+0.2,run.s.x*C.ROAD,0.05,'#05d9e8',8,0.7);break;
        case 'slide':S.play('slide');burst(run.s.z+0.4,run.s.x*C.ROAD,0.1,'#c0cbdc',5,0.5);break;
        case 'land':S.play('land');landAt=now0();burst(run.s.z+0.2,run.s.x*C.ROAD,0.05,'#c0cbdc',7,0.6);break;
        case 'fall':S.play(e.what==='hole'?'fallin':'fall');break;
        case 'smash':S.play(e.big?'stomp':'smash');burst(run.s.z+1,run.s.x*C.ROAD,0.8,e.big?rainbow(Math.random()*360):e.what==='car'?'#e43b44':'#b86f50',e.big?18:12,e.big?2.2:1.6);shake=Math.max(shake,e.big?220:120);if(e.v)pop(`SMASH +${e.v}`,'nice');break;
        case 'hit':if(e.what==='hole'){S.play('fallin');burst(run.s.z+0.5,run.s.x*C.ROAD,0.1,'#ff2a6d',14,1.2);}S.play('hit');shake=300;flash=180;if(e.lose)pop(`-${e.lose}`,'bad');if(e.bd<3.5)toast(`滚石快追上了！还有 ${run.s.hearts} 颗心 · The boulder is close!`,'bad');break;
        case 'nice':S.play('nice');pop(`NICE! +${e.v}`,'nice');break;
        case 'shield':if(e.what==='hole')S.play('fallin');S.play('shield');burst(run.s.z+0.8,run.s.x*C.ROAD,1,'#2ce8f5',16,1.4);pop('挡住了! BLOCK','nice');break;
        case 'power':onBox(e.what);break;
        case 'full':S.play('full');toast('手上已经有道具了，先按按钮用掉 · Use your item first','bad');break;
        case 'item':onItem(e.what);break;
        case 'wave':for(const h of e.hit)burst(h.z,h.lane<0?0:E.laneX(h.lane)*C.ROAD,0.8,Math.random()<.5?'#b967ff':'#05d9e8',10,1.8);break;
        case 'slowEnd':S.play('slowEnd');S.setTempo(tempo());break;
        case 'fever':S.play('fever');S.setTempo(tempo());feverFx=1400;toast(`狂热模式！连对 ${e.combo} 题 · 撞不到、金币飞过来 · FEVER!`,'fever');break;
        case 'feverEnd':S.setTempo(tempo());break;
        case 'event':showEvent(e.what);break;
        case 'eventEnd':if(e.what!=='tunnel'){S.play('cleared');toast('过关！ · Cleared!','good');}break;
        case 'crush':S.play('crush');shake=600;flash=260;crushAnim=1200;pop(`-♥`,'crush');
          if(e.hearts>0)toast(`被滚石压扁了！还剩 ${e.hearts} 颗心 · ${e.hearts} heart${e.hearts>1?'s':''} left`,'bad');break;
        case 'heart':S.play('heart');pop('+♥','nice');toast(e.box?'神秘箱：回一颗心！ · +1 heart':'连对 5 题，回一颗心！ · +1 heart','good');break;
        case 'over':setTimeout(()=>gameOver(e),1100);break;
        case 'board':showBoard(e.gate);S.play('board');S.music('think');break;
        case 'ready':if(e.door)showGo(true);else showBooth(e.gate);break;
        case 'slot':S.play('slot');markSlot();break;
        case 'answer':S.play('go');showGo(false);sendDoor(e.gate,e.choice);break;
        case 'right':onRight(e);break;
        case 'wrong':onWrong(e);break;
        case 'neterr':toast('连不上网络，再冲一次 · No connection, try again','bad');showGo(true);break;
        case 'finish':onFinish(e);break;
      }
    }
  }
  const POW_NAME={wave:['冲击波','Shock wave'],slow:['慢动作','Slow motion'],giant:['巨人','Giant'],shield:['护盾','Shield'],rocket:['火箭','Rocket'],heart:['回一颗心','+1 heart']};
  const POW_TIP={wave:'前面的障碍全部炸掉，滚石被震飞',slow:'5 秒时间变慢，很好躲',giant:'5 秒变巨人，撞碎一切拿金币',shield:'挡住一次撞击或塌陷',rocket:'飞起来，什么都撞不到'};
  /* picked up a mystery box: it goes on the item button */
  function onBox(k){
    S.play('box');const [zh,en]=POW_NAME[k];pop(`${zh}!`,'power');
    toast(`神秘箱：${zh}！${DESK?'按 E 或':'按右下角'}按钮用 · ${en}`,'good');
    burst(run.s.z+0.5,run.s.x*C.ROAD,0.8,PWC[k],14,1.2);itemPop=1;
  }
  /* used the item */
  function onItem(k){
    const [zh,en]=POW_NAME[k];pop(`${zh}!`,'power');
    if(k==='wave'){S.play('wave');waveFx=900;shake=500;flash=200;toast('冲击波！ · SHOCK WAVE!','good');}
    else if(k==='slow'){S.play('slow');S.setTempo(96);toast('慢动作 5 秒 · SLOW MOTION','good');}
    else if(k==='giant'){S.play('giant');shake=300;toast('巨人 5 秒！撞碎一切 · GIANT!','good');}
    else if(k==='rocket'){S.play('rocket');shake=220;}
    else{S.play('power');toast(`${zh} · ${en}`,'good');}
    burst(run.s.z+0.5,run.s.x*C.ROAD,0.8,PWC[k],18,1.4);
  }
  const EV_TXT={
    laser:['⚡ 雷射扫射！','整条路都有雷射：低的跳，高的滑','LASER GRID · jump low, slide high'],
    collapse:['⚠ 地面塌陷！','路会塌掉，快换到没塌的跑道','ROAD COLLAPSE · switch lanes'],
    rocks:['🪨 迎面滚石！','滚石冲过来了，换跑道闪开','BOULDERS AHEAD · dodge them'],
    drone:['🛸 无人机轰炸！','看地上的红圈，闪开炸弹','DRONE BOMBS · avoid the red rings'],
    tunnel:['💰 金币隧道！','没有障碍，金币 ×2，尽量吃！','COIN TUNNEL · coins ×2'],
  };
  function showEvent(k){
    const [t,sub,en]=EV_TXT[k]||['','',''],b=$('#evBanner');
    S.play(k==='tunnel'?'fever':'alarm');if(k!=='tunnel')flash=Math.max(flash,140);
    b.className='ev-'+k;b.innerHTML=`<b>${esc(t)}</b><span>${esc(sub)}</span><small>${esc(en)}</small>`;
    void b.offsetWidth;b.classList.add('show');clearTimeout(showEvent.t);showEvent.t=setTimeout(()=>b.classList.remove('show'),2600);
  }
  const tempo=()=>run&&run.s.slowmo>0?96:Math.min(184,144+run.s.gi*4+(run&&run.s.fever?16:0));
  let feverFx=0,waveFx=0,itemPop=0;
  /* rainbow colour for fever (hue in degrees) as #rrggbb */
  function rainbow(h){h=((h%360)+360)%360;const l=0.6,a=0.4;const f=n=>{const k=(n+h/30)%12,c=l-a*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(c*255).toString(16).padStart(2,'0');};return '#'+f(0)+f(8)+f(4);}
  function flyCoin(c){parts.push({coin:true,z:c.z,x:E.laneX(c.lane)*C.ROAD,y:c.y+0.45,life:260,max:260});}
  async function sendDoor(gi,choice){
    const qi=absIdx(gi);
    let r;try{r=await api.answer(qi,[choice+1],replay);}catch{run.result(null);return;}
    run.result(!!r.correct);
  }
  function onRight(e){
    if(run.s.rage>0)setTimeout(()=>{if(run&&run.s.rage>0)toast('滚石生气了，快跑！ · RUN!','bad');},500);
    S.play('right');if(e.combo>=3)S.play('combo');S.setTempo(tempo());
    hideBoard();showGo(false);closeCard();S.music('run');
    const g=run.T.gates[e.gate];
    if(g.kind==='door'){const col=A.DOOR[(g.at??run.s.slot)%5];burst(g.z,run.s.x*C.ROAD,1.4,col,26,2.2);burst(g.z,run.s.x*C.ROAD,1.6,'#3d1a78',12,2);shake=200;}
    else burst(g.z,run.s.x*C.ROAD,1,'#f9c80e',16);
    flash=120;
    pop(e.first?`+${e.bonus}${run.mult()>1?'':''}`:`+${e.bonus}`,'good');
    if(e.first&&e.combo>=2)toast(`连对 ${e.combo}！冲刺！ · ${e.combo} in a row!`,'good');
    else if(e.first)toast('答对了！冲刺！ · Correct!','good');
    else toast('答对了 · Correct','good');
  }
  function onWrong(e){
    wrongAt.add(absIdx(e.gate));
    S.play('wrong');S.play('crush');shake=420;flash=160;
    if(e.booth){const m=$('#cardMsg');if(m){m.textContent='答错了！滚石冲过来了 · Try again';m.className='msg no';}cardBusy=false;return;}
    markSlot();showGo(true);toast('答错了！滚石冲过来了 · The boulder is coming!','bad');
  }

  /* ---------------- question board, GO button, booth card ---------------- */
  let boardGate=-1;
  function showBoard(gi){
    const q=quiz.questions[absIdx(gi)];boardGate=gi;
    const g=run.T.gates[gi];
    const opts=g.kind==='door'?`<div class="opts">${q.options.map((o,i)=>`<div class="opt" data-i="${i}"><span class="k k${i}">${LETTER[i]}</span><span>${esc(o)}</span></div>`).join('')}</div>`:'';
    $('#board').innerHTML=`<div class="b-top"><span>第 ${absIdx(gi)+1} / ${quiz.questions.length} 题</span>${g.kind==='door'?'<small>跑进对的门 · Run into the right door</small>':''}</div>
      <p class="q">${esc(q.text)}</p>${q.image?`<img class="q-img" src="${esc(q.image)}" alt="">`:''}${opts}`;
    $('#board').classList.remove('hidden');$('#hint').classList.add('hidden');
    const img=$('#board .q-img');if(img)img.onclick=()=>img.classList.toggle('big');
    markSlot();
  }
  function markSlot(){
    if(!run||boardGate<0)return;const g=run.T.gates[boardGate];if(!g)return;
    document.querySelectorAll('#board .opt').forEach(el=>{const i=+el.dataset.i;el.classList.toggle('sel',run.s.ph!=='stop'&&run.s.slot===i&&g.kind==='door');el.classList.toggle('off',g.off.includes(i));});
  }
  function hideBoard(){$('#board').classList.add('hidden');boardGate=-1;}
  const DESK=matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(DESK)$('#goHint').innerHTML='<kbd>←</kbd><kbd>→</kbd> 或点门选门 · <kbd>↑</kbd> 或 <kbd>空格</kbd> 冲进去<small>Arrow keys or click to pick · ↑ or Space to run in</small>';
  function showGo(on){$('#goBox').classList.toggle('hidden',!on);if(on)markSlot();}
  let cardBusy=false;
  function showBooth(gi){
    const q=quiz.questions[absIdx(gi)],card=$('#card');cardBusy=false;
    const body=q.type==='fill'
      ?`<input class="fill" id="fill" autocomplete="off" autocapitalize="off" placeholder="写答案 Your answer"><button class="pbtn go" id="send">确定 OK</button>`
      :`<div class="opts pick">${q.options.map((o,i)=>`<button class="opt" data-n="${i+1}"><span class="k k${i}">${LETTER[i]}</span><span>${esc(o)}</span></button>`).join('')}</div><button class="pbtn go" id="send" disabled>确定 OK</button>`;
    card.innerHTML=`<div class="b-top"><span>${q.type==='fill'?'填空 Fill in':'选出全部正确答案 Choose all'}</span></div>${body}<p class="msg" id="cardMsg"></p>`;
    card.classList.remove('hidden');
    const send=$('#send');
    const submit=async ans=>{
      if(cardBusy)return;cardBusy=true;const m=$('#cardMsg');m.textContent='';m.className='msg';
      let r;try{r=await api.answer(absIdx(gi),ans,replay);}catch{cardBusy=false;m.textContent='连不上，请再按一次 · Try again';m.className='msg no';return;}
      run.result(!!r.correct);
    };
    if(q.type==='fill'){const box=$('#fill');send.onclick=()=>box.value.trim()&&submit(box.value);box.onkeydown=e=>{if(e.key==='Enter')send.onclick();};setTimeout(()=>box.focus(),50);}
    else{const opts=[...card.querySelectorAll('.opt')];opts.forEach(b=>b.onclick=()=>{S.play('tap');b.classList.toggle('sel');send.disabled=!opts.some(o=>o.classList.contains('sel'));});
      send.onclick=()=>submit(opts.filter(o=>o.classList.contains('sel')).map(o=>+o.dataset.n));}
  }
  function closeCard(){$('#card').classList.add('hidden');$('#card').innerHTML='';}

  /* ---------------- HUD, pops, toasts ---------------- */
  function showHud(on){$('#hud').classList.toggle('hidden',!on);}
  let shownSlot=-2;
  let shownHearts=-1;
  function hud(){
    if(!run)return;
    if(run.s.hearts!==shownHearts){const box=$('#hHearts'),was=shownHearts;shownHearts=run.s.hearts;box.innerHTML='';
      for(let i=0;i<C.HEARTS;i++){const c=document.createElement('i');c.textContent='♥';c.className=i<shownHearts?'on':'';if(i===shownHearts&&was>shownHearts)c.className='lost';box.appendChild(c);}}
    const sl=run.s.ph+run.s.slot;if(sl!==shownSlot){shownSlot=sl;markSlot();}
    $('#hCoins').textContent=run.s.coins;
    const m=run.mult();$('#hMult').textContent=m>1?`×${m}`:'';$('#hMult').classList.toggle('hidden',m<2);
    const n=run.T.gates.length;$('#hProg').textContent=`${Math.min(run.s.gi+startStep,quiz.questions.length)}/${quiz.questions.length}`;
    $('#hBar').style.width=(n?run.s.gi/n*100:100)+'%';
    const hb=$('#hBoost');hb.classList.toggle('hidden',!(run.s.boost>0||run.s.fever));hb.classList.toggle('fever',!!run.s.fever);hb.textContent=run.s.fever?'FEVER!':'冲刺!';
    const s=run.s,P=[['shield',s.shield?1:0,1],['rocket',s.fly,C.PW_MS.rocket],['slow',s.slowmo,C.ITEM_MS.slow],['giant',s.giant,C.ITEM_MS.giant]].filter(p=>p[1]>0);
    const ib=$('#item');
    if(ib.dataset.k!==(s.item||'')){ib.dataset.k=s.item||'';ib.innerHTML='';
      if(s.item){const [zh]=POW_NAME[s.item];ib.style.setProperty('--c',PWC[s.item]);ib.append(powerIcon(s.item,40));const b=document.createElement('b');b.textContent=zh;ib.append(b);
        if(DESK){const k=document.createElement('kbd');k.textContent='E';ib.append(k);}
        ib.classList.remove('got');void ib.offsetWidth;ib.classList.add('got');}}
    ib.classList.toggle('hidden',!s.item||mode!=='play');ib.classList.toggle('wait',s.ph!=='run');
    const box=$('#hPow'),sig=P.map(p=>p[0]).join();
    if(box.dataset.sig!==sig){box.dataset.sig=sig;box.innerHTML='';for(const [k] of P){const d=document.createElement('div');d.className='pw';d.style.setProperty('--c',PWC[k]);d.append(powerIcon(k,24),document.createElement('i'));box.appendChild(d);}}
    [...box.children].forEach((d,i)=>{const p=P[i];d.querySelector('i').style.transform=`scaleX(${p[0]==='shield'?1:Math.max(0,p[1]/p[2])})`;});
  }
  function pop(t,cls){const el=document.createElement('div');el.className='pop '+cls;el.textContent=t;$('#pops').appendChild(el);setTimeout(()=>el.remove(),900);}
  function toast(t,cls=''){const bd=$('#board'),box=$('#toasts');box.style.top=bd.classList.contains('hidden')?'':Math.round(bd.getBoundingClientRect().bottom+8)+'px';
    const el=document.createElement('div');el.className='toast '+cls;el.textContent=t;$('#toasts').appendChild(el);setTimeout(()=>el.remove(),2200);}
  function hint(t,en,ms){const h=$('#hint');h.innerHTML=`${esc(t)}<small>${esc(en)}</small>`;h.classList.remove('hidden');clearTimeout(hint.t);hint.t=setTimeout(()=>h.classList.add('hidden'),ms);}
  function burst(z,x,y,col,n,size=1){for(let i=0;i<n;i++)parts.push({z,x:x+(Math.random()-.5)*1.5,y:y+Math.random()*size*0.6,vz:2+Math.random()*4,vx:(Math.random()-.5)*6*Math.min(1.5,size),vy:2+Math.random()*5,life:600+Math.random()*400,col:Math.random()<.3?'#ffffff':col,sz:size*(0.6+Math.random()*0.8)});}

  /* ---------------- drawing ---------------- */
  function proj(X,Y,z,cam){const d=z-cam.z;if(d<=0.3)return null;const s=cam.F/d;return {x:W/2+(X-cam.x)*s,y:cam.hy+(cam.ch-Y)*s,s,d};}
  const TAU=Math.PI*2;
  let bRot=0,slowMs=0,slowN=0;
  function draw(ms){
    const t0=performance.now();
    const s=run?run.s:null;
    g2.setTransform(dpr,0,0,dpr,0,0);
    // camera: comes closer and lower while standing at a gate
    const want=s&&['stop','choose','dash','wait','bounce'].includes(s.ph)&&run.gate()?.kind==='door'?1:s&&s.ph==='booth'?0.3:0;
    zoom+=(want-zoom)*Math.min(1,ms/1000*3.2);
    // the camera follows the runner sideways only half while running (so you see the other lanes), fully at a gate
    // (so the door you picked is straight ahead of you — 2026-12-05 "I choose A but it isn't at A")
    const flyLift=s?Math.min(1,s.y/C.FLY_Y)*(s.fly>0||s.y>2?1:0):0;
    const atDoor=s&&run.gate()?.kind==='door'&&s.ph!=='booth',gc=atDoor&&zoom>0.01?gateCam():null;
    const lerp=(a,b)=>a+(b-a)*zoom;
    const camD=gc?lerp(CAMD,gc.camD):CAMD-1.6*zoom+flyLift*1.2;
    const cam={z:(s&&mode!=='title'&&mode!=='shop'?s.z:performance.now()/1000*9)-camD,x:(s?(s.sink>0?s.fallX:s.x):0)*C.ROAD*(0.5+0.5*zoom),F,
      hy:gc?lerp(HY0,gc.hy):HY0+H*0.12*zoom,ch:gc?lerp(CH0,gc.ch):CH0*(1-0.47*zoom)+flyLift*2.4};
    let sx=0,sy=0;if(shake>0){shake-=ms;const a=Math.min(1,shake/300);sx=(Math.random()-.5)*6*U*a;sy=(Math.random()-.5)*4*U*a;}
    g2.save();g2.translate(sx,sy);
    // sky
    if(!skyPic)makeSky();
    const skyH=skyPic.height/dpr,skyTop=cam.hy-skyH;
    g2.fillStyle=theme.sky[0];g2.fillRect(-20,-20,W+40,Math.max(0,skyTop)+21);
    g2.drawImage(skyPic,0,skyTop,W,skyH);
    drawFloor(cam);
    if(!run||mode==='title'||mode==='shop'){g2.restore();return;}
    drawHoles(cam,now0());
    // things on the road, far to near
    const list=[],T=run.T,far=cam.z+110,R=C.ROAD;
    for(const o of T.obs){if(o.z>far)break;if(o.k==='hole')continue;const z=o.k==='car'?E.carZ(o,s.z):o.k==='rock'?E.rockZ(o,s.z):o.z;if(z<cam.z+0.6||z>far+40)continue;list.push({z,o,t:'obs'});
      if(o.k==='car'&&!o.hit&&!honked.has(o)&&z<o.z+C.CAR_PARK-0.5&&z-s.z<45){honked.add(o);S.play('honk');}
      if(o.k==='drop'&&!honked.has(o)&&o.z-s.z<C.DROP_SEE){honked.add(o);S.play('whistle');}}
    for(const p of T.pws){if(p.got||p.z<cam.z+0.6)continue;if(p.z>far)break;list.push({z:p.z,p,t:'pw'});}
    for(const c of T.coins){if(c.got||c.z<cam.z+0.6)continue;if(c.z>far)break;list.push({z:c.z,c,t:'coin'});}
    for(const g of T.gates){if(g.z<cam.z+0.6||g.z>far)continue;list.push({z:g.z,g,t:'gate'});}
    if(T.finish>cam.z+0.6&&T.finish<far)list.push({z:T.finish,t:'finish'});
    // the coin tunnel: rainbow arches over the road
    for(const u of T.tunnels)for(let z=Math.ceil(Math.max(u.z0,cam.z+2)/12)*12;z<Math.min(u.z1,far);z+=12)list.push({z,t:'arch'});
    // the bomber drone flies ahead of you while it has bombs to drop
    const nb=T.obs.find(o=>o.k==='bomb'&&!o.gone&&E.dropY(o,s.z)>0&&o.z>s.z&&o.z-s.z<C.DROP_SEE+30);
    if(nb){const dz=Math.min(nb.z,s.z+30);droneX+=(E.laneX(nb.lane)*R-droneX)*Math.min(1,ms/1000*4);list.push({z:dz,t:'drone'});}
    // scenery every 9 m on both sides
    for(let z=Math.ceil((cam.z+1)/9)*9;z<far;z+=9){list.push({z,t:'deco',side:-1});list.push({z:z+4.5,t:'deco',side:1});}
    list.push({z:s.z,t:'me'});
    for(const p of parts)list.push({z:p.coin?s.z+0.1:p.z,t:'part',p});
    list.sort((a,b)=>b.z-a.z);
    doorRects=[];
    const now=performance.now();
    for(const it of list){
      if(it.t==='deco'){const p=proj(it.side*(R+2.4+(it.z%3)*0.3),0,it.z,cam);if(!p)continue;fade(p.d,()=>put(theme.deco,[],p));continue;}
      if(it.t==='obs'){fade(it.z-cam.z,()=>drawObs(it.o,it.z,cam));continue;}
      if(it.t==='pw'){const q=it.p,p=proj(E.laneX(q.lane)*R,0.9+Math.sin(now/180+q.z)*0.15,q.z,cam);if(!p)continue;
        glowDot(p.x,p.y,0.9*p.s*(1+0.12*Math.sin(now/120)),PWC[q.k],0.55);
        const g0=proj(E.laneX(q.lane)*R,0,q.z,cam);if(g0)ellShadow(g0.x,g0.y,0.45*g0.s,PWC[q.k],0.35);
        put('power',[q.k],p,1,0.5);continue;}
      if(it.t==='coin'){const c=it.c,p=proj(E.laneX(c.lane)*R,c.y+0.45+Math.sin(now/200+c.z)*0.08,c.z,cam);if(!p)continue;
        drawCoin(p,now/160+c.z);continue;}
      if(it.t==='gate'){drawGate(it.g,cam);continue;}
      if(it.t==='arch'){drawArch(it.z,cam,now);continue;}
      if(it.t==='drone'){const p=proj(droneX,4.2+Math.sin(now/240)*0.2,it.z,cam);if(p)fade(it.z-cam.z,()=>put('drone',[],p,1,0.5));continue;}
      if(it.t==='finish'){const p=proj(0,3.2,T.finish,cam);if(!p)continue;const l=proj(-R,0,T.finish,cam),r=proj(R,0,T.finish,cam);
        for(const b of [l,r])glowBar(b.x,p.y,b.y,0.16*p.s,theme.edge);
        put('finish',[],p,1,0.5);continue;}
      if(it.t==='part'){const q=it.p;
        if(q.coin){const k=1-q.life/q.max,me=proj(s.x*R,s.y+1,s.z,cam),a=proj(q.x,q.y,q.z,cam);if(!me||!a)continue;drawCoin({x:a.x+(me.x-a.x)*k,y:a.y+(me.y-a.y)*k,s:a.s+(me.s-a.s)*k},now/100);continue;}
        const p=proj(q.x,q.y,q.z,cam);if(!p||p.d<2)continue;const r=Math.max(0.6,Math.min(2.6*U,0.06*(q.sz||1)*p.s));
        g2.globalCompositeOperation='lighter';g2.globalAlpha=Math.min(1,q.life/300);g2.fillStyle=q.col;g2.beginPath();g2.arc(p.x,p.y,r,0,TAU);g2.fill();
        g2.globalAlpha=1;g2.globalCompositeOperation='source-over';continue;}
      if(it.t==='me')drawMe(cam,now);
    }
    // speed lines: when dashing or flying, and a few when running fast
    const fast=s.ph==='run'?(s.boost>0||s.fly>0?12:Math.max(0,Math.round((s.v-13)*0.8))):0;
    if(fast){g2.strokeStyle=rgba(theme.speed,0.55);g2.lineWidth=Math.max(1,0.6*U);g2.beginPath();
      for(let i=0;i<fast;i++){const y=Math.random()*H,x=Math.random()<.5?Math.random()*W*0.2:W-Math.random()*W*0.2,l=(6+Math.random()*14)*U;g2.moveTo(x,y);g2.lineTo(x,y+l);}g2.stroke();}
    drawBoulder(ms,now);
    drawFx(ms,now,s,cam);
    g2.restore();
    if(flash>0){flash-=ms;g2.fillStyle=`rgba(255,255,255,${Math.max(0,flash/400)})`;g2.fillRect(0,0,W,H);}
    // a slow phone draws at a lower resolution
    const took=performance.now()-t0;slowMs+=took;slowN++;
    if(slowN>=90){const avg=slowMs/slowN;slowMs=0;slowN=0;if(avg>14&&qual>0.5){qual*=0.8;resize();}}
  }
  /* far things fade in out of the dark (no popping up at the horizon) */
  function fade(d,fn){const a=Math.max(0,Math.min(1,(110-d)/25));if(a<=0)return;if(a<1)g2.globalAlpha=a;fn();g2.globalAlpha=1;}
  function glowDot(x,y,r,col,a){const gr=g2.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,rgba(col,a));gr.addColorStop(1,rgba(col,0));g2.globalCompositeOperation='lighter';g2.fillStyle=gr;g2.fillRect(x-r,y-r,r*2,r*2);g2.globalCompositeOperation='source-over';}
  function ellShadow(x,y,rx,col,a){g2.fillStyle=col.startsWith('#')?rgba(col,a):col;g2.beginPath();g2.ellipse(x,y,Math.max(0.5,rx),Math.max(0.3,rx*0.28),0,0,TAU);g2.fill();}
  function glowBar(x,y0,y1,w,col){g2.globalCompositeOperation='lighter';g2.fillStyle=rgba(col,0.25);g2.fillRect(x-w*1.6,y0,w*3.2,y1-y0);g2.fillStyle=col;g2.fillRect(x-w/2,y0,w,y1-y0);g2.fillStyle='rgba(255,255,255,.7)';g2.fillRect(x-w/6,y0,w/3,y1-y0);g2.globalCompositeOperation='source-over';}
  /* the neon floor: glowing grid, the road with glowing edges and lane marks. Straight lines on flat ground stay
     straight on screen, so it is a handful of shapes, not a row-by-row loop. */
  function drawFloor(cam){
    const R=C.ROAD,hy=cam.hy,yAt=d=>hy+cam.ch*cam.F/d,xAt=(X,y)=>W/2+(X-cam.x)*(y-hy)/cam.ch;
    g2.fillStyle=A.lin(g2,0,hy,0,H,theme.ground);g2.fillRect(-20,hy,W+40,H-hy+20);
    g2.globalCompositeOperation='lighter';
    // grid lines across, moving towards you
    const z0=Math.ceil((cam.z+0.5)/4)*4;
    for(let z=z0;z<cam.z+240;z+=4){const d=z-cam.z,y=yAt(d);if(y>H+2)continue;const a=Math.max(0,Math.min(0.85,1.15*(1-d/240)));if(a<=0.02)continue;
      g2.fillStyle=rgba(theme.grid,a);const lw=Math.max(0.6,Math.min(3*U,0.05*cam.F/d));g2.fillRect(-20,y-lw/2,W+40,lw);}
    // grid lines along the road, out to the sides
    const yB=H+20;g2.fillStyle=A.lin(g2,0,hy,0,yB,[rgba(theme.grid,0),rgba(theme.grid,0.75)]);g2.beginPath();
    for(let j=1;j<18;j++)for(const sd of [-1,1]){const X=sd*(R+j*2.6),xb=xAt(X,yB),hw=Math.max(0.4,0.05*(yB-hy)/cam.ch);g2.moveTo(W/2-cam.x*0,hy);g2.lineTo(xb-hw,yB);g2.lineTo(xb+hw,yB);g2.closePath();}
    g2.fill();
    g2.globalCompositeOperation='source-over';
    // the road
    const yF=yAt(220),band=(X0,X1,ya,yb)=>{g2.moveTo(xAt(X0,ya),ya);g2.lineTo(xAt(X1,ya),ya);g2.lineTo(xAt(X1,yb),yb);g2.lineTo(xAt(X0,yb),yb);g2.closePath();};
    g2.fillStyle=A.lin(g2,0,yF,0,H,[theme.road[1],theme.road[0]]);g2.beginPath();band(-R,R,yF,yB);g2.fill();
    g2.fillStyle='rgba(255,255,255,.025)';g2.beginPath();for(let z=Math.ceil(cam.z/10)*10;z<cam.z+200;z+=10){const a=yAt(Math.max(0.4,z-cam.z)),b=yAt(Math.max(0.4,z+5-cam.z));if(a<=yF)continue;band(-R,R,b,Math.min(a,yB));}g2.fill();
    g2.globalCompositeOperation='lighter';
    // lane marks
    g2.fillStyle=rgba(theme.lane,0.85);g2.beginPath();
    for(let z=Math.ceil(cam.z/4.8)*4.8;z<cam.z+200;z+=4.8){const ya=yAt(Math.max(0.35,z-cam.z)),yb=yAt(Math.max(0.35,z+2.4-cam.z));if(ya<=yF)continue;
      for(const X of [-R/3,R/3])band(X-0.05,X+0.05,yb,Math.min(ya,yB));}
    g2.fill();
    // glowing road edges
    for(const [w,a] of [[0.9,0.12],[0.4,0.25],[0.12,1]]){g2.fillStyle=a<1?rgba(theme.edge,a):theme.edge;g2.beginPath();for(const X of [-R,R])band(X-w/2,X+w/2,yF,yB);g2.fill();}
    g2.fillStyle='rgba(255,255,255,.75)';g2.beginPath();for(const X of [-R,R])band(X-0.025,X+0.025,yF,yB);g2.fill();
    g2.globalCompositeOperation='source-over';
    // the horizon glows, and far away fades into it
    const hz=g2.createLinearGradient(0,hy,0,hy+(H-hy)*0.22);hz.addColorStop(0,rgba(theme.horizon,0.55));hz.addColorStop(0.15,rgba(theme.sky[3],0.35));hz.addColorStop(1,rgba(theme.sky[3],0));
    g2.fillStyle=hz;g2.fillRect(-20,hy,W+40,(H-hy)*0.22);
    g2.globalCompositeOperation='lighter';g2.fillStyle=theme.horizon;g2.fillRect(-20,hy-0.75,W+40,1.5);g2.globalCompositeOperation='source-over';
  }
  function drawCoin(p,spin){const r=0.3*p.s;if(r<0.4)return;glowDot(p.x,p.y,r*2.2,'#f9c80e',0.35);A.coin(g2,p.x,p.y,r,spin);}
  /* The camera at a row of doors: the wall just below the question board, the runner standing below the doors (not in
     front of them) and above the GO buttons, so the picked door is always in sight straight above the runner. */
  let gcCache=null,gcAt=0;
  function gateCam(){
    const now=performance.now();if(gcCache&&now-gcAt<300)return gcCache;
    const top=cv.getBoundingClientRect().top,bd=$('#board'),gb=$('#goBox');
    if(gcCache&&bd.classList.contains('hidden'))return gcCache;   // leaving the gate: keep the same camera while it eases back
    gcAt=now;
    const yT=(bd.classList.contains('hidden')?H*0.08*PX:bd.getBoundingClientRect().bottom-top)/PX+3*U;
    const yF=(gb.classList.contains('hidden')?innerHeight-110:gb.getBoundingClientRect().top-top)/PX-3*U;
    const span=Math.max(H*0.25,yF-yT),gap=3*U,TOP=3.4,TALL=1.95,LINE=C.LINE;
    const f=d=>TALL*F/d+TOP*F/(d+LINE)+gap;   // screen height from the wall top to the runner's feet
    let lo=CAMD,hi=30;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(f(m)>span)lo=m;else hi=m;}
    const camD=hi,a=F/camD,b=F/(camD+LINE),ch=(TALL*a+gap)/(a-b);
    return gcCache={camD,ch,hy:yF-ch*a};
  }
  function drawGate(g,cam){
    const R=C.ROAD,top=proj(0,3.4,g.z,cam);if(!top)return;
    const L=proj(-R-0.9,0,g.z,cam),Rr=proj(R+0.9,0,g.z,cam),now=performance.now();
    if(g.kind==='booth'){
      const p=proj(0,0,g.z,cam);if(!p)return;const r=put('gate',[],p);if(!r)return;
      // the laser arm between the pillars lifts once answered
      const a=proj(0,g.open?3.1:1.15,g.z-0.05,cam);if(!a)return;
      const half=r.w*0.42,th=Math.max(1.5,0.14*a.s),col=g.open?'#39ff14':'#ff2a6d',fl=0.75+0.25*Math.sin(now/60);
      g2.globalCompositeOperation='lighter';g2.fillStyle=rgba(col,0.3*fl);g2.fillRect(a.x-half,a.y-th*1.6,half*2,th*3.2);
      g2.fillStyle=col;g2.fillRect(a.x-half,a.y-th/2,half*2,th);g2.fillStyle='rgba(255,255,255,.85)';g2.fillRect(a.x-half,a.y-th/6,half*2,th/3);g2.globalCompositeOperation='source-over';
      return;
    }
    if(g.open&&g.z-cam.z<5)return;   // the camera is about to pass it: gone (the pieces fly from the burst)
    // an energy wall of dark panels with glowing seams, doors set in it (once broken through, a hole where the door was)
    const wTop=top.y,wBot=L.y,wl=L.x,wr=Rr.x,sw=2*R/g.n;
    let hole=null;
    if(g.open){const X=-R+sw*(g.at+0.5),p=proj(X,0,g.z,cam),wm=Math.min(sw*0.86,2.1),w=wm*p.s,h=w*1.5;hole={x:p.x-w/2,y:p.y-h,w,h};}
    g2.save();g2.beginPath();g2.rect(wl,wTop,wr-wl,wBot-wTop);if(hole)g2.rect(hole.x,hole.y,hole.w,hole.h);g2.clip('evenodd');
    g2.fillStyle=A.lin(g2,0,wTop,0,wBot,['#2b0f54','#190a3d','#0d0221']);g2.fillRect(wl,wTop,wr-wl,wBot-wTop);
    // panel seams every metre, a slow light running along them
    const k=top.s;g2.globalCompositeOperation='lighter';g2.strokeStyle='rgba(185,103,255,.35)';g2.lineWidth=Math.max(0.5,0.03*k);g2.beginPath();
    for(let X=-R-0.9+0.95;X<R+0.9;X+=0.95){const x=W/2+(X-cam.x)*k;g2.moveTo(x,wTop);g2.lineTo(x,wBot);}
    for(let Y=0.85;Y<3.4;Y+=0.85){const y=wBot-Y*k;g2.moveTo(wl,y);g2.lineTo(wr,y);}g2.stroke();
    const run1=((now/1400)%1)*(wr-wl);const gr=g2.createLinearGradient(wl+run1-60*U,0,wl+run1+60*U,0);gr.addColorStop(0,'rgba(5,217,232,0)');gr.addColorStop(0.5,'rgba(5,217,232,.25)');gr.addColorStop(1,'rgba(5,217,232,0)');
    g2.fillStyle=gr;g2.fillRect(wl,wTop,wr-wl,wBot-wTop);
    g2.globalCompositeOperation='source-over';g2.restore();
    if(hole&&g.z>run.s.z){g2.fillStyle='#0d0221';g2.fillRect(hole.x,hole.y,hole.w,hole.h);}
    // the glowing top edge
    const th=Math.max(1.5,0.12*k);g2.globalCompositeOperation='lighter';g2.fillStyle=rgba('#ff2a6d',0.3);g2.fillRect(wl,wTop-th*2,wr-wl,th*4);g2.fillStyle='#ff6ec7';g2.fillRect(wl,wTop-th/2,wr-wl,th);g2.fillStyle='rgba(255,255,255,.8)';g2.fillRect(wl,wTop-th/6,wr-wl,th/3);g2.globalCompositeOperation='source-over';
    for(let i=0;i<g.n;i++){
      if(g.open&&i===g.at)continue;
      const X=-R+sw*(i+0.5),p=proj(X,0,g.z-0.02,cam);if(!p)continue;
      const off=g.off.includes(i),wm=Math.min(sw*0.86,2.1),r=put('door',[i,off?1:0],p,wm/2);
      if(!r)continue;
      doorRects.push({i,x:r.x*PX,y:r.y*PX,w:r.w*PX,h:r.h*PX});
      if(g===run.gate()&&run.s.ph!=='stop'&&run.s.slot===i&&!off&&['choose','dash','wait','bounce'].includes(run.s.ph)){
        const pulse=0.5+0.5*Math.sin(now/110),col=A.DOOR[i%5],m=2*U+pulse*2*U;
        g2.save();g2.shadowColor=col;g2.shadowBlur=12*U;g2.strokeStyle=pulse>0.5?'#ffffff':col;g2.lineWidth=2*U;g2.beginPath();A.rr(g2,r.x-m,r.y-m,r.w+2*m,r.h+2*m,6*U);g2.stroke();
        // the arrow above it
        const ax=p.x,ay=r.y-m-5*U-pulse*3*U,aw=6*U;g2.fillStyle='#f9c80e';g2.shadowColor='#f9c80e';g2.beginPath();g2.moveTo(ax-aw,ay-aw);g2.lineTo(ax+aw,ay-aw);g2.lineTo(ax,ay+aw*0.3);g2.closePath();g2.fill();g2.restore();
      }
    }
  }
  function shadowAt(X,z,wm,cam,a=0.45,col='13,2,33'){const g0=proj(X,0,z,cam);if(!g0)return;g2.fillStyle=`rgba(${col},${a})`;g2.beginPath();g2.ellipse(g0.x,g0.y,Math.max(1,wm*g0.s/2),Math.max(0.5,wm*g0.s/8),0,0,TAU);g2.fill();}
  function drawObs(o,z,cam){
    const R=C.ROAD,s=run.s,now=performance.now();
    if(o.k==='tire'){
      const X=E.tireX(o,s.t)*R,p=proj(X,0,z,cam);if(!p)return;shadowAt(X,z,1,cam,0.4);
      const b=Math.abs(Math.sin(s.t/1000*Math.PI*C.TIRE_HZ*4))*0.25,c=proj(X,b+0.55,z,cam);
      const right=(s.t/1000*C.TIRE_HZ+o.ph)%1<0.5,ang=(right?1:-1)*s.t/1000*9;
      const k=c.s,size=(1.1+2*A.PAD)*k,img=hdFor('wheel',[])||spr('wheel',[],k);
      g2.save();g2.translate(c.x,c.y);g2.rotate(ang);g2.drawImage(img,-size/2,-size/2,size,size);g2.restore();return;
    }
    if(o.gone)return;
    if(o.beam){if(o.lane===1)drawBeam(o,z,cam,now);return;}
    const X=E.laneX(o.lane)*R,p=proj(X,0,z,cam);if(!p)return;
    if(o.hit&&(s.boost>0||s.safe>0||s.fever||s.giant>0)&&(o.k==='block'||o.k==='drop'||o.k==='rock'||o.k==='bomb'))return;
    if(o.k==='rock'){
      const rz=E.rockZ(o,s.z),c=proj(X,1,rz,cam);if(!c)return;shadowAt(X,rz,1.8,cam,0.5);
      if(!o.hit&&!honked.has(o)&&rz<o.z+C.ROCK_PARK-0.5&&rz-s.z<55){honked.add(o);S.play('roll');}
      boulderAt(c.x,c.y,1*c.s,(o.z-rz)*1.1,now,true);
      if(rz<o.z+C.ROCK_PARK-0.5&&c.s>2&&!o.hit){g2.globalCompositeOperation='lighter';for(let i=0;i<3;i++){g2.fillStyle=Math.random()<.5?'#ff2a6d':'#f9c80e';g2.beginPath();g2.arc(c.x+(Math.random()-.5)*1.8*c.s,c.y+0.9*c.s,(0.05+Math.random()*0.08)*c.s,0,TAU);g2.fill();}g2.globalCompositeOperation='source-over';}
      return;
    }
    if(o.k==='bomb'){
      const y=E.dropY(o,s.z),k=1-y/C.DROP_H,g0=proj(X,0,z,cam);
      if(y>0){
        // the red ring on the road where it will land
        if(g0){const a=0.5+0.4*Math.sin(now/70);g2.strokeStyle=rgba('#ff2a6d',a);g2.lineWidth=Math.max(1,0.08*g0.s);g2.beginPath();g2.ellipse(g0.x,g0.y,0.95*g0.s,0.27*g0.s,0,0,TAU);g2.stroke();
          g2.fillStyle=rgba('#ff2a6d',0.12+0.25*k);g2.beginPath();g2.ellipse(g0.x,g0.y,0.95*g0.s*k,0.27*g0.s*k,0,0,TAU);g2.fill();}
        if(!honked.has(o)&&o.z-s.z<C.DROP_SEE){honked.add(o);S.play('whistle');}
        if(s.z<o.z-C.DROP_SEE-6)return;
        const q=proj(X,y,z,cam);if(q)put('bomb',[],q,1,0.5);return;
      }
      if(!o.boomed){o.boomed=now;S.play('boom');burst(z,X,0.4,'#ff9f1c',22,2.2);burst(z,X,0.6,'#ff2a6d',10,1.8);if(z-s.z<25)shake=Math.max(shake,260);}
      if(!g0)return;
      // a burning crater: flames you must not run into (Codex's pictures when they are there)
      if(HD['fire-0']){const m=g0.s,ct=HD.crater,bt=(now-o.boomed)/75|0,fi=HD['fire-'+(((now/90+o.z*7)|0)%6)]||HD['fire-0'];
        if(ct)g2.drawImage(ct,g0.x-1.4*m,g0.y-0.35*m,2.8*m,1.4*m*0.5);
        const fs=2.9*m;g2.drawImage(fi,g0.x-fs/2,g0.y-fs*(1-20/384),fs,fs);
        const bm=bt<4&&HD['boom-'+bt];if(bm){const bs=3.4*m;g2.drawImage(bm,g0.x-bs/2,g0.y-bs*0.67,bs,bs);}
        return;}
      const f=now/90+o.z;shadowAt(X,z,1.6,cam,0.6,'40,10,10');
      g2.globalCompositeOperation='lighter';
      for(let i=0;i<7;i++){const fx=g0.x+Math.sin(i*1.7+f*0.3)*0.55*g0.s,h=(0.9+0.5*Math.abs(Math.sin(f*0.7+i)))*g0.s,w=0.28*g0.s;
        const gr=g2.createLinearGradient(0,g0.y,0,g0.y-h);gr.addColorStop(0,'rgba(255,159,28,.9)');gr.addColorStop(0.5,'rgba(255,42,109,.6)');gr.addColorStop(1,'rgba(255,42,109,0)');
        g2.fillStyle=gr;g2.beginPath();g2.moveTo(fx-w,g0.y);g2.quadraticCurveTo(fx-w*0.6,g0.y-h*0.5,fx,g0.y-h);g2.quadraticCurveTo(fx+w*0.6,g0.y-h*0.5,fx+w,g0.y);g2.closePath();g2.fill();}
      g2.globalCompositeOperation='source-over';return;
    }
    if(o.k==='car'){
      const moving=!o.hit&&z<o.z+C.CAR_PARK-0.3,bob=Math.sin(now/160+o.z)*0.06,lit=moving&&Math.floor(now/200)%2;
      shadowAt(X,z,1.7,cam,0.4,'255,42,109');
      const r=put('hover',[o.c%3,lit?1:0],{x:p.x,y:p.y-(0.12+bob)*p.s,s:p.s});
      // headlight beams on the road in front of it
      if(moving&&r){const n=proj(X,0,z-3,cam);if(n){const gr=g2.createLinearGradient(0,p.y,0,n.y);gr.addColorStop(0,'rgba(255,244,184,.3)');gr.addColorStop(1,'rgba(255,244,184,0)');
        g2.globalCompositeOperation='lighter';g2.fillStyle=gr;g2.beginPath();g2.moveTo(p.x-r.w*0.4,r.y+r.h*0.55);g2.lineTo(p.x+r.w*0.4,r.y+r.h*0.55);g2.lineTo(n.x+r.w*0.9,n.y);g2.lineTo(n.x-r.w*0.9,n.y);g2.fill();g2.globalCompositeOperation='source-over';}}
      return;
    }
    if(o.k==='drop'){
      const y=E.dropY(o,s.z),k=1-y/C.DROP_H;
      // the shadow shows where it will land (darker as it comes down), with a warning ring
      shadowAt(X,z,1.2+0.6*k,cam,0.15+0.4*k);
      if(k<1){const g0=proj(X,0,z,cam);if(g0){g2.strokeStyle=rgba('#ff2a6d',0.5+0.4*Math.sin(now/80));g2.lineWidth=Math.max(1,0.06*g0.s);g2.beginPath();g2.ellipse(g0.x,g0.y,0.8*g0.s,0.22*g0.s,0,0,TAU);g2.stroke();}}
      if(s.z<o.z-C.DROP_SEE-6)return;   // still up in the sky
      const q=proj(X,y,z,cam);if(!q)return;
      put('pod',[],q);return;
    }
    shadowAt(X,z,o.k==='block'?1.5:1.8,cam,0.35);
    put(o.k==='block'?'cube':o.k==='low'?'laserLow':'laserHigh',[],p);
  }
  const now0=()=>performance.now();
  let droneX=0;
  /* the road falls away (2026-12-30, the user: "too fake"): far off the lane only cracks and glows; about 40 m ahead the
     slab breaks and drops, leaving a pit you can see into (side walls, back wall, a red glow far down) */
  function drawHoles(cam,now){
    const R=C.ROAD,D=3.5,s=run.s;
    for(const o of run.T.holes){
      if(o.gone)continue;const z0=Math.max(o.z,cam.z+0.6),z1=o.z+o.len;if(z1<=z0||z0-cam.z>110)continue;
      const X=E.laneX(o.lane)*R,P=(x,y,z)=>proj(X+x,y,z,cam),a=P(-1,0,z0),b=P(1,0,z0),c=P(1,0,z1),d=P(-1,0,z1);if(!a||!b||!c||!d)continue;
      const al=Math.max(0,Math.min(1,(110-(z0-cam.z))/25)),drop=Math.max(0,Math.min(1,(40-(o.z-s.z))/12));   // 0 whole … 1 fallen
      const quad=()=>{g2.beginPath();g2.moveTo(a.x,a.y);g2.lineTo(b.x,b.y);g2.lineTo(c.x,c.y);g2.lineTo(d.x,d.y);g2.closePath();};
      const face=(pts,col)=>{const q=pts.map(v=>P(...v)).filter(Boolean);if(q.length<3)return;g2.beginPath();g2.moveTo(q[0].x,q[0].y);for(const v of q)g2.lineTo(v.x,v.y);g2.closePath();g2.fillStyle=col;g2.fill();};
      g2.globalAlpha=al;
      if(drop>0){
        g2.save();quad();g2.clip();
        const bot=P(0,-D,z1),gr=g2.createLinearGradient(0,c.y,0,a.y);gr.addColorStop(0,'#2a0718');gr.addColorStop(1,'#05010f');g2.fillStyle=gr;g2.fillRect(0,Math.min(c.y,d.y)-2,W,a.y-Math.min(c.y,d.y)+4);
        if(bot)glowDot(bot.x,bot.y,1.6*bot.s,'#ff2a6d',0.55);   // something hot far down
        if(cam.x>X-1)face([[-1,0,z0],[-1,0,z1],[-1,-D,z1],[-1,-D,z0]],'#1d0a33');   // walls you can see from where you are
        if(cam.x<X+1)face([[1,0,z0],[1,0,z1],[1,-D,z1],[1,-D,z0]],'#1d0a33');
        face([[-1,0,z1],[1,0,z1],[1,-D,z1],[-1,-D,z1]],'#2b1247');
        g2.restore();
        // the slab, breaking up and falling into the pit
        if(drop<1){const y=-drop*drop*D*1.2;g2.globalAlpha=al*(1-drop);
          for(let i=0;i<4;i++){const zz=o.z+i*o.len/4,tilt=(i%2?1:-1)*drop*0.35;face([[-0.95,y+tilt,zz+0.1],[0.95,y-tilt,zz+0.1],[0.95,y-tilt*0.5,zz+o.len/4-0.1],[-0.95,y+tilt*0.5,zz+o.len/4-0.1]],'#1a0b2e');}
          g2.globalAlpha=al;}
      }
      // jagged glowing edges (cracks before it breaks)
      const m=Math.min(a.s,c.s),pulse=0.6+0.4*Math.sin(now/90),jag=(p0,p1,n,seed)=>{g2.moveTo(p0.x,p0.y);for(let i=1;i<n;i++){const t=i/n,j=(((seed*7+i*13)%5)/5-0.4)*0.25;g2.lineTo(p0.x+(p1.x-p0.x)*t,p0.y+(p1.y-p0.y)*t+j*m);}g2.lineTo(p1.x,p1.y);};
      g2.globalCompositeOperation='lighter';g2.strokeStyle=rgba('#ff2a6d',(drop>0?0.9:0.55)*pulse);g2.lineWidth=Math.max(1.2,Math.min(4*U,0.08*m));
      g2.beginPath();if(o.z>=cam.z+0.6)jag(a,b,7,o.z);g2.moveTo(b.x,b.y);jag(b,c,9,o.z+1);jag(c,d,7,o.z+2);jag(d,a,9,o.z+3);g2.stroke();
      if(drop>0&&drop<1){g2.fillStyle=rgba('#ff6ec7',0.8);for(let i=0;i<8;i++){const x=a.x+(b.x-a.x)*((i*0.37+o.z)%1),y=a.y+(c.y-a.y)*((i*0.23)%1)+drop*drop*30*U;g2.fillRect(x,y,2*U,2*U);}}
      g2.globalCompositeOperation='source-over';g2.globalAlpha=1;
    }
  }
  /* a laser beam across the whole road: low (jump) or high (slide); flickers as a warning until you are close */
  function drawBeam(o,z,cam,now){
    const R=C.ROAD,Y=o.k==='low'?0.5:1.35,l=proj(-R-0.3,Y,z,cam),r=proj(R+0.3,Y,z,cam),lg=proj(-R-0.3,0,z,cam),rg=proj(R+0.3,0,z,cam);if(!l||!r||!lg||!rg)return;
    const col=o.k==='low'?'#ff2a6d':'#f9c80e',near=z-run.s.z<18,on=near||Math.floor(now/110)%3!==0;
    for(const [t,g] of [[l,lg],[r,rg]])glowBar(t.x,t.y-0.3*t.s,g.y,0.12*t.s,'#7b2ff7');
    if(!on)return;
    const th=Math.max(1.5,(near?0.16:0.09)*l.s);g2.globalCompositeOperation='lighter';
    g2.fillStyle=rgba(col,near?0.35:0.18);g2.fillRect(l.x,l.y-th*2,r.x-l.x,th*4);g2.fillStyle=col;g2.fillRect(l.x,l.y-th/2,r.x-l.x,th);
    g2.fillStyle='rgba(255,255,255,.85)';g2.fillRect(l.x,l.y-th/6,r.x-l.x,th/3);g2.globalCompositeOperation='source-over';
    if(near&&!o.zap){o.zap=true;S.play('beam');}
  }
  function drawArch(z,cam,now){
    const R=C.ROAD+0.7,pts=[];for(let i=0;i<=16;i++){const a=Math.PI*i/16,p=proj(Math.cos(a)*R,Math.sin(a)*4.6,z,cam);if(!p)return;pts.push(p);}
    fade(z-cam.z,()=>{g2.save();g2.lineCap='round';const col=rainbow(z*7+now/8);g2.shadowColor=col;g2.shadowBlur=10*U;g2.strokeStyle=col;g2.lineWidth=Math.max(1.5,0.16*pts[8].s);
      g2.beginPath();pts.forEach((p,i)=>i?g2.lineTo(p.x,p.y):g2.moveTo(p.x,p.y));g2.stroke();g2.shadowBlur=0;g2.strokeStyle='rgba(255,255,255,.75)';g2.lineWidth*=0.35;g2.stroke();g2.restore();});
  }
  /* screen effects: fever rainbow edges, slow motion tint, the shock wave ring, an event's red edges */
  function drawFx(ms,now,s,cam){
    if(s.fever||feverFx>0){feverFx=Math.max(0,feverFx-ms);const a=s.fever?0.55:feverFx/1400;const w=Math.max(10,W*0.06);
      for(const [x,y,ww,hh,x1,y1] of [[0,0,w,H,w,0],[W-w,0,w,H,W-w,0],[0,0,W,w,0,w],[0,H-w,W,w,0,H-w]]){
        const gr=g2.createLinearGradient(x===W-w?W:x,y===H-w?H:y,x1,y1);gr.addColorStop(0,rgba(rainbow(now/5+x+y),a));gr.addColorStop(1,rgba(rainbow(now/5+x+y),0));g2.fillStyle=gr;g2.fillRect(x,y,ww,hh);}}
    if(s.slowmo>0){const a=Math.min(1,s.slowmo/400,(C.ITEM_MS.slow-s.slowmo)/300);g2.fillStyle=`rgba(57,255,20,${0.07*a})`;g2.fillRect(0,0,W,H);
      const v=g2.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,Math.max(W,H)*0.75);v.addColorStop(0,'rgba(5,40,30,0)');v.addColorStop(1,`rgba(5,40,30,${0.55*a})`);g2.fillStyle=v;g2.fillRect(0,0,W,H);}
    if(waveFx>0){waveFx-=ms;const k=1-Math.max(0,waveFx)/900,g0=proj(s.x*C.ROAD,0,s.z+k*30,cam);
      if(g0){g2.globalCompositeOperation='lighter';g2.strokeStyle=rgba('#b967ff',1-k);g2.lineWidth=(10-8*k)*U;g2.beginPath();g2.ellipse(g0.x,g0.y,(0.3+k)*W*0.9,(0.3+k)*W*0.2,0,0,TAU);g2.stroke();
        g2.strokeStyle=rgba('#05d9e8',0.8*(1-k));g2.lineWidth=(4-3*k)*U;g2.stroke();g2.globalCompositeOperation='source-over';}}
    if(s.ev&&s.ev!=='tunnel'&&s.ph==='run'){const a=0.18+0.1*Math.sin(now/150),w=Math.max(8,W*0.04);
      for(const [x,ww] of [[0,w],[W-w,w]]){const gr=g2.createLinearGradient(x?W:0,0,x?W-w:w,0);gr.addColorStop(0,`rgba(255,42,109,${a})`);gr.addColorStop(1,'rgba(255,42,109,0)');g2.fillStyle=gr;g2.fillRect(x,0,ww,H);}}
  }
  function drawMe(cam,now){
    const s=run.s,sk=s.sink>0?1-s.sink/C.SINK_MS:0,X=(sk?s.fallX:s.x)*C.ROAD,sinkY=-sk*sk*3,p=proj(X,s.y+sinkY,s.z,cam),g0=proj(X,0,s.z,cam);if(!p||!g0)return;
    // a ring left on the road where you took off
    const jr=(now-jumpAt)/450;if(jr<1){const q=proj(jumpX,0,jumpZ,cam);if(q){g2.globalCompositeOperation='lighter';g2.strokeStyle=rgba('#05d9e8',0.8*(1-jr));g2.lineWidth=Math.max(1,3*U*(1-jr));
      g2.beginPath();g2.ellipse(q.x,q.y,(0.4+1.1*jr)*q.s,(0.4+1.1*jr)*q.s*0.3,0,0,TAU);g2.stroke();g2.globalCompositeOperation='source-over';}}
    let hole=null;if(sk){for(const o of run.T.holes)if(!o.gone&&s.z>=o.z-0.5&&s.z<=o.z+o.len+6&&Math.abs(s.fallX-E.laneX(o.lane))<0.4){hole=o;break;}}
    const big=s.giant>0?1+0.8*Math.min(1,s.giant/300,(C.ITEM_MS.giant-s.giant)/300):1;p.s*=big;
    // shadow and a soft neon glow on the road
    const sw=0.9*g0.s*big*(1-Math.min(0.6,s.y/3));
    if(s.fever){for(let i=3;i>=1;i--){const q=proj(X,s.y,s.z-i*0.9,cam);if(!q)continue;g2.globalAlpha=0.22;g2.globalCompositeOperation='lighter';
      A.runner(g2,wallet?.skin||0,{x:q.x,y:q.y,k:q.s,pose:'run',ph:s.z*1.9-i,lean:0,t:now});g2.globalAlpha=1;g2.globalCompositeOperation='source-over';}
      glowDot(g0.x,g0.y-0.9*g0.s,1.6*g0.s,rainbow(now/4),0.35);}
    if(s.giant>0)glowDot(g0.x,g0.y-1.2*g0.s*big,1.3*g0.s*big,'#ff6ec7',0.3);
    if(!sk){glowDot(g0.x,g0.y,sw*1.2,'#05d9e8',0.22);ellShadow(g0.x,g0.y,sw*0.55,'rgba(13,2,33,.6)');}
    if(s.hit>0&&!sk&&Math.floor(now/80)%2)return;
    const pose=s.crush>0?'flat':s.slide>0?'slide':s.y>0.05||s.fly>0?(s.vy<0&&!s.fly?'fall':'jump'):'run';
    const ph=s.v<0.5?0:s.z*1.9,ln=s.ph==='run'?Math.max(-1,Math.min(1,lean/3)):0;
    const skin=wallet?.skin||0,o={x:p.x,y:p.y,k:p.s,pose,ph,lean:ln,t:now};
    loadRunner(skin);
    // squash and stretch so a jump and a slide read at a glance (the slide picture alone looked like running)
    const lk=(now-landAt)/160,[sx,sy]=pose==='slide'?[1.12,0.75]:pose==='jump'?[0.9,1.12]:lk<1&&s.y<0.05?[1+0.18*(1-lk),1-0.16*(1-lk)]:[1,1];
    if(pose==='slide'){g2.globalCompositeOperation='lighter';g2.lineCap='round';
      for(let i=0;i<7;i++){const a=(i*0.37+now/70)%1,side=i%2?1:-1,y=p.y-(0.1+0.5*((i*0.29)%1))*p.s,x=p.x+side*(0.45+0.2*a)*p.s;
        g2.strokeStyle=rgba(i%3?'#05d9e8':'#ffffff',0.7*(1-a));g2.lineWidth=Math.max(1,0.04*p.s);g2.beginPath();g2.moveTo(x,y);g2.lineTo(x+side*(0.5+0.8*a)*p.s,y+0.15*p.s);g2.stroke();}
      g2.globalCompositeOperation='source-over';if(Math.random()<0.5)burst(s.z+0.1,X,0.02,'#f9c80e',1,0.4);}
    g2.save();if(hole){const q=proj(X,0,Math.max(hole.z,cam.z+0.6),cam);if(q){g2.beginPath();g2.rect(0,0,W,q.y);g2.clip();}}
    g2.translate(p.x,p.y);g2.scale(sx,sy);g2.translate(-p.x,-p.y);
    if(s.boost>0||s.fly>0){const q=proj(X,s.y,s.z-0.7,cam);if(q){g2.globalAlpha=0.3;A.runner(g2,skin,{...o,x:q.x,y:q.y,k:q.s});g2.globalAlpha=1;}}
    if(s.fly>0){ // rocket pack flames
      const f=proj(X,s.y+0.9,s.z+0.05,cam);if(f){const fl=0.7+Math.random()*0.5;
        for(const i of [-1,1]){const fx=f.x+i*0.1*f.s,gr=g2.createLinearGradient(0,f.y,0,f.y+0.9*f.s*fl);gr.addColorStop(0,'#ffffff');gr.addColorStop(0.3,'#f9c80e');gr.addColorStop(1,'rgba(255,42,109,0)');
          g2.fillStyle=gr;g2.beginPath();g2.moveTo(fx-0.08*f.s,f.y);g2.lineTo(fx+0.08*f.s,f.y);g2.lineTo(fx,f.y+0.9*f.s*fl);g2.closePath();g2.fill();}}}
    A.runner(g2,skin,o);
    g2.restore();
    if(s.fly>0){const q=proj(X,s.y+1.15,s.z+0.04,cam);if(q){for(const i of [-1,1]){g2.fillStyle=A.lin(g2,q.x+i*0.1*q.s-0.07*q.s,0,q.x+i*0.1*q.s+0.07*q.s,0,['#ffffff','#c9d1e6']);g2.beginPath();A.rr(g2,q.x+i*0.1*q.s-0.075*q.s,q.y-0.22*q.s,0.15*q.s,0.42*q.s,0.06*q.s);g2.fill();g2.strokeStyle=A.INK;g2.lineWidth=0.03*q.s;g2.stroke();
      g2.fillStyle='#ff2a6d';g2.fillRect(q.x+i*0.1*q.s-0.075*q.s,q.y-0.22*q.s,0.15*q.s,0.08*q.s);}}}
    if(s.shield){const c=proj(X,s.y+0.95,s.z,cam);if(c){const rx=0.75*c.s,ry=1.1*c.s,a=0.75+0.25*Math.sin(now/150);
      const gr=g2.createRadialGradient(c.x,c.y,rx*0.5,c.x,c.y,ry);gr.addColorStop(0,'rgba(5,217,232,0)');gr.addColorStop(0.85,`rgba(5,217,232,${0.18*a})`);gr.addColorStop(1,`rgba(209,247,255,${0.5*a})`);
      g2.fillStyle=gr;g2.beginPath();g2.ellipse(c.x,c.y,rx,ry,0,0,TAU);g2.fill();g2.strokeStyle=`rgba(5,217,232,${0.8*a})`;g2.lineWidth=Math.max(1,0.04*c.s);g2.stroke();
      g2.fillStyle='rgba(255,255,255,.7)';g2.beginPath();g2.ellipse(c.x-rx*0.45,c.y-ry*0.5,rx*0.12,ry*0.07,-0.6,0,TAU);g2.fill();}}
    if(s.mag>0&&s.ph==='run'){const c=proj(X,s.y+2.35,s.z,cam);if(c)put('power',['magnet'],c,0.55,0.5);}
    if(s.crush>0||s.hit>0){ // stars around the head
      const c=proj(X,s.y+(s.crush>0?0.9:1.95),s.z,cam);if(c){g2.fillStyle='#f9c80e';for(let i=0;i<3;i++){const a=now/180+i*2.1,x=c.x+Math.cos(a)*0.55*c.s,y=c.y+Math.sin(a)*0.18*c.s,r=0.09*c.s;
        g2.beginPath();for(let j=0;j<10;j++){const rr=j%2?r*0.45:r,b=j/10*TAU-Math.PI/2;g2.lineTo(x+Math.cos(b)*rr,y+Math.sin(b)*rr);}g2.closePath();g2.fill();}}
    }
  }
  /* The boulder rolls behind you, at the bottom of the screen: the closer it is, the more of it you see. */
  function drawBoulder(ms,now){
    const s=run.s;if(s.ph==='end')return;
    bdShow+=(s.bd-bdShow)*Math.min(1,ms/1000*(s.crush>0?1.5:4));
    let close=Math.max(0,Math.min(1,1-bdShow/C.BD_MAX));
    if(crushAnim>0){crushAnim-=ms;const k=crushAnim/1200;close=Math.max(close,k>0.6?1:k/0.6);}   // rolls right over you, then back
    const atGate=s.ph!=='run';
    const size=W*(0.46+0.5*close),show=size*(0.1+0.75*close*close)*(1-zoom*0.6);
    const rolling=!atGate||crushAnim>0,angry=s.angry||s.rage>0;
    if(rolling)bRot+=ms/1000*(3+4*close);
    const x=W/2+(rolling?Math.sin(now/90)*close*2*U:0),y=H-show+(rolling?Math.abs(Math.sin(now/110))*2*U:0);
    // a pink glow on the road ahead of it, stronger when close (and when it is angry after a wrong answer)
    const glow=Math.min(0.6,0.15+close*0.45+(angry?0.15:0))*(0.75+0.25*Math.sin(now/120));
    const gr=g2.createLinearGradient(0,y-size*0.25,0,H);gr.addColorStop(0,'rgba(255,42,109,0)');gr.addColorStop(1,`rgba(255,42,109,${glow})`);g2.fillStyle=gr;g2.fillRect(0,y-size*0.25,W,H-y+size*0.25);
    boulderAt(x,y+size/2,size/2,bRot,now,angry);
    // sparks kicked up at its sides
    if(rolling&&close>0.2){g2.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const sd=i%2?1:-1;g2.fillStyle=Math.random()<.5?'#ff2a6d':'#f9c80e';g2.beginPath();g2.arc(W/2+sd*size*(0.42+Math.random()*0.12),H-show*0.4*Math.random(),(1+Math.random()*1.5)*U,0,TAU);g2.fill();}g2.globalCompositeOperation='source-over';}
    S.rumble(rolling&&!paused?0.15+0.85*close*close:0);
    if(!atGate&&close>0.72){const a=0.18*(0.5+0.5*Math.sin(now/120));const v=g2.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.75);v.addColorStop(0,'rgba(255,42,109,0)');v.addColorStop(1,`rgba(255,42,109,${a*2.5})`);g2.fillStyle=v;g2.fillRect(0,0,W,H);}
  }
  function tickParts(ms){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=ms;if(p.life<=0){parts.splice(i,1);continue;}if(p.coin)continue;const t=ms/1000;p.z+=p.vz*t;p.x+=p.vx*t;p.vy-=14*t;p.y=Math.max(0,p.y+p.vy*t);}}

  /* ---------------- input: swipes, taps on doors, keys ---------------- */
  let touch=null;
  stage.addEventListener('pointerdown',e=>{if(mode!=='play'||paused)return;touch={x:e.clientX,y:e.clientY,id:e.pointerId,used:false,t:performance.now(),mouse:e.pointerType==='mouse'};});
  stage.addEventListener('pointermove',e=>{
    if(!touch||touch.used||e.pointerId!==touch.id)return;
    // a mouse only swipes on a long, quick drag (a small wobble while clicking a door is not a swipe)
    const dx=e.clientX-touch.x,dy=e.clientY-touch.y,th=touch.mouse?90:Math.max(22,innerWidth*0.05);
    if(touch.mouse&&performance.now()-touch.t>450)return;
    if(Math.abs(dx)<th&&Math.abs(dy)<th)return;
    touch.used=true;
    if(Math.abs(dx)>Math.abs(dy))act(dx<0?'left':'right');else act(dy<0?'up':'down');
  });
  const endTouch=e=>{
    if(!touch||e.pointerId!==touch.id)return;
    const t=touch;touch=null;if(t.used)return;
    // a tap on a door picks it (going in is only ↑ / Space / the GO button)
    if(run&&run.s.ph==='choose'){
      const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const d=doorRects.find(d=>x>=d.x-6&&x<=d.x+d.w+6&&y>=d.y-30&&y<=d.y+d.h+10);
      if(d)act('door',d.i);
    }
  };
  stage.addEventListener('pointerup',endTouch);stage.addEventListener('pointercancel',()=>{touch=null;});
  addEventListener('keydown',e=>{
    if(mode!=='play'||paused||e.target.tagName==='INPUT')return;
    if(e.repeat){if(/^Arrow| /.test(e.key))e.preventDefault();return;}   // holding a key counts once
    let k={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'up',w:'up',W:'up',' ':'up',ArrowDown:'down',s:'down',S:'down',Enter:'go',e:'item',E:'item',q:'item',Q:'item',Shift:'item'}[e.key];
    if(k==='go'&&run&&run.s.ph==='run')k='item';
    if(k){e.preventDefault();act(k);}
  });
  function act(k,arg){if(!run||paused)return;run.input(k,arg);}
  $('#goBtn').onclick=()=>act('go');
  $('#item').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();act('item');});
  $('#goL').onclick=()=>act('left');$('#goR').onclick=()=>act('right');

  /* ---------------- loop ---------------- */
  let last=performance.now();
  function frame(now){
    const ms=Math.min(50,now-last);last=now;
    if(mode==='play'&&run&&!paused){run.tick(ms);const vx=(run.s.x-lastX)/Math.max(1,ms)*1000;lastX=run.s.x;lean+=(vx-lean)*0.5;onEvents();tickParts(ms);hud();}
    else S.rumble(0);
    if(quiz)draw(ms);
    requestAnimationFrame(frame);
  }

  /* ---------------- screens ---------------- */
  const coinIcon=()=>`<i class="coin-ic"></i>`;
  /* the runner on the title and shop screens (drawn in code, smooth) */
  function previewCanvas(skin,big){const c=document.createElement('canvas'),w=big?128:64,h=big?192:96,d=Math.min(2,devicePixelRatio||1);
    c.className='pv'+(big?' big':'');c.width=w*d;c.height=h*d;c.style.width=w+'px';c.style.height=h+'px';c.dataset.skin=skin;return c;}
  function powerIcon(k,size){const c=document.createElement('canvas'),d=Math.min(2,devicePixelRatio||1);c.width=c.height=size*d;c.style.width=c.style.height=size+'px';
    const g=c.getContext('2d'),u=size*d/0.95;g.scale(u,u);A.P.power(g,u,k);return c;}
  let pvTimer=null;
  function animatePreviews(){
    clearInterval(pvTimer);const t0=performance.now();
    const previews=Array.from(ui.querySelectorAll('canvas.pv'),c=>({c,ctx:c.getContext('2d'),skin:+c.dataset.skin}));
    const paint=()=>{
      const t=performance.now()-t0,height=ui.clientHeight;
      for(const {c,ctx,skin} of previews){
        const bounds=c.getBoundingClientRect();
        if(bounds.bottom<=0||bounds.top>=height)continue;
        if(!loadRunner(skin))continue;
        ctx.clearRect(0,0,c.width,c.height);
        A.runner(ctx,skin,{x:c.width/2,y:c.height*0.97,k:c.height/2.15,pose:'run',ph:t/1000*9,t});
      }
    };
    paint();pvTimer=setInterval(paint,40);
  }
  function soundBtn(){const m=S.mode;return `<button class="icon-btn" id="snd" data-quiet title="声音 Sound">${['♪','🔈','🔇'][m]}</button>`;}
  function bindSound(){const b=$('#snd');if(b)b.onclick=()=>{S.init();S.setMode((S.mode+1)%3);b.textContent=['♪','🔈','🔇'][S.mode];$('#hSnd')&&($('#hSnd').textContent=['♪','🔈','🔇'][S.mode]);};}
  function title(){
    mode='title';showHud(false);document.body.classList.remove('playing');
    const n=quiz.questions.length;
    const how=hard?`<p class="tag practice">挑战模式 · 功课已经交了 · 心用完就从头来</p>`:startStep>0?`<p class="tag">从第 ${startStep+1} 题继续 · 跑完就交功课</p>`:`<p class="tag">跑完 ${n} 道门就交功课 · Finish to hand in</p>`;
    ui.innerHTML=`<div class="screen title-screen">
      <div class="topbar">${DEMO?'<span></span>':'<a class="link" href="../quiz.html#hw">← 我的练习</a>'}<span class="wallet">${coinIcon()}<b>${wallet.coins}</b></span>${soundBtn()}</div>
      <h1 class="logo"><span>霓虹冲刺</span><small>NEON DASH</small></h1>
      <p class="qt">${esc(quiz.title)}</p>${how}
      <div class="hero"><div class="pv-wrap" id="pvMe"></div><div class="best">挑战纪录 Best<b>${coinIcon()}${bestBefore}</b><span class="hearts-row">♥♥♥</span></div></div>
      <button class="pbtn big" id="startBtn">开始 START</button>
      <button class="pbtn alt" id="shopBtn">换角色 · 商店 Skins</button>
      <div class="how"><div><b>← →</b>换跑道 · 选门</div><div><b>↑</b>跳 · 冲进门</div><div><b>↓</b>滑过横杆</div></div>
      <p class="sub new-how">🎁 神秘箱：拿到先存着，危险时${DESK?'按 E':'按右下角按钮'}用<br>⚡ 每两道门有突发事件 · 🌈 连对 3 题 = 狂热模式</p>
      <p class="sub">撞到东西或答错，滚石就会追上来 · 被追上扣 1 颗心 · 连对 5 题回 1 颗心<br>${hard?'3 颗心用完 = 从头再来':'3 颗心用完 = GAME OVER，金币没了，但答对的题还在'}</p>
      ${runCloud||DEMO?'':'<p class="note">金币先存在这部手机 · Coins are saved on this phone for now</p>'}
    </div>`;
    $('#pvMe').appendChild(previewCanvas(wallet.skin,true));animatePreviews();bindSound();
    $('#startBtn').onclick=()=>{S.init();S.play('tap');clearInterval(pvTimer);beginRun();};
    $('#shopBtn').onclick=()=>{S.init();S.play('tap');shop(title);};
  }
  function shop(back){
    mode='shop';
    const draw=()=>{
      ui.innerHTML=`<div class="screen shop">
        <div class="topbar"><button class="link" id="shopBack">← 返回 Back</button><span class="wallet">${coinIcon()}<b>${wallet.coins}</b></span><span></span></div>
        <h2>换角色 Skins</h2><p class="sub">跑一次就有金币，越快越准越多 · Earn coins by running</p>
        <div class="skins">${A.SKINS.map(k=>{const own=wallet.skins.includes(k.id),on=wallet.skin===k.id;
          return `<button class="skin ${on?'on':''} ${own?'own':''}" data-id="${k.id}"><span class="pvslot" data-skin="${k.id}"></span><b>${esc(k.name)}</b><small>${esc(k.en)}</small>
            <em>${on?'使用中 ✓':own?'换上 Wear':`${coinIcon()}${k.price}`}</em></button>`;}).join('')}</div>
        <p class="msg" id="shopMsg"></p></div>`;
      document.querySelectorAll('.pvslot').forEach(s=>s.appendChild(previewCanvas(+s.dataset.skin)));animatePreviews();
      $('#shopBack').onclick=()=>{clearInterval(pvTimer);S.play('tap');back();};
      document.querySelectorAll('.skin').forEach(b=>b.onclick=async()=>{
        const id=+b.dataset.id,k=A.SKINS[id],own=wallet.skins.includes(id);
        if(wallet.skin===id)return;
        if(!own&&wallet.coins<k.price){S.play('wrong');$('#shopMsg').textContent=`还差 ${k.price-wallet.coins} 个金币 · Need ${k.price-wallet.coins} more coins`;$('#shopMsg').className='msg no';return;}
        if(!own&&b.dataset.sure!=='1'){document.querySelectorAll('.skin').forEach(x=>{delete x.dataset.sure;x.classList.remove('sure');});b.dataset.sure='1';b.classList.add('sure');b.querySelector('em').textContent=`再按一次买 Buy ${k.price}`;S.play('tap');return;}
        try{wallet=await api.buy(id);S.play(own?'tap':'buy');draw();}catch{S.play('wrong');$('#shopMsg').textContent='买不到，请再试 · Try again';$('#shopMsg').className='msg no';}
      });
    };
    draw();
  }
  async function onFinish(sum){
    mode='end';S.music('off');S.play('finish');showHud(false);showGo(false);hideBoard();
    document.body.classList.remove('playing');
    // the race against my last run of the same length, while the coins are being saved
    const key='last-'+(QUIZ||'demo'),was=local.get(key,null),old=was&&was.gates===sum.gates?was:null;local.set(key,{coins:sum.coins,gates:sum.gates,skin:wallet.skin});
    loadRunner(wallet.skin);if(old)loadRunner(old.skin);clearInterval(pvTimer);
    let isNew=hard&&sum.coins>bestBefore&&sum.coins>0;
    ui.innerHTML=`<div class="screen end"><canvas id="race" aria-label="到终点了"></canvas><div id="endBoards"><p class="sub">正在存 Saving…</p></div></div>`;ui.scrollTop=0;
    const raced=new Promise(done=>window.RunResults.race($('#race'),{coins:sum.coins,skin:wallet.skin,old,isNew:()=>isNew,runner:A.runner,play:n=>S.play(n),done}));
    let res=null,board=null;
    try{res=await api.finish(sum.coins,hard);}catch{res=null;}
    if(res)wallet.coins=res.coins??wallet.coins;
    isNew=hard&&res&&sum.coins>(res.before??bestBefore)&&sum.coins>0;
    if(hard)bestBefore=Math.max(bestBefore,sum.coins);
    board=await api.board();
    const canAgain=replay||(!DEMO?await api.canReplay():true);
    await raced;if(mode!=='end'||!$('#endBoards'))return;
    const [ico,say]=window.RunResults.best(sum),todo=[...wrongAt].sort((a,b)=>a-b).slice(0,3).map(i=>quiz.questions[i]).filter(Boolean);
    $('#endBoards').innerHTML=`<div class="sign lap"><div><small>金币 Coins</small><b>${coinIcon()}${sum.coins}</b></div><div><small>第一次就答对</small><b>${sum.first}<i>/${sum.gates}</i></b></div></div>
      <p class="hand ${replay||DEMO?'practice':''}">${DEMO?'这是示范，不会记录 · Demo only':replay?'挑战模式：功课不变 · Challenge run':'✓ 功课已经交给老师了 · Homework handed in'}</p>
      <div class="sign star"><i>${ico}</i><div><small>你最厉害的</small><b>${say}</b></div></div>
      <div class="sign todo"><h3>${todo.length?'再练这几题 Practise again':'要再练的题'}</h3>${todo.length?`<ul>${todo.map(q=>`<li>${esc(q.text)}</li>`).join('')}</ul>`:'<b>没有，全部第一次就答对了！</b>'}</div>
      ${board?.top?.length?`<div class="sign tower"><h3>排行榜 · ${esc(quiz.title)}</h3><ol>${board.top.map((r,i)=>`<li class="r${i+1} ${r.me?'me':''}"><span>${i+1}</span><b>${esc(r.name)}</b><em>${coinIcon()}${r.best}</em></li>`).join('')}</ol>${board.rank>board.top.length?`<p class="sub">你是第 ${board.rank} 名 · You are #${board.rank}</p>`:''}</div>`:''}
      ${canAgain?`<button class="pbtn big" id="again">${hard?'再挑战一次 Again':'挑战模式 Challenge'}</button><p class="sub">${hard?'追过刚才的自己！':'3 颗心用完就从头来，成绩上排行榜'}</p>`:''}
      <button class="pbtn alt" id="toShop">换角色 · 商店 Skins</button><p class="sub">${coinIcon()} 一共 ${wallet.coins} 个金币 · ${res?.local?'存在这部手机':res?'可以买角色':'这次没存到，请检查网络'}</p>
      ${DEMO?'':'<a class="pbtn ghost" href="../quiz.html#hw">回到我的练习 Back</a>'}`;
    const again=$('#again');if(again)again.onclick=()=>{S.play('tap');replay=!DEMO;hard=true;startStep=0;if(DEMO)demoProgress.step=0;beginRun();};
    $('#toShop').onclick=()=>{S.play('tap');shop(title);};
  }
  /* No hearts left. Homework run: the coins of this run are gone, go again from the last gate passed (answers kept).
     Challenge run: start over. */
  function gameOver(e){
    if(mode!=='play')return;
    mode='over';S.music('off');S.play('wrong');showGo(false);hideBoard();closeCard();
    const done=startStep+run.s.gi,n=quiz.questions.length;
    ui.innerHTML=`<div class="screen over"><h2 class="go-title">GAME OVER</h2>
      <p class="sub big-sub">${hard?'挑战失败！滚石追上了 3 次':'滚石追上了 3 次'}<br><small>The boulder caught you 3 times</small></p>
      <div class="big-coins lost">${coinIcon()}<b>${e.coins}</b></div>
      ${hard?`<p class="sub">这一局的金币没了 · 挑战模式要从头再来<br><small>Challenge: start again from the beginning</small></p>`
        :`<p class="sub">这一局的金币和连对没了 · Coins of this run are gone</p><p class="hand">✓ 已经答对的 ${done}/${n} 题还在，功课不会丢<br><small>Your ${done} right answers are kept</small></p>`}
      <button class="pbtn big" id="goOn">${hard?'再来一次 Try again':`继续 · 从第 ${Math.min(done+1,n)} 题出发`}</button>
      ${DEMO?'':'<a class="pbtn ghost" href="../quiz.html#hw">回到我的练习 Back</a>'}</div>`;
    $('#goOn').onclick=()=>{S.play('tap');
      if(hard){beginRun();return;}
      ui.innerHTML='';mode='play';run.revive();parts.length=0;bdShow=C.BD0;honked.clear();zoom=0;crushAnim=0;
      countdown(()=>{run.start();S.music('run');});};
  }
  function pauseGame(on){
    if(mode!=='play')return;paused=on;$('#pause').classList.toggle('hidden',!on);
    if(on)S.music('off');else S.music(run&&['stop','choose','dash','wait','bounce','booth'].includes(run.s.ph)?'think':'run');
  }
  $('#hPause').onclick=()=>pauseGame(true);
  $('#resume').onclick=()=>pauseGame(false);
  $('#quit').onclick=()=>{location.href=DEMO?location.pathname+'?demo':'../quiz.html#hw';};
  $('#hSnd').onclick=()=>{S.init();S.setMode((S.mode+1)%3);$('#hSnd').textContent=['♪','🔈','🔇'][S.mode];if(S.mode===0&&mode==='play'&&!paused)S.music(run.s.ph==='run'?'run':'think');};
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!paused)pauseGame(true);});

  function message(t,en,back=true){ui.innerHTML=`<div class="screen"><h1 class="logo"><span>霓虹冲刺</span><small>NEON DASH</small></h1><p class="sub big-sub">${t}<br><small>${en}</small></p>${back?'<a class="pbtn" href="../quiz.html#hw">回到我的练习 Back</a>':''}</div>`;}
  async function boot(){
    resize();addEventListener('resize',()=>{resize();});
    $('#hSnd').textContent=['♪','🔈','🔇'][S.mode];
    requestAnimationFrame(frame);
    if(!DEMO&&(!cfg.url||!cfg.key)){message('还没有设置云端','No cloud set up');return;}
    if(!DEMO&&!QUIZ){location.replace('../quiz.html');return;}
    if(!me){message('请先选你的名字','Choose your name first');return;}
    ui.innerHTML='<div class="screen"><p class="sub">载入中… Loading…</p></div>';
    try{quiz=await api.start();}catch(e){message('找不到这份练习，或者连不上网络','Practice not found, or no connection');return;}
    if(!quiz.questions?.length){message('这份练习没有题目','No questions');return;}
    if(quiz.run===false&&!DEMO){ui.innerHTML=`<div class="screen"><h1 class="logo"><span>霓虹冲刺</span><small>NEON DASH</small></h1><p class="sub big-sub">这份练习老师只开了普通作答<br><small>Your teacher wants this one answered the normal way.</small></p><a class="pbtn" href="../quiz.html#hw">去普通作答 Go</a></div>`;return;}
    theme=THEMES[qs.has('theme')?(+qs.get('theme')||0)%THEMES.length:E.hash(QUIZ||'demo')%THEMES.length];skyPic=null;   // ?theme=0/1/2 to look at a scenery
    replay=!!(quiz.done||quiz.step>=quiz.questions.length);hard=replay;startStep=replay?0:quiz.step||0;
    try{wallet=await api.wallet();}catch{wallet={coins:0,skins:[0,1],skin:0};}
    bestBefore=await api.best().catch(()=>0);
    if(replay&&!await api.canReplay()){message('这份已经完成了 🎉','Already done. Practice runs come soon.');return;}
    title();
  }
  window.__run={get run(){return run;},api,act,get quiz(){return quiz;},get doors(){return doorRects;}};
  boot();
})();
