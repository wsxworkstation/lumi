/* 星环防线 — the teacher's console. This computer is the referee: it runs the game, keeps the answers (phones never
   get them), checks every answer, decides every hit and sends snapshots to the phones. The big screen shows the ring. */
(()=>{
  'use strict';
  const R=window.RescueGame,C=R.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?R.createLocalNet():R.createNet(window.STUDYLOG_CLOUD||{});
  const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // This page's own id (kept across a refresh). Phones only listen to the page whose room they picked.
  const HID=(()=>{let h='';try{h=sessionStorage.getItem('lumi-rescue-hid')||'';}catch{}if(!/^[a-z0-9]{8}$/.test(h)){h=(Math.random().toString(36)+'00000000').slice(2,10);try{sessionStorage.setItem('lumi-rescue-hid',h);}catch{}}return h;})();
  const VER=document.querySelector('meta[name="rescue-version"]')?.content||'';
  R.pressFeedback();
  const RA=window.RescueAudio;let musicVol=0.4;
  try{const v=localStorage.getItem('lumi-rescue-music-vol');if(v!==null&&Number(v)>=0&&Number(v)<=1)musicVol=Number(v);}catch{}
  RA?.setup({key:'lumi-rescue-host-sound',music:musicVol,preload:'all'});
  const game=R.createGame({check:(q,v)=>window.LumiQuiz.check(q,v)});
  try{const l=localStorage.getItem('lumi-rescue-len'),m={short:3,std:5,long:7}[l]??Number(l);if(m>=C.MINUTES[0]&&m<=C.MINUTES[1])game.len=m;const d=localStorage.getItem('lumi-rescue-diff');if(C.DIFF[d])game.diff=d;const b=localStorage.getItem('lumi-rescue-boss');if(C.BV[b]||b==='random')game.bossPick=b;}catch{}
  // Opened from the computer's folder (file://…): students still need the website address.
  const joinUrl=/^https?:$/.test(location.protocol)?new URL('./',location.href).href:'https://wsxworkstation.github.io/lumi/rescue/';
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
    code=c;down=`rescue-${c}`;up=`rescue-${c}-u`;lastAnnounce=0;
    net.join(down,()=>{});net.join(up,onUp);
    try{sessionStorage.setItem('lumi-rescue-code',c);}catch{}
    $('#code').textContent=c;drawPlayers();
  }
  function onUp(ev,m){
    if(ev!=='u'||!m||!m.id)return;recv++;upN++;
    if(m.to&&m.to!==HID)return;   // a phone talking to another teacher page with the same room number
    if(m.k==='need'){const i=Number(m.q),at=needAt.get(i)||0;if(pack[i]&&performance.now()-at>800){needAt.set(i,performance.now());push('q',{items:[[i,pack[i]]],hid:HID});}return;}
    const before=game.players.size,p=game.input(m);
    if(p&&m.k!=='hi')dirty=true;
    if(game.ph==='lobby'&&(game.players.size!==before||m.k==='bye'||m.k==='join'))drawPlayers();
  }
  /* Room numbers start at 0001: listen for a moment, then take the smallest free one. A refresh keeps the number. */
  const others=new Map();
  const inUse=()=>new Set([...[...others].filter(([,o])=>Date.now()-o.at<6000&&o.ph!=='closed').map(([c])=>c),code].filter(Boolean));
  net.join('rescue-lobby',(ev,p)=>{
    if(ev!=='room'||!p?.room||p.hid===HID)return;const c=String(p.room);others.set(c,{ph:p.ph,at:Date.now()});
    if(c===code&&p.ph!=='closed'&&p.hid&&p.hid<HID&&!game.players.size&&game.ph==='lobby')openCode(R.pickRoom(inUse()));
  });
  setInterval(()=>{$('#netWarn').classList.toggle('hidden',net.downFor()<4000);},1000);
  addEventListener('beforeunload',()=>{if(code){net.push(down,'closed',{hid:HID});net.push('rescue-lobby','room',{room:code,n:0,ph:'closed',hid:HID});}});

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
  /* Send all questions (without answers) to the phones, in parts small enough for one message. */
  function sendPack(){
    let part=[],size=0;const parts=[];
    pack.forEach((q,i)=>{const n=JSON.stringify(q).length;if(part.length&&size+n>60000){parts.push(part);part=[];size=0;}part.push([i,q]);size+=n;});
    if(part.length)parts.push(part);
    const gap=Math.max(200,Math.round((phones()+1)*1000/40));
    parts.forEach((items,i)=>setTimeout(()=>push('q',{items,hid:HID}),i*gap));
  }

  /* ── Settings ── */
  const showLen=()=>$('#len').querySelectorAll('button').forEach(b=>b.classList.toggle('on',Number(b.dataset.l)===R.lenMs(game.len)/60000));
  $('#len').onclick=e=>{const b=e.target.closest('[data-l]');if(!b||game.ph!=='lobby')return;game.len=Number(b.dataset.l);try{localStorage.setItem('lumi-rescue-len',String(game.len));}catch{}showLen();};
  showLen();
  const showDiff=()=>$('#diff').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.d===game.diff));
  $('#diff').onclick=e=>{const b=e.target.closest('[data-d]');if(!b||game.ph!=='lobby')return;game.diff=b.dataset.d;try{localStorage.setItem('lumi-rescue-diff',game.diff);}catch{}showDiff();};
  showDiff();
  // which boss comes at the end, and the test switch (straight to the boss, for the teacher trying it out)
  const showBoss=()=>$('#bosspick').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.b===game.bossPick));
  $('#bosspick').onclick=e=>{const b=e.target.closest('[data-b]');if(!b||game.ph!=='lobby')return;game.bossPick=b.dataset.b;try{localStorage.setItem('lumi-rescue-boss',game.bossPick);}catch{}showBoss();};
  showBoss();
  $('#testboss').onchange=()=>{if(game.ph==='lobby')game.test=$('#testboss').checked;else $('#testboss').checked=game.test;};
  const SOUND_TXT={all:'音乐＋音效',sfx:'只有音效',off:'静音'};
  const showSound=()=>{const m=RA?.mode||'all';$('#sound').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.m===m));$('#hsound').textContent=SOUND_TXT[m];};
  $('#sound').onclick=e=>{const b=e.target.closest('[data-m]');if(!b||!RA)return;RA.unlock();RA.mode=b.dataset.m;showSound();};
  $('#hsound').onclick=()=>{if(!RA)return;RA.unlock();RA.mode={all:'sfx',sfx:'off',off:'all'}[RA.mode];showSound();};
  $('#musicVol').value=Math.round(musicVol*100);
  $('#musicVol').oninput=e=>{musicVol=Number(e.target.value)/100;if(RA)RA.musicLevel=musicVol;try{localStorage.setItem('lumi-rescue-music-vol',String(musicVol));}catch{}};
  $('#hear').onclick=()=>{if(!RA)return;RA.unlock();const on=!RA.playing;RA.music(on?'main1':null);$('#hear').textContent=on?'停':'试听';};
  showSound();

  /* ── The defence team ── */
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
  function startGame(){if(!game.start())return;sendPack();snapNow();RA?.unlock();$('#hear').textContent='试听';view();}
  $('#pause').onclick=()=>{if(game.ph==='pause')game.resume();else game.pause();snapNow();};
  $('#stop').onclick=()=>{if(game.ph==='end')return;if(confirm('现在结束这一局？')){game.stop();snapNow();}};
  function snapNow(){lastSnap=performance.now();dirty=false;const s=game.snapshot();s.hid=HID;push('snap',s);}
  function view(){
    const inGame=game.ph!=='lobby';
    $('#setup').classList.toggle('hidden',inGame);$('#stage').classList.toggle('hidden',!inGame);
    $('#end').classList.add('hidden');if(game.ph==='end')showEnd(true);
    if(!inGame){RA?.music(null);drawPlayers();showLast();}
  }
  function phaseChanged(was,ph){
    if(ph==='end'){showEnd(false);save();}
    else if(ph==='play'&&was==='count')R.sfx.go();
    if(ph==='lobby'||was==='lobby')view();
  }

  /* ── Results: stars, the class's numbers, the best shots, who broke the Meteor King, the hardest questions,
     and (for the teacher) everyone's own numbers. Kept on this computer (last 10 games) until saving to Lumi exists. ── */
  const TITLE=e=>({win:'陨石王被击碎了！基地守住了！',breach:'陨石王撞上了基地……',lost:'基地被摧毁了……',stop:'老师结束了这一局'}[e.outcome]);
  function showEnd(quiet){
    const e=game.end;if(!e)return;
    const real=e.players.filter(p=>!p.bot),pool=real.length?real:e.players;
    const best=pool.filter(p=>p.hits>0).sort((a,b)=>b.hits-a.hits||b.kills-a.kills).slice(0,3);
    const fin=e.players.find(p=>p.id===e.finisher);
    // (2026-11-29: the plain white page looked ugly — now a victory screen: ribbon, stars popping in, number tiles that count up,
    //  the finisher's own turret, a podium, the hardest questions with red bars)
    const pct=p=>p.firstN?Math.round(p.firstOk/p.firstN*100)+'%':'—';
    const t=e.tally,acc=t.shots?Math.round(t.hits/t.shots*100):0,over=e.outcome!=='stop';
    const RIB={win:['胜利','VICTORY'],breach:['失败','DEFEAT'],lost:['失败','DEFEAT'],stop:['结束','GAME OVER']}[e.outcome];
    const stars=over?`<div class="res-stars">${[0,1,2].map(i=>`<i class="${i<e.stars?'on':''}" style="--d:${0.35+i*0.28}s"></i>`).join('')}</div>`:'';
    const extra=e.outcome==='breach'?`${C.BV[e.bv]?.n||'陨石王'}还剩 ${e.bossLeft}%`:e.outcome==='lost'?`撑到第 ${e.wave||1} 波`:'';
    const ICO={hull:'<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" fill="currentColor"/></svg>',
      kill:'<svg viewBox="0 0 24 24"><path d="M12 2l2.4 5.6L20 6l-2 5.6L22 14l-5.8.8L15 21l-3-4.6L9 21l-1.2-6.2L2 14l4-2.4L4 6l5.6 1.6z" fill="currentColor"/></svg>',
      acc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
      right:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>'};
    const tile=(k,n,unit,label,bar)=>`<div class="st st-${k}">${ICO[k]}<b data-n="${n}" data-u="${unit}">0${unit}</b><small>${label}</small>${bar!=null?`<i class="hb"><em style="width:${bar}%"></em></i>`:''}</div>`;
    const medal=['gold','silver','bronze'];
    $('#end').innerHTML=`<div class="res res-${e.outcome}">
      <div class="res-head"><img class="res-logo" src="./img/logo.png" alt="" onerror="this.remove()"><div class="res-ribbon"><b>${RIB[0]}</b><span>${RIB[1]}</span></div>${stars}
        <h2 class="res-title">${esc(TITLE(e))}</h2>${extra?`<p class="res-extra">${extra}</p>`:''}</div>
      <div class="res-stats">${tile('hull',e.hull,'%','基地剩',e.hull)}${tile('kill',t.kills,'','击碎敌人')}${tile('acc',acc,'%','命中率')}${tile('right',t.right,'','全班答对')}</div>
      <div class="res-row">
        ${fin?`<section class="res-card mvp" style="--c:${colorOf(fin)}"><h3>最后一击</h3><canvas class="res-turret" id="endTurret" data-col="${colorOf(fin)}"></canvas><p class="mvp-name">${esc(fin.name)}</p><small>击碎了陨石王</small></section>`:''}
        ${best.length?`<section class="res-card podium"><h3>命中最多</h3>${best.map((p,i)=>`<div class="pd ${medal[i]}" style="--c:${colorOf(p)}"><em>${i+1}</em><b>${esc(p.name)}</b><small>命中 <strong>${p.hits}</strong> · 击碎 <strong>${p.kills}</strong></small></div>`).join('')}</section>`:''}
      </div>
      ${e.hard.length?`<section class="res-card hard"><h3>最多人第一次答错的题 <small>上课可以讲这几题</small></h3>${e.hard.map((q,i)=>`<div class="hq"><em>${i+1}</em><p>${esc(q.text)}</p><span class="hbar"><i style="width:${Math.round(q.wrong/Math.max(1,q.n)*100)}%"></i></span><small>${q.wrong}/${q.n} 人第一次错</small></div>`).join('')}</section>`:''}
      <div class="res-actions"><button class="btn primary" id="again">再来一局</button><button class="btn" id="lobby">回到房间（换题目）</button><button class="btn" id="mine">每个人的表现（老师看）</button></div>
      <div id="who" class="who hidden"><p class="msgs">第一次就答对＝每题第一次作答对了几题（最接近真实程度）；订正＝第一次错、后来答对的题；还不会＝第一次错、之后也没答对（题号）。机器人不列出。</p>
        <table><tr><th>名字</th><th>第一次就答对</th><th>一共答对</th><th>答错</th><th>订正</th><th>还不会的题</th><th>开枪</th><th>命中</th><th>击碎</th></tr>
        ${real.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<tr><td>${esc(p.name)}</td><td>${p.firstOk}/${p.firstN} <small>${pct(p)}</small>${p.firstN&&p.firstN<5?' <small class="few">资料少</small>':''}</td><td>${p.right}</td><td>${p.wrong}</td><td>${p.fixed}</td><td>${p.still.map(i=>i+1).join('、')||'—'}</td><td>${p.shots}</td><td>${p.hits}</td><td>${p.kills}</td></tr>`).join('')||'<tr><td colspan="9">（只有机器人）</td></tr>'}</table>
        <button class="btn" id="copy">复制表格（可贴到 Excel）</button><span class="msgs" id="copied"></span></div></div>`;
    // the numbers count up; the finisher's turret turns and fires
    const t0=performance.now();
    const count=()=>{const k=Math.min(1,(performance.now()-t0)/1100),ease=1-Math.pow(1-k,3);
      $('#end').querySelectorAll('.st b').forEach(b=>{b.textContent=Math.round(Number(b.dataset.n)*ease)+b.dataset.u;});if(k<1)requestAnimationFrame(count);};
    requestAnimationFrame(count);
    const spin=()=>{const cv=$('#endTurret');if(!cv||$('#end').classList.contains('hidden'))return;window.RescueStage.preview(cv,cv.dataset.col,performance.now());requestAnimationFrame(spin);};
    requestAnimationFrame(spin);
    $('#end').classList.remove('hidden');
    $('#again').onclick=()=>startGame();$('#lobby').onclick=()=>{game.toLobby();snapNow();view();};
    $('#mine').onclick=()=>$('#who').classList.toggle('hidden');
    $('#copy').onclick=async()=>{const tsv=R.resultTable(e);try{await navigator.clipboard.writeText(tsv);$('#copied').textContent='已复制';}
      catch{const ta=document.createElement('textarea');ta.value=tsv;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');$('#copied').textContent='已复制';}catch{}ta.remove();}};
    if(!quiet){RA?.music(null);if(e.outcome!=='stop')RA?.jingle(e.outcome==='win'?'win':'lose');}
  }
  function save(){
    const e=game.end;if(!e||e.test||e.outcome==='stop'&&!e.tally.right)return;
    try{const list=JSON.parse(localStorage.getItem('lumi-rescue-results')||'[]');
      list.push({at:Date.now(),game:'star-ring',room:code,outcome:e.outcome,stars:e.stars,questions:game.qs.map(q=>q.text),
        players:e.players.filter(p=>!p.bot).map(({bot,col,...p})=>p),hard:e.hard});
      localStorage.setItem('lumi-rescue-results',JSON.stringify(list.slice(-10)));}catch{}
  }
  function showLast(){
    let list=[];try{list=JSON.parse(localStorage.getItem('lumi-rescue-results')||'[]');}catch{}
    $('#lastResults').textContent=list.length?`这台电脑记着最近 ${list.length} 局的结果（之后会加「存进微光」）。`:'';
  }

  /* ── The referee keeps ticking even if this tab is behind another window (a worker drives it). ── */
  let last=performance.now(),lastSweep=0,upRate=0,upN=0,upAt=performance.now();
  function step(){
    const now=performance.now();let dt=Math.min(1000,now-last);last=now;
    while(dt>0){const s=Math.min(dt,50);game.tick(s);dt-=s;}
    if(game.ph!==lastPh){const was=lastPh;lastPh=game.ph;phaseChanged(was,game.ph);dirty=true;}
    if(game.id!==lastGid){lastGid=game.id;dirty=true;}   // a new meteor, bullet or effect: tell the phones soon
    if(now-upAt>=1000){upRate=upRate*0.5+upN/((now-upAt)/1000)*0.5;upN=0;upAt=now;}   // what the phones send a second (smoothed; the cloud counts each twice: sent, and received here)
    const [minGap,every]=R.snapGaps(phones(),upRate*2),live=game.ph!=='lobby'&&game.ph!=='end';
    if((dirty&&now-lastSnap>=minGap)||now-lastSnap>=(live?every:1000))snapNow();
    if(code&&now-lastAnnounce>2000){lastAnnounce=now;net.push('rescue-lobby','room',{room:code,n:phones(),ph:game.ph,hid:HID,v:VER});}
    if(now-lastSweep>1000){lastSweep=now;if(game.sweep()){dirty=true;if(game.ph==='lobby')drawPlayers();}}
    if(now-rateAt>=2000){const rate=Math.round((sent+recv*2)/((now-rateAt)/1000)),el=$('#rate');
      el.textContent=`≈ ${rate} 条/秒`;el.style.color=rate>85?'#ff8a9c':'';sent=recv=0;rateAt=now;}
  }
  try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'})));w.onmessage=step;}
  catch{setInterval(step,33);}

  /* ── The big screen ── */
  const cv=$('#cv'),ctx=cv.getContext('2d');
  // (2026-12-01: a class of 30 found it laggy — the big screen keeps its drawing short so the referee isn't held up)
  const GOV=window.RescueStage.governor(2);let skipNext=false;
  function resize(){const dpr=GOV.dpr();cv.width=Math.round(innerWidth*dpr);cv.height=Math.round(innerHeight*dpr);}
  addEventListener('resize',resize);resize();
  const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
  const setHtml=(el,h)=>{if(el.innerHTML!==h)el.innerHTML=h;};
  let lastFx=0,lastCount=-1,lastTick=0,lastBullet=0,laserAt=0,waveAt=-1e9,bossAt=-1e9,fleetAt=-1e9,newAt=-1e9,newTxt='';
  // the new enemies say what to do on the big screen when they come
  function newEnemy(f,g){const who=g.players.get(f.by);
    newTxt=f.k==='rift'?'<b>时空裂缝</b> 10 秒内打碎它，不然怪陨石会冲出来！':f.k==='snake'?'<b>太空蛇</b> 一节一节打掉它！':f.k==='shield'?'<b>护盾机</b> 先打护盾机，陨石才打得动！':'<b>偷弹飞碟</b> 锁定 '+esc(who?who.name:'同学')+'，快帮忙打它！';newAt=performance.now();}
  const SND={ring:'ring',gold:'gold',warn:'warn',king:'king',wave:'wave',ufo:'ufo',fleet:'fleet',laser:'zap',blast:'blast',rage:'rage',orb:'orb',skill:'power',nova:'cannon',aliens:'fleet',warp:'warp',snake:'snake',shield:'shield',thief:'thief',steal:'steal',ice:'ice',chain:'chain',shock:'shock',rift:'rift',riftopen:'riftopen',riftok:'riftok',minirift:'rift',minipop:'warp',stare:'zap',ewave:'riftopen',bstop:'riftok',bjump:'warp',charge:'warn',minis:'ufo',tail:'snake',spout:'gold',gulp:'warp',spit:'riftopen',fish:'warp',dive:'thief'};
  // what each wave brings (the big words in the middle when it starts)
  // (2026-12-09) when a boss appears: a card in the middle for 3 s with its picture, name and its one rule
  const BOSS_CARD={king:['b','在它撞到基地前打碎它！'],rift:['rift-tear-2','越撕越开，张到最大就爆发！一直打它'],mother:['boss-mother','它充能时全班一起打，打断大炮！'],
    eye:['boss-eye-open','睁眼才打得到！闭眼时打旁边的能量球'],snake:['boss-snake-head','只打头！身体会挡子弹'],whale:['boss-whale','张嘴时别打，子弹会被吞掉！']};
  const bossCard=bv=>{const [pic,rule]=BOSS_CARD[bv]||BOSS_CARD.king;return `<img class="bimg" src="img/${pic}.png" alt="" onerror="this.remove()"><b class="in boss">${(R.C.BV[bv]||R.C.BV.king).n}</b><span>${rule}</span>`;};
  const WAVE_TXT={1:['WAVE 1','陨石来袭！'],2:['WAVE 2','飞碟、黑洞、太空蛇、冰冻、闪电、时空裂缝！'],3:['WAVE 3','外星舰队、护盾机、幽灵陨石来袭！']};
  /* The wave bar (1 · 2 · 3 · King, each filling up) and the big words: WAVE N when a wave starts, a countdown in the calm
     seconds before the next one. Shared look with the phones (they draw the same from the game clock). */
  function waves(g){
    const B=R.waveBounds(g.len),t=g.ct,segs=$('#waves').children,wi=R.waveInfo(t,g.len);
    for(let i=0;i<3;i++){const [s,e]=B[i],f=R.clamp((t-(i?s:0))/((e-(i?s:0))||1),0,1);segs[i].firstChild.style.width=f*100+'%';segs[i].classList.toggle('on',g.stage==='main'&&wi.wave===i+1);}
    segs[3].firstChild.style.width=g.stage==='main'?'0%':'100%';segs[3].classList.toggle('on',g.stage!=='main');
    let big='';const ph=g.ph==='pause'?g.paused:g.ph;
    if(ph==='play'&&g.stage==='main'){
      if(wi.calm){const n=Math.ceil(wi.left/1000),nx=wi.wave+1;big=`<small>${nx<=3?'下一波':'最后'}</small><b>${nx<=3?'WAVE '+nx:'陨石王'}</b><em>${n}</em>`;}
      else if(now()-waveAt<2600&&WAVE_TXT[g.wave]){const [a,b]=WAVE_TXT[g.wave];big=`<b class="in">${a}</b><span>${b}</span>`;}}
    else if(ph==='play'&&g.stage==='boss'&&now()-bossAt<2800)big=bossCard(g.bv);
    const el=$('#waveBig');if(el.dataset.h!==big){el.dataset.h=big;el.innerHTML=big;el.classList.toggle('hidden',!big);el.classList.toggle('calm',big.includes('<em>'));}
  }
  const now=()=>performance.now();let beatAt=0;
  function frame(){
    requestAnimationFrame(frame);
    if($('#stage').classList.contains('hidden'))return;
    if(skipNext){skipNext=false;return;}   // behind: every other frame, so the referee and the messages get their time
    const g=game,now=performance.now(),ph=g.ph==='pause'?g.paused:g.ph;
    window.RescueStage.render(ctx,innerWidth,innerHeight,cv.width/innerWidth,
      {ct:g.ct,hull:g.hull,st:g.stage,ms:g.ms,bs:g.bs,ps:[...g.players.values()].sort((a,b)=>a.seq-b.seq),fx:g.fx},now,{top:64,lite:GOV.lite(g.players.size)});
    const took=performance.now()-now;skipNext=took>16;if(GOV.track(took,now))resize();
    // a boss's danger moment (RescueStage.bossPressure): a low hum, a heartbeat when it is about to hit (faster and faster)
    {const RS=g.ph==='play'?window.RescueStage.bossPressure(g.ms,g.ct,[...g.players.values()].filter(p=>p.bot||!p.away).length):null;RA?.riftHum?.(RS?RS.hum:0,RS?RS.heat:0,false);
      if(RS&&RS.hot&&now-beatAt>620-360*RS.heat){beatAt=now;R.sfx.beat();}}
    // sounds: bursts and the ring being hit; lasers (at most a few a second, the class shoots a lot)
    for(const f of g.fx)if(f.id>lastFx){lastFx=f.id;if(f.k==='wave')waveAt=now;if(f.k==='fleet')fleetAt=now;if(f.k==='snake'||f.k==='shield'||f.k==='thief'||f.k==='rift')newEnemy(f,g);if(f.k==='king')bossAt=now;if(f.k==='bstop')R.sfx.big();
      if(SND[f.k])R.sfx[SND[f.k]]();else if(f.k==='boom')R.sfx[f.w==='b'||f.w==='l'?'big':'boom']();else if(f.k==='hit'&&Math.random()<0.5)R.sfx.hit();}
    for(const b of g.bs)if(b.id>lastBullet){lastBullet=b.id;if(now-laserAt>(b.lz?380:230)){laserAt=now;R.sfx[b.lz?'beam':'laser']();}}
    // music: the same song gets faster and fuller in waves 2 and 3; the Meteor King has its own
    RA?.music(g.ph==='play'||g.ph==='count'?(g.stage==='boss'||g.stage==='warn'?'boss':'main'+R.clamp(g.wave||1,1,3)):null);
    // the top bar
    setHtml($('#clock'),mmss(g.ct));
    const BN=C.BV[g.bv]?.n||'陨石王',hidden=g.bossPick==='random'&&g.stage!=='boss';
    const phase=g.ph==='pause'?'暂停中':ph==='count'?'准备':ph==='end'?'结束':g.stage==='boss'?BN:g.stage==='warn'?'警报':g.ct<C.WARM?'练习瞄准':`第 ${g.wave||1} 波`;
    setHtml($('#phase'),phase);waves(g);
    const hull=$('#mHull');hull.querySelector('i').style.width=R.clamp(g.hull,0,100)+'%';hull.querySelector('b').textContent=Math.ceil(g.hull)+'%';
    hull.className='meter'+(g.hull<=30?' low':g.hull<=60?' mid':'');
    setHtml($('#score'),String(g.tally.kills));
    $('#pause').textContent=g.ph==='pause'?'继续':'暂停';
    // the Meteor King's health and how long until it reaches the ring
    const B=g.boss&&g.ms.includes(g.boss)?g.boss:null,bb=$('#boss');bb.classList.toggle('hidden',!B);
    if(B)setHtml($('#bossName'),`${BN} ${C.BV[g.bv]?.e||''}`);
    if(B){bb.querySelector('i').style.width=(B.hp/B.max*100)+'%';setHtml($('#bossHp'),`${B.hp}/${B.max}`);setHtml($('#bossEta'),`撞击 ${mmss(B.t1-g.ct)}`);
      const n=Math.ceil((B.t1-g.ct)/1000);if(g.ph==='play'&&n<=10&&n>0&&n!==lastTick){lastTick=n;RA?.tick(n);}}
    let banner='';
    if(ph==='play'&&g.ct<C.WARM&&!g.test)banner='<b>练习瞄准</b> 手指拖动瞄准、放开发射 · 子弹打完就答题装弹';
    else if(g.stage==='warn')banner=`<b>⚠ 警报</b> ${hidden?'神秘 Boss':BN}正在接近基地！`;
    else if(g.stage==='boss'&&now-fleetAt<3500)banner=`<b>外星舰队</b> 来支援${BN}了！`;
    else if(g.stage==='boss'&&g.boss&&g.bv==='mother'&&Array.isArray(g.boss.cg))banner=`<b>母舰充能中</b> 3 秒内全班打中 ${g.boss.cg[1]} 发就能打断！`;
    else if(g.stage==='boss'&&g.boss&&g.bv==='eye'&&R.ePos(g.boss,g.ct).open&&g.ct-g.boss.t0>1500)banner='<b>魔眼睁开了</b> 快打！闭眼时打不到';
    else if(g.stage==='boss'&&g.boss&&g.bv==='whale'&&g.ms.some(m=>m.k==='j'&&m.dv&&g.ct>=m.dv-R.C.BV.whale.FISH.WARN))banner='<b>护卫小鱼冲过来了</b> 快打掉它，别让它撞基地！';
    else if(g.stage==='boss'&&g.boss&&g.bv==='whale'&&g.ct-g.boss.t0>2500&&g.ct-g.boss.t0<9000)banner='<b>太空鲸的护卫小鱼</b> 绕着它游、会挡子弹，先打开一个缺口！';
    else if(g.stage==='boss'&&g.boss&&g.bv==='whale'&&R.whaleAt(g.boss,g.ct).open)banner='<b>太空鲸张嘴了</b> 别往嘴巴打，子弹会被吞掉！';
    else if(g.stage==='boss'&&g.boss&&g.bv==='snake'&&g.ct-g.boss.t0<6000)banner='<b>太空巨蛇王</b> 只有头打得动，身体会挡子弹！';
    else if(g.stage==='boss'&&g.boss&&g.bv==='eye'&&g.ms.some(m=>m.k==='c'))banner='<b>能量球在变大</b> 满了会打基地，快打掉它！';
    else if(g.stage==='boss'&&g.boss&&g.bv==='rift'&&g.ct-g.boss.t0>1500&&R.C.BV.rift.BURST-((g.ct-g.boss.t0)%R.C.BV.rift.BURST)<3000)banner='<b>⚠ 裂缝要爆发了！</b> 准备清怪陨石！';
    else if(ph==='play'&&now-newAt<3500)banner=newTxt;
    setHtml($('#banner'),banner);$('#banner').classList.toggle('hidden',!banner);$('#banner').classList.toggle('hot',g.stage==='warn');$('#banner').classList.toggle('low',g.stage==='boss');
    const c3=$('#count3');
    if(g.ph==='count'){const n=Math.max(1,Math.ceil(g.cd/1000));c3.classList.remove('hidden');
      if(n!==lastCount){lastCount=n;c3.textContent=n;c3.classList.remove('bump');void c3.offsetWidth;c3.classList.add('bump');R.sfx.count();}}
    else{c3.classList.add('hidden');lastCount=-1;}
  }

  /* ── Start: reopen this tab's room after a refresh, or take the first free number ── */
  let saved='';try{saved=sessionStorage.getItem('lumi-rescue-code')||'';}catch{}
  if(/^\d{4}$/.test(saved))openCode(saved);else setTimeout(()=>openCode(R.pickRoom(inUse())),2300);
  drawPlayers();showLast();requestAnimationFrame(frame);
  if(qp.has('demo'))useQuestions(DEMO,'示范题目');
  if(local)Object.defineProperty(window,'__rescue',{configurable:true,get:()=>game});   // test mode only: lets a script set up a situation
  const busy=()=>game.players.size>0||game.ph!=='lobby'||game.qs.length;
  const showUpdate=v=>{const el=$('#update');if(!el||!v||v===VER)return;el.classList.remove('hidden');
    $('#updateBtn').onclick=()=>{if(game.ph!=='lobby'&&game.ph!=='end'&&!confirm('还有一局在进行，现在更新会结束它。继续？'))return;
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);};};
  const ver=R.freshen(busy,showUpdate);if(ver)$('#ver').textContent='版本 '+ver;
  if(!local)setInterval(()=>R.latestVersion().then(showUpdate),10*60000);
})();
