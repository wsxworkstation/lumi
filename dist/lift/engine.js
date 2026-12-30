/* 末班电梯 LAST LIFT: the rules (no drawing, runs in Node for the tests).
   The student stays in the lift of an empty hotel. On every floor the door opens and somebody comes down the corridor:
   an ordinary person (let them in) or something that only looks like one (shut the door, quickly). Questions are asked
   while the lift goes down, without a clock. z = how far away in the corridor (0 = the door). */
(root=>{
  'use strict';
  const C={HEARTS:3,POWER:3,FAR:8.4,WHO:16,WALK:1.12,RUSH:3,TAP:.17,GRAB:3,MEND:4,SCARE:1700,
    ODD:['grin','hollow','noface','back','neck','arms','arm3','shadow','float','eyes','upside','tall'],EASY:['grin','hollow','noface'],
    THEMES:['rooms','kitchen','pool','ball','boiler','garden','laundry'],
    SCENES:['calm','fake','two','mixed','chase','dark','darkfake','jump','crawl','case','slow','twins','cat','boo','late','lady']};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function rng(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
  const shuffle=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const floorsFor=total=>clamp(total,6,11),endOf=(i,total)=>Math.floor((i+1)*total/floorsFor(total));
  function deck(n,R){   // the first floor is a person and the second an easy monster; after that anything, never the same twice running
    const out=['calm','fake'];while(out.length<n){const a=shuffle(C.SCENES.slice(1),R);if(a[0]===out[out.length-1])a.push(a.shift());out.push(...a);}
    out.length=n;if(n>5&&!out.some(k=>k==='mixed'||k==='chase'))out[3]='chase';return out;
  }
  let id=0;
  function scene(type,R,o={}){   // who comes, from where, how fast
    const who=()=>Math.floor(R()*C.WHO),odd=()=>{const a=o.easy?C.EASY:C.ODD;return a[Math.floor(R()*a.length)];};
    const A=(k,p={})=>({id:++id,k,who:who(),odd:null,bad:k!=='person'&&k!=='cat',z:C.FAR,x:0,v:C.WALK*(.9+R()*.2),st:'walk',t:0,wait:0,g:0,asked:false,step:0,up:0,...p});
    const man=p=>A('person',p),fake=p=>A('person',{odd:odd(),bad:true,...p}),L={type,dark:false,actors:[]},a=L.actors;
    if(type==='calm')a.push(man());
    else if(type==='fake')a.push(fake());
    else if(type==='two')a.push(man({x:-.28}),man({x:.28,z:C.FAR+.7}));
    else if(type==='mixed')a.push(man({z:C.FAR-1.6}),fake({z:C.FAR+1.2,x:.15}));
    else if(type==='chase')a.push(man({v:2,run:true,wait:900}),A('beast',{z:C.FAR+2.6,v:2,wait:900}));
    else if(type==='slow')a.push(man({who:2,v:.85,z:6}),A('beast',{z:C.FAR+1.5,v:.95}));
    else if(type==='dark'||type==='darkfake'){L.dark=true;a.push(type==='dark'?man({z:7}):fake({z:7}));}
    else if(type==='jump')a.push(A('beast',{z:3.4,x:R()<.5?-.8:.8,v:2.3,wait:2600+R()*2200,hid:true}));
    else if(type==='boo'){const x=R()<.5?-.8:.8;a.push(man({z:3.4,x,v:1.6,wait:2600+R()*2200,hid:true}));}
    else if(type==='crawl')a.push(A('crawl',{up:1,v:1.25}));
    else if(type==='case')a.push(A('case',{v:1.15}));
    else if(type==='twins'){const w=[0,3,5,6,8,11,13,15][Math.floor(R()*8)],q=odd();a.push(fake({who:w,odd:q,x:-.26,v:C.WALK}),fake({who:w,odd:q,x:.26,v:C.WALK}));}
    else if(type==='cat')a.push(A('cat',{v:1.3}));
    else if(type==='late')a.push(man({z:6.5}),A('beast',{z:4.6,hid:true,after:true}));   // it comes when the door is already closing
    else if(type==='lady')a.push(A('lady',{jump:1.45,every:1050}));
    else if(type==='boss')a.push(A('boss',{z:7.6}));
    if(o.skips)for(const q of a)if(q.odd&&R()<.6){q.jump=1;q.every=1500;}   // the light goes out for a moment and it is suddenly nearer (people never do that)
    return L;
  }
  function create({seed=1,total,start=0,mild=false}){
    const R=rng(seed),N=floorsFor(total),plan=deck(N,R),themes=[];while(themes.length<N)themes.push(...shuffle(C.THEMES.slice(),R).filter((t,i)=>i||t!==themes[themes.length-1]));
    let lv=0;while(start>0&&lv<N-1&&endOf(lv,total)<=start)lv++;
    const s={ph:'idle',t:0,time:0,clock:0,lv,q:start,hearts:C.HEARTS,power:1,d:1,tapAt:-9999,L:null,theme:'rooms',boss:false,bang:0,saved:[],met:0,missed:0,blocked:0,caught:0,by:null,first:0,answered:0,continues:0,fresh:start===0,end:0,light:1};
    const ev=[],emit=(k,o={})=>ev.push({k,...o}),pace=()=>(mild?.8:1)*(1+.3*(N>1?s.lv/(N-1):0));
    const outside=()=>s.L?s.L.actors.filter(a=>a.st!=='in'&&a.st!=='gone'):[];
    function arrive(){
      s.L=scene(s.boss?'boss':plan[s.lv],R,{easy:mild||s.lv<3,skips:!mild&&s.lv>1});s.theme=s.boss?'boss':themes[s.lv];s.ph='arrive';s.t=0;s.d=1;s.end=0;s.light=1;s.bang=0;s.met+=s.L.actors.filter(a=>!a.bad).length;emit('arrive',{type:s.L.type});
    }
    function enter(a){a.st='in';a.at=s.clock;s.saved.push(a.k==='cat'?'cat':a.who);emit('saved',{who:a.k==='cat'?'cat':a.who,n:s.saved.length});if(s.saved.length%C.MEND===0&&s.hearts<C.HEARTS){s.hearts++;emit('heart');}}
    function closed(){   // whoever is still outside stays there
      s.d=1;for(const a of outside()){if(a.hid){if(!a.bad){s.missed++;}continue;}a.st='gone';if(a.bad){s.blocked++;s.bang=1;emit('blocked',{a});}else{s.missed++;emit('missed',{a});}}
      s.ph='shut';s.t=0;emit('shut');
    }
    function caught(a){s.hearts--;s.caught++;s.by=a;a.st='gone';s.ph='scare';s.t=0;emit('scare',{a});}
    function rush(a){if(a.st!=='walk')return;a.st='rush';a.t=0;emit('rush',{a});}
    function move(a,ms){
      if(a.after)return;
      a.t+=ms;if(a.wait>0){a.wait-=ms;if(a.wait<=0&&a.hid){a.hid=false;emit(a.bad?'burst':'peek',{a});if(a.bad)rush(a);}return;}
      if(a.st==='walk'){
        if(a.jump){const c=a.t*pace(),n=Math.floor(c/a.every);if(c%a.every>a.every-210)s.light=0;if(n!==a.n){a.n=n;if(n&&(a.k==='lady'||a.z>3.6)){a.z-=a.jump;emit('nearer',{a});}}if(a.k==='lady'){if(a.z<2.2)rush(a);return;}}
        const v=a.v*pace(),gz=a.z;a.z-=v*ms/1000;if(a.z<3)a.x+=(clamp(a.x,-.24,.24)-a.x)*ms/500;a.step+=gz-a.z;
        if(a.bad&&!a.wait&&(a.z<(a.k==='beast'?1.2:2)||s.d>.25&&a.z<6))return rush(a);
        if(!a.bad&&a.z<.45){if(s.d>.5){a.z=.45;if(!a.knock||s.clock-a.knock>900){a.knock=s.clock;emit('knock',{a});}}else if(a.z<=-.25)enter(a);}
      }else if(a.st==='rush'){
        const v=(a.k==='beast'&&a.z>1.2&&s.d<.25?2.1:C.RUSH)*pace();a.z-=v*ms/1000;a.step+=v*ms/1000;a.up=Math.max(0,a.up-ms/500);a.x+=(0-a.x)*ms/260;
        if(a.z<.3){a.z=.3;if(s.d<.5)return caught(a);a.st='grab';a.t=0;a.g=0;s.d=Math.min(s.d,.86);emit('grab',{a});}
      }else if(a.st==='grab'&&a.t>(mild?3400:2300))caught(a);
    }
    function boss(a,ms){   // the manager: nearer each time the light goes out, then he holds the doors
      a.t+=ms;
      if(a.st==='walk'){const n=Math.floor(a.t/1150);s.light=a.t%1150>870?0:1;if(n!==a.n){a.n=n;if(n>1){a.z=Math.max(.42,a.z-1.45);emit('nearer',{a});}}if(a.z<=.42){a.st='hold';a.t=0;s.light=1;s.d=clamp(s.d,.3,.6);emit('hold',{a});}}
      else if(a.st==='hold'){s.d=Math.max(.12,s.d-ms/1000*(mild?.13:.21));if(a.t>(mild?20000:13000))caught(a);}
    }
    const run={s,ev,C,N,plan,outside,
      floor:()=>s.boss?1:Math.round(18-15*s.lv/(N-1)),total,
      begin(){arrive();},
      target(){return outside().filter(a=>a.k==='person'&&!a.hid&&a.st==='walk'&&!a.asked&&a.z<7.6).sort((a,b)=>a.z-b.z)[0]||null;},
      ask(){const a=s.ph==='level'?run.target():null;if(a){a.asked=true;if(!a.bad)a.wait=0;emit('ask',{a});}},
      tap(){
        if(s.ph!=='level')return;s.tapAt=s.clock;const b=s.boss&&outside()[0];
        if(b){if(b.st==='hold'){s.d+=.095+.012*s.power;emit('tap');if(s.d>=1){b.st='gone';s.blocked++;emit('free');closed();}}else{emit('tap');s.d=Math.min(.6,s.d+.1);b.t+=250;}return;}
        const g=outside().find(a=>a.st==='grab');emit('tap');
        if(g){if(++g.g>=C.GRAB)closed();return;}
        s.d+=C.TAP+.03*s.power;if(s.d>=1)closed();
      },
      step(ms){
        s.clock+=ms;s.t+=ms;
        if(s.ph==='arrive'){s.d=1-clamp((s.t-600)/900,0,1);if(s.t>1500){s.ph='level';s.t=0;s.d=0;emit('level',{type:s.L.type});}}
        else if(s.ph==='level'){
          s.time+=ms;if(!s.boss)s.light=1;for(const a of outside()){a.k==='boss'?boss(a,ms):move(a,ms);if(s.ph!=='level')return;}
          const late=outside()[0]?.after&&outside()[0];
          if(!outside().length||late){s.end+=ms;if(s.end>450){s.d+=ms/650;if(late&&s.d>.42){late.after=late.hid=false;s.tapAt=s.clock;emit('late',{a:late});rush(late);}else if(s.d>=1)closed();}}
          else if(!s.boss&&s.d>0&&s.clock-s.tapAt>450&&!outside().some(a=>a.st==='grab'))s.d=Math.max(0,s.d-ms/1900);
        }
        else if(s.ph==='shut'){if(s.bang&&s.bang<4&&s.t>s.bang*430){s.bang++;emit('pound');}if(s.t>(s.bang?2000:900)){if(s.boss){s.ph='lobby';s.t=0;s.d=1;emit('lobby');}else{s.ph='ride';s.t=0;emit('ride');}}}
        else if(s.ph==='lobby'){s.d=1-clamp((s.t-500)/1200,0,1);if(s.t>4600){s.ph='win';emit('win');}}
        else if(s.ph==='scare'&&s.t>C.SCARE){if(s.hearts<=0){s.ph='over';emit('over');}else after();}
      },
      answer(ok){s.q++;s.answered++;if(ok){s.first++;s.power=Math.min(C.POWER,s.power+1);}},wrong(){s.power=Math.max(0,s.power-1);},
      need(){return s.boss?0:Math.max(0,endOf(s.lv,total)-s.q);},
      next(){if(s.ph!=='ride'||run.need()>0)return;if(s.lv<N-1)s.lv++;else s.boss=true;arrive();},
      revive(){if(s.ph!=='over')return;s.hearts=C.HEARTS;s.power=Math.max(1,s.power);s.continues++;after();}};
    function after(){emit('wake');if(s.boss)arrive();else{for(const a of outside())if(!a.bad)s.met--;s.ph='ride';s.t=0;s.d=1;emit('ride');}}   // the lift jerks away; people who had not come in yet are not counted
    return run;
  }
  const api={C,create,scene,deck,floorsFor,endOf,rng};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LastLift=api;
})(typeof window!=='undefined'?window:globalThis);
