const test=require('node:test'), a=require('node:assert/strict'), g=require('../games/mochi-partner/rules.js');
test('timing boundaries do not overlap',()=>{a.deepEqual([.289,.29,.709,.71].map(g.zone),['turn','hit','hit','turn'])});
test('a correctly timed hit costs one drop',()=>{const s=g.step(g.start(),'hit',.5);a.deepEqual([s.score,s.water,s.beat],[1,2,1])});
test('unsafe timing cannot score or change moisture',()=>{for(const [op,phase] of [['hit',.1],['turn',.5]]){const s=g.step(g.start(),op,phase);a.deepEqual([s.score,s.water,s.beat],[0,3,1])}});
test('dry hits cannot score',()=>{let s=g.start(); for(let i=0;i<4;i++)s=g.step(s,'hit',.5);a.deepEqual([s.score,s.water,s.beat],[3,0,4])});
test('returns restore two drops and cap at five',()=>{let s=g.start();for(let i=0;i<3;i++)s=g.step(s,'turn',.1);a.deepEqual([s.score,s.water,s.beat],[0,5,3])});
test('two returns leave enough water to finish after six hits',()=>{let s=g.start();for(const x of 'HHHRHHRH')s=g.step(s,x==='H'?'hit':'turn',x==='H'?.5:.1);a.deepEqual([s.score,s.status,s.beat],[6,'win',8]);a.equal(g.step(s,'skip',.5),s)});
test('twelve missed beats fail; a fresh start restores the baseline',()=>{let s=g.start(); for(let i=0;i<12;i++)s=g.step(s,'skip',.5);a.equal(s.status,'lose');a.deepEqual([g.start().score,g.start().water,g.start().beat],[0,3,0])});
