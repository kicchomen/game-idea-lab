(function(exports){
  'use strict';
  const W=280,H=320,K=5;
  // Piecewise Bézier strokes sampled at fixed arc-length; three real, different pen journeys.
  const curve=(p,a,b,c,count=50)=>Array.from({length:count+1},(_,i)=>{let t=i/count,u=1-t;return {x:u*u*u*p[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t*t*t*c[0],y:u*u*u*p[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*c[1]}});
  const routes=[
    curve([38,45],[134,17],[62,120],[140,137]).concat(curve([140,137],[259,172],[89,207],[242,272]).slice(1)),
    curve([35,51],[218,45],[249,103],[173,132]).concat(curve([173,132],[27,168],[67,233],[242,268]).slice(1)),
    curve([40,52],[90,5],[241,54],[209,110]).concat(curve([209,110],[190,153],[54,112],[70,184]).slice(1),curve([70,184],[85,241],[158,206],[240,275]).slice(1)),
  ];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function resample(route){let out=[route[0]],remain=K;for(let i=1;i<route.length;i++){let a={...route[i-1]},b=route[i];let d=dist(a,b);while(d>=remain){a={x:a.x+(b.x-a.x)*remain/d,y:a.y+(b.y-a.y)*remain/d};out.push(a);d=dist(a,b);remain=K}remain-=d}if(dist(out.at(-1),route.at(-1))>1)out.push(route.at(-1));return out}
  const paths=routes.map(resample);
  const cfg={duration:45,tolerance:13,reach:11,inkRate:.12,stainLimit:100,refillCost:3};
  function fresh(){return {mode:'ready',letter:0,index:0,ink:100,seconds:cfg.duration,stain:0,pen:{...paths[0][0]},drawing:false,trace:[],refills:0,completed:0,status:'金色の点から線をなぞろう'};}
  function begin(s,p){
    if(!['ready','play'].includes(s.mode)||s.ink<=0)return false;
    if(dist(s.pen,p)>20){s.status='ペン先の近くから再開';return false}
    if(s.mode==='ready')s.mode='play';
    s.drawing=true;s.status='見本の線をなぞろう';return true
  }
  function end(s){s.drawing=false}
  function tick(s,dt){if(s.mode!=='play'||!Number.isFinite(dt)||dt<=0)return;
    s.seconds=Math.max(0,s.seconds-dt);
    if(s.seconds<=0){s.mode='lost';s.drawing=false;s.status='時間切れ。もう一度書いてみよう'}
  }
  function refill(s){if(s.mode!=='play'||s.ink>92)return false;end(s);s.ink=100;s.refills++;tick(s,cfg.refillCost);if(s.mode==='play')s.status='インクを補充（3秒使用）';return true}
  function step(s,p){
    const path=paths[s.letter],d=dist(s.pen,p);if(d<.02)return;
    const target=path[Math.min(s.index+1,path.length-1)];
    const prev=path[s.index];
    let good=Math.min(dist(p,target),dist(p,prev))<=cfg.tolerance;
    s.trace.push({a:{...s.pen},b:{...p},good});s.pen={...p};
    s.ink=Math.max(0,s.ink-d*cfg.inkRate*(good?1:2.4));
    if(!good){s.stain+=d;s.status='にじむ！ 見本へ戻ろう';}
    else{s.status='見本の線をなぞろう';if(dist(p,target)<=cfg.reach && s.index<path.length-1)s.index++}
    if(s.stain>=cfg.stainLimit){s.mode='lost';s.status='にじみすぎた。もう一度書いてみよう';end(s);return}
    if(s.index>=path.length-1 && dist(p,path.at(-1))<=cfg.reach){
      s.completed++;end(s);
      if(s.completed===paths.length){s.mode='won';s.status='3通完成！ やさしい線が届いた';return}
      s.letter++;s.index=0;s.stain=0;s.pen={...paths[s.letter][0]};s.trace=[];s.status='次の手紙へ。金色の点から再開';return
    }
    if(s.ink<=0){end(s);s.status='インク切れ。補充しよう'}
  }
  function stroke(s,p){
    if(!s.drawing||s.mode!=='play'||!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;
    const a={...s.pen},b={x:Math.max(0,Math.min(W,p.x)),y:Math.max(0,Math.min(H,p.y))};
    let d=dist(a,b);const n=Math.max(1,Math.ceil(d/3)),letter=s.letter;
    for(let i=1;i<=n&&s.drawing&&s.mode==='play'&&s.letter===letter;i++){
      step(s,{x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n});
    }
    return true
  }
  Object.assign(exports,{W,H,paths,cfg,fresh,begin,end,tick,refill,stroke,dist});
})(typeof module==='object'&&module.exports?module.exports:(window.InkLetter={}));
