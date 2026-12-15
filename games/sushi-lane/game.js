'use strict';
const E=window.Sushi, $=id=>document.getElementById(id), names={salmon:'サーモン',egg:'たまご',roll:'かっぱ巻き'};
let s=E.initial(), origin=0, pausedAt=null,raf=0,lastShift=s.shift;
const create=(cls,id,slot)=>{const b=document.createElement('button'); b.type='button';b.className=cls;b.dataset.slot=slot;$(id).append(b);return b;};
const pb=[0,1,2].map(i=>{const b=create('plate','plates',i);b.append(document.createElement('img'));let anchored; b.onpointerdown=()=>{anchored=s.plates[i]?.id;};b.onpointercancel=()=>{anchored=undefined;};
b.onclick=(ev)=>{const id=ev.detail===0?s.plates[i]?.id:anchored;anchored=undefined;if(id!==undefined)act(E.pickId,id);};return b;});
const sb=[0,1,2].map(i=>{const b=create('seat','seats',i);const n=document.createElement('strong');n.textContent=i+1;const im=document.createElement('img');const p=document.createElement('span');p.className='patience';p.setAttribute('aria-hidden','true');p.append(document.createElement('i'));b.append(n,im,p);b.onclick=()=>act(E.serve,i);return b;});
function setimg(img,type){if(img.dataset.type===type)return;img.dataset.type=type??'';if(type){img.src=type+'.webp';img.alt='';img.hidden=false;}else{img.hidden=true;img.removeAttribute('src');}}
function draw(){const active=s.status==='playing'&&pausedAt===null;
 $('time').textContent=Math.ceil((E.LIMIT-s.now)/1000)+'秒';$('served').textContent=s.served+'/6';$('misses').textContent=s.misses+'/3';
 const text=pausedAt!==null?'一時停止中。続きから遊べます。':s.message;if($('msg').textContent!==text)$('msg').textContent=text;
 $('start').textContent=pausedAt!==null?'再開':s.status==='ready'?'スタート':'やり直す'; const current=s.plates.find(p=>p?.id===s.selected);
 for(let i=0;i<3;i++){const p=s.plates[i],b=pb[i],q=s.seats[i],d=sb[i],rem=Math.max(0,(q.deadline-s.now)/20500);
 b.disabled=!active||!p;b.classList.toggle('empty',!p);b.setAttribute('aria-label',p?'皿'+(i+1)+' '+names[p.type]:'空き');b.setAttribute('aria-pressed',String(!!p&&p.id===s.selected));setimg(b.firstElementChild,p?.type);
 if(lastShift!==s.shift){b.classList.remove('arrived');void b.offsetWidth;b.classList.add('arrived');}
 d.disabled=!active;d.classList.toggle('match',(s.status==='ready'&&i===0)||(!!current&&q.type===current.type));setimg(d.children[1],q.type);
 d.setAttribute('aria-label','席'+(i+1)+' '+names[q.type]+' あと'+Math.ceil(Math.max(0,q.deadline-s.now)/1000)+'秒');d.lastElementChild.classList.toggle('low',rem<.28);d.lastElementChild.firstElementChild.style.transform='scaleX('+rem.toFixed(3)+')';
 }lastShift=s.shift;
}
function frame(t){if(s.status!=='playing'||pausedAt!==null)return;s=E.advance(s,t-origin);draw();if(s.status==='playing')raf=requestAnimationFrame(frame);}
function act(f,i){if(pausedAt!==null)return;s=f(E.advance(s,performance.now()-origin),i);draw();}
$('start').onclick=()=>{cancelAnimationFrame(raf);if(pausedAt!==null){origin+=performance.now()-pausedAt;pausedAt=null;}else{s=E.start();origin=performance.now();}draw();raf=requestAnimationFrame(frame);};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&s.status==='playing'&&pausedAt===null){s=E.advance(s,performance.now()-origin);if(s.status==='playing')pausedAt=performance.now();cancelAnimationFrame(raf);draw();}});
document.addEventListener('keydown',e=>{if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;const i='123'.indexOf(e.key);if(e.key.length===1&&i>=0){e.preventDefault();const id=s.plates[i]?.id;if(id!==undefined)act(E.pickId,id);}const j=['q','w','e'].indexOf(e.key.toLowerCase());if(j>=0){e.preventDefault();act(E.serve,j);}});draw();
