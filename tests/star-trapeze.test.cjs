const test=require('node:test'),assert=require('node:assert/strict'),E=require('../games/star-trapeze/engine');
function advance(s,n){for(let i=0;i<n;i++)E.step(s)}
function fly(s){assert(E.jump(s));for(let i=0;i<240&&s.mode==='flight';i++){if(E.canCatch(s))return E.catchBar(s);E.step(s)}return false}
test('three alternating catches win and all successful flight times are valid',()=>{let s=E.create(); for(let i=0;i<3;i++){let side=s.side;advance(s,4);assert.equal(fly(s),true);assert.equal(s.stars,i+1);assert.equal(s.side,1-side);assert.equal(s.lives,3)}assert.equal(s.mode,'won');assert.equal(E.jump(s),false)});
test('wrong release never guarantees a catch',()=>{let s=E.create();advance(s,145);assert.equal(fly(s),false);assert.equal(s.mode,'miss');assert.equal(s.lives,2)});
test('early catch consumes life; retry preserves stars; three misses lose',()=>{let s=E.create();assert(fly(s));for(let i=2;i>=0;i--){assert(E.jump(s));assert(!E.catchBar(s));assert.equal(s.lives,i);assert.equal(s.stars,1);if(i)assert(E.retry(s))}assert.equal(s.mode,'lost');assert(!E.retry(s))});
test('idle hold is safe, a flight without catching ends reliably',()=>{let s=E.create();advance(s,9000);assert.equal(s.lives,3);assert(E.jump(s));advance(s,250);assert.equal(s.mode,'miss');assert.equal(s.lives,2)});
test('release phase scan: both success and failure windows',()=>{let good=0,bad=0;for(let i=0;i<350;i+=5){let s=E.create();advance(s,i);if(fly(s))good++;else bad++}assert(good>=3);assert(bad>40)});
