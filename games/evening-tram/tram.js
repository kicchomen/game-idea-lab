'use strict';
const $=x=>document.getElementById(x), ui=Object.fromEntries(['speed','distance','time','progress','status','overlay','state','brief','proceed','help','brake','coast','power','glow'].map(k=>[k,$(k)]));
let s=Tram.start(), panel='ready',last=0,acc=0;
const commands=['brake','coast','power'], tips='2つの停留所で、停車線の前後4 m以内に停車。「制動目安」は、今ブレーキをかけてから停まるまでの距離。← ブレーキ、↓ 惰行、→ 加速。';
const dctx=ui.glow.getContext('2d'), interval=Tram.DT;
function show(p){
 panel=p;ui.overlay.hidden=!p;
 for(const k of commands)ui[k].disabled=!!p;
 if(!p)return;
 const display={ready:['夕暮れの運転席',tips,'運転する'],pause:['一時停止',tips,'運転に戻る'],won:['終点に到着！','2つの停留所に停車できました。','もう一度'],lost:[s.reason,'早めに惰行に切り替えると、ブレーキをかける余裕が作れます。','再挑戦']}[p];
 [ui.state.textContent,ui.brief.textContent,ui.proceed.textContent]=display;
}
function select(k){if(!panel){Tram.setMode(s,k);render();}}
function render(){
 const delta=(Tram.STOPS[s.stop]??Tram.STOPS.at(-1))-s.x, left=Math.max(0,Math.ceil(Tram.LIMIT-s.time));
 ui.speed.textContent=Math.round(s.v*3.6);
 ui.distance.textContent=s.state==='won'?'0':Math.sign(delta)*Math.ceil(Math.abs(delta));
 ui.time.textContent='00:'+String(left).padStart(2,'0');
 ui.progress.style.width=Math.min(100,s.x/Tram.STOPS.at(-1)*100)+'%';
 ui.status.textContent=s.state==='run'&&Math.abs(delta)<=4&&s.v<.05?'停車を確認中…':'停留所 '+s.stop+' / 2　·　制動目安 '+Math.round(Tram.braking(s))+' m';
 for(const k of commands)ui[k].setAttribute('aria-pressed',String(s.mode===k));
 draw(delta);
}
function draw(delta){
 dctx.clearRect(0,0,500,396);
 const blend=Math.min(1,Math.max(0,(95-delta)/95)), center=249;
 if(delta<=95&&s.state!=='won'){
   const depth=blend*blend, y=237+depth*108, w=10+depth*108;
   dctx.strokeStyle=delta<0?'#ff874e':'#31f5f2';dctx.lineWidth=2+depth*4;dctx.shadowBlur=6;dctx.shadowColor=dctx.strokeStyle;
   dctx.beginPath();dctx.moveTo(center-w/2,y);dctx.lineTo(center+w/2,y);dctx.stroke();
 }
 dctx.shadowBlur=0;dctx.strokeStyle='rgba(255,218,150,.32)';dctx.lineWidth=1;
 for(let n=0;n<8;n++){
   let p=((n*4.5-s.x)%36+36)%36, k=(1-p/36)**3, y=239+k*116,w=5+k*119;
   dctx.beginPath();dctx.moveTo(center-w/2,y);dctx.lineTo(center+w/2,y);dctx.stroke();
 }
}
ui.proceed.onclick=()=>{if(panel!=='pause')s=Tram.start();acc=0;show('');render();ui.coast.focus({preventScroll:true});};
ui.help.onclick=()=>{if(!panel)show('pause');else if(panel==='pause')ui.proceed.click();else ui.proceed.focus({preventScroll:true});};
for(const k of commands)ui[k].onclick=()=>select(k);
document.addEventListener('keydown',e=>{
 const map={ArrowLeft:'brake',ArrowDown:'coast',ArrowRight:'power'};
 if(map[e.key]&&!panel){e.preventDefault(); if(!e.repeat)select(map[e.key]);}
 if((e.key==='Escape'||e.key==='p')&&!e.repeat){e.preventDefault();ui.help.click();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!panel)show('pause');});
function loop(t){
 if(last&&!panel){acc+=Math.min(.25,(t-last)/1000);while(acc>=interval&&!panel){Tram.step(s);acc-=interval;if(s.state!=='run')show(s.state);}render();}
 last=t;requestAnimationFrame(loop);
}
show('ready');render();requestAnimationFrame(loop);
