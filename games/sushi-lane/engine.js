(function(root){'use strict';
const MENU=['salmon','egg','roll'], FEED=[1,2,0,2,0,1,2,0,1,1,0,2], NEXT=[[2,1,0],[2,0,1],[1,0,2]], FIRST=[12000,16000,20500], PATIENCE=17000, STEP=2800, LIMIT=45000;
function initial(){return {status:'ready',now:0,shift:STEP,serial:3,feed:0,plates:MENU.map((type,id)=>({id,type})), selected:0,served:0,misses:0,seats:MENU.map((type,id)=>({type,count:0,deadline:FIRST[id],window:FIRST[id]})),message:'皿を選ぶ → 席を選ぶ'};}
function start(){return {...initial(),status:'playing',selected:null};}
function finish(s){if(s.served>=6){s.status='won';s.message='配膳成功！ 6皿そろいました。';}else if(s.misses>=3 || s.now>=LIMIT){s.status='lost';s.message=s.misses>=3?'ミスが3回。もう一度！':'時間切れ。もう一度！';}return s;}
function nextOrder(s,i){let a=s.seats[i], n=a.count+1, w=PATIENCE;return {type:MENU[NEXT[i][(n-1)%3]],count:n,deadline:s.now+w,window:w};}
function advance(state,t){if(state.status!=='playing'||t<=state.now)return state;const s={...state,seats:state.seats.slice(),plates:state.plates.slice()};const until=Math.min(t,LIMIT);
  while(s.status==='playing'){
    const edge=Math.min(LIMIT,s.shift,...s.seats.map(x=>x.deadline));
    if(edge>until)break;s.now=edge;
    if(edge===s.shift){const leaving=s.plates.pop();if(leaving?.id===s.selected){s.selected=null;s.message='皿が流れました。次のお皿へ。';}
      s.plates.unshift({id:s.serial++,type:MENU[FEED[s.feed++%FEED.length]]});s.shift+=STEP;}
    for(let i=0;i<3&&s.misses<3;i++){if(s.seats[i].deadline===edge){s.seats[i]=nextOrder(s,i);s.misses++;s.message='待ち時間切れ。短いゲージから！';}}
    finish(s);
  }
  if(s.status==='playing')s.now=until;return s;
}
function pick(s,i){if(s.status!=='playing'||!s.plates[i])return s;const id=s.plates[i].id;return {...s,selected:s.selected===id?null:id,message:s.selected===id?'皿を選ぶ → 席を選ぶ':'注文が合う席を選ぼう'};}
function pickId(s,id){const i=s.plates.findIndex(p=>p?.id===id);return i<0?s:pick(s,i);}
function serve(state,i){if(state.status!=='playing'||!state.seats[i])return state;
 const plate=state.plates.find(p=>p?.id===state.selected);if(!plate)return {...state,message:'先にレーンの皿を選んでね'};
 const s={...state,selected:null,plates:state.plates.slice(),seats:state.seats.slice()};s.plates[s.plates.indexOf(plate)]=null;
 if(plate.type===s.seats[i].type){s.served++;s.seats[i]=nextOrder(s,i);s.message='ぴったり！ 席'+(i+1)+'に配膳。';}
 else{s.misses++;s.message='注文と違う皿です。';}
 return finish(s);
}
const api={MENU,LIMIT,STEP,initial,start,advance,pick,pickId,serve}; if(typeof module==='object'&&module.exports)module.exports=api;else root.Sushi=api;
})(globalThis);
