/* 地板是岩浆 — the student's phone, held sideways. Pick the teacher's room, pick your name (the same class list as the
   online practice), then play: the left thumb drags to walk (anywhere on the floor); the buttons on the right: 撞 (shove
   the one next to you), the item in hand, and 答题拿道具 (a right answer gives an item, while the music plays).
   When the music stops the phone shakes and says so at the very same moment as the big screen (it is told a little
   ahead and keeps the time itself); step onto a glowing tile with room and you stand there. Burned: the question card
   opens by itself — a right answer brings you back. The phone walks its own explorer and is trusted with where it is.
   The phone never has the answers. */
(()=>{
  'use strict';
  const G=window.LavaGame,C=G.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?G.createLocalNet(Number(qp.get('lag'))||0):G.createNet(window.STUDYLOG_CLOUD||{});
  const cfg=window.STUDYLOG_CLOUD||{};
  const $=s=>document.querySelector(s),ui=$('#ui'),cv=$('#cv'),ctx=cv.getContext('2d');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store=(k,v,s=localStorage)=>{try{if(v===undefined)return s.getItem(k);if(v===null)s.removeItem(k);else s.setItem(k,v);}catch{}return null;};
  const now=()=>performance.now();
  const ME=local?'lumi-student-local':'lumi-student';
  const readMe=()=>{try{const v=JSON.parse(store(ME)||'null');return v&&v.id&&v.name?v:null;}catch{return null;}};
  let me=readMe();
  const DEV=(()=>{let d=store('lumi-lava-dev',undefined,sessionStorage);if(!d){d=Math.random().toString(36).slice(2,8);store('lumi-lava-dev',d,sessionStorage);}return d;})();
  const myId=()=>me?(me.guest?'g:':'s:')+me.id:'';
  G.pressFeedback();
  const LA=window.LavaAudio;LA?.setup({key:'lumi-lava-sound'});
  const buzz=ms=>{if(navigator.vibrate)try{navigator.vibrate(ms);}catch{}};
  const IT=window.LavaStage.ITEMS,TW=window.LavaStage.TWISTS;

  let room=null,host='',up='',S=null,off=null,mine=null,joinedAt=0,kicked=false,lastSnapAt=0,lastSend=0,otherDev=false;
  const qs=[];
  const send=m=>{lastSend=now();return net.post(up,'u',host?{...m,id:myId(),to:host}:{...m,id:myId()});};
  const gameNow=()=>!S?0:S.ph==='play'&&off!=null?now()+off:S.ct;
  const stg=()=>S&&S.ph==='play'?G.stage(S.r,gameNow()):'';
  /* 闯关 (level mode, rules in levels.js): this phone judges its own explorer. got = the tiles that are out as I see them
     (the computer's, plus the ones I stepped on that it hasn't confirmed: pend, cell → when last sent). */
  const LV=window.LavaLevels,lv={L:null,id:0,w:-1,cue:LV.cues(),pend:new Map(),dead:0,x:0,y:0,bnAt:0,safe:0,st:''};
  const levels=()=>!!S?.L,lvOn=()=>levels()&&S.ph==='play'&&S.L.st==='go'&&LV.live(S.L,gameNow()),gated=()=>levels()&&S.ph==='play'&&!!S.L.gate,must=()=>levels()&&S.ph==='play'&&!!mine?.must;
  const downed=()=>!!mine&&(mine.out===1||levels()&&!!lv.dead);

  /* ── Screens outside the game (room list, name, lobby, end) ── */
  const brand=sub=>`<div class="brand"><h1 class="logo"><img class="logo-pic" src="./img/logo.png" alt="地板是岩浆" onerror="this.replaceWith(this.alt)"></h1><p class="logo-en">${sub}</p></div>`;
  function screen(html,key=''){
    if(key&&ui.dataset.key===key)return false;ui.dataset.key=key;
    ui.innerHTML=`<div class="screen"><div class="box">${html}</div></div>`;ui.classList.remove('hidden');setPlaying(false);return true;
  }
  const rooms=new Map();let roomTimer=0;
  function findRooms(){
    if(qp.get('r'))return pickRoom(qp.get('r'),qp.get('h')||'');
    net.join('lava-lobby',(ev,p)=>{if(ev==='room'&&p?.room){rooms.set(String(p.room)+'|'+(p.hid||''),{...p,room:String(p.room),at:Date.now()});drawRooms();}});
    clearInterval(roomTimer);drawRooms();roomTimer=setInterval(drawRooms,2000);
  }
  function drawRooms(){
    if(room)return;
    const best=new Map();for(const r of rooms.values()){if(Date.now()-r.at>=6000||r.ph==='closed')continue;const o=best.get(r.room);if(!o||r.at>o.at)best.set(r.room,r);}
    const list=[...best.values()].sort((a,b)=>a.room<b.room?-1:1),down=net.downFor()>4000;
    const key='rooms:'+(down?'down':list.map(r=>r.room+'/'+r.n+'/'+(r.hid||'')).join(','));
    if(!screen(`<div class="cover-art" aria-hidden="true"></div>${brand('FLOOR IS LAVA')}${list.length?`<p class="sub">点老师的房间 Tap your teacher's room</p><div class="list">${list.map(r=>`<button class="room" data-room="${esc(r.room)}" data-hid="${esc(r.hid||'')}"><span>房间 ${esc(r.room)}</span><small>${r.n} 人</small></button>`).join('')}</div>`
      :down?`<p class="sub"><b class="warn">连不上网络</b><br>请检查 Wi-Fi 或流量<br><small>Can't connect. Check your internet.</small></p>`
      :`<p class="sub dots">等老师开房间 Waiting for the teacher</p>`}`,key))return;
    ui.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>pickRoom(b.dataset.room,b.dataset.hid));
  }
  function pickRoom(code,hid){clearInterval(roomTimer);room=String(code);host=hid||'';who();}
  const backToRooms=()=>{room=null;host='';ui.dataset.key='';findRooms();};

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

  /* My animal: remembered on this phone, a surprise the first time; the arrows on the waiting screen change it. */
  let av=Number(store('lumi-lava-av')??NaN);if(!(av>=0&&av<C.ANIMALS)){av=Math.floor(Math.random()*C.ANIMALS);store('lumi-lava-av',String(av));}
  const face=window.LavaStage.face,stars=window.LavaStage.stars;
  function changeAv(d){av=(av+d+C.ANIMALS)%C.ANIMALS;store('lumi-lava-av',String(av));const el=$('#myPic');if(el)el.style.cssText=face(av);buzz(10);clearTimeout(changeAv.t);changeAv.t=setTimeout(()=>send({k:'av',av}),350);}

  /* ── Join and listen ── */
  const sendJoin=()=>send({k:'join',name:me.name,dev:DEV,lv:me.level||'',av});
  function joinRoom(){
    net.leave('lava-lobby');up=`lava-${room}-u`;joinedAt=now();goFullscreen();
    const mineHost=p=>!p?.hid||!host||p.hid===host;
    net.join(`lava-${room}`,(ev,p)=>{if(ev==='snap')onSnap(p);else if(ev==='q'){if(mineHost(p))onQuestions(p);}else if(ev==='closed'){if(mineHost(p))closed();}});
    sendJoin();screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');
  }
  function goFullscreen(){
    if(!matchMedia('(pointer:coarse)').matches)return;
    try{(document.documentElement.requestFullscreen?.({navigationUI:'hide'})||Promise.reject()).then(()=>window.screen.orientation?.lock?.('landscape')).catch(()=>{});}catch{}
  }
  function message(text,btn,fn){screen(`${brand('FLOOR IS LAVA')}<p class="sub">${text}</p><button class="big-btn" id="again">${btn}</button>`);$('#again').onclick=fn;}
  function closed(){up='';message('老师已经关掉房间。<br>The room is closed.','重新找房间 Find a room',()=>location.reload());}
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
    const cand=s.ct-t;off=s.ph!==was||off==null||cand<off-5000?cand:Math.max(cand,off-4);   // (far behind: a new game began and I missed the end of the last)
    S=s;if(s.L)syncLevel(s.L);else lv.L=null;
    const m=s.p.find(p=>p.id===myId());
    if(m&&m.dev&&m.dev!==DEV){mine=null;if(!otherDev){otherDev=true;
      screen(`${head()}<p class="sub">你在另一部手机加入了。<br>You joined on another phone.</p><button class="big-btn" id="here">用这部手机 Use this phone</button>`);
      $('#here').onclick=()=>{otherDev=false;sendJoin();screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');};}return;}
    if(otherDev)return;
    const first=!mine&&!!m;mine=m||null;
    if(s.ph!==lastPh){phase(was,s.ph);lastPh=s.ph;}
    if(m){if(first||lastRs==null)lastRs=m.rs;if(m.rs!==lastRs){lastRs=m.rs;result(m);}wasMust=!!m.must;sync(m);}
    events(s);screens();
  }
  function phase(was,ph){
    if(ph==='count'){myPn=-1;myTile=0;closeAsk();}
    if(ph==='play'&&was==='count')G.sfx.go();
    if(ph==='play'&&was!=='pause'&&levels()){myPn=-1;myTile=0;closeAsk();}
    if(ph==='end'){closeAsk();if(S.end&&S.end.md==='level'){G.sfx[S.end.o==='clear'||S.end.wn?.length?'win':S.end.o==='over'?'over':'end']();}else if(S.end&&S.end.o!=='stop'){const r=S.end.r.find(x=>x.id===myId());G.sfx[r&&r.rank===1?'win':'end']();}}
    if(ph==='lobby')closeAsk();
  }

  /* ── My explorer: where the phone has it. Put where the teacher's computer has it only when that computer moved it
     (a knock, a new round, coming back): pn changes. A tile I stepped on holds me until the computer says otherwise. ── */
  const pos={x:600,y:337,fx:1,fy:0};let myPn=-1,myTile=0,tileAt=0,moveKey='',moveAt=0,moveSeq=0;
  function sync(m){
    if(!['play','pause','count'].includes(S.ph))return;
    if(m.pn!==myPn){myPn=m.pn;pos.x=m.x;pos.y=m.y;moveKey='';myTile=m.tile;}
    // the tile: the computer agrees, or (after a moment) it doesn't — someone else got the last place
    if(myTile&&m.tile!==myTile&&now()-tileAt>1500){const T=S.t.find(x=>x.id===myTile);myTile=0;moveKey='';
      if(T&&T.who.length>=T.cap&&!T.who.includes(myId())){G.sfx.full();buzz([60,40,60]);note('满了！快找别的格子','bad');}}
    if(m.tile&&!myTile)myTile=m.tile;
  }

  function syncLevel(L){
    if(L.st==='intro'&&S.ph==='play'&&gameNow()>=L.t0)L.st='go';   // starts by my own clock, even if that message is late
    if(L.id!==lv.id||L.w!==lv.w){
      if(L.id!==lv.id){lv.dead=0;lv.st='';}else G.sfx.wave();
      lv.id=L.id;lv.w=L.w;lv.pend.clear();}
    let got=L.got;for(const i of [...lv.pend.keys()])if(LV.has(got,i))lv.pend.delete(i);else got=LV.put(got,i);
    lv.L={...L,got};
    if(L.gate)lv.dead=0;
    const st=L.st+(L.st==='intro'&&L.gate?'g':'');
    if(st!==lv.st){const was=lv.st;lv.st=st;
      if(L.st==='intro'){if(!L.gate){if(!mine?.must)closeAsk();G.sfx[L.kd?'tier'+(L.tr+1):'lvintro']();}else closeAsk();}
      if(was&&(L.st==='win'||L.st==='fail')){lv.dead=0;closeAsk();G.sfx[L.st==='win'?'lvwin':'lvfail']();buzz(L.st==='win'?[60,40,60,40,160]:[300,100,300]);
        bigWord(L.st==='win'?`<b>过关！</b>${L.star?stars(L.star[0]+L.star[1]+L.star[2]):''}<small>${esc(LV.LEVELS[L.lv].name)} ${LV.DIFFS[L.df].name}</small>`:`<b>${L.late?'时间到！':'心用完了！'}</b><small class="long">${LV.miss(L,gameNow())}<br>再来一次，会容易一点</small>`);}}
  }
  // stepping on tiles, being burned, and telling the teacher's computer
  function levelStep(t,qx,qy,tn){
    const L=lv.L,tm=mine.tm;
    if(S.ph==='play'){const e=lv.cue(L,t,k=>{G.sfx[k]();if(k==='warn'||k==='hurry3')buzz(20);});if(e==='wake')buzz(60);else if(e==='open')buzz([200,60,60]);}   // heard and felt on time, by my own clock
    if(lvOn()&&!downed()){
      const i=LV.cellAt(pos.x,pos.y);
      if(!lv.pend.has(i)&&LV.isTarget(L,i,tm,t)){lv.pend.set(i,0);L.got=LV.put(L.got,i);if(L.lv!==4){G.sfx[L.lv===10?'hit':'step']();buzz(12);}}
      if(!asking()&&!mine.must&&t>Math.max(mine.prot||0,lv.safe)&&LV.danger(L,t,pos.x,pos.y,tm,!!(qx||qy))){
        lv.dead=t;lv.bnAt=0;lv.x=pos.x;lv.y=pos.y;G.sfx[LV.burnSound(L,pos.x,pos.y)]();buzz([300,80,300]);shakeMe();note(L.lv===12&&!LV.eyeCell(i)&&!LV.layout(L).red[i]?'眼睛看到你动了！答对一题就回来':'好烫！答对一题就回来','bad');}
    }
    if(lv.dead){
      if(mine.out===1||S.L.st!=='go'||t-lv.dead>6000)lv.dead=0;   // (the computer knows: mine.out holds from here)
      if(lv.dead&&tn-lv.bnAt>1500){lv.bnAt=tn;send({k:'bn',L:L.id,t:Math.round(lv.dead),x:Math.round(lv.x),y:Math.round(lv.y),pn:myPn});}
    }
    if(downed())return;
    const key=`${qx},${qy},${asking()?1:0}`,moving=!!(qx||qy),gap=tn-moveAt,U=G.clamp(S.p.filter(p=>!p.bot).length*45,150,1400);
    const news=[...lv.pend].some(([,at])=>!at||tn-at>1500);
    if(moveKey===''||gap>U&&(key!==moveKey||news)||moving&&gap>1500){
      const h=[...lv.pend.keys()].slice(0,40);for(const i of h)lv.pend.set(i,tn);
      moveKey=key;moveAt=tn;send({k:'mv',s:++moveSeq,x:Math.round(pos.x),y:Math.round(pos.y),dx:qx,dy:qy,t:Math.round(t),pn:myPn,L:L.id,w:L.w,h,a:asking()?1:0});}
  }

  /* What happened that this student should hear about. */
  let lastFx=-1,stopSeen=0;
  function bigWord(html){let el=$('#bigWord');el.innerHTML=html;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}
  const shakeMe=()=>{const g=$('#game');g.classList.remove('shake');void g.offsetWidth;g.classList.add('shake');};
  const nameOf=id=>S?.p.find(p=>p.id===id)?.name||'?';
  function events(s){
    const top=s.fx.reduce((a,f)=>Math.max(a,f.id),0);if(lastFx<0){lastFx=top;return;}
    for(const f of s.fx){if(f.id<=lastFx)continue;const mineFx=f.by===myId();
      if(S.L){   // 闯关
        if(f.k==='gate'){G.sfx.gate();buzz([80,40,80]);}else if(f.k==='open')G.sfx.open();else if(f.k==='charge'&&mineFx)G.sfx.charge();
        else if(f.k==='heart'){if(mineFx)G.sfx.heart();}
        else if(f.k==='stone'&&mineFx)G.sfx.stone();
        else if(f.k==='redo'){G.sfx.lava();shakeMe();closeAsk();bigWord('<b>岩浆追上了！</b><small>再爬一次</small>');}
        else if(f.k==='back'&&mineFx){G.sfx.back();note('回来了！有 2 秒保护','good');}
        else if(f.k==='safe'&&mineFx){G.sfx.safe();buzz(40);if(S.L.lv===8)bigWord('<b>答对了！</b>');else if(S.L.lv===11&&S.L.st==='go')bigWord('<b>到山顶了！</b>');}
        else if(f.k==='burn'&&mineFx&&S.L.lv===8){G.sfx.burn();buzz([200,60,200]);bigWord('<b>站错了！</b>');}
        continue;}
      if(f.k==='burn'&&mineFx){G.sfx.burn();buzz([300,80,300]);shakeMe();note(`好烫！-${f.w} 分`,'bad');}
      else if(f.k==='safe'&&mineFx){G.sfx[Number(f.w)>=3?'gold':'safe']();buzz(40);bigWord(`<b>站稳了！</b><small>+${f.w} 分</small>`);}
      else if(f.k==='knock'){if(f.w===myId()){G.sfx.punch();buzz([120,40,120]);shakeMe();myTile=0;note(`被 ${nameOf(f.by)} 撞飞了！`,'bad');}else if(mineFx){G.sfx.shove();note(`撞飞 ${nameOf(f.w)}！`,'gold');}}
      else if(f.k==='whiff'&&mineFx)G.sfx.whiff();
      else if(f.k==='item'&&mineFx){G.sfx.item();buzz(30);const I=IT[f.w];note(`拿到 ${I?.ico||''} ${I?.name||''}！按右边的按钮用`,'gold');}
      else if(f.k==='use'&&mineFx){G.sfx[f.w==='glove'?'punch':f.w]?.();}
      else if(f.k==='slip'){if(f.w===myId()){G.sfx.slip();buzz([60,40,60]);note(`踩到 ${nameOf(f.by)} 的香蕉皮！`,'bad');}else if(mineFx)note(`${nameOf(f.w)} 踩到你的香蕉皮`,'gold');}
      else if(f.k==='drop'&&mineFx){G.sfx.drop();buzz([100,50,100]);myTile=0;note('假格子！快跑去别的格子','bad');}
      else if(f.k==='claim'&&mineFx){G.sfx.claim();buzz(25);}
      else if(f.k==='back'&&mineFx){G.sfx.back();note('回来了！从边边出发','good');}
      else if(f.k==='round'){const [n,,lastR]=String(f.w).split('|');if(Number(lastR)){G.sfx.last();note('最后一轮！分数 ×2','gold');}else note(`第 ${n} 轮 · 音乐中，自由跑`,'');}
      else if(f.k==='lava')G.sfx.lava();}
    lastFx=Math.max(lastFx,top);
  }
  // the music stops: this phone knows when (told a little ahead) and says so on time, by its own clock
  function checkStop(){
    const r=S?.r;if(!r||!r.stop||stopSeen===r.n||S.ph!=='play')return;
    if(gameNow()>=r.stop){stopSeen=r.n;closeAsk(true);G.sfx.stop();buzz([250,80,250]);shakeMe();
      bigWord(`<b>音乐停了！</b><small>快站上发亮的格子！${r.tw?`<br>${TW[r.tw]||''}`:''}</small>`);}
  }
  let noteTimer=0;
  function note(text,kind=''){const n=$('#note');n.textContent=text;n.className='show '+kind;clearTimeout(noteTimer);noteTimer=setTimeout(()=>{n.className='';},2400);}

  /* ── Playing sideways (the game turns itself 90° when the phone stays tall; ↻ flips it) ── */
  const coarse=matchMedia('(pointer:coarse)').matches;let turn=0,tilt=1,tiltSet=false;
  try{tilt=store('lumi-lava-tilt')==='-1'?-1:1;tiltSet=store('lumi-lava-tilt')!=null;}catch{}
  addEventListener('devicemotion',e=>{if(tiltSet)return;const x=e.accelerationIncludingGravity?.x;if(x==null||Math.abs(x)<6)return;const t=x>0?1:-1;if(t!==tilt){tilt=t;applyTurn();}});
  const GW=()=>turn?innerHeight:innerWidth,GH=()=>turn?innerWidth:innerHeight;
  function pt(e){const x=e.clientX,y=e.clientY;return turn===1?{x:y,y:innerWidth-x}:turn===-1?{x:innerHeight-y,y:x}:{x,y};}
  function applyTurn(){
    const want=document.body.classList.contains('playing')&&coarse&&innerHeight>innerWidth?tilt:0,g=$('#game');
    turn=want;document.body.classList.toggle('turned',!!turn);
    g.style.cssText=turn?`width:${innerHeight}px;height:${innerWidth}px;left:${turn===1?innerWidth:0}px;top:${turn===1?0:innerHeight}px;transform:rotate(${turn*90}deg)`:'';
    resize();
  }
  $('#flip').onclick=()=>{tilt=-tilt;tiltSet=true;store('lumi-lava-tilt',String(tilt));applyTurn();};
  function setPlaying(on){
    if(document.body.classList.contains('playing')===on)return;
    document.body.classList.toggle('playing',on);$('#game').classList.toggle('hidden',!on);if(on){$('#bigWord').innerHTML='';ui.classList.add('hidden');ui.dataset.key='';}applyTurn();
  }
  function resize(){const dpr=Math.min(1.5,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));cv.width=Math.round(GW()*dpr);cv.height=Math.round(GH()*dpr);}
  addEventListener('resize',()=>applyTurn());

  /* ── Controls: the left thumb anywhere on the floor (8 directions); keyboard for testing: WASD / arrows, Q shove, E item ── */
  const SIDE=124;
  const joy={id:null,bx:0,by:0,dx:0,dy:0},keys=new Set(),joyEl=$('#joy'),knob=joyEl.firstElementChild;
  const asking=()=>!$('#ask').classList.contains('hidden');
  const stunnedNow=()=>!!mine&&(mine.stun||0)>gameNow();
  const canWalk=()=>S&&S.ph==='play'&&mine&&!mine.out&&!myTile&&!asking()&&!stunnedNow()&&(levels()?!downed()&&S.L.st!=='intro':['run','grab'].includes(stg()));
  /* The newest finger steers. A finger already down when the floor comes back (it was on the question card, or its
     lifting was never reported) takes over as soon as it moves. */
  const grip=e=>{const P=pt(e);joy.id=e.pointerId;joy.bx=P.x;joy.by=P.y;joy.dx=joy.dy=0;
    joyEl.style.left=P.x+'px';joyEl.style.top=P.y+'px';joyEl.classList.remove('hidden');knob.style.transform='';};
  cv.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('playing'))return;e.preventDefault();G.sfx.unlock();try{cv.setPointerCapture(e.pointerId);}catch{}grip(e);});
  addEventListener('pointermove',e=>{
    if(joy.id==null&&e.buttons&&canWalk()&&!e.target.closest?.('#side,#hud'))grip(e);
    if(e.pointerId!==joy.id)return;const P=pt(e);let x=P.x-joy.bx,y=P.y-joy.by;const l=Math.hypot(x,y),max=50;
    if(l>max){x*=max/l;y*=max/l;}knob.style.transform=`translate(${x}px,${y}px)`;
    if(l>10){joy.dx=x/Math.min(l,max);joy.dy=y/Math.min(l,max);}else joy.dx=joy.dy=0;
  });
  const endJoy=e=>{if(e.pointerId===joy.id){joy.id=null;joy.dx=joy.dy=0;joyEl.classList.add('hidden');}};
  addEventListener('pointerup',endJoy);addEventListener('pointercancel',endJoy);
  const tap=(el,fn)=>el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();G.sfx.unlock();fn();});
  tap($('#shoveBtn'),()=>doShove());tap($('#itemBtn'),()=>doItem());tap($('#askBtn'),()=>{if(canAsk())openAsk();});
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();keys.add(k);if(k==='q')doShove();if(k==='e')doItem();});
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',()=>keys.clear());
  let stickA=null;
  function stick(){
    let dx=joy.dx,dy=joy.dy;
    if(keys.size){const kx=(keys.has('d')||keys.has('arrowright'))-(keys.has('a')||keys.has('arrowleft')),ky=(keys.has('s')||keys.has('arrowdown'))-(keys.has('w')||keys.has('arrowup'));if(kx||ky){dx=kx;dy=ky;}}
    if(!dx&&!dy){stickA=null;return [0,0];}
    const raw=Math.atan2(dy,dx),q=Math.round(raw/(Math.PI/4))*(Math.PI/4);
    if(stickA==null||Math.abs(Math.atan2(Math.sin(raw-stickA),Math.cos(raw-stickA)))>Math.PI/8+0.17)stickA=q;
    return [+Math.cos(stickA).toFixed(2),+Math.sin(stickA).toFixed(2)];
  }
  let shoveSent=0,itemSent=0;
  const canAct=()=>S&&!levels()&&S.ph==='play'&&mine&&!mine.out&&!stunnedNow()&&['run','grab'].includes(stg());
  function doShove(){if(!canAct()||asking())return;const t=gameNow();if(t<(mine.shv||0)||now()-shoveSent<1000){G.sfx.whiff();return;}shoveSent=now();send({k:'shove'});buzz(15);}
  function doItem(){if(!canAct()||asking()||!mine.item||now()-itemSent<1500)return;itemSent=now();send({k:'use',a:Math.round(Math.atan2(pos.fy,pos.fx)*1000)/1000});buzz(20);}

  /* ── The question card: out in the lava (opens by itself: a right answer brings you back), or 答题拿道具 while the
     music plays. No time limit. Redrawn only when it changes, so typing is never lost. ── */
  const canAsk=()=>levels()?mine&&!downed()&&(gated()&&!S.L.op||lvOn()&&LV.canHelp(S.L))&&gameNow()>=(mine.cd||0)&&mine.q>=0:S&&S.ph==='play'&&mine&&!mine.out&&!mine.item&&stg()==='run'&&gameNow()>=(mine.cd||0)&&mine.q>=0;
  let qKey='',busyAns=false,ansAt=0,needAt=0,flash=null,armTimer=0;
  function openAsk(){const box=$('#ask');if(!asking()){box.classList.remove('hidden');box.classList.add('arming');clearTimeout(armTimer);armTimer=setTimeout(()=>box.classList.remove('arming'),450);}
    joy.id=null;joy.dx=joy.dy=0;joyEl.classList.add('hidden');qKey='';drawAsk();}
  function closeAsk(){if(levels()&&asking()){lv.safe=gameNow()+1200;moveKey='';}$('#ask').classList.add('hidden');qKey='';if(flash&&!flash.keep)flash=null;}
  function askState(){
    if(flash&&now()<flash.until)return 'flash:'+flash.n;
    if(!mine||mine.q<0)return 'none';
    if(levels()){if(!must()&&!gated()&&(S.L.st!=='go'||!downed()&&!LV.canHelp(S.L)))return 'none';}
    else{if(mine.out===2)return 'wait';if(mine.out!==1&&stg()!=='run')return 'none';}
    if((mine.cwait||0)>gameNow())return 'cwait:'+mine.rs;
    if(!qs[mine.q])return 'load:'+mine.q;
    return `q:${mine.q}:${mine.rs}:${gated()?1:0}`;
  }
  function drawAsk(){
    const box=$('#ask');if(!asking()||!S)return;
    const key=askState();
    if(key==='none'){closeAsk();return;}
    if(key.startsWith('load')&&now()-needAt>1500){needAt=now();send({k:'need',q:mine.q});}
    if(key===qKey)return;
    // (the same question under a new heading, as the door shuts or opens: what was typed or picked stays)
    const same=key.startsWith('q:')&&key.slice(0,-1)===qKey.slice(0,-1),typed=same?$('#fill')?.value:'',sel=same?[...box.querySelectorAll('.opt.sel')].map(b=>b.dataset.n):[];
    qKey=key;busyAns=false;
    const lvl=levels(),climb=lvl&&S.L.lv===11,out=(downed()||flash?.revive)&&!(gated()&&must()),top=out?`<div class="card-top hot"><b>被岩浆烫到了！</b><span class="reward">答对一题就回来</span></div>`
      :lvl&&must()?`<div class="card-top door"><b>${gated()?'答对一题，开门！':'慢慢来，答对就回去'}</b><span class="reward">${gated()?`全班 ${(S.L.gd||[0,1]).join('/')} · 不限时`:'你现在很安全 · 不限时'}</span></div>`
      :lvl&&gated()?`<div class="card-top"><b>再帮全班补心</b><span class="reward">答对全班 +1 ❤</span>${key.startsWith('flash')?'':'<button class="back" id="askLeave">离开 ✕</button>'}</div>`
      :`<div class="card-top"><b>${climb?'帮全班加石头':lvl?'帮全班补心':'答题拿道具'}</b><span class="reward">${climb?'答对多一块石头（你现在很安全）':lvl?'答对全班 +1 ❤（你现在很安全）':'答对随机拿 🍌 👟 🥊'}</span>${key.startsWith('flash')?'':'<button class="back" id="askLeave">离开 ✕</button>'}</div>`;
    if(key==='wait')box.innerHTML=`<div class="card">${top.replace('答对一题就回来','答对了！')}<div class="state ok"><div class="mark">✓</div><h2>答对了！</h2><p>下一轮从边边回来，先看大屏幕</p></div></div>`;
    else if(key.startsWith('flash'))box.innerHTML=flash.ok
      ?`<div class="card">${top}<div class="state ok"><div class="mark">✓</div><h2>${flash.revive?(flash.wait?'答对了！':'复活！'):lvl?'全班 +1 ❤':`拿到 ${IT[mine?.item]?.ico||''} ${IT[mine?.item]?.name||'道具'}！`}</h2><p>${flash.revive?(flash.wait?'下一轮从边边回来':lvl?'回到地板上，有 2 秒保护':'从边边回到地板上'):lvl?'谢谢你！':'按右边的道具按钮用'}</p></div></div>`
      :`<div class="card">${top}<div class="state bad"><div class="mark">!</div><h2>答错了</h2><p>3 秒后${out?'再来一题':'可以再试'}，这题等一下会再出现</p></div></div>`;
    else if(key.startsWith('cwait'))box.innerHTML=`<div class="card">${top}<div class="state bad"><div class="mark">…</div><h2>等一下</h2><p>马上再来一题</p></div></div>`;
    else if(key.startsWith('load'))box.innerHTML=`<div class="card">${top}<div class="state"><p class="dots">题目加载中 Loading</p></div></div>`;
    else{const q=qs[mine.q];box.innerHTML=`<div class="card">${top}${questionHtml(q)}</div>`;wireQuestion(q,mine.q);if(typed)$('#fill').value=typed;for(const n of sel)box.querySelector(`.opt[data-n="${n}"]`)?.click();}
    $('#askLeave')&&($('#askLeave').onclick=closeAsk);
  }
  function questionHtml(q){
    const body=q.type==='fill'?`<div class="fill-row"><input class="fill" id="fill" autocomplete="off" autocapitalize="off" placeholder="写答案 Your answer"><button class="go" id="send">确定</button></div>`
      :`<div class="opts ${q.options.every(o=>String(o).length<=18)?'two':''}">${q.options.map((o,k)=>`<button class="opt c${k}" data-n="${k+1}"><span class="k">${'ABCDE'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>${q.type==='multi'?'<button class="go wide" id="send" disabled>确定 Check</button>':''}`;
    return `<p class="q">${esc(q.text)}</p>${q.img?`<img class="q-img" src="${esc(q.img)}" alt="">`:''}${q.type==='multi'?'<p class="hint">选出全部正确答案 Choose all correct answers</p>':''}${body}<p class="msg" id="msg"></p>`;
  }
  const setText=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t;};
  function wireQuestion(q,i){
    const box=$('#ask');
    const submit=(v,els)=>{if(busyAns||S?.ph!=='play')return;busyAns=true;ansAt=now();els.forEach(e=>e.classList.add('sent'));box.querySelectorAll('.opt,#send,#fill').forEach(e=>e.disabled=true);
      setText($('#msg'),'检查中… Checking');send({k:'ans',q:i,v});
      setTimeout(()=>{if(busyAns&&now()-ansAt>=2900&&qKey.startsWith(`q:${mine?.q}:${mine?.rs}:`)){busyAns=false;box.querySelectorAll('.opt,#send,#fill').forEach(e=>e.disabled=false);
        box.querySelectorAll('.sent').forEach(e=>e.classList.remove('sent'));setText($('#msg'),'没收到，再按一次 Try again');}},3000);};
    if(q.type==='fill'){const inp=$('#fill'),go=()=>inp.value.trim()&&submit(inp.value,[inp]);$('#send').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go();};if(!coarse)inp.focus();}
    else if(q.type==='multi'){const send2=$('#send'),opts=[...box.querySelectorAll('.opt')];
      opts.forEach(b=>b.onclick=()=>{b.classList.toggle('sel');send2.disabled=!opts.some(o=>o.classList.contains('sel'));});
      send2.onclick=()=>{const sel=opts.filter(o=>o.classList.contains('sel'));submit(sel.map(o=>Number(o.dataset.n)),sel);};}
    else box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>submit([Number(b.dataset.n)],[b]));
  }
  let wasMust=false;
  function result(m){
    busyAns=false;qKey='';const revive=m.rk>=10,ok=m.rk%10===1;
    if(ok){buzz(30);if(revive)G.sfx.revive();flash={n:m.rs,ok,revive,wait:m.out===2,until:now()+(revive?1200:1000)};}
    else{buzz([90,50,90]);G.sfx.wrong();flash={n:m.rs,ok,revive,until:now()+1100};}
    if(ok&&levels()){flash=null;closeAsk();bigWord(revive?'<b>回来了！</b><small>有 2 秒保护，快走</small>':m.rk<10&&wasMust?'<b>答对了！</b><small>'+(gated()?'门快开了，先看好要去哪里':'快走！有保护')+'</small>':S.L.lv===11&&!gated()?'<b>多一块石头！</b><small>蓝色那块</small>':'<b>全班 +1 ❤</b>');return;}   // (no card in the way of the thumb)
    if(!asking())openAsk();
    setTimeout(()=>{if(mine?.out||must())qKey='';else closeAsk();drawAsk();},flash.until-now()+20);
    drawAsk();
  }

  /* ── HUD ── */
  const showMute=()=>{$('#mute').innerHTML=LA?.mode==='off'
    ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
    :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';};
  $('#mute').onclick=()=>{if(!LA)return;LA.unlock();LA.mode=LA.mode==='off'?'sfx':'off';showMute();};showMute();
  const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
  let lastTock=0,callKey='',tmNow=0,stillX=0,stillY=0,stillAt=0;
  const lvMode=on=>{document.body.classList.toggle('lv-mode',on);};
  function drawLevelHud(){
    const t=gameNow(),L=lv.L,D=LV.LEVELS[L.lv],s=LV.status(L,t),tmN=L.tms?LV.tmOf(L,mine.tm,L.gate||t):0,team=tmN?LV.TEAMS[tmN-1]:null;
    if(tmN&&L.st==='go'&&!L.gate&&tmNow&&tmN!==tmNow){bigWord(`<b style="color:${team.col}">${team.sym} ${team.name} ${team.en}</b><small>你的颜色换了！</small>`);buzz([60,40,60]);}tmNow=tmN;
    $('#game').style.setProperty('--me',C.COLORS[mine?.col]||'#fff');
    setText($('#hClock'),L.kd?LV.DIFFS[L.df].name:LV.title(L));setText($('#hRank'),`${D.name}${s.time?' · '+mmss(s.time):''} · ${s.text}`);
    setText($('#scoreL'),'全班的心');setText($('#scoreN'),`❤${L.hp}`);$('#scoreN').classList.toggle('low',L.hp<=3);
    let tag='',hot=false;
    if(L.gate)tag=L.op?`门开了！${Math.max(1,Math.ceil((L.op-t)/1000))}`:must()?'答对一题，开门！':`等同学开门 ${(L.gd||[0,1]).join('/')} · 再答一题 +❤`;
    else if(L.st==='intro'){tag=`准备！${Math.max(1,Math.ceil((L.t0-t)/1000))} 秒后可以走`;}
    if(L.st==='go'&&!L.gate){const sn=LV.soon(L,t);
      if(pos.x!==stillX||pos.y!==stillY||asking()||downed()){stillX=pos.x;stillY=pos.y;stillAt=now();}
      if(downed()){tag='🔥 被烫到了：答对一题就回来';hot=true;}
      else if(sn){tag=`${sn.text} ${Math.ceil(sn.left/1000)}`;hot=true;}
      else if(s.time&&s.time<10500){tag=`⏰ 剩 ${Math.ceil(s.time/1000)} 秒！`;hot=true;}
      else if(s.call){tag=`${s.call.not?'':'快去 '}${s.call.sym} ${s.call.name}！${s.call.left?' '+(s.call.left/1000).toFixed(1):''}`;hot=true;
        const k=L.id+'|'+s.text;if(callKey!==k){callKey=k;G.sfx[s.call.not?'callnot':'call']();buzz(s.call.not?[60,60,60]:60);bigWord(`<b style="color:${s.call.col}">${s.call.sym} ${s.call.name}</b><small>${s.call.not?'站别的颜色！':'快跑过去！'}</small>`);}}
      else if(team)tag=LV.veiled(L,t)?'看不见颜色：先停下来！':`你只能踩 ${team.sym} ${team.name}`;
      else if(L.lv===4)tag=mine.done?'✓ 你到了！等同学过来':'走看不见的路，到金色那边';
      else if(L.lv===8)tag=L.an?`答案是 ${'ABCDE'[L.an-1]}`:L.qt?`揭晓 ${Math.max(1,Math.ceil((L.qt-t)/1000))}`:'站到你的答案上，然后停下来';
      else if(L.lv===11)tag=mine.done?'✓ 到山顶了！答题帮同学加石头':'踩着石头往上爬！';
      else if(L.lv===12){const e=LV.eye(L,t).st;tag=e==='open'?'👁 别动！！':e==='wake'?'要睁开了，快停！':'闭着眼：快跑！';hot=e!=='shut';if(hot)stillAt=now();}
      else if(L.lv===13){const j=LV.swAt(L,t).indexOf(LV.cellAt(pos.x,pos.y)),on=j>=0&&j<LV.needs(L).length;tag=on?'✓ 站着别走！':(L.nx?'照号码站，红色的还不能踩':'快去站金色的开关');if(on)stillAt=now();}
      if(L.lv!==12&&!mine.done&&now()-stillAt>4000)tag='👆 手指按住地板，拖动就会走';}
    const sl=$('#stageTag');setText(sl,tag);sl.classList.toggle('hidden',!tag);sl.classList.toggle('hot',hot);sl.style.setProperty('--tag',s.call?.col||team?.col||'');
    $('#itemBtn').classList.add('hidden');$('#shoveBtn').classList.add('hidden');
    const ab=$('#askBtn');ab.classList.toggle('hidden',downed()||L.lv===8);ab.disabled=!canAsk();
    setText(ab.querySelector('small'),L.lv===11&&!L.gate?'答对多一块石头':L.lv===4&&LV.kt(L)>1&&!L.gate?'答对再看一次路':L.hp>=L.cap?'心已经满了':'答对全班 +1 ❤');
    lvCard($('#lvCard'),L,t,team);
    const q=L.lv===8&&L.st==='go'&&L.q?L.q[0]:-1,box=$('#lvQ');box.classList.toggle('hidden',q<0);
    if(q>=0){if(!qs[q]&&now()-needAt>1500){needAt=now();send({k:'need',q});}setText(box,qs[q]?qs[q].text+(qs[q].img?'（图看大屏幕）':''):'题目加载中…');}
    $('#pause').classList.toggle('hidden',S.ph!=='pause');
    if(L.gate&&must())setText($('#ask .card-top.door .reward'),`全班 ${(L.gd||[0,1]).join('/')} · 不限时`);
    if(S.ph==='play'&&(must()||L.st==='go'&&!L.gate&&downed())&&!asking()){if(must())$('#bigWord').innerHTML='';openAsk();}
  }
  function lvCard(el,L,t,team){const on=L.st==='intro'&&!L.gate;el.classList.toggle('hidden',!on);if(!on)return;
    const h=`${LV.cardHtml(L)}${team?`<span class="team" style="--t:${team.col}">你是 ${team.sym} ${team.name}</span>`:''}`;if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;}}
  function drawHud(){
    lvMode(levels());if(levels())return drawLevelHud();
    setText($('#scoreL'),'分数 SCORE');$('#scoreN').classList.remove('low');$('#shoveBtn').classList.remove('hidden');$('#lvCard').classList.add('hidden');$('#lvQ').classList.add('hidden');
    const t=gameNow(),r=S.r,st=stg(),col=C.COLORS[mine?.col]||'#fff';
    $('#game').style.setProperty('--me',col);
    setText($('#hClock'),S.ph==='count'?mmss(G.lenMs(S.len)):r?.last?'最后一轮':mmss(G.lenMs(S.len)-t));
    const list=S.p.slice().sort((a,b)=>b.score-a.score),rank=list.findIndex(p=>p.id===myId())+1;
    setText($('#hRank'),`${r?`第 ${r.n} 轮 · `:''}第 ${rank} 名 / ${list.length}`);
    setText($('#scoreN'),String(mine?.score||0));
    // the stage line and the countdown to the lava
    const sl=$('#stageTag');let tag='',hot=false;
    if(S.ph==='play'){if(mine?.out===1){tag='🔥 被烫到了：答对一题就回来';hot=true;}else if(mine?.out===2)tag='下一轮从边边回来';
      else if(st==='run')tag='🎵 音乐中，自由跑';else if(st==='grab'){tag=myTile?'✓ 站好了！别动':`快站上发亮的格子！ ${Math.max(0,(r.t1-t)/1000).toFixed(1)}`;hot=!myTile;}
      else if(st==='lava')tag='🌋 岩浆！';else if(st==='cool')tag='岩浆退了…';}
    setText(sl,tag);sl.classList.toggle('hidden',!tag);sl.classList.toggle('hot',hot);
    if(st==='grab'&&!myTile){const sec=Math.ceil((r.t1-t)/1000);if(sec!==lastTock&&sec<=3&&sec>0){lastTock=sec;G.sfx.tock();buzz(20);}}else lastTock=0;
    // buttons
    const ib=$('#itemBtn'),k=now()-itemSent<1500?'':mine?.item||'';ib.classList.toggle('hidden',!k);
    if(k&&ib.dataset.k!==k){ib.dataset.k=k;const I=IT[k];ib.style.setProperty('--it',I.col);ib.innerHTML=`<b><img src="./img/item-${k}.png" alt="" width="38" height="38" onerror="this.replaceWith('${I.ico}')"></b><span>${I.name}</span><small>${I.tip}</small>`;}
    const ab=$('#askBtn');ab.classList.toggle('hidden',!!k||!mine||!!mine.out);ab.disabled=!canAsk();
    const wait=(mine?.cd||0)-t;setText(ab.querySelector('small'),st!=='run'?'音乐停了不能答':wait>0?`等 ${Math.ceil(wait/1000)} 秒`:'答对拿道具');
    const sk=G.clamp(((mine?.shv||0)-t)/C.SHOVE.COOL,0,1);$('#shoveCd').style.height=sk*100+'%';$('#shoveBtn').classList.toggle('ready',sk<=0);
    $('#pause').classList.toggle('hidden',S.ph!=='pause');
    // burned: the card opens by itself
    if(S.ph==='play'&&(mine?.out===1||mine?.out===2)&&!asking())openAsk();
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
  function lobby(){
    const n=S.p.length,col=C.COLORS[mine?.col]||'#ffb02e';
    if(screen(`${head()}<div class="me-card" style="--c:${col}"><div class="look-row"><button class="look-btn" id="avL" aria-label="上一只">‹</button><span class="me-pic" id="myPic" style="${face(av)}"></span><button class="look-btn" id="avR" aria-label="下一只">›</button></div><p class="small">按箭头换小动物</p><p class="me-name">${esc(me?.name||'')}</p></div>
      <p class="wait"><i></i>等老师开始 Waiting<span class="dots"></span></p>${S.md==='level'&&S.kd?`<p class="crew">等一下玩 <b>${esc(LV.LEVELS[S.kd]?.name||'')}</b></p>`:''}<p class="crew">火山上有 <b>${n}</b> 个人</p>
      <div class="tips4"><div><i>🕹️</i><b>拖动走路</b><span>左手在画面上拖</span></div>${S.md==='level'?`<div><i>🟦</i><b>踩灭蓝格</b><span>全班一起过关</span></div>
        <div><i>🟥</i><b>躲开红格</b><span>被烫就扣全班的心</span></div><div><i>🚪</i><b>答题开门</b><span>每一波都有一题，不限时</span></div>`:`<div><i>🎵</i><b>音乐停了</b><span>快站上发亮的格子</span></div>
        <div><i>🔥</i><b>被烫到</b><span>答对一题就回来</span></div><div><i>🥊</i><b>撞人、道具</b><span>答题也能拿道具</span></div>`}</div>
      <p class="hint">游戏开始时手机横拿 · Hold your phone sideways</p>`,'lobby:'+n+':'+col+':'+S.md+S.kd)){$('#avL').onclick=()=>changeAv(-1);$('#avR').onclick=()=>changeAv(1);}
  }
  function ending(){
    const e=S.end;if(!e)return;const m=e.r.find(p=>p.id===myId()),col=C.COLORS[mine?.col]||'#ffb02e';
    const tile=(n,label,sub='')=>`<div class="st"><b>${n}</b><small>${label}</small>${sub?`<em>${sub}</em>`:''}</div>`;
    const podium=e.r.slice(0,3).map(p=>`<div class="pd" style="--c:${C.COLORS[p.col]||'#fff'}"><em>${p.rank}</em><i class="face" style="${face(p.av)}"></i><b>${esc(p.name)}</b><span>${p.score}</span></div>`).join('');
    if(e.md==='level'){const kd=e.kd,top=kd&&e.wn?.length?Math.max(...e.wn):0,all=kd?e.o==='clear':e.cl>=3,name=kd?LV.LEVELS[kd].name:LV.DIFFS[e.df]?.name||'';
      screen(`<div class="res res-phone" style="--c:${col}">
        <div class="res-ribbon"><b>${kd?all?`${name} 全部通关！`:top?`${name} 过到 ${LV.DIFFS[LV.TIERS[top-1]].name}`:`${name} 差一点！`:all?`${name} 通关！`:`${name} 闯过 ${e.cl} 关`}</b><span>${all?'ALL CLEAR':'GAME OVER'}</span></div>
        <p class="end-stars">${(e.st||[]).map((n,i)=>kd?`<span class="${e.wn?.includes(i+1)?'':'dim'}"><small class="tg t-${LV.TIERS[i]}">${LV.DIFFS[LV.TIERS[i]].name}</small>${stars(n)}</span>`:stars(n)).join('')}</p>
        ${m?`<span class="me-pic" style="${face(m.av)}"></span><p class="res-me">${esc(me?.name||'')}</p><div class="res-stats">${tile(m.safe,'踩灭格子')}${tile(m.burns,'被烫')}${tile(m.right,'一共答对')}${tile(`${m.firstOk}/${m.firstN}`,'第一次就答对',m.fixed?`订正 ${m.fixed} 题`:'')}</div>`:''}
        <div class="res-top"><h3>出力最多</h3>${podium}</div>
        <p class="wait"><i></i>等老师开下一局 Waiting<span class="dots"></span></p></div>`,'end:lv:'+e.cl+(m?m.score:''));return;}
    screen(`<div class="res res-phone" style="--c:${col}">
      <div class="res-ribbon"><b>${m?`第 ${m.rank} 名`:'结束'}</b><span>${m&&m.rank===1?'LAVA KING':'GAME OVER'}</span></div>
      ${m?`<span class="me-pic" style="${face(m.av)}"></span><p class="res-me">${esc(me?.name||'')}</p><p class="res-gems">${m.score} <small>分</small></p>
        <div class="res-stats">${tile(m.safe,'站对')}${tile(m.burns,'被烫')}${tile(m.golds,'黄金格子')}${tile(`${m.firstOk}/${m.firstN}`,'第一次就答对',m.fixed?`订正 ${m.fixed} 题`:'')}</div>`:''}
      <div class="res-top"><h3>前三名</h3>${podium}</div>
      <p class="wait"><i></i>等老师开下一局 Waiting<span class="dots"></span></p></div>`,'end:'+(m?m.rank+':'+m.score:'-'));
  }

  /* ── Every frame while playing: my own walk (and telling the teacher's computer), standing on a tile, the picture ── */
  const disp=new Map();let last=now();
  function frame(){
    requestAnimationFrame(frame);
    const tn=now(),dt=Math.min(0.1,(tn-last)/1000);last=tn;
    if(!S||!mine||$('#game').classList.contains('hidden'))return;
    checkStop();const L=lv.L;
    const t=gameNow(),st=stg(),play=S.ph==='play';
    // a tile that went dark lets me go at once; a sliding one carries me
    const T=myTile&&S.t.find(x=>x.id===myTile);
    if(myTile&&(!T||!G.alive(T,t))&&now()-tileAt>300){if(T&&T.off&&t>=T.off){myTile=0;moveKey='';}}
    if(T&&T.run&&G.alive(T,t)){const m=G.tileAt(T,t);pos.x=m.x+(pos.ox||0);pos.y=m.y+(pos.oy||0);}
    let [qx,qy]=canWalk()?stick():[0,0];
    if(qx||qy){const P=L?LV.walk(pos.x,pos.y,qx,qy,C.SPEED*dt):G.walk(pos.x,pos.y,qx,qy,G.pace({...mine,boost:mine.boost},t)*dt);pos.x=P.x;pos.y=P.y;pos.fx=qx;pos.fy=qy;}
    if(L&&play)levelStep(t,qx,qy,tn);
    // stepping onto a glowing tile with room: stand there (the teacher's computer confirms)
    if(play&&st==='grab'&&!myTile&&!mine.out&&!stunnedNow())for(const T2 of S.t){
      if(!G.alive(T2,t)||T2.who.length>=T2.cap||!G.onTile(T2,t,pos.x,pos.y,-4))continue;
      const m=G.tileAt(T2,t);myTile=T2.id;tileAt=now();pos.ox=pos.x-m.x;pos.oy=pos.y-m.y;qx=qy=0;moveKey='0,0';
      send({k:'st',tile:T2.id,x:Math.round(pos.x),y:Math.round(pos.y),t:Math.round(t),pn:myPn});G.sfx.claim();buzz(30);break;}
    // tell the teacher's computer when I start, stop or turn (and every 1.5 s while walking)
    if(play&&!L&&!myTile&&!mine.out){const key=`${qx},${qy}`,moving=key!=='0,0',wasMoving=moveKey!=='0,0'&&moveKey!=='',gap=tn-moveAt;
      const turnGap=G.clamp(S.p.length*15,120,450),due=moveKey===''||(key!==moveKey&&gap>(moving&&wasMoving?turnGap:90))||(moving&&gap>1500);
      if(due){moveKey=key;moveAt=tn;send({k:'mv',s:++moveSeq,x:Math.round(pos.x),y:Math.round(pos.y),dx:qx,dy:qy,t:Math.round(t),pn:myPn});}}
    // everyone else, smoothed toward where the teacher's computer has them heading
    const since=G.clamp((t-S.ct)/1000,0,1),k=Math.min(1,dt*10);
    const ps=S.p.map(p=>{
      if(p.id===myId())return {...p,dx:qx,dy:qy,out:L&&lv.dead?1:p.out,bub:L&&asking()&&!downed()?1:0,prot:L?Math.max(p.prot,lv.safe):0,x:pos.x,y:pos.y,fx:qx||qy?qx:pos.fx,fy:qx||qy?qy:pos.fy,kb:p.kb&&p.pn===myPn?p.kb:null};
      let tx=p.x,ty=p.y;
      if(play&&!p.out&&!p.tile&&(p.dx||p.dy)&&!((p.stun||0)>t)&&(L?L.st!=='intro':['run','grab'].includes(st))){const P=L?LV.walk(p.x,p.y,p.dx,p.dy,C.SPEED*since):G.walk(p.x,p.y,p.dx,p.dy,G.pace(p,t)*since);tx=P.x;ty=P.y;}
      const TT=p.tile&&S.t.find(x=>x.id===p.tile);if(TT&&TT.run){/* riding: drawn where the computer has it */}
      let d=disp.get(p.id);if(!d||Math.hypot(d.x-tx,d.y-ty)>160||p.kb&&t<p.kb[4]+C.KB.T){d={x:tx,y:ty};disp.set(p.id,d);}
      d.x+=(tx-d.x)*k;d.y+=(ty-d.y)*k;return {...p,x:d.x,y:d.y};
    });
    // the tiles as I see them: I count on the one I stand on at once
    const tiles=S.t.map(T2=>T2.id===myTile&&!T2.who.includes(myId())?{...T2,who:[...T2.who,myId()]}:T2);
    window.LavaStage.render(ctx,GW(),GH(),cv.width/GW(),{ct:t,r:S.r,tiles,ps,items:S.i,traps:S.tr,fx:S.fx,L,quiz:L?.q?qs[L.q[0]]:null},tn,{padR:SIDE,me:myId(),tm:L?.tms?LV.tmOf(L,mine.tm,L.gate||t):mine.tm,top:L?.lv===8?46:22});
  }
  requestAnimationFrame(frame);
  setInterval(()=>{if(S&&(S.ph==='play'||S.ph==='count'||S.ph==='pause')&&mine&&!otherDev){drawHud();drawAsk();}},200);

  findRooms();
  const ver=G.freshen(()=>!!room);if(ver)$('#ver').textContent='版本 '+ver;
  if(local){window.__phone={get S(){return S;},get mine(){return mine;},id:myId,pos,get tile(){return myTile;},setStick:(x,y)=>{joy.dx=x;joy.dy=y;},doShove,doItem,lv,get ct(){return gameNow();}};}   // test mode only
})();
