/* 喷漆大作战 — the student's phone, held sideways. Pick the teacher's room, pick your name (the same class list as the
   online practice, so results can go to Lumi later), then paint: drag anywhere to walk; the floor you walk over takes
   your team's colour while your can has paint; out of paint → answer a question to fill it.
   This phone walks its sprayer itself and paints its own floor at once; a few times a second it sends the points of its
   way (when, where, painting or not). The computer follows exactly those points and paints the same cells; its floor
   comes back in every snapshot, and this phone lays its own newest steps (the ones the computer hasn't reached yet) on
   top again, so nothing it painted disappears. It never has the answers. */
(()=>{
  'use strict';
  const P=window.PaintGame,C=P.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?P.createLocalNet(Number(qp.get('lag'))||0,Number(qp.get('loss'))||0):P.createNet(window.STUDYLOG_CLOUD||{});
  const cfg=window.STUDYLOG_CLOUD||{};
  const $=s=>document.querySelector(s),ui=$('#ui'),cv=$('#cv'),ctx=cv.getContext('2d');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store=(k,v,s=localStorage)=>{try{if(v===undefined)return s.getItem(k);if(v===null)s.removeItem(k);else s.setItem(k,v);}catch{}return null;};
  const now=()=>performance.now();
  // Who I am: the same record as the online practice page ({level,id,name}), or a typed name ({guest,id,name}).
  const ME=local?'lumi-student-local':'lumi-student';
  const readMe=()=>{try{const v=JSON.parse(store(ME)||'null');return v&&v.id&&v.name?v:null;}catch{return null;}};
  let me=readMe();
  const DEV=(()=>{let d=store('lumi-paint-dev',undefined,sessionStorage);if(!d){d=Math.random().toString(36).slice(2,8);store('lumi-paint-dev',d,sessionStorage);}return d;})();
  const myId=()=>me?(me.guest?'g:':'s:')+me.id:'';
  P.pressFeedback();
  const PA=window.PaintAudio;PA?.setup({key:'lumi-paint-sound'});
  const buzz=ms=>{if(navigator.vibrate)try{navigator.vibrate(ms);}catch{}};
  const teamOf=t=>C.TEAMS[t]||C.TEAMS[0];

  let room=null,host='',up='',S=null,recvAt=0,off=null,mine=null,joinedAt=0,kicked=false,lastSnapAt=0,lastSend=0,otherDev=false;
  const qs=[];
  const send=m=>{lastSend=now();return net.post(up,'u',host?{...m,id:myId(),to:host}:{...m,id:myId()});};
  const gameNow=()=>!S?0:S.ph==='play'&&off!=null?now()+off:S.ct;

  /* ── Screens outside the game (room list, name, lobby, end) ── */
    // Codex's logo picture; the text title stays as the fallback (if the picture can't load)
  const brand=sub=>`<div class="brand"><img class="logo-img" src="./img/logo.png" alt="喷漆大作战 SPRAY WARS" onerror="this.parentNode.classList.add('noimg')"><h1 class="logo">喷漆大作战</h1><p class="logo-en${sub==='SPRAY WARS'?' plain':''}">${sub}</p></div>`;
  // the room list's top: three spray splats with drips (drawn here, nothing to download)
  function splat(cx,cy,r,seed,col){
    const R=P.rng(seed),n=16,pts=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=i%2?0.78+R()*0.12:0.98+R()*0.2;pts.push([cx+Math.cos(a)*r*k,cy+Math.sin(a)*r*k]);}
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let d=`M${mid(pts[n-1],pts[0]).join(' ')}`;
    for(let i=0;i<n;i++){const m=mid(pts[i],pts[(i+1)%n]);d+=` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;}
    const drips=[[-0.35,0.9],[0.15,1.35],[0.45,0.7]].map(([o,l])=>{const x=cx+o*r,w=r*0.17,y0=cy+r*0.5,y1=cy+r*(0.6+l*0.75);
      return `<path d="M${x-w} ${y0} V${y1} a${w} ${w} 0 0 0 ${2*w} 0 V${y0}Z" fill="${col}" stroke="#1b1830" stroke-width="4"/>`;}).join('');
    const dots=[0,1,2,3].map(()=>{const a=R()*6.28,dd=r*(1.25+R()*0.35);return `<circle cx="${(cx+Math.cos(a)*dd).toFixed(1)}" cy="${(cy+Math.sin(a)*dd*0.8).toFixed(1)}" r="${(3+R()*5).toFixed(1)}" fill="${col}" stroke="#1b1830" stroke-width="3"/>`;}).join('');
    return `<g>${drips}<path d="${d}Z" fill="${col}" stroke="#1b1830" stroke-width="4" stroke-linejoin="round"/>${dots}</g>`;
  }
  const COVER=`<svg class="cover-art" viewBox="0 0 360 160" aria-hidden="true"><g transform="translate(5 5)" opacity=".9" fill="#1b1830">${splat(70,70,46,3,'#1b1830')}${splat(180,58,44,8,'#1b1830')}${splat(290,74,42,5,'#1b1830')}</g>${splat(70,70,46,3,'#ff2e88')}${splat(180,58,44,8,'#1e9bff')}${splat(290,74,42,5,'#86e10e')}</svg>`;
  function screen(html,key=''){
    if(key&&ui.dataset.key===key)return false;ui.dataset.key=key;
    ui.innerHTML=`<div class="screen"><div class="box">${html}</div></div>`;ui.classList.remove('hidden');setPlaying(false);return true;
  }

  /* ── 1. Find the teacher's room ── */
  const rooms=new Map();let roomTimer=0;
  function findRooms(){
    if(qp.get('r'))return pickRoom(qp.get('r'),qp.get('h')||'');
    net.join('paint-lobby',(ev,p)=>{if(ev==='room'&&p?.room){rooms.set(String(p.room)+'|'+(p.hid||''),{...p,room:String(p.room),at:Date.now()});drawRooms();}});
    clearInterval(roomTimer);drawRooms();roomTimer=setInterval(drawRooms,2000);
  }
  function drawRooms(){
    if(room)return;
    const best=new Map();for(const r of rooms.values()){if(Date.now()-r.at>=6000||r.ph==='closed')continue;const o=best.get(r.room);if(!o||r.at>o.at)best.set(r.room,r);}
    const list=[...best.values()].sort((a,b)=>a.room<b.room?-1:1),down=net.downFor()>4000;
    const key='rooms:'+(down?'down':list.map(r=>r.room+'/'+r.n+'/'+(r.hid||'')).join(','));
    if(!screen(`<div class="cover-wrap"><img class="cover-img" src="./img/cover.webp" alt="" onerror="this.parentNode.classList.add('noimg')">${COVER}</div>${brand('SPRAY WARS')}${list.length?`<p class="sub">点老师的房间 Tap your teacher's room</p><div class="list">${list.map(r=>`<button class="room" data-room="${esc(r.room)}" data-hid="${esc(r.hid||'')}"><span>房间 ${esc(r.room)}</span><small>${r.n} 人</small></button>`).join('')}</div>`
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
    $('#yes').onclick=()=>{P.sfx.unlock();joinRoom();};
    $('#notme').onclick=()=>{store(ME,null);me=null;pickLevel();};
    $('#back')&&($('#back').onclick=backToRooms);
  }
  async function pickLevel(){
    screen(`${head()}<p class="sub dots">找名单 Loading the class list</p>`);
    const L=await loadPortal();
    if(!L){screen(`${head()}<p class="sub">读不到名单 Can't load the list</p><button class="big-btn" id="retry">再试一次 Try again</button><p class="again"><button class="ghost" id="guest">打名字加入 Type my name</button></p>`);
      $('#retry').onclick=pickLevel;$('#guest').onclick=guest;return;}
    screen(`${head()}<p class="sub">你是哪一年级？ Your form</p><div class="grid">${L.map(p=>`<button class="tile" data-level="${esc(p.level)}">${esc(p.level)}</button>`).join('')}</div>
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
      box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{const s=students.find(x=>x.id===b.dataset.id);me={level,id:s.id,name:s.name};store(ME,JSON.stringify(me));P.sfx.unlock();joinRoom();});};
    find.oninput=draw;draw();$('#lv').onclick=pickLevel;
  }
  function guest(){
    screen(`${head()}<p class="sub">打你的名字 Your name</p><input class="field" id="gname" maxlength="16" autocomplete="off" placeholder="名字 Name"><button class="big-btn" id="go" disabled>加入 JOIN</button>
      <p class="again"><button class="ghost" id="lv">← 用名单 Class list</button></p>`);
    const input=$('#gname'),go=$('#go');input.oninput=()=>{go.disabled=!input.value.trim();};
    input.onkeydown=e=>{if(e.key==='Enter'&&input.value.trim())go.click();};
    go.onclick=()=>{me={guest:true,id:Math.random().toString(36).slice(2,10),name:input.value.trim().slice(0,16)};store(ME,JSON.stringify(me));P.sfx.unlock();joinRoom();};
    $('#lv').onclick=pickLevel;if(!('ontouchstart' in window))input.focus();
  }

  /* ── 3. Join and listen ── */
  const sendJoin=()=>send({k:'join',name:me.name,dev:DEV,lv:me.level||''});
  function joinRoom(){
    net.leave('paint-lobby');up=`paint-${room}-u`;joinedAt=now();goFullscreen();
    const mineHost=p=>!p?.hid||!host||p.hid===host;
    net.join(`paint-${room}`,(ev,p)=>{if(ev==='snap')onSnap(p);else if(ev==='q'){if(mineHost(p))onQuestions(p);}else if(ev==='closed'){if(mineHost(p))closed();}});
    sendJoin();screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');
  }
  function goFullscreen(){
    if(!matchMedia('(pointer:coarse)').matches)return;
    const el=document.documentElement;
    try{(el.requestFullscreen?.({navigationUI:'hide'})||Promise.reject()).then(()=>window.screen.orientation?.lock?.('landscape')).catch(()=>{});}catch{}
  }
  function message(text,btn,fn){screen(`${brand('SPRAY WARS')}<p class="sub">${text}</p><button class="big-btn" id="again">${btn}</button>`);$('#again').onclick=fn;}
  function closed(){up='';message('老师已经关掉房间。<br>The room is closed.','重新找房间 Find a room',()=>location.reload());}
  // Keep telling the teacher we are here (this also rejoins after the teacher's page reloads).
  setInterval(()=>{if(!up||kicked||otherDev||now()-joinedAt<1200)return;if(!mine)sendJoin();else if(now()-lastSend>4000)send({k:'hi'});},1500);
  addEventListener('pagehide',()=>{if(up&&!kicked&&mine)send({k:'bye'});});
  setInterval(()=>{$('#net').classList.toggle('hidden',!up||!S||kicked||now()-lastSnapAt<4000||S.ph==='end');},1000);

  function onQuestions(p){for(const [i,q] of p.items||[])qs[i]=q;qKey='';drawAsk();}
  let lastRs=null,lastPh='';const snapTimes=[];
  function onSnap(raw){
    if(kicked||!up)return;
    if(raw.hid){if(!host)host=raw.hid;else if(raw.hid!==host){if(now()-Math.max(lastSnapAt,joinedAt)<8000)return;host=raw.hid;mine=null;}}
    const s=P.unpack(raw),t=now();lastSnapAt=t;snapTimes.push(Math.round(t));if(snapTimes.length>200)snapTimes.shift();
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
      // where I stand: the computer's word at the start, after (re)joining, and while the game isn't running
      if(first||!pos||s.ph==='count'||s.ph==='lobby'){pos={x:m.lx,y:m.ly};trail.length=0;outbox.length=0;sentPts.length=0;usesOut.length=0;if(s.ph!=='play')useN=0;lastPt=null;dir=[0,0];segPaint=false;}}
    if(s.ph!==lastPh){phase(was,s.ph);lastPh=s.ph;}
    rebuild();events(s);screens();
  }
  function phase(was,ph){
    if(ph==='play'&&was==='count'){P.sfx.go();buzz(60);}
    if(ph==='count'){closeAsk();emptySaid=false;kbAt=-1e9;myBonk=null;myDz=0;mineOrbs.clear();myItem=null;drawItem();boostTo=rollTo=stunTo=-1e9;landings.length=0;localFx.length=0;}
    if(ph==='end'){closeAsk();PA?.spray(false);if(S.end&&S.end.o!=='stop'){const w=S.end.win;PA?.jingle(w>=0&&w===mine?.team?'win':'lose');}}
    if(ph==='lobby'){closeAsk();PA?.spray(false);}
    if(ph==='pause'||ph==='end'||ph==='lobby')setDir(0,0,true);
  }
  /* What happened that this student should hear about. */
  let lastFx=-1;
  function events(s){
    const top=s.fx.reduce((a,f)=>Math.max(a,f.id),0);if(lastFx<0){lastFx=top;return;}
    for(const f of s.fx){if(f.id<=lastFx)continue;
      if(f.k==='lead'){const T=teamOf(Number(f.w));note(Number(f.w)===mine?.team?`你们${T.zh}领先了！`:`${T.zh}领先了！快去抢回来`,Number(f.w)===mine?.team?'good':'bad');P.sfx.lead();}
      else if(f.k==='final'){note('最后 30 秒！大家走得更快了','gold');P.sfx.final();buzz(120);}
      else if(f.k==='ev'){note(EV_NOTE[f.w]||'','gold');P.sfx.event();buzz(80);}
      else if(f.k==='pick'){const [k,oid]=String(f.w).split('|'),id=Number(oid);
        if(mineOrbs.has(id)){if(f.by===myId())mineOrbs.delete(id);else{cancelPower(id);note('道具被别人先拿到了','bad');}}}
      else if(f.k==='bonk'){const [who,,n,tp]=String(f.w).split('|');
        if(who&&who===myId()&&gameNow()-Number(tp)<6000)dizzy(f.by);
        // my own knock, settled by the teacher's computer: nobody after all (they had just been knocked, or ran off)
        else if(f.by===myId()&&!who&&myBonk&&myBonk.n===Number(n)){myBonk=null;note('没敲到！他刚跑开了','bad');}}
      else if(f.k==='bomb'){if(f.by!==myId())P.sfx.bomb();}
      else if(f.k==='rocket'){P.sfx.rocket();}
      else if(f.k==='firework'){P.sfx.firework();}
      else if(f.k==='supply'){if(Number(f.w)===mine?.team){P.sfx.supply();buzz(30);if(f.by!==myId()){const w=S.p.find(q=>q.id===f.by);note(`${w?w.name:'队友'} 给全队补了颜料！+50%`,'good');}}}}
    lastFx=Math.max(lastFx,top);
    // a power picked up here that the computer didn't take: it has followed my way well past that moment (my points of then
    // are there, its replay is beyond) and said nothing — or 15 s have gone by
    for(const [id,m] of mineOrbs)if((s.ph==='play'&&mine&&mine.lt>=m.t&&s.T>=m.t+300)||now()-m.at>15000)cancelPower(id);
  }
  const EV_NOTE={gold:'🎯 金色地盘要出现了！那里的格子 ×3 分',rain:'🔥 狂喷时间要来了！10 秒颜料用不完',storm:'⛈️ 暴风雨要来了！走过的地方会被洗掉'};
  let noteTimer=0;
  function note(text,kind=''){const n=$('#note');n.textContent=text;n.className='show '+kind;clearTimeout(noteTimer);noteTimer=setTimeout(()=>{n.className='';},2400);}

  /* ── Playing sideways ── Rotation lock on, or a scanner / chat app's browser that never turns: the page stays tall even
     when the phone is held sideways. Then the game itself is turned 90° (the name and lobby screens stay as they are).
     Which way round comes from the motion sensor where the phone gives it freely (Android); the ↻ button flips it. */
  const coarse=matchMedia('(pointer:coarse)').matches;let turn=0,tilt=1,tiltSet=false;
  try{tilt=store('lumi-paint-tilt')==='-1'?-1:1;tiltSet=store('lumi-paint-tilt')!=null;}catch{}
  addEventListener('devicemotion',e=>{if(tiltSet)return;const x=e.accelerationIncludingGravity?.x;if(x==null||Math.abs(x)<6)return;const t=x>0?1:-1;if(t!==tilt){tilt=t;applyTurn();}});
  const GW=()=>turn?innerHeight:innerWidth,GH=()=>turn?innerWidth:innerHeight;
  function pt(e){const x=e.clientX,y=e.clientY;return turn===1?{x:y,y:innerWidth-x}:turn===-1?{x:innerHeight-y,y:x}:{x,y};}
  function applyTurn(){
    const want=document.body.classList.contains('playing')&&coarse&&innerHeight>innerWidth?tilt:0,g=$('#game');
    turn=want;document.body.classList.toggle('turned',!!turn);
    g.style.cssText=turn?`width:${innerHeight}px;height:${innerWidth}px;left:${turn===1?innerWidth:0}px;top:${turn===1?0:innerHeight}px;transform:rotate(${turn*90}deg)`:'';
    resize();
  }
  $('#flip').onclick=()=>{tilt=-tilt;tiltSet=true;store('lumi-paint-tilt',String(tilt));applyTurn();};
  function setPlaying(on){
    if(document.body.classList.contains('playing')===on)return;
    document.body.classList.toggle('playing',on);$('#game').classList.toggle('hidden',!on);if(on){ui.classList.add('hidden');ui.dataset.key='';ui.innerHTML='';}
    else{joy.id=null;$('#joy').classList.add('hidden');PA?.spray(false);}
    applyTurn();
  }
  // (phones draw at most 1.5 pixels a point: sharp enough, and much less work for a slow phone)
  function resize(){const dpr=Math.min(coarse?1.5:2,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));cv.width=Math.round(GW()*dpr);cv.height=Math.round(GH()*dpr);}
  addEventListener('resize',()=>applyTurn());

  /* ── The floor on this phone: the computer's floor, then my own newest steps on top (and where the others are heading) ── */
  const SIDE=112,TOP=34;   // the paint column on the right, the score row on top (CSS px)
  const grid=new Uint8Array(C.N);let gver=0,pos=null,dir=[0,0],face={fx:1,fy:0.3},paintLeft=C.PAINT.FULL,painting=false,emptySaid=false,speedNow=1;
  // My way. trail: every step while walking {t,x,y,f (painting)}, laid on top of each new floor until the computer has
  // followed it. outbox: points not sent yet [t,x,y,f] (one every 80 ms or so, and at every start, turn and stop; f says
  // whether I was painting on the way to that point).
  const trail=[],outbox=[];let lastPtT=-1e9,lastFlush=-1e9,segPaint=false,sentMv=0;
  /* Power orbs: walking into one (with empty hands) puts it in my item slot at once; the item button uses it. The
     teacher's computer gives each orb to whoever its replay finds there first and says so ('pick'): if that was
     someone else, it is taken back. Using: speed and the roller start here at once; a bomb or slime is thrown the way
     I face and lands here first (the bomb's middle is painted here too); the rest happens on the teacher's computer.
     Knocked (敲晕): I can't walk or paint for a moment. Another team's slime under my feet: half speed. */
  const mineOrbs=new Map();   // orb id → {k, at, t, used}: picked up here, not confirmed yet
  let myItem=null,myOrb=0,boostTo=-1e9,rollTo=-1e9,stunTo=-1e9,inGoo=false;
  const landings=[],localFx=[];let localId=-1;
  const ZH=C.POWER_ZH;
  const USE_NOTE={speed:'⚡ 加速！5 秒走得飞快',bomb:'丢出颜料炸弹！',fireworks:'颜色烟花！马上落下五团颜色',
    slime:'丢出粘液！别队走进去会变慢',roller:'大滚筒！6 秒刷子变宽、不花颜料',supply:'全队补给！全队颜料 +50%'};
  function touchOrbs(t){
    if(myItem)return;   // (hands full: walk through)
    for(const o of S.orbs||[]){if(mineOrbs.has(o.id)||(o.x-pos.x)**2+(o.y-pos.y)**2>=(C.ORB.R-3)**2)continue;
      mineOrbs.set(o.id,{k:o.k,at:now(),t,used:false});myItem=o.k;myOrb=o.id;P.sfx.pick();buzz(40);note(`拿到「${ZH[o.k]}」！按右边的按钮使用`,'gold');drawItem();return;}
  }
  const faceAngle=()=>Math.atan2(face.fy,face.fx);
  function useItem(){
    if(!myItem||!S||S.ph!=='play'||gameNow()<stunTo)return;
    const k=myItem,t=gameNow(),W=C.POW,a=faceAngle();myItem=null;const m=mineOrbs.get(myOrb);if(m)m.used=true;
    sendUse({it:k,t:Math.round(t),x:Math.round(pos.x*10)/10,y:Math.round(pos.y*10)/10,a:Math.round(a*100)/100});
    note(USE_NOTE[k]||'','gold');buzz(30);drawItem();
    if(k==='speed'){boostTo=t+W.speed.T;P.sfx.speed();}
    else if(k==='roller'){rollTo=t+W.roller.T;P.sfx.roller();}
    else if(k==='bomb'||k==='slime'){const to=P.throwTo(pos.x,pos.y,a);P.sfx.rocket();
      localFx.push({id:localId--,k:'throw',x:pos.x,y:pos.y,at:t,by:myId(),w:`${k}|${mine.team}|${Math.round(to.x)},${Math.round(to.y)}`});
      landings.push({k,t:t+W.bomb.FLY,x:to.x,y:to.y,orb:myOrb});}
    else if(k==='fireworks')P.sfx.rocket();
  }
  // what's in my hand: the item button (its picture, its name)
  function drawItem(){
    const b=$('#item');if(!b)return;b.classList.toggle('hidden',!myItem);if(!myItem)return;
    $('#itemName').textContent=ZH[myItem];window.PaintStage.drawOrbIcon($('#itemIcon'),myItem);
  }
  $('#item').onclick=()=>{P.sfx.unlock();useItem();};
  /* 敲晕 the knock (2026-12-02, the teacher's idea, instead of the blast): everyone's own button, ready again
     C.KNOCK.COOL after each press (with nobody near it is used up too). It hits the nearest of another team within
     C.KNOCK.R as this phone shows them (a red ring marks who, while the button is ready); the teacher's computer checks
     it and tells them. Here at once: the swing, the 咚 on them, their stars. */
  let kbAt=-1e9,kbWasReady=true,myBonk=null,myDz=0;
  const kbReady=t=>t-kbAt>=C.KNOCK.COOL;
  // who a press would hit now: the nearest sprayer of another team in reach, as drawn here (not one just knocked)
  function aimAt(t){
    if(!S||!mine||!pos)return null;let best=null,bd=C.KNOCK.R;
    for(const q of S.p){if(q.team===mine.team||q.id===myId()||(q.away&&!q.bot)||(q.safe&&t<q.safe))continue;const o=others.get(q.id);if(!o)continue;
      const d=Math.hypot(o.x-pos.x,o.y-pos.y);if(d<bd){bd=d;best=q;}}
    return best;
  }
  function useKnock(){
    const t=gameNow();if(!S||S.ph!=='play'||t<stunTo||!kbReady(t))return;kbAt=t;
    const q=aimAt(t);
    sendUse({it:'knock',t:Math.round(t),x:Math.round(pos.x*10)/10,y:Math.round(pos.y*10)/10,a:0,to:q?q.id:'',ag:Math.round(AGO())});
    localFx.push({id:localId--,k:'bonk',x:pos.x,y:pos.y,at:t,by:myId(),w:`${q?q.id:''}|${mine.team}|${useN}|${Math.round(t)}`});
    if(q){myBonk={id:q.id,n:useN,t,td:t-AGO()};P.sfx.bonk();buzz(60);note(`咚！敲晕了 ${q.name}`,'good');}
    else{P.sfx.whiff();buzz(20);note('没敲到人（25 秒后才能再用）');}
  }
  $('#kb').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();P.sfx.unlock();useKnock();});
  let kbArt=-1;
  function drawKnock(t,aim){
    if(kbArt!==window.PaintStage.art){kbArt=window.PaintStage.art;window.PaintStage.drawKnockIcon($('#kbIcon'));}
    const b=$('#kb'),k=Math.max(0,Math.min(1,(t-kbAt)/C.KNOCK.COOL)),ok=k>=1&&t>=stunTo;
    b.style.setProperty('--p',k.toFixed(3));b.classList.toggle('kb-wait',!ok);b.classList.toggle('hot',ok&&!!aim);
    const s=k<1?String(Math.ceil((C.KNOCK.COOL-(t-kbAt))/1000)):'';if($('#kbLeft').textContent!==s)$('#kbLeft').textContent=s;
    if(ok&&!kbWasReady){b.classList.remove('ready');void b.offsetWidth;b.classList.add('ready');}kbWasReady=ok;
  }
  // knocked: I stop where I am (the teacher's computer follows my points, so it stops me there too) and say when
  function dizzy(by){
    if(S?.ph!=='play')return;const t=gameNow();if(t<stunTo)return;
    setDir(0,0);stunTo=t+C.KNOCK.STUN;myDz=t;segPaint=false;addPoint(t,true,false);if(quick())flush();
    const w=S.p.find(q=>q.id===by);note(`被 ${w?w.name:'别队'} 敲晕了！`,'bad');P.sfx.knocked();buzz([80,60,80]);
  }
  // the dizzy stars over another sprayer (td: the time they are drawn at): the teacher's computer's word, and on the
  // presser's own phone from the moment of pressing
  function dazedOther(q,td,t){
    if(P.dazed(q.kt,q.dz,td))return true;
    if(!myBonk||myBonk.id!==q.id)return false;
    if(t-myBonk.t>AGO()+6000){myBonk=null;return false;}
    const same=q.kt&&Math.abs(q.kt-myBonk.t)<2;
    return td>=myBonk.td&&td<(same&&q.dz?q.dz:myBonk.t+1500)+C.KNOCK.STUN;
  }
  // no paint: red round the screen and a red bar that stays; low (under 20 %): a small orange note
  function paintWarn(t){
    const on=S.ph==='play'&&!!mine,pct=paintLeft/C.PAINT.FULL,roll=t<rollTo||P.inRain(S.ev,t),empty=on&&!roll&&paintLeft<1,low=on&&!roll&&!empty&&pct<0.2;
    $('#emptyWarn').classList.toggle('hidden',!empty||!$('#ask').classList.contains('hidden'));$('#lowWarn').classList.toggle('hidden',!low);$('#reload').classList.toggle('red',empty);
  }
  function cancelPower(id){
    const m=mineOrbs.get(id);mineOrbs.delete(id);if(!m)return;
    if(!m.used){if(myOrb===id){myItem=null;drawItem();}return;}
    if(m.k==='speed')boostTo=-1e9;
    else if(m.k==='roller'){rollTo=-1e9;for(const q of trail)if(q.r===C.POW.roller.BRUSH){q.r=0;q.f=q.p||0;}}
    else if(m.k==='bomb'){for(let i=trail.length-1;i>=0;i--)if(trail[i].orb===id)trail.splice(i,1);for(let i=landings.length-1;i>=0;i--)if(landings[i].orb===id)landings.splice(i,1);}
  }
  // The others are drawn AGO ms in the past, along the points of their real way (no guessing ahead, so nobody jumps
  // back when they turn), and their paint is laid along the same way. (2026-11-29: guessing ahead made other sprayers
  // jump about with several students playing.)
  const AGO=()=>S?.dl||C.DELAY;   // (2026-12-01: longer with more phones — the cloud's budget, see P.netPlan)
  const others=new Map();     // id → {pts:[{t,x,y,f}], x,y (shown), pt (painted up to this time), spent, fx,fy}
  function merge(o,list){for(const q of list){let i=o.pts.length;while(i>0&&o.pts[i-1].t>q.t)i--;if(i>0&&o.pts[i-1].t===q.t)continue;o.pts.splice(i,0,q);}}
  // where along the points at time t (before the first: the first; after the last: the last). i: the next point
  function pathAt(pts,t){
    if(!pts.length)return null;if(t<=pts[0].t)return {x:pts[0].x,y:pts[0].y,i:0};
    for(let i=1;i<pts.length;i++)if(pts[i].t>=t){const a=pts[i-1],b=pts[i],k=(t-a.t)/Math.max(1,b.t-a.t);return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,i};}
    const l=pts[pts.length-1];return {x:l.x,y:l.y,i:pts.length};
  }
  // paint another sprayer's way between two times (where they were painting): the teacher's computer paints the same
  function paintAlong(p,o,t0,t1){
    const roll=!!(p.pw&&p.pw.k==='roller'&&t0<p.pw.until);
    if(t1<=t0||(!roll&&p.paint-o.spent<1))return;const s=pathAt(o.pts,t0);if(!s)return;let x=s.x,y=s.y;
    for(let i=s.i;i<o.pts.length&&(roll||p.paint-o.spent>=1);i++){const q=o.pts[i],end=q.t>=t1?pathAt(o.pts,t1):q;
      if(q.f){if(roll)sweep(p.team,x,y,end.x,end.y,1e9,C.POW.roller.BRUSH);else o.spent+=sweep(p.team,x,y,end.x,end.y,Math.floor(p.paint-o.spent));}
      x=end.x;y=end.y;if(q.t>=t1)break;}
  }
  const Lay=()=>P.layout(S?.nt||2);
  let wipedTo=0;
  function rebuild(){
    grid.set(S.grid);gver++;
    // (the storm: the computer's floor is washed up to its replay; on here up to now — and my own steps it passed over since)
    const tw=gameNow();P.wipeStorm(grid,Lay(),S.ev,S.T,tw);wipedTo=tw;
    const rt=mine?mine.rt:S.T;while(trail.length&&trail[0].t<rt-1000)trail.shift();
    let spent=0;const budget=mine?Math.floor(mine.paint):0;
    if(mine&&S.ph==='play')for(const q of trail){if(q.t<=rt||!q.f||q.t>tw||P.stormHits(S.ev,q.x,q.y,q.t,tw))continue;
      if(q.r)P.spray(grid,Lay(),mine.team,q.x,q.y,1e9,null,q.r);else spent+=P.spray(grid,Lay(),mine.team,q.x,q.y,budget-spent);}
    paintLeft=Math.max(0,(mine?.paint||0)-spent);
    // the others: their newest points; the computer's floor has their paint up to rt, the rest is laid along their way
    const td=gameNow()-AGO();
    for(const p of S.p){if(p.id===myId())continue;const o=others.get(p.id)||{pts:[],x:p.x,y:p.y,fx:p.team%2?-1:1,fy:0.3,walkUntil:0};
      if(S.ph!=='play'){o.pts=[];o.x=p.x;o.y=p.y;}
      merge(o,[{t:p.rt,x:p.x,y:p.y,f:0}].concat(p.tr));while(o.pts.length>2&&o.pts[1].t<p.rt-1500)o.pts.shift();
      o.spent=0;o.pt=Math.max(p.rt,td);if(S.ph==='play')paintAlong(p,o,p.rt,o.pt);
      others.set(p.id,o);}
    for(const id of [...others.keys()])if(!S.p.some(p=>p.id===id))others.delete(id);
  }
  // paint along a straight line (another sprayer's way), with at most `budget` cells
  function sweep(team,x0,y0,x1,y1,budget,R){
    const d=Math.hypot(x1-x0,y1-y0);if(d>130||budget<1)return 0;const n=Math.max(1,Math.ceil(d/C.STEP));let used=0;
    for(let i=1;i<=n&&used<budget;i++)used+=P.spray(grid,Lay(),team,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,budget-used,null,R);
    if(used)gver++;return used;
  }
  // A point of my way (now, where I am, and whether I was painting on the way here); `moving`: will I walk on from here
  // (walking straight, a point every S.pg ms is enough — the computer draws straight lines between them; where the
  //  way bends (sliding along a crate, flying) or the can runs dry, one at once)
  let lastPt=null,lastHad=null;
  const bent=()=>{if(!lastPt||!(dir[0]||dir[1]))return true;const dx=pos.x-lastPt.x,dy=pos.y-lastPt.y,l=Math.hypot(dx,dy);return l>6&&(dx*dir[0]+dy*dir[1])/(l*Math.hypot(dir[0],dir[1]))<0.985;};
  function addPoint(t,force,moving){
    const had=paintLeft>=1||t<rollTo||P.inRain(S?.ev,t);
    if(!force&&(t-lastPtT<80||(t-lastPtT<(S?.pg||80)&&had===lastHad&&!bent())))return;
    outbox.push([Math.round(t),Math.round(pos.x*10)/10,Math.round(pos.y*10)/10,segPaint?1:0]);lastPtT=t;lastPt={x:pos.x,y:pos.y};lastHad=had;segPaint=moving&&had;
  }
  // the points go out every S.ug ms (the cloud's budget); the knock and items ride along (they are only needed by the
  // time the replay gets there). With few phones, starting, stopping and using go out at once.
  const quick=()=>(S?.ug||350)<=400;
  // (a message can be lost on a weak network: points and uses go again with the next message until the computer has
  //  them — its newest point of mine (lt) and the number of my last use (un) come back in the snapshot)
  const usesOut=[],sentPts=[];let useN=0;
  function unacked(){
    const lt=mine?.lt||0,old=gameNow()-AGO()-2500;while(sentPts.length&&(sentPts[0][0]<=lt||sentPts[0][0]<old))sentPts.shift();
    const un=mine?.un||0;while(usesOut.length&&usesOut[0].n<=un)usesOut.shift();
  }
  function flush(){
    unacked();const mv=dir[0]||dir[1]?1:0;if(!outbox.length&&!usesOut.length&&mv===sentMv&&!stale())return;lastFlush=now();sentMv=mv;
    const fresh=outbox.splice(0),m={k:'pt',p:sentPts.concat(fresh).slice(-50),dx:Math.round(dir[0]*100)/100,dy:Math.round(dir[1]*100)/100,mv};
    sentPts.push(...fresh);if(sentPts.length>50)sentPts.splice(0,sentPts.length-50);
    if(usesOut.length)m.u=usesOut.slice(0,4);
    if(myDz&&gameNow()<myDz+C.KNOCK.STUN+3000)m.z=Math.round(myDz);   // (knocked: when I stopped)
    send(m);
  }
  // points that should have been acknowledged by now (sent, followed by a snapshot or two) but weren't
  const stale=()=>sentPts.length>0&&sentPts[0][0]<gameNow()-AGO()-450;
  function sendUse(u){u.n=++useN;usesOut.push(u);if(quick())flush();}

  /* ── Walking: drag anywhere on the yard (a joystick appears under the finger), or the arrow keys / WASD ── */
  const joy={id:null,bx:0,by:0,a:0,l:0},keys=new Set(),joyEl=$('#joy'),knob=joyEl.firstElementChild;
  const canWalk=()=>S&&S.ph==='play'&&mine&&pos&&$('#ask').classList.contains('hidden')&&gameNow()>=stunTo;
  cv.addEventListener('pointerdown',e=>{
    if(!document.body.classList.contains('playing')||joy.id!=null)return;e.preventDefault();P.sfx.unlock();
    const p=pt(e);joy.id=e.pointerId;joy.bx=p.x;joy.by=p.y;joy.l=0;cv.setPointerCapture?.(e.pointerId);
    joyEl.style.left=p.x+'px';joyEl.style.top=p.y+'px';joyEl.classList.remove('hidden');knob.style.transform='';$('#joyHint').classList.add('hidden');hinted=true;
  });
  cv.addEventListener('pointermove',e=>{if(e.pointerId!==joy.id)return;const p=pt(e);let x=p.x-joy.bx,y=p.y-joy.by;const l=Math.hypot(x,y),max=46;
    if(l>max){x*=max/l;y*=max/l;}knob.style.transform=`translate(${x}px,${y}px)`;joy.l=l;joy.a=Math.atan2(y,x);});
  const endJoy=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joy.l=0;joyEl.classList.add('hidden');};
  cv.addEventListener('pointerup',endJoy);cv.addEventListener('pointercancel',endJoy);
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if((e.key===' '||e.key.toLowerCase()==='e')&&document.body.classList.contains('playing')){e.preventDefault();useItem();return;}
    if(['q','k'].includes(e.key.toLowerCase())&&document.body.classList.contains('playing')){e.preventDefault();useKnock();}});
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.add(k);e.preventDefault();}});
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',()=>keys.clear());
  let forced=null;   // (test mode: a script holds a direction)
  // the way I want to go: any direction the thumb points (the current one is kept for a wobble under 8°)
  function wanted(){
    if(forced)return forced;
    if(keys.size){const x=(keys.has('d')||keys.has('arrowright'))-(keys.has('a')||keys.has('arrowleft')),y=(keys.has('s')||keys.has('arrowdown'))-(keys.has('w')||keys.has('arrowup'));return P.snapDir(x,y);}
    if(joy.id==null||joy.l<10)return [0,0];
    if(dir[0]||dir[1]){const ca=Math.atan2(dir[1],dir[0]),d=Math.abs(Math.atan2(Math.sin(joy.a-ca),Math.cos(joy.a-ca)));if(d<0.14)return dir;}
    return [Math.round(Math.cos(joy.a)*1000)/1000,Math.round(Math.sin(joy.a)*1000)/1000];
  }
  // Change the way I walk: a point where I turned / started / stopped; starting and stopping are told at once.
  function setDir(dx,dy,quiet){
    if(dx===dir[0]&&dy===dir[1])return;
    const moving=!!(dx||dy),was=!!(dir[0]||dir[1]);
    if(pos&&S&&S.ph==='play')addPoint(gameNow(),true,moving);
    dir=[dx,dy];if(moving)face={fx:dx,fy:dy};
    if(!quiet&&S?.ph==='play'&&moving!==was&&quick())flush();
  }

  /* ── The question card (filling the can) ── Opens by itself when the can runs dry, or with 装颜料. No time limit.
     A right answer fills the can: "颜料满了" for a moment, then back to the yard. A wrong one: the next question after 3 s.
     Redrawn only when it changes, so typing is never lost. */
  let qKey='',busyAns=false,ansAt=0,needAt=0,flash=null,armTimer=0;
  function openAsk(){if(!mine||S?.ph!=='play')return;setDir(0,0);joy.id=null;joyEl.classList.add('hidden');$('#note').className='';
    const box=$('#ask');box.classList.remove('hidden');box.classList.add('arming');clearTimeout(armTimer);armTimer=setTimeout(()=>box.classList.remove('arming'),600);qKey='';drawAsk();}
  function closeAsk(){$('#ask').classList.add('hidden');qKey='';}
  $('#reload').onclick=()=>{P.sfx.unlock();if($('#ask').classList.contains('hidden'))openAsk();else closeAsk();};
  function askState(){
    if(!mine)return 'none';
    if(flash&&now()<flash.until)return 'flash:'+flash.n;
    if(mine.paint>=C.PAINT.FULL&&paintLeft>=C.PAINT.FULL-0.5)return 'full';
    if(gameNow()<mine.cd)return 'cool:'+mine.q;
    if(mine.q<0)return 'none';
    if(!qs[mine.q])return 'load:'+mine.q;
    return `q:${mine.q}:${mine.rs}`;
  }
  function drawAsk(){
    const box=$('#ask');if(box.classList.contains('hidden')||!S)return;
    const key=askState();
    if(key.startsWith('load')&&now()-needAt>1500){needAt=now();send({k:'need',q:mine.q});}
    if(key===qKey){if(key.startsWith('cool'))setText($('#coolN'),String(Math.max(0,Math.ceil((mine.cd-gameNow())/1000))));return;}
    qKey=key;busyAns=false;
    const T=teamOf(mine.team),pct=Math.round(paintLeft/C.PAINT.FULL*100);
    const top=`<div class="card-top" style="--tc:${T.color}"><b>装颜料 REFILL</b><span class="card-can"><i style="width:${pct}%"></i></span><em>${pct}%</em><button class="back" id="askClose">${paintLeft>=1?'回去涂 ✕':'先走走 ✕'}</button></div>`;
    if(key.startsWith('flash'))box.innerHTML=`<div class="card">${top}<div class="state ok"><div class="mark">✓</div><h2>答对了！颜料满了</h2><p>快去涂地盘！Go paint!</p></div></div>`;
    else if(key==='full')box.innerHTML=`<div class="card">${top}<div class="state full"><div class="mark">满</div><h2>颜料是满的！</h2><p>先去涂，用完了再回来答题。<br>Your can is full: go paint!</p><button class="big-go" id="askBack">去涂地盘 ▸</button></div></div>`;
    else if(key.startsWith('cool'))box.innerHTML=`<div class="card">${top}<div class="state bad"><div class="mark">✗</div><h2>答错了</h2><p>这题等一下会再出现。This question will come back.</p><p class="cool"><b id="coolN">${Math.max(0,Math.ceil((mine.cd-gameNow())/1000))}</b> 秒后下一题</p></div></div>`;
    else if(key.startsWith('load')||key==='none')box.innerHTML=`<div class="card">${top}<div class="state"><p class="dots">题目加载中 Loading</p></div></div>`;
    else{const q=qs[mine.q];box.innerHTML=`<div class="card">${top}<p class="tag">答对，颜料装满</p>${questionHtml(q)}</div>`;wireQuestion(q,mine.q);}
    $('#askClose')&&($('#askClose').onclick=closeAsk);$('#askBack')&&($('#askBack').onclick=closeAsk);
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
    if(m.rk===1){P.sfx.fill();buzz(40);emptySaid=false;flash={n:m.rs,until:now()+750};
      setTimeout(()=>{drawAsk();if(!$('#ask').classList.contains('hidden')&&mine&&mine.paint>=C.PAINT.FULL)closeAsk();},780);}
    else if(m.rk===0){P.sfx.wrong();buzz(90);}
    drawAsk();
  }

  /* ── HUD ── */
  const showMute=()=>{$('#mute').innerHTML=PA?.mode==='off'
    ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
    :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';};
  $('#mute').onclick=()=>{if(!PA)return;PA.unlock();PA.mode=PA.mode==='off'?'sfx':'off';showMute();};
  if(PA&&PA.mode==='all')PA.mode='sfx';   // (the music plays on the big screen; phones only have the effects)
  showMute();
  let hudKey='',lastTick=0;
  function drawHud(){
    const T=teamOf(mine.team),pct=Math.round(paintLeft/C.PAINT.FULL*100),left=P.lenMs(S.len)-gameNow();
    const secs=Math.max(0,Math.ceil(left/1000)),clock=S.ph==='pause'?'暂停':`${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}`;
    if(S.ph==='play'&&secs<=10&&secs>0&&secs!==lastTick){lastTick=secs;PA?.tick(secs);}
    const key=[clock,S.sc.join(','),pct,mine.team,S.ph,S.nt].join('|');if(key===hudKey)return;hudKey=key;
    $('#game').style.setProperty('--tc',T.color);$('#game').style.setProperty('--td',T.dark);
    setText($('#hClock'),clock);$('#hClock').classList.toggle('hot',S.ph==='play'&&left<=C.FINAL);
    const html=S.sc.map((v,t)=>`<span class="mt${t===mine.team?' me':''}" style="--c:${teamOf(t).color}"><i></i>${v.toLocaleString()}${t===mine.team?'<small>我</small>':''}</span>`).join('');
    if($('#hTeams').innerHTML!==html)$('#hTeams').innerHTML=html;
    $('#tankFill').style.height=pct+'%';setText($('#tankPct'),String(pct));
    $('#can').classList.toggle('empty',pct<1);$('#reload').classList.toggle('glow',pct<1);$('#reload').disabled=pct>=100;
    $('#pause').classList.toggle('hidden',S.ph!=='pause');
  }

  let badgeKey='';
  function powerBadge(t){
    const k=t<boostTo?'speed':t<rollTo?'roller':'',el=$('#power');if(!el)return;
    if(k!==badgeKey){badgeKey=k;el.classList.toggle('hidden',!k);
      if(k)el.innerHTML=`<b style="color:${window.PaintStage.POWER_COL[k]}">${C.POWER_ZH[k]}</b><i><em></em></i>`;
      if(!k&&S?.ph==='play')note(k===''?'道具用完了':'');}
    if(k){const until={speed:boostTo,roller:rollTo}[k],T={speed:C.POW.speed.T,roller:C.POW.roller.T}[k];
      el.querySelector('em').style.width=Math.max(0,Math.min(1,(until-t)/T))*100+'%';}
  }
  /* ── Screens by phase ── */
  let hinted=false;
  function screens(){
    if(!S||!up||kicked||otherDev)return;
    if(S.ph==='lobby')return lobby();
    if(S.ph==='end')return ending();
    if(!mine){screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');return;}
    setPlaying(true);
    const c=$('#count');if(S.ph==='count'){c.classList.remove('hidden');setText(c,String(Math.max(1,Math.ceil(S.cd/1000))));}else c.classList.add('hidden');
    $('#joyHint').classList.toggle('hidden',hinted||S.ph!=='play'||S.ct>20000);
    drawHud();drawAsk();
  }
  const ICON={walk:'<svg viewBox="0 0 32 32" fill="none" stroke="#1b1830" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="11" fill="#fff"/><circle cx="20" cy="12" r="4.5" fill="#1e9bff"/><path d="M10 22l3-3"/></svg>',
    paint:'<svg viewBox="0 0 32 32"><rect x="10" y="9" width="11" height="19" rx="3" fill="#ff2e88" stroke="#1b1830" stroke-width="2.2"/><rect x="12.5" y="4.5" width="6" height="5" fill="#fff" stroke="#1b1830" stroke-width="2"/><circle cx="25" cy="6" r="1.8" fill="#ff2e88"/><circle cx="27" cy="10" r="1.4" fill="#ff2e88"/></svg>',
    ask:'<svg viewBox="0 0 32 32" fill="none" stroke="#1b1830" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="22" height="24" rx="4" fill="#ffd400"/><path d="M12.5 12.5a3.6 3.6 0 1 1 5 3.3c-1 .5-1.5 1.2-1.5 2.4"/><circle cx="16" cy="22.5" r="1.3" fill="#1b1830"/></svg>',
    time:'<svg viewBox="0 0 32 32" fill="none" stroke="#1b1830" stroke-width="2.4" stroke-linecap="round"><circle cx="16" cy="17" r="11" fill="#86e10e"/><path d="M16 10v7l5 3"/><path d="M12 3h8"/></svg>',
    orb:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#00d8ff" stroke="#1b1830" stroke-width="2.4"/><path d="M17.5 7l-6 10h4.5l-2 8 7-11h-4.5z" fill="#fff" stroke="#1b1830" stroke-width="1.6" stroke-linejoin="round"/></svg>'};
  let spinning=false;
  // (only while the waiting or results screen shows it: it stops as soon as the game screen is up)
  function spinMe(){const c=$('#mySprayer');if(!c||ui.classList.contains('hidden')||document.body.classList.contains('playing')){spinning=false;return;}
    window.PaintStage.preview(c,Number(c.dataset.team),Number(c.dataset.seq),performance.now());requestAnimationFrame(spinMe);}
  function lobby(){
    const T=teamOf(mine?.team??0),mates=S.p.filter(p=>p.team===mine?.team).length;
    const counts=[...Array(S.nt).keys()].map(t=>`<span class="tc" style="--c:${teamOf(t).color}">${teamOf(t).zh} <b>${S.p.filter(p=>p.team===t).length}</b></span>`).join('');
    const drew=screen(`${head()}<div class="me-card" style="--c:${T.color};--cd:${T.dark}"><span class="team-tag">你是 ${T.zh} ${T.en}</span><canvas class="my-sprayer" id="mySprayer" data-team="${mine?.team??0}" data-seq="${mine?.seq??0}"></canvas>
      <p class="me-name">${esc(me?.name||'')}</p></div>
      <p class="wait"><i></i>等老师开始 Waiting<span class="dots"></span></p><p class="crew">${counts}</p>
      <div class="tips4"><div>${ICON.walk}<b>拖动走路</b><span>手指按住画面拖</span></div><div>${ICON.paint}<b>走过就涂色</b><span>别队的格子也能抢</span></div>
        <div>${ICON.ask}<b>颜料用完就答题</b><span>答对，颜料装满</span></div><div>${ICON.orb}<b>敲晕＋道具</b><span>右下角按钮敲晕身边的别队</span></div></div>
      <p class="hint">占得越久分越多 · 游戏开始时手机横拿</p>`,'lobby:'+S.p.length+':'+(mine?.team??'')+':'+S.nt+':'+mates);
    if(drew!==false&&!spinning){spinning=true;requestAnimationFrame(spinMe);}
  }
  function ending(){
    const e=S.end;if(!e)return;const m=e.me.get(myId()),team=m?m.team:mine?.team??0,T=teamOf(team),won=e.win===team,W=e.win>=0?teamOf(e.win):null;
    const rib=e.o==='stop'?['结束','GAME OVER']:e.win<0?['平手！','DRAW']:won?['你们赢了！','YOU WIN']:[`${W.zh}赢了`,'NICE TRY'];
    const tile=(n,label,sub='')=>`<div class="st"><b>${n}</b><small>${label}</small>${sub?`<em>${sub}</em>`:''}</div>`;
    const top=Math.max(1,...e.sc);
    const drew=screen(`<div class="res res-phone ${won?'res-win':'res-lose'} res-${e.o}" style="--wc:${W?W.color:'#ffd400'};--c:${T.color}">
      <div class="res-ribbon"><b>${rib[0]}</b><span>${rib[1]}</span></div>
      <canvas class="my-sprayer" id="mySprayer" data-team="${team}" data-seq="${mine?.seq??0}"></canvas>
      <div class="res-bars">${e.sc.map((s,t)=>`<div class="tb ${t===e.win?'win':''} ${t===team?'me':''}" style="--tc:${teamOf(t).color};--td:${teamOf(t).dark}"><b class="tn">${t===e.win?'👑 ':''}${teamOf(t).zh}</b><div class="tt"><i style="width:${Math.round(s/top*100)}%"></i></div><b class="ts">${s.toLocaleString()}</b></div>`).join('')}</div>
      ${m&&m.powers?`<p class="res-class">拿到 <b>${m.powers}</b> 个道具</p>`:''}
      ${m?`<p class="res-me">${esc(me?.name||'')}</p><div class="res-stats">${tile(m.cells,'涂了几格')}${tile(m.steals,'抢了几格')}${tile(`${m.firstOk}/${m.firstN}`,'第一次就答对')}${tile(m.right,'一共答对',m.fixed?`订正 ${m.fixed} 题`:'')}</div>`:''}
      <p class="wait"><i></i>等老师开下一局 Waiting<span class="dots"></span></p></div>`,'end:'+e.o+e.win+e.sc.join(','));
    if(drew!==false&&!spinning){spinning=true;requestAnimationFrame(spinMe);}
  }

  /* ── Every frame: walk, paint, draw ── */
  let last=now();
  function frame(){
    requestAnimationFrame(frame);
    const tn=now(),dt=Math.min(0.25,(tn-last)/1000);last=tn;
    if(!S||!mine||!pos||S.ph==='lobby'||S.ph==='end'||$('#game').classList.contains('hidden'))return;
    const t=gameNow(),L=Lay();
    // my walk (turns at once; the points of my way go out every 350 ms)
    if(canWalk()){const w=wanted();if(w[0]!==dir[0]||w[1]!==dir[1])setDir(w[0],w[1]);}
    else if(dir[0]||dir[1])setDir(0,0,S.ph!=='play');
    let painted=false,moved=false;
    const goo=S.ph==='play'&&P.inSlime(S.slime,mine.team,pos.x,pos.y,t);if(goo&&!inGoo){note('踩到粘液，变慢了！','bad');P.sfx.slime();buzz(40);}inGoo=goo;
    if(S.ph==='play'&&(dir[0]||dir[1])){
      const want=P.finalK(S.len,t)*P.speedK(grid,mine.team,pos.x,pos.y,dir[0],dir[1])*(t<boostTo?C.POW.speed.K:1)*(goo?C.POW.slime.K:1);speedNow+=(want-speedNow)*Math.min(1,dt*8);
      let left=C.SPEED*speedNow*dt;const roll=t<rollTo,free=roll||P.inRain(S.ev,t),R=roll?C.POW.roller.BRUSH:undefined;
      while(left>1e-9){const s=Math.min(left,C.STEP);left-=s;const q=P.walk(pos.x,pos.y,dir[0],dir[1],s);if(q.x===pos.x&&q.y===pos.y)break;pos=q;moved=true;
        const had=paintLeft>=1,f=free||had;if(f){const n=P.spray(grid,L,mine.team,pos.x,pos.y,free?1e9:Math.floor(paintLeft),null,R);if(n){if(!free)paintLeft-=n;gver++;painted=true;}}
        trail.push({t,x:pos.x,y:pos.y,f:f?1:0,r:roll?C.POW.roller.BRUSH:free?C.BRUSH:0,p:had?1:0});}
      if(moved)addPoint(t,false,true);}
    if(S.ph==='play'&&moved)touchOrbs(t);
    if(S.ev&&S.ev.k==='storm'&&t>wipedTo){if(P.wipeStorm(grid,L,S.ev,wipedTo,t))gver++;wipedTo=t;}
    if(S.ph==='play'&&tn-lastFlush>=(S.ug||350)){unacked();if(outbox.length||usesOut.length||!!(dir[0]||dir[1])!==!!sentMv||stale())flush();}
    painting=moved&&(paintLeft>=1||t<rollTo||P.inRain(S.ev,t));PA?.spray(painting||painted);
    if(moved&&!hinted){hinted=true;$('#joyHint').classList.add('hidden');}
    // the can ran dry: say so, and open the questions (once)
    if(S.ph==='play'&&paintLeft<1&&t>=rollTo&&!emptySaid&&mine.paint<C.PAINT.FULL){emptySaid=true;P.sfx.empty();buzz(50);}
    // my thrown bomb or slime lands (the bomb's middle is painted here at once; the teacher's computer adds the rest)
    while(landings.length&&t>=landings[0].t){const l=landings.shift(),W=C.POW;
      if(l.k==='bomb'){if(P.spray(grid,L,mine.team,l.x,l.y,1e9,null,W.bomb.R))gver++;trail.push({t:l.t,x:l.x,y:l.y,f:1,r:W.bomb.R,orb:l.orb});
        localFx.push({id:localId--,k:'bomb',x:l.x,y:l.y,at:l.t,by:myId(),w:String(mine.team)});P.sfx.bomb();buzz(60);}
      else{localFx.push({id:localId--,k:'goo',x:l.x,y:l.y,at:l.t,by:myId(),w:String(mine.team)});P.sfx.slime();}}
    while(localFx.length&&t-localFx[0].at>1500)localFx.shift();
    // the others: from where the computer last had them, on along their way (painting it, so their paint looks smooth too)
    const ps=[];
    for(const p of S.p){
      if(p.id===myId()){ps.push({id:p.id,name:p.name,team:p.team,seq:p.seq,x:pos.x,y:pos.y,fx:face.fx,fy:face.fy,mv:moved,paint:t<rollTo?C.PAINT.FULL:paintLeft,painting,away:false,
        pw:t<boostTo?'speed':t<rollTo?'roller':'',stun:t<stunTo,goo,item:myItem});continue;}
      // (AGO ms ago, on their real way)
      const o=others.get(p.id);if(!o)continue;
      const td=t-AGO(),at=pathAt(o.pts,td)||{x:p.x,y:p.y};
      if(S.ph==='play'&&td>o.pt){paintAlong(p,o,o.pt,td);o.pt=td;}
      const dx=at.x-o.x,dy=at.y-o.y,d=Math.hypot(dx,dy);o.x=at.x;o.y=at.y;
      if(d>0.3&&d<150){o.fx=dx/d;o.fy=dy/d;o.walkUntil=tn+160;}
      const walking=S.ph==='play'&&tn<o.walkUntil;
      const pw=p.pw&&td<p.pw.until?p.pw.k:'';
      ps.push({id:p.id,name:p.name,team:p.team,seq:p.seq,x:o.x,y:o.y,fx:o.fx,fy:o.fy,mv:walking,paint:pw==='roller'?C.PAINT.FULL:p.paint-o.spent,painting:walking&&(pw==='roller'||p.paint-o.spent>=1),away:p.away&&!p.bot,pw,stun:S.ph==='play'&&dazedOther(p,td,t)});
    }
    const dpr=cv.width/GW();
    const fxs=S.fx.filter(f=>!(f.by===myId()&&(f.k==='throw'||f.k==='bonk'||f.k==='bomb'||f.k==='goo'))).concat(localFx);
    // (the red ring: who the knock would hit, while it is ready)
    const aim=S.ph==='play'&&kbReady(t)&&t>=stunTo?aimAt(t):null;
    window.PaintStage.render(ctx,GW(),GH(),dpr,{grid,ver:gver,nt:S.nt,players:ps,fx:fxs,ct:t,orbs:(S.orbs||[]).filter(o=>!mineOrbs.has(o.id)),slime:S.slime,ev:S.ev,evT:t},tn,{padR:SIDE,top:TOP,me:myId(),scale:1.05,aim:aim?.id});
    powerBadge(t);drawKnock(t,aim);paintWarn(t);
  }
  requestAnimationFrame(frame);
  setInterval(()=>{if(S&&(S.ph==='play'||S.ph==='count'||S.ph==='pause')&&mine&&!otherDev){drawHud();drawAsk();}},250);

  findRooms();
  const ver=P.freshen(()=>!!room);if(ver)$('#ver').textContent='版本 '+ver;
  // test mode only: a script can hold a direction, read where I am and how much paint is left
  if(local||qp.has('debug'))window.__phone={get snaps(){return snapTimes;},dazed(id){const q=S?.p.find(x=>x.id===id),t=gameNow();return q?dazedOther(q,t-AGO(),t):false;},get dbg(){return {stunTo,myDz,myBonk,kbAt,boostTo,rollTo,t:gameNow(),mine:[...mineOrbs.keys()],orbs:(S?.orbs||[]).map(o=>[o.id,o.k,o.x,o.y]),pos};},get S(){return S;},get mine(){return mine;},get pos(){return pos;},get paint(){return paintLeft;},get grid(){return grid;},id:myId,
    useKnock,hold(dx,dy){forced=dx||dy?P.snapDir(dx,dy):null;if(dx||dy)face={fx:P.unit(dx,dy)[0],fy:P.unit(dx,dy)[1]};},openAsk,closeAsk,useItem,get item(){return myItem;}};
})();
