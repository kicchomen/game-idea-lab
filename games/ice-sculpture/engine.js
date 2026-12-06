(function(root){
const front=[1,1,1,0,1,1,0,0,1],side=[1,1,1,1,1,0,1,0,0], goal=6;
const start=()=>({heights:Array(9).fill(3),history:[]});
function carve(s,z,i) {
 if(!Number.isInteger(z)||z<0||z>2||!Number.isInteger(i)||i<0||i>8||s.heights[i]!==z+1)return s;
 const next=s.heights.slice(); next[i]--;
 return {heights:next,history:[...s.history,{heights:s.heights,z}]};
}
function undo(s){const last=s.history.at(-1);return last?{heights:last.heights,history:s.history.slice(0,-1)}:s}
function project(a){
 const f=[],r=[];
 for(let z=0;z<3;z++) for(let j=0;j<3;j++){f.push(+[0,1,2].some(y=>a[y*3+j]>z));r.push(+[0,1,2].some(x=>a[j*3+x]>z));}
 const count=a.reduce((n,h)=>n+h,0);
 const match=front.every((v,i)=>v===f[i])&&side.every((v,i)=>v===r[i]);
 return {f,r,count,match,won:match&&count===goal};
}
const api={front,side,goal,start,carve,undo,project};if(typeof module==='object')module.exports=api;else root.ice=api;
})(typeof globalThis==='object'?globalThis:this);
