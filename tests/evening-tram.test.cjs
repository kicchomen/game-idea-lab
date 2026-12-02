const assert=require('node:assert/strict'),test=require('node:test'),T=require('../games/evening-tram/engine');
function run(mode){let s=T.start();for(let i=0;i<3600&&s.state==='run';i++){T.setMode(s,mode(s));T.step(s)}return s;}
test('constant power overshoots the first station',()=>{const s=run(()=> 'power');assert.equal(s.state,'lost');assert.match(s.reason,/通り過ぎ/);assert.equal(s.stop,0)});
test('coasting at rest hits time limit and never moves',()=>{const s=run(()=> 'coast');assert.equal(s.x,0);assert.match(s.reason,/時間切れ/)});
test('brake-distance route wins twice, independent of previous result',()=>{let route=s=>T.STOPS[s.stop]-s.x<=T.braking(s)+.12?'brake':'power';let s=run(route);assert.equal(s.state,'won');assert.equal(s.stop,2);assert.ok(s.time>40&&s.time<50);assert.deepEqual(run(route),s)});
test('speed cap and no reverse',()=>{const s=T.start();s.v=T.MAX;T.setMode(s,'power');T.step(s);assert.equal(s.v,T.MAX);s.v=0;T.setMode(s,'brake');let x=s.x;T.step(s);assert.equal(s.x,x);assert.equal(s.v,0)});
test('position advances by average speed over a step',()=>{const s=T.start();s.v=8;T.setMode(s,'brake');T.step(s);assert.ok(Math.abs(s.x-(8+s.v)*T.DT/2)<1e-12)});
test('must be stopped inside zone for a dwell; passing slowly does not count',()=>{let s=T.start();s.x=115;s.v=1;for(let i=0;i<30;i++)T.step(s);assert.equal(s.stop,0);s.v=0;for(let i=0;i<31;i++)T.step(s);assert.equal(s.stop,1)});
test('zero speed outside tolerance does not credit stop',()=>{let s=T.start();s.x=110.9;for(let i=0;i<60;i++)T.step(s);assert.equal(s.stop,0)});
test('terminal state cannot be changed by controls or clock',()=>{const s=run(()=> 'power'),copy={...s};T.setMode(s,'brake');T.step(s);assert.deepEqual(s,copy)});
test('bad control ignored without damaging current state',()=>{const s=T.start();T.setMode(s,'power');T.setMode(s,'__proto__');assert.equal(s.mode,'power')});
