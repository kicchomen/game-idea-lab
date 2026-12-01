(function(){
'use strict';
const E=Glass, q=id=>document.getElementById(id), keys=[...document.querySelectorAll('[data-color]')];let s=E.start();
const colors=['#e95a60','#4dc4ff','#ffcf55'];
function gem(key){
return '<svg viewBox="0 0 160 160" aria-hidden="true"><defs><radialGradient id="glow-'+key+'" cx=".32" cy=".23" r=".81"><stop stop-color="#fff" stop-opacity=".9"/><stop offset=".58" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".48"/></radialGradient></defs><path class="ground" d="M43 18H118L142 41V118L118 142H41L18 118V40z"/><path fill="url(#glow-'+key+')" d="M43 18H118L142 41V118L118 142H41L18 118V40z"/><g class="facet" fill="#fff"><path opacity=".64" d="m43 18-9 28-16-6z"/><path opacity=".36" d="m43 18 25 29-34-1z"/><path opacity=".46" d="m43 18 75 0-50 29z"/><path opacity=".29" d="m118 18 24 23-32 11z"/><path opacity=".27" d="m18 40 16 6 8 54-24 18z"/><path opacity=".46" d="m41 142 42-20 35 20z"/><path opacity=".65" d="m142 118-24 24-8-29z"/><path opacity=".26" d="m68 47 42 5 8 26-22 30-54-8z"/><path opacity=".31" d="m96 108 22-30 24 40-32-5z"/></g><g class="shade" fill="#136066"><path opacity=".32" d="m110 52 32-11v77l-24-40z"/><path opacity=".38" d="m18 118 24-18 41 22-42 20z"/><path opacity=".16" d="m34 46 34 1-26 53z"/><path opacity=".21" d="m96 108 14 5 8 29-35-20z"/></g><path d="m43 20 74 0 23 22v75l-23 23H42l-22-23V41z" fill="none" stroke="#fff9" stroke-width="1.5"/></svg>';
}
q('target').innerHTML=gem('target');q('current').innerHTML=gem('current');for(let i=0;i<E.LIMIT;i++)q('dots').append(document.createElement('span'));
const css=rgb=>'rgb('+rgb.join(',')+')';
const messages={intro:'見本と同じ色をつくろう',mixed:'色を見比べて、近づいたら納品。',match:'ぴったり。次の注文です。',near:'惜しい！ 色の濃さも見比べて。',miss:'色が違いました。次は別の組み合わせを。',reset:'新しいガラスでつくり直します。'};
function render(){
q('bench').dataset.state=s.mode;q('bench').dataset.order=String(s.order);q('bench').dataset.parts=s.parts.join('');
q('order').textContent='注文 '+Math.min(s.order+1,3)+' / 3';q('attempts').textContent='残り '+s.tries;
q('target').style.setProperty('--pigment',css(E.goal(s)));q('current').style.setProperty('--pigment',css(E.color(s)));
let parts=E.count(s);q('dots').setAttribute('aria-label','材料 '+parts+' / '+E.LIMIT);
Array.from(q('dots').children).forEach((el,i)=>{el.classList.toggle('on',i<parts);if(i<parts)el.style.setProperty('--dye',colors[s.parts[i]]);});
keys.forEach(b=>{b.disabled=s.mode!=='play'||parts>=E.LIMIT;});q('deliver').disabled=s.mode!=='play'||parts===0;
let text=s.mode==='won'?'3つの注文を納品しました！':s.mode==='lost'?'材料切れ。もう一度、工房を開こう。':messages[s.notice];
q('notice').textContent=text;q('notice').dataset.alert=String(s.mode==='lost'||['miss','near'].includes(s.notice));
q('restart').disabled=s.mode==='play'&&parts===0;
q('restart').textContent=s.mode==='play'?'つくり直す':'もう一度遊ぶ';
}
keys.forEach(b=>b.addEventListener('click',()=>{s=E.add(s,Number(b.dataset.color));render();}));
q('deliver').addEventListener('click',()=>{s=E.send(s);render();if(s.mode!=='play')q('restart').focus({preventScroll:true});});
q('restart').addEventListener('click',()=>{s=E.restart(s);render();if(s.mode==='lost')q('restart').focus({preventScroll:true});else keys[0].focus({preventScroll:true});});
render();
})();
