import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {createMuhurtaIntervalProvider} from "../muhurta-intervals.mjs";
const require=createRequire(import.meta.url);
require("@ishubhamx/panchangam-js");
const astronomy=require("astronomy-engine");
const {getAyanamsa}=require("@ishubhamx/panchangam-js/dist/ephemeris/ayanamsa.js");
const fixtures=JSON.parse(await readFile(new URL("../research/muhurta-swiss-moshier-transitions.json",import.meta.url),"utf8"));
const cities=[[29.5828,80.2182],[28.6139,77.209],[19.076,72.8777]];
test("independent Swiss Ephemeris Moshier/Lahiri spot check; 2026, 2033, 2040",()=>{
 const max={tithis:0,nakshatras:0,lagnas:0},counts={tithis:0,nakshatras:0,lagnas:0};
 for(const f of fixtures)for(const [i,[latitude,longitude]] of cities.entries()){
  const start=Date.parse(f.date+"T00:00:00Z"),end=start+86400000;
  const p=createMuhurtaIntervalProvider({astronomy,ayanamsa:getAyanamsa,latitude,longitude});
  const got=p({start,end,fields:["tithis","nakshatras","lagnas"]});
  for(const key of ["tithis","nakshatras","lagnas"]){
   const expected=key==="lagnas"?f.lagnas[i]:f[key];
   const actual=got[key].slice(1);
   assert.equal(actual.length,expected.length,key+" "+f.date+" "+i);
   for(let j=0;j<expected.length;j++){
    const [seconds,index]=expected[j],row=actual[j];
    assert.equal(row.index,key==="lagnas"?index+1:index,key+" "+f.date+" "+i);
    const err=Math.abs((row.start-start)/1000-seconds);
    max[key]=Math.max(max[key],err);counts[key]++;
   }
  }
 }
 console.log("Independent model spot-check max seconds:",JSON.stringify(max),"counts:",JSON.stringify(counts));
 // Preliminary tolerance, not a claim of production-grade precision.
 // No tuning against fixture values. Wider discrepancy requires investigation.
 for(const key of Object.keys(max))assert.ok(max[key]<=120,key+" max "+max[key]+" seconds exceeds research tolerance");
});
