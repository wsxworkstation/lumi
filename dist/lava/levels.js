/* 地板是岩浆 — 闯关 (level mode): co-operative levels on a 16×9 floor of light tiles, three to a difficulty (DIFFS). The whole class shares the
   hearts: put out every blue tile, stay off the red ones. Burned: one heart less, and a right answer brings you back.
   Hearts gone or time up: the same level again, a little easier each time.
   Everything dangerous is worked out from the level's seed and the game clock by the same functions on the teacher's
   computer and on every phone, so a slow network never burns anyone who was not on red. A phone judges its own
   explorer (steps, burns) and tells the teacher's computer; the computer keeps hearts, tiles, waves and robots.
   window.LavaLevels: LEVELS · layout · heat · danger · isTarget · walk · live · host(g, tools) (the referee's side). */
(root=>{
  'use strict';
  const G=root.LavaGame||(typeof require!=='undefined'?require('./engine.js'):null),{rng,clamp}=G;
  const COLS=16,ROWS=9,N=COLS*ROWS,T=64,OX=88,OY=50,PR=16;
  // L.lv is the kind of floor (index here); what people see is the difficulty and its level 1–3 (L.df, L.k)
  const LEVELS=[null,null,
    {name:'小心红格',how:'踩灭蓝格！第 2 波开始有红格，别碰',waves:3,time:75},
    {name:'岩浆波浪',how:'红色岩浆扫过来，从缺口穿过去！',waves:3,time:80},
    {name:'记忆地板',how:'记住发亮的路，走到对面去',waves:2,time:100},
    {name:'找自己的颜色',how:'只踩你自己的颜色！踩错会被烫',waves:3,time:90},
    {name:'安全岛',how:'喊什么颜色，就快跑去站什么颜色',waves:1,time:0},
    {name:'雷射',how:'躲开旋转的雷射，踩灭蓝格',waves:3,time:90},
    {name:'答案地板',how:'不限时！想好了，全班站到正确答案上',waves:1,time:0},
    {name:'岩浆蛇',how:'蛇会追人！地板也会越来越小',waves:3,time:90},
    {name:'岩浆巨人',how:'踩蓝格攻击它，躲开它的拳头！',waves:99,time:150}
  ];
  const DIFFS={easy:{name:'Easy',lvs:[2,5,6],hearts:1.25},medium:{name:'Medium',lvs:[4,3,8],hearts:1},hard:{name:'Hard',lvs:[7,9,10],hearts:0.85}};
  const TEAMS=[{name:'蓝色',col:'#2fa8ff',sym:'●'},{name:'黄色',col:'#ffd23f',sym:'▲'},{name:'绿色',col:'#4dff88',sym:'■'},{name:'粉色',col:'#ff6bd6',sym:'★'}];
  const INTRO=6000,AFTER=4500,PROT=2500,WAVE=1300,SHOW=3500,ISLES=6,ASKS=3,SNAKE=7;
  const col=i=>i%COLS,row=i=>Math.floor(i/COLS);
  const cx=i=>OX+(col(i)+0.5)*T,cy=i=>OY+(row(i)+0.5)*T;
  const cellAt=(x,y)=>clamp(Math.floor((x-OX)/T),0,COLS-1)+clamp(Math.floor((y-OY)/T),0,ROWS-1)*COLS;
  const near=i=>{const o=[],c=col(i),r=row(i);if(c)o.push(i-1);if(c<COLS-1)o.push(i+1);if(r)o.push(i-COLS);if(r<ROWS-1)o.push(i+COLS);return o;};
  const confine=(x,y)=>({x:clamp(x,OX+PR,OX+COLS*T-PR),y:clamp(y,OY+PR,OY+ROWS*T-PR)});
  const walk=(x,y,dx,dy,d)=>confine(x+dx*d,y+dy*d);
  const hash=(seed,i)=>rng((seed*7919+i*104729+13)>>>0)();
  const ring=i=>Math.min(col(i),COLS-1-col(i),row(i),ROWS-1-row(i));
  const bossCell=i=>row(i)<2&&col(i)>=5&&col(i)<=10;
  const pace=L=>1-0.12*(L.ez||0);                 // each retry: hazards a little slower
  // which tiles are out, as 36 hex digits
  const none=()=>'0'.repeat(N/4);
  const has=(s,i)=>!!(parseInt(s[i>>2],16)>>(i&3)&1);
  const put=(s,i)=>{const k=i>>2;return s.slice(0,k)+(parseInt(s[k],16)|1<<(i&3)).toString(16)+s.slice(k+1);};
  const live=(L,t)=>!!L&&(L.st==='go'||L.st==='intro')&&t>=L.t0;

  /* ── What a wave's floor looks like: blue[i] (0 none; 1…4 whose colour), red[i], path (level 4) ── */
  const SHAPES=[(c,r)=>(c+r)%2===0,(c)=>c%3===1,(c,r)=>r%2===0&&c>0&&c<15,(c,r)=>Math.abs(c-7.5)+Math.abs(r-4)*1.6<5.2,(c,r)=>{const m=Math.min(c,15-c,r,8-r);return m===1||m===3;},
    (c,r)=>(c+r)%5<2,(c,r)=>{const x=(c-7.5)/4.6,y=-(r-3.9)/3.6,a=x*x+y*y-0.9;return a*a*a-x*x*y*y*y<=0;},(c,r)=>c%4<2&&r%3<2];
  function connected(open){let s=open.indexOf(1);if(s<0)return false;const seen=new Uint8Array(N),q=[s];seen[s]=1;let n=1;
    while(q.length)for(const j of near(q.pop()))if(open[j]&&!seen[j]){seen[j]=1;n++;q.push(j);}
    let all=0;for(const v of open)all+=v;return n===all;}
  // a big class clears a floor in seconds: more waves for them
  const WAVES={2:[3,6,7],3:[3,5,4],5:[2,4,5],7:[3,3,4],9:[3,5,5]};
  const wavesFor=(lv,n)=>WAVES[lv]?.[n<=5?0:n<=14?1:2]||LEVELS[lv].waves;
  const targets=L=>({9:clamp(Math.round(7+L.n*1.3),10,42),10:clamp(Math.round(6+L.n*1.2),9,44),5:clamp(Math.round(8+L.n*1.4),12,46)}[L.lv]||clamp(Math.round(9+L.n*2),14,66));
  const memo=new Map();
  function layout(L,w=L.w){
    const key=`${L.seed}|${L.lv}|${w}|${L.n}|${L.tms||0}|${L.ez||0}`,hit=memo.get(key);if(hit)return hit;
    const R=rng((L.seed*31+w*977+L.lv*7)>>>0),blue=new Uint8Array(N),red=new Uint8Array(N),o={blue,red,path:null,n:0};
    const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
    const cells=mix([...Array(N).keys()]),want=targets(L);
    if(L.lv===2){   // red tiles that never cut the floor in two
      const open=new Uint8Array(N).fill(1);let k=w?Math.round(N*(0.22+w*0.04-(L.ez||0)*0.03)):0;   // (the first wave is a warm-up without red)
      for(const i of cells){if(!k)break;open[i]=0;if(connected(open)){red[i]=1;k--;}else open[i]=1;}
    }
    if(L.lv===4){   // a winding path between the two ends
      const rev=w%2===1,path=[];let r=1+Math.floor(R()*(ROWS-2));
      for(let c=1;c<COLS-1;c++){path.push(c+r*COLS);if(c%2===0&&c<COLS-2){const to=clamp(r+Math.floor(R()*7)-3,0,ROWS-1);while(r!==to){r+=Math.sign(to-r);path.push(c+r*COLS);}}}
      o.path=rev?path.reverse():path;o.home=rev?COLS-1:0;o.goal=rev?0:COLS-1;for(const i of path)blue[i]=1;o.n=path.length;
    }else if(L.lv===5){   // everyone's own colour; the dark tiles between stay one connected way round
      const open=new Uint8Array(N).fill(1),k=L.tms||2;let n=0;
      for(const i of cells){if(n>=want)break;open[i]=0;const ok=connected(open)&&[i,...near(i)].every(j=>open[j]||near(j).some(m=>open[m]));if(ok)blue[i]=1+n++%k;else open[i]=1;}
      o.n=n;
    }else if(L.lv!==6&&L.lv!==8){
      const fits=i=>!red[i]&&!(L.lv===9&&ring(i)<2)&&!(L.lv===10&&bossCell(i));
      const shape=mix(SHAPES.slice()).map(f=>cells.filter(i=>fits(i)&&f(col(i),row(i)))).find(a=>a.length>=want*0.7&&a.length<=want*1.35)||cells.filter(fits).slice(0,want);
      for(const i of shape)blue[i]=1;o.n=shape.length;
    }
    if(memo.size>40)memo.clear();memo.set(key,o);return o;
  }

  /* ── Level 6: six calls. Islands of four colours; when the call ends everything but that colour is lava. ── */
  const callLen=(L,k)=>Math.max(3300,5200-k*330)+(L.ez||0)*600;
  function isle(L,t){let s=L.t0+500;for(let k=0;k<ISLES;k++){const c=callLen(L,k);if(t<s+c+2300)return {k,s,hot:s+c,end:s+c+1400,next:s+c+2300};s+=c+2300;}return null;}
  function isles(L,k){
    const key=`i${L.seed}|${k}`,hit=memo.get(key);if(hit)return hit;
    const R=rng((L.seed*131+k*4099)>>>0),z=new Uint8Array(N);
    for(let m=0;m<8;m++)for(let tries=0;tries<60;tries++){const w=2+Math.floor(R()*2),h=2+Math.floor(R()*2),c=Math.floor(R()*(COLS-w+1)),r=Math.floor(R()*(ROWS-h+1)),a=[];
      for(let x=-1;x<=w;x++)for(let y=-1;y<=h;y++)if(c+x>=0&&c+x<COLS&&r+y>=0&&r+y<ROWS)a.push([c+x+(r+y)*COLS,x>=0&&x<w&&y>=0&&y<h]);
      if(a.some(([i])=>z[i]))continue;for(const [i,inn] of a)if(inn)z[i]=1+m%4;break;}
    const o={z,call:1+Math.floor(hash(L.seed,k+50)*4)};if(!z.includes(o.call))o.call=1;memo.set(key,o);return o;
  }
  /* ── Level 7: two spinning laser fans, turning opposite ways ── */
  function fans(L,t){const lt=(t-L.t0)/1000,a0=hash(L.seed,3)*6.28,w=0.55*pace(L);
    return [0,1].map(k=>({x:OX+(k?12:4)*T,y:OY+4.5*T,r:4.25*T,a:[0,1].map(j=>a0+k+(k?-1:1)*w*lt+j*Math.PI),on:lt>1.6}));}
  /* ── Level 8: answer zones (columns A–E over the top seven rows; the two bottom rows are where you start) ── */
  const zoneOf=(i,k)=>row(i)>=7?0:1+Math.floor(col(i)*k/COLS);
  /* ── Level 10: the giant's attacks: a warning, then a slam ── */
  function slam(L,t){
    const gap=4500/pace(L),lt=t-L.t0-2600;if(lt<0)return null;const i=Math.floor(lt/gap),e=lt-i*gap,warn=1500+(L.ez||0)*250;
    if(e>warn+650)return null;
    const key=`s${L.seed}|${i}`;let o=memo.get(key);
    if(!o){const kind=Math.floor(hash(L.seed,i+200)*4),R=rng((L.seed*17+i*313)>>>0),on=new Uint8Array(N),fists=[];
      if(kind===0||i>9)for(let k=0;k<(L.n>12?5:4);k++){const c=1+Math.floor(R()*(COLS-2)),r=3+Math.floor(R()*(ROWS-4));fists.push(c+r*COLS);for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)on[c+x+(r+y)*COLS]=1;}
      if(kind===1){const r=2+Math.floor(R()*5);for(let c=0;c<COLS;c++)for(let y=0;y<3;y++)on[c+(r+y)*COLS]=1;}
      if(kind===2){const c0=Math.floor(R()*4);for(let c=c0;c<COLS;c+=4)for(let r=0;r<ROWS;r++){on[c+r*COLS]=1;if(c+1<COLS)on[c+1+r*COLS]=1;}}
      if(kind===3)for(let k=0;k<N;k++)on[k]=(col(k)+row(k)+i)%2;
      o={i,kind,on,fists};memo.set(key,o);}
    return {...o,hot:e>=warn,k:Math.min(1,e/warn)};
  }

  /* ── The heat of every tile at time t: 0 fine · 1 about to burn (blinking) · 2 burns · 3 burns but looks dark (level 4) ── */
  let heatKey='',heatVal=null;
  function heat(L,t){
    const key=`${L.id}|${L.w}|${t}`;if(key===heatKey)return heatVal;
    const h=new Uint8Array(N);
    if(live(L,t)){
      const lt=t-L.t0,k=pace(L);
      if(L.lv===2){const {red}=layout(L);for(let i=0;i<N;i++)if(red[i])h[i]=t<L.wt+900?1:2;}
      else if(L.lv===3){   // walls of lava with a gap, three from the left, three from above, three from the right…
        const I=4300/k,PAUSE=3300;
        for(let i=0;i<60;i++){const b=Math.floor(i/3),s=1300+i*I+b*PAUSE;if(lt<s-450)break;const down=b%3===1,step=(down?560:410)/k,at=Math.floor((lt-s)/step),len=down?ROWS:COLS,cross=down?COLS:ROWS,gw=(down?5:3)+(L.ez>1?1:0);
          if(at>len)continue;const g0=Math.floor(hash(L.seed,i)*(cross-gw+1));
          for(const [d,v] of [[at+1,1],[at,2]]){if(d<0||d>=len)continue;const line=b%3===2?len-1-d:d;
            for(let x=0;x<cross;x++){if(x>=g0&&x<g0+gw)continue;const c=down?x+line*COLS:line+x*COLS;if(h[c]<v)h[c]=v;}}}
      }else if(L.lv===4){const {blue}=layout(L);if(t>=L.wt)for(let i=0;i<N;i++)if(!blue[i]&&col(i)>0&&col(i)<COLS-1)h[i]=3;}
      else if(L.lv===6){const o=isle(L,t);if(o){const {z,call}=isles(L,o.k);if(t>=o.hot-600&&t<o.end)for(let i=0;i<N;i++)if(z[i]!==call)h[i]=t>=o.hot?2:1;}}
      else if(L.lv===8){if(L.an&&t<L.qt+1600)for(let i=0;i<N;i++)if(zoneOf(i,L.q[1])!==L.an)h[i]=2;}
      else if(L.lv===9){
        for(const S of L.sn||[]){const a=Math.floor((t-S.t0)/S.ms);if(S.c[a+1]!=null)h[S.c[a+1]]=1;for(let j=Math.max(0,a-SNAKE+1);j<=a;j++)if(S.c[j]!=null)h[S.c[j]]=2;}
        for(let i=0;i<N;i++){const r=ring(i),at=r===0?20000:r===1&&!(L.ez>0)?42000:1e9;if(lt>=at)h[i]=2;else if(lt>=at-3000&&h[i]<1)h[i]=1;}
      }else if(L.lv===10){const s=slam(L,t);for(let i=0;i<N;i++){if(bossCell(i))h[i]=2;else if(s&&s.on[i])h[i]=s.hot?2:1;}}
    }
    heatKey=key;heatVal=h;return h;
  }
  /* Is (x,y) deadly at t for someone of team tm? The middle of the explorer has to be well inside the tile. */
  function danger(L,t,x,y,tm=1){
    if(!live(L,t)||L.lv===8)return false;   // (level 8 is judged by the teacher's computer)
    const i=cellAt(x,y),edge=Math.min(x-OX-col(i)*T,OX+(col(i)+1)*T-x,y-OY-row(i)*T,OY+(row(i)+1)*T-y),inset=L.lv===4||L.lv===5?14:8;
    if(L.lv===7){for(const f of fans(L,t)){if(!f.on)continue;const dx=x-f.x,dy=y-f.y;for(const a of f.a){const al=dx*Math.cos(a)+dy*Math.sin(a);if(al>14&&al<f.r&&Math.abs(-dx*Math.sin(a)+dy*Math.cos(a))<10)return true;}}return false;}
    if(edge<inset)return false;
    if(L.lv===5){const b=layout(L).blue[i];return !!b&&b!==tm&&t>L.wt+700&&!has(L.got,i);}
    return heat(L,t)[i]>=2;
  }
  // a tile this player can put out by stepping on it now
  function isTarget(L,i,tm,t){if(!live(L,t)||t<L.wt)return false;const b=layout(L).blue[i];return !!b&&(L.lv!==5||b===tm)&&!has(L.got,i);}
  // level 4: the way shows at the start, and again for a second every nine
  const pathShown=(L,t)=>{const e=t-L.wt;return e<SHOW+(L.ez||0)*900||e%9000>7900;};
  const heartsFor=(n,ez=0,df='medium')=>Math.round(clamp(4+n*0.7,6,28)*DIFFS[df].hearts)+ez*(1+Math.round(n/8));

  /* What both screens say: the time left, how far, and (level 6) the colour being called */
  function status(L,t){
    const {blue}=layout(L),o=L.lv===6&&live(L,t)?isle(L,t):null;let left=0;for(let i=0;i<N;i++)if(blue[i]&&!has(L.got,i))left++;
    const call=o&&t>=o.s&&t<o.end?{...TEAMS[isles(L,o.k).call-1],left:Math.max(0,o.hot-t)}:null;
    const text=L.lv===4?`到对岸 ${(L.dn||[0,'—']).join('/')} 人`:L.lv===6?`第 ${Math.min(ISLES,(o?o.k:0)+1)}/${ISLES} 次`:L.lv===8?`第 ${Math.min(ASKS,(L.nq||0)+(L.an?0:1))}/${ASKS} 题`
      :L.lv===10?`巨人体力 ${Math.ceil(L.b[0]/L.b[1]*100)}%`:`剩 ${left} 格 · 第 ${L.w+1}/${L.nw} 波`;
    return {time:L.tE?Math.max(0,L.tE-Math.max(t,L.t0)):0,text,call,left};
  }

  /* ── The referee's side (the teacher's computer): g is the game of engine.js ── */
  function host(g,{rnd,fx,order,here}){
    const H={},inn=()=>order().filter(p=>here(p));
    const single=()=>g.qs.map((q,i)=>i).filter(i=>g.qs[i].type==='mc'&&g.qs[i].answer?.length===1&&g.qs[i].options?.length>=2);
    let fails=0,asked=[];
    H.reset=()=>{fails=0;asked=[];g.won=[];g.L=null;};
    function spawn(p,k=0){
      const L=g.L;let i;
      if(L.lv===4){const {home}=layout(L);i=home+(k%ROWS)*COLS;}
      else if(L.lv===8)i=(k%(COLS*2))+7*COLS;
      else{const {blue,red}=layout(L),h=heat(L,g.ct),fs=L.lv===7?fans(L,g.ct):[],ok=[];
        for(let c=0;c<N;c++)if(!blue[c]&&!red[c]&&!h[c]&&!(L.lv===10&&bossCell(c))&&!(L.lv===9&&ring(c)<2)&&!fs.some(f=>Math.hypot(cx(c)-f.x,cy(c)-f.y)<f.r+T*0.4))ok.push(c);
        i=ok.length?ok[Math.floor(rnd()*ok.length)]:N/2;}
      const q=confine(cx(i)+(rnd()-0.5)*26,cy(i)+(rnd()-0.5)*26);p.x=q.x;p.y=q.y;p.dx=p.dy=0;p.pn++;p.kb=null;
    }
    H.spawn=p=>{p.out=0;p.done=0;p.tm=1+p.seq%(g.L?.tms||1);if(g.L){spawn(p,p.seq);p.prot=Math.max(g.ct,g.L.t0)+PROT;}};
    function begin(k){   // level k (1–3) of the chosen difficulty
      const df=g.diff;let lv=DIFFS[df].lvs[k-1];if(lv===8&&!single().length)lv=7;   // no multiple-choice question in the list: the lasers instead
      const n=Math.max(1,inn().length),ez=Math.min(3,fails),base=heartsFor(n,ez,df),cap=Math.round(base*1.5),had=fails||!g.L?0:g.L.hp;
      const t0=g.ct+INTRO,D=LEVELS[lv];
      const L=g.L={id:g.id++,df,k,lv,seed:1+Math.floor(rnd()*1e6),n,ez,st:'intro',t0,tE:D.time?t0+Math.round(D.time*1000*(1+0.15*ez)):0,w:0,wt:t0,got:none(),hp:clamp(Math.max(base,had),1,cap),cap,ts:g.ct,tms:0,nw:wavesFor(lv,n)};
      if(lv===5)L.tms=n<2?1:n<=6?2:n<=14?3:4;
      if(lv===8)ask();
      if(lv===9){L.sn=Array.from({length:n<=10?1:n<=22?2:3},(_,j)=>({t0:t0+1500,ms:Math.round(345/pace(L)),c:[[0,N-1,COLS-1][j]]}));}
      if(lv===10){const hp=Math.round(18+n*10);L.b=[hp,hp];}
      inn().forEach((p,i)=>{p.out=0;p.done=0;p.bub=0;p.cwait=0;p.tm=1+i%(L.tms||1);spawn(p,i);p.prot=t0+PROT;if(p.bt)p.bt.path=null;});
    }
    function ask(){const L=g.L,pool=single().filter(i=>!asked.includes(i)),from=pool.length?pool:(asked=[],single()),q=from[Math.floor(rnd()*from.length)];
      asked.push(q);L.q=[q,Math.min(5,g.qs[q].options.length)];L.qt=0;L.an=0;for(const p of order()){p.still=g.ct;p.pick=0;}}
    function end(st){const L=g.L;if(L.st!=='go')return;L.st=st;L.ts=g.ct;
      for(const p of order()){p.out=0;p.bub=0;}
      if(st==='win'){g.won.push(L.k);fails=0;}else fails++;}
    H.skip=()=>{const L=g.L;if(!L||g.ph!=='play')return;if(L.st==='intro')L.st='go';if(L.st==='go'){L.st='win';L.sk=1;L.ts=g.ct-AFTER+800;fails=0;}};
    H.reveal=()=>{const L=g.L;if(L?.lv===8&&L.st==='go'&&!L.qt){L.qt=g.ct+3000;return true;}return false;};
    function hurt(k,p){const L=g.L;L.hp=Math.max(0,L.hp-k);if(p)fx('burn',p.x,p.y,p.id,k?k+'❤':'');if(!L.hp)end('fail');}
    H.burn=p=>{const L=g.L;if(!L||L.st!=='go'||p.out||(p.prot||0)>g.ct)return false;p.out=1;p.bub=0;p.dx=p.dy=0;p.cwait=0;p.burns++;g.tally.burn++;if(p.bt)p.bt.path=null;hurt(1,p);return true;};
    H.canAnswer=()=>g.L?.st==='go'&&g.L.lv!==8&&g.L.hp<g.L.cap;
    H.answered=(p,revive)=>{const L=g.L;
      if(revive){p.out=0;p.pn++;if(L.lv===4)spawn(p,p.seq);p.prot=g.ct+PROT;fx('back',p.x,p.y,p.id);}
      else{L.hp=Math.min(L.cap,L.hp+1);p.score+=3;p.used++;fx('heart',p.x,p.y,p.id);}};
    /* Tiles stepped on: each counts once, for whoever's message came first. */
    H.steps=(p,m)=>{const L=g.L;if(!L||L.st!=='go'||Number(m.L)!==L.id||Number(m.w)!==L.w||!Array.isArray(m.h))return;
      for(const v of m.h.slice(0,40)){const i=Number(v);if(i>=0&&i<N&&Number.isInteger(i))step(p,i);if(L.st!=='go')return;}};
    function step(p,i){
      const L=g.L,{blue}=layout(L);if(!blue[i]||has(L.got,i)||(L.lv===5&&blue[i]!==p.tm))return;
      L.got=put(L.got,i);if(L.lv===4)return;
      p.score++;p.safe++;g.tally.safe++;
      if(L.b){L.b=[L.b[0]-1,L.b[1]];if(L.b[0]<=0){L.b[0]=0;end('win');return;}}
      for(let k=0;k<N;k++)if(blue[k]&&!has(L.got,k))return;
      nextWave();
    }
    function nextWave(){const L=g.L;if(L.w+1>=L.nw){end('win');return;}L.w++;L.got=none();L.dn=null;L.wt=g.ct+WAVE;
      if(L.lv===4)for(const [k,p] of inn().entries()){p.done=0;p.out=0;spawn(p,k);p.prot=L.wt+PROT;}
      for(const p of order())if(p.bt)p.bt.path=null;}
    // snakes: the way ahead is planned about two seconds early, toward the nearest explorer
    function snakes(){
      const L=g.L;for(const S of L.sn){
        while(S.c.length<Math.max(0,(g.ct-S.t0)/S.ms)+9){
          const at=S.c[S.c.length-1],own=S.c.slice(-SNAKE);let best=near(at)[0],bs=1e9;
          const prey=inn().filter(p=>!p.out&&!p.bub).sort((a,b)=>Math.hypot(a.x-cx(at),a.y-cy(at))-Math.hypot(b.x-cx(at),b.y-cy(at)))[0];
          for(const j of near(at)){const s=(prey?Math.hypot(prey.x-cx(j),prey.y-cy(j))/T:0)+rnd()*2.6+(own.includes(j)?50:0)+(L.sn.some(o=>o!==S&&o.c.slice(-9).includes(j))?6:0);if(s<bs){bs=s;best=j;}}
          S.c.push(best);}
        const drop=Math.floor((g.ct-S.t0)/S.ms)-SNAKE-6;if(drop>0){S.c.splice(0,drop);S.t0+=drop*S.ms;}
      }
    }
    function floorQuiz(){
      const L=g.L,t=g.ct,k=L.q[1],list=inn();
      for(const p of list){if(p.dx||p.dy)p.still=t;p.pick=zoneOf(cellAt(p.x,p.y),k);}
      L.rdy=[list.filter(p=>p.pick&&t-(p.still||0)>=1500).length,list.length];
      if(!L.qt){if(list.length&&L.rdy[0]===L.rdy[1])L.qt=t+3000;return;}
      if(t<L.qt)return;
      if(!L.an){L.an=g.qs[L.q[0]].answer[0];let ok=0;
        for(const p of list){if(p.pick===L.an){ok++;p.score+=2;p.safe++;g.tally.safe++;fx('safe',p.x,p.y,p.id,2);}else{p.burns++;g.tally.burn++;fx('burn',p.x,p.y,p.id,'');}}
        L.good=ok*2>=list.length?1:0;L.nq=(L.nq||0)+1;if(!L.good)hurt(Math.ceil(heartsFor(L.n,0,L.df)/3));return;}
      if(t>=L.qt+3600){if(L.nq>=ASKS)end('win');else{ask();list.forEach((p,i)=>spawn(p,i));}}
    }
    H.tick=dt=>{
      const t=g.ct;if(!g.L)begin(1);
      let L=g.L;
      if(L.st==='intro'&&t>=L.t0)L.st='go';
      if(L.st==='win'||L.st==='fail'){if(t>=L.ts+AFTER){if(L.st==='win'&&L.k>=3)return 'clear';begin(L.st==='win'?L.k+1:L.k);}return '';}
      if(L.st==='go'){
        if(L.tE&&t>=L.tE){L.late=1;end('fail');return '';}
        if(L.lv===9)snakes();
        if(L.lv===8)floorQuiz();
        if(L.lv===6){const o=isle(L,t);if(!o||o.k!==(L.rk||0)){for(const p of inn())if(!p.out){p.score++;p.safe++;g.tally.safe++;fx('safe',p.x,p.y,p.id,1);}L.rk=(L.rk||0)+1;}if(!o)end('win');}
        if(L.lv===4&&t>=L.wt){const {goal}=layout(L),list=inn();for(const p of list)if(!p.done&&!p.out&&col(cellAt(p.x,p.y))===goal){p.done=1;p.score+=3;p.safe++;g.tally.safe++;fx('safe',p.x,p.y,p.id,3);}
          L.dn=[list.filter(p=>p.done).length,Math.max(1,Math.ceil(list.length*0.7))];if(L.dn[0]>=L.dn[1])nextWave();}
        if(L.lv===5){   // a colour nobody has any more (they left): someone from the biggest team takes it over
          const {blue}=layout(L),list=inn();for(let c=1;c<=L.tms;c++)if(!list.some(p=>p.tm===c)&&blue.some((b,i)=>b===c&&!has(L.got,i))){const by=k=>list.filter(p=>p.tm===k);let big=[];for(let k=1;k<=L.tms;k++)if(by(k).length>big.length)big=by(k);if(big[0]){big[0].tm=c;big[0].prot=t+PROT;}}}
      }
      for(const p of order()){
        if(p.bot&&L.st==='go')robot(p);
        if(p.out||L.st==='intro'||!(p.dx||p.dy))continue;
        const q=walk(p.x,p.y,p.dx,p.dy,G.C.SPEED*dt/1000);p.x=q.x;p.y=q.y;
      }
      return '';
    };

    /* ── Robots: look for the nearest tile to put out and walk there round the heat, now and then carelessly ── */
    function route(p,goal,shut){
      const s=cellAt(p.x,p.y),prev=new Int16Array(N).fill(-1),q=[s];prev[s]=s;
      for(let k=0;k<q.length;k++){const i=q[k];if(goal(i)&&(i!==s||q.length===1&&k===0)){let j=i,pth=[i];while(prev[j]!==j&&j!==s){j=prev[j];pth.push(j);}return pth.reverse();}
        for(const j of near(i))if(prev[j]<0&&!shut(j)){prev[j]=i;q.push(j);}}
      return null;
    }
    const stop=p=>{p.dx=p.dy=0;p.bt.path=null;};
    function robot(p){
      const L=g.L,t=g.ct,B=p.bt;
      if(p.out){p.dx=p.dy=0;if(!B.ans)B.ans=t+G.C.BOT[0]+rnd()*G.C.BOT[1];if(t>=B.ans&&t>=(p.cwait||0)){B.ans=0;g.answer(p.id,p.q,G.botValue(g.qs[p.q],rnd()<0.72));}return;}
      const here0=cellAt(p.x,p.y);
      if(isTarget(L,here0,p.tm,t))step(p,here0);if(L!==g.L||L.st!=='go')return;
      if((p.prot||0)<=t&&danger(L,t,p.x,p.y,p.tm)){H.burn(p);return;}
      if(t>=(B.think||0)){
        B.think=t+(L.lv===3||L.lv>=9?170:260)+rnd()*120;const dumb=rnd()<0.015,h=heat(L,t),lay=layout(L),later=L.lv===3?heat(L,t+450):h;
        const beam=i=>L.lv===7&&[0,250,500,750].some(d=>{const v=danger(L,t+d,cx(i),cy(i));return v||danger(L,t+d,cx(i)+20,cy(i)+20)||danger(L,t+d,cx(i)-20,cy(i)-20);});
        const shut=i=>!dumb&&(h[i]>=1||later[i]>=1||(L.lv===5&&lay.blue[i]&&lay.blue[i]!==p.tm&&!has(L.got,i))||beam(i));
        let goal=null;
        if(L.lv===4){if(p.done)return stop(p);goal=i=>col(i)===lay.goal;if(rnd()<0.012)B.slip=t+300;}
        else if(L.lv===6){const o=isle(L,t);if(o&&t>o.s+500+B.k*900){const {z,call}=isles(L,o.k);if(z[here0]===call)return stop(p);goal=i=>z[i]===call;}else return stop(p);}
        else if(L.lv===8){if(B.qid!==L.q[0]+'|'+(L.nq||0)){B.qid=L.q[0]+'|'+(L.nq||0);B.pick=rnd()<0.72?g.qs[L.q[0]].answer[0]:1+Math.floor(rnd()*L.q[1]);B.go=t+800+rnd()*2500;}
          if(t<B.go||L.qt||zoneOf(here0,L.q[1])===B.pick&&row(here0)<=2+p.seq%4)return stop(p);goal=i=>zoneOf(i,L.q[1])===B.pick&&row(i)<=2+p.seq%4;}
        else goal=i=>isTarget(L,i,p.tm,t)&&(i*7+p.seq*13)%5!==0;
        let path=route(p,goal,shut);
        if(!path&&!goal(here0))path=route(p,i=>isTarget(L,i,p.tm,t),shut);
        if(shut(here0)&&!dumb&&(!path||shut(path[1]??here0)))path=route(p,i=>!shut(i),()=>false);
        B.path=path;
      }
      let to=B.path&&(B.path.find((c,k)=>k>0)??B.path[0]);
      if(B.path?.length>1&&here0===B.path[1]&&Math.hypot(cx(here0)-p.x,cy(here0)-p.y)<14){B.path.shift();to=B.path[1]??B.path[0];}
      if(to==null){p.dx=p.dy=0;return;}
      // cross into the next tile through the middle of this one's side
      let gx=cx(to),gy=cy(to);if(B.slip>t){gx+=T*0.9*(p.seq%2?1:-1);gy+=T*0.9;}
      if(row(to)===row(here0)&&Math.abs(cy(here0)-p.y)>14&&!(B.slip>t))gx=p.x;else if(col(to)===col(here0)&&Math.abs(cx(here0)-p.x)>14&&!(B.slip>t))gy=p.y;
      const [dx,dy]=G.unit(gx-p.x,gy-p.y),d=Math.hypot(gx-p.x,gy-p.y);if(d<4){p.dx=p.dy=0;return;}
      p.dx=dx*B.k;p.dy=dy*B.k;p.fx=dx;p.fy=dy;
    }
    return H;
  }

  const api={COLS,ROWS,N,T,OX,OY,LEVELS,TEAMS,INTRO,AFTER,ISLES,ASKS,SNAKE,DIFFS,col,row,cx,cy,cellAt,near,walk,confine,has,put,none,live,layout,isle,isles,fans,zoneOf,slam,bossCell,ring,heat,danger,isTarget,pathShown,heartsFor,hash,status,host};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.LavaLevels=api;
})(globalThis);
