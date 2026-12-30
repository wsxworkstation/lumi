/* 第 13 楼: the first-person picture, plain WebGL (no library). One shader: a torch, up to six small lights, fog, grain.
   Walls and floors are built once per floor; toys and dolls are flat pictures (art.js) that turn to the student.
   World: x = map x, z = map y, y = up; one map cell = 1. */
(() => {
  'use strict';
  const A=window.Floor13Art,EYE=.62;
  const VS=`attribute vec3 p;attribute vec2 t;attribute vec3 n;uniform mat4 vp;uniform vec4 bill;uniform vec3 size;uniform vec2 rt;varying vec2 uv;varying vec3 w,nn;
void main(){vec3 q=p;if(size.z>.5){q=vec3(bill.x+rt.x*p.x*size.x,bill.y+p.y*size.y,bill.z+rt.y*p.x*size.x);}w=q;uv=t;nn=n;gl_Position=vp*vec4(q,1.);}`;
  const FS=`precision mediump float;varying vec2 uv;varying vec3 w,nn;uniform sampler2D tex;uniform vec3 cam,dir,amb,fog;uniform vec4 lp[6];uniform vec3 lc[6];uniform vec4 mode;uniform vec2 res;uniform float torch,time,danger;
void main(){vec4 c=texture2D(tex,uv);if(mode.x>1.5){gl_FragColor=vec4(c.rgb*mode.w*c.a,1.);return;}if(c.a<.35)discard;
vec3 d=w-cam;float l=length(d);vec3 v=d/l;bool flat_=mode.x>.5;vec3 e=amb;
float cone=smoothstep(.80,.965,dot(v,dir)),face=flat_?.95:max(dot(nn,-v),.0)*.8+.2;
e+=vec3(1.,.93,.76)*torch*(cone*1.6+smoothstep(.45,.95,dot(v,dir))*.22)*face/(1.+.13*l*l);
if(mode.y>0.)e+=vec3(1.,.96,.85)*torch*mode.y*pow(max(dot(nn,-v),0.),30.)*cone;
for(int i=0;i<6;i++){vec3 q=lp[i].xyz-w;float r=length(q);float k=flat_?.8:max(dot(nn,q/r),0.)*.75+.25;e+=lc[i]*k/(1.+lp[i].w*r*r);}
e=mix(e,vec3(1.),mode.z);vec3 o=c.rgb*e;o=mix(fog,o,exp(-l*.13));
o=o*1.25/(o*.45+.9);vec2 s=gl_FragCoord.xy/res-.5;float g=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);
o+=(g-.5)*.05;o*=1.-dot(s,s)*.75;o.r+=danger*dot(s,s)*1.1;gl_FragColor=vec4(o,1.);}`;

  function create(cv){
    const gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o;};
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
    const U=n=>gl.getUniformLocation(pr,n),u=Object.fromEntries(['vp','bill','size','rt','cam','dir','amb','fog','lp','lc','mode','res','torch','time','danger'].map(n=>[n,U(n)]));
    ['p','t','n'].forEach((n,i)=>{});const at=['p','t','n'].map(n=>gl.getAttribLocation(pr,n));
    gl.enable(gl.DEPTH_TEST);
    const texture=(c,keep)=>{const t=keep||gl.createTexture(),pow=v=>(v&(v-1))===0,mip=!keep&&pow(c.width)&&pow(c.height);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
      if(!keep){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);const wr=mip?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);if(mip)gl.generateMipmap(gl.TEXTURE_2D);}return t;};
    const mesh=a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return {b,n:a.length/8};};
    const quad=(o,a,b,c,d,n,u0=0,v0=0,u1=1,v1=1)=>{const P=(q,s,t)=>o.push(...q,s,t,...n);P(a,u0,v0);P(b,u1,v0);P(c,u1,v1);P(a,u0,v0);P(c,u1,v1);P(d,u0,v1);};   // a b along the bottom, c d along the top
    const bind=m=>{gl.bindBuffer(gl.ARRAY_BUFFER,m.b);at.forEach((l,i)=>{if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,[3,2,3][i],gl.FLOAT,false,32,[0,12,20][i]);});};
    const unit=(()=>{const o=[];quad(o,[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0],[0,0,1]);return mesh(o);})(),flip=(()=>{const o=[];quad(o,[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0],[0,0,1],0,1,1,0);return mesh(o);})();

    /* pictures that never change */
    const FW=384,FH=512,FK=430,figs={},still=(k,f)=>figs[k]||(figs[k]=texture(f()));
    const drawFig=(g,k,t,o,k2=1)=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,FW,FH);g.translate(FW/2,FH-22);g.scale(FK*k2,FK*k2);A.figure(g,k,t,o);};
    const figure=(k,t,o,k2)=>{const c=A.mk(FW,FH);drawFig(c.getContext('2d'),k,t,o,k2);return c;};
    const live=A.mk(FW,FH),lg=live.getContext('2d'),liveTex=texture(live);let liveAt=-1e9;
    const glowC=(()=>{const c=A.mk(64,64),g=c.getContext('2d'),l=g.createRadialGradient(32,32,0,32,32,31);l.addColorStop(0,'rgba(255,255,255,1)');l.addColorStop(.25,'rgba(255,255,255,.55)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(0,0,64,64);return c;})();
    const tint=(name,col)=>still('glow'+name,()=>{const c=A.mk(64,64),g=c.getContext('2d');g.drawImage(glowC,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,64,64);return c;});
    const lamp=()=>still('lamp',()=>{const c=A.mk(64,64),g=c.getContext('2d');g.fillStyle='#5a4a3a';g.fillRect(0,0,64,64);g.fillStyle='#fff3cf';g.beginPath();g.arc(32,32,26,0,7);g.fill();return c;});
    const sign=(zh,en,arrow)=>still('sign'+zh+arrow,()=>{const c=A.mk(256,128),g=c.getContext('2d');g.fillStyle='#152a1c';g.fillRect(0,0,256,128);g.strokeStyle='#8dffb0';g.lineWidth=6;g.strokeRect(6,6,244,116);g.fillStyle='#a9ffc4';g.textAlign='center';g.font='900 54px "Noto Sans SC",sans-serif';g.fillText((arrow<0?'← ':'')+zh+(arrow>0?' →':''),128,70);g.font='700 26px Georgia';g.fillText(en,128,106);return c;});
    const doorTex=()=>still('door',()=>{const c=A.mk(512,512),g=c.getContext('2d');g.drawImage(A.door(170,-1),0,0,256,512);g.drawImage(A.door(170,1),256,0,256,512);return c;});

    let W=null;   // the floor we are on
    function build(L){
      if(W){for(const m of W.meshes)gl.deleteBuffer(m.m.b);for(const t of W.tex)gl.deleteTexture(t);}
      const k=L.kind,T=A.LOOK[k],H=T.h,G={},out=n=>G[n]||(G[n]=[]),R=A.rnd(L.lx*7+L.parts.length+Math.floor(L.spawn.x*31)),lowH=k==='rabbit'?1.45:.86,LH=1.28;
      const at=(x,y)=>L.g[y]?.[x]??1,gate=(x,y)=>L.gates.some(q=>q.y===y&&(q.x===x||q.x+1===x));
      const N=[[0,-1,0,0],[1,0,0,0],[0,1,0,0],[-1,0,0,0]];
      for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){
        const c=at(x,y),lift=y===L.ly;if(c===1)continue;
        const top=lift?LH:H;quad(out(lift?'lift':'floor'),[x,0,y+1],[x+1,0,y+1],[x+1,0,y],[x,0,y],[0,1,0]);quad(out(lift?'lift':'ceil'),[x,top,y],[x+1,top,y],[x+1,top,y+1],[x,top,y+1],[0,-1,0]);
        if(c===2){const hub=L.hub&&L.hub[0]===x&&L.hub[1]===y,h=hub?H:lowH;if(!hub)quad(out('top'),[x,h,y+1],[x+1,h,y+1],[x+1,h,y],[x,h,y],[0,1,0]);const m=hub?'poster':'crate'+(k==='rabbit'?'':(x*3+y)%3);
          for(const [dx,dy] of N)if(at(x+dx,y+dy)!==2){const [a,b]=side(x,y,dx,dy);quad(out(m),[a[0],0,a[1]],[b[0],0,b[1]],[b[0],h,b[1]],[a[0],h,a[1]],[dx,0,dy]);}
          if(!hub)for(const [dx,dy] of N)if(at(x+dx,y+dy)===1){const [b,a]=side(x,y,dx,dy);quad(out('wall'),[a[0],h,a[1]],[b[0],h,b[1]],[b[0],H,b[1]],[a[0],H,a[1]],[-dx,0,-dy],0,h/H,1,1);}   // the wall above a crate
          continue;}
        for(const [dx,dy] of N)if(at(x+dx,y+dy)===1){const [b,a]=side(x,y,dx,dy),lk=L.lockers.some(q=>Math.floor(q.x)===x&&Math.floor(q.y)===y&&q.dx===dx&&q.dy===dy),r=R(),m=lift?'lift':lk?'wall':r<.36?'shelf':r<.46?'poster':r<.75?'wall':'wall2';
          quad(out(m),[a[0],0,a[1]],[b[0],0,b[1]],[b[0],top,b[1]],[a[0],top,a[1]],[-dx,0,-dy]);}
        if(lift)quad(out('wall'),[x,LH,y],[x+1,LH,y],[x+1,H,y],[x,H,y],[0,0,-1],0,LH/H,1,1);
      }
      function side(x,y,dx,dy){return dx===1?[[x+1,y+1],[x+1,y]]:dx===-1?[[x,y],[x,y+1]]:dy===1?[[x,y+1],[x+1,y+1]]:[[x+1,y],[x,y]];}
      for(const q of L.lockers){const cx=q.x+q.dx*.42,cy=q.y+q.dy*.42,px=-q.dy,py=q.dx,w=.36,d=.08,fx=cx-q.dx*d,fy=cy-q.dy*d,h=1.12,P=(s,o,z)=>[(o?cx+q.dx*d:fx)+px*w*s,z,(o?cy+q.dy*d:fy)+py*w*s];
        quad(out('cupboard'),P(-1,0,0),P(1,0,0),P(1,0,h),P(-1,0,h),[-q.dx,0,-q.dy]);for(const s of [-1,1])quad(out('top'),P(s,0,0),P(s,1,0),P(s,1,h),P(s,0,h),[px*s,0,py*s]);quad(out('top'),P(-1,0,h),P(1,0,h),P(1,1,h),P(-1,1,h),[0,1,0]);}
      for(const q of L.lamps)quad(out('lamp'),[q.x-.13,H-.01,q.y-.13],[q.x+.13,H-.01,q.y-.13],[q.x+.13,H-.01,q.y+.13],[q.x-.13,H-.01,q.y+.13],[0,-1,0]);
      quad(out('lamp'),[L.lx+.36,LH-.01,L.ly+.4],[L.lx+.64,LH-.01,L.ly+.4],[L.lx+.64,LH-.01,L.ly+.68],[L.lx+.36,LH-.01,L.ly+.68],[0,-1,0]);
      if(L.hub){const [x,y]=[L.hub[0]+.5,L.hub[1]+.5],r=2.3;for(let i=0;i<20;i++){const a=i*Math.PI/10,b=a+Math.PI/10,o=out(i%2?'stripeA':'stripeB');o.push(...tri([x,H-.05,y],[x+Math.cos(a)*r,H-.55,y+Math.sin(a)*r],[x+Math.cos(b)*r,H-.55,y+Math.sin(b)*r],[0,-1,0]));}}
      function tri(a,b,c,n){return [...a,.5,.5,...n,...b,.2,.2,...n,...c,.8,.2,...n];}
      const tex=[],meshes=[],solid=c=>{const q=A.mk(4,4),g=q.getContext('2d');g.fillStyle=c;g.fillRect(0,0,4,4);return q;};
      for(const [n,a] of Object.entries(G)){let t;if(n==='lamp')t=lamp();else{const v=n.match(/(\D+)(\d?)/);t=texture(n==='stripeA'?solid('#d9545a'):n==='stripeB'?solid('#f3e2ba'):A.surface(k,v[1],+v[2]+1+(L.lx%3)));tex.push(t);}meshes.push({n,t,m:mesh(a),spec:k==='mimic'&&(n==='wall'||n==='wall2')?1.6:0});}
      const gt=texture(A.surface(k,'gate'));tex.push(gt);
      // toys lying about, close to the walls
      const litter=[];for(const [x,y] of L.cells){if(R()<.42){const d=N.filter(([a,b])=>at(x+a,y+b)!==0&&!gate(x+a,y+b)),o=d[Math.floor(R()*d.length)];if(o&&!L.lockers.some(q=>Math.floor(q.x)===x&&Math.floor(q.y)===y))litter.push({x:x+.5+o[0]*.38+(o[0]?0:R()*.5-.25),y:y+.5+o[1]*.38+(o[1]?0:R()*.5-.25),t:Math.floor(R()*9),s:.3+R()*.14});}}
      W={L,T,H,LH,G,tex,meshes,gt,litter,dyn:null,mt:liveTex};liveAt=-1e9;
    }
    const toyTex=i=>still('toy'+i+W.L.kind,()=>{const c=A.mk(128,128),g=c.getContext('2d');g.translate(64,122);g.scale(330,330);A.toy(g,W.T.toys[i%3],A.rnd(i*13+3));return c;});

    const vp=new Float32Array(16);
    function camera(x,y,z,a,pitch,roll,fov,asp){
      const f=1/Math.tan(fov/2),n=.04,q=40,cp=Math.cos(pitch),sp=Math.sin(pitch),ca=Math.cos(a),sa=Math.sin(a),F=[ca*cp,sp,sa*cp];let Rt=[-sa,0,ca],Up=[-ca*sp,cp,-sa*sp];
      if(roll){const c=Math.cos(roll),s=Math.sin(roll),r=Rt.map((v,i)=>v*c+Up[i]*s);Up=Up.map((v,i)=>v*c-Rt[i]*s);Rt=r;}
      const V=[Rt,Up,F.map(v=>-v)],e=[x,y,z],sc=[f/asp,f,(q+n)/(n-q),0],d=V.map(r=>-(r[0]*e[0]+r[1]*e[1]+r[2]*e[2]));
      for(let c=0;c<4;c++){const v=c<3?V.map(r=>r[c]):d;vp[c*4]=sc[0]*v[0];vp[c*4+1]=sc[1]*v[1];vp[c*4+2]=sc[2]*v[2]+(c===3?2*q*n/(n-q):0);vp[c*4+3]=-v[2];}
      return F;
    }
    let last=null;
    function draw(run,o){   // o: clock, shake, danger, mild, light (0…1 the lights work), fov, w, h
      const s=run.s,p=s.p||run.p,L=s.L,m=s.m,t=o.clock;if(W?.L!==L)build(L);const {T,H,LH}=W;
      gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.02,.01,.02,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const bob=Math.sin(p.step*Math.PI/.62)*.018*(p.moving?1:0),hx=p.hid?p.hid.dx*.3:0,hy=p.hid?p.hid.dy*.3:0,sx=(Math.random()-.5)*o.shake*.006;
      const cx=p.x+hx+sx,cz=p.y+hy,cy=EYE+bob+(Math.random()-.5)*o.shake*.006,F=camera(cx,cy,cz,p.a,p.pitch+Math.sin(t/900)*.004,(Math.random()-.5)*o.shake*.004,o.fov,cv.width/cv.height);
      const rt=[-Math.sin(p.a),Math.cos(p.a)];last={cx,cy,cz};
      gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform3f(u.cam,cx,cy,cz);gl.uniform3f(u.dir,F[0]+Math.sin(t/700)*.02,F[1]-.06,F[2]+Math.cos(t/620)*.02);gl.uniform2f(u.rt,rt[0],rt[1]);gl.uniform2f(u.res,cv.width,cv.height);
      gl.uniform1f(u.time,t%1000);gl.uniform1f(u.danger,o.danger);gl.uniform1f(u.torch,p.torch&&!p.hid?(o.light<.5&&Math.sin(t/23)>0?.25:1.15+.17*s.power):0);
      const a=T.amb*(o.mild?1.3:.62)*(p.hid?2.6:p.torch?1:1.35);gl.uniform3f(u.amb,a*(.75+T.light[0]*.35),a*(.75+T.light[1]*.35),a*(.95+T.light[2]*.35));gl.uniform3f(u.fog,.028*(1+T.light[0]),.022*(1+T.light[1]),.032*(1+T.light[2]));
      const li=[{x:L.lx+.5,y:LH-.15,z:L.ly+.5,c:[1,.75,.45],k:.95,q:1.5}];
      for(const q of L.lamps)li.push({x:q.x,y:H-.15,z:q.y,c:T.light,k:(q.f&&Math.sin(t/90+q.x*9)+Math.sin(t/37+q.y*5)>1.1?.08:1)*(o.light<.5?.06:.7),q:1.25});
      for(const q of L.parts)if(!q.got)li.push({x:q.x,y:.5,z:q.y,c:[1,.75,.3],k:.75,q:2.4});
      if(L.kind==='dancer')li.push({x:7.5,y:1.5,z:7.5,c:s.music?[1,.8,.5]:[.4,.1,.15],k:1.5,q:.35});if(L.kind==='king')li.push({x:m.x,y:1,z:m.y,c:[1,.25,.1],k:m.st==='hide'?0:.9,q:.8});
      li.forEach(q=>q.d=Math.hypot(q.x-cx,q.z-cz));li.sort((a,b)=>a.d-b.d);const lp=[],lc=[];for(let i=0;i<6;i++){const q=li[i]||{x:0,y:0,z:0,c:[0,0,0],k:0,q:1};lp.push(q.x,q.y,q.z,q.q);lc.push(q.c[0]*q.k,q.c[1]*q.k,q.c[2]*q.k);}gl.uniform4fv(u.lp,lp);gl.uniform3fv(u.lc,lc);
      gl.disable(gl.BLEND);gl.uniform3f(u.size,1,1,0);
      const put=(me,tx,a,b,c,d)=>{gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform4f(u.mode,a,b,c,d);bind(me);gl.drawArrays(gl.TRIANGLES,0,me.n);};
      for(const q of W.meshes)put(q.m,q.t,0,q.spec,q.n==='lamp'?.9:0,1);
      // sliding doors: the lift, and the gates of floor 1
      const dyn=[],dy2=[],sl=(o,x,w,z,h,d)=>{for(const k of [0,1]){const e=w/2,off=e*(1-d)*.97,x0=k?x+e+off:x-off,x1=x0+e,u0=k?.5:0;quad(o,[x0,0,z],[x1,0,z],[x1,h,z],[x0,h,z],[0,0,p.y>z?1:-1],u0,0,u0+.5,1);}};
      sl(dyn,L.lx,1,L.ly+.015,LH,s.d);for(const q of L.gates)if(q.d>0||!q.broken)sl(dy2,q.x,2,q.y+.5,1.6,Math.max(.04,q.shut?1:q.d));
      const du=(o,tx)=>{if(!o.length)return;const b=mesh(o);put(b,tx,0,0,0,1);gl.deleteBuffer(b.b);};du(dyn,doorTex());du(dy2,W.gt);
      // flat pictures that face the student
      const list=[],add=(x,y,z,w,h,tx,o={})=>list.push({x,y,z,w,h,tx,d:Math.hypot(x-cx,z-cz),...o});
      add(L.lx+.5,LH+.03,L.ly-.03,.46,.22,sign('电梯','LIFT',0),{glow:.9});
      if(L.kind==='king')for(const q of L.gates){add(q.x+1,1.62,q.y+.9,.7,.34,sign('出口','EXIT',0),{glow:1});}
      for(const q of W.litter)add(q.x,0,q.y,q.s,q.s,toyTex(q.t));
      for(const q of L.parts)if(!q.got){const y=.36+Math.sin(t/420+q.i)*.05;add(q.x,y,q.y,.34,.34,still('part'+q.i,()=>A.part3(q.i)),{glow:.75});add(q.x,y-.2,q.y,.75,.75,tint('gold','#a86a1c'),{add:.55});}
      for(const q of L.dolls)if(!q.got)add(q.x,0,q.y,.62*FW/FK,.62*FH/FK,still('doll'+q.look,()=>figure('guest',650,{look:q.look})));
      if(L.hub)for(let i=0;i<6;i++){const a=i*Math.PI/3+t/(s.music?2600:9e9)+(s.music?0:W.spin||0);if(s.music)W.spin=t/2600;const b=i*Math.PI/3+(W.spin||0);add(7.5+Math.cos(b)*1.75,.18+Math.sin((W.spin||0)*9+i)*.12,7.5+Math.sin(b)*1.75,.88,1.1,still('horse'+i,()=>A.horse(i)));}
      if(m.st!=='hide'&&s.ph!=='shut'){
        const king=L.kind==='king',size=king?1.5:{bear:1.12,wood:1.2,rabbit:.98,dancer:1.15,arm:1.3,mimic:m.st==='doll'?.62:1.2}[m.k],k2=king?.82:m.k==='wood'?.94:m.k==='arm'?.98:1,w=size*FW/(FK*k2),h=size*FH/(FK*k2);
        const dist=Math.hypot(m.x-cx,m.y-cz),up=m.z>.5;
        if(dist<13&&t-liveAt>(dist<3?33:66)){liveAt=t;const run2=m.st==='chase',o2={king,run:run2,rear:m.st==='rear'||m.st==='sniff',look:m.look,odd:m.k==='mimic'?m.odd:null,walk:run2&&m.k==='mimic',step:m.k==='wood'?Math.floor(m.hop*1.7):0,hush:m.k==='dancer'&&!s.music};drawFig(lg,king?'king':m.k,m.k==='mimic'&&!run2?650:run2&&m.k!=='bear'?t*2.4:t,o2,k2);texture(live,liveTex);}
        const run3=m.st==='chase'?Math.abs(Math.sin(m.hop*4))*.05:0,y=up?H-h*.86:m.z*(H-1)+run3;
        const ox=p.hid?p.hid.dx*.28:0,oy=p.hid?p.hid.dy*.28:0;add(m.x-ox,y,m.y-oy,w,h,liveTex,{flip:up});   // from inside a cupboard it passes a little further off
        const eye={bear:[.72,.1,'#ff5a26'],rabbit:[.62,.085,'#bcd8ff'],king:[.74,.12,'#ff4a1c']}[king?'king':m.k];
        if(eye&&(m.k==='rabbit'||m.st==='chase'||m.st==='rear'||king)&&t%2700>120)for(const e of [-1,1])add(m.x-ox+rt[0]*e*eye[1]*size,y+eye[0]*size-.07,m.y-oy+rt[1]*e*eye[1]*size,.17,.17,tint(m.k,eye[2]),{add:.9,near:.03});
      }
      list.sort((a,b)=>b.d-a.d);
      for(const q of list){if(q.d>16)continue;if(q.add){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);}else{gl.disable(gl.BLEND);gl.depthMask(true);}
        const n=q.near||0,bx=q.x+(cx-q.x)*n,bz=q.z+(cz-q.z)*n;gl.uniform4f(u.bill,bx,q.y,bz,1);gl.uniform3f(u.size,q.w,q.h,1);put(q.flip?flip:unit,q.tx,q.add?2:1,0,q.glow||0,q.add||1);}
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    return {draw,build,gl};
  }
  window.Floor13View={create};
})();
