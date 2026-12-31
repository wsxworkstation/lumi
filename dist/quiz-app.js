/* Lumi student page: pick your form, tap your name, do the teacher's online practice.
   Every answer is checked in the cloud (students never receive the answers); a question must be right before the next one. */
(() => {
  'use strict';
  const cfg=window.STUDYLOG_CLOUD||{},root=document.querySelector('#quiz-app'),ME='lumi-student';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const read=()=>{try{return JSON.parse(localStorage.getItem(ME)||'null');}catch{return null;}};
  const save=v=>{try{v?localStorage.setItem(ME,JSON.stringify(v)):localStorage.removeItem(ME);}catch{}};
  async function rpc(name,body={}){
    const res=await fetch(`${cfg.url}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const json=await res.json().catch(()=>null);
    if(!res.ok)throw Error(json?.message||res.statusText);
    return json;
  }
  const brand=`<div class="brand"><img src="./assets/studylog-starloop-3d.png" alt=""><div><b><span class="wm-zh">微光</span> <span class="wm-en">Lumi</span></b><small>学生园地 · For students</small></div></div>`;
  const show=html=>{root.innerHTML=brand+html;window.scrollTo(0,0);};
  const homeBtn='<button class="link" id="home">← 首页 Home</button>';
  const onHome=()=>root.querySelector('#home')?.addEventListener('click',home);
  /* Live room list (games/lobby.js): refresh whichever screen shows it. */
  window.LumiLobby?.start(()=>{const n=window.LumiLobby.list().length,c=root.querySelector('#gcount'),g=root.querySelector('#games');
    if(c){c.textContent=n?`${n} 个房间开着`:'等老师开房间';c.classList.toggle('live',!!n);}
    if(g)g.innerHTML=window.LumiLobby.html('./')||'<p class="empty wait">等老师开房间…<br>Waiting for the teacher</p>';});
const oops=(retry)=>{show(`<p class="empty">连不上网络，请再试一次。<br>Cannot connect. Please try again.</p><button class="go" id="retry">再试一次 Try again</button>`);root.querySelector('#retry').onclick=retry;};
  const sortLevels=(a,b)=>a.level.localeCompare(b.level,undefined,{numeric:true});
  let portal=[];
  const viaSent=new Set();   // tell the teacher this student answered the normal way (once per practice per visit)

  async function start(){
    if(!cfg.url||!cfg.key){show('<p class="empty">还没有设置云端。</p>');return;}
    try{portal=(await rpc('lumi_portal')).sort(sortLevels);}catch{oops(start);return;}
    const me=read();
    if(!(me&&portal.some(p=>p.level===me.level&&p.students.some(s=>s.id===me.id))))save(null);
    if(location.hash==='#hw'&&read())return quizList();
    home();
  }
  /* Games a student plays alone with a practice: folder, name, line before / after handing in, line on the games page. Cover = <folder>/img/cover.webp. */
  const SOLO=[
    ['run','霓虹冲刺 Neon Dash','跑进对的门！跑完就交功课','已经交了，再跑一次刷纪录、赚金币','自己玩的跑酷，用你的线上练习来跑'],
    ['lift','末班电梯 Last Lift','废弃酒店！看清楚是人还是妖怪，救人、快关门，答完就交功课（可以选不吓人的）','已经交了，再搭一次，救更多人','电梯门一开：是人还是妖怪？救人、快关门！'],
    ['roach','节拍打蟑螂 Roach Beat','选一首歌，跟着拍子打蟑螂，答完就交功课','已经交了，再打一次，破自己的纪录','跟着音乐打蟑螂，有 9 首歌，用你的线上练习来玩']];
  const cover=(k,name)=>`<span class="solo-c ${k}"><img src="./${k}/img/cover.webp" alt="" onerror="this.remove()"><i>${name.split(' ')[0]}</i></span>`;
  /* First screen: two big doors, 功课 and 游戏. */
  function home(){
    const me=read(),n=window.LumiLobby?.list().length||0;
    show(`${me?`<div class="top"><span class="me">${esc(me.name)} · ${esc(me.level)}</span><button class="link" id="notme">不是我 Not me</button></div>`:''}<h1>今天要做什么？</h1><p class="sub">What would you like to do?</p>
      <div class="doors"><button class="door hw" id="goHw"><span class="d-ico">📚</span><b>功课</b><small>Homework</small><em>交功课 · 线上练习</em></button>
      <button class="door gm" id="goGm"><span class="d-ico">🎮</span><b>游戏</b><small>Games</small><em id="gcount" class="${n?'live':''}">${n?`${n} 个房间开着`:'等老师开房间'}</em></button></div>`);
    root.querySelector('#goHw').onclick=()=>read()?quizList():pickLevel();
    root.querySelector('#goGm').onclick=games;
    root.querySelector('#notme')?.addEventListener('click',()=>{save(null);home();});
  }
  function games(){
    show(`<div class="top">${homeBtn}</div><h1>🎮 游戏</h1><p class="sub">点老师的房间 · Tap your teacher's room</p><section id="games">${window.LumiLobby?.html('./')||'<p class="empty wait">等老师开房间…<br>Waiting for the teacher</p>'}</section>
      <h2 class="solo-h">自己玩 <small>Play on your own</small></h2><div class="solo-grid">${SOLO.map(([k,name,,,text])=>`<button class="solo" data-solo="${k}">${cover(k,name)}<span class="solo-t"><span><b>${name}</b><small>${text}</small></span><span class="pill">去练习</span></span></button>`).join('')}</div>`);
    onHome();root.querySelectorAll('[data-solo]').forEach(b=>b.onclick=()=>read()?quizList():pickLevel());
  }
  function pickLevel(){
    if(!portal.length){show(`<div class="top">${homeBtn}</div><h1>现在没有练习</h1><p class="sub">老师发布练习后，这里就会出现。<br>No practice yet.</p>`);onHome();return;}
    show(`<div class="top">${homeBtn}</div><h1>你是哪一年级？</h1><p class="sub">Choose your form</p><div class="grid">${portal.map(p=>`<button class="tile" data-level="${esc(p.level)}">${esc(p.level)}</button>`).join('')}</div>`);
    onHome();root.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>pickName(b.dataset.level));
  }
  function pickName(level){
    const seen=new Set(),students=(portal.find(p=>p.level===level)?.students||[]).filter(s=>!seen.has(s.id)&&seen.add(s.id)).sort((a,b)=>a.name.localeCompare(b.name));
    show(`<div class="top"><button class="link" id="back">← 年级 Form</button></div><h1>${esc(level)} · 点你的名字</h1><p class="sub">Tap your name</p><input class="search" id="find" placeholder="找名字 Search" autocomplete="off"><div class="list" id="names"></div>`);
    const box=root.querySelector('#names'),find=root.querySelector('#find');
    const draw=()=>{const k=find.value.trim().toLowerCase();const list=students.filter(s=>s.name.toLowerCase().includes(k));
      box.innerHTML=list.map(s=>`<button class="name" data-id="${esc(s.id)}">${esc(s.name)}</button>`).join('')||'<p class="empty">找不到这个名字，请问老师。</p>';
      box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{const s=students.find(x=>x.id===b.dataset.id);save({level,id:s.id,name:s.name});quizList();});};
    find.oninput=draw;draw();
    root.querySelector('#back').onclick=pickLevel;
  }
  async function quizList(){
    const me=read();if(!me)return pickLevel();
    let list,hws=[],owed=[];
    try{[list,hws,owed]=await Promise.all([rpc('lumi_student_quizzes',{p_level:me.level,p_student:me.id}),rpc('lumi_student_homework',{p_level:me.level,p_student:me.id}).catch(()=>[]),rpc('lumi_student_owed',{p_student:me.id}).catch(()=>[])]);}catch{oops(quizList);return;}
    const due=d=>{if(!d)return '';const [,m,day]=d.split('-').map(Number);return ` · ${m} 月 ${day} 日要交`;};
    const HW={none:['交功课','go'],new:['已交 · 等老师看','wait'],checked:['已交 · 等老师看','wait'],redo:['要订正','redo'],pass:['✓ 过关','done']};
    const hwCards=()=>hws.filter(h=>!inBox(h.id)).map(h=>{const [txt,cls]=HW[h.status||'none'];return `<button class="card hw" data-hw="${esc(h.id)}"><span class="ico">📷</span><span class="grow"><b>${esc(h.title)}</b><small>拍照交功课${due(h.due)}</small></span><span class="pill ${cls}">${txt}</span></button>`;}).join('');
    const qCards=()=>list.filter(q=>!inBox(q.id)).map(q=>`<button class="card" data-id="${esc(q.id)}"><span class="ico">📝</span><span class="grow"><b>${esc(q.title)}</b><small>${q.count} 题${due(q.due)}</small></span><span class="pill ${q.done?'done':''}">${q.done?'✓ 完成':q.step?`${q.step}/${q.count}`:'开始'}</span></button>`).join('');
    const md=d=>{const [,m,day]=String(d).split('-').map(Number);return m?`${m} 月 ${day} 日`:'';};
    // 欠的功课：能网上交的直接给按钮；已经拍照交了、等老师看的不再算欠
    const owing=(Array.isArray(owed)?owed:[]).map(o=>({...o,hw:hws.find(h=>h.id===o.h),qz:list.find(q=>q.id===o.q&&!q.done)})).filter(o=>!(o.s==='missing'&&o.hw?.status));
    const owedBtn=o=>o.hw&&o.hw.status!=='pass'?`<button class="pill go" data-hw="${esc(o.hw.id)}">📷 ${o.hw.status==='redo'?'订正':o.hw.status?'再交':'交功课'}</button>`:o.qz?`<button class="pill go" data-id="${esc(o.qz.id)}">📝 做练习</button>`:'<span class="pill half">带来给老师</span>';
    const owedBox=owing.length?`<div class="owed"><h2>你还欠的功课 <small>Homework you still owe · ${owing.length}</small></h2>${owing.map(o=>`<div class="owed-row"><span class="grow"><b>${esc(o.t)}</b><small>${esc(o.c||'')} · ${md(o.d)}${o.u?` · ${md(o.u)}要交`:''} · ${o.s==='incomplete'?'没写完':'还没交'}</small></span>${owedBtn(o)}</div>`).join('')}</div>`:'';
    const inBox=id=>owing.some(o=>(o.hw?.status!=='pass'&&o.hw?.id===id)||(!o.hw&&o.qz?.id===id));
    show(`<div class="top">${homeBtn}<button class="link" id="notme">不是我 Not me</button></div><p class="me-line"><span class="me">${esc(me.name)} · ${esc(me.level)}</span></p><h1>我的功课</h1><p class="sub">My homework</p>${owedBox}
      <div class="list">${hwCards()+qCards()||(owedBox?'':'<p class="empty">现在没有功课 🎉<br>Nothing to do right now.</p>')}</div>`);
    onHome();root.querySelector('#notme').onclick=()=>{save(null);pickLevel();};
    root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>chooseMode(list.find(q=>q.id===b.dataset.id)));
    root.querySelectorAll('[data-hw]').forEach(b=>b.onclick=()=>hwOpen(hws.find(h=>h.id===b.dataset.hw)));
  }
  /* 交功课: photos or a PDF go to Storage under a one-time folder from lumi_hw_slot, then lumi_hw_submit hands them in.
     The teacher (with Claude's help) marks it; notes show here only after the teacher passes it or sends it back. */
  const fileUrl=(n,open)=>window.LumiHwFile?window.LumiHwFile(n,open):`${cfg.url}/storage/v1/object/public/lumi-hw/${n}`;
  const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob);});
  const MAX_PAGES=15,MAX_BYTES=10*1024*1024;
  /* A PDF becomes one photo per page on the student's phone, so the teacher and Claude can write on it.
     pdf.js (vendor/pdf, 1.5 MB) is only fetched when a PDF is chosen; its extra fonts come from the CDN when a PDF needs them. */
  async function pdfPhotos(file,max,step){
    const base=new URL('./vendor/pdf/',document.baseURI).href,extra='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
    const lib=await import(base+'pdf.min.js');lib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.js';
    const task=lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,cMapUrl:extra+'cmaps/',cMapPacked:true,standardFontDataUrl:extra+'standard_fonts/'});
    try{
      const doc=await task.promise,out=[],n=Math.min(max,doc.numPages);
      for(let i=1;i<=n;i++){
        step(i,n);
        const page=await doc.getPage(i),one=page.getViewport({scale:1}),viewport=page.getViewport({scale:1600/Math.max(one.width,one.height)}),cv=document.createElement('canvas');
        cv.width=Math.round(viewport.width);cv.height=Math.round(viewport.height);
        await page.render({canvasContext:cv.getContext('2d'),viewport}).promise;
        const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.85));cv.width=cv.height=0;page.cleanup();
        if(!blob)throw Error('canvas');
        out.push(blob);
      }
      return {photos:out,left:doc.numPages-n};
    }finally{task.destroy();}
  }
  async function shrink(f){
    if(f.type==='application/pdf')return {blob:f,ext:'pdf'};
    try{const bmp=await createImageBitmap(f),k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),cv=document.createElement('canvas');
      cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);
      return {blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',0.8)),ext:'jpg'};}
    catch{return {blob:f,ext:(f.name.split('.').pop()||'jpg').toLowerCase()};}
  }
  function feedbackHtml(h){
    const fb=h.feedback;if(!fb)return '';
    const pass=h.status==='pass';
    return `<div class="fb ${pass?'pass':'redo'}"><div class="fb-head"><span class="fb-big">${pass?'🎉':'✏️'}</span><div><b>${pass?'过关！Well done!':'要订正 Please correct'}</b><small>${pass?'老师看过了，做得好。':'看下面的评语，改好再交一次。'}</small></div></div>
      ${fb.summary?`<p class="fb-sum">${esc(fb.summary)}</p>`:''}
      ${(fb.items||[]).length?`<ul class="fb-items">${fb.items.map(it=>`<li class="${it.ok?'ok':'no'}"><span class="mark">${it.ok?'✓':'✗'}</span><span><b>${esc(it.q||'')}</b>${it.note?` ${esc(it.note)}`:''}</span></li>`).join('')}</ul>`:''}</div>${markedHtml(h)}`;
  }
  /* The pages the teacher wrote on; tap = full screen, two fingers to zoom. */
  const markedPages=h=>LumiInk.has(h.feedback?.ink)?(h.files||[]).map((n,i)=>({src:fileUrl(n),i,n})).filter(f=>!/\.pdf$/i.test(f.n)&&LumiInk.has({[f.i]:h.feedback.ink[f.i]})):[];
  function markedHtml(h){const list=markedPages(h);return list.length?`<h2 class="mini">老师写的 Teacher's marks</h2><div class="marked">${list.map(f=>`<button type="button" data-marked="${f.i}" aria-label="第 ${f.i+1} 页，点一下放大">${LumiInk.photo(f.src,h.feedback.ink,f.i)}</button>`).join('')}</div>`:'';}
  const bindMarked=h=>root.querySelectorAll('[data-marked]').forEach(b=>b.onclick=()=>LumiInk.open({files:markedPages(h),ink:h.feedback.ink,start:Number(b.dataset.marked),title:h.title,readonly:true}));
  function thumbs(files){return `<div class="shots">${(files||[]).map((n,i)=>/\.pdf$/i.test(n)?`<a class="shot pdf" href="${esc(fileUrl(n,true))}" target="_blank" rel="noopener">📄<small>PDF</small></a>`:`<a class="shot" href="${esc(fileUrl(n,true))}" target="_blank" rel="noopener"><img src="${esc(fileUrl(n))}" alt="第 ${i+1} 页" loading="lazy"><i>${i+1}</i></a>`).join('')}</div>`;}
  function hwOpen(h,replace=false){
    const due=h.due?(()=>{const [,m,d]=h.due.split('-').map(Number);return `${m} 月 ${d} 日要交`;})():'';
    const head=`<div class="top"><button class="link" id="back">← 我的功课</button></div><h1>${esc(h.title)}</h1><p class="sub">${[h.subject,due].filter(Boolean).map(esc).join(' · ')||'拍照交功课 Hand in a photo'}</p>`;
    const waiting=(h.status==='new'||h.status==='checked')&&!replace;
    if(h.status==='pass'||waiting){
      show(head+(waiting?`<div class="fb wait"><div class="fb-head"><span class="fb-big">⏳</span><div><b>已经交了！Handed in</b><small>老师看过后，这里会显示评语。</small></div></div></div>`:feedbackHtml(h))
        +`<h2 class="mini">你交的 Your pages</h2>${thumbs(h.files)}${waiting?'<button class="ghost" id="again">交错了？重新交（换掉）</button>':''}`);
      root.querySelector('#back').onclick=quizList;bindMarked(h);
      const again=root.querySelector('#again');if(again)again.onclick=()=>hwOpen(h,true);
      return;
    }
    const pages=[];let busy=false;
    show(head+feedbackHtml(h)+`
      <div class="drop" id="drop"><div class="drop-art">📸</div><b>${h.status==='redo'?'拍下你的订正':'拍下你的功课'}</b><small>可以拍很多页，也可以交 PDF<br>Take photos of every page, or choose a PDF</small>
        <div class="drop-btns"><label class="big-btn cam">📷 拍照<input type="file" accept="image/*" capture="environment" hidden id="cam"></label><label class="big-btn pick">🖼️ 选照片 / PDF<input type="file" accept="image/*,application/pdf" multiple hidden id="pick"></label></div></div>
      <div class="pages" id="pages"></div>
      <button class="go send" id="send" disabled>交出去 Submit</button><div class="up" id="up" hidden><i></i></div><p class="msg" id="msg"></p>`);
    root.querySelector('#back').onclick=quizList;bindMarked(h);
    const box=root.querySelector('#pages'),send=root.querySelector('#send'),msg=root.querySelector('#msg');
    const draw=()=>{
      box.innerHTML=pages.map((p,i)=>`<div class="page">${p.url?`<img src="${p.url}" alt="">`:`<span class="pdf-ico">📄<small>${esc(p.file.name.slice(0,18))}</small></span>`}<i>${i+1}</i><button class="x" data-x="${i}" aria-label="拿掉第 ${i+1} 页">✕</button></div>`).join('');
      box.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const [p]=pages.splice(Number(b.dataset.x),1);if(p.url)URL.revokeObjectURL(p.url);draw();});
      send.disabled=busy||!pages.length;send.textContent=pages.length?`交出去 · ${pages.length} 页 Submit`:'交出去 Submit';
      root.querySelector('#drop').classList.toggle('has',pages.length>0);
    };
    const add=async files=>{
      if(busy)return;busy=true;
      const picks=root.querySelectorAll('.drop input');picks.forEach(x=>x.disabled=true);
      msg.textContent='';msg.className='msg';
      for(const f of files){
        if(pages.length>=MAX_PAGES){msg.textContent=`最多 ${MAX_PAGES} 页。`;msg.className='msg no';break;}
        const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name);
        if(!pdf&&!/^image\//.test(f.type)){msg.textContent='只可以交照片或 PDF。';msg.className='msg no';continue;}
        if(pdf){
          msg.textContent='正在打开 PDF…';
          try{
            const {photos,left}=await pdfPhotos(f,MAX_PAGES-pages.length,(i,n)=>{msg.textContent=`正在把 PDF 变成照片 ${i}/${n}…`;});
            for(const b of photos)pages.push({file:b,ready:true,url:URL.createObjectURL(b)});
            msg.textContent=left>0?`最多 ${MAX_PAGES} 页，PDF 最后 ${left} 页没有放进来。`:'';msg.className=left>0?'msg no':'msg';draw();continue;
          }catch(e){msg.textContent='';if(e?.name==='PasswordException'){msg.textContent='这个 PDF 有密码，请拍照交。';msg.className='msg no';continue;}
            if(e?.name==='InvalidPDFException'){msg.textContent='这个 PDF 坏了，打不开，请拍照交。';msg.className='msg no';continue;}}   // an old phone: hand in the PDF itself, as before
        }
        if(pdf&&f.size>MAX_BYTES){msg.textContent='这个 PDF 太大了（超过 10MB），请拍照交。';msg.className='msg no';continue;}
        pages.push({file:f,url:pdf?'':URL.createObjectURL(f)});
      }
      busy=false;picks.forEach(x=>x.disabled=false);draw();
    };
    ['cam','pick'].forEach(id=>{const inp=root.querySelector('#'+id);inp.onchange=()=>{add([...inp.files]);inp.value='';};});
    send.onclick=async()=>{
      const me=read(),bar=root.querySelector('#up'),fill=bar.querySelector('i');
      send.disabled=true;root.querySelectorAll('.drop input,.x').forEach(x=>x.disabled=true);bar.hidden=false;msg.className='msg';
      try{
        const slot=await rpc('lumi_hw_slot',{p_hw:h.id,p_student:me.id}),names=[];
        for(const [i,p] of pages.entries()){
          msg.textContent=`上传中 ${i+1}/${pages.length}…`;
          const b=p.ready?{blob:p.file,ext:'jpg'}:await shrink(p.file),ext=b.ext==='pdf'?'pdf':b.ext==='png'?'png':'jpg';let name=`${slot}/${i+1}.${ext}`;
          if(cfg.drive){ // the teacher's Google Drive (Apps Script checks the slot with Supabase, saves, and returns gd:<id>.<ext>)
            const res=await fetch(cfg.drive,{method:'POST',body:JSON.stringify({slot,ext,data:await b64(b.blob)})});
            const j=await res.json().catch(()=>({error:'UP'}));
            if(!res.ok||j.error||!j.name)throw Error(j.error||'UP');name=j.name;
          }else{
            const res=await fetch(`${cfg.url}/storage/v1/object/lumi-hw/${name}`,{method:'POST',headers:{apikey:cfg.key,'Content-Type':b.blob.type||'image/jpeg'},body:b.blob});
            if(!res.ok)throw Error(res.status===413?'BIG':'UP');
          }
          names.push(name);fill.style.width=`${(i+1)/pages.length*100}%`;
        }
        await rpc('lumi_hw_submit',{p_slot:slot,p_files:names});
        pages.forEach(p=>p.url&&URL.revokeObjectURL(p.url));
        celebrate(h.title,h.status==='redo');
      }catch(e){
        const m=String(e.message);
        msg.textContent=m.includes('LUMI_HW_CLOSED')?'老师已经关了这份功课。':m.includes('LUMI_HW_DONE')?'这份已经过关了，不用再交。':m.includes('LUMI_HW_MANY')?'今天交太多次了，明天再试。':m==='BIG'?'有一页太大了，请重新拍。':'没有交成功，请再按一次。';
        msg.className='msg no';bar.hidden=true;fill.style.width='0';send.disabled=false;root.querySelectorAll('.drop input,.x').forEach(x=>x.disabled=false);
      }
    };
  }
  function celebrate(title,redo){
    const bits=Array.from({length:28},(_,i)=>`<i style="--x:${(i*37)%100}vw;--d:${(i%7)*.12}s;--c:${['#ff6b9a','#ffc145','#4cc9f0','#7b6cff','#3ddc97'][i%5]};--r:${(i*53)%360}deg"></i>`).join('');
    show(`<div class="confetti" aria-hidden="true">${bits}</div><div class="done-box"><div class="tick"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M14 27l8 8 16-17"/></svg></div><h1>交好了！</h1><p class="sub">${esc(title)}<br>${redo?'订正交给老师了。':'功课交给老师了。'}老师看过后会有评语。<br>Handed in. Your teacher will check it.</p><button class="go" id="more">回到我的功课 Back</button></div>`);
    root.querySelector('#more').onclick=quizList;
  }
  /* 普通作答, 霓虹冲刺 (the running game in run/) 节拍打蟑螂 (the music game in roach/) or 末班电梯 (person or monster? in lift/): all hand the homework in. A finished practice can be run again for coins. */
  function chooseMode(q){
    if(q.run===false){if(q.done)return finished(q.id,q.title,true);return openQuiz(q.id);}   // the teacher turned the game off for this one
    const v=document.querySelector('meta[name="lumi-version"]')?.content||'';
    const tail=`${encodeURIComponent(q.id)}${v&&v!=='__V__'?`&v=${v}`:''}`;
    show(`<div class="top"><button class="link" id="back">← 我的功课</button></div><h1>${esc(q.title)}</h1><p class="sub">${q.count} 题 · 选一种方式 Choose how to do it</p>
      <div class="list">
        <button class="solo" id="plain">${cover('quiz','普通作答 Normal')}<span class="solo-t"><span><b>普通作答 Normal Quiz</b><small>${q.done?'已经交了，再练一次，不会改到功课':`不玩游戏，一题一题做，答完就交功课${q.step?`（做到 ${q.step}/${q.count}）`:''}`}</small></span><span class="pill go">GO</span></span></button>
        ${SOLO.map(([k,name,todo,again])=>`<a class="solo" href="./${k}/?quiz=${tail}">${cover(k,name)}<span class="solo-t"><span><b>${name}</b><small>${q.done?again:todo}</small></span><span class="pill go">GO</span></span></a>`).join('')}
      </div>`);
    root.querySelector('#back').onclick=quizList;
    root.querySelector('#plain').onclick=()=>openQuiz(q.id);
  }
  async function openQuiz(id){
    const me=read();let q;
    try{q=await rpc('lumi_quiz_start',{p_quiz:id,p_student:me.id});}catch{oops(()=>openQuiz(id));return;}
    q.again=q.done||q.step>=q.questions.length;   // handed in already: practise from the first question, the homework record stays as it is
    ask(id,q,q.again?0:q.step);
  }
  function ask(id,quiz,step){
    const me=read(),qs=quiz.questions,item=qs[step],total=qs.length;
    const letter=i=>'ABCDE'[i];
    const body=item.type==='fill'
      ?`<input class="fill" id="fill" autocomplete="off" placeholder="写答案 Your answer"><button class="go" id="send">确定 Check</button>`
      :`<div class="opts">${item.options.map((o,i)=>`<button class="opt" data-n="${i+1}"><span class="k">${letter(i)}</span><span>${esc(o)}</span></button>`).join('')}</div>${item.type==='multi'?'<button class="go" id="send" disabled>确定 Check</button>':''}`;
    show(`<div class="top"><button class="link" id="back">← 我的功课</button><small>${quiz.again?'再练一次 · ':''}${step+1} / ${total}</small></div><div class="bar"><i style="width:${step/total*100}%"></i></div>
      <p class="q">${esc(item.text)}</p>${item.image?`<img class="q-img" src="${esc(item.image)}" alt="">`:''}${item.type==='multi'?'<p class="sub">选出全部正确答案 Choose all correct answers</p>':''}${body}<p class="msg" id="msg"></p>`);
    root.querySelector('#back').onclick=quizList;
    const msg=root.querySelector('#msg');let busy=false;
    const via=()=>{if(viaSent.has(id))return;viaSent.add(id);rpc('lumi_quiz_via',{p_quiz:id,p_student:me.id,p_via:'quiz'}).catch(()=>{});};
    async function submit(answer,els){
      if(busy)return;busy=true;msg.textContent='';msg.className='msg';
      let r;try{r=await(quiz.again?rpc('lumi_quiz_check',{p_quiz:id,p_student:me.id,p_step:step,p_answer:answer}):rpc('lumi_quiz_answer',{p_quiz:id,p_student:me.id,p_answer:answer}));}catch{busy=false;msg.textContent='连不上，请再按一次。';msg.className='msg no';return;}
      if(quiz.again)r.step=step+1;else via();
      if(r.correct){
        els.forEach(e=>e.classList.add('right'));msg.textContent='答对了！Correct!';msg.className='msg yes';
        root.querySelectorAll('.opt,.fill,#send').forEach(e=>e.disabled=true);
        setTimeout(()=>r.done||r.step>=total?finished(id,quiz.title,false,quiz.again):ask(id,quiz,r.step),700);
      }else{
        els.forEach(e=>{e.classList.remove('wrong');void e.offsetWidth;e.classList.add('wrong');});
        msg.textContent='再想想 🙂 Try again';msg.className='msg no';
        if(item.type==='mc')els.forEach(e=>e.disabled=true);
        busy=false;
      }
    }
    if(item.type==='fill'){
      const box=root.querySelector('#fill'),go=()=>box.value.trim()&&submit(box.value,[box]);
      root.querySelector('#send').onclick=go;box.onkeydown=e=>{if(e.key==='Enter')go();};box.focus();
    }else if(item.type==='multi'){
      const send=root.querySelector('#send'),opts=[...root.querySelectorAll('.opt')];
      opts.forEach(b=>b.onclick=()=>{b.classList.toggle('sel');b.classList.remove('wrong');send.disabled=!opts.some(o=>o.classList.contains('sel'));});
      send.onclick=()=>{const sel=opts.filter(o=>o.classList.contains('sel'));submit(sel.map(o=>Number(o.dataset.n)),sel);};
    }else{
      root.querySelectorAll('.opt').forEach(b=>b.onclick=()=>submit([Number(b.dataset.n)],[b]));
    }
  }
  function finished(id,title,already,again){
    show(`<div class="done-box"><div class="big">🎉</div><h1>${already?'这份已经完成了':'全部答对！'}</h1><p class="sub">${esc(title)}<br>${again?'练完了！功课之前已经交了，记录没有改。Practice done.':'功课已经交给老师了。Your homework is handed in.'}</p><button class="go" id="more">回到我的功课 Back</button><button class="link" id="redo">再练一次 Practise again</button></div>`);
    root.querySelector('#more').onclick=quizList;root.querySelector('#redo').onclick=()=>openQuiz(id);
  }
  start();
})();
