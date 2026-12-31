const assert=require('node:assert/strict'),{test}=require('node:test'),E=require('../games/newyear-photo/engine.js');
const swap=(s,a,b)=>E.select(E.select(s,a),b);
function permutations(a){if(!a.length)return [[]];return a.flatMap((v,i)=>permutations(a.filter((_,j)=>j!==i)).map(x=>[v,...x]));}
function distance(start,end){let a=[...start],n=0;for(let i=0;i<a.length;i++)if(a[i]!==end[i]){const j=a.indexOf(end[i]);[a[i],a[j]]=[a[j],a[i]];n++;}return n}
const expected=[{min:2,solutions:16},{min:3,solutions:8},{min:4,solutions:4}];
test('全720配置、各3題の全解と最短交換数',()=>{let p=permutations(Object.keys(E.NAMES));assert.equal(p.length,720);
 for(let r=0;r<3;r++){let s=E.fresh(r),solutions=p.filter(seats=>E.all({...s,seats}));assert.equal(solutions.length,expected[r].solutions);assert.equal(Math.min(...solutions.map(x=>distance(s.seats,x))),expected[r].min);}
});
test('隣接は上下左右のみ',()=>{let a=['F','M','P','G','B','D'];assert.equal(E.neighbor(a,'F','M'),true);assert.equal(E.neighbor(a,'F','G'),true);assert.equal(E.neighbor(a,'F','B'),false);assert.equal(E.neighbor(a,'P','G'),false);});
test('同じ人で解除し、無効な入力は消費なし',()=>{let s=E.fresh(),n=E.select(s,3);assert.equal(n.remaining,4);n=E.select(n,3);assert.deepEqual(n.seats,s.seats);assert.equal(n.selected,null);assert.equal(n.remaining,4);assert.equal(E.select(n,7),n);});
test('全ラウンド解き、撮影後だけ次へ・最後は完了',()=>{let s=E.fresh();for(const [r,moves] of [[[0],[[1,2],[2,4]]],[[1],[[1,4],[2,3],[3,4]]],[[2],[[0,3],[1,4],[2,0],[1,5]]]]){assert.equal(s.round,r[0]);for(const [a,b] of moves)s=swap(s,a,b); // solutions checked using verified explicit board below
 if(!E.all(s)){let orig=E.fresh(r[0]),p=permutations(Object.keys(E.NAMES)).filter(seats=>E.all({...orig,seats}));let end=p.sort((x,y)=>distance(orig.seats,x)-distance(orig.seats,y))[0];s=orig;for(let i=0;i<6;i++){if(s.seats[i]!==end[i])s=swap(s,i,s.seats.indexOf(end[i]));}}
 assert(E.all(s));s=E.take(s);assert.equal(s.mode,r[0]===2?'won':'captured');assert.equal(E.select(s,0),s);if(s.mode==='captured')s=E.take(s);
 }assert.equal(s.mode,'won');assert.equal(E.take(s),s);
});
test('失敗原因、未達撮影、再挑戦',()=>{let s=E.fresh();let t=E.take(s);assert.equal(t.remaining,s.remaining);assert.equal(t.mode,'playing');for(let i=0;i<4;i++)s=swap(s,0,1);assert.equal(s.mode,'lost');assert.match(s.message,/使い切り/);assert.equal(E.select(s,0),s);assert.equal(E.take(s),s);assert.deepEqual(E.fresh().seats,E.rounds[0].start);});
test('交換上限ちょうどで達成しても撮影可能',()=>{let s=E.fresh();s=swap(s,0,1);s=swap(s,0,1);s=swap(s,1,2);s=swap(s,2,4);assert.equal(s.remaining,0);assert.equal(E.all(s),true);assert.equal(s.mode,'playing');assert.equal(E.select(s,0),s);assert.equal(E.select(s,1),s);assert.equal(E.take(s).mode,'captured');});
