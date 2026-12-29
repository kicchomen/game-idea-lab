(()=>{'use strict';const E=window.InkLetter,$=x=>document.getElementById(x),N='http://www.w3.org/2000/svg';let s=E.fresh(),pointer=null,keys=new Set(),last=performance.now(),renderedLetter=-1,renderedCount=0,lastStatus='';
const sheet=$('sheet'),marks=$('marks'),app=$('app');
function at(e){let pt=sheet.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(sheet.getScreenCTM().inverse())}
function draw(){
 const path=E.paths[s.letter];if(renderedLetter!==s.letter||renderedCount>s.trace.length){marks.replaceChildren();renderedCount=0;renderedLetter=s.letter;$('guide').setAttribute('points',path.map(p=>p.x+','+p.y).join(' '));for(let [id,p]of [['start',path[0]],['end',path.at(-1)]]){$(id).setAttribute('cx',p.x);$(id).setAttribute('cy',p.y)}}
 while(renderedCount<s.trace.length){let t=s.trace[renderedCount++],line=document.createElementNS(N,'line');for(let [k,v]of Object.entries({x1:t.a.x,y1:t.a.y,x2:t.b.x,y2:t.b.y,stroke:t.good?'#23324c':'#8b3540','stroke-width':t.good?5:7,'stroke-linecap':'round',opacity:t.good?1:.62}))line.setAttribute(k,v);marks.append(line)}
 $('nib').setAttribute('transform','translate('+s.pen.x+' '+s.pen.y+')');
 $('time').textContent=Math.ceil(s.seconds);$('ink').textContent=Math.ceil(s.ink);$('completion').textContent=s.completed+'/3';$('stain').textContent=Math.min(100,Math.floor(s.stain))+'/100';$('stain').classList.toggle('danger',s.stain>=65);
 $('timebar').style.width=s.seconds/E.cfg.duration*100+'%';$('inkbar').style.width=s.ink+'%';$('donebar').style.width=s.completed*100/E.paths.length+'%';
 if(lastStatus!==s.status){$('status').textContent=s.status;lastStatus=s.status}
 $('refill').disabled=s.mode!=='play'||s.ink>92;
 let terminal=['won','lost'].includes(s.mode);$('finish').hidden=!terminal;
 if(terminal){$('finish-title').textContent=s.mode==='won'?'手紙が完成！':'もう一度';$('finish-text').textContent=s.mode==='won'?'3通の手紙を仕上げました':'完成 '+s.completed+'/3 通';$('reset').textContent='↻ もう一度'}
 else $('reset').textContent='↻ はじめから';
 app.dataset.mode=s.mode;app.dataset.completed=s.completed;app.dataset.ink=s.ink.toFixed(2);app.dataset.index=s.index;app.dataset.stain=s.stain.toFixed(2);app.dataset.letter=s.letter;
}
function stop(){pointer=null;keys.clear();E.end(s)}
sheet.addEventListener('pointerdown',e=>{if(pointer!==null||e.button>0)return;e.preventDefault();sheet.focus({preventScroll:true});if(!E.begin(s,at(e))){draw();return}pointer=e.pointerId;sheet.setPointerCapture(pointer);draw()});
sheet.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;e.preventDefault();E.stroke(s,at(e));if(!s.drawing){let id=pointer;pointer=null;if(sheet.hasPointerCapture(id))sheet.releasePointerCapture(id)}draw()});
for(let type of ['pointerup','pointercancel','lostpointercapture'])sheet.addEventListener(type,e=>{if(pointer===e.pointerId){stop();draw()}});
$('refill').addEventListener('click',()=>{stop();E.refill(s);draw();sheet.focus({preventScroll:true})});
$('reset').addEventListener('click',()=>{stop();s=E.fresh();renderedLetter=-1;last=performance.now();draw();sheet.focus({preventScroll:true})});
document.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='BUTTON')return;e.preventDefault();if(pointer!==null)return;if(!keys.size){if(e.repeat)return;E.begin(s,s.pen)}keys.add(e.key);draw()});
document.addEventListener('keyup',e=>{if(keys.delete(e.key)&&!keys.size)E.end(s)});
window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();last=performance.now()});
function frame(now){let elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.1,elapsed);last=now;if(!document.hidden){E.tick(s,elapsed);if(keys.size&&s.drawing){let x=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),y=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')),d=Math.hypot(x,y)||1;E.stroke(s,{x:s.pen.x+x*100*dt/d,y:s.pen.y+y*100*dt/d});if(!s.drawing)keys.clear()}draw()}requestAnimationFrame(frame)}draw();requestAnimationFrame(frame)
})();
