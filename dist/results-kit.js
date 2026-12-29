/* The results of the classroom games, the part they share (地板是岩浆 keeps its own): on the big screen first the game's own
   show (a canvas scene from <game>/results.js), then one page at a time: everybody's place → the prizes → the questions to go
   over; the students' table only behind a button. On the phone: "look at the big screen", then three things.
   Every game paints its own boards in its own css; results-kit.css only has the layout. window.ResultsKit */
(root=>{
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>1-(1-clamp(k,0,1))**3;
  const back=k=>{k=clamp(k,0,1);const c=1.7;return 1+(c+1)*(k-1)**3+c*(k-1)**2;};

  /* ── Prizes: up to three of the game's list, drawn at random, to different people first; robots only when nobody else played.
     list: {key:{ico,name,say:n=>text,v:player=>number,min}} → [[key,id,number]] ── */
  function prizes(list,players,rnd=Math.random){
    const real=players.filter(p=>!p.bot),pool=real.length?real:players,taken=new Set(),out=[],keys=Object.keys(list).filter(k=>list[k].v);
    for(let i=keys.length;i>1;){const j=Math.floor(rnd()*i--);[keys[i],keys[j]]=[keys[j],keys[i]];}
    for(const again of [false,true])for(const k of keys){
      if(out.length>=3||out.some(a=>a[0]===k))continue;
      const {v,min=1}=list[k],best=Math.max(0,...pool.map(v));if(best<min)continue;
      const who=pool.filter(p=>v(p)===best&&(again||!taken.has(p.id)));if(!who.length)continue;
      const p=who[Math.floor(rnd()*who.length)];taken.add(p.id);out.push([k,p.id,best]);}
    return out;
  }
  const plain=c=>{const d=document.createElement('div');d.innerHTML=String(c).replace(/<small/g,' <small');return d.textContent.trim();},asText=t=>[t.head,...t.rows].map(r=>r.map(plain).join('\t')).join('\n');
  const order=n=>n<=8?1:n<=20?2:n<=30?3:4;

  /* ── For the scenes ── */
  const pics={};
  const pic=u=>{let i=pics[u];if(!i){i=pics[u]=new Image();i.src=u;}return i;},ok=i=>!!i&&i.complete&&i.naturalWidth>0;
  function label(x,t,px,py,size,o={}){x.font=`${o.w||900} ${size}px ${o.font||'"Noto Sans SC",system-ui,sans-serif'}`;x.textAlign=o.align||'center';x.lineJoin='round';
    t=String(t);if(o.max)while(t.length>2&&x.measureText(t).width>o.max)t=t.slice(0,t.endsWith('…')?-2:-1)+'…';
    if(o.line!==0){x.lineWidth=o.line||Math.max(3,size*0.22);x.strokeStyle=o.edge||'#1b1208';x.strokeText(t,px,py);}x.fillStyle=o.fill||'#fff';x.fillText(t,px,py);}
  /* bits thrown up that fall back (draw them last) */
  function bits(){const l=[];return {l,burst(px,py,n,v,cols,o={}){for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-0.5)*(o.wide||1.5),s=v*(0.4+Math.random()*0.8);
        l.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:(o.r||2)+Math.random()*(o.r||2)*2,c:cols?cols[i%cols.length]:'',im:o.im,g:o.g??520,a:Math.random()*7,t:0,T:(o.T||1.1)+Math.random()*1.3});}if(l.length>460)l.splice(0,l.length-460);},
    draw(x,dt){for(let i=l.length;i--;){const s=l[i];s.t+=dt;if(s.t>s.T){l.splice(i,1);continue;}s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=s.g*dt;x.globalAlpha=Math.min(1,(s.T-s.t)*2);
      if(ok(s.im)){const w=s.r*2*Math.abs(Math.cos(s.t*6+s.a));x.drawImage(s.im,s.x-w/2,s.y-s.r,w,s.r*2);}else{x.fillStyle=s.c||'#ffd23f';x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fill();}}x.globalAlpha=1;}};}
  /* places that do not give the ranking away: a fixed shuffle for this game */
  function shuffled(n,seed){let s=(seed>>>0)||1;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},a=Array.from({length:n},(_,i)=>i);for(let i=n;i>1;){const j=Math.floor(r()*i--);[a[i],a[j]]=[a[j],a[i]];}return a;}

  /* ── The big screen ──
     o: {e (the end object: remembers e.shown), name, W, H, bg, scene(at,sfx)→{len,draw(x,T,now,dt)}, sfx(name), sounds:{rank,prize},
         rankTitle, ranks:[{rank,name,face,val,col,tag}], list (the prizes' list), prizes, faceOf(id)→{name,col,face}, awTitle, sum,
         hard:[{text,wrong,n}], table:{head:[],rows:[[html]]}, tsv(), actions:[{label,go,main}], onShown(), quiet} */
  let cur=null;
  function open(box,o){
    cur?.stop();
    const e=o.e,R=o.ranks||[],N=R.length,cols=order(N),rows=Math.ceil(N/cols),gap=Math.min(0.35,3.2/Math.max(1,N)),P=o.prizes||[],W=o.W||1280,H=o.H||580;
    const tabs=[['res','结果'],N&&['rank','排名'],P.length&&['aw','得奖'],['hard','讲题']].filter(Boolean);
    box.classList.add('rk-host');box.classList.remove('hidden');
    box.innerHTML=`<div class="rk" data-page="res"><canvas class="rk-cv"></canvas>
      ${N?`<section class="rk-page pg-rank"><h2 class="rk-title">${esc(o.rankTitle||'全班排名')}</h2><ol class="rk-rows" style="--rows:${rows};--cols:${cols}">${R.map((p,i)=>`<li class="r${p.rank}" style="--c:${p.col};--d:${(0.3+(N-1-i)*gap).toFixed(2)}s"><em>${p.rank}</em>${p.face||''}<b>${esc(p.name)}</b>${p.tag?`<i class="rk-tag">${p.tag}</i>`:''}<span>${p.val}</span></li>`).join('')}</ol></section>`:''}
      ${P.length?`<section class="rk-page pg-aw"><h2 class="rk-title">${esc(o.awTitle||'今天的奖')}</h2><div class="rk-cards">${P.map((a,i)=>{const w=o.list[a[0]],p=o.faceOf(a[1]);return `<div class="rk-card" style="--c:${p.col};--d:${0.5+i*1.1}s;--i:${i}"><div class="rk-side rk-back"><b>？</b></div><div class="rk-side rk-front"><h3>${w.ico} ${esc(w.name)}</h3><div class="rk-photo">${p.face}</div><b>${esc(p.name)}</b><small>${w.say(a[2])}</small></div></div>`;}).join('')}</div>${o.sum?`<p class="rk-sum">${o.sum}</p>`:''}</section>`:''}
      <section class="rk-page pg-hard"><h2 class="rk-title">这几题最多人第一次答错</h2>${o.hard?.length?`<ol class="rk-hard">${o.hard.map((q,i)=>`<li><em>${i+1}</em><p>${esc(q.text)}</p><span><b>${q.wrong}</b>${q.n?` / ${q.n} 人`:' 次'}</span></li>`).join('')}</ol>`:'<p class="rk-none">没有人答错，全班都会！</p>'}<button class="btn" data-mine>看学生表现（老师看）</button></section>
      <footer class="rk-foot"><nav>${tabs.map(([k,n])=>`<button data-page="${k}">${n}</button>`).join('')}</nav><button class="btn rk-skip">跳过 ▸</button><div class="rk-act">${o.actions.map((a,i)=>`<button class="btn ${a.main?'primary':''}" ${a.id?`id="${a.id}"`:''} data-act="${i}">${esc(a.label)}</button>`).join('')}</div></footer>
      <div class="rk-who hidden"><div class="rk-sheet"><header><h3>${esc(o.sheet||'学生表现')}</h3><button class="btn" data-close>关闭 ✕</button></header>
        <p>第一次就答对＝每题第一次作答对了几题（最接近真实程度）；订正＝第一次错、后来答对的题；还不会＝第一次错、之后也没答对（题号）。机器人不列出。</p>
        <table><tr>${o.table.head.map(h=>`<th>${h}</th>`).join('')}</tr>${o.table.rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${o.table.head.length}">（只有机器人）</td></tr>`}</table>
        <button class="btn" data-copy>复制表格（可贴到 Excel）</button> <span data-copied></span></div></div></div>`;
    const rk=box.querySelector('.rk'),$=s=>box.querySelector(s),timers=[];let stopped=false,next=0;
    const later=(s,f)=>timers.push(setTimeout(()=>{if(!stopped)f();},s*1000)),snd=n=>{if(n&&!stopped)o.sfx(n);};
    const page=k=>{clearTimeout(next);rk.dataset.page=k;box.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.page===k));
      if(k==='rank'&&!e.ranked){e.ranked=true;rk.classList.add('ranking');later(0.3+(N-1)*gap,()=>snd(o.sounds?.rank));}
      if(k==='aw'&&!e.turned){e.turned=true;rk.classList.add('turning');P.forEach((_,i)=>later(0.5+i*1.1,()=>snd(o.sounds?.prize)));}};
    // the show
    const ev=[],at=(t,f)=>ev.push([t,f]);let i=0,live=true,t0=0,last=0,done=false;
    const S=o.scene(at,n=>{if(live)snd(n);});ev.sort((a,b)=>a[0]-b[0]);
    const finish=()=>{if(done)return;done=true;rk.classList.add('done');
      if(!e.shown){e.shown=true;o.onShown?.();const go=(k,ms,then)=>{next=setTimeout(()=>{if(!stopped){page(k);then?.();}},ms);},aw=ms=>{if(P.length)go('aw',ms);};if(N)go('rank',5000,()=>aw(Math.max(9000,6000+N*gap*1000+3000)));else aw(5000);}};
    const skip=()=>{if(done)return;live=false;while(i<ev.length)ev[i++][1]();t0=-1;finish();};
    const cv=$('.rk-cv'),x=cv.getContext('2d');
    const frame=()=>{if(stopped||!cv.isConnected)return;requestAnimationFrame(frame);if(rk.dataset.page!=='res'&&done)return;
      const cw=cv.clientWidth,ch=cv.clientHeight,dpr=Math.min(2,root.devicePixelRatio||1),now=performance.now();if(!cw)return;
      if(cv.width!==Math.round(cw*dpr)||cv.height!==Math.round(ch*dpr)){cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);}
      if(!t0)t0=now;const T=t0<0?S.len+now%1e7:now-t0,dt=Math.min(0.05,(now-(last||now))/1000);last=now;
      while(live&&i<ev.length&&ev[i][0]<=T)ev[i++][1]();
      const k=Math.min(cw/W,ch/H);x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle=o.bg||'#101830';x.fillRect(0,0,cv.width,cv.height);
      x.setTransform(k*dpr,0,0,k*dpr,(cw-W*k)/2*dpr,(ch-H*k)/2*dpr);S.draw(x,T,now,dt);
      if(!done&&T>=S.len)finish();};
    const me=cur={skip,stop(){if(stopped)return;stopped=true;clearTimeout(next);timers.forEach(clearTimeout);box.classList.remove('rk-host');if(cur===me)cur=null;}};
    $('nav').onclick=v=>{const b=v.target.closest('[data-page]');if(b)page(b.dataset.page);};$('.rk-skip').onclick=skip;
    box.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const a=o.actions[b.dataset.act];me.stop();a.go();});
    $('[data-mine]').onclick=()=>$('.rk-who').classList.remove('hidden');$('[data-close]').onclick=()=>$('.rk-who').classList.add('hidden');
    $('[data-copy]').onclick=async()=>{const t=o.tsv?.()??asText(o.table),said=()=>{$('[data-copied]').textContent='已复制';};try{await navigator.clipboard.writeText(t);said();}
      catch{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');said();}catch{}ta.remove();}};
    page('res');if(o.quiet||e.shown||root.matchMedia?.('(prefers-reduced-motion:reduce)').matches)skip();
    requestAnimationFrame(frame);return me;
  }
  /* the columns every teacher table starts with */
  const basic=p=>[`${p.firstOk}/${p.firstN} <small>${p.firstN?Math.round(p.firstOk/p.firstN*100)+'%':'—'}</small>${p.firstN&&p.firstN<5?' <small class="few">资料少</small>':''}`,p.right,p.wrong,p.fixed,p.still.map(i=>i+1).join('、')||'—'];
  const BASIC=['第一次就答对','一共答对','答错','订正','还不会的题'];

  /* ── The phone ── */
  let seen='',since=0;
  /* true while the big screen has not shown the end yet (rv 0); gives up after 45 s, or if the teacher's page is an older one */
  const hold=(key,rv)=>{if(key!==seen){seen=key;since=Date.now();}return rv===0&&Date.now()-since<45000;};
  const waiting=face=>`<div class="rkp rkp-wait"><div class="rkp-board">${face||''}<b>看大屏幕！</b><small>Look at the big screen<span class="dots"></span></small></div></div>`;
  /* o: {name, big, sub, face, won, prize:{ico,name,say}, best:{ico,say}, todo:[text]|null} */
  const phone=o=>`<div class="rkp" style="--c:${o.col||'#fff'}"><div class="rkp-board rkp-top ${o.won?'won':''}"><small>${esc(o.name)}</small><b>${esc(o.big)}</b>${o.face||''}${o.sub?`<p>${o.sub}</p>`:''}</div>
    ${o.prize||o.best?`<div class="rkp-board rkp-best"><i>${(o.prize||o.best).ico}</i><div><small>${o.prize?'你得奖了！':'你最厉害的'}</small><b>${o.prize?esc(o.prize.name):o.best.say}</b>${o.prize?`<span>${o.prize.say}</span>`:''}</div></div>`:''}
    ${o.todo?`<div class="rkp-board rkp-todo"><small>${o.todo.length?'再练这几题':'要再练的题'}</small>${o.todo.length?`<ul>${o.todo.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'<b>没有，答过的都会了！</b>'}</div>`:''}</div>`;
  /* my prize, or else the best thing to say about me: p has {firstOk,fixed,…}; also: [[number, ico, say]] in the game's own words */
  function mine(list,won,id,p,also=[]){
    const a=(won||[]).find(a=>a[1]===id&&list[a[0]]);if(a)return {prize:{ico:list[a[0]].ico,name:list[a[0]].name,say:list[a[0]].say(a[2])}};
    const b=[[p?.firstOk,'🎯',`${p?.firstOk} 题第一次就答对`],[p?.fixed,'💪',`订正了 ${p?.fixed} 题`],...also].find(b=>b[0]>0);return b?{best:{ico:b[1],say:b[2]}}:{};}

  root.ResultsKit={open,prizes,hold,waiting,phone,mine,basic,BASIC,esc,clamp,mix,ease,back,pic,ok,label,bits,shuffled};
})(globalThis);
