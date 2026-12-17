import {
  create, advance, rub, choose, startSweep, nearFish, shine, lit, lightTime, cooling,
  finished, remaining, pause, resume,
} from './engine.mjs';
import { makeView } from './view.mjs';

const $ = id => document.getElementById(id);
const tank=$('tank'), game=$('game');
const view=makeView(tank);
let s=create();
let prev=performance.now(), lastPaint=0;
let pen=null, keyboard=false;
const text=(node,value)=>{ if (node.textContent!==String(value)) node.textContent=value; };
const disabled=(node,flag)=>{ if (node.disabled!==flag) node.disabled=flag; };
const at = n => ['左上','上の中央','右上','左下','下の中央','右下'][n];

function drop() {
  s.sweeping=false;
  if (pen && tank.hasPointerCapture(pen.id)) tank.releasePointerCapture(pen.id);
  pen=null;
  tank.classList.remove('dragging');
}
function sync() {
  const running=s.phase==='running', paused=s.phase==='paused', ended=finished(s);
  const time=remaining(s);
  text($('seconds'),time);text($('count'),s.points);
  $('timer').classList.toggle('urgent',time<=10);
  disabled($('timer'),!running && !paused);
  const light=$('light'), wait=cooling(s);
  disabled(light,!running || !!wait);
  light.classList.toggle('on',lit(s)&&!ended);
  light.classList.toggle('charging',!!wait&&!lit(s)&&!ended);
  text(light,ended ? 'ライト' : lit(s) ? '点灯 '+lightTime(s)+'秒' : wait ? '充電 '+wait+'秒' : 'ライト');

  const close=running && s.wet>0 && nearFish(s);
  const next=keyboard && s.marks[s.selection].done;
  const hint=$('hint');
  hint.dataset.alert=String(close && !lit(s) && !next);
  text(hint,
    ended ? '「もう一度」で最初から遊べます。' :
    paused ? '再開すると、残り時間から続きます。' :
    next ? '矢印で次の汚れへ。スペース長押し。' :
    lit(s) ? '点灯中。魚が離れたところから磨こう。' :
    close&&!wait ? (keyboard?'魚がそばに。Lで右下へ誘おう。':'魚がそばに。ライトで右下へ誘おう。') :
    close ? (s.points===5?'あと1か所。魚がいても少しずつ磨けます。':'魚がそばに。別の汚れを磨こう。') :
    keyboard ? (wait?'矢印で選び、スペース長押し。':'矢印で選び、スペース長押し。Lでライト。') :
    wait ? '広く往復して、輪を一周させよう。' :
    'こすって汚れを落とす。魚が近いときはライト。');
  if (game.dataset.phase===s.phase) return;
  game.dataset.phase=s.phase;
  $('result').hidden=!ended && !paused;
  $('timer').setAttribute('aria-label',paused?'時計：再開':'時計：一時停止');
  tank.tabIndex=ended || paused ? -1 : 0;
  if (!ended && !paused) return;
  drop();
  text($('verdict'),paused?'ひと休み':s.phase==='won'?'ぴかぴか！':'時間切れ');
  text($('summary'),paused ? 'あと'+time+'秒。残り'+(6-s.points)+'か所。' : s.phase==='won' ?
    '6か所すべてきれいに。残り'+time+'秒。' : '6か所のうち'+s.points+'か所を磨きました。');
  text($('again'),paused?'再開':'もう一度');
  text($('notice'),$('verdict').textContent+'。'+$('summary').textContent);
  if (document.hasFocus()) $('again').focus({preventScroll:true});
}
function step(now=performance.now()) {
  const dt=Math.max(0,(now-prev)/1000);
  prev=Math.max(prev,now);
  const sweeping=s.sweeping;
  advance(s,dt,view.geometry());
  if (sweeping) view.trace(s.sponge,prev/1000);
  sync();
}
function refresh() {
  sync();
  lastPaint=performance.now(); view.paint(s,lastPaint/1000);
}
function frame(now) {
  const playing=s.phase==='running';
  if (playing) step(now);
  else prev=Math.max(prev,now);
  if (playing || (s.phase==='ready' && now-lastPaint>40)) {
    view.paint(s,now/1000);lastPaint=now;
  }
  requestAnimationFrame(frame);
}
function restart() {
  drop(); s=create(); prev=performance.now();keyboard=false;view.clear();
  $('position').textContent='';$('notice').textContent='';
  refresh();
}
function togglePause() {
  step();
  if (s.phase==='paused') {
    resume(s);prev=performance.now();refresh();tank.focus({preventScroll:true});
  } else if (s.phase==='running') {
    pause(s);refresh();
  }
}
function light() {
  step();
  if(shine(s)) refresh();
}

