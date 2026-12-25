(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CandyEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const TARGET=3, LIMIT=45, MAX=4;
  const stages=[[0,0,0,0,0,0,0,0],[2,0,1,2,0,1,2,0],[1,2,0,1,0,2,0,2]];
  function fresh(){return {status:'ready',time:0,sector:1,served:0,spoiled:0,batch:[...stages[0]],message:'棒を回して、糸をまんべんなく巻こう'};}
  function clock(s,dt){if(s.status!=='play'||!Number.isFinite(dt)||dt<=0)return s;const time=Math.min(LIMIT,s.time+dt);return {...s,time,status:time>=LIMIT?'loss':'play',message:time>=LIMIT?'時間切れ！もう一度挑戦しよう':s.message};}
  function action(s,what){if(!['left','right','wrap'].includes(what)||!['ready','play'].includes(s.status))return s;
    if(s.status==='ready')s={...s,status:'play'};
    if(what==='left'||what==='right')return {...s,sector:(s.sector+(what==='left'?7:1))%8,message:'金色の方向に糸を重ねよう'};
    const b=[...s.batch];b[s.sector]++;
    if(b[s.sector]>MAX)return {...s,spoiled:s.spoiled+1,batch:[...stages[s.served]],message:'巻きすぎ！この一本を作り直そう'};
    if(b.every(x=>x>=TARGET)){
      const served=s.served+1;
      return {...s,served,status:served===3?'win':'play',batch:served===3?b:[...stages[served]],message:served===3?'3本完成！お祭り大成功！':'ふわふわ！次の一本を作ろう'};
    }
    return {...s,batch:b,message:b[s.sector]>=TARGET?'この方向は十分！次へ回そう':'ふくらんできた！'};
  }
  function progress(s){return Math.round(s.batch.reduce((a,b)=>a+Math.min(TARGET,b),0)/(8*TARGET)*100);}
  return {fresh,clock,action,progress,TARGET,LIMIT,MAX,stages};
});
