/* 星环防线 — the student's phone, held sideways. Pick the teacher's room, pick your name (the same class list as the
   online practice, so results can go to Lumi later), then defend the ring: drag to aim, let go to shoot; out of bullets →
   answer a question to reload. The phone draws everything itself from the teacher's snapshots (meteors and bullets
   follow fixed paths) and shows its own bullets at once; the teacher's computer decides what really hit. It never has
   the answers. */
(()=>{
  'use strict';
  const R=window.RescueGame,C=R.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?R.createLocalNet():R.createNet(window.STUDYLOG_CLOUD||{});
  const cfg=window.STUDYLOG_CLOUD||{};
  const $=s=>document.querySelector(s),ui=$('#ui'),cv=$('#cv'),ctx=cv.getContext('2d');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store=(k,v,s=localStorage)=>{try{if(v===undefined)return s.getItem(k);if(v===null)s.removeItem(k);else s.setItem(k,v);}catch{}return null;};
  const now=()=>performance.now();
  // Who I am: the same record as the online practice page ({level,id,name}), or a typed name ({guest,id,name}).
  const ME=local?'lumi-student-local':'lumi-student';
  const readMe=()=>{try{const v=JSON.parse(store(ME)||'null');return v&&v.id&&v.name?v:null;}catch{return null;}};
  let me=readMe();
  const DEV=(()=>{let d=store('lumi-rescue-dev',undefined,sessionStorage);if(!d){d=Math.random().toString(36).slice(2,8);store('lumi-rescue-dev',d,sessionStorage);}return d;})();
  const myId=()=>me?(me.guest?'g:':'s:')+me.id:'';
  R.pressFeedback();
  const RA=window.RescueAudio;RA?.setup({key:'lumi-rescue-sound'});
  const buzz=ms=>{if(navigator.vibrate)try{navigator.vibrate(ms);}catch{}};

  let room=null,host='',up='',S=null,recvAt=0,off=null,mine=null,joinedAt=0,kicked=false,lastSnapAt=0,lastSend=0,otherDev=false;
  const qs=[];
  const send=m=>{lastSend=now();return net.post(up,'u',host?{...m,id:myId(),to:host}:{...m,id:myId()});};
  const gameNow=()=>!S?0:S.ph==='play'&&off!=null?now()+off:S.ct;

  /* ── Screens outside the game (room list, name, lobby, end) ── */
  // (2026-11-29: the ring-and-star mark was ugly: Codex's emblem (logo.png, no words) over a title like a game logo)
  const brand=sub=>`<div class="brand"><img class="logo-img" src="./img/logo.png" alt="" onerror="this.remove()"><h1 class="logo">星环防线</h1><p class="logo-en">${sub}</p></div>`;
  function screen(html,key=''){
    if(key&&ui.dataset.key===key)return false;ui.dataset.key=key;
    ui.innerHTML=`<div class="screen"><div class="box">${html}</div></div>`;ui.classList.remove('hidden');setPlaying(false);return true;
  }

  /* ── 1. Find the teacher's room ── */
  const rooms=new Map();let roomTimer=0;
  function findRooms(){
    if(qp.get('r'))return pickRoom(qp.get('r'),qp.get('h')||'');
    net.join('rescue-lobby',(ev,p)=>{if(ev==='room'&&p?.room){rooms.set(String(p.room)+'|'+(p.hid||''),{...p,room:String(p.room),at:Date.now()});drawRooms();}});
    clearInterval(roomTimer);drawRooms();roomTimer=setInterval(drawRooms,2000);
  }
  function drawRooms(){
    if(room)return;
    const best=new Map();for(const r of rooms.values()){if(Date.now()-r.at>=6000||r.ph==='closed')continue;const o=best.get(r.room);if(!o||r.at>o.at)best.set(r.room,r);}
    const list=[...best.values()].sort((a,b)=>a.room<b.room?-1:1),down=net.downFor()>4000;
    const key='rooms:'+(down?'down':list.map(r=>r.room+'/'+r.n+'/'+(r.hid||'')).join(','));
    if(!screen(`<div class="cover-art" aria-hidden="true"></div>${brand('STAR RING')}${list.length?`<p class="sub">点老师的房间 Tap your teacher's room</p><div class="list">${list.map(r=>`<button class="room" data-room="${esc(r.room)}" data-hid="${esc(r.hid||'')}"><span>房间 ${esc(r.room)}</span><small>${r.n} 人</small></button>`).join('')}</div>`
      :down?`<p class="sub"><b class="warn">连不上网络</b><br>请检查 Wi-Fi 或流量<br><small>Can't connect. Check your internet.</small></p>`
      :`<p class="sub dots">等老师开房间 Waiting for the teacher</p>`}`,key))return;
    ui.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>pickRoom(b.dataset.room,b.dataset.hid));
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
    $('#yes').onclick=()=>{R.sfx.unlock();joinRoom();};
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
      box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{const s=students.find(x=>x.id===b.dataset.id);me={level,id:s.id,name:s.name};store(ME,JSON.stringify(me));R.sfx.unlock();joinRoom();});};
    find.oninput=draw;draw();$('#lv').onclick=pickLevel;
  }
  function guest(){
    screen(`${head()}<p class="sub">打你的名字 Your name</p><input class="field" id="gname" maxlength="16" autocomplete="off" placeholder="名字 Name"><button class="big-btn" id="go" disabled>加入 JOIN</button>
      <p class="again"><button class="ghost" id="lv">← 用名单 Class list</button></p>`);
    const input=$('#gname'),go=$('#go');input.oninput=()=>{go.disabled=!input.value.trim();};
    input.onkeydown=e=>{if(e.key==='Enter'&&input.value.trim())go.click();};
    go.onclick=()=>{me={guest:true,id:Math.random().toString(36).slice(2,10),name:input.value.trim().slice(0,16)};store(ME,JSON.stringify(me));R.sfx.unlock();joinRoom();};
    $('#lv').onclick=pickLevel;if(!('ontouchstart' in window))input.focus();
  }

  /* ── 3. Join and listen ── */
  const sendJoin=()=>send({k:'join',name:me.name,dev:DEV,lv:me.level||''});
  function joinRoom(){
    net.leave('rescue-lobby');up=`rescue-${room}-u`;joinedAt=now();goFullscreen();
    const mineHost=p=>!p?.hid||!host||p.hid===host;
    net.join(`rescue-${room}`,(ev,p)=>{if(ev==='snap')onSnap(p);else if(ev==='q'){if(mineHost(p))onQuestions(p);}else if(ev==='closed'){if(mineHost(p))closed();}});
    sendJoin();screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');
  }
  function goFullscreen(){
    if(!matchMedia('(pointer:coarse)').matches)return;
    const el=document.documentElement;
    try{(el.requestFullscreen?.({navigationUI:'hide'})||Promise.reject()).then(()=>window.screen.orientation?.lock?.('landscape')).catch(()=>{});}catch{}
  }
  function message(text,btn,fn){screen(`${brand('STAR RING')}<p class="sub">${text}</p><button class="big-btn" id="again">${btn}</button>`);$('#again').onclick=fn;}
  function closed(){up='';message('老师已经关掉房间。<br>The room is closed.','重新找房间 Find a room',()=>location.reload());}
  // Keep telling the teacher we are here (this also rejoins after the teacher's page reloads).
  // (Not while another phone has taken my place: only "use this phone" takes it back.)
  setInterval(()=>{if(!up||kicked||otherDev||now()-joinedAt<1200)return;if(!mine)sendJoin();else if(now()-lastSend>4000)send({k:'hi'});},1500);
  addEventListener('pagehide',()=>{if(up&&!kicked&&mine)send({k:'bye'});});
  setInterval(()=>{$('#net').classList.toggle('hidden',!up||!S||kicked||now()-lastSnapAt<4000||S.ph==='end');},1000);

  function onQuestions(p){for(const [i,q] of p.items||[])qs[i]=q;qKey='';drawAsk();}
  let lastRs=null,lastPh='';
  function onSnap(raw){
    if(kicked||!up)return;
    if(raw.hid){if(!host)host=raw.hid;else if(raw.hid!==host){if(now()-Math.max(lastSnapAt,joinedAt)<8000)return;host=raw.hid;mine=null;}}
    const s=R.unpack(raw),t=now();lastSnapAt=t;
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
    if(m){if(first||lastRs==null)lastRs=m.rs;if(m.rs!==lastRs){lastRs=m.rs;result(m);}
      if(first)shotN=Math.max(shotN,m.ln||0);}   // (after a reload of this page, keep numbering shots after the last one seen)
    if(s.ph!==lastPh){phase(was,s.ph);lastPh=s.ph;}
    events(s);screens();
  }
  function phase(was,ph){
    if(ph==='play'&&was==='count'){R.sfx.go();myShots=[];}
    if(ph==='count'){myShots=[];shotN=mine?.ln||shotN;closeAsk();}
    if(ph==='end'&&S.end&&S.end.o!=='stop')RA?.jingle(S.end.o==='win'?'win':'lose');
    if(ph==='lobby'){closeAsk();myShots=[];}
  }
  /* What happened that this student should hear about. */
  let lastFx=-1,waveAt=-1e9,bossAt=-1e9,tingAt=0,fishAt=-1e9,diveAt=-1e9;const sparks=[];
  const WAVE_NOTE={1:'第 1 波：陨石来袭！',2:'第 2 波：飞碟、黑洞陨石、太空蛇来袭！',3:'第 3 波：外星舰队、护盾机、幽灵陨石来袭！'};
  function events(s){
    const top=s.fx.reduce((a,f)=>Math.max(a,f.id),0);if(lastFx<0){lastFx=top;return;}
    for(const f of s.fx){if(f.id<=lastFx)continue;const mineFx=f.by===myId();
      if(f.k==='boom'){if(f.w==='q')note(mineFx?'你打爆了护盾机！护盾没了':'护盾机爆了！护盾没了','good');if(f.w==='t'&&!mineFx)note('偷弹飞碟被打下来了！','good');
        if(mineFx){R.sfx[f.w==='l'||f.w==='b'?'big':'boom']();buzz(f.w==='b'?200:25);if(f.w==='m'||f.w==='l')note(f.w==='l'?'击碎大陨石！':'击碎！','good');if(f.w==='t')note('你打下了偷弹飞碟！','good');if(f.w==='b')note('最后一击！你击碎了陨石王！','gold');}
        else if(f.w==='b'||f.w==='l')R.sfx.big();}
      else if(f.k==='hit'&&mineFx)R.sfx.hit();
      else if(f.k==='ring'){R.sfx.ring();buzz(Number(f.w)>=20?150:60);}
      else if(f.k==='gold'){note(mineFx?'你打碎金色陨石！全员 +2 发':'金色陨石！全员 +2 发','gold');R.sfx.gold();buzz(40);}
      else if(f.k==='wave'){if(!$('#ask').classList.contains('hidden'))note(WAVE_NOTE[f.w]||`第 ${f.w} 波`,'gold');R.sfx.wave();buzz(60);waveAt=now();}   // (the big words show it when the card is closed)
      else if(f.k==='ufo')R.sfx.ufo();
      else if(f.k==='aliens'){R.sfx.fleet();note(mineFx?'你打爆了飞碟！小心跑出来的外星人':'飞碟爆了，外星人跑出来了！','bad');}
      else if(f.k==='warp'){R.sfx.warp();if(mineFx)note('黑洞陨石闪现了！快找它','bad');}
      else if(f.k==='fleet'){if(S.st==='boss'){R.sfx.fleet();note('外星舰队来支援陨石王了！','bad');buzz(80);}}
      else if(f.k==='laser'){R.sfx.zap();buzz(40);}
      else if(f.k==='blast'){R.sfx.blast();buzz(mineFx?120:40);if(mineFx)note('轰！连旁边的一起炸掉了','gold');}
      else if(f.k==='rage'){R.sfx.rage();}
      else if(f.k==='orb'){R.sfx.orb();note('⚡ 技能球来了！打中就是你的','gold');}
      else if(f.k==='skill'){const I=SK[f.w]||SK.spread;
        if(mineFx){R.sfx.power();buzz(150);closeAsk();skBig(f.w);}
        else{const who=S.p.find(p=>p.id===f.by);if(who)note(`${who.name} 拿到「${I.name}」`);}}
      else if(f.k==='nova'){if(mineFx)buzz(30);}
      // the new enemies
      else if(f.k==='snake'){R.sfx.snake();note('太空蛇来了！一节一节打掉它','bad');}
      else if(f.k==='ice'){R.sfx.ice();if(mineFx){note('❄ 冻住了 '+(f.w||0)+' 个！快打','gold');buzz(60);}}
      else if(f.k==='chain'){R.sfx.chain();if(mineFx){note('⚡ 连锁闪电！','gold');buzz([40,30,40]);}}
      else if(f.k==='shock'){if(String(f.w||'').split(',').includes(myId())){R.sfx.shock();note('⚡ 被闪电陨石电到了！2 秒不能开枪','bad');buzz([100,50,100]);}}
      else if(f.k==='rift'){R.sfx.rift();note('时空裂缝！10 秒内打碎它','bad');buzz([60,40,60]);}
      else if(f.k==='riftopen'){R.sfx.riftopen();note('裂缝打开了！怪陨石冲出来了','bad');buzz([300,80,200]);}
      else if(f.k==='riftok'){R.sfx.riftok();note('封印成功！全员 +'+(f.w||2)+' 发','gold');}
      else if(f.k==='minirift'){if(f.w==='m'){R.sfx.rift();note('中裂缝！打掉它全班 +1 发','bad');buzz([40,30,40]);}}
      else if(f.k==='shield'){R.sfx.shield();note('护盾机来了！先打护盾机，陨石才打得动','bad');buzz(60);}
      else if(f.k==='thief'){R.sfx.thief();if(mineFx){note('⚠ 偷弹飞碟锁定你了！快打它','bad');buzz([80,60,80]);}else{const who=S.p.find(p=>p.id===f.by);note('偷弹飞碟锁定 '+(who?who.name:'同学')+'！帮忙打它','bad');}}
      else if(f.k==='steal'){if(mineFx&&Number(f.w)>0){R.sfx.steal();note('被偷走 '+f.w+' 发子弹！','bad');buzz(150);}}
      else if(f.k==='ting'&&mineFx){if(now()-tingAt>150){tingAt=now();R.sfx.ting();}}
      else if(f.k==='warn'){note('⚠ '+(S.bv==='?'?'神秘 Boss':bossName())+'正在接近！','bad');R.sfx.warn();buzz(300);}
      else if(f.k==='king'){bossAt=now();const bv=(s.m||[]).find(m=>m.k==='b')?.bv||s.bv;if(!$('#ask').classList.contains('hidden'))note((C.BV[bv]||C.BV.king).n+'：'+(BOSS_CARD[bv]||BOSS_CARD.king)[1],'bad');   // (with the card closed the big boss card says it)
        R.sfx.king();}
      else if(f.k==='charge'){R.sfx.warn();note('母舰在充能！一起打它就能打断','bad');buzz(80);}
      else if(f.k==='bstop'){R.sfx.riftok();R.sfx.big();note('打断了！','gold');}
      else if(f.k==='stare'){R.sfx.zap();buzz(120);}
      else if(f.k==='ewave'){R.sfx.riftopen();buzz([60,40,160]);note('魔眼的冲击波打中基地！睁眼时要打够','bad');}
      else if(f.k==='gulp'){if(f.by===myId()||Math.random()<0.3)R.sfx.warp();}
      else if(f.k==='spit'){R.sfx.riftopen();note('太空鲸把子弹吐成陨石了！','bad');}
      else if(f.k==='fish'){if(now()-fishAt>20000){fishAt=now();R.sfx.warp();note('护卫小鱼会挡子弹，先打开缺口！','bad');}}
      else if(f.k==='dive'){if(now()-diveAt>2500){diveAt=now();R.sfx.thief();note('小鱼冲向基地！快打掉它','bad');}}
      else if(f.k==='minis'){R.sfx.ufo();note('母舰放出小 UFO！','bad');}
      else if(f.k==='bjump'){R.sfx.warp();note('裂缝换位置了！快找它','bad');}}
    lastFx=Math.max(lastFx,top);
  }
  let noteTimer=0;
  function note(text,kind=''){const n=$('#note');n.textContent=text;n.className='show '+kind;clearTimeout(noteTimer);noteTimer=setTimeout(()=>{n.className='';},2200);}

  /* ── Playing sideways ── Rotation lock on, or a scanner / chat app's browser that never turns: the page stays tall even
     when the phone is held sideways. Then the game itself is turned 90° (the name and lobby screens stay as they are).
     Which way round comes from the motion sensor where the phone gives it freely (Android); the ↻ button flips it. */
  const coarse=matchMedia('(pointer:coarse)').matches;let turn=0,tilt=1,tiltSet=false;
  try{tilt=store('lumi-rescue-tilt')==='-1'?-1:1;tiltSet=store('lumi-rescue-tilt')!=null;}catch{}
  addEventListener('devicemotion',e=>{if(tiltSet)return;const x=e.accelerationIncludingGravity?.x;if(x==null||Math.abs(x)<6)return;const t=x>0?1:-1;if(t!==tilt){tilt=t;applyTurn();}});
  const GW=()=>turn?innerHeight:innerWidth,GH=()=>turn?innerWidth:innerHeight;
  function pt(e){const x=e.clientX,y=e.clientY;return turn===1?{x:y,y:innerWidth-x}:turn===-1?{x:innerHeight-y,y:x}:{x,y};}
  function applyTurn(){
    const want=document.body.classList.contains('playing')&&coarse&&innerHeight>innerWidth?tilt:0,g=$('#game');
    turn=want;document.body.classList.toggle('turned',!!turn);
    g.style.cssText=turn?`width:${innerHeight}px;height:${innerWidth}px;left:${turn===1?innerWidth:0}px;top:${turn===1?0:innerHeight}px;transform:rotate(${turn*90}deg)`:'';
    resize();
  }
  $('#flip').onclick=()=>{tilt=-tilt;tiltSet=true;store('lumi-rescue-tilt',String(tilt));applyTurn();};
  function setPlaying(on){
    if(document.body.classList.contains('playing')===on)return;
    document.body.classList.toggle('playing',on);$('#game').classList.toggle('hidden',!on);if(on){ui.classList.add('hidden');ui.dataset.key='';}applyTurn();
  }
  // (2026-12-01: a class of 30 found it laggy — phones draw at most 1.5x sharp and lighter when a frame takes too long)
  const GOV=window.RescueStage.governor(1.5);
  function resize(){const dpr=GOV.dpr();cv.width=Math.round(GW()*dpr);cv.height=Math.round(GH()*dpr);}
  addEventListener('resize',()=>applyTurn());

  /* ── Shooting ── Drag to aim (a dashed line), let go to shoot. My bullets are drawn at once and checked against the
     meteors here too, so a hit sparks immediately; the teacher's computer has the final say.
     With a skill (from a skill orb, a few seconds): no bullets needed, and it keeps firing while the finger is down. */
  const SIDE=118;   // the bullet column on the right (CSS px)
  let aim=null,myShots=[],shotN=0,lastShotAt=0,myN=0,orbHit=-1e9;
  const SK=window.RescueStage.SKILL;
  const mySkill=()=>{const k=mine?.sk;return k&&S&&gameNow()<k.t1?k.k:'';};
  const view=()=>window.RescueStage.viewport(GW(),GH(),{padR:SIDE});
  const order=()=>S?S.p.slice().sort((a,b)=>a.seq-b.seq):[];
  function myTurret(){const list=order(),i=list.findIndex(p=>p.id===myId());return i<0?null:R.turretAt(i,list.length);}
  function aimAt(e){const P=pt(e),v=view(),T=myTurret();if(!T)return null;const wx=(P.x-v.ox)/v.k,wy=(P.y-v.oy)/v.k;return R.aimLimit(Math.atan2(wy-T.y,wx-T.x));}
  const pending=()=>Math.max(0,shotN-(mine?.ln||0));
  const ammo=()=>Math.max(0,(mine?.ammo||0)-pending());
  const canShoot=()=>S&&S.ph==='play'&&mine&&$('#ask').classList.contains('hidden');
  // Several fingers at once (2026-12-02: students tap fast, some with two thumbs): each finger aims on its own and shoots
  // when it lets go; the aim line follows the newest finger. A tap too soon after the last shot (0.25 s apart) is not lost:
  // it waits its turn (at most 4 waiting), so every tap fires.
  const fingers=new Map();let waiting=[];
  const newest=()=>{let f=null;for(const v of fingers.values())f=v;aim=f;};
  cv.addEventListener('pointerdown',e=>{
    if(!canShoot())return;e.preventDefault();R.sfx.unlock();
    if(!mySkill()&&ammo()-waiting.length<=0){if(!waiting.length){R.sfx.empty();openAsk();}return;}
    const a=aimAt(e);if(a==null)return;fingers.set(e.pointerId,{id:e.pointerId,a});newest();cv.setPointerCapture?.(e.pointerId);
    if(mySkill())shoot(a);
  });
  cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(f){const a=aimAt(e);if(a!=null)f.a=a;}});
  // (with a skill the shots already came while the finger was down: letting go just stops)
  const release=e=>{const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);newest();if(e.type==='pointerup'&&!mySkill())tapShot(f.a);};
  cv.addEventListener('pointerup',release);cv.addEventListener('pointercancel',release);
  function tapShot(a){if(shoot(a))return;if(canShoot()&&waiting.length<4&&ammo()-waiting.length>0)waiting.push(a);}
  setInterval(()=>{if(!waiting.length)return;if(!canShoot()||mySkill()){waiting=[];return;}if(now()-lastShotAt>=C.SHOT.COOL){const a=waiting.shift();if(!shoot(a))waiting=[];}},30);
  // a finger that never came back up (the phone was locked, the app switched): forget it
  const forget=()=>{fingers.clear();aim=null;waiting=[];};
  addEventListener('blur',forget);document.addEventListener('visibilitychange',()=>{if(document.hidden)forget();});
  // Shots go to the teacher's computer together, every BUNDLE ms (longer in a big class): a class of 30 sending every shot on its
  // own went over the cloud's limit and everything lagged (2026-12-01). The phone still shows each shot at once.
  let outShots=[],outAt=0;
  function queueShot(s){outShots.push(s);if(!outAt)outAt=now()+R.bundleMs(S?S.p.length:1);}
  setInterval(()=>{if(outShots.length&&now()>=outAt){send({k:'fire',s:outShots});outShots=[];outAt=0;}},40);
  let lastPew=0;
  function shoot(a){
    const sk=mySkill();
    if(mine?.stun&&gameNow()<mine.stun){note('⚡ 被电到了，等一下才能开枪','bad');return false;}
    if(!canShoot()||(!sk&&ammo()<=0)||now()-lastShotAt<(sk?C.SKILL.RATE[sk]:C.SHOT.COOL))return false;
    const T=myTurret();if(!T)return false;lastShotAt=now();
    const t=gameNow();if(!sk)shotN++;   // (skill shots use no bullet: they keep the number, so the count of bullets stays right)
    for(const b of R.makeShots(sk,T,a,t,S.m))myShots.push({id:'L'+(++myN),by:myId(),te:0,ck:t,...b});
    queueShot([Math.round(a*1000)/1000,Math.round(t),shotN]);
    if(sk==='laser'){if(now()-lastPew>380){lastPew=now();R.sfx.beam();}}else if(sk==='big')R.sfx.cannon();else if(!sk||now()-lastPew>100){lastPew=now();R.sfx.laser();}
    buzz(sk?4:6);
    if(!sk&&ammo()<=0)autoOpen();
    return true;
  }
  // out of bullets: the card opens by itself (but not when that last bullet broke a skill orb: the skill is coming)
  function autoOpen(){setTimeout(()=>{if(mySkill()||ammo()>0||!canShoot())return;if(now()-orbHit<1500)return autoOpen();openAsk();},450);}
  // My bullets flying: the first meteor they touch (as far as this phone knows) stops them with a spark; a laser sparks
  // on everything in its line at once.
  function flyMine(t){
    for(const b of myShots){
      if(b.lz){if(!b.sp){b.sp=1;for(const [m,M] of R.beam(b,b.t0,S.m,S.lk))sparks.push({id:-sparks.length-1,k:'hit',x:M.x,y:M.y,at:b.t0,w:m.k});}continue;}
      while(!b.te&&b.ck<t){const s=Math.min(t,b.ck+14);b.ck=s;const P=R.bPos(b,s);
        if(R.offScreen(P)||s-b.t0>C.SHOT.LIFE){b.te=s;break;}
        const WB=S.m.find(m=>m.k==='b'&&m.bv==='whale');if(WB){const W=R.whaleAt(WB,s);if(W.open&&Math.hypot(P.x-W.mx,P.y-W.my)<C.BV.whale.GULP){b.te=s;break;}}   // swallowed by the whale
        const h=R.touch(b,P,s,S.m,S.lk);
        if(h&&h[2]){b.te=s;sparks.push({id:-sparks.length-1,k:'ting',x:P.x,y:P.y,at:s});if(now()-tingAt>150){tingAt=now();R.sfx.ting();}break;}
        if(h){b.te=s;if(h[0].k==='k')orbHit=now();sparks.push({id:-sparks.length-1,k:'hit',x:P.x,y:P.y,at:s,w:h[0].k});
          if(b.bg)sparks.push({id:-sparks.length-1,k:'nova',x:P.x,y:P.y,at:s});}}
    }
    myShots=myShots.filter(b=>!b.te||t-b.te<400);
    while(sparks.length&&t-sparks[0].at>500)sparks.shift();
  }

  /* ── The question card (reloading) ── Opens by itself when the bullets run out, or with 装弹. No time limit.
     It stays open after a right answer (the next question comes) until the student goes back to shooting: it never
     closes by itself, so taps meant for the next question can't turn into wasted shots (the teacher's playtest).
     When the bullets are full it says so and waits for 回去战斗. Redrawn only when it changes, so typing is never lost. */
  let qKey='',busyAns=false,ansAt=0,needAt=0,flash=null;
  // (For 0.7 s after opening the card ignores touches: a student still tapping to shoot must not pick an answer by accident.)
  let armTimer=0;
  function openAsk(){if(!mine||S?.ph!=='play'||mySkill())return;const box=$('#ask');box.classList.remove('hidden');box.classList.add('arming');
    clearTimeout(armTimer);armTimer=setTimeout(()=>box.classList.remove('arming'),700);fingers.clear();aim=null;waiting=[];qKey='';drawAsk();}
  function closeAsk(){$('#ask').classList.add('hidden');qKey='';}
  $('#reload').onclick=()=>{R.sfx.unlock();if(mySkill()){closeAsk();return;}if($('#ask').classList.contains('hidden'))openAsk();else if(ammo()>0||mySkill())closeAsk();};
  function askState(){
    if(!mine)return 'none';
    if(flash&&now()<flash.until)return 'flash:'+flash.n;   // "right! +3" for a moment, then the next question
    if(mine.ammo>=C.AMMO.MAX)return 'full';
    if(gameNow()<mine.cd)return 'cool:'+mine.q;
    if(mine.q<0)return 'none';
    if(!qs[mine.q])return 'load:'+mine.q;
    return `q:${mine.q}:${mine.rs}`;
  }
  function drawAsk(){
    const box=$('#ask');if(box.classList.contains('hidden')||!S)return;
    const key=askState();
    if(key.startsWith('load')&&now()-needAt>1500){needAt=now();send({k:'need',q:mine.q});}
    if(key===qKey){if(key.startsWith('cool'))setText($('#coolN'),String(Math.max(0,Math.ceil((mine.cd-gameNow())/1000))));
      const ca=box.querySelector('.card-ammo'),a=ammo();if(ca&&ca.dataset.n!==String(a)){ca.dataset.n=a;ca.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('on',i<a));setText(ca.querySelector('em'),`${a}/${C.AMMO.MAX}`);}
      backBtn(key);return;}
    qKey=key;busyAns=false;
    // the top strip: bullets so far (pips) and the way back to shooting
    const a=ammo(),bonus=(mine.streak||0)%C.AMMO.STREAK===C.AMMO.STREAK-1;
    const top=`<div class="card-top"><b>装弹 RELOAD</b><span class="card-ammo">${Array.from({length:C.AMMO.MAX},(_,i)=>`<i class="${i<a?'on':''}"></i>`).join('')}<em>${a}/${C.AMMO.MAX}</em></span>
      <button class="back hidden" id="askClose">回去战斗 ✕</button></div>`;
    if(key.startsWith('flash'))box.innerHTML=`<div class="card">${top}<div class="state ok"><div class="mark">✓</div><h2>答对了！+${flash.gain} 发</h2><p>${flash.gain>C.AMMO.ANSWER?'连对奖励！':'下一题来了…'}</p></div></div>`;
    else if(key==='full')box.innerHTML=`<div class="card">${top}<div class="state full"><div class="mark">${C.AMMO.MAX}</div><h2>子弹满了！</h2><p>去打陨石吧，用掉了再回来答题。<br>Full: go and shoot!</p><button class="big-go" id="askBack">回去战斗 ▸</button></div></div>`;
    else if(key.startsWith('cool'))box.innerHTML=`<div class="card">${top}<div class="state bad"><div class="mark">✗</div><h2>答错了</h2><p>这题等一下会再出现。This question will come back.</p><p class="cool"><b id="coolN">${Math.max(0,Math.ceil((mine.cd-gameNow())/1000))}</b> 秒后下一题</p></div></div>`;
    else if(key.startsWith('load')||key==='none')box.innerHTML=`<div class="card">${top}<div class="state"><p class="dots">题目加载中 Loading</p></div></div>`;
    else{const q=qs[mine.q];box.innerHTML=`<div class="card">${top}<p class="tag">答对 +${C.AMMO.ANSWER} 发${bonus?' · 再对一题多 1 发！':''}</p>${questionHtml(q)}</div>`;wireQuestion(q,mine.q);}
    $('#askClose')&&($('#askClose').onclick=closeAsk);$('#askBack')&&($('#askBack').onclick=closeAsk);
    backBtn(key);
  }
  // the way back to shooting: there when there are bullets, and bright when a skill is waiting
  function backBtn(key){
    const b=$('#askClose');if(!b)return;const sk=mySkill(),show=(ammo()>0||!!sk)&&key!=='full';
    b.classList.toggle('hidden',!show);b.classList.toggle('hot',!!sk);setText(b,sk?`⚡ ${SK[sk].name}！回去射击`:'回去战斗 ✕');
  }
  const setText=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t;};
  function questionHtml(q){
    const letter=k=>'ABCDE'[k];
    const body=q.type==='fill'?`<div class="fill-row"><input class="fill" id="fill" autocomplete="off" autocapitalize="off" placeholder="写答案 Your answer"><button class="go" id="send">确定</button></div>`
      :`<div class="opts ${q.options.every(o=>String(o).length<=18)?'two':''}">${q.options.map((o,k)=>`<button class="opt c${k}" data-n="${k+1}"><span class="k">${letter(k)}</span><span>${esc(o)}</span></button>`).join('')}</div>${q.type==='multi'?'<button class="go wide" id="send" disabled>确定 Check</button>':''}`;
    return `<p class="q">${esc(q.text)}</p>${q.img?`<img class="q-img" src="${esc(q.img)}" alt="">`:''}${q.type==='multi'?'<p class="hint">选出全部正确答案 Choose all correct answers</p>':''}${body}<p class="msg" id="msg"></p>`;
  }
  function wireQuestion(q,i){
    const box=$('#ask');
    const submit=(v,els)=>{if(busyAns||S?.ph!=='play')return;busyAns=true;ansAt=now();els.forEach(e=>e.classList.add('sent'));box.querySelectorAll('.opt,#send,#fill').forEach(e=>e.disabled=true);
      setText($('#msg'),'检查中… Checking');send({k:'ans',q:i,v});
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
    if(m.rk===1){R.sfx.reload();buzz(30);flash={n:m.rs,gain:m.gain,until:now()+650};setTimeout(drawAsk,680);
      if($('#ask').classList.contains('hidden'))note(`装弹 +${m.gain} 发！`,'good');}
    else if(m.rk===0){R.sfx.wrong();buzz(90);}
    drawAsk();
  }

  /* ── HUD ── */
  const showMute=()=>{$('#mute').innerHTML=RA?.mode==='off'
    ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
    :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';};
  $('#mute').onclick=()=>{if(!RA)return;RA.unlock();RA.mode=RA.mode==='off'?'all':'off';showMute();};showMute();
  let hudKey='',riftBuzz=0;
  // the giant rift's burst: the seconds left when 5 or fewer (0 otherwise); the phone buzzes in the last 3
  function riftLeft(B){if(!B||B.bv!=='rift')return 0;const e=gameNow()-B.t0,V=C.BV.rift;if(e<1500)return 0;const left=V.BURST-(e%V.BURST),s=Math.ceil(left/1000);
    if(s<=3&&s!==riftBuzz){riftBuzz=s;buzz(40);}if(s>3)riftBuzz=0;return s<=5?s:0;}
  function drawHud(){
    const a=ammo(),col=C.COLORS[mine?.col]||'#2ef2ff',B=S.m.find(m=>m.k==='b'),sk=mySkill();
    const key=[Math.ceil(S.hull),S.sc,a,col,S.st,S.wv,now()-waveAt<4000,B?B.hp:'',S.ph,$('#ask').classList.contains('hidden'),sk,B&&B.bv==='eye'&&R.ePos(B,gameNow()).open,Array.isArray(B?.cg),B&&B.bv==='whale'&&R.whaleAt(B,gameNow()).open,riftLeft(B),S.m.some(m=>m.k==='v'&&m.vs==='m')].join('|');if(key===hudKey)return;hudKey=key;
    waveBar();
    const h=$('#hHull');h.querySelector('i').style.width=R.clamp(S.hull,0,100)+'%';setText(h.querySelector('b'),Math.ceil(S.hull)+'%');h.className='mini'+(S.hull<=30?' low':S.hull<=60?' mid':'');
    setText($('#hKills'),String(S.sc||0));
    $('#game').style.setProperty('--me',col);
    setText($('#ammoN'),sk?'∞':String(a));$('#side').classList.toggle('skill',!!sk);if(sk)$('#side').style.setProperty('--sk',SK[sk].col);
    $('#pips').innerHTML=Array.from({length:C.AMMO.MAX},(_,i)=>`<i class="${i<a?'on':''}"></i>`).join('');
    $('#reload').classList.toggle('glow',a===0&&!sk);
    $('#boss').classList.toggle('hidden',!B);if(B){setText($('#bossName'),bossName());$('#boss i').style.width=(B.hp/B.max*100)+'%';setText($('#bossHp'),`${B.hp}/${B.max}`);}
    const ban=S.ph==='play'&&S.ct<C.WARM&&!S.ts?'练习：拖动瞄准，放开发射':S.st==='warn'?'⚠ '+(S.bv==='?'?'神秘 Boss':bossName())+'正在接近！':S.st==='boss'&&B&&B.bv==='eye'&&R.ePos(B,gameNow()).open?'魔眼睁开了！快打':S.st==='boss'&&B&&B.bv==='mother'&&Array.isArray(B.cg)?'母舰充能中！一起打断它':S.st==='boss'&&B&&B.bv==='whale'&&R.whaleAt(B,gameNow()).open?'鲸鱼张嘴了！别打嘴巴':S.st==='boss'&&B&&B.bv==='snake'?'只打头！身体会挡子弹':'';
    setText($('#banner'),ban);$('#banner').classList.toggle('hidden',!ban);$('#banner').classList.toggle('hot',S.st==='warn');$('#banner').classList.toggle('low',!!B);
    $('#pause').classList.toggle('hidden',S.ph!=='pause');
  }

  /* My skill: a badge at the top (its name, "hold to fire", the time running down); a note when it runs out. */
  let badgeSk='',skBigT=0;
  // (2026-12-03 teacher) a skill is used, not saved: the moment it comes a big sign says which, and the answer card stays shut
  function skBig(k){const I=SK[k]||SK.spread,el=$('#skBig');if(!el)return;el.style.setProperty('--sk',I.col);
    el.innerHTML=`<img src="./img/sk-${k}.png" alt="" onerror="this.remove()"><b>${I.name}</b><span>按住屏幕一直射！不用子弹</span>`;
    el.className='sk-big show';clearTimeout(skBigT);skBigT=setTimeout(()=>{el.className='sk-big';},1800);}
  function skillBadge(){
    const sk=mySkill(),el=$('#skill');
    if(sk&&!$('#ask').classList.contains('hidden'))closeAsk();
    if(sk!==badgeSk){
      if(badgeSk&&!sk&&S?.ph==='play')note(ammo()>0?'技能结束了':'技能结束了，答题装弹吧');
      badgeSk=sk;el.classList.toggle('hidden',!sk);
      if(sk){const I=SK[sk];el.style.setProperty('--sk',I.col);el.innerHTML=`<b><img src="./img/sk-${sk}.png" alt="" onerror="this.remove()">${I.name}</b><span>按住一直射<br>不用子弹</span><i><em></em></i>`;}}
    if(sk)el.querySelector('em').style.width=R.clamp((mine.sk.t1-gameNow())/C.SKILL.T,0,1)*100+'%';
  }

  /* The wave bar (1 · 2 · 3 · King) and the big words in the middle: WAVE N when a wave starts, a countdown in the calm
     seconds before the next one (the same as the big screen, from the game clock). */
  // (2026-12-09) when a boss appears: a card in the middle for 3 s with its picture, name and its one rule
  const BOSS_CARD={king:['b','在它撞到基地前打碎它！'],rift:['rift-tear-2','越撕越开，张到最大就爆发！一直打它'],mother:['boss-mother','它充能时全班一起打，打断大炮！'],
    eye:['boss-eye-open','睁眼才打得到！闭眼时打旁边的能量球'],snake:['boss-snake-head','只打头！身体会挡子弹'],whale:['boss-whale','张嘴时别打，子弹会被吞掉！']};
  const bossCard=bv=>{const [pic,rule]=BOSS_CARD[bv]||BOSS_CARD.king;return `<img class="bimg" src="img/${pic}.png" alt="" onerror="this.remove()"><b class="in boss">${(R.C.BV[bv]||R.C.BV.king).n}</b><span>${rule}</span>`;};
  const WAVE_BIG={1:['WAVE 1','陨石来袭！'],2:['WAVE 2','飞碟、黑洞、太空蛇、冰冻、闪电、时空裂缝！'],3:['WAVE 3','外星舰队、护盾机、幽灵陨石来袭！']};
  function waveBar(){
    const t=gameNow(),B=R.waveBounds(S.len),wi=R.waveInfo(t,S.len),segs=$('#hWaves').children;
    for(let i=0;i<3;i++){const [s,e]=B[i],f=R.clamp((t-(i?s:0))/((e-(i?s:0))||1),0,1);segs[i].firstChild.style.width=f*100+'%';segs[i].classList.toggle('on',S.st==='main'&&wi.wave===i+1);}
    segs[3].firstChild.style.width=S.st==='main'?'0%':'100%';segs[3].classList.toggle('on',S.st!=='main');
    let big='';
    if(S.ph==='play'&&S.st==='main'&&$('#ask').classList.contains('hidden')){
      if(wi.calm){const n=Math.ceil(wi.left/1000),nx=wi.wave+1;big=`<small>${nx<=3?'下一波':'最后'}</small><b>${nx<=3?'WAVE '+nx:'陨石王'}</b><em>${n}</em>`;}
      else if(now()-waveAt<2600&&WAVE_BIG[S.wv]){const [a,b]=WAVE_BIG[S.wv];big=`<b class="in">${a}</b><span>${b}</span>`;}}
    else if(S.ph==='play'&&S.st==='boss'&&now()-bossAt<2800&&$('#ask').classList.contains('hidden'))big=bossCard(S.m.find(m=>m.k==='b')?.bv||S.bv);
    const el=$('#waveBig');if(el.dataset.h!==big){el.dataset.h=big;el.innerHTML=big;el.classList.toggle('hidden',!big);el.classList.toggle('calm',big.includes('<em>'));}
  }

  /* ── Screens by phase ── */
  function screens(){
    if(!S||!up||kicked||otherDev)return;
    if(S.ph==='lobby')return lobby();
    if(S.ph==='end')return ending();
    if(!mine){screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');return;}
    setPlaying(true);
    const c=$('#count');if(S.ph==='count'){c.classList.remove('hidden');setText(c,String(Math.max(1,Math.ceil(S.cd/1000))));}else c.classList.add('hidden');
    drawHud();drawAsk();
  }
  // (2026-11-29: the outline dome and the long list looked ugly — now the real turret, turning and firing, and four short tips)
  const ICON={aim:'<svg viewBox="0 0 32 32" fill="none" stroke="#2ee6ff" stroke-width="2.6" stroke-linecap="round"><circle cx="16" cy="16" r="9"/><circle cx="16" cy="16" r="2.5" fill="#2ee6ff"/><path d="M16 2v6M16 24v6M2 16h6M24 16h6"/></svg>',
    ask:'<svg viewBox="0 0 32 32" fill="none" stroke="#ffd23f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="22" height="24" rx="4"/><path d="M12.5 12.5a3.6 3.6 0 1 1 5 3.3c-1 .5-1.5 1.2-1.5 2.4"/><circle cx="16" cy="22.5" r="1.3" fill="#ffd23f"/></svg>',
    orb:'<svg viewBox="0 0 32 32"><path d="M16 2l12 7v14l-12 7-12-7V9z" fill="none" stroke="#ff4fd8" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 8l-6 10h5l-3 7 7-11h-5z" fill="#fff"/></svg>',
    king:'<svg viewBox="0 0 32 32"><path d="M4 24l2-14 6 6 4-9 4 9 6-6 2 14z" fill="#ff8a3d" stroke="#ffd23f" stroke-width="1.6" stroke-linejoin="round"/><rect x="4" y="25" width="24" height="3" rx="1.5" fill="#ffd23f"/></svg>'};
  const rgba=(hex,a)=>{const n=parseInt(String(hex).slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;};
  let spinning=false;
  const bossName=()=>(C.BV[S.bv]||C.BV.king).n;
  function spinTurret(){const cv=$('#myTurret');if(!cv||!cv.getClientRects().length){spinning=false;return;}window.RescueStage.preview(cv,cv.dataset.col,performance.now());requestAnimationFrame(spinTurret);}
  function lobby(){
    const n=S.p.length,col=C.COLORS[mine?.col]||'#2ef2ff';
    const drew=screen(`${head()}<div class="me-card" style="--c:${col};--cg:${rgba(col,.35)};--cb:${rgba(col,.16)}"><canvas class="my-turret" id="myTurret" data-col="${col}"></canvas>
      <p class="me-name">${esc(me?.name||'')}</p><p class="small">你的炮台 Your turret</p></div>
      <p class="wait"><i></i>等老师开始 Waiting<span class="dots"></span></p><p class="crew">防卫队 <b>${n}</b> 人</p>
      <div class="tips4"><div>${ICON.aim}<b>拖动瞄准</b><span>放开就发射</span></div><div>${ICON.ask}<b>没子弹就答题</b><span>答对 +3 发</span></div>
        <div>${ICON.orb}<b>打中技能球</b><span>按住一直射</span></div><div>${ICON.king}<b>打爆${S.bv==='?'?'神秘 Boss':bossName()}</b><span>${S.ts?'测试 Boss 模式':'守住基地！'}</span></div></div>
      <p class="hint">游戏开始时手机横拿 · Hold your phone sideways</p>`,'lobby:'+n+':'+col+':'+S.bv+':'+S.ts);
    if(drew!==false&&!spinning){spinning=true;requestAnimationFrame(spinTurret);}
  }
  // (2026-11-29: was a plain list — now like the teacher's results: ribbon, stars, my numbers in tiles, my turret if I broke the King)
  function ending(){
    const e=S.end;if(!e)return;const m=e.me.get(myId()),col=C.COLORS[mine?.col]||'#2ef2ff',fin=e.fin&&e.fin===myId();
    const title={win:'陨石王被击碎了！基地守住了！',breach:'陨石王撞上了基地……',lost:'基地被摧毁了……',stop:'这一局结束了'}[e.o];
    const RIB={win:['胜利','VICTORY'],breach:['失败','DEFEAT'],lost:['失败','DEFEAT'],stop:['结束','GAME OVER']}[e.o];
    const acc=m&&m.shots?Math.round(m.hits/m.shots*100):0;
    const tile=(n,label,sub='')=>`<div class="st"><b>${n}</b><small>${label}</small>${sub?`<em>${sub}</em>`:''}</div>`;
    const drew=screen(`<div class="res res-phone res-${e.o}" style="--c:${col};--cg:${rgba(col,.35)}">
      <img class="res-logo" src="./img/logo.png" alt="" onerror="this.remove()"><div class="res-ribbon"><b>${RIB[0]}</b><span>${RIB[1]}</span></div>
      ${e.o!=='stop'?`<div class="res-stars">${[0,1,2].map(i=>`<i class="${i<e.s?'on':''}" style="--d:${0.35+i*0.28}s"></i>`).join('')}</div>`:''}
      <h2 class="res-title">${esc(title)}</h2>
      ${fin?`<div class="res-fin"><canvas class="my-turret" id="myTurret" data-col="${col}"></canvas><p>最后一击是你！</p></div>`:''}
      ${m?`<p class="res-me">${esc(me?.name||'')}</p><div class="res-stats">${tile(`${m.firstOk}/${m.firstN}`,'第一次就答对')}${tile(m.right,'一共答对',m.fixed?`订正 ${m.fixed} 题`:'')}${tile(m.hits,'命中',m.shots?`命中率 ${acc}%`:'')}${tile(m.kills,'击碎')}</div>`:''}
      <p class="res-class">全班击碎 <b>${e.ta.kills}</b> · 答对 <b>${e.ta.right}</b> 题 · 基地剩 <b>${e.hull}%</b></p>
      <p class="wait"><i></i>等老师开下一局 Waiting<span class="dots"></span></p></div>`,'end:'+e.o+e.s+e.ta.kills);
    if(fin&&drew!==false&&!spinning){spinning=true;requestAnimationFrame(spinTurret);}
  }


  /* ── Drawing: every frame while playing ── */
  function frame(){
    requestAnimationFrame(frame);
    if(!S||$('#game').classList.contains('hidden'))return;
    const t=gameNow();if(S.ph==='play')flyMine(t);
    if(aim&&mySkill())shoot(aim.a);   // a skill: keeps firing while the finger is down
    skillBadge();
    const dpr=cv.width/GW(),t0=now();
    window.RescueStage.render(ctx,GW(),GH(),dpr,{ct:t,hull:S.hull,st:S.st,ms:S.m,bs:S.b.filter(b=>b.by!==myId()),ps:order(),fx:S.fx.concat(sparks)},t0,
      {padR:SIDE,me:myId(),aim:aim?aim.a:null,mine:myShots,lk:S.lk,lite:GOV.lite(S.p.length)});
    if(GOV.track(now()-t0,t0))resize();
    // a boss's danger moment: the hum (quieter on the phone) and the heartbeat
    {const RS=S.ph==='play'?window.RescueStage.bossPressure(S.m,t,S.p.filter(p=>!p.away).length):null;RA?.riftHum?.(RS?RS.hum:0,RS?RS.heat:0,true);
      if(RS&&RS.hot&&t0-beatAt>620-360*RS.heat){beatAt=t0;R.sfx.beat();}}
  }
  let beatAt=0;
  requestAnimationFrame(frame);
  setInterval(()=>{if(S&&(S.ph==='play'||S.ph==='count'||S.ph==='pause')&&mine&&!otherDev){drawHud();drawAsk();waveBar();}},250);

  findRooms();
  const ver=R.freshen(()=>!!room);if(ver)$('#ver').textContent='版本 '+ver;
  if(local){window.__phone={get S(){return S;},get mine(){return mine;},id:myId,shoot,ammo,aimAtWorld:(x,y)=>{const T=myTurret();return T?R.aimLimit(Math.atan2(y-T.y,x-T.x)):null;},openAsk,aiming:()=>!!aim};}   // test mode only
})();
