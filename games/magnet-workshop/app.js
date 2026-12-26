(function(){
'use strict';
const E=window.MagnetEngine,$=id=>document.getElementById(id);
let s=E.create(),last=performance.now(),trail=[],ptrs=new Map(),keys=new Map(),virtual=new Map(),lastBall=null,lastMessage='';
const btn={left:$('left'),right:$('right')};
const kmap={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
function active(side){return [...ptrs.values()].includes(side)||[...keys.values()].includes(side)||virtual.has(side);}
function syncInput(){if(s.phase==='playing'&&!s.paused)E.setInput(s,active('left'),active('right'));else E.setInput(s,false,false);render();}
function clearInput(){ptrs.clear();keys.clear();for(const t of virtual.values())clearTimeout(t);virtual.clear();E.setInput(s,false,false);}
function reset(){clearInput();s=E.create();trail=[];lastBall=null;lastMessage='';last=performance.now();render();}
function run(){if(s.phase==='ready')E.start(s);}
for(const [side,b] of Object.entries(btn)){
 b.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();if(s.paused||s.phase==='won'||s.phase==='lost')return;ptrs.set(e.pointerId,side);try{b.setPointerCapture(e.pointerId)}catch{}run();syncInput();});
 const release=e=>{if(ptrs.get(e.pointerId)!==side)return;ptrs.delete(e.pointerId);syncInput();};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,release);
 b.addEventListener('click',e=>{if(e.detail!==0||s.paused||s.phase==='won'||s.phase==='lost')return;run();if(virtual.has(side))clearTimeout(virtual.get(side));const timer=setTimeout(()=>{if(virtual.get(side)!==timer)return;virtual.delete(side);syncInput();},440);virtual.set(side,timer);syncInput();});
}
window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='r'||e.key==='R'){if(e.repeat)return;e.preventDefault();reset();return;}if(e.key==='p'||e.key==='P'){if(e.repeat)return;e.preventDefault();if(s.phase==='playing'){if(s.paused)resume();else doPause();}return;}const side=kmap[e.key];if(!side||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();if(s.phase==='won'||s.phase==='lost'||s.paused)return;keys.set(e.code||e.key,side);run();syncInput();});
window.addEventListener('keyup',e=>{const side=kmap[e.key];if(side){keys.delete(e.code||e.key);syncInput();}});
function doPause(){clearInput();E.pause(s,true);render();}
function resume(){clearInput();E.pause(s,false);last=performance.now();render();}
window.addEventListener('blur',()=>{if(s.phase==='playing')doPause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&s.phase==='playing')doPause();});
$('reset').addEventListener('click',reset);$('resume').addEventListener('click',resume);
function render(){
 $('score').textContent=s.correct+'/6';$('miss').textContent=s.miss+'/3';$('time').textContent=Math.ceil(s.time)+'秒';
 for(const [side,b] of Object.entries(btn)){const on=s[side]&&!s.paused&&s.phase==='playing';b.setAttribute('aria-pressed',String(on));b.disabled=s.paused||s.phase==='won'||s.phase==='lost';}
 $('blueMagnet').classList.toggle('active',s.left&&s.phase==='playing');$('redMagnet').classList.toggle('active',s.right&&s.phase==='playing');
 $('blueLines').classList.toggle('on',s.left&&s.phase==='playing');$('redLines').classList.toggle('on',s.right&&s.phase==='playing');
 const ball=s.ball;
 if(ball){if(ball!==lastBall){trail=[];lastBall=ball}const x=20+320*ball.x,y=35+230*ball.y;$('ball').setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');$('ball').setAttribute('visibility','visible');$('orb').setAttribute('fill','url(#'+(ball.color==='blue'?'blueBall':'redBall')+')');$('mark2').setAttribute('visibility',ball.color==='red'?'visible':'hidden');if(s.phase==='playing'&&!s.paused){const p=trail.at(-1);if(!p||Math.hypot(x-p[0],y-p[1])>=6)trail.push([x,y]);if(trail.length>11)trail.shift();}if(s.phase==='ready')$('trail').setAttribute('d','M180 60 Q194 104 157 159 Q135 196 129 245');else $('trail').setAttribute('d',trail.length>1?'M'+trail.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L'):'');$('board').setAttribute('aria-label','落下中の球：'+(ball.color==='blue'?'青':'赤'));}
 else{$('ball').setAttribute('visibility','hidden');$('trail').setAttribute('d','');lastBall=null;}
 const stateText=s.phase==='playing'?(s.paused?'':s.feedback):'';$('help').textContent=s.phase==='ready'?'押すと開始（青1本線・赤2本線）':'引き寄せすぎる前に離そう（青1本線・赤2本線）';
 if(stateText!==lastMessage){$('feedback').textContent=stateText;lastMessage=stateText}
 const ended=s.phase==='won'||s.phase==='lost',show=s.paused||ended;
 $('overlay').hidden=!show;$('resume').hidden=!s.paused;$('board').classList.toggle('won',s.phase==='won');
 if(show){$('overlayTitle').textContent=s.paused?'一時停止':s.phase==='won'?'仕分け完了！':s.feedback;$('overlayText').textContent=s.paused?'つづけると再開します':('仕分け '+s.correct+'/6 ・ ミス '+s.miss+'/3');}
 document.body.dataset.phase=s.phase;document.body.dataset.paused=String(s.paused);
}
function frame(ts){const dt=Math.max(0,(ts-last)/1000);last=ts;E.step(s,dt);if(s.phase==='won'||s.phase==='lost')clearInput();render();requestAnimationFrame(frame);}
render();requestAnimationFrame(frame);
})();
