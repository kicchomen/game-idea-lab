const test=require('node:test'),assert=require('node:assert/strict'),E=require('../games/campfire-keeper/engine');
function play(policy,dt=.05){const s=E.create();E.start(s);for(let i=0;i<Math.ceil(50/dt)&&s.phase==='playing';i++){policy(s);E.tick(s,dt)}return s}
const smart=s=>{if(s.wind==='strong'&&!s.shield&&!s.shieldCooldown)E.action(s,'shield');if(s.heat<48&&s.logs&&s.burn<.1&&!s.logCooldown)E.action(s,'log');if(s.heat<46&&s.fanCooldown===0&&s.sparks<50)E.action(s,'fan')};
test('first state and start',()=>{let s=E.create();assert.equal(s.phase,'ready');E.tick(s,10);assert.equal(s.elapsed,0);E.start(s);assert.equal(s.phase,'playing');assert.equal(s.logs,6)});
test('strategic play succeeds',()=>{let s=play(smart);assert.equal(s.phase,'won');assert.equal(s.warmth,25);assert(s.elapsed<=45);assert(s.logs>=0)});
test('idle fails and freezes',()=>{let s=play(()=>{});assert.equal(s.phase,'lost');assert(s.warmth<25);let d=s.elapsed;E.tick(s,2);assert.equal(s.elapsed,d)});
test('reckless fanning fails',()=>{let s=play(s=>E.action(s,'fan'));assert.equal(s.phase,'lost');assert(s.warmth<25)});
test('cooldowns and finite fuel',()=>{let s=E.create();for(let i=0;i<6;i++){assert(E.action(s,'log'));assert(!E.action(s,'log'));E.tick(s,1.7)}assert.equal(s.logs,0);assert(!E.action(s,'log'));});
test('shield mitigates strong wind',()=>{let a=E.create(),b=E.create();E.start(a);E.start(b);a.elapsed=b.elapsed=8;E.action(a,'shield');E.tick(a,3);E.tick(b,3);assert(a.heat>b.heat&&a.sparks<b.sparks)});
test('pause freezes all values',()=>{let s=E.create();E.start(s);E.action(s,'log');E.pause(s);const x=JSON.stringify(s);E.tick(s,10);assert(!E.action(s,'fan'));assert.equal(JSON.stringify(s),x);E.pause(s);E.tick(s,1);assert.equal(s.phase,'playing');assert(s.elapsed>.9)});
test('warmth only at safe range',()=>{let s=E.create();E.start(s);s.heat=95;E.tick(s,1);assert.equal(s.warmth,0);s.heat=60;s.sparks=90;E.tick(s,1);assert.equal(s.warmth,0);s.sparks=10;E.tick(s,1);assert(s.warmth>.9)});
test('no invalid time',()=>{let s=E.create();E.start(s);E.tick(s,NaN);E.tick(s,-1);assert.equal(s.elapsed,0)});
test('fuel alone is insufficient in the strong gusts',()=>{let s=play(s=>{if(s.heat<48&&s.logs&&s.burn<.1&&!s.logCooldown)E.action(s,'log')});assert.equal(s.phase,'lost');assert(s.warmth<25)});
