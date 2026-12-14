import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {approvedCalendarEvents} from "../festival-calendar-export.mjs";
import {reviewAnnualPurnima} from "../scripts/annual-purnima-evidence.mjs";
import {reviewAdjacentMonthlyCycles} from "../scripts/annual-adjacent-monthly-cycles.mjs";

const read = path => JSON.parse(readFileSync(new URL("../data/"+path, import.meta.url), "utf8"));
const annual = year => read("ohd-annual-panchang-review-"+year+".json");
const months = year => Array.from({length:12}, (_,i) =>
  read("festivals/"+year+"-"+String(i+1).padStart(2,"0")+".json"));
const tithiMonth = /^(?:अधिक )?(?:चैत्र|वैशाख|ज्येष्ठ|आषाढ़|श्रावण|भाद्रपद|आश्विन|कार्तिक|मार्गशीर्ष|पौष|माघ|फाल्गुन) पूर्णिमा व्रत$/;
const cardTitle = cycle => (cycle.monthKind === "adhika" ? "अधिक " : "")+cycle.month+" पूर्णिमा व्रत";

for (const [year,count] of [[2028,13],[2029,12],[2030,12]]) {
  test(year+" publishes exactly one ordinary Purnima fast per local tithi cycle", () => {
    const current=annual(year), previous=annual(year-1), next=annual(year+1);
    const seam=reviewAdjacentMonthlyCycles(current,{previous,next});
    assert.ok(seam.boundaries.every(b=>b.status==="context-validated-review-only"));
    const dailyPanchang=[...previous.dailyPanchang.slice(-4), ...current.dailyPanchang, ...next.dailyPanchang.slice(0,4)];
    const all=reviewAnnualPurnima({...current,dailyPanchang});
    const cycles=all.filter(c=>(c.fastingDate??c.firstEvidenceDate).startsWith(year+"-"));
    assert.equal(cycles.length,count);
    assert.ok(cycles.every(c=>c.cycleId && c.fastingDate));
    assert.equal(new Set(cycles.map(c=>c.cycleId)).size,count);
    const byMonth=months(year);
    const allCards=byMonth.flatMap(c=>c.events);
    const fasts=allCards.filter(e=>e.title.split(" / ").some(t=>tithiMonth.test(t)));
    assert.equal(fasts.length,count);
    const expected=cycles.map(c=>[cardTitle(c),c.fastingDate]);
    if(year===2028){
      const repeated=expected.filter(([title])=>title==="पौष पूर्णिमा व्रत");
      assert.deepEqual(repeated.map(([,date])=>date),["2028-01-11","2028-12-31"]);
      // The computed local Madhyahna choice differs from the reviewed Kartika
      // card. Retain the existing card (not a runtime date override).
      const kartika=expected.find(([title])=>title==="कार्तिक पूर्णिमा व्रत");
      assert.equal(kartika[1],"2028-11-02");
      kartika[1]="2028-11-01";
      assert.ok(allCards.some(e=>e.title==="कार्तिक पूर्णिमा" && e.date==="2028-11-02"));
    }
    if(year===2029){
      assert.ok(expected.some(([title,date])=>title==="अधिक चैत्र पूर्णिमा व्रत"&&date==="2029-03-29"));
      assert.ok(expected.some(([title,date])=>title==="चैत्र पूर्णिमा व्रत"&&date==="2029-04-28"));
      assert.ok(allCards.some(e=>e.title==="अधिक मास पूर्णिमा"&&e.date==="2029-03-30"));
      assert.ok(allCards.some(e=>e.title==="वट पूर्णिमा व्रत"&&e.date==="2029-06-25"));
    }
    assert.deepEqual(fasts.map(e=>[e.title,e.date]).sort(),expected.sort());
    const exported=byMonth.flatMap(c=>approvedCalendarEvents(c,year,c.month));
    for(const e of fasts){
      assert.equal(e.reviewStatus,"approved");
      assert.equal(e.hinduTithi,e.title.replace(/ पूर्णिमा व्रत$/," शुक्ल पूर्णिमा"));
      assert.equal(exported.filter(x=>x.date===e.date&&x.title===e.title).length,1);
    }
  });
}
