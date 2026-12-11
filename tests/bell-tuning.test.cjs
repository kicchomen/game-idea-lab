"use strict";
const {test}=require("node:test"), assert=require("node:assert/strict");
const {start,stages,adjust,confirm,next,observe}=require("../games/bell-tuning/engine.js");
test("fresh start is deterministic and states are not mutated",()=>{
 const s=start(); assert.deepEqual(s,{index:0,offset:8,left:6,phase:"play"});
 assert.notStrictEqual(adjust(s,1),s);assert.deepEqual(s,start());
});
test("observe returns positive heard frequencies and an unsigned beat difference",()=>{
 assert.deepEqual(observe(start()),{base:440,tuned:448,difference:8,description:"中くらい"});
 assert.equal(observe(start(1)).difference,12);assert.equal(observe(start(1)).tuned,384);
});
test("pitch direction and difference support recovery after one wrong move",()=>{
 let s=start();s=adjust(s,1);assert.equal(s.offset,10);
 for(let j=0;j<5;++j)s=adjust(s,-1);
 assert.equal(s.left,0);assert.equal(s.phase,"play");assert.equal(confirm(s).phase,"ready");
});
test("all three stages can be tuned and completion cannot advance",()=>{
 let s=start();for(const [i,d] of [-1,1,-1].entries()){
   while(s.offset)s=adjust(s,d);
   assert.equal(s.left,2);assert.equal(s.index,i);assert.equal(observe(s).description,"うなりなし");
   s=confirm(s);assert.equal(s.phase,i===2?"done":"ready");s=next(s);
 }
 assert.equal(s.phase,"done");assert.strictEqual(adjust(s,1),s);
});
test("invalid moves and confirmation at nonzero difference do not change state",()=>{
 const s=start(); for(const x of [NaN,0,2,"1",null])assert.strictEqual(adjust(s,x),s);
 assert.strictEqual(confirm(s),s);assert.strictEqual(next(s),s);
});
test("overusing all remaining turns fails; terminal input is a no-op",()=>{
 let s=start();for(let i=0;i<6;++i)s=adjust(s,1);
 assert.equal(s.offset,20);assert.equal(s.left,0);assert.equal(s.phase,"failed");
 assert.strictEqual(adjust(s,-1),s);assert.strictEqual(confirm(s),s);assert.strictEqual(next(s),s);
});
test("independent exhaustive route check agrees with sum of actions for every stage",()=>{
 let tested=0;
 for(let index=0;index<3;index++){
   const original=stages[index];
   for(let len=0;len<=original.moves;len++)for(let bits=0;bits<2**len;bits++){
     const increments=Array.from({length:len},(_,k)=>bits&(1<<k)?2:-2);
     const expectation=original.offset+increments.reduce((a,b)=>a+b,0);
     let s=start(index);for(const i of increments)s=adjust(s,i/2);
     assert.equal(s.offset,expectation);
     assert.equal(observe(s).difference,Math.abs(expectation));
     assert.equal(confirm(s).phase,expectation===0?(index===2?"done":"ready"):len===original.moves?"failed":"play");
     tested++;
   }
 }
 assert.equal(tested,1661);
});
