const test=require('node:test'), a=require('node:assert/strict'), g=require('../games/morning-latte/engine.js');
function play(){let s=g.make();g.begin(s);return s}
test('ready does not spend milk or time',()=>{let s=g.make();g.tick(s,5,true);a.equal(s.milk,100);a.equal(s.time,30)});
test('exact connected shape wins and has resource margin',()=>{let s=play();for(let i=1;i<g.points.length&&s.phase==='playing';i++){g.pour(s,g.points[i-1],g.points[i]);g.tick(s,.035,true)} a.equal(s.phase,'won');a.ok(s.milk>10);a.ok(s.time>20)});
test('cutting through the center is not equivalent to tracing',()=>{let s=play();g.pour(s,{x:360,y:350},{x:750,y:350});a.ok(s.hit.size<30);a.equal(s.phase,'playing')});
test('milk is consumed off the cup and never leaves marks',()=>{let s=play();g.pour(s,{x:30,y:50},{x:200,y:100});a.equal(s.hit.size,0);a.equal(s.marks.length,0);a.ok(s.milk<100)});
test('a motionless pour runs the milk down',()=>{let s=play();g.tick(s,20,true);a.equal(s.phase,'lost');a.equal(s.milk,0)});
test('an idle run fails on time with full milk',()=>{let s=play();g.tick(s,30,false);a.equal(s.phase,'lost');a.equal(s.milk,100)});
test('a large rushed movement cannot paint more than remaining milk',()=>{let s=play();s.milk=.12;g.pour(s,{x:360,y:350},{x:750,y:350});a.equal(s.phase,'lost');a.equal(s.hit.size,0)});
test('new cups are independent and won rounds do not change',()=>{let s=play();s.phase='won';g.tick(s,10,true);a.equal(s.milk,100);let r=g.make();a.equal(r.phase,'ready');a.notEqual(r.hit,s.hit)});
test('tapping every guide point without moving cannot paint or win',()=>{let s=play();for(const p of g.points)g.pour(s,p,p);a.equal(s.phase,'playing');a.equal(s.hit.size,0);a.equal(s.milk,100)});
test('a substantial visible gap is not enough to finish',()=>{let s=play();for(let i=1;i<100;i++)g.pour(s,g.points[i-1],g.points[i]);a.equal(s.phase,'playing');a.ok(s.hit.size>95&&s.hit.size<112)});
