import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {reviewAnnualShraddha} from "../scripts/annual-shraddha-evidence.mjs";
import {approvedCalendarEvents} from "../festival-calendar-export.mjs";
const read = path => JSON.parse(readFileSync(new URL("../data/"+path, import.meta.url), "utf8"));
const names = "प्रतिपदा द्वितीया तृतीया चतुर्थी पंचमी षष्ठी सप्तमी अष्टमी नवमी दशमी एकादशी द्वादशी त्रयोदशी".split(" ");
const findCards = (events, title) => events.filter(e => e.title.split(/\s+\/\s+/).includes(title));
for (const year of [2028,2029,2030]) {
  test(year+" publishes one ordinary Mahalaya identity for each confirmed tithi", () => {
    const annual = read("ohd-annual-panchang-review-"+year+".json");
    const review = reviewAnnualShraddha(annual);
    assert.equal(review.bharani.pakshaIntegrity.completeChains, 1);
    const dates = Array.from({length:12}, (_, i) =>
      read("festivals/"+year+"-"+String(i+1).padStart(2,"0")+".json"));
    const events = dates.flatMap(c => c.events);
    const ics = dates.flatMap(c => approvedCalendarEvents(c, year, c.month));
    const chain = review.tithis.filter(row => row.mahalayaPakshaMember && row.index>=15 && row.index<=27);
    assert.equal(chain.length, names.length);
    for (const row of chain) {
      const name = names[row.index-15], title = name+" श्राद्ध";
      let expected = row.selectedDate;
      // This exact near-tie was independently measured and confirmed in the
      // dated Pithoragarh Panchang. It is a reviewed catalogue outcome, not a
      // fallback for the automatic rule or a choice based on sunrise.
      if (year===2029 && row.index===22) {
        assert.equal(expected, null);
        assert.equal(row.reason, "equal-or-minute-near-tie-needs-duration-and-source-review");
        const [earlier,later] = row.aparahna;
        assert.deepEqual(row.aparahna.map(x => x.date), ["2029-09-30","2029-10-01"]);
        assert.ok(!earlier.full && !later.full && later.durationMs>0);
        const delta = earlier.durationMs-later.durationMs;
        assert.ok(delta>0 && delta<60000);
        expected = "2029-09-30";
      }
      assert.ok(expected, title);
      const [card] = findCards(events, title);
      assert.deepEqual(findCards(events, title).map(e => e.date), [expected], title);
      assert.equal(card.reviewStatus, "approved");
      if (card.title===title) {
        const label = year===2030 && row.index===22 ?
          "आश्विन कृष्ण सप्तमी (अष्टमी व्याप्ति)" : "आश्विन कृष्ण "+name;
        assert.equal(card.hinduTithi, label);
        assert.ok(card.description.trim().length);
        // These ordinary rites do not expand the compact major-event ICS.
        assert.ok(!ics.some(e => e.title===title), title);
      }
    }
  });
}

test("reviewed monthly Purnima Shraddha and allied Bharani remain separate identities", async()=>{
  const {selectPurnimaShraddhaAparahna}=await import("../scripts/annual-shraddha-evidence.mjs");
  for (const [year,date] of [[2027,"09-15"],[2028,"09-03"],[2029,"09-22"],[2030,"09-11"],[2031,"09-30"]]){
    const review=reviewAnnualShraddha(read("ohd-annual-panchang-review-"+year+".json"));
    const row=selectPurnimaShraddhaAparahna(review);
    assert.equal(row?.ritualCandidateDate,year+"-"+date);
    if(year<=2030){
      const month=read(`festivals/${year}-09.json`);
      assert.deepEqual(findCards(month.events,"पूर्णिमा श्राद्ध").map(e=>e.date),[year+"-"+date]);
      if(year===2029){
        assert.deepEqual(findCards(month.events,"महा भरणी श्राद्ध").map(e=>e.date),[review.bharani.selectedDate]);
        assert.equal(review.bharani.selectedDate,"2029-09-26");
      }
    }
    if(year===2031){
      assert.ok(review.tithis.some(c=>c.index===14&&c.monthKind==="adhika"));
      const clone=()=>structuredClone(review);
      const withoutChain=clone(); withoutChain.bharani.completeRegularPaksha=false;
      assert.equal(selectPurnimaShraddhaAparahna(withoutChain),null);
      const detached=clone(); detached.tithis.find(c=>c.mahalayaPakshaMember&&c.index===15).windows[0].start="2031-10-01T01:40:00.000Z";
      assert.equal(selectPurnimaShraddhaAparahna(detached),null);
      const both=clone();
      const full=both.tithis.find(c=>c.index===14&&c.monthKind==="regular").aparahna;
      full.forEach(x=>Object.assign(x,{durationMs:120*60000,full:true}));
      assert.equal(selectPurnimaShraddhaAparahna(both),null);
      const partial=clone();
      const windows=partial.tithis.find(c=>c.index===14&&c.monthKind==="regular").aparahna;
      windows.forEach(x=>Object.assign(x,{durationMs:300000,full:false}));
      assert.equal(selectPurnimaShraddhaAparahna(partial),null);
    }
  }
});
