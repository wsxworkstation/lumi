/* Writing on homework photos (2026-12-31): the teacher's editor, and the marked photo the student sees.
   The photo itself is never changed. Marks are saved apart, in feedback.ink = {"0":{h,r,m:[…]}} by page number:
   the photo is 1000 units wide and h tall, r = quarter turns to the right, m = marks:
   {k:'p'|'h',c,w,d:[x,y,…]} pen / highlighter, {k:'t',t,x,y,s,c,a} text or emoji, {k:'ok'|'no',x,y,s,c,a} tick / cross. */
(()=>{'use strict';
const COLORS=['#e02b23','#1d5fe0','#12874b','#f07a13','#1c1c22'],WIDTHS=[3,6,12];
const EMOJI=['⭐','👍','💪','❤️','🎉','😊','🤔','👀','🔥','💯','👏','❓'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d,colour=c=>/^#[0-9a-f]{6}$/i.test(c)?c:COLORS[0];
const isEmoji=t=>EMOJI.includes(t);
const turned=(p,x,y)=>[[x,y],[p.h-y,x],[1000-x,p.h-y],[y,1000-x]][p.r];      // photo -> turned sheet
const unturned=(p,x,y)=>[[x,y],[y,p.h-x],[1000-x,p.h-y],[1000-y,x]][p.r];    // turned sheet -> photo
const sheet=p=>p.r%2?[p.h,1000]:[1000,p.h];
function pathD(d){
  if(d.length<=2)return `M${num(d[0])} ${num(d[1])}l.1 0`;
  let s=`M${num(d[0])} ${num(d[1])}`;
  for(let i=2;i<d.length-2;i+=2)s+=`Q${num(d[i])} ${num(d[i+1])} ${(num(d[i])+num(d[i+2]))/2} ${(num(d[i+1])+num(d[i+3]))/2}`;
  return s+`L${num(d.at(-2))} ${num(d.at(-1))}`;
}
/* Fewer points, same line (Ramer-Douglas-Peucker): keeps what is saved and sent small. */
function thin(d,tol=1.2){
  const n=d.length/2;if(n<3)return d.map(Math.round);
  const keep=new Uint8Array(n),todo=[[0,n-1]];keep[0]=keep[n-1]=1;
  while(todo.length){const [a,b]=todo.pop();let far=0,at=-1;
    for(let i=a+1;i<b;i++){const q=toSegment(d[i*2],d[i*2+1],d[a*2],d[a*2+1],d[b*2],d[b*2+1]);if(q>far){far=q;at=i;}}
    if(far>tol){keep[at]=1;todo.push([a,at],[at,b]);}}
  const out=[];for(let i=0;i<n;i++)if(keep[i])out.push(Math.round(d[i*2]),Math.round(d[i*2+1]));
  return out;
}
function toSegment(x,y,ax,ay,bx,by){
  const l=(bx-ax)**2+(by-ay)**2,k=l?Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/l)):0;
  return Math.hypot(x-ax-k*(bx-ax),y-ay-k*(by-ay));
}
function box(m){   // [left, top, right, bottom] around the mark's own point, before turning
  if(m.k!=='t')return [-m.s/2,-m.s/2,m.s/2,m.s/2];
  if(isEmoji(m.t))return [-m.s*.65,-m.s*.65,m.s*.65,m.s*.65];
  const lines=String(m.t).split('\n'),w=Math.max(1,...lines.map(l=>[...l].reduce((n,c)=>n+(c>'⺀'?1:.6),0)));
  return [0,-m.s*.65,w*m.s,m.s*(1.25*lines.length-.6)];
}
function hit(m,x,y,slack){
  if(m.d){const reach=m.w/2+slack;if(m.d.length<=2)return Math.hypot(x-m.d[0],y-m.d[1])<=reach;
    for(let i=0;i+3<m.d.length;i+=2)if(toSegment(x,y,m.d[i],m.d[i+1],m.d[i+2],m.d[i+3])<=reach)return true;
    return false;}
  const a=-(m.a||0)*Math.PI/180,dx=x-m.x,dy=y-m.y,lx=dx*Math.cos(a)-dy*Math.sin(a),ly=dx*Math.sin(a)+dy*Math.cos(a),b=box(m);
  return lx>=b[0]-slack&&lx<=b[2]+slack&&ly>=b[1]-slack&&ly<=b[3]+slack;
}
function markSvg(m,on){
  const c=colour(m.c);
  if(m.d)return (on?`<path d="${pathD(m.d)}" fill="none" stroke="#1d5fe0" stroke-opacity=".3" stroke-width="${num(m.w,6)+16}" stroke-linecap="round" stroke-linejoin="round"/>`:'')+`<path d="${pathD(m.d)}" fill="none" stroke="${c}" stroke-width="${num(m.w,6)}" stroke-linecap="round" stroke-linejoin="round"${m.k==='h'?' opacity=".38"':''}/>`;
  const s=num(m.s,44),b=box({...m,s}),frame=on?`<rect x="${b[0]-8}" y="${b[1]-8}" width="${b[2]-b[0]+16}" height="${b[3]-b[1]+16}" rx="8" fill="#1d5fe014" stroke="#1d5fe0" stroke-width="2.5" stroke-dasharray="9 6"/>`:'';
  const g=inner=>`<g transform="translate(${num(m.x)} ${num(m.y)}) rotate(${num(m.a)})">${frame}${inner}</g>`;
  if(m.k!=='t'){const u=s/100,line=m.k==='ok'?`M${-42*u} ${4*u}Q${-24*u} ${14*u} ${-14*u} ${40*u}Q${6*u} ${-14*u} ${46*u} ${-42*u}`:`M${-36*u} ${-36*u}Q${2*u} ${-4*u} ${36*u} ${38*u}M${36*u} ${-38*u}Q${-4*u} ${-2*u} ${-38*u} ${38*u}`;
    return g(`<path d="${line}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="${20*u}" stroke-linecap="round" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="${c}" stroke-width="${12*u}" stroke-linecap="round" stroke-linejoin="round"/>`);}
  if(isEmoji(m.t))return g(`<text font-size="${s}" text-anchor="middle" y="${s*.35}">${esc(m.t)}</text>`);
  return g(`<text font-size="${s}" font-weight="600" fill="${c}" stroke="#fff" stroke-opacity=".75" stroke-width="${s*.14}" stroke-linejoin="round" paint-order="stroke" font-family="Figtree,'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">${String(m.t).split('\n').map((l,i)=>`<tspan x="0" y="${s*(.35+1.25*i)}">${esc(l)||' '}</tspan>`).join('')}</text>`);
}
const pageOf=(ink,i)=>{const p=ink?.[i];return p&&(p.r||p.m?.length)?{h:Math.max(1,num(p.h,1333)),r:num(p.r)&3,m:Array.isArray(p.m)?p.m:[]}:null;};
function sheetSvg(src,p,sel=-1){
  const [w,h]=sheet(p),turn=['',`translate(${p.h} 0) rotate(90)`,`translate(1000 ${p.h}) rotate(180)`,`translate(0 1000) rotate(270)`][p.r];
  return `<svg class="ink-sheet" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><g transform="${turn}"><image href="${esc(src)}" width="1000" height="${p.h}" preserveAspectRatio="none"/><g class="ink-marks">${p.m.map((m,i)=>markSvg(m,i===sel)).join('')}</g></g></svg>`;
}
/* One photo for a page: the plain picture, or the picture with the marks on it. */
const photo=(src,ink,i,alt='')=>{const p=pageOf(ink,i);return p?sheetSvg(src,p):`<img loading="lazy" src="${esc(src)}" alt="${esc(alt)}">`;};
const has=ink=>Object.keys(ink||{}).some(i=>pageOf(ink,i));

const mem={tool:'p',c:COLORS[0],hc:'#ffd400',w:6,hw:30,s:{t:44,mark:80,emoji:80},emoji:'⭐'};   // stays the same from one student to the next
/* o: {files:[{src,i}], ink, start (file number), title, readonly, en, save(ink) -> promise (reject = not saved)} */
function open(o){
  const T=(zh,en)=>o.en?en:zh,dlg=document.createElement('dialog');dlg.className='ink-dlg'+(o.readonly?' ro':'');
  dlg.innerHTML=`<div class="ink-top"><strong>${esc(o.title||'')}</strong><span class="ink-pages"></span><span class="ink-zoom"><button type="button" data-i="out" aria-label="${T('缩小','Zoom out')}">−</button><button type="button" data-i="fit">100%</button><button type="button" data-i="in" aria-label="${T('放大','Zoom in')}">＋</button></span>${o.readonly?'':`<button type="button" data-i="turn">⟳ ${T('旋转','Turn')}</button><small class="ink-state" role="status"></small>`}<button type="button" class="ink-done" data-i="done">${o.readonly?T('关闭','Close'):T('完成','Done')}</button></div>
    <div class="ink-stage"><div class="ink-hold"></div><p class="ink-wait">${T('读取照片…','Loading photo…')}</p><form class="ink-text" hidden><textarea rows="1" maxlength="300" placeholder="${T('在这里打字','Type here')}"></textarea><button>${T('好了','OK')}</button></form></div>
    ${o.readonly?'':'<div class="ink-opts"></div><div class="ink-tools" role="toolbar"></div>'}`;
  document.body.append(dlg);dlg.showModal();
  const $=q=>dlg.querySelector(q),stage=$('.ink-stage'),hold=$('.ink-hold'),form=$('.ink-text'),area=form.querySelector('textarea');
  const pages={};for(const f of o.files){const p=pageOf(o.ink,f.i);if(p)pages[f.i]=p;}
  let at=Math.max(0,o.files.findIndex(f=>f.i===o.start)),p=null,fit=1,z=1,tx=0,ty=0,sel=-1,undo=[],redo=[],typing=null,dirty=false,saving=null,timer=0,closed=false;
  let tool=o.readonly?'move':mem.tool;
  const file=()=>o.files[at];
  /* ---- view ---- */
  const place=()=>{const s=hold.firstElementChild;if(!s||!p)return;const [w,h]=sheet(p);s.style.width=w*z+'px';s.style.height=h*z+'px';hold.style.transform=`translate(${tx}px,${ty}px)`;$('[data-i=fit]').textContent=Math.round(z/fit*100)+'%';};
  const clamp=()=>{const [w,h]=sheet(p),W=stage.clientWidth,H=stage.clientHeight,m=60;
    tx=w*z<=W?(W-w*z)/2:Math.min(m,Math.max(W-w*z-m,tx));ty=h*z<=H?(H-h*z)/2:Math.min(m,Math.max(H-h*z-m,ty));};
  const reset=()=>{const [w,h]=sheet(p);fit=z=Math.max(.02,Math.min((stage.clientWidth-16)/w,(stage.clientHeight-16)/h));clamp();place();};
  const zoomAt=(k,x=stage.clientWidth/2,y=stage.clientHeight/2)=>{if(!p)return;const n=Math.min(fit*8,Math.max(fit,z*k));tx=x-(x-tx)*n/z;ty=y-(y-ty)*n/z;z=n;clamp();place();};
  const paint=()=>{const g=hold.querySelector('.ink-marks');if(g)g.innerHTML=p.m.map((m,i)=>markSvg(m,i===sel)).join('');};
  const full=()=>{hold.innerHTML=sheetSvg(file().src,p,sel);place();};
  function load(){
    const f=file(),wait=$('.ink-wait');p=null;sel=-1;hold.innerHTML='';wait.hidden=false;wait.textContent=T('读取照片…','Loading photo…');
    $('.ink-pages').innerHTML=o.files.length>1?`<button type="button" data-i="prev" ${at?'':'disabled'} aria-label="${T('上一页','Previous page')}">‹</button>${at+1} / ${o.files.length}<button type="button" data-i="next" ${at<o.files.length-1?'':'disabled'} aria-label="${T('下一页','Next page')}">›</button>`:'';
    const img=new Image();
    img.onload=()=>{if(closed||f!==file())return;wait.hidden=true;p=pages[f.i]||(pages[f.i]={h:1000,r:0,m:[]});if(!p.m.length)p.h=Math.round(1000*img.naturalHeight/img.naturalWidth)||1333;full();reset();bar();};
    img.onerror=()=>{if(closed||f!==file())return;wait.textContent=T('照片打不开，请检查网络再试。','The photo did not open. Check the connection.');};
    img.src=f.src;
  }
  /* ---- changes ---- */
  const say=t=>{const s=$('.ink-state');if(s)s.textContent=t;};
  function change(next){undo.push([file().i,p]);if(undo.length>100)undo.shift();redo=[];set(next);}
  function set(next){const turn=next.r!==p.r;p=pages[file().i]=next;touched();if(turn){full();reset();}else paint();bar();}
  function touched(){dirty=true;say(T('还没存','Not saved'));clearTimeout(timer);timer=setTimeout(()=>{if(!typing)save().catch(()=>{});},3000);}
  const marks=m=>({...p,m});
  function back(from,to){const x=from.pop();if(!x)return;const i=o.files.findIndex(f=>f.i===x[0]);
    to.push([x[0],pages[x[0]]]);sel=-1;
    if(i!==at){pages[x[0]]=x[1];at=i;touched();load();}else set(x[1]);}
  const result=()=>{const out={};for(const [i,q] of Object.entries(pages))if(q.r||q.m.length)out[i]=q;return out;};
  function save(){
    clearTimeout(timer);
    if(saving)return saving.catch(()=>{}).then(()=>save());
    if(!dirty)return Promise.resolve();
    dirty=false;say(T('保存中…','Saving…'));
    saving=Promise.resolve(o.save(result())).then(()=>{if(!dirty)say(T('✓ 已存','✓ Saved'));},e=>{dirty=true;say(T('没存到，请检查网络','Not saved: check the connection'));throw e;}).finally(()=>{saving=null;});
    return saving;
  }
  const close=()=>{if(closed)return;closed=true;clearTimeout(timer);watch.disconnect();dlg.close();dlg.remove();o.closed?.();};
  async function done(){
    if(o.readonly)return close();
    endText();const b=$('.ink-done');b.disabled=true;
    try{await save();close();}
    catch(e){b.disabled=false;if(e?.gone){close();return;}
      if(!$('[data-i=drop]'))b.insertAdjacentHTML('beforebegin',`<button type="button" data-i="drop">${T('不存，直接离开','Leave without saving')}</button>`);}
  }
  /* ---- text ---- */
  function startText(i,m){typing={i,m,was:p};sel=i;form.hidden=false;area.value=m.t;paintTyping();area.focus();}
  function paintTyping(){const m={...typing.m,t:area.value},list=[...typing.was.m];if(typing.i<list.length)list[typing.i]=m;else list.push(m);p={...typing.was,m:list};paint();}
  function endText(){
    if(!typing)return;const {i,was}=typing,m={...typing.m,t:area.value.trim()};typing=null;form.hidden=true;area.blur();
    const old=was.m[i];p=was;
    if(!m.t&&!old){sel=-1;paint();bar();return;}
    if(old&&old.t===m.t&&old.c===m.c&&old.s===m.s){paint();bar();return;}
    const list=[...was.m];if(!m.t){list.splice(i,1);sel=-1;}else list[i]=m;
    change(marks(list));
  }
  form.onsubmit=e=>{e.preventDefault();endText();};
  area.oninput=()=>{if(typing)paintTyping();};
  area.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();endText();}};
  /* ---- tools ---- */
  const TOOLS=[['move','✋','移动','Move'],['p','✏️','笔','Pen'],['h','🖍️','荧光笔','Highlight'],['ok','✓','对','Tick'],['no','✗','错','Cross'],['t','T','文字','Text'],['emoji',null,'表情','Emoji'],['rub','🧽','胶擦','Eraser']];
  const sizeKind=m=>m?(m.k!=='t'?'mark':isEmoji(m.t)?'emoji':'t'):tool==='t'?'t':tool==='emoji'?'emoji':'mark';
  function bar(){
    if(o.readonly)return;
    const m=p?.m[sel],lit=tool==='h'&&!m,cur=m?m.c:lit?mem.hc:mem.c;
    const swatches=(lit?['#ffd400','#6be36b','#ff8ac6','#62c9ff','#ffa24d']:COLORS);
    const colours=`<span class="ink-colours">${swatches.map(c=>`<button type="button" class="ink-c ${c===cur?'on':''}" data-c="${c}" style="--c:${c}" aria-label="${T('颜色','Colour')} ${c}"></button>`).join('')}<label class="ink-c any ${swatches.includes(cur)?'':'on'}" title="${T('别的颜色','Other colour')}"><input type="color" value="${colour(cur)}" aria-label="${T('别的颜色','Other colour')}"></label></span>`;
    const widths=(lit?[18,30,50]:WIDTHS).map((w,i)=>`<button type="button" class="ink-w ${w===(lit?mem.hw:mem.w)?'on':''}" data-w="${w}" aria-label="${T(['细','中','粗'][i],['Thin','Medium','Thick'][i])}"><i style="height:${[3,6,11][i]}px"></i></button>`).join('');
    const size=`<button type="button" data-i="small" aria-label="${T('小一点','Smaller')}"><i>${T('小','Smaller')} </i>−</button><button type="button" data-i="big" aria-label="${T('大一点','Bigger')}"><i>${T('大','Bigger')} </i>＋</button>`;
    const noColour=(m&&isEmoji(m.t))||(!m&&tool==='emoji');
    let html='';
    if(m)html=(noColour?'':colours)+size+(m.k==='t'&&!isEmoji(m.t)?`<button type="button" data-i="edit">${T('改字','Edit')}</button>`:'')+`<button type="button" data-i="del" aria-label="${T('删除','Delete')}">🗑<i> ${T('删除','Delete')}</i></button>`;
    else if(tool==='p'||tool==='h')html=colours+widths;
    else if(tool==='emoji')html=`<span class="ink-emoji">${EMOJI.map(e=>`<button type="button" data-e="${e}" class="${e===mem.emoji?'on':''}">${e}</button>`).join('')}</span>${size}`;
    else if(['ok','no','t'].includes(tool))html=colours+size+`<small>${tool==='t'?T('点照片上要写字的地方','Tap where the words go'):T('点一下就盖上去，按住可以拉动','Tap to stamp, drag to move')}</small>`;
    else html=`<small>${tool==='rub'?T('擦到哪一笔，那一笔就不见','Rub a mark to remove it'):T('拉动照片；点圈、文字、✓✗ 可以移动或改','Drag the photo; tap a circle, words or a tick to change it')}</small>`;
    $('.ink-opts').innerHTML=html;
    $('.ink-tools').innerHTML=TOOLS.map(([k,ico,zh,en])=>`<button type="button" data-tool="${k}" class="${k===tool?'on':''} k-${k}" aria-pressed="${k===tool}"><b>${ico||mem.emoji}</b><span>${T(zh,en)}</span></button>`).join('')
      +`<button type="button" data-i="undo" ${undo.length?'':'disabled'}><b>↶</b><span>${T('撤销','Undo')}</span></button><button type="button" data-i="redo" ${redo.length?'':'disabled'}><b>↷</b><span>${T('重做','Redo')}</span></button>`;
  }
  const edit=patch=>{   // the selected mark, or the one being typed
    if(typing){typing.m={...typing.m,...patch};paintTyping();bar();return;}
    if(p?.m[sel])change(marks(p.m.map((m,i)=>i===sel?{...m,...patch}:m)));};
  function setColour(c){if(p?.m[sel])edit({c});if(tool==='h'&&!p?.m[sel])mem.hc=c;else mem.c=c;bar();}
  function setSize(k){const m=typing?.m||p?.m[sel];
    if(m?.d){const [a,b,c,e]=inside(m.d),x=(a+c)/2,y=(b+e)/2;if(k>1?Math.max(c-a,e-b)<1500:Math.max(c-a,e-b)>16)edit({d:m.d.map((v,i)=>Math.round(i%2?y+(v-y)*k:x+(v-x)*k))});return;}
    const kind=sizeKind(m),s=Math.round(Math.min(400,Math.max(14,(m?.s||mem.s[kind])*k)));mem.s[kind]=s;if(m)edit({s});else say(T(`大小 ${s}`,`Size ${s}`));}
  dlg.addEventListener('input',e=>{if(e.target.type==='color')mem[tool==='h'&&!p?.m[sel]?'hc':'c']=e.target.value;});
  dlg.addEventListener('change',e=>{if(e.target.type==='color')setColour(e.target.value);});
  // keep the keyboard open while a colour or size is tapped
  dlg.addEventListener('pointerdown',e=>{if(typing&&e.target.closest('.ink-opts button'))e.preventDefault();});
  dlg.addEventListener('mousedown',e=>{if(typing&&e.target.closest('.ink-opts button'))e.preventDefault();});
  dlg.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.closest('form'))return;const k=b.dataset.i;
    if(b.dataset.c)return setColour(b.dataset.c);
    if(k==='small'||k==='big')return p&&setSize(k==='big'?1.25:.8);
    endText();
    if(k==='done')done();else if(k==='drop')close();
    else if(b.dataset.w){mem[tool==='h'?'hw':'w']=Number(b.dataset.w);bar();}
    else if(b.dataset.e){mem.emoji=b.dataset.e;bar();}
    else if(b.dataset.tool){tool=mem.tool=b.dataset.tool;sel=-1;if(p)paint();bar();}
    else if(k==='prev'||k==='next'){at+=k==='next'?1:-1;load();}
    else if(!p)return;
    else if(k==='in')zoomAt(1.4);else if(k==='out')zoomAt(1/1.4);else if(k==='fit')reset();
    else if(k==='turn'){sel=-1;change({...p,r:(p.r+1)%4});}
    else if(k==='undo')back(undo,redo);else if(k==='redo')back(redo,undo);
    else if(k==='del'){const i=sel;sel=-1;change(marks(p.m.filter((m,j)=>j!==i)));}
    else if(k==='edit')startText(sel,p.m[sel]);
  });
  dlg.addEventListener('cancel',e=>{e.preventDefault();if(typing)endText();else done();});
  dlg.addEventListener('close',()=>{if(!closed)done();});   // a phone's back button may skip "cancel"
  dlg.addEventListener('keydown',e=>{
    if(typing||o.readonly)return;const c=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
    if(c&&key==='z'){e.preventDefault();e.shiftKey?back(redo,undo):back(undo,redo);}
    else if(c&&key==='y'){e.preventDefault();back(redo,undo);}
    else if((key==='delete'||key==='backspace')&&p?.m[sel]){e.preventDefault();$('[data-i=del]').click();}
  });
  /* ---- fingers, mouse, stylus ---- */
  const down=new Map();let act=null,penSeen=false,wasPinch=false;
  const xy=e=>{const q=stage.getBoundingClientRect();return [e.clientX-q.left,e.clientY-q.top];};
  const toPhoto=(x,y)=>unturned(p,(x-tx)/z,(y-ty)/z);
  const inside=d=>{let a=1e9,b=1e9,c=-1e9,e=-1e9;for(let i=0;i<d.length;i+=2){a=Math.min(a,d[i]);c=Math.max(c,d[i]);b=Math.min(b,d[i+1]);e=Math.max(e,d[i+1]);}return [a,b,c,e];};
  const shift=(m,dx,dy)=>m.d?{...m,d:m.d.map((v,i)=>Math.round(v+(i%2?dy:dx)))}:{...m,x:Math.round(m.x+dx),y:Math.round(m.y+dy)};
  const hitAt=(x,y,every)=>{for(let i=p.m.length-1;i>=0;i--)if((every||!p.m[i].d)&&hit(p.m[i],x,y,8/z))return i;return -1;};
  const live=()=>hold.querySelector('.ink-marks');
  const cancel=()=>{if(act?.el)act.el.remove();if(act?.was){p=act.was;paint();}act=null;};
  stage.addEventListener('pointerdown',e=>{
    if(!p||e.target.closest('form'))return;
    if(typing){endText();return;}
    e.preventDefault();try{stage.setPointerCapture(e.pointerId);}catch{}
    const [x,y]=xy(e);down.set(e.pointerId,[x,y]);if(e.pointerType==='pen')penSeen=true;
    if(down.size>1){cancel();const [a,b]=[...down.values()];act={k:'pinch',d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};wasPinch=true;return;}
    wasPinch=false;
    const [u,v]=toPhoto(x,y),pan=()=>{act={k:'pan',x,y,moved:false};};
    if(o.readonly||e.button===1||e.button===2||(penSeen&&e.pointerType==='touch'&&['p','h','rub'].includes(tool)))return pan();
    if(tool==='p'||tool==='h'){sel=-1;const m={k:tool,c:tool==='h'?mem.hc:mem.c,w:tool==='h'?mem.hw:mem.w,d:[u,v]};
      live().insertAdjacentHTML('beforeend',markSvg(m));act={k:'draw',m,el:live().lastElementChild};return;}
    if(tool==='rub'){act={k:'rub',was:p};rub(u,v);return;}
    const i=hitAt(u,v,tool==='move');   // the hand can also pick up a line or a circle
    if(i>=0){sel=i;paint();bar();act={k:'drag',i,u,v,was:p,moved:false};return;}
    if(tool==='move'){if(sel>=0){sel=-1;paint();bar();}return pan();}
    act={k:'put',u,v,x,y};
  });
  const rub=(u,v)=>{const i=hitAt(u,v,true);if(i>=0){p={...p,m:p.m.filter((m,j)=>j!==i)};paint();}};
  stage.addEventListener('pointermove',e=>{
    if(!down.has(e.pointerId)||!p)return;const [x,y]=xy(e);down.set(e.pointerId,[x,y]);if(!act)return;
    if(act.k==='pinch'){if(down.size<2)return;const [a,b]=[...down.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1])||1,cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;
      tx+=cx-act.x;ty+=cy-act.y;zoomAt(d/act.d,cx,cy);act.d=d;act.x=cx;act.y=cy;return;}
    if(act.k==='pan'){tx+=x-act.x;ty+=y-act.y;act.x=x;act.y=y;clamp();place();return;}
    const [u,v]=toPhoto(x,y);
    if(act.k==='draw'){
      for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const [a,b]=toPhoto(...xy(q)),d=act.m.d;if(Math.hypot(a-d.at(-2),b-d.at(-1))*z>1.2)d.push(a,b);}
      act.el.setAttribute('d',pathD(act.m.d));}
    else if(act.k==='rub')rub(u,v);
    else if(act.k==='drag'){if(!act.moved&&Math.hypot(u-act.u,v-act.v)*z<4)return;act.moved=true;
      p={...act.was,m:act.was.m.map((m,i)=>i===act.i?shift(m,u-act.u,v-act.v):m)};paint();}
  });
  const up=e=>{
    if(!down.delete(e.pointerId))return;
    if(e.type==='pointercancel'||wasPinch||!act){if(act&&act.k!=='pinch')cancel();if(!down.size)act=null;return;}
    const a=act;act=null;
    if(a.k==='draw')change(marks([...p.m,{...a.m,d:thin(a.m.d)}]));
    else if(a.k==='rub'||(a.k==='drag'&&a.moved)){const next=p;if(next!==a.was){p=a.was;change(next);}}
    else if(a.k==='put'){
      const [x,y]=xy(e);if(Math.hypot(x-a.x,y-a.y)>14)return;   // a swipe, not a tap
      const m={x:Math.round(a.u),y:Math.round(a.v),c:mem.c,s:mem.s[sizeKind()],a:(360-p.r*90)%360};
      if(tool==='t')startText(p.m.length,{k:'t',t:'',...m});
      else{sel=-1;change(marks([...p.m,tool==='emoji'?{k:'t',t:mem.emoji,...m}:{k:tool,...m}]));}
    }
  };
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  // otherwise Chrome on phones swallows the first tap on a button after a stroke
  stage.addEventListener('touchstart',e=>{if(!e.target.closest('form'))e.preventDefault();},{passive:false});
  stage.addEventListener('wheel',e=>{e.preventDefault();if(p)zoomAt(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*(e.ctrlKey?.01:.0018)),...xy(e));},{passive:false});
  for(const g of ['gesturestart','gesturechange'])dlg.addEventListener(g,e=>e.preventDefault());   // iPhone would zoom the whole page
  /* turned phone, keyboard: stay at the same zoom, unless the whole page was showing */
  const watch=new ResizeObserver(()=>{if(!p||typing)return;const k=z/fit,[w,h]=sheet(p);reset();if(k>1.01){z=fit*k;tx=(stage.clientWidth-w*z)/2;ty=(stage.clientHeight-h*z)/2;clamp();place();}});watch.observe(stage);
  bar();load();
}
window.LumiInk={open,photo,has,thin,hit,turned,unturned,markSvg};
})();
