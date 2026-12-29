/* 地板是岩浆 — the teacher's console. This computer is the referee: it runs the game, keeps the answers (phones never
   get them), checks every answer, decides who stood on a glowing tile and who burned, and sends snapshots to the phones.
   The big screen shows the whole floor and plays the music — when it stops, everyone runs. */
(()=>{
  'use strict';
  const G=window.LavaGame,C=G.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?G.createLocalNet(Number(qp.get('lag'))||0):G.createNet(window.STUDYLOG_CLOUD||{});
  const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // This page's own id (kept across a refresh). Phones only listen to the page whose room they picked.
  const HID=(()=>{let h='';try{h=sessionStorage.getItem('lumi-lava-hid')||'';}catch{}if(!/^[a-z0-9]{8}$/.test(h)){h=(Math.random().toString(36)+'00000000').slice(2,10);try{sessionStorage.setItem('lumi-lava-hid',h);}catch{}}return h;})();
  const VER=document.querySelector('meta[name="lava-version"]')?.content||'';
  G.pressFeedback();
  const LA=window.LavaAudio;let musicVol=0.4;
  try{const v=localStorage.getItem('lumi-lava-music-vol');if(v!==null&&Number(v)>=0&&Number(v)<=1)musicVol=Number(v);}catch{}
  LA?.setup({key:'lumi-lava-host-sound',music:musicVol});
  const game=G.createGame({check:(q,v)=>window.LumiQuiz.check(q,v)});
  try{const m=Number(localStorage.getItem('lumi-lava-len'));if(m>=C.MINUTES[0]&&m<=C.MINUTES[1])game.len=m;}catch{}
  const joinUrl=/^https?:$/.test(location.protocol)?new URL('./',location.href).href:'https://wsxworkstation.github.io/lumi/lava/';
  $('#url').textContent=joinUrl.replace(/^https?:\/\//,'')+(local?'?local':'');
  const colorOf=p=>C.COLORS[p.col]||'#fff';

  /* ── The room ── */
  let code='',down='',up='',pack=[],botN=0,sent=0,recv=0,rateAt=performance.now(),lastSnap=0,dirty=false,lastAnnounce=0,lastPh='lobby',lastGid=0,lastStage='',leadSent=0,lastL='';
  const needAt=new Map();
  const phones=()=>{let n=0;for(const p of game.players.values())if(!p.bot&&!p.away)n++;return n;};
  const push=(event,payload)=>{if(code&&net.push(down,event,payload))sent+=1+phones();};
  function openCode(c){
    if(code){net.leave(down);net.leave(up);}
    code=c;down=`lava-${c}`;up=`lava-${c}-u`;lastAnnounce=0;
    net.join(down,()=>{});net.join(up,onUp);
    try{sessionStorage.setItem('lumi-lava-code',c);}catch{}
    $('#code').textContent=c;drawPlayers();
  }
  function onUp(ev,m){
    if(ev!=='u'||!m||!m.id)return;recv++;
    if(m.to&&m.to!==HID)return;
    if(m.k==='need'){const i=Number(m.q),at=needAt.get(i)||0;if(pack[i]&&performance.now()-at>800){needAt.set(i,performance.now());push('q',{items:[[i,pack[i]]],hid:HID});}return;}
    const before=game.players.size,got=game.L?.got,p=game.input(m);
    if(p&&m.k!=='hi'&&(m.k!=='mv'||game.L?.got!==got))dirty=true;
    if(game.ph==='lobby'&&(game.players.size!==before||m.k==='bye'||m.k==='join'))drawPlayers();
  }
  const others=new Map();
  const inUse=()=>new Set([...[...others].filter(([,o])=>Date.now()-o.at<6000&&o.ph!=='closed').map(([c])=>c),code].filter(Boolean));
  net.join('lava-lobby',(ev,p)=>{
    if(ev!=='room'||!p?.room||p.hid===HID)return;const c=String(p.room);others.set(c,{ph:p.ph,at:Date.now()});
    if(c===code&&p.ph!=='closed'&&p.hid&&p.hid<HID&&!game.players.size&&game.ph==='lobby')openCode(G.pickRoom(inUse()));
  });
  setInterval(()=>{$('#netWarn').classList.toggle('hidden',net.downFor()<4000);},1000);
  addEventListener('beforeunload',()=>{if(code){net.push(down,'closed',{hid:HID});net.push('lava-lobby','room',{room:code,n:0,ph:'closed',hid:HID});}});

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
    {text:'岩浆冷却后形成什么岩石？ Lava cools into which type of rock?',type:'mc',options:['火成岩 Igneous','沉积岩 Sedimentary','变质岩 Metamorphic'],answer:[1]},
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
    setQMsg(`✓ ${esc(label)}：${list.length} 题${(n=>n?`（${n} 题有图片）`:'')(list.filter(q=>q.image).length)}${list.length<8?'<br>题目少的话会重复得比较快，建议 10 题以上。':''}`);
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
  const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
  const LV=window.LavaLevels,store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch{}return null;};
  game.mode=store('lumi-lava-mode')==='score'?'score':'level';
  const DF=LV.DIFFS,bests=()=>{try{return JSON.parse(store('lumi-lava-bests'))||{};}catch{return {};}};
  game.diff=DF[store('lumi-lava-diff')]?.lvs.length?store('lumi-lava-diff'):'easy';
  // the mini-game (0: the mix of three) and the difficulty its ladder starts on
  const KIND_IDS=[9,12,11,13,7,10,2,5,6,4,3,8],ICON={9:'🐍',12:'👁️',11:'🌋',13:'🟡',7:'⚡',10:'👊',2:'🟥',5:'🎨',6:'🏝️',4:'🧠',3:'🌊',8:'🅰️'},isKind=k=>KIND_IDS.includes(k);
  {const k=store('lumi-lava-kind');game.kind=k==null?9:isKind(Number(k))?Number(k):0;game.tier=G.clamp(Number(store('lumi-lava-tier'))||0,0,3);if(local&&qp.get('lv'))game.kind=0;}
  // the levels this computer has shown (new ones come first), and, for testing only, ?lv=11,12,13 (which three)
  try{Object.assign(game.seen,JSON.parse(store('lumi-lava-seen')||'{}'));}catch{}
  if(local&&qp.get('lv'))game.plan=qp.get('lv').split(',').map(Number);
  const {face,stars}=window.LavaStage,sum=a=>a.reduce((x,y)=>x+y,0);
  /* The class board: the best game of every class, per difficulty (all three levels cleared, nothing skipped, no robots).
     Only in this browser. */
  const board=()=>{try{return JSON.parse(store('lumi-lava-board'))||{};}catch{return {};}};
  const rankBoard=l=>l.sort((a,b)=>b.stars-a.stars||a.el-b.el);
  try{const names=[...new Set((JSON.parse(store('studylog-demo-v1'))?.classes||[]).filter(c=>c&&!c.archived&&c.name).map(c=>c.name))];$('#classes').innerHTML=names.map(n=>`<option value="${esc(n)}">`).join('');}catch{}
  function className(){const v=$('#className').value.trim();if(v)return v.slice(0,20);const n={};for(const p of game.players.values())if(!p.bot&&p.lv)n[p.lv]=(n[p.lv]||0)+1;return Object.entries(n).sort((a,b)=>b[1]-a[1])[0]?.[0]||'没写班名';}
  function record(e){
    if(e.kind){   // a mini-game: the highest difficulty passed, then its stars, then the time
      if(!e.won.length||e.players.some(p=>p.bot))return null;const key='k'+e.kind,B=board(),l=B[key]=B[key]||[],name=className(),tier=Math.max(...e.won),me={name,tier,stars:e.stars[tier-1],el:e.el,at:Date.now()},old=l.find(x=>x.name===name);
      const cmp=(a,b)=>b.tier-a.tier||b.stars-a.stars||a.el-b.el;if(!old)l.push(me);else if(cmp(me,old)<0)Object.assign(old,me);
      l.sort(cmp);store('lumi-lava-board',JSON.stringify(B));return {name,rank:l.findIndex(x=>x.name===name)+1,best:!old||old.at===me.at};}
    if(e.mode!=='level'||e.outcome!=='clear'||e.won.length<3||e.players.some(p=>p.bot))return null;
    const B=board(),l=B[e.df]=B[e.df]||[],name=className(),me={name,stars:sum(e.stars),el:e.el,at:Date.now()},old=l.find(x=>x.name===name);
    if(!old)l.push(me);else if(me.stars>old.stars||me.stars===old.stars&&me.el<old.el)Object.assign(old,me);
    rankBoard(l);store('lumi-lava-board',JSON.stringify(B));return {name,rank:l.findIndex(x=>x.name===name)+1,best:!old||old.at===me.at};}
  const boardHtml=(df,mine,del)=>{const l=(board()[df]||[]).slice(0,8);return l.length?`<ol class="cls">${l.map((x,i)=>`<li class="${x.name===mine?'me':''}"><em>${i+1}</em><b>${esc(x.name)}</b>${x.tier?`<i class="tg t-${LV.TIERS[x.tier-1]}">${DF[LV.TIERS[x.tier-1]].name}</i>`:''}<span>★${x.stars}</span><small>${mmss(x.el)}</small>${del?`<button data-del="${i}" title="删除" aria-label="删除 ${esc(x.name)}">✕</button>`:''}</li>`).join('')}</ol>`:`<p class="msgs">${String(df)[0]==='k'?'还没有班级过关。':'还没有班级过完三关。'}</p>`;};
  const boardKey=()=>game.kind?'k'+game.kind:game.diff;
  function drawBoard(){$('#boardT').textContent=`班级排行榜 · ${game.kind?LV.LEVELS[game.kind].name:'混合 '+DF[game.diff].name}`;$('#boardL').innerHTML=boardHtml(boardKey(),'',true);}
  $('#boardL').onclick=e=>{const b=e.target.closest('[data-del]');if(!b)return;const B=board(),l=B[boardKey()],x=l[Number(b.dataset.del)];if(x&&confirm(`删除「${x.name}」的纪录？`)){l.splice(Number(b.dataset.del),1);store('lumi-lava-board',JSON.stringify(B));drawBoard();}};
  const setDiff=d=>{game.diff=d;store('lumi-lava-diff',d);};
  function showMode(){
    const lvl=game.mode==='level';$('#setup').classList.toggle('md-level',lvl);
    $('#mode').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.md===game.mode));
    const best=bests();drawBoard();
    const top=k=>best['k'+k]||0;
    $('#kinds').innerHTML=KIND_IDS.map(k=>`<button data-k="${k}" class="kd ${game.kind===k?'on':''}"><i>${ICON[k]}</i><b>${esc(LV.LEVELS[k].name)}</b><span class="dots4">${LV.TIERS.map((t,i)=>`<i class="t-${t} ${i<top(k)?'got':''}" title="${DF[t].name}"></i>`).join('')}</span></button>`).join('')
      +`<button data-k="rnd" class="kd rnd"><i>🎲</i><b>随机</b><span>帮我选一个</span></button><button data-k="0" class="kd ${game.kind?'':'on'}"><i>🎪</i><b>混合三关</b><span>12 种地板，抽三种</span></button>`;
    $('#diffT').textContent=game.kind?'从哪个难度开始（过了就自动升一级，直到过不了）':'难度（每局抽三关）';
    $('#diff').innerHTML=game.kind?LV.TIERS.map((t,i)=>`<button data-tier="${i}" class="df-${t} ${game.tier===i?'on':''}"><b>${DF[t].name}</b><span>${esc(LV.KINDS[game.kind][i])}</span><small>${i<top(game.kind)?'✓ 过关过':'还没过'}</small></button>`).join('')
      :Object.entries(DF).filter(([,D])=>D.lvs.length).map(([k,D])=>`<button data-df="${k}" class="df-${k} ${k===game.diff?'on':''}"><b>${D.name}</b><span>${D.lvs.map(l=>esc(LV.LEVELS[l].name)).join('、')}</span>${D.last?`<span>第 3 关：${esc(LV.LEVELS[D.last].name)}</span>`:''}<small>${best[k]?`最高纪录 ${best[k]}/3 关`:'还没有纪录'}</small></button>`).join('');
  }
  $('#mode').onclick=e=>{const b=e.target.closest('[data-md]');if(!b||game.ph!=='lobby')return;game.mode=b.dataset.md;store('lumi-lava-mode',game.mode);showMode();drawPlayers();dirty=true;};
  const setKind=k=>{game.kind=k;store('lumi-lava-kind',String(k));},setTier=q=>{game.tier=q;store('lumi-lava-tier',String(q));};
  const hasMc=()=>game.qs.some(q=>q.type==='mc'&&q.answer?.length===1),noMc=()=>game.mode==='level'&&game.kind===8&&!hasMc();   // the answer floor needs one-answer questions
  const anyKind=()=>{const l=KIND_IDS.filter(k=>k!==game.kind&&(k!==8||hasMc()));return l[Math.floor(Math.random()*l.length)];};
  $('#kinds').onclick=e=>{const b=e.target.closest('[data-k]');if(!b||game.ph!=='lobby')return;setKind(b.dataset.k==='rnd'?anyKind():Number(b.dataset.k));showMode();drawPlayers();dirty=true;};
  $('#diff').onclick=e=>{const q=e.target.closest('[data-tier]');if(q&&game.ph==='lobby'){setTier(Number(q.dataset.tier));showMode();return;}const b=e.target.closest('[data-df]');if(!b||game.ph!=='lobby')return;setDiff(b.dataset.df);showMode();};
  showMode();
  $('#skip').onclick=()=>{game.skip();dirty=true;};$('#reveal').onclick=()=>{game.reveal();dirty=true;};
  const showLen=()=>$('#len').querySelectorAll('button').forEach(b=>b.classList.toggle('on',Number(b.dataset.l)===Number(game.len)));
  $('#len').onclick=e=>{const b=e.target.closest('[data-l]');if(!b||game.ph!=='lobby')return;game.len=Number(b.dataset.l);try{localStorage.setItem('lumi-lava-len',String(game.len));}catch{}showLen();};
  showLen();
  const SOUND_TXT={all:'音乐＋音效',sfx:'只有音效',off:'静音'};
  const showSound=()=>{const m=LA?.mode||'all';$('#sound').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.m===m));$('#hsound').textContent=SOUND_TXT[m];};
  $('#sound').onclick=e=>{const b=e.target.closest('[data-m]');if(!b||!LA)return;LA.unlock();LA.mode=b.dataset.m;showSound();};
  $('#hsound').onclick=()=>{if(!LA)return;LA.unlock();LA.mode={all:'sfx',sfx:'off',off:'all'}[LA.mode];showSound();};
  $('#musicVol').value=Math.round(musicVol*100);
  $('#musicVol').oninput=e=>{musicVol=Number(e.target.value)/100;if(LA)LA.musicLevel=musicVol;try{localStorage.setItem('lumi-lava-music-vol',String(musicVol));}catch{}};
  showSound();

  /* ── The players ── */
  const addBots=n=>{for(let i=0;i<n&&game.players.size<C.MAX_PLAYERS;i++){botN++;game.join('bot'+botN,'机器人 '+botN,{bot:true});}drawPlayers();dirty=true;};
  $('#bot1').onclick=()=>addBots(1);$('#bot5').onclick=()=>addBots(5);
  $('#nobots').onclick=()=>{for(const p of [...game.players.values()])if(p.bot)game.kick(p.id);drawPlayers();dirty=true;};
  function drawPlayers(){
    const list=[...game.players.values()].sort((a,b)=>a.seq-b.seq);
    $('#pcount').textContent=list.length?`· ${list.length} 人`:'';
    $('#players').innerHTML=list.length?`<div class="chips">${list.map(p=>`<div class="chip ${p.away?'off':''}" style="--c:${colorOf(p)}"><i class="face" style="${face(p.av)}"></i><span>${esc(p.name)}</span>${p.lv?`<small>${esc(p.lv)}</small>`:''}<button data-kick="${esc(p.id)}" title="移除">✕</button></div>`).join('')}</div>`
      :`<p class="empty">学生扫码、点房间 ${esc(code||'····')}、点自己的名字以后就会出现在这里。也可以先加机器人试玩。</p>`;
    $('#players').querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>{game.kick(b.dataset.kick);drawPlayers();snapNow();});
    $('#start').disabled=!(game.qs.length&&list.length)||noMc();
    $('#startHint').textContent=!game.qs.length?'先选题目。':noMc()?'「答案地板」要用单选题，现在的题目里没有。请换题目，或选别的小游戏。':!list.length?'等学生加入。':'';
  }
  setInterval(()=>{if(game.ph==='lobby')drawPlayers();},2000);
  $('#start').onclick=()=>startGame();

  /* ── Game ── */
  function startGame(){if(!game.start())return;if(game.mode==='level'&&!game.kind&&!game.plan)store('lumi-lava-seen',JSON.stringify(game.seen));newRank=null;$('#bigWord').innerHTML='';sendPack();snapNow();LA?.unlock();view();}
  $('#pause').onclick=()=>{if(game.ph==='pause')game.resume();else game.pause();snapNow();};
  $('#stop').onclick=()=>{if(game.ph==='end')return;if(confirm('现在结束这一局？')){game.stop();snapNow();}};
  function snapNow(){lastSnap=performance.now();dirty=false;const s=game.snapshot();s.hid=HID;push('snap',s);}
  function view(){
    const inGame=game.ph!=='lobby';
    $('#setup').classList.toggle('hidden',inGame);$('#stage').classList.toggle('hidden',!inGame);
    $('#end').classList.add('hidden');if(game.ph==='end')showEnd(true);
    if(!inGame){drawPlayers();showLast();showMode();}
  }
  function phaseChanged(was,ph){
    if(ph==='end'){showEnd(false);save();}
    else if(ph==='play'&&was==='count')G.sfx.go();
    if(ph==='lobby'||was==='lobby')view();
  }

  /* ── Results ── */
  /* First the show (results.js), alone on the screen; then the awards, turned over one by one; then what the teacher needs.
     One page at a time, all on stone slabs. The phones wait for the big screen (end.shown). */
  let newRank=null,finale=null,nextPage=0;
  function showEnd(quiet){
    const e=game.end;if(!e)return;const lvl=e.mode==='level',kd=lvl&&e.kind,all=lvl&&(kd?e.outcome==='clear':e.cleared>=3),name=kd?LV.LEVELS[kd].name:DF[e.df]?.name,next=!kd&&all&&{easy:'medium',medium:'hard'}[e.df];
    const topT=kd&&e.won.length?Math.max(...e.won):0,stuck=kd&&!all?Math.min(3,topT||game.tier):0;
    if(lvl&&!quiet){const b=bests(),key=kd?'k'+kd:e.df,got=kd?topT:e.cleared;if(got>(b[key]||0)){b[key]=got;store('lumi-lava-bests',JSON.stringify(b));e.record=true;}newRank=record(e);}
    const real=e.players.filter(p=>!p.bot),byId=id=>e.players.find(p=>p.id===id),pct=p=>p.firstN?Math.round(p.firstOk/p.firstN*100)+'%':'—',t=e.tally,anyScore=e.players[0]?.score>0;
    // everybody's place, down the columns; they appear from the last one up, the first one last
    const N=e.players.length,cols=N<=8?1:N<=20?2:N<=30?3:4,rows=Math.ceil(N/cols),gap=Math.min(0.35,3.2/N);
    const row=(p,i)=>`<li data-i="${i}" class="${lvl?'on':''}" style="--c:${colorOf(p)}"><em data-r="${lvl?p.rank:0}">${lvl?p.rank:'?'}</em>${lvl?rowIn(p):'<b>？？？</b>'}</li>`;
    const head=lvl?all?'全部通关！':topT?`过到 ${DF[LV.TIERS[topT-1]].name}`:!kd&&e.cleared?`闯过 ${e.cleared} 关`:'差一点！':e.outcome==='stop'?'结束':'谁站到最后？';
    const bKey=kd?'k'+kd:e.df,hasBoard=lvl&&board()[bKey]?.length,tabs=[['res','结果'],anyScore&&['rank','排名'],e.awards.length&&['aw','得奖'],hasBoard&&['cls','班级榜'],['hard','讲题']].filter(Boolean);
    $('#end').innerHTML=`<div class="rz ${lvl?'rz-level':'rz-score'}" data-page="res">
      <aside class="rz-left">
        <div class="slab rz-head"><small>${lvl?esc(name):'地板是岩浆'}</small><b id="rzHead">${lvl?'爬到多高？':head}</b>${lvl?`<span class="late">★ ${sum(e.stars)} · 用了 ${mmss(e.el)}</span>${newRank?.best?`<span class="late lit">${esc(newRank.name)} 排行榜第 ${newRank.rank} 名！</span>`:''}`:''}</div>
        ${anyScore?`<div class="${lvl?'late':''}">${lvl?'<h3 class="rz-h">出力最多</h3>':''}<ol class="rz-rows">${e.players.slice(0,lvl?3:5).map(row).join('')}</ol></div>`:''}
      </aside>
      ${anyScore?`<section class="rz-page rank"><h2>${lvl?'全班出力排名':'全班排名'}</h2><ol class="rz-rows all" style="--rows:${rows};--cols:${cols}">${e.players.map((p,i)=>`<li class="on r${p.rank}" style="--c:${colorOf(p)};--d:${(0.3+(N-1-i)*gap).toFixed(2)}s"><em data-r="${p.rank}">${p.rank}</em>${rowIn(p)}</li>`).join('')}</ol></section>`:''}
      <section class="rz-page aw"><h2>今天的奖</h2><div class="tabs3">${e.awards.map((a,i)=>{const p=byId(a[1]),w=G.awardOf(a,lvl);return `<div class="tablet" style="--c:${colorOf(p)};--d:${0.5+i*1.1}s"><div class="tb back"><b>？</b></div><div class="tb front"><i>${w.ico}</i><h3>${w.name}</h3><span class="me-pic" style="${face(p.av)}"></span><b>${esc(p.name)}</b><small>${w.say}</small></div></div>`;}).join('')}</div>
        <p class="rz-sum">全班一起答对 <b>${t.right}</b> 题 · ${lvl?`踩灭 <b>${t.safe}</b> 格`:`站对 <b>${t.safe}</b> 次`}</p></section>
      ${hasBoard?`<section class="rz-page cls-pg"><h2>班级排行榜 · ${esc(name)}</h2>${boardHtml(bKey,newRank?.name)}</section>`:''}
      <section class="rz-page hard"><h2>这几题最多人第一次答错</h2>${e.hard.length?`<ol class="rz-hard">${e.hard.map((q,i)=>`<li class="slab"><em>${i+1}</em><p>${esc(q.text)}</p><span><b>${q.wrong}</b> / ${q.n} 人</span></li>`).join('')}</ol>`:'<p class="slab rz-none">没有人答错，全班都会！</p>'}
        <button class="btn" id="mine">看学生表现（老师看）</button></section>
      <footer class="rz-foot"><nav>${tabs.map(([k,n])=>`<button data-page="${k}">${n}</button>`).join('')}</nav><button class="btn" id="skipShow">跳过 ▸</button>
        <div class="rz-act">${next?`<button class="btn primary" id="next">挑战 ${DF[next].name} →</button>`:''}${kd&&!all?`<button class="btn primary" id="stuck">再挑战 ${DF[LV.TIERS[stuck]].name}</button>`:''}${kd?'<button class="btn" id="other">🎲 换一个游戏</button>':''}<button class="btn ${next||kd&&!all?'':'primary'}" id="again">${kd?`从 ${DF[LV.TIERS[game.tier]].name} 再来`:'再来一局'}</button><button class="btn" id="lobby">回到房间</button></div></footer>
      <div id="who" class="rz-who hidden"><div class="who"><div class="row" style="justify-content:space-between;margin:0"><h3 style="margin:0">学生表现</h3><button class="btn" id="whoX">关闭 ✕</button></div>
        <p class="msgs">第一次就答对＝每题第一次作答对了几题（最接近真实程度）；订正＝第一次错、后来答对的题；还不会＝第一次错、之后也没答对（题号）。机器人不列出。</p>
        <table><tr><th>名次</th><th>名字</th><th>分数</th><th>第一次就答对</th><th>一共答对</th><th>答错</th><th>订正</th><th>还不会的题</th><th>${lvl?'踩灭格子':'站对'}</th><th>被烫</th></tr>
        ${real.map(p=>`<tr><td>${p.rank}</td><td>${esc(p.name)}</td><td>${p.score}</td><td>${p.firstOk}/${p.firstN} <small>${pct(p)}</small>${p.firstN&&p.firstN<5?' <small class="few">资料少</small>':''}</td><td>${p.right}</td><td>${p.wrong}</td><td>${p.fixed}</td><td>${p.still.map(i=>i+1).join('、')||'—'}</td><td>${p.safe}</td><td>${p.burns}</td></tr>`).join('')||'<tr><td colspan="10">（只有机器人）</td></tr>'}</table>
        <button class="btn" id="copy">复制表格（可贴到 Excel）</button> <span class="msgs" id="copied"></span></div></div></div>`;
    const rz=$('#end .rz'),later=(s,n)=>setTimeout(()=>{if(game.end===e&&rz.isConnected)G.sfx[n]();},s*1000),page=k=>{clearTimeout(nextPage);rz.dataset.page=k;rz.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.page===k));
      if(k==='rank'&&!e.ranked){e.ranked=true;rz.classList.add('ranking');later(0.3+(N-1)*gap,'safe');}
      if(k==='aw'&&!e.turned){e.turned=true;rz.classList.add('turning');e.awards.forEach((_,i)=>later(0.5+i*1.1,'flip'));}};
    rz.querySelector('nav').onclick=ev=>{const b=ev.target.closest('[data-page]');if(b)page(b.dataset.page);};
    const ledges=!lvl?[]:kd?LV.TIERS.map((k,i)=>({name:DF[k].name,stars:e.stars[i]||0,won:e.won.includes(i+1)})):e.lvs.map((l,i)=>({name:LV.LEVELS[l]?.name||'',stars:e.stars[i]||0,won:e.won.includes(i+1)}));
    finale=window.LavaResults.show(e,{ledges,flag:className(),sfx:n=>G.sfx[n]?.(),
      onReveal:p=>{const li=rz.querySelector(`[data-i="${e.players.indexOf(p)}"]`);if(li&&!li.classList.contains('on')){li.classList.add('on');li.innerHTML=`<em data-r="${p.rank}">${p.rank}</em>${rowIn(p)}`;}},
      onDone:()=>{rz.classList.add('done');if(lvl)$('#rzHead').textContent=head;if(!lvl&&anyScore){const w=e.players.filter(p=>p.rank===1);$('#rzHead').textContent=w.length>1?'并列第一！':`${w[0].name} 赢了！`;}
        if(!e.shown){e.shown=true;dirty=true;const go=(k,ms,then)=>{nextPage=setTimeout(()=>{if(game.end===e&&game.ph==='end'){page(k);then?.();}},ms);},aw=ms=>{if(e.awards.length)go('aw',ms);};if(anyScore)go('rank',5000,()=>aw(11000));else aw(5000);}}});
    page('res');if(quiet||e.shown||matchMedia('(prefers-reduced-motion:reduce)').matches)finale.skip();
    $('#end').classList.remove('hidden');$('#skipShow').onclick=()=>finale.skip();
    if(next)$('#next').onclick=()=>{setDiff(next);startGame();};
    if(kd&&!all)$('#stuck').onclick=()=>{const keep=game.tier;game.tier=stuck;startGame();game.tier=keep;};
    if(kd)$('#other').onclick=()=>{setKind(anyKind());setTier(0);startGame();};
    $('#again').onclick=()=>startGame();$('#lobby').onclick=()=>{clearTimeout(nextPage);game.toLobby();snapNow();view();};
    $('#mine').onclick=()=>$('#who').classList.remove('hidden');$('#whoX').onclick=()=>$('#who').classList.add('hidden');
    $('#copy').onclick=async()=>{const tsv=G.resultTable(e);try{await navigator.clipboard.writeText(tsv);$('#copied').textContent='已复制';}
      catch{const ta=document.createElement('textarea');ta.value=tsv;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');$('#copied').textContent='已复制';}catch{}ta.remove();}};
  }
  const rowIn=p=>`<i class="face" style="${face(p.av)}"></i><b>${esc(p.name)}</b><span>${p.score}</span>`;
  function save(){
    const e=game.end;if(!e||e.outcome==='stop'&&!e.tally.right)return;
    try{const list=JSON.parse(localStorage.getItem('lumi-lava-results')||'[]');
      list.push({at:Date.now(),game:'floor-is-lava',mode:e.mode,diff:e.df,kind:e.kind||0,won:e.won,cleared:e.cleared,room:code,outcome:e.outcome,questions:game.qs.map(q=>q.text),
        players:e.players.filter(p=>!p.bot).map(({bot,col,...p})=>p),hard:e.hard});
      localStorage.setItem('lumi-lava-results',JSON.stringify(list.slice(-10)));}catch{}
  }
  function showLast(){
    let list=[];try{list=JSON.parse(localStorage.getItem('lumi-lava-results')||'[]');}catch{}
    $('#lastResults').textContent=list.length?`这台电脑记着最近 ${list.length} 局的结果（之后会加「存进微光」）。`:'';
  }

  /* ── The referee keeps ticking even if this tab is behind another window (a worker drives it). ── */
  let last=performance.now(),lastSweep=0;
  function step(){
    const now=performance.now();let dt=Math.min(1000,now-last);last=now;
    while(dt>0){const s=Math.min(dt,50);game.tick(s);dt-=s;}
    if(game.ph!==lastPh){const was=lastPh;lastPh=game.ph;phaseChanged(was,game.ph);dirty=true;}
    if(game.id!==lastGid){lastGid=game.id;dirty=true;}
    // the coming stop and its tiles go to the phones as soon as they may be told (LEAD ms ahead), and at every stage
    const r=game.round,stg=game.ph==='play'?game.stage():'';
    if(stg!==lastStage){lastStage=stg;dirty=true;}
    if(r&&leadSent!==r.n&&game.ct>=r.stop-C.LEAD){leadSent=r.n;snapNow();}
    const L=game.L,lk=L?[L.id,L.st,L.w,L.an,L.qt,L.hp,L.nq,L.rk,L.gate,L.op,L.gd,L.nx,L.pr].join():'';if(lk!==lastL){lastL=lk;dirty=true;}
    let [minGap,every]=G.snapGaps(phones());if(L&&phones()>12)minGap=every;   // (phones send more in 闯关)
    const live=game.ph!=='lobby'&&game.ph!=='end';
    if((dirty&&now-lastSnap>=minGap)||now-lastSnap>=(live?every:1000))snapNow();
    if(code&&now-lastAnnounce>2000){lastAnnounce=now;net.push('lava-lobby','room',{room:code,n:phones(),ph:game.ph,hid:HID,v:VER});}
    if(now-lastSweep>1000){lastSweep=now;if(game.sweep()){dirty=true;if(game.ph==='lobby')drawPlayers();}}
    if(now-rateAt>=2000){const rate=Math.round((sent+recv)/((now-rateAt)/1000)),el=$('#rate');
      el.textContent=`≈ ${rate} 条/秒（上限 100）`;el.style.color=rate>85?'#ff8a9c':'';sent=recv=0;rateAt=now;}
  }
  try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'})));w.onmessage=step;}
  catch{setInterval(step,33);}

  /* ── The big screen ── */
  const cv=$('#cv'),ctx=cv.getContext('2d');
  function resize(){const dpr=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;}
  addEventListener('resize',resize);resize();
  const setHtml=(el,h)=>{if(el.innerHTML!==h)el.innerHTML=h;};
  const IT=window.LavaStage.ITEMS,TW=window.LavaStage.TWISTS;
  const SND={claim:'claim',burn:'burn',revive:'revive',back:'back',item:'item',slip:'slip',whiff:'whiff',drop:'drop',lava:'lava',stop:'stop'};
  let lastFx=0,lastCount=-1,lastTick=0,bigAt=-1e9;
  const feed=[];const addFeed=html=>{feed.push({html,at:performance.now()});if(feed.length>4)feed.shift();};
  const who=id=>{const p=game.players.get(id);return p?`<b style="color:${colorOf(p)}">${esc(p.name)}</b>`:'?';};
  const shake=()=>{cv.classList.remove('shake');void cv.offsetWidth;cv.classList.add('shake');};
  function big(html){const el=$('#bigWord');el.innerHTML=html;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');bigAt=performance.now();}
  /* 闯关: the top bar, the level's card, the question of level 8, the call of level 6, and the sounds of what changed */
  let lvSt='',lvW='',lvGot='',lvHot='',lvCall='',lvEye='',lvPr=0,lvGate='',lvOp=0;const cue=LV.cues();
  function levelFrame(g,ph){
    const L=g.L;$('#skip').classList.toggle('hidden',!L);$('#lvCard').classList.toggle('hidden',L?.st!=='intro'||!!L.gate);
    $('#reveal').classList.toggle('hidden',!(L?.gate&&!L.op||L?.lv===8&&L.st==='go'&&!L.qt));if(L)$('#reveal').textContent=L.gate?'开门':'揭晓';$('#lvQ').classList.toggle('hidden',!(L?.lv===8&&L.st!=='win'&&L.st!=='fail'));
    if(!L){lvSt='';return;}
    const t=g.ct,D=LV.LEVELS[L.lv],s=LV.status(L,t),st=L.id+L.st+(L.st==='intro'&&L.gate?'g':''),w=L.id+'|'+L.w;
    if(st!==lvSt){lvSt=st;
      if(L.st==='intro'&&!L.gate){if(L.kd)G.sfx['tier'+(L.tr+1)]();else G.sfx.lvintro();}
      if(L.st==='go')G.sfx.go();
      if(L.st==='win'){G.sfx.lvwin();if(!L.sk)big(`<b>过关！</b>${stars(sum(L.star||[1]))}<small>${L.star?[1,2].filter(i=>!L.star[i]).map(i=>i===1?`${L.bn} 人次被烫，少一颗星`:'再快一点就多一颗星').join('<br>')||'完美！':''}</small>`);}
      if(L.st==='fail'){G.sfx.lvfail();shake();big(`<b>${L.late?'时间到！':'心用完了！'}</b><small class="long">${LV.miss(L,t)}<br>${L.kd&&g.fails()>=3?'三次都没过，看看成绩':'再来一次，会容易一点'}</small>`);}}
    if(w!==lvW){lvW=w;lvGot=L.got;if(L.w){G.sfx.wave();addFeed(`🌊 第 ${L.w+1} 波`);}}
    if(L.got!==lvGot){lvGot=L.got;if(L.lv!==4)G.sfx[L.lv===10?'hit':'step']();}
    if(g.ph==='play'&&cue(L,t,k=>G.sfx[k]())==='open')shake();
    const ek=L.lv===12&&L.st==='go'&&LV.live(L,t)?LV.eye(L,t).st:'';lvEye=ek;
    const op=L.op?Math.ceil((L.op-t)/1000):0;if(op!==lvOp){if(op>0)G.sfx.count();lvOp=op;}
    const pr=L.lv===13&&L.pr?L.pr[0]:0;if(pr>lvPr)G.sfx.press();lvPr=pr;
    if(L.st==='go'){
      const m=L.lv===10&&LV.slam(L,t),h=m?m.i+(m.hot?'h':'w'):'';if(h!==lvHot){lvHot=h;if(h){if(m.hot){G.sfx.slam();shake();}else if(m.i%3===0)G.sfx.roar();}}
      const c=s.call?s.text:'';if(c!==lvCall){lvCall=c;if(c){G.sfx[s.call.not?'callnot':'call']();big(`<b class="call" style="color:${s.call.col}">${s.call.sym} ${s.call.name}</b>`);}}}
    setHtml($('#clock'),L.kd?`<span class="tg t-${L.df}">${DF[L.df].name}</span>`:LV.title(L));$('#clock').classList.remove('hot');
    setHtml($('#phase'),g.ph==='pause'?'暂停中':`${esc(D.name)}${s.time?` · <span class="${s.time<10500&&L.st==='go'&&!L.gate?'hurry':''}">${mmss(s.time)}</span>`:''}`);
    setHtml($('#board'),`<span class="hearts ${L.hp<=3?'low':''}"><i>❤</i>${L.hp}</span><span class="lv-prog">${esc(s.text)}</span>${L.b?`<span class="boss-bar"><i style="width:${L.b[0]/L.b[1]*100}%"></i></span>`:''}`);
    $('#pause').textContent=g.ph==='pause'?'继续':'暂停';$('#count3').classList.add('hidden');
    setHtml($('#lvCard'),LV.cardHtml(L));
    if(L.q){const q=g.qs[L.q[0]],p=pack[L.q[0]];if($('#lvQ').dataset.q!==String(L.q[0])){$('#lvQ').dataset.q=String(L.q[0]);$('#lvQ').innerHTML=`${p?.img?`<img src="${esc(p.img)}" alt="">`:''}<p>${esc(q.text)}</p>`;}}
    const out=[...g.players.values()].filter(p=>p.out===1).length;
    const sn=LV.soon(L,t),late=[...g.players.values()].filter(p=>p.must&&!p.away&&!p.out).length;
    const show=L.gate?L.op?'<b>门开了！</b>准备…':`<b>答对一题，开门！</b> ${(L.gd||[0,1]).join('/')} 人答对 · 不限时`:L.st!=='go'?'':sn?`<b>${sn.text} ${Math.ceil(sn.left/1000)}</b>`:s.call?`<b>${s.call.sym} ${s.call.name}</b>${s.call.left?` ${(s.call.left/1000).toFixed(1)}`:' 🔥'}`:L.lv===8?L.an?`<b>答案是 ${'ABCDE'[L.an-1]}</b>`:L.qt?`<b>揭晓 ${Math.max(1,Math.ceil((L.qt-t)/1000))}</b>`:`站好了 <b>${(L.rdy||[0,0]).join('/')}</b> 人 · 不限时，全班站好就揭晓`:ek&&ek!=='shut'?`<b>${ek==='open'?'👁 别动！！':'眼睛要睁开了…停！'}</b>`:out?`${out} 人在答题复活`:late?`${late} 人还在答题，慢慢来`:'';
    setHtml($('#banner'),show);$('#banner').classList.toggle('hidden',!show);$('#banner').classList.toggle('hot',!!s.call||!!sn||ek==='open');$('#banner').classList.toggle('door',!!L.gate);
    const sec=L.st==='intro'&&!L.gate?Math.ceil((L.t0-t)/1000):0;if(sec!==lastTick){lastTick=sec;if(sec&&sec<=3)G.sfx.count();}
  }
  function frame(){
    requestAnimationFrame(frame);
    if($('#stage').classList.contains('hidden'))return;
    step();
    const g=game,now=performance.now(),ph=g.ph==='pause'?g.paused:g.ph,r=g.round,stg=g.ph==='play'||g.ph==='pause'?G.stage(r,g.ct):'';
    $('#stage').classList.toggle('over',g.ph==='end');
    if(g.ph==='end'&&finale)finale.draw(ctx,innerWidth,innerHeight,cv.width/innerWidth,now,64,innerHeight<620?64:76);
    else window.LavaStage.render(ctx,innerWidth,innerHeight,cv.width/innerWidth,{ct:g.ct,r,tiles:g.tiles,ps:[...g.players.values()],items:g.items,traps:g.traps,fx:g.fx,L:g.L,quiz:g.L?.q?g.qs[g.L.q[0]]:null},now,{top:g.L?.lv===8?64+$('#lvQ').offsetHeight:64,host:true});
    // the music plays while everyone runs, and stops dead when it is time to find a tile
    LA?.music(g.L?g.ph==='play'?LV.musicOf(g.L,lvEye==='open'):null:g.ph==='play'&&stg==='run'?(r?.last?'last':'main'):null);
    levelFrame(g,ph);
    for(const f of g.fx)if(f.id>lastFx){lastFx=f.id;
      if(g.L){   // 闯关
        if(f.k==='burn'){G.sfx[LV.burnSound(g.L,f.x,f.y)]();addFeed(`🔥 ${who(f.by)} 被烫到了 ${f.w?'-'+f.w:''}`);}
        if(f.k==='gate')G.sfx.gate();if(f.k==='open')G.sfx.open();
        if(f.k==='charge')G.sfx.charge();
        if(f.k==='heart'){G.sfx.heart();addFeed(`❤️ ${who(f.by)} 答对，全班 +1 颗心`);}
        if(f.k==='back'){G.sfx.revive();addFeed(`✨ ${who(f.by)} 答对了，回来了`);}
        if(f.k==='safe'&&(g.L.lv===4||g.L.lv===11))G.sfx.gold();
        if(f.k==='stone'){G.sfx.stone();addFeed(`🪨 ${who(f.by)} 答对，多一块石头`);}
        if(f.k==='redo'){G.sfx.lava();shake();big('<b>岩浆追上了！</b><small>再爬一次</small>');}
        continue;}
      if(SND[f.k])G.sfx[SND[f.k]]();
      if(f.k==='stop'){big(`<b>音乐停了！</b><small>快站上发亮的格子！${f.w?`<br>${TW[f.w]||''}`:''}</small>`);shake();}
      if(f.k==='round'){const [n,tw,lastR]=String(f.w).split('|');G.sfx[Number(lastR)?'last':'round']();addFeed(Number(lastR)?'🔥 <b>最后一轮！分数 ×2</b>':`第 ${n} 轮开始`);}
      if(f.k==='safe')G.sfx[Number(f.w)>=3?'gold':'safe']();
      if(f.k==='burn')addFeed(`🔥 ${who(f.by)} 被岩浆烫到`);
      if(f.k==='use'){G.sfx[f.w==='glove'?'punch':f.w]?.();if(f.w==='glove')shake();}
      if(f.k==='knock'){G.sfx.shove();addFeed(`💥 ${who(f.by)} 把 ${who(f.w)} 撞飞了`);}
      if(f.k==='drop')addFeed('😱 假格子熄灭了！');
      if(f.k==='revive')addFeed(`✨ ${who(f.by)} 答对了，回来了`);}
    setHtml($('#feed'),feed.filter(x=>now-x.at<7000).map(x=>`<p style="opacity:${Math.min(1,(7000-(now-x.at))/1000)}">${x.html}</p>`).join(''));
    if(g.L)return;
    if(ph==='end'){setHtml($('#clock'),'结果');$('#clock').classList.remove('hot');return;}
    // the top bar
    const left=G.lenMs(g.len)-g.ct;
    setHtml($('#clock'),ph==='count'?mmss(G.lenMs(g.len)):r?.last&&ph!=='end'?'最后一轮':mmss(left));
    setHtml($('#phase'),g.ph==='pause'?'暂停中':ph==='count'?'准备':ph==='end'?'结束':r?`第 ${r.n} 轮 · ${{run:'音乐中，自由跑',grab:'快站上格子！',lava:'岩浆！',cool:'岩浆退了'}[stg]||''}`:'');
    $('#clock').classList.toggle('hot',!!r?.last&&ph==='play');
    const best=[...g.players.values()].sort((a,b)=>(b.score||0)-(a.score||0)||a.seq-b.seq).slice(0,5);
    setHtml($('#board'),best.map((p,i)=>`<span class="rk" style="--c:${colorOf(p)}"><em>${i+1}</em><b>${esc(p.name)}</b>${p.score||0}</span>`).join(''));
    $('#pause').textContent=g.ph==='pause'?'继续':'暂停';
    // the countdown to the lava (big, in the middle), and how many still need a tile
    let show='';
    if(ph==='play'&&stg==='grab'){const lft=Math.max(0,(r.t1-g.ct)/1000),need=[...g.players.values()].filter(p=>!p.out&&(p.bot||!p.away)&&!p.tile).length;
      show=`<b>岩浆 ${lft.toFixed(1)}</b> 还有 ${need} 人没站好`;}
    else if(ph==='play'&&stg==='run'){const out=[...g.players.values()].filter(p=>p.out===1).length;show=out?`${out} 人在答题复活`:'';}
    setHtml($('#banner'),show);$('#banner').classList.toggle('hidden',!show);$('#banner').classList.toggle('hot',stg==='grab');
    if(g.ph==='play'&&r&&stg==='grab'){const sec=Math.ceil((r.t1-g.ct)/1000);if(sec!==lastTick&&sec<=3&&sec>0){lastTick=sec;G.sfx.tock();}}else lastTick=0;
    const c3=$('#count3');
    if(g.ph==='count'){const n=Math.max(1,Math.ceil(g.cd/1000));c3.classList.remove('hidden');
      if(n!==lastCount){lastCount=n;c3.textContent=n;c3.classList.remove('bump');void c3.offsetWidth;c3.classList.add('bump');G.sfx.count();}}
    else{c3.classList.add('hidden');lastCount=-1;}
  }

  /* ── Start: reopen this tab's room after a refresh, or take the first free number ── */
  let saved='';try{saved=sessionStorage.getItem('lumi-lava-code')||'';}catch{}
  if(/^\d{4}$/.test(saved))openCode(saved);else setTimeout(()=>openCode(G.pickRoom(inUse())),2300);
  drawPlayers();showLast();requestAnimationFrame(frame);
  if(qp.has('demo'))useQuestions(DEMO,'示范题目');
  if(local)Object.defineProperty(window,'__lava',{configurable:true,get:()=>game});   // test mode only
  const busy=()=>game.players.size>0||game.ph!=='lobby'||game.qs.length;
  const showUpdate=v=>{const el=$('#update');if(!el||!v||v===VER)return;el.classList.remove('hidden');
    $('#updateBtn').onclick=()=>{if(game.ph!=='lobby'&&game.ph!=='end'&&!confirm('还有一局在进行，现在更新会结束它。继续？'))return;
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);};};
  const ver=G.freshen(busy,showUpdate);if(ver)$('#ver').textContent='版本 '+ver;
  if(!local)setInterval(()=>G.latestVersion().then(showUpdate),10*60000);
})();
