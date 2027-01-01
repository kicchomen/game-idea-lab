(()=>{const G=TopGame,c=document.querySelector('canvas'),ctx=c.getContext('2d'),notice=document.getElementById('notice'),buttons=[...document.querySelectorAll('[data-key]')],input={};let s=G.create(),last=performance.now(),acc=0,paused=false;const keymap={ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down',ArrowRight:'right',a:'left',w:'up',s:'down',d:'right',' ':'charge'};
const pointers=new Map(),keys=new Set();
function sync(){for(const b of buttons){const k=b.dataset.key;input[k]=keys.has(k)||[...pointers.values()].includes(k);b.classList.toggle('active',input[k]);}}
function clear(){keys.clear();pointers.clear();sync();}
function reset(){clear();s=G.create();acc=0;paused=false;last=performance.now();draw();}
for(const b of buttons){b.addEventListener('pointerdown',e=>{e.preventDefault();paused=false;pointers.set(e.pointerId,b.dataset.key);b.setPointerCapture(e.pointerId);sync();});for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,e=>{pointers.delete(e.pointerId);sync()});}
document.addEventListener('keydown',e=>{if(e.key==='r'||e.key==='R'){reset();return}const k=keymap[e.key];if(k){e.preventDefault();paused=false;keys.add(k);sync()}});
document.addEventListener('keyup',e=>{const k=keymap[e.key];if(k){e.preventDefault();keys.delete(k);sync()}});
window.addEventListener('blur',()=>{clear();paused=true});document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();paused=true}});
document.getElementById('reset').onclick=reset;
function circle(x,y,r,fill,stroke,lw=1){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
function bell(b){ctx.save();ctx.translate(b.x,b.y);circle(1,3,16,'#625d2a45');circle(0,-18,6,'#f7cb57','#b97a1d',2);circle(0,-18,2,'#84bec9');circle(0,0,16,'#e6ac30','#a87518',2);ctx.beginPath();ctx.ellipse(-4,-5,8,5,-.6,0,Math.PI*2);ctx.fillStyle='#ffe69a';ctx.fill();ctx.beginPath();ctx.moveTo(-15,3);ctx.quadraticCurveTo(1,7,15,0);ctx.strokeStyle='#a36d15';ctx.lineWidth=3;ctx.stroke();circle(0,8,3,'#573914');ctx.fillStyle='#573914';ctx.fillRect(-1,8,2,7);ctx.restore()}
function draw(){ctx.clearRect(0,0,400,400);for(let i=0;i<G.BELLS.length;i++)if(!s.got[i])bell(G.BELLS[i]);
for(const rock of G.STONES){circle(rock.x+2,rock.y+4,rock.r,'#143e4966');circle(rock.x,rock.y,rock.r,'#163a4b','#102b3b',2);ctx.beginPath();ctx.ellipse(rock.x-7,rock.y-9,rock.r*.56,rock.r*.22,-.6,0,Math.PI*2);ctx.fillStyle='#587a84';ctx.fill()}
ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);if(s.hit>0&&Math.floor(s.hit*18)%2)ctx.globalAlpha=.55;
ctx.strokeStyle='#f9e6b4bb';ctx.lineWidth=3;for(let j=0;j<2;j++)for(const a of [0,Math.PI]){ctx.beginPath();ctx.arc(0,0,34+j*4,a,a+.9);ctx.stroke()}
circle(0,2,25,'#4c472a44');circle(0,0,24,'#b92e24','#8a3024',1.5);circle(0,0,17,'#fff0c5');circle(0,0,11,'#b73123');ctx.fillStyle='#f3d394';ctx.fillRect(-1,-21,3,9);circle(0,0,5,'#d6a548','#806018',1);ctx.restore();
document.querySelector('#time').textContent=Math.ceil(s.time);document.querySelector('#energy').textContent=Math.ceil(s.energy);document.querySelector('#count').textContent=s.count+'/3';
let msg=s.mode==='ready'?'方向で開始（石・縁に注意）':s.mode==='won'?'成功！鈴3個・'+Math.round(s.time*10+s.energy)+'点':s.mode==='lost'?(s.energy<=0?'失敗：回転が止まった':'失敗：時間切れ'):paused?'一時停止中・方向で再開':s.hit>0?'衝突！回転 −16%':'石・縁に注意／速く集めるほど高得点';
if(notice.textContent!==msg)notice.textContent=msg;
}
function frame(now){let dt=Math.min(.05,(now-last)/1000);last=now;if(!paused){acc+=dt;while(acc>=1/120){G.step(s,input,1/120);acc-=1/120;}}else acc=0;draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
