(function (root, make) {const api=make(); if(typeof module==='object')module.exports=api;else root.Cinema=api;})(typeof globalThis==='object'?globalThis:this,()=>{
  const cuts=[{end:33,lo:30,hi:65,name:'灯台がともる'},{end:68,lo:48,hi:76,name:'沖を船が渡る'},{end:100,lo:27,hi:56,name:'入り江に帰る'}];
  const scene=s=>cuts.find(c=>s.film<c.end)||cuts[2];
  const create=()=>({speed:0, film:0, strain:0, time:0, status:'ready'});
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  function step(s, dt, held){
    if(s.status==='ready'&&!held||s.status==='won'||s.status==='lost')return s;
    dt=clamp(dt,0,.05);
    const n={...s,status:'playing',time:s.time+dt};
    n.speed=clamp(s.speed+(held?58:-43)*dt,0,100);
    const {lo,hi}=scene(s), okay=n.speed>=lo&&n.speed<=hi;
    if(okay){n.film=clamp(s.film+9.3*dt,0,100);n.strain=clamp(s.strain-30*dt,0,100);}
    else if(n.time>.85){n.strain=clamp(s.strain+(n.speed>hi?54:33)*dt,0,100);}
    if(n.strain>=100)n.status='lost';
    else if(n.film>=100)n.status='won';
    return n;
  }
  return {cuts,scene,create,step};
});
