(()=>{'use strict';
const E=window.Trapeze,$=id=>document.getElementById(id);
const app=$('app'),l=$('left-rig'),r=$('right-rig'),ring=$('ring'),player=$('player'),arc=$('flight-arc'),stars=$('stars'),lives=$('lives'),stage=$('stage'),status=$('status'),jump=$('jump'),catchBtn=$('catch'),reset=$('reset'),result=$('result'),resTitle=$('result-title'),continueBtn=$('continue');
let s=E.create(),last=performance.now(),acc=0,previousMode='',lastStatus='',paused=false;
const fmt=x=>Number(x).toFixed(2);
function setRot(elem,pose){elem.setAttribute('transform','translate('+fmt(pose.px)+' '+fmt(pose.py)+') rotate('+fmt(-pose.theta*180/Math.PI)+')');}
function statusText(){
 if(s.mode==='won')return '大成功！3つの星をつかんだ！';
 if(s.mode==='lost')return 'もう一度チャレンジ！';
 if(s.mode==='miss')return s.reason+' 残り'+s.lives+'回';
 if(s.mode==='flight')return E.canCatch(s)?'今だ！ キャッチ！':'光る輪へ！ キャッチのタイミングを見よう';
 return s.reason&&s.time<.7?s.reason:'タイミングを見てジャンプ！';
}
function draw(){
 const a=E.rig(0,s.time,s.stage),b=E.rig(1,s.time,s.stage),t=E.target(s);
 setRot(l,a);setRot(r,b);
 const h=E.held(s),p=s.mode==='flight'?{x:s.x,y:s.y}:h;
 const angle=s.mode==='flight'?(s.side===0?24:-24):(-h.theta*180/Math.PI*.65);
 player.setAttribute('transform','translate('+fmt(p.x)+' '+fmt(p.y)+') rotate('+fmt(angle)+') scale('+(s.side===1?-1:1)+' 1)');
 if(['miss','lost'].includes(s.mode))player.setAttribute('opacity','0'); else player.setAttribute('opacity','1');
 ring.setAttribute('transform','translate('+fmt(t.x)+' '+fmt(t.y)+')'); 
 const ready=E.canCatch(s);
 ring.setAttribute('opacity',s.mode==='hold'||s.mode==='flight'?'1':'0');
 const q=E.held(s),m=E.preview(s,.45),e=E.preview(s,.9);
 arc.setAttribute('d',s.mode==='hold'?'M'+fmt(q.x)+' '+fmt(q.y)+' Q'+fmt(m.x)+' '+fmt(m.y-22)+' '+fmt(e.x)+' '+fmt(e.y):'');
 arc.setAttribute('opacity',E.launchQuality(s)?'1':'.38');
 for(let i=0;i<3;i++)$('star'+i).setAttribute('opacity',i<s.stars?'.25':i===s.stars?'1':'.62');
 app.dataset.mode=s.mode;app.dataset.ready=String(ready);app.dataset.time=fmt(s.time);app.dataset.stars=String(s.stars);app.dataset.lives=String(s.lives);app.dataset.flight=fmt(s.flightTime);
 if(stars.textContent!==s.stars+'/3')stars.textContent=s.stars+'/3';
 const hearts='♥'.repeat(s.lives)+'♡'.repeat(3-s.lives);if(lives.textContent!==hearts){lives.textContent=hearts;lives.setAttribute('aria-label','残り'+s.lives+'回');}
 stage.textContent=String(Math.min(3,s.stage+1));
 jump.setAttribute('aria-disabled',String(s.mode!=='hold'));catchBtn.setAttribute('aria-disabled',String(s.mode!=='flight'));
 const msg=statusText();if(msg!==lastStatus){status.textContent=msg;lastStatus=msg;}
 if(s.mode!==previousMode){
   result.hidden=!['miss','lost','won'].includes(s.mode);
   if(!result.hidden){resTitle.textContent=s.mode==='won'?'3つの星をつかんだ！':s.mode==='lost'?'チャレンジ終了':s.reason;continueBtn.textContent=s.mode==='miss'?'次のチャレンジ':'もう一度';if(document.activeElement!==reset)continueBtn.focus({preventScroll:true});}
   previousMode=s.mode;
 }
}
function frame(now){let d=Math.min(.05,(now-last)/1000);last=now;if(!paused){acc+=d;while(acc>=E.DT){E.step(s);acc-=E.DT;}}draw();requestAnimationFrame(frame);}
function newRound(){s=E.create();acc=0;draw();jump.focus({preventScroll:true});}
jump.addEventListener('click',()=>{E.jump(s);draw();});
catchBtn.addEventListener('click',()=>{E.catchBar(s);draw();});
reset.addEventListener('click',newRound);
continueBtn.addEventListener('click',()=>{if(s.mode==='miss'){E.retry(s);draw();jump.focus({preventScroll:true});}else newRound();});
document.addEventListener('keydown',e=>{if(e.repeat)return;if((e.target===reset||e.target===continueBtn)&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='Space'){e.preventDefault();E.jump(s);draw();}else if(e.code==='KeyC'||e.code==='Enter'){e.preventDefault();E.catchBar(s);draw();}else if(e.code==='KeyR'){newRound();}});
document.addEventListener('visibilitychange',()=>{paused=document.hidden;last=performance.now();acc=0;});window.addEventListener('blur',()=>{paused=true;});window.addEventListener('focus',()=>{paused=false;last=performance.now();acc=0;});
draw();requestAnimationFrame(frame);
})();
