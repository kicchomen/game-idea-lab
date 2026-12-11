(function (root) {
  "use strict";
  const stages = Object.freeze([Object.freeze({ base:440, offset:8, moves:6 }), Object.freeze({ base:396, offset:-12, moves:8 }), Object.freeze({ base:468, offset:14, moves:9 })]);
  const start = (index=0) => ({ index, offset:stages[index].offset, left:stages[index].moves, phase:"play" });
  function adjust(s, sign) {
    if (s.phase !== "play" || s.left === 0 || ![-1, 1].includes(sign)) return s;
    const offset=s.offset+sign*2, left=s.left-1;
    return { ...s, offset, left, phase:left===0 && offset!==0 ? "failed":"play" };
  }
  function confirm(s) {
    return s.phase!=="play" || s.offset!==0 ? s : { ...s, phase:s.index===stages.length-1 ? "done":"ready" };
  }
  function next(s) { return s.phase==="ready" ? start(s.index+1) : s; }
  function observe(s) {
    const base=stages[s.index].base, difference=Math.abs(s.offset);
    return { base, tuned:base+s.offset, difference, description:difference===0 ? "うなりなし" : difference<=4 ? "ゆっくり" : difference<=10 ? "中くらい" : "速い" };
  }
  const api={stages,start,adjust,confirm,next,observe};
  if(typeof module!=="undefined" && module.exports) module.exports=api;
  else root.BellTuning=api;
})(typeof globalThis==="object" ? globalThis:this);
