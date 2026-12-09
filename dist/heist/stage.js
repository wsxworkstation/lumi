/* 午夜怪盗 — the picture, shared by the big screen and the phones. A town at night in twilight blue and violet (not
   black: the teacher found near-black screens ugly), warm street lamps, four buildings (museum, bank, jewellery shop,
   gallery), a glowing safe house in each corner, steel vaults on the streets, every student a masked thief in their own
   colour with a loot sack that grows with what they carry. Codex's pictures (ART_FILES, dist/heist/img/, 2026-11-29;
   list in docs/night-heist-art.md) replace the drawn parts once they load; anything not loaded is drawn in code. Six
   thief looks (boys and girls, the student picks one): each picture has a white mask of the clothes, which is tinted
   with the student's colour. The still town is drawn once into a picture.
   window.HeistStage.render(ctx, cw, ch, dpr, view, now, opts) · .viewport(cw, ch, opts) · .preview(canvas, colour, now, bag, look) */
(root=>{
  'use strict';
  const G=root.HeistGame,C=G.C,W=C.W,H=C.H,TAU=Math.PI*2;
  const FONT='"Noto Sans SC",system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
  const DISP='"Bungee","Noto Sans SC",system-ui,sans-serif';
  const LAMPS=[[135,337],[600,75],[600,600],[1065,337],[390,337],[810,337],[600,210],[600,465],[390,75],[810,75],[390,600],[810,600],[135,210],[135,465],[1065,210],[1065,465]];

  /* Pictures: key → file in ./img/ (originals and prompts in design-samples/night-heist-2026-11-29/). */
  // (2026-11-30: the first town picture had buildings in it and was dropped; Codex's second batch is the open square, the
  //  fountains and bushes, the police car, banana skin, slime, the bronze vault and the six skill icons — design-samples/night-heist-2026-11-30/)
  const ART_FILES={bg:'bg.webp',fountain:'fountain.png',bush:'bush.png',police:'police.png',banana:'banana.png',slime:'slime.png','vault-bronze':'vault-bronze.png',
    'sk-shield':'sk-shield.png','sk-invis':'sk-invis.png','sk-boots':'sk-boots.png','sk-banana':'sk-banana.png','sk-slime':'sk-slime.png','sk-police':'sk-police.png',
    sack:'sack.png',gem:'gem.png',vault:'vault.png','vault-gold':'vault-gold.png','vault-open':'vault-open.png',
    safe:'safe.png',shield:'shield.png','fx-steal':'fx-steal.png','fx-alarm':'fx-alarm.png','fx-bank':'fx-bank.png'};
  for(let i=0;i<C.LOOKS;i++){ART_FILES['thief-'+i]='thief-'+i+'.png';ART_FILES['thief-'+i+'-tint']='thief-'+i+'-tint.png';}
  // (2026-12-03) the dress-up parts, Codex's third batch: 256×256, feet at (128,236), facing right, two walking frames a/b;
  // hair, tops and bottoms are grey and tinted here; bodies, face things and the guard are in colour (docs/night-heist-art-3.md)
  for(const g of 'mf'){for(const f of 'ab')ART_FILES[`body-${g}-${f}`]=`av/body-${g}-${f}.png`;
    for(let i=0;i<C.AV.HAIR;i++)ART_FILES[`hair-${g}-${i}`]=`av/hair-${g}-${i}.png`;
    for(let i=0;i<C.AV.TOP;i++)for(const f of 'ab')ART_FILES[`top-${g}-${i}-${f}`]=`av/top-${g}-${i}-${f}.png`;
    for(let i=0;i<C.AV.BOTTOM;i++)for(const f of 'ab')ART_FILES[`bottom-${g}-${i}-${f}`]=`av/bottom-${g}-${i}-${f}.png`;}
  for(let i=0;i<3;i++)ART_FILES['acc-'+i]=`av/acc-${i}.png`;
  for(const k of ['cop-a','cop-b','cop-stun','cop-stun-side','cop-stun-front34'])ART_FILES[k]=`av/${k}.png`;
  // guard walk: 5 directions × 4 frames, drawn from one 3D reference (docs/night-heist-art-guard.md); facing left = flipped
  const COP_DIRS=['back','back34','side','front34','front'];
  for(const d of COP_DIRS)for(let i=0;i<4;i++)ART_FILES[`cop-${d}-${i}`]=`av/cop-${d}-${i}.png`;
  const HAIR_COLS=['#33303a','#6b4329','#f2c14e','#dfe3ee','#e0453a','#3f7bff','#9a5cff','#ff7ab8'];
  const CLOTH_COLS=['#ff4d5e','#ff9a3c','#ffd23f','#4fd17a','#2ec4c4','#3f7bff','#9a5cff','#ff7ab8','#f4f4f4','#4a4e5e'];
  const ART=new Map();let artRev=0;
  if(typeof Image==='function'&&typeof document!=='undefined'){const src=document.currentScript?.src||location.href,base=new URL('./img/',src),v=new URL(src).searchParams.get('v');
    for(const [k,f] of Object.entries(ART_FILES)){const im=new Image();im.decoding='async';im.onload=()=>{ART.set(k,im);artRev++;};const u=new URL(f,base);if(v)u.searchParams.set('v',v);im.src=u.href;}}
  const art=k=>ART.get(k);
  // the bronze vault: the steel picture warmed to bronze (made once)
  let bronze=null;
  function bronzeVault(){const own=art('vault-bronze');if(own)return own;const pic=art('vault');if(!pic)return null;if(bronze)return bronze;
    const w=pic.naturalWidth,h=pic.naturalHeight;bronze=document.createElement('canvas');bronze.width=w;bronze.height=h;const c=bronze.getContext('2d');
    c.drawImage(pic,0,0);c.globalCompositeOperation='multiply';c.fillStyle='#e0915a';c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-in';c.drawImage(pic,0,0);return bronze;}
  // the events (the big screen, the phones) and the safe houses' names (the last 60 s: which one is open)
  const EVENTS={rain:{name:'宝石雨',ico:'💎',tip:'满地宝石，快去捡！',col:'#5ee7ff'},super:{name:'超级金库',ico:'🏦',tip:'中间的金库 +10，第一个答对的人拿走！',col:'#ffd23f'},
    sweep:{name:'全城警报',ico:'🚨',tip:'警车满街跑，背宝石的快躲！',col:'#ff5c7a'},dark:{name:'停电',ico:'🌑',tip:'只看得到身边，偷偷去抢！',col:'#c9b8ff'}};
  const SAFE_NAMES=['左上','右上','左下','右下'];
  const SKILLS={shield:{name:'保护罩',ico:'🛡️',col:'#5ee7ff'},invis:{name:'隐身',ico:'👻',col:'#c9b8ff'},boots:{name:'加速鞋',ico:'👟',col:'#ffd23f'},
    banana:{name:'香蕉皮',ico:'🍌',col:'#ffe066'},slime:{name:'粘液',ico:'🟢',col:'#7dff6b'},police:{name:'警车',ico:'🚓',col:'#ff5c7a'}};
  // A thief picture in a student's colour: the clothes (the white mask) multiplied by the colour, so folds and shading stay.
  // Made once for each look and colour.
  const tinted=new Map();
  function thiefPic(look,col){
    const base=art('thief-'+look),mask=art('thief-'+look+'-tint');if(!base||!mask)return null;
    const key=look+col;let cv=tinted.get(key);if(cv)return cv;
    const w=base.naturalWidth,h=base.naturalHeight,m=document.createElement('canvas');m.width=w;m.height=h;const mc=m.getContext('2d');
    mc.drawImage(mask,0,0);mc.globalCompositeOperation='source-in';mc.fillStyle=col;mc.fillRect(0,0,w,h);
    cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');
    c.drawImage(base,0,0);c.globalCompositeOperation='multiply';c.drawImage(m,0,0);c.globalCompositeOperation='destination-in';c.drawImage(base,0,0);
    tinted.set(key,cv);return cv;
  }

  // A dressed-up thief, one walking frame: body, bottom, top, hair, face thing — the grey parts multiplied by their colour.
  // Made once for each outfit and frame (only when every part has loaded; until then the old picture is used).
  const dressed=new Map();
  function tint(pic,col){const w=pic.naturalWidth,h=pic.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');
    c.drawImage(pic,0,0);c.globalCompositeOperation='multiply';c.fillStyle=col;c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-in';c.drawImage(pic,0,0);return cv;}
  function avatarPic(code,fr){
    const key=code+fr;let cv=dressed.get(key);if(cv)return cv;
    const g=code[0],n=i=>Number(code[i]);
    const parts=[[art(`body-${g}-${fr}`)],[art(`bottom-${g}-${n(5)}-${fr}`),CLOTH_COLS[n(6)]],[art(`top-${g}-${n(3)}-${fr}`),CLOTH_COLS[n(4)]],[art(`hair-${g}-${n(1)}`),HAIR_COLS[n(2)]]];
    if(n(7)<3)parts.push([art('acc-'+n(7))]);
    if(parts.some(p=>!p[0]))return null;
    cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');
    for(const [pic,col] of parts)c.drawImage(col?tint(pic,col):pic,0,0,256,256);
    dressed.set(key,cv);return cv;
  }
  const isCode=v=>typeof v==='string'&&v.length===8;
  function viewport(cw,ch,o={}){
    const top=o.top||0,l=o.padL||0,r=o.padR||0,aw=cw-l-r,ah=ch-top;
    if(o.cam){   // a phone: the camera follows my thief, about 520 px of the square across (2026-12-03)
      const k=Math.max(Math.min(aw/W,ah/H),Math.min(aw/CAM_W,ah/CAM_H));
      const fit=(c,a,len,off)=>len*k<=a?off+(a-len*k)/2:G.clamp(off+a/2-c*k,off+a-len*k,off);
      return {k,ox:fit(o.cam.x,aw,W,l),oy:fit(o.cam.y,ah,H,top)};}
    const k=Math.min(aw/W,ah/H);
    return {k,ox:l+(aw-W*k)/2,oy:top+(ah-H*k)/2};
  }
  const CAM_W=520,CAM_H=300;
  const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);};
  function shade(hex,k){const n=parseInt(String(hex).slice(1),16);let r=n>>16&255,g=n>>8&255,b=n&255;
    const f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);return `rgb(${f(r)},${f(g)},${f(b)})`;}
  function label(c,s,x,y,{size=13,color='#fff',weight=800,font=FONT,stroke='rgba(16,18,52,.85)',sw=3.5,align='center',alpha=1}={}){
    c.font=`${weight} ${size}px ${font}`;c.textAlign=align;c.textBaseline='middle';c.globalAlpha=alpha;c.lineJoin='round';
    if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.strokeText(s,x,y);}c.fillStyle=color;c.fillText(s,x,y);c.globalAlpha=1;}
  // a gem: a cut diamond, cyan to blue, with a white glint
  function gem(c,x,y,s=7){
    const pic=art('gem');if(pic){const d=s*2.6;c.drawImage(pic,x-d/2,y-d/2,d,d);return;}
    c.beginPath();c.moveTo(x,y-s);c.lineTo(x+s*0.9,y-s*0.25);c.lineTo(x,y+s);c.lineTo(x-s*0.9,y-s*0.25);c.closePath();
    const g=c.createLinearGradient(x-s,y-s,x+s,y+s);g.addColorStop(0,'#c8fbff');g.addColorStop(0.45,'#5ee7ff');g.addColorStop(1,'#3a7bff');c.fillStyle=g;c.fill();
    c.strokeStyle='#1b2a7a';c.lineWidth=Math.max(1,s*0.18);c.stroke();
    c.beginPath();c.moveTo(x-s*0.9,y-s*0.25);c.lineTo(x+s*0.9,y-s*0.25);c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=Math.max(0.8,s*0.12);c.stroke();
    c.fillStyle='#fff';c.globalAlpha=0.9;c.fillRect(x-s*0.35,y-s*0.6,s*0.25,s*0.25);c.globalAlpha=1;
  }

  /* ── The still town ── */
  let bg=null,bgScale=0,bgRev=-1;
  function town(scale){
    const cv=document.createElement('canvas');cv.width=Math.ceil(W*scale);cv.height=Math.ceil(H*scale);const c=cv.getContext('2d');c.scale(scale,scale);
    const pic=art('bg');
    if(pic){c.drawImage(pic,0,0,W,H);obstacles(c);safeHouses(c);return cv;}
    // the square at night: violet-blue paving with a soft texture
    const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#363f8c');sky.addColorStop(1,'#2d3479');c.fillStyle=sky;c.fillRect(0,0,W,H);
    const rnd=G.rng(5);
    c.strokeStyle='rgba(255,255,255,.045)';c.lineWidth=1.5;
    for(let y=0;y<H;y+=34){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();for(let x=(y/34%2)*34;x<W;x+=68){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+34);c.stroke();}}
    for(let i=0;i<700;i++){c.fillStyle=rnd()<0.5?'rgba(255,255,255,.03)':'rgba(10,12,50,.05)';c.fillRect(rnd()*W,rnd()*H,2+rnd()*3,2+rnd()*3);}
    // the further in, the richer: a faint silver ring, and a golden plaza in the middle
    {const g=c.createRadialGradient(600,337,40,600,337,330);g.addColorStop(0,'rgba(200,210,255,.10)');g.addColorStop(1,'rgba(200,210,255,0)');c.fillStyle=g;c.beginPath();c.arc(600,337,330,0,TAU);c.fill();
      c.strokeStyle='rgba(220,226,255,.22)';c.lineWidth=2;c.setLineDash([6,10]);c.beginPath();c.ellipse(600,337,360,250,0,0,TAU);c.stroke();c.setLineDash([]);
      const p=c.createRadialGradient(600,337,10,600,337,135);p.addColorStop(0,'rgba(255,214,90,.30)');p.addColorStop(1,'rgba(255,214,90,.06)');
      c.fillStyle=p;c.beginPath();c.ellipse(600,337,140,125,0,0,TAU);c.fill();
      c.strokeStyle='rgba(255,226,130,.55)';c.lineWidth=3;c.beginPath();c.ellipse(600,337,140,125,0,0,TAU);c.stroke();
      c.save();c.beginPath();c.ellipse(600,337,140,125,0,0,TAU);c.clip();c.strokeStyle='rgba(255,236,170,.10)';c.lineWidth=1.5;
      for(let a=0;a<TAU;a+=TAU/20){c.beginPath();c.moveTo(600,337);c.lineTo(600+Math.cos(a)*160,337+Math.sin(a)*160);c.stroke();}c.restore();}
    // street lamps: warm pools of light
    for(const [x,y] of LAMPS){const g=c.createRadialGradient(x,y,0,x,y,95);g.addColorStop(0,'rgba(255,214,140,.18)');g.addColorStop(1,'rgba(255,214,140,0)');c.fillStyle=g;c.fillRect(x-95,y-95,190,190);}
    for(const [x,y] of LAMPS){c.fillStyle='#ffe7a8';c.beginPath();c.arc(x,y,3,0,TAU);c.fill();c.fillStyle='rgba(255,231,168,.5)';c.beginPath();c.arc(x,y,6,0,TAU);c.fill();}
    obstacles(c);
    safeHouses(c);
    // the edges a little darker
    const v=c.createRadialGradient(W/2,H/2,H*0.45,W/2,H/2,H*0.95);v.addColorStop(0,'rgba(10,12,50,0)');v.addColorStop(1,'rgba(10,12,50,.35)');c.fillStyle=v;c.fillRect(0,0,W,H);
    return cv;
  }
  // the fountains and bushes to dodge round (pictures if Codex has drawn them)
  function obstacles(c){
    for(const [x,y,r,k] of C.OBST){
      const pic=art(k==='f'?'fountain':'bush');
      c.fillStyle='rgba(10,12,45,'+(pic?'.25':'.4')+')';c.beginPath();c.ellipse(x+3,y+10,r+2,r*0.55,0,0,TAU);c.fill();
      if(pic){c.drawImage(pic,x-r*1.35,y-r*1.45,r*2.7,r*2.7);continue;}
      if(k==='f'){c.fillStyle='#8a8fc8';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.strokeStyle='#cfd3f5';c.lineWidth=3;c.stroke();
        const w=c.createRadialGradient(x-6,y-6,2,x,y,r-6);w.addColorStop(0,'#bff4ff');w.addColorStop(1,'#3aa0e6');c.fillStyle=w;c.beginPath();c.arc(x,y,r-7,0,TAU);c.fill();
        c.fillStyle='#cfd3f5';c.beginPath();c.arc(x,y,8,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1.5;for(const rr2 of [14,22]){c.beginPath();c.arc(x,y,rr2,0,TAU);c.stroke();}}
      else{for(const [dx,dy,rr2,col] of [[0,4,r,'#1f7a4a'],[-12,-6,r*0.6,'#2a9a5c'],[12,-8,r*0.62,'#2a9a5c'],[0,-14,r*0.55,'#38b56c'],[-6,8,r*0.5,'#2a9a5c']]){
          c.fillStyle=col;c.beginPath();c.arc(x+dx,y+dy,rr2,0,TAU);c.fill();}
        c.strokeStyle='#145234';c.lineWidth=2.5;c.beginPath();c.arc(x,y+4,r,0,TAU);c.stroke();
        c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.arc(x-8,y-14,6,0,TAU);c.fill();}
    }
  }
  function safeHouses(c){
    // the ring round each safe house where nobody can be robbed (waiting at the door to rob people doesn't work)
    for(const [x,y] of C.SAFE){const R=C.SAFE_R+C.GUARD;
      c.fillStyle='rgba(51,224,192,.08)';c.beginPath();c.arc(x,y,R,0,TAU);c.fill();
      c.strokeStyle='rgba(125,255,227,.45)';c.lineWidth=2;c.setLineDash([2,7]);c.beginPath();c.arc(x,y,R,0,TAU);c.stroke();c.setLineDash([]);
      const a=Math.atan2(337-y,600-x),r=C.SAFE_R+C.GUARD/2;label(c,'保护区',x+Math.cos(a)*r,y+Math.sin(a)*r,{size:11,color:'#bdfff2',weight:800,stroke:'rgba(10,60,55,.8)',sw:3});}
    // the safe houses: a glowing teal circle with a door
    for(const [x,y] of C.SAFE){
      const g=c.createRadialGradient(x,y,10,x,y,C.SAFE_R);g.addColorStop(0,'rgba(51,224,192,.30)');g.addColorStop(1,'rgba(51,224,192,.10)');
      c.fillStyle=g;c.beginPath();c.arc(x,y,C.SAFE_R,0,TAU);c.fill();
      c.strokeStyle='#33e0c0';c.lineWidth=3;c.setLineDash([10,8]);c.beginPath();c.arc(x,y,C.SAFE_R-2,0,TAU);c.stroke();c.setLineDash([]);
      // the hideout's hatch (Codex's picture, or a drawn one)
      const hatch=art('safe');
      if(hatch){c.drawImage(hatch,x-36,y-42,72,72);}
      else{rr(c,x-20,y-18,40,32,6);c.fillStyle='#1f7f73';c.fill();c.strokeStyle='#bdfff2';c.lineWidth=2;c.stroke();
        c.fillStyle='#2bb39f';rr(c,x-14,y-12,28,20,4);c.fill();gem(c,x,y-2,7);}
      label(c,'安全屋',x,y+(hatch?42:26),{size:14,color:'#d9fff7',weight:900,stroke:'rgba(10,60,55,.9)'});
      label(c,'SAFE',x,y+(hatch?57:42),{size:10,color:'#bdfff2',weight:400,font:DISP,stroke:'rgba(10,60,55,.9)',sw:3});
    }
  }

  /* ── A vault ── st 0 ready · 1 someone inside · 2 opened (empty, filling again) */
  function vault(c,v,V,now,o){
    const {x,y}=v,lockU=(v.lock&&o.me&&v.lock[o.me])||0,locked=v.st===0&&lockU>V.ct,near=o.near===v.id;
    c.save();c.translate(x,y);
    c.fillStyle='rgba(10,12,45,.45)';c.beginPath();c.ellipse(0,19,20,6,0,0,TAU);c.fill();
    const gold=v.tier===3;
    if(v.super&&v.st!==2){const p=0.5+0.5*Math.sin(now/160);c.scale(1.3,1.3);
      const g=c.createRadialGradient(0,0,6,0,0,62);g.addColorStop(0,`rgba(255,120,60,${0.55+p*0.3})`);g.addColorStop(1,'rgba(255,200,60,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,62,0,TAU);c.fill();}
    if(gold&&v.st===0){const p=0.5+0.5*Math.sin(now/220);const g=c.createRadialGradient(0,0,8,0,0,52);g.addColorStop(0,`rgba(255,220,90,${0.45+p*0.25})`);g.addColorStop(1,'rgba(255,220,90,0)');
      c.fillStyle=g;c.beginPath();c.arc(0,0,52,0,TAU);c.fill();
      c.save();c.rotate(now/900);c.strokeStyle='rgba(255,236,150,.55)';c.lineWidth=3;for(let i=0;i<8;i++){c.rotate(TAU/8);c.beginPath();c.moveTo(26,0);c.lineTo(40+p*6,0);c.stroke();}c.restore();}
    if(near&&!locked&&v.st===0){c.save();c.rotate(now/600);c.strokeStyle='#ffd23f';c.lineWidth=3;c.setLineDash([8,6]);c.beginPath();c.arc(0,0,31+Math.sin(now/160)*2,0,TAU);c.stroke();c.restore();}
    const pic=v.st===2?art('vault-open'):gold?art('vault-gold'):v.tier===1?bronzeVault():art('vault');
    if(pic){c.drawImage(pic,-24,-26,48,48);
      if(v.st===2){const k=G.clamp(1-(v.next-V.ct)/C.VAULT.REFILL[1],0,1);c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=3;c.beginPath();c.arc(0,0,27,0,TAU);c.stroke();
        c.strokeStyle='rgba(255,255,255,.75)';c.beginPath();c.arc(0,0,27,-Math.PI/2,-Math.PI/2+TAU*k);c.stroke();}}
    else{
    const body=c.createLinearGradient(0,-17,0,18);
    if(gold){body.addColorStop(0,'#fff0a0');body.addColorStop(1,'#e49a1c');}else if(v.tier===1){body.addColorStop(0,'#f2c49a');body.addColorStop(1,'#a8693a');}else{body.addColorStop(0,'#e1e6fb');body.addColorStop(1,'#8f98c8');}
    rr(c,-18,-17,36,35,7);c.fillStyle=body;c.fill();c.strokeStyle='#20245a';c.lineWidth=2.5;c.stroke();
    if(v.st===2){
      // open: dark inside, the door swung to the left, a ring filling up until it is ready again
      rr(c,-13,-12,26,25,4);c.fillStyle='#181b46';c.fill();
      c.beginPath();c.moveTo(-13,-12);c.lineTo(-24,-16);c.lineTo(-24,17);c.lineTo(-13,13);c.closePath();c.fillStyle=gold?'#f5c34a':'#b9c0e6';c.fill();c.strokeStyle='#20245a';c.lineWidth=2;c.stroke();
      const k=G.clamp(1-(v.next-V.ct)/C.VAULT.REFILL[1],0,1);c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=3;c.beginPath();c.arc(0,0,27,0,TAU);c.stroke();
      c.strokeStyle='rgba(255,255,255,.75)';c.beginPath();c.arc(0,0,27,-Math.PI/2,-Math.PI/2+TAU*k);c.stroke();
    }else{
      rr(c,-13,-12,26,25,4);c.fillStyle=gold?'#f2b43a':'#aab2dc';c.fill();c.strokeStyle='rgba(32,36,90,.5)';c.lineWidth=1.5;c.stroke();
      c.fillStyle='#262b6a';c.beginPath();c.arc(0,0.5,7.5,0,TAU);c.fill();c.strokeStyle=gold?'#fff3b0':'#ffd23f';c.lineWidth=2;c.stroke();
      const turn=v.st===1?now/80:Math.sin(now/1400+x)*0.4;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(0,0.5);c.lineTo(Math.cos(turn-1.57)*6,0.5+Math.sin(turn-1.57)*6);c.stroke();
      c.fillStyle='#20245a';rr(c,9,-4,3,10,1.5);c.fill();
    }}
    if(v.st===1){const P=V.ps.find(p=>p.id===v.by),col=P?C.COLORS[P.col]||'#fff':'#fff',pulse=Math.sin(now/150)*2;
      c.strokeStyle=col;c.lineWidth=3.5;c.beginPath();c.arc(0,0,28+pulse,0,TAU);c.stroke();
      for(let i=0;i<3;i++){c.globalAlpha=0.3+0.7*((Math.floor(now/250)+i)%3===0?1:0.2);c.fillStyle=col;c.beginPath();c.arc(-8+i*8,-28,3,0,TAU);c.fill();}c.globalAlpha=1;
      if(P)label(c,P.name.length>9?P.name.slice(0,8)+'…':P.name,0,38,{size:12,color:col});}
    else if(v.st===0){
      // the reward floats above it
      const b=Math.sin(now/300+x)*2.5,n=v.super?C.EVENT.SUPER.GEMS:C.GEMS.TIER[v.tier||1],tc=v.super?'#ff8a3d':gold?'#ffe066':v.tier===2?'#e6ecff':'#ffc89a';
      gem(c,-8,-31+b,gold?7:5.5);label(c,'+'+n,8,-31+b,{size:gold?16:13,color:tc,weight:900});
      if(locked){c.fillStyle='rgba(255,61,90,.45)';rr(c,-20,-20,40,40,8);c.fill();
        // a red padlock and the seconds left
        c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(0,-3,5,Math.PI,0);c.stroke();rr(c,-7,-3,14,11,2);c.fillStyle='#ff3d5a';c.fill();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();
        label(c,String(Math.ceil((lockU-V.ct)/1000)),0,30,{size:13,color:'#ffb3c2',weight:900});}}
    c.restore();
  }

  /* ── A thief: a hoodie in their colour, a black eye mask, a loot sack behind that grows with the gems carried ── */
  function thief(c,P,now,o={}){
    const col=C.COLORS[P.col]||'#fff';
    if(isCode(P.av)){const fr=P.mv&&!P.stunned&&Math.floor(now/170+(P.x||0)*0.01)%2?'b':'a',pic=avatarPic(P.av,fr);if(pic)return thiefPicture(c,P,now,o,col,pic,1);}
    const pic=thiefPic(isCode(P.av)?(P.av.charCodeAt(1)+P.av.charCodeAt(3))%C.LOOKS:((P.av|0)%C.LOOKS+C.LOOKS)%C.LOOKS,col);
    if(pic)return thiefPicture(c,P,now,o,col,pic);
    const dark=shade(col,-0.45),face=(P.fx??1)<-0.05?-1:1,walking=!!P.mv,ph=now/85,s=o.scale||1;
    c.save();c.translate(P.x,P.y);if(s!==1)c.scale(s,s);
    if(P.away)c.globalAlpha=0.4;
    c.fillStyle='rgba(10,12,45,.5)';c.beginPath();c.ellipse(0,17,15,5,0,0,TAU);c.fill();
    if(o.me){const r=21+Math.sin(now/200)*2;c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=2.5;c.beginPath();c.ellipse(0,17,r,r*0.38,0,0,TAU);c.stroke();}
    if(P.dashing){c.strokeStyle=col;c.lineCap='round';c.lineWidth=3;const dx=P.ddx||face,dy=P.ddy||0;
      for(let i=-1;i<=1;i++){const px=-dy*i*9,py=dx*i*9;c.globalAlpha=0.65;c.beginPath();c.moveTo(-dx*22+px,-dy*22+py-2);c.lineTo(-dx*(46+Math.abs(i)*-8)+px,-dy*(46+Math.abs(i)*-8)+py-2);c.stroke();}
      c.globalAlpha=P.away?0.4:1;c.lineCap='butt';}
    const bob=walking?-Math.abs(Math.sin(ph))*2.5:Math.sin(now/500+P.x)*0.6;
    // the loot sack (behind, on the side away from where they look)
    if(P.bag>0){const r=7+Math.min(13,Math.sqrt(P.bag)*3.2),sx=-face*(11+r*0.45),sy=-1+bob*0.5;
      c.fillStyle='#b07a45';c.beginPath();c.ellipse(sx,sy,r,r*0.95,0,0,TAU);c.fill();c.strokeStyle='#5a3a1c';c.lineWidth=2.2;c.stroke();
      c.fillStyle='#8a5a2e';c.beginPath();c.ellipse(sx,sy-r*0.85,r*0.42,r*0.22,0,0,TAU);c.fill();c.stroke();
      c.fillStyle='rgba(255,255,255,.22)';c.beginPath();c.ellipse(sx-r*0.35,sy-r*0.3,r*0.25,r*0.35,-0.5,0,TAU);c.fill();
      gem(c,sx+r*0.15,sy+r*0.15,Math.min(6,2.5+r*0.18));}
    // legs
    const lg=walking?Math.sin(ph)*4:0;c.fillStyle='#1b1d44';rr(c,-8,10+lg*0.3,6,8-lg*0.4,3);c.fill();rr(c,2,10-lg*0.3,6,8+lg*0.4,3);c.fill();
    c.translate(0,bob);
    // body: a hoodie
    rr(c,-12,-5,24,19,9);c.fillStyle=col;c.fill();c.strokeStyle='#14173a';c.lineWidth=2.5;c.stroke();
    c.fillStyle=dark;rr(c,-12,8,24,6,4);c.fill();
    c.strokeStyle=dark;c.lineWidth=1.5;c.beginPath();c.moveTo(face*2,-3);c.lineTo(face*2,7);c.stroke();
    // head: a beanie in their colour, the black mask with its tails, eyes looking ahead
    c.fillStyle='#f0c9a0';c.beginPath();c.arc(face*1.5,-14,10.5,0,TAU);c.fill();c.strokeStyle='#14173a';c.lineWidth=2.3;c.stroke();
    c.fillStyle=dark;c.beginPath();c.arc(face*1.5,-15.5,10.5,Math.PI*1.02,Math.PI*1.98);c.closePath();c.fill();c.stroke();
    c.fillStyle=col;rr(c,-10+face*1.5,-18.5,21,4,2);c.fill();
    const tail=Math.sin(now/120)*2;c.fillStyle='#16162c';
    c.beginPath();c.moveTo(-face*8,-15);c.lineTo(-face*18,-17+tail);c.lineTo(-face*17,-11+tail);c.closePath();c.fill();
    rr(c,-10+face*1.5,-16,21,6.5,3);c.fill();
    c.fillStyle='#fff';const ex=face*4;c.beginPath();c.arc(ex-3.5,-12.8,1.9,0,TAU);c.arc(ex+3.5,-12.8,1.9,0,TAU);c.fill();
    c.restore();
    // shield (just robbed, or just out of a vault)
    if(P.shield){c.save();c.translate(P.x,P.y-4);const k=0.7+0.3*Math.sin(now/120);c.strokeStyle=`rgba(120,240,255,${0.5+k*0.3})`;c.lineWidth=2.5;c.beginPath();c.arc(0,0,27*s,0,TAU);c.stroke();
      c.fillStyle='rgba(120,240,255,.12)';c.fill();c.restore();}
    if(o.noTags)return;
    tags(c,P,now,o,col,P.y-36);
  }
  /* Codex's thief: 128×128, feet at (64,117), facing right; drawn 64 wide with the feet where the shadow is. A loot sack
     behind (its picture grows with the gems), a bob while walking, a lean and speed lines while dashing. */
  function thiefPicture(c,P,now,o,col,pic,dress){
    const face=(P.fx??1)<-0.05?-1:1,walking=!!P.mv&&!P.stunned;
    // (2026-12-03) a higher level: a bigger thief (8 % a level) and a ring under the feet in the level's colour
    const lv=P.lvl||1,big=o.scale||(1+(lv-1)*0.08);
    c.save();c.translate(P.x,P.y);if(big!==1)c.scale(big,big);if(P.away)c.globalAlpha=0.4;if(P.ghost)c.globalAlpha=0.32;
    if(lv>1&&!P.ghost)levelRing(c,lv,now);
    if(P.boosting){c.fillStyle=col;for(let i=1;i<=3;i++){c.globalAlpha=(P.ghost?0.12:0.28)/i;c.beginPath();c.ellipse(-(P.fx??1)*i*9,-(P.fy??0)*i*9-10,12,20,0,0,TAU);c.fill();}c.globalAlpha=P.ghost?0.32:P.away?0.4:1;}
    c.fillStyle='rgba(10,12,45,.5)';c.beginPath();c.ellipse(0,17,16,5,0,0,TAU);c.fill();
    if(o.me){const r=22+Math.sin(now/200)*2;c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=2.5;c.beginPath();c.ellipse(0,17,r,r*0.38,0,0,TAU);c.stroke();}
    if(P.dashing){c.strokeStyle=col;c.lineCap='round';c.lineWidth=3;const dx=P.ddx||face,dy=P.ddy||0;
      for(let i=-1;i<=1;i++){const px=-dy*i*10,py=dx*i*10;c.globalAlpha=0.65;c.beginPath();c.moveTo(-dx*22+px,-dy*22+py-10);c.lineTo(-dx*(48-Math.abs(i)*8)+px,-dy*(48-Math.abs(i)*8)+py-10);c.stroke();}
      c.globalAlpha=P.away?0.4:1;c.lineCap='butt';}
    if(P.bag>=C.GLOW&&!P.ghost&&!o.noGlow){const k=0.5+0.5*Math.sin(now/170),R=30+k*6;const g=c.createRadialGradient(0,-8,6,0,-8,R+14);
      g.addColorStop(0,`rgba(255,220,80,${0.45+k*0.2})`);g.addColorStop(1,'rgba(255,200,60,0)');c.fillStyle=g;c.beginPath();c.arc(0,-8,R+14,0,TAU);c.fill();
      c.strokeStyle=`rgba(255,226,110,${0.6+k*0.3})`;c.lineWidth=2.5;c.beginPath();c.ellipse(0,17,R*0.85,R*0.32,0,0,TAU);c.stroke();}
    const bob=dress?(walking?-Math.abs(Math.sin(now/170*Math.PI))*1.5:0):walking?-Math.abs(Math.sin(now/90))*3:Math.sin(now/500+P.x)*0.6;
    // a dressed-up thief: the team colour is a ring under the feet (the clothes are the student's own choice)
    if(dress&&!P.ghost){c.strokeStyle=col;c.globalAlpha*=0.85;c.lineWidth=3;c.beginPath();c.ellipse(0,17,18,6.5,0,0,TAU);c.stroke();c.globalAlpha=P.away?0.4:1;}
    if((P.lvl||1)>=4&&!P.ghost)flame(c,0,(dress?-44:-36)+bob,now,P.x);
    const sack=art('sack');
    if(P.bag>0&&sack){const d=18+Math.min(26,Math.sqrt(P.bag)*6.5);c.drawImage(sack,-face*(12+d*0.2)-d/2,-14-d/2+bob*0.6,d,d);}
    c.save();c.translate(0,17+bob);if(P.dashing)c.rotate(face*0.14);if(P.stunned)c.rotate(Math.sin(now/90)*0.12);c.scale(face,1);if(dress)c.drawImage(pic,-36,-66.4,72,72);else c.drawImage(pic,-32,-58.5,64,64);c.restore();
    if(P.cuffed){const k=0.5+0.5*Math.sin(now/200);c.strokeStyle='#e8ecff';c.lineWidth=3;
      for(const sx of [-7,7]){c.beginPath();c.arc(sx,-8,6,0,TAU);c.stroke();}c.beginPath();c.moveTo(-1,-8);c.lineTo(1,-8);c.stroke();
      c.strokeStyle=`rgba(94,231,255,${0.4+k*0.5})`;c.lineWidth=2.5;c.beginPath();c.ellipse(0,17,26,9,0,0,TAU);c.stroke();}
    if(P.stunned){for(let i=0;i<3;i++){const a=now/250+i*TAU/3;label(c,'★',Math.cos(a)*16,-52+Math.sin(a)*5,{size:13,color:'#ffe066',stroke:'rgba(60,30,0,.8)',sw:2.5});}}
    c.restore();
    if(P.shield){const sh=art('shield'),k=0.75+0.25*Math.sin(now/120);
      if(sh){c.globalAlpha=k;c.drawImage(sh,P.x-32,P.y-44,64,64);c.globalAlpha=1;}
      else{c.strokeStyle='rgba(120,240,255,'+(0.5+k*0.3)+')';c.lineWidth=2.5;c.beginPath();c.arc(P.x,P.y-12,28,0,TAU);c.stroke();}}
    if(o.noTags)return;
    tags(c,P,now,o,col,P.y-(dress?54:46)-(big-1)*58);
  }
  const LV_COL=['','','#5ee7ff','#c08bff','#ff7a2d'];
  // the ring under a levelled-up thief: Lv2 blue, Lv3 violet, Lv4 fire (turning dashes and flickering)
  function levelRing(c,lv,now){
    const col=LV_COL[lv],k=0.6+0.4*Math.sin(now/260),R=24+lv*2;
    c.save();c.globalCompositeOperation='lighter';
    const g=c.createRadialGradient(0,17,4,0,17,R+6);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(0.7,col+'55');g.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=g;c.beginPath();c.ellipse(0,17,R+6,(R+6)*0.38,0,0,TAU);c.fill();
    c.strokeStyle=col;c.globalAlpha=0.55+0.45*k;c.lineWidth=lv>=4?4:3;
    if(lv>=3){c.setLineDash([10,6]);c.lineDashOffset=-now/40;}
    c.beginPath();c.ellipse(0,17,R,R*0.36,0,0,TAU);c.stroke();c.setLineDash([]);
    if(lv>=4)for(let i=0;i<6;i++){const a=now/500+i*TAU/6,x=Math.cos(a)*R,y=17+Math.sin(a)*R*0.36,h=8+4*Math.sin(now/90+i);
      c.fillStyle='rgba(255,150,40,.8)';c.beginPath();c.moveTo(x-3,y);c.quadraticCurveTo(x,y-h,x+3,y);c.fill();}
    c.restore();
  }
  // Lv4: fire on the head (flickering tongues, drawn in code)
  function flame(c,x,y,now,seed){
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<5;i++){const ph=now/90+i*1.7+seed,h=16+Math.sin(ph)*5+i%2*6,ox=(i-2)*5+Math.sin(ph*1.3)*2;
      const g=c.createLinearGradient(0,y,0,y-h);g.addColorStop(0,'rgba(255,90,20,.85)');g.addColorStop(0.6,'rgba(255,190,40,.7)');g.addColorStop(1,'rgba(255,240,150,0)');
      c.fillStyle=g;c.beginPath();c.moveTo(x+ox-6,y);c.quadraticCurveTo(x+ox-5,y-h*0.5,x+ox+Math.sin(ph)*3,y-h);c.quadraticCurveTo(x+ox+5,y-h*0.5,x+ox+6,y);c.closePath();c.fill();}
    c.restore();
  }
  // the bounty: a spotlight from the top of the square follows the leader
  function spotlight(c,P,now){
    const k=0.85+0.15*Math.sin(now/300),x=P.x,y=P.y;
    c.save();c.globalCompositeOperation='lighter';
    const g=c.createLinearGradient(x,0,x,y);g.addColorStop(0,'rgba(255,240,180,0)');g.addColorStop(1,`rgba(255,240,180,${0.16*k})`);
    c.fillStyle=g;c.beginPath();c.moveTo(x-18,-10);c.lineTo(x+18,-10);c.lineTo(x+46,y+14);c.lineTo(x-46,y+14);c.closePath();c.fill();
    const r=c.createRadialGradient(x,y+10,4,x,y+10,58);r.addColorStop(0,`rgba(255,240,170,${0.32*k})`);r.addColorStop(1,'rgba(255,240,170,0)');
    c.fillStyle=r;c.beginPath();c.ellipse(x,y+10,58,26,0,0,TAU);c.fill();c.restore();
  }
  // the name (with the level), the gems carried, the bounty
  function tags(c,P,now,o,col,top){
    if(P.cuffed){label(c,'铐住了 · 答题解锁',P.x,top-(P.bag>0?22:0)-2,{size:12,color:'#bff4ff',weight:900,stroke:'rgba(10,30,70,.9)'});}
    const lv=P.lvl||1,nm=P.name.length>10?P.name.slice(0,9)+'…':P.name;
    label(c,nm,P.x,P.y+29,{size:12,color:o.me?'#fff':shade(col,0.35)});
    if(lv>1){c.font=`800 12px ${FONT}`;const w=c.measureText(nm).width;const bx=P.x+w/2+4;
      c.fillStyle=LV_COL[lv];rr(c,bx,P.y+22,26,14,7);c.fill();label(c,'Lv'+lv,bx+13,P.y+29.5,{size:10,color:'#14173a',weight:900,stroke:null});}
    if(P.bag>0){const t=String(P.bag),w=22+t.length*8;c.fillStyle='#ffd23f';rr(c,P.x-w/2,top-10,w,20,10);c.fill();c.strokeStyle='#7a4a00';c.lineWidth=2;c.stroke();
      gem(c,P.x-w/2+10,top,5);label(c,t,P.x+5,top+0.5,{size:13,color:'#4a2a00',weight:900,stroke:null});top-=22;}
    if(o.leader){const p=Math.sin(now/180)>0,t='悬赏 +'+(o.bounty||C.BOUNTY.BASE),w=70;c.fillStyle=p?'#ff3d5a':'#d4143a';rr(c,P.x-w/2,top-11,w,22,6);c.fill();c.strokeStyle='#ffe066';c.lineWidth=2;c.stroke();
      label(c,t,P.x+6,top+0.5,{size:13,color:'#fff',weight:900,stroke:null});gem(c,P.x-w/2+11,top,5);}
    if(o.me&&!P.bag&&!o.leader){const b=Math.sin(now/220)*3;c.fillStyle='#fff';c.beginPath();c.moveTo(P.x-7,top-8+b);c.lineTo(P.x+7,top-8+b);c.lineTo(P.x,top+2+b);c.closePath();c.fill();}
  }

  /* ── A guard: a torch cone in front (red while chasing), a navy uniform and cap, "!" while chasing, stars when knocked out ── */
  function torch(c,P,V,now){
    if((P.stun||0)>V.ct)return;const a=Math.atan2(P.fy||0,P.fx||1),L=C.COP.SEE.LEN,h=C.COP.SEE.HALF,chase=P.st===1;
    c.save();c.translate(P.x,P.y-8);c.rotate(a);
    const g=c.createRadialGradient(0,0,10,0,0,L);g.addColorStop(0,chase?'rgba(255,90,100,.42)':'rgba(255,240,160,.38)');g.addColorStop(1,chase?'rgba(255,90,100,0)':'rgba(255,240,160,0)');
    c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,L,-h,h);c.closePath();c.fill();c.restore();
  }
  function cop(c,P,V,now,o){
    const st=(P.stun||0)>V.ct,mv=!st&&(P.dx||P.dy),face=(P.fx??1)<0?-1:1;
    // which of the 5 drawn directions: by the way he faces (screen y grows downwards = towards the camera)
    const ang=Math.atan2(P.fy||0,Math.abs(P.fx??1))*180/Math.PI,dir=COP_DIRS[Math.max(0,Math.min(4,Math.round((ang+90)/45)))];
    const walk=mv?Math.floor(now/(P.st===1?90:140))%4:1;
    const nu=art(st?(dir==='front'||dir==='front34'?'cop-stun-front34':'cop-stun-side'):`cop-${dir}-${walk}`);
    const pic=nu||art(st?'cop-stun':mv&&Math.floor(now/(P.st===1?120:190))%2?'cop-b':'cop-a');
    const bob=mv&&!nu?-Math.abs(Math.sin(now/(P.st===1?70:110)))*2.5:0;   // the new frames bob by themselves
    if(pic){c.save();c.translate(P.x,P.y);c.fillStyle='rgba(10,12,45,.5)';c.beginPath();c.ellipse(0,17,16,5,0,0,TAU);c.fill();
      if(P.st===1&&!st){c.strokeStyle='#ff3d5a';c.lineWidth=3;c.globalAlpha=0.6+0.4*Math.sin(now/90);c.beginPath();c.ellipse(0,17,20,7,0,0,TAU);c.stroke();c.globalAlpha=1;}
      c.translate(0,17+(st?0:bob*0.6));c.scale(face,1);c.drawImage(pic,-38,-70.1,76,76);c.restore();}
    else{
    c.save();c.translate(P.x,P.y);
    c.fillStyle='rgba(10,12,45,.5)';c.beginPath();c.ellipse(0,17,16,5,0,0,TAU);c.fill();
    const lg=mv?Math.sin(now/(P.st===1?70:110))*4:0;c.fillStyle='#141838';rr(c,-8,8+lg*0.3,7,10-lg*0.4,3);c.fill();rr(c,1,8-lg*0.3,7,10+lg*0.4,3);c.fill();
    c.translate(0,bob);if(st)c.rotate(Math.sin(now/90)*0.15);
    rr(c,-13,-8,26,20,9);c.fillStyle='#2b3a8c';c.fill();c.strokeStyle='#10143a';c.lineWidth=2.5;c.stroke();
    c.fillStyle='#ffd23f';c.beginPath();c.arc(-face*5,-1,3,0,TAU);c.fill();   // the badge
    c.fillStyle='#f0c9a0';c.beginPath();c.arc(face*1.5,-17,10,0,TAU);c.fill();c.strokeStyle='#10143a';c.lineWidth=2.2;c.stroke();
    c.fillStyle='#1d2a6e';c.beginPath();c.ellipse(face*1.5,-25,12,5.5,0,Math.PI,0);c.fill();rr(c,-11+face*1.5,-27,22,6,3);c.fill();
    c.fillStyle='#2b3a8c';rr(c,face*4,-24,face*11,3.5,2);c.fill();c.fillStyle='#ffd23f';c.beginPath();c.arc(face*1.5,-27,2.4,0,TAU);c.fill();
    c.fillStyle='#14173a';c.beginPath();c.arc(face*1.5+face*3-3,-16,1.8,0,TAU);c.arc(face*1.5+face*3+3,-16,1.8,0,TAU);c.fill();
    // the torch in hand
    c.fillStyle='#ffe066';c.beginPath();c.arc(face*15,-4,4,0,TAU);c.fill();
    c.restore();}
    if(st){for(let i=0;i<3;i++){const a=now/250+i*TAU/3;label(c,'★',P.x+Math.cos(a)*16,P.y-(nu?40:pic?58:46)+Math.sin(a)*5,{size:13,color:'#ffe066',stroke:'rgba(60,30,0,.8)',sw:2.5});}}
    else if(P.st===1){const b=Math.sin(now/90)*2;label(c,'!',P.x,P.y-(pic?64:52)+b,{size:24,color:'#ff3d5a',weight:900,stroke:'#fff',sw:4});}
    label(c,'警卫',P.x,P.y+29,{size:11,color:'#c9d4ff'});
  }
  /* ── A phone's edge arrows: the nearest ready vaults off the screen (in their ring's colour, gold bigger), and the way
     home while carrying gems ── */
  function edgeArrows(c,V,now,o,cw,ch,k,ox,oy){
    const me=V.ps.find(p=>p.id===o.me);if(!me)return;
    const x0=(0-ox)/k,x1=(cw-(o.padR||0)-ox)/k,y0=(0-oy)/k,y1=(ch-oy)/k,M=26/k;
    const off=(x,y)=>x<x0+10||x>x1-10||y<y0+10||y>y1-10;
    const items=[];
    const ready=V.vs.filter(v=>v.st===0&&!((v.lock?.[o.me]||0)>V.ct)&&off(v.x,v.y)).map(v=>({x:v.x,y:v.y,d:Math.hypot(v.x-me.x,v.y-me.y),v}));
    ready.sort((a,b)=>a.d-b.d);
    const gold=ready.find(r=>r.v.tier===3||r.v.super);
    for(const r of ready.slice(0,3))items.push(r);if(gold&&!items.includes(gold))items.push(gold);
    if(me.bag>0&&V.fs<0){const s=C.SAFE.map(([x,y])=>({x,y,d:Math.hypot(x-me.x,y-me.y),home:1})).sort((a,b)=>a.d-b.d)[0];if(off(s.x,s.y))items.push(s);}
    const cx=(x0+x1)/2,cy=(y0+y1)/2;
    for(const it of items){
      const dx=it.x-cx,dy=it.y-cy,a=Math.atan2(dy,dx);
      const tx=dx?((dx>0?x1-M:x0+M)-cx)/dx:1e9,ty=dy?((dy>0?y1-M:y0+M)-cy)/dy:1e9,t=Math.min(Math.abs(tx),Math.abs(ty));
      const x=cx+dx*t,y=cy+dy*t,col=it.home?'#33e0c0':it.v.super?'#ff8a3d':['','#e0915a','#d9def5','#ffd23f'][it.v.tier||1],big=it.home||it.v.tier===3||it.v.super;
      const sc=(big?1.25:1)/k*(1+0.08*Math.sin(now/200));
      c.save();c.translate(x,y);c.scale(sc,sc);
      c.fillStyle='rgba(16,18,52,.72)';c.beginPath();c.arc(0,0,17,0,TAU);c.fill();c.strokeStyle=col;c.lineWidth=2.5;c.stroke();
      c.save();c.rotate(a);c.fillStyle=col;c.beginPath();c.moveTo(24,0);c.lineTo(15,-8);c.lineTo(15,8);c.closePath();c.fill();c.restore();
      if(it.home)label(c,'家',0,0.5,{size:13,color:col,weight:900,stroke:null});
      else{gem(c,-5,0,4.5);label(c,'+'+(it.v.super?C.EVENT.SUPER.GEMS:C.GEMS.TIER[it.v.tier||1]),5,0.5,{size:11,color:col,weight:900,stroke:null});}
      c.restore();}
  }

  /* ── On the ground: slime puddles, banana skins, dropped gems ── */
  function ground(c,V,now){
    for(const b of V.tr||[]){
      if(b.k==='s'){const left=b.t1-V.ct,a=G.clamp(left/600,0,1)*0.85,R=C.SKILL.SLIME.R;const pic=art('slime');
        if(pic){c.globalAlpha=a;c.drawImage(pic,b.x-R*1.1,b.y-R*0.8,R*2.2,R*1.6);c.globalAlpha=1;continue;}
        c.globalAlpha=a;const g=c.createRadialGradient(b.x,b.y,4,b.x,b.y,R);g.addColorStop(0,'rgba(140,255,110,.75)');g.addColorStop(1,'rgba(60,200,80,.35)');
        c.fillStyle=g;c.beginPath();for(let i=0;i<=16;i++){const ang=i*TAU/16,r=R*(0.86+0.12*Math.sin(i*2.7+b.id+now/400));c.lineTo(b.x+Math.cos(ang)*r,b.y+Math.sin(ang)*r*0.72);}c.closePath();c.fill();
        c.strokeStyle='rgba(30,120,40,.7)';c.lineWidth=2;c.stroke();
        c.fillStyle='rgba(220,255,200,.6)';for(let i=0;i<4;i++){const ang=i*1.9+b.id,r=R*0.45;c.beginPath();c.arc(b.x+Math.cos(ang+now/900)*r,b.y+Math.sin(ang+now/900)*r*0.7,3+((now/300+i)%3),0,TAU);c.fill();}
        c.globalAlpha=1;}
      else{const pic=art('banana');if(pic){c.drawImage(pic,b.x-16,b.y-14,32,32);continue;}
        c.save();c.translate(b.x,b.y);c.rotate(0.4);c.fillStyle='#ffd84a';c.strokeStyle='#7a5a00';c.lineWidth=2;
        for(const a of [-0.9,0,0.9]){c.save();c.rotate(a);c.beginPath();c.ellipse(0,-8,5,11,0,0,TAU);c.fill();c.stroke();c.restore();}
        c.fillStyle='#6b4a12';c.beginPath();c.arc(0,0,3.5,0,TAU);c.fill();c.restore();}
    }
    for(const d of V.dr||[]){const left=d.t1-V.ct;if(left<3000&&Math.floor(now/150)%2)continue;   // (blinks before it goes)
      const fall=V.ct-(d.t0||0);if(fall>=0&&fall<450&&d.t0){const k=fall/450;c.globalAlpha=k;gem(c,d.x,d.y-(1-k)*(1-k)*220,6);c.globalAlpha=1;continue;}
      const b=Math.sin(now/260+d.id)*2;c.fillStyle='rgba(10,12,45,.35)';c.beginPath();c.ellipse(d.x,d.y+6,6,2.5,0,0,TAU);c.fill();gem(c,d.x,d.y-2+b,5.5);
      if(Math.floor(now/400+d.id)%5===0){c.fillStyle='#fff';c.fillRect(d.x+3,d.y-9+b,2,2);}}
  }
  // a police car's way: red (blinking) for the second before it comes; then the car
  function police(c,V,now,o){
    for(const k of V.cr||[]){
      const dx=k.x1-k.x0,dy=k.y1-k.y0,a=Math.atan2(dy,dx);
      if(V.ct<k.t0){const on=Math.floor(now/150)%2===0;c.save();c.translate(k.x0,k.y0);c.rotate(a);
        c.fillStyle=on?'rgba(255,40,70,.30)':'rgba(255,40,70,.16)';c.fillRect(0,-C.SKILL.POLICE.HALF,Math.hypot(dx,dy),C.SKILL.POLICE.HALF*2);
        c.strokeStyle='rgba(255,90,110,.8)';c.lineWidth=2;c.setLineDash([12,10]);c.beginPath();c.moveTo(0,0);c.lineTo(Math.hypot(dx,dy),0);c.stroke();c.setLineDash([]);c.restore();continue;}
      const P=G.carAt(k,V.ct);if(!P||P.k>=1)continue;
      // the way it still has to go stays marked (fainter)
      {const L=Math.hypot(dx,dy),rest=L*(1-P.k);c.save();c.translate(P.x,P.y);c.rotate(a);c.fillStyle='rgba(255,40,70,.13)';c.fillRect(0,-C.SKILL.POLICE.HALF,rest,C.SKILL.POLICE.HALF*2);
        c.strokeStyle='rgba(255,90,110,.45)';c.lineWidth=2;c.setLineDash([12,10]);c.beginPath();c.moveTo(0,0);c.lineTo(rest,0);c.stroke();c.setLineDash([]);c.restore();}
      c.save();c.translate(P.x,P.y);c.rotate(a);
      const pic=art('police');
      if(pic){c.drawImage(pic,-48,-26,96,52);const blink=Math.floor(now/120)%2;c.globalCompositeOperation='lighter';
        c.globalAlpha=0.45;c.fillStyle=blink?'#ff2d4a':'#2d6bff';c.beginPath();c.arc(0,-12,18,0,TAU);c.fill();c.fillStyle=blink?'#2d6bff':'#ff2d4a';c.beginPath();c.arc(0,12,18,0,TAU);c.fill();
        c.globalAlpha=1;c.globalCompositeOperation='source-over';}
      else{c.fillStyle='rgba(10,12,45,.45)';rr(c,-40,-16,84,38,10);c.fill();
        rr(c,-44,-20,88,40,10);c.fillStyle='#f4f6ff';c.fill();c.strokeStyle='#1b1d44';c.lineWidth=3;c.stroke();
        c.fillStyle='#1b1d44';rr(c,-44,-20,24,40,8);c.fill();rr(c,20,-20,24,40,8);c.fill();
        c.fillStyle='#9fd8ff';rr(c,6,-15,14,30,4);c.fill();rr(c,-20,-15,10,30,4);c.fill();
        const blink=Math.floor(now/120)%2;c.fillStyle=blink?'#ff2d4a':'#2d6bff';rr(c,-6,-15,10,13,3);c.fill();c.fillStyle=blink?'#2d6bff':'#ff2d4a';rr(c,-6,2,10,13,3);c.fill();
        c.globalAlpha=0.35;c.fillStyle=blink?'#ff2d4a':'#2d6bff';c.beginPath();c.arc(-1,-8,26,0,TAU);c.fill();c.globalAlpha=1;}
      c.restore();
    }
    // the line I am pointing (my phone, while aiming the police car)
    if(o.aim){const P=G.policePath(o.aim.x,o.aim.y,o.aim.a);c.save();c.translate(P.x0,P.y0);c.rotate(o.aim.a);const L=Math.hypot(P.x1-P.x0,P.y1-P.y0);
      c.fillStyle='rgba(255,60,90,.18)';c.fillRect(0,-C.SKILL.POLICE.HALF,L,C.SKILL.POLICE.HALF*2);c.strokeStyle='#ff5c7a';c.lineWidth=3;c.setLineDash([10,8]);
      c.beginPath();c.moveTo(0,0);c.lineTo(L,0);c.stroke();c.setLineDash([]);c.restore();}
  }

  /* ── The last 60 s: the closed safe houses go dark with a cross, the open one shines; my phone points to it ── */
  function finale(c,V,now,o,list){
    C.SAFE.forEach(([x,y],i)=>{
      if(i!==V.fs){c.fillStyle='rgba(12,14,40,.62)';c.beginPath();c.arc(x,y,C.SAFE_R,0,TAU);c.fill();
        c.strokeStyle='rgba(255,92,122,.85)';c.lineWidth=7;c.lineCap='round';const d=30;c.beginPath();c.moveTo(x-d,y-d);c.lineTo(x+d,y+d);c.moveTo(x+d,y-d);c.lineTo(x-d,y+d);c.stroke();c.lineCap='butt';
        label(c,'关闭',x,y+48,{size:15,color:'#ffb3c2',weight:900});return;}
      const k=0.5+0.5*Math.sin(now/180);c.strokeStyle=`rgba(255,214,80,${0.6+k*0.4})`;c.lineWidth=6+k*4;c.beginPath();c.arc(x,y,C.SAFE_R+4+k*6,0,TAU);c.stroke();
      label(c,'存这里！×2',x,y-C.SAFE_R+4,{size:17,color:'#ffe066',weight:900,stroke:'rgba(80,40,0,.9)',sw:4});});
    const me=o.me&&list.find(p=>p.id===o.me);
    if(me){const [sx,sy]=C.SAFE[V.fs],d=Math.hypot(sx-me.x,sy-me.y);if(d>150){const a=Math.atan2(sy-me.y,sx-me.x),r=48+Math.sin(now/150)*4;
      c.save();c.translate(me.x+Math.cos(a)*r,me.y-8+Math.sin(a)*r);c.rotate(a);c.scale(1.6,1.6);c.fillStyle='#ffd23f';c.strokeStyle='rgba(80,40,0,.9)';c.lineWidth=2.5;
      c.beginPath();c.moveTo(14,0);c.lineTo(-8,-11);c.lineTo(-3,0);c.lineTo(-8,11);c.closePath();c.fill();c.stroke();c.restore();}}
  }
  /* ── The blackout: phones only see round their own thief; the big screen sees only eyes in the dark ── */
  function blackout(c,V,now,o,list){
    const me=o.me&&list.find(p=>p.id===o.me),R=C.EVENT.DARK.R;
    c.save();
    if(me){const g=c.createRadialGradient(me.x,me.y-10,R*0.55,me.x,me.y-10,R);g.addColorStop(0,'rgba(6,7,26,0)');g.addColorStop(1,'rgba(6,7,26,.97)');
      c.fillStyle=g;c.fillRect(-50,-50,W+100,H+100);}
    else{c.fillStyle='rgba(6,7,26,.93)';c.fillRect(-50,-50,W+100,H+100);
      for(const p of list){const blink=Math.floor(now/1700+p.seq)%9===0;if(blink)continue;c.fillStyle='#fff';
        c.beginPath();c.ellipse(p.x-5,p.y-14,2.6,3.2,0,0,TAU);c.ellipse(p.x+5,p.y-14,2.6,3.2,0,0,TAU);c.fill();}}
    for(const [x,y] of C.SAFE){c.strokeStyle='rgba(51,224,192,.35)';c.lineWidth=3;c.beginPath();c.arc(x,y,C.SAFE_R,0,TAU);c.stroke();}
    c.restore();
  }

  /* ── What just happened ── */
  function effects(c,V,now){
    const pos=id=>V.ps.find(p=>p.id===id);
    for(const f of V.fx){const a=V.ct-f.at;if(a<0||a>2000)continue;
      if(f.k==='steal'){const [vid,n,bonus]=String(f.w).split('|'),N=Number(n)||1,B=Number(bonus)||0,th=pos(f.by),tx=th?th.x:f.x,ty=th?th.y:f.y;
        const big=N+B>=C.BIG;
        if(big&&a<1100){const k=a/1100;c.save();c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(255,220,90,${1-k})`;c.lineWidth=6;c.beginPath();c.arc(f.x,f.y-10,30+k*120,0,TAU);c.stroke();c.restore();
          for(let i=0;i<14;i++){const ang=i*TAU/14+f.id,d=k*110;gem(c,f.x+Math.cos(ang)*d,f.y-10+Math.sin(ang)*d+k*k*60,6);}}
        if(a<650){const k=a/650;for(let i=0;i<Math.min(N+B,8);i++){const kk=G.clamp(k*1.2-i*0.05,0,1),mx=(f.x+tx)/2,my=Math.min(f.y,ty)-60;
          const x=(1-kk)*(1-kk)*f.x+2*(1-kk)*kk*mx+kk*kk*tx,y=(1-kk)*(1-kk)*f.y+2*(1-kk)*kk*my+kk*kk*ty;gem(c,x+(i%3-1)*5,y-10,6);}}
        if(a<420){const burst=art('fx-steal');
          if(burst){const d=44+a/6;c.globalAlpha=1-a/420*0.6;c.drawImage(burst,f.x-d/2,f.y-12-d/2,d,d);c.globalAlpha=1;}
          else{c.save();c.translate(f.x,f.y-6);c.rotate(a/200);c.fillStyle='rgba(255,236,120,.9)';c.beginPath();for(let i=0;i<10;i++){const r=i%2?12:26+a/20;c.lineTo(Math.cos(i*TAU/10)*r,Math.sin(i*TAU/10)*r);}c.closePath();c.fill();c.restore();}
          label(c,B?'赏金！':big?'大劫案！':'抢！',f.x,f.y-12,{size:big?24:18,color:'#d4143a',weight:900,stroke:'#fff',sw:4});}
        if(a<1400)label(c,'-'+N,f.x+16,f.y-30-a/40,{size:20,color:'#ff5c7a',weight:900,alpha:1-a/1400});
        if(a>450&&a<1800)label(c,'+'+(N+B),tx,ty-46-(a-450)/40,{size:22,color:'#ffd23f',weight:900,alpha:1-(a-450)/1350});}
      else if(f.k==='bank'){const sp=art('fx-bank');
        if(a<900){if(sp){const d=50+a/9;c.globalAlpha=1-a/900;c.drawImage(sp,f.x-d/2,f.y-14-d/2,d,d);c.globalAlpha=1;}
          else{c.strokeStyle='rgba(51,224,192,'+(1-a/900)+')';c.lineWidth=4;c.beginPath();c.arc(f.x,f.y,20+a/12,0,TAU);c.stroke();}}
        if(a<1600)label(c,'+'+f.w+' 存好了',f.x,f.y-44-a/30,{size:20,color:'#7dffe3',weight:900,alpha:1-a/1600});}
      else if(f.k==='open'){if(a<700){const n=Math.min(Number(f.w)||2,6);for(let i=0;i<n;i++){const ang=-Math.PI/2+(i-(n-1)/2)*0.45,d=a/12;gem(c,f.x+Math.cos(ang)*d,f.y+Math.sin(ang)*d-8+a*a/30000,7);}}
        if(a<1500)label(c,'+'+f.w,f.x,f.y-48-a/30,{size:22,color:'#ffd23f',weight:900,alpha:1-a/1500});}
      else if(f.k==='alarm'){if(a<1600){const on=Math.floor(a/200)%2===0,sir=art('fx-alarm');
          if(sir){const d=70+(a%400)/12;c.globalAlpha=on?1:0.45;c.drawImage(sir,f.x-d/2,f.y-2-d/2,d,d);c.globalAlpha=1;}
          else{c.strokeStyle=on?'rgba(255,61,90,.9)':'rgba(255,61,90,.35)';c.lineWidth=4;for(const r of [30,44]){c.beginPath();c.arc(f.x,f.y,r+(a%400)/20,0,TAU);c.stroke();}}
          label(c,'警报！',f.x,f.y-46,{size:17,color:'#fff',weight:900,stroke:'#d4143a',sw:5,alpha:1-a/1600});}}
      else if(f.k==='lvl'){if(a<1500){const y=f.y-70-a/40;label(c,'LEVEL UP Lv'+f.w,f.x,y,{size:17,color:'#7dffe3',weight:900,font:DISP,stroke:'rgba(10,40,60,.9)',sw:4,alpha:1-a/1500});
          if(a<500){c.strokeStyle=`rgba(125,255,227,${1-a/500})`;c.lineWidth=3;c.beginPath();c.ellipse(f.x,f.y+17,20+a/10,8+a/25,0,0,TAU);c.stroke();}}}
      else if(f.k==='lvldn'){if(a<1200)label(c,'Lv'+f.w+' ↓',f.x+20,f.y-50-a/40,{size:14,color:'#ffb3c2',weight:900,alpha:1-a/1200});}
      else if(f.k==='cuff'){if(a<1600)label(c,'抓到了！',f.x,f.y-60-a/40,{size:20,color:'#fff',weight:900,stroke:'#2b3a8c',sw:5,alpha:1-a/1600});}
      else if(f.k==='free'){if(a<1200)label(c,'解开了！',f.x,f.y-60-a/40,{size:18,color:'#7dffe3',weight:900,alpha:1-a/1200});}
      else if(f.k==='slip'){if(a<1300)label(c,'滑倒！',f.x,f.y-50-a/40,{size:18,color:'#ffe066',weight:900,stroke:'rgba(60,30,0,.9)',sw:4,alpha:1-a/1300});}
      else if(f.k==='busted'){const n=Number(String(f.w).split('|')[1])||0;
        if(a<1600)label(c,n?`被警车撞到！-${n}`:'被警车撞到！',f.x,f.y-52-a/40,{size:18,color:'#fff',weight:900,stroke:'#d4143a',sw:5,alpha:1-a/1600});}
      else if(f.k==='skill'){const S=SKILLS[f.w],ico=art('sk-'+f.w);if(S&&a<1600){const y=f.y-66-a/50;c.globalAlpha=1-a/1600;
          if(ico){c.drawImage(ico,f.x-44,y-15,30,30);label(c,S.name,f.x+8,y,{size:16,color:S.col,weight:900,align:'left',alpha:1-a/1600});}
          else label(c,S.ico+' '+S.name,f.x,y,{size:16,color:S.col,weight:900,alpha:1-a/1600});c.globalAlpha=1;}}
      else if(f.k==='use'){const S=SKILLS[f.w];if(S&&a<700){c.strokeStyle=S.col;c.globalAlpha=1-a/700;c.lineWidth=4;c.beginPath();c.arc(f.x,f.y-10,24+a/12,0,TAU);c.stroke();c.globalAlpha=1;}}
      else if(f.k==='super'){if(a<1800)label(c,'超级金库 +'+f.w+'！',f.x,f.y-60-a/30,{size:24,color:'#ff8a3d',weight:900,stroke:'#fff',sw:5,alpha:1-a/1800});}
      else if(f.k==='gold'){if(a<1800){c.save();c.translate(f.x,f.y);c.rotate(a/500);c.strokeStyle=`rgba(255,226,110,${1-a/1800})`;c.lineWidth=4;
          for(let i=0;i<12;i++){c.rotate(TAU/12);c.beginPath();c.moveTo(30,0);c.lineTo(30+a/18,0);c.stroke();}c.restore();}}
    }
  }

  let lastT=0;
  function render(ctx,cw,ch,dpr,V,now,o={}){
    const {k,ox,oy}=viewport(cw,ch,o),s=k*dpr;
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1f2763';ctx.fillRect(0,0,cw*dpr,ch*dpr);
    const bs=Math.min(s,2.2);if(!bg||Math.abs(bgScale-bs)>0.01||bgRev!==artRev){bg=town(bs);bgScale=bs;bgRev=artRev;}
    ctx.drawImage(bg,ox*dpr,oy*dpr,W*s,H*s);
    ctx.setTransform(s,0,0,s,ox*dpr,oy*dpr);
    // the safe houses breathe a little
    const br=0.5+0.5*Math.sin(now/600);ctx.strokeStyle=`rgba(125,255,227,${0.15+br*0.2})`;ctx.lineWidth=5;
    for(const [x,y] of C.SAFE){ctx.beginPath();ctx.arc(x,y,C.SAFE_R+3,0,TAU);ctx.stroke();}
    ground(ctx,V,now);
    for(const v of V.vs)vault(ctx,v,V,now,o);
    // invisible thieves: a ghost on the big screen and on their own phone, nothing on the other phones
    for(const c of V.cp||[])torch(ctx,c,V,now);
    const list=V.ps.filter(p=>!p.in&&!((p.inv||0)>V.ct&&!o.host&&p.id!==o.me))
      .map(p=>({...p,mv:!!(p.dash||p.dx||p.dy),dashing:!!p.dash,ddx:p.dash?.dx,ddy:p.dash?.dy,shield:(p.sh||0)>V.ct,ghost:(p.inv||0)>V.ct,cuffed:!!p.cuff,stunned:(p.stun||0)>V.ct,boosting:(p.boost||0)>V.ct}))
      .sort((a,b)=>a.y-b.y);
    const ld=list.find(p=>p.id===V.ld);if(ld&&!ld.ghost)spotlight(ctx,ld,now);
    // thieves and guards together, the lower one in front
    const all=[...list.map(p=>[p.y,p,0]),...(V.cp||[]).map(c=>[c.y,c,1])].sort((a,b)=>a[0]-b[0]);
    for(const [,p,isCop] of all){if(isCop)cop(ctx,p,V,now,o);else thief(ctx,p,now,{me:p.id===o.me,leader:p.id===V.ld,bounty:V.bo});}
    police(ctx,V,now,o);
    if(V.fs>=0)finale(ctx,V,now,o,list);
    const ev=V.ev;if(ev&&ev.k==='dark'&&V.ct>=ev.t0&&V.ct<ev.t1)blackout(ctx,V,now,o,list);
    effects(ctx,V,now);
    if(o.cam)edgeArrows(ctx,V,now,o,cw,ch,k,ox,oy);
    lastT=now;
  }
  /* A thief alone (the waiting screen, the results): walking on the spot, looking left and right. */
  function preview(cv,col,now,bag=0,look=0){
    // (only while it is on screen: a hidden one has no size, and taking its pixel size instead made it grow every frame
    //  on screens with scaling — the whole page slowed down during the game, 2026-11-29)
    const dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
    const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
    // the whole thief fits, from the top of the head (about 50 above where they stand) to the shadow (about 22 below);
    // a small sack and no glow (2026-11-30: on the podium the head was cut off and a gold ring sat under the feet)
    const tall=isCode(look)?82:72,k=Math.min(w/90,h*0.9/tall);c.setTransform(dpr*k,0,0,dpr*k,dpr*w/2,dpr*(h*0.04+(tall-22)*k));
    const i=Math.max(0,C.COLORS.indexOf(col));
    thief(c,{x:0,y:0,col:i,av:look,name:'',bag:Math.min(bag,5),fx:Math.sin(now/1300)>0?1:-1,mv:true},now,{noTags:true,noGlow:true});
  }
  root.HeistStage={HAIR_COLS,CLOTH_COLS,render,viewport,preview,thief,gem,town:s2=>town(s2),ART_FILES,SKILLS,EVENTS,SAFE_NAMES};
})(globalThis);
