(() => {
  'use strict';
  const E=window.OnsenEngine;
  const gauges=Array.from(document.querySelectorAll('.gauge'));
  const buttons=Array.from(document.querySelectorAll('[data-valve]'));
  const water=Array.from(document.querySelectorAll('.water i'));
  const by=(id)=>document.getElementById(id);
  let s=E.start(), started=false, until=0, last=null, status='';
  const base='三つの湯を同時に適温にして、5秒保つ。';
  function announce(t){if(t!==status){by('status').textContent=t;status=t;}}
  function draw(){
    const seconds=Math.max(0,Math.ceil((E.TIME-s.ticks)*E.STEP));
    by('clock').textContent='0:'+String(seconds).padStart(2,'0');
    by('source').setAttribute('aria-valuenow',Math.floor(s.reserve/10));
    by('source').firstElementChild.style.width=s.reserve/10+'%';
    const running=s.result==='playing';
    const supplied=running&&s.selected>=0&&s.reserve>=8;
    by('hold').value=Math.min(5,s.streak*E.STEP);
    gauges.forEach((g,i)=>{
      const heat=s.heat[i];
      const mark=Math.max(0,Math.min(100,(heat-3600)/10));
      g.querySelector('output').value=(heat/100).toFixed(1);
      g.querySelector('.quality').textContent=E.isReady(heat)?'適温':heat<E.LOW?'低め':'高め';
      g.querySelector('.trend').textContent=started&&running?(supplied&&s.selected===i?'↑':'↓'):'−';
      g.querySelector('.range i').style.left=mark+'%';
      g.toggleAttribute('data-target',E.isReady(heat));
      buttons[i].setAttribute('aria-pressed',String(s.selected===i&&running));
      buttons[i].disabled=!running;
      water[i].toggleAttribute('data-active',supplied&&s.selected===i);
    });
    const message=s.result==='win'?'開湯！ 三つの湯が5秒間、適温にそろいました。':s.result==='lose'?'時間切れ。弁を閉めて源泉を回復させながら、もう一度。':s.streak>0?'三つとも適温。このまま5秒保とう。':supplied?base:s.selected!==-1?'源泉が空です。同じ弁を押して全閉に。':started?'全閉中。源泉が回復し、湯は少しずつ冷めます。':base;
    announce(message);
  }
  function select(i){if(s.result!=='playing')return;s=E.valve(s,i);if(i!==-1)started=true;draw();}
  buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
  by('reset').addEventListener('click',()=>{s=E.start();started=false;until=0;last=null;draw()});
  document.addEventListener('keydown',e=>{if(!e.repeat&&/^[0123]$/.test(e.key)){e.preventDefault();select(Number(e.key)-1)}});
  document.addEventListener('visibilitychange',()=>{last=null;until=0});
  function play(now){
    if(started&&!document.hidden&&s.result==='playing'){
      if(last!==null)until+=Math.min(150,now-last);
      last=now;
      let moved=false;
      while(until>=50&&s.result==='playing'){until-=50;s=E.tick(s);moved=true}
      if(moved)draw();
    } else last=null;
    requestAnimationFrame(play);
  }
  draw();requestAnimationFrame(play);
})();
