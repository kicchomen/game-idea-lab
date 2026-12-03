(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.WinterWindow=m})(typeof window==='object'?window:globalThis,()=> {
'use strict';
const cols=8,rows=4, total=cols*rows, stars=Object.freeze([2,6,21]), start=Object.freeze([24,25,26,27]), thick=Object.freeze([1,4,7,9,11,12,14,16,18,20,22,28,30]);
const valid=i=>Number.isInteger(i)&&i>=0&&i<total;
const cost=i=>thick.includes(i)?2:1;
const adjacent=(i,j)=>valid(i)&&valid(j)&&Math.abs(i%cols-j%cols)+Math.abs((i/cols|0)-(j/cols|0))===1;
const fresh=()=>({clear:Array.from({length:total},(_,i)=>start.includes(i)),heat:22,found:0,phase:'play'});
const frontier=(s,i)=>valid(i)&&!s.clear[i]&&s.clear.some((c,j)=>c&&adjacent(i,j));
function melt(s,i){
 if(s.phase!=='play'||!frontier(s,i)||cost(i)>s.heat)return s;
 const clear=s.clear.slice();clear[i]=true;
 const next={clear,heat:s.heat-cost(i),found:s.found+Number(stars.includes(i)),phase:'play'};
 if(next.found===stars.length)next.phase='win';
 else if(!clear.some((_,j)=>frontier(next,j)&&cost(j)<=next.heat))next.phase='loss';
 return next;
}
return {cols,rows,total,stars,start,thick,cost,adjacent,frontier,fresh,melt};
});
