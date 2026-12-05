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
      if(DEMO){const q=DEMO_Q[i];const ok=q.type==='fill'?q.accept.includes(String(ans).trim().toLowerCase().replace(/\s+/g,' ')):JSON.stringify([...ans].sort())===JSON.stringify(q.a);return {correct:ok};}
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
  const sprite=(k,make)=>pic[k]||(pic[k]=A.canvas(make()));
  const runnerPic=(skin,f)=>sprite(`r${skin}${f}`,()=>A.runner(skin,f));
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
    skyPic=null;
  }
  function makeSky(){
    const h=Math.round(H*0.62),c=document.createElement('canvas');c.width=W;c.height=h;const x=c.getContext('2d');
    const band=h/theme.sky.length;
    theme.sky.forEach((col,i)=>{x.fillStyle=col;x.fillRect(0,Math.floor(i*band),W,Math.ceil(band)+1);
      if(i){x.fillStyle=theme.sky[i-1];for(let px=0;px<W;px+=2)x.fillRect(px+(Math.floor(i*band)%2),Math.floor(i*band),1,1),x.fillRect(px,Math.floor(i*band)+2,1,1);}});
    const r=E.rng(7);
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
  const parts=[];    // little pixel particles in world space
  function beginRun(){
    const questions=quiz.questions.slice(startStep);
    run=E.createRun({questions,seed:E.hash((QUIZ||'demo')+':'+Date.now())});
    mode='play';paused=false;zoom=0;parts.length=0;
    document.body.classList.add('playing');
    ui.innerHTML='';showHud(true);
    countdown(()=>{run.start();S.music('run');hint('← → 换跑道 · ↑ 跳 · ↓ 滑','Swipe to move, jump, slide',3500);});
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
        case 'coin':S.play('coin');break;
        case 'jump':S.play('jump');break;
        case 'slide':S.play('slide');break;
        case 'land':break;
        case 'smash':S.play('smash');burst(run.s.z+1,run.s.x*C.ROAD,0.8,'#b86f50',8);break;
        case 'hit':S.play('hit');shake=260;flash=180;if(e.lose)pop(`-${e.lose}`,'bad');break;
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
  async function sendDoor(gi,choice){
    const qi=absIdx(gi);
    let r;try{r=await api.answer(qi,[choice+1],replay);}catch{run.result(null);return;}
    run.result(!!r.correct);
  }
  function onRight(e){
    S.play('right');if(e.combo>=3)S.play('combo');
    hideBoard();showGo(false);closeCard();S.music('run');
    const g=run.T.gates[e.gate];burst(g.z,run.s.x*C.ROAD,1,A.DOOR_COLORS[run.s.slot%5],22);flash=120;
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
  }
  function pop(t,cls){const el=document.createElement('div');el.className='pop '+cls;el.textContent=t;$('#pops').appendChild(el);setTimeout(()=>el.remove(),900);}
  function toast(t,cls=''){const el=document.createElement('div');el.className='toast '+cls;el.textContent=t;$('#toasts').appendChild(el);setTimeout(()=>el.remove(),2200);}
  function hint(t,en,ms){const h=$('#hint');h.innerHTML=`${esc(t)}<small>${esc(en)}</small>`;h.classList.remove('hidden');clearTimeout(hint.t);hint.t=setTimeout(()=>h.classList.add('hidden'),ms);}
  function burst(z,x,y,col,n){for(let i=0;i<n;i++)parts.push({z,x:x+(Math.random()-.5)*1.5,y:y+Math.random(),vz:2+Math.random()*4,vx:(Math.random()-.5)*6,vy:2+Math.random()*5,life:600+Math.random()*400,col:Math.random()<.3?'#ffffff':col});}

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
    const want=s&&['stop','choose','dash','wait','bounce','booth'].includes(s.ph)&&run.gate()?.kind==='door'?1:s&&s.ph==='booth'?0.6:0;
    zoom+=(want-zoom)*Math.min(1,ms/1000*3.2);
    const camD=CAMD-1.6*zoom,cam={z:(s&&mode!=='title'&&mode!=='shop'?s.z:performance.now()/1000*9)-camD,x:(s?s.x:0)*C.ROAD*0.5,F,hy:HY0+Math.round(H*0.12*zoom),ch:CH0*(1-0.47*zoom)};
    let sx=0,sy=0;if(shake>0){shake-=ms;sx=Math.round((Math.random()-.5)*4);sy=Math.round((Math.random()-.5)*3);}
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
    for(const o of T.obs){if(o.z<cam.z+0.6)continue;if(o.z>far)break;list.push({z:o.z,o,t:'obs'});}
    for(const c of T.coins){if(c.got||c.z<cam.z+0.6)continue;if(c.z>far)break;list.push({z:c.z,c,t:'coin'});}
    for(const g of T.gates){if(g.z<cam.z+0.6||g.z>far)continue;list.push({z:g.z,g,t:'gate'});}
    if(T.finish>cam.z+0.6&&T.finish<far)list.push({z:T.finish,t:'finish'});
    // scenery every 9 m on both sides
    for(let z=Math.ceil((cam.z+1)/9)*9;z<far;z+=9){list.push({z,t:'deco',side:-1});list.push({z:z+4.5,t:'deco',side:1});}
    list.push({z:s.z,t:'me'});
    for(const p of parts)list.push({z:p.z,t:'part',p});
    list.sort((a,b)=>b.z-a.z);
    doorRects=[];
    const frameCoin=Math.floor(performance.now()/120)%4;
    for(const it of list){
      if(it.t==='deco'){const p=proj(it.side*(R+1.6+(it.z%3)*0.3),0,it.z,cam);if(!p)continue;const img=sprite('deco-'+theme.deco,()=>theme.deco==='lamp'?A.lamp(theme.line):A[theme.deco]());blit(img,p,theme.deco==='lamp'?1:1.6);continue;}
      if(it.t==='obs'){const o=it.o,p=proj(E.laneX(o.lane)*R,0,o.z,cam);if(!p)continue;
        if(o.hit&&(s.boost>0||s.safe>0)&&o.k==='block')continue;
        const img=o.k==='block'?sprite('crate',A.crate):o.k==='low'?sprite('hurdle',A.hurdle):sprite('bar',A.bar);
        blit(img,p,o.k==='block'?1.5:1.8);continue;}
      if(it.t==='coin'){const c=it.c,p=proj(E.laneX(c.lane)*R,c.y+0.45+Math.sin(performance.now()/200+c.z)*0.08,c.z,cam);if(!p)continue;
        blit(sprite('coin'+frameCoin,()=>A.coin(frameCoin)),p,0.6,0.5);continue;}
      if(it.t==='gate'){drawGate(it.g,cam);continue;}
      if(it.t==='finish'){const p=proj(0,3.2,T.finish,cam);if(!p)continue;const l=proj(-R,0,T.finish,cam),r=proj(R,0,T.finish,cam);
        g2.fillStyle='#c0cbdc';const pw=Math.max(1,Math.round(0.2*p.s));g2.fillRect(Math.round(l.x-pw),Math.round(p.y),pw,Math.round(l.y-p.y));g2.fillRect(Math.round(r.x),Math.round(p.y),pw,Math.round(r.y-p.y));
        blit(sprite('finish',A.finish),p,R*2+0.4,0.5);continue;}
      if(it.t==='part'){const q=it.p,p=proj(q.x,q.y,q.z,cam);if(!p)continue;const sz=Math.max(1,Math.round(0.14*p.s));g2.fillStyle=q.col;g2.fillRect(Math.round(p.x),Math.round(p.y),sz,sz);continue;}
      if(it.t==='me')drawMe(cam);
    }
    // boost speed lines
    if(s.boost>0&&s.ph==='run'){g2.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<10;i++){const y=Math.floor(Math.random()*H),x=Math.random()<.5?Math.floor(Math.random()*W*0.22):W-Math.floor(Math.random()*W*0.22);g2.fillRect(x,y,1,4+Math.floor(Math.random()*8));}}
    g2.restore();
    if(flash>0){flash-=ms;g2.fillStyle=`rgba(255,255,255,${Math.max(0,flash/400)})`;g2.fillRect(0,0,W,H);}
  }
  function drawGate(g,cam){
    const R=C.ROAD,top=proj(0,3.4,g.z,cam);if(!top)return;
    const L=proj(-R-0.9,0,g.z,cam),Rr=proj(R+0.9,0,g.z,cam);
    if(g.kind==='booth'){
      const b=proj(R+1.4,0,g.z+0.3,cam);if(b)blit(sprite('booth',A.booth),b,2.1);
      // a striped barrier arm across the road that lifts once answered
      const h=g.open?2.6:1.1,y0=proj(-R,h,g.z,cam),y1=proj(R,g.open?3.3:1.1,g.z,cam);if(!y0||!y1)return;
      const th=Math.max(2,Math.round(0.22*top.s)),n=12;
      for(let i=0;i<n;i++){g2.fillStyle=i%2?'#ffffff':'#e43b44';const x0=y0.x+(y1.x-y0.x)*i/n,yy=y0.y+(y1.y-y0.y)*i/n;g2.fillRect(Math.round(x0),Math.round(yy-th/2),Math.ceil((y1.x-y0.x)/n)+1,th);}
      return;
    }
    // brick wall with doors (once broken through, a dark hole where the right door was)
    const wallImg=sprite('wall',A.wall);
    const wTop=Math.round(top.y),wBot=Math.round(L.y),wl=Math.round(L.x),wr=Math.round(Rr.x);
    const tile=Math.max(2,Math.round(1.6*top.s)),th=Math.round(tile*wallImg.height/wallImg.width);
    const sw0=2*R/g.n;let hole=null;
    if(g.open){const X=-R+sw0*(g.at+0.5),p=proj(X,0,g.z,cam),wm=Math.min(sw0*0.86,2.1),w=Math.round(wm*p.s),h=Math.round(w*38/26);hole={x:Math.round(p.x-w/2),y:Math.round(p.y-h),w,h};}
    g2.save();g2.beginPath();g2.rect(wl,wTop,wr-wl,wBot-wTop);if(hole)g2.rect(hole.x,hole.y,hole.w,hole.h);g2.clip('evenodd');
    for(let y=wTop;y<wBot;y+=th)for(let x=wl;x<wr;x+=tile)g2.drawImage(wallImg,x,y,tile,th);
    g2.restore();
    g2.fillStyle='#181425';g2.fillRect(wl,wTop-1,wr-wl,1);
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
  function drawMe(cam){
    const s=run.s,p=proj(s.x*C.ROAD,s.y,s.z,cam),g0=proj(s.x*C.ROAD,0,s.z,cam);if(!p||!g0)return;
    // shadow
    const sw=Math.max(2,Math.round(0.9*g0.s*(1-Math.min(0.6,s.y/3)))),shh=Math.max(1,Math.round(sw/4));
    g2.fillStyle='rgba(24,20,37,.45)';g2.fillRect(Math.round(g0.x-sw/2),Math.round(g0.y-shh/2),sw,shh);
    if(s.hit>0&&Math.floor(performance.now()/80)%2)return;
    const f=s.slide>0?'slide':s.y>0.05?'jump':s.v<0.5?'b':Math.floor(s.z/1.3)%2?'a':'b';
    const img=runnerPic(wallet?.skin||0,f);
    if(s.boost>0){const q=proj(s.x*C.ROAD,s.y,s.z-0.6,cam);if(q){g2.globalAlpha=0.35;blit(img,q,1.3);g2.globalAlpha=1;}}
    blit(img,p,1.3);
  }
  function tickParts(ms){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=ms;if(p.life<=0){parts.splice(i,1);continue;}const t=ms/1000;p.z+=p.vz*t;p.x+=p.vx*t;p.vy-=14*t;p.y=Math.max(0,p.y+p.vy*t);}}

  /* ---------------- input: swipes, taps on doors, keys ---------------- */
  let touch=null;
  stage.addEventListener('pointerdown',e=>{if(mode!=='play'||paused)return;touch={x:e.clientX,y:e.clientY,id:e.pointerId,used:false,t:performance.now()};});
  stage.addEventListener('pointermove',e=>{
    if(!touch||touch.used||e.pointerId!==touch.id)return;
    const dx=e.clientX-touch.x,dy=e.clientY-touch.y,th=Math.max(22,innerWidth*0.05);
    if(Math.abs(dx)<th&&Math.abs(dy)<th)return;
    touch.used=true;
    if(Math.abs(dx)>Math.abs(dy))act(dx<0?'left':'right');else act(dy<0?'up':'down');
  });
  const endTouch=e=>{
    if(!touch||e.pointerId!==touch.id)return;
    const t=touch;touch=null;if(t.used)return;
    // a tap: on a door = choose it (tap it again = run in)
    if(run&&run.s.ph==='choose'){
      const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const d=doorRects.find(d=>x>=d.x-6&&x<=d.x+d.w+6&&y>=d.y-30&&y<=d.y+d.h+10);
      if(d)act('door',d.i);
    }
  };
  stage.addEventListener('pointerup',endTouch);stage.addEventListener('pointercancel',()=>{touch=null;});
  addEventListener('keydown',e=>{
    if(mode!=='play'||paused||e.target.tagName==='INPUT')return;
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
    if(mode==='play'&&run&&!paused){run.tick(ms);onEvents();tickParts(ms);hud();}
    if(quiz)draw(ms);
    requestAnimationFrame(frame);
  }

  /* ---------------- screens ---------------- */
  const coinIcon=()=>`<i class="coin-ic"></i>`;
  function previewCanvas(skin,big){const c=document.createElement('canvas');c.className='pv'+(big?' big':'');c.width=18;c.height=27;c.dataset.skin=skin;return c;}
  let pvTimer=null;
  function animatePreviews(){
    clearInterval(pvTimer);let f=0;
    const paint=()=>{f++;document.querySelectorAll('canvas.pv').forEach(c=>{const x=c.getContext('2d');x.clearRect(0,0,18,27);x.drawImage(runnerPic(+c.dataset.skin,f%2?'a':'b'),0,0);});};
    paint();pvTimer=setInterval(paint,220);
  }
  function soundBtn(){const m=S.mode;return `<button class="icon-btn" id="snd" data-quiet title="声音 Sound">${['♪','🔈','🔇'][m]}</button>`;}
  function bindSound(){const b=$('#snd');if(b)b.onclick=()=>{S.init();S.setMode((S.mode+1)%3);b.textContent=['♪','🔈','🔇'][S.mode];$('#hSnd')&&($('#hSnd').textContent=['♪','🔈','🔇'][S.mode]);};}
  function title(){
    mode='title';showHud(false);document.body.classList.remove('playing');
    const n=quiz.questions.length;
    const how=replay?`<p class="tag practice">练习模式 · 功课已经交了，这次只刷纪录</p>`:startStep>0?`<p class="tag">从第 ${startStep+1} 题继续 · 跑完就交功课</p>`:`<p class="tag">跑完 ${n} 道门就交功课 · Finish to hand in</p>`;
    ui.innerHTML=`<div class="screen title-screen">
      <div class="topbar">${DEMO?'<span></span>':'<a class="link" href="../quiz.html">← 我的练习</a>'}<span class="wallet">${coinIcon()}<b>${wallet.coins}</b></span>${soundBtn()}</div>
      <h1 class="logo"><span>像素冲刺</span><small>PIXEL DASH</small></h1>
      <p class="qt">${esc(quiz.title)}</p>${how}
      <div class="hero"><div class="pv-wrap" id="pvMe"></div><div class="best">最好纪录 Best<b>${coinIcon()}${bestBefore}</b></div></div>
      <button class="pbtn big" id="startBtn">开始 START</button>
      <button class="pbtn alt" id="shopBtn">换角色 · 商店 Skins</button>
      <div class="how"><div><b>← →</b>换跑道 · 选门</div><div><b>↑</b>跳 · 冲进门</div><div><b>↓</b>滑过横杆</div></div>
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
      <div class="stats"><div><b>${sum.first}/${sum.gates}</b><small>第一次就答对<br>Right first time</small></div><div><b>${sum.maxCombo}</b><small>最多连对<br>Best streak</small></div><div><b>${sum.hits}</b><small>撞到<br>Bumps</small></div></div>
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

  function message(t,en,back=true){ui.innerHTML=`<div class="screen"><h1 class="logo"><span>像素冲刺</span><small>PIXEL DASH</small></h1><p class="sub big-sub">${t}<br><small>${en}</small></p>${back?'<a class="pbtn" href="../quiz.html">回到我的练习 Back</a>':''}</div>`;}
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
