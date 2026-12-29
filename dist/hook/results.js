/* 勾题大作战 — how the end is shown. A big beam by the lake with one basket for each team: the fish they caught jump out of the
   water into their basket, all at the same pace; a basket sinks as it fills, one team runs out first, and the heavier basket
   goes down with a splash while the king fish leaps. Also this game's prizes. results-kit.js does the pages. */
(root=>{
  'use strict';
  const K=root.ResultsKit,{clamp,mix,ease,back,ok,label}=K,W=1280,H=580,WOOD='#c98d4f';
  const LIST={
    fish:{ico:'🎣',name:'钓鱼王',v:p=>p.pts,min:2,say:n=>`帮队伍拿了 ${n} 分`},
    brain:{ico:'🧠',name:'答题王',v:p=>p.right,min:3,say:n=>`答对 ${n} 题`},
    streak:{ico:'🔥',name:'火焰钓竿',v:p=>p.top,min:3,say:n=>`连续答对 ${n} 题`},
    first:{ico:'🎯',name:'一次就中',v:p=>p.firstOk,min:3,say:n=>`${n} 题第一次就答对`},
    never:{ico:'💪',name:'不放弃',v:p=>p.fixed,say:n=>`错了再来，订正 ${n} 题`},
    ice:{ico:'🧊',name:'不怕冷',v:p=>p.wrong,min:4,say:n=>`冻住 ${n} 次还继续钓`}};
  const im=n=>K.pic(`./img/${n}`);
  const rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r);};
  function plank(x,a,b,w,h,c){rr(x,a,b+5,w,h,12);x.fillStyle='#8a5a2c';x.fill();rr(x,a,b,w,h,12);x.fillStyle=WOOD;x.fill();x.lineWidth=4;x.strokeStyle=c||'#8a5a2c';x.stroke();
    x.strokeStyle='rgba(120,70,28,.28)';x.lineWidth=2;for(let i=1;i<4;i++){x.beginPath();x.moveTo(a+12,b+h*i/4);x.quadraticCurveTo(a+w/2,b+h*i/4+(i%2?5:-5),a+w-12,b+h*i/4);x.stroke();}}

  /* e: {teams:[{zh,color,ink,score}], win (-1: a draw), players:[{team,av,name}]} */
  const scene=e=>(at,sfx)=>{
    const T0=1500,n=e.teams.length,max=Math.max(...e.teams.map(t=>t.score)),unit=Math.max(1,Math.ceil(max/26)),bits=K.bits(),hw=n===3?100:122,deep=n===3?80:92;
    const step=i=>T0+(max?7600*((i+1)/Math.ceil(max/unit))**1.45*clamp(max/unit/9,0.45,1):0);   // the last ones come slower
    const slots=[];for(let r=0,h=12;slots.length<30;r++,h+=21){const half=h<deep?hw*Math.sqrt(1-(1-h/deep)**2)*0.86:hw*(0.9-(h-deep)/150),c=Math.max(1,Math.floor(half*2/36));for(let j=0;j<c&&slots.length<30;j++)slots.push([(j-(c-1)/2)*36+(r%2)*5,h-deep]);}
    const col=e.teams.map((t,i)=>{const fish=Array.from({length:Math.ceil(t.score/unit)},(_,j)=>({at:step(j),from:(j*83%240)-120,gold:j%5===4,tilt:((j*37)%11-5)/14,flip:j%2?-1:1}));
      return {t,i,x:W*(i+1)/(n+1)+(n===2?(i?70:-70):(i-1)*70),fish,sink:0,win:e.win===i||e.win<0&&max>0};});
    const end=max?Math.max(...col.map(c=>c.fish.at(-1)?.at||0))+650:T0;let soft=0;
    for(const c of col)for(const f of c.fish)at(f.at+600,()=>{const t=f.at;if(t-soft>90||!soft){soft=t;sfx('tap');}});
    const splash=end+1100;if(max){at(end+100,()=>sfx('rushStart'));at(splash,()=>{sfx('bomb');sfx('win');for(const c of col)if(c.win)bits.burst(c.x,418,70,430,['#fff','#c8f1ff','#7fd4f2'],{r:4,wide:1.7});});}
    const herd=e.teams.map((_,i)=>e.players.filter(p=>p.team===i)),many=Math.max(1,...herd.map(l=>l.length)),per=Math.max(5,Math.ceil(many/(many>14?3:2))),size=Math.min(78,(n===3?380:560)/per);
    const clouds=[[90,60,1],[520,34,0.7],[1090,86,1.1],[-260,90,1],[1480,50,0.9]];let pop=0;
    return {len:max?splash+1500:T0+600,draw(x,T,now,dt){
      const won=max>0&&T>=splash,g=x.createLinearGradient(0,-100,0,330);g.addColorStop(0,'#a9ddff');g.addColorStop(1,'#fdf3d9');x.fillStyle=g;x.fillRect(-700,-400,W+1400,H+900);
      x.fillStyle='#fff';for(const [a,b,s] of clouds){const px=a+Math.sin(now/9000+a)*40;x.beginPath();x.ellipse(px,b,60*s,20*s,0,0,7);x.ellipse(px+34*s,b-14*s,34*s,24*s,0,0,7);x.ellipse(px-26*s,b-8*s,30*s,18*s,0,0,7);x.fill();}
      for(const [c,y0,a,f] of [['#bfe3ae',300,34,210],['#a3d68c',322,22,140]]){x.fillStyle=c;x.beginPath();x.moveTo(-700,H);for(let i=-700;i<=W+700;i+=30)x.lineTo(i,y0-Math.sin(i/f)*a-Math.sin(i/f*2.3)*a*0.3);x.lineTo(W+700,H);x.fill();}
      let w=x.createLinearGradient(0,335,0,470);w.addColorStop(0,'#a6e6f4');w.addColorStop(1,'#4fb9dd');x.fillStyle=w;x.fillRect(-700,338,W+1400,150);
      x.strokeStyle='rgba(255,255,255,.65)';x.lineWidth=3;x.lineCap='round';for(let i=0;i<26;i++){const a=(i*271+now/60)%(W+1300)-650,b=352+(i*47%84);x.beginPath();x.moveTo(a,b);x.lineTo(a+20+i%4*9,b);x.stroke();}
      // the beam on its posts
      for(const px of [46,W-46]){x.fillStyle='#8a5a2c';x.fillRect(px-13,20,26,430);x.fillStyle=WOOD;x.fillRect(px-13,20,17,430);}plank(x,10,14,W-20,28);
      for(const c of col){
        const landed=c.fish.filter(f=>T>=f.at+620).length,goal=max?landed*unit/max:0;c.sink+=(goal-c.sink)*Math.min(1,dt*6);if(T>end+50)c.sink=Math.max(c.sink,Math.min(1,c.t.score/max));
        const tremble=T>end&&T<splash?Math.sin(now/26+c.i)*3:Math.sin(now/520+c.i*2)*2,dive=won&&c.win?back((T-splash)/420):0,rim=158+c.sink*146+dive*78+(won&&!c.win?-26*ease((T-splash)/500):0)+Math.abs(tremble)*0.6,cx=c.x+tremble;c.rim=rim;c.cx=cx;
        x.strokeStyle='#b98a4c';x.lineWidth=6;x.beginPath();x.moveTo(c.x,30);x.lineTo(cx,rim-66);x.moveTo(cx,rim-66);x.lineTo(cx-hw,rim);x.moveTo(cx,rim-66);x.lineTo(cx+hw,rim);x.stroke();
        x.fillStyle='rgba(255,255,255,.5)';x.beginPath();x.ellipse(cx,rim,hw,17,0,0,7);x.fill();
        c.fish.slice(0,landed).forEach((f,j)=>{const [a,b]=slots[Math.min(j,slots.length-1)];fish(x,f,cx+a,rim-b,f.tilt,48);});
        // the net: open mesh in the team's colour
        x.save();x.beginPath();x.moveTo(cx-hw,rim);x.bezierCurveTo(cx-hw,rim+deep*1.3,cx+hw,rim+deep*1.3,cx+hw,rim);x.closePath();x.fillStyle=c.t.color+'2e';x.fill();x.clip();x.strokeStyle=c.t.ink+'99';x.lineWidth=2.5;for(let q=-12;q<=12;q++){x.beginPath();x.moveTo(cx+q*24-deep,rim-4);x.lineTo(cx+q*24+deep,rim+deep+30);x.moveTo(cx+q*24+deep,rim-4);x.lineTo(cx+q*24-deep,rim+deep+30);x.stroke();}x.restore();
        x.strokeStyle=c.t.color;x.lineWidth=9;x.beginPath();x.ellipse(cx,rim,hw,17,0,0,Math.PI);x.stroke();x.lineWidth=5;x.beginPath();x.moveTo(cx-hw,rim);x.bezierCurveTo(cx-hw,rim+deep*1.3,cx+hw,rim+deep*1.3,cx+hw,rim);x.stroke();
        if(won&&c.win){x.fillStyle='rgba(79,185,221,.72)';x.fillRect(cx-hw-12,414,hw*2+24,46);const k=((T-splash)/900)%1;x.strokeStyle=`rgba(255,255,255,${1-k})`;x.lineWidth=5;x.beginPath();x.ellipse(cx,418,hw*(1+k*0.7),22*(1+k*0.6),0,0,7);x.stroke();}
      }
      // fish on their way: out of the lake, over the rim, into the basket
      for(const c of col)for(const f of c.fish){const k=(T-f.at)/620;if(k<0||k>=1)continue;const sx=c.x+f.from+Math.sign(f.from||1)*(hw*0.8),ex=c.cx,ey=c.rim-10,px=mix(sx,ex,k),py=mix(404,ey,k)-Math.sin(k*Math.PI)*(110+c.sink*50);
        if(k<0.35){x.strokeStyle=`rgba(255,255,255,${1-k*2.8})`;x.lineWidth=4;x.beginPath();x.ellipse(sx,404,18+k*70,6+k*18,0,0,7);x.stroke();}fish(x,f,px,py,(k-0.5)*2.2*Math.sign(ex-sx),50,Math.sign(ex-sx));}
      // the signs: team and number
      for(const c of col){const s=max?Math.min(c.t.score,c.fish.filter(f=>T>=f.at+620).length*unit):0,big=won&&c.win?1+0.06*Math.sin(now/160):1;x.save();x.translate(c.x,58);x.scale(big,big);plank(x,-104,-42,208,86,c.t.color);
        label(x,c.t.zh,0,-13,24,{fill:c.t.ink,edge:'#fff6e2',line:5,font:'"ZCOOL KuaiLe","Noto Sans SC",sans-serif'});label(x,s,0,35,44,{fill:'#fff',edge:c.t.ink,line:8,font:'"Fredoka",sans-serif',w:700});x.restore();}
      // the near bank with everybody on it
      x.fillStyle='#8fcf78';x.beginPath();x.moveTo(-700,H+500);for(let i=-700;i<=W+700;i+=30)x.lineTo(i,452+Math.sin(i/170)*9);x.lineTo(W+700,H+500);x.fill();x.strokeStyle='#d8f0b9';x.lineWidth=6;x.beginPath();for(let i=-700;i<=W+700;i+=30)x.lineTo(i,455+Math.sin(i/170)*9);x.stroke();
      for(let i=0;i<34;i++){const a=(i*389)%2500-620,b=476+(i*53)%110;x.fillStyle=['#fff','#ffd0dd','#ffe58a'][i%3];for(let q=0;q<5;q++){x.beginPath();x.arc(a+Math.cos(q*1.26)*4,b+Math.sin(q*1.26)*4,3,0,7);x.fill();}}
      herd.forEach((l,ti)=>l.forEach((p,j)=>{const r=Math.floor(j/per),m=Math.min(per,l.length-r*per),px=col[ti].x+(j%per-(m-1)/2)*size*1.02+(r%2)*size*0.3,rows=Math.ceil(l.length/per),py=(rows===1?510:488)+r*Math.min(48,size*0.72),c=col[ti];
        const jump=won&&c.win?Math.abs(Math.sin(now/210+j*0.8))*26:Math.abs(Math.sin(now/480+j))*4;x.save();x.fillStyle='rgba(60,100,50,.25)';x.beginPath();x.ellipse(px,py+size*0.36,size*0.3,size*0.1,0,0,7);x.fill();x.translate(px,py-jump);x.scale(size/68,size/68);root.HookGame.drawAnimal(x,p.av,{team:ti,face:won&&c.win?'happy':''});x.restore();
        if(l.length<=per&&many<=8)label(x,p.name,px,py+size*0.36+17,15,{max:size*0.96,edge:'#3d6b34'});}));
      if(won){const c=col.find(c=>c.win),k=((T-splash-200)%3600)/1500,kf=im('king-fish.png'),dir=c.x<W/2?1:-1;
        if(k>0&&k<1&&ok(kf)){const px=c.x+dir*mix(-70,330,k),py=430-Math.sin(k*Math.PI)*250;x.save();x.translate(px,py);x.scale(dir,1);x.rotate(mix(-0.8,0.9,k));x.drawImage(kf,-96,-66,192,132);x.restore();}
        x.save();x.translate(W/2,232);const z=back((T-splash)/500);x.scale(z,z);const t=e.win<0?'平手！':`${c.t.zh}赢了！`;plank(x,-170,-52,340,96,e.win<0?'#ffc93c':c.t.color);label(x,t,0,17,48,{fill:'#fff',edge:e.win<0?'#a8640a':c.t.ink,line:10,max:310,font:'"ZCOOL KuaiLe","Noto Sans SC",sans-serif'});x.restore();
        if(now-pop>90&&T<splash+6000){pop=now;bits.burst(20+Math.random()*(W-40),-20,3,60,['#ff7096','#5a9cff','#3cc895','#ffc93c','#fff'],{r:4,wide:6,g:240,T:2});}}
      else if(T<T0+300)plankTitle(x,max?'哪一队的鱼最重？':'这次没有钓到鱼…',T);
      bits.draw(x,dt);
    }};
  };
  const plankTitle=(x,t,T)=>{const k=back(T/450)*(T>1500?1-clamp((T-1500)/250,0,1):1);if(k<=0)return;x.save();x.translate(W/2,236);x.scale(k,k);plank(x,-240,-50,480,94);label(x,t,0,16,42,{fill:'#fff',edge:'#7a4a1c',line:9,font:'"ZCOOL KuaiLe","Noto Sans SC",sans-serif'});x.restore();};
  function fish(x,f,px,py,rot,s,flip=f.flip){const p=im(f.gold?'fish-gold.png':'fish-normal.png');x.save();x.translate(px,py);x.scale(flip,1);x.rotate(rot);if(ok(p))x.drawImage(p,-s/2,-s/3,s,s*2/3);else{x.fillStyle=f.gold?'#ffc93c':'#ff9a8a';x.beginPath();x.ellipse(0,0,s*0.4,s*0.25,0,0,7);x.fill();}x.restore();}
  root.HookResults={LIST,scene};
})(globalThis);
