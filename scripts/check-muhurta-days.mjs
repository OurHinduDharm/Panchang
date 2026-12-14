// Full integration sweep. Run outside latency-sensitive UI or the fast unit job.
import assert from "node:assert/strict";
import {createMuhurtaEngine} from "../muhurta-engine/index.mjs";
import {readFile} from "node:fs/promises";
import {loadDE440s} from "../muhurta-engine/de440s.mjs";
import {options as base} from "../tests/muhurta-engine-helpers.mjs";
const options=process.argv[2]?{...base,kernel:await loadDE440s(await readFile(process.argv[2]))}:base;
const engine=createMuhurtaEngine(options);
let days=0,rows=0,barred=0,relieved=0,unknown=0;
const periods=[],dates=[];
for(let t=Date.UTC(2026,0,1);t<Date.UTC(2041,0,1);t+=86400000){
  const date=new Date(t).toISOString().slice(0,10);
  const r=engine.day(date,{activity:"buy",birth:{rashi:1,nakshatra:1},require:["tara","chandra"]});
  days++;
  assert.equal(r.start,r.rows[0].start,date);
  assert.equal(r.end,r.rows.at(-1).end,date);
  const sets=[...r.windows,...r.unresolved,...r.prohibited].sort((a,b)=>a.start-b.start);
  assert.ok(sets[0].start===r.start&&sets.at(-1).end===r.end&&sets.every((p,i)=>p.start<p.end&&(!i||p.start===sets[i-1].end)),date);
  for(const row of r.rows){
    rows++;
    if(row.guruPhase==="unknown"||row.shukraPhase==="unknown"){unknown++;dates.push(date)}
    if(row.decision.bhadra.state==="avoid")barred++;
    if(row.decision.bhadra.state==="relief")relieved++;
    const last=engine.at(row.end-1,{detail:false});
    assert.equal(last.lagna.rashi,row.lagna.rashi,date);
    assert.deepEqual(last.limbs,row.limbs,date);
    assert.deepEqual(last.grahas,row.grahas,date);
  }
  for(const [key,list] of Object.entries(r.parts)){
    let prev=list[0].index;
    for(const p of list.slice(1)){
      if(prev!==p.index)periods.push([key,p.start,prev,p.index]);
      prev=p.index;
    }
  }
  if(date.endsWith("-12-31"))console.error(date,days,rows);
}
assert.equal(days,5479);
console.log(JSON.stringify({model:options.kernel?.id??'Astronomy Engine',days,rows,barred,relieved,unknown,dates:[...new Set(dates)],periods}));
