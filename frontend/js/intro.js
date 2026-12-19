// Intro animation controller. Used only by index.html. Fires an "intro:done" event when it closes.
(function(){
  var intro=document.getElementById('intro');
  if(!intro)return;
  var root=document.documentElement;
  if(root.classList.contains('bs-skip')){intro.remove();return;}

  /* moments in the video (seconds) - tweak freely */
  var T_TITLE=6.8;    /* artist name + ornament appear */
  var T_OUT=8.8;      /* intro closes (the video itself is ~10s) */

  /* if the browser restores this page from its back/forward cache, reload so the intro plays again */
  window.addEventListener('pageshow',function(e){if(e.persisted)location.reload();});

  var v=document.getElementById('bs-video'),title=document.getElementById('bs-title');
  var finished=false,opened=false,started=false;

  function finish(){
    if(finished)return;finished=true;
    try{v.pause();}catch(e){}
    intro.remove();root.classList.remove('bs-lock');
    document.removeEventListener('keydown',onKey);
    document.dispatchEvent(new Event('intro:done'));
  }
  function open(){
    if(opened)return;opened=true;
    intro.classList.add('bs-open');setTimeout(finish,1600);
  }
  function onKey(e){if(e.key==='Escape'||e.key==='Enter')open();}
  intro.addEventListener('click',open);
  document.addEventListener('keydown',onKey);
  document.getElementById('bs-skip').onclick=function(e){e.stopPropagation();open();};
  var snd=document.getElementById('bs-snd');
  snd.onclick=function(e){e.stopPropagation();v.muted=!v.muted;snd.textContent=v.muted?'Sound on':'Sound off';};

  /* rising gold dust */
  var W,H;
  var cv=document.getElementById('bs-embers'),ctx=cv.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2);
  function sizeCanvas(){W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
  sizeCanvas();
  window.addEventListener('resize',sizeCanvas);   /* keeps the dust correct if the window is resized or rotated */
  var E=[],n=W<600?35:60;
  for(var i=0;i<n;i++)E.push({x:Math.random()*W,y:Math.random()*H,r:.6+Math.random()*1.6,v:.15+Math.random()*.45,p:Math.random()*6.28,s:.5+Math.random()*1.5});

  function begin(){
    if(started)return;started=true;
    v.classList.add('on');
    (function loop(){
      if(finished)return;
      var t=v.currentTime;
      if(t>=T_TITLE)title.classList.add('bs-show');
      if(t>=T_OUT)open();
      var k=Math.min(Math.max((t-5)/2,0),1);          /* dust fades in as the logo turns gold */
      intro.style.setProperty('--k',k);               /* the gold glow follows the same value */
      ctx.clearRect(0,0,W,H);
      if(k>0)for(var i=0;i<E.length;i++){
        var e=E[i];e.y-=e.v;e.x+=Math.sin(t*e.s+e.p)*.25;
        if(e.y<-5){e.y=H+5;e.x=Math.random()*W;}
        ctx.globalAlpha=k*.8*(.35+.65*Math.abs(Math.sin(t*e.s+e.p)));
        ctx.fillStyle=i%5?'#d9ac3a':'#f0d27a';
        ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,6.283);ctx.fill();
      }
      requestAnimationFrame(loop);
    })();
  }
  v.addEventListener('playing',begin);
  v.addEventListener('ended',open);
  var debug=/introdebug/.test(location.search),waitingTap=false;
  function note(msg){
    console.warn('[intro] '+msg);
    if(!debug)return false;
    var d=document.createElement('div');
    d.style.cssText='position:absolute;left:5%;right:5%;top:42%;color:#f0d27a;font:16px/1.5 system-ui,sans-serif;text-align:center;z-index:5';
    d.textContent='Intro debug: '+msg;intro.appendChild(d);return true;
  }
  /* video missing or unreadable: show the site (or, in debug mode, say why) */
  v.addEventListener('error',function(){
    if(!note('the video could not be loaded from "'+v.getAttribute('src')+'". Check the file is uploaded with exactly that name and folder.'))finish();
  });
  /* autoplay blocked by the browser: ask for one tap instead of skipping the intro */
  var p=v.play();
  if(p&&p.catch)p.catch(function(){
    note('the browser blocked autoplay, so a tap is needed.');
    waitingTap=true;
    var b=document.createElement('button');
    b.type='button';b.textContent='Tap to enter';
    b.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:.9rem 2.2rem;background:transparent;color:#f0d27a;border:1px solid #d9ac3a;border-radius:999px;font:italic 400 1.3rem "Cormorant Garamond",Georgia,serif;cursor:pointer;z-index:5';
    b.onclick=function(e){e.stopPropagation();b.remove();waitingTap=false;v.play().catch(finish);};
    intro.appendChild(b);
  });
  setTimeout(function(){if(!started&&!waitingTap&&!debug)finish();},20000);   /* safety net for very slow connections */
})();
