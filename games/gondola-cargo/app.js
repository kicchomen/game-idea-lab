(()=>{'use strict';
 const E=window.GondolaCargo,app=document.getElementById('app'),$=id=>document.getElementById(id),buttons=[...document.querySelectorAll('.cargo')],undos=[...document.querySelectorAll('.undo')];let s=E.create(),last=performance.now();
 function render(){
  let [a,b]=E.weights(s);$('time').textContent=Math.max(0,Math.ceil(E.TIME-s.elapsed));$('trips').textContent=s.trips;$('difference').textContent=Math.abs(a-b);if($('status').textContent!==s.reason)$('status').textContent=s.reason;
  [a,b].forEach((n,i)=>{$('weight'+i).textContent=n;$('wait'+i).textContent='未輸送'+(11-s.delivered[i]);undos[i].disabled=!E.canUndo(s,i);});
  for(const bt of buttons){let side=Number(bt.dataset.side),i=Number(bt.dataset.i),item=s.queues[side][i],icon=bt.querySelector('span'),label=bt.querySelector('span:last-child');bt.disabled=!E.canChoose(s,side,i);icon.className=item?(item.weight===3?'bag':'box'):'empty';icon.textContent=item?'':'—';label.textContent=item?'重さ'+item.weight:'なし';bt.setAttribute('aria-label',(side?'山頂':'山麓')+' 荷物'+(i+1)+(item?' 重さ'+item.weight:' なし'));}
  $('dispatch').disabled=!['ready','loading'].includes(s.mode);$('dispatch').textContent=s.mode==='travel'?'運搬中…':'出発';$('dispatch').classList.toggle('available',!E.dispatchReason(s));
  const t=E.position(s);const red=[58+208*t,157-114*t+21],blue=[63+208*(1-t),169-114*(1-t)+21];$('red').setAttribute('transform','translate('+red.join(' ')+')');$('blue').setAttribute('transform','translate('+blue.join(' ')+')');
  Object.assign(app.dataset,{mode:s.mode,trips:String(s.trips),elapsed:s.elapsed.toFixed(3),progress:s.progress.toFixed(3),a:String(a),b:String(b),delivered:s.delivered.join(','),queues:s.queues.map(q=>q.map(x=>x.weight).join(',')).join(';')});
 }
 const mutate=fn=>{fn();render()};
 buttons.forEach(bt=>bt.addEventListener('click',()=>mutate(()=>E.choose(s,Number(bt.dataset.side),Number(bt.dataset.i)))));
 undos.forEach(bt=>bt.addEventListener('click',()=>mutate(()=>E.undo(s,Number(bt.dataset.undo)))));
 $('dispatch').addEventListener('click',()=>mutate(()=>E.dispatch(s)));
 const reset=()=>{s=E.create();last=performance.now();render()};$('restart').addEventListener('click',reset);
 document.addEventListener('keydown',e=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();if(e.target.tagName==='BUTTON'&&(k===' '||k==='enter'))return;const f={'1':()=>E.choose(s,0,0),'2':()=>E.choose(s,0,1),'3':()=>E.choose(s,1,0),'4':()=>E.choose(s,1,1),'u':()=>E.undo(s,0),'i':()=>E.undo(s,1),' ':()=>E.dispatch(s),'d':()=>E.dispatch(s),'r':reset}[k];if(f){e.preventDefault();mutate(f)}});
 function frame(now){const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;if(!document.hidden&&['loading','travel'].includes(s.mode)){E.advance(s,dt);render()}requestAnimationFrame(frame)}
 document.addEventListener('visibilitychange',()=>{last=performance.now()});render();requestAnimationFrame(frame);
})();
