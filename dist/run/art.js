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
  /* ---------- 霓虹赛博 neon set (2026-12-06, the user chose this look). Sizes match docs/pixel-dash-art-2.md
     (about 24 px a metre, so things beside the runner are drawn 1:1). Glow is made of solid rings, no transparency. ---------- */
  const NI='#0d0221';
  const NC={ink:NI,deep:'#190a3d',d2:'#2b0f54',d3:'#3d1a78',pur:'#7b2ff7',lil:'#b967ff',pink:'#ff2a6d',pink2:'#ff6ec7',pink3:'#ffb3e6',
    cyan:'#05d9e8',cyan2:'#01c0d6',teal:'#005678',ice:'#d1f7ff',white:'#ffffff',yel:'#f9c80e',ora:'#ff9f1c',grn:'#39ff14',dgrn:'#1a9c3e',red:'#e43b44',grey:'#5a6988'};
  FONT['2']=['01110','10001','00001','00010','00100','01000','11111'];
  FONT['>']=['01000','00100','00010','00001','00010','00100','01000'];
  function ring(g,c){const o=g.d.slice();for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){if(g.d[y*g.w+x])continue;
    const n=(i,j)=>i>=0&&j>=0&&i<g.w&&j<g.h&&g.d[j*g.w+i];if(n(x-1,y)||n(x+1,y)||n(x,y-1)||n(x,y+1))o[y*g.w+x]=c;}g.d=o;return g;}
  function line(g,x0,y0,x1,y1,c,t=1){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++){const x=Math.round(x0+(x1-x0)*i/n),y=Math.round(y0+(y1-y0)*i/n);rect(g,x-(t>>1),y-(t>>1),t,t,c);}}
  function disc(g,cx,cy,r,c){for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++)if((x-cx)**2+(y-cy)**2<=r*r)put(g,x,y,c);}
  const NEON_DOOR=['#ff2a6d','#05d9e8','#f9c80e','#39ff14','#b967ff'];
  const NEON_LITE=['#ffb3e6','#d1f7ff','#ffffff','#d1f7ff','#ffb3e6'];
  const NEON_DARK=['#7b2ff7','#005678','#ff9f1c','#1a9c3e','#3d1a78'];
  // a neon tube rectangle: dark ring, colour, light core
  function tube(g,x,y,w,h,col,lite,t=3){rect(g,x,y,w,t,col);rect(g,x,y+h-t,w,t,col);rect(g,x,y,t,h,col);rect(g,x+w-t,y,t,h,col);
    const m=t>>1;rect(g,x+m,y+m,w-2*m,1,lite);rect(g,x+m,y+h-1-m,w-2*m,1,lite);rect(g,x+m,y+m,1,h-2*m,lite);rect(g,x+w-1-m,y+m,1,h-2*m,lite);}
  const neon={
    door(i,off){
      const g=grid(40,60),col=off?NC.grey:NEON_DOOR[i%5],lite=off?NC.d3:NEON_LITE[i%5],dark=off?NC.deep:NEON_DARK[i%5];
      rect(g,5,5,30,54,NC.ink);for(let y=6;y<58;y++)for(let x=6+(y&1);x<34;x+=2)put(g,x,y,NC.deep);
      tube(g,3,3,34,56,col,lite,3);
      // the letter, with a glow ring
      const L=grid(40,60);text(L,'ABCDE'[i%5],12,14,off?NC.d3:col,3);if(!off){ring(L,dark);}
      for(let k=0;k<L.d.length;k++)if(L.d[k])g.d[k]=L.d[k];
      if(!off){text(g,'ABCDE'[i%5],12,14,col,3);for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(FONT['ABCDE'[i%5]][y][x]==='1')rect(g,12+x*3,14+y*3,1,1,lite);
        rect(g,8,50,24,2,dark);rect(g,10,52,20,1,col);}
      else{line(g,9,12,30,44,NC.pink,3);line(g,30,12,9,44,NC.pink,3);line(g,9,12,30,44,NC.pink3,1);line(g,30,12,9,44,NC.pink3,1);}
      ring(g,dark);return outline(g,NI);
    },
    cube(){
      const g=grid(36,36),D=6,x0=3,y0=11,w=24,h=22;
      rect(g,x0,y0,w,h,NC.d2);for(let y=y0+2;y<y0+h;y+=3)rect(g,x0+1,y,w-2,1,NC.deep);
      for(let o=1;o<=D;o++){rect(g,x0+o,y0-o,w,1,NC.d3);rect(g,x0+w-1+o,y0-o,1,h,NC.pur);}
      line(g,x0,y0,x0+D,y0-D,NC.cyan);line(g,x0+D,y0-D,x0+w-1+D,y0-D,NC.cyan);line(g,x0+w-1,y0,x0+w-1+D,y0-D,NC.ice);
      line(g,x0+w-1+D,y0-D,x0+w-1+D,y0+h-1-D,NC.cyan);line(g,x0+w-1,y0+h-1,x0+w-1+D,y0+h-1-D,NC.cyan);
      line(g,x0,y0,x0+w-1,y0,NC.ice);line(g,x0,y0,x0,y0+h-1,NC.cyan);line(g,x0+w-1,y0,x0+w-1,y0+h-1,NC.cyan);line(g,x0,y0+h-1,x0+w-1,y0+h-1,NC.cyan);
      line(g,x0+6,y0+15,x0+11,y0+8,NC.pink,2);line(g,x0+11,y0+8,x0+16,y0+15,NC.pink,2);put(g,x0+11,y0+8,NC.pink3);
      ring(g,NC.teal);return outline(g,NI);
    },
    laserLow(){
      const g=grid(44,22);
      for(const x of [3,37]){rect(g,x,6,4,15,NC.grey);rect(g,x,6,1,15,NC.ice);rect(g,x,5,4,2,NC.pink);rect(g,x-1,20,6,2,NC.d3);}
      rect(g,7,9,30,1,NC.pink);rect(g,7,10,30,1,NC.pink3);rect(g,7,11,30,1,NC.white);rect(g,7,12,30,1,NC.pink3);rect(g,7,13,30,1,NC.pink);
      rect(g,7,8,30,1,NC.pur);rect(g,7,14,30,1,NC.pur);
      return outline(g,NI);
    },
    laserHigh(){
      const g=grid(44,56);
      for(const x of [3,37]){rect(g,x,2,4,53,NC.grey);rect(g,x,2,1,53,NC.ice);rect(g,x,17,4,2,NC.yel);rect(g,x,27,4,2,NC.yel);rect(g,x-1,54,6,2,NC.d3);}
      rect(g,7,18,30,1,NC.ora);rect(g,7,19,30,2,NC.yel);rect(g,7,21,30,1,NC.white);rect(g,7,22,30,2,NC.white);rect(g,7,24,30,2,NC.yel);rect(g,7,26,30,1,NC.ora);
      for(let x=9;x<35;x+=6)rect(g,x,22,2,2,NC.yel);
      return outline(g,NI);
    },
    hover(i,lit){
      const CC=[[NC.pink,NC.pur,NC.pink3],[NC.cyan,NC.teal,NC.ice],[NC.yel,NC.ora,NC.white]][i%3],[b,d,l]=CC;
      const g=grid(46,32);
      // cabin
      for(let y=2;y<11;y++){const o=Math.max(0,10-y)>>1;rect(g,10+o,y,26-2*o,1,b);}
      rect(g,13,4,20,6,NC.ice);rect(g,13,4,20,1,NC.white);rect(g,14,5,4,1,NC.white);rect(g,13,9,20,1,NC.teal);
      // body
      rect(g,3,11,40,10,b);rect(g,3,19,40,2,d);rect(g,4,12,38,1,l);
      rect(g,5,14,7,4,lit?NC.white:NC.ice);rect(g,34,14,7,4,lit?NC.white:NC.ice);
      if(lit){rect(g,6,15,5,2,NC.yel);rect(g,35,15,5,2,NC.yel);}
      rect(g,16,15,14,3,NC.ink);for(let x=17;x<30;x+=3)rect(g,x,15,1,3,d);
      // hover pads and the glow under it (it floats)
      rect(g,5,21,10,3,NC.d3);rect(g,31,21,10,3,NC.d3);
      rect(g,6,26,34,1,lit?NC.pink3:NC.pink);rect(g,9,27,28,1,NC.pur);
      return outline(g,NI);
    },
    wheel(f){
      const g=grid(26,26),cx=12.5,cy=12.5;
      for(let y=0;y<26;y++)for(let x=0;x<26;x++){const r=Math.hypot(x-cx,y-cy);if(r<=11.2)put(g,x,y,r>9.2?NC.cyan:r>8.2?NC.teal:NC.ink);if(r>9.8&&r<10.6)put(g,x,y,NC.ice);}
      const a=f*Math.PI/8;for(let k=0;k<3;k++){const b=a+k*2*Math.PI/3;line(g,Math.round(cx),Math.round(cy),Math.round(cx+Math.cos(b)*8),Math.round(cy+Math.sin(b)*8),NC.pink2);}
      disc(g,cx,cy,2.2,NC.pink);put(g,12,12,NC.white);
      return outline(g,NI);
    },
    pod(){
      const g=grid(36,36);
      rect(g,3,4,30,29,NC.grey);rect(g,3,4,30,2,NC.ice);rect(g,3,4,2,29,'#8b9bb4');rect(g,31,4,2,29,NC.d3);rect(g,3,31,30,2,NC.d3);
      for(let y=7;y<31;y++)rect(g,9,y,2,1,(y>>1)%2?NC.ora:NC.ink),rect(g,25,y,2,1,(y>>1)%2?NC.ora:NC.ink);
      rect(g,14,13,8,8,NC.ink);rect(g,15,14,6,6,NC.cyan);rect(g,16,15,2,2,NC.white);
      rect(g,13,1,10,3,NC.d3);rect(g,16,0,4,1,NC.ora);
      return outline(g,NI);
    },
    coin(f){
      const w=[10,8,5,2,5,8][f%6],g=grid(14,14),x=7-(w>>1);
      if(w<=2){rect(g,6,1,2,12,NC.ora);rect(g,6,1,1,12,NC.yel);return outline(g,NI);}
      for(let y=1;y<13;y++){const e=y===1||y===12?1:0;rect(g,x+e,y,w-2*e,1,NC.yel);}
      rect(g,x+w-2,2,1,10,NC.ora);rect(g,x+1,2,1,10,NC.white);
      if(w>=8){rect(g,6,4,2,6,NC.ora);rect(g,5,4,4,1,NC.ora);}
      return outline(g,NI);
    },
    power(k){
      const g=grid(24,24),col={magnet:NC.pink,shield:NC.cyan,rocket:NC.ice,x2:NC.yel}[k]||NC.yel;
      rect(g,2,2,20,20,NC.deep);tube(g,2,2,20,20,col,NC.white,2);
      if(k==='magnet'){rect(g,6,6,4,9,NC.pink);rect(g,14,6,4,9,NC.cyan);rect(g,6,14,12,4,NC.grey);rect(g,10,13,4,3,NC.deep);rect(g,6,6,4,2,NC.white);rect(g,14,6,4,2,NC.white);}
      else if(k==='shield'){for(let y=6;y<18;y++){const w=y<12?12:12-2*(y-11);rect(g,12-(w>>1),y,w,1,NC.cyan);}rect(g,11,6,2,11,NC.teal);put(g,8,8,NC.white);put(g,9,8,NC.white);}
      else if(k==='rocket'){rect(g,10,5,4,11,NC.white);rect(g,11,4,2,1,NC.white);rect(g,10,9,4,2,NC.cyan);rect(g,8,13,2,4,NC.pink);rect(g,14,13,2,4,NC.pink);rect(g,10,16,4,2,NC.ora);rect(g,11,18,2,1,NC.yel);}
      else{text(g,'X',5,8,NC.yel,1);text(g,'2',12,8,NC.yel,1);rect(g,5,15,13,1,NC.ora);}
      return outline(g,NI);
    },
    boulder(f){
      const N=48,g=grid(N,N),cx=23.5,cy=24;
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy);if(r>22)continue;
        const sh=dx*0.45+dy*0.65;put(g,x,y,r>20.6?NC.ink:sh<-10?NC.grey:sh<0?NC.d3:sh<9?NC.d2:NC.deep);}
      // glowing magma cracks that turn with the frame
      const a=f*Math.PI/8;
      for(let k=0;k<4;k++){const b=a+k*1.57;let x=cx+Math.cos(b)*9,y=cy+Math.sin(b)*9;
        for(let s2=0;s2<10;s2++){const px=Math.round(x),py=Math.round(y);if(Math.hypot(px-cx,py-cy)<19.5){put(g,px,py,NC.pink);put(g,px+1,py,NC.pur);}x+=Math.cos(b+(s2%2?0.6:-0.6))*1.1;y+=Math.sin(b+(s2%2?0.6:-0.6))*1.1;}}
      // angry glowing eyes and a jagged mouth
      for(const [ex,d] of [[15,1],[32,-1]]){rect(g,ex-4,18,9,6,NC.pink);rect(g,ex-3,19,7,4,NC.pink3);rect(g,ex-1,20,3,2,NC.white);
        for(let i=0;i<10;i++){put(g,ex-5+i,13+((d>0?i:9-i)>>1),NC.ink);put(g,ex-5+i,14+((d>0?i:9-i)>>1),NC.ink);}}
      for(let i=0;i<16;i++)put(g,16+i,32+(i%4<2?0:1),NC.pink),put(g,16+i,33+(i%4<2?0:1),NC.ink);
      return outline(g,NI);
    },
    palm(){
      const g=grid(24,56);
      for(let y=16;y<55;y++){const x=Math.round(12+Math.sin((y-16)/12)*2);rect(g,x-1,y,3,1,(y>>1)%2?NC.pur:NC.lil);}
      rect(g,8,54,9,2,NC.d3);
      const fr=[[-11,-4],[-9,4],[-5,-10],[5,-10],[9,4],[11,-4]];
      for(const [dx,dy] of fr){line(g,12,16,12+dx,16+dy,NC.cyan);line(g,12+dx,16+dy,12+dx+Math.sign(dx)*1,16+dy+3,NC.cyan);}
      ring(g,NC.teal);rect(g,11,14,3,3,NC.pink);return outline(g,NI);
    },
    sign(){
      const g=grid(24,56);
      rect(g,11,22,2,33,NC.grey);rect(g,11,22,1,33,NC.ice);rect(g,8,54,8,2,NC.d3);
      rect(g,2,3,20,18,NC.ink);tube(g,2,3,20,18,NC.pink,NC.pink3,2);
      text(g,'>',6,8,NC.cyan,1);text(g,'>',11,8,NC.cyan,1);
      ring(g,NC.pur);return outline(g,NI);
    },
    pylon(){
      const g=grid(20,56);
      line(g,2,55,10,3,NC.grn);line(g,17,55,10,3,NC.grn);
      for(let y=12;y<55;y+=8){const w=Math.round((y-3)/52*7.5);line(g,10-w,y,10+w,y,NC.dgrn);}
      for(let y=12;y<47;y+=8){const w=Math.round((y-3)/52*7.5),w2=Math.round((y+5)/52*7.5);line(g,10-w,y,10+w2,y+8,NC.dgrn);}
      rect(g,9,1,3,3,NC.white);ring(g,NC.dgrn);return outline(g,NI);
    },
    wall(){
      const g=grid(24,24);rect(g,0,0,24,24,NC.deep);rect(g,0,0,24,1,NC.d3);rect(g,0,0,1,24,NC.d3);
      rect(g,2,2,20,20,NC.d2);for(let y=3;y<21;y+=4)rect(g,3,y,18,1,NC.deep);put(g,2,2,NC.pur);put(g,21,21,NC.ink);
      rect(g,18,4,2,2,NC.cyan);return g;
    },
    wallTop(){const g=grid(24,6);[NI,NC.teal,NC.cyan,NC.ice,NC.cyan,NC.teal].forEach((c,y)=>rect(g,0,y,24,1,c));return g;},
    gate(){
      const g=grid(150,90);
      for(const x of [4,132]){rect(g,x,30,14,59,NC.d2);rect(g,x,30,2,59,NC.cyan);rect(g,x+12,30,2,59,NC.pur);for(let y=36;y<86;y+=8)rect(g,x+4,y,6,2,NC.pink);}
      rect(g,10,2,130,32,NC.ink);for(let y=4;y<32;y+=2)rect(g,12,y,126,1,NC.deep);
      tube(g,10,2,130,32,NC.pink,NC.pink3,3);
      const Q=grid(150,90);text(Q,'?',68,5,NC.yel,3);ring(Q,NC.ora);for(let k=0;k<Q.d.length;k++)if(Q.d[k])g.d[k]=Q.d[k];text(g,'?',68,5,NC.yel,3);
      for(const x of [22,112]){text(g,'?',x,12,NC.cyan,2);}
      return outline(g,NI);
    },
    finish(){
      const g=grid(150,40);
      for(let y=2;y<38;y++)for(let x=2;x<148;x++)put(g,x,y,(Math.floor(x/6)+Math.floor(y/6))%2?NC.ice:NC.ink);
      rect(g,38,6,74,28,NC.ink);tube(g,38,6,74,28,NC.pink,NC.pink3,2);
      const T=grid(150,40);text(T,'FINISH',41,10,NC.yel,2);ring(T,NC.ora);for(let k=0;k<T.d.length;k++)if(T.d[k])g.d[k]=T.d[k];text(g,'FINISH',41,10,NC.yel,2);
      rect(g,2,1,146,1,NC.cyan);rect(g,2,38,146,1,NC.cyan);
      return outline(g,NI);
    },
    heart(on){
      const g=grid(9,8),c=on?NC.pink:NC.d3,P=['011011000','111111100','111111100','111111100','011111000','001110000','000100000'];
      P.forEach((r,y)=>[...r].forEach((b,x)=>{if(b==='1')put(g,x,y,c);}));if(on){put(g,1,1,NC.white);put(g,2,1,NC.pink3);}
      return outline(g,NI);
    },
  };
  return {SKINS,neon,NC,NEON_DOOR,INK,FONT,DOOR_COLORS,PW,runner,coin,crate,hurdle,bar,door,booth,finish,wall,tree,cactus,lamp,car,tire,drop,boulder,power,text,grid,rect,outline,
    /* browser only: a grid → a canvas */
    canvas(g,doc){const cv=(doc||document).createElement('canvas');cv.width=g.w;cv.height=g.h;const x=cv.getContext('2d');
      g.d.forEach((c,i)=>{if(c){x.fillStyle=c;x.fillRect(i%g.w,(i/g.w)|0,1,1);}});return cv;}};
});
