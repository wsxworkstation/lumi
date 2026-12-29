/* 地板是岩浆 — the floor of lights for 闯关 (level mode), drawn by the program on top of the volcano (stage.js).
   window.LavaLed: draw(ctx, s, V, now, o) the floor and what is on it · over(…) what goes above the explorers.
   Tiles are small ready-made pictures (one per colour, with their glow), so 144 of them stay cheap on a phone. */
(()=>{
  'use strict';
  const G=window.LavaGame,V=window.LavaLevels,{COLS,ROWS,N,T,OX,OY,TEAMS}=V,FONT='"Noto Sans SC",system-ui,sans-serif';
  const FW=COLS*T,FH=ROWS*T;
  /* Codex's second set of pictures (twice the game's size). im() draws one round its middle; false while it has not loaded
     (or never does), and then the program's own drawing stands in. */
  const ART={};for(const k of ['eye-shut','eye-half','eye-open','eye-iris','giant-head','giant-head-hurt','giant-head-down','giant-arm','giant-fist','snake-head-a','snake-head-b','snake-body','snake-tail','switch-off','switch-on','stone','stone-new','laser-base','item-banana','item-boots','item-glove']){ART[k]=new Image();ART[k].src=`./img/${k}.png`;}
  const has=k=>ART[k].complete&&ART[k].naturalWidth>0;
  function im(ctx,k,x,y,z=1){if(!has(k))return false;const a=ART[k],w=a.naturalWidth/2*z,h=a.naturalHeight/2*z;ctx.drawImage(a,x-w/2,y-h/2,w,h);return true;}
  // a small dot font for numbers written with tiles
  const FONT5=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
  function digits(n){const on=new Set(),s=String(n),w=s.length*4-1,c0=Math.floor((COLS-w)/2);[...s].forEach((d,k)=>{for(let i=0;i<15;i++)if(FONT5[d][i]==='1')on.add(c0+k*4+i%3+(1+Math.floor(i/3))*COLS);});return on;}

  /* ── Tile pictures ── */
  const PAL={base:['#262244','#191630',0],blue:['#bff0ff','#1aa6ff',1],red:['#ffb08a','#ff1f3d',1],warn:['#ffe0a0','#ff8a1a',.8],green:['#d9ffd0','#2fe36a',.8],gold:['#fff6c8','#ffc52e',1],white:['#ffffff','#dff6ff',1],
    t1:['#c8e8ff',TEAMS[0].col,1],t2:['#fff6c8',TEAMS[1].col,1],t3:['#d9ffe2',TEAMS[2].col,1],t4:['#ffe0f6',TEAMS[3].col,1],stone:['#c9bfae','#7d7266',.25],violet:['#e6d4ff','#9a5cff',1],dark:['#15122a','#0f0d20',0]};
  let sp={s:0};const PAD=18;
  function sprites(s){
    if(sp.s&&Math.abs(sp.s-s)<0.005)return sp;sp={s};
    for(const [k,[a,b,g]] of Object.entries(PAL)){
      const c=document.createElement('canvas'),z=T+PAD*2;c.width=c.height=Math.ceil(z*s);const x=c.getContext('2d');x.scale(s,s);x.translate(PAD,PAD);
      if(g){x.shadowColor=b;x.shadowBlur=16*s*g;}
      const gr=x.createRadialGradient(T/2,T/2,3,T/2,T/2,T*0.62);gr.addColorStop(0,a);gr.addColorStop(g?0.75:1,b);gr.addColorStop(1,b);
      x.fillStyle=gr;x.beginPath();x.roundRect(3,3,T-6,T-6,9);x.fill();x.shadowBlur=0;
      x.strokeStyle=g?'rgba(255,255,255,.55)':'rgba(150,140,220,.22)';x.lineWidth=1.6;x.beginPath();x.roundRect(5,5,T-10,T-10,7);x.stroke();
      sp[k]=c;}
    // the dark steel tray the tiles sit in, with a lava-lit edge
    const c=document.createElement('canvas');c.width=Math.ceil((FW+60)*s);c.height=Math.ceil((FH+60)*s);const x=c.getContext('2d');x.scale(s,s);x.translate(30,30);
    x.shadowColor='#ff5a1a';x.shadowBlur=22*s;x.fillStyle='#120e22';x.beginPath();x.roundRect(-9,-9,FW+18,FH+18,14);x.fill();x.shadowBlur=0;
    x.strokeStyle='#ff8a3d';x.lineWidth=3;x.beginPath();x.roundRect(-9,-9,FW+18,FH+18,14);x.stroke();
    sp.tray=c;
    // all the unlit tiles in one picture
    const f=document.createElement('canvas');f.width=Math.ceil((FW+PAD*2)*s);f.height=Math.ceil((FH+PAD*2)*s);const y=f.getContext('2d');y.scale(s,s);
    for(let i=0;i<N;i++)y.drawImage(sp.base,V.col(i)*T,V.row(i)*T,T+PAD*2,T+PAD*2);sp.floor=f;
    return sp;
  }

  /* Tiles that have just gone out flash white and send a ring over the floor. */
  let seen={id:0,w:-1,got:''};const flash=new Map();
  function spot(L,got,now){
    if(seen.id!==L.id||seen.w!==L.w){seen={id:L.id,w:L.w,got};flash.clear();return;}
    if(got!==seen.got){for(let i=0;i<N;i++)if(V.has(got,i)&&!V.has(seen.got,i))flash.set(i,now);seen.got=got;}
    for(const [i,at] of flash)if(now-at>400)flash.delete(i);
  }

  function draw(ctx,s,S,now,o){
    const L=S.L,t=S.ct,P=sprites(s),live=V.live(L,t),lay=V.layout(L),h=V.heat(L,t),got=S.got||L.got;
    spot(L,got,now);
    const put=(k,i,a=1,z=1)=>{ctx.globalAlpha=a;const d=(T+PAD*2)*z,q=(T+PAD*2-d)/2;ctx.drawImage(P[k],OX+V.col(i)*T-PAD+q,OY+V.row(i)*T-PAD+q,d,d);};
    ctx.globalAlpha=1;ctx.drawImage(P.tray,OX-30,OY-30,FW+60,FH+60);ctx.drawImage(P.floor,OX-PAD,OY-PAD,FW+PAD*2,FH+PAD*2);
    const blink=Math.sin(now/70)>0?0.9:0.35,pulse=0.82+0.18*Math.sin(now/260);
    const sym=(i,txt,c='rgba(20,10,50,.75)',size=26)=>{ctx.globalAlpha=1;ctx.font=`900 ${size}px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(txt,V.cx(i),V.cy(i)+1);};
    if(L.st==='win'){   // rainbow rings from the middle
      const e=(t-L.ts)/1000,C=['t1','t3','gold','t4','violet'];for(let i=0;i<N;i++){const d=Math.hypot(V.col(i)-7.5,V.row(i)-4),w=e*9-d;if(w>0)put(C[Math.floor(w/1.6)%5],i,0.55+0.45*Math.sin(w*2));}
    }else if(L.st==='fail'){   // the lava runs in from the edges
      const e=(t-L.ts)/1000;for(let i=0;i<N;i++){const d=V.ring(i);if(e*3.2>d)put('red',i,G.clamp(e*3.2-d,0,1)*(0.75+0.25*Math.sin(now/180+i)));}
    }else if(L.gate){   // the door: it fills with light as the answers come in, then 3-2-1
      const left=L.op?L.op-t:0,[a,b]=L.gd||[0,1],f=Math.min(1,a/b),lit=Math.round(f*N);
      if(L.op){for(let i=0;i<N;i++)if(lay.blue[i]&&!V.has(got,i)&&L.lv!==4)put(L.lv===5?'t'+lay.blue[i]:'blue',i,0.28);for(const i of digits(Math.max(1,Math.ceil(left/1000))))put('gold',i,0.45+0.55*(left%1000)/1000);}
      else for(let i=0;i<N;i++){const r=ROWS-1-V.row(i),k=r*COLS+(r%2?COLS-1-V.col(i):V.col(i));
        if(k<lit)put('gold',i,0.62+0.25*Math.sin(now/240+k*0.35));else put('violet',i,0.16+0.12*Math.sin(now/500+V.col(i)*0.6));}
    }else if(!live){   // the level's number, then 3-2-1, written on the floor
      const left=L.t0-t,sec=Math.ceil(left/1000),num=left>3000?L.k:Math.max(1,sec),k=left>3000?'blue':'gold',a=left>3000?1:0.45+0.55*(left%1000)/1000;
      const w=(now/45)%40;for(let i=0;i<N;i++){const d=(V.col(i)+V.row(i))-w%26;if(d<0&&d>-3)put('violet',i,0.35);}
      for(const i of digits(num))put(k,i,a);
      if(L.lv===4)for(let r=0;r<ROWS;r++)put('green',lay.home+r*COLS,0.7);
      if(L.lv===8)zones(ctx,L,S,put,0.25);
      if(L.lv===11){for(let i=0;i<N;i++)if(lay.open[i])put(V.row(i)===0?'gold':'green',i,0.4);}
      if(L.lv===12)eyeball(ctx,L,t,now,false);
    }else{
      // a slow violet shimmer, so the floor is never dead
      for(let i=0;i<N;i++){const v=Math.sin(now/900+V.col(i)*0.7+V.row(i)*0.9);if(v>0.75&&!h[i])put('violet',i,(v-0.75)*0.5);}
      if(L.lv===4){
        const show=t>=L.wt-1200?V.pathLit(L,Math.max(t,L.wt)):null,run=(now/40)%lay.path.length;
        for(let r=0;r<ROWS;r++){put('green',lay.home+r*COLS,0.55);put('gold',lay.goal+r*COLS,0.6+0.4*Math.sin(now/200+r));}
        lay.path.forEach((i,k)=>{if(V.has(got,i))put('green',i,0.95);else if(show==='all')put(Math.abs(k-run)<1.5?'white':'blue',i,pulse);else if(show!=null&&k<=show&&k>show-5)put(k>show-1.5?'white':'blue',i,1-(show-k)/6);});
        for(const b of S.fx||[])if(b.k==='burn'&&t-b.at<2500)put('red',V.cellAt(b.x,b.y),1-(t-b.at)/2500);
      }else if(L.lv===6){
        const q=V.isle(L,t);if(q&&t>=q.s){const {z,safe,call,not}=V.isles(L,q.k),hot=t>=q.hot;for(let i=0;i<N;i++){if(z[i]&&(!hot||safe(i))&&t<q.end){put('t'+z[i],i,V.kt(L)<2&&z[i]===call?0.9+0.1*Math.sin(now/120):0.9);sym(i,TEAMS[z[i]-1].sym);}}}
      }else if(L.lv===8)zones(ctx,L,S,put,1);
      else if(L.lv===11){   // the way up: stones, the gold top, the lava underneath
        const top=V.lavaRow(L,t);
        for(let i=0;i<N;i++){const r=V.row(i);if(r===0)put('gold',i,0.7+0.3*Math.sin(now/200+V.col(i)));else if(r<top&&!h[i]){ctx.globalAlpha=1;const nw=L.xs?.includes(i);if(!im(ctx,nw?'stone-new':'stone',V.cx(i),V.cy(i)))put(nw?'t1':'stone',i,1);}}
        for(let c=0;c<COLS;c+=1)if(top>1&&top<=ROWS){const x=OX+(c+0.5)*T,y=OY+top*T+4+Math.sin(now/160+c*1.3)*5;ctx.globalAlpha=0.9;ctx.fillStyle='#ffb02e';ctx.beginPath();ctx.ellipse(x,y,T*0.55,8,0,0,7);ctx.fill();}
      }else if(L.lv===13){   // switches: gold while they wait, green with somebody on them
        const nd=V.needs(L),on=V.pressed(L,S.ps,t),sw=V.swAt(L,t),mv=V.movesIn(L,t);
        if(mv<3000){const nx=V.swAt(L,t+mv+20);for(let j=0;j<nd.length;j++){ctx.globalAlpha=0.5+0.4*Math.sin(now/90);ctx.strokeStyle='#ffd23f';ctx.lineWidth=5;ctx.setLineDash([10,8]);ctx.beginPath();ctx.roundRect(OX+V.col(nx[j])*T+7,OY+V.row(nx[j])*T+7,T-14,T-14,9);ctx.stroke();ctx.setLineDash([]);}}   // where they go next
        nd.forEach((v,j)=>{const i=sw[j],full=on[j]>=v;if(L.nx&&j>=L.nx)return;put(full?'green':'gold',i,full?1:mv<3000?blink:pulse,full?1:1+0.08*Math.sin(now/170+j));
          ctx.globalAlpha=!full&&mv<3000?blink:1;const pic=im(ctx,full?'switch-on':'switch-off',V.cx(i),V.cy(i));if(!pic){ctx.strokeStyle=full?'#eaffea':'#6b4300';ctx.lineWidth=4;ctx.beginPath();ctx.arc(V.cx(i),V.cy(i),21,0,7);ctx.stroke();}sym(i,v>1?`${Math.min(v,on[j])}/${v}`:full?'✓':L.nx?String(Math.floor(j/V.grp(L))+1):'!',full?(pic?'#eaffea':'#0b5c30'):'#6b4300',v>1?20:26);});
      }
      for(let i=0;i<N;i++)if(lay.blue[i]&&L.lv!==4&&!V.has(got,i)){
        const born=G.clamp((t-L.wt+700)/300,0,1);if(born<=0)continue;const b=lay.blue[i],mine=o.me?o.tm:0,dark=L.lv===5&&V.veiled(L,t);if(dark){put('violet',i,born*0.75);sym(i,'?','rgba(255,255,255,.9)',28);continue;}
        put(L.lv===5?'t'+b:'blue',i,born*(L.lv===5&&mine&&b!==mine?0.55:pulse),L.lv===5&&mine===b?1+0.05*Math.sin(now/150):1);
        if(L.lv===5)sym(i,TEAMS[b-1].sym,mine&&b!==mine?'rgba(20,10,50,.45)':'rgba(20,10,50,.85)',28);}
      for(let i=0;i<N;i++){const v=h[i];if(v===1)put('warn',i,blink);else if(v===2&&!(L.lv===10&&V.bossCell(i))&&!(L.lv===12&&V.eyeCell(i)))put('red',i,0.88+0.12*Math.sin(now/110+i*1.7));}
      if(L.nx){const n=V.needs(L).length;for(let j=L.nx;j<n;j++)sym(lay.sw[j],String(Math.floor(j/V.grp(L))+1),'rgba(255,255,255,.95)');}   // locked: its number, on red
      if(L.lv===8)zoneText(ctx,L,S);
    }
    for(const [i,at] of flash){const e=(now-at)/400;put('white',i,1-e,1+e*0.25);ctx.globalAlpha=(1-e)*0.7;ctx.strokeStyle='#8fe6ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(V.cx(i),V.cy(i),T*(0.4+e*1.3),0,7);ctx.stroke();}
    ctx.globalAlpha=1;
    if(L.lv===9&&(live||L.gate&&L.st==='go')){ctx.globalAlpha=live?1:0.4;for(const Sn of L.sn||[])snake(ctx,Sn,L.gate||t,now);ctx.globalAlpha=1;}
    if(L.lv===12&&live)eyeball(ctx,L,t,now,true);
    if(L.lv===10&&(L.st!=='win'||has('giant-head-down')&&!L.sk))giant(ctx,L,t,now,live);
  }

  /* Level 12: the volcano's eye in the middle of the floor. Open: the whole floor turns red and it stares about. */
  function eyeball(ctx,L,t,now,live){
    const x=OX+FW/2,y=OY+4.5*T,w=2*T-6,h=1.5*T-6,e=live?V.eye(L,t):{st:'shut',at:0,until:1e12},f=t-e.at;
    const lid=e.st==='open'?Math.min(1,f/160):e.st==='wake'?0.12+0.1*Math.abs(Math.sin(now/70)):Math.max(0,1-f/200)*(e.i?1:0);
    if(e.st==='open'){ctx.globalAlpha=0.16+0.08*Math.sin(now/120);ctx.fillStyle='#ff1f3d';ctx.fillRect(OX,OY,FW,FH);ctx.globalAlpha=1;
      const a=now/420;ctx.save();ctx.beginPath();ctx.rect(OX,OY,FW,FH);ctx.clip();ctx.fillStyle='rgba(255,220,120,.13)';for(const d of [0,Math.PI]){ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,FW,a+d-0.22,a+d+0.22);ctx.fill();}ctx.restore();}
    ctx.save();ctx.translate(x,y);
    if(has('eye-shut')&&has('eye-half')&&has('eye-open')&&has('eye-iris')){
      const g=ctx.createRadialGradient(0,0,70,0,0,e.st==='open'?190:160);g.addColorStop(0,e.st==='open'?'rgba(255,31,61,.75)':'rgba(255,122,26,.5)');g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.fillRect(-190,-190,380,380);
      if(e.st==='wake')ctx.translate(Math.sin(now/28)*2.5,0);
      if(e.st==='open'&&f>=80){ctx.fillStyle='#fff3c9';ctx.beginPath();ctx.ellipse(0,0,109,64,0,0,7);ctx.fill();
        ctx.save();ctx.beginPath();ctx.ellipse(0,0,109,64,0,0,7);ctx.clip();im(ctx,'eye-iris',Math.cos(now/420)*34,Math.sin(now/420)*8);ctx.restore();im(ctx,'eye-open',0,0);}
      else im(ctx,e.st==='shut'&&(f>90||!e.i)?'eye-shut':'eye-half',0,0);
      if(live&&e.st==='shut')zzz(ctx,now);
      ctx.restore();return;}
    ctx.shadowColor=e.st==='shut'?'#ff7a1a':'#ff1f3d';ctx.shadowBlur=e.st==='shut'?16:34;
    const g=ctx.createRadialGradient(0,-10,10,0,0,w);g.addColorStop(0,'#7a3a2c');g.addColorStop(1,'#2a1112');ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-w,-h,w*2,h*2,60);ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle='#ff8a3d';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle='rgba(255,140,50,.75)';ctx.lineWidth=3;for(const [a,b,c,d] of [[-104,-62,-84,-44],[100,-66,82,-46],[-108,54,-82,42],[104,58,84,40]]){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();}
    const ew=w-22,eh=(h-22)*lid;
    ctx.save();ctx.beginPath();ctx.moveTo(-ew,0);ctx.quadraticCurveTo(0,-eh*2,ew,0);ctx.quadraticCurveTo(0,eh*2,-ew,0);ctx.clip();
    if(lid>0.02){ctx.fillStyle='#fff3c9';ctx.fillRect(-ew,-h,ew*2,h*2);const px=Math.cos(now/420)*34,py=Math.sin(now/420)*10,ir=ctx.createRadialGradient(px,py,4,px,py,46);ir.addColorStop(0,'#ffe066');ir.addColorStop(0.5,'#ff6a1a');ir.addColorStop(1,'#c21010');
      ctx.fillStyle=ir;ctx.beginPath();ctx.arc(px,py,46,0,7);ctx.fill();ctx.fillStyle='#1b0505';ctx.beginPath();ctx.ellipse(px,py,11,38,0,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px-16,py-18,7,0,7);ctx.fill();}
    ctx.restore();
    ctx.strokeStyle='#ffb02e';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-ew,0);ctx.quadraticCurveTo(0,lid>0.02?-eh*2:26,ew,0);if(lid>0.02)ctx.quadraticCurveTo(0,eh*2,-ew,0);ctx.stroke();
    if(live&&e.st==='shut')zzz(ctx,now);
    ctx.restore();
  }
  function zzz(ctx,now){ctx.font=`900 26px ${FONT}`;ctx.textAlign='center';ctx.fillStyle='rgba(255,225,170,.8)';const z=(now/900)%3;for(let i=0;i<3;i++)if(z>i)ctx.fillText('z',60+i*18,-34-i*13);}

  /* Level 8: the answers, each over its own part of the floor. */
  function wrap(ctx,txt,w,max){const out=[];let line='';for(const ch of String(txt)){if(ch==='\n'||ctx.measureText(line+ch).width>w){const sp=line.lastIndexOf(' ');if(ch!==' '&&ch!=='\n'&&sp>line.length*0.4){out.push(line.slice(0,sp));line=line.slice(sp+1)+ch;}else{out.push(line);line=ch.trim();}}else line+=ch;}
    if(line)out.push(line);if(out.length>max){out.length=max;out[max-1]=out[max-1].slice(0,-1)+'…';}return out;}
  function zones(ctx,L,S,put,a){
    if(!L.q)return;const k=L.q[1],C=['t4','t1','t2','t3','violet'];
    for(let i=0;i<N;i++){const z=V.zoneOf(i,k);if(!z)continue;const edge=V.col(i)===0||V.zoneOf(i-1,k)!==z;put(L.an===z?'green':C[z-1],i,a*(L.an&&L.an!==z?0.15:L.an===z?1:0.42+(edge?0.1:0)));}
  }
  function zoneText(ctx,L,S){
    if(!L.q)return;const k=L.q[1];
    const q=S.quiz;for(let z=1;z<=k;z++){let c0=-1,c1=0;for(let c=0;c<COLS;c++)if(V.zoneOf(c,k)===z){if(c0<0)c0=c;c1=c;}
      const x=OX+(c0+c1+1)/2*T,w=(c1-c0+1)*T-16;ctx.globalAlpha=L.an&&L.an!==z?0.35:1;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
      ctx.font=`900 84px "Bungee",${FONT}`;ctx.strokeStyle='rgba(18,14,34,.85)';ctx.lineWidth=12;ctx.fillStyle='#fff';ctx.strokeText('ABCDE'[z-1],x,OY+72);ctx.fillText('ABCDE'[z-1],x,OY+72);
      if(q){const f=Math.max(24,15/S.k);ctx.font=`900 ${f}px ${FONT}`;ctx.lineWidth=f/4;wrap(ctx,q.options[z-1],w,5).forEach((l,j)=>{ctx.strokeText(l,x,OY+142+j*f*1.2);ctx.fillText(l,x,OY+142+j*f*1.2);});}}
    ctx.globalAlpha=1;
  }

  /* The lava snake: plates of hot rock that slide from tile to tile, a head with eyes. */
  function snake(ctx,Sn,t,now){
    const f=(t-Sn.t0)/Sn.ms;if(f<0)return;const at=u=>{const a=G.clamp(Math.floor(u),0,Sn.c.length-1),b=Math.min(a+1,Sn.c.length-1),e=G.clamp(u-a,0,1);return [V.cx(Sn.c[a])+(V.cx(Sn.c[b])-V.cx(Sn.c[a]))*e,V.cy(Sn.c[a])+(V.cy(Sn.c[b])-V.cy(Sn.c[a]))*e];};
    const pics=['snake-head-a','snake-head-b','snake-body','snake-tail'].every(has);
    for(let j=V.SNAKE-1;j>=0;j-=0.5){const u=f-0.5-j;if(u<0)continue;const [x,y]=at(u),r=j===0?30:27-j*1.9;
      if(pics){const [bx,by]=at(u+0.6);ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(by-y,bx-x)||0);
        im(ctx,j===0?(Math.sin(now/130)>0?'snake-head-b':'snake-head-a'):j===V.SNAKE-1?'snake-tail':'snake-body',0,0,j===0?1.1:r/27*(j===V.SNAKE-1?1.3:1.1));ctx.restore();continue;}
      const g=ctx.createRadialGradient(x-r*0.3,y-r*0.4,2,x,y,r);g.addColorStop(0,'#ffe08a');g.addColorStop(0.35,'#ff7a1a');g.addColorStop(1,'#7a1208');
      ctx.fillStyle=g;ctx.strokeStyle='#2a0806';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.stroke();
      if(j===0){const [bx,by]=at(u+0.6),a=Math.atan2(by-y,bx-x)||0;ctx.save();ctx.translate(x,y);ctx.rotate(a);
        const jaw=5+5*Math.sin(now/90);ctx.fillStyle='#2a0806';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(33,-jaw);ctx.lineTo(33,jaw);ctx.fill();ctx.fillStyle='#fff';for(const d of [-1,1]){ctx.beginPath();ctx.moveTo(24,d*jaw*0.8);ctx.lineTo(30,d*jaw*0.95);ctx.lineTo(26,d*jaw*0.1);ctx.fill();}
        for(const d of [-1,1]){ctx.fillStyle='#fff7c2';ctx.beginPath();ctx.arc(2,d*13,8,0,7);ctx.fill();ctx.fillStyle='#2a0806';ctx.beginPath();ctx.ellipse(5,d*13,2.4,6,0,0,7);ctx.fill();ctx.strokeStyle='#2a0806';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-6,d*22);ctx.lineTo(10,d*17);ctx.stroke();}
        ctx.restore();}}
  }

  /* The lava giant, waist-deep behind the top of the floor: it glows hotter as it weakens; its fists fall where it says. */
  let bossHp=0,hitAt=-1e9;
  function giant(ctx,L,t,now,live){
    const x=OX+FW/2,y=OY+66,[hp,max]=L.b||[1,1],hurt=1-hp/max,s=live&&V.slam(L,t),up=s?(s.hot?0:s.k):0,sway=Math.sin(now/700)*5;
    if(hp<bossHp)hitAt=now;bossHp=hp;const hit=now-hitAt<140;
    ctx.save();ctx.translate(x+(hit?(Math.random()-0.5)*8:0),y+sway-up*14);
    if(L.st==='fail')ctx.scale(1.15,1.15);
    const pics=['giant-head','giant-head-hurt','giant-head-down','giant-arm'].every(has),down=L.st==='win';
    if(pics){const g=ctx.createRadialGradient(0,0,60,0,0,210);g.addColorStop(0,`rgba(255,74,16,${down?0.15:0.4+0.35*hurt})`);g.addColorStop(1,'rgba(255,74,16,0)');ctx.fillStyle=g;ctx.fillRect(-210,-130,420,340);
      for(const d of [-1,1]){ctx.save();ctx.scale(d,1);ctx.translate(74,26);ctx.rotate(down?0.5:0.12+Math.sin(now/500+d)*0.05-up*0.75);im(ctx,'giant-arm',(192-40)/2*0.85,0,0.85);ctx.restore();}
      if(down)ctx.rotate(Math.sin(now/260)*0.09);const z=1+(hit?0.06:0);im(ctx,down?'giant-head-down':hurt>0.6||hit?'giant-head-hurt':'giant-head',0,-8,z);}
    else{
    ctx.shadowColor='#ff4a10';ctx.shadowBlur=34;
    // shoulders and arms
    for(const d of [-1,1]){ctx.save();ctx.scale(d,1);ctx.fillStyle='#3a1a18';ctx.beginPath();ctx.moveTo(70,34);ctx.lineTo(120,-6);ctx.lineTo(186,14-up*50);ctx.lineTo(204,54-up*96);ctx.lineTo(168,62-up*80);ctx.lineTo(120,58);ctx.closePath();ctx.fill();
      ctx.fillStyle='#51241d';ctx.beginPath();ctx.arc(192,48-up*92,34,0,7);ctx.fill();ctx.strokeStyle='#ff9a3d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(110,20);ctx.lineTo(140,26);ctx.lineTo(158,18-up*30);ctx.moveTo(180,40-up*92);ctx.lineTo(196,54-up*92);ctx.lineTo(210,44-up*92);ctx.stroke();ctx.restore();}
    // the head: a block of rock
    const g=ctx.createLinearGradient(0,-80,0,62);g.addColorStop(0,'#6b3227');g.addColorStop(1,'#2a1112');ctx.fillStyle=hit?'#ffe9c2':g;
    ctx.beginPath();ctx.moveTo(-92,-30);ctx.lineTo(-64,-76);ctx.lineTo(-20,-66);ctx.lineTo(8,-84);ctx.lineTo(58,-72);ctx.lineTo(94,-26);ctx.lineTo(84,44);ctx.lineTo(40,64);ctx.lineTo(-44,64);ctx.lineTo(-86,42);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle=`rgba(255,${Math.round(150+70*hurt)},50,${0.55+0.45*hurt})`;ctx.lineWidth=3+hurt*5;ctx.beginPath();ctx.moveTo(-64,-76);ctx.lineTo(-48,-50);ctx.lineTo(-62,-34);ctx.moveTo(8,-84);ctx.lineTo(0,-56);ctx.lineTo(14,-40);ctx.lineTo(4,-26);ctx.moveTo(94,-26);ctx.lineTo(70,-12);ctx.moveTo(-86,42);ctx.lineTo(-62,30);ctx.moveTo(62,56);ctx.lineTo(52,34);ctx.stroke();
    // eyes and mouth
    ctx.shadowColor='#ffd23f';ctx.shadowBlur=18;ctx.fillStyle=hurt>0.7?'#ffffff':'#ffe066';for(const d of [-1,1]){ctx.beginPath();ctx.moveTo(d*14,-8);ctx.lineTo(d*60,-24);ctx.lineTo(d*56,2);ctx.lineTo(d*20,8);ctx.closePath();ctx.fill();}
    ctx.shadowBlur=0;ctx.fillStyle='#2a0806';for(const d of [-1,1]){ctx.beginPath();ctx.arc(d*36+sway*0.6,-5,6,0,7);ctx.fill();}
    const mo=8+up*20+(hit?8:0);ctx.fillStyle='#ff6a1a';ctx.beginPath();ctx.moveTo(-44,24);ctx.lineTo(44,24);ctx.lineTo(34,24+mo);ctx.lineTo(-34,24+mo);ctx.closePath();ctx.fill();ctx.fillStyle='#2a1112';for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(i*13-5,24);ctx.lineTo(i*13+5,24);ctx.lineTo(i*13,24+mo*0.55);ctx.fill();}}
    ctx.restore();
    if(s)for(const f of s.fists){const fx=V.cx(f),fy=V.cy(f),fall=s.hot?1:Math.max(0,(s.k-0.75)*4),r=78;
      ctx.fillStyle=`rgba(0,0,0,${0.15+0.35*s.k})`;ctx.beginPath();ctx.arc(fx,fy,r*(0.35+0.5*s.k),0,7);ctx.fill();
      if(fall>0){const z=(1-fall)*360;if(im(ctx,'giant-fist',fx,fy-z,1.2))continue;ctx.fillStyle='#51241d';ctx.strokeStyle='#ff9a3d';ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(fx-56,fy-52-z,112,100,30);ctx.fill();ctx.stroke();ctx.lineWidth=4;for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(fx+i*27,fy-46-z);ctx.lineTo(fx+i*27,fy-6-z);ctx.stroke();}}}
  }

  /* Above the explorers: lasers, bubbles, whose colour is whose. */
  function over(ctx,s,S,now,spots,o){
    const L=S.L,t=S.ct,live=V.live(L,t),still=!!L.gate&&L.st==='go';
    if(L.lv===7&&(live||still||L.st==='intro'))for(const f of V.fans(L,Math.max(L.gate||t,L.t0))){
      if(still)f.on=false;if(live||still)for(const a of f.a){const x=f.x+Math.cos(a)*f.r,y=f.y+Math.sin(a)*f.r;ctx.lineCap='round';for(const [w,c] of f.on?[[20,'rgba(255,30,80,.28)'],[9,'rgba(255,60,90,.85)'],[3,'#fff']]:[[3,'rgba(255,120,140,.5)']]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(x,y);ctx.stroke();}
        if(f.on){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,5+2*Math.sin(now/50),0,7);ctx.fill();}}
      if(im(ctx,'laser-base',f.x,f.y,1.1))continue;
      ctx.fillStyle='#2b2550';ctx.strokeStyle='#ff5c7a';ctx.lineWidth=4;ctx.beginPath();ctx.arc(f.x,f.y,17,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#ff5c7a';ctx.beginPath();ctx.arc(f.x,f.y,7,0,7);ctx.fill();}
    for(const [p,at] of spots){
      if(p.out)continue;const safe=p.bub||p.must||live&&(p.prot||0)>t;
      if(safe){const a=p.bub||p.must?0.9:0.35+0.5*Math.abs(Math.sin(now/130));ctx.strokeStyle=`rgba(190,245,255,${a})`;ctx.fillStyle=`rgba(120,220,255,${a*0.18})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(at.x,at.y,at.R+9,0,7);ctx.fill();ctx.stroke();
        if(p.bub||p.must){ctx.font=`900 18px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.strokeStyle='#2a0a3a';ctx.lineWidth=4;ctx.strokeText('?',at.x+at.R+8,at.y-at.R);ctx.fillText('?',at.x+at.R+8,at.y-at.R);}}
      if(L.lv===5){const M=TEAMS[V.tmOf(L,p.tm||1,L.gate||t)-1];ctx.strokeStyle=M.col;ctx.lineWidth=5;ctx.beginPath();ctx.arc(at.x,at.y,at.R+3,0,7);ctx.stroke();ctx.fillStyle=M.col;ctx.strokeStyle='#120e22';ctx.lineWidth=3;ctx.font=`900 20px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(M.sym,at.x+at.R+7,at.y+at.R);ctx.fillText(M.sym,at.x+at.R+7,at.y+at.R);}
      if((L.lv===4||L.lv===11)&&p.done){ctx.font=`900 20px ${FONT}`;ctx.textAlign='center';ctx.fillStyle='#ffd23f';ctx.fillText('✓',at.x+at.R+8,at.y);}
    }
  }
  window.LavaLed={draw,over,im};
})();
