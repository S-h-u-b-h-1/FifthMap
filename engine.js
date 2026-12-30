'use strict';
const roles=['Top','Jungle','Mid','Bot','Support'];
const sides=['Home','Away'];
function parsePool(source){
 const lines=source.trim().split(/\r?\n/);
 if(lines.shift().trim()!=='team,role,pick,games')throw Error('Expected header team,role,pick,games');
 const seen=new Set(), names=new Set(), pools=sides.map(()=>roles.map(()=>[]));
 for(let [i,line] of lines.entries()){
  let [s,r,p,g,...more]=line.split(',').map(v=>v.trim()),a=sides.indexOf(s),b=roles.indexOf(r);
  if(a<0||b<0||!p||!/^\p{L}[\p{L}\p{N} .’'&-]{0,27}$/u.test(p)||!/^([1-9]\d{0,4})$/.test(g)||more.length)throw Error('Invalid row '+(i+2)+' • check the CSV format');
  let key=[a,b,p.toLowerCase()].join(':');
  if(seen.has(key))throw Error('Duplicate team, role and pick on row '+(i+2));
  seen.add(key);names.add(p);
  if(pools[a][b].length>=16)throw Error('Keep up to 16 picks per role.');
  pools[a][b].push({p,g:+g});
 }
 if(pools.some(team=>team.some(row=>!row.length)))throw Error('Include all five roles on each team.');
 if(new Set([...names].map(x=>x.toLowerCase())).size!==names.size)throw Error('Use consistent capitalization for picks.');
 return pools;
}
// Process each unique pick once. A state is the subset of roles already assigned.
// Skip or assign the pick to one role. Thus a flex pick can never fill two slots.
function count(team,unavailable=new Set(),min=1){
 let options=new Map();
 team.forEach((row,i)=>row.forEach(({p,g})=>{
   if(!unavailable.has(p)&&g>=min)options.set(p,(options.get(p)||0)|(1<<i));
 }));
 const size=1<<team.length;
 let dp=Array(size).fill(0);dp[0]=1;
 for(let mask of options.values()){
  for(let prev=size-2;prev>=0;prev--)if(dp[prev]){
   for(let m=mask&~prev;m;m&=m-1)dp[prev|(m&-m)]+=dp[prev];
  }
 }
 return dp[size-1];
}
function analyze(pools,out,min){
 const base=pools.map(team=>count(team,out,min));
 const candidates=[...new Set(pools.flat(2).filter(o=>o.g>=min&&!out.has(o.p)).map(o=>o.p))];
 const rows=candidates.map(p=>{
  let left=pools.map(team=>count(team,new Set([...out,p]),min));
  let lost=left.map((n,i)=>base[i]?100*(base[i]-n)/base[i]:0);
  return {p,left,lost,edge:lost[1]-lost[0]};
 }).sort((a,b)=>b.edge-a.edge||b.lost[1]-a.lost[1]||a.p.localeCompare(b.p));
 return {base,rows,best:base.every(Boolean)?rows.find(r=>r.edge>0&&r.left[0]>0):undefined};
}
if(typeof module!=='undefined')module.exports={parsePool,count,analyze,roles,sides};

// Hold the ban constant across thresholds. Count only complete assignments
// and identify the rare picks that make a previously empty pool feasible.
function sensitivity(pools,out,pick,min){
 const inspect=(team,level)=>count(team,new Set([...out,pick]),level);
 const rows=Array.from({length:Math.max(3,min)},(_,i)=>({
  level:i+1,home:inspect(pools[0],i+1),away:inspect(pools[1],i+1)
 }));
 const team=pools[1], candidates=team.flatMap((row,i)=>row
   .filter(x=>x.g<min&&x.p!==pick&&!out.has(x.p))
   .map(x=>({...x,role:roles[i],essential:count(team,new Set([...out,pick,x.p]),1)===0})));
 // A role-specific entry is decisive only if deleting that one entry removes all options.
 const hinges=candidates.filter(x=>x.essential&&rows[0].away>0&&
   inspect(team.map((r,i)=>roles[i]===x.role?r.filter(v=>v.p!==x.p):r),1)===0);
 return {rows,hinges};
}
if(typeof module!=='undefined')module.exports.sensitivity=sensitivity;

// Both sides draw from one set. A pick consumed in any role cannot appear again.
// The maximum of 16^10 complete assignments fits exactly in a JS Number.
function joint(pools,out,min,ban){
 const excluded=new Set(out);if(ban)excluded.add(ban);
 const [home,away]=pools.map(team=>count(team,excluded,min));
 const pairs=count(pools.flat(),excluded,min);
 const product=home*away;
 const collision=product-pairs;
 const slots=pools.flat().map(r=>new Set(r.filter(v=>v.g>=min&&!excluded.has(v.p)).map(v=>v.p)));
 let bottleneck=null;
 if(pairs===0){
  // Smallest Hall obstruction. It gives a direct, local explanation of zero.
  for(let mask=1;mask<1024;mask++){
   let labels=[],candidates=new Set();
   for(let j=0;j<10;j++)if(mask&(1<<j)){
    labels.push(sides[+(j>=5)]+' '+roles[j%5]);
    for(const p of slots[j])candidates.add(p);
   }
   if(candidates.size<labels.length&&(!bottleneck||bottleneck.labels.length>labels.length))
    bottleneck={labels,picks:[...candidates]};
   if(bottleneck?.labels.length===1)break;
  }
 }
 return {home,away,pairs,collision,product,bottleneck};
}
if(typeof module!=='undefined')module.exports.joint=joint;

// Leave one role-specific observation out. A flex pick's other role records
// remain available. The drop measures sensitivity, not a win probability.
function recordAudit(team,out,min,pick){
 const excluded=new Set(out);if(pick)excluded.add(pick);
 const baseline=count(team,excluded,min);
 if(!baseline)return {baseline,rows:[]};
 const rows=team.flatMap((records,i)=>records.filter(x=>x.g>=min&&!excluded.has(x.p)).map(x=>{
  const after=count(team.map((r,j)=>i===j?r.filter(v=>v.p!==x.p):r),excluded,min);
  return {role:roles[i],p:x.p,g:x.g,after,loss:baseline-after};
 })).sort((a,b)=>b.loss-a.loss||a.g-b.g||a.role.localeCompare(b.role)||a.p.localeCompare(b.p));
 return {baseline,rows};
}
if(typeof module!=='undefined')module.exports.recordAudit=recordAudit;
