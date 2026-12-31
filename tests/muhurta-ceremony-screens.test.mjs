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
test("MC 5.37 accepts four Chara lagnas and five benefic-lord non-Chara lagnas",()=>{
 assert.equal(ceremonyScreen("namakarana",{tithi:1,weekday:1,nakshatra:21}).failed.length,0);
 const base={tithi:1,weekday:1,nakshatra:0,ayana:"U",lagna:2};
 const complete=ceremonyScreen("akshararambha",base);
 assert.deepEqual(complete.failed,[]);
 assert.deepEqual(complete.missing,[]);
 assert.ok(complete.pending.includes("fifth-year"));
 assert.equal(complete.status,"incomplete");
 for(let lagna=1;lagna<=12;lagna++){
  const failed=ceremonyScreen("akshararambha",{...base,lagna}).failed.includes("lagna");
  assert.equal(failed,![1,2,3,4,6,7,9,10,12].includes(lagna),`lagna ${lagna}`);
 }
});

test("akshararambha tithis are exact and apply in both pakshas",()=>{
 const allowed=[2,3,5,6,10,11,12];
 for(let tithi=0;tithi<30;tithi++){
  const phase=tithi%15+1;
  const failed=ceremonyScreen("akshararambha",{weekday:1,nakshatra:0,lagna:2,ayana:"U",tithi}).failed.includes("tithi");
  assert.equal(failed,!allowed.includes(phase),`tithi index ${tithi}, phase ${phase}`);
 }
});

test("akshararambha weekday, nakshatra and ayana sets are exhaustive",()=>{
 const base={tithi:1,lagna:2,ayana:"U"};
 const allowedWeekdays=[1,3,4,5],allowedStars=[0,5,6,7,12,13,14,16,21,26];
 for(let weekday=0;weekday<=6;weekday++){
  const failed=ceremonyScreen("akshararambha",{...base,weekday,nakshatra:0}).failed.includes("weekday");
  assert.equal(failed,!allowedWeekdays.includes(weekday),`weekday ${weekday}`);
 }
 for(let nakshatra=0;nakshatra<=26;nakshatra++){
  const failed=ceremonyScreen("akshararambha",{...base,weekday:1,nakshatra}).failed.includes("nakshatra");
  assert.equal(failed,!allowedStars.includes(nakshatra),`nakshatra ${nakshatra}`);
 }
 assert.equal(ceremonyScreen("akshararambha",{...base,weekday:1,nakshatra:0,ayana:"U"}).failed.includes("ayana"),false);
 assert.equal(ceremonyScreen("akshararambha",{...base,weekday:1,nakshatra:0,ayana:"D"}).failed.includes("ayana"),true);
});
test("annaprashana tithi exclusions follow rikta, nanda, ashtami and amavasya without adding Dwadashi",()=>{
 const a={weekday:1,nakshatra:3,lagna:2};
 const prohibitedPhases=[1,4,6,8,9,11,12,14];
 for(let tithi=0;tithi<30;tithi++){
  const phase=tithi%15+1;
  const expected=prohibitedPhases.includes(phase)||(tithi===29);
  assert.equal(ceremonyScreen("annaprashana",{...a,tithi}).failed.includes("tithi"),expected,"tithi index "+tithi);
 }
 // Purnima is not Darsha; Piyushadhara p.178 explicitly excludes Dwadashi in both pakshas.
 assert.equal(ceremonyScreen("annaprashana",{...a,tithi:14}).failed.includes("tithi"),false);
 assert.equal(ceremonyScreen("annaprashana",{...a,tithi:11}).failed.includes("tithi"),true);
 assert.equal(ceremonyScreen("annaprashana",{...a,tithi:26}).failed.includes("tithi"),true);
});
test("Griha Pravesha types are not accepted by the generic ceremony screen",()=>{
 assert.throws(()=>ceremonyScreen("grihapraveshaNew",{}));
 assert.throws(()=>ceremonyScreen("grihapraveshaRestored",{}));
 assert.ok(ceremonyScreen("devapratishtha",{tithi:1,weekday:2,ayana:"U"}).failed.includes("weekday"));
});
