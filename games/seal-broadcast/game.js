(() => {
  'use strict';
  const E=window.SealBroadcast,$=id=>document.getElementById(id);
  const ui=Object.fromEntries(['time','score','streak','onair','live','cam','cue','elapsed','mark','ready','readyTitle','readyText','start','feedback','shots','reset'].map(id=>[id,$(id)]));
  const monitor=document.querySelector('.monitor'), feeds=[...document.querySelectorAll('.feed')];
  for(let i=0;i<6;i++)ui.shots.appendChild(document.createElement('i'));
  ui.shots.setAttribute('role','img');
  let s=E.create(), base=0, raf=0, paused=false, frozen=0;
  const put=(e,value)=>{const t=String(value);if(e.textContent!==t)e.textContent=t;};
  const now=()=>Math.max(s.t,performance.now()-base);
  function render(){
    const e=s.shots[s.results.length];
    const active=s.active&&e;
    const latest=s.results.at(-1);
    const last=s.shots[s.results.length-1];
    const near=e&&e.t-s.t<=E.WARNING;
    const finished=s.phase==='win'||s.phase==='loss';
    const feedback=!active&&last&&s.t-last.t-E.HOLD<1150;
    const off=s.phase!=='live'||paused;
    monitor.dataset.camera=String(s.cam);
    monitor.dataset.action=String(Boolean(active&&e.cam===s.cam&&!off));
    put(ui.time,'0:'+String(Math.ceil((E.DURATION-s.t)/1000)).padStart(2,'0'));
    put(ui.score,s.passed+' / 6');put(ui.streak,s.chain);
    put(ui.onair,finished?'● 放送終了':paused?'● 一時停止':off?'● 準備中':'● 生中継');
    put(ui.live,off?'PREVIEW':'LIVE');
    put(ui.cam,E.NAMES[s.cam]+'カメラ');
    put(ui.cue,finished?'撮影結果：'+s.passed+' / 6':paused?'一時停止中':active?e.take:near?'次：'+e.cue:e?'次：合図を待つ':'まもなく放送終了');
    put(ui.feedback,feedback&&s.phase==='live'?(latest?'● 撮れた！':'× 撮り逃し'):'');
    ui.feedback.dataset.miss=String(latest===false);
    ui.elapsed.style.width=(s.t/E.DURATION*100)+'%';
    ui.mark.style.left=(e?e.t/E.DURATION*100:100)+'%';
    ui.mark.hidden=!e;
    for(let i=0;i<6;i++)ui.shots.children[i].className=s.results[i]===undefined?'':s.results[i]?'hit':'miss';
    ui.shots.setAttribute('aria-label','場面の結果：'+(s.results.map(v=>v?'成功':'失敗').join('、')||'まだなし'));
    feeds.forEach((b,i)=>b.setAttribute('aria-pressed',String(s.cam===i)));
    ui.ready.hidden=!off;
    if(finished){
      put(ui.readyTitle,s.phase==='win'?'中継成功！':'撮り逃しが多かった');
      put(ui.readyText,s.passed+' / 6 場面を撮影。成功ラインは4場面。');
      put(ui.start,'もう一度');
    }else if(paused){
      put(ui.readyTitle,'中継を一時停止');
      put(ui.readyText,'準備ができたら中継を再開。');
      put(ui.start,'再開する');
    }else{
      put(ui.readyTitle,'いい瞬間を、先回り。');
      put(ui.readyText,'映る前に切り替え、動きが終わるまでそのまま。4 / 6場面で成功。');
      put(ui.start,'中継スタート');
    }
  }
  function loop(){
    if(s.phase==='live'&&!paused){
      E.advance(s,now());render();
      if(s.phase==='live')raf=requestAnimationFrame(loop);
      else if(ui.ready.contains(document.activeElement)===false)ui.start.focus({preventScroll:true});
    }
  }
  function begin(){
    if(paused){paused=false;base=performance.now()-frozen;}
    else{
      if(s.phase!=='ready')s=E.create(s.round+1);
      E.start(s);base=performance.now();
    }
    render();raf=requestAnimationFrame(loop);
  }
  function reset(){
    cancelAnimationFrame(raf);
    s=E.create(s.round);paused=false;render();ui.start.focus({preventScroll:true});
  }
  function switchTo(i){
    if(s.phase!=='live'||paused)return;
    E.select(s,i,now());render();
  }
  ui.start.addEventListener('click',begin);
  ui.reset.addEventListener('click',reset);
  feeds.forEach((b,i)=>b.addEventListener('click',()=>switchTo(i)));
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!['1','2','3'].includes(e.key))return;
    e.preventDefault();switchTo(Number(e.key)-1);
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden||s.phase!=='live'||paused)return;
    E.advance(s,now());
    if(s.phase==='live'){paused=true;frozen=s.t;}
    cancelAnimationFrame(raf);render();
  });
  render();
})();
