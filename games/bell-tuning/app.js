(() => {
  "use strict";
  const game=window.BellTuning;
  const el=Object.fromEntries(["workshop","stage","status","count","lower","listen","higher","reset","wave-a","wave-b"].map(id=>[id,document.getElementById(id)]));
  let state=game.start(), heard=false, audio, playing=[], fade=0, suspended=false;
  function paint() {
    const o=game.observe(state), d=o.difference;
    el.workshop.dataset.phase=state.phase;
    el.stage.textContent=(state.index+1)+"/"+game.stages.length;
    el.count.textContent="あと "+state.left+" 手";
    el.lower.disabled=el.higher.disabled=state.phase!=="play" || state.left===0;
    el.listen.disabled=state.phase==="done" || state.phase==="failed";
    el.listen.textContent=state.phase==="ready" ? "次の鐘":"聴く";
    let status=state.phase==="done" ? "成功！ 3組の音がそろった"
      : state.phase==="ready" ? "音がそろった！ 次の鐘へ"
      : state.phase==="failed" ? "手数切れ。やり直せるよ"
      : !heard ? "まず二つの鐘の音を聴こう"
      : d===0 ? "うなりなし。聴いて仕上げよう"
      : "うなり："+o.description+"。ゆっくりになる方へ";
    if(suspended && state.phase==="play") status+="（図だけでも遊べます）";
    el.status.textContent=status;
    for(const [key,phase] of [["wave-a",-1],["wave-b",1]]) {
      let path="";
      for(let x=0;x<=360;x+=2) {
        const amp=17*(0.35+0.65*Math.abs(Math.cos(Math.PI*d*0.3*x/360)));
        const y=27+amp*Math.sin(x*(Math.PI/19)+phase*Math.PI*d*0.3*x/360);
        path+=(x===0?"M":"L")+x+" "+y.toFixed(2);
      }
      el[key].setAttribute("d",path);
    }
  }
  function silence() {
    clearTimeout(fade); el.workshop.dataset.playing="false";
    for(const x of playing) { try{x.stop();}catch(_){} }
    playing=[];
  }
  function sound(before) {
    silence();
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context){suspended=true;return;}
    try {
      audio ||= new Context();
      if(audio.state==="suspended") audio.resume().catch(()=>{suspended=true;paint();});
      const now=audio.currentTime;
      for (const f of [before.base,before.tuned]) {
        const gain=audio.createGain();
        gain.gain.setValueAtTime(0.0001,now);
        gain.gain.exponentialRampToValueAtTime(0.12,now+0.024);
        gain.gain.exponentialRampToValueAtTime(0.0001,now+1.68);
        gain.connect(audio.destination);
        const osc=audio.createOscillator();
        osc.type="sine";osc.frequency.value=f;osc.connect(gain);
        osc.addEventListener("ended",()=>{osc.disconnect();gain.disconnect();},{once:true});
        osc.start(now);osc.stop(now+1.7);playing.push(osc);
      }
      el.workshop.dataset.playing="true";
      fade=setTimeout(silence,1730);
    } catch (_) { silence();suspended=true; }
  }
  function listen() {
    if(state.phase==="ready") { silence();state=game.next(state);heard=false;paint();el.listen.focus();return; }
    if(state.phase!=="play") return;
    const result=game.observe(state); heard=true;
    state=game.confirm(state);sound(result);paint();
    if(state.phase==="done")el.reset.focus();
  }
  function change(sign) {
    const next=game.adjust(state,sign);
    if(next===state)return;
    silence();heard=true;state=next;paint();
    if(state.phase==="failed")el.reset.focus();
  }
  el.lower.addEventListener("click",()=>change(-1));
  el.higher.addEventListener("click",()=>change(1));
  el.listen.addEventListener("click",listen);
  el.reset.addEventListener("click",()=>{silence();state=game.start();heard=false;paint();el.listen.focus();});
  window.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!["ArrowLeft","ArrowRight"].includes(e.key))return;
    e.preventDefault();if(!e.repeat)change(e.key==="ArrowLeft"?-1:1);
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden)silence();});
  window.addEventListener("pagehide",silence);
  paint();
})();
