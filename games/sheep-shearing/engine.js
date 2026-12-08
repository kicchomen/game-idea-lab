(function (scope) {
  'use strict';
  const W=4,H=6, GOAL=22, RESTS=4, COOL=32;
  const bare=new Set([6,20]);
  const tiles=Object.freeze(Array.from({length:W*H},(_,i)=>i).filter(i=>!bare.has(i)));
  const risk=i=>i%W===0 || i%W===W-1 || i<W || i>=W*(H-1) ? 11 : 7;
  const init=()=>({stress:0,cut:[],rests:RESTS,status:'ready'});
  const terminal = s => s.status==='lost'||s.status==='won';
  function snip(s,i){
    if(terminal(s)||!tiles.includes(i)||s.cut.includes(i)) return s;
    const stress=Math.min(100,s.stress+risk(i)), cut=[...s.cut,i];
    return {stress,cut,rests:s.rests,status:stress>=100?'lost':cut.length===GOAL?'won':'play'};
  }
  function rest(s){
    if(terminal(s)||!s.rests||!s.stress) return s;
    return {...s,stress:Math.max(0,s.stress-COOL),rests:s.rests-1};
  }
  const api={tiles,risk,init,snip,rest,GOAL,RESTS,COOL};
  if(typeof module==='object'&&module.exports)module.exports=api;else scope.Sheep=api;
})(typeof globalThis!=='undefined'?globalThis:this);
