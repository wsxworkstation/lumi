/* 喷漆大作战 — the teacher's console. This computer is the referee: it runs the game, keeps the answers (phones never
   get them), checks every answer, paints the floor and sends snapshots to the phones. The big screen shows the yard. */
(()=>{
  'use strict';
  const P=window.PaintGame,C=P.C,qp=new URLSearchParams(location.search),local=qp.has('local');
  const net=local?P.createLocalNet(Number(qp.get('lag'))||0,Number(qp.get('loss'))||0):P.createNet(window.STUDYLOG_CLOUD||{});
  const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // This page's own id (kept across a refresh). Phones only listen to the page whose room they picked.
  const HID=(()=>{let h='';try{h=sessionStorage.getItem('lumi-paint-hid')||'';}catch{}if(!/^[a-z0-9]{8}$/.test(h)){h=(Math.random().toString(36)+'00000000').slice(2,10);try{sessionStorage.setItem('lumi-paint-hid',h);}catch{}}return h;})();
  const VER=document.querySelector('meta[name="paint-version"]')?.content||'';
  P.pressFeedback();
  const PA=window.PaintAudio;let musicVol=0.4;
  try{const v=localStorage.getItem('lumi-paint-music-vol');if(v!==null&&Number(v)>=0&&Number(v)<=1)musicVol=Number(v);}catch{}
  PA?.setup({key:'lumi-paint-host-sound',music:musicVol});
  const game=P.createGame({check:(q,v)=>window.LumiQuiz.check(q,v)});
  try{const m=Number(localStorage.getItem('lumi-paint-len'));if(m>=C.MINUTES[0]&&m<=C.MINUTES[1])game.len=m;if(localStorage.getItem('lumi-paint-teams')==='3')game.setTeams(3);}catch{}
  // Opened from the computer's folder (file://…): students still need the website address.
  const joinUrl=/^https?:$/.test(location.protocol)?new URL('./',location.href).href:'https://wsxworkstation.github.io/lumi/paint/';
  $('#url').textContent=joinUrl.replace(/^https?:\/\//,'')+(local?'?local':'');
  const teamOf=t=>C.TEAMS[t]||C.TEAMS[0];

  /* ── The room ── */
  let code='',down='',up='',pack=[],botN=0,sent=0,recv=0,upRate=0,rateAt=performance.now(),lastSnap=0,dirty=false,lastAnnounce=0,lastPh='lobby';
  const needAt=new Map();
  const phones=()=>{let n=0;for(const p of game.players.values())if(!p.bot&&!p.away)n++;return n;};
  // Supabase counts the message we send plus one for every phone that receives it.
  const push=(event,payload)=>{if(code&&net.push(down,event,payload))sent+=1+phones();};
  function openCode(c){
    if(code){net.leave(down);net.leave(up);}
    code=c;down=`paint-${c}`;up=`paint-${c}-u`;lastAnnounce=0;
    net.join(down,()=>{});net.join(up,onUp);
    try{sessionStorage.setItem('lumi-paint-code',c);}catch{}
    $('#code').textContent=c;drawPlayers();
  }
  let upN=0;
  function onUp(ev,m){
    if(ev!=='u'||!m||!m.id)return;recv++;upN++;
    if(m.to&&m.to!==HID)return;   // a phone talking to another teacher page with the same room number
    if(m.k==='need'){const i=Number(m.q),at=needAt.get(i)||0;if(pack[i]&&performance.now()-at>800){needAt.set(i,performance.now());push('q',{items:[[i,pack[i]]],hid:HID});}return;}
    const before=game.players.size,p=game.input(m);
    if(p&&(m.k==='ans'||m.k==='join'||m.k==='bye'))dirty=true;
    if(game.ph==='lobby'&&(game.players.size!==before||m.k==='bye'||m.k==='join'))drawPlayers();
  }
  /* Room numbers start at 0001: listen for a moment, then take the smallest free one. A refresh keeps the number. */
  const others=new Map();
  const inUse=()=>new Set([...[...others].filter(([,o])=>Date.now()-o.at<6000&&o.ph!=='closed').map(([c])=>c),code].filter(Boolean));
  net.join('paint-lobby',(ev,p)=>{
    if(ev!=='room'||!p?.room||p.hid===HID)return;const c=String(p.room);others.set(c,{ph:p.ph,at:Date.now()});
    if(c===code&&p.ph!=='closed'&&p.hid&&p.hid<HID&&!game.players.size&&game.ph==='lobby')openCode(P.pickRoom(inUse()));
  });
  setInterval(()=>{$('#netWarn').classList.toggle('hidden',net.downFor()<4000);},1000);
  addEventListener('beforeunload',()=>{if(code){net.push(down,'closed',{hid:HID});net.push('paint-lobby','room',{room:code,n:0,ph:'closed',hid:HID});}});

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
  const showTeams=()=>$('#teams').querySelectorAll('button').forEach(b=>b.classList.toggle('on',Number(b.dataset.t)===game.nt));
  $('#teams').onclick=e=>{const b=e.target.closest('[data-t]');if(!b||game.ph!=='lobby')return;game.setTeams(Number(b.dataset.t));try{localStorage.setItem('lumi-paint-teams',String(game.nt));}catch{}showTeams();drawPlayers();dirty=true;};
  showTeams();
  const showLen=()=>$('#len').querySelectorAll('button').forEach(b=>b.classList.toggle('on',Number(b.dataset.l)===P.lenMs(game.len)/60000));
  $('#len').onclick=e=>{const b=e.target.closest('[data-l]');if(!b||game.ph!=='lobby')return;game.len=Number(b.dataset.l);try{localStorage.setItem('lumi-paint-len',String(game.len));}catch{}showLen();dirty=true;};
  showLen();
  const SOUND_TXT={all:'音乐＋音效',sfx:'只有音效',off:'静音'};
  const showSound=()=>{const m=PA?.mode||'all';$('#sound').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.m===m));$('#hsound').textContent=SOUND_TXT[m];};
  $('#sound').onclick=e=>{const b=e.target.closest('[data-m]');if(!b||!PA)return;PA.unlock();PA.mode=b.dataset.m;showSound();};
  $('#hsound').onclick=()=>{if(!PA)return;PA.unlock();PA.mode={all:'sfx',sfx:'off',off:'all'}[PA.mode];showSound();};
  $('#musicVol').value=Math.round(musicVol*100);
  $('#musicVol').oninput=e=>{musicVol=Number(e.target.value)/100;if(PA)PA.musicLevel=musicVol;try{localStorage.setItem('lumi-paint-music-vol',String(musicVol));}catch{}};
  $('#hear').onclick=()=>{if(!PA)return;PA.unlock();const on=!PA.playing;PA.music(on?'main':null);$('#hear').textContent=on?'停':'试听';};
  showSound();

  /* ── The teams ── */
  const addBots=n=>{for(let i=0;i<n&&game.players.size<C.MAX_PLAYERS;i++){botN++;game.join('bot'+botN,'机器人 '+botN,{bot:true});}drawPlayers();dirty=true;};
  $('#bot1').onclick=()=>addBots(1);$('#bot5').onclick=()=>addBots(5);
  $('#nobots').onclick=()=>{for(const p of [...game.players.values()])if(p.bot)game.kick(p.id);drawPlayers();dirty=true;};
  function drawPlayers(){
    const list=[...game.players.values()].sort((a,b)=>a.seq-b.seq);
    $('#pcount').textContent=list.length?`· ${list.length} 人`:'';
    const cols=[...Array(game.nt).keys()].map(t=>{const T=teamOf(t),mine=list.filter(p=>p.team===t);
      return `<div class="team-col" style="--tc:${T.color};--td:${T.dark}"><h3><i></i>${T.zh} <small>${T.en} · ${mine.length} 人</small></h3>
        <div class="chips">${mine.map(p=>`<div class="chip ${p.away?'off':''}"><button class="nm" data-move="${esc(p.id)}" title="换队">${esc(p.name)}</button>${p.lv?`<small>${esc(p.lv)}</small>`:''}<button class="x" data-kick="${esc(p.id)}" title="移除">✕</button></div>`).join('')||'<p class="empty">还没有人</p>'}</div></div>`;}).join('');
    $('#players').innerHTML=list.length?`<div class="team-cols n${game.nt}">${cols}</div>`
      :`<p class="empty">学生扫码、点房间 ${esc(code||'····')}、点自己的名字以后就会出现在这里，系统会自动分队。也可以先加机器人试玩。</p>`;
    $('#players').querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>{game.kick(b.dataset.kick);drawPlayers();snapNow();});
    $('#players').querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const p=game.players.get(b.dataset.move);if(!p||game.ph!=='lobby')return;p.team=(p.team+1)%game.nt;drawPlayers();snapNow();});
    $('#start').disabled=!(game.qs.length&&list.length);
    $('#startHint').textContent=!game.qs.length?'先选题目。':!list.length?'等学生加入。':'';
  }
  setInterval(()=>{if(game.ph==='lobby')drawPlayers();},2000);
  $('#start').onclick=()=>startGame();

  /* ── Game ── */
  function startGame(){if(!game.start())return;sendPack();snapNow();PA?.unlock();$('#hear').textContent='试听';view();}
  $('#pause').onclick=()=>{if(game.ph==='pause')game.resume();else game.pause();snapNow();};
  $('#stop').onclick=()=>{if(game.ph==='end')return;if(confirm('现在结束这一局？')){game.stop();snapNow();}};
  function snapNow(){lastSnap=performance.now();dirty=false;const s=game.snapshot();s.hid=HID;push('snap',s);}
  function view(){
    const inGame=game.ph!=='lobby';
    $('#setup').classList.toggle('hidden',inGame);$('#stage').classList.toggle('hidden',!inGame);
    $('#end').classList.add('hidden');if(game.ph==='end')showEnd(true);
    if(!inGame){PA?.music(null);drawPlayers();showLast();}
  }
  function phaseChanged(was,ph){
    if(ph==='end'){showEnd(false);save();}
    else if(ph==='play'&&was==='count')P.sfx.go();
    if(ph==='lobby'||was==='lobby')view();
  }

  /* ── Results: the winning team, every team's points and floor, who painted most in each team, who took most, the
     hardest questions, and (for the teacher) everyone's own numbers. Kept on this computer (last 10 games). ── */
  function showEnd(quiet){
    const e=game.end;if(!e)return;
    const real=e.players.filter(p=>!p.bot),pool=real.length?real:e.players,W=e.win>=0?teamOf(e.win):null;
    const pct=p=>p.firstN?Math.round(p.firstOk/p.firstN*100)+'%':'—';
    const top=Math.max(1,...e.scores);
    const rib=e.outcome==='stop'?['结束','GAME OVER']:W?[`${W.zh} 获胜！`,`${W.en} WINS`]:['平手！','DRAW'];
    const bars=e.scores.map((s,t)=>{const T=teamOf(t),cells=Math.round(e.counts[t]/e.free*100);
      return `<div class="tb ${t===e.win?'win':''}" style="--tc:${T.color};--td:${T.dark}"><b class="tn">${t===e.win?'👑 ':''}${T.zh}</b><div class="tt"><i style="width:${Math.round(s/top*100)}%"></i></div><b class="ts" data-n="${s}">0</b><small>最后占地 ${cells}%</small></div>`;}).join('');
    const mvps=[...Array(game.nt).keys()].map(t=>{const T=teamOf(t),best=pool.filter(p=>p.team===t).sort((a,b)=>b.cells-a.cells)[0];
      return best?`<section class="res-card mvp" style="--tc:${T.color}"><h3>${T.zh} 涂最多</h3><canvas class="res-sprayer" data-team="${t}" data-seq="${game.players.get(best.id)?.seq||0}"></canvas><p class="mvp-name">${esc(best.name)}</p><small>涂了 <b>${best.cells}</b> 格 · 抢了 <b>${best.steals}</b> 格</small></section>`:'';}).join('');
    const thief=pool.slice().sort((a,b)=>b.steals-a.steals)[0];
    $('#end').innerHTML=`<div class="res res-${e.outcome}" style="--wc:${W?W.color:'#ffd400'}">
      <div class="res-head"><div class="res-ribbon"><b>${rib[0]}</b><span>${rib[1]}</span></div>
        <h2 class="res-title">${e.outcome==='stop'?'老师结束了这一局':W?'占得最久的一队赢了！':'两队一样多分！'}</h2></div>
      <div class="res-bars">${bars}</div>
      <div class="res-row">${mvps}${thief&&thief.steals?`<section class="res-card thief"><h3>最会抢</h3><p class="mvp-name" style="--tc:${teamOf(thief.team).color}">${esc(thief.name)}</p><small>抢了别队 <b>${thief.steals}</b> 格</small></section>`:''}</div>
      ${e.hard.length?`<section class="res-card hard"><h3>最多人第一次答错的题 <small>上课可以讲这几题</small></h3>${e.hard.map((q,i)=>`<div class="hq"><em>${i+1}</em><p>${esc(q.text)}</p><span class="hbar"><i style="width:${Math.round(q.wrong/Math.max(1,q.n)*100)}%"></i></span><small>${q.wrong}/${q.n} 人第一次错</small></div>`).join('')}</section>`:''}
      <p class="res-class">全班答对 <b>${e.tally.right}</b> 题 · 一共涂了 <b>${e.tally.cells}</b> 格 · 抢了 <b>${e.tally.steals}</b> 格</p>
      <div class="res-actions"><button class="btn primary" id="again">再来一局</button><button class="btn" id="lobby">回到房间（换题目、换队）</button><button class="btn" id="mine">每个人的表现（老师看）</button></div>
      <div id="who" class="who hidden"><p class="msgs">第一次就答对＝每题第一次作答对了几题（最接近真实程度）；订正＝第一次错、后来答对的题；还不会＝第一次错、之后也没答对（题号）。机器人不列出。</p>
        <table><tr><th>名字</th><th>队</th><th>第一次就答对</th><th>一共答对</th><th>答错</th><th>订正</th><th>还不会的题</th><th>涂了几格</th><th>抢了几格</th><th>道具</th></tr>
        ${real.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<tr><td>${esc(p.name)}</td><td><i class="dot" style="background:${teamOf(p.team).color}"></i>${teamOf(p.team).zh}</td><td>${p.firstOk}/${p.firstN} <small>${pct(p)}</small>${p.firstN&&p.firstN<5?' <small class="few">资料少</small>':''}</td><td>${p.right}</td><td>${p.wrong}</td><td>${p.fixed}</td><td>${p.still.map(i=>i+1).join('、')||'—'}</td><td>${p.cells}</td><td>${p.steals}</td><td>${p.powers||0}</td></tr>`).join('')||'<tr><td colspan="10">（只有机器人）</td></tr>'}</table>
        <button class="btn" id="copy">复制表格（可贴到 Excel）</button><span class="msgs" id="copied"></span></div></div>`;
    // the points count up; the best sprayers walk on the spot
    const t0=performance.now();
    const count=()=>{const k=Math.min(1,(performance.now()-t0)/1200),ease=1-Math.pow(1-k,3);
      $('#end').querySelectorAll('.ts').forEach(b=>{b.textContent=Math.round(Number(b.dataset.n)*ease).toLocaleString();});if(k<1)requestAnimationFrame(count);};
    requestAnimationFrame(count);
    const spin=()=>{if($('#end').classList.contains('hidden'))return;const cvs=$('#end').querySelectorAll('.res-sprayer');if(!cvs.length)return;
      cvs.forEach(cv=>window.PaintStage.preview(cv,Number(cv.dataset.team),Number(cv.dataset.seq),performance.now()));requestAnimationFrame(spin);};
    requestAnimationFrame(spin);
    $('#end').classList.remove('hidden');
    $('#again').onclick=()=>startGame();$('#lobby').onclick=()=>{game.toLobby();snapNow();view();};
    $('#mine').onclick=()=>$('#who').classList.toggle('hidden');
    $('#copy').onclick=async()=>{const tsv=P.resultTable(e);try{await navigator.clipboard.writeText(tsv);$('#copied').textContent='已复制';}
      catch{const ta=document.createElement('textarea');ta.value=tsv;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');$('#copied').textContent='已复制';}catch{}ta.remove();}};
    if(!quiet){PA?.music(null);if(e.outcome!=='stop')PA?.jingle('win');}
  }
  function save(){
    const e=game.end;if(!e||e.outcome==='stop'&&!e.tally.right)return;
    try{const list=JSON.parse(localStorage.getItem('lumi-paint-results')||'[]');
      list.push({at:Date.now(),game:'spray-wars',room:code,outcome:e.outcome,win:e.win,scores:e.scores,teams:game.nt,questions:game.qs.map(q=>q.text),
        players:e.players.filter(p=>!p.bot).map(({bot,...p})=>p),hard:e.hard});
      localStorage.setItem('lumi-paint-results',JSON.stringify(list.slice(-10)));}catch{}
  }
  function showLast(){
    let list=[];try{list=JSON.parse(localStorage.getItem('lumi-paint-results')||'[]');}catch{}
    $('#lastResults').textContent=list.length?`这台电脑记着最近 ${list.length} 局的结果（之后会加「存进微光」）。`:'';
  }

  /* ── The referee keeps ticking even if this tab is behind another window (a worker drives it). ── */
  let last=performance.now(),lastSweep=0,planN=1;
  function step(){
    const now=performance.now();let dt=Math.min(1000,now-last);last=now;
    while(dt>0){const s=Math.min(dt,50);game.tick(s);dt-=s;}
    if(game.ph!==lastPh){const was=lastPh;lastPh=game.ph;phaseChanged(was,game.ph);dirty=true;}
    // the cloud's budget for this many phones (P.netPlan): how often phones send, snapshots go, how far behind the replay
    // runs. In a game it only grows (somebody joining late), so it doesn't swing when a phone drops out for a moment.
    const n=phones();planN=game.ph==='play'||game.ph==='pause'?Math.max(planN,n):n;
    const plan=P.netPlan(planN);if(plan.ug!==game.plan.ug||plan.dl!==game.plan.dl)game.setPlan(plan);
    // the gap between snapshots: the plan's, longer if the phones are sending more than planned (what they send counts too)
    const live=game.ph==='play'||game.ph==='count',gap=Math.max(plan.sg,P.snapGap(n,upRate));
    if((dirty&&n<=6&&now-lastSnap>=Math.max(180,gap*0.6))||now-lastSnap>=(live?gap:1000))snapNow();
    if(code&&now-lastAnnounce>2000){lastAnnounce=now;net.push('paint-lobby','room',{room:code,n:phones(),ph:game.ph,hid:HID,v:VER});}
    if(now-lastSweep>1000){lastSweep=now;if(game.sweep()){dirty=true;if(game.ph==='lobby')drawPlayers();}}
    // (the cloud counts a phone's message twice: sent, and received by this computer)
    if(now-rateAt>=2000){const secs=(now-rateAt)/1000,rate=Math.round((sent+2*recv)/secs),el=$('#rate');upRate=upN/secs;
      el.textContent=`≈ ${rate} 条/秒`;el.title='云端免费版上限约每秒 100 条';el.style.color=rate>92?'#ff8a9c':'';sent=recv=upN=0;rateAt=now;}
  }
  try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'})));w.onmessage=step;}
  catch{setInterval(step,33);}

  /* ── The big screen ── */
  const cv=$('#cv'),ctx=cv.getContext('2d');
  function resize(){const dpr=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;}
  addEventListener('resize',resize);resize();
  const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
  const setHtml=(el,h)=>{if(el.innerHTML!==h)el.innerHTML=h;};
  const heardBonk=new Set();let lastFx=0,lastCount=-1,lastTick=0,bannerTxt='',bannerUntil=0;
  function banner(html,ms=2600){bannerTxt=html;bannerUntil=performance.now()+ms;}
  function frame(){
    requestAnimationFrame(frame);
    if($('#stage').classList.contains('hidden'))return;
    const g=game,now=performance.now(),ph=g.ph==='pause'?g.paused:g.ph,moving=ph==='play'&&g.ph!=='pause';
    // (walked: moved in the last step of the replay; fx, fy: the way they last moved)
    // (powers that last: on the replay's clock, like everything on this screen; knocked: dizzy stars from the knock until
    //  2.5 s after they really stopped)
    const ps=[...g.players.values()].map(p=>{const mv=moving&&!!p.walked,pw=p.pw&&p.pw.until>g.T?p.pw.k:'',roll=pw==='roller';
      const stun=moving&&P.dazed(p.kt,p.dz,g.T);
      return {id:p.id,name:p.name,team:p.team,seq:p.seq,x:p.x,y:p.y,fx:p.fx??(p.team%2?-1:1),fy:p.fy??0.3,mv,paint:roll?C.PAINT.FULL:p.paint,painting:mv&&(roll||p.paint>=1),away:p.away&&!p.bot,pw,stun,
        goo:moving&&P.inSlime(g.slime,p.team,p.x,p.y,g.ct)};});
    window.PaintStage.render(ctx,innerWidth,innerHeight,cv.width/innerWidth,{grid:g.grid,ver:g.ver,nt:g.nt,players:ps,fx:g.fx,ct:g.ct,orbs:g.orbs,slime:g.slime,ev:g.ev,evT:g.T},now,{top:64,scale:1,shake:true});
    for(const f of g.fx)if(f.id>lastFx){lastFx=f.id;
      if(f.k==='lead'){const T=teamOf(Number(f.w));banner(`<b style="color:${T.color}">${T.zh}</b> 领先了！`);P.sfx.lead();}
      else if(f.k==='final'){banner('<b>最后 30 秒！</b> 大家走得更快了',3500);P.sfx.final();}
      else if(f.k==='ev'){banner({gold:'🎯 <b>金色地盘</b> 3 秒后出现：那里的格子 ×3 分',rain:'🔥 <b>狂喷时间</b> 3 秒后：10 秒颜料用不完',storm:'⛈️ <b>暴风雨</b> 3 秒后：走过的地方会被洗掉'}[f.w]||'',3500);P.sfx.event();}
      else if(f.k==='pick'){const k=String(f.w).split('|')[0],p=g.players.get(f.by);P.sfx.pick();
        if(p)banner(`<b style="color:${teamOf(p.team).color}">${esc(p.name)}</b> 拿到「${C.POWER_ZH[k]||k}」`,2000);
}
      else if(f.k==='orb')P.sfx.orb();
      else if(f.k==='bomb')P.sfx.bomb();
      else if(f.k==='rocket')P.sfx.rocket();else if(f.k==='firework')P.sfx.firework();else if(f.k==='supply')P.sfx.supply();
      else if(f.k==='throw')P.sfx.rocket();else if(f.k==='goo')P.sfx.slime();}
    // a knock is heard when the replay gets to it (its fx is made earlier, drawn then)
    for(const f of g.fx)if(f.k==='bonk'&&!heardBonk.has(f.id)&&g.ct>=f.at){heardBonk.add(f.id);String(f.w).split('|')[0]?P.sfx.bonk():P.sfx.whiff();}
    if(heardBonk.size>60)heardBonk.clear();
    PA?.music(g.ph==='play'||g.ph==='count'||g.ph==='pause'?(P.lenMs(g.len)-g.ct<=C.FINAL?'final':'main'):null);
    // the top bar: time left, every team's points and floor
    const left=P.lenMs(g.len)-g.ct;setHtml($('#clock'),mmss(left));
    setHtml($('#phase'),g.ph==='pause'?'暂停中':ph==='count'?'准备':ph==='end'?'结束':left<=C.FINAL?'最后冲刺':'');
    const top=Math.max(1,...g.score.slice(0,g.nt));
    setHtml($('#tbar'),[...Array(g.nt).keys()].map(t=>{const T=teamOf(t),pc=Math.round(g.counts[t]/g.L.free*100),lead=g.lead===t&&g.score[t]>=1;
      return `<div class="tscore ${lead?'lead':''}" style="--tc:${T.color};--td:${T.dark}"><span class="nm">${lead?'👑 ':''}${T.zh}</span><b>${Math.floor(g.score[t]).toLocaleString()}</b><div class="tt"><i style="width:${pc}%"></i></div><small>占地 ${pc}%</small></div>`;}).join(''));
    $('#pause').textContent=g.ph==='pause'?'继续':'暂停';
    const n=Math.ceil(left/1000);if(g.ph==='play'&&n<=10&&n>0&&n!==lastTick){lastTick=n;PA?.tick(n);}
    let b='';if(g.ph==='play'&&g.ct<6000)b='<b>开始！</b> 拖动走路 · 走过的地板变成你们队的颜色';else if(now<bannerUntil)b=bannerTxt;
    setHtml($('#banner'),b);$('#banner').classList.toggle('hidden',!b);
    const c3=$('#count3');
    if(g.ph==='count'){const k=Math.max(1,Math.ceil(g.cd/1000));c3.classList.remove('hidden');
      if(k!==lastCount){lastCount=k;c3.textContent=k;c3.classList.remove('bump');void c3.offsetWidth;c3.classList.add('bump');P.sfx.count();}}
    else{c3.classList.add('hidden');lastCount=-1;}
  }

  /* ── Start: reopen this tab's room after a refresh, or take the first free number ── */
  let saved='';try{saved=sessionStorage.getItem('lumi-paint-code')||'';}catch{}
  if(/^\d{4}$/.test(saved))openCode(saved);else setTimeout(()=>openCode(P.pickRoom(inUse())),2300);
  drawPlayers();showLast();requestAnimationFrame(frame);
  if(qp.has('demo'))useQuestions(DEMO,'示范题目');
  if(local||qp.has('debug'))Object.defineProperty(window,'__paint',{configurable:true,get:()=>game});   // test mode only: lets a script set up a situation
  const busy=()=>game.players.size>0||game.ph!=='lobby'||game.qs.length;
  const showUpdate=v=>{const el=$('#update');if(!el||!v||v===VER)return;el.classList.remove('hidden');
    $('#updateBtn').onclick=()=>{if(game.ph!=='lobby'&&game.ph!=='end'&&!confirm('还有一局在进行，现在更新会结束它。继续？'))return;
      const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q);};};
  const ver=P.freshen(busy,showUpdate);if(ver)$('#ver').textContent='版本 '+ver;
  if(!local)setInterval(()=>P.latestVersion().then(showUpdate),10*60000);
})();
