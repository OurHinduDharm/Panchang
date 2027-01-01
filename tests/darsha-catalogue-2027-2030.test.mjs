import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {approvedCalendarEvents} from "../festival-calendar-export.mjs";
import {calculateDirectMonthlyVrataBatch} from "../scripts/calculate-direct-monthly-vrata-batch.mjs";

const read=path=>JSON.parse(readFileSync(new URL("../data/"+path, import.meta.url),"utf8"));
const annual=year=>read("ohd-annual-panchang-review-"+year+".json");
const months=year=>Array.from({length:12},(_,i)=>read("festivals/"+year+"-"+String(i+1).padStart(2,"0")+".json"));
const isDarsha=e=>e.title.split(" / ").some(title=>title==="दर्श अमावस्या"||title==="अधिक दर्श अमावस्या");
const catalogue=read("festival-content-master.json");

for(const [year,count] of [[2027,13],[2028,12],[2029,12],[2030,13]]){
 test(year+" catalogue has one Darsha identity per full local new-moon cycle",()=>{
  const review=calculateDirectMonthlyVrataBatch({annual:annual(year),previous:annual(year-1),next:annual(year+1),catalogue,includeDarsha:true});
  const rows=review.automatic.records.filter(r=>r.ruleId==="darsha-amavasya-aparahna");
  assert.equal(rows.length,count);
  assert.ok(rows.every(r=>r.date));
  const byMonth=months(year), events=byMonth.flatMap(m=>m.events), cards=events.filter(isDarsha);
  assert.equal(cards.length,count);
  const cal=byMonth.flatMap(c=>approvedCalendarEvents(c,year,c.month));
  const witnessed=new Set();
  for(const row of rows){
   const evidence=JSON.parse(row.calculationEvidence);
   const owners=cards.filter(e=>evidence.windows.some(w=>w.date===e.date));
   assert.equal(owners.length,1,row.date);
   const [card]=owners;
   witnessed.add(card);
   assert.equal(card.reviewStatus,"approved");
   // The already approved Jyeshtha label stays with its source. The local
   // majority-Aparahna candidate is not silently added as a second card.
   const retained=year===2028&&row.date==="2028-05-23";
   assert.equal(card.date,retained?"2028-05-24":row.date);
   assert.equal(cal.filter(e=>e.date===card.date&&e.title===card.title).length,1);
  }
  assert.equal(witnessed.size,count);
  if(year===2027) {
   assert.ok(events.some(e=>e.date==="2027-11-28"&&e.title==="मार्गशीर्ष अमावस्या"));
   assert.ok(cards.some(e=>e.date==="2027-11-27"&&e.title==="दर्श अमावस्या"));
  }
  if(year===2028) assert.ok(cards.some(e=>e.date==="2028-02-25"&&e.title==="दर्श अमावस्या"));
  if(year===2029) assert.ok(cards.some(e=>e.date==="2029-04-13"&&e.title==="अधिक दर्श अमावस्या"&&e.hinduTithi==="अधिक चैत्र कृष्ण अमावस्या"));
  if(year===2030) {
   assert.ok(cards.some(e=>e.date==="2030-05-31"&&e.title.includes("ज्येष्ठ अमावस्या")));
   assert.ok(events.some(e=>e.date==="2030-06-01"&&e.title==="शनि जयंती / वट सावित्री व्रत / ज्येष्ठ अमावस्या"));
  }
 });
}
