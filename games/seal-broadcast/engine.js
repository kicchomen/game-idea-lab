(function(root,factory){
  const value=factory();
  if(typeof module!=='undefined') module.exports=value;
  else root.SealBroadcast=value;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const DURATION=30000, SETTLE=360, HOLD=660, WARNING=2450;
  const NAMES=['全景','水面','岩場'];
  const SHOTS=Object.freeze([
    {t:4050,cam:1,cue:'泡がひとつ、ふたつ…',take:'水面からひょっこり'},
    {t:8050,cam:2,cue:'岩のふちが濡れてきた',take:'岩に上がった'},
    {t:12500,cam:0,cue:'プールの端で助走…',take:'プールを一気に横断'},
    {t:16700,cam:1,cue:'水に小さな輪が見える',take:'鼻先が出た'},
    {t:21100,cam:0,cue:'向こう岸へ泳ぎ出す？',take:'水しぶきの大横断'},
    {t:26000,cam:2,cue:'岩のそばに黒い影',take:'岩の上でひと休み'}
  ].map(Object.freeze));
  const patterns=[[0,1,2,3,4,5],[2,5,3,4,1,0],[1,0,4,5,3,2]];
  function create(round=0){
    const shots=patterns[round%patterns.length].map((id,i)=>({...SHOTS[id],t:SHOTS[i].t}));
    return {round,shots,t:0,cam:1,since:-1e3,passed:0,chain:0,results:[],phase:'ready',active:null};
  }
  function start(s){if(s.phase==='ready')s.phase='live';}
  function advance(s,time){
    if(s.phase!=='live'||!Number.isFinite(time)||time<s.t)return;
    const target=Math.min(DURATION,time);
    for(let i=s.results.length;i<s.shots.length;i++){
      const e=s.shots[i];
      if(target<e.t)break;
      if(!s.active) s.active={cam:s.cam,eligible:s.cam===e.cam&&s.since<=e.t-SETTLE};
      if(target<e.t+HOLD)break;
      const hit=s.active.eligible;
      s.results.push(hit);
      s.passed+=Number(hit);
      s.chain=hit?s.chain+1:0;
      s.active=null;
    }
    s.t=target;
    if(target===DURATION)s.phase=s.passed>=4?'win':'loss';
  }
  function select(s,cam,time=s.t){
    if(!Number.isInteger(cam)||cam<0||cam>2||s.phase!=='live')return false;
    advance(s,time);
    if(s.phase!=='live'||s.cam===cam)return false;
    if(s.active)s.active.eligible=false;
    s.cam=cam;
    s.since=s.t;
    return true;
  }
  return Object.freeze({DURATION,SETTLE,HOLD,WARNING,NAMES,SHOTS,create,start,advance,select});
});
