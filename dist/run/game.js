/* 像素冲刺 PIXEL DASH: the student's page. Opened from 线上练习 (quiz.html) as run/?quiz=ID; run/?demo plays sample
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
      return rpc('lumi_quiz_answer',{p_quiz:QUIZ,p_student:me.id,p_answer:ans});
    },
    async canReplay(){
      if(DEMO)return true;
      try{await rpc('lumi_quiz_check',{p_quiz:QUIZ,p_student:me.id,p_step:0,p_answer:[]});return true;}catch{return false;}
    },
    async wallet(){
      if(runCloud){try{return await rpc('lumi_run_wallet',{p_student:me.id});}catch(e){if(e.missing)runCloud=false;else throw e;}}
      return local.get('wallet',{coins:0,earned:0,skins:[0,1],skin:0});
    },
    async finish(coins){
      if(runCloud){try{return await rpc('lumi_run_finish',{p_quiz:QUIZ,p_student:me.id,p_coins:coins});}catch(e){if(e.missing)runCloud=false;else throw e;}}
      const w=local.get('wallet',{coins:0,earned:0,skins:[0,1],skin:0}),best=local.get('best-'+(QUIZ||'demo'),0);
      w.coins+=coins;w.earned+=coins;local.set('wallet',w);
      const nb=Math.max(best,coins);local.set('best-'+(QUIZ||'demo'),nb);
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

  /* ---------------- pictures ---------------- */
  const pic={};
  /* Codex's pixel art (docs/pixel-dash-art.md) goes in img/ and is listed here when it arrives; until then (or if a file
     does not load) everything is drawn in code by art.js. Sheets are a row of frames. */
  // Codex's set (2026-12-05, design-samples/pixel-dash-2026-12-05): runner-N 12 frames of 32×48 (feet at 16,46), car-N 2 frames,
  // tire 4, boulder 4 (64×64), rocket-pack 2 (lines up with the runner frame).
  const ART_FILES=[...Array(10).keys()].map(i=>'runner-'+i).concat([...Array(5).keys()].flatMap(i=>['door-'+i,`door-${i}-off`]),
    ['wall','wall-top','gate','gate-arm','finish','crate','hurdle','bar','car-0','car-1','car-2','tire','falling','boulder',
     'pw-magnet','pw-shield','pw-rocket','pw-x2','rocket-pack','shield-bubble','sky-day','sky-sunset','sky-night','tree','cactus','lamp']);
  const ART={},VER=document.querySelector('meta[name="run-version"]')?.content||'';
  for(const n of ART_FILES){const im=new Image();im.onload=()=>{ART[n]=im;for(const k in pic)delete pic[k];if(n.startsWith('sky-'))skyPic=null;};im.src=`./img/${n}.png?v=${VER}`;}
  // draw frame i of a sheet whose frames are fw wide, wm metres wide, standing on p (anchor: the row of the feet)
  function sheetFrame(img,i,fw,p,wm,foot){const fh=img.height,w=Math.max(1,Math.round(wm*p.s)),h=Math.round(w*fh/fw);if(w>W*3)return null;
    g2.drawImage(img,i*fw,0,fw,fh,Math.round(p.x-w/2),Math.round(p.y-h*(foot??fh)/fh),w,h);return {w,h};}
  const FILE={crate:'crate',hurdle:'hurdle',bar:'bar',finish:'finish',wall:'wall',drop:'falling','deco-tree':'tree','deco-cactus':'cactus','deco-lamp':'lamp'};
  const fileFor=k=>FILE[k]||(/^door(\d)(x?)$/.test(k)?`door-${k[4]}${k[5]?'-off':''}`:/^pw-/.test(k)?k:null);
  const sprite=(k,make)=>pic[k]||(pic[k]=ART[fileFor(k)]||A.canvas(make()));
  const runnerPic=(skin,f)=>sprite(`r${skin}${f}`,()=>A.runner(skin,f));
  const RUN_FRAME={a:0,m:1,b:3,jump:6,fall:7,slide:8,L:9,R:10,flat:11};   // frame numbers in Codex's runner sheet
  const RW=1.35;   // a runner frame (32 px) is 1.35 m wide on the road
  const THEMES=[
    {name:'day',sky:['#2ce8f5','#5fcde4','#94e0ef','#c4f0f5'],far:'#3e8948',far2:'#265c42',ground:['#63c74d','#58b443'],road:['#5a6988','#536180'],line:'#ffffff',curb:['#e43b44','#ffffff'],deco:'tree',sun:'#fee761',clouds:true},
    {name:'sunset',sky:['#b55088','#e43b44','#f77622','#feae34'],far:'#68386c',far2:'#3e2731',ground:['#e4a672','#d4955f'],road:['#3a4466','#353e5e'],line:'#fee761',curb:['#feae34','#ffffff'],deco:'cactus',sun:'#fee761'},
    {name:'night',sky:['#0b0a14','#181425','#262b44','#3a4466'],far:'#262b44',far2:'#181425',ground:['#193c3e','#16353a'],road:['#262b44','#222740'],line:'#2ce8f5',curb:['#b55088','#2ce8f5'],deco:'lamp',stars:true,moon:'#ead4aa'},
  ];
  let theme=THEMES[0];

  /* ---------------- screen size ---------------- */
  let W=180,H=390,PX=2,HY0=117,F=140,CH0=6,skyPic=null,cssW=0,cssH=0;
  const CAMD=4.2;
  function resize(){
    const vw=innerWidth,vh=innerHeight;
    const colW=Math.min(vw,Math.round(vh*0.75));
    PX=Math.max(2,Math.round(colW/190));W=Math.ceil(colW/PX);H=Math.ceil(vh/PX);
    cv.width=W;cv.height=H;cv.style.width=W*PX+'px';cv.style.height=H*PX+'px';
    cssW=W*PX;cssH=H*PX;
    HY0=Math.round(H*0.30);F=W*0.78;CH0=(H*0.86-HY0)*CAMD/F;
    g2.imageSmoothingEnabled=false;
    skyPic=null;gcCache=null;
  }
  function makeSky(){
    const h=Math.round(H*0.62),c=document.createElement('canvas');c.width=W;c.height=h;const x=c.getContext('2d');
    const band=h/theme.sky.length;
    theme.sky.forEach((col,i)=>{x.fillStyle=col;x.fillRect(0,Math.floor(i*band),W,Math.ceil(band)+1);
      if(i){x.fillStyle=theme.sky[i-1];for(let px=0;px<W;px+=2)x.fillRect(px+(Math.floor(i*band)%2),Math.floor(i*band),1,1),x.fillRect(px,Math.floor(i*band)+2,1,1);}});
    const r=E.rng(7),sky=ART['sky-'+theme.name];
    if(sky){const t=document.createElement('canvas').getContext('2d');t.canvas.width=1;t.canvas.height=1;t.drawImage(sky,0,0,1,1,0,0,1,1);const d=t.getImageData(0,0,1,1).data;
      x.fillStyle=`rgb(${d[0]},${d[1]},${d[2]})`;x.fillRect(0,0,W,h);for(let px=0;px<W;px+=sky.width)x.drawImage(sky,px,h-sky.height);skyPic=c;return;}
    if(theme.stars){x.fillStyle='#ffffff';for(let i=0;i<60;i++)x.fillRect(Math.floor(r()*W),Math.floor(r()*h*0.75),1,1);}
    if(theme.sun){x.fillStyle=theme.sun;const sx=Math.round(W*0.72),sy=Math.round(h*0.55),sr=Math.round(W*0.09);for(let j=-sr;j<=sr;j++){const w=Math.round(Math.sqrt(sr*sr-j*j));x.fillRect(sx-w,sy+j,w*2,1);}}
    if(theme.moon){x.fillStyle=theme.moon;const sx=Math.round(W*0.24),sy=Math.round(h*0.3),sr=Math.round(W*0.05);for(let j=-sr;j<=sr;j++){const w=Math.round(Math.sqrt(sr*sr-j*j));x.fillRect(sx-w,sy+j,w*2,1);}x.fillStyle=theme.sky[1];x.fillRect(sx+2,sy-sr,sr,sr*2);}
    if(theme.clouds){x.fillStyle='#ffffff';for(let i=0;i<5;i++){const cx=Math.floor(r()*W),cy=Math.floor(h*0.15+r()*h*0.35),cw=10+Math.floor(r()*18);x.fillRect(cx,cy,cw,3);x.fillRect(cx+3,cy-2,cw-8,2);x.fillRect(cx+6,cy-4,Math.max(3,cw-16),2);}}
    // far hills / city
    const ridge=(col,base,amp,step,city)=>{x.fillStyle=col;let y=base;for(let px=0;px<W;px+=step){
      if(city){const bh=Math.floor(amp*(0.3+r()*0.7));x.fillRect(px,h-bh,step-1,bh);if(theme.stars){x.fillStyle='#fee761';for(let k=0;k<3;k++)x.fillRect(px+1+Math.floor(r()*(step-3)),h-bh+2+Math.floor(r()*(bh-4)),1,1);x.fillStyle=col;}}
      else{y=Math.max(base-amp,Math.min(base,y+Math.round((r()-0.5)*4)));x.fillRect(px,h-(base-y)-6,step,base);}}};
    const city=theme.name!=='day';
    ridge(theme.far,Math.round(h*0.18),Math.round(h*0.16),city?7:2,city);
    ridge(theme.far2,Math.round(h*0.1),Math.round(h*0.1),city?5:2,false);
    skyPic=c;
  }

  /* ---------------- the run ---------------- */
  let quiz=null,replay=false,run=null,mode='title',paused=false,startStep=0,wallet=null,bestBefore=0,doorRects=[],shake=0,flash=0;
  let zoom=0;        // 0 running … 1 standing at a gate (the camera comes closer so the doors are big)
  let bdShow=C.BD0,lastX=0,lean=0,crushAnim=0;const honked=new Set();
  const parts=[];    // little pixel particles in world space
  function beginRun(){
    const questions=quiz.questions.slice(startStep);
    run=E.createRun({questions,seed:E.hash((QUIZ||'demo')+':'+Date.now())});
    mode='play';paused=false;zoom=0;parts.length=0;bdShow=C.BD0;honked.clear();lastX=0;
    document.body.classList.add('playing');
    ui.innerHTML='';showHud(true);
    S.setTempo(144);
    countdown(()=>{run.start();S.music('run');
      if(DESK)hint('← → 换跑道 · ↑ 跳 · ↓ 滑 · 后面有滚石！','Arrow keys / WASD: move, jump, slide. Run from the boulder!',4500);
      else hint('← → 换跑道 · ↑ 跳 · ↓ 滑 · 后面有滚石！','Swipe to move, jump, slide. Run from the boulder!',4500);});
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
        case 'jump':S.play('jump');break;
        case 'slide':S.play('slide');burst(run.s.z+0.4,run.s.x*C.ROAD,0.1,'#c0cbdc',5,0.5);break;
        case 'land':S.play('land');burst(run.s.z+0.2,run.s.x*C.ROAD,0.05,'#c0cbdc',7,0.6);break;
        case 'fall':S.play('fall');break;
        case 'smash':S.play('smash');burst(run.s.z+1,run.s.x*C.ROAD,0.8,e.what==='car'?'#e43b44':'#b86f50',12,1.6);shake=Math.max(shake,120);break;
        case 'hit':S.play('hit');shake=300;flash=180;if(e.lose)pop(`-${e.lose}`,'bad');if(e.bd<3.5)toast('滚石追上来了！小心 · The boulder is close!','bad');break;
        case 'nice':S.play('nice');pop(`NICE! +${e.v}`,'nice');break;
        case 'shield':S.play('shield');burst(run.s.z+0.8,run.s.x*C.ROAD,1,'#2ce8f5',16,1.4);pop('挡住了! BLOCK','nice');break;
        case 'power':onPower(e.what);break;
        case 'crush':S.play('crush');shake=600;flash=260;crushAnim=1200;pop(`-${e.lose}`,'crush');toast('被滚石压扁了！ · Squashed by the boulder!','bad');break;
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
  const POW_NAME={magnet:['磁铁','Magnet'],shield:['护盾','Shield'],rocket:['火箭','Rocket'],x2:['金币 ×2','Coins ×2']};
  function onPower(k){
    S.play(k==='rocket'?'rocket':'power');const [zh,en]=POW_NAME[k];pop(`${zh}!`,'power');toast(`${zh} · ${en}`,'good');
    burst(run.s.z+0.5,run.s.x*C.ROAD,0.8,A.PW[k][0],14,1.2);if(k==='rocket')shake=220;
  }
  function flyCoin(c){parts.push({coin:true,z:c.z,x:E.laneX(c.lane)*C.ROAD,y:c.y+0.45,life:260,max:260});}
  async function sendDoor(gi,choice){
    const qi=absIdx(gi);
    let r;try{r=await api.answer(qi,[choice+1],replay);}catch{run.result(null);return;}
    run.result(!!r.correct);
  }
  function onRight(e){
    S.play('right');if(e.combo>=3)S.play('combo');S.setTempo(Math.min(176,144+run.s.gi*4));
    hideBoard();showGo(false);closeCard();S.music('run');
    const g=run.T.gates[e.gate];
    if(g.kind==='door'){const col=A.DOOR_COLORS[(g.at??run.s.slot)%5];burst(g.z,run.s.x*C.ROAD,1.4,col,26,2.2);burst(g.z,run.s.x*C.ROAD,1.6,'#be4a2f',12,2);shake=200;}
    else burst(g.z,run.s.x*C.ROAD,1,'#fee761',16);
    flash=120;
    pop(e.first?`+${e.bonus}${run.mult()>1?'':''}`:`+${e.bonus}`,'good');
    if(e.first&&e.combo>=2)toast(`连对 ${e.combo}！冲刺！ · ${e.combo} in a row!`,'good');
    else if(e.first)toast('答对了！冲刺！ · Correct!','good');
    else toast('答对了 · Correct','good');
  }
  function onWrong(e){
    S.play('wrong');shake=200;
    if(e.booth){const m=$('#cardMsg');if(m){m.textContent='再想想 🙂 Try again';m.className='msg no';}cardBusy=false;return;}
    markSlot();showGo(true);toast('这扇门打不开！再想想 · Wrong door, try another','bad');
  }

  /* ---------------- question board, GO button, booth card ---------------- */
  let boardGate=-1;
  function showBoard(gi){
    const q=quiz.questions[absIdx(gi)];boardGate=gi;
    const g=run.T.gates[gi];
    const opts=g.kind==='door'?`<div class="opts">${q.options.map((o,i)=>`<div class="opt" data-i="${i}"><span class="k k${i}">${LETTER[i]}</span><span>${esc(o)}</span></div>`).join('')}</div>`:'';
    $('#board').innerHTML=`<div class="b-top"><span>第 ${absIdx(gi)+1} / ${quiz.questions.length} 题</span>${g.kind==='door'?'<small>跑进对的门 · Run into the right door</small>':''}</div>
      <p class="q">${esc(q.text)}</p>${q.image?`<img class="q-img" src="${esc(q.image)}" alt="">`:''}${opts}`;
    $('#board').classList.remove('hidden');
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
  function hud(){
    if(!run)return;
    const sl=run.s.ph+run.s.slot;if(sl!==shownSlot){shownSlot=sl;markSlot();}
    $('#hCoins').textContent=run.s.coins;
    const m=run.mult();$('#hMult').textContent=m>1?`×${m}`:'';$('#hMult').classList.toggle('hidden',m<2);
    const n=run.T.gates.length;$('#hProg').textContent=`${Math.min(run.s.gi+startStep,quiz.questions.length)}/${quiz.questions.length}`;
    $('#hBar').style.width=(n?run.s.gi/n*100:100)+'%';
    $('#hBoost').classList.toggle('hidden',!(run.s.boost>0));
    const s=run.s,P=[['shield',s.shield?1:0,1],['magnet',s.mag,C.PW_MS.magnet],['rocket',s.fly,C.PW_MS.rocket],['x2',s.x2,C.PW_MS.x2]].filter(p=>p[1]>0);
    const box=$('#hPow'),sig=P.map(p=>p[0]).join();
    if(box.dataset.sig!==sig){box.dataset.sig=sig;box.innerHTML='';for(const [k] of P){const d=document.createElement('div');d.className='pw';d.style.setProperty('--c',A.PW[k][1]);const c=document.createElement('canvas');c.width=16;c.height=16;c.getContext('2d').drawImage(sprite('pw-'+k,()=>A.power(k)),0,0,16,16);d.append(c,document.createElement('i'));box.appendChild(d);}}
    [...box.children].forEach((d,i)=>{const p=P[i];d.querySelector('i').style.transform=`scaleX(${p[0]==='shield'?1:Math.max(0,p[1]/p[2])})`;});
  }
  function pop(t,cls){const el=document.createElement('div');el.className='pop '+cls;el.textContent=t;$('#pops').appendChild(el);setTimeout(()=>el.remove(),900);}
  function toast(t,cls=''){const el=document.createElement('div');el.className='toast '+cls;el.textContent=t;$('#toasts').appendChild(el);setTimeout(()=>el.remove(),2200);}
  function hint(t,en,ms){const h=$('#hint');h.innerHTML=`${esc(t)}<small>${esc(en)}</small>`;h.classList.remove('hidden');clearTimeout(hint.t);hint.t=setTimeout(()=>h.classList.add('hidden'),ms);}
  function burst(z,x,y,col,n,size=1){for(let i=0;i<n;i++)parts.push({z,x:x+(Math.random()-.5)*1.5,y:y+Math.random()*size*0.6,vz:2+Math.random()*4,vx:(Math.random()-.5)*6*Math.min(1.5,size),vy:2+Math.random()*5,life:600+Math.random()*400,col:Math.random()<.3?'#ffffff':col,sz:size*(0.6+Math.random()*0.8)});}

  /* ---------------- drawing ---------------- */
  function proj(X,Y,z,cam){const d=z-cam.z;if(d<=0.3)return null;const s=cam.F/d;return {x:W/2+(X-cam.x)*s,y:cam.hy+(cam.ch-Y)*s,s,d};}
  function blit(img,p,wm,anchorY=1){       // draw img centred at p, wm metres wide
    const w=Math.max(1,Math.round(wm*p.s)),h=Math.max(1,Math.round(w*img.height/img.width));
    if(w>W*3)return;
    g2.drawImage(img,Math.round(p.x-w/2),Math.round(p.y-h*anchorY),w,h);return {w,h};
  }
  function draw(ms){
    const s=run?run.s:null;
    // camera: comes closer and lower while standing at a gate
    const want=s&&['stop','choose','dash','wait','bounce'].includes(s.ph)&&run.gate()?.kind==='door'?1:s&&s.ph==='booth'?0.3:0;
    zoom+=(want-zoom)*Math.min(1,ms/1000*3.2);
    // the camera follows the runner sideways only half while running (so you see the other lanes), fully at a gate
    // (so the door you picked is straight ahead of you — 2026-12-05 "I choose A but it isn't at A")
    const flyLift=s?Math.min(1,s.y/C.FLY_Y)*(s.fly>0||s.y>2?1:0):0;
    const atDoor=s&&run.gate()?.kind==='door'&&s.ph!=='booth',gc=atDoor&&zoom>0.01?gateCam():null;
    const lerp=(a,b)=>a+(b-a)*zoom;
    const camD=gc?lerp(CAMD,gc.camD):CAMD-1.6*zoom+flyLift*1.2;
    const cam={z:(s&&mode!=='title'&&mode!=='shop'?s.z:performance.now()/1000*9)-camD,x:(s?s.x:0)*C.ROAD*(0.5+0.5*zoom),F,
      hy:gc?lerp(HY0,gc.hy):HY0+Math.round(H*0.12*zoom),ch:gc?lerp(CH0,gc.ch):CH0*(1-0.47*zoom)+flyLift*2.4};
    let sx=0,sy=0;if(shake>0){shake-=ms;const a=Math.min(1,shake/300);sx=Math.round((Math.random()-.5)*6*a);sy=Math.round((Math.random()-.5)*4*a);}
    g2.save();g2.translate(sx,sy);
    // sky
    if(!skyPic)makeSky();
    const skyTop=cam.hy-skyPic.height;
    g2.fillStyle=theme.sky[0];g2.fillRect(-4,-4,W+8,Math.max(0,skyTop)+5);
    g2.drawImage(skyPic,Math.round(-cam.x*2)%1,skyTop);
    // road, row by row (the far rows are plain ground)
    const R=C.ROAD;g2.fillStyle=theme.ground[0];g2.fillRect(-4,cam.hy,W+8,H-cam.hy+8);
    for(let y=cam.hy+1;y<H+4;y++){
      const d=cam.F*cam.ch/(y-cam.hy),z=cam.z+d;if(d>220)continue;
      const k=cam.F/d,cx=W/2-cam.x*k,hw=R*k;
      g2.fillStyle=theme.ground[Math.floor(z/4)&1];g2.fillRect(-4,y,W+8,1);
      g2.fillStyle=theme.road[Math.floor(z/3)&1];g2.fillRect(Math.round(cx-hw),y,Math.round(hw*2),1);
      const cw=Math.max(1,Math.round(0.28*k));g2.fillStyle=theme.curb[Math.floor(z/1.5)&1];
      g2.fillRect(Math.round(cx-hw-cw),y,cw,1);g2.fillRect(Math.round(cx+hw),y,cw,1);
      if(Math.floor(z/2.4)%2===0){const lw=Math.max(1,Math.round(0.1*k));g2.fillStyle=theme.line;g2.fillRect(Math.round(cx-hw/3-lw/2),y,lw,1);g2.fillRect(Math.round(cx+hw/3-lw/2),y,lw,1);}
    }
    if(!run||mode==='title'||mode==='shop'){g2.restore();return;}
    // things on the road, far to near
    const list=[],T=run.T,far=cam.z+110;
    for(const o of T.obs){if(o.z>far)break;const z=o.k==='car'?E.carZ(o,s.z):o.z;if(z<cam.z+0.6||z>far)continue;list.push({z,o,t:'obs'});
      if(o.k==='car'&&!o.hit&&!honked.has(o)&&z<o.z+C.CAR_PARK-0.5&&z-s.z<45){honked.add(o);S.play('honk');}
      if(o.k==='drop'&&!honked.has(o)&&o.z-s.z<C.DROP_SEE){honked.add(o);S.play('whistle');}}
    for(const p of T.pws){if(p.got||p.z<cam.z+0.6)continue;if(p.z>far)break;list.push({z:p.z,p,t:'pw'});}
    for(const c of T.coins){if(c.got||c.z<cam.z+0.6)continue;if(c.z>far)break;list.push({z:c.z,c,t:'coin'});}
    for(const g of T.gates){if(g.z<cam.z+0.6||g.z>far)continue;list.push({z:g.z,g,t:'gate'});}
    if(T.finish>cam.z+0.6&&T.finish<far)list.push({z:T.finish,t:'finish'});
    // scenery every 9 m on both sides
    for(let z=Math.ceil((cam.z+1)/9)*9;z<far;z+=9){list.push({z,t:'deco',side:-1});list.push({z:z+4.5,t:'deco',side:1});}
    list.push({z:s.z,t:'me'});
    for(const p of parts)list.push({z:p.coin?s.z+0.1:p.z,t:'part',p});
    list.sort((a,b)=>b.z-a.z);
    doorRects=[];
    const now=performance.now(),frameCoin=Math.floor(now/120)%4;
    for(const it of list){
      if(it.t==='deco'){const p=proj(it.side*(R+1.6+(it.z%3)*0.3),0,it.z,cam);if(!p)continue;const img=sprite('deco-'+theme.deco,()=>theme.deco==='lamp'?A.lamp(theme.line):A[theme.deco]());blit(img,p,theme.deco==='lamp'?1:1.6);continue;}
      if(it.t==='obs'){drawObs(it.o,it.z,cam);continue;}
      if(it.t==='pw'){const q=it.p,p=proj(E.laneX(q.lane)*R,0.9+Math.sin(now/180+q.z)*0.15,q.z,cam);if(!p)continue;
        const g0=proj(E.laneX(q.lane)*R,0,q.z,cam);if(g0){const w=Math.max(2,Math.round(0.8*g0.s));g2.fillStyle='rgba(24,20,37,.35)';g2.fillRect(Math.round(g0.x-w/2),Math.round(g0.y-1),w,Math.max(1,Math.round(w/5)));}
        // a pulsing glow square behind the block
        const gw=Math.round(1.25*p.s*(1+0.12*Math.sin(now/120)));g2.fillStyle=A.PW[q.k][0];g2.globalAlpha=0.35;g2.fillRect(Math.round(p.x-gw/2),Math.round(p.y-gw/2),gw,gw);g2.globalAlpha=1;
        blit(sprite('pw-'+q.k,()=>A.power(q.k)),p,0.95,0.5);continue;}
      if(it.t==='coin'){const c=it.c,p=proj(E.laneX(c.lane)*R,c.y+0.45+Math.sin(performance.now()/200+c.z)*0.08,c.z,cam);if(!p)continue;
        blit(sprite('coin'+frameCoin,()=>A.coin(frameCoin)),p,0.6,0.5);continue;}
      if(it.t==='gate'){drawGate(it.g,cam);continue;}
      if(it.t==='finish'){const p=proj(0,3.2,T.finish,cam);if(!p)continue;const l=proj(-R,0,T.finish,cam),r=proj(R,0,T.finish,cam);
        g2.fillStyle='#c0cbdc';const pw=Math.max(1,Math.round(0.2*p.s));g2.fillRect(Math.round(l.x-pw),Math.round(p.y),pw,Math.round(l.y-p.y));g2.fillRect(Math.round(r.x),Math.round(p.y),pw,Math.round(r.y-p.y));
        blit(sprite('finish',A.finish),p,R*2+0.4,0.5);continue;}
      if(it.t==='part'){const q=it.p;
        if(q.coin){const k=1-q.life/q.max,me=proj(s.x*R,s.y+1,s.z,cam),a=proj(q.x,q.y,q.z,cam);if(!me||!a)continue;blit(sprite('coin0',()=>A.coin(0)),{x:a.x+(me.x-a.x)*k,y:a.y+(me.y-a.y)*k,s:a.s+(me.s-a.s)*k},0.6,0.5);continue;}
        const p=proj(q.x,q.y,q.z,cam);if(!p||p.d<2)continue;const sz=Math.max(1,Math.min(5,Math.round(0.14*(q.sz||1)*p.s)));g2.fillStyle=q.col;g2.fillRect(Math.round(p.x-sz/2),Math.round(p.y-sz/2),sz,sz);continue;}
      if(it.t==='me')drawMe(cam);
    }
    // speed lines: when dashing or flying, and a few when running fast
    const fast=s.ph==='run'?(s.boost>0||s.fly>0?10:Math.max(0,Math.round((s.v-13)*0.8))):0;
    if(fast){g2.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<fast;i++){const y=Math.floor(Math.random()*H),x=Math.random()<.5?Math.floor(Math.random()*W*0.22):W-Math.floor(Math.random()*W*0.22);g2.fillRect(x,y,1,4+Math.floor(Math.random()*8));}}
    drawBoulder(ms,now);
    g2.restore();
    if(flash>0){flash-=ms;g2.fillStyle=`rgba(255,255,255,${Math.max(0,flash/400)})`;g2.fillRect(0,0,W,H);}
  }
  /* The camera at a row of doors: the wall just below the question board, the runner standing below the doors (not in
     front of them) and above the GO buttons, so the picked door is always in sight straight above the runner. */
  let gcCache=null,gcAt=0;
  function gateCam(){
    const now=performance.now();if(gcCache&&now-gcAt<300)return gcCache;
    const top=cv.getBoundingClientRect().top,bd=$('#board'),gb=$('#goBox');
    if(gcCache&&bd.classList.contains('hidden'))return gcCache;   // leaving the gate: keep the same camera while it eases back
    gcAt=now;
    const yT=(bd.classList.contains('hidden')?H*0.08*PX:bd.getBoundingClientRect().bottom-top)/PX+3;
    const yF=(gb.classList.contains('hidden')?innerHeight-110:gb.getBoundingClientRect().top-top)/PX-3;
    const span=Math.max(H*0.25,yF-yT),gap=3,TOP=3.4,TALL=1.95,LINE=C.LINE;
    const f=d=>TALL*F/d+TOP*F/(d+LINE)+gap;   // screen height from the wall top to the runner's feet
    let lo=CAMD,hi=30;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(f(m)>span)lo=m;else hi=m;}
    const camD=hi,a=F/camD,b=F/(camD+LINE),ch=(TALL*a+gap)/(a-b);
    return gcCache={camD,ch,hy:yF-ch*a};
  }
  function drawGate(g,cam){
    const R=C.ROAD,top=proj(0,3.4,g.z,cam);if(!top)return;
    const L=proj(-R-0.9,0,g.z,cam),Rr=proj(R+0.9,0,g.z,cam);
    if(g.kind==='booth'&&ART.gate){
      const p=proj(0,0,g.z,cam);if(!p)return;const r=blit(ART.gate,p,2*R+1.4);if(!r)return;
      const arm=ART['gate-arm'],a=proj(0,g.open?3.1:1.15,g.z-0.05,cam);if(arm&&a)blit(arm,a,2*R+0.4,0.5);
      return;
    }
    if(g.kind==='booth'){
      const b=proj(R+1.4,0,g.z+0.3,cam);if(b)blit(sprite('booth',A.booth),b,2.1);
      // a striped barrier arm across the road that lifts once answered
      const h=g.open?2.6:1.1,y0=proj(-R,h,g.z,cam),y1=proj(R,g.open?3.3:1.1,g.z,cam);if(!y0||!y1)return;
      const th=Math.max(2,Math.round(0.22*top.s)),n=12;
      for(let i=0;i<n;i++){g2.fillStyle=i%2?'#ffffff':'#e43b44';const x0=y0.x+(y1.x-y0.x)*i/n,yy=y0.y+(y1.y-y0.y)*i/n;g2.fillRect(Math.round(x0),Math.round(yy-th/2),Math.ceil((y1.x-y0.x)/n)+1,th);}
      return;
    }
    if(g.open&&g.z-cam.z<5)return;   // the camera is about to pass it: gone (the pieces fly from the burst)
    // brick wall with doors (once broken through, a dark hole where the right door was)
    const wallImg=sprite('wall',A.wall);
    const wTop=Math.round(top.y),wBot=Math.round(L.y),wl=Math.round(L.x),wr=Math.round(Rr.x);
    const tile=Math.max(2,Math.round(1.6*top.s)),th=Math.round(tile*wallImg.height/wallImg.width);
    const sw0=2*R/g.n;let hole=null;
    const dk=ART['door-0']?48/32:38/26;
    if(g.open){const X=-R+sw0*(g.at+0.5),p=proj(X,0,g.z,cam),wm=Math.min(sw0*0.86,2.1),w=Math.round(wm*p.s),h=Math.round(w*dk);hole={x:Math.round(p.x-w/2),y:Math.round(p.y-h),w,h};}
    g2.save();g2.beginPath();g2.rect(wl,wTop,wr-wl,wBot-wTop);if(hole)g2.rect(hole.x,hole.y,hole.w,hole.h);g2.clip('evenodd');
    for(let y=wTop;y<wBot;y+=th)for(let x=wl;x<wr;x+=tile)g2.drawImage(wallImg,x,y,tile,th);
    g2.restore();
    g2.fillStyle='#181425';g2.fillRect(wl,wTop-1,wr-wl,1);
    const cap=ART['wall-top'];if(cap){const cw=tile,chh=Math.max(1,Math.round(cw*cap.height/cap.width));for(let x=wl;x<wr;x+=cw)g2.drawImage(cap,x,wTop-chh+1,Math.min(cw,wr-x),chh);}
    if(hole&&g.z>run.s.z){g2.fillStyle='#181425';g2.fillRect(hole.x,hole.y,hole.w,hole.h);}
    const sw=2*R/g.n;
    for(let i=0;i<g.n;i++){
      if(g.open&&i===g.at)continue;
      const X=-R+sw*(i+0.5),p=proj(X,0,g.z-0.02,cam);if(!p)continue;
      const off=g.off.includes(i),img=sprite(`door${i}${off?'x':''}`,()=>A.door(i,off));
      const wm=Math.min(sw*0.86,2.1),r=blit(img,p,wm);
      if(!r)continue;
      const rx=Math.round(p.x-r.w/2),ry=Math.round(p.y-r.h);
      doorRects.push({i,x:rx*PX,y:ry*PX,w:r.w*PX,h:r.h*PX});
      if(g===run.gate()&&run.s.ph!=='stop'&&run.s.slot===i&&!off&&['choose','dash','wait','bounce'].includes(run.s.ph)){
        const blink=Math.floor(performance.now()/180)%2;g2.fillStyle=blink?'#ffffff':'#fee761';
        g2.fillRect(rx-2,ry-2,r.w+4,2);g2.fillRect(rx-2,ry+r.h,r.w+4,2);g2.fillRect(rx-2,ry-2,2,r.h+4);g2.fillRect(rx+r.w,ry-2,2,r.h+4);
        // arrow above
        const ax=Math.round(p.x),ay=ry-4-(blink?1:0);g2.fillStyle='#fee761';for(let k=0;k<4;k++)g2.fillRect(ax-k,ay-k,k*2+1,1);
      }
    }
  }
  function shadowAt(X,z,wm,cam,a=0.45){const g0=proj(X,0,z,cam);if(!g0)return;const w=Math.max(2,Math.round(wm*g0.s)),h=Math.max(1,Math.round(w/4));g2.fillStyle=`rgba(24,20,37,${a})`;g2.fillRect(Math.round(g0.x-w/2),Math.round(g0.y-h/2),w,h);}
  function drawObs(o,z,cam){
    const R=C.ROAD,s=run.s,now=performance.now();
    if(o.k==='tire'){
      const X=E.tireX(o,s.t)*R,p=proj(X,0,z,cam);if(!p)return;shadowAt(X,z,1,cam,0.35);
      const f=Math.floor(s.t/70)%4,b=Math.abs(Math.sin(s.t/1000*Math.PI*C.TIRE_HZ*4))*0.25;
      const ts=ART.tire,q={x:p.x,y:proj(X,b,z,cam).y,s:p.s};const right=(s.t/1000*C.TIRE_HZ+o.ph)%1<0.5;if(ts)sheetFrame(ts,right?f:3-f,20,q,1.1);else blit(sprite('tire'+f,()=>A.tire(f)),q,1.1);return;
    }
    const X=E.laneX(o.lane)*R,p=proj(X,0,z,cam);if(!p)return;
    if(o.hit&&(s.boost>0||s.safe>0)&&(o.k==='block'||o.k==='drop'))return;
    if(o.k==='car'){
      shadowAt(X,z,1.9,cam,0.4);
      const moving=!o.hit&&z<o.z+C.CAR_PARK-0.3,bob=moving&&Math.floor(now/90)%2?1:0,lit=moving&&Math.floor(now/200)%2;
      const cs=ART['car-'+o.c],r=cs?sheetFrame(cs,lit?1:0,32,{x:p.x,y:p.y-bob,s:p.s},1.9):blit(sprite(`car${o.c}${lit?1:0}`,()=>A.car(o.c,lit)),{x:p.x,y:p.y-bob,s:p.s},1.8);
      // headlight beams on the road in front of it
      if(moving&&r){const n=proj(X,0,z-2.5,cam);if(n){g2.fillStyle='rgba(254,231,97,.18)';g2.beginPath();g2.moveTo(p.x-r.w*0.42,p.y-r.h*0.35);g2.lineTo(p.x+r.w*0.42,p.y-r.h*0.35);g2.lineTo(n.x+r.w*0.9,n.y);g2.lineTo(n.x-r.w*0.9,n.y);g2.fill();}}
      return;
    }
    if(o.k==='drop'){
      const y=E.dropY(o,s.z),k=1-y/C.DROP_H;
      // the shadow shows where it will land (darker as it comes down)
      shadowAt(X,z,1.2+0.6*k,cam,0.15+0.4*k);
      if(s.z<o.z-C.DROP_SEE-6)return;   // still up in the sky
      const q=proj(X,y,z,cam);if(!q)return;
      blit(sprite('drop',A.drop),q,1.5);return;
    }
    const img=o.k==='block'?sprite('crate',A.crate):o.k==='low'?sprite('hurdle',A.hurdle):sprite('bar',A.bar);
    blit(img,p,o.k==='block'?1.5:1.8);
  }
  function drawMe(cam){
    const s=run.s,X=s.x*C.ROAD,p=proj(X,s.y,s.z,cam),g0=proj(X,0,s.z,cam);if(!p||!g0)return;
    const now=performance.now();
    // shadow
    const sw=Math.max(2,Math.round(0.9*g0.s*(1-Math.min(0.6,s.y/3)))),shh=Math.max(1,Math.round(sw/4));
    g2.fillStyle='rgba(24,20,37,.45)';g2.fillRect(Math.round(g0.x-sw/2),Math.round(g0.y-shh/2),sw,shh);
    if(s.hit>0&&Math.floor(now/80)%2)return;
    // which frame: leaning while moving sideways, a 4-step run cycle, jump up / fall, slide, squashed
    const vx=lean;
    const cyc=['a','m','b','m'][Math.floor(s.z/0.75)%4];
    const f=s.crush>0?'flat':s.slide>0?'slide':s.y>0.05||s.fly>0?(s.vy<0&&!s.fly?'fall':'jump'):s.v<0.5?'b':Math.abs(vx)>0.6&&s.ph==='run'?(vx<0?'L':'R'):cyc;
    const bob=(f==='m'&&s.v>0.5)?-0.06:0;
    const skin=wallet?.skin||0,sheet=ART['runner-'+skin];
    const put=(q,alpha)=>{
      if(alpha)g2.globalAlpha=alpha;
      if(sheet){const fr=['a','m','b'].includes(f)?Math.floor(s.z/0.55)%6:RUN_FRAME[f]??0;sheetFrame(sheet,fr,32,q,RW,46);}
      else blit(runnerPic(skin,f==='fall'?'jump':f),q,f==='flat'?1.3*24/18:1.3);
      g2.globalAlpha=1;
    };
    const pack=ART['rocket-pack'];
    if(s.fly>0&&!pack){ // rocket pack flame under the runner
      const fl=proj(X,s.y-0.2,s.z+0.05,cam);if(fl){const fw=Math.max(2,Math.round(0.35*fl.s)),fh=Math.round(fw*(1.6+Math.random()));g2.fillStyle='#feae34';g2.fillRect(Math.round(fl.x-fw/2),Math.round(fl.y),fw,fh);g2.fillStyle='#fee761';g2.fillRect(Math.round(fl.x-fw/4),Math.round(fl.y),Math.max(1,Math.round(fw/2)),Math.round(fh*0.6));}
    }
    if(s.boost>0||s.fly>0){const q=proj(X,s.y,s.z-0.6,cam);if(q)put(q,0.35);}
    put(s.fly>0||sheet?p:{x:p.x,y:proj(X,s.y+bob,s.z,cam).y,s:p.s});
    if(s.fly>0&&pack)sheetFrame(pack,Math.floor(now/90)%2,32,p,RW,46);
    else if(s.fly>0){ // the rocket pack on the back
      const q=proj(X,s.y+1.2,s.z+0.05,cam);if(q){const w=Math.max(2,Math.round(0.28*q.s)),h=Math.round(w*1.4);g2.fillStyle='#181425';g2.fillRect(Math.round(q.x-w/2)-1,Math.round(q.y-h/2)-1,w+2,h+2);g2.fillStyle='#e43b44';g2.fillRect(Math.round(q.x-w/2),Math.round(q.y-h/2),w,h);g2.fillStyle='#ffffff';g2.fillRect(Math.round(q.x-w/2),Math.round(q.y-h/2),w,Math.max(1,Math.round(h/4)));}
    }
    const bub=ART['shield-bubble'];
    if(s.shield&&bub){const c=proj(X,s.y-0.15,s.z,cam);if(c){g2.globalAlpha=Math.floor(now/150)%2?1:0.75;blit(bub,c,RW*40/32);g2.globalAlpha=1;}}
    else if(s.shield){ // a ring of cyan pixels around the runner
      const c=proj(X,s.y+1,s.z,cam);if(c){const r=Math.round(1.25*c.s),n=Math.max(16,Math.round(r*1.4));g2.fillStyle=Math.floor(now/150)%2?'#2ce8f5':'#ffffff';for(let i=0;i<n;i++){const a=i/n*Math.PI*2+now/600;g2.fillRect(Math.round(c.x+Math.cos(a)*r*0.8),Math.round(c.y+Math.sin(a)*r),1,1);}}
    }
    if(s.mag>0){const c=proj(X,s.y+2.35,s.z,cam);if(c)blit(sprite('pw-magnet',()=>A.power('magnet')),c,0.55,0.5);}
    if(s.crush>0||s.hit>0){ // stars around the head
      const c=proj(X,s.y+(s.crush>0?0.9:1.9),s.z,cam);if(c){g2.fillStyle='#fee761';for(let i=0;i<3;i++){const a=now/180+i*2.1,x=Math.round(c.x+Math.cos(a)*0.6*c.s),y=Math.round(c.y+Math.sin(a)*0.2*c.s);g2.fillRect(x-1,y,3,1);g2.fillRect(x,y-1,1,3);}}
    }
  }
  /* The boulder rolls behind you, at the bottom of the screen: the closer it is, the more of it you see. */
  function drawBoulder(ms,now){
    const s=run.s;if(s.ph==='end')return;
    bdShow+=(s.bd-bdShow)*Math.min(1,ms/1000*(s.crush>0?1.5:4));
    let close=Math.max(0,Math.min(1,1-bdShow/C.BD_MAX));
    if(crushAnim>0){crushAnim-=ms;const k=crushAnim/1200;close=Math.max(close,k>0.6?1:k/0.6);}   // rolls right over you, then back
    const atGate=s.ph!=='run';
    const size=Math.round(W*(0.42+0.5*close)),show=size*(0.1+0.75*close*close)*(1-zoom*0.6);
    const rolling=!atGate||crushAnim>0;
    const f=rolling?Math.floor(now/(150-90*close))%4:0;
    const sheet=ART.boulder,x=Math.round(W/2-size/2+(rolling?Math.sin(now/90)*close*2:0)),y=Math.round(H-show+(rolling?Math.abs(Math.sin(now/110))*2:0));
    if(sheet)g2.drawImage(sheet,f*64,0,64,64,x,y,size,size);else g2.drawImage(sprite('boulder'+f,()=>A.boulder(f)),x,y,size,size);
    // dust kicked up at its sides
    if(rolling&&close>0.2){g2.fillStyle='#c0cbdc';for(let i=0;i<3;i++){const sd=i%2?1:-1;g2.fillRect(Math.round(W/2+sd*size*(0.42+Math.random()*0.12)),Math.round(H-show*0.4*Math.random()),2,2);}}
    S.rumble(rolling&&!paused?0.15+0.85*close*close:0);
    if(!atGate&&close>0.72&&Math.floor(now/250)%2){g2.fillStyle='rgba(228,59,68,.25)';g2.fillRect(0,0,W,H);}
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
    const k={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'up',w:'up',W:'up',' ':'up',ArrowDown:'down',s:'down',S:'down',Enter:'go'}[e.key];
    if(k){e.preventDefault();act(k);}
  });
  function act(k,arg){if(!run||paused)return;run.input(k,arg);}
  $('#goBtn').onclick=()=>act('go');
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
  function previewCanvas(skin,big){const c=document.createElement('canvas');c.className='pv'+(big?' big':'');c.width=32;c.height=48;c.dataset.skin=skin;return c;}
  let pvTimer=null;
  function animatePreviews(){
    clearInterval(pvTimer);let f=0;
    const paint=()=>{f++;document.querySelectorAll('canvas.pv').forEach(c=>{const x=c.getContext('2d'),k=+c.dataset.skin,sh=ART['runner-'+k];x.clearRect(0,0,32,48);
      if(sh)x.drawImage(sh,(f%6)*32,0,32,48,0,0,32,48);else x.drawImage(runnerPic(k,f%2?'a':'b'),7,20);});};
    paint();pvTimer=setInterval(paint,130);
  }
  function soundBtn(){const m=S.mode;return `<button class="icon-btn" id="snd" data-quiet title="声音 Sound">${['♪','🔈','🔇'][m]}</button>`;}
  function bindSound(){const b=$('#snd');if(b)b.onclick=()=>{S.init();S.setMode((S.mode+1)%3);b.textContent=['♪','🔈','🔇'][S.mode];$('#hSnd')&&($('#hSnd').textContent=['♪','🔈','🔇'][S.mode]);};}
  function title(){
    mode='title';showHud(false);document.body.classList.remove('playing');
    const n=quiz.questions.length;
    const how=replay?`<p class="tag practice">练习模式 · 功课已经交了，这次只刷纪录</p>`:startStep>0?`<p class="tag">从第 ${startStep+1} 题继续 · 跑完就交功课</p>`:`<p class="tag">跑完 ${n} 道门就交功课 · Finish to hand in</p>`;
    ui.innerHTML=`<div class="screen title-screen">
      <div class="topbar">${DEMO?'<span></span>':'<a class="link" href="../quiz.html">← 我的练习</a>'}<span class="wallet">${coinIcon()}<b>${wallet.coins}</b></span>${soundBtn()}</div>
      <h1 class="logo"><img src="./img/logo.png?v=${VER}" alt="像素冲刺 PIXEL DASH" onerror="this.remove()"><span>像素冲刺</span><small>PIXEL DASH</small></h1>
      <p class="qt">${esc(quiz.title)}</p>${how}
      <div class="hero"><div class="pv-wrap" id="pvMe"></div><div class="best">最好纪录 Best<b>${coinIcon()}${bestBefore}</b></div></div>
      <button class="pbtn big" id="startBtn">开始 START</button>
      <button class="pbtn alt" id="shopBtn">换角色 · 商店 Skins</button>
      <div class="how"><div><b>← →</b>换跑道 · 选门</div><div><b>↑</b>跳 · 冲进门</div><div><b>↓</b>滑过横杆</div></div>
      <p class="sub">撞到东西滚石会追上来，被压扁掉 20% 金币 · 捡道具：磁铁、护盾、火箭、×2</p>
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
    ui.innerHTML=`<div class="screen end"><h2 class="shine">到终点了！</h2><p class="sub">FINISH · 正在存 Saving…</p></div>`;
    let res=null,board=null;
    try{res=await api.finish(sum.coins);}catch{res=null;}
    if(res&&!res.local)wallet.coins=res.coins??wallet.coins;else if(res)wallet.coins=res.coins;
    board=await api.board();
    const isNew=res&&sum.coins>(res.before??bestBefore)&&sum.coins>0;
    bestBefore=Math.max(bestBefore,sum.coins);
    const canAgain=replay||(!DEMO?await api.canReplay():true);
    const rows=board&&board.top?board.top.map((r,i)=>`<li class="${r.me?'me':''}"><span>${i+1}</span><b>${esc(r.name)}</b><em>${coinIcon()}${r.best}</em></li>`).join(''):'';
    ui.innerHTML=`<div class="screen end">
      <h2 class="shine">到终点了！</h2>
      <div class="big-coins">${coinIcon()}<b>${sum.coins}</b></div>
      ${isNew?'<p class="newrec">★ 新纪录 NEW BEST ★</p>':`<p class="sub">最好纪录 Best ${res?.best??bestBefore}</p>`}
      <div class="stats"><div><b>${sum.first}/${sum.gates}</b><small>第一次就答对<br>Right first time</small></div><div><b>${sum.maxCombo}</b><small>最多连对<br>Best streak</small></div><div><b>${sum.hits}</b><small>撞到<br>Bumps</small></div><div><b>${sum.nices}</b><small>NICE 闪过<br>Close dodges</small></div><div><b>${sum.crushes}</b><small>被滚石压<br>Squashed</small></div></div>
      <p class="hand ${replay||DEMO?'practice':''}">${DEMO?'这是示范，不会记录 · Demo only':replay?'练习模式：功课不变 · Practice run':'✓ 功课已经交给老师了 · Homework handed in'}</p>
      ${rows?`<div class="board"><h3>${esc(quiz.title)} · 排行榜</h3><ol>${rows}</ol>${board.rank>board.top.length?`<p class="sub">你是第 ${board.rank} 名 · You are #${board.rank}</p>`:''}</div>`:''}
      <p class="sub">${coinIcon()} 一共 ${wallet.coins} 个金币 · ${res?.local?'存在这部手机':'可以买角色'}</p>
      ${canAgain?'<button class="pbtn big" id="again">再跑一次 Run again</button>':''}
      <button class="pbtn alt" id="toShop">换角色 · 商店 Skins</button>
      ${DEMO?'':'<a class="pbtn ghost" href="../quiz.html">回到我的练习 Back</a>'}
    </div>`;
    const again=$('#again');if(again)again.onclick=()=>{S.play('tap');replay=!DEMO;startStep=0;if(DEMO)demoProgress.step=0;beginRun();};
    $('#toShop').onclick=()=>{S.play('tap');shop(title);};
  }
  function pauseGame(on){
    if(mode!=='play')return;paused=on;$('#pause').classList.toggle('hidden',!on);
    if(on)S.music('off');else S.music(run&&['stop','choose','dash','wait','bounce','booth'].includes(run.s.ph)?'think':'run');
  }
  $('#hPause').onclick=()=>pauseGame(true);
  $('#resume').onclick=()=>pauseGame(false);
  $('#quit').onclick=()=>{location.href=DEMO?location.pathname+'?demo':'../quiz.html';};
  $('#hSnd').onclick=()=>{S.init();S.setMode((S.mode+1)%3);$('#hSnd').textContent=['♪','🔈','🔇'][S.mode];if(S.mode===0&&mode==='play'&&!paused)S.music(run.s.ph==='run'?'run':'think');};
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!paused)pauseGame(true);});

  function message(t,en,back=true){ui.innerHTML=`<div class="screen"><h1 class="logo"><img src="./img/logo.png?v=${VER}" alt="像素冲刺 PIXEL DASH" onerror="this.remove()"><span>像素冲刺</span><small>PIXEL DASH</small></h1><p class="sub big-sub">${t}<br><small>${en}</small></p>${back?'<a class="pbtn" href="../quiz.html">回到我的练习 Back</a>':''}</div>`;}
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
    theme=THEMES[qs.has('theme')?(+qs.get('theme')||0)%THEMES.length:E.hash(QUIZ||'demo')%THEMES.length];skyPic=null;   // ?theme=0/1/2 to look at a scenery
    replay=!!(quiz.done||quiz.step>=quiz.questions.length);startStep=replay?0:quiz.step||0;
    try{wallet=await api.wallet();}catch{wallet={coins:0,skins:[0,1],skin:0};}
    bestBefore=await api.best().catch(()=>0);
    if(replay&&!await api.canReplay()){message('这份已经完成了 🎉','Already done. Practice runs come soon.');return;}
    title();
  }
  window.__run={get run(){return run;},api,act,get quiz(){return quiz;},get doors(){return doorRects;}};
  boot();
})();
