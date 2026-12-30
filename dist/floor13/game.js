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
    guest:['迷路的小布偶','Lost little dolls','他们很干净、两只眼睛都在，会跟你挥手。<b class="do">让他们进来，不要按关门。</b>帮 3 个就多 1 颗心。','They are clean and wave at you. Let them in: do not press the button. Three guests mend one heart.'],
    bear:['纽扣熊','Button Bear','它慢慢走过来，然后突然冲！<b class="do">一直快按「关门」。</b>','It walks slowly, then charges. Tap CLOSE as fast as you can.'],
    mimic:['模仿布偶','The Mimic','它假装是小布偶，可是<b>有一个地方不对</b>：眼睛、嘴巴、影子、手……<b class="do">点那个不对的地方，或者关门。</b>','It copies a little doll, but one thing is wrong. Tap what is wrong, or close the door.'],
    arm:['长手娃娃','Long-arm Doll','她的手会伸进门缝，拉住门。<b class="do">按住「关门」，不要放手！</b>','Her hands hold the door open. Hold CLOSE and do not let go.'],
    wood:['木头人','The Wooden Man','你一碰屏幕，它就走近。<b class="do">手拿开，完全不要碰！</b>不管听到什么。','It moves only when you touch the screen. Hands off, whatever you hear.'],
    rabbit:['怕光兔','Dark Rabbit','它把灯弄坏了，躲在黑暗里。<b class="do">手指按着屏幕拖动，用手电筒一直照着它。</b>','It hides in the dark. Drag on the screen and keep your torch on it.'],
    dancer:['音乐盒舞者','Music-box Dancer','<b class="do">有音乐时快按「关门」，音乐一停就停手！</b>停的时候按，它会扑近。','Tap CLOSE while the music plays. When it stops, stop too.'],
    king:['缝线熊王','The Patchwork King','整间店的坏玩具都缝在它身上。它会用<b>所有的招式</b>，最后<b class="do">往下拉线头，把它拆开！</b>','It uses every trick you have seen. At the end, pull the loose thread down to undo it.']};
  const KING_SAY={bear:['它冲过来了！快按关门！','Tap CLOSE!'],arm:['它的手抓住门了！按住不放！','Hold CLOSE!'],rabbit:['灯灭了！用手电筒照它！','Torch on it!'],wood:['它在听……手拿开，不要碰！','Hands off!'],dancer:['有音乐才按，停了就停！','Tap only with the music!'],thread:['抓住线头，一直往下拉！','Pull the thread down!']};
  const OFTEN=Object.keys(TOY);

  /* ---------------- state ---------------- */
  let quiz=null,replay=false,startStep=0,run=null,mode='boot',paused=false,mild=store.get('mode',me?.level==='F1'?'mild':'full')==='mild',wrongAt=new Set(),book=store.get('book',{});
  let W=0,H=0,L=null,cab=null,doorL=null,doorR=null,back=null,backAt='',darkC=null,shake=0,flash=0,parts=[],clock=0,stepN=0,lastZ=1,grain=null,blink=0;

  function resize(){
    W=innerWidth;H=innerHeight;const d=Math.min(2.5,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));
    cv.width=Math.round(W*d);cv.height=Math.round(H*d);
    const small=H<=560,btn=small?86:124,cw=Math.min(W,H*.66),top=small?44:56,side=small&&W>H*1.2,U=side?(H-top-16)/3.66:Math.min(cw*.42,(H-top-btn-34)/3.66);   // side: a phone held sideways, the button goes beside the door
    const free=side?0:H-top-btn-34-3.66*U,cy=top+free*.35+.56*U+1.5*U;
    L={cx:W/2,cy,U,d,btn,side,bx:side?W/2+U*1.3+btn*.9:W/2,by:side?H*.55-btn/2:Math.min(H-btn-20,cy+1.5*U+U*.12+(H-(cy+1.5*U)-btn)/2-8)};
    cab=A.cabin(W,H,L);doorL=A.door(Math.round(U*d),-1);doorR=A.door(Math.round(U*d),1);back=null;backAt='';
    darkC=A.mk(U*2/2.5,U*3/2.5);
    $('#shut').style.top=L.by+'px';$('#shut').style.left=L.bx-btn/2+'px';$('#say').style.top=Math.max(top+4,cy-1.5*U+10)+'px';
  }
  function corridorFor(i){const k=i+'|'+L.U;if(backAt!==k){back=A.corridor(Math.round(L.U*Math.min(2,L.d)),i,3);backAt=k;}return back;}
  function makeGrain(){grain=A.mk(160,160);const q=grain.getContext('2d'),im=q.createImageData(160,160);for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=26;}q.putImageData(im,0,0);}

  /* ---------------- drawing ---------------- */
  function scene(s,ms){
    const {cx,cy,U,d}=L,v=s&&['open','visit','scare'].includes(s.ph)?s.v:null,door=s?s.d:titleDoor();
    g.setTransform(d,0,0,d,0,0);g.fillStyle='#050205';g.fillRect(0,0,W,H);
    const sx=(Math.random()-.5)*shake,sy=(Math.random()-.5)*shake;g.save();g.translate(sx,sy);
    if(door<1){
      g.save();g.beginPath();g.rect(cx-U,cy-1.5*U,2*U,3*U);g.clip();
      const th=s?(s.boss?12:Math.round(s.stop*11/Math.max(1,run.stops.length-1))):6;
      g.drawImage(corridorFor(th),cx-U,cy-1.5*U,2*U,3*U);
      g.translate(cx,cy);g.scale(U,U);
      if(v)visitor(v,s);else if(!s)titleToy();
      dark(s,v);
      if(v)glow(v,s);
      g.restore();
    }
    for(const [c,k] of [[doorL,-1],[doorR,1]]){   // the doors slide behind the frame
      const off=U*(1-door)*.955;g.save();g.beginPath();g.rect(cx-U,cy-1.5*U,2*U,3*U);g.clip();g.drawImage(c,k<0?cx-U-off:cx+off,cy-1.5*U,U,3*U);g.restore();
    }
    if(v)drawArms(v,s);
    g.drawImage(cab,0,0,W,H);A.needle(g,L,needleAt);
    if(s)passengers(s);
    for(const p of parts){g.globalAlpha=Math.min(1,p.life/300);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill();}g.globalAlpha=1;
    g.restore();
    // the lift's own light, a soft vignette, film grain
    const pw=s?s.power:2,vg=g.createRadialGradient(cx,cy,U*.6,cx,cy,Math.max(W,H)*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,`rgba(3,0,4,${.72-pw*.13})`);g.fillStyle=vg;g.fillRect(0,0,W,H);
    if(grain){g.fillStyle=g.createPattern(grain,'repeat');g.save();const gx=Math.random()*160,gy=Math.random()*160;g.translate(-gx,-gy);g.globalAlpha=.55;g.fillRect(0,0,W+160,H+160);g.restore();}
    if(s&&s.ph==='scare')scare(s);
    if(flash>0){g.fillStyle=`rgba(255,235,200,${flash*.35})`;g.fillRect(0,0,W,H);flash=Math.max(0,flash-ms/420);}
  }
  let needleAt=13;
  const titleDoor=()=>.5+.12*Math.sin(clock/1500);
  function titleToy(){const p=E.place(.28,0);g.save();g.translate(p.x,p.y);g.scale(p.h,p.h);A.figure(g,'bear',clock,{});g.restore();}
  function visitor(v,s){
    const p=E.place(v.z,v.x),o={look:v.look,odd:v.odd,king:v.king,reach:reachOf(v,s)>0,walk:v.t>500&&(v.k==='guest'||v.k==='mimic'),run:v.st==='run',rear:v.st==='rear'||v.k==='thread',hush:v.k==='dancer'&&!v.on,step:stepN};
    if(v.k==='rabbit'&&v.on)g.translate((Math.random()-.5)*.02,0);
    const near=v.king?1.12:1;g.save();g.translate(p.x,p.y+(v.king&&v.k==='rabbit'?0:0));g.scale(p.h*near,p.h*near);
    if(v.king&&v.k==='wood')g.rotate(Math.sin(stepN*2.1)*.09);
    A.figure(g,v.k==='thread'?'king':v.king?'king':v.k,clock,o);g.restore();
    if(v.k==='thread'){   // the loose thread, longer with every pull
      const y=.1+Math.min(1.2,v.pull*.17);g.strokeStyle='#ffe7b0';g.lineWidth=.025;g.beginPath();g.moveTo(.05,-.05);g.bezierCurveTo(.3,.1,-.2,y*.6,.02,y);g.stroke();
      const q=.05+.012*Math.sin(clock/130);g.fillStyle='#e2483b';g.beginPath();g.arc(.02,y+.04,q*1.6,0,TAU);g.fill();g.strokeStyle='#ffe7b0';g.lineWidth=.012;g.stroke();
      A.cotton(g,.05,-.05,.05+v.pull*.035,8,5);
      const a=(clock/600)%1;g.globalAlpha=.8*(1-a);g.strokeStyle='#fff';g.lineWidth=.03;g.beginPath();g.moveTo(-.07,y+.16+a*.2);g.lineTo(.02,y+.25+a*.2);g.lineTo(.11,y+.16+a*.2);g.stroke();g.globalAlpha=1;}
  }
  const reachOf=(v,s)=>v.k!=='arm'||s.ph==='open'?0:Math.max(0,Math.min(1,s.btn&&s.d>.5?1:(v.t-900)/900));
  function drawArms(v,s){   // the toy's long arms, through the gap, and the fingers round the door edges
    const reach=reachOf(v,s);if(!reach)return;const {cx,cy,U}=L,e=(1-s.d)*.955,p=E.place(v.z,v.x),k0=p.h*(v.king?1.12:1);
    g.save();g.translate(cx,cy);g.scale(U,U);g.beginPath();g.rect(-1,-1.5,2,3);g.clip();
    for(const part of ['arm','fingers'])for(const k of [-1,1]){
      const sx=p.x+k*k0*.08,sy=p.y-k0*(v.king?.5:.66),hx=sx+(k*e-sx)*reach,hy=sy+(.02+k*.13-sy)*reach;
      if(part==='fingers'&&reach<1)continue;
      g.save();if(part==='arm'){g.beginPath();g.rect(-e,-1.5,2*e,3);g.clip();}g.translate(hx,hy);A.hand(g,-k,sx-hx,sy-hy,v.king,clock,part);g.restore();}
    g.restore();
  }
  function dark(s,v){
    const q=darkC.getContext('2d'),w=darkC.width,h=darkC.height,u=w/2,pw=s?s.power:1,blind=v&&v.k==='rabbit';
    if(blink>0)blink-=16;
    let a=blind?.975:[.74,.6,.48,.36][pw];if(blink>0&&Math.sin(clock/28)>0)a=Math.min(.97,a+.22);
    q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.clearRect(0,0,w,h);q.fillStyle=`rgba(5,2,9,${a})`;q.fillRect(0,0,w,h);
    q.setTransform(u,0,0,u,u,1.5*u);q.globalCompositeOperation='destination-out';
    const hole=(x,y,r,k)=>{const l=q.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,`rgba(0,0,0,${k})`);l.addColorStop(.55,`rgba(0,0,0,${k*.75})`);l.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=l;q.fillRect(x-r,y-r,r*2,r*2);};
    if(!blind){hole(0,-.75,1.15,.34+pw*.05);hole(0,1.6,1.5,.3);}
    if(s&&s.lit)hole(s.lx,s.ly,.78,1);
    g.imageSmoothingEnabled=true;g.drawImage(darkC,-1,-1.5,2,3);
    g.globalCompositeOperation='lighter';
    if(!blind){const l=g.createRadialGradient(0,-1.2,0,0,-1.2,1.3);l.addColorStop(0,'rgba(255,170,80,.2)');l.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=l;g.fillRect(-1,-1.5,2,3);}
    if(s&&s.lit){const l=g.createRadialGradient(s.lx,s.ly,0,s.lx,s.ly,.75);l.addColorStop(0,'rgba(255,240,190,.2)');l.addColorStop(.7,'rgba(255,225,150,.08)');l.addColorStop(1,'rgba(255,225,150,0)');g.fillStyle=l;g.fillRect(-1,-1.5,2,3);}
    g.globalCompositeOperation='source-over';
  }
  function glow(v,s){   // what is seen in the dark: eyes, and how the torch / the music is doing
    const p=E.place(v.z,v.x),dot=(x,y,r,c)=>{const l=g.createRadialGradient(x,y,0,x,y,r*3);l.addColorStop(0,c);l.addColorStop(.3,c);l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(x-r*3,y-r*3,r*6,r*6);};
    g.globalCompositeOperation='lighter';
    if(v.k==='rabbit'){const y=p.y-p.h*(v.king?.76:.615),e=p.h*(v.king?.11:.08);if(clock%2600>110)for(const k of [-1,1])dot(p.x+k*e,y,Math.max(.02,p.h*.021),v.king?'rgba(255,110,50,.95)':'rgba(190,220,255,.95)');}
    if(v.st==='rear'||v.st==='run')for(const k of [-1,1])dot(p.x+k*p.h*.1,p.y-p.h*.75,p.h*.024,'rgba(255,70,30,.8)');
    g.globalCompositeOperation='source-over';
    if(v.k==='rabbit'&&v.burn>0){const r=.16+.2*p.k,y=p.y-p.h*.55;g.lineWidth=.035;g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();g.arc(p.x,y,r,0,TAU);g.stroke();g.strokeStyle='#ffd873';g.beginPath();g.arc(p.x,y,r,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,v.burn));g.stroke();}
    if(v.k==='dancer'&&s.ph==='visit'){if(v.on)for(let i=0;i<4;i++){const a=(clock/1500+i/4)%1;g.globalAlpha=1-a;g.fillStyle='#ffe2a0';g.font='900 24px Georgia';g.save();g.translate(p.x+Math.sin(i*2+a*5)*.35,p.y-p.h*.9-a*.5);g.scale(.0085,.0085);g.fillText(i%2?'♪':'♫',0,0);g.restore();}
      g.globalAlpha=1;}
  }
  function passengers(s){const n=s.passengers.slice(-6),y=L.side?H-14:Math.min(H-8,L.by+L.btn*.72),gap=Math.min(L.U*.36,W/8);n.forEach((k,i)=>{const x=L.side?L.cx-L.U*1.4-i*gap:L.cx+(i%2?1:-1)*(L.btn/2+L.U*.22+Math.floor(i/2)*gap);g.save();g.translate(x,y+Math.sin(clock/400+i)*2);const h=Math.min(L.U*.6,L.btn*.8);g.scale(h,h);A.figure(g,'guest',clock+i*700,{look:k});g.restore();});}
  function scare(s){
    const t=s.t/C.SCARE,v=s.v,k=v.king?'king':v.k;
    if(mild){const a=Math.sin(Math.min(1,t*1.1)*Math.PI),r=Math.min(W,H)*.2;g.fillStyle='rgba(8,3,8,.45)';g.fillRect(0,0,W,H);g.save();g.translate(L.cx,H+r*1.4-a*r*2.9);g.scale(r,r);A.head(g,k,{look:v.look,odd:v.odd,t:clock});g.restore();return;}
    const z=t<.13?.35+t/.13*.75:1.1+t*.12,r=Math.min(W*.62,H*.4)*z,q=t<.75?12*(1-t):0;
    g.fillStyle='rgba(6,1,4,.86)';g.fillRect(0,0,W,H);
    const l=g.createRadialGradient(L.cx,L.cy,0,L.cx,L.cy,r*1.9);l.addColorStop(0,'rgba(190,60,30,.5)');l.addColorStop(1,'rgba(40,5,8,0)');g.fillStyle=l;g.fillRect(0,0,W,H);
    g.save();g.translate(L.cx+(Math.random()-.5)*q,L.cy+(Math.random()-.5)*q);g.rotate(Math.sin(clock/60)*.05);g.scale(r,r);A.head(g,k,{open:1,rage:1,look:v.look,odd:v.odd,t:clock});g.restore();
    if(t>.78){g.fillStyle=`rgba(4,1,4,${(t-.78)/.22})`;g.fillRect(0,0,W,H);}
  }
  function puff(x,y,n,c,sp=4){for(let i=0;i<n;i++){const a=Math.random()*TAU,q=Math.random()*sp;parts.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-1.5,r:2+Math.random()*5,c:c[i%c.length],life:500+Math.random()*700});}}
  const COTTON=['#fffaf0','#e7dcc6','#cbbd9f'];

  /* ---------------- playing ---------------- */
  function begin(){
    S.init();S.setMild(mild);wrongAt=new Set();run=E.create({seed:DEMO&&qs.has('seed')?+qs.get('seed'):Date.now()%1e9,total:quiz.questions.length,start:startStep,mild,known:replay?book:{}});
    if(!replay)for(const k of OFTEN)if((book[k]||0)>=2)run.s.seen[k]=1;   // met twice before: no card
    ui.innerHTML='';parts=[];mode='play';paused=false;document.body.classList.add('playing');$('#hud').classList.remove('hidden');$('#shut').classList.remove('hidden');needleAt=run.floor();
    S.scene('play');run.begin();
  }
  let sayT=0;
  function say(zh,en,cls='',ms=1900){const b=$('#say');b.className=cls;b.innerHTML=`${zh}${en?`<small>${en}</small>`:''}`;b.style.animation='none';void b.offsetWidth;b.style.animation='';clearTimeout(sayT);sayT=setTimeout(()=>b.classList.add('hidden'),ms);}
  const buzz=p=>{try{navigator.vibrate?.(p);}catch{}};
  const jolt=n=>{shake=Math.max(shake,mild||matchMedia('(prefers-reduced-motion:reduce)').matches?n*.3:n);};
  const met=k=>{book[k]=(book[k]||0)+1;store.set('book',book);};
  const ON={
    card(e){radio(e.id);},
    open(e){S.scene('play');S.play('open');stepN=0;if(e.kind==='dancer')S.box(true,e.king);if(e.king)S.play('bang');},
    seen(e){const s=run.s,v=s.v;met(v.king?'king':v.k);if(v.king)say(...KING_SAY[v.k],'bad',2300);else if(v.k!=='guest')S.play('seen');else S.play('giggle');},
    tap(e){S.play(e.dud?'dud':'tap');if(!e.dud){jolt(3);buzz(12);}},
    rear(){S.play('rear');jolt(5);},run(){S.play('run');buzz([40,60,40,60,40]);},
    grab(){S.play('grab');jolt(8);buzz(120);},step(){stepN++;S.play('step');jolt(6);buzz(60);blink=260;},
    lure(){S.play('lure');$('#shut').classList.add('lure');},lit(){S.play('lit');},hop(){S.play('hop');},
    music(){S.box(true,run.s.v.king);},hush(){S.box(false);S.play('hush');},
    giggle(){S.play('giggle');},rip(){S.play('rip');jolt(5);puff(L.cx,L.cy,9,COTTON,5);buzz(25);},
    guest(){S.box();S.play('guest');say('谢谢你！','Thank you!','good',1100);},
    refused(){S.play('slam');S.play('refused');say('他只是迷路的小布偶……灯暗了一点','That was a guest. The light gets weaker.','bad',2000);},
    blocked(e){S.box();S.near(0);if(e.poke)S.play('poke');S.play(e.kind==='thread'?'rip':'blocked');jolt(mild?5:13);buzz([30,60,90]);puff(L.cx,L.cy+L.U*.3,e.kind==='thread'?60:18,COTTON,e.kind==='thread'?12:6);
      say(e.kind==='thread'?'线拆开了！':e.poke?'被你看穿了！':'挡住了！',e.kind==='thread'?'It is coming undone!':'Kept out!','good',1000);},
    heart(){S.play('heart');say('多了 1 颗心','One heart mended','good',1500);},
    scare(e){S.box();S.near(0);S.play('scare');jolt(16);if(!mild)flash=1;buzz(mild?80:[200,60,300]);release();},
    over(){setTimeout(over,150);},
    boss(){S.play('boss');jolt(18);buzz([200,100,200]);},
    ride(){S.box();S.scene('ride');rideStart();},
    win(){setTimeout(win,300);}};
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
  function showCard(html){const c=$('#card');c.innerHTML=html;c.classList.remove('hidden');c.scrollTop=0;c.style.animation='none';void c.offsetWidth;c.style.animation='';$('#shut').classList.add('hidden');}
  function hideCard(){$('#card').classList.add('hidden');$('#card').innerHTML='';if(mode==='play')$('#shut').classList.remove('hidden');}

  /* the ride between two floors: the questions. No clock. */
  let ride=null;
  function rideStart(){ride={t:0,asked:false};$('#shut').classList.add('hidden');if(!run.need())say('电梯往下走……','Going down…','',1300);}
  function rideTick(ms){
    if(!ride)return;ride.t+=ms;if(shake<1.2)shake=1.2;
    if(ride.asked)return;   // a question is on the screen
    if(run.need()>0){if(ride.t>650){ride.asked=true;ask();}return;}
    if(ride.t<1500)return;
    ride=null;$('#shut').classList.remove('hidden');run.arrive();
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
        setTimeout(()=>{hideCard();$('#shut').classList.add('hidden');ride.asked=false;ride.t=run.need()?300:600;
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
  const fingers=new Map(),btn=$('#shut');let keyDown=false;
  const local=e=>[(e.clientX-L.cx)/L.U,(e.clientY-L.cy)/L.U];
  function release(){keyDown=false;fingers.clear();btn.classList.remove('down');if(run){run.release();run.touch(false);run.light(false);}}
  const live=()=>run&&mode==='play'&&!paused;
  const touching=()=>{if(run)run.touch(fingers.size>0||keyDown);};
  function pressBtn(){if(!live())return;btn.classList.add('down');run.press();}
  btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture?.(e.pointerId);fingers.set(e.pointerId,{btn:1});pressBtn();});
  cv.addEventListener('pointerdown',e=>{if(!live())return;const [x,y]=local(e);fingers.set(e.pointerId,{x,y,sx:x,sy:y,t:performance.now()});run.light(true,x,y-(e.pointerType==='touch'?.12:0));touching();});
  addEventListener('pointermove',e=>{if(!live())return;const f=fingers.get(e.pointerId);if(f?.btn)return;if(!f){if(e.pointerType==='mouse'&&e.target===cv)run.light(true,...local(e));return;}
    const [x,y]=local(e);run.drag(y-f.y);f.x=x;f.y=y;run.light(true,x,y-(e.pointerType==='touch'?.12:0));});
  const up=e=>{const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);if(!run)return;
    if(f.btn){if(![...fingers.values()].some(q=>q.btn)&&!keyDown){btn.classList.remove('down');run.release();}}
    else{if(live()&&performance.now()-f.t<350&&Math.hypot(f.x-f.sx,f.y-f.sy)<.12)run.poke(f.x,f.y);if(e.pointerType!=='mouse'&&![...fingers.values()].some(q=>!q.btn))run.light(false);}
    touching();};
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
  addEventListener('keydown',e=>{if(e.code==='Space'&&live()&&$('#card').classList.contains('hidden')){e.preventDefault();if(!e.repeat){keyDown=true;pressBtn();}}});
  addEventListener('keyup',e=>{if(e.code==='Space'&&keyDown){keyDown=false;btn.classList.remove('down');if(run)run.release();touching();}});

  /* ---------------- HUD and the loop ---------------- */
  const HEART='<svg viewBox="0 0 24 24"><path d="M12 21C3 14 1.5 9.500 4 6.300 6.300 3.400 10 4 12 7.200 14 4 17.700 3.400 20 6.300 22.500 9.500 21 14 12 21Z" fill="#c9383a" stroke="#f3e6c8" stroke-width="1.300" stroke-dasharray="2.600 1.700"/></svg>';
  let hudKey='';
  function hud(){const s=run.s,f=run.floor(),k=[s.hearts,s.power,f].join();if(k===hudKey)return;hudKey=k;
    $('#hearts').innerHTML=Array.from({length:C.HEARTS},(_,i)=>i<s.hearts?HEART:HEART.replace('<svg','<svg class="off"')).join('');$('#power').innerHTML=Array.from({length:C.POWER},(_,i)=>`<i class="${i<s.power?'on':''}"></i>`).join('');$('#floorNo').textContent=f+'F';}
  let last=0;
  function frame(now){
    requestAnimationFrame(frame);const ms=Math.min(50,now-last||16);last=now;if(paused||document.hidden)return;clock+=ms;
    if(run&&mode==='play'){
      run.step(ms);for(const e of run.ev.splice(0))ON[e.k]?.(e);
      const s=run.s;if(s.ph==='ride')rideTick(ms);hud();
      if(s.ph==='visit'){const v=s.v;S.near(v.k==='guest'?0:v.k==='arm'||v.k==='thread'?v.r:1-v.z);if(v.k==='wood'&&lastZ-v.z>.14){lastZ=v.z;stepN++;}if(v.k!=='wood')lastZ=1;
        btn.classList.toggle('dead',v.k==='rabbit'||v.k==='thread');}
      else{btn.classList.remove('dead');lastZ=1;}
      document.body.classList.toggle('scared',s.ph==='scare');
      if(s.ph!=='visit'||s.v.k!=='wood')btn.classList.remove('lure');
      needleAt+=(run.floor()-needleAt)*Math.min(1,ms/500);
    }
    shake=shake>.3?shake*Math.pow(.88,ms/16):0;
    parts=parts.filter(p=>{p.life-=ms;p.vy+=.18;p.x+=p.vx;p.y+=p.vy;return p.life>0;});
    if(L&&(mode==='play'||mode==='title'))scene(mode==='play'?run.s:null,ms);   // other pages cover the picture: do not draw it
  }
  function pause(on){if(mode!=='play')return;paused=on;release();$('#pause').classList.toggle('hidden',!on);S.pause(on);}
  $('#hPause').onclick=()=>pause(true);$('#resume').onclick=()=>pause(false);
  const home=()=>{location.href=DEMO?location.pathname+'?demo':'../quiz.html#hw';};$('#quit').onclick=home;
  const SND=['♪','🔈','🔇'],soundTap=()=>{S.init();S.setMode((S.mode+1)%3);document.querySelectorAll('.snd,#hSnd').forEach(b=>b.textContent=SND[S.mode]);};
  $('#hSnd').onclick=soundTap;$('#hSnd').textContent=SND[S.mode];
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play'&&!paused)pause(true);else S.pause(true);}else if(!paused)S.pause(false);});

  /* ---------------- pages ---------------- */
  const LOGO='<h1 class="logo"><span>第</span><i>13</i><span>楼</span><small>FLOOR 13</small></h1>',time=ms=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
  const page=(cls,html)=>{ui.innerHTML=`<div class="screen ${cls}"><div class="col">${html}</div></div>`;};
  function leave(m){mode=m;document.body.classList.remove('playing');$('#hud').classList.add('hidden');$('#shut').classList.add('hidden');$('#say').classList.add('hidden');hideCard();$('#shut').classList.add('hidden');}
  const bestKey=()=>`best-${QUIZ||'demo'}-${mild?'mild':'full'}`;
  function title(){
    leave('title');run=null;S.scene('title');const n=quiz.questions.length;
    page('title',`${LOGO}<p class="sub"><b>${esc(quiz.title)}</b> · ${n} 题${startStep?`（从第 ${startStep+1} 题继续）`:''}<br>你被困在关了门的玩具店。坐旧电梯逃到 1 楼！${replay&&!DEMO?'<br>功课已经交了，再玩不会改变功课。':''}</p>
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
    $('#on').onclick=()=>{ui.innerHTML='';mode='play';document.body.classList.add('playing');$('#hud').classList.remove('hidden');$('#shut').classList.remove('hidden');S.scene('play');run.revive();};
    const t=$('#t');if(t)t.onclick=title;
  }
  function win(){
    leave('win');S.scene('title');S.play('win');const s=run.s,n=s.answered,clean=s.fresh&&!s.continues,old=store.get(bestKey(),0),isBest=clean&&(!old||s.time<old);if(isBest)store.set(bestKey(),Math.round(s.time));
    const again=[...wrongAt].slice(0,3).map(i=>quiz.questions[i].text);
    page('dark',`<div style="flex:1"></div>${LOGO}<div class="ticket panel"><h2>逃出来了！</h2><p>You escaped!</p><div class="nums"><div><b>${time(s.time)}</b><small>逃出时间</small></div><div><b>${s.blocked}</b><small>挡住坏玩偶</small></div><div><b>${s.guests}</b><small>救出小布偶</small></div></div>
      ${isBest?'<p class="new">★ 你最快的一次！</p>':old&&clean?`<p>最快：${time(old)}</p>`:s.continues?'<p>一次都不用「继续」，才会记最快时间</p>':''}
      ${DEMO?'<p class="hand">这是示范，不会记录 · Demo only</p>':replay?'':'<p class="hand">✓ 功课已经交给老师了<br><small>Homework handed in</small></p>'}</div>
      <div class="ticket panel"><p><b>第一次就答对 ${s.first} / ${n}</b></p>${again.length?`<p>再练这几题：</p><ul>${again.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'<p>全部第一次就答对，厉害！</p>'}</div>
      <button class="btn big" id="ag">再玩一次 Again</button><button class="btn ghost" id="book">玩偶图鉴</button>${DEMO?'':'<a class="btn ghost" href="../quiz.html#hw">回到我的功课 Back</a>'}<div style="flex:1"></div>`);
    if(!DEMO)replay=true;startStep=0;$('#ag').onclick=title;$('#book').onclick=toyBook;
  }
  function message(zh,en,link='回到我的功课 Back'){page('dark',`<div style="flex:1"></div>${LOGO}<p class="sub">${zh}<br>${en}</p><a class="btn" href="../quiz.html#hw">${link}</a><div style="flex:1"></div>`);}
  async function boot(){
    makeGrain();resize();addEventListener('resize',resize);requestAnimationFrame(frame);
    if(!DEMO&&(!cfg.url||!cfg.key))return message('还没有设置云端','No cloud set up');
    if(!DEMO&&!QUIZ)return location.replace('../quiz.html');
    if(!me)return message('请先选你的名字','Choose your name first');
    page('dark','<div style="flex:1"></div><p class="sub">载入中… Loading…</p><div style="flex:1"></div>');
    try{quiz=await api.start();}catch{return message('找不到这份练习，或者连不上网络','Practice not found, or no connection');}
    if(!quiz.questions?.length)return message('这份练习没有题目','No questions');
    if(quiz.run===false&&!DEMO)return message('这份练习老师只开了普通作答','Your teacher wants this one answered the normal way.','去普通作答 Go');
    replay=!!(quiz.done||quiz.step>=quiz.questions.length);startStep=replay?0:quiz.step||0;title();
  }
  window.__floor13={get run(){return run;},get L(){return L;},get mode(){return mode;}};
  boot();
})();
