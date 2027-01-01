import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createMuhurtaEngine,loadDE440s} from "../muhurta-engine/index.mjs";
import {options} from "./muhurta-engine-helpers.mjs";

// Explicit representative test elevations, not a place database.
const sites=[
  ["Pithoragarh",29.5828,80.2182,1650],["Ramnagar",29.5,79+8/60,345],
  ["Almora",29+37/60,79+40/60,1571],["Dehradun",30.3165,78.0322,640],
  ["New Delhi",28.6139,77.209,216],["Varanasi",25.3176,82.9739,80],["Mumbai",19.076,72.8777,14]
];
const kernel=process.argv[2]?await loadDE440s(await readFile(process.argv[2])):null;
let count=0,partitions=0;
const all=new Map();
for(const [name,latitude,longitude,elevation] of sites){
  const observer={name,latitude,longitude,elevation,elevationStatus:"estimated"};
  const engine=createMuhurtaEngine({...options,observer,kernel,nodeModel:"True"});
  for(let year=2026;year<=2040;year++){
    const date=year+"-10-12";
    const r=engine.day(date,{activity:"travel",sameDayEntry:false,direction:"W",birth:{rashi:1,nakshatra:1}});
    const fixed=engine.at(Date.UTC(year,9,12,10));
    const ref=all.get(year);
    if(ref){
      assert.deepEqual(ref.grahas,fixed.positions.map(p=>p.longitude));
      assert.notEqual(ref.sunrise,r.sunrise);
      assert.notEqual(ref.lagna,fixed.lagna.longitude);
    }else all.set(year,{grahas:fixed.positions.map(p=>p.longitude),sunrise:r.sunrise,lagna:fixed.lagna.longitude});
    for(const row of r.rows){
      assert.ok(row.guruPhase!=="unknown"&&row.shukraPhase!=="unknown",name+" "+date);
      const end=engine.at(row.end-1,{detail:false});
      assert.deepEqual(end.grahas,row.grahas);
      assert.deepEqual(end.limbs,row.limbs);
      partitions++;
    }
    count++;
  }
  console.log(name,count,partitions);
}
assert.equal(count,105);
