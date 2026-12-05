/* 像素冲刺 PIXEL DASH: every picture is pixel art made here in code (no image files to download).
   A picture is a grid of colours; an outline is added around it automatically. The runner is seen from behind.
   Skins = hair, hat, clothes colours and an optional cape on the same body. */
(function(root,factory){const A=factory();if(typeof module==='object'&&module.exports)module.exports=A;else root.RunArt=A;})(this,function(){
  'use strict';
  const INK='#181425';
  /* Skins: price in coins. 0 and 1 are free (pick a boy or a girl to start). */
  const SKINS=[
    {id:0,name:'阿明',en:'Ming',price:0,hair:'short',c:{h:'#262b44',s:'#e8b796',t:'#0099db',T:'#124e89',p:'#3a4466',o:'#e43b44'}},
    {id:1,name:'小玲',en:'Ling',price:0,hair:'pony',c:{h:'#3f2832',s:'#e8b796',t:'#f6757a',T:'#b55088',p:'#3a4466',o:'#ffffff',a:'#feae34'}},
    {id:2,name:'飞毛腿',en:'Sprinter',price:80,hair:'short',hat:'cap',c:{h:'#733e39',s:'#c28569',t:'#e43b44',T:'#a22633',p:'#ffffff',o:'#ffffff',a:'#e43b44'}},
    {id:3,name:'猫猫',en:'Kitty',price:150,hair:'none',hat:'ears',c:{h:'#f77622',s:'#e8b796',t:'#f77622',T:'#be4a2f',p:'#ead4aa',o:'#733e39',a:'#ffb8c6'}},
    {id:4,name:'忍者',en:'Ninja',price:220,hair:'spiky',hat:'band',c:{h:'#181425',s:'#e8b796',t:'#262b44',T:'#181425',p:'#262b44',o:'#181425',a:'#e43b44'}},
    {id:5,name:'宇航员',en:'Astronaut',price:320,hair:'none',hat:'helmet',c:{h:'#ffffff',s:'#c0cbdc',t:'#ffffff',T:'#8b9bb4',p:'#ffffff',o:'#5a6988',a:'#f77622'}},
    {id:6,name:'骑士',en:'Knight',price:450,hair:'none',hat:'knight',cape:'#a22633',c:{h:'#c0cbdc',s:'#8b9bb4',t:'#c0cbdc',T:'#8b9bb4',p:'#5a6988',o:'#3a4466',a:'#e43b44'}},
    {id:7,name:'机器人',en:'Robot',price:600,hair:'none',hat:'robot',c:{h:'#8b9bb4',s:'#5a6988',t:'#8b9bb4',T:'#5a6988',p:'#3a4466',o:'#262b44',a:'#2ce8f5'}},
    {id:8,name:'国王',en:'King',price:850,hair:'long',hat:'crown',cape:'#68386c',c:{h:'#ead4aa',s:'#e8b796',t:'#68386c',T:'#3e2731',p:'#ffffff',o:'#feae34',a:'#feae34'}},
    {id:9,name:'黄金侠',en:'Golden',price:1500,hair:'spiky',hat:'band',cape:'#feae34',c:{h:'#feae34',s:'#fee761',t:'#feae34',T:'#f77622',p:'#f77622',o:'#fee761',a:'#ffffff'}},
  ];
  const FW=18,FH=27,OX=1,OY=2;   // runner grid (with room for the outline and for things above the head)
  const grid=(w,h)=>({w,h,d:new Array(w*h).fill(null)});
  const put=(g,x,y,c)=>{if(x>=0&&y>=0&&x<g.w&&y<g.h)g.d[y*g.w+x]=c;};
  const rect=(g,x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(g,x+i,y+j,c);};
  function outline(g,c=INK){
    const o=g.d.slice();
    for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){
      if(g.d[y*g.w+x])continue;
      const n=(i,j)=>i>=0&&j>=0&&i<g.w&&j<g.h&&g.d[j*g.w+i]&&g.d[j*g.w+i]!==c;
      if(n(x-1,y)||n(x+1,y)||n(x,y-1)||n(x,y+1))o[y*g.w+x]=c;
    }
    g.d=o;return g;
  }
  /* frame: 'a','m','b' (running: left foot, both under, right foot), 'jump', 'slide',
     'L' / 'R' (leaning while changing lanes), 'flat' (squashed by the boulder) */
  function runner(skin,frame){
    if(frame==='L'||frame==='R'){         // the running frame with the upper body shifted sideways
      const g=runner(skin,'m'),o=grid(FW,FH),d=frame==='L'?-1:1;
      for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const sh=y<10?2*d:y<17?d:0,v=g.d[y*FW+x];if(v&&x+sh>=0&&x+sh<FW)o.d[y*FW+x+sh]=v;}
      return o;
    }
    if(frame==='flat'){                   // squashed: half as tall, wider
      const g=runner(skin,'b'),o=grid(FW+6,FH);
      for(let y=FH-14;y<FH;y++)for(let x=0;x<FW+6;x++){const sy=(y-(FH-14))*2,sx=Math.floor(x*FW/(FW+6)),v=g.d[sy*FW+sx];if(v)o.d[y*(FW+6)+x]=v;}
      return o;
    }
    const k=SKINS[skin]||SKINS[0],c=k.c,g=grid(FW,FH);
    const P=(x,y,w,h,col)=>rect(g,x+OX,y+OY,w,h,col);
    const slide=frame==='slide',jump=frame==='jump',A=frame==='a',M=frame==='m';
    const dy=slide?6:0;                       // crouch: everything above the hips moves down
    // cape (behind everything else, drawn first, then the body over it… seen from behind it covers the back)
    // legs and shoes
    if(slide){P(3,20,4,2,c.p);P(9,20,4,2,c.p);P(2,22,4,2,c.o);P(10,22,4,2,c.o);}
    else if(jump){P(5,16,2,4,c.p);P(9,16,2,4,c.p);P(4,19,3,2,c.o);P(9,19,3,2,c.o);}
    else if(M){P(5,16,2,5,c.p);P(9,16,2,5,c.p);P(5,21,2,2,c.o);P(9,21,2,2,c.o);}
    else{
      const l=A?[5,16,2,6]:[5,16,2,3],r=A?[9,16,2,3]:[9,16,2,6];
      P(...l,c.p);P(...r,c.p);
      P(l[0]-(A?0:0),l[1]+l[3],2,2,c.o);P(r[0],r[1]+r[3],2,2,c.o);
    }
    // hips
    P(5,15+(slide?4:0),6,2,c.p);
    // torso
    P(4,9+dy,8,7-(slide?2:0),c.t);P(11,9+dy,1,7-(slide?2:0),c.T);P(4,15+dy-(slide?2:0),8,1,c.T);
    // arms
    if(jump){P(2,5,2,5,c.t);P(12,5,2,5,c.t);P(2,4,2,1,c.s);P(12,4,2,1,c.s);}
    else if(slide){P(2,10+dy-2,2,3,c.t);P(12,10+dy-2,2,3,c.t);P(1,12+dy-2,2,1,c.s);P(13,12+dy-2,2,1,c.s);}
    else if(M){P(2,10,2,4,c.t);P(12,10,2,4,c.t);P(2,14,2,1,c.s);P(12,14,2,1,c.s);}
    else{
      const la=A?[2,10,2,5]:[2,10,2,3],ra=A?[12,10,2,3]:[12,10,2,5];
      P(...la,c.t);P(...ra,c.t);P(la[0],la[1]+la[3],2,1,c.s);P(ra[0],ra[1]+ra[3],2,1,c.s);
    }
    // cape over the back
    if(k.cape){const sw=A?0:1;P(4,9+dy,8,slide?5:9,k.cape);P(3+sw,15+dy,1,slide?0:3,k.cape);P(12-sw,15+dy,1,slide?0:3,k.cape);P(5,18+dy,6,slide?0:1,k.cape);}
    // neck and head (back of the head: mostly hair)
    const hy=dy;
    P(6,8+hy,4,1,c.s);
    P(4,1+hy,8,7,c.s);P(3,4+hy,1,2,c.s);P(12,4+hy,1,2,c.s);    // head + ears
    const hair=k.hair;
    if(hair==='short'||hair==='spiky'||hair==='pony'||hair==='long'||hair==='bun'){
      P(4,1+hy,8,6,c.h);P(5,7+hy,6,1,c.h);P(5,0+hy,6,1,c.h);
      if(hair==='spiky'){put(g,5+OX,-1+hy+OY,c.h);put(g,7+OX,-1+hy+OY,c.h);put(g,9+OX,-1+hy+OY,c.h);P(3,2+hy,1,2,c.h);P(12,2+hy,1,2,c.h);}
      if(hair==='pony'){P(7,7+hy,2,6,c.h);P(7,8+hy,2,1,c.a||c.t);}
      if(hair==='long'){P(4,7+hy,8,4,c.h);P(3,5+hy,1,5,c.h);P(12,5+hy,1,5,c.h);}
    }
    const hat=k.hat;
    if(hat==='cap'){P(4,0+hy,8,4,c.a);P(5,-1+hy,6,1,c.a);P(7,3+hy,2,1,c.h);P(6,4+hy,4,1,'#ffffff');}
    if(hat==='band'){P(3,3+hy,10,1,c.a);P(12,4+hy,2,1,c.a);P(13,5+hy,2,1,c.a);P(14,6+hy,1,1,c.a);}
    if(hat==='ears'){P(4,0+hy,8,8,c.h);P(4,-1+hy,2,1,c.h);P(10,-1+hy,2,1,c.h);put(g,4+OX,-2+hy+OY,c.h);put(g,11+OX,-2+hy+OY,c.h);put(g,5+OX,-1+hy+OY,c.a);put(g,10+OX,-1+hy+OY,c.a);P(6,8+hy,4,1,c.h);}
    if(hat==='helmet'){P(3,-1+hy,10,10,c.h);P(12,0+hy,1,8,c.s);P(4,8+hy,8,1,c.s);P(5,10+hy,6,4,c.s);P(6,11+hy,1,1,c.a);P(9,11+hy,1,1,'#63c74d');}
    if(hat==='knight'){P(3,0+hy,10,9,c.h);P(12,1+hy,1,7,c.s);P(7,-2+hy,2,3,c.a);P(8,-3+hy,2,2,c.a);}
    if(hat==='robot'){P(3,0+hy,10,9,c.h);P(4,1+hy,8,1,c.s);P(7,-2+hy,2,2,c.s);P(7,-3+hy,2,1,c.a);P(5,11+hy,6,2,c.a);}
    if(hat==='crown'){P(4,-1+hy,8,2,c.a);put(g,4+OX,-2+hy+OY,c.a);put(g,7+OX,-2+hy+OY,c.a);put(g,8+OX,-2+hy+OY,c.a);put(g,11+OX,-2+hy+OY,c.a);put(g,7+OX,-1+hy+OY,'#e43b44');}
    if(skin===9){put(g,6+OX,10+OY,'#ffffff');put(g,7+OX,11+OY,'#ffffff');}
    return outline(g);
  }
  function coin(f){                 // 4 frames of a spinning coin
    const w=[6,4,2,4][f%4],g=grid(8,8),x=(8-w)>>1;
    rect(g,x,1,w,6,'#feae34');rect(g,x,0,w,1,null);
    if(w>=4){rect(g,x+1,0,w-2,1,'#feae34');rect(g,x+1,7,w-2,1,'#feae34');rect(g,x,1,1,6,'#fee761');rect(g,x+w-1,1,1,6,'#f77622');}
    else{rect(g,x,0,w,8,'#f77622');}
    if(w===6){rect(g,x+2,2,2,4,'#f77622');put(g,x+1,2,'#ffffff');}
    return outline(g);
  }
  function crate(){
    const g=grid(18,18);rect(g,1,1,16,16,'#b86f50');
    for(let i=0;i<16;i++){put(g,1+i,1+i,'#733e39');put(g,16-i,1+i,'#733e39');}
    rect(g,1,1,16,2,'#e4a672');rect(g,1,15,16,2,'#733e39');rect(g,1,1,2,16,'#e4a672');rect(g,15,1,2,16,'#733e39');
    return outline(g);
  }
  function hurdle(){               // low barrier: jump over it (world 1.8 m × 0.9 m)
    const g=grid(20,11);
    for(let i=0;i<18;i++)rect(g,1+i,1,1,4,Math.floor(i/3)%2?'#ffffff':'#e43b44');
    rect(g,2,5,2,5,'#5a6988');rect(g,16,5,2,5,'#5a6988');rect(g,1,9,4,1,'#3a4466');rect(g,15,9,4,1,'#3a4466');
    return outline(g);
  }
  function bar(){                  // high bar: slide under it (world 1.8 m × 2.3 m; the bar is 1.1–1.6 m up)
    const g=grid(20,24);
    rect(g,1,1,2,22,'#8b9bb4');rect(g,17,1,2,22,'#8b9bb4');rect(g,2,1,1,22,'#5a6988');rect(g,18,1,1,22,'#5a6988');
    for(let i=0;i<14;i++)rect(g,3+i,7,1,5,Math.floor(i/2)%2?'#181425':'#fee761');
    rect(g,0,22,4,1,'#3a4466');rect(g,16,22,4,1,'#3a4466');
    return outline(g);
  }
  /* 5×7 letters */
  const FONT={
    A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],
    C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],
    E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],
    G:['01111','10000','10000','10011','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],
    I:['11111','00100','00100','00100','00100','00100','11111'],N:['10001','11001','10101','10011','10001','10001','10001'],
    O:['01110','10001','10001','10001','10001','10001','01110'],S:['01111','10000','10000','01110','00001','00001','11110'],
    X:['10001','10001','01010','00100','01010','10001','10001'],'?':['01110','10001','00001','00110','00100','00000','00100'],
    '!':['00100','00100','00100','00100','00100','00000','00100'],
  };
  function text(g,str,x,y,col,s=1){
    [...str].forEach((ch,n)=>{const f=FONT[ch];if(!f)return;f.forEach((row,j)=>[...row].forEach((b,i)=>{if(b==='1')rect(g,x+n*6*s+i*s,y+j*s,s,s,col);}));});
  }
  const DOOR_COLORS=['#e43b44','#0099db','#feae34','#63c74d','#b55088'];
  const DOOR_DARK=['#a22633','#124e89','#f77622','#3e8948','#68386c'];
  function door(i,off){            // a door with a big letter (world: one slot wide × 3.2 m)
    const g=grid(26,38),col=off?'#8b9bb4':DOOR_COLORS[i%5],dark=off?'#5a6988':DOOR_DARK[i%5];
    rect(g,1,1,24,36,'#3a4466');rect(g,3,3,20,34,col);rect(g,3,3,20,2,'#ffffff');rect(g,21,5,2,32,dark);
    rect(g,5,20,16,1,dark);rect(g,5,28,16,1,dark);
    rect(g,6,6,14,17,off?'#c0cbdc':'#ffffff');
    text(g,'ABCDE'[i%5],8,8,off?'#8b9bb4':col,2);
    if(off){for(let k=0;k<14;k++){put(g,6+k,6+k*17/14|0,'#e43b44');put(g,19-k,6+k*17/14|0,'#e43b44');put(g,7+k,6+k*17/14|0,'#e43b44');put(g,18-k,6+k*17/14|0,'#e43b44');}}
    else{rect(g,18,31,2,2,'#fee761');}
    return outline(g);
  }
  function booth(){                // a question booth (choose-all and fill-in questions)
    const g=grid(30,36);
    rect(g,2,8,26,27,'#5a6988');rect(g,4,12,22,14,'#2ce8f5');rect(g,4,12,22,2,'#ffffff');
    rect(g,1,2,28,7,'#b55088');rect(g,1,2,28,1,'#f6757a');text(g,'?',12,3,'#ffffff',1);
    text(g,'?',10,14,'#124e89',2);rect(g,2,28,26,7,'#3a4466');rect(g,6,30,18,2,'#feae34');
    return outline(g);
  }
  function finish(){               // the finish banner (world: road wide)
    const g=grid(64,12);
    for(let y=1;y<11;y++)for(let x=1;x<63;x++)put(g,x,y,((x>>1)+(y>>1))%2?'#ffffff':'#181425');
    rect(g,14,2,36,8,'#e43b44');text(g,'FINISH',16,3,'#ffffff',1);
    return outline(g);
  }
  function wall(){                 // bricks for the gate wall (repeated across the road)
    const g=grid(32,16);rect(g,0,0,32,16,'#be4a2f');
    for(let y=0;y<16;y+=4){rect(g,0,y,32,1,'#733e39');const o=(y/4)%2?0:8;for(let x=o;x<32;x+=16)rect(g,x,y,1,4,'#733e39');rect(g,0,y+1,32,1,'#d77643');}
    return g;
  }
  function tree(){
    const g=grid(16,24);rect(g,7,16,2,7,'#733e39');
    const L=[[6,1,4],[4,3,8],[3,5,10],[5,8,6],[2,10,12],[1,12,14],[3,14,10]];
    L.forEach(([x,y,w])=>rect(g,x,y,w,2,'#3e8948'));rect(g,5,4,2,2,'#63c74d');rect(g,3,11,3,2,'#63c74d');rect(g,8,8,2,2,'#63c74d');
    return outline(g);
  }
  function cactus(){
    const g=grid(14,22);rect(g,5,2,4,19,'#3e8948');rect(g,1,8,2,6,'#3e8948');rect(g,1,13,4,2,'#3e8948');rect(g,11,5,2,6,'#3e8948');rect(g,9,10,4,2,'#3e8948');
    rect(g,6,3,1,17,'#63c74d');rect(g,5,1,4,1,'#f6757a');
    return outline(g);
  }
  const CAR=[['#e43b44','#a22633'],['#0099db','#124e89'],['#feae34','#f77622']];
  function car(i,lit){            // a small car seen from the front (world 1.7 m wide)
    const g=grid(24,20),[b,d]=CAR[i%3];
    rect(g,4,1,16,7,b);rect(g,6,2,12,5,'#2ce8f5');rect(g,6,2,12,1,'#ffffff');rect(g,7,3,2,1,'#ffffff');
    rect(g,1,8,22,8,b);rect(g,1,14,22,2,d);rect(g,2,9,20,1,'#ffffff');
    rect(g,2,10,4,3,lit?'#ffffff':'#fee761');rect(g,18,10,4,3,lit?'#ffffff':'#fee761');
    rect(g,8,11,8,3,'#3a4466');for(let x=9;x<16;x+=2)rect(g,x,11,1,3,'#8b9bb4');
    rect(g,2,16,5,3,'#181425');rect(g,17,16,5,3,'#181425');rect(g,8,16,8,1,'#5a6988');
    return outline(g);
  }
  function tire(f){                // a tire rolling sideways (4 frames)
    const g=grid(14,14),R2=36;
    for(let y=0;y<14;y++)for(let x=0;x<14;x++){const dx=x-6.5,dy=y-6.5,r=dx*dx+dy*dy;if(r<R2+6)put(g,x,y,r<9?'#8b9bb4':r<14?'#3a4466':'#262b44');}
    const a=f*Math.PI/4;for(let k=0;k<4;k++){const b=a+k*Math.PI/2;put(g,Math.round(6.5+Math.cos(b)*5.2),Math.round(6.5+Math.sin(b)*5.2),'#5a6988');}
    put(g,6,6,'#c0cbdc');put(g,7,7,'#c0cbdc');
    return outline(g);
  }
  function drop(){                 // a metal crate that falls from the sky
    const g=grid(18,18);rect(g,1,1,16,16,'#5a6988');rect(g,1,1,16,2,'#8b9bb4');rect(g,1,1,2,16,'#8b9bb4');rect(g,15,1,2,16,'#3a4466');rect(g,1,15,16,2,'#3a4466');
    rect(g,5,1,2,16,'#feae34');rect(g,11,1,2,16,'#feae34');rect(g,7,7,4,4,'#c0cbdc');put(g,8,8,'#ffffff');
    return outline(g);
  }
  function boulder(f){             // the giant boulder, front view, rolling (4 frames)
    const N=40,g=grid(N,N),cx=19.5,cy=20.5;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=x-cx,dy=y-cy,r=Math.sqrt(dx*dx+dy*dy);if(r>18.5)continue;
      const sh=dx*0.5+dy*0.7;put(g,x,y,r>17?'#3e2731':sh<-8?'#c28569':sh<2?'#b86f50':sh<10?'#733e39':'#3e2731');}
    // cracks and moss that turn with the frame
    const a=f*Math.PI/8;
    for(let k=0;k<3;k++){const b=a+k*2.1;let x=cx+Math.cos(b)*6,y=cy+Math.sin(b)*6;for(let s=0;s<9;s++){put(g,Math.round(x),Math.round(y),'#3e2731');x+=Math.cos(b+(s%2?0.5:-0.5));y+=Math.sin(b+(s%2?0.5:-0.5));}}
    for(let k=0;k<2;k++){const b=a*1.3+k*3.3,x=Math.round(cx+Math.cos(b)*13),y=Math.round(cy+Math.sin(b)*13);rect(g,x-1,y,3,2,'#3e8948');put(g,x,y-1,'#63c74d');}
    // angry eyes
    rect(g,10,15,7,5,'#ffffff');rect(g,23,15,7,5,'#ffffff');rect(g,13,16,3,3,'#181425');rect(g,24,16,3,3,'#181425');
    for(let i=0;i<8;i++){put(g,9+i,11+(i>>1),'#181425');put(g,9+i,12+(i>>1),'#181425');put(g,30-i,11+(i>>1),'#181425');put(g,30-i,12+(i>>1),'#181425');}
    rect(g,15,26,10,2,'#181425');rect(g,14,27,1,2,'#181425');rect(g,25,27,1,2,'#181425');
    return outline(g);
  }
  const PW={magnet:['#e43b44','#0099db'],shield:['#2ce8f5','#0099db'],rocket:['#ffffff','#e43b44'],x2:['#fee761','#f77622']};
  function power(k){              // a glowing power-up block
    const g=grid(16,16),[a,b]=PW[k]||PW.x2;
    rect(g,1,1,14,14,'#262b44');rect(g,1,1,14,1,b);rect(g,1,14,14,1,b);rect(g,1,1,1,14,b);rect(g,14,1,1,14,b);
    if(k==='magnet'){rect(g,4,4,3,7,a);rect(g,9,4,3,7,b);rect(g,4,10,8,2,'#c0cbdc');rect(g,6,10,4,2,'#262b44');rect(g,4,4,3,2,'#ffffff');rect(g,9,4,3,2,'#ffffff');rect(g,7,11,2,1,'#c0cbdc');}
    else if(k==='shield'){rect(g,4,4,8,5,a);rect(g,5,9,6,2,a);rect(g,6,11,4,1,a);rect(g,7,12,2,1,a);rect(g,7,4,2,8,b);put(g,5,5,'#ffffff');}
    else if(k==='rocket'){rect(g,7,3,2,8,a);rect(g,6,5,4,6,a);rect(g,7,2,2,1,b);rect(g,7,7,2,2,'#2ce8f5');rect(g,5,9,1,3,b);rect(g,10,9,1,3,b);rect(g,7,11,2,2,'#feae34');put(g,7,13,'#e43b44');put(g,8,13,'#fee761');}
    else{text(g,'X',3,4,a,1);rect(g,10,4,4,1,a);rect(g,13,5,1,2,a);rect(g,10,7,4,1,a);rect(g,10,8,1,2,a);rect(g,10,10,4,1,a);}
    return outline(g);
  }
  function lamp(col){
    const g=grid(12,30);rect(g,5,4,2,25,'#5a6988');rect(g,2,1,8,3,'#3a4466');rect(g,3,4,6,2,col);rect(g,3,28,6,1,'#3a4466');
    return outline(g);
  }
  return {SKINS,INK,FONT,DOOR_COLORS,PW,runner,coin,crate,hurdle,bar,door,booth,finish,wall,tree,cactus,lamp,car,tire,drop,boulder,power,text,grid,rect,outline,
    /* browser only: a grid → a canvas */
    canvas(g,doc){const cv=(doc||document).createElement('canvas');cv.width=g.w;cv.height=g.h;const x=cv.getContext('2d');
      g.d.forEach((c,i)=>{if(c){x.fillStyle=c;x.fillRect(i%g.w,(i/g.w)|0,1,1);}});return cv;}};
});
