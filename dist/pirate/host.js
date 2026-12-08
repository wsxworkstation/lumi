/* 海盗金库 — the teacher's console. This computer is the referee: it runs the game, keeps the answers (phones never
   get them), rolls every chest and decides every attack, and sends snapshots to the phones. The big screen: the gold
   ranking moving, a live feed of who robbed whom, the attacks in progress, the events, and at the end a reveal one by
   one (the last minute is hidden) before the podium. */
(()=>{
  'use strict';
  const G=window.PirateGame,A=window.PirateArt,C=G.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?G.createLocalNet(Number(qp.get('lag'))||0):G.createNet(window.STUDYLOG_CLOUD||{});
  const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>Math.round(n).toLocaleString('en-US');
  const HID=(()=>{let h='';try{h=sessionStorage.getItem('lumi-pirate-hid')||'';}catch{}if(!/^[a-z0-9]{8}$/.test(h)){h=(Math.random().toString(36)+'00000000').slice(2,10);try{sessionStorage.setItem('lumi-pirate-hid',h);}catch{}}return h;})();
  const VER=document.querySelector('meta[name="pirate-version"]')?.content||'';
  G.pressFeedback();
  const PA=window.PirateAudio;let musicVol=0.4;
  const SC=window.PirateScenes;   // the events' big moments
  SC?.setup({phone:false,parent:document.getElementById('stage'),sfx:k=>G.sfx[k]()});
  try{const v=localStorage.getItem('lumi-pirate-music-vol');if(v!==null&&Number(v)>=0&&Number(v)<=1)musicVol=Number(v);}catch{}
  PA?.setup({key:'lumi-pirate-host-sound',music:musicVol});
  const game=G.createGame({check:(q,v)=>window.LumiQuiz.check(q,v)});
  try{const m=Number(localStorage.getItem('lumi-pirate-len'));if(C.MINUTES.includes(m))game.len=m;}catch{}
  const joinUrl=/^https?:$/.test(location.protocol)?new URL('./',location.href).href:'https://wsxworkstation.github.io/lumi/pirate/';
  $('#url').textContent=joinUrl.replace(/^https?:\/\//,'')+(local?'?local':'');
  {const lg=A.logo();$('#logoChest').innerHTML=lg||A.chest('g',true);if(lg)$('#logoChest').parentNode.classList.add('has-logo');}
  const colorOf=p=>C.COLORS[p?.col]||'#fff';

  /* ── The room ── */
  let code='',down='',up='',pack=[],botN=0,sent=0,recv=0,rateAt=performance.now(),lastSnap=0,dirty=false,lastAnnounce=0,lastPh='lobby';
  let upRate=0,upN=0,upAt=performance.now();
  const needAt=new Map();
  const phones=()=>{let n=0;for(const p of game.players.values())if(!p.bot&&!p.away)n++;return n;};
  const push=(event,payload)=>{if(code&&net.push(down,event,payload))sent+=1+phones();};
  function openCode(c){
    if(code){net.leave(down);net.leave(up);}
    code=c;down=`pirate-${c}`;up=`pirate-${c}-u`;lastAnnounce=0;
    net.join(down,()=>{});net.join(up,onUp);
    try{sessionStorage.setItem('lumi-pirate-code',c);}catch{}
    $('#code').textContent=c;drawPlayers();
  }
  function onUp(ev,m){
    if(ev!=='u'||!m||!m.id)return;recv++;upN++;
    if(m.to&&m.to!==HID)return;
    if(m.k==='need'){const i=Number(m.q),at=needAt.get(i)||0;if(pack[i]&&performance.now()-at>800){needAt.set(i,performance.now());push('q',{items:[[i,pack[i]]],hid:HID});}return;}
    const before=game.players.size,p=game.input(m);
    if(p&&m.k!=='hi')dirty=true;
    if(game.ph==='lobby'&&(game.players.size!==before||m.k==='bye'||m.k==='join'))drawPlayers();
  }
  const others=new Map();
  const inUse=()=>new Set([...[...others].filter(([,o])=>Date.now()-o.at<6000&&o.ph!=='closed').map(([c])=>c),code].filter(Boolean));
  net.join('pirate-lobby',(ev,p)=>{
    if(ev!=='room'||!p?.room||p.hid===HID)return;const c=String(p.room);others.set(c,{ph:p.ph,at:Date.now()});
    if(c===code&&p.ph!=='closed'&&p.hid&&p.hid<HID&&!game.players.size&&game.ph==='lobby')openCode(G.pickRoom(inUse()));
  });
  setInterval(()=>{$('#netWarn').classList.toggle('hidden',net.downFor()<4000);},1000);
  addEventListener('beforeunload',()=>{if(code){net.push(down,'closed',{hid:HID});net.push('pirate-lobby','room',{room:code,n:0,ph:'closed',hid:HID});}});

  /* ── Questions ── */
  const DEMO=[
    {text:'3 × 7 = ?',type:'mc',options:['21','24','18','27'],answer:[1]},
    {text:'水的化学式是？ Chemical formula of water?',type:'mc',options:['CO₂','H₂O','O₂','NaCl'],answer:[2]},
    {text:'太阳是一颗恒星。The Sun is a star.',type:'mc',options:['对 True','错 False'],answer:[1]},
    {text:'哪些是质数？ Which are prime numbers?',type:'multi',options:['2','9','11','15'],answer:[1,3]},
    {text:'12 ÷ 4 = ?',type:'fill',options:[],answer:[],accept:['3']},
    {text:'植物进行光合作用需要什么气体？ Which gas do plants take in for photosynthesis?',type:'mc',options:['氧气 Oxygen','二氧化碳 Carbon dioxide','氮气 Nitrogen','氢气 Hydrogen'],answer:[2]},
    {text:'(-3) + 8 = ?',type:'mc',options:['5','-5','11','-11'],answer:[1]},
    {text:'一个三角形的内角和是多少度？ Sum of angles in a triangle?',type:'mc',options:['90°','180°','270°','360°'],answer:[2]},
    {text:'声音在真空中可以传播。Sound can travel in a vacuum.',type:'mc',options:['对 True','错 False'],answer:[2]},
    {text:'2x = 10，x = ?',type:'fill',options:[],answer:[],accept:['5']},
    {text:'1 kg = ? g',type:'mc',options:['10','100','1000','10000'],answer:[3]},
    {text:'哪一个是哺乳动物？ Which is a mammal?',type:'mc',options:['鲨鱼 Shark','鲸鱼 Whale','青蛙 Frog','企鹅 Penguin'],answer:[2]},
    {text:'3x + 4 = 19，x = ?',type:'fill',options:[],answer:[],accept:['5']},
    {text:'一个正方形边长 6 cm，面积是？ Area of a square with side 6 cm?',type:'mc',options:['12 cm²','24 cm²','36 cm²','6 cm²'],answer:[3]},
    {text:'哪一个是导体？ Which one is a conductor?',type:'mc',options:['木头 Wood','铜 Copper','塑胶 Plastic','玻璃 Glass'],answer:[2]},
    {text:'(2³)² = ?',type:'mc',options:['32','64','12','36'],answer:[2]}
  ];
  const imgSrc=img=>!img?'':img.url||(img.base64?`data:${img.type};base64,${img.base64}`:'');
  async function shrink(img){
    if(!img?.base64||!window.createImageBitmap)return imgSrc(img);
    try{const bmp=await createImageBitmap(await (await fetch(imgSrc(img))).blob()),k=Math.min(1,520/Math.max(bmp.width,bmp.height));
      const cv=document.createElement('canvas');cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);
      const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(bmp,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',0.75);}
    catch{return imgSrc(img);}
  }
  const setQMsg=html=>{$('#qmsg').innerHTML=html;};
  async function useQuestions(list,label){
    game.setQuestions(list);
    pack=await Promise.all(list.map(async q=>({type:q.type,text:q.text,options:q.options||[],img:q.image?await shrink(q.image):''})));
    setQMsg(`✓ ${esc(label)}：${list.length} 题${(n=>n?`（${n} 题有图片）`:'')(list.filter(q=>q.image).length)}${list.length<10?'<br>题目少的话会重复得比较快，建议 15 题以上。':''}`);
    drawPlayers();
  }
  $('#demo').onclick=()=>useQuestions(DEMO,'示范题目');
  $('#file').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    setQMsg('读取中…');
    try{const res=window.LumiQuiz.parse(await window.ExcelWorkbook.read(file));
      if(res.errors.length){setQMsg(`<span class="err">${res.errors.slice(0,5).map(esc).join('<br>')}</span>`);return;}
      await useQuestions(res.questions,file.name.replace(/\.xlsx$/i,''));
      if(res.warnings.length)$('#qmsg').innerHTML+=`<br>${res.warnings.slice(0,3).map(esc).join('<br>')}`;
    }catch(err){setQMsg(`<span class="err">读不到这个文件：${esc(err.message||err)}</span>`);}
  };
  function sendPack(){
    let part=[],size=0;const parts=[];
    pack.forEach((q,i)=>{const n=JSON.stringify(q).length;if(part.length&&size+n>60000){parts.push(part);part=[];size=0;}part.push([i,q]);size+=n;});
    if(part.length)parts.push(part);
    const gap=Math.max(200,Math.round((phones()+1)*1000/40));
    parts.forEach((items,i)=>setTimeout(()=>push('q',{items,hid:HID}),i*gap));
  }

  /* ── Settings ── */
  $('#len').innerHTML=C.MINUTES.map(m=>`<button data-l="${m}">${m}<small>分钟</small></button>`).join('');
  const showLen=()=>$('#len').querySelectorAll('button').forEach(b=>b.classList.toggle('on',Number(b.dataset.l)===Number(game.len)));
  $('#len').onclick=e=>{const b=e.target.closest('[data-l]');if(!b||game.ph!=='lobby')return;game.len=Number(b.dataset.l);try{localStorage.setItem('lumi-pirate-len',String(game.len));}catch{}showLen();};
  showLen();
  const SOUND_TXT={all:'音乐＋音效',sfx:'只有音效',off:'静音'};
  const showSound=()=>{const m=PA?.mode||'all';$('#sound').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.m===m));$('#hsound').textContent=SOUND_TXT[m];};
  $('#sound').onclick=e=>{const b=e.target.closest('[data-m]');if(!b||!PA)return;PA.unlock();PA.mode=b.dataset.m;showSound();};
  $('#hsound').onclick=()=>{if(!PA)return;PA.unlock();PA.mode={all:'sfx',sfx:'off',off:'all'}[PA.mode]||'all';showSound();};
  $('#musicVol').value=Math.round(musicVol*100);
  $('#musicVol').oninput=e=>{musicVol=Number(e.target.value)/100;if(PA)PA.musicLevel=musicVol;try{localStorage.setItem('lumi-pirate-music-vol',String(musicVol));}catch{}};
  showSound();

  /* ── The pirates ── */
  const addBots=n=>{for(let i=0;i<n&&game.players.size<C.MAX_PLAYERS;i++){botN++;game.join('bot'+botN,'机器人 '+botN,{bot:true});}drawPlayers();dirty=true;};
  $('#bot1').onclick=()=>addBots(1);$('#bot5').onclick=()=>addBots(5);
  $('#nobots').onclick=()=>{for(const p of [...game.players.values()])if(p.bot)game.kick(p.id);drawPlayers();dirty=true;};
  function drawPlayers(){
    const list=[...game.players.values()].sort((a,b)=>a.seq-b.seq);
    $('#pcount').textContent=list.length?`· ${list.length} 人`:'';
    $('#players').innerHTML=list.length?`<div class="chips">${list.map(p=>`<div class="chip ${p.away?'off':''}" style="--c:${colorOf(p)}">${A.badge(p.name,colorOf(p),24)}<span>${esc(p.name)}</span>${p.lv?`<small>${esc(p.lv)}</small>`:''}<button data-kick="${esc(p.id)}" title="移除">✕</button></div>`).join('')}</div>`
      :`<p class="empty">学生扫码、点房间 ${esc(code||'····')}、点自己的名字以后就会出现在这里。也可以先加机器人试玩。</p>`;
    $('#players').querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>{game.kick(b.dataset.kick);drawPlayers();snapNow();});
    $('#start').disabled=!(game.qs.length&&list.length);
    $('#startHint').textContent=!game.qs.length?'先选题目。':!list.length?'等学生加入。':'';
  }
  setInterval(()=>{if(game.ph==='lobby')drawPlayers();},2000);
  $('#start').onclick=()=>startGame();

  /* ── Game ── */
  function startGame(){if(!game.start())return;sendPack();snapNow();PA?.unlock();resetStage();view();}
  // 2026-12-06: the teacher can call an event right now (to see the kraken without waiting)
  document.querySelectorAll('#try [data-ev]').forEach(b=>b.onclick=()=>{if(game.startEvent(b.dataset.ev))snapNow();});
  $('#pause').onclick=()=>{if(game.ph==='pause')game.resume();else game.pause();snapNow();};
  $('#stop').onclick=()=>{if(game.ph==='end')return;if(confirm('现在结束这一局？')){game.stop();snapNow();}};
  function snapNow(){lastSnap=performance.now();dirty=false;const s=game.snapshot();s.hid=HID;push('snap',s);}
  function view(){
    const inGame=game.ph!=='lobby';
    $('#setup').classList.toggle('hidden',inGame);$('#stage').classList.toggle('hidden',!inGame);
    $('#end').classList.add('hidden');if(game.ph==='end'){document.body.classList.add('ended');showEnd(true);}
    if(!inGame){drawPlayers();showLast();}
  }
  function phaseChanged(was,ph){
    if(ph==='end'){save();document.body.classList.add('ended');if(game.end?.outcome==='time')reveal(()=>showEnd(false));else showEnd(false);}
    else if(ph==='play'&&was==='count')G.sfx.go();
    if(ph==='lobby'||was==='lobby')view();
  }

  /* ── The big screen ── */
  const rows=new Map();let feedList=[],lastFx=0,lastCount=-1,lastTick=0;
  function resetStage(){rows.clear();$('#board').innerHTML='';feedList=[];$('#feed').innerHTML='';lastFx=game.fx.reduce((a,f)=>Math.max(a,f.id),0);document.body.classList.remove('golden','hiding','ended');}
  const who=id=>{const p=game.players.get(id);return p?`<b style="color:${colorOf(p)}">${esc(p.name)}</b>`:'?';};
  // compare with what was written last (innerHTML comes back re-serialized, and rewriting restarts animations)
  const setHtml=(el,h)=>{if(el._h!==h){el._h=h;el.innerHTML=h;}};
  const ROWH=52,SHOW=12;
  let frozen=null;   // the last 60 s: the order stops where it was (moving rows would give the ranking away)
  // 章鱼来袭: how many arms still hold a pirate
  const grip=p=>{const e=game.ev;return e&&e.k==='tax'&&!e.done&&game.ct>=e.t0?e.grip?.get(p.id)||0:0;};
  function board(){
    const g=game,hide=G.hidden(g.ct,g.len)&&g.ph!=='end';
    let list=[...g.players.values()].sort((a,b)=>g.score(b)-g.score(a)||a.seq-b.seq);
    if(hide){if(!frozen){frozen=list.map(p=>p.id);for(let i=frozen.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[frozen[i],frozen[j]]=[frozen[j],frozen[i]];}}   // shuffled: the old order would tell who was first
      const at=id=>{const i=frozen.indexOf(id);return i<0?1e6:i;};list.sort((a,b)=>at(a.id)-at(b.id)||a.seq-b.seq);}
    else frozen=null;
    document.body.classList.toggle('hiding',hide&&g.ph==='play');
    const box=$('#board');box.style.height=Math.min(SHOW,list.length)*ROWH+'px';
    const keep=new Set();
    list.forEach((p,i)=>{
      let el=rows.get(p.id);
      if(!el){el=document.createElement('div');el.className='brow';el.innerHTML=`<em></em>${A.badge(p.name,colorOf(p),38)}<span class="bn"></span><span class="bx"></span><span class="bg"></span><i class="bbar"></i>`;box.appendChild(el);rows.set(p.id,el);el.dataset.g='0';}
      keep.add(p.id);
      el.style.transform=`translateY(${i*ROWH}px)`;el.style.opacity=i<SHOW?'1':'0';
      el.classList.toggle('lead',p.id===g.leader&&!hide);
      const sc=g.score(p),max=Math.max(1,g.score(list[0]));
      el.querySelector('em').textContent=hide?'?':String(i+1);
      const nm=esc(p.name)+(p.id===g.leader&&!hide?' <small class="bounty">👑 悬赏</small>':'')+(p.def?' <small class="hit">被偷袭！</small>':'')+(grip(p)?` <small class="grip">🐙 ×${grip(p)}</small>`:'');
      el.classList.toggle('gripped',!!grip(p));
      setHtml(el.querySelector('.bn'),nm);
      const extra=(p.safe?`<small>🔒${fmt(p.safe)}</small>`:'')+(p.streak>=3?`<small class="fire">🔥${p.streak}</small>`:'')+(p.trap?'<small>🪤</small>':'');
      setHtml(el.querySelector('.bx'),hide?'':extra);
      const gtxt=hide?'❓❓❓':fmt(sc);if(el.querySelector('.bg').textContent!==gtxt){
        const old=Number(el.dataset.g);el.querySelector('.bg').textContent=gtxt;el.dataset.g=String(sc);
        if(!hide&&sc!==old){el.classList.remove('up','down');void el.offsetWidth;el.classList.add(sc>old?'up':'down');}}
      el.querySelector('.bbar').style.width=hide?'0':Math.max(2,sc/max*100)+'%';
    });
    for(const [id,el] of rows)if(!keep.has(id)){el.remove();rows.delete(id);}
  }
  function addFeed(html,kind=''){feedList.unshift({html,kind,at:performance.now(),id:Math.random()});if(feedList.length>7)feedList.pop();
    $('#feed').innerHTML=feedList.map(f=>`<p class="fd ${f.kind}">${f.html}</p>`).join('');
    const first=$('#feed').firstElementChild;if(first){first.classList.add('new');}}
  function attacks(){
    const g=game,list=[...g.players.values()].filter(p=>p.def);
    // one card per attack, made once (so it pops in once); only the bar and the seconds change
    const box=$('#attacks'),keep=new Set();
    for(const v of list){const d=v.def,T=Math.max(1,d.t1-d.t0),left=Math.max(0,(d.t1-g.ct)/T),key=String(d.id);keep.add(key);
      let el=box.querySelector(`[data-k="${key}"]`);
      if(!el){el=document.createElement('div');el.className='atk';el.dataset.k=key;
        el.innerHTML=`${who(d.by)} <span class="atk-k">${d.k==='swap'?'⇄ 要交换':'🗡️ 偷袭'}</span> ${who(v.id)}<span class="atk-g">在挡：${G.MINI[d.g]?.zh||''}${d.h?' <b class="atk-h">难</b>':''}</span><i class="atk-bar"><b></b></i><em></em>`;box.appendChild(el);}
      el.querySelector('.atk-bar b').style.width=left*100+'%';const s=String(Math.ceil(left*T/1000)),em=el.querySelector('em');if(em.textContent!==s)em.textContent=s;}
    for(const el of [...box.children])if(!keep.has(el.dataset.k))el.remove();
  }
  let lastGot=-1;
  const PADLOCK='<svg viewBox="0 0 64 72" aria-hidden="true"><path d="M16 32V22a16 16 0 0 1 32 0v10" fill="none" stroke="#6b7480" stroke-width="8"/><rect x="6" y="30" width="52" height="38" rx="8" fill="#e0a92a" stroke="#7a4a08" stroke-width="3"/><rect x="10" y="34" width="44" height="8" rx="4" fill="#fff" opacity=".25"/></svg>';
  const EVS={gold:{ico:'✨',name:'黄金时间',tip:'15 秒内所有宝箱金币 ×2！'},giant:{ico:'🏴‍☠️',name:'巨型宝箱',tip:'全班一起答对题目，打开就大家分宝藏！'},tax:{ico:'🐙',name:'章鱼来袭',tip:'每个人被 3 根触手缠住！答对一题砍断一根，全班一起打败它！'}};
  function onFx(f){
    const w=String(f.w).split('|');
    switch(f.k){
      case 'steal':{const [vid,n,bo]=w;G.sfx.steal();addFeed(`🗡️ ${who(f.by)} 偷走 ${who(vid)} <b class="gold">${fmt(n)}</b> 金币${bo==='1'?' <span class="tag">👑 悬赏</span>':''}`,'bad');if(Number(n)>=G.unit(game.ct)*5)shake();break;}
      case 'swap':{const [vid]=w;G.sfx.swap();addFeed(`⇄ ${who(f.by)} 和 ${who(vid)} <b>交换了金币</b>！`,'swap');shake();break;}
      case 'block':{const [aid]=w;G.sfx.block();addFeed(`🛡️ ${who(f.by)} <b>挡住了</b> ${who(aid)} 的偷袭！`,'good');break;}
      case 'trapped':{const [aid,n]=w;G.sfx.trap();addFeed(`🪤 ${who(aid)} 掉进 ${who(f.by)} 的陷阱！被反偷 <b class="gold">${fmt(n)}</b>`,'bad');break;}
      case 'revenge':{const [tid,n]=w;G.sfx.revenge();addFeed(`💢 ${who(f.by)} <b>报仇</b>！从 ${who(tid)} 拿回 <b class="gold">${fmt(n)}</b>`,'bad');break;}
      case 'crown':G.sfx.big();addFeed(`👑 ${who(f.by)} 开到<b>皇冠箱</b> +<b class="gold">${fmt(f.w)}</b>`,'gold');break;
      case 'gain':{const [n,t,k]=w;if(k==='mul'&&Number(n)>=G.unit(game.ct)*6)addFeed(`✖️2 ${who(f.by)} 金币翻倍 +<b class="gold">${fmt(n)}</b>`,'gold');break;}
      case 'loss':{const [n]=w;if(-Number(n)>=G.unit(game.ct)*8)addFeed(`🌊 ${who(f.by)} 的金币被海浪冲走 <b>${fmt(-n)}</b>`,'');break;}
      case 'try':break;
      case 'safe':if(Number(f.w)>=200)addFeed(`🔒 ${who(f.by)} 把 <b class="gold">${fmt(f.w)}</b> 锁进保险箱`,'');break;
      case 'ev':{const E=EVS[f.w];if(E){G.sfx.event();}if(f.w==='tax'){SC?.krakenIn();PA?.battle?.(true);}else if(f.w==='giant')SC?.giantRise();break;}
      case 'chop':{const [,,got,n]=w;G.sfx.chop();SC?.krakenChop(1-Number(got)/Math.max(1,Number(n)),rows.get(f.by));break;}
      case 'kraken':{PA?.battle?.(false);
        if(f.by==='win'){G.sfx.krwin();addFeed(`🐙 <b>全班打败了章鱼！</b> 每人 +<b class="gold">${fmt(w[0])}</b>`,'gold');bigWord('🐙 打败章鱼了！');confetti();SC?.krakenBeaten();}
        else{const [pot,each,eaten,free]=w,ids=String(eaten||'').split(';').filter(Boolean).map(x=>x.split('~')[0]),fr=String(free||'').split(';').filter(Boolean);
          G.sfx.kreat();addFeed(`🐙 章鱼吃掉 ${ids.length} 个人共 <b class="gold">${fmt(pot)}</b> 金币${fr.length&&Number(each)>0?`，砍光触手的 ${fr.length} 人每人 +${fmt(each)}`:''}`,'bad');bigWord(ids.length?'🐙 章鱼吃掉金币了！':'🐙 章鱼逃走了！');
          SC?.krakenGrab({rows:ids.map(id=>rows.get(id)).filter(Boolean),to:fr.map(id=>rows.get(id)).filter(Boolean)});}
        break;}
      case 'giant':G.sfx.big();addFeed(`🏴‍☠️ <b>巨型宝箱打开了！</b> ${f.by} 个人分到 <b class="gold">${fmt(w[0])}</b> 金币`,'gold');bigWord('巨型宝箱打开了！');confetti();SC?.giantOpen();break;
      case 'giantfail':G.sfx.lose();SC?.giantSink();addFeed(`🏴‍☠️ 巨型宝箱沉下去了（${w[0]}/${w[1]}）`,'');break;
      case 'hide':G.sfx.hide();bigWord('最后 60 秒 · 全部是秘密 ❓');break;
      case 'noswap':addFeed('⏳ 最后 30 秒：不能再交换','');break;
    }
  }
  const shake=()=>{const s=$('.stage-body');s.classList.remove('shake');void s.offsetWidth;s.classList.add('shake');};
  function bigWord(t){let el=$('#bigWord');if(!el){el=document.createElement('div');el.id='bigWord';$('#stage').appendChild(el);}el.textContent=t;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}
  function confetti(where=$('#stage')){const box=document.createElement('div');box.className='confetti';
    box.innerHTML=Array.from({length:80},(_,i)=>`<i style="left:${Math.random()*100}%;background:${C.COLORS[i%C.COLORS.length]};animation-delay:${Math.random()*0.6}s;animation-duration:${1.8+Math.random()*1.4}s"></i>`).join('');
    where.appendChild(box);setTimeout(()=>box.remove(),3800);}
  const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
  function frame(){
    requestAnimationFrame(frame);
    if($('#stage').classList.contains('hidden')){SC?.clear();return;}
    const g=game,ph=g.ph==='pause'?g.paused:g.ph;
    for(const f of g.fx)if(f.id>lastFx){lastFx=f.id;onFx(f);}
    const L=G.lenMs(g.len),left=L-g.ct;
    setHtml($('#clock'),mmss(ph==='count'?L:left));
    $('#clock').classList.toggle('hot',ph==='play'&&left<=C.HIDE);
    setHtml($('#phase'),g.ph==='pause'?'暂停中':ph==='count'?'准备':ph==='end'?'结束':left<=C.NOSWAP?'最后冲刺 · 不能交换':left<=C.HIDE?'全部是秘密 ❓':'寻宝中');
    const T=g.tally;setHtml($('#tally'),`<span>${A.coin(22)} 全班赚了 <b>${fmt(T.gold)}</b></span><span>答对 <b>${T.right}</b></span><span>🗡️ <b>${T.steals}</b></span><span>🛡️ <b>${T.blocks}</b></span>`);
    $('#pause').textContent=g.ph==='pause'?'继续':'暂停';
    $('#try').classList.toggle('off',!(g.ph==='play'&&!g.ev));
    if(ph!=='end'){board();attacks();}
    // the music; the last 10 s tick
    PA?.music(ph==='play'||ph==='count'?(left<=C.HIDE?'fast':'main'):null);
    if(g.ph==='play'){const sec=Math.ceil(left/1000);if(sec<=10&&sec>0&&sec!==lastTick){lastTick=sec;G.sfx[sec<=3?'tock':'tick']();}}
    // events: a countdown, then the event itself
    const e=g.ev,eb=$('#eventBig');let big='';
    PA?.battle?.(!!(e&&e.k==='tax'&&!e.done&&g.ph==='play'));   // the war drums while the kraken fights
    const golden=!!(e&&e.k==='gold'&&g.ct>=e.t0&&g.ct<e.t1&&ph==='play');document.body.classList.toggle('golden',golden);
    SC?.gold(golden);SC?.fog((g.ph==='play'||g.ph==='pause')&&left<=C.HIDE);
    if(g.ph==='end'||g.ph==='lobby')SC?.clear();
    if(e&&ph==='play'){const E=EVS[e.k];
      // 2026-12-06: a wooden sign on ropes swings down; the number slams in each second
      if(g.ct<e.t0){const wood=A.opt?.('wood-sign');
        big=`<div class="ev-sign big-sign ev-${e.k}${wood?' pic':''}"${wood?` style="background-image:url('${wood}')"`:''}><span class="sg-art">${A.evIcon(e.k)||E.ico}</span><div><b>${E.name}</b><small>${E.tip}</small></div><em data-n="${Math.ceil((e.t0-g.ct)/1000)}">${Math.ceil((e.t0-g.ct)/1000)}</em></div>`;}
      // the giant chest: a padlock held by a chain, one link breaks for every right answer
      else if(e.k==='giant'&&!e.done){const lock=A.opt?.('padlock'),link=A.opt?.('chain-link'),fresh=e.got!==lastGot;lastGot=e.got;
        const links=Array.from({length:e.n},(_,j)=>`<i class="lk${j%2?' v':''}${j<e.got?' br':''}${fresh&&j===e.got-1?' new':''}"${link?` style="background-image:url('${link}')"`:''}></i>`).join('');
        big=`<div class="giant-lock"><span class="gl-chest">${A.evIcon('giant')}</span><div class="gl-mid"><b>巨型宝箱 <small>全班一起答对</small></b><div class="chain${link?' pic':''}${e.n>24?' tight':''}">${links}</div></div>
          <span class="gl-lock">${lock?`<img src="${lock}" alt="">`:PADLOCK}<em>${Math.max(0,e.n-e.got)}</em></span><span class="gl-time">${Math.max(0,Math.ceil((e.t1-g.ct)/1000))}<small>秒</small></span></div>`;}
      // 章鱼来袭: the kraken's life = the arms still holding someone
      else if(e.k==='tax'&&!e.done){const hp=e.n?(e.n-e.got)/e.n:0,held=[...e.grip.values()].filter(n=>n>0).length;
        big=`<div class="kr-hud${hp<0.3?' low':''}"><span class="kh-ico"><img src="img/kraken-eye.png" alt="🐙" onerror="this.replaceWith('🐙')"></span><div class="kh-mid"><b>章鱼来袭 <small>答对题目砍触手！</small></b>
          <div class="kh-hp"><i style="width:${(hp*100).toFixed(1)}%"></i><span>触手 ${e.n-e.got} / ${e.n}</span></div><small class="kh-held">还有 ${held} 个人被缠住</small></div>
          <span class="gl-time">${Math.max(0,Math.ceil((e.t1-g.ct)/1000))}<small>秒</small></span></div>`;}}
    // only the first draw of an intro / the giant chest pops in (the seconds change every second)
    const bk=big?(g.ct<e.t0?'i':'g')+e.k+e.t0:'';if(big&&bk===eb.dataset.k)big=big.replace(/^<div class="/,'<div class="still ');
    if(eb.dataset.h!==big){eb.dataset.h=big;eb.dataset.k=bk;eb.innerHTML=big;eb.classList.toggle('hidden',!big);eb.classList.toggle('side',!!(e&&(e.k==='giant'||e.k==='tax')&&g.ct>=e.t0));}
    let show='';
    if(ph==='play'&&e&&e.k==='gold'&&g.ct>=e.t0&&g.ct<e.t1)show=`<span class="bn-art">${A.evIcon('gold')}</span><b>黄金时间</b> 所有宝箱金币 ×2 <em class="bn-n">${Math.ceil((e.t1-g.ct)/1000)}</em>`;
    else if(ph==='play'&&left<=C.HIDE)show=`<b>最后 ${Math.ceil(left/1000)} 秒</b> 全部是秘密 ❓${left<=C.NOSWAP?' · 不能交换':''}`;
    setHtml($('#banner'),show);$('#banner').classList.toggle('hidden',!show);
    const c3=$('#count3');
    if(g.ph==='count'){const n=Math.max(1,Math.ceil(g.cd/1000));c3.classList.remove('hidden');
      if(n!==lastCount){lastCount=n;c3.textContent=n;c3.classList.remove('bump');void c3.offsetWidth;c3.classList.add('bump');G.sfx.count();}}
    else{c3.classList.add('hidden');lastCount=-1;}
  }

  /* ── The end: the last minute was hidden — reveal the top five one by one (5th first), then the podium. ── */
  let revealing=null;
  function reveal(done){
    const e=game.end,top=e.players.slice(0,5).reverse();
    if(!top.length){done();return;}
    const box=document.createElement('div');box.id='reveal';
    box.innerHTML=`<h2>揭晓排名 <small>THE REVEAL</small></h2><div class="rv-list"></div><button class="btn rv-skip">跳过 ›</button>`;
    $('#stage').appendChild(box);
    let i=0,stop=false;
    const end=()=>{if(stop)return;stop=true;clearTimeout(timer);box.remove();revealing=null;done();};
    box.querySelector('.rv-skip').onclick=end;
    const list=box.querySelector('.rv-list');
    let timer=0;
    const next=()=>{if(stop)return;if(i>=top.length){timer=setTimeout(end,2600);return;}
      const p=top[i],el=document.createElement('div');el.className='rv-card'+(p.rank===1?' first':'');
      el.innerHTML=`<em>${p.rank}</em>${A.badge(p.name,colorOf(p),56)}<b>${esc(p.name)}</b><span>${A.coin(30)}${fmt(p.score)}</span>`;
      list.prepend(el);G.sfx[p.rank===1?'win':'reveal']();if(p.rank===1)confetti();
      i++;timer=setTimeout(next,p.rank===1?0:i===top.length-1?2600:1700);};
    G.sfx.drum();timer=setTimeout(next,1600);
    revealing={end};
  }
  function showEnd(quiet){
    const e=game.end;if(!e)return;
    const real=e.players.filter(p=>!p.bot),top=e.players.slice(0,3),find=id=>e.players.find(p=>p.id===id);
    const pct=p=>p.firstN?Math.round(p.firstOk/p.firstN*100)+'%':'—',t=e.tally;
    const tile=(n,label)=>`<div class="st"><b data-n="${n}">0</b><small>${label}</small></div>`;
    // a real podium (2026-12-07, the user: the white cards were ugly and 2nd stood taller than 1st): each pirate stands on a
    // wooden step, 1st highest; medal, face, name, gold above the step (place = 1, 2, 3 even when tied)
    const podium=[1,0,2].map(i=>top[i]?[top[i],i+1]:null).filter(Boolean).map(([p,r])=>{const pp=A.podPic(r);
      return `<div class="pod p${r}" style="--c:${colorOf(p)};--d:${[0.5,0.2,0.8][r-1]}s"><div class="pod-who">${r===1?`<span class="pod-crown">${A.crown?A.crown(54):'👑'}</span>`:''}
        <div class="pod-face">${A.badge(p.name,colorOf(p),r===1?110:90)}<span class="pod-medal">${A.medal(r,r===1?50:42)}</span></div>
        <b>${esc(p.name)}</b><span class="pod-gold">${A.coin(22)}${fmt(p.score)}</span></div>
        <div class="pod-step${pp?' pic':''}"${pp?` style="background-image:url('${pp}')"`:''}><em>${p.rank}</em></div></div>`;}).join('');
    const AW=[['thief','神偷','stole','偷到',''],['block','铁壁','blocks','挡住','次'],['revenge','复仇之王','revenged','报仇拿回',''],['streak','连对王','best','最长连对','题'],['victim','最惨的海盗','lost','被偷走','']];
    const awards=AW.map(([k,t1,f,lab,unit])=>{const p=find(e.aw[k]);return p?`<section class="award" style="--c:${colorOf(p)}"><h3>${t1}</h3>${A.badge(p.name,colorOf(p),40)}<p>${esc(p.name)}</p><small>${lab} <strong>${fmt(p[f])}</strong> ${unit}</small></section>`:'';}).join('');
    $('#end').innerHTML=`<div class="res">
      <div class="res-ribbon">${A.chest('c',true)}<b>${e.outcome==='stop'?'游戏结束':'寻宝结束'}</b><span>${e.outcome==='stop'?'GAME OVER':'TREASURE HUNT OVER'}</span></div>
      <div class="podium">${podium}</div>
      <div class="res-stats">${tile(t.gold,'全班赚的金币')}${tile(t.right,'全班答对')}${tile(t.steals,'成功偷袭')}${tile(t.blocks,'挡住')}</div>
      <div class="awards">${awards}</div>
      ${e.hard.length?`<section class="res-card hard"><h3>最多人第一次答错的题 <small>上课可以讲这几题</small></h3>${e.hard.map((q,i)=>`<div class="hq"><em>${i+1}</em><p>${esc(q.text)}</p><span class="hbar"><i style="width:${Math.round(q.wrong/Math.max(1,q.n)*100)}%"></i></span><small>${q.wrong}/${q.n} 人第一次错</small></div>`).join('')}</section>`:''}
      <div class="res-actions"><button class="btn primary" id="again">再来一局</button><button class="btn" id="lobby">回到房间（换题目）</button><button class="btn" id="mine">每个人的表现（老师看）</button></div>
      <div id="who" class="who hidden"><p class="msgs">第一次就答对＝每题第一次作答对了几题（最接近真实程度）；订正＝第一次错、后来答对的题；还不会＝第一次错、之后也没答对（题号）。机器人不列出。</p>
        <table><tr><th>名次</th><th>名字</th><th>金币</th><th>第一次就答对</th><th>一共答对</th><th>答错</th><th>订正</th><th>还不会的题</th><th>最长连对</th><th>偷到</th><th>被偷</th><th>挡住</th></tr>
        ${real.map(p=>`<tr><td>${p.rank}</td><td>${esc(p.name)}</td><td>${fmt(p.score)}</td><td>${p.firstOk}/${p.firstN} <small>${pct(p)}</small>${p.firstN&&p.firstN<5?' <small class="few">资料少</small>':''}</td><td>${p.right}</td><td>${p.wrong}</td><td>${p.fixed}</td><td>${p.still.map(i=>i+1).join('、')||'—'}</td><td>${p.best}</td><td>${fmt(p.stole)}</td><td>${fmt(p.lost)}</td><td>${p.blocks}</td></tr>`).join('')||'<tr><td colspan="12">（只有机器人）</td></tr>'}</table>
        <button class="btn" id="copy">复制表格（可贴到 Excel）</button><span class="msgs" id="copied"></span></div></div>`;
    const t0=performance.now();
    const count=()=>{const k=Math.min(1,(performance.now()-t0)/1100),ease=1-Math.pow(1-k,3);
      $('#end').querySelectorAll('.st b').forEach(b=>{b.textContent=fmt(Number(b.dataset.n)*ease);});if(k<1)requestAnimationFrame(count);};
    requestAnimationFrame(count);
    $('#end').classList.remove('hidden');
    $('#again').onclick=()=>{revealing?.end();startGame();};$('#lobby').onclick=()=>{revealing?.end();game.toLobby();snapNow();view();};
    $('#mine').onclick=()=>$('#who').classList.toggle('hidden');
    $('#copy').onclick=async()=>{const tsv=G.resultTable(e);try{await navigator.clipboard.writeText(tsv);$('#copied').textContent='已复制';}
      catch{const ta=document.createElement('textarea');ta.value=tsv;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');$('#copied').textContent='已复制';}catch{}ta.remove();}};
    if(!quiet&&e.outcome==='stop')G.sfx.end();
  }
  function save(){
    const e=game.end;if(!e||e.outcome==='stop'&&!e.tally.right)return;
    try{const list=JSON.parse(localStorage.getItem('lumi-pirate-results')||'[]');
      list.push({at:Date.now(),game:'pirate-vault',room:code,outcome:e.outcome,questions:game.qs.map(q=>q.text),
        players:e.players.filter(p=>!p.bot).map(({bot,col,...p})=>p),hard:e.hard});
      localStorage.setItem('lumi-pirate-results',JSON.stringify(list.slice(-10)));}catch{}
  }
  function showLast(){
    let list=[];try{list=JSON.parse(localStorage.getItem('lumi-pirate-results')||'[]');}catch{}
    $('#lastResults').textContent=list.length?`这台电脑记着最近 ${list.length} 局的结果（之后会加「存进微光」）。`:'';
  }

  /* ── The referee keeps ticking even if this tab is behind another window (a worker drives it). ── */
  let last=performance.now(),lastSweep=0;
  function step(){
    const now=performance.now();let dt=Math.min(1000,now-last);last=now;
    while(dt>0){const s=Math.min(dt,50);game.tick(s);dt-=s;}
    if(game.ph!==lastPh){const was=lastPh;lastPh=game.ph;phaseChanged(was,game.ph);dirty=true;}
    if(game.fx.length&&game.fx[game.fx.length-1].id>(step.fx||0)){step.fx=game.fx[game.fx.length-1].id;dirty=true;}
    if(now-upAt>=1000){upRate=upRate*0.5+upN/((now-upAt)/1000)*0.5;upN=0;upAt=now;}
    const [minGap,every]=G.snapGaps(phones(),upRate*2),live=game.ph!=='lobby'&&game.ph!=='end';
    if((dirty&&now-lastSnap>=minGap)||now-lastSnap>=(live?every:1000))snapNow();
    if(code&&now-lastAnnounce>2000){lastAnnounce=now;net.push('pirate-lobby','room',{room:code,n:phones(),ph:game.ph,hid:HID,v:VER});}
    if(now-lastSweep>1000){lastSweep=now;if(game.sweep()){dirty=true;if(game.ph==='lobby')drawPlayers();}}
    if(now-rateAt>=2000){const rate=Math.round((sent+recv)/((now-rateAt)/1000)),el=$('#rate');
      el.textContent=`≈ ${rate} 条/秒（上限 100）`;el.style.color=rate>85?'#ff8a9c':'';sent=recv=0;rateAt=now;}
  }
  try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'})));w.onmessage=step;}
  catch{setInterval(step,33);}

  /* ── Start ── */
  let saved='';try{saved=sessionStorage.getItem('lumi-pirate-code')||'';}catch{}
  if(/^\d{4}$/.test(saved))openCode(saved);else setTimeout(()=>openCode(G.pickRoom(inUse())),2300);
  drawPlayers();showLast();requestAnimationFrame(frame);
  if(qp.has('demo'))useQuestions(DEMO,'示范题目');
  if(local)Object.defineProperty(window,'__pirate',{configurable:true,get:()=>game});
  const busy=()=>game.players.size>0||game.ph!=='lobby'||game.qs.length;
  const showUpdate=v=>{const el=$('#update');if(!el||!v||v===VER)return;el.classList.remove('hidden');
    $('#updateBtn').onclick=()=>{if(game.ph!=='lobby'&&game.ph!=='end'&&!confirm('还有一局在进行，现在更新会结束它。继续？'))return;
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);};};
  const ver=G.freshen(busy,showUpdate);if(ver)$('#ver').textContent='版本 '+ver;
  if(!local)setInterval(()=>G.latestVersion().then(showUpdate),10*60000);
})();
