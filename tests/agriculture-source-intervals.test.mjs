import test from "node:test";
import assert from "node:assert/strict";
import {agricultureSourceFields} from "../agriculture-source-profiles.mjs";
import {agricultureSourceDay} from "../agriculture-source-intervals.mjs";
const day=(id,date="2027-06-21",n=3,other={})=>{
 const sunrise=Date.parse(date+"T06:00:00+05:30"),sunset=sunrise+12*3600000,mid=sunrise+6*3600000;
 return agricultureSourceDay({id,date,sunrise,sunset,intervals:{nakshatras:[{start:sunrise,end:mid,index:n},{start:mid,end:sunset,index:(n+1)%27}],...other}});
};
test("six-star transplant and fourteen-star tree profiles use only nakshatra",()=>{
 for(const id of ["mcTransplant","bsTree"])assert.deepEqual(agricultureSourceFields(id),["nakshatras"]);
 assert.deepEqual(agricultureSourceFields("kpPlough"),["nakshatras","tithis","lagnas"]);
 const r=day("mcTransplant");
 assert.equal(r.windows.length,1);assert.equal(r.notSpecified.length,1);
 assert.equal(r.windows[0].end,r.notSpecified[0].start);
 const t=day("bsTree");assert.equal(t.windows.length,2);
 const tue=day("mcTransplant","2027-06-22");assert.equal(tue.windows.length,0);assert.equal(tue.prohibited.length,2);
 const treeTue=day("bsTree","2027-06-22");assert.equal(treeTue.windows.length,2);assert.equal(treeTue.prohibited.length,0);
});
test("pending source conditions never become prescribed windows",()=>{
 const r=day("agniSeed");assert.equal(r.windows.length,0);assert.equal(r.incomplete.length,1);assert.ok(r.incomplete[0].pending.includes("personal-tara-chandra"));
 assert.equal(day("kpPlough").status,"unavailable");
});
test("four condition intersection and coverage, unknown stays unavailable",()=>{
 const date="2027-06-21",sunrise=Date.parse(date+"T06:00:00+05:30"),sunset=sunrise+12*3600000,mid=sunrise+3*3600000;
 const tithis=[{start:sunrise,end:sunset,index:1}],lagnas=[{start:sunrise,end:mid,index:1},{start:mid,end:sunset,index:2}];
 const r=day("kpPlough",date,3,{tithis,lagnas});
 assert.equal(r.prohibited[0].end,mid);assert.equal(r.windows[0].start,mid);assert.equal(r.windows.at(-1).end,sunset);
 const gap=[{start:sunrise,end:mid,index:1},{start:mid+1,end:sunset,index:2}];
 assert.equal(day("kpPlough",date,3,{tithis,lagnas:gap}).status,"unavailable");
});

test("Krishi Parashara 132 is exposed as a separate nakshatra-only mature-grain rule",()=>{
 assert.deepEqual(agricultureSourceFields("kpHarvest"),["nakshatras"]);
 const r=day("kpHarvest","2027-06-22",5);
 assert.equal(r.windows.length,1);
 assert.equal(r.notSpecified.length,1);
 assert.equal(r.prohibited.length,0);
 assert.equal(r.windows[0].start,r.sunrise);
 assert.equal(r.windows[0].nakshatra,5);
 assert.equal(r.notSpecified[0].nakshatra,6);
});
test("harvest and storage request different interval families and keep explicit exclusions",()=>{
 assert.deepEqual(agricultureSourceFields("mcHarvest"),["nakshatras","tithis","lagnas"]);
 assert.deepEqual(agricultureSourceFields("mcStorage"),["nakshatras","lagnas"]);
 const date="2027-06-21",start=Date.parse(date+"T06:00:00+05:30"),end=start+12*3600000,mid=start+6*3600000;
 const lagna=[{start,end:mid,index:1},{start:mid,end,index:2}];
 const h=agricultureSourceDay({id:"mcHarvest",date,sunrise:start,sunset:end,intervals:{nakshatras:[{start,end,index:4}],tithis:[{start,end,index:1}],lagnas:lagna}});
 assert.equal(h.notSpecified.length,1);assert.equal(h.windows.length,1);assert.equal(h.windows[0].start,mid);
 const st=agricultureSourceDay({id:"mcStorage",date,sunrise:start,sunset:end,intervals:{nakshatras:[{start,end,index:3}],lagnas:lagna}});
 assert.equal(st.prohibited.length,1);assert.equal(st.windows.length,1);assert.equal(st.windows[0].start,mid);
});
