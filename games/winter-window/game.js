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
function gridPoint(e){
 const r=board.getBoundingClientRect();
 const x=(e.clientX-r.left)*M.cols/r.width,y=(e.clientY-r.top)*M.rows/r.height;
 return x>=0&&x<M.cols&&y>=0&&y<M.rows?{x,y}:null;
}
const indexAt=(x,y)=>Math.floor(y)*M.cols+Math.floor(x);
function sweep(from,to){
 const dx=to.x-from.x,dy=to.y-from.y;
 if(!dx&&!dy)return;
 const cuts=[0,1];
 function collect(origin,delta,limit){
  if(!delta)return;
  for(let boundary=1;boundary<limit;boundary++){
   const t=(boundary-origin)/delta;
   if(t>0&&t<1)cuts.push(t);
  }
 }
 collect(from.x,dx,M.cols);collect(from.y,dy,M.rows);
 cuts.sort((a,b)=>a-b);
 // Sample each interior interval in order. Exact corner crossings never add side panes.
 for(let i=1;i<cuts.length;i++){
  if(cuts[i]-cuts[i-1]<=1e-10)continue;
  const t=(cuts[i]+cuts[i-1])/2;
  tryTile(indexAt(from.x+t*dx,from.y+t*dy),false);
 }
}
board.addEventListener('pointerdown',e=>{
 if(pointer!==null||e.button!==0)return;
 const point=gridPoint(e);if(!point)return;
 pointer=e.pointerId;last=point;board.setPointerCapture(e.pointerId);tryTile(indexAt(point.x,point.y));
});
function movePointer(e){
 const point=gridPoint(e);
 if(point){
  if(last)sweep(last,point);
  else tryTile(indexAt(point.x,point.y),false);
 }
 last=point;
}
board.addEventListener('pointermove',e=>{
 if(pointer!==e.pointerId)return;
 for(const sample of e.getCoalescedEvents?.()??[])movePointer(sample);
 movePointer(e);
});
function endPointer(e){if(e.pointerId===pointer){pointer=null;last=null}}
board.addEventListener('pointerup',e=>{
 if(pointer!==e.pointerId)return;
 movePointer(e);endPointer(e);
});
for(const event of ['pointercancel','lostpointercapture'])board.addEventListener(event,endPointer);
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
