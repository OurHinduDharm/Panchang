import test from "node:test";
import assert from "node:assert/strict";
import {ceremonyScreen,khataCorner,ceremonyScreenIds,shilanyasaScreen,shilanyasaScreenIds} from "../muhurta-ceremony-screens.mjs";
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
test("annaprashana excludes both paksha rikta, not full moon on this specific rule",()=>{
 const a={weekday:1,nakshatra:3,lagna:2};
 for(const tithi of [3,8,13,18,23,28,29])assert.ok(ceremonyScreen("annaprashana",{...a,tithi}).failed.includes("tithi"));
 assert.equal(ceremonyScreen("annaprashana",{...a,tithi:14}).failed.includes("tithi"),false);
});
test("Griha Pravesha types are not accepted by the generic ceremony screen",()=>{
 assert.throws(()=>ceremonyScreen("grihapraveshaNew",{}));
 assert.throws(()=>ceremonyScreen("grihapraveshaRestored",{}));
 assert.ok(ceremonyScreen("devapratishtha",{tithi:1,weekday:2,ayana:"U"}).failed.includes("weekday"));
});

test("first stone source screens remain outside the generic ceremony engine",()=>{
 for(const id of shilanyasaScreenIds){
  assert.ok(!ceremonyScreenIds.includes(id));
  assert.throws(()=>ceremonyScreen(id,{}));
  const r=shilanyasaScreen(id,{});
  assert.equal(r.status,"incomplete");
  assert.ok(r.pending.length);
  assert.ok(r.missing.includes("nakshatra"));
 }
 for(const id of ["khata","bhumi-puja","stambha","grihapraveshaNew","unknown"])
  assert.throws(()=>shilanyasaScreen(id,{}));
});
test("Samarangana 35.1–4 checks nine stars, waxing paksha, four fixed signs exhaustively",()=>{
 const stars=[0,3,7,11,12,20,21,25,26],fixed=[2,5,8,11];
 let passes=0;
 for(let nakshatra=0;nakshatra<27;nakshatra++)for(let tithi=0;tithi<30;tithi++)for(let lagna=1;lagna<=12;lagna++){
  const r=shilanyasaScreen("samarangana",{nakshatra,tithi,lagna});
  assert.equal(r.failed.includes("nakshatra"),!stars.includes(nakshatra));
  assert.equal(r.failed.includes("paksha"),tithi>=15);
  assert.equal(r.failed.includes("lagna"),!fixed.includes(lagna));
  assert.deepEqual(r.missing,[]);
  assert.ok(r.pending.includes("sthira-graha-weekday"));
  assert.ok(r.pending.includes("benefic-friend-aspects"));
  assert.equal(r.status,r.failed.length?"base-conditions-not-met":"incomplete");
  if(!r.failed.length)passes++;
 }
 assert.equal(passes,9*15*4);
 assert.deepEqual(shilanyasaScreen("samarangana",{}).missing,["nakshatra","paksha","lagna"]);
});
test("Vyavaharasara witnesses keep Mrigashira reading unresolved or supported as appropriate",()=>{
 const stars=[0,3,7,11,12,20,21,25,26];
 for(let nakshatra=0;nakshatra<27;nakshatra++)for(let tithi=0;tithi<30;tithi++)for(let lagna=1;lagna<=12;lagna++){
  const input={nakshatra,tithi,lagna};
  const ns=shilanyasaScreen("vyavaharasara-nirnayasindhu",input);
  const jn=shilanyasaScreen("vyavaharasara-jyotirnibandha",input);
  const supported=stars.includes(nakshatra)||nakshatra===4;
  assert.equal(ns.status,supported?"incomplete":"base-conditions-not-met");
  assert.equal(jn.status,supported?"incomplete":"base-conditions-not-met");
  assert.deepEqual(ns.missing,nakshatra===4?["mrigashira-reading-variant"]:[]);
  assert.deepEqual(jn.missing,[]);
  assert.deepEqual(ns.failed,supported?[]:["nakshatra"]);
  assert.deepEqual(jn.failed,supported?[]:["nakshatra"]);
  assert.ok(ns.pending.length&&jn.pending.length);
 }
});
test("first stone invalid numeric indices are rejected without silently normalizing",()=>{
 for(const id of shilanyasaScreenIds)for(const input of [{nakshatra:-1},{nakshatra:27},{nakshatra:4.5},{nakshatra:"4"},{tithi:30},{tithi:-1},{lagna:0},{lagna:13}])
  assert.throws(()=>shilanyasaScreen(id,input),RangeError);
});
