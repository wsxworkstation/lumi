/* 海盗金库 — pictures drawn in SVG (no image files): the four chests (closed and open), a coin, the cards inside, a
   pirate badge for each player. Shared by the big screen and the phones. */
(root=>{
  'use strict';
  const KIND={
    w:{name:'木箱',en:'WOOD',body:['#b4743f','#7a4520'],lid:['#c98a4f','#8d5428'],band:'#4b3a33',trim:'#d9b26a',tip:'稳稳小赚'},
    g:{name:'金箱',en:'GOLD',body:['#ffd75e','#d89a12'],lid:['#ffe68f','#e7a91d'],band:'#a8640a',trim:'#fff3c2',tip:'大赚或大亏'},
    m:{name:'神秘箱',en:'MYSTERY',body:['#9b6bff','#5a2fc0'],lid:['#b18cff','#6b3ad6'],band:'#2e1a6e',trim:'#e5d6ff',tip:'什么都可能'},
    c:{name:'皇冠箱',en:'CROWN',body:['#ff6a6a','#b31d3a'],lid:['#ff8a7a','#c92a45'],band:'#ffd24a',trim:'#fff0a8',tip:'一定是好东西'}
  };
  let uid=0;
  /* A chest. open: the lid tipped back with light coming out. */
  function chestSvg(t,open=false){
    const k=KIND[t]||KIND.w,id='ch'+(++uid);
    const mark=t==='m'?`<text x="60" y="80" text-anchor="middle" font-size="30" font-weight="900" fill="${k.trim}" font-family="Fredoka,sans-serif">?</text>`
      :t==='c'?`<path d="M44 74l5-14 7 8 4-12 4 12 7-8 5 14z" fill="${k.trim}" stroke="${k.band}" stroke-width="1.5"/>`
      :t==='g'?`<circle cx="45" cy="74" r="4" fill="#ff5d7a"/><circle cx="75" cy="74" r="4" fill="#2fd4ff"/>`:'';
    const lid=open
      ?`<g transform="translate(0,-6) rotate(-28 18 44)"><path d="M14 44 Q60 4 106 44 Z" fill="url(#${id}l)" stroke="${k.band}" stroke-width="3"/><path d="M14 44 Q60 4 106 44" fill="none" stroke="${k.trim}" stroke-width="2" opacity=".6"/></g>
        <path d="M20 50 L4 6 L116 6 L100 50Z" fill="url(#${id}r)" opacity=".85"/>`
      :`<path d="M12 50 Q60 6 108 50 Z" fill="url(#${id}l)" stroke="${k.band}" stroke-width="3"/><path d="M30 50 Q60 18 90 50" fill="none" stroke="${k.band}" stroke-width="5"/><path d="M18 46 Q60 12 102 46" fill="none" stroke="${k.trim}" stroke-width="2" opacity=".55"/>`;
    return `<svg viewBox="0 0 120 112" class="chest-svg c-${t}${open?' open':''}" aria-hidden="true"><defs>
      <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.body[0]}"/><stop offset="1" stop-color="${k.body[1]}"/></linearGradient>
      <linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.lid[0]}"/><stop offset="1" stop-color="${k.lid[1]}"/></linearGradient>
      <radialGradient id="${id}r" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffd75e" stop-opacity=".55"/><stop offset="1" stop-color="#ffd75e" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="60" cy="106" rx="48" ry="6" fill="#000" opacity=".22"/>
      ${lid}
      <rect x="12" y="50" width="96" height="52" rx="8" fill="url(#${id}b)" stroke="${k.band}" stroke-width="3"/>
      <rect x="12" y="50" width="96" height="9" fill="${k.band}" opacity=".85"/>
      <rect x="28" y="50" width="8" height="52" fill="${k.band}" opacity=".7"/><rect x="84" y="50" width="8" height="52" fill="${k.band}" opacity=".7"/>
      <rect x="18" y="62" width="84" height="3" rx="1.5" fill="${k.trim}" opacity=".35"/>
      ${open?'':`<rect x="52" y="54" width="16" height="18" rx="3" fill="${k.trim}" stroke="${k.band}" stroke-width="2"/><circle cx="60" cy="62" r="2.6" fill="${k.band}"/>`}
      ${mark}</svg>`;
  }
  /* A gold coin (size in px). */
  const coinSvg=(s=20)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" class="coin-svg" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e8a317"/><circle cx="12" cy="12" r="8.6" fill="#ffd24a"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#fff3b0" stroke-width="1.2" stroke-dasharray="3 2.2" opacity=".8"/><path d="M12 6.5v11M9.2 9c0-1.3 1.3-1.9 2.8-1.9s2.8.7 2.8 1.9c0 2.8-5.6 1.4-5.6 4.4 0 1.2 1.3 1.9 2.8 1.9s2.8-.6 2.8-1.9" fill="none" stroke="#a8640a" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  /* The picture inside an opened chest (k: the card). */
  const ICON={
    add:'<svg viewBox="0 0 48 48"><g><circle cx="18" cy="28" r="12" fill="#e8a317"/><circle cx="18" cy="28" r="9" fill="#ffd24a"/><circle cx="30" cy="22" r="12" fill="#e8a317"/><circle cx="30" cy="22" r="9" fill="#ffe27a"/><path d="M30 16v12M26 22h8" stroke="#a8640a" stroke-width="2.4" stroke-linecap="round"/></g></svg>',
    mul:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#ffd24a" stroke="#e8a317" stroke-width="3"/><text x="24" y="31" text-anchor="middle" font-size="19" font-weight="900" fill="#a8640a" font-family="Fredoka,sans-serif">×2</text></svg>',
    lose:'<svg viewBox="0 0 48 48"><path d="M10 14h28l-3 26H13z" fill="#7a5a44"/><path d="M14 40l4-9 5 5 4-7 4 6 4-4" fill="none" stroke="#ff5d5d" stroke-width="3" stroke-linejoin="round"/><circle cx="34" cy="12" r="7" fill="#ffd24a" opacity=".6"/><path d="M8 8l32 32" stroke="#ff5d5d" stroke-width="3" stroke-linecap="round" opacity=".75"/></svg>',
    none:'<svg viewBox="0 0 48 48"><path d="M14 30c0-8 4-14 10-14s10 6 10 14" fill="none" stroke="#9aa7b5" stroke-width="3"/><circle cx="20" cy="24" r="1.8" fill="#9aa7b5"/><circle cx="28" cy="24" r="1.8" fill="#9aa7b5"/><path d="M8 36c6-3 10 3 16 0s10-3 16 0" fill="none" stroke="#9aa7b5" stroke-width="3" stroke-linecap="round"/></svg>',
    steal:'<svg viewBox="0 0 48 48"><path d="M10 30c0-8 6-12 14-12s14 4 14 12v6H10z" fill="#333a55"/><rect x="10" y="20" width="28" height="7" rx="3.5" fill="#1b2033"/><circle cx="18" cy="23.5" r="2.3" fill="#fff"/><circle cx="30" cy="23.5" r="2.3" fill="#fff"/><path d="M8 18c6-10 26-10 32 0" fill="none" stroke="#ff5d5d" stroke-width="3"/><circle cx="38" cy="38" r="7" fill="#ffd24a" stroke="#e8a317" stroke-width="2"/></svg>',
    swap:'<svg viewBox="0 0 48 48"><path d="M10 18h24l-6-6M38 30H14l6 6" fill="none" stroke="#2fb5ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="18" r="5" fill="#ffd24a"/><circle cx="38" cy="30" r="5" fill="#ffd24a"/></svg>',
    safe:'<svg viewBox="0 0 48 48"><rect x="8" y="10" width="32" height="30" rx="4" fill="#5f6f86" stroke="#2e3a4c" stroke-width="2.5"/><circle cx="24" cy="25" r="8" fill="#c9d3df" stroke="#2e3a4c" stroke-width="2"/><path d="M24 19v6l4 3" stroke="#2e3a4c" stroke-width="2.4" stroke-linecap="round"/><rect x="12" y="40" width="6" height="4" fill="#2e3a4c"/><rect x="30" y="40" width="6" height="4" fill="#2e3a4c"/></svg>',
    trap:'<svg viewBox="0 0 48 48"><path d="M6 32h36" stroke="#5a4636" stroke-width="4" stroke-linecap="round"/><path d="M8 32l4-12 4 12 4-12 4 12 4-12 4 12 4-12 4 12" fill="none" stroke="#9aa7b5" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="38" r="4" fill="#ff5d5d"/></svg>',
    mag:'<svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="11" fill="#cfefff" stroke="#3b4b66" stroke-width="4"/><path d="M28 28l11 11" stroke="#8d5428" stroke-width="6" stroke-linecap="round"/><path d="M14 16a7 7 0 0 1 6-4" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>'
  };
  const iconSvg=k=>ICON[k]||ICON.none;
  /* What a card says, in two languages (the phone shows it big when a chest opens). */
  const CARD={add:['金币','GOLD'],mul:['金币 ×2','DOUBLE'],lose:['被海浪冲走','LOST'],none:['空箱子','EMPTY'],steal:['偷别人','STEAL'],swap:['交换金币','SWAP'],
    safe:['保险箱','SAFE'],trap:['陷阱','TRAP'],mag:['放大镜','PEEK']};
  const CARD_TIP={add:'',mul:'手上的金币翻倍',lose:'',none:'下一题会更好',steal:'选一个人，偷他手上 20%（第一名 30%）',swap:'选一个人，交换手上的金币',
    safe:'手上一半的金币锁进保险箱，谁都偷不走、换不走',trap:'下一个来偷你的人，反被你偷 25%',mag:'下次开箱前，先偷看一个箱子'};
  /* A player's badge: a round pirate flag in their colour with the first letter of their name. */
  // 2026-12-07: once Codex's pirate faces (img/av-0…11.png, docs/pirate-vault-art-5.md) are there, each player gets one
  // (the same face for the same name on every screen), on a circle of their colour; until then, the letter
  function badge(name,col,size=36){
    const ch=[...String(name||'?').trim()][0]||'?';
    if(avOk){const n=avOf(name);if(!bad.has('av-'+n))return `<span class="badge av" style="--c:${col};width:${size}px;height:${size}px"><img src="${base}av-${n}.png" alt="" data-ch="${ch.replace(/[&<>"']/g,'')}" draggable="false" onerror="PirateArt.avFail(this,${n})"></span>`;}
    return `<span class="badge" style="--c:${col};width:${size}px;height:${size}px;font-size:${Math.round(size*0.46)}px"><i>${ch.replace(/[&<>"']/g,'')}</i></span>`;
  }
  /* ── Codex's pictures (img/, 2026-12-05). Each one falls back to the drawing above if it can't load:
     the <img> says what it is (data-a), and fail() swaps in the drawing; after one failure that picture is
     drawn straight away. ── */
  const base=(typeof document!=='undefined'&&document.currentScript&&document.currentScript.src)?new URL('img/',document.currentScript.src).href:'img/';
  const bad=new Set();
  const PICS=['chest-w','chest-w-open','chest-g','chest-g-open','chest-m','chest-m-open','chest-c','chest-c-open','coin','bag-1','bag-2','bag-3','crown','shield',
    'card-add','card-mul','card-lose','card-none','card-steal','card-swap','card-safe','card-trap','card-mag','ev-gold','ev-giant','ev-tax',
    'fx-steal','fx-block','fx-revenge','fx-trap','fx-burst','logo'];
  const keep=[];   // preload (and keep them, so they stay decoded)
  if(typeof Image!=='undefined')for(const n of PICS){const im=new Image();im.onerror=()=>bad.add(n);im.src=base+n+'.png';keep.push(im);}
  const pic=n=>base+n+'.png';
  const AV_N=12;let avOk=false;
  const avOf=name=>{let h=7;for(const c of String(name||'').trim().toLowerCase())h=(h*31+c.codePointAt(0))>>>0;return h%AV_N;};
  if(typeof Image!=='undefined'){const im=new Image();im.onload=()=>{avOk=true;};im.src=base+'av-0.png';keep.push(im);}   // one probe: no faces yet → no requests
  function avFail(el,n){bad.add('av-'+n);const sp=el.parentNode;if(!sp)return;sp.classList.remove('av');const s=parseFloat(sp.style.width)||36;sp.style.fontSize=Math.round(s*0.46)+'px';const i=document.createElement('i');i.textContent=el.dataset.ch||'?';sp.replaceChildren(i);}
  /* The podium (Codex: podium-1…3, medal-1…3, docs/pirate-vault-art-5.md): pictures once loaded, else drawn here */
  const POD=['podium-1','podium-2','podium-3','medal-1','medal-2','medal-3'],okPod=new Set();
  if(typeof Image!=='undefined')for(const n of POD){const im=new Image();im.onload=()=>okPod.add(n);im.src=base+n+'.png';keep.push(im);}
  function medal(r,size=54){if(okPod.has('medal-'+r))return `<img class="medal" src="${base}medal-${r}.png" alt="" style="width:${size}px">`;
    const [a,b,c]=[['#fff2a8','#f4c430','#a8700b'],['#ffffff','#cfd6e0','#7d8898'],['#ffd9b0','#d98c4a','#8a4b1c']][r-1];
    return `<svg class="medal" width="${size}" height="${size*1.25}" viewBox="0 0 80 100"><path d="M18 0h16l10 34H28z" fill="#d63a4a" stroke="#5a1520" stroke-width="2"/><path d="M62 0H46L36 34h16z" fill="#2f6fd6" stroke="#152a5a" stroke-width="2"/>
      <circle cx="40" cy="64" r="30" fill="url(#md${r})" stroke="${c}" stroke-width="4"/><circle cx="40" cy="64" r="21" fill="none" stroke="${c}" stroke-width="2" opacity=".6"/>
      <text x="40" y="74" text-anchor="middle" font-size="28" font-weight="900" fill="${c}" font-family="Fredoka,sans-serif">${r}</text>
      <defs><radialGradient id="md${r}" cx=".35" cy=".3"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs></svg>`;}
  const podPic=r=>okPod.has('podium-'+r)?base+'podium-'+r+'.png':'';
  /* Pictures still to come from Codex (docs/pirate-vault-art-3.md): used only once loaded, otherwise the code draws them */
  const OPT=['skull-flag','parchment','fuse','fuse-spark','vault-dial','compass','wood-sign','padlock','chain-link'],okOpt=new Set();
  if(typeof Image!=='undefined')for(const n of OPT){const im=new Image();im.onload=()=>okOpt.add(n);im.src=base+n+'.png';keep.push(im);}
  const opt=n=>okOpt.has(n)?pic(n):'';
  const img=(n,cls,a,extra='')=>bad.has(n)?null:`<img src="${pic(n)}" class="${cls}" data-a="${a}" alt="" draggable="false" ${extra}onerror="PirateArt.fail(this)">`;
  function fail(el){const [kind,x,y]=String(el.dataset.a||'').split(':');const n=(el.getAttribute('src')||'').split('/').pop().replace(/\.png.*$/,'');bad.add(n);
    const h=kind==='chest'?chestSvg(x,y==='1'):kind==='coin'?coinSvg(Number(x)||20):kind==='icon'?iconSvg(x):'';
    if(h){const t=document.createElement('template');t.innerHTML=h;el.replaceWith(t.content.firstElementChild||'');}else el.remove();}
  const chest=(t,open=false)=>img(`chest-${KIND[t]?t:'w'}${open?'-open':''}`,`chest-svg chest-img c-${t}${open?' open':' shut'}`,`chest:${t}:${open?1:0}`)||chestSvg(t,open);
  const coin=(s=20)=>img('coin','coin-svg coin-img',`coin:${s}`,`width="${s}" height="${s}" `)||coinSvg(s);
  const icon=k=>img(`card-${ICON[k]?k:'none'}`,'ico-img',`icon:${ICON[k]?k:'none'}`)||iconSvg(k);
  /* the rest have no drawing to fall back to: a small emoji (or nothing) instead */
  const small=(n,emoji,cls='')=>bad.has(n)?emoji:`<img src="${pic(n)}" class="pv ${cls}" alt="${emoji}" draggable="false" onerror="this.replaceWith(this.alt)">`;
  const bag=i=>small(`bag-${i+1}`,['🪙','💰','💰💰'][i],'bag-img');
  const crown=()=>small('crown','👑','crown-img');
  const shield=()=>small('shield','🛡️','shield-img');
  const evIcon=k=>small(`ev-${k}`,{gold:'✨',giant:'🏴‍☠️',tax:'⚓'}[k]||'','ev-img');
  const fxPic=n=>bad.has(n)?'':`<img src="${pic(n)}" class="fx-img" alt="" draggable="false" onerror="this.remove()">`;
  const logo=()=>bad.has('logo')?'':`<img src="${pic('logo')}" class="logo-img" alt="海盗金库 PIRATE VAULT" draggable="false" onerror="this.parentNode&&this.parentNode.classList.remove('has-logo');this.remove()">`;
  root.PirateArt={opt,OPT,KIND,chest,coin,icon,chestSvg,coinSvg,iconSvg,fail,bag,crown,shield,evIcon,fxPic,logo,pic,PICS,CARD,CARD_TIP,badge,avOf,avFail,medal,podPic,AV_N};
})(globalThis);
