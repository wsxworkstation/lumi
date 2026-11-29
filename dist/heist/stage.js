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
  const SIGNS=[['博物馆','MUSEUM','#ff7bd5'],['银行','BANK','#5ee7ff'],['珠宝店','JEWELRY','#ffd23f'],['美术馆','GALLERY','#9dff6b']];
  const LAMPS=[[135,337],[600,75],[600,600],[1065,337],[390,337],[810,337],[600,210],[600,465],[390,75],[810,75],[390,600],[810,600],[135,210],[135,465],[1065,210],[1065,465]];

  /* Pictures: key → file in ./img/ (originals and prompts in design-samples/night-heist-2026-11-29/). */
  const ART_FILES={bg:'bg.webp',sack:'sack.png',gem:'gem.png',vault:'vault.png','vault-gold':'vault-gold.png','vault-open':'vault-open.png',
    safe:'safe.png',shield:'shield.png','fx-steal':'fx-steal.png','fx-alarm':'fx-alarm.png','fx-bank':'fx-bank.png'};
  for(let i=0;i<C.LOOKS;i++){ART_FILES['thief-'+i]='thief-'+i+'.png';ART_FILES['thief-'+i+'-tint']='thief-'+i+'-tint.png';}
  const ART=new Map();let artRev=0;
  if(typeof Image==='function'&&typeof document!=='undefined'){const src=document.currentScript?.src||location.href,base=new URL('./img/',src),v=new URL(src).searchParams.get('v');
    for(const [k,f] of Object.entries(ART_FILES)){const im=new Image();im.decoding='async';im.onload=()=>{ART.set(k,im);artRev++;};const u=new URL(f,base);if(v)u.searchParams.set('v',v);im.src=u.href;}}
  const art=k=>ART.get(k);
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

  function viewport(cw,ch,o={}){
    const top=o.top||0,l=o.padL||0,r=o.padR||0,aw=cw-l-r,ah=ch-top,k=Math.min(aw/W,ah/H);
    return {k,ox:l+(aw-W*k)/2,oy:top+(ah-H*k)/2};
  }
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
    if(pic){
      // Codex's town: the streets, the plaza and the four buildings are in the picture (at the same places as the walls);
      // the signs on the roofs' plaques are written here
      c.drawImage(pic,0,0,W,H);
      C.BLOCKS.forEach(([x,y,w],i)=>{const [zh,en,col]=SIGNS[i];
        c.shadowColor=col;c.shadowBlur=10;label(c,zh,x+w/2,y+39,{size:20,color:col,weight:900,stroke:'rgba(30,20,80,.9)',sw:4});c.shadowBlur=0;
        label(c,en,x+w/2,y+64,{size:10,color:'#fff',weight:400,font:DISP,stroke:'rgba(30,20,80,.9)',sw:3});});
      safeHouses(c);
      return cv;
    }
    // the streets: violet-blue asphalt with a soft texture
    const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#343e8a');sky.addColorStop(1,'#2d3479');c.fillStyle=sky;c.fillRect(0,0,W,H);
    const rnd=G.rng(5);
    for(let i=0;i<900;i++){c.fillStyle=rnd()<0.5?'rgba(255,255,255,.035)':'rgba(10,12,50,.05)';c.fillRect(rnd()*W,rnd()*H,2+rnd()*3,2+rnd()*3);}
    // the plaza in the middle
    {const g=c.createRadialGradient(600,337,10,600,337,78);g.addColorStop(0,'#5a62b4');g.addColorStop(1,'#454d9c');c.fillStyle=g;c.beginPath();c.arc(600,337,74,0,TAU);c.fill();
      c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=2;for(const r of [74,58]){c.beginPath();c.arc(600,337,r,0,TAU);c.stroke();}
      c.save();c.beginPath();c.arc(600,337,74,0,TAU);c.clip();c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=1.5;
      for(let a=0;a<TAU;a+=TAU/16){c.beginPath();c.moveTo(600,337);c.lineTo(600+Math.cos(a)*80,337+Math.sin(a)*80);c.stroke();}c.restore();}
    // lane markings along the middle of the streets
    c.strokeStyle='rgba(255,226,150,.42)';c.lineWidth=3;c.setLineDash([18,16]);
    const lane=(x0,y0,x1,y1)=>{c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();};
    lane(190,75,1010,75);lane(190,600,1010,600);lane(135,180,135,495);lane(1065,180,1065,495);
    lane(0+190,337,520,337);lane(680,337,1010,337);lane(600,170,600,258);lane(600,416,600,505);
    c.setLineDash([]);
    // zebra crossings next to the plaza
    c.fillStyle='rgba(255,255,255,.16)';
    for(const [x,y,vert] of [[530,337,1],[670,337,1],[600,280,0],[600,394,0]])for(let i=-2;i<=2;i++){if(vert)c.fillRect(x-6,y+i*14-4,12,8);else c.fillRect(x+i*14-4,y-6,8,12);}
    // street lamps: warm pools of light
    for(const [x,y] of LAMPS){const g=c.createRadialGradient(x,y,0,x,y,95);g.addColorStop(0,'rgba(255,214,140,.22)');g.addColorStop(1,'rgba(255,214,140,0)');c.fillStyle=g;c.fillRect(x-95,y-95,190,190);}
    // the buildings: sidewalk, a roof and the front wall with lit windows (a little depth)
    C.BLOCKS.forEach(([x,y,w,h],i)=>{
      rr(c,x-10,y-10,w+20,h+20,10);c.fillStyle='#4a52a4';c.fill();c.strokeStyle='#6c74c6';c.lineWidth=2;c.stroke();
      c.fillStyle='rgba(16,18,60,.35)';rr(c,x+4,y+8,w,h,6);c.fill();   // its shadow
      const wall=28,roofH=h-wall;
      rr(c,x,y+roofH-6,w,wall+6,6);c.fillStyle='#352a72';c.fill();
      const rand=G.rng(30+i);
      for(let wx=x+12;wx<x+w-14;wx+=22){const lit=rand()<0.7;c.fillStyle=lit?'#ffd56b':'#2a2363';rr(c,wx,y+roofH+5,12,14,2);c.fill();
        if(lit){c.fillStyle='rgba(255,213,107,.25)';c.fillRect(wx-3,y+roofH+2,18,20);}}
      const roof=c.createLinearGradient(0,y,0,y+roofH);roof.addColorStop(0,'#7461cf');roof.addColorStop(1,'#5a48ab');
      rr(c,x,y,w,roofH,8);c.fillStyle=roof;c.fill();c.strokeStyle='#9886ea';c.lineWidth=2.5;c.stroke();
      rr(c,x+8,y+8,w-16,roofH-16,5);c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=1.5;c.stroke();
      // rooftop bits: air conditioners and a skylight
      c.fillStyle='#4b3c94';for(const [ax,ay] of [[x+18,y+16],[x+w-48,y+roofH-34]]){rr(c,ax,ay,30,18,3);c.fill();c.strokeStyle='#8a78df';c.lineWidth=1.2;c.stroke();}
      c.fillStyle='rgba(120,220,255,.28)';rr(c,x+w-60,y+14,40,22,3);c.fill();
      // the neon sign
      const [zh,en,col]=SIGNS[i];
      c.shadowColor=col;c.shadowBlur=12;label(c,zh,x+w/2,y+roofH/2-8,{size:22,color:col,weight:900,stroke:'rgba(30,20,80,.9)',sw:4});
      label(c,en,x+w/2,y+roofH/2+15,{size:11,color:'#fff',weight:400,font:DISP,stroke:'rgba(30,20,80,.9)',sw:3});c.shadowBlur=0;
    });
    // lamp posts
    for(const [x,y] of LAMPS){c.fillStyle='#ffe7a8';c.beginPath();c.arc(x,y,3,0,TAU);c.fill();c.fillStyle='rgba(255,231,168,.5)';c.beginPath();c.arc(x,y,6,0,TAU);c.fill();}
    safeHouses(c);
    // the edges a little darker
    const v=c.createRadialGradient(W/2,H/2,H*0.45,W/2,H/2,H*0.95);v.addColorStop(0,'rgba(10,12,50,0)');v.addColorStop(1,'rgba(10,12,50,.35)');c.fillStyle=v;c.fillRect(0,0,W,H);
    return cv;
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
    if(v.gold&&v.st===0){const p=0.5+0.5*Math.sin(now/220);const g=c.createRadialGradient(0,0,8,0,0,52);g.addColorStop(0,`rgba(255,220,90,${0.45+p*0.25})`);g.addColorStop(1,'rgba(255,220,90,0)');
      c.fillStyle=g;c.beginPath();c.arc(0,0,52,0,TAU);c.fill();
      c.save();c.rotate(now/900);c.strokeStyle='rgba(255,236,150,.55)';c.lineWidth=3;for(let i=0;i<8;i++){c.rotate(TAU/8);c.beginPath();c.moveTo(26,0);c.lineTo(40+p*6,0);c.stroke();}c.restore();}
    if(near&&!locked&&v.st===0){c.save();c.rotate(now/600);c.strokeStyle='#ffd23f';c.lineWidth=3;c.setLineDash([8,6]);c.beginPath();c.arc(0,0,31+Math.sin(now/160)*2,0,TAU);c.stroke();c.restore();}
    const pic=art(v.st===2?'vault-open':v.gold?'vault-gold':'vault');
    if(pic){c.drawImage(pic,-24,-26,48,48);
      if(v.st===2){const k=G.clamp(1-(v.next-V.ct)/C.VAULT.REFILL[1],0,1);c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=3;c.beginPath();c.arc(0,0,27,0,TAU);c.stroke();
        c.strokeStyle='rgba(255,255,255,.75)';c.beginPath();c.arc(0,0,27,-Math.PI/2,-Math.PI/2+TAU*k);c.stroke();}}
    else{
    const body=c.createLinearGradient(0,-17,0,18);
    if(v.gold){body.addColorStop(0,'#fff0a0');body.addColorStop(1,'#e49a1c');}else{body.addColorStop(0,'#e1e6fb');body.addColorStop(1,'#8f98c8');}
    rr(c,-18,-17,36,35,7);c.fillStyle=body;c.fill();c.strokeStyle='#20245a';c.lineWidth=2.5;c.stroke();
    if(v.st===2){
      // open: dark inside, the door swung to the left, a ring filling up until it is ready again
      rr(c,-13,-12,26,25,4);c.fillStyle='#181b46';c.fill();
      c.beginPath();c.moveTo(-13,-12);c.lineTo(-24,-16);c.lineTo(-24,17);c.lineTo(-13,13);c.closePath();c.fillStyle=v.gold?'#f5c34a':'#b9c0e6';c.fill();c.strokeStyle='#20245a';c.lineWidth=2;c.stroke();
      const k=G.clamp(1-(v.next-V.ct)/C.VAULT.REFILL[1],0,1);c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=3;c.beginPath();c.arc(0,0,27,0,TAU);c.stroke();
      c.strokeStyle='rgba(255,255,255,.75)';c.beginPath();c.arc(0,0,27,-Math.PI/2,-Math.PI/2+TAU*k);c.stroke();
    }else{
      rr(c,-13,-12,26,25,4);c.fillStyle=v.gold?'#f2b43a':'#aab2dc';c.fill();c.strokeStyle='rgba(32,36,90,.5)';c.lineWidth=1.5;c.stroke();
      c.fillStyle='#262b6a';c.beginPath();c.arc(0,0.5,7.5,0,TAU);c.fill();c.strokeStyle=v.gold?'#fff3b0':'#ffd23f';c.lineWidth=2;c.stroke();
      const turn=v.st===1?now/80:Math.sin(now/1400+x)*0.4;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(0,0.5);c.lineTo(Math.cos(turn-1.57)*6,0.5+Math.sin(turn-1.57)*6);c.stroke();
      c.fillStyle='#20245a';rr(c,9,-4,3,10,1.5);c.fill();
    }}
    if(v.st===1){const P=V.ps.find(p=>p.id===v.by),col=P?C.COLORS[P.col]||'#fff':'#fff',pulse=Math.sin(now/150)*2;
      c.strokeStyle=col;c.lineWidth=3.5;c.beginPath();c.arc(0,0,28+pulse,0,TAU);c.stroke();
      for(let i=0;i<3;i++){c.globalAlpha=0.3+0.7*((Math.floor(now/250)+i)%3===0?1:0.2);c.fillStyle=col;c.beginPath();c.arc(-8+i*8,-28,3,0,TAU);c.fill();}c.globalAlpha=1;
      if(P)label(c,P.name.length>9?P.name.slice(0,8)+'…':P.name,0,38,{size:12,color:col});}
    else if(v.st===0){
      // the reward floats above it
      const b=Math.sin(now/300+x)*2.5;gem(c,0,-30+b,v.gold?8:6);if(v.gold)label(c,'×5',15,-31+b,{size:13,color:'#ffe066',weight:900});
      if(locked){c.fillStyle='rgba(255,61,90,.45)';rr(c,-20,-20,40,40,8);c.fill();
        // a red padlock and the seconds left
        c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(0,-3,5,Math.PI,0);c.stroke();rr(c,-7,-3,14,11,2);c.fillStyle='#ff3d5a';c.fill();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();
        label(c,String(Math.ceil((lockU-V.ct)/1000)),0,30,{size:13,color:'#ffb3c2',weight:900});}}
    c.restore();
  }

  /* ── A thief: a hoodie in their colour, a black eye mask, a loot sack behind that grows with the gems carried ── */
  function thief(c,P,now,o={}){
    const col=C.COLORS[P.col]||'#fff',pic=thiefPic(((P.av|0)%C.LOOKS+C.LOOKS)%C.LOOKS,col);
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
  function thiefPicture(c,P,now,o,col,pic){
    const face=(P.fx??1)<-0.05?-1:1,walking=!!P.mv;
    c.save();c.translate(P.x,P.y);if(o.scale)c.scale(o.scale,o.scale);if(P.away)c.globalAlpha=0.4;
    c.fillStyle='rgba(10,12,45,.5)';c.beginPath();c.ellipse(0,17,16,5,0,0,TAU);c.fill();
    if(o.me){const r=22+Math.sin(now/200)*2;c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=2.5;c.beginPath();c.ellipse(0,17,r,r*0.38,0,0,TAU);c.stroke();}
    if(P.dashing){c.strokeStyle=col;c.lineCap='round';c.lineWidth=3;const dx=P.ddx||face,dy=P.ddy||0;
      for(let i=-1;i<=1;i++){const px=-dy*i*10,py=dx*i*10;c.globalAlpha=0.65;c.beginPath();c.moveTo(-dx*22+px,-dy*22+py-10);c.lineTo(-dx*(48-Math.abs(i)*8)+px,-dy*(48-Math.abs(i)*8)+py-10);c.stroke();}
      c.globalAlpha=P.away?0.4:1;c.lineCap='butt';}
    const bob=walking?-Math.abs(Math.sin(now/90))*3:Math.sin(now/500+P.x)*0.6;
    const sack=art('sack');
    if(P.bag>0&&sack){const d=18+Math.min(26,Math.sqrt(P.bag)*6.5);c.drawImage(sack,-face*(12+d*0.2)-d/2,-14-d/2+bob*0.6,d,d);}
    c.save();c.translate(0,17+bob);if(P.dashing)c.rotate(face*0.14);c.scale(face,1);c.drawImage(pic,-32,-58.5,64,64);c.restore();
    c.restore();
    if(P.shield){const sh=art('shield'),k=0.75+0.25*Math.sin(now/120);
      if(sh){c.globalAlpha=k;c.drawImage(sh,P.x-32,P.y-44,64,64);c.globalAlpha=1;}
      else{c.strokeStyle='rgba(120,240,255,'+(0.5+k*0.3)+')';c.lineWidth=2.5;c.beginPath();c.arc(P.x,P.y-12,28,0,TAU);c.stroke();}}
    if(o.noTags)return;
    tags(c,P,now,o,col,P.y-46);
  }
  // the name, the gems carried, "wanted"
  function tags(c,P,now,o,col,top){
    label(c,P.name.length>10?P.name.slice(0,9)+'…':P.name,P.x,P.y+29,{size:12,color:o.me?'#fff':shade(col,0.35)});
    if(P.bag>0){const t=String(P.bag),w=22+t.length*8;c.fillStyle='#ffd23f';rr(c,P.x-w/2,top-10,w,20,10);c.fill();c.strokeStyle='#7a4a00';c.lineWidth=2;c.stroke();
      gem(c,P.x-w/2+10,top,5);label(c,t,P.x+5,top+0.5,{size:13,color:'#4a2a00',weight:900,stroke:null});top-=22;}
    if(o.leader){const p=Math.sin(now/180)>0;c.fillStyle=p?'#ff3d5a':'#d4143a';rr(c,P.x-24,top-10,48,20,6);c.fill();c.strokeStyle='#fff';c.lineWidth=1.8;c.stroke();
      label(c,'通缉',P.x,top+0.5,{size:13,color:'#fff',weight:900,stroke:null});}
    if(o.me&&!P.bag&&!o.leader){const b=Math.sin(now/220)*3;c.fillStyle='#fff';c.beginPath();c.moveTo(P.x-7,top-8+b);c.lineTo(P.x+7,top-8+b);c.lineTo(P.x,top+2+b);c.closePath();c.fill();}
  }

  /* ── What just happened ── */
  function effects(c,V,now){
    const pos=id=>V.ps.find(p=>p.id===id);
    for(const f of V.fx){const a=V.ct-f.at;if(a<0||a>2000)continue;
      if(f.k==='steal'){const [vid,n,bonus]=String(f.w).split('|'),N=Number(n)||1,B=Number(bonus)||0,th=pos(f.by),tx=th?th.x:f.x,ty=th?th.y:f.y;
        if(a<650){const k=a/650;for(let i=0;i<Math.min(N+B,8);i++){const kk=G.clamp(k*1.2-i*0.05,0,1),mx=(f.x+tx)/2,my=Math.min(f.y,ty)-60;
          const x=(1-kk)*(1-kk)*f.x+2*(1-kk)*kk*mx+kk*kk*tx,y=(1-kk)*(1-kk)*f.y+2*(1-kk)*kk*my+kk*kk*ty;gem(c,x+(i%3-1)*5,y-10,6);}}
        if(a<420){const burst=art('fx-steal');
          if(burst){const d=44+a/6;c.globalAlpha=1-a/420*0.6;c.drawImage(burst,f.x-d/2,f.y-12-d/2,d,d);c.globalAlpha=1;}
          else{c.save();c.translate(f.x,f.y-6);c.rotate(a/200);c.fillStyle='rgba(255,236,120,.9)';c.beginPath();for(let i=0;i<10;i++){const r=i%2?12:26+a/20;c.lineTo(Math.cos(i*TAU/10)*r,Math.sin(i*TAU/10)*r);}c.closePath();c.fill();c.restore();}
          label(c,'抢！',f.x,f.y-12,{size:18,color:'#d4143a',weight:900,stroke:'#fff',sw:4});}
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
      else if(f.k==='gold'){if(a<1800){c.save();c.translate(f.x,f.y);c.rotate(a/500);c.strokeStyle=`rgba(255,226,110,${1-a/1800})`;c.lineWidth=4;
          for(let i=0;i<12;i++){c.rotate(TAU/12);c.beginPath();c.moveTo(30,0);c.lineTo(30+a/18,0);c.stroke();}c.restore();}}
    }
  }

  let lastT=0;
  function render(ctx,cw,ch,dpr,V,now,o={}){
    const {k,ox,oy}=viewport(cw,ch,o),s=k*dpr;
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1f2763';ctx.fillRect(0,0,cw*dpr,ch*dpr);
    if(!bg||Math.abs(bgScale-s)>0.01||bgRev!==artRev){bg=town(s);bgScale=s;bgRev=artRev;}
    ctx.drawImage(bg,ox*dpr,oy*dpr,W*s,H*s);
    ctx.setTransform(s,0,0,s,ox*dpr,oy*dpr);
    // the safe houses breathe a little
    const br=0.5+0.5*Math.sin(now/600);ctx.strokeStyle=`rgba(125,255,227,${0.15+br*0.2})`;ctx.lineWidth=5;
    for(const [x,y] of C.SAFE){ctx.beginPath();ctx.arc(x,y,C.SAFE_R+3,0,TAU);ctx.stroke();}
    for(const v of V.vs)vault(ctx,v,V,now,o);
    const list=V.ps.filter(p=>!p.in).map(p=>({...p,mv:!!(p.dash||p.dx||p.dy),dashing:!!p.dash,ddx:p.dash?.dx,ddy:p.dash?.dy,shield:(p.sh||0)>V.ct})).sort((a,b)=>a.y-b.y);
    for(const p of list)thief(ctx,p,now,{me:p.id===o.me,leader:p.id===V.ld});
    effects(ctx,V,now);
    lastT=now;
  }
  /* A thief alone (the waiting screen, the results): walking on the spot, looking left and right. */
  function preview(cv,col,now,bag=0,look=0){
    // (only while it is on screen: a hidden one has no size, and taking its pixel size instead made it grow every frame
    //  on screens with scaling — the whole page slowed down during the game, 2026-11-29)
    const dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
    const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
    const k=Math.min(w,h)/52;c.setTransform(dpr*k,0,0,dpr*k,dpr*w/2,dpr*h*0.6);
    const i=Math.max(0,C.COLORS.indexOf(col));
    thief(c,{x:0,y:0,col:i,av:look,name:'',bag,fx:Math.sin(now/1300)>0?1:-1,mv:true},now,{noTags:true});
  }
  root.HeistStage={render,viewport,preview,thief,gem,ART_FILES};
})(globalThis);
