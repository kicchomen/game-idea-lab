const test=require('node:test'),a=require('node:assert/strict'),m=require('../games/hand-crank-cinema/engine.js');
function simulate(policy,limit=2400){let s=m.create(),seen=new Set();for(let i=0;i<limit;i++){seen.add(m.scene(s).name);s=m.step(s,1/120,policy(s,i));if(/won|lost/.test(s.status))break;}return {s,seen};}
test('idle never starts',()=>a.deepEqual(simulate(()=>false).s,m.create()));
test('holding all the way fails',()=>a.equal(simulate(()=>true).s.status,'lost'));
test('natural adjustment reaches all three scenes and success',()=>{let hold=true;const {s,seen}=simulate(s=>{let {lo,hi}=m.scene(s);if(s.speed<lo+5)hold=true;if(s.speed>hi-5)hold=false;return hold;});a.equal(s.status,'won');a.equal(seen.size,3);a.equal(s.film,100);});
test('single burst then abandoned causes a failed reel',()=>a.equal(simulate((s,i)=>i<100).s.status,'lost'));
test('middle evolves and both terminal states freeze',()=>{const s=simulate(()=>true).s;a.equal(m.step(s,.05,false),s);a.equal(m.scene({film:32}).lo,30);a.equal(m.scene({film:33}).lo,48);a.equal(m.scene({film:68}).hi,56);});
