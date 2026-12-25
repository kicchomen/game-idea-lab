(() => {
  'use strict';
  const E=window.CandyEngine,$=id=>document.getElementById(id),game=document.querySelector('.game'),ns='http://www.w3.org/2000/svg';
  let state=E.fresh(),last=performance.now(),paused=false,held=null,repeatDelay=null,repeatTimer=null,holdPointer=null;
  const svg=(tag,attrs={})=>{const node=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))node.setAttribute(k,v);return node;};
  function polar(r,a){const t=(a-90)*Math.PI/180;return [180+r*Math.cos(t),177+r*Math.sin(t)];}
  const points=(r,a)=>polar(r,a).map(x=>x.toFixed(2)).join(' ');
  function arc(r,start,end){return 'M180 177 L'+points(r,start)+' A'+r+' '+r+' 0 0 1 '+points(r,end)+' Z';}
  for(let i=0;i<8;i++){const [x,y]=polar(141,i*45-22.5);$('guides').append(svg('line',{x1:180,y1:177,x2:x,y2:y}));}
  function draw(){
    $('served').textContent=state.served+' / 3';$('time').textContent=Math.max(0,Math.ceil(E.LIMIT-state.time))+'秒';const p=E.progress(state);$('progress').style.width=p+'%';document.querySelector('.progress').setAttribute('aria-valuenow',p);
    $('message').textContent=state.message;
    $('help').textContent=state.status==='ready'?'金色の方向に巻く。8方向をそろえよう':state.status==='win'?'おめでとう！仕上がり3 / 3':state.status==='loss'?'できた綿あめ '+state.served+'本 / 3本':'巻いた量 '+state.batch[state.sector]+' / 3　5で作り直し';
    game.classList.toggle('terminal',['win','loss'].includes(state.status));game.classList.toggle('win',state.status==='win');
    $('bowl').setAttribute('aria-label','綿あめ機: 8方向 '+state.batch.join('、')+'。選択 '+(state.sector+1)+'番');
    for(const key of ['left','right','wrap'])$(key).disabled=paused||!['ready','play'].includes(state.status);
    $('sectorFill').replaceChildren();$('wedge').replaceChildren();$('cloud').replaceChildren();$('marker').replaceChildren();
    for(let i=0;i<8;i++){if(state.batch[i]>=E.TARGET)$('sectorFill').append(svg('path',{d:arc(117,i*45-20,i*45+20),fill:'#a7cabe',opacity:'.35'}));for(let n=0;n<state.batch[i];n++){const[x,y]=polar(112,i*45+(n-1)*6);$('sectorFill').append(svg('circle',{cx:x,cy:y,r:3.4,fill:state.batch[i]>E.TARGET?'#c46b75':'#dd929f'}));}}
    $('wedge').append(svg('path',{d:arc(137,state.sector*45-22.5,state.sector*45+22.5),fill:'#f6d77f',opacity:'.46',stroke:'#c09b44','stroke-width':1.8,'stroke-dasharray':'5 5'}));
    const rr=[];for(let i=0;i<64;i++){const a=i*5.625,bin=Math.floor(a/45)%8,t=(a%45)/45,u=t*t*(3-2*t),amount=state.batch[bin]*(1-u)+state.batch[(bin+1)%8]*u;let rad=28+amount*15.8+3.8*Math.cos(a*Math.PI/180*12);rr.push(polar(rad,a));}
    let d='M'+[(rr[rr.length-1][0]+rr[0][0])/2,(rr[rr.length-1][1]+rr[0][1])/2].join(' ');for(let i=0;i<rr.length;i++){const a=rr[i],b=rr[(i+1)%rr.length];const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];d+=' Q'+a.join(' ')+' '+mid.join(' ');}d+=' Z';
    $('cloud').append(svg('path',{d,fill:'url(#fluff)',stroke:'#c38292','stroke-width':2.2}));
    for(let i=0;i<8;i++){if(state.batch[i]>0){let[x,y]=polar(13+state.batch[i]*8,i*45);$('cloud').append(svg('path',{d:`M${x-5} ${y+4}q-5-9 6-12`,fill:'none',stroke:'#fff6ef','stroke-width':3,'stroke-linecap':'round',opacity:'.9'}));}}
    const arrow=svg('g',{transform:`translate(180 177) rotate(${state.sector*45})`});arrow.append(svg('path',{d:'M -8 -162 H 8 V -140 H 15 L 0 -117 -15 -140 H-8 Z',fill:'#ebca70',stroke:'#b49245','stroke-width':1.8,'stroke-linejoin':'round'}));$('marker').append(arrow);
  }
  function stopHeld(){clearTimeout(repeatDelay);clearInterval(repeatTimer);held=null;holdPointer=null;}
  function run(action){if(paused)return;const served=state.served,spoiled=state.spoiled;state=E.action(state,action);if(state.served!==served||state.spoiled!==spoiled||!['ready','play'].includes(state.status))stopHeld();draw();}
  function reset(){stopHeld();state=E.fresh();paused=false;$('pause').hidden=true;last=performance.now();draw();}
  for(let k of ['left','right','wrap']){const el=$(k);el.addEventListener('pointerdown',e=>{if(e.button!==0||held)return;el.setPointerCapture(e.pointerId);holdPointer=e.pointerId;held=k;run(k);if(held!==k)return;repeatDelay=setTimeout(()=>{if(held===k)repeatTimer=setInterval(()=>{if(held===k)run(k);},k==='wrap'?380:250);},380);});for(let type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(holdPointer===e.pointerId)stopHeld();});el.addEventListener('click',e=>{if(e.detail===0)run(k);});}
  document.addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&[' ','Enter'].includes(e.key))return;const map={ArrowLeft:'left',ArrowRight:'right',' ':'wrap'};if(map[e.key]){e.preventDefault();if(!e.repeat)run(map[e.key]);}if(e.key.toLowerCase()==='r'&&!e.repeat)reset();if(e.key.toLowerCase()==='p'&&!e.repeat){if(paused)resume();else pause();}});
  function pause(){if(state.status!=='play'||paused)return;stopHeld();paused=true;$('pause').hidden=false;draw();}
  function resume(){paused=false;$('pause').hidden=true;last=performance.now();draw();}
  $('reset').addEventListener('click',reset);$('resume').addEventListener('click',resume);window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  function frame(now){const dt=Math.max(0,(now-last)/1000);last=now;if(!paused&&state.status==='play'){const before=state.status;state=E.clock(state,dt);if(state.status!==before)stopHeld();$('time').textContent=Math.max(0,Math.ceil(E.LIMIT-state.time))+'秒';if(state.status!==before)draw();}requestAnimationFrame(frame);}
  draw();requestAnimationFrame(frame);
})();
