'use strict';
const M=WinterWindow,$=id=>document.getElementById(id),board=$('board');
let state=M.fresh(),focus=M.start[0],pointer=null,last=null;
const tiles=Array.from({length:M.total},(_,i)=>{
 const b=document.createElement('button'); b.type='button'; b.className='tile';b.dataset.index=i;board.append(b);return b;
});
const ready='暗いマスの隣から。金色の光を目指そう。';
function draw(message){
 $('stars').textContent=state.found+' / 3';$('heat').textContent=state.heat;
 $('status').textContent=state.phase==='win'?'星が3つそろった！ 残り '+state.heat+' でクリア。':state.phase==='loss'?'カイロが足りない。別の道で再挑戦。':message;
 tiles.forEach((b,i)=>{
  const c=state.clear[i],f=state.phase==='play'&&M.frontier(state,i);
  b.className=['tile',c?'clear':'',f?'frontier':'',M.cost(i)===2?'thick':'',M.stars.includes(i)?'star':''].filter(Boolean).join(' ');
  b.tabIndex=i===focus?0:-1;
  b.setAttribute('aria-disabled',String(!(f&&M.cost(i)<=state.heat)));
  b.setAttribute('aria-label',`${(i/M.cols|0)+1}行${i%M.cols+1}列、${c?'溶けた':(f?'溶かせる':'つながっていない')+'、カイロ'+M.cost(i)}${M.stars.includes(i)?'、星':''}`);
 });
}
function tryTile(i,feedback=true){
 const next=M.melt(state,i);
 if(next===state){
  if(feedback&&state.phase==='play'&&!state.clear[i])draw(M.frontier(state,i)?'この厚い霜にはカイロが2必要。':'溶けたマスの上下左右から進める。');
  return;
 }
 const newStar=next.found>state.found;
 state=next;draw(newStar?'星を見つけた。次の金色の光へ。':'霜がとけた。次は明るいふちのマスへ。');
}
function tileIndex(e){
 const r=board.getBoundingClientRect();
 const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 return x<0||x>=1||y<0||y>=1?null:(y*M.rows|0)*M.cols+(x*M.cols|0);
}
board.addEventListener('pointerdown',e=>{
 if(pointer!==null||e.button!==0)return;
 const i=tileIndex(e);if(i===null)return;
 pointer=e.pointerId;last=i;board.setPointerCapture(e.pointerId);tryTile(i);
});
board.addEventListener('pointermove',e=>{
 if(pointer!==e.pointerId)return;
 const i=tileIndex(e);
 if(i===null){last=null;return}
 if(i===last)return;
 // Traverse fast, axis-aligned strokes without skipping panes. A diagonal never opens a disconnected tile.
 if(last!==null&&(i%M.cols===last%M.cols||(i/M.cols|0)===(last/M.cols|0))){
  const step=(i>last?1:-1)*(i%M.cols===last%M.cols?M.cols:1);
  for(let k=last+step;k!==i;k+=step)tryTile(k,false);
 }
 last=i;tryTile(i,false);
});
function endPointer(e){if(e.pointerId===pointer){pointer=null;last=null}}
for(const event of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(event,endPointer);
board.addEventListener('click',e=>{
 const b=e.target.closest('.tile');
 if(b&&e.detail===0)tryTile(Number(b.dataset.index));
});
board.addEventListener('keydown',e=>{
 const dx={ArrowLeft:-1,ArrowRight:1}[e.key],dy={ArrowUp:-1,ArrowDown:1}[e.key];
 if(dx===undefined&&dy===undefined)return;
 e.preventDefault();
 const x=focus%M.cols+(dx||0),y=(focus/M.cols|0)+(dy||0);
 if(x<0||x>=M.cols||y<0||y>=M.rows)return;
 tiles[focus].tabIndex=-1;focus=y*M.cols+x;tiles[focus].tabIndex=0;tiles[focus].focus({preventScroll:true});
});
board.addEventListener('focusin',e=>{
 if(!e.target.matches('.tile'))return;
 const i=Number(e.target.dataset.index);tiles[focus].tabIndex=-1;focus=i;e.target.tabIndex=0;
});
$('reset').onclick=()=>{state=M.fresh();pointer=null;last=null;focus=M.start[0];draw(ready)};
$('help').onclick=()=>{const el=$('instructions');el.hidden=!el.hidden;$('help').setAttribute('aria-expanded',String(!el.hidden))};
draw(ready);
