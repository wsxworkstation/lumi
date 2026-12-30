/* 第 13 楼 FLOOR 13: rules only (no drawing, no sound), so tests can play it in Node.
   A lift goes from floor 13 to floor 1. At each stop the door opens on one or two visitors: a clean little guest (let it
   in) or a broken toy (keep it out, every kind with another hand movement). Between stops the student answers questions;
   nothing moves and no clock runs while they think. After the last question the big patchwork bear chases the lift.

   Doorway units (shared with game.js): half the door's width = 1; x −1…1, y −1.5 (top) … 1.5 (floor at the door).
   z is how far away a visitor is: 1 = end of the corridor, 0 = at the door. */
(function(root){
  'use strict';
  const C={HEARTS:3,POWER:3,OPEN:900,SHUT:1000,SCARE:1700,STILL_GRACE:900,GUESTS_PER_HEART:3,H:2.25,
    ORDER:['guest','bear','mimic','arm','wood','rabbit','dancer'],
    KING:['bear','arm','rabbit','wood','dancer','thread'],
    ODD:['eye','grin','shadow','arm3','neck','hollow']};   // what is wrong with a mimic (the last ones are harder to see)
  // where on a doll (its height = 1, feet at 0,0) each wrong thing is; the student may poke it
  const SPOT={eye:[0.08,-0.72],grin:[0,-0.62],shadow:[-0.5,-0.17],arm3:[0.3,-0.3],neck:[0,-0.68],hollow:[0,-0.72]};
  const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
  const place=(z,x=0)=>{const k=1/(1+2.6*Math.max(0,z));return {x:x*0.9*k,y:-0.25+1.67*k,k,h:C.H*k};};   // feet, scale, height
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  /* How many stops, and which question each ride ends at. All questions are asked before the big bear comes. */
  const stopsFor=n=>clamp(n,6,12);
  const endOf=(i,n)=>Math.floor((i+1)*n/stopsFor(n));
  function plan(n,R){
    const S=stopsFor(n),total=S<=8?S*2:S+5,out=[];let bag=[],k=0,last='';
    for(let i=0;i<S;i++){
      const here=Math.floor((i+1)*total/S)-Math.floor(i*total/S),v=[];
      for(let j=0;j<here;j++){
        let kind=C.ORDER[k++];
        if(!kind){
          if(!bag.length){bag=['guest','guest','bear','mimic','mimic','arm','wood','rabbit','dancer'];for(let a=bag.length-1;a>0;a--){const b=Math.floor(R()*(a+1));[bag[a],bag[b]]=[bag[b],bag[a]];}}
          const at=bag.findIndex(x=>x!==last);kind=bag.splice(Math.max(0,at),1)[0];
        }
        last=kind;v.push(kind);
      }
      out.push(v);
    }
    return out;
  }

  function create({seed=1,total,start=0,mild=false,known={}}){
    const R=rng(seed),stops=plan(total,R),S=stops.length,ev=[];
    let i=0;while(start>0&&i<S-1&&endOf(i,total)<=start)i++;
    const s={ph:'idle',t:0,stop:i,vi:0,q:start,hearts:C.HEARTS,power:1,d:1,v:null,boss:false,bi:0,time:0,guests:0,blocked:0,passengers:[],
      scares:0,streak:0,first:0,answered:0,continues:0,fresh:start===0,lx:0,ly:0.2,lit:false,btn:false,touch:false,seen:{...known},odd:[]};
    const emit=(k,o={})=>ev.push({k,...o});
    const p=()=>s.boss?0.85:s.stop/(S-1),sp=()=>(mild?0.8:1)*(0.85+0.45*p());
    const floor=()=>s.boss?1:Math.round(13-11*s.stop/(S-1));
    const kind=()=>s.boss?C.KING[s.bi]:stops[s.stop][s.vi];

    function next(){   // the next visitor, or the ride with its questions
      if(!s.boss&&s.vi>=stops[s.stop].length){s.ph='ride';s.t=0;s.v=null;emit('ride',{need:endOf(s.stop,total)-s.q});return;}
      if(s.boss&&s.bi>=C.KING.length){s.ph='win';s.v=null;emit('win');return;}
      const id=s.boss?'king':kind();
      if(!s.seen[id]){s.seen[id]=1;s.ph='card';emit('card',{id});return;}
      open();
    }
    function open(){
      const k=kind(),r=R();
      s.v={k,king:s.boss,z:1,x:0,t:0,look:Math.floor(R()*6),st:'wait',g:0,r:0,burn:0,still:0,on:true,sw:1700+R()*900,hop:0,pull:0,lure:0,
        tc:(1100+r*1500)/sp(),odd:k==='mimic'?C.ODD[Math.floor(R()*(p()<0.4?4:6))]:null};
      if(k==='arm')s.v.z=0.62;
      if(k==='rabbit')s.v.x=R()<0.5?-0.7:0.7;
      if(k==='thread')s.v.z=0.12;
      s.d=1;s.ph='open';s.t=0;emit('open',{kind:k,king:s.boss});
    }
    function done(how){   // the door is shut, the visitor is dealt with
      const v=s.v;s.d=1;s.ph='shut';s.t=0;v.how=how;
      if(how==='in'){s.guests++;s.passengers.push(v.look);emit('guest',{look:v.look});
        if(s.guests%C.GUESTS_PER_HEART===0&&s.hearts<C.HEARTS){s.hearts++;emit('heart');}}
      else if(how==='refused'){s.power=Math.max(0,s.power-1);emit('refused');}
      else{s.blocked++;if(v.odd&&!s.odd.includes(v.odd))s.odd.push(v.odd);emit('blocked',{kind:v.k,king:v.king,poke:how==='poke'});}
    }
    function caught(){
      s.hearts--;s.scares++;s.ph='scare';s.t=0;s.btn=false;emit('scare',{kind:s.v.k,king:s.v.king,odd:s.v.odd});
    }
    function after(){
      if(s.v&&s.v.how==='scare'&&s.boss){}else if(s.boss)s.bi++;else s.vi++;
      s.v=null;next();
    }

    /* ---- one visitor, one frame ---- */
    function visit(ms){
      const v=s.v,dt=ms/1000,f=sp();v.t+=ms;
      const lose=()=>v.z<=0.03&&(caught(),true);
      if(v.k==='bear'){
        if(v.st==='wait'){v.z-=0.1*f*dt;if(v.t>v.tc){v.st='rear';v.t0=v.t;emit('rear',{king:v.king});}}
        else if(v.st==='rear'){if(v.t-v.t0>420){v.st='run';v.from=v.z;emit('run');}}
        else v.z-=v.from/(1.3/f)*dt;
        if(s.d>=1)return done('shut');lose();
      }else if(v.k==='guest'||v.k==='mimic'){
        if(v.t>500)v.z-=dt/(v.k==='mimic'?4.6/f:4);
        if(s.d>=1)return done(v.k==='guest'?'refused':'shut');
        if(v.z<=0){if(v.k==='guest')done('in');else{v.z=0;caught();}}
      }else if(v.k==='arm'){
        if(s.btn){s.d=Math.min(0.84,s.d+1.5*dt);if(s.d>=0.84){if(!v.g)emit('grab');v.g+=ms/(2300-150*s.power);}}
        else{v.g=Math.max(0,v.g-ms/1100);s.d=Math.max(0,s.d-0.5*dt);}
        v.r+=ms/(6500/f)*(s.btn?0.2:1);
        if(v.g>=1)return done('shut');if(v.r>=1)caught();
      }else if(v.k==='wood'){
        if(v.t>C.STILL_GRACE){
          if(s.touch){v.z-=0.4*f*dt;}else v.still+=ms;
          if(!mild&&!v.lure&&v.still>1500){v.lure=1;emit('lure');}
          if(v.still>4200+1800*p())return done('still');
        }
        lose();
      }else if(v.k==='rabbit'){
        const a=place(v.z,v.x),cy=a.y-a.h*0.55,on=s.lit&&Math.hypot(s.lx-a.x,(s.ly-cy)*0.8)<0.2+0.42*a.k;
        if(on!==v.on){v.on=on;if(on)emit('lit');}
        if(on){v.burn+=ms/(2300-150*s.power+600*p());v.hop+=ms;if(v.hop>750-150*p()){v.hop=0;v.x=v.x>0?-(0.3+R()*0.6):0.3+R()*0.6;emit('hop');}}
        else v.z-=0.17*f*dt;
        if(v.burn>=1)return done('light');lose();
      }else if(v.k==='dancer'){
        v.sw-=ms;v.z-=0.035*f*dt;
        if(v.sw<=0){v.on=!v.on;v.sw=v.on?1500+R()*1100:1000+R()*500;v.off=0;emit(v.on?'music':'hush');}
        if(!v.on)v.off=(v.off||0)+ms;
        if(s.d>=1)return done('shut');lose();
      }else if(v.k==='thread'){
        v.r+=ms/(mild?13000:10500);
        if(v.pull>=7)return done('thread');if(v.r>=1)caught();
      }
      if(s.ph==='visit'&&(v.k==='bear'||v.k==='guest'||v.k==='mimic')&&v.t-(s.tapAt??-999)>350)s.d=Math.max(0,s.d-0.22*dt);   // let go: the old door slides open again
    }

    const run={s,ev,C,stops,floor,progress:()=>s.boss?1:s.stop/S,
      begin(){next();},
      go(){if(s.ph==='card')open();},
      step(ms){
        if(s.ph==='open'){s.t+=ms;s.time+=ms;s.d=1-clamp(s.t/C.OPEN,0,1);if(s.t>=C.OPEN){s.ph='visit';s.t=0;s.tapAt=-999;s.d=0;emit('seen',{kind:s.v.k});}}
        else if(s.ph==='visit'){s.time+=ms;visit(ms);}
        else if(s.ph==='shut'){s.t+=ms;if(s.t>=C.SHUT)after();}
        else if(s.ph==='scare'){s.t+=ms;if(s.t>=C.SCARE){s.d=1;s.v.how='scare';if(s.hearts<=0){s.ph='over';emit('over');}else after();}}
      },
      /* the red button */
      press(){
        s.btn=true;run.touch(true);
        if(s.ph!=='visit')return;const v=s.v,g=0.12+0.025*s.power;
        if(v.k==='bear'||v.k==='guest'||v.k==='mimic'){s.d=Math.min(1,s.d+g);s.tapAt=v.t;emit('tap');}
        else if(v.k==='dancer'){if(v.on||v.off<300){s.d=Math.min(1,s.d+g*0.62);emit('tap');}else{v.z-=0.24;emit('step');}}
        else emit('tap',{dud:v.k!=='arm'});
      },
      release(){s.btn=false;},
      /* a finger on the screen (anywhere, the button too) */
      touch(on){
        if(on&&!s.touch&&s.ph==='visit'&&s.v.k==='wood'&&s.v.t>C.STILL_GRACE){s.v.z-=0.17;emit('step');}
        s.touch=on;
      },
      light(on,x,y){s.lit=on;if(x!=null){s.lx=x;s.ly=y;}},
      drag(dy){if(s.ph==='visit'&&s.v.k==='thread'&&dy>0){const b=Math.floor(s.v.pull);s.v.pull+=Math.min(dy,0.8);if(Math.floor(s.v.pull)>b)emit('rip');}},
      poke(x,y){   // a quick tap on what is wrong with a mimic
        if(s.ph!=='visit'||!['guest','mimic'].includes(s.v.k))return;const v=s.v,a=place(v.z,v.x);
        if(v.k==='guest'){if(Math.abs(x-a.x)<a.h*0.3&&y>a.y-a.h&&y<a.y+0.1)emit('giggle');return;}
        const [ox,oy]=SPOT[v.odd];if(Math.hypot(x-(a.x+ox*a.h),y-(a.y+oy*a.h))<Math.max(0.24,a.h*0.17))done('poke');
      },
      answer(first){s.q++;s.answered++;if(first){s.first++;s.power=Math.min(C.POWER,s.power+1);}},
      wrong(){s.power=Math.max(0,s.power-1);},
      need(){return s.boss?0:Math.max(0,endOf(s.stop,total)-s.q);},
      arrive(){   // the ride is over
        if(s.ph!=='ride'||run.need()>0)return;
        if(s.stop<S-1){s.stop++;s.vi=0;}else{s.boss=true;s.bi=0;emit('boss');}
        next();
      },
      revive(){if(s.ph!=='over')return;s.hearts=C.HEARTS;s.power=Math.max(1,s.power);s.continues++;s.v=null;open();}};
    return run;
  }
  const api={C,SPOT,create,plan,place,stopsFor,endOf,rng};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Floor13=api;
})(typeof window!=='undefined'?window:globalThis);
