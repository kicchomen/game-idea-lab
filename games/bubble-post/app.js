(()=>{
  'use strict';
  const G=window.BubblePost, $=id=>document.getElementById(id);
  const el=Object.fromEntries('game stage reset time score wind pieces wind-lines guide hoop cord ring ring-glow ring-shine bubble overlay outcome summary again zone fill marker breath left blow right tip'.split(' ').map(id=>[id,$(id)]));
  let s=G.start(),last=0,paused=false,inputs={left:new Set(),right:new Set(),blow:new Set()},notice=null;
  const hints={begin:'長押しして、黄色の帯で離そう。',charging:'目印が黄色に入ったら離す。',steer:'左右のボタンであおいで、輪の真ん中へ。',small:'息が弱く、輪まで届かなかった。',pop:'ふくらませすぎ。黄色の帯で離そう。',edge:'端に当たった。風と逆向きにもあおげるよ。',miss:'輪を外れた。上がりきる少し前に横を合わせよう。',hit:'届いた！ 次の輪に向けてもう一個。',won:'全部届いた！',lost:'時間切れ。'};
  function changeText(e,t){if(e.textContent!==t)e.textContent=t;}
  function press(which,raw){
    if(paused||['won','lost'].includes(s.mode)||inputs[which].has(raw))return;
    inputs[which].add(raw);
    if(which==='blow'&&inputs.blow.size===1)s=G.down(s);
  }
  function release(which,raw,ok=true){
    if(!inputs[which].delete(raw))return;
    if(which==='blow'&&inputs.blow.size===0) s=ok&&!paused?G.release(s):G.cancel(s);
  }
  function clear(){for(const set of Object.values(inputs))set.clear();s=G.cancel(s);}
  function reset(){clear();s=G.start();paused=false;last=0;notice=null;el.blow.focus({preventScroll:true});show();}
  function pause(){if(s.mode!=='play'||paused)return;clear();paused=true;show();}
  function show(){
    const h=G.hoops[Math.min(s.score,2)],b=s.bubble,w=G.wind(s),ready=s.mode==='ready',end=['won','lost'].includes(s.mode);
    el.game.dataset.mode=paused?'paused':s.mode;el.game.dataset.phase=s.phase;
    const windLabel=w < -9?'←':w>9?'→':'・';
    changeText(el.time,Math.ceil(Math.max(0,G.LIMIT-s.time))+'秒');
    changeText(el.score,s.score+' / 3');changeText(el.wind,windLabel);
    el.wind.setAttribute('aria-label',windLabel==='←'?'左向き':windLabel==='→'?'右向き':'風は弱い');
    el['wind-lines'].setAttribute('transform',w<0?'translate(640 0) scale(-1 1)':'');
    el['wind-lines'].style.opacity=(Math.abs(w)/84+.13).toFixed(2);
    el.hoop.setAttribute('transform','translate('+h.x+' '+h.y+')');
    el.cord.setAttribute('d','M0 '+(-h.r-66)+'V'+(-h.r-4));
    for(const [k,off] of [['ring',0],['ring-glow',0],['ring-shine',-4]])el[k].setAttribute('r',h.r+off);
    const sample=ready?{x:134,y:273,r:46}:s.phase==='charge'?{...G.ORIGIN,r:9+24*s.charge}:null;
    const draw=b||sample;
    el.bubble.style.display=draw?'':'none';
    if(draw)el.bubble.setAttribute('transform','translate('+draw.x+' '+draw.y+') scale('+(draw.r/24)+')');
    // Guide is a noninteractive, pre-start illustration only, never an aim assist.
    el.guide.setAttribute('d',ready?'M187 249Q310 204 433 189':'');
    const percentage=Math.round(s.charge*100);
    el.fill.style.width=percentage+'%';el.marker.style.left='calc('+percentage+'% - 1px)';el.breath.setAttribute('aria-valuenow',percentage);
    for(const key of ['left','blow','right'])el[key].toggleAttribute('data-held',inputs[key].size>0);
    const state=paused?'pause':end?s.mode:'normal';
    el.overlay.hidden=state==='normal';
    if(notice!==state){
      if(paused){changeText(el.outcome,'ひと休み');changeText(el.summary,'続けるまで時計は止まります。');changeText(el.again,'続ける');}
      else if(end){changeText(el.outcome,hints[s.event]);changeText(el.summary,s.score+' / 3 個・'+s.attempts+'回ふくらませた');changeText(el.again,'もう一度');}
      if(state!=='normal')el.again.focus({preventScroll:true});
      notice=state;
    }
    changeText(el.tip,hints[s.event]||hints.begin);
  }
  for(const key of ['left','right','blow']){
    const b=el[key];
    b.addEventListener('pointerdown',ev=>{
      if(ev.button!==0)return;ev.preventDefault();
      b.focus({preventScroll:true});b.setPointerCapture(ev.pointerId);press(key,'p'+ev.pointerId);
    });
    b.addEventListener('pointerup',ev=>{ev.preventDefault();release(key,'p'+ev.pointerId);});
    for(const event of ['pointercancel','lostpointercapture'])b.addEventListener(event,ev=>release(key,'p'+ev.pointerId,false));
    // Native keyboard activation with Enter and assistive-technology click.
    b.addEventListener('click',ev=>{
      if(ev.detail!==0||paused)return;
      if(key!=='blow'){
        const id='a'+performance.now();press(key,id);
        setTimeout(()=>release(key,id),220);return;
      }
      if(s.mode==='ready'||(s.mode==='play'&&s.phase==='idle')){
        // A discrete button action starts charging. A second activation releases it.
        press(key,'toggle');
      }else if(inputs.blow.has('toggle'))release(key,'toggle');
    });
  }
  const keyboard={ArrowLeft:'left',ArrowRight:'right',Space:'blow'};
  window.addEventListener('keydown',ev=>{
    if(paused&&ev.code==='Escape'){paused=false;last=0;show();return;}
    if(ev.code==='Escape'){pause();return;}
    const k=keyboard[ev.code]; if(!k||paused||ev.target===el.again||ev.target===el.reset)return;
    ev.preventDefault(); if(!ev.repeat)press(k,'k'+ev.code);
  });
  window.addEventListener('keyup',ev=>{const k=keyboard[ev.code];if(k&&inputs[k].has('k'+ev.code)){ev.preventDefault();release(k,'k'+ev.code);}});
  el.reset.addEventListener('click',reset);
  el.again.addEventListener('click',()=>{if(paused){paused=false;last=0;el.blow.focus({preventScroll:true});show();}else reset();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('blur',pause);
  function frame(now){
    const dt=last?Math.min(.12,Math.max(0,(now-last)/1000)):0;last=now;
    if(!paused)s=G.step(s,dt,(inputs.right.size>0?1:0)-(inputs.left.size>0?1:0));
    show();requestAnimationFrame(frame);
  }
  show();requestAnimationFrame(frame);
})();
