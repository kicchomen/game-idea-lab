(function(root){
 'use strict';
 const DT=1/60, STOPS=[115,265], MAX=8.9, BRAKE=1.65, LIMIT=56, ZONE=4;
 const forces={power:1.25,coast:-.18,brake:-BRAKE};
 function start(){return {x:0,v:0,time:0,stop:0,mode:'coast',state:'run',reason:'',dwell:0};}
 function setMode(s,mode){if(s.state==='run' && Object.hasOwn(forces,mode)) s.mode=mode;}
 function step(s){
   if(s.state!=='run') return s;
   s.time+=DT;
   const v=Math.max(0,Math.min(MAX,s.v+forces[s.mode]*DT));
   s.x+=(s.v+v)*.5*DT; s.v=v;
   const delta=STOPS[s.stop]-s.x;
   if(delta < -ZONE){s.state='lost';s.reason='停車位置を通り過ぎました';return s;}
   if(s.time>=LIMIT){s.state='lost';s.reason='時間切れです';return s;}
   if(Math.abs(delta)<=ZONE && v<.001 && s.mode!=='power'){
     s.dwell+=DT;
     if(s.dwell>=.5){
       s.stop++;s.dwell=0;s.mode='coast';
       if(s.stop===STOPS.length) s.state='won';
     }
   } else s.dwell=0;
   return s;
 }
 const braking=s=>s.v*s.v/(2*BRAKE);
 const API={start,setMode,step,braking,DT,STOPS,MAX,LIMIT,ZONE};
 if(typeof module==='object'&&module.exports)module.exports=API;else root.Tram=API;
})(globalThis);
