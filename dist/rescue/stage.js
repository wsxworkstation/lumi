/* 星环防线 — the picture, shared by the big screen and the phones: a neon arcade look. Deep black space, the station's
   glowing ring along the bottom, every student a neon turret on it, meteors as glowing outlines, bright bullet streaks,
   sparks and shockwaves. A 1200×675 world fitted into the window. The still parts (space, stars, the station's body)
   are drawn once into a picture; glow comes from drawing lines twice with "lighter" blending (no per-frame blur, so
   phones keep up). window.RescueStage.render(ctx, cw, ch, dpr, view, now, opts) and .viewport(cw, ch, opts). */
(root=>{
  'use strict';
  const R=root.RescueGame,C=R.C,W=C.W,H=C.H,RING=C.RING,TAU=Math.PI*2;
  const FONT='"Orbitron","Noto Sans SC",system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
  // level 1 pink · level 2 orange · level 3 red · split purple · rage dark red · bomb yellow · golden · piece · alien bomb · UFO green · alien lime · King
  const COL={j:'#5ee7ff',w:'#ff8a3d',y:'#ff8a3d',c:'#ff3df0',s:'#ff3df0',m:'#ff8a3d',l:'#ff3d5a',p:'#b46bff',r:'#d4143a',x:'#ffd400',g:'#ffe53d',f:'#ff7bf2',d:'#ff4d4d',u:'#3dff8a',a:'#a6ff3d',b:'#ff2d55',k:'#ffffff',e:'#a6ff3d',h:'#9b4dff',n:'#3dffb5',q:'#4dd2ff',t:'#ff4fd8',o:'#c9d6ff',i:'#7fe8ff',z:'#ffe94d',v:'#c86bff'};
  // the five skills: name, English, colour (shared by the big screen, the phones and their HUD)
  const SKILL={spread:{name:'散弹',en:'SPREAD',col:'#2ef2ff'},rapid:{name:'连发',en:'RAPID',col:'#ffd23f'},laser:{name:'穿透雷射',en:'LASER',col:'#ff4fd8'},
    homing:{name:'追踪弹',en:'HOMING',col:'#3dff8a'},big:{name:'巨炮',en:'CANNON',col:'#ff8a3d'}};
  const SPIN={s:1.6,f:2.4,m:0.9,l:0.45,p:1.2,r:1.8,x:1,g:2,d:0,b:0.12,h:0.8,o:0.7,i:0.6,z:2.2};

  /* Pictures (Codex): put the files in ./img/ and list them here (key → file). Keys: bg (background), s m l p r x g f b
     (meteors by kind; b = the Meteor King), u (UFO), a0 a1 (alien, two frames), d (alien bomb). Until a picture has
     loaded, that thing is drawn in code, so a missing or slow file never breaks the game. See docs/star-ring-art.md. */
  // 2026-11-29: Codex's pictures (originals and prompts in design-samples/star-ring-2026-11-29/).
  const ART_FILES={bg:'bg.webp',n0:'n0.png',n1:'n1.png',q:'q.png',t:'t.png',o:'o.png',s:'s.png',m:'m.png',l:'l.png',p:'p.png',r:'r.png',x:'x.png',g:'g.png',f:'f.png',b:'b.png',u:'u.png',a0:'a0.png',a1:'a1.png',d:'d.png',
    // the second batch (design-samples/star-ring-fx-2026-11-29/): skill orbs, the black hole meteor, explosions and sparks
    'k-spread':'k-spread.png','k-rapid':'k-rapid.png','k-laser':'k-laser.png','k-homing':'k-homing.png','k-big':'k-big.png',h:'h.png',
    'fx-boom':'fx-boom.png','fx-big':'fx-big.png','fx-ufo':'fx-ufo.png','fx-alien':'fx-alien.png','fx-blast':'fx-blast.png','fx-nova':'fx-nova.png',
    'fx-gold':'fx-gold.png','fx-hit':'fx-hit.png','fx-ring':'fx-ring.png','fx-spark':'fx-spark.png','fx-warp':'fx-warp.png',
    // the fourth batch (design-samples/star-ring-foes-2026-12-03/): ice meteor, lightning meteor, space rift and their effects
    i:'i.png',z:'z.png',v:'v.png','fx-ice':'fx-ice.png','fx-zap':'fx-zap.png','fx-rift':'fx-rift.png','ice-shell':'ice-shell.png',
    // the bosses (Codex, 2026-12-03); c.png (the eye's charge orb) still to come: program-drawn until then
    'boss-rift':'boss-rift.png','boss-mother':'boss-mother.png','boss-eye-open':'boss-eye-open.png','boss-eye-shut':'boss-eye-shut.png',
    'boss-snake-head':'boss-snake-head.png','boss-snake-body':'boss-snake-body.png','boss-snake-tail':'boss-snake-tail.png',
    'boss-whale':'boss-whale.png','boss-whale-open':'boss-whale-open.png',w:'w.png',y:'y.png','fx-ring-cool':'fx-ring-cool.png',c:'c.png',j:'j.png',
    // the giant rift slowly tearing open (Codex, 2026-12-08, design-samples/star-ring-rift-tear-2026-12-08/): five stages on one canvas
    // (1280×512, centre 640,256), a red copy of the last, glass cracks, rocks, the slam-shut flash, the small and medium rifts
    'rift-tear-0':'rift-tear-0.png','rift-tear-1':'rift-tear-1.png','rift-tear-2':'rift-tear-2.png','rift-tear-3':'rift-tear-3.png','rift-tear-4':'rift-tear-4.png',
    'rift-tear-4-hot':'rift-tear-4-hot.png','rift-debris-1':'rift-debris-1.png','rift-debris-2':'rift-debris-2.png','rift-debris-3':'rift-debris-3.png',
    'fx-rift-snap':'fx-rift-snap.png','rift-mini':'rift-mini.png','rift-mid':'rift-mid.png',
    // the seventh batch (Codex, 2026-12-09, design-samples/star-ring-warn-2026-12-09/): the boss aim beam, its scan light and
    // arrows, the danger stretch on the base ring, the lock mark, and the black hole eye's inhale and gravity wave
    'warn-beam':'warn-beam.png','warn-beam-hot':'warn-beam-hot.png','warn-beam-scan':'warn-beam-scan.png','warn-chevron':'warn-chevron.png',
    'warn-zone':'warn-zone.png','warn-mark':'warn-mark.png','fx-eye-wave':'fx-eye-wave.png','fx-eye-suck':'fx-eye-suck.png'};
  const ART=new Map();let artRev=0;
  if(typeof Image==='function'&&typeof document!=='undefined'){const src=document.currentScript?.src||location.href,base=new URL('./img/',src),v=new URL(src).searchParams.get('v');
    // a picture that fails (slow classroom Wi-Fi, or the site being published just then) is tried again, up to 6 times
    const load=(k,f,n)=>{const im=new Image();im.decoding='async';im.onload=()=>{ART.set(k,im);artRev++;};
      im.onerror=()=>{if(n<6)setTimeout(()=>load(k,f,n+1),1500*(n+1));};const u=new URL(f,base);if(v)u.searchParams.set('v',v);if(n)u.searchParams.set('r',n);im.src=u.href;};
    for(const [k,f] of Object.entries(ART_FILES))load(k,f,0);}
  const art=k=>ART.get(k);
  // a white picture (the ring) in any colour, made once and kept
  const tints=new Map();
  // the lightning picture stretched from one point to another, yellow, flickering
  function zapPic(c,x0,y0,x1,y1,a){const pic=tinted('fx-zap',COL.z);if(!pic)return false;const L=Math.hypot(x1-x0,y1-y0);
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a*(0.75+0.25*Math.random());c.translate(x0,y0);c.rotate(Math.atan2(y1-y0,x1-x0));c.drawImage(pic,0,-L*0.09-10,L,L*0.18+20);c.restore();return true;}
  function tinted(k,col){const pic=art(k);if(!pic)return null;let cv=tints.get(k+col);if(cv)return cv;
    cv=document.createElement('canvas');cv.width=pic.naturalWidth;cv.height=pic.naturalHeight;const c=cv.getContext('2d');c.drawImage(pic,0,0);
    c.globalCompositeOperation='source-in';c.fillStyle=col;c.fillRect(0,0,cv.width,cv.height);c.globalCompositeOperation='lighter';c.globalAlpha=0.4;c.drawImage(pic,0,0);tints.set(k+col,cv);return cv;}
  // a picture as a flat one-colour shape (the shadows inside the giant rift), made once and kept
  function sil(k,col){const pic=art(k);if(!pic)return null;let cv=tints.get('sil|'+k+col);if(cv)return cv;
    cv=document.createElement('canvas');cv.width=pic.naturalWidth;cv.height=pic.naturalHeight;const c=cv.getContext('2d');c.drawImage(pic,0,0);
    c.globalCompositeOperation='source-in';c.fillStyle=col;c.fillRect(0,0,cv.width,cv.height);tints.set('sil|'+k+col,cv);return cv;}
  function viewport(cw,ch,o={}){
    const top=o.top||0,l=o.padL||0,r=o.padR||0,aw=cw-l-r,ah=ch-top,k=Math.min(aw/W,ah/H);
    return {k,ox:l+(aw-W*k)/2,oy:top+(ah-H*k)/2};
  }
  // LITE: a busy screen (a full class, or a slow computer / phone) draws simpler: two glow strokes instead of three, plain trails, no blur
  let LITE=false,RES=1;   // RES: device pixels per world unit, for sharp cached pictures (set by render / preview)
  const glow=(c,draw,col,w)=>{c.strokeStyle=col;if(!LITE){c.globalAlpha=0.22;c.lineWidth=w*3.2;draw();}c.globalAlpha=0.45;c.lineWidth=w*1.8;draw();c.globalAlpha=1;c.lineWidth=w;draw();};
  /* Parts that never change are drawn once into a small picture and reused. With 30 students the turrets, their names and
     the ring were most of the big screen's drawing time (2026-12-01: a class of 30 found it laggy). */
  const cache=new Map();
  function cached(key,w,h,ox,oy,res,paint){
    let p=cache.get(key);if(p)return p;
    const cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil(w*res));cv.height=Math.max(1,Math.ceil(h*res));
    const c=cv.getContext('2d');c.scale(res,res);c.translate(ox,oy);paint(c);
    p={cv,w,h,ox,oy};cache.set(key,p);if(cache.size>500)cache.delete(cache.keys().next().value);return p;
  }
  const put=(c,p)=>c.drawImage(p.cv,-p.ox,-p.oy,p.w,p.h);
  const qr=r=>Math.max(0.25,Math.round(r*8)/8);   // resolution in steps, so a slightly resized window reuses the pictures
  // names are drawn with the web fonts: forget the cached ones when the fonts arrive
  if(typeof document!=='undefined'&&document.fonts)document.fonts.addEventListener?.('loadingdone',()=>{for(const k of [...cache.keys()])if(k.startsWith('lb|'))cache.delete(k);});
  /* Keeps frames short: when drawing takes too long, the picture gets a little less sharp (and LITE), and back when it's easy. */
  function governor(cap){
    const g={q:1,cap,sum:0,n:0,at:0,
      track(ms,now){g.sum+=ms;g.n++;if(now-g.at<2000)return false;const avg=g.sum/g.n;g.sum=g.n=0;g.at=now;
        const old=g.q;if(avg>13)g.q=Math.max(0.5,g.q*0.8);else if(avg<5&&g.q<1)g.q=Math.min(1,g.q*1.12);return g.q!==old;},
      dpr(){const d=Math.min(g.cap,(root.devicePixelRatio||1)*(root.TouchGuard?root.TouchGuard.scale():1));return Math.max(Math.min(1,d),d*g.q);},
      lite(players){return players>=16||g.q<0.95;}};
    return g;
  }
  // (a soft glow only on the few big words; the many small names stay plain so phones keep up)
  function text(c,s,x,y,{size=16,color='#fff',weight=700,align='center',base='middle',alpha=1,glowing=size>=20}={}){
    c.font=`${weight} ${size}px ${FONT}`;c.textAlign=align;c.textBaseline=base;c.globalAlpha=alpha;
    if(glowing&&!LITE){c.shadowColor=color;c.shadowBlur=size*0.5;}c.fillStyle=color;c.fillText(s,x,y);c.shadowBlur=0;c.globalAlpha=1;
  }

  /* ── The still picture: space and the station's body under the ring ── */
  let bg=null,bgScale=0,bgRev=-1;
  function scenery(scale){
    const cv=document.createElement('canvas');cv.width=Math.ceil(W*scale);cv.height=Math.ceil(H*scale);const c=cv.getContext('2d');c.scale(scale,scale);
    const pic=art('bg');
    if(pic){const k=Math.max(W/pic.naturalWidth,H/pic.naturalHeight),w=pic.naturalWidth*k,h=pic.naturalHeight*k;c.drawImage(pic,(W-w)/2,(H-h)/2,w,h);}
    else{
    // twilight space: deep blue to violet with soft pink and blue clouds (not black — the teacher found black too dark)
    const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#17205c');sky.addColorStop(0.55,'#2a2a7a');sky.addColorStop(1,'#3f2f80');c.fillStyle=sky;c.fillRect(0,0,W,H);
    for(const [x,y,r,col] of [[230,170,420,'rgba(255,110,200,.20)'],[980,120,380,'rgba(80,170,255,.24)'],[620,600,560,'rgba(46,230,255,.16)'],[700,260,300,'rgba(150,110,255,.12)']]){
      const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);}
    const rnd=R.rng(11);
    for(let i=0;i<260;i++){const x=rnd()*W,y=rnd()*H*0.9,s=rnd()<0.08?1.6:rnd()*0.9+0.3;c.globalAlpha=0.25+rnd()*0.6;
      c.fillStyle=rnd()<0.15?'#9fe8ff':rnd()<0.25?'#ffb3f4':'#ffffff';c.fillRect(x,y,s,s);}
    c.globalAlpha=1;}
    // the station's body below the ring, with a faint hex grid
    c.save();c.beginPath();c.ellipse(RING.x,RING.y,RING.rx,RING.ry,0,0,TAU);c.clip();
    const body=c.createLinearGradient(0,RING.y-RING.ry,0,H);body.addColorStop(0,'#24357a');body.addColorStop(1,'#141c4c');c.fillStyle=body;c.fillRect(0,0,W,H);
    c.strokeStyle='rgba(120,230,255,.14)';c.lineWidth=1;
    for(let y=RING.y-RING.ry;y<H+20;y+=18)for(let x=(Math.round(y/18)%2)*16;x<W;x+=32){c.beginPath();for(let k=0;k<6;k++){const a=k*TAU/6;k?c.lineTo(x+Math.cos(a)*9,y+Math.sin(a)*9):c.moveTo(x+9,y);}c.closePath();c.stroke();}
    c.restore();
    // scan lines
    return cv;
  }

  /* ── Moving parts ── */
  const shapes=new Map();
  const shapeOf=m=>{let s=shapes.get(m.id);if(!s){s=R.shape(m);shapes.set(m.id,s);if(shapes.size>400)shapes.delete(shapes.keys().next().value);}return s;};
  function ring(c,hull,flash,now){
    const col=hull>60?'#2ef2ff':hull>30?'#ffb03d':'#ff3d5a',flick=hull<=30?0.7+0.3*Math.sin(now/60):1,res=qr(RES);
    // the glowing line and its segment marks, drawn once per colour (covers world x -60…1260, y 570…690)
    const p=cached('ring|'+col+'|'+flash+'|'+res,1320,120,60,-570,res,cc=>{
      const arc=()=>{cc.beginPath();cc.ellipse(RING.x,RING.y,RING.rx,RING.ry,0,Math.PI,TAU);cc.stroke();};
      cc.globalCompositeOperation='lighter';const was=LITE;LITE=false;glow(cc,arc,flash?'#ffffff':col,3);LITE=was;
      cc.strokeStyle=col;cc.globalAlpha=0.55;cc.lineWidth=2;
      for(let i=1;i<40;i++){const a=Math.PI+i*Math.PI/40,x=RING.x+Math.cos(a)*RING.rx,y=RING.y+Math.sin(a)*RING.ry,x2=RING.x+Math.cos(a)*(RING.rx-14),y2=RING.y+Math.sin(a)*(RING.ry-10);
        cc.beginPath();cc.moveTo(x,y);cc.lineTo(x2,y2);cc.stroke();}});
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=flick;put(c,p);c.restore();
  }
  /* A turret (2026-11-29 redrawn twice: the teacher found the old outline dome ugly, and a round head with an eye is too cute
     for this game): an armoured platform on the ring with a neon edge in the student's colour; on it a turning gun — an
     angular metal hull with a glowing energy core, a thick barrel with a muzzle brake and energy rings — a soft glow under it
     and a flash at the muzzle when it fires. Mine is a little bigger, with a pulsing ring and a marker. s: its size (bigger
     when few students share the ring, smaller when many do). */
  function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.arcTo(x+w,y,x+w,y+r,r);c.lineTo(x+w,y+h-r);c.arcTo(x+w,y+h,x+w-r,y+h,r);c.lineTo(x+r,y+h);c.arcTo(x,y+h,x,y+h-r,r);c.lineTo(x,y+r);c.arcTo(x,y,x+r,y,r);c.closePath();}
  const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.round(k<1?v*k:v+(255-v)*(k-1));return `rgb(${f(n>>16&255)},${f(n>>8&255)},${f(n&255)})`;};   // k<1 darker, k>1 lighter
  const HULL=[[-12,-8],[-6,-11],[6,-11],[13,-6],[13,6],[6,11],[-6,11],[-12,8]];
  function turretGlow(col,res){return cached('tg|'+col+'|'+res,72,72,36,30,res,c=>{
    const gl=c.createRadialGradient(0,6,0,0,6,36);gl.addColorStop(0,col);gl.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=0.3;c.fillStyle=gl;c.beginPath();c.arc(0,6,36,0,TAU);c.fill();});}
  function turretBase(col,res){return cached('tb|'+col+'|'+res,56,24,28,4,res,c=>{
    const plat=()=>{c.beginPath();c.moveTo(-23,16);c.lineTo(-18,6);c.lineTo(-9,2);c.lineTo(9,2);c.lineTo(18,6);c.lineTo(23,16);c.closePath();};
    plat();const pg=c.createLinearGradient(0,2,0,16);pg.addColorStop(0,'#9aa6e6');pg.addColorStop(0.35,'#4a56a6');pg.addColorStop(1,'#1a2058');c.fillStyle=pg;c.fill();
    c.strokeStyle='rgba(10,14,50,.8)';c.lineWidth=1;c.stroke();
    c.fillStyle='rgba(10,14,50,.55)';for(const x of [-14,-7,7,14]){rrect(c,x-2,10,4,4,1);c.fill();}   // vents
    // its neon edge in the student's colour
    c.globalCompositeOperation='lighter';const edge=()=>{c.beginPath();c.moveTo(-18,6);c.lineTo(-9,2);c.lineTo(9,2);c.lineTo(18,6);c.stroke();};
    c.lineCap='round';c.lineJoin='round';const was=LITE;LITE=false;glow(c,edge,col,1.6);LITE=was;});}
  function turretGun(col,res){return cached('tu|'+col+'|'+res,52,24,15,12,res,c=>{   // pointing right (angle 0)
    const bar=c.createLinearGradient(0,-4,0,4);bar.addColorStop(0,'#ffffff');bar.addColorStop(0.4,'#b8bfe8');bar.addColorStop(1,'#3f488a');
    c.fillStyle=bar;rrect(c,6,-4,23,8,2);c.fill();c.strokeStyle='rgba(10,14,50,.75)';c.lineWidth=0.9;c.stroke();
    const mz=c.createLinearGradient(0,-5.5,0,5.5);mz.addColorStop(0,shade(col,1.55));mz.addColorStop(0.5,col);mz.addColorStop(1,shade(col,0.45));   // the muzzle, in the student's colour
    c.fillStyle=mz;rrect(c,24,-5.5,9,11,2.2);c.fill();c.strokeStyle='rgba(10,14,50,.75)';c.lineWidth=0.9;c.stroke();c.fillStyle='#10143c';c.fillRect(31.2,-2.6,1.8,5.2);
    c.globalCompositeOperation='lighter';c.fillStyle=col;c.globalAlpha=0.9;c.fillRect(13,-4.2,2,8.4);c.fillRect(18,-4.2,2,8.4);c.globalCompositeOperation='source-over';c.globalAlpha=1;
    const hull=()=>{c.beginPath();HULL.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
    hull();const hg=c.createLinearGradient(-8,-11,5,11);hg.addColorStop(0,shade(col,1.7));hg.addColorStop(0.35,col);hg.addColorStop(1,shade(col,0.32));c.fillStyle=hg;c.fill();
    c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.1;c.stroke();
    c.save();c.scale(0.72,0.72);hull();c.restore();c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=0.9;c.stroke();   // bevel
    c.strokeStyle='rgba(10,14,50,.55)';c.lineWidth=1;c.beginPath();c.moveTo(-6,-11);c.lineTo(-9,0);c.lineTo(-6,11);c.stroke();   // a panel line
    // the energy core
    c.globalCompositeOperation='lighter';c.globalAlpha=0.45;c.fillStyle=col;c.beginPath();c.arc(2,0,8,0,TAU);c.fill();
    c.globalCompositeOperation='source-over';c.globalAlpha=1;c.beginPath();for(let i=0;i<6;i++){const q=i*TAU/6,x=2+Math.cos(q)*4.6,y=Math.sin(q)*4.6;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fillStyle='#141a4a';c.fill();
    c.globalCompositeOperation='lighter';c.globalAlpha=0.95;c.fillStyle=col;c.beginPath();c.arc(2,0,3.4,0,TAU);c.fill();
    c.fillStyle='#fff';c.globalAlpha=0.9;c.beginPath();c.arc(2,0,1.7,0,TAU);c.fill();});}
  function turret(c,T,col,a,me,away,now,fired=0,s=1){
    s*=me?1.15:1;const A=away?0.4:1,res=qr(RES*s);
    c.save();c.translate(T.x,T.y);c.scale(s,s);
    // glow under it, and my pulsing ring
    c.globalCompositeOperation='lighter';c.globalAlpha=away?0.2:1;put(c,turretGlow(col,res));
    if(me){const p=0.5+0.5*Math.sin(now/250);c.strokeStyle=col;c.globalAlpha=0.4+p*0.45;c.lineWidth=2.2;c.beginPath();c.ellipse(0,12,28+p*3,8+p,0,0,TAU);c.stroke();}
    c.globalCompositeOperation='source-over';c.globalAlpha=A;put(c,turretBase(col,res));
    // the gun, turned to aim, and the flash at the muzzle when it fires
    c.save();c.rotate(a);put(c,turretGun(col,res));
    if(fired>0){c.globalCompositeOperation='lighter';c.globalAlpha=fired;c.fillStyle=col;c.beginPath();c.arc(35,0,8,0,TAU);c.fill();c.fillStyle='#fff';
      c.beginPath();c.moveTo(46,0);c.lineTo(36.5,2.4);c.lineTo(35,8);c.lineTo(33.5,2.4);c.lineTo(27,0);c.lineTo(33.5,-2.4);c.lineTo(35,-8);c.lineTo(36.5,-2.4);c.closePath();c.fill();}
    c.restore();
    // mine: a marker above
    if(me){const b=Math.sin(now/220)*2.5;c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle=col;c.beginPath();c.moveTo(-6,-34+b);c.lineTo(6,-34+b);c.lineTo(0,-27+b);c.closePath();c.fill();}
    c.restore();
  }
  // A name under a turret, cut to fit (the Chinese name if there is one, else the first word).
  let mctx=null;
  function label(c,name,x,y,col,room,me){
    const size=me?13:11,res=qr(RES),key='lb|'+name+'|'+col+'|'+size+'|'+Math.round(room)+'|'+res;
    let p=cache.get(key);
    if(!p){mctx=mctx||document.createElement('canvas').getContext('2d');mctx.font=`700 ${size}px ${FONT}`;let n=String(name||'').trim();
      if(mctx.measureText(n).width>room){const parts=n.split(/\s+/);n=parts.find(s=>/[㐀-鿿]/.test(s))||parts[0];
        if(mctx.measureText(n).width>room){while(n.length>1&&mctx.measureText(n+'…').width>room)n=n.slice(0,-1);n+='…';}}
      const w=Math.ceil(mctx.measureText(n).width)+6,h=size+8;
      p=cached(key,w,h,w/2,h/2,res,cc=>text(cc,n,0,0,{size,color:col,weight:700}));}
    c.save();c.translate(x,y);put(c,p);c.restore();
  }
  // hits still needed: small marks in an arc above (UFOs, aliens, rocks with more than one hit)
  function pips(c,P,r,m,col){
    const n=m.max,arcLen=Math.min(TAU*0.9,n*0.32);c.lineWidth=3;c.lineCap='round';
    for(let i=0;i<n;i++){const a=-Math.PI/2-arcLen/2+(i+0.5)*arcLen/n;c.strokeStyle=i<m.hp?col:'rgba(255,255,255,.18)';c.globalAlpha=i<m.hp?0.95:0.6;
      c.beginPath();c.arc(P.x,P.y,r+9,a-arcLen/n*0.3,a+arcLen/n*0.3);c.stroke();}c.globalAlpha=1;
  }
  /* A UFO: a glowing saucer; while it hovers it locks onto the ring (a red line that brightens) before it fires. */
  function ufo(c,m,ct,now){
    const P=R.uState(m,ct),col=COL.u;
    if(P.hover>=0){const tx=P.tx,ty=R.ringY(tx),k=P.ch,blink=k>0.7?0.5+0.5*Math.sin(now/45):1;
      c.save();c.globalCompositeOperation='lighter';c.strokeStyle='#ff3d5a';c.globalAlpha=(0.25+k*0.6)*blink;c.lineWidth=1.5+k*3;c.setLineDash([12,8]);c.lineDashOffset=-now/20;
      c.beginPath();c.moveTo(P.x,P.y+10);c.lineTo(tx,ty);c.stroke();c.setLineDash([]);
      c.lineWidth=2.5;c.beginPath();c.arc(tx,ty,26-k*14,0,TAU);c.stroke();c.beginPath();c.moveTo(tx-34+k*14,ty);c.lineTo(tx+34-k*14,ty);c.moveTo(tx,ty-30+k*12);c.lineTo(tx,ty+12);c.stroke();
      const g=c.createRadialGradient(P.x,P.y+8,0,P.x,P.y+8,20+k*16);g.addColorStop(0,`rgba(255,80,100,${0.5*k})`);g.addColorStop(1,'rgba(255,0,60,0)');c.fillStyle=g;c.globalAlpha=1;c.beginPath();c.arc(P.x,P.y+8,20+k*16,0,TAU);c.fill();c.restore();}
    const pic=art('u');if(pic){c.drawImage(pic,P.x-40,P.y-20,80,40);c.save();pips(c,{x:P.x,y:P.y-6},24,m,col);c.restore();return P;}
    c.save();c.fillStyle='#143a30';c.beginPath();c.ellipse(P.x,P.y+2,30,10,0,0,TAU);c.fill();
    c.globalCompositeOperation='lighter';
    glow(c,()=>{c.beginPath();c.ellipse(P.x,P.y+2,30,10,0,0,TAU);c.stroke();},col,2.2);
    glow(c,()=>{c.beginPath();c.arc(P.x,P.y-2,13,Math.PI,TAU);c.stroke();},'#7ff7ff',1.8);
    for(let i=0;i<4;i++){const on=Math.floor(now/160+i)%4===0;c.fillStyle=on?'#ffffff':col;c.globalAlpha=on?1:0.6;c.beginPath();c.arc(P.x-18+i*12,P.y+4,2.4,0,TAU);c.fill();}
    c.globalAlpha=1;pips(c,{x:P.x,y:P.y-6},24,m,col);c.restore();
    return P;
  }
  /* An alien: a little neon invader (two poses), its fleet's colour. */
  const INV=[['..x.....x..','...x...x...','..xxxxxxx..','.xx.xxx.xx.','xxxxxxxxxxx','x.xxxxxxx.x','x.x.....x.x','...xx.xx...'],
             ['..x.....x..','x..x...x..x','x.xxxxxxx.x','xxx.xxx.xxx','xxxxxxxxxxx','.xxxxxxxxx.','..x.....x..','.x.......x.']];
  function alien(c,m,ct,now){
    const P=R.aPos(m,ct),col=COL.a,f=Math.abs(Math.floor(now/400+m.ox/62))%2,frame=INV[f],s=4.4,pic=art('a'+f);
    if(pic){c.drawImage(pic,P.x-32,P.y-24,64,48);c.save();pips(c,P,23,m,col);c.restore();return P;}
    c.save();c.globalCompositeOperation='lighter';c.fillStyle=col;c.shadowColor=col;c.shadowBlur=0;
    c.globalAlpha=0.35;c.fillRect(P.x-28,P.y-20,56,40);c.globalAlpha=1;
    frame.forEach((row,y)=>{for(let x=0;x<row.length;x++)if(row[x]==='x')c.fillRect(P.x-24.2+x*s,P.y-17.6+y*s,s,s);});
    pips(c,P,23,m,col);c.restore();
    return P;
  }
  /* A black hole swirl: dark centre, three glowing spiral arms turning (the black hole meteor's face and its warp). */
  function swirl(c,x,y,r,rot,alpha=1){
    const pic=art('fx-warp');
    c.save();c.globalAlpha=alpha;
    if(pic){c.globalCompositeOperation='source-over';c.translate(x,y);c.rotate(rot);c.drawImage(pic,-r*1.2,-r*1.2,2.4*r,2.4*r);c.restore();return;}
    c.globalCompositeOperation='lighter';
    const g=c.createRadialGradient(x,y,r*0.2,x,y,r);g.addColorStop(0,'rgba(155,77,255,.55)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    c.lineCap='round';
    for(let i=0;i<3;i++){c.beginPath();for(let j=0;j<=24;j++){const k=j/24,a=rot+i*TAU/3+k*3.2,d=r*(0.18+0.82*k);j?c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d):c.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}
      c.strokeStyle=i%2?'#ff4fd8':'#b98bff';c.lineWidth=Math.max(1.5,r*0.09);c.globalAlpha=alpha*0.9;c.stroke();}
    c.globalCompositeOperation='source-over';c.globalAlpha=alpha;c.fillStyle='#07020f';c.beginPath();c.arc(x,y,r*0.26,0,TAU);c.fill();
    c.strokeStyle='#e6d4ff';c.lineWidth=1.4;c.beginPath();c.arc(x,y,r*0.26,0,TAU);c.stroke();
    c.restore();
  }
  /* The black hole meteor: a dark violet rock with a turning black hole in it (Codex's picture when it comes); hidden while it warps. */
  function hole(c,m,ct,now){
    const P=R.mPos(m,ct);if(P.hid)return P;
    const r=C.KIND.h.r,rot=m.s*TAU+ct/1000*SPIN.h,pic=art('h'),Q=R.mPos(m,ct-200);
    c.save();c.globalCompositeOperation='lighter';const tr=c.createLinearGradient(Q.x,Q.y,P.x,P.y);tr.addColorStop(0,'rgba(0,0,0,0)');tr.addColorStop(1,COL.h);
    c.strokeStyle=tr;c.globalAlpha=0.55;c.lineWidth=r*0.9;c.lineCap='round';c.beginPath();c.moveTo(Q.x+(Q.x-P.x)*1.5,Q.y+(Q.y-P.y)*1.5);c.lineTo(P.x,P.y);c.stroke();c.restore();
    if(pic){c.save();c.translate(P.x,P.y);c.rotate(rot);c.drawImage(pic,-r*1.35,-r*1.35,r*2.7,r*2.7);c.restore();}
    else{const sh=shapeOf(m),path=()=>{c.beginPath();sh.forEach(([a,d],i)=>{const x=P.x+Math.cos(a+rot*0.3)*r*d,y=P.y+Math.sin(a+rot*0.3)*r*d;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();};
      path();c.fillStyle='#1a0f38';c.fill();swirl(c,P.x,P.y,r*0.95,-now/260);c.save();c.globalCompositeOperation='lighter';glow(c,()=>{path();c.stroke();},COL.h,2.4);c.restore();}
    c.save();pips(c,P,r,m,COL.h);
    if(P.k>0.78){const p=0.5+0.5*Math.sin(now/70);c.strokeStyle='#ff3d5a';c.globalAlpha=0.35+p*0.5;c.lineWidth=2;c.beginPath();c.arc(P.x,P.y,r+16+p*4,0,TAU);c.stroke();}
    c.restore();return P;
  }
  /* An alien escaping from a broken UFO: smaller, tilted the way it dives, a green thruster trail behind it. */
  function diver(c,m,ct,now){
    const P=R.mPos(m,ct),Q=R.mPos(m,ct-160),col=COL.e,f=Math.abs(Math.floor(now/200+m.id))%2,pic=art('a'+f),tilt=R.clamp(Math.atan2(P.x-Q.x,P.y-Q.y)*-0.5,-0.6,0.6);
    c.save();c.globalCompositeOperation='lighter';const tr=c.createLinearGradient(Q.x,Q.y,P.x,P.y);tr.addColorStop(0,'rgba(0,0,0,0)');tr.addColorStop(1,col);
    c.strokeStyle=tr;c.globalAlpha=0.7;c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(Q.x+(Q.x-P.x)*2,Q.y+(Q.y-P.y)*2);c.lineTo(P.x,P.y);c.stroke();c.restore();
    c.save();c.translate(P.x,P.y);c.rotate(tilt);
    if(pic)c.drawImage(pic,-31,-23,62,46);
    else{c.globalCompositeOperation='lighter';c.fillStyle=col;INV[f].forEach((row,y)=>{for(let x=0;x<row.length;x++)if(row[x]==='x')c.fillRect(-23.1+x*4.2,-16.8+y*4.2,4.2,4.2);});}
    c.restore();
    if(P.k>0.75){const p=0.5+0.5*Math.sin(now/70);c.save();c.strokeStyle='#ff3d5a';c.globalAlpha=0.35+p*0.5;c.lineWidth=2;c.beginPath();c.arc(P.x,P.y,34+p*4,0,TAU);c.stroke();c.restore();}
    return P;
  }
  /* ── The four new enemies (2026-12-02) ── program-drawn until Codex's pictures come (art keys n0/n1, q, t, o) */
  // A space snake: one disc a segment, green and blue in turn; a segment with no segment in front of it is a head (red eyes,
  // snapping jaws), so a snake broken in the middle has two heads. Drawn tail first, the head on top.
  let heads=new Set();
  function snakeSeg(c,m,ct,now){
    const P=R.mPos(m,ct);if(P.hid)return P;
    const Q=R.mPos(m,ct-140),a=Math.atan2(P.y-Q.y,P.x-Q.x),head=heads.has(m.id),r=C.KIND.n.r*(head?1.3:1),col=head||m.i%2===0?COL.n:'#2ee6ff';
    const ex=Math.cos(a),ey=Math.sin(a),nx=-ey,ny=ex,pic=art(head?'n0':'n1');
    if(pic){c.save();c.translate(P.x,P.y);c.rotate(a);c.drawImage(pic,-r*1.5,-r*1.5,r*3,r*3);c.restore();}
    else{
      c.save();c.fillStyle='#0f2b3a';c.beginPath();c.arc(P.x,P.y,r,0,TAU);c.fill();
      c.globalCompositeOperation='lighter';glow(c,()=>{c.beginPath();c.arc(P.x,P.y,r,0,TAU);c.stroke();},col,head?2.6:2);
      c.lineCap='round';
      if(head){c.globalCompositeOperation='source-over';c.fillStyle='#ff3d5a';
        for(const sd of [-1,1]){c.beginPath();c.arc(P.x+ex*r*0.3+nx*sd*r*0.42,P.y+ey*r*0.3+ny*sd*r*0.42,3.4,0,TAU);c.fill();}
        c.globalCompositeOperation='lighter';c.strokeStyle=COL.n;c.lineWidth=2.6;const open=0.35+0.3*Math.sin(now/110);
        for(const sd of [-1,1]){const bx=P.x+ex*r*0.75+nx*sd*r*0.45,by=P.y+ey*r*0.75+ny*sd*r*0.45;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+Math.cos(a+sd*open)*r*0.85,by+Math.sin(a+sd*open)*r*0.85);c.stroke();}}
      else{c.strokeStyle=col;c.globalAlpha=0.75;c.lineWidth=1.8;c.beginPath();c.moveTo(P.x-ex*r*0.35+nx*r*0.55,P.y-ey*r*0.35+ny*r*0.55);c.lineTo(P.x+ex*r*0.35,P.y+ey*r*0.35);c.lineTo(P.x-ex*r*0.35-nx*r*0.55,P.y-ey*r*0.35-ny*r*0.55);c.stroke();}
      c.restore();}
    if(P.k>0.8){const p=0.5+0.5*Math.sin(now/70);c.save();c.strokeStyle='#ff3d5a';c.globalAlpha=0.3+p*0.45;c.lineWidth=2;c.beginPath();c.arc(P.x,P.y,r+9+p*3,0,TAU);c.stroke();c.restore();}
    return P;
  }
  // A shield drone: a blue hexagon with three turning arms and a bright core; while its shield works, its reach is a turning
  // dashed circle (the bubbles on what it protects are drawn after everything: shields()).
  function drone(c,m,ct,now){
    const P=R.qPos(m,ct),col=COL.q,rot=now/500,pic=art('q');
    c.save();
    if(P.on){c.globalCompositeOperation='lighter';c.strokeStyle=col;c.globalAlpha=0.25;c.lineWidth=2;c.setLineDash([10,12]);c.lineDashOffset=-now/40;
      c.beginPath();c.arc(P.x,P.y,C.SHIELD.R,0,TAU);c.stroke();c.setLineDash([]);c.globalAlpha=1;c.globalCompositeOperation='source-over';}
    if(pic)c.drawImage(pic,P.x-30,P.y-30,60,60);
    else{const hex=()=>{c.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6+Math.PI/6;i?c.lineTo(P.x+Math.cos(a)*18,P.y+Math.sin(a)*18):c.moveTo(P.x+Math.cos(a)*18,P.y+Math.sin(a)*18);}c.closePath();};
      hex();c.fillStyle='#0d2a44';c.fill();c.globalCompositeOperation='lighter';glow(c,()=>{hex();c.stroke();},col,2.2);
      c.strokeStyle=col;c.lineWidth=2;for(let i=0;i<3;i++){const a=rot+i*TAU/3;c.beginPath();c.moveTo(P.x+Math.cos(a)*20,P.y+Math.sin(a)*20);c.lineTo(P.x+Math.cos(a)*29,P.y+Math.sin(a)*29);c.stroke();
        c.fillStyle=col;c.beginPath();c.arc(P.x+Math.cos(a)*30,P.y+Math.sin(a)*30,3,0,TAU);c.fill();}
      const k=0.6+0.4*Math.sin(now/140);c.fillStyle='#e8f8ff';c.globalAlpha=k;c.beginPath();c.arc(P.x,P.y,6,0,TAU);c.fill();c.globalAlpha=1;}
    c.globalCompositeOperation='source-over';pips(c,P,24,m,col);c.restore();
    return P;
  }
  // The shields: a bubble on every enemy a drone protects, and a thin beam from the drone to it
  function shields(c,ms,ct,now){
    const drones=ms.filter(m=>m.k==='q'&&ct>=m.t0&&R.qPos(m,ct).on);if(!drones.length)return;
    c.save();c.globalCompositeOperation='lighter';
    for(const e of ms){if(ct<e.t0||e.k==='q')continue;const P=R.ePos(e,ct);if(P.hid)continue;const q=R.shieldOf(e,P,ct,ms);if(!q||q.k!=='q')continue;const Q=R.qPos(q,ct),r=C.KIND[e.k].r+9;
      c.strokeStyle=COL.q;c.globalAlpha=0.28;c.lineWidth=1.5;c.beginPath();c.moveTo(Q.x,Q.y);c.lineTo(P.x,P.y);c.stroke();
      const hex=()=>{c.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6+now/900;i?c.lineTo(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r):c.moveTo(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r);}c.closePath();};
      c.globalAlpha=0.16;c.fillStyle=COL.q;hex();c.fill();c.globalAlpha=0.75;glow(c,hex,COL.q,1.6);}
    c.restore();
  }
  // A thief UFO: a magenta saucer with a claw; locked on, a beam reaches down to its student's turret, brighter and blinking
  // as it is about to steal; leaving with the bullets, two little yellow bullets hang under it.
  function thief(c,m,ct,now,who){
    const P=R.tPos(m,ct),col=COL.t,T=who&&who.turret(m.tg)||{x:m.tx,y:m.ty},pic=art('t');
    if(P.lock>=0){const k=P.lock,blink=k>0.65?0.55+0.45*Math.sin(now/40):1;
      c.save();c.globalCompositeOperation='lighter';
      const g=c.createLinearGradient(P.x,P.y,T.x,T.y);g.addColorStop(0,'rgba(255,79,216,'+((0.25+0.4*k)*blink)+')');g.addColorStop(1,'rgba(255,79,216,'+(0.05+0.2*k)+')');
      c.fillStyle=g;c.beginPath();c.moveTo(P.x-12,P.y+8);c.lineTo(P.x+12,P.y+8);c.lineTo(T.x+30,T.y);c.lineTo(T.x-30,T.y);c.closePath();c.fill();
      c.strokeStyle=col;c.globalAlpha=(0.4+0.5*k)*blink;c.lineWidth=2;c.beginPath();c.arc(T.x,T.y-4,30-k*10,0,TAU);c.stroke();
      if(k>0.5){c.fillStyle='#ffe53d';for(let i=0;i<3;i++){const u=((now/500+i/3)%1);c.globalAlpha=0.9*(1-u);c.beginPath();c.arc(T.x+(P.x-T.x)*u,T.y-10+(P.y+14-T.y)*u,3,0,TAU);c.fill();}}
      c.restore();}
    c.save();
    if(pic)c.drawImage(pic,P.x-40,P.y-22,80,44);
    else{c.fillStyle='#3a1037';c.beginPath();c.ellipse(P.x,P.y+2,30,10,0,0,TAU);c.fill();
      c.globalCompositeOperation='lighter';glow(c,()=>{c.beginPath();c.ellipse(P.x,P.y+2,30,10,0,0,TAU);c.stroke();},col,2.2);
      glow(c,()=>{c.beginPath();c.arc(P.x,P.y-2,12,Math.PI,TAU);c.stroke();},'#ffd1f4',1.6);
      c.strokeStyle=col;c.lineWidth=2.4;c.lineCap='round';const op=P.lock>=0?0.5+0.3*Math.sin(now/90):0.25;
      for(const sd of [-1,1]){c.beginPath();c.moveTo(P.x+sd*5,P.y+11);c.lineTo(P.x+sd*(9+op*6),P.y+21);c.lineTo(P.x+sd*4,P.y+27);c.stroke();}}
    if(P.gone&&m.done){c.globalCompositeOperation='source-over';c.fillStyle='#ffe53d';for(const dx of [-5,5]){c.fillRect(P.x+dx-2,P.y+18,4,9);}}
    c.globalCompositeOperation='source-over';pips(c,{x:P.x,y:P.y-6},24,m,col);c.restore();
    return P;
  }
  // A ghost meteor: a pale rock with dark eye holes; while it is gone only a faint dotted outline shows where it is
  function ghost(c,m,ct,now){
    const P=R.mPos(m,ct),r=C.KIND.o.r,rot=m.s*TAU+ct/1000*SPIN.o,sh=shapeOf(m),pic=art('o');
    const path=()=>{c.beginPath();sh.forEach(([a,d],i)=>{const x=P.x+Math.cos(a+rot)*r*d,y=P.y+Math.sin(a+rot)*r*d;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();};
    c.save();
    if(P.gh){c.globalAlpha=0.22;c.strokeStyle=COL.o;c.lineWidth=1.5;c.setLineDash([3,6]);path();c.stroke();c.restore();return P;}
    // fading in, and flickering in its last 250 ms before it goes
    const G=C.GHOST,cyc=G.ON+G.OFF,ph=((ct-m.t0+m.s*cyc)%cyc+cyc)%cyc,fade=Math.min(1,ph/120)*(ph>G.ON-250?0.55+0.45*Math.sin(now/25):1);
    c.globalAlpha=fade;
    if(pic){c.translate(P.x,P.y);c.rotate(rot);c.drawImage(pic,-r*1.3,-r*1.3,r*2.6,r*2.6);}
    else{path();c.fillStyle='#2b3157';c.fill();c.fillStyle='#0b0d22';for(const sd of [-1,1]){c.beginPath();c.ellipse(P.x+sd*r*0.32,P.y-r*0.1,r*0.17,r*0.24,0,0,TAU);c.fill();}
      c.globalCompositeOperation='lighter';glow(c,()=>{path();c.stroke();},COL.o,2.2);}
    c.restore();
    c.save();c.globalAlpha=fade;pips(c,P,r,m,COL.o);
    if(P.k>0.78){const p=0.5+0.5*Math.sin(now/70);c.strokeStyle='#ff3d5a';c.globalAlpha=0.35+p*0.5;c.lineWidth=2;c.beginPath();c.arc(P.x,P.y,r+16+p*4,0,TAU);c.stroke();}
    c.restore();
    return P;
  }

  /* ── Ice, lightning and the space rift (2026-12-03, the teacher's ideas) ── program-drawn (Codex: art keys i, z, v) */
  // a jagged lightning line from (x0,y0) to (x1,y1); it crackles (new kinks every 50 ms)
  function bolt(c,x0,y0,x1,y1,seed,col,w,now,kinks=7){
    const r=R.rng(seed*7919+Math.floor(now/50)),dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,pts=[[x0,y0]];
    for(let i=1;i<kinks;i++){const k=i/kinks,o=(r()-0.5)*Math.min(46,len*0.22);pts.push([x0+dx*k+nx*o,y0+dy*k+ny*o]);}pts.push([x1,y1]);
    const line=()=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
    c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';glow(c,line,col,w);c.strokeStyle='#fff';c.lineWidth=Math.max(1,w*0.45);c.globalAlpha=0.95;line();c.restore();
  }
  // an ice block around something frozen: clear blue crystal, white edges, a glint running over it
  function iceShell(c,P,r,now,id){
    const R2=r*1.35+6,ip=art('ice-shell');
    if(ip){c.save();c.translate(P.x,P.y);c.rotate((id%7)*0.21);c.globalAlpha=0.92;c.drawImage(ip,-R2*1.15,-R2*1.15,R2*2.3,R2*2.3);c.restore();
      c.save();c.globalCompositeOperation='lighter';c.fillStyle='#e8fbff';for(let i=0;i<3;i++){const a=now/600+i*2.1+id,d=R2*0.8;c.globalAlpha=0.5+0.5*Math.sin(now/120+i*2);const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;c.fillRect(x-0.8,y-4,1.6,8);c.fillRect(x-4,y-0.8,8,1.6);}c.restore();return;}
c.save();c.translate(P.x,P.y);c.rotate((id%7)*0.21);
    c.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6+0.3,d=R2*(0.92+((id*13+i*7)%5)*0.03);i?c.lineTo(Math.cos(a)*d,Math.sin(a)*d):c.moveTo(Math.cos(a)*d,Math.sin(a)*d);}c.closePath();
    const g=c.createLinearGradient(-R2,-R2,R2,R2);g.addColorStop(0,'rgba(220,250,255,.55)');g.addColorStop(0.5,'rgba(120,220,255,.32)');g.addColorStop(1,'rgba(60,170,255,.5)');
    c.fillStyle=g;c.fill();c.strokeStyle='rgba(235,252,255,.95)';c.lineWidth=2.2;c.stroke();
    c.clip();const gx=((now/4+id*40)%(R2*5))-R2*2.5;c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.moveTo(gx,-R2);c.lineTo(gx+R2*0.5,-R2);c.lineTo(gx-R2*0.2,R2);c.lineTo(gx-R2*0.7,R2);c.closePath();c.fill();
    c.restore();
    c.save();c.globalCompositeOperation='lighter';c.fillStyle='#e8fbff';for(let i=0;i<3;i++){const a=now/600+i*2.1+id,d=R2*0.8;const tw=0.5+0.5*Math.sin(now/120+i*2);c.globalAlpha=tw;
      const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;c.fillRect(x-0.8,y-4,1.6,8);c.fillRect(x-4,y-0.8,8,1.6);}c.restore();
  }
  // the ice meteor: a turning blue crystal with a frosty trail and white facets
  function iceRock(c,m,ct,now){
    const P=R.mPos(m,ct),r=C.KIND.i.r,rot=m.s*TAU+ct/1000*SPIN.i,pic=art('i'),Q=R.mPos(m,ct-240);
    c.save();c.globalCompositeOperation='lighter';
    if(!LITE){const tr=c.createLinearGradient(Q.x,Q.y,P.x,P.y);tr.addColorStop(0,'rgba(127,232,255,0)');tr.addColorStop(1,'rgba(180,245,255,.8)');c.strokeStyle=tr;}else c.strokeStyle=COL.i;
    c.globalAlpha=0.6;c.lineWidth=r*1.1;c.lineCap='round';c.beginPath();c.moveTo(Q.x+(Q.x-P.x)*1.6,Q.y+(Q.y-P.y)*1.6);c.lineTo(P.x,P.y);c.stroke();
    c.fillStyle='#dffaff';for(let i=0;i<4;i++){const k=((now/700+i/4+m.s)%1),x=P.x+(Q.x-P.x)*k*3+Math.sin(i*5+now/200)*8,y=P.y+(Q.y-P.y)*k*3;c.globalAlpha=1-k;c.fillRect(x-1,y-1,2,2);}
    c.restore();
    if(pic){c.save();c.translate(P.x,P.y);c.rotate(rot);c.drawImage(pic,-r*1.35,-r*1.35,r*2.7,r*2.7);c.restore();}
    else{c.save();c.translate(P.x,P.y);c.rotate(rot);
      const pts=[];for(let i=0;i<6;i++){const a=i*TAU/6,d=r*(i%2?0.86:1.08);pts.push([Math.cos(a)*d,Math.sin(a)*d]);}
      const shape=()=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
      const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#e9fdff');g.addColorStop(0.45,'#6fd6ff');g.addColorStop(1,'#1d5fd8');shape();c.fillStyle=g;c.fill();
      c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1.3;for(const [x,y] of pts){c.beginPath();c.moveTo(0,0);c.lineTo(x,y);c.stroke();}
      c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.moveTo(0,0);c.lineTo(pts[4][0],pts[4][1]);c.lineTo(pts[5][0],pts[5][1]);c.closePath();c.fill();
      c.globalCompositeOperation='lighter';glow(c,()=>{shape();c.stroke();},COL.i,2.2);c.restore();}
    c.save();c.globalCompositeOperation='lighter';const tw=0.5+0.5*Math.sin(now/90+m.id);c.fillStyle='#fff';c.globalAlpha=tw;c.fillRect(P.x+r*0.5-1,P.y-r*0.7-5,2,10);c.fillRect(P.x+r*0.5-5,P.y-r*0.7-1,10,2);c.restore();
    c.save();c.globalCompositeOperation='lighter';pips(c,P,r,m,COL.i);
    if(P.k>0.78){const p=0.5+0.5*Math.sin(now/70);c.strokeStyle='#ff3d5a';c.globalAlpha=0.35+p*0.5;c.lineWidth=2;c.beginPath();c.arc(P.x,P.y,r+16+p*4,0,TAU);c.stroke();}
    c.restore();return P;
  }
  // the lightning meteor: a dark rock split by glowing yellow veins, little bolts crackling around it; a jump leaves an afterimage and a bolt
  function boltRock(c,m,ct,now){
    const P=R.mPos(m,ct),r=C.KIND.z.r,rot=m.s*TAU+ct/1000*SPIN.z,pic=art('z'),sh=shapeOf(m);
    const path=(x,y)=>{c.beginPath();sh.forEach(([a,d],i)=>{const px=x+Math.cos(a+rot)*r*d,py=y+Math.sin(a+rot)*r*d;i?c.lineTo(px,py):c.moveTo(px,py);});c.closePath();};
    if(P.zj){c.save();c.globalAlpha=0.35;c.globalCompositeOperation='lighter';c.strokeStyle=COL.z;c.lineWidth=2;path(P.zx,P.y);c.stroke();c.restore();bolt(c,P.zx,P.y,P.x,P.y,m.id,COL.z,3,now,5);}
    const g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,r*2.2);g.addColorStop(0,`rgba(255,233,77,${0.35+0.15*Math.sin(now/45)})`);g.addColorStop(1,'rgba(255,233,77,0)');
    c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,r*2.2,0,TAU);c.fill();c.restore();
    if(pic){c.save();c.translate(P.x,P.y);c.rotate(rot);c.drawImage(pic,-r*1.35,-r*1.35,r*2.7,r*2.7);c.restore();}
    else{path(P.x,P.y);c.fillStyle='#231a3a';c.fill();
      c.save();path(P.x,P.y);c.clip();c.globalCompositeOperation='lighter';c.strokeStyle='#fff6a0';c.lineWidth=2.4;c.lineJoin='round';
      for(let i=0;i<3;i++){const a=rot*0.5+i*TAU/3;c.beginPath();c.moveTo(P.x,P.y);c.lineTo(P.x+Math.cos(a+0.4)*r*0.45,P.y+Math.sin(a+0.4)*r*0.45);c.lineTo(P.x+Math.cos(a-0.2)*r*0.7,P.y+Math.sin(a-0.2)*r*0.7);c.lineTo(P.x+Math.cos(a+0.15)*r*1.1,P.y+Math.sin(a+0.15)*r*1.1);c.stroke();}
      c.restore();c.save();c.globalCompositeOperation='lighter';glow(c,()=>{path(P.x,P.y);c.stroke();},COL.z,2.2);c.restore();}
    if(!LITE&&Math.floor(now/90+m.id)%3===0){const a=(now/97+m.id)%TAU;bolt(c,P.x+Math.cos(a)*r*0.9,P.y+Math.sin(a)*r*0.9,P.x+Math.cos(a+0.7)*r*1.9,P.y+Math.sin(a+0.7)*r*1.9,m.id+3,COL.z,1.4,now,3);}
    c.save();c.globalCompositeOperation='lighter';pips(c,P,r,m,COL.z);
    if(P.k>0.78){const p=0.5+0.5*Math.sin(now/70);c.strokeStyle='#ff3d5a';c.globalAlpha=0.35+p*0.5;c.lineWidth=2;c.beginPath();c.arc(P.x,P.y,r+16+p*4,0,TAU);c.stroke();}
    c.restore();return P;
  }
  // the space rift: a jagged tear in the sky, white-hot inside, purple fire around it, stars pulled into it; it grows and
  // trembles as its countdown runs out; the seconds left above it, its strength below
  const riftPts=new Map();
  /* The other bosses (2026-12-03): program-drawn, cooler; Codex's pictures (boss-*.png) are used when they come. */
  const meter=(c,x,y,got,need,col,label)=>{c.save();c.globalCompositeOperation='source-over';c.font=`900 16px ${FONT}`;c.textAlign='center';c.textBaseline='middle';
    const w=150,k=Math.min(1,got/Math.max(1,need));c.fillStyle='rgba(20,10,50,.75)';c.fillRect(x-w/2,y-9,w,18);c.fillStyle=col;c.fillRect(x-w/2,y-9,w*k,18);
    c.strokeStyle='#fff';c.lineWidth=1.5;c.strokeRect(x-w/2,y-9,w,18);c.fillStyle='#fff';c.fillText(`${label} ${Math.min(got,need)}/${need}`,x,y+1);c.restore();};
  const pic2=(c,p,x,y,w,h,flip)=>{c.save();c.translate(x,y);if(flip)c.scale(-1,1);c.drawImage(p,-w/2,-h/2,w,h);c.restore();};
  /* The giant rift slowly tearing open (2026-12-08, the user: the countdown number hid the boss; "慢慢撕开裂缝").
     No number, no ring: how wide it is open IS the countdown. Right after a burst it snaps shut to a thin glowing line;
     then it tears open wider and wider, the sky around it cracks like glass, rocks get sucked in; in the last 3 s it is
     wide open, turns red and shakes; then it bursts. */
  const tearSeed=new Map();
  // how far the giant rift is open: o 0.08 (a thin line) … 1 (wide open); hot in the last 3 s (heat 0→1); snap right after a burst
  function riftState(B,ct){const V=C.BV.rift,e=ct-B.t0,ph=e%V.BURST,k=ph/V.BURST,snap=e>=V.BURST&&ph<450;
    return {e,ph,k,snap,o:snap?1-0.92*(ph/450):0.08+0.92*Math.pow(k,1.35),hot:e>1500&&V.BURST-ph<3000,heat:e>1500&&V.BURST-ph<3000?1-(V.BURST-ph)/3000:0};}
  // for host.js / player.js (the hum and the heartbeat): the rift's state, or null when there is no giant rift
  /* The danger moment of each boss (2026-12-09, the same signals for all of them so students learn them: the edges
     darken, a heartbeat, a red warning line to where it will hit; no shaking). Returns null when there is no danger now.
     o 0..1 how strong; hot = heartbeat now, heat 0..1 inside the hot part; dark = how dark the edges get; tx,ty = where
     the red line points (r0 = where it starts, out from the boss's middle; la = how strong it is); hum = the low drone.
     King: the whole fight, as it comes down (hot: last 15 s). Mothership: while its cannon charges. Eye: while it is open
     and the class has not hit it enough yet (hot: its last 1.6 s). Rift: as it tears open (riftState). */
  /* The warning to where a boss will hit (2026-12-09 redrawn, the user: the dashed line and crosshair were ugly): a soft
     aim beam that brightens towards the target, small arrows flowing along it, and the stretch of the base ring it will
     hit glowing red. Stronger (and faster) when hot. */
  function warnBeam(c,RS,now){
    const a=RS.la*(0.75+0.25*Math.sin(now/(RS.hot?80:220))),tx=RS.tx,ty=RS.ty,dx=tx-RS.x,dy=ty-RS.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,
      s0=Math.min(RS.r0||0,L*0.5),x0=RS.x+ux*s0,y0=RS.y+uy*s0,len=L-s0-14,h=RS.heat||0;if(len<20)return;
    if(art('warn-beam')&&art('warn-chevron')&&art('warn-zone')){warnArt(c,RS,now,a,x0,y0,ux,uy,len,h);return;}
    c.save();c.lineCap='round';c.lineJoin='round';
    const G=(r,g,b,k0,k1)=>{const q=c.createLinearGradient(x0,y0,tx,ty);q.addColorStop(0,`rgba(${r},${g},${b},0)`);q.addColorStop(0.35,`rgba(${r},${g},${b},${(k0*a).toFixed(3)})`);q.addColorStop(1,`rgba(${r},${g},${b},${(k1*a).toFixed(3)})`);return q;};
    const seg=()=>{c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+ux*len,y0+uy*len);c.stroke();};
    c.strokeStyle=G(255,40,40,0.10,0.28);c.lineWidth=16+10*h;seg();                    // soft glow
    c.globalCompositeOperation='lighter';
    c.strokeStyle=G(255,70,50,0.25,0.65);c.lineWidth=4+2*h;seg();                       // the beam
    c.strokeStyle=G(255,225,210,0.35,0.9);c.lineWidth=1.4;seg();                        // a hot thin core
    // arrows flowing to the target
    const gap=54,sp=RS.hot?0.42:0.18,off=(now*sp)%gap,nx=-uy,ny=ux,w=7+3*h;c.strokeStyle='#ffb3a6';c.lineWidth=2.4;
    for(let d=gap-off;d<len-10;d+=gap){const f=d/len,x=x0+ux*d,y=y0+uy*d;c.globalAlpha=a*Math.min(1,f*2.2)*(0.35+0.65*f);
      c.beginPath();c.moveTo(x-ux*w+nx*w,y-uy*w+ny*w);c.lineTo(x,y);c.lineTo(x-ux*w-nx*w,y-uy*w-ny*w);c.stroke();}
    // the stretch of the ring it will hit
    const half=52+14*h,ring=(o,w2,col,al)=>{c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=w2;c.beginPath();
      for(let i=0;i<=16;i++){const x=tx-half*o+2*half*o*i/16;i?c.lineTo(x,R.ringY(x)-2):c.moveTo(x,R.ringY(x)-2);}c.stroke();};
    const p=0.6+0.4*Math.sin(now/(RS.hot?70:160));
    c.globalCompositeOperation='source-over';ring(1.3,22,'rgba(255,30,40,.55)',0.6*a*p);ring(1,7,'#ff3326',0.95*a);   // over the blue ring, so it reads red
    c.globalCompositeOperation='lighter';ring(0.8,2,'#ffc2b8',0.8*a*p);
    const S=c.createRadialGradient(tx,ty,0,tx,ty,half*1.3);S.addColorStop(0,`rgba(255,80,60,${(0.45*a*p).toFixed(3)})`);S.addColorStop(1,'rgba(255,30,30,0)');
    c.globalAlpha=1;c.fillStyle=S;c.translate(tx,ty);c.scale(1,0.45);c.beginPath();c.arc(0,0,half*1.3,0,TAU);c.fill();
    c.restore();
  }
  // the same warning with Codex's pictures (2026-12-09): the beam stretched from the boss to the target, the hot copy on top
  // near the hit, a scan light running down it, picture arrows, the danger band laid along the ring, a lock mark above it
  function warnArt(c,RS,now,a,x0,y0,ux,uy,len,h){
    const tx=RS.tx,ty=RS.ty,ang=Math.atan2(uy,ux),bh=34+12*h,p=0.6+0.4*Math.sin(now/(RS.hot?70:160));
    c.save();c.translate(x0,y0);c.rotate(ang);
    c.globalAlpha=a;c.drawImage(art('warn-beam'),0,-bh/2,len+10,bh);c.globalAlpha=a*0.45;c.drawImage(art('warn-beam'),0,-bh*0.3,len+10,bh*0.6);   // a second, thinner pass: a brighter core
    const hp=art('warn-beam-hot');if(RS.hot&&hp){c.globalAlpha=a*Math.min(1,0.3+h)*(0.85+0.15*Math.sin(now/60));c.drawImage(hp,0,-bh/2,len+10,bh);}
    const sc=art('warn-beam-scan');if(sc){const per=RS.hot?520:1100,u=(now%per)/per,sw=Math.min(110,len*0.4);
      c.globalCompositeOperation='lighter';c.globalAlpha=a*0.9*Math.sin(u*Math.PI);c.drawImage(sc,u*(len-sw*0.5)-sw*0.5,-bh/2,sw,bh);c.globalCompositeOperation='source-over';}
    const ch=art('warn-chevron'),gap=54,sp=RS.hot?0.42:0.18,off=(now*sp)%gap,cs=18+6*h;
    for(let d=gap-off;d<len-12;d+=gap){const f=d/len;c.globalAlpha=a*Math.min(1,f*2.2)*(0.4+0.6*f);c.drawImage(ch,d-cs/2,-cs/2,cs,cs);}
    c.restore();
    // the band on the ring: centred on the target, turned to the ring's slope there
    const half=72+16*h,sl=Math.atan2(R.ringY(tx+12)-R.ringY(tx-12),24);
    c.save();const S=c.createRadialGradient(tx,ty,0,tx,ty,half*1.2);S.addColorStop(0,`rgba(255,80,60,${(0.3*a*p).toFixed(3)})`);S.addColorStop(1,'rgba(255,30,30,0)');
    c.fillStyle=S;c.translate(tx,ty);c.scale(1,0.45);c.beginPath();c.arc(0,0,half*1.2,0,TAU);c.fill();c.restore();
    c.save();c.translate(tx,R.ringY(tx)-2);c.rotate(sl);c.globalAlpha=a*(0.75+0.25*p);const zh=half*0.5;c.drawImage(art('warn-zone'),-half,-zh/2,half*2,zh);c.restore();
    const mk=art('warn-mark');if(mk){const ms=26+6*h,bob=Math.sin(now/(RS.hot?90:240))*4;c.save();c.globalAlpha=a*(0.7+0.3*p);c.drawImage(mk,tx-ms/2,ty-48-ms/2+bob,ms,ms);c.restore();}
  }
  function bossPressure(ms,ct,n){
    const B=ms.find(m=>m.k==='b'&&m.hp>0&&ct>=m.t0);if(!B)return null;const bv=B.bv||'king',P=R.ePos(B,ct);
    if(bv==='rift'){const S=riftState(B,ct);return Object.assign(S,{bv,x:P.x,y:P.y,hid:P.hid,dark:0.12+0.5*S.o,hum:S.o});}
    if(bv==='king'){const k=R.clamp((ct-B.t0)/Math.max(1,B.t1-B.t0),0,1),left=B.t1-ct,hot=left<15000;
      return {bv,x:P.x,y:P.y,o:k,hot,heat:hot?R.clamp(1-left/15000,0,1):0,dark:0.04+0.26*k,hum:k*k,tx:B.x1,ty:B.y1,r0:C.KIND.b.r*1.2,la:R.clamp((k-0.45)/0.3,0,1)};}
    if(bv==='mother'){const cg=Array.isArray(B.cg)?B.cg:null;if(!cg)return null;const p=R.clamp((ct-cg[0])/C.BV.mother.CH,0,1);
      return {bv,x:P.x,y:P.y+48,o:p,hot:true,heat:p,dark:0.08+0.22*p,hum:0.4+0.6*p,tx:cg[3],ty:R.ringY(cg[3])-6,r0:0,la:1};}
    if(bv==='eye'){const V=C.BV.eye,e=ct-B.t0;if(!P.open||e<1500)return null;const i=Math.floor(e/R.bossCyc()),got=Array.isArray(B.og)&&B.og[0]===i?B.og[1]:0;
      if(got>=R.clamp(Math.round(Math.max(1,n||1)*V.NEED),2,14))return null;   // hit enough: it will not stare
      const p=R.clamp(P.ph/V.OPEN,0,1),tx=R.eyeTarget(B,i);
      return {bv,x:P.x,y:P.y,o:p,hot:P.ph>V.OPEN-1600,heat:R.clamp(1-(V.OPEN-P.ph)/1600,0,1),dark:0.04+0.2*p,hum:0.3*p,tx,ty:R.ringY(tx)-6,r0:60,la:0.4+0.6*p};}
    return null;
  }
  function riftTear(c,m,P,e,V,now){
    const {ph,k,snap,o,hot,heat}=riftState(m,m.t0+e);   // snap: it has just burst and is slamming shut
    const L=165+75*o,Hh=4+48*o,NE=26;
    let sd=tearSeed.get(m.id);if(!sd){const r=R.rng(m.id*7919+3);sd={edge:[],cracks:[],rocks:[]};
      for(let i=0;i<=NE;i++)sd.edge.push([r()*0.7+0.5,r()*0.7+0.5]);
      for(let i=0;i<16;i++){const u=r()*1.8-0.9,up=r()<0.5?-1:1,a=(up<0?-Math.PI/2:Math.PI/2)+(r()-0.5)*2.6+(u>0?-up*0.3:up*0.3),segs=[];let x=0,y=0;for(let j=0;j<3;j++){const b=a+(r()-0.5)*1.1;x+=Math.cos(b)*(0.3+r()*0.2);y+=Math.sin(b)*(0.3+r()*0.2);segs.push([x,y]);}const bi=r()<0.6?1+Math.floor(r()*2):0,ba=a+(r()<0.5?-1:1)*(0.6+r()*0.5);sd.cracks.push({u,up,segs,at:r(),bi,br:[Math.cos(ba)*0.35,Math.sin(ba)*0.35]});}
      for(let i=0;i<14;i++)sd.rocks.push([r()*TAU,r(),2+r()*4,r()]);
      tearSeed.set(m.id,sd);if(tearSeed.size>6)tearSeed.delete(tearSeed.keys().next().value);}
    const sh=hot?0.8+heat*1.7:0,x=P.x+(sh?Math.sin(now/23)*sh:0),y=P.y+(sh?Math.cos(now/29)*sh*0.6:0);
    const edgeY=(i,top)=>{const u=i/NE,t=Math.pow(Math.sin(u*Math.PI),0.8),j=sd.edge[i][top?0:1];return (top?-1:1)*Hh*t*j;};
    const lens=()=>{c.beginPath();for(let i=0;i<=NE;i++){const px=x-L+i*2*L/NE;i?c.lineTo(px,y+edgeY(i,true)):c.moveTo(px,y+edgeY(i,true));}for(let i=NE;i>=0;i--)c.lineTo(x-L+i*2*L/NE,y+edgeY(i,false));c.closePath();},lensS=()=>{lens();c.stroke();};
    // Codex's pictures: the five stages cross-fade (stage i under, stage i+1 fading in on top); without all five, the program drawing below
    const TA=[0,1,2,3,4].every(i=>art('rift-tear-'+i));
    c.save();if(P.hid)c.globalAlpha=0.25;
    // (the sky cracking like glass was tried and taken out on 2026-12-08: the user found it fake and ugly)
    // outer glow
    c.save();c.globalCompositeOperation='lighter';const gR=L*1.15,G=c.createRadialGradient(0,0,10,0,0,gR);
    G.addColorStop(0,hot?`rgba(255,60,110,${0.35+0.3*heat})`:`rgba(190,90,255,${0.2+0.3*o})`);G.addColorStop(0.55,hot?'rgba(255,40,90,.12)':'rgba(150,60,255,.1)');G.addColorStop(1,'rgba(120,20,255,0)');
    c.fillStyle=G;c.translate(x,y);c.scale(1,0.5);c.beginPath();c.arc(0,0,gR,0,TAU);c.fill();c.restore();
    if(TA){const st=o*4,i=Math.min(3,Math.floor(st)),f=st-i,pul=1+0.012*Math.sin(now/(hot?60:180)),w=640*pul,h=256*pul;
      c.save();c.drawImage(art('rift-tear-'+i),x-w/2,y-h/2,w,h);if(f>0.01){c.globalAlpha*=f;c.drawImage(art('rift-tear-'+(i+1)),x-w/2,y-h/2,w,h);}c.restore();
      const hp=art('rift-tear-4-hot');if(hot&&hp){c.save();c.globalAlpha*=Math.min(1,0.55+heat)*(0.88+0.12*Math.sin(now/70));c.drawImage(hp,x-w/2,y-h/2,w,h);c.restore();}
      // a faint turning glow in the middle of the void
      if(!LITE&&o>0.3){c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=0.35*o;c.translate(x,y);c.rotate(now/900);c.scale(1,0.35);
        const SG=c.createRadialGradient(0,0,2,0,0,90*o);SG.addColorStop(0,hot?'rgba(255,200,160,.9)':'rgba(200,230,255,.9)');SG.addColorStop(1,'rgba(120,80,255,0)');c.fillStyle=SG;c.beginPath();c.arc(0,0,90*o,0,TAU);c.fill();c.restore();}}
    else{
    // the void inside: a dark tear with a turning vortex
    c.save();lens();c.clip();
    const VG=c.createRadialGradient(x,y,2,x,y,L);VG.addColorStop(0,'#000');VG.addColorStop(0.45,'#0e0226');VG.addColorStop(1,hot?'rgba(110,10,50,.75)':'rgba(60,15,120,.7)');c.fillStyle=VG;c.fillRect(x-L,y-Hh,L*2,Hh*2);
    c.globalCompositeOperation='lighter';c.lineWidth=2.2;
    for(let i=0;i<(LITE?3:6);i++){const a0=now/(700-200*o)+i*TAU/6;c.strokeStyle=i%2?(hot?'#ff4d8a':'#9b5cff'):'#4dd2ff';c.globalAlpha=0.35+0.3*o;c.beginPath();
      for(let j=0;j<=20;j++){const r=4+j*L/20,a=a0+j*0.32;const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*(Hh/L)*1.4;j?c.lineTo(px,py):c.moveTo(px,py);}c.stroke();}
    c.fillStyle='#fff';for(let i=0;i<(LITE?6:14);i++){const t=((now/600)+i/14)%1,a=i*2.39,r=(1-t)*L;c.globalAlpha=t*0.9;c.beginPath();c.arc(x+Math.cos(a)*r,y+Math.sin(a)*r*(Hh/L),1.4,0,TAU);c.fill();}
    c.restore();
    // the lightning-crystal rift picture (Codex) along the tear; squashed thin when closed
    const p=art(Math.floor(now/140)%2&&art('boss-rift-2')?'boss-rift-2':'boss-rift');
    if(p){c.save();c.globalAlpha*=0.95;pic2(c,p,x,y,L*2.55,168*(0.16+0.95*o));
      if(hot&&!LITE){c.globalCompositeOperation='lighter';c.globalAlpha=0.35+0.5*heat*(0.6+0.4*Math.sin(now/60));pic2(c,tinted('boss-rift','#ff2d5a')||p,x,y,L*2.55,168*(0.16+0.95*o));}
      c.restore();}
    else{c.save();c.globalCompositeOperation='lighter';glow(c,lensS,hot?'#ff4d8a':'#e07bff',3);c.restore();}
    // the glowing lips of the tear
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=0.9;glow(c,lensS,hot?'#ff6b9a':'#f3c8ff',1.4);c.restore();}
    // something is coming through (2026-12-08, pressure): dark shapes of meteors move inside the tear; more, bigger and
    // shakier as it opens, red-rimmed in the last 3 s
    if(!P.hid&&o>0.4){const ry=(10+85*o)*0.5,rx=140+110*o,n=Math.min(LITE?3:6,hot?6:1+Math.round((o-0.4)/0.6*3)),kinds=['p','r','x','f','h'];
      c.save();c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.clip();
      for(let i=0;i<n;i++){const kd=kinds[i%5],dk=sil(kd,'#07010f'),rim=sil(kd,hot?'#ff3d6a':'#b48cff'),
          px=x+Math.sin(now/1400+i*2.3)*rx*0.62+(hot?Math.sin(now/37+i)*3*heat:0),py=y+Math.cos(now/1900+i*1.7)*ry*0.35,sz=20+18*o+heat*30+(i%3)*6;
        if(dk&&rim){c.globalAlpha=hot?0.7+0.3*Math.sin(now/80+i):0.55;c.drawImage(rim,px-sz*0.62,py-sz*0.62,sz*1.24,sz*1.24);c.globalAlpha=0.95;c.drawImage(dk,px-sz/2,py-sz/2,sz,sz);}
        else{c.globalAlpha=0.85;c.fillStyle='#0a0216';c.strokeStyle=hot?'#ff3d6a':'#b48cff';c.lineWidth=2;c.beginPath();c.arc(px,py,sz*0.42,0,TAU);c.fill();c.stroke();}}
      c.restore();}
    // rocks and dust sucked in
    if(!P.hid){c.save();c.fillStyle=hot?'#ffb3c6':'#cbb6ff';const n=Math.round((LITE?4:8)+6*o);
      for(let i=0;i<n;i++){const [a,s0,sz,sp]=sd.rocks[i%sd.rocks.length],t=((now/(1500-700*o))*(0.7+sp*0.6)+s0)%1,r=(1-t)*(L*1.6)+10,aa=a+t*2.2;
        c.globalAlpha=Math.min(1,t*2)*(1-t*0.3);const rx=x+Math.cos(aa)*r,ry=y+Math.sin(aa)*r*0.55,dp=art('rift-debris-'+(1+i%3));
        if(dp){const d=sz*4.5*(1-t*0.6);c.save();c.translate(rx,ry);c.rotate(aa*3+t*6);c.drawImage(dp,-d/2,-d/2,d,d);c.restore();}else{c.beginPath();c.arc(rx,ry,sz*(1-t*0.6),0,TAU);c.fill();}}
      c.restore();}
    // the slam shut right after a burst: a bright flash line
    if(snap){const a=1-ph/450,sp=art('fx-rift-snap');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a;
      if(sp){const w=700*(1+0.15*(1-a)),h=96*(0.7+0.9*a);c.drawImage(sp,x-w/2,y-h/2,w,h);}else{c.fillStyle='#fff';c.beginPath();c.ellipse(x,y,L*1.3,10+30*a,0,0,TAU);c.fill();}c.restore();}
    c.restore();
    return {x,y,o,hot,art:TA};
  }
  function bossDraw(c,m,ct,now){
    const P=R.ePos(m,ct),V=C.BV[m.bv],e=ct-m.t0;
    if(m.bv==='rift'){
      const T=riftTear(c,m,P,e,V,now);
      // its own lightning: more and longer as it opens
      if(!P.hid&&!T.art)for(let i=0;i<(LITE?1:2)+Math.round(T.o*(LITE?1:3));i++){const sd=Math.floor(now/90)+i*13,r=R.rng(sd+m.id),side=i%2?1:-1,x0=T.x+side*(60+r()*90),y0=T.y+(r()-0.5)*30;
        bolt(c,x0,y0,x0+side*(40+r()*(60+80*T.o)),y0+(r()-0.5)*(60+80*T.o),sd,T.hot?'#ff6b9a':i%3?'#7fe8ff':'#ff6bf0',2.2,now,6);}
      return P;}
    if(m.bv==='mother'){
      const x=P.x,y=P.y,cg=Array.isArray(m.cg)?m.cg:null,p=art('boss-mother');
      // engine glow under it
      c.save();c.globalCompositeOperation='lighter';const EG=c.createRadialGradient(x,y+30,10,x,y+30,170);EG.addColorStop(0,'rgba(61,255,181,.35)');EG.addColorStop(1,'rgba(61,255,181,0)');c.fillStyle=EG;c.beginPath();c.ellipse(x,y+30,170,70,0,0,TAU);c.fill();c.restore();
      if(p)pic2(c,p,x,y,330,155);
      else{c.save();
        const G=c.createLinearGradient(x,y-50,x,y+50);G.addColorStop(0,'#6a58d6');G.addColorStop(0.55,'#2a2070');G.addColorStop(1,'#120c3a');
        c.fillStyle=G;c.beginPath();c.moveTo(x-165,y+8);c.quadraticCurveTo(x-120,y-30,x-60,y-28);c.lineTo(x+60,y-28);c.quadraticCurveTo(x+120,y-30,x+165,y+8);c.quadraticCurveTo(x+90,y+46,x,y+48);c.quadraticCurveTo(x-90,y+46,x-165,y+8);c.fill();
        // panels and two missile pods
        c.strokeStyle='rgba(166,255,61,.35)';c.lineWidth=1.5;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(x+i*40,y-26);c.lineTo(x+i*48,y+40);c.stroke();}
        for(const d of [-1,1]){c.fillStyle='#1a1450';c.beginPath();c.roundRect(x+d*95-16,y+18,32,26,6);c.fill();c.fillStyle='#ff8a3d';c.beginPath();c.arc(x+d*95,y+38,5,0,TAU);c.fill();}
        const D=c.createRadialGradient(x,y-40,4,x,y-30,60);D.addColorStop(0,'rgba(220,255,240,.9)');D.addColorStop(1,'rgba(61,255,181,.25)');c.fillStyle=D;c.beginPath();c.ellipse(x,y-28,58,38,0,Math.PI,TAU);c.fill();
        c.globalCompositeOperation='lighter';
        glow(c,()=>{c.beginPath();c.moveTo(x-165,y+8);c.quadraticCurveTo(x-120,y-30,x-60,y-28);c.lineTo(x+60,y-28);c.quadraticCurveTo(x+120,y-30,x+165,y+8);c.quadraticCurveTo(x+90,y+46,x,y+48);c.quadraticCurveTo(x-90,y+46,x-165,y+8);},'#3dffb5',2.5);
        for(let i=0;i<14;i++){const a=i/14*TAU+now/600,lx=x+Math.cos(a)*140,ly=y+12+Math.sin(a)*22;if(Math.sin(a)<0)continue;c.fillStyle=i%2?'#ffe53d':'#2ef2ff';c.globalAlpha=0.6+0.4*Math.sin(now/120+i);c.beginPath();c.arc(lx,ly,4,0,TAU);c.fill();}
        c.restore();}
      // the big cannon in the middle: red when charging
      c.save();c.globalCompositeOperation='lighter';const ck=cg?Math.min(1,(ct-cg[0])/V.CH):0,CG=c.createRadialGradient(x,y+46,0,x,y+46,14+ck*34);
      CG.addColorStop(0,cg?'rgba(255,240,240,.95)':'rgba(255,150,170,.7)');CG.addColorStop(1,'rgba(255,40,80,0)');c.fillStyle=CG;c.beginPath();c.arc(x,y+46,14+ck*34,0,TAU);c.fill();c.restore();
      if(cg)meter(c,x,y+90,cg[2],cg[1],'#ff3d5a','打断');
      return P;}
    if(m.bv==='eye'){
      const x=P.x,y=P.y,open=P.open,ph=P.ph,ok=open?Math.min(1,ph/220,(V.OPEN-ph)/220):0;
      // the accretion disc: glowing rings turning both ways, lightning veins
      const p=art(ok>0.4?'boss-eye-open':'boss-eye-shut');
      if(!p){c.save();c.globalCompositeOperation='lighter';
      const AG=c.createRadialGradient(x,y,40,x,y,150);AG.addColorStop(0,'rgba(255,61,140,.0)');AG.addColorStop(0.45,'rgba(255,90,180,.35)');AG.addColorStop(0.75,'rgba(123,77,255,.25)');AG.addColorStop(1,'rgba(60,20,160,0)');
      c.fillStyle=AG;c.beginPath();c.ellipse(x,y,150,100,0,0,TAU);c.fill();
      for(let i=0;i<(LITE?3:6);i++){c.strokeStyle=['#ff8a3d','#ff3df0','#c86bff','#7b4dff','#4dd2ff','#ff5c8a'][i];c.globalAlpha=0.55-i*0.06;c.lineWidth=6-i*0.6;
        c.beginPath();c.ellipse(x,y,128-i*7,80-i*5,now/(1200+i*260)*(i%2?-1:1),0.3,TAU-0.9);c.stroke();}
      c.restore();}
      else{c.save();c.globalCompositeOperation='lighter';const AG=c.createRadialGradient(x,y,60,x,y,150);AG.addColorStop(0,open?'rgba(255,61,90,.35)':'rgba(200,107,255,.25)');AG.addColorStop(1,'rgba(80,0,200,0)');
        c.fillStyle=AG;c.beginPath();c.arc(x,y,150,0,TAU);c.fill();c.restore();}
      if(!p&&!LITE&&Math.floor(now/180)%3===0)for(let i=0;i<2;i++){const r=R.rng(Math.floor(now/180)+i*7),a=r()*TAU;bolt(c,x+Math.cos(a)*80,y+Math.sin(a)*52,x+Math.cos(a)*150,y+Math.sin(a)*100,Math.floor(now/90)+i,'#ff6bf0',2,now,5);}
      if(p){c.save();c.translate(x,y);c.rotate(Math.sin(now/1400)*0.04);const s=1+0.03*Math.sin(now/300);c.drawImage(p,-110*s,-110*s,220*s,220*s);c.restore();}
      else{c.save();
        const SG=c.createRadialGradient(x,y,10,x,y,90);SG.addColorStop(0,'#2a0b3e');SG.addColorStop(1,'#0e0620');c.fillStyle=SG;c.beginPath();c.ellipse(x,y,92,60,0,0,TAU);c.fill();
        if(ok>0){c.save();c.beginPath();c.ellipse(x,y,84,52*ok,0,0,TAU);c.clip();
          const W2=c.createRadialGradient(x,y,10,x,y,90);W2.addColorStop(0,'#fff4ff');W2.addColorStop(1,'#d9a6ff');c.fillStyle=W2;c.fillRect(x-86,y-54,172,108);
          c.strokeStyle='rgba(255,60,120,.55)';c.lineWidth=1.2;for(let i=0;i<8;i++){const a=i/8*TAU;c.beginPath();c.moveTo(x+Math.cos(a)*84,y+Math.sin(a)*52);c.quadraticCurveTo(x+Math.cos(a+0.3)*60,y+Math.sin(a+0.3)*40,x+Math.cos(a)*44,y+Math.sin(a)*30);c.stroke();}
          const ix=x+Math.sin(now/900)*16,iy=y+12,G=c.createRadialGradient(ix,iy,4,ix,iy,40);G.addColorStop(0,'#ffe08a');G.addColorStop(0.35,'#ff6b3d');G.addColorStop(0.8,'#c3123a');G.addColorStop(1,'#4a0418');
          c.fillStyle=G;c.beginPath();c.arc(ix,iy,40,0,TAU);c.fill();
          c.fillStyle='#05020f';c.beginPath();c.ellipse(ix,iy,6+3*Math.sin(now/260),30,0,0,TAU);c.fill();   // a slit pupil
          c.fillStyle='#fff';c.globalAlpha=0.9;c.beginPath();c.arc(ix-14,iy-16,6,0,TAU);c.fill();c.restore();}
        else{c.strokeStyle='#5a2c8a';c.lineWidth=3;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(x-80,y+i*14);c.quadraticCurveTo(x,y+i*14+(i<0?-8:8),x+80,y+i*14);c.stroke();}}
        c.globalCompositeOperation='lighter';
        glow(c,()=>{c.beginPath();c.ellipse(x,y,86,54*Math.max(0.06,ok),0,0,TAU);c.stroke();},open?'#ff3d5a':'#c86bff',2.8);
        c.restore();}
      if(open&&e>=1500){const i=Math.floor(e/(V.OPEN+V.SHUT)),og=Array.isArray(m.og)&&m.og[0]===i?m.og:null;
        if(og)meter(c,x,y+112,og[1],og[2],'#ff3d5a','趁它睁眼');else text(c,'睁眼了！快打！',x,y+116,{size:20,color:'#fff'});}
      return P;}
    if(m.bv==='snake'){
      const body=R.snakeBody(m,ct),hp=art('boss-snake-head'),bp=art('boss-snake-body');
      // body from the tail forward, so the head is on top
      for(let i=body.length-1;i>=0;i--){const B=body[i],s=1-i/(body.length+4)*0.45,r=C.BV.snake.BODY*s;
        const tp=i===body.length-1&&body.length>2?art('boss-snake-tail'):null;
        if(tp){const Q=body[i-1],a=Math.atan2(B.y-Q.y,B.x-Q.x)+Math.PI;c.save();c.translate(B.x,B.y);c.rotate(a);c.drawImage(tp,-r*1.3,-r*1.3,r*2.6,r*2.6);c.restore();continue;}
        if(bp){c.save();c.translate(B.x,B.y);c.rotate(now/900+i);c.drawImage(bp,-r*1.45,-r*1.45,r*2.9,r*2.9);c.restore();continue;}
        c.save();const G=c.createRadialGradient(B.x-r*0.3,B.y-r*0.3,2,B.x,B.y,r);G.addColorStop(0,'#3a6a8a');G.addColorStop(1,'#0d1f3a');c.fillStyle=G;c.beginPath();c.arc(B.x,B.y,r,0,TAU);c.fill();
        c.globalCompositeOperation='lighter';glow(c,()=>{c.beginPath();c.arc(B.x,B.y,r,0,TAU);},i%2?'#3dffb5':'#4dd2ff',1.8);
        c.fillStyle='#3dffb5';c.globalAlpha=0.6+0.4*Math.sin(now/150-i*0.6);c.beginPath();c.arc(B.x,B.y,r*0.32,0,TAU);c.fill();c.restore();}
      const N=R.snakeAt(m,ct+60),a=Math.atan2(N.y-P.y,N.x-P.x),r=C.BV.snake.R;
      c.save();c.translate(P.x,P.y);c.rotate(a);
      if(hp){c.drawImage(hp,-r*1.35,-r*1.35,r*2.7,r*2.7);}
      else{const G=c.createLinearGradient(-r,0,r,0);G.addColorStop(0,'#123a4a');G.addColorStop(1,'#2a7a8a');c.fillStyle=G;
        c.beginPath();c.moveTo(-r*0.9,-r*0.75);c.quadraticCurveTo(r*0.6,-r*0.95,r*1.15,-r*0.2);c.lineTo(r*0.5,0);c.lineTo(r*1.15,r*0.2);c.quadraticCurveTo(r*0.6,r*0.95,-r*0.9,r*0.75);c.quadraticCurveTo(-r*1.2,0,-r*0.9,-r*0.75);c.fill();
        c.globalCompositeOperation='lighter';glow(c,()=>{c.beginPath();c.moveTo(-r*0.9,-r*0.75);c.quadraticCurveTo(r*0.6,-r*0.95,r*1.15,-r*0.2);c.lineTo(r*0.5,0);c.lineTo(r*1.15,r*0.2);c.quadraticCurveTo(r*0.6,r*0.95,-r*0.9,r*0.75);c.quadraticCurveTo(-r*1.2,0,-r*0.9,-r*0.75);},'#3dffb5',2.4);
        // horns and red eyes
        c.strokeStyle='#ffd23f';c.lineWidth=4;for(const d of [-1,1]){c.beginPath();c.moveTo(-r*0.5,d*r*0.6);c.quadraticCurveTo(-r*1.1,d*r*1.1,-r*1.4,d*r*0.9);c.stroke();}
        for(const d of [-1,1]){c.fillStyle='#ff2d55';c.globalAlpha=0.8+0.2*Math.sin(now/90);c.beginPath();c.ellipse(r*0.35,d*r*0.42,r*0.2,r*0.1,d*0.4,0,TAU);c.fill();}}
      c.restore();
      return P;}
    if(m.bv==='whale'){
      const x=P.x,y=P.y,d=P.dir,p=art(P.open&&art('boss-whale-open')?'boss-whale-open':'boss-whale');
      c.save();c.globalCompositeOperation='lighter';const AG=c.createRadialGradient(x,y,20,x,y,190);AG.addColorStop(0,'rgba(77,210,255,.3)');AG.addColorStop(1,'rgba(77,210,255,0)');c.fillStyle=AG;c.beginPath();c.ellipse(x,y,200,110,0,0,TAU);c.fill();c.restore();
      if(P.open){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<10;i++){const u=((now/500+i/10)%1),a=i*2.4;c.globalAlpha=1-u;c.fillStyle='#bff4ff';
        c.beginPath();c.arc(P.mx+d*(1-u)*Math.cos(a)*C.BV.whale.GULP*0.9+d*30*(1-u),P.my+(1-u)*Math.sin(a)*C.BV.whale.GULP*0.7,2.5,0,TAU);c.fill();}
        c.globalAlpha=0.35;c.strokeStyle='#7fe8ff';c.lineWidth=2;c.setLineDash([8,8]);c.lineDashOffset=now/20;c.beginPath();c.arc(P.mx,P.my,C.BV.whale.GULP,0,TAU);c.stroke();c.restore();}
      if(p)pic2(c,p,x,y,330,165,d<0);
      else{c.save();c.translate(x,y);c.scale(d,1);
        const G=c.createLinearGradient(0,-70,0,70);G.addColorStop(0,'#3b5bd6');G.addColorStop(0.6,'#22307a');G.addColorStop(1,'#9fd8ff');
        const body=()=>{c.beginPath();c.moveTo(130,-10);c.quadraticCurveTo(120,-62,30,-64);c.quadraticCurveTo(-80,-62,-130,-18);c.quadraticCurveTo(-160,-50,-195,-56);c.quadraticCurveTo(-178,-12,-195,32);c.quadraticCurveTo(-160,22,-130,10);
          c.quadraticCurveTo(-70,58,30,56);c.quadraticCurveTo(110,52,130,P.open?30:8);c.lineTo(P.open?92:126,P.open?12:0);c.closePath();};
        body();c.fillStyle=G;c.fill();
        c.save();body();c.clip();c.fillStyle='#e8f6ff';for(let i=0;i<22;i++){const r=R.rng(i+7);c.globalAlpha=0.3+0.5*Math.abs(Math.sin(now/600+i));c.beginPath();c.arc(-150+r()*270,-50+r()*70,1+r()*2,0,TAU);c.fill();}
          c.globalAlpha=0.35;c.strokeStyle='#bff4ff';c.lineWidth=2;for(let i=0;i<6;i++){c.beginPath();c.moveTo(-40+i*24,24);c.lineTo(-10+i*24,52);c.stroke();}c.restore();
        c.globalCompositeOperation='lighter';glow(c,body,'#4dd2ff',2.4);
        c.fillStyle='#fff';c.beginPath();c.arc(78,-18,6,0,TAU);c.fill();c.fillStyle='#ff3df0';c.beginPath();c.arc(79,-18,3,0,TAU);c.fill();
        for(let i=0;i<3;i++){c.fillStyle='#ffe53d';c.globalAlpha=0.7+0.3*Math.sin(now/200+i);c.beginPath();c.moveTo(-30+i*26,-62);c.lineTo(-22+i*26,-80);c.lineTo(-14+i*26,-62);c.fill();}
        c.restore();}
      return P;}
    return P;
  }
  // the mothership's missile, the mini UFO, the eye's charge orb
  function missile(c,m,ct,now){const P=R.mPos(m,ct),Q=R.mPos(m,ct+80),a=Math.atan2(Q.y-P.y,Q.x-P.x),p=art('w');
    c.save();c.translate(P.x,P.y);c.rotate(a-Math.PI/2);
    if(p)c.drawImage(p,-12,-18,24,36);
    else{c.globalCompositeOperation='lighter';const f=0.7+0.3*Math.sin(now/40);c.fillStyle=`rgba(255,160,60,${f})`;c.beginPath();c.moveTo(-5,-12);c.lineTo(0,-28-8*f);c.lineTo(5,-12);c.fill();
      c.globalCompositeOperation='source-over';c.fillStyle='#eef';c.beginPath();c.roundRect(-5,-12,10,22,4);c.fill();c.fillStyle='#ff3d5a';c.beginPath();c.moveTo(-5,10);c.lineTo(0,18);c.lineTo(5,10);c.fill();}
    c.restore();return P;}
  // the space whale's escort fish: a glowing star fish facing where it swims; red when about to dive or diving
  function fish(c,m,ct,now){const P=R.jPos(m,ct),Q=R.jPos(m,ct+60),a=Math.atan2(Q.y-P.y,Q.x-P.x),hot=P.dive||P.wn,p=art('j');
    const col=hot?(P.wn&&Math.floor(now/110)%2?'#ffffff':'#ff4d6d'):COL.j;
    c.save();
    if(P.dive&&!LITE){c.globalCompositeOperation='lighter';for(let i=1;i<=5;i++){const T=R.jPos(m,ct-i*45);c.globalAlpha=0.35*(1-i/6);c.fillStyle='#ff4d6d';c.beginPath();c.arc(T.x,T.y,10-i,0,TAU);c.fill();}
      c.globalAlpha=1;c.globalCompositeOperation='source-over';}
    c.translate(P.x,P.y);const sw=Math.sin(now/90+m.id)*0.35;
    c.globalCompositeOperation='lighter';const G=c.createRadialGradient(0,0,2,0,0,30);G.addColorStop(0,hot?'rgba(255,80,110,.55)':'rgba(94,231,255,.45)');G.addColorStop(1,'rgba(94,231,255,0)');
    c.fillStyle=G;c.beginPath();c.arc(0,0,30,0,TAU);c.fill();c.globalCompositeOperation='source-over';
    c.rotate(a);if(Math.cos(a)<0)c.scale(1,-1);c.scale(1.6,1.6);
    if(p){if(hot){c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,60,90,.35)';c.beginPath();c.arc(0,0,22,0,TAU);c.fill();c.globalCompositeOperation='source-over';}
      c.drawImage(p,-22,-15,44,30);}
    else{const body=()=>{c.beginPath();c.moveTo(17,0);c.quadraticCurveTo(6,-11,-8,-6);c.lineTo(-14,-11-sw*6);c.lineTo(-12,0);c.lineTo(-14,11+sw*6);c.lineTo(-8,6);c.quadraticCurveTo(6,11,17,0);c.closePath();};
      const B=c.createLinearGradient(0,-11,0,11);B.addColorStop(0,hot?'#ff8aa0':'#9ff3ff');B.addColorStop(0.5,hot?'#c2183f':'#2a7fd6');B.addColorStop(1,hot?'#5a0a22':'#1a2f8a');
      c.fillStyle=B;body();c.fill();
      c.globalCompositeOperation='lighter';glow(c,body,col,2);
      c.fillStyle=col;c.globalAlpha=0.55;for(let i=0;i<3;i++){c.beginPath();c.arc(-2+i*5,(i%2?-2:2),1.6,0,TAU);c.fill();}
      c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#fff';c.beginPath();c.arc(9,-2.5,2.6,0,TAU);c.fill();c.fillStyle=hot?'#ff2d55':'#0a1a40';c.beginPath();c.arc(9.6,-2.5,1.3,0,TAU);c.fill();}
    c.restore();return P;}
  function mini(c,m,ct,now){const P=R.mPos(m,ct),p=art('y');
    if(p){c.drawImage(p,P.x-20,P.y-20,40,40);}
    else{c.save();c.fillStyle='#3a1020';c.beginPath();c.moveTo(P.x-20,P.y+2);c.lineTo(P.x,P.y-12);c.lineTo(P.x+20,P.y+2);c.lineTo(P.x,P.y+10);c.closePath();c.fill();
      c.globalCompositeOperation='lighter';glow(c,()=>{c.beginPath();c.moveTo(P.x-20,P.y+2);c.lineTo(P.x,P.y-12);c.lineTo(P.x+20,P.y+2);c.lineTo(P.x,P.y+10);c.closePath();},'#ff8a3d',2);
      c.fillStyle='#ff2d55';c.globalAlpha=0.6+0.4*Math.sin(now/80);c.beginPath();c.arc(P.x,P.y-1,4,0,TAU);c.fill();c.restore();}
    if(m.max>1)pips(c,P,18,m,'#ff8a3d');return P;}
  function chargeOrb(c,m,ct,now){const P=R.mPos(m,ct),k=Math.min(1,Math.max(0,(ct-m.t0)/Math.max(1,m.t1-m.t0))),r=8+k*28,p=art('c');
    c.save();c.globalCompositeOperation='lighter';
    // particles drawn in
    for(let i=0;i<(LITE?5:10);i++){const u=((now/700+i/10)%1),a=i*2.3+m.id;c.globalAlpha=u;c.fillStyle='#ff6bf0';c.beginPath();c.arc(P.x+Math.cos(a)*(r+40)*(1-u),P.y+Math.sin(a)*(r+40)*(1-u),2,0,TAU);c.fill();}
    c.globalAlpha=1;
    if(p){c.globalCompositeOperation='source-over';c.translate(P.x,P.y);c.rotate(now/400);c.drawImage(p,-r*1.25,-r*1.25,r*2.5,r*2.5);}
    else{const G=c.createRadialGradient(P.x,P.y,1,P.x,P.y,r*1.4);G.addColorStop(0,'#fff');G.addColorStop(0.3,'#ff3df0');G.addColorStop(0.7,'rgba(123,40,255,.6)');G.addColorStop(1,'rgba(80,0,200,0)');
      c.fillStyle=G;c.beginPath();c.arc(P.x,P.y,r*1.4,0,TAU);c.fill();
      c.fillStyle='#14051f';c.beginPath();c.arc(P.x,P.y,r*0.45,0,TAU);c.fill();}
    c.restore();
    if(k>0.75){const p2=0.5+0.5*Math.sin(now/60);c.save();c.strokeStyle='#ff3d5a';c.globalAlpha=0.4+p2*0.5;c.lineWidth=2.5;c.beginPath();c.arc(P.x,P.y,r+12+p2*4,0,TAU);c.stroke();c.restore();}
    const f=Math.max(0,m.hp)/Math.max(1,m.max);c.save();c.fillStyle='rgba(20,8,50,.7)';rrect(c,P.x-30,P.y+r+10,60,7,3);c.fill();c.fillStyle='#ff3df0';rrect(c,P.x-30,P.y+r+10,Math.max(1,60*f),7,3);c.fill();c.restore();
    return P;}
  function riftDraw(c,m,ct,now){
    const sc=m.vs==='s'?0.42:m.vs==='m'?0.6:1,P=R.vPos(m,ct),k=P.k,left=Math.max(0,m.t1-ct),H2=(58+k*34)*sc,Wd=(7+k*16)*sc;
    let pts=riftPts.get(m.id);if(!pts){const r=R.rng(Math.floor(m.s*1e6));pts=[];for(let i=0;i<=9;i++)pts.push([(r()-0.5)*(i%2?26:16),-1+i*2/9]);riftPts.set(m.id,pts);if(riftPts.size>20)riftPts.delete(riftPts.keys().next().value);}
    const side=(sgn,w)=>pts.map(([ox,v],i)=>{const taper=Math.sin(((v+1)/2)*Math.PI);return [P.x+ox+sgn*w*taper*(0.85+0.15*Math.sin(now/80+i)),P.y+v*H2];});
    const shape=w=>{const a=side(1,w),b=side(-1,w).reverse();c.beginPath();a.concat(b).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
    c.save();c.globalCompositeOperation='lighter';
    const pul=0.5+0.5*Math.sin(now/(k>0.7?70:160)),G=c.createRadialGradient(P.x,P.y,4,P.x,P.y,H2*1.7);G.addColorStop(0,`rgba(200,107,255,${0.45+0.25*pul})`);G.addColorStop(0.5,'rgba(120,40,255,.18)');G.addColorStop(1,'rgba(80,0,200,0)');
    c.fillStyle=G;c.beginPath();c.arc(P.x,P.y,H2*1.7,0,TAU);c.fill();
    c.fillStyle='#f3e4ff';for(let i=0;i<(LITE?6:12);i++){const ph=((now/900+i/12+m.s)%1),a=i*2.4+m.s*9,d=(1-ph)*H2*1.5+8;c.globalAlpha=ph;c.beginPath();c.arc(P.x+Math.cos(a)*d,P.y+Math.sin(a)*d*0.8,1.6,0,TAU);c.fill();}
    c.globalAlpha=1;
    const mp=m.vs&&art(m.vs==='m'?'rift-mid':'rift-mini');
    if(mp){c.globalCompositeOperation='source-over';const h=(m.vs==='m'?100:64)*(0.8+0.4*k),w=h*0.625,tr=1+0.04*Math.sin(now/(k>0.7?45:120));c.translate(P.x,P.y);c.scale(tr,tr);c.drawImage(mp,-w/2,-h/2,w,h);}
    else if(art('v')){const vp=art('v');c.globalCompositeOperation='source-over';const h=H2*2.3,w=h*160/256*(0.8+k*0.5),tr=1+0.03*Math.sin(now/(k>0.7?45:120));c.translate(P.x,P.y);c.scale(tr,tr);c.drawImage(vp,-w/2,-h/2,w,h);}
    else{shape(Wd*1.6);c.fillStyle='rgba(155,60,255,.55)';c.fill();
    shape(Wd);c.fillStyle='rgba(255,80,220,.85)';c.fill();
    shape(Wd*0.45);c.fillStyle='#fff';c.fill();
    c.globalCompositeOperation='source-over';shape(Wd*0.2);c.fillStyle='#120326';c.fill();}
    c.restore();
    if(!LITE&&!mp&&Math.floor(now/110+m.id)%2===0){const i=Math.floor(now/110)%pts.length,[ox,v]=pts[i],y=P.y+v*H2,sg=i%2?1:-1;bolt(c,P.x+ox,y,P.x+ox+sg*(30+k*30),y+(i%3-1)*18,m.id+i,COL.v,1.6,now,4);}
    if(m.big)return;   // the giant rift (a boss) draws its own countdown
    const sec=Math.ceil(left/1000),hot=sec<=3&&m.vs!=='m';
    if(m.vs){const bw=m.vs==='m'?54:36,by=P.y+Math.max(H2,(m.vs==='m'?50:32)*(0.8+0.4*k))+8,f=Math.max(0,m.hp)/Math.max(1,m.max);c.save();c.fillStyle='rgba(20,8,50,.7)';rrect(c,P.x-bw/2,by,bw,6,3);c.fill();
      c.fillStyle=m.vs==='m'?'#4dd2ff':hot?'#ff4d6d':COL.v;rrect(c,P.x-bw/2,by,Math.max(1,bw*f),6,3);c.fill();c.restore();return {x:P.x,y:P.y,k};}
    text(c,String(sec),P.x,P.y-H2-24,{size:hot?40:32,color:hot?'#ff4d6d':'#fff',weight:900});
    text(c,'时空裂缝',P.x,P.y+H2+16,{size:15,color:'#f0d9ff'});
    const bw=90,by=P.y+H2+28,f=Math.max(0,m.hp)/Math.max(1,m.max);c.save();c.fillStyle='rgba(20,8,50,.7)';rrect(c,P.x-bw/2,by,bw,8,4);c.fill();
    c.fillStyle=hot?'#ff4d6d':COL.v;rrect(c,P.x-bw/2,by,Math.max(1,bw*f),8,4);c.fill();c.restore();
    return {x:P.x,y:P.y,k};
  }
  function meteor(c,m,ct,now,who){
    if(m.k==='i')return iceRock(c,m,ct,now);
    if(m.k==='z')return boltRock(c,m,ct,now);
    if(m.k==='b'&&m.bv&&m.bv!=='king')return bossDraw(c,m,ct,now);
    if(m.k==='w')return missile(c,m,ct,now);
    if(m.k==='y')return mini(c,m,ct,now);
    if(m.k==='j')return fish(c,m,ct,now);
    if(m.k==='c')return chargeOrb(c,m,ct,now);
    if(m.k==='v')return riftDraw(c,m,ct,now);
    if(m.k==='n')return snakeSeg(c,m,ct,now);
    if(m.k==='q')return drone(c,m,ct,now);
    if(m.k==='t')return thief(c,m,ct,now,who);
    if(m.k==='o')return ghost(c,m,ct,now);
    if(m.k==='u')return ufo(c,m,ct,now);
    if(m.k==='a')return alien(c,m,ct,now);
    if(m.k==='e')return diver(c,m,ct,now);
    if(m.k==='h')return hole(c,m,ct,now);
    const P=R.mPos(m,ct),K=C.KIND[m.k],kk=m.k==='b'?R.clamp((ct-m.t0)/Math.max(1,m.t1-m.t0),0,1):0,r=K.r*(1+0.15*kk),raging=m.k==='r'&&m.rt&&ct>=m.rt,col=raging?'#ff4040':COL[m.k],rot=m.s*TAU+ct/1000*SPIN[m.k]*(raging?3:1),sh=shapeOf(m);
    const pic=art(m.k);
    if(m.k==='d'&&pic){c.drawImage(pic,P.x-8,P.y-12,16,24);return P;}
    if(m.k==='d'){c.save();c.globalCompositeOperation='lighter';   // an alien's bomb: a red diamond falling
      glow(c,()=>{c.beginPath();c.moveTo(P.x,P.y-10);c.lineTo(P.x+7,P.y);c.lineTo(P.x,P.y+10);c.lineTo(P.x-7,P.y);c.closePath();c.stroke();},col,2);
      c.globalAlpha=0.5;c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(P.x,P.y-12);c.lineTo(P.x,P.y-34);c.stroke();c.restore();return P;}
    // trail (a rage meteor's is long and bright)
    const Q=R.mPos(m,ct-(raging?120:220));c.save();c.globalCompositeOperation='lighter';
    let tr=col;if(!LITE){tr=c.createLinearGradient(Q.x,Q.y,P.x,P.y);tr.addColorStop(0,'rgba(0,0,0,0)');tr.addColorStop(1,col);}
    c.strokeStyle=tr;c.globalAlpha=(raging?0.85:0.5)*(LITE?0.55:1);c.lineWidth=r*(raging?1.3:0.9);c.lineCap='round';c.beginPath();c.moveTo(Q.x+(Q.x-P.x)*(raging?3:1.5),Q.y+(Q.y-P.y)*(raging?3:1.5));c.lineTo(P.x,P.y);c.stroke();c.restore();
    const path=()=>{c.beginPath();sh.forEach(([a,d],i)=>{const x=P.x+Math.cos(a+rot)*r*d,y=P.y+Math.sin(a+rot)*r*d;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();};
    if(m.k==='b'){const p=0.75+0.25*Math.sin(now/(kk>0.8?110:260)),g=c.createRadialGradient(P.x,P.y,r*0.6,P.x,P.y,r*1.9);   // the King: a red glow, stronger as it comes down
      g.addColorStop(0,`rgba(255,40,70,${((0.12+0.45*kk)*p).toFixed(3)})`);g.addColorStop(1,'rgba(255,0,40,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,r*1.9,0,TAU);c.fill();c.restore();}
    if(pic){   // Codex's picture: turning; a raging one still glows red
      if(raging){const g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,r*1.7);g.addColorStop(0,`rgba(255,60,60,${0.5+0.3*Math.sin(now/60)})`);g.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,r*1.7,0,TAU);c.fill();}
      c.save();c.translate(P.x,P.y);c.rotate(rot);c.drawImage(pic,-r*1.3,-r*1.3,r*2.6,r*2.6);
      if(m.k==='b'&&kk>0.05){const S=sil('b','#ff1f3a');if(S){c.globalAlpha=0.4*kk;c.drawImage(S,-r*1.3,-r*1.3,r*2.6,r*2.6);c.globalAlpha=1;}}
      c.restore();c.save();}
    else{
    path();c.fillStyle='#21183f';c.fill();
    // what makes the special ones easy to tell apart (not only by colour)
    if(m.k==='x'){c.save();path();c.clip();c.strokeStyle='#ffd400';c.globalAlpha=0.55;c.lineWidth=5;
      for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(P.x+i*12-r,P.y-r);c.lineTo(P.x+i*12+r,P.y+r);c.stroke();}c.restore();
      const on=Math.sin(now/(P.k>0.6?60:150))>0;c.fillStyle=on?'#ff3d3d':'#5a1010';c.beginPath();c.arc(P.x,P.y,5,0,TAU);c.fill();}
    if(m.k==='p'){c.save();c.globalCompositeOperation='lighter';c.strokeStyle=col;c.lineWidth=1.8;c.globalAlpha=0.85;
      for(let i=0;i<3;i++){const a=rot+i*TAU/3;c.beginPath();c.moveTo(P.x,P.y);c.lineTo(P.x+Math.cos(a+0.25)*r*0.45,P.y+Math.sin(a+0.25)*r*0.45);c.lineTo(P.x+Math.cos(a)*r*0.8,P.y+Math.sin(a)*r*0.8);c.stroke();}c.restore();}
    if(m.k==='r'&&!raging){c.fillStyle=col;c.globalAlpha=0.9;c.font=`900 ${r}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('!',P.x,P.y+1);c.globalAlpha=1;}
    if(raging){const g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,r*1.6);g.addColorStop(0,`rgba(255,60,60,${0.5+0.3*Math.sin(now/60)})`);g.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,r*1.6,0,TAU);c.fill();}
    if(m.k==='b'){const p=0.6+0.4*Math.sin(now/180),g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,r*0.7);g.addColorStop(0,`rgba(255,60,90,${0.55*p})`);g.addColorStop(1,'rgba(255,0,60,0)');c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,r*0.7,0,TAU);c.fill();
      c.save();c.globalCompositeOperation='lighter';c.strokeStyle='#ff5c7a';c.lineWidth=2;c.globalAlpha=0.7*p;
      for(let i=0;i<6;i++){const a=rot*1.3+i*TAU/6;c.beginPath();c.moveTo(P.x+Math.cos(a)*r*0.2,P.y+Math.sin(a)*r*0.2);c.lineTo(P.x+Math.cos(a+0.3)*r*0.55,P.y+Math.sin(a+0.3)*r*0.55);c.lineTo(P.x+Math.cos(a)*r*0.8,P.y+Math.sin(a)*r*0.8);c.stroke();}c.restore();}
    c.save();c.globalCompositeOperation='lighter';glow(c,()=>{path();c.stroke();},col,m.k==='b'?3.5:2.2);}
    c.globalCompositeOperation='lighter';
    if(m.k==='g'){c.fillStyle='#fff7b0';for(let i=0;i<4;i++){const a=now/300+i*TAU/4;c.globalAlpha=0.8;c.beginPath();c.arc(P.x+Math.cos(a)*(r+8),P.y+Math.sin(a)*(r+8),2.2,0,TAU);c.fill();}c.globalAlpha=1;}
    // hits still needed: little marks around it (the Meteor King's bar is on the screen's top)
    if(m.max>1&&m.k!=='b')pips(c,P,r,m,col);
    // close to the ring: a red warning circle
    if(P.k>0.78&&m.k!=='g'){const p=0.5+0.5*Math.sin(now/70);c.strokeStyle='#ff3d5a';c.globalAlpha=0.35+p*0.5;c.lineWidth=2;c.beginPath();c.arc(P.x,P.y,r+16+p*4,0,TAU);c.stroke();c.globalAlpha=1;}
    c.restore();
    return P;
  }
  /* A skill's picture (white lines), in a box of size s around (x,y): spread a fan of three, rapid stacked chevrons,
     laser a lightning bolt, homing a curved arrow at a target, big a shell with rays. */
  function icon(c,k,x,y,s){
    c.save();c.strokeStyle='#fff';c.fillStyle='#fff';c.lineWidth=Math.max(2,s*0.2);c.lineCap='round';c.lineJoin='round';c.beginPath();
    if(k==='spread'){for(const d of [-0.5,0,0.5]){c.moveTo(x,y+s*0.75);c.lineTo(x+Math.sin(d)*s*1.1,y+s*0.75-Math.cos(d)*s*1.5);}c.stroke();
      for(const d of [-0.5,0,0.5]){c.beginPath();c.arc(x+Math.sin(d)*s*1.1,y+s*0.75-Math.cos(d)*s*1.5,s*0.16,0,TAU);c.fill();}}
    else if(k==='rapid'){for(const dy of [-0.55,0,0.55]){c.moveTo(x-s*0.6,y+dy*s+s*0.3);c.lineTo(x,y+dy*s-s*0.15);c.lineTo(x+s*0.6,y+dy*s+s*0.3);}c.stroke();}
    else if(k==='laser'){c.moveTo(x+s*0.25,y-s*0.85);c.lineTo(x-s*0.3,y+s*0.05);c.lineTo(x+s*0.2,y+s*0.05);c.lineTo(x-s*0.25,y+s*0.85);c.stroke();}
    else if(k==='homing'){c.moveTo(x-s*0.7,y+s*0.8);c.quadraticCurveTo(x-s*0.7,y-s*0.3,x+s*0.35,y-s*0.35);c.stroke();
      c.beginPath();c.arc(x+s*0.45,y-s*0.4,s*0.4,0,TAU);c.stroke();c.beginPath();c.arc(x+s*0.45,y-s*0.4,s*0.12,0,TAU);c.fill();}
    else{c.arc(x,y,s*0.45,0,TAU);c.fill();c.beginPath();for(let i=0;i<8;i++){const a=i*TAU/8;c.moveTo(x+Math.cos(a)*s*0.65,y+Math.sin(a)*s*0.65);c.lineTo(x+Math.cos(a)*s*0.95,y+Math.sin(a)*s*0.95);}c.stroke();}
    c.restore();
  }
  /* A skill orb: a turning glowing hexagon with its skill's picture and name. Dim on the phone of the student who took the
     last one (their bullets pass through it). */
  function orb(c,m,ct,now,taken){
    const P=R.mPos(m,ct),I=SKILL[m.sk]||SKILL.spread,col=I.col,r=C.KIND.k.r,p=0.5+0.5*Math.sin(now/160),rot=now/900;
    const hex=()=>{c.beginPath();for(let i=0;i<6;i++){const a=rot+i*TAU/6,x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();};
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=taken?0.12:0.3+0.25*p;
    const g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,r*2.8);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,r*2.8,0,TAU);c.fill();
    const pic=art('k-'+m.sk);
    if(pic){c.globalCompositeOperation='source-over';c.globalAlpha=taken?0.45:1;c.save();c.translate(P.x,P.y);c.rotate(Math.sin(now/600)*0.14);const d=r*2.8*(1+0.04*p);c.drawImage(pic,-d/2,-d/2,d,d);c.restore();
      text(c,taken?'让给别人':I.name,P.x,P.y+r+17,{size:16,color:taken?'#c6ccf5':col,weight:900,glowing:false,alpha:taken?0.7:1});c.restore();return P;}
    c.globalCompositeOperation='source-over';c.globalAlpha=taken?0.45:1;hex();c.fillStyle='rgba(22,26,84,.9)';c.fill();
    c.globalCompositeOperation='lighter';glow(c,()=>{hex();c.stroke();},col,2.4);c.globalAlpha=taken?0.45:1;
    if(!taken)for(let i=0;i<3;i++){const a=-rot*2.5+i*TAU/3;c.fillStyle='#fff';c.beginPath();c.arc(P.x+Math.cos(a)*(r+8),P.y+Math.sin(a)*(r+8),2.2,0,TAU);c.fill();}
    c.globalCompositeOperation='source-over';icon(c,m.sk,P.x,P.y,r*0.55);
    text(c,taken?'让给别人':I.name,P.x,P.y+r+17,{size:16,color:taken?'#c6ccf5':col,weight:900,glowing:false,alpha:taken?0.7:1});
    c.restore();return P;
  }
  // a turret with a skill: a ring in the skill's colour that runs down, and the skill's name above it
  function aura(c,T,sk,left,now,s=1){
    const I=SKILL[sk.k]||SKILL.spread,k=R.clamp(left/C.SKILL.T,0,1),p=0.5+0.5*Math.sin(now/90),r=36*s;
    c.save();c.globalCompositeOperation='lighter';c.strokeStyle=I.col;c.lineWidth=3.5;c.globalAlpha=0.55+0.4*p;
    c.beginPath();c.arc(T.x,T.y,r+p*3,-Math.PI/2,-Math.PI/2+TAU*k);c.stroke();
    c.globalAlpha=0.16+0.12*p;c.fillStyle=I.col;c.beginPath();c.arc(T.x,T.y,r-2,0,TAU);c.fill();c.restore();
    text(c,I.name,T.x,T.y-r-16,{size:16,color:I.col,weight:900,glowing:false});
  }
  function bullet(c,b,ct,col){
    if(b.lz){   // a laser beam: a bright line to the edge, fading (pulses overlap into one steady beam)
      const k=(ct-b.t0)/350;if(k<0||k>=1)return;const x2=b.x+Math.cos(b.a)*1500,y2=b.y+Math.sin(b.a)*1500;
      const ln=()=>{c.beginPath();c.moveTo(b.x,b.y);c.lineTo(x2,y2);c.stroke();};
      c.lineCap='round';c.globalAlpha=1-k;glow(c,ln,col,4*(1-k)+2);c.strokeStyle='#fff';c.lineWidth=2;c.globalAlpha=(1-k)*0.85;ln();c.globalAlpha=1;return;}
    const end=b.te||b.t0+C.SHOT.LIFE;if(ct<b.t0||ct>end)return;
    const P=R.bPos(b,ct),Q=R.bPos(b,Math.max(b.t0,ct-(b.bg?70:34)));
    const seg=()=>{c.beginPath();c.moveTo(Q.x,Q.y);c.lineTo(P.x,P.y);c.stroke();};
    c.lineCap='round';
    if(b.bg){glow(c,seg,col,6);c.fillStyle='#fff';c.beginPath();c.arc(P.x,P.y,7,0,TAU);c.fill();return;}
    glow(c,seg,col,b.h?3.2:2.6);
  }
  function effect(c,f,ct,now,who){
    const age=ct-f.at;if(age<0)return 0;let shake=0;
    const burst=(n,len,col,life,w=2)=>{const k=age/life;if(k>=1)return;c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=1-k;
      for(let i=0;i<n;i++){const a=i*TAU/n+f.id,d1=len*k,d2=len*(k+0.25);c.beginPath();c.moveTo(f.x+Math.cos(a)*d1,f.y+Math.sin(a)*d1);c.lineTo(f.x+Math.cos(a)*d2,f.y+Math.sin(a)*d2);c.stroke();}c.globalAlpha=1;};
    const wave=(rad,col,life,w=3)=>{const k=age/life;if(k>=1)return;c.strokeStyle=col;c.lineWidth=w*(1-k)+0.5;c.globalAlpha=1-k;c.beginPath();c.arc(f.x,f.y,rad*k,0,TAU);c.stroke();c.globalAlpha=1;};
    // a picture from s0 to s1 across over life ms, fading; false when it hasn't loaded
    const spr=(k,s0,s1,life,{col,sx=1,sy=1,a0=1,rot=true}={})=>{const pic=col?tinted(k,col):art(k);if(!pic)return false;const t=age/life;if(t>=1||t<0)return true;
      const d=s0+(s1-s0)*(1-Math.pow(1-t,2.4));c.save();if(!col&&k!=='fx-spark')c.globalCompositeOperation='source-over';c.translate(f.x,f.y);if(rot)c.rotate((f.id*2.39)%TAU);c.scale(sx,sy);c.globalAlpha=a0*(1-Math.pow(t,1.7));c.drawImage(pic,-d/2,-d/2,d,d);c.restore();c.globalAlpha=1;return true;};
    if(f.k==='hit'){if(!spr('fx-spark',12,34,240))burst(6,18,COL[f.w]||'#fff',260);}
    else if(f.k==='ice'){const k=age/900;if(spr('fx-ice',50,C.ICE.R*2.3,900)){if(age<120){c.globalAlpha=(1-age/120)*0.8;c.fillStyle='#eafcff';c.beginPath();c.arc(f.x,f.y,50,0,TAU);c.fill();c.globalAlpha=1;}}else if(k<1){   // a frost wave: a white flash, a ring of ice spreading out, shards flying
        if(age<120){c.globalAlpha=(1-age/120)*0.8;c.fillStyle='#eafcff';c.beginPath();c.arc(f.x,f.y,50,0,TAU);c.fill();c.globalAlpha=1;}
        const rad=C.ICE.R*1.1*(1-Math.pow(1-k,3));c.globalAlpha=(1-k)*0.35;c.fillStyle='#9fe9ff';c.beginPath();c.arc(f.x,f.y,rad,0,TAU);c.fill();
        c.globalAlpha=1-k;c.strokeStyle='#e6fbff';c.lineWidth=4*(1-k)+1;c.beginPath();c.arc(f.x,f.y,rad,0,TAU);c.stroke();
        c.fillStyle='#dff8ff';for(let i=0;i<12;i++){const a=i*TAU/12+f.id,d=rad*0.9;c.save();c.translate(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d);c.rotate(a);c.fillRect(-7,-2,14,4);c.restore();}
        c.globalAlpha=1;}
      if(age<1300)text(c,'冻住了！',f.x,f.y-50-age/40,{size:26,color:'#bff3ff',alpha:1-age/1300});}
    else if(f.k==='chain'){const pts=String(f.w||'').split(';').filter(Boolean).map(s=>s.split(',').map(Number)),life=520;
      if(age<life){let x=f.x,y=f.y;pts.forEach(([px,py],i)=>{if(age>i*60){c.globalAlpha=1-age/life;if(!zapPic(c,x,y,px,py,1-age/life))bolt(c,x,y,px,py,f.id+i,COL.z,3.2,now);c.globalAlpha=1-age/life;c.fillStyle='#fffbd0';c.beginPath();c.arc(px,py,10*(1-age/life)+3,0,TAU);c.fill();}x=px;y=py;});c.globalAlpha=1;}
      if(age<120){c.globalAlpha=(1-age/120)*0.7;c.fillStyle='#fff8b0';c.beginPath();c.arc(f.x,f.y,40,0,TAU);c.fill();c.globalAlpha=1;}
      if(age<1100&&pts.length)text(c,'连锁闪电 ×'+pts.length,f.x,f.y-44-age/40,{size:24,color:COL.z,alpha:1-age/1100});}
    else if(f.k==='shock'){if(age<700){const ids=String(f.w||'').split(',');ids.forEach((id,i)=>{const T=who&&who.turret(id);if(T){c.globalAlpha=1-age/700;bolt(c,f.x,f.y-160,T.x,T.y-6,f.id+i,COL.z,3,now);}});c.globalAlpha=1;}}
    else if(f.k==='rift'){if(age<500){c.globalAlpha=(1-age/500)*0.8;c.fillStyle='#e3c2ff';c.beginPath();c.arc(f.x,f.y,30+age/4,0,TAU);c.fill();c.globalAlpha=1;}
      if(age<1600)text(c,'时空裂缝！快打碎它',f.x,f.y-110,{size:24,color:'#f0d9ff',alpha:Math.min(1,(1600-age)/400)});}
    else if(f.k==='riftopen'){const k=age/1100,kw=age/850;if(kw<1){c.save();c.strokeStyle='#f3d6ff';c.globalAlpha=(1-kw)*0.85;c.lineWidth=14*(1-kw)+2;c.beginPath();c.ellipse(f.x,f.y,80+kw*1000,50+kw*720,0,0,TAU);c.stroke();c.globalAlpha=(1-kw)*0.35;c.lineWidth=40*(1-kw)+4;c.strokeStyle='#b45cff';c.stroke();c.restore();}spr('fx-rift',80,420,1100);if(k<1){c.globalAlpha=(1-k)*0.55;c.fillStyle='#c86bff';c.beginPath();c.arc(f.x,f.y,40+k*360,0,TAU);c.fill();
        c.globalAlpha=1-k;c.strokeStyle='#ff6bf0';c.lineWidth=6*(1-k)+1;c.beginPath();c.arc(f.x,f.y,30+k*300,0,TAU);c.stroke();c.globalAlpha=1;}
      if(age<1800)text(c,'裂缝打开了！',f.x,f.y<260?f.y+110+age/50:f.y-70-age/50,{size:34,color:'#ff7bf2',alpha:1-age/1800});}
    else if(f.k==='riftok'){const k=age/800;if(k<1){c.globalAlpha=1-k;c.strokeStyle='#ffe53d';c.lineWidth=5;c.beginPath();c.arc(f.x,f.y,160*(1-k)+6,0,TAU);c.stroke();
        c.fillStyle='#fff';c.globalAlpha=(1-k)*0.6;c.beginPath();c.arc(f.x,f.y,60*(1-k),0,TAU);c.fill();c.globalAlpha=1;}
      if(age<1500)text(c,'封印成功！全员 +'+(f.w||2)+' 发',f.x,f.y-50-age/30,{size:28,color:'#ffe53d',alpha:1-age/1500});}
    else if(f.k==='boom'){const big={b:5,l:2.2,u:1.8,t:1.7,q:1.6,m:1.5,p:1.3,a:1.2,n:0.8}[f.w]||1,col=COL[f.w]||'#fff';
      if(age<120){c.globalAlpha=(1-age/120)*0.8;c.fillStyle='#fff';c.beginPath();c.arc(f.x,f.y,22*big,0,TAU);c.fill();c.globalAlpha=1;}
      const r=(C.KIND[f.w]||{r:20}).r,pk=f.w==='b'||f.w==='l'?'fx-big':f.w==='u'||f.w==='t'||f.w==='q'?'fx-ufo':f.w==='a'||f.w==='e'||f.w==='d'?'fx-alien':'fx-boom';
      if(spr(pk,r*1.4,r*(f.w==='b'?5:4.6)+20,f.w==='b'?1100:f.w==='l'?800:600))spr('fx-ring',r,r*5.2+30,650,{col,a0:0.8});
      else{burst(10+Math.round(big*4),60*big,col,700*Math.min(2,big));wave(55*big,col,600*Math.min(2,big));}
      if(f.w==='b'||f.w==='l')shake=Math.max(0,(1-age/700))*(f.w==='b'?16:6);}
    else if(f.k==='ring'){const dmg=Number(f.w)||0;if(spr('fx-hit',50,170,560,{sx:1.7,sy:0.75,rot:false}))spr('fx-ring',30,150,600,{col:'#ff3d5a',sy:0.5,rot:false});else{wave(70,'#ff3d5a',700,4);burst(12,50,'#ff8a3d',600);}
      if(age<1000)text(c,`-${dmg}`,f.x,f.y-50-age/25,{size:26,color:'#ff3d5a',alpha:1-age/1000});
      shake=Math.max(0,(1-age/450))*(dmg>=20?12:dmg>=10?7:4);}
    else if(f.k==='laser'){const tx=Number(f.w)||f.x,ty=R.ringY(tx),k=age/420;if(k<1){const beam=()=>{c.beginPath();c.moveTo(f.x,f.y+8);c.lineTo(tx,ty);c.stroke();};
        c.globalAlpha=1-k;glow(c,beam,'#ff3d5a',6*(1-k)+1);c.strokeStyle='#fff';c.lineWidth=2;c.globalAlpha=(1-k)*0.9;beam();c.globalAlpha=1;}
      const g2={...f,x:tx,y:ty};effect(c,{...g2,k:'spark'},ct,now);}
    else if(f.k==='ewave'){   // (2026-12-09) the eye shuts hard: it breathes in, then a gravity wave rolls out to the base (it hurts it after WAVE ms)
      const tx=Number(f.w)||f.x,ty=R.ringY(tx),WV=C.BV.eye.WAVE,SU=art('fx-eye-suck'),WA=art('fx-eye-wave');
      if(SU&&age<330){const k=age/330,d=360*(1-k)+110;c.save();c.globalAlpha=Math.min(1,age/60)*(1-Math.pow(k,3)*0.7);c.translate(f.x,f.y);c.rotate(-k*2.2);c.drawImage(SU,-d/2,-d/2,d,d);c.restore();}
      else if(!SU&&age<250){const k=age/250;c.save();c.globalAlpha=0.55*(1-k*0.4);c.strokeStyle='#1a0633';c.lineWidth=26*(1-k)+6;c.beginPath();c.ellipse(f.x,f.y,220*(1-k)+40,150*(1-k)+30,0,0,TAU);c.stroke();
        c.globalCompositeOperation='lighter';c.strokeStyle='#c86bff';c.globalAlpha=0.7*k;c.lineWidth=3;c.stroke();c.restore();}
      const k=(age-250)/800;if(WA&&k>=0&&k<1){const e=1-Math.pow(1-k,2),reach=(ty-f.y)/0.62,dd=Math.max(80,ty-f.y),rx=70+e*dd*1.5,ry=46+e*dd*1.15;   // the picture's band grows with it: it reaches the base when it hurts
        c.save();c.globalAlpha=Math.min(1,k*6)*0.8*Math.pow(1-k,1.8);c.drawImage(WA,f.x-rx,f.y-ry,rx*2,ry*2);c.restore();}
      else if(k>=0&&k<1){const e=1-Math.pow(1-k,2),reach=(ty-f.y)/0.62,rx=60+e*reach*1.6,ry=40+e*reach;
        c.save();c.globalAlpha=(1-k)*0.5;c.strokeStyle='#12052a';c.lineWidth=60*(1-k)+10;c.beginPath();c.ellipse(f.x,f.y,rx,ry,0,0,TAU);c.stroke();
        c.globalCompositeOperation='lighter';c.globalAlpha=(1-k)*0.9;c.strokeStyle='#b45cff';c.lineWidth=10*(1-k)+3;c.beginPath();c.ellipse(f.x,f.y,rx+18,ry+12,0,0,TAU);c.stroke();
        c.strokeStyle='#ffd0ff';c.lineWidth=2.5;c.globalAlpha=1-k;c.beginPath();c.ellipse(f.x,f.y,rx+22,ry+15,0,0,TAU);c.stroke();
        c.globalAlpha=(1-k)*0.5;c.strokeStyle='#ff6bf0';c.lineWidth=2;c.beginPath();c.ellipse(f.x,f.y,rx*0.82,ry*0.82,0,0,TAU);c.stroke();c.restore();}
      const h=(age-WV)/700;if(h>=0&&h<1){c.save();c.lineCap='round';const half=70,seg=(w,col,al)=>{c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=w;c.beginPath();
          for(let i=0;i<=16;i++){const x=tx-half+2*half*i/16;i?c.lineTo(x,R.ringY(x)-2):c.moveTo(x,R.ringY(x)-2);}c.stroke();};
        seg(24,'rgba(255,40,60,.6)',0.7*(1-h));seg(8,'#ff3326',1-h);c.globalCompositeOperation='lighter';seg(2.5,'#ffd6d0',1-h);c.restore();}}
    else if(f.k==='stare'){const tx=Number(f.w)||f.x,ty=R.ringY(tx),k=age/600;if(k<1){const beam=()=>{c.beginPath();c.moveTo(f.x,f.y+10);c.lineTo(tx,ty);c.stroke();};
        c.globalAlpha=1-k;glow(c,beam,'#c86bff',12*(1-k)+2);c.strokeStyle='#ff3d5a';c.lineWidth=4;c.globalAlpha=(1-k);beam();c.globalAlpha=1;}
      effect(c,{...f,x:tx,y:ty,k:'spark'},ct,now);}
    else if(f.k==='bstop'){const k=age/700;spr('fx-blast',50,300,750);spr('fx-ring',40,320,650,{col:'#3dffb5'});
      if(k<1){c.globalAlpha=1-k;c.strokeStyle='#3dffb5';c.lineWidth=8*(1-k)+2;c.beginPath();c.arc(f.x,f.y,40+k*220,0,TAU);c.stroke();c.globalAlpha=1;}
      if(age<1400)text(c,'打断了！',f.x,f.y-110-age/30,{size:38,color:'#3dffb5',alpha:1-age/1400});}
    else if(f.k==='gulp'){const k=age/500;if(k<1){c.globalAlpha=1-k;c.strokeStyle='#7fe8ff';c.lineWidth=4;for(let i=0;i<3;i++){c.beginPath();c.arc(f.x,f.y,60*(1-k)+i*14,now/150+i,now/150+i+2.4);c.stroke();}c.globalAlpha=1;}
      if(age<900)text(c,'吞掉子弹！',f.x,f.y-60-age/30,{size:20,color:'#7fe8ff',alpha:1-age/900});}
    else if(f.k==='minirift'){const k=age/600;if(k<1){c.globalAlpha=(1-k)*0.8;c.strokeStyle=f.w==='m'?'#4dd2ff':'#e3c2ff';c.lineWidth=4;c.beginPath();c.arc(f.x,f.y,10+k*70,0,TAU);c.stroke();c.globalAlpha=1;}
      if(f.w==='m'&&age<1600)text(c,'中裂缝！先打掉它',f.x,f.y-70,{size:22,color:'#bff4ff',alpha:Math.min(1,(1600-age)/400)});}
    else if(f.k==='minipop'){const k=age/700;if(k<1){c.globalAlpha=(1-k)*0.5;c.fillStyle='#c86bff';c.beginPath();c.arc(f.x,f.y,20+k*110,0,TAU);c.fill();c.globalAlpha=1;}}
    else if(f.k==='mspit'){const k=age/450;if(k<1){c.globalAlpha=(1-k)*0.6;c.fillStyle='#c86bff';c.beginPath();c.arc(f.x,f.y,12+k*50,0,TAU);c.fill();c.globalAlpha=1;}}
    else if(f.k==='spit'){const k=age/600;if(k<1){c.globalAlpha=1-k;c.fillStyle='#7fe8ff';c.beginPath();c.arc(f.x,f.y,20+k*90,0,TAU);c.fill();c.globalAlpha=1;}}
    else if(f.k==='spout'){const k=age/900;if(k<1){c.fillStyle='#bff4ff';for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*0.2,d=k*90;c.globalAlpha=(1-k)*0.9;c.beginPath();c.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d+k*k*40,3,0,TAU);c.fill();}c.globalAlpha=1;}}
    else if(f.k==='fish'){const k=age/700;if(k<1){c.save();c.globalCompositeOperation='lighter';c.strokeStyle=COL.j;c.globalAlpha=1-k;c.lineWidth=3;c.beginPath();c.ellipse(f.x,f.y,40+k*150,24+k*90,0,0,TAU);c.stroke();c.restore();}}
    else if(f.k==='dive'){const tx=Number(f.w)||f.x,ty=R.ringY(tx),k=age/900;if(k<1){c.save();c.strokeStyle='#ff4d6d';c.globalAlpha=(1-k)*0.6;c.setLineDash([8,8]);c.lineWidth=2;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(tx,ty);c.stroke();c.restore();}}
    else if(f.k==='missile'||f.k==='minis'||f.k==='tail'){const k=age/350;if(k<1){c.globalAlpha=1-k;c.fillStyle=f.k==='tail'?'#3dffb5':'#ff8a3d';c.beginPath();c.arc(f.x,f.y+30,14+k*30,0,TAU);c.fill();c.globalAlpha=1;}}
    else if(f.k==='bjump'){const [nx,ny]=String(f.w).split(',').map(Number),k=age/700;if(k<1){c.globalAlpha=1-k;c.fillStyle='#c86bff';c.beginPath();c.arc(f.x,f.y,30+k*120,0,TAU);c.fill();
        c.beginPath();c.arc(nx,ny,150*(1-k)+10,0,TAU);c.strokeStyle='#ff3df0';c.lineWidth=5;c.stroke();c.globalAlpha=1;}}
    else if(f.k==='ting'){wave(20,COL.q,320,2.5);burst(5,16,'#e8f8ff',260,1.6);}
    else if(f.k==='steal'){const n=Number(f.w)||0,T=who&&who.turret(f.by);if(age<1400)text(c,n?'偷走 '+n+' 发！':'没东西可偷',f.x,f.y-34-age/40,{size:22,color:COL.t,alpha:1-age/1400});
      if(T&&n&&age<600){const u=age/600;c.fillStyle='#ffe53d';for(let i=0;i<n;i++){const v=Math.max(0,u-i*0.15);c.globalAlpha=1-v;c.fillRect(T.x+(f.x-T.x)*v-2+i*6,T.y-14+(f.y+18-T.y)*v,4,9);}c.globalAlpha=1;}}
    else if(f.k==='spark'){if(!spr('fx-spark',16,60,450))burst(10,40,'#ff8a3d',500);}
    else if(f.k==='blast'){if(spr('fx-blast',70,C.BLAST.R*2.3,750))spr('fx-ring',60,C.BLAST.R*2.2,700,{col:'#ffd400'});else{const k=age/700;if(k<1){c.fillStyle=`rgba(255,212,0,${0.35*(1-k)})`;c.beginPath();c.arc(f.x,f.y,C.BLAST.R*Math.min(1,k*2.5),0,TAU);c.fill();}
      wave(C.BLAST.R,'#ffd400',700,5);burst(18,C.BLAST.R*0.9,'#ff8a3d',650,3);}if(age<1100)text(c,'轰！',f.x,f.y-30-age/30,{size:30,color:'#ffd400',alpha:1-age/1100});
      shake=Math.max(0,(1-age/600))*9;}
    else if(f.k==='rage'){if(!spr('fx-ring',20,110,500,{col:'#ff4040'}))wave(46,'#ff4040',500,3);}
    else if(f.k==='gold'){if(!spr('fx-gold',60,340,1000))wave(180,'#ffe53d',1100,4);if(age<1500)text(c,'全员 +2 发',f.x,f.y-40-age/30,{size:28,color:'#ffe53d',alpha:1-age/1500});}
    else if(f.k==='away'){if(age<700)text(c,'飞走了',f.x,f.y-30-age/20,{size:18,color:'#ffe53d',alpha:1-age/700});}
    else if(f.k==='warp'){const [nx,ny]=String(f.w).split(',').map(Number),G=C.WARP.GAP;
      if(age<650){const k=age/650;swirl(c,f.x,f.y,48*(1-k*0.85),now/90,1-k*0.6);}
      if(age>G-250&&age<G+700){const k=(age-G+250)/950;swirl(c,nx,ny,12+46*Math.min(1,k*2),-now/90,k<0.5?1:2*(1-k));}
      if(!art('fx-warp')&&age>G-250&&age<G+200){c.globalAlpha=1-(age-G+250)/450;c.fillStyle='#fff';c.beginPath();c.arc(nx,ny,14,0,TAU);c.fill();c.globalAlpha=1;}}
    else if(f.k==='nova'){if(age<100){c.globalAlpha=(1-age/100)*0.7;c.fillStyle='#fff';c.beginPath();c.arc(f.x,f.y,30,0,TAU);c.fill();c.globalAlpha=1;}
      if(!spr('fx-nova',40,C.SKILL.BIG.SPLASH*2.2,520)){wave(C.SKILL.BIG.SPLASH,'#ff8a3d',500,5);burst(12,C.SKILL.BIG.SPLASH*0.8,'#ffd23f',450,3);}}
    else if(f.k==='skill'){   // an orb broken: a burst, a spark flying to the student's turret, and who got what at the top
      const I=SKILL[f.w]||SKILL.spread,T=who?.turret(f.by),name=who?.name(f.by);
      if(!spr('fx-ring',30,200,700,{col:I.col}))wave(90,I.col,700,5);burst(14,70,I.col,700,3);
      if(T&&age<450){const k=age/450,x=f.x+(T.x-f.x)*k,y=f.y+(T.y-f.y)*k;c.fillStyle=I.col;c.beginPath();c.arc(x,y,8,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,4,0,TAU);c.fill();}
      if(name&&age<2400)text(c,`${name} 拿到「${I.name}」！`,600,118,{size:26,color:I.col,alpha:Math.min(1,(2400-age)/500)});}
    return shake;
  }

  /* view: {ct, hull, st (stage), ms, bs, ps (players in joining order, with sk: {k, t1} while they have a skill), fx}
     opts: {top, padL, padR, me (my id), aim (my aim angle while aiming), mine (my bullets not yet confirmed),
            lk (who took the last skill orb: on that student's phone the next orb is drawn dim)} */
  function render(ctx,cw,ch,dpr,V,now,o={}){
    const {k,ox,oy}=viewport(cw,ch,o),scale=k*dpr;RES=scale;LITE=!!o.lite;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#17205c';ctx.fillRect(0,0,cw,ch);
    if(!bg||Math.abs(bgScale-scale)>0.01||bgRev!==artRev){bg=scenery(scale);bgScale=scale;bgRev=artRev;}
    // the base being hit, big meteors breaking and bomb blasts shake the picture for a moment
    let shake=0;for(const f of V.fx){const age=V.ct-f.at;if(age<0)continue;
      if(f.k==='ring'&&age<450)shake=Math.max(shake,(1-age/450)*(Number(f.w)>=20?12:Number(f.w)>=10?7:4));
      if(f.k==='boom'&&age<700&&(f.w==='b'||f.w==='l'))shake=Math.max(shake,(1-age/700)*(f.w==='b'?16:6));
      if(f.k==='blast'&&age<600)shake=Math.max(shake,(1-age/600)*9);
      if(f.k==='riftopen'&&age<700)shake=Math.max(shake,(1-age/700)*6);
      if(f.k==='bstop'&&age<400)shake=Math.max(shake,(1-age/400)*4);}
    // a boss's danger moment (bossPressure): the edges darken, a red warning line; the rift also pulls in star dust
    const RS=bossPressure(V.ms,V.ct,V.ps.filter(p=>!p.away).length),RP=RS&&RS.bv==='rift'?RS:null;
    const draw=sx=>{
      ctx.setTransform(scale,0,0,scale,ox*dpr+sx.x*scale,oy*dpr+sx.y*scale);
      ctx.drawImage(bg,0,0,W,H);
      // the sky is pulled into the rift: thin streaks of star dust flowing towards it
      if(RS&&RP&&!RP.hid){const n=Math.round((LITE?6:14)+(LITE?8:26)*RS.o);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineWidth=1.2;
        ctx.strokeStyle=RS.hot?'#ffb3c6':'#dccbff';
        for(let i=0;i<n;i++){const a=i*2.399+0.3,s0=(i*0.618)%1,t=((now/(2600-1300*RS.o))*(0.8+(i%5)*0.1)+s0)%1,r=760*Math.pow(1-t,1.2)+50,l=5+22*t*RS.o,
            cx=RP.x+Math.cos(a)*r,cy=RP.y+Math.sin(a)*r*0.7,ux=Math.cos(a),uy=Math.sin(a)*0.7;
          ctx.globalAlpha=Math.min(1,t*1.6)*(0.15+0.3*RS.o);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+ux*l,cy+uy*l);ctx.stroke();}
        ctx.restore();}
      const flash=V.fx.some(f=>(f.k==='ring'&&V.ct-f.at<140)||(f.k==='riftopen'&&V.ct-f.at>420&&V.ct-f.at<720));
      ring(ctx,V.hull,flash,now);
      const taken=!!o.me&&o.lk===o.me;
      const n=V.ps.length,col=new Map(),spacing=n>1?900/(n-1):200,turrets=new Map(),size=R.clamp(spacing/70,0.6,1.35);
      V.ps.forEach((p,i)=>turrets.set(p.id,{T:R.turretAt(i,n),name:p.name}));
      const who={turret:id=>turrets.get(id)?.T,name:id=>turrets.get(id)?.name};
      // snakes: a head is a segment with nobody in front of it; tails are drawn first
      const alive=new Set(),segs=[];for(const m of V.ms)if(m.k==='n'&&V.ct>=m.t0){alive.add(m.sn+':'+m.i);segs.push(m);}
      heads=new Set(segs.filter(m=>!alive.has(m.sn+':'+(m.i-1))).map(m=>m.id));
      const ice=[];segs.sort((a,b)=>b.i-a.i);for(const m of segs){const P=snakeSeg(ctx,m,V.ct,now);if(R.frozen(m,V.ct)&&P&&!P.hid)ice.push([P,C.KIND.n.r,m.id]);}
      for(const m of V.ms)if(V.ct>=m.t0&&m.k!=='n'){if(m.k==='k')orb(ctx,m,V.ct,now,taken);else{const P=meteor(ctx,m,V.ct,now,who);if(m.fz&&P&&!P.hid&&R.frozen(m,V.ct))ice.push([P,C.KIND[m.k].r,m.id]);}}
      for(const [P,r,id] of ice)iceShell(ctx,P,r,now,id);
      shields(ctx,V.ms,V.ct,now);
      // who just fired (a flash at the muzzle)
      const shot=new Map();for(const b of V.bs.concat(o.mine||[]))if(b.t0<=V.ct&&V.ct-b.t0<90)shot.set(b.by,Math.max(shot.get(b.by)||0,1-(V.ct-b.t0)/90));
      V.ps.forEach((p,i)=>{const T=R.turretAt(i,n),c=C.COLORS[p.col]||'#fff',me=p.id===o.me;col.set(p.id,c);
        if(p.sk&&V.ct<p.sk.t1)aura(ctx,T,p.sk,p.sk.t1-V.ct,now,size);
        turret(ctx,T,c,me&&o.aim!=null?o.aim:p.aim??-Math.PI/2,me,p.away,now,shot.get(p.id)||0,size);
        if(p.stun&&V.ct<p.stun){for(let j=0;j<3;j++){const a=-Math.PI/2+(j-1)*0.9+Math.sin(now/90+j)*0.3;bolt(ctx,T.x,T.y-6,T.x+Math.cos(a)*34*size,T.y-6+Math.sin(a)*34*size,i*7+j,COL.z,1.6,now,4);}
          text(ctx,'电到了',T.x,T.y-44*size,{size:14,color:COL.z});}
        if(me||n<=24||i%2===0)label(ctx,p.name,T.x,Math.min(H-9,T.y+16*size*(me?1.15:1)+(me?12:10)),c,Math.max(34,Math.min(110,spacing*(n>24?2:1)-6)),me);});
      // my aim line
      if(o.aim!=null&&o.me&&col.has(o.me)){const i=V.ps.findIndex(p=>p.id===o.me),T=R.turretAt(i,n),c=col.get(o.me);
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=c;ctx.globalAlpha=0.55;ctx.lineWidth=2;ctx.setLineDash([10,9]);ctx.lineDashOffset=-now/30;
        ctx.beginPath();ctx.moveTo(T.x+Math.cos(o.aim)*24,T.y+Math.sin(o.aim)*24);ctx.lineTo(T.x+Math.cos(o.aim)*900,T.y+Math.sin(o.aim)*900);ctx.stroke();ctx.restore();}
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(const b of V.bs)bullet(ctx,b,V.ct,col.get(b.by)||'#fff');
      for(const b of o.mine||[])bullet(ctx,b,V.ct,col.get(o.me)||'#fff');
      for(const f of V.fx)effect(ctx,f,V.ct,now,who);
      ctx.restore();
    };
    draw(shake?{x:Math.sin(now/23)*shake,y:Math.cos(now/29)*shake}:{x:0,y:0});
    // a boss's danger moment darkens everything around it; when hot a red light pulses on the base and the turrets
    if(RS){ctx.setTransform(scale,0,0,scale,ox*dpr,oy*dpr);
      const D=ctx.createRadialGradient(RS.x,RS.y,180,RS.x,RS.y,1150);D.addColorStop(0,'rgba(8,2,24,0)');D.addColorStop(1,`rgba(8,2,24,${RS.dark.toFixed(3)})`);
      ctx.fillStyle=D;ctx.fillRect(-60,-60,W+120,H+120);
      if(RS.tx!=null&&RS.la>0)warnBeam(ctx,RS,now);
      if(RS.hot){const p=0.6+0.4*Math.sin(now/(140-60*RS.heat)),G=ctx.createLinearGradient(0,H,0,H-300);G.addColorStop(0,`rgba(255,30,70,${(0.12+0.22*RS.heat)*p})`);G.addColorStop(1,'rgba(255,30,70,0)');
        ctx.fillStyle=G;ctx.fillRect(-60,H-300,W+120,360);
        const E=ctx.createRadialGradient(W/2,H/2,H*0.45,W/2,H/2,W*0.75);E.addColorStop(0,'rgba(255,0,50,0)');E.addColorStop(1,`rgba(255,0,50,${(0.12+0.25*RS.heat)*p})`);ctx.fillStyle=E;ctx.fillRect(-60,-60,W+120,H+120);}}
    // the warning before the Meteor King: the edges glow red
    if(V.st==='warn'){const p=0.5+0.5*Math.sin(now/120);ctx.setTransform(dpr,0,0,dpr,0,0);
      const g=ctx.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*0.3,cw/2,ch/2,Math.max(cw,ch)*0.7);g.addColorStop(0,'rgba(255,0,40,0)');g.addColorStop(1,`rgba(255,0,40,${0.25+p*0.25})`);
      ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch);}
    ctx.setTransform(1,0,0,1,0,0);
  }
  /* One turret on a piece of the ring, for the waiting screen: it sweeps left and right and fires now and then. */
  function preview(cv,col,now){
    const dpr=Math.min(2,root.devicePixelRatio||1),w=cv.clientWidth||180,h=cv.clientHeight||130;
    if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
    const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    const s=Math.min(w/70,h/56),a=-Math.PI/2+Math.sin(now/900)*0.55,ph=now%1400,fired=ph<90?1-ph/90:0;RES=s*dpr;LITE=false;
    c.save();c.translate(w/2,h*0.66);c.scale(s,s);
    c.globalCompositeOperation='lighter';c.lineCap='round';glow(c,()=>{c.beginPath();c.ellipse(0,150,150,134,0,Math.PI*1.38,Math.PI*1.62);c.stroke();},'#2ee6ff',2);
    if(ph<380){const k=ph/380,M=R.muzzle({x:0,y:0},a),d=34+k*60;c.strokeStyle=col;c.globalAlpha=1-k;c.lineWidth=2.4;c.beginPath();c.moveTo(M.x+Math.cos(a)*(d-14),M.y+Math.sin(a)*(d-14));c.lineTo(M.x+Math.cos(a)*d,M.y+Math.sin(a)*d);c.stroke();}
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    turret(c,{x:0,y:0},col,a,false,false,now,fired,1);
    c.restore();
  }
  // One turret on another canvas (the results), and as a small picture (lists)
  function turretAt(c,x,y,col,a,now,s,fired=0){RES=2*s;LITE=false;turret(c,{x,y},col,a,false,false,now,fired,s);}
  const icons=new Map();
  function icon(col){if(!icons.has(col)){const cv=document.createElement('canvas');cv.width=cv.height=132;const c=cv.getContext('2d');c.scale(2,2);turretAt(c,33,42,col,-Math.PI/2+0.3,0,1.15);icons.set(col,cv.toDataURL());}return icons.get(col);}
  root.RescueStage={render,viewport,preview,turretAt,icon,governor,COL,SKILL,bossPressure};
})(globalThis);
