"use strict";
const {gates,boatY,speed,create,step}=River;
const $=id=>document.getElementById(id),canvas=$("river"),ctx=canvas.getContext("2d");
const W=960,H=440; let silhouette=1,state=create(),last=0,carry=0,seen=0,lastOutcome="ready";
let captures=new Map(),keys=new Map();
const from=(m,n)=>Array.from(m.values()).includes(n), input=n=>from(captures,n)||from(keys,n);
function reset(){
  captures.clear();keys.clear();$("left").classList.remove("pressed");$("right").classList.remove("pressed");
  state=create();seen=0;lastOutcome="ready";carry=0;
  $("score").textContent="ゲート 0 / 6";$("lives").textContent="余力 3";
  $("feedback").textContent="長押しでスタート";$("result").hidden=true;
  draw();
}
for(const [id,n] of [["left",0],["right",1]]){
  const el=$(id);
  el.addEventListener("pointerdown",e=>{if(e.button!==0||!$("result").hidden)return;e.preventDefault();captures.set(e.pointerId,n);el.setPointerCapture(e.pointerId);});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])
    el.addEventListener(type,e=>captures.delete(e.pointerId));
  el.addEventListener("click",e=>{
    if(e.detail!==0||!$("result").hidden)return;
    // Button activation via assistive tech or Enter/Space also applies a stroke.
    for(let i=0;i<14;i++)step(state,n===0,n===1,1/120);
  });
}
const bind={KeyA:0,KeyD:1,ArrowRight:0,ArrowLeft:1};
window.addEventListener("keydown",e=>{if(Object.hasOwn(bind,e.code)&&$("result").hidden){e.preventDefault();keys.set(e.code,bind[e.code]);}});
window.addEventListener("keyup",e=>keys.delete(e.code));
function clear(){captures.clear();keys.clear();last=0;carry=0;}
window.addEventListener("blur",clear); document.addEventListener("visibilitychange",clear);
$("retry").onclick=()=>{reset();$("left").focus({preventScroll:true});};
$("reset").onclick=()=>{reset();$("left").focus({preventScroll:true});};
const rocks=[
 [.074,.17,.044],[.143,.325,.022],[.074,.795,.053],
 [.872,.095,.028],[.917,.328,.051],[.861,.737,.034],[.934,.862,.027],
 [.102,.94,.016],[.912,.582,.016]
];
const foam=[
 [.283,.053,24],[.364,.081,42],[.333,.135,47],[.401,.197,46],[.363,.273,60],[.332,.368,54],[.27,.578,53],
 [.323,.583,75],[.246,.692,58],[.22,.8,53],[.304,.9,69],[.34,.953,44],
 [.606,.078,50],[.644,.034,39],[.664,.147,38],[.716,.30,44],[.54,.351,41],[.564,.418,55],
 [.708,.515,66],[.72,.37,61],[.708,.608,72],[.645,.697,53],[.664,.794,64],[.697,.914,48],[.658,.969,59],[.452,.698,49]
];
function poly(x,y,rx,ry,n,seed){
  ctx.beginPath();
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,z=.82+.18*Math.sin(i*8.71+seed)**2; const X=x+Math.cos(a)*rx*z,Y=y+Math.sin(a)*ry*z;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y);}
  ctx.closePath();ctx.fill();
}
function line(x,y,w,z,t){
  ctx.beginPath();ctx.moveTo(x-w/2,y+z/2);ctx.quadraticCurveTo(x-t,y-z*.3,x+w/2,y-z/2);ctx.quadraticCurveTo(x+t,y+z*.28,x-w/2,y+z/2);ctx.fill();
}
function draw(){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle="#15533e";ctx.fillRect(0,0,W,H);
  const t=state.t, wave=Math.sin(t*1.25)*14;
  ctx.beginPath();ctx.moveTo(245+wave,0);
  ctx.bezierCurveTo(176+wave,100,275-wave,134,210-wave,218);
  ctx.bezierCurveTo(162-wave,287,85+wave,325,182+wave,440);
  ctx.lineTo(780+wave,440);
  ctx.bezierCurveTo(674+wave,332,804-wave,280,766-wave,191);
  ctx.bezierCurveTo(734-wave,107,664+wave,99,732+wave,0);ctx.closePath();
  ctx.fillStyle="#1da59e";ctx.fill();
  ctx.save();ctx.clip();
  ctx.fillStyle="#a7ead3";
  for(const [x,y,w] of foam){
    const Y=((y+t*.214)%1)*H;
    ctx.globalAlpha=.72+.11*Math.sin(y*73);
    line(W*x,Y,w,10+w/7,5);
  }
  ctx.restore();
  ctx.fillStyle="#82a88c";
  rocks.forEach(([x,y,r],i)=>poly(x*W,((y+t*.214)%1)*H,r*W,r*W*.89,7+i%3,i*4));
  gates.forEach((g,i)=>{
    const y=(g.y+t*speed)*H;if(y< -15||y>H+15)return;
    const mark=state.marks[i],l=(g.c-g.w/2)*W,r=(g.c+g.w/2)*W;
    ctx.globalAlpha=mark ? (mark.pass ? .78 : .50) : 1;
    ctx.strokeStyle=mark?.pass?"#bdf3bc":"#f8e7a0";
    ctx.lineWidth=3.2;ctx.lineCap="round";ctx.setLineDash([8,9]);
    ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(r,y);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=mark?.pass?"#bdf3bc":"#f87364";
    for(const x of [l,r]){ctx.beginPath();ctx.ellipse(x,y,9.3,9.3*silhouette,0,0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1;
  });
  ctx.save();ctx.translate(state.x*W,boatY*H);ctx.scale(1,silhouette);
  ctx.rotate(state.v*1.6);
  ctx.fillStyle="#ffcb46";ctx.beginPath();ctx.roundRect(-39,-48,78,96,37);ctx.fill();
  ctx.fillStyle="#153d49";ctx.beginPath();ctx.roundRect(-25,-35,50,70,25);ctx.fill();
  for(const [side,n] of [[-1,0],[1,1]]){
    ctx.save();ctx.translate(side*32,-4);ctx.rotate(-side*(.64+(input(n) ? .25*Math.sin(t*16) : 0)));
    ctx.fillStyle="#fff0cb";ctx.fillRect(-2,0,4,50);ctx.beginPath();ctx.roundRect(-8,36,16,25,3);ctx.fill();ctx.restore();
  }
  ctx.restore();
}
function match(){
  const box=canvas.getBoundingClientRect(), dpr=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr));
  // Keep raft and buoys from elongating on narrow portrait displays.
  silhouette=Math.min(1.05,(canvas.width/W)/(canvas.height/H));
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);draw();
}
new ResizeObserver(match).observe(canvas);
function frame(now){
  const dt=last?Math.min(.06,(now-last)/1e3):0; last=now;
  if(!document.hidden){
    const l=input(0),r=input(1);
    $("left").classList.toggle("pressed",l);$("right").classList.toggle("pressed",r);
    carry+=dt;
    while(carry>=1/120){step(state,l,r,1/120);carry-=1/120;}
    if(state.outcome==="play"&&lastOutcome==="ready")$("feedback").textContent="4つ以上くぐればクリア";
    if(state.next!==seen){
      seen=state.next;
      $("score").textContent="ゲート "+state.score+" / 6";$("lives").textContent="余力 "+state.lives;
      $("feedback").textContent=state.marks[seen-1].pass?"通過！":"外れた。余力 −1";
    }
    if(lastOutcome!==state.outcome&&["loss","win"].includes(state.outcome)){
      const win=state.outcome==="win";
      $("resultTitle").textContent=win?"クリア！":"流れに負けた";
      $("resultText").textContent="通過 "+state.score+" / 6";
      $("result").hidden=false;
      $("resultTitle").focus({preventScroll:true});
      captures.clear();keys.clear();
    }
    if(state.outcome!==lastOutcome||state.outcome==="play"||l||r)draw();
    lastOutcome=state.outcome;
  }
  requestAnimationFrame(frame);
}
match();requestAnimationFrame(frame);
