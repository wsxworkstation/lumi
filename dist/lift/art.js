/* 末班电梯: every picture is drawn here (an empty old hotel at night). No blood: what is wrong with somebody is the
   shape. A figure stands on 0,0 and is 1 high; a head is drawn around 0,0 with radius 1. */
(() => {
  'use strict';
  const TAU=Math.PI*2,INK='#17110f',rnd=LastLift.rng;
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
  const shape=f=>{const p=new Path2D();f(p);return p;};
  const oval=(x,y,rx,ry=rx,a=0)=>shape(p=>p.ellipse(x,y,rx,ry,a,0,TAU));
  const poly=(...pts)=>shape(p=>{pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();});
  const soft=(...pts)=>shape(p=>{const n=pts.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];p.moveTo(...m(pts[n-1],pts[0]));for(let i=0;i<n;i++)p.quadraticCurveTo(...pts[i],...m(pts[i],pts[(i+1)%n]));p.closePath();});
  function fill(g,path,col,o={}){   // a piece with a soft shadow on its right and below
    const {x=0,y=0,r=.2,line=.012,dark=.5}=o;g.fillStyle=col;g.fill(path);g.save();g.clip(path);
    const l=g.createLinearGradient(x-r,y-r*.4,x+r,y+r*.5);l.addColorStop(0,'rgba(255,240,215,.16)');l.addColorStop(.42,'rgba(255,240,215,0)');l.addColorStop(1,`rgba(10,5,14,${dark})`);g.fillStyle=l;g.fillRect(x-r*4,y-r*4,r*8,r*8);
    o.in?.();g.restore();if(line){g.strokeStyle=INK;g.lineWidth=line;g.lineJoin='round';g.stroke(path);}
  }
  const line=(g,pts,w,col,cap='round')=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap=cap;g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();};
  function limb(g,pts,w,col){line(g,pts,w+.02,INK);line(g,pts,w,col);g.save();g.translate(w*.2,0);line(g,pts,w*.45,'rgba(10,5,14,.3)');g.restore();}

  /* ---------- the guests ---------- */
  const WHO=[
    {zh:'背包客',en:'Backpacker',skin:'#d9a27c',hair:'#4a2d1d',h:1,top:'#2f7f86',leg:'#4b5568',shoe:'#7a4a2a'},
    {zh:'上班族',en:'Office lady',skin:'#ecc19f',hair:'#221a1c',h:.96,top:'#59606f',leg:'#34363f',shoe:'#16151a'},
    {zh:'婆婆',en:'Granny',skin:'#d8ab8c',hair:'#cfcac4',h:.84,top:'#7b5a86',leg:'#4f4152',shoe:'#3a2b2b'},
    {zh:'小朋友',en:'Little kid',skin:'#eebf9a',hair:'#3a241a',h:.68,top:'#e2b437',leg:'#3f5e84',shoe:'#b8403a'},
    {zh:'厨师',en:'Chef',skin:'#c98d66',hair:'#2a1c18',h:1,top:'#e9e6dd',leg:'#5d6470',shoe:'#22201f'},
    {zh:'清洁阿姨',en:'Cleaner',skin:'#c4906b',hair:'#33221e',h:.92,top:'#5d8a74',leg:'#4a4d55',shoe:'#8a8178'},
    {zh:'行李员',en:'Bellboy',skin:'#e0ae88',hair:'#2b1c17',h:.97,top:'#a33336',leg:'#2a2732',shoe:'#151317'},
    {zh:'穿浴袍的客人',en:'Guest in a robe',skin:'#e6b794',hair:'#5b3a27',h:.98,top:'#e8dcc9',leg:'#d9a98a',shoe:'#cfc3b2'},
    {zh:'中学生',en:'Student',skin:'#e8b892',hair:'#1f1614',h:.87,top:'#eef1f4',leg:'#24386b',shoe:'#f0f0f0'},
    {zh:'医生',en:'Doctor',skin:'#dba67e',hair:'#2b211f',h:1,top:'#f2f5f6',leg:'#3d6f8a',shoe:'#2c2f36'},
    {zh:'保安',en:'Guard',skin:'#b97f58',hair:'#1c1412',h:1.02,top:'#27406b',leg:'#1b2743',shoe:'#0f0f12'},
    {zh:'新娘',en:'Bride',skin:'#f0c8a8',hair:'#5a3322',h:.95,top:'#f7f1ea',leg:'#f7f1ea',shoe:'#e8d9c8'},
    {zh:'爷爷',en:'Grandpa',skin:'#d9aa88',hair:'#dcd8d2',h:.9,top:'#8a5a34',leg:'#5b5348',shoe:'#3a2a20'},
    {zh:'魔术师',en:'Magician',skin:'#e4b48e',hair:'#15121a',h:1,top:'#2a1d4a',leg:'#17131f',shoe:'#0c0a10'},
    {zh:'水管工',en:'Plumber',skin:'#cf9468',hair:'#6b3a1c',h:.95,top:'#5f6b3a',leg:'#5f6b3a',shoe:'#7a4a22'},
    {zh:'歌手',en:'Singer',skin:'#c98e68',hair:'#2a1210',h:.98,top:'#c51f3a',leg:'#c98e68',shoe:'#c51f3a'}];
  const PALE='#b9b2a6';

  function face(g,w,o){   // radius 1, looking at us; o: odd, rage, t
    const p=WHO[w],bad=o.odd,rage=o.rage||0,kid=w===3,old=w===2||w===12;
    if(bad==='noface'&&!rage){for(const s of [-1,1]){const l=g.createRadialGradient(s*.34,-.02,0,s*.34,-.02,.26);l.addColorStop(0,'rgba(30,10,14,.28)');l.addColorStop(1,'rgba(30,10,14,0)');g.fillStyle=l;g.fillRect(s*.34-.3,-.35,.6,.6);}g.strokeStyle='rgba(40,16,16,.25)';g.lineWidth=.05;g.beginPath();g.moveTo(-.2,.5);g.quadraticCurveTo(0,.47,.2,.5);g.stroke();return;}
    const hole=bad==='hollow'||rage,ey=.02,ex=.35,blinkNow=!bad&&(o.t||0)%3400<130;
    for(const s of [-1,1]){
      if(hole){const r=rage?.29:.25,l=g.createRadialGradient(s*ex,ey,r*.5,s*ex,ey,r*1.5);l.addColorStop(0,'rgba(8,2,6,1)');l.addColorStop(1,'rgba(8,2,6,0)');g.fillStyle=l;g.fillRect(s*ex-r*1.6,ey-r*1.6,r*3.2,r*3.2);g.fillStyle='#050204';g.beginPath();g.ellipse(s*ex,ey,r*.82,r*(rage?1.15:1),0,0,TAU);g.fill();g.fillStyle=rage?'#fff2c4':'#e8e0d0';g.beginPath();g.arc(s*ex,ey,rage?.07:.045,0,TAU);g.fill();continue;}
      g.fillStyle='#f6efe3';g.beginPath();g.ellipse(s*ex,ey,.18,blinkNow?.02:kid?.2:.15,0,0,TAU);g.fill();g.strokeStyle='#2a1a18';g.lineWidth=.05;g.beginPath();g.ellipse(s*ex,ey,.19,blinkNow?.02:.16,0,Math.PI*1.08,-Math.PI*.08);g.stroke();
      if(!blinkNow){g.fillStyle='#3a2519';g.beginPath();g.arc(s*ex*.97,ey+.02,bad==='grin'?.055:.1,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(s*ex*.97-.035,ey-.02,.03,0,TAU);g.fill();}
      const up=bad?0:.05;g.strokeStyle=old?'#a9a39c':p.hair;g.lineWidth=.07;g.lineCap='round';g.beginPath();g.moveTo(s*(ex-.17),ey-.27-up*2);g.quadraticCurveTo(s*ex,ey-.36,s*(ex+.18),ey-.24+up);g.stroke();
    }
    g.strokeStyle='rgba(90,40,30,.55)';g.lineWidth=.06;g.beginPath();g.moveTo(.02,.1);g.quadraticCurveTo(.13,.3,-.02,.31);g.stroke();
    if(old)for(const s of [-1,1]){g.lineWidth=.03;g.beginPath();g.moveTo(s*.26,.36);g.quadraticCurveTo(s*.42,.5,s*.36,.66);g.moveTo(s*.6,-.02);g.lineTo(s*.72,-.08);g.moveTo(s*.6,.05);g.lineTo(s*.73,.06);g.stroke();}
    if(rage||bad==='grin'){const mw=rage?.5:.74,open=rage?.95:.3,y=rage?.42:.36,m=shape(q=>{q.moveTo(-mw,y-(rage?.05:.24));q.quadraticCurveTo(0,y+(rage?-.16:.26),mw,y-(rage?.05:.24));q.quadraticCurveTo(mw*.8,y+open*1.25,0,y+open*1.25);q.quadraticCurveTo(-mw*.8,y+open*1.25,-mw,y-(rage?.05:.24));});
      g.fillStyle='#0a0305';g.fill(m);g.save();g.clip(m);const n=rage?7:11;g.fillStyle='#e6dcc2';for(let i=0;i<n;i++){const x=-mw+(i+.5)*2*mw/n,q=mw/n*.92,b=1-(x/mw)**2;const top=y-(rage?.05:.24)+(rage?-.02:.25)*b*1.0;
        if(rage){g.beginPath();g.moveTo(x-q,top-.12);g.lineTo(x+q,top-.12);g.lineTo(x,top+.26);g.fill();g.beginPath();g.moveTo(x-q,y+open*1.3*Math.sqrt(b)+.05);g.lineTo(x+q,y+open*1.3*Math.sqrt(b)+.05);g.lineTo(x,y+open*1.3*Math.sqrt(b)-.24);g.fill();}
        else{g.fillRect(x-q,top-.12,q*2-.012,.3);g.fillRect(x-q,top+.2,q*2-.012,.4);}}
      g.restore();g.strokeStyle='#2a0f12';g.lineWidth=.045;g.stroke(m);return;}
    g.strokeStyle='#8a3f3a';g.lineWidth=.075;g.lineCap='round';g.beginPath();
    if(!bad){g.moveTo(-.17,.56);g.quadraticCurveTo(0,.56+.1*Math.sin((o.t||0)/170),.17,.56);}else{g.moveTo(-.2,.55);g.quadraticCurveTo(0,.68,.2,.55);}g.stroke();
    if(kid)for(const s of [-1,1]){g.fillStyle='rgba(222,92,80,.32)';g.beginPath();g.arc(s*.55,.34,.15,0,TAU);g.fill();}
  }
  /* Codex pictures (img/). A guest is a body strip of 5 poses and a sheet of 8 heads; a monster is two poses. Until they are there, the drawings below are used. */
  const NECK=[234,250,296,359,234,265,246,242,285,234,226,254,273,234,254,242],HEAD=[.37,.37,.36,.35,.4,.37,.38,.37,.37,.37,.38,.37,.37,.42,.37,.38].map(v=>v*1.28),FACE={grin:2,hollow:3,noface:4,back:5,eyes:6},IMG={},MON={beast:1,crawl:1,case:1,lady:1,boss:.9,cat:1.1},SCARE=['beast','crawl','case','lady','boss','grin','hollow','noface','eyes'];   // MON: size
  const LIFT=['lift-door','cab-wall','cab-front','cab-floor','cab-ceil','panel','glass-1','glass-2',...[0,1,2,3,4,5,6,7].map(i=>'shaft-'+i)],HOTEL=[...['rooms','kitchen','pool','ball','boiler','garden','laundry','boss','lobby'].flatMap(k=>['wall-'+k,'floor-'+k,'ceil-'+k,'end-'+k]),'door-rooms','door-steel','door-boss','door-open','plant','cart','lamp','chair','table','sheet','barrel','tank','bush','sign','ring','chandelier','frame'];
  const has=n=>!!IMG[n],pic=(name,old,extra)=>(...a)=>{const m=IMG[name(...a)];if(!m)return old(...a);if(!extra)return m;const c=mk(m.width,m.height),g=c.getContext('2d');g.drawImage(m,0,0);extra(g,m,...a);return c;};   // the picture, or the drawing until it is there
  function load(){if(!load.p)load.p=Promise.all([...LIFT,'limb','claws',...WHO.flatMap((_,i)=>['body-'+i,'head-'+i]),...Object.keys(MON).flatMap(k=>[k+'-1',k+'-2']),...HOTEL,...SCARE.map(k=>'scare-'+k)].map((n,i)=>new Promise(r=>{let k=0;const go=()=>{const m=new Image();m.onload=()=>{IMG[n]=m;r();};m.onerror=()=>k++<3?setTimeout(go,900*k):r();m.src=`./img/${n}.webp?v=${load.v}`;};go();})));return load.p;}
  load.v=document.querySelector('meta[name="lift-version"]')?.content||'';
  const ready=w=>w in MON?!!(IMG[w+'-1']&&IMG[w+'-2']):!!(IMG['body-'+w]&&IMG['head-'+w]);
  const cell=(w,o)=>o.rage?7:o.away?5:FACE[o.odd]??(o.talk?1:0),headPic=(g,w,o)=>{const f=cell(w,o);g.drawImage(IMG['head-'+w],f%4*256,(f>>2)*256,256,256,0,0,256,256);};
  const GLOW={lady:[.908,.017,.03,.92,.035,.09,'190,225,255'],beast:[1.02,.015,.035,.73,.075,.2,'205,220,255'],boss:[.924,.02,.035,.934,.023,.1,'255,60,40']};
  function eyes(a){   // where the shining points go: height, half the distance, size, colour
    if(a.k==='person'){const w=a.who;return ready(w)?[(552-NECK[w]-24+108*HEAD[w])/390,37*HEAD[w]/390,.05,'255,242,205']:[.925*WHO[w].h,.036*WHO[w].h,.07,'255,242,205'];}
    const q=GLOW[a.k];return [...q.slice(ready(a.k)?0:3).slice(0,3),q[6]];
  }
  function monPic(g,k,o){   // feet on 192,552; the one on the ceiling is drawn hanging, its hands on y 24
    const t=o.t||0,ph=(o.step||0)*TAU,mv=o.still?0:1,hot=o.rage||o.hold,two=k==='beast'||k==='crawl'?Math.floor((o.step||0)*2)%2:k==='cat'?o.away:hot,s=MON[k]/390;g.save();g.scale(s,s);
    if(k==='crawl'){if('up' in o)g.scale(1,-1);else g.translate(0,-400);g.rotate(.03*Math.sin(t/260));g.translate(-192,-24);}
    else{g.translate(0,-Math.abs(Math.sin(ph))*(k==='lady'||k==='boss'?0:6)*mv);g.rotate((k==='case'?.035:k==='cat'?.03:.012)*Math.sin(ph)*mv+(k==='lady'||k==='boss'?.008*Math.sin(t/(hot?90:800)):0));g.translate(-192,-552);}
    g.drawImage(IMG[k+(two?'-2':'-1')],0,0);if(k==='beast'){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(8,4,26,.5)';g.fillRect(0,0,384,576);}g.restore();
  }
  function personPic(g,w,o){   // the cells are 390 px to one unit, feet on 192,552
    const odd=o.odd,t=o.t||0,rage=!!o.rage,ph=(o.step||0)*TAU,mv=o.still?0:1,s=HEAD[w],bad=odd&&!rage,up=odd==='tall'?100:0,nk=odd==='neck'?82:0,x=(rage?2:(o.away?3:0)+(mv||o.away?Math.floor((o.step||0)*2)%2:0))*384,ny=NECK[w],hip=Math.round(ny+(552-ny)*.52);
    g.save();g.scale(1/390,1/390);g.translate(0,(odd==='float'&&!o.flat?-40-6*Math.sin(t/500):0)-Math.abs(Math.sin(ph))*5*mv);g.rotate((bad?.045:.02)*Math.sin(ph)*mv+(o.still?.004*Math.sin(t/700+w):0));g.translate(-192,-552);
    const arm=(q,a,k)=>{if(!IMG.limb)return;g.save();g.translate(192+q*46,ny+32-up);g.rotate(a);g.scale(-q*k,k);g.drawImage(IMG.limb,-64,-12);g.restore();},B=IMG['body-'+w];
    if(odd==='arm3')for(const q of [-1,1])arm(q,-q*(2+.25*Math.sin(t/300+q)),.52);
    g.drawImage(B,x,0,384,hip,0,-up,384,hip);g.drawImage(B,x,hip,384,576-hip,0,hip-up,384,576-hip+up*(576-hip)/(552-hip));
    if(odd==='arms')for(const q of [-1,1])arm(q,-q*(.1+.05*Math.sin(t/400+q)),(552-ny-20)/372);
    if(nk)for(let i=0,n=20,h=(nk+20)/n;i<n;i++)g.drawImage(IMG['head-'+w],84,198+i*1.3,88,1.3,192-44*s+6*Math.sin(t/400+i*.25)*Math.sin(i/n*Math.PI),ny-nk+4+i*h,88*s,h+1);   // its own neck, pulled long
    g.translate(192,ny+24-up-nk);g.rotate(nk?.35*Math.sin(t/900):bad?.09+.05*Math.sign(Math.sin(ph*1.5))*mv:.02*Math.sin(ph));g.scale(s,s);if(odd==='upside'&&!rage){g.translate(0,-112);g.rotate(Math.PI);g.translate(0,112);}g.translate(-128,-226);headPic(g,w,o);g.restore();
  }
  function head(g,w,o={}){
    if(ready(w)){g.save();g.scale(1/76,1/76);if(o.odd==='upside'&&!o.rage)g.rotate(Math.PI);g.translate(-128,-120);headPic(g,w,o);g.restore();return;}
    if(o.odd==='upside'&&!o.rage){g.save();g.translate(0,.05);g.rotate(Math.PI);head(g,w,{...o,odd:'turned'});g.restore();return;}
    const p=WHO[w],back=(o.odd==='back'||o.away)&&!o.rage,skin=o.rage||o.odd==='noface'?mixC(p.skin,PALE,.6):o.odd?mixC(p.skin,PALE,.22):p.skin,hair=p.hair;
    const skull=shape(q=>{q.moveTo(-.86,-.25);q.bezierCurveTo(-.9,-1.15,.9,-1.15,.86,-.25);q.bezierCurveTo(.9,.45,.52,.98,0,1);q.bezierCurveTo(-.52,.98,-.9,.45,-.86,-.25);});
    const H=o2=>({r:1,line:.06,...o2}),hairBack=(path)=>fill(g,path,hair,H());
    if(w===1||w===5)hairBack(oval(0,-.95,w===1?.42:.2,.36));
    if(w===2)hairBack(oval(.0,-1.02,.4,.32));
    if(w===8)hairBack(soft([-1.02,-.9],[1.02,-.9],[1.12,.6],[.8,.8],[-.8,.8],[-1.12,.6]));
    if(w===11){fill(g,soft([-1,-1],[1,-1],[1.5,1.6],[1.2,2.3],[-1.2,2.3],[-1.5,1.6]),'rgba(245,240,250,.75)',H());hairBack(oval(0,-.95,.5,.34));}
    if(w===15)hairBack(soft([-.9,-1.15],[.9,-1.15],[1.3,.2],[1.25,1.7],[.6,1.5],[-.6,1.5],[-1.25,1.7],[-1.3,.2]));
    if(w===3)fill(g,shape(q=>{q.moveTo(-1.22,.7);q.bezierCurveTo(-1.5,-1.7,1.5,-1.7,1.22,.7);q.quadraticCurveTo(0,1.55,-1.22,.7);}),p.top,H());
    for(const s of [-1,1])fill(g,oval(s*.88,.08,.14,.22),skin,H({x:s*.88,r:.3}));
    fill(g,skull,skin,H());
    if(back&&w===12)fill(g,oval(0,.2,.9,.42),hair,H());else if(back){fill(g,shape(q=>{q.moveTo(-.9,-.2);q.bezierCurveTo(-.95,-1.2,.95,-1.2,.9,-.2);q.bezierCurveTo(.9,.4,.6,.75,0,.7);q.bezierCurveTo(-.6,.75,-.9,.4,-.9,-.2);}),hair,H());g.strokeStyle='rgba(255,240,215,.13)';g.lineWidth=.04;for(let i=-4;i<=4;i++){g.beginPath();g.moveTo(i*.05,-.95);g.quadraticCurveTo(i*.24,-.3,i*.17,.6);g.stroke();}}
    else face(g,w,o);
    // hair and hats
    const cap=(top,side,dip)=>shape(q=>{q.moveTo(-.93,side);q.bezierCurveTo(-1.08,top,1.08,top,.93,side);q.quadraticCurveTo(.62,-.42,dip,-.52);q.quadraticCurveTo(-.6,-.62,-.93,side);});
    if(w===0){if(!back)fill(g,cap(-1.35,-.05,-.1),hair,H());fill(g,shape(q=>{q.moveTo(-.98,-.42);q.bezierCurveTo(-.95,-1.4,.95,-1.4,.98,-.42);q.quadraticCurveTo(0,-.78,-.98,-.42);}),'#c4632d',H());if(!back)fill(g,shape(q=>{q.moveTo(-.6,-.55);q.quadraticCurveTo(0,-.95,.6,-.55);q.quadraticCurveTo(0,-.38,-.6,-.55);}),'#9c4a20',H());}
    if(w===1&&!back){fill(g,cap(-1.42,.1,.35),hair,H());g.strokeStyle='#2a2a30';g.lineWidth=.045;if(!o.rage&&o.odd!=='noface'&&o.odd!=='hollow')for(const s of [-1,1]){g.beginPath();g.arc(s*.35,.02,.25,0,TAU);g.stroke();}}
    if(w===2&&!back)fill(g,cap(-1.4,-.1,-.1),hair,H());
    if(w===3&&!back){fill(g,shape(q=>{q.moveTo(-.7,-.55);q.quadraticCurveTo(-.2,-.3,.05,-.62);q.quadraticCurveTo(.3,-.3,.72,-.55);q.quadraticCurveTo(0,-1.2,-.7,-.55);}),hair,H());g.strokeStyle=INK;g.lineWidth=.06;g.beginPath();g.moveTo(-.92,.35);g.bezierCurveTo(-1.02,-1.2,1.02,-1.2,.92,.35);g.stroke();}
    if(w===4){if(!back&&!o.rage){g.strokeStyle=hair;g.lineWidth=.12;g.beginPath();g.moveTo(-.3,.44);g.quadraticCurveTo(-.12,.32,0,.42);g.quadraticCurveTo(.12,.32,.3,.44);g.stroke();}fill(g,soft([-1.1,-1.1],[-1.25,-1.8],[-.55,-2.1],[0,-2.25],[.6,-2.1],[1.25,-1.8],[1.05,-1.1],[0,-.95]),'#efece4',H());fill(g,poly([-.88,-1.2],[.88,-1.2],[.9,-.52],[-.9,-.52]),'#dcd8cd',H());}
    if(w===5){fill(g,cap(-1.45,-.02,0),'#c25a4e',H({in(){g.fillStyle='rgba(255,240,215,.7)';for(let i=0;i<14;i++){g.beginPath();g.arc(-.9+(i%5)*.45,-1.05+Math.floor(i/5)*.28,.05,0,TAU);g.fill();}}}));}
    if(w===6){if(!back)fill(g,cap(-1.3,-.1,.2),hair,H());fill(g,poly([-.62,-1.38],[.72,-1.3],[.78,-.75],[-.7,-.84]),p.top,H());line(g,[[-.69,-.95],[.77,-.86]],.09,'#e0b252');fill(g,oval(.05,-1.38,.67,.12,.06),'#8b282c',H());}
    if(!back){
      if(w===8){fill(g,cap(-1.45,.05,.05),hair,H());for(const s of [-1,1])fill(g,poly([s*.62,-.72],[s*.95,-.86],[s*.92,-.52]),'#d8343c',H({line:.04}));}
      if(w===9)fill(g,cap(-1.42,-.12,.3),hair,H());
      if(w===11){fill(g,cap(-1.35,.1,0),hair,H());for(let i=-3;i<=3;i++)fill(g,oval(i*.24,-.98+Math.abs(i)*.07,.13,.12),i%2?'#fff':'#ffd9e0',H({x:i*.24,r:.2,line:.03}));}
      if(w===12){for(const s of [-1,1])fill(g,soft([s*.8,-.5],[s*1.05,-.3],[s*1,.15],[s*.8,.1]),hair,H({line:.04}));if(!o.rage&&o.odd!=='noface')line(g,[[-.3,.44],[0,.38],[.3,.44]],.14,hair);}
      if(w===13&&!o.rage&&o.odd!=='noface'){line(g,[[-.34,.38],[-.16,.44],[0,.39],[.16,.44],[.34,.38]],.06,hair);line(g,[[0,.78],[0,.95]],.12,hair);}
      if(w===14&&!o.rage&&o.odd!=='noface')line(g,[[-.34,.46],[-.12,.36],[0,.42],[.12,.36],[.34,.46]],.17,hair);
      if(w===15)fill(g,cap(-1.5,.25,-.35),hair,H());}
    if(w===9&&!back){fill(g,oval(0,-.78,.17),'#d6dce2',H({line:.05}));line(g,[[-.88,-.62],[0,-.76],[.88,-.62]],.07,'#333c46');}
    if(w===10){fill(g,soft([-1.02,-.5],[-1.12,-1.25],[0,-1.5],[1.12,-1.25],[1.02,-.5],[0,-.72]),'#1d3057',H());if(back)return;fill(g,soft([-.8,-.55],[0,-.8],[.8,-.55],[0,-.3]),'#0d1220',H());fill(g,poly([0,-1.25],[.14,-1.05],[0,-.86],[-.14,-1.05]),'#f0c24a',H({line:.03}));}
    if(w===13){fill(g,poly([-.72,-.72],[-.82,-2.05],[.82,-2.05],[.72,-.72]),'#17131f',H());line(g,[[-.73,-.85],[.73,-.85]],.2,'#c5283c','butt');fill(g,oval(0,-.68,1.18,.17),'#17131f',H());}
    if(w===14){fill(g,soft([-1.06,-.5],[-1.1,-1.35],[0,-1.6],[1.1,-1.35],[1.06,-.5],[0,-.68]),'#f2b51c',H());if(back)return;fill(g,oval(0,-.58,1.1,.15),'#d99a10',H());fill(g,oval(0,-1.08,.24),'#fff6cf',H({line:.05}));}
    if(o.odd==='eyes'&&!o.rage)for(const [x,y,r] of [[0,-.42,.15],[-.55,-.4,.1],[.55,-.42,.12],[-.62,.3,.12],[.6,.34,.1],[0,.84,.1]]){g.fillStyle='#fbf4e4';g.beginPath();g.ellipse(x,y,r*1.25,r,0,0,TAU);g.fill();g.strokeStyle='#2a1012';g.lineWidth=.04;g.stroke();g.fillStyle='#b3261e';g.beginPath();g.arc(x+.03*Math.sin((o.t||0)/300+x*9),y,r*.45,0,TAU);g.fill();}
    if(w===7)fill(g,soft([-1.05,-.35],[-1.15,-1.2],[-.3,-1.55],[.35,-1.75],[1.2,-1.1],[1,-.35],[.3,-.6],[-.4,-.58]),'#e9e1d4',H({in(){g.strokeStyle='rgba(120,100,90,.4)';g.lineWidth=.05;for(let i=0;i<5;i++){g.beginPath();g.moveTo(-1+i*.35,-.4);g.quadraticCurveTo(-.4+i*.2,-1.2,.5+i*.12,-1.6);g.stroke();}}}));
  }
  const hex=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16)),mixC=(a,b,k)=>{a=hex(a);b=hex(b);return `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*k))})`;};

  function person(g,w,o={}){   // o: odd, rage, step (walk phase), t, still
    if(ready(w))return personPic(g,w,o);
    const p=WHO[w],odd=o.odd,away=o.away,rage=o.rage||0,ph=(o.step||0)*Math.PI*2,mv=o.still?0:1,k=p.h,t=o.t||0;g.save();g.scale(k,k);
    const fl=odd==='float'&&!o.flat?-.1-.015*Math.sin(t/500):0,sway=(odd&&!rage?.05:.025)*Math.sin(ph)*mv+(o.still?.006*Math.sin(t/700+w):0),jerk=odd&&!rage?.03*Math.sign(Math.sin(ph*1.5))*mv:0;g.translate(0,fl);
    const skin=rage||odd?mixC(p.skin,PALE,rage?.55:.22):p.skin,robe=w===7,skirt=w===2||w===5||w===8||w===15,gown=w===11,tall=odd==='tall'?.26:0,neck=odd==='neck'?.2:0,sh=.135,bent=w===2||w===12?.03:0;if(tall)g.translate(0,-tall);
    // legs: one foot comes forward (lower, bigger) while the other is behind
    for(const s of [-1,1]){const f=Math.sin(ph+(s>0?Math.PI:0))*mv,lift=fl?-.0:Math.max(0,-f)*.055,x=s*.062,fy0=-lift+(f>0?f*.012:0);
      const fy=fy0+tall;limb(g,[[s*.05,-.46],[x+s*(.008+tall*.12),-.25+tall*.4-lift*.8],[x,-.05+fy]],robe||w===8||w===15?.055:tall?.06:.082,w===8?p.skin:p.leg);
      if(fl)fill(g,oval(x,-.005,.034,.06),p.shoe,{x,r:.06});else fill(g,soft([x-.05,fy+.005],[x-.045,fy-.065],[x+.045,fy-.065],[x+.05,fy+.005]),p.shoe,{x,y:-.03,r:.06});}
    g.save();g.rotate(sway*.35);
    const pack=()=>fill(g,soft([-.17,-.5],[-.19,-.84],[.19,-.84],[.17,-.5]),'#8a5a2c',{y:-.65,line:.013,in(){if(away){g.fillStyle='#6b431f';g.fillRect(-.12,-.62,.24,.1);line(g,[[-.17,-.74],[.17,-.74]],.012,INK);}}});if(w===0&&!away)pack();
    // extra or long arms
    const swing=s=>Math.sin(ph+(s>0?0:Math.PI))*mv;
    const arm=(s,len=1,y0=-.775,col=p.top,ang=0)=>{const q=swing(s),x0=s*(sh-.005),L=.33*len,ex=x0+s*(.045+.03*len)+ang*s*.05,ey=y0+L*.5-(rage?.14:0),hx=rage?s*.12:x0+s*(.03+.05*len)-q*.012+ang*s*.09,hy=rage?y0-.02+.05*Math.sin(t/60+s):y0+L+q*.03-ang*.1;
      limb(g,[[x0,y0],[ex,ey],[hx,hy]],.054,col);const R=.028*(1+(rage||len>1.5?.35:0));fill(g,oval(hx,hy+.02,R,R*1.15),skin,{x:hx,y:hy,r:.05});
      if(rage||len>1.5||ang)for(let i=-2;i<=2;i++)line(g,[[hx+i*.009,hy+.03],[hx+i*.019,hy+(rage?-.055:.095)*(ang?.6:1)]],.011,skin);
      return [hx,hy];};
    if(odd==='arm3'){for(const s of [-1,1])arm(s,.95,-.7,p.top,1.6+.3*Math.sin(t/300+s));}
    const hands=odd==='arms'?[arm(-1,2.15),arm(1,2.15)]:null;
    // body
    const torso=gown?soft([-.12,-.84],[.12,-.84],[.085,-.62],[.2,-.3],[.27,-.02],[-.27,-.02],[-.2,-.3],[-.085,-.62]):robe||w===3||w===9||w===13?soft([-.15,-.84],[.15,-.84],[.17,-.6],[.185,-.27],[-.185,-.27],[-.17,-.6]):skirt?soft([-.14,-.84],[.14,-.84],[.13,-.62],[.2,-.22],[-.2,-.22],[-.13,-.62]):soft([-.165,-.86],[.165,-.86],[.135,-.6],[.145,-.41],[-.145,-.41],[-.135,-.6]);
    if(neck||odd==='neck')limb(g,[[0,-.8],[.02*Math.sin(t/400),-.9],[0,-.86-neck]],.05,skin);else limb(g,[[0,-.8],[0,-.86]],.055,skin);
    fill(g,torso,p.top,{y:-.62,r:.19,line:.013,in(){
      const l=(a,b,c=.01,col='rgba(15,8,12,.5)')=>line(g,[a,b],c,col);
      if(away){   // seen from behind: only what a back has
        if(gown){for(let i=-4;i<=4;i++)l([i*.016,-.6],[i*.062,0],.008,'rgba(120,100,130,.35)');line(g,[[-.1,-.6],[.1,-.6]],.022,'#e6bcc8');}else l([0,-.84],[0,-.45],.008,'rgba(15,8,12,.3)');
        if(w===8){g.fillStyle='#24386b';g.fillRect(-.3,-.56,.6,.4);}if(w===2){g.fillStyle='#b98a5a';g.fill(poly([-.2,-.87],[.2,-.87],[0,-.5]));}if(w===5)line(g,[[-.16,-.6],[.16,-.6]],.022,'#e6dfd0');if(robe)line(g,[[-.18,-.56],[.18,-.56]],.03,'#c5b49c');if(w===6||w===10||w===14)line(g,[[-.17,-.45],[.17,-.45]],.035,'#1b1518');if(w===15){g.fillStyle='rgba(255,210,190,.8)';for(let i=0;i<46;i++)g.fillRect(-.18+(i*37%36)/100,-.82+(i*53%60)/100,.008,.008);}
        return;}
      if(w===0){l([0,-.85],[0,-.4],.012);for(const s of [-1,1])line(g,[[s*.075,-.86],[s*.095,-.58]],.032,'#6b431f');}
      if(w===1){g.fillStyle='#f0ece4';g.fill(poly([-.045,-.86],[.045,-.86],[0,-.64]));l([0,-.64],[0,-.42]);line(g,[[-.04,-.84],[.03,-.62],[.045,-.84]],.008,'#4a78b8');g.fillStyle='#fff';g.fillRect(.005,-.63,.05,.065);g.fillStyle='#4a78b8';g.fillRect(.013,-.62,.034,.02);}
      if(w===2){g.fillStyle='#b98a5a';g.fill(poly([-.2,-.86],[.2,-.86],[.06,-.58],[-.02,-.52],[-.1,-.6]));for(let i=0;i<8;i++)l([-.12+i*.035,-.6],[-.12+i*.035,-.5],.006,'#b98a5a');}
      if(w===3){l([0,-.84],[0,-.27],.01);g.fillStyle='#7a5c14';for(let i=0;i<3;i++){g.beginPath();g.arc(.02,-.72+i*.13,.012,0,TAU);g.fill();}g.fillStyle='rgba(90,60,10,.35)';g.fillRect(-.12,-.45,.08,.08);g.fillRect(.05,-.45,.08,.08);}
      if(w===4){g.fillStyle='#4a4e58';for(let i=0;i<4;i++)for(const s of [-1,1]){g.beginPath();g.arc(s*.045,-.78+i*.075,.01,0,TAU);g.fill();}g.fillStyle='#b9493f';g.fill(poly([-.06,-.87],[.06,-.87],[.02,-.8],[-.02,-.8]));g.fillStyle='#d6d2c8';g.fillRect(-.2,-.52,.4,.2);l([-.2,-.52],[.2,-.52]);}
      if(w===5){g.fillStyle='#e6dfd0';g.fill(poly([-.075,-.8],[.075,-.8],[.12,-.24],[-.12,-.24]));l([-.14,-.58],[.14,-.58],.014,'#c9bfae');}
      if(w===6){l([0,-.85],[0,-.42],.012,'#5a1517');g.fillStyle='#e7bd5b';for(let i=0;i<4;i++)for(const s of [-1,1]){g.beginPath();g.arc(s*.055,-.8+i*.09,.012,0,TAU);g.fill();}line(g,[[-.17,-.43],[.17,-.43]],.03,'#2a1a1c');}
      if(robe){g.fillStyle='#fffaf0';g.fill(poly([-.05,-.87],[0,-.66],[.05,-.87],[.09,-.87],[.02,-.58],[-.02,-.58],[-.09,-.87]));line(g,[[-.18,-.56],[.18,-.56]],.03,'#c5b49c');line(g,[[.01,-.56],[.03,-.42]],.02,'#c5b49c');}
      if(w===8){g.fillStyle='#24386b';g.fillRect(-.3,-.56,.6,.4);for(let i=-3;i<=3;i++)l([i*.045,-.55],[i*.062,-.2],.008,'rgba(8,12,30,.6)');line(g,[[-.03,-.84],[0,-.8],[.03,-.84]],.02,'#d8343c');line(g,[[0,-.8],[0,-.66]],.025,'#d8343c');}
      if(w===9){g.fillStyle='#6fb3c8';g.fill(poly([-.06,-.87],[.06,-.87],[.03,-.3],[-.03,-.3]));l([-.045,-.8],[-.03,-.28]);l([.045,-.8],[.03,-.28]);line(g,[[-.07,-.86],[-.06,-.7],[.02,-.64]],.013,'#2a2f3a');line(g,[[.07,-.86],[.07,-.72]],.013,'#2a2f3a');g.fillStyle='#c9d2d8';g.beginPath();g.arc(.03,-.635,.018,0,TAU);g.fill();g.fillStyle='#d8343c';g.fillRect(.08,-.7,.035,.01);g.fillRect(.0925,-.7125,.01,.035);}
      if(w===10){l([0,-.85],[0,-.42]);line(g,[[-.17,-.45],[.17,-.45]],.04,'#0c0f18');g.fillStyle='#f0c24a';g.fillRect(-.022,-.468,.044,.036);g.fill(poly([-.08,-.76],[-.05,-.72],[-.08,-.67],[-.11,-.72]));for(const s of [-1,1])line(g,[[s*.08,-.85],[s*.15,-.83]],.02,'#f0c24a');}
      if(gown){g.strokeStyle='rgba(120,100,130,.35)';g.lineWidth=.008;for(let i=-4;i<=4;i++){g.beginPath();g.moveTo(i*.016,-.6);g.quadraticCurveTo(i*.03,-.3,i*.062,0);g.stroke();}line(g,[[-.1,-.6],[.1,-.6]],.022,'#e6bcc8');for(let i=0;i<7;i++){g.fillStyle='#fff';g.beginPath();g.arc(-.24+i*.08,-.06,.014,0,TAU);g.fill();}}
      if(w===12){g.fillStyle='#e8e2d2';g.fill(poly([-.06,-.87],[.06,-.87],[0,-.68]));for(let i=0;i<4;i++){g.fillStyle='#3d2614';g.beginPath();g.arc(.012,-.65+i*.06,.01,0,TAU);g.fill();}l([0,-.68],[0,-.42]);for(let i=0;i<4;i++)l([-.17,-.76+i*.09],[.17,-.76+i*.09],.006,'rgba(255,220,170,.35)');}
      if(w===13){g.fillStyle='#b01f34';g.fill(poly([-.07,-.88],[.07,-.88],[.1,-.27],[-.1,-.27]));g.fillStyle='#17131f';g.fill(poly([-.055,-.88],[.055,-.88],[.06,-.42],[0,-.38],[-.06,-.42]));g.fillStyle='#f4efe6';g.fill(poly([-.03,-.88],[.03,-.88],[0,-.64]));g.fillStyle='#d9263c';g.fill(poly([-.04,-.86],[0,-.84],[.04,-.86],[.04,-.82],[0,-.84],[-.04,-.82]));}
      if(w===14){g.fillStyle='#e9dfc8';g.fillRect(-.2,-.9,.4,.17);g.fillStyle='#5f6b3a';for(const s of [-1,1]){line(g,[[s*.08,-.88],[s*.08,-.7]],.035,'#5f6b3a');g.fillStyle='#f0c24a';g.beginPath();g.arc(s*.08,-.7,.016,0,TAU);g.fill();}g.strokeStyle='rgba(8,14,40,.6)';g.lineWidth=.008;g.strokeRect(-.06,-.66,.12,.1);}
      if(w===15){g.fillStyle='rgba(255,210,190,.8)';for(let i=0;i<46;i++)g.fillRect(-.18+(i*37%36)/100,-.82+(i*53%60)/100,.008,.008);l([-.12,-.6],[.12,-.6],.012,'#7a0f22');}
    }});
    if(w===0&&away)pack();
    if(!hands){const a=arm(-1),b=arm(1);if(!rage){
      if(w===2&&!rage){line(g,[[b[0]+.01,b[1]],[b[0]+.03,-.01-fl]],.022,'#5a3418');line(g,[[b[0]-.03,b[1]-.01],[b[0]+.02,b[1]-.01]],.024,'#5a3418');}
      if(w===3&&!odd&&!o.inside){line(g,[[a[0],a[1]],[a[0]-.05,-1.12]],.005,'#ddd');fill(g,oval(a[0]-.05,-1.22,.085,.1),'#c94a44',{x:a[0]-.05,y:-1.22,r:.1});}
      if(w===5){line(g,[[b[0]+.02,b[1]+.32],[b[0],b[1]-.45]],.016,'#a8855a');line(g,[[b[0]-.02,b[1]+.36],[b[0]+.02,b[1]+.3],[b[0]+.07,b[1]+.37]],.045,'#cfc8ba');}
      if(w===8)fill(g,shape(q=>q.roundRect(a[0]-.07,a[1]-.02,.13,.14,.02)),'#8a3b2a',{x:a[0],y:a[1]+.05,r:.09});
      if(w===10){line(g,[[b[0],b[1]],[b[0]+.005,b[1]+.13]],.034,'#14161c');fill(g,oval(b[0]+.005,b[1]+.14,.026,.016),'#fff3b8',{line:.006});}
      if(w===11){for(let i=0;i<7;i++)fill(g,oval(a[0]+.02+Math.cos(i)*.045,a[1]-.0+Math.sin(i*2.1)*.04,.03),i%2?'#f3a5b5':'#fff4f0',{x:a[0],y:a[1],r:.05,line:.006});}
      if(w===12){line(g,[[b[0]+.01,b[1]],[b[0]+.03,-.01-fl]],.022,'#4a2a14');line(g,[[b[0]-.03,b[1]-.01],[b[0]+.02,b[1]-.01]],.024,'#4a2a14');}
      if(w===13)line(g,[[b[0]-.04,b[1]+.02],[b[0]+.1,b[1]-.1]],.014,'#efe9da');
      if(w===14){line(g,[[b[0],b[1]-.02],[b[0]+.02,b[1]+.17]],.026,'#a9b3bb');fill(g,soft([b[0]-.03,b[1]+.15],[b[0]+.07,b[1]+.15],[b[0]+.06,b[1]+.23],[b[0]-.01,b[1]+.23]),'#a9b3bb',{line:.008});}
      if(w===15){line(g,[[b[0],b[1]+.02],[b[0],b[1]-.05]],.018,'#22222a');fill(g,oval(b[0],b[1]-.07,.026),'#888e9a',{line:.007});}
      if(w===6)fill(g,soft([a[0]-.08,a[1]+.03],[a[0]+.06,a[1]+.03],[a[0]+.06,a[1]+.19],[a[0]-.08,a[1]+.19]),'#7a4a28',{x:a[0],y:a[1]+.1,r:.09});}}
    g.save();g.translate(bent+jerk*.4,-.925-neck);const tilt=odd==='neck'?.35*Math.sin(t/900):odd?.12+jerk*2:.03*Math.sin(ph);g.rotate(tilt);const r=w===3?.13:.104;g.scale(r,r);head(g,w,o);g.restore();
    g.restore();g.restore();
  }

  /* ---------- things that do not look like people ---------- */
  function beast(g,o={}){   // smoke on four long legs, two white eyes
    const t=o.t||0,ph=(o.step||0)*Math.PI*2;for(const [x,s,q] of [[-.24,-1,0],[.24,1,Math.PI],[-.12,-1,Math.PI],[.12,1,0]]){const f=Math.sin(ph+q),y=-Math.max(0,f)*.09;line(g,[[x*.6,-.52],[x*1.5,-.36+y],[x*1.25,-.02+y]],.05,'#08060b');for(let i=-1;i<=1;i++)line(g,[[x*1.25,-.02+y],[x*1.25+i*.035,.0+y]],.014,'#08060b');}
    const body=soft([-.2,-.38],[-.26,-.62],[-.12,-.78],[.12,-.78],[.26,-.62],[.2,-.38],[0,-.32]);g.fillStyle='#0b080f';g.fill(body);
    for(let i=0;i<9;i++){const a=i*.7+t/900,x=Math.sin(a*1.3+i)*.22,y=-.58-Math.abs(Math.cos(a+i))*.24,r=.06+.03*Math.sin(a*2),l=g.createRadialGradient(x,y,0,x,y,r*2);l.addColorStop(0,'rgba(20,14,28,.95)');l.addColorStop(1,'rgba(20,14,28,0)');g.fillStyle=l;g.fillRect(x-r*2,y-r*2,r*4,r*4);}
    g.save();g.translate(.015*Math.sin(t/130),-.7);g.scale(.17,.17);beastHead(g,o);g.restore();
  }
  function beastHead(g,o={}){
    const t=o.t||0,open=o.rage?1:.45;g.fillStyle='#0a070d';g.fill(soft([-1,-.6],[-.5,-1.15],[0,-.9],[.5,-1.15],[1,-.6],[.85,.5],[0,1.25],[-.85,.5]));g.strokeStyle='#2b2236';g.lineWidth=.06;g.stroke(soft([-1,-.6],[-.5,-1.15],[0,-.9],[.5,-1.15],[1,-.6],[.85,.5],[0,1.25],[-.85,.5]));
    for(const s of [-1,1]){const l=g.createRadialGradient(s*.42,-.18,0,s*.42,-.18,.6);l.addColorStop(0,'rgba(235,240,255,.75)');l.addColorStop(1,'rgba(235,240,255,0)');g.fillStyle=l;g.fillRect(s*.42-.6,-.8,1.2,1.2);g.fillStyle='#fdfcff';g.beginPath();g.ellipse(s*.42,-.18,.2,.15+.02*Math.sin(t/90),s*.35,0,TAU);g.fill();g.fillStyle='#08060b';g.beginPath();g.arc(s*.4,-.17,.045,0,TAU);g.fill();}
    const m=shape(q=>{q.moveTo(-.7,.25);q.quadraticCurveTo(0,.5,.7,.25);q.quadraticCurveTo(.4,.45+open,0,.5+open*.85);q.quadraticCurveTo(-.4,.45+open,-.7,.25);});g.fillStyle='#2a0d1c';g.fill(m);g.save();g.clip(m);g.fillStyle='#d9d3e2';for(let i=0;i<9;i++){const x=-.7+(i+.5)*1.4/9;g.beginPath();g.moveTo(x-.08,.2);g.lineTo(x+.08,.2);g.lineTo(x,.62);g.fill();g.beginPath();g.moveTo(x-.08,.62+open);g.lineTo(x+.08,.62+open);g.lineTo(x,.35+open*.6);g.fill();}g.restore();
  }
  function crawl(g,o={}){   // long and pale; hangs from the ceiling (the picture is turned over there)
    const t=o.t||0,ph=(o.step||0)*Math.PI*2,c='#b7ada2',c2='#8f867d';
    for(const [s,q,l] of [[-1,0,1],[1,Math.PI,1],[-1,Math.PI,.72],[1,0,.72]]){const f=Math.sin(ph+q)*.04;limb(g,[[s*.09,-.42],[s*.36*l,-.72+f],[s*.42*l,-.02+Math.max(0,f)*-1]],.05,l<1?c2:c);for(let i=-1;i<=2;i++)line(g,[[s*.42*l,-.03],[s*.42*l+i*.03-.015,.01]],.014,c);}
    fill(g,soft([-.16,-.3],[-.19,-.55],[0,-.64],[.19,-.55],[.16,-.3],[0,-.24]),'#6d6a72',{y:-.45,r:.2,in(){g.strokeStyle='rgba(20,12,16,.4)';g.lineWidth=.012;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-.16,-.54+i*.06);g.quadraticCurveTo(0,-.48+i*.06,.16,-.54+i*.06);g.stroke();}}});
    g.save();g.translate(0,-.43);g.rotate(Math.sin(t/500)*.25+(o.up?Math.PI:0));g.scale(.125,.125);crawlHead(g,o);g.restore();
  }
  function crawlHead(g,o={}){
    fill(g,shape(q=>{q.moveTo(-.86,-.25);q.bezierCurveTo(-.9,-1.15,.9,-1.15,.86,-.25);q.bezierCurveTo(.9,.45,.5,1.15,0,1.2);q.bezierCurveTo(-.5,1.15,-.9,.45,-.86,-.25);}),'#c4bab0',{r:1,line:.05});
    face(g,7,{...o,rage:o.rage||0,odd:'hollow'});g.strokeStyle='#17110f';g.lineWidth=.07;for(let i=-7;i<=7;i++){g.beginPath();g.moveTo(i*.07,-1.02);g.quadraticCurveTo(i*.2,-.9,Math.abs(i)<3?i*.15:i*.15,Math.abs(i)<3?-.35:.9);g.stroke();}
  }
  function lady(g,o={}){   // a white dress and black hair; she is only ever seen standing still
    const t=o.t||0,rage=o.rage;fill(g,soft([-.12,-.82],[.12,-.82],[.13,-.5],[.24,-.04],[.12,.0],[0,-.03],[-.12,.0],[-.24,-.04],[-.13,-.5]),'#dfe3ea',{y:-.5,r:.24,in(){g.strokeStyle='rgba(40,50,80,.3)';g.lineWidth=.01;for(let i=-4;i<=4;i++){g.beginPath();g.moveTo(i*.024,-.6);g.quadraticCurveTo(i*.03,-.3,i*.055,0);g.stroke();}const m=g.createLinearGradient(0,-.2,0,0);m.addColorStop(0,'rgba(30,24,30,0)');m.addColorStop(1,'rgba(30,24,30,.75)');g.fillStyle=m;g.fillRect(-.3,-.2,.6,.2);}});
    for(const s of [-1,1]){const h=rage?[s*.17,-.98]:[s*.17,-.36];limb(g,[[s*.11,-.76],[s*(rage?.27:.17),rage?-.78:-.56],h],.04,'#cfd4dc');for(let i=-1;i<=2;i++)line(g,[h,[h[0]+i*.02-.01,h[1]+(rage?-.09:.09)]],.012,'#b9bfca');}
    g.save();g.translate(0,-.92);g.rotate(rage?.1*Math.sin(t/50):.22);g.scale(.1,.1);ladyHead(g,o);g.restore();
  }
  function ladyHead(g,o={}){
    fill(g,shape(q=>{q.moveTo(-.84,-.25);q.bezierCurveTo(-.9,-1.15,.9,-1.15,.84,-.25);q.bezierCurveTo(.86,.45,.5,1.05,0,1.08);q.bezierCurveTo(-.5,1.05,-.86,.45,-.84,-.25);}),'#d5dae2',{r:1,line:.05});
    face(g,1,{...o,odd:'hollow'});const R=rnd(4),gap=o.rage?.62:.16;for(let i=0;i<34;i++){const s=i%2?1:-1,x=s*(gap*.4+R()*1.0);g.strokeStyle=['#0b0a10','#16141d','#201d29'][i%3];g.lineWidth=.1+R()*.07;g.lineCap='round';g.beginPath();g.moveTo(s*R()*.4,-1.02);g.bezierCurveTo(x*1.2,-.95,x*1.25,.2,Math.sign(x)*Math.max(gap,Math.abs(x))*1.05,1.5+R()*.8);g.stroke();}
  }
  function suitcase(g,o={}){
    const op=o.rage?1:0,ph=(o.step||0)*Math.PI*2,b=Math.abs(Math.sin(ph))*.02,gap=op?.2+.06*Math.sin((o.t||0)/60):.0;g.save();g.translate(0,-b);
    for(const s of [-1,1]){g.fillStyle='#1b1718';g.beginPath();g.arc(s*.2,-.025,.03,0,TAU);g.fill();}
    if(op){g.fillStyle='#2a0a12';g.fillRect(-.27,-.34-gap,.54,gap+.05);fill(g,soft([-.12,-.28],[.12,-.28],[.1,-.12],[0,-.05],[-.1,-.12]),'#b84a58',{y:-.2});}
    fill(g,shape(q=>q.roundRect(-.29,-.3,.58,.26,.035)),'#7a4526',{y:-.17,r:.3,in(){for(const s of [-1,1]){g.fillStyle='#4d2a16';g.fillRect(s*.17-.022,-.4,.044,.5);g.fillStyle='#d3a957';g.fillRect(s*.17-.026,-.24,.052,.04);}}});
    g.save();g.translate(0,-gap);fill(g,shape(q=>q.roundRect(-.29,-.5,.58,.2,.035)),'#8d5230',{y:-.4,r:.3,in(){for(const s of [-1,1]){g.fillStyle='#4d2a16';g.fillRect(s*.17-.022,-.6,.044,.5);}g.fillStyle='#d8c39a';g.fillRect(-.08,-.45,.13,.08);g.fillStyle='#a33336';g.fillRect(-.07,-.44,.11,.02);}});line(g,[[-.08,-.5],[-.07,-.56],[.07,-.56],[.08,-.5]],.025,'#3a2012');
    if(op){for(const s of [-1,1]){g.fillStyle='#f3e9c8';g.beginPath();g.ellipse(s*.1,-.41,.05,.04,s*.3,0,TAU);g.fill();g.fillStyle='#120608';g.beginPath();g.arc(s*.1,-.4,.018,0,TAU);g.fill();}}g.restore();
    if(op){g.fillStyle='#ece2c8';for(let i=0;i<9;i++){const x=-.24+i*.06;g.beginPath();g.moveTo(x-.028,-.3-gap);g.lineTo(x+.028,-.3-gap);g.lineTo(x,-.21-gap);g.fill();g.beginPath();g.moveTo(x-.028,-.29);g.lineTo(x+.028,-.29);g.lineTo(x,-.37);g.fill();}}
    g.restore();
  }
  function cat(g,o={}){
    if(ready('cat'))return monPic(g,'cat',o);
    const ph=(o.step||0)*Math.PI*2,t=o.t||0,c='#d58a3c',sit=o.still;g.save();
    line(g,[[.1,-.1],[.2,-.2-.02*Math.sin(t/300)],[.17,-.33+.02*Math.sin(t/260)]],.035,INK);line(g,[[.1,-.1],[.2,-.2-.02*Math.sin(t/300)],[.17,-.33+.02*Math.sin(t/260)]],.024,c);
    for(const s of [-1,1]){const f=sit?0:Math.max(0,Math.sin(ph+(s>0?Math.PI:0)))*.03;limb(g,[[s*.05,-.12],[s*.05,-.015-f]],.035,c);}
    fill(g,soft([-.1,-.03],[-.11,-.2],[0,-.27],[.11,-.2],[.1,-.03]),c,{y:-.14,r:.12,in(){if(o.away)return;g.fillStyle='#f2dcc0';g.beginPath();g.ellipse(0,-.09,.045,.08,0,0,TAU);g.fill();}});
    g.translate(0,-.28);for(const s of [-1,1])fill(g,poly([s*.1,-.04],[s*.095,-.15],[s*.025,-.09]),c,{x:s*.06,y:-.1,r:.06});
    fill(g,oval(0,0,.115,.095),c,{r:.12,in(){g.strokeStyle='#9c5a22';g.lineWidth=.014;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(i*.03,-.1);g.lineTo(i*.025,-.055);g.stroke();}}});if(o.away){g.restore();return;}
    for(const s of [-1,1]){g.fillStyle='#c8e27a';g.beginPath();g.arc(s*.045,-.005,.024,0,TAU);g.fill();g.fillStyle='#16110c';g.beginPath();g.ellipse(s*.045,-.005,.008,.02,0,0,TAU);g.fill();g.strokeStyle='rgba(255,250,240,.7)';g.lineWidth=.004;for(const k of [-1,1]){g.beginPath();g.moveTo(s*.03,.035);g.lineTo(s*.13,.03+k*.015);g.stroke();}}
    g.fillStyle='#c0605a';g.beginPath();g.arc(0,.025,.012,0,TAU);g.fill();g.strokeStyle='#5a2c1a';g.lineWidth=.008;g.beginPath();g.moveTo(-.025,.05);g.quadraticCurveTo(-.01,.06,0,.045);g.quadraticCurveTo(.01,.06,.025,.05);g.stroke();g.restore();
  }
  function boss(g,o={}){   // the manager of the hotel: too tall, too thin, very polite
    const t=o.t||0,hold=o.hold,sk='#cfc8bc';
    for(const s of [-1,1])limb(g,[[s*.04,-.5],[s*.05,-.25],[s*.045,-.03]],.052,'#14121a');for(const s of [-1,1])fill(g,oval(s*.05,-.015,.045,.022),'#0a090d',{r:.05});
    for(const s of [-1,1]){const p=hold?[[s*.1,-.76],[s*.24,-.8+.01*Math.sin(t/60)],[s*.33,-.6]]:[[s*.1,-.76],[s*.16,-.52],[s*.13,-.3+.01*Math.sin(t/600+s)]],h=p[2];limb(g,p,.042,'#191720');fill(g,oval(h[0],h[1],.026,.032),sk,{x:h[0],y:h[1],r:.05});for(let i=0;i<4;i++)line(g,hold?[[h[0],h[1]-.015+i*.012],[h[0]+s*.085,h[1]-.03+i*.024]]:[[h[0]-.018+i*.012,h[1]+.02],[h[0]-.024+i*.016,h[1]+.12]],.01,sk);}
    fill(g,soft([-.115,-.84],[.115,-.84],[.085,-.6],[.12,-.34],[.03,-.42],[-.03,-.42],[-.12,-.34],[-.085,-.6]),'#1a1822',{y:-.62,r:.16,in(){g.fillStyle='#e4ded0';g.fill(poly([-.035,-.85],[.035,-.85],[0,-.62]));g.fillStyle='#8f2328';g.fill(poly([-.045,-.835],[0,-.815],[.045,-.835],[.045,-.795],[0,-.815],[-.045,-.795]));g.strokeStyle='#caa04a';g.lineWidth=.007;g.beginPath();g.moveTo(.02,-.6);g.quadraticCurveTo(.05,-.55,.075,-.6);g.stroke();}});
    limb(g,[[0,-.82],[0,-.87]],.036,sk);g.save();g.translate(.004*Math.sin(t/80),-.925);g.rotate(.1*Math.sin(t/1100));g.scale(.068,.075);bossHead(g,o);g.restore();
  }
  function bossHead(g,o={}){
    fill(g,shape(q=>{q.moveTo(-.8,-.3);q.bezierCurveTo(-.85,-1.2,.85,-1.2,.8,-.3);q.bezierCurveTo(.82,.5,.42,1.2,0,1.22);q.bezierCurveTo(-.42,1.2,-.82,.5,-.8,-.3);}),'#d6cfc2',{r:1,line:.05});
    for(const s of [-1,1]){g.fillStyle='#060408';g.beginPath();g.ellipse(s*.34,-.12,.2,.26,0,0,TAU);g.fill();const l=g.createRadialGradient(s*.34,-.1,0,s*.34,-.1,.2);l.addColorStop(0,'rgba(255,70,50,1)');l.addColorStop(.35,'rgba(255,50,40,.5)');l.addColorStop(1,'rgba(255,40,30,0)');g.fillStyle=l;g.fillRect(s*.34-.2,-.3,.4,.4);}
    const w=.62,op=o.rage?.75:.26,m=shape(q=>{q.moveTo(-w,.28);q.quadraticCurveTo(0,.62,w,.28);q.quadraticCurveTo(.4,.58+op,0,.6+op);q.quadraticCurveTo(-.4,.58+op,-w,.28);});g.fillStyle='#12060a';g.fill(m);g.save();g.clip(m);g.fillStyle='#e9e0c9';for(let i=0;i<10;i++){const x=-w+(i+.5)*2*w/10;g.fillRect(x-.052,.2,.1,.36);g.fillRect(x-.052,.5+op*.75,.1,.5);}g.restore();g.strokeStyle='#17110f';g.lineWidth=.04;g.stroke(m);
    line(g,[[-.16,.25],[0,.19],[.16,.25]],.07,'#1a1518');fill(g,shape(q=>{q.moveTo(-.84,-.3);q.bezierCurveTo(-.95,-1.35,.95,-1.35,.84,-.3);q.quadraticCurveTo(.6,-.75,0,-.74);q.quadraticCurveTo(-.6,-.75,-.84,-.3);}),'#1a171d',{r:1,line:.05});line(g,[[0,-1.12],[-.02,-.76]],.03,'#5a525c');
  }
  const figure=(g,a,o)=>a.k!=='person'&&ready(a.k)?monPic(g,a.k,o):a.k==='person'?person(g,a.who,{...o,odd:a.odd}):a.k==='beast'?beast(g,o):a.k==='crawl'?crawl(g,o):a.k==='lady'?lady(g,o):a.k==='case'?suitcase(g,o):a.k==='cat'?cat(g,o):boss(g,o);
  const bigHead=(g,a,o)=>{const pic=a.k==='person'?o.late&&IMG['scare-'+a.odd]:IMG['scare-'+a.k];if(pic)g.drawImage(pic,-1.28,-1.28,2.56,2.56);else if(a.k==='person')head(g,a.who,{...o,odd:a.odd});else if(a.k==='beast')beastHead(g,o);else if(a.k==='crawl')crawlHead(g,o);else if(a.k==='lady')ladyHead(g,o);else if(a.k==='boss')bossHead(g,o);else{g.save();g.translate(0,1.5);g.scale(4.4,4.4);suitcase(g,o);g.restore();}};
  function claws(){   // the wrong shadow: far bigger than its owner, with long fingers
    if(IMG.claws)return IMG.claws;
    const c=mk(256,384),g=c.getContext('2d');g.fillStyle='rgba(4,2,8,.93)';g.fill(soft([96,20],[76,120],[88,190],[60,240],[72,330],[128,370],[184,330],[196,240],[168,190],[180,120],[160,20]));for(const s of [-1,1]){line(g,[[128+s*36,240],[128+s*92,190],[128+s*100,290]],20,'rgba(4,2,8,.95)');for(let i=-2;i<=2;i++)line(g,[[128+s*100,285],[128+s*100+i*12,350]],7,'rgba(4,2,8,.95)');line(g,[[128+s*24,350],[128+s*46,382]],16,'rgba(4,2,8,.95)');}return c;
  }

  /* ---------- the hotel ---------- */
  const LOOK={   // w: half width, h: height, len, light, amb, name
    rooms:{w:.95,h:1.72,len:6.2,light:[1,.62,.22],shade:[.32,.2,.62],amb:.42,zh:'客房走廊',en:'Guest rooms',door:1},
    kitchen:{w:1.25,h:1.85,len:6.2,light:[.72,1,.4],shade:[.12,.36,.5],amb:.42,zh:'厨房',en:'Kitchen'},
    pool:{w:1.9,h:2.3,len:7,light:[.1,.9,1],shade:[.36,.14,.7],amb:.42,zh:'游泳池',en:'Swimming pool'},
    ball:{w:1.9,h:2.6,len:7,light:[1,.62,.48],shade:[.38,.12,.62],amb:.46,zh:'宴会厅',en:'Ballroom'},
    boiler:{w:1,h:1.8,len:6.2,light:[1,.42,.06],shade:[.5,.08,.2],amb:.42,zh:'锅炉房',en:'Boiler room'},
    garden:{w:1.5,h:2.3,len:7,light:[.45,.8,1],shade:[.28,.3,.75],amb:.72,zh:'空中花房',en:'Glasshouse'},
    laundry:{w:1.3,h:1.85,len:6.2,light:[.62,.95,1],shade:[.42,.22,.5],amb:.42,zh:'洗衣房',en:'Laundry'},
    boss:{w:1,h:2.1,len:6.4,light:[1,.16,.12],shade:[.36,.06,.5],amb:.42,zh:'经理办公室',en:'The manager',door:1},
    lobby:{w:2,h:2.6,len:6.5,light:[1,.88,.6],shade:[.95,.85,.75],amb:.8,zh:'大堂',en:'Lobby'}};
  function surface(k,part,seed=1){   // 512 × 512
    const S=512,c=mk(S,S),g=c.getContext('2d'),R=rnd(seed*97+part.length*13+k.length),F=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
    const grime=(n,a)=>{for(let i=0;i<n;i++){const x=R()*S,y=R()*S,r=20+R()*90,l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,`rgba(12,6,8,${a*R()})`);l.addColorStop(1,'rgba(12,6,8,0)');g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r);}};
    const drips=(n,col='rgba(20,10,8,.35)')=>{for(let i=0;i<n;i++){const x=R()*S,l=40+R()*260,q=g.createLinearGradient(0,0,0,l);q.addColorStop(0,col);q.addColorStop(1,'rgba(20,10,8,0)');g.fillStyle=q;g.fillRect(x,0,3+R()*12,l);}};
    const cracks=(n,col='rgba(8,4,6,.6)')=>{for(let i=0;i<n;i++){let x=R()*S,y=R()*S;g.strokeStyle=col;g.lineWidth=1+R()*2;g.beginPath();g.moveTo(x,y);for(let j=0;j<7;j++){x+=R()*50-25;y+=R()*44-12;g.lineTo(x,y);}g.stroke();}};
    const tiles=(n,a,b,gap,wob=.1)=>{const s=S/n;F(gap,0,0,S,S);for(let y=0;y<n;y++)for(let x=0;x<n;x++){F((x+y)%2?a:b,x*s+1.5,y*s+1.5,s-3,s-3);F(`rgba(0,0,0,${R()*wob*2})`,x*s+1.5,y*s+1.5,s-3,s-3);F('rgba(255,255,255,.07)',x*s+3,y*s+3,s-6,3);}};
    const wood=(a,b,n=8)=>{for(let i=0;i<n;i++){F(i%2?a:b,i*S/n,0,S/n,S);F('rgba(0,0,0,.45)',i*S/n,0,2.500,S);g.strokeStyle='rgba(0,0,0,.14)';for(let j=0;j<5;j++){const x=(i+R())*S/n;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+6,S*.3,x-6,S*.6,x+3,S);g.stroke();}}};
    const peel=n=>{for(let i=0;i<n;i++){const x=R()*S,y=R()*300,w=30+R()*60,h=50+R()*110;g.fillStyle='#8d7f68';g.fill(soft([x,y],[x+w,y+8],[x+w*.8,y+h],[x+w*.3,y+h*.8]));g.fillStyle='rgba(0,0,0,.35)';g.fill(soft([x+w*.3,y+h*.8],[x+w*.8,y+h],[x+w*.6,y+h+22]));}};
    if(part==='floor'){
      if(k==='rooms'||k==='boss'){F(k==='boss'?'#2c0a10':'#6b1d22',0,0,S,S);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.save();g.translate((x+.5)*128,(y+.5)*128);g.strokeStyle=k==='boss'?'#5a1a1e':'#b98a48';g.lineWidth=5;g.beginPath();g.arc(0,0,34,0,TAU);g.moveTo(0,-60);g.lineTo(60,0);g.lineTo(0,60);g.lineTo(-60,0);g.closePath();g.stroke();g.fillStyle=k==='boss'?'#4a1216':'#8e3130';g.beginPath();g.arc(0,0,16,0,TAU);g.fill();g.restore();}for(let i=0;i<2600;i++)F(`rgba(${R()<.5?'0,0,0':'255,220,180'},${R()*.12})`,R()*S,R()*S,2,4);}
      else if(k==='kitchen')tiles(8,'#8f948c','#3c4040','#22201e');else if(k==='pool')tiles(8,'#7fb0b0','#6b9ea2','#2c4a50');else if(k==='laundry')tiles(6,'#8d959a','#80898f','#454b50');
      else if(k==='ball'){wood('#7a4c2a','#6b4124',4);for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2){g.save();g.beginPath();g.rect(i*128,j*128,128,128);g.clip();for(let q=0;q<4;q++)F(q%2?'#80512e':'#653c20',i*128,j*128+q*32,128,31);g.restore();}}
      else if(k==='boiler'){F('#2f2b2a',0,0,S,S);g.strokeStyle='#574c46';g.lineWidth=9;for(let i=0;i<=16;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,S);g.stroke();}g.lineWidth=5;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(0,i*64);g.lineTo(S,i*64);g.stroke();}}
      else if(k==='garden'){F('#22351f',0,0,S,S);for(let i=0;i<34;i++){const x=R()*S,y=R()*S;fill(g,soft([x-44,y-24],[x+40,y-30],[x+48,y+26],[x-40,y+30]),['#6f7468','#7d8074','#646a60'][i%3],{x,y,r:50,line:3});}for(let i=0;i<500;i++)line(g,[[R()*S,R()*S]].flatMap(([x,y])=>[[x,y],[x+R()*8-4,y-9]]),2,`rgba(${60+R()*40|0},${110+R()*50|0},60,.5)`);}
      else tiles(4,'#e8dcc4','#b99b74','#6b5a44',.04);
      if(k!=='lobby'){grime(14,.5);}return c;}
    if(part==='ceil'){F({rooms:'#6d6252',kitchen:'#6e736c',pool:'#4b6a70',ball:'#5b3a34',boiler:'#2b2422',garden:'#1b2c3a',laundry:'#6b7276',boss:'#2a1214',lobby:'#e6d8ba'}[k],0,0,S,S);if(k==='garden'){for(let i=0;i<60;i++)F('rgba(235,240,255,.8)',R()*S,R()*S,2,2);g.strokeStyle='#0c1216';g.lineWidth=12;for(let i=0;i<=4;i++){g.strokeRect(i*128,-10,128,540);}}else{g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=5;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(0,i*128);g.lineTo(S,i*128);g.moveTo(i*128,0);g.lineTo(i*128,S);g.stroke();}}
      if(k==='boiler')for(let i=0;i<5;i++){const l=g.createLinearGradient(i*100+10,0,i*100+70,0);l.addColorStop(0,'#241512');l.addColorStop(.4,'#8a5038');l.addColorStop(1,'#1c100e');g.fillStyle=l;g.fillRect(i*100+10,0,60,S);}if(k!=='lobby')grime(16,.6);return c;}
    // walls
    if(k==='rooms'||k==='boss'){const a=k==='boss';F(a?'#3d1218':'#3f5a4c',0,0,S,S);g.strokeStyle=a?'#5f2025':'#5f7c66';g.lineWidth=4;for(let y=0;y<4;y++)for(let x=0;x<5;x++){g.save();g.translate(x*128+(y%2?64:0),y*100+30);for(const s of [-1,1]){g.beginPath();g.moveTo(0,44);g.bezierCurveTo(s*54,20,s*34,-34,0,-46);g.moveTo(0,26);g.bezierCurveTo(s*20,12,s*16,-10,0,-18);g.stroke();}g.restore();}peel(a?1:3);drips(7);F(a?'#241012':'#4d3020',0,360,S,152);for(let i=0;i<4;i++){g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=6;g.strokeRect(i*128+18,386,92,92);g.strokeStyle='rgba(255,220,170,.12)';g.lineWidth=2;g.strokeRect(i*128+23,391,82,82);}F(a?'#3a1a1a':'#6b452c',0,352,S,14);F('#1a0f0b',0,494,S,18);}
    else if(k==='kitchen'||k==='laundry'||k==='pool'){const pl=k==='pool';tiles(pl?16:8,pl?'#4f8f98':'#b9beb2',pl?'#5b9da4':'#aab0a6',pl?'#24464e':'#5a5c55');if(pl)F('#1f4f73',0,200,S,34);drips(12,'rgba(70,52,20,.4)');
      if(k==='kitchen'){F('#7b8488',0,300,S,212);F('#a9b2b5',0,292,S,16);for(let i=0;i<3;i++){g.strokeStyle='#4a5154';g.lineWidth=5;g.strokeRect(i*170+12,322,146,170);F('#d0d6d6',i*170+60,340,50,8);}for(let i=0;i<6;i++){line(g,[[40+i*84,60],[40+i*84,96]],5,'#33363a');fill(g,i%2?oval(40+i*84,130,30):soft([14+i*84,100],[66+i*84,100],[60+i*84,160],[20+i*84,160]),i%2?'#5a5552':'#9a5a34',{x:40+i*84,y:130,r:40,line:3});}F('#33363a',0,54,S,8);}
      if(k==='laundry')for(let i=0;i<2;i++){fill(g,shape(q=>q.roundRect(20+i*256,190,216,316,14)),'#cfd3d2',{x:128+i*256,y:340,r:170,line:5});F('#7d8a92',40+i*256,208,176,38);fill(g,oval(128+i*256,374,82),'#56606a',{x:128+i*256,y:374,r:90,line:6});fill(g,oval(128+i*256,374,60),'#101a24',{x:128+i*256,y:374,r:70,line:4});if(i===seed%2)for(const s of [-1,1]){g.fillStyle='#e8e4d2';g.beginPath();g.arc(128+i*256+s*18,368,6,0,TAU);g.fill();}}}
    else if(k==='ball'){F('#5a1f2b',0,0,S,S);for(let i=0;i<2;i++){g.strokeStyle='#b98d44';g.lineWidth=7;g.strokeRect(i*256+28,40,200,330);g.lineWidth=2;g.strokeRect(i*256+42,54,172,302);}for(const x of [0,232,488])for(let j=0;j<5;j++)F(j%2?'#7d2430':'#48121d',x+j*9-10,0,9,400);F('#3a1a17',0,400,S,112);F('#b98d44',0,396,S,7);drips(5);}
    else if(k==='boiler'){F('#2a1714',0,0,S,S);for(let y=0;y<16;y++)for(let x=-1;x<8;x++)F(['#6b372a','#5b2e25','#74402f'][Math.floor(R()*3)],x*68+(y%2?34:0)+2,y*32+2,64,28);for(const [y,h] of [[70,40],[130,24],[400,52]]){const l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,'#2a1a16');l.addColorStop(.35,'#b06a44');l.addColorStop(1,'#1c110f');g.fillStyle=l;g.fillRect(0,y,S,h);for(let i=0;i<3;i++)F('#3f2a22',i*180+30,y-5,20,h+10);}fill(g,oval(360,250,46),'#d8cfb8',{x:360,y:250,r:50,line:9});line(g,[[360,250],[390,226]],5,'#a5222a');}
    else if(k==='garden'){const l=g.createLinearGradient(0,0,0,S);l.addColorStop(0,'#1c3550');l.addColorStop(1,'#33566a');g.fillStyle=l;g.fillRect(0,0,S,S);if(seed%2){g.fillStyle='#eef2ea';g.beginPath();g.arc(350,130,44,0,TAU);g.fill();}g.strokeStyle='#121b1c';g.lineWidth=14;for(let i=0;i<=3;i++)g.strokeRect(i*170,-8,170,250);F('#26392c',0,420,S,92);for(let i=0;i<120;i++){const x=R()*S,y=i<60?380+R()*130:R()*S,s=8+R()*18;g.fillStyle=['#23492c','#356b3a','#1b3823','#4a7a3c'][i%4];g.beginPath();g.ellipse(x,y,s,s*.45,R()*3,0,TAU);g.fill();}}
    else{F('#e9ddc2',0,0,S,S);for(let i=0;i<2;i++){F('#d5c29c',i*256+20,30,216,380);g.strokeStyle='#b98d44';g.lineWidth=6;g.strokeRect(i*256+20,30,216,380);}F('#8a5c34',0,420,S,92);F('#b98d44',0,414,S,8);return c;}
    grime(12,.55);cracks(3);return c;
  }
  function endWall(k){   // what is at the far end
    const c=mk(512,512),g=c.getContext('2d');
    if(k==='lobby'){const l=g.createLinearGradient(0,0,0,512);l.addColorStop(0,'#8fc4e6');l.addColorStop(.55,'#ffdca0');l.addColorStop(.75,'#ffb469');l.addColorStop(1,'#f3e6c8');g.fillStyle=l;g.fillRect(0,0,512,512);g.fillStyle='#fff6d6';g.beginPath();g.arc(256,300,52,0,TAU);g.fill();g.fillStyle='#8d7f8a';for(let i=0;i<14;i++){const h=60+(i*53%90);g.fillRect(i*38-6,390-h,34,h+20);}g.fillStyle='#6f8a4e';g.fillRect(0,395,512,117);g.strokeStyle='#6b4a28';g.lineWidth=20;for(let i=0;i<4;i++)g.strokeRect(i*128,60,128,470);g.fillStyle='#8a5c34';g.fillRect(0,0,512,70);g.fillStyle='#ffe9b0';g.textAlign='center';g.font='900 44px "Noto Sans SC",sans-serif';g.fillText('出口 EXIT',256,50);return c;}
    g.drawImage(surface(k,'wall',3),0,0);
    if(k==='pool'||k==='garden'){return c;}
    fill(g,shape(q=>q.rect(136,120,240,392)),'#3a2418',{x:256,y:300,r:180,line:10});for(const x of [148,262])fill(g,shape(q=>q.rect(x,134,104,376)),k==='boss'?'#5a1519':'#6b4128',{x:x+50,y:300,r:110,line:5,in(){g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=6;g.strokeRect(x+16,160,72,130);g.strokeRect(x+16,316,72,160);}});
    for(const x of [240,272]){g.fillStyle='#d3a957';g.beginPath();g.arc(x,320,8,0,TAU);g.fill();}
    if(k==='boss'){g.fillStyle='#d3a957';g.fillRect(196,70,120,38);g.fillStyle='#24100c';g.font='900 26px "Noto Sans SC",sans-serif';g.textAlign='center';g.fillText('经理室',256,99);}
    return c;
  }
  function roomDoor(no,k,open){   // 256 × 512, with the frame
    const c=mk(256,512),g=c.getContext('2d'),red=k==='boss';g.fillStyle='#24150e';g.fillRect(0,0,256,512);const col={kitchen:'#7d8688',pool:'#3f7684',laundry:'#7b8a94',boiler:'#6b3a2a',garden:'#3f5f48'}[k]||(red?'#54161a':'#74492c');
    if(open){const l=g.createLinearGradient(20,0,236,0);l.addColorStop(0,'#020103');l.addColorStop(1,'#0c070a');g.fillStyle=l;g.fillRect(20,20,216,492);fill(g,poly([20,20],[74,44],[74,512],[20,512]),col,{x:45,y:260,r:120,line:4});return c;}
    fill(g,shape(q=>q.rect(20,20,216,492)),col,{x:128,y:250,r:190,line:6,in(){g.strokeStyle='rgba(0,0,0,.42)';g.lineWidth=8;g.strokeRect(48,60,160,170);g.strokeRect(48,276,160,200);g.strokeStyle='rgba(255,230,190,.13)';g.lineWidth=3;g.strokeRect(55,67,146,156);}});
    g.fillStyle='#d3a957';g.beginPath();g.arc(206,262,11,0,TAU);g.fill();g.fillRect(94,96,68,34);g.fillStyle='#24150e';g.font='700 26px Georgia';g.textAlign='center';g.fillText(no,128,122);return c;
  }
  function liftDoor(){   // both halves; the glass is cut out
    const c=mk(512,512),g=c.getContext('2d');for(const x of [0,256]){const l=g.createLinearGradient(x,0,x+256,0);l.addColorStop(0,'#6b4a22');l.addColorStop(.3,'#c79a50');l.addColorStop(.55,'#a87a38');l.addColorStop(1,'#5c3d1a');g.fillStyle=l;g.fillRect(x,0,256,512);
      for(let i=0;i<9;i++){g.strokeStyle='rgba(40,22,8,.45)';g.lineWidth=3;g.beginPath();g.moveTo(x+128,506);g.lineTo(x+(i/8)*256,372);g.stroke();}g.strokeStyle='rgba(40,22,8,.7)';g.lineWidth=5;g.strokeRect(x+12,372,232,130);
      g.clearRect(x+34,34,188,316);g.strokeStyle='#4d3214';g.lineWidth=9;g.strokeRect(x+34,34,188,316);g.strokeStyle='#e2ba6c';g.lineWidth=3;g.strokeRect(x+28,28,200,328);
      g.strokeStyle='#8d6630';g.lineWidth=9;g.beginPath();g.moveTo(x+128,34);g.lineTo(x+128,350);g.moveTo(x+34,130);g.lineTo(x+222,130);g.stroke();}
    g.fillStyle='#1d1207';g.fillRect(252,0,8,512);return c;
  }
  function prints(n){   // what the last ones left on the glass (same shape as liftDoor)
    const pics=has('glass-1')&&has('glass-2');
    const c=mk(512,512),g=c.getContext('2d'),R=rnd(77);g.save();g.beginPath();g.rect(34,34,188,316);g.rect(290,34,188,316);g.clip();
    for(let i=0;i<n;i++){if(pics&&i<2){const m=IMG['glass-'+(i+1)];g.drawImage(m,0,0);g.drawImage(m,0,0);continue;}
      const x=[150,350,92,430][i],y=[190,230,280,120][i];if(!pics){g.save();g.translate(x,y);g.rotate((R()-.5)*.9);g.fillStyle='rgba(214,232,236,.5)';g.beginPath();g.ellipse(0,0,21,25,0,0,TAU);g.fill();for(let j=0;j<5;j++){const a=-2.3+j*.42;line(g,[[Math.cos(a)*20,Math.sin(a)*22],[Math.cos(a)*(j?52:40),Math.sin(a)*(j?56:34)]],10,'rgba(214,232,236,.5)');}for(let j=0;j<3;j++)line(g,[[-10+j*10,20],[-12+j*11,60+R()*40]],7,'rgba(214,232,236,.22)');g.restore();}
      const cx=[200,310,60,460][i],cy=[90,310,150,200][i];g.strokeStyle='rgba(240,250,255,.85)';for(let j=0;j<11;j++){let a=j*.57+R()*.3,px=cx,py=cy;g.lineWidth=pics?1.3:2.4;g.beginPath();g.moveTo(px,py);for(let q=0;q<4;q++){a+=(R()-.5)*.6;px+=Math.cos(a)*(16+R()*22);py+=Math.sin(a)*(16+R()*22);g.lineTo(px,py);}g.stroke();}g.lineWidth=1.4;for(const r of [18,36]){g.beginPath();for(let j=0;j<=9;j++)g.lineTo(cx+Math.cos(j*.7)*r*(.8+R()*.4),cy+Math.sin(j*.7)*r*(.8+R()*.4));g.stroke();}}
    g.restore();return c;
  }
  function cabin(part){   // the lift's own walls: dark panels, brass, a mirror
    const c=mk(512,512),g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,512);
    if(part==='floor'){g.fillStyle='#2a1a16';g.fillRect(0,0,512,512);for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=(x+y)%2?'#a62a35':'#1c1626';g.fillRect(x*64+2,y*64+2,60,60);}return c;}
    if(part==='ceil'){g.fillStyle='#0f4a50';g.fillRect(0,0,512,512);g.strokeStyle='#b98a48';g.lineWidth=8;g.strokeRect(40,40,432,432);g.fillStyle='#17100c';g.fillRect(330,60,110,110);g.strokeRect(330,60,110,110);return c;}
    l.addColorStop(0,'#17706a');l.addColorStop(1,'#0a3440');g.fillStyle=l;g.fillRect(0,0,512,512);for(let i=0;i<4;i++){g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=7;g.strokeRect(i*128+14,24,100,230);g.strokeRect(i*128+14,330,100,160);g.strokeStyle='rgba(255,220,160,.16)';g.lineWidth=2;g.strokeRect(i*128+20,30,88,218);}g.fillStyle='#f0b94e';g.fillRect(0,282,512,16);g.fillStyle='#6b4a22';g.fillRect(0,296,512,5);return c;
  }
  function front(){   // around the door, seen from inside (transparent where the door is)
    const c=cabin('wall'),g=c.getContext('2d');g.fillStyle='#8d6630';g.fillRect(70,40,372,472);g.fillStyle='#d9ae62';g.fillRect(78,48,356,464);g.clearRect(88,58,336,454);return c;
  }
  function panel(on){   // the buttons by the door
    const c=mk(128,256),g=c.getContext('2d');fill(g,shape(q=>q.roundRect(8,8,112,240,12)),'#b98a48',{x:64,y:128,r:110,line:5});for(let i=0;i<10;i++){const x=40+(i%2)*48,y=40+Math.floor(i/2)*42;g.fillStyle=on===i?'#ffd77a':'#3a2415';g.beginPath();g.arc(x,y,15,0,TAU);g.fill();g.fillStyle=on===i?'#3a2415':'#e9cf98';g.font='700 15px Georgia';g.textAlign='center';g.fillText([13,17,9,12,5,8,3,4,'G',1][i],x,y+5);}return c;
  }
  function shaftSay(g,i){const say=['','还没到','','不要让他进来','','17','有人在看你',''][i%8];if(say){g.save();g.translate(256,120);g.rotate(-.05);g.fillStyle='rgba(205,60,48,.85)';g.font=`900 ${say.length>4?52:74}px "Noto Sans SC",sans-serif`;g.textAlign='center';g.fillText(say,0,0);g.restore();}}
  function shaft(i){   // 512 × 768: what goes past outside while the lift moves
    const c=mk(512,768),g=c.getContext('2d'),R=rnd(i*31+5);g.fillStyle='#3a3634';g.fillRect(0,0,512,768);for(let y=0;y<24;y++)for(let x=-1;x<7;x++){g.fillStyle=['#4b4541','#443e3b','#524b46'][Math.floor(R()*3)];g.fillRect(x*80+(y%2?40:0)+2,y*32+2,76,28);}
    g.fillStyle='#2a2422';g.fillRect(0,0,512,46);g.fillStyle='#6b5a4a';g.fillRect(0,10,512,12);for(const x of [46,452]){g.fillStyle='#17130f';g.fillRect(x,0,14,768);g.fillStyle='#7d6a52';g.fillRect(x+3,0,3,768);}
    shaftSay(g,i);
    if(i%2){const th=['rooms','ball','pool','boiler'][(i>>1)%4],L=LOOK[th];g.fillStyle='#100b0a';g.fillRect(120,210,272,520);const m=g.createLinearGradient(0,220,0,730);m.addColorStop(0,`rgb(${L.light.map(v=>v*120|0)})`);m.addColorStop(1,`rgb(${L.light.map(v=>v*46|0)})`);g.fillStyle=m;g.fillRect(132,222,248,508);g.fillStyle='rgba(0,0,0,.35)';g.fill(poly([132,222],[210,330],[210,620],[132,730]));g.fill(poly([380,222],[302,330],[302,620],[380,730]));
      g.save();g.translate(256,726);g.scale(400,400);if(i%4===1)person(g,i%8,{still:1,odd:i%8===5?'grin':i%3?'back':null,t:900});else beast(g,{t:900});g.restore();const s=g.createLinearGradient(0,222,0,730);s.addColorStop(0,'rgba(6,3,6,.1)');s.addColorStop(1,'rgba(6,3,6,.55)');g.fillStyle=s;g.fillRect(132,222,248,508);g.strokeStyle='#6b4a22';g.lineWidth=12;g.strokeRect(126,216,260,520);}
    for(let j=0;j<9;j++){const x=R()*512,y=R()*768,r=60+R()*90,l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,'rgba(8,4,4,.5)');l.addColorStop(1,'rgba(8,4,4,0)');if(!(i%2)||y<210){g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r);}}return c;
  }
  const PROPS={   // 256 × 256, standing on the bottom edge
    plant(g){fill(g,poly([90,180],[166,180],[156,252],[100,252]),'#7a4632',{x:128,y:215,r:50,line:4});for(let i=0;i<11;i++){const a=-Math.PI/2+(i-5)*.26,l=90+(i*37%50),x=128+Math.cos(a)*l,y=178+Math.sin(a)*l;line(g,[[128,180],[128+Math.cos(a)*l*.6,178+Math.sin(a)*l*.75],[x,y+24]],4,'#4a4a26');g.fillStyle=i%3?'#5a6b34':'#8a6b34';g.beginPath();g.ellipse(x,y+28,22,9,a+1.2,0,TAU);g.fill();}},
    cart(g){line(g,[[50,236],[50,60],[128,20],[206,60],[206,236]],9,'#c79a50');line(g,[[40,222],[216,222]],16,'#8a3a34');fill(g,shape(q=>q.roundRect(66,150,84,66,8)),'#5a4a6b',{x:108,y:180,r:50,line:4});fill(g,shape(q=>q.roundRect(96,96,96,56,8)),'#8d5230',{x:144,y:124,r:50,line:4});for(const x of [56,200]){g.fillStyle='#1b1718';g.beginPath();g.arc(x,242,11,0,TAU);g.fill();}},
    lamp(g){line(g,[[128,250],[128,90]],8,'#8d6630');line(g,[[96,250],[160,250]],10,'#8d6630');fill(g,poly([84,96],[172,96],[152,24],[104,24]),'#e8c27a',{x:128,y:60,r:50,line:4});},
    chair(g){for(const x of [82,174])line(g,[[x,250],[x,60]],10,'#4d2a16');line(g,[[96,250],[96,176]],10,'#4d2a16');line(g,[[160,250],[160,176]],10,'#4d2a16');fill(g,shape(q=>q.roundRect(74,44,108,86,18)),'#8a2f36',{x:128,y:90,r:60,line:4});fill(g,shape(q=>q.roundRect(70,152,116,28,10)),'#8a2f36',{x:128,y:166,r:60,line:4});},
    table(g){fill(g,soft([14,110],[242,110],[236,252],[20,252]),'#d9cfbd',{x:128,y:180,r:120,line:4,in(){g.strokeStyle='rgba(60,40,40,.3)';g.lineWidth=5;for(let i=0;i<8;i++){g.beginPath();g.moveTo(24+i*30,120);g.quadraticCurveTo(16+i*31,190,24+i*30,252);g.stroke();}}});fill(g,oval(128,112,112,22),'#ece3d2',{x:128,y:112,r:110,line:4});for(const x of [90,128,166]){line(g,[[x,108],[x,70]],8,'#efe6cf');const l=g.createRadialGradient(x,60,0,x,60,16);l.addColorStop(0,'#fff3c0');l.addColorStop(1,'rgba(255,170,60,0)');g.fillStyle=l;g.fillRect(x-16,42,32,34);}},
    sheet(g){line(g,[[0,6],[256,6]],4,'#cfc8ba');fill(g,soft([18,6],[238,6],[246,120],[232,250],[180,236],[120,252],[60,238],[22,250],[12,120]),'#dcd9d2',{x:128,y:130,r:130,line:4,in(){g.strokeStyle='rgba(60,60,80,.25)';g.lineWidth=8;for(let i=0;i<5;i++){g.beginPath();g.moveTo(40+i*44,8);g.quadraticCurveTo(24+i*50,130,44+i*42,250);g.stroke();}}});},
    barrel(g){fill(g,shape(q=>q.roundRect(62,70,132,182,18)),'#7a5a2c',{x:128,y:160,r:90,line:5,in(){for(const y of [104,150,200]){g.fillStyle='#3b2c18';g.fillRect(60,y,140,9);}}});fill(g,oval(128,76,62,15),'#4d3a1e',{x:128,y:76,r:60,line:4});},
    tank(g){fill(g,shape(q=>q.roundRect(40,20,176,230,60)),'#7d3b2b',{x:128,y:130,r:120,line:6});fill(g,oval(128,160,40),'#2a0f0a',{x:128,y:160,r:50,line:6});const l=g.createRadialGradient(128,166,0,128,166,36);l.addColorStop(0,'#fff0a0');l.addColorStop(.5,'#ff8a2c');l.addColorStop(1,'rgba(200,40,10,0)');g.fillStyle=l;g.beginPath();g.arc(128,160,36,0,TAU);g.fill();g.strokeStyle='#2a0f0a';g.lineWidth=7;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(128+i*14,124);g.lineTo(128+i*14,196);g.stroke();}},
    bush(g){const R=rnd(9);for(let i=0;i<60;i++){const a=R()*TAU,r=R()*100,x=128+Math.cos(a)*r,y=160+Math.sin(a)*r*.85;fill(g,oval(x,y,16+R()*14,8,R()*3),['#2f5f36','#3f7a40','#244a2c'][i%3],{x,y,r:20,line:2});}for(let i=0;i<7;i++){const x=60+R()*140,y=90+R()*120;for(let j=0;j<5;j++){g.fillStyle='#c94a5c';g.beginPath();g.arc(x+Math.cos(j*1.26)*8,y+Math.sin(j*1.26)*8,7,0,TAU);g.fill();}g.fillStyle='#f2d27a';g.beginPath();g.arc(x,y,5,0,TAU);g.fill();}},
    sign(g){fill(g,poly([84,60],[172,60],[204,250],[52,250]),'#e2b437',{x:128,y:150,r:90,line:5});g.fillStyle='#1c1a18';g.textAlign='center';g.font='900 32px "Noto Sans SC",sans-serif';g.fillText('小心',128,130);g.fillText('地滑',128,170);},
    ring(g){fill(g,oval(128,170,78),'#e8e2d4',{x:128,y:170,r:80,line:4});g.lineWidth=36;g.strokeStyle='#c9413c';for(let i=0;i<4;i++){g.beginPath();g.arc(128,170,60,i*TAU/4,i*TAU/4+.7);g.stroke();}g.globalCompositeOperation='destination-out';g.beginPath();g.arc(128,170,40,0,TAU);g.fill();g.globalCompositeOperation='source-over';},
    chandelier(g){line(g,[[128,0],[128,90]],6,'#b98d44');for(const s of [-1,1])for(const r of [50,100]){line(g,[[128,90],[128+s*r*.6,130],[128+s*r,100]],6,'#c79a50');line(g,[[128+s*r,100],[128+s*r,76]],9,'#efe6cf');const l=g.createRadialGradient(128+s*r,64,0,128+s*r,64,20);l.addColorStop(0,'#fff3c0');l.addColorStop(1,'rgba(255,170,60,0)');g.fillStyle=l;g.fillRect(128+s*r-20,44,40,40);}for(let i=0;i<13;i++){g.fillStyle='#cfe0e8';g.beginPath();g.ellipse(32+i*16,140+Math.sin(i*.52)*30,4,9,0,0,TAU);g.fill();}},
    frame(g){fill(g,shape(q=>q.rect(40,20,176,220)),'#b98d44',{x:128,y:130,r:130,line:6});g.fillStyle='#1c1416';g.fillRect(60,40,136,180);g.save();g.beginPath();g.rect(60,40,136,180);g.clip();g.translate(128,140);g.scale(46,46);head(g,1,{odd:'noface'});g.restore();}};
  const DRESS={rooms:['plant','cart','lamp','chair'],kitchen:['barrel','cart','sign','barrel'],pool:['ring','chair','plant','sign'],ball:['table','chair','table','plant'],boiler:['tank','barrel','tank','barrel'],garden:['bush','plant','bush','lamp'],laundry:['sheet','sign','sheet','cart'],boss:['frame','plant','frame','frame'],lobby:['plant','cart','plant','lamp']};
  const prop=k=>{const c=mk(256,256);PROPS[k](c.getContext('2d'));return c;};
  const plate=(g,t,x,y,px)=>{g.fillStyle='#24150e';g.textAlign='center';g.font=`900 ${px}px "Noto Sans SC",Georgia,sans-serif`;g.fillText(t,x,y);};
  const hotel={surface:pic((k,part)=>part+'-'+k,surface),prop:pic(k=>k,prop),liftDoor:pic(()=>'lift-door',liftDoor),panel:pic(()=>'panel',panel),front:pic(()=>'cab-front',front),
    cabin:pic(p=>'cab-'+p,cabin,(g,m,p)=>{if(p==='ceil')g.drawImage(m,2,0,500,512,0,0,512,512);}),shaft:pic(i=>'shaft-'+i,shaft,(g,m,i)=>shaftSay(g,i)),
    endWall:pic(k=>'end-'+k,endWall,(g,m,k)=>{if(k==='boss')plate(g,'经理室',258,208,19);if(k==='lobby'){g.fillStyle='#17683f';g.fillRect(158,38,196,46);g.fillStyle='#fff';g.textAlign='center';g.font='900 32px "Noto Sans SC",sans-serif';g.fillText('出口 EXIT',256,73);}}),
    roomDoor:pic((no,k,open)=>open?'door-open':'door-'+(k==='boss'?k:['rooms','ball','lobby'].includes(k)?'rooms':'steel'),roomDoor,(g,m,no,k,open)=>{if(!open)plate(g,no,128,123,26);})};
  window.LastLiftArt={load,has,ready,eyes,mk,rnd,WHO,LOOK,DRESS,figure,person,cat,head,bigHead,claws,prints,mixC,...hotel};
})();
