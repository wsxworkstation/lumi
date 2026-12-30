/* 末班电梯: the first-person picture, plain WebGL (no library). The student stands in the lift and looks at the door.
   World: x = right, y = up, z = towards us; the door is the plane z = 0, the corridor goes to -z. One engine step of
   corridor is K long here. People are flat pictures (art.js) that turn to the student. */
(() => {
  'use strict';
  const A=window.LastLiftArt,K=.62,EYE=.98,CZ=1.22,LW=.86,LH=1.68,LD=3.8,DW=.56,DH=1.49,SIZE=1.28,SEG=2.25;
  const VS=`attribute vec3 p;attribute vec2 t;attribute vec3 n;uniform mat4 vp;uniform vec4 bill;uniform vec3 size;uniform vec2 rt,off;varying vec2 uv;varying vec3 w,nn;
void main(){vec3 q=p;if(size.z>.5){q=vec3(bill.x+rt.x*p.x*size.x,bill.y+p.y*size.y,bill.z+rt.y*p.x*size.x);}else q.xy+=off;w=q;uv=t;nn=n;gl_Position=vp*vec4(q,1.);}`;
  const FS=`precision mediump float;varying vec2 uv;varying vec3 w,nn;uniform sampler2D tex;uniform vec3 cam,amb,fog;uniform vec4 lp[6];uniform vec3 lc[6];uniform vec4 mode;uniform vec2 res;uniform float time,danger;
void main(){vec2 tuv=uv;if(mode.y>0.)tuv+=vec2(sin(w.z*9.+time*.0021),cos(w.x*11.+time*.0017))*.03*mode.y*mode.y;vec4 c=texture2D(tex,tuv);if(mode.x>1.5){gl_FragColor=vec4(c.rgb*mode.w*c.a,1.);return;}
bool ghost=mode.x<-.5;if(!ghost&&c.a<.35)discard;float l=length(w-cam);bool flat_=mode.x>.5;vec3 v=(w-cam)/l,e=amb;
for(int i=0;i<6;i++){vec3 q=lp[i].xyz-w;float r=length(q);float k=flat_?.8:max(dot(nn,q/r),0.)*.8+.2;e+=lc[i]*k/(1.+lp[i].w*r*r);if(mode.y>0.)e+=lc[i]*pow(max(dot(reflect(v,nn),q/r),0.),24.)*1.4*mode.y;}
if(flat_)e=mix(vec3(dot(e,vec3(.3,.59,.11))),e,.5);e=mix(e,vec3(1.),mode.z);vec3 o=mix(fog,c.rgb*e,exp(-l*.06));o=o*1.25/(o*.45+.9);
float y=dot(o,vec3(.3,.59,.11));o=max(mix(vec3(y),o,1.32),0.);o=mix(o,o*o*(3.-2.*min(o,1.)),.45)*1.12;vec2 s=gl_FragCoord.xy/res-.5;float g=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);
o+=(g-.5)*.05;o*=1.-dot(s,s)*(.7+danger*.9);o.r+=danger*dot(s,s)*1.5;gl_FragColor=vec4(o,ghost?c.a*mode.w:1.);}`;

  function create(cv){
    const gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o;};
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
    const u=Object.fromEntries(['vp','bill','size','rt','off','cam','amb','fog','lp','lc','mode','res','time','danger'].map(n=>[n,gl.getUniformLocation(pr,n)])),at=['p','t','n'].map(n=>gl.getAttribLocation(pr,n));
    gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    const texture=(c,keep)=>{const t=keep||gl.createTexture(),pow=v=>(v&(v-1))===0,mip=!keep&&pow(c.width)&&pow(c.height);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
      if(!keep){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);const wr=mip?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);if(mip)gl.generateMipmap(gl.TEXTURE_2D);}return t;};
    const mesh=a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return {b,n:a.length/8};};
    const quad=(o,a,b,c,d,n,u0=0,v0=0,u1=1,v1=1)=>{const P=(q,s,t)=>o.push(...q,s,t,...n);P(a,u0,v0);P(b,u1,v0);P(c,u1,v1);P(a,u0,v0);P(c,u1,v1);P(d,u0,v1);};   // a b along the bottom, c d along the top
    const one=(...q)=>{const o=[];quad(o,...q);return mesh(o);};
    const bind=m=>{gl.bindBuffer(gl.ARRAY_BUFFER,m.b);at.forEach((l,i)=>{if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,[3,2,3][i],gl.FLOAT,false,32,[0,12,20][i]);});};
    const unit=one([-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0],[0,0,1]),flip=one([-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0],[0,0,1],0,1,1,0);
    const pics={},still=(k,f)=>pics[k]||(pics[k]=texture(f())),art=(n,f)=>still(n+A.has(n),f);

    /* the lift itself */
    const cab=(()=>{const f=1.9;return [
      ['front',one([-LW,0,.0],[LW,0,.0],[LW,LH,.0],[-LW,LH,.0],[0,0,1])],
      ['wall',one([-LW,0,LD],[-LW,0,0],[-LW,LH,0],[-LW,LH,LD],[1,0,0],0,0,2,1)],['wall',one([LW,0,0],[LW,0,LD],[LW,LH,LD],[LW,LH,0],[-1,0,0],0,0,2,1)],['wall',one([LW,0,LD],[-LW,0,LD],[-LW,LH,LD],[LW,LH,LD],[0,0,-1])],
      ['floor',one([-LW,0,LD],[LW,0,LD],[LW,0,-.1],[-LW,0,-.1],[0,1,0])],['ceil',one([-LW,LH,0],[LW,LH,0],[LW,LH,LD],[-LW,LH,LD],[0,-1,0])]];})();
    const cabTex=n=>art('cab-'+n,()=>n==='front'?A.front():A.cabin(n));
    const door=[-1,1].map(s=>one([s<0?-DW:0,0,-.05],[s<0?0:DW,0,-.05],[s<0?0:DW,DH,-.05],[s<0?-DW:0,DH,-.05],[0,0,1],s<0?0:.5,0,s<0?.5:1,1));
    const wall=one([-1.6,0,-.34],[1.6,0,-.34],[1.6,SEG,-.34],[-1.6,SEG,-.34],[0,0,1],-.35,0,1.35,1),btn=one([.6,.72,.012],[.79,.72,.012],[.79,1.1,.012],[.6,1.1,.012],[0,0,1]);
    let number=null,numAt='';const numC=A.mk(256,96),numberMesh=one([-.27,1.505,.012],[.27,1.505,.012],[.27,1.665,.012],[-.27,1.665,.012],[0,0,1]);
    function numTex(txt,dir){   // the little screen over the door
      if(numAt!==txt+dir){numAt=txt+dir;const g=numC.getContext('2d');g.fillStyle='#170a06';g.fillRect(0,0,256,96);g.strokeStyle='#8d6630';g.lineWidth=8;g.strokeRect(4,4,248,88);g.fillStyle='#ff8a3c';g.textAlign='center';g.font='900 66px "Noto Sans SC",Georgia,sans-serif';g.fillText(txt+['',' ▼',' ▲'][dir],128,72);if(number)texture(numC,number);else number=texture(numC);}return number;}

    /* one floor */
    let F=null,rest=0;
    const kit=k=>[...['wall','floor','ceil'].map(p=>[p+'-'+k,()=>A.surface(k,p)]),['end-'+k,()=>A.endWall(k)],...A.DRESS[k].map(p=>[p,()=>A.prop(p)])],part=(k,i)=>art(...kit(k)[i]);
    function ready(k){const n=performance.now();if(n<rest)return;const q=kit(k).find(([p])=>A.has(p)&&!pics[p+true]);if(q){art(...q);rest=n+120;}}   // the next floor, one picture at a time, so the lift does not stutter when it stops
    function build(theme,L){
      if(F){for(const m of F.m)gl.deleteBuffer(m.m.b);for(const t of F.tex)gl.deleteTexture(t);}
      const T=A.LOOK[theme],{w,h,len}=T,seed=(L.seed||0)*7+3,R=A.rnd(seed),tex=[],m=[],own=c=>{const t=texture(c);tex.push(t);return t;},G=(t,o,x={})=>m.push({t,m:mesh(o),...x}),z1=-len,shiny=theme==='pool'||theme==='laundry';
      let o=[];quad(o,[-w,0,-.1],[w,0,-.1],[w,0,z1],[-w,0,z1],[0,1,0],0,0,w,len/2);G(part(theme,1),o,{wet:shiny?.3:0});
      o=[];quad(o,[-w,h,z1],[w,h,z1],[w,h,-.1],[-w,h,-.1],[0,-1,0],0,0,w,len/2);G(part(theme,2),o);
      const wt=part(theme,0),n=Math.round(len/h);for(const s of [-1,1])for(let i=0;i<n;i++){const a=-.1-(len-.1)*i/n,b=-.1-(len-.1)*(i+1)/n,p=s<0?a:b,q=s<0?b:a;o=[];quad(o,[s*w,0,p],[s*w,0,q],[s*w,h,q],[s*w,h,p],[-s,0,0]);G(wt,o);}
      o=[];quad(o,[-w,0,z1],[w,0,z1],[w,h,z1],[-w,h,z1],[0,0,1]);G(part(theme,3),o,{glow:theme==='lobby'?.8:0});
      o=[];for(const s of [-1,1])quad(o,[s<0?-w-.3:DW,0,-.1],[s<0?-DW:w+.3,0,-.1],[s<0?-DW:w+.3,h,-.1],[s<0?-w-.3:DW,h,-.1],[0,0,-1]);G(wt,o);
      // the doors on both sides; the one somebody hides behind stands a little open
      const hid=L.actors.find(a=>a.wait>0&&Math.abs(a.x)>.5),jz=3.4*K,zs=T.door?[jz,jz+1.55,jz+3.1]:[jz];
      for(const s of [-1,1])zs.forEach((z,i)=>{const open=hid&&i===0&&Math.sign(hid.x)===s,k=.36,a=-z+k,b=-z-k,p=s<0?a:b,q=s<0?b:a,x=s*(w-.012);o=[];quad(o,[x,0,p],[x,0,q],[x,1.4,q],[x,1.4,p],[-s,0,0]);G(own(A.roomDoor(String((theme==='boss'?0:3+i)*100+(s<0?1:2)+i*2+Math.floor(R()*4)*10).padStart(3,'0'),theme,open)),o);});
      if(theme==='pool'){o=[];quad(o,[.35,.012,-2.9],[w,.012,-2.9],[w,.012,z1+.2],[.35,.012,z1+.2],[0,1,0],0,0,1.5,3);const c=A.mk(128,128),g=c.getContext('2d');g.fillStyle='#0f5f78';g.fillRect(0,0,128,128);g.strokeStyle='rgba(160,240,255,.5)';g.lineWidth=3;for(let i=0;i<9;i++){g.beginPath();for(let x=0;x<=128;x+=8)g.lineTo(x,i*15+Math.sin(x/12+i)*5);g.stroke();}G(own(c),o,{wet:1,glow:.12});}
      const props=[],D=A.DRESS[theme];for(let i=0;i<7;i++){const s=i%2?1:-1,z=.95+i*(len-1.3)/7+(R()-.5)*.2,k=D[(i+Math.floor(R()*2))%D.length];if(Math.abs(z-jz)<.55&&w<1.3)continue;const sz=k==='sheet'||k==='tank'?.95:k==='table'?.8:k==='frame'?.5:.62;props.push({k,s:sz,z:-z,x:s*(w-sz*.36),y:k==='sheet'?h-1.15:k==='frame'?.85:0});}
      if(theme==='ball'||theme==='lobby')for(const z of [2,4.6])for(const x of theme==='ball'?[0]:[-.95,.95])props.push({k:'chandelier',s:1,z:-z,x,y:h-1});
      const lamps=[];for(let i=0;i<4;i++){const z=-(.75+i*(len-1)/3.4),dead=!['lobby','boss'].includes(theme)&&i>0&&R()<.3;lamps.push({x:(R()-.5)*.3,y:h-.12,z,dead,f:!dead&&R()<.45});}
      o=[];for(const q of lamps)quad(o,[q.x-.16,h-.01,q.z-.1],[q.x+.16,h-.01,q.z-.1],[q.x+.16,h-.01,q.z+.1],[q.x-.16,h-.01,q.z+.1],[0,-1,0]);const lc=A.mk(8,8),lg=lc.getContext('2d');lg.fillStyle='#fff3d2';lg.fillRect(0,0,8,8);const lm={t:own(lc),m:mesh(o),lamp:1};m.push(lm);
      F={theme,T,L,m,tex,props,lamps};
    }

    /* people: the four nearest are drawn live, each on its own picture */
    const FW=512,FH=768,FK=520,live=[0,1,2,3].map(()=>{const c=A.mk(FW,FH);return {c,g:c.getContext('2d'),t:texture(c),at:-1e9,id:0};});
    const drawLive=(v,a,t,o)=>{const g=v.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,FW,FH);g.translate(FW/2,FH-30);g.scale(FK,FK);A.figure(g,a,{t,step:a.step*1.15,...o});texture(v.c,v.t);v.at=t;v.id=a.id;};
    const savedTex=who=>still('in'+who+A.ready(who),()=>{const c=A.mk(FW,FH),g=c.getContext('2d');g.translate(FW/2,FH-30);g.scale(FK,FK);who==='cat'?A.cat(g,{still:1,t:900}):A.person(g,who,{still:1,inside:1,t:900});return c;});
    const awayTex=(who,f)=>still('away'+who+f+A.ready(who),()=>{const c=A.mk(FW,FH),g=c.getContext('2d'),o={away:1,step:f?.75:.25,t:900};g.translate(FW/2,FH-30);g.scale(FK,FK);who==='cat'?A.cat(g,o):A.person(g,who,o);return c;});   // walking off, seen from behind
    const glow=c3=>still('glow'+c3,()=>{const c=A.mk(64,64),g=c.getContext('2d'),l=g.createRadialGradient(32,32,0,32,32,31);l.addColorStop(0,`rgba(${c3},.9)`);l.addColorStop(1,`rgba(${c3},0)`);g.fillStyle=l;g.fillRect(0,0,64,64);return c;});
    const blob=still('blob',()=>{const c=A.mk(64,64),g=c.getContext('2d'),l=g.createRadialGradient(32,32,0,32,32,31);l.addColorStop(0,'rgba(0,0,0,.75)');l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(0,0,64,64);return c;}),claw=()=>still('claw'+(A.claws().tagName==='IMG'),A.claws);
    const slot=i=>({x:[-.14,.3,-.44,.44][i%4]*(i%4>1?1:1-(Math.floor(i/4)%2)*.5),z:2.75+(Math.floor(i/4)%3)*.3});   // behind the student, out of the way

    const vp=new Float32Array(16);
    function camera(x,y,z,a,pitch,roll,fov,asp){
      const f=1/Math.tan(fov/2),n=.04,q=40,cp=Math.cos(pitch),sp=Math.sin(pitch),ca=Math.cos(a),sa=Math.sin(a);let Rt=[-sa,0,ca],Up=[-ca*sp,cp,-sa*sp];const Fw=[ca*cp,sp,sa*cp];
      if(roll){const c=Math.cos(roll),s=Math.sin(roll),r=Rt.map((v,i)=>v*c+Up[i]*s);Up=Up.map((v,i)=>v*c-Rt[i]*s);Rt=r;}
      const V=[Rt,Up,Fw.map(v=>-v)],e=[x,y,z],sc=[f/asp,f,(q+n)/(n-q)],d=V.map(r=>-(r[0]*e[0]+r[1]*e[1]+r[2]*e[2]));
      for(let c=0;c<4;c++){const v=c<3?V.map(r=>r[c]):d;vp[c*4]=sc[0]*v[0];vp[c*4+1]=sc[1]*v[1];vp[c*4+2]=sc[2]*v[2]+(c===3?2*q*n/(n-q):0);vp[c*4+3]=-v[2];}
    }
    function draw(s,o){   // o: clock, shake, danger, mild, fov, yaw, pitch, floor (text), y (the shaft), v (its speed), light, peek
      const t=o.clock,L=s?.L,riding=!L||s.ph==='ride'||s.ph==='idle'||s.ph==='over';if(!riding&&F?.L!==L)build(s.ph==='lobby'||s.ph==='win'?'lobby':s.theme,L);if(!riding&&(s.ph==='lobby'||s.ph==='win')&&F.theme!=='lobby')build('lobby',L);
      if(o.ahead)ready(o.ahead);
      const T=riding?null:F.T,jit=()=>(Math.random()-.5)*o.shake,yaw=o.yaw-Math.PI/2+jit()*.002,cx=jit()*.0025,cy=EYE+jit()*.0025+Math.sin(t/900)*.004,on=o.light;
      gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.015,.01,.015,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);camera(cx,cy,CZ,yaw,o.pitch,jit()*.0015+Math.sin(t/1300)*.003,o.fov,cv.width/cv.height);
      const chaser=!riding&&s.ph==='level'?L.actors.filter(a=>a.bad&&!a.hid&&['rush','grab'].includes(a.st)).reduce((m,a)=>Math.min(m,-a.z*K+.3),0):0;   // the lamps die behind whatever runs at us
      const rt=[-Math.sin(yaw),Math.cos(yaw)];gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform3f(u.cam,cx,cy,CZ);gl.uniform2f(u.rt,...rt);gl.uniform2f(u.res,cv.width,cv.height);gl.uniform1f(u.time,t%100000);gl.uniform1f(u.danger,o.danger);gl.uniform2f(u.off,0,0);
      const al=o.alarm,flick=on?1:.06,li=[{x:0,y:LH-.2,z:.75,c:al?[1,.1,.06]:[1,.74,.42],k:(al?.55+.75*Math.abs(Math.sin(t/170)):.8)*flick,q:.9},Math.abs(o.yaw)>1.3?{x:0,y:1.25,z:1.5,c:[1,.9,.8],k:1*flick,q:.7}:{x:0,y:1.2,z:-.5,c:al?[1,.35,.25]:[1,.9,.8],k:riding?0:.34*flick*(L.dark?.5:1),q:.9}];
      if(riding)for(const k of [0,1]){const y=((o.y*SEG*.5+k*2.6)%5.2)-1.2;li.push({x:.7,y,z:-.1,c:[1,.55,.25],k:.8,q:1.6});}
      else for(const q of F.lamps){const dark=L.dark,fl=dark?(Math.sin(t/1000*2.3)+Math.sin(t/1000*5.1)>1.05||t%2600<150?1:.02):q.dead?.04:q.f&&Math.sin(t/83+q.z*9)+Math.sin(t/37+q.z*5)>1.05?.12:1;q.k=fl*(s.ph==='level'&&!s.light?.02:1)*(chaser&&q.z<chaser?.03:1);li.push({x:q.x,y:q.y-.12,z:q.z,c:T.light.map(v=>v*.5+.42),k:q.k*(T===A.LOOK.lobby?1.1:1.3),q:.85});}
      const lp=[],lc=[];for(let i=0;i<6;i++){const q=li[i]||{x:0,y:0,z:0,c:[0,0,0],k:0,q:1};lp.push(q.x,q.y,q.z,q.q);lc.push(...q.c.map(v=>v*q.k));}gl.uniform4fv(u.lp,lp);gl.uniform3fv(u.lc,lc);
      const am=T?T.amb*(o.mild?1.4:1)*(L.dark?.6:1)*(!s.light&&s.ph==='level'?.22:1):.3,sd=T?T.shade.map(v=>v*.55+.2):[.3,.35,.5];gl.uniform3f(u.amb,am*(sd[0]+(al?.35:0)),am*sd[1]*(al?.6:1),am*sd[2]*(al?.6:1));T?gl.uniform3f(u.fog,.13*sd[0],.13*sd[1],.13*sd[2]):gl.uniform3f(u.fog,.02,.015,.015);
      gl.uniform3f(u.size,1,1,0);gl.disable(gl.BLEND);gl.depthMask(true);
      const put=(me,tx,a,b,c,d)=>{gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform4f(u.mode,a,b,c,d);bind(me);gl.drawArrays(gl.TRIANGLES,0,me.n);};
      const list=[],add=(x,y,z,w,h,tx,x2={})=>list.push({x,y,z,w,h,tx,d:Math.hypot(x-cx,z-CZ),...x2});
      if(riding){const y0=((o.y%1)+1)%1,i0=Math.floor(o.y);for(let n=-1;n<=1;n++){const i=((i0-n)%8+8)%8;gl.uniform2f(u.off,0,(y0+n)*SEG-.32);put(wall,art('shaft-'+i,()=>A.shaft(i)),0,0,0,1);}gl.uniform2f(u.off,0,0);
        if(o.peek>0)add(.18,DH-1.15*o.peek,-.2,.85,1.27,peekTex(o),{flip:1});}
      else{
        for(const q of F.m)if(q.lamp){let i=0;for(const l of F.lamps){gl.bindTexture(gl.TEXTURE_2D,q.t);gl.uniform4f(u.mode,0,0,Math.max(.05,l.k)*.95,1);bind(q.m);gl.drawArrays(gl.TRIANGLES,i*6,6);i++;}}else put(q.m,q.t,0,q.wet||0,q.glow||0,1);
        for(const q of F.props)add(q.x,q.y,q.z,q.s,q.s,art(q.k,()=>A.prop(q.k)),{glow:q.k==='tank'||q.k==='chandelier'?.35:0});
        if(s.ph!=='lobby'&&s.ph!=='win'){const act=L.actors.filter(a=>a.st!=='in'&&!a.hid&&!(a.st==='gone'&&(s.ph!=='shut'&&s.ph!=='scare'||!a.bad&&s.ph==='scare'))).slice(0,4);
          for(const a of L.actors)if(a.st==='in'&&s.clock-a.at<460){const e=(s.clock-a.at)/460,side=a.id%2?1:-1;add(a.x*.9*(1-e)+side*.66*Math.min(1,e*1.6),-.075,-.05+e*1.25,SIZE*FW/FK,SIZE*FH/FK,savedTex(a.k==='cat'?'cat':a.who));}   // walks past, to the back
          act.forEach((a,i)=>{const v=live[i],up=a.up>.5||a.k==='crawl'&&A.ready('crawl'),angry=['rush','grab'].includes(a.st)||a.st==='hold'&&a.k!=='boss'||a.st==='gone'&&a.bad,z=-(a.z*K+.1),size=(a.k==='boss'?1.72:a.big?1.5:SIZE)*(a.k==='case'?.95:1),dt=a.z<2.5||angry?30:55;if(v.id!==a.id||t-v.at>dt)drawLive(v,a,t,{talk:a===o.talker,rage:angry?1:0,hold:a.st==='hold'||a.k==='boss'&&a.st==='gone',up,still:a.wait>0});
            const h=size*FH/FK,w=size*FW/FK,y=up?Math.min(T.h,1.6+Math.max(0,a.z-.4)*.2)-size*FH/FK+.06:a.up*(T.h-size)*.6+(angry?Math.abs(Math.sin(a.step*9))*.05:0)-30/FK*size*(up?-1:1)-(a.z<.6?a.k==='boss'?.3:a.big?.16:0:0);
            add(a.x*Math.min(1.35,T.w)*(a.wait>0?1:.9),y,z,w,h,v.t,{flip:up,glow:a.k==='boss'?.3:L.dark||!s.light?0:.2});
            if(!up){const wrong=a.odd==='shadow'&&!angry;floorPic(a.x*.9*Math.min(1.35,T.w),z+(wrong?.42:.02),wrong?.95:.42,wrong?1.05:.24,wrong?claw():blob,wrong?.95:.8);}
            if(a.k==='beast'||a.odd==='hollow'||a.k==='boss'||a.k==='lady'&&angry){const e=A.eyes(a);for(const k of [-1,1])add(a.x*.9*Math.min(1.35,T.w)+k*e[1]*size,y+30/FK*size+e[0]*size-e[2]*.5,z+.03,e[2],e[2],glow(e[3]),{add:1});}});}
        else s.saved.forEach((w,i)=>{const p=slot(i),k=Math.max(0,s.t/1000-1.5-i*.16)*1.9,z=p.z-k,side=i%2?1:-1;if(k>0)add(z>-.2?side*.6:side*Math.max(.18,.6+(z+.2)*.3),-.05,Math.max(-5.6,z),SIZE*FW/FK,SIZE*FH/FK,awayTex(w,Math.floor(k*2.6+i*.5)%2));});
      }
      // floor pictures: a soft shadow, or the shadow that does not fit its owner
      function floorPic(x,z,w,h,tx,a){floors.push([x,z,w,h,tx,a]);}
      if(floors.length){gl.enable(gl.BLEND);gl.depthMask(false);for(const [x,z,w,h,tx,a] of floors){const b=one([x-w/2,.018,z+h/2],[x+w/2,.018,z+h/2],[x+w/2,.018,z-h/2],[x-w/2,.018,z-h/2],[0,1,0],0,1,1,0);put(b,tx,-1,0,0,a);gl.deleteBuffer(b.b);}floors.length=0;gl.depthMask(true);gl.disable(gl.BLEND);}
      // the lift: walls, number, buttons, the two halves of the door
      for(const [n,m] of cab)put(m,cabTex(n),0,0,0,1);put(numberMesh,numTex(o.floor,!riding||Math.abs(o.v)<.3?0:o.v>0?1:2),0,0,on?.95:.2,1);put(btn,art('panel',()=>A.panel(3)),0,0,.15,1);
      const d=riding?1:s.d,pound=s?.ph==='shut'&&s.bang>1?Math.max(0,1-((s.t-(s.bang-1)*430)/200)):0;for(const k of [0,1]){gl.uniform2f(u.off,(k?1:-1)*DW*.97*(1-d)+(d>0&&d<1?jit()*.003:0)+(k?-1:1)*pound*-.025,pound*.012);put(door[k],art('lift-door',A.liftDoor),0,0,0,1);
        const n=Math.min(4,s?.blocked||0);if(n){gl.enable(gl.BLEND);put(door[k],still('prints'+n+A.has('glass-2'),()=>A.prints(n)),-1,0,.35,.9);gl.disable(gl.BLEND);}}gl.uniform2f(u.off,0,0);
      if(s&&s.ph!=='lobby'&&s.ph!=='win'||riding&&s)s.saved.forEach((w,i)=>{if(i<12&&Math.abs(o.yaw)>.5){const p=slot(i);add(p.x,-.075+Math.sin(t/700+i)*.004,p.z,SIZE*FW/FK,SIZE*FH/FK,savedTex(w));}});
      list.sort((a,b)=>b.d-a.d);
      for(const q of list){if(q.add){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);}
        gl.uniform4f(u.bill,q.x,q.y,q.z,1);gl.uniform3f(u.size,q.w,q.h,1);if(q.add){put(unit,q.tx,2,0,0,.8);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.BLEND);gl.depthMask(true);}else put(q.flip?flip:unit,q.tx,1,0,q.glow||0,1);}
    }
    const floors=[];
    const pk={at:-1e9,v:null};function peekTex(o){if(!pk.v)pk.v={c:A.mk(FW,FH)};if(!pk.v.t){pk.v.g=pk.v.c.getContext('2d');pk.v.t=texture(pk.v.c);}if(o.clock-pk.at>60){pk.at=o.clock;const g=pk.v.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,FW,FH);g.translate(FW/2,FH-30);g.scale(FK,FK);A.figure(g,{k:'crawl',step:0},{t:o.clock,up:0});texture(pk.v.c,pk.v.t);}return pk.v.t;}
    return {draw,warm(){for(let i=0;i<8;i++)art('shaft-'+i,()=>A.shaft(i));}};
  }
  window.LastLiftView={create};
})();
