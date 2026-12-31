/* 节拍打蟑螂 ROACH BEAT: listens to a recording (real piano, violin, or the player's own MP3) and writes down
   where its notes start and where its beats are. Runs in a Worker on the phone, and in Node for the tests.
   Always works on the sound as this phone decoded it: phones cut the silence before an MP3 differently. */
(function(root){
  'use strict';
  const N=1024;
  function fft(re,im){   // in place, length N
    for(let i=1,j=0;i<N;i++){let b=N>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
    for(let l=2;l<=N;l<<=1){const h=l>>1,st=N/l;for(let k=0;k<h;k++){const c=COS[k*st],s=SIN[k*st];for(let i=k;i<N;i+=l){const j=i+h,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y;}}}
  }
  const COS=new Float32Array(N/2),SIN=new Float32Array(N/2),WIN=new Float32Array(N);
  for(let i=0;i<N/2;i++){COS[i]=Math.cos(2*Math.PI*i/N);SIN[i]=-Math.sin(2*Math.PI*i/N);}
  for(let i=0;i<N;i++)WIN[i]=0.5-0.5*Math.cos(2*Math.PI*i/N);

  /* how much new sound appears in every 10 ms, and how high it is */
  function flux(x,sr){
    const hop=Math.round(sr/100),F=Math.max(1,Math.floor(x.length/hop)),B=48,odf=new Float32Array(F),pit=new Float32Array(F),low=new Float32Array(F),lvl=new Float32Array(F);
    const lo=55,hi=Math.min(9000,sr*0.45),edge=Array.from({length:B+1},(_,b)=>lo*Math.pow(hi/lo,b/B)*N/sr);
    let peak=0;for(let i=0;i<x.length;i+=5)peak=Math.max(peak,Math.abs(x[i]));const g=peak?1/peak:1;
    const re=new Float32Array(N),im=new Float32Array(N);let p1=new Float32Array(B),p2=new Float32Array(B);
    for(let f=0;f<F;f++){
      const c=f*hop-N/2;let e=0;for(let i=0;i<N;i++){const v=(x[c+i]||0)*g;re[i]=v*WIN[i];im[i]=0;e+=v*v;}lvl[f]=Math.sqrt(e/N);fft(re,im);
      const now=new Float32Array(B);let sum=0,pw=0,l=0;
      for(let b=0;b<B;b++){let a=0;const i0=Math.max(1,Math.floor(edge[b])),i1=Math.max(i0+1,Math.floor(edge[b+1]));for(let i=i0;i<i1&&i<N/2;i++)a=Math.max(a,re[i]*re[i]+im[i]*im[i]);
        now[b]=Math.log1p(60*Math.sqrt(a)/N*4);const old=Math.max(p2[b],p2[b-1]||0,p2[b+1]||0)/* neighbours too: a violin's vibrato is not a new note */,d=now[b]-old;if(d>0){sum+=d;if(b>14&&b<42)pw+=d*b,l+=d;if(b<10)low[f]+=d;}}
      odf[f]=sum;pit[f]=l?pw/l:0;p2=p1;p1=now;
    }
    return {hop,F,odf,pit,low,lvl};
  }
  const smooth=(a,r)=>{const o=new Float32Array(a.length);let s=0;for(let i=-r;i<a.length;i++){if(i+r<a.length)s+=a[i+r];if(i-r-1>=0)s-=a[i-r-1];if(i>=0)o[i]=s/(Math.min(a.length-1,i+r)-Math.max(0,i-r)+1);}return o;};

  /* the speed may change along the way: the best period for every second, without jumps */
  function tempo(o,bpm){
    const lags=[];for(let b=bpm?bpm*0.9:66;b<=(bpm?bpm*1.1:190);b*=1.02)lags.push(6000/b);
    const step=100,half=400,T=Math.max(1,Math.ceil(o.length/step)),S=[];
    const at=(a,i)=>{const j=Math.floor(i),q=i-j;return (a[j]||0)*(1-q)+(a[j+1]||0)*q;};
    for(let t=0;t<T;t++){
      const a=Math.max(0,t*step-half),b=Math.min(o.length,t*step+half),row=lags.map(L=>{let s=0;for(const [m,w] of [[1,1],[2,0.6],[4,0.5],[0.5,0.25]]){let c=0,n=0;for(let i=a;i<b-L*m;i+=1){c+=o[i]*at(o,i+L*m);n++;}if(n>60)s+=w*c/n;}
        return s*Math.exp(-0.5*Math.pow(Math.log2(6000/L/118)/0.85,2));});
      const m=Math.max(...row)||1;S.push(row.map(v=>v/m));
    }
    let best=S[0].slice();const back=[];
    for(let t=1;t<T;t++){const nx=[],bk=[];for(let i=0;i<lags.length;i++){let v=-1e9,j0=i;for(let j=0;j<lags.length;j++){const c=best[j]-0.09*Math.abs(i-j)*(Math.abs(i-j)>8?1.5:1);if(c>v){v=c;j0=j;}}nx.push(v+S[t][i]);bk.push(j0);}best=nx;back.push(bk);}
    let i=best.indexOf(Math.max(...best));const path=[i];for(let t=back.length-1;t>=0;t--)path.unshift(i=back[t][i]);
    return f=>lags[path[Math.min(T-1,Math.round(f/step))]];
  }
  /* beats: the path that hits the most new notes while keeping the speed */
  function track(o,per){
    const F=o.length,score=new Float32Array(F),from=new Int32Array(F).fill(-1);
    for(let f=0;f<F;f++){const P=per(f);let b=0,j=-1;for(let k=Math.max(0,Math.floor(f-P*1.6));k<=f-P*0.6;k++){const d=Math.log((f-k)/P),v=score[k]-55*d*d;if(v>b){b=v;j=k;}}score[f]=o[f]+b;from[f]=j;}
    let e=F-1;for(let f=Math.max(0,F-Math.round(per(F-1)*1.5));f<F;f++)if(score[f]>score[e])e=f;
    const out=[];for(let f=e;f>=0;f=from[f])out.unshift(f);return out;
  }
  /* x: mono sound · tap: {bpm, times} when the player tapped along → {beats, notes:[{t,v,p}], bpm, level, dur} (seconds) */
  function analyse(x,sr,tap){
    const {hop,F,odf,pit,low,lvl}=flux(x,sr),k=hop/sr,mean=smooth(odf,60),near=smooth(odf,1),o=new Float32Array(F);
    for(let i=0;i<F;i++)o[i]=Math.max(0,near[i]-mean[i]*0.9)/(mean[i]+1.2);
    // notes: hills that stand out from what is around them
    const notes=[];
    for(let i=2;i<F-2;i++){const v=near[i];if(v<mean[i]*1.35+0.35||lvl[Math.min(F-1,i+3)]<0.006)continue;let top=true;for(let j=-4;j<=4&&top;j++)if(near[i+j]>v||j<0&&near[i+j]===v)top=false;if(!top)continue;
      const a=near[i-1],b=near[i+1],q=(a-b)/(2*(a-2*v+b)||1);notes.push({t:Math.max(0,(i+Math.max(-.5,Math.min(.5,q)))*k-0.006)/* a hill is found 6 ms late */,v:v/(mean[i]+1),p:pit[i]});}
    let per=tempo(o,tap&&tap.bpm),beats=track(o,per);
    if(tap&&tap.times&&beats.length>4){   // tapped between the beats we found: move by half a beat
      let on=0,off=0;for(const t of tap.times){let i=beats.findIndex(b=>b*k>t);if(i<1)continue;const f=(t/k-beats[i-1])/(beats[i]-beats[i-1]);Math.abs(f-0.5)<0.25?off++:on++;}
      if(off>on*1.5)beats=beats.slice(1).map((b,i)=>(b+beats[i])/2);
    }
    // the ear takes a beat's place from the note played there
    let j=0;const bt=beats.map(b=>{const t=b*k,r=per(b)*k*0.12;while(j<notes.length&&notes[j].t<t-r)j++;let best=t,d=r;for(let q=j;q<notes.length&&notes[q].t<=t+r;q++)if(Math.abs(notes[q].t-t)<d){d=Math.abs(notes[q].t-t);best=notes[q].t;}return best;}).filter((t,i,a)=>!i||t-a[i-1]>0.2);
    // which beat of four is the heavy one
    const w=[0,0,0,0];beats.forEach((b,i)=>{let m=0;for(let q=-2;q<=3;q++)m=Math.max(m,(low[b+q]||0)*2+(near[b+q]||0)*0.5);w[i%4]+=m;});const ph=w.indexOf(Math.max(...w));
    const gaps=bt.slice(1).map((t,i)=>t-bt[i]).sort((a,b)=>a-b),mid=gaps[gaps.length>>1]||0.5;
    let e=0;for(let i=0;i<x.length;i+=7)e+=x[i]*x[i];
    return {beats:bt.slice(ph),notes,bpm:Math.round(60/mid),level:Math.sqrt(e/(x.length/7||1)),dur:x.length/sr};
  }
  root.RoachBeat={analyse};
  if(typeof module!=='undefined')module.exports=root.RoachBeat;
  else if(typeof document==='undefined')root.onmessage=e=>{try{root.postMessage({r:analyse(e.data.x,e.data.sr,e.data.tap)});}catch(x){root.postMessage({error:String(x)});}};
})(typeof self!=='undefined'?self:globalThis);
