/* 末班电梯 LAST LIFT: the student's page. Opened from 线上练习 (quiz.html) as lift/?quiz=ID; lift/?demo plays sample
   questions without the cloud.
   Homework (not finished yet): every answer goes to lumi_quiz_answer, like the normal page, so the last right answer hands
   the homework in, whatever happens to the hearts. Already finished: lumi_quiz_check, the homework does not change.
   The best score and the monster book are kept on this phone (lumi-lift-*). */
(() => {
  'use strict';
  const E=window.LastLift,A=window.LastLiftArt,S=window.LastLiftAudio,C=E.C;
  const cfg=window.STUDYLOG_CLOUD||{},qs=new URLSearchParams(location.search),DEMO=qs.has('demo'),QUIZ=qs.get('quiz')||'';
  const $=s=>document.querySelector(s),ui=$('#ui'),cv=$('#cv'),g=cv.getContext('2d'),TAU=Math.PI*2;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const me=(()=>{if(DEMO)return {id:'demo',name:'试玩 Demo',level:''};try{return JSON.parse(localStorage.getItem('lumi-student')||'null');}catch{return null;}})();
  const store={get(k,d){try{return JSON.parse(localStorage.getItem(`lumi-lift-${k}-${me?.id}`))??d;}catch{return d;}},set(k,v){try{localStorage.setItem(`lumi-lift-${k}-${me?.id}`,JSON.stringify(v));}catch{}}};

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
      if(!viaSent){viaSent=true;rpc('lumi_quiz_via',{...who,p_via:'lift'}).catch(()=>rpc('lumi_quiz_via',{...who,p_via:'run'}).catch(()=>{}));}   // before the newest setup.sql is run only 'run' is known
      return r;
    }};

  /* ---------------- words ---------------- */
  const BOOK={
    grin:['笑太大的人','The Grin','嘴巴一直开到耳朵旁边。','The mouth is far too wide.'],
    hollow:['空洞眼','Hollow Eyes','眼睛是两个黑洞。','The eyes are two black holes.'],
    noface:['没有脸的人','No Face','脸上什么都没有。','There is no face at all.'],
    back:['反头人','Backwards','身体向着你，头却向后面。','The body faces you, the head does not.'],
    neck:['长脖子','Long Neck','脖子越来越长。','The neck is much too long.'],
    arms:['长手人','Long Arms','手拖到地上。','The hands reach the floor.'],
    arm3:['四只手','Four Arms','多了一双手。','There is a second pair of arms.'],
    shadow:['影子不对','Wrong Shadow','人很正常，影子却有爪子。','The person looks fine. The shadow has claws.'],
    eyes:['很多眼睛','Many Eyes','脸上不只两只眼睛。','More than two eyes.'],
    upside:['脸倒过来','Upside Down','整个头是倒过来的。','The head is upside down.'],
    tall:['腿太长','Long Legs','两条腿又细又长。','The legs are much too long.'],
    float:['飘着走','The Floater','脚没有碰到地。','The feet do not touch the floor.'],
    beast:['黑影兽','Shadow Beast','在黑暗里追人，也会从房间冲出来。','It hunts people, or bursts out of a room.'],
    crawl:['天花板的它','Ceiling Crawler','走在天花板上。记得看上面！','It walks on the ceiling. Look up!'],
    case:['会咬人的行李箱','The Biting Case','没有人推，它自己走过来。','Nobody pushes it. It comes by itself.'],
    lady:['白衣女人','The Lady in White','从来不走路。灯一灭，她就近一点。','She never walks. Each time the light goes out she is nearer.'],
    boss:['酒店经理','The Manager','每次灯一灭，他就近一点。他会用手挡住门！','Nearer each time the light goes out. He holds the doors.']};
  const MON=Object.keys(BOOK),kindOf=a=>a.k==='person'?a.odd:a.k,asActor=k=>C.ODD.includes(k)?{k:'person',who:(C.ODD.indexOf(k)+8)%C.WHO,odd:k}:{k};
  const SAY=[   // what an ordinary person answers, by who they are
    [['我迷路了，拜托让我进去！','I am lost. Please let me in!'],['我只是来旅行的……','I am only a tourist…']],
    [['我加班到现在，只想回家','I worked late. I just want to go home.'],['等等我！我有工作证！','Wait! I have my staff card!']],
    [['孩子，等一等婆婆','Wait for granny, dear.'],['婆婆走得慢，不要关门啊','Granny is slow. Do not shut the door.']],
    [['我找不到妈妈……','I cannot find my mum…'],['我可以进去吗？我怕黑','May I come in? I am scared of the dark.']],
    [['厨房里有怪声音，快带我走！','Strange noises in the kitchen. Take me with you!'],['我的汤还没煮好……算了，逃命要紧！','Forget the soup. Run!']],
    [['这一层我扫了三次，还是有脚印','I mopped three times. The footprints come back.'],['小朋友，阿姨跟你一起下去','I will go down with you, dear.']],
    [['欢迎光……不，快让我进去！','Welcome to… no, let me in!'],['我第一天上班，就遇到这种事！','My first day at work!']],
    [['我洗澡洗到一半，灯就灭了！','The light went out in the middle of my bath!'],['不要看我，我没穿鞋子……','Do not look, I am in my slippers…']],
    [['我来补习的，怎么变成这样？','I only came for tuition! What happened?'],['我的功课还没写完，不能死在这里！','My homework is not done. I cannot end here!']],
    [['我是医生，有人受伤吗？','I am a doctor. Is anybody hurt?'],['我刚才量过那个人……他没有心跳','I checked that man… he has no heartbeat.']],
    [['快！我只能挡住它一下子！','Quick! I can only hold it for a moment!'],['我巡逻十年，没看过这种东西','Ten years on patrol. I never saw that.']],
    [['我的婚礼在宴会厅，客人都不见了！','My wedding guests have all vanished!'],['裙子太长了，等我一下！','My dress is too long. Wait for me!']],
    [['年轻人，帮爷爷按住门','Hold the door for grandpa.'],['我的眼镜呢？前面是电梯吗？','Where are my glasses? Is that the lift?']],
    [['这不是我变的魔术！真的！','This is not one of my tricks! Really!'],['我的兔子不见了，我也要跑了','My rabbit is gone and so am I.']],
    [['水管里有声音在叫我的名字','The pipes were calling my name.'],['电梯不是我修的，不过我要坐！','I did not fix this lift, but I am taking it!']],
    [['我唱到一半，台下的人都没有脸！','Half way through my song, nobody had a face!'],['嘘……唱歌它们会听到','Shh… they can hear singing.']]];
  const ODDSAY={grin:['我 很 开 心。你 也 要 笑。','I am happy. You will smile too.'],hollow:['我闻得到你……','I can smell you…'],noface:['……（没有声音）','… (no sound)'],back:['我看得到后面。你后面也有人。','I can see behind me. Somebody is behind you too.'],neck:['我 住 在 墙 里','I live in the walls'],arms:['不用等我，我的手已经到了','No need to wait. My hands are already there.'],arm3:['我们三个人一起进去，好吗？','May the three of us come in?'],shadow:['我的影子肚子饿了','My shadow is hungry.'],eyes:['我 看 见 你。看 见 你。看 见 你。','I see you. See you. See you.'],upside:['你怎么站反了？','Why are you upside down?'],tall:['我走得很快。你跑不掉。','I walk fast. You cannot run.'],float:['走路？我很久没有走路了','Walk? I have not walked for years.']};
  const THANKS=['谢谢你！','得救了！','吓死我了……','你真好！','快走快走！'],CHAT=['还有多久才到大堂？','刚才那个……是人吗？','不要乱按按钮啊','你有听到上面的声音吗？','我以后再也不住这间酒店'];

  /* ---------------- state ---------------- */
  let quiz=null,replay=false,startStep=0,run=null,mode='boot',paused=false,mild=store.get('mode',me?.level==='F1'?'mild':'full')==='mild',wrongAt=new Set(),book=store.get('book',{}),lesson=false;
  const glc=$('#gl');let V=null,W=0,H=0,D=1,Q=1.5,slow=0,shake=0,flash=0,fade=0,blink=0,clock=0,parts=[],creep=0,alarm=0,view={yaw:0,pitch:0},drag=null,ride=null,feet={},zoom=1;
  function resize(){W=innerWidth;H=innerHeight;D=Math.min(2,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));cv.width=Math.round(W*D);cv.height=Math.round(H*D);sizeGl();}
  function sizeGl(){const d=Math.min(Q,(devicePixelRatio||1)*(window.TouchGuard?TouchGuard.scale():1));glc.width=Math.max(2,Math.round(W*d));glc.height=Math.max(2,Math.round(H*d));}

  /* ---------------- the way down: the shaft flies past the glass; it sticks, goes dark, drops ---------------- */
  const fall={y:0,v:0,ev:null,t:0,next:2600,n:-1};
  function fallTick(ms,wild){
    const f=fall,up=wild&&run?.dest()>run?.floor();let want=up?-1.3:wild?1.5:.4;f.t+=ms;const end=()=>{f.ev=null;f.t=0;f.n=-1;f.next=3600+Math.random()*4600;};
    if(wild&&!up&&!f.ev&&f.t>f.next){f.ev=['stuck','face','dark',mild?'dark':'peek',mild?'stuck':'slap'][Math.floor(Math.random()*5)];f.t=0;
      if(f.ev==='stuck'){S.play('stuck');jolt(12);buzz(80);}if(f.ev==='dark')S.play('buzz');if(f.ev==='peek')S.play('scrape');if(f.ev==='face')f.goal=(Math.floor(f.y/2)+1)*2+1.02;}
    if(f.ev==='slap'){want=.9;if(Math.floor(f.t/420)!==f.n){f.n=Math.floor(f.t/420);if(f.n<4){S.play('bang');if(f.n)S.play('crack');jolt(14);buzz(50);}}if(f.t>1700)end();}
    if(f.ev==='stuck'){want=0;f.v*=.6;if(f.t>1500){end();S.play('drop');f.v=5;jolt(9);}}
    else if(f.ev==='dark'){blink=60;if(f.t>1100)end();}
    else if(f.ev==='peek'&&f.t>2600)end();
    else if(f.ev==='face'){const d=f.goal-f.y;if(d>0){want=f.v=Math.max(.2,Math.min(1.5,d*2));if(d<.02){f.y=f.goal;f.t=0;S.play('ding');}}else{want=f.v=0;if(f.t>1900){end();S.play('drop');f.v=4;jolt(6);}}}   // stops at a floor that is not ours
    f.v+=(want-f.v)*Math.min(1,ms/260);f.y+=f.v*ms/1000;if(wild&&Math.abs(f.v)>.4&&shake<1.2)shake=1.2;
  }

  /* ---------------- the picture ---------------- */
  function scene(s,ms){
    const asp=W/H,fov=asp<1?Math.min(1.68,2*Math.atan(.5/asp)):1.04,card=!$('#card').classList.contains('hidden'),riding=!s||s.ph==='ride';
    let ty=0,tp=0;if(s&&riding&&card){asp<1?tp=-.4:ty=.36;}else if(!s)tp=asp<1?-.16:0;const k=Math.min(1,ms/(card?170:420));
    const walker=s?.ph==='level'&&s.d<.05&&!s.boss&&run.outside().some(a=>a.z<5.5&&a.z>1.1&&!a.hid&&a.st==='walk'&&!a.up);zoom+=((walker?.76:1)-zoom)*Math.min(1,ms/500);   // lean forward to look at a face
    if(!drag){view.yaw+=(ty-view.yaw)*k;view.pitch+=(tp-view.pitch)*k;}
    const near=s?.ph==='level'?run.outside().filter(a=>a.bad&&!a.hid).reduce((m,a)=>Math.max(m,a.st==='walk'?Math.max(0,.55-a.z/12):1),0):0;creep+=(near-creep)*Math.min(1,ms/300);S.near(creep,s?.boss&&(s.ph==='level'||s.ph==='shut')?'boss':s?.ph==='level'&&run.outside().some(a=>a.bad&&!a.hid&&(a.st==='rush'||a.st==='grab'))||s?.ph==='shut'&&s.bang?'chase':'');
    const hot=s?.ph==='level'&&run.outside().some(a=>['rush','grab','hold'].includes(a.st));alarm=hot?1:Math.max(0,alarm-ms/500);const beat=Math.max(0,Math.sin(clock/(260-creep*120)))**6*creep;
    V.draw(s,{ahead:run?.ahead(),clock,shake,danger:creep*(.6+.3*Math.sin(clock/140)),mild,alarm:alarm>.3,fov:2*Math.atan(Math.tan(fov/2)*zoom*(1-beat*(mild?.015:.045))),yaw:view.yaw,pitch:view.pitch,floor:run?(s.ph==='lobby'||s.ph==='win'?'G':sign(s)+'F'):'？？',y:fall.y,v:fall.v,light:blink>0?0:1,talker:clock<talkTill&&clock%360<210?talker:null,peek:fall.ev==='peek'&&riding?Math.sin(Math.min(1,fall.t/2600)*Math.PI):0});
    if(alarm>0&&!mild){g.fillStyle=`rgba(255,20,10,${alarm*(.05+.06*Math.abs(Math.sin(clock/170)))})`;g.fillRect(0,0,W,H);}
    if(s?.ph==='level'&&s.d>.02){const w=Math.min(250,W*.56),y=H*.7,hold=s.boss||run.outside().some(a=>a.st==='grab');g.fillStyle='rgba(14,8,6,.75)';g.fillRect(W/2-w/2-4,y-4,w+8,22);g.fillStyle=hold?'#ff6a4a':'#ffc95e';g.fillRect(W/2-w/2,y,w*Math.min(1,s.d),14);}
  }
  function sign(s){if(s.ph!=='ride')return run.label();const a=run.floor(),b=run.dest(),k=Math.floor(Math.max(0,s.t-500)/260);return a>b?Math.max(b,a-k):Math.min(b,a+k);}   // the numbers run past on the way
  function scare(s){
    const t=s.t/C.SCARE,a=s.by,o={odd:a.odd,t:clock},cx=W/2,cy=H*.45;
    if(mild){const q=Math.sin(Math.min(1,t*1.1)*Math.PI),r=Math.min(W,H)*.19;g.fillStyle='rgba(8,3,8,.45)';g.fillRect(0,0,W,H);g.save();g.translate(cx,H+r*1.6-q*r*3);g.scale(r,r);A.bigHead(g,a,o);g.restore();return;}
    const z=t<.13?.35+t/.13*.75:1.1+t*.12,r=Math.min(W*.6,H*.36)*z,q=t<.75?12*(1-t):0;g.fillStyle='rgba(6,1,4,.82)';g.fillRect(0,0,W,H);
    const l=g.createRadialGradient(cx,cy,0,cx,cy,r*1.9);l.addColorStop(0,'rgba(190,60,30,.5)');l.addColorStop(1,'rgba(40,5,8,0)');g.fillStyle=l;g.fillRect(0,0,W,H);
    g.save();g.translate(cx+(Math.random()-.5)*q,cy+(Math.random()-.5)*q);g.rotate(Math.sin(clock/60)*.05);g.scale(r,r);A.bigHead(g,a,{...o,rage:1,late:t>.36});g.restore();if(t>.78){g.fillStyle=`rgba(4,1,4,${(t-.78)/.22})`;g.fillRect(0,0,W,H);}
  }
  function puff(n,c,y=.5,sp=6){for(let i=0;i<n;i++){const a=Math.random()*TAU,q=Math.random()*sp;parts.push({x:W/2,y:H*y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-3,r:2+Math.random()*4,c:c[i%c.length],life:400+Math.random()*600});}}

  /* ---------------- playing ---------------- */
  const HOW='<ul class="how"><li>门一开，<b>看清楚走过来的是谁</b><small>The door opens. Look well.</small></li><li>有地方不对劲＝妖怪：<b class="do">狂按「关门」！</b><small>Something wrong? It is a monster. Tap CLOSE fast!</small></li><li>普通人：<b class="ok2">不要按，等他走进来</b>，救他一起逃<small>An ordinary person? Do not tap. Let them in.</small></li><li>看不出来？按<b>「问一问」</b>，听他怎么回答<small>Not sure? Tap ASK and listen.</small></li></ul>';
  function begin(){
    S.init();S.setMild(mild);wrongAt=new Set();feet={};run=E.create({seed:DEMO&&qs.has('seed')?+qs.get('seed'):Date.now()%1e9,total:quiz.questions.length,start:startStep,mild,first:!store.get('how',0)});
    ui.innerHTML='';mode='play';paused=false;creep=0;ride=null;hudKey='';view.yaw=view.pitch=0;document.body.classList.add('playing');$('#hud').classList.remove('hidden');fade=1;V.warm();
    lesson=!store.get('how',0);S.scene('ride');if(!lesson){run.begin();return;}
    S.play('card');showCard(`<div class="note"><h2>怎么玩 How to play</h2><canvas id="two"></canvas><div class="names"><span class="ok2">✓ 让他进来<small>Let in</small></span><span class="do">✗ 快关门！<small>Shut out</small></span></div>${HOW}<button class="btn big" id="ok">我知道了 OK</button></div>`);
    const c=$('#two'),d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;c.width=w*d;c.height=h*d;const q=c.getContext('2d');q.scale(d,d);const two=()=>{const l=q.createLinearGradient(0,0,0,h);l.addColorStop(0,'#c99a5e');l.addColorStop(1,'#6b4630');q.fillStyle=l;q.fillRect(0,0,w,h);[[null,.25],['grin',.75]].forEach(([odd,x])=>{q.save();q.translate(w*x,h*1.3);q.scale(h*1.25,h*1.25);A.person(q,6,{odd,t:900,still:1});q.restore();});};two();A.load().then(two);
    $('#ok').onclick=()=>{store.set('how',1);hideCard();run.begin();};
  }
  let sayT=0,talker=null,talkTill=0;
  function say(zh,en,cls='',ms=1900){const b=$('#say');b.className=cls;b.innerHTML=`${zh}${en?`<small>${en}</small>`:''}`;b.style.animation='none';void b.offsetWidth;b.style.animation='';clearTimeout(sayT);sayT=setTimeout(()=>b.classList.add('hidden'),ms);}
  const buzz=p=>{try{navigator.vibrate?.(p);}catch{}};
  const jolt=n=>{shake=Math.max(shake,mild||matchMedia('(prefers-reduced-motion:reduce)').matches?n*.3:n);};
  const from=(k,a,v=1)=>S.at(k,a.x*.8,v*Math.min(1.3,2.4/(1+a.z*.28)));
  const meet=a=>{const k=kindOf(a);if(k&&k!=='cat'){book[k]=(book[k]||0)+1;store.set('book',book);}};
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const FIN={boss:['经理来了！他会挡住门，准备狂按！','The manager! Get ready to tap!'],lady:['白衣女人在等你！她会挡住门，准备狂按！','The Lady in White! Get ready to tap!'],crowd:['一大群假人来了！它们会挡住门，准备狂按！','A whole crowd of them! Get ready to tap!']};
  const ON={
    arrive(e){S.play('open');if(e.type==='again'){jolt(7);say('门自己又开了……','The door opens again by itself…','bad',1500);}},
    level(e){S.scene('play');const T=A.LOOK[run.s.theme];if(run.s.boss)say(...FIN[run.s.fin],'bad',2400);
      else if(e.type==='again')say('同一层……刚才外面的人呢？','The same floor… where did they go?','',2200);
      else if(lesson&&run.s.lv===0)say('看起来是普通人，等他走进来','He looks fine. Let him come in.','good',3200);else if(lesson&&run.s.lv===1)say('看清楚他的脸……','Look at the face…','',2200);
      else say(run.label()==='??'?'这是几楼？地图上没有这一层……':`${run.label()} 楼 · ${T.zh}`,e.type.startsWith('dark')?'停电了…… The power is out.':T.en,'',1500);
      if(e.type==='chase'||e.type==='slow')setTimeout(()=>{if(run?.s.ph==='level'){const a=run.outside().find(q=>!q.bad);if(a){from('help',a);say(e.type==='slow'?'后面有东西在追婆婆！等她进来再关门':'救命！后面有东西追我！',e.type==='slow'?'Let her in first, then shut the door.':'Help! Something is after me!','',2600);}}},1100);},
    rush(e){S.play('spot');S.play('siren');jolt(12);flash=mild?0:.5;buzz([60,40,60]);if(e.a.st==='rush')say('是妖怪！狂按关门！','Monster! Tap CLOSE!','bad',1300);},
    late(e){S.play('bang');say('它冲过来了！狂按！','It is coming! Tap!','bad',1500);},pound(){S.play('bang');S.play('crack');jolt(16);buzz(70);},
    burst(e){from('slam',e.a,1.2);},peek(e){from('knock',e.a);say('有人从房间里走出来','Somebody comes out of a room.','',1500);},
    knock(){S.play('knock');say('你把普通人关在外面了！','You are shutting out a real person!','bad',1300);},
    grab(){S.play('grab');jolt(10);buzz(120);say('它抓住门了！再按 3 下！','It holds the door! 3 more taps!','bad',1800);},
    ask(e){const a=e.a;talker=a;talkTill=clock+1700;const l=a.odd?ODDSAY[a.odd]:pick(SAY[a.who]);S.play('ask');if(a.odd)S.play('weird');say(`「${l[0]}」`,l[1],a.odd?'talk odd':'talk',2600);},
    tap(){S.play('tap');jolt(3);buzz(12);},
    saved(e){S.play(e.who==='cat'?'meow':'saved');buzz(30);puff(12,['#ffe9a8','#ffc95e','#fff']);say(e.who==='cat'?'喵～ 猫也上电梯了':`${A.WHO[e.who].zh}：${pick(THANKS)}`,e.who==='cat'?'The cat comes along.':'Saved!','good',1500);},
    heart(){S.play('heart');say('救了 4 个，多 1 颗心！','4 saved: one more heart!','good',1700);},
    blocked(e){meet(e.a);S.play('blocked');jolt(9);buzz(60);if(!run.s.boss)say('挡住了！','Shut out!','good',1200);},
    missed(e){S.play('refused');say(`${A.WHO[e.a.who]?.zh||'猫'}没有上来……他是普通人`,'That was a real person.','bad',2200);},
    shut(){S.play('slam');S.play('lock',.4);jolt(5);},
    nearer(e){if(e.a.k==='lady'&&!run.s.boss)say('灯灭一次，她就近一点……','Nearer each time the light goes out…','',900);jolt(5);S.play('buzz');S.play('odd');buzz(40);},hold(){S.play('boss');S.play('grab');jolt(14);buzz([120,60,120]);say('门被抓住了！一直狂按！','The doors are held! Keep tapping!','bad',2600);},free(e){S.play('blocked');jolt(16);meet(e.a);say('门关上了！','The door is shut!','good',1500);},
    ride(){S.scene('ride');S.near(0);const up=run.dest()>run.floor();S.play(up?'stuck':'drop');jolt(9);rideStart();if(up){ride.chat=false;fall.v=-2;say('电梯怎么往上了？！','Why are we going UP?!','bad',2200);}},
    scare(e){S.near(0);$('#say').classList.add('hidden');meet(e.a);S.play('scare');jolt(16);if(!mild)flash=1;buzz(mild?80:[200,60,300]);fade=0;},
    wake(){fade=1;const k=kindOf(run.s.by);if(BOOK[k]&&run.s.hearts>0)say(`是「${BOOK[k][0]}」：${BOOK[k][2]}`,BOOK[k][3],'bad',3200);},
    lobby(){S.scene('win');S.near(0);S.play('ding');say('1 楼！天亮了！大家快出去！','Ground floor! Everybody out!','good',4200);},
    over(){setTimeout(over,150);},win(){flash=1;setTimeout(win,900);}};
  function showCard(html){const c=$('#card');c.innerHTML=html;c.classList.remove('hidden');c.scrollTop=0;c.style.animation='none';void c.offsetWidth;c.style.animation='';}
  function hideCard(){$('#card').classList.add('hidden');$('#card').innerHTML='';}

  /* between two floors: the questions. No clock. */
  function rideStart(){ride={t:0,asked:false,chat:Math.random()<.55};Object.assign(fall,{ev:null,t:0,v:3,next:2600,n:-1});}
  function rideTick(ms){
    fallTick(ms,true);if(!ride)return;ride.t+=ms;if(ride.asked)return;   // a question is on the screen
    if(ride.t>500&&ride.chat){ride.chat=false;const w=pick(run.s.saved);if(w!=null&&w!=='cat')say(`${A.WHO[w].zh}：${pick(CHAT)}`,'','talk',2000);}
    if(run.need()>0){if(ride.t>1500){ride.asked=true;ask();}return;}
    if(ride.t<2200)return;ride=null;S.play('ding');run.next();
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
        setTimeout(()=>{hideCard();ride.asked=false;ride.t=run.need()?1200:1500;
          if(run.s.q>=n&&!replay&&!DEMO)say('✓ 功课已经交给老师了！','Homework handed in!','good',2600);},750);
      }else{
        S.play('wrong');jolt(5);if(first){first=false;wrongAt.add(i);run.wrong();blink=700;S.play('buzz');hud();}
        els.forEach(e=>{e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake');if(q.type==='mc'){e.classList.add('no');e.disabled=true;}});msg('再想想 Try again',1);busy=false;
      }
    }
    if(q.type==='mc')opts.forEach(b=>b.onclick=()=>submit([+b.dataset.n],[b]));
    else if(q.type==='multi'){opts.forEach(b=>b.onclick=()=>{if(busy)return;b.classList.toggle('sel');send.disabled=!opts.some(o=>o.classList.contains('sel'));});send.onclick=()=>{const c=opts.filter(o=>o.classList.contains('sel'));submit(c.map(o=>+o.dataset.n),c);};}
    else{box.oninput=()=>send.disabled=!box.value.trim();send.onclick=()=>box.value.trim()&&submit(box.value,[box]);box.onkeydown=e=>{if(e.key==='Enter')send.onclick();};}
  }

  /* ---------------- hands ---------------- */
  const act=$('#act'),askB=$('#askB'),live=()=>run&&mode==='play'&&!paused&&run.s.ph==='level';
  const press=()=>{if(!live())return;act.classList.add('down');setTimeout(()=>act.classList.remove('down'),70);run.tap();};
  act.addEventListener('pointerdown',e=>{e.preventDefault();press();});askB.addEventListener('pointerdown',e=>{e.preventDefault();if(live())run.ask();});
  cv.addEventListener('pointerdown',e=>{if(!run||mode!=='play')return;cv.setPointerCapture?.(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
  addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;view.yaw=Math.max(-3.1,Math.min(3.1,view.yaw-(e.clientX-drag.x)*.0075));view.pitch=Math.max(-.6,Math.min(.6,view.pitch+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY;});
  const up=e=>{if(drag?.id===e.pointerId)drag=null;};addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('blur',()=>drag=null);
  addEventListener('keydown',e=>{if(!live()||e.repeat)return;if(e.code==='Space'||e.code==='Enter'){e.preventDefault();press();}if(e.code==='KeyE'||e.code==='KeyQ')run.ask();});

  /* ---------------- HUD and the loop ---------------- */
  const HEART='<svg viewBox="0 0 24 24"><path d="M12 21C3 14 1.5 9.500 4 6.300 6.300 3.400 10 4 12 7.200 14 4 17.700 3.400 20 6.300 22.500 9.500 21 14 12 21Z" fill="#d2433c" stroke="#f3e2bd" stroke-width="1.400"/></svg>';
  let hudKey='',faces=0;
  function hud(){const s=run.s,k=[s.hearts,s.power,run.floor(),s.saved.length,s.ph==='lobby'].join();
    if(k!==hudKey){hudKey=k;$('#hearts').innerHTML=Array.from({length:C.HEARTS},(_,i)=>i<s.hearts?HEART:HEART.replace('<svg','<svg class="off"')).join('');$('#power').innerHTML=Array.from({length:C.POWER},(_,i)=>`<i class="${i<s.power?'on':''}"></i>`).join('');$('#floorNo').textContent=s.ph==='lobby'?'G':run.floor()+'F';
      const b=$('#saved');b.innerHTML='';s.saved.forEach(w=>{const c=A.mk(68,68),q=c.getContext('2d');q.translate(34,38);if(w==='cat'){q.translate(0,74);q.scale(300,300);A.cat(q,{still:1,t:900});}else{q.scale(21,21);A.head(q,w,{t:900});}b.append(c);});}
    const on=s.ph==='level';act.classList.toggle('hidden',!on);act.classList.toggle('hot',on&&creep>.6);askB.classList.toggle('hidden',!(on&&run.target()));document.body.classList.toggle('riding',s.ph==='ride');}
  function around(){   // footsteps, heard from where they are
    for(const a of run.outside()){if(a.hid||a.k==='boss'||a.k==='lady')continue;const n=Math.floor(a.step*(a.k==='beast'||a.k==='crawl'?1.5:2.3));if(feet[a.id]!==n){feet[a.id]=n;from(a.k==='person'?a.odd==='float'?'pad':a.odd?'odd':'walk':a.k==='case'?'wheel':a.k==='cat'?'pad':a.k,a,a.st==='rush'?1.3:1);}
      if(lesson&&run.s.lv===1&&a.odd&&a.z<5&&!a.told){a.told=1;say(`${BOOK[a.odd][2]}狂按「关门」！`,'That is a monster. Tap CLOSE!','bad',2600);}}
  }
  const tune={q:0,was:0,t:0};
  function sharp(ms){   // too slow: draw fewer dots. No faster after that? Then the phone itself holds 30 a second (battery saver), so go back to sharp.
    slow+=(ms-slow)*.03;tune.t+=ms;if(tune.t<2500||tune.q<0)return;
    if(tune.q&&slow>tune.was*.87){Q=tune.q;tune.q=-1;sizeGl();return;}
    if(slow>27&&Q>.6){tune.q=Q;tune.was=slow;tune.t=0;Q*=.8;sizeGl();}else tune.q=0;
  }
  let last=0;
  function frame(now){
    requestAnimationFrame(frame);const raw=now-last||16,ms=Math.min(50,raw);last=now;if(paused||document.hidden)return;clock+=ms;blink=Math.max(0,blink-ms);const play=run&&mode==='play';
    if(play){run.step(ms);for(const e of run.ev.splice(0))ON[e.k]?.(e);const s=run.s;if(s.ph==='ride')rideTick(ms);else if(s.ph==='level')around();else if(s.ph==='idle')fallTick(ms,false);if(mode==='play')hud();}
    else if(mode==='title')fallTick(ms,false);
    shake=shake>.3?shake*Math.pow(.88,ms/16):0;if(mode!=='play'&&mode!=='title')return;   // other pages cover the picture: do not draw it
    g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);const s=play?run.s:null;scene(s,ms);sharp(ms);if(s?.ph==='scare')scare(s);
    parts=parts.filter(p=>{p.life-=ms;p.vy+=.22;p.x+=p.vx;p.y+=p.vy;g.globalAlpha=Math.max(0,Math.min(1,p.life/300));g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill();return p.life>0;});g.globalAlpha=1;
    if(flash>0){g.fillStyle=`rgba(255,235,200,${s?.ph==='win'?1.1-flash*.6:flash*.35})`;g.fillRect(0,0,W,H);flash=Math.max(0,flash-ms/(s?.ph==='win'?1000:420));}
    if(fade>0){g.fillStyle=`rgba(4,1,4,${fade})`;g.fillRect(0,0,W,H);fade=Math.max(0,fade-ms/500);}
  }
  function pause(on){if(mode!=='play')return;paused=on;drag=null;$('#pause').classList.toggle('hidden',!on);S.pause(on);}
  $('#how').innerHTML=HOW;$('#hPause').onclick=()=>pause(true);$('#resume').onclick=()=>pause(false);
  const home=()=>{location.href=DEMO?location.pathname+'?demo':'../quiz.html#hw';};$('#quit').onclick=home;
  const SND=['♪','🔈','🔇'],soundTap=()=>{S.init();S.setMode((S.mode+1)%3);document.querySelectorAll('.snd,#hSnd').forEach(b=>b.textContent=SND[S.mode]);};
  $('#hSnd').onclick=soundTap;$('#hSnd').textContent=SND[S.mode];
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play'&&!paused)pause(true);else S.pause(true);}else if(!paused)S.pause(false);});
  glc.addEventListener('webglcontextlost',e=>e.preventDefault());glc.addEventListener('webglcontextrestored',()=>{V=window.LastLiftView.create(glc);});

  /* ---------------- pages ---------------- */
  const LOGO='<h1 class="logo"><span>末班电梯</span><small>LAST LIFT</small></h1>';
  const page=(cls,html)=>{ui.innerHTML=`<div class="screen ${cls}"><div class="col">${html}</div></div>`;};
  function leave(m){mode=m;document.body.classList.remove('playing','riding');for(const q of ['#hud','#act','#askB','#say'])$(q).classList.add('hidden');hideCard();}
  const bestKey=()=>`best-${QUIZ||'demo'}`;
  function title(){
    leave('title');run=null;S.scene('title');const n=quiz.questions.length;
    page('title',`${LOGO}<p class="sub"><b>${esc(quiz.title)}</b> · ${n} 题${startStep?`（从第 ${startStep+1} 题继续）`:''}<br>废弃酒店，最后一班电梯。一层一层往下，每层都会开门。看清楚：是人，还是妖怪？${replay&&!DEMO?'<br>功课已经交了，再玩不会改变功课。':''}</p>
      <div class="two"><button class="btn big" id="full">刺激<small>会突然吓人 Scary</small></button><button class="btn soft big" id="mild">轻微<small>不会突然吓人 Gentle</small></button></div>
      <div class="row"><button class="btn ghost" id="book">妖怪图鉴 ${MON.filter(k=>book[k]).length}/${MON.length}</button><button class="btn ghost snd" style="flex:0 0 64px" aria-label="声音 Sound">${SND[S.mode]}</button></div>
      <p class="sub"><small>戴耳机更好玩 · Best with earphones${DEMO?'':' · <a href="../quiz.html#hw" style="text-decoration:underline">回到我的功课 Back</a>'}</small></p>`);
    const go=m=>()=>{mild=m;store.set('mode',m?'mild':'full');begin();};$('#full').onclick=go(false);$('#mild').onclick=go(true);$('#book').onclick=monBook;$('.snd').onclick=soundTap;
  }
  function portrait(c,k,black){
    const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth||170,h=c.clientHeight||180;c.width=w*d;c.height=h*d;const q=c.getContext('2d'),a=asActor(k);q.scale(d,d);const l=q.createRadialGradient(w/2,h*.4,5,w/2,h*.45,h*.8);l.addColorStop(0,black?'#2f221e':'#8a6844');l.addColorStop(1,'#1a100c');q.fillStyle=l;q.fillRect(0,0,w,h);
    if(black)q.filter='brightness(0)';const z=k==='neck'||k==='arms'||k==='shadow'?.76:k==='case'?1.35:k==='beast'||k==='crawl'?A.ready(k)?.85:1.05:k==='tall'?.72:.88;q.translate(w/2,h*(k==='shadow'?.8:.96));if(k==='shadow'){q.save();q.translate(0,0);q.drawImage(A.claws(),-h*.24,-h*.03,h*.48,h*.24);q.restore();}q.scale(h*z,h*z);A.figure(q,a,{t:900,step:.2,rage:k==='case'?1:0});
    if(black){q.setTransform(d,0,0,d,0,0);q.filter='none';q.fillStyle='#caa04a';q.font='900 44px Georgia';q.textAlign='center';q.fillText('?',w/2,h*.6);}
  }
  function monBook(){
    mode='book';page('dark',`<h2>妖怪图鉴 Monster book</h2><p class="sub">遇到过的妖怪会记在这里。</p><div class="book">${MON.map(k=>`<div class="ticket toy"><canvas data-k="${k}"></canvas><b>${book[k]?BOOK[k][0]:'？？？'}</b><small>${book[k]?`${BOOK[k][2]}<br>遇到 ${book[k]} 次`:'还没遇到 Not met yet'}</small></div>`).join('')}</div><button class="btn" id="bk">回去 Back</button>`);
    const all=()=>document.querySelectorAll('.toy canvas').forEach(c=>portrait(c,c.dataset.k,!book[c.dataset.k]));all();A.load().then(all);$('#bk').onclick=title;
  }
  function over(){
    leave('over');S.scene('title');S.play('over');const s=run.s,n=quiz.questions.length,k=kindOf(s.by);
    page('dark',`<div style="flex:1"></div><div class="ticket panel"><h2>电梯停在 ${run.floor()} 楼</h2><p>你被「${BOOK[k][0]}」抓到了。<br>${BOOK[k][2]}</p>${replay||DEMO?'':`<p class="hand">✓ 答对的 ${s.q}/${n} 题都留着，功课不会丢<br><small>Your right answers are kept.</small></p>`}</div>
      <button class="btn big" id="on">继续 · 从 ${run.floor()} 楼再来<small>救到的 ${s.saved.length} 个还在 Go on from here</small></button>${DEMO?'<button class="btn ghost" id="t">回到开头</button>':'<a class="btn ghost" href="../quiz.html#hw">回到我的功课 Back</a>'}<div style="flex:1"></div>`);
    $('#on').onclick=()=>{ui.innerHTML='';mode='play';document.body.classList.add('playing');$('#hud').classList.remove('hidden');run.revive();};const t=$('#t');if(t)t.onclick=title;
  }
  function win(){
    leave('win');S.scene('win');S.play('win');const s=run.s,n=quiz.questions.length,done=s.answered,full=s.fresh&&s.met,old=store.get(bestKey(),0),pc=full?Math.round(100*s.saved.length/s.met):0,isBest=full&&pc>old;if(isBest)store.set(bestKey(),pc);
    const again=[...wrongAt].slice(0,3).map(i=>quiz.questions[i].text);
    page('dark',`<div style="flex:1"></div>${LOGO}<div class="ticket panel"><h2>${s.met&&s.saved.length===s.met?'全部人都救出来了！':'逃出酒店了！'}</h2><p>You made it out!</p><canvas id="crew"></canvas><div class="nums"><div><b>${s.saved.length}/${s.met}</b><small>救出的人</small></div><div><b>${s.blocked}</b><small>挡住的妖怪</small></div><div><b>${s.caught}</b><small>被抓到</small></div></div>
      ${isBest&&old?'<p class="new">★ 你救最多的一次！</p>':old&&full&&pc<old?`<p>你最好的一次：救出 ${old}%</p>`:''}
      ${DEMO?'<p class="hand">这是示范，不会记录 · Demo only</p>':replay?'':'<p class="hand">✓ 功课已经交给老师了<br><small>Homework handed in</small></p>'}</div>
      <div class="ticket panel"><p><b>第一次就答对 ${s.first} / ${done||n}</b></p>${again.length?`<p>再练这几题：</p><ul>${again.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'<p>全部第一次就答对，厉害！</p>'}</div>
      <button class="btn big" id="ag">再玩一次 Again</button><button class="btn ghost" id="book">妖怪图鉴</button>${DEMO?'':'<a class="btn ghost" href="../quiz.html#hw">回到我的功课 Back</a>'}<div style="flex:1"></div>`);
    crew($('#crew'),s.saved);if(!DEMO)replay=true;startStep=0;$('#ag').onclick=title;$('#book').onclick=monBook;
  }
  function crew(c,who){   // everybody who got out, together in the morning
    if(!who.length){c.remove();return;}const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;c.width=w*d;c.height=h*d;const q=c.getContext('2d');q.scale(d,d);const l=q.createLinearGradient(0,0,0,h);l.addColorStop(0,'#8fc4e6');l.addColorStop(.7,'#ffdca0');l.addColorStop(1,'#d9b98a');q.fillStyle=l;q.fillRect(0,0,w,h);q.fillStyle='#fff6d6';q.beginPath();q.arc(w*.8,h*.45,h*.13,0,TAU);q.fill();
    const n=who.length;who.forEach((k,i)=>{q.save();q.translate(w*(i+.5)/n,h*(i%2?.99:.94));q.scale(h*.74,h*.74);k==='cat'?A.cat(q,{still:1,t:900}):A.person(q,k,{still:1,t:900});q.restore();});
  }
  function message(zh,en,link='回到我的功课 Back'){page('dark',`<div style="flex:1"></div>${LOGO}<p class="sub">${zh}<br>${en}</p><a class="btn" href="../quiz.html#hw">${link}</a><div style="flex:1"></div>`);}
  async function boot(){
    try{V=window.LastLiftView.create(glc);}catch(e){console.error(e);}
    resize();addEventListener('resize',resize);requestAnimationFrame(frame);
    if(!V)return message('这个浏览器不能显示立体画面，请换 Chrome 或 Safari','This browser cannot show 3-D pictures','用普通作答 Answer the normal way');
    if(!DEMO&&(!cfg.url||!cfg.key))return message('还没有设置云端','No cloud set up');
    if(!DEMO&&!QUIZ)return location.replace('../quiz.html');
    if(!me)return message('请先选你的名字','Choose your name first');
    page('dark','<div style="flex:1"></div><p class="sub">载入中… Loading…</p><div style="flex:1"></div>');
    try{quiz=await api.start();}catch{return message('找不到这份练习，或者连不上网络','Practice not found, or no connection');}
    if(!quiz.questions?.length)return message('这份练习没有题目','No questions');
    if(quiz.run===false&&!DEMO)return message('这份练习老师只开了普通作答','Your teacher wants this one answered the normal way.','去普通作答 Go');
    replay=!!(quiz.done||quiz.step>=quiz.questions.length);startStep=replay?0:quiz.step||0;A.load();S.load();title();
  }
  window.__lift={get run(){return run;},get fall(){return fall;},get view(){return view;},get Q(){return Q;},get mode(){return mode;}};
  boot();
})();
