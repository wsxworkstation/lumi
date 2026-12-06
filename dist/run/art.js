/* 霓虹冲刺 NEON DASH: every picture is drawn here in code, smooth (no pixels): neon tubes that glow, gradients, round
   shapes. (2026-12-06 the user: "can it be not pixel?" → picked 平滑霓虹, smooth neon.)
   - runner(): draws the student's rear-view sprite in each pose. Vector art is the fallback while its sheet loads.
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
    {id:10,name:'霓虹滑手',en:'Neon Skater',price:120,hair:'short',hat:'cap',shorts:true,outfit:'skater',c:{h:'#382658',s:'#b97758',t:'#34c6cf',T:'#167988',p:'#342454',o:'#ff826e',a:'#ffd3ad'}},
    {id:11,name:'电玩兔',en:'Arcade Hare',price:260,outfit:'hare',c:{h:'#783fbb',s:'#b9a7e8',t:'#8f51dd',T:'#553297',p:'#37305c',o:'#c5fb61',a:'#c5fb61'}},
    {id:12,name:'涂鸦手',en:'Street Tagger',price:380,outfit:'tagger',c:{h:'#a93a57',s:'#c38268',t:'#ea527b',T:'#962852',p:'#352544',o:'#d7faff',a:'#52f9e3'}},
    {id:13,name:'深海潜行者',en:'Abyss Diver',price:520,outfit:'diver',c:{h:'#336980',s:'#287481',t:'#154e67',T:'#142f4c',p:'#243550',o:'#2f7a85',a:'#62ffdb'}},
    {id:14,name:'脉冲车手',en:'Pulse Racer',price:780,outfit:'racer',c:{h:'#a33c20',s:'#423d55',t:'#ff853d',T:'#a53b21',p:'#392d52',o:'#ffc263',a:'#fff0a1'}},
    {id:15,name:'星环守卫',en:'Orbit Guard',price:1050,outfit:'orbit',c:{h:'#535b9c',s:'#b4b5e0',t:'#a4b8eb',T:'#5463a9',p:'#484479',o:'#c3e6ff',a:'#95ecff'}},
    {id:16,name:'数据快递员',en:'Data Courier',price:180,hair:'short',hat:'cap',outfit:'courier',c:{h:'#352653',s:'#b4775d',t:'#eec142',T:'#ae792b',p:'#253d58',o:'#79f0e0',a:'#8fffe8'}},
    {id:17,name:'霓虹狐',en:'Neon Fox',price:300,outfit:'fox',c:{h:'#dd6147',s:'#f19463',t:'#ff824e',T:'#ae4046',p:'#4b294a',o:'#ffe1bd',a:'#ffe29e'}},
    {id:18,name:'磁带 DJ',en:'Tape DJ',price:390,outfit:'dj',c:{h:'#ff58a2',s:'#965a49',t:'#6964e7',T:'#3e3788',p:'#27274a',o:'#f48ed4',a:'#86ffe5'}},
    {id:19,name:'冰川向导',en:'Glacier Guide',price:500,outfit:'glacier',c:{h:'#abddeb',s:'#cbe9ed',t:'#81c9e8',T:'#35668e',p:'#344a70',o:'#e2fbff',a:'#ff914f'}},
    {id:20,name:'晶核机师',en:'Crystal Pilot',price:620,outfit:'crystal',c:{h:'#8051b2',s:'#c3aee8',t:'#7044bd',T:'#38265c',p:'#342653',o:'#f2a8ff',a:'#ff93ee'}},
    {id:21,name:'云翼信使',en:'Cloudwing',price:740,hair:'pony',outfit:'cloud',c:{h:'#455d95',s:'#d29f88',t:'#79a7ed',T:'#4659a0',p:'#354170',o:'#ecfaff',a:'#b9f6ff'}},
    {id:22,name:'珊瑚猎手',en:'Reef Runner',price:850,outfit:'reef',c:{h:'#56b9a3',s:'#bbba73',t:'#f55764',T:'#963745',p:'#245c5e',o:'#73e6b7',a:'#8ff3ba'}},
    {id:23,name:'黑曜武士',en:'Obsidian Ronin',price:980,outfit:'ronin',c:{h:'#34334e',s:'#9290a6',t:'#494566',T:'#211d39',p:'#322940',o:'#765ca1',a:'#bd8eff'}},
    {id:24,name:'极光织者',en:'Aurora Weaver',price:1150,outfit:'aurora',c:{h:'#2e5e74',s:'#9570ac',t:'#358387',T:'#23445f',p:'#344364',o:'#cc79e8',a:'#8cffdf'}},
    {id:25,name:'日蚀机甲',en:'Eclipse Mech',price:1350,outfit:'eclipse',c:{h:'#605b80',s:'#b9946a',t:'#68648e',T:'#302941',p:'#372c4b',o:'#f3b455',a:'#ffd16b'}},
    {id:26,name:'烈焰凤凰',en:'Ember Phoenix',price:1800,outfit:'phoenix',legendary:true,c:{s:'#ed9c73',t:'#d94040',T:'#641b45',p:'#532547',o:'#ffc174',a:'#fff0ba'}},
    {id:27,name:'雷霆暴龙',en:'Thunder Rex',price:2200,outfit:'rex',legendary:true,c:{s:'#6781a9',t:'#5866cf',T:'#33255f',p:'#2a395a',o:'#ccff86',a:'#ebff80'}},
    {id:28,name:'冰冠女皇',en:'Glacier Empress',price:2600,outfit:'empress',legendary:true,c:{s:'#bceffd',t:'#93c7ed',T:'#38688d',p:'#485681',o:'#e5fcff',a:'#a9f8ff'}},
    {id:29,name:'全息幽影',en:'Holo Wraith',price:3000,outfit:'wraith',legendary:true,c:{s:'#95cabc',t:'#497e94',T:'#1d354d',p:'#2d3d5e',o:'#b1fff4',a:'#7fffe2'}},
    {id:30,name:'潮汐鲨王',en:'Tidal Shark',price:3500,outfit:'shark',legendary:true,c:{s:'#8cc3c0',t:'#398ca1',T:'#1d405f',p:'#264857',o:'#88f2e8',a:'#4fffea'}},
    {id:31,name:'翡翠龙卫',en:'Jade Dragon',price:4100,outfit:'jade',legendary:true,c:{s:'#c0b585',t:'#489964',T:'#244a43',p:'#2d584d',o:'#f1ca81',a:'#ffe7a0'}},
    {id:32,name:'电玩霸主',en:'Arcade Overlord',price:4700,outfit:'overlord',legendary:true,c:{s:'#8ba6c5',t:'#8c58cd',T:'#392966',p:'#3d2f66',o:'#ff8fab',a:'#ffb7e9'}},
    {id:33,name:'星云女王',en:'Nebula Queen',price:5400,outfit:'nebula',legendary:true,c:{s:'#b6acd7',t:'#9156bc',T:'#3b2b6b',p:'#4a3b76',o:'#cb9dff',a:'#ffe1ff'}},
    {id:34,name:'金曜法老',en:'Solar Pharaoh',price:6200,outfit:'pharaoh',legendary:true,c:{s:'#d3a063',t:'#ddaa48',T:'#6d431d',p:'#4a3252',o:'#f8cc62',a:'#fff2b1'}},
    {id:35,name:'奇点零号',en:'Singularity Zero',price:7200,outfit:'singularity',legendary:true,c:{s:'#7c89ac',t:'#485d85',T:'#29223c',p:'#30374f',o:'#bdeaff',a:'#e5f7ff'}},
  ];
  const DOOR=['#ff2a6d','#05d9e8','#f9c80e','#39ff14','#b967ff'];        // A pink, B cyan, C yellow, D green, E purple
  const LITE=['#ffc2dc','#dafcff','#fff4b8','#d6ffc8','#efdcff'];
  const CAR=['#ff2a6d','#05d9e8','#f9c80e'];
  const PWC={magnet:'#ff2a6d',shield:'#05d9e8',rocket:'#ff9f1c',x2:'#f9c80e',box:'#f9c80e',wave:'#b967ff',slow:'#39ff14',giant:'#ff6ec7',heart:'#ff2a6d'};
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
  // 3 × 2 atlas: alternating strides and passing step, then jump, fall and slide.
  const runnerSheets=new Map(),RUN_CELLS=[1,0,1,2],FRAME_W=144,FRAME_H=192,PX_PER_METRE=82;
  function setRunnerSheet(id,sheet){
    if(!SKINS[id]||sheet.width!==FRAME_W*3||sheet.height!==FRAME_H*2)return false;
    runnerSheets.set(id,sheet);return true;
  }
  function drawRunnerSheet(g,sheet,o){
    const pose=o.pose||'run',phase=o.ph||0;
    const frame=pose==='jump'?3:pose==='fall'?4:pose==='slide'?5:pose==='flat'?0
      :RUN_CELLS[(Math.floor(phase*4/TAU+0.5)%4+4)%4];
    const bob=pose==='run'?-0.025*Math.sin(phase)**2:0;
    g.save();g.translate(o.x,o.y);g.scale(o.k/PX_PER_METRE,o.k/PX_PER_METRE);
    if(pose==='flat')g.scale(1.5,0.42);
    g.rotate((o.lean||0)*0.2);
    g.drawImage(sheet,frame%3*FRAME_W,Math.floor(frame/3)*FRAME_H,FRAME_W,FRAME_H,
      -FRAME_W/2,-174+bob*PX_PER_METRE,FRAME_W,FRAME_H);
    g.restore();
  }
  function runner(g,id,o){
    const sheet=runnerSheets.get(id);
    if(sheet){drawRunnerSheet(g,sheet,o);return;}
    const K=SKINS[id]||SKINS[0],c=K.c,pose=o.pose||'run',t=o.t||0,ph=o.ph||0;
    const outfit=OUTFITS[K.outfit];
    const P=pose==='run'||pose==='flat'?runPose(pose==='flat'?Math.PI/2:ph):POSES[pose]();
    const OL=0.045,up=P.bob;
    g.save();g.translate(o.x,o.y);g.scale(o.k,o.k);
    if(pose==='flat')g.scale(1.5,0.42);
    g.rotate((o.lean||0)*0.2);
    g.lineCap='round';g.lineJoin='round';
    const sh=P.sh+up,hip=P.hip+up,head=P.head+up;
    const limb=(pts,w,col)=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
      g.strokeStyle=INK;g.lineWidth=w+OL*2;g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke();};
    if(outfit?.silhouette){g.save();g.translate(0,sh);outfit.silhouette(g,c,t,pose);g.restore();}
    // legs: the one lifted more is nearer the camera, so it is drawn last
    const legs=[...P.legs].sort((a,b)=>a.l-b.l);
    for(const L of legs){
      const pts=[L.hx,hip+0.05,L.kx,L.ky,L.fx,L.fy-0.05];
      if(K.shorts){limb(pts,0.17,c.s);limb([L.hx,hip+0.05,(L.hx+L.kx)/2,(hip+L.ky)/2],0.21,c.p);}
      else limb(pts,0.19,c.p);
      // shoe: the sole shows when the foot kicks back towards us
      g.beginPath();ell(g,L.fx,L.fy,0.12,0.075+L.l*0.035);paint(g,c.o,OL);
      if(L.l>0.15){g.beginPath();ell(g,L.fx,L.fy+0.02,0.085,0.03+L.l*0.02);g.fillStyle='rgba(255,255,255,.55)';g.fill();}
      if(K.legendary){
        g.save();g.translate(L.kx,L.ky);g.rotate(-Math.atan2(L.fx-L.kx,L.fy-L.ky));
        armorPlate(g,0,-0.025,0.184,0.205,c);g.restore();
      }
    }
    if(K.tail){const w=Math.sin(t/180)*0.08;g.beginPath();g.moveTo(0.05,hip+0.02);g.bezierCurveTo(0.35,hip+0.05,0.42+w,hip-0.25,0.3+w,hip-0.45);
      g.strokeStyle=INK;g.lineWidth=0.13;g.stroke();g.strokeStyle=c.t;g.lineWidth=0.09;g.stroke();
      g.beginPath();ell(g,0.3+w,hip-0.45,0.055,0.055);paint(g,c.p,0.03);}
    // trousers top
    g.beginPath();rr(g,-0.24,hip-0.06,0.48,0.2,0.08);paint(g,c.p,OL);
    // arms: the one swinging forward goes behind the body
    const arm=A=>{const ox=A.i*0.25,oy=sh+0.08;
      const sleeve=K.vest?c.s:c.t;limb([ox,oy,A.ex,sh+A.ey],0.15,sleeve);limb([A.ex,sh+A.ey,A.hx,sh+A.hy],0.13,K.metal?c.T:c.s);
      g.beginPath();ell(g,A.hx,sh+A.hy,0.075,0.075);paint(g,K.metal?c.T:K.hat==='helmet'?'#ffffff':c.s,OL*0.8);
      if(K.legendary){
        g.save();g.translate((A.ex+A.hx)/2,sh+(A.ey+A.hy)/2);g.rotate(-Math.atan2(A.hx-A.ex,A.hy-A.ey));
        armorPlate(g,0,0,0.15,0.142,c);g.restore();
      }};
    const back=P.arms.filter(A=>A.s>0.05),front=P.arms.filter(A=>A.s<=0.05);
    back.forEach(arm);
    // body
    const body=()=>{g.beginPath();g.moveTo(-0.2,sh-0.02);g.quadraticCurveTo(-0.31,sh,-0.31,sh+0.13);g.lineTo(-0.24,hip+0.04);
      g.quadraticCurveTo(0,hip+0.1,0.24,hip+0.04);g.lineTo(0.31,sh+0.13);g.quadraticCurveTo(0.31,sh,0.2,sh-0.02);g.closePath();};
    body();
    g.fillStyle=K.legendary?lin(g,-0.28,sh,0.28,hip,[c.a,c.t,c.T])
      :K.gold?lin(g,-0.3,sh,0.3,hip,['#fff3a6','#f9c80e','#e08e00']):K.metal?lin(g,-0.3,sh,0.3,hip,['#ffffff',c.t,c.T]):c.t;g.fill();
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
    if(outfit){g.save();g.translate(0,sh);outfit.back(g,c,t);g.restore();}
    front.forEach(arm);
    // neck, ears, head
    if(outfit?.head){g.save();g.translate(0,head);outfit.head(g,c,t);g.restore();}
    else{
      if(K.hat!=='helmet'&&K.hat!=='robot'){g.beginPath();rr(g,-0.075,sh-0.12,0.15,0.16,0.04);paint(g,c.s,OL);
        for(const i of [-1,1]){g.beginPath();ell(g,i*0.215,head+0.02,0.055,0.075);paint(g,c.s,OL);}
        g.beginPath();ell(g,0,head,0.22,0.22);paint(g,c.s,OL);}
      hair(g,K,c,head,sh,t,OL);
    }
    if(K.gold){g.save();g.globalCompositeOperation='lighter';g.fillStyle='#fff3a6';
      for(let j=0;j<3;j++){const a=t/400+j*2.1,r=0.45+0.1*Math.sin(t/230+j),x=Math.cos(a)*r,y=(sh+hip)/2+Math.sin(a)*r*0.9,s=0.05+0.04*Math.abs(Math.sin(t/150+j));
        g.beginPath();g.moveTo(x,y-s*2);g.lineTo(x+s*0.5,y);g.lineTo(x,y+s*2);g.lineTo(x-s*0.5,y);g.closePath();g.moveTo(x-s*2,y);g.lineTo(x,y+s*0.5);g.lineTo(x+s*2,y);g.lineTo(x,y-s*0.5);g.closePath();g.fill();}
      g.restore();}
    g.restore();
  }
  function shade(hex){const n=parseInt(hex.slice(1),16),f=0.62;return '#'+[n>>16,n>>8&255,n&255].map(v=>Math.round(v*f).toString(16).padStart(2,'0')).join('');}
  // Accessories use the same shoulder and head joints as the original skins.
  function panel(g,x,y,w,h,r,col,outline=0.035){
    g.beginPath();rr(g,x,y,w,h,r);paint(g,col,outline);
  }
  function disk(g,x,y,rx,ry,col,outline=0.035){
    g.beginPath();ell(g,x,y,rx,ry);paint(g,col,outline);
  }
  function trace(g,pts,col,width,closed=false){
    g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
    for(const [x,y] of pts.slice(1))g.lineTo(x,y);
    if(closed){g.closePath();paint(g,col,width);return;}
    g.strokeStyle=col;g.lineWidth=width;g.stroke();
  }
  function armorPlate(g,x,y,w,h,c){
    const left=x-w/2,top=y-h/2;
    panel(g,left,top,w,h,w*0.26,lin(g,left,top,left+w,top+h,[c.a,c.t,c.T]),0.028);
    trace(g,[[left+w*0.24,top+h*0.28],[left+w*0.76,top+h*0.28]],c.a,0.018);
  }
  function gem(g,x,y,rx,ry,light,shade){
    trace(g,[[x,y-ry],[x+rx,y],[x,y+ry],[x-rx,y]],shade,0.024,true);
    trace(g,[[x,y-ry*0.82],[x+rx*0.78,y],[x,y+ry*0.24],[x-rx*0.72,y]],light,0,true);
  }
  function arcLine(g,x,y,rx,ry,angle,start,end,color,width){
    g.beginPath();g.ellipse(x,y,rx,ry,angle,start,end);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  const OUTFITS={
    skater:{
      back(g,c,t){
        g.translate(0,0.24);g.rotate(0.61+0.06*Math.sin(t/170));
        panel(g,-0.11,-0.36,0.22,0.72,0.105,'#fb715d');
        panel(g,-0.074,-0.30,0.148,0.60,0.07,'#2d2450',0);
        trace(g,[[-0.052,0.04],[0.035,-0.105],[0.011,0.005],[0.057,-0.01],[-0.039,0.142],[-0.01,0.031]],c.a,0,true);
        for(const y of [-0.22,0.23]){
          panel(g,-0.13,y-0.024,0.26,0.048,0.016,c.t);
          for(const x of [-0.118,0.118])disk(g,x,y,0.044,0.057,'#f9ffef',0.02);
        }
      }
    },
    hare:{
      back(g,c){
        panel(g,-0.155,0.079,0.31,0.30,0.065,'#392559');
        for(const y of [0.15,0.24])trace(g,[[-0.088,y],[0,y+0.045],[0.088,y]],c.a,0.033);
      },
      head(g,c,t){
        for(const side of [-1,1]){
          g.save();g.translate(side*0.126,-0.12);g.rotate(side*(0.24+0.085*Math.sin(t/162+side)));
          panel(g,-0.062,-0.34,0.124,0.4,0.055,c.t);
          panel(g,-0.025,-0.28,0.05,0.19,0.024,c.a,0);
          g.restore();
        }
        disk(g,0,0,0.246,0.226,c.h);
        panel(g,-0.228,-0.106,0.456,0.217,0.074,'#25204d');
        for(const side of [-1,1])disk(g,side*0.222,0.009,0.051,0.085,c.a,0.025);
        for(const x of [-0.10,0,0.10])disk(g,x,-0.018,0.022,0.022,c.a,0);
      }
    },
    tagger:{
      back(g,c,t){
        for(const side of [-1,1]){
          g.save();g.translate(side*0.098,0.21);g.rotate(side*(0.26+Math.sin(t/155)*0.055));
          panel(g,-0.061,-0.147,0.122,0.307,0.038,side<0?'#bd87ff':'#39dac5');
          panel(g,-0.052,-0.18,0.104,0.064,0.022,'#322339');
          panel(g,-0.048,0.025,0.096,0.054,0.012,'#fbf2fb',0);
          g.restore();
        }
        trace(g,[[-0.19,0.083],[-0.14,0.29],[0,0.396],[0.14,0.29],[0.19,0.083]],'#65304d',0.036);
      },
      head(g,c){
        disk(g,0,0.013,0.259,0.25,c.T);
        g.beginPath();g.moveTo(-0.232,0.099);g.quadraticCurveTo(-0.21,-0.2,-0.057,-0.264);
        g.quadraticCurveTo(0.103,-0.305,0.201,-0.145);g.lineTo(0.234,0.084);
        g.quadraticCurveTo(0.09,0.213,-0.101,0.177);g.closePath();paint(g,c.t,0.035);
        g.beginPath();g.moveTo(-0.066,-0.231);g.quadraticCurveTo(0.042,-0.065,0.021,0.123);
        g.strokeStyle='#ffacac';g.lineWidth=0.031;g.stroke();
        disk(g,0.10,0.036,0.063,0.063,c.a,0.025);
      }
    },
    diver:{
      back(g,c,t){
        for(const side of [-1,1]){
          g.beginPath();g.moveTo(side*0.095,0.26);
          g.quadraticCurveTo(side*0.41,0.22,side*0.209,-0.067);
          g.strokeStyle=INK;g.lineWidth=0.084;g.stroke();
          g.strokeStyle=c.a;g.lineWidth=0.037;g.stroke();
        }
        panel(g,-0.112,-0.027,0.224,0.475,0.095,lin(g,-0.112,0,0.112,0,['#9eb7ae','#477787','#224052']));
        panel(g,-0.102,0.163,0.204,0.072,0.018,'#172e45',0);
        disk(g,0,0.28,0.053,0.053,'#153a4a',0.019);
        disk(g,0,0.28,0.028+0.004*Math.sin(t/220),0.028,c.a,0);
      },
      head(g,c){
        disk(g,0,0.02,0.28,0.245,lin(g,-0.27,-0.18,0.25,0.2,['#8ca9a6','#40888b','#163a53']));
        panel(g,-0.273,0.08,0.546,0.106,0.044,'#294456');
        disk(g,0,-0.022,0.127,0.123,'#103246',0.026);
        disk(g,0,-0.022,0.074,0.073,c.a,0);
        disk(g,-0.02,-0.047,0.025,0.021,'#d4fff0',0);
      }
    },
    racer:{
      back(g,c){
        trace(g,[[-0.228,0.077],[-0.145,0.364],[0,0.438],[0.145,0.364],[0.228,0.077]],'#3d2541',0.033,true);
        for(const y of [0.105,0.205])trace(g,[[-0.105,y],[0,y+0.053],[0.105,y]],c.a,0.044);
      },
      head(g,c){
        trace(g,[[-0.262,-0.075],[-0.158,-0.231],[0.161,-0.231],[0.262,-0.075],[0.24,0.13],[0.133,0.21],[-0.133,0.21],[-0.24,0.13]],
          lin(g,-0.25,-0.16,0.2,0.21,['#ffc57d',c.t,c.T]),0.04,true);
        for(const i of [-1,1])trace(g,[[i*0.174,-0.12],[i*0.304,-0.18],[i*0.264,0.135],[i*0.169,0.149]],'#402338',0.028,true);
        panel(g,-0.20,-0.068,0.40,0.097,0.036,'#281e41');
        trace(g,[[-0.158,-0.022],[-0.09,0.003],[0.09,0.003],[0.158,-0.022]],c.a,0.029);
      }
    },
    orbit:{
      back(g,c,t){
        disk(g,0,0.232,0.186,0.193,'#292b61');
        disk(g,0,0.232,0.128,0.133,'#7578dd',0.023);
        disk(g,0,0.232,0.076,0.08,c.a,0.02);
        g.save();g.translate(0,0.23);g.rotate(-0.34+0.14*Math.sin(t/270));
        g.beginPath();ell(g,0,0,0.365,0.126);g.strokeStyle='#3d398a';g.lineWidth=0.072;g.stroke();
        g.strokeStyle=c.a;g.lineWidth=0.031;g.stroke();
        disk(g,0.365*Math.cos(t/135),0.126*Math.sin(t/135),0.045,0.045,'#e8fbff',0.017);
        g.restore();
      },
      head(g,c){
        trace(g,[[-0.257,-0.08],[-0.21,-0.213],[0,-0.279],[0.21,-0.213],[0.257,-0.08],[0.238,0.123],[0,0.21],[-0.238,0.123]],
          lin(g,-0.247,-0.2,0.25,0.18,['#e3edff',c.t,c.T]),0.037,true);
        trace(g,[[-0.17,0.014],[0,-0.13],[0.17,0.014],[0,0.09]],'#353365',0.027,true);
        disk(g,0,-0.013,0.045,0.049,c.a,0);
      }
    },
    courier:{
      back(g,c){
        trace(g,[[-0.222,0.03],[0.192,0.347]],c.T,0.094);
        g.translate(0.099,0.264);g.rotate(0.18);
        panel(g,-0.173,-0.118,0.346,0.236,0.038,'#234563');
        panel(g,-0.151,-0.093,0.302,0.089,0.022,'#4f90a4',0);
        for(const x of [-0.101,-0.051,0,0.05,0.10]){
          panel(g,x-0.013,0.026,0.026,0.044,0.007,c.a,0);
        }
      }
    },
    fox:{
      back(g,c,t){
        g.translate(0.174,0.374);g.rotate(0.12+0.15*Math.sin(t/156));
        g.beginPath();g.moveTo(-0.072,0.027);g.bezierCurveTo(0.042,-0.19,0.297,-0.097,0.374,-0.33);
        g.bezierCurveTo(0.52,-0.252,0.43,0.061,0.267,0.093);g.quadraticCurveTo(0.055,0.163,-0.072,0.027);
        g.closePath();paint(g,c.h,0.038);
        g.save();g.clip();trace(g,[[0.325,-0.32],[0.43,-0.405],[0.53,-0.164],[0.315,-0.12],[0.352,-0.217]],'#fff0cf',0,true);g.restore();
      },
      head(g,c){
        for(const i of [-1,1]){
          trace(g,[[i*0.266,-0.041],[i*0.255,-0.372],[i*0.067,-0.18]],c.t,0.033,true);
          trace(g,[[i*0.219,-0.09],[i*0.229,-0.286],[i*0.126,-0.172]],'#723155',0,true);
        }
        trace(g,[[-0.279,0.08],[-0.218,-0.118],[0,-0.22],[0.218,-0.118],[0.279,0.08],[0.159,0.197],[0,0.215],[-0.159,0.197]],c.h,0.037,true);
        trace(g,[[-0.247,0.08],[-0.19,0.134],[-0.087,0.164]],c.a,0.031);
        trace(g,[[0.247,0.08],[0.19,0.134],[0.087,0.164]],c.a,0.031);
      }
    },
    dj:{
      back(g,c){
        panel(g,-0.214,0.14,0.428,0.25,0.057,'#2b2456');
        panel(g,-0.151,0.186,0.302,0.105,0.027,'#a17de2',0);
        for(const x of [-0.091,0.091])disk(g,x,0.24,0.041,0.041,INK,0);
        trace(g,[[-0.09,0.334],[0.09,0.334]],c.a,0.031);
      },
      head(g,c){
        disk(g,0,0.085,0.199,0.144,c.s);
        trace(g,[[-0.235,-0.019],[-0.197,-0.207],[-0.104,-0.242],[-0.065,-0.324],[0.04,-0.265],[0.156,-0.302],[0.207,-0.177],[0.239,-0.027],[0.1,0.095],[-0.117,0.106]],c.h,0.035,true);
        g.beginPath();g.arc(0,-0.017,0.254,Math.PI,TAU);
        g.strokeStyle='#2a253f';g.lineWidth=0.07;g.stroke();
        for(const x of [-0.233,0.233])panel(g,x-0.052,-0.055,0.104,0.197,0.046,c.a);
      }
    },
    glacier:{
      back(g,c){
        panel(g,-0.171,0.045,0.342,0.387,0.093,'#356182');
        panel(g,-0.207,0.077,0.414,0.117,0.056,'#e3f1ec');
        for(const x of [-0.113,0.113])panel(g,x-0.023,0.103,0.046,0.092,0.012,c.a,0);
        trace(g,[[-0.102,0.337],[-0.019,0.253],[0.031,0.311],[0.068,0.27],[0.12,0.337]],'#d9f7ff',0.032);
      },
      head(g,c){
        disk(g,0,0.012,0.272,0.255,'#dff7fb');
        disk(g,0,-0.041,0.215,0.185,lin(g,-0.2,0,0.2,0,['#8bc6df','#437ba7']));
        panel(g,-0.152,0.095,0.304,0.074,0.032,c.T,0.025);
        panel(g,-0.053,0.103,0.106,0.056,0.017,c.a,0);
      }
    },
    crystal:{
      back(g,c,t){
        const y=0.245+0.022*Math.sin(t/145);
        trace(g,[[0,y-0.228],[0.161,y-0.046],[0.122,y+0.113],[0,y+0.206],[-0.131,y+0.113],[-0.161,y-0.046]],'#ae60e9',0.037,true);
        trace(g,[[0,y-0.189],[0.119,y-0.038],[0,y+0.007],[-0.124,y-0.038]],'#ffd2f9',0,true);
        trace(g,[[0,y+0.007],[0.119,y-0.038],[0.088,y+0.096],[0,y+0.164]],'#5339a6',0,true);
        for(const i of [-1,1]){
          const h=y+0.046*Math.cos(t/155+i);
          trace(g,[[i*0.212,h-0.076],[i*0.27,h-0.003],[i*0.226,h+0.088],[i*0.18,h+0.017]],c.a,0.023,true);
        }
      },
      head(g,c){
        trace(g,[[-0.244,0.02],[-0.208,-0.127],[0,-0.275],[0.208,-0.127],[0.244,0.02],[0.15,0.18],[-0.15,0.18]],'#49316e',0.038,true);
        trace(g,[[0,-0.247],[0.185,-0.105],[0.155,0.012],[-0.162,0.012],[-0.184,-0.105]],'#a371e4',0,true);
        trace(g,[[0,-0.183],[0.092,-0.075],[0,0.014],[-0.092,-0.075]],c.a,0,true);
      }
    },
    cloud:{
      back(g,c,t){
        for(const i of [-1,1]){
          g.save();g.translate(i*0.115,0.151);g.scale(i,1);g.rotate(0.16*Math.sin(t/160));
          trace(g,[[0,0.022],[0.304,-0.126],[0.494,-0.245],[0.401,0.046],[0.272,0.209],[0.088,0.261]],'#e5f7ff',0.038,true);
          trace(g,[[0.072,0.041],[0.362,-0.085],[0.283,0.08],[0.139,0.174]],'#76a6df',0,true);
          trace(g,[[0.13,0.106],[0.289,-0.003]],c.a,0.029);
          g.restore();
        }
        panel(g,-0.079,0.139,0.158,0.237,0.058,'#405d9e');
      }
    },
    reef:{
      back(g,c){
        trace(g,[[-0.21,0.088],[0.152,0.064],[0.23,0.229],[0.083,0.439],[-0.156,0.366]],'#8c3d53',0.035,true);
        for(const [x,y] of [[-0.088,0.178],[0.059,0.17],[-0.013,0.284],[0.133,0.273]]){
          disk(g,x,y,0.048,0.047,'#ffb478',0);
          disk(g,x,y,0.022,0.02,'#ae5262',0);
        }
      },
      head(g,c){
        for(const i of [-1,1]){
          trace(g,[[i*0.169,0.094],[i*0.319,-0.015],[i*0.244,-0.044],[i*0.292,-0.189],[i*0.15,-0.103]],'#f07f74',0.031,true);
        }
        disk(g,0,0,0.235,0.208,lin(g,-0.2,-0.11,0.23,0.18,['#6fdbc0','#367b73']));
        trace(g,[[-0.135,-0.097],[-0.055,-0.065],[0.064,-0.065],[0.146,-0.106]],c.a,0.041);
        disk(g,0,0.056,0.057,0.035,'#236056',0);
      }
    },
    ronin:{
      back(g,c){
        for(const side of [-1,1]){
          g.save();g.translate(side*0.276,0.112);g.rotate(side*-0.15);
          for(const y of [0,0.067])panel(g,-0.086,y,0.172,0.082,0.025,'#706589');
          trace(g,[[-0.058,0.023],[0.058,0.023]],c.a,0.021);
          g.restore();
        }
        for(const y of [0.113,0.202,0.29])panel(g,-0.16,y,0.32,0.105,0.032,'#332946');
        trace(g,[[-0.12,0.169],[-0.005,0.228],[0.12,0.169]],c.a,0.026);
      },
      head(g,c){
        disk(g,0,-0.259,0.104,0.05,'#493759');
        trace(g,[[-0.27,0.124],[-0.207,-0.085],[-0.153,-0.22],[0.154,-0.22],[0.211,-0.082],[0.27,0.124],[0.22,0.218],[-0.22,0.218]],c.T,0.037,true);
        for(const y of [0.064,0.135])trace(g,[[-0.216,y],[0,y-0.026],[0.216,y]],'#6b5c8f',0.031);
        trace(g,[[-0.109,-0.165],[0,-0.183],[0.109,-0.165]],c.a,0.041);
        trace(g,[[-0.165,-0.126],[-0.225,0.08]],'#9c7fc6',0.024);
        trace(g,[[0.165,-0.126],[0.225,0.08]],'#9c7fc6',0.024);
      }
    },
    aurora:{
      back(g,c,t){
        const wave=0.065*Math.sin(t/155);
        panel(g,-0.216,0.046,0.432,0.116,0.055,'#76e3d8');
        g.beginPath();g.moveTo(-0.101,0.098);g.quadraticCurveTo(0.235,0.18,0.332+wave,0.216);
        g.quadraticCurveTo(0.447+wave,0.223,0.555+wave,0.158);g.lineTo(0.52+wave,0.303);
        g.quadraticCurveTo(0.29,0.401,-0.059,0.206);g.closePath();
        paint(g,lin(g,-0.1,0.1,0.47,0.42,[c.a,'#82abf4','#df75e0']),0.035);
        trace(g,[[-0.098,0.281],[0.026,0.204],[0.161,0.293],[0.03,0.392]],'#69dbba',0.03,true);
      },
      head(g,c){
        disk(g,0,0.02,0.245,0.231,c.h);
        g.beginPath();g.moveTo(-0.212,0.138);g.quadraticCurveTo(-0.255,-0.09,0.023,-0.269);
        g.quadraticCurveTo(0.274,-0.187,0.214,0.131);g.quadraticCurveTo(0,0.246,-0.212,0.138);g.closePath();
        paint(g,lin(g,-0.26,-0.14,0.22,0.14,[c.a,'#498dbc','#9058b2']),0.036);
        trace(g,[[0.028,-0.134],[0.075,-0.049],[0.022,0.013],[-0.029,-0.057]],'#e1fff8',0,true);
      }
    },
    eclipse:{
      back(g,c){
        trace(g,[[-0.277,0.1],[-0.167,0.054],[0.167,0.054],[0.277,0.1],[0.234,0.353],[0,0.438],[-0.234,0.353]],'#4e4869',0.04,true);
        for(const x of [-0.196,0.196])panel(g,x-0.038,0.127,0.076,0.19,0.024,c.a,0.025);
        disk(g,0,0.246,0.107,0.107,c.a,0.026);
        disk(g,0.026,0.216,0.09,0.091,'#32253d',0);
      },
      head(g,c){
        panel(g,-0.241,-0.224,0.482,0.426,0.098,lin(g,-0.241,0,0.241,0,['#9189b0',c.h,c.T]));
        for(const x of [-0.226,0.226])panel(g,x-0.071,-0.143,0.142,0.27,0.043,'#db9951');
        panel(g,-0.127,-0.068,0.254,0.142,0.034,'#30223f');
        trace(g,[[-0.098,-0.005],[0.099,-0.005]],c.a,0.035);
      }
    },
    phoenix:{
      silhouette(g,c,t,pose){
        for(const side of [-1,1]){
          g.save();g.translate(side*0.106,0.098);g.scale(side,1);
          g.rotate((pose==='jump'?-0.11:0)+0.12*Math.sin(t/120));
          const metal=lin(g,0,0.21,0.48,-0.312,['#7a1746','#ee4b43','#ffad61',c.a]);
          g.beginPath();g.moveTo(0.04,0.248);g.bezierCurveTo(0.22,0.068,0.275,-0.21,0.49,-0.384);
          g.bezierCurveTo(0.512,-0.307,0.428,-0.182,0.37,-0.107);
          g.quadraticCurveTo(0.47,-0.16,0.53,-0.274);g.quadraticCurveTo(0.54,-0.103,0.358,0.021);
          g.quadraticCurveTo(0.427,0.001,0.491,-0.089);g.quadraticCurveTo(0.456,0.063,0.302,0.147);
          g.quadraticCurveTo(0.361,0.14,0.419,0.078);g.quadraticCurveTo(0.35,0.243,0.086,0.334);
          g.closePath();paint(g,metal,0.033);
          for(const [x,y] of [[0.437,-0.284],[0.44,-0.147],[0.393,-0.007],[0.338,0.11]]){
            g.beginPath();g.moveTo(0.144,0.246);g.quadraticCurveTo(x-0.141,y+0.113,x,y);
            g.strokeStyle='#ffd59c';g.lineWidth=0.02;g.stroke();
          }
          g.restore();
        }
      },
      back(g,c){
        trace(g,[[-0.206,0.09],[0,0.025],[0.206,0.09],[0.143,0.299],[0,0.435],[-0.143,0.299]],
          lin(g,-0.174,0.02,0.174,0.41,['#ffd489','#a92c42','#4c2140']),0.036,true);
        trace(g,[[-0.152,0.138],[-0.102,0.23],[0,0.309],[0.102,0.23],[0.152,0.138]],'#ffab66',0.031);
        gem(g,0,0.201,0.081,0.105,c.a,'#dc4d4f');
      },
      head(g,c){
        trace(g,[[-0.265,-0.09],[-0.219,-0.267],[-0.114,-0.196],[0,-0.352],[0.114,-0.196],[0.219,-0.267],[0.265,-0.09],[0.169,0.185],[-0.169,0.185]],
          lin(g,-0.187,-0.24,0.15,0.19,[c.a,'#f08b52',c.T]),0.04,true);
        trace(g,[[-0.172,0.062],[-0.101,0.134],[0.1,0.134],[0.17,0.062]],'#ffb578',0.027);
        gem(g,0,-0.065,0.06,0.106,c.a,'#ac2c49');
      }
    },
    rex:{
      silhouette(g,c,t){
        const wag=0.075*Math.sin(t/117);
        g.beginPath();g.moveTo(0.084,0.288);g.bezierCurveTo(0.27,0.321,0.527,0.577,0.588,0.29+wag);
        g.bezierCurveTo(0.661,0.499+wag,0.493,0.681,0.277,0.59);g.quadraticCurveTo(0.099,0.54,0.045,0.414);
        g.closePath();paint(g,lin(g,0.12,0.29,0.59,0.58,[c.t,'#5a5f95',c.T]),0.04);
        for(const [x,y] of [[0.206,0.362],[0.297,0.405],[0.387,0.441],[0.481,0.45]]){
          trace(g,[[x-0.04,y+0.042],[x+0.006,y-0.063],[x+0.057,y+0.06]],c.a,0.024,true);
        }
        g.beginPath();g.moveTo(0.288,0.549);g.quadraticCurveTo(0.531,0.652,0.59,0.383+wag);
        g.strokeStyle=c.a;g.lineWidth=0.029;g.stroke();
      },
      back(g,c,t){
        for(const i of [-1,1])armorPlate(g,i*0.228,0.099,0.147,0.229,c);
        panel(g,-0.155,0.032,0.31,0.384,0.075,lin(g,-0.145,0.02,0.16,0.43,['#a5aff9','#4d5895',c.T]));
        for(const y of [0.092,0.19,0.29]){
          const change=0.7+0.3*Math.sin(t/110+y*15);
          g.save();g.globalAlpha*=change;trace(g,[[-0.101,y+0.011],[0,y-0.031],[0.101,y+0.011],[0,y+0.056]],c.a,0.019,true);g.restore();
        }
      },
      head(g,c){
        trace(g,[[-0.262,-0.115],[-0.167,-0.232],[-0.026,-0.204],[0.123,-0.269],[0.269,-0.126],[0.26,0.081],[0.142,0.202],[-0.143,0.202],[-0.248,0.109]],
          lin(g,-0.24,-0.19,0.22,0.17,['#a7b5ff',c.t,c.T]),0.039,true);
        trace(g,[[-0.232,-0.102],[-0.133,-0.083],[-0.178,0.034],[-0.065,0.012],[-0.101,0.127],[0.094,-0.022],[0.019,-0.016],[0.1,-0.132]],'#f0ffb3',0.021,true);
        panel(g,0.13,-0.062,0.097,0.116,0.036,'#242353');
        disk(g,0.179,-0.003,0.027,0.036,c.a,0);
      }
    },
    empress:{
      silhouette(g,c,t){
        for(const side of [-1,1]){
          g.save();g.scale(side,1);
          const sway=Math.sin(t/175+side*0.7)*0.076;
          g.beginPath();g.moveTo(0.14,0.04);g.quadraticCurveTo(0.434,0.018,0.405+sway,0.357);
          g.lineTo(0.54+sway,0.808);g.lineTo(0.282+sway,0.699);g.lineTo(0.118,0.913);
          g.quadraticCurveTo(0.212,0.229,0.14,0.04);g.closePath();
          paint(g,lin(g,0,0.04,0.49,0.83,['#d5f8ff','#568aca','#392d79']),0.039);
          trace(g,[[0.267,0.105],[0.311+sway,0.495],[0.49+sway,0.773]],'#b9f3ff',0.026);
          g.restore();
        }
      },
      back(g,c){
        trace(g,[[-0.242,0.076],[0,0.041],[0.242,0.076],[0.141,0.26],[0,0.442],[-0.141,0.26]],
          lin(g,-0.2,0.03,0.13,0.43,['#f1fcff',c.t,'#5951a5']),0.034,true);
        for(const i of [-1,1])gem(g,i*0.125,0.132,0.05,0.076,'#f8ffff','#629fd5');
        gem(g,0,0.247,0.091,0.151,'#d9ffff','#3976bc');
      },
      head(g,c){
        disk(g,0,0.009,0.233,0.222,lin(g,-0.23,-0.12,0.24,0.12,['#cff7ff','#6488bc','#3d426e']));
        trace(g,[[-0.279,-0.039],[-0.228,-0.317],[-0.147,-0.19],[-0.068,-0.24],[0,-0.38],[0.068,-0.24],[0.147,-0.19],[0.228,-0.317],[0.279,-0.039],[0,0.095]],
          lin(g,-0.21,-0.29,0.16,0.095,['#f4ffff','#9fe1fc','#4a72bc']),0.033,true);
        gem(g,0,-0.145,0.055,0.099,'#f4ffff','#458cc9');
        arcLine(g,0,0.063,0.178,0.084,0,0.18,Math.PI-0.18,'#a9edff',0.025);
      }
    },
    wraith:{
      silhouette(g,c,t){
        const sway=0.07*Math.sin(t/155);
        g.beginPath();g.moveTo(-0.145,0.102);g.quadraticCurveTo(-0.413,0.092,-0.455+sway,0.376);
        g.lineTo(-0.57+sway,0.749);g.lineTo(-0.361+sway,0.667);g.lineTo(-0.283+sway,0.847);
        g.quadraticCurveTo(-0.16,0.582,-0.018,0.336);g.closePath();
        paint(g,lin(g,-0.23,0.03,-0.52,0.88,['#35497b','#2e3261','#4ad0d0']),0.033);
        trace(g,[[-0.417+sway,0.43],[-0.35+sway,0.524],[-0.439+sway,0.692]],'#88ffda',0.027);
        g.save();g.globalAlpha*=0.72;
        for(let j=0;j<3;j++){
          const y=0.06+j*0.161,s=0.049*Math.sin(t/108+j);
          trace(g,[[0.375+s,y],[0.564+s,y-0.075],[0.517+s,y+0.035],[0.351+s,y+0.082]],j===1?'#d6acff':c.a,0.021,true);
        }
        g.restore();
      },
      back(g,c,t){
        trace(g,[[-0.189,0.075],[0.17,0.043],[0.206,0.269],[0.011,0.434],[-0.148,0.315]],
          lin(g,-0.156,0.06,0.16,0.44,['#6383aa','#263451','#357878']),0.036,true);
        const y=0.215+0.066*Math.sin(t/160);
        for(let j=0;j<3;j++)trace(g,[[-0.098,y+j*0.048],[0.113,y+j*0.048-0.034]],c.a,0.018);
        gem(g,0.12,0.108,0.047,0.064,'#dbfff1','#5a62b4');
      },
      head(g,c){
        g.beginPath();g.moveTo(-0.238,0.158);g.bezierCurveTo(-0.321,-0.026,-0.137,-0.278,0.043,-0.297);
        g.bezierCurveTo(0.199,-0.271,0.305,-0.061,0.214,0.185);g.quadraticCurveTo(-0.043,0.246,-0.238,0.158);
        g.closePath();paint(g,lin(g,-0.18,-0.18,0.211,0.12,['#7f94c9','#3f5881','#242b50']),0.039);
        trace(g,[[-0.147,-0.115],[-0.017,-0.19],[0.148,-0.127],[0.164,0.022],[0.0,0.077],[-0.138,0.024]],'#19263e',0.024,true);
        trace(g,[[-0.107,-0.013],[0.021,-0.04],[0.133,-0.01]],c.a,0.033);
        trace(g,[[-0.079,0.101],[0.059,0.109],[0.15,0.076]],'#bca9f8',0.018);
      }
    },
    shark:{
      silhouette(g,c,t){
        const wave=0.053*Math.sin(t/141);
        for(const i of [-1,1]){
          g.save();g.scale(i,1);g.rotate(wave*i);
          trace(g,[[0.173,0.155],[0.399,0.173],[0.582,-0.045],[0.511,0.251],[0.317,0.389],[0.193,0.343]],
            lin(g,0.2,0.18,0.55,0.0,['#17415f','#409ea7','#c4fff1']),0.036,true);
          trace(g,[[0.279,0.298],[0.44,0.216],[0.525,0.095]],c.a,0.024);
          g.restore();
        }
      },
      back(g,c,t){
        trace(g,[[-0.211,0.106],[-0.101,0.025],[0.111,0.051],[0.215,0.149],[0.176,0.348],[0,0.452],[-0.174,0.348]],
          lin(g,-0.18,0.09,0.14,0.44,['#b9e7e1','#4693a4','#193c55']),0.036,true);
        disk(g,0,0.224,0.108,0.113,'#153d55');
        arcLine(g,0,0.224,0.075,0.079,0,t/240,t/240+Math.PI*1.36,c.a,0.023);
        trace(g,[[0,0.112],[0.111,0.218],[0.035,0.369],[-0.019,0.296]],'#a6edf0',0.025,true);
      },
      head(g,c){
        trace(g,[[-0.287,-0.024],[-0.236,-0.145],[-0.073,-0.202],[0.095,-0.351],[0.127,-0.188],[0.248,-0.116],[0.284,0.026],[0.182,0.186],[-0.182,0.186]],
          lin(g,-0.22,-0.18,0.22,0.16,['#bde8e5','#5595a9',c.T]),0.041,true);
        for(const i of [-1,1])for(const y of [0.021,0.07,0.115])trace(g,[[i*0.179,y],[i*0.221,y-0.024]],'#a3eaf1',0.022);
        trace(g,[[-0.137,0.092],[0,0.135],[0.139,0.092]],c.a,0.028);
      }
    },
    jade:{
      silhouette(g,c,t){
        const sway=0.09*Math.sin(t/170);
        g.beginPath();g.moveTo(-0.135,0.28);
        g.bezierCurveTo(-0.495,0.158,-0.538,0.611,-0.287,0.624);g.bezierCurveTo(0.028,0.641,0.16,0.822,0.465+sway,0.658);
        g.quadraticCurveTo(0.551+sway,0.56,0.421+sway,0.476);
        g.quadraticCurveTo(0.61+sway,0.498,0.583+sway,0.71);g.bezierCurveTo(0.548+sway,0.951,0.15,0.875,-0.401,0.735);
        g.bezierCurveTo(-0.629,0.668,-0.639,0.187,-0.21,0.18);g.closePath();
        paint(g,lin(g,-0.55,0.3,0.5,0.65,['#a0c999','#288263','#223d4a','#72d3a0']),0.036);
        g.beginPath();g.moveTo(-0.265,0.274);g.bezierCurveTo(-0.586,0.267,-0.498,0.648,-0.319,0.682);
        g.quadraticCurveTo(0.329,0.912,0.527+sway,0.679);
        g.strokeStyle='#f1cf8d';g.lineWidth=0.026;g.stroke();
      },
      back(g,c){
        trace(g,[[-0.229,0.131],[-0.146,0.05],[0.146,0.05],[0.229,0.131],[0.136,0.392],[0,0.451],[-0.136,0.392]],
          lin(g,-0.16,0.07,0.14,0.36,['#c1e0aa','#347f66','#173747']),0.042,true);
        for(const i of [-1,1])for(const y of [0.12,0.228,0.315]){
          trace(g,[[i*0.145,y],[i*0.083,y+0.043],[i*0.045,y+0.024]],'#e7c588',0.022);
        }
        gem(g,0,0.224,0.076,0.125,'#d7ffc4','#28a67e');
      },
      head(g,c){
        for(const i of [-1,1]){
          g.save();g.scale(i,1);
          g.beginPath();g.moveTo(0.116,-0.115);g.quadraticCurveTo(0.222,-0.244,0.177,-0.368);
          g.quadraticCurveTo(0.308,-0.316,0.24,-0.109);g.closePath();
          paint(g,lin(g,0.16,-0.34,0.25,-0.08,[c.a,'#c99852','#815b3f']),0.033);
          g.restore();
        }
        trace(g,[[-0.272,0.004],[-0.201,-0.157],[0,-0.24],[0.198,-0.157],[0.272,0.004],[0.178,0.183],[-0.178,0.183]],
          lin(g,-0.21,-0.12,0.24,0.14,['#aadba7','#4caa82','#245657']),0.04,true);
        trace(g,[[-0.189,0.005],[-0.126,0.084],[0,0.122],[0.127,0.084],[0.189,0.005]],c.a,0.032);
        gem(g,0,-0.088,0.064,0.085,'#e2ffce','#38a381');
      }
    },
    overlord:{
      silhouette(g,c,t){
        for(const side of [-1,1]){
          g.save();g.scale(side,1);
          const lift=0.034*Math.sin(t/141+side);
          trace(g,[[0.187,0.107],[0.277,-0.016],[0.527,-0.016+lift],[0.583,0.099],[0.493,0.31],[0.28,0.286]],
            lin(g,0.19,0.27,0.54,0,[c.T,'#8466bd','#e2c9f5']),0.043,true);
          for(let j=0;j<3;j++)panel(g,0.315+j*0.067,0.082+lift,0.045,0.09,0.012,j===0?'#8affec':c.a,0.013);
          trace(g,[[0.289,0.221],[0.442,0.221],[0.5,0.161]],'#fbe0ff',0.021);
          g.restore();
        }
      },
      back(g,c,t){
        panel(g,-0.196,0.066,0.392,0.353,0.069,lin(g,-0.17,0.05,0.2,0.4,['#d0b6fe','#7556a0','#341c5b']));
        panel(g,-0.15,0.109,0.3,0.221,0.035,'#1c1639');
        for(let j=0;j<5;j++){
          const h=0.049+0.084*(0.5+0.5*Math.sin(t/103+j*1.7));
          panel(g,-0.115+j*0.047,0.291-h,0.028,h,0.008,j%2?'#86ffef':c.a,0);
        }
        panel(g,-0.062,0.359,0.124,0.036,0.016,'#ffd294',0);
      },
      head(g,c){
        panel(g,-0.247,-0.218,0.494,0.432,0.092,lin(g,-0.227,-0.16,0.24,0.17,['#cbbbf9','#8e79c6','#4c286d']));
        panel(g,-0.217,-0.174,0.434,0.277,0.067,'#242447');
        trace(g,[[-0.164,-0.019],[-0.092,-0.08],[-0.028,0.015],[0.034,-0.04],[0.083,0.035],[0.158,-0.042]],'#8affeb',0.03);
        for(const [x,y] of [[-0.155,0.153],[-0.085,0.153],[0.14,0.153]])disk(g,x,y,0.022,0.022,c.a,0);
      }
    },
    nebula:{
      silhouette(g,c,t){
        for(const side of [-1,1]){
          g.save();g.scale(side,1);
          const w=0.058*Math.sin(t/180+side);
          g.beginPath();g.moveTo(0.13,0.028);g.bezierCurveTo(0.36,-0.089,0.389+w,0.162,0.455+w,0.269);
          g.quadraticCurveTo(0.489+w,0.348,0.602+w,0.377);g.quadraticCurveTo(0.527+w,0.646,0.215,0.813);
          g.quadraticCurveTo(0.32,0.494,0.149,0.257);g.closePath();
          paint(g,lin(g,0.24,0.03,0.51,0.75,['#c2a3fa','#7853c8','#454487','#ce72bb']),0.026);
          trace(g,[[0.3,0.229],[0.442+w,0.414],[0.332,0.576]],'#ebcaff',0.018);
          for(const [x,y,r] of [[0.318,0.242,0.024],[0.387,0.326,0.025],[0.451,0.418,0.042],[0.392,0.495,0.024],[0.33,0.582,0.032]]){
            g.save();g.globalAlpha*=0.75+0.25*Math.sin(t/190+y*19);
            disk(g,x+w*0.6,y,r,r*0.75,'#fff4ff',0);
            g.restore();
          }
          g.restore();
        }
      },
      back(g,c){
        trace(g,[[-0.221,0.099],[0,0.039],[0.221,0.099],[0.159,0.302],[0,0.424],[-0.159,0.302]],
          lin(g,-0.2,0.09,0.17,0.41,['#f4b8ec','#926fc6','#403469']),0.04,true);
        const stars=[[-0.117,0.198],[0,0.092],[0.113,0.205],[0.018,0.334]];
        trace(g,stars,'#f3d8ff',0.026);
        for(const [x,y] of stars)gem(g,x,y,0.037,0.049,c.a,'#5f4eb0');
      },
      head(g,c,t){
        arcLine(g,0.017,-0.056,0.347,0.181,-0.35,Math.PI*1.07,Math.PI*1.97,'#efb7ff',0.028);
        disk(g,0,0.012,0.226,0.215,lin(g,-0.21,-0.16,0.21,0.17,['#e7b9f6','#8b74bd','#40345d']));
        trace(g,[[-0.189,-0.081],[-0.079,-0.182],[0.103,-0.168],[0.178,-0.069],[0.157,0.058],[0.01,0.106],[-0.161,0.066]],
          lin(g,-0.19,-0.14,0.18,0.08,['#e5aff2','#7658a1','#2d2856']),0.025,true);
        gem(g,0,-0.049,0.06,0.088,c.a,'#9e52c4');
        arcLine(g,0.017,-0.056,0.347,0.181,-0.35,0.18,Math.PI*0.94,'#e6a9ff',0.032);
        const a=0.56+0.3*Math.sin(t/214);
        disk(g,0.017+0.347*Math.cos(a),-0.12+0.181*Math.sin(a),0.028,0.028,'#fff0ff',0.017);
      }
    },
    pharaoh:{
      silhouette(g,c,t){
        const pulse=0.014*Math.sin(t/160);
        disk(g,0,0.105,0.536+pulse,0.432,'#563124',0.047);
        g.beginPath();ell(g,0,0.105,0.502+pulse,0.404);
        paint(g,lin(g,-0.38,-0.16,0.32,0.41,['#fff6c5','#e9aa4c','#87502f']),0.038);
        disk(g,0,0.105,0.389,0.305,'#412642',0.023);
        for(let j=0;j<12;j++){
          const a=j*TAU/12+t/1700;
          trace(g,[[0.398*Math.cos(a),0.105+0.317*Math.sin(a)],[0.477*Math.cos(a),0.105+0.385*Math.sin(a)]],'#ffefab',0.026);
        }
      },
      back(g,c){
        trace(g,[[-0.217,0.087],[-0.09,0.058],[0.09,0.058],[0.217,0.087],[0.181,0.338],[0,0.462],[-0.181,0.338]],
          lin(g,-0.16,0.07,0.123,0.42,['#fff2b1','#c08d3d','#6e4025']),0.043,true);
        for(const y of [0.11,0.17,0.23,0.29])trace(g,[[-0.145,y],[0,y+0.049],[0.145,y]],'#55405b',0.027);
        gem(g,0,0.23,0.072,0.115,'#88f9e4','#287f8b');
      },
      head(g,c){
        trace(g,[[-0.205,-0.176],[-0.102,-0.264],[0.102,-0.264],[0.205,-0.176],[0.307,0.177],[0.162,0.26],[0.086,0.169],[-0.086,0.169],[-0.162,0.26],[-0.307,0.177]],
          lin(g,-0.20,-0.22,0.24,0.21,[c.a,'#e8af55','#825133']),0.04,true);
        for(const side of [-1,1])for(const y of [-0.07,0.013,0.103,0.183]){
          trace(g,[[side*0.131,y],[side*(0.234+y*0.24),y+0.029]],'#483855',0.038);
        }
        panel(g,-0.114,-0.167,0.228,0.271,0.076,'#63465a');
        gem(g,0,-0.112,0.06,0.085,c.a,'#a56437');
      }
    },
    singularity:{
      silhouette(g,c,t,pose){
        const open=pose==='jump'?0.085:0;
        arcLine(g,0,0.197,0.472,0.357,-0.31,0.05+t/720,3.82+t/720,'#857bdf',0.025);
        for(const i of [-1,1]){
          g.save();g.scale(i,1);g.rotate(-open+0.09*Math.sin(t/130+i));
          const alloy=lin(g,0.247,0.21,0.576,-0.09,['#26233b','#4f6691','#dbf2ff']);
          trace(g,[[0.147,0.12],[0.39,-0.179],[0.565,-0.267],[0.485,-0.072],[0.277,0.237]],alloy,0.04,true);
          trace(g,[[0.271,0.264],[0.491,-0.018],[0.594,-0.098],[0.549,0.087],[0.319,0.414]],alloy,0.034,true);
          trace(g,[[0.293,0.47],[0.491,0.202],[0.565,0.151],[0.519,0.348],[0.346,0.569]],alloy,0.032,true);
          trace(g,[[0.324,0.113],[0.471,-0.069],[0.53,-0.177]],'#b4f3ff',0.023);
          trace(g,[[0.36,0.325],[0.49,0.163],[0.544,0.064]],'#b99dfa',0.021);
          g.restore();
        }
      },
      back(g,c,t){
        trace(g,[[-0.235,0.089],[-0.114,0.029],[0.114,0.029],[0.234,0.089],[0.195,0.327],[0,0.456],[-0.195,0.327]],
          lin(g,-0.21,0.072,0.2,0.412,['#b1c9e7','#4b5679','#22243c']),0.041,true);
        disk(g,0,0.216,0.116,0.116,'#14162f');
        arcLine(g,0,0.216,0.088,0.088,0,t/155,t/155+Math.PI*1.43,'#b4ecff',0.036);
        arcLine(g,0,0.216,0.088,0.088,0,t/155+Math.PI*1.58,t/155+Math.PI*1.91,'#b49acc',0.025);
        gem(g,0,0.216,0.04,0.058,'#f0fdff','#8b8bf6');
      },
      head(g,c){
        trace(g,[[-0.271,-0.084],[-0.16,-0.236],[0.16,-0.236],[0.271,-0.084],[0.246,0.093],[0.112,0.208],[-0.112,0.208],[-0.246,0.093]],
          lin(g,-0.21,-0.19,0.23,0.18,['#c6def3','#687da6','#2a243f']),0.043,true);
        trace(g,[[-0.213,-0.079],[-0.104,-0.151],[0.104,-0.151],[0.215,-0.079],[0.122,0.052],[-0.122,0.052]],'#181a30',0.027,true);
        trace(g,[[-0.152,-0.044],[-0.068,-0.06],[0,0.021],[0.068,-0.06],[0.152,-0.044]],c.a,0.031);
        trace(g,[[-0.086,0.12],[0,0.15],[0.086,0.12]],'#92d4ff',0.022);
      }
    }
  };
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
    power:[0.95,0.95],drone:[2.4,1.1],bomb:[0.9,1.15],palm:[2.4,4.8],sign:[2,4.7],pylon:[1.7,4.7],gate:[7.4,4.5],finish:[6.4,1.7]};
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
      if(k==='box'){   // a mystery box: rainbow corners and a big ?
        for(const [x,y,cl] of [[0.16,0.16,'#ff2a6d'],[w-0.16,0.16,'#05d9e8'],[0.16,w-0.16,'#39ff14'],[w-0.16,w-0.16,'#b967ff']]){g.beginPath();ell(g,x,y,0.06,0.06);g.fillStyle=cl;g.fill();}
        text(g,'?',c,c+0.03,0.62,'#ff6ec7','#ffffff',u);}
      if(k==='wave')tube(g,u,'#b967ff','#efdcff',0.06,()=>{for(const r of [0.1,0.2,0.3]){g.moveTo(c+r*Math.cos(-2.4),c+0.2+r*Math.sin(-2.4));g.arc(c,c+0.2,r,-2.4,-0.74);}g.moveTo(c-0.12,c+0.25);g.lineTo(c+0.12,c+0.25);});
      if(k==='slow'){tube(g,u,'#39ff14','#d6ffc8',0.06,()=>{g.moveTo(c-0.2,c-0.27);g.lineTo(c+0.2,c-0.27);g.lineTo(c-0.2,c+0.27);g.lineTo(c+0.2,c+0.27);g.closePath();});
        g.beginPath();g.moveTo(c-0.1,c+0.22);g.lineTo(c+0.1,c+0.22);g.lineTo(c,c+0.08);g.closePath();g.fillStyle='#d6ffc8';g.fill();}
      if(k==='giant')text(g,'XL',c,c+0.02,0.4,'#ff6ec7','#ffd6ec',u);
      if(k==='heart'){g.save();g.shadowColor='#ff2a6d';g.shadowBlur=0.3*u;g.beginPath();g.moveTo(c,c+0.27);g.bezierCurveTo(c-0.36,c+0.02,c-0.24,c-0.3,c,c-0.12);g.bezierCurveTo(c+0.24,c-0.3,c+0.36,c+0.02,c,c+0.27);g.closePath();
        g.fillStyle=lin(g,0,c-0.3,0,c+0.27,['#ffc2dc','#ff2a6d']);g.fill();g.restore();}
    },
    /* the bomber drone (seen from behind and below): body, four rotors, a red eye */
    drone(g,u){
      const w=2.4;
      g.strokeStyle='#5b4f8a';g.lineWidth=0.08;g.beginPath();g.moveTo(0.3,0.3);g.lineTo(w-0.3,0.3);g.stroke();
      for(const x of [0.3,w-0.3]){g.beginPath();ell(g,x,0.22,0.3,0.06);g.fillStyle='rgba(209,247,255,.35)';g.fill();tube(g,u,'#05d9e8','#dafcff',0.03,()=>ell(g,x,0.22,0.3,0.06));}
      g.beginPath();rr(g,0.6,0.25,w-1.2,0.55,0.2);paint(g,lin(g,0,0.25,0,0.8,['#4a3f78','#190a3d']),0.035);
      tube(g,u,'#ff2a6d','#ffc2dc',0.04,()=>{g.moveTo(0.75,0.45);g.lineTo(w-0.75,0.45);});
      g.save();g.shadowColor='#ff2a6d';g.shadowBlur=0.5*u;g.beginPath();ell(g,w/2,0.62,0.13,0.13);g.fillStyle='#ffffff';g.fill();g.beginPath();ell(g,w/2,0.62,0.08,0.08);g.fillStyle='#ff2a6d';g.fill();g.restore();
      g.strokeStyle='#8b9bb4';g.lineWidth=0.05;g.beginPath();g.moveTo(w/2-0.25,0.8);g.lineTo(w/2-0.35,1.02);g.moveTo(w/2+0.25,0.8);g.lineTo(w/2+0.35,1.02);g.stroke();
    },
    /* a falling bomb with a blinking light */
    bomb(g,u){
      const c=0.45;
      g.fillStyle='#2b2148';g.beginPath();g.moveTo(c-0.12,0.05);g.lineTo(c+0.12,0.05);g.lineTo(c+0.2,0.28);g.lineTo(c-0.2,0.28);g.closePath();g.fill();
      g.beginPath();ell(g,c,0.7,0.4,0.42);paint(g,(()=>{const gr=g.createRadialGradient(c-0.12,0.55,0.03,c,0.7,0.42);gr.addColorStop(0,'#6b5d99');gr.addColorStop(1,'#120430');return gr;})(),0.035);
      tube(g,u,'#f9c80e','#fff4b8',0.04,()=>{g.moveTo(c-0.38,0.7);g.lineTo(c+0.38,0.7);});
      g.save();g.shadowColor='#ff2a6d';g.shadowBlur=0.5*u;g.beginPath();ell(g,c,0.45,0.08,0.08);g.fillStyle='#ff6ec7';g.fill();g.restore();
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

  return {SKINS,DOOR,LITE,CAR,PWC,INK,FONT,BOX,PAD,P,runner,setRunnerSheet,boulder,coin,shade,rr,ell,lin,tube,text};
});
