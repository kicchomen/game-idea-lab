(function(root,build){if(typeof module==='object')module.exports=build();else root.Laundry=build()})(globalThis,()=>{
 const pattern=[0,1,2,1,0,2,1,0,2,0,1,2,1,0,2,1,2,0,1,0];
 const labels=['左','中','右'];
 const limit=350, target=10, interval=20;
 const cloud=t=>pattern[Math.min(pattern.length-1,Math.floor(t/interval))];
 const reset=()=>({t:0,awning:0,dry:[23,48,76],counts:[0,0,0],status:'ready',delivered:0,flashes:[0,0,0]});
 function move(s,i){if((s.status==='ready'||s.status==='pause'||s.status==='play')&&Number.isInteger(i)&&i>=0&&i<=2){s.status='play';s.awning=i;}}
 function step(s){
  if(s.status!=='play')return;
  const wet=cloud(s.t);
  for(let i=0;i<3;i++){
   s.flashes[i]=Math.max(0,s.flashes[i]-1);
   const change=i===wet?(i===s.awning?0.58:-3.5):(i===s.awning?0.42:1.51);
   s.dry[i]=Math.max(0,s.dry[i]+change);
   if(s.dry[i]>=100){s.dry[i]=[18,10,28][i];s.delivered++;s.counts[i]++;s.flashes[i]=6;}
  }
  s.t++;
  if(s.delivered>=target)s.status='won';
  else if(s.t===limit)s.status='lost';
 }
 return {reset,move,step,cloud,labels,limit,target,interval};
});
