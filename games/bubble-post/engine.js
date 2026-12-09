(function(root,factory){
  const engine=factory();
  if(typeof module==='object'&&module.exports) module.exports=engine;
  else root.BubblePost=engine;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  'use strict';
  const W=640,H=530,LIMIT=30,LOW=.61,HIGH=.83,CHARGE=1.05,ORIGIN={x:296,y:363};
  const hoops=Object.freeze([{x:515,y:177,r:66,phase:0},{x:136,y:151,r:54,phase:1.9},{x:477,y:119,r:49,phase:4.0}].map(Object.freeze));
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const start=()=>({mode:'ready',phase:'idle',time:0,score:0,attempts:0,charge:0,bubble:null,delay:0,event:'begin',quality:null});
  const wind=s=>{const p=hoops[Math.min(s.score,2)].phase; return Math.sin((s.time-1.25)*1.92+p)*49+Math.sin(s.time*3.17+p*.31)*12;};
  function down(s){
    if(!['ready','play'].includes(s.mode)||s.phase!=='idle') return s;
    return {...s,mode:'play',phase:'charge',charge:0,event:'charging',quality:null};
  }
  function cancel(s){
    if(s.phase!=='charge')return s;
    return {...s,phase:'idle',charge:0,event:'begin'};
  }
  function release(s){
    if(s.mode!=='play'||s.phase!=='charge') return s;
    const q=s.charge, c={...s,attempts:s.attempts+1,quality:q};
    if(q>HIGH) return {...c,phase:'wait',delay:.48,event:'pop',bubble:null};
    const tiny=q<LOW;
    return {...c,phase:'flight',event:tiny?'small':'steer',
      bubble:{x:ORIGIN.x,y:ORIGIN.y,vx:0,vy:tiny?45+22*q:76+22*q,age:0,life:tiny?1.65:6,r:tiny?8+11*q:13+17*q}};
  }
  function advance(s,dt,dir){
    if(s.mode!=='play')return s;
    const time=s.time+dt;
    if(time>=LIMIT-1e-7)return {...s,time:LIMIT,mode:'lost',bubble:null,event:'lost'};
    let n={...s,time};
    if(s.phase==='charge') return {...n,charge:Math.min(1,s.charge+dt/CHARGE)};
    if(s.phase==='wait'){
      const delay=Math.max(0,s.delay-dt);
      return delay<=1e-6?{...n,phase:'idle',delay:0,charge:0}:{...n,delay};
    }
    if(s.phase!=='flight')return n;
    const h=hoops[s.score], b=s.bubble, breeze=wind(n);
    const v=b.vx+(breeze+dir*168-b.vx)*Math.min(1,dt*3.5);
    const x=b.x+v*dt,y=b.y-b.vy*dt,age=b.age+dt;
    // Interpolate horizontal position at the exact height of the hoop.
    if(b.y>=h.y&&y<=h.y){
      const at=b.x+(x-b.x)*(b.y-h.y)/(b.y-y);
      if(Math.abs(at-h.x)<=h.r-b.r*.63){
        const score=s.score+1;
        return {...n,score,mode:score===3?'won':'play',phase:'wait',delay:.54,bubble:null,event:score===3?'won':'hit'};
      }
      return {...n,phase:'wait',delay:.55,bubble:null,event:'miss'};
    }
    if(age>=b.life||x<b.r/2||x>W-b.r/2) return {...n,phase:'wait',delay:.5,bubble:null,event:age>=b.life?'small':'edge'};
    return {...n,bubble:{...b,x,y,age,vx:v}};
  }
  function step(s,seconds,dir=0){
    if(!Number.isFinite(seconds)||seconds<=0||s.mode!=='play')return s;
    let rest=Math.min(LIMIT,seconds);
    const steer=Number.isFinite(dir)?clamp(dir,-1,1):0;
    while(rest>1e-8&&s.mode==='play'){const dt=Math.min(rest,1/120);s=advance(s,dt,steer);rest-=dt;}
    return s;
  }
  return Object.freeze({W,H,LIMIT,LOW,HIGH,CHARGE,ORIGIN,hoops,start,wind,down,release,cancel,step});
});
