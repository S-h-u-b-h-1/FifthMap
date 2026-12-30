const {parsePool,count,analyze}=require('./engine'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const csv=fs.readFileSync(__dirname+'/sample.csv','utf8'),p=parsePool(csv);
let test=analyze(p,new Set(),2);assert.deepEqual(test.base,[548,476]);assert.deepEqual(test.best.left,[548,224]);
function brute(team,out,min,i=0){
 if(i===5)return 1;
 let total=0;
 for(let {p,g} of team[i])if(g>=min&&!out.has(p))total+=brute(team,new Set([...out,p]),min,i+1);
 return total;
}
let seed=932;
function rand(){seed=(Math.imul(seed,1664525)+1_013_904_223)>>>0;return seed/4_294_967_296}
let trials=0;
for(let k=0;k<500;k++){
 let team=Array.from({length:5},()=>Array.from({length:8},(_,j)=>({p:String(j),g:1+Math.floor(rand()*5)})).filter(()=>rand()<0.55));
 let min=1+Math.floor(rand()*3);
 for(let j=-1;j<8;j++){
  let out=new Set([String(j)]);assert.equal(count(team,out,min),brute(team,out,min));trials++;
 }
}
assert.equal(count(Array(5).fill([{p:'X',g:1}])),0);
assert.equal(count(Array(5).fill(['A','B','C','D','E'].map(p=>({p,g:1})))),120);
for(let bad of [csv+'Home,Top,Granite,5',csv.replace('Arrow','<img>'),csv.replace('Top','Mid lane'),csv.replace('Granite,8','Granite,-8'),csv.replace('Granite','GRANITE'),csv.slice(0,100)])assert.throws(()=>parsePool(bad));
const doc=fs.readFileSync(__dirname+'/FifthMap.html','utf8'),nodes=Object.fromEntries([...doc.matchAll(/id="([^"]+)"/g)].map(x=>[x[1],{value:'',setAttribute(k,v){this[k]=v}}]));
const ctx=vm.createContext({document:{getElementById:id=>nodes[id]}});
const run=src=>vm.runInContext(src,ctx);
run(doc.split('<script>')[1].split('</script>')[0]);
assert.equal(nodes.decision.textContent,'Ban Tide');assert.match(run('brief()'),/476 → 224/);
nodes.demo.onclick();assert.equal(nodes.decision.textContent,'Ban Vale');assert.match(run('brief()'),/16 → 0/);
nodes.commit.onclick();assert.equal(run('out.size'),11);nodes.undo.onclick();assert.equal(run('out.size'),10);
nodes.home.onclick();assert.equal(nodes.home['aria-pressed'],'true');nodes.clear.onclick();assert.equal(run('out.size'),0);
nodes.min.value=10;nodes.min.onchange();assert.match(nodes.reason.textContent,/no full lineup/);
nodes.reset.onclick();nodes.prior.value='Typo';nodes.apply.onclick();assert.match(nodes.editError.textContent,/Unknown/);assert.equal(run('out.size'),0);
nodes.prior.value='Tide';nodes.apply.onclick();assert.equal(run('out.size'),1);assert.equal(run('model.base[1]'),224);
nodes.reset.onclick();nodes.rows.onclick({target:{closest:()=>({querySelector:()=>({textContent:'Flint'})})}});assert.equal(nodes.decision.textContent,'Test Flint');
console.log('PASS:',trials,'exact counts vs exhaustive search, duplicate flex cases, invalid imports, report and UI logic (mock document).');
const {sensitivity}=require('./engine');
nodes.demo.onclick();
const probe=sensitivity(p,run('out'),'Vale',2);
assert.equal(probe.rows[0].away,16);assert.equal(probe.rows[1].away,0);
assert.deepEqual(probe.hinges.map(h=>h.p),['Shale']);assert.match(nodes.stress.innerHTML,/Shale/);
assert.match(run('brief()'),/1\/18\/16/);
console.log('PASS: game-two counterfactual, unique hinge, preview and export.');

const {joint}=require('./engine');
function ten(rows,used=new Set(),i=0){
 if(i===rows.length)return 1;
 let n=0;
 for(let {p} of rows[i])if(!used.has(p)){used.add(p);n+=ten(rows,used,i+1);used.delete(p)}
 return n;
}
for(let t=0;t<350;t++){
 const rr=Array.from({length:10},(_,i)=>Array.from(new Set([i%((t%3)+8),Math.floor(rand()*13),Math.floor(rand()*13)])).map(k=>({p:String(k),g:3})));
 const j=joint([rr.slice(0,5),rr.slice(5)],new Set(),2);
 assert.equal(j.pairs,ten(rr));assert.equal(j.product,j.pairs+j.collision);assert.equal(!j.bottleneck,!!j.pairs);
 if(!j.pairs)assert(j.bottleneck.labels.length>j.bottleneck.picks.length);
}
let teams=Array.from({length:2},(_,i)=>Array.from({length:5},(_,j)=>[{p:j?'p'+i+j:'shared',g:2}]));
let clash=joint(teams,new Set(),1);assert.equal(clash.product,1);assert.equal(clash.pairs,0);assert.deepEqual(clash.bottleneck.picks,['shared']);
nodes.reset.onclick();assert.match(run('brief()'),/Legal pairs/);
console.log('350 randomized joint-lineup comparisons, one impossible pair and report passed.',joint(p,new Set(),2,'Tide'));
const {recordAudit}=require('./engine');
let auditTrials=0;
for(let t=0;t<120;t++){
 const team=Array.from({length:5},()=>Array.from({length:7},(_,j)=>({p:String(j),g:1+Math.floor(rand()*3)})).filter(()=>rand()<.55));
 const min=1+Math.floor(rand()*3),out=new Set([String(t%7)]);
 const a=recordAudit(team,out,min,'6'),excluded=new Set([...out,'6']);
 assert.equal(a.baseline,brute(team,excluded,min));
 for(const row of a.rows){
  const altered=team.map((r,j)=>['Top','Jungle','Mid','Bot','Support'][j]===row.role?r.filter(x=>x.p!==row.p):r);
  assert.equal(row.after,brute(altered,excluded,min));
  assert.equal(row.after+row.loss,a.baseline);auditTrials++;
 }
}
nodes.demo.onclick();
assert.match(nodes.stress.innerHTML,/Most consequential Away records/);
assert.match(run('brief()'),/Role observation:/);
console.log('PASS:',auditTrials,'role-specific leave-one-out checks against exhaustive enumeration.');
