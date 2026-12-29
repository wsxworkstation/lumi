/* 海盗金库 — how the end is shown. Night on the treasure island: everybody's chest stands in the sand; they open from the last
   place up and the gold comes out, higher for more money; the last two shake to the drums and open together, the winner's gold
   floods the beach and the pirate flag goes up. Also this game's prizes (the wanted posters). results-kit.js does the pages. */
(root=>{
  'use strict';
  const K=root.ResultsKit,{clamp,mix,ease,back,ok,label}=K,fmt=n=>Math.round(n).toLocaleString('en-US'),W=1280,H=580;
  const LIST={
    thief:{ico:'🗡️',name:'神偷',v:p=>p.stole,say:n=>`一共偷到 ${fmt(n)} 金币`},
    block:{ico:'🛡️',name:'铁壁',v:p=>p.blocks,say:n=>`挡住 ${n} 次偷袭`},
    revenge:{ico:'💢',name:'复仇之王',v:p=>p.revenged,say:n=>`报仇拿回 ${fmt(n)} 金币`},
    streak:{ico:'🔥',name:'连对王',v:p=>p.best,min:3,say:n=>`连续答对 ${n} 题`},
    victim:{ico:'😭',name:'最惨的海盗',v:p=>p.lost,say:n=>`被偷走 ${fmt(n)} 金币`},
    first:{ico:'🎯',name:'神枪手',v:p=>p.firstOk,min:3,say:n=>`${n} 题第一次就答对`},
    never:{ico:'💪',name:'不沉的船',v:p=>p.fixed,say:n=>`错了再来，订正 ${n} 题`},
    keeper:{ico:'🔒',name:'守财奴',v:p=>p.safe,min:50,say:n=>`锁进保险箱 ${fmt(n)} 金币`},
    chests:{ico:'🧰',name:'开箱王',v:p=>p.chests,min:3,say:n=>`打开 ${n} 个宝箱`}};
  const im=n=>K.pic(`./img/${n}.png`);

  /* a heap of coins, drawn once (w×h, standing on its bottom edge); top(u): how high at u (0–1) */
  function heap(w,h,size,top,seed){
    const c=document.createElement('canvas'),q=1.6;c.width=Math.ceil(w*q);c.height=Math.ceil(h*q);const x=c.getContext('2d'),coin=im('coin');x.scale(q,q);
    let s=seed*7919+13;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff0a0');g.addColorStop(0.35,'#ffc52e');g.addColorStop(1,'#a8640a');x.fillStyle=g;
    x.beginPath();x.moveTo(0,h);for(let i=0;i<=40;i++)x.lineTo(w*i/40,h-top(i/40)*h);x.lineTo(w,h);x.fill();
    const n=Math.min(420,Math.ceil(w*h/(size*size)*2.6)),l=Array.from({length:n},()=>{const u=r();return [u*w,h-top(u)*h*r()**0.7,r()*7,0.45+r()*0.55];}).sort((a,b)=>a[1]-b[1]);
    if(ok(coin))for(const [a,b,t,f] of l){x.save();x.translate(a,b+size*0.2);x.rotate(t);x.scale(1,f);x.drawImage(coin,-size/2,-size/2,size,size);x.restore();}
    return c;
  }
  const HILL=u=>(1-Math.abs(2*u-1)**2.2)*(0.93+0.07*Math.sin(u*23)),SEA=u=>0.86+0.09*Math.sin(u*Math.PI*4)+0.05*Math.sin(u*Math.PI*10);

  function face(x,p,px,py,r){
    x.save();x.beginPath();x.arc(px,py,r,0,7);x.fillStyle=p.hue;x.fill();const a=im('av-'+root.PirateArt.avOf(p.name));
    if(ok(a)){x.save();x.beginPath();x.arc(px,py,r*0.94,0,7);x.clip();x.drawImage(a,px-r,py-r,r*2,r*2);x.restore();}
    else label(x,[...p.name][0]||'?',px,py+r*0.35,r,{line:0});
    x.lineWidth=Math.max(2,r*0.12);x.strokeStyle='#fff';x.beginPath();x.arc(px,py,r,0,7);x.stroke();x.restore();
  }

  /* e.players in ranking order, each with .hue (its colour) */
  const scene=e=>(at,sfx)=>{
    const ps=e.players,n=ps.length,zero=!ps.some(p=>p.score>0),max=Math.max(1,ps[0]?.score||1),bits=K.bits();
    const rows=n<=7?1:n<=18?2:3,per=Math.ceil(n/rows),pitch=rows===1?0:rows===2?165:128,base=rows===1?470:rows===2?385:292;
    const cw=Math.min(210,1230/per),z=Math.min(cw*1.02,rows===1?190:rows===2?128:96),top=rows===1?210:rows===2?84:66;
    const place=K.shuffled(n,n*31+Math.round(e.len||0));
    const all=ps.map((p,i)=>{const s=place[i],r=Math.floor(s/per),c=s%per,m=r<rows-1?per:n-per*(rows-1);
      return {p,i,x:W/2+(c-(m-1)/2)*cw+(r%2?cw*0.12:0),y:base+r*pitch,h:10+top*p.score/max,out:1e9};});
    const win=zero?[]:all.filter(w=>w.p.rank===1),lose=zero?[]:all.filter(w=>!win.includes(w)).reverse(),last=win.length?lose.pop():null;   // last: the runner-up, opens with the winner
    let t=1500;const top3=lose.slice(-3),many=lose.slice(0,lose.length-top3.length),parts=Math.min(5,Math.ceil(many.length/3));
    for(let k=0;k<parts;k++){const l=many.slice(Math.round(many.length*k/parts),Math.round(many.length*(k+1)/parts));l.forEach((w,i)=>w.out=t+i*90);at(t,()=>sfx('chest'));at(t+250,()=>sfx('coin'));t+=1000+l.length*60;}
    for(const w of top3){t+=350;w.out=t;at(t,()=>sfx('chest'));at(t+200,()=>sfx('coin'));t+=1150;}
    const drum=t+200;let open=0,flood=0;
    if(win.length){at(drum,()=>sfx('drum'));at(drum+1500,()=>sfx('drum'));open=drum+3000;for(const w of [...win,last].filter(Boolean))w.out=open;at(open,()=>sfx('chest'));at(open+150,()=>sfx('coin'));
      flood=open+1500;at(flood,()=>{sfx('win');sfx('coin');});t=flood+2600;}
    else t+=600;
    const fin=w=>w===last||win.includes(w);
    const stars=Array.from({length:90},(_,i)=>[(i*197.3)%2600-660,(i*61.7)%190-60,0.7+(i*37%10)/7]),rocks=Array.from({length:70},(_,i)=>[(i*313.7)%2600-660,232+(i*97.1)%420,2+(i*17%10)/3]);
    let sea=null,rain=0;
    const palm=(x,px,py,s,f,now)=>{x.save();x.translate(px,py);x.scale(s*f,s);x.strokeStyle='#2a1a2c';x.lineWidth=15;x.lineCap='round';x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(12,-120,64,-205);x.stroke();
      x.translate(64,-205);x.fillStyle='#12303a';for(let i=0;i<7;i++){x.save();x.rotate(-2.9+i*0.52+Math.sin(now/900+i)*0.03);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(60,-34,128,14);x.quadraticCurveTo(60,-6,0,0);x.fill();x.restore();}x.restore();};
    const torch=(x,px,py,now)=>{x.strokeStyle='#4a2a12';x.lineWidth=9;x.lineCap='round';x.beginPath();x.moveTo(px,py);x.lineTo(px,py-92);x.stroke();
      const f=1+Math.sin(now/90+px)*0.08+Math.sin(now/53)*0.05,g=x.createRadialGradient(px,py-105,4,px,py-105,230*f);g.addColorStop(0,'rgba(255,190,80,.6)');g.addColorStop(1,'rgba(255,140,40,0)');x.fillStyle=g;x.fillRect(px-240,py-345,480,480);
      for(const [w,h,c] of [[15,46,'#ff6a1a'],[10,32,'#ffb02e'],[5,18,'#fff2b0']]){x.fillStyle=c;x.beginPath();x.moveTo(px-w,py-94);x.quadraticCurveTo(px-w,py-94-h*0.6,px+Math.sin(now/110+px)*5,py-94-h*f);x.quadraticCurveTo(px+w,py-94-h*0.6,px+w,py-94);x.fill();}};
    function chest(x,w,T,now,px,py,s,crown,tall=0,u=0){   // tall: the winner's heap grows on to this height
      const k=T-w.out,opened=k>=0,big=s/z,shake=!opened&&(k>-550&&!fin(w)||win.length&&fin(w)&&T>drum)?Math.sin(now/22+w.i*2)*3*(fin(w)?1+1.6*clamp((T-drum)/3000,0,1):1):0;
      x.fillStyle='rgba(40,16,20,.35)';x.beginPath();x.ellipse(px,py+s*0.02,s*0.46,s*0.1,0,0,7);x.fill();
      const pop=opened?1+0.16*Math.sin(clamp(k/260,0,1)*Math.PI):1,pic=im(`chest-${crown&&opened?'c':'w'}${opened?'-open':''}`);
      const cx=px+shake,q=s*1.12;
      if(ok(pic)){x.save();x.translate(cx,py);x.scale(1/Math.sqrt(pop),pop);x.drawImage(pic,-q/2,-q*0.95,q,q);x.restore();}else{x.fillStyle='#8d5428';x.fillRect(cx-s*0.4,py-s*0.5,s*0.8,s*0.5);}
      const mouth=py-s*0.36;let up=0;
      if(opened&&w.p.score>0){const full=tall?Math.max(tall,w.h):w.h;up=tall?mix(w.h,full,u):ease((k-120)/(fin(w)?1300:750))*w.h;
        if(w.ph!==full&&ok(im('coin'))){w.pile=heap(z*0.62,Math.max(8,full),Math.max(9,z*0.15),HILL,w.i+1);w.ph=full;}
        if(w.pile&&up>0)x.drawImage(w.pile,0,0,w.pile.width,Math.max(1,w.pile.height*up/full),cx-s*0.31,mouth-up*big,s*0.62,up*big);
        if(k<700&&!w.b){w.b=1;bits.burst(px,mouth,fin(w)?34:12,fin(w)?420:230,null,{im:im('coin'),r:fin(w)?7:5});}}
      face(x,w.p,cx,py-s*0.17,s*0.18);
      if(opened&&k>250)label(x,fmt(w.p.score),cx,mouth-up*big-7,Math.max(15,s*0.17),{fill:'#ffe066',edge:'#3a1c04',font:'"Fredoka","Noto Sans SC",sans-serif',w:700});
      label(x,w.p.name,px,py+Math.max(15,s*0.15),Math.max(13,Math.min(22,s*0.14)),{max:cw*(s>z?2.2:0.96),edge:'#2a1408'});
    }
    const sign=(x,a,b,k)=>{const s=im('wood-sign'),w=470;x.save();x.translate(W/2,-8);x.scale(k,k);
      x.strokeStyle='#c9a064';x.lineWidth=7;x.beginPath();x.moveTo(-154,-300);x.lineTo(-154,18);x.moveTo(154,-300);x.lineTo(154,18);x.stroke();
      if(ok(s))x.drawImage(s,-w/2,4,w,w*0.293);else{x.fillStyle='#6e3a17';x.fillRect(-w/2,30,w,104);}
      label(x,a,0,b?82:97,b?32:38,{fill:'#ffe9a8',edge:'#2a1206',max:400});if(b)label(x,b,0,116,25,{fill:'#ffd23f',edge:'#2a1206',max:400});x.restore();};
    return {len:t,draw(x,T,now,dt){
      const hot=flood?clamp((T-flood)/700,0,1):0;
      let g=x.createLinearGradient(0,-60,0,190);g.addColorStop(0,'#0c1650');g.addColorStop(1,'#4657b8');x.fillStyle=g;x.fillRect(-700,-400,W+1400,620);
      for(const [a,b,r] of stars){x.globalAlpha=0.45+0.45*Math.sin(now/600+a);x.fillStyle='#fff6d0';x.fillRect(a,b,r,r);}x.globalAlpha=1;
      const mx=1010;g=x.createRadialGradient(mx,62,20,mx,62,210);g.addColorStop(0,'rgba(255,246,200,.75)');g.addColorStop(1,'rgba(255,246,200,0)');x.fillStyle=g;x.fillRect(mx-220,-160,440,440);x.fillStyle='#fff4c8';x.beginPath();x.arc(mx,62,40,0,7);x.fill();
      g=x.createLinearGradient(0,150,0,240);g.addColorStop(0,'#1d5aa8');g.addColorStop(1,'#23a7b8');x.fillStyle=g;x.fillRect(-700,150,W+1400,110);
      x.fillStyle='rgba(255,246,200,.5)';for(let i=0;i<9;i++){const q=30+i*7+Math.sin(now/400+i*2)*14;x.fillRect(mx-q/2,156+i*7,q,2.6);}
      // a ship lies at anchor
      x.save();x.translate(250,152+Math.sin(now/900)*2);x.fillStyle='#141b45';x.beginPath();x.moveTo(-74,-18);x.lineTo(76,-26);x.lineTo(54,8);x.lineTo(-54,8);x.fill();x.fillRect(-26,-96,4,90);x.fillRect(22,-86,4,80);x.beginPath();x.moveTo(-54,-32);x.quadraticCurveTo(-24,-60,-50,-90);x.lineTo(2,-90);x.quadraticCurveTo(12,-60,4,-32);x.fill();x.beginPath();x.moveTo(10,-34);x.quadraticCurveTo(26,-56,12,-80);x.lineTo(46,-80);x.quadraticCurveTo(56,-56,50,-34);x.fill();x.restore();
      g=x.createLinearGradient(0,215,0,H);g.addColorStop(0,'#e8c98a');g.addColorStop(0.35,'#cf9f5e');g.addColorStop(1,'#8d5a34');
      const surf=now/1300;x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.moveTo(-700,H+400);for(let i=-700;i<=W+700;i+=24)x.lineTo(i,211+Math.sin(i/90+surf)*5+Math.sin(surf)*4);x.lineTo(W+700,H+400);x.fill();
      x.fillStyle=g;x.beginPath();x.moveTo(-700,H+400);for(let i=-700;i<=W+700;i+=24)x.lineTo(i,219+Math.sin(i/90+surf)*4);x.lineTo(W+700,H+400);x.fill();
      x.fillStyle='rgba(90,48,20,.28)';for(const [a,b,r] of rocks)x.fillRect(a,b,r*1.6,r);
      palm(x,26,330,1.05,1,now);palm(x,W-22,340,1.1,-1,now);palm(x,-150,300,0.9,1,now);palm(x,W+160,310,0.95,-1,now);torch(x,96,262,now);torch(x,W-96,262,now);
      const dim=win.length?clamp((T-drum)/450,0,1)*0.6:0,late=dim?all.filter(w=>!fin(w)):all;
      late.sort((a,b)=>a.y-b.y).forEach(w=>chest(x,w,T,now,w.x,w.y,z));
      if(dim){x.fillStyle=`rgba(8,8,40,${dim})`;x.fillRect(-700,-400,W+1400,H+900);
        for(const w of [...win,last].filter(Boolean)){const a=win.includes(w)&&hot?0:0.55*dim/0.6,gg=x.createRadialGradient(w.x,w.y-z*0.4,8,w.x,w.y-z*0.4,z*1.7);gg.addColorStop(0,`rgba(255,224,130,${a})`);gg.addColorStop(1,'rgba(255,224,130,0)');x.fillStyle=gg;x.fillRect(w.x-z*1.7,w.y-z*2.1,z*3.4,z*3.4);}
        if(last)chest(x,last,T,now,last.x,last.y,z);}
      if(hot){const rays=im('sun-rays'),r=560+Math.sin(now/500)*20;x.save();x.globalAlpha=0.5*hot;x.globalCompositeOperation='lighter';x.translate(W/2,350);x.rotate(now/5000);if(ok(rays))x.drawImage(rays,-r,-r,r*2,r*2);x.restore();}
      const m=win.length,bs=Math.min(230,900/Math.max(1,m));
      win.forEach((w,i)=>{const u=ease((T-flood)/900),tx=W/2+(i-(m-1)/2)*bs*1.25,ty=462,s=mix(z,Math.max(z,bs),hot?u:0);
        if(hot){
          // the flag goes up behind the winner
          const up=back((T-flood-350)/800),fx=tx+s*0.62,fy=ty-20,hh=300*clamp(up,0,1.1);if(T>flood+350&&i===m-1){x.strokeStyle='#6e3d18';x.lineWidth=11;x.lineCap='round';x.beginPath();x.moveTo(fx,fy+20);x.lineTo(fx,fy-hh);x.stroke();
            const f=im('skull-flag'),fw=Math.min(300,(W/2+640-fx)*0.92),fh=fw*0.34;if(ok(f)&&up>0.3)for(let q=0;q<24;q++)x.drawImage(f,q*1024/24,0,1024/24+1,320,fx+q*fw/24,fy-hh+Math.sin(now/210-q*0.34)*6*(q/24),fw/24+1,fh);
            if(up>0.6&&m===1)face(x,w.p,fx+fw*0.62,fy-hh+fh*0.46+Math.sin(now/210-5)*4,fh*0.36);}}
        chest(x,w,T,now,mix(w.x,tx,hot?u:0),mix(w.y,ty,hot?u:0),s,true,hot?175*z/bs:0,u);});
      if(hot){sea??=ok(im('coin'))?heap(1400,170,34,SEA,5):null;const lift=ease((T-flood)/2000)*92;if(sea)for(const q of [-1400,0,1400])x.drawImage(sea,q-60,H-lift+Math.sin(now/700)*3,1400,170);
        for(let i=0;i<8;i++){const s=im('sparkle'),a=(now/900+i*0.37)%1,px=(i*331+Math.floor(now/900+i*0.37)*157)%W;x.globalAlpha=Math.sin(a*Math.PI);if(ok(s))x.drawImage(s,px-22,H-lift-10+(i%3)*18,44,44);}x.globalAlpha=1;
        if(now-rain>90&&T<flood+9000){rain=now;bits.burst(Math.random()*W,-60,2,40,null,{im:im('coin'),r:7,wide:6,T:2.2});}}
      bits.draw(x,dt);
      if(!hot)sign(x,zero?'谁都没有金子…':'谁的金子最多？','',Math.min(1,back(T/500)));
      else sign(x,win.length>1?'并列第一！':`${win[0].p.name} 赢了！`,`${fmt(win[0].p.score)} 金币`,back((T-flood)/500));
    }};
  };
  root.PirateResults={LIST,scene};
})(globalThis);
