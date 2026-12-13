(function(root){
"use strict";
const gates=[
  {y:.46,c:.338,w:.180}, {y:.22,c:.626,w:.145}, {y:.025,c:.432,w:.122},
  {y:-.28,c:.625,w:.153}, {y:-.56,c:.314,w:.160}, {y:-.85,c:.499,w:.128}
];
const boatY=.81, speed=.143, hull=(39+9.3)/960, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function create(){return {x:.5,v:0,t:0,score:0,lives:3,next:0,outcome:"ready",marks:[]};}
function step(s,left,right,dt){
  if(s.outcome==="ready"){if(!left&&!right)return;s.outcome="play";}
  if(s.outcome!=="play"||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  const a=(+left)-(+right);
  s.v+=((.235*a+.044*Math.sin(s.t*2+.2))-s.v)*Math.min(1,dt*8.8);
  s.x=clamp(s.x+s.v*dt,.205,.795);
  s.t+=dt;
  while(s.next<gates.length && gates[s.next].y+s.t*speed>=boatY){
    const g=gates[s.next];
    // Account for the raft's visible capsule, its turn, and the buoys.
    const turnAllowance=Math.abs(Math.sin(s.v*1.6))*11/960;
    const pass=Math.abs(s.x-g.c)+hull+turnAllowance<=g.w/2;
    s.marks[s.next++]={pass,t:s.t};
    if(pass)s.score++;else s.lives--;
    if(s.lives===0){s.outcome="loss";return;}
  }
  if(s.next===gates.length)s.outcome="win";
}
const engine=Object.freeze({gates:Object.freeze(gates.map(Object.freeze)),boatY,speed,hull,create,step});
if(typeof module==="object")module.exports=engine;else root.River=engine;
})(typeof globalThis==="object"?globalThis:this);
