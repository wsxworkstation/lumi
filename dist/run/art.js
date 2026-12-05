/* 霓虹冲刺 NEON DASH: every picture is drawn here in code, smooth (no pixels): neon tubes that glow, gradients, round
   shapes. (2026-12-06 the user: "can it be not pixel?" → picked 平滑霓虹, smooth neon.)
   - runner(): the student's runner seen from behind, drawn every frame (so it can move its arms and legs freely);
     ten skins on one body.
   - P.*: the things on the road. Each draws itself in metres inside its box BOX[name] (plus PAD around for the glow);
     game.js paints them once into a small picture of the size it needs and reuses it.
   - boulder(), coin(): drawn every frame (they spin).
   Everything only needs a canvas 2D context, so the tests run every drawing against a fake one in Node. */
(function(root,factory){const A=factory();if(typeof module==='object'&&module.exports)module.exports=A;else root.RunArt=A;})(this,function(){
  'use strict';
  const TAU=Math.PI*2,INK='#0d0221';
  /* Skins: price in coins (the same prices are written in setup.sql lumi_run_buy). 0 and 1 are free.
     c: h hair, s skin, t top, T top shade, p trousers, o shoes, a accent. */
  const SKINS=[
    {id:0,name:'阿明',en:'Ming',price:0,hair:'short',c:{h:'#1f2340',s:'#f2c29b',t:'#2f8fff',T:'#1d5bd1',p:'#2b2f55',o:'#ff3b5c',a:'#05d9e8'}},
    {id:1,name:'小玲',en:'Ling',price:0,hair:'pony',c:{h:'#3a2230',s:'#f2c29b',t:'#ff6ec7',T:'#d43f9b',p:'#2b2f55',o:'#ffffff',a:'#f9c80e'}},
    {id:2,name:'飞毛腿',en:'Sprinter',price:80,hair:'short',hat:'cap',shorts:true,vest:true,c:{h:'#5a3328',s:'#d79a72',t:'#ff3b5c',T:'#c4203f',p:'#ffffff',o:'#ffffff',a:'#ff3b5c'}},
    {id:3,name:'猫猫',en:'Kitty',price:150,hair:'none',hat:'ears',tail:true,c:{h:'#ff9f1c',s:'#f2c29b',t:'#ff9f1c',T:'#e06d00',p:'#ffe8c2',o:'#7a3e2e',a:'#ffb3e6'}},
    {id:4,name:'忍者',en:'Ninja',price:220,hair:'spiky',hat:'band',c:{h:'#141029',s:'#f2c29b',t:'#232042',T:'#141029',p:'#232042',o:'#141029',a:'#ff2a6d'}},
    {id:5,name:'宇航员',en:'Astronaut',price:320,hair:'none',hat:'helmet',tank:true,c:{h:'#ffffff',s:'#e7ecf7',t:'#f3f6ff',T:'#b8c2dd',p:'#f3f6ff',o:'#8b9bb4',a:'#ff9f1c'}},
    {id:6,name:'骑士',en:'Knight',price:450,hair:'none',hat:'knight',cape:'#c4203f',metal:true,c:{h:'#d5dceb',s:'#aab4cc',t:'#cfd7e8',T:'#8e9ab5',p:'#6b7896',o:'#4a5470',a:'#ff2a6d'}},
    {id:7,name:'机器人',en:'Robot',price:600,hair:'none',hat:'robot',battery:true,metal:true,c:{h:'#9aa7c2',s:'#7d8aa6',t:'#9aa7c2',T:'#6b7896',p:'#4a5470',o:'#2b2f45',a:'#05d9e8'}},
    {id:8,name:'国王',en:'King',price:850,hair:'long',hat:'crown',cape:'#6a1fd1',fur:true,c:{h:'#9a5f2c',s:'#f2c29b',t:'#7b2ff7',T:'#5418c4',p:'#ffffff',o:'#f9c80e',a:'#f9c80e'}},
    {id:9,name:'黄金侠',en:'Golden',price:1500,hair:'spiky',hat:'band',cape:'#f9c80e',gold:true,c:{h:'#ffd23f',s:'#ffe58a',t:'#f9c80e',T:'#e08e00',p:'#ff9f1c',o:'#fff3a6',a:'#ffffff'}},
  ];
  const DOOR=['#ff2a6d','#05d9e8','#f9c80e','#39ff14','#b967ff'];        // A pink, B cyan, C yellow, D green, E purple
  const LITE=['#ffc2dc','#dafcff','#fff4b8','#d6ffc8','#efdcff'];
  const CAR=['#ff2a6d','#05d9e8','#f9c80e'];
  const PWC={magnet:'#ff2a6d',shield:'#05d9e8',rocket:'#ff9f1c',x2:'#f9c80e'};
  const FONT='Orbitron,"Arial Black",Arial,sans-serif';

  /* ---------------- little helpers ---------------- */
  function rr(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
  function ell(g,x,y,rx,ry){g.moveTo(x+rx,y);g.ellipse(x,y,Math.max(1e-4,rx),Math.max(1e-4,ry),0,0,TAU);}
  function lin(g,x0,y0,x1,y1,stops){const gr=g.createLinearGradient(x0,y0,x1,y1);stops.forEach((c,i)=>gr.addColorStop(i/(stops.length-1),c));return gr;}
  /* a neon tube along the current path: coloured with a glow, then a pale core (u = device pixels per metre) */
  function tube(g,u,col,lite,w,path){
    g.save();g.lineCap='round';g.lineJoin='round';g.beginPath();path();
    g.shadowColor=col;g.shadowBlur=Math.max(2,0.28*u);g.strokeStyle=col;g.lineWidth=w;g.stroke();
    g.shadowBlur=0;g.strokeStyle=lite;g.lineWidth=w*0.38;g.stroke();g.restore();
  }
  /* fill the current path, then outline it in ink */
  function paint(g,fill,ol){g.fillStyle=fill;g.fill();if(ol){g.strokeStyle=INK;g.lineWidth=ol;g.stroke();}}
  /* big text inside a box in metres (canvas fonts want whole pixels, so draw it 100× smaller) */
  function text(g,t,x,y,size,col,lite,u,weight=900){
    g.save();g.translate(x,y);g.scale(0.01,0.01);g.font=`${weight} ${Math.round(size*100)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';
    g.shadowColor=col;g.shadowBlur=Math.max(3,0.35*u);g.fillStyle=col;g.fillText(t,0,0);
    g.shadowBlur=0;g.fillStyle=lite;g.globalAlpha=0.85;g.scale(0.92,0.92);g.fillText(t,0,0);g.restore();
  }

  /* ---------------- the runner (seen from behind) ----------------
     o: {x, y (the feet), k (pixels per metre), pose: run|jump|fall|slide|flat, ph (run cycle, radians), lean (−1…1), t (ms)} */
  function runPose(ph){
    const a=Math.sin(ph),lift=i=>Math.max(0,i*a);
    const legs=[-1,1].map(i=>{const l=lift(i);return {i,l,hx:i*0.12,kx:i*0.16,ky:-0.5-l*0.22,fx:i*0.13,fy:-0.06-l*0.4};});
    const arms=[-1,1].map(i=>{const s=-i*a;return {i,s,ex:i*0.37,ey:0.3-s*0.05,hx:i*(0.33+(s<0?-s*0.07:0)),hy:0.5-s*0.22};});
    return {hip:-0.92,sh:-1.38,head:-1.63,bob:-0.035*(1-Math.abs(a)),legs,arms};
  }
  const POSES={
    jump:()=>({hip:-0.95,sh:-1.42,head:-1.67,bob:0,
      legs:[{i:-1,l:0.8,hx:-0.12,kx:-0.2,ky:-0.68,fx:-0.15,fy:-0.36},{i:1,l:0.5,hx:0.12,kx:0.19,ky:-0.6,fx:0.15,fy:-0.24}],
      arms:[{i:-1,s:0,ex:-0.45,ey:0.0,hx:-0.5,hy:-0.22},{i:1,s:0,ex:0.45,ey:0.0,hx:0.5,hy:-0.22}]}),
    fall:()=>({hip:-0.92,sh:-1.38,head:-1.63,bob:0,
      legs:[{i:-1,l:0.1,hx:-0.12,kx:-0.17,ky:-0.48,fx:-0.18,fy:-0.08},{i:1,l:0.25,hx:0.12,kx:0.17,ky:-0.52,fx:0.17,fy:-0.14}],
      arms:[{i:-1,s:0,ex:-0.47,ey:0.12,hx:-0.6,hy:0.1},{i:1,s:0,ex:0.47,ey:0.12,hx:0.6,hy:0.1}]}),
    slide:()=>({hip:-0.4,sh:-0.8,head:-1.02,bob:0,
      legs:[{i:-1,l:0,hx:-0.13,kx:-0.32,ky:-0.3,fx:-0.42,fy:-0.07},{i:1,l:0,hx:0.13,kx:0.32,ky:-0.3,fx:0.42,fy:-0.07}],
      arms:[{i:-1,s:0,ex:-0.4,ey:0.22,hx:-0.5,hy:0.38},{i:1,s:0,ex:0.4,ey:0.22,hx:0.5,hy:0.38}]}),
  };
  function runner(g,id,o){
    const K=SKINS[id]||SKINS[0],c=K.c,pose=o.pose||'run',t=o.t||0,ph=o.ph||0;
    const P=pose==='run'||pose==='flat'?runPose(pose==='flat'?Math.PI/2:ph):POSES[pose]();
    const OL=0.045,up=P.bob;
    g.save();g.translate(o.x,o.y);g.scale(o.k,o.k);
    if(pose==='flat')g.scale(1.5,0.42);
    g.rotate((o.lean||0)*0.2);
    g.lineCap='round';g.lineJoin='round';
    const sh=P.sh+up,hip=P.hip+up,head=P.head+up;
    const limb=(pts,w,col)=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
      g.strokeStyle=INK;g.lineWidth=w+OL*2;g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke();};
    // a soft glow behind the body in the accent colour, so the runner stands out on the dark road
    // legs: the one lifted more is nearer the camera, so it is drawn last
    const legs=[...P.legs].sort((a,b)=>a.l-b.l);
    for(const L of legs){
      const pts=[L.hx,hip+0.05,L.kx,L.ky,L.fx,L.fy-0.05];
      if(K.shorts){limb(pts,0.17,c.s);limb([L.hx,hip+0.05,(L.hx+L.kx)/2,(hip+L.ky)/2],0.21,c.p);}
      else limb(pts,0.19,c.p);
      // shoe: the sole shows when the foot kicks back towards us
      g.beginPath();ell(g,L.fx,L.fy,0.12,0.075+L.l*0.035);paint(g,c.o,OL);
      if(L.l>0.15){g.beginPath();ell(g,L.fx,L.fy+0.02,0.085,0.03+L.l*0.02);g.fillStyle='rgba(255,255,255,.55)';g.fill();}
    }
    if(K.tail){const w=Math.sin(t/180)*0.08;g.beginPath();g.moveTo(0.05,hip+0.02);g.bezierCurveTo(0.35,hip+0.05,0.42+w,hip-0.25,0.3+w,hip-0.45);
      g.strokeStyle=INK;g.lineWidth=0.13;g.stroke();g.strokeStyle=c.t;g.lineWidth=0.09;g.stroke();
      g.beginPath();ell(g,0.3+w,hip-0.45,0.055,0.055);paint(g,c.p,0.03);}
    // trousers top
    g.beginPath();rr(g,-0.24,hip-0.06,0.48,0.2,0.08);paint(g,c.p,OL);
    // arms: the one swinging forward goes behind the body
    const arm=A=>{const ox=A.i*0.25,oy=sh+0.08;
      const sleeve=K.vest?c.s:c.t;limb([ox,oy,A.ex,sh+A.ey],0.15,sleeve);limb([A.ex,sh+A.ey,A.hx,sh+A.hy],0.13,K.metal?c.T:c.s);
      g.beginPath();ell(g,A.hx,sh+A.hy,0.075,0.075);paint(g,K.metal?c.T:K.hat==='helmet'?'#ffffff':c.s,OL*0.8);};
    const back=P.arms.filter(A=>A.s>0.05),front=P.arms.filter(A=>A.s<=0.05);
    back.forEach(arm);
    // body
    const body=()=>{g.beginPath();g.moveTo(-0.2,sh-0.02);g.quadraticCurveTo(-0.31,sh,-0.31,sh+0.13);g.lineTo(-0.24,hip+0.04);
      g.quadraticCurveTo(0,hip+0.1,0.24,hip+0.04);g.lineTo(0.31,sh+0.13);g.quadraticCurveTo(0.31,sh,0.2,sh-0.02);g.closePath();};
    body();
    g.fillStyle=K.gold?lin(g,-0.3,sh,0.3,hip,['#fff3a6','#f9c80e','#e08e00']):K.metal?lin(g,-0.3,sh,0.3,hip,['#ffffff',c.t,c.T]):c.t;g.fill();
    g.save();g.clip();g.fillStyle=c.T;g.globalAlpha=0.55;g.beginPath();g.moveTo(0.12,sh-0.1);g.quadraticCurveTo(0.05,(sh+hip)/2,0.16,hip+0.15);g.lineTo(0.4,hip+0.15);g.lineTo(0.4,sh-0.1);g.fill();
    // a neon stripe across the back
    g.globalAlpha=0.9;g.fillStyle=c.a;g.fillRect(-0.4,sh+0.16,0.8,0.045);g.restore();
    body();g.strokeStyle=INK;g.lineWidth=OL;g.stroke();
    if(K.vest){g.beginPath();g.moveTo(-0.13,sh-0.01);g.lineTo(-0.1,sh+0.12);g.moveTo(0.13,sh-0.01);g.lineTo(0.1,sh+0.12);g.strokeStyle=c.T;g.lineWidth=0.03;g.stroke();}
    if(K.tank){for(const x of [-0.17,0.02]){g.beginPath();rr(g,x,sh+0.03,0.15,0.42,0.07);paint(g,lin(g,x,0,x+0.15,0,['#ffffff','#c9d1e6']),OL*0.8);
      g.beginPath();rr(g,x+0.02,sh+0.0,0.11,0.07,0.03);paint(g,c.a,OL*0.6);}}
    if(K.battery){g.beginPath();rr(g,-0.12,sh+0.08,0.24,0.36,0.05);paint(g,'#2b2f45',OL*0.8);
      const lv=0.5+0.5*Math.sin(t/300);g.save();g.shadowColor=c.a;g.shadowBlur=8;g.fillStyle=c.a;g.globalAlpha=0.6+0.4*lv;
      for(let j=0;j<3;j++)g.fillRect(-0.08,sh+0.34-j*0.1,0.16,0.07);g.restore();}
    if(K.cape){const w=Math.sin(t/140)*0.04,w2=Math.cos(t/170)*0.05;
      g.beginPath();g.moveTo(-0.27,sh+0.02);g.quadraticCurveTo(0,sh-0.04,0.27,sh+0.02);g.lineTo(0.4+w,-0.38+w2);
      g.quadraticCurveTo(0.2,-0.3,0,-0.37+w);g.quadraticCurveTo(-0.2,-0.3,-0.4-w,-0.38-w2);g.closePath();
      paint(g,lin(g,0,sh,0,-0.3,[K.cape,K.gold?'#e08e00':shade(K.cape)]),OL);
      g.save();g.clip();g.fillStyle='rgba(255,255,255,.12)';g.fillRect(-0.06,sh,0.05,1);g.fillRect(0.12,sh,0.04,1);g.restore();
      if(K.fur){g.beginPath();rr(g,-0.3,sh-0.05,0.6,0.11,0.05);paint(g,'#ffffff',OL*0.7);g.fillStyle=INK;for(const x of [-0.18,0,0.18]){g.beginPath();ell(g,x,sh+0.005,0.015,0.025);g.fill();}}}
    front.forEach(arm);
    // neck, ears, head
    if(K.hat!=='helmet'&&K.hat!=='robot'){g.beginPath();rr(g,-0.075,sh-0.12,0.15,0.16,0.04);paint(g,c.s,OL);
      for(const i of [-1,1]){g.beginPath();ell(g,i*0.215,head+0.02,0.055,0.075);paint(g,c.s,OL);}
      g.beginPath();ell(g,0,head,0.22,0.22);paint(g,c.s,OL);}
    hair(g,K,c,head,sh,t,OL);
    if(K.gold){g.save();g.globalCompositeOperation='lighter';g.fillStyle='#fff3a6';
      for(let j=0;j<3;j++){const a=t/400+j*2.1,r=0.45+0.1*Math.sin(t/230+j),x=Math.cos(a)*r,y=(sh+hip)/2+Math.sin(a)*r*0.9,s=0.05+0.04*Math.abs(Math.sin(t/150+j));
        g.beginPath();g.moveTo(x,y-s*2);g.lineTo(x+s*0.5,y);g.lineTo(x,y+s*2);g.lineTo(x-s*0.5,y);g.closePath();g.moveTo(x-s*2,y);g.lineTo(x,y+s*0.5);g.lineTo(x+s*2,y);g.lineTo(x,y-s*0.5);g.closePath();g.fill();}
      g.restore();}
    g.restore();
  }
  function shade(hex){const n=parseInt(hex.slice(1),16),f=0.62;return '#'+[n>>16,n>>8&255,n&255].map(v=>Math.round(v*f).toString(16).padStart(2,'0')).join('');}
  function hair(g,K,c,head,sh,t,OL){
    const cap=(r,col)=>{g.beginPath();g.arc(0,head,r,Math.PI*0.92,Math.PI*2.08);g.quadraticCurveTo(0.12,head+0.26,0,head+0.25);g.quadraticCurveTo(-0.12,head+0.26,Math.cos(Math.PI*0.92)*r,head+Math.sin(Math.PI*0.92)*r);g.closePath();paint(g,col,OL);};
    const shine=r=>{g.beginPath();g.arc(0,head,r*0.72,Math.PI*1.15,Math.PI*1.45);g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=0.04;g.stroke();};
    if(K.hair==='long'){g.beginPath();g.moveTo(-0.24,head);g.quadraticCurveTo(-0.3,sh+0.1,-0.3,sh+0.24);g.quadraticCurveTo(-0.15,sh+0.2,0,sh+0.26);g.quadraticCurveTo(0.15,sh+0.2,0.3,sh+0.24);g.quadraticCurveTo(0.3,sh+0.1,0.24,head);g.closePath();paint(g,c.h,OL);
      g.beginPath();for(const x of [-0.14,0,0.14]){g.moveTo(x*0.6,head+0.1);g.quadraticCurveTo(x,sh,x*1.1,sh+0.18);}g.strokeStyle='rgba(13,2,33,.3)';g.lineWidth=0.025;g.stroke();}
    if(K.hair==='short'||K.hair==='pony'||K.hair==='long'||K.hair==='spiky'){
      if(K.hair==='spiky'){g.beginPath();for(const [x,y,a] of [[-0.2,-0.05,-2.3],[-0.1,-0.2,-1.9],[0.05,-0.24,-1.5],[0.17,-0.15,-1.1],[0.23,0.0,-0.7]]){const X=x+Math.cos(a)*0.13,Y=head+y+Math.sin(a)*0.13;g.moveTo(x-0.07,head+y+0.05);g.lineTo(X,Y);g.lineTo(x+0.07,head+y+0.05);}paint(g,c.h,OL);}
      cap(0.235,c.h);shine(0.235);
      if(K.hair==='pony'){const w=Math.sin(t/160)*0.07;g.beginPath();g.moveTo(-0.08,head-0.04);g.quadraticCurveTo(-0.16+w,head+0.26,w*1.7,head+0.56);g.quadraticCurveTo(0.15+w,head+0.26,0.08,head-0.04);g.closePath();paint(g,c.h,OL);
        g.beginPath();g.moveTo(-0.02,head+0.05);g.quadraticCurveTo(w*0.6,head+0.3,w*1.4,head+0.48);g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=0.03;g.stroke();
        g.beginPath();ell(g,0,head-0.04,0.075,0.05);paint(g,c.a,OL*0.7);}
    }
    if(K.hat==='cap'){g.beginPath();g.arc(0,head-0.01,0.245,Math.PI,TAU);g.closePath();paint(g,c.a,OL);
      g.beginPath();g.arc(0,head+0.02,0.07,Math.PI,TAU);g.closePath();paint(g,c.h,OL*0.6);
      g.beginPath();rr(g,-0.2,head+0.01,0.4,0.075,0.03);paint(g,c.T,OL);}
    if(K.hat==='ears'){for(const i of [-1,1]){g.beginPath();g.moveTo(i*0.23,head-0.08);g.lineTo(i*0.21,head-0.43);g.lineTo(i*0.04,head-0.22);g.closePath();paint(g,c.t,OL);
        g.beginPath();g.moveTo(i*0.2,head-0.13);g.lineTo(i*0.19,head-0.34);g.lineTo(i*0.09,head-0.22);g.closePath();g.fillStyle=c.a;g.fill();}
      g.beginPath();ell(g,0,head+0.01,0.27,0.26);paint(g,c.t,OL);g.beginPath();g.moveTo(0,head-0.25);g.lineTo(0,head+0.25);g.strokeStyle=c.T;g.lineWidth=0.03;g.stroke();}
    if(K.hat==='band'){const w=Math.sin(t/120)*0.05,w2=Math.sin(t/120+1)*0.05;
      g.save();g.beginPath();ell(g,0,head,0.245,0.245);g.clip();g.fillStyle=c.a;g.fillRect(-0.3,head-0.09,0.6,0.085);g.restore();
      for(const [dx,ww] of [[-0.07,w],[0.08,w2]]){g.beginPath();g.moveTo(0.0,head-0.05);g.quadraticCurveTo(dx*1.5+ww,head+0.2,dx*2.2+ww*2.5,head+0.5);
        g.strokeStyle=INK;g.lineWidth=0.08;g.stroke();g.strokeStyle=c.a;g.lineWidth=0.05;g.stroke();}
      g.beginPath();ell(g,0,head-0.05,0.055,0.045);paint(g,c.a,OL*0.6);}
    if(K.hat==='helmet'){g.beginPath();ell(g,0,head+0.24,0.24,0.06);paint(g,'#b8c2dd',OL);
      g.beginPath();ell(g,0,head-0.01,0.29,0.29);paint(g,lin(g,-0.3,head-0.3,0.3,head+0.3,['#ffffff','#e7ecf7','#aab4cc']),OL);
      g.beginPath();g.arc(0,head-0.01,0.2,Math.PI*1.1,Math.PI*1.4);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=0.04;g.stroke();
      if(Math.floor(t/400)%2){g.save();g.shadowColor=c.a;g.shadowBlur=8;g.beginPath();ell(g,0,head-0.29,0.035,0.035);g.fillStyle=c.a;g.fill();g.restore();}}
    if(K.hat==='knight'){g.beginPath();ell(g,0,head,0.25,0.25);paint(g,lin(g,-0.25,0,0.25,0,['#ffffff',c.t,c.T]),OL);
      g.beginPath();g.moveTo(0,head-0.25);g.lineTo(0,head+0.25);g.strokeStyle=c.T;g.lineWidth=0.04;g.stroke();
      const w=Math.sin(t/150)*0.04;g.beginPath();g.moveTo(-0.05,head-0.24);g.quadraticCurveTo(0.1+w,head-0.1,0.06+w,head+0.32);g.quadraticCurveTo(-0.08+w,head+0.05,-0.05,head-0.24);g.closePath();paint(g,c.a,OL);}
    if(K.hat==='robot'){g.beginPath();g.moveTo(0,head-0.22);g.lineTo(0,head-0.42);g.strokeStyle=INK;g.lineWidth=0.05;g.stroke();
      g.save();g.shadowColor=c.a;g.shadowBlur=10;g.beginPath();ell(g,0,head-0.44,0.055,0.055);g.fillStyle=c.a;g.fill();g.restore();
      g.beginPath();rr(g,-0.23,head-0.22,0.46,0.43,0.09);paint(g,lin(g,-0.23,0,0.23,0,['#c9d1e6',c.t,c.T]),OL);
      g.fillStyle=c.T;for(const i of [-1,1]){g.beginPath();ell(g,i*0.25,head,0.04,0.07);g.fill();}
      g.fillStyle='rgba(13,2,33,.35)';g.fillRect(-0.14,head-0.08,0.28,0.025);g.fillRect(-0.14,head+0.0,0.28,0.025);}
    if(K.hat==='crown'){g.beginPath();g.moveTo(-0.17,head-0.13);g.lineTo(-0.19,head-0.33);g.lineTo(-0.09,head-0.22);g.lineTo(0,head-0.37);g.lineTo(0.09,head-0.22);g.lineTo(0.19,head-0.33);g.lineTo(0.17,head-0.13);g.closePath();
      paint(g,lin(g,0,head-0.37,0,head-0.13,['#fff3a6','#f9c80e','#e08e00']),OL);
      for(const [x,col] of [[-0.1,'#ff2a6d'],[0,'#05d9e8'],[0.1,'#ff2a6d']]){g.beginPath();ell(g,x,head-0.17,0.025,0.025);g.fillStyle=col;g.fill();}}
  }

  /* ---------------- things on the road: box sizes in metres; each paints itself inside its box ---------------- */
  const PAD=0.35;
  const BOX={door:[2,3],cube:[1.5,1.62],laserLow:[1.8,0.95],laserHigh:[1.8,2.3],hover:[1.9,1.45],wheel:[1.1,1.1],pod:[1.5,1.5],
    power:[0.95,0.95],palm:[2.4,4.8],sign:[2,4.7],pylon:[1.7,4.7],gate:[7.4,4.5],finish:[6.4,1.7]};
  const P={
    door(g,u,i,off){
      const w=2,h=3,col=off?'#4a4566':DOOR[i%5],lite=off?'#7d7896':LITE[i%5];
      const arch=()=>{g.moveTo(0.14,h);g.lineTo(0.14,0.55);g.quadraticCurveTo(0.14,0.12,0.6,0.12);g.lineTo(w-0.6,0.12);g.quadraticCurveTo(w-0.14,0.12,w-0.14,0.55);g.lineTo(w-0.14,h);};
      g.beginPath();arch();g.closePath();g.fillStyle=lin(g,0,0,0,h,off?['#221a38','#0d0221']:['#2b0f54','#120430']);g.fill();
      if(!off){g.save();g.clip();const rg=g.createRadialGradient(w/2,h*0.42,0.1,w/2,h*0.42,1.5);rg.addColorStop(0,col);rg.addColorStop(1,'rgba(13,2,33,0)');g.globalAlpha=0.32;g.fillStyle=rg;g.fillRect(0,0,w,h);
        g.globalAlpha=0.07;g.fillStyle='#ffffff';for(let y=0.3;y<h;y+=0.14)g.fillRect(0,y,w,0.04);g.restore();}
      tube(g,u,col,lite,0.15,arch);
      if(off){g.save();g.strokeStyle=col;g.lineWidth=0.15;g.lineCap='round';g.beginPath();arch();g.stroke();g.restore();}
      text(g,'ABCDE'[i%5],w/2,h*0.5,1.35,col,lite,off?0:u);
      if(off)tube(g,u,'#ff2a6d','#ffc2dc',0.16,()=>{g.moveTo(0.45,0.9);g.lineTo(w-0.45,h-0.6);g.moveTo(w-0.45,0.9);g.lineTo(0.45,h-0.6);});
    },
    cube(g,u){
      const w=1.5,h=1.62,t=0.37,col='#05d9e8';
      const top=()=>{g.moveTo(0.2,0);g.lineTo(w-0.2,0);g.lineTo(w,t);g.lineTo(0,t);g.closePath();};
      const front=()=>{g.rect(0,t,w,h-t);};
      g.beginPath();front();g.fillStyle=lin(g,0,t,0,h,['rgba(5,217,232,.42)','rgba(43,15,84,.85)']);g.fill();
      g.beginPath();top();g.fillStyle='rgba(209,247,255,.45)';g.fill();
      g.save();g.beginPath();front();g.clip();g.strokeStyle='rgba(209,247,255,.18)';g.lineWidth=0.03;g.beginPath();
      for(let x=0.25;x<w;x+=0.25){g.moveTo(x,t);g.lineTo(x,h);}for(let y=t+0.25;y<h;y+=0.25){g.moveTo(0,y);g.lineTo(w,y);}g.stroke();g.restore();
      tube(g,u,col,'#dafcff',0.07,()=>{top();front();});
      tube(g,u,'#ff2a6d','#ffc2dc',0.08,()=>{const cx=w/2,cy=t+(h-t)/2,r=0.34;g.moveTo(cx,cy-r);g.lineTo(cx+r,cy);g.lineTo(cx,cy+r);g.lineTo(cx-r,cy);g.closePath();});
    },
    laserLow(g,u){
      const w=1.8,h=0.95;
      for(const x of [0.04,w-0.22]){g.beginPath();rr(g,x,0.22,0.18,h-0.22,0.05);paint(g,lin(g,x,0,x+0.18,0,['#5b4f8a','#2b2f55']),0.03);
        g.save();g.shadowColor='#ff2a6d';g.shadowBlur=0.3*u;g.beginPath();rr(g,x+0.02,0.14,0.14,0.12,0.04);g.fillStyle='#ff6ec7';g.fill();g.restore();}
      const y=0.5;tube(g,u,'#ff2a6d','#ffffff',0.13,()=>{g.moveTo(0.2,y);g.lineTo(w-0.2,y);});
      tube(g,u,'#ff2a6d','#ffc2dc',0.05,()=>{g.moveTo(0.2,y+0.2);g.lineTo(w-0.2,y+0.2);});
    },
    laserHigh(g,u){
      const w=1.8,h=2.3;
      for(const x of [0.03,w-0.23]){g.beginPath();rr(g,x,0.1,0.2,h-0.1,0.06);paint(g,lin(g,x,0,x+0.2,0,['#5b4f8a','#2b2f55']),0.03);
        g.save();g.shadowColor='#f9c80e';g.shadowBlur=0.3*u;g.fillStyle='#fff4b8';for(const y of [0.3,0.7,1.1])g.fillRect(x+0.06,y,0.08,0.18);g.restore();}
      tube(g,u,'#f9c80e','#ffffff',0.16,()=>{g.moveTo(0.22,0.82);g.lineTo(w-0.22,0.82);});
      tube(g,u,'#f9c80e','#fff4b8',0.06,()=>{g.moveTo(0.22,1.08);g.lineTo(w-0.22,1.08);});
    },
    hover(g,u,ci,lit){
      const w=1.9,col=CAR[ci%3];
      // the glow under it (it floats)
      g.save();const rg=g.createRadialGradient(w/2,1.32,0.05,w/2,1.32,0.95);rg.addColorStop(0,col);rg.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=0.6;g.fillStyle=rg;g.beginPath();ell(g,w/2,1.32,0.95,0.14);g.fill();g.restore();
      // body
      g.beginPath();g.moveTo(0.12,1.15);g.lineTo(0.05,0.72);g.quadraticCurveTo(0.08,0.5,0.32,0.46);g.lineTo(w-0.32,0.46);g.quadraticCurveTo(w-0.08,0.5,w-0.05,0.72);g.lineTo(w-0.12,1.15);g.quadraticCurveTo(w/2,1.24,0.12,1.15);g.closePath();
      paint(g,lin(g,0,0.46,0,1.2,[LITE[ci%3],col,shade(col)]),0.035);
      // cabin and windscreen
      g.beginPath();g.moveTo(0.36,0.5);g.lineTo(0.5,0.12);g.quadraticCurveTo(w/2,0.04,w-0.5,0.12);g.lineTo(w-0.36,0.5);g.closePath();paint(g,lin(g,0,0.08,0,0.5,['#3d1a78','#0d0221']),0.035);
      g.beginPath();g.moveTo(0.58,0.44);g.lineTo(0.72,0.17);g.lineTo(0.86,0.17);g.lineTo(0.72,0.44);g.closePath();g.fillStyle='rgba(209,247,255,.35)';g.fill();
      // headlights and the grille
      for(const x of [0.38,w-0.38]){g.save();g.shadowColor='#fff4b8';g.shadowBlur=(lit?0.6:0.3)*u;g.beginPath();ell(g,x,0.8,0.19,0.09);g.fillStyle=lit?'#ffffff':'#fff4b8';g.fill();g.restore();}
      g.save();g.shadowColor=col;g.shadowBlur=0.2*u;g.strokeStyle=INK;g.lineWidth=0.05;g.beginPath();g.moveTo(0.7,0.95);g.lineTo(w-0.7,0.95);g.moveTo(0.75,1.04);g.lineTo(w-0.75,1.04);g.stroke();g.restore();
    },
    wheel(g,u){
      const c=0.55;
      g.beginPath();ell(g,c,c,0.5,0.5);paint(g,'#1a1030',0.04);
      g.beginPath();ell(g,c,c,0.42,0.42);g.strokeStyle='#2b2148';g.lineWidth=0.05;g.stroke();
      tube(g,u,'#ff2a6d','#ffc2dc',0.06,()=>{g.arc(c,c,0.31,0,TAU);});
      g.strokeStyle='#ff6ec7';g.lineWidth=0.05;g.lineCap='round';g.beginPath();for(let k=0;k<5;k++){const a=k/5*TAU;g.moveTo(c,c);g.lineTo(c+Math.cos(a)*0.27,c+Math.sin(a)*0.27);}g.stroke();
      g.beginPath();ell(g,c,c,0.08,0.08);paint(g,'#ffc2dc',0.02);
    },
    pod(g,u){
      const w=1.5;
      g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,0.16);g.strokeStyle='#8b9bb4';g.lineWidth=0.05;g.stroke();g.beginPath();ell(g,w/2,0.05,0.08,0.05);g.strokeStyle='#8b9bb4';g.stroke();
      g.beginPath();rr(g,0.08,0.18,w-0.16,1.12,0.16);paint(g,lin(g,0,0,w,0,['#8a7fb3','#4a3f78','#2b2148']),0.04);
      g.save();g.beginPath();rr(g,0.08,0.18,w-0.16,1.12,0.16);g.clip();g.fillStyle='#f9c80e';g.shadowColor='#f9c80e';g.shadowBlur=0.25*u;
      for(let k=-2;k<4;k++){g.beginPath();g.moveTo(k*0.4,0.55);g.lineTo(k*0.4+0.2,0.55);g.lineTo(k*0.4+0.45,0.8);g.lineTo(k*0.4+0.25,0.8);g.closePath();g.fill();}g.restore();
      g.fillStyle='#d1f7ff';for(const [x,y] of [[0.22,0.3],[w-0.22,0.3],[0.22,1.18],[w-0.22,1.18]]){g.beginPath();ell(g,x,y,0.04,0.04);g.fill();}
      for(const x of [0.4,w-0.4]){g.save();g.shadowColor='#ff9f1c';g.shadowBlur=0.4*u;g.beginPath();ell(g,x,1.36,0.13,0.08);g.fillStyle='#ffd27a';g.fill();g.restore();}
    },
    power(g,u,k){
      const w=0.95,col=PWC[k];
      g.beginPath();rr(g,0.04,0.04,w-0.08,w-0.08,0.2);g.fillStyle='rgba(13,2,33,.78)';g.fill();
      tube(g,u,col,'#ffffff',0.07,()=>rr(g,0.04,0.04,w-0.08,w-0.08,0.2));
      const c=w/2;
      if(k==='magnet'){g.lineCap='butt';g.beginPath();g.arc(c,c-0.02,0.19,Math.PI,0);g.lineTo(c+0.19,c+0.2);g.moveTo(c-0.19,c-0.02);g.lineTo(c-0.19,c+0.2);g.strokeStyle='#ff2a6d';g.lineWidth=0.14;g.stroke();
        g.fillStyle='#ffffff';g.fillRect(c-0.26,c+0.12,0.14,0.1);g.fillRect(c+0.12,c+0.12,0.14,0.1);}
      if(k==='shield'){g.beginPath();g.moveTo(c,c-0.27);g.lineTo(c+0.22,c-0.18);g.quadraticCurveTo(c+0.2,c+0.16,c,c+0.28);g.quadraticCurveTo(c-0.2,c+0.16,c-0.22,c-0.18);g.closePath();
        paint(g,lin(g,0,c-0.27,0,c+0.28,['#dafcff','#05d9e8','#01809a']),0.03);g.beginPath();g.moveTo(c,c-0.2);g.lineTo(c,c+0.2);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=0.04;g.stroke();}
      if(k==='rocket'){g.save();g.translate(c,c);g.rotate(-0.6);g.beginPath();g.moveTo(0,-0.3);g.quadraticCurveTo(0.12,-0.15,0.1,0.14);g.lineTo(-0.1,0.14);g.quadraticCurveTo(-0.12,-0.15,0,-0.3);g.closePath();paint(g,'#ffffff',0.03);
        g.beginPath();ell(g,0,-0.07,0.045,0.045);g.fillStyle='#05d9e8';g.fill();g.fillStyle='#ff2a6d';g.beginPath();g.moveTo(-0.1,0.04);g.lineTo(-0.18,0.2);g.lineTo(-0.08,0.15);g.closePath();g.fill();g.beginPath();g.moveTo(0.1,0.04);g.lineTo(0.18,0.2);g.lineTo(0.08,0.15);g.closePath();g.fill();
        g.shadowColor='#ff9f1c';g.shadowBlur=0.3*u;g.beginPath();g.moveTo(-0.06,0.16);g.lineTo(0,0.34);g.lineTo(0.06,0.16);g.closePath();g.fillStyle='#ffd27a';g.fill();g.restore();}
      if(k==='x2')text(g,'×2',c,c+0.02,0.42,'#f9c80e','#fff4b8',u);
    },
    palm(g,u){
      const bx=1.1,tx=1.35,ty=1.35;
      tube(g,u,'#ff6ec7','#ffd6ec',0.11,()=>{g.moveTo(bx,4.8);g.quadraticCurveTo(bx-0.15,2.8,tx,ty);});
      g.strokeStyle='rgba(255,110,199,.6)';g.lineWidth=0.04;g.beginPath();for(let k=1;k<7;k++){const s=k/7,x=(1-s)*(1-s)*bx+2*(1-s)*s*(bx-0.15)+s*s*tx,y=(1-s)*(1-s)*4.8+2*(1-s)*s*2.8+s*s*ty;g.moveTo(x-0.1,y);g.lineTo(x+0.1,y+0.05);}g.stroke();
      for(const [ex,ey,cx,cy] of [[-1.05,0.9,-0.4,-0.35],[-0.75,1.75,-0.55,0.1],[1.05,0.95,0.45,-0.35],[0.8,1.8,0.6,0.1],[0.05,-0.25,-0.15,-0.4],[-0.1,1.6,0.05,0.5]])
        tube(g,u,'#05d9e8','#dafcff',0.08,()=>{g.moveTo(tx,ty);g.quadraticCurveTo(tx+cx,ty+cy,tx+ex,ty+ey);});
    },
    sign(g,u){
      g.beginPath();rr(g,0.92,1.5,0.16,3.2,0.05);paint(g,lin(g,0.92,0,1.08,0,['#5b4f8a','#2b2148']),0.03);
      g.beginPath();rr(g,0.12,0.2,1.76,1.4,0.16);g.fillStyle='rgba(13,2,33,.85)';g.fill();
      tube(g,u,'#ff2a6d','#ffc2dc',0.08,()=>rr(g,0.12,0.2,1.76,1.4,0.16));
      tube(g,u,'#f9c80e','#fff4b8',0.09,()=>{g.moveTo(1.12,0.42);g.lineTo(0.72,0.95);g.lineTo(1.05,0.95);g.lineTo(0.85,1.42);g.lineTo(1.3,0.82);g.lineTo(0.98,0.82);g.closePath();});
    },
    pylon(g,u){
      const L=[0.12,4.7],R=[1.58,4.7],T=[0.85,0.15];
      tube(g,u,'#39ff14','#d6ffc8',0.07,()=>{g.moveTo(...L);g.lineTo(...T);g.lineTo(...R);
        for(let k=1;k<6;k++){const s=k/6,ly=4.7-(4.7-0.15)*s,hw=0.73*(1-s);g.moveTo(0.85-hw,ly);g.lineTo(0.85+hw,ly);
          const s2=(k-1)/6,ly2=4.7-(4.7-0.15)*s2,hw2=0.73*(1-s2);g.moveTo(0.85-hw2,ly2);g.lineTo(0.85+hw,ly);}});
      g.save();g.shadowColor='#39ff14';g.shadowBlur=0.5*u;g.beginPath();ell(g,0.85,0.12,0.09,0.09);g.fillStyle='#ffffff';g.fill();g.restore();
    },
    gate(g,u){
      const w=7.4,h=4.5;
      for(const x of [0.15,w-0.75]){g.beginPath();rr(g,x,1.1,0.6,h-1.1,0.1);paint(g,lin(g,x,0,x+0.6,0,['#4a3f78','#2b2148','#190a3d']),0.04);
        tube(g,u,'#05d9e8','#dafcff',0.06,()=>{g.moveTo(x+0.2,1.4);g.lineTo(x+0.2,h-0.2);g.moveTo(x+0.4,1.4);g.lineTo(x+0.4,h-0.2);});}
      g.beginPath();rr(g,0.05,0.1,w-0.1,1.3,0.25);g.fillStyle=lin(g,0,0.1,0,1.4,['#2b0f54','#0d0221']);g.fill();
      tube(g,u,'#ff2a6d','#ffc2dc',0.1,()=>rr(g,0.05,0.1,w-0.1,1.3,0.25));
      text(g,'?',w/2,0.78,1.05,'#f9c80e','#fff4b8',u);
      for(const x of [1.5,w-1.5])text(g,'?',x,0.78,0.55,'#05d9e8','#dafcff',u);
    },
    finish(g,u){
      const w=6.4,h=1.7,s=0.2;
      g.beginPath();rr(g,0,0,w,h,0.2);g.fillStyle='#0d0221';g.fill();
      g.save();g.beginPath();rr(g,0,0,w,h,0.2);g.clip();for(let x=0,i=0;x<w;x+=s,i++)for(const [y,o] of [[0,0],[s,1],[h-2*s,0],[h-s,1]]){g.fillStyle=(i+o)%2?'#ffffff':'#2b0f54';g.fillRect(x,y,s,s);}g.restore();
      tube(g,u,'#05d9e8','#dafcff',0.08,()=>rr(g,0,0,w,h,0.2));
      text(g,'FINISH',w/2,h/2+0.02,0.72,'#39ff14','#d6ffc8',u);
    },
  };

  /* ---------------- drawn every frame ---------------- */
  /* the boulder that rolls after you, front view (rolling towards us): cx, cy centre, r radius (pixels), rot (radians),
     hot = angry after a wrong answer */
  const CRACKS=(()=>{let a=7;const rnd=()=>(a=(a*16807)%2147483647)/2147483647;const out=[];
    for(let k=0;k<9;k++){let p=(rnd()-0.5)*2.4,q=rnd()*TAU;const pts=[[p,q]];for(let j=0;j<6;j++){p+=(rnd()-0.5)*0.45;q+=0.12+rnd()*0.1;pts.push([Math.max(-1.35,Math.min(1.35,p)),q]);}out.push(pts);}
    const spots=[];for(let k=0;k<14;k++)spots.push([(rnd()-0.5)*2.6,rnd()*TAU,0.08+rnd()*0.12]);return {cracks:out,spots};})();
  function boulder(g,cx,cy,r,rot,t,hot){
    const sp=(p,q)=>{const a=q+rot,z=Math.cos(p)*Math.cos(a);return z>0.02?[cx+r*Math.sin(p),cy+r*Math.cos(p)*Math.sin(a),z]:null;};
    g.save();
    g.beginPath();ell(g,cx,cy,r,r);const gr=g.createRadialGradient(cx-r*0.35,cy-r*0.45,r*0.08,cx,cy,r);
    gr.addColorStop(0,'#7a6a9e');gr.addColorStop(0.5,'#43345f');gr.addColorStop(1,'#150b28');g.fillStyle=gr;g.fill();
    g.clip();
    // rocky dents (they roll with it)
    for(const [p,q,s] of CRACKS.spots){const v=sp(p,q);if(!v)continue;g.beginPath();ell(g,v[0],v[1],r*s*Math.max(0.3,Math.cos(p)),r*s*v[2]);g.fillStyle='rgba(13,2,33,.32)';g.fill();
      g.beginPath();ell(g,v[0]-r*s*0.25,v[1]-r*s*0.25*v[2],r*s*0.5*Math.cos(p),r*s*0.35*v[2]);g.fillStyle='rgba(255,255,255,.06)';g.fill();}
    // glowing lava cracks
    g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
    const crackCol=hot?'255,60,40':'255,42,109';
    for(const [w,a] of [[r*0.09,0.25],[r*0.035,0.9]]){g.lineWidth=w;g.strokeStyle=`rgba(${crackCol},${a})`;g.beginPath();
      for(const pts of CRACKS.cracks){let pen=false;for(const [p,q] of pts){const v=sp(p,q);if(!v){pen=false;continue;}if(pen)g.lineTo(v[0],v[1]);else{g.moveTo(v[0],v[1]);pen=true;}}}g.stroke();}
    g.lineWidth=r*0.012;g.strokeStyle='rgba(255,230,240,.8)';g.stroke();
    g.globalCompositeOperation='source-over';
    // rim light
    g.restore();g.save();
    g.beginPath();ell(g,cx,cy,r*0.985,r*0.985);g.lineWidth=r*0.035;g.strokeStyle=hot?'rgba(255,80,60,.75)':'rgba(255,42,109,.55)';g.stroke();
    // angry eyes and brows (they stay in front)
    const ey=cy-r*0.12,ex=r*0.3,pulse=0.75+0.25*Math.sin(t/90);
    for(const i of [-1,1]){const x=cx+i*ex;
      g.save();g.shadowColor=hot?'#ff3b2e':'#ff2a6d';g.shadowBlur=r*0.18*pulse;
      g.beginPath();g.moveTo(x-r*0.15,ey-i*0);g.quadraticCurveTo(x,ey-r*0.11,x+r*0.15,ey);g.quadraticCurveTo(x,ey+r*0.13,x-r*0.15,ey);g.closePath();
      g.fillStyle=hot?'#ffd0c0':'#fff4b8';g.fill();g.restore();
      g.beginPath();ell(g,x+i*-r*0.03,ey+r*0.015,r*0.055,r*0.055);g.fillStyle=hot?'#c4001c':'#0d0221';g.fill();
      g.beginPath();g.moveTo(x-i*r*0.22,ey-r*0.06);g.lineTo(x+i*r*0.19,ey-r*0.2);g.lineTo(x+i*r*0.19,ey-r*0.29);g.lineTo(x-i*r*0.22,ey-r*0.15);g.closePath();g.fillStyle='#0d0221';g.fill();}
    // a grumpy mouth
    g.beginPath();g.moveTo(cx-r*0.18,cy+r*0.24);g.quadraticCurveTo(cx,cy+r*0.13,cx+r*0.18,cy+r*0.24);g.lineWidth=r*0.04;g.strokeStyle='#0d0221';g.lineCap='round';g.stroke();
    g.restore();
  }
  /* a gold coin turning around: x, y centre, r radius (pixels), spin (radians) */
  function coin(g,x,y,r,spin){
    const w=Math.max(0.14,Math.abs(Math.cos(spin)));
    g.save();g.translate(x,y);g.scale(w,1);
    g.beginPath();ell(g,0,0,r,r);g.fillStyle='#e08e00';g.fill();
    g.beginPath();ell(g,0,0,r*0.8,r*0.8);g.fillStyle=lin(g,0,-r,0,r,['#fff4b8','#f9c80e','#ff9f1c']);g.fill();
    if(w>0.4){g.beginPath();g.moveTo(0,-r*0.45);g.lineTo(r*0.14,-r*0.1);g.lineTo(r*0.45,0);g.lineTo(r*0.14,r*0.1);g.lineTo(0,r*0.45);g.lineTo(-r*0.14,r*0.1);g.lineTo(-r*0.45,0);g.lineTo(-r*0.14,-r*0.1);g.closePath();g.fillStyle='#fffbe0';g.fill();}
    g.restore();
  }

  return {SKINS,DOOR,LITE,CAR,PWC,INK,FONT,BOX,PAD,P,runner,boulder,coin,shade,rr,ell,lin,tube,text};
});
