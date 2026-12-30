/* 第 13 楼 FLOOR 13: rules only (no drawing, no sound), so tests can play it in Node.
   Second version (2026-12-30; the first one, standing in the lift and shutting the door, was boring): the student walks
   out of the lift in first person with a torch, finds 3 lift parts in a dark toy department where ONE toy is hunting, and
   gets back into the lift and shuts the door. Then the ride: questions, no clock. After the last question the lift stops at
   floor 1 and the patchwork king chases the student to the main door.

   Map: grid[y][x], 0 floor, 1 wall, 2 crate / pillar (also blocks), 3 a shut gate. One cell is about two metres.
   Angles: 0 looks along +x, −π/2 looks "up" the map (−y). The lift is a cell in the bottom wall and opens upward. */
(function(root){
  'use strict';
  const C={HEARTS:3,POWER:3,PARTS:3,WALK:1.35,RUN:2.35,R:0.2,CATCH:0.52,DOLLS_PER_HEART:3,SCARE:1700,
    KINDS:['bear','wood','rabbit','dancer','arm','mimic'],ODD:['eye','grin','hollow','arm3']};
  const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot,turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const D4=[[1,0],[0,1],[-1,0],[0,-1]];
  const shuffle=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

  /* ---------- the departments ---------- */
  function field(grid,tx,ty){   // steps to tx,ty from every cell
    const h=grid.length,w=grid[0].length,f=Array.from({length:h},()=>Array(w).fill(1e9)),q=[[tx,ty]];if(!f[ty])return f;f[ty][tx]=0;
    for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of D4){const a=x+dx,b=y+dy;if(b>=0&&b<h&&a>=0&&a<w&&!grid[b][a]&&f[b][a]>1e8){f[b][a]=f[y][x]+1;q.push([a,b]);}}}
    return f;
  }
  function sight(grid,x0,y0,x1,y1){   // nothing in between?
    const n=Math.ceil(hyp(x1-x0,y1-y0)*8);for(let i=1;i<n;i++){const x=Math.floor(x0+(x1-x0)*i/n),y=Math.floor(y0+(y1-y0)*i/n);if(!grid[y]||grid[y][x]!==0)return false;}return true;
  }
  function maze(n,R){
    const g=Array.from({length:n},()=>Array(n).fill(1)),st=[[1,1]];g[1][1]=0;
    while(st.length){const [x,y]=st[st.length-1],o=shuffle(D4.slice(),R).find(([dx,dy])=>g[y+2*dy]?.[x+2*dx]===1&&x+2*dx>0&&y+2*dy>0&&x+2*dx<n-1&&y+2*dy<n-1);
      if(!o){st.pop();continue;}g[y+o[1]][x+o[0]]=0;g[y+2*o[1]][x+2*o[0]]=0;st.push([x+2*o[0],y+2*o[1]]);}
    // no dead ends: there is always another way round
    for(let y=1;y<n-1;y+=2)for(let x=1;x<n-1;x+=2){const shut=D4.filter(([dx,dy])=>g[y+dy][x+dx]===1&&x+2*dx>0&&y+2*dy>0&&x+2*dx<n-1&&y+2*dy<n-1);if(D4.filter(([dx,dy])=>!g[y+dy][x+dx]).length===1&&shut.length){const [dx,dy]=shut[Math.floor(R()*shut.length)];g[y+dy][x+dx]=0;}}
    for(let i=0;i<2;i++){const x=1+2*Math.floor(R()*((n-3)/2)),y=1+2*Math.floor(R()*((n-3)/2));for(let b=0;b<3;b++)for(let a=0;a<3;a++)g[y+b][x+a]=0;}
    return g;
  }
  function department(kind,p,R){   // p 0…1: how far down the student is
    let g,hub=null;const big=p>0.55?2:0;
    if(kind==='rabbit'){   // the storeroom: long racks with gaps
      const w=13+big,h=13;g=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x===0||y===0||x===w-1||y===h-1?1:0));
      for(let x=2;x<w-1;x+=2){const gaps=[2+Math.floor(R()*3),6+Math.floor(R()*4)];for(let y=2;y<h-2;y++)if(!gaps.includes(y))g[y][x]=2;}
    }else if(kind==='dancer'){   // the carousel hall
      const w=15,h=15;g=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x===0||y===0||x===w-1||y===h-1?1:0));hub=[7,7];g[7][7]=2;
      for(let i=0;i<26+big*3;i++){const x=1+Math.floor(R()*(w-2)),y=1+Math.floor(R()*(h-3));if(hyp(x-7,y-7)>3.2)g[y][x]=2;}
    }else g=maze(kind==='mimic'?11+big:11+big,R);
    const h=g.length,w=g[0].length,lx=2*Math.floor(w/4)+1,ly=h-1;g[ly][lx]=0;for(let y=h-3;y<h-1;y++)g[y][lx]=0;
    let f=field(g,lx,ly);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!g[y][x]&&f[y][x]>1e8)g[y][x]=kind==='rabbit'||kind==='dancer'?2:1;
    f=field(g,lx,ly);
    const cells=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(!g[y][x]&&f[y][x]<1e8)cells.push([x,y]);
    const L={kind,g,w,h,lx,ly,hub,parts:[],dolls:[],lockers:[],lamps:[],gates:[]};
    const pick=(min,apart,avoid)=>{for(let k=0;;k++){const [x,y]=cells[Math.floor(R()*cells.length)],e=k/60;if(hub&&hyp(x-7,y-7)<2.6)continue;if(f[y][x]>=min-e&&avoid.every(q=>hyp(q.x-x-.5,q.y-y-.5)>=apart-e))return {x:x+.5,y:y+.5};if(k>900)return {x:x+.5,y:y+.5};}};
    for(let i=0;i<C.PARTS;i++)L.parts.push({...pick(6,4,L.parts),i});
    const nd=kind==='mimic'?6:1;for(let i=0;i<nd;i++)L.dolls.push({...pick(4,kind==='mimic'?2:3,[...L.parts,...L.dolls]),look:Math.floor(R()*6),odd:null});
    for(const [x,y] of shuffle(cells.slice(),R)){   // toy cupboards to hide in, their back to a wall
      if(L.lockers.length>=(kind==='rabbit'?4:5))break;if(f[y][x]<3||hub&&hyp(x-7,y-7)<3)continue;const o=D4.find(([dx,dy])=>g[y+dy][x+dx]===1);
      if(!o||L.lockers.some(q=>hyp(q.x-x-.5,q.y-y-.5)<3.5)||[...L.parts,...L.dolls].some(q=>hyp(q.x-x-.5,q.y-y-.5)<.8))continue;L.lockers.push({x:x+.5,y:y+.5,dx:o[0],dy:o[1]});}
    if(kind!=='rabbit')for(const [x,y] of shuffle(cells.slice(),R)){if(L.lamps.length>=9)break;if(!L.lamps.some(q=>hyp(q.x-x-.5,q.y-y-.5)<3))L.lamps.push({x:x+.5,y:y+.5,f:R()<.4});}
    const far=cells.filter(([x,y])=>f[y][x]>7&&!(hub&&hyp(x-7,y-7)<2)),q=far[Math.floor(R()*far.length)]||cells[0];L.spawn={x:q[0]+.5,y:q[1]+.5};L.cells=cells;
    return L;
  }
  /* Floor 1: a two-lane snake of a corridor, five long rows. Crates to dodge, a gate at the end of every row. */
  function escape(R){
    const w=15,rows=5,h=rows*3+4,g=Array.from({length:h},()=>Array(w).fill(1)),L={kind:'king',g,w,h,hub:null,parts:[],dolls:[],lockers:[],lamps:[],gates:[],cells:[]};
    let left=R()<.5;L.lx=left?2:w-3;L.ly=h-1;g[L.ly][L.lx]=0;
    for(let r=0;r<rows;r++){const y=h-2-r*3;for(let x=1;x<w-1;x++)for(const b of [y,y-1])g[b][x]=0;
      for(let x=4;x<w-4;x+=3){const lane=R()<.5?0:1;g[y-lane][x]=2;}
      for(let x=2;x<w-1;x+=4)L.lamps.push({x:x+.5,y:y,f:R()<.5});
      const gx=left?w-3:1;for(let b=2;b<(r===rows-1?5:3);b++)g[y-b][gx]=g[y-b][gx+1]=0;L.gates.push({x:gx,y:y-2,d:0,shut:false,t:0,broken:false,last:r===rows-1});left=!left;}
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!g[y][x])L.cells.push([x,y]);
    L.spawn={x:L.lx+.5,y:L.ly+.5};return L;
  }

  const levelsFor=n=>clamp(Math.round(n/3),3,5),endOf=(i,n)=>Math.floor((i+1)*n/levelsFor(n));

  function create({seed=1,total,start=0,mild=false,known={},first=null}){
    const R=rng(seed),N=levelsFor(total),ev=[],seen={...known};
    let order=shuffle(C.KINDS.slice(),R);if(!known.bear)order=['bear',...order.filter(k=>k!=='bear')];if(first)order=[first,...order.filter(k=>k!==first)];
    let i=0;while(start>0&&i<N-1&&endOf(i,total)<=start)i++;
    const p={x:0,y:0,a:-Math.PI/2,pitch:0,mx:0,my:0,run:false,torch:true,hid:null,moving:0,step:0,inLift:true};
    const s={ph:'idle',t:0,time:0,lv:i,q:start,hearts:C.HEARTS,power:1,got:0,L:null,m:null,d:1,hold:0,tapAt:-9999,clock:0,boss:false,gate:-1,
      caught:0,dolls:0,first:0,answered:0,continues:0,floors:0,hides:0,fresh:start===0,fov:0.6,music:true};
    const emit=(k,o={})=>ev.push({k,...o}),speed=()=>mild?0.8:1,deep=()=>s.boss?1:N>1?s.lv/(N-1):0;
    const cell=(x,y)=>s.L.g[Math.floor(y)]?.[Math.floor(x)]??1,floor=()=>s.boss?1:Math.round(13-10*s.lv/(N-1||1));
    const kindOf=()=>s.boss?'king':order[s.lv%order.length];

    function load(){   // the lift stops at the next floor
      const k=kindOf();s.L=s.boss?escape(R):department(k,deep(),R);s.got=0;s.gate=-1;s.music=true;home();
      s.m={k,x:s.L.spawn.x,y:s.L.spawn.y,a:0,st:'hide',t:0,z:k==='arm'?1:0,burn:0,stare:0,sw:6500,look:Math.floor(R()*6),odd:C.ODD[Math.floor(R()*4)],tx:0,ty:0,lost:0,hop:0,vis:false,gone:0};
      if(k==='mimic')disguise();else goal();
      if(!seen[k]){seen[k]=1;s.ph='card';emit('card',{id:k});}else arrive();
    }
    function home(){Object.assign(p,{x:s.L.lx+.5,y:s.L.ly+.55,a:-Math.PI/2,pitch:0,mx:0,my:0,run:false,hid:null,inLift:true});s.d=1;s.hold=0;}
    function arrive(){s.ph='arrive';s.t=0;emit('arrive',{kind:s.m.k});}
    /* ---- the toy that hunts ---- */
    let nav=null,navAt='';
    const to=(x,y)=>{const k=Math.floor(x)+','+Math.floor(y)+','+s.L.gates.filter(q=>q.shut).length;if(k!==navAt){navAt=k;nav=field(s.L.g,Math.floor(x),Math.floor(y));}return nav;};
    function walk(m,x,y,v,ms){   // one step along the shortest way
      const f=to(x,y),cx=Math.floor(m.x),cy=Math.floor(m.y);let gx=x,gy=y;
      if(f[cy]?.[cx]>0){let b=f[cy][cx],n=null;if(b>1e8)return true;for(const [dx,dy] of D4){const q=f[cy+dy]?.[cx+dx];if(q<b){b=q;n=[cx+dx,cy+dy];}}if(n){gx=n[0]+.5;gy=n[1]+.5;}}
      const d=hyp(gx-m.x,gy-m.y),l=v*ms/1000;if(d<=l){m.x=gx;m.y=gy;}else{m.x+=(gx-m.x)/d*l;m.y+=(gy-m.y)/d*l;}
      if(d>.02)m.a+=turn(Math.atan2(gy-m.y,gx-m.x)-m.a)*Math.min(1,ms/120);m.hop+=l;
      return hyp(x-m.x,y-m.y)<.15;
    }
    function goal(near){   // somewhere to go: anywhere, or near the student
      const c=s.L.cells.filter(([x,y])=>{const d=hyp(x+.5-p.x,y+.5-p.y);return near?d>1.5&&d<near:d>4;}),q=c[Math.floor(R()*c.length)]||s.L.cells[0];s.m.tx=q[0]+.5;s.m.ty=q[1]+.5;
    }
    function away(){   // out of sight, far away, and start again later
      const m=s.m,c=s.L.cells.filter(([x,y])=>hyp(x+.5-p.x,y+.5-p.y)>6&&!sight(s.L.g,x+.5,y+.5,p.x,p.y)),q=c[Math.floor(R()*c.length)]||[Math.floor(s.L.spawn.x),Math.floor(s.L.spawn.y)];
      m.x=q[0]+.5;m.y=q[1]+.5;m.st='roam';m.t=0;m.burn=0;m.stare=0;m.lost=0;m.z=m.k==='arm'?1:0;goal();if(m.k==='mimic')disguise();
    }
    function disguise(){   // stands still, like one of the lost dolls
      const m=s.m,c=s.L.cells.filter(([x,y])=>{const d=hyp(x+.5-p.x,y+.5-p.y);return d>2.5&&d<7&&!sight(s.L.g,x+.5,y+.5,p.x,p.y)&&!s.L.dolls.some(q=>hyp(q.x-x-.5,q.y-y-.5)<1);}),q=c[Math.floor(R()*c.length)];
      if(q){m.x=q[0]+.5;m.y=q[1]+.5;}m.st='doll';m.t=0;m.odd=C.ODD[Math.floor(R()*4)];m.look=Math.floor(R()*6);
    }
    const chase=()=>{const m=s.m;if(m.st==='chase'||m.st==='rear')return;m.st='rear';m.t=0;m.lost=0;emit('spot',{kind:m.k});};
    function caught(){s.hearts--;s.caught++;s.ph='scare';s.t=0;emit('scare',{kind:s.m.k});}
    function hunt(ms){
      const m=s.m,k=m.k,v=speed()*(1.72+.34*deep()),d=hyp(m.x-p.x,m.y-p.y),see=!p.hid&&sight(s.L.g,m.x,m.y,p.x,p.y),ahead=Math.abs(turn(Math.atan2(m.y-p.y,m.x-p.x)-p.a));
      const shut=p.inLift&&s.d>=.8,out={x:s.L.lx+.5,y:s.L.ly-.5};m.t+=ms;m.vis=see&&ahead<s.fov+.12&&d<9;
      const lit=m.vis&&p.torch&&ahead<.42&&d<5.5,noise=p.moving>1.7;
      if(m.st==='hide'){if(m.t>(k==='king'?1e9:4500))m.st=k==='mimic'?'doll':'roam';return;}
      if(m.st==='rear'){if(m.t>(k==='king'?1300:620)){m.st='chase';m.t=0;m.z=0;}else{m.a=Math.atan2(p.y-m.y,p.x-m.x);if(k==='arm')m.z=Math.max(0,1-m.t/420);}return;}
      if(shut){if(m.st==='chase'||k==='wood'||k==='rabbit'||k==='dancer'){if(walk(m,out.x,out.y,v,ms)&&m.t>900){m.t=0;emit('bang');}}return;}
      if(m.st==='chase'){
        if(p.hid){if(m.saw){if(walk(m,p.hid.x,p.hid.y,v,ms))caught();return;}   // it saw you get in
          if(walk(m,p.hid.x,p.hid.y,v*.6,ms)){m.st='sniff';m.t=0;emit('sniff');}return;}
        walk(m,p.x,p.y,v,ms);if(see)m.lost=0;else m.lost+=ms;
        if(d<C.CATCH)return caught();
        if(k!=='king'&&(m.lost>3200||(k==='arm'||k==='mimic')&&m.t>8000)){emit('lost');if(k==='arm'){m.st='roam';m.z=1;goal(5);}else if(k==='mimic')disguise();else{m.st='roam';goal(6);}m.t=0;}
        return;
      }
      if(m.st==='sniff'){if(m.t>2300){m.st='roam';m.t=0;goal();}if(!p.hid&&d<3)chase();return;}
      if(k==='bear'){   // hears running, sees the torch
        if(walk(m,m.tx,m.ty,.78*speed(),ms))goal(m.t>9000?5:0);
        if(see&&d<(p.torch?6:3)&&Math.abs(turn(Math.atan2(p.y-m.y,p.x-m.x)-m.a))<1.15||!p.hid&&noise&&d<2.6)chase();
        else if(noise&&!p.hid&&d<6&&m.heard!==Math.floor(m.t/900)){m.heard=Math.floor(m.t/900);m.tx=Math.floor(p.x)+.5;m.ty=Math.floor(p.y)+.5;if(!m.told||s.clock-m.told>5000){m.told=s.clock;emit('heard');}}
      }else if(k==='wood'){   // moves only while nobody looks
        if(m.vis){m.stare+=ms;m.un=0;}else{m.un=(m.un||0)+ms;
          if(m.stare>4200){away();emit('left');return;}
          if(m.un>260){if(p.hid){if(walk(m,m.tx,m.ty,1,ms))goal();}else{walk(m,p.x,p.y,v*1.02,ms);if(Math.floor(m.hop*1.7)!==m.clack){m.clack=Math.floor(m.hop*1.7);emit('clack');}}}}
        if(!p.hid&&d<C.CATCH&&!m.vis)caught();
      }else if(k==='rabbit'){   // comes in the dark, runs from the torch
        if(m.away>0){m.away-=ms;return;}
        if(lit){m.burn+=ms*(1+.15*s.power);if(!m.hiss){m.hiss=true;emit('hiss');}if(m.burn>1300){away();m.away=3500+R()*3500;m.hiss=false;emit('fled');}return;}
        m.hiss=false;m.burn=Math.max(0,m.burn-ms*.4);
        if(p.hid){if(walk(m,m.tx,m.ty,1,ms))goal();}else walk(m,p.x,p.y,(d<2.2?1.25:1.6)*speed()*(1+.2*deep()),ms);
        if(Math.floor(m.hop)!==m.clack){m.clack=Math.floor(m.hop);emit('hop');}
        if(!p.hid&&d<C.CATCH)caught();
      }else if(k==='dancer'){   // blind while the music plays; when it stops she runs at whatever moves
        m.sw-=ms;if(m.sw<=0){s.music=!s.music;m.sw=s.music?4500+R()*3000:2300+R()*900;m.quiet=0;m.rush=false;emit(s.music?'music':'hush');}
        if(s.music){if(walk(m,m.tx,m.ty,.7,ms))goal(6);}
        else{m.quiet+=ms;if(m.quiet>650&&!p.hid&&p.moving>.25&&!m.rush){m.rush=true;emit('spot',{kind:k});}if(m.rush&&!p.hid)walk(m,p.x,p.y,3.1*speed(),ms);}
        if(!p.hid&&d<C.CATCH)caught();
      }else if(k==='arm'){   // waits on the ceiling
        if(noise&&!p.hid&&d<6)walk(m,p.x,p.y,1.5*speed(),ms);else if(walk(m,m.tx,m.ty,1*speed(),ms)&&m.t>5000){m.t=0;goal(5);}
        if(!p.hid&&d<.95)chase();
      }else if(k==='mimic'){
        if(!p.hid&&d<1.15)chase();else if(m.t>11000&&!m.vis&&d>2.5)disguise();
      }
    }
    function king(ms){
      const m=s.m;if(m.st==='hide'){if(s.d<.5&&(s.t>4500||p.y<s.L.ly-1.2)){m.st='rear';m.t=0;emit('king');}return;}
      if(m.st!=='chase'){hunt(ms);return;}
      const gt=s.L.gates[s.gate];m.t+=ms;const d=hyp(m.x-p.x,m.y-p.y);m.vis=true;
      if(gt&&gt.shut){gt.t+=ms;const at=walkGate(m,gt,ms);if(at&&gt.t-(gt.b||0)>650){gt.b=gt.t;emit('bang');}if(at&&gt.t>2600){gt.shut=false;gt.broken=true;gt.d=0;setGate(gt,0);emit('crash');}return;}
      walk(m,p.x,p.y,speed()*2.5,ms);if(d<C.CATCH+.12)caught();
    }
    function walkGate(m,gt,ms){const gy=gt.y+1.5;return walk(m,clamp(p.x,gt.x+.5,gt.x+1.5),gy,speed()*2.5,ms);}
    const setGate=(gt,v)=>{s.L.g[gt.y][gt.x]=v;s.L.g[gt.y][gt.x+1]=v;navAt='';};

    /* ---- the student ---- */
    const free=(x,y)=>{const r=C.R;for(const [a,b] of [[-r,-r],[r,-r],[-r,r],[r,r]])if(cell(x+a,y+b)!==0)return false;
      if(s.d>.35&&((y+r>s.L.ly)&&(y-r<s.L.ly)))return false;return true;};
    function me(ms){
      p.moving=0;if(p.hid)return;const l=hyp(p.mx,p.my);if(l>.12){
        const v=(p.run?C.RUN:C.WALK)*Math.min(1,l/.7),c=Math.cos(p.a),n=Math.sin(p.a),f=-p.my/l,r=p.mx/l,dx=(c*f-n*r)*v*ms/1000,dy=(n*f+c*r)*v*ms/1000,ox=p.x,oy=p.y;
        if(free(p.x+dx,p.y))p.x+=dx;if(free(p.x,p.y+dy))p.y+=dy;const w=hyp(p.x-ox,p.y-oy);p.moving=w*1000/ms;p.step+=w;
        if(Math.floor(p.step/.62)!==p.foot){p.foot=Math.floor(p.step/.62);emit('foot',{run:p.run});}}
      p.inLift=p.y>s.L.ly;
      for(const q of s.L.parts)if(!q.got&&hyp(q.x-p.x,q.y-p.y)<.55){q.got=true;s.got++;emit('part',{i:q.i,left:C.PARTS-s.got});}
      if(s.boss)s.L.gates.forEach((q,j)=>{if(!q.pass&&p.y<q.y+.2){q.pass=true;s.gate=j;emit('through',{last:q.last});}});
    }
    function near(){   // what the action button does now
      if(s.ph!=='level')return null;if(p.hid)return {k:'out'};
      if(s.boss){const q=s.L.gates[s.gate];return q&&!q.shut&&!q.broken&&p.y>q.y-2.2&&p.y<q.y?{k:'gate',q}:null;}
      if(p.inLift)return s.hold>0?null:{k:'shut'};
      const face=(q,r)=>hyp(q.x-p.x,q.y-p.y)<r&&(hyp(q.x-p.x,q.y-p.y)<.35||Math.abs(turn(Math.atan2(q.y-p.y,q.x-p.x)-p.a))<1.1);
      const doll=s.L.dolls.find(q=>!q.got&&face(q,1.05));if(doll)return {k:'doll',q:doll};
      if(s.m.k==='mimic'&&s.m.st==='doll'&&face(s.m,1.5))return {k:'doll',q:s.m,bad:true};
      const lk=s.L.lockers.find(q=>hyp(q.x-p.x,q.y-p.y)<.75);return lk?{k:'hide',q:lk}:null;
    }
    function complete(){s.floors++;s.ph='shut';s.t=0;emit('safe');}

    const run={s,p,ev,C,N,order,floor,near,cell,
      progress:()=>s.boss?1:s.lv/N,
      begin(){load();},go(){if(s.ph==='card')arrive();},
      step(ms){
        s.clock+=ms;s.t+=ms;
        if(s.ph==='arrive'){s.d=1-clamp((s.t-500)/900,0,1);if(s.t>1400){s.ph='level';s.t=0;s.d=0;emit('level');}}
        else if(s.ph==='level'){
          s.time+=ms;me(ms);if(s.ph!=='level')return;
          if(s.hold>0){s.hold-=ms;if(s.hold<=0){s.tapAt=-9999;s.d=.99;emit('reopen');}}
          else if(s.d>0&&s.clock-s.tapAt>420)s.d=Math.max(0,s.d-ms/2600);
          const q=s.boss&&s.L.gates[s.gate];if(q&&!q.shut&&q.d>0&&s.clock-s.tapAt>420)q.d=Math.max(0,q.d-ms/2600);
          s.boss?king(ms):hunt(ms);
        }
        else if(s.ph==='shut'){if(s.t>1100){s.ph='ride';s.t=0;emit('ride');}}
        else if(s.ph==='scare'&&s.t>C.SCARE){
          if(s.hearts<=0){s.ph='over';emit('over');}else back();
        }
      },
      move(x,y,r){p.mx=x;p.my=y;p.run=r;},look(da,dp){if(s.ph!=='level'&&s.ph!=='arrive')return;p.a=turn(p.a+da);p.pitch=clamp(p.pitch+dp,-.55,.75);},
      torch(){p.torch=!p.torch;emit('torch',{on:p.torch});},
      act(){
        const n=near();if(!n)return;s.tapAt=s.clock;
        if(n.k==='shut'){s.d=Math.min(1,s.d+.2+.03*s.power);emit('tap');if(s.d>=1){if(s.got>=C.PARTS)complete();else{s.hold=2600;const m=s.m;emit('slam');if(m.st==='chase'||m.k==='wood'||m.k==='rabbit'||m.k==='dancer')away();}}}
        else if(n.k==='gate'){n.q.d=Math.min(1,n.q.d+.26+.03*s.power);emit('tap');if(n.q.d>=1){n.q.shut=true;n.q.t=0;setGate(n.q,3);emit('slam');if(n.q.last){s.ph='win';emit('win');}}}
        else if(n.k==='hide'){const m=s.m;m.saw=m.st==='chase'&&hyp(m.x-p.x,m.y-p.y)<3.2&&sight(s.L.g,m.x,m.y,p.x,p.y);p.hid=n.q;p.x=n.q.x;p.y=n.q.y;p.a=Math.atan2(-n.q.dy,-n.q.dx);p.pitch=0;s.hides++;emit('hide');}
        else if(n.k==='out'){p.hid=null;emit('out');}
        else if(n.bad)chase();
        else{n.q.got=true;s.dolls++;emit('doll',{look:n.q.look});if(s.dolls%C.DOLLS_PER_HEART===0&&s.hearts<C.HEARTS){s.hearts++;emit('heart');}}
      },
      answer(ok){s.q++;s.answered++;if(ok){s.first++;s.power=Math.min(C.POWER,s.power+1);}},wrong(){s.power=Math.max(0,s.power-1);},
      need(){return s.boss?0:Math.max(0,endOf(s.lv,total)-s.q);},
      next(){if(s.ph!=='ride'||run.need()>0)return;if(s.lv<N-1)s.lv++;else s.boss=true;load();},
      revive(){if(s.ph!=='over')return;s.hearts=C.HEARTS;s.power=Math.max(1,s.power);s.continues++;back();}};
    function back(){   // caught: wake up in the lift, the parts are kept (on floor 1: at the last gate)
      if(s.boss){const m=s.m;if(s.gate>=0&&s.L.gates[s.gate].last){s.L.gates[s.gate].pass=false;s.L.gates[s.gate].d=0;s.gate--;}const j=s.gate;home();s.ph='level';s.t=0;if(j<0){m.st='hide';m.x=s.L.spawn.x;m.y=s.L.spawn.y;s.d=0;}
        else{const q=s.L.gates[j];p.x=q.x+1;p.y=q.y-.6;p.a=q.x<5?0:Math.PI;p.inLift=false;s.d=0;q.shut=true;q.broken=false;q.d=1;q.t=600;q.b=0;setGate(q,3);m.x=q.x+1;m.y=q.y+1.5;m.st='chase';}
        emit('wake');return;}
      home();away();s.music=true;s.m.sw=6000;s.m.rush=false;arrive();emit('wake');
    }
    return run;
  }
  const api={C,create,department,escape,field,sight,levelsFor,endOf,rng,turn};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Floor13=api;
})(typeof window!=='undefined'?window:globalThis);
