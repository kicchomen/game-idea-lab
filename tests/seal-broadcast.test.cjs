'use strict';
const test=require('node:test'),a=require('node:assert/strict'),E=require('../games/seal-broadcast/engine.js');
function run(round,handler){const s=E.create(round);E.start(s);for(const e of s.shots){handler(s,e);E.advance(s,e.t+E.HOLD);}E.advance(s,E.DURATION);return s;}
test('no action never meets four; three distinct camera routes are solvable',()=>{
 for(let r=0;r<3;r++){
  const s=run(r,()=>{});a.equal(s.phase,'loss');a.equal(s.passed,2);
  const w=run(r,(s,e)=>E.select(s,e.cam,e.t-600));a.equal(w.phase,'win');a.equal(w.passed,6);a.equal(w.chain,6);
 }
 a.equal(new Set([0,1,2].map(n=>E.create(n).shots.map(e=>e.cam).join(''))).size,3);
});
test('only the correct live camera counts; last-second and inside-window cuts miss',()=>{
 const s=run(0,(s,e)=>{E.select(s,(e.cam+1)%3,e.t-900);E.select(s,e.cam,e.t-359);});
 a.equal(s.passed,0);
 const x=run(1,(s,e)=>{E.select(s,e.cam,e.t-900);E.select(s,(e.cam+1)%3,e.t+500);});
 a.equal(x.passed,0);
});
test('exact preview and hold boundaries, with repeated selections and clock jumps',()=>{
 const exact=run(1,(s,e)=>{E.select(s,e.cam,e.t-360);E.select(s,e.cam,e.t+340);E.select(s,(e.cam+1)%3,e.t+660);});
 a.equal(exact.passed,6);
 const gap=E.create(2);E.start(gap);E.advance(gap,45000);a.equal(gap.results.length,6);a.equal(gap.t,30000);
 E.advance(gap,0);a.equal(gap.results.length,6);a.equal(E.select(gap,0),false);
});
test('selected 4 is enough; 3 misses the station target and ends once',()=>{
 for (const n of [3,4]){
  const s=run(2,(s,e)=>E.select(s,s.results.length<n?e.cam:(e.cam+1)%3,e.t-500));
  a.equal(s.passed,n);a.equal(s.phase,n===4?'win':'loss');a.equal(s.results.length,6);
 }
});
test('input before ready, invalid inputs, and independent new round',()=>{
 const s=E.create();a.equal(E.select(s,0),false);E.advance(s,3000);a.equal(s.t,0);
 E.start(s);for(const i of [-1,3,1.2,NaN,'2'])a.equal(E.select(s,i),false);
 a.equal(s.cam,1);a.deepEqual(s.results,[]);a.equal(E.create(1).cam,1);
});
