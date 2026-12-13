import test from "node:test";
import assert from "node:assert/strict";
import {ceremonyScreen,khataCorner,ceremonyScreenIds} from "../muhurta-ceremony-screens.mjs";
test("explicit three different solar cycles, opposite corner",()=>{
 const expected={house:[5,8,11,2],temple:[12,3,6,9],reservoir:[10,1,4,7]},corners=["NE","NW","SW","SE"];
 for(const [activity,starts] of Object.entries(expected))for(let i=0;i<4;i++)for(let j=0;j<3;j++){
  const r=khataCorner({activity,sunRashi:(starts[i]+j-1)%12+1});
  assert.equal(r.rahuMukha,corners[i]);assert.equal(r.khataCorner,corners[(i+2)%4]);
 }
 assert.throws(()=>khataCorner({activity:"house",sunRashi:0}));
});
test("no partial screen can certify a muhurta, missing inputs visible",()=>{
 for(const id of ceremonyScreenIds){
  const r=ceremonyScreen(id,{});assert.equal(r.status,"incomplete");assert.ok(r.pending.length);assert.ok(r.missing.length);
 }
 assert.throws(()=>ceremonyScreen("unknown",{}));
});
test("commentary includes Chara in naming and five signs in alphabet rite",()=>{
 assert.equal(ceremonyScreen("namakarana",{tithi:1,weekday:1,nakshatra:21}).failed.length,0);
 const base={tithi:1,weekday:1,nakshatra:0,ayana:"U"};
 for(let lagna=1;lagna<=12;lagna++)assert.equal(ceremonyScreen("akshararambha",{...base,lagna}).failed.includes("lagna"),![2,3,6,9,12].includes(lagna));
});
test("annaprashana excludes both paksha rikta, not full moon on this specific rule",()=>{
 const a={weekday:1,nakshatra:3,lagna:2};
 for(const tithi of [3,8,13,18,23,28,29])assert.ok(ceremonyScreen("annaprashana",{...a,tithi}).failed.includes("tithi"));
 assert.equal(ceremonyScreen("annaprashana",{...a,tithi:14}).failed.includes("tithi"),false);
});
test("restored entry separate from first entry; deity alternative not guessed",()=>{
 const a={month:"kartika",ayana:"D",tithi:1,weekday:1,lagna:2};
 assert.deepEqual(ceremonyScreen("grihapraveshaNew",a).failed,["ayana","month"]);
 assert.equal(ceremonyScreen("grihapraveshaRestored",a).failed.length,0);
 assert.ok(ceremonyScreen("devapratishtha",{tithi:1,weekday:2,ayana:"U"}).failed.includes("weekday"));
});
