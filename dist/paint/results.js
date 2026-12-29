/* 喷漆大作战 — how the end is shown. The whole floor from above: a line sweeps over it, every painted square flies into its
   team's can; then the game's points fill the cans, neck and neck; the winners run along the wall and spray all of it in
   their colour. Also this game's prizes. results-kit.js does the pages. */
(root=>{
  'use strict';
  const K=root.ResultsKit,{clamp,mix,ease,back,label}=K,W=1280,H=580,DISP='"ZCOOL QingKe HuangYou","Noto Sans SC",sans-serif',INK='#1b1830';
  const LIST={
    cells:{ico:'🎨',name:'涂鸦大师',v:p=>p.cells,min:20,say:n=>`涂了 ${n} 格`},
    steal:{ico:'😎',name:'抢地王',v:p=>p.steals,min:5,say:n=>`从别队抢来 ${n} 格`},
    power:{ico:'💣',name:'道具王',v:p=>p.powers,min:2,say:n=>`拿到 ${n} 个道具`},
    brain:{ico:'🧠',name:'颜料大王',v:p=>p.right,min:3,say:n=>`答对 ${n} 题`},
    first:{ico:'🎯',name:'一喷就中',v:p=>p.firstOk,min:3,say:n=>`${n} 题第一次就答对`},
    never:{ico:'💪',name:'不放弃',v:p=>p.fixed,say:n=>`错了再来，订正 ${n} 题`}};
  const P=()=>root.PaintGame,S=()=>root.PaintStage,team=t=>P().C.TEAMS[t],h=(i,k)=>Math.abs(Math.sin(i*k+k)*43758.5)%1;
  const man=(x,p,px,py,k,now,o={})=>{x.save();x.translate(px,py);x.scale(k,k);S().sprayer(x,{x:0,y:-12,team:p.team,seq:p.seq,name:'',mv:!!o.mv,fx:o.fx??0,fy:o.fx?0:1,paint:1},now);x.restore();};
  /* The face as a small picture for lists and cards. */
  function face(p){const cv=document.createElement('canvas');cv.width=cv.height=160;man(cv.getContext('2d'),p,80,150,2.75,0);return cv.toDataURL();}
  const copy=(cv,w,hh)=>{const c=document.createElement('canvas');c.width=w;c.height=hh;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,w,hh);return c;};
  function bricks(){const c=document.createElement('canvas');c.width=1900;c.height=1000;const x=c.getContext('2d');x.fillStyle='#4b3f5e';x.fillRect(0,0,1900,1000);
    for(let r=0,n=0;r<27;r++)for(let i=-1;i<21;i++,n++){const g=h(n,12.9);x.fillStyle=['#8a6f8f','#7f6687','#957a97','#77607f','#8d7590'][Math.floor(g*5)];x.fillRect(i*96+(r%2?48:0)+3,r*38+3,90,32);x.fillStyle='rgba(255,255,255,.1)';x.fillRect(i*96+(r%2?48:0)+3,r*38+3,90,3);}
    return c;}
  /* a spray can standing on (px,py), w wide; fill 0–1 shows how full */
  function can(x,px,py,w,hh,T,fill,now){const a=px-w/2,b=py-hh,r=w*.16;x.save();x.lineWidth=5;x.strokeStyle=INK;x.lineJoin='round';
    x.fillStyle='rgba(27,24,48,.4)';x.beginPath();x.ellipse(px+8,py+2,w*.62,12,0,0,7);x.fill();
    x.fillStyle='#fff';x.fillRect(px-w*.09,b-w*.4,w*.18,w*.16);x.strokeRect(px-w*.09,b-w*.4,w*.18,w*.16);
    x.fillStyle=T.color;x.beginPath();x.moveTo(px-w*.26,b-w*.24);x.lineTo(px+w*.26,b-w*.24);x.lineTo(px+w*.42,b+3);x.lineTo(px-w*.42,b+3);x.closePath();x.fill();x.stroke();
    x.beginPath();x.roundRect(a,b,w,hh,r);x.fillStyle='#efeaf6';x.fill();x.save();x.clip();
    const top=py-(hh-8)*clamp(fill,0,1);x.fillStyle=T.color;x.beginPath();x.moveTo(a-5,py+5);for(let i=0;i<=16;i++)x.lineTo(a+w*i/16,top+Math.sin(i*.9+now/170)*4);x.lineTo(a+w+5,py+5);x.fill();
    x.fillStyle='rgba(255,255,255,.35)';x.fillRect(a+w*.12,b,w*.1,hh);x.fillStyle='rgba(27,24,48,.12)';x.fillRect(a+w*.8,b,w*.2,hh);x.restore();
    x.beginPath();x.roundRect(a,b,w,hh,r);x.stroke();x.restore();}

  /* e: {grid (the last floor), nt, scores, counts, free, win (−1: a draw), stopped, players:[{name,team,seq,cells}] most first} */
  const scene=e=>(at,sfx)=>{
    const nt=e.nt,top=Math.max(...e.scores),any=top>0,wins=e.win>=0?[e.win]:e.scores.map((s,t)=>t).filter(t=>e.scores[t]===top),bits=K.bits(),{COLS,ROWS,CELL,OX,OY}=P().C;
    const CNT=900,SW=2700,CANS=CNT+SW+900,FILL=CANS+600,TOP=FILL+4200,SPR=1700,SAY=TOP+SPR;
    at(100,()=>sfx('event'));if(any){for(let i=0;i<11;i++)at(CNT+i*250,()=>sfx('pick'));at(FILL,()=>sfx('fill'));for(let i=0;i<15;i++)at(FILL+200+i*(320-i*6),()=>sfx('count'));at(TOP,()=>sfx('bomb'));at(TOP+300,()=>sfx('roller'));at(SAY,()=>sfx('win'));at(SAY+60,()=>sfx('bonk'));}
    try{document.fonts?.load(`400 60px ${DISP}`,'粉蓝绿队赢了领先平手！');}catch{}
    const wall=bricks(),FW=800,FH=450,fk=FW/1200,floor=copy(S().background(fk*2,1).cv,FW*2,FH*2),over=copy(S().overlay(fk*2,1,nt).cv,FW*2,FH*2);
    const grid=new Uint8Array(e.grid),N=grid.length,pad=new Set();P().C.PADS[nt].forEach(([c,r,w,hh])=>{for(let y=r;y<r+hh;y++)for(let i=c;i<c+w;i++)pad.add(y*COLS+i);});
    // when each painted square leaves: a line sweeps from left to right, a little ragged
    const cells=[];for(let i=0;i<N;i++)if(grid[i]&&!pad.has(i))cells.push({i,t:grid[i]-1,at:CNT+(i%COLS)/COLS*(SW-250)+h(i,3.7)*250});cells.sort((a,b)=>a.at-b.at);
    const tot=e.counts.map((_,t)=>Math.max(1,cells.filter(c=>c.t===t).length)),got=e.counts.map(()=>0);let gone=0,flying=[];
    const cx=t=>nt===2?[985,1155][t]:[935,1070,1205][t],CW=nt===2?120:100;
    // the points: every can has its own unsteady way up, so the lead changes hands
    const way=(t,k)=>k>=1?1:clamp(k+Math.sin(k*Math.PI*(2.2+t*.7)+t*2.4)*.13*Math.sin(k*Math.PI),0,1);
    // the wall painting: the winners run in rows, each leaves a stripe
    const crew=e.players.filter(p=>wins.includes(p.team));const rows=8,runners=[...Array(rows)].map((_,i)=>{const t=wins[i%wins.length],mine=crew.filter(p=>p.team===t);return {...(mine[Math.floor(i/wins.length)%Math.max(1,mine.length)]||{team:t,seq:i,name:''}),y:-60+i*100,dir:i%2?-1:1,late:h(i,7.1)*330};});
    const paint=document.createElement('canvas');paint.width=950;paint.height=590;const px=paint.getContext('2d');let done=runners.map(()=>-1);
    const pos=(r,T)=>{const k=clamp((T-TOP-r.late)/(SPR-330),0,1);return r.dir>0?mix(-340,W+340,k):mix(W+340,-340,k);};
    const T0=e.win>=0?team(e.win):null,big=e.stopped?(T0?`${T0.zh}领先！`:'平手！'):T0?`${T0.zh}赢了！`:'平手！';
    return {len:any?SAY+1700:2400,draw(x,T,now,dt){
      x.drawImage(wall,-310,-210);
      const gone2=any?ease((T-CANS)/700):0;
      if(gone2<1){
        // 1. the floor from above, on a big sheet stuck to the wall
        const inn=back(T/550),fx=36+(FW/2),fy=292;x.save();x.translate(fx-gone2*1100,fy);x.scale(inn,inn);x.rotate(-.012);x.fillStyle='rgba(27,24,48,.45)';x.fillRect(-FW/2-4,-FH/2+2,FW+22,FH+24);x.fillStyle='#fff';x.fillRect(-FW/2-12,-FH/2-12,FW+24,FH+24);x.strokeStyle=INK;x.lineWidth=5;x.strokeRect(-FW/2-12,-FH/2-12,FW+24,FH+24);
        x.beginPath();x.rect(-FW/2,-FH/2,FW,FH);x.clip();x.translate(-FW/2,-FH/2);
        while(any&&gone<cells.length&&cells[gone].at<=T){const c=cells[gone++];grid[c.i]=0;if(T-c.at<600)flying.push(c);else got[c.t]++;}
        x.drawImage(floor,0,0,FW,FH);x.save();x.beginPath();x.rect(OX*fk,OY*fk,COLS*CELL*fk,ROWS*CELL*fk);x.clip();x.globalAlpha=.93;x.drawImage(S().paintLayer(grid),OX*fk,OY*fk,COLS*CELL*fk,ROWS*CELL*fk);x.restore();x.drawImage(over,0,0,FW,FH);
        const sw=(T-CNT)/(SW-250);if(any&&sw>0&&sw<1.02){const lx=(OX+sw*COLS*CELL)*fk,g=x.createLinearGradient(lx-70,0,lx+8,0);g.addColorStop(0,'rgba(255,225,77,0)');g.addColorStop(1,'rgba(255,225,77,.75)');x.fillStyle=g;x.fillRect(lx-70,0,78,FH);}
        x.restore();
        label(x,'最后的地板，数一数！',436-gone2*1100,46,34,{fill:'#ffe14d',edge:INK,font:DISP,w:400,line:9});
      }
      if(any&&T<TOP+500){
        // 2. the cans: first the squares counted, then the points of the whole game
        const k=ease((T-CANS)/700),run=clamp((T-FILL)/(TOP-FILL-500),0,1),out=ease((T-TOP)/450);
        if(k>0){x.globalAlpha=1-out;label(x,'整局的分数：占得越久越多',640,54,38,{fill:'#ffe14d',edge:INK,font:DISP,w:400,line:9});x.globalAlpha=1;}
        for(let t=0;t<nt;t++){const TT=team(t),bx=mix(cx(t),nt===2?[430,850][t]:[300,640,980][t],k),w=mix(CW,168,k),hh=mix(250,300,k),sit=mix(470,480,k),v=way(t,run),amp=run>0&&run<1?run*5:0,dx=Math.sin(now/27+t*2)*amp;
          const f=k>0?mix(got[t]/e.free,v*e.scores[t]/top*.96,Math.min(1,k)):got[t]/e.free;x.save();x.globalAlpha=1-out;can(x,bx+dx,sit,w,hh,TT,f,now);
          label(x,TT.zh,bx,sit+48,mix(34,44,k),{fill:TT.color,edge:INK,font:DISP,w:400,line:9});
          const n=k>=1||T>CANS+250?Math.round(v*e.scores[t]).toLocaleString():Math.round(got[t]/tot[t]*e.counts[t]/e.free*100)+'%';label(x,n,bx+dx,sit-hh/2+16,mix(nt===2?40:34,48,k),{fill:'#fff',edge:INK,line:10});x.restore();}
      }
      // squares on their way
      flying=flying.filter(c=>{const k=(T-c.at)/520;if(k>=1){got[c.t]++;return false;}const a=36+(OX+(c.i%COLS+.5)*CELL)*fk,b=67+(OY+(Math.floor(c.i/COLS)+.5)*CELL)*fk,q=k*k,X=mix(a,cx(c.t),q),Y=mix(b,215,q)-Math.sin(k*Math.PI)*70,s=mix(17,9,k);
        x.fillStyle=team(c.t).color;x.strokeStyle=INK;x.lineWidth=1.5;x.save();x.translate(X,Y);x.rotate(k*5);x.fillRect(-s/2,-s/2,s,s);x.strokeRect(-s/2,-s/2,s,s);x.restore();return true;});
      if(!any&&T>900)label(x,'地板还是干净的！',436,310,60,{fill:'#fff',edge:INK,font:DISP,w:400,line:12});
      // 3. the winners spray the wall
      if(any&&T>=TOP){
        runners.forEach((r,i)=>{const X=(pos(r,T)+340)/1960*950,Y=(r.y+160)/900*590;if(done[i]<0)done[i]=r.dir>0?0:950;const c=team(r.team);let a=done[i];const step=r.dir*7;while(r.dir>0?a<=X:a>=X){for(let j=0;j<5;j++){const s=h(a+j,i+1.3);px.globalAlpha=j?.8:.95;px.fillStyle=s>.985?c.light:c.color;px.beginPath();px.arc(a+(h(a,j+2)-.5)*14,Y+(h(a+j,i+4.4)-.5)*46,13+s*13,0,7);px.fill();}
            if(h(a,i+8.8)>.72){px.globalAlpha=.6;px.fillStyle=c.color;px.beginPath();px.arc(a+h(a,2.2)*30-15,Y+(h(a,6.1)-.5)*96,2+h(a,3.3)*3,0,7);px.fill();}a+=step;}done[i]=a;});
        x.drawImage(paint,-340,-160,1960,900);
        x.save();x.globalCompositeOperation='multiply';x.globalAlpha=.16;x.drawImage(wall,-310,-210);x.restore();
        if(T<SAY+200)for(const r of runners){const X=pos(r,T);man(x,r,X,r.y+40,2,now,{mv:true,fx:r.dir});const c=team(r.team);x.fillStyle=c.light;for(let j=0;j<8;j++){x.globalAlpha=.5;x.beginPath();x.arc(X-r.dir*(20+Math.random()*50),r.y-10+(Math.random()-.5)*60,2+Math.random()*6,0,7);x.fill();}x.globalAlpha=1;}
      }
      // 4. the big words, the points, the crew
      if(any&&T>=SAY){const u=T-SAY,z=u<260?mix(2.4,1,ease(u/260)):1+Math.max(0,1-(u-260)/500)*.05*Math.sin(u/45),flash=1-u/300;
        x.save();x.translate(640,222);x.rotate(-.045);x.scale(z,z);const c=wins.length===1?team(wins[0]):{dark:INK,color:INK};
        x.font=`400 170px ${DISP}`;x.textAlign='center';x.lineJoin='round';for(let i=14;i>0;i-=2){x.lineWidth=30;x.strokeStyle=INK;x.strokeText(big,i,i+38);}
        x.lineWidth=30;x.strokeText(big,0,38);x.lineWidth=12;x.strokeStyle=c.dark;x.strokeText(big,0,38);const g=x.createLinearGradient(0,-90,0,50);g.addColorStop(0,'#fff');g.addColorStop(.55,'#fff');g.addColorStop(1,'#ffe14d');x.fillStyle=g;x.fillText(big,0,38);
        // paint runs down from the letters
        x.fillStyle='#ffe14d';for(let i=0;i<6;i++){const wd=x.measureText(big).width*.42,a=-wd+i*wd/3+h(i,4.4)*20,l=ease((u-300-i*90)/1800)*(22+h(i,2.9)*46);if(l>0&&wins.length){x.strokeStyle=INK;x.lineWidth=5;x.beginPath();x.roundRect(a-5,48,10,l,5);x.stroke();x.fill();}}
        x.restore();
        // stickers with the points
        const order=e.scores.map((s,t)=>t).sort((a,b)=>e.scores[b]-e.scores[a]);order.forEach((t,i)=>{const s=back((u-450-i*220)/350);if(s<=0)return;const C=team(t),w=nt===2?330:290;x.save();x.translate(640+(i-(nt-1)/2)*(w+28),370);x.rotate((i%2?1:-1)*.025);x.scale(s,s);x.fillStyle='rgba(27,24,48,.45)';x.beginPath();x.roundRect(-w/2+7,-31,w,76,16);x.fill();x.fillStyle='#fff';x.strokeStyle=INK;x.lineWidth=5;x.beginPath();x.roundRect(-w/2,-38,w,76,16);x.fill();x.stroke();x.fillStyle=C.color;x.beginPath();x.roundRect(-w/2+9,-29,96,58,10);x.fill();
          label(x,C.zh,-w/2+57,13,34,{fill:'#fff',edge:INK,font:DISP,w:400,line:6});label(x,e.scores[t].toLocaleString(),w/2-18,7,38,{fill:INK,line:0,align:'right'});label(x,`最后占地 ${Math.round(e.counts[t]/e.free*100)}%`,w/2-18,28,15,{fill:'#5d5870',line:0,align:'right',w:700});x.restore();});
        // the crew cheers along the bottom
        const show=crew.slice(0,12),gap=Math.min(120,1160/Math.max(1,show.length));show.forEach((p,i)=>{const s=back((u-700-i*60)/300);if(s<=0)return;const X=640+(i-(show.length-1)/2)*gap,j=Math.abs(Math.sin(now/210+i*.8))*16;x.fillStyle='rgba(27,24,48,.35)';x.beginPath();x.ellipse(X,542,30,8,0,0,7);x.fill();man(x,p,X,542-j,2*s,now);label(x,p.name,X,568,17,{fill:'#fff',edge:INK,line:5,max:gap-6});});
        if(bits.n!==1){bits.n=1;for(const q of [220,640,1060])bits.burst(q,300,44,560,wins.length===1?[c.color,c.light,'#fff','#ffe14d']:['#ff2e88','#1e9bff','#86e10e','#ffe14d'],{r:4,g:480,T:1.8,wide:2.4});}
        if(flash>0){x.fillStyle=`rgba(255,255,255,${flash*.6})`;x.fillRect(-700,-400,W+1400,H+900);}
      }
      bits.draw(x,dt);
    }};
  };
  root.PaintResults={LIST,scene,face};
})(globalThis);
