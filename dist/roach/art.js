/* 节拍打蟑螂 ROACH BEAT: the look of a 3D cartoon film: round bodies, one warm lamp from the upper left, cool light on the far edge.
   Pictures named in ART (img/) are used when they load; everything else is drawn in code. Bugs are drawn in a 100 × 100 box, middle at 0,0, walking down
   (towards the player), and kept as small pictures so a phone only has to copy them. */
(function(root){
  'use strict';
  const TAU=Math.PI*2;
  const LANE=['#ff5d5d','#ffb52e','#2fbf8f'];
  const COL={bug:[['#b5652b','#7d3f16','#d98a48'],['#c9772f','#8a4a18','#eaa25a'],['#9a5230','#66301a','#c37a4e']],fat:['#8f4524','#5c2811','#bd6b3e'],train:['#a96a3a','#6f3f1c','#cf9159'],fly:['#6f7fd6','#434f9e','#9dabf2'],ninja:['#4a5170','#262a40','#7c86ad'],skate:['#3f9f8c','#1f6156','#77ccb9'],hop:['#6fa63a','#3f6a1c','#a5d468'],dizzy:['#9a68c9','#5d3a86','#c79ff0'],gold:['#ffc62e','#b8780a','#ffeb9a'],lid:['#b5652b','#7d3f16','#d98a48'],twin:['#e07a4a','#94441f','#f7a981'],king:['#8e3a5b','#571d35','#bd5f84'],lady:['#ff4b4b','#b81f2c','#ff8a80']};
  const KING=[COL.king,['#d9578f','#8c2456','#f79ac0'],['#4a5cc9','#26327d','#8c9bf5']];
  const ell=(g,x,y,rx,ry,r=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,r,0,TAU);};
  const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  const mix=(a,b,k)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),p=h(a),q=h(b);return '#'+p.map((v,i)=>Math.round(v+(q[i]-v)*k).toString(16).padStart(2,'0')).join('');};
  let tone=COL.bug[0];   // the body colour, for the eyelids
  /* a round solid thing under the lamp */
  function ball(g,c,x,y,rx,ry){
    const m=g.createRadialGradient(-0.4,-0.5,0.05,-0.1,-0.1,1.15);m.addColorStop(0,mix(c[2],'#ffffff',0.35));m.addColorStop(0.3,c[2]);m.addColorStop(0.62,c[0]);m.addColorStop(0.9,c[1]);m.addColorStop(1,mix(c[1],'#120818',0.5));
    g.save();g.translate(x,y);g.scale(rx,ry);g.fillStyle=m;ell(g,0,0,1,1);g.fill();
    g.beginPath();g.arc(0,0,0.93,0.1,1.45);g.lineWidth=0.09;g.lineCap='round';g.strokeStyle='rgba(150,225,255,.45)';g.stroke();g.restore();
  }
  function legs(g,c,f,w=24){
    tone=c;g.lineCap='round';g.lineJoin='round';
    for(const s of [-1,1])[-14,2,17].forEach((y,i)=>{const k=Math.sin(f/4*TAU+i*2.1+(s>0?Math.PI:0))*7;
      for(const [col,lw,o] of [[mix(c[1],'#120818',0.4),7.5,0],[c[0],4,-1],[c[2],1.4,-2]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(s*(w-6),y+o);g.lineTo(s*(w+11),y-6+k+o);g.lineTo(s*(w+17),y+6+k+o);g.stroke();}});
  }
  function eyes(g,y,s=1,mood='sly',dx=11){
    for(const e of [-1,1]){
      if(mood==='x'){g.strokeStyle='#2b1a14';g.lineWidth=5*s;g.lineCap='round';const x=e*dx*s,q=5*s;g.beginPath();g.moveTo(x-q,y-q);g.lineTo(x+q,y+q);g.moveTo(x+q,y-q);g.lineTo(x-q,y+q);g.stroke();continue;}
      const x=e*dx*s,R=11.5*s,w=g.createRadialGradient(x-R*0.3,y-R*0.35,1,x,y,R*1.1);w.addColorStop(0,'#fff');w.addColorStop(0.7,'#f6f1ea');w.addColorStop(1,'#b7a7a6');
      g.fillStyle='rgba(20,6,12,.45)';ell(g,x,y+1.4*s,R+1.3*s,R*1.06+1.3*s);g.fill();g.fillStyle=w;ell(g,x,y,R,R*1.06);g.fill();
      const ix=e*(dx-2.6)*s,iy=y+2.6*s,I=6.6*s,q=g.createRadialGradient(ix,iy+I*0.4,0.5,ix,iy,I);q.addColorStop(0,'#ffd45e');q.addColorStop(0.65,'#c9761a');q.addColorStop(1,'#5a2a08');
      g.fillStyle=q;ell(g,ix,iy,I,I);g.fill();g.fillStyle='#160a08';ell(g,ix,iy,3.7*s,3.9*s);g.fill();g.fillStyle='#fff';ell(g,ix-2.2*s,iy-2.6*s,2.1*s,2.1*s);g.fill();g.fillStyle='rgba(255,255,255,.7)';ell(g,ix+2.1*s,iy+2.2*s,1*s,1*s);g.fill();
      if(mood==='sly'||mood==='mad'){const d=mood==='mad'?7:3.5;   // heavy eyelids
        g.save();ell(g,x,y,R+0.6,R*1.06+0.6);g.clip();const l=g.createLinearGradient(0,y-R,0,y);l.addColorStop(0,tone[2]);l.addColorStop(1,tone[0]);g.fillStyle=l;g.beginPath();g.moveTo(x-e*R*1.3,y-R*1.5);g.lineTo(x+e*R*1.3,y-R*1.5);g.lineTo(x+e*R*1.3,y-R*0.42-d*0.5*s);g.lineTo(x-e*R*1.3,y-R*0.42+d*s);g.closePath();g.fill();g.strokeStyle=mix(tone[1],'#120818',0.5);g.lineWidth=2.2*s;g.beginPath();g.moveTo(x+e*R*1.3,y-R*0.42-d*0.5*s);g.lineTo(x-e*R*1.3,y-R*0.42+d*s);g.stroke();g.restore();}
    }
  }
  function grin(g,y,w,teeth){g.fillStyle='#2b1a14';g.beginPath();g.moveTo(-w,y);g.quadraticCurveTo(0,y+w*1.25,w,y);g.quadraticCurveTo(0,y+w*0.35,-w,y);g.fill();if(teeth){g.fillStyle='#fff';rr(g,-3,y+2.5,6,5,1);g.fill();}}
  function feelers(g,c,y,f,l=1){g.strokeStyle=c;g.lineWidth=3.2;g.lineCap='round';for(const s of [-1,1]){const k=Math.sin(f/4*TAU+(s>0?1:0))*5;g.beginPath();g.moveTo(s*7,y);g.quadraticCurveTo(s*12*l,y+22,s*(34+k)*l,y+15);g.stroke();}}
  function shell(g,c,rx,ry,y=-6){
    ball(g,c,0,y,rx,ry);
    g.save();ell(g,0,y,rx,ry);g.clip();   // two wing cases and the collar
    g.lineWidth=2.2;g.strokeStyle='rgba(30,8,14,.55)';g.beginPath();g.moveTo(0,y-ry);g.lineTo(0,y+ry*0.42);g.moveTo(-rx,y+ry*0.3);g.quadraticCurveTo(0,y+ry*0.62,rx,y+ry*0.3);g.stroke();
    g.lineWidth=1.4;g.strokeStyle='rgba(255,240,215,.4)';g.beginPath();g.moveTo(2,y-ry);g.lineTo(2,y+ry*0.42);g.stroke();
    g.strokeStyle='rgba(30,8,14,.13)';g.lineWidth=2;for(const s of [-1,1])for(const k of [0.4,0.72]){g.beginPath();g.moveTo(s*rx*k*0.5,y-ry);g.quadraticCurveTo(s*rx*k*1.25,y,s*rx*k*0.8,y+ry*0.5);g.stroke();}
    g.restore();
    g.save();g.translate(-rx*0.42,y-ry*0.42);g.rotate(0.32);const h=g.createLinearGradient(0,-ry*0.34,0,ry*0.34);h.addColorStop(0,'rgba(255,255,255,.92)');h.addColorStop(1,'rgba(255,255,255,.08)');g.fillStyle=h;ell(g,0,0,rx*0.17,ry*0.33);g.fill();g.restore();
    g.fillStyle='rgba(255,255,255,.75)';ell(g,-rx*0.6,y-ry*0.02,rx*0.07,ry*0.06);g.fill();
  }
  const plain=(g,f,c)=>{legs(g,c,f);feelers(g,c[1],34,f);shell(g,c,24,33);ball(g,c,0,21,19,15);};
  const BUG={
    ninja(g,f){const c=COL.ninja;g.fillStyle='#e8433f';for(const s of [-1,1]){g.beginPath();g.moveTo(16,12);g.lineTo(38+(f%2)*3,2+s*7);g.lineTo(33,14+s*4);g.fill();}plain(g,f,c);
      g.save();g.rotate(-0.7);g.fillStyle='#cfd8e6';rr(g,-3,-44,6,38,2);g.fill();g.fillStyle='#e8433f';rr(g,-4,-20,8,16,2);g.fill();g.fillStyle='#ffd23e';rr(g,-8,-22,16,4,2);g.fill();g.restore();
      ball(g,c,0,21,20,16);g.fillStyle='#f0c8a0';rr(g,-17,12,34,13,6);g.fill();eyes(g,17,0.85,'mad',11);g.fillStyle='#e8433f';rr(g,-19,4,38,6,3);g.fill();},
    skate(g,f){const c=COL.skate;g.fillStyle='#2b1a14';for(const y of [-30,30])for(const s of [-1,1]){rr(g,s*23-5,y-6,10,12,4);g.fill();}g.fillStyle='#ff5d9e';g.strokeStyle='#96245a';g.lineWidth=3;rr(g,-19,-50,38,100,18);g.fill();g.stroke();
      g.save();g.scale(0.86,0.86);legs(g,c,0);feelers(g,c[1],34,f);shell(g,c,24,33);ball(g,c,0,21,19,15);eyes(g,19,1,'none');grin(g,29,9,true);
      g.fillStyle='#ffb52e';g.strokeStyle='#b8721a';g.lineWidth=2.5;g.beginPath();g.arc(0,12,20,Math.PI,0);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';rr(g,-3,-6,6,15,3);g.fill();g.restore();},
    hop(g,f){const c=COL.hop;g.strokeStyle='#8d98a5';g.lineWidth=5;g.lineCap='round';for(const s of [-1,1]){g.beginPath();g.moveTo(s*18,-14);g.lineTo(s*38,-24);g.lineTo(s*27,-33);g.lineTo(s*44,-42);g.stroke();}plain(g,f,c);eyes(g,17,1.15,'none',11);g.fillStyle='#2b1a14';ell(g,0,33,6,5);g.fill();g.fillStyle='#ff7f9c';ell(g,0,35,3.5,2.5);g.fill();},
    dizzy(g,f){const c=COL.dizzy;plain(g,f,c);for(const s of [-1,1]){g.fillStyle='#fff';ell(g,s*11,18,11,12);g.fill();g.strokeStyle='#5d3a86';g.lineWidth=2.4;g.beginPath();for(let a=0;a<14;a+=0.4)g[a?'lineTo':'moveTo'](s*11+Math.cos(a+f*0.8)*a*0.7,18+Math.sin(a+f*0.8)*a*0.75);g.stroke();}
      g.strokeStyle='#2b1a14';g.lineWidth=3;g.beginPath();g.moveTo(-9,33);g.quadraticCurveTo(-5,29,0,33);g.quadraticCurveTo(5,37,9,33);g.stroke();g.fillStyle='#ffd23e';for(let i=0;i<3;i++){const a=i/3*TAU+f*0.5,x=Math.cos(a)*24,y=-2+Math.sin(a)*8;g.beginPath();for(let k=0;k<10;k++){const q=k/10*TAU-1.57,m=k%2?2.8:6.5;g[k?'lineTo':'moveTo'](x+Math.cos(q)*m,y+Math.sin(q)*m);}g.fill();}},
    gold(g,f){const c=COL.gold;plain(g,f,c);eyes(g,18,1,'none');grin(g,28,9,true);g.fillStyle='#fff';for(const [x,y,r] of [[-22,-34,9],[27,-12,7],[14,-40,5]]){const q=r*(f%2?1:0.7);g.beginPath();g.moveTo(x,y-q);g.quadraticCurveTo(x,y,x+q,y);g.quadraticCurveTo(x,y,x,y+q);g.quadraticCurveTo(x,y,x-q,y);g.quadraticCurveTo(x,y,x,y-q);g.fill();}
      g.fillStyle='#b8780a';g.font='700 24px Fredoka,sans-serif';g.textAlign='center';g.fillText('$',-1,-4);},
    lid(g,f){const c=COL.lid;legs(g,c,f,30);feelers(g,c[1],36,f);ball(g,c,0,24,20,16);const m=g.createRadialGradient(-12,-20,4,0,-6,40);m.addColorStop(0,'#fff');m.addColorStop(0.5,'#b9c6d2');m.addColorStop(1,'#76889a');g.fillStyle=m;ell(g,0,-8,36,30);g.fill();g.strokeStyle='#4d5d6c';g.lineWidth=4;g.stroke();g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2.5;ell(g,0,-8,27,21);g.stroke();g.fillStyle='#d5263c';g.strokeStyle='#7f1322';g.lineWidth=3;ell(g,0,-12,9,8);g.fill();g.stroke();eyes(g,24,0.95,'mad',11);},
    twin(g,f,v){plain(g,f+(v?2:0),v?['#5a97c9','#2c5b85','#9accf2']:COL.twin);eyes(g,18,1,'none');grin(g,28,8,true);g.fillStyle=v?'#e8433f':'#4f8dff';for(const s of [-1,1]){g.beginPath();g.moveTo(0,5);g.lineTo(s*14,-3);g.lineTo(s*14,12);g.closePath();g.fill();}},
    bug(g,f,v){const c=COL.bug[v%3];legs(g,c,f);feelers(g,c[1],34,f);shell(g,c,24,33);ball(g,c,0,21,19,15);
      if(v===1){g.fillStyle='#ff5d5d';g.beginPath();g.moveTo(-19,13);g.quadraticCurveTo(0,4,19,13);g.lineTo(17,7);g.quadraticCurveTo(0,-3,-17,7);g.fill();}   // a red headband
      if(v===2){g.fillStyle='#fff';rr(g,-10,-9,20,11,5);g.fill();g.fillStyle='#ececec';for(const x of [-9,0,9]){ell(g,x,-10,8,7);g.fill();}}                   // a cook's hat
      eyes(g,18);grin(g,28,8,v===0);},
    fat(g,f){const c=COL.fat;legs(g,c,f,36);feelers(g,c[1],36,f,1.1);shell(g,c,38,40,-4);g.fillStyle='rgba(255,226,190,.35)';ell(g,0,-8,20,24);g.fill();ball(g,c,0,24,25,17);eyes(g,19,1.15,'mad',12);grin(g,30,11,true);g.fillStyle='rgba(255,120,110,.55)';for(const s of [-1,1]){ell(g,s*20,29,4.5,3);g.fill();}},
    fly(g,f){const c=COL.fly,w=f%2?0.55:1;g.fillStyle='rgba(214,240,255,.85)';g.strokeStyle='#8fb7e8';g.lineWidth=2;for(const s of [-1,1]){ell(g,s*27,-12,22*w+3,13,s*-0.5);g.fill();g.stroke();}legs(g,c,f,18);feelers(g,c[1],34,f);shell(g,c,20,30);ball(g,c,0,21,19,15);
      g.strokeStyle='#ffb52e';g.lineWidth=5;g.beginPath();g.moveTo(-19,17);g.lineTo(19,17);g.stroke();eyes(g,18,1,'none');g.strokeStyle='#ffb52e';g.lineWidth=3.5;for(const s of [-1,1]){ell(g,s*11,18,11,12);g.stroke();}grin(g,31,6);},
    train(g,f){BUG.bug(g,f,0);g.fillStyle='#ffb52e';g.strokeStyle='#b8721a';g.lineWidth=2.5;rr(g,-14,-4,28,12,5);g.fill();g.stroke();g.fillStyle='#fff';ell(g,0,2,4,4);g.fill();},
    part(g,f){const c=COL.train;legs(g,c,f,22);shell(g,c,23,25,0);g.fillStyle='rgba(255,226,190,.4)';g.fillRect(-20,-2,40,4);},
    lady(g,f){const c=COL.lady;legs(g,['#4a2a30','#241016','#7d545c'],f,24);ball(g,['#4a2a30','#241016','#7d545c'],0,24,18,14);feelers(g,'#3a2020',35,f,0.8);shell(g,c,29,30,-4);g.fillStyle='#3a2020';for(const [x,y,r] of [[-14,-14,5.5],[14,-14,5.5],[-15,3,5],[15,3,5],[-7,-26,3.5],[7,-26,3.5]]){ell(g,x,y,r,r);g.fill();}
      eyes(g,22,0.85,'none',10);g.strokeStyle='#fff';g.lineWidth=2.6;g.beginPath();g.arc(0,28,5,0.3,Math.PI-0.3);g.stroke();
      g.fillStyle='#ff9ec4';g.strokeStyle='#d6568b';g.lineWidth=2;for(const s of [-1,1]){g.beginPath();g.moveTo(0,8);g.lineTo(s*12,2);g.lineTo(s*12,14);g.closePath();g.fill();g.stroke();}},
    king(g,f,v=0){const c=KING[v];g.fillStyle=['#d5263c','#8a4fd0','#17152e'][v];g.strokeStyle='#8f1226';g.lineWidth=2;g.beginPath();g.moveTo(-26,8);g.quadraticCurveTo(-46,-20,-38,-48);g.quadraticCurveTo(0,-38,38,-48);g.quadraticCurveTo(46,-20,26,8);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';for(let x=-34;x<=34;x+=11){ell(g,x,-44+Math.abs(x)*-0.07,5.5,4.5);g.fill();}
      legs(g,c,f,32);feelers(g,c[1],38,f,1.2);shell(g,c,32,34,-4);ball(g,c,0,24,27,18);
      if(v===2){g.strokeStyle='#17152e';g.lineWidth=7;g.beginPath();g.arc(0,16,29,Math.PI*1.08,-Math.PI*0.08);g.stroke();for(const s of [-1,1]){g.fillStyle='#2fe0c0';rr(g,s*30-8,8,16,24,7);g.fill();g.stroke();}g.fillStyle='#17152e';rr(g,-24,12,22,15,5);g.fill();rr(g,2,12,22,15,5);g.fill();g.fillRect(-4,15,8,4);g.fillStyle=['#2fe0c0','#ff5d9e'][f&1];g.fillRect(-20,15,8,3);g.fillRect(6,15,8,3);grin(g,31,11,true);return;}
      g.fillStyle='#ffd23e';g.strokeStyle='#b8821a';g.lineWidth=2.5;g.beginPath();g.moveTo(-18,11);g.lineTo(-21,-9);g.lineTo(-9,0);g.lineTo(0,-14);g.lineTo(9,0);g.lineTo(21,-9);g.lineTo(18,11);g.quadraticCurveTo(0,5,-18,11);g.fill();g.stroke();g.fillStyle='#ff5d5d';ell(g,0,1,3.4,3.4);g.fill();
      eyes(g,20,1.05,v?'none':'mad',12);if(v){g.strokeStyle='#2b1a14';g.lineWidth=3;for(const s of [-1,1])for(const [a,b] of [[22,-2],[25,3],[27,9]]){g.beginPath();g.moveTo(s*21,18);g.lineTo(s*(a+5),12+b);g.stroke();}g.fillStyle='#e8263f';g.beginPath();g.moveTo(-9,35);g.quadraticCurveTo(-4,30,0,33);g.quadraticCurveTo(4,30,9,35);g.quadraticCurveTo(0,43,-9,35);g.fill();return;}g.fillStyle='#2b1a14';for(const s of [-1,1]){g.beginPath();g.moveTo(0,31);g.quadraticCurveTo(s*10,27,s*20,34);g.quadraticCurveTo(s*10,38,0,34);g.fill();}g.fillStyle='#fff';rr(g,-5,36,10,5,1.5);g.fill();},
  };
  /* squashed: goo, legs in every direction, X eyes */
  function flat(g,k,v){
    const c=k==='king'?KING[v]:k==='bug'?COL.bug[v%3]:COL[k==='part'?'train':k]||COL.bug[0],r=[1.0,0.72,1.12,0.8,1.05,0.7,1.1,0.86,1,0.74];
    const goo=(k,dy)=>{g.beginPath();const P=[];for(let i=0;i<20;i++){const a=i/20*TAU,q=(i%2?29:49)*r[(i>>1)%10]*k;P.push([Math.cos(a)*q,Math.sin(a)*q*0.86+dy]);}
      for(let i=0;i<20;i++){const a=P[i],b=P[(i+1)%20];g[i?'quadraticCurveTo':'moveTo'](...(i?[a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2]:[(a[0]+b[0])/2,(a[1]+b[1])/2]));}const a=P[0],b=P[1];g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);g.closePath();};
    g.lineJoin='round';g.fillStyle='rgba(10,30,20,.35)';goo(1.16,5);g.fill();g.fillStyle='#5c9414';goo(1.14,2);g.fill();const m=g.createRadialGradient(-14,-18,3,0,0,54);m.addColorStop(0,'#eaff9a');m.addColorStop(0.45,'#b4e23c');m.addColorStop(1,'#7fb81f');g.fillStyle=m;goo(1.08,-1);g.fill();
    for(const [x,y,q] of [[44,-30,5],[-47,24,4.5],[30,40,4]]){g.fillStyle='#5c9414';ell(g,x,y+1.5,q,q);g.fill();g.fillStyle='#c6ee55';ell(g,x,y,q*0.85,q*0.8);g.fill();g.fillStyle='rgba(255,255,255,.9)';ell(g,x-q*0.3,y-q*0.3,q*0.25,q*0.25);g.fill();}
    g.fillStyle='rgba(255,255,255,.8)';ell(g,-25,-19,8,3.2,-0.6);g.fill();ell(g,-35,-8,2.4,2.4);g.fill();
    g.strokeStyle=c[1];g.lineWidth=4.5;g.lineCap='round';for(let i=0;i<6;i++){const a=(i<3?0.62:3.76)+(i%3)*0.52-0.9*(i<3?1:0)+(i<3?0:-0.05);g.beginPath();g.moveTo(Math.cos(a)*20,Math.sin(a)*14);g.lineTo(Math.cos(a)*41,Math.sin(a)*30);g.stroke();}
    ball(g,c,0,0,30,22);eyes(g,-1,1.05,'x',11);
    g.fillStyle='#ff7f9c';rr(g,-4,10,9,12,4);g.fill();
  }
  const cache=new Map();
  function sprite(key,px,fn){const id=key+'|'+px;let c=cache.get(id);if(!c){c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d');g.scale(px/120,px/120);g.translate(60,60);fn(g);cache.set(id,c);}return c;}
  const put=(g,c,x,y,s,rot=0,sx=1,sy=1)=>{g.save();g.translate(x,y);if(rot)g.rotate(rot);g.scale(sx,sy);g.drawImage(c,-s*0.6,-s*0.6,s*1.2,s*1.2);g.restore();};
  let res=160;
  /* Drawn pictures (img/NAME.webp): bugs are strips of three squares: step 1, step 2, squashed. The rest are single pictures, the cake is six squares. */
  const ART=['bug0','bug1','bug2','fat0','train0','part0','fly0','lid0','ninja0','skate0','hop0','dizzy0','gold0','twin0','twin1','lady0','king0','king1','king2','cake','slip-0','slip-1','slip-2','item-slipper','item-spray','item-cake'],pics={},wait=[];
  if(typeof Image!=='undefined')for(const n of ART){const go=k=>{const i=new Image();i.onload=()=>{pics[n]=i;cache.clear();for(const f of wait)f();};i.onerror=()=>{if(k<3)setTimeout(go,1000*(k+1),k+1);};i.src=`./img/${n}.webp`;};go(0);}
  const strip=(q,k,v,cell)=>{const i=pics[k+v]||pics[k+0];if(!i)return false;const w=i.width/3;q.drawImage(i,cell*w,0,w,i.height,-60,-60,120,120);return true;};
  const shade=(q,rx,ry,x=5,y=11,a=0.42)=>{q.save();q.translate(x,y);q.scale(rx,ry);const m=q.createRadialGradient(0,0,0.35,0,0,1);m.addColorStop(0,`rgba(8,16,30,${a})`);m.addColorStop(1,'rgba(8,16,30,0)');q.fillStyle=m;ell(q,0,0,1,1);q.fill();q.restore();};
  const bug=(g,k,f,v,x,y,s,rot,sx,sy)=>put(g,sprite(`${k}${v||0}:${f&3}`,res,q=>{shade(q,k==='fat'||k==='king'?50:44,k==='part'?34:44);strip(q,k,v||0,(f>>1)&1)||BUG[k](q,f&3,v||0);}),x,y,s,rot,sx,sy);
  const splat=(g,k,v,x,y,s,rot)=>put(g,sprite(`x${k}${v||0}`,res,q=>strip(q,k,v||0,2)||flat(q,k,v||0)),x,y,s,rot);
  function slipperShape(g,c){
    const sole=(dy,k=1)=>{g.beginPath();g.moveTo(0,-50*k+dy);g.bezierCurveTo(26*k,-50*k+dy,27*k,-18*k+dy,20*k,4*k+dy);g.bezierCurveTo(17*k,20*k+dy,25*k,50*k+dy,0,50*k+dy);g.bezierCurveTo(-25*k,50*k+dy,-17*k,20*k+dy,-20*k,4*k+dy);g.bezierCurveTo(-27*k,-18*k+dy,-26*k,-50*k+dy,0,-50*k+dy);};
    shade(g,34,58,7,10,0.5);g.fillStyle=mix(c,'#1a0a1e',0.5);sole(6);g.fill();const m=g.createLinearGradient(-24,-50,24,50);m.addColorStop(0,mix(c,'#ffffff',0.55));m.addColorStop(0.45,c);m.addColorStop(1,mix(c,'#1a0a1e',0.25));g.fillStyle=m;sole(0);g.fill();
    g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1.6;sole(0,0.92);g.stroke();g.fillStyle=mix(c,'#1a0a1e',0.18);g.beginPath();g.ellipse(0,-20,13,20,0,0,TAU);g.fill();g.beginPath();g.ellipse(0,32,10,11,0,0,TAU);g.fill();
    g.lineCap='round';for(const [col,lw,o] of [['rgba(20,8,24,.35)',11,4],['#d9dce8',10,1],['#ffffff',7,-1]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(-20,-2+o);g.quadraticCurveTo(-9,-28+o,0,-34+o);g.quadraticCurveTo(9,-28+o,20,-2+o);g.stroke();}
  }
  const slipper=(g,i,x,y,s,rot,sc)=>put(g,sprite('slip'+i,res,q=>{const p=pics['slip-'+i];if(!p)return slipperShape(q,LANE[i]);shade(q,30,58,7,10,0.5);q.drawImage(p,-60,-60,120,120);}),x,y,s,rot,sc,sc);
  function icon(k,px=44){const c=document.createElement('canvas');paint(c,k,px);
    if(!pics['item-'+k]&&!pics[k+'0'])wait.push(()=>paint(c,k,px));   // the menu is up before the pictures are
    return c;}
  function paint(c,k,px){c.width=c.height=px*2;const g=c.getContext('2d');g.scale(px/60,px/60);g.translate(60,60);
    const p=pics['item-'+k];if(p)return g.drawImage(p,-60,-60,120,120);if(strip(g,k,0,0))return;
    if(k==='slipper'){g.rotate(0.5);slipperShape(g,'#ff5d5d');}
    if(k==='spray'){g.fillStyle='#2fbf8f';g.strokeStyle='#17614a';g.lineWidth=4;rr(g,-20,-14,40,62,9);g.fill();g.stroke();g.fillStyle='#fff';rr(g,-14,4,28,26,5);g.fill();g.strokeStyle='#d5263c';g.lineWidth=5;g.beginPath();g.moveTo(-8,10);g.lineTo(8,24);g.moveTo(8,10);g.lineTo(-8,24);g.stroke();g.fillStyle='#e9eef2';g.strokeStyle='#17614a';g.lineWidth=4;rr(g,-11,-34,22,20,4);g.fill();g.stroke();g.fillStyle='rgba(180,240,220,.9)';for(const [x,y,r] of [[-24,-34,6],[-36,-42,8],[-38,-26,6],[-50,-34,7]]){ell(g,x,y,r,r);g.fill();}}
    if(k==='cake')slice(g,0,8,2.1);
    if(k==='bug')BUG.bug(g,0,0);if(BUG[k]&&k!=='bug')BUG[k](g,0,0);if(k==='flat')flat(g,'king',0);}
  function slice(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#ffe2b0';g.strokeStyle='#a4572a';g.lineWidth=2;g.beginPath();g.moveTo(-20,-6);g.lineTo(20,-6);g.lineTo(20,16);g.lineTo(-20,16);g.closePath();g.fill();g.stroke();g.fillStyle='#ff8fb0';g.fillRect(-19,3,38,4);g.fillStyle='#fff';g.beginPath();g.moveTo(-22,-6);g.quadraticCurveTo(-20,-16,0,-15);g.quadraticCurveTo(20,-16,22,-6);g.quadraticCurveTo(16,2,10,-5);g.quadraticCurveTo(3,3,-4,-5);g.quadraticCurveTo(-12,3,-22,-6);g.fill();g.stroke();g.fillStyle='#e8263f';ell(g,0,-19,6,6.5);g.fill();g.restore();}
  /* the cake the bugs want: hp of 10 slices left (seen from the front, eaten from the right) */
  function berry(g,x,y,q){const m=g.createRadialGradient(x-q*0.35,y-q*0.4,q*0.1,x,y,q*1.1);m.addColorStop(0,'#ff9a8f');m.addColorStop(0.4,'#ef2f45');m.addColorStop(1,'#8d0d28');g.fillStyle='rgba(120,40,40,.3)';ell(g,x+q*0.2,y+q*0.85,q,q*0.35);g.fill();g.fillStyle=m;g.beginPath();g.moveTo(x-q,y-q*0.3);g.bezierCurveTo(x-q*1.05,y-q*1.15,x+q*1.05,y-q*1.15,x+q,y-q*0.3);g.bezierCurveTo(x+q*0.9,y+q*0.6,x+q*0.3,y+q,x,y+q);g.bezierCurveTo(x-q*0.3,y+q,x-q*0.9,y+q*0.6,x-q,y-q*0.3);g.fill();
    g.fillStyle='#4f9e3a';for(const a of [-0.9,0,0.9]){ell(g,x+Math.sin(a)*q*0.55,y-q*0.92,q*0.42,q*0.17,a*0.7);g.fill();}g.fillStyle='rgba(255,255,255,.85)';ell(g,x-q*0.4,y-q*0.35,q*0.17,q*0.26,0.4);g.fill();}
  function cake(g,x,y,w,hp,max,wob){   // painted once for each number of slices
    if(pics.cake){   // six squares with five slices; an odd number of bites leaves half a slice
      const i=pics.cake,n=hp/max*5,b=w*1.16,z=b/320,cell=(q,cut)=>g.drawImage(i,(5-q)*320,0,cut,224,-b/2,-b*0.42,cut*z,224*z);
      g.save();g.translate(x,y);g.rotate(wob);cell(Math.floor(n),320);if(n%1)cell(Math.ceil(n),49+45*n);g.restore();return;}
    const c=Math.round(w*3.2),k=`cake${hp}:${c}`;let q=cache.get(k);
    if(!q){q=document.createElement('canvas');q.width=c;q.height=Math.round(c*0.7);const z=q.getContext('2d');z.scale(2,2);bake(z,w*0.8,w*0.58,w,hp,max);cache.set(k,q);}
    g.save();g.translate(x,y);g.rotate(wob);g.drawImage(q,-w*0.8,-w*0.58,w*1.6,w*1.12);g.restore();
  }
  function bake(g,x,y,w,hp,max){
    const h=w*0.42,left=w*hp/max,x0=-w/2,L=(cs,a=x0,b=w/2)=>{const m=g.createLinearGradient(a,0,b,0);cs.forEach((c,i)=>m.addColorStop(i/(cs.length-1),c));return m;};g.save();g.translate(x,y);
    g.save();g.translate(0,h*0.72);g.scale(w*0.72,h*0.3);const sh=g.createRadialGradient(0,0,0.3,0,0,1);sh.addColorStop(0,'rgba(6,20,34,.55)');sh.addColorStop(1,'rgba(6,20,34,0)');g.fillStyle=sh;ell(g,0,0,1,1);g.fill();g.restore();
    g.fillStyle='#8fa6bd';ell(g,0,h*0.6,w*0.62,h*0.2);g.fill();g.fillStyle=L(['#ffffff','#f3f7fb','#c9d6e4'],-w*0.6,w*0.6);ell(g,0,h*0.54,w*0.62,h*0.2);g.fill();g.fillStyle='rgba(90,115,150,.25)';ell(g,0,h*0.55,w*0.52,h*0.14);g.fill();
    if(hp>0){g.save();g.beginPath();g.rect(x0-8,-h*1.6,left+8,h*3);g.clip();
      const side=(t,b,cs)=>{g.fillStyle=L(cs);g.beginPath();g.moveTo(x0,t);g.quadraticCurveTo(0,t+h*0.14,w/2,t);g.lineTo(w/2,b);g.quadraticCurveTo(0,b+h*0.14,x0,b);g.closePath();g.fill();};
      side(-h*0.4,h*0.48,['#ffe9bd','#ffd68e','#d8944c']);side(-h*0.03,h*0.09,['#ffc2d2','#ff86a8','#c9466f']);side(h*0.25,h*0.34,['#ffc2d2','#ff86a8','#c9466f']);
      g.fillStyle='rgba(150,85,30,.28)';for(let i=0;i<26;i++){ell(g,x0+w*((i*0.381)%1),-h*0.1+h*0.6*((i*0.617)%1),1.6,1.2);g.fill();}
      // icing that runs down
      const drip=dy=>{g.beginPath();g.moveTo(x0-2,-h*0.55+dy);g.lineTo(x0-2,-h*0.26+dy);const n=9;for(let i=0;i<n;i++){const a=x0-2+(w+4)*i/n,b=x0-2+(w+4)*(i+1)/n,d=h*[0.2,0.36,0.14,0.3,0.42,0.18,0.34,0.12,0.26][i];g.bezierCurveTo(a,-h*0.26+d+dy,b,-h*0.26+d+dy,b,-h*0.26+dy);}g.lineTo(w/2+2,-h*0.55+dy);g.closePath();g.fill();};
      g.fillStyle='rgba(130,60,40,.3)';drip(h*0.05);g.fillStyle=L(['#ffffff','#fff6f1','#e6cfd3']);drip(0);
      const top=g.createRadialGradient(-w*0.2,-h*0.62,2,0,-h*0.55,w*0.6);top.addColorStop(0,'#ffffff');top.addColorStop(1,'#f0dcdc');g.fillStyle=top;ell(g,0,-h*0.55,w/2+2,h*0.17);g.fill();
      for(let i=0;i<max;i++){const cx=x0+w*(i+0.5)/max;if(i%2){g.fillStyle='#e8d3d6';ell(g,cx,-h*0.57,w*0.036,w*0.026);g.fill();g.fillStyle='#fff';ell(g,cx,-h*0.6,w*0.032,w*0.026);g.fill();ell(g,cx,-h*0.65,w*0.018,w*0.018);g.fill();}else berry(g,cx,-h*0.68,w*0.04);}
      g.restore();
      if(hp<max){const cx=x0+left;g.fillStyle='#ffeecb';g.beginPath();g.moveTo(cx,-h*0.6);for(let i=0;i<=8;i++)g.lineTo(cx+(i%2?-w*0.022:w*0.012),-h*0.5+i*h*0.125);g.lineTo(cx-w*0.03,h*0.5);g.lineTo(cx-w*0.03,-h*0.6);g.fill();g.fillStyle='#ff86a8';g.fillRect(cx-w*0.03,h*0.02,w*0.03,h*0.1);g.fillRect(cx-w*0.03,h*0.3,w*0.03,h*0.07);}
    }
    for(let i=hp;i<max;i++){const cx=x0+w*(i+0.5)/max,cy=h*0.5+((i*7)%3)*2;g.fillStyle='#a8662f';ell(g,cx,cy+1,3.4,2.4);g.fill();g.fillStyle='#f0bd76';ell(g,cx,cy,3,2.2);g.fill();ell(g,cx+7,cy+3,1.8,1.4);g.fill();}
    g.restore();
  }
  /* the kitchen in the evening: everything that does not move */
  function scene(g,W,H,G){
    let sd=7;const R=()=>((sd=(sd*16807)%2147483647)/2147483647);
    const X=(i,y)=>G.x(i-0.5,y),y0=G.top,y1=H,glow=(x,y,q,c,a)=>{const m=g.createRadialGradient(x,y,0,x,y,q);m.addColorStop(0,c);m.addColorStop(1,c.slice(0,7)+'00');g.globalAlpha=a;g.fillStyle=m;g.fillRect(x-q,y-q,q*2,q*2);g.globalAlpha=1;};
    // far away and out of focus: warm lamps, a window with the night outside
    const far=g.createLinearGradient(0,0,0,H);far.addColorStop(0,'#3a2344');far.addColorStop(0.16,'#7a3b45');far.addColorStop(0.3,'#241a3a');far.addColorStop(1,'#0f1226');g.fillStyle=far;g.fillRect(0,0,W,H);
    glow(W*0.2,y0*0.35,W*0.42,'#ffb45e',0.75);glow(W*0.86,y0*0.5,W*0.36,'#4f8fd6',0.75);
    for(let k=0;k<26;k++){const x=R()*W,y=R()*y0*1.25,q=5+R()*15,c=['#ffd08a','#ff9a6a','#fff0c8','#8fc8ff'][k%4];g.globalAlpha=0.1+R()*0.22;g.fillStyle=c;ell(g,x,y,q,q);g.fill();g.globalAlpha*=0.9;g.strokeStyle=c;g.lineWidth=1.2;g.stroke();}g.globalAlpha=1;
    // the table: a wooden edge and a linen cloth with three woven runners
    const quad=(a,b,ya,yb,ea=0,eb=0)=>{g.beginPath();g.moveTo(X(a,ya)-ea,ya);g.lineTo(X(b,ya)+ea,ya);g.lineTo(X(b,yb)+eb,yb);g.lineTo(X(a,yb)-eb,yb);g.closePath();};
    g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=40;g.fillStyle='#4a2412';quad(0,3,y0,y1,14,44);g.fill();g.shadowBlur=0;
    const wd=g.createLinearGradient(0,y0,0,y1);wd.addColorStop(0,'#6b361b');wd.addColorStop(0.6,'#b8703a');wd.addColorStop(1,'#7c4120');g.fillStyle=wd;quad(0,3,y0,y1,10,38);g.fill();
    for(let i=0;i<3;i++){
      const q=g.createLinearGradient(0,y0,0,y1);(i%2?['#2c6f86','#58b4bd','#3a8c9c']:['#245f78','#48a3b0','#2f7c8f']).forEach((c,k)=>q.addColorStop([0,0.62,1][k],c));g.fillStyle=q;quad(i,i+1,y0,y1);g.fill();
      g.save();quad(i,i+1,y0,y1);g.clip();   // weave
      g.lineWidth=1;for(let k=1;k<22;k++){g.strokeStyle=k%2?'rgba(255,255,255,.06)':'rgba(4,24,40,.07)';g.beginPath();g.moveTo(X(i+k/22,y0),y0);g.lineTo(X(i+k/22,y1),y1);g.stroke();}
      for(let y=y0,k=0;y<y1;k++){y+=2.2+4*(y-y0)/(y1-y0);g.strokeStyle=k%2?'rgba(255,255,255,.05)':'rgba(4,24,40,.07)';g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
      const e=g.createLinearGradient(X(i,G.line),0,X(i+1,G.line),0);e.addColorStop(0,'rgba(4,20,36,.32)');e.addColorStop(0.14,'rgba(4,20,36,0)');e.addColorStop(0.86,'rgba(4,20,36,0)');e.addColorStop(1,'rgba(4,20,36,.32)');g.fillStyle=e;g.fillRect(0,y0,W,H);g.restore();
    }
    for(let i=0;i<=3;i++){   // cream stitches between the runners
      for(let y=y0+4;y<y1;){const k=G.s(y),l=13*k;g.lineCap='round';g.strokeStyle='rgba(4,20,36,.4)';g.lineWidth=4*k;g.beginPath();g.moveTo(X(i,y)+1.5,y+2);g.lineTo(X(i,y+l)+1.5,y+l+2);g.stroke();g.strokeStyle='#fff0cf';g.lineWidth=3*k;g.beginPath();g.moveTo(X(i,y),y);g.lineTo(X(i,y+l),y+l);g.stroke();y+=l*1.8;}}
    // the lamp makes a pool of light, the corners stay dark
    g.save();g.globalCompositeOperation='soft-light';g.translate(W*0.46,G.line*0.86);g.scale(1,1.5);glow(0,0,W*0.75,'#fff2c4',0.95);g.restore();
    const vg=g.createRadialGradient(W/2,H*0.58,W*0.45,W/2,H*0.55,H*0.72);vg.addColorStop(0,'rgba(10,8,30,0)');vg.addColorStop(1,'rgba(10,8,30,.62)');g.fillStyle=vg;g.fillRect(0,0,W,H);
    // the bread box they come out of
    const bx=X(0,y0)-26,bw=X(3,y0)-X(0,y0)+52,bh=Math.min(54,y0*0.55),by=y0-bh+6;
    const d=g.createLinearGradient(0,y0-6,0,y0+58);d.addColorStop(0,'rgba(8,4,16,.85)');d.addColorStop(1,'rgba(8,4,16,0)');g.fillStyle=d;g.fillRect(bx,y0-6,bw,66);
    g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=18;g.shadowOffsetY=6;const bb=g.createLinearGradient(0,by,0,by+bh);bb.addColorStop(0,'#f2b56c');bb.addColorStop(0.3,'#c67b3b');bb.addColorStop(1,'#7a3f1d');g.fillStyle=bb;rr(g,bx,by,bw,bh,16);g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
    g.save();rr(g,bx,by,bw,bh,16);g.clip();g.lineWidth=1.3;for(let k=0;k<9;k++){g.strokeStyle=k%2?'rgba(70,25,8,.28)':'rgba(255,225,170,.25)';const y=by+4+k*bh/9;g.beginPath();g.moveTo(bx,y);g.bezierCurveTo(bx+bw*0.3,y+R()*7,bx+bw*0.6,y-R()*7,bx+bw,y+2);g.stroke();}g.fillStyle='rgba(255,245,220,.5)';rr(g,bx+14,by+3,bw-28,3,1.5);g.fill();g.restore();
    const hole=g.createLinearGradient(0,y0-bh*0.45,0,y0+4);hole.addColorStop(0,'#0a0410');hole.addColorStop(1,'#2a1420');g.fillStyle=hole;g.beginPath();g.moveTo(bx+22,y0+7);g.quadraticCurveTo(bx+22,y0-bh*0.5,bx+44,y0-bh*0.5);g.lineTo(bx+bw-44,y0-bh*0.5);g.quadraticCurveTo(bx+bw-22,y0-bh*0.5,bx+bw-22,y0+7);g.fill();g.strokeStyle='rgba(255,215,160,.45)';g.lineWidth=2;g.stroke();
    // three glazed plates on the beat line
    for(let i=0;i<3;i++){const x=G.x(i,G.line),r=G.lw*0.42,y=G.line,c=LANE[i];
      g.save();g.translate(x+4,y+r*0.2);g.scale(1,0.86);glow(0,0,r*1.32,'#04101e',0.75);g.restore();
      g.fillStyle=mix(c,'#1a1030',0.45);ell(g,x,y+4,r,r*0.86);g.fill();
      const m=g.createLinearGradient(x-r,y-r,x+r,y+r);m.addColorStop(0,mix(c,'#ffffff',0.6));m.addColorStop(0.4,c);m.addColorStop(1,mix(c,'#1a1030',0.22));g.fillStyle=m;ell(g,x,y,r,r*0.86);g.fill();
      const p=g.createRadialGradient(x-r*0.2,y-r*0.25,r*0.1,x,y,r*0.85);p.addColorStop(0,'#ffffff');p.addColorStop(0.7,'#f4f0ea');p.addColorStop(1,'#cfc8cc');g.fillStyle=p;ell(g,x,y,r*0.8,r*0.68);g.fill();
      g.strokeStyle='rgba(80,70,100,.22)';g.lineWidth=2.5;ell(g,x,y+1,r*0.57,r*0.47);g.stroke();g.strokeStyle='#fff';g.lineWidth=1.5;ell(g,x,y+2.5,r*0.57,r*0.47);g.stroke();
      g.strokeStyle='rgba(255,255,255,.9)';g.lineCap='round';g.lineWidth=r*0.07;g.beginPath();g.ellipse(x,y,r*0.9,r*0.77,0,3.5,4.35);g.stroke();}
  }
  root.RoachArt={LANE,bug,splat,slipper,icon,cake,scene,BUG,setRes(px){if(px!==res){res=px;cache.clear();}}};
  if(typeof module!=='undefined')module.exports=root.RoachArt;
})(typeof window!=='undefined'?window:globalThis);
