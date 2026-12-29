/* 地板是岩浆 — 闯关 (level mode): co-operative levels on a 16×9 floor of light tiles, three to a game, drawn from the difficulty's pool (DIFFS). The whole class shares the
   hearts: put out every blue tile, stay off the red ones. Burned: one heart less, and a right answer brings you back.
   Hearts gone or time up: the same level again, a little easier each time.
   Everything dangerous is worked out from the level's seed and the game clock by the same functions on the teacher's
   computer and on every phone, so a slow network never burns anyone who was not on red. A phone judges its own
   explorer (steps, burns) and tells the teacher's computer; the computer keeps hearts, tiles, waves and robots.
   A game is either one mini-game played up its four difficulties (g.kind = the kind of floor, L.tr = 0 Easy … 3 Inferno), or
   the mix of three (g.kind 0, three levels drawn from DIFFS). After a wave comes the door (L.gate): the floor and the clock
   stop, everyone gets a question, and when four in five have it right the door opens (L.t0, L.wt, L.tE move on by the wait).
   window.LavaLevels: LEVELS · layout · heat · danger · isTarget · walk · live · host(g, tools) (the referee's side). */
(root=>{
  'use strict';
  const G=root.LavaGame||(typeof require!=='undefined'?require('./engine.js'):null),{rng,clamp}=G;
  const COLS=16,ROWS=9,N=COLS*ROWS,T=64,OX=88,OY=50,PR=16;
  // L.lv is the kind of floor (index here); what people see is the difficulty and its level 1–3 (L.df, L.k)
  const LEVELS=[null,null,
    {name:'小心红格',how:'踩灭蓝格！第 2 波开始有红格，别碰',waves:3,time:95},
    {name:'岩浆波浪',how:'红色岩浆扫过来，从缺口穿过去！',waves:3,time:80},
    {name:'记忆地板',how:'记住发亮的路，走到对面去',waves:2,time:100},
    {name:'找自己的颜色',how:'只踩你自己的颜色！踩错会被烫',waves:3,time:90},
    {name:'安全岛',how:'喊什么颜色，就快跑去站什么颜色',waves:1,time:0},
    {name:'雷射',how:'躲开旋转的雷射，踩灭蓝格',waves:3,time:90},
    {name:'答案地板',how:'不限时！想好了，全班站到正确答案上',waves:1,time:0},
    {name:'岩浆蛇',how:'蛇会追人！踩灭蓝格，别被咬到',waves:3,time:90},
    {name:'岩浆巨人',how:'踩蓝格攻击它，躲开它的拳头！',waves:99,time:150},
    {name:'岩浆上升',how:'岩浆涨上来了，爬到山顶！答对会多一块石头',waves:3,time:0},
    {name:'火山之眼',how:'眼睛闭着才可以动，睁开就停下来！',waves:3,time:100},
    {name:'一起按',how:'每个开关都要有人站着，才会过！',waves:5,time:110}
  ];
  // lvs: the pool three are drawn from, easier ones first; last: always the third one
  const DIFFS={easy:{name:'Easy',lvs:[2,5,13,12,6],hearts:1.25,k:0.9},medium:{name:'Medium',lvs:[4,13,3,11,12,8],hearts:1,k:1},hard:{name:'Hard',lvs:[7,12,11,9],last:10,hearts:0.85,k:1.12}};
  const TIERS=['easy','medium','hard','inferno'];
  Object.assign(DIFFS,{inferno:{name:'Inferno',lvs:[],hearts:0.8,k:1.2}});
  // the mini-games with four difficulties, and what each difficulty adds
  const KINDS={
    9:['1 条慢蛇','1 条快蛇','2 条蛇一起追','3 条蛇，地板还会缩小'],
    12:['睁眼前会先提醒','提醒很短，突然就睁开','会假装睁眼骗你','假装睁眼，还多了红格'],
    11:['路很宽，岩浆慢慢涨','路变窄','岩浆涨得很快','有些石头会碎掉'],
    13:['开关少','开关多，还有红格','开关会换位置','要照号码 1、2、3 按，按错会烫'],
    7:['每边 1 条雷射','每边 2 条','2 条，转得快','转得更快，还会突然倒转'],
    10:['巨人动作慢','会横扫和直劈','出拳更快','两招一起来']};
  const tr=L=>L.tr??1;
  // the rules on the card before a level: what to do, what burns, how to help; a harder difficulty only says what is new
  const RULES={9:['踩灭所有蓝格','别碰到岩浆蛇，它会追人'],12:['眼睛闭着：快跑去踩蓝格','眼睛睁开：马上停，动了就被烫'],11:['踩着石头爬到最上面','岩浆从下面涨上来，别停太久'],
    13:['每个开关都要有人站着','同时站好，才会过'],7:['踩灭所有蓝格','躲开旋转的雷射'],10:['踩蓝格就是打巨人','格子变橘色：拳头要来了，快走开']};
  const rules=L=>!L.kd?[LEVELS[L.lv].how,...(L.lv===8?[]:['被烫了：答对一题就回来'])]:L.k>1&&!L.fs?[]:[...RULES[L.lv],'被烫了：答对一题就回来'];
  const title=L=>L.kd?LEVELS[L.lv].name:`${DIFFS[L.df].name} ${L.k}/3`;
  const TEAMS=[{name:'蓝色',col:'#2fa8ff',sym:'●'},{name:'黄色',col:'#ffd23f',sym:'▲'},{name:'绿色',col:'#4dff88',sym:'■'},{name:'粉色',col:'#ff6bd6',sym:'★'}];
  const INTRO=7000,READY=3000,AFTER=4500,PROT=2500,WAVE=1300,SHOW=3500,ISLES=6,ASKS=3,SNAKE=7;
  const col=i=>i%COLS,row=i=>Math.floor(i/COLS);
  const cx=i=>OX+(col(i)+0.5)*T,cy=i=>OY+(row(i)+0.5)*T;
  const cellAt=(x,y)=>clamp(Math.floor((x-OX)/T),0,COLS-1)+clamp(Math.floor((y-OY)/T),0,ROWS-1)*COLS;
  const near=i=>{const o=[],c=col(i),r=row(i);if(c)o.push(i-1);if(c<COLS-1)o.push(i+1);if(r)o.push(i-COLS);if(r<ROWS-1)o.push(i+COLS);return o;};
  const confine=(x,y)=>({x:clamp(x,OX+PR,OX+COLS*T-PR),y:clamp(y,OY+PR,OY+ROWS*T-PR)});
  const walk=(x,y,dx,dy,d)=>confine(x+dx*d,y+dy*d);
  const hash=(seed,i)=>rng((seed*7919+i*104729+13)>>>0)();
  const ring=i=>Math.min(col(i),COLS-1-col(i),row(i),ROWS-1-row(i));
  const bossCell=i=>row(i)<2&&col(i)>=5&&col(i)<=10;
  const eyeCell=i=>col(i)>5&&col(i)<10&&row(i)>2&&row(i)<6;
  const kk=L=>pace(L)*(DIFFS[L.df]?.k||1);        // …and quicker on a harder difficulty (levels 11–13)
  const pace=L=>1-0.12*(L.ez||0);                 // each retry: hazards a little slower
  // which tiles are out, as 36 hex digits
  const none=()=>'0'.repeat(N/4);
  const has=(s,i)=>!!(parseInt(s[i>>2],16)>>(i&3)&1);
  const put=(s,i)=>{const k=i>>2;return s.slice(0,k)+(parseInt(s[k],16)|1<<(i&3)).toString(16)+s.slice(k+1);};
  const live=(L,t)=>!!L&&!L.gate&&(L.st==='go'||L.st==='intro')&&t>=L.t0;

  /* ── What a wave's floor looks like: blue[i] (0 none; 1…4 whose colour), red[i], path (level 4) ── */
  const SHAPES=[(c,r)=>(c+r)%2===0,(c)=>c%3===1,(c,r)=>r%2===0&&c>0&&c<15,(c,r)=>Math.abs(c-7.5)+Math.abs(r-4)*1.6<5.2,(c,r)=>{const m=Math.min(c,15-c,r,8-r);return m===1||m===3;},
    (c,r)=>(c+r)%5<2,(c,r)=>{const x=(c-7.5)/4.6,y=-(r-3.9)/3.6,a=x*x+y*y-0.9;return a*a*a-x*x*y*y*y<=0;},(c,r)=>c%4<2&&r%3<2];
  function connected(open){let s=open.indexOf(1);if(s<0)return false;const seen=new Uint8Array(N),q=[s];seen[s]=1;let n=1;
    while(q.length)for(const j of near(q.pop()))if(open[j]&&!seen[j]){seen[j]=1;n++;q.push(j);}
    let all=0;for(const v of open)all+=v;return n===all;}
  // a big class clears a floor in seconds: more waves for them
  const WAVES={2:[3,6,7],3:[3,5,4],5:[2,4,5],7:[3,3,4],9:[3,5,5],11:[3,4,5],12:[3,5,5],13:[5,7,7]};
  const wavesFor=(lv,n)=>WAVES[lv]?.[n<=5?0:n<=14?1:2]||LEVELS[lv].waves;
  // a mini-game is longer: a question after every wave (small class) or after every two (bigger: they clear one in seconds)
  const nwFor=(kd,lv,n)=>kd&&[7,9,12].includes(lv)?n<=5?4:n<=14?6:8:kd&&lv===11?n<=5?3:4:wavesFor(lv,n);
  const targets=L=>({9:clamp(Math.round(7+L.n*1.3),10,42),10:clamp(Math.round(6+L.n*1.2),9,44),5:clamp(Math.round(8+L.n*1.4),12,46)}[L.lv]||clamp(Math.round(9+L.n*2),14,66));
  const memo=new Map();
  function layout(L,w=L.w){
    const key=`${L.seed}|${L.lv}|${w}|${L.n}|${L.tms||0}|${L.ez||0}|${tr(L)}`,hit=memo.get(key);if(hit)return hit;
    const R=rng((L.seed*31+w*977+L.lv*7)>>>0),blue=new Uint8Array(N),red=new Uint8Array(N),o={blue,red,path:null,n:0,open:null,sw:[],sws:[]};
    const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
    const cells=mix([...Array(N).keys()]),want=targets(L);
    const redN={2:w?0.25+w*0.04:0,13:[w>1?0.07:0,w?0.1+w*0.03:0,w?0.08+w*0.02:0,w?0.06+w*0.02:0][tr(L)],12:tr(L)===3?0.1+w*0.02:0}[L.lv]||0;
    if(redN){   // red tiles that never cut the floor in two
      const open=Uint8Array.from({length:N},(_,i)=>L.lv===12&&eyeCell(i)?0:1);let k=Math.round(N*Math.max(0.04,redN-(L.ez||0)*0.03));   // (the first wave is a warm-up without red)
      for(const i of cells){if(!k)break;if(!open[i])continue;open[i]=0;if(connected(open)){red[i]=1;k--;}else open[i]=1;}
    }
    if(L.lv===4){   // a winding path between the two ends
      const rev=w%2===1,path=[];let r=1+Math.floor(R()*(ROWS-2));
      for(let c=1;c<COLS-1;c++){path.push(c+r*COLS);if(c%2===0&&c<COLS-2){const to=clamp(r+Math.floor(R()*7)-3,0,ROWS-1);while(r!==to){r+=Math.sign(to-r);path.push(c+r*COLS);}}}
      o.path=rev?path.reverse():path;o.home=rev?COLS-1:0;o.goal=rev?0:COLS-1;for(const i of path)blue[i]=1;o.n=path.length;
    }else if(L.lv===5){   // everyone's own colour; the dark tiles between stay one connected way round
      const open=new Uint8Array(N).fill(1),k=L.tms||2;let n=0;
      for(const i of cells){if(n>=want)break;open[i]=0;const ok=connected(open)&&[i,...near(i)].every(j=>open[j]||near(j).some(m=>open[m]));if(ok)blue[i]=1+n++%k;else open[i]=1;}
      o.n=n;
    }else if(L.lv===11){   // stepping stones up the volcano: one to three ways up. Long ledges joined by single stones,
      // so a stone won with a right answer is a short cut
      const open=o.open=new Uint8Array(N);for(let c=0;c<COLS;c++)open[c]=open[c+(ROWS-1)*COLS]=1;
      const ways=(L.n<=6?1:L.n<=20?2:3)+(L.ez?1:0)+(tr(L)===0||tr(L)===3?1:0),wide=c=>c+1<COLS?c+1:c-1;
      for(let k=0;k<ways;k++){let c=Math.floor((k+R())*COLS/ways);for(let r=ROWS-2;r>0;r--){open[c+r*COLS]=1;if(tr(L)===0)open[wide(c)+r*COLS]=1;if(r%2===0)continue;const far=4+w+Math.floor(R()*4),to=c+far<COLS&&(c-far<0||R()<0.5)?c+far:Math.max(0,c-far);while(c!==to){c+=Math.sign(to-c);open[c+r*COLS]=1;}}}
    }else if(L.lv===13){   // switches, apart from each other
      // (moving ones: four sets of places; numbered ones are hot while locked, so they never cut the floor in two either)
      const open=Uint8Array.from(red,v=>v?0:1),used=new Set();
      for(let k=0;k<(tr(L)===2?4:1);k++){const sw=[];
        for(const gap of [3,2,1])for(const i of cells){if(sw.length>=SW||!open[i]||used.has(i)||!sw.every(j=>Math.max(Math.abs(col(i)-col(j)),Math.abs(row(i)-row(j)))>=gap))continue;
          if(tr(L)===3){open[i]=0;if(!connected(open)){open[i]=1;continue;}}sw.push(i);used.add(i);}
        o.sws.push(sw);}
      o.sw=o.sws[0];
    }else if(L.lv!==6&&L.lv!==8){
      const fits=i=>!red[i]&&!(L.lv===12&&eyeCell(i))&&!(L.lv===9&&tr(L)===3&&ring(i)<2)&&!(L.lv===10&&bossCell(i));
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
  function fans(L,t){const lt=(t-L.t0)/1000,a0=hash(L.seed,3)*6.28,b=tr(L)?2:1,w=[0.55,0.42,0.54,0.6][tr(L)]*pace(L);
    const u=lt%10,turn=w*(tr(L)===3?Math.floor(lt/10)*4+(u<7?u:14-u):lt);   // (Inferno: seven seconds on, three back)
    return [0,1].map(k=>({x:OX+(k?12:4)*T,y:OY+4.5*T,r:4.25*T,a:Array.from({length:b},(_,j)=>a0+k+(k?-1:1)*turn+j*2*Math.PI/b),on:lt>1.6}));}
  /* ── Level 8: answer zones (columns A–E over the top seven rows; the two bottom rows are where you start) ── */
  const zoneOf=(i,k)=>row(i)>=7?0:1+Math.floor(col(i)*k/COLS);
  /* ── Level 11: the lava climbs a row at a time, from the bottom; rowAt(L,r): when row r goes under (the top never does) ── */
  const rowAt=(L,r)=>L.wt+(5500+(ROWS-1-r)*(2500-L.w*200))/kk(L)/[1,1,1.15,1.08][tr(L)];
  const lavaRow=(L,t)=>{let r=ROWS;while(r>1&&t>=rowAt(L,r-1))r--;return r;};   // the highest row under the lava (ROWS: none)
  // Inferno: some of the stones crumble, over and over: 0 firm · 1 shaking · 2 gone for a moment
  function crumble(L,i,t){
    if(L.lv!==11||tr(L)!==3||row(i)===0||row(i)===ROWS-1||L.xs?.includes(i)||hash(L.seed,i+700+L.w*200)>0.18)return 0;
    const e=t-L.wt+hash(L.seed,i+900)*5200,c=e%5200;if(e<5200)return 0;return c>3700?2:c>2700?1:0;
  }
  /* ── Level 12: the volcano's eye: shut (move!), waking (a warning), open (nobody moves). It says what now, since when and until when ── */
  function eye(L,t){
    let s=L.t0+800;if(t<s)return {st:'shut',i:0,at:L.t0,until:s};
    for(let i=0;i<80;i++){const a=(2800+hash(L.seed,i+300)*2800)/kk(L),b=[850,500,500,450][tr(L)]/pace(L),fake=tr(L)>=2&&i>0&&hash(L.seed,i+800)<0.35,c=fake?0:1700+hash(L.seed,i+500)*1300;
      if(t<s+a)return {st:'shut',i,at:s,until:s+a};if(t<s+a+b)return {st:'wake',i,at:s+a,until:s+a+b};if(t<s+a+b+c)return {st:'open',i,at:s+a+b,until:s+a+b+c};s+=a+b+c;}
    return {st:'shut',i:80,at:s,until:1e12};
  }
  const FREEZE=450;   // this long after the eye opens moving is still forgiven
  /* ── Level 13: L.m people have to stand on the switches at the same time: how many on each (a big class: two on some) ── */
  const SW=12;
  const MOVE=9000,moveT=L=>MOVE+(L.ez||0)*2500;   // (Hard) the switches change places this often
  const swAt=(L,t)=>{const o=layout(L);return tr(L)===2?o.sws[Math.max(0,Math.floor((t-L.wt)/moveT(L)))%4]:o.sw;};
  const movesIn=(L,t)=>tr(L)===2&&t>L.wt?moveT(L)-(t-L.wt)%moveT(L):1e9;
  const grp=L=>Math.ceil(Math.min(L.m||1,SW)/4);   // (Inferno) this many share a number
  const needs=L=>{const m=L.m||1,c=Math.min(m,SW);return Array.from({length:c},(_,j)=>1+(j<m-c?1:0));};
  const pressed=(L,ps,t)=>{const sw=swAt(L,t);return needs(L).map((_,j)=>L.nx&&j>=L.nx?0:ps.reduce((a,p)=>a+(!p.out&&!p.bub&&!p.away&&cellAt(p.x,p.y)===sw[j]?1:0),0));};
  /* ── Level 10: the giant's attacks: a warning, then a slam ── */
  function slam(L,t){
    const q=tr(L),gap=[5200,4500,3900,3400][q]/pace(L),lt=t-L.t0-2600;if(lt<0)return null;const i=Math.floor(lt/gap),e=lt-i*gap,warn=1500+(L.ez||0)*250;
    if(e>warn+650)return null;
    const key=`s${L.seed}|${i}|${q}`;let o=memo.get(key);
    if(!o){const kind=Math.floor(hash(L.seed,i+200)*(q?4:2)),R=rng((L.seed*17+i*313)>>>0),on=new Uint8Array(N),fists=[];
      if(kind===0||q===3||q&&i>9)for(let k=0;k<(L.n>12?5:4);k++){const c=1+Math.floor(R()*(COLS-2)),r=3+Math.floor(R()*(ROWS-4));fists.push(c+r*COLS);for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)on[c+x+(r+y)*COLS]=1;}
      if(kind===1){const r=2+Math.floor(R()*5);for(let c=0;c<COLS;c++)for(let y=0;y<3;y++)on[c+(r+y)*COLS]=1;}
      if(kind===2){const c0=Math.floor(R()*4);for(let c=c0;c<COLS;c+=4)for(let r=0;r<ROWS;r++){on[c+r*COLS]=1;if(c+1<COLS)on[c+1+r*COLS]=1;}}
      if(kind===3)for(let k=0;k<N;k++)on[k]=(col(k)+row(k)+i)%2;
      o={i,kind,on,fists};memo.set(key,o);}
    return {...o,hot:e>=warn,k:Math.min(1,e/warn)};
  }

  /* ── The heat of every tile at time t: 0 fine · 1 about to burn (blinking) · 2 burns · 3 burns but looks dark (level 4) ── */
  let heatKey='',heatVal=null;
  function heat(L,t){
    const key=`${L.id}|${L.w}|${t}|${L.t0}|${L.wt}|${L.gate||0}|${L.nx||0}|${L.xs?L.xs.length:0}`;if(key===heatKey)return heatVal;
    const h=new Uint8Array(N);
    if(live(L,t)){
      const lt=t-L.t0,k=pace(L);
      if(L.lv===2||L.lv===13||L.lv===12){const {red,sw}=layout(L),hot=t<L.wt+900?1:2;for(let i=0;i<N;i++)if(red[i])h[i]=hot;else if(L.lv===12&&eyeCell(i))h[i]=2;
        if(L.nx)for(let j=L.nx;j<needs(L).length;j++)h[sw[j]]=hot;}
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
        if(tr(L)===3)for(let i=0;i<N;i++){const r=ring(i),at=r===0?20000:r===1&&!(L.ez>0)?42000:1e9;if(lt>=at)h[i]=2;else if(lt>=at-3000&&h[i]<1)h[i]=1;}
      }else if(L.lv===11){const {open}=layout(L),top=lavaRow(L,t),near=lavaRow(L,t+900);
        for(let i=0;i<N;i++){const r=row(i),c=open[i]?crumble(L,i,t):0;h[i]=r>=top||c===2?2:c?1:!open[i]&&!L.xs?.includes(i)?t<L.wt+900?1:2:r>=near?1:0;}
      }else if(L.lv===10){const s=slam(L,t);for(let i=0;i<N;i++){if(bossCell(i))h[i]=2;else if(s&&s.on[i])h[i]=s.hot?2:1;}}
    }
    heatKey=key;heatVal=h;return h;
  }
  /* Is (x,y) deadly at t for someone of team tm (mv: walking now)? The middle of the explorer has to be well inside the tile. */
  function danger(L,t,x,y,tm=1,mv=false){
    if(!live(L,t)||L.lv===8)return false;   // (level 8 is judged by the teacher's computer)
    const i=cellAt(x,y),edge=Math.min(x-OX-col(i)*T,OX+(col(i)+1)*T-x,y-OY-row(i)*T,OY+(row(i)+1)*T-y),inset=L.lv===4||L.lv===5||L.lv===11?14:8;
    if(L.lv===12&&mv){const e=eye(L,t);if(e.st==='open'&&t>e.at+FREEZE)return true;}
    if(L.lv===7){for(const f of fans(L,t)){if(!f.on)continue;const dx=x-f.x,dy=y-f.y;for(const a of f.a){const al=dx*Math.cos(a)+dy*Math.sin(a);if(al>14&&al<f.r&&Math.abs(-dx*Math.sin(a)+dy*Math.cos(a))<10)return true;}}return false;}
    if(edge<inset)return false;
    if(L.lv===5){const b=layout(L).blue[i];return !!b&&b!==tm&&t>L.wt+700&&!has(L.got,i);}
    return heat(L,t)[i]>=2;
  }
  // a tile this player can put out by stepping on it now
  function isTarget(L,i,tm,t){if(!live(L,t)||t<L.wt)return false;const b=layout(L).blue[i];return !!b&&(L.lv!==5||b===tm)&&!has(L.got,i);}
  // may a right answer help the class now, without having been burned? (level 11: always, it adds a stone)
  const canHelp=L=>L.lv!==8&&(L.lv===11||L.hp<L.cap);
  // level 4: the way shows at the start, and again for a second every nine
  const pathShown=(L,t)=>{const e=t-L.wt;return e<SHOW+(L.ez||0)*900||e%9000>7900;};
  const heartsFor=(n,ez=0,df='medium')=>Math.round(clamp(4+n*0.7,6,28)*DIFFS[df].hearts)+ez*(1+Math.round(n/8));

  /* What both screens say: the time left, how far, and (level 6) the colour being called */
  function status(L,t){
    const {blue}=layout(L),o=L.lv===6&&live(L,t)?isle(L,t):null;let left=0;for(let i=0;i<N;i++)if(blue[i]&&!has(L.got,i))left++;
    const call=o&&t>=o.s&&t<o.end?{...TEAMS[isles(L,o.k).call-1],left:Math.max(0,o.hot-t)}:null;
    const text=L.gate?`开门 ${(L.gd||[0,1]).join('/')}`:L.lv===4?`到对岸 ${(L.dn||[0,'—']).join('/')} 人`:L.lv===6?`第 ${Math.min(ISLES,(o?o.k:0)+1)}/${ISLES} 次`:L.lv===8?`第 ${Math.min(ASKS,(L.nq||0)+(L.an?0:1))}/${ASKS} 题`
      :L.lv===10?`巨人体力 ${Math.ceil(L.b[0]/L.b[1]*100)}%`
      :L.lv===11?`到山顶 ${(L.dn||[0,'—']).join('/')} 人 · 第 ${L.w+1}/${L.nw} 座`:L.lv===13?`开关 ${(L.pr||[0,L.m]).join('/')} · 第 ${L.w+1}/${L.nw} 组`:`剩 ${left} 格 · 第 ${L.w+1}/${L.nw} 波`;
    return {time:L.tE?Math.max(0,L.tE-Math.max(L.gate||t,L.t0)):0,text,call,left};
  }

  /* The rules card before a level (both screens): what to do, and in yellow what this difficulty adds. */
  const cardHtml=L=>`<em class="t-${L.df}">${L.kd?DIFFS[L.df].name.toUpperCase():title(L).toUpperCase()}</em><b>${LEVELS[L.lv].name}</b><ul>${rules(L).map(x=>`<li>${x}</li>`).join('')}${L.kd?`<li class="new">${L.k>1?'这关不同：':'这关：'}${KINDS[L.lv][L.tr]}</li>`:''}</ul>`;
  /* What is about to happen, counted down: {text,left} (switches moving, the lava starting to climb) */
  function soon(L,t){
    if(!live(L,t)||L.st!=='go')return null;
    if(L.lv===13){const m=movesIn(L,t);if(m<3000)return {text:'开关要换位置',left:m};}
    if(L.lv===11){const m=rowAt(L,ROWS-1)-t;if(m>0&&m<3000)return {text:'岩浆要涨上来了',left:m};}
    if(L.lv===9&&tr(L)===3)for(const at of [20000,L.ez>0?1e9:42000]){const m=L.t0+at-t;if(m>0&&m<3000)return {text:'地板要缩小了',left:m};}
    return null;
  }
  /* The sounds of a level, by the clock: call cue(L,t,play) every frame; each screen has its own memory of what it played. */
  function cues(){
    let id='',eyeSt='',tock=0,warnAt='',nx=0,dir=0,stones='',on=false;
    return (L,t,sfx)=>{
      if(L.id+'|'+L.w!==id){id=L.id+'|'+L.w;eyeSt='';warnAt='';nx=L.nx||0;stones='';dir=0;on=false;}
      if(!live(L,t)||L.st!=='go'){eyeSt='';return '';}
      if(L.tE){const s=Math.ceil((L.tE-t)/1000);if(s!==tock){tock=s;if(s>0&&s<=10)sfx(s<=3?'hurry3':'hurry');}}
      const S=soon(L,t),k=S?S.text+Math.ceil(S.left/1000):'';if(k!==warnAt){if(k)sfx('warn');else if(warnAt&&L.lv===13)sfx('jump');warnAt=k;}
      if((L.nx||0)!==nx){if((L.nx||0)>nx)sfx('unlock');nx=L.nx||0;}
      if(L.lv===9){const n=1+Math.floor((t-L.t0)/11000);if(n>dir)sfx('hiss');dir=n;}
      if(L.lv===7){const f=fans(L,t)[0],d=fans(L,t+60)[0].a[0]>f.a[0]?1:-1;if(f.on&&!on)sfx('laseron');on=f.on;if(dir&&d!==dir)sfx('turn');dir=d;}
      if(L.lv===11&&tr(L)===3){let n='';const {open}=layout(L);for(let i=0;i<N;i++)if(open[i]&&crumble(L,i,t)===1)n+=i+',';if(n.length>stones.length)sfx('crumble');stones=n;}
      if(L.lv!==12)return '';
      const e=eye(L,t).st,was=eyeSt;if(e===was)return '';eyeSt=e;
      if(e==='wake')sfx('wake');else if(e==='open')sfx('eyeopen');else if(was==='open')sfx('eyeshut');else if(was==='wake')sfx('fake');
      return was||e!=='shut'?e:'';
    };
  }
  const BURN={7:'zap',9:'bite',10:'squash',12:'stare',13:'locked'};
  const burnSound=(L,x,y)=>L.lv===12&&layout(L).red[cellAt(x,y)]||L.lv===13&&layout(L).red[cellAt(x,y)]?'burn':BURN[L.lv]||'burn';
  const musicOf=(L,quiet)=>L.gate?'gate':L.st!=='go'||quiet?null:L.kd||KINDS[L.lv]?`g${L.lv}:${tr(L)}`:{easy:'lv1',medium:'lv2',hard:'lv3'}[L.df]||'lv3';

  /* Failed: how close it was (both screens say so) */
  function miss(L,t){
    const s=status(L,t),far=L.w<L.nw-1;
    if(L.lv===10){const p=Math.ceil(L.b[0]/L.b[1]*100);return `${p<=30?'差一点点！':''}巨人只剩 ${p}% 体力`;}
    if(L.lv===8)return `答完 ${L.nq||0}/${ASKS} 题`;if(L.lv===6)return `撑过 ${L.rk||0}/${ISLES} 次`;
    if(L.lv===4||L.lv===11){const [a,b]=L.dn||[0,1];return far?`到了第 ${L.w+1}/${L.nw} 次`:`差一点点！还差 ${Math.max(1,b-a)} 个人`;}
    if(far)return `到了第 ${L.w+1}/${L.nw} ${L.lv===13?'组':'波'}`;
    if(L.lv===13){const [a,b]=L.pr||[0,1];return `差一点点！最后一组还差 ${Math.max(1,b-a)} 个人`;}
    return `${s.left<=12?'差一点点！':''}最后一波只剩 ${s.left} 格`;
  }

  /* ── The referee's side (the teacher's computer): g is the game of engine.js ── */
  function host(g,{rnd,fx,order,here}){
    const H={},inn=()=>order().filter(p=>here(p));
    const single=()=>g.qs.map((q,i)=>i).filter(i=>g.qs[i].type==='mc'&&g.qs[i].answer?.length===1&&g.qs[i].options?.length>=2);
    let fails=0,asked=[];
    // three levels of the pool, the ones this computer has shown least first (g.seen: level → how often)
    function draw(){
      const D=DIFFS[g.diff],n=D.last?2:3,by=D.lvs.map(l=>[(g.seen[l]||0)+rnd()*0.9,l]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(a=>a[1]);
      const lvs=D.lvs.filter(l=>by.includes(l));if(D.last)lvs.push(D.last);return lvs;
    }
    H.reset=()=>{fails=0;asked=[];g.won=[];g.stars=g.kind?[0,0,0,0]:[0,0,0];g.el=0;g.L=null;if(g.kind){g.lvs=TIERS.map(()=>g.kind);return;}g.lvs=g.plan||draw();for(const l of g.lvs)g.seen[l]=(g.seen[l]||0)+1;};
    function spawn(p,k=0){
      const L=g.L;let i;
      if(L.lv===4){const {home}=layout(L);i=home+(k%ROWS)*COLS;}
      else if(L.lv===11){   // the bottom row; later on, a stone a little above the lava
        const {open}=layout(L),top=lavaRow(L,g.ct),r=top>=ROWS?ROWS-1:Math.max(1,top-3),ok=[...Array(COLS).keys()].map(c=>c+r*COLS).filter(c=>open[c]||L.xs.includes(c));i=ok[(k*5)%ok.length];}
      else if(L.lv===8)i=(k%(COLS*2))+7*COLS;
      else{const {blue,red,sws}=layout(L),h=heat(L,g.ct),fs=L.lv===7?fans(L,g.ct):[],ok=[];
        for(let c=0;c<N;c++)if(!blue[c]&&!red[c]&&!h[c]&&!sws.some(a=>a.includes(c))&&!(L.lv===12&&eyeCell(c))&&!(L.lv===10&&bossCell(c))&&!(L.lv===9&&ring(c)<2)&&!fs.some(f=>Math.hypot(cx(c)-f.x,cy(c)-f.y)<f.r+T*0.4))ok.push(c);
        i=ok.length?ok[Math.floor(rnd()*ok.length)]:N/2;}
      const q=confine(cx(i)+(rnd()-0.5)*26,cy(i)+(rnd()-0.5)*26);p.x=q.x;p.y=q.y;p.dx=p.dy=0;p.pn++;p.kb=null;
    }
    g.fails=()=>fails;
    H.spawn=p=>{p.out=0;p.done=0;p.tm=1+p.seq%(g.L?.tms||1);if(g.L){p.must=g.L.gate?1:0;spawn(p,p.seq);p.prot=Math.max(g.ct,g.L.t0)+PROT;}};
    function begin(k,door){   // level k (1–3) of the chosen difficulty, or the mini-game on its difficulty k (1–4)
      const kd=g.kind?1:0,q=kd?k-1:Math.max(0,TIERS.indexOf(g.diff)),df=TIERS[q];let lv=g.lvs[k-1];if(lv===8&&!single().length)lv=7;   // no multiple-choice question in the list: the lasers instead
      const n=Math.max(1,inn().length),ez=Math.min(3,fails),base=heartsFor(n,ez,df),cap=Math.round(base*1.5),had=fails||!g.L?0:g.L.hp;
      const t0=g.ct+INTRO,D=LEVELS[lv];
      const L=g.L={id:g.id++,df,k,lv,tr:q,kd,of:kd?4:3,fs:!g.won.length&&!fails?1:0,gate:0,op:0,seed:1+Math.floor(rnd()*1e6),n,ez,st:'intro',t0,tE:D.time?t0+Math.round(D.time*1000*(1+0.15*ez)*(lv===13&&q===3?1.5:nwFor(kd,lv,n)>5&&kd?1.3:1)):0,w:0,wt:t0,got:none(),hp:clamp(Math.max(base,had),1,cap),cap,ts:g.ct,tms:0,nw:nwFor(kd,lv,n),bn:0};
      if(lv===11)L.xs=[];if(lv===13){L.m=crew();L.nx=q===3?grp(L):0;}
      if(lv===5)L.tms=n<2?1:n<=6?2:n<=14?3:4;
      if(lv===8)ask();
      if(lv===9){L.sn=Array.from({length:Math.min(4,[1,1,2,3][q]+(n>16?1:0))},(_,j)=>({t0:t0+1500,ms:Math.round([430,330,345,310][q]/pace(L)),c:[[0,N-1,COLS-1,N-COLS][j]]}));}
      if(lv===10){const hp=Math.round((18+n*10)*[0.6,0.85,1,1.2][q]);L.b=[hp,hp];}
      inn().forEach((p,i)=>{p.out=0;p.done=0;p.bub=0;p.must=0;p.cwait=0;p.tm=1+i%(L.tms||1);spawn(p,i);p.prot=t0+PROT;if(p.bt)p.bt.path=null;});
      if(door&&lv!==8)shut();
    }
    const crew=()=>Math.max(1,Math.min(24,Math.ceil(inn().length*(g.L?.tr===0?0.5:0.6))));   // (level 13) how many have to stand on switches
    /* ── The door after a wave: everything stops, everyone gets a question; it opens when four in five have one right.
       (The ones still thinking go on, safe in their bubble; whoever is through early may win hearts with more.) ── */
    const DOOR=0.8;
    function shut(){const L=g.L;L.gate=g.ct||1;L.op=0;for(const p of inn()){p.must=1;p.dx=p.dy=0;if(p.bt){p.bt.ans=0;p.bt.path=null;}}count();fx('gate',cx(N/2),cy(N/2));}
    function count(){const L=g.L,n=inn().length,need=Math.max(1,Math.round(n*DOOR));L.gd=[Math.min(need,n-inn().filter(p=>p.must).length),need];return L.gd[0]>=L.gd[1];}
    function open(){const L=g.L,d=g.ct-L.gate;L.gate=L.op=0;L.t0+=d;L.wt+=d-(L.st==='go'?WAVE:0);if(L.tE)L.tE+=d;for(const S of L.sn||[])S.t0+=d;if(L.lv===13){L.m=crew();L.pr=[0,L.m];L.nx=L.tr===3?grp(L):0;}
      for(const p of inn())p.prot=Math.max(p.prot||0,Math.max(L.wt,g.ct)+1500);fx('open',cx(N/2),cy(N/2));}
    // enough are through: 3, 2, 1 (time to look where to go), then on. Before a level its own countdown does that.
    function ready(){const L=g.L;if(L.op)return;if(L.st==='intro'){open();return;}L.op=g.ct+READY;fx('ready',cx(N/2),cy(N/2));}
    const doorDue=L=>L.lv!==8&&(L.nw<=4||L.w%2===0);
    function ask(){const L=g.L,pool=single().filter(i=>!asked.includes(i)),from=pool.length?pool:(asked=[],single()),q=from[Math.floor(rnd()*from.length)];
      asked.push(q);L.q=[q,Math.min(5,g.qs[q].options.length)];L.qt=0;L.an=0;for(const p of order()){p.still=g.ct;p.pick=0;}}
    function end(st){const L=g.L;if(L.st!=='go')return;L.st=st;L.ts=g.ct;
      for(const p of order()){p.out=0;p.bub=0;p.must=0;}
      g.el+=Math.max(0,g.ct-L.t0);
      if(st==='win'){g.won.push(L.k);L.star=stars(L);g.stars[L.k-1]=L.star[0]+L.star[1]+L.star[2];fails=0;}else fails++;}
    // three stars: through · hardly anybody burned (nobody, in a small class) · quick (a level without a clock: at the first go)
    function stars(L){const fast=L.tE?L.tE-g.ct>=(L.tE-L.t0)*0.5:!L.ez&&!L.redo;return [1,L.bn<=Math.floor(L.n/10)?1:0,fast?1:0];}
    H.skip=()=>{const L=g.L;if(!L||g.ph!=='play')return;if(L.gate){L.gate=L.op=0;for(const p of order())p.must=0;}if(L.st==='intro')L.st='go';if(L.st==='go'){L.st='win';L.sk=1;L.ts=g.ct-AFTER+800;fails=0;}};
    H.reveal=()=>{const L=g.L;if(L?.gate&&g.ph==='play'){ready();return true;}if(L?.lv===8&&L.st==='go'&&!L.qt){L.qt=g.ct+3000;return true;}return false;};
    function hurt(k,p){const L=g.L;L.hp=Math.max(0,L.hp-k);if(p)fx('burn',p.x,p.y,p.id,k?k+'❤':'');if(!L.hp)end('fail');}
    H.burn=p=>{const L=g.L;if(!L||L.st!=='go'||L.gate||p.out||(p.prot||0)>g.ct)return false;p.out=1;p.bub=0;p.dx=p.dy=0;p.cwait=0;p.burns++;g.tally.burn++;L.bn++;if(p.bt)p.bt.path=null;hurt(1,p);return true;};
    H.canAnswer=p=>{const L=g.L;return !!L&&(!!L.gate||L.st==='go'&&!!(p.must||p.out||canHelp(L)));};
    H.answered=(p,revive)=>{const L=g.L;
      const m=p.must;p.must=0;if(m||L.gate){p.score+=3;p.used++;fx(m?'charge':'heart',p.x,p.y,p.id);if(!m)L.hp=Math.min(L.cap,L.hp+1);
        if(revive){p.out=0;p.pn++;if(L.lv===4||L.lv===11)spawn(p,p.seq);}p.prot=Math.max(p.prot||0,g.ct+PROT);
        if(L.lv===11&&!L.gate&&heat(L,g.ct)[cellAt(p.x,p.y)]===2)spawn(p,p.seq);return;}
      if(revive){p.out=0;p.pn++;if(L.lv===11)stone(p);if(L.lv===4||L.lv===11)spawn(p,p.seq);p.prot=g.ct+PROT;fx('back',p.x,p.y,p.id);}
      else{L.hp=Math.min(L.cap,L.hp+1);p.score+=3;p.used++;
        if(L.lv===11){stone(p);if(heat(L,g.ct)[cellAt(p.x,p.y)]===2){spawn(p,p.seq);p.prot=g.ct+PROT;}}else fx('heart',p.x,p.y,p.id);}};
    // level 11: a right answer puts one more stone in the lava, for everyone: not far above it, best where it joins two
    function stone(p){
      const L=g.L,{open}=layout(L),is=i=>open[i]||L.xs.includes(i),top=lavaRow(L,g.ct);let best=-1,bs=-1;
      for(let i=COLS;i<(ROWS-1)*COLS;i++){const r=row(i);if(is(i)||r>=top-1)continue;const j=near(i).filter(is).length;if(!j)continue;const s=j*2+(r>=top-6?1.5:0)+rnd()*2;if(s>bs){bs=s;best=i;}}
      if(best>=0){L.xs.push(best);fx('stone',cx(best),cy(best),p.id);}
    }
    /* Tiles stepped on: each counts once, for whoever's message came first. */
    H.steps=(p,m)=>{const L=g.L;if(!L||L.st!=='go'||L.gate||Number(m.L)!==L.id||Number(m.w)!==L.w||!Array.isArray(m.h))return;
      for(const v of m.h.slice(0,40)){const i=Number(v);if(i>=0&&i<N&&Number.isInteger(i))step(p,i);if(L.st!=='go')return;}};
    function step(p,i){
      const L=g.L,{blue}=layout(L);if(!blue[i]||has(L.got,i)||(L.lv===5&&blue[i]!==p.tm))return;
      L.got=put(L.got,i);if(L.lv===4)return;
      p.score++;p.safe++;g.tally.safe++;
      if(L.b){L.b=[L.b[0]-1,L.b[1]];if(L.b[0]<=0){L.b[0]=0;end('win');return;}}
      for(let k=0;k<N;k++)if(blue[k]&&!has(L.got,k))return;
      nextWave();
    }
    function nextWave(redo){const L=g.L;if(!redo){if(L.w+1>=L.nw){end('win');return;}L.w++;}else L.redo=(L.redo||0)+1;L.got=none();L.dn=null;L.wt=g.ct+WAVE;
      if(L.xs)L.xs=[];if(L.lv===13){L.m=crew();L.pr=[0,L.m];L.hold=0;L.nx=L.tr===3?grp(L):0;}
      if(L.lv===4||L.lv===11)for(const [k,p] of inn().entries()){p.done=0;p.out=0;spawn(p,k);p.prot=L.wt+PROT;}
      for(const p of order())if(p.bt)p.bt.path=null;
      if(!redo&&doorDue(L))shut();}
    // snakes: the way ahead is planned about two seconds early, toward the nearest explorer
    function snakes(){
      const L=g.L;for(const S of L.sn){
        while(S.c.length<Math.max(0,(g.ct-S.t0)/S.ms)+9){
          const at=S.c[S.c.length-1],own=S.c.slice(-SNAKE);let best=near(at)[0],bs=1e9;
          const prey=inn().filter(p=>!p.out&&!p.bub&&!p.must).sort((a,b)=>Math.hypot(a.x-cx(at),a.y-cy(at))-Math.hypot(b.x-cx(at),b.y-cy(at)))[0];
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
      const t=g.ct;if(!g.L)begin(g.kind?g.tier+1:1);
      let L=g.L;
      if(L.gate){if(count())ready();if(L.op&&t>=L.op)open();}
      if(L.st==='intro'&&!L.gate&&t>=L.t0)L.st='go';
      if(L.st==='win'||L.st==='fail'){if(t>=L.ts+AFTER){if(L.st==='win'&&L.k>=L.of)return 'clear';if(L.kd&&fails>=3)return 'over';begin(L.st==='win'?L.k+1:L.k,L.st==='win');}return '';}
      if(L.st==='go'&&!L.gate){
        if(L.tE&&t>=L.tE){L.late=1;end('fail');return '';}
        if(L.lv===9)snakes();
        if(L.lv===8)floorQuiz();
        if(L.lv===6){const o=isle(L,t);if(!o||o.k!==(L.rk||0)){for(const p of inn())if(!p.out){p.score++;p.safe++;g.tally.safe++;fx('safe',p.x,p.y,p.id,1);}L.rk=(L.rk||0)+1;if(o&&o.k%2===0)shut();}if(!o)end('win');}
        if(L.lv===4&&t>=L.wt){const {goal}=layout(L),list=inn();for(const p of list)if(!p.done&&!p.out&&col(cellAt(p.x,p.y))===goal){p.done=1;p.score+=3;p.safe++;g.tally.safe++;fx('safe',p.x,p.y,p.id,3);}
          L.dn=[list.filter(p=>p.done).length,Math.max(1,Math.ceil(inn().length*0.7))];if(L.dn[0]>=L.dn[1])nextWave();}
        if(L.lv===11&&t>=L.wt){const list=inn();for(const p of list)if(!p.done&&!p.out&&row(cellAt(p.x,p.y))===0){p.done=1;p.score+=3;p.safe++;g.tally.safe++;fx('safe',p.x,p.y,p.id,3);}
          L.dn=[list.filter(p=>p.done).length,Math.max(1,Math.ceil(inn().length*0.7))];
          if(L.dn[0]>=L.dn[1])nextWave();else if(t>=rowAt(L,1)+1500){fx('redo',cx(N/2),cy(N/2));nextWave(true);}}   // the lava is up and too few are: this climb again
        if(L.lv===13&&t>=L.wt){const list=inn();if(L.m>list.length)L.m=crew();   // (many left the room)
          const nd=needs(L),on=pressed(L,list,t);if(L.nx&&L.nx<nd.length&&nd.slice(0,L.nx).every((v,j)=>on[j]>=v)){L.nx=Math.min(nd.length,L.nx+grp(L));fx('unlock',cx(swAt(L,t)[L.nx-1]),cy(swAt(L,t)[L.nx-1]));}
          L.pr=[on.reduce((a,v,j)=>a+Math.min(v,nd[j]),0),L.m];
          if(L.pr[0]<L.m)L.hold=0;else if(!L.hold)L.hold=t;else if(t-L.hold>=700){const sw=swAt(L,t);for(const p of list)if(!p.out&&sw.slice(0,nd.length).includes(cellAt(p.x,p.y))){p.score+=2;p.safe++;g.tally.safe++;}nextWave();}}
        if(L.lv===5){   // a colour nobody has any more (they left): someone from the biggest team takes it over
          const {blue}=layout(L),list=inn();for(let c=1;c<=L.tms;c++)if(!list.some(p=>p.tm===c)&&blue.some((b,i)=>b===c&&!has(L.got,i))){const by=k=>list.filter(p=>p.tm===k);let big=[];for(let k=1;k<=L.tms;k++)if(by(k).length>big.length)big=by(k);if(big[0]){big[0].tm=c;big[0].prot=t+PROT;}}}
      }
      for(const p of order()){
        if(p.bot&&(L.st==='go'||L.gate))robot(p);
        if(p.out||L.st==='intro'||L.gate&&p.bot||!(p.dx||p.dy))continue;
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
      if(p.out||p.must){p.dx=p.dy=0;if(!B.ans)B.ans=t+G.C.BOT[0]+rnd()*G.C.BOT[1];if(t>=B.ans&&t>=(p.cwait||0)){B.ans=0;g.answer(p.id,p.q,G.botValue(g.qs[p.q],rnd()<0.72));}return;}
      if(L.gate)return;
      const here0=cellAt(p.x,p.y);
      if(isTarget(L,here0,p.tm,t))step(p,here0);if(L!==g.L||L.st!=='go')return;
      if((p.prot||0)<=t&&danger(L,t,p.x,p.y,p.tm,!!(p.dx||p.dy))){H.burn(p);return;}
      if(L.lv===12){const e=eye(L,t);if(e.st!=='shut'&&(e.st==='open'||t>e.at+300+B.k*300)&&hash(L.seed,e.i*41+p.seq+900)>0.04){p.dx=p.dy=0;return;}}
      if(t>=(B.think||0)){
        B.think=t+(L.lv===3||L.lv>=9?170:260)+rnd()*120;const dumb=rnd()<0.015,h=heat(L,t),lay=layout(L),later=L.lv===3?heat(L,t+450):h;
        const beam=i=>L.lv===7&&[0,250,500,750].some(d=>{const v=danger(L,t+d,cx(i),cy(i));return v||danger(L,t+d,cx(i)+20,cy(i)+20)||danger(L,t+d,cx(i)-20,cy(i)-20);});
        const shut=i=>!dumb&&(h[i]>=1||later[i]>=1||(L.lv===5&&lay.blue[i]&&lay.blue[i]!==p.tm&&!has(L.got,i))||beam(i));
        let goal=null;
        if(L.lv===4){if(p.done)return stop(p);goal=i=>col(i)===lay.goal;if(rnd()<0.012)B.slip=t+300;}
        else if(L.lv===6){const o=isle(L,t);if(o&&t>o.s+500+B.k*900){const {z,call}=isles(L,o.k);if(z[here0]===call)return stop(p);goal=i=>z[i]===call;}else return stop(p);}
        else if(L.lv===8){if(B.qid!==L.q[0]+'|'+(L.nq||0)){B.qid=L.q[0]+'|'+(L.nq||0);B.pick=rnd()<0.72?g.qs[L.q[0]].answer[0]:1+Math.floor(rnd()*L.q[1]);B.go=t+800+rnd()*2500;}
          if(t<B.go||L.qt||zoneOf(here0,L.q[1])===B.pick&&row(here0)<=2+p.seq%4)return stop(p);goal=i=>zoneOf(i,L.q[1])===B.pick&&row(i)<=2+p.seq%4;}
        else if(L.lv===11){if(row(here0)===0)return stop(p);goal=i=>row(i)===0;if(rnd()<0.01)B.slip=t+300;}
        else if(L.lv===13){const sw=swAt(L,t),nd=needs(L).slice(0,L.nx||99),on=pressed(L,inn(),t),j0=sw.indexOf(here0);if(j0>=0&&j0<nd.length&&on[j0]<=nd[j0])return stop(p);
          const aim=nd.map((_,j)=>inn().filter(q=>q!==p&&q.bot&&!q.out&&q.bt.sw===j&&q.bt.sww===L.wt).length);let bj=-1,bd=1e9;
          nd.forEach((v,j)=>{const d=Math.hypot(cx(sw[j])-p.x,cy(sw[j])-p.y);if(on[j]<v&&aim[j]<v&&d<bd){bd=d;bj=j;}});
          if(bj<0)bj=nd.findIndex((v,j)=>on[j]<v);B.sw=bj;B.sww=L.wt;if(bj<0)return stop(p);goal=i=>i===sw[bj];}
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

  const api={COLS,ROWS,N,T,OX,OY,LEVELS,TEAMS,TIERS,KINDS,cardHtml,soon,cues,burnSound,musicOf,rules,title,crumble,swAt,movesIn,grp,INTRO,AFTER,READY,ISLES,ASKS,SNAKE,DIFFS,SW,eyeCell,rowAt,lavaRow,eye,needs,pressed,canHelp,col,row,cx,cy,cellAt,near,walk,confine,has,put,none,live,layout,isle,isles,fans,zoneOf,slam,bossCell,ring,heat,danger,isTarget,pathShown,heartsFor,hash,status,miss,host};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.LavaLevels=api;
})(globalThis);
