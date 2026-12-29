/* The shared results pages of the classroom games (results-kit.js) and each game's prizes and scene (results.js). */
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const dist=path.join(__dirname,'../dist'),read=f=>fs.readFileSync(path.join(dist,f),'utf8');
require('../dist/results-kit.js');const K=globalThis.ResultsKit;
const GAMES={pirate:'PirateResults',hook:'HookResults',rescue:'RescueResults',heist:'HeistResults',paint:'PaintResults'};

test('prizes: at most three, different people first, robots only when nobody else played',()=>{
  const list={a:{ico:'a',name:'A',v:p=>p.a,say:n=>n},b:{ico:'b',name:'B',v:p=>p.b,say:n=>n},c:{ico:'c',name:'C',v:p=>p.c,min:5,say:n=>n},d:{ico:'d',name:'D',v:p=>p.d,say:n=>n}};
  const P=[{id:'x',a:3,b:3,c:1,d:9},{id:'y',a:3,b:1,c:1,d:1},{id:'bot',bot:true,a:99,b:99,c:99,d:99}];
  for(let i=0;i<60;i++){const r=K.prizes(list,P);assert.equal(r.length,3);assert.ok(!r.some(a=>a[1]==='bot'||a[0]==='c'));assert.equal(new Set(r.map(a=>a[0])).size,3);}
  assert.equal(K.prizes(list,[P[2]])[0][1],'bot');assert.deepEqual(K.prizes(list,[{id:'z',a:0}]),[]);
  assert.equal(K.mine(list,[['a','x',3]],'x',{}).prize.name,'A');assert.match(K.mine(list,[],'x',{firstOk:2}).best.say,/2/);assert.deepEqual(K.mine(list,[],'x',{}),{});
});
test('the phone waits for the big screen, but not for ever',()=>{
  const now=Date.now;let t=1e6;Date.now=()=>t;try{assert.ok(K.hold('g1',0));t+=44000;assert.ok(K.hold('g1',0));assert.ok(!K.hold('g1',1));t+=2000;assert.ok(!K.hold('g1',0));assert.ok(K.hold('g2',0));assert.ok(!K.hold('g2',undefined));}finally{Date.now=now;}
});
test('names are escaped, and places are a true shuffle',()=>{
  assert.ok(!K.phone({name:'n',big:'<b>',todo:['<img>']}).includes('<img>'));
  for(const n of [1,2,7,40])assert.deepEqual(K.shuffled(n,5).sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i));
});
for(const [g,name] of Object.entries(GAMES))test(`${g}: prizes, scene and pages are wired`,()=>{
  require(`../dist/${g}/results.js`);const R=globalThis[name];
  for(const [k,w] of Object.entries(R.LIST)){assert.ok(w.name&&w.ico,k);assert.equal(typeof w.say(3),'string');assert.equal(typeof w.v,'function');}
  assert.equal(typeof R.scene,'function');
  for(const f of ['index.html','host.html']){const h=read(`${g}/${f}`);assert.ok(h.includes('../results-kit.js?v=__V__')&&h.includes('./results.js?v=__V__')&&h.includes('../results-kit.css?v=__V__'),f);}
  const host=read(`${g}/host.js`),player=read(`${g}/player.js`);assert.ok(host.includes('K.open(')&&host.includes('K.prizes('));assert.ok(player.includes('K.hold(')&&player.includes('K.phone('));
  assert.match(read(`${g}/engine.js`),/rv:\w+(\.end)?\.shown\?1:0/);
});
test('run: the race against my last run says who won; the best thing is something that really happened',()=>{
  require('../dist/run/results.js');const R=globalThis.RunResults;
  assert.equal(R.verdict(50,null,false)[0],'到终点了！');assert.equal(R.verdict(60,{coins:50},false)[1],'+10');assert.equal(R.verdict(40,{coins:50},false)[1],'还差 10');assert.equal(R.verdict(60,{coins:50},true)[0],'新纪录！');
  const s={gates:6,first:2,hits:4,crushes:1,maxCombo:3,fevers:0,nices:0,used:0};for(const r of [0,.5,.99])assert.match(R.best(s,()=>r)[1],/连对 3 题/);
  const h=read('run/index.html');assert.ok(h.includes('../results-kit.js?v=__V__')&&h.includes('./results.js?v=__V__'));
});
