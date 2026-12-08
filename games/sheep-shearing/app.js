(() => {
  'use strict';
  const G=window.Sheep,$=s=>document.querySelector(s);
  const main=$('main'),board=$('#board'),notice=$('#notice'),rest=$('#rest'),gauge=$('.gauge'),buttonMap=new Map();
  const positions={x:[32.6,43.8,55.6,67.2],y:[24.9,35.5,45.9,56.5,67.2,78.0]};
  let s=G.init(), active=null, prior=null, focus=G.tiles[0];
  const wool='<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M21 5c5-4 11 0 12 4 6-1 10 5 7 10 6 4 3 11-2 13 0 7-7 10-12 6-5 5-12 3-14-2-6 1-10-4-8-10-4-3-4-9 0-12 0-6 6-11 12-8 2-2 3-2 5-1Z"/></svg>';
  G.tiles.forEach(i=>{
    const b=document.createElement('button');b.type='button';b.className='tile';b.dataset.tile=i;
    b.style.setProperty('--x',positions.x[i%4]+'%');b.style.setProperty('--y',positions.y[Math.floor(i/4)]+'%');
    b.setAttribute('aria-label',Math.floor(i/4)+1+'段目、左から'+(i%4+1)+'番の毛');
    b.innerHTML=wool;
    b.addEventListener('click',()=>apply(i));buttonMap.set(i,b);board.appendChild(b);
  });
  // Disguise the two permanently bare spots with the same render as newly cut wool.
  for(const i of [6,20]){
    const span=document.createElement('span');span.className='bare';span.style.setProperty('--x',positions.x[i%4]+'%');span.style.setProperty('--y',positions.y[Math.floor(i/4)]+'%');board.append(span);
  }
  function render(message){
    main.dataset.state=s.status;$('#count').textContent=s.cut.length+'/'+G.GOAL;
    $('#stress').textContent=s.stress+'%'; gauge.setAttribute('aria-valuenow',s.stress);
    gauge.style.setProperty('--stress',s.stress+'%');$('#rests').textContent='残り'+s.rests+'回';
    rest.setAttribute('aria-disabled',String(!s.rests||!s.stress||s.status==='won'||s.status==='lost'));
    for(const [i,b] of buttonMap){const cut=s.cut.includes(i);b.setAttribute('aria-pressed',String(cut));b.tabIndex=i===focus?0:-1;}
    notice.textContent=message||(s.status==='won'?'毛刈り完了！ すっきりしたね。':s.status==='lost'?'ひつじが驚いた！ 休憩を挟んで再挑戦。':s.stress>=78?'緊張しているよ。ひと休みしよう。':s.status==='ready'?'一筆ずつ、そっと刈ろう。':'ふわふわの毛が集まってきた。');
  }
  function apply(i){const next=G.snip(s,i);if(next!==s){s=next;render();}}
  function hit(x,y){const b=document.elementFromPoint(x,y)?.closest('[data-tile]');if(b&&board.contains(b))apply(Number(b.dataset.tile));}
  board.addEventListener('pointerdown',e=>{
    if(active!==null||e.button!==0)return;
    active=e.pointerId;prior=[e.clientX,e.clientY];board.setPointerCapture(active);hit(...prior);
  });
  board.addEventListener('pointermove',e=>{
    if(active!==e.pointerId||!prior)return;
    const x=e.clientX,y=e.clientY,n=Math.ceil(Math.hypot(x-prior[0],y-prior[1])/8)||1;
    for(let j=1;j<=n;j++) hit(prior[0]+(x-prior[0])*j/n,prior[1]+(y-prior[1])*j/n);
    prior=[x,y];
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(event,e=>{if(active===e.pointerId){active=null;prior=null;}});
  board.addEventListener('keydown',e=>{
    const delta={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1}[e.key];
    if(!delta||!e.target.matches('[data-tile]')) return;
    e.preventDefault();
    let i=Number(e.target.dataset.tile);
    do {const next=i+delta;if(next<0||next>=24||(Math.abs(delta)===1&&Math.floor(next/4)!==Math.floor(i/4)))return;i=next;}while(!buttonMap.has(i));
    focus=i;for(const [id,b] of buttonMap)b.tabIndex=id===i?0:-1;buttonMap.get(i).focus({preventScroll:true});
  });
  rest.addEventListener('click',()=>{const next=G.rest(s);if(next!==s){s=next;render('ひと休み。緊張が下がったよ。');}});
  $('#reset').addEventListener('click',()=>{s=G.init();focus=G.tiles[0];render();});
  render();
})();
