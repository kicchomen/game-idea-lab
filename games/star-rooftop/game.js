'use strict';
const $=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll('[data-move]')];
let state=Rooftop.newMatch(), messageTimer;
const poses={heavy:['WIND UP','相手が大振りをためている',3],guard:['GUARD','相手が両腕でガードしている',1],open:['OPEN','相手が腕を下ろしている',0]};
function meter(id,n){$(id).value=n;$(id+'-no').textContent=n;}
function paint(){
 const {turn,hp,rival,st,result,message}=state;
 const pose=poses[Rooftop.tell(state)];
 meter('you-hp',hp);meter('rival-hp',rival);meter('stamina',st);meter('rival-st',pose?.[2]??0);
 $('round').textContent=result?'TURN '+turn+' / 12':'TURN '+(turn+1)+' / 12';
 $('pose').textContent=result?(result==='win'?'YOU WIN!':'RIVAL WINS'):pose[0];
 $('hint').textContent=result?(result==='win'?'勝利！ もう一度試せるよ。':'敗北。構えを見て、もう一度。'):pose[1];
 $('feedback').textContent=message;
 $('event').textContent=message;
 $('event').hidden=!message;
 $('arena').dataset.result=result||'';
 buttons.forEach(b=>{b.disabled=!!result||(b.dataset.move==='jab'&&st===0);});
 clearTimeout(messageTimer);
 if(message)messageTimer=setTimeout(()=>{$('event').hidden=true;},1800);
}
function move(m){
 const next=Rooftop.play(state,m);
 if(next===state)return;
 const hit=next.rival<state.rival?'rival':next.hp<state.hp?'you':'';
 state=next;paint();
 if(hit&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('arena').getAnimations().forEach(a=>a.cancel());
  const x=hit==='rival'?-3:3;
  $('arena').animate([{transform:'translateX(0)'},{transform:'translateX('+x+'px)'},{transform:'translateX(0)'}],{duration:135});
 }
}
buttons.forEach(b=>b.addEventListener('click',()=>move(b.dataset.move)));
$('retry').addEventListener('click',()=>{state=Rooftop.newMatch();paint();});
window.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
 const m={'1':'jab','2':'guard','3':'rest'}[e.key];
 if(m){e.preventDefault();move(m);}
});
paint();
