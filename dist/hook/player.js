/* Hook Rush — the student's phone. Moves its own player at once, sends short messages to the teacher's computer,
   and draws everyone else from the teacher's snapshots (smoothed), so a slow phone only stutters for itself. */
(()=>{
  'use strict';
  const G=window.HookGame,C=G.C,N=G.ANIMALS.length,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?G.createLocalNet():G.createNet(window.STUDYLOG_CLOUD||{});
  const $=s=>document.querySelector(s),ui=$('#ui'),cv=$('#cv'),ctx=cv.getContext('2d');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store=(k,v,s=localStorage)=>{try{if(v===undefined)return s.getItem(k);s.setItem(k,v);}catch{}};
  let myId=store('lumi-hook-id',undefined,sessionStorage);
  if(!myId){myId='p'+Math.random().toString(36).slice(2,10);store('lumi-hook-id',myId,sessionStorage);}
  let myName=store('lumi-hook-name')||'';
  // Everyone starts as a random animal; arrows on the name screen (or a tap in the lobby) pick another.
  let myAv=Number(store('lumi-hook-av'));if(!(Number.isInteger(myAv)&&myAv>=0&&myAv<N)){myAv=Math.floor(Math.random()*N);store('lumi-hook-av',String(myAv));}
  let room=null,up='',S=null,recvAt=0,off=null,lastPh='',mine=null,joinedAt=0,kicked=false,lastSnapAt=0;
  // host = the id of the teacher page whose room I picked. Messages carry it, and anything from another page is ignored,
  // so an old teacher page left open somewhere with the same room number can't catch me. If my page goes quiet for 8 s
  // while another one keeps talking on this room (the teacher closed the tab and opened a new one), I follow the new one.
  let host='',otherHost='',otherAt=0;
  const qs=[],disp=new Map(),me={x:0,y:0,fx:1,fy:0,placed:false};
  if(local)window.__phoneMe=me;   // test scripts (?local only) can place this student
  let myHooks=[],shownQn=-1,lastRs=null,answerSent=0,lastNeed=0,lastFx=-1,lastCards='',usedAt=0;
  G.pressFeedback();

  let lastSend=0;
  const send=(m)=>{lastSend=performance.now();return net.post(up,'u',host?{...m,id:myId,to:host}:{...m,id:myId});};
  const now=()=>performance.now();
  const gameNow=()=>!S?0:S.ph==='play'?now()+off:S.t;
  const teamOf=i=>C.TEAMS[i]||C.TEAMS[0];
  const head=sub=>`<h1 class="logo">勾题大作战</h1><p class="logo-en">${sub}</p>`;
  const pet=(av,size,team=-1)=>G.animalIcon(av,size,team);
  const SOUND_ON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';
  const SOUND_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  // Music + effects: a speaker with a little note.
  const SOUND_ALL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5v5h3.2L10.5 18.5v-13L6.2 9.5z" fill="currentColor"/><path d="M14 8.5a4.2 4.2 0 0 1 0 7"/><path d="M18.5 16.5V5.5l3 1" /><circle cx="17" cy="17" r="1.8" fill="currentColor"/></svg>';
  const SOUND={all:[SOUND_ALL,'音乐＋音效'],sfx:[SOUND_ON,'只有音效'],off:[SOUND_OFF,'静音']};
  const HA=window.HookAudio;HA?.setup({key:'lumi-hook-sound',music:0.35});   // phones: music softer than the effects

  /* ── 1. Find the teacher's room ── */
  const rooms=new Map();let roomTimer=null;
  function findRooms(){
    if(qp.get('r'))return askName(qp.get('r'),qp.get('h')||'');
    // Rooms announce themselves every 2 s. Only redraw the list while the student is still choosing a room —
    // once a room is picked (name screen), the list must never come back over it.
    net.join('hook-lobby',(ev,p)=>{if(ev==='room'&&p?.room){rooms.set(String(p.room)+'|'+(p.hid||''),{...p,room:String(p.room),at:Date.now()});drawRooms();}});
    clearInterval(roomTimer);drawRooms();roomTimer=setInterval(drawRooms,2000);
  }
  function drawRooms(){
    if(room)return;
    const best=new Map(),score=x=>(x.vis?4:0)+(x.v?2:0)+(x.n>0?1:0);
    for(const r of rooms.values()){if(Date.now()-r.at>=6000||r.ph==='closed')continue;const o=best.get(r.room);
      if(!o||score(r)>score(o)||(score(r)===score(o)&&(r.t0||0)>(o.t0||0)))best.set(r.room,r);}
    const list=[...best.values()].sort((a,b)=>a.room<b.room?-1:1),down=net.downFor()>4000;
    const key='rooms:'+(down?'down':list.map(r=>r.room+'/'+r.n+'/'+(r.hid||'')).join(','));if(ui.dataset.key===key)return;ui.dataset.key=key;
    ui.innerHTML=`<div class="screen room-cover"><div class="box"><div class="cover-art" aria-hidden="true"></div>${head('Hook Rush')}<div class="sheet">
      ${list.length?`<p class="sub">点老师的房间 Tap your teacher's room</p><div class="room-list">${list.map(r=>`<button class="room" data-room="${esc(r.room)}" data-hid="${esc(r.hid||'')}"><span>房间 ${esc(r.room)}</span><small>${r.n} 人</small></button>`).join('')}</div>`
        :down?`<img class="wait-pet" src="${pet(myAv,96)}" alt=""><p class="sub"><b class="warn">连不上网络</b><br>请检查 Wi-Fi 或流量<br><small>Can't connect. Check your internet.</small></p>`
        :`<img class="wait-pet" src="${pet(myAv,96)}" alt=""><p class="sub dots">等老师开房间 Waiting for the teacher</p>`}</div></div></div>`;
    ui.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>askName(b.dataset.room,b.dataset.hid));
  }
  /* ── 2. Pick an animal and type your name ── */
  function askName(code,hid){
    clearInterval(roomTimer);room=String(code);host=hid||'';ui.dataset.key='';
    ui.innerHTML=`<div class="screen"><div class="box wide">${head('房间 '+esc(room))}<div class="sheet two">
      <div class="pick"><button class="arrow" id="prev" data-quiet aria-label="上一只 Previous">‹</button>
        <div class="pet"><img id="pet" src="${pet(myAv,104)}" alt=""><span id="petName"></span></div>
        <button class="arrow" id="next" data-quiet aria-label="下一只 Next">›</button></div>
      <div><p class="sub">打你的名字 Your name</p><input class="field" id="name" maxlength="16" autocomplete="off" value="${esc(myName)}" placeholder="名字 Name">
      <button class="big-btn" id="go">加入 Join</button>${qp.get('r')?'':'<p class="again"><button class="ghost" id="back">换房间 Other room</button></p>'}</div></div></div></div>`;
    const input=$('#name'),go=$('#go'),img=$('#pet');
    const showPet=()=>{const A=G.ANIMALS[myAv];img.src=pet(myAv,104);$('#petName').textContent=`${A.zh} ${A.en}`;img.classList.remove('boing');void img.offsetWidth;img.classList.add('boing');};
    const turn=d=>{G.sfx.unlock();G.sfx.pop();myAv=(myAv+d+N)%N;store('lumi-hook-av',String(myAv));showPet();};
    $('#prev').onclick=()=>turn(-1);$('#next').onclick=()=>turn(1);img.onclick=()=>turn(1);showPet();
    const ok=()=>{go.disabled=!input.value.trim();};input.oninput=ok;ok();
    input.onkeydown=e=>{if(e.key==='Enter'&&input.value.trim())go.click();};
    go.onclick=()=>{myName=input.value.trim().slice(0,16);store('lumi-hook-name',myName);G.sfx.unlock();goFullscreen();joinRoom();};
    $('#back')&&($('#back').onclick=()=>{room=null;findRooms();});
    if(!('ontouchstart' in window))input.focus();
  }
  function goFullscreen(){
    if(!matchMedia('(pointer:coarse)').matches)return;
    const el=document.documentElement;
    try{(el.requestFullscreen?.({navigationUI:'hide'})||Promise.reject()).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}catch{}
  }
  /* ── 3. Join and listen ── */
  function joinRoom(){
    net.leave('hook-lobby');up=`hook-${room}-u`;joinedAt=now();
    const mineHost=p=>!p?.hid||!host||p.hid===host;
    net.join(`hook-${room}`,(ev,p)=>{if(ev==='snap')onSnap(p);else if(ev==='q'){if(mineHost(p))onQuestions(p);}else if(ev==='closed'){if(mineHost(p))closed();}});
    send({k:'join',name:myName,av:myAv});
    waiting('正在加入 Joining');
  }
  function waiting(text){ui.dataset.key='';ui.innerHTML=`<div class="screen"><div class="box">${head('房间 '+esc(room))}<div class="sheet"><img class="wait-pet" src="${pet(myAv,96)}" alt=""><p class="sub dots">${esc(text)}</p></div></div></div>`;}
  function message(text,btn,fn){ui.dataset.key='';ui.innerHTML=`<div class="screen"><div class="box">${head('Hook Rush')}<div class="sheet"><p class="sub">${text}</p><button class="big-btn" id="again">${btn}</button></div></div></div>`;$('#again').onclick=fn;}
  function closed(){message('老师已经关掉房间。<br>The room is closed.','重新找房间 Find a room',()=>location.reload());setPlaying(false);}
  // Keep telling the teacher we are here (also rejoins after the teacher's page reloads). Only after pressing Join.
  setInterval(()=>{if(!up||kicked||now()-joinedAt<1200)return;
    if(!mine)send({k:'join',name:myName,av:myAv});else if(now()-lastSend>4000)send({k:'hi'});},1500);
  // Closing the page tells the teacher's computer right away, so the name disappears instead of standing there frozen.
  // (Switching to another app only goes quiet: after 10 s the student is taken off, and comes back by themselves on return.)
  addEventListener('pagehide',()=>{if(up&&!kicked&&mine)send({k:'bye'});});
  setInterval(()=>{$('#net').classList.toggle('hidden',!room||!S||kicked||now()-lastSnapAt<4000||S.ph==='end');},1000);

  function onQuestions(p){for(const [i,q] of p.items||[])qs[i]=q;if(mine?.st===1&&shownQn===-2)showQuestion();}
  function onSnap(raw){
    if(kicked)return;
    if(raw.hid){const t0=now();
      if(!host)host=raw.hid;
      else if(raw.hid!==host){otherHost=raw.hid;otherAt=t0;
        if(t0-Math.max(lastSnapAt,joinedAt)<8000)return;   // still hearing my own teacher page (or just joined): ignore the other one
        host=raw.hid;mine=null;}}   // my page went quiet and a new one runs this room: follow it (I'll rejoin)
    const s=G.unpack(raw),t=now();lastSnapAt=t;
    if(s.k?.includes(myId)){kicked=true;setPlaying(false);message('老师把你移出了房间。<br>The teacher removed you.','再加入 Join again',()=>location.reload());return;}
    if(s.ph!==lastPh){off=null;phaseChange(lastPh,s.ph,s);lastPh=s.ph;}
    const cand=s.t-t;off=off==null?cand:Math.max(cand,off-4);
    S=s;recvAt=t;if(s.fn&&s.ph==='play')hadFinal=true;if(s.ph==='count'){hadFinal=false;revealAt=0;}
    const m=s.p.find(p=>p.id===myId);
    if(!m){mine=null;return;}
    const first=!mine,wasFlying=!!mine?.kb;mine=m;
    // Just landed after a knock-back: stand where the teacher's computer put me.
    if(first||!me.placed||s.ph==='lobby'||s.ph==='count'||(wasFlying&&!m.kb)){me.x=m.x;me.y=m.y;me.placed=true;}
    if(first&&lastRs==null)lastRs=m.rs;
    if(m.rs!==lastRs){lastRs=m.rs;result(m.rk);}
    stoleCard=false;events(s);
    const ck=m.cards.join(',');
    if(ck!==lastCards){if(!stoleCard&&m.cards.length>(lastCards?lastCards.split(',').length:0)){const k=m.cards[m.cards.length-1];note(`拿到「${G.CARDS[k]?.zh||''}」卡！${AIMED[k]?'按住卡片拖动瞄准':''}`,'good');G.sfx.card();buzz(30);}
      lastCards=ck;usedAt=0;drawCards();}
    if(m.st===1&&m.qn!==shownQn&&shownQn!==-2)showQuestion();
    if(m.st!==1&&!$('#ask').classList.contains('hidden'))hideQuestion();
    if(s.ph==='lobby')lobby();
    else if(s.ph==='end')ending();
    else if(ui.innerHTML){ui.innerHTML='';ui.dataset.key='';}
    for(const p of s.p)if(p.id!==myId&&!disp.has(p.id))disp.set(p.id,{x:p.x,y:p.y,fx:1,fy:0});
  }
  /* What other players did with their cards (and the goldfish rush): tell this student when it concerns them. */
  let stoleCard=false;
  function events(s){
    const top=s.fx.reduce((a,f)=>Math.max(a,f.id),0);
    if(lastFx<0){lastFx=top;return;}   // first snapshot: don't replay old news
    const nameOf=id=>s.p.find(p=>p.id===id)?.name||'';
    for(const f of s.fx){
      if(f.id<=lastFx)continue;const hitMe=f.to.includes(myId),mineFx=f.by===myId;
      if(f.k==='up'&&hitMe){note(`被 ${nameOf(f.by)} 击飞了！`,'bad');G.sfx.boom();buzz(120);}
      else if(f.k==='ice'&&hitMe){note(f.w==='q'?`题目被 ${nameOf(f.by)} 冻住了！`:`被 ${nameOf(f.by)} 冻住了！`,'bad');G.sfx.freeze();buzz(120);}
      else if(f.k==='bomb'&&hitMe){note(f.w&&f.w!=='0'?`钓到炸弹鱼！晕 2 秒，扣 ${f.w} 分`:'钓到炸弹鱼！晕 2 秒','bad');G.sfx.bomb();buzz(200);}
      else if(f.k==='steal'&&hitMe){note(f.w==='p'?`被 ${nameOf(f.by)} 偷了 1 分！`:`被 ${nameOf(f.by)} 偷了「${G.CARDS[f.w]?.zh||'卡'}」卡！`,'bad');G.sfx.steal();buzz(120);}
      else if(f.k==='steal'&&mineFx){if(f.w==='x')note('被保护罩挡住了','bad');else{note(f.w==='p'?'偷到 1 分！':`偷到「${G.CARDS[f.w]?.zh||'卡'}」卡！`,'good');if(f.w!=='p')stoleCard=true;}G.sfx.steal();}
      else if(f.k==='ink'&&hitMe){note(`被 ${nameOf(f.by)} 喷墨水了！`,'bad');G.sfx.ink();buzz(80);}
      else if(f.k==='block'&&mineFx){note('保护罩挡住了！','good');G.sfx.block();}
      else if(f.k==='up'&&mineFx){note(f.to.length?`击飞了 ${f.to.length} 人！`:'被保护罩挡住了','good');G.sfx.boom();}
      else if(f.k==='ice'&&mineFx){note(!f.to.length?'被保护罩挡住了':f.w==='q'?`冻住了 ${nameOf(f.to[0])} 的题目！`:`冻住了 ${nameOf(f.to[0])}！`,'good');G.sfx.freeze();}
      else if(f.k==='ink'&&mineFx){note(f.to.length?`墨水喷中 ${f.to.length} 人！`:'都被保护罩挡住了','good');G.sfx.ink();}
      else if(f.k==='bomb'&&mineFx){note(f.to.length?`${nameOf(f.to[0])} 钓到你的炸弹鱼！`:'炸弹鱼被保护罩挡住了','good');G.sfx.bomb();}
      else if(f.k==='bomb'){const p=S.p.find(x=>x.id===f.by);if(p&&mine&&p.team===mine.team)note(`${nameOf(f.to[0])||'敌人'} 钓到我们的炸弹鱼！`,'good');G.sfx.bomb();}
      else if(f.k==='trap'&&mineFx)note('炸弹鱼放好了！敌人看起来是普通的鱼','good');
      else if(f.k==='slime'){if(mineFx)note('黏液丢中了！','good');G.sfx.slime();}
      else if(f.k==='whirl'){if(mineFx)note('漩涡转起来了！','good');G.sfx.whirl();}
      else if(f.k==='full'&&mineFx){note('卡满了，先用掉一张','bad');buzz(30);}
      else if(f.k==='shield'&&mineFx){note('拿到保护罩 10 秒！','good');G.sfx.shield();buzz(40);}
      else if(f.k==='evw')banner(f.w,'warn',f.at);
      else if(f.k==='evgo')banner(f.w,'go',f.at);
      else if(f.k==='final'){banner('final','go',f.at);G.sfx.rush();}
      else if(f.k==='bite'&&hitMe){note('鲨鱼咬断你的钓线了！','bad');myHooks=[];G.sfx.boom();buzz(150);}
      else if(f.k==='bite')G.sfx.boom();
      else if(f.k==='rod'&&mineFx){note(f.w==='2'?'连对 5 题！金钓竿：线最长最快':'连对 3 题！火焰钓竿：线更长更快','gold');G.sfx.power();buzz(60);}
      else if(f.k==='bigwin'){const tm=Number(f.w);note(mine&&tm===mine.team?'我们队拉上大王鱼！+5':`${teamOf(tm).zh}拉上大王鱼 +5`,mine&&tm===mine.team?'gold':'bad');G.sfx.rush();}
      else if(f.k==='bigaway')note('大王鱼游走了','');
      else if(f.k==='rush'){note(mineFx?'你钓到发光金鱼！金鱼潮开始！':`${nameOf(f.by)} 开启金鱼潮！每条鱼 2 分`,'gold');G.sfx.rush();}
    }
    lastFx=Math.max(lastFx,top);
  }
  /* A big banner in the middle of the game: what's coming (3-2-1), then what to do. */
  const EV_TXT={big:['大王鱼来了！','碰到它就答题，先答对的队拉上来 +5'],shark:['鲨鱼出没！','它碰到钓线就会咬断，看准时机甩竿'],
    tide:['宝箱潮！','湖里冒出很多「?」宝箱'],storm:['暴风雨！','鱼被浪冲来冲去，答对分数 ×2'],final:['最后 60 秒！','每条鱼 ×2 · 比分隐藏到最后']};
  // Codex's event icon above the title (nothing when the picture did not load).
  const evPic=k=>{const im=globalThis.HookArt?.get('ev-'+k);return im?`<img class="ev-pic" src="${im.src}" alt="">`:'';};
  let bannerTimer=0;
  function banner(k,mode,at){
    const T=EV_TXT[k];if(!T)return;const el=$('#evBanner');clearTimeout(bannerTimer);
    if(mode==='warn'){let n=3;const show=()=>{el.innerHTML=`${evPic(k)}<b>${T[0]}</b><span>${T[1]}</span><i>${n}</i>`;el.className='ev-banner';G.sfx.tick();if(--n>0)bannerTimer=setTimeout(show,1000);else bannerTimer=setTimeout(()=>{el.className='ev-banner hidden';},1000);};show();}
    else{el.innerHTML=`${evPic(k)}<b>${T[0]}</b><span>${T[1]}</span>`;el.className='ev-banner go';G.sfx.rush();bannerTimer=setTimeout(()=>{el.className='ev-banner hidden';},2200);}
  }
  let noteTimer=0;
  function note(text,kind=''){const n=$('#note');n.textContent=text;n.className='show '+kind;clearTimeout(noteTimer);noteTimer=setTimeout(()=>{n.className='';},2200);}
  const buzz=ms=>{if(navigator.vibrate)try{navigator.vibrate(ms);}catch{}};

  /* ── Item cards: up to two buttons above the hook button ── */
  const SHORT={up:'击飞',ice:'冷冻',x2:'加倍',whirl:'漩涡',bomb:'炸弹鱼',ink:'墨水',steal:'小偷'};
  // Hold and drag to aim (like a hero skill); a quick tap aims at the nearest enemy (whirlpool: towards the lake).
  const AIMED={up:1,ice:1,whirl:1};
  const RANGE={up:C.FAN.R,ice:C.SHOT.RANGE,whirl:C.WHIRL.RANGE};
  const ICON={
    up:'<svg viewBox="0 0 24 24"><path d="M12 3l6.5 7H15v6H9v-6H5.5z" fill="currentColor"/><path d="M5 20h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    ice:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/></svg>',
    x2:'<b>×2</b>',
    whirl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 12.5a1.5 1.5 0 1 1 1.6-1.9M12 12.5c3 0 4.8-2.2 4.5-4.6C16.2 5.4 13.8 4 11.5 4.2 7.6 4.5 5 7.8 5.2 11.6c.3 4.4 4 7.5 8.2 7.2 4.5-.3 6.9-3.2 7.3-6"/></svg>',
    bomb:'<svg viewBox="0 0 24 24"><circle cx="10.5" cy="14" r="7" fill="currentColor"/><path d="M14.5 8.5l2-2M16.5 6.5c1-1 2.8-.8 3.2.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="20" cy="5" r="1.7" fill="#ffc93c"/><circle cx="8" cy="11.5" r="1.8" fill="#fff" opacity=".6"/></svg>',
    steal:'<svg viewBox="0 0 24 24"><path d="M7 12V7.5a1.5 1.5 0 0 1 3 0V11V5.5a1.5 1.5 0 0 1 3 0V11V6.5a1.5 1.5 0 0 1 3 0V12.5V9.5a1.5 1.5 0 0 1 3 0V15c0 3.6-2.6 6-6.2 6-2.6 0-4.3-1.1-5.6-3L4.6 13.8a1.4 1.4 0 0 1 2.2-1.7z" fill="currentColor"/><rect x="7" y="18.6" width="10" height="2.6" rx="1.3" fill="#ffc93c"/></svg>',
    ink:'<svg viewBox="0 0 24 24"><path d="M12 3.5c3.3 0 5.4 2 6.6 4.2 1.6.2 2.6 1.4 2.2 2.6-.3.9-1.2 1.2-2 1 .2 2.4-.6 4.8-2.7 6 .5 1 .4 2.3-.6 2.7-1 .4-1.9-.3-2.1-1.3-.9.1-1.9.1-2.9-.1-.4 1.1-1.5 1.7-2.4 1.2-.8-.5-.9-1.6-.4-2.5C5 16 4 13.6 4.3 11c-1 .1-1.9-.4-2-1.3-.1-1.2 1.1-2 2.4-1.8C6.3 5.4 8.8 3.5 12 3.5z" fill="currentColor"/><circle cx="9.5" cy="9.5" r="1.8" fill="#fff" opacity=".5"/></svg>'};
  function drawCards(){
    const box=$('#cards'),cards=mine?.cards||[];
    const icon=k=>{const image=globalThis.HookArt?.get('card-'+k);return image?`<img class="item-art" src="${esc(image.src)}" alt="" width="32" height="32">`:ICON[k];};
    box.innerHTML=cards.map((k,i)=>G.CARDS[k]?`<button class="card-btn" data-i="${i}" data-quiet style="--cc:${G.CARDS[k].color}">${icon(k)}<span>${SHORT[k]}</span></button>`:'').join('');
    box.querySelectorAll('[data-i]').forEach(b=>{
      const i=Number(b.dataset.i),k=cards[i];
      b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();G.sfx.unlock();
        if(!AIMED[k])return useCard(i);
        if(!canAct()){note(mine.st===1?'先答题':'现在不能用','bad');return;}
        const P=pt(e);cardAim={id:e.pointerId,i,k,sx:P.x,sy:P.y,a:null,d:null};b.setPointerCapture?.(e.pointerId);});
      b.addEventListener('pointermove',e=>{if(cardAim?.id!==e.pointerId)return;const P=pt(e),x=P.x-cardAim.sx,y=P.y-cardAim.sy,l=Math.hypot(x,y);
        if(l>18){cardAim.a=Math.atan2(y,x);cardAim.d=Math.min(1,l/80)*RANGE[cardAim.k];}else cardAim.a=cardAim.d=null;});
      const done=e=>{if(cardAim?.id!==e.pointerId)return;const c=cardAim;cardAim=null;if(e.type==='pointerup')useCard(c.i,c.a,c.d);};
      b.addEventListener('pointerup',done);b.addEventListener('pointercancel',done);
    });
  }
  let cardAim=null;   // {id,i,k,sx,sy,a,d} while a knock-back / freeze / whirlpool card is being aimed
  const where=p=>p.id===myId?me:disp.get(p.id)||p;
  // Where my aimed card would go if released now (no drag yet: the nearest enemy in reach, like the teacher's computer does;
  // a whirlpool goes towards the lake). Knock-back and freeze aim at any enemy (knock-back hits people answering too).
  function cardTarget(c){
    if(c.a!=null)return {a:c.a,d:c.d};
    const range=RANGE[c.k];let best=null;
    if(c.k!=='whirl')for(const p of S.p){if(p.team===mine.team||p.kb)continue;const q=where(p),d=Math.hypot(q.x-me.x,q.y-me.y);if(d<=range&&(!best||d<best.d))best={d,a:Math.atan2(q.y-me.y,q.x-me.x)};}
    return best||{a:Math.atan2(C.SEA.y-me.y,C.SEA.x-me.x),d:range*0.7};
  }
  // Where a thrown whirlpool lands (the teacher's computer works it out the same way).
  function landAt(k,tg){const d=G.clamp(tg.d,40,RANGE[k]);return {x:G.clamp(me.x+Math.cos(tg.a)*d,C.PR,C.W-C.PR),y:G.clamp(me.y+Math.sin(tg.a)*d,C.PR,C.H-C.PR)};}
  function useCard(i,a,d){
    const k=mine?.cards[i];if(!k||usedAt)return;G.sfx.unlock();
    if(!canAct()){note(mine.st===1?'先答题':'现在不能用','bad');return;}
    const msg={k:'use',i};
    if(AIMED[k]){const tg=cardTarget({k,a:a??null,d:d??null});msg.a=+tg.a.toFixed(4);if(k==='whirl')msg.d=Math.round(tg.d);
      // Knock-back: nobody in the fan → keep the card (the teacher's computer would refuse it anyway).
      if(k==='up'&&!S.p.some(p=>p.team!==mine.team&&!p.kb&&G.inFan(me.x,me.y,tg.a,where(p).x,where(p).y))){note('扇形里没有敌人','bad');return;}}
    if(k==='steal'&&!S.p.some(p=>p.team!==mine.team&&(p.cards.length||S.sc[p.team]>0))){note('现在没有东西可以偷','bad');return;}
    usedAt=now();send(msg);buzz(25);
    ({up:G.sfx.boom,ice:G.sfx.shoot,whirl:G.sfx.fire,ink:G.sfx.ink,steal:G.sfx.steal}[k]||G.sfx.power)();
    $(`#cards [data-i="${i}"]`)?.classList.add('used');
  }

  function phaseChange(from,to,s){
    // Music follows the game: none in the room, on from the countdown, off when paused; at the end my team's tune.
    if(to==='count'||to==='play')HA?.music(s.ru>s.t?'rush':'main');else HA?.music(null);
    if(to==='play'&&from==='count')G.sfx.go();
    if(to==='end'){const me=s.p.find(p=>p.id===myId);HA?.jingle(s.end&&me&&s.end.win===me.team?'win':'lose');}
    if(to==='play'||to==='count'||to==='pause')setPlaying(true);
    if(to==='count'){myHooks=[];hideQuestion();moveKey='0,0';}
    if(to==='end')setPlaying(false);
    if(to==='lobby'){setPlaying(false);hideQuestion();myHooks=[];}
  }
  /* Rotation lock on, or opened inside a scanner / chat app whose browser never turns: the page stays tall even when the
     phone is held sideways. Then the game itself is turned 90° (the room list and lobby stay as they are). Which way
     round comes from the motion sensor where the phone gives it freely (Android); the ↻ button flips it. */
  const coarse=matchMedia('(pointer:coarse)').matches;let turn=0,tilt=1,tiltSet=false;
  try{tilt=store('lumi-hook-tilt')==='-1'?-1:1;tiltSet=store('lumi-hook-tilt')!=null;}catch{}
  addEventListener('devicemotion',e=>{if(tiltSet)return;const x=e.accelerationIncludingGravity?.x;if(x==null||Math.abs(x)<6)return;const t=x>0?1:-1;if(t!==tilt){tilt=t;applyTurn();}});
  const GW=()=>turn?innerHeight:innerWidth,GH=()=>turn?innerWidth:innerHeight;
  // A touch on the screen → a point in the (possibly turned) game.
  function pt(e){const x=e.clientX,y=e.clientY;return turn===1?{x:y,y:innerWidth-x}:turn===-1?{x:innerHeight-y,y:x}:{x,y};}
  function applyTurn(){
    const want=document.body.classList.contains('playing')&&coarse&&innerHeight>innerWidth?tilt:0,g=$('#game');
    turn=want;document.body.classList.toggle('turned',!!turn);
    g.style.cssText=turn?`width:${innerHeight}px;height:${innerWidth}px;left:${turn===1?innerWidth:0}px;top:${turn===1?0:innerHeight}px;transform:rotate(${turn*90}deg)`:'';
    resize();
  }
  $('#flip').onclick=()=>{tilt=-tilt;tiltSet=true;store('lumi-hook-tilt',String(tilt));applyTurn();};
  function setPlaying(on){
    document.body.classList.toggle('playing',on);applyTurn();
    for(const id of ['#hud','#hookBtn','#joyHint','#cards'])$(id).classList.toggle('hidden',!on);
    if(!on){$('#joy').classList.add('hidden');$('#frost').classList.add('hidden');$('#count').classList.add('hidden');joy.id=null;}
  }
  function lobby(){
    const team=teamOf(mine.team),mates=S.p.filter(p=>p.team===mine.team&&p.id!==myId);
    const rule=S.md==='time'?`本局：限时 ${Math.round(S.tl/60000)} 分钟，时间到分数高的队赢`:`本局：先到 ${S.tg} 分的队赢（最多 ${Math.round(S.tl/60000)} 分钟）`;
    const key='lobby:'+mine.team+':'+myAv+':'+S.it+':'+rule+':'+mates.map(p=>p.name+p.av).join('|');if(ui.dataset.key===key)return;ui.dataset.key=key;
    ui.innerHTML=`<div class="screen"><div class="box wide">${head('房间 '+esc(room))}<div class="sheet two">
      <div><img class="me-pet" id="mePet" src="${pet(myAv,110,mine.team)}" alt="" title="点一下换动物"><p class="tiny">点我换一只 Tap to change</p></div>
      <div><p class="you">你是 <span class="team-tag" style="background:${team.color}">${team.zh} ${team.en}</span></p>
      ${mates.length?`<div class="mates">${mates.map(p=>`<span><img src="${pet(p.av,30,p.team)}" alt="">${esc(p.name)}</span>`).join('')}</div>`:''}
      <p class="rule">${rule}</p>
      <p class="sub dots">等老师开始 Waiting for the teacher</p>
      <p class="how">左手走路，右手「甩竿」钓鱼，钓到就答题，答错冻住 3 秒。${S.it?'<br>湖里的「?」宝箱钓回来是技能卡，泡泡是保护罩（不用答题）。':''}<br>发光金鱼答对 → 金鱼潮，每条鱼都 2 分！</p></div></div></div></div>`;
    $('#mePet').onclick=()=>{G.sfx.unlock();G.sfx.pop();myAv=(myAv+1)%N;store('lumi-hook-av',String(myAv));send({k:'join',name:myName,av:myAv});ui.dataset.key='';lobby();};
  }
  // Scores were hidden in the last 60 s: the phone waits while the big screen does the reveal.
  let revealAt=0,hadFinal=false;
  function ending(){
    const e=S.end;if(!e)return;
    if(hadFinal&&!revealAt){revealAt=now()+3400;setTimeout(()=>{ui.dataset.key='';if(S?.ph==='end')ending();},3450);}
    if(revealAt&&now()<revealAt){if(ui.dataset.key!=='reveal'){ui.dataset.key='reveal';ui.innerHTML=`<div class="screen"><div class="box"><div class="sheet"><p class="win-title" style="color:#7b5cd6">揭晓中…</p><p class="sub dots">看大屏幕 Look at the big screen</p></div></div></div>`;}return;}
    const key='end:'+S.t;if(ui.dataset.key===key)return;ui.dataset.key=key;
    const win=e.win>=0?teamOf(e.win):null,mineRow=e.players.findIndex(r=>r[0]===myName&&r[1]===mine.team),won=win&&e.win===mine.team;
    ui.innerHTML=`<div class="screen"><div class="box wide"><div class="sheet two end">
      <div><p class="win-title" style="color:${win?win.ink:'#8d7f9c'}">${win?`${win.zh}赢了！`:'平手！'}</p>
      <p class="sub">${win?`${win.en} wins`:'Draw'} · ${S.sc.map((v,i)=>`${teamOf(i).zh} ${v}`).join(' · ')}</p>
      <div class="mine-res"><img src="${pet(myAv,72,mine.team)}" alt=""><p>${won?'你的队赢了！':'辛苦了！'}<br>你答对 <b>${mine.ok}</b> 题 · You got ${mine.ok} right</p></div>
      ${e.hard>=0?`<div class="hard">最多人答错的题 Hardest question（${e.hardWrong} 次）<br><b>${esc(e.hardText)}</b></div>`:''}</div>
      <div><table class="rank">${e.players.map((r,i)=>[r,i]).filter(([,i])=>i<5||i===mineRow).map(([r,i])=>`<tr class="${i===mineRow?'me':''}"><td>${i+1}</td><td><img src="${pet(r[4],26,r[1])}" alt="">${esc(r[0])}</td><td>✓ ${r[2]}</td></tr>`).join('')}</table>
      <p class="sub dots" style="margin:8px 0 0">等老师开下一局</p></div></div></div></div>`;
    if(win)G.confetti(ui.querySelector('.screen'));
  }

  /* ── Questions ── */
  function showQuestion(){
    const box=$('#ask'),q=qs[mine.q];shownQn=mine.qn;
    if(!q){shownQn=-2;box.innerHTML=`<div class="card"><p class="checking dots">载入题目 Loading</p></div>`;box.classList.remove('hidden');
      if(now()-lastNeed>800){lastNeed=now();send({k:'need',q:mine.q});}setTimeout(()=>{if(shownQn===-2&&mine?.st===1){shownQn=-1;showQuestion();}},1500);return;}
    const orb=S.o.find(o=>o.by===myId),fast=orb?.k==='f',L='ABCDE';
    const body=q.type==='fill'
      ?`<div class="fill-row"><input class="field" id="fill" autocomplete="off" placeholder="写答案 Your answer"><button class="send" id="send">确定</button></div>`
      :`<div class="opts">${q.options.map((o,i)=>`<button class="opt" data-n="${i+1}"><span class="k">${L[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>${q.type==='multi'?'<button class="send" id="send" disabled>确定 Check</button>':''}`;
    box.innerHTML=`<div class="card"><div class="timer"><i id="tbar"></i></div>${mine.bigq?'<span class="tag lilac">大王鱼 · 答对帮队伍拉一下</span>':`<span class="tag${fast?' gold':''}">${fast?'金色小鱼 ×2':'题目鱼 +1'}</span>`}${q.type==='multi'?'<span class="tag lilac">选出全部正确答案</span>':''}
      <p class="q">${esc(q.text)}</p>${q.img?`<img src="${esc(q.img)}" alt="">`:''}${body}<p class="checking hidden" id="chk">检查中…</p></div>`;
    box.classList.remove('hidden');answerSent=0;
    const submit=v=>{if(answerSent)return;answerSent=now();box.querySelectorAll('button,input').forEach(e=>e.disabled=true);$('#chk').classList.remove('hidden');
      const qn=mine.qn,msg={k:'ans',qn,v};send(msg);setTimeout(()=>{if(mine?.st===1&&mine.qn===qn)send(msg);},1800);};
    if(q.type==='fill'){const f=$('#fill'),go=()=>f.value.trim()&&submit(f.value);$('#send').onclick=go;f.onkeydown=e=>{if(e.key==='Enter')go();};setTimeout(()=>f.focus(),50);}
    else if(q.type==='multi'){const opts=[...box.querySelectorAll('.opt')],sendB=$('#send');
      opts.forEach(b=>b.onclick=()=>{b.classList.toggle('sel');sendB.disabled=!opts.some(o=>o.classList.contains('sel'));});
      sendB.onclick=()=>submit(opts.filter(o=>o.classList.contains('sel')).map(o=>Number(o.dataset.n)));}
    else box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{b.classList.add('sel');submit([Number(b.dataset.n)]);});
  }
  // A freeze arrow iced my question card: cover it and lock the answers until it melts (the teacher's computer refuses them meanwhile).
  let iced=false;
  function lockAnswers(on){
    const box=$('#ask');if(on===iced&&box.classList.contains('iced')===on)return;iced=on;box.classList.toggle('iced',on);if(answerSent)return;
    box.querySelectorAll('.opt,#fill').forEach(e=>e.disabled=on);
    const sb=$('#send');if(sb)sb.disabled=on||(!!box.querySelector('.opt')&&!box.querySelector('.opt.sel'));
  }
  function hideQuestion(){$('#ask').classList.add('hidden');$('#ask').innerHTML='';if(shownQn===-2)shownQn=-1;}
  function result(rk){
    const t=$('#toast');t.className='';void t.offsetWidth;
    if(rk>0){t.textContent=`答对 +${rk}`;t.style.color='#2bbf86';G.sfx.right();}
    else if(rk===0){t.textContent='用力拉！';t.style.color='#7b5cd6';G.sfx.right();}
    else{t.textContent='答错啦';t.style.color='#4aa3e0';G.sfx.wrong();}
    t.className=rk>0?'show':'show sad';
  }

  /* ── Controls: left thumb walks, right button casts (drag to aim, tap to auto-aim) ── */
  const joy={id:null,bx:0,by:0,dx:0,dy:0},aim={id:null,sx:0,sy:0,a:null},keys=new Set();
  const joyEl=$('#joy'),knob=joyEl.firstElementChild,hookBtn=$('#hookBtn');
  cv.addEventListener('pointerdown',e=>{
    if(!document.body.classList.contains('playing'))return;
    const P=pt(e);
    if(e.pointerType==='mouse'){fireAt(P.x,P.y);return;}
    if(joy.id!=null||P.x>GW()*0.6)return;
    joy.id=e.pointerId;joy.bx=P.x;joy.by=P.y;joy.dx=joy.dy=0;
    joyEl.style.left=P.x+'px';joyEl.style.top=P.y+'px';joyEl.classList.remove('hidden');knob.style.transform='';
  });
  addEventListener('pointermove',e=>{
    const P=pt(e);
    if(e.pointerId===joy.id){let x=P.x-joy.bx,y=P.y-joy.by;const l=Math.hypot(x,y),max=50;
      if(l>max){x*=max/l;y*=max/l;}knob.style.transform=`translate(${x}px,${y}px)`;
      if(l>10){joy.dx=x/Math.min(l,max);joy.dy=y/Math.min(l,max);}else joy.dx=joy.dy=0;}
    if(e.pointerId===aim.id){const x=P.x-aim.sx,y=P.y-aim.sy;aim.a=Math.hypot(x,y)>18?Math.atan2(y,x):null;}
  });
  const endPtr=e=>{
    if(e.pointerId===joy.id){joy.id=null;joy.dx=joy.dy=0;joyEl.classList.add('hidden');}
    if(e.pointerId===aim.id){const a=aim.a;aim.id=null;aim.a=null;e.type==='pointerup'&&fire(a??autoAim());}
  };
  addEventListener('pointerup',endPtr);addEventListener('pointercancel',endPtr);
  hookBtn.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();G.sfx.unlock();const P=pt(e);aim.id=e.pointerId;aim.sx=P.x;aim.sy=P.y;aim.a=null;hookBtn.setPointerCapture?.(e.pointerId);});
  hookBtn.addEventListener('pointermove',e=>{if(e.pointerId===aim.id){const P=pt(e),x=P.x-aim.sx,y=P.y-aim.sy;aim.a=Math.hypot(x,y)>18?Math.atan2(y,x):null;}});
  hookBtn.addEventListener('pointerup',endPtr);
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys.add(e.key.toLowerCase());if(e.key===' '){e.preventDefault();fire(autoAim());}});
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',()=>keys.clear());
  // One button, three settings: music + effects → effects only → silent.
  const muteIcon=()=>{const [icon,label]=SOUND[HA?.mode||'all'];$('#mute').innerHTML=icon;$('#mute').setAttribute('aria-label',label);};
  $('#mute').onclick=()=>{if(!HA)return;HA.unlock();HA.mode={all:'sfx',sfx:'off',off:'all'}[HA.mode];muteIcon();note(SOUND[HA.mode][1]);};muteIcon();

  let vp={k:1,ox:0,oy:0};
  const toWorld=(x,y)=>({x:(x-vp.ox)/vp.k,y:(y-vp.oy)/vp.k});
  function fireAt(cx,cy){const w=toWorld(cx,cy);fire(Math.atan2(w.y-me.y,w.x-me.x));}
  const canAct=()=>S&&S.ph==='play'&&mine&&mine.st===0&&!mine.kb;
  const serverHooks=()=>S?S.h.filter(h=>h.o===myId):[];
  const hookActive=()=>{const t=gameNow();return myHooks.some(h=>!G.hookDone(h,t))||serverHooks().some(h=>!G.hookDone(h,t));};
  // Someone's fish can't be taken if they're a teammate or behind a shield.
  const guarded=(o,t)=>{if(!o.hk)return false;const w=S.p.find(p=>p.id===o.hk);return !!w&&(w.team===mine?.team||w.sh>t);};
  function fire(a){
    if(!canAct()||hookActive()||a==null||!Number.isFinite(a))return;
    const t0=gameNow(),R=C.ROD[G.rodOf(mine.streak)],sp=R.sp,rg=Math.round(C.RANGE*R.rg);   // an upgraded rod casts further and faster
    myHooks=[{o:myId,x:me.x,y:me.y,a,t0,tt:0,d:0,orb:0,loot:0,sp,rg}];me.fx=Math.cos(a);me.fy=Math.sin(a);
    send({k:'fire',x:Math.round(me.x),y:Math.round(me.y),a:+a.toFixed(4),t:Math.round(t0)});G.sfx.fire();
    buzz(15);
  }
  // My team's own bomb fish: my line passes through it. A box when my hands are full: also passes through.
  const ownBomb=o=>o.bomb!=null&&o.bomb===mine?.team;
  const lootOk=l=>!(l.k==='c'&&(mine?.cards.length||0)>=C.CARD.MAX);
  function autoAim(){
    const t=gameNow();let best=null;
    for(const o of S?.o||[]){if(o.by||ownBomb(o)||guarded(o,t))continue;
      const at=orbXY(o,t);if(!at||at.alpha<1)continue;const d=Math.hypot(at.x-me.x,at.y-me.y);if(d>C.RANGE*1.1)continue;
      const fut=o.hk?at:G.fishPos(o,t+d/C.OUT*1000,S.z);if(!best||d<best.d)best={d,a:Math.atan2(fut.y-me.y,fut.x-me.x)};}
    for(const l of S?.l||[]){if(!lootOk(l)||guarded(l,t))continue;
      const at=lootXY(l,t);if(!at||at.alpha<1)continue;const d=Math.hypot(at.x-me.x,at.y-me.y);if(d>C.RANGE*1.1)continue;
      if(!best||d<best.d)best={d,a:Math.atan2(at.y-me.y,at.x-me.x)};}
    return best?best.a:Math.atan2(me.fy,me.fx);
  }

  /* ── Where things are right now (on this phone) ── */
  // My own lines: once the teacher's computer has them, draw its version; until then, my prediction.
  function hooksFor(id){
    if(id===myId){const sh=serverHooks();if(sh.length&&(!myHooks.length||Math.abs(sh[0].t0-myHooks[0].t0)<600))return sh;return myHooks.length?myHooks:sh;}
    return S.h.filter(h=>h.o===id);
  }
  function orbXY(o,t){
    for(const h of myHooks)if(h.orb===o.id&&(o.hk===myId||now()-h.caughtAt<600)&&!G.hookDone(h,t)){const p=G.hookTip(h,t);return {...p,alpha:1,hooked:true};}
    if(o.by){const p=o.by===myId?me:disp.get(o.by);if(!p)return null;const held=S.o.filter(x=>x.by===o.by),i=held.indexOf(o);
      return {x:p.x+(i-(held.length-1)/2)*30,y:p.y-54,alpha:1,held:true};}
    if(o.hk){for(const h of hooksFor(o.hk))if(h.orb===o.id){const p=G.hookTip(h,t);return {...p,alpha:1,hooked:true};}}
    if(t<o.b)return null;
    const p=G.fishPos(o,t,S.z);return {...p,alpha:Math.min(1,(t-o.b)/300)};
  }
  function lootXY(l,t){
    for(const h of myHooks)if(h.loot===l.id&&(l.hk===myId||now()-h.caughtAt<600)&&!G.hookDone(h,t)){const p=G.hookTip(h,t);return {...p,alpha:1,hooked:true};}
    if(l.hk){for(const h of hooksFor(l.hk))if(h.loot===l.id){const p=G.hookTip(h,t);return {...p,alpha:1,hooked:true};}}
    if(t<l.b)return null;
    const p=G.lootPos(l,t);return {...p,alpha:Math.min(1,(t-l.b)/300)};
  }

  /* ── Every frame ── */
  let last=now(),moveKey='0,0',moveAt=0,moveSeq=0,lastCount=-1,lastFrost='',wasSlow=false;
  function resize(){const dpr=Math.min(2,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));cv.width=Math.round(GW()*dpr);cv.height=Math.round(GH()*dpr);}
  addEventListener('resize',()=>applyTurn());resize();
  function frame(){
    requestAnimationFrame(frame);
    const tn=now(),dt=Math.min(0.1,(tn-last)/1000);last=tn;
    if(!S||!mine||S.ph==='lobby'||S.ph==='end')return;
    const t=gameNow();
    // My own movement.
    let dx=joy.dx,dy=joy.dy;
    if(keys.size){dx=(keys.has('d')||keys.has('arrowright'))-(keys.has('a')||keys.has('arrowleft'));dy=(keys.has('s')||keys.has('arrowdown'))-(keys.has('w')||keys.has('arrowup'));}
    const free=canAct()&&!hookActive();let qx=0,qy=0;
    // Knocked back: I fly along the path the teacher's computer worked out (even while answering).
    if(mine.kb){const f=G.flyPos(mine.kb,t);me.x=f.x;me.y=f.y;}
    // Inside an enemy whirlpool: dragged to its middle (even while answering) and walking at half speed (the teacher's computer does the same).
    else if(S.ph==='play'){const m2=G.dragWhirl(S.z,mine.team,me.x,me.y,t,dt*1000,myId);if(m2){me.x=m2.x;me.y=m2.y;}}
    const slowMe=!mine.kb&&G.inWhirl(S.z,mine.team,me.x,me.y,t,myId),v=C.SPEED*G.walkK(S.z,mine.team,me.x,me.y,t,myId);
    if(slowMe&&!wasSlow){note('被漩涡吸住了，变慢！','bad');buzz(60);}wasSlow=slowMe;
    if(free&&(dx||dy)){const ang=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);qx=+Math.cos(ang).toFixed(2);qy=+Math.sin(ang).toFixed(2);
      const p=G.confine(me.x+qx*v*dt,me.y+qy*v*dt);me.x=p.x;me.y=p.y;me.fx=qx;me.fy=qy;}
    // Tell the teacher's computer only when I start, stop or turn (turns at most every half second), to save messages.
    const key=qx||qy?`${qx},${qy}`:'0,0',moving=key!=='0,0',wasMoving=moveKey!=='0,0',gap=tn-moveAt;
    const due=(key!==moveKey&&gap>120&&(gap>500||!moving||!wasMoving))||(moving&&gap>3000);
    if(S.ph==='play'&&due){moveKey=key;moveAt=tn;send({k:'mv',s:++moveSeq,x:Math.round(me.x),y:Math.round(me.y),dx:qx,dy:qy,t:Math.round(t)});}
    // My hooks: predict a catch so it feels instant (the teacher's computer still decides).
    myHooks=myHooks.filter(h=>!G.hookDone(h,t));
    for(const h of myHooks){
      if(h.orb||h.loot||!G.outgoing(h,t))continue;const tip=G.hookTip(h,t);
      for(const o of S.o){if(o.by||o.k==='B'||o.hk===myId||ownBomb(o)||guarded(o,t)||myHooks.some(x=>x.orb===o.id))continue;   /* the king fish is never reeled in */const at=orbXY(o,t);if(!at||at.alpha<1)continue;
        if(Math.hypot(at.x-tip.x,at.y-tip.y)<=C.TIP+(C.ORB[o.k]||C.ORB.n).r){h.tt=t;h.d=tip.d;h.orb=o.id;h.caughtAt=now();G.sfx.catch();break;}}
      if(h.orb)continue;
      for(const l of S.l){if(l.hk===myId||!lootOk(l)||guarded(l,t))continue;const at=lootXY(l,t);if(!at||at.alpha<1)continue;
        if(Math.hypot(at.x-tip.x,at.y-tip.y)<=C.TIP+C.LOOT.R){h.tt=t;h.d=tip.d;h.loot=l.id;h.caughtAt=now();G.sfx.catch();break;}}
    }
    // Everyone else, smoothed toward where the teacher's computer says they are heading.
    const since=(tn-recvAt)/1000,k=Math.min(1,dt*10);
    const players=S.p.map(p=>{
      if(p.id===myId)return {...p,av:myAv,x:me.x,y:me.y,fx:me.fx,fy:me.fy,me:true,mv:moving,sh:p.sh>t,slow:slowMe};
      const d=disp.get(p.id)||{x:p.x,y:p.y,fx:1,fy:0};let tx=p.x,ty=p.y;
      const walking=S.ph==='play'&&p.st===0&&!p.kb&&(p.dx||p.dy)&&!S.h.some(h=>h.o===p.id),slow=!p.kb&&G.inWhirl(S.z,p.team,d.x,d.y,t,p.id);
      if(walking){const w=C.SPEED*G.walkK(S.z,p.team,d.x,d.y,t,p.id)*Math.min(since,1),q=G.confine(p.x+p.dx*w,p.y+p.dy*w);tx=q.x;ty=q.y;}
      // Someone flying from a knock-back is drawn exactly on their flight path (fast; smoothing would lag behind).
      const fl=p.kb;if(fl){const f=G.flyPos(p.kb,t);tx=f.x;ty=f.y;}
      if(fl||Math.hypot(tx-d.x,ty-d.y)>200){d.x=tx;d.y=ty;}else{d.x+=(tx-d.x)*k;d.y+=(ty-d.y)*k;}
      if(p.dx||p.dy){d.fx=p.dx;d.fy=p.dy;}disp.set(p.id,d);return {...p,x:d.x,y:d.y,fx:d.fx,fy:d.fy,mv:walking,sh:p.sh>t,slow};
    });
    const hooks=[],teamById=new Map(S.p.map(p=>[p.id,p.team]));
    for(const p of S.p)for(const h of hooksFor(p.id)){if(G.hookDone(h,t))continue;const tip=G.hookTip(h,t);
      const o=p.id===myId?me:disp.get(p.id)||h;hooks.push({o:p.id,x:o.x,y:o.y,tx:tip.x,ty:tip.y,team:teamById.get(p.id),caught:!!(h.orb||h.loot)});}
    // My team's bomb fish carry a little bomb so we don't hook them by mistake (the other team just sees a fish).
    const orbs=[];for(const o of S.o){const at=orbXY(o,t);if(at)orbs.push({id:o.id,k:o.k,x:at.x,y:at.y,alpha:at.alpha,held:!!at.held,hooked:!!at.hooked,mark:ownBomb(o)});}
    const loot=[];for(const l of S.l){const at=lootXY(l,t);if(at)loot.push({id:l.id,k:l.k,x:at.x,y:at.y,alpha:at.alpha,hooked:!!at.hooked});}
    const aimA=aim.id!=null?aim.a:null,rush=S.ru?Math.max(0,S.ru-t):0;
    // Aiming: a skill card being held shows its path (freeze) or landing circle (slime, whirlpool); otherwise the fishing line.
    let aimV=aimA!=null&&canAct()?{x:me.x,y:me.y,a:aimA,rg:C.RANGE*C.ROD[G.rodOf(mine.streak)].rg}:null;
    if(cardAim&&canAct()){const tg=cardTarget(cardAim);
      if(cardAim.k==='ice')aimV={kind:'ice',x:me.x,y:me.y-10,a:tg.a};
      else if(cardAim.k==='up')aimV={kind:'fan',x:me.x,y:me.y,a:tg.a};
      else{const at=landAt(cardAim.k,tg);aimV={kind:'whirl',x:me.x,y:me.y,tx:at.x,ty:at.y};}}
    vp=G.render(ctx,GW(),GH(),cv.width/GW(),{tc:S.tc,t,players,orbs,hooks,aim:aimV,
      loot,shots:S.s,zones:S.z,rush,ev:S.ev,fn:S.fn,fx:S.fx.map(f=>({...f,age:t-f.at}))},tn);
    // Ink card: blots over most of my screen for 2.5 s (not while I'm answering a question).
    if(mine.ink>t&&mine.st!==1){const left=mine.ink-t,inkK=Math.min(1,(C.CARD.INK-left)/150,left/500);G.inkCover(ctx,cv.width,cv.height,inkK,mine.ink);}
    hud(t,rush);
  }
  /* The event under the scores: king-fish pull per team, or what's happening and how long it lasts. */
  function evTag(S,t,team){
    const e=S.ev,el=$('#evTag');let txt='';
    if(e&&t>=e.go&&t<e.end){const left=Math.ceil((e.end-t)/1000);
      if(e.k==='big')txt='大王鱼 '+e.prog.map((v,i)=>`<span style="color:${teamOf(i).ink}">${teamOf(i).zh} ${v}/${e.need}</span>`).join(' · ')+` · ${left}`;
      else txt={shark:'鲨鱼出没',tide:'宝箱潮',storm:'暴风雨 ×2'}[e.k]+' · '+left;}
    else if(S.fn&&S.ph==='play')txt='最后 60 秒 · 每条鱼 ×2';
    if(el.innerHTML!==txt){el.innerHTML=txt;el.classList.toggle('hidden',!txt);}
  }
  let lastTick=0,glowSeen=false;
  function hud(t,rush){
    // Music: the rock tune while the goldfish rush lasts; ticking in the last 10 seconds; a sparkle when a glowing goldfish appears.
    if(S.ph==='play'||S.ph==='count')HA?.music(rush||S.fn?'rush':'main');
    evTag(S,t,mine?.team);
    const timeLeft=(S.tl-t)/1000,n10=Math.ceil(timeLeft);
    if(S.ph==='play'&&timeLeft>0&&n10<=10&&n10!==lastTick){lastTick=n10;HA?.tick(n10);}
    const glow=S.o.some(o=>o.k==='g');if(glow&&!glowSeen)G.sfx.glow();glowSeen=glow;
    const rt=rush?`金鱼潮 ×2 · ${Math.ceil(rush/1000)}`:'',rg=$('#rushTag');if(rg.textContent!==rt){rg.textContent=rt;rg.classList.toggle('hidden',!rt);}
    const bf=mine.x2?'×2':'',bt=$('#buff');if(bt.textContent!==bf){bt.textContent=bf;bt.classList.toggle('hidden',!bf);}
    if(usedAt&&now()-usedAt>1500){usedAt=0;drawCards();}   // the card didn't go off (nobody in reach after all): show it again
    const left=Math.max(0,(S.tl-t)/1000),mm=Math.floor(left/60),ss=String(Math.floor(left%60)).padStart(2,'0');
    const clock=S.ph==='pause'?'暂停中':`${mm}:${ss} <small>${S.md==='time'?'限时赛':`先到 ${S.tg} 分`}</small>`;
    if($('#clock').innerHTML!==clock)$('#clock').innerHTML=clock;
    const sc=S.sc.map((v,i)=>{const T=teamOf(i);return `<div class="score${i===mine.team?' mine':''}" style="--tc:${T.color};--ti:${T.ink}">${v<0?'?':v}<small>${T.zh}${i===mine.team?' · 我':''}</small></div>`;}).join('');
    if($('#scores').innerHTML!==sc)$('#scores').innerHTML=sc;
    hookBtn.classList.toggle('cool',!canAct()||hookActive());
    const secs=Math.max(0,Math.ceil((mine.until-t)/1000)),fz=mine.st===2?`<b>冻住啦 ${secs}</b>`:mine.st===3?'<b>被击飞啦！</b>':mine.st===5?`<b>晕啦 ${secs}</b>`:'',frost=$('#frost');
    if(fz!==lastFrost){lastFrost=fz;frost.innerHTML=fz;frost.classList.toggle('hidden',!fz);frost.classList.toggle('air',mine.st===3||mine.st===5);}
    const cnt=$('#count');
    if(S.ph==='count'){const n=Math.max(1,Math.ceil((S.cd-(now()-recvAt))/1000));
      if(n!==lastCount){lastCount=n;cnt.textContent=n;cnt.classList.remove('bump');void cnt.offsetWidth;cnt.classList.add('bump');G.sfx.tick();}cnt.classList.remove('hidden');}
    else{cnt.classList.add('hidden');lastCount=-1;}
    lockAnswers(mine.st===1&&mine.lock>t);
    if(mine.st===1){const bar=$('#tbar');if(bar){const pct=Math.max(0,(mine.until-t)/C.ANSWER*100);bar.style.width=pct+'%';bar.style.background=pct>50?'#3cc895':pct>25?'#ffc93c':'#ff7096';}}
  }
  requestAnimationFrame(frame);
  // Make sure this phone runs the newest version (only before a room is picked, so nobody is thrown out mid-way).
  const ver=G.freshen(()=>!!room);if(ver)$('#ver').textContent='版本 '+ver;
  findRooms();
})();