function point(event) {
  const r=tank.getBoundingClientRect();
  return {
    x:Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),
    y:Math.max(0,Math.min(1,(event.clientY-r.top)/r.height)),
  };
}
// A fast swipe in the glass must not turn into a browser fling. Otherwise
// some touch browsers swallow the next tap on the light. Keep the rest of
// the page and its native buttons free to handle taps and scrolling.
tank.addEventListener('touchstart',e=>{
  if (e.cancelable && e.touches.length===1) e.preventDefault();
},{passive:false});
tank.addEventListener('pointerdown',e=>{
  step();
  if (pen || !e.isPrimary || e.button!==0 || finished(s) || s.phase==='paused') return;
  e.preventDefault();
  tank.focus({preventScroll:true});keyboard=false;
  s.sweeping=false;const p=point(e);
  pen={id:e.pointerId,p};s.sponge=p;
  tank.setPointerCapture(e.pointerId);tank.classList.add('dragging');
  view.trace(p,prev/1000,true);refresh();
});
function drag(e) {
  if(pen?.id!==e.pointerId) return;
  step();
  if(!pen) return;
  const p=point(e);
  rub(s,pen.p,p,view.geometry());pen.p=p;
  view.trace(p,prev/1000);
  refresh();
}
tank.addEventListener('pointermove',drag);
tank.addEventListener('pointerup',e=>{ if (pen?.id===e.pointerId) { drag(e);drop(); } });
for (const type of ['pointercancel','lostpointercapture']) tank.addEventListener(type,e=>{
  if(pen?.id===e.pointerId) drop();
});
tank.addEventListener('contextmenu',e=>e.preventDefault());

function select(direction) {
  keyboard=true;
  tank.focus({preventScroll:true});
  choose(s,direction);view.clear();
  text($('position'),at(s.selection)+(s.marks[s.selection].done?'。きれい。':'。汚れあり。'));
  refresh();
}
tank.addEventListener('focus',()=>{
  if(tank.matches(':focus-visible') && !keyboard && !pen && s.phase==='ready') {
    keyboard=true; choose(s,'focus');refresh();
  }
});
window.addEventListener('keydown',e=>{
  if(e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  if(e.code==='KeyP' && !e.repeat) { togglePause();return; }
  if(finished(s) || s.phase==='paused') return;
  if(e.code==='KeyL' && !e.repeat) { light();return; }
  if(pen) return;
  if(e.key.startsWith('Arrow')) {
    e.preventDefault();
    if(!e.repeat) { step();select(e.key); }
  } else if (e.code==='Space' && e.target.tagName!=='BUTTON') {
    e.preventDefault();
    if(e.repeat) return;
    step();
    if(!keyboard) select('focus');
    startSweep(s,view.geometry());view.trace(s.sponge,prev/1000,true);refresh();
  }
});
window.addEventListener('keyup',e=>{ if (e.code==='Space') { step();s.sweeping=false; } });
$('reset').addEventListener('click',restart);
$('timer').addEventListener('click',togglePause);
$('light').addEventListener('click',light);
$('again').addEventListener('click',()=>{
  if(s.phase==='paused') togglePause();
  else {restart();tank.focus({preventScroll:true});}
});
function leave() {
  drop(); if (s.phase==='running') togglePause();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) leave();});
window.addEventListener('blur',leave);
new ResizeObserver(()=>{drop();view.resize();refresh();}).observe(tank);
refresh(); requestAnimationFrame(frame);
