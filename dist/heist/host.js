/* 午夜怪盗 — the teacher's console. This computer is the referee: it runs the game, keeps the answers (phones never
   get them), checks every answer, moves every thief, decides every robbery and sends snapshots to the phones. The big
   screen shows the whole town. */
(()=>{
  'use strict';
  const G=window.HeistGame,C=G.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?G.createLocalNet(Number(qp.get('lag'))||0):G.createNet(window.STUDYLOG_CLOUD||{});
  const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // This page's own id (kept across a refresh). Phones only listen to the page whose room they picked.
  const HID=(()=>{let h='';try{h=sessionStorage.getItem('lumi-heist-hid')||'';}catch{}if(!/^[a-z0-9]{8}$/.test(h)){h=(Math.random().toString(36)+'00000000').slice(2,10);try{sessionStorage.setItem('lumi-heist-hid',h);}catch{}}return h;})();
  const VER=document.querySelector('meta[name="heist-version"]')?.content||'';
  G.pressFeedback();
  const HA=window.HeistAudio;let musicVol=0.4;
  try{const v=localStorage.getItem('lumi-heist-music-vol');if(v!==null&&Number(v)>=0&&Number(v)<=1)musicVol=Number(v);}catch{}
  HA?.setup({key:'lumi-heist-host-sound',music:musicVol});
  const game=G.createGame({check:(q,v)=>window.LumiQuiz.check(q,v)});
  try{const m=Number(localStorage.getItem('lumi-heist-len'));if(m>=C.MINUTES[0]&&m<=C.MINUTES[1])game.len=m;}catch{}
  // Opened from the computer's folder (file://…): students still need the website address.
  const joinUrl=/^https?:$/.test(location.protocol)?new URL('./',location.href).href:'https://wsxworkstation.github.io/lumi/heist/';
  $('#url').textContent=joinUrl.replace(/^https?:\/\//,'')+(local?'?local':'');
  const colorOf=p=>C.COLORS[p.col]||'#fff';

  /* ── The room ── */
  let code='',down='',up='',pack=[],botN=0,sent=0,recv=0,rateAt=performance.now(),lastSnap=0,dirty=false,lastAnnounce=0,lastPh='lobby',lastGid=0;
  const needAt=new Map();
  const phones=()=>{let n=0;for(const p of game.players.values())if(!p.bot&&!p.away)n++;return n;};
  // Supabase counts the message we send plus one for every phone that receives it.
  const push=(event,payload)=>{if(code&&net.push(down,event,payload))sent+=1+phones();};
  function openCode(c){
    if(code){net.leave(down);net.leave(up);}
    code=c;down=`heist-${c}`;up=`heist-${c}-u`;lastAnnounce=0;
    net.join(down,()=>{});net.join(up,onUp);
    try{sessionStorage.setItem('lumi-heist-code',c);}catch{}
    $('#code').textContent=c;drawPlayers();
  }
  function onUp(ev,m){
    if(ev!=='u'||!m||!m.id)return;recv++;
    if(m.to&&m.to!==HID)return;   // a phone talking to another teacher page with the same room number
    if(m.k==='need'){const i=Number(m.q),at=needAt.get(i)||0;if(pack[i]&&performance.now()-at>800){needAt.set(i,performance.now());push('q',{items:[[i,pack[i]]],hid:HID});}return;}
    const before=game.players.size,p=game.input(m);
    // walking changes are drawn from the regular snapshots; vaults, dashes and answers go out soon
    if(p&&m.k!=='hi'&&m.k!=='mv')dirty=true;
    if(game.ph==='lobby'&&(game.players.size!==before||m.k==='bye'||m.k==='join'))drawPlayers();
  }
  /* Room numbers start at 0001: listen for a moment, then take the smallest free one. A refresh keeps the number. */
  const others=new Map();
  const inUse=()=>new Set([...[...others].filter(([,o])=>Date.now()-o.at<6000&&o.ph!=='closed').map(([c])=>c),code].filter(Boolean));
  net.join('heist-lobby',(ev,p)=>{
    if(ev!=='room'||!p?.room||p.hid===HID)return;const c=String(p.room);others.set(c,{ph:p.ph,at:Date.now()});
    if(c===code&&p.ph!=='closed'&&p.hid&&p.hid<HID&&!game.players.size&&game.ph==='lobby')openCode(G.pickRoom(inUse()));
  });
  setInterval(()=>{$('#netWarn').classList.toggle('hidden',net.downFor()<4000);},1000);
  addEventListener('beforeunload',()=>{if(code){net.push(down,'closed',{hid:HID});net.push('heist-lobby','room',{room:code,n:0,ph:'closed',hid:HID});}});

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
  /* Send all questions (without answers) to the phones, in parts small enough for one message, spread out a little. */
  function sendPack(){
    let part=[],size=0;const parts=[];
    pack.forEach((q,i)=>{const n=JSON.stringify(q).length;if(part.length&&size+n>60000){parts.push(part);part=[];size=0;}part.push([i,q]);size+=n;});
    if(part.length)parts.push(part);
    const gap=Math.max(200,Math.round((phones()+1)*1000/40));
    parts.forEach((items,i)=>setTimeout(()=>push('q',{items,hid:HID}),i*gap));
  }

  /* ── Settings ── */
  const showLen=()=>$('#len').querySelectorAll('button').forEach(b=>b.classList.toggle('on',Number(b.dataset.l)===Number(game.len)));
  $('#len').onclick=e=>{const b=e.target.closest('[data-l]');if(!b||game.ph!=='lobby')return;game.len=Number(b.dataset.l);try{localStorage.setItem('lumi-heist-len',String(game.len));}catch{}showLen();};
  showLen();
  const SOUND_TXT={all:'音乐＋音效',sfx:'只有音效',off:'静音'};
  const showSound=()=>{const m=HA?.mode||'all';$('#sound').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.m===m));$('#hsound').textContent=SOUND_TXT[m];};
  $('#sound').onclick=e=>{const b=e.target.closest('[data-m]');if(!b||!HA)return;HA.unlock();HA.mode=b.dataset.m;showSound();};
  $('#hsound').onclick=()=>{if(!HA)return;HA.unlock();HA.mode={all:'sfx',sfx:'off',off:'all'}[HA.mode];showSound();};
  $('#musicVol').value=Math.round(musicVol*100);
  $('#musicVol').oninput=e=>{musicVol=Number(e.target.value)/100;if(HA)HA.musicLevel=musicVol;try{localStorage.setItem('lumi-heist-music-vol',String(musicVol));}catch{}};
  showSound();

  /* ── The thieves ── */
  const addBots=n=>{for(let i=0;i<n&&game.players.size<C.MAX_PLAYERS;i++){botN++;game.join('bot'+botN,'机器人 '+botN,{bot:true});}drawPlayers();dirty=true;};
  $('#bot1').onclick=()=>addBots(1);$('#bot5').onclick=()=>addBots(5);
  $('#nobots').onclick=()=>{for(const p of [...game.players.values()])if(p.bot)game.kick(p.id);drawPlayers();dirty=true;};
  function drawPlayers(){
    const list=[...game.players.values()].sort((a,b)=>a.seq-b.seq);
    $('#pcount').textContent=list.length?`· ${list.length} 人`:'';
    $('#players').innerHTML=list.length?`<div class="chips">${list.map(p=>`<div class="chip ${p.away?'off':''}" style="--c:${colorOf(p)}"><i></i><span>${esc(p.name)}</span>${p.lv?`<small>${esc(p.lv)}</small>`:''}<button data-kick="${esc(p.id)}" title="移除">✕</button></div>`).join('')}</div>`
      :`<p class="empty">学生扫码、点房间 ${esc(code||'····')}、点自己的名字以后就会出现在这里。也可以先加机器人试玩。</p>`;
    $('#players').querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>{game.kick(b.dataset.kick);drawPlayers();snapNow();});
    $('#start').disabled=!(game.qs.length&&list.length);
    $('#startHint').textContent=!game.qs.length?'先选题目。':!list.length?'等学生加入。':'';
  }
  setInterval(()=>{if(game.ph==='lobby')drawPlayers();},2000);
  $('#start').onclick=()=>startGame();

  /* ── Game ── */
  function startGame(){if(!game.start())return;sendPack();snapNow();HA?.unlock();view();}
  $('#pause').onclick=()=>{if(game.ph==='pause')game.resume();else game.pause();snapNow();};
  $('#stop').onclick=()=>{if(game.ph==='end')return;if(confirm('现在结束这一局？')){game.stop();snapNow();}};
  function snapNow(){lastSnap=performance.now();dirty=false;const s=game.snapshot();s.hid=HID;push('snap',s);}
  function view(){
    const inGame=game.ph!=='lobby';
    $('#setup').classList.toggle('hidden',inGame);$('#stage').classList.toggle('hidden',!inGame);
    $('#end').classList.add('hidden');if(game.ph==='end')showEnd(true);
    if(!inGame){drawPlayers();showLast();}
  }
  function phaseChanged(was,ph){
    if(ph==='end'){showEnd(false);save();}   // (the 今晚最精彩 replay was taken out: 「怪怪的」, 2026-12-03)
    else if(ph==='play'&&was==='count')G.sfx.go();
    if(ph==='lobby'||was==='lobby')view();
  }

  /* ── Results: the podium (top three thieves), the awards, the class's numbers, the hardest questions and (for the
     teacher) everyone's own numbers. Kept on this computer (last 10 games) until saving to Lumi exists. ── */
  function showEnd(quiet){
    const e=game.end;if(!e)return;
    const real=e.players.filter(p=>!p.bot),top=e.players.slice(0,3),th=e.players.find(p=>p.id===e.thief),op=e.players.find(p=>p.id===e.opener);
    const pct=p=>p.firstN?Math.round(p.firstOk/p.firstN*100)+'%':'—';
    const t=e.tally;
    const tile=(n,label)=>`<div class="st"><b data-n="${n}">0</b><small>${label}</small></div>`;
    const podium=[1,0,2].map(i=>top[i]).filter(Boolean).map(p=>`<div class="pod p${p.rank<=3?p.rank:3}" style="--c:${colorOf(p)}"><canvas class="pod-thief" data-col="${colorOf(p)}" data-bag="${Math.min(30,p.score)}" data-look="${p.av||0}"></canvas>
      <b>${esc(p.name)}</b><span class="gems"><i class="gem"></i>${p.score}</span><em>${p.rank}</em></div>`).join('');
    $('#end').innerHTML=`<div class="res">
      <div class="res-ribbon"><b>${e.outcome==='stop'?'结束':'行动结束'}</b><span>${e.outcome==='stop'?'GAME OVER':'HEIST OVER'}</span></div>
      <div class="podium">${podium}</div>
      <div class="res-stats">${tile(t.banked,'全班存进宝石')}${tile(t.opened,'打开保险箱')}${tile(t.steals,'抢劫次数')}${tile(t.right,'全班答对')}</div>
      <div class="res-row">
        ${th?`<section class="res-card award" style="--c:${colorOf(th)}"><h3>神偷</h3><p class="aw-name">${esc(th.name)}</p><small>一共抢到 <strong>${th.stole}</strong> 颗</small></section>`:''}
        ${op?`<section class="res-card award" style="--c:${colorOf(op)}"><h3>开锁王</h3><p class="aw-name">${esc(op.name)}</p><small>打开 <strong>${op.opened}</strong> 个保险箱</small></section>`:''}
      </div>
      ${e.hard.length?`<section class="res-card hard"><h3>最多人第一次答错的题 <small>上课可以讲这几题</small></h3>${e.hard.map((q,i)=>`<div class="hq"><em>${i+1}</em><p>${esc(q.text)}</p><span class="hbar"><i style="width:${Math.round(q.wrong/Math.max(1,q.n)*100)}%"></i></span><small>${q.wrong}/${q.n} 人第一次错</small></div>`).join('')}</section>`:''}
      <div class="res-actions"><button class="btn primary" id="again">再来一局</button><button class="btn" id="lobby">回到房间（换题目）</button><button class="btn" id="mine">每个人的表现（老师看）</button></div>
      <div id="who" class="who hidden"><p class="msgs">第一次就答对＝每题第一次作答对了几题（最接近真实程度）；订正＝第一次错、后来答对的题；还不会＝第一次错、之后也没答对（题号）。机器人不列出。</p>
        <table><tr><th>名次</th><th>名字</th><th>宝石</th><th>第一次就答对</th><th>一共答对</th><th>答错</th><th>订正</th><th>还不会的题</th><th>开锁</th><th>抢到</th><th>被抢</th></tr>
        ${real.map(p=>`<tr><td>${p.rank}</td><td>${esc(p.name)}</td><td>${p.score}</td><td>${p.firstOk}/${p.firstN} <small>${pct(p)}</small>${p.firstN&&p.firstN<5?' <small class="few">资料少</small>':''}</td><td>${p.right}</td><td>${p.wrong}</td><td>${p.fixed}</td><td>${p.still.map(i=>i+1).join('、')||'—'}</td><td>${p.opened}</td><td>${p.stole}</td><td>${p.lost}</td></tr>`).join('')||'<tr><td colspan="11">（只有机器人）</td></tr>'}</table>
        <button class="btn" id="copy">复制表格（可贴到 Excel）</button><span class="msgs" id="copied"></span></div></div>`;
    const t0=performance.now();
    const count=()=>{const k=Math.min(1,(performance.now()-t0)/1100),ease=1-Math.pow(1-k,3);
      $('#end').querySelectorAll('.st b').forEach(b=>{b.textContent=String(Math.round(Number(b.dataset.n)*ease));});if(k<1)requestAnimationFrame(count);};
    requestAnimationFrame(count);
    const spin=()=>{if($('#end').classList.contains('hidden'))return;const now=performance.now();
      $('#end').querySelectorAll('.pod-thief').forEach(cv=>window.HeistStage.preview(cv,cv.dataset.col,now,Number(cv.dataset.bag),window.HeistGame.look(cv.dataset.look)));requestAnimationFrame(spin);};
    $('#end').classList.remove('hidden');requestAnimationFrame(spin);
    $('#again').onclick=()=>{replaying?.end();startGame();};$('#lobby').onclick=()=>{game.toLobby();snapNow();view();};
    $('#mine').onclick=()=>$('#who').classList.toggle('hidden');
    $('#copy').onclick=async()=>{const tsv=G.resultTable(e);try{await navigator.clipboard.writeText(tsv);$('#copied').textContent='已复制';}
      catch{const ta=document.createElement('textarea');ta.value=tsv;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');$('#copied').textContent='已复制';}catch{}ta.remove();}};
    if(!quiet&&e.outcome!=='stop')G.sfx.win();
  }
  /* ── 今晚最精彩: before the results, the big screen replays the best robbery, the best escape and the last-second bank
     (slowed down), from the positions the game kept (engine.js highlight). ── */
  let replaying=null;
  function replay(list,done){
    const box=document.createElement('div');box.id='replay';
    box.innerHTML=`<div class="rp-head">今晚最精彩 <small id="rpN"></small></div><canvas id="rpCv"></canvas><div class="rp-cap" id="rpCap"></div><button class="btn rp-skip" id="rpSkip">跳过 ›</button>`;
    document.body.appendChild(box);
    const rc=box.querySelector('canvas'),c2=rc.getContext('2d'),SLOW=0.6,TAIL=1800;let i=-1,t0=0,stop=false;
    const end=()=>{if(stop)return;stop=true;box.remove();replaying=null;done();};
    box.querySelector('#rpSkip').onclick=end;
    const nm=id=>{const p=game.players.get(id)||game.end.players.find(p=>p.id===id);return p?p.name:'?';};
    const cap=h=>h.k==='steal'?`<b>最大一抢</b>：${who(h.by)} 抢走 ${who(h.vid)} ${h.n+h.bonus} 颗${h.bonus?'（含赏金）':''}`
      :h.k==='escape'?`<b>最惊险的逃脱</b>：${who(h.by)} 背着 ${h.n} 颗冲回安全屋`
      :`<b>最后一刻</b>：${who(h.by)} 在最后 ${Math.max(1,Math.ceil((G.lenMs(game.len)-h.at)/1000))} 秒存进 ${h.n} 颗`;
    const next=()=>{i++;if(i>=list.length){end();return;}const h=list[i];t0=performance.now();
      box.querySelector('#rpN').textContent=`${i+1} / ${list.length}`;box.querySelector('#rpCap').innerHTML=cap(h);};
    const draw=()=>{if(stop)return;requestAnimationFrame(draw);
      const h=list[i],F=h.frames;if(!F.length){next();return;}
      const dpr=Math.min(2,devicePixelRatio||1),w=rc.clientWidth,hh=rc.clientHeight;if(rc.width!==Math.round(w*dpr)){rc.width=Math.round(w*dpr);rc.height=Math.round(hh*dpr);}
      const span=h.at-F[0][0],el=(performance.now()-t0)*SLOW,ct=Math.min(h.at,F[0][0]+el)+Math.max(0,el-span);
      if(el>span+TAIL){next();return;}
      // the positions at ct, between two kept frames
      let a=F[0],b=F[0];for(const f of F){if(f[0]<=ct)a=f;if(f[0]>=ct){b=f;break;}}if(b[0]<ct)b=a;
      const k=b[0]>a[0]?(ct-a[0])/(b[0]-a[0]):0,bm=new Map(b[1].map(x=>[x[0],x]));
      const ps=a[1].map(x=>{const y=bm.get(x[0])||x,p=game.players.get(x[0])||{};const m=Math.hypot(y[1]-x[1],y[2]-x[2])>0.5;
        return {id:x[0],name:nm(x[0]),col:p.col||0,av:p.av||0,seq:p.seq||0,x:x[1]+(y[1]-x[1])*k,y:x[2]+(y[2]-x[2])*k,bag:x[3],fx:y[4],dx:m?1:0,lvl:1};});
      const fx=h.k==='steal'?[{id:1,k:'steal',x:h.x,y:h.y,at:h.at,by:h.by,w:`${h.vid}|${h.n}|${h.bonus}`}]:[{id:1,k:'bank',x:h.x,y:h.y,at:h.at,by:h.by,w:String(h.n)}];
      window.HeistStage.render(c2,w,hh,dpr,{ct,vs:game.vaults,ps,fx,ld:'',tr:[],dr:[],cr:[],ev:null,fs:-1},performance.now(),{me:h.by});};
    replaying={end};next();requestAnimationFrame(draw);
  }
  function save(){
    const e=game.end;if(!e||e.outcome==='stop'&&!e.tally.right)return;
    try{const list=JSON.parse(localStorage.getItem('lumi-heist-results')||'[]');
      list.push({at:Date.now(),game:'night-heist',room:code,outcome:e.outcome,questions:game.qs.map(q=>q.text),
        players:e.players.filter(p=>!p.bot).map(({bot,col,...p})=>p),hard:e.hard});
      localStorage.setItem('lumi-heist-results',JSON.stringify(list.slice(-10)));}catch{}
  }
  function showLast(){
    let list=[];try{list=JSON.parse(localStorage.getItem('lumi-heist-results')||'[]');}catch{}
    $('#lastResults').textContent=list.length?`这台电脑记着最近 ${list.length} 局的结果（之后会加「存进微光」）。`:'';
  }

  /* ── The referee keeps ticking even if this tab is behind another window (a worker drives it). ── */
  let last=performance.now(),lastSweep=0;
  function step(){
    const now=performance.now();let dt=Math.min(1000,now-last);last=now;
    while(dt>0){const s=Math.min(dt,50);game.tick(s);dt-=s;}
    if(game.ph!==lastPh){const was=lastPh;lastPh=game.ph;phaseChanged(was,game.ph);dirty=true;}
    if(game.id!==lastGid){lastGid=game.id;dirty=true;}   // a robbery, a bank, a vault: tell the phones soon
    const [minGap,every]=G.snapGaps(phones()),live=game.ph!=='lobby'&&game.ph!=='end';
    if((dirty&&now-lastSnap>=minGap)||now-lastSnap>=(live?every:1000))snapNow();
    if(code&&now-lastAnnounce>2000){lastAnnounce=now;net.push('heist-lobby','room',{room:code,n:phones(),ph:game.ph,hid:HID,v:VER});}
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
  const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
  const setHtml=(el,h)=>{if(el.innerHTML!==h)el.innerHTML=h;};
  let lastFx=0,lastCount=-1,bannerAt=-1e9,bannerTxt='';
  let lastTick=0;
  const SND={free:'free',copslip:'copslip',cuff:'cuff',spot:'whistle',steal:'steal',bank:'bank',open:'open',alarm:'alarm',last:'last',slip:'banana',busted:'busted',skill:'skill',event:'event',super:'gold'};
  const EVS=window.HeistStage.EVENTS,SN=window.HeistStage.SAFE_NAMES,GO={rain:'rain',super:'gold',sweep:'siren',dark:'dark'};
  // who robbed whom (the last few, at the side of the big screen), and a shake of the picture
  const feed=[];const addFeed=html=>{feed.push({html,at:performance.now()});if(feed.length>4)feed.shift();};
  const who=id=>{const p=game.players.get(id);return p?`<b style="color:${colorOf(p)}">${esc(p.name)}</b>`:'?';};
  const shake=()=>{cv.classList.remove('shake');void cv.offsetWidth;cv.classList.add('shake');};
  function bigHeist(html){let el=$('#bigHeist');if(!el){el=document.createElement('div');el.id='bigHeist';document.body.appendChild(el);}
    el.innerHTML=html;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}
  function frame(){
    requestAnimationFrame(frame);
    if($('#stage').classList.contains('hidden'))return;
    step();   // (the game moves on every frame the screen draws, not only 30 times a second: walking looked jerky)
    const g=game,now=performance.now(),ph=g.ph==='pause'?g.paused:g.ph;
    window.HeistStage.render(ctx,innerWidth,innerHeight,cv.width/innerWidth,{ct:g.ct,vs:g.vaults,ps:[...g.players.values()],cp:g.cops,fx:g.fx,ld:g.leader,bo:g.bounty,tr:g.traps,dr:g.drops,cr:g.cars,ev:g.ev,fs:g.final},now,{top:64,host:true});
    HA?.music(ph==='play'||ph==='count'?(g.final>=0?'fast':'main'):null);
    // the music follows the game: a guard chasing someone, the blackout; the last 10 s tick
    HA?.mood({chase:ph==='play'&&g.cops.some(c=>c.st===1&&(c.stun||0)<=g.ct),dark:ph==='play'&&g.ev?.k==='dark'&&g.ct>=g.ev.t0&&g.ct<g.ev.t1});
    if(g.ph==='play'){const sec=Math.ceil((G.lenMs(g.len)-g.ct)/1000);if(sec<=10&&sec>0&&sec!==lastTick){lastTick=sec;G.sfx[sec<=3?'tock':'tick']();}}
    for(const f of g.fx)if(f.id>lastFx){lastFx=f.id;if(SND[f.k])G.sfx[SND[f.k]]();
      if(f.k==='use'){if(f.w==='police'){G.sfx.siren();const p=g.players.get(f.by);bannerTxt=`<b><img class="b-ico" src="./img/sk-police.png" alt="">警车</b> ${esc(p?.name||'')} 叫了警车！看到红线快闪开`;bannerAt=now;}else G.sfx[f.w]?.();}
      if(f.k==='last'){bannerTxt=`<b>最后 60 秒！</b> 只剩${SN[Number(f.w)]}安全屋开着，宝石 ×2，门口不再保护`;bannerAt=now;}
      if(f.k==='evgo'&&GO[f.w])G.sfx[GO[f.w]]();
      if(f.k==='steal'){const [vid,n,b]=String(f.w).split('|'),tot=Number(n)+Number(b||0);addFeed(`${who(f.by)} 抢走 ${who(vid)} ${tot} 颗${Number(b)?'（赏金！）':''}`);
        // every robbery: a short slow-motion punch; a big one (or the bounty): big words and the 大劫案 sound
        cv.classList.remove('slowmo');void cv.offsetWidth;cv.classList.add('slowmo');
        if(tot>=C.BIG||Number(b)){G.sfx.bigheist();bigHeist(`${Number(b)?'赏金到手！':'大劫案！'}<small>${who(f.by)} 抢走 ${who(vid)} ${tot} 颗</small>`);}else shake();}
      if(f.k==='lvl'&&Number(f.w)===4)addFeed(`🔥 ${who(f.by)} 升到 Lv4`);
      if(f.k==='busted'){const [vid,n]=String(f.w).split('|');addFeed(`🚓 ${who(vid)} 被警车撞到${Number(n)?`，掉了 ${n} 颗`:''}`);shake();}
      if(f.k==='cuff')addFeed(`🚔 ${who(f.w)} 被警卫抓到`);
      if(f.k==='slip')addFeed(`🍌 ${who(f.w)} 踩到香蕉皮`);
      if(f.k==='super')addFeed(`🏦 ${who(f.by)} 打开超级金库 +${f.w}`);}
    setHtml($('#feed'),feed.filter(x=>now-x.at<7000).map(x=>`<p style="opacity:${Math.min(1,(7000-(now-x.at))/1000)}">${x.html}</p>`).join(''));
    // an event: big words and a countdown for 3 s, then a line while it runs
    const ev=g.ev,eb=$('#eventBig');let big='';
    if(ev&&ph==='play'&&g.ct<ev.t0){const E=EVS[ev.k];big=`<i>${E.ico}</i><b>${E.name}</b><em>${Math.ceil((ev.t0-g.ct)/1000)}</em><small>${E.tip}</small>`;}
    if(eb.dataset.h!==big){eb.dataset.h=big;eb.innerHTML=big;eb.classList.toggle('hidden',!big);}
    // the top bar: time left, the five richest thieves
    const left=G.lenMs(g.len)-g.ct;
    setHtml($('#clock'),mmss(ph==='count'?G.lenMs(g.len):left));
    setHtml($('#phase'),g.ph==='pause'?'暂停中':ph==='count'?'准备':ph==='end'?'结束':left<=C.LAST?'最后冲刺':'行动中');
    $('#clock').classList.toggle('hot',ph==='play'&&left<=C.LAST);
    const rich=[...g.players.values()].sort((a,b)=>(b.score||0)-(a.score||0)||a.seq-b.seq).slice(0,5);
    setHtml($('#board'),rich.map((p,i)=>`<span class="rk ${p.id===g.leader?'wanted':''}" style="--c:${colorOf(p)}"><em>${i+1}</em><b>${esc(p.name)}</b>${(p.lvl||1)>1?`<small class="lv lv${p.lvl}">Lv${p.lvl}</small>`:''}<i class="gem"></i>${p.score||0}</span>`).join(''));
    $('#pause').textContent=g.ph==='pause'?'继续':'暂停';
    let show=ph==='play'&&now-bannerAt<4500?bannerTxt:'';
    if(!show&&ph==='play'&&ev&&g.ct>=ev.t0){const E=EVS[ev.k];show=`<b>${E.ico} ${E.name}</b> ${E.tip} · ${Math.max(0,Math.ceil((ev.t1-g.ct)/1000))}`;}
    if(!show&&ph==='play'&&g.final>=0)show=`<b>只剩${SN[g.final]}安全屋开着</b> 宝石 ×2 · 门口不再保护`;
    setHtml($('#banner'),show);$('#banner').classList.toggle('hidden',!show);$('#banner').classList.toggle('hot',ph==='play'&&g.final>=0);
    const c3=$('#count3');
    if(g.ph==='count'){const n=Math.max(1,Math.ceil(g.cd/1000));c3.classList.remove('hidden');
      if(n!==lastCount){lastCount=n;c3.textContent=n;c3.classList.remove('bump');void c3.offsetWidth;c3.classList.add('bump');G.sfx.count();}}
    else{c3.classList.add('hidden');lastCount=-1;}
  }

  /* ── Start: reopen this tab's room after a refresh, or take the first free number ── */
  let saved='';try{saved=sessionStorage.getItem('lumi-heist-code')||'';}catch{}
  if(/^\d{4}$/.test(saved))openCode(saved);else setTimeout(()=>openCode(G.pickRoom(inUse())),2300);
  drawPlayers();showLast();requestAnimationFrame(frame);
  if(qp.has('demo'))useQuestions(DEMO,'示范题目');
  if(local)Object.defineProperty(window,'__heist',{configurable:true,get:()=>game});   // test mode only: lets a script set up a situation
  const busy=()=>game.players.size>0||game.ph!=='lobby'||game.qs.length;
  const showUpdate=v=>{const el=$('#update');if(!el||!v||v===VER)return;el.classList.remove('hidden');
    $('#updateBtn').onclick=()=>{if(game.ph!=='lobby'&&game.ph!=='end'&&!confirm('还有一局在进行，现在更新会结束它。继续？'))return;
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);};};
  const ver=G.freshen(busy,showUpdate);if(ver)$('#ver').textContent='版本 '+ver;
  if(!local)setInterval(()=>G.latestVersion().then(showUpdate),10*60000);
})();
