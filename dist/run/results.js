/* 霓虹冲刺 — the end of a run: a night race against my own last run (coins are the distance), the neon gate goes by, a sign
   says who won. Then game.js puts the boards below. window.RunResults */
(root=>{
  'use strict';
  const K=root.ResultsKit,{clamp,ease,back,mix,label}=K,DISP='Orbitron,"Noto Sans SC",sans-serif',WIN=2700,END=3500;
  /* the race's words: old = {coins} of the last run of the same length, or null */
  function verdict(coins,old,isNew){
    const d=old?coins-old.coins:0;
    return isNew&&coins?['新纪录！','NEW BEST','#f9c80e']:!old?['到终点了！','FINISH','#05d9e8']:d>0?['赢了上次的你！',`+${d}`,'#39ff14']:d===0?['和上次一样快！','DRAW','#05d9e8']:['上次的你快一点',`还差 ${-d}`,'#ff6ec7'];
  }
  /* one thing worth saying, drawn at random from what really happened */
  function best(s,rnd=Math.random){
    const l=[[s.gates>0&&s.first===s.gates,'🎯',`${s.gates} 题全部第一次就答对`],[s.hits===0,'🛡️','一次都没撞到'],[s.crushes===0,'🪨','滚石一次都没追上你'],[s.maxCombo>=3,'🔥',`连对 ${s.maxCombo} 题`],[s.fevers>0,'🌈',`狂热模式 ${s.fevers} 次`],[s.nices>=3,'💨',`惊险闪过 ${s.nices} 次`],[s.used>=2,'🎁',`用了 ${s.used} 个道具`]].filter(a=>a[0]);
    return l.length?l[Math.floor(rnd()*l.length)].slice(1):s.first?['🎯',`${s.first} 题第一次就答对`]:['💪','跑到终点，没有放弃'];
  }
  const glow=(x,c,b,f)=>{x.save();x.shadowColor=c;x.shadowBlur=b;f();x.restore();};
  /* o: {coins, skin, old:{coins,skin}|null, isNew(), runner(ctx,skin,opts), play(name), done()} */
  function race(cv,o){
    const x=cv.getContext('2d'),bits=K.bits(),old=o.old,top=Math.max(1,o.coins,old?old.coins:0),lead=old?clamp((o.coins-old.coins)/top*3,-1,1):0;
    let t0=performance.now(),last=t0,said=0,ticks=0,over=false;if(root.matchMedia?.('(prefers-reduced-motion:reduce)').matches)t0-=END;
    cv.onclick=()=>{if(!over)t0=Math.min(t0,performance.now()-WIN);};
    const frame=now=>{
      if(!cv.isConnected)return;requestAnimationFrame(frame);
      const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,root.devicePixelRatio||1);if(!w)return;if(cv.width!==Math.round(w*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}
      const T=now-t0,dt=Math.min(.05,(now-last)/1000);last=now;x.setTransform(d,0,0,d,0,0);x.globalAlpha=1;
      const hy=h*.36,cx=w/2,k=clamp(T/WIN,0,1),slow=T>WIN?Math.max(.25,1-(T-WIN)/1500):1;
      const sky=x.createLinearGradient(0,0,0,hy);sky.addColorStop(0,'#12033a');sky.addColorStop(1,'#7a1f8f');x.fillStyle=sky;x.fillRect(0,0,w,hy);
      const sun=x.createLinearGradient(0,hy-h*.26,0,hy);sun.addColorStop(0,'#ffe066');sun.addColorStop(1,'#ff2a6d');x.save();x.beginPath();x.rect(0,0,w,hy);x.clip();glow(x,'#ff2a6d',26,()=>{x.fillStyle=sun;x.beginPath();x.arc(cx,hy,h*.24,0,7);x.fill();});x.fillStyle='#5a1780';for(let i=0;i<5;i++)x.fillRect(cx-h*.3,hy-h*.03-i*h*.04,h*.6,h*.017-i*h*.0025);
      x.fillStyle='#1a0640';for(let i=0;i<16;i++){const b=(i*37%11)/11,ww=w/14,a=i*ww-ww;if(Math.abs(a+ww/2-cx)<h*.2)continue;x.fillRect(a,hy-h*(.06+b*.13),ww-3,h*.2);}x.restore();
      x.fillStyle='#0d0221';x.fillRect(0,hy,w,h-hy);
      // the road runs towards us
      const Y=z=>hy+(h-hy)*1.12/z,half=z=>w*.62/z;x.fillStyle='#1d0b47';x.beginPath();x.moveTo(cx-half(40),hy);x.lineTo(cx+half(40),hy);x.lineTo(cx+half(1),Y(1));x.lineTo(cx-half(1),Y(1));x.fill();
      frame.go=(frame.go||0)+dt*13*slow;for(let i=0;i<22;i++){const z=1+((i*1.6-frame.go)%35.2+35.2)%35.2,y=Y(z);x.strokeStyle=`rgba(185,103,255,${clamp(1.4/z,.05,.6)})`;x.lineWidth=Math.max(1,3/z);x.beginPath();x.moveTo(cx-half(z),y);x.lineTo(cx+half(z),y);x.stroke();
        for(const s of [-1,1])glow(x,s<0?'#ff2a6d':'#05d9e8',8,()=>{x.fillStyle=s<0?'#ff2a6d':'#05d9e8';x.fillRect(cx+s*half(z)*1.04-2/z,y-h*.2/z,4/z,h*.2/z);});}
      for(const [s,c] of [[-1,'#ff2a6d'],[1,'#05d9e8']])glow(x,c,14,()=>{x.strokeStyle=c;x.lineWidth=3;x.beginPath();x.moveTo(cx+s*half(40),hy);x.lineTo(cx+s*half(1),Y(1));x.stroke();});
      // the finish gate comes and goes over our heads
      const gz=mix(16,.55,ease(clamp((T-WIN+1000)/1150,0,1))**1.4);if(T>WIN-1000&&gz>.6){const y=Y(gz),g=half(gz)*1.06,up=h*.95/gz,b=up*.2;glow(x,'#f9c80e',16,()=>{x.strokeStyle='#f9c80e';x.lineWidth=Math.max(2,9/gz);x.strokeRect(cx-g,y-up,g*2,up*2);});for(let r=0;r<2;r++)for(let i=0;i<16;i++){x.fillStyle=(i+r)%2?'#fff':'#0d0221';x.fillRect(cx-g+g*i/8,y-up+r*b/2,g/8+1,b/2+1);}}
      // me and the ghost of my last run
      const wob=Math.sin(k*9)*.55*(1-k),L=clamp(mix(0,lead,ease(k))+(old?wob:0),-1,1),n=v=>Math.round(v*clamp(T/(WIN-250),0,1));
      const man=(side,q,skin,coins,ghost)=>{const u=old?(q+1)/2:.35,s=mix(1,.74,u),X=cx+(old?side*w*.2*s:0),y=mix(h*.965,h*.8,u),kk=h*.225*s;x.save();if(ghost)x.globalAlpha=.5;glow(x,ghost?'#b967ff':'#05d9e8',ghost?18:0,()=>{x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(X,y,kk*.4,kk*.09,0,0,7);x.fill();o.runner(x,skin,{x:X,y,k:kk,pose:'run',ph:now/1000*9*Math.max(.5,slow)+(ghost?1.6:0),t:now});});x.restore();
        label(x,ghost?'上次的你':'你',X,y-kk*2.02-19,13,{fill:ghost?'#e2ccff':'#fff',edge:'#0d0221',line:4});label(x,n(coins),X,y-kk*2.02-1,19,{fill:ghost?'#d9b8ff':'#f9c80e',edge:'#0d0221',font:DISP,line:5});};
      const both=[()=>old&&man(1,-L,old.skin,old.coins,true),()=>man(-1,L,o.skin,o.coins,false)];if(L>0)both.reverse();both.forEach(f=>f());
      if(T<WIN&&T>ticks*300){ticks++;o.play('coin');}
      // the sign
      if(T>=WIN){const v=verdict(o.coins,old,o.isNew());if(!said){said=1;o.play(v[2]==='#ff6ec7'?'nice':'fever');if(v[2]!=='#ff6ec7')for(const q of [.15,.85])bits.burst(w*q,h*.7,30,h*1.3,['#ff2a6d','#05d9e8','#f9c80e','#39ff14'],{r:1.6,g:h*1.5,T:1});}
        const z=back((T-WIN)/320),fl=T-WIN<700&&Math.floor((T-WIN)/70)%3===1?.35:1;x.save();x.translate(cx,h*.165);x.scale(z,z);const bw=Math.min(w*.86,330),bh=Math.min(66,h*.26);x.strokeStyle='#6b6789';x.lineWidth=3;for(const s of [-1,1]){x.beginPath();x.moveTo(s*bw*.38,-bh/2);x.lineTo(s*bw*.38,-h);x.stroke();}
        x.fillStyle='rgba(13,2,33,.92)';x.beginPath();x.roundRect(-bw/2,-bh/2,bw,bh,14);x.fill();x.globalAlpha=fl;glow(x,v[2],18,()=>{x.strokeStyle=v[2];x.lineWidth=3.5;x.stroke();});
        glow(x,v[2],16,()=>label(x,v[0],0,bh*.08,27,{fill:'#fff',edge:v[2],line:1.5}));label(x,v[1],0,bh*.39,14,{fill:v[2],line:0,font:DISP});x.restore();
        const f=1-(T-WIN)/260;if(f>0){x.fillStyle=`rgba(255,255,255,${f*.85})`;x.fillRect(0,0,w,h);}}
      bits.draw(x,dt);
      if(T>=END&&!over){over=true;o.done();}
    };
    requestAnimationFrame(frame);
  }
  root.RunResults={race,best,verdict};
})(globalThis);
