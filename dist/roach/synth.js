/* 节拍打蟑螂 ROACH BEAT: the instruments. Paints a list of musical events into sound, sample by sample.
   Written by hand because the browser's own OfflineAudioContext needed 13 s for a 16 s segment; here every different
   note is made once and then copied, about 30 times faster. Runs as a Worker in the page (so nothing stutters) and as a
   normal module in the tests. */
(function(root){
  'use strict';
  const hz=n=>440*Math.pow(2,(n-69)/12),TAU=Math.PI*2;
  function painter(sr){
    const NOISE=new Float32Array(sr*2);{let s=12345;for(let i=0;i<NOISE.length;i++){s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0;NOISE[i]=((Math.imul(s^s>>>7,61|s)>>>0)/2147483648)-1;}}
    const cache=new Map(),one=(key,fn)=>{let b=cache.get(key);if(!b)cache.set(key,b=fn());return b;};
    // a filter that can move while it sounds (state variable filter); type 0 low, 1 band, 2 high
    function filt(buf,type,f0,f1,fd,q){
      let a=0,b=0,g=0,k=1/q,a1=0,a2=0,a3=0;const n=buf.length,r=f1?Math.log(f1/f0):0,m=Math.max(1,fd*sr);
      for(let i=0;i<n;i++){
        if((i&15)===0&&(i===0||r&&i<m+16)){g=Math.tan(Math.PI*Math.min(sr*0.45,f0*Math.exp(r*Math.min(1,i/m)))/sr);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2;}
        const v3=buf[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;buf[i]=type===0?v2:type===1?v1*k:buf[i]-k*v1-v2;
      }
      return buf;
    }
    const blep=(p,d)=>p<d?(p/=d,p+p-p*p-1):p>1-d?(p=(p-1)/d,p*p+p+p+1):0;
    function note(n,d,o,side){
      const a=o.a??0.004,r=o.r??0.05,sus=o.sus??0.7,dec=o.dec??0.12,hold=Math.max(a+0.01,d),N=Math.ceil((hold+r)*sr),buf=new Float32Array(N);
      o.osc.forEach(([type,det,lv],k)=>{
        const f=hz(n+(side?-det:det)/100)/sr;let p=(k*0.37+(side?0.21:0))%1;
        for(let i=0;i<N;i++){
          const t=i/sr,df=o.vib&&d>0.25?f*(1+o.vib/1731*Math.min(1,t/0.3)*Math.sin(TAU*5.5*t)):f;p+=df;if(p>=1)p-=1;
          buf[i]+=lv*(type==='saw'?2*p-1-blep(p,df):type==='sq'?(p<0.5?1:-1)+blep(p,df)-blep((p+0.5)%1,df):type==='tri'?4*Math.abs(p-0.5)-1:Math.sin(TAU*p));
        }
      });
      if(o.f0)filt(buf,o.bp?1:0,o.f0,o.f1||0,o.fd??d,o.q??0.75);
      const at=(t)=>t<a?t/a:sus+(1-sus)*Math.exp(-(t-a)/dec),end=at(hold);
      for(let i=0;i<N;i++){const t=i/sr;buf[i]*=t<hold?at(t):end*(1-(t-hold)/r);}
      return buf;
    }
    /* struck and plucked things: every overtone dies away at its own speed (piano, marimba, music box, plucked strings) */
    const PART={piano:[[1,1,1.5],[2.001,.55,1.1],[3.004,.3,.8],[4.01,.2,.55],[5.02,.11,.4],[6.03,.07,.3],[7.05,.05,.2],[1.0012,.5,1.7]],
      mari:[[1,1,.4],[3.93,.3,.09],[9.2,.1,.04],[2.0,.08,.2]],bell:[[1,1,.9],[2.0,.3,.6],[3.01,.18,.4],[5.4,.16,.18],[8.9,.05,.08]],
      pizz:[[1,1,.24],[2.0,.55,.17],[3.0,.33,.12],[4.0,.2,.08],[5.0,.1,.05]],ep:[[1,1,1.1],[2,.18,.5],[3,.08,.3],[7,.07,.07],[14,.05,.03],[1.002,.35,1.2]],
      up:[[1,1,.55],[2,.5,.35],[3,.28,.22],[4,.14,.14],[5,.08,.09]],timp:[[1,1,.45],[1.5,.5,.3],[1.99,.3,.2],[2.44,.15,.12]]};
    function strike(kind,n,d){
      const f=hz(n),slow=Math.pow(2,(60-n)/30),r=.12,N=Math.ceil(Math.min(d+r,2.2)*sr),b=new Float32Array(N);
      for(const [q,l,dec] of PART[kind]){if(f*q>sr*.42)continue;const w=TAU*f*q/sr,k=Math.exp(-1/(dec*slow*sr)),c=2*Math.cos(w);let y1=Math.sin(-w),y2=Math.sin(-2*w),e=l;for(let i=0;i<N;i++){const y=c*y1-y2;y2=y1;y1=y;b[i]+=y*e;e*=k;}}
      const at=Math.round(.0025*sr),R=Math.round(r*sr);for(let i=0;i<at;i++)b[i]*=i/at;for(let i=0;i<R&&i<N;i++)b[N-1-i]*=i/R;return b;
    }
    function hiss(d,type,f,q=0.8,to=0){const N=Math.ceil(d*sr),b=NOISE.slice(0,N);filt(b,type,f,to,d,q);const k=Math.log(0.0015)/N;for(let i=0;i<N;i++)b[i]*=Math.exp(k*i);const e=Math.min(N,64);for(let i=0;i<e;i++)b[N-1-i]*=i/e;return b;}
    function thump(f0,f1,d,sweep){const N=Math.ceil(d*1.5*sr),b=new Float32Array(N);let p=0;for(let i=0;i<N;i++){const t=i/sr;p+=(t<sweep?f0*Math.pow(f1/f0,t/sweep):f1)/sr;b[i]=Math.sin(TAU*p)*(t<d*0.25?1:Math.exp(-(t-d*0.25)/(d*0.22)))*Math.min(1,i/24)*Math.min(1,(N-i)/200);}return b;}

    return function paint(ev,len,style,s16,pump){
      const N=Math.ceil(len*sr),bus=()=>[new Float32Array(N),new Float32Array(N)],drum=bus(),duck=bus(),lead=bus(),echo=new Float32Array(N),wet=new Float32Array(N);
      const mix=(to,b,t,v)=>{const s=Math.round(t*sr),n=Math.min(b.length,N-s);for(let i=0;i<n;i++)to[s+i]+=b[i]*v;};
      const both=(to,b,t,v)=>{mix(to[0],b,t,v);mix(to[1],b,t,v);};
      const V=(to,id,t,n,d,o,v,wide)=>{const k=`${style}${id}|${n}|${Math.round(d*500)}`,L=one(k,()=>note(n,d,o,0));if(to.length!==2)return mix(to,L,t,v);mix(to[0],L,t,v);mix(to[1],wide?one(k+'R',()=>note(n,d,o,1)):L,t,v);};
      const H=(to,t,v,...a)=>{const b=one('h'+a.join(),()=>hiss(...a));to.length===2?both(to,b,t,v):mix(to,b,t,v);},T=(t,v,...a)=>both(drum,one('t'+a.join(),()=>thump(...a)),t,v);
      const P=(to,kind,t,n,d,v,pan=0)=>{const b=one(`p${kind}|${n}|${Math.round(d*200)}`,()=>strike(kind,n,d));if(to.length!==2)return mix(to,b,t,v);mix(to[0],b,t,v*(1-pan));mix(to[1],b,t,v*(1+pan));};
      const still0=style==='calm',chip=style==='chip',funk=style==='funk',soft=style==='lofi'||style==='trop',still=style==='polka'||style==='epic';
      const LEAD=funk?{osc:[['saw',-7,.5],['saw',7,.5]],f0:900,f1:2400,fd:.06,vib:12,a:.012,sus:.6}:chip?{osc:[['sq',0,.4],['tri',0,.7]],f0:4200,vib:14,sus:.7}:{osc:[['saw',-11,.36],['saw',11,.36],['sq',0,.24]],f0:4200,f1:1700,fd:.22,vib:8,sus:.5};
      const BAND={
        kick(e){T(e.t,.95*e.v,funk?130:170,funk?52:47,.34,.05);H(drum,e.t,.3*e.v,.012,2,2500);},
        clap(e){for(const x of [0,.011])H(drum,e.t+x,.5*e.v,.02,1,1500,1.1);H(drum,e.t+.023,.6*e.v,.15,1,1500,1.1);H(wet,e.t,.2*e.v,.12,1,1800);},
        snare(e){T(e.t,.42*e.v,240,175,.13,.03);H(drum,e.t,.45*e.v,.17,2,chip?1200:1700);if(e.v>.5)H(wet,e.t,.1*e.v,.1,2,2000);},
        hat(e){H(drum,e.t,.34*e.v,.045,2,8200);},ohat(e){H(drum,e.t,.26*e.v,.16,2,7200);},
        crash(e){H(drum,e.t,.22*e.v,1.5,2,5000);H(wet,e.t,.1*e.v,.7,1,3500);},
        stick(e){T(e.t,.35*e.v,1900,1500,.05,.01);H(drum,e.t,.3*e.v,.03,1,3200,3);},
        cow(e){V(drum,'cow',e.t,79,.07,{osc:[['sq',0,.5],['sq',690,.5]],bp:1,f0:1500,q:2,sus:.2,dec:.04,r:.08},.16*e.v);},
        conga(e){T(e.t,.3*e.v,hz(e.n)*1.35,hz(e.n),.17,.02);},
        bass(e){V(duck,'bs',e.t,e.n,e.d,{osc:[['saw',-6,.5],['saw',6,.5]],f0:900,f1:260,fd:.16,q:2,sus:.75},.3*e.v);V(duck,'sub',e.t,e.n,e.d,{osc:[['sin',0,1]],sus:.9},.36*e.v);},
        slap(e){V(duck,'sl',e.t,e.n,e.d,{osc:[['saw',0,.6],['sq',-4,.4]],f0:3400,f1:420,fd:.09,q:3,sus:.55,dec:.09,r:.03},.42*e.v);V(duck,'sub',e.t,e.n,e.d,{osc:[['sin',0,1]],sus:.9},.32*e.v);H(duck,e.t,.16*e.v,.018,1,2600,1.5);},
        chipbass(e){V(duck,'cb',e.t,e.n,e.d,{osc:[['tri',0,1],['sq',0,.12]],sus:.85,r:.02},.5*e.v);},
        chord(e){for(const n of e.n){V(duck,'ch',e.t,n+12,e.d,{osc:[['saw',-14,.34],['saw',1,.34],['saw',13,.34]],f0:2600,f1:1500,a:.02,sus:.85,r:.15},.1*e.v,true);V(wet,'chw',e.t,n+12,e.d,{osc:[['saw',7,.5]],f0:2000,a:.03,r:.2},.03*e.v);}},
        stab(e){for(const n of e.n)V(duck,'st',e.t,n+(funk?0:12),e.d,{osc:chip?[['sq',0,.6],['sq',9,.4]]:[['saw',-9,.5],['saw',9,.5]],f0:funk?900:4200,f1:funk?3400:1100,fd:.07,sus:.6,r:.07},(chip?.075:.12)*e.v,true);},
        clav(e){for(const n of e.n)V(duck,'cl',e.t,n,e.d,{osc:[['sq',0,.7],['saw',5,.3]],bp:1,f0:2300,f1:900,fd:.07,q:1.4,sus:.35,dec:.05,r:.02},.13*e.v,true);},
        arp(e){V(duck,'ar',e.t,e.n,e.d,{osc:chip?[['sq',0,.7]]:[['tri',0,.7],['saw',6,.3]],f0:5200,f1:1400,fd:.1,sus:.35,dec:.05},.13*e.v,true);V(echo,'are',e.t,e.n,e.d,{osc:[['tri',0,1]],sus:.3},.05*e.v);},
        rim(e){T(e.t,.34*e.v,1250,820,.05,.01);H(drum,e.t,.34*e.v,.04,1,2400,2);},
        keys(e){for(const [i,n] of e.n.entries()){P(duck,'piano',e.t,n,e.d,.13*e.v,(i-1)*.25);P(wet,'piano',e.t,n,e.d,.035*e.v);}},
        upright(e){P(duck,'up',e.t,e.n,e.d,.5*e.v);V(duck,'sub',e.t,e.n,e.d,{osc:[['sin',0,1]],sus:.9},.16*e.v);H(duck,e.t,.05*e.v,.015,1,1500,1.5);},
        sub8(e){V(duck,'s8',e.t,e.n,e.d,{osc:[['sin',0,1],['tri',0,.3]],sus:.75,dec:.3,r:.12},.55*e.v);},
        strings(e){for(const n of e.n){V(duck,'str',e.t,n,e.d,{osc:[['saw',-9,.34],['saw',2,.33],['saw',11,.33]],f0:1700,a:.06,sus:.9,r:.2,vib:7},.06*e.v,true);V(wet,'str',e.t,n,e.d,{osc:[['saw',-9,.34],['saw',2,.33],['saw',11,.33]],f0:1700,a:.06,sus:.9,r:.2,vib:7},.03*e.v);}},
        oom(e){for(const n of e.n)V(duck,'om',e.t,n,e.d,{osc:[['sq',-7,.35],['saw',7,.45]],f0:1900,sus:.8,a:.008,r:.05},.085*e.v,true);},
        mari(e){P(duck,'mari',e.t,e.n,e.d,.2*e.v,.3);P(echo,'mari',e.t,e.n,e.d,.05*e.v);},
        bell(e){P(duck,'bell',e.t,e.n,e.d,.13*e.v,-.3);P(echo,'bell',e.t,e.n,e.d,.06*e.v);},
        pizz(e){P(duck,'pizz',e.t,e.n,e.d,.3*e.v);P(wet,'pizz',e.t,e.n,e.d,.07*e.v);},
        timp(e){P(drum,'timp',e.t,e.n,.7,.5*e.v);H(drum,e.t,.12*e.v,.05,0,600);P(wet,'timp',e.t,e.n,.7,.09*e.v);},
        lead(e){
          const v=e.v||1,X=(k,g,dn=0,d=e.d)=>{P(lead,k,e.t,e.n+dn,d,g*v);P(wet,k,e.t,e.n+dn,d,g*v*.22);P(echo,k,e.t,e.n+dn,d,g*v*.13);};
          if(e.tim==='piano'){X('piano',.18,0,e.d+.15);return X('piano',.06,12,e.d+.1);}
          if(e.tim==='marimba'){X('mari',.34);X('piano',.08,0);return X('bell',.04,12);}
          if(e.tim==='bell'){X('bell',.2,12,e.d+.3);return X('piano',.14,0,e.d+.1);}
          if(e.tim==='reed'){X('piano',.13,0);X('mari',.1,12);V(lead,'rd',e.t,e.n,e.d*.9,{osc:[['sq',-6,.32],['saw',6,.36],['tri',1200,.3]],f0:3000,sus:.75,a:.01,vib:10},.3*v,true);return;}
          if(e.tim==='pizz'){X('pizz',e.e>1?.25:.42);if(e.e>0)X('mari',.12,12);if(e.e>1)V(lead,'br',e.t,e.n-12,e.d*.92,{osc:[['saw',-8,.5],['saw',8,.5]],f0:900,f1:2600,fd:.07,sus:.75,a:.015},.5*v,true);return;}
          if(e.tim==='funk')X('ep',.2);if(e.tim==='saw')X('piano',.17);if(e.tim==='chip')X('bell',.1,12);
          V(lead,'ld',e.t,e.n,e.d,LEAD,(chip?.68:funk?.42:.34)*v,true);V(echo,'lde',e.t,e.n,e.d*.8,{osc:[['tri',0,.7]]},.06);},
        pad(e){for(const n of e.n)V(wet,'pd',e.t,n,e.d,{osc:[['tri',-5,.5],['tri',5,.5]],a:.25,f0:1500,sus:.9,r:.6},.09*e.v);for(const n of e.n)V(duck,'pd2',e.t,n,e.d,{osc:[['tri',-5,.5],['tri',5,.5]],a:.25,f0:1200,sus:.9,r:.6},.07*e.v,true);},
        soft(e){V(duck,'sf',e.t,e.n,e.d,{osc:[['tri',0,1]],f0:700,sus:.6,r:.1},.3*e.v);},
        pluck(e){const o={osc:[['sin',0,.8],['tri',0,.2]],sus:.05,dec:.16,r:.1};V(lead,'pk',e.t,e.n,e.d,o,.12*e.v);V(echo,'pk',e.t,e.n,e.d,o,.07*e.v);},
      };
      for(const e of ev)if(BAND[e.i])BAND[e.i](e);
      // the kick pushes bass and chords down for a moment: the "pumping" that makes you nod
      if(pump){const w=Math.round(Math.min(.24,s16*2)*sr),lo=funk||soft?.6:still?.85:.35;for(const e of ev)if(e.i==='kick'){const s=Math.round(e.t*sr);for(let i=0;i<w&&s+i<N;i++){const k=lo+(1-lo)*i/w;duck[0][s+i]*=k;duck[1][s+i]*=k;}}}
      const out=[0,1].map(c=>{const o=new Float32Array(N);for(let i=0;i<N;i++)o[i]=drum[c][i]*(soft?1.05:style==='epic'||style==='trap'?.9:.72)+duck[c][i]*(funk?1.35:style==='edm'||style==='epic'?1:.62)+lead[c][i]*(chip?1.35:1.75);return o;});
      // echo: every three sixteenths, right, left, right
      const D=Math.round(s16*3*sr);let g=1;for(let k=1;k<4;k++){g*=.62;const [a,b]=k%2?[.3,.95]:[.95,.3];for(let i=D*k;i<N;i++){const x=echo[i-D*k]*g;out[0][i]+=x*a;out[1][i]+=x*b;}}
      // room: four echoing walls and two smoothing steps per ear
      for(let i=0;i<N;i++)wet[i]+=echo[i]*.7;
      [0,1].forEach(c=>{
        const sum=new Float32Array(N);for(const m of [1557,1617,1491,1422]){const L=Math.round((m+c*23)*sr/44100),b=new Float32Array(L);let p=0,lp=0;for(let i=0;i<N;i++){const y=b[p];lp=y*.72+lp*.28;b[p]=wet[i]+lp*.78;if(++p>=L)p=0;sum[i]+=y;}}
        for(const m of [225,556]){const L=Math.round((m+c*23)*sr/44100),b=new Float32Array(L);let p=0;for(let i=0;i<N;i++){const y=b[p],x=sum[i];b[p]=x+y*.5;sum[i]=y-x;if(++p>=L)p=0;}}
        for(let i=0;i<N;i++)out[c][i]+=sum[i]*.2;
      });
      // every song equally loud, then the highest peaks are rounded off instead of cut
      let e=0;for(let i=0;i<N;i+=7)e+=out[0][i]*out[0][i]+out[1][i]*out[1][i];
      const gain=still0?2.3:Math.min(4,(pump?.24:.055)/(Math.sqrt(e/(2*N/7))||1));
      for(const o of out)for(let i=0;i<N;i++){const x=o[i]*gain,a=Math.abs(x);o[i]=a<.6?x:Math.sign(x)*(.6+.36*Math.tanh((a-.6)/.36));}
      return out;
    };
  }
  /* base and top for one segment, or the calm loop whose end rings into its beginning */
  function job(d,P){
    if(d.loop){const [L,R]=P(d.ev,d.len+1.5,'calm',d.s16,false),n=Math.round(d.len*d.sr);return [L,R].map(a=>{const o=a.slice(0,n);for(let i=n;i<a.length;i++)o[i-n]+=a[i];return o;});}
    return [...P(d.ev.filter(e=>!e.top),d.len,d.style,d.s16,true),...P(d.ev.filter(e=>e.top),d.len,d.style,d.s16,false)];
  }
  if(typeof module!=='undefined')module.exports={painter,job};
  else if(typeof document==='undefined'){let P=null,sr=0;root.onmessage=e=>{const d=e.data;if(!P||sr!==d.sr){sr=d.sr;P=painter(sr);}let r;try{r=job(d,P);}catch(x){return root.postMessage({id:d.id,error:String(x)});}root.postMessage({id:d.id,r},r.map(a=>a.buffer));};}
})(typeof self!=='undefined'?self:globalThis);
