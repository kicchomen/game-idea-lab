(function(root,factory){if(typeof module==='object')module.exports=factory();else root.Campfire=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const DURATION=45,TARGET=25,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function windAt(t){return (t>=8&&t<17)||(t>=21&&t<30)||(t>=34&&t<44)?'strong':'weak'}
  function create(){return {phase:'ready',elapsed:0,heat:56,sparks:18,warmth:0,logs:6,burn:0,shield:0,fanCooldown:0,logCooldown:0,shieldCooldown:0,wind:'weak',message:'薪・風・火力のバランスを取ろう'}}
  function start(s){if(s.phase==='ready')s.phase='playing';return s}
  function action(s,key){
    if(s.phase==='ready')start(s);if(s.phase!=='playing')return false;
    if(key==='log'&&s.logs>0&&s.logCooldown<=0){s.logs--;s.burn+=4.4;s.logCooldown=1.6;s.heat=clamp(s.heat+3,0,100);s.message='薪をくべた。少しずつ火力が上がる';return true}
    if(key==='fan'&&s.fanCooldown<=0){s.heat=clamp(s.heat+13,0,100);s.sparks=clamp(s.sparks+15,0,100);s.fanCooldown=2.3;s.message='火力アップ、火の粉にも注意';return true}
    if(key==='shield'&&s.shieldCooldown<=0){s.shield=7;s.shieldCooldown=11;s.sparks=clamp(s.sparks-8,0,100);s.message='7秒間の風よけ！';return true}return false;
  }
  function tick(s,dt){
    if(s.phase!=='playing'||!Number.isFinite(dt)||dt<=0)return;
    // Fixed small increments preserve deterministic results at different frame rates.
    while(dt>1e-8&&s.phase==='playing'){
      const n=Math.min(.05,dt,DURATION-s.elapsed);dt-=n;s.elapsed+=n;s.wind=windAt(s.elapsed);
      const exposed=s.wind==='strong'&&s.shield<=0;
      const feed=s.burn>0?6.4:0;
      s.burn=Math.max(0,s.burn-n);s.shield=Math.max(0,s.shield-n);
      for(const k of ['fanCooldown','logCooldown','shieldCooldown'])s[k]=Math.max(0,s[k]-n);
      s.heat=clamp(s.heat+(feed-(exposed?5.4:2.7))*n,0,100);
      const rise=exposed?11.5:0;const hot=s.heat>78?4.0:0;
      s.sparks=clamp(s.sparks+(rise+hot-(s.shield>0?5.2:2.4))*n,0,100);
      if(s.heat>=45&&s.heat<=78&&s.sparks<70)s.warmth=Math.min(TARGET,s.warmth+n);
      if(s.sparks>=100){s.phase='lost';s.message='火の粉が増えすぎた！';}
      else if(s.heat<=0){s.phase='lost';s.message='火力がゼロに。火を保とう';}
      else if(s.warmth>=TARGET-1e-8){s.warmth=TARGET;s.phase='won';s.message='25のぬくもりを集めた！';}
      else if(s.elapsed>=DURATION-1e-8){s.elapsed=DURATION;s.phase='lost';s.message='時間切れ。適温を長く保ってみよう';}
    }
  }
  function pause(s){if(s.phase==='playing'){s.phase='paused';return true}if(s.phase==='paused'){s.phase='playing';return true}return false}
  return {create,start,action,tick,pause,windAt,DURATION,TARGET};
});
