/* 午夜怪盗 — how the end is shown. Next morning's newspaper spins in with the headline; it is pinned to the police clue wall,
   red strings lead from photo to photo, the suspects are turned over one by one, the wanted poster of the best thief last.
   Also this game's prizes. results-kit.js does the pages. */
(root=>{
  'use strict';
  const K=root.ResultsKit,{clamp,mix,ease,back,ok,label}=K,W=1280,H=580,SER='"Noto Serif SC","Songti SC","SimSun",serif',SANS='"Noto Sans SC",sans-serif';
  const LIST={
    grab:{ico:'🧤',name:'神偷',v:p=>p.stole,min:2,say:n=>`抢到 ${n} 颗宝石`},
    open:{ico:'🗝️',name:'开锁王',v:p=>p.opened,min:3,say:n=>`打开 ${n} 个保险箱`},
    shadow:{ico:'🌙',name:'影子',v:p=>p.steals,min:3,say:n=>`得手 ${n} 次`},
    brain:{ico:'🧠',name:'军师',v:p=>p.right,min:3,say:n=>`答对 ${n} 题`},
    first:{ico:'🎯',name:'一次就中',v:p=>p.firstOk,min:3,say:n=>`${n} 题第一次就答对`},
    never:{ico:'💪',name:'不放弃',v:p=>p.fixed,say:n=>`错了再来，订正 ${n} 题`}};
  const im=n=>K.pic(`./img/${n}`),h=(i,k)=>Math.abs(Math.sin(i*k+k)*43758.5)%1;
  const S=()=>root.HeistStage;
  // A thief: feet at (x,y); tall ≈ 60 above the feet
  const thief=(x,p,px,py,k,now,still)=>{x.save();x.translate(px,py);x.scale(k,k);S().thief(x,{x:0,y:0,col:p.ci,av:p.av,name:'',bag:0,fx:still?1:Math.sin(now/900)>0?1:-1,mv:!still},now,{noTags:true,noGlow:true});x.restore();};
  /* The face as a small picture for lists and cards. */
  function face(p,ci){const cv=document.createElement('canvas');cv.width=cv.height=200;const x=cv.getContext('2d');thief(x,{ci,av:p.av},100,288,6.5,0,true);return cv.toDataURL();}
  const pin=(x,px,py,c='#e0284f')=>{x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(px+4,py+7,8,5,0,0,7);x.fill();x.fillStyle=c;x.beginPath();x.arc(px,py,9,0,7);x.fill();x.fillStyle='rgba(255,255,255,.65)';x.beginPath();x.arc(px-3,py-3,3,0,7);x.fill();};
  const sheet=(x,w,hh,c)=>{x.save();x.shadowColor='rgba(20,8,0,.5)';x.shadowBlur=18;x.shadowOffsetY=8;x.fillStyle=c;x.fillRect(-w/2,-hh/2,w,hh);x.restore();};

  /* e: {gems (banked by the class), steals, stopped, players:[{name,score,ci,av,col,rank}] best first} */
  const scene=e=>(at,sfx)=>{
    const any=e.players[0]?.score>0,best=any?e.players.filter(p=>p.rank===1):[],rest=any?e.players.filter(p=>p.rank>1&&p.score>0).slice(0,4):[],bits=K.bits();
    const spots=[[985,168,.05],[160,428,-.06],[1120,416,-.04],[370,440,.05]],NEWS=3300,ST=NEWS+900,F=i=>ST+(rest.length-1-i)*750,DR=ST+rest.length*750+150,TOP=DR+1700;
    const names=best.length>2?`${best.length} 人并列第一`:best.map(p=>p.name).join(' 和 ');
    try{document.fonts?.load(`900 40px ${SER}`,'昨晚大劫案夜城日报头号大盗通缉');}catch{}
    at(80,()=>sfx('event'));at(900,()=>sfx('bank'));if(any){rest.forEach((_,i)=>at(F(i),()=>sfx('whistle')));for(let i=0;i<6;i++)at(DR+i*260,()=>sfx('tock'));at(TOP,()=>sfx('bigheist'));at(TOP+650,()=>sfx('cuff'));at(TOP+900,()=>sfx('win'));}
    // the wall, painted once
    const wall=document.createElement('canvas');wall.width=1600;wall.height=900;{const c=wall.getContext('2d');c.fillStyle='#b9824f';c.fillRect(0,0,1600,900);for(let i=0;i<9000;i++){c.fillStyle=['#a87040','#cb9763','#94602f','#d9a873'][i%4];c.globalAlpha=.55;c.fillRect(h(i,12.99)*1600,h(i,78.23)*900,1+h(i,3.1)*4,1+h(i,5.7)*3);}c.globalAlpha=1;}
    // the front page, painted once the fonts had a moment
    let page=null;const front=()=>{const c=document.createElement('canvas');c.width=1000;c.height=1080;const x=c.getContext('2d');x.scale(2,2);x.fillStyle='#f4ecd8';x.fillRect(0,0,500,540);for(let i=0;i<900;i++){x.fillStyle='rgba(120,90,40,.09)';x.fillRect(h(i,9.7)*500,h(i,4.3)*540,2,2);}
      const t=(s,px,py,size,w=460,c='#1c1712')=>{x.fillStyle=c;x.textAlign='center';x.font=`900 ${size}px ${SER}`;x.fillText(s,px,py,w);};t('夜 城 日 报',250,46,34);x.fillStyle='#1c1712';x.fillRect(20,58,460,3);x.fillRect(20,64,460,1);t('NIGHT CITY NEWS  ·  号外',250,80,12);x.fillRect(20,88,460,1);
      t(any?'昨晚大劫案！':'昨晚风平浪静',250,160,74);t(any?`全城失窃 ${e.gems} 颗宝石`:'一颗宝石都没丢',250,198,28,440,'#a01525');
      const p=im('cover.webp');x.fillStyle='#4a4d78';x.fillRect(30,214,440,196);if(ok(p)){const s=Math.max(440/p.width,196/p.height);x.save();x.beginPath();x.rect(30,214,440,196);x.clip();x.filter='sepia(.45) contrast(1.05)';x.drawImage(p,250-p.width*s/2,312-p.height*s/2,p.width*s,p.height*s);x.restore();}
      t(any?`警方：有 ${e.steals} 次黑吃黑，头号大盗还没抓到`:'警方：大家都睡得很好',250,436,18);x.fillStyle='#8c8272';for(let k=0;k<3;k++)for(let j=0;j<7;j++)x.fillRect(30+k*150,452+j*11,140-(j===6?60:h(j+k*9,2.3)*16),4);return c;};
    return {len:any?TOP+1500:NEWS,draw(x,T,now,dt){
      x.drawImage(wall,-160,-160);
      const lamp=x.createRadialGradient(640,250,60,640,290,840);lamp.addColorStop(0,'rgba(255,226,150,.38)');lamp.addColorStop(.5,'rgba(60,30,40,.12)');lamp.addColorStop(1,'rgba(24,20,60,.72)');x.fillStyle=lamp;x.fillRect(-700,-400,W+1400,H+900);
      const on=ease((T-NEWS)/500);
      // the police's notes
      if(any&&on>0){x.globalAlpha=on;for(const [px,py,r,c,a,b] of [[880,440,.07,'#ffe97a',`${e.steals} 次`,'黑吃黑'],[1165,150,-.08,'#bfe8ff',`${e.players.length} 名`,'嫌疑人']]){x.save();x.translate(px,py);x.rotate(r);sheet(x,120,112,c);label(x,a,0,2,30,{fill:'#a01525',edge:c,line:1,font:SANS,w:900,max:110});label(x,b,0,34,20,{fill:'#3a2a1a',edge:c,line:1,font:SANS,w:900});x.restore();pin(x,px,py-46,'#3f7ad8');}x.globalAlpha=1;}
      // red strings: they grow towards the poster as the photos turn
      if(any)rest.forEach((p,i)=>{const k=ease((T-F(i)-250)/450);if(k<=0)return;const [a,b]=spots[i],ex=640,ey=66,mx=mix(a,ex,.5),my=mix(b-92,ey,.5)+34;x.strokeStyle='#d8203f';x.lineWidth=3.5;x.lineCap='round';x.shadowColor='rgba(30,0,0,.5)';x.shadowBlur=4;x.shadowOffsetY=4;x.beginPath();x.moveTo(a,b-92);for(let j=1;j<=20*k;j++){const t=j/20;x.lineTo((1-t)*(1-t)*a+2*t*(1-t)*mx+t*t*ex,(1-t)*(1-t)*(b-92)+2*t*(1-t)*my+t*t*ey);}x.stroke();x.shadowBlur=0;x.shadowOffsetY=0;});
      // the other suspects
      if(on>0)rest.forEach((p,i)=>{const [a,b,r]=spots[i],k=clamp((T-F(i))/480,0,1),up=k>.5,sx=Math.abs(Math.cos(k*Math.PI)),z=back((T-NEWS-120*i)/400);if(z<=0)return;x.save();x.translate(a,b);x.rotate(r+Math.sin(now/1500+i)*.012);x.scale(z*Math.max(.03,sx),z);sheet(x,168,206,'#fffaf0');
        if(up){x.save();x.beginPath();x.rect(-74,-92,148,132);x.clip();x.fillStyle=mug;x.fillRect(-74,-92,148,132);lines(x,-74,-92,148,132);thief(x,p,0,69,3.6,now,true);x.restore();label(x,p.name,0,66,20,{fill:'#231a12',edge:'#fffaf0',line:2,font:SANS,w:900,max:154});label(x,`${p.score} 颗`,0,93,21,{fill:'#a01525',edge:'#fffaf0',line:2,font:SANS,w:900});x.restore();x.save();x.translate(a,b);x.scale(z,z);badge(x,-70,-90,p.rank);}
        else{x.fillStyle='#2b2f52';x.fillRect(-74,-92,148,132);label(x,'?',0,8,92,{fill:'#fff',edge:'#11142e',line:6,font:SANS,w:900});label(x,`嫌疑人 ${p.rank}`,0,80,20,{fill:'#231a12',edge:'#fffaf0',line:2,font:SANS,w:900});}x.restore();pin(x,a,b-94);});
      // drum roll: the torch wanders over the wall and stops at the poster
      if(any&&T>DR&&T<TOP){const k=(T-DR)/(TOP-DR),q=ease(k),a=640+Math.cos(k*9)*430*(1-q),b=290+Math.sin(k*13)*170*(1-q);x.save();x.beginPath();x.rect(-700,-400,W+1400,H+900);x.moveTo(a+180,b);x.arc(a,b,175+Math.sin(now/90)*4,0,7,true);x.fillStyle=`rgba(8,8,34,${.72*Math.min(1,k*6)})`;x.fill('evenodd');x.restore();}
      // the wanted poster
      if(any&&on>0){const k=clamp((T-TOP)/620,0,1),up=k>.5,sx=Math.abs(Math.cos(k*Math.PI)),big=T>TOP?1+.1*Math.max(0,1-(T-TOP)/900)*Math.sin((T-TOP)/60):1,z=back((T-NEWS-300)/450);if(z>0){
        if(up){for(let i=0;i<16;i++){const a=i/16*6.283+now/5200;x.fillStyle=i%2?'rgba(255,214,90,.34)':'rgba(255,240,180,.16)';x.beginPath();x.moveTo(640,300);x.arc(640,300,900,a,a+.21);x.fill();}
          const s=Math.floor(now/260)%2;for(const [cx,c] of [[-60,s?'255,30,60':'40,90,255'],[W+60,s?'40,90,255':'255,30,60']]){const g=x.createRadialGradient(cx,120,20,cx,120,560);g.addColorStop(0,`rgba(${c},.34)`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(-700,-400,W+1400,H+900);}}
        const shake=!up&&T>DR?Math.sin(now/28)*3:0;x.save();x.translate(640+shake,300);x.rotate(up?-.015:0);x.scale(z*big*Math.max(.03,sx),z*big);sheet(x,342,468,up?'#f3dfae':'#cfb27a');x.strokeStyle='#5a3416';x.lineWidth=4;x.strokeRect(-158,-222,316,444);
        if(up){label(x,'通 缉',0,-168,52,{fill:'#7a1420',edge:'#f3dfae',line:2,font:SER,w:900});label(x,'WANTED',0,-140,19,{fill:'#5a3416',edge:'#f3dfae',line:1,font:SER,w:900});
          x.save();x.beginPath();x.rect(-138,-126,276,214);x.clip();x.fillStyle=mug;x.fillRect(-138,-126,276,214);lines(x,-138,-126,276,214);const m=Math.min(3,best.length),sc=m===1?5.6:m===2?4.2:3.3;for(let i=0;i<m;i++)thief(x,best[i],(i-(m-1)/2)*(m===3?88:112),m===1?123:88,sc,now,false);x.restore();x.strokeStyle='#5a3416';x.lineWidth=4;x.strokeRect(-138,-126,276,214);
          label(x,names,0,128,best.length===2?27:36,{fill:'#231208',edge:'#f3dfae',line:2,font:SANS,w:900,max:300});const g=im('gem.png'),txt=`${best[0].score} 颗宝石`;if(ok(g))x.drawImage(g,-126,146,46,46*g.height/g.width);label(x,txt,22,182,36,{fill:'#a01525',edge:'#f3dfae',line:2,font:SANS,w:900,max:220});
          const st=(T-TOP-650)/180;if(st>0){const d=mix(3,1,Math.min(1,st));x.save();x.translate(96,-96);x.rotate(.28);x.scale(d,d);x.globalAlpha=Math.min(1,st)*.95;x.strokeStyle='#d8152f';x.lineWidth=7;x.strokeRect(-104,-34,208,68);label(x,'头号大盗',0,16,46,{fill:'#d8152f',edge:'#f3dfae',line:5,font:SANS,w:900});x.restore();}}
        else{label(x,'?',0,70,230,{fill:'#5a3416',edge:'#e6cd96',line:10,font:SER,w:900});label(x,'头号大盗是谁？',0,176,32,{fill:'#5a3416',edge:'#cfb27a',line:2,font:SANS,w:900});}
        x.restore();pin(x,640+shake,72);}}
      // the newspaper: spins in, waits to be read, then goes up on the wall
      if(!page||T<500){if(!page||(!page.late&&T>300)){page=front();page.late=T>300;}}
      const a=clamp(T/850,0,1),b=any?ease((T-NEWS+100)/600):0,s=mix(ease(a)*1.03,.44,b);if(s>0){x.save();x.translate(mix(640,205,b),mix(286,158,b));x.rotate((1-ease(a))*13+mix(-.03,-.09,b));x.scale(s,s);sheet(x,500,540,'#f4ecd8');x.drawImage(page,-250,-270,500,540);x.restore();if(b>.95)pin(x,128,62);}
      if(any&&T>TOP+300&&bits.n!==1){bits.n=1;for(const q of [380,900])bits.burst(q,280,34,460,['#5ee7ff','#ffd23f','#fff','#ff6ad5'],{r:3,g:380,T:2});}
      bits.draw(x,dt);
    }};
  };
  const mug='#c9d3e6';
  function lines(x,a,b,w,hh){x.strokeStyle='rgba(60,80,120,.35)';x.lineWidth=2;for(let y=b+16;y<b+hh;y+=26){x.beginPath();x.moveTo(a,y);x.lineTo(a+w,y);x.stroke();}}
  function badge(x,a,b,n){x.save();x.translate(a,b);x.rotate(-.12);x.fillStyle=n===2?'#8fa3c4':n===3?'#c97b3a':'#3b4270';x.beginPath();x.arc(0,0,21,0,7);x.fill();x.lineWidth=3;x.strokeStyle='#fff';x.stroke();label(x,n,0,9,26,{fill:'#fff',edge:'rgba(0,0,0,.4)',line:3,font:SANS,w:900});x.restore();}
  root.HeistResults={LIST,scene,face};
})(globalThis);
