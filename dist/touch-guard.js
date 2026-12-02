/* The students' game pages (Hook Rush, Star Ring, Night Heist, Spray Wars): the page must never zoom.
   (2026-12-02) Students said the screen kept zooming in and out until they could not play. Two ways it happens:
   - iPhone Safari ignores "user-scalable=no", and Chrome's 「电脑版网站 / Desktop site」 ignores the whole viewport line
     (the page is laid out 980 px wide like a computer's). Then a double tap or a few fingers zoom the page, and inside
     the game every touch belongs to the game, so the student cannot pinch back out.
   - In 「电脑版网站」 the picture is also much bigger than the screen, so the phone draws far more pixels (lag).
   What this does, before the game's own code runs:
   1. No zooming gestures anywhere: touch-action, iPhone's gesture events, two or more fingers moving, a quick second tap.
   2. If the page is zoomed anyway: a note says "pinch to zoom out", and only then pinching is let through.
   3. 「电脑版网站」 is noticed and the student is told how to turn it off (the game still works, only smaller).
   4. TouchGuard.scale(): how much smaller than the screen the page is drawn (1 normally, about 0.4 in 「电脑版网站」 on
      a phone held upright) — the games draw their canvas at that many fewer pixels. */
(function(){
  'use strict';
  if(window.TouchGuard)return;
  var d=document,de=d.documentElement,vv=window.visualViewport,free=false;
  var css=
    'html,body{touch-action:pan-x pan-y;-webkit-text-size-adjust:100%;text-size-adjust:100%;-webkit-tap-highlight-color:transparent}'+
    'html{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'+
    'input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text}'+
    'button,a,input,select,textarea,label,img{touch-action:manipulation}'+
    'html.tg-free,html.tg-free *{touch-action:auto!important}'+
    '#tgZoom,#tgDesk{position:fixed;z-index:2147483000;box-sizing:border-box;font-family:system-ui,"Noto Sans SC",sans-serif;text-align:center;line-height:1.35}'+
    '#tgZoom{pointer-events:none;display:flex;align-items:center;justify-content:center;background:rgba(10,14,40,.55)}'+
    '#tgZoom div{background:#fff;color:#1b1f3b;border-radius:.8em;padding:.7em 1em;box-shadow:0 .3em 1.2em rgba(0,0,0,.35);font-weight:700}'+
    '#tgZoom small{display:block;font-weight:500;color:#555;margin-top:.2em}'+
    // (it never blocks a tap: taps on it reach the room list under it; only 知道了 is a button. It goes by itself after 12 s.)
    '#tgDesk{left:0;right:0;top:0;background:rgba(255,225,77,.96);color:#231a00;padding:.5em .8em;box-shadow:0 .2em .8em rgba(0,0,0,.3);pointer-events:none;transition:opacity .4s}'+
    '#tgDesk b{display:block;font-size:1.05em}#tgDesk small{display:block;margin-top:.2em}'+
    '#tgDesk button{pointer-events:auto;margin-top:.4em;font:inherit;font-weight:700;border:0;border-radius:.5em;padding:.3em 1.1em;background:#231a00;color:#ffe14d}'+
    'body.playing #tgDesk{display:none}';
  var st=d.createElement('style');st.textContent=css;(d.head||de).appendChild(st);

  /* 1. no zooming gestures */
  var opt={passive:false,capture:true};
  function stop(e){if(!free&&e.cancelable)e.preventDefault();}
  ['gesturestart','gesturechange','gestureend'].forEach(function(t){d.addEventListener(t,stop,opt);});
  d.addEventListener('touchmove',function(e){if(e.touches.length>1||(e.scale&&e.scale!==1))stop(e);},opt);
  d.addEventListener('dblclick',stop,opt);
  // a quick second tap on a plain part of the page (not a button, a field or the game picture) zooms on some phones
  function active(n){for(;n&&n!==d;n=n.parentNode){if(n.onclick||/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|CANVAS)$/.test(n.tagName))return true;}return false;}
  var lastEnd=0,lx=-99,ly=-99;
  d.addEventListener('touchend',function(e){
    var t=e.changedTouches&&e.changedTouches[0],now=Date.now();if(!t)return;
    if(now-lastEnd<350&&Math.abs(t.clientX-lx)<45&&Math.abs(t.clientY-ly)<45&&!e.touches.length&&!active(e.target))stop(e);
    lastEnd=now;lx=t.clientX;ly=t.clientY;},opt);
  // a long press shows no "copy / save picture" menu while playing
  d.addEventListener('contextmenu',function(e){if(d.body&&d.body.classList.contains('playing'))e.preventDefault();},opt);

  /* 2. zoomed anyway: say so, and let a pinch through until it is back */
  var note=null;
  function zoomed(){return !!vv&&vv.width<de.clientWidth*0.97;}
  function place(el,size){el.style.left=vv.offsetLeft+'px';el.style.top=vv.offsetTop+'px';el.style.width=vv.width+'px';el.style.height=vv.height+'px';el.style.fontSize=(size/vv.scale)+'px';}
  function watch(){
    if(!d.body)return;
    if(zoomed()){
      if(!free){free=true;de.classList.add('tg-free');}
      if(!note){note=d.createElement('div');note.id='tgZoom';note.innerHTML='<div>画面被放大了 · 用两只手指捏小<small>Pinch with two fingers to zoom out</small></div>';d.body.appendChild(note);}
      place(note,17);
    }else if(free&&vv.width>=de.clientWidth*0.99){free=false;de.classList.remove('tg-free');if(note){note.remove();note=null;}}
  }
  if(vv){vv.addEventListener('resize',watch);vv.addEventListener('scroll',watch);}
  setInterval(watch,700);

  /* 3. 「电脑版网站」 / Request Desktop Website */
  var phone=window.matchMedia&&matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=540;
  function base(){return vv?Math.min(1,vv.scale*vv.width/de.clientWidth):1;}
  function desktop(){
    if(!phone)return false;
    var wide=Math.max(screen.width,screen.height),narrow=Math.min(screen.width,screen.height),here=innerWidth>innerHeight?wide:narrow;
    return de.clientWidth>here*1.12||!!(navigator.userAgentData&&navigator.userAgentData.mobile===false);
  }
  var told=false;
  function tell(){
    if(told||!d.body||!desktop())return;
    try{if(sessionStorage.getItem('tg-desk'))return;}catch(e){}
    told=true;var el=d.createElement('div');el.id='tgDesk';
    var ios=/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&!/Chrome|CriOS/.test(navigator.userAgent);
    el.innerHTML='<b>你的浏览器开了「电脑版网站」，游戏会变小、容易被放大</b>'+
      (ios?'<small>请按网址旁边的「大小 / ᴀA」→「请求移动版网站」</small>':'<small>请按右上角 ⋮ → 把「电脑版网站」的勾取消</small>')+
      '<small>Turn off “Desktop site” in the browser menu.</small><button type="button">知道了 OK</button>';
    el.style.fontSize=(15/Math.max(0.25,base()))+'px';
    el.querySelector('button').onclick=function(){el.remove();try{sessionStorage.setItem('tg-desk','1');}catch(e){}};
    d.body.appendChild(el);
    setTimeout(function(){el.style.opacity='0';setTimeout(function(){el.remove();},450);},12000);
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',function(){tell();watch();});else{tell();watch();}

  window.TouchGuard={scale:base,desktop:desktop,zoomed:zoomed};
})();
