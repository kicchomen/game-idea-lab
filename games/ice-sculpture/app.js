'use strict';
const e=window.ice, $=id=>document.getElementById(id), layerButtons=[...document.querySelectorAll('[data-layer]')];
const main=document.querySelector('main');
const topLayer=2;
let s=e.start(),z=topLayer;
const cells=Array.from({length:9},(_,i)=>{
 const b=document.createElement('button');b.type='button';b.addEventListener('click',()=>{const next=e.carve(s,z,i);
 if(next===s){render(s.heights[i]>z+1?'上に氷があります。先に上の段を削ってください。':'このマスには氷がありません。');return;}
 s=next;render();
 });$('grid').append(b);return b;
});
const view=(id,expected,current)=>{
 const el=$(id);el.replaceChildren();
 const bits=a=>[2,1,0].map(k=>a.slice(k*3,k*3+3).map(x=>x?'■':'・').join('')).join('／');
 el.setAttribute('aria-label',`上から。見本 ${bits(expected)}。いまの影 ${bits(current)}。`);
 for(let row=2;row>=0;row--)for(let col=0;col<3;col++){const k=row*3+col,v=document.createElement('span');v.className=[expected[k]?'target':'',current[k]?(expected[k]?'current':'extra'):''].join(' ');el.append(v);}
};
function render(message,result='play'){
 const p=e.project(s.heights);
 view('front',e.front,p.f);view('side',e.side,p.r);
 layerButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(z===i)));
 cells.forEach((b,i)=>{
 const state=s.heights[i]>z+1?'covered':s.heights[i]===z+1?'free':'empty';
 b.className=state==='empty'?'empty':'full '+state;
 b.setAttribute('aria-label',`${Math.floor(i/3)+1}行${i%3+1}列、${{covered:'上に氷あり',free:'削れる氷',empty:'空き'}[state]}`);
 });
 $('undo').disabled=!s.history.length;
 $('status').textContent=message||`氷 ${p.count}個。上から削り、2方向の影を合わせて6個に。`;
 main.dataset.result=result;
}
layerButtons.forEach((b,i)=>b.addEventListener('click',()=>{z=i;render()}));
$('undo').addEventListener('click',()=>{const a=s.history.at(-1);if(a){z=a.z;s=e.undo(s);render()}});
$('reset').addEventListener('click',()=>{s=e.start();z=topLayer;render()});
$('judge').addEventListener('click',()=>{
 const p=e.project(s.heights);
 render(p.won?'完成！ 2方向の影がそろい、氷はぴったり6個。':p.count<6?'削りすぎです。「ひとつ戻す」で氷を戻せます。':p.match?'影は一致。影が変わらない氷を削って6個に。':'影が見本と違います。水色の枠と色のついたマスを比べてください。',p.won?'won':'fail');
});render();
