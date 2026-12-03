/* 喷漆大作战 — drawing the yard (shared by the big screen and the phones). Street spray look: a concrete yard inside
   brick walls covered in tags, dumpsters, crates and a container; the floor paint is soft at the edges like spray and
   drips a little; every student is a sprayer in a hoodie of the team's colour with a can in hand.
   2026-11-29: Codex's pictures (dist/paint/img/, list in docs/spray-wars-art.md): the yard and walls, the container,
   dumpsters and crates, the home-pad sign, the sprayers (3 teams × 2 looks × 3 ways × 2 steps) and the refill splash.
   Each one is used once it has loaded; until then (or if it never loads) that thing is drawn by the program as before.
   The walls, concrete and crates are drawn once into a picture; the paint layer redraws only the cells that changed;
   each frame draws the sprayers and the effects. */
(root=>{
  'use strict';
  const P=root.PaintGame,C=P.C,{W,H,CELL,COLS,ROWS,OX,OY,N}=C,TAU=Math.PI*2;
  const OUT='#1b1830';

  /* ── Codex's pictures ── */
  const BASE=(()=>{try{return new URL('./img/',document.currentScript.src).href;}catch{return './img/';}})();
  const VER=(()=>{try{return (document.currentScript.src.match(/[?&]v=([^&#]+)/)||[])[1]||'';}catch{return '';}})();
  const TEAMKEY=['pink','blue','lime'];
  const ART_FILES={bg:'bg.webp',container:'container.png',dumpster:'dumpster.png',crates:'crates.png',pad:'pad.png',fill:'fill.png','storm-cloud':'storm-cloud.png','storm-cloud-2':'storm-cloud-2.png','storm-glow':'storm-glow.png','storm-bolt':'storm-bolt.png'};
  for(const t of TEAMKEY)for(const b of ['','b'])for(const d of ['d','u','s'])for(const s of [0,1])ART_FILES[`p-${t}${b}-${d}${s}`]=`p-${t}${b}-${d}${s}.png`;
  // the power orbs and their effects (docs/spray-wars-art-2.md); the white ones are tinted to the team's colour
  for(const k of P.C.POWERS)ART_FILES['orb-'+k]=`orb-${k}.png`;
  for(const k of ['fx-blast','fx-bomb','fx-firework','fx-rocket','fx-speed','fx-supply','slime-0','slime-1','slime-2'])ART_FILES[k]=k+'.png';
  // the third batch: oil drums and tyres (docs/spray-wars-art-3.md)
  ART_FILES.barrels='barrels.png';ART_FILES.tires='tires.png';
  // where the drawing sits inside each prop picture [x, y, w, h] (the rest is empty space): that part is fitted to the crate's cells
  const BOX={container:[15,21,161,101],dumpster:[19,7,105,81],crates:[11,7,121,81],pad:[16,10,96,108],barrels:[9,6,77,84],tires:[6,15,84,65]};
  const IMG={};let artVer=0;
  const POWER_COL={speed:'#00d8ff',blast:'#ff7a00',bomb:'#ff3b3b',fireworks:'#ffc21a',slime:'#8a4dff',roller:'#e9edf5',supply:'#00c2a8'};
  if(typeof Image!=='undefined'&&typeof document!=='undefined')for(const [k,file] of Object.entries(ART_FILES)){
    const im=new Image();im.decoding='async';im.onload=()=>{IMG[k]=im;artVer++;};im.src=BASE+file+(VER?'?v='+VER:'');}
  // the refill splash in a team's colour (the picture is white): made once per team
  const tintCache={};
  function tinted(key,col){
    const im=IMG[key];if(!im)return null;const id=key+col;if(tintCache[id])return tintCache[id];
    const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;const g=cv.getContext('2d');
    g.drawImage(im,0,0);g.globalCompositeOperation='multiply';g.fillStyle=col;g.fillRect(0,0,cv.width,cv.height);
    g.globalCompositeOperation='destination-in';g.drawImage(im,0,0);return tintCache[id]=cv;
  }
  const NEON=['#ff2e88','#1e9bff','#86e10e','#ffd400','#ff7a00','#b05cff','#00e0c6','#ffffff'];

  /* Fit the 1200×675 world into the screen (top: a bar over it; padR: a column on the right). */
  function viewport(w,h,o={}){const top=o.top||0,padR=o.padR||0,aw=w-padR,ah=h-top,k=Math.min(aw/W,ah/H);return {k,ox:(aw-W*k)/2,oy:top+(ah-H*k)/2};}
  const hash=i=>{let h=(i+1)*2654435761>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return h>>>0;};
  function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}

  /* ── The walls and the concrete (drawn once per screen size) ── */
  let bg=null;
  function drawWalls(g){
    // bricks all over, then the yard on top
    g.fillStyle='#4f4562';g.fillRect(0,0,W,H);
    g.fillStyle='#5f5474';
    for(let r=0,y=0;y<H;r++,y+=13)for(let x=(r%2)*-13;x<W;x+=27){g.fillRect(x+1,y+1,25,11);}
    const R=P.rng(42);
    // tags on the walls: splats with drips, stars, crowns, arrows, bubble blobs, zigzags (bright spray colours)
    const spots=[];
    for(let x=30;x<W;x+=58+R()*40)spots.push([x,10+R()*16]),spots.push([x+20,H-26+R()*14]);
    for(let y=60;y<H-50;y+=52+R()*36)spots.push([14+R()*16,y]),spots.push([W-30+R()*14,y]);
    for(const [x,y] of spots)tag(g,x,y,10+R()*9,NEON[Math.floor(R()*NEON.length)],R);
  }
  function tag(g,x,y,s,col,R){
    const kind=Math.floor(R()*6);g.save();g.translate(x,y);g.rotate((R()-0.5)*0.6);g.lineJoin='round';g.lineCap='round';
    g.fillStyle=col;g.strokeStyle=OUT;g.lineWidth=2;
    if(kind===0){g.beginPath();g.arc(0,0,s*0.55,0,TAU);g.fill();for(let i=0;i<7;i++){const a=R()*TAU,d=s*(0.6+R()*0.5);g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,1+R()*s*0.18,0,TAU);g.fill();}
      g.lineWidth=2.4;g.strokeStyle=col;for(let i=0;i<2;i++){const dx=(R()-0.5)*s*0.6;g.beginPath();g.moveTo(dx,0);g.lineTo(dx,s*(0.6+R()*0.7));g.stroke();}}
    else if(kind===1){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?s*0.28:s*0.62;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();g.stroke();}
    else if(kind===2){g.beginPath();g.moveTo(-s*0.6,s*0.35);g.lineTo(-s*0.6,-s*0.25);g.lineTo(-s*0.3,s*0.05);g.lineTo(0,-s*0.45);g.lineTo(s*0.3,s*0.05);g.lineTo(s*0.6,-s*0.25);g.lineTo(s*0.6,s*0.35);g.closePath();g.fill();g.stroke();}
    else if(kind===3){g.beginPath();g.moveTo(-s*0.7,-s*0.15);g.lineTo(s*0.15,-s*0.15);g.lineTo(s*0.15,-s*0.42);g.lineTo(s*0.7,0);g.lineTo(s*0.15,s*0.42);g.lineTo(s*0.15,s*0.15);g.lineTo(-s*0.7,s*0.15);g.closePath();g.fill();g.stroke();}
    else if(kind===4){for(let i=0;i<3;i++){g.beginPath();g.ellipse(-s*0.55+i*s*0.55,(R()-0.5)*s*0.2,s*0.34,s*0.42,(R()-0.5)*0.5,0,TAU);g.fill();g.stroke();}
      g.fillStyle='#ffffffb0';for(let i=0;i<3;i++){g.beginPath();g.arc(-s*0.62+i*s*0.55,-s*0.16,s*0.08,0,TAU);g.fill();}}
    else{g.lineWidth=s*0.22;g.strokeStyle=OUT;const pts=[[-s*0.7,s*0.2],[-s*0.35,-s*0.3],[0,s*0.2],[s*0.35,-s*0.3],[s*0.7,s*0.2]];
      g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.stroke();g.lineWidth=s*0.13;g.strokeStyle=col;g.stroke();}
    g.restore();
  }
  function drawYard(g){
    const x0=OX,y0=OY,w=C.AW,h=C.AH,R=P.rng(7);
    g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip();
    const grad=g.createLinearGradient(0,y0,0,y0+h);grad.addColorStop(0,'#969ba6');grad.addColorStop(1,'#878c97');g.fillStyle=grad;g.fillRect(x0,y0,w,h);
    // slabs (joints every 6 cells), speckles, oil stains, cracks
    g.strokeStyle='rgba(40,40,60,.16)';g.lineWidth=1.5;
    for(let c=6;c<COLS;c+=6){g.beginPath();g.moveTo(x0+c*CELL,y0);g.lineTo(x0+c*CELL,y0+h);g.stroke();}
    for(let r=6;r<ROWS;r+=6){g.beginPath();g.moveTo(x0,y0+r*CELL);g.lineTo(x0+w,y0+r*CELL);g.stroke();}
    for(let i=0;i<2600;i++){g.fillStyle=R()<0.5?'rgba(40,40,60,.13)':'rgba(255,255,255,.12)';const s=0.8+R()*1.6;g.fillRect(x0+R()*w,y0+R()*h,s,s);}
    for(let i=0;i<7;i++){g.fillStyle='rgba(40,38,55,.10)';g.beginPath();g.ellipse(x0+R()*w,y0+R()*h,12+R()*26,6+R()*12,R()*3,0,TAU);g.fill();}
    g.strokeStyle='rgba(40,38,55,.32)';g.lineWidth=1.2;
    for(let i=0;i<9;i++){let x=x0+R()*w,y=y0+R()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(R()-0.5)*40;y+=(R()-0.5)*40;g.lineTo(x,y);}g.stroke();}
    // a faded painted road line and a manhole cover
    g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=5;g.setLineDash([26,20]);g.beginPath();g.moveTo(x0+40,y0+h/2);g.lineTo(x0+w-40,y0+h/2);g.stroke();g.setLineDash([]);
    for(const [mx,my] of [[x0+w*0.3,y0+h*0.82],[x0+w*0.7,y0+h*0.18]]){g.fillStyle='#6d717b';g.beginPath();g.arc(mx,my,15,0,TAU);g.fill();g.strokeStyle='#5a5e68';g.lineWidth=2;g.stroke();
      g.strokeStyle='rgba(30,30,45,.35)';g.lineWidth=1.2;for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(mx-12,my+k*4.5);g.lineTo(mx+12,my+k*4.5);g.stroke();}}
    g.restore();
    // the kerb: a light edge and the walls' shadow on the yard
    g.strokeStyle='#c2c6cf';g.lineWidth=3;g.strokeRect(x0-1.5,y0-1.5,w+3,h+3);
    g.strokeStyle=OUT;g.lineWidth=2;g.strokeRect(x0-3.5,y0-3.5,w+7,h+7);
  }
  function background(k,dpr){
    const key=k.toFixed(4)+'|'+dpr+'|'+(IMG.bg?1:0);if(bg&&bg.key===key)return bg;
    const cv=document.createElement('canvas');cv.width=Math.ceil(W*k*dpr);cv.height=Math.ceil(H*k*dpr);
    const g=cv.getContext('2d');g.scale(k*dpr,k*dpr);
    if(IMG.bg){g.imageSmoothingQuality='high';g.drawImage(IMG.bg,0,0,W,H);return bg={key,cv};}
    drawWalls(g);drawYard(g);
    // the yard's inner shadow under the walls
    const sh=(x,y,w,h,x1,y1,x2,y2)=>{const gr=g.createLinearGradient(x1,y1,x2,y2);gr.addColorStop(0,'rgba(20,16,40,.28)');gr.addColorStop(1,'rgba(20,16,40,0)');g.fillStyle=gr;g.fillRect(x,y,w,h);};
    sh(OX,OY,C.AW,14,0,OY,0,OY+14);sh(OX,OY,14,C.AH,OX,0,OX+14,0);
    return bg={key,cv};
  }

  /* ── Crates, dumpsters, the container and the home pads (drawn over the paint, once per screen size and team count) ── */
  let over=null;
  function drawBlocks(g){
    C.BLOCKS.forEach(([c,r,w,h],n)=>{
      const x=OX+c*CELL,y=OY+r*CELL,bw=w*CELL,bh=h*CELL,pic=C.BLOCK_KIND[n]||'crates';
      if(IMG[pic]){const [sx,sy,sw,sh]=BOX[pic];
        if(pic==='barrels'||pic==='tires'){const s=Math.min((bw+6)/sw,(bh+8)/sh),dw=sw*s,dh=sh*s;g.drawImage(IMG[pic],sx,sy,sw,sh,x+bw/2-dw/2,y+bh/2-dh/2+2,dw,dh);}
        else g.drawImage(IMG[pic],sx,sy,sw,sh,x-1,y-1,bw+5,bh+6);return;}
      if(pic==='barrels'||pic==='tires'){g.fillStyle='rgba(20,16,40,.25)';for(const [ox,oy] of [[0.3,0.3],[0.72,0.32],[0.5,0.72]]){g.beginPath();g.arc(x+bw*ox+4,y+bh*oy+5,bw*0.24,0,TAU);g.fill();}}
      else{g.fillStyle='rgba(20,16,40,.28)';rrect(g,x+5,y+7,bw,bh,6);g.fill();}
      if(pic==='barrels'){   // oil drums seen from above
        for(const [ox,oy] of [[0.3,0.3],[0.72,0.32],[0.5,0.72]]){const cx=x+bw*ox,cy=y+bh*oy,rr=bw*0.24;
          g.fillStyle='#ff8a1f';g.strokeStyle=OUT;g.lineWidth=2.2;g.beginPath();g.arc(cx,cy,rr,0,TAU);g.fill();g.stroke();
          g.strokeStyle='#b35400';g.lineWidth=1.6;g.beginPath();g.arc(cx,cy,rr*0.7,0,TAU);g.stroke();g.fillStyle='#1b1830';g.beginPath();g.arc(cx+rr*0.35,cy-rr*0.3,rr*0.14,0,TAU);g.fill();}
        return;}
      if(pic==='tires'){   // a pile of old tyres
        for(const [ox,oy] of [[0.33,0.35],[0.68,0.4],[0.48,0.7]]){const cx=x+bw*ox,cy=y+bh*oy,rr=bw*0.23;
          g.fillStyle='#2a2a33';g.strokeStyle=OUT;g.lineWidth=2;g.beginPath();g.arc(cx,cy,rr,0,TAU);g.fill();g.stroke();
          g.fillStyle='#5d5a70';g.beginPath();g.arc(cx,cy,rr*0.45,0,TAU);g.fill();g.strokeStyle='#4a4a58';g.lineWidth=1.4;g.beginPath();g.arc(cx,cy,rr*0.75,0,TAU);g.stroke();}
        g.strokeStyle='#ff2e88';g.lineWidth=2.5;g.beginPath();g.moveTo(x+bw*0.2,y+bh*0.2);g.quadraticCurveTo(x+bw*0.5,y+bh*0.05,x+bw*0.8,y+bh*0.25);g.stroke();
        return;}
      if(pic==='container'){   // a shipping container with a tag
        g.fillStyle='#2a9d8f';rrect(g,x,y,bw,bh,4);g.fill();g.strokeStyle=OUT;g.lineWidth=2.5;g.stroke();
        g.strokeStyle='rgba(10,40,40,.35)';g.lineWidth=2;for(let i=x+7;i<x+bw-4;i+=7){g.beginPath();g.moveTo(i,y+4);g.lineTo(i,y+bh-4);g.stroke();}
        g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+3,y+3,bw-6,5);
        tag(g,x+bw*0.32,y+bh*0.5,22,'#ff2e88',P.rng(3));tag(g,x+bw*0.7,y+bh*0.45,18,'#ffd400',P.rng(11));
      }else if(pic==='dumpster'){   // a dumpster
        g.fillStyle='#2f8a4a';rrect(g,x,y,bw,bh,7);g.fill();g.strokeStyle=OUT;g.lineWidth=2.5;g.stroke();
        g.fillStyle='#3aa75a';rrect(g,x+4,y+4,bw/2-6,bh-8,4);g.fill();rrect(g,x+bw/2+2,y+4,bw/2-6,bh-8,4);g.fill();
        g.strokeStyle='rgba(10,40,20,.5)';g.lineWidth=2;g.beginPath();g.moveTo(x+bw/2,y+4);g.lineTo(x+bw/2,y+bh-4);g.stroke();
        g.fillStyle='#d9dde6';g.fillRect(x+bw/4-6,y+bh/2-2,12,4);g.fillRect(x+bw*3/4-6,y+bh/2-2,12,4);
        tag(g,x+bw*0.72,y+bh*0.3,11,'#ffd400',P.rng(n*5+1));
      }else{   // stacked wooden crates
        for(let i=0;i<w;i++)for(let j=0;j<h;j++){const cx=x+i*CELL,cy=y+j*CELL;
          g.fillStyle=(i+j)%2?'#c98a45':'#d89a52';g.fillRect(cx+1,cy+1,CELL-2,CELL-2);g.strokeStyle='#7a4a1c';g.lineWidth=1.6;g.strokeRect(cx+2,cy+2,CELL-4,CELL-4);
          g.beginPath();g.moveTo(cx+3,cy+3);g.lineTo(cx+CELL-3,cy+CELL-3);g.moveTo(cx+CELL-3,cy+3);g.lineTo(cx+3,cy+CELL-3);g.stroke();}
        g.strokeStyle=OUT;g.lineWidth=2.5;g.strokeRect(x,y,bw,bh);
        tag(g,x+bw*0.5,y+bh*0.5,13,'#1e9bff',P.rng(n*7+2));
      }
    });
  }
  function drawPads(g,nt){
    C.PADS[nt].forEach(([c,r,w,h],t)=>{
      const T=C.TEAMS[t],x=OX+c*CELL+3,y=OY+r*CELL+3,bw=w*CELL-6,bh=h*CELL-6,cx=x+bw/2,cy=y+bh/2;
      g.fillStyle=T.color;rrect(g,x,y,bw,bh,8);g.fill();
      g.save();g.setLineDash([6,5]);g.strokeStyle='#fff';g.lineWidth=2.5;rrect(g,x+3,y+3,bw-6,bh-6,6);g.stroke();g.restore();
      // a white spray can (home)
      if(IMG.pad){const [sx,sy,sw,sh]=BOX.pad,s=Math.min(bw,bh)*0.62;g.drawImage(IMG.pad,sx,sy,sw,sh,cx-s*sw/sh/2,cy-s/2,s*sw/sh,s);return;}
      g.fillStyle='#fff';g.strokeStyle=OUT;g.lineWidth=2;rrect(g,cx-7,cy-6,14,20,4);g.fill();g.stroke();
      g.fillStyle=T.dark;g.fillRect(cx-4,cy-11,8,5);g.strokeRect(cx-4,cy-11,8,5);
      g.fillStyle=T.color;g.fillRect(cx-7,cy+1,14,5);
      g.fillStyle='#fff';for(const [a,b] of [[11,-12],[15,-8],[13,-4]]){g.beginPath();g.arc(cx+a,cy+b,1.8,0,TAU);g.fill();}
    });
  }
  // the pieces of the overlay worth drawing (crates with their shadows, pads), in world units
  const overRects=nt=>C.BLOCKS.map(([c,r,w,h])=>[OX+c*CELL-2,OY+r*CELL-2,w*CELL+10,h*CELL+12]).concat(C.PADS[nt].map(([c,r,w,h])=>[OX+c*CELL,OY+r*CELL,w*CELL,h*CELL]));
  function overlay(k,dpr,nt){
    const key=k.toFixed(4)+'|'+dpr+'|'+nt+'|'+['container','dumpster','crates','pad','barrels','tires'].map(n=>IMG[n]?1:0).join('');if(over&&over.key===key)return over;
    const cv=document.createElement('canvas');cv.width=Math.ceil(W*k*dpr);cv.height=Math.ceil(H*k*dpr);
    const g=cv.getContext('2d');g.scale(k*dpr,k*dpr);g.imageSmoothingQuality='high';drawPads(g,nt);drawBlocks(g);
    return over={key,cv};
  }

  /* ── The paint on the floor: soft blobs (drawn small and stretched, so the edges look sprayed) and a few drips ── */
  /* Only the cells that changed are drawn again (a phone repaints all of it only when most of the floor changed): a new
     colour is sprayed over the old one, a cell that went bare is rubbed out and its neighbours drawn again.
     (2026-11-29: redrawing the whole floor every frame made walking jerky on phones.) */
  const S=8;let layer=null;
  const blob=(g,i)=>{const x=(i%COLS+0.5)*S,y=(Math.floor(i/COLS)+0.5)*S;g.moveTo(x+S*0.86,y);g.arc(x,y,S*0.86,0,TAU);};
  function cellsOn(g,grid,list){
    for(let t=0;t<3;t++){const v=t+1,T=C.TEAMS[t];const mine=list.filter(i=>grid[i]===v);if(!mine.length)continue;
      g.fillStyle=T.color;g.beginPath();for(const i of mine)blob(g,i);g.fill();
      g.strokeStyle=T.color;g.lineCap='round';g.lineWidth=S*0.32;g.beginPath();
      for(const i of mine){if(i+COLS>=N||grid[i+COLS]===v)continue;const h=hash(i);if(h%5)continue;
        const x=(i%COLS+0.3+(h>>>8)%5*0.1)*S,y=(Math.floor(i/COLS)+1)*S,len=S*(0.45+(h>>>12)%7*0.12);g.moveTo(x,y);g.lineTo(x,y+len);}
      g.stroke();
      g.fillStyle=T.light;g.globalAlpha=0.22;g.beginPath();
      for(const i of mine)if(hash(i)%3===0){const x=(i%COLS+0.38)*S,y=(Math.floor(i/COLS)+0.36)*S;g.moveTo(x+S*0.22,y);g.arc(x,y,S*0.22,0,TAU);}
      g.fill();g.globalAlpha=1;}
  }
  function paintLayer(grid){
    if(!layer){const cv=document.createElement('canvas');cv.width=COLS*S;cv.height=ROWS*S;layer={cv,g:cv.getContext('2d'),grid:null,drawn:new Uint8Array(N)};}
    const g=layer.g,d=layer.drawn,changed=[];
    if(layer.grid===grid){for(let i=0;i<N;i++)if(grid[i]!==d[i]){changed.push(i);if(changed.length>420)break;}if(!changed.length)return layer.cv;}
    if(layer.grid!==grid||changed.length>420){layer.grid=grid;d.set(grid);g.clearRect(0,0,layer.cv.width,layer.cv.height);
      const all=[];for(let i=0;i<N;i++)if(grid[i])all.push(i);cellsOn(g,grid,all);return layer.cv;}
    const bare=changed.filter(i=>!grid[i]),redo=new Set(changed.filter(i=>grid[i]));
    if(bare.length){g.globalCompositeOperation='destination-out';g.beginPath();for(const i of bare)blob(g,i);g.fill();g.globalCompositeOperation='source-over';
      for(const i of bare){const c=i%COLS,r=Math.floor(i/COLS);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const cc=c+dx,rr=r+dy;if(cc<0||rr<0||cc>=COLS||rr>=ROWS)continue;const j=rr*COLS+cc;if(grid[j])redo.add(j);}}}
    cellsOn(g,grid,[...redo]);for(const i of changed)d[i]=grid[i];
    return layer.cv;
  }
  /* ── A sprayer: hoodie in the team's colour, a can in hand; seen from above and a little in front ── */
  // which picture: team, look (every other student looks different), way (d down, u up, s sideways), step
  const SPR=0.72;  // the 96 px pictures at 0.72: about 46 tall; the feet (at 77 px) stand 12 below the middle
  function spriteOf(p,t){
    const fx=p.fx??1,fy=p.fy??0,way=Math.abs(fy)>Math.abs(fx)*0.8?(fy>0?'d':'u'):'s',step=p.mv?Math.floor(t/150+(p.seq||0)*0.37)%2:0;
    return {im:IMG[`p-${TEAMKEY[p.team]||'pink'}${(p.seq||0)%2?'b':''}-${way}${step}`],way,flip:way==='s'&&fx<0};
  }
  function sprayer(g,p,t,o={}){
    const sp=spriteOf(p,t);
    if(sp.im){g.save();if(p.away)g.globalAlpha=0.4;
      g.fillStyle='rgba(20,16,30,.32)';g.beginPath();g.ellipse(p.x,p.y+12,12,4.5,0,0,TAU);g.fill();
      const s=96*SPR;g.translate(p.x,p.y+12-77*SPR);if(sp.flip)g.scale(-1,1);g.drawImage(sp.im,-s/2,0,s,s);g.restore();return;}
    sprayerDrawn(g,p,t,o);
  }
  function sprayerDrawn(g,p,t,o={}){
    const T=C.TEAMS[p.team]||C.TEAMS[0],x=p.x,y=p.y,fx=p.fx??1,fy=p.fy??0,mv=!!p.mv,seq=p.seq||0;
    const ph=mv?Math.sin(t/80+seq):0,bob=mv?Math.abs(Math.sin(t/80+seq))*1.5:0,skin=C.SKINS[seq%C.SKINS.length];
    const side=fx<-0.2?-1:fx>0.2?1:(seq%2?1:-1),back=fy<-0.5,by=y-bob;
    g.save();if(p.away)g.globalAlpha=0.4;
    g.fillStyle='rgba(20,16,30,.32)';g.beginPath();g.ellipse(x,y+13,12,4.5,0,0,TAU);g.fill();
    // legs: dark jeans, white sneakers
    for(const leg of [-1,1]){const lx=x+leg*4.5,ly=y+5+leg*ph*2.4;g.fillStyle='#2a2d48';g.fillRect(lx-2.6,ly,5.2,6.5);
      g.fillStyle='#fff';g.strokeStyle=OUT;g.lineWidth=1.3;g.beginPath();g.ellipse(lx,ly+7.4,3.7,2.4,0,0,TAU);g.fill();g.stroke();}
    const can=()=>{const hx=x+side*11+fx*2.5,hy=by+1+fy*2;
      g.strokeStyle=T.dark;g.lineWidth=4.5;g.lineCap='round';g.beginPath();g.moveTo(x+side*7.5,by-2.5);g.lineTo(hx,hy);g.stroke();
      g.save();g.translate(hx,hy);g.rotate(Math.atan2(fy,fx)+Math.PI/2);
      g.fillStyle='#d3d7e3';g.strokeStyle=OUT;g.lineWidth=1.2;rrect(g,-3,-4,6,10,2);g.fill();g.stroke();g.fillStyle='#f4f5fa';g.fillRect(-1.5,-3,1.6,8);
      g.fillStyle=T.color;g.fillRect(-3,-6.5,6,3);g.strokeRect(-3,-6.5,6,3);g.fillStyle=OUT;g.fillRect(-1,-8,2,1.8);g.restore();};
    if(back)can();
    // hoodie
    g.fillStyle=T.color;g.strokeStyle=OUT;g.lineWidth=2;rrect(g,x-10.5,by-6.5,21,15.5,7);g.fill();g.stroke();
    g.fillStyle=T.dark;g.globalAlpha*=0.55;rrect(g,x-6.5,by+2.5,13,4.5,2);g.fill();g.globalAlpha=p.away?0.4:1;
    if(!back)can();
    // hood and face
    const hy=by-11;g.fillStyle=T.dark;g.beginPath();g.arc(x,hy,9.6,0,TAU);g.fill();g.stroke();
    if(!back){const fx0=x+fx*1.6,fy0=hy+1.2+fy*0.8;g.fillStyle=skin;g.beginPath();g.arc(fx0,fy0,6.4,0,TAU);g.fill();
      g.fillStyle=OUT;for(const e of [-1,1]){g.beginPath();g.arc(fx0+fx*1.4+e*2.4,fy0-0.6+fy*1.1,1.25,0,TAU);g.fill();}
      g.strokeStyle='#fff';g.lineWidth=1.3;for(const e of [-1,1]){g.beginPath();g.moveTo(x+e*2.6,hy+8.2);g.lineTo(x+e*2.9,hy+11.5);g.stroke();}}
    else{g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1.4;g.beginPath();g.moveTo(x,hy-8);g.lineTo(x,hy+7);g.stroke();}
    g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(x-3,hy-4,3,0,TAU);g.fill();
    g.restore();
  }
  // where the can's nozzle is (the spray comes out here)
  const nozzle=p=>{
    const sp=spriteOf(p,performance.now());
    if(sp.im)return sp.way==='s'?{x:p.x+(sp.flip?-14:14),y:p.y-12}:{x:p.x+(sp.way==='d'?-12:12),y:p.y-2};const fx=p.fx??1,fy=p.fy??0,side=fx<-0.2?-1:fx>0.2?1:((p.seq||0)%2?1:-1),bob=p.mv?Math.abs(Math.sin(performance.now()/80+(p.seq||0)))*1.5:0;
    return {x:p.x+side*11+fx*8,y:p.y-bob+1+fy*7};};

  /* ── Spray mist (on this screen only): little puffs from the can while painting ── */
  const mist=[];let lastMist=0;
  function puff(p,t){const n=nozzle(p),T=C.TEAMS[p.team]||C.TEAMS[0],fx=p.fx??1,fy=p.fy??0;
    for(let i=0;i<1;i++){const a=Math.atan2(fy,fx)+(Math.random()-0.5)*1.1,v=30+Math.random()*50;
      mist.push({x:n.x,y:n.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:2+Math.random()*3,t0:t,life:380+Math.random()*250,c:Math.random()<0.7?T.color:T.light});}}
  function drawMist(g,t){
    while(mist.length&&t-mist[0].t0>mist[0].life)mist.shift();if(mist.length>160)mist.splice(0,mist.length-160);
    for(const m of mist){const e=(t-m.t0)/m.life;if(e<0||e>1)continue;const d=(t-m.t0)/1000;
      g.globalAlpha=(1-e)*0.55;g.fillStyle=m.c;g.beginPath();g.arc(m.x+m.vx*d,m.y+m.vy*d,m.r*(1+e*1.6),0,TAU);g.fill();}
    g.globalAlpha=1;
  }

  /* ── Labels, my marker, an empty can, effects ── */
  const tags=new Map();
  // (made with a fallback font before the web font arrived: make them again)
  if(typeof document!=='undefined'&&document.fonts)document.fonts.ready.then(()=>tags.clear()).catch(()=>{});
  function tagPic(name,px,me){
    const key=name+'|'+px+'|'+(me?1:0);let c=tags.get(key);if(c)return c;
    if(tags.size>200)tags.clear();
    const cv=document.createElement('canvas'),g=cv.getContext('2d'),font=`900 ${px}px "Noto Sans SC",system-ui,sans-serif`;g.font=font;
    const w=Math.ceil(g.measureText(name).width+px*0.8),h=Math.ceil(px*1.5);cv.width=w;cv.height=h;
    g.font=font;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=px*0.32;g.strokeStyle=OUT;g.strokeText(name,w/2,h/2);g.fillStyle=me?'#ffe14d':'#fff';g.fillText(name,w/2,h/2);
    c={cv,w,h};tags.set(key,c);return c;
  }
  function label(g,p,k,me,scale,dpr){
    const T=C.TEAMS[p.team]||C.TEAMS[0],size=Math.max(10,12*k*scale)/k,y=p.y-(IMG['p-pink-d0']?38:30);
    const name=p.name.length>8?p.name.slice(0,8)+'…':p.name,px=Math.round(size*k*dpr),pic=tagPic(name,px,me),u=1/(k*dpr);
    g.drawImage(pic.cv,p.x-pic.w*u/2,y-pic.h*u*0.85,pic.w*u,pic.h*u);
    g.textAlign='center';
    // the can's level under the name (an empty can: a "?" bubble — probably answering)
    if(p.paint<1){const bx=p.x,by=y-size*1.2-8;g.fillStyle='#fff';g.strokeStyle=OUT;g.lineWidth=1.6;g.beginPath();g.arc(bx,by,7.5,0,TAU);g.fill();g.stroke();
      g.fillStyle=T.dark;g.font=`900 11px system-ui,sans-serif`;g.textBaseline='middle';g.fillText('?',bx,by+0.5);}
    else{const w=22,f=Math.max(0,Math.min(1,p.paint/C.PAINT.FULL));g.fillStyle='rgba(27,24,48,.7)';g.fillRect(p.x-w/2-1,y+1,w+2,4);g.fillStyle=T.color;g.fillRect(p.x-w/2,y+2,w*f,2);}
  }
  function marker(g,p,t){
    g.save();g.strokeStyle='#ffe14d';g.lineWidth=2.5;g.setLineDash([5,4]);g.lineDashOffset=-t/40;g.beginPath();g.ellipse(p.x,p.y+12,17,7,0,0,TAU);g.stroke();g.restore();
  }
  function effects(g,fx,t){
    for(const f of fx){const age=t-f.at;if(age<0||age>900)continue;const e=age/900;
      if(f.k==='fill'){const T=C.TEAMS[Number(f.w)]||C.TEAMS[0],pic=tinted('fill',T.color);
        if(pic){const s=40+e*70;g.globalAlpha=1-e*e;g.drawImage(pic,f.x-s/2,f.y-6-s/2,s,s);g.globalAlpha=1;continue;}g.strokeStyle=T.light;g.lineWidth=4*(1-e);g.globalAlpha=1-e;g.beginPath();g.arc(f.x,f.y,12+e*38,0,TAU);g.stroke();
        g.fillStyle=T.color;for(let i=0;i<8;i++){const a=i*TAU/8,d=10+e*34;g.beginPath();g.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d,3*(1-e),0,TAU);g.fill();}g.globalAlpha=1;}}
  }

  /* ── Power orbs on the floor: a glowing sticker badge bobbing a little, its picture in the middle ── */
  function orbIcon(g,k){   // drawn in a 24-unit box around 0,0
    g.lineJoin='round';g.lineCap='round';g.strokeStyle=OUT;g.lineWidth=2.2;g.fillStyle='#fff';
    if(k==='speed'){g.beginPath();g.moveTo(2,-10);g.lineTo(-6,2);g.lineTo(0,2);g.lineTo(-3,10);g.lineTo(7,-3);g.lineTo(1,-3);g.closePath();g.fill();g.stroke();}
    else if(k==='blast'){g.lineWidth=3;g.strokeStyle='#fff';for(const r of [4,8.5]){g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();}g.fillStyle='#fff';g.beginPath();g.arc(0,0,2.2,0,TAU);g.fill();}
    else if(k==='bomb'){g.fillStyle=OUT;g.beginPath();g.arc(-1,2,7.5,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(4,-4);g.quadraticCurveTo(7,-9,4,-11);g.stroke();
      g.fillStyle='#ffe14d';g.beginPath();g.arc(4,-11,2.4,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-3.5,-0.5,1.8,0,TAU);g.fill();}
    else if(k==='fireworks'){g.beginPath();g.moveTo(0,-11);g.lineTo(4,-3);g.lineTo(4,6);g.lineTo(-4,6);g.lineTo(-4,-3);g.closePath();g.fill();g.stroke();
      g.fillStyle='#ff3b3b';g.beginPath();g.moveTo(-4,6);g.lineTo(0,11);g.lineTo(4,6);g.closePath();g.fill();g.stroke();}
    else if(k==='slime'){g.beginPath();g.moveTo(0,-10);g.bezierCurveTo(6,-2,8,3,0,9);g.bezierCurveTo(-8,3,-6,-2,0,-10);g.closePath();g.fill();g.stroke();g.fillStyle='#8a4dff';g.beginPath();g.arc(-2,2,2.2,0,TAU);g.fill();}
    else if(k==='roller'){g.fillStyle='#fff';rrect(g,-9,-8,18,8,3);g.fill();g.stroke();g.beginPath();g.moveTo(0,0);g.lineTo(0,10);g.stroke();g.fillStyle=OUT;g.fillRect(-1.5,6,3,5);}
    else if(k==='supply'){g.lineWidth=2.4;g.beginPath();g.rect(-3,-10,6,20);g.rect(-10,-3,20,6);g.fill();g.stroke();g.fillStyle='#fff';g.fillRect(-2.2,-9,4.4,18);g.fillRect(-9,-2.2,18,4.4);}
  }
  function drawOrbs(g,orbs,t){
    for(const o of orbs||[]){const b=Math.sin(t/260+o.id)*2.5,c=POWER_COL[o.k]||'#fff',pulse=0.5+0.5*Math.sin(t/200+o.id);
      g.fillStyle='rgba(20,16,40,.3)';g.beginPath();g.ellipse(o.x,o.y+13,13,4.5,0,0,TAU);g.fill();
      g.globalAlpha=0.35+0.3*pulse;g.fillStyle=c;g.beginPath();g.arc(o.x,o.y-4+b,22+pulse*3,0,TAU);g.fill();g.globalAlpha=1;
      const im=IMG['orb-'+o.k];
      if(im){g.drawImage(im,o.x-19,o.y-23+b,38,38);continue;}
      g.fillStyle=c;g.strokeStyle=OUT;g.lineWidth=2.6;g.beginPath();g.arc(o.x,o.y-4+b,16,0,TAU);g.fill();g.stroke();
      g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(o.x-5,o.y-10+b,5,0,TAU);g.fill();
      g.save();g.translate(o.x,o.y-4+b);g.scale(0.95,0.95);orbIcon(g,o.k);g.restore();}
  }
  /* ── Slime on the floor (another team walks at half speed on it): purple goo that shrinks as it dries ── */
  function drawSlime(g,pools,now){
    for(const s of pools||[]){const left=s.end-now;if(left<=0)continue;const k=Math.min(1,left/700),R=(s.r||C.POW.slime.R)*(0.55+0.45*k),h=hash(s.x*7+s.y),wob=now/400;
      const im=IMG['slime-'+(h%2?2:0)];g.globalAlpha=Math.min(0.92,left/500);
      if(im){g.save();g.translate(s.x,s.y);g.rotate((h%628)/100);g.drawImage(im,-R*1.15,-R*1.15,R*2.3,R*2.3);g.restore();}
      else{g.fillStyle='#8a4dff';g.strokeStyle='#4b1fa8';g.lineWidth=3;g.beginPath();   // a wobbly puddle
        for(let i=0;i<=24;i++){const a=i/24*TAU,rr=R*(0.86+0.1*Math.sin(a*3+h)+0.04*Math.sin(a*7+wob));const px=s.x+Math.cos(a)*rr,py=s.y+Math.sin(a)*rr*0.85;i?g.lineTo(px,py):g.moveTo(px,py);}
        g.closePath();g.fill();g.stroke();
        g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(s.x-R*0.3,s.y-R*0.3,R*0.22,R*0.12,-0.5,0,TAU);g.fill();
        g.fillStyle='rgba(190,160,255,.8)';for(let i=0;i<4;i++){const a=h+i*1.7,b=0.5+0.5*Math.sin(wob*2+i);g.beginPath();g.arc(s.x+Math.cos(a)*R*0.5,s.y+Math.sin(a)*R*0.4,2+b*3,0,TAU);g.fill();}}
      g.globalAlpha=1;}
  }
  /* ── Around a sprayer with a power: speed lines, the roller's wide ring, slime drips, flying dust, dizzy stars ── */
  function aura(g,p,t){
    const T=C.TEAMS[p.team]||C.TEAMS[0],fx=p.fx??1,fy=p.fy??0;
    if(p.pw==='roller'){const pulse=0.5+0.5*Math.sin(t/160);g.globalAlpha=0.25+0.15*pulse;g.fillStyle=T.light;g.beginPath();g.ellipse(p.x,p.y+6,C.POW.roller.BRUSH,C.POW.roller.BRUSH*0.55,0,0,TAU);g.fill();
      g.globalAlpha=0.9;g.strokeStyle='#fff';g.lineWidth=2.5;g.setLineDash([7,6]);g.lineDashOffset=-t/30;g.stroke();g.setLineDash([]);g.globalAlpha=1;}
    if(p.pw==='speed'&&p.mv){const im=IMG['fx-speed'];g.save();g.translate(p.x-fx*14,p.y-6-fy*14);g.rotate(Math.atan2(fy,fx));
      if(im){g.globalAlpha=0.85;g.drawImage(im,-34,-18,36,36);}else{g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2.5;g.lineCap='round';
        for(const [y,l] of [[-8,16],[0,24],[8,14]]){const o=(t/40+y*3)%10;g.beginPath();g.moveTo(-6-o,y);g.lineTo(-6-o-l,y);g.stroke();}}g.restore();}
    if(p.pw==='slime'){g.fillStyle='#8a4dff';for(let i=0;i<3;i++){const a=t/300+i*2.1;g.beginPath();g.arc(p.x+Math.cos(a)*10,p.y+10+Math.sin(a)*3,2.6,0,TAU);g.fill();}}
    if(p.stun){const z=big(),y=p.y-(IMG['p-pink-d0']?58:50)-z*6,R=16*z;g.fillStyle='#ffe14d';g.strokeStyle=OUT;g.lineWidth=1.4;
      for(let i=0;i<4;i++){const a=t/170+i*TAU/4,s=Math.sin(a);if(s<0)star(g,p.x+Math.cos(a)*R,y+s*4*z,4.4*z);}
      g.strokeStyle='rgba(27,24,48,.35)';g.lineWidth=1;g.beginPath();g.ellipse(p.x,y,R,4*z,0,0,TAU);g.stroke();
      g.strokeStyle=OUT;g.lineWidth=1.4;for(let i=0;i<4;i++){const a=t/170+i*TAU/4,s=Math.sin(a);if(s>=0)star(g,p.x+Math.cos(a)*R,y+s*4*z,5.6*z);}}
    if(p.goo){g.fillStyle='rgba(138,77,255,.8)';g.beginPath();g.ellipse(p.x,p.y+12,14,5,0,0,TAU);g.fill();}
  }
  function star(g,x,y,r){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.45:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();g.stroke();}
  /* ── The powers' moments (fx): picked up, blast ring, a bomb's splash, rockets and fireworks, the supply plus signs ── */
  function powerFx(g,f,age,players){
    const T=C.TEAMS[Number(String(f.w).split('|')[0])]||C.TEAMS[0];
    if(f.k==='pick'){if(age>700)return;const k=String(f.w).split('|')[0],e=age/700,c=POWER_COL[k]||'#fff';
      g.globalAlpha=1-e;g.strokeStyle=c;g.lineWidth=4*(1-e)+1;g.beginPath();g.arc(f.x,f.y-4,16+e*34,0,TAU);g.stroke();
      g.save();g.translate(f.x,f.y-14-e*36);const im=IMG['orb-'+k];if(im)g.drawImage(im,-15,-15,30,30);else{g.fillStyle=c;g.strokeStyle=OUT;g.lineWidth=2;g.beginPath();g.arc(0,0,13,0,TAU);g.fill();g.stroke();g.scale(0.8,0.8);orbIcon(g,k);}
      g.restore();g.globalAlpha=1;}
    else if(f.k==='bonk')bonk(g,f,age,players);
    else if(f.k==='bomb'){if(age>900)return;const e=age/900,R=C.POW.bomb.R*(0.5+0.9*Math.sqrt(e)),pic=tinted('fx-bomb',T.color);
      // a white flash, a shock ring, paint flung out in drops
      if(age<160){g.globalAlpha=1-age/160;g.fillStyle='#fff';g.beginPath();g.arc(f.x,f.y,C.POW.bomb.R*0.7,0,TAU);g.fill();}
      g.globalAlpha=1-e;g.strokeStyle='#fff';g.lineWidth=8*(1-e)+2;g.beginPath();g.arc(f.x,f.y,R*1.05,0,TAU);g.stroke();
      g.strokeStyle=T.color;g.lineWidth=5*(1-e)+1;g.beginPath();g.arc(f.x,f.y,R*0.95,0,TAU);g.stroke();
      if(pic)g.drawImage(pic,f.x-R*1.1,f.y-R*1.1,R*2.2,R*2.2);
      if(!pic){g.fillStyle=T.color;g.strokeStyle=OUT;g.lineWidth=1.5;}for(let i=0;!pic&&i<16;i++){const a=i*0.393+(hash(f.id+i)%100)/100,d=R*(0.9+((hash(f.id*3+i)%60)/100)),r0=7*(1-e)+2;
        g.beginPath();g.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d-Math.sin(e*Math.PI)*20,r0,0,TAU);g.fill();g.stroke();}
      g.globalAlpha=1;}
    else if(f.k==='throw'){const W=C.POW.bomb.FLY;if(age>W)return;const [k,tm,to]=String(f.w).split('|'),[x1,y1]=(to||'').split(',').map(Number),e=age/W,x=f.x+(x1-f.x)*e,y=f.y+(y1-f.y)*e,hgt=Math.sin(e*Math.PI)*70;
      g.fillStyle='rgba(20,16,40,.3)';g.beginPath();g.ellipse(x,y+8,9*(1-hgt/140),3.5*(1-hgt/140),0,0,TAU);g.fill();   // the shadow on the ground
      const im=IMG['orb-'+k];g.save();g.translate(x,y-hgt);g.rotate(age/90);
      if(im)g.drawImage(im,-14,-14,28,28);
      else if(k==='bomb'){g.fillStyle=OUT;g.beginPath();g.arc(0,0,10,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(5,-6);g.lineTo(9,-11);g.stroke();
        g.fillStyle='#ffe14d';g.beginPath();g.arc(9,-12,3+Math.random()*1.5,0,TAU);g.fill();g.fillStyle=(C.TEAMS[Number(tm)]||C.TEAMS[0]).color;g.beginPath();g.arc(-3,-2,3,0,TAU);g.fill();}
      else{g.fillStyle='#8a4dff';g.strokeStyle='#4b1fa8';g.lineWidth=2;g.beginPath();g.arc(0,0,11,0,TAU);g.fill();g.stroke();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(-4,-4,3,0,TAU);g.fill();}
      g.restore();}
    else if(f.k==='goo'){if(age>600)return;const e=age/600,R=C.POW.slime.R*(0.6+0.6*e);g.globalAlpha=1-e;g.fillStyle='#8a4dff';g.strokeStyle='#4b1fa8';g.lineWidth=1.5;
      for(let i=0;i<10;i++){const a=i*0.628,d=R*(0.8+0.2*(i%2));g.beginPath();g.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d*0.85,6*(1-e)+2,0,TAU);g.fill();g.stroke();}g.globalAlpha=1;}
    else if(f.k==='rocket'){const W=C.POW.fireworks.WAIT;if(age>W)return;const [tm,list]=String(f.w).split('|'),c=(C.TEAMS[Number(tm)]||C.TEAMS[0]).color,xy=(list||'').split(',').map(Number),e=age/W,im=IMG['fx-rocket'];
      for(let i=0;i+1<xy.length;i+=2){const x1=xy[i],y1=xy[i+1],x=f.x+(x1-f.x)*e,y=f.y+(y1-f.y)*e-Math.sin(e*Math.PI)*160,vx=x1-f.x,vy=y1-f.y-Math.cos(e*Math.PI)*160*Math.PI;
        g.fillStyle=c;g.globalAlpha=0.6;for(let k=1;k<5;k++){const ee=Math.max(0,e-k*0.03);g.beginPath();g.arc(f.x+(x1-f.x)*ee,f.y+(y1-f.y)*ee-Math.sin(ee*Math.PI)*160,4-k*0.6,0,TAU);g.fill();}g.globalAlpha=1;
        g.save();g.translate(x,y);g.rotate(Math.atan2(vy,vx)+Math.PI/2);
        if(im)g.drawImage(im,-8,-16,16,32);else{g.fillStyle='#fff';g.strokeStyle=OUT;g.lineWidth=1.6;rrect(g,-4,-10,8,16,3);g.fill();g.stroke();g.fillStyle=c;g.fillRect(-4,-10,8,4);}
        g.restore();}}
    else if(f.k==='firework'){if(age>900)return;const e=age/900,R=20+e*70,pic=tinted('fx-firework',T.color);g.globalAlpha=1-e;
      if(pic)g.drawImage(pic,f.x-R,f.y-R,R*2,R*2);else{g.strokeStyle=T.color;g.lineWidth=3;g.lineCap='round';for(let i=0;i<12;i++){const a=i*0.5236;g.beginPath();g.moveTo(f.x+Math.cos(a)*R*0.5,f.y+Math.sin(a)*R*0.5);g.lineTo(f.x+Math.cos(a)*R,f.y+Math.sin(a)*R);g.stroke();}}
      g.fillStyle='#fff';for(let i=0;i<8;i++){const a=i*0.785+e;g.beginPath();g.arc(f.x+Math.cos(a)*R*0.8,f.y+Math.sin(a)*R*0.8,2.2,0,TAU);g.fill();}g.globalAlpha=1;}
    else if(f.k==='supply'){if(age>1100)return;const e=age/1100,team=Number(f.w),pic=tinted('fx-supply',T.color);g.globalAlpha=1-e*e;
      for(const q of players)if(q.team===team){const y=q.y-46-e*30;if(pic)g.drawImage(pic,q.x-11,y-11,22,22);else{g.fillStyle=T.color;g.strokeStyle=OUT;g.lineWidth=1.8;g.beginPath();g.rect(q.x-3,y-9,6,18);g.rect(q.x-9,y-3,18,6);g.fill();g.stroke();}}
      g.globalAlpha=1;}
  }

  // (a small screen — a phone — draws the knock's marks bigger, so they read at its size)
  let VK=1;const big=()=>Math.max(1,0.85/VK);
  /* 敲晕: the presser swings a big mallet (towards the one hit), then a 咚 burst pops over their head; nobody: a swish */
  function bonk(g,f,age,players){
    if(age>800)return;const [who,tm]=String(f.w).split('|'),T=C.TEAMS[Number(tm)]||C.TEAMS[0];
    const by=players.find(q=>q.id===f.by),q=who?players.find(x=>x.id===who):null,px=by?by.x:f.x,py=by?by.y:f.y;
    // the swing: raised behind, down onto them in 0.25 s, held a moment, gone
    if(age<520){const k=Math.min(1,age/250),e=1-(1-k)*(1-k),aim=q?Math.atan2(q.y-py,q.x-px):(by&&by.fx<0?Math.PI:0),side=Math.cos(aim)<0?-1:1;
      g.save();g.globalAlpha=age<400?1:1-(age-400)/120;g.translate(px+Math.cos(aim)*6,py-14);
      g.rotate(aim+side*(-1.9+2.1*e));mallet(g,1.15*Math.min(1.3,big()),T.color);g.restore();
      if(!q&&age>180&&age<460){const s=(age-180)/280;g.globalAlpha=0.8*(1-s);g.strokeStyle='#fff';g.lineWidth=4*(1-s)+1;g.lineCap='round';
        g.beginPath();g.arc(px,py-14,30+s*8,aim-0.9,aim+0.5);g.stroke();g.globalAlpha=1;}
      g.globalAlpha=1;}
    if(!q||age<200)return;
    const a=age-200,e=Math.min(1,a/600),pop=a<90?0.4+0.8*a/90:a<160?1.2-0.2*(a-90)/70:1,x=q.x,y=q.y-34;
    // a ring on the ground and a little blast of the presser's colour
    if(a<400){const r=(18+a/400*40),pic=tinted('fx-blast',T.color);g.globalAlpha=1-a/400;
      if(pic)g.drawImage(pic,x-r,q.y+4-r*0.6,r*2,r*1.2);else{g.strokeStyle=T.color;g.lineWidth=4;g.beginPath();g.ellipse(x,q.y+8,r,r*0.45,0,0,TAU);g.stroke();}g.globalAlpha=1;}
    const z=big();g.save();g.globalAlpha=e<0.7?1:1-(e-0.7)/0.3;g.translate(x,y-(z-1)*12);g.scale(pop*z,pop*z);g.rotate(-0.12);
    g.fillStyle='#ffe14d';g.strokeStyle=OUT;g.lineWidth=2.4;g.lineJoin='round';g.beginPath();
    for(let i=0;i<20;i++){const r=i%2?11:22+(i%4?0:4),b=i/20*TAU;g.lineTo(Math.cos(b)*r*1.25,Math.sin(b)*r);}g.closePath();g.fill();g.stroke();
    g.fillStyle=OUT;g.font='900 17px "ZCOOL QingKe HuangYou","Noto Sans SC",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('咚!',1,1);
    g.restore();
    // little stars flung out
    g.fillStyle='#ffe14d';g.strokeStyle=OUT;g.lineWidth=1.2;for(let i=0;i<5;i++){const b=i*1.26+0.3,d=16+e*34;g.globalAlpha=1-e;star(g,x+Math.cos(b)*d*z,y+Math.sin(b)*d*0.7*z-e*10,3.5*z);}
    g.globalAlpha=1;
  }
  // a cartoon mallet: the handle from 0,0 outwards along +x, the head across its end (s: size, c: the band's colour)
  function mallet(g,s,c){
    g.save();g.scale(s,s);g.lineJoin='round';g.strokeStyle=OUT;g.lineWidth=2;
    g.fillStyle='#c98d62';rrect(g,-2,-2.6,28,5.2,2.4);g.fill();g.stroke();
    g.fillStyle='#ff3b3b';rrect(g,22,-10,14,20,4);g.fill();g.stroke();
    g.fillStyle=c||'#ffe14d';g.fillRect(27,-9,4,18);g.strokeStyle=OUT;g.lineWidth=1.2;g.strokeRect(27,-9,4,18);
    g.fillStyle='rgba(255,255,255,.55)';g.fillRect(24,-8,2,14);
    g.restore();
  }
  // the knock button's picture
  function drawKnockIcon(cv){
    if(!cv)return;const g=cv.getContext('2d'),s=cv.width;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,s,s);
    g.translate(s/2,s/2);g.scale(s/64,s/64);g.save();g.translate(-17,15);g.rotate(-0.8);mallet(g,1.15,'#ffe14d');g.restore();
    g.fillStyle='#ffe14d';g.strokeStyle=OUT;g.lineWidth=1.6;star(g,16,-18,6);star(g,22,-4,4);star(g,6,-25,3.4);
    g.setTransform(1,0,0,1,0,0);
  }

  /* ── Surprises: the gold block (under everyone), the storm's way and cloud, the rain, the countdown ── */
  const EV_NAME={gold:'🎯 金色地盘',rain:'🔥 狂喷时间',storm:'⛈️ 暴风雨'};
  function evUnder(g,ev,ct,t){
    if(!ev||ct>=ev.e)return;
    if(ev.k==='gold'){const [c,r,w,h]=ev.d,x=OX+c*C.CELL,y=OY+r*C.CELL,ww=w*C.CELL,hh=h*C.CELL,on=ct>=ev.s,cx=x+ww/2,cy=y+hh/2;
      g.save();
      if(on){// a warm glow, a sheen sweeping across, twinkling stars, a gold frame with a dark edge, a ×3 badge
        const gr=g.createRadialGradient(cx,cy,10,cx,cy,Math.max(ww,hh)*0.7);gr.addColorStop(0,'rgba(255,236,120,.42)');gr.addColorStop(1,'rgba(255,180,20,.16)');
        g.fillStyle=gr;rrect(g,x,y,ww,hh,14);g.fill();
        g.save();rrect(g,x,y,ww,hh,14);g.clip();const sx=x-ww+((t/6)%(ww*3));const sh=g.createLinearGradient(sx,0,sx+80,0);
        sh.addColorStop(0,'rgba(255,255,255,0)');sh.addColorStop(0.5,'rgba(255,255,255,.45)');sh.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sh;g.translate(0,0);g.fillRect(x,y,ww,hh);g.restore();
        g.lineWidth=9;g.strokeStyle='#1b1830';rrect(g,x,y,ww,hh,14);g.stroke();g.lineWidth=5;const bg=g.createLinearGradient(x,y,x+ww,y+hh);bg.addColorStop(0,'#fff3a6');bg.addColorStop(0.5,'#ffc21a');bg.addColorStop(1,'#ff9d00');g.strokeStyle=bg;g.stroke();
        g.fillStyle='#fff6b0';g.strokeStyle='#1b1830';g.lineWidth=1.4;for(let i=0;i<6;i++){const k=(hash(i*11+3)%1000)/1000,m=(hash(i*17+7)%1000)/1000,s=3+3*Math.abs(Math.sin(t/260+i));star(g,x+12+k*(ww-24),y+12+m*(hh-24),s);}
        const s=1+0.06*Math.sin(t/180);g.translate(cx,cy);g.scale(s,s);g.fillStyle='#1b1830';rrect(g,-38,-24,76,48,24);g.fill();const bb=g.createLinearGradient(0,-22,0,22);bb.addColorStop(0,'#fff09a');bb.addColorStop(1,'#ffb400');g.fillStyle=bb;rrect(g,-34,-20,68,40,20);g.fill();
        g.font='900 28px "Rubik","Noto Sans SC",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1b1830';g.fillText('×3',0,2);
      }else{g.globalAlpha=0.55+0.45*Math.sin(t/120);g.strokeStyle='#ffc21a';g.lineWidth=4;g.setLineDash([14,9]);g.lineDashOffset=-t/30;rrect(g,x,y,ww,hh,14);g.stroke();}
      g.restore();}
    // 狂喷时间: the whole yard shifts through bright colours, with a glowing rainbow frame
    if(ev.k==='rain'&&ct>=ev.s&&ct<ev.e){const h=(t/12)%360,fade=Math.min(1,(ct-ev.s)/400,(ev.e-ct)/400);g.save();g.globalAlpha=0.26*fade;
      const gr=g.createLinearGradient(OX,OY,OX+C.AW,OY+C.AH);for(let k=0;k<=4;k++)gr.addColorStop(k/4,`hsl(${(h+k*90)%360},100%,60%)`);
      g.fillStyle=gr;g.fillRect(OX,OY,C.AW,C.AH);g.globalAlpha=0.9*fade;g.lineWidth=10;g.strokeStyle=gr;g.strokeRect(OX+5,OY+5,C.AW-10,C.AH-10);g.restore();}
    if(ev.k==='storm'&&ct<ev.s){const [x0,y0,x1,y1]=ev.d;g.save();g.beginPath();g.rect(OX,OY,C.AW,C.AH);g.clip();g.globalAlpha=0.22+0.12*Math.sin(t/120);g.strokeStyle='#2a3a66';g.lineCap='round';g.lineWidth=C.EVENT.STORM.R*2;
      g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.globalAlpha=0.9;g.strokeStyle='#fff';g.lineWidth=3;g.setLineDash([14,10]);g.lineDashOffset=-t/20;g.stroke();g.restore();}
  }
  function evOver(g,ev,ct,evT,t){
    if(!ev)return;
    if(ev.k==='storm'&&evT>=ev.s&&evT<ev.e){const q=window.PaintGame.stormAt(ev,evT),R=C.EVENT.STORM.R,x=q.x,y=q.y,cy=y-92,S=1.5;g.save();
      // where it washes: a dark wet patch with a soft edge
      const wet=g.createRadialGradient(x,y,R*0.2,x,y,R*1.1);wet.addColorStop(0,'rgba(20,30,70,.38)');wet.addColorStop(1,'rgba(20,30,70,0)');g.fillStyle=wet;g.beginPath();g.ellipse(x,y,R*1.15,R*0.8,0,0,TAU);g.fill();
      if(IMG['storm-cloud']){stormPic(g,x,y,R,t,ev);g.restore();}else{
      // slanted rain from the cloud to the ground, splashes where it lands
      g.strokeStyle='rgba(170,215,255,.85)';g.lineWidth=2;g.lineCap='round';g.beginPath();
      for(let i=0;i<26;i++){const ox=((hash(i*7+3)%1000)/1000-0.5)*R*1.7,k=((t/260)+(hash(i*11+1)%1000)/1000)%1,yy=cy+20+k*(y+R*0.5-cy-20);g.moveTo(x+ox-k*10,yy);g.lineTo(x+ox-k*10-5,yy+16);}
      g.stroke();g.strokeStyle='rgba(200,230,255,.7)';g.lineWidth=1.5;
      for(let i=0;i<8;i++){const a=(hash(i*5+9)%1000)/1000*TAU,d=(hash(i*3+4)%1000)/1000*R*0.8,s=((t/300)+i/8)%1;g.globalAlpha=1-s;g.beginPath();g.ellipse(x+Math.cos(a)*d,y+Math.sin(a)*d*0.6,3+s*8,1.5+s*3,0,0,TAU);g.stroke();}
      g.globalAlpha=1;
      // lightning: a few times a second-ish, a jagged bolt to the ground and a flash in the cloud
      const cyc=Math.floor(t/380),ph=t%380,bolt=hash(cyc+ev.s)%6!==0&&ph<170;
      if(bolt){const nb=hash(cyc*7+1)%2?2:1;for(let j=0;j<nb;j++){const bx=x+((hash(cyc*13+j*97)%100)/100-0.5)*R*1.6,pts=[[bx,cy+14]];let px=bx;for(let k=1;k<=7;k++){px+=((hash(cyc*31+k+j*53)%100)/100-0.5)*34;pts.push([px,cy+14+k*(y+R*0.3-cy-14)/7]);}
        g.globalAlpha=1-ph/170;g.lineJoin='round';for(const [w,c] of [[14,'rgba(255,240,140,.35)'],[6,'#ffe14d'],[2.5,'#fff']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();pts.forEach(([a,b],k)=>k?g.lineTo(a,b):g.moveTo(a,b));g.stroke();}
        g.fillStyle='rgba(255,250,200,.55)';g.beginPath();g.ellipse(pts[7][0],pts[7][1],26,10,0,0,TAU);g.fill();}g.globalAlpha=1;}
      // the cloud: dark puffs with a lighter top, a soft shadow under it
      const puffs=[[-48,8,30],[-22,-12,36],[12,-20,42],[44,-4,32],[60,12,24],[-62,16,22],[0,10,34],[28,14,30]].map(a=>a.map(v=>v*S)),bob=Math.sin(t/400)*3;
      g.fillStyle='rgba(10,12,30,.35)';for(const [dx,dy,r] of puffs){g.beginPath();g.arc(x+dx+4,cy+dy+bob+8,r,0,TAU);g.fill();}
      g.strokeStyle='#1b1830';g.lineWidth=4;for(const [dx,dy,r] of puffs){g.beginPath();g.arc(x+dx,cy+dy+bob,r,0,TAU);g.stroke();}
      for(const [dx,dy,r] of puffs){const cg=g.createRadialGradient(x+dx-r*0.3,cy+dy+bob-r*0.4,r*0.1,x+dx,cy+dy+bob,r);
        cg.addColorStop(0,bolt?'#fff7c8':'#8f97c2');cg.addColorStop(0.55,bolt?'#9aa3d6':'#565f8e');cg.addColorStop(1,'#353c63');g.fillStyle=cg;g.beginPath();g.arc(x+dx,cy+dy+bob,r,0,TAU);g.fill();}
      // little angry eyes, it's a mean cloud
      g.fillStyle='#fff';g.strokeStyle='#1b1830';g.lineWidth=2.5;for(const s of [-1,1]){g.beginPath();g.ellipse(x+s*20,cy+3+bob,9,10,0,0,TAU);g.fill();g.stroke();g.fillStyle='#1b1830';g.beginPath();g.arc(x+s*19,cy+6+bob,4.5,0,TAU);g.fill();g.fillStyle='#fff';
        g.beginPath();g.moveTo(x+s*8,cy-11+bob);g.lineTo(x+s*32,cy-5+bob);g.stroke();}
      g.restore();}}
    // the countdown (and what is coming) in the middle of the yard
    if(ct<ev.s){const n=Math.ceil((ev.s-ct)/1000),x=OX+C.AW/2,y=OY+C.AH/2;g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
      g.font='900 44px "ZCOOL QingKe HuangYou","Noto Sans SC",system-ui,sans-serif';g.lineWidth=8;g.strokeStyle='#1b1830';g.fillStyle='#fff';g.strokeText(EV_NAME[ev.k],x,y-50);g.fillText(EV_NAME[ev.k],x,y-50);
      g.font='900 90px "Rubik","Noto Sans SC",system-ui,sans-serif';g.fillStyle='#ffd21a';g.lineWidth=10;g.strokeText(String(n),x,y+30);g.fillText(String(n),x,y+30);g.restore();}
  }

  /* the storm from above (Codex's pictures): two cloud frames turning slowly and fading into each other, rain drops
     hitting the ground under it, lightning now and then: a bolt, the cloud lit from inside, the whole yard flashing */
  function stormPic(g,x,y,R,t,ev){
    const W=R*5.2,a=t/5200,k=0.5+0.5*Math.sin(t/900);
    // raindrops seen from above: little rings popping on the ground under the cloud
    g.strokeStyle='rgba(210,230,255,.75)';g.lineWidth=1.4;
    for(let i=0;i<22;i++){const s=((t/420)+(hash(i*17+5)%1000)/1000)%1,an=(hash(i*5+9)%1000)/1000*TAU,d=Math.sqrt((hash(i*3+4)%1000)/1000)*R*1.25,
      cyc=Math.floor((t/420)+(hash(i*17+5)%1000)/1000),j=(hash(cyc*31+i)%100)/100*TAU;g.globalAlpha=0.9*(1-s);g.beginPath();
      g.ellipse(x+Math.cos(an+j)*d,y+Math.sin(an+j)*d*0.8,2+s*7,1+s*3,0,0,TAU);g.stroke();}
    g.globalAlpha=1;
    const cyc=Math.floor(t/600),ph=t%600,bolt=hash(cyc+ev.s)%3===0&&ph<170,fl=bolt?1-ph/170:0;
    const draw=(key,al,rot)=>{const im=IMG[key];if(!im)return;g.save();g.globalAlpha=al;g.translate(x,y);g.rotate(rot);g.drawImage(im,-W/2,-W/2,W,W);g.restore();};
    draw('storm-cloud',IMG['storm-cloud-2']?1-k*0.6:1,a);draw('storm-cloud-2',k*0.6+0.0,-a*0.8+1.3);
    // darker: the cloud drawn once more, a little smaller, so its middle is thick and dark
    g.save();g.globalCompositeOperation='multiply';g.scale(1,1);draw('storm-cloud',0.75,a+0.7);g.restore();
    if(fl){draw('storm-glow',fl,a);
      const bi=IMG['storm-bolt'];if(bi){const nb=1;for(let j=0;j<nb;j++){const bx=x+((hash(cyc*13+j*97)%100)/100-0.5)*R*1.4,by=y+((hash(cyc*29+j*41)%100)/100-0.5)*R*0.9,h=R*2.2,r=((hash(cyc*3+j)%100)/100-0.5)*0.6;
        g.save();g.globalAlpha=fl;g.translate(bx,by);g.rotate(r);g.drawImage(bi,-h/6,-h/2,h/3,h);g.restore();}}
      // the whole yard lights up for a moment
      g.save();g.globalAlpha=fl*0.28;g.fillStyle='#eef2ff';g.fillRect(OX,OY,C.AW,C.AH);g.restore();}
  }

  /* ── One frame. st: {grid, ver, nt, players:[{id,name,team,seq,x,y,fx,fy,mv,paint,painting,away}], fx, ct}
     opt: {top, padR, me (my id), scale (labels)} ── */
  function render(ctx,w,h,dpr,st,now,opt={}){
    const v=viewport(w,h,opt),k=v.k;VK=k;
    if(opt.shake){let s=0;for(const f of st.fx||[])if(f.k==='bomb'){const age=st.ct-f.at;if(age>=0&&age<320)s=Math.max(s,(1-age/320)*7);}
      if(s){v.ox+=(Math.random()-0.5)*2*s*k;v.oy+=(Math.random()-0.5)*2*s*k;}}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#3d3550';ctx.fillRect(0,0,w,h);
    ctx.drawImage(background(k,dpr).cv,v.ox,v.oy,W*k,H*k);
    ctx.setTransform(dpr*k,0,0,dpr*k,dpr*v.ox,dpr*v.oy);
    ctx.imageSmoothingEnabled=true;
    // (only inside the yard: the blobs reach a little past the edge cells)
    ctx.save();ctx.beginPath();ctx.rect(OX,OY,C.AW,C.AH);ctx.clip();
    ctx.globalAlpha=0.93;ctx.drawImage(paintLayer(st.grid),OX,OY,C.AW,C.AH);ctx.globalAlpha=1;ctx.restore();
    // the crates and pads over the paint: only their own little pieces of the picture
    ctx.setTransform(dpr,0,0,dpr,0,0);const ov=overlay(k,dpr,st.nt===3?3:2).cv,sk=k*dpr;
    for(const [x,y,w,h] of overRects(st.nt===3?3:2))ctx.drawImage(ov,x*sk,y*sk,w*sk,h*sk,v.ox+x*k,v.oy+y*k,w*k,h*k);
    ctx.setTransform(dpr*k,0,0,dpr*k,dpr*v.ox,dpr*v.oy);
    const t=now;
    evUnder(ctx,st.ev,st.ct,now);
    drawSlime(ctx,st.slime,st.ct);
    drawOrbs(ctx,st.orbs,t);
    if(t-lastMist>50){lastMist=t;for(const p of st.players)if(p.painting&&(p.id===opt.me||Math.random()<0.6))puff(p,t);}
    drawMist(ctx,t);
    const list=st.players.slice().sort((a,b)=>a.y-b.y);
    const me=list.find(p=>p.id===opt.me);if(me)marker(ctx,me,t);
    if(opt.aim){const q=list.find(p=>p.id===opt.aim);if(q){const b=0.65+0.35*Math.sin(t/110),z=big();ctx.save();ctx.globalAlpha=b;
      ctx.strokeStyle='#fff';ctx.lineWidth=7*z;ctx.beginPath();ctx.ellipse(q.x,q.y+12,24*z,10*z,0,0,TAU);ctx.stroke();
      ctx.strokeStyle='#ff2e4d';ctx.lineWidth=4*z;ctx.setLineDash([8*z,5*z]);ctx.lineDashOffset=t/25;ctx.stroke();ctx.restore();}}
    for(const p of list)if(p.pw||p.stun||p.goo)aura(ctx,p,t);
    for(const p of list)sprayer(ctx,p,t);
    effects(ctx,st.fx||[],st.ct);
    for(const f of st.fx||[]){const age=st.ct-f.at;if(age>=0&&age<1200)powerFx(ctx,f,age,list);}
    evOver(ctx,st.ev,st.ct,st.evT??st.ct,now);
    for(const p of list)label(ctx,p,k,p.id===opt.me,opt.scale||1,dpr);
    // (and a red arrow over the head of the one my knock would hit)
    if(opt.aim){const q=list.find(p=>p.id===opt.aim);if(q){const z=big(),b=Math.sin(t/120)*3,y=q.y-(IMG['p-pink-d0']?58:50)-z*4+b;ctx.fillStyle='#ff2e4d';ctx.strokeStyle='#fff';ctx.lineWidth=2.2;
      ctx.beginPath();ctx.moveTo(q.x-8*z,y-9*z);ctx.lineTo(q.x+8*z,y-9*z);ctx.lineTo(q.x,y);ctx.closePath();ctx.fill();ctx.stroke();}}
    if(me){const b=Math.sin(t/180)*2.5;ctx.fillStyle='#ffe14d';ctx.strokeStyle=OUT;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(me.x-6,me.y-62+b);ctx.lineTo(me.x+6,me.y-62+b);ctx.lineTo(me.x,me.y-54+b);ctx.closePath();ctx.fill();ctx.stroke();}
    ctx.setTransform(1,0,0,1,0,0);
    return v;
  }

  /* A big sprayer for the waiting screen and the results (walking on the spot, spraying). */
  function preview(cv,team,seq,now,o={}){
    // (its size on screen only; a hidden one (0×0) is not drawn: sizing it from its own pixels made it double every frame
    //  on phones that draw 2–3 pixels a point — Night Heist's lag)
    const dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return false;
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
    const pics=!!IMG['p-pink-d0'],g=cv.getContext('2d'),T=C.TEAMS[team]||C.TEAMS[0],k=Math.min(w,h)/(pics?64:48),up=pics?13*k:0;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
    // a splat of the team's colour under the sprayer
    g.save();g.translate(w/2,h/2+k*12+up);g.scale(k,k);g.fillStyle=T.color;g.beginPath();g.ellipse(0,0,20,8,0,0,TAU);g.fill();
    for(let i=0;i<9;i++){const a=i*0.7+1,d=19+(i%3)*3;g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d*0.4,1.6+(i%2),0,TAU);g.fill();}g.restore();
    g.save();g.translate(w/2,h/2+up);g.scale(k,k);
    const a=o.still?0:now/900,p={x:0,y:0,team,seq,name:'',mv:!o.still,fx:Math.cos(a)>0?1:-1,fy:pics?0:0.35,paint:1};
    sprayer(g,p,now);g.restore();
    if(!o.still&&Math.random()<0.5){const n=nozzle({...p,x:0,y:0});g.save();g.translate(w/2,h/2+up);g.scale(k,k);g.globalAlpha=0.5;g.fillStyle=T.light;
      for(let i=0;i<3;i++){g.beginPath();g.arc(n.x+p.fx*(4+Math.random()*10),n.y+(Math.random()-0.5)*8,1+Math.random()*2.5,0,TAU);g.fill();}g.restore();}
  }

  function drawOrbIcon(cv,k){
    if(!cv)return;const g=cv.getContext('2d'),s=cv.width;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,s,s);
    const im=IMG['orb-'+k];if(im){g.drawImage(im,0,0,s,s);return;}
    g.translate(s/2,s/2);g.scale(s/40,s/40);g.fillStyle=POWER_COL[k]||'#fff';g.strokeStyle=OUT;g.lineWidth=2.6;g.beginPath();g.arc(0,0,17,0,TAU);g.fill();g.stroke();
    g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(-5,-6,5,0,TAU);g.fill();orbIcon(g,k);g.setTransform(1,0,0,1,0,0);
  }
  root.PaintStage={render,viewport,preview,sprayer,background,overlay,paintLayer,drawOrbIcon,drawKnockIcon,ART_FILES,POWER_COL,get art(){return artVer;}};
})(globalThis);
