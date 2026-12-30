/* 节拍打蟑螂 ROACH BEAT: every picture, drawn in code. Bugs are drawn in a 100 × 100 box, middle at 0,0, walking down
   (towards the player), and kept as small pictures so a phone only has to copy them. */
(function(root){
  'use strict';
  const TAU=Math.PI*2;
  const LANE=['#ff5d5d','#ffb52e','#2fbf8f'];
  const COL={bug:[['#b5652b','#7d3f16','#d98a48'],['#c9772f','#8a4a18','#eaa25a'],['#9a5230','#66301a','#c37a4e']],fat:['#8f4524','#5c2811','#bd6b3e'],train:['#a96a3a','#6f3f1c','#cf9159'],fly:['#6f7fd6','#434f9e','#9dabf2'],ninja:['#4a5170','#262a40','#7c86ad'],skate:['#3f9f8c','#1f6156','#77ccb9'],hop:['#6fa63a','#3f6a1c','#a5d468'],dizzy:['#9a68c9','#5d3a86','#c79ff0'],gold:['#ffc62e','#b8780a','#ffeb9a'],lid:['#b5652b','#7d3f16','#d98a48'],twin:['#e07a4a','#94441f','#f7a981'],king:['#8e3a5b','#571d35','#bd5f84'],lady:['#ff4b4b','#b81f2c','#ff8a80']};
  const KING=[COL.king,['#d9578f','#8c2456','#f79ac0'],['#4a5cc9','#26327d','#8c9bf5']];
  const ell=(g,x,y,rx,ry,r=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,r,0,TAU);};
  const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  function legs(g,c,f,w=24){
    g.strokeStyle=c;g.lineWidth=5;g.lineCap='round';g.lineJoin='round';
    for(const s of [-1,1])[-14,2,17].forEach((y,i)=>{const k=Math.sin(f/4*TAU+i*2.1+(s>0?Math.PI:0))*7;g.beginPath();g.moveTo(s*(w-6),y);g.lineTo(s*(w+11),y-6+k);g.lineTo(s*(w+17),y+6+k);g.stroke();});
  }
  function eyes(g,y,s=1,mood='sly',dx=11){
    for(const e of [-1,1]){
      if(mood==='x'){g.strokeStyle='#2b1a14';g.lineWidth=4*s;const x=e*dx*s,q=5*s;g.beginPath();g.moveTo(x-q,y-q);g.lineTo(x+q,y+q);g.moveTo(x+q,y-q);g.lineTo(x-q,y+q);g.stroke();continue;}
      g.fillStyle='#fff';ell(g,e*dx*s,y,10*s,11*s);g.fill();g.strokeStyle='rgba(43,26,20,.55)';g.lineWidth=1.6;g.stroke();
      g.fillStyle='#2b1a14';ell(g,e*(dx-2)*s,y+3*s,4.8*s,5.6*s);g.fill();g.fillStyle='#fff';ell(g,e*(dx-2)*s-1.6*s,y+1*s,1.7*s,1.7*s);g.fill();
      if(mood==='sly'||mood==='mad'){g.strokeStyle='#2b1a14';g.lineWidth=3.6*s;g.beginPath();g.moveTo(e*(dx+10)*s,y-(mood==='mad'?15:11)*s);g.lineTo(e*2*s,y-(mood==='mad'?6:8)*s);g.stroke();}
    }
  }
  function grin(g,y,w,teeth){g.fillStyle='#2b1a14';g.beginPath();g.moveTo(-w,y);g.quadraticCurveTo(0,y+w*1.25,w,y);g.quadraticCurveTo(0,y+w*0.35,-w,y);g.fill();if(teeth){g.fillStyle='#fff';rr(g,-3,y+2.5,6,5,1);g.fill();}}
  function feelers(g,c,y,f,l=1){g.strokeStyle=c;g.lineWidth=3.2;g.lineCap='round';for(const s of [-1,1]){const k=Math.sin(f/4*TAU+(s>0?1:0))*5;g.beginPath();g.moveTo(s*7,y);g.quadraticCurveTo(s*12*l,y+22,s*(34+k)*l,y+15);g.stroke();}}
  function shell(g,c,rx,ry,y=-6){
    const m=g.createLinearGradient(-rx,0,rx,0);m.addColorStop(0,c[1]);m.addColorStop(0.35,c[2]);m.addColorStop(0.6,c[0]);m.addColorStop(1,c[1]);
    g.fillStyle=m;ell(g,0,y,rx,ry);g.fill();g.strokeStyle=c[1];g.lineWidth=3;g.stroke();
    g.lineWidth=2.4;g.beginPath();g.moveTo(0,y-ry+3);g.lineTo(0,y+ry*0.45);g.stroke();
    g.fillStyle='rgba(255,255,255,.35)';ell(g,-rx*0.45,y-ry*0.35,rx*0.16,ry*0.3,0.35);g.fill();
  }
  const plain=(g,f,c)=>{legs(g,c[1],f);feelers(g,c[1],34,f);shell(g,c,24,33);g.fillStyle=c[0];ell(g,0,21,19,15);g.fill();g.strokeStyle=c[1];g.lineWidth=2.5;g.stroke();};
  const BUG={
    ninja(g,f){const c=COL.ninja;g.fillStyle='#e8433f';for(const s of [-1,1]){g.beginPath();g.moveTo(16,12);g.lineTo(38+(f%2)*3,2+s*7);g.lineTo(33,14+s*4);g.fill();}plain(g,f,c);
      g.save();g.rotate(-0.7);g.fillStyle='#cfd8e6';rr(g,-3,-44,6,38,2);g.fill();g.fillStyle='#e8433f';rr(g,-4,-20,8,16,2);g.fill();g.fillStyle='#ffd23e';rr(g,-8,-22,16,4,2);g.fill();g.restore();
      g.fillStyle='#262a40';ell(g,0,21,20,16);g.fill();g.fillStyle='#f0c8a0';rr(g,-17,12,34,13,6);g.fill();eyes(g,17,0.85,'mad',11);g.fillStyle='#e8433f';rr(g,-19,4,38,6,3);g.fill();},
    skate(g,f){const c=COL.skate;g.fillStyle='#2b1a14';for(const y of [-30,30])for(const s of [-1,1]){rr(g,s*23-5,y-6,10,12,4);g.fill();}g.fillStyle='#ff5d9e';g.strokeStyle='#96245a';g.lineWidth=3;rr(g,-19,-50,38,100,18);g.fill();g.stroke();
      g.save();g.scale(0.86,0.86);legs(g,c[1],0);feelers(g,c[1],34,f);shell(g,c,24,33);g.fillStyle=c[0];ell(g,0,21,19,15);g.fill();g.strokeStyle=c[1];g.stroke();eyes(g,19,1,'none');grin(g,29,9,true);
      g.fillStyle='#ffb52e';g.strokeStyle='#b8721a';g.lineWidth=2.5;g.beginPath();g.arc(0,12,20,Math.PI,0);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';rr(g,-3,-6,6,15,3);g.fill();g.restore();},
    hop(g,f){const c=COL.hop;g.strokeStyle='#8d98a5';g.lineWidth=5;g.lineCap='round';for(const s of [-1,1]){g.beginPath();g.moveTo(s*18,-14);g.lineTo(s*38,-24);g.lineTo(s*27,-33);g.lineTo(s*44,-42);g.stroke();}plain(g,f,c);eyes(g,17,1.15,'none',11);g.fillStyle='#2b1a14';ell(g,0,33,6,5);g.fill();g.fillStyle='#ff7f9c';ell(g,0,35,3.5,2.5);g.fill();},
    dizzy(g,f){const c=COL.dizzy;plain(g,f,c);for(const s of [-1,1]){g.fillStyle='#fff';ell(g,s*11,18,11,12);g.fill();g.strokeStyle='#5d3a86';g.lineWidth=2.4;g.beginPath();for(let a=0;a<14;a+=0.4)g[a?'lineTo':'moveTo'](s*11+Math.cos(a+f*0.8)*a*0.7,18+Math.sin(a+f*0.8)*a*0.75);g.stroke();}
      g.strokeStyle='#2b1a14';g.lineWidth=3;g.beginPath();g.moveTo(-9,33);g.quadraticCurveTo(-5,29,0,33);g.quadraticCurveTo(5,37,9,33);g.stroke();g.fillStyle='#ffd23e';for(let i=0;i<3;i++){const a=i/3*TAU+f*0.5,x=Math.cos(a)*24,y=-2+Math.sin(a)*8;g.beginPath();for(let k=0;k<10;k++){const q=k/10*TAU-1.57,m=k%2?2.8:6.5;g[k?'lineTo':'moveTo'](x+Math.cos(q)*m,y+Math.sin(q)*m);}g.fill();}},
    gold(g,f){const c=COL.gold;plain(g,f,c);eyes(g,18,1,'none');grin(g,28,9,true);g.fillStyle='#fff';for(const [x,y,r] of [[-22,-34,9],[27,-12,7],[14,-40,5]]){const q=r*(f%2?1:0.7);g.beginPath();g.moveTo(x,y-q);g.quadraticCurveTo(x,y,x+q,y);g.quadraticCurveTo(x,y,x,y+q);g.quadraticCurveTo(x,y,x-q,y);g.quadraticCurveTo(x,y,x,y-q);g.fill();}
      g.fillStyle='#b8780a';g.font='700 24px Fredoka,sans-serif';g.textAlign='center';g.fillText('$',-1,-4);},
    lid(g,f){const c=COL.lid;legs(g,c[1],f,30);feelers(g,c[1],36,f);g.fillStyle=c[0];ell(g,0,24,20,16);g.fill();g.strokeStyle=c[1];g.lineWidth=2.5;g.stroke();const m=g.createRadialGradient(-12,-20,4,0,-6,40);m.addColorStop(0,'#fff');m.addColorStop(0.5,'#b9c6d2');m.addColorStop(1,'#76889a');g.fillStyle=m;ell(g,0,-8,36,30);g.fill();g.strokeStyle='#4d5d6c';g.lineWidth=4;g.stroke();g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2.5;ell(g,0,-8,27,21);g.stroke();g.fillStyle='#d5263c';g.strokeStyle='#7f1322';g.lineWidth=3;ell(g,0,-12,9,8);g.fill();g.stroke();eyes(g,24,0.95,'mad',11);},
    twin(g,f,v){plain(g,f+(v?2:0),v?['#5a97c9','#2c5b85','#9accf2']:COL.twin);eyes(g,18,1,'none');grin(g,28,8,true);g.fillStyle=v?'#e8433f':'#4f8dff';for(const s of [-1,1]){g.beginPath();g.moveTo(0,5);g.lineTo(s*14,-3);g.lineTo(s*14,12);g.closePath();g.fill();}},
    bug(g,f,v){const c=COL.bug[v%3];legs(g,c[1],f);feelers(g,c[1],34,f);shell(g,c,24,33);g.fillStyle=c[0];ell(g,0,21,19,15);g.fill();g.strokeStyle=c[1];g.lineWidth=2.5;g.stroke();
      if(v===1){g.fillStyle='#ff5d5d';g.beginPath();g.moveTo(-19,13);g.quadraticCurveTo(0,4,19,13);g.lineTo(17,7);g.quadraticCurveTo(0,-3,-17,7);g.fill();}   // a red headband
      if(v===2){g.fillStyle='#fff';rr(g,-10,-9,20,11,5);g.fill();g.fillStyle='#ececec';for(const x of [-9,0,9]){ell(g,x,-10,8,7);g.fill();}}                   // a cook's hat
      eyes(g,18);grin(g,28,8,v===0);},
    fat(g,f){const c=COL.fat;legs(g,c[1],f,36);feelers(g,c[1],36,f,1.1);shell(g,c,38,40,-4);g.fillStyle='rgba(255,226,190,.35)';ell(g,0,-8,20,24);g.fill();g.fillStyle=c[0];ell(g,0,24,25,17);g.fill();g.strokeStyle=c[1];g.lineWidth=3;g.stroke();eyes(g,19,1.15,'mad',12);grin(g,30,11,true);g.fillStyle='rgba(255,120,110,.55)';for(const s of [-1,1]){ell(g,s*20,29,4.5,3);g.fill();}},
    fly(g,f){const c=COL.fly,w=f%2?0.55:1;g.fillStyle='rgba(214,240,255,.85)';g.strokeStyle='#8fb7e8';g.lineWidth=2;for(const s of [-1,1]){ell(g,s*27,-12,22*w+3,13,s*-0.5);g.fill();g.stroke();}legs(g,c[1],f,18);feelers(g,c[1],34,f);shell(g,c,20,30);g.fillStyle=c[0];ell(g,0,21,19,15);g.fill();g.strokeStyle=c[1];g.stroke();
      g.strokeStyle='#ffb52e';g.lineWidth=5;g.beginPath();g.moveTo(-19,17);g.lineTo(19,17);g.stroke();eyes(g,18,1,'none');g.strokeStyle='#ffb52e';g.lineWidth=3.5;for(const s of [-1,1]){ell(g,s*11,18,11,12);g.stroke();}grin(g,31,6);},
    train(g,f){BUG.bug(g,f,0);g.fillStyle='#ffb52e';g.strokeStyle='#b8721a';g.lineWidth=2.5;rr(g,-14,-4,28,12,5);g.fill();g.stroke();g.fillStyle='#fff';ell(g,0,2,4,4);g.fill();},
    part(g,f){const c=COL.train;legs(g,c[1],f,22);shell(g,c,23,25,0);g.fillStyle='rgba(255,226,190,.4)';g.fillRect(-20,-2,40,4);},
    lady(g,f){const c=COL.lady;legs(g,'#3a2020',f,24);g.fillStyle='#3a2020';ell(g,0,24,18,14);g.fill();feelers(g,'#3a2020',35,f,0.8);shell(g,c,29,30,-4);g.fillStyle='#3a2020';for(const [x,y,r] of [[-14,-14,5.5],[14,-14,5.5],[-15,3,5],[15,3,5],[-7,-26,3.5],[7,-26,3.5]]){ell(g,x,y,r,r);g.fill();}
      eyes(g,22,0.85,'none',10);g.strokeStyle='#fff';g.lineWidth=2.6;g.beginPath();g.arc(0,28,5,0.3,Math.PI-0.3);g.stroke();
      g.fillStyle='#ff9ec4';g.strokeStyle='#d6568b';g.lineWidth=2;for(const s of [-1,1]){g.beginPath();g.moveTo(0,8);g.lineTo(s*12,2);g.lineTo(s*12,14);g.closePath();g.fill();g.stroke();}},
    king(g,f,v=0){const c=KING[v];g.fillStyle=['#d5263c','#8a4fd0','#17152e'][v];g.strokeStyle='#8f1226';g.lineWidth=2;g.beginPath();g.moveTo(-26,8);g.quadraticCurveTo(-46,-20,-38,-48);g.quadraticCurveTo(0,-38,38,-48);g.quadraticCurveTo(46,-20,26,8);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';for(let x=-34;x<=34;x+=11){ell(g,x,-44+Math.abs(x)*-0.07,5.5,4.5);g.fill();}
      legs(g,c[1],f,32);feelers(g,c[1],38,f,1.2);shell(g,c,32,34,-4);g.fillStyle=c[0];ell(g,0,24,27,18);g.fill();g.strokeStyle=c[1];g.lineWidth=3;g.stroke();
      if(v===2){g.strokeStyle='#17152e';g.lineWidth=7;g.beginPath();g.arc(0,16,29,Math.PI*1.08,-Math.PI*0.08);g.stroke();for(const s of [-1,1]){g.fillStyle='#2fe0c0';rr(g,s*30-8,8,16,24,7);g.fill();g.stroke();}g.fillStyle='#17152e';rr(g,-24,12,22,15,5);g.fill();rr(g,2,12,22,15,5);g.fill();g.fillRect(-4,15,8,4);g.fillStyle=['#2fe0c0','#ff5d9e'][f&1];g.fillRect(-20,15,8,3);g.fillRect(6,15,8,3);grin(g,31,11,true);return;}
      g.fillStyle='#ffd23e';g.strokeStyle='#b8821a';g.lineWidth=2.5;g.beginPath();g.moveTo(-18,11);g.lineTo(-21,-9);g.lineTo(-9,0);g.lineTo(0,-14);g.lineTo(9,0);g.lineTo(21,-9);g.lineTo(18,11);g.quadraticCurveTo(0,5,-18,11);g.fill();g.stroke();g.fillStyle='#ff5d5d';ell(g,0,1,3.4,3.4);g.fill();
      eyes(g,20,1.05,v?'none':'mad',12);if(v){g.strokeStyle='#2b1a14';g.lineWidth=3;for(const s of [-1,1])for(const [a,b] of [[22,-2],[25,3],[27,9]]){g.beginPath();g.moveTo(s*21,18);g.lineTo(s*(a+5),12+b);g.stroke();}g.fillStyle='#e8263f';g.beginPath();g.moveTo(-9,35);g.quadraticCurveTo(-4,30,0,33);g.quadraticCurveTo(4,30,9,35);g.quadraticCurveTo(0,43,-9,35);g.fill();return;}g.fillStyle='#2b1a14';for(const s of [-1,1]){g.beginPath();g.moveTo(0,31);g.quadraticCurveTo(s*10,27,s*20,34);g.quadraticCurveTo(s*10,38,0,34);g.fill();}g.fillStyle='#fff';rr(g,-5,36,10,5,1.5);g.fill();},
  };
  /* squashed: goo, legs in every direction, X eyes */
  function flat(g,k,v){
    const c=k==='king'?KING[v]:k==='bug'?COL.bug[v%3]:COL[k==='part'?'train':k]||COL.bug[0],r=[1.0,0.72,1.12,0.8,1.05,0.7,1.1,0.86,1,0.74];
    g.fillStyle='#b6e04a';g.beginPath();for(let i=0;i<=20;i++){const a=i/20*TAU,q=(i%2?30:47)*r[(i>>1)%10];g[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q*0.86);}g.closePath();g.lineJoin='round';g.lineWidth=9;g.strokeStyle='#b6e04a';g.stroke();g.fill();
    g.fillStyle='rgba(255,255,255,.4)';ell(g,-20,-20,6,3.5,-0.6);g.fill();
    g.strokeStyle=c[1];g.lineWidth=4.5;g.lineCap='round';for(let i=0;i<6;i++){const a=(i<3?0.62:3.76)+(i%3)*0.52-0.9*(i<3?1:0)+(i<3?0:-0.05);g.beginPath();g.moveTo(Math.cos(a)*20,Math.sin(a)*14);g.lineTo(Math.cos(a)*41,Math.sin(a)*30);g.stroke();}
    g.fillStyle=c[0];ell(g,0,0,30,22);g.fill();g.strokeStyle=c[1];g.lineWidth=3;g.stroke();eyes(g,-1,1.05,'x',11);
    g.fillStyle='#ff7f9c';rr(g,-4,10,9,12,4);g.fill();
  }
  const cache=new Map();
  function sprite(key,px,fn){const id=key+'|'+px;let c=cache.get(id);if(!c){c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d');g.scale(px/120,px/120);g.translate(60,60);fn(g);cache.set(id,c);}return c;}
  const put=(g,c,x,y,s,rot=0,sx=1,sy=1)=>{g.save();g.translate(x,y);if(rot)g.rotate(rot);g.scale(sx,sy);g.drawImage(c,-s*0.6,-s*0.6,s*1.2,s*1.2);g.restore();};
  let res=160;
  const bug=(g,k,f,v,x,y,s,rot,sx,sy)=>put(g,sprite(`${k}${v||0}:${f&3}`,res,q=>BUG[k](q,f&3,v||0)),x,y,s,rot,sx,sy);
  const splat=(g,k,v,x,y,s,rot)=>put(g,sprite(`x${k}${v||0}`,res,q=>flat(q,k,v||0)),x,y,s,rot);
  function slipperShape(g,c){
    g.fillStyle='rgba(60,25,10,.25)';ell(g,4,5,24,50);g.fill();
    g.fillStyle=c;g.beginPath();g.moveTo(0,-50);g.bezierCurveTo(26,-50,27,-18,20,4);g.bezierCurveTo(17,20,25,50,0,50);g.bezierCurveTo(-25,50,-17,20,-20,4);g.bezierCurveTo(-27,-18,-26,-50,0,-50);g.fill();g.strokeStyle='rgba(43,26,20,.75)';g.lineWidth=3;g.stroke();
    g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.ellipse(0,-22,14,20,0,0,TAU);g.ellipse(0,32,10,11,0,0,TAU);g.fill();
    g.strokeStyle='#fff';g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(-19,-4);g.quadraticCurveTo(-8,-30,0,-33);g.quadraticCurveTo(8,-30,19,-4);g.stroke();
  }
  const slipper=(g,i,x,y,s,rot,sc)=>put(g,sprite('slip'+i,res,q=>slipperShape(q,LANE[i])),x,y,s,rot,sc,sc);
  function icon(k,px=44){const c=document.createElement('canvas');c.width=c.height=px*2;const g=c.getContext('2d');g.scale(px/60,px/60);g.translate(60,60);
    if(k==='slipper'){g.rotate(0.5);slipperShape(g,'#ff5d5d');}
    if(k==='spray'){g.fillStyle='#2fbf8f';g.strokeStyle='#17614a';g.lineWidth=4;rr(g,-20,-14,40,62,9);g.fill();g.stroke();g.fillStyle='#fff';rr(g,-14,4,28,26,5);g.fill();g.strokeStyle='#d5263c';g.lineWidth=5;g.beginPath();g.moveTo(-8,10);g.lineTo(8,24);g.moveTo(8,10);g.lineTo(-8,24);g.stroke();g.fillStyle='#e9eef2';g.strokeStyle='#17614a';g.lineWidth=4;rr(g,-11,-34,22,20,4);g.fill();g.stroke();g.fillStyle='rgba(180,240,220,.9)';for(const [x,y,r] of [[-24,-34,6],[-36,-42,8],[-38,-26,6],[-50,-34,7]]){ell(g,x,y,r,r);g.fill();}}
    if(k==='cake')slice(g,0,8,2.1);
    if(k==='bug')BUG.bug(g,0,0);if(BUG[k]&&k!=='bug')BUG[k](g,0,0);if(k==='flat')flat(g,'king',0);
    return c;}
  function slice(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#ffe2b0';g.strokeStyle='#a4572a';g.lineWidth=2;g.beginPath();g.moveTo(-20,-6);g.lineTo(20,-6);g.lineTo(20,16);g.lineTo(-20,16);g.closePath();g.fill();g.stroke();g.fillStyle='#ff8fb0';g.fillRect(-19,3,38,4);g.fillStyle='#fff';g.beginPath();g.moveTo(-22,-6);g.quadraticCurveTo(-20,-16,0,-15);g.quadraticCurveTo(20,-16,22,-6);g.quadraticCurveTo(16,2,10,-5);g.quadraticCurveTo(3,3,-4,-5);g.quadraticCurveTo(-12,3,-22,-6);g.fill();g.stroke();g.fillStyle='#e8263f';ell(g,0,-19,6,6.5);g.fill();g.restore();}
  /* the cake the bugs want: hp of 10 slices left (seen from the front, eaten from the right) */
  function cake(g,x,y,w,hp,max,wob){
    const h=w*0.42,left=w*hp/max;g.save();g.translate(x,y);g.rotate(wob);
    g.fillStyle='rgba(60,25,10,.22)';ell(g,0,h*0.62,w*0.62,h*0.17);g.fill();
    g.fillStyle='#fff';g.strokeStyle='#9db8c9';g.lineWidth=2;ell(g,0,h*0.5,w*0.6,h*0.17);g.fill();g.stroke();
    if(hp>0){g.save();g.beginPath();g.rect(-w/2-6,-h*1.4,left+6,h*3);g.clip();
      g.fillStyle='#ffdca2';g.strokeStyle='#a4572a';rr(g,-w/2,-h*0.42,w,h*0.94,8);g.fill();g.stroke();g.fillStyle='#ff8fb0';g.fillRect(-w/2+1,-h*0.02,w-2,h*0.13);g.fillRect(-w/2+1,h*0.26,w-2,h*0.1);
      g.fillStyle='#fff';g.beginPath();g.moveTo(-w/2-3,-h*0.3);g.quadraticCurveTo(-w/2,-h*0.66,-w/2+12,-h*0.66);g.lineTo(w/2-12,-h*0.66);g.quadraticCurveTo(w/2,-h*0.66,w/2+3,-h*0.3);
      const n=max;for(let i=0;i<n;i++){const a=w/2+3-(w+6)*(i+0.5)/n,b=w/2+3-(w+6)*(i+1)/n;g.quadraticCurveTo(a,-h*(i%2?0.02:0.12),b,-h*0.3);}g.closePath();g.fill();g.stroke();
      for(let i=0;i<max;i++){const cx=-w/2+w*(i+0.5)/max;g.fillStyle=i%2?'#ffb52e':'#e8263f';ell(g,cx,-h*0.72,w*0.032,w*0.034);g.fill();}
      g.restore();
      if(hp<max){g.fillStyle='#ffe9c4';const cx=-w/2+left;for(let i=0;i<3;i++){ell(g,cx,-h*0.3+i*h*0.3,w*0.026,h*0.15);g.fill();}}
    }
    g.fillStyle='#d99a5b';for(let i=hp;i<max;i++){const cx=-w/2+w*(i+0.5)/max;ell(g,cx,h*0.46+((i*7)%3)*2,2.4,1.8);g.fill();ell(g,cx+6,h*0.5,1.6,1.3);g.fill();}
    g.restore();
  }
  /* the kitchen at night: everything that does not move */
  function scene(g,W,H,G){
    const wall=g.createLinearGradient(0,0,0,H);wall.addColorStop(0,'#1f5f6b');wall.addColorStop(0.3,'#2b7f86');wall.addColorStop(1,'#1f5f6b');g.fillStyle=wall;g.fillRect(0,0,W,H);
    g.strokeStyle='rgba(255,255,255,.09)';g.lineWidth=2;for(let y=0;y<H;y+=34){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();for(let x=(y/34%2)*34;x<W;x+=68){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+34);g.stroke();}}
    // the table: three runners of cloth, narrower at the far end
    const X=(i,y)=>G.x(i-0.5,y),y0=G.top,y1=H;
    g.fillStyle='rgba(20,10,5,.35)';g.beginPath();g.moveTo(X(0,y0)-12,y0);g.lineTo(X(3,y0)+12,y0);g.lineTo(X(3,y1)+30,y1);g.lineTo(X(0,y1)-30,y1);g.fill();
    for(let i=0;i<3;i++){const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,i%2?'#e9c48e':'#f3d5a4');q.addColorStop(1,i%2?'#f8dcae':'#ffeac6');g.fillStyle=q;g.beginPath();g.moveTo(X(i,y0),y0);g.lineTo(X(i+1,y0),y0);g.lineTo(X(i+1,y1),y1);g.lineTo(X(i,y1),y1);g.fill();
      g.strokeStyle='rgba(150,88,40,.16)';g.lineWidth=1.5;for(let k=1;k<4;k++){g.beginPath();g.moveTo(X(i+k/4,y0),y0);g.bezierCurveTo(X(i+k/4+0.05,H*0.4),H*0.4,X(i+k/4-0.05,H*0.7),H*0.7,X(i+k/4,y1),y1);g.stroke();}}
    g.strokeStyle='rgba(150,88,40,.5)';g.lineWidth=2.5;for(let i=0;i<=3;i++){g.beginPath();g.moveTo(X(i,y0),y0);g.lineTo(X(i,y1),y1);g.stroke();}
    // the cupboard they come out of
    g.fillStyle='#7c3a20';g.fillRect(0,0,W,y0-6);const cb=g.createLinearGradient(0,0,0,y0);cb.addColorStop(0,'#a4512c');cb.addColorStop(1,'#8a4023');g.fillStyle=cb;g.fillRect(0,0,W,y0-14);
    g.strokeStyle='#5f2a15';g.lineWidth=3;for(let i=0;i<2;i++){rr(g,10+i*(W/2),8,W/2-20,y0-34,8);g.stroke();}
    const d=g.createLinearGradient(0,y0-16,0,y0+46);d.addColorStop(0,'#1a0c08');d.addColorStop(1,'rgba(26,12,8,0)');g.fillStyle=d;g.fillRect(0,y0-16,W,62);
    // three plates on the beat line
    for(let i=0;i<3;i++){const x=G.x(i,G.line),r=G.lw*0.4;g.fillStyle='rgba(90,45,20,.22)';ell(g,x,G.line+5,r,r*0.86);g.fill();g.fillStyle='#fffdf7';ell(g,x,G.line,r,r*0.86);g.fill();g.strokeStyle=LANE[i];g.lineWidth=r*0.13;ell(g,x,G.line,r*0.88,r*0.75);g.stroke();g.strokeStyle='rgba(90,45,20,.14)';g.lineWidth=1.5;ell(g,x,G.line,r*0.6,r*0.5);g.stroke();}
  }
  root.RoachArt={LANE,bug,splat,slipper,icon,cake,scene,BUG,setRes(px){if(px!==res){res=px;cache.clear();}}};
  if(typeof module!=='undefined')module.exports=root.RoachArt;
})(typeof window!=='undefined'?window:globalThis);
