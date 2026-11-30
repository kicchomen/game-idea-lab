((root,f)=>{const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.Rooftop=api})(globalThis,()=>{
 'use strict';
 const newMatch=()=>({turn:0,hp:5,rival:6,st:2,result:null,message:''});
 const patterns=['heavy','guard','open','open','heavy','guard','heavy','open','guard','heavy','guard','open'];
 const tell=s=>s.result?null:patterns[s.turn];
 const play=(s,move)=>{
  if(s.result||!['jab','guard','rest'].includes(move)||(move==='jab'&&s.st===0))return s;
  let {hp,rival,st}=s,message='';
  const enemy=tell(s),turn=s.turn+1;
  if(move==='jab')st--;
  if(move==='rest')st=Math.min(3,st+2);
  if(enemy==='heavy'){
   if(move==='guard')message='重いパンチを受け止めた！';
   else{hp=Math.max(0,hp-2);message='大振りをもらった。体力 −2';}
  }else if(enemy==='guard'){
   message=move==='rest'?'ガード中に息を整えた。':move==='jab'?'相手のガードに弾かれた。':'お互いにガードした。';
  }else if(move==='jab'){
   rival=Math.max(0,rival-2);message='隙にジャブが入った！ 相手の体力 −2';
  }else message='相手は休んだ。隙を逃した。';
  const result=rival===0?'win':hp===0?'loss':turn===12?(hp*6>rival*5?'win':'loss'):null;
  return {turn,hp,rival,st,result,message};
 };
 return {newMatch,tell,play};
});
