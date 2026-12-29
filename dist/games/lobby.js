/* Open classroom-game rooms for the student page (quiz.html): listen to each game's lobby channel (never send).
   LumiLobby.start(onChange) → onChange() whenever the list may differ; LumiLobby.html(base) → the cards, '' when no room is open.
   A card opens that game's own student page with ?r=room&h=teacher-page, so nothing inside the games changes. */
(function(){
  const GAMES={hook:['勾题大作战','Hook Rush','linear-gradient(135deg,#7cc6e8,#ffd27a)'],rescue:['星环防线','Star Ring','linear-gradient(135deg,#17205c,#3f2f80)'],
    heist:['午夜怪盗','Night Heist','linear-gradient(135deg,#141a33,#3d2a5c)'],paint:['喷漆大作战','Spray Wars','linear-gradient(135deg,#ff3d9a,#ffe14d 50%,#33d6ff)'],
    pirate:['海盗金库','Pirate Vault','linear-gradient(135deg,#0b4a6e,#1a8fa8)'],lava:['地板是岩浆','Floor is Lava','radial-gradient(circle at 50% 120%,#ffb02e,#e8431a 45%,#3a120c 80%)']};
  const COVER={hook:'img/cover.webp',rescue:'img/cover.webp',heist:'img/cover.webp',paint:'img/cover.webp',pirate:'img/cover.webp'};
  const local=/[?&]local\b/.test(location.search),cfg=window.STUDYLOG_CLOUD||{};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const rooms=new Map();let changed=()=>{},lastKey='';
  const heard=(g,p)=>{if(p?.room)rooms.set(g+'|'+p.room+'|'+(p.hid||''),{...p,g,room:String(p.room),at:Date.now()});tick();};

  function listen(){
    if(local){for(const g in GAMES){const c=new BroadcastChannel(g+':'+g+'-lobby');c.onmessage=e=>e.data.event==='room'&&heard(g,e.data.payload);}return;}
    if(!cfg.url||!cfg.key)return;
    let ref=0,hb=0;const ws=new WebSocket(cfg.url.replace(/^http/,'ws')+`/realtime/v1/websocket?apikey=${encodeURIComponent(cfg.key)}&vsn=1.0.0`);
    const send=m=>ws.send(JSON.stringify({...m,ref:String(++ref)}));
    ws.onopen=()=>{for(const g in GAMES)send({topic:`realtime:${g}-lobby`,event:'phx_join',payload:{config:{broadcast:{self:false,ack:false},presence:{key:''},postgres_changes:[],private:false}},join_ref:String(ref+1)});
      hb=setInterval(()=>send({topic:'phoenix',event:'heartbeat',payload:{}}),25000);};
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}
      if(m.event==='broadcast'&&m.payload?.event==='room'){const g=String(m.topic).replace(/^realtime:/,'').replace(/-lobby$/,'');if(GAMES[g])heard(g,m.payload.payload);}};
    ws.onclose=()=>{clearInterval(hb);setTimeout(listen,1500);};
  }
  /* Same choice the games make: one card per game+room; prefer a teacher page someone is looking at, a new version, people in it, the newest. */
  function list(){
    const best=new Map(),score=x=>(x.vis?4:0)+(x.v?2:0)+(x.n>0?1:0);
    for(const r of rooms.values()){if(Date.now()-r.at>=6000||r.ph==='closed')continue;const k=r.g+'|'+r.room,o=best.get(k);
      if(!o||score(r)>score(o)||(score(r)===score(o)&&(r.t0||r.at)>(o.t0||o.at)))best.set(k,r);}
    return [...best.values()].filter(r=>r.ph!=='end').sort((a,b)=>a.g.localeCompare(b.g)||a.room.localeCompare(b.room));
  }
  const key=()=>list().map(r=>[r.g,r.room,r.n,r.ph,r.hid].join('/')).join(',');
  function tick(){const k=key();if(k!==lastKey){lastKey=k;changed();}}
  function html(base){
    const L=list();if(!L.length)return '';
    return `<h2 class="games-h">🎮 课堂游戏 <small>点老师的房间 · Tap your teacher's room</small></h2><div class="game-rooms">${L.map(r=>{const[zh,en,bg]=GAMES[r.g],on=r.ph!=='lobby';
      return `<a class="game-room" href="${base}${r.g}/?r=${encodeURIComponent(r.room)}${r.hid?'&h='+encodeURIComponent(r.hid):''}${local?'&local':''}">
        <span class="gr-cover" style="background:${bg}">${COVER[r.g]?`<img src="${base}${r.g}/${COVER[r.g]}" alt="" onerror="this.remove()">`:''}<b>${zh}</b></span>
        <span class="gr-info"><strong>${zh} <small>${en}</small></strong><span>房间 <b>${esc(r.room)}</b> · ${Number(r.n)||0} 人</span><em class="${on?'on':''}">${on?'进行中，可以加入':'等老师开始'}</em></span></a>`;}).join('')}</div>`;
  }
  window.LumiLobby={start(fn){changed=fn;listen();setInterval(tick,2000);},html,list};
})();
