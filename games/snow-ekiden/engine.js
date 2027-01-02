(function(root,factory){const engine=factory();if(typeof module==='object')module.exports=engine;else root.Race=engine})(globalThis,function(){
 const length=800,limit=30,rivalTime=27.0;
 const segments=[{name:'平地',end:220,speeds:[21,29,37],energy:[3,-1,-7]},{name:'上り',end:500,speeds:[19,24,31],energy:[3,-5,-12]},{name:'下り',end:800,speeds:[26,35,49],energy:[4,0,-5]}];
 const initial=()=>({phase:'ready',elapsed:0,distance:0,energy:100,mode:1});
 const terrain=d=>segments.find(s=>d<s.end)||segments[2];
 function select(s,mode){if(!Number.isInteger(mode)||mode<0||mode>2||!['ready','running'].includes(s.phase))return s;return {...s,mode,phase:'running'};}
 function step(s,dt){if(s.phase!=='running'||!Number.isFinite(dt)||dt<=0)return s;let left=dt,n={...s};
 while(left>1e-8&&n.phase==='running'){let seg=terrain(n.distance),v=seg.speeds[n.mode],e=seg.energy[n.mode];let t=Math.min(left,(seg.end-n.distance)/v,limit-n.elapsed,e<0?n.energy/-e:Infinity);
 n.elapsed+=t;n.distance=Math.min(length,n.distance+v*t);n.energy=Math.max(0,Math.min(100,n.energy+e*t));left-=t;
 if(n.distance>=length-1e-7)n.phase=n.elapsed<rivalTime?'won':'lost';else if(n.energy<=1e-7||n.elapsed>=limit-1e-7)n.phase='lost';
 }
 return n;}
 const rival=s=>Math.min(length,length*s.elapsed/rivalTime);
 return {initial,select,step,terrain,rival,length,limit,rivalTime,segments};
});
