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
  const COL={s:'#ff3df0',m:'#ff8a3d',l:'#ff3d5a',p:'#b46bff',r:'#d4143a',x:'#ffd400',g:'#ffe53d',f:'#ff7bf2',d:'#ff4d4d',u:'#3dff8a',a:'#a6ff3d',b:'#ff2d55'};
  const SPIN={s:1.6,f:2.4,m:0.9,l:0.45,p:1.2,r:1.8,x:1,g:2,d:0,b:0.12};

  /* Pictures (Codex): put the files in ./img/ and list them here (key → file). Keys: bg (background), s m l p r x g f b
     (meteors by kind; b = the Meteor King), u (UFO), a0 a1 (alien, two frames), d (alien bomb). Until a picture has
     loaded, that thing is drawn in code, so a missing or slow file never breaks the game. See docs/star-ring-art.md. */
  // 2026-11-29: Codex's pictures (originals and prompts in design-samples/star-ring-2026-11-29/).
  const ART_FILES={bg:'bg.webp',s:'s.png',m:'m.png',l:'l.png',p:'p.png',r:'r.png',x:'x.png',g:'g.png',f:'f.png',b:'b.png',u:'u.png',a0:'a0.png',a1:'a1.png',d:'d.png'};
  const ART=new Map();let artRev=0;
  if(typeof Image==='function'&&typeof document!=='undefined'){const src=document.currentScript?.src||location.href,base=new URL('./img/',src),v=new URL(src).searchParams.get('v');
    for(const [k,f] of Object.entries(ART_FILES)){const im=new Image();im.decoding='async';im.onload=()=>{ART.set(k,im);artRev++;};const u=new URL(f,base);if(v)u.searchParams.set('v',v);im.src=u.href;}}
  const art=k=>ART.get(k);
  function viewport(cw,ch,o={}){
    const top=o.top||0,l=o.padL||0,r=o.padR||0,aw=cw-l-r,ah=ch-top,k=Math.min(aw/W,ah/H);
    return {k,ox:l+(aw-W*k)/2,oy:top+(ah-H*k)/2};
  }
  const glow=(c,draw,col,w)=>{c.strokeStyle=col;c.globalAlpha=0.22;c.lineWidth=w*3.2;draw();c.globalAlpha=0.45;c.lineWidth=w*1.8;draw();c.globalAlpha=1;c.lineWidth=w;draw();};
  // (a soft glow only on the few big words; the many small names stay plain so phones keep up)
  function text(c,s,x,y,{size=16,color='#fff',weight=700,align='center',base='middle',alpha=1,glowing=size>=20}={}){
    c.font=`${weight} ${size}px ${FONT}`;c.textAlign=align;c.textBaseline=base;c.globalAlpha=alpha;
    if(glowing){c.shadowColor=color;c.shadowBlur=size*0.5;}c.fillStyle=color;c.fillText(s,x,y);c.shadowBlur=0;c.globalAlpha=1;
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
    const col=hull>60?'#2ef2ff':hull>30?'#ffb03d':'#ff3d5a',flick=hull<=30?0.7+0.3*Math.sin(now/60):1;
    const arc=()=>{c.beginPath();c.ellipse(RING.x,RING.y,RING.rx,RING.ry,0,Math.PI,TAU);c.stroke();};
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=flick;
    glow(c,arc,flash?'#ffffff':col,3);
    // segment marks along the ring
    c.strokeStyle=col;c.globalAlpha=0.55*flick;c.lineWidth=2;
    for(let i=1;i<40;i++){const a=Math.PI+i*Math.PI/40,x=RING.x+Math.cos(a)*RING.rx,y=RING.y+Math.sin(a)*RING.ry,x2=RING.x+Math.cos(a)*(RING.rx-14),y2=RING.y+Math.sin(a)*(RING.ry-10);
      c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
    c.restore();
  }
  function turret(c,T,col,a,me,away,now){
    c.save();c.globalAlpha=away?0.3:1;c.globalCompositeOperation='lighter';
    if(me){const p=0.5+0.5*Math.sin(now/250);c.strokeStyle=col;c.globalAlpha=0.25+p*0.35;c.lineWidth=2;c.beginPath();c.arc(T.x,T.y,24+p*4,0,TAU);c.stroke();c.globalAlpha=1;}
    const barrel=()=>{c.beginPath();c.moveTo(T.x,T.y);c.lineTo(T.x+Math.cos(a)*22,T.y+Math.sin(a)*22);c.stroke();};
    glow(c,barrel,col,me?4:3);
    const dome=()=>{c.beginPath();c.arc(T.x,T.y+2,me?13:11,Math.PI,TAU);c.closePath();c.stroke();};
    glow(c,dome,col,2);
    c.globalCompositeOperation='source-over';c.fillStyle='#1b2462';c.beginPath();c.arc(T.x,T.y+2,(me?13:11)-2,Math.PI,TAU);c.closePath();c.fill();
    c.fillStyle=col;c.beginPath();c.arc(T.x,T.y-2,3,0,TAU);c.fill();
    c.restore();
  }
  // A name under a turret, cut to fit (the Chinese name if there is one, else the first word).
  function label(c,name,x,y,col,room,me){
    c.font=`700 ${me?13:11}px ${FONT}`;let n=String(name||'').trim();
    if(c.measureText(n).width>room){const parts=n.split(/\s+/);n=parts.find(s=>/[㐀-鿿]/.test(s))||parts[0];
      if(c.measureText(n).width>room){while(n.length>1&&c.measureText(n+'…').width>room)n=n.slice(0,-1);n+='…';}}
    text(c,n,x,y,{size:me?13:11,color:col,weight:700});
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
    const P=R.aPos(m,ct),col=COL.a,f=Math.abs(Math.floor(now/400+m.ox/62))%2,frame=INV[f],s=3,pic=art('a'+f);
    if(pic){c.drawImage(pic,P.x-22,P.y-17,44,33);c.save();pips(c,P,16,m,col);c.restore();return P;}
    c.save();c.globalCompositeOperation='lighter';c.fillStyle=col;c.shadowColor=col;c.shadowBlur=0;
    c.globalAlpha=0.35;c.fillRect(P.x-19,P.y-14,38,27);c.globalAlpha=1;
    frame.forEach((row,y)=>{for(let x=0;x<row.length;x++)if(row[x]==='x')c.fillRect(P.x-16.5+x*s,P.y-12+y*s,s,s);});
    pips(c,P,16,m,col);c.restore();
    return P;
  }
  function meteor(c,m,ct,now){
    if(m.k==='u')return ufo(c,m,ct,now);
    if(m.k==='a')return alien(c,m,ct,now);
    const P=R.mPos(m,ct),K=C.KIND[m.k],r=K.r,raging=m.k==='r'&&m.rt&&ct>=m.rt,col=raging?'#ff4040':COL[m.k],rot=m.s*TAU+ct/1000*SPIN[m.k]*(raging?3:1),sh=shapeOf(m);
    const pic=art(m.k);
    if(m.k==='d'&&pic){c.drawImage(pic,P.x-8,P.y-12,16,24);return P;}
    if(m.k==='d'){c.save();c.globalCompositeOperation='lighter';   // an alien's bomb: a red diamond falling
      glow(c,()=>{c.beginPath();c.moveTo(P.x,P.y-10);c.lineTo(P.x+7,P.y);c.lineTo(P.x,P.y+10);c.lineTo(P.x-7,P.y);c.closePath();c.stroke();},col,2);
      c.globalAlpha=0.5;c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(P.x,P.y-12);c.lineTo(P.x,P.y-34);c.stroke();c.restore();return P;}
    // trail (a rage meteor's is long and bright)
    const Q=R.mPos(m,ct-(raging?120:220));c.save();c.globalCompositeOperation='lighter';
    const tr=c.createLinearGradient(Q.x,Q.y,P.x,P.y);tr.addColorStop(0,'rgba(0,0,0,0)');tr.addColorStop(1,col);
    c.strokeStyle=tr;c.globalAlpha=raging?0.85:0.5;c.lineWidth=r*(raging?1.3:0.9);c.lineCap='round';c.beginPath();c.moveTo(Q.x+(Q.x-P.x)*(raging?3:1.5),Q.y+(Q.y-P.y)*(raging?3:1.5));c.lineTo(P.x,P.y);c.stroke();c.restore();
    const path=()=>{c.beginPath();sh.forEach(([a,d],i)=>{const x=P.x+Math.cos(a+rot)*r*d,y=P.y+Math.sin(a+rot)*r*d;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();};
    if(pic){   // Codex's picture: turning; a raging one still glows red
      if(raging){const g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,r*1.7);g.addColorStop(0,`rgba(255,60,60,${0.5+0.3*Math.sin(now/60)})`);g.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,r*1.7,0,TAU);c.fill();}
      c.save();c.translate(P.x,P.y);c.rotate(rot);c.drawImage(pic,-r*1.3,-r*1.3,r*2.6,r*2.6);c.restore();c.save();}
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
  function bullet(c,b,ct,col){
    const end=b.te||b.t0+C.SHOT.LIFE;if(ct<b.t0||ct>end)return;
    const P=R.bPos(b,ct),Q=R.bPos(b,Math.max(b.t0,ct-34));
    const seg=()=>{c.beginPath();c.moveTo(Q.x,Q.y);c.lineTo(P.x,P.y);c.stroke();};
    c.lineCap='round';glow(c,seg,col,2.6);
  }
  function effect(c,f,ct,now){
    const age=ct-f.at;if(age<0)return 0;let shake=0;
    const burst=(n,len,col,life,w=2)=>{const k=age/life;if(k>=1)return;c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=1-k;
      for(let i=0;i<n;i++){const a=i*TAU/n+f.id,d1=len*k,d2=len*(k+0.25);c.beginPath();c.moveTo(f.x+Math.cos(a)*d1,f.y+Math.sin(a)*d1);c.lineTo(f.x+Math.cos(a)*d2,f.y+Math.sin(a)*d2);c.stroke();}c.globalAlpha=1;};
    const wave=(rad,col,life,w=3)=>{const k=age/life;if(k>=1)return;c.strokeStyle=col;c.lineWidth=w*(1-k)+0.5;c.globalAlpha=1-k;c.beginPath();c.arc(f.x,f.y,rad*k,0,TAU);c.stroke();c.globalAlpha=1;};
    if(f.k==='hit'){burst(6,18,COL[f.w]||'#fff',260);}
    else if(f.k==='boom'){const big={b:5,l:2.2,u:1.8,m:1.5,p:1.3,a:1.2}[f.w]||1,col=COL[f.w]||'#fff';
      if(age<120){c.globalAlpha=(1-age/120)*0.8;c.fillStyle='#fff';c.beginPath();c.arc(f.x,f.y,22*big,0,TAU);c.fill();c.globalAlpha=1;}
      burst(10+Math.round(big*4),60*big,col,700*Math.min(2,big));wave(55*big,col,600*Math.min(2,big));
      if(f.w==='b'||f.w==='l')shake=Math.max(0,(1-age/700))*(f.w==='b'?16:6);}
    else if(f.k==='ring'){const dmg=Number(f.w)||0;wave(70,'#ff3d5a',700,4);burst(12,50,'#ff8a3d',600);
      if(age<1000)text(c,`-${dmg}`,f.x,f.y-50-age/25,{size:26,color:'#ff3d5a',alpha:1-age/1000});
      shake=Math.max(0,(1-age/450))*(dmg>=20?12:dmg>=10?7:4);}
    else if(f.k==='laser'){const tx=Number(f.w)||f.x,ty=R.ringY(tx),k=age/420;if(k<1){const beam=()=>{c.beginPath();c.moveTo(f.x,f.y+8);c.lineTo(tx,ty);c.stroke();};
        c.globalAlpha=1-k;glow(c,beam,'#ff3d5a',6*(1-k)+1);c.strokeStyle='#fff';c.lineWidth=2;c.globalAlpha=(1-k)*0.9;beam();c.globalAlpha=1;}
      const g2={...f,x:tx,y:ty};effect(c,{...g2,k:'spark'},ct,now);}
    else if(f.k==='spark'){burst(10,40,'#ff8a3d',500);}
    else if(f.k==='blast'){const k=age/700;if(k<1){c.fillStyle=`rgba(255,212,0,${0.35*(1-k)})`;c.beginPath();c.arc(f.x,f.y,C.BLAST.R*Math.min(1,k*2.5),0,TAU);c.fill();}
      wave(C.BLAST.R,'#ffd400',700,5);burst(18,C.BLAST.R*0.9,'#ff8a3d',650,3);if(age<1100)text(c,'轰！',f.x,f.y-30-age/30,{size:30,color:'#ffd400',alpha:1-age/1100});
      shake=Math.max(0,(1-age/600))*9;}
    else if(f.k==='rage'){wave(46,'#ff4040',500,3);}
    else if(f.k==='gold'){wave(180,'#ffe53d',1100,4);if(age<1500)text(c,'全员 +2 发',f.x,f.y-40-age/30,{size:28,color:'#ffe53d',alpha:1-age/1500});}
    else if(f.k==='away'){if(age<700)text(c,'飞走了',f.x,f.y-30-age/20,{size:18,color:'#ffe53d',alpha:1-age/700});}
    return shake;
  }

  /* view: {ct, hull, st (stage), ms, bs, ps (players in joining order), fx}
     opts: {top, padL, padR, me (my id), aim (my aim angle while aiming), mine (my bullets not yet confirmed)} */
  function render(ctx,cw,ch,dpr,V,now,o={}){
    const {k,ox,oy}=viewport(cw,ch,o),scale=k*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#17205c';ctx.fillRect(0,0,cw,ch);
    if(!bg||Math.abs(bgScale-scale)>0.01||bgRev!==artRev){bg=scenery(scale);bgScale=scale;bgRev=artRev;}
    // the base being hit, big meteors breaking and bomb blasts shake the picture for a moment
    let shake=0;for(const f of V.fx){const age=V.ct-f.at;if(age<0)continue;
      if(f.k==='ring'&&age<450)shake=Math.max(shake,(1-age/450)*(Number(f.w)>=20?12:Number(f.w)>=10?7:4));
      if(f.k==='boom'&&age<700&&(f.w==='b'||f.w==='l'))shake=Math.max(shake,(1-age/700)*(f.w==='b'?16:6));
      if(f.k==='blast'&&age<600)shake=Math.max(shake,(1-age/600)*9);}
    const draw=sx=>{
      ctx.setTransform(scale,0,0,scale,ox*dpr+sx.x*scale,oy*dpr+sx.y*scale);
      ctx.drawImage(bg,0,0,W,H);
      const flash=V.fx.some(f=>f.k==='ring'&&V.ct-f.at<140);
      ring(ctx,V.hull,flash,now);
      for(const m of V.ms)if(V.ct>=m.t0)meteor(ctx,m,V.ct,now);
      const n=V.ps.length,col=new Map(),spacing=n>1?900/(n-1):200;
      V.ps.forEach((p,i)=>{const T=R.turretAt(i,n),c=C.COLORS[p.col]||'#fff',me=p.id===o.me;col.set(p.id,c);
        turret(ctx,T,c,me&&o.aim!=null?o.aim:p.aim??-Math.PI/2,me,p.away,now);
        if(me||n<=24||i%2===0)label(ctx,p.name,T.x,T.y+(me?30:24),c,Math.max(34,Math.min(110,spacing*(n>24?2:1)-6)),me);});
      // my aim line
      if(o.aim!=null&&o.me&&col.has(o.me)){const i=V.ps.findIndex(p=>p.id===o.me),T=R.turretAt(i,n),c=col.get(o.me);
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=c;ctx.globalAlpha=0.55;ctx.lineWidth=2;ctx.setLineDash([10,9]);ctx.lineDashOffset=-now/30;
        ctx.beginPath();ctx.moveTo(T.x+Math.cos(o.aim)*24,T.y+Math.sin(o.aim)*24);ctx.lineTo(T.x+Math.cos(o.aim)*900,T.y+Math.sin(o.aim)*900);ctx.stroke();ctx.restore();}
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(const b of V.bs)bullet(ctx,b,V.ct,col.get(b.by)||'#fff');
      for(const b of o.mine||[])bullet(ctx,b,V.ct,col.get(o.me)||'#fff');
      for(const f of V.fx)effect(ctx,f,V.ct,now);
      ctx.restore();
    };
    draw(shake?{x:Math.sin(now/23)*shake,y:Math.cos(now/29)*shake}:{x:0,y:0});
    // the warning before the Meteor King: the edges glow red
    if(V.st==='warn'){const p=0.5+0.5*Math.sin(now/120);ctx.setTransform(dpr,0,0,dpr,0,0);
      const g=ctx.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*0.3,cw/2,ch/2,Math.max(cw,ch)*0.7);g.addColorStop(0,'rgba(255,0,40,0)');g.addColorStop(1,`rgba(255,0,40,${0.25+p*0.25})`);
      ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch);}
    ctx.setTransform(1,0,0,1,0,0);
  }
  root.RescueStage={render,viewport,COL};
})(globalThis);
