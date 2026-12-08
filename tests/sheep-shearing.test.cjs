const {test}=require('node:test'),assert=require('node:assert/strict'),g=require('../games/sheep-shearing/engine.js');
test('22 unique interactive tiles and valid clipping',()=>{assert.equal(g.tiles.length,22);assert.equal(new Set(g.tiles).size,22);assert.equal(g.snip(g.init(),24).status,'ready')});
test('no phantom snips on duplicate and rest at zero is free',()=>{let s=g.init();assert.equal(g.rest(s),s);s=g.snip(s,0);assert.equal(g.snip(s,0),s);assert.equal(s.stress,11);assert.equal(g.snip(s,6),s)});
test('stress 100 ends attempt; further input no-op',()=>{let s=g.tiles.reduce(g.snip,g.init());assert.equal(s.status,'lost');assert.equal(s.stress,100);assert.equal(g.rest(s),s);assert.equal(g.snip(s,23),s)});
test('saving enough tension before each rest wins; replay is fresh',()=>{let s=g.init();for(const i of g.tiles){if(s.stress+g.risk(i)>=100)s=g.rest(s);s=g.snip(s,i)}assert.equal(s.status,'won');assert.equal(s.cut.length,22);assert.equal(s.rests,0);assert.deepEqual(g.init(),{stress:0,cut:[],rests:4,status:'ready'})});
test('wasting rest after 1 snip is a losing plan',()=>{let s=g.init();g.tiles.forEach((i,n)=>{if(n<4&&s.stress)s=g.rest(s);s=g.snip(s,i)});assert.equal(s.status,'lost')});
test('independent capacity oracle checks that 3 rests cannot win and 4 can',()=>{
  // Count from the 4×6 map, then remove the one pre-cut edge and center.
  const required=(16-1)*11+(8-1)*7;
  assert.equal(required,214);
  assert.equal(g.tiles.reduce((x,i)=>x+g.risk(i),0),required);
  assert.ok(required-3*32>=100);assert.ok(required-4*32<100);
});
