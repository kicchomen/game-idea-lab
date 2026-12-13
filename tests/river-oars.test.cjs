const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../games/river-oars/engine.js');
const dt=1/120;
function run(controller,max=3500){
  const s=R.create();
  for(let i=0;i<max&&!['win','loss'].includes(s.outcome);i++) R.step(s,...controller(s,i),dt);
  return s;
}
test('idle does not move, requires a user stroke to initiate',()=>assert.deepEqual(run(()=>[false,false]),R.create()));
test('opposite paddle steers the boat, simultaneous strokes cancel',()=>{
  const l=run(()=>[true,false],120),r=run(()=>[false,true],120),b=run(()=>[true,true],120);
  assert.ok(l.x>.66&&r.x<.34&&Math.abs(b.x-.5)<.05);
});
test('holding the wrong side fails with no extra gates processed',()=>{
  const s=run(()=>[true,false]);
  assert.equal(s.outcome,'loss');assert.equal(s.score,0);assert.equal(s.next,3);
  const end={...s};R.step(s,true,false,.05);assert.deepEqual(s,end);
});
test('a feasible approach using both inputs reaches all six gates',()=>{
  const s=run((s,i)=>{
    const target=R.gates[s.next].c;
    const err=target-s.x;
    return [err>.009,err<-.009];
  });
  assert.deepEqual([s.outcome,s.score,s.lives,s.next],['win',6,3,6]);
});
test('a gate only counts if the whole hull fits between the buoys',()=>{
  for(const off of [0,.036,.041,.05,.092]){
    const s=R.create(),g=R.gates[0];s.x=g.c+off;s.t=(R.boatY-g.y)/R.speed-.02;s.outcome='play';
    R.step(s,false,false,.025);
    assert.equal(s.score, +(off+R.hull<=g.w/2));
    assert.equal(s.next,1);
  }
});
test('all gates leave maneuvering room near the course bounds',()=>{
  assert.equal(R.gates.length,6);
  assert.ok(R.gates.every(g=>g.c-g.w/2>=.2&&g.c+g.w/2<=.8));
});
