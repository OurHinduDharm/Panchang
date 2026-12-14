import test from "node:test";
import assert from "node:assert/strict";
import {evaluateAgricultureSource as e,phaniChakra,halaChakra} from "../agriculture-source-profiles.mjs";
test("source differences and silence kept distinct",()=>{
 const a={nakshatra:15,weekday:1,tithi:1,lagna:2};
 assert.equal(e("agniSeed",a).status,"incomplete");
 assert.equal(e("agniHindiSeed",a).status,"not-specified");
 assert.equal(e("agniHindiSeed",{...a,nakshatra:17}).status,"incomplete");
 assert.equal(e("agniSeed",{...a,nakshatra:17}).status,"not-specified");
 assert.equal(e("mcSeed",{...a,nakshatra:3,weekday:6}).status,"incomplete");
 assert.equal(e("kpSeed",{...a,nakshatra:3,weekday:6}).status,"prohibited");
 assert.equal(e("kpPlough",{...a,nakshatra:3,weekday:3}).status,"prescribed");
 assert.equal(e("kpPlough",{...a,nakshatra:3,weekday:0}).status,"prohibited");
 assert.equal(e("kpPlough",{...a,nakshatra:3,tithi:14}).status,"not-specified");
 assert.equal(e("kpPlough",{...a,nakshatra:3,tithi:29}).status,"prohibited");
 assert.equal(e("kpPlough",{...a,nakshatra:3,lagna:null}).status,"incomplete");
});
test("all six transplantation and fourteen tree nakshatras",()=>{
 const t=[3,11,15,18,23,24],b=[0,3,4,7,11,12,13,15,16,18,20,21,25,26];
 for(let n=0;n<27;n++)for(let w=0;w<7;w++){
  assert.equal(e("mcTransplant",{nakshatra:n,weekday:w}).status,[2,6].includes(w)?"prohibited":t.includes(n)?"prescribed":"not-specified");
  assert.equal(e("bsTree",{nakshatra:n,weekday:w}).status,b.includes(n)?"prescribed":"not-specified");
 }
});
test("Phani every starting nakshatra, exact 12 favorable positions",()=>{
 for(let r=0;r<27;r++){
  const all=Array.from({length:27},(_,i)=>phaniChakra(r,(r+i)%27));
  assert.deepEqual(all.filter(x=>x.auspicious).map(x=>x.position),[9,10,11,13,14,15,17,18,19,21,22,23]);
 }
 assert.throws(()=>phaniChakra(27,0));
});
test("Hala Piyushadhara Ardra example including Abhijit",()=>{
 const f=moonIndex=>halaChakra({sunIndex:5,moonIndex,mode:"piyushadhara-28"});
 assert.equal(f(4).position,1);assert.equal(f(6).auspicious,false);assert.equal(f(7).position,4);assert.equal(f(14).position,11);assert.equal(f(15).position,12);assert.equal(f(21).auspicious,false);assert.equal(f(23).position,20);assert.equal(f(24).position,21);assert.equal(f(3).position,28);
 for(const [mode,n,count] of [["piyushadhara-28",28,16],["kashyapa-27",27,15]])for(let sunIndex=0;sunIndex<n;sunIndex++){
  const rows=Array.from({length:n},(_,moonIndex)=>halaChakra({sunIndex,moonIndex,mode}));
  assert.equal(rows.filter(r=>r.auspicious).length,count);
  assert.equal(new Set(rows.map(r=>r.position)).size,n);
 }
 assert.throws(()=>halaChakra({sunIndex:27,moonIndex:0,mode:"kashyapa-27"}));
});

test("MC 2.31 harvest: 19 stars, both paksha Rikta, Mars/Saturn, fixed lagna",()=>{
 const stars=[1,2,4,5,7,8,9,11,12,13,14,17,18,19,20,21,22,24,25];
 assert.equal(new Set(stars).size,19);
 for(let n=0;n<27;n++)for(let w=0;w<7;w++)for(let t=0;t<30;t++)for(let l=1;l<=12;l++){
  const a=e("mcHarvest",{nakshatra:n,weekday:w,tithi:t,lagna:l});
  const expected=[2,6].includes(w)||[4,9,14].includes(t%15+1)?"prohibited":stars.includes(n)&&[2,5,8,11].includes(l)?"prescribed":"not-specified";
  assert.equal(a.status,expected);
 }
 assert.equal(e("mcHarvest",{nakshatra:4,weekday:1,tithi:1}).status,"incomplete");
});
test("MC 2.33 storage: 17 stars, nine lagnas and four benefic weekdays; no invented tithi restriction",()=>{
 const excluded=[1,2,5,8,9,10,15,17,19,24];
 for(let n=0;n<27;n++)for(let w=0;w<7;w++)for(let l=1;l<=12;l++){
  const a=e("mcStorage",{nakshatra:n,weekday:w,lagna:l});
  const expected=excluded.includes(n)||[1,4,7].includes(l)?"prohibited":[1,3,4,5].includes(w)?"prescribed":"not-specified";
  assert.equal(a.status,expected);
 }
 assert.equal(e("mcStorage",{nakshatra:3,weekday:1,lagna:10}).status,"prescribed");
 assert.equal(e("mcStorage",{nakshatra:3,weekday:1,lagna:10,tithi:29}).status,"prescribed");
});


test("MC 2.32a threshing: nine stars, no transplanted weekday restriction",()=>{
 const stars=[3,9,10,11,16,17,18,21,26];
 for(let n=0;n<27;n++)for(let w=0;w<7;w++)assert.equal(e("mcThresh",{nakshatra:n,weekday:w}).status,stars.includes(n)?"prescribed":"not-specified");
 assert.equal(e("mcThresh",{nakshatra:3,weekday:6,tithi:29,lagna:1}).status,"prescribed");
 assert.equal(e("mcThresh",{nakshatra:4,weekday:1}).status,"not-specified");
});
