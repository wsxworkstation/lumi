/* Cloud sync: Supabase email login + one JSON document per teacher.
   Local-first — localStorage stays the working copy; every change is pushed with a revision check,
   so two devices editing at once produce a visible conflict instead of silently overwriting. */
(() => {
  'use strict';
  const cfg=window.STUDYLOG_CLOUD||{};
  const DATA_KEY='studylog-demo-v1',SESSION_KEY='studylog-cloud-session',META_KEY='studylog-cloud-meta';
  const LOCAL_KEYS=[DATA_KEY,META_KEY,SESSION_KEY,'studylog-view-v1','studylog-import-backup-v1'];
  const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}};
  const write=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));}catch{}};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const VER=(document.currentScript?.src||'').split('?')[1]||'';
  function loadApp(){const s=document.createElement('script');s.src='./app.js'+(VER?'?'+VER:'');document.body.appendChild(s);}
  if(!cfg.url||!cfg.key){loadApp();return;}

  const device=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?'手机':'电脑';
  let session=read(SESSION_KEY),meta=read(META_KEY)||{owner:'',rev:0,dirty:false};
  let state='syncing',syncedJSON=null,latest=null,seq=0,inflight=false,timer=0,retry=0,lastCheck=0,appLoaded=false,loggingOut=false,refreshing=null;

  /* ---------- HTTP ---------- */
  async function request(path,{method='GET',body,auth=true,prefer}={},retried=false){
    const headers={apikey:cfg.key,'Content-Type':'application/json'};
    if(prefer)headers.Prefer=prefer;
    if(auth){await ensureFresh();headers.Authorization='Bearer '+session.access_token;}
    const res=await fetch(cfg.url+path,{method,headers,body});
    const text=await res.text();let json=null;try{json=text?JSON.parse(text):null;}catch{}
    if(res.status===401&&auth&&!retried){await ensureFresh(true);return request(path,{method,body,auth,prefer},true);}
    if(!res.ok){const e=Error(json?.message||json?.msg||json?.error_description||res.statusText);e.status=res.status;e.code=json?.error_code||json?.code;throw e;}
    return json;
  }
  function saveSession(j){
    session={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),user:{id:j.user.id,email:j.user.email}};
    write(SESSION_KEY,session);
  }
  function expired(){const e=Error('expired');e.status=401;return e;}
  async function ensureFresh(force){
    if(!session)throw expired();
    if(!force&&session.expires_at*1000-Date.now()>60000)return;
    refreshing??=(async()=>{
      const res=await fetch(cfg.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
      const j=await res.json().catch(()=>null);
      if(res.ok&&j?.access_token){saveSession(j);return;}
      if(res.status>=400&&res.status<500){session=null;write(SESSION_KEY,null);throw expired();}
      const e=Error('refresh failed');e.status=res.status;throw e;
    })().finally(()=>{refreshing=null;});
    await refreshing;
  }
  async function signIn(email,password){
    const res=await fetch(cfg.url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
    const j=await res.json().catch(()=>null);
    if(!res.ok){const msg=String(j?.msg||j?.error_description||j?.message||'');throw Error(/not confirmed/i.test(msg)?'这个邮箱还没确认，请先在 Supabase 确认用户。':/invalid/i.test(msg)?'邮箱或密码不对。':'登录失败：'+(msg||res.status));}
    saveSession(j);
  }
  const fetchRemote=full=>request(`/rest/v1/studylog_state?select=${full?'data,rev,updated_at,device':'rev,updated_at,device'}&owner=eq.${session.user.id}`).then(r=>r[0]||null);

  /* ---------- status ---------- */
  const labels={
    synced:['已同步 · 云端','Synced · cloud'],
    syncing:['同步中…','Syncing…'],
    offline:['离线 · 已存本机，联网后自动上传','Offline · saved here, will upload'],
    conflict:['同步冲突 · 点此处理','Sync conflict · tap to resolve'],
    expired:['登录过期 · 点此重新登录','Signed out · tap to sign in'],
    error:['同步失败 · 点此重试','Sync failed · tap to retry']
  };
  function setState(s){state=s;api.onStatus?.();}
  function stamp(){const d=new Date();return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`;}
  function downloadJSON(name,json){
    const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }

  /* ---------- push ---------- */
  function changed(json){
    if(loggingOut||json===syncedJSON)return;
    latest=json;seq++;
    if(!meta.dirty){meta.dirty=true;write(META_KEY,meta);}
    if(state==='conflict'||state==='expired')return;
    setState('syncing');clearTimeout(timer);timer=setTimeout(push,800);
  }
  async function push(){
    if(inflight||!latest||state==='conflict'||state==='expired')return;
    const json=latest,mySeq=seq;inflight=true;setState('syncing');
    try{
      const r=await request('/rest/v1/rpc/studylog_save',{method:'POST',body:`{"p_data":${json},"p_base_rev":${Number(meta.rev)||0},"p_device":${JSON.stringify(device)}}`});
      meta.rev=r.rev;meta.syncedAt=r.updated_at;syncedJSON=json;retry=0;
      if(mySeq===seq){meta.dirty=false;latest=null;}
      write(META_KEY,meta);setState(meta.dirty?'syncing':'synced');
    }catch(e){
      if(/STUDYLOG_CONFLICT/.test(e.message)){setState('conflict');showConflict();}
      else if(e.status===401)setState('expired');
      else if(!e.status||e.status>=500||e.status===429){setState('offline');retry=Math.min(retry+1,5);clearTimeout(timer);timer=setTimeout(push,4000*2**retry);}
      else{setState('error');console.error('Lumi sync',e);}
    }finally{
      inflight=false;
      if(meta.dirty&&latest&&state==='syncing'){clearTimeout(timer);timer=setTimeout(push,300);}
    }
  }
  async function checkRemote(){
    if(!appLoaded||!session||inflight||meta.dirty||document.hidden||state==='conflict'||state==='expired')return;
    if(Date.now()-lastCheck<15000)return;lastCheck=Date.now();
    try{
      const r=await fetchRemote(false);
      if(state==='offline'||state==='error')setState('synced');
      if(!r||r.rev===meta.rev||meta.dirty||document.querySelector('dialog[open]'))return;
      const full=await fetchRemote(true);if(meta.dirty)return;
      localStorage.setItem(DATA_KEY,JSON.stringify(full.data));
      meta={owner:session.user.id,rev:full.rev,dirty:false,syncedAt:full.updated_at};write(META_KEY,meta);
      location.reload();
    }catch(e){if(e.status===401)setState('expired');}
  }

  /* ---------- overlay screens ---------- */
  const overlay=document.createElement('div');overlay.id='cloud-overlay';overlay.hidden=true;document.body.appendChild(overlay);
  function screen(html,variant=''){overlay.className=variant;overlay.innerHTML=`<div class="cloud-card"><div class="cloud-brand"><img src="./assets/studylog-starloop-96.png" width="44" height="44" alt="">微光 <span>Lumi</span></div>${html}</div>`;overlay.hidden=false;}
  function hideScreen(){overlay.hidden=true;overlay.innerHTML='';}
  function showLoading(msg){screen(`<p class="cloud-text">${esc(msg)}</p>`);}
  function showLogin(note='',relogin=false){
    screen(`<section class="login-story" aria-label="微光 Lumi">
      <div class="login-brand"><img src="./assets/studylog-starloop-3d.png" width="60" height="60" alt=""><span>微光<small>Lumi</small></span></div>
      <div class="login-story-copy"><span class="login-kicker">记录 · 看见 · 成长</span><h2>每一点进步，<br>都是一束微光<span>。</span></h2><p>把功课、成绩和小小进步，<br>好好记在一起。</p></div>
      <div class="login-art" aria-hidden="true"><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="art-shadow"></div>
        <div class="floating-starloop"><img src="./assets/studylog-starloop-3d.png" width="320" height="320" alt="" fetchpriority="high" decoding="async"></div>
        <div class="art-spark spark-one">✦</div><div class="art-spark spark-two">✦</div><div class="art-dot"></div>
      </div><p class="login-story-foot"><span></span>让教学轻一点，让进步清晰一点。</p>
    </section><section class="login-form-panel">
      <div class="login-mobile-brand"><img src="./assets/studylog-starloop-3d.png" width="46" height="46" alt=""><span>微光 <small>Lumi</small></span></div>
      <div class="login-form-heading"><span class="login-eyebrow">老师工作台</span><h1>欢迎回来<span>。</span></h1><p>登录，继续记录今天的进步。</p></div>${note?`<p class="cloud-note">${esc(note)}</p>`:''}
      <form id="cloud-login"><label>邮箱<span class="login-input"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg><input name="email" type="email" autocomplete="username" placeholder="你的邮箱地址" required value="${esc(session?.user?.email||meta.email||'')}"></span></label>
      <label>密码<span class="login-input"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg><input name="password" type="password" autocomplete="current-password" placeholder="输入密码" required></span></label>
      <p class="cloud-error" id="cloud-error" role="alert"></p>
      <button class="btn primary" type="submit">登录工作台</button></form>
      <p class="login-sync-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18a4 4 0 0 1-1-8 7 7 0 0 1 13-1 4.5 4.5 0 0 1 0 9H6Z"/><path d="m9 13 3-3 3 3m-3-3v7"/></svg><span>云端保存，电脑与手机轻松接续。</span></p>
      <div class="login-form-foot">微光 Lumi <span>为专注教学的你而设计</span></div>
    </section>`,'login-scene');
    const form=overlay.querySelector('#cloud-login');
    (form.email.value?form.password:form.email).focus();
    form.addEventListener('submit',async ev=>{
      ev.preventDefault();const btn=form.querySelector('button');btn.disabled=true;btn.textContent='登录中…';
      try{
        await signIn(form.email.value.trim(),form.password.value);
        if(relogin){
          if(meta.owner&&meta.owner!==session.user.id){session=null;write(SESSION_KEY,null);throw Error('请用原来的账号登录，这台设备上有它尚未上传的资料。');}
          hideScreen();setState(meta.dirty?'syncing':'synced');if(!latest&&meta.dirty)latest=localStorage.getItem(DATA_KEY);push();
        }else boot();
      }catch(e){overlay.querySelector('#cloud-error').textContent=e.status?'连不上云端，请检查网络。':e.message||'连不上云端，请检查网络。';btn.disabled=false;btn.textContent='登录';}
    });
  }
  async function showConflict(){
    screen(`<h1>两台设备都改了资料</h1>
      <p class="cloud-text">云端已有另一台设备更新的版本，而这台设备还有未上传的修改。请选择保留哪一份；没被选中的那一份会自动下载成 JSON 文件，不会丢失。</p>
      <p class="cloud-error" id="cloud-error" role="alert"></p>
      <div class="cloud-actions"><button class="btn primary" data-pick="cloud">用云端版本（推荐）</button><button class="btn" data-pick="local">用这台${device}的版本</button></div>`);
    overlay.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',async()=>{
      overlay.querySelectorAll('button').forEach(x=>x.disabled=true);
      try{
        const remote=await fetchRemote(true),local=latest||localStorage.getItem(DATA_KEY);
        if(b.dataset.pick==='cloud'){
          if(local)downloadJSON(`studylog-本机未同步-${stamp()}.json`,local);
          localStorage.setItem(DATA_KEY,JSON.stringify(remote.data));
          meta={owner:session.user.id,rev:remote.rev,dirty:false,syncedAt:remote.updated_at};
        }else{
          downloadJSON(`studylog-云端旧版-${stamp()}.json`,JSON.stringify(remote.data));
          meta={owner:session.user.id,rev:remote.rev,dirty:true};
        }
        write(META_KEY,meta);setTimeout(()=>location.reload(),600);
      }catch(e){overlay.querySelector('#cloud-error').textContent='连不上云端，请检查网络后再试。';overlay.querySelectorAll('button').forEach(x=>x.disabled=false);}
    }));
  }

  /* ---------- boot ---------- */
  function start(){
    // app.js calls persist() on startup; an unchanged document must not count as a new edit.
    if(!meta.dirty&&syncedJSON===null)syncedJSON=localStorage.getItem(DATA_KEY);
    hideScreen();appLoaded=true;loadApp();
  }
  async function boot(){
    if(!session)return showLogin();
    showLoading('正在连接云端…');
    const uid=session.user.id;
    if(meta.owner&&meta.owner!==uid){LOCAL_KEYS.filter(k=>k!==SESSION_KEY).forEach(k=>write(k,null));meta={owner:'',rev:0,dirty:false};}
    let remote;
    try{remote=await fetchRemote(true);}
    catch(e){
      if(e.status===401)return showLogin('登录已过期，请重新登录。');
      if(e.status&&e.status<500)return screen(`<h1>云端还没设置好</h1><p class="cloud-text">${esc(e.message)}</p><p class="cloud-text small">请确认已在 Supabase SQL Editor 运行 setup.sql。</p>`);
      setState('offline');return start(); // offline: work locally, upload later
    }
    meta.owner=uid;meta.email=session.user.email;
    if(!remote){meta.rev=0;meta.dirty=true;}                       // first device: upload this browser's data
    else if(meta.dirty&&localStorage.getItem(DATA_KEY)){
      if(meta.rev!==remote.rev){write(META_KEY,meta);setState('conflict');return showConflict();}
    }else{
      localStorage.setItem(DATA_KEY,JSON.stringify(remote.data));
      syncedJSON=JSON.stringify(remote.data);
      Object.assign(meta,{rev:remote.rev,dirty:false,syncedAt:remote.updated_at});
    }
    write(META_KEY,meta);setState(meta.dirty?'syncing':'synced');start();
  }

  async function logout(){
    loggingOut=true;
    try{await fetch(cfg.url+'/auth/v1/logout',{method:'POST',headers:{apikey:cfg.key,Authorization:'Bearer '+session?.access_token}});}catch{}
    LOCAL_KEYS.forEach(k=>write(k,null));location.reload();
  }
  function act(){
    if(state==='expired')showLogin('登录已过期。重新登录后会继续上传这台设备的修改。',true);
    else if(state==='conflict')showConflict();
    else if(state==='error'||state==='offline'){retry=0;setState('syncing');if(!latest&&meta.dirty)latest=localStorage.getItem(DATA_KEY);push();}
  }

  const api=window.StudyCloud={
    changed,logout,act,onStatus:null,
    listBackups:()=>request('/rest/v1/studylog_backups?select=id,created_at,reason&order=created_at.desc&limit=120'),
    getBackup:id=>request(`/rest/v1/studylog_backups?select=data&id=eq.${Number(id)}`).then(r=>{if(!r[0])throw Error('missing');return r[0].data;}),
    snapshot:()=>request('/rest/v1/rpc/studylog_snapshot',{method:'POST',body:'{}'}),
    /* Online practice: publish a quiz, open/close it, and read who has finished. */
    rosterPublish:levels=>request('/rest/v1/rpc/lumi_roster_publish',{method:'POST',body:JSON.stringify({p_levels:levels})}),
    quizPublish:p=>request('/rest/v1/rpc/lumi_quiz_publish',{method:'POST',body:JSON.stringify(p)}),
    quizList:()=>request('/rest/v1/lumi_quizzes?select=id,activity_id,title,level,open,created_at&order=created_at.desc'),
    quizSetRoster:(id,roster)=>request(`/rest/v1/lumi_quizzes?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify({roster})}),
    quizSetOpen:(id,open)=>request(`/rest/v1/lumi_quizzes?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify({open:!!open})}),
    /* via (which way the student answered) needs the 2026-12-06 setup.sql; without it, read the old columns */
    quizProgress:async ids=>{const q=`quiz_id=in.(${ids.map(encodeURIComponent).join(',')})`;
      try{return await request(`/rest/v1/lumi_quiz_progress?select=quiz_id,student_id,step,wrong,done_at,via&${q}`);}
      catch(e){if(e.status!==400)throw e;return request(`/rest/v1/lumi_quiz_progress?select=quiz_id,student_id,step,wrong,done_at&${q}`);}},
    quizSetRun:(id,run)=>request(`/rest/v1/lumi_quizzes?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify({run:!!run})}),
    quizDetail:id=>request(`/rest/v1/lumi_quizzes?select=questions,answers&id=eq.${encodeURIComponent(id)}`).then(r=>r[0]||null),
    /* Students hand in homework (photos / PDF): publish, read submissions, pass or send back. */
    hwPublish:p=>request('/rest/v1/rpc/lumi_hw_publish',{method:'POST',body:JSON.stringify(p)}),
    hwSet:(id,patch)=>request(`/rest/v1/lumi_homework?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify(patch)}),
    /* Scores only: the teacher's writing can be big, so hwSub fetches it for one hand-in when it is opened.
       In parts: a year of homework makes the address too long, and the cloud returns at most 1000 rows at a time. */
    hwSubs:async ids=>{const all=[],PAGE=1000;
      for(let i=0;i<ids.length;i+=80)for(let from=0;;from+=PAGE){
        const rows=await request(`/rest/v1/lumi_hw_sub?select=id,hw,student_id,files,round,status,items:feedback->items,summary:feedback->>summary,first:history->0->>submitted_at,submitted_at,checked_at,reviewed_at&hw=in.(${ids.slice(i,i+80).map(encodeURIComponent).join(',')})&order=id&limit=${PAGE}&offset=${from}`);
        all.push(...rows.map(({items,summary,first,...r})=>({...r,feedback:items||summary?{items:items||[],summary:summary||''}:null,history:first?[{submitted_at:first}]:[]})));if(rows.length<PAGE)break;}
      return all;},
    hwSub:id=>request(`/rest/v1/lumi_hw_sub?select=files,round,status,feedback,history,submitted_at&id=eq.${encodeURIComponent(id)}`).then(r=>r[0]||null),
    /* round (and status, when given) must still be the same, otherwise nothing is saved and the answer is [] */
    hwReview:(id,round,patch,status)=>request(`/rest/v1/lumi_hw_sub?id=eq.${encodeURIComponent(id)}&round=eq.${Number(round)}${status?`&status=eq.${status}`:''}&select=id`,{method:'PATCH',prefer:'return=representation',body:JSON.stringify(patch)}),
    hwNewKey:()=>request('/rest/v1/rpc/lumi_hw_newkey',{method:'POST',body:'{}'}),
    hwUpload:async(name,blob)=>{await ensureFresh();
      const res=await fetch(`${cfg.url}/storage/v1/object/lumi-hw/${name}`,{method:'POST',headers:{apikey:cfg.key,Authorization:'Bearer '+session.access_token,'Content-Type':blob.type||'application/octet-stream'},body:blob});
      if(!res.ok)throw Error('upload '+res.status);},
    hwFile:(name,open)=>window.LumiHwFile?window.LumiHwFile(name,open):`${cfg.url}/storage/v1/object/public/lumi-hw/${name}`,
    runBest:ids=>request(`/rest/v1/lumi_run_best?select=quiz_id,student_id,best,runs&quiz_id=in.(${ids.map(encodeURIComponent).join(',')})`),
    get state(){return state;},
    get dirty(){return !!meta.dirty;},
    get email(){return session?.user?.email||meta.email||'';},
    get syncedAt(){return meta.syncedAt||'';},
    label:lang=>(labels[state]||labels.syncing)[lang==='en'?1:0]
  };
  document.addEventListener('click',e=>{if(e.target.closest('.saved'))act();});
  window.addEventListener('online',()=>{if(state==='offline'){retry=0;if(!latest&&meta.dirty)latest=localStorage.getItem(DATA_KEY);push();}checkRemote();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkRemote();});
  window.addEventListener('focus',checkRemote);
  boot();
})();
