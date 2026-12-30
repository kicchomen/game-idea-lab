(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GondolaCargo=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const TIME=45, TRIPS=3, CAP=4, DURATION=3;
 const initial=[[2,3,3,2,1],[1,3,3,2,2]];
 const sum=items=>items.reduce((a,b)=>a+b.weight,0);
 const create=()=>({mode:'ready',elapsed:0,trips:0,progress:0,queues:initial.map((a,s)=>a.map((weight,i)=>({weight,id:s+'-'+i}))),loads:[[],[]],delivered:[0,0],reason:'最初の荷物を選ぼう'});
 const weights=s=>s.loads.map(l=>sum(l.map(x=>x.item)));
 const remaining=(s,side)=>sum(s.queues[side])+weights(s)[side];
 const canChoose=(s,side,index)=>['ready','loading'].includes(s.mode)&&[0,1].includes(side)&&[0,1].includes(index)&&!!s.queues[side][index]&&weights(s)[side]+s.queues[side][index].weight<=CAP;
 const canUndo=(s,side)=>['ready','loading'].includes(s.mode)&&[0,1].includes(side)&&s.loads[side].length>0;
 function choose(s,side,index){
  if(!canChoose(s,side,index))return false;
  const [item]=s.queues[side].splice(index,1);s.loads[side].push({item,index});
  if(s.mode==='ready')s.mode='loading';
  s.reason='左右の重さを合わせよう';return true;
 }
 function undo(s,side){
  if(!canUndo(s,side))return false;
  const {item,index}=s.loads[side].pop();s.queues[side].splice(index,0,item);s.reason='荷物を戻しました';return true;
 }
 function dispatchReason(s){
  if(!['ready','loading'].includes(s.mode))return '到着するまで待とう';
  const [a,b]=weights(s);
  if(a<2||b<2)return '両駅に重さ2以上を積もう';
  if(Math.abs(a-b)>1)return '重さの差を1以下にしよう';
  return '';
 }
 function dispatch(s){
  const reason=dispatchReason(s);
  if(reason){if(['ready','loading'].includes(s.mode))s.reason=reason;return false}
  s.mode='travel';s.progress=0;s.reason='出発しました！';return true;
 }
 function arrive(s){
  const [a,b]=weights(s);s.delivered[0]+=a;s.delivered[1]+=b;s.loads=[[],[]];s.trips++;s.progress=0;
  if(s.delivered.every(n=>n===11)){s.mode='won';s.reason='すべての荷物が届いた！';return}
  if(s.trips>=TRIPS){s.mode='lost';s.reason='3便で運び切れませんでした';return}
  s.mode='loading';s.reason='次の便の荷物を選ぼう';
  if(s.queues.some(q=>sum(q)>CAP*(TRIPS-s.trips)))s.reason='残り便数に対して荷物が多い！';
 }
 function advance(s,seconds){
  if(!Number.isFinite(seconds)||seconds<=0||!['loading','travel'].includes(s.mode))return;
  const dt=Math.min(seconds,TIME-s.elapsed), moving=s.mode==='travel', toArrival=moving?DURATION-s.progress*DURATION:Infinity;
  if(moving&&toArrival<=dt+1e-9){
   s.elapsed=Math.min(TIME,s.elapsed+toArrival);s.progress=1;arrive(s);
   if(!['won','lost'].includes(s.mode)&&dt>toArrival)advance(s,dt-toArrival);
  }else{s.elapsed=Math.min(TIME,s.elapsed+dt);if(moving)s.progress=Math.min(1,s.progress+dt/DURATION);}
  if(s.elapsed>=TIME-1e-9&&!['won','lost'].includes(s.mode)){s.elapsed=TIME;s.mode='lost';s.reason='時間切れ。荷合わせを見直そう'}
 }
 const position=s=>(s.trips%2===0?0:1)+(s.trips%2===0?1:-1)*s.progress;
 return {TIME,TRIPS,CAP,DURATION,initial,create,weights,remaining,canChoose,canUndo,choose,undo,dispatchReason,dispatch,advance,position};
});
