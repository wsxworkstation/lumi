/* 地板是岩浆 — the picture, shared by the big screen (host.js) and the phones (player.js). All drawn by the program:
   a volcano's floor of dark stone tiles with lava cracks, a lava moat round it. When the music stops the cracks glow
   brighter and brighter, then the lava covers the floor; the safe tiles are stone slabs that rise out of it, glowing.
   window.LavaStage.render(ctx, cw, ch, dpr, V, now, opts) · .viewport(cw, ch, opts) · .ITEMS
   V: {ct, r (the round), tiles, ps, items, traps, fx}; opts: {top, padR, me, host}. */
(()=>{
  'use strict';
  const root=window,G=window.LavaGame,C=G.C,W=C.W,H=C.H;
  const FONT='"Noto Sans SC",system-ui,sans-serif';
  const X0=C.OX,Y0=C.OY,FW=C.COLS*C.TW,FH=C.ROWS*C.TH;
  const ITEMS={banana:{ico:'🍌',name:'香蕉皮',tip:'丢在脚下，别人踩到滑倒',col:'#ffd23f'},boots:{ico:'👟',name:'加速鞋',tip:'5 秒跑得超快',col:'#3dd6ff'},glove:{ico:'🥊',name:'拳头手套',tip:'把前面的人打飞',col:'#ff5c7a'}};
  const TWISTS={fake:'有假格子！会熄灭',swap:'格子会换位置！',run:'有一块会跑的格子！',gold:'黄金格子 +3！'};
  function viewport(cw,ch,o={}){
    const top=o.top||0,r=o.padR||0,aw=cw-r,ah=ch-top,k=Math.min(aw/W,ah/H);
    return {k,ox:(aw-W*k)/2,oy:top+(ah-H*k)/2};
  }

  /* ── Cached layers (drawn once for each size): the lava texture, the stone floor, its cracks lit up ── */
  /* Codex's pictures (img/): the volcano round the floor and ten animals (five poses each: stand, run ×2, trip, stone).
     Until one has loaded (or if it never does) the program's own drawing stands in. */
  const pic=src=>{const i=new Image();i.src=`./img/${src}`;return i;},okPic=i=>!!i&&i.complete&&i.naturalWidth>0;
  const BG=pic('bg.webp'),ANIMALS=Array.from({length:C.ANIMALS},(_,i)=>pic(`animal-${i}.webp`));
  const FEET=121/128;
  const face=av=>`background-image:url(./img/animal-${av||0}.webp)`;   // the standing pose, for the HTML screens
  let cache={s:0};
  function layer(s,draw){const c=document.createElement('canvas');c.width=Math.ceil(W*s);c.height=Math.ceil(H*s);const x=c.getContext('2d');x.scale(s,s);draw(x);return c;}
  function build(s){
    cache.bg=okPic(BG);
    const R=(a=>()=>{a=(a*16807)%2147483647;return a/2147483647;})(777);
    const lava=layer(s,x=>{const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#ff5a00');g.addColorStop(0.5,'#ff3d00');g.addColorStop(1,'#e02000');x.fillStyle=g;x.fillRect(0,0,W,H);
      for(let i=0;i<140;i++){const px=R()*W,py=R()*H,r=14+R()*46,gr=x.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,R()<0.5?'rgba(255,230,90,.85)':'rgba(255,160,30,.7)');gr.addColorStop(1,'rgba(255,120,0,0)');x.fillStyle=gr;x.beginPath();x.arc(px,py,r,0,7);x.fill();}
      for(let i=0;i<60;i++){x.fillStyle='rgba(90,10,0,.35)';x.beginPath();x.ellipse(R()*W,R()*H,6+R()*24,4+R()*12,R()*3,0,7);x.fill();}});
    const crackPaths=[];for(let c=0;c<C.COLS;c++)for(let r=0;r<C.ROWS;r++){const x0=X0+c*C.TW,y0=Y0+r*C.TH;const lines=[];
      for(let k=0;k<3;k++){let x=x0+10+R()*(C.TW-20),y=y0+10+R()*(C.TH-20);const pts=[[x,y]];for(let j=0;j<4;j++){x+=(R()-0.5)*40;y+=(R()-0.5)*34;pts.push([G.clamp(x,x0+6,x0+C.TW-6),G.clamp(y,y0+6,y0+C.TH-6)]);}lines.push(pts);}crackPaths.push(lines);}
    const cracks=(x,col,w)=>{x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.lineJoin='round';for(const lines of crackPaths)for(const pts of lines){x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke();}};
    const floor=layer(s,x=>{
      // the volcano's rim round the floor (dark rock), leaving the moat to the lava drawn under it
      if(!cache.bg){x.fillStyle='#2a1712';x.fillRect(0,0,W,H);
      x.clearRect(X0-22,Y0-20,FW+44,FH+40);
      for(let i=0;i<90;i++){const e=R()*4|0,px=e<2?R()*W:e===2?R()*30:W-R()*30,py=e===0?R()*24:e===1?H-R()*22:R()*H;x.fillStyle=R()<0.5?'#3b211a':'#1c0f0c';x.beginPath();x.arc(px,py,6+R()*18,0,7);x.fill();}}
      // the gaps between tiles: lava shows through, dim
      x.fillStyle='rgba(60,10,0,.9)';for(let c=0;c<=C.COLS;c++)x.fillRect(X0+c*C.TW-3,Y0,6,FH);for(let r=0;r<=C.ROWS;r++)x.fillRect(X0,Y0+r*C.TH-3,FW,6);
      for(let c=0;c<C.COLS;c++)for(let r=0;r<C.ROWS;r++){const tx=X0+c*C.TW,ty=Y0+r*C.TH,v=R()*14;
        const g=x.createLinearGradient(tx,ty,tx+C.TW,ty+C.TH);g.addColorStop(0,`rgb(${70+v},${62+v},${70+v})`);g.addColorStop(1,`rgb(${44+v},${38+v},${46+v})`);
        x.fillStyle=g;x.beginPath();x.roundRect(tx+3,ty+3,C.TW-6,C.TH-6,10);x.fill();
        x.strokeStyle='rgba(255,255,255,.1)';x.lineWidth=2;x.beginPath();x.moveTo(tx+8,ty+C.TH-8);x.lineTo(tx+8,ty+8);x.lineTo(tx+C.TW-8,ty+8);x.stroke();
        for(let k=0;k<4;k++){x.fillStyle='rgba(0,0,0,.18)';x.beginPath();x.arc(tx+12+R()*(C.TW-24),ty+12+R()*(C.TH-24),2+R()*5,0,7);x.fill();}}
      cracks(x,'rgba(20,6,4,.75)',4);cracks(x,'rgba(255,90,20,.35)',1.4);});
    const glow=layer(s,x=>{x.shadowColor='#ff7a1a';x.shadowBlur=10;cracks(x,'#ffb02e',3.2);x.shadowBlur=0;cracks(x,'#fff0a0',1.2);
      x.fillStyle='rgba(255,120,20,.9)';for(let c=0;c<=C.COLS;c++)x.fillRect(X0+c*C.TW-2,Y0,4,FH);for(let r=0;r<=C.ROWS;r++)x.fillRect(X0,Y0+r*C.TH-2,FW,4);});
    cache={s,lava,floor,glow,bg:okPic(BG)};
  }

  /* ── Explorers ── */
  const facing=new Map();
  function animal(x,p,t,me,now){
    const kb=G.kbPos(p.kb,t),px=kb?kb.x:p.x,gy=(kb?kb.y:p.y)+12,py=gy-(kb?kb.h:0),z=me?76:66,col=C.COLORS[p.col]||'#fff',im=ANIMALS[p.av||0];
    const go=!!(p.dx||p.dy)&&!p.out,pose=p.out===1?4:(p.stun||0)>t||kb?3:go?1+Math.floor(now/140+(p.seq||0)*0.37)%2:0;
    if(Math.abs(p.fx||0)>0.3)facing.set(p.id,p.fx<0?-1:1);const d=pose===1||pose===2?facing.get(p.id)||1:1;
    // whose it is: a ring in their colour on the floor
    x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(px,gy-2,z*0.4,z*0.16,0,0,7);x.fill();
    x.strokeStyle=col;x.lineWidth=me?5:4;x.stroke();
    if(me){x.strokeStyle='#fff';x.lineWidth=3;x.globalAlpha=0.55+0.45*Math.sin(t/180);x.beginPath();x.ellipse(px,gy-2,z*0.5,z*0.22,0,0,7);x.stroke();x.globalAlpha=1;}
    if((p.boost||0)>t){x.strokeStyle='rgba(61,214,255,.8)';x.lineWidth=3;for(let i=0;i<3;i++){x.beginPath();x.moveTo(px-d*(z*0.5+i*7),py-14-i*10);x.lineTo(px-d*(z*0.5+12+i*7),py-14-i*10);x.stroke();}}
    x.save();x.translate(px,py);x.scale(d,1);x.drawImage(im,pose*128,0,128,128,-z/2,-z*FEET,z,z);x.restore();
    if(p.out===1)for(let i=0;i<3;i++){const k=((t/1400+i/3)%1);x.fillStyle=`rgba(150,140,140,${0.5*(1-k)})`;x.beginPath();x.arc(px+Math.sin(k*6+i)*6,py-z*0.85-k*30,4+k*9,0,7);x.fill();}
    else if((p.stun||0)>t)for(let i=0;i<3;i++){const a=t/160+i*2.1;x.fillStyle='#ffe066';x.font=`900 15px ${FONT}`;x.textAlign='center';x.fillText('★',px+Math.cos(a)*z*0.35,py-z*0.85+Math.sin(a)*4);}
    return {x:px,y:py-z*0.46,R:z*0.44};
  }
  function body(x,p,t,me,now){
    if(p.out!==2&&okPic(ANIMALS[p.av||0]))return animal(x,p,t,me,now);
    const kb=G.kbPos(p.kb,t),px=kb?kb.x:p.x,py=kb?kb.y-kb.h:p.y,R=C.R*(me?1.15:1),col=C.COLORS[p.col]||'#fff';
    if(p.out===1){   // burned: a black stone statue, smoking
      x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(p.x,p.y+R*0.8,R,R*0.4,0,0,7);x.fill();
      x.fillStyle='#1d1614';x.strokeStyle=col;x.lineWidth=2.5;x.beginPath();x.arc(p.x,p.y,R,0,7);x.fill();x.stroke();
      x.fillStyle='#ff6a1a';for(let i=0;i<3;i++){const a=t/300+i*2.1;x.fillRect(p.x+Math.cos(a)*R*0.5-1.5,p.y+Math.sin(a)*R*0.4-1.5,3,3);}
      for(let i=0;i<3;i++){const k=((t/1400+i/3)%1);x.fillStyle=`rgba(120,110,110,${0.5*(1-k)})`;x.beginPath();x.arc(p.x+Math.sin(k*6+i)*6,p.y-R-k*30,4+k*9,0,7);x.fill();}
      return {x:p.x,y:p.y,R};
    }
    if(p.out===2)return null;
    x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(px,(kb?kb.y:p.y)+R*0.85,R*0.95,R*0.38,0,0,7);x.fill();
    if((p.boost||0)>t){x.strokeStyle='rgba(61,214,255,.8)';x.lineWidth=3;for(let i=0;i<3;i++){x.beginPath();x.moveTo(px-(p.fx||1)*(R+4+i*7),py-6+i*6);x.lineTo(px-(p.fx||1)*(R+14+i*7),py-6+i*6);x.stroke();}}
    if(me){x.strokeStyle='#fff';x.lineWidth=3;x.globalAlpha=0.55+0.45*Math.sin(t/180);x.beginPath();x.arc(px,py,R+7,0,7);x.stroke();x.globalAlpha=1;}
    const g=x.createRadialGradient(px-R*0.35,py-R*0.4,R*0.1,px,py,R);g.addColorStop(0,'#fff');g.addColorStop(0.25,col);g.addColorStop(1,col);
    x.fillStyle=g;x.strokeStyle='#1b0d0a';x.lineWidth=3;x.beginPath();x.arc(px,py,R,0,7);x.fill();x.stroke();
    // goggles looking where they walk
    const fx=p.fx??1,fy=p.fy??0,ex=px+fx*R*0.3,ey=py+fy*R*0.25-R*0.15;
    x.fillStyle='#1b0d0a';x.beginPath();x.roundRect(ex-R*0.72,ey-R*0.3,R*1.44,R*0.6,R*0.3);x.fill();
    x.fillStyle='#bff6ff';for(const s of [-1,1]){x.beginPath();x.arc(ex+s*R*0.34,ey,R*0.22,0,7);x.fill();}
    x.fillStyle='#1b0d0a';for(const s of [-1,1]){x.beginPath();x.arc(ex+s*R*0.34+fx*2,ey+fy*2,R*0.1,0,7);x.fill();}
    if((p.stun||0)>t){for(let i=0;i<3;i++){const a=t/160+i*2.1;x.fillStyle='#ffe066';x.font=`900 ${R*0.8}px ${FONT}`;x.textAlign='center';x.fillText('★',px+Math.cos(a)*R,py-R-4+Math.sin(a)*4);}}
    return {x:px,y:py,R};
  }

  /* ── The whole picture ── */
  function render(ctx,cw,ch,dpr,V,now,o={}){
    const {k,ox,oy}=viewport(cw,ch,o),s=k*dpr,t=V.ct,L=V.L,r=L?null:V.r,st=G.stage(r,t);
    if(!cache.s||Math.abs(cache.s-s)>0.01||cache.bg!==okPic(BG))build(s);
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#160a08';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
    const X=ox*dpr,Y=oy*dpr,ww=W*s,hh=H*s;
    // the lava (slowly moving) under everything, then the floor
    if(cache.bg){ctx.drawImage(BG,X-300*s,Y-168*s,1800*s,1012*s);ctx.save();ctx.beginPath();ctx.rect(X+(X0-22)*s,Y+(Y0-20)*s,(FW+44)*s,(FH+40)*s);ctx.clip();}
    const sl=(now/60)%40;ctx.drawImage(cache.lava,X-sl*s*0.3,Y,ww,hh);ctx.drawImage(cache.lava,X,Y+Math.sin(now/1300)*4*s,ww,hh);
    if(cache.bg)ctx.restore();
    ctx.drawImage(cache.floor,X,Y,ww,hh);
    // heat: the cracks glow faintly while the music plays, brighter and brighter after it stops
    let heat=0.18+0.12*Math.sin(now/700),flood=0;
    if(st==='grab'){const h=G.clamp((t-r.stop)/Math.max(1,r.t1-r.stop),0,1);heat=0.35+0.65*h;flood=h>0.75?(h-0.75)*0.8:0;}
    else if(st==='lava'){heat=1;flood=Math.min(1,0.2+(t-r.t1)/350);}
    else if(st==='cool'){const c=G.clamp((t-r.t1-C.LAVA)/C.COOL,0,1);heat=1-c*0.8;flood=1-c;}
    ctx.globalAlpha=G.clamp(heat,0,1);ctx.drawImage(cache.glow,X,Y,ww,hh);ctx.globalAlpha=1;
    if(flood>0){ctx.save();ctx.beginPath();ctx.rect(X+(X0-12)*s,Y+(Y0-12)*s,(FW+24)*s,(FH+24)*s);ctx.clip();ctx.globalAlpha=flood;
      ctx.drawImage(cache.lava,X+Math.sin(now/500)*6*s,Y+Math.cos(now/650)*5*s,ww,hh);ctx.restore();ctx.globalAlpha=1;}
    ctx.setTransform(s,0,0,s,X,Y);
    if(L)root.LavaLed.draw(ctx,s,{...V,k},now,o);   // 闯关: the floor of lights
    // the safe tiles: stone slabs out of the lava, glowing (gold: +3), with how many fit
    const tiles=(V.tiles||[]).filter(T=>t>=T.on-10&&(!T.off||t<T.off+250)&&(st==='grab'||st==='lava'||st==='cool'&&t<r.t1+C.LAVA+300));
    for(const T of tiles){
      const m=G.tileAt(T,t),fade=T.off?G.clamp((T.off-t)/250,0,1):1,born=G.clamp((t-T.on)/200,0,1),dying=T.off&&T.off-t<700;
      let a=fade*born;if(dying&&T.off>t)a*=0.35+0.65*(Math.sin(now/45)>0?1:0);
      const w=C.TW-6,h=C.TH-6,full=T.who.length>=T.cap,col=T.gold?'#ffd23f':full?'#ff3d5a':'#5effe0',pulse=0.6+0.4*Math.sin(now/160);
      ctx.globalAlpha=a;ctx.save();ctx.translate(m.x,m.y);
      ctx.shadowColor=col;ctx.shadowBlur=26*pulse;ctx.fillStyle=T.gold?'#8a6a12':'#5d6270';ctx.beginPath();ctx.roundRect(-w/2,-h/2+4,w,h,12);ctx.fill();ctx.shadowBlur=0;
      const g=ctx.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,T.gold?'#fff3b0':'#e9fffb');g.addColorStop(1,T.gold?'#ffc83d':'#8ff3e0');
      ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h-6,12);ctx.fill();
      ctx.strokeStyle=col;ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(-w/2+2,-h/2+2,w-4,h-10,10);ctx.stroke();
      if(T.run){ctx.fillStyle='rgba(20,40,60,.35)';const d=T.run[1]>T.run[0]?1:-1;for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(i*24+d*10,-4);ctx.lineTo(i*24-d*4,-14);ctx.lineTo(i*24-d*4,6);ctx.fill();}}
      ctx.font=`900 ${T.gold?22:20}px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=T.gold?'#6b4300':full?'#c21d47':'#0b5c50';
      ctx.fillText(T.gold?(full?'满':'+3'):full?'满':`${T.who.length}/${T.cap}`,0,h/2-22);
      ctx.restore();ctx.globalAlpha=1;
    }
    // items and banana skins on the floor
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(const b of V.traps||[]){ctx.font=`28px ${FONT}`;if(!root.LavaLed.im(ctx,'item-banana',b.x,b.y,0.8))ctx.fillText('🍌',b.x,b.y);}
    for(const it of V.items||[]){const bob=Math.sin(now/260+it.id)*4,I=ITEMS[it.k];
      ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(it.x,it.y+16,14,5,0,0,7);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.9)';ctx.strokeStyle=I.col;ctx.lineWidth=4;ctx.beginPath();ctx.arc(it.x,it.y+bob,19,0,7);ctx.fill();ctx.stroke();
      ctx.font=`24px ${FONT}`;if(!root.LavaLed.im(ctx,'item-'+it.k,it.x,it.y+bob,0.66))ctx.fillText(I.ico,it.x,it.y+bob+1);}
    // everyone (standing ones behind the ones in front)
    const ps=(V.ps||[]).filter(p=>!p.away||p.bot).slice().sort((a,b)=>a.y-b.y),spots=[];
    for(const p of ps){const at=body(ctx,p,t,p.id===o.me,now);if(at)spots.push([p,at]);}
    if(L)root.LavaLed.over(ctx,s,{...V,k},now,spots,o);
    // effects
    for(const f of V.fx||[]){const e=(t-f.at)/1000;if(e<0||e>1.6)continue;
      if(f.k==='burn'){ctx.globalAlpha=1-e/1.6;for(let i=0;i<8;i++){const a=i/8*6.28,d=10+e*50;ctx.fillStyle=i%2?'#ffb02e':'#ff3d00';ctx.beginPath();ctx.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d-e*30,7*(1-e/1.6)+2,0,7);ctx.fill();}
        ctx.font=`900 26px ${FONT}`;ctx.fillStyle='#ff3d5a';ctx.strokeStyle='#2a0a06';ctx.lineWidth=5;if(f.w){ctx.strokeText(`-${f.w}`,f.x,f.y-30-e*40);ctx.fillText(`-${f.w}`,f.x,f.y-30-e*40);}ctx.globalAlpha=1;}
      else if(f.k==='safe'){ctx.globalAlpha=1-e/1.6;ctx.font=`900 26px ${FONT}`;ctx.fillStyle=Number(f.w)>=3?'#ffd23f':'#5effe0';ctx.strokeStyle='#08302a';ctx.lineWidth=5;
        ctx.strokeText(`+${f.w}`,f.x,f.y-30-e*40);ctx.fillText(`+${f.w}`,f.x,f.y-30-e*40);ctx.globalAlpha=1;}
      else if(f.k==='claim'&&e<0.5){ctx.strokeStyle=`rgba(94,255,224,${1-e*2})`;ctx.lineWidth=4;ctx.beginPath();ctx.arc(f.x,f.y,C.R+e*60,0,7);ctx.stroke();}
      else if(f.k==='knock'&&e<0.7){ctx.globalAlpha=1-e/0.7;ctx.font=`900 ${24+e*20}px ${FONT}`;ctx.fillStyle='#fff';ctx.strokeStyle='#ff3d5a';ctx.lineWidth=5;ctx.strokeText('砰!',f.x,f.y-26);ctx.fillText('砰!',f.x,f.y-26);ctx.globalAlpha=1;}
      else if(f.k==='slip'&&e<1){ctx.globalAlpha=1-e;ctx.font=`900 22px ${FONT}`;ctx.fillStyle='#ffd23f';ctx.strokeStyle='#3a2000';ctx.lineWidth=4;ctx.strokeText('滑倒!',f.x,f.y-28);ctx.fillText('滑倒!',f.x,f.y-28);ctx.globalAlpha=1;}
      else if(f.k==='heart'){ctx.globalAlpha=1-e/1.6;ctx.font=`900 26px ${FONT}`;ctx.fillStyle='#ff5c7a';ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.strokeText('+1 ❤',f.x,f.y-30-e*50);ctx.fillText('+1 ❤',f.x,f.y-30-e*50);ctx.globalAlpha=1;}
      else if(f.k==='stone'){ctx.globalAlpha=1-e/1.6;ctx.strokeStyle='#8fe6ff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(f.x,f.y,20+e*50,0,7);ctx.stroke();ctx.font=`900 24px ${FONT}`;ctx.fillStyle='#bff0ff';ctx.strokeStyle='#0a2a40';ctx.strokeText('+石头',f.x,f.y-24-e*30);ctx.fillText('+石头',f.x,f.y-24-e*30);ctx.globalAlpha=1;}
      else if((f.k==='back'||f.k==='revive')&&e<1){ctx.strokeStyle=`rgba(125,255,107,${1-e})`;ctx.lineWidth=4;ctx.beginPath();ctx.arc(f.x,f.y,C.R+e*40,0,7);ctx.stroke();}
      else if(f.k==='drop'&&e<0.8){ctx.globalAlpha=1-e/0.8;ctx.font=`900 20px ${FONT}`;ctx.fillStyle='#fff';ctx.strokeStyle='#5a1020';ctx.lineWidth=4;ctx.strokeText('假的!',f.x,f.y-30);ctx.fillText('假的!',f.x,f.y-30);ctx.globalAlpha=1;}}
    // names (and the item someone holds) in screen pixels, so they stay readable on a small phone
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const fs=Math.max(11,Math.min(15,k*16));ctx.font=`800 ${fs}px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    for(const [p,at] of spots){const sx=ox+at.x*k,sy=oy+(at.y-at.R)*k-fs*0.8;
      ctx.strokeStyle='rgba(20,8,6,.85)';ctx.lineWidth=3.5;ctx.strokeText(p.name,sx,sy);ctx.fillStyle=p.id===o.me?'#fff':C.COLORS[p.col]||'#fff';ctx.fillText(p.name,sx,sy);
      if(p.item&&!p.out){ctx.font=`${fs+3}px ${FONT}`;const ix=sx+ctx.measureText(p.name).width/2+fs*0.6+6;if(!ITEMS[p.item]||!root.LavaLed.im(ctx,'item-'+p.item,ix,sy,(fs+6)/48))ctx.fillText(ITEMS[p.item]?.ico||'',ix,sy);ctx.font=`800 ${fs}px ${FONT}`;}
      if(p.out===1){ctx.font=`900 ${fs+2}px ${FONT}`;ctx.fillStyle='#ffe066';ctx.strokeText('答题复活',sx,sy-fs*1.2);ctx.fillText('答题复活',sx,sy-fs*1.2);ctx.font=`800 ${fs}px ${FONT}`;}}
    // a red pulse round the edges while the lava comes
    if(st==='grab'){const h=G.clamp((t-r.stop)/Math.max(1,r.t1-r.stop),0,1),a=(0.25+0.35*h)*(0.6+0.4*Math.sin(now/(140-h*60)));
      const gr=ctx.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*0.35,cw/2,ch/2,Math.max(cw,ch)*0.7);gr.addColorStop(0,'rgba(255,40,0,0)');gr.addColorStop(1,`rgba(255,40,0,${a})`);
      ctx.fillStyle=gr;ctx.fillRect(0,0,cw-(o.padR||0),ch);}
  }
  window.LavaStage={render,viewport,ITEMS,TWISTS,face,stars:n=>`<span class="stars3">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}">★</i>`).join('')}</span>`};
})();
