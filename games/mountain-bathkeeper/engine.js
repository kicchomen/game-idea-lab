(function(root){
  'use strict';
  const TIME=680, KEEP=100, STEP=0.05;
  const LOW=4000,HIGH=4240,COOL=[16,13,10],WARM=[100,100,100];
  function start(){return {ticks:0,heat:[3850,3860,3880],reserve:1000,selected:-1,streak:0,best:0,result:'playing'};}
  function isReady(h){return h>=LOW && h<=HIGH;}
  function valve(s,v){if(s.result!=='playing'||![-1,0,1,2].includes(v))return s;return {...s,selected:v===s.selected?-1:v};}
  function tick(s){
    if(s.result!=='playing')return s;
    const live=s.selected>=0&&s.reserve>=8;
    // Each tick is 50 ms; temperatures are stored in hundredths of a degree.
    const heat=s.heat.map((v,i)=>Math.round((v+(live&&i===s.selected?WARM[i]:-COOL[i])*STEP)*100)/100);
    const reserve=s.selected===-1?Math.min(1000,s.reserve+10):Math.max(0,s.reserve-8);
    const streak=heat.every(isReady)?s.streak+1:0,ticks=s.ticks+1;
    return {heat,reserve,streak,ticks,selected:s.selected,best:Math.max(s.best,streak),result:streak>=KEEP?'win':ticks>=TIME?'lose':'playing'};
  }
  const api=Object.freeze({TIME,KEEP,STEP,LOW,HIGH,start,valve,tick,isReady});
  if(typeof module!=='undefined')module.exports=api; else root.OnsenEngine=api;
})(typeof window==='undefined'?globalThis:window);
