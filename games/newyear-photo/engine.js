(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;else root.PhotoGame=x;})(globalThis,function(){
'use strict';
const NAMES={F:'お父さん',M:'お母さん',P:'おじいちゃん',G:'おばあちゃん',B:'男の子',D:'女の子'};
const pos=(a,c)=>a.indexOf(c), front=(a,c)=>pos(a,c)>=3, back=(a,c)=>pos(a,c)<3, center=(a,c)=>pos(a,c)%3===1;
const neighbor=(a,x,y)=>{const p=pos(a,x),q=pos(a,y);return Math.abs(Math.floor(p/3)-Math.floor(q/3))+Math.abs(p%3-q%3)===1;};
const rounds=[
 {start:['F','P','M','G','B','D'],limit:4,wishes:[
  ['祖父母は前列',a=>front(a,'P')&&front(a,'G')],['お父さんは後列',a=>back(a,'F')],['子ども2人は隣同士',a=>neighbor(a,'B','D')],['お母さんは中央',a=>center(a,'M')]]},
 {start:['F','M','D','P','B','G'],limit:4,wishes:[
  ['男の子は後列中央',a=>pos(a,'B')===1],['女の子は前列',a=>front(a,'D')],['祖父母は隣同士',a=>neighbor(a,'P','G')],['父と母は隣同士',a=>neighbor(a,'F','M')]]},
 {start:['F','B','D','M','G','P'],limit:5,wishes:[
  ['子ども2人は前列',a=>front(a,'B')&&front(a,'D')],['祖父は前列中央',a=>pos(a,'P')===4],['母と祖母は隣同士',a=>neighbor(a,'M','G')],['父は後列右',a=>pos(a,'F')===2]]}
];
const wishes=s=>rounds[s.round].wishes.map(([label,verify])=>({label,ok:verify(s.seats)}));
const all=s=>wishes(s).every(x=>x.ok);
const fresh=(round=0)=>({round,seats:[...rounds[round].start],remaining:rounds[round].limit,selected:null,mode:'playing',message:'2人をタップして入れ替えよう'});
function select(s,i){
 if(s.mode!=='playing'||s.remaining<=0||!Number.isInteger(i)||i<0||i>5)return s;
 if(s.selected===null)return {...s,selected:i,message:NAMES[s.seats[i]]+'を選択中。相手を選ぼう'};
 if(s.selected===i)return {...s,selected:null,message:'選択を解除しました'};
 const seats=[...s.seats];[seats[i],seats[s.selected]]=[seats[s.selected],seats[i]];
 const n={...s,seats,remaining:s.remaining-1,selected:null,message:'入れ替えました'};
 if(all(n))n.message='全員の希望がそろった！ 撮影しよう';
 else if(n.remaining<=0){n.mode='lost';n.message='入れ替え回数を使い切りました。未達の条件を見て最初から再挑戦！';}
 return n;
}
function take(s){
 if(s.mode==='captured')return fresh(s.round+1);
 if(s.mode!=='playing')return s;
 if(!all(s))return {...s,message:'まだ希望がそろっていません。未達の条件を確認しよう。'};
 return {...s,selected:null,mode:s.round===2?'won':'captured',message:s.round===2?'3枚の記念写真、完成！':'いい笑顔！ 次の撮影へ'};
}
return {NAMES,rounds,wishes,all,fresh,select,take,neighbor};
});
