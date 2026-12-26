(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MagnetEngine=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const LIMIT=40, GOAL=6, MAX_MISS=3;
const PATTERN=[['blue',.12],['red',-.12],['blue',.18],['red',-.2],['red',.12],['blue',-.16],['red',-.17],['blue',.2],['red',.18]];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function spawn(index){const [color,drift]=PATTERN[index%PATTERN.length];return {color,x:.5,y:0,vx:drift,pin:0};}
function create(){return {phase:'ready',time:LIMIT,correct:0,miss:0,index:0,ball:spawn(0),feedback:'',feedbackTime:0,left:false,right:false,paused:false};}
function start(s){if(s.phase==='ready'){s.phase='playing';s.paused=false}return s;}
function setInput(s,left,right){s.left=!!left;s.right=!!right;return s;}
function settle(s,correct,reason){if(correct)s.correct++;else s.miss++;s.feedback=correct?'仕分け成功！':reason;s.feedbackTime=.65;s.ball=null;s.index++;if(s.correct>=GOAL){s.phase='won';s.feedback='工房のお仕事 完了！'}else if(s.miss>=MAX_MISS){s.phase='lost';s.feedback='ミスが3回。再挑戦しよう'};if(s.phase!=='playing'){s.left=false;s.right=false;s.paused=false;}return s;}
function step(s,delta){if(s.phase!=='playing'||s.paused||!Number.isFinite(delta)||delta<=0)return s;let rest=Math.min(delta,.15);while(rest>1e-7&&s.phase==='playing'){
 const dt=Math.min(rest,.016);rest-=dt;s.time=Math.max(0,s.time-dt);if(s.time<=0){s.phase='lost';s.feedback='時間切れ。再挑戦しよう';s.left=s.right=false;break;}
 if(!s.ball){s.feedbackTime=Math.max(0,s.feedbackTime-dt);if(s.feedbackTime===0){s.ball=spawn(s.index);s.feedback=''}continue;}
 const b=s.ball,pull=(s.right?1:0)-(s.left?1:0),strength=b.y>.12&&b.y<.78?1.15:.30;
 b.vx=clamp(b.vx+(pull*strength-b.vx*1.9)*dt,-.53,.53);
 b.x+=b.vx*dt;b.y+=dt*(.19+.045*b.y);
 if(b.x<.075){b.x=.075;b.vx=Math.abs(b.vx)*.23;}else if(b.x>.925){b.x=.925;b.vx=-Math.abs(b.vx)*.23;}
 const pinned=(b.y>.26&&b.y<.70)&&((pull<0&&b.x<.135)||(pull>0&&b.x>.865));
 b.pin=pinned?b.pin+dt:Math.max(0,b.pin-dt*2);
 if(b.pin>=.23){settle(s,false,'磁石にくっついた！ 早めに離そう');continue;}
 if(b.y>=1){const side=b.x<.47?'blue':b.x>.53?'red':'center';settle(s,side===b.color,side==='center'?'仕切りに当たった！':'反対の箱に入った！');}
}return s;}
function pause(s,on){if(s.phase==='playing'){s.paused=!!on;s.left=s.right=false;}return s;}
return {LIMIT,GOAL,MAX_MISS,PATTERN,create,start,setInput,step,pause};
});
