(() => {
  'use strict';
  const g=window.Latte,$=x=>document.getElementById(x);
  const c=$('cup'), ctx=c.getContext('2d'), start=$('start'), retry=$('retry');
  let s=g.make(), pointer=null, prev=null, last=0, rendered=0;
  let cursor=null;
  const keys=new Set(), arrows=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ']);
  function hud() {
    $('milk').value=s.milk;
    const sec=Math.ceil(s.time);
    $('time').textContent='0:'+String(sec).padStart(2,'0');
    const progress=s.hit.size/g.points.length;
    const dots=s.phase==='won'?5:Math.min(4,Math.floor(progress*5));
    $('dots').textContent='●'.repeat(dots)+'○'.repeat(5-dots);
    $('dots').setAttribute('aria-label','進み具合 '+Math.round(progress*100)+'%');
    start.disabled=s.phase==='playing';
    const label={ready:'▶ はじめる',playing:'注ぎ中',won:'▶ もう一杯',lost:'▶ もう一杯'}[s.phase];
    if(start.textContent!==label)start.textContent=label;
    const message={ready:'なぞって注ぐ',playing:'点線をなぞろう。止まるとミルクが減るよ',won:'完成！ きれいなハートができた',lost:s.time<=0?'時間切れ。もう一杯つくろう':'ミルク切れ。線に沿ってもう一度'}[s.phase];
    if($('status').textContent!==message)$('status').textContent=message;
  }
  function paint(){
    ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#fff1cf';
    for(const p of s.marks){ctx.beginPath();ctx.arc(p.x,p.y,8,0,Math.PI*2);ctx.fill();}
    if(cursor&&s.phase==='playing'){ctx.strokeStyle='#fff4d9';ctx.lineWidth=3;ctx.beginPath();ctx.arc(cursor.x,cursor.y,14,0,Math.PI*2);ctx.stroke();}
    rendered=s.marks.length;
  }
  function clearInput(){const id=pointer;pointer=null;prev=null;keys.clear();if(id!==null&&c.hasPointerCapture(id))c.releasePointerCapture(id);}
  function reset(play=false){clearInput();s=g.make();cursor=null;last=0;if(play){g.begin(s); c.focus({preventScroll:true});}paint();hud();}
  function locate(e){const q=c.getBoundingClientRect();return {x:(e.clientX-q.left)/q.width*c.width,y:(e.clientY-q.top)/q.height*c.height};}
  start.addEventListener('click',()=>reset(true));
  retry.addEventListener('click',()=>reset());
  c.addEventListener('pointerdown',e=>{
    if(s.phase!=='playing'||pointer!==null||e.button!==0)return;
    e.preventDefault();pointer=e.pointerId;c.setPointerCapture(pointer);cursor=null;prev=locate(e);paint();hud();
  });
  c.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer||!prev)return;
    const p=locate(e);g.pour(s,prev,p);prev=p;paint();hud();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(name,e=>{if(e.pointerId===pointer){pointer=null;prev=null;}});
  c.addEventListener('keydown',e=>{if(s.phase!=='playing'||!arrows.has(e.key))return;e.preventDefault();if(!cursor)cursor={x:555,y:301};keys.add(e.key);});
  c.addEventListener('keyup',e=>keys.delete(e.key));
  c.addEventListener('blur',()=>keys.clear());
  window.addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();last=0;}});
  function loop(now) {
    const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
    if(s.phase==='playing'&&!document.hidden){
      const keyboardPour=keys.has(' ')&&pointer===null;
      if(cursor&&keys.size&&pointer===null){
        const p={x:Math.max(270,Math.min(815,cursor.x+Number(keys.has('ArrowRight'))*400*dt-Number(keys.has('ArrowLeft'))*400*dt)),
          y:Math.max(125,Math.min(660,cursor.y+Number(keys.has('ArrowDown'))*400*dt-Number(keys.has('ArrowUp'))*400*dt))};
        if(keyboardPour)g.pour(s,cursor,p);
        cursor=p;
      }
      g.tick(s,dt,pointer!==null||keyboardPour);
      if(s.phase!=='playing')clearInput();
      hud();
    }
    if(cursor||rendered!==s.marks.length)paint();
    requestAnimationFrame(loop);
  }
  hud();requestAnimationFrame(loop);
})();
