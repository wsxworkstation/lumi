/* 海盗金库 — the big moments of the events, drawn over everything (pointer-events: none), on the teacher's big screen
   and (smaller) on the phones. Drawn in code for now; Codex's pictures can replace the parts later (see ART).
     kraken  — 章鱼来袭: arms fill the frame, the screen pulses red, a glowing eye rises; every arm cut goes back with a
               slash; beaten: it sinks; time up: arms grab the rows still held, their coins fly to those who cut free
     giant   — 巨型宝箱: bubbles, a chained chest rises from the bottom; opened: a golden blast and a fountain of coins;
               failed: it sinks
     gold    — 黄金时间: sun rays, a golden sea, coins drifting down (on while it lasts)
     fog     — the last 60 s: fog rolling in from the sides, darker, now and then lightning (on while it lasts)
   Everything is CSS transforms / opacity, so phones keep up. */
(root=>{
  'use strict';
  const A=()=>root.PirateArt;
  let layer=null,phone=false,sfx=()=>{},home=null;
  const W=()=>innerWidth,H=()=>innerHeight;
  const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
  function setup(o={}){phone=!!o.phone;if(o.sfx)sfx=o.sfx;home=o.parent||null;ensure();}
  function ensure(){if(layer&&layer.isConnected)return layer;layer=document.createElement('div');layer.id='scene';layer.className=phone?'sc-phone':'sc-host';(home||document.body).appendChild(layer);return layer;}
  // phones: the kraken's arms, eye and red dark sit in a layer BEHIND the question card (#game's first child, under
  // #hud / #evBar / #play), so they can never cover an answer on any browser; the rest of the scene stays in front
  let backL=null;
  function back(){if(!phone||!home)return ensure();if(backL&&backL.isConnected)return backL;
    backL=document.createElement('div');backL.id='sceneBack';backL.className='sc-phone';home.insertBefore(backL,home.firstChild);return backL;}
  const el=(cls,html='',parent)=>{const e=document.createElement('div');e.className=cls;e.innerHTML=html;(parent||ensure()).appendChild(e);return e;};
  const later=(ms,fn)=>setTimeout(fn,ms);
  /* Codex's pictures (2026-12-06, docs/pirate-vault-art-2.md): each used once it has loaded, otherwise the drawing above */
  const IMG=(()=>{try{return new URL('img/',document.currentScript.src).href;}catch{return 'img/';}})(),ok=new Set(),keep=[];
  if(typeof Image!=='undefined')for(const n of ['tentacle-1','tentacle-2','tentacle-3','tentacle-4','tentacle-5','tentacle-6','tentacle-7','tentacle-8','kraken-eye','kraken-eye-shut','chain-break','bubble','splash','fog-1','fog-2','bolt-1','bolt-2','sun-rays','sparkle']){
    const im=new Image();im.onload=()=>ok.add(n);im.src=IMG+n+'.png';keep.push(im);}
  const src=n=>IMG+n+'.png',has=n=>ok.has(n);
  const fadeOut=(e,ms=600)=>{if(!e)return;e.classList.add('sc-out');later(ms,()=>e.remove());};

  /* ── A tentacle, drawn as a tapering curve with suckers. Its base is at (0,0), it points along +x and curls at the tip.
     Returns {svg, tip:[x,y], len}. ── */
  let tid=0;
  function tentacleSvg(L,Wd,seed){
    const N=60,ph=seed*1.7,pts=[];let x=0,y=0,th=0;
    for(let i=0;i<=N;i++){const t=i/N;
      th=0.32*Math.sin(t*3.2+ph)*(0.4+t)+(t>0.72?Math.pow((t-0.72)/0.28,1.6)*4.2:0);
      pts.push([x,y,th,Wd*(1-0.86*Math.pow(t,0.9))+2]);x+=Math.cos(th)*L/N;y+=Math.sin(th)*L/N;}
    const up=[],dn=[];for(const [px,py,a,w] of pts){const nx=-Math.sin(a),ny=Math.cos(a);up.push([px+nx*w/2,py+ny*w/2]);dn.push([px-nx*w/2,py-ny*w/2]);}
    const all=up.concat(dn);let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const [a,b] of all){x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,a);y1=Math.max(y1,b);}
    x0=Math.min(x0,0)-6;y0-=6;x1+=6;y1+=6;
    const f=n=>n.toFixed(1),path='M'+up.map(p=>f(p[0])+' '+f(p[1])).join('L')+'L'+dn.reverse().map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z';
    const id='tg'+(++tid);
    let suck='';for(let i=4;i<N-4;i+=3){const [px,py,a,w]=pts[i],nx=-Math.sin(a),ny=Math.cos(a),r=Math.max(1.6,w*0.17);
      suck+=`<ellipse cx="${f(px-nx*w*0.22)}" cy="${f(py-ny*w*0.22)}" rx="${f(r)}" ry="${f(r*0.8)}" fill="#f7c4d6" stroke="#a63a68" stroke-width="${f(Math.max(0.8,r*0.25))}"/>`;}
    const hl='M'+pts.slice(2,N-6).map(([px,py,a,w])=>{const nx=-Math.sin(a),ny=Math.cos(a);return f(px+nx*w*0.28)+' '+f(py+ny*w*0.28);}).join('L');
    const svg=`<svg class="tent-svg" viewBox="${f(x0)} ${f(y0)} ${f(x1-x0)} ${f(y1-y0)}" width="${f(x1-x0)}" height="${f(y1-y0)}" style="left:${f(x0)}px;top:${f(y0)}px">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b1f57"/><stop offset=".55" stop-color="#9a2f6a"/><stop offset="1" stop-color="#d4547a"/></linearGradient></defs>
      <path d="${path}" fill="url(#${id})" stroke="#3a0f38" stroke-width="3" stroke-linejoin="round"/>
      <path d="${hl}" fill="none" stroke="#ffb3cf" stroke-width="${f(Wd*0.09)}" stroke-linecap="round" opacity=".45"/>${suck}</svg>`;
    const last=pts[N];return {svg,tip:[last[0],last[1]],len:L};
  }
  /* A tentacle placed with its base at (bx,by) on the frame, aimed at (tx,ty). reach(f): 0 hidden behind the frame,
     1 the tip at the target. */
  // Codex's poses (picture size, where the cut base is, where the tip is — or, for the coil, the middle of its ring)
  const POSE={1:[1024,192,96,[993,96]],2:[1024,192,96,[993,96]],3:[1024,256,128,[1015,104]],4:[1024,256,128,[945,74]],
    5:[1024,256,128,[899,218]],6:[1024,256,128,[1008,39]],7:[1024,256,128,[902,115]],8:[1024,192,96,[1000,81]]};
  const AMBIENT=[1,2,3,4,6,8,1,2,3,6],poseOk=n=>has('tentacle-'+n);
  function tentaclePic(L,Wd,seed,pose,fl,d=0){   // the picture: lying along +x, base cut at the left, the tip at the right
    // keep the picture's own shape (stretching it looked wrong): as thick as asked; if longer than needed,
    // the extra stays off screen behind the base; never so short that the cut base shows on screen
    let n=pose&&poseOk(pose)?pose:0;if(!n){const ok=AMBIENT.filter(poseOk);n=ok[Math.floor(seed*7.3)%ok.length]||1;}
    const [pw,ph,by0,[tx,ty]]=POSE[n],k=Math.max(Wd*2.6/192,d*1.04/Math.hypot(tx,ty-by0)),flip=fl||(seed%3<1.5?-1:1);
    return {svg:`<img class="tent-img" src="${src('tentacle-'+n)}" alt="" style="width:${(pw*k).toFixed(0)}px;height:${(ph*k).toFixed(0)}px;top:${(-by0*k).toFixed(0)}px;transform-origin:0 ${(by0*k).toFixed(0)}px;transform:scaleY(${flip})">`,
      tip:[tx*k,(ty-by0)*k*flip],len:pw*k};}
  function tentacle(bx,by,tx,ty,{w=60,len=null,seed=Math.random()*9,delay=0,pose=0,flip=0}={}){
    const d=Math.hypot(tx-bx,ty-by),L=len||d*1.08;const T=(has('tentacle-1')&&has('tentacle-2')?tentaclePic:tentacleSvg)(L,w,seed,pose,flip,d);
    const tipA=Math.atan2(T.tip[1],T.tip[0]),tipD=Math.hypot(T.tip[0],T.tip[1]);
    const rot=Math.atan2(ty-by,tx-bx)-tipA;
    const box=el('tent','',back());box.style.left=bx+'px';box.style.top=by+'px';box.style.transform=`rotate(${rot}rad)`;
    const slide=document.createElement('div');slide.className='tent-slide';slide.innerHTML=`<div class="tent-wig" style="animation-delay:${(-seed).toFixed(2)}s">${T.svg}</div>`;box.appendChild(slide);
    const hidden=-(tipD+w*1.2);
    const reach=f=>{slide.style.transform=`translateX(${(hidden+(d-tipD-hidden)*f).toFixed(1)}px)`;};
    slide.style.transform=`translateX(${hidden}px)`;
    return {box,reach,go:(f,ms=900)=>later(delay,()=>{slide.style.transitionDuration=ms+'ms';reach(f);}),gone:()=>{slide.style.transitionDuration='700ms';reach(0);later(800,()=>box.remove());}};
  }
  /* The kraken's eye rising from the bottom edge. */
  function eye(size){
    if(has('kraken-eye')&&has('kraken-eye-shut')){const wd=phone?Math.min(230,W()*0.56):Math.min(460,W()*0.32);
      return el('kr-eye pic',`<img src="${src('kraken-eye')}" alt="" style="width:${wd.toFixed(0)}px"><img class="kr-shut" src="${src('kraken-eye-shut')}" alt="" style="width:${wd.toFixed(0)}px">`,back());}
    const e=el('kr-eye',`<svg viewBox="0 0 200 140" width="${size}" height="${size*0.7}">
      <ellipse cx="100" cy="80" rx="96" ry="60" fill="#6b1f5e" stroke="#2c0a2a" stroke-width="5"/>
      <ellipse cx="100" cy="78" rx="62" ry="40" fill="#ffe37a" stroke="#3a0f38" stroke-width="4"/>
      <ellipse cx="100" cy="78" rx="62" ry="40" fill="url(#kri)"/><defs><radialGradient id="kri"><stop offset="0" stop-color="#ffb81e" stop-opacity="0"/><stop offset="1" stop-color="#c2410c" stop-opacity=".55"/></radialGradient></defs>
      <rect class="kr-pupil" x="93" y="44" width="14" height="68" rx="7" fill="#170417"/>
      <circle cx="78" cy="62" r="8" fill="#fff" opacity=".85"/>
      <path class="kr-lid" d="M4 80 Q100 -10 196 80 L196 0 L4 0Z" fill="#5b1f57" stroke="#2c0a2a" stroke-width="4"/></svg>`,back());
    return e;
  }

  /* ── 海盗收税: the kraken ── */
  let kr=null;
  // 2026-12-06 章鱼来袭 (the user: more arms, scarier; answer questions to beat it): the frame fills with arms, the screen
  // pulses red, the eye glows; every arm cut (krakenChop) pulls one back with a slash and a splash
  function krakenIn(){
    if(kr)return;ensure();kr={tents:[],hold:[],dark:el('sc-dark kr-dark kr-war','',back()),t0:Date.now()};
    document.body.classList.add('sc-rough','sc-kraken');sfx('kraken');
    const w=W(),h=H(),n=phone?(w>h?5:8):14;   // (a wide phone: the card fills it, fewer arms)
    for(let i=0;i<n;i++){   // around the frame, reaching in and wriggling
      // on a phone they stay off the question card (the middle band of the screen) so the question can still be read
      const side=phone?i%3:i%4,f=phone?(i%2?rnd(0.14,0.34):rnd(0.72,0.9)):rnd(0.08,0.92),dy=phone?0.05:0.18;let b,t;
      if(side===0){b=[-10,h*f];t=[w*(phone?rnd(0.18,0.32):rnd(0.16,0.36)),h*(f+rnd(-dy,dy))];}
      else if(side===1){b=[w+10,h*f];t=[w*(phone?rnd(0.68,0.82):rnd(0.64,0.84)),h*(f+rnd(-dy,dy))];}
      else if(side===2){b=[w*f,h+10];t=[w*(f+rnd(-0.12,0.12)),h*(phone?rnd(0.76,0.86):rnd(0.56,0.78))];}
      else{b=[w*f,-10];t=[w*(f+rnd(-0.12,0.12)),h*(phone?rnd(0.22,0.32):rnd(0.14,0.34))];}
      const tn=tentacle(b[0],b[1],t[0],t[1],{w:phone?rnd(28,42):rnd(58,92),delay:i*(phone?160:130)});tn.go(phone?0.85:1,1300);kr.tents.push(tn);}
    kr.eye=eye(phone?Math.min(170,w*0.45):Math.min(360,w*0.24));kr.eye.classList.add('angry');later(1300,()=>kr&&kr.eye.classList.add('up'));
    const roar=()=>{if(!kr)return;document.body.classList.remove('sc-quake');void document.body.offsetWidth;document.body.classList.add('sc-quake');
      kr.dark.classList.remove('flash');void kr.dark.offsetWidth;kr.dark.classList.add('flash');sfx('roar');kr.roar=later(rnd(4200,6500),roar);};
    kr.roar=later(2600,roar);
    kr.end=later(40000,krakenOut);   // (a safety: the game ends it)
  }
  // the class has cut part of the arms: as many of the frame's arms go back (with a slash)
  function krakenChop(hp){if(!kr)return;const keep=Math.ceil(kr.tents.length*Math.max(0,hp));
    while(kr.tents.filter(t=>!t.cut).length>keep){const t=pick(kr.tents.filter(t=>!t.cut));cut(t);}}
  function cut(t){t.cut=true;const b=t.box.getBoundingClientRect();slash(b.left+b.width/2,b.top+b.height/2);t.box.classList.add('chopped');later(120,()=>t.gone());}
  function slash(x,y){const e=el('sc-slash','<i></i><b></b>');e.style.left=x+'px';e.style.top=y+'px';e.style.setProperty('--r',rnd(-50,-25).toFixed(0)+'deg');later(700,()=>e.remove());
    if(has('splash')){const wd=phone?150:220,s=el('sc-splash ink',`<img src="${src('splash')}" alt="" style="width:${wd}px">`);s.style.left=x+'px';s.style.top=y+'px';later(1200,()=>s.remove());}}
  // a phone: n arms wrap the question card (target); fewer = one is cut
  function krakenHold(n,target){if(!kr||!target)return;const r=target.getBoundingClientRect();if(!r.width)return;
    while(kr.hold.length>n){const t=kr.hold.pop();cut(t);}
    const w=W();
    while(kr.hold.length<n){const i=kr.hold.length,left=i%2===0,top=i<2;
      // the hook (pose 5) curling over the card's corner, just outside the card's top / bottom corners, coming from outside it: never over the question or the answers
      const tx=left?r.left+rnd(2,12):r.right-rnd(2,12),ty=top?r.top-rnd(20,26):r.bottom+rnd(18,24);
      const bx=left?-12:w+12,by=ty+(top?-1:1)*rnd(50,110);
      const tn=tentacle(bx,by,tx,ty,{w:rnd(26,32),seed:i*3.1+1,pose:top?5:8,flip:top?(left?1:-1):(left?-1:1)});tn.box.classList.add('grab','hold');tn.go(1,600);kr.hold.push(tn);}}
  // beaten: the eye shuts and sinks, every arm is cut
  function krakenBeaten(){if(!kr)return;const k=kr;clearTimeout(k.roar);sfx('splash');
    k.eye?.classList.add('beaten');[...k.tents,...k.hold].filter(t=>!t.cut).forEach((t,i)=>later(i*70,()=>cut(t)));k.hold=[];
    clearTimeout(k.end);k.end=later(2600,krakenOut);}
  /* rows: the elements to wrap (the top three); to: elements the coins fly to; on a phone, mine: 'top' | 'bottom' | '' */
  function krakenGrab({rows=[],to=[],from=null,n=0}={}){
    if(!kr)krakenIn();clearTimeout(kr.end);clearTimeout(kr.roar);sfx('squeeze');
    const w=W(),h=H();
    rows.forEach((r,i)=>{const b=r.getBoundingClientRect();if(!b.width)return;   // the coil (pose 7): its ring on the row
      const tx=b.left+b.width*rnd(0.12,0.3),ty=b.top+b.height/2,bx=-10,by=Math.min(h-20,ty+rnd(-60,60));
      const tn=tentacle(bx,by,tx,ty,{w:phone?20:rnd(20,26),delay:i*200,pose:7});tn.box.classList.add('grab');tn.go(1,700);kr.tents.push(tn);
      later(650+i*200,()=>{r.classList.add('sc-squeeze');later(2200,()=>r.classList.remove('sc-squeeze'));});});
    later(1300,()=>{const src=rows.length?rows:(from?[from]:[]);   // (nowhere to go: the coins fly up and away)
      if(src.length)coinsFly(src,to,phone?10:Math.min(36,6*Math.max(1,to.length)));});
    kr.end=later(4200,krakenOut);
  }
  function krakenOut(){if(!kr)return;const k=kr;kr=null;clearTimeout(k.end);clearTimeout(k.roar);
    [...k.tents,...k.hold].filter(t=>!t.cut).forEach((t,i)=>later(i*60,()=>t.gone()));k.eye?.classList.remove('up');later(900,()=>k.eye?.remove());
    fadeOut(k.dark,900);document.body.classList.remove('sc-rough','sc-kraken','sc-quake');}

  /* coins flying from some elements to others (to empty: they fly up and out) */
  function coinsFly(src,dst,n){
    const pic=A()?.pic?A().pic('coin'):'';
    for(let i=0;i<n;i++){
      const a=src[i%src.length].getBoundingClientRect(),b=dst.length?dst[i%dst.length].getBoundingClientRect():{left:a.left+rnd(-60,60),top:-60,width:0,height:0};
      const x0=a.left+a.width*rnd(0.2,0.8),y0=a.top+a.height/2,x1=b.left+b.width*rnd(0.3,0.7),y1=b.top+b.height/2,s=phone?22:30;
      const c=el('sc-coin',pic?`<img src="${pic}" alt="" width="${s}" height="${s}">`:'');c.style.left=x0+'px';c.style.top=y0+'px';
      const mx=(x0+x1)/2+rnd(-120,120),my=Math.min(y0,y1)-rnd(60,180);
      c.animate([{transform:'translate(-50%,-50%) scale(.4)',opacity:0},{offset:0.15,opacity:1,transform:'translate(-50%,-50%) scale(1.1)'},
        {offset:0.55,transform:`translate(${mx-x0-0}px,${my-y0}px) translate(-50%,-50%) rotate(200deg)`},
        {transform:`translate(${x1-x0}px,${y1-y0}px) translate(-50%,-50%) scale(.7) rotate(420deg)`,opacity:0.9}],
        {duration:1100+rnd(0,500),delay:i*55,easing:'cubic-bezier(.4,.1,.5,1)',fill:'forwards'}).onfinish=()=>{c.remove();if(i%4===0)sfx('coin');};
    }
  }

  /* ── 巨型宝箱 ── */
  let gc=null;
  function bubbles(parent,n){let h='';for(let i=0;i<n;i++){const s=rnd(8,phone?18:30);h+=`<i style="left:${rnd(2,98)}%;width:${s}px;height:${s}px;animation-delay:${rnd(0,2.4).toFixed(2)}s;animation-duration:${rnd(2.2,4).toFixed(2)}s"></i>`;}
    return el('sc-bubbles'+(has('bubble')?' pic':''),h,parent);}
  function giantRise(){
    giantClear();const pic=A()?.pic?A().pic('ev-giant'):'';sfx('rise');
    gc={dark:el('sc-dark gc-dark'),bub:bubbles(null,phone?14:34)};
    gc.chest=el('gc-chest',pic?`<img src="${pic}" alt="">`:(A()?.chest('c')||''));
    later(80,()=>gc&&gc.chest.classList.add('up'));
    later(phone?2400:3000,()=>{if(!gc)return;gc.chest.classList.add('away');sfx('splash');splashAt(50,phone?62:58,0.7);fadeOut(gc.dark,800);fadeOut(gc.bub,1200);later(900,()=>{gc?.chest.remove();gc=null;});});
  }
  function giantClear(){if(!gc)return;gc.chest?.remove();gc.dark?.remove();gc.bub?.remove();gc=null;}
  function giantOpen(){
    giantClear();const a=A();
    const flash=el('sc-flash gold');later(900,()=>flash.remove());
    const box=el('gc-open',`<span class="gc-burst">${a?.fxPic?a.fxPic('fx-burst'):''}</span>${a?a.chest('c',true):''}${has('chain-break')?`<img class="gc-chain" src="${src('chain-break')}" alt="">`:''}`);
    later(phone?2000:3600,()=>fadeOut(box,700));
    if(!phone){const c=box.getBoundingClientRect();const src={getBoundingClientRect:()=>({left:c.left+c.width/2-10,top:c.top+c.height*0.45,width:20,height:20})};
      const dst=Array.from({length:12},(_,i)=>({getBoundingClientRect:()=>({left:W()*(i+0.5)/12,top:H()+40,width:0,height:0})}));coinsFly([src],dst,48);}
  }
  function giantSink(){
    giantClear();const pic=A()?.pic?A().pic('ev-giant'):'';
    const d=el('sc-dark gc-dark'),b=bubbles(null,phone?8:18),c=el('gc-chest up sink',pic?`<img src="${pic}" alt="">`:'');
    later(1500,()=>splashAt(50,96,1.2));later(2200,()=>{fadeOut(d);fadeOut(b);c.remove();});
  }
  function splashAt(xp,yp,k=1){if(!has('splash'))return;const wd=(phone?260:520)*k,e=el('sc-splash',`<img src="${src('splash')}" alt="" style="width:${wd.toFixed(0)}px">`);
    e.style.left=xp+'%';e.style.top=yp+'%';later(1300,()=>e.remove());}

  /* ── 黄金时间 and the fog: on while they last (called every frame / tick, so they only change on a change) ── */
  let goldEl=null;
  function gold(on){
    if(on&&!goldEl){const pic=A()?.pic?A().pic('coin'):'';let h=(has('sun-rays')?`<img class="gl-rays pic" src="${src('sun-rays')}" alt="">`:'<div class="gl-rays"></div>')+'<div class="gl-tint"></div>';
      if(has('sparkle'))for(let i=0;i<(phone?6:14);i++){const z=rnd(18,phone?34:52);h+=`<img class="gl-spark" src="${src('sparkle')}" alt="" style="left:${rnd(3,97)}%;top:${rnd(5,92)}%;width:${z|0}px;animation-delay:${rnd(0,2.4).toFixed(2)}s;animation-duration:${rnd(1.6,2.8).toFixed(2)}s">`;}
      for(let i=0;i<(phone?6:16);i++)h+=`<i style="left:${rnd(2,98)}%;animation-delay:${rnd(0,5).toFixed(2)}s;animation-duration:${rnd(3.5,6).toFixed(2)}s">${pic?`<img src="${pic}" alt="">`:''}</i>`;
      goldEl=el('sc-gold',h);}
    else if(!on&&goldEl){fadeOut(goldEl,900);goldEl=null;}
  }
  let fogEl=null,boltT=0;
  function fog(on){
    if(on&&!fogEl){const pic=has('fog-1')&&has('fog-2');
      fogEl=el('sc-fog'+(pic?' pic':''),['a','b','c','d'].map((k,i)=>`<b class="fg ${k}"${pic?` style="background-image:url('${src(i%2?'fog-2':'fog-1')}')"`:''}></b>`).join('')+'<div class="fg-dark"></div>');boltT=setTimeout(bolt,rnd(2500,5000));}
    else if(!on&&fogEl){fogEl.classList.add('sc-clear');const f=fogEl;fogEl=null;clearTimeout(boltT);later(1600,()=>f.remove());}
  }
  function bolt(){
    if(!fogEl)return;const fl=el('sc-flash white',' ',fogEl);later(700,()=>fl.remove());sfx('thunder');
    if(has('bolt-1')&&has('bolt-2')){const h=H()*(phone?0.5:rnd(0.55,0.75)),b=el('sc-bolt pic',`<img src="${src(Math.random()<0.5?'bolt-1':'bolt-2')}" alt="" style="height:${h.toFixed(0)}px;left:${(rnd(0.12,0.88)*W()).toFixed(0)}px;transform:translateX(-50%) scaleX(${Math.random()<0.5?-1:1})">`,fogEl);later(650,()=>b.remove());}
    else if(!phone){let x=rnd(0.15,0.85)*W(),y=0,p=`M${x} 0`;while(y<H()*0.55){x+=rnd(-50,50);y+=rnd(30,70);p+=` L${x.toFixed(0)} ${y.toFixed(0)}`;}
      const b=el('sc-bolt',`<svg width="${W()}" height="${H()}"><path d="${p}" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="bevel"/><path d="${p}" stroke="#b9d4ff" stroke-width="14" fill="none" opacity=".35"/></svg>`,fogEl);later(500,()=>b.remove());}
    boltT=setTimeout(bolt,rnd(phone?7000:5000,phone?12000:9000));
  }
  function clear(){krakenOut();giantClear();gold(false);fog(false);document.body.classList.remove('sc-rough','sc-kraken','sc-quake');}

  root.PirateScenes={setup,krakenIn,krakenChop,krakenHold,krakenBeaten,krakenGrab,krakenOut,giantRise,giantOpen,giantSink,gold,fog,clear,coinsFly,tentacleSvg};
})(globalThis);
