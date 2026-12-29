/* 午夜怪盗 — the student's phone, held sideways. Pick the teacher's room, pick your name (the same class list as the
   online practice, so results can go to Lumi later), then play: the left thumb drags to walk (anywhere on the map), the
   buttons on the right open a vault (= answer a question) and dash (rob whoever you run into; each dash needs a charge
   from a right answer). The phone walks its own thief at once and is trusted with where it is (it is never pulled back:
   on the first try that made thieves jump); it tells the teacher's computer when it starts, stops or turns; everyone
   else is drawn from the snapshots. Tapping 开锁 shows the question at once. The phone never has the answers. */
(()=>{
  'use strict';
  const G=window.HeistGame,C=G.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?G.createLocalNet(Number(qp.get('lag'))||0):G.createNet(window.STUDYLOG_CLOUD||{});
  const cfg=window.STUDYLOG_CLOUD||{};
  const $=s=>document.querySelector(s),ui=$('#ui'),cv=$('#cv'),ctx=cv.getContext('2d');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store=(k,v,s=localStorage)=>{try{if(v===undefined)return s.getItem(k);if(v===null)s.removeItem(k);else s.setItem(k,v);}catch{}return null;};
  const now=()=>performance.now();
  // Who I am: the same record as the online practice page ({level,id,name}), or a typed name ({guest,id,name}).
  const ME=local?'lumi-student-local':'lumi-student';
  const readMe=()=>{try{const v=JSON.parse(store(ME)||'null');return v&&v.id&&v.name?v:null;}catch{return null;}};
  let me=readMe();
  const DEV=(()=>{let d=store('lumi-heist-dev',undefined,sessionStorage);if(!d){d=Math.random().toString(36).slice(2,8);store('lumi-heist-dev',d,sessionStorage);}return d;})();
  const myId=()=>me?(me.guest?'g:':'s:')+me.id:'';
  // my thief's look (2026-12-03: dress-up — gender, hair, hair colour, top, bottom, face thing; an 8-character code, see
  // engine.js C.AV): kept on this phone, random the first time, changed on the waiting screen
  let myLook=(()=>{const v=store('lumi-heist-av');if(typeof v==='string'&&G.look(v)===v)return v;const r=G.randomLook();store('lumi-heist-av',r);return r;})();
  G.pressFeedback();
  const HA=window.HeistAudio;HA?.setup({key:'lumi-heist-sound',phone:true});
  const buzz=ms=>{if(navigator.vibrate)try{navigator.vibrate(ms);}catch{}};

  let room=null,host='',up='',S=null,recvAt=0,off=null,mine=null,joinedAt=0,kicked=false,lastSnapAt=0,lastSend=0,otherDev=false;
  const qs=[];
  const send=m=>{lastSend=now();return net.post(up,'u',host?{...m,id:myId(),to:host}:{...m,id:myId()});};
  const gameNow=()=>!S?0:S.ph==='play'&&off!=null?now()+off:S.ct;

  /* ── Screens outside the game (room list, name, lobby, end) ── */
  // (Codex's emblem, no words, over the title)
  const brand=sub=>`<div class="brand"><img class="logo-img" src="./img/logo.png" alt="" onerror="this.remove()"><h1 class="logo">午夜怪盗</h1><p class="logo-en">${sub}</p></div>`;
  function screen(html,key=''){
    if(key&&ui.dataset.key===key)return false;ui.dataset.key=key;
    ui.innerHTML=`<div class="screen"><div class="box">${html}</div></div>`;ui.classList.remove('hidden');setPlaying(false);return true;
  }
  // a thief walking on the spot on the waiting screens (in my colour once I have one)
  let previewOn=false;
  function previews(){const list=ui.querySelectorAll('canvas.thief-pic');if(!list.length||ui.classList.contains('hidden')){previewOn=false;return;}
    const t=now();list.forEach(c=>window.HeistStage.preview(c,c.dataset.col,t,Number(c.dataset.bag)||0,G.look(c.dataset.look)));requestAnimationFrame(previews);}
  const startPreviews=()=>{if(!previewOn){previewOn=true;requestAnimationFrame(previews);}};

  /* ── 1. Find the teacher's room ── */
  const rooms=new Map();let roomTimer=0;
  function findRooms(){
    if(qp.get('r'))return pickRoom(qp.get('r'),qp.get('h')||'');
    net.join('heist-lobby',(ev,p)=>{if(ev==='room'&&p?.room){rooms.set(String(p.room)+'|'+(p.hid||''),{...p,room:String(p.room),at:Date.now()});drawRooms();}});
    clearInterval(roomTimer);drawRooms();roomTimer=setInterval(drawRooms,2000);
  }
  function drawRooms(){
    if(room)return;
    const best=new Map();for(const r of rooms.values()){if(Date.now()-r.at>=6000||r.ph==='closed')continue;const o=best.get(r.room);if(!o||r.at>o.at)best.set(r.room,r);}
    const list=[...best.values()].sort((a,b)=>a.room<b.room?-1:1),down=net.downFor()>4000;
    const key='rooms:'+(down?'down':list.map(r=>r.room+'/'+r.n+'/'+(r.hid||'')).join(','));
    if(!screen(`<div class="cover-art" aria-hidden="true"></div>${brand('NIGHT HEIST')}${list.length?`<p class="sub">点老师的房间 Tap your teacher's room</p><div class="list">${list.map(r=>`<button class="room" data-room="${esc(r.room)}" data-hid="${esc(r.hid||'')}"><span>房间 ${esc(r.room)}</span><small>${r.n} 人</small></button>`).join('')}</div>`
      :down?`<p class="sub"><b class="warn">连不上网络</b><br>请检查 Wi-Fi 或流量<br><small>Can't connect. Check your internet.</small></p>`
      :`<p class="sub dots">等老师开房间 Waiting for the teacher</p>`}`,key))return;
    ui.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>pickRoom(b.dataset.room,b.dataset.hid));startPreviews();
  }
  function pickRoom(code,hid){clearInterval(roomTimer);room=String(code);host=hid||'';who();}
  const backToRooms=()=>{room=null;host='';ui.dataset.key='';findRooms();};

  /* ── 2. Who are you (the class list from Lumi; a typed name if you're not on it) ── */
  let portal=null;
  const DEMO=[{level:'F3',students:[{id:'D01',name:'ALI BIN ABU'},{id:'D02',name:'TAN MEI LING 陈美玲'},{id:'D03',name:'陈小明'},{id:'D04',name:'SITI AISYAH'}]},
    {level:'F4',students:[{id:'D11',name:'LIM WEI JIE 林伟杰'},{id:'D12',name:'NUR IMAN'}]}];
  async function loadPortal(){
    if(portal)return portal;if(local||!cfg.url){portal=DEMO;return portal;}
    try{const res=await fetch(`${cfg.url}/rest/v1/rpc/lumi_portal`,{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:'{}'});
      if(!res.ok)throw Error(res.statusText);portal=(await res.json()).sort((a,b)=>a.level.localeCompare(b.level,undefined,{numeric:true}));}
    catch{portal=null;}
    return portal;
  }
  const head=()=>brand(`房间 <span class="n">${esc(room)}</span>`);
  function who(){
    me=readMe();
    if(!me)return pickLevel();
    screen(`${head()}<p class="sub">你是 Are you</p><p class="me-name">${esc(me.name)}</p>${me.level?`<p class="sub">${esc(me.level)}</p>`:''}
      <button class="big-btn" id="yes">是我，加入 JOIN</button><p class="again"><button class="ghost" id="notme">不是我 Not me</button>${qp.get('r')?'':'<button class="ghost" id="back">换房间 Other room</button>'}</p>`);
    $('#yes').onclick=()=>{G.sfx.unlock();joinRoom();};
    $('#notme').onclick=()=>{store(ME,null);me=null;pickLevel();};
    $('#back')&&($('#back').onclick=backToRooms);
  }
  async function pickLevel(){
    screen(`${head()}<p class="sub dots">找名单 Loading the class list</p>`);
    const P=await loadPortal();
    if(!P){screen(`${head()}<p class="sub">读不到名单 Can't load the list</p><button class="big-btn" id="retry">再试一次 Try again</button><p class="again"><button class="ghost" id="guest">打名字加入 Type my name</button></p>`);
      $('#retry').onclick=pickLevel;$('#guest').onclick=guest;return;}
    screen(`${head()}<p class="sub">你是哪一年级？ Your form</p><div class="grid">${P.map(p=>`<button class="tile" data-level="${esc(p.level)}">${esc(p.level)}</button>`).join('')}</div>
      <p class="again"><button class="ghost" id="guest">名单里没有我 · 打名字</button>${qp.get('r')?'':'<button class="ghost" id="back">换房间</button>'}</p>`);
    ui.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>pickName(b.dataset.level));
    $('#guest').onclick=guest;$('#back')&&($('#back').onclick=backToRooms);
  }
  function pickName(level){
    const seen=new Set(),students=(portal.find(p=>p.level===level)?.students||[]).filter(s=>s&&s.id&&!seen.has(s.id)&&seen.add(s.id)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
    screen(`${head()}<p class="sub"><button class="link" id="lv">← 年级</button> ${esc(level)} · 点你的名字 Tap your name</p><input class="field" id="find" placeholder="找名字 Search" autocomplete="off"><div class="list names" id="names"></div>`);
    const box=$('#names'),find=$('#find');
    const draw=()=>{const k=find.value.trim().toLowerCase(),list=students.filter(s=>String(s.name).toLowerCase().includes(k));
      box.innerHTML=list.map(s=>`<button class="name" data-id="${esc(s.id)}">${esc(s.name)}</button>`).join('')||'<p class="sub">找不到这个名字，请问老师。</p>';
      box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{const s=students.find(x=>x.id===b.dataset.id);me={level,id:s.id,name:s.name};store(ME,JSON.stringify(me));G.sfx.unlock();joinRoom();});};
    find.oninput=draw;draw();$('#lv').onclick=pickLevel;
  }
  function guest(){
    screen(`${head()}<p class="sub">打你的名字 Your name</p><input class="field" id="gname" maxlength="16" autocomplete="off" placeholder="名字 Name"><button class="big-btn" id="go" disabled>加入 JOIN</button>
      <p class="again"><button class="ghost" id="lv">← 用名单 Class list</button></p>`);
    const input=$('#gname'),go=$('#go');input.oninput=()=>{go.disabled=!input.value.trim();};
    input.onkeydown=e=>{if(e.key==='Enter'&&input.value.trim())go.click();};
    go.onclick=()=>{me={guest:true,id:Math.random().toString(36).slice(2,10),name:input.value.trim().slice(0,16)};store(ME,JSON.stringify(me));G.sfx.unlock();joinRoom();};
    $('#lv').onclick=pickLevel;if(!('ontouchstart' in window))input.focus();
  }

  /* ── 3. Join and listen ── */
  const sendJoin=()=>send({k:'join',name:me.name,dev:DEV,lv:me.level||'',av:myLook});
  function joinRoom(){
    net.leave('heist-lobby');up=`heist-${room}-u`;joinedAt=now();goFullscreen();
    const mineHost=p=>!p?.hid||!host||p.hid===host;
    net.join(`heist-${room}`,(ev,p)=>{if(ev==='snap')onSnap(p);else if(ev==='q'){if(mineHost(p))onQuestions(p);}else if(ev==='closed'){if(mineHost(p))closed();}});
    sendJoin();screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');
  }
  function goFullscreen(){
    if(!matchMedia('(pointer:coarse)').matches)return;
    const el=document.documentElement;
    try{(el.requestFullscreen?.({navigationUI:'hide'})||Promise.reject()).then(()=>window.screen.orientation?.lock?.('landscape')).catch(()=>{});}catch{}
  }
  function message(text,btn,fn){screen(`${brand('NIGHT HEIST')}<p class="sub">${text}</p><button class="big-btn" id="again">${btn}</button>`);$('#again').onclick=fn;}
  function closed(){up='';message('老师已经关掉房间。<br>The room is closed.','重新找房间 Find a room',()=>location.reload());}
  // Keep telling the teacher we are here (this also rejoins after the teacher's page reloads).
  setInterval(()=>{if(!up||kicked||otherDev||now()-joinedAt<1200)return;if(!mine)sendJoin();else if(now()-lastSend>4000)send({k:'hi'});},1500);
  addEventListener('pagehide',()=>{if(up&&!kicked&&mine)send({k:'bye'});});
  setInterval(()=>{$('#net').classList.toggle('hidden',!up||!S||kicked||now()-lastSnapAt<4000||S.ph==='end');},1000);

  function onQuestions(p){for(const [i,q] of p.items||[])qs[i]=q;qKey='';drawAsk();}
  let lastRs=null,lastPh='';
  function onSnap(raw){
    if(kicked||!up)return;
    if(raw.hid){if(!host)host=raw.hid;else if(raw.hid!==host){if(now()-Math.max(lastSnapAt,joinedAt)<8000)return;host=raw.hid;mine=null;}}
    const s=G.unpack(raw),t=now();lastSnapAt=t;
    if(s.k?.includes(myId())){kicked=true;up='';message('老师把你移出了房间。<br>The teacher removed you.','再加入 Join again',()=>location.reload());return;}
    const was=S?.ph;
    // this phone's clock → the game's clock (the freshest snapshot wins, drifting slowly so a late one can't jerk it back)
    const cand=s.ct-t;off=s.ph!==was||off==null?cand:Math.max(cand,off-4);
    S=s;recvAt=t;
    const m=s.p.find(p=>p.id===myId());
    if(m&&m.dev&&m.dev!==DEV){mine=null;if(!otherDev){otherDev=true;
      screen(`${head()}<p class="sub">你在另一部手机加入了。<br>You joined on another phone.</p><button class="big-btn" id="here">用这部手机 Use this phone</button>`);
      $('#here').onclick=()=>{otherDev=false;sendJoin();screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');};}return;}
    if(otherDev)return;
    const first=!mine&&!!m;mine=m||null;
    if(s.ph!==lastPh){phase(was,s.ph);lastPh=s.ph;}
    if(m){if(first||lastRs==null)lastRs=m.rs;if(m.rs!==lastRs){lastRs=m.rs;result(m);}sync(m);confirmOpen(m);}
    events(s);screens();
  }
  function phase(was,ph){
    if(ph==='count'){placed=false;myDash=null;pending=null;heldAns=null;lastDashAt=-1e9;closeAsk();}
    if(ph==='play'&&was==='count')G.sfx.go();
    if(ph==='end'){closeAsk();myDash=null;if(S.end&&S.end.o!=='stop'){const r=S.end.r.find(x=>x.id===myId());G.sfx[r&&r.rank===1?'win':'end']();}}
    if(ph==='lobby'){closeAsk();myDash=null;}
  }

  /* ── My thief: where the phone has it. The phone is trusted: it is put where the teacher's computer has it only when a
     game starts, when it comes out of a vault, or when the two are very far apart (the computer turned down an old
     message). (Pulling it back whenever the two differed a little made thieves jump on the first try.) ── */
  const pos={x:0,y:0,fx:1,fy:0};let placed=false,wasIn=0,myDash=null,dashReady=0,moveKey='0,0',moveAt=0,moveSeq=0,walking=false;
  function sync(m){
    if(!['play','pause','count'].includes(S.ph))return;
    if(m.in){const v=S.v.find(v=>v.id===m.in);if(v){pos.x=v.x;pos.y=v.y;}myDash=null;}
    else if(wasIn||!placed){pos.x=m.x;pos.y=m.y;placed=true;moveKey='';}
    else if(!myDash&&!m.dash&&m.mseq>=moveSeq&&Math.hypot(m.x-pos.x,m.y-pos.y)>C.MOVE_OK-10){pos.x=m.x;pos.y=m.y;moveKey='';}
    wasIn=m.in;
  }

  /* What happened that this student should hear about. */
  let lastFx=-1;
  const EV=window.HeistStage.EVENTS,SN=window.HeistStage.SAFE_NAMES;
  const LV_TXT={2:'Lv2：走路快一点',3:'Lv3：冲刺更远',4:'Lv4：着火了！每个保险箱多 1 颗'};
  // big words in the middle of the phone (a robbery, a level)
  function bigWord(t){let el=$('#bigWord');if(!el){el=document.createElement('div');el.id='bigWord';$('#game').appendChild(el);}
    el.textContent=t;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}
  const shakeMe=()=>{const g=$('#game');g.classList.remove('shake');void g.offsetWidth;g.classList.add('shake');};
  const nameOf=id=>S?.p.find(p=>p.id===id)?.name||'?';
  function events(s){
    const top=s.fx.reduce((a,f)=>Math.max(a,f.id),0);if(lastFx<0){lastFx=top;return;}
    for(const f of s.fx){if(f.id<=lastFx)continue;const mineFx=f.by===myId();
      if(f.k==='steal'){const [vid,n,bonus]=String(f.w).split('|');
        const tot=Number(n)+Number(bonus||0),big=tot>=C.BIG;
        if(mineFx){G.sfx.steal();if(big)G.sfx.bigheist?.();buzz(big?[80,40,80,40,200]:[60,30,120]);shakeMe();
          bigWord(Number(bonus)?`赏金到手！+${tot}`:big?`大劫案！+${tot}`:`抢到 +${tot}`);note(`抢到 ${n} 颗${Number(bonus)?`＋赏金 ${bonus} 颗`:''}！快回安全屋`,'gold');}
        else if(vid===myId()){G.sfx.stolen();buzz([120,60,120]);shakeMe();note(`被 ${nameOf(f.by)} 抢走 ${n} 颗！${Number(bonus)?'你的宝石袋爆开了！':''}`,'bad');}
        else if(big){G.sfx.bigheist?.();note(`大劫案！${nameOf(f.by)} 抢走 ${nameOf(vid)} ${tot} 颗`,'gold');}}
      else if(f.k==='lvl'&&mineFx){G.sfx.lvl();buzz([30,30,60]);bigWord(`升级 Lv${f.w}！`);note(LV_TXT[f.w]||'','gold');}
      else if(f.k==='cuff'&&f.w===myId()){G.sfx.cuff?.();buzz([200,80,200]);shakeMe();myDash=null;note('被警卫抓到！答对题目才能走','bad');}
      else if(f.k==='spot'&&f.w===myId()){G.sfx.whistle?.();buzz([60,40,60]);note('警卫发现你了！快跑！','bad');}
      else if(f.k==='lvldn'&&mineFx)note(`掉到 Lv${f.w}`,'bad');
      else if(f.k==='bank'&&mineFx){G.sfx.bank();buzz(30);note(`存进 ${f.w} 颗 → 一共 ${mine?.score??''} 颗`,'good');}
      else if(f.k==='open'&&mineFx)G.sfx.open();
      else if(f.k==='alarm'&&mineFx)G.sfx.alarm();
      else if(f.k==='skill'&&mineFx){const K=SK[f.w];G.sfx.skill();buzz([30,40,30]);note(`拿到技能：${K?.ico||''} ${K?.name||''}！按右边的技能按钮`,'gold');}
      else if(f.k==='use'){if(f.w==='police'){G.sfx.siren();if(!mineFx){buzz(80);note(`${nameOf(f.by)} 叫了警车！看到红线快闪开`,'bad');}}
        else if(mineFx){G.sfx[f.w]?.();buzz(20);}}
      else if(f.k==='slip'){if(f.w===myId()){G.sfx.banana();buzz([60,40,60]);note(`踩到 ${nameOf(f.by)} 的香蕉皮！`,'bad');}else if(mineFx)note(`${nameOf(f.w)} 踩到你的香蕉皮`,'gold');}
      else if(f.k==='busted'){const [vid,n]=String(f.w).split('|');G.sfx.busted();
        if(vid===myId()){buzz([200,80,200]);shakeMe();note(`被警车撞到！${Number(n)?`宝石掉了 ${n} 颗，`:''}停 5 秒`,'bad');}
        else if(mineFx)note(`警车撞到 ${nameOf(vid)}！${Number(n)?'快去捡宝石':''}`,'gold');}
      else if(f.k==='last'){G.sfx.last();buzz([200,80,200]);note(`最后 60 秒！只剩${SN[Number(f.w)]}安全屋开着，宝石 ×2`,'bad');}
      else if(f.k==='event'){const E=EV[f.w];G.sfx.event();buzz(60);if(E)note(`3 秒后：${E.ico} ${E.name}！`,'gold');}
      else if(f.k==='evgo'){const s={rain:'rain',super:'gold',sweep:'siren',dark:'dark'}[f.w];if(s)G.sfx[s]();}
      else if(f.k==='super'&&mineFx){buzz([60,40,60]);note(`超级金库 +${f.w}！快回安全屋`,'gold');}}
    lastFx=Math.max(lastFx,top);
  }
  let noteTimer=0;
  function note(text,kind=''){const n=$('#note');n.textContent=text;n.className='show '+kind;clearTimeout(noteTimer);noteTimer=setTimeout(()=>{n.className='';},2400);}

  /* ── Playing sideways ── Rotation lock on, or a scanner / chat app's browser that never turns: the page stays tall even
     when the phone is held sideways. Then the game itself is turned 90° (the name and lobby screens stay as they are).
     Which way round comes from the motion sensor where the phone gives it freely (Android); the ↻ button flips it. */
  const coarse=matchMedia('(pointer:coarse)').matches;let turn=0,tilt=1,tiltSet=false;
  try{tilt=store('lumi-heist-tilt')==='-1'?-1:1;tiltSet=store('lumi-heist-tilt')!=null;}catch{}
  addEventListener('devicemotion',e=>{if(tiltSet)return;const x=e.accelerationIncludingGravity?.x;if(x==null||Math.abs(x)<6)return;const t=x>0?1:-1;if(t!==tilt){tilt=t;applyTurn();}});
  const GW=()=>turn?innerHeight:innerWidth,GH=()=>turn?innerWidth:innerHeight;
  function pt(e){const x=e.clientX,y=e.clientY;return turn===1?{x:y,y:innerWidth-x}:turn===-1?{x:innerHeight-y,y:x}:{x,y};}
  function applyTurn(){
    const want=document.body.classList.contains('playing')&&coarse&&innerHeight>innerWidth?tilt:0,g=$('#game');
    turn=want;document.body.classList.toggle('turned',!!turn);
    g.style.cssText=turn?`width:${innerHeight}px;height:${innerWidth}px;left:${turn===1?innerWidth:0}px;top:${turn===1?0:innerHeight}px;transform:rotate(${turn*90}deg)`:'';
    resize();
  }
  $('#flip').onclick=()=>{tilt=-tilt;tiltSet=true;store('lumi-heist-tilt',String(tilt));applyTurn();};
  function setPlaying(on){
    if(document.body.classList.contains('playing')===on)return;
    document.body.classList.toggle('playing',on);$('#game').classList.toggle('hidden',!on);if(on){ui.classList.add('hidden');ui.dataset.key='';}applyTurn();
  }
  function resize(){const dpr=Math.min(2,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));cv.width=Math.round(GW()*dpr);cv.height=Math.round(GH()*dpr);}
  addEventListener('resize',()=>applyTurn());

  /* ── Controls ── The left thumb anywhere on the map: a joystick where it lands (8 directions). Tapping the vault next to
     you also opens it. Buttons: 开锁 (only next to a vault) and 冲刺. Keyboard for testing: WASD / arrows, space, E. */
  const SIDE=124;
  const cam={x:600,y:337};
  const view=()=>window.HeistStage.viewport(GW(),GH(),{padR:SIDE,cam});
  const joy={id:null,bx:0,by:0,dx:0,dy:0},keys=new Set(),joyEl=$('#joy'),knob=joyEl.firstElementChild;
  let guardUntil=0;   // right after the question card closes, a tap meant for it must not dash
  const asking=()=>!$('#ask').classList.contains('hidden');
  let localStun=0;   // (a police car hit me: stand still at once, before the teacher's computer has heard)
  const stunnedNow=()=>!!mine&&((mine.stun||0)>gameNow()||now()<localStun);
  const canAct=()=>S&&S.ph==='play'&&mine&&!mine.in&&!mine.cuff&&!asking()&&!stunnedNow();
  cv.addEventListener('pointerdown',e=>{
    if(!document.body.classList.contains('playing'))return;e.preventDefault();G.sfx.unlock();
    const P=pt(e),v=view(),wx=(P.x-v.ox)/v.k,wy=(P.y-v.oy)/v.k,near=nearVault();
    if(near&&Math.hypot(near.x-wx,near.y-wy)<36&&canAct()){doOpen();return;}
    if(joy.id!=null)return;
    joy.id=e.pointerId;joy.bx=P.x;joy.by=P.y;joy.dx=joy.dy=0;cv.setPointerCapture?.(e.pointerId);
    joyEl.style.left=P.x+'px';joyEl.style.top=P.y+'px';joyEl.classList.remove('hidden');knob.style.transform='';
  });
  cv.addEventListener('pointermove',e=>{
    if(e.pointerId!==joy.id)return;const P=pt(e);let x=P.x-joy.bx,y=P.y-joy.by;const l=Math.hypot(x,y),max=50;
    if(l>max){x*=max/l;y*=max/l;}knob.style.transform=`translate(${x}px,${y}px)`;
    if(l>10){joy.dx=x/Math.min(l,max);joy.dy=y/Math.min(l,max);}else joy.dx=joy.dy=0;
  });
  const endJoy=e=>{if(e.pointerId===joy.id){joy.id=null;joy.dx=joy.dy=0;joyEl.classList.add('hidden');}};
  cv.addEventListener('pointerup',endJoy);cv.addEventListener('pointercancel',endJoy);
  $('#dashBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();G.sfx.unlock();doDash();});
  const SK=window.HeistStage.SKILLS;
  let usedAt=0,aiming=null;
  const mySkill=()=>now()-usedAt<1500?'':mine?.skill||'';
  const skillBtn=$('#skillBtn');
  skillBtn.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();G.sfx.unlock();
    const k=mySkill();if(!k||!canAct())return;
    if(k==='police'){const P=pt(e);aiming={id:e.pointerId,sx:P.x,sy:P.y,a:Math.atan2(pos.fy,pos.fx)};skillBtn.setPointerCapture?.(e.pointerId);return;}
    useSkill(k);});
  skillBtn.addEventListener('pointermove',e=>{if(!aiming||e.pointerId!==aiming.id)return;const P=pt(e),dx=P.x-aiming.sx,dy=P.y-aiming.sy;if(Math.hypot(dx,dy)>14)aiming.a=Math.atan2(dy,dx);});
  const endAim=e=>{if(!aiming||e.pointerId!==aiming.id)return;const a=aiming.a;aiming=null;if(e.type==='pointerup'&&mySkill()==='police'&&canAct())useSkill('police',a);};
  skillBtn.addEventListener('pointerup',endAim);skillBtn.addEventListener('pointercancel',endAim);
  function useSkill(k,a){usedAt=now();send(a!=null?{k:'use',a:Math.round(a*1000)/1000}:{k:'use'});}
  $('#openBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();G.sfx.unlock();doOpen();});
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();keys.add(k);
    if(k===' '){e.preventDefault();doDash();}if(k==='e')doOpen();});
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',()=>keys.clear());
  // 8 directions. A thumb wobbling on the line between two of them doesn't flip back and forth: the direction only
  // changes once the thumb is well past the line.
  let stickA=null;
  function stick(){
    let dx=joy.dx,dy=joy.dy;
    if(keys.size){const kx=(keys.has('d')||keys.has('arrowright'))-(keys.has('a')||keys.has('arrowleft')),ky=(keys.has('s')||keys.has('arrowdown'))-(keys.has('w')||keys.has('arrowup'));if(kx||ky){dx=kx;dy=ky;}}
    if(!dx&&!dy){stickA=null;return [0,0];}
    const raw=Math.atan2(dy,dx),q=Math.round(raw/(Math.PI/4))*(Math.PI/4);
    if(stickA==null||Math.abs(Math.atan2(Math.sin(raw-stickA),Math.cos(raw-stickA)))>Math.PI/8+0.17)stickA=q;
    return [+Math.cos(stickA).toFixed(2),+Math.sin(stickA).toFixed(2)];
  }
  // Dash charges (one a right answer, at most 2). A dash just sent counts as used until the teacher's computer has it.
  let lastDashT0=-1e9,lastDashAt=-1e9;
  const pendingDash=()=>now()-lastDashAt<1500&&(mine?.dcd||0)<lastDashT0+C.DASH.COOL-5?1:0;
  const charges=()=>Math.max(0,(mine?.charges||0)-pendingDash());
  function doDash(){
    if(!canAct()||myDash||now()<guardUntil)return;
    const t=gameNow();if(t<Math.max(dashReady,(mine.dcd||0)-100)){G.sfx.empty();return;}
    if(charges()<=0){G.sfx.empty();buzz(40);note('答对题目才有冲刺 Answer to get a dash','bad');return;}
    let [dx,dy]=stick();if(!dx&&!dy){dx=pos.fx;dy=pos.fy;}[dx,dy]=G.unit(dx,dy);
    myDash={x:pos.x,y:pos.y,dx,dy,t0:t,T:G.dashLen(mine.lvl)};dashReady=t+C.DASH.COOL;pos.fx=dx;pos.fy=dy;lastDashT0=t;lastDashAt=now();
    send({k:'dash',x:Math.round(pos.x),y:Math.round(pos.y),dx:+dx.toFixed(2),dy:+dy.toFixed(2),t:Math.round(t)});
    G.sfx.dash();buzz(15);
  }
  // the ready vault next to me (the same reach as the teacher's computer allows, a little less)
  function nearVault(){
    if(!S||!mine||mine.in||S.ph!=='play')return null;let best=null,bd=C.VAULT.REACH;
    for(const v of S.v){if(v.st!==0)continue;const d=Math.hypot(v.x-pos.x,v.y-pos.y);if(d<bd){bd=d;best=v;}}
    return best;
  }
  // Tapping 开锁 shows the question at once (the phone has the questions, never the answers); the teacher's computer
  // confirms in a moment. An answer given before that waits for it. If someone else got in first, the card goes.
  let openWait=0,leaveAt=-1e9,pending=null,heldAns=null;
  function doOpen(){
    const v=nearVault();if(!v||!canAct()||now()<openWait)return;
    const t=gameNow();if((v.lock[myId()]||0)>t||t<(mine.cd||0)){G.sfx.empty();return;}
    openWait=now()+1500;send({k:'open',v:v.id});G.sfx.enter();buzz(10);
    if(mine.q>=0&&qs[mine.q]){pending={v:v.id,at:now()};heldAns=null;openAsk();}
  }
  function confirmOpen(m){
    if(!pending)return;
    if(m.in===pending.v){pending=null;if(heldAns){send({k:'ans',...heldAns});heldAns=null;}return;}
    const v=S.v.find(x=>x.id===pending.v),taken=v&&v.st!==0&&v.by!==myId();
    if(taken||now()-pending.at>2500){pending=null;heldAns=null;if(!mine.in){closeAsk();note(taken?'被别人抢先了，换一个保险箱':'开不了，再试一次','bad');}}
  }
  const sendAns=(q,v)=>{if(mine?.in||mine?.cuff)send({k:'ans',q,v});else heldAns={q,v};};

  /* ── The question card (cracking the vault). No time limit. Opens when the teacher's computer says I am inside. A right
     answer shows "+2" for a moment, then the card goes and I am out with my gems (1.5 s nobody can rob me); a wrong one
     sets off the alarm and I am out. Redrawn only when it changes, so typing is never lost. ── */
  let qKey='',busyAns=false,ansAt=0,needAt=0,flash=null,armTimer=0;
  function openAsk(){const box=$('#ask');if(!asking()){box.classList.remove('hidden');box.classList.add('arming');clearTimeout(armTimer);armTimer=setTimeout(()=>box.classList.remove('arming'),550);}
    joy.id=null;joy.dx=joy.dy=0;joyEl.classList.add('hidden');qKey='';drawAsk();}
  function closeAsk(){if(asking())guardUntil=now()+450;$('#ask').classList.add('hidden');qKey='';}
  function askState(){
    if(flash&&now()<flash.until)return 'flash:'+flash.n;
    if(!mine||!(mine.in||pending||mine.cuff))return 'none';
    if(mine.q<0)return 'none';
    if(mine.cuff&&(mine.cwait||0)>gameNow())return 'cwait:'+mine.rs;
    if(!qs[mine.q])return 'load:'+mine.q;
    return `q:${mine.q}:${mine.rs}`;
  }
  function drawAsk(){
    const box=$('#ask');if(!asking()||!S)return;
    const key=askState();
    if(key==='none'){closeAsk();return;}
    if(key.startsWith('load')&&now()-needAt>1500){needAt=now();send({k:'need',q:mine.q});}
    if(key===qKey)return;
    qKey=key;busyAns=false;
    const vid=mine?.in||pending?.v,v=vid&&S.v.find(x=>x.id===vid),gain=(v?.super?C.EVENT.SUPER.GEMS:C.GEMS.TIER[v?.tier||1])*(S.fs>=0?C.FINAL.X:1)+((mine?.streak||0)%C.GEMS.STREAK===C.GEMS.STREAK-1?C.GEMS.BONUS:0)+((mine?.lvl||1)>=4?C.LVL.GEM:0);
    if(mine?.cuff||flash?.cuff){const top2=`<div class="card-top"><b>被警卫抓到了！ CAUGHT</b><span class="reward">答对才能走</span></div>`;
      if(key.startsWith('flash'))box.innerHTML=flash.ok?`<div class="card">${top2}<div class="state ok"><div class="mark">✓</div><h2>解开了！</h2><p>快跑！2 秒内警卫抓不到你</p></div></div>`
        :`<div class="card">${top2}<div class="state bad"><div class="mark">!</div><h2>答错了</h2><p>3 秒后再来一题</p></div></div>`;
      else if(key.startsWith('cwait'))box.innerHTML=`<div class="card">${top2}<div class="state bad"><div class="mark">…</div><h2>等一下</h2><p>马上再来一题</p></div></div>`;
      else if(key.startsWith('load'))box.innerHTML=`<div class="card">${top2}<div class="state"><p class="dots">题目加载中 Loading</p></div></div>`;
      else{const q=qs[mine.q];box.innerHTML=`<div class="card">${top2}${questionHtml(q)}</div>`;wireQuestion(q,mine.q);}
      return;}
    const top=`<div class="card-top"><b>开锁中 UNLOCKING</b><span class="reward ${v?.gold?'gold':''}"><i class="gem"></i>答对 +${gain}</span>${key.startsWith('flash')?'':'<button class="back" id="askLeave">离开 ✕</button>'}</div>`;
    if(key.startsWith('flash'))box.innerHTML=flash.ok
      ?`<div class="card">${top}<div class="state ok"><div class="mark">✓</div><h2>开锁成功！+${flash.gain} 颗</h2><p>快把宝石带回安全屋！</p></div></div>`
      :`<div class="card">${top}<div class="state bad"><div class="mark">!</div><h2>警报响了！</h2><p>答错了，这题等一下会再出现。快跑！</p></div></div>`;
    else if(key.startsWith('load'))box.innerHTML=`<div class="card">${top}<div class="state"><p class="dots">题目加载中 Loading</p></div></div>`;
    else{const q=qs[mine.q];box.innerHTML=`<div class="card">${top}${questionHtml(q)}</div>`;wireQuestion(q,mine.q);}
    $('#askLeave')&&($('#askLeave').onclick=()=>{send({k:'leave'});leaveAt=now();pending=null;heldAns=null;closeAsk();});
  }
  function questionHtml(q){
    const letter=k=>'ABCDE'[k];
    const body=q.type==='fill'?`<div class="fill-row"><input class="fill" id="fill" autocomplete="off" autocapitalize="off" placeholder="写答案 Your answer"><button class="go" id="send">确定</button></div>`
      :`<div class="opts ${q.options.every(o=>String(o).length<=18)?'two':''}">${q.options.map((o,k)=>`<button class="opt c${k}" data-n="${k+1}"><span class="k">${letter(k)}</span><span>${esc(o)}</span></button>`).join('')}</div>${q.type==='multi'?'<button class="go wide" id="send" disabled>确定 Check</button>':''}`;
    return `<p class="q">${esc(q.text)}</p>${q.img?`<img class="q-img" src="${esc(q.img)}" alt="">`:''}${q.type==='multi'?'<p class="hint">选出全部正确答案 Choose all correct answers</p>':''}${body}<p class="msg" id="msg"></p>`;
  }
  const setText=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t;};
  function wireQuestion(q,i){
    const box=$('#ask');
    const submit=(v,els)=>{if(busyAns||S?.ph!=='play')return;busyAns=true;ansAt=now();els.forEach(e=>e.classList.add('sent'));box.querySelectorAll('.opt,#send,#fill').forEach(e=>e.disabled=true);
      setText($('#msg'),'检查中… Checking');sendAns(i,v);
      setTimeout(()=>{if(busyAns&&now()-ansAt>=2900&&qKey===`q:${mine?.q}:${mine?.rs}`){busyAns=false;box.querySelectorAll('.opt,#send,#fill').forEach(e=>e.disabled=false);
        box.querySelectorAll('.sent').forEach(e=>e.classList.remove('sent'));setText($('#msg'),'没收到，再按一次 Try again');}},3000);};
    if(q.type==='fill'){const inp=$('#fill'),go=()=>inp.value.trim()&&submit(inp.value,[inp]);$('#send').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go();};if(!coarse)inp.focus();}
    else if(q.type==='multi'){const send2=$('#send'),opts=[...box.querySelectorAll('.opt')];
      opts.forEach(b=>b.onclick=()=>{b.classList.toggle('sel');send2.disabled=!opts.some(o=>o.classList.contains('sel'));});
      send2.onclick=()=>{const sel=opts.filter(o=>o.classList.contains('sel'));submit(sel.map(o=>Number(o.dataset.n)),sel);};}
    else box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>submit([Number(b.dataset.n)],[b]));
  }
  function result(m){
    busyAns=false;qKey='';
    if(m.rk===1){buzz(30);flash={n:m.rs,ok:true,gain:m.gain,until:now()+900};}
    else if(m.rk===0){buzz([90,50,90]);flash={n:m.rs,ok:false,until:now()+1100};}
    else if(m.rk===11){buzz(30);G.sfx.free();flash={n:m.rs,ok:true,cuff:1,until:now()+800};}
    else if(m.rk===10){buzz([90,50,90]);G.sfx.alarm();flash={n:m.rs,ok:false,cuff:1,until:now()+1100};}
    if(flash&&!asking())openAsk();   // (the answer came after the card was closed: show it anyway)
    setTimeout(()=>{if(!mine?.in&&!pending&&!mine?.cuff)closeAsk();else{qKey='';drawAsk();}},flash?flash.until-now()+20:0);
    drawAsk();
  }

  /* ── HUD ── */
  const showMute=()=>{$('#mute').innerHTML=HA?.mode==='off'
    ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
    :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';};
  $('#mute').onclick=()=>{if(!HA)return;HA.unlock();HA.mode=HA.mode==='off'?'on':'off';showMute();};showMute();
  let lastBeat=0;const hitCars=new Set();
  const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
  function drawHud(){
    const t=gameNow(),left=G.lenMs(S.len)-t,col=C.COLORS[mine?.col]||'#fff';
    $('#game').style.setProperty('--me',col);
    setText($('#hClock'),mmss(S.ph==='count'?G.lenMs(S.len):left));$('#hClock').classList.toggle('hot',S.ph==='play'&&left<=C.LAST);
    const list=S.p.slice().sort((a,b)=>b.score-a.score),rank=list.findIndex(p=>p.id===myId())+1,lead=S.p.find(p=>p.id===S.ld);
    setText($('#hRank'),`Lv${mine?.lvl||1} · 第 ${rank} 名 / ${list.length}${lead&&lead.id!==myId()?` · 悬赏 ${S.bo||5}：${lead.name}`:lead?' · 你被悬赏了！':''}`);
    setText($('#bagN'),String(mine?.bag||0));setText($('#scoreN'),String(mine?.score||0));
    $('#side').classList.toggle('heavy',(mine?.bag||0)>=6);
    const v=mine?.cuff?null:nearVault(),ob=$('#openBtn');ob.classList.toggle('hidden',!v);
    if(v){const lock=(v.lock[myId()]||0)-t,cool=(mine.cd||0)-t;ob.disabled=lock>0||cool>0||now()<openWait;
      setText(ob.firstElementChild,lock>0?`锁住 ${Math.ceil(lock/1000)}`:cool>0?`等 ${Math.ceil(cool/1000)}`:now()<openWait?'…':v.gold?'开金箱':'开锁');ob.classList.toggle('gold',v.gold);}
    const dk=G.clamp((Math.max(dashReady,(mine?.dcd||0))-t)/C.DASH.COOL,0,1),ch=charges();$('#dashCd').style.height=dk*100+'%';
    $('#dashBtn').classList.toggle('ready',dk<=0&&ch>0);$('#dashBtn').classList.toggle('empty',ch<=0);
    setText($('#dashTxt'),ch>0?'抢宝石 DASH':'答对得冲刺');
    const pips=Array.from({length:C.DASH.MAX},(_,i)=>`<i class="${i<ch?'on':''}"></i>`).join('');if($('#dashPips').innerHTML!==pips)$('#dashPips').innerHTML=pips;
    const k=mySkill(),sb=$('#skillBtn');sb.classList.toggle('hidden',!k);
    if(k&&sb.dataset.k!==k){sb.dataset.k=k;const K=SK[k];sb.style.setProperty('--sk',K.col);setText($('#skillName'),K.name);
      $('#skillIco').innerHTML=`<img src="./img/sk-${k}.png" alt="" onerror="this.replaceWith('${K.ico}')">`;
      setText($('#skillHint'),k==='police'?'按住拖动指方向':'按一下使用');}
    sb.classList.toggle('aiming',!!aiming);
    const ev=S.ev,et=$('#evTag');let tag='';
    if(ev&&S.ph==='play'){const E=EV[ev.k];tag=t<ev.t0?`${E.ico} ${Math.ceil((ev.t0-t)/1000)} 秒后：${E.name}`:`${E.ico} ${E.name} · ${Math.max(0,Math.ceil((ev.t1-t)/1000))}`;}
    else if(S.fs>=0&&S.ph==='play')tag=`只剩${SN[S.fs]}安全屋开着 · 宝石 ×2`;
    setText(et,tag);et.classList.toggle('hidden',!tag);et.classList.toggle('final',!ev&&S.fs>=0);
    if(S.ph==='play'&&(mine?.bag||0)>=C.GLOW&&now()-lastBeat>(S.fs>=0?560:850)){lastBeat=now();G.sfx.beat();}
    $('#pause').classList.toggle('hidden',S.ph!=='pause');
    // the phone's only music: a short tense loop while a guard chases me, and the ticking last 10 s
    HA?.music(S.ph!=='play'?null:left<=10000?'tick':(S.cp||[]).some(c=>c.st===1&&c.tg===myId()&&(c.stun||0)<=t)?'chase':null);
  }

  /* ── Screens by phase ── */
  function screens(){
    if(!S||!up||kicked||otherDev)return;
    if(S.ph==='lobby')return lobby();
    if(S.ph==='end')return ending();
    if(!mine){screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');return;}
    setPlaying(true);
    const c=$('#count');if(S.ph==='count'){c.classList.remove('hidden');setText(c,String(Math.max(1,Math.ceil(S.cd/1000))));}else c.classList.add('hidden');
    if((mine.in&&now()-leaveAt>1500||mine.cuff)&&!asking())openAsk();
    if(pending)confirmOpen(mine);
    drawHud();drawAsk();
  }
  const ICON={walk:'<svg viewBox="0 0 32 32" fill="none" stroke="#5ee7ff" stroke-width="2.6" stroke-linecap="round"><circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="4.5" fill="#5ee7ff"/></svg>',
    vault:'<svg viewBox="0 0 32 32"><rect x="5" y="6" width="22" height="21" rx="4" fill="#d9def5" stroke="#20245a" stroke-width="2"/><circle cx="16" cy="16.5" r="5" fill="#262b6a" stroke="#ffd23f" stroke-width="2"/></svg>',
    safe:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="rgba(51,224,192,.25)" stroke="#33e0c0" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M16 9l5 6h-3v6h-4v-6h-3z" fill="#7dffe3"/></svg>',
    dash:'<svg viewBox="0 0 32 32" fill="none" stroke="#ffd23f" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11h9M3 16h11M5 21h9"/><path d="M17 9l9 7-9 7z" fill="#ffd23f"/></svg>'};
  function lobby(){
    const n=S.p.length,col=C.COLORS[mine?.col]||'#5ee7ff';
    const drew=screen(`${head()}<div class="me-card dress" style="--c:${col}"><div class="dress-pic"><canvas class="thief-pic mine" id="myThief" data-col="${col}" data-bag="0" data-look="${myLook}"></canvas>
      <p class="me-name">${esc(me?.name||'')}</p><button class="dress-rand" id="dressRand">🎲 随机</button></div><div class="dress-rows" id="dress"></div></div>
      <p class="wait"><i></i>等老师开始 Waiting<span class="dots"></span></p><p class="crew">今晚有 <b>${n}</b> 个怪盗</p>
      <div class="tips4"><div>${ICON.walk}<b>拖动走路</b><span>左手在画面上拖</span></div><div>${ICON.vault}<b>开保险箱</b><span>答对拿宝石</span></div>
        <div>${ICON.safe}<b>回安全屋</b><span>存进去才算分</span></div><div>${ICON.dash}<b>冲刺抢宝石</b><span>答对得冲刺，撞人抢一半</span></div></div>
      <p class="hint">游戏开始时手机横拿 · Hold your phone sideways</p>`,'lobby:'+n+':'+col);
    if(drew!==false){startPreviews();
      dressRows();$('#dressRand').onclick=()=>setLook(G.randomLook());}
  }
  // the dress-up rows: each change is saved on this phone and sent to the teacher's computer
  const TOPS=['连帽衣','夹克','风衣','背心'],BOTTOMS={m:['长裤','工装裤','短裤'],f:['长裤','百褶裙','短裤']},FACES=['眼罩','墨镜','口罩','不戴'];
  function setLook(code){myLook=code;store('lumi-heist-av',code);const cv=$('#myThief');if(cv)cv.dataset.look=code;send({k:'av',av:code});dressRows();}
  const setAt=(i,v)=>setLook(myLook.slice(0,i)+v+myLook.slice(i+1));
  function dressRows(){
    const box=$('#dress');if(!box)return;const L=myLook,g=L[0],A=C.AV,HS=window.HeistStage;
    const step=(i,n,names)=>`<span class="dress-step"><button data-step="${i}:-1:${n}">‹</button><b>${names?names[+L[i]]:`${+L[i]+1}/${n}`}</b><button data-step="${i}:1:${n}">›</button></span>`;
    const sw=(i,cols)=>`<span class="dress-sw">${cols.map((c,k)=>`<button data-sw="${i}:${k}" style="--s:${c}" class="${+L[i]===k?'on':''}"></button>`).join('')}</span>`;
    box.innerHTML=`<div class="dress-row"><em>性别</em><span class="dress-seg">${[['m','男'],['f','女']].map(([v,t])=>`<button data-g="${v}" class="${g===v?'on':''}">${t}</button>`).join('')}</span></div>
      <div class="dress-row"><em>发型</em>${step(1,A.HAIR)}</div><div class="dress-row"><em>发色</em>${sw(2,HS.HAIR_COLS)}</div>
      <div class="dress-row"><em>上衣</em>${step(3,A.TOP,TOPS)}</div><div class="dress-row"><em></em>${sw(4,HS.CLOTH_COLS)}</div>
      <div class="dress-row"><em>下身</em>${step(5,A.BOTTOM,BOTTOMS[g])}</div><div class="dress-row"><em></em>${sw(6,HS.CLOTH_COLS)}</div>
      <div class="dress-row"><em>脸</em><span class="dress-seg">${FACES.map((t,k)=>`<button data-face="${k}" class="${+L[7]===k?'on':''}">${t}</button>`).join('')}</span></div>`;
    box.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>setAt(0,b.dataset.g));
    box.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{const [i,d,n]=b.dataset.step.split(':').map(Number);setAt(i,String((+L[i]+d+n)%n));});
    box.querySelectorAll('[data-sw]').forEach(b=>b.onclick=()=>{const [i,k]=b.dataset.sw.split(':');setAt(+i,k);});
    box.querySelectorAll('[data-face]').forEach(b=>b.onclick=()=>setAt(7,b.dataset.face));
  }
  function ending(){
    const e=S.end;if(!e)return;const m=e.r.find(p=>p.id===myId()),col=C.COLORS[mine?.col]||'#5ee7ff',th=e.r.find(p=>p.id===e.th);
    const tile=(n,label,sub='')=>`<div class="st"><b>${n}</b><small>${label}</small>${sub?`<em>${sub}</em>`:''}</div>`;
    const podium=e.r.slice(0,3).map(p=>`<div class="pd" style="--c:${C.COLORS[p.col]||'#fff'}"><em>${p.rank}</em><b>${esc(p.name)}</b><span><i class="gem"></i>${p.score}</span></div>`).join('');
    const drew=screen(`<div class="res res-phone" style="--c:${col}">
      <div class="res-ribbon"><b>${m?`第 ${m.rank} 名`:'行动结束'}</b><span>${m&&m.rank===1?'BEST THIEF':'HEIST OVER'}</span></div>
      ${m?`<canvas class="thief-pic mine" data-col="${col}" data-bag="${Math.min(30,m.score)}" data-look="${myLook}"></canvas><p class="res-me">${esc(me?.name||'')}</p>
        <p class="res-gems"><i class="gem"></i>${m.score} <small>颗宝石</small></p>
        <div class="res-stats">${tile(m.stole,'抢到')}${tile(m.lost,'被抢')}${tile(m.opened,'开锁')}${tile(`${m.firstOk}/${m.firstN}`,'第一次就答对',m.fixed?`订正 ${m.fixed} 题`:'')}</div>`:''}
      <div class="res-top"><h3>今晚的大盗</h3>${podium}</div>
      ${th?`<p class="res-class">神偷：<b>${esc(th.name)}</b>（抢到 ${th.stole} 颗）</p>`:''}
      <p class="wait"><i></i>等老师开下一局 Waiting<span class="dots"></span></p></div>`,'end:'+(m?m.rank+':'+m.score:'-'));
    if(drew!==false)startPreviews();
  }

  /* ── Every frame while playing: my own walk (and telling the teacher's computer), everyone else smoothed, the picture ── */
  const disp=new Map();let last=now(),lastDrawn=null;
  function frame(){
    requestAnimationFrame(frame);
    const tn=now(),dt=Math.min(0.1,(tn-last)/1000);last=tn;
    if(!S||!mine||$('#game').classList.contains('hidden'))return;
    const t=gameNow(),play=S.ph==='play';
    let [qx,qy]=play&&!mine.in&&!mine.cuff&&!asking()&&!stunnedNow()?stick():[0,0];
    if(myDash){const P=G.dashPos(myDash,t);pos.x=P.x;pos.y=P.y;qx=qy=0;if(t>=myDash.t0+G.dashT(myDash)){myDash=null;moveKey='';}}
    else if(play&&!mine.in&&(qx||qy)){const v=G.pace({...mine,x:pos.x,y:pos.y},t,S.tr),P=G.walk(pos.x,pos.y,qx,qy,v*dt);pos.x=P.x;pos.y=P.y;pos.fx=qx;pos.fy=qy;}
    walking=!!(qx||qy);
    // Tell the teacher's computer when I start, stop or turn (and every 1.5 s while walking), to save messages.
    if(play&&!mine.in&&!myDash){const key=walking?`${qx},${qy}`:'0,0',moving=key!=='0,0',wasMoving=moveKey!=='0,0',gap=tn-moveAt;
      // (with many thieves a turn is told a little later: the free plan's messages are shared by the whole class)
      const turnGap=G.clamp(S.p.length*15,120,450),due=moveKey===''||(key!==moveKey&&gap>(moving&&wasMoving?turnGap:90))||(moving&&gap>1500);
      if(due){moveKey=key;moveAt=tn;send({k:'mv',s:++moveSeq,x:Math.round(pos.x),y:Math.round(pos.y),dx:qx,dy:qy,t:Math.round(t)});}}
    // everyone else, smoothed toward where the teacher's computer has them heading
    const since=G.clamp((t-S.ct)/1000,0,1),k=Math.min(1,dt*10);
    const ps=S.p.map(p=>{
      if(p.id===myId())return {...p,av:myLook,x:pos.x,y:pos.y,fx:pos.fx,fy:pos.fy,dx:walking?qx:0,dy:walking?qy:0,dash:myDash};
      let tx=p.x,ty=p.y;
      if(p.dash){const P=G.dashPos(p.dash,t);disp.set(p.id,{x:P.x,y:P.y});return {...p,x:P.x,y:P.y};}
      if(play&&!p.in&&(p.dx||p.dy)&&!((p.stun||0)>t)){const P=G.walk(p.x,p.y,p.dx,p.dy,G.pace(p,t,S.tr)*since);tx=P.x;ty=P.y;}
      let d=disp.get(p.id);if(!d||Math.hypot(d.x-tx,d.y-ty)>200){d={x:tx,y:ty};disp.set(p.id,d);}
      d.x+=(tx-d.x)*k;d.y+=(ty-d.y)*k;return {...p,x:d.x,y:d.y};
    });
    if(local)lastDrawn=Object.fromEntries(ps.filter(p=>p.id!==myId()&&!p.in).map(p=>[p.id,[p.x,p.y]]));   // (for the test scripts)
    // police cars: my own phone decides whether one hit me (exactly the red band I see)
    if(play&&!mine.in&&!stunnedNow()&&!((mine.sh||0)>t)&&!((mine.inv||0)>t))
      for(const c of S.cr||[]){if(c.by===myId()||hitCars.has(c.id)||!G.carHits(c,t,pos.x,pos.y))continue;
        hitCars.add(c.id);localStun=now()+1500;myDash=null;send({k:'hit',c:c.id,t:Math.round(t),x:Math.round(pos.x),y:Math.round(pos.y)});buzz([200,80,200]);break;}
    // guards: walked on from the snapshot, smoothed
    const cps=(S.cp||[]).map(c=>{let tx=c.x,ty=c.y;if(play&&(c.stun||0)<=t&&(c.dx||c.dy)){const P=G.walk(c.x,c.y,c.dx,c.dy,G.copSpeed(c,S.fs>=0)*since);tx=P.x;ty=P.y;}
      const key='cop'+c.id;let d=disp.get(key);if(!d||Math.hypot(d.x-tx,d.y-ty)>200){d={x:tx,y:ty};disp.set(key,d);}d.x+=(tx-d.x)*k;d.y+=(ty-d.y)*k;return {...c,x:d.x,y:d.y};});
    // the camera follows me (gently)
    const ck=Math.min(1,dt*8);cam.x+=(pos.x-cam.x)*ck;cam.y+=(pos.y-cam.y)*ck;if(Math.hypot(pos.x-cam.x,pos.y-cam.y)>400){cam.x=pos.x;cam.y=pos.y;}
    const near=nearVault();
    window.HeistStage.render(ctx,GW(),GH(),cv.width/GW(),{ct:t,vs:S.v,ps,cp:cps,fx:S.fx,ld:S.ld,bo:S.bo,tr:S.tr,dr:S.dr,cr:S.cr,ev:S.ev,fs:S.fs},tn,
      {padR:SIDE,me:myId(),near:near?.id,cam,aim:aiming?{x:pos.x,y:pos.y,a:aiming.a}:null});
  }
  requestAnimationFrame(frame);
  setInterval(()=>{if(S&&(S.ph==='play'||S.ph==='count'||S.ph==='pause')&&mine&&!otherDev){drawHud();drawAsk();}},200);

  findRooms();
  const ver=G.freshen(()=>!!room);if(ver)$('#ver').textContent='版本 '+ver;
  if(local){window.__phone={get S(){return S;},get mine(){return mine;},id:myId,pos,doDash,doOpen,nearVault,charges,drawn:()=>lastDrawn,setStick:(x,y)=>{joy.dx=x;joy.dy=y;}};}   // test mode only
})();
