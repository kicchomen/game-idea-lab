(function(root,factory){
  const E=factory(); if(typeof module==='object'&&module.exports)module.exports=E; else root.Trapeze=E;
})(globalThis,function(){
  'use strict';
  const W=400,H=400,DT=1/120,L=130,PIVOT_Y=55,GRAVITY=260,AMP=.76,OMEGA=2.15,RADIUS=32,REQUIRED=3;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function rig(side, t, stage=0) {
    const dir=side===0?1:-1;
    const phase=OMEGA*t + .20 + (side===stage%2?0:1.12);
    const theta=dir*AMP*Math.sin(phase), angular=dir*AMP*OMEGA*Math.cos(phase);
    const px=side===0?46:354;
    return {px,py:PIVOT_Y,x:px+L*Math.sin(theta),y:PIVOT_Y+L*Math.cos(theta),
            vx:L*Math.cos(theta)*angular,vy:-L*Math.sin(theta)*angular,theta};
  }
  function create(){return {mode:'hold',stage:0,side:0,stars:0,lives:3,time:0,flightTime:0,x:0,y:0,vx:0,vy:0,reason:'',jumped:0,caught:0};}
  function direction(s){return s.side===0?1:-1;}
  function held(s){return rig(s.side,s.time,s.stage);}
  function target(s){return rig(1-s.side,s.time,s.stage);}
  function launch(s){const p=held(s),d=direction(s),speed=p.vx*d;return {x:p.x,y:p.y,vx:d*(152+clamp(speed*.87,-75,180)),vy:-147+p.vy*.22};}
  function preview(s,at=.8){const p=launch(s);return{x:p.x+p.vx*at,y:p.y+p.vy*at+GRAVITY*at*at/2};}
  function miss(s,reason){s.lives--;s.reason=reason;s.flightTime=0;s.mode=s.lives>0?'miss':'lost';}
  function jump(s){if(s.mode!=='hold')return false;Object.assign(s,launch(s));s.mode='flight';s.flightTime=0;s.jumped++;s.reason='';return true;}
  function canCatch(s){if(s.mode!=='flight')return false;const t=target(s);return s.flightTime>=.18 && Math.hypot(s.x-t.x,s.y-t.y)<=RADIUS;}
  function catchBar(s){
    if(s.mode!=='flight')return false;
    if(!canCatch(s)){miss(s,s.flightTime<.30?'早すぎた！':'タイミングがずれた！');return false;}
    s.caught++;s.stars++;s.reason='ナイスキャッチ！';
    if(s.stars>=REQUIRED){s.mode='won';s.side=1-s.side;return true;}
    s.side=1-s.side;s.stage++;s.time=0;s.flightTime=0;s.mode='hold';return true;
  }
  function retry(s){if(s.mode!=='miss')return false;s.mode='hold';s.time=0;s.flightTime=0;s.reason='';return true;}
  function step(s,dt=DT){
    if(!Number.isFinite(dt)||dt<=0||dt>.1)throw Error('invalid dt');
    if(s.mode==='hold'){s.time+=dt;return;}
    if(s.mode==='flight'){s.time+=dt;s.flightTime+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt+GRAVITY*dt*dt/2;s.vy+=GRAVITY*dt;
      if(s.flightTime>1.65 || s.y>H-88||s.x<-30||s.x>W+30)miss(s,'落ちる前につかもう！');}
  }
  function launchQuality(s){const p=held(s);const inward=p.vx*direction(s);return inward>115 && p.x*direction(s)<(s.side===0?155:-245);}
  return {W,H,DT,RADIUS,REQUIRED,rig,create,launch,preview,step,jump,canCatch,catchBar,retry,launchQuality,held,target};
});
