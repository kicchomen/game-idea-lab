(() => {
'use strict';
const G=window.Laundry, main=document.querySelector('main'), $=id=>document.getElementById(id);
const btn=[...document.querySelectorAll('[data-lane]')];
let s=G.reset(), prev='';
const shirt='<path d="M36 8Q50 23 64 8l17 8 17 22-16 12-9-9v49Q50 96 27 90V41l-9 9L2 38l17-22z"/><path class="seam" d="M36 8Q50 29 64 8M28 82q22 5 44 0"/>';
const towel='<path d="M20 12Q50 16 80 12L85 86Q50 96 15 87Z"/><path class="seam" d="M16 74q35 7 68 0M16 81q35 7 68 0"/>';
const cols=G.labels.map((label,i)=>{
 const el=document.createElement('div');el.className='lane';
 el.innerHTML='<div class="rain"></div><span class="tag"></span><div class="line"></div><div class="garment"><svg viewBox="0 0 100 100" aria-hidden="true">'+(i===1?towel:shirt)+'</svg></div><div class="meter" role="progressbar" aria-label="'+label+'の乾き具合" aria-valuemin="0" aria-valuemax="100"><b></b></div>';
 $('columns').append(el);return el;
});
const help={ready:'左・中・右を押すと開始。屋根で雨を防ごう！',play:'濡らさず乾かして、35秒で10枚を納品。',pause:'一時停止中。左・中・右で再開。',won:'大成功！ 10枚を乾かして納品した。',lost:'時間切れ。次の雨を見ながら、もう一度！'};
function draw(){
 const wet=G.cloud(s.t),next=G.cloud(s.t+G.interval);
 main.dataset.state=s.status;
 $('time').textContent=Math.ceil((G.limit-s.t)/10)+'秒';
 $('count').textContent=s.delivered;
 $('progress').textContent='進捗：'+s.delivered+' / '+G.target;
 $('next').textContent=G.labels[wet]+'→'+G.labels[next];
 $('forecast').style.width=(100-(s.t%G.interval)/G.interval*100)+'%';
 $('awning').style.setProperty('--lane',s.awning);
 $('cloud').style.setProperty('--lane',wet);
 if(prev!==s.status){$('help').textContent=help[s.status];prev=s.status;}
 btn.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s.awning)));
 cols.forEach((el,i)=>{
  const w=i===wet, covered=i===s.awning, d=Math.floor(s.dry[i]);
  el.classList.toggle('shower',w);
  el.classList.toggle('covered',covered);
  const tag=s.flashes[i]?'納品 +1':w&&!covered?'雨':covered?'屋根':'晴れ';
  el.querySelector('.tag').textContent=tag;
  const meter=el.querySelector('.meter');meter.setAttribute('aria-valuenow',d);meter.firstElementChild.style.width=d+'%';
 });
}
function choose(i){G.move(s,i);draw();}
btn.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));
$('reset').onclick=()=>{s=G.reset();draw()};
document.addEventListener('keydown',e=>{
 const key=e.key.toLowerCase(), i=['j','k','l'].indexOf(key);
 if(i>=0||['arrowleft','arrowdown','arrowright'].includes(key)){e.preventDefault();choose(i>=0?i:['arrowleft','arrowdown','arrowright'].indexOf(key));}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&s.status==='play'){s.status='pause';draw();}});
setInterval(()=>{if(s.status==='play'){G.step(s);draw();}},100);
draw();
})();
