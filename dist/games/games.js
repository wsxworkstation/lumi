/* One student entrance for every classroom game: listen to each game's lobby channel and list the open rooms.
   Tapping a room opens that game's own student page with ?r=room&h=teacher-page, so nothing inside the games changes. */
(function(){
  const GAMES={hook:['勾题大作战','Hook Rush','linear-gradient(135deg,#7cc6e8,#ffd27a)'],rescue:['星环防线','Star Ring','linear-gradient(135deg,#17205c,#3f2f80)'],
    heist:['午夜怪盗','Night Heist','linear-gradient(135deg,#141a33,#3d2a5c)'],paint:['喷漆大作战','Spray Wars','linear-gradient(135deg,#ff3d9a,#ffe14d 50%,#33d6ff)'],
    pirate:['海盗金库','Pirate Vault','linear-gradient(135deg,#0b4a6e,#1a8fa8)'],lava:['地板是岩浆','Floor is Lava','radial-gradient(circle at 50% 120%,#ffb02e,#e8431a 45%,#3a120c 80%)']};
  const COVER={hook:'img/cover.webp',rescue:'img/cover.webp',heist:'img/cover.webp',paint:'img/cover.webp',pirate:'img/cover.webp'};
  const local=/[?&]local\b/.test(location.search),cfg=window.STUDYLOG_CLOUD||{};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const rooms=new Map();   // game|room|hid → announcement + when heard
  const heard=(g,p)=>{if(p?.room)rooms.set(g+'|'+p.room+'|'+(p.hid||''),{...p,g,room:String(p.room),at:Date.now()});draw();};

  /* Listen only (never send). Same Realtime websocket the games use; ?local listens on the games' test BroadcastChannels. */
  let downSince=Date.now(),open=false;
  if(local)for(const g in GAMES){const c=new BroadcastChannel(g+':'+g+'-lobby');c.onmessage=e=>e.data.event==='room'&&heard(g,e.data.payload);open=true;}
  else if(cfg.url&&cfg.key)(function connect(){
    let ref=0,hb=0;const ws=new WebSocket(cfg.url.replace(/^http/,'ws')+`/realtime/v1/websocket?apikey=${encodeURIComponent(cfg.key)}&vsn=1.0.0`);
    const send=m=>ws.send(JSON.stringify({...m,ref:String(++ref)}));
    ws.onopen=()=>{open=true;for(const g in GAMES)send({topic:`realtime:${g}-lobby`,event:'phx_join',payload:{config:{broadcast:{self:false,ack:false},presence:{key:''},postgres_changes:[],private:false}},join_ref:String(ref+1)});
      hb=setInterval(()=>send({topic:'phoenix',event:'heartbeat',payload:{}}),25000);};
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}
      if(m.event==='broadcast'&&m.payload?.event==='room'){const g=String(m.topic).replace(/^realtime:/,'').replace(/-lobby$/,'');if(GAMES[g])heard(g,m.payload.payload);}};
    ws.onclose=()=>{if(open)downSince=Date.now();open=false;clearInterval(hb);setTimeout(connect,1000);};
  })();

  /* Same choice the games make: one card per game+room; prefer a teacher page someone is looking at, a new version, people in it, the newest. */
  function list(){
    const best=new Map(),score=x=>(x.vis?4:0)+(x.v?2:0)+(x.n>0?1:0);
    for(const r of rooms.values()){if(Date.now()-r.at>=6000||r.ph==='closed')continue;const k=r.g+'|'+r.room,o=best.get(k);
      if(!o||score(r)>score(o)||(score(r)===score(o)&&(r.t0||r.at)>(o.t0||o.at)))best.set(k,r);}
    return [...best.values()].sort((a,b)=>(a.ph==='end')-(b.ph==='end')||a.g.localeCompare(b.g)||a.room.localeCompare(b.room));
  }
  let lastKey='';
  function draw(){
    const L=list(),down=!open&&Date.now()-downSince>4000;
    const key=down?'down':L.map(r=>[r.g,r.room,r.n,r.ph,r.hid].join('/')).join(',');if(key===lastKey)return;lastKey=key;
    document.getElementById('list').innerHTML=L.length?`<p class="hint">点老师的房间 · Tap your teacher's room</p><div class="rooms">${L.map(r=>{const[zh,en,bg]=GAMES[r.g];
      const st=r.ph==='lobby'?['等老师开始',''] :r.ph==='end'?['这局结束了','']:['进行中，可以加入','on'];
      return `<a class="room" href="../${r.g}/?r=${encodeURIComponent(r.room)}${r.hid?'&h='+encodeURIComponent(r.hid):''}${local?'&local':''}">
        <span class="cover" style="background:${bg}">${COVER[r.g]?`<img src="../${r.g}/${COVER[r.g]}" alt="" onerror="this.remove()">`:''}<b>${zh}</b></span>
        <span class="info"><strong>${zh} <small>${en}</small></strong><span class="code">房间 <b>${esc(r.room)}</b> · ${Number(r.n)||0} 人</span><span class="st ${st[1]}">${st[0]}</span></span></a>`;}).join('')}</div>`
      :down?`<div class="wait">连不上网络<small>请检查 Wi-Fi 或流量 · Can't connect. Check your internet.</small></div>`
      :`<div class="wait"><span class="dots">等老师开房间</span><small>Waiting for the teacher to open a game</small></div>`;
  }
  draw();setInterval(draw,2000);
})();
