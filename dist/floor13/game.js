/* 第 13 楼 FLOOR 13: the student's page. Opened from 线上练习 (quiz.html) as floor13/?quiz=ID; floor13/?demo plays sample
   questions without the cloud.
   Homework (not finished yet): every answer goes to lumi_quiz_answer, like the normal page, so the last right answer hands
   the homework in, whatever happens to the hearts. Already finished: lumi_quiz_check, the homework does not change.
   The best time and the toy book are kept on this phone (lumi-floor13-*). */
(() => {
  'use strict';
  const E=window.Floor13,A=window.Floor13Art,S=window.Floor13Audio,C=E.C;
  const cfg=window.STUDYLOG_CLOUD||{},qs=new URLSearchParams(location.search),DEMO=qs.has('demo'),QUIZ=qs.get('quiz')||'';
  const $=s=>document.querySelector(s),ui=$('#ui'),cv=$('#cv'),g=cv.getContext('2d'),TAU=Math.PI*2;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const me=(()=>{if(DEMO)return {id:'demo',name:'试玩 Demo',level:''};try{return JSON.parse(localStorage.getItem('lumi-student')||'null');}catch{return null;}})();
  const store={get(k,d){try{return JSON.parse(localStorage.getItem(`lumi-floor13-${k}-${me?.id}`))??d;}catch{return d;}},set(k,v){try{localStorage.setItem(`lumi-floor13-${k}-${me?.id}`,JSON.stringify(v));}catch{}}};

  /* ---------------- cloud (or the sample questions) ---------------- */
  const DEMO_Q=[
    {text:'2 + 3 × 4 = ?',type:'mc',options:['20','14','24','10'],a:[2]},
    {text:'太阳从东边升起。The sun rises in the east.',type:'mc',options:['对 True','错 False'],a:[1]},
    {text:'哪一个是质数？Which one is a prime number?',type:'mc',options:['9','15','21','23','27'],a:[4]},
    {text:'选出所有偶数 Choose all even numbers',type:'multi',options:['2','5','8','11'],a:[1,3]},
    {text:'水的化学式是？The chemical formula of water?',type:'fill',options:[],accept:['h2o']},
    {text:'1 公里 = ? 米  1 km = ? m',type:'mc',options:['10','100','1000'],a:[3]},
    {text:'植物用什么气体进行光合作用？Which gas do plants use for photosynthesis?',type:'mc',options:['氧气 Oxygen','二氧化碳 Carbon dioxide','氮气 Nitrogen'],a:[2]},
    {text:'x + 5 = 12，x = ?',type:'fill',options:[],accept:['7','x=7']}];
  const norm=t=>String(t??'').toLowerCase().replace(/\s+/g,'').replace(/₂/g,'2').replace(/0/g,'o');
  async function rpc(name,body){
    const res=await fetch(`${cfg.url}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const json=await res.json().catch(()=>null);if(!res.ok)throw Error(json?.message||res.statusText);return json;
  }
  const who={p_quiz:QUIZ,p_student:me?.id};let viaSent=false;
  const api={
    async start(){return DEMO?{title:'示范题目 Sample questions',questions:DEMO_Q.map(({text,type,options})=>({text,type,options})),step:0,done:false}:rpc('lumi_quiz_start',who);},
    async answer(i,ans){
      if(DEMO){const q=DEMO_Q[i];return {correct:q.type==='fill'?q.accept.some(a=>norm(a)===norm(ans)):JSON.stringify([...ans].sort())===JSON.stringify(q.a)};}
      if(replay)return rpc('lumi_quiz_check',{...who,p_step:i,p_answer:ans});
      const r=await rpc('lumi_quiz_answer',{...who,p_answer:ans});
      if(!viaSent){viaSent=true;rpc('lumi_quiz_via',{...who,p_via:'floor'}).catch(()=>rpc('lumi_quiz_via',{...who,p_via:'run'}).catch(()=>{}));}   // before the newest setup.sql is run only 'run' is known
      return r;
    }};

  /* ---------------- words ---------------- */
  const TOY={
    guest:['迷路的小布偶','Lost little dolls','蹲在角落里等人来带走。<b class="do">走近，按「带走」。</b>带走 3 个就多 1 颗心。','They wait for someone to take them home. Three of them mend one heart.'],
    bear:['纽扣熊','Button Bear','它听得到<b>跑步声</b>，也看得到<b>手电筒的光</b>。<b class="do">慢慢走。被发现就躲进蓝色柜子，或者冲回电梯！</b>','It hears you run and sees your torch. Walk. If it sees you, hide in a blue cupboard or run for the lift.'],
    wood:['木头人','The Wooden Man','你<b>看着它，它就不动</b>。你一转头，它就靠近！<b class="do">一直看着它，慢慢后退。看久了它会走开。</b>','It moves only when you do not look. Keep looking and back away; after a while it leaves.'],
    rabbit:['怕光兔','Dark Rabbit','仓库停电了。它在黑暗里一跳一跳靠近你。<b class="do">听声音，转过去用手电筒一直照它，它就逃！</b>','It hops to you in the dark. Turn and hold your torch on it until it runs.'],
    dancer:['音乐盒舞者','Music-box Dancer','有音乐时她看不见你。<b class="do">音乐一停，马上站着不动！</b>谁动，她就冲向谁。','While the music plays she cannot see. When it stops, stand still.'],
    arm:['长手娃娃','Long-arm Doll','她在<b>天花板</b>上爬。跑步会把她引过来。<b class="do">多看上面，不要走到她下面。</b>','She crawls on the ceiling. Running brings her. Look up, and do not walk under her.'],
    mimic:['模仿布偶','The Mimic','它混在小布偶里装乖，可是<b>有一个地方不对</b>：眼睛、嘴巴、手……<b class="do">看清楚才靠近！</b>','It pretends to be a lost doll, but one thing is wrong. Look well before you go near.'],
    king:['缝线熊王','The Patchwork King','1 楼没有零件要找，只有逃！<b class="do">一直往前跑，每过一个闸门就狂按关门，把它挡在后面。</b>','No parts here. Run, and shut every gate behind you.']};
  const SPOT={bear:['它看到你了！快跑！','Run! Lift or cupboard!'],wood:['它就在你后面！','Behind you!'],dancer:['她听到你动了！','She felt you move!'],arm:['她从天花板下来了！快跑！','She is coming down! Run!'],mimic:['是假的！快跑！','It is a fake! Run!'],king:['它醒了！跑！','It is awake! Run!'],rabbit:['快照它！','Light it up!']};
  const OFTEN=Object.keys(TOY);

  /* ---------------- state ---------------- */
  let quiz=null,replay=false,startStep=0,run=null,mode='boot',paused=false,mild=store.get('mode',me?.level==='F1'?'mild':'full')==='mild',wrongAt=new Set(),book=store.get('book',{});
  const glc=$('#gl');let V=null,W=0,H=0,D=1,L=null,cab=null,bars=null,backs={},shake=0,flash=0,fade=0,blink=0,clock=0,needleAt=13,parts=[],Q=1.5,slow=0,metLv=-1,stepAt=0,cryAt=0,creep=0,slats=null;

  const lay=()=>mode==='play'&&W>H*1.15?'side':'mid';
  function resize(){
    W=innerWidth;H=innerHeight;D=Math.min(2,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));cv.width=Math.round(W*D);cv.height=Math.round(H*D);sizeGl();L=null;slats=null;
  }
  function sizeGl(){const d=Math.min(Q,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));glc.width=Math.max(2,Math.round(W*d));glc.height=Math.max(2,Math.round(H*d));}
  function layout(){   // the lift door of the ride (and the title)
    const k=lay();if(L&&L.k===k)return;const U=k==='side'?(H-24)/3.62:Math.min(W*.42,H*.2),cy=(k==='side'?16:58)+2.1*U;
    if(L?.U!==U)backs={};L={k,cx:k==='side'?Math.max(U*1.2,W*.25):W/2,cy,U,d:Math.min(D,1.5)};cab=A.cabin(W,H,L);bars=gate();
  }

  function gate(){   // the folding gate: thin, so the floors behind it are seen
    const w=2*L.U,h=3*L.U,c=A.mk(w*L.d,h*L.d),q=c.getContext('2d');q.scale(L.d,L.d);q.lineCap='round';
    for(const [col,k] of [['#2a180a',3],['#c99a50',0]]){q.strokeStyle=col;for(let i=0;i<=5;i++){q.lineWidth=L.U*.035+k;q.beginPath();q.moveTo(i*w/5,0);q.lineTo(i*w/5,h);q.stroke();}q.lineWidth=L.U*.018+k;for(let i=0;i<5;i++)for(const s of [0,1]){q.beginPath();q.moveTo((i+s)*w/5,h*.38);q.lineTo((i+1-s)*w/5,h*.62);q.stroke();}}
    return c;
  }

  /* ---------------- the ride: floors fly past behind the folding gate ---------------- */
  const WALLS=['13','13','？','别回头','13','还没到','它在上面','13'],LOOKS=['bear','doll','wood','rabbit','arm','dancer'];
  const fall={y:0,v:0,ev:null,t:0,next:2500,k:'bear'};
  function fallTick(ms,wild){
    const f=fall;let want=wild?2.1:.55;f.t+=ms;
    if(wild&&!f.ev&&f.t>f.next){f.ev=['stuck','floor','dark',mild?'floor':'peek'][Math.floor(Math.random()*4)];f.t=0;f.k=LOOKS[Math.floor(Math.random()*6)];
      if(f.ev==='stuck'){S.play('stuck');jolt(12);buzz(80);}if(f.ev==='floor'){f.goal=Math.ceil(f.y+.6);}if(f.ev==='dark')S.play('lit');if(f.ev==='peek')S.play('scrape');}
    if(f.ev==='stuck'){want=0;f.v*=.6;if(f.t>1500){end();S.play('drop');f.v=5;jolt(8);}}
    else if(f.ev==='floor'){const d=f.goal-f.y;if(d>0){want=Math.max(.25,Math.min(2.1,d*2.2));f.v=want;if(d<.012){f.y=f.goal;f.v=0;f.t=0;S.play('ding');}}else{want=f.v=0;const n=Math.min(2,Math.floor(f.t/900));if(!mild&&n!==f.n){f.n=n;blink=260;S.at('step',0,.7);}if(f.t>3200){end();S.play('drop');f.v=4;jolt(6);}}}
    else if(f.ev==='dark'){blink=60;if(f.t>1100)end();}
    else if(f.ev==='peek'&&f.t>2600)end();
    f.v+=(want-f.v)*Math.min(1,ms/260);f.y+=f.v*ms/1000;
    if(wild&&f.v>.4&&shake<1.4)shake=1.4;
    function end(){f.ev=null;f.t=0;f.n=0;f.next=3500+Math.random()*4500;}
  }
  const back=i=>{const k=((i%13)+13)%13;return backs[k]||(backs[k]=A.corridor(Math.round(L.U*L.d),k,3));};
  function rideScene(){
    layout();const {cx,cy,U}=L,P=3.75*U,f=fall,i0=Math.floor(f.y),off=f.y-i0,top=cy-1.5*U;
    g.fillStyle='#050205';g.fillRect(0,0,W,H);g.save();g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    g.save();g.beginPath();g.rect(cx-U,top,2*U,3*U);g.clip();
    for(let n=0;n<2;n++){const i=i0+n,y=top+(n-off)*P;
      g.drawImage(back(i),cx-U,y,2*U,3*U);
      const stop=f.ev==='floor'&&i===f.goal,who=stop?f.k:i%3===1?LOOKS[((i*7)%6+6)%6]:null;
      if(who){const near=stop&&f.v===0?[1,1.45,2.1][Math.min(2,f.n||0)]:1,h=U*1.15*near;g.save();g.translate(cx,y+U*(1.98+(near-1)*.5));g.scale(h,h);A.figure(g,who==='doll'?'guest':who,900,{look:((i%6)+6)%6});g.restore();}
      const s=y+3*U,q=g.createLinearGradient(0,s,0,s+.75*U);q.addColorStop(0,'#1c1a1c');q.addColorStop(.12,'#6c675f');q.addColorStop(.85,'#4d4943');q.addColorStop(1,'#141214');g.fillStyle=q;g.fillRect(cx-U,s,2*U,.75*U+1);
      g.fillStyle='rgba(200,44,38,.95)';g.textAlign='center';g.font=`900 ${U*.34}px "Noto Sans SC",sans-serif`;g.fillText(WALLS[((i%8)+8)%8],cx,s+U*.5);}
    const dark=blink>0&&Math.sin(clock/26)>-.3?.9:f.v>1?.2+.15*Math.sin(f.y*TAU):.1;g.fillStyle=`rgba(4,2,8,${dark})`;g.fillRect(cx-U,top,2*U,3*U);
    if(blink>0&&f.ev){g.fillStyle='#ffb27a';for(const k of [-1,1]){g.beginPath();g.arc(cx+k*U*.09,cy-U*.12,U*.025,0,TAU);g.fill();}}
    if(f.ev==='peek'){const a=Math.sin(Math.min(1,f.t/2600)*Math.PI);g.save();g.translate(cx+U*.35,top-U*.5+a*U*.95);g.rotate(Math.PI+Math.sin(clock/300)*.08);g.scale(U*.5,U*.5);A.head(g,f.k==='doll'?'guest':f.k,{look:2,t:clock});g.restore();}
    g.drawImage(bars,cx-U,top,2*U,3*U);g.restore();
    g.drawImage(cab,0,0,W,H);A.needle(g,L,needleAt+(f.v>.5?Math.sin(clock/70)*.15:0));g.restore();
    const vg=g.createRadialGradient(cx,cy,U*.8,cx,cy,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(3,0,4,.6)');g.fillStyle=vg;g.fillRect(0,0,W,H);
  }

  /* ---------------- walking: 3-D picture (render.js) and what lies on top of it ---------------- */
  function walkScene(s,ms){
    const p=run.p,m=s.m,asp=W/H,fov=asp<1?Math.min(1.62,2*Math.atan(.5/asp)):1.12;s.fov=Math.atan(Math.tan(fov/2)*asp);
    const d=Math.hypot(m.x-p.x,m.y-p.y),hunted=m.st==='chase'||m.st==='rear',dg=m.st==='hide'?0:hunted?Math.max(.35,1-d/7):Math.max(0,.5-d/9);
    creep+=(dg-creep)*Math.min(1,ms/300);S.near(creep);
    V.draw(run,{clock,shake,danger:creep*(.75+.25*Math.sin(clock/140)),mild,light:blink>0?0:1,fov});
    if(p.hid)cupboard();else if(s.ph==='level')compass(s,p);
    if(stick&&s.ph==='level'&&!p.hid){const R=STICK;g.lineWidth=3;g.strokeStyle=p.run?'#ff7a5c':'rgba(243,230,200,.5)';g.beginPath();g.arc(stick.sx,stick.sy,R,0,TAU);g.stroke();g.fillStyle=p.run?'rgba(255,110,80,.75)':'rgba(243,230,200,.6)';const l=Math.hypot(stick.x-stick.sx,stick.y-stick.sy)||1,k=Math.min(1,R*1.15/l);g.beginPath();g.arc(stick.sx+(stick.x-stick.sx)*k,stick.sy+(stick.y-stick.sy)*k,24,0,TAU);g.fill();}
    if(s.ph==='level'&&s.d>0&&p.inLift||s.boss&&s.L.gates[s.gate]?.d>0&&!s.L.gates[s.gate].shut){const v=p.inLift?s.d:s.L.gates[s.gate].d,w=Math.min(240,W*.5);g.fillStyle='rgba(10,4,8,.7)';g.fillRect(W/2-w/2-3,H*.62-3,w+6,18);g.fillStyle=v>.66?'#8dd67a':'#ffc95e';g.fillRect(W/2-w/2,H*.62,w*v,12);}
  }
  function cupboard(){   // looking out through the slats
    if(!slats){slats=A.mk(W*D,H*D);const q=slats.getContext('2d');q.scale(D,D);const im=A.surface('bear','cupboard'),w=Math.min(W*.86,H*1.1),x=(W-w)/2,n=6,h=H*.56/n;q.fillStyle='#0b0709';q.fillRect(0,0,W,H);q.save();q.globalAlpha=.16;q.translate(W,0);q.scale(-1,1);q.drawImage(im,x-20,-H*.1,w+40,H*1.2);q.restore();q.globalAlpha=1;for(let i=0;i<n;i++)for(const k of [0,1])q.clearRect(x+k*(w/2+5),H*.16+i*h,w/2-5,h*.66);}
    g.drawImage(slats,0,0,W,H);
  }
  function compass(s,p){   // a small arrow: the nearest part, then the lift
    let q=null,b=1e9;if(s.boss){const n=s.L.gates.find(x=>!x.pass);if(n)q={x:n.x+1,y:n.y};}else if(s.got>=C.PARTS)q={x:s.L.lx+.5,y:s.L.ly+.4};else for(const o of s.L.parts){const d=Math.hypot(o.x-p.x,o.y-p.y);if(!o.got&&d<b){b=d;q=o;}}
    if(!q||p.inLift&&s.got>=C.PARTS)return;b=Math.hypot(q.x-p.x,q.y-p.y);
    const a=E.turn(Math.atan2(q.y-p.y,q.x-p.x)-p.a),x=W/2,y=H<=560?78:104;g.save();g.translate(x,y);g.fillStyle='rgba(18,8,12,.6)';g.beginPath();g.arc(0,0,25,0,TAU);g.fill();g.strokeStyle='#8a6a3a';g.lineWidth=2;g.stroke();
    g.rotate(a);g.fillStyle=s.got>=C.PARTS||s.boss?'#8dffb0':'#ffc95e';g.beginPath();g.moveTo(0,-19);g.lineTo(11,11);g.lineTo(0,5);g.lineTo(-11,11);g.fill();g.restore();g.fillStyle='#f3e6c8';g.font='700 13px "Noto Sans SC",sans-serif';g.textAlign='center';g.fillText(Math.round(b*2)+' 米',x,y+42);
  }
  function scare(s){
    const t=s.t/C.SCARE,m=s.m,k=s.boss?'king':m.k,o={look:m.look,odd:m.odd,t:clock},cx=W/2,cy=H*.46;
    if(mild){const a=Math.sin(Math.min(1,t*1.1)*Math.PI),r=Math.min(W,H)*.2;g.fillStyle='rgba(8,3,8,.45)';g.fillRect(0,0,W,H);g.save();g.translate(cx,H+r*1.4-a*r*2.9);g.scale(r,r);A.head(g,k,o);g.restore();return;}
    const z=t<.13?.35+t/.13*.75:1.1+t*.12,r=Math.min(W*.62,H*.4)*z,q=t<.75?12*(1-t):0;
    g.fillStyle='rgba(6,1,4,.8)';g.fillRect(0,0,W,H);
    const l=g.createRadialGradient(cx,cy,0,cx,cy,r*1.9);l.addColorStop(0,'rgba(190,60,30,.5)');l.addColorStop(1,'rgba(40,5,8,0)');g.fillStyle=l;g.fillRect(0,0,W,H);
    g.save();g.translate(cx+(Math.random()-.5)*q,cy+(Math.random()-.5)*q);g.rotate(Math.sin(clock/60)*.05);g.scale(r,r);A.head(g,k,{...o,open:1,rage:1});g.restore();
    if(t>.78){g.fillStyle=`rgba(4,1,4,${(t-.78)/.22})`;g.fillRect(0,0,W,H);}
  }
  function puff(n,c,sp=6){for(let i=0;i<n;i++){const a=Math.random()*TAU,q=Math.random()*sp;parts.push({x:W/2,y:H*.6,vx:Math.cos(a)*q,vy:Math.sin(a)*q-3,r:2+Math.random()*4,c:c[i%c.length],life:400+Math.random()*600});}}

  /* ---------------- playing ---------------- */
  function begin(){
    S.init();S.setMild(mild);wrongAt=new Set();const known={};for(const k of OFTEN)if((book[k]||0)>=(replay?1:2))known[k]=1;   // met before: no card
    run=E.create({seed:DEMO&&qs.has('seed')?+qs.get('seed'):Date.now()%1e9,first:DEMO?C.KINDS.find(k=>k===qs.get('first'))||null:null,total:quiz.questions.length,start:startStep,mild,known});
    ui.innerHTML='';mode='play';paused=false;metLv=-1;creep=0;ride=null;hudKey='';document.body.classList.add('playing');$('#hud').classList.remove('hidden');needleAt=run.floor();fade=1;
    if(store.get('how',0)){S.scene('play');run.begin();return;}
    S.scene('ride');S.play('card');showCard(`<div class="radio"><h2>怎么走 How to move</h2>${HOW}<button class="btn big" id="ok">我知道了 OK</button></div>`);
    $('#ok').onclick=()=>{store.set('how',1);hideCard();S.scene('play');run.begin();};
  }
  const HOW='<ul class="how"><li><b>左边拖＝走路</b>，拖远＝跑（<b class="do">跑步有声音</b>）<small>Drag left side: walk. Drag far: run, but it is loud.</small></li><li><b>右边拖＝转头看</b><small>Drag right side: look around.</small></li><li>找 <b>3 个发光的电梯零件</b>，回电梯<b class="do">狂按关门</b><small>Find 3 glowing parts, go back, tap CLOSE fast.</small></li><li>怕就躲进<b>蓝色柜子</b><small>Hide in the blue cupboards.</small></li></ul><p class="keys"><small>电脑 Computer：W A S D 走 · 滑鼠拖／← → 看 · Shift 跑 · E 动作 · F 手电筒</small></p>';
  let sayT=0;
  function say(zh,en,cls='',ms=1900){const b=$('#say');b.className=cls;b.innerHTML=`${zh}${en?`<small>${en}</small>`:''}`;b.style.animation='none';void b.offsetWidth;b.style.animation='';clearTimeout(sayT);sayT=setTimeout(()=>b.classList.add('hidden'),ms);}
  const buzz=p=>{try{navigator.vibrate?.(p);}catch{}};
  const jolt=n=>{shake=Math.max(shake,mild||matchMedia('(prefers-reduced-motion:reduce)').matches?n*.3:n);};
  const met=k=>{book[k]=(book[k]||0)+1;store.set('book',book);};
  function from(k,x,y,vol=1){const p=run.p,d=Math.hypot(x-p.x,y-p.y);S.at(k,Math.sin(E.turn(Math.atan2(y-p.y,x-p.x)-p.a))*.9,vol*Math.min(1.2,1.7/(1+d*.55)));}   // heard from where it is
  const mon=(k,v)=>from(k,run.s.m.x,run.s.m.y,v);
  const ON={
    card(e){radio(e.id);},
    arrive(e){S.scene('play');S.play('open');stepAt=0;if(e.kind==='dancer')S.box(true);if(e.kind==='rabbit')blink=900;},
    level(){const s=run.s;if(s.boss)say('跑！不要回头！','Run!','bad',1800);else say(s.got?`还差 ${C.PARTS-s.got} 个零件`:'走出去，找 3 个发光的零件','Find the glowing parts');},
    foot(e){S.play(e.run?'footrun':'foot');},
    part(e){S.play('part');buzz(30);puff(14,['#ffe9a8','#ffc95e','#fff']);e.left?say(`找到了！还差 ${e.left} 个`,`${e.left} more`,'good',1300):say('齐了！回电梯，狂按关门！','All found! Back to the lift!','good',2600);},
    heard(){S.play('heard');say('它听到你的脚步声……','It heard you.','',1500);},
    spot(e){S.play('spot');jolt(8);blink=350;buzz([60,40,60]);say(...SPOT[e.kind],'bad',1700);},
    bang(){mon('bang',1.3);jolt(7);buzz(50);},sniff(){mon('sniff',1.4);say('它在闻……不要出来','It is sniffing. Stay in.','',1900);},
    lost(){say('它找不到你了','It lost you.','good',1400);},left(){say('它走开了','It left.','good',1300);},
    clack(){mon('step',1.2);},hop(){mon('hopfar',1.3);},hiss(){mon('lit',1);},fled(){S.play('blocked');say('它逃走了！','It ran away!','good',1300);},
    music(){S.box(true);},hush(){S.box(false);S.play('hush');say('音乐停了，不要动！','Do not move!','bad',1500);},
    king(){S.play('boss');jolt(18);buzz([200,100,200]);met('king');say(...SPOT.king,'bad',1700);},crash(){mon('crash',1.4);jolt(12);buzz(120);say('闸门撞破了！','It broke through!','bad',1200);},
    through(e){S.play('part');say(e.last?'最后一个闸门！狂按！':'过了！狂按关闸门！','Shut the gate!','good',1500);},
    tap(){S.play('tap');jolt(3);buzz(12);},
    slam(){const s=run.s;S.play('slam');jolt(9);buzz(60);if(!s.boss)say('挡住了，可是还差零件，门等下会再开',`Safe for a moment. ${C.PARTS-s.got} parts missing.`,'',2300);else say('挡住了！继续跑！','Keep running!','good',1300);},
    reopen(){S.play('open');},hide(){S.play('hide');say('躲好了','Hidden','',900);},out(){S.play('hide');},
    doll(){S.play('guest');met('guest');say(`小布偶跟你走了（${(run.s.dolls-1)%C.DOLLS_PER_HEART+1}/${C.DOLLS_PER_HEART}）`,'A little doll comes along','good',1400);},
    heart(){S.play('heart');say('多了 1 颗心','One heart mended','good',1500);},
    torch(){S.play('torch');},
    safe(){S.box();S.near(0);S.play('slam');S.play('drop');jolt(10);release();say('安全了！','Safe!','good',1000);},
    ride(){S.scene('ride');rideStart();},
    scare(){S.box();S.near(0);S.play('scare');jolt(16);if(!mild)flash=1;buzz(mild?80:[200,60,300]);release();fade=0;},
    wake(){fade=1;S.scene('play');if(run.s.m.k==='dancer')S.box(true);say('你在电梯里醒来，零件还在','You wake in the lift. You keep the parts.','',2200);},
    over(){setTimeout(over,150);},
    win(){S.box();S.near(0);release();flash=1;fade=0;setTimeout(win,1100);}};
  function radio(id){   // the old loudspeaker: a rule, the first time a toy comes
    const [zh,en,how,howEn]=TOY[id];S.scene('ride');S.play('card');release();
    showCard(`<div class="radio"><div class="c-top"><span>📻 电梯广播</span><span>${id==='king'?'1 楼 · 最后一层':`${run.floor()} 楼`}</span></div><canvas id="rc"></canvas><h2>${zh}</h2><small>${en}</small><p>${how}<small>${howEn}</small></p><button class="btn big" id="ok">开门 Open the door</button></div>`);
    portrait($('#rc'),id);$('#ok').onclick=()=>{hideCard();S.scene('play');run.go();};
  }
  function portrait(c,id,black){
    const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth||170,h=c.clientHeight||190;c.width=w*d;c.height=h*d;const q=c.getContext('2d');
    q.scale(d,d);const l=q.createRadialGradient(w/2,h*.45,5,w/2,h*.45,h*.75);l.addColorStop(0,black?'#2c1a20':'#8a5a3a');l.addColorStop(1,'#1b0f14');q.fillStyle=l;q.fillRect(0,0,w,h);
    const f=(k,x,s,o)=>{q.save();q.translate(x,h*.95);q.scale(h*s,h*s);A.figure(q,k,700,o);q.restore();};
    if(black)q.filter='brightness(0)';
    if(id==='guest'){f('guest',w*.27,.62,{look:0});f('guest',w*.72,.66,{look:3});}else f(id,w/2,id==='king'?.92:.86,{look:1,odd:'eye',king:id==='king'});
    q.filter='none';if(black){q.fillStyle='#caa04a';q.font='900 44px Georgia';q.textAlign='center';q.fillText('?',w/2,h*.6);}
  }
  function showCard(html){const c=$('#card');c.innerHTML=html;c.classList.remove('hidden');c.scrollTop=0;c.style.animation='none';void c.offsetWidth;c.style.animation='';}
  function hideCard(){$('#card').classList.add('hidden');$('#card').innerHTML='';}

  /* the ride between two floors: the questions. No clock. */
  let ride=null;
  function rideStart(){ride={t:0,asked:false};Object.assign(fall,{ev:null,t:0,v:4,next:2500});if(!run.need())say('电梯往下掉……','Going down…','',1300);}
  function rideTick(ms){
    fallTick(ms,true);if(!ride)return;ride.t+=ms;if(ride.asked)return;   // a question is on the screen
    if(run.need()>0){if(ride.t>900){ride.asked=true;ask();}return;}
    if(ride.t<1500)return;
    ride=null;fade=1;S.play('ding');run.next();
  }
  function ask(){
    const i=run.s.q,q=quiz.questions[i],n=quiz.questions.length;let busy=false,first=true;
    const head=`<div class="c-top"><span>第 ${i+1} / ${n} 题</span><span>${q.type==='multi'?'选出全部正确答案 Choose all':q.type==='fill'?'填空 Fill in':'慢慢想，不计时 No timer'}</span></div><p class="q">${esc(q.text)}</p>${q.image?`<img class="q-img" src="${esc(q.image)}" alt="">`:''}`;
    showCard(head+(q.type==='fill'?'<input class="fill" id="fill" autocomplete="off" autocapitalize="off" placeholder="写答案 Your answer">':`<div class="opts">${q.options.map((o,j)=>`<button class="opt" data-n="${j+1}"><span class="k">${'ABCDE'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div>`)+(q.type==='mc'?'':'<button class="btn" id="send" disabled>确定 OK</button>')+'<p class="msg" id="msg" role="status"></p>');
    const msg=(t,no)=>{const m=$('#msg');m.textContent=t;m.className='msg'+(no?' no':'');},opts=[...document.querySelectorAll('#card .opt')],send=$('#send'),box=$('#fill');
    $('#card .q-img')?.addEventListener('click',e=>e.target.classList.toggle('big'));
    async function submit(ans,els){
      if(busy)return;busy=true;msg('');let r;
      try{r=await api.answer(i,ans);}catch{busy=false;msg('连不上，请再按一次 · No connection, try again',1);return;}
      if(r.correct){
        S.play('right');els.forEach(e=>e.classList.add('ok'));msg(first?'答对了！电力 +1 ⚡':'答对了！');run.answer(first);hud();
        setTimeout(()=>{hideCard();ride.asked=false;ride.t=run.need()?300:600;
          if(run.s.q>=n&&!replay&&!DEMO)say('✓ 功课已经交给老师了！','Homework handed in!','good',2600);},750);
      }else{
        S.play('wrong');jolt(5);if(first){first=false;wrongAt.add(i);run.wrong();blink=700;hud();}
        els.forEach(e=>{e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');if(q.type==='mc'){e.classList.add('no');e.disabled=true;}});msg('再想想 Try again',1);busy=false;
      }
    }
    if(q.type==='mc')opts.forEach(b=>b.onclick=()=>submit([+b.dataset.n],[b]));
    else if(q.type==='multi'){opts.forEach(b=>b.onclick=()=>{if(busy)return;b.classList.toggle('sel');send.disabled=!opts.some(o=>o.classList.contains('sel'));});send.onclick=()=>{const c=opts.filter(o=>o.classList.contains('sel'));submit(c.map(o=>+o.dataset.n),c);};}
    else{box.oninput=()=>send.disabled=!box.value.trim();send.onclick=()=>box.value.trim()&&submit(box.value,[box]);box.onkeydown=e=>{if(e.key==='Enter')send.onclick();};}
  }

  /* ---------------- hands ---------------- */
  const STICK=52,act=$('#act'),keys={};let stick=null,eye=null;
  function release(){stick=eye=null;for(const k in keys)keys[k]=false;if(run)run.move(0,0,false);}
  const live=()=>run&&mode==='play'&&!paused&&(run.s.ph==='level'||run.s.ph==='arrive');
  const press=()=>{if(!live())return;act.classList.add('down');setTimeout(()=>act.classList.remove('down'),70);run.act();};
  act.addEventListener('pointerdown',e=>{e.preventDefault();press();});
  $('#torch').addEventListener('pointerdown',e=>{e.preventDefault();if(live())run.torch();});
  cv.addEventListener('pointerdown',e=>{if(!live())return;if(e.isPrimary)stick=eye=null;   // no other finger is down: forget one whose end was lost
    const o={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,m:e.pointerType==='mouse'};cv.setPointerCapture?.(e.pointerId);if(!o.m&&o.x<W/2&&!stick)stick=o;else if(!eye)eye=o;});
  addEventListener('pointermove',e=>{const o=stick?.id===e.pointerId?stick:eye?.id===e.pointerId?eye:null;if(!o)return;const dx=e.clientX-o.x,dy=e.clientY-o.y;o.x=e.clientX;o.y=e.clientY;if(o===eye&&live())run.look(dx*.0068,-dy*.0045);});
  const up=e=>{if(stick?.id===e.pointerId)stick=null;if(eye?.id===e.pointerId)eye=null;};
  addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('blur',release);
  addEventListener('keydown',e=>{if(!live()||!$('#card').classList.contains('hidden'))return;keys[e.code]=true;if(/^(Space|Arrow)/.test(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='KeyE'||e.code==='Space')press();if(e.code==='KeyF')run.torch();});
  addEventListener('keyup',e=>{keys[e.code]=false;});
  function steer(ms){   // the left thumb alone is enough: sideways also turns
    let x=0,y=0,r=false,t=0;
    if(stick){const l=Math.hypot(stick.x-stick.sx,stick.y-stick.sy),k=Math.min(1,l/STICK)/(l||1);x=(stick.x-stick.sx)*k;y=(stick.y-stick.sy)*k;r=l>STICK*1.12&&y<.5;t=x*Math.abs(x)*1.9;if(Math.abs(x)>.93&&Math.abs(y)<.3){r=false;}x*=.45;}
    const K=(a,b)=>keys[a]||keys[b]?1:0;y+=K('KeyS','ArrowDown')-K('KeyW','ArrowUp');x+=(keys.KeyD?1:0)-(keys.KeyA?1:0);t+=((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0))*2.2;if(keys.ShiftLeft||keys.ShiftRight)r=true;
    run.move(x,y,r);if(t)run.look(t*ms/1000,0);
  }

  /* ---------------- HUD and the loop ---------------- */
  const HEART='<svg viewBox="0 0 24 24"><path d="M12 21C3 14 1.5 9.500 4 6.300 6.300 3.400 10 4 12 7.200 14 4 17.700 3.400 20 6.300 22.500 9.500 21 14 12 21Z" fill="#c9383a" stroke="#f3e6c8" stroke-width="1.300" stroke-dasharray="2.600 1.700"/></svg>';
  const ACT={shut:s=>s.got>=C.PARTS?['关门','CLOSE']:['挡门','BLOCK'],hide:()=>['躲起来','HIDE'],out:()=>['出来','OUT'],doll:()=>['带走','TAKE'],gate:()=>['关闸门','SHUT']};
  let hudKey='',actKey='';
  function hud(){const s=run.s,f=run.floor(),got=s.L?.parts.length?s.L.parts.map(q=>q.got?1:0).join(''):'',k=[s.hearts,s.power,f,got].join();
    if(k!==hudKey){hudKey=k;$('#hearts').innerHTML=Array.from({length:C.HEARTS},(_,i)=>i<s.hearts?HEART:HEART.replace('<svg','<svg class="off"')).join('');$('#power').innerHTML=Array.from({length:C.POWER},(_,i)=>`<i class="${i<s.power?'on':''}"></i>`).join('');$('#floorNo').textContent=f+'F';
      const box=$('#parts');box.innerHTML='';[...got].forEach((v,i)=>{const c=A.part3(i);c.className=+v?'':'off';box.append(c);});}
    const n=s.ph==='level'?run.near():null,a=n?n.k+(s.got>=C.PARTS):'';if(a!==actKey){actKey=a;act.classList.toggle('hidden',!n);if(n){const [zh,en]=ACT[n.k](s);act.innerHTML=`<b>${zh}</b><small>${en}</small>`;act.classList.toggle('hot',n.k==='gate'||n.k==='shut'&&s.got>=C.PARTS);}}
    const on=s.ph==='level'&&!run.p.hid;$('#torch').classList.toggle('hidden',!on);$('#torch').classList.toggle('on',run.p.torch);$('#parts').classList.toggle('hidden',!(s.ph==='level'||s.ph==='arrive'));
    document.body.classList.toggle('riding',s.ph==='ride');}
  function around(ms){   // what is heard in the dark
    const s=run.s,m=s.m;if(m.st!=='hide'&&!(m.k==='mimic'&&m.st==='doll')){
      if(m.vis&&metLv!==s.lv+(s.boss?99:0)){metLv=s.lv+(s.boss?99:0);if(!s.boss)met(m.k);}
      if(['bear','king','mimic'].includes(m.k)&&Math.floor(m.hop/.62)!==stepAt){stepAt=Math.floor(m.hop/.62);mon('stomp',m.k==='king'?1.5:1);if(m.k==='king'&&shake<4)jolt(4);}
      if(m.k==='arm'&&m.st==='roam'&&(cryAt-=ms)<0){cryAt=2600;mon('scrape',.7);}}
    if(m.k!=='arm'&&(cryAt-=ms)<0){cryAt=4200;const q=s.L.dolls.find(q=>!q.got);if(q)from('guest',q.x,q.y,.6);if(m.k==='mimic'&&m.st==='doll')setTimeout(()=>run&&run.s.ph==='level'&&mon('giggle',.6),1300);}
  }
  let last=0;
  function frame(now){
    requestAnimationFrame(frame);const raw=now-last||16,ms=Math.min(50,raw);last=now;if(paused||document.hidden)return;clock+=ms;blink=Math.max(0,blink-ms);
    const play=run&&mode==='play';
    if(play){
      steer(ms);run.step(ms);for(const e of run.ev.splice(0))ON[e.k]?.(e);
      const s=run.s;if(s.ph==='ride')rideTick(ms);else if(s.ph==='level')around(ms);if(mode==='play')hud();
      needleAt+=(run.floor()-needleAt)*Math.min(1,ms/500);
    }else if(mode==='title')fallTick(ms,false);
    shake=shake>.3?shake*Math.pow(.88,ms/16):0;
    if(mode!=='play'&&mode!=='title')return;   // other pages cover the picture: do not draw it
    g.setTransform(D,0,0,D,0,0);const s=play?run.s:null,flat=!s||!s.L||s.ph==='ride'||s.ph==='idle';
    if(flat)rideScene();
    else{g.clearRect(0,0,W,H);if(s.ph!=='card'){walkScene(s,ms);slow+=(ms-slow)*.03;if(slow>27&&Q>.6){Q*=.82;slow=16;sizeGl();}}else rideScene();if(s.ph==='scare')scare(s);}
    parts=parts.filter(p=>{p.life-=ms;p.vy+=.22;p.x+=p.vx;p.y+=p.vy;g.globalAlpha=Math.max(0,Math.min(1,p.life/300));g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill();return p.life>0;});g.globalAlpha=1;
    if(flash>0){g.fillStyle=`rgba(255,235,200,${s?.ph==='win'?1.1-flash*.6:flash*.35})`;g.fillRect(0,0,W,H);flash=Math.max(0,flash-ms/(s?.ph==='win'?1100:420));}
    if(fade>0){g.fillStyle=`rgba(4,1,4,${fade})`;g.fillRect(0,0,W,H);fade=Math.max(0,fade-ms/500);}
  }
  function pause(on){if(mode!=='play')return;paused=on;release();$('#pause').classList.toggle('hidden',!on);S.pause(on);}
  $('#how').innerHTML=HOW;$('#hPause').onclick=()=>pause(true);$('#resume').onclick=()=>pause(false);
  const home=()=>{location.href=DEMO?location.pathname+'?demo':'../quiz.html#hw';};$('#quit').onclick=home;
  const SND=['♪','🔈','🔇'],soundTap=()=>{S.init();S.setMode((S.mode+1)%3);document.querySelectorAll('.snd,#hSnd').forEach(b=>b.textContent=SND[S.mode]);};
  $('#hSnd').onclick=soundTap;$('#hSnd').textContent=SND[S.mode];
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play'&&!paused)pause(true);else S.pause(true);}else if(!paused)S.pause(false);});
  glc.addEventListener('webglcontextlost',e=>e.preventDefault());glc.addEventListener('webglcontextrestored',()=>{V=window.Floor13View.create(glc);});

  /* ---------------- pages ---------------- */
  const LOGO='<h1 class="logo"><span>第</span><i>13</i><span>楼</span><small>FLOOR 13</small></h1>',time=ms=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
  const page=(cls,html)=>{ui.innerHTML=`<div class="screen ${cls}"><div class="col">${html}</div></div>`;};
  function leave(m){mode=m;document.body.classList.remove('playing');document.body.classList.remove('riding');for(const q of ['#hud','#act','#torch','#say','#parts'])$(q).classList.add('hidden');actKey='';hideCard();}
  const bestKey=()=>`best-${QUIZ||'demo'}-${mild?'mild':'full'}`;
  function title(){
    leave('title');run=null;S.scene('title');const n=quiz.questions.length;
    page('title',`${LOGO}<p class="sub"><b>${esc(quiz.title)}</b> · ${n} 题${startStep?`（从第 ${startStep+1} 题继续）`:''}<br>你被困在关了门的玩具店。电梯坏了，一直往下掉。找零件、躲玩偶，逃到 1 楼！${replay&&!DEMO?'<br>功课已经交了，再玩不会改变功课。':''}</p>
      <div class="two"><button class="btn big" id="full">刺激<small>会突然吓人 Scary</small></button><button class="btn soft big" id="mild">轻微<small>不会突然吓人 Gentle</small></button></div>
      <div class="row"><button class="btn ghost" id="book">玩偶图鉴 ${OFTEN.filter(k=>book[k]).length}/${OFTEN.length}</button><button class="btn ghost snd" style="flex:0 0 64px" aria-label="声音 Sound">${SND[S.mode]}</button></div>
      <p class="sub"><small>戴耳机更好玩 · Best with earphones${DEMO?'':' · <a href="../quiz.html#hw" style="text-decoration:underline">回到我的功课 Back</a>'}</small></p>`);
    const go=m=>()=>{mild=m;store.set('mode',m?'mild':'full');begin();};$('#full').onclick=go(false);$('#mild').onclick=go(true);$('#book').onclick=toyBook;$('.snd').onclick=soundTap;
  }
  function toyBook(){
    mode='book';page('dark',`<h2>玩偶图鉴 Toy book</h2><p class="sub">见过的玩偶会留在这里。</p><div class="book">${OFTEN.map(k=>`<div class="ticket toy"><canvas data-k="${k}"></canvas><b>${book[k]?TOY[k][0]:'？？？'}</b><small>${book[k]?`${TOY[k][1]}<br>见过 ${book[k]} 次`:'还没遇到 Not met yet'}</small></div>`).join('')}</div><button class="btn" id="bk">回去 Back</button>`);
    document.querySelectorAll('.toy canvas').forEach(c=>portrait(c,c.dataset.k,!book[c.dataset.k]));$('#bk').onclick=title;
  }
  function over(){
    leave('over');S.scene('title');S.play('over');const s=run.s,n=quiz.questions.length;
    page('dark',`<div style="flex:1"></div><div class="ticket panel"><h2>${mild?'被抓到了':'你也变成了玩偶……'}</h2><p>心用完了，停在 ${run.floor()} 楼</p>${replay||DEMO?'':`<p class="hand">✓ 答对的 ${s.q}/${n} 题都留着，功课不会丢<br><small>Your right answers are kept.</small></p>`}</div>
      <button class="btn big" id="on">继续 · 从 ${run.floor()} 楼再来<small>Go on from here</small></button>${DEMO?'<button class="btn ghost" id="t">回到开头</button>':'<a class="btn ghost" href="../quiz.html#hw">回到我的功课 Back</a>'}<div style="flex:1"></div>`);
    $('#on').onclick=()=>{ui.innerHTML='';mode='play';document.body.classList.add('playing');$('#hud').classList.remove('hidden');S.scene('play');run.revive();};
    const t=$('#t');if(t)t.onclick=title;
  }
  function win(){
    leave('win');S.scene('title');S.play('win');const s=run.s,n=s.answered,clean=s.fresh&&!s.continues,old=store.get(bestKey(),0),isBest=clean&&(!old||s.time<old);if(isBest)store.set(bestKey(),Math.round(s.time));
    const again=[...wrongAt].slice(0,3).map(i=>quiz.questions[i].text);
    page('dark',`<div style="flex:1"></div>${LOGO}<div class="ticket panel"><h2>逃出来了！</h2><p>You escaped!</p><div class="nums"><div><b>${time(s.time)}</b><small>逃出时间</small></div><div><b>${s.hides}</b><small>躲进柜子</small></div><div><b>${s.dolls}</b><small>救出小布偶</small></div></div>
      ${isBest?'<p class="new">★ 你最快的一次！</p>':old&&clean?`<p>最快：${time(old)}</p>`:s.continues?'<p>一次都不用「继续」，才会记最快时间</p>':''}
      ${DEMO?'<p class="hand">这是示范，不会记录 · Demo only</p>':replay?'':'<p class="hand">✓ 功课已经交给老师了<br><small>Homework handed in</small></p>'}</div>
      <div class="ticket panel"><p><b>第一次就答对 ${s.first} / ${n}</b></p>${again.length?`<p>再练这几题：</p><ul>${again.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'<p>全部第一次就答对，厉害！</p>'}</div>
      <button class="btn big" id="ag">再玩一次 Again</button><button class="btn ghost" id="book">玩偶图鉴</button>${DEMO?'':'<a class="btn ghost" href="../quiz.html#hw">回到我的功课 Back</a>'}<div style="flex:1"></div>`);
    if(!DEMO)replay=true;startStep=0;$('#ag').onclick=title;$('#book').onclick=toyBook;
  }
  function message(zh,en,link='回到我的功课 Back'){page('dark',`<div style="flex:1"></div>${LOGO}<p class="sub">${zh}<br>${en}</p><a class="btn" href="../quiz.html#hw">${link}</a><div style="flex:1"></div>`);}
  async function boot(){
    try{V=window.Floor13View.create(glc);}catch(e){console.error(e);}
    resize();addEventListener('resize',resize);requestAnimationFrame(frame);
    if(!V)return message('这个浏览器不能显示立体画面，请换 Chrome 或 Safari','This browser cannot show 3-D pictures','用普通作答 Answer the normal way');
    if(!DEMO&&(!cfg.url||!cfg.key))return message('还没有设置云端','No cloud set up');
    if(!DEMO&&!QUIZ)return location.replace('../quiz.html');
    if(!me)return message('请先选你的名字','Choose your name first');
    page('dark','<div style="flex:1"></div><p class="sub">载入中… Loading…</p><div style="flex:1"></div>');
    try{quiz=await api.start();}catch{return message('找不到这份练习，或者连不上网络','Practice not found, or no connection');}
    if(!quiz.questions?.length)return message('这份练习没有题目','No questions');
    if(quiz.run===false&&!DEMO)return message('这份练习老师只开了普通作答','Your teacher wants this one answered the normal way.','去普通作答 Go');
    replay=!!(quiz.done||quiz.step>=quiz.questions.length);startStep=replay?0:quiz.step||0;title();
  }
  window.__floor13={get run(){return run;},get L(){return L;},get fall(){return fall;},get Q(){return Q;},get mode(){return mode;}};
  boot();
})();
