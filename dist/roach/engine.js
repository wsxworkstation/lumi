/* 节拍打蟑螂 ROACH BEAT: the rules, without screen or sound (also runs in Node for the tests).
   A game = short pieces of one song ("segments"), a question break after each, then the king.
   build() writes the music of one segment as a list of events AND the bugs from the same list, so a bug always lands
   exactly on something you hear. Run judges the taps. Times are seconds from the start of the segment's sound. */
(function(root){
  'use strict';
  const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const midi=s=>STEP[s[0]]+(s[1]==='#'?1:0)+12*(+s.slice(-1)+1);
  /* "E5.3 r.1" = E5 for 3 sixteenths, rest for 1; one string per bar */
  const bar=str=>{let at=0;const out=[];for(const tok of str.split(' ')){const [n,l]=tok.split('.');if(n!=='r')out.push({s:at,n:midi(n),l:+l});at+=+l;}out.len=at;return out;};
  const CH={Am:[57,60,64],F:[53,57,60],C:[48,52,55],G:[55,59,62],E:[52,56,59],Em:[52,55,59,62],A7:[57,61,64,67],Cm7:[48,52,55,59],D:[50,54,57],B7:[47,51,54,57],Am7:[57,60,64,67],Bm7:[47,50,54,57],
    Dm:[50,53,57],Bm:[47,50,54],'F#m':[54,57,61],Ap:[45,52,57],Ep:[52,59,64],Bb:[46,50,53],Cc:[48,52,55],A:[45,49,52],Gm:[55,58,62],Fc:[53,57,60]};

  /* The first six are old, free melodies everybody knows (their composers died long ago), in new clothes; the last three are ours.
     ld: what plays the tune · hook: the part you hear when you choose the song */
  const SONGS=[
    {id:'canon',name:'卡农',en:'Canon in D',tag:'钢琴 · 轻松',bpm:[128,140],swing:0,style:'lofi',ld:'piano',hook:'B',
      A:{ch:'D A Bm F#m G D G A',m:['F#5.8 D5.4 F#5.4','E5.8 C#5.4 E5.4','D5.8 B4.4 D5.4','C#5.8 A4.4 C#5.4','B4.8 G4.4 B4.4','A4.8 F#4.4 A4.4','B4.8 G4.4 B4.4','C#5.8 E5.4 A5.4']},
      B:{ch:'D A Bm F#m G D G A',m:['A5.4 F#5.2 G5.2 A5.4 F#5.2 G5.2','A5.2 A4.2 B4.2 C#5.2 D5.2 E5.2 F#5.2 G5.2','F#5.4 D5.2 E5.2 F#5.4 F#4.2 G4.2','A4.2 B4.2 A4.2 G4.2 A4.2 F#4.2 G4.2 A4.2','G4.4 B4.2 A4.2 G4.4 F#4.2 E4.2','F#4.2 E4.2 D4.2 E4.2 F#4.2 G4.2 A4.2 B4.2','G4.4 B4.2 A4.2 B4.4 C#5.2 D5.2','A4.2 B4.2 C#5.2 D5.2 E5.2 F#5.2 G5.2 A5.2']}},
    {id:'ode',name:'欢乐颂',en:'Ode to Joy',tag:'马林巴 · 新手',bpm:[108,122],swing:0,style:'trop',ld:'marimba',hook:'A',
      A:{ch:'C G C G C G C C',m:['E5.4 E5.4 F5.4 G5.4','G5.4 F5.4 E5.4 D5.4','C5.4 C5.4 D5.4 E5.4','E5.6 D5.2 D5.8','E5.4 E5.4 F5.4 G5.4','G5.4 F5.4 E5.4 D5.4','C5.4 C5.4 D5.4 E5.4','D5.6 C5.2 C5.8']},
      B:{ch:'G C G G C G C C',m:['D5.4 D5.4 E5.4 C5.4','D5.4 E5.2 F5.2 E5.4 C5.4','D5.4 E5.2 F5.2 E5.4 D5.4','C5.4 D5.4 G4.8','E5.4 E5.4 F5.4 G5.4','G5.4 F5.4 E5.4 D5.4','C5.4 C5.4 D5.4 E5.4','D5.6 C5.2 C5.8']}},
    {id:'elise',name:'致爱丽丝',en:'Für Elise',tag:'音乐盒 · 重低音',bpm:[126,140],swing:0,style:'trap',ld:'bell',hook:'A',
      A:{ch:'Am Am E Am Am Am E Am',m:['E5.2 D#5.2 E5.2 D#5.2 E5.2 B4.2 D5.2 C5.2','A4.6 C4.2 E4.4 A4.4','B4.6 E4.2 G#4.4 B4.4','C5.8 E4.4 r.4','E5.2 D#5.2 E5.2 D#5.2 E5.2 B4.2 D5.2 C5.2','A4.6 C4.2 E4.4 A4.4','B4.6 E4.2 C5.4 B4.4','A4.12 r.4']},
      B:{ch:'C G Am E Am Am E Am',m:['E5.6 G4.2 F5.4 E5.4','D5.6 F4.2 E5.4 D5.4','C5.6 E4.2 D5.4 C5.4','B4.8 E4.4 E5.4','E5.2 D#5.2 E5.2 D#5.2 E5.2 B4.2 D5.2 C5.2','A4.6 C4.2 E4.4 A4.4','B4.6 E4.2 C5.4 B4.4','A4.12 r.4']}},
    {id:'turca',name:'土耳其进行曲',en:'Turkish March',tag:'钢琴舞曲',bpm:[132,148],swing:0,style:'edm',ld:'piano',hook:'A',
      A:{ch:'Am Am Am Am Am Em Em Em',m:['B4.2 A4.2 G#4.2 A4.2 C5.4 r.4','D5.2 C5.2 B4.2 C5.2 E5.4 r.4','F5.2 E5.2 D#5.2 E5.2 B5.2 A5.2 G#5.2 A5.2','B5.2 A5.2 G#5.2 A5.2 C6.8','A5.4 C6.4 B5.4 A5.4','G5.4 A5.4 B5.4 A5.4','G5.4 A5.4 B5.4 A5.4','G5.4 F#5.4 E5.8']},
      B:{ch:'C G C G Am E Am E',m:['E5.4 F5.4 G5.4 G5.4','A5.2 G5.2 F5.2 E5.2 D5.8','E5.4 F5.4 G5.4 G5.4','A5.2 G5.2 F5.2 E5.2 D5.8','C5.4 D5.4 E5.4 E5.4','F5.2 E5.2 D5.2 C5.2 B4.8','C5.4 D5.4 E5.4 E5.4','F5.2 E5.2 D5.2 C5.2 B4.8']}},
    {id:'cancan',name:'康康舞',en:'Can-Can',tag:'超级热闹',bpm:[136,156],swing:0,style:'polka',ld:'reed',hook:'A',
      A:{ch:'C C G C C C G C',m:['C5.8 D5.2 F5.2 E5.2 D5.2','G5.4 G5.4 G5.2 A5.2 E5.2 F5.2','D5.4 D5.4 D5.2 F5.2 E5.2 D5.2','C5.2 C6.2 B5.2 A5.2 G5.2 F5.2 E5.2 D5.2','C5.8 D5.2 F5.2 E5.2 D5.2','G5.4 G5.4 G5.2 A5.2 E5.2 F5.2','D5.4 D5.4 D5.2 F5.2 E5.2 D5.2','C5.2 G5.2 D5.2 E5.2 C5.8']},
      B:{ch:'C F G C C F G C',m:['E5.2 E5.2 E5.2 E5.2 E5.4 G5.4','F5.2 F5.2 F5.2 F5.2 F5.4 A5.4','G5.2 F5.2 E5.2 D5.2 G5.4 B4.4','C5.2 E5.2 G5.2 C6.2 G5.8','E5.2 E5.2 E5.2 E5.2 E5.4 G5.4','F5.2 F5.2 F5.2 F5.2 F5.4 A5.4','D5.2 E5.2 F5.2 G5.2 A5.2 B5.2 C6.2 D6.2','C6.4 G5.4 C6.8']}},
    {id:'king',name:'山魔王的宫殿',en:'Mountain King',tag:'慢慢 → 超快',bpm:[104,164],swing:0,style:'epic',ld:'pizz',hook:'A',
      A:{ch:'Ap Ap Ap C Ap Ap Ap C',m:['A4.2 B4.2 C5.2 D5.2 E5.2 C5.2 E5.4','D#5.2 B4.2 D#5.4 D5.2 A#4.2 D5.4','A4.2 B4.2 C5.2 D5.2 E5.2 C5.2 E5.2 A5.2','G5.2 E5.2 C5.2 E5.2 G5.8','A4.2 B4.2 C5.2 D5.2 E5.2 C5.2 E5.4','D#5.2 B4.2 D#5.4 D5.2 A#4.2 D5.4','A4.2 B4.2 C5.2 D5.2 E5.2 C5.2 E5.2 A5.2','G5.2 E5.2 C5.2 E5.2 G5.8']},
      B:{ch:'Ep Ep Ep E Ap Ap Ap C',m:['E5.2 F#5.2 G#5.2 A5.2 B5.2 G#5.2 B5.4','C6.2 G#5.2 C6.4 B5.2 G#5.2 B5.4','E5.2 F#5.2 G#5.2 A5.2 B5.2 G#5.2 B5.4','C6.2 G#5.2 C6.4 B5.8','A5.2 B5.2 C6.2 D6.2 E6.2 C6.2 E6.4','D#6.2 B5.2 D#6.4 D6.2 A#5.2 D6.4','A5.2 B5.2 C6.2 D6.2 E6.2 C6.2 E6.2 A6.2','G6.2 E6.2 C6.2 E6.2 G6.8']}},
    {id:'rave',name:'厨房大扫荡',en:'Kitchen Rave',tag:'电子舞曲',bpm:[126,130],swing:0,style:'edm',ld:'saw',hook:'B',
      A:{ch:'Am F C G Am F C G',m:['E5.4 D5.2 C5.2 A4.4 r.4','C5.4 D5.2 C5.2 A4.4 r.4','G4.4 C5.2 D5.2 E5.8','D5.4 C5.2 B4.2 G4.4 r.4','E5.4 E5.2 D5.2 C5.4 A4.4','C5.4 C5.2 D5.2 F5.4 E5.4','E5.4 D5.2 C5.2 G5.8','G5.2 F5.2 E5.2 D5.2 B4.4 r.4']},
      B:{ch:'Am F C G Am F C G',m:['A4.3 C5.3 E5.2 E5.3 D5.3 C5.2','C5.3 A4.3 C5.2 D5.6 C5.2','E5.3 E5.3 G5.2 E5.3 D5.3 C5.2','D5.3 B4.3 D5.2 G5.8','A5.3 G5.3 E5.2 E5.3 D5.3 C5.2','C5.3 D5.3 E5.2 F5.4 E5.4','E5.3 D5.3 C5.2 G5.3 E5.3 D5.2','D5.2 D5.2 E5.2 D5.2 B4.8']},
      C:{ch:'F G Am C F G Am E',m:['A4.2 C5.2 F5.2 A5.2 G5.4 F5.4','G5.2 D5.2 B4.2 D5.2 G5.8','E5.2 C5.2 A4.2 C5.2 E5.4 C5.4','E5.2 G5.2 E5.2 C5.2 D5.8','A4.2 C5.2 F5.2 A5.2 G5.4 F5.4','B5.4 A5.2 G5.2 D5.8','C6.3 B5.3 A5.2 E5.8','E5.2 G#5.2 B5.2 G#5.2 E5.8']}},
    {id:'funk',name:'蟑螂放克',en:'Roach Funk',tag:'搞怪放克',bpm:[104,110],swing:0.24,style:'funk',ld:'funk',hook:'B',
      A:{ch:'Em A7 Em A7 Em A7 Em A7',m:['E5.2 r.1 E5.1 G5.2 E5.2 D5.2 E5.2 r.4','C#5.2 r.1 C#5.1 E5.2 C#5.2 B4.2 A4.2 r.4','E5.2 r.1 E5.1 G5.2 A5.2 B5.2 A5.2 G5.4','E5.2 G5.2 E5.2 C#5.2 E5.8','B5.2 r.1 B5.1 A5.2 G5.2 E5.2 G5.2 r.4','A5.2 r.1 A5.1 G5.2 E5.2 C#5.2 E5.2 r.4','E5.2 G5.2 A5.2 A#5.2 B5.4 A5.2 G5.2','E5.4 D5.2 B4.2 E5.8']},
      B:{ch:'Cm7 D Em Em Cm7 D G B7',m:['G5.4 E5.2 G5.4 E5.2 G5.2 A5.2','F#5.4 D5.2 F#5.4 D5.2 F#5.2 G5.2','E5.2 G5.2 B5.4 A5.2 G5.2 E5.4','E5.2 D5.2 B4.2 D5.2 E5.8','G5.4 E5.2 G5.4 E5.2 G5.2 A5.2','F#5.4 D5.2 F#5.4 A5.2 G5.2 F#5.2','B5.2 A5.2 G5.2 D5.2 G5.4 B5.4','A5.2 F#5.2 D#5.2 F#5.2 B5.8']},
      C:{ch:'Am7 Bm7 Cm7 D Am7 Bm7 Em Em',m:['A4.2 C5.2 r.2 E5.2 r.2 D5.2 C5.4','B4.2 D5.2 r.2 F#5.2 r.2 E5.2 D5.4','C5.2 E5.2 r.2 G5.2 r.2 F#5.2 E5.4','D5.2 F#5.2 A5.4 F#5.8','A4.2 C5.2 r.2 E5.2 r.2 D5.2 C5.4','B4.2 D5.2 r.2 F#5.2 r.2 E5.2 D5.4','G5.2 r.1 G5.1 E5.2 D5.2 B4.2 D5.2 E5.4','E5.2 G5.2 B5.2 D6.2 E6.8']}},
    {id:'arcade',name:'街机狂奔',en:'Arcade Rush',tag:'8-bit 越来越快',bpm:[134,160],swing:0,style:'chip',ld:'chip',hook:'B',
      A:{ch:'Dm Bb Cc A Dm Bb Cc A',m:['D5.2 F5.2 A5.2 F5.2 D5.2 F5.2 A5.4','D5.2 F5.2 A#5.2 F5.2 D5.2 F5.2 A#5.4','E5.2 G5.2 C6.2 G5.2 E5.2 G5.2 C6.4','C#5.2 E5.2 A5.2 E5.2 C#5.4 A5.4','D6.4 A5.2 F5.2 A5.4 D5.4','A#5.4 F5.2 D5.2 F5.4 A#4.4','C6.2 A#5.2 A5.2 G5.2 E5.4 G5.4','A5.8 C#6.4 E6.4']},
      B:{ch:'Bb Cc Dm Dm Bb Cc Fc A',m:['D6.3 C6.3 A#5.2 F5.4 A#5.4','C6.3 A#5.3 G5.2 E5.4 G5.4','A5.3 G5.3 F5.2 D5.4 F5.4','A5.2 A5.2 G5.2 F5.2 A5.8','D6.3 C6.3 A#5.2 F5.4 A#5.4','C6.3 D6.3 E6.2 G5.4 C6.4','F6.4 E6.2 C6.2 A5.4 C6.4','C#6.2 E6.2 C#6.2 A5.2 E5.8']},
      C:{ch:'Gm Dm A Dm Gm Dm A A',m:['A#5.4 G5.4 D5.4 G5.4','A5.4 F5.4 D5.4 F5.4','E5.2 F5.2 G5.2 A5.2 C#5.4 E5.4','F5.2 E5.2 D5.4 A4.8','A#5.2 A5.2 G5.2 A5.2 A#5.4 D6.4','A5.2 G5.2 F5.2 G5.2 A5.4 D6.4','C#6.4 A5.2 E5.2 G5.4 E5.4','A5.2 B5.2 C#6.2 D6.2 E6.8']}},
  ];
  const DIFF=[   // gap: shortest time between two bugs · fall: seconds on screen · win: timing window
    {id:'easy',name:'简单',en:'Easy',gap:0.42,fall:1.9,win:1.25,mash:3,king:8,lady:0.35,dbl:0},
    {id:'normal',name:'普通',en:'Normal',gap:0.25,fall:1.55,win:1,mash:4,king:12,lady:0.6,dbl:1},
    {id:'hard',name:'困难',en:'Hard',gap:0.16,fall:1.25,win:0.9,mash:5,king:17,lady:0.8,dbl:2},
  ];
  const LANES=3;
  /* bugs with a trick of their own; one new kind joins with every segment */
  const TRICKS=['skate','hop','ninja','dizzy','fly','lid','gold'];
  const KINGS=['蟑螂王','蟑螂女王','DJ 蟑螂王'];
  const C={PERFECT:0.055,GOOD:0.1,OK:0.15,HP:10,HEAL:20,MAXSEG:8,SLIPPER:8,SPRAY:2.4,ITEMS:['slipper','spray','cake']};
  const mult=c=>c>=60?4:c>=30?3:c>=10?2:1;

  /* which part of the song segment i of n is; energy = how many instruments play */
  const plan=(i,n)=>i>=n?{parts:['C','B'],energy:3,king:true}:{parts:['ABABCB'[i%6]==='A'?'A':'ABABCB'[i%6]],energy:Math.min(3,Math.round(i/Math.max(1,n-1)*2+('ABABCB'[i%6]==='B'?1:0))),king:false};

  /* A recording (song.map, written by beat.js): which bars this segment plays, and its notes laid on the same grid of
     sixteenths the written songs use. at(k) gives the moment the musician really played, so the bugs follow a human hand. */
  function piece(map,seg,n){
    const B=map.beats,king=seg>=n,bar=4*60/map.bpm;
    let bars=Math.max(4,Math.min(12,Math.round(15/bar/2)*2))*(king?2:1);bars=Math.min(bars,Math.floor((B.length-1)/4));
    if(bars<4)throw Error('SHORT');
    const last=B.length-1-bars*4,dense=b=>map.notes.reduce((s,x)=>s+(x.t>=B[b]&&x.t<B[b+bars*4]?x.v:0),0);
    // in the order of the song; near its place the liveliest bars win
    const want=king?last:last*seg/Math.max(1,n),room=king?last*0.5:last/Math.max(1,n)*0.25;let b0=0,top=-1;
    for(let b=0;b<=last;b+=4)if(Math.abs(b-want)<=room+4){const d=dense(b);if(d>top){top=d;b0=b;}}
    const t0=B[b0],total=bars*16,snap=[],got=[];let s16=(B[b0+4]-t0)/16;while(s16>0.15)s16/=2;
    const grid=k=>{const i=Math.max(0,Math.min(bars*4-1,Math.floor(k/4)))+b0;return B[i]+(B[i+1]-B[i])*(k/4-(i-b0))-t0;};
    let i=0;for(const x of map.notes){const t=x.t-t0;if(t<-0.05)continue;if(t>=grid(total)-0.05)break;while(i<total-1&&Math.abs(grid(i+1)-t)<=Math.abs(grid(i)-t))i++;if(!got[i]||x.v>got[i].v){got[i]=x;snap[i]=t;}}
    const list=got.map((x,s)=>x&&{s,x}).filter(Boolean),rank=k=>{const a=list.map(o=>o.x[k]).sort((p,q)=>p-q);return v=>a.indexOf(v)/Math.max(1,a.length-1);},rv=rank('v'),rp=rank('p');
    const mel=list.map(({s,x},j)=>({s,l:(list[j+1]?.s??total)-s,n:rp(x.p),v:rv(x.v)}));
    return {bars,s16,t0,mel,snap,at:k=>snap[k]??grid(k),beats:B.slice(b0,b0+bars*4+1).map(t=>t-t0)};
  }

  /* segment seg of n (seg===n: the king). calm: 0, or how often this segment was already lost (fewer bugs each time). */
  function build(songId,seg,n,diff,seed=1,calm=0){
    const song=songId.map?songId:SONGS.find(s=>s.id===songId)||SONGS[0],rec=song.map?piece(song.map,seg,n):null,D=DIFF[diff],pl=plan(seg,n),r=rng(seed*7919+seg*131+calm);
    const p=n?Math.min(1,seg/n):1,bpm=rec?song.map.bpm:Math.round(song.bpm[0]+(song.bpm[1]-song.bpm[0])*p),s16=rec?rec.s16:15/bpm,up=pl.king?2:0;
    const lead=32*s16,at=k=>lead+(rec?rec.at(k):(k+(k%2?song.swing:0))*s16);   // two bars of count-in first; swing: the odd sixteenths come late
    const ev=[],mel=[],add=(i,k,o={})=>{if(!rec)ev.push({i,t:at(k),...o});};
    for(let b=0;b<8;b++)ev.push({i:'stick',t:b*4*s16,v:b%2?0.45:1});   // 3 · 2 · 1 · go, two beats each
    let bars=0;
    if(rec){mel.push(...rec.mel);bars=rec.bars;}
    else for(const part of pl.parts){
      const P=song[part]||song.A,ch=P.ch.split(' ');
      P.m.forEach((str,b)=>{const k0=bars*16;for(const x of bar(str)){mel.push({s:k0+x.s,l:x.l,n:x.n+up});}
        band(song,add,k0,CH[ch[b]].map(x=>x+up),pl.energy,b,s16);bars++;});
    }
    if(!rec)for(const m of mel)add('lead',m.s,{n:m.n,tim:song.ld,e:pl.energy,d:m.l*s16*0.92,v:m.s%4?0.85:1});
    const total=bars*16,ch0=rec?null:CH[(song[pl.parts.at(-1)]||song.A).ch.split(' ')[0]].map(x=>x+up);
    for(let k=0;k<4;k++)add('snare',total-4+k,{v:0.35+k*0.15});
    if(!rec)ev.push({i:'crash',t:at(0),v:0.7},{i:'crash',t:at(total),v:1},{i:'kick',t:at(total),v:1},{i:'chord',t:at(total),n:ch0,d:s16*10,v:1.1},{i:'bass',t:at(total),n:ch0[0]-12,d:s16*8,v:1});
    ev.sort((a,b)=>a.t-b.t);
    const order=TRICKS.slice(),ro=rng(seed*31+7);for(let i=order.length-1;i>0;i--){const j=Math.floor(ro()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    const tricks=pl.king?order.slice(0,4):order.slice(Math.max(0,seg-2),seg+2),fresh=pl.king?'':order[seg+1]||'';
    const chart={rec:rec&&{from:rec.t0,to:at(total)-lead},beats:rec?.beats.map(t=>t+lead),fresh,song:song.id,style:song.style,bpm,s16,lead,bars,energy:pl.energy,king:pl.king,ev,fall:D.fall,win:D.win,end:at(total)+1.1,notes:bugs()};
    if(!chart.notes.some(n=>n.k===fresh))chart.fresh='';   // never announce what does not come
    return chart;

    function bugs(){
      const gap=D.gap*(1.3-0.3*p)*(1+0.5*calm),out=[];
      // what can carry a bug: the melody, and the clap on beats 2 and 4; strong beats first
      const kingAt=pl.king?total-32:Infinity,w=k=>k%8===0?4:k%4===0?3:k%2===0?2:1,cand=new Map();
      for(const m of mel)cand.set(m.s,{s:m.s,l:m.l,n:m.n,w:rec?w(m.s)+m.v*4:w(m.s)+0.5});
      if(!rec)for(let k=4;k<total;k+=8)if(!cand.has(k)&&!mel.some(m=>m.l>=6&&m.s<k&&m.s+m.l>k))/* a held note is kept free for a train */cand.set(k,{s:k,l:2,n:null,w:3});
      // fat bugs: the last two beats of every fourth bar (from the second segment on), unless the tune holds a long note there
      const fat=[];
      if(seg>0||pl.king)for(let b=3;b<bars;b+=4){const k=b*16+8,long=mel.some(m=>m.s===k&&m.l>=8);if((!rec||rec.snap[k]!=null)&&k<kingAt&&(!long||(b+1)%8===0&&seg%2))fat.push(k);}
      const taken=[];
      for(const c of [...cand.values()].sort((a,b)=>b.w-a.w||a.s-b.s)){
        if(c.s>=kingAt||rec&&at(kingAt)-at(c.s)<gap||fat.some(k=>c.s<k+10&&at(k)-at(c.s)<Math.max(gap,s16*1.5)))continue;
        if(taken.every(o=>Math.abs(at(o.s)-at(c.s))>=gap-1e-6))taken.push(c);
      }
      for(const k of fat){taken.push({s:k,l:8,n:null,fat:true});for(let j=0;j<8;j+=2)add('snare',k+j,{v:0.55});}
      taken.sort((a,b)=>a.s-b.s);
      ev.sort((a,b)=>a.t-b.t);
      const ps=mel.map(m=>m.n),lo=Math.min(...ps),hi=Math.max(...ps);
      const other=l=>(l+(r()<0.5?1:LANES-1))%LANES;let golds=0,show=fresh;
      let last=-1,lastS=-99,ln=(lo+hi)/2;
      taken.forEach((c,i)=>{
        if(c.n!=null)ln=c.n;
        let lane=Math.max(0,Math.min(LANES-1,Math.round((ln-lo)/((hi-lo)||1)*(LANES-1)+(r()-0.5)*1.2)));
        if(lane===last&&at(c.s)-at(lastS)<0.75&&r()<0.8)lane=other(lane);
        const nx=taken[i+1],free=(nx?nx.s:total)-c.s,o={t:at(c.s),lane,k:'bug',v:Math.floor(r()*3)};
        if(c.fat)Object.assign(o,{k:'fat',need:D.mash,te:at(c.s+8)});
        else if(c.l>=6&&free>=6)Object.assign(o,{k:'train',te:at(c.s+Math.min(c.l,free-2,8))});
        else if(tricks.length&&r()<(calm?0.15:0.36)){const k=show||tricks[Math.floor(r()*tricks.length)];
          if(k==='fly')Object.assign(o,{k,from:other(lane)});
          else if(k==='lid'){if(free>=4)Object.assign(o,{k,need:2,te:at(c.s+3)});}
          else if(k==='gold'){if(!golds++)o.k=k;}
          else o.k=k;
          if(o.k===show)show='';}   // the new kind is sure to turn up
        out.push(o);last=lane;lastS=c.s;
        if(D.dbl&&o.k==='bug'&&c.s%(D.dbl===2?16:32)===0&&pl.energy>1&&!calm&&free>=2){const l2=other(lane);Object.assign(o,{k:'twin',v:0,to:l2});out.push({t:o.t,lane:l2,k:'twin',v:1,to:lane});}
      });
      // ladybugs walk between the others: never close to a bug in the same lane
      if(seg>0||pl.king)for(let k=6;k<Math.min(total,kingAt)-4;k+=8){
        if(r()>D.lady)continue;const t=at(k),L=Math.floor(r()*LANES);
        if(out.every(o=>o.lane!==L&&o.from!==L||t<o.t-0.45||t>(o.te||o.t)+0.45)&&out.every(o=>!(o.k==='fat'&&t>o.t-0.3&&t<o.te)))out.push({t,lane:L,k:'lady'});
      }
      if(pl.king)out.push({t:at(kingAt),te:at(total)-0.1,lane:1,k:'king',v:Math.floor(ro()*3),need:Math.round(D.king*(1-0.2*calm))});
      out.sort((a,b)=>a.t-b.t);
      if(rec)out.forEach((o,i)=>{const nx=o.te&&out.slice(i+1).find(x=>x.k!=='lady'&&x.t>o.t);if(nx)o.te=Math.min(o.te,nx.t-0.1);});   // a hand that hurries: never into the next bug
      out.forEach((o,i)=>o.id=i);
      return out;
    }
  }

  /* the band: one bar of drums, bass, chords. top:1 = the extra layer that gets louder with the combo */
  function band(song,add,k0,ch,e,b,s16){
    const style=song.style;
    const T={top:1},each=(arr,fn)=>arr.forEach((x,i)=>fn(k0+x,x,i)),root=ch[0]>52?ch[0]-24:ch[0]-12;
    if(style==='edm'){
      each(b===7&&e?[0,4]:[0,4,8,12],k=>add('kick',k,{v:1}));each([4,12],k=>add('clap',k,{v:0.9}));if(song.ld==='piano')each([0,3,6,10,13],k=>add('keys',k,{n:ch.map(x=>x+(x<55?12:0)),d:s16*2.4,v:0.55}));
      each([2,6,10,14],k=>{add('bass',k,{n:root,d:s16*1.7,v:1});add('ohat',k,{v:0.5});});
      if(e>1)each([3,7,11,15],k=>add('bass',k,{n:root+12,d:s16*0.8,v:0.6}));
      if(e>0)add('chord',k0,{n:ch,d:s16*15.5,v:song.ld==='piano'?0.45:0.7});else if(song.ld!=='piano') each([0,3,6,10],k=>add('stab',k,{n:ch,d:s16*1.4,v:0.7}));
      for(let i=0;i<16;i++){add('hat',k0+i,{v:i%4===2?0.6:0.32,...T});add('arp',k0+i,{n:ch[[0,1,2,1,2,0,1,2][i%8]]+12+(i%8>4?12:0),d:s16*0.9,v:e>0?0.7:0.45,...T});}
    }else if(style==='funk'){
      each(b%2?[0,7,10]:[0,3,10],k=>add('kick',k,{v:1}));each([4,12],k=>add('snare',k,{v:1}));each([7,9,15],k=>add('snare',k,{v:0.16}));
      const five=root+7,seven=root+10,oct=root+12;
      (b%2?[[0,root,2],[3,oct,1],[4,seven,1],[6,root,2],[8,root,1],[10,five,1],[11,seven,1],[13,oct,1],[14,seven,2]]
          :[[0,root,2],[3,oct,1],[6,seven,1],[7,oct,1],[8,root,2],[11,root,1],[12,five,1],[14,seven,1],[15,oct,1]]).forEach(([s,n,l])=>add('slap',k0+s,{n,d:s16*l*0.85,v:s===0?1:0.8}));
      each([2,5,7,10,13],k=>add('clav',k,{n:ch.map(x=>x+12),d:s16*0.6,v:0.65}));
      if(e>1)each([6,14],k=>add('stab',k,{n:ch.map(x=>x+12),d:s16*1.6,v:0.6}));
      for(let i=0;i<16;i++)add('hat',k0+i,{v:i%4===0?0.6:i%2?0.25:0.42,...T});
      each([0,3,6,10,12],k=>add('cow',k,{v:0.4,...T}));each([2,3,7,10,11,14],(k,x)=>add('conga',k,{n:x%3?62:57,v:0.6,...T}));
    }else if(style==='lofi'){
      each(b%2?[0,10]:[0,7,10],k=>add('kick',k,{v:0.85}));add('snare',k0+8,{v:0.6});each([4,12],k=>add('rim',k,{v:0.7}));
      each([[0,root,5],[6,root+7,3],[10,root+12,2],[12,root+7,3]],(x,[s,n,l])=>add('upright',k0+s,{n,d:s16*l,v:0.95}));
      add('keys',k0,{n:ch.map(x=>x+(x<55?12:0)),d:s16*7,v:0.55});if(e>0)add('keys',k0+10,{n:ch.map(x=>x+(x<55?12:0)),d:s16*5,v:0.4});
      if(e>1)add('strings',k0,{n:ch.map(x=>x+12),d:s16*15,v:0.7});
      for(let i=0;i<16;i+=2)add('hat',k0+i,{v:i%4?0.5:0.3,...T});for(let i=2;i<16;i+=4)add('bell',k0+i,{n:ch[(i>>2)%3]+24,d:s16*4,v:0.5,...T});
    }else if(style==='trop'){
      each(b===7&&e?[0,4]:[0,4,8,12],k=>add('kick',k,{v:0.9}));each([4,12],k=>add('clap',k,{v:0.6}));
      each([[0,root,2],[3,root,2],[6,root+7,2],[10,root+12,1],[12,root,2],[14,root+7,2]],(x,[s,n,l])=>add('upright',k0+s,{n,d:s16*l,v:1}));
      each([2,6,10,14],k=>add('keys',k,{n:ch.map(x=>x+(x<55?12:0)),d:s16*1.6,v:0.6}));if(e>0)add('strings',k0,{n:ch.map(x=>x+12),d:s16*15,v:0.55});
      for(let i=0;i<16;i++)add('hat',k0+i,{v:i%4===2?0.6:0.22,...T});each([0,3,6,8,11,14],(k,x)=>add('mari',k,{n:ch[x%3]+24,d:s16*2,v:0.5,...T}));each([3,6,11,14],(k,x)=>add('conga',k,{n:x%2?62:57,v:0.55,...T}));
    }else if(style==='trap'){
      each(b%2?[0,6,10]:[0,3,10],k=>{add('kick',k,{v:0.95});add('sub8',k,{n:root,d:s16*4,v:1});});add('clap',k0+8,{v:1});add('snare',k0+8,{v:0.55});each([4,12],k=>add('rim',k,{v:0.7}));
      add('strings',k0,{n:ch.map(x=>x+(x<50?12:0)),d:s16*15,v:e>0?0.9:0.55});if(e>0)each([0,6,12],k=>add('keys',k,{n:ch,d:s16*3,v:0.45}));
      for(let i=0;i<16;i++)add('hat',k0+i,{v:i%4?0.3:0.6,...T});each(b%2?[7,14,15]:[11,15],k=>add('hat',k+0.5,{v:0.35,...T}));each([2,6,10,14],(k,x,i)=>add('bell',k,{n:ch[i%3]+24,d:s16*3,v:0.4,...T}));
    }else if(style==='polka'){
      each(e>1?[0,4,8,12]:[0,8],k=>add('kick',k,{v:0.95}));each([4,12],k=>add('snare',k,{v:0.85}));each([6,14],k=>add('snare',k,{v:0.25}));
      add('upright',k0,{n:root,d:s16*3,v:1.1});add('upright',k0+8,{n:root+7,d:s16*3,v:1.1});each([4,12],k=>add('oom',k,{n:ch.map(x=>x+(x<55?12:0)),d:s16*1.8,v:0.9}));if(e>0)each([2,6,10,14],k=>add('oom',k,{n:ch.map(x=>x+(x<55?12:0)),d:s16*1,v:0.5}));
      for(let i=0;i<16;i+=2)add('ohat',k0+i,{v:i%4?0.55:0.25,...T});each([0,4,8,12],(k,x,i)=>add('mari',k,{n:ch[i%3]+24,d:s16*2,v:0.5,...T}));
    }else if(style==='epic'){
      each([0,8],k=>add('timp',k,{n:root+12,v:e>0?1:0.6}));if(e>1)each([0,4,8,12],k=>add('kick',k,{v:1}));each([4,12],k=>add(e>1?'snare':'rim',k,{v:e>1?0.95:0.8}));if(e>0)each([6,7,14,15],k=>add('snare',k,{v:0.25}));
      each([0,4,8,12],(k,x)=>add('pizz',k,{n:x%8?root+19:root+12,d:s16*2,v:0.9}));if(e>1)each([2,6,10,14],k=>add('bass',k,{n:root,d:s16*1.6,v:0.8}));
      if(e>0)each([0,8],k=>add('strings',k,{n:ch.map(x=>x+12),d:s16*(e>1?3:6),v:0.8}));
      for(let i=0;i<16;i+=e>1?1:2)add('hat',k0+i,{v:i%4?0.25:0.45,...T});each([2,6,10,14],(k,x,i)=>add('pizz',k,{n:ch[i%3]+24,d:s16*2,v:0.45,...T}));if(e>1)each([12,13,14,15],(k,x)=>add('timp',k,{n:root+12+(x%2?7:0),v:0.35,...T}));
    }else{
      each(e>1?[0,4,8,12]:[0,6,8],k=>add('kick',k,{v:1}));each([4,12],k=>add('snare',k,{v:0.95}));
      for(let i=0;i<16;i+=2)add('chipbass',k0+i,{n:root+(i%4?12:0),d:s16*1.7,v:1});
      each([0,6,12],k=>add('stab',k,{n:ch,d:s16*1.6,v:0.45}));
      for(let i=0;i<16;i++){add('hat',k0+i,{v:i%2?0.2:0.42,...T});add('arp',k0+i,{n:ch[i%ch.length]+24,d:s16*0.8,v:0.5,...T});}
    }
  }
  /* four quiet bars that loop while a question is open */
  function calmLoop(songId){
    const song=SONGS.find(s=>s.id===songId)||SONGS[0],s16=15/(song.bpm[0]*0.8),ev=[],ch=song.A.ch.split(' ').slice(0,4);
    ch.forEach((c,b)=>{const n=CH[c],k=b*16;ev.push({i:'pad',t:k*s16,n:n.map(x=>x+12),d:15*s16,v:0.7},{i:'soft',t:k*s16,n:n[0]>52?n[0]-12:n[0],d:6*s16,v:0.8},{i:'soft',t:(k+10)*s16,n:n[0]>52?n[0]-12:n[0],d:4*s16,v:0.6});
      [4,6,10,12].forEach((x,i)=>ev.push({i:'pluck',t:(k+x)*s16,n:n[i%n.length]+24,d:s16*3,v:0.45}));[4,12].forEach(x=>ev.push({i:'hat',t:(k+x)*s16,v:0.25}));});
    return {ev,len:64*s16,s16,style:'calm'};
  }

  class Run{
    constructor(o={}){this.hp=C.HP;this.score=0;this.combo=0;this.best=0;this.perfect=0;this.good=0;this.ok=0;this.miss=0;this.kills=0;this.items=[];this.slipT=-1;this.last='';Object.assign(this,o);}
    start(chart){this.ch=chart;this.notes=chart.notes.map(n=>({...n,st:0,hits:0}));this.hp=C.HP;this.dead=false;this.slipT=-1;this.t=0;this.save={score:this.score,perfect:this.perfect,good:this.good,ok:this.ok,miss:this.miss,kills:this.kills,items:this.items.slice()};this.out=[];}
    retry(chart){const s=this.save;Object.assign(this,{...s,items:s.items.slice(),combo:0});this.start(chart);}
    fx(k,o){this.out.push({k,...o});}
    flush(){const o=this.out;this.out=[];return o;}
    gain(n,q){   // q: 0 perfect 1 good 2 ok
      this.combo++;this.best=Math.max(this.best,this.combo);this[['perfect','good','ok'][q]]++;
      this.score+=[100,60,30][q]*mult(this.combo);
      if(n.k==='gold')this.score+=400;
      if(this.combo%C.HEAL===0&&this.hp<C.HP){this.hp++;this.fx('heal',{});}
    }
    kill(n,q,t){n.st=2;n.kt=t;n.q=q;this.kills++;this.gain(n,q);this.fx('kill',{n,q,lane:n.lane});}
    hurt(n,d){this.combo=0;this.hp=Math.max(0,this.hp-d);this.fx('eat',{n,lane:n.lane,d});if(!this.hp&&!this.dead){this.dead=true;this.fx('dead',{});}}
    slip(t){return t<this.slipT;}
    /* a finger comes down on lane L at time t */
    tap(L,t){
      if(this.dead)return;
      const W=C.OK*this.ch.win*(this.slip(t)?1.3:1),near=n=>n.lane===L||n.k==='king'||this.slip(t)&&Math.abs(n.lane-L)<2;
      let hit=null,d=9;
      for(const n of this.notes){
        if(n.t>t+W)break;
        if(n.st||!near(n))continue;
        const dt=Math.abs(t-n.t);
        if(n.need){if(t<=n.te+0.05&&(!hit||n.lane===L)){hit=n;d=0;}continue;}
        if(dt>W||n.k==='lady')continue;
        if(!hit||dt+(n.lane===L?0:1)<d){hit=n;d=dt+(n.lane===L?0:1);}
      }
      if(!hit){
        const lb=this.slip(t)?null:this.notes.find(n=>n.k==='lady'&&!n.st&&n.lane===L&&Math.abs(t-n.t)<=C.GOOD);
        if(lb){lb.st=2;lb.kt=t;this.combo=0;this.fx('lady',{n:lb,lane:L});}else this.fx('air',{lane:L});
        return;
      }
      if(hit.need){hit.hits++;this.score+=20;this.fx('mash',{n:hit,lane:L});if(hit.hits>=hit.need)this.kill(hit,0,t);return;}
      const dt=Math.abs(t-hit.t)/this.ch.win,q=dt<=C.PERFECT?0:dt<=C.GOOD?1:2;hit.dt=t-hit.t;
      if(hit.k==='train'){hit.st=1;hit.q=q;hit.hl=L;this.fx('grab',{n:hit,lane:hit.lane,q});return;}
      this.kill(hit,q,t);
    }
    release(L,t){
      const n=this.notes.find(n=>n.st===1&&n.hl===L);if(!n)return;
      if(t>=n.te-0.2){this.kill(n,n.q,t);return;}
      n.st=3;n.kt=t;this.combo=0;this.miss++;this.fx('slipoff',{n,lane:n.lane});   // let go too early: the combo ends, the cake is safe
    }
    step(t){
      this.t=t;if(this.dead)return;
      const W=C.OK*this.ch.win;
      for(const n of this.notes){
        if(n.t>t)break;
        if(n.st===1&&t>=n.te){this.kill(n,n.q,t);continue;}
        if(n.st)continue;
        if(n.k==='lady'||n.k==='gold'){if(t>n.t+W)n.st=3;continue;}   // a golden one that gets away takes nothing
        if(t>(n.need?n.te+0.05:n.t+W)){n.st=3;n.kt=t;this.miss++;this.hurt(n,n.k==='king'?3:n.k==='fat'?2:1);if(this.dead)return;}
      }
    }
    give(r=Math.random){let p=C.ITEMS.filter(x=>x!==this.last);const x=p[Math.floor(r()*p.length)];this.last=x;if(this.items.length>1)this.items.shift();this.items.push(x);return x;}
    use(i,t){
      const x=this.items[i];if(!x||this.dead)return null;
      if(x==='cake'&&this.hp>=C.HP)return 'full';
      this.items.splice(i,1);
      if(x==='cake')this.hp=Math.min(C.HP,this.hp+4);
      if(x==='slipper')this.slipT=t+C.SLIPPER;
      if(x==='spray')for(const n of this.notes)if(n.st<2&&n.k!=='lady'&&n.k!=='king'&&n.t<t+C.SPRAY&&(n.te||n.t)>=t-0.2)this.kill(n,1,t);
      this.fx('item',{x});return x;
    }
    get accuracy(){const a=this.perfect+this.good+this.ok+this.miss;return a?(this.perfect+this.good*0.75+this.ok*0.45)/a:0;}
  }
  /* the questions still open (from step on) spread over the segments: [[0,1],[2],…] */
  function breaks(step,count){const R=Math.max(0,count-step),S=Math.min(C.MAXSEG,R);return Array.from({length:S},(_,i)=>{const a=Math.floor(i*R/S),b=Math.floor((i+1)*R/S);return Array.from({length:b-a},(_,j)=>step+a+j);});}
  const stars=a=>a>=0.85?3:a>=0.6?2:1;
  root.RoachEngine={C,LANES,TRICKS,KINGS,SONGS,DIFF,CH,bar,rng,build,piece,calmLoop,Run,breaks,mult,stars,plan};
  if(typeof module!=='undefined')module.exports=root.RoachEngine;
})(typeof window!=='undefined'?window:globalThis);
