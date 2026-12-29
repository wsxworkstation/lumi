/* 地板是岩浆 — the results as a show on the big screen (host.js draws the words round it).
   抢分: everybody stands on a stone in the lava; the stones sink from the last place up, the two best wait for the drums,
   and the winner's stone rises. Whoever's stone sinks hops to the rocks at the side and watches: nobody is burned here.
   闯关: the whole class climbs the volcano, a ledge for every difficulty; at the top it erupts and the class flag goes up,
   otherwise the next ledge breaks and the flag marks how far they came.
   window.LavaResults.show(end, {ledges, flag, sfx, onReveal, onDone}) → {draw(ctx,cw,ch,dpr,now), skip(), done, len} */
(()=>{
  'use strict';
  const root=window,G=root.LavaGame,W=1280,H=580,{clamp}=G;
  const FONT='"Noto Sans SC",system-ui,sans-serif',DISP='"Bungee","Noto Sans SC",sans-serif';
  const pic=f=>{const i=new Image();i.src=`./img/${f}`;return i;},ok=i=>i.complete&&i.naturalWidth>0;
  let BG,STONE,AN;
  const load=()=>{if(BG)return;BG=pic('bg.webp');STONE=pic('stone.png');AN=Array.from({length:G.C.ANIMALS},(_,i)=>pic(`animal-${i}.webp`));};
  const ease=k=>1-(1-k)**3,back=k=>{const c=1.7;return 1+(c+1)*(k-1)**3+c*(k-1)**2;},mix=(a,b,k)=>a+(b-a)*k;
  const TIER={Easy:'#1f9d55',Medium:'#c77700',Hard:'#d92f46',Inferno:'#8a24e0'};

  function animal(x,p,px,py,z,pose,now,name){
    const col=G.C.COLORS[p.col]||'#fff',im=AN[p.av||0];
    x.fillStyle='rgba(0,0,0,.35)';x.strokeStyle=col;x.lineWidth=z*0.055;x.beginPath();x.ellipse(px,py,z*0.36,z*0.14,0,0,7);x.fill();x.stroke();
    if(ok(im))x.drawImage(im,pose*128,0,128,128,px-z/2,py-z*0.945,z,z);
    else{x.fillStyle=col;x.beginPath();x.arc(px,py-z*0.42,z*0.38,0,7);x.fill();}
    if(name){x.font=`900 ${Math.max(13,Math.min(17,z*0.2))}px ${FONT}`;x.textAlign='center';x.lineJoin='round';x.lineWidth=4;x.strokeStyle='#260c06';const t=name.length>12?name.slice(0,11)+'…':name;x.strokeText(t,px,py+z*0.3);x.fillStyle='#fff';x.fillText(t,px,py+z*0.3);}
  }
  function slab(x,a,b,w,h,r=12){   // a stone cut to size: the picture's corners stay as they are
    if(!ok(STONE)){x.fillStyle='#7a6d69';x.beginPath();x.roundRect(a,b,w,h,r);x.fill();return;}
    const c=30,X=[0,c,128-c,128],Y=X,d=Math.min(r,w/2,h/2),P=[a,a+d,a+w-d,a+w],Q=[b,b+d,b+h-d,b+h];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)x.drawImage(STONE,X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j],P[i],Q[j],P[i+1]-P[i]+0.5,Q[j+1]-Q[j]+0.5);
  }
  function lavaSea(x,y,now,h=H){
    const g=x.createLinearGradient(0,y,0,h+40);g.addColorStop(0,'#ffcf3f');g.addColorStop(0.12,'#ff7a12');g.addColorStop(1,'#d41f00');x.fillStyle=g;
    x.beginPath();x.moveTo(-700,h+400);for(let i=-700;i<=W+700;i+=20)x.lineTo(i,y+Math.sin(i/70+now/600)*6+Math.sin(i/31-now/430)*3);x.lineTo(W+700,h+400);x.fill();
  }
  /* sparks: thrown up, they fall back; the only things here that are not worked out from the time */
  function sparks(){const l=[];return {burst(px,py,n,v,cols){for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-0.5)*1.5,s=v*(0.4+Math.random()*0.8);l.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:2+Math.random()*5,c:cols[i%cols.length],t:0,T:1.1+Math.random()*1.3});}if(l.length>420)l.splice(0,l.length-420);},
    draw(x,dt){for(let i=l.length;i--;){const s=l[i];s.t+=dt;if(s.t>s.T){l.splice(i,1);continue;}s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=520*dt;x.globalAlpha=Math.min(1,(s.T-s.t)*2);x.fillStyle=s.c;x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fill();}x.globalAlpha=1;}};}
  const HOT=['#ffe066','#ff9a3d','#ff5a1f','#fff3b0'],PARTY=['#ffe066','#33e0c0','#ff5c7a','#5ee7ff','#ffffff'];

  /* ── 抢分: the stones sink ── */
  function sink(e,o,at){
    const ps=e.players,n=ps.length,LX=452,LY=78,LW=744,LH=406,sp=sparks();
    const cols=n<=3?n:n<=8?Math.ceil(n/2):n<=18?6:8,rows=Math.ceil(n/cols),cw=LW/cols,ch=LH/rows,z=Math.min(120,cw-8,ch-6);
    const R=G.rng(7+n*13+Math.round(e.len||0)),spots=ps.map((_,i)=>i);for(let i=n;i>1;){const j=Math.floor(R()*i--);[spots[i],spots[j]]=[spots[j],spots[i]];}
    const inRow=r=>r<rows-1?cols:n-cols*(rows-1);
    const who=ps.map((p,i)=>{const s=spots[i],r=Math.floor(s/cols),c=s%cols;return {p,i,x:LX+LW/2+(c-(inRow(r)-1)/2)*cw,y:LY+(r+0.5)*ch,out:1e9};});
    const zero=!ps.some(p=>p.score>0),win=zero?[]:who.filter(w=>w.p.rank===1),lose=who.filter(w=>!win.includes(w)).reverse();   // the last place first
    let t=1500;const top=lose.slice(Math.max(0,lose.length-Math.max(0,5-win.length))),many=lose.slice(0,lose.length-top.length),parts=Math.min(4,Math.ceil(many.length/2));
    if(!zero){
      for(let k=0;k<parts;k++){const l=many.slice(Math.round(many.length*k/parts),Math.round(many.length*(k+1)/parts));l.forEach((w,i)=>w.out=t+i*70);at(t,()=>o.sfx('sink'));t+=1050;}
      if(parts)t+=300;
    }
    const few=t;   // from here on only the best five are left: a big class gets its names now, not before (it would tell)
    let drum=0,last=null;
    if(!zero)top.forEach((w,i)=>{
      if(i===top.length-1&&n>1){drum=t;last=w;at(t,()=>o.sfx('drum'));t+=2600;}
      w.out=t;at(t,()=>o.sfx('sink'));at(t+350,()=>o.onReveal(w.p));t+=i===top.length-1?1100:1350;});
    // rocks to stand on once out: along the foot of the lake first, then the sides
    lose.forEach((w,i)=>{const per=22,row=Math.floor(i/per),k=i%per;w.sx=LX+16+k*(LW-32)/(per-1);w.sy=row?LY-14:LY+LH+46+(k%2)*16;});
    const rise=t;if(win.length)at(t,()=>{o.sfx('win');win.forEach(w=>o.onReveal(w.p));for(const w of win)sp.burst(w.x,w.y,60,430,PARTY);});
    const wz=Math.min(190,520/Math.max(1,win.length));win.forEach((w,i)=>{w.wx=LX+LW/2+(i-(win.length-1)/2)*wz*1.1;w.wy=LY+LH*0.56;});
    let pop=0;
    return {len:win.length?t+900:zero?600:t,draw(x,T,now,dt){
      x.fillStyle='#160503';x.fillRect(-700,-300,W+1400,H+700);
      const k=LW/1130;if(ok(BG))x.drawImage(BG,LX-335*k,LY-196*k,1800*k,1012*k);
      x.save();x.beginPath();x.rect(LX,LY,LW,LH);x.clip();x.fillStyle='#f04a06';x.fillRect(LX,LY,LW,LH);
      for(let i=0;i<26;i++){const a=(i*97.3)%LW,b=(i*61.7)%LH,q=0.5+0.5*Math.sin(now/900+i*1.7),r=26+i%5*13,g=x.createRadialGradient(LX+a,LY+b,0,LX+a,LY+b,r);g.addColorStop(0,`rgba(255,215,80,${0.25+0.5*q})`);g.addColorStop(1,'rgba(255,140,20,0)');x.fillStyle=g;x.fillRect(LX+a-r,LY+b-r,r*2,r*2);}
      x.restore();
      const dim=drum?clamp((T-drum)/400,0,1)*(T>=rise?1-clamp((T-rise)/500,0,1)*0.4:1):0;
      const list=who.slice().sort((a,b)=>a.y-b.y),bright=w=>w===last||win.includes(w);
      const one=w=>{
        const gone=T-w.out,isWin=win.includes(w),up=isWin&&T>=rise?ease(clamp((T-rise)/800,0,1)):0;
        let px=w.x+up*((w.wx||0)-w.x),py=w.y+up*((w.wy||0)-w.y),s=mix(z,isWin?Math.max(z,wz):z,up),shake=gone>-650&&gone<0||drum&&T>drum&&T<(last?.out||0)&&bright(w)?Math.sin(now/24+w.i)*2.5:0;
        const down=clamp(gone/700,0,1);
        if(down<1){x.save();x.globalAlpha=1-down*0.9;x.translate(px+shake,py+down*16);x.scale(1-down*0.35,1-down*0.35);
          if(up){x.shadowColor='#ffd23f';x.shadowBlur=40;}
          slab(x,-s*0.5,-s*0.4,s,s*0.8,s*0.2);x.restore();}
        if(gone>=0&&down<1){x.strokeStyle=`rgba(255,240,170,${1-down})`;x.lineWidth=4;x.beginPath();x.ellipse(px,py,s*(0.4+down*0.5),s*(0.25+down*0.3),0,0,7);x.stroke();}
        if(gone<0||isWin)animal(x,w.p,px+shake,py+s*0.2-(isWin&&T>rise+800?Math.abs(Math.sin(now/230+w.i))*20:0),s*0.82,isWin&&T>rise?2:shake?3:0,now,n<=18||T>=few?w.p.name:'');
        if(isWin&&up>0.9){const bob=Math.abs(Math.sin(now/230+w.i))*20;x.font=`${s*0.34}px ${FONT}`;x.textAlign='center';x.fillText('👑',px,py-s*0.52-bob);}
      };
      list.filter(w=>!(dim&&bright(w))).forEach(one);
      const side=w=>{const j=clamp((T-w.out)/750,0,1);if(T<w.out)return;const px=mix(w.x,w.sx,ease(j)),py=mix(w.y,w.sy,ease(j))-Math.sin(j*Math.PI)*90,sz=mix(z*0.82,46,j);
        animal(x,w.p,px,py-(j>=1&&T>=rise?Math.abs(Math.sin(now/260+w.i))*8:0),sz,j<1?1:T>=rise&&T<rise+6000?2:0,now,'');};
      if(dim){x.fillStyle=`rgba(20,2,0,${dim*0.62})`;x.fillRect(-700,-300,W+1400,H+700);}
      lose.slice().sort((a,b)=>a.sy-b.sy).forEach(side);
      if(dim){for(const w of list.filter(bright)){if(T>w.out+700)continue;const px=win.includes(w)&&T>=rise?mix(w.x,w.wx,ease(clamp((T-rise)/800,0,1))):w.x,py=win.includes(w)&&T>=rise?mix(w.y,w.wy,ease(clamp((T-rise)/800,0,1))):w.y,g=x.createRadialGradient(px,py,10,px,py,z*1.7);g.addColorStop(0,'rgba(255,236,170,.6)');g.addColorStop(1,'rgba(255,200,90,0)');x.fillStyle=g;x.fillRect(px-z*1.7,py-z*1.7,z*3.4,z*3.4);}
        list.filter(bright).forEach(one);}
      if(win.length&&T>rise&&T<rise+5000&&now-pop>520){pop=now;sp.burst(LX+80+Math.random()*(LW-160),LY+120+Math.random()*120,26,300,PARTY);}
      sp.draw(x,dt);
    }};
  }

  /* ── 闯关: the climb. o.ledges: [{name, stars (0–3), won}] from the bottom up ── */
  function climb(e,o,at){
    const L=o.ledges,n=L.length,CX=790,sp=sparks(),N=e.players.length;
    let top=0;L.forEach((l,i)=>{if(l.won)top=i+1;});
    const all=top===n,led=i=>{const k=i/n;return {x:CX+(i?(i%2?-46:46):0),y:mix(492,204,k),w:mix(620,360,k)};};   // 0: the foot of the mountain
    const spot=(i,j)=>{const l=led(i),per=Math.max(4,Math.floor((l.w-70)/34)),r=Math.floor(j/per),c=j%per,m=Math.min(per,N-r*per);return {x:l.x+(c-(m-1)/2)*34+(r%2)*10,y:l.y-r*17+4};};
    const hops=[];let t=1300;
    for(let i=1;i<=top;i++){const quick=!L[i-1].won;hops.push({t,i});at(t,()=>o.sfx('hop'));t+=(quick?500:1050)+N*14;
      if(L[i-1].won){for(let s=0;s<L[i-1].stars;s++){const q=t+s*230;at(q,()=>o.sfx('step'));}L[i-1].at=t;t+=L[i-1].stars*230+450;}}
    let crack=0,boom=0;const land=t;
    if(all){at(t,()=>o.sfx('drum'));t+=1900;boom=t;at(t,()=>{o.sfx('erupt');});t+=500;at(t,()=>o.sfx('win'));}
    else{crack=t+500;at(crack,()=>o.sfx('crumble'));t+=1500;at(t,()=>o.sfx(top?'win':'over'));}
    const flagAt=t;let pop=0;
    const base=G.rng(99),stars=Array.from({length:60},()=>[base()*1700-200,base()*330-60,0.6+base()*1.5]),dents=Array.from({length:46},()=>[base(),base(),base()]);
    return {len:t+1300,draw(x,T,now,dt){
      const hot=boom?clamp((T-boom)/300,0,1):0,g=x.createLinearGradient(0,-60,0,H);
      g.addColorStop(0,hot?'#5a1420':'#1f0f2e');g.addColorStop(0.6,'#6a1f1c');g.addColorStop(1,'#b8400f');x.fillStyle=g;x.fillRect(-700,-300,W+1400,H+700);
      for(const [a,b,r] of stars){x.fillStyle=`rgba(255,230,190,${0.35+0.35*Math.sin(now/700+a)})`;x.fillRect(a,b,r,r);}
      const quake=drumming(T)?Math.sin(now/22)*2.5:boom&&T<boom+900?Math.sin(now/18)*7*(1-(T-boom)/900):0;x.save();x.translate(quake,quake*0.6);
      // the glow and the fire behind the crater
      const cy=128,gl=x.createRadialGradient(CX,cy,8,CX,cy,300);gl.addColorStop(0,`rgba(255,190,70,${0.55+0.4*hot+0.08*Math.sin(now/200)})`);gl.addColorStop(1,'rgba(255,90,20,0)');x.fillStyle=gl;x.fillRect(CX-320,-200,640,640);
      if(hot){const h=(104+Math.sin(now/90)*12)*Math.min(1,(T-boom)/350)*(T<boom+5200?1:0.35);for(const [w,c] of [[70,'#ff4d10'],[46,'#ff9a2e'],[22,'#fff0a0']]){x.fillStyle=c;x.beginPath();x.moveTo(CX-w,cy+30);x.quadraticCurveTo(CX-w*0.5,cy-h*0.6,CX-w*0.9+Math.sin(now/120)*8,cy-h);x.quadraticCurveTo(CX,cy-h*1.25,CX+w*0.9+Math.sin(now/140)*8,cy-h);x.quadraticCurveTo(CX+w*0.5,cy-h*0.6,CX+w,cy+30);x.fill();}
        if(now-pop>150&&T<boom+5200){pop=now;sp.burst(CX,cy-h*0.8,9,520,T%900<450?HOT:PARTY);}}
      // the mountain
      const m=x.createLinearGradient(CX-420,0,CX+420,0);m.addColorStop(0,'#2a1013');m.addColorStop(0.45,'#5a2a22');m.addColorStop(1,'#260d10');x.fillStyle=m;
      x.beginPath();x.moveTo(CX-620,H+60);x.lineTo(CX-430,440);x.lineTo(CX-330,350);x.lineTo(CX-240,235);x.lineTo(CX-120,cy+4);x.quadraticCurveTo(CX,cy+36,CX+120,cy+4);x.lineTo(CX+250,240);x.lineTo(CX+330,340);x.lineTo(CX+450,450);x.lineTo(CX+640,H+60);x.fill();
      for(const [a,b,c] of dents){const yy=170+b*380,w=(yy-60)*0.9;x.fillStyle=`rgba(${c>0.5?'255,150,100':'0,0,0'},${0.05+c*0.05})`;x.beginPath();x.ellipse(CX+(a-0.5)*2*w*0.75,yy,16+c*34,8+c*12,a,0,7);x.fill();}
      x.strokeStyle='#ff7a1f';x.lineCap='round';x.shadowColor='#ff5a10';x.shadowBlur=12;   // lava running down
      for(const [a,b,w] of [[-86,-1,7],[30,1,9],[94,1,6]]){x.lineWidth=w*(1+hot);x.beginPath();x.moveTo(CX+a*0.7,cy+18);let q=CX+a;for(let i=1;i<8;i++){q+=b*(10+i*7)+Math.sin(i*2.3+a)*14;x.lineTo(q,cy+i*58);}x.globalAlpha=0.75+0.2*Math.sin(now/300+a);x.stroke();}
      x.globalAlpha=1;x.shadowBlur=0;
      // the ledges and their signs
      for(let i=n;i>=0;i--){const l=led(i),broken=crack&&i===top+1&&T>=crack,k=broken?(T-crack)/1000:0,wob=crack&&i===top+1&&T>crack-500&&!broken?Math.sin(now/20)*3:0;
        if(broken){if(k<1.3)for(let j=0;j<6;j++){x.save();x.globalAlpha=Math.max(0,1-k/1.3);x.translate(l.x-l.w/2+(j+0.5)*l.w/6,l.y+12+k*k*420+j%3*14*k);x.rotate((j%2?1:-1)*k*(0.5+j*0.12));slab(x,-l.w/12,-15,l.w/6-3,30,9);x.restore();}}
        else{x.fillStyle='rgba(20,4,2,.45)';x.beginPath();x.ellipse(l.x,l.y+34,l.w*0.5,13,0,0,7);x.fill();slab(x,l.x-l.w/2+wob,l.y-18,l.w,50,16);
          const reached=i&&i<=top&&T>=(L[i-1].at||hops[i-1]?.t||0);x.strokeStyle=reached?'#ffd23f':'rgba(255,110,30,.55)';x.lineWidth=3;x.beginPath();x.moveTo(l.x-l.w/2+18,l.y+30);x.lineTo(l.x+l.w/2-18,l.y+30);x.stroke();}
        if(!i)continue;
        const s=L[i-1],on=s.won&&T>=(s.at||0),sx=l.x+(i%2?1:-1)*(l.w/2+74),sy=l.y-24;
        x.save();x.globalAlpha=on?1:0.72;slab(x,sx-66,sy-26,132,68,14);x.globalAlpha=1;
        const c=TIER[s.name]||'#c2571b';x.fillStyle=c;x.beginPath();x.roundRect(sx-54,sy-18,108,25,12);x.fill();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
        let f=15;x.font=`900 ${f}px ${TIER[s.name]?DISP:FONT}`;while(f>10&&x.measureText(s.name).width>100)x.font=`900 ${--f}px ${FONT}`;x.fillText(s.name,sx,sy-5);
        for(let j=0;j<3;j++){const lit=on&&j<s.stars,a=lit?clamp((T-s.at-j*230)/260,0,1):0;x.font=`900 22px ${FONT}`;x.fillStyle='rgba(40,16,10,.45)';x.fillText('★',sx+(j-1)*27,sy+23);
          if(a>0){x.save();x.translate(sx+(j-1)*27,sy+23);x.scale(back(a)*1.12,back(a)*1.12);x.lineWidth=4;x.strokeStyle='#7a3a00';x.strokeText('★',0,0);x.fillStyle='#ffd23f';x.fillText('★',0,0);x.restore();}}
        x.textBaseline='alphabetic';x.restore();}
      // the class flag
      if(T>=flagAt){const l=led(top),u=back(clamp((T-flagAt)/500,0,1)),side=top%2?1:-1,fx=l.x+side*(l.w/2-30),h=104*u;x.strokeStyle='#e9d8c8';x.lineWidth=6;x.beginPath();x.moveTo(fx,l.y);x.lineTo(fx,l.y-h);x.stroke();
        x.font=`900 19px ${FONT}`;const fw=Math.min(190,x.measureText(o.flag).width+34);x.fillStyle='#e0284f';x.beginPath();x.moveTo(fx,l.y-h);for(let q=0;q<=10;q++)x.lineTo(fx-side*fw*q/10,l.y-h+Math.sin(now/170-q*0.6)*4*(q/10));for(let q=10;q>=0;q--)x.lineTo(fx-side*fw*q/10,l.y-h+42+Math.sin(now/170-q*0.6)*4*(q/10));x.fill();
        x.fillStyle='#fff';x.textAlign='center';x.fillText(o.flag,fx-side*fw/2,l.y-h+28+Math.sin(now/170-3)*2,fw-14);}
      // everybody
      const cur=hops.filter(h=>T>=h.t).pop(),party=T>=flagAt&&top>0,sad=crack&&T>crack&&T<crack+1500;
      const list=e.players.map((p,j)=>{let a=spot(cur?cur.i-1:0,j),b=cur?spot(cur.i,j):a,k=cur?clamp((T-cur.t-j*14)/620,0,1):1,up=0,pose=0;
        if(k<1&&k>0){up=Math.sin(k*Math.PI)*70;pose=k<0.5?1:2;}else if(party){up=Math.abs(Math.sin(now/240+j*0.9))*14;pose=2;}else if(sad)pose=3;
        return {p,x:mix(a.x,b.x,ease(k)),y:mix(a.y,b.y,k),up,pose};}).sort((a,b)=>a.y-b.y);
      const az=N<=6?82:N<=14?66:54;for(const q of list)animal(x,q.p,q.x,q.y-q.up,az,q.pose,now,'');
      x.restore();lavaSea(x,548,now);sp.draw(x,dt);
    }};
    function drumming(T){return boom&&T>=land&&T<boom;}
  }

  function show(e,o){
    load();let t0=0,last=0,i=0,live=true;const ev=[],sound=o.sfx;o={...o,sfx:n=>live&&sound(n)};const at=(t,fn)=>ev.push([t,fn]);
    const S=(e.mode==='level'?climb:sink)(e,o,at);ev.sort((a,b)=>a[0]-b[0]);
    const me={len:S.len,done:false,
      skip(){if(me.done)return;live=false;while(i<ev.length)ev[i++][1]();me.done=true;t0=-1e9;o.onDone();},
      draw(ctx,cw,ch,dpr,now,top=0,foot=0){
        if(!t0)t0=now;const T=t0<0?S.len+(now%1e7):now-t0,dt=Math.min(0.05,(now-(last||now))/1000);last=now;
        while(live&&i<ev.length&&ev[i][0]<=T)ev[i++][1]();
        const ah=ch-top-foot,k=Math.min(cw/W,ah/H);ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#160503';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
        ctx.setTransform(k*dpr,0,0,k*dpr,(cw-W*k)/2*dpr,(top+(ah-H*k)/2)*dpr);S.draw(ctx,T,now,dt);
        if(!me.done&&T>=S.len){me.done=true;o.onDone();}
      }};
    return me;
  }
  root.LavaResults={show,load,W,H};
})();
