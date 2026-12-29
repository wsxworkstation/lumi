/* 海盗金库 — the student's phone (held upright). Pick the teacher's room, pick your name (the same class list as the
   online practice), then play at your own pace: answer → (right) pick a chest → maybe choose whom to rob → the next
   question. The chests come already rolled from the teacher's computer, so opening one shows at once; the phone never
   has the answers. Someone coming to rob you: a red screen with a quick question, 8 s — right, and you block it. */
(()=>{
  'use strict';
  const G=window.PirateGame,A=window.PirateArt,C=G.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?G.createLocalNet(Number(qp.get('lag'))||0):G.createNet(window.STUDYLOG_CLOUD||{});
  const cfg=window.STUDYLOG_CLOUD||{};
  const $=s=>document.querySelector(s),ui=$('#ui'),play=$('#play');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store=(k,v,s=localStorage)=>{try{if(v===undefined)return s.getItem(k);if(v===null)s.removeItem(k);else s.setItem(k,v);}catch{}return null;};
  const now=()=>performance.now();
  const ME=local?'lumi-student-local':'lumi-student';
  const readMe=()=>{try{const v=JSON.parse(store(ME)||'null');return v&&v.id&&v.name?v:null;}catch{return null;}};
  let me=readMe();
  const DEV=(()=>{let d=store('lumi-pirate-dev',undefined,sessionStorage);if(!d){d=Math.random().toString(36).slice(2,8);store('lumi-pirate-dev',d,sessionStorage);}return d;})();
  const myId=()=>me?(me.guest?'g:':'s:')+me.id:'';
  G.pressFeedback();
  const PA=window.PirateAudio;PA?.setup({key:'lumi-pirate-sound',phone:true});
  const SC=window.PirateScenes;SC?.setup({phone:true,parent:document.getElementById('game'),sfx:k=>G.sfx[k]()});
  const buzz=ms=>{if(navigator.vibrate)try{navigator.vibrate(ms);}catch{}};
  const fmt=n=>Math.round(n).toLocaleString('en-US');

  let room=null,host='',up='',S=null,off=null,mine=null,joinedAt=0,kicked=false,lastSnapAt=0,lastSend=0,otherDev=false;
  const qs=[];
  const send=m=>{lastSend=now();return net.post(up,'u',host?{...m,id:myId(),to:host}:{...m,id:myId()});};
  const gameNow=()=>!S?0:S.ph==='play'&&off!=null?now()+off:S.ct;

  /* ── Screens outside the game ── */
  const brand=sub=>{const lg=A.logo();   // Codex's logo; the drawn title stays underneath for when it can't load
    return `<div class="brand${lg?' has-logo':''}">${lg}${A.chest('g',true)}<h1 class="logo">海盗金库</h1><p class="logo-en${sub==='PIRATE VAULT'?' en-only':''}">${sub}</p></div>`;};
  const cover=()=>`<div class="cover-wrap"><img src="${A.pic('cover').replace(/\.png$/,'.webp')}" alt="" draggable="false" onerror="this.parentNode.remove()"></div>`;
  function screen(html,key=''){
    if(key&&ui.dataset.key===key)return false;ui.dataset.key=key;
    ui.innerHTML=`<div class="screen"><div class="box">${html}</div></div>`;ui.classList.remove('hidden');setPlaying(false);return true;
  }
  function setPlaying(on){if(document.body.classList.contains('playing')===on)return;document.body.classList.toggle('playing',on);$('#game').classList.toggle('hidden',!on);if(on){ui.classList.add('hidden');ui.dataset.key='';}}

  /* 1. Find the teacher's room */
  const rooms=new Map();let roomTimer=0;
  function findRooms(){
    if(qp.get('r'))return pickRoom(qp.get('r'),qp.get('h')||'');
    net.join('pirate-lobby',(ev,p)=>{if(ev==='room'&&p?.room){rooms.set(String(p.room)+'|'+(p.hid||''),{...p,room:String(p.room),at:Date.now()});drawRooms();}});
    clearInterval(roomTimer);drawRooms();roomTimer=setInterval(drawRooms,2000);
  }
  function drawRooms(){
    if(room)return;
    const best=new Map();for(const r of rooms.values()){if(Date.now()-r.at>=6000||r.ph==='closed')continue;const o=best.get(r.room);if(!o||r.at>o.at)best.set(r.room,r);}
    const list=[...best.values()].sort((a,b)=>a.room<b.room?-1:1),down=net.downFor()>4000;
    const key='rooms:'+(down?'down':list.map(r=>r.room+'/'+r.n+'/'+(r.hid||'')).join(','));
    if(!screen(`${cover()}${brand('PIRATE VAULT')}${list.length?`<p class="sub">点老师的房间 Tap your teacher's room</p><div class="list">${list.map(r=>`<button class="room" data-room="${esc(r.room)}" data-hid="${esc(r.hid||'')}"><span>房间 ${esc(r.room)}</span><small>${r.n} 人</small></button>`).join('')}</div>`
      :down?`<p class="sub"><b class="warn">连不上网络</b><br>请检查 Wi-Fi 或流量<br><small>Can't connect. Check your internet.</small></p>`
      :`<p class="sub dots">等老师开房间 Waiting for the teacher</p>`}`,key))return;
    ui.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>pickRoom(b.dataset.room,b.dataset.hid));
  }
  function pickRoom(code,hid){clearInterval(roomTimer);room=String(code);host=hid||'';who();}
  const backToRooms=()=>{room=null;host='';ui.dataset.key='';findRooms();};

  /* 2. Who are you */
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

  /* 3. Join and listen */
  const sendJoin=()=>send({k:'join',name:me.name,dev:DEV,lv:me.level||''});
  function joinRoom(){
    net.leave('pirate-lobby');up=`pirate-${room}-u`;joinedAt=now();
    const mineHost=p=>!p?.hid||!host||p.hid===host;
    net.join(`pirate-${room}`,(ev,p)=>{if(ev==='snap')onSnap(p);else if(ev==='q'){if(mineHost(p))onQuestions(p);}else if(ev==='closed'){if(mineHost(p))closed();}});
    sendJoin();screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');
  }
  function message(text,btn,fn){screen(`${brand('PIRATE VAULT')}<p class="sub">${text}</p><button class="big-btn" id="again">${btn}</button>`);$('#again').onclick=fn;}
  function closed(){up='';message('老师已经关掉房间。<br>The room is closed.','重新找房间 Find a room',()=>location.reload());}
  setInterval(()=>{if(!up||kicked||otherDev||now()-joinedAt<1200)return;if(!mine)sendJoin();else if(now()-lastSend>4000)send({k:'hi'});},1500);
  addEventListener('pagehide',()=>{if(up&&!kicked&&mine)send({k:'bye'});});
  setInterval(()=>{$('#net').classList.toggle('hidden',!up||!S||kicked||now()-lastSnapAt<4000||S.ph==='end');},1000);

  function onQuestions(p){for(const [i,q] of p.items||[])qs[i]=q;draw(true);}
  let lastPh='';
  function onSnap(raw){
    if(kicked||!up)return;
    if(raw.hid){if(!host)host=raw.hid;else if(raw.hid!==host){if(now()-Math.max(lastSnapAt,joinedAt)<8000)return;host=raw.hid;mine=null;}}
    const s=G.unpack(raw),t=now();lastSnapAt=t;
    if(s.k?.includes(myId())){kicked=true;up='';message('老师把你移出了房间。<br>The teacher removed you.','再加入 Join again',()=>location.reload());return;}
    const was=S?.ph;
    const cand=s.ct-t;off=s.ph!==was||off==null?cand:Math.max(cand,off-4);
    S=s;
    const m=s.p.find(p=>p.id===myId());
    if(m&&m.dev&&m.dev!==DEV){mine=null;if(!otherDev){otherDev=true;
      screen(`${head()}<p class="sub">你在另一部手机加入了。<br>You joined on another phone.</p><button class="big-btn" id="here">用这部手机 Use this phone</button>`);
      $('#here').onclick=()=>{otherDev=false;sendJoin();screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');};}return;}
    if(otherDev)return;
    mine=m||null;
    if(s.ph!==lastPh){phase(was,s.ph);lastPh=s.ph;}
    if(m)follow(m);
    events(s);screens();
  }
  function phase(was,ph){
    if(ph==='count'){reset();G.sfx.count();}
    if(ph==='play'&&was==='count')G.sfx.go();
    if(ph==='end'){reset();if(S.end&&S.end.o!=='stop'){const r=S.end.r.find(x=>x.id===myId());G.sfx[r&&r.rank===1?'win':'end']();}}
    if(ph==='lobby')reset();
    if(ph==='end'||ph==='lobby')SC?.clear();
  }

  /* ── My turn, step by step ──
     ask     — a question (mine.q) is shown; after an answer: checking
     wrong   — the answer was wrong: wait (mine.wait)
     chests  — a right answer: pick one of mine.box
     card    — the chest is open: what was inside (tap to go on)
     target  — a steal or swap card: choose whom
     The step is kept here; the snapshots only bring what the teacher's computer decided. */
  let step='ask',seenRs=-1,checking=false,ansAt=0,boxId=0,opened=null,sentPick=null,drawn='',lastQ=-1;
  function reset(){step='ask';checking=false;opened=null;sentPick=null;drawn='';seenRs=mine?mine.rs:-1;boxId=0;closeDef();}
  function follow(m){
    if(seenRs<0){seenRs=m.rs;}
    if(m.rs!==seenRs){seenRs=m.rs;checking=false;
      if(m.rk===1&&m.box){step='chests';boxId=m.box.id;opened=null;G.sfx.right();buzz(30);burst('答对了！','good');giantTick();}
      else if(m.rk===0){step='wrong';G.sfx.wrong();buzz([90,50,90]);}
      drawn='';}
    // a pick that hasn't reached the teacher's computer yet: send it again
    if(sentPick&&m.pk>=sentPick.b)sentPick=null;
    else if(sentPick&&now()-sentPick.at>2500){sentPick.at=now();send({k:'pick',...sentPick.m});}
  }
  function draw(force){
    if(!S||!mine||!['play','pause','count'].includes(S.ph))return;
    if(S.ph==='count'){play.innerHTML='';drawn='';return;}
    if(step==='wrong'&&gameNow()>=mine.wait-100){step='ask';drawn='';}
    const key=`${step}:${step==='ask'?mine.q+':'+(qs[mine.q]?1:0)+':'+checking:step==='chests'?boxId:step==='card'?opened?.i:step==='target'?targetKey():''}`;
    if(step==='wrong'){const ms=Math.max(0,mine.wait-gameNow()),left=Math.ceil(ms/1000),pc=Math.min(100,ms/G.C.WRONG*100);
      // the countdown is updated every tick (it used to stop at the first number)
      if(!force&&drawn.startsWith('wrong')){const el=$('#wLeft'),r=$('#wRing');if(el)el.textContent=left;if(r)r.style.setProperty('--p',pc.toFixed(1));return;}
      drawn=key;play.innerHTML=`<div class="panel wrong-panel"><div class="big-x">✕</div><h2>答错了</h2><p>等 <b id="wLeft">${left}</b> 秒再答下一题<br><small>这题等一下会再出现 · It will come back later</small></p><div class="wait-ring" id="wRing" style="--p:${pc.toFixed(1)}"><b>⏳</b></div></div>`;return;}
    if(!force&&key===drawn)return;
    drawn=key;
    if(step==='ask')return drawAsk();
    if(step==='chests')return drawChests();
    if(step==='card')return drawCard();
    if(step==='target')return drawTarget();
  }

  /* The question */
  function drawAsk(){
    const i=mine.q,q=qs[i];
    if(i<0){play.innerHTML=`<div class="panel"><p class="sub">没有题目了</p></div>`;return;}
    if(!q){play.innerHTML=`<div class="panel"><p class="sub dots">载入题目 Loading</p></div>`;if(now()-needAt>1500){needAt=now();send({k:'need',q:i});}return;}
    play.innerHTML=`<div class="qcard">${streakTag()}${questionHtml(q)}</div>`;
    wireQuestion(q,v=>{checking=true;ansAt=now();const m={k:'ans',q:i,v};if(sentPick)m.pick=sentPick.m;send(m);
      setTimeout(()=>{if(checking&&now()-ansAt>=2900&&step==='ask'){checking=false;drawn='';draw(true);toast('没收到，再按一次 Try again','bad');}},3000);},'#play');
    if(checking)play.querySelectorAll('.opt,#send,#fill').forEach(e=>e.disabled=true);
  }
  let needAt=0;
  const streakTag=()=>mine.streak>=2?`<div class="streak-tag">🔥 连对 ${mine.streak}${mine.streak+1>=C.STREAK.MORE&&mine.streak<C.STREAK.MORE?' · 再对 1 题多一个宝箱':''}${(mine.streak+1)%C.STREAK.CROWN===0?' · 下一题皇冠箱！':''}</div>`
    :mine.streak===1?'<div class="streak-tag soft">连对 1 · 连对 3 题多一个宝箱</div>':'';
  function questionHtml(q,cls=''){
    const letter=k=>'ABCDE'[k];
    const body=q.type==='fill'?`<div class="fill-row"><input class="fill" id="fill" autocomplete="off" autocapitalize="off" placeholder="写答案 Your answer"><button class="go" id="send">确定</button></div>`
      :`<div class="opts ${q.options.every(o=>String(o).length<=14)?'two':''}">${q.options.map((o,k)=>`<button class="opt c${k}" data-n="${k+1}"><span class="k">${letter(k)}</span><span>${esc(o)}</span></button>`).join('')}</div>${q.type==='multi'?'<button class="go wide" id="send" disabled>确定 Check</button>':''}`;
    return `<p class="q ${cls}">${esc(q.text)}</p>${q.img?`<img class="q-img" src="${esc(q.img)}" alt="">`:''}${q.type==='multi'?'<p class="hint">选出全部正确答案 Choose all correct answers</p>':''}${body}`;
  }
  function wireQuestion(q,submit,scope){
    const box=$(scope),lock=els=>{els.forEach(e=>e.classList.add('sent'));box.querySelectorAll('.opt,#send,#fill').forEach(e=>e.disabled=true);};
    if(q.type==='fill'){const inp=box.querySelector('#fill'),go=()=>{if(!inp.value.trim())return;lock([inp]);submit(inp.value);};box.querySelector('#send').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go();};}
    else if(q.type==='multi'){const s2=box.querySelector('#send'),opts=[...box.querySelectorAll('.opt')];
      opts.forEach(b=>b.onclick=()=>{b.classList.toggle('sel');s2.disabled=!opts.some(o=>o.classList.contains('sel'));});
      s2.onclick=()=>{const sel=opts.filter(o=>o.classList.contains('sel'));lock(sel);submit(sel.map(o=>Number(o.dataset.n)));};}
    else box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{lock([b]);submit([Number(b.dataset.n)]);});
  }

  /* The chests */
  function myBox(){return mine?.box&&mine.box.id===boxId?mine.box:(opened&&opened.box)||null;}
  function drawChests(){
    const b=myBox();if(!b){step='ask';drawn='';return draw(true);}
    const n=b.cards.length;
    play.innerHTML=`<div class="chest-pick">
      <h2 class="pick-title">选一个宝箱 <small>Pick a chest</small></h2>
      ${S.ev?.k==='gold'&&gameNow()>=S.ev.t0&&gameNow()<S.ev.t1?'<p class="gold-note">✨ 黄金时间：金币 ×2</p>':''}
      <div class="chests n${n}">${b.cards.map((c,i)=>{const K=A.KIND[c.t],peek=b.peek===i;
        return `<button class="chest-btn t-${c.t}${peek?' peeked':''}" data-i="${i}" data-quiet>${A.chest(c.t)}${c.t==='c'?`<b>${K.name}</b><small>${K.tip}</small>`:''}${peek?`<em class="peek-card">${cardLabel(c)}</em>`:''}</button>`;}).join('')}</div>
      ${b.peek>=0?'<p class="sub">🔍 放大镜：已经偷看了一个</p>':''}</div>`;
    play.querySelectorAll('.chest-btn').forEach(btn=>btn.onclick=()=>openChest(b,Number(btn.dataset.i),btn));
  }
  const richer=()=>S.p.filter(p=>p.id!==myId()&&(p.gold||0)>(mine.gold||0));
  const kindOf=c=>c.k==='swap'&&(G.noSwap(gameNow(),S.len)||!richer().length)?'steal':c.k;
  const cardLabel=c=>G.cardText({...c,k:kindOf(c)},false);
  function openChest(b,i,btn){
    if(opened)return;const c=b.cards[i];opened={box:b,i,c};
    play.querySelectorAll('.chest-btn').forEach(x=>{x.disabled=true;if(x!==btn)x.classList.add('dim');});
    btn.classList.add('shake');G.sfx.chest();buzz(20);
    setTimeout(()=>{btn.innerHTML=A.chest(c.t,true)+`<b>${A.KIND[c.t].name}</b>`;btn.classList.remove('shake');btn.classList.add('popped');},420);
    setTimeout(()=>{step='card';drawn='';draw(true);},900);
  }
  function drawCard(){
    const {c,box}=opened;if(!opened.k)opened.k=kindOf(c);const k=opened.k,g=mine.gold,u=S.u;
    const golden=S.ev?.k==='gold'&&gameNow()>=S.ev.t0&&gameNow()<S.ev.t1;
    const n=G.cardGain({...c,k},g,u,golden);
    const [zh,en]=A.CARD[k]||['',''];
    let big=k==='add'||k==='mul'?`+${fmt(n)}`:k==='lose'?(n?`−${fmt(-n)}`:'0'):'';
    const tip=k==='lose'?`手上的金币少了 ${Math.round(c.n*100)}%`:A.CARD_TIP[k];
    const good=n>0||['steal','swap','safe','trap','mag'].includes(k),bad=n<0;
    play.innerHTML=`<div class="card-reveal ${good?'good':bad?'bad':'meh'} k-${k}">
      <div class="rays"></div>${good?`<div class="card-burst">${A.fxPic('fx-burst')}</div>`:''}<div class="card-ico">${A.icon(k)}</div>
      <h2>${zh}${golden&&n>0?' <span class="x2">×2</span>':''}</h2><small class="en">${en}</small>
      ${big?`<p class="card-big">${big}</p>`:''}${tip?`<p class="card-tip">${tip}</p>`:''}
      <button class="big-btn" id="next">${k==='steal'||k==='swap'?'选人 Choose →':'下一题 Next →'}</button></div>`;
    if(n>0){G.sfx[c.t==='c'||k==='mul'?'big':'coin']();buzz(c.t==='c'?[40,30,80]:30);if(c.t==='c'||n>=u*10)confetti();}
    else if(n<0){G.sfx.lose();buzz([80,40,80]);}
    else if(k==='none')G.sfx.empty();
    else G.sfx.card();
    $('#next').onclick=()=>{
      if(k==='steal'||k==='swap'){step='target';drawn='';draw(true);return;}
      sendPick({b:box.id,i:opened.i});nextQ();};
    if(!(k==='steal'||k==='swap'))sendPick({b:box.id,i:opened.i});   // (sent at once: the gold counts even before "next")
  }
  function sendPick(m){if(sentPick&&sentPick.b===m.b)return;sentPick={b:m.b,m,at:now()};send({k:'pick',...m});}
  function nextQ(){step='ask';opened=null;drawn='';draw(true);}

  /* Choose whom to rob (or swap with): everyone, richest first. Hidden in the last 60 s. */
  const others=()=>S.p.filter(p=>p.id!==myId()).sort((a,b)=>b.score-a.score);
  function blockedWhy(p){const t=gameNow();if(p.def)return '被攻击中';if(p.shield>t)return '保护中';return '';}
  /* Whom to rob: no gold numbers and no ranking order — only a rough bag size (少 / 中 / 多, against the richest hand),
     in an order shuffled once per card. In the last 60 s even the bag is a "?". */
  const bagOf=p=>{const max=Math.max(0,...S.p.map(x=>x.gold||0));if(!max||!p.gold)return 0;const r=p.gold/max;return r>=0.6?2:r>=0.25?1:0;};
  const BAGS=[['少'],['中'],['多']];
  const mix=(id,salt)=>{let h=2166136261^salt;for(const ch of String(id))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;};
  const targets=()=>{const salt=(opened?.box?.id||0)*31+(opened?.i||0);return others().sort((a,b)=>mix(a.id,salt)-mix(b.id,salt));};
  function targetKey(){const hide=G.hidden(gameNow(),S.len);return (hide?'h':'')+(opened?.k||'')+targets().map(p=>p.id+(blockedWhy(p)?'x':'')+((p.gold||0)>(mine.gold||0)?'r':'')+(hide?'':bagOf(p)+(p.id===S.ld?'L':''))).join(',');}
  function drawTarget(){
    const {c,box}=opened,k=opened.k||kindOf(c),hide=G.hidden(gameNow(),S.len),list=k==='swap'?targets().filter(p=>(p.gold||0)>(mine.gold||0)):targets();
    if(k==='swap'&&!list.length){opened.k='steal';return drawTarget();}   // nobody richer any more: it turns into a steal
    const can=list.filter(p=>!blockedWhy(p));
    play.innerHTML=`<div class="target">
      <h2>${k==='swap'?'和谁交换金币？':'偷谁？'} <small>${k==='swap'?'Swap with':'Rob'}</small></h2>
      <p class="sub">${k==='swap'?'这些人手上的金币都比你多，选谁都赚（保险箱里的不换）':'偷他手上 20%，第一名 30%'}${hide?' · 最后 60 秒，全部是秘密 ❓':' · 只看得到大概的钱袋'}</p>
      <div class="tlist">${list.map((p,i)=>{const why=blockedWhy(p);
        return `<button class="trow ${why?'off':''} ${p.id===S.ld&&!hide?'lead':''}" data-id="${esc(p.id)}" ${why?'disabled':''}>
          ${A.badge(p.name,C.COLORS[p.col],34)}<span class="tn">${esc(p.name)}${p.id===S.ld&&!hide?`<em>${A.crown()} 悬赏 30%</em>`:''}</span>
          <span class="tg">${why?`<small>${why}</small>`:hide?'<b class="bag q">❓</b>':`<b class="bag b${bagOf(p)}">${A.bag(bagOf(p))}</b><small>${BAGS[bagOf(p)][0]}</small>`}</span></button>`;}).join('')||'<p class="sub">没有别人</p>'}</div>
      ${can.length?'':'<button class="big-btn ghosty" id="skip">没人可以偷，跳过</button>'}</div>`;
    play.querySelectorAll('.trow:not(.off)').forEach(b=>b.onclick=()=>{
      const to=b.dataset.id,p=S.p.find(x=>x.id===to);sendPick({b:box.id,i:opened.i,v:to,...(k==='steal'&&c.k==='swap'?{as:'steal'}:{})});
      G.sfx.sneak();toast(`${k==='swap'?'要和':'偷袭'} ${p?.name||''}${k==='swap'?' 交换…':'…'} 看他挡不挡得住`,'info');nextQ();});
    $('#skip')&&($('#skip').onclick=()=>{sendPick({b:box.id,i:opened.i,v:''});nextQ();});
  }

  /* ── Being attacked: a red screen with a little game (记密码 / 按顺序点 / 找不同 / 滑方向) ──
     The phone keeps its own clock from the moment the game shows up, and says at once whether it was won; the teacher's
     computer checks the answer with the same seed. */
  let defId=0,dg=null,dEnd=0,dDone=false,dSent=null,dDoneAt=0;
  function drawDef(){
    const d=mine?.def,box=$('#defBox');
    if(!d||S.ph!=='play'){closeDef();return;}
    if(defId===d.id){tickDef();if(dSent&&now()-dSent.at>1500){dSent.at=now();send(dSent.m);}return;}
    clearTimeout(closeDef.t);defId=d.id;dDone=false;dSent=null;
    const M=G.MINI[d.g];if(!M)return;
    dg={...G.miniGame(d.g,d.s,d.h),id:d.id};dEnd=now()+dg.T;
    const who=S.p.find(p=>p.id===d.by);
    // 2026-12-06: a pirate flag says who is coming, a burning fuse is the time, the little game sits on parchment
    const flag=A.opt?.('skull-flag'),parch=A.opt?.('parchment'),fuse=A.opt?.('fuse'),spark=A.opt?.('fuse-spark');
    box.innerHTML=`<div class="def-card">
      <div class="def-flag${flag?' pic':''}"${flag?` style="background-image:url('${flag}')"`:''}><span class="def-skull">${SKULL}</span>
        <div class="def-who"><b>${esc(who?.name||'有人')}</b><small>${d.k==='swap'?'要和你交换金币！':'要偷你的金币！'}</small></div></div>
      <div class="def-fuse"><span class="fuse-bomb">${BOMB}<em id="defN"></em></span>
        <span class="fuse-rope"><i id="defBar"${fuse?` style="background-image:url('${fuse}')"`:''}></i><b class="fuse-spark" id="defSpark">${spark?`<img src="${spark}" alt="">`:''}</b></span></div>
      <div class="mini parch mini-${d.g}${parch?' pic':''}"${parch?` style="background-image:url('${parch}')"`:''}>
        <div class="mini-title"><span class="mini-ico">${MINI_ICO[d.g]()}</span><b>${M.zh}</b><small>${M.en}</small>${d.h?'<i class="hard">👑 第一名 难一点</i>':''}</div>
        <div class="mini-body" id="mini"></div></div></div>`;
    box.classList.remove('hidden');G.sfx.alarm();buzz([200,80,200,80,200]);
    MINI_DRAW[d.g](dg,$('#mini'));tickDef();
  }
  function tickDef(){
    if(!dg||dDone)return;const left=Math.max(0,dEnd-now());
    const pc=left/dg.T*100,bar=$('#defBar'),sp=$('#defSpark');if(bar)bar.style.width=pc+'%';if(sp)sp.style.left=pc+'%';
    $('#defBox')?.classList.toggle('late',left<1200);
    const n=$('#defN');if(n)n.textContent=Math.ceil(left/1000);
    if(left<=0)endMini(null,false,'时间到！');
  }
  setInterval(()=>{if(dg&&!dDone)tickDef();},100);
  // the game is over on this phone: tell the teacher's computer (again until the attack is settled)
  function endMini(v,ok,why){
    if(dDone||!dg)return;dDone=true;dDoneAt=now();
    const m={k:'def',d:dg.id,v};dSent={m,at:now()};send(m);
    const el=$('#mini');if(el)el.insertAdjacentHTML('beforeend',`<div class="mini-done ${ok?'ok':'no'}"><span class="md-ico">${ok?A.shield():'💥'}</span><b>${ok?'挡住了！':'没挡住…'}</b>${why?`<small>${why}</small>`:''}</div>`);
    $('#defBox')?.classList.add(ok?'won':'lost');
    if(ok){G.sfx.right();buzz(30);}else{G.sfx.wrong();buzz([90,50,90]);}
  }
  const ARROW=['↑','→','↓','←'];
  const SKULL='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 50l48-36M8 14l48 36" stroke="#f3e6c8" stroke-width="7" stroke-linecap="round"/><circle cx="8" cy="50" r="5" fill="#f3e6c8"/><circle cx="56" cy="14" r="5" fill="#f3e6c8"/><circle cx="8" cy="14" r="5" fill="#f3e6c8"/><circle cx="56" cy="50" r="5" fill="#f3e6c8"/><path d="M32 8c-12 0-20 8-20 19 0 6 3 10 7 12v7h26v-7c4-2 7-6 7-12 0-11-8-19-20-19z" fill="#fff8e6" stroke="#1d1209" stroke-width="2.5"/><circle cx="24.5" cy="28" r="5.5" fill="#1d1209"/><circle cx="39.5" cy="28" r="5.5" fill="#1d1209"/><path d="M32 33l-3 6h6z" fill="#1d1209"/><path d="M25 46v-5M30 46v-5M35 46v-5M40 46v-5" stroke="#1d1209" stroke-width="2"/></svg>';
  const BOMB='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="22" cy="28" r="17" fill="#2a2a33" stroke="#0d0d12" stroke-width="2"/><circle cx="16" cy="22" r="5" fill="#fff" opacity=".25"/><rect x="28" y="6" width="9" height="9" rx="2" transform="rotate(35 32 10)" fill="#55505e" stroke="#0d0d12" stroke-width="2"/></svg>';
  // the little picture in each game's title
  const MINI_ICO={
    code:()=>{const u=A.opt?.('vault-dial');return u?`<img src="${u}" alt="">`:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#b9c2cc" stroke="#4a5360" stroke-width="3"/><circle cx="24" cy="24" r="12" fill="#e4e9ee" stroke="#4a5360" stroke-width="2.5"/>'+Array.from({length:12},(_,i)=>`<path d="M24 5v4" stroke="#4a5360" stroke-width="2" transform="rotate(${i*30} 24 24)"/>`).join('')+'<path d="M24 24l6-6" stroke="#c4142a" stroke-width="3" stroke-linecap="round"/></svg>';},
    order:()=>A.coin(34),
    odd:()=>miniChest(30),
    swipe:()=>{const u=A.opt?.('compass');return u?`<img src="${u}" alt="">`:COMPASS;}};
  const COMPASS='<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#f3e2b4" stroke="#8a5a12" stroke-width="3"/><path d="M24 5l4 19-4 19-4-19z" fill="#c4142a"/><path d="M5 24l19-4 19 4-19 4z" fill="#3b230f"/><circle cx="24" cy="24" r="3" fill="#ffd76a" stroke="#8a5a12"/></svg>';
  const miniChest=(h,dl=0)=>`<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M5 22Q5 6 30 6Q55 6 55 22Z" fill="hsl(${h},70%,${42+dl}%)"/><rect x="5" y="20" width="50" height="26" rx="5" fill="hsl(${h},70%,${55+dl}%)"/><rect x="5" y="20" width="50" height="5" fill="rgba(0,0,0,.18)"/><rect x="25" y="19" width="10" height="13" rx="2" fill="#ffd76a" stroke="#8a5a12" stroke-width="1.5"/></svg>`;
  const MINI_DRAW={
    code(m,el){
      el.innerHTML=`<p class="mini-tip">记住这个密码！</p><div class="code-show">${m.ans.map(x=>`<b>${x}</b>`).join('')}</div>`;
      setTimeout(()=>{if(dg!==m||dDone)return;const typed=[];
        el.innerHTML=`<p class="mini-tip">把密码打回去</p><div class="code-slots">${m.ans.map((_,j)=>`<i data-j="${j}"></i>`).join('')}</div>
          <div class="keypad">${[1,2,3,4,5,6,7,8,9,'⌫',0].map(k=>`<button class="key${k==='⌫'?' del':''}" data-k="${k}">${k}</button>`).join('')}</div>`;
        const show=()=>el.querySelectorAll('.code-slots i').forEach((s,j)=>{s.textContent=typed[j]??'';s.classList.toggle('on',j<typed.length);});
        el.querySelectorAll('.key').forEach(b=>b.onclick=()=>{if(dDone)return;const k=b.dataset.k;
          if(k==='⌫'){typed.pop();show();return;}
          typed.push(Number(k));show();
          if(typed.length===m.ans.length){const ok=typed.every((x,j)=>x===m.ans[j]);endMini(typed,ok,ok?'':`密码是 ${m.ans.join('')}`);}});
      },m.show);
    },
    order(m,el){let next=1;const tapped=[];
      const at=new Map(m.cells.map((c,j)=>[c,j+1]));
      el.innerHTML=`<p class="mini-tip">照 1 → ${m.ans.length} 的顺序点金币</p><div class="coin-grid" style="--cols:${m.cols}">${Array.from({length:m.cols*m.rows},(_,c)=>at.has(c)?`<button class="mcoin" data-n="${at.get(c)}">${A.coin(64)}<b>${at.get(c)}</b></button>`:'<span></span>').join('')}</div>`;
      el.querySelectorAll('.mcoin').forEach(b=>b.onclick=()=>{if(dDone)return;const n=Number(b.dataset.n);tapped.push(n);
        if(n!==next){b.classList.add('bad');endMini(tapped,false,`要先点 ${next}`);return;}
        b.classList.add('got');b.disabled=true;next++;if(next>m.ans.length)endMini(tapped,true);});
    },
    odd(m,el){const cols=Math.round(Math.sqrt(m.n));
      el.innerHTML=`<p class="mini-tip">哪一个宝箱颜色不一样？</p><div class="odd-grid" style="--cols:${cols}">${Array.from({length:m.n},(_,j)=>`<button class="ochest" data-j="${j}" data-quiet>${(j===m.odd?miniChest(m.hue+m.d,m.l||0):miniChest(m.hue))}</button>`).join('')}</div>`;
      el.querySelectorAll('.ochest').forEach(b=>b.onclick=()=>{if(dDone)return;const j=Number(b.dataset.j),ok=j===m.odd;
        b.classList.add(ok?'got':'bad');if(!ok)el.querySelector(`.ochest[data-j="${m.odd}"]`)?.classList.add('was');endMini(j,ok,ok?'':'是发亮的那个');});
    },
    swipe(m,el){let i=0;const done=[];
      el.innerHTML=`<p class="mini-tip">照箭头滑 ${m.ans.length} 下</p><div class="arrows">${m.ans.map((a,j)=>`<b data-j="${j}">${ARROW[a]}</b>`).join('')}</div><div class="swipe-pad" id="pad">${A.opt?.('compass')?`<img class="pad-rose" src="${A.opt('compass')}" alt="">`:COMPASS.replace('<svg','<svg class="pad-rose"')}<span>在这里滑 Swipe here</span></div>`;
      const mark=()=>el.querySelectorAll('.arrows b').forEach((b,j)=>{b.classList.toggle('now',j===i);b.classList.toggle('got',j<i);});mark();
      const go=a=>{if(dDone)return;done.push(a);
        if(a!==m.ans[i]){el.querySelector(`.arrows b[data-j="${i}"]`)?.classList.add('bad');endMini(done,false,`要滑 ${ARROW[m.ans[i]]}`);return;}
        i++;G.sfx.tap();buzz(10);mark();if(i>=m.ans.length)endMini(done,true);};
      const pad=$('#pad');let sx=0,sy=0,on=false;
      pad.onpointerdown=e=>{on=true;sx=e.clientX;sy=e.clientY;try{pad.setPointerCapture(e.pointerId);}catch{}};
      const up=e=>{if(!on)return;on=false;let dx=e.clientX-sx,dy=e.clientY-sy;
        if(Math.hypot(dx,dy)<28)return;go(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0));};
      pad.onpointerup=up;pad.onpointercancel=()=>{on=false;};
      const key=e=>{if(!dg||dg!==m||dDone){removeEventListener('keydown',key);return;}const a={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[e.key];if(a!=null){e.preventDefault();go(a);}};
      addEventListener('keydown',key);
    }
  };
  function closeDef(){if(!defId)return;
    // the result stays a moment (to see the right code / the odd chest), then the screen goes back
    const wait=dDone?1300-(now()-dDoneAt):0;if(wait>0){clearTimeout(closeDef.t);closeDef.t=setTimeout(closeDef,wait);return;}
    defId=0;dg=null;dSent=null;$('#defBox').classList.add('hidden');$('#defBox').innerHTML='';}

  /* ── What happened (from the teacher's computer) ── */
  let lastFx=-1;
  const nameOf=id=>S?.p.find(p=>p.id===id)?.name||'?';
  const EVN={gold:['✨ 黄金时间','所有宝箱金币 ×2'],giant:['🏴‍☠️ 巨型宝箱','全班一起答对就打开，大家分宝藏'],tax:['🐙 章鱼来袭','你被 3 根触手缠住！答对一题砍断一根']};
  function events(s){
    const top=s.fx.reduce((a,f)=>Math.max(a,f.id),0);if(lastFx<0){lastFx=top;return;}
    const me_=myId();
    for(const f of s.fx){if(f.id<=lastFx)continue;const w=String(f.w).split('|');
      if(f.k==='steal'){const [vid,n,bo]=w;
        if(f.by===me_){G.sfx.steal();buzz([60,30,120]);burst(`偷到 +${fmt(n)}${bo==='1'?' 👑':''}`,'good','fx-steal');}
        else if(vid===me_){closeDef();G.sfx.stolen();buzz([150,60,150]);burst(`被偷 −${fmt(n)}`,'bad big');SC?.coinsFly([$('#hGold')],[],12);toast(`${nameOf(f.by)} 偷走你 ${fmt(n)} 金币！30 秒内可以报仇`,'bad');}}
      else if(f.k==='swap'){const [vid]=w;
        if(f.by===me_){G.sfx.swap();burst('交换成功！','good');}
        else if(vid===me_){closeDef();G.sfx.stolen();buzz([150,60,150]);toast(`${nameOf(f.by)} 和你交换了金币！`,'bad');}}
      else if(f.k==='block'){const [aid]=w;
        if(f.by===me_){closeDef();G.sfx.block();buzz([40,30,40]);}
        else if(aid===me_){G.sfx.empty();toast(`${nameOf(f.by)} 挡住了你的偷袭！`,'bad');}}
      else if(f.k==='trapped'){const [aid,n]=w;
        if(f.by===me_){G.sfx.trap();burst(`陷阱抓到 ${nameOf(aid)} +${fmt(n)}`,'good','fx-trap');}
        else if(aid===me_){G.sfx.trap();buzz([150,60,150]);toast(`中了 ${nameOf(f.by)} 的陷阱！被反偷 ${fmt(n)}`,'bad');}}
      else if(f.k==='revenge'){const [tid,n]=w;
        if(f.by===me_){G.sfx.revenge();burst(`报仇成功 +${fmt(n)}`,'good','fx-revenge');}
        else if(tid===me_){G.sfx.stolen();buzz([150,60,150]);toast(`${nameOf(f.by)} 报仇！拿回 ${fmt(n)} 金币`,'bad');}}
      else if(f.k==='miss'&&f.by===me_)toast('那个人现在偷不到（保护中），机会没了','bad');
      else if(f.k==='safe'&&f.by===me_)toast(`锁进保险箱 ${fmt(f.w)} 🔒`,'good');
      else if(f.k==='ev'){const E=EVN[f.w];if(E){G.sfx.event();evSign(f.w);}
        if(f.w==='tax'){SC?.krakenIn();buzz([200,80,200]);}else if(f.w==='giant')SC?.giantRise();}
      else if(f.k==='giant'){const mineS=String(w[1]||'').split(';').map(x=>/^(.*)~(\d+)~(\d+)$/.exec(x)).find(x=>x&&x[1]===me_);
        giantShow(true,mineS?{n:Number(mineS[2]),gold:Number(mineS[3])}:null,Number(f.by)||0);}
      else if(f.k==='giantfail')giantShow(false,null,0,Math.max(0,Number(w[1])-Number(w[0])));
      else if(f.k==='chop'){const [left,add,got,n]=w;SC?.krakenChop(1-Number(got)/Math.max(1,Number(n)));
        const by=w[4];
        if(f.by===me_){G.sfx.chop();buzz([30,20,60]);burst(by?`${nameOf(by)} 帮你砍断一根！`:Number(left)?`砍断一根！+${fmt(add)}`:'自由了！继续答对就能帮大家砍','good');}
        else if(by===me_){G.sfx.chop();buzz(30);toast(`你帮 ${nameOf(f.by)} 砍断一根触手！`,'good');}}
      else if(f.k==='kraken'){const [a,b,eaten,free]=w;
        if(f.by==='win'){G.sfx.krwin();buzz([80,40,80,40,200]);SC?.krakenBeaten();burst(`打败章鱼！+${fmt(a)}`,'good big');}
        else{const ate=String(eaten||'').split(';').map(x=>x.split('~')).find(x=>x[0]===me_),fr=String(free||'').split(';').includes(me_);
          const gold=$('.h-gold'),sky={getBoundingClientRect:()=>({left:innerWidth/2-20,top:innerHeight+30,width:40,height:10})};
          if(ate){G.sfx.kreat();buzz([300,80,300]);SC?.krakenGrab({rows:gold?[gold]:[],to:[sky]});burst(`章鱼吃掉 ${fmt(ate[2])} 金币`,'bad big');}
          else if(fr&&Number(b)>0){G.sfx.coin();SC?.krakenGrab({rows:[],from:sky,to:gold?[gold]:[]});burst(`砍光触手！分到 +${fmt(b)}`,'good');}
          else SC?.krakenGrab({});}}
      else if(f.k==='hide'){G.sfx.hide();toast('最后 60 秒：全部是秘密 ❓','info');}
      else if(f.k==='noswap')toast('最后 30 秒：不能再交换','info');}
    lastFx=top;
  }

  /* ── The game screen ── */
  function screens(){
    if(!S||!mine){if(S&&S.ph!=='lobby'&&!mine&&up)screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');else if(S&&S.ph==='lobby'&&!mine&&up)screen(`${head()}<p class="sub dots">正在加入 Joining</p>`,'joining');return;}
    if(S.ph==='lobby')return lobby();
    if(S.ph==='end')return endScreen();
    setPlaying(true);
    $('#pause').classList.toggle('hidden',S.ph!=='pause');
    hud();draw();drawDef();drawRev();evBar();
    const c=$('#count');
    if(S.ph==='count'){c.classList.remove('hidden');const n=Math.max(1,Math.ceil(S.cd/1000));if(c.textContent!==String(n)){c.textContent=n;c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump');}}
    else c.classList.add('hidden');
  }
  function lobby(){
    const n=S.p.length;
    screen(`${head()}<div class="lobby-me">${A.badge(me.name,C.COLORS[mine.col],64)}<b>${esc(me.name)}</b></div>
      <p class="sub"><i class="dot-live"></i>等老师开始 · ${n} 个海盗</p>
      <div class="howto"><div>${A.chest('w')}<span>答对题目<br>开宝箱</span></div><div>${A.icon('steal')}<span>偷别人<br>交换金币</span></div><div>${A.icon('safe')}<span>被偷时<br>玩小游戏挡住</span></div><div>${A.coin(40)}<span>时间到<br>金币最多赢</span></div></div>
      <p class="again"><button class="ghost" id="leave">换人 Not me</button></p>`,'lobby:'+n+':'+mine.col);
    const l=$('#leave');if(l)l.onclick=()=>{send({k:'bye'});store(ME,null);location.reload();};
  }
  let hudGold=null,goldAnim=0;
  const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
  function hud(){
    const t=gameNow(),left=G.lenMs(S.len)-t,hide=G.hidden(t,S.len);
    $('#hCoin').innerHTML||($('#hCoin').innerHTML=A.coin(26));
    // the gold counts up/down to the new number
    if(hudGold==null)hudGold=mine.gold;
    if(Math.round(hudGold)!==mine.gold&&!goldAnim){const from=hudGold,to=mine.gold,t0=now();$('#hGold').classList.toggle('up',to>from);$('#hGold').classList.toggle('down',to<from);
      const tick=()=>{const k=Math.min(1,(now()-t0)/600);hudGold=from+(to-from)*(1-Math.pow(1-k,3));$('#hGold').textContent=fmt(hudGold);if(k<1)goldAnim=requestAnimationFrame(tick);else{goldAnim=0;$('#hGold').classList.remove('up','down');}};
      goldAnim=requestAnimationFrame(tick);}
    else if(!goldAnim)$('#hGold').textContent=fmt(mine.gold);
    const sf=$('#hSafe');sf.classList.toggle('hidden',!mine.safe);sf.textContent=`🔒 ${fmt(mine.safe)}`;
    const ck=$('#hClock');ck.textContent=mmss(S.ph==='count'?G.lenMs(S.len):left);ck.classList.toggle('hot',S.ph==='play'&&left<=C.HIDE);
    const list=S.p.slice().sort((a,b)=>b.score-a.score),rank=list.findIndex(p=>p.id===myId())+1;
    $('#hRank').textContent=hide?'名次是秘密 ❓':`第 ${rank} 名 / ${list.length}${S.ld===myId()?' 👑':''}`;
    const items=(mine.trap?'<i title="陷阱">🪤</i>':'')+(mine.mag?'<i title="放大镜">🔍</i>':'')+(mine.streak>=2?`<i class="fire">🔥${mine.streak}</i>`:'');
    {const hi=$('#hItems');if(hi._h!==items){hi._h=items;hi.innerHTML=items;}}
  }
  function drawRev(){
    const r=mine.rev,b=$('#revBtn'),t=gameNow();
    if(!r||t>r.t1||S.ph!=='play'){b.classList.add('hidden');return;}
    b.classList.remove('hidden');const left=Math.ceil((r.t1-t)/1000),txt=`<b>报仇！</b><span>偷回 ${fmt(r.n*C.REV.X)} · ${esc(nameOf(r.by))}</span><em>${left}</em>`;
    if(b.dataset.h!==txt){b.dataset.h=txt;b.innerHTML=txt;}
    b.onclick=()=>{send({k:'rev'});b.classList.add('hidden');G.sfx.revenge();};
  }
  /* An event coming: a wooden sign drops in on its ropes, swings, says what and when, then goes back up (2026-12-06:
     instead of a bar and a box saying the same thing twice) */
  let signEl=null;
  function evSign(k){const E=EVN[k];if(!E)return;signEl?.remove();const wood=A.opt?.('wood-sign');
    const el=document.createElement('div');el.className='ev-sign phone-sign ev-'+k+(wood?' pic':'');if(wood)el.style.backgroundImage=`url('${wood}')`;
    el.innerHTML=`<span class="sg-art">${A.evIcon(k)}</span><div><b>${E[0].replace(/^\S+\s/,'')}</b><small>${E[1]}</small><em>3 秒后开始</em></div>`;
    $('#game').appendChild(el);signEl=el;buzz([60,40,60]);
    setTimeout(()=>el.classList.add('up'),3100);setTimeout(()=>{el.remove();if(signEl===el)signEl=null;},3800);}
  function evBar(){
    const e=S.ev,el=$('#evBar'),t=gameNow();let h='';
    SC?.gold(!!(e&&e.k==='gold'&&t>=e.t0&&t<e.t1&&S.ph==='play'));SC?.fog(S.ph==='play'&&G.hidden(t,S.len));
    if(e&&S.ph==='play'){const E0=EVN[e.k]||['',''],E=[A.evIcon(e.k)+'<b>'+E0[0].replace(/^\S+\s/,'')+'</b>',E0[1]];
      if(t<e.t0){h=`${E[0]} ${Math.ceil((e.t0-t)/1000)} 秒后开始`;if(signEl){const n=signEl.querySelector('em');if(n)n.textContent=`${Math.ceil((e.t0-t)/1000)} 秒后开始`;h='';}}
      else if(e.k==='gold')h=`${E[0]} 金币 ×2 · ${Math.max(0,Math.ceil((e.t1-t)/1000))}`;
      else if(e.k==='giant')h=e.done?`${E[0]} ${e.got>=e.n?'打开了！':'沉下去了'}`:`${E[0]} 全班答对 ${e.got}/${e.n}<span class="ev-prog"><i style="width:${Math.min(100,e.got/e.n*100)}%"></i></span>${Math.max(0,Math.ceil((e.t1-t)/1000))}`;
      else if(e.k==='tax')h=e.done?`${E[0]}`:`${E[0]} 触手 ${e.n-e.got}/${e.n}<span class="ev-prog kr"><i style="width:${Math.min(100,(e.n-e.got)/Math.max(1,e.n)*100)}%"></i></span>${Math.max(0,Math.ceil((e.t1-t)/1000))}`;
      el.className='ev-bar ev-'+e.k;}
    // 章鱼来袭: the arms still holding me wrap my question card, and it shakes (harder with more arms)
    const fight=!!(e&&e.k==='tax'&&!e.done&&S.ph==='play'&&t>=e.t0),held=fight?(mine?.grip||0):0;
    PA?.battle?.(!!(e&&e.k==='tax'&&!e.done&&S.ph==='play'));
    document.body.classList.toggle('kr-held',held>0);document.body.dataset.grip=String(held);
    if(fight)SC?.krakenHold(held,$('.qcard')||$('#play'));
    if(!h&&S.ph==='play'&&G.hidden(t,S.len))h=G.noSwap(t,S.len)?'<b>最后 30 秒</b> 不能交换 · 全部是秘密 ❓':'<b>最后 60 秒</b> 全部是秘密 ❓';
    if(el._h!==h){el._h=h;el.innerHTML=h;}el.classList.toggle('hidden',!h);
  }
  setInterval(()=>{if(S&&mine&&document.body.classList.contains('playing')&&S.ph==='play'){hud();draw();drawDef();drawRev();evBar();}},250);

  /* ── The end ── */
  function endScreen(){
    const e=S.end;if(!e){screen(`${head()}<p class="sub dots">结算中</p>`,'endwait');return;}
    const r=e.r.find(x=>x.id===myId());if(!r)return;
    const n=e.r.length,top=r.rank<=3,pct=r.firstN?Math.round(r.firstOk/r.firstN*100):0;
    screen(`<div class="end ${top?'win':''}">${A.chest(r.rank===1?'c':'g',true)}
      <p class="end-rank">${e.o==='stop'?'游戏结束':r.rank===1?'你是海盗王！':`第 ${r.rank} 名`}<small>/ ${n}</small></p>
      <p class="end-gold">${A.coin(30)}${fmt(r.score)}${r.safe?`<small>（保险箱 ${fmt(r.safe)}）</small>`:''}</p>
      <div class="end-stats"><div><b>${r.firstOk}/${r.firstN}</b><small>第一次就答对</small></div><div><b>${r.right}</b><small>一共答对</small></div>
        <div><b>${fmt(r.stole)}</b><small>偷到</small></div><div><b>${r.blocks}</b><small>挡住</small></div><div><b>${r.best}</b><small>最长连对</small></div><div><b>${pct}%</b><small>第一次答对率</small></div></div>
      <p class="sub">等老师开下一局 Waiting for the next game</p></div>`,'end:'+r.rank+':'+r.score);
    if(top&&e.o!=='stop')confetti(ui);
  }

  /* ── Little effects ── */
  function toast(text,kind=''){const el=document.createElement('div');el.className='toast '+kind;el.textContent=text;$('#toasts').appendChild(el);
    setTimeout(()=>el.classList.add('out'),3200);setTimeout(()=>el.remove(),3700);while($('#toasts').children.length>3)$('#toasts').firstChild.remove();}
  /* ── 巨型宝箱: every right answer while it is on says "+1"; the opening fills the screen with each one's own share ── */
  let gHelp=0,gKey='';
  function giantTick(){const e=S?.ev,t=gameNow();if(!e||e.k!=='giant'||e.done||t<e.t0||t>=e.t1)return;
    const key=e.k+e.t0;if(key!==gKey){gKey=key;gHelp=0;}gHelp++;
    const el=document.createElement('div');el.className='ghelp';el.innerHTML=`${A.chest('c')}<span><b>+1 巨型宝箱</b><small>你帮了 ${gHelp} 题，打开就有份</small></span>`;
    $('#game').appendChild(el);setTimeout(()=>el.remove(),1900);
    const bar=$('#evBar');bar.classList.remove('bump');void bar.offsetWidth;bar.classList.add('bump');}
  function giantShow(ok,share,helpers,short){
    $('#gwin')?.remove();const el=document.createElement('div');el.id='gwin';el.className='gwin '+(ok?'ok':'no');
    el.innerHTML=ok?`<div class="gw-card"><div class="gw-chest"><span class="gw-burst">${A.fxPic('fx-burst')}</span>${A.chest('c',true)}</div><h2>🏴‍☠️ 巨型宝箱打开了！</h2>
        ${share?`<p class="gw-me">你帮了 <b>${share.n}</b> 题</p><p class="gw-gold">${A.coin(34)}+${fmt(share.gold)}</p>`:'<p class="gw-me">你这次没有答对……<br><b>下次答对就有份！</b></p>'}
        <small>${helpers} 个人一起打开 · 点一下继续</small></div>`
      :`<div class="gw-card"><div class="gw-chest sink">${A.chest('c')}</div><h2>巨型宝箱沉下去了……</h2><p class="gw-me">${short?`只差 <b>${short}</b> 题！`:'差一点！'}</p><small>点一下继续</small></div>`;
    $('#game').appendChild(el);el.onclick=()=>el.remove();setTimeout(()=>el.remove(),ok?4200:2600);
    if(ok){G.sfx.big();if(share){G.sfx.coin?.();buzz([80,40,80,40,200]);}confetti();coinRain(el);}else{G.sfx.lose?.();buzz(120);}}
  function coinRain(where){const box=document.createElement('div');box.className='coinrain';
    box.innerHTML=Array.from({length:22},()=>`<i style="left:${Math.random()*96}%;animation-delay:${(Math.random()*0.9).toFixed(2)}s;animation-duration:${(1.3+Math.random()*0.9).toFixed(2)}s">${A.coin(26)}</i>`).join('');
    where.appendChild(box);}
  function burst(text,kind,fx){const el=document.createElement('div');el.className='burst '+kind;el.innerHTML=(fx?A.fxPic(fx):'')+`<span>${esc(text)}</span>`;$('#game').appendChild(el);setTimeout(()=>el.remove(),1300);}
  function confetti(where=$('#game')){const box=document.createElement('div');box.className='confetti';
    box.innerHTML=Array.from({length:36},(_,i)=>`<i style="left:${Math.random()*100}%;background:${C.COLORS[i%C.COLORS.length]};animation-delay:${Math.random()*0.4}s;animation-duration:${1.4+Math.random()}s"></i>`).join('');
    where.appendChild(box);setTimeout(()=>box.remove(),2600);}
  const showMute=()=>{$('#mute').innerHTML=PA?.mode==='off'
    ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
    :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';};
  $('#mute').onclick=()=>{if(!PA)return;PA.unlock();PA.mode=PA.mode==='off'?'on':'off';showMute();};showMute();

  if(local)window.__phone={get S(){return S;},get mine(){return mine;},get step(){return step;},send};
  const ver=G.freshen(()=>!!up);if(ver)$('#ver').textContent=ver;
  findRooms();
})();
