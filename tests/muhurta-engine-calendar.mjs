import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {createLunarMonth,createMahapataCalendar} from "../muhurta-engine/calendar.mjs";
import {createSky,DAY} from "../muhurta-engine/astronomy.mjs";
import {loadDE440s} from "../muhurta-engine/de440s.mjs";
import {mahapataPublicRecords as reference} from "../data/special-punya-kaal/mahapata-2026-2030.mjs";
import {options} from "./muhurta-engine-helpers.mjs";
const kernel=process.argv[2]?await loadDE440s(await readFile(process.argv[2])):null;
const sky=createSky({...options,kernel});
const month=createLunarMonth(sky,options),scan=createMahapataCalendar(sky);
const events=[];
let days=0;
const intercalary=new Set();
for(let y=2026;y<=2040;y++){
  for(let m=0;m<12;m++){
    const t=Date.UTC(y,m,1),end=Date.UTC(y,m+1,1);
    const list=scan(new Date(t).toISOString(),t,end);
    events.push(...list.filter(p=>p.middle>=t&&p.middle<end));
  }
  for(let t=Date.UTC(y,0,1);t<Date.UTC(y+1,0,1);t+=DAY){
    const info=month(t);
    assert.ok(info.month&&info.start<=t&&info.end>t);
    if(info.kind==="adhika")intercalary.add(info.start);
    days++;
  }
}
assert.equal(days,5479);
assert.equal(events.length,350);
assert.ok(events.every((e,i)=>e.start<e.middle&&e.middle<e.end&&(!i||events[i-1].end<e.start)));
const comparable=events.filter(r=>r.middle<Date.UTC(2031,0,1));
assert.equal(comparable.length,reference.length);
let maximum=0;
for(const [i,r] of reference.entries()){
  const e=comparable[i];
  assert.equal(r.type,e.type.toLowerCase()+"-mahapat");
  for(const key of ["start","middle","end"])maximum=Math.max(maximum,Math.abs(Date.parse(r[key])-e[key]));
}
assert.ok(maximum<60000);
console.log({days,adhikaLunations:intercalary.size,events:events.length,reviewedComparisons:comparable.length,maximumMs:maximum});
