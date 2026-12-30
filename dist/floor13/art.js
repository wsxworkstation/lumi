/* 第 13 楼: every picture is drawn here (old rag dolls, button eyes, a shut toy store). No blood: broken toys show cotton
   and thread. A doll is drawn standing on 0,0 with height 1; a head is drawn around 0,0 with radius 1. */
(() => {
  'use strict';
  const TAU=Math.PI*2,INK='#1d1412';
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
  const rnd=Floor13.rng;
  /* ---------- cloth ---------- */
  let weave=null;
  function weaveTex(){
    if(weave)return weave;const c=mk(128,128),g=c.getContext('2d'),R=rnd(7);
    for(let y=0;y<128;y+=2)for(let x=0;x<128;x+=2){const up=((x+y)/2)%2<1,v=R()*0.35;g.fillStyle=up?`rgba(255,240,215,${0.12+v*0.6})`:`rgba(20,8,4,${0.16+v})`;g.fillRect(x,y,2,2);}
    for(let i=0;i<26;i++){g.strokeStyle=`rgba(30,14,8,${R()*0.3})`;g.beginPath();const x=R()*128,y=R()*128;g.moveTo(x,y);g.lineTo(x+R()*20-10,y+R()*20-10);g.stroke();}
    return weave=c;
  }
  const shape=f=>{const p=new Path2D();f(p);return p;};
  const oval=(x,y,rx,ry=rx,a=0)=>shape(p=>p.ellipse(x,y,rx,ry,a,0,TAU));
  const poly=(...pts)=>shape(p=>{pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();});
  function cloth(g,path,col,{x=0,y=0,r=1,tex=0.45,line=0.05,dirt=0}={}){   // x,y,r: where the light falls, how big the piece is
    g.fillStyle=col;g.fill(path);g.save();g.clip(path);
    const pt=g.createPattern(weaveTex(),'repeat');pt.setTransform(new DOMMatrix().scale(r*0.013));
    g.globalAlpha=tex;g.fillStyle=pt;g.fillRect(x-r*3,y-r*3,r*6,r*6);g.globalAlpha=1;
    const l=g.createRadialGradient(x-r*0.35,y-r*0.45,r*0.1,x,y,r*1.35);l.addColorStop(0,'rgba(255,238,205,.32)');l.addColorStop(0.45,'rgba(255,238,205,0)');l.addColorStop(1,'rgba(14,5,12,.62)');
    g.fillStyle=l;g.fillRect(x-r*3,y-r*3,r*6,r*6);
    if(dirt){const R=rnd(dirt);for(let i=0;i<5;i++){const a=x+(R()-.5)*r*1.6,b=y+(R()-.5)*r*1.6,q=r*(0.15+R()*0.3),d=g.createRadialGradient(a,b,0,a,b,q);d.addColorStop(0,'rgba(22,12,6,.5)');d.addColorStop(1,'rgba(22,12,6,0)');g.fillStyle=d;g.fillRect(a-q,b-q,q*2,q*2);}}
    g.restore();g.strokeStyle=INK;g.lineWidth=r*line;g.lineJoin='round';g.stroke(path);
  }
  function limb(g,pts,w,col,o={}){   // a stuffed tube along points
    const line=(lw,c)=>{g.strokeStyle=c;g.lineWidth=lw;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();};
    line(w*1.16,INK);line(w,col);g.save();g.translate(-w*0.16,-w*0.12);line(w*0.34,'rgba(255,238,205,.17)');g.restore();
    if(o.rings)for(let i=1;i<pts.length;i++)for(let j=1;j<4;j++){const a=pts[i-1],b=pts[i],x=a[0]+(b[0]-a[0])*j/4,y=a[1]+(b[1]-a[1])*j/4,n=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2;g.strokeStyle='rgba(20,10,8,.55)';g.lineWidth=w*0.08;g.beginPath();g.moveTo(x-Math.cos(n)*w*0.45,y-Math.sin(n)*w*0.45);g.lineTo(x+Math.cos(n)*w*0.45,y+Math.sin(n)*w*0.45);g.stroke();}
  }
  function seam(g,x0,y0,x1,y1,s,col='#2a1a14',bow=0){   // a line of thread with cross stitches
    const n=Math.max(2,Math.round(Math.hypot(x1-x0,y1-y0)/(s*1.5))),a=Math.atan2(y1-y0,x1-x0)+Math.PI/2,at=t=>[x0+(x1-x0)*t+Math.cos(a)*bow*4*t*(1-t),y0+(y1-y0)*t+Math.sin(a)*bow*4*t*(1-t)];
    g.strokeStyle=col;g.lineCap='round';g.lineWidth=s*0.24;g.beginPath();for(let i=0;i<=16;i++){const[x,y]=at(i/16);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
    g.beginPath();for(let i=0;i<=n;i++){const[x,y]=at(i/n);g.moveTo(x-Math.cos(a+.25)*s*0.6,y-Math.sin(a+.25)*s*0.6);g.lineTo(x+Math.cos(a+.25)*s*0.6,y+Math.sin(a+.25)*s*0.6);}g.stroke();
  }
  function button(g,x,y,r,col='#17120f',o={}){
    if(o.hang){g.strokeStyle='#d8c7a4';g.lineWidth=r*0.12;for(const k of [-.25,.05,.3]){g.beginPath();g.moveTo(x+k*r,y);g.quadraticCurveTo(x+k*r*3,y+o.hang*0.5,x+k*r,y+o.hang);g.stroke();}y+=o.hang;}
    g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x+r*0.1,y+r*0.16,r*1.06,0,TAU);g.fill();
    const c=g.createRadialGradient(x-r*0.4,y-r*0.45,r*0.05,x,y,r);c.addColorStop(0,'#fff');c.addColorStop(0.16,col);c.addColorStop(1,col);
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=r*0.1;g.stroke();
    g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=r*0.09;g.beginPath();g.arc(x,y,r*0.72,0,TAU);g.stroke();
    if(!o.plain){g.strokeStyle=o.thread||'#e6d6b0';g.lineWidth=r*0.17;g.lineCap='round';const q=r*0.24;g.beginPath();g.moveTo(x-q,y-q);g.lineTo(x+q,y+q);g.moveTo(x+q,y-q);g.lineTo(x-q,y+q);g.stroke();}
    if(o.glow){const l=g.createRadialGradient(x,y,0,x,y,r*2.6);l.addColorStop(0,o.glow);l.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalCompositeOperation='lighter';g.fillStyle=l;g.fillRect(x-r*3,y-r*3,r*6,r*6);g.restore();}
  }
  function cotton(g,x,y,r,n=7,seed=3){const R=rnd(seed);for(let i=0;i<n;i++){const a=R()*TAU,d=R()*r*0.7,q=r*(0.35+R()*0.3),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,c=g.createRadialGradient(px-q*.3,py-q*.3,0,px,py,q);c.addColorStop(0,'#fffaf0');c.addColorStop(1,'#c9bda6');g.fillStyle=c;g.beginPath();g.arc(px,py,q,0,TAU);g.fill();}}
  function patch(g,x,y,w,h,a,col){g.save();g.translate(x,y);g.rotate(a);const p=shape(q=>q.rect(-w/2,-h/2,w,h));cloth(g,p,col,{r:Math.max(w,h)*0.7});const s=w*0.16;g.strokeStyle='#e6d6b0';g.lineWidth=w*0.05;g.lineCap='round';g.beginPath();for(let i=0;i<4;i++){const t=(i+.5)/4;for(const q of [-1,1]){g.moveTo(-w/2+t*w,q*h/2-s/2);g.lineTo(-w/2+t*w,q*h/2+s/2);g.moveTo(q*w/2-s/2,-h/2+t*h);g.lineTo(q*w/2+s/2,-h/2+t*h);}}g.stroke();g.restore();}
  function grin(g,y,w,h,teeth=9){   // too wide, with felt teeth
    const p=shape(q=>{q.moveTo(-w,y-h*0.35);q.quadraticCurveTo(0,y+h*0.35,w,y-h*0.35);q.quadraticCurveTo(w*0.55,y+h*1.25,0,y+h*1.25);q.quadraticCurveTo(-w*0.55,y+h*1.25,-w,y-h*0.35);});
    g.fillStyle='#12060a';g.fill(p);g.save();g.clip(p);g.fillStyle='#e9dfc6';
    for(let i=0;i<teeth;i++){const x=-w+(i+.5)*2*w/teeth,t=(x/w),top=y-h*0.35+h*0.35*(1-t*t),q=w/teeth,bot=y+h*1.25-h*1.5*t*t*0.7;
      g.beginPath();g.moveTo(x-q,top-h*0.1);g.lineTo(x+q,top-h*0.1);g.lineTo(x+q*0.1,top+h*0.5);g.fill();g.beginPath();g.moveTo(x-q,bot+h*0.1);g.lineTo(x+q,bot+h*0.1);g.lineTo(x,bot-h*0.38);g.fill();}
    g.restore();g.strokeStyle=INK;g.lineWidth=w*0.05;g.stroke(p);
    seam(g,-w,y-h*0.35,-w*1.18,y-h*0.75,w*0.1);seam(g,w,y-h*0.35,w*1.18,y-h*0.75,w*0.1);
  }
  const smile=(g,y,w,b,col='#5a2c2a')=>{g.strokeStyle=col;g.lineWidth=0.06;g.lineCap='round';g.beginPath();g.moveTo(-w,y);g.quadraticCurveTo(0,y+b,w,y);g.stroke();};
  function cheeks(g,x,y,r,c='rgba(222,92,92,.5)'){for(const s of [-1,1]){const l=g.createRadialGradient(s*x,y,0,s*x,y,r);l.addColorStop(0,c);l.addColorStop(1,'rgba(222,92,92,0)');g.fillStyle=l;g.fillRect(s*x-r,y-r,r*2,r*2);}}

  /* ---------- the little guests (six clean toys) and the mimics (the same, with one thing wrong) ---------- */
  const GUEST=[{ear:'bunny',c:'#f1ded2',i:'#e7a3a8',d:'#7fa6c9'},{ear:'cat',c:'#e8b67a',i:'#f6d9b8',d:'#5f9a83'},{ear:'bear',c:'#c99467',i:'#f0d2ad',d:'#c8555a'},
    {ear:'girl',c:'#f3d8bd',i:'#c2653f',d:'#d58aa8'},{ear:'mouse',c:'#b9bcc9',i:'#efb6bd',d:'#dfb04c'},{ear:'frog',c:'#9fbf7c',i:'#d9e6b5',d:'#8a74b8'}];
  function ears(g,G){
    const one=(s,f)=>{g.save();g.scale(s,1);f();g.restore();},both=f=>{one(-1,f);one(1,f);};
    if(G.ear==='bunny')both(()=>{g.save();g.translate(.42,-.8);g.rotate(.16);cloth(g,oval(0,-.55,.24,.72),G.c,{y:-.55,r:.7});cloth(g,oval(0,-.5,.12,.5),G.i,{y:-.5,r:.5,line:0});g.restore();});
    if(G.ear==='cat')both(()=>{cloth(g,poly([.25,-.85],[.95,-1.3],[.95,-.3]),G.c,{x:.7,y:-.8,r:.5});cloth(g,poly([.45,-.85],[.85,-1.1],[.85,-.5]),G.i,{x:.7,y:-.8,r:.35,line:0});});
    if(G.ear==='bear')both(()=>{cloth(g,oval(.72,-.72,.36),G.c,{x:.72,y:-.72,r:.36});cloth(g,oval(.72,-.72,.2),G.i,{x:.72,y:-.72,r:.2,line:0});});
    if(G.ear==='mouse')both(()=>{cloth(g,oval(.86,-.78,.52),G.c,{x:.86,y:-.78,r:.52});cloth(g,oval(.86,-.78,.34),G.i,{x:.86,y:-.78,r:.34,line:0});});
    if(G.ear==='girl')both(()=>{for(let i=0;i<4;i++)limb(g,[[.7,-.5],[1.12+i*.05,.1],[1.0+i*.09,.75]],.15,G.i);button(g,.95,-.05,.16,'#c8555a');});
  }
  function guestHead(g,G,o){
    const odd=o.odd;
    ears(g,G);cloth(g,oval(0,0,1,.93),G.c,{r:1});
    if(G.ear==='girl'){const p=shape(q=>{q.moveTo(-.98,.02);q.bezierCurveTo(-1.05,-1.25,1.05,-1.25,.98,.02);q.quadraticCurveTo(.55,-.62,.1,-.5);q.quadraticCurveTo(-.5,-.55,-.98,.02);});cloth(g,p,G.i,{y:-.6,r:.9});}
    if(G.ear==='frog')for(const s of [-1,1])cloth(g,oval(s*.46,-.82,.34),G.c,{x:s*.46,y:-.82,r:.34});
    cheeks(g,.62,.24,.3);
    const ey=G.ear==='frog'?-.8:-.06,ex=G.ear==='frog'?.46:.38,bl=o.blink?0.12:1;
    if(odd==='hollow'){for(const s of [-1,1]){g.fillStyle='#050305';g.beginPath();g.ellipse(s*ex,ey,.25,.3,0,0,TAU);g.fill();g.strokeStyle='#5a463b';g.lineWidth=.04;g.stroke();g.fillStyle='#ff5a3c';g.beginPath();g.arc(s*ex+.03,ey+.02,.045,0,TAU);g.fill();}}
    else{
      g.save();g.translate(0,ey);g.scale(1,bl);button(g,-ex,0,.19,'#2c2326');if(odd!=='eye')button(g,ex,0,.19,'#2c2326');g.restore();
      if(odd==='eye'){g.fillStyle='#120a0a';g.beginPath();g.ellipse(ex,ey,.2,.16,0,0,TAU);g.fill();cotton(g,ex+.02,ey+.06,.15,5,9);g.strokeStyle='#e6d6b0';g.lineWidth=.035;for(const k of [-.1,.02,.13]){g.beginPath();g.moveTo(ex+k,ey);g.quadraticCurveTo(ex+k*2,ey+.25,ex+k*1.3,ey+.5+k);g.stroke();}}
    }
    if(G.ear!=='girl'&&G.ear!=='frog'){cloth(g,oval(0,.3,.36,.27),G.i,{y:.3,r:.36,line:.03});g.fillStyle='#4a2a2a';g.beginPath();g.ellipse(0,.17,.11,.08,0,0,TAU);g.fill();}
    if(odd==='grin')grin(g,.38,.78,.36);else smile(g,.36,.24,.2);
  }
  function guest(g,look,t,o={}){
    const G=GUEST[look%6],odd=o.odd,walk=o.walk?Math.sin(t/170):0,bob=Math.abs(walk)*0.012;
    castShadow(g,G,odd,t);
    for(const s of [-1,1])limb(g,[[s*.07,-.2],[s*.075,-.03-Math.max(0,s*walk)*0.05]],.085,G.c);
    g.save();g.translate(0,-bob);
    const wave=Math.sin(t/190)*0.35;
    limb(g,[[-.13,-.46],[-.21,-.33],[-.2,-.24]],.075,G.c);
    if(odd==='arm3'){limb(g,[[.12,-.36],[.27,-.3+Math.sin(t/90)*.012],[.36,-.2]],.06,G.c);g.strokeStyle=INK;g.lineWidth=.012;for(const k of [-.03,0,.03]){g.beginPath();g.moveTo(.36,-.2);g.lineTo(.4+k*.3,-.15+k);g.stroke();}}
    const body=shape(p=>{p.moveTo(-.1,-.55);p.quadraticCurveTo(0,-.58,.1,-.55);p.bezierCurveTo(.17,-.42,.2,-.28,.21,-.17);p.quadraticCurveTo(0,-.11,-.21,-.17);p.bezierCurveTo(-.2,-.28,-.17,-.42,-.1,-.55);});
    cloth(g,body,G.d,{y:-.35,r:.24});g.strokeStyle='rgba(255,250,235,.75)';g.lineWidth=.012;g.setLineDash([.022,.016]);g.beginPath();g.moveTo(-.19,-.19);g.quadraticCurveTo(0,-.135,.19,-.19);g.stroke();g.setLineDash([]);
    button(g,0,-.42,.018,'#fff3d6',{plain:1});button(g,0,-.34,.018,'#fff3d6',{plain:1});
    limb(g,[[.13,-.46],[.24,-.5],[.28+wave*.06,-.63]],.075,G.c);
    cloth(g,poly([0,-.545],[-.09,-.585],[-.09,-.505]),'#fff3d6',{x:-.05,y:-.54,r:.06});cloth(g,poly([0,-.545],[.09,-.585],[.09,-.505]),'#fff3d6',{x:.05,y:-.54,r:.06});
    g.save();g.translate(0,-.72);g.rotate(odd==='neck'?Math.PI*Math.min(1,Math.max(0,(t%4200-900)/900))*(t%4200<3400?1:0)+.12:Math.sin(t/520)*.05);g.scale(.2,.2);guestHead(g,G,{odd,blink:!odd&&t%3300<130});g.restore();
    g.restore();
  }
  function castShadow(g,G,odd,t){
    g.fillStyle='rgba(5,2,6,.5)';g.beginPath();g.ellipse(0,0,.2,.035,0,0,TAU);g.fill();
    g.save();g.translate(.02,0);g.transform(1,0,-1.15,-.42,0,0);g.fillStyle=odd==='shadow'?'rgba(4,0,6,.86)':'rgba(5,2,6,.4)';
    if(odd==='shadow'){const w=Math.sin(t/260)*.03;g.fill(poly([-.12,0],[-.17,.4],[-.36-w,.3],[-.31,.42],[-.4-w,.44],[-.17,.58],[-.2,.72],[-.34,1.05+w],[-.1,.9],[0,.93],[.1,.9],[.34,1.05-w],[.2,.72],[.17,.58],[.4+w,.44],[.31,.42],[.36+w,.3],[.17,.4],[.12,0]));}
    else{g.beginPath();g.ellipse(0,.3,.16,.3,0,0,TAU);g.ellipse(0,.7,.19,.18,0,0,TAU);g.fill();}
    g.restore();
  }
  /* ---------- the broken toys ---------- */
  const HEAD={
    bear(g,o){const c='#7a5236',i='#a5774f',m=o.open||0;
      for(const s of [-1,1]){cloth(g,oval(s*.74,-.72,.37),c,{x:s*.74,y:-.72,r:.37,dirt:4});cloth(g,oval(s*.74,-.7,.2),i,{x:s*.74,y:-.7,r:.2,line:0});}
      cotton(g,.98,-.9,.16,5,5);cloth(g,oval(0,0,1.02,.95),c,{r:1,dirt:11});patch(g,-.55,-.48,.42,.36,.3,'#8c3f3b');seam(g,.1,-.93,.32,-.38,.13,'#d8c7a4');
      cloth(g,oval(0,.36,.55,.42),i,{y:.34,r:.55,dirt:6});
      button(g,-.42,-.12,.22,'#17120f',{glow:o.rage?'rgba(255,70,30,.85)':0});
      g.fillStyle='#120909';g.beginPath();g.ellipse(.42,-.13,.19,.15,0,0,TAU);g.fill();button(g,.42,-.12,.21,'#17120f',{hang:.4+Math.sin((o.t||0)/300)*.03,glow:o.rage?'rgba(255,70,30,.6)':0});
      g.fillStyle='#20120f';g.beginPath();g.ellipse(0,.14,.17,.12,0,0,TAU);g.fill();
      if(m>0)grin(g,.42,.35+m*.35,.16+m*.42);else seam(g,-.34,.5,.34,.5,.14,'#2a1a14',-.09);},
    arm(g,o){const hair='#1c1518';
      cloth(g,oval(0,-.05,1.12,1.12),hair,{y:-.05,r:1.1});cloth(g,oval(0,.05,.8,.9),'#ddc9b2',{r:.9,dirt:3});
      cheeks(g,.45,.3,.24,'rgba(170,60,70,.6)');button(g,-.32,0,.2,'#0d0a0c',{thread:'#a33'});button(g,.32,0,.2,'#0d0a0c',{thread:'#a33'});
      if(o.open)grin(g,.42,.5,.28,7);else seam(g,-.3,.5,.3,.5,.13,'#6d2226',-.06);
      for(let i=-5;i<=5;i++){if(o.open&&Math.abs(i)<4&&i!==2)continue;   // the hair falls open for the scare
        limb(g,[[i*.1,-1.05],[i*.21,-.3],[i*.235+Math.sin((o.t||0)/600+i)*.03,1.2+(i%2)*.25]],.15,hair);}},
    wood(g,o){const c='#b98452',m=o.open||0;
      cloth(g,shape(p=>p.roundRect(-.72,-1.05,1.44,1.85,.5)),c,{r:1,tex:.12});g.strokeStyle='rgba(70,36,16,.5)';g.lineWidth=.03;for(let i=0;i<7;i++){g.beginPath();g.moveTo(-.6+i*.2,-.98);g.bezierCurveTo(-.7+i*.22,-.3,-.45+i*.17,.1,-.6+i*.2,.75);g.stroke();}
      cloth(g,shape(p=>{p.moveTo(-.8,-.62);p.lineTo(-.55,-1.5);p.lineTo(.55,-1.5);p.lineTo(.8,-.62);p.closePath();}),'#7c2f33',{y:-1.05,r:.8});g.fillStyle='#caa04a';g.fillRect(-.8,-.76,1.6,.14);
      for(const s of [-1,1]){g.fillStyle='#f3ead4';g.beginPath();g.ellipse(s*.32,-.22,.2,.24,0,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=.05;g.stroke();g.fillStyle='#120d0d';g.beginPath();g.arc(s*.32,-.2,o.open?.06:.1,0,TAU);g.fill();g.lineWidth=.08;g.beginPath();g.moveTo(s*.55,-.62);g.lineTo(s*.14,-.5);g.stroke();}
      cheeks(g,.48,.14,.22,'rgba(190,40,40,.75)');cloth(g,poly([0,-.2],[.13,.16],[-.13,.16]),'#a06a3e',{y:0,r:.2});
      const j=m*.4;g.fillStyle='#160a08';g.fillRect(-.42,.27,.84,.16+j);g.fillStyle='#f0e6cc';for(let i=0;i<6;i++){g.fillRect(-.4+i*.135,.27,.11,.11);g.fillRect(-.4+i*.135,.32+j,.11,.11);}
      cloth(g,shape(p=>p.roundRect(-.42,.43+j,.84,.42,.1)),c,{y:.6+j,r:.45,tex:.12});g.strokeStyle=INK;g.lineWidth=.04;for(const s of [-1,1]){g.beginPath();g.moveTo(s*.43,.2);g.lineTo(s*.43,.85+j);g.stroke();}},
    rabbit(g,o){const c='#231f2c';
      for(const s of [-1,1]){g.save();g.translate(s*.45,-.75);g.rotate(s*(.12+Math.sin((o.t||0)/400+s)*.05));cloth(g,oval(0,-.85,.25,1),c,{y:-.8,r:.95,dirt:s+3});if(s>0)cotton(g,.12,-1.65,.13,4,2);g.restore();}
      cloth(g,oval(0,0,1,.95),c,{r:1,dirt:8});seam(g,-.75,-.55,-.15,-.75,.13,'#8a8296');
      for(const s of [-1,1])button(g,s*.42,-.08,.25,'#d9e8ff',{plain:0,thread:'#223',glow:'rgba(170,210,255,.6)'});
      g.fillStyle='#7d6470';g.beginPath();g.ellipse(0,.22,.1,.07,0,0,TAU);g.fill();grin(g,.42,o.open?.75:.45,o.open?.4:.12,8);},
    dancer(g,o){
      cloth(g,oval(0,-.1,1.02,1.05),'#5b3a2a',{y:-.1,r:1});cloth(g,oval(0,-1.12,.42,.38),'#5b3a2a',{y:-1.12,r:.4});cloth(g,oval(0,.05,.84,.92),'#f1e7dd',{r:.9,tex:.06});
      cheeks(g,.45,.3,.24,'rgba(225,110,130,.7)');g.strokeStyle='#3c2a2c';g.lineWidth=.03;g.beginPath();g.moveTo(.28,-.82);g.lineTo(.18,-.45);g.lineTo(.36,-.3);g.lineTo(.22,.05);g.lineTo(.5,.35);g.moveTo(.36,-.3);g.lineTo(.62,-.2);g.stroke();
      if(o.open||o.hush){for(const s of [-1,1]){g.fillStyle='#070406';g.beginPath();g.ellipse(s*.34,-.02,.22,.27,0,0,TAU);g.fill();g.strokeStyle='#120a0c';g.lineWidth=.05;g.beginPath();g.moveTo(s*.34,.22);g.lineTo(s*.36,.62);g.stroke();}grin(g,.45,o.open?.55:.32,o.open?.34:.1,7);}
      else{g.strokeStyle='#3c2a2c';g.lineWidth=.06;for(const s of [-1,1]){g.beginPath();g.arc(s*.34,-.02,.17,.15*Math.PI,.85*Math.PI);g.stroke();}g.fillStyle='#b23a4c';g.beginPath();g.ellipse(0,.47,.13,.07,0,0,TAU);g.fill();}
      g.fillStyle='#caa04a';g.beginPath();for(let i=0;i<=10;i++){const a=Math.PI*(1+i/10),q=i%2?1.12:.92;g.lineTo(Math.cos(a)*q*.8,-.45+Math.sin(a)*q*.6);}g.fill();},
    king(g,o){const m=o.open||0;
      for(const s of [-1,1]){cloth(g,oval(s*.78,-.74,.4),s<0?'#6b4a63':'#7a5236',{x:s*.78,y:-.74,r:.4,dirt:4});cloth(g,oval(s*.78,-.72,.2),'#caa178',{x:s*.78,y:-.72,r:.2,line:0});}
      const f=oval(0,0,1.08,1);cloth(g,f,'#6f4a33',{r:1.05,dirt:12});g.save();g.clip(f);cloth(g,poly([-1.2,-1.1],[-.15,-1.1],[-.05,.0],[-1.2,.15]),'#54607d',{x:-.6,y:-.5,r:.7});cloth(g,poly([.3,-1.1],[1.2,-1.1],[1.2,-.2],[.45,-.35]),'#8c3f3b',{x:.8,y:-.7,r:.6});cloth(g,poly([.55,.1],[1.2,.0],[1.2,1.1],[.35,1.1]),'#6b7a4c',{x:.9,y:.6,r:.6});g.restore();g.strokeStyle=INK;g.lineWidth=.05;g.stroke(f);
      seam(g,-.12,-.98,-.05,.0,.13,'#e6d6b0');seam(g,-1.05,.14,-.05,.0,.13,'#e6d6b0');seam(g,.32,-.95,.45,-.36,.12,'#e6d6b0');seam(g,.45,-.36,1.05,-.2,.12,'#e6d6b0');
      cloth(g,oval(0,.4,.58,.42),'#a5774f',{y:.38,r:.58,dirt:6});
      const gl=o.rage?'rgba(255,60,25,.9)':'rgba(255,150,60,.35)';button(g,-.45,-.15,.27,'#a1262b',{glow:gl});button(g,.42,-.12,.2,'#17120f',{glow:gl});button(g,.75,-.42,.13,'#d6a93c',{glow:gl});button(g,-.78,-.42,.11,'#3d7a78',{glow:gl});
      g.fillStyle='#20120f';g.beginPath();g.ellipse(0,.15,.19,.13,0,0,TAU);g.fill();
      if(m>0)grin(g,.44,.45+m*.35,.2+m*.45,11);else seam(g,-.45,.52,.45,.52,.15,'#160c0a',-.16);},
  };
  function head(g,k,o={}){if(k==='mimic'||k==='guest')guestHead(g,GUEST[(o.look||0)%6],{odd:k==='mimic'?(o.odd==='eye'||o.odd==='hollow'?o.odd:'grin'):null});else(HEAD[k]||HEAD.king)(g,o);}
  const at=(g,x,y,s,r,f)=>{g.save();g.translate(x,y);if(r)g.rotate(r);g.scale(s,s);f();g.restore();};
  const blob=(g,r=.26)=>{g.fillStyle='rgba(5,2,6,.55)';g.beginPath();g.ellipse(0,0,r,r*.17,0,0,TAU);g.fill();};
  const BODY={
    bear(g,t,o){const c=o.king?'#6f4a33':'#7a5236',run=o.run,sw=Math.sin(t/(run?70:330)),k=run?1:0;blob(g,.32);
      for(const s of [-1,1])limb(g,[[s*.13,-.2],[s*.15,-.05-Math.max(0,s*sw)*.07]],.15,c);
      const b=oval(0,-.36,.27,.26);cloth(g,b,c,{y:-.36,r:.28,dirt:9});cloth(g,oval(0,-.34,.16,.18),'#a5774f',{y:-.34,r:.18,line:.03});
      cotton(g,.05,-.3,.05,7,4);seam(g,.03,-.47,.07,-.2,.03,'#d8c7a4');
      if(o.king){patch(g,-.17,-.42,.13,.13,.2,'#54607d');patch(g,.17,-.25,.12,.12,-.3,'#8c3f3b');patch(g,-.12,-.22,.1,.1,.1,'#6b7a4c');}
      for(const s of [-1,1]){const y=k?-.72-s*sw*.06:-.24,x=k?.36:.34;limb(g,[[s*.2,-.5],[s*(k?.36:.33),k?-.52:-.4],[s*x,y]],.13,c);g.fillStyle='#e9dfc6';for(const i of [-1,0,1]){g.beginPath();const px=s*x+i*.035,d=k?-1:1;g.moveTo(px-.014,y+d*.045);g.lineTo(px+.014,y+d*.045);g.lineTo(px,y+d*.1);g.fill();}}
      at(g,0,-.72+Math.abs(sw)*.012,o.king?.27:.23,sw*.05+(run?0:.14),()=>HEAD[o.king?'king':'bear'](g,{t,open:run?1:o.rear?.5:0,rage:run||o.rear}));},
    arm(g,t,o){const sk='#ddc9b2',sw=Math.sin(t/500)*.012;blob(g,.2);
      for(const s of [-1,1])limb(g,[[s*.05,-.2],[s*.055,-.02]],.045,sk,{rings:1});
      cloth(g,shape(p=>{p.moveTo(-.07,-.72);p.lineTo(.07,-.72);p.bezierCurveTo(.1,-.5,.17,-.3,.2,-.13);p.lineTo(.13,-.16);p.lineTo(.07,-.11);p.lineTo(0,-.16);p.lineTo(-.08,-.11);p.lineTo(-.13,-.16);p.lineTo(-.2,-.13);p.bezierCurveTo(-.17,-.3,-.1,-.5,-.07,-.72);}),'#6d2f45',{y:-.42,r:.3,dirt:5});seam(g,-.12,-.32,.06,-.42,.03,'#d8c7a4');
      if(!o.reach)for(const s of [-1,1]){limb(g,[[s*.07,-.68],[s*(.27+sw),-.45],[s*(.2-sw),-.2],[s*(.36+sw),-.03]],.045,sk,{rings:1});g.strokeStyle=sk;g.lineWidth=.014;g.lineCap='round';for(const i of [-1,0,1,2]){g.beginPath();g.moveTo(s*(.36+sw),-.03);g.lineTo(s*(.42+i*.012),-.02+i*.022);g.stroke();}}
      at(g,0,-.83,.125,Math.sin(t/700)*.18,()=>HEAD.arm(g,{t}));},
    wood(g,t,o){const c='#b98452',n=o.step||0,a=n%2?1:-1,j=(n%3-1)*.12;blob(g,.2);
      g.strokeStyle='rgba(230,214,176,.5)';g.lineWidth=.005;for(const x of [-.26,-.08,.08,.26]){g.beginPath();g.moveTo(x,-.6);g.lineTo(x*.5,-2.4);g.stroke();}
      const b=(p,w)=>{limb(g,p,w,c);p.slice(1,-1).forEach(q=>button(g,q[0],q[1],w*.34,'#5d3a1f',{plain:1}));};
      for(const s of [-1,1])b([[s*.06,-.34],[s*(.08+(s===a?.03:0)),-.18-(s===a?.02:0)],[s*.08,-.02-(s===a?.03:0)]],.065);
      cloth(g,shape(p=>p.roundRect(-.13,-.6,.26,.28,.05)),'#33507a',{y:-.46,r:.2,tex:.2});g.fillStyle='#caa04a';for(let i=0;i<3;i++){g.fillRect(-.09,-.56+i*.075,.18,.014);}
      b([[-.15,-.56],[-.27,-.5+j],[-.24,-.66-a*.08]],.055);b([[.15,-.56],[.27,-.47-j],[.3,-.3+a*.08]],.055);
      at(g,0,-.77,.145,j*1.6,()=>HEAD.wood(g,{open:o.step?.35:0}));},
    rabbit(g,t){const c='#231f2c',s0=Math.sin(t/240);blob(g,.24);
      for(const s of [-1,1])cloth(g,oval(s*.12,-.05,.1,.055),c,{x:s*.12,y:-.05,r:.1});cloth(g,oval(0,-.27,.18,.23),c,{y:-.27,r:.24,dirt:7});seam(g,-.05,-.4,.04,-.16,.03,'#8a8296');
      for(const s of [-1,1])limb(g,[[s*.13,-.4],[s*.22,-.3],[s*.13,-.22+s*s0*.012]],.07,c);
      at(g,0,-.6,.19,s0*.04,()=>HEAD.rabbit(g,{t}));},
    dancer(g,t,o){const spin=o.hush?0:t/420,cx=Math.cos(spin),face=cx>0;
      cloth(g,shape(p=>{p.moveTo(-.2,0);p.lineTo(-.17,-.1);p.lineTo(.17,-.1);p.lineTo(.2,0);p.closePath();}),'#6d4a8a',{y:-.05,r:.2,tex:.1});g.fillStyle='#caa04a';g.fillRect(-.185,-.115,.37,.022);g.fillRect(-.21,-.015,.42,.02);
      at(g,.21,-.055,1,spin*2,()=>{cloth(g,oval(.045,0,.04,.022),'#caa04a',{x:.04,r:.04,tex:0});cloth(g,oval(-.045,0,.04,.022),'#caa04a',{x:-.04,r:.04,tex:0});});
      const w=.35+.65*Math.abs(cx),sk='#f1e7dd';g.save();g.scale(w,1);
      limb(g,[[0,-.36],[.005,-.11]],.036,sk);limb(g,[[.02,-.36],[.11,-.27],[.02,-.21]],.034,sk);
      cloth(g,shape(p=>{p.moveTo(-.27,-.4);for(let i=0;i<=9;i++)p.lineTo(-.27+i*.06,-.36+(i%2)*.035);p.quadraticCurveTo(.12,-.48,0,-.48);p.quadraticCurveTo(-.12,-.48,-.27,-.4);}),'#d99bb4',{y:-.4,r:.27,dirt:4});
      cloth(g,shape(p=>{p.moveTo(-.055,-.62);p.lineTo(.055,-.62);p.lineTo(.045,-.44);p.lineTo(-.045,-.44);p.closePath();}),'#b8688a',{y:-.54,r:.1});
      if(o.hush){for(const s of [-1,1]){limb(g,[[s*.05,-.61],[s*.2,-.58],[s*.29,-.44]],.03,sk);g.strokeStyle=sk;g.lineWidth=.01;for(const i of [-1,0,1]){g.beginPath();g.moveTo(s*.29,-.44);g.lineTo(s*(.31+i*.02),-.385);g.stroke();}}}
      else for(const s of [-1,1])limb(g,[[s*.05,-.61],[s*.17,-.74],[s*.05,-.92]],.03,sk);
      at(g,0,-.72,.095,o.hush?.32:0,()=>{if(face||o.hush)HEAD.dancer(g,{hush:o.hush});else{cloth(g,oval(0,-.1,1.02,1.05),'#5b3a2a',{r:1});cloth(g,oval(0,-1.12,.42,.38),'#5b3a2a',{y:-1.12,r:.4});}});
      g.restore();},
  };
  /* one visitor; o: look, odd, king, run, rear, hush, step, walk */
  function figure(g,k,t,o={}){
    if(k==='guest'||k==='mimic')return guest(g,o.look||0,t,o);
    if(o.king&&k!=='bear')return BODY.bear(g,t,{...o,king:1,rear:k!=='wood'});
    BODY[k==='king'?'bear':k](g,t,{...o,king:o.king||k==='king'});
  }
  /* ---------- the store: one look per stop ---------- */
  const THEMES=[
    ['玩具接待处','Toy lobby','#5b3a3f','#8a6a52','#3b2a2c',['bear','box','ball']],['小熊部','Teddy bears','#5a4630','#9a7648','#38291c',['bear','bear','box']],
    ['洋娃娃部','Dolls','#5d3650','#a5768c','#392335',['doll','doll','box']],['木偶剧场','Puppet theatre','#592b2b','#a1824c','#341a1d',['puppet','drum','puppet']],
    ['积木部','Building blocks','#38506a','#8d8a66','#22303e',['block','block','ball']],['兔子乐园','Rabbit garden','#3d5a47','#8c9c6b','#22352c',['doll','ball','bear']],
    ['音乐盒部','Music boxes','#493c6b','#9a7f9f','#2b2342',['box','drum','doll']],['小火车部','Toy trains','#34536b','#9b7b4a','#1f313d',['train','block','train']],
    ['面具部','Masks','#5e3327','#a1764d','#371f1a',['mask','mask','box']],['旧鞋和帽子','Old hats','#4b4a3a','#8b8060','#2c2b22',['hat','box','hat']],
    ['修理室','Repair room','#3e4a4d','#7d837a','#242b2e',['parts','box','parts']],['仓库','Storeroom','#3a3540','#6e6260','#211e26',['box','parts','bear']],
    ['大门口','Main door','#4c2430','#8b5c52','#2a141c',['bear','parts','doll']]];
  const PX=k=>k,PY=(y,k)=>-0.25+(y+0.25)*k,K=z=>1/(1+2.6*z);
  function toy(g,kind,R){   // stands on 0,0; about .3 high
    const pick=a=>a[Math.floor(R()*a.length)],c=pick(['#a34b45','#4f7a8a','#c29a45','#6d8a55','#84608f','#b77a52']);
    const O={r:.12};
    if(kind==='block'){for(let i=0;i<2+(R()>.5);i++){g.save();g.translate((R()-.5)*.05,-.07-i*.135);g.rotate((R()-.5)*.2);cloth(g,shape(p=>p.rect(-.066,-.066,.132,.132)),pick(['#a34b45','#4f7a8a','#c29a45','#6d8a55']),{r:.09});g.fillStyle='#f3e6c8';g.font='700 .1px Georgia';g.save();g.scale(.01,.01);g.font='700 10px Georgia';g.textAlign='center';g.fillText(pick([...'ABCXYZ13']),0,3.6);g.restore();g.restore();}}
    else if(kind==='ball')cloth(g,oval(0,-.1,.1),c,{y:-.1,r:.1});
    else if(kind==='box'){cloth(g,shape(p=>p.rect(-.13,-.18,.26,.18)),c,{y:-.09,r:.15});g.fillStyle='#e6d6b0';g.fillRect(-.018,-.18,.036,.18);}
    else if(kind==='drum'){cloth(g,shape(p=>p.rect(-.11,-.17,.22,.17)),c,{y:-.09,r:.13});cloth(g,oval(0,-.17,.11,.035),'#eadfc6',{y:-.17,r:.11});}
    else if(kind==='train'){cloth(g,shape(p=>p.rect(-.17,-.14,.24,.1)),c,{y:-.09,r:.16});cloth(g,shape(p=>p.rect(.02,-.22,.13,.18)),c,{x:.08,y:-.12,r:.12});for(const x of [-.12,-.02,.09])button(g,x,-.035,.035,'#1c1815');}
    else if(kind==='mask'){cloth(g,oval(0,-.18,.1,.14),'#e9dfcc',{y:-.18,r:.14});g.fillStyle='#0c0709';for(const s of [-1,1]){g.beginPath();g.ellipse(s*.04,-.2,.025,.018,s*.4,0,TAU);g.fill();}g.beginPath();g.ellipse(0,-.11,.04,.014,0,0,TAU);g.fill();}
    else if(kind==='hat'){cloth(g,shape(p=>p.rect(-.075,-.2,.15,.18)),c,{y:-.1,r:.12});cloth(g,oval(0,-.02,.14,.03),c,{r:.14});}
    else if(kind==='parts'){for(let i=0;i<3;i++)limb(g,[[(R()-.5)*.2,-.03],[(R()-.5)*.24,-.08-R()*.12]],.05,pick(['#7a5236','#ddc9b2','#b98452']));button(g,.06,-.03,.03,'#17120f');}
    else{const G=GUEST[Math.floor(R()*6)];cloth(g,oval(0,-.08,.075,.09),kind==='doll'?c:G.c,{y:-.08,r:.09});at(g,0,-.2,.075,(R()-.5)*.5,()=>guestHead(g,kind==='bear'?GUEST[2]:kind==='puppet'?GUEST[3]:G,{odd:R()<.18?'eye':null}));}
  }
  function corridor(U,theme,seed){   // the picture behind the doors, 2U × 3U
    const [zh,en,wall,floorA,floorB,items]=THEMES[theme%THEMES.length],c=mk(2*U,3*U),g=c.getContext('2d'),R=rnd(seed*31+theme+5);
    g.scale(U,U);g.translate(1,1.5);const Z=1.55,kf=K(Z),X=1.12,T=-1.62,B=1.42;
    const quad=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach(([x,y,z],i)=>{const k=K(z),a=x*k,b=PY(y,k);i?g.lineTo(a,b):g.moveTo(a,b);});g.fill();};
    g.fillStyle='#0a070c';g.fillRect(-1,-1.5,2,3);
    const rows=11,cols=6,zs=i=>-0.05+(Z+0.05)*Math.pow(i/rows,1.35);
    for(let i=rows-1;i>=0;i--)for(let j=0;j<cols;j++)quad([[-X+2*X*j/cols,B,zs(i)],[-X+2*X*(j+1)/cols,B,zs(i)],[-X+2*X*(j+1)/cols,B,zs(i+1)],[-X+2*X*j/cols,B,zs(i+1)]],(i+j)%2?floorA:floorB);
    quad([[-X,T,-.05],[X,T,-.05],[X,T,Z],[-X,T,Z]],'#1c161c');
    for(let i=0;i<12;i++)for(const s of [-1,1]){const a=zs(i*rows/12),b=zs((i+1)*rows/12);quad([[s*X,T,a],[s*X,B,a],[s*X,B,b],[s*X,T,b]],i%2?wall:shade(wall,-14));}
    for(const s of [-1,1])quad([[s*X,.95,-.05],[s*X,B,-.05],[s*X,B,Z],[s*X,.95,Z]],shade(wall,-26));
    const x0=-X*kf,y0=PY(T,kf),w=2*X*kf,h=PY(B,kf)-y0;g.fillStyle=shade(wall,-8);g.fillRect(x0,y0,w,h);
    g.fillStyle='#120c10';g.beginPath();g.roundRect(-.12,PY(-.55,kf),.24,PY(B,kf)-PY(-.55,kf),[.12,.12,0,0]);g.fill();g.strokeStyle='#8a6a3a';g.lineWidth=.012;g.stroke();
    // shelves with old toys, far to near
    for(let i=7;i>=0;i--){const z=.1+i*.17,k=K(z);for(const s of [-1,1])for(const y of [-.75,-.05,.62]){
      quad([[s*X,y,z-.1],[s*.84,y,z-.1],[s*.84,y,z+.09],[s*X,y,z+.09]],'#6b4a30');quad([[s*.84,y,z-.1],[s*.84,y+.05,z-.1],[s*.84,y+.05,z+.09],[s*.84,y,z+.09]],'#3c2819');
      if(R()<.86){g.save();g.translate(s*(.9+R()*.05)*k,PY(y,k));g.scale(k*1.5,k*1.5);toy(g,items[Math.floor(R()*items.length)],R);g.restore();}}}
    // ceiling lamp and the department's sign
    const kl=K(.35);g.strokeStyle='#17100f';g.lineWidth=.012;for(const s of [-1,1]){g.beginPath();g.moveTo(s*.3*kl,PY(T,kl));g.lineTo(s*.3*kl,PY(-1.12,kl));g.stroke();}
    g.save();g.translate(0,PY(-1.0,kl));g.rotate((R()-.5)*.06);cloth(g,shape(p=>p.roundRect(-.31,-.085,.62,.19,.02)),'#4a2a1c',{r:.3});g.strokeStyle='#caa04a';g.lineWidth=.01;g.strokeRect(-.295,-.07,.59,.16);
    g.scale(.01,.01);g.fillStyle='#f0d9a0';g.textAlign='center';g.font='900 8.6px "Noto Sans SC",serif';g.fillText(zh,0,2.2);g.font='600 3.6px Georgia,serif';g.fillText(en.toUpperCase(),0,7);g.restore();
    // dust, cobwebs
    g.strokeStyle='rgba(230,225,210,.16)';g.lineWidth=.005;for(const s of [-1,1]){for(let i=0;i<5;i++){g.beginPath();g.moveTo(s,-1.5);g.lineTo(s*(1-.1*i),-1.5+.42-.08*i);g.stroke();g.beginPath();g.moveTo(s*(1-.09*i),-1.5);g.quadraticCurveTo(s*(1-.03*i),-1.5+.04*i,s,-1.5+.09*i);g.stroke();}}
    return c;
  }
  function shade(hex,d){const n=parseInt(hex.slice(1),16),f=v=>Math.max(0,Math.min(255,v+d));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`;}

  /* ---------- the lift ---------- */
  function door(U,side){   // half a door, U × 3U; side −1 left, 1 right
    const c=mk(U,3*U),g=c.getContext('2d'),R=rnd(side+9);g.scale(U,U);if(side<0){g.translate(1,0);g.scale(-1,1);}   // 0 = the edge where the doors meet
    const m=g.createLinearGradient(0,0,1,0);m.addColorStop(0,'#c79a55');m.addColorStop(.12,'#8d6430');m.addColorStop(.5,'#b98a48');m.addColorStop(1,'#5f411f');g.fillStyle=m;g.fillRect(0,0,1,3);
    g.strokeStyle='#4a3015';g.lineWidth=.02;g.strokeRect(.07,.1,.86,2.8);g.strokeStyle='rgba(255,225,160,.45)';g.lineWidth=.009;g.strokeRect(.095,.125,.81,2.75);
    for(let i=0;i<7;i++){const q=.16+i*.13;g.strokeStyle='#573a19';g.lineWidth=.016;g.beginPath();g.moveTo(0,1.5-q);g.lineTo(q*.92,1.5);g.lineTo(0,1.5+q);g.stroke();g.strokeStyle='rgba(255,230,170,.35)';g.lineWidth=.007;g.beginPath();g.moveTo(0,1.485-q);g.lineTo(q*.92,1.485);g.stroke();}
    for(const y of [.45,2.55])for(let i=0;i<5;i++){g.strokeStyle='#573a19';g.lineWidth=.014;g.beginPath();g.arc(.5,y+(y<1?.18:-.18),.1+i*.065,y<1?Math.PI:0,y<1?TAU:Math.PI);g.stroke();}
    for(let i=0;i<30;i++){g.strokeStyle=R()<.5?'rgba(30,16,6,.35)':'rgba(255,235,190,.2)';g.lineWidth=.004+R()*.004;const x=R(),y=R()*3;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*.2,y+R()*.25);g.stroke();}
    g.strokeStyle='rgba(20,8,4,.6)';g.lineWidth=.014;for(let i=0;i<4;i++){g.beginPath();g.moveTo(.2+i*.07+(side<0?.3:0),1.95);g.quadraticCurveTo(.16+i*.07+(side<0?.3:0),2.2,.23+i*.07+(side<0?.3:0),2.45);g.stroke();}
    const e=g.createLinearGradient(0,0,0,3);e.addColorStop(0,'rgba(0,0,0,.55)');e.addColorStop(.25,'rgba(0,0,0,.05)');e.addColorStop(.75,'rgba(0,0,0,.12)');e.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=e;g.fillRect(0,0,1,3);
    g.fillStyle='#2a1a0c';g.fillRect(0,0,.022,3);
    return c;
  }
  function cabin(W,H,L){   // the wall round the door (the doorway is a hole)
    const c=mk(W*L.d,H*L.d),g=c.getContext('2d'),{cx,cy,U}=L,R=rnd(4);g.scale(L.d,L.d);
    const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#2a1518');bg.addColorStop(.5,'#4a2527');bg.addColorStop(1,'#1c0e12');g.fillStyle=bg;g.fillRect(0,0,W,H);
    const pt=g.createPattern(weaveTex(),'repeat');g.globalAlpha=.25;g.fillStyle=pt;g.fillRect(0,0,W,H);g.globalAlpha=1;
    const top=cy-1.5*U,bot=cy+1.5*U;
    g.fillStyle='rgba(202,160,74,.12)';for(let y=20;y<bot;y+=44)for(let x=(Math.round(y/44)%2)*22;x<W;x+=44){g.beginPath();g.moveTo(x,y-10);g.lineTo(x+7,y);g.lineTo(x,y+10);g.lineTo(x-7,y);g.fill();}
    const fl=g.createLinearGradient(0,bot,0,H);fl.addColorStop(0,'#3b1a22');fl.addColorStop(1,'#12070b');g.fillStyle=fl;g.fillRect(0,bot+U*.09,W,H);
    g.strokeStyle='rgba(202,160,74,.2)';for(let i=-9;i<=9;i++){g.beginPath();g.moveTo(cx+i*U*.24,bot+U*.09);g.lineTo(cx+i*U*.62,H);g.stroke();}
    const brass=(x,y,w,h,v)=>{const m=v?g.createLinearGradient(x,0,x+w,0):g.createLinearGradient(0,y,0,y+h);m.addColorStop(0,'#5a3c18');m.addColorStop(.3,'#e0b869');m.addColorStop(.55,'#9b7034');m.addColorStop(1,'#3f290f');g.fillStyle=m;g.fillRect(x,y,w,h);};
    const f=U*.1;brass(cx-U-f,top-f,f,3*U+2*f,1);brass(cx+U,top-f,f,3*U+2*f,1);brass(cx-U-f,top-f,2*U+2*f,f);brass(cx-U-f,bot,2*U+2*f,f);
    g.strokeStyle='rgba(10,4,4,.8)';g.lineWidth=2;g.strokeRect(cx-U,top,2*U,3*U);
    for(let i=0;i<14;i++){g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;const x=R()*W,y=R()*H;g.beginPath();g.moveTo(x,y);g.lineTo(x+R()*30-15,y+R()*50);g.stroke();}
    // the dial: 13 … 1
    const r=U*.44,dy=top-f-U*.05;g.save();g.translate(cx,dy);const m=g.createRadialGradient(0,-r*.3,0,0,0,r);m.addColorStop(0,'#f1e2bd');m.addColorStop(1,'#a98a55');g.fillStyle=m;g.beginPath();g.arc(0,0,r,Math.PI,TAU);g.closePath();g.fill();g.strokeStyle='#caa04a';g.lineWidth=U*.035;g.stroke();
    g.fillStyle='#3a2214';g.textAlign='center';g.textBaseline='middle';for(let n=13;n>=1;n--){const a=Math.PI*(1+.07+.86*(13-n)/12);g.font=`${n===13?900:700} ${U*(n===13?.1:n%2?.075:.0)}px Georgia,serif`;if(n%2){g.fillStyle=n===13?'#a1262b':'#3a2214';g.fillText(n,Math.cos(a)*r*.78,Math.sin(a)*r*.78);}else{g.beginPath();g.arc(Math.cos(a)*r*.82,Math.sin(a)*r*.82,U*.01,0,TAU);g.fill();}}
    g.restore();
    g.clearRect(cx-U,top,2*U,3*U);
    return c;
  }
  function needle(g,L,n){const {cx,cy,U}=L,r=U*.44,a=Math.PI*(1+.07+.86*(13-n)/12),y=cy-1.5*U-U*.15;g.strokeStyle='#a1262b';g.lineWidth=U*.022;g.lineCap='round';g.beginPath();g.moveTo(cx,y);g.lineTo(cx+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62);g.stroke();g.fillStyle='#caa04a';g.beginPath();g.arc(cx,y,U*.04,0,TAU);g.fill();}
  /* ---------- surfaces for the walk (render.js puts them on walls, floors and ceilings) ---------- */
  const LOOK={   // wall colour, second colour, floor a/b, height, light colour, how dark it is, what stands on the shelves
    bear:{wall:'#c98f86',b:'#e8c3a8',fa:'#c79a62',fb:'#7e4f38',h:1.4,light:[1,.72,.42],amb:.16,toys:['bear','block','ball']},
    wood:{wall:'#9c2f33',b:'#c4463f',fa:'#a8713f',fb:'#8b5a30',h:1.7,light:[1,.62,.36],amb:.13,toys:['puppet','drum','hat']},
    mimic:{wall:'#5f7f92',b:'#cfe3ea',fa:'#d8d2c4',fb:'#3b3442',h:1.5,light:[.72,.88,1],amb:.17,toys:['doll','mask','bear']},
    rabbit:{wall:'#7d8078',b:'#96988e',fa:'#8d8b82',fb:'#7b7970',h:1.9,light:[.8,.9,1],amb:.07,toys:['box','train','parts']},
    dancer:{wall:'#3f4f94',b:'#e3b95c',fa:'#c9566a',fb:'#efd9a8',h:2.3,light:[1,.78,.6],amb:.2,toys:['drum','ball','box']},
    arm:{wall:'#6d8f78',b:'#a9c49b',fa:'#8d6f8f',fb:'#5b4566',h:2,light:[.85,1,.72],amb:.14,toys:['doll','doll','puppet']},
    king:{wall:'#8c3b3f',b:'#c98a52',fa:'#b9a184',fb:'#6a4a44',h:2,light:[1,.42,.28],amb:.2,toys:['bear','parts','train']}};
  function surface(kind,part,seed=1){   // 512 × 512; part: wall, shelf, poster, floor, ceil, crate, cupboard, lift, gate, top
    const S=512,c=mk(S,S),g=c.getContext('2d'),T=LOOK[kind],R=rnd(seed*17+part.length*5),box=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h);};
    const lines=(n,f)=>{for(let i=0;i<n;i++)f(i);};
    const wood=(x,y,w,h,col,v)=>{box(x,y,w,h,col);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();lines(26,()=>{g.strokeStyle=`rgba(${R()<.5?'30,14,6':'255,220,170'},${.05+R()*.12})`;g.lineWidth=1+R()*2;g.beginPath();if(v){const a=x+R()*w;g.moveTo(a,y);g.bezierCurveTo(a+R()*14-7,y+h*.3,a+R()*14-7,y+h*.7,a,y+h);}else{const a=y+R()*h;g.moveTo(x,a);g.bezierCurveTo(x+w*.3,a+R()*10-5,x+w*.7,a+R()*10-5,x+w,a);}g.stroke();});g.restore();};
    const dirt=(k=1)=>{lines(9,()=>{const x=R()*S,y=R()*S,r=30+R()*90,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(24,12,10,${.22*k})`);q.addColorStop(1,'rgba(24,12,10,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);});g.globalAlpha=.3*k;g.fillStyle=g.createPattern(weaveTex(),'repeat');g.fillRect(0,0,S,S);g.globalAlpha=1;};
    const edge=()=>{const q=g.createLinearGradient(0,0,0,S);q.addColorStop(0,'rgba(8,3,8,.6)');q.addColorStop(.22,'rgba(8,3,8,0)');q.addColorStop(.8,'rgba(8,3,8,0)');q.addColorStop(1,'rgba(8,3,8,.65)');g.fillStyle=q;g.fillRect(0,0,S,S);};
    const base=()=>{   // the wall itself
      if(kind==='wood'){for(let x=0;x<S;x+=64){const q=g.createLinearGradient(x,0,x+64,0);q.addColorStop(0,'#4d1015');q.addColorStop(.35,T.b);q.addColorStop(.6,T.wall);q.addColorStop(1,'#3d0b10');box(x,0,64,S,q);}for(let x=0;x<S;x+=128){g.fillStyle='#d8a94e';g.beginPath();g.ellipse(x+64,0,70,58,0,0,Math.PI);g.fill();g.fillStyle=T.wall;g.beginPath();g.ellipse(x+64,0,62,46,0,0,Math.PI);g.fill();}box(0,470,S,42,'#3a2015');box(0,470,S,5,'#d8a94e');}
      else if(kind==='mimic'){box(0,0,S,S,'#3a4657');box(26,30,S-52,S-90,'#c79a4a');const q=g.createLinearGradient(40,40,S-40,S-60);q.addColorStop(0,'#eef7fa');q.addColorStop(.3,'#8fb0bf');q.addColorStop(.5,'#d9ecf2');q.addColorStop(.75,'#6f8fa2');q.addColorStop(1,'#a9c6d2');box(44,48,S-88,S-126,q);
        g.save();g.beginPath();g.rect(44,48,S-88,S-126);g.clip();if(R()<.6){g.globalAlpha=.3;g.translate(120+R()*270,S-70);g.scale(300,300);guest(g,Math.floor(R()*6),400,{odd:R()<.5?'grin':'hollow'});}g.restore();g.globalAlpha=1;g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;lines(3,i=>{g.beginPath();g.moveTo(90+i*36,60);g.lineTo(60+i*18,150+i*50);g.stroke();});
        if(R()<.5){g.strokeStyle='rgba(20,30,40,.7)';g.lineWidth=2;const x=120+R()*260,y=120+R()*180;lines(9,()=>{const a=R()*TAU;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(40+R()*90),y+Math.sin(a)*(40+R()*90));g.stroke();});}}
      else if(kind==='rabbit'){box(0,0,S,S,'#5d5f58');for(let y=0;y<8;y++)for(let x=-1;x<5;x++){box(x*128+(y%2)*64+3,y*64+3,122,58,shade(T.wall,R()*26-13));}box(0,400,S,14,'#c9a23c');}
      else{for(let x=0;x<S;x+=64)box(x,0,64,S,(x/64)%2?T.wall:shade(T.wall,kind==='dancer'?-16:18));
        for(let y=0;y<6;y++)for(let x=0;x<8;x++){g.save();g.translate(x*64+32,y*64+34+(x%2)*32);g.fillStyle=T.b;g.globalAlpha=kind==='dancer'?.85:.6;
          if(kind==='bear'){g.beginPath();g.arc(0,0,11,0,TAU);g.arc(-9,-10,5,0,TAU);g.arc(9,-10,5,0,TAU);g.fill();}
          else if(kind==='dancer'){g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?5:12;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.fill();}
          else{g.beginPath();g.ellipse(0,-8,6,12,0,0,TAU);g.ellipse(-9,5,6,11,.9,0,TAU);g.ellipse(9,5,6,11,-.9,0,TAU);g.fill();}g.restore();}
        wood(0,372,S,140,kind==='dancer'?'#7d5a34':kind==='king'?'#5b2f26':'#8a5c3a',true);box(0,366,S,12,'#c79a55');for(let x=0;x<S;x+=128){g.strokeStyle='rgba(20,8,4,.55)';g.lineWidth=5;g.strokeRect(x+14,396,100,88);}box(0,496,S,16,'#3a2015');
        lines(3,()=>{const x=R()*S,y=R()*250;g.fillStyle='rgba(40,24,18,.65)';g.beginPath();g.moveTo(x,y);g.lineTo(x+26+R()*30,y+8);g.lineTo(x+16,y+50+R()*50);g.lineTo(x+2,y+30);g.fill();});}};
    if(part==='wall'){base();dirt();edge();}
    else if(part==='shelf'){base();box(24,40,S-48,S-52,'#22130d');wood(14,30,18,S-34,'#74492b',true);wood(S-32,30,18,S-34,'#74492b',true);
      for(const y of [170,320,480]){wood(20,y,S-40,20,'#8a5a36');g.fillStyle='rgba(0,0,0,.5)';g.fillRect(24,y+20,S-48,12);for(let x=78;x<S-50;x+=88)if(R()<.88){g.save();g.translate(x+R()*16-8,y+2);const k=330+R()*60;g.scale(k,k);toy(g,T.toys[Math.floor(R()*3)],R);g.restore();}}wood(8,18,S-16,24,'#9a6a40');dirt(.7);edge();}
    else if(part==='poster'){base();g.save();g.translate(S/2,200);g.rotate((R()-.5)*.12);box(-118,-158,236,316,'#e6d3a6');g.strokeStyle='#8c3f3b';g.lineWidth=8;g.strokeRect(-104,-144,208,288);g.save();g.translate(0,92);g.scale(200,200);if(kind==='king')g.scale(1.05,1.05);figure(g,kind==='mimic'?'guest':kind,500,{look:2,king:kind==='king'});g.restore();
      g.fillStyle='#7c1f22';g.textAlign='center';g.font='900 27px "Noto Sans SC",sans-serif';g.fillText({bear:'新来的小熊',wood:'今晚的木偶戏',mimic:'找到真的我',rabbit:'请不要关灯',dancer:'音乐停就不动',arm:'小心头上',king:'它醒了'}[kind],0,130);g.restore();dirt(.8);edge();}
    else if(part==='floor'){if(kind==='wood'||kind==='rabbit'){if(kind==='wood')for(let i=0;i<8;i++){wood(i*64,0,62,S,i%2?T.fa:T.fb,true);box(i*64+62,0,2,S,'#2a150b');}else{box(0,0,S,S,T.fa);lines(500,()=>box(R()*S,R()*S,2+R()*3,2,`rgba(${R()<.5?'30,30,26':'210,210,200'},.25)`));box(0,0,S,4,T.fb);box(0,0,4,S,T.fb);}}
      else for(let y=0;y<2;y++)for(let x=0;x<2;x++){const q=(x+y)%2?T.fa:T.fb;box(x*256,y*256,256,256,q);g.strokeStyle='rgba(20,10,8,.4)';g.lineWidth=4;g.strokeRect(x*256,y*256,256,256);if(kind==='dancer'&&(x+y)%2){g.fillStyle='rgba(255,236,190,.5)';g.beginPath();g.arc(x*256+128,y*256+128,50,0,TAU);g.fill();}}
      dirt(1.2);lines(12,()=>{const x=R()*S,y=R()*S;g.strokeStyle='rgba(20,10,8,.35)';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+R()*90-45,y+R()*90-45);g.stroke();});}
    else if(part==='ceil'){box(0,0,S,S,shade(kind==='rabbit'?'#5b5d58':'#6a5248',-8));for(let i=0;i<4;i++){box(i*128,0,8,S,'rgba(0,0,0,.35)');box(0,i*128,S,8,'rgba(0,0,0,.35)');}dirt(1.6);}
    else if(part==='crate'){if(kind==='rabbit'){box(0,0,S,S,'#20201c');for(const y of [0,176,352]){lines(4,i=>{const x=16+i*122+R()*8,h=100+R()*44,q=['#b98a55','#a5774a','#c79c66','#6f8a96'][Math.floor(R()*4)];wood(x,y+160-h,108,h,q);box(x+46,y+160-h,16,h,'rgba(240,225,180,.5)');g.fillStyle='rgba(50,20,10,.7)';g.font='900 26px Georgia';g.fillText(['13','TOY','↑↑'][Math.floor(R()*3)],x+8,y+150);});box(0,y+158,S,20,'#4a6a86');}box(0,0,16,S,'#4a6a86');box(S-16,0,16,S,'#4a6a86');}
      else{const q=['#b5564c','#4f7f92','#c9a04a','#6f9160'][seed%4];wood(0,0,S,S,q);g.strokeStyle='#f0dfba';g.lineWidth=26;g.strokeRect(24,24,S-48,S-48);g.fillStyle='#f0dfba';g.font='400 290px Rye,Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ABCDTOY13'[Math.floor(R()*9)],S/2,S/2+14);}dirt(.9);edge();}
    else if(part==='top'){wood(0,0,S,S,kind==='rabbit'?'#8d6a45':'#a5714a');dirt();}
    else if(part==='cupboard'){wood(0,0,S,S,'#3f6f86',true);g.strokeStyle='#1f3b48';g.lineWidth=16;g.strokeRect(10,10,S-20,S-20);box(S/2-5,12,10,S-24,'#263a3f');for(const x of [54,S/2+26])for(let i=0;i<7;i++){box(x,64+i*26,170,12,'#16262a');box(x,76+i*26,170,4,'#9fbcc0');}for(const x of [S/2-34,S/2+18]){g.fillStyle='#e0b869';g.beginPath();g.arc(x+8,300,12,0,TAU);g.fill();}g.fillStyle='#f0dfba';g.font='900 54px "Noto Sans SC",sans-serif';g.textAlign='center';g.fillText('可以躲',S/2,430);dirt(.8);}
    else if(part==='lift'){wood(0,0,S,S,'#7a3a30',true);g.strokeStyle='#d8a94e';g.lineWidth=7;for(let x=0;x<2;x++){g.strokeRect(x*256+24,40,208,250);g.strokeRect(x*256+24,320,208,160);}box(0,300,S,12,'#d8a94e');dirt(.6);edge();}
    else if(part==='gate'){g.clearRect(0,0,S,S);const bar=(x0,y0,x1,y1,w)=>{g.lineCap='round';g.strokeStyle='#3b230f';g.lineWidth=w+6;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.strokeStyle='#d2a255';g.lineWidth=w;g.stroke();};for(let x=0;x<=8;x++)bar(x*64,0,x*64,S,12);for(let x=-1;x<8;x+=2)for(let y=0;y<4;y++){bar(x*64,y*128,(x+2)*64,y*128+128,6);bar((x+2)*64,y*128,x*64,y*128+128,6);}bar(0,8,S,8,18);bar(0,S-8,S,S-8,18);}
    return c;
  }
  function part3(i){   // the three lift parts: a fuse, a cog, a key
    const c=mk(160,160),g=c.getContext('2d'),l=g.createRadialGradient(80,80,6,80,80,78);l.addColorStop(0,'rgba(255,214,120,.85)');l.addColorStop(1,'rgba(255,190,80,0)');g.fillStyle=l;g.fillRect(0,0,160,160);g.translate(80,80);g.lineJoin='round';
    const gold=()=>{const q=g.createLinearGradient(-30,-40,30,40);q.addColorStop(0,'#fff0b8');q.addColorStop(.5,'#e0a53a');q.addColorStop(1,'#8d5a1c');return q;};g.strokeStyle='#3b230f';g.lineWidth=5;
    if(i===0){g.rotate(.5);g.fillStyle='#d8f0ff';g.beginPath();g.roundRect(-15,-28,30,56,8);g.fill();g.stroke();g.strokeStyle='#ff7a3c';g.lineWidth=4;g.beginPath();g.moveTo(0,-26);for(let y=-20;y<=20;y+=8)g.lineTo(y%16?7:-7,y);g.lineTo(0,26);g.stroke();g.strokeStyle='#3b230f';g.lineWidth=5;g.fillStyle=gold();for(const y of [-46,26]){g.beginPath();g.roundRect(-19,y,38,20,5);g.fill();g.stroke();}}
    else if(i===1){g.fillStyle=gold();g.beginPath();for(let k=0;k<32;k++){const a=k*TAU/32,r=k%4<2?44:33;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();g.stroke();g.fillStyle='#4a2d12';g.beginPath();g.arc(0,0,14,0,TAU);g.fill();g.stroke();}
    else{g.rotate(-.6);g.fillStyle=gold();g.beginPath();g.arc(0,-26,20,0,TAU);g.arc(0,-26,9,0,TAU,true);g.fill('evenodd');g.stroke();g.beginPath();g.rect(-6,-6,12,52);g.rect(6,20,16,9);g.rect(6,35,12,9);g.fill();g.stroke();g.fill();}
    return c;
  }
  function horse(i){   // a merry-go-round horse
    const c=mk(256,320),g=c.getContext('2d'),col=['#f1e2cf','#d98f8f','#8fb3c9','#e3c06a','#b9a0c9','#a9c49b'][i%6];g.scale(200,200);g.translate(.64,1.45);
    g.strokeStyle='#d8a94e';g.lineWidth=.045;g.beginPath();g.moveTo(0,-1.45);g.lineTo(0,.15);g.stroke();
    for(const [x,k] of [[-.26,-.12],[-.18,.1],[.2,-.08],[.28,.14]])limb(g,[[x,-.5],[x+k,-.3],[x+k*1.9,-.14]],.075,col);
    limb(g,[[-.33,-.62],[-.47,-.5],[-.46,-.3]],.06,'#5b3a2a');cloth(g,oval(0,-.6,.36,.19),col,{y:-.6,r:.36});limb(g,[[.24,-.66],[.38,-.88],[.4,-.98]],.17,col);cloth(g,oval(.47,-1,.17,.1,.35),col,{x:.47,y:-1,r:.17});
    for(let k=0;k<5;k++)limb(g,[[.33-k*.03,-1.06+k*.09],[.22-k*.03,-1+k*.1]],.05,'#5b3a2a');cloth(g,shape(p=>p.roundRect(-.15,-.8,.3,.24,.06)),'#a1262b',{y:-.68,r:.18});button(g,.47,-1.02,.035,'#17120f');g.strokeStyle=INK;g.lineWidth=.02;seam(g,-.2,-.5,-.02,-.46,.04,'#5b3a2a');
    return c;
  }
  window.Floor13Art={mk,figure,head,corridor,door,cabin,needle,toy,surface,part3,horse,LOOK,THEMES,limb,cloth,shape,button,cotton,rnd};
})();
