/* 星环防线 — how the end is shown. Everything slows down for the last shot: it leaves its owner's turret, crosses the sky and
   the boss goes up in a chain of explosions; then the planet's lights come on, city by city, and the stars are stamped on the sky.
   Lost: the boss comes down (or the shield bursts) and the lights go out. Also this game's prizes. results-kit.js does the pages. */
(root=>{
  'use strict';
  const K=root.ResultsKit,{clamp,mix,ease,back,ok,label}=K,W=1280,H=580,DISP='"Noto Sans SC",sans-serif',PR=1500,PY=452+PR;
  const LIST={
    fire:{ico:'💥',name:'火力王',v:p=>p.hits,min:5,say:n=>`打中 ${n} 发`},
    aim:{ico:'🎯',name:'神枪手',v:p=>p.shots>=10?Math.min(100,Math.round(p.hits/p.shots*100)):0,min:50,say:n=>`命中率 ${n}%`},
    smash:{ico:'☄️',name:'碎石王',v:p=>p.kills,min:3,say:n=>`亲手打爆 ${n} 个`},
    brain:{ico:'🔋',name:'弹药库',v:p=>p.right,min:3,say:n=>`答对 ${n} 题装弹`},
    first:{ico:'⚡',name:'一次就中',v:p=>p.firstOk,min:3,say:n=>`${n} 题第一次就答对`},
    never:{ico:'🛡️',name:'不放弃',v:p=>p.fixed,say:n=>`错了再来，订正 ${n} 题`}};
  const im=n=>K.pic(`./img/${n}.png`),BOSS={king:['b',300],rift:['boss-rift',460],mother:['boss-mother',420],eye:['boss-eye-open',330],snake:['boss-snake-head',270],whale:['boss-whale',440]};
  const star=(x,r)=>{x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*0.46:r;x.lineTo(Math.cos(a)*q,Math.sin(a)*q);}x.closePath();};
  const put=(x,n,px,py,w,rot=0,al=1)=>{const p=im(n);if(!ok(p)||al<=0)return;x.save();x.globalAlpha=al;x.translate(px,py);x.rotate(rot);x.drawImage(p,-w/2,-w*p.height/p.width/2,w,w*p.height/p.width);x.restore();};

  /* e: {outcome, stars, hull, bv, boss (its name), bossLeft, wave, finisher, crew:[{id,name,col}]} */
  const scene=e=>(at,sfx)=>{
    const win=e.outcome==='win',breach=e.outcome==='breach',lost=e.outcome==='lost',bits=K.bits(),n=e.crew.length,[bi,bw]=BOSS[e.bv]||BOSS.king,bx=640,by=208;
    const span=Math.min(1120,Math.max(260,n*74)),seat=e.crew.map((p,i)=>{const x=640+(n<2?0:(i/(n-1)-0.5)*span),a=(x-640)/PR;return {...p,x,y:PY-Math.cos(a)*PR,s:clamp(26/n+0.55,0.62,1.25)};});
    const fin=seat.find(p=>p.id===e.finisher)||(win?seat[0]:null);
    // the planet's cities: they light up (or go out) from the middle outwards
    const city=Array.from({length:230},(_,i)=>{const h=k=>Math.abs(Math.sin(i*k+k)*43758.5)%1,a=(h(12.9898)-0.5)*0.98,d=24+h(78.233)*146;return {x:640+Math.sin(a)*(PR-d),y:PY-Math.cos(a)*(PR-d),far:Math.abs(a)/0.49,r:1.6+(i*7%5)*0.7,big:i%9===0};});
    const HIT=win?4300:breach?2900:lost?1900:0,LIT=win?HIT+1500:HIT+500,ST=LIT+1500;let boomed=0,lastBoom=0;
    if(win){at(700,()=>sfx('beat'));at(1500,()=>sfx('beat'));at(1700,()=>sfx('laser'));for(const t of [2300,2900,3400,3800,4100])at(t,()=>sfx('beat'));at(HIT,()=>sfx('hit'));for(const t of [330,560,760])at(HIT+t,()=>sfx('boom'));at(HIT+950,()=>{sfx('big');sfx('blast');});at(LIT,()=>sfx('riftok'));for(let i=0;i<e.stars;i++)at(ST+i*520,()=>sfx(i===2?'king':'ring'));at(ST+e.stars*520,()=>sfx('win'));}
    else if(breach||lost){for(const t of [300,900,1400])at(t,()=>sfx('beat'));at(HIT,()=>{sfx('big');sfx('blast');});at(LIT+900,()=>sfx('lose'));}
    else at(500,()=>sfx('go'));
    const title=win?'基地守住了！':breach?e.bossLeft<=35?'差一点就赢了！':`${e.boss}撞上来了…`:lost?'基地被攻破了…':'这一局结束',sub=win?`${fin?`最后一击 · ${fin.name}`:`击碎${e.boss}`}`:breach?`${e.boss}还剩 ${e.bossLeft}%`:lost?`撑到第 ${e.wave||1} 波`:`基地还剩 ${e.hull}%`;
    return {len:win?ST+e.stars*520+700:HIT?LIT+1900:1500,draw(x,T,now,dt){
      const shot=win?clamp((T-1700)/(HIT-1700),0,1):0,frozen=win&&T>=HIT&&T<HIT+300,hitK=T-HIT,k3=shot*shot*(3-2*shot);
      // camera: follows the slow bullet, shakes when things blow up
      const zoom=win&&T<HIT+900?1+0.42*ease(clamp((T-1500)/700,0,1))*(1-ease((T-HIT-350)/500)):1,q=win&&fin?{x:mix(fin.x,bx,k3),y:mix(fin.y-30,by+60,k3)}:{x:640,y:290};
      const sh=HIT&&hitK>(win?300:0)&&hitK<1500?(1-hitK/1500)*9:0;x.save();x.translate(640+Math.sin(now/19)*sh,290+Math.cos(now/23)*sh);x.scale(zoom,zoom);x.translate(-mix(640,q.x,(zoom-1)/0.42*0.75),-mix(290,q.y,(zoom-1)/0.42*0.75));
      const g=x.createLinearGradient(0,-200,0,520);g.addColorStop(0,'#1a2468');g.addColorStop(0.55,'#3a3390');g.addColorStop(1,win&&T>LIT?'#2f7fb4':'#7a4aa8');x.fillStyle=g;x.fillRect(-900,-600,W+1800,H+1200);
      for(let i=0;i<150;i++){const px=(i*331)%2600-660,py=(i*197)%900-380;x.globalAlpha=0.35+0.6*Math.abs(Math.sin(now/900+i));x.fillStyle=i%7?'#fff':'#9ef0ff';x.beginPath();x.arc(px,py,i%11?1.3:2.4,0,7);x.fill();}x.globalAlpha=1;
      const nb=x.createRadialGradient(1020,90,10,1020,90,360);nb.addColorStop(0,'rgba(255,120,210,.32)');nb.addColorStop(1,'rgba(255,120,210,0)');x.fillStyle=nb;x.fillRect(500,-300,1100,800);
      // the boss
      const dead=win&&hitK>1000;if(e.outcome!=='stop'&&!dead&&!(lost&&hitK>0)){
        let px=bx+Math.sin(now/700)*8,py=by+Math.sin(now/900)*6,w=bw,al=1;if(breach){const f=clamp(T/HIT,0,1);py=mix(120,470,f*f);w=bw*(1+f*0.25);if(hitK>0)al=1-clamp(hitK/300,0,1);}
        if(win&&hitK>300)px+=Math.sin(now/14)*7;
        const r=x.createRadialGradient(px,py,w*0.1,px,py,w*0.75);r.addColorStop(0,'rgba(255,90,60,.5)');r.addColorStop(1,'rgba(255,90,60,0)');x.globalAlpha=al;x.fillStyle=r;x.fillRect(px-w,py-w,w*2,w*2);x.globalAlpha=1;put(x,bi,px,py,w,e.bv==='king'?Math.sin(now/1600)*0.1:0,al);
        if(win&&hitK>=0){x.strokeStyle='#fff';x.lineWidth=5;x.lineCap='round';const c=clamp(hitK/600,0,1);for(let i=0;i<7;i++){const a=i*0.9+0.4;x.beginPath();x.moveTo(px,py+w*0.12);for(let j=1;j<=3;j++)x.lineTo(px+Math.cos(a+(j%2?0.3:-0.2))*w*0.14*j*c,py+w*0.12+Math.sin(a+(j%2?0.3:-0.2))*w*0.12*j*c);x.stroke();}}
        if(win&&T<HIT){const bw2=250,y=by+w*0.5+14;x.fillStyle='rgba(10,14,60,.75)';x.beginPath();x.roundRect(bx-bw2/2,y-7,bw2,14,7);x.fill();x.fillStyle='#ff4d6d';x.beginPath();x.roundRect(bx-bw2/2+2,y-5,14+3*Math.sin(now/90),10,5);x.fill();}}
      // the planet
      const life=win?ease((T-LIT)/1300):breach||lost?1-ease((T-HIT)/900):0.8,air=x.createRadialGradient(640,PY,PR-10,640,PY,PR+70);air.addColorStop(0,win&&life>0?`rgba(90,255,214,${0.25+life*0.5})`:'rgba(90,200,255,.45)');air.addColorStop(1,'rgba(90,200,255,0)');x.fillStyle=air;x.beginPath();x.arc(640,PY,PR+70,0,7);x.fill();
      const pl=x.createLinearGradient(0,440,0,640);pl.addColorStop(0,win?`rgb(${mix(38,28,life)|0},${mix(66,150,life)|0},${mix(140,170,life)|0})`:life<0.5?'#3a2350':'#2a4a98');pl.addColorStop(1,'#141c58');x.fillStyle=pl;x.beginPath();x.arc(640,PY,PR,0,7);x.fill();
      x.fillStyle=win?`rgba(70,214,150,${0.15+life*0.45})`:'rgba(90,120,210,.35)';for(const [a,b,rx,ry] of [[330,540,150,22],[620,500,90,12],[900,552,190,26],[1130,520,70,12],[130,585,100,18]]){x.beginPath();x.ellipse(a,b,rx,ry,(a-640)/PR,0,7);x.fill();}
      for(const c of city){const on=win?clamp((T-LIT)/1300*1.6-c.far*0.9,0,1):breach||lost?clamp(1-((T-HIT)/900*1.6-c.far*0.8),0,1):0.8;if(on<=0)continue;x.globalAlpha=on*(0.7+0.3*Math.sin(now/300+c.x));x.fillStyle=c.big?'#fff':win?'#ffe27a':'#ffd08a';if(c.big&&win){x.shadowColor='#ffe27a';x.shadowBlur=10;}x.beginPath();x.arc(c.x,c.y,c.r*(c.big?1.5:1),0,7);x.fill();x.shadowBlur=0;}x.globalAlpha=1;
      if((breach||lost)&&hitK>900){const a=0.12+0.1*Math.sin(now/260);x.fillStyle=`rgba(255,40,80,${a})`;x.beginPath();x.arc(640,PY,PR,0,7);x.fill();}
      // the star ring and its crew
      const broke=(breach||lost)&&hitK>0;x.save();x.globalAlpha=broke?0.35:1;x.shadowColor=broke?'#ff4d6d':'#2ee6ff';x.shadowBlur=18;x.strokeStyle=broke?'#ff6b8b':'#bdf7ff';x.lineWidth=5;if(broke)x.setLineDash([60,26,18,30]);x.beginPath();x.arc(640,PY,PR+9,-Math.PI/2-0.5,-Math.PI/2+0.5);x.stroke();x.restore();
      if(win&&T>LIT){const k=(T-LIT)/900;if(k<1){x.strokeStyle=`rgba(140,255,230,${1-k})`;x.lineWidth=16;x.beginPath();x.arc(640,PY,PR+20+k*420,-Math.PI/2-0.5,-Math.PI/2+0.5);x.stroke();}}
      const hot=p=>win&&fin===p;for(const p of seat){const ang=win&&T<HIT?Math.atan2(by-p.y,bx-p.x):broke?-Math.PI/2+0.9*(p.x<640?-1:1):-Math.PI/2+Math.sin(now/900+p.x)*0.5,hop=win&&T>ST?Math.abs(Math.sin(now/230+p.x))*7:0,fired=hot(p)&&T>1700&&T<1860?1-(T-1700)/160:0;
        if(hot(p)){const r=x.createRadialGradient(p.x,p.y,4,p.x,p.y,70);r.addColorStop(0,p.col+'aa');r.addColorStop(1,p.col+'00');x.fillStyle=r;x.fillRect(p.x-70,p.y-70,140,140);}
        x.save();if(broke)x.globalAlpha=0.55;root.RescueStage.turretAt(x,p.x,p.y-12-hop,p.col,ang,now,p.s*(hot(p)?1.25:1),fired);x.restore();
        if(n<=14||hot(p))label(x,p.name,p.x,p.y+(hot(p)?62:38),hot(p)?21:15,{fill:hot(p)?'#fff':'#e4ecff',edge:hot(p)?p.col:'#141c58',line:hot(p)?6:4,max:hot(p)?260:Math.max(70,span/n*0.96),font:DISP});}
      // fireworks from everybody's turrets
      if(win&&T>ST&&now-lastBoom>330){lastBoom=now;const p=seat[Math.floor(Math.random()*n)];bits.burst(p.x+Math.random()*120-60,90+Math.random()*190,22,190,[p.col,'#fff'],{r:3,g:120,T:1.1});}
      // the slow bullet
      if(win&&fin&&T>1700&&T<HIT){const a=Math.atan2(by+60-(fin.y-30),bx-fin.x);x.save();x.translate(q.x,q.y);x.rotate(a);const tr=x.createLinearGradient(-240*Math.min(1,shot*4),0,0,0);tr.addColorStop(0,fin.col+'00');tr.addColorStop(1,fin.col);x.fillStyle=tr;x.beginPath();x.moveTo(-240*Math.min(1,shot*4),0);x.lineTo(0,-10);x.lineTo(0,10);x.fill();x.shadowColor=fin.col;x.shadowBlur=26;x.fillStyle='#fff';x.beginPath();x.ellipse(0,0,20,9,0,0,7);x.fill();x.restore();
        for(let i=0;i<3;i++){const z=(now/900+i/3)%1;x.strokeStyle=`rgba(255,255,255,${(1-z)*0.5})`;x.lineWidth=2;x.beginPath();x.ellipse(q.x-Math.cos(a)*z*90,q.y-Math.sin(a)*z*90,6+z*16,14+z*26,a,0,7);x.stroke();}}
      // explosions
      if(win&&hitK>0){for(const [t,ox,oy,s] of [[330,-90,-30,190],[560,80,40,210],[760,-20,-70,230]]){const k=(hitK-t)/650;if(k>0&&k<1)put(x,'fx-boom',bx+ox,by+oy,s*(0.4+ease(k)*0.8),ox,1-k*k);}
        const k=(hitK-950)/1200;if(k>0&&k<1){put(x,'fx-big',bx,by,760*(0.3+ease(k)*0.9),0.4,1-k*k);put(x,'fx-nova',bx,by,900*(0.2+ease(k)),k,0.8*(1-k));}
        if(hitK>950&&!boomed){boomed=1;bits.burst(bx,by,150,760,['#ffd23f','#ff8a3d','#fff','#ff4d6d','#8b6cff'],{r:6,g:180,T:2.2});}
        const fl=hitK<300?0.55*(1-hitK/300):hitK>950&&hitK<1400?0.6*(1-(hitK-950)/450):0;if(fl>0){x.fillStyle=`rgba(255,255,255,${fl})`;x.fillRect(-900,-600,W+1800,H+1200);}}
      if((breach||lost)&&hitK>0){const k=hitK/1100;if(k<1){put(x,'fx-big',640,430,980*(0.3+ease(k)*0.8),0,1-k*k);x.fillStyle=`rgba(255,240,230,${0.6*(1-k/0.4)})`;if(k<0.4)x.fillRect(-900,-600,W+1800,H+1200);}if(!boomed){boomed=1;bits.burst(640,440,120,640,['#ff4d6d','#ff8a3d','#ffd23f','#2ee6ff'],{r:5,g:260,T:2});}}
      bits.draw(x,dt);x.restore();
      if(win&&T<HIT){const a=clamp(Math.min(T/300,(HIT-T)/250),0,1);x.globalAlpha=a;x.fillStyle='rgba(8,10,40,.75)';x.fillRect(-900,-600,W+1800,662);x.fillRect(-900,H-30,W+1800,600);label(x,'最 后 一 击',640,44,36,{fill:'#fff',edge:'#ff4d6d',line:9,font:DISP,w:900});x.globalAlpha=1;}
      if(frozen){x.strokeStyle='#fff';x.lineWidth=4;for(let i=0;i<18;i++){const a=i*0.35;x.beginPath();x.moveTo(640+Math.cos(a)*170,250+Math.sin(a)*120);x.lineTo(640+Math.cos(a)*(300+i%3*90),250+Math.sin(a)*(210+i%3*70));x.stroke();}}
      // the verdict: a display panel, and the stars stamped on it one by one
      const P0=win?LIT+500:HIT?LIT+700:200,z=back((T-P0)/420);if(T>P0){
        x.save();x.translate(640,win?100:170);x.scale(Math.min(z,1.1),clamp((T-P0)/160,0,1));const c=win?'#2ee6ff':HIT?'#ff6b8b':'#9aa6e6';x.shadowColor=c;x.shadowBlur=26;x.fillStyle='rgba(24,32,110,.88)';x.beginPath();x.moveTo(-300,-62);x.lineTo(270,-62);x.lineTo(300,-32);x.lineTo(300,62);x.lineTo(-270,62);x.lineTo(-300,32);x.closePath();x.fill();x.lineWidth=4;x.strokeStyle=c;x.stroke();x.shadowBlur=0;
        label(x,title,0,6,56,{fill:'#fff',edge:win?'#0c6fa8':HIT?'#8a1236':'#333d8a',line:10,font:DISP,w:900,max:560});label(x,sub,0,45,24,{fill:'#ffe27a',edge:'#141c58',line:5,font:DISP,max:540});x.restore();}
      if(win)for(let i=0;i<3;i++){const t=T-ST-i*520,on=i<e.stars,px=640+(i-1)*170,py=i===1?268:286,r=i===1?74:62;if(T<LIT+700)break;x.save();x.translate(px,py);
        x.save();star(x,r);x.fillStyle='rgba(20,28,96,.6)';x.fill();x.lineWidth=5;x.strokeStyle='rgba(190,230,255,.55)';x.stroke();x.restore();
        if(on&&t>-160){const d=t<0?mix(3.4,1,(t+160)/160):1+0.12*Math.max(0,1-t/200),a=clamp((t+160)/120,0,1);x.globalAlpha=a;x.rotate(t<0?t/400:Math.sin(now/800+i)*0.04);x.scale(d,d);const sg=x.createLinearGradient(0,-r,0,r);sg.addColorStop(0,'#fff6c2');sg.addColorStop(0.5,'#ffd23f');sg.addColorStop(1,'#ff9a1f');x.shadowColor='#ffd23f';x.shadowBlur=30;star(x,r);x.fillStyle=sg;x.fill();x.shadowBlur=0;x.lineWidth=6;x.lineJoin='round';x.strokeStyle='#fff';x.stroke();
          if(t>0&&t<450){x.globalAlpha=1-t/450;x.strokeStyle='#fff';x.lineWidth=8;x.beginPath();x.arc(0,0,r+t*0.25,0,7);x.stroke();}}x.restore();}
    }};
  };
  root.RescueResults={LIST,scene};
})(globalThis);
