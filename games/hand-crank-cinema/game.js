'use strict';
const {create,step,scene}=Cinema, el=id=>document.getElementById(id);
const crank=el('crank'),reset=el('reset'),screen=document.querySelector('.screen');
let game=create(), pointer=null, key=false, prev=0, bank=0, lastMessage='';
function render(){
  const cfg=scene(game), {speed,film,strain,status}=game;
  el('target').style.left=cfg.lo+'%';el('target').style.width=(cfg.hi-cfg.lo)+'%';
  el('needle').style.left=speed+'%';el('progress').style.width=film+'%';
  el('speed').setAttribute('aria-valuenow',Math.round(speed));el('film').setAttribute('aria-valuenow',Math.floor(film));
  el('cue').textContent=status==='won'?'上映おわり':cfg.name;
  const msg=status==='won'?'上映成功！ 最後まで映せました。':status==='lost'?'映写が止まりました。やり直せます。':status==='ready'?'長押しで加速。指を離すと減速。':strain>63?'映像が乱れています。緑の帯に戻そう。':speed<cfg.lo?'遅い：押して加速':speed>cfg.hi?'速い：離して減速':'ちょうどいい。緑の帯を保とう。';
  if(msg!==lastMessage){el('status').textContent=msg;lastMessage=msg;}
  screen.style.setProperty('--beam',String(.16+Math.sin(film*.07)*.12 + speed*.003));
  screen.style.setProperty('--shade',String(status==='lost'?.72:status==='playing'?Math.min(.7,strain*.006):0));
  crank.setAttribute('aria-pressed',String(pointer!==null||key));
}
function frame(now){
  if(document.hidden){prev=now;bank=0;requestAnimationFrame(frame);return;}
  bank+=prev?Math.min(.1,(now-prev)/1000):0;prev=now;
  const dt=1/120;while(bank>=dt){game=step(game,dt,pointer!==null||key);bank-=dt;}
  render();requestAnimationFrame(frame);
}
crank.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();crank.focus({preventScroll:true});pointer=e.pointerId;crank.setPointerCapture(pointer);});
const release=e=>{if(e.pointerId===pointer)pointer=null;};
for (const event of ['pointerup','pointercancel','lostpointercapture'])crank.addEventListener(event,release);
const isCrankKey=e=>e.code==='Space'&&(document.activeElement===crank||document.activeElement===document.body);
window.addEventListener('keydown',e=>{if(isCrankKey(e)){e.preventDefault();if(!e.repeat)key=true;}});
window.addEventListener('keyup',e=>{if(e.code==='Space'){if(key)e.preventDefault();key=false;}});
crank.addEventListener('click',e=>{if(e.detail===0&&!key){game=step(game,.05,true);render();}});
const clear=()=>{pointer=null;key=false;};
window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{clear();prev=0;bank=0;});
reset.addEventListener('click',()=>{clear();game=create();render();crank.focus({preventScroll:true});});
render();requestAnimationFrame(frame);
