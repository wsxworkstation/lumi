/* 节拍打蟑螂 ROACH BEAT: the student's page.
   roach/?quiz=ID plays a published 线上练习: answers go to lumi_quiz_answer like on the normal page, so answering
   everything hands the homework in; a finished practice is replayed with lumi_quiz_check, which changes nothing.
   roach/?demo uses sample questions and no cloud (for the teacher to try). Best scores stay on this phone. */
(() => {
  'use strict';
  const E=window.RoachEngine,A=window.RoachArt,S=window.RoachAudio,C=E.C;
  const cfg=window.STUDYLOG_CLOUD||{},qs=new URLSearchParams(location.search),QUIZ=qs.get('quiz')||'',DEMO=qs.has('demo')||!QUIZ;
  const $=s=>document.querySelector(s),ui=$('#ui'),cv=$('#cv'),g=cv.getContext('2d');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store={get(k,d){try{return JSON.parse(localStorage.getItem('lumi-roach-'+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem('lumi-roach-'+k,JSON.stringify(v));}catch{}}};
  const me=(()=>{if(DEMO)return {id:'demo',name:'试玩'};try{return JSON.parse(localStorage.getItem('lumi-student')||'null');}catch{return null;}})();
  const buzz=ms=>{try{navigator.vibrate?.(ms);}catch{}};

  /* ---------------- questions ---------------- */
  const DEMO_Q=[
    {text:'2 + 3 × 4 = ?',type:'mc',options:['20','14','24','10'],a:[2]},
    {text:'哪一个是哺乳动物？\nWhich one is a mammal?',type:'mc',options:['鲨鱼 Shark','企鹅 Penguin','海豚 Dolphin','青蛙 Frog'],a:[3]},
    {text:'太阳从东边升起。\nThe sun rises in the east.',type:'mc',options:['对 True','错 False'],a:[1]},
    {text:'选出所有质数\nChoose all prime numbers',type:'multi',options:['2','9','11','15'],a:[1,3]},
    {text:'水的化学式是？\nThe chemical formula of water?',type:'fill',options:[],accept:['h2o']},
    {text:'x + 7 = 12，x = ?',type:'mc',options:['19','5','7','4'],a:[2]},
  ];
  const norm=t=>String(t??'').toLowerCase().replace(/\s+/g,'').replace(/[₀-₉]/g,c=>String(c.charCodeAt(0)-0x2080)).replace(/0/g,'o');
  async function rpc(name,body){
    const r=await fetch(`${cfg.url}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify(body)}),j=await r.json().catch(()=>null);
    if(!r.ok)throw Error(j?.message||r.statusText);return j;
  }
  const api={
    start:()=>DEMO?Promise.resolve({title:'示范题目 Sample questions',questions:DEMO_Q,step:0,done:false}):rpc('lumi_quiz_start',{p_quiz:QUIZ,p_student:me.id}),
    async answer(i,ans){
      if(DEMO){const q=DEMO_Q[i];return {correct:q.type==='fill'?q.accept.some(a=>norm(a)===norm(ans)):JSON.stringify([...ans].sort())===JSON.stringify(q.a)};}
      return replay?rpc('lumi_quiz_check',{p_quiz:QUIZ,p_student:me.id,p_step:i,p_answer:ans}):rpc('lumi_quiz_answer',{p_quiz:QUIZ,p_student:me.id,p_answer:ans}).then(r=>{
        if(!viaSent){viaSent=true;const who={p_quiz:QUIZ,p_student:me.id};rpc('lumi_quiz_via',{...who,p_via:'roach'}).catch(()=>rpc('lumi_quiz_via',{...who,p_via:'run'}).catch(()=>{}));}   // before the newest setup.sql is run only 'run' is known
        return r;});
    },
  };
  let viaSent=false,quiz=null,replay=false,brk=[],firstOk=0,asked=0,hard=[];

  /* ---------------- screen ---------------- */
  let W=360,H=640,dpr=1,qual=1,bg=null;
  const G={top:90,line:480,lw:90,x(i,y){const s=0.6+0.4*(y-this.top)/(this.line-this.top);return W/2+(i-1)*this.lw*Math.min(1.12,s);},s(y){return Math.min(1.12,0.6+0.4*(y-this.top)/(this.line-this.top));}};
  function resize(){
    H=innerHeight;W=Math.min(innerWidth,Math.round(H*0.62));dpr=Math.min(2,(devicePixelRatio||1)*(window.TouchGuard?.scale?.()||1))*qual;
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';
    G.top=Math.round(Math.max(78,H*0.125));G.line=Math.round(H*0.735);G.lw=W/3;
    A.setRes(Math.min(256,Math.round(G.lw*1.05*dpr/16)*16));
    bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const q=bg.getContext('2d');q.scale(dpr,dpr);A.scene(q,W,H,G);
  }
  addEventListener('resize',resize);

  /* ---------------- clock ----------------
     The sound card's clock moves in little jumps on some phones, so it is followed with the smooth page clock.
     pos() = the second of the recording the ear hears at that moment. */
  let zero=0,off=store.get('offset',0),base=0;
  function sync(hardSet){const now=performance.now()/1000,want=S.ctx.currentTime-now;if(hardSet||Math.abs(want-base)>0.06)base=want;else base+=(want-base)*0.04;}
  const pos=(ms=performance.now())=>ms/1000+base-zero-S.delay-off;

  /* ---------------- a game ---------------- */
  let song=E.SONGS.find(s=>s.id===store.get('song',''))||E.SONGS[0],diff=store.get('diff',0),seed=1;
  let run=null,chart=null,bufs=null,seg=0,calm=0,tries=0,mode='menu',fx=[],slap=[-9,-9,-9],down=new Map(),shake=0,eatAt=-9,kingGone=0,countShown=-1,combo0=0,comboAt=0;
  const best0=s=>`best-${QUIZ||'demo'}-${s.id}-${diff}`;
  const kingName=()=>E.KINGS[chart?.notes.find(n=>n.k==='king')?.v||0];
  const NEW={skate:['滑板蟑螂','先慢慢来，最后突然冲刺'],hop:['弹簧蟑螂','跟着拍子跳，落在盘子上就打'],ninja:['忍者蟑螂','中途会消失一下'],dizzy:['头晕蟑螂','歪歪扭扭，可是不会换路'],fly:['飞行蟑螂','中途飞去旁边那条路'],lid:['锅盖蟑螂','要打两下'],gold:['黄金蟑螂','打到加 400 分，漏掉没关系']};
  const nSeg=()=>brk.length;
  const big=(t,sub='',ms=900)=>{const b=$('#big');b.innerHTML=t?`<span${t.length>6?' style="font-size:42px"':t.length<2?' style="font-size:120px"':''}>${esc(t)}${sub?`<small>${esc(sub)}</small>`:''}</span>`:'';clearTimeout(big.t);if(t&&ms)big.t=setTimeout(()=>b.innerHTML='',ms);};
  const judge=(t,c='')=>{const j=$('#judge');j.innerHTML=`<span class="${c}">${t}</span>`;};
  const hudOn=on=>{for(const i of ['#hud','#items'])$(i).classList.toggle('hidden',!on);document.body.classList.toggle('playing',on);};
  /* the next segment is painted while the student reads the question */
  let ready=null;
  function prepare(){const ch=E.build(song.map?song:song.id,seg,nSeg(),diff,seed,calm);ready={ch,p:S.render(ch)};ready.p.catch(()=>{});}
  async function startSeg(again){
    const me0=ready;mode='load';ui.innerHTML='';big('准备…','',0);
    try{bufs=await me0.p;}catch{big('');return fail('声音准备不了，请再试一次。',()=>{prepare();startSeg(again);});}
    if(me0!==ready)return;
    S.stopCalm();chart=me0.ch;run[again?'retry':'start'](chart);fx=[];countShown=-1;kingGone=0;combo0=0;down.clear();hudOn(true);drawItems();
    big('');if(chart.king){S.sound('king');buzz([80,60,160]);}
    play(0);
  }
  function play(from){zero=S.play(bufs,from);S.layer(run.combo);sync(true);mode='play';wake();}
  let lock=null;async function wake(){try{lock=await navigator.wakeLock?.request('screen');}catch{}}

  function pause(){if(mode!=='play')return;mode='pause';const at=Math.max(0,pos()+S.delay+off);S.stop(0.02);[...down.values()].forEach(L=>run.release(L,run.t));down.clear();
    ui.innerHTML=`<div class="card"><h2>暂停</h2><button class="btn" id="go">继续 Continue</button><button class="btn alt" id="cal">声音和蟑螂对不准？</button><button class="btn alt" id="out">离开 Leave</button><p class="sub">已经答对的题会留着。<br>Answers you got right are kept.</p></div>`;
    const back=()=>{ui.innerHTML='';mode='load';S.init();let n=3;const tick=()=>{if(mode!=='load')return;if(!n){big('');return play(at);}big(String(n--),'',0);S.sound('tick');setTimeout(tick,750);};tick();};
    $('#go').onclick=back;$('#cal').onclick=()=>calibrate(back);$('#out').onclick=leave;}
  $('#hPause').onclick=pause;
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play')pause();else if(S.ctx){S.stop();S.ctx.suspend();}}else if(S.ctx&&mode!=='play')S.ctx.resume();});
  const leave=()=>{S.stop();S.stopCalm();if(DEMO)menu();else location.href='../quiz.html#hw';};
  const spk=()=>{$('#hSnd').innerHTML=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l6 5V4L7 9z"/>${S.mute?'<path d="M16 9l6 6m0-6l-6 6" stroke="currentColor" stroke-width="2.4"/>':'<path d="M16 8a5 5 0 010 8M18.5 5a9 9 0 010 14" stroke="currentColor" stroke-width="2.2" fill="none"/>'}</svg>`;};
  $('#hSnd').onclick=()=>{S.setMute(!S.mute);spk();};spk();

  /* ---------------- fingers and keys ---------------- */
  function hit(L,ts,id){
    const now=performance.now(),at=ts&&now-ts<250&&now>=ts?ts:now;S.init();slap[L]=now;
    down.set(id,L);run.tap(L,pos(at));take();}
  function up(id,ts){const L=down.get(id);if(L==null)return;down.delete(id);if(mode==='play'){run.release(L,pos());take();}}
  cv.addEventListener('pointerdown',e=>{if(mode!=='play')return;e.preventDefault();const r=cv.getBoundingClientRect();hit(Math.max(0,Math.min(2,Math.floor((e.clientX-r.left)/W*3))),e.timeStamp,e.pointerId);});
  for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>up(e.pointerId));
  const KEYS={d:0,f:1,j:2,arrowleft:0,arrowdown:1,arrowup:1,arrowright:2};
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(mode!=='play'||e.repeat)return;if(k in KEYS){e.preventDefault();hit(KEYS[k],e.timeStamp,'k'+k);}else if(k==='1'||k==='2')useItem(+k-1);else if(k==='escape'||k==='p')pause();});
  addEventListener('keyup',e=>up('k'+e.key.toLowerCase()));

  const ITEM={slipper:['大拖鞋','8 秒，旁边那条路也打得到'],spray:['杀虫剂','一喷，画面上的蟑螂全倒'],cake:['补蛋糕','补回 4 块']};
  function drawItems(){const b=$('#items');b.innerHTML='';for(let i=0;i<2;i++){const x=run.items[i],e=document.createElement('button');if(!x)e.className='none';else{e.append(A.icon(x),ITEM[x][0]);e.setAttribute('aria-label',ITEM[x][0]);e.onpointerdown=v=>{v.preventDefault();v.stopPropagation();useItem(i);};}b.append(e);}}
  function useItem(i){const r=run.use(i,pos());if(r==='full')return judge('蛋糕是满的');if(!r)return;take();drawItems();}

  /* what just happened → pictures, sounds, words */
  function take(){
    for(const o of run.flush()){
      const now=performance.now(),x=o.lane!=null?G.x(o.lane,G.line):W/2;
      if(o.k==='kill'){const n=o.n,p=place(n,run.t),king=n.k==='king';fx.push({f:'flat',n,x:king?W/2:p.x,y:king?G.line-20:n.te&&n.k==='train'?G.line:Math.min(p.y,G.line+30),s:p.s,at:now,rot:(n.id*1.7)%1-0.5});burst(x,G.line,king?40:o.q===0?12:7);
        S.sound(king?'crush':'splat',o.q);if(king){shake=now+500;kingGone=now;buzz(200);big('打扁了！',kingName()+'投降',1600);}else{judge(n.k==='gold'?'黄金 +400':['完美','不错','可以'][o.q],o.q?'':'p');buzz(8);}}
      else if(o.k==='mash'){S.sound('mash',o.n.hits);o.n.sq=now;burst(o.n.k==='king'?G.x(o.lane,G.line):x,G.line-10,4);buzz(8);}
      else if(o.k==='grab'){S.sound('grab');judge('按住！');}
      else if(o.k==='air')S.sound('air');
      else if(o.k==='eat'){S.sound('eat');eatAt=now;judge(o.n.k==='king'?kingName()+'咬了一大口！':'漏掉了','bad');buzz(35);if(o.n.k==='king')kingGone=-now;}
      else if(o.k==='lady'){S.sound('lady');judge('瓢虫不能打！','bad');fx.push({f:'flat',n:o.n,x,y:G.line,s:1,at:now,rot:0});}
      else if(o.k==='slipoff'){S.sound('slip');judge('太早放手','bad');}
      else if(o.k==='heal'){S.sound('heal');judge('补回一块蛋糕','p');}
      else if(o.k==='item'){S.sound(o.x==='cake'?'heal':o.x);if(o.x==='spray')fx.push({f:'mist',at:now});if(o.x==='slipper')big('大拖鞋！','',700);}
      else if(o.k==='dead')lost();
    }
    if(run.combo!==combo0){if(run.combo>combo0){comboAt=performance.now();if([10,30,60,100].includes(run.combo))S.sound('combo');}combo0=run.combo;S.layer(run.combo);}
  }
  const bits=[];
  function burst(x,y,n){for(let i=0;i<n&&bits.length<120;i++){const a=Math.random()*6.3,v=60+Math.random()*190;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,r:2.5+Math.random()*4.5,c:['#b4e23c','#d6f27c','#8cc427','#ffe36b'][i%4],t:0.35+Math.random()*0.3});}}
  function lost(){mode='lost';tries++;calm=Math.min(2,calm+1);S.stop(0.15);S.sound('dead');buzz([60,50,120]);prepare();
    setTimeout(()=>{ui.innerHTML=`<div class="card"><h2>蛋糕被吃光了！</h2><div class="hero" id="he"></div><p class="sub">答对的题都还在。这一段再来一次，蟑螂会少一点。<br>Your answers are safe. Try this part again with fewer bugs.</p><button class="btn" id="go">再打一次</button>${tries>1?`<button class="btn alt" id="skip">${chart.king?'看成绩':'先去答题'}</button>`:''}</div>`;if($('#skip'))$('#skip').onclick=segDone;$('#he').append(A.icon('bug'),A.icon('cake'),A.icon('fat'));$('#go').onclick=()=>{S.init();startSeg(true);};},700);}
  async function segDone(){
    mode='break';S.stop(0.3);hudOn(false);calm=tries=0;
    if(chart.king)return finish();
    const list=brk[seg];seg++;prepare();if(song.map)S.calmRec(chart.rec.from+chart.rec.to);else S.calmOn(song.id);
    for(const [i,q] of list.entries())await ask(q,i===list.length-1);
    startSeg();
  }

  /* ---------------- a question: no clock ---------------- */
  function ask(i,last){return new Promise(done=>{
    const q=quiz.questions[i],n=quiz.questions.length;let busy=false,wrong=0;
    ui.innerHTML=`<div class="card"><div class="qtop"><span>第 ${i+1} 题 / ${n}</span><span>慢慢想，不计时</span></div><p class="q">${esc(q.text)}</p>${q.image?`<img class="qimg" src="${esc(q.image)}" alt="">`:''}
      ${q.type==='fill'?'<input class="fill" id="fill" autocomplete="off" autocapitalize="off" placeholder="写答案 Your answer">':`<div class="opts">${q.options.map((o,k)=>`<button class="opt" data-n="${k+1}"><span class="k" style="--c:${['#ff5d5d','#ffb52e','#2fbf8f','#4f8dff','#9b6bdf'][k%5]}">${'ABCDE'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>`}
      ${q.type==='multi'?'<p class="sub">选出全部正确答案 Choose all correct answers</p>':''}${q.type==='mc'?'':'<button class="btn" id="send">确定 OK</button>'}<p class="msg" id="msg"></p></div>`;
    ui.scrollTop=0;const msg=$('#msg'),opts=[...ui.querySelectorAll('.opt')];
    const say=(t,c)=>{msg.textContent=t;msg.className='msg '+c;};
    async function send(ans,els){
      if(busy)return;busy=true;S.init();say('','');let r;try{r=await api.answer(i,ans);}catch{busy=false;return say('连不上，请再按一次 · Try again','no');}
      if(!r.correct){if(!wrong++)hard.push(i);S.sound('wrong');say('再想想 · Try again','no');if(q.type==='mc')els.forEach(e=>{e.classList.add('wrong');e.disabled=true;});busy=false;return;}
      S.sound('right');els.forEach(e=>e.classList.add('right'));ui.querySelectorAll('.opt,.fill,#send').forEach(e=>e.disabled=true);$('#send')?.remove();asked++;
      say(wrong?'答对了！':'一次就答对！','yes');
      if(!wrong){firstOk++;const x=run.give(),d=document.createElement('div');d.className='gift';d.append(A.icon(x));const t=document.createElement('span');t.innerHTML=`<b>${ITEM[x][0]}</b>${ITEM[x][1]}`;d.append(t);msg.after(d);setTimeout(()=>S.sound('item'),260);}
      const b=document.createElement('button');b.className='btn';b.textContent=last?(seg>=nSeg()?'打蟑螂王！':'继续打蟑螂！'):'下一题';b.onclick=()=>{b.disabled=true;S.init();done();};ui.firstElementChild.append(b);b.scrollIntoView({block:'nearest'});
    }
    if(q.type==='fill'){const f=$('#fill'),go=()=>f.value.trim()&&send(f.value,[f]);$('#send').onclick=go;f.onkeydown=e=>{if(e.key==='Enter')go();};}
    else if(q.type==='multi'){opts.forEach(b=>b.onclick=()=>{b.classList.toggle('sel');S.sound('tap');});$('#send').onclick=()=>{const s=opts.filter(b=>b.classList.contains('sel'));if(s.length)send(s.map(b=>+b.dataset.n),s);};}
    else opts.forEach(b=>b.onclick=()=>send([+b.dataset.n],[b]));
  });}

  /* ---------------- the end ---------------- */
  const STAR='<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>';
  function finish(){
    const a=run.accuracy,st=E.stars(a),key=best0(song),old=store.get(key,0),pct=Math.round(a*100);store.set(key,Math.max(old,run.score));
    const brag=[[run.best>=30,`${run.best} 连击`,'手又快又稳'],[pct>=85,`准度 ${pct}%`,'拍子抓得很准'],[asked>0&&firstOk===asked,`${firstOk} 题全部一次答对`,'头脑比拖鞋快'],[run.perfect>=20,`${run.perfect} 次完美`,'刚刚好踩在拍子上']].filter(x=>x[0]);
    const [,b,s]=brag.length?brag[Math.floor(Math.random()*brag.length)]:[0,`打扁 ${run.kills} 只蟑螂`,'厨房干净多了'];
    const weak=[...new Set(hard)].slice(0,3).map(i=>quiz.questions[i].text);
    S.sound('win');mode='end';
    ui.innerHTML=`<div class="card"><h2>${kingName()}${kingGone>0?'被打扁了！':'逃走了！'}</h2><div class="stars">${[1,2,3].map(i=>STAR.replace('<svg',`<svg class="${i<=st?'on':''}"`)).join('')}</div>
      <div class="pts">${run.score}<small>${run.score>old?(old?`新纪录！比上次多 ${run.score-old}`:'第一个纪录！'):`最高纪录 ${old}`}</small></div>
      <div class="brag"><b>${esc(b)}</b>${esc(s)}</div>
      ${weak.length?`<div class="again"><b>再练这几题</b>${weak.map(t=>`<p>· ${esc(t)}</p>`).join('')}</div>`:''}
      ${DEMO||replay?'':'<p class="msg yes">功课交好了！Homework handed in.</p>'}<button class="btn" id="go">再玩一次</button>${DEMO?'':'<button class="btn alt" id="out">回到我的功课</button>'}</div>`;
    $('#go').onclick=()=>{if(!DEMO){replay=true;}quiz.step=0;menu();};if($('#out'))$('#out').onclick=leave;
  }

  /* ---------------- menu ---------------- */
  let hear=0;
  async function listen(){   // the chorus of the chosen song
    const my=++hear;S.init();S.stop(0.05);
    try{const ch=E.build(song.map?song:song.id,...(song.hook==='A'?[2,3]:[1,2]),1,1),b=await S.render(ch);if(my===hear&&mode==='menu'){S.play(b,ch.lead);S.layer(30);}}catch{}
  }
  function menu(){
    mode='menu';hudOn(false);big('');S.stopCalm();run=null;chart=null;
    const best=s=>store.get(best0(s),0),list=mine?[...E.SONGS,mine]:E.SONGS;
    ui.innerHTML=`<div class="card"><h1><img src="./img/logo.webp" width="900" height="420" alt="节拍打蟑螂 ROACH BEAT"></h1>
      <div class="lab">选一首歌（点了可以听）</div><div class="songs">${list.map(s=>`<button class="song${s===song?' sel':''}${s.map?' mine':''}" data-s="${esc(s.id)}"><span class="bars"><i></i><i></i><i></i></span><span><b>${esc(s.name)}</b><small>${s.tag}</small></span><span class="best">${best(s)||''}</span></button>`).join('')}</div>
      <button class="btn alt own" id="own">🎵 ${mine?'换另一首歌':'放我的歌 My own song'}</button><input type="file" id="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" hidden>${song===mine&&mine?'<button class="btn alt own" id="tapit">拍子不准？跟着歌拍几下</button>':''}
      <div class="lab">难度</div><div class="diff">${E.DIFF.map((d,i)=>`<button data-d="${i}" class="${i===diff?'on':''}">${d.name}</button>`).join('')}</div>
      <button class="btn" id="go">开打！</button><button class="btn alt" id="cal">用蓝牙耳机？先对一对拍子</button>
      <p class="sub">${esc(quiz.title)} · ${quiz.questions.length-quiz.step} 题</p></div>`;
    const mark=()=>ui.querySelectorAll('.song').forEach(b=>b.classList.toggle('on',b.dataset.s===song.id));mark();
    ui.querySelectorAll('.song').forEach(b=>b.onclick=()=>{const was=song;song=list.find(s=>s.id===b.dataset.s);if(!song.map)store.set('song',song.id);if((song===mine)!==(was===mine)){const y=ui.scrollTop;menu();ui.scrollTop=y;}mark();listen();});
    $('#own').onclick=()=>$('#file').click();$('#file').onchange=e=>{const f=e.target.files[0];if(f)ownSong(()=>f.arrayBuffer(),f.name.replace(/\.\w+$/,''),f.size);};
    if($('#tapit'))$('#tapit').onclick=()=>{hear++;tapAlong();};
    ui.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{diff=+b.dataset.d;store.set('diff',diff);S.init();S.sound('tap');ui.querySelectorAll('[data-d]').forEach(x=>x.classList.toggle('on',x===b));ui.querySelectorAll('.song').forEach(x=>x.querySelector('.best').textContent=best(list.find(s=>s.id===x.dataset.s))||'');});
    $('#cal').onclick=()=>{hear++;calibrate(menu);};
    $('#go').onclick=()=>{hear++;S.init();S.stop(0.1);
      seed=Math.floor(Math.random()*1e6);brk=E.breaks(quiz.step,quiz.questions.length);seg=0;calm=tries=0;firstOk=0;asked=0;hard=[];run=new E.Run();prepare();S.renderCalm?.(song.id);
      if(store.get('seen',0))return startSeg();store.set('seen',1);how(startSeg);};
  }
  /* the player's own MP3: opened on this phone, never uploaded */
  let mine=null;
  async function ownSong(get,name,size=0){
    hear++;S.init();S.stop(0.05);ui.innerHTML='<div class="card"><h2>正在听这首歌…</h2><p class="sub">找出它的拍子，要几秒。<br>歌只留在这部机，不会上传。</p></div>';
    const no=t=>{song=E.SONGS[0];mine=null;ui.innerHTML=`<div class="card"><h2>这首歌用不了</h2><p class="sub">${t}</p><button class="btn" id="go">回去选歌</button></div>`;$('#go').onclick=menu;};
    if(size>40e6)return no('文件太大（超过 40 MB），请换一个 MP3。');
    try{const map=await S.load(await get());mine={id:'mine-'+name,name,tag:'我的歌 · '+map.bpm+' 拍',map,hook:'B'};E.piece(map,0,1);}
    catch(e){return no(e.message==='SHORT'?'太短了，或者听不出拍子。请选一首至少 30 秒的歌。':'打不开这个文件。请用 MP3。<br>Spotify、Apple Music、YouTube Music 里下载的歌有锁，不能用。');}
    song=mine;menu();listen();
  }
  /* the player taps the beat of the song; that tells beat.js how fast it is and where the beats sit */
  function tapAlong(){
    ui.innerHTML='<div class="card"><h2>跟着歌拍</h2><button class="tapme" id="t">拍</button><p class="msg" id="msg">像拍手那样，一拍一下，拍 12 下</p><button class="btn alt" id="x">取消</button></div>';mode='cal';
    const ch=E.build(song,1,2,1,1);let z=0,ds=[],live=true;const stop=()=>{live=false;S.stop();};
    $('#x').onclick=()=>{stop();menu();};
    S.render(ch).then(b=>{if(live){z=S.play(b,ch.lead);sync(true);}});
    $('#t').onpointerdown=async e=>{e.preventDefault();if(!z||!live)return;sync();const now=performance.now(),at=now-e.timeStamp<250&&now>=e.timeStamp?e.timeStamp:now;ds.push(at/1000+base-z-S.delay-off-ch.lead+ch.rec.from);$('#msg').textContent=`${ds.length} / 12`;
      if(ds.length<12)return;stop();$('#msg').textContent='重新排蟑螂…';
      const gaps=ds.slice(1).map((t,i)=>t-ds[i]).sort((a,b)=>a-b),bpm=60/gaps[5];
      if(bpm<45||bpm>220){$('#msg').textContent='拍得太快或太慢，请再试一次。';$('#x').textContent='再试';$('#x').onclick=tapAlong;return;}
      try{mine.map=await S.hear({bpm,times:ds});mine.tag='我的歌 · '+mine.map.bpm+' 拍';}catch{}menu();listen();};
  }
  function how(next){
    ui.innerHTML=`<div class="card"><h2>怎么玩</h2><p class="sub">蟑螂走到盘子上的那一刻，拍那条路。<br>Tap the lane when a bug reaches the plate.</p><div class="how" id="hw"></div><p class="sub">漏掉的蟑螂会偷吃蛋糕。每段歌后有题目，不计时，一次答对送道具。</p><button class="btn" id="go">知道了</button></div>`;
    for(const [k,t] of [['fat','肥蟑螂<br>连拍几下'],['train','戴头灯的<br>按住不放'],['lid','锅盖<br>打两下'],['twin','双胞胎<br>两只一起打'],['fly','会飞的<br>会换路'],['ninja','忍者<br>会消失'],['gold','黄金<br>加很多分'],['lady','瓢虫<br>不能打']]){const d=document.createElement('div');d.append(A.icon(k));d.insertAdjacentHTML('beforeend',t);$('#hw').append(d);}
    $('#go').onclick=()=>next();
  }
  /* tap along with 12 ticks: the middle of the differences is how late the sound arrives */
  async function calibrate(back){
    S.init();S.stop();mode='cal';ui.innerHTML=`<div class="card"><h2>跟着「嗒」声拍</h2><button class="tapme" id="t">拍</button><p class="msg" id="msg">听到一声，拍一下</p><button class="btn alt" id="x">取消</button></div>`;
    let live=true;$('#x').onclick=()=>{live=false;S.stop();back();};
    const gap=0.6,N=12,ev=Array.from({length:N},(_,i)=>({i:'stick',t:0.6+i*gap,v:1})),b=await S.render({ev,end:0.6+N*gap,style:'edm',s16:0.1});if(!live)return;
    const z=S.play(b,0),ds=[];sync(true);
    $('#t').onpointerdown=e=>{e.preventDefault();sync();const now=performance.now(),at=now-e.timeStamp<250&&now>=e.timeStamp?e.timeStamp:now,p=at/1000+base-z-S.delay-0.6;const k=Math.round((p-0.1)/gap);if(k>=0&&k<N)ds.push(p-k*gap);$('#msg').textContent=`${Math.min(ds.length,N)} / ${N}`;};
    setTimeout(()=>{if(!live)return;live=false;ds.sort((a,b)=>a-b);const m=ds[ds.length>>1];
      if(ds.length<6){$('#msg').textContent='拍得太少，再试一次。';$('#x').textContent='再试';$('#x').onclick=()=>calibrate(back);return;}
      off=Math.max(-0.1,Math.min(0.4,m));store.set('offset',off);$('#msg').textContent=`对好了（${Math.round(off*1000)} 毫秒）`;$('#msg').className='msg yes';$('#x').textContent='好';$('#x').onclick=back;},(0.6+N*gap+0.5)*1000);
  }
  function fail(t,again){mode='fail';ui.innerHTML=`<div class="card"><h2>${esc(t)}</h2><button class="btn" id="go">再试一次</button><button class="btn alt" id="out">离开</button></div>`;$('#go').onclick=again;$('#out').onclick=()=>location.href='../quiz.html#hw';}

  /* ---------------- drawing ---------------- */
  function place(n,t){
    // whatever a bug does on the way, at its moment (p=1) it stands on its own plate
    const p=1-(n.t-t)/chart.fall,held=n.need&&!n.st&&t>n.t,q=held?1:n.k==='skate'?(p<0.6?p*0.55:0.33+(p-0.6)*1.675):p,y=G.top+(G.line-G.top)*q;let lane=n.lane,lift=0;
    if(n.k==='hop'&&p<1)lift=Math.abs(Math.sin((n.t-t)/(chart.s16*4)*Math.PI))*1.3;
    if(n.k==='dizzy'&&p<1)lane+=Math.sin((1-p)*17)*0.3*Math.min(1,(1-p)*3);
    if(n.k==='fly'){const m=Math.max(0,Math.min(1,(p-0.35)/0.3)),e=m*m*(3-2*m);lane=n.from+(n.lane-n.from)*e;lift=Math.sin(m*Math.PI);}
    return {x:n.k==='king'?W/2:G.x(lane,y),y:y-lift*30,s:G.s(y)*(1+lift*0.25),p,lift};
  }
  let last=0,slow=0;
  function frame(now){
    requestAnimationFrame(frame);const dt=Math.min(0.05,(now-last)/1000);
    if(last&&mode==='play'&&!document.hidden){slow+=((now-last>24)?1:-0.5);slow=Math.max(0,slow);if(slow>50&&qual>0.6){qual*=0.75;slow=0;resize();}}
    last=now;g.setTransform(dpr,0,0,dpr,0,0);
    if(now<shake)g.translate((Math.random()-.5)*8*(shake-now)/500,(Math.random()-.5)*8*(shake-now)/500);
    g.drawImage(bg,0,0,W,H);
    if(!chart||!run){idle(now);return;}
    let t=run.t;
    if(mode==='play'){sync();t=pos(now);run.step(t);take();if(mode==='play'&&t>chart.end)segDone();}
    const beat=chart.s16*4,bi=chart.beats&&t>=chart.lead?chart.beats.findIndex(b=>b>t):-1,ph=bi>0?(t-chart.beats[bi-1])/(chart.beats[bi]-chart.beats[bi-1]):((t-chart.lead)/beat%1+1)%1,pulse=Math.pow(1-ph,3),fr=Math.floor(t/chart.s16/1)&3;
    // lights that come with the combo
    const heat=Math.min(1,run.combo/40);if(heat>0.2&&mode==='play'){g.globalCompositeOperation='lighter';for(let i=0;i<3;i++){g.globalAlpha=heat*0.16*(0.4+pulse);g.fillStyle=A.LANE[i];const x=G.x(i,G.top),sw=Math.sin(t*1.3+i*1.8)*W*0.22;g.beginPath();g.moveTo(x-6,G.top-16);g.lineTo(x+6,G.top-16);g.lineTo(x+sw+W*0.16,H);g.lineTo(x+sw-W*0.16,H);g.fill();}g.globalAlpha=1;g.globalCompositeOperation='source-over';}
    // the plates answer the beat and the finger
    for(let i=0;i<3;i++){const x=G.x(i,G.line),on=[...down.values()].includes(i),r=G.lw*(0.41+pulse*0.04);g.strokeStyle=A.LANE[i];g.lineWidth=on?9:3+pulse*3;g.globalAlpha=on?1:0.35+pulse*0.5;g.beginPath();g.ellipse(x,G.line,r,r*0.86,0,0,7);g.stroke();
      if(on){g.globalAlpha=0.16;g.fillStyle=A.LANE[i];g.beginPath();g.moveTo(G.x(i-.5,G.top),G.top);g.lineTo(G.x(i+.5,G.top),G.top);g.lineTo(G.x(i+.5,H),H);g.lineTo(G.x(i-.5,H),H);g.fill();}}
    g.globalAlpha=1;
    if(run.combo>2){const y=G.top+(G.line-G.top)*0.36,k=1+Math.max(0,1-(now-comboAt)/140)*0.22;g.textAlign='center';g.fillStyle=run.combo>=30?'#ffd23e':run.combo>=10?'#ffe9a8':'#d8f3f2';g.globalAlpha=0.42;g.font=`700 ${Math.round(96*k)}px Fredoka,sans-serif`;g.fillText(run.combo,W/2,y);g.font='400 24px "ZCOOL KuaiLe",sans-serif';g.fillText('连击',W/2,y+30);g.globalAlpha=1;}   // on the table, under the bugs
    const size=G.lw*0.78;
    // the king watches from the cupboard until it is his turn
    if(chart.king&&!kingGone){const k=run.notes.find(n=>n.k==='king');if(k&&t<k.t-chart.fall){A.bug(g,'king',fr,k.v,W/2+Math.sin(t*1.6)*W*0.2,G.top+14,size*0.95,0,1+pulse*0.06,1-pulse*0.06);}}
    // a hit: light and a ring on the plate
    for(const f of fx)if(f.f==='flat'&&f.n.k!=='lady'){const a=(now-f.at)/320;if(a<1){const R=size*(f.n.k==='king'?2.4:1)*(0.45+a*0.75),m=g.createRadialGradient(f.x,f.y,0,f.x,f.y,R);m.addColorStop(0,`rgba(255,246,190,${0.75*(1-a)})`);m.addColorStop(1,'rgba(255,246,190,0)');g.fillStyle=m;g.fillRect(f.x-R,f.y-R,R*2,R*2);g.strokeStyle=f.n.q===0?`rgba(255,236,130,${1-a})`:`rgba(255,255,255,${0.8*(1-a)})`;g.lineWidth=7*(1-a)+1;g.beginPath();g.ellipse(f.x,f.y,R,R*0.86,0,0,7);g.stroke();}}
    for(const f of fx)if(f.f==='flat'){const a=(now-f.at)/(f.n.k==='king'?2200:620);if(a<1){g.globalAlpha=Math.min(1,(1-a)*2);A.splat(g,f.n.k,f.n.v,f.x,f.y,size*f.s*(f.n.k==='king'?2.3:f.n.k==='fat'?1.45:1.1)*(a<0.08?0.75+a*4:1.07),f.rot);}}
    g.globalAlpha=1;
    for(let i=run.notes.length-1;i>=0;i--){
      const n=run.notes[i];if(n.st===2)continue;const p=place(n,t);if(p.p<0&&!(n.te&&n.st===1)||p.p>1.34&&!n.need&&n.k!=='train')continue;if(n.st===3&&n.kt&&t-n.kt>0.55)continue;
      const bob=1+pulse*0.07,s=size*p.s;
      if(n.k==='train'){const tail=t-(n.te-n.t),step=0.13*chart.fall/1.5;   // a line of bugs on each other's tail
        for(let q=tail;q<t-step*0.6;q+=step){const o=1-(n.t-q)/chart.fall;if(o<0||n.st===1&&o>1||o>1.3)continue;const y=G.top+(G.line-G.top)*o;A.bug(g,'part',(fr+Math.round(q/step))&3,0,G.x(n.lane,y),y,size*G.s(y)*0.92);}
        const o=n.st===1?1:p.p;if(o<=1.3){const y=G.top+(G.line-G.top)*o,x=G.x(n.lane,y);if(n.st===1){A.splat(g,'train',0,x,y,size*1.05,0);if(Math.random()<0.35)burst(x,y,1);}else A.bug(g,'train',fr,0,x,y,size*G.s(y),0,bob,2-bob);}
        continue;}
      if(n.need){const sq=Math.max(0,1-(now-(n.sq||0))/130),k=n.k==='king'?2.15*Math.min(1,0.5+p.p*0.5):n.k==='lid'?1.1:1.5;A.bug(g,n.k,fr,n.k==='king'?n.v:0,p.x,p.y-(n.k==='king'?s*0.35:0),s*k,Math.sin(t*18)*0.05*(p.p>=1?1:0),1+sq*0.25,1-sq*0.3);
        if(p.p>0.2){const left=n.need-n.hits,y=p.y-s*(n.k==='king'?1.5:0.98);g.font=`700 ${n.k==='king'?34:24}px Fredoka,sans-serif`;g.textAlign='center';g.lineWidth=6;g.strokeStyle='#3b1d10';g.fillStyle='#ffe36b';g.strokeText('×'+left,p.x,y);g.fillText('×'+left,p.x,y);}
        if(n.k==='king'&&p.p>=1&&!n.said){n.said=1;big('狂拍！','全部手指一起来',1200);}continue;}
      if(p.lift>0){g.fillStyle='rgba(60,25,10,.2)';g.beginPath();g.ellipse(p.x,p.y+p.lift*34+s*0.3,s*0.28,s*0.1,0,0,7);g.fill();}
      if(n.k==='twin'&&!n.v){const m=run.notes.find(o=>o.k==='twin'&&o.v&&o.t===n.t);if(m&&m.st===n.st){const e=place(m,t),d=Math.sign(e.x-p.x)*s*0.3;g.strokeStyle='#ff5d9e';g.lineWidth=s*0.07;g.lineCap='round';g.beginPath();g.moveTo(p.x+d,p.y);g.quadraticCurveTo((p.x+e.x)/2,p.y+s*0.3,e.x-d,e.y);g.stroke();}}   // the twins hold a rope
      if(n.k==='skate'&&p.p>0.6&&p.p<1){g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;for(const d of [-0.3,0,0.3]){g.beginPath();g.moveTo(p.x+d*s,p.y-s*0.6);g.lineTo(p.x+d*s,p.y-s*(0.85+Math.abs(d)));g.stroke();}}
      if(n.k==='ninja'){const a=Math.max(0.06,Math.min(1,Math.abs(p.p-0.5)*9-0.6));g.globalAlpha=a;if(a<1&&a>0.06){g.fillStyle='rgba(120,130,170,.35)';for(let i=0;i<5;i++){g.beginPath();g.arc(p.x+Math.cos(i*1.26)*s*0.3,p.y+Math.sin(i*1.26)*s*0.26,s*0.24*(1-a*0.5),0,7);g.fill();}}}
      A.bug(g,n.k,fr+n.id,n.v,p.x,p.y,s,Math.sin(t*9+n.id)*(n.k==='dizzy'?0.3:0.07),bob,2-bob);g.globalAlpha=1;
    }
    const slip=run.slip(t);
    for(let i=0;i<3;i++){const a=(now-slap[i])/170;if(a<1){g.globalAlpha=a<0.55?1:1-(a-0.55)/0.45;A.slipper(g,i,G.x(i,G.line)+G.lw*0.12,G.line+G.lw*0.12,G.lw*(slip?1.6:0.95),0.32-Math.min(1,a*4)*0.22,a<0.2?1.35-a*1.75:1);g.globalAlpha=1;}}
    for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t-=dt;if(b.t<=0){bits.splice(i,1);continue;}b.vy+=620*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;g.globalAlpha=Math.min(1,b.t*4);g.fillStyle='rgba(8,30,20,.35)';g.beginPath();g.arc(b.x+1.5,b.y+3,b.r,0,7);g.fill();g.fillStyle=b.c;g.beginPath();g.arc(b.x,b.y,b.r,0,7);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(b.x-b.r*0.3,b.y-b.r*0.35,b.r*0.3,0,7);g.fill();}g.globalAlpha=1;
    for(const f of fx)if(f.f==='mist'){const a=(now-f.at)/1100;if(a<1){g.fillStyle=`rgba(190,245,222,${0.75*(1-a)})`;for(let i=0;i<14;i++){g.beginPath();g.arc(W*((i*0.37)%1),H*(0.85-a*0.6-((i*0.23)%0.3)),W*(0.12+a*0.2),0,7);g.fill();}}}
    if(fx.length>60)fx.splice(0,30);
    A.cake(g,W/2,H-H*0.075,W*0.44,run.hp,C.HP,now-eatAt<350?Math.sin(now/22)*0.06:pulse*0.012);
    if(chart.fresh&&t<chart.lead){const q=G.lw*1.4*Math.min(1,0.4+Math.max(0,t)*4);g.fillStyle='#fff6e3';g.strokeStyle='#ffb52e';g.lineWidth=6;g.beginPath();g.arc(W/2,H*0.21,q*0.6,0,7);g.fill();g.stroke();A.bug(g,chart.fresh,fr,0,W/2,H*0.21,q,Math.sin(t*8)*0.1,1,1);
      g.font='700 16px "Noto Sans SC",sans-serif';g.textAlign='center';g.lineWidth=6;g.strokeStyle='#3b1d10';g.fillStyle='#fff';g.strokeText(NEW[chart.fresh][1],W/2,H*0.36+196);g.fillText(NEW[chart.fresh][1],W/2,H*0.36+196);}
    if(slip&&mode==='play'){g.fillStyle='#ffb52e';g.fillRect(0,G.line+G.lw*0.55,W*(run.slipT-t)/C.SLIPPER,5);}
    if(mode==='play'){
      const c=t<chart.lead?Math.max(0,Math.floor(t/beat/2)):9;if(c!==countShown){countShown=c;if(c<3)big(String(3-c),chart.king?`${kingName()}来了！打掉手下，最后一起狂拍`:chart.fresh?`新来的：${NEW[chart.fresh][0]}`:'准备拍盘子 Get ready',0);else if(c===3)big('打！','',700);}
      $('#hScore').textContent=run.score;const m=E.mult(run.combo);$('#hMult').textContent=m>1?'×'+m:'';$('#hSeg').textContent=chart.king?kingName():`第 ${seg+1} 段 / ${nSeg()}`;$('#hBar').style.width=Math.max(0,Math.min(100,(t-chart.lead)/(chart.end-chart.lead)*100))+'%';
    }
  }
  function idle(now){const t=now/1000,size=G.lw*0.78;for(let i=0;i<7;i++){const p=(t*0.14+i*0.37)%1.25,y=G.top+(G.line-G.top)*p;A.bug(g,['bug','ninja','bug','lady','gold','fly','skate'][i],Math.floor(t*9)+i,i%3,G.x((i*2)%3,y),y,size*G.s(y),Math.sin(t*7+i)*0.08);}A.cake(g,W/2,H-H*0.075,W*0.42,C.HP,C.HP,0);}

  /* ---------------- start ---------------- */
  async function boot(){
    if(!me){ui.innerHTML='<div class="card"><h2>先选你的名字</h2><p class="sub">Pick your name first</p><button class="btn" id="go">去选名字</button></div>';$('#go').onclick=()=>location.href='../quiz.html#hw';return;}
    try{quiz=await api.start();}catch(e){return fail(String(e.message).includes('LUMI')?'这份练习没有开放。':'连不上，请检查网络。',boot);}
    replay=!DEMO&&(quiz.done||quiz.step>=quiz.questions.length);if(replay)quiz.step=0;menu();
    const t=qs.get('try');if(t&&/^[\w-]+$/.test(t))ownSong(async()=>{const r=await fetch(`./music/${t}.mp3`);if(!r.ok)throw Error('file');return r.arrayBuffer();},qs.get('name')||t);   // from music.html
  }
  if(qs.has('local'))window.__roach={get run(){return run;},get chart(){return chart;},get mode(){return mode;},get seg(){return seg;},pos,geo:G,skip(){run.t=chart.end;zero-=chart.end-pos();}};   // for the test script
  resize();requestAnimationFrame(frame);boot();
})();
