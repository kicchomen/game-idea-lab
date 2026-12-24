(function(root,factory){const x=factory();if(typeof module==='object')module.exports=x;else root.Cake=x})(typeof globalThis!=='undefined'?globalThis:this,function(){
const board=['SICSI','CIICS','ICSIC','SICSI'].join(''),orders=['CIIS','CISS','CIIS','CIIS','CCIS'],full=(1<<20)-1;
const adjacent=(a,b)=>Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))===1;
const connected=q=>{if(!q.length)return false;let seen=[q[0]];for(let i=0;i<seen.length;i++)for(const x of q)if(!seen.includes(x)&&adjacent(seen[i],x))seen.push(x);return seen.length===q.length};
const code=q=>q.map(i=>board[i]).sort().join('');
const groupMask=q=>q.reduce((m,i)=>m|1<<i,0);
const groups=[];for(let a=0;a<20;a++)for(let b=a+1;b<20;b++)for(let c=b+1;c<20;c++)for(let d=c+1;d<20;d++){const q=[a,b,c,d];if(connected(q))groups.push({q,mask:groupMask(q),order:code(q)})}
const possible=(mask,order)=>groups.some(g=>g.order===order&&(mask&g.mask)===g.mask);
const start=()=>({remaining:full,served:0,selected:[],status:'play'});
function toggle(s,i){if(s.status!=='play'||!Number.isInteger(i)||i<0||i>=20||!(s.remaining&1<<i))return s;if(s.selected.includes(i)){const q=s.selected.filter(x=>x!==i);return !q.length||connected(q)?{...s,selected:q}:s}if(s.selected.length===4||s.selected.length&&!s.selected.some(j=>adjacent(i,j)))return s;return {...s,selected:[...s.selected,i]}}
const ready=s=>s.status==='play'&&s.selected.length===4&&connected(s.selected)&&code(s.selected)===orders[s.served];
function serve(s){if(!ready(s))return s;let remaining=s.remaining^groupMask(s.selected),served=s.served+1;return {remaining,served,selected:[],status:served===5?'win':possible(remaining,orders[served])?'play':'loss'}}
return {board,orders,groups,connected,code,possible,start,toggle,ready,serve}
})
