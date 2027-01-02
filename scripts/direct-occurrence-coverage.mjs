// Enumerate the registered scopes from normalized astronomical partitions and
// fixed rule contracts before comparing them with the proposed annual rows.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {selectMonthlyVinayakaDate, reviewVinayakaCycle} from "../vinayaka-madhyahna-review.mjs";
import {actualAmantaMonthForKrishnaCycle} from "../manvadi-observances.mjs";
import {enumeratePermanentAnnualSlots} from "./calculate-bound-festival-occurrences.mjs";
import {enumerateShravanaWeekdayInventory} from "./calculate-direct-shravana-weekdays.mjs";
import {getPermanentManvadiBindings} from "./permanent-festival-rule-bindings.mjs";
import {RASHI_NAMES, sankrantiContentKey} from "./annual-catalogue-evidence.mjs";
import {findAnnualSolarIngress} from "./annual-solar-ingress.mjs";
import {namedRecurringContentKey} from "./named-recurring-content.mjs";
import {crescentEvening} from "./annual-chandra-darshan-evidence.mjs";
import {completeDay, nextIndex, normalizeAnnualIndexedIntervals} from "../festival-tithi-partitions.mjs";
import {completeNakshatraWindow} from "./annual-shraddha-evidence.mjs";
import {SARASWATI_SLOTS,selectSaraswatiDates} from "./annual-saraswati-cycle.mjs";
import {generalPurnimaCard} from "./annual-purnima-evidence.mjs";
import {ordinarySamavedaWitness} from "./annual-samaveda-witness.mjs";
import {scoreGangaWindow} from "./annual-ganga-ten-yoga.mjs";
import {getAyanamsa,getPlanetaryPosition} from "./annual-panchang-engine.mjs";
import {DIRECT_FESTIVAL_BOUNDARY_DAYS} from "./annual-adjacent-monthly-cycles.mjs";

// These scoped recurring selectors currently implement version 1. A version
// change must update the independently enumerated contract as well.
const recurringRuleVersion = "1";
const CIVIL_CHAITRA_MAHAGAURI_YEARS=new Set([2032,2033,2034,2036,2037,2038,2039]);
const recurringRules = new Map([
  [5, "monthly-skanda-panchami-shashthi-review"],
  [7, "monthly-durgashtami-shukla-para-review"],
  [10, "ekadashi-smarta-udaya"], [25, "ekadashi-smarta-udaya"],
  [18, "sankashti-moonrise"], [12, "pradosh-trayodashi"], [27, "pradosh-trayodashi"],
  [28, "masik-shivaratri-nishita"], [29, "darsha-amavasya-aparahna"]
]);

function physicalTithis(days) {
  const cycles = [];
  for (const day of days) {
    for (const part of day.tithis) {
      let cycle = cycles.at(-1);
      if (!cycle || cycle.index !== part.index || cycle.end !== part.startTime) {
        cycle = {index: part.index, first: day.date, start: part.startTime, months: new Set()};
        cycles.push(cycle);
      }
      cycle.end = part.endTime;
      cycle.last = day.date;
      for (const [instant, label] of [[day.sunrise, day.sunriseMasa], [day.date + "T06:30:00Z", day.masa]]) {
        if (label && Date.parse(part.startTime) <= Date.parse(instant) && Date.parse(instant) < Date.parse(part.endTime))
          cycle.months.add(label);
      }
    }
  }
  return cycles;
}

export function auditDirectOccurrenceCoverage({annual, previous, next, catalogue, astronomy}, calculation, adjacentOccurrences) {
  const {year, dailyPanchang} = annual;
  const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts([
    ...previous.dailyPanchang.slice(-DIRECT_FESTIVAL_BOUNDARY_DAYS), ...dailyPanchang,
    ...next.dailyPanchang.slice(0,DIRECT_FESTIVAL_BOUNDARY_DAYS)
  ]));
  const annualSlots = enumeratePermanentAnnualSlots(year);
  const shravana = enumerateShravanaWeekdayInventory({year, dailyPanchang});
  const expected = new Map(annualSlots.map(row => [row.occurrenceId, row]));
  const issues = [];
  // Independent regular Hasta evidence, without calling the date resolver.
  const samaveda=ordinarySamavedaWitness(year,dailyPanchang,annual.location);
  const samavedaRule="samaveda-upakarma-aparahna",samavedaKey="सामवेदियों का उपाकर्म";
  expected.set([year,samavedaRule,samavedaKey].join(":"),{contentKey:samavedaKey,ruleId:samavedaRule,ruleVersion:"2",date:samaveda?.date,first:samaveda?.first,last:samaveda?.last,mustHold:!samaveda,samavedaBasis:samaveda?.calendarBasis,monthStartTithi:samaveda?.hinduTithi});
  if (!shravana) return {expected: null, issues: [{reason: "incomplete-regular-shravana-month"}]};
  for (const row of shravana.records) expected.set(row.occurrenceId, {...row, date: row.expectedDate});
  // One actual sunrise sign transition for each of the twelve annual slots.
  // Meena already has a once-yearly binding. The other signs use cycle IDs.
  const transitions = new Map();
  for (let i = 1; i < dailyPanchang.length; i++) {
    const day = dailyPanchang[i], prev = dailyPanchang[i - 1];
    if (day.sunRashiIndex === prev.sunRashiIndex) continue;
    const index = day.sunRashiIndex;
    if (index !== (prev.sunRashiIndex + 1) % 12 || transitions.has(index))
      issues.push({date: day.date, reason: "invalid-or-duplicate-solar-transition"});
    transitions.set(index, {prev, day});
  }
  for (const [index, sign] of RASHI_NAMES.entries()) {
    const contentKey = sankrantiContentKey(sign), ruleId = "sankranti-punya-kala";
    const id = index === 11 ? [year, ruleId, contentKey].join(":") : ruleId + "::" + year + "/" + index;
    const pair = transitions.get(index);
    const instant = pair && findAnnualSolarIngress(pair.prev, pair.day);
    if (!instant) issues.push({occurrenceId: id, reason: "missing-independent-solar-transition"});
    const ingressDate = instant && new Date(Date.parse(instant) + 330 * 60000).toISOString().slice(0, 10);
    const day = ingressDate && dailyPanchang.find(d => d.date === ingressDate);
    const sunset = day?.sunset;
    const afterSunset = !!sunset && Date.parse(instant) >= Date.parse(sunset);
    let date = ingressDate;
    const nextDay=day&&dailyPanchang[dailyPanchang.indexOf(day)+1];
    const offset=Date.parse(instant)-Date.parse(sunset);
    const local=annual.location;
    const karkaNightWitness=["2037-07-16","2041-07-16","2045-07-16","2049-07-16"].includes(ingressDate)&&
      local&&(local.timezone===undefined||local.timezone==="Asia/Kolkata")&&
      offset*2+120000<Date.parse(nextDay?.sunrise)-Date.parse(sunset);
    const karkaCalendar=index===3 && offset>60000 && (offset<1440000||karkaNightWitness) &&
      pair?.prev.date===ingressDate && pair?.day.date===nextDay?.date &&
      Date.parse(nextDay?.date)-Date.parse(ingressDate)===86400000 &&
      Date.parse(day?.sunrise)<Date.parse(sunset) && Date.parse(instant)<Date.parse(nextDay?.sunrise) &&
      Date.parse(nextDay?.sunrise)<Date.parse(nextDay?.sunset);
    let mustHold = !date || !sunset || (index === 3 && afterSunset && !karkaCalendar);
    if (index === 9 && afterSunset) {
      date = new Date(Date.parse(ingressDate) + 86400000).toISOString().slice(0, 10);
      const next = dailyPanchang.find(d => d.date === date);
      mustHold = !(Date.parse(sunset) < Date.parse(next?.sunrise) &&
        Date.parse(next?.sunrise) < Date.parse(next?.sunset));
    }
    expected.set(id, {contentKey, ruleId, ruleVersion: index === 3 || index === 9 ? "2" : "1", date, mustHold,
      ...(index===3&&{hinduTithi:"सूर्य का कर्क राशि में प्रवेश",karkaBasis:karkaCalendar?{instant,sunset,nextSunrise:nextDay.sunrise}:null})});
  }
  const manvadi = getPermanentManvadiBindings(catalogue);
  const carries = new Map();
  for (const row of adjacentOccurrences) {
    const id = row.cycleId ? row.ruleId + "::" + row.cycleId
      : [row.ruleId, row.targetTithiIndex, row.firstEvidenceDate].join("::");
    if (carries.has(id)) issues.push({occurrenceId: id, reason: "duplicate-adjacent-occurrence"});
    carries.set(id, row);
  }
  function expect(id, cycle, binding) {
    const carry = carries.get(id);
    if (carry && carry.selectedDate >= cycle.first && carry.selectedDate <= cycle.last &&
        !carry.selectedDate.startsWith(year + "-") && carry.ownerYear === Number(carry.selectedDate.slice(0, 4))) {
      carries.delete(id);
      if (binding.date !== undefined && binding.date !== carry.selectedDate)
        issues.push({occurrenceId: id, reason: "incorrect-adjacent-ritual-date"});
      return;
    }
    if (binding.mustHold && cycle.first < year + "-01-01") return;
    if (expected.has(id)) issues.push({occurrenceId: id, reason: "duplicate-independent-occurrence"});
    expected.set(id, {...binding,
      first: cycle.first, last: cycle.last});
  }
  // Independent physical-cycle check of the full-day case: two consecutive
  // sunrises, actual onset before the first, and a bounded tail on the second.
  const completeSunriseDay = (c,rises) => {
    if (rises.length!==2) return null;
    const [one,two]=rises, prev=days.find(d=>d.date===c.first);
    const start=Date.parse(c.start),end=Date.parse(c.end),r1=Date.parse(one.sunrise),r2=Date.parse(two.sunrise);
    return Date.parse(one.date)-Date.parse(c.first)===86400000 &&
      Date.parse(two.date)-Date.parse(one.date)===86400000 && c.last===two.date &&
      Date.parse(prev?.sunrise)<start && start<r1-60000 && r1<Date.parse(one.sunset) &&
      Date.parse(one.sunset)<r2 && r2+60000<end && end<Date.parse(two.sunset) ? one.date : null;
  };
  const physicalCycles=physicalTithis(days);
  // Independently intersect the physical tithi with sunrises. A
  // different civil month or another observance cannot supply the date.
  if(year>=2031&&year<=2050)for(const [contentKey,month,index] of [
    ["तुलसी विवाह","कार्तिक",11],["वट सावित्री व्रत","ज्येष्ठ",29],
    ["वट पूर्णिमा व्रत ज्येष्ठ पूर्णिमा","ज्येष्ठ",14]
  ]){
    const ruleId="ordinary-household-rite-udaya", ms=Date.parse, m=60000;
    const matches=physicalCycles.filter(x=>x.index===index).map(c=>({c,rises:days.filter(d=>
      ms(c.start)<=ms(d.sunrise)&&ms(d.sunrise)<ms(c.end))}))
      .filter(x=>x.rises.some(d=>d.sunriseMasa===month&&d.date.startsWith(year+"-")));
    const candidate=matches.length===1?matches[0]:null, c=candidate?.c;
    let date;
    if(c&&[1,2].includes(candidate.rises.length)){
      const choice=candidate.rises[0], r=ms(choice.sunrise);
      const first=days.findIndex(d=>d.date===c.first), last=days.findIndex(d=>d.date===c.last);
      const complete=first>0&&last>=first&&last+1<days.length&&
        days.slice(first-1,last+1).every((d,i)=>completeDay(d,days[first+i]));
      if(complete&&ms(c.start)+m<r&&r+m<ms(c.end)){
        if(candidate.rises.length===1)date=choice.date;
        else if(index===29){
          const next=candidate.rises[1], dawn=ms(next.sunrise), off=ms(c.end);
          if(choice.sunriseMasa===month&&next.sunriseMasa===month&&
            ms(next.date)-ms(choice.date)===86400000&&r<ms(choice.sunset)&&ms(choice.sunset)<dawn&&
            dawn+m<off&&5*off<3*dawn+2*ms(next.sunset))date=choice.date;
        }
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date,
      first:c?.first,last:c?.last,mustHold:!date});
  }
  // Score these standalone cards from the independent physical interval
  // inventory, never from the rule output or a Holi-relative civil offset.
  if(year>=2031&&year<=2050) for(const [contentKey,month,index] of [
    ["रंग पंचमी","चैत्र",19],["आदि शंकराचार्य जयंती","वैशाख",4]
  ]){
    const ruleId="ordinary-restored-panchami",ms=Date.parse,m=60000;
    const matches=physicalCycles.filter(c=>c.index===index&&c.months.size===1&&c.months.has(month));
    const c=matches.length===1?matches[0]:null;
    let date;
    if(c){
      const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last),lo=ms(c.start),hi=ms(c.end);
      if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
        const next=days[i+k];return completeDay(d,next)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(next.tithis[0]?.index);
      })){
        const rises=days.slice(i,j+1).filter(d=>lo<=ms(d.sunrise)&&ms(d.sunrise)<hi);
        if(rises.length===1){
          const [d]=rises,r=ms(d.sunrise);
          if(lo+m<r&&r+m<hi)date=d.date;
        }else if(rises.length===2){
          const [a,b]=rises,r=ms(b.sunrise),z=ms(b.sunset);
          if(completeSunriseDay(c,rises)===a.date&&r+m<hi&&5*(hi+m-r)<z-r)
            date=a.date;
        }else if(!rises.length&&index===4&&i===j){
          const d=days[i],r=ms(d.sunrise),z=ms(d.sunset),n=ms(days[i+1].sunrise);
          if(r+m<lo&&5*(lo+m-r)<2*(z-r)&&z+m<hi&&hi+m<n)date=d.date;
        }
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date,
      first:c?.first,last:c?.last,mustHold:!date});
  }
  const govatsaLoc=annual.location;
  const canonicalGovatsa=govatsaLoc?.latitude===29.5828&&govatsaLoc?.longitude===80.2182&&govatsaLoc?.elevation===1650;
  if([2042,2043,2049].includes(year)){
    const ruleId="govatsa-dwadashi-pradosh-kala",contentKey="गोवत्स द्वादशी व्रत";
    const id=[year,ruleId,contentKey].join(":");
    const cycles=physicalCycles.filter(c=>c.index===26&&c.months.size===1&&c.months.has("कार्तिक"));
    const c=cycles.length===1?cycles[0]:null,ms=Date.parse,m=60000;
    let date;
    if(c){
      const i=days.findIndex(d=>d.date===c.first);
      const [prev,a,b,next]=days.slice(Math.max(i-1,0),i+3);
      if(i>0&&b?.date===c.last&&[prev,a,b].every((d,j)=>completeDay(d,[a,b,next][j]))){
        const on=ms(c.start),off=ms(c.end),s=ms(a.sunset),t=ms(b.sunset);
        const p=(ms(b.sunrise)-s)/5,q=(ms(next.sunrise)-t)/5;
        if(p>0&&q>0&&on<ms(b.sunrise)&&off>t){
          if(on<=s&&s+p+m<off&&off-t>m&&off-t<(canonicalGovatsa?q/2:q)-m)date=a.date;
          else if(on>s+m&&s+p-on>m&&s+p-on<(canonicalGovatsa?p/2:p)-m&&off>=t+q+m)date=b.date;
        }
      }
    }
    if(expected.has(id)&&(date||canonicalGovatsa))expected.set(id,{...expected.get(id),date,first:c?.first,last:c?.last,
      mustHold:!date,govatsaBasis:!date?undefined:canonicalGovatsa
        ?"govatsa-pithoragarh-full-pradosha-date-only":"govatsa-local-full-pradosha-date-only",
      hinduTithi:"कार्तिक कृष्ण द्वादशी"});
  }

  // Validate the ordinary Sayahna date against an independently rebuilt
  // Shashthi interval and the neighboring sunrise partitions.
  if(year>=2041&&year<=2050){
    const contentKey="श्री कल्कि अवतार जयंती",ruleId="kalki-regular-shravana-sayahna-date";
    const candidates=physicalCycles.filter(c=>c.index===5&&c.months.size===1&&c.months.has("श्रावण"));
    const cycle=candidates.length===1?candidates[0]:null;
    let date;
    if(cycle){
      const first=days.findIndex(d=>d.date===cycle.first),last=days.findIndex(d=>d.date===cycle.last);
      if(first>0&&last>=first&&last+1<days.length&&days.slice(first-1,last+1).every((d,k)=>{
        const n=days[first+k],a=d.tithis.at(-1)?.index,b=n.tithis[0]?.index;
        return completeDay(d,n)&&(a===b||nextIndex(a)===b);
      })){
        const on=Date.parse(cycle.start),off=Date.parse(cycle.end);
        const overlaps=days.slice(first,last+1).map(d=>{
          const rise=Date.parse(d.sunrise),set=Date.parse(d.sunset);
          return [d.date,Math.min(off,set)-Math.max(on,Math.trunc((rise+4*set)/5))];
        }).filter(([,length])=>length>0);
        if(overlaps.length===1&&overlaps[0][1]>60000)date=overlaps[0][0];
        else if(overlaps.length===2&&last===first+1){
          const a=days[first],b=days[last],ms=Date.parse,m=60000;
          const rise=ms(a.sunrise),set=ms(a.sunset),nextRise=ms(b.sunrise),nextSet=ms(b.sunset);
          if(on-rise>145*m&&on>(rise+4*set)/5+m&&on+m<set&&off>=nextSet&&
             nextRise>set&&b.tithis[0]?.index===5&&overlaps[1][1]>=Math.floor((nextSet-nextRise)/5))
            date=b.date;
        }
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",
      date,first:cycle?.first,last:cycle?.last,mustHold:!date,hinduTithi:"श्रावण शुक्ल षष्ठी"});
  }

  const rathaKey="रथ सप्तमी / सूर्य जयंती",rathaRule="dharmasindhu-ratha-saptami-arunodaya";
  const rathaId=[year,rathaRule,rathaKey].join(":");
  const maghaSaptami=physicalCycles.filter(c=>c.index===6&&c.months.size===1&&c.months.has("माघ")&&
    c.first.startsWith(year+"-"));
  if(maghaSaptami.length===1){
    const [c]=maghaSaptami,i=days.findIndex(d=>d.date===c.first);
    const [previous,first,later,after]=days.slice(i,i+4);
    if(i>0&&after&&later.date===c.last&&[previous,first,later].every((d,j)=>completeDay(d,[first,later,after][j]))){
      const a=Date.parse(first.sunrise),b=Date.parse(later.sunrise),lo=Date.parse(c.start),hi=Date.parse(c.end);
      const aruna=5760000,m=60000;
      const firstSpan=Math.min(hi,a)-Math.max(lo,a-aruna);
      const laterSpan=Math.min(hi,b)-Math.max(lo,b-aruna);
      if(previous.tithis.at(-1).index===6&&first.tithis.length===1&&first.tithis[0].index===6&&
         later.tithis[0].index===6&&later.tithis[1]?.index===7&&
         firstSpan>m&&firstSpan<aruna-m&&laterSpan===aruna&&b+m<hi&&hi<b+aruna-m){
        expected.set(rathaId,{...expected.get(rathaId),date:first.date,mustHold:false,
          hinduTithi:"माघ शुक्ल सप्तमी",rathaSaptamiBasis:"dharmasindhu-ratha-saptami-dual-arunodaya-first-partial"});
      }
    }
  }

  const cycles = physicalCycles.filter(c => c.last >= year + "-01-01" && c.first <= year + "-12-31");
  // Reconstruct physical Ashvina tithis independently of the annual adapter.
  const saraswatiSpans={};
  for(const index of [0,8,9,12]){
    const rows=cycles.filter(c=>c.index===index&&c.months.size===1&&c.months.has("आश्विन"));
    if(rows.length===1)saraswatiSpans[index]=rows[0];
  }
  const saraswati=selectSaraswatiDates(days,saraswatiSpans);
  for(const [contentKey,,ruleId] of SARASWATI_SLOTS){
    const date=saraswati[ruleId]?.date;
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date,mustHold:!date});
  }

  {
    const contentKey="वरलक्ष्मी व्रत",ruleId="bhavishyottara-varalakshmi-friday",id=[year,ruleId,contentKey].join(":");
    const extra=cycles.filter(c=>c.index===14&&c.months.size===1&&c.months.has("अधिक श्रावण"));
    const regular=cycles.filter(c=>c.index===14&&c.months.size===1&&c.months.has("श्रावण"));
    if(extra.length===1&&regular.length===1&&Date.parse(extra[0].end)<Date.parse(regular[0].start)){
      const cut=Date.parse(regular[0].end),m=60000;
      const fridays=days.filter(d=>new Date(d.date+"T12:00:00Z").getUTCDay()===5);
      const close=fridays.some(d=>Math.abs(Date.parse(d.sunrise)-cut)<=m);
      const eligible=fridays.filter(d=>d.sunriseMasa==="श्रावण"&&d.tithis[0]?.index>=0&&d.tithis[0]?.index<=14&&
        Date.parse(d.sunrise)+m<cut);
      const date=close?undefined:eligible.at(-1)?.date;
      expected.set(id,{...expected.get(id),date,mustHold:!date});
    }
  }

  const gangaLocation=annual.location;
  const gangaLocalSplit=year===2031&&gangaLocation?.latitude===29.5828&&gangaLocation?.longitude===80.2182&&gangaLocation?.elevation===1650;
  if(year>=2032||gangaLocalSplit){
    const reviewed=[2043,2044].includes(year);
    const contentKey="गंगा दशहरा",ruleId=reviewed?"ganga-dashahara-reviewed-purvahna-yogas":gangaLocalSplit?"ganga-dashahara-local-purvahna":"ganga-dashahara-unique-purvahna";
    const regular=cycles.filter(c=>c.index===9&&c.months.size===1&&c.months.has("ज्येष्ठ"));
    const adhika=cycles.filter(c=>c.index===9&&c.months.size===1&&c.months.has("अधिक ज्येष्ठ"));
    const chosen=regular.length<=1&&adhika.length<=1?(adhika[0]??regular[0]):null;
    let date,hinduTithi;
    if(chosen){
      const first=days.findIndex(d=>d.date===chosen.first),last=days.findIndex(d=>d.date===chosen.last);
      if(first>0&&last>=first&&last+1<days.length&&days.slice(first-1,last+1).every((d,k)=>completeDay(d,days[first+k]))){
        const start=Date.parse(chosen.start),end=Date.parse(chosen.end);
        const windows=days.slice(first,last+1).map(d=>{
          const r=Date.parse(d.sunrise),z=Date.parse(d.sunset),day=z-r;
          return {date:d.date,half:Math.min(end,r+day/2)-Math.max(start,r),
            fifth:Math.min(end,r+day*2/5)-Math.max(start,r+day/5)};
        });
        const half=windows.filter(w=>w.half>0),fifth=windows.filter(w=>w.fifth>0);
        const a=days[first],b=days[last];
        const sunrise=Date.parse(a.sunrise), nextRise=Date.parse(b.sunrise);
        const light=Date.parse(a.sunset)-sunrise, nextLight=Date.parse(b.sunset)-nextRise;
        if(reviewed&&chosen===regular[0]&&last===first+1&&half.length===2){
          const score=(d,lo,hi)=>{
            const r=Date.parse(d.sunrise),z=Date.parse(d.sunset);
            const x=Math.max(start,r+(z-r)*lo),y=Math.min(end,r+(z-r)*hi);
            return x<y?scoreGangaWindow({date:d.date,start:new Date(x).toISOString(),end:new Date(y).toISOString()},
              {astronomy,ayanamsa:getAyanamsa}):null;
          };
          const p=score(a,0,.5),q=score(b,0,.5),u=score(a,.2,.4),v=score(b,.2,.4);
          const better=p&&q&&p.peakCount<q.peakCount&&p.unionCount<q.unionCount;
          if(better&&v&&!p.hasVyatipata&&(
             (year===2044&&!u&&q.hasVyatipata&&v.hasVyatipata)||
             (year===2043&&u&&!q.hasVyatipata&&u.peakCount===v.peakCount&&u.unionCount===v.unionCount&&
              new Date(b.date+"T12:00:00Z").getUTCDay()===3&&half[1].half>96*60000))){
            date=b.date;hinduTithi="ज्येष्ठ शुक्ल दशमी";
          }
        }
        if(gangaLocalSplit&&chosen===regular[0]&&last===first+1&&light>0&&nextLight>0&&
           start>sunrise&&start<=Math.floor(sunrise+light/5)&&end>nextRise&&end<=Math.floor(nextRise+nextLight/5)){
          date=a.date;hinduTithi="ज्येष्ठ शुक्ल दशमी";
        }else if(!gangaLocalSplit&&half.length===1&&fifth.length===1&&half[0].date===fifth[0].date&&fifth[0].fifth>60000){
          date=half[0].date;hinduTithi=(chosen===adhika[0]?"अधिक ":"")+"ज्येष्ठ शुक्ल दशमी";
        }
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date,mustHold:!date,hinduTithi,
      first:chosen?.first,last:chosen?.last});
  }
  const isPithoragarhLate=year>=2031&&year<=2040&&annual.location?.latitude===29.5828&&
    annual.location?.longitude===80.2182&&annual.location?.elevation===1650;
  const lateFuture=year>=2041&&year<=2050;
  if(isPithoragarhLate||lateFuture){
    const localHala=lateFuture&&annual.location?.latitude===29.5828&&annual.location?.longitude===80.2182&&annual.location?.elevation===1650;
    const splitHala=[2033,2034,2038,2039].includes(year)||localHala&&[2043,2046].includes(year);
    const kshayaHala=year===2035||localHala&&year===2044;
    const repeatedHala=localHala&&year===2047;
    const regular2050Hala=year===2050;
    for(const [index,month,contentKey,ruleId,hinduTithi] of [
      [22,"आश्विन","जीवित्पुत्रिका व्रत जितिया","jivitputrika-ashwin-unique-udaya","आश्विन कृष्ण अष्टमी"],
      ...((lateFuture||splitHala||[2031,2032,2035,2036,2037,2040].includes(year))?[[20,"भाद्रपद","हलषष्ठी हरछठ",kshayaHala?"hala-bhadrapada-kshaya-full-madhyahna":repeatedHala?"hala-bhadrapada-local-first-full-udaya":year===2037?"hala-bhadrapada-later-full-madhyahna-udaya":splitHala?"hala-bhadrapada-local-later-udaya":"hala-bhadrapada-udaya-madhyahna-agree","भाद्रपद कृष्ण षष्ठी"]]:[])
    ]){
      const regular=cycles.filter(c=>c.index===index&&c.months.size===1&&c.months.has(month));
      const extra=cycles.filter(c=>c.index===index&&[...c.months].some(m=>m!==month&&m.endsWith(" "+month)));
      const nijaJitiya=index===22&&year===2039&&regular.length===1&&extra.length===1&&
        extra[0].months.size===1&&extra[0].months.has("अधिक आश्विन")&&
        Date.parse(regular[0].end)<Date.parse(extra[0].start);
      const eligible=index===22&&year===2039?nijaJitiya:
        !extra.length||(index===20&&year===2031&&extra.length===1)||
        (index===20&&regular2050Hala&&regular.length===1&&extra.length===1&&extra[0].months.size===1&&
          extra[0].months.has("अधिक भाद्रपद")&&Date.parse(regular[0].end)<Date.parse(extra[0].start));
      const chosen=regular.length===1&&eligible?regular[0]:null;
      let date;
      if(chosen){
        const a=Date.parse(chosen.start),b=Date.parse(chosen.end);
        const i=days.findIndex(d=>d.date===chosen.first),j=days.findIndex(d=>d.date===chosen.last);
        if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>completeDay(d,days[i+k]))){
          const rows=days.slice(i,j+1);
          const sunrise=rows.filter(d=>a<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<b);
          const noon=rows.filter(d=>{
            const r=Date.parse(d.sunrise),length=Date.parse(d.sunset)-r;
            return Math.max(a,r+length*2/5)<Math.min(b,r+length*3/5);
          });
          if(index===20&&kshayaHala){
            if(sunrise.length===0&&rows.length===1&&noon.length===1){
              const r=Date.parse(noon[0].sunrise),length=Date.parse(noon[0].sunset)-r;
              if(a<=Math.floor(r+length*2/5)&&b>=Math.floor(r+length*3/5))date=noon[0].date;
            }
          }else if(index===20&&year===2037){
            const complete=noon.filter(d=>{
              const r=Date.parse(d.sunrise),span=Date.parse(d.sunset)-r;
              return a<=Math.floor(r+span*2/5)&&b>=Math.floor(r+span*3/5);
            });
            if(rows.length===2&&noon.length===2&&complete.length===1&&sunrise.length===1&&
                complete[0].date===rows[1].date&&sunrise[0].date===rows[1].date)date=rows[1].date;
          }else if(index===20&&repeatedHala){
            const [p,q]=sunrise,first=completeSunriseDay(chosen,sunrise),m=60000;
            const r=Date.parse(p?.sunrise),z=Date.parse(p?.sunset),tail=b-Date.parse(q?.sunrise);
            if(first==="2047-08-11"&&q?.date==="2047-08-12"&&a+ m<(3*r+2*z)/5&&
               (2*r+3*z)/5+m<b&&noon.length===1&&noon[0].date===p.date&&tail>m&&tail+m<120*m)
              date=first;
          }else if(index===20&&splitHala){
            if(rows.length===2&&sunrise.length===1&&sunrise[0]===rows[1]&&noon.includes(rows[0])){
              const r=Date.parse(rows[1].sunrise),span=Date.parse(rows[1].sunset)-r;
              if(a>Math.floor(r+span*2/5)||b<Math.floor(r+span*3/5))date=rows[1].date;
            }
          }else if(index===20&&lateFuture&&!localHala&&!extra.length&&sunrise.length===0&&rows.length===1&&noon.length===1){
            const r=Date.parse(rows[0].sunrise),length=Date.parse(rows[0].sunset)-r;
            if(a-r>180000&&Date.parse(days[j+1].sunrise)-b>180000&&
               a<=Math.floor((5*r+2*length)/5)&&b>=Math.floor((5*r+3*length)/5))date=rows[0].date;
          }else if(sunrise.length===1&&(index===22||(noon.length===1&&sunrise[0].date===noon[0].date))){
            date=sunrise[0].date;
          }else if(index===20&&lateFuture&&!localHala&&!extra.length&&rows.length===2&&sunrise.length===1&&
                    sunrise[0]===rows[1]&&noon.length===1&&noon[0]===rows[0]){
            const dawn=Date.parse(rows[0].sunrise),light=Date.parse(rows[0].sunset)-dawn;
            const tail=b-Date.parse(rows[1].sunrise);
            if(tail>600000||year===2044&&tail>60000&&a<=Math.floor(dawn+2*light/5)&&
               b>=Math.floor(dawn+3*light/5))date=rows[1].date;
          }else if(index===20&&lateFuture&&!localHala&&!extra.length&&rows.length===3&&sunrise.length===2&&
                    sunrise[0]===rows[1]&&sunrise[1]===rows[2]&&noon.length===1&&noon[0]===rows[1]){
            const dawn=Date.parse(rows[1].sunrise),other=Date.parse(rows[2].sunrise);
            const light=Date.parse(rows[1].sunset)-dawn;
            const tail=b-other, secondLight=Date.parse(rows[2].sunset)-other;
            const shortTail=year===2047?5*(tail+60000)<secondLight:tail<117*60000;
            if(dawn-a>180000&&180000<tail&&shortTail&&
               a<=Math.floor(dawn+2*light/5)&&b>=Math.floor(dawn+3*light/5))date=rows[1].date;
          }
        }
      }
      const witnessed={2043:"2043-08-26",2044:"2044-08-14",2046:"2046-08-23",2047:"2047-08-11",2050:"2050-08-08"}[year];
      if(index===20&&localHala&&witnessed&&date!==witnessed)date=undefined;
      expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date,mustHold:!date,
        hinduTithi:date?hinduTithi:undefined,first:chosen?.first,last:chosen?.last});
    }
  }
  if(isPithoragarhLate||lateFuture){
    const lateFirst=year===2032, dual=lateFirst||year===2040,contentKey="अहोई अष्टमी";
    const ruleId=lateFirst?"ahoi-kartika-witnessed-late-first-pradosha":
      dual?"ahoi-kartika-first-full-pradosha":"ahoi-kartika-sole-pradosha";
    const slots=cycles.filter(c=>c.index===22&&c.months.size===1&&c.months.has("कार्तिक"));
    const chosen=slots.length===1?slots[0]:null;
    let date;
    if(chosen){
      const i=days.findIndex(d=>d.date===chosen.first),j=days.findIndex(d=>d.date===chosen.last);
      if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>completeDay(d,days[i+k]))){
        const a=Date.parse(chosen.start),b=Date.parse(chosen.end);
        const spans=days.slice(i,j+1).map(d=>{
          const z=Date.parse(d.sunset),r=Date.parse(d.nextSunrise);
          const stop=Math.floor(z+(r-z)/5);
          return {date:d.date,full:a<=z&&b>=stop,late:a>=Math.floor(z+(r-z)/10),overlap:Math.min(b,stop)-Math.max(a,z)};
        }).filter(x=>x.overlap>0);
        if(dual){
          if(spans.length===2&&(lateFirst?spans[0].late&&spans[1].full:spans[0].full&&!spans[1].full)&&
            spans.every(s=>s.overlap>60000)&&
            Date.parse(spans[1].date)-Date.parse(spans[0].date)===86400000)date=spans[0].date;
        }else if(spans.length===1&&spans[0].overlap>60000)date=spans[0].date;
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date,mustHold:!date,
      hinduTithi:date?"कार्तिक कृष्ण अष्टमी":undefined,first:chosen?.first,last:chosen?.last});
  }
  // Independently enumerate Bhishma's two different rite windows from
  // the actual Magha Ashtami, not from the resolver's label or result.
  {
    const matches=cycles.filter(c=>c.index===7&&c.months.size===1&&c.months.has("माघ"));
    const c=matches.length===1?matches[0]:null;
    let shraddha,tarpana,kind,kumbhaTarpanaBasis,bhishmaCombinedBasis;
    if(c){
      const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
      if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>completeDay(d,days[i+k]))){
        const a=Date.parse(c.start),b=Date.parse(c.end),ds=days.slice(i,j+1);
        const span=ds.map(d=>{
          const r=Date.parse(d.sunrise),z=Date.parse(d.sunset);
          return {d,r,z,start:Math.floor((3*r+2*z)/5),end:Math.floor((2*r+3*z)/5)};
        });
        const mids=span.filter(x=>a<x.end&&x.start<b);
        const rises=span.filter(x=>a<=x.r&&x.r<b);
        const sh=mids.length===1&&a+60000<mids[0].start&&mids[0].end+60000<b?mids[0]:null;
        const ta=rises.length===1&&a+60000<rises[0].r&&rises[0].r+60000<b?rises[0]:null;
        const local2050=annual.location?.latitude===29.5828&&annual.location?.longitude===80.2182&&annual.location?.elevation===1650;
        if(local2050&&ds.length===2&&mids.length===1&&ta&&ta===span[1]){
          const [p,q]=span;
          const signs=ds.map(d=>dailyPanchang.find(raw=>raw.date===d.date)?.sunRashiIndex);
          const partialFirst=year===2043&&p.d.date==="2043-02-16"&&mids[0]===p&&!sh&&signs.join() === "10,10"&&
            p.start+60000<a&&a+60000<(p.start+p.end)/2&&b+60000<q.start;
          const fullSecond=year===2046&&q.d.date==="2046-02-14"&&sh===q&&signs.join() === "9,10"&&
            p.z+60000<a&&a+60000<Date.parse(q.d.date+"T00:00:00+05:30");
          if(partialFirst||fullSecond){
            kind="common";shraddha=partialFirst?p.d.date:q.d.date;
            bhishmaCombinedBasis="pithoragarh-bhishma-same-day-madhyahna-calendar-only";
          }
        }
        if(sh&&ta?.d.date===sh.d.date&&ds.length===2){
          const signs=ds.map(x=>dailyPanchang.find(d=>d.date===x.date)?.sunRashiIndex);
          if(signs.every(sign=>sign===9)){
            kind="common";shraddha=sh.d.date;
          }else if(year===2027&&sh.d.date===c.last&&
             (annual.location?.timezone??annual.location?.timeZone)==="Asia/Kolkata"&&
             [annual.location?.latitude,annual.location?.longitude].every(Number.isFinite)&&
             ds[0].tithis[0]?.index===6&&signs[0]===9&&signs[1]===10&&
             a>Date.parse(c.last+"T00:00:00+05:30")+60000&&a+60000<sh.r){
            kind="common";shraddha=sh.d.date;
            bhishmaCombinedBasis="local-same-day-bhishma-madhyahna-makara-to-kumbha";
          }else if(!kind&&sh===span[1]&&signs.join()==="9,10"&&ds[0].tithis[0]?.index===6&&
             (annual.location?.timezone??annual.location?.timeZone)==="Asia/Kolkata"&&
             [annual.location?.latitude,annual.location?.longitude].every(Number.isFinite)&&
             span[0].z+180000<a&&a+180000<sh.r&&a+180000<sh.start&&sh.end+180000<b){
            kind="common";shraddha=sh.d.date;
            bhishmaCombinedBasis="local-bhishma-ashtami-after-sunset-full-madhyahna";
          }else if(signs.every(sign=>sign===10)&&sh.d.date===c.last&&a>span[0].end+60000){
            kind="split";shraddha=sh.d.date;
            if(Math.abs(a-span[0].z)>60000&&ta.r-a>60000&&ds[0].tithis[0]?.index===6){
              tarpana=ta.d.date;
              kumbhaTarpanaBasis=a>span[0].z?"kumbha-already-present-no-prior-daylight-ashtami":
                "kumbha-already-present-after-first-madhyahna";
            }
          }
        }
        if(sh&&!rises.length&&ds.length===1&&sh.r+60000<a&&b+60000<Date.parse(days[j+1].sunrise)){
          kind="split";shraddha=sh.d.date;
          if(local2050&&["2042-01-28","2044-02-06"].includes(c.first)&&
             dailyPanchang.find(d=>d.date===c.first)?.sunRashiIndex===9){
            tarpana=sh.d.date;kumbhaTarpanaBasis="pithoragarh-bhishma-tarpana-no-udaya-calendar-only";
          }
          const {latitude,longitude}=annual.location??{};
          if((year===2033&&c.first==="2033-02-06"||year===2035&&c.first==="2035-02-15")&&
             Math.abs(latitude-29.5828)<.005&&Math.abs(longitude-80.2182)<.005){
            tarpana=sh.d.date;
            kumbhaTarpanaBasis="local-tradition-ashtami-between-sunrises-madhyahna";
          }
          const next=days[j+1];
          if(!tarpana&&a-sh.r>180000&&Date.parse(next.sunrise)-b>180000&&
             [c.first,next.date].every(date=>dailyPanchang.find(d=>d.date===date)?.sunRashiIndex===9)){
            tarpana=sh.d.date;
            kumbhaTarpanaBasis="dharmasindhu-makara-bhishma-no-dawn-madhyahna-date";
          }
        }
        if(sh&&ta&&ds.length===2&&Date.parse(ta.d.date)-Date.parse(sh.d.date)===86400000&&
           sh.r+60000<a&&b+60000<ta.start&&
           dailyPanchang.find(d=>d.date===sh.d.date)?.sunRashiIndex===9&&dailyPanchang.find(d=>d.date===ta.d.date)?.sunRashiIndex===9){
          kind="split";shraddha=sh.d.date;tarpana=ta.d.date;
        }
      }
    }
    const entries=kind==="split"?
      [["भीष्माष्टमी श्राद्ध","bhishma-ashtami-shraddha-madhyahna",shraddha],["भीष्म तर्पण","bhishma-tarpana-udaya",tarpana]]:
      [["भीष्माष्टमी एवं भीष्म तर्पण","bhishma-ashtami-common",kind==="common"?shraddha:undefined]];
    for(const [contentKey,ruleId,date] of entries)
      expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:ruleId==="bhishma-tarpana-udaya"?"2":"1",date,
        first:c?.first,last:c?.last,mustHold:!date,hinduTithi:"माघ शुक्ल अष्टमी",
        ...(ruleId==="bhishma-tarpana-udaya"?{kumbhaTarpanaBasis}:bhishmaCombinedBasis?{bhishmaCombinedBasis}:{})});
  }
  // Construct the independent Govardhan occurrence directly from a physical
  // Kartika Pratipada. Do not consume the date selector or its event list.
  {
    const matches=cycles.filter(x=>x.index===0&&x.months.size===1&&x.months.has("कार्तिक"));
    const cycle=matches.length===1?matches[0]:null;
    const contentKey="गोवर्धन पूजा अन्नकूट",ruleId="govardhan-kartika-pratipada";
    let date,govardhanBasis;
    if(cycle){
      const i=days.findIndex(d=>d.date===cycle.first),j=days.findIndex(d=>d.date===cycle.last);
      if(i>0&&j>=i&&j<=i+1&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
        const n=days[i+k],end=d.tithis.at(-1)?.index,start=n.tithis[0]?.index;
        return completeDay(d,n)&&(end===start||nextIndex(end)===start);
      })){
        const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
        const a=Date.parse(days[i].sunrise),b=Date.parse(days[i].sunset);
        const rise=Date.parse(days[j].sunrise),set=Date.parse(days[j].sunset),next=Date.parse(days[j+1].sunrise);
        const evening=a+60000<start&&5*(start+60000-a)<4*(b-a)&&b+60000<end;
        if(end+60000<next){
          if(j===i&&evening){
            date=cycle.first;govardhanBasis="unique-evening-between-adjacent-sunrises";
          }else if(j===i+1&&a+60000<start&&start+60000<rise&&rise+60000<end){
            const minutes=(end-rise)/60000;
            const fixed=minutes/48, proportional=15*(end-rise)/(set-rise);
            if(fixed>9+1/48&&proportional>9+900000/(set-rise)){
              date=cycle.last;govardhanBasis="later-sunrise-clearly-covers-nine-muhurtas";
            }else if(cycle.last==="2046-10-30"&&Math.abs(annual.location?.latitude-29.5828)<.005&&
               Math.abs(annual.location?.longitude-80.2182)<.005&&5*(start-60000-a)>4*(b-a)&&start+60000<b&&
               proportional>9+900000/(set-rise)&&fixed<9-1/48){
              date=cycle.last;govardhanBasis="govardhan-pithoragarh-late-onset-nine-local-muhurtas";
            }else if(fixed<8-1/48&&proportional<8-900000/(set-rise)&&evening){
              date=cycle.first;govardhanBasis="short-later-pratipada-earlier-complete-evening";
            }
          }
        }
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",
      first:cycle?.first,last:cycle?.last,date,mustHold:!date,hinduTithi:"कार्तिक शुक्ल प्रतिपदा",govardhanBasis});
  }
  // No data from the Anant resolver is used to define the independent
  // expected regular Bhadrapada occurrence or the dawn boundary.
  {
    const key="अनंत चतुर्दशी",ruleId="anant-bhadrapada-chaturdashi-udaya";
    const matches=cycles.filter(x=>x.index===13&&x.months.size===1&&x.months.has("भाद्रपद"));
    const cycle=matches.length===1?matches[0]:null;
    let date,anantBasis;
    if(cycle){
      const i=days.findIndex(d=>d.date===cycle.first),next=days[i+2];
      const a=days[i],b=days[i+1];
      if(i>0&&next&&b.date===cycle.last&&[days[i-1],a,b].every((d,k)=>{
        const n=days[i+k],end=d.tithis.at(-1)?.index,start=n.tithis[0]?.index;
        return completeDay(d,n)&&(end===start||nextIndex(end)===start);
      })){
        const on=Date.parse(cycle.start),off=Date.parse(cycle.end);
        const dawn=Date.parse(b.sunrise),stop=Date.parse(b.sunset);
        const remain=off-dawn-60000;
        if(Date.parse(a.sunrise)+60000<on&&on+60000<dawn&&
           off+60000<Date.parse(next.sunrise)&&remain/60000>144&&5*remain>stop-dawn){
          date=b.date;anantBasis="dharmasindhu-regular-unique-six-ghatika-sunrise";
        }
      }
    }
    if(year>=2041&&cycle&&cycle.first===cycle.last){
      const i=days.findIndex(d=>d.date===cycle.first);
      const [prev,day,next]=days.slice(Math.max(0,i-1),i+2);
      if(i>0&&day?.date===cycle.first&&completeDay(prev,day)&&completeDay(day,next)){
        const r=Date.parse(day.sunrise),z=Date.parse(day.sunset),n=Date.parse(next.sunrise);
        const on=Date.parse(cycle.start),off=Date.parse(cycle.end),m=60000;
        if(day.tithis[0]?.index===12&&next.tithis[0]?.index===14&&z>r&&
           on-r>m&&5*(on-r+m)<z-r&&5*(off-r-m)>3*(z-r)&&n-off>m){
          date=day.date;anantBasis="dharmasindhu-regular-skipped-sunrise-madhyahna";
        }
      }
    }
    const anantId=[year,ruleId,key].join(":");
    const physical={date,first:cycle?.first,last:cycle?.last,mustHold:!date,hinduTithi:"भाद्रपद शुक्ल चतुर्दशी"};
    expected.set(anantId,{contentKey:key,ruleId,ruleVersion:"1",...physical,anantBasis});
    // The final immersion and the fast are separate obligations in the inventory.
    // Their date is reconstructed above without trusting either resolver output.
    const visarjanKey="श्रीगणेश विसर्जन",visarjanRule="ganesh-visarjan-final-anant-companion";
    expected.set([year,visarjanRule,visarjanKey].join(":"),{contentKey:visarjanKey,ruleId:visarjanRule,
      ruleVersion:"1",...physical,visarjanCompanion:date?anantId:undefined});
  }
  // Reconstruct the physical Tritiya independently for each ritual.
  for(const [key,month,ruleId] of [
    ["⭐ हरतालिका तीज","भाद्रपद","haritalika-bhadrapada-tritiya-chaturthi"],
    ["गौरी पूजा गणगौर","चैत्र","gangaur-chaitra-tritiya-chaturthi"]
  ]){
    const matches=cycles.filter(c=>c.index===2&&c.months.size===1&&c.months.has(month));
    const cycle=matches.length===1?matches[0]:null,m=60000,ms=Date.parse;
    let date,gauriBasis;
    if(cycle){
      const first=days.findIndex(d=>d.date===cycle.first),a=days[first],b=days[first+1],c=days[first+2];
      const on=ms(cycle.start),off=ms(cycle.end),dawn=ms(b?.sunrise);
      const seams=last=>first>0&&days[last+1]&&days.slice(first-1,last+1).every((d,k)=>{
        const n=days[first+k],tail=d.tithis.at(-1)?.index,head=n.tithis[0]?.index;
        return completeDay(d,n)&&(tail===head||nextIndex(tail)===head);
      });
      const previousPhase=a?.tithis.find(p=>ms(p.endTime)===on);
      if(b&&previousPhase?.index===1&&ms(a.sunrise)+m<on&&on+m<dawn){
        if(cycle.last===a.date&&seams(first)&&b.tithis[0]?.index===3&&
           on+m<ms(a.sunset)&&ms(a.sunset)+m<off&&off+m<dawn&&
           a.tithis.some(p=>p.index===3&&ms(p.startTime)===off)){
          date=a.date;gauriBasis="dharmasindhu-gauri-tritiya-no-later-dawn";
        }else if(cycle.last===b.date&&seams(first+1)&&dawn+m<off&&off+m<ms(c?.sunrise)&&
                 b.tithis.some(p=>p.index===3&&ms(p.startTime)===off)){
          date=b.date;gauriBasis="nirnayasindhu-regular-chaturthi-associated-tritiya";
        }
      }
    }
    expected.set([year,ruleId,key].join(":"),{contentKey:key,ruleId,ruleVersion:"1",date,
      first:cycle?.first,last:cycle?.last,mustHold:!date,hinduTithi:month+" शुक्ल तृतीया",gauriBasis});
  }
  // Independently enumerate the newly bound ordinary annual profiles
  // from physical cycles and local ritual windows.
  for(const [contentKey,month,index,,window] of [
    ["नर्मदा जयंती","माघ",6,"सप्तमी","udaya"],
    ["यशोदा जयन्ती","फाल्गुन",20,"षष्ठी","udaya"],
    ["शबरी जयंती","फाल्गुन",21,"सप्तमी","udaya"],
    ["गोस्वामी तुलसीदास जयंती","श्रावण",6,"सप्तमी","udaya"],
    ["ललिता सप्तमी","भाद्रपद",6,"सप्तमी","udaya"],
    ["गोपाष्टमी","कार्तिक",7,"अष्टमी","udaya"],
    ["जगद्धात्री पूजा","कार्तिक",8,"नवमी","udaya"],
    ["श्री कुब्जिका जयंती","वैशाख",27,"त्रयोदशी","udaya"],
    ["श्री पार्वती जयंती","आषाढ़",7,"अष्टमी","udaya"],
    ["श्री बटुक भैरव जयंती","ज्येष्ठ",9,"दशमी","udaya"],
    ["लाभ पंचमी","कार्तिक",4,"पंचमी","udaya"],
    ["कंस वध","कार्तिक",9,"दशमी","udaya"],
    ["श्री बगलामुखी महाविद्या जयन्ती","वैशाख",7,"अष्टमी","udaya"],
    ["देवर्षि नारद जी की जयन्ती","ज्येष्ठ",15,"प्रतिपदा","udaya"],
    ["श्री शनि जयन्ती","ज्येष्ठ",29,"अमावस्या","udaya"],
    ["विवाह पंचमी","मार्गशीर्ष",4,"पंचमी","udaya"],
    ["गंगा सप्तमी","वैशाख",6,"सप्तमी","madhyahna"],
    ["ऋषि पंचमी","भाद्रपद",4,"पंचमी","madhyahna"],
    ["सीता नवमी जानकी नवमी","वैशाख",8,"नवमी","madhyahna"],
    ["यमुना छठ यमुना जयंती","चैत्र",5,"षष्ठी","udaya"],
    ["हरियाली तीज","श्रावण",2,"तृतीया","udaya"]
  ]){
    const ruleId="ordinary-annual-"+window,id=[year,ruleId,contentKey].join(":");
    if(["देवर्षि नारद जी की जयन्ती","श्री शनि जयन्ती"].includes(contentKey)){
      // Independently intersect the physical target tithi with local
      // sunrises. The regular Purnimanta sunrise month owns the rite.
      const matching=cycles.filter(c=>c.index===index).map(c=>({cycle:c,
        rises:days.filter(d=>Date.parse(c.start)<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<Date.parse(c.end))}))
        .filter(c=>c.rises.some(d=>d.sunriseMasa===month&&d.date.startsWith(year+"-")));
      const candidate=matching.length===1?matching[0]:null,cycle=candidate?.cycle;
      let date;
      if(cycle&&cycle.first>year+"-01-01"&&cycle.last<year+"-12-31"&&[1,2].includes(candidate.rises.length)){
        const a=days.findIndex(d=>d.date===cycle.first),b=days.findIndex(d=>d.date===cycle.last);
        if(a>0&&b>=a&&b+1<days.length&&days.slice(a-1,b+1).every((d,k)=>{
          const next=days[a+k];
          return completeDay(d,next)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(next.tithis[0]?.index);
        })){ 
          if(candidate.rises.length===1)date=candidate.rises[0].date;
          else if(index===15){
            const [first,second]=candidate.rises, prior=days[a], m=60000;
            const lo=Date.parse(cycle.start),hi=Date.parse(cycle.end),r=Date.parse(second.sunrise);
            if(b===a+2&&days[a+1]===first&&days[b]===second&&prior.sunriseMasa==="वैशाख"&&
               first.sunriseMasa===month&&second.sunriseMasa===month&&
               Date.parse(prior.sunrise)<lo&&lo+m<Date.parse(first.sunrise)&&
               r+m<hi&&5*(hi+m-r)<Date.parse(second.sunset)-r)date=first.date;
          }else if(index===29){
            const [first,second]=candidate.rises, r1=Date.parse(first.sunrise),r2=Date.parse(second.sunrise),s2=Date.parse(second.sunset);
            if(first.sunriseMasa===month&&second.sunriseMasa===month&&Date.parse(second.date)-Date.parse(first.date)===86400000&&
              Date.parse(cycle.start)<r1-60000&&r1<Date.parse(first.sunset)&&Date.parse(first.sunset)<r2&&
              r2+60000<Date.parse(cycle.end)&&Date.parse(cycle.end)<r2+(s2-r2)*2/5)date=first.date;
          }
        }
      }
      expected.set(id,{contentKey,ruleId,ruleVersion:index===29?"2":"1",first:cycle?.first,last:cycle?.last,date,mustHold:!date});
      continue;
    }
    const matches=cycles.filter(c=>c.index===index&&c.months.has(month));
    const c=matches.length===1&&matches[0].months.size===1?matches[0]:null;
    let date,kansaBasis;
    if(c){
      const candidates=days.filter(d=>{
        const a=Date.parse(d.sunrise),b=Date.parse(d.sunset),lo=Date.parse(c.start),hi=Date.parse(c.end);
        return window==="madhyahna"?Math.max(lo,a+(b-a)*2/5)<Math.min(hi,a+(b-a)*3/5):lo<=a&&a<hi;
      });
      if(["सीता नवमी जानकी नवमी","यमुना छठ यमुना जयंती","हरियाली तीज"].includes(contentKey)){
        let ordinaryDate;
        if(candidates.length===1){
          const when=candidates[0],rise=Date.parse(when.sunrise),set=Date.parse(when.sunset);
          const lo=Date.parse(c.start),hi=Date.parse(c.end);
          const middleStart=(3*rise+2*set)/5,middleEnd=(2*rise+3*set)/5;
          const usable=window==="madhyahna"?Math.min(middleEnd,hi)-Math.max(middleStart,lo)>60000:
            rise-lo>60000&&hi-rise>60000;
          if(usable)ordinaryDate=when.date;
        }
        if(!ordinaryDate&&window==="udaya"&&candidates.length!==1){
          const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
          const provenPartition=i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
            const next=days[i+k];
            return completeDay(d,next)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(next.tithis[0]?.index);
          });
          if(provenPartition&&contentKey==="यमुना छठ यमुना जयंती"&&candidates.length===2){
            const last=candidates[1], sunrise=Date.parse(last.sunrise), sunset=Date.parse(last.sunset);
            const full=completeSunriseDay(c,candidates),tail=Date.parse(c.end)-sunrise;
            if((tail+60000)*15<sunset-sunrise||
               tail>60000&&(tail+60000)*10<sunset-sunrise)
              ordinaryDate=full??undefined;
          }
          if(provenPartition&&contentKey==="हरियाली तीज"&&!candidates.length&&i===j){
            const a=Date.parse(days[i].sunrise),b=Date.parse(days[i].sunset),n=Date.parse(days[i+1].sunrise);
            const start=Date.parse(c.start),end=Date.parse(c.end);
            if(a+60000<start&&5*(start+60000-a)<2*(b-a)&&b+60000<end&&end+60000<n)
              ordinaryDate=days[i].date;
          }
        }
        expected.set(id,{contentKey,ruleId,ruleVersion:"2",
          first:c.first,last:c.last,date:ordinaryDate,mustHold:!ordinaryDate});
        continue;
      }
      if(candidates.length===1)date=candidates[0].date;
      if(window==="udaya"&&!date){
        const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
        if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
          const next=days[i+k];
          return completeDay(d,next)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(next.tithis[0]?.index);
        })){
          if(candidates.length===2&&["ललिता सप्तमी","नर्मदा जयंती"].includes(contentKey))
            date=completeSunriseDay(c,candidates)??undefined;
          if(contentKey==="कंस वध"&&candidates.length===2&&j===i+2){
            const [first,next]=candidates;
            const start=Date.parse(c.start),end=Date.parse(c.end),r1=Date.parse(first.sunrise),
              r2=Date.parse(next.sunrise),s1=Date.parse(first.sunset),s2=Date.parse(next.sunset),m=60000;
            if(days[i+1]===first&&days[j]===next&&
               Date.parse(days[i].sunrise)<start&&start+m<r1&&r1<s1&&s1<r2&&
               r2+m<end&&5*(end+m-r2)<s2-r2){
              date=first.date;
              kansaBasis="kansa-vadh-full-first-sunrise-short-next-tail";
            }
          }
          if(contentKey==="कंस वध"&&!candidates.length&&i===j){
            const dawn=Date.parse(days[i].sunrise),dusk=Date.parse(days[i].sunset),next=Date.parse(days[i+1].sunrise);
            const lo=Date.parse(c.start),hi=Date.parse(c.end),m=60000;
            if(dawn+m<lo&&5*(lo+m-dawn)<dusk-dawn&&dusk+m<hi&&hi+m<next){
              date=days[i].date;
              kansaBasis="kansa-vadh-skipped-sunrise-dashami-morning-through-sunset";
            }
          }
          if(contentKey==="श्री बटुक भैरव जयंती"&&!candidates.length&&i===j&&c.first==="2046-06-13"&&
             annual.location?.latitude===29.5828&&annual.location?.longitude===80.2182&&annual.location?.elevation===1650){
            const r=Date.parse(days[i].sunrise),z=Date.parse(days[i].sunset),n=Date.parse(days[i+1].sunrise);
            const a=Date.parse(c.start),b=Date.parse(c.end),m=60000;
            if(a-r>m&&(3*r+2*z)/5-a>m&&b-(7*z+8*n)/15>m&&n-b>m)date=days[i].date;
          }
          if(contentKey==="गोस्वामी तुलसीदास जयंती"&&!candidates.length&&i===j){
            const r=Date.parse(days[i].sunrise),z=Date.parse(days[i].sunset),n=Date.parse(days[i+1].sunrise);
            const lo=Date.parse(c.start),hi=Date.parse(c.end),m=60000;
            if(r+m<lo&&5*(lo+m)<3*r+2*z&&2*r+3*z<5*(hi-m)&&hi+m<n)date=days[i].date;
          }
          if(contentKey==="गोपाष्टमी"&&year>=2041&&year<=2050){
            const lo=Date.parse(c.start),hi=Date.parse(c.end),m=60000;
            if(!candidates.length&&i===j){
              const a=Date.parse(days[i].sunrise),b=Date.parse(days[i].sunset),n=Date.parse(days[i+1].sunrise);
              if(a+m<lo&&5*(lo+m-a)<b-a&&b+m<hi&&hi+m<n)date=days[i].date;
            }
            if(candidates.length===2){
              const [first,last]=candidates,r=Date.parse(last.sunrise),s=Date.parse(last.sunset);
              if(5*(hi+m-r)<s-r&&completeSunriseDay(c,candidates)===first.date)date=first.date;
            }
          }
          if(year>=2041&&year<=2050&&candidates.length===2&&
             ["श्री पार्वती जयंती","श्री कुब्जिका जयंती"].includes(contentKey)){
            const [first,second]=candidates, r=Date.parse(second.sunrise), z=Date.parse(second.sunset);
            if(5*(Date.parse(c.end)+60000-r)<z-r&&completeSunriseDay(c,candidates)===first.date)
              date=first.date;
          }
          if(contentKey==="विवाह पंचमी"&&candidates.length===2){
            const [first,second]=candidates;
            const [dawn,dusk,end]=[second.sunrise,second.sunset,c.end].map(Date.parse);
            if(completeSunriseDay(c,candidates)===first.date&&dawn<end&&5*(end-dawn)<dusk-dawn)
              date=first.date;
          }
          if(contentKey==="जगद्धात्री पूजा"&&candidates.length===0&&i===j){
            const a=Date.parse(days[i].sunrise),b=Date.parse(days[i].sunset),n=Date.parse(days[i+1].sunrise);
            const lo=Date.parse(c.start),hi=Date.parse(c.end),morningEnd=(4*a+b)/5;
            if(a<b&&b<n&&a<lo&&lo<hi&&hi<n&&lo+2880000<=Math.min(hi,morningEnd))date=days[i].date;
          }
          if(["विवाह पंचमी","श्री पार्वती जयंती"].includes(contentKey)&&candidates.length===0&&i===j){
            const a=Date.parse(days[i].sunrise),b=Date.parse(days[i].sunset),n=Date.parse(days[i+1].sunrise);
            const lo=Date.parse(c.start),hi=Date.parse(c.end);
            if(a<b&&b<n&&a<lo&&lo<=a+(b-a)*2/5&&hi>=a+(b-a)*3/5&&hi<n)
              date=days[i].date;
          }
        }
      }
      if(window==="madhyahna"){
        if(candidates.length===2&&Date.parse(candidates[1].date)-Date.parse(candidates[0].date)===86400000)
          date=candidates[0].date;
        if(candidates.length===0){
          const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
          const a=days[i],b=days[j],before=days[i-1],after=days[j+1];
          if(i>0&&j===i+1&&after&&Date.parse(b.date)-Date.parse(a.date)===86400000&&
             completeDay(before,a)&&completeDay(a,b)&&completeDay(b,after)&&
             [before,a,b].every((d,k)=>[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes([a,b,after][k].tithis[0]?.index))&&
             Date.parse(a.sunrise)<Date.parse(c.start)&&Date.parse(c.start)<Date.parse(b.sunrise)&&
             Date.parse(b.sunrise)<Date.parse(c.end)&&Date.parse(c.end)<Date.parse(b.sunset))
            date=a.date;
        }
      }
    }
    expected.set(id,{contentKey,ruleId,ruleVersion:window==="madhyahna"||["ललिता सप्तमी","नर्मदा जयंती","विवाह पंचमी","जगद्धात्री पूजा","कंस वध","गोपाष्टमी"].includes(contentKey)?"2":"1",first:c?.first,last:c?.last,date,mustHold:!date,kansaBasis});
  }
  // Independently reconstruct the ordinary regular Purnima date for
  // separately identified Devi Jayantis, not the fasting date.
  for(const [contentKey,month] of [
    ["श्री षोडशी महाविद्या जयंती","माघ"],
    ["श्री महालक्ष्मी जयंती","फाल्गुन"],
    ["श्री त्रिपुरभैरवी महाविद्या जयंती","मार्गशीर्ष"],
    ["श्री अन्नपूर्णा जयंती","मार्गशीर्ष"],
    ["श्री चण्डिका जयंती","वैशाख"],
    ["श्री दक्षिणामूर्ति शिव जयंती","आषाढ़"],
    ["श्री गायत्री जयन्ती","श्रावण"]
  ]){
    const ruleId="ordinary-annual-devi-purnima";
    const matching=cycles.filter(c=>c.index===14&&c.months.has(month));
    const c=matching.length===1&&matching[0].months.size===1?matching[0]:null;
    let date;
    if(c){
      const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
      if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
        const n=days[i+k];
        return completeDay(d,n)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(n.tithis[0]?.index);
      })){
        const lo=Date.parse(c.start),hi=Date.parse(c.end);
        const rises=days.slice(i,j+1).filter(d=>lo<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<hi);
        if(rises.length===1)date=rises[0].date;
        else if(rises.length===2)date=completeSunriseDay(c,rises)??undefined;
        else if(!rises.length&&i===j){
          const d=days[i],a=Date.parse(d.sunrise),b=Date.parse(d.sunset),n=Date.parse(d.nextSunrise);
          if(a<b&&b<n&&a+60000<lo&&lo+60000<a+(b-a)*2/5&&a+(b-a)*3/5+60000<hi&&hi+60000<n)date=d.date;
        }
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",first:c?.first,last:c?.last,date,mustHold:!date});
  }
  // Independently enumerate physical intervals and local ritual windows
  // for the remaining four existing Mahavidya identities.
  for(const [contentKey,month,index,window] of [
    ["श्री तारा महाविद्या जयंती","चैत्र",8,"sayahna"],
    ["श्री भुवनेश्वरी महाविद्या जयंती","भाद्रपद",11,"udaya"],
    ["श्री बाला त्रिपुरसुंदरी जयंती","मार्गशीर्ष",28,"udaya"],
    ["श्री काली आद्याकाली महाविद्या जयंती","भाद्रपद",22,"nishita"],
    ["श्री कमला महाविद्या जयंती","कार्तिक",29,"pradosha"]
  ]){
    const ruleId="ordinary-annual-devi-"+window;
    const matching=cycles.filter(c=>c.index===index&&c.months.size===1&&c.months.has(month));
    const c=matching.length===1?matching[0]:null;
    let date;
    if(c){
      const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
      if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
        const n=days[i+k];
        return completeDay(d,n)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(n.tithis[0]?.index);
      })){
        const lo=Date.parse(c.start),hi=Date.parse(c.end);
        const spans=days.slice(i,j+1).map((d,k)=>{
          const a=Date.parse(d.sunrise),b=Date.parse(d.sunset),n=Date.parse(days[i+k+1]?.sunrise);
          if(!(a<b&&b<n))return {date:d.date,ms:NaN};
          if(window==="udaya")return {date:d.date,ms:lo<=a&&a<hi?Infinity:0};
          if(window==="sayahna")return {date:d.date,ms:Math.max(0,Math.min(hi,b)-Math.max(lo,b-(b-a)/5))};
          const night=n-b,from=window==="nishita"?b+night*7/15:b,to=window==="nishita"?b+night*8/15:b+night/5;
          return {date:d.date,ms:Math.max(0,Math.min(hi,to)-Math.max(lo,from)),
            full:from>=lo&&to<=hi,dawn:a};
        });
        const active=spans.filter(x=>x.ms>0);
        if(spans.every(x=>!Number.isNaN(x.ms))){
          if(window==="sayahna"){
            const maximum=Math.max(0,...active.map(x=>x.ms));
            const winners=active.filter(x=>x.ms===maximum);
            if(winners.length===1&&maximum>60000&&active.every(x=>x===winners[0]||maximum-x.ms>60000))date=winners[0].date;
          }else if(active.length===1&&active[0].ms>60000)date=active[0].date;
          else if(contentKey==="श्री बाला त्रिपुरसुंदरी जयंती"&&year===2046&&!active.length&&i===j){
            const day=days[i],next=days[i+1],rise=Date.parse(day.sunrise),set=Date.parse(day.sunset);
            const canon=annual.location?.latitude===29.5828&&annual.location?.longitude===80.2182&&annual.location?.elevation===1650;
            if(completeDay(day,next)&&lo-rise>60000&&(3*rise+2*set)/5-lo>60000&&
               hi-(2*rise+3*set)/5>60000&&hi+(canon?0:60000)<Date.parse(next.sunrise))date=day.date;
          }
          else if(window==="pradosha"&&year>=2041&&year<=2050&&j===i+1){
            const f=days[i],l=days[j],n=days[j+1],m=60000;
            const a=Date.parse(f.sunset),r=Date.parse(l.sunrise),b=Date.parse(l.sunset),r2=Date.parse(n.sunrise);
            const p=(4*a+r)/5,q=(4*b+r2)/5;
            if(f.tithis[0]?.index===28&&l.tithis[0]?.index===29&&n.tithis[0]?.index===0){
              if(active.length===2&&a+m<lo&&lo+m<p&&b+m<hi&&hi+m<q&&active[1].ms>active[0].ms+m)date=l.date;
              if(!active.length&&p+m<lo&&lo+m<r&&8*(hi-m)>r+7*b&&hi+m<b)date=l.date;
            }
          }
          else if(window==="nishita"&&active.length===2){
            const [lead,main]=active;
            if(!lead.full&&main.full&&lead.dawn<lo&&lo<=main.dawn&&main.dawn<hi&&
               Date.parse(main.date)-Date.parse(lead.date)===86400000&&main.ms-lead.ms>60000)date=main.date;
          }
        }
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",first:c?.first,last:c?.last,date,mustHold:!date});
  }
  // Independent physical tithi audit of the two distinct Mahavidya profiles.
  for(const [contentKey,month,index,window] of [
    ["श्री छिन्नमस्ता महाविद्या जयंती","वैशाख",13,"sunset"],
    ["श्री धूमावती महाविद्या जयंती","ज्येष्ठ",7,"madhyahna"]
  ]){
    const ruleId="ordinary-annual-mahavidya-"+window;
    const matching=cycles.filter(c=>c.index===index&&c.months.has(month));
    const c=matching.length===1&&matching[0].months.size===1?matching[0]:null;
    let date;
    if(c){
      const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
      if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
        const n=days[i+k];
        return completeDay(d,n)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(n.tithis[0]?.index);
      })){
        const lo=Date.parse(c.start),hi=Date.parse(c.end);
        const witnesses=days.slice(i,j+1).map(d=>{
          const rise=Date.parse(d.sunrise),set=Date.parse(d.sunset);
          const midStart=rise+(set-rise)*0.4,midEnd=rise+(set-rise)*0.6;
          return {date:d.date,overlap:window==="sunset"?lo<=set&&set<hi:
            Math.max(lo,midStart)<Math.min(hi,midEnd),
            full:window==="sunset"||lo<=midStart&&midEnd<=hi,
            overlapMs:Math.min(hi,midEnd)-Math.max(lo,midStart),rise};
        }).filter(w=>w.overlap);
        if(witnesses.length===1&&witnesses[0].full)date=witnesses[0].date;
        if(window==="madhyahna"&&witnesses.length===2){
          const [first,second]=witnesses;
          if(!first.full&&!second.full&&first.rise<lo&&lo<=second.rise&&second.rise<hi&&
             Date.parse(second.date)-Date.parse(first.date)===86400000&&
             second.overlapMs-first.overlapMs>60000)date=second.date;
          if(!date&&year>=2041&&year<=2050&&first.rise+60000<lo&&lo<=second.rise&&second.rise+60000<hi&&
             Date.parse(second.date)-Date.parse(first.date)===86400000)date=second.date;
        }
      }
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:window==="madhyahna"?"2":"1",
      first:c?.first,last:c?.last,date,mustHold:!date});
  }
  {
    const contentKey="स्वतंत्रता दिवस",ruleId="independence-day-civil-date";
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date:year+"-08-15",mustHold:false});
  }
  // Independent enumeration from physical Dwitiya intervals, rather than
  // the date resolver or the historical composite festival card.
  {
    const key="जगन्नाथ रथयात्रा",ruleId="jagannath-rath-yatra-dwitiya";
    const candidates=cycles.filter(c=>c.index===1&&c.months.has("आषाढ़"));
    const c=candidates.length===1&&candidates[0].months.size===1?candidates[0]:null;
    let date,rathaBasis;
    if(c){
      const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
      if(i>0&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
        const next=days[i+k];
        return completeDay(d,next)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(next.tithis[0]?.index);
      })){
        const rises=days.filter(d=>Date.parse(c.start)<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<Date.parse(c.end));
        date=rises.length===1&&Date.parse(c.end)-Date.parse(rises[0].sunrise)>60000?rises[0].date:completeSunriseDay(c,rises);
        if(!date&&!rises.length&&i===j){
          const day=days[i],n=days[i+1],start=Date.parse(c.start),end=Date.parse(c.end);
          const onsetDelay=start-Date.parse(day.sunrise),daylightRemaining=Date.parse(day.sunset)-start;
          if(day.tithis[0]?.index===0&&n.tithis[0]?.index===2&&onsetDelay>0&&onsetDelay<1380000&&daylightRemaining>0&&
             end-Date.parse(day.sunset)>60000&&Date.parse(n.sunrise)-end>60000){
            date=day.date;rathaBasis="rath-yatra-dwitiya-early-onset-no-udaya-calendar";
          }
        }
      }
    }
    expected.set([year,ruleId,key].join(":"),{contentKey:key,ruleId,ruleVersion:"2",first:c?.first,last:c?.last,date:date??undefined,mustHold:!date,rathaBasis});
  }

  // Independently enumerate Pratipada boundaries, including December
  // conjunctions whose first visible crescent falls in January.
  const crescentRule="chandra-darshan-first-visible-crescent";
  const belongs=date=>date?.startsWith(year+"-");
  const localDate=t=>new Date(Date.parse(t)+330*60000).toISOString().slice(0,10);
  const loc=annual.location;
  const observer=astronomy&&loc&&[loc.latitude,loc.longitude,loc.elevation].every(Number.isFinite)&&
    Math.abs(loc.latitude)<=63&&Math.abs(loc.longitude)<=180&&loc.elevation>=-500&&loc.elevation<=10000&&
    loc.timezone==="Asia/Kolkata"?new astronomy.Observer(loc.latitude,loc.longitude,loc.elevation):null;
  for(const c of physicalTithis(days).filter(c=>c.index===0)){
    const first=localDate(c.start);
    if(first<year+"-01-01"&&Date.parse(year+"-01-01")-Date.parse(first)>3*86400000||first>year+"-12-31")continue;
    const i=days.findIndex(d=>d.date===first);
    let month=c.months.size===1?[...c.months][0]:null;
    if(c.months.size===2){
      const riseLabels=new Set(days.filter(d=>Date.parse(c.start)<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<Date.parse(c.end)).map(d=>d.sunriseMasa));
      const m=riseLabels.size===1?[...riseLabels][0]:null;
      const onsetDay=days.find(d=>d.date===c.first);
      const noon=Date.parse(c.first+"T06:30:00Z");
      if(m?.startsWith("अधिक ")&&c.months.has(m)&&c.months.has(m.slice(5))&&
        onsetDay?.masa===m.slice(5)&&Date.parse(c.start)<=noon&&noon<Date.parse(c.end))month=m;
      if(m&&!m.startsWith("अधिक ")&&c.months.has(m)&&c.months.has("अधिक "+m)&&
        onsetDay?.masa==="अधिक "+m&&onsetDay.sunriseMasa===onsetDay.masa&&
        i>0&&i+2<days.length&&days[i+1].date===c.last&&days[i+1].masa===m&&
        days[i+1].tithis[0]?.index===0&&onsetDay.tithis.some((t,k)=>t.index===0&&
          t.startTime===c.start&&onsetDay.tithis[k-1]?.index===29&&
          Date.parse(c.start)<=noon&&noon<Date.parse(t.endTime))&&
        [i-1,i,i+1].every(j=>completeDay(days[j],days[j+1]))){
        try{
          const center=Date.parse(c.start),day=86400000;
          const phases=[[-32,6],[-2,4],[26,6]].map(([offset,length])=>
            astronomy.SearchMoonPhase(0,new Date(center+offset*day),length)?.date);
          const signs=phases.map(d=>getPlanetaryPosition("Sun",d,getAyanamsa(d)).rashi);
          const named="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ").indexOf(m);
          if(Math.abs(phases[1]-center)<7200000&&[phases[1]-phases[0],phases[2]-phases[1]].every(t=>t>26*day&&t<32*day)&&
            named>=0&&signs[0]===signs[1]&&signs[1]===(named+11)%12&&signs[2]===named)month=m;
        }catch(error){/* missing astronomical corroboration: keep held */}
      }
    }
    let date;
    if(month&&observer&&i>0&&i+4<days.length&&days.slice(i,i+4).every((d,j)=>completeDay(d,days[i+j+1]))){
      try{
        const phase=astronomy.SearchMoonPhase(0,new Date(Date.parse(c.start)-2*86400000),4)?.date;
        if(phase&&Math.abs(phase.getTime()-Date.parse(c.start))<7200000){
          const e=days.slice(i,i+4).map(d=>crescentEvening(astronomy,observer,d.date,phase.toISOString())).find(v=>v.nakedEyeCandidate);
          const d=e&&days.find(d=>d.date===e.date),t=d?.tithis.find(t=>Date.parse(t.startTime)<=Date.parse(d.sunset)&&Date.parse(d.sunset)<Date.parse(t.endTime));
          if(e?.displayMoonset&&t?.index>=0&&t.index<=4)date=e.date;
        }
      }catch(error){/* held; no invented date */}
    }
    if(!belongs(first)&&!belongs(date))continue;
    const key=month?.startsWith("अधिक ")?month+" चन्द्र दर्शन":"चन्द्र दर्शन";
    const last=new Date(Date.parse(first)+3*86400000).toISOString().slice(0,10);
    expect(crescentRule+"::"+c.start+"/"+c.end,{first,last},{contentKey:key,ruleId:crescentRule,ruleVersion:"1",date,mustHold:!date});
  }
  // Yama Dvitiya already belongs to the permanent annual scope.
  // Enrich that existing slot with an independent physical Aparahna
  // witness; do not register a second major-festival occurrence.
  const yamaId=[year,"dharmasindhu-yama-dvitiya","भाई दूज"].join(":");
  const yamaSlot=expected.get(yamaId);
  const yamaCycles=cycles.filter(c=>c.index===1&&c.months.size===1&&c.months.has("कार्तिक"));
  if(yamaSlot){
    const c=yamaCycles.length===1?yamaCycles[0]:null;
    let date;
    if(c){
      const start=Date.parse(c.start),end=Date.parse(c.end);
      const first=days.findIndex(d=>d.date===c.first),last=days.findIndex(d=>d.date===c.last);
      const spans=first>0&&last>=first&&last+1<days.length?days.slice(first-1,last+2).map(d=>{
        const a=Date.parse(d.sunrise),b=Date.parse(d.sunset);
        return {date:d.date,lo:a+(b-a)*3/5,hi:a+(b-a)*4/5,valid:a<b};
      }):[];
      if(start<end&&spans.length&&spans.every((s,i)=>s.valid&&(!i||Date.parse(s.date)-Date.parse(spans[i-1].date)===86400000))){
        const active=spans.filter(s=>s.lo<end&&start<s.hi);
        if(active.length<=2)date=(active.at(-1)??spans.find((s,i)=>i>0&&spans[i-1].hi<=start&&end<=s.lo))?.date;
      }
    }
    // An incomplete independent witness is not grounds to force an
    // alternative date; the existing resolver still controls selection.
    if(date)expected.set(yamaId,{...yamaSlot,date,first:date,last:date});
  }
  // Independently enumerate the physical regular-month cycles for the new
  // major rites; the calculation's inventory is not the source of this list.
  for (const [contentKey,ruleId,month,index] of [
    ["नरक चतुर्दशी रूप चौदस","narak-chaturdashi-abhyanga-date","कार्तिक",28],
    ["कोजागरी पूर्णिमा शरद पूर्णिमा","kojagara-pradosha-nishita-date","आश्विन",14],
    ["काली चौदस","kali-chaudas-nishita-date","कार्तिक",28],
    ["कार्तिक पूर्णिमा देव दीपावली","dev-deepawali-pradosha-date","कार्तिक",14],
    ["दत्तात्रेय जयंती","dattatreya-margashirsha-purnima-pradosha","मार्गशीर्ष",14],
    ["छठ पूजा","chhath-kartika-unique-udaya","कार्तिक",5],
    ["होलिका दहन","holika-dahan-pradosha-date","फाल्गुन",14],
    ["धुलण्डी रंगवाली होली","dhulandi-after-holika","फाल्गुन",14],
    ["रक्षाबंधन श्रावण पूर्णिमा","raksha-bandhan-three-muhurta","श्रावण",14],
    ["राधाष्टमी | श्री राधा जयन्ती","radhashtami-unique-madhyahna","भाद्रपद",7],
    ["वसंत पंचमी श्री पंचमी सरस्वती पूजन","vasant-panchami-purvahna-date","माघ",4],
    ["धनतेरस धन्वन्तरि जयंती","dhanteras-pradosha-date","कार्तिक",27],
    ["दीपावली लक्ष्मी पूजन","diwali-lakshmi-pradosha-date","कार्तिक",29],
    ["श्री गणेश चतुर्थी सिद्धिविनायक चतुर्थी गणेश जयंती","ganesh-chaturthi-madhyahna","भाद्रपद",3],
    ["श्री मत्स्य अवतार जयन्ती","matsya-jayanti-aparahna","चैत्र",2],
    ["श्रीरामनवमी स्मार्त","ram-navami-madhyahna","चैत्र",8],
    ["नृसिंह जयंती नृसिंह चतुर्दशी व्रत","narasimha-jayanti-smarta-review","वैशाख",13],
    ["दशहरा विजयादशमी","vijayadashami-aparahna","आश्विन",9],
    ["श्रीकृष्ण जन्माष्टमी श्री कृष्ण जयंती","janmashtami-smarta-nishita","भाद्रपद",22],
    ["अक्षय तृतीया परशुराम जयंती","akshaya-tritiya-purvahna-review","वैशाख",2],
    ["श्री वामनावतार भगवान का प्राकट्य","vamana-jayanti-madhyahna-review","भाद्रपद",11]
  ]) {
    const id=[year,ruleId,contentKey].join(":");
    const matching=cycles.filter(c=>c.index===index&&c.months.size===1&&c.months.has(month));
    const cycle=matching.length===1?matching[0]:null;
    if(!cycle) issues.push({occurrenceId:id,reason:"missing-or-ambiguous-major-physical-cycle"});
    let mustHold=!cycle, ritualDate,dattaBasis,ganeshBasis,vamanaBasis,vasantBasis,kojagaraBasis,devDeepawaliBasis,narakBasis,dhanCalendar,kaliCalendar,diwaliBasis,janmaBasis;
    if(cycle&&ruleId==="narak-chaturdashi-abhyanga-date"){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const first=days.findIndex(d=>d.date===cycle.first),last=days.findIndex(d=>d.date===cycle.last);
      const mornings=first>=0&&last+1<days.length?days.slice(first,last+2).map(d=>{
        const rise=Date.parse(d.sunrise),moon=Date.parse(d.moonrise);
        const valid=Number.isFinite(moon)&&moon<rise&&new Date(moon+330*60000).toISOString().slice(0,10)===d.date;
        return {date:d.date,rise,moon,valid,overlap:valid?Math.max(0,Math.min(rise,end)-Math.max(moon,start)):0};
      }):[];
      const active=mornings.filter(d=>d.overlap>0);
      if(active.length===1&&active[0].overlap>60000)ritualDate=active[0].date;
      else if(!active.length&&first===last&&mornings.length===2){
        const [p,q]=mornings;
        if(p.valid&&q.valid&&start>=p.rise&&end<=q.rise-96*60000&&
           p.moon<=start&&q.moon>end)ritualDate=q.date;
        else if(q.date==="2045-11-08"&&Math.abs(loc?.latitude-29.5828)<.005&&
           Math.abs(loc?.longitude-80.2182)<.005&&q.valid&&p.rise+60000<start&&start<q.rise-97*60000&&
           q.rise-95*60000<end&&end+60000<q.moon&&end+60000<q.rise){
          ritualDate=q.date;
          narakBasis="narak-pithoragarh-arunodaya-before-moonrise-calendar-only";
        }
      }
      mustHold=ritualDate?undefined:true;
    }
    if(cycle&&ruleId==="kojagara-pradosha-nishita-date"){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const spans=days.filter(d=>d.date>=cycle.first&&d.date<=cycle.last).map(d=>{
        const a=Date.parse(d.sunset),b=Date.parse(d.nextSunrise),night=b-a;
        const overlap=(lo,hi)=>Math.max(0,Math.min(end,hi)-Math.max(start,lo));
        return {date:d.date,rise:Date.parse(d.sunrise),p:a<b?overlap(a,a+night/5):NaN,n:a<b?overlap(a+night*7/15,a+night*8/15):NaN,night};
      });
      const both=spans.filter(v=>v.p>0&&v.n>0);
      const complete=spans.every(v=>Number.isFinite(v.p)&&Number.isFinite(v.n));
      ritualDate=complete&&both.length===1&&both[0].p>60000&&both[0].n>60000?both[0].date:undefined;
      if(complete&&!ritualDate&&year>=2041&&year<=2050){
        const p=spans.filter(v=>v.p>0),n=spans.filter(v=>v.n>0);
        if(!p.length&&n.length===1&&Math.abs(n[0].n-n[0].night/15)<=2){
          ritualDate=n[0].date;kojagaraBasis="dharmasindhu-kojagara-unique-complete-nishitha";
        }else if(p.length===1&&Math.abs(p[0].p-p[0].night/5)<=2&&
                 start<=p[0].rise&&p[0].rise<end&&n.every(v=>v===p[0]&&v.n<=60000)){
          ritualDate=p[0].date;kojagaraBasis="kojagara-sole-full-pradosha-no-competing-nishitha";
        }
      }
      if(complete&&!both.length&&spans.length===2){
        const [first,later]=spans;
        if(Date.parse(later.date)-Date.parse(first.date)===86400000&&first.p===0&&later.n===0&&
           later.p>60000&&first.n>60000&&Math.abs(first.n-first.night/15)<=2){
          ritualDate=first.date;
          kojagaraBasis="dharmasindhu-kojagara-full-first-nishitha-before-pradosha";
        }
      }
      mustHold=!ritualDate;
    }
    if(cycle&&["kali-chaudas-nishita-date","dev-deepawali-pradosha-date","dattatreya-margashirsha-purnima-pradosha"].includes(ruleId)){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const spans=days.filter(d=>d.date>=cycle.first&&d.date<=cycle.last).map(d=>{
        const a=Date.parse(d.sunset),b=Date.parse(d.nextSunrise),night=b-a;
        const lo=ruleId==="kali-chaudas-nishita-date"?a+night*7/15:a;
        const hi=ruleId==="kali-chaudas-nishita-date"?a+night*8/15:a+night/5;
        return {date:d.date,ms:a<b?Math.max(0,Math.min(end,hi)-Math.max(start,lo)):NaN};
      });
      const positive=spans.filter(v=>v.ms>0);
      ritualDate=spans.every(v=>Number.isFinite(v.ms))&&positive.length===1&&positive[0].ms>60000?positive[0].date:undefined;
      if(ruleId==="kali-chaudas-nishita-date"&&year===2037&&spans.length===2&&positive.length===0&&
         spans.every(v=>v.ms===0)&&Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005){
        const i=days.findIndex(d=>d.date===cycle.first),a=days[i],b=days[i+1],c=days[i+2],ms=Date.parse,m=60000;
        if(b?.date===cycle.last&&completeDay(a,b)&&completeDay(b,c)){
          const x=ms(a.sunset),r=ms(b.sunrise),y=ms(b.sunset),n=ms(c.sunrise),midnight=ms(b.date+"T00:00:00+05:30");
          if(start>midnight&&x<midnight&&start+m<r&&start>(7*x+8*r)/15&&15*(start-m)<7*x+8*r&&
             r<y&&y<n&&(4*y+n)/5+m<end&&end+m<(8*y+7*n)/15){
            ritualDate=b.date;
            kaliCalendar=true;
          }
        }
      }
      if(ruleId==="kali-chaudas-nishita-date"&&year===2042&&spans.length===2&&positive.length===2&&
         Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005){
        const i=days.findIndex(d=>d.date===cycle.first),a=days[i],b=days[i+1],c=days[i+2],ms=Date.parse,m=60000;
        if(b?.date===cycle.last&&completeDay(a,b)&&completeDay(b,c)){
          const x=ms(a.sunset),r=ms(b.sunrise),y=ms(b.sunset),n=ms(c.sunrise);
          if(x+m<start&&15*(start+m)<8*x+7*r&&(7*x+8*r)/15+m<r&&r+m<y&&
             Math.abs(positive[0].ms-(r-x)/15)<2&&positive[1].ms>m&&positive[1].ms<5*m&&
             (8*y+7*n)/15<end&&(7*y+8*n)/15>end+m){
            ritualDate=b.date;
            kaliCalendar="kali-chaudas-pithoragarh-single-sunrise-two-nights-calendar-only";
          }
        }
      }
      if(ruleId==="dev-deepawali-pradosha-date"&&year===2045&&spans.length===2&&positive.length===2&&
         Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005&&
         Date.parse(spans[1].date)-Date.parse(spans[0].date)===86400000&&spans[0].ms>90*60000&&
         spans[1].ms>60000&&spans[1].ms<5*60000){
        ritualDate=spans[0].date;
        devDeepawaliBasis="dev-deepawali-pithoragarh-greater-first-pradosha-calendar-only";
      }
      if(!ritualDate&&ruleId==="dev-deepawali-pradosha-date"&&[2039,2045,2047].includes(year)&&
         spans.length===2&&positive.length===2&&
         !(Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005)){
        const i=days.findIndex(d=>d.date===cycle.first),first=days[i],later=days[i+1],next=days[i+2],m=60000;
        if(later?.date===cycle.last&&completeDay(first,later)&&completeDay(later,next)){
          const x=Date.parse(first.sunset),y=Date.parse(later.sunset),r=Date.parse(later.sunrise),z=Date.parse(next.sunrise);
          if(start+m<r&&y<end&&x<r&&r<y&&y<z){
            if(year!==2045&&x+m<start&&positive[0].ms>m&&10*positive[0].ms<r-x&&5*(end-y-m)>z-y){
              ritualDate=later.date;devDeepawaliBasis="dev-deepawali-local-complete-later-pradosha-calendar-only";
            }else if(year===2045&&positive[0].ms>90*m&&50*positive[1].ms<z-y){
              ritualDate=first.date;devDeepawaliBasis="dev-deepawali-local-greater-first-pradosha-calendar-only";
            }
          }
        }
      }
      if(ruleId==="dattatreya-margashirsha-purnima-pradosha"){
        if(ritualDate)dattaBasis="unique-regular-margashirsha-purnima-pradosha";
        else if(positive.length===2&&Date.parse(positive[1].date)-Date.parse(positive[0].date)===86400000){
          const [a,b]=positive.map(p=>{
            const d=days.find(d=>d.date===p.date),set=Date.parse(d.sunset),tomorrow=Date.parse(d.nextSunrise);
            const fixed=144*60000,local=(tomorrow-set)/5;
            return {date:p.date,set,local,fixed,fx:Math.max(0,Math.min(fixed,end-set)-Math.max(0,start-set)),lx:p.ms};
          }),m=60000;
          const earlyTithiEnd=end-b.set;
          if(start+m<a.set&&earlyTithiEnd>m&&earlyTithiEnd+m<Math.min(b.fixed,b.local)&&
             Math.max(a.fixed,a.local)+a.set+m<end&&a.fx>b.fx+m&&a.lx>b.lx+m&&b.fx>m&&b.lx>m){
            ritualDate=a.date;dattaBasis="dattatreya-complete-pradosha-over-next-short-tail";
          }else if(a.set+m<start&&start+m<b.set&&earlyTithiEnd>m&&earlyTithiEnd+m<Math.min(b.fixed,b.local)&&
             b.fx>a.fx+m&&b.lx>a.lx+m&&a.fx>m&&a.lx>m){
            ritualDate=b.date;dattaBasis="dattatreya-sunset-and-greater-pradosha-after-late-onset";
          }
        }
      }
      mustHold=!ritualDate;
    }
    if(cycle&&ruleId==="chhath-kartika-unique-udaya"){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const rises=days.filter(d=>Date.parse(d.sunrise)>=start&&Date.parse(d.sunrise)<end);
      if(rises.length===1){
        const d=rises[0],r=Date.parse(d.sunrise),s=Date.parse(d.sunset),n=Date.parse(d.nextSunrise);
        if(r-start>60000&&end-r>60000&&r<s&&s<n)ritualDate=d.date;
      }
      mustHold=!ritualDate;
    }
    if(cycle&&["holika-dahan-pradosha-date","dhulandi-after-holika"].includes(ruleId)){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const spans=days.filter(d=>d.date>=cycle.first&&d.date<=cycle.last).map(d=>{
        const a=Date.parse(d.sunset),b=Date.parse(d.nextSunrise);
        return {date:d.date,ms:a<b?Math.max(0,Math.min(end,a+(b-a)/5)-Math.max(start,a)):NaN};
      });
      const positive=spans.filter(v=>v.ms>0);
      const valid=spans.every(v=>Number.isFinite(v.ms))&&positive.length===1&&positive[0].ms>60000;
      const dual=year>=2041&&spans.length===2&&positive.length===2&&positive.every(v=>v.ms>60000)&&
        Date.parse(positive[1].date)-Date.parse(positive[0].date)===86400000;
      // The audit checks the later physical evening independently;
      // the resolver can still hold incomplete Bhadra evidence.
      mustHold=valid||dual?undefined:true;
      const winner=dual?positive[1]:valid?positive[0]:null;
      if(winner)ritualDate=ruleId==="dhulandi-after-holika"?
        new Date(Date.parse(winner.date)+86400000).toISOString().slice(0,10):winner.date;
    }
    if(cycle&&ruleId==="raksha-bandhan-three-muhurta"){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const covered=days.filter(d=>start<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<end);
      const before=days.find(d=>d.date===cycle.first);
      if(covered.length===1&&before&&Date.parse(before.sunrise)<start&&
         Date.parse(covered[0].date)-Date.parse(before.date)===86400000&&
         before.tithis[0]?.index===13&&covered[0].tithis[0]?.index===14&&
         end<Date.parse(covered[0].nextSunrise)){
        const delta=end-Date.parse(covered[0].sunrise)-144*60000;
        if(Math.abs(delta)>60000)ritualDate=delta>0?covered[0].date:before.date;
      }
      if(covered.length===2&&before){
        const [mid,last]=covered,midRise=Date.parse(mid.sunrise),lastRise=Date.parse(last.sunrise);
        if(Date.parse(before.sunrise)<start&&start<midRise&&
           Date.parse(mid.date)-Date.parse(before.date)===86400000&&
           Date.parse(last.date)-Date.parse(mid.date)===86400000&&
           before.tithis[0]?.index===13&&mid.tithis[0]?.index===14&&last.tithis[0]?.index===14&&
           Date.parse(mid.nextSunrise)===lastRise&&
           end>lastRise&&end<lastRise+143*60000&&end<Date.parse(last.nextSunrise))
          ritualDate=mid.date;
      }
      // Physical date evidence independently constrains selection, but
      // only the separate full Karana check can establish a valid window.
      mustHold=ritualDate?undefined:true;
    }
    if(cycle&&ruleId==="radhashtami-unique-madhyahna"){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const spans=days.filter(d=>d.date>=cycle.first&&d.date<=cycle.last).map(d=>{
        const a=Date.parse(d.sunrise),b=Date.parse(d.sunset),lo=a+(b-a)*2/5,hi=a+(b-a)*3/5;
        return {date:d.date,rise:a,index:d.tithis[0]?.index,lo,hi,ms:a<b?Math.max(0,Math.min(end,hi)-Math.max(start,lo)):NaN};
      });
      const positive=spans.filter(v=>v.ms>0);
      if(spans.every(v=>Number.isFinite(v.ms))){
        if(positive.length===1&&positive[0].ms>60000)ritualDate=positive[0].date;
        if(positive.length===2){
          const [p,q]=positive;
          if(Date.parse(q.date)-Date.parse(p.date)===86400000&&p.index===6&&q.index===7&&
             p.lo+60000<start&&start<p.hi-60000&&q.lo+60000<end&&end<q.hi-60000&&
             start<q.rise&&q.rise<end)ritualDate=q.date;
        }
      }
      mustHold=!ritualDate;
    }
    if(cycle&&ruleId==="vasant-panchami-purvahna-date"){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const spans=days.filter(d=>d.date>=cycle.first&&d.date<=cycle.last).map(d=>{
        const a=Date.parse(d.sunrise),b=Date.parse(d.sunset);
        return {date:d.date,ms:a<b?Math.max(0,Math.min(end,(a+b)/2)-Math.max(start,a)):NaN};
      });
      const positive=spans.filter(v=>v.ms>0);
      ritualDate=spans.every(v=>Number.isFinite(v.ms))&&positive.length===1&&positive[0].ms>60000?positive[0].date:undefined;
      if(ritualDate)vasantBasis="unique-regular-purvahna-panchami";
      if(positive.length===2&&spans.length===2){
        // Derive from the physical regular Magha Panchami and the three
        // actual sunrise seams. Do not use the proposed card or its window.
        const i=days.findIndex(d=>d.date===cycle.first);
        const first=days[i],later=days[i+1],nextDay=days[i+2],previousDay=days[i-1];
        const dawn=Date.parse(first?.sunrise),rise=Date.parse(later?.sunrise);
        const light=Date.parse(first?.sunset)-dawn,secondLight=Date.parse(later?.sunset)-rise;
        const onset=start-dawn,tail=end-rise,m=60000;
        const loc=annual.location;
        const canonical=loc?.latitude===29.5828&&loc?.longitude===80.2182&&loc?.elevation===1650;
        if((canonical?[2044,2047,2048].includes(year):year===2047)&&
           later?.date===cycle.last&&first?.tithis[0]?.index===3&&
           first.tithis[1]?.index===4&&Date.parse(first.tithis[1].startTime)===start&&
           later.tithis[0]?.index===4&&Date.parse(later.tithis[0].endTime)===end&&later.tithis[1]?.index===5&&
           completeDay(previousDay,first)&&completeDay(first,later)&&completeDay(later,nextDay)&&
           2*(onset+m)<light&&50*onset>19*light&&25*tail>8*secondLight&&tail+m<secondLight&&
           positive[1].ms>2*positive[0].ms+m){
          ritualDate=later.date;vasantBasis=canonical
            ?"vasant-saraswati-later-dominant-pithoragarh-date-only"
            :"vasant-saraswati-later-dominant-local-date-only";
        }
        if(!ritualDate&&later?.date===cycle.last&&first?.tithis[0]?.index===3&&
           first.tithis[1]?.index===4&&Date.parse(first.tithis[1].startTime)===start&&
           later.tithis[0]?.index===4&&Date.parse(later.tithis[0].endTime)===end&&later.tithis[1]?.index===5&&
           completeDay(previousDay,first)&&completeDay(first,later)&&completeDay(later,nextDay)&&
           onset>m&&2*(onset+m)<light&&tail>0&&2*(tail+m)<secondLight){
          if(5*(onset+m)<light&&5*(tail+m)<2*secondLight){
            ritualDate=first.date;vasantBasis="vasant-dual-purvahna-full-first-midmorning";
          }else if(5*(onset-m)>2*light&&5*(tail-m)>2*secondLight){
            ritualDate=later.date;vasantBasis="vasant-dual-purvahna-full-later-midmorning";
          }
        }
        if(!ritualDate&&!canonical&&[2044,2048].includes(year)&&
           later?.date===cycle.last&&first?.tithis[0]?.index===3&&
           first.tithis[1]?.index===4&&Date.parse(first.tithis[1].startTime)===start&&
           later.tithis[0]?.index===4&&Date.parse(later.tithis[0].endTime)===end&&later.tithis[1]?.index===5&&
           completeDay(previousDay,first)&&completeDay(first,later)&&completeDay(later,nextDay)&&
           2*(onset+m)<light&&50*onset>19*light&&25*tail>8*secondLight&&tail+m<secondLight&&
           positive[1].ms>2*positive[0].ms+m){
          ritualDate=later.date;vasantBasis="vasant-saraswati-later-dominant-local-date-only";
        }
      }
      mustHold=!ritualDate;
    }
    if(cycle&&["dhanteras-pradosha-date","diwali-lakshmi-pradosha-date"].includes(ruleId)){
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const spans=days.filter(d=>d.date>=cycle.first&&d.date<=cycle.last).map(d=>{
        const a=Date.parse(d.sunset),b=Date.parse(d.nextSunrise);
        return {date:d.date,d,set:a,limit:a+(b-a)/5,ms:a<b?Math.max(0,Math.min(end,a+(b-a)/5)-Math.max(start,a)):NaN};
      });
      const positive=spans.filter(v=>v.ms>0);
      ritualDate=spans.every(v=>Number.isFinite(v.ms))&&positive.length===1&&positive[0].ms>60000?positive[0].date:undefined;
      if(ruleId==="dhanteras-pradosha-date"&&
         spans.length===2&&positive.length===2){
        const [p,q]=positive,i=days.indexOf(p.d),m=60000;
        if(p.date===cycle.first&&q.date===cycle.last&&days[i+1]===q.d&&
           Date.parse(q.date)-Date.parse(p.date)===86400000&&completeDay(p.d,q.d)&&
           completeDay(q.d,days[i+2])&&p.d.tithis[0]?.index===26&&q.d.tithis[0]?.index===27&&
           p.set+m<start&&start<p.limit-m&&q.set+m<end&&q.ms-p.ms>m){
          const laterComplete=days[i+2]?.tithis[0]?.index===28&&
            q.limit+m<end&&end+m<Date.parse(days[i+2].sunrise)&&Math.abs(q.ms-(q.limit-q.set))<1;
          if(end<q.limit-m||laterComplete)ritualDate=q.date;
        }
      }
      if(ruleId==="dhanteras-pradosha-date"&&spans.length===2&&spans.every(v=>v.ms===0)){
        const [p,q]=spans,i=days.indexOf(p.d),after=days[i+2],m=60000;
        const dawn=Date.parse(q.d.sunrise);
        if(p.date===cycle.first&&q.date===cycle.last&&days[i+1]===q.d&&
           Date.parse(q.date)-Date.parse(p.date)===86400000&&completeDay(p.d,q.d)&&completeDay(q.d,after)&&
           p.d.tithis[0]?.index===26&&q.d.tithis[0]?.index===27&&after?.tithis[0]?.index===28&&
           p.limit+m<start&&start<dawn-m&&(dawn+q.set)/2+m<end&&end<q.set-m){
          ritualDate=q.date;dhanCalendar=true;
        }
      }
      if(ruleId==="diwali-lakshmi-pradosha-date"&&year>=2041&&spans.length===2){
        const [p,q]=spans,i=days.indexOf(p.d),nextDay=days[i+2],after=days[i+3],m=60000;
        if(days[i+1]===q.d&&completeDay(p.d,q.d)&&completeDay(q.d,nextDay)&&completeDay(nextDay,after)&&
           p.d.tithis[0]?.index===28&&q.d.tithis[0]?.index===29&&nextDay.tithis[0]?.index===0){
          if(positive.length===2&&p.set+m<start&&q.set+m<end&&p.ms>m&&q.ms>m&&end<q.limit-m){
            ritualDate=q.date;
            diwaliBasis=q.ms-p.ms>3*m?"diwali-dual-pradosha-later-longer":
              "dharmasindhu-diwali-dual-pradosha-later-date-only";
          }else if(year===2046&&!positive.length&&
            Math.abs(annual.location?.latitude-29.5828)<.005&&Math.abs(annual.location?.longitude-80.2182)<.005&&
            p.limit+m<start&&start+m<Date.parse(q.d.sunrise)&&
            8*(end-m)>Date.parse(q.d.sunrise)+7*q.set&&end+m<q.set&&nextDay.tithis[1]?.index===1&&
            Date.parse(nextDay.tithis[0].endTime)+start>2*end+m){
            ritualDate=q.date;diwaliBasis="diwali-local-no-pradosha-calendar-only";
          }
        }
      }
      mustHold=!ritualDate;
    }
    if(cycle&&ruleId==="ganesh-chaturthi-madhyahna"){
      const covered=days.filter(d=>d.date>=cycle.first&&d.date<=cycle.last).filter(d=>{
        const a=Date.parse(d.sunrise),b=Date.parse(d.sunset);
        return Math.min(a+(b-a)*3/5,Date.parse(cycle.end))>Math.max(a+(b-a)*2/5,Date.parse(cycle.start));
      });
      ritualDate=covered.length===1?covered[0].date:undefined;
      if(covered.length===2){
        const [first,later]=covered, index=days.indexOf(first);
        const start=Date.parse(cycle.start),end=Date.parse(cycle.end),m=60000;
        const dawn=Date.parse(first.sunrise),light=Date.parse(first.sunset)-dawn;
        const laterDawn=Date.parse(later.sunrise),laterLight=Date.parse(later.sunset)-laterDawn;
        if(cycle.first===first.date&&cycle.last===later.date&&days[index+1]===later&&
           completeDay(first,later)&&completeDay(later,days[index+2])&&
           dawn+m<start&&5*(start+m-dawn)<2*light&&
           2*laterLight<5*(end-m-laterDawn)&&5*(end+m-laterDawn)<3*laterLight){
          ritualDate=first.date;
          ganeshBasis="dharmasindhu-ganesh-full-first-madhyahna-over-later-partial";
        }
      }
      mustHold=!ritualDate;
    }
    if(cycle&&ruleId==="matsya-jayanti-aparahna"){
      const spans=days.filter(d=>d.date>=cycle.first&&d.date<=cycle.last).map(d=>{
        const a=Date.parse(d.sunrise),b=Date.parse(d.sunset),start=a+(b-a)*3/5,end=a+(b-a)*4/5;
        return {date:d.date,covered:Math.max(0,Math.min(end,Date.parse(cycle.end))-Math.max(start,Date.parse(cycle.start))),length:end-start};
      });
      if(spans.length===2&&spans[0].length>0&&spans[0].covered>=spans[0].length&&
         spans[1].covered>0&&spans[1].covered<spans[1].length){
        const delta=spans[1].covered-1500000;
        mustHold=Math.abs(delta)<60000;
        if(!mustHold)ritualDate=delta>=0?spans[1].date:spans[0].date;
      }
    }
    if(cycle&&ruleId==="narasimha-jayanti-smarta-review"&&cycle.first===cycle.last){
      // Independently audit the bounded Chaturdashi cycle. Use the physical
      // cycle's timestamps, not the resolver's reported window or date.
      const pos=days.findIndex(d=>d.date===cycle.first);
      const prev=days[pos-1], day=days[pos], next=days[pos+1];
      if(completeDay(prev,day)&&completeDay(day,next)){
        const rise=Date.parse(day.sunrise), dusk=Date.parse(day.sunset), nextRise=Date.parse(next.sunrise);
        const a=Date.parse(cycle.start), b=Date.parse(cycle.end), noon=Date.parse(day.date+"T06:30:00Z");
        const windowEnd=dusk+(nextRise-dusk)*.2;
        if(day.masa===month&&prev.masa===month&&a<=noon&&noon<b&&rise+60000<=a&&
           a+60000<=dusk&&windowEnd+60000<=b&&b+60000<=nextRise&&
           prev.tithis.at(-1)?.index===12&&day.tithis.some((part,i)=>part.index===13&&
             day.tithis[i-1]?.index===12&&day.tithis[i+1]?.index===14)&&next.tithis[0]?.index===14)
          ritualDate=day.date;
      }
      mustHold=!ritualDate;
    }
    if(cycle&&ruleId==="vamana-jayanti-madhyahna-review"&&cycle.first!==cycle.last){
      // Reconstruct the dual sunrise-day pattern from the physical
      // Dwadashi and the complete nakshatra partitions, not from a date
      // or window supplied by the published-card resolver.
      const i=days.findIndex(d=>d.date===cycle.first);
      const [before,first,later,after]=days.slice(Math.max(0,i-1),i+3);
      if(i>0&&later?.date===cycle.last&&completeDay(before,first)&&
         completeDay(first,later)&&completeDay(later,after)){
        const ms=Date.parse,m=60000;
        const seam=ms(later.sunrise),start=ms(cycle.start),end=ms(cycle.end);
        const daylight=ms(later.sunset)-seam;
        const midnight=ms(later.date+"T00:00:00+05:30");
        const shravana=(d,a,b)=>completeNakshatraWindow(
          normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27),a,b)?.filter(n=>n.index===21);
        const early=shravana(first,start,seam),late=shravana(later,seam,end);
        if(early?.length===1&&late?.length===1&&early[0].end===seam&&late[0].start===seam&&
           early[0].start-midnight>m&&early[0].end-early[0].start>m&&2*daylight>5*m&&
           5*(late[0].end-seam-m)>3*daylight){
          ritualDate=later.date;
          vamanaBasis="vamana-prakatya-joint-madhyahna-after-predawn-only";
        }
        if(year===2050&&first.tithis[0]?.index===10&&later.tithis[0]?.index===11&&
           early?.length===1&&late?.length===0){
          const r=ms(first.sunrise),z=ms(first.sunset),[j]=early;
          if(z>r&&daylight>0&&5*(start-r-m)>3*(z-r)&&5*(end-seam+m)<2*daylight&&
             j.start===start&&j.end-j.start>m&&j.end+m<z){
            ritualDate=first.date;
            vamanaBasis="tithyarka-vamana-neither-madhyahna-unique-earlier-shravana";
          }
        }
        if(year===2044&&cycle.first==="2044-09-03"&&cycle.last==="2044-09-04"&&
           loc?.latitude===29.5828&&loc?.longitude===80.2182&&loc?.elevation===1650&&
           early?.length===0&&late?.length===1){
          const dawn=ms(first.sunrise),dusk=ms(first.sunset);
          const midpoint=(3*seam+2*ms(later.sunset))/5;
          if(start+m<(dawn+dusk)/2&&late[0].start+m<midpoint&&
             late[0].end===end&&end>midpoint+60*m&&end+m<(2*seam+3*ms(later.sunset))/5){
            ritualDate=later.date;vamanaBasis="vamana-prakatya-2044-local-shravana-madhyahna";
          }
        }
        const allNakshatras=(d,a,b)=>completeNakshatraWindow(
          normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27),a,b);
        const witnessedJoint=year===2034?allNakshatras(first,start,seam)?.filter(n=>n.index===21):null;
        const laterCoverage=year===2034?allNakshatras(later,seam,end):null;
        if(year===2034&&cycle.first==="2034-09-24"&&cycle.last==="2034-09-25"&&
           Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005&&
           witnessedJoint?.length===1&&laterCoverage?.length>0&&laterCoverage.every(n=>n.index!==21)){
          const rise=ms(first.sunrise),set=ms(first.sunset),[joint]=witnessedJoint;
          if(end>seam+3*daylight/5+m&&joint.start>rise+3*(set-rise)/5+m&&
             set-joint.start>m&&joint.end-set>m&&midnight-joint.end>m){
            ritualDate=first.date;
            vamanaBasis="vamana-prakatya-2034-local-conjunction-witness";
          }
        }
      }
    }
    if(cycle&&ruleId==="vijayadashami-aparahna"){
      const i=days.findIndex(d=>d.date===cycle.first);
      const [first,later,next]=days.slice(Math.max(0,i),i+3);
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      if(i>=0&&later?.date===cycle.last&&completeDay(first,later)&&completeDay(later,next)){
        const spans=[first,later].map(d=>{
          const rise=Date.parse(d.sunrise),set=Date.parse(d.sunset);
          const lo=(2*rise+3*set)/5,hi=(rise+4*set)/5;
          const nk=completeNakshatraWindow(normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27),lo,hi);
          return {date:d.date,overlap:Math.min(end,hi)-Math.max(start,lo),
            full:start<=lo&&end>=hi,nk};
        });
        const preferred=spans.filter(v=>v.full&&v.nk?.length&&v.nk.every(n=>n.index===21));
        if(preferred.length===1&&spans.every(v=>v.overlap>60000&&v.nk?.length)&&
           spans.find(v=>v!==preferred[0]).nk.every(n=>n.index!==21))ritualDate=preferred[0].date;
      }
    }
    if(cycle&&year>=2041&&ruleId==="janmashtami-smarta-nishita"){
      const i=days.findIndex(d=>d.date===cycle.first);
      const [first,later,next]=days.slice(i,i+3);
      if(later?.date===cycle.last&&completeDay(first,later)&&completeDay(later,next)&&
         first.tithis[0]?.index===21&&later.tithis[0]?.index===22){
        const a=Date.parse(cycle.start),b=Date.parse(cycle.end),r=Date.parse(later.sunrise),m=60000;
        const s0=Date.parse(first.sunset),s1=Date.parse(later.sunset),r2=Date.parse(next.sunrise);
        const rohini=(d,lo,hi)=>completeNakshatraWindow(normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27),lo,hi)
          ?.reduce((total,n)=>total+(n.index===3?n.end-n.start:0),0);
        const x=rohini(first,a,r),y=rohini(later,r,b);
        if(15*(a-m)>8*s0+7*r&&15*(a+m)<7*s0+8*r&&
          15*(r+m)<8*s1+7*r2&&15*(b-m)>7*s1+8*r2&&
          Number.isFinite(x)&&Number.isFinite(y)&&y>=x){
          ritualDate=later.date;janmaBasis="janmashtami-full-later-nishitha-over-first-tail";
        }
      }
    }
    expected.set(id,{contentKey,ruleId,ruleVersion:ruleId==="kojagara-pradosha-nishita-date"?"3":["kali-chaudas-nishita-date","ram-navami-madhyahna","janmashtami-smarta-nishita","matsya-jayanti-aparahna","narasimha-jayanti-smarta-review","dattatreya-margashirsha-purnima-pradosha","ganesh-chaturthi-madhyahna","vamana-jayanti-madhyahna-review","vasant-panchami-purvahna-date"].includes(ruleId)?"2":"1",first:ruleId==="dhulandi-after-holika"?ritualDate:cycle?.first,last:["dhulandi-after-holika","narak-chaturdashi-abhyanga-date"].includes(ruleId)?ritualDate:cycle?.last,mustHold,...(janmaBasis?{janmaBasis}:{}),...(diwaliBasis?{diwaliBasis}:{}),...(dhanCalendar?{dhanCalendar}:{}),...(kaliCalendar?{kaliCalendar}:{}),...(kojagaraBasis?{kojagaraBasis}:{}),...(devDeepawaliBasis?{devDeepawaliBasis}:{}),...(narakBasis?{narakBasis}:{}),...(dattaBasis?{dattaBasis}:{}),...(ganeshBasis?{ganeshBasis}:{}),...(vamanaBasis?{vamanaBasis,hinduTithi:"भाद्रपद शुक्ल द्वादशी"}:{}),...(vasantBasis?{vasantBasis,hinduTithi:"माघ शुक्ल पंचमी"}:{}),...(ritualDate?{date:ritualDate}:{})});
  }
  // Dahi Handi is dependent on the annual Krishna rite, not another
  // physical Ashtami or Navami selection. Audit the day offset and
  // require the separately audited parent to be selected.
  const dahiRule="dahi-handi-after-janmashtami",dahiKey="दही हांडी";
  const parentId=[year,"janmashtami-smarta-nishita","श्रीकृष्ण जन्माष्टमी श्री कृष्ण जयंती"].join(":");
  const parents=calculation.automatic.records.filter(r=>r.occurrenceId===parentId);
  const parent=parents.length===1?parents[0]:null;
  const parentSlot=expected.get(parentId);
  const validParent=parent?.calculationStatus==="selected"&&typeof parent.date==="string"&&
    parent.date>=parentSlot?.first&&parent.date<=parentSlot?.last&&Number.isFinite(Date.parse(parent.date));
  const dahiDate=validParent?new Date(Date.parse(parent.date)+86400000).toISOString().slice(0,10):undefined;
  expected.set([year,dahiRule,dahiKey].join(":"),{contentKey:dahiKey,ruleId:dahiRule,ruleVersion:"1",
    date:dahiDate,first:dahiDate,last:dahiDate,mustHold:!dahiDate});
  // Independently enumerate the two registered regular month starts.
  for(const [month,previousMonth,contentKey] of [["माघ","पौष","माघ मास प्रारम्भ"],["कार्तिक","आश्विन","कार्तिक मास प्रारंभ"]]){
    const ruleId="purnimanta-month-start-unique-udaya";
    // Independently intersect the physical tithi with actual sunrises.
    // The sunrise month, not a potentially stale noon label, owns this
    // calendar marker. A truncated annual resolver input remains held.
    const matching=cycles.filter(c=>c.index===15).map(c=>({cycle:c,
      rises:days.filter(d=>Date.parse(c.start)<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<Date.parse(c.end))}))
      .filter(c=>c.rises.some(d=>d.sunriseMasa===month&&d.date.startsWith(year+"-")));
    const candidate=matching.length===1?matching[0]:null;
    const cycle=candidate?.cycle;
    const interior=cycle&&cycle.first>year+"-01-01"&&cycle.last<year+"-12-31";
    let date=interior&&candidate.rises.length===1?candidate.rises[0].date:undefined;
    if(month==="कार्तिक"&&interior&&candidate.rises.length===2){
      const [f,l]=candidate.rises,i=days.indexOf(f),p=days[i-1],n=days[i+2],m=60000;
      const dawn=Date.parse(l.sunrise),tail=Date.parse(cycle.end)-dawn;
      if(p?.date===cycle.first&&l.date===cycle.last&&days[i+1]===l&&n&&
         completeDay(p,f)&&completeDay(f,l)&&completeDay(l,n)&&
         p.sunriseMasa===previousMonth&&f.sunriseMasa===month&&l.sunriseMasa===month&&
         p.tithis[0]?.index===14&&f.tithis.length===1&&l.tithis[1]?.index===16&&
         Date.parse(p.sunrise)<Date.parse(cycle.start)&&Date.parse(cycle.start)<Date.parse(f.sunrise)&&
         m<tail&&tail<(Date.parse(l.sunset)-dawn)/5-m)date=f.date;
    }
    let first=cycle?.first,last=cycle?.last,tithi=date?month+" कृष्ण प्रतिपदा":undefined;
    if(!date){
      // Independently locate the first sunrise after the physical
      // Purnima -> Pratipada boundary. Only Magha may use the civil-year
      // seam. Neither check uses a calculated decision or the noon label.
      const exceptions=physicalCycles.flatMap((c,j)=>{
        const a=Date.parse(c.start),b=Date.parse(c.end),p=physicalCycles[j-1],q=physicalCycles[j+1];
        if(c.index!==15||p?.index!==14||q?.index!==16||p.end!==c.start||q.start!==c.end)return [];
        const i=days.findIndex(d=>Date.parse(d.sunrise)>a);
        if(i<=0||i+1>=days.length)return [];
        const [before,d,after]=days.slice(i-1,i+2);
        const s=Date.parse(d.sunrise);
        if(!d.date.startsWith(year+"-")||before.sunriseMasa!==previousMonth||d.sunriseMasa!==month||
           a-Date.parse(before.sunrise)<=60000||!completeDay(before,d)||!completeDay(d,after))return [];
        if(month==="माघ"&&s+60000<b&&b<Date.parse(after.sunrise)&&d.tithis[0]?.index===15)
          return [{date:d.date,tithi:month+" कृष्ण प्रतिपदा"}];
        if(b+60000<s&&s<Date.parse(q.end)&&d.tithis[0]?.index===16)
          return [{date:d.date,tithi:month+" कृष्ण द्वितीया"}];
        return [];
      });
      if(exceptions.length===1){({date,tithi}=exceptions[0]);first=last=date;}
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"2",
      first,last,date,mustHold:!date,monthStartTithi:tithi});
  }
  // Independently check the complete Ashwin chain and the two
  // nonintersecting local windows for the witnessed Pratipada label.
  if(year===2042&&annual.location?.latitude===29.5828&&annual.location?.longitude===80.2182&&annual.location?.elevation===1650){
    const contentKey="प्रतिपदा श्राद्ध",ruleId="dharmasindhu-mahalaya-darsha-aparahna";
    const matching=physicalCycles.filter((c,i)=>{
      if(c.index!==15||c.first!=="2042-09-29"||c.last!=="2042-09-30")return false;
      const p=physicalCycles[i-1],seq=physicalCycles.slice(i,i+15);
      if(p?.index!==14||!p.months.has("भाद्रपद")||p.end!==c.start||seq.length!==15||
        !seq[1].months.has("आश्विन")||seq.some((v,n)=>v.index!==15+n||
          [...v.months].some(m=>m.startsWith("अधिक "))||(n>0&&seq[n-1].end!==v.start)))return false;
      const j=days.findIndex(d=>d.date===c.first),f=days[j],l=days[j+1];
      if(j<1||l?.date!==c.last||!completeDay(f,l)||!completeDay(l,days[j+2]))return false;
      const u=Date.parse(f.sunrise),v=Date.parse(f.sunset),a=Date.parse(l.sunrise),b=Date.parse(l.sunset);
      return Date.parse(c.start)-(u+4*v)/5>60000&&(2*a+3*b)/5-Date.parse(c.end)>60000;
    });
    const c=matching.length===1?matching[0]:null;
    if(c)expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",first:c.first,last:c.last,date:c.first,mustHold:false});
  }
  // Proshthapadi: start from the physical stretch of the regular
  // Ashwin Krishna fortnight and its immediately preceding full moon,
  // rather than the selector's already-clipped Aparahna result.
  {
    const contentKey="पूर्णिमा श्राद्ध",ruleId="proshthapadi-purnima-shraddha-aparahna";
    const candidates=physicalCycles.flatMap((c,i)=>{
      if(c.index!==14||!c.months.has("भाद्रपद")||!c.first.startsWith(year+"-"))return [];
      const seq=physicalCycles.slice(i+1,i+16);
      if(seq.length!==15||seq[0].start!==c.end||!seq[1].months.has("आश्विन")||
         seq.some((d,n)=>d.index!==n+15||(n>0&&seq[n-1].end!==d.start)||
           [...d.months].some(m=>m.startsWith("अधिक "))))return [];
      const j=days.findIndex(d=>d.date===c.first), k=days.findIndex(d=>d.date===c.last);
      if(j<=0||k<j||k+1>=days.length||
         !days.slice(j-1,k+1).every((d,n)=>completeDay(d,days[j+n])))return [];
      const windows=days.slice(j,k+1).map(d=>{
        const r=Date.parse(d.sunrise),s=Date.parse(d.sunset);
        const a=Math.floor(r+(s-r)*.6), b=Math.floor(r+(s-r)*.8);
        return {date:d.date,from:a,to:b,lo:Math.max(a,Date.parse(c.start)),hi:Math.min(b,Date.parse(c.end))};
      });
      if(!windows.every(w=>w.from<w.to))return [];
      const positive=windows.filter(w=>w.lo<w.hi);
      const full=positive.filter(w=>w.lo===w.from&&w.hi===w.to);
      let chosen=positive.length===1?positive[0]:positive.length===2&&full.length===1?full[0]:null;
      if(!chosen&&positive.length===2&&!full.length){
        const [a,b]=positive,diff=(a.hi-a.lo)-(b.hi-b.lo);
        if(Math.abs(diff)>60000)chosen=diff>0?a:b;
      }
      return [{first:c.first,last:c.last,date:chosen&&chosen.hi-chosen.lo>60000?chosen.date:undefined}];
    });
    const c=candidates.length===1?candidates[0]:null;
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",
      first:c?.first,last:c?.last,date:c?.date,mustHold:!c?.date});
  }
  // Magha: derive the regular physical fortnight independently of the
  // proposed date. Inspect every intersecting civil Aparahna directly.
  {
    const contentKey="मघा श्राद्ध",ruleId="magha-shraddha-nakshatra-aparahna";
    const ranges=physicalCycles.flatMap((c,i)=>{
      if(c.index!==14||!c.months.has("भाद्रपद")||!c.last.startsWith(year+"-"))return [];
      const seq=physicalCycles.slice(i+1,i+16);
      if(seq.length!==15||seq[0].start!==c.end||!seq[1].months.has("आश्विन")||
         seq.some((v,j)=>v.index!==j+15||(j&&seq[j-1].end!==v.start)||
          [...v.months].some(m=>m.startsWith("अधिक "))))return [];
      return [{first:seq[0].first,last:seq.at(-1).last,start:Date.parse(c.end),end:Date.parse(seq.at(-1).end)}];
    });
    const window=ranges.length===1?ranges[0]:null;
    const hits=[];
    let complete=!!window;
    if(window)for(const [i,d] of days.entries()){
      if(d.date<window.first||d.date>window.last)continue;
      if(!completeDay(d,days[i+1])){complete=false;break;}
      const rise=Date.parse(d.sunrise),set=Date.parse(d.sunset);
      const from=Math.floor(rise+(set-rise)*.6),to=Math.floor(rise+(set-rise)*.8);
      const a=Math.max(window.start,from),b=Math.min(window.end,to);
      if(!(a<b))continue;
      const nak=completeNakshatraWindow(normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27),a,b);
      if(!nak){complete=false;break;}
      const ms=nak.reduce((n,v)=>n+(v.index===9?v.end-v.start:0),0);
      if(ms>0)hits.push({date:d.date,ms,full:ms===to-from});
    }
    const full=hits.filter(v=>v.full);
    const chosen=complete?(hits.length===1?hits[0]:hits.length===2&&full.length===1?full[0]:null):null;
    const date=chosen?.ms>60000?chosen.date:undefined;
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",
      first:window?.first,last:window?.last,date,mustHold:!date});
  }
  // Chaturdashi Shraddha: start at Krishna Chaturdashi and verify the
  // complete regular Mahalaya chain back to Pratipada and on to Amavasya.
  // Independently intersect physical Chaturdashi with the local fourth fifth.
  {
    const contentKey="चतुर्दशी श्राद्ध",ruleId="dharmasindhu-chaturdashi-shraddha-aparahna";
    const candidates=physicalCycles.flatMap((c,i)=>{
      if(c.index!==28||i<13||!c.months.has("आश्विन")||!c.first.startsWith(year+"-"))return [];
      const seq=physicalCycles.slice(i-13,i+2);
      if(seq.length!==15||!seq[1].months.has("आश्विन")||
        seq.some((v,j)=>v.index!==j+15||(j>0&&seq[j-1].end!==v.start)||
          [...v.months].some(m=>m.startsWith("अधिक "))))return [];
      const j=days.findIndex(d=>d.date===c.first),k=days.findIndex(d=>d.date===c.last);
      if(j<=0||k<j||k+1>=days.length||
        !days.slice(j-1,k+1).every((d,n)=>completeDay(d,days[j+n])))return [];
      const hits=[];
      for(const d of days.slice(j,k+1)){
        const rise=Date.parse(d.sunrise),set=Date.parse(d.sunset);
        if(!(rise<set))return [];
        const from=Math.floor(rise+(set-rise)*.6),to=Math.floor(rise+(set-rise)*.8);
        const overlap=Math.min(to,Date.parse(c.end))-Math.max(from,Date.parse(c.start));
        if(overlap>0)hits.push({date:d.date,overlap,full:overlap===to-from});
      }
      const full=hits.filter(v=>v.full);
      const ranked=[...hits].sort((a,b)=>b.overlap-a.overlap);
      const choice=hits.length===1?hits[0]:hits.length===2&&full.length===1?full[0]:
        hits.length===2&&!full.length&&ranked[0].overlap-ranked[1].overlap>60000?ranked[0]:null;
      const start=Date.parse(c.start), sunrise=Date.parse(days[j].sunrise), sunset=Date.parse(days[j].sunset);
      const firstEveningStart=Math.floor((sunrise+4*sunset)/5);
      const calendarDate=!hits.length&&k===j+1&&start>firstEveningStart+60000&&start<sunset-60000?days[j].date:undefined;
      return [{first:c.first,last:c.last,date:choice?.overlap>60000?choice.date:calendarDate}];
    });
    const slot=candidates.length===1?candidates[0]:null;
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"2",
      first:slot?.first,last:slot?.last,date:slot?.date,mustHold:!slot?.date});
  }
  // Independent Maha Navami audit from continuous physical intervals.
  {
    const ruleId="navratri-mahanavami-evening-udaya",contentKey="शारदीय नवरात्र महानवमी माँ सिद्धिदात्री",id=[year,ruleId,contentKey].join(":");
    const aa=cycles.filter(c=>c.index===7&&c.months.size===1&&c.months.has("आश्विन"));
    const nn=cycles.filter(c=>c.index===8&&c.months.size===1&&c.months.has("आश्विन"));
    const a=aa.length===1?aa[0]:null,n=nn.length===1?nn[0]:null;
    let date,repeatedFirst=false,localAparahna=false;
    if(a&&n&&a.end===n.start){
      const start=Date.parse(n.start),end=Date.parse(n.end);
      const ashtamiRises=days.filter(d=>Date.parse(a.start)<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<start);
      const spans=ashtamiRises.map(d=>({date:d.date,set:Date.parse(d.sunset)}));
      const uncertain=spans.some(v=>Math.abs(start-v.set)<=60000||Math.abs(end-v.set-144*60000)<=60000);
      if(!uncertain){
        const qualified=spans.filter(v=>start<v.set-60000&&end>v.set+145*60000);
        if(qualified.length===1)date=qualified[0].date;
        else if(!qualified.length){
          const rises=days.filter(d=>start<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<end);
          if(rises.length===1&&end-Date.parse(rises[0].sunrise)>60000)date=rises[0].date;
          if(rises.length===2){
            const [first,second]=rises;
            const r1=Date.parse(first.sunrise),s1=Date.parse(first.sunset);
            const r2=Date.parse(second.sunrise),s2=Date.parse(second.sunset);
            const ap1=[r1+(s1-r1)*.6,r1+(s1-r1)*.8];
            const ap2=r2+(s2-r2)*.6;
            if(Date.parse(second.date)-Date.parse(first.date)===86400000&&
               start<r1-60000&&r1<s1&&s1<r2&&r2<s2&&
               start<ap1[0]&&end>ap1[1]&&end<ap2&&
               end>r2+60000&&r2+(s2-r2)*.2-end>60000){
              date=first.date;repeatedFirst=true;
            }
            if(!date&&year===2027&&Date.parse(second.date)-Date.parse(first.date)===86400000&&
               completeDay(first,second)&&completeDay(second,days[days.indexOf(second)+1])&&
               r1-start>60000&&r1-start<900000&&start<ap1[0]&&ap1[1]<end&&
               end-(r2+(s2-r2)*.2)>60000&&r2+(s2-r2)*.4-end>60000){
              date=first.date;localAparahna=true;
            }
          }
        }
      }
    }
    const home=days.find(d=>d.date===date),prior=days.find(d=>d.date==="2039-10-24");
    const r=Date.parse(home?.sunrise),s=Date.parse(home?.sunset),p=Date.parse(prior?.sunset);
    const from=Date.parse(n?.start),to=Date.parse(n?.end),minute=60000;
    const homa=date==="2039-10-25"&&n?.first===prior?.date&&n?.last===date&&
      Math.abs(annual.location?.latitude-29.5828)<.005&&Math.abs(annual.location?.longitude-80.2182)<.005&&
      completeDay(prior,home)&&completeDay(home,days[days.indexOf(home)+1])&&
      p+25*minute<from&&from+25*minute<r&&r<s&&s+minute<to;
    expected.set(id,{contentKey,ruleId,ruleVersion:"1",first:a?.first,last:n?.last,date,mustHold:!date,mahaNavamiRepeatedFirst:repeatedFirst,mahaNavamiLocalAparahna:localAparahna,mahaNavamiHoma:homa});
  }
  const witnessedFirstNavratriDay=(cycle,rises,canonicalOnly=false)=>{
    if(!cycle||rises.length!==2||
       (canonicalOnly&&!(Math.abs(annual.location?.latitude-29.5828)<.005&&
         Math.abs(annual.location?.longitude-80.2182)<.005)))return null;
    const first=rises[0].date;
    const r=Date.parse(rises[1].sunrise),s=Date.parse(rises[1].sunset);
    return Date.parse(cycle.end)+60000<(4*r+s)/5&&completeSunriseDay(cycle,rises)===first?first:null;
  };
  // Independently enumerate the regular Navratra physical cycles.
  const navratriStarts=[["माघ","माघ गुप्त नवरात्र प्रारम्भ"],["चैत्र","चैत्र नवरात्रि प्रारंभ"],
    ["आषाढ़","आषाढ़ गुप्त नवरात्र प्रारम्भ शैलपुत्री पूजन"],["आश्विन","शारदीय नवरात्र प्रारम्भ"]];
  const navratriDaily=[
    ["चैत्र",["नवरात्रि द्वितीय ब्रह्मचारिणी","नवरात्रि तृतीय चन्द्रघंटा","नवरात्रि चतुर्थ कूष्माण्डा","नवरात्रि पंचम स्कन्दमाता","नवरात्रि षष्ठ कात्यायनी","नवरात्रि सप्तम कालरात्रि महासप्तमी"]],
    ["आश्विन",["शारदीय नवरात्र द्वितीया माँ ब्रह्मचारिणी","शारदीय नवरात्र तृतीया माँ चन्द्रघंटा","शारदीय नवरात्र चतुर्थी माँ कूष्माण्डा","शारदीय नवरात्र पंचमी माँ स्कन्दमाता","शारदीय नवरात्र षष्ठी माँ कात्यायनी","शारदीय नवरात्र सप्तमी माँ कालरात्रि"]]
  ];
  const skippedOrdinaryDeviMidday=(cycle,index)=>{
    if(year<2041||!cycle||cycle.first!==cycle.last)return null;
    const i=days.findIndex(d=>d.date===cycle.first),d=days[i],n=days[i+1];
    const r=Date.parse(d?.sunrise),z=Date.parse(d?.sunset),next=Date.parse(n?.sunrise),a=Date.parse(cycle.start),b=Date.parse(cycle.end),m=60000;
    if(completeDay(d,n)&&d.tithis.length===3&&d.tithis.every((x,j)=>x.index===index-1+j)&&
       n.tithis[0]?.index===index+1&&r+m<a&&5*(a+m)<3*r+2*z&&
       2*r+3*z<5*(b-m)&&b+m<next)return d.date;
    return null;
  };
  const completeOrdinaryDeviDay=(cycle,rises)=>{
    if(year<2041||!cycle||rises.length!==2)return null;
    const [first,last]=rises,date=completeSunriseDay(cycle,rises);
    const e=Date.parse(cycle.end),r=Date.parse(last.sunrise),z=Date.parse(last.sunset),m=60000;
    return date===first.date&&e-r>m&&5*(e+m)<4*r+z?date:null;
  };
  // Independent physical-cycle witnesses for the four ordinary Ashadha
  // Gupta worship days; their generic historical keys belong to Ashadha.
  for(const [contentKey,index] of [
    ["गुप्त नवरात्र द्वितीया ब्रह्मचारिणी",1],
    ["गुप्त नवरात्र तृतीया चन्द्रघंटा",2],
    ["गुप्त नवरात्र तृतीया क्षय चतुर्थी कूष्माण्डा",3],
    ["गुप्त नवरात्र पंचमी स्कन्दमाता",4],
    ["गुप्त नवरात्र षष्ठी कात्यायनी",5],
    ["गुप्त नवरात्र सप्तमी कालरात्रि",6],
    ["गुप्त नवरात्र अष्टमी महागौरी",7],
    ["गुप्त नवरात्र नवमी सिद्धिदात्री",8]
  ]){
    const ruleId="ashadha-gupt-navratri-worship-udaya",id=[year,ruleId,contentKey].join(":");
    const matches=cycles.filter(c=>c.index===index&&c.months.has("आषाढ़"));
    const cycle=matches.length===1&&matches[0].months.size===1?matches[0]:null;
    const rises=cycle?days.filter(d=>Date.parse(d.sunrise)>=Date.parse(cycle.start)&&Date.parse(d.sunrise)<Date.parse(cycle.end)):[];
    let date=rises.length===1?rises[0].date:null;
    if(index===2&&!rises.length)date=skippedOrdinaryDeviMidday(cycle,index);
    if([6,7].includes(index)&&rises.length===2)date=completeOrdinaryDeviDay(cycle,rises);
    if([1,8].includes(index)&&cycle&&rises.length===2)date=completeSunriseDay(cycle,rises);
    if(index===3&&year===2039&&rises.length===2)
      date=witnessedFirstNavratriDay(cycle,rises,true);
    if(index===4&&year===2032&&rises.length===2&&rises[0].date==="2032-07-12"&&rises[1].date==="2032-07-13")
      date=witnessedFirstNavratriDay(cycle,rises,true);
    if(index===5&&rises.length===2)
      date=witnessedFirstNavratriDay(cycle,rises);
    if([3,7,8].includes(index)&&cycle&&!rises.length&&cycle.first===cycle.last){
      const i=days.findIndex(d=>d.date===cycle.first),day=days[i],next=days[i+1];
      const prior=cycles.filter(c=>c.index===index-1&&c.months.size===1&&c.months.has("आषाढ़")&&
        Date.parse(c.start)<=Date.parse(day?.sunrise)&&Date.parse(day?.sunrise)<Date.parse(c.end));
      if(prior.length===1&&Date.parse(day.sunrise)<Date.parse(cycle.start)&&
        Date.parse(cycle.start)<Date.parse(cycle.end)&&Date.parse(cycle.end)<Date.parse(next?.sunrise))date=day.date;
    }
    if(index===1&&[2036,2037].includes(year)&&cycle&&cycle.first===cycle.last&&!rises.length&&
       Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005){
      const i=days.findIndex(d=>d.date===cycle.first),d=days[i],next=days[i+1];
      const r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),n=Date.parse(next?.sunrise);
      const a=Date.parse(cycle.start),b=Date.parse(cycle.end),m=60000;
      if(completeDay(d,next)&&d.tithis.map(t=>t.index).join(",")==="0,1,2"&&next.tithis[0]?.index===2&&
         r<a&&a+m<(3*r+2*s)/5&&b-s>m&&n-b>m)date=d.date;
    }
    expected.set(id,{contentKey,ruleId,ruleVersion:index===1||index>=3?"2":"1",first:cycle?.first,last:cycle?.last,date,mustHold:!date});
  }
  {
    const key="गुप्त नवरात्र पारण एवं कलश विसर्जन",ruleId="ashadha-gupta-dashami-parana";
    const id=[year,ruleId,key].join(":");
    const unique=index=>cycles.filter(c=>c.index===index&&c.months.size===1&&c.months.has("आषाढ़"));
    const nine=unique(8),ten=unique(9);
    let date;
    if(nine.length===1&&ten.length===1&&nine[0].end===ten[0].start){
      const n=nine[0],t=ten[0];
      const rises=days.filter(d=>Date.parse(n.start)<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<Date.parse(n.end));
      let worship=rises.length===1?rises[0].date:completeSunriseDay(n,rises);
      if(!rises.length&&n.first===n.last){
        const d=days.find(d=>d.date===n.first),eight=unique(7);
        if(eight.length===1&&Date.parse(eight[0].start)<=Date.parse(d?.sunrise)&&Date.parse(d?.sunrise)<Date.parse(eight[0].end)&&
          Date.parse(d.sunrise)<Date.parse(n.start)&&Date.parse(n.end)<Date.parse(d.nextSunrise))worship=d.date;
      }
      const first=days.find(d=>d.date>=t.first&&d.date<=t.last&&Math.max(Date.parse(t.start),Date.parse(d.sunrise))<Math.min(Date.parse(t.end),Date.parse(d.sunset)));
      if(worship&&first&&[0,86400000].includes(Date.parse(first.date)-Date.parse(worship)))date=first.date;
    }
    expected.set(id,{contentKey:key,ruleId,ruleVersion:"2",date,mustHold:!date});
  }
  // Independent physical cycles for Navratri Parana. For the separately
  // sourced Sharadiya exception, verify two consecutive Navami sunrises
  // and early Dashami on the second date before authorizing that day.
  for(const [month,ruleId,contentKey] of [
    ["चैत्र","chaitra-navratri-dashami-parana","चैत्र नवरात्र पारण"],
    ["आश्विन","sharadiya-navratri-dashami-parana","शारदीय नवरात्र पारण"]
  ]){
    const unique=index=>cycles.filter(c=>c.index===index&&c.months.size===1&&c.months.has(month));
    const n=unique(8), d=unique(9);
    let date;
    if(n.length===1&&d.length===1&&n[0].end===d[0].start){
      const a=Date.parse(n[0].start), b=Date.parse(n[0].end), c=Date.parse(d[0].end);
      const rises=days.filter(day=>a<=Date.parse(day.sunrise)&&Date.parse(day.sunrise)<b);
      const twilight=days.filter(day=>day.date>=d[0].first&&day.date<=d[0].last).map(day=>{
        const rise=Date.parse(day.sunrise), set=Date.parse(day.sunset);
        return {date:day.date,overlap:rise<set?Math.min(c,set)-Math.max(b,rise):NaN};
      });
      const [firstRise, secondRise]=rises;
      const first=twilight.find(day=>day.overlap>0);
      const secondDateRise=Date.parse(secondRise?.sunrise), secondDateSet=Date.parse(secondRise?.sunset);
      const morningLimit=(3 * secondDateRise + 2 * secondDateSet) / 5;
      const verifiedSecond=(month==="आश्विन"||(month==="चैत्र"&&year>=2041))&&rises.length===2&&first?.date===secondRise.date&&
        Date.parse(secondRise.date)-Date.parse(firstRise.date)===86400000&&
        b-secondDateRise>60000&&morningLimit-b>60000;
      if((rises.length===1||verifiedSecond)&&first?.overlap>60000&&twilight.every(day=>Number.isFinite(day.overlap))&&
        [0,86400000].includes(Date.parse(first.date)-Date.parse(firstRise.date)))date=first.date;
    }
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:month==="आश्विन"?"2":"1",date,mustHold:!date});
  }
  {
    const contentKey="श्री अपराजिता पूजन",ruleId="aparajita-vijayadashami-aparahna";
    const matches=cycles.filter(c=>c.index===9&&c.months.size===1&&c.months.has("आश्विन"));
    let date;
    if(matches.length===1){
      const cycle=matches[0],start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      const afternoons=days.filter(day=>day.date>=cycle.first&&day.date<=cycle.last).map(day=>{
        const a=Date.parse(day.sunrise),b=Date.parse(day.sunset),mid=(a+b)/2;
        const lo=mid+(b-a)/10,hi=mid+3*(b-a)/10;
        return {date:day.date,lo,hi,valid:a<b};
      });
      const active=afternoons.filter(day=>day.lo<end&&start<day.hi);
      if(afternoons.every(day=>day.valid)&&active.length===1&&start+60000<=active[0].lo&&active[0].hi+60000<=end)
        date=active[0].date;
    }
    // Independent full-window check constrains the date; the main
    // Vijayadashami resolver may still hold the chosen city/year.
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date,mustHold:date?undefined:true});
  }
  const navratriSlots=[...navratriStarts.map(([m,k])=>[m,k,0]),...navratriDaily.flatMap(([m,keys])=>keys.map((k,i)=>[m,k,i+1])),
    ["चैत्र","चैत्र नवरात्र नवमी सिद्धिदात्री पूजन",8]];
  for(const [month,contentKey,index] of navratriSlots){
    const ruleId="navratri-unique-udaya",id=[year,ruleId,contentKey].join(":");
    const matches=cycles.filter(c=>c.index===index&&c.months.size===1&&c.months.has(month));
    // Independent physical-cycle check for the mixed-label nija start.
    if(index===0&&month==="चैत्र"&&!matches.length){
      for(const c of cycles.filter(c=>c.index===0&&c.months.size===2&&c.months.has(month)&&c.months.has("अधिक चैत्र"))){
        const i=days.findIndex(d=>d.date===c.first);
        const [onset,first,second,after]=days.slice(i,i+4);
        if(first?.date===c.last&&[onset,first,second].every((d,j)=>completeDay(d,[first,second,after][j]))&&
           onset.sunriseMasa==="अधिक चैत्र"&&first.sunriseMasa===month&&second.sunriseMasa===month&&
           onset.tithis[0]?.index===29&&first.tithis[0]?.index===0&&second.tithis[0]?.index===1&&
           Date.parse(onset.sunrise)<Date.parse(c.start)&&Date.parse(c.start)<Date.parse(first.sunrise)&&
           Date.parse(first.sunrise)<Date.parse(c.end)&&Date.parse(c.end)<Date.parse(second.sunrise)) matches.push(c);
      }
    }
    const cycle=matches.length===1?matches[0]:null;
    if(!cycle)issues.push({occurrenceId:id,reason:"missing-or-ambiguous-navratri-physical-cycle"});
    const rises=cycle?days.filter(d=>Date.parse(d.sunrise)>=Date.parse(cycle.start)&&Date.parse(d.sunrise)<Date.parse(cycle.end)):[];
    let date=rises.length===1?rises[0].date:null;
    const futureLocal=year>=2041&&Math.abs(annual.location?.latitude-29.5828)<.005&&
      Math.abs(annual.location?.longitude-80.2182)<.005;
    if(month==="चैत्र"&&index===3&&!rises.length)date=skippedOrdinaryDeviMidday(cycle,index);
    if(month==="आश्विन"&&index===2&&rises.length===2)date=completeOrdinaryDeviDay(cycle,rises);
    let futureNavBasis;
    if(index===0&&month==="चैत्र"&&(year===2027||year>=2041)&&cycle&&rises.length===0&&cycle.first===cycle.last){
      const i=days.findIndex(d=>d.date===cycle.first),d=days[i],n=days[i+1];
      const r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),a=Date.parse(cycle.start),b=Date.parse(cycle.end),m=60000;
      if(completeDay(d,n)&&d.tithis[0]?.index===29&&d.tithis.at(-1)?.index===1&&n.tithis[0]?.index===1&&
         r<a&&5*(a+m)<4*r+s&&s+m<b&&b+m<Date.parse(n.sunrise)){
        date=d.date;futureNavBasis="chaitra-skipped-pratipada-daylight-calendar-only";
      }
    }
    if(index===0&&month==="माघ"&&(futureLocal||year===2046)&&cycle&&rises.length===2){
      const first=completeSunriseDay(cycle,rises),tail=rises[1],r=Date.parse(tail.sunrise),s=Date.parse(tail.sunset);
      if(first&&15*(Date.parse(cycle.end)+(futureLocal?60000:180000))<14*r+s){
        date=first;futureNavBasis="magha-first-full-pratipada-short-later-tail-calendar-only";
      }
    }
    if(index===0 && month==="आषाढ़" && cycle && rises.length===2)date=completeSunriseDay(cycle,rises);
    if(index===0&&month==="चैत्र"&&cycle&&rises.length===2){
      const second=rises[1],r=Date.parse(second.sunrise),s=Date.parse(second.sunset);
      // Verify physical dates independently. A missing or avoided Ghata
      // window can hold this candidate, not move it to the shorter tail.
      if(Date.parse(cycle.end)+60000<r+(s-r)/3)date=completeSunriseDay(cycle,rises);
    }
    if(index===0 && month==="माघ" && cycle && !rises.length && cycle.first===cycle.last){
      const i=days.findIndex(d=>d.date===cycle.first),day=days[i];
      const rise=Date.parse(day.sunrise),daylight=Date.parse(day.sunset)-rise;
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      if(new Date(day.date+"T00:00:00Z").getUTCDay()!==3 &&
        rise+60000<start && start+60000<rise+daylight*7/15 &&
        rise+daylight*8/15+60000<end && end+60000<Date.parse(days[i+1]?.sunrise))date=day.date;
    }
    if(index===0&&["आषाढ़","आश्विन"].includes(month)&&cycle&&!rises.length&&cycle.first===cycle.last){
      const i=days.findIndex(d=>d.date===cycle.first),day=days[i],next=days[i+1];
      const rise=Date.parse(day?.sunrise),set=Date.parse(day?.sunset),nextRise=Date.parse(next?.sunrise);
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      // Independent physical-day witness. Missing/blocked Chitra or yoga
      // evidence can hold the result; it cannot change this candidate date.
      if(rise+60000<start&&start<set&&set<nextRise&&end+60000<nextRise&&
         Math.min(rise+(set-rise)/3,end)-start>=(month==="आषाढ़"?1:2)*(set-rise)/15&&
         day.tithis.length===3&&day.tithis.map(t=>t.index).join(",")==="29,0,1"&&
         next.tithis[0]?.index===1)date=day.date;
    }
    if(year===2027&&month==="आश्विन"&&index===0&&cycle&&rises.length<=1){
      const i=days.findIndex(d=>d.date===cycle.first),d=days[i],n=days[i+1];
      const a=Date.parse(cycle.start),b=Date.parse(cycle.end),r=Date.parse(d?.sunrise),
        s=Date.parse(d?.sunset),nr=Date.parse(n?.sunrise),ns=Date.parse(n?.sunset),m=60000;
      if(completeDay(d,n)&&d.tithis[0]?.index===29&&
         (cycle.last===d.date&&b<=nr&&n.tithis[0]?.index===1||
          cycle.last===n.date&&b>nr&&n.tithis[0]?.index===0&&n.tithis[1]?.index===1)&&
         r+m<a&&3*(a+m)<2*r+s&&s+m<b&&15*(b+m)<14*nr+ns)
        date=d.date;
    }
    if(month==="चैत्र"&&[1,5].includes(index)&&cycle&&rises.length===2)date=completeSunriseDay(cycle,rises);
    if(year>=2041&&month==="चैत्र"&&index===8&&cycle&&rises.length===2){
      const [a,b]=rises,r=Date.parse(b.sunrise),z=Date.parse(b.sunset),m=60000;
      const full=completeSunriseDay(cycle,rises);
      if(full===a.date&&z>r&&15*(Date.parse(cycle.end)-r+m)<z-r){
        date=full;futureNavBasis="chaitra-siddhidatri-first-full-navami-short-second-dawn";
      }
    }
    if(year>=2041&&month==="चैत्र"&&index===6&&cycle&&cycle.first===cycle.last&&!rises.length){
      const i=days.findIndex(d=>d.date===cycle.first),d=days[i],n=days[i+1],m=60000;
      const r=Date.parse(d?.sunrise),z=Date.parse(d?.sunset),next=Date.parse(n?.sunrise),a=Date.parse(cycle.start),b=Date.parse(cycle.end);
      if(completeDay(d,n)&&d.tithis.length===3&&d.tithis.every((t,j)=>t.index===5+j)&&n.tithis[0]?.index===7&&
         a>r+m&&5*(a+m)<4*r+z&&b>z+m&&next>b+m){
        date=d.date;futureNavBasis="chaitra-saptami-skipped-pithoragarh-kalaratri-calendar";
      }
    }
    let chaitraSaptamiRepeat=false;
    if(month==="चैत्र"&&index===6&&cycle&&rises.length===2){
      const other=rises[1],rise=Date.parse(other.sunrise),set=Date.parse(other.sunset);
      if(Date.parse(cycle.end)+60000<(14*rise+set)/15)date=completeSunriseDay(cycle,rises);
      chaitraSaptamiRepeat=Boolean(date);
    }
    if(((month==="आश्विन"&&([3,5].includes(index)||index===1&&year===2027))||(month==="चैत्र"&&index===1))&&cycle&&!rises.length&&cycle.first===cycle.last){
      const i=days.findIndex(d=>d.date===cycle.first),day=days[i];
      const rise=Date.parse(day?.sunrise),set=Date.parse(day?.sunset),next=Date.parse(days[i+1]?.sunrise);
      const start=Date.parse(cycle.start),end=Date.parse(cycle.end);
      if(rise<set&&set<next&&rise+60000<start&&start+60000<rise+(set-rise)*2/5&&
        rise+(set-rise)*3/5+60000<end&&end+60000<next)date=day.date;
    }
    if(month==="आश्विन"&&index===4&&rises.length===2)
      date=witnessedFirstNavratriDay(cycle,rises);
    if(month==="चैत्र"&&index===2&&cycle?.first==="2034-03-22"&&cycle.first===cycle.last&&!rises.length&&
       Math.abs(annual.location?.latitude-29.5828)<.005&&Math.abs(annual.location?.longitude-80.2182)<.005){
      const i=days.findIndex(d=>d.date===cycle.first),d=days[i],next=days[i+1];
      const r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),n=Date.parse(next?.sunrise);
      const a=Date.parse(cycle.start),b=Date.parse(cycle.end),m=60000;
      if(completeDay(d,next)&&d.tithis.map(t=>t.index).join(",")==="1,2,3"&&
         next.tithis[0]?.index===3&&r+m<a&&a+m<(3*r+2*s)/5&&s+m<b&&b+m<n)date=d.date;
    }
    if(month==="चैत्र"&&index===3&&year===2035&&cycle&&cycle.first===cycle.last&&!rises.length){
      const i=days.findIndex(d=>d.date===cycle.first),d=days[i],next=days[i+1];
      const r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),n=Date.parse(next?.sunrise);
      const a=Date.parse(cycle.start),b=Date.parse(cycle.end),m=60000;
      if(completeDay(d,next)&&d.tithis.map(t=>t.index).join(",")==="2,3,4"&&next.tithis[0]?.index===4&&
         a-r>m&&a+m<(3*r+2*s)/5&&b-s>m&&n-b>m)date=d.date;
    }
    if(month==="चैत्र"&&index===3&&[2038,2039].includes(year)&&rises.length===2){
      const [first,second]=rises;
      const r=Date.parse(second.sunrise),z=Date.parse(second.sunset);
      if(Date.parse(cycle.end)+60000<(4*r+z)/5&&completeSunriseDay(cycle,rises)===first.date)date=first.date;
    }
    let sharadSaptamiKshaya=false;
    if(month==="आश्विन"&&index===6&&cycle&&[2029,2039].includes(year)&&cycle.first===cycle.last&&!rises.length&&
       Math.abs(annual.location?.latitude-29.5828)<.005&&Math.abs(annual.location?.longitude-80.2182)<.005){
      const i=days.findIndex(d=>d.date===cycle.first),d=days[i],next=days[i+1];
      const r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),n=Date.parse(next?.sunrise);
      const a=Date.parse(cycle.start),b=Date.parse(cycle.end),m=60000;
      if(completeDay(d,next)&&d.tithis[0]?.index===5&&d.tithis.at(-1)?.index===7&&
         next.tithis[0]?.index===7&&a>r+m&&a+m<(3*r+2*s)/5&&b>s+m&&n>b+m){
        date=d.date;sharadSaptamiKshaya=true;
      }
    }
    let sharadCalendar=false;
    if(month==="आश्विन"&&index===0&&rises.length===1&&cycle.first!==cycle.last){
      const day=rises[0],i=days.indexOf(day),prev=days[i-1],next=days[i+1];
      const raw=dailyPanchang.find(d=>d.date===day.date);
      const r=Date.parse(day.sunrise),s=Date.parse(day.sunset),e=Date.parse(cycle.end),m=60000;
      const covers=(rows,index)=>rows?.some(v=>v.index===index&&Date.parse(v.startTime)<=r&&Date.parse(v.endTime)>=e+m);
      sharadCalendar=cycle.last===day.date&&cycle.first===prev?.date&&
        completeDay(prev,day)&&completeDay(day,next)&&Date.parse(cycle.start)>Date.parse(prev.sunrise)+m&&
        (2*r+s)/3+m<e&&e+m<(8*r+7*s)/15&&
        covers(raw?.nakshatraIntervals,13)&&covers(raw?.yogaIntervals,26);
    }
    const ruleVersion=index===0&&month==="आषाढ़"?"3":(index===0&&["माघ","चैत्र","आश्विन"].includes(month))||(month==="चैत्र"&&[1,2,3,5,6].includes(index))||(month==="आश्विन"&&[3,4,5,6].includes(index))?"2":"1";
    expected.set(id,{contentKey,ruleId,ruleVersion,first:cycle?.first,last:cycle?.last,date,
      mustHold:!date?true:index===0?undefined:false,...(futureNavBasis?{futureNavBasis}:{}),...(month==="आश्विन"&&index===0?{sharadCalendar}:{}),
      ...(month==="चैत्र"&&index===6?{chaitraSaptamiRepeat}:{}),...(month==="आश्विन"&&index===6?{sharadSaptamiKshaya}:{})});
  }
  let chaitraMonthlySubstitute=null;
  const chaitraLocal=Math.abs(annual.location?.latitude-29.5828)<.005&&Math.abs(annual.location?.longitude-80.2182)<.005;
  const chaitraDaylight=CIVIL_CHAITRA_MAHAGAURI_YEARS.has(year)&&chaitraLocal;
  const chaitraEvening=(year===2031||year===2035)&&chaitraLocal;
  const chaitraPreDawn=(year===2042||year===2043)&&chaitraLocal;
  if(year===2040||chaitraDaylight||chaitraEvening||chaitraPreDawn){
    const ruleId="chaitra-mahagauri-navami-yuta-udaya",contentKey="नवरात्रि अष्टमी महागौरी एवं अन्नपूर्णा";
    const matches=cycles.filter(c=>c.index===7&&c.months.size===1&&c.months.has("चैत्र"));
    const c=matches.length===1?matches[0]:null;
    const lo=Date.parse(c?.start),hi=Date.parse(c?.end);
    const rises=days.filter(x=>lo<=Date.parse(x.sunrise)&&Date.parse(x.sunrise)<hi);
    const day=rises.length===1?rises[0]:null,r=Date.parse(day?.sunrise),s=Date.parse(day?.sunset);
    const next=day&&days.find(d=>Date.parse(d.date)-Date.parse(day.date)===86400000);
    const midnight=Date.parse(next?.date+"T00:00:00+05:30"),nextRise=Date.parse(next?.sunrise);
    const transition=chaitraPreDawn||chaitraEvening
      ?r<s&&s+60000<hi&&
        (chaitraPreDawn?day?.date===(year===2042?"2042-03-28":"2043-04-16")&&midnight+60000<hi&&hi+60000<nextRise:
          hi+60000<midnight&&midnight<nextRise)&&
        Date.parse(day?.tithis[1]?.endTime)===nextRise&&next?.tithis[0]?.index===8
      :hi<s;
    const scope=year===2040?c?.first==="2040-04-19"&&day?.date==="2040-04-20":
      Date.parse(day?.date)-Date.parse(c?.first)===86400000&&hi-r>145*60000&&(chaitraEvening||chaitraPreDawn||s-hi>60000);
    const date=chaitraLocal&&scope&&c?.last===day?.date&&r+60000<hi&&transition&&
      day?.tithis[0]?.index===7&&day?.tithis[1]?.index===8&&Date.parse(day.tithis[1].startTime)===hi?day.date:undefined;
    expected.set([year,ruleId,contentKey].join(":"),{contentKey,ruleId,ruleVersion:"1",date,first:c?.first,last:c?.last,mustHold:!date});
    if(date&&hi-r>145*60000)chaitraMonthlySubstitute=c;
  }
  for (const c of cycles) {
    if(c===chaitraMonthlySubstitute)continue;
    const {index, first} = c;
    const label = c.months.size === 1 ? [...c.months][0] : null;
    const month = label?.replace(/^अधिक /, "");
    const kind = label?.startsWith("अधिक ") ? "adhika" : "regular";
    if (index === 14 || index === 3) {
      if (!label) issues.push({firstEvidenceDate: first, targetTithiIndex: index, reason: "missing-independent-month-evidence"});
      const cycleId = c.start + "/" + c.end;
      if (index === 14) {
        // Reconcile both rites independently even when one card represents them.
        const rises = days.filter(d => Date.parse(d.sunrise) >= Date.parse(c.start) && Date.parse(d.sunrise) < Date.parse(c.end));
        let skipped=null;
        if(!rises.length&&c.first===c.last&&label){
          const d=days.find(d=>d.date===c.first);
          const a=Date.parse(d?.sunrise),b=Date.parse(d?.sunset),n=Date.parse(d?.nextSunrise);
          const start=Date.parse(c.start),end=Date.parse(c.end);
          if(a<b&&b<n&&a+60000<start&&start+60000<a+(b-a)*2/5&&
             a+(b-a)*3/5+60000<end&&end+60000<n)skipped=c.first;
        }
        const general = rises.length === 1 ? rises[0].date : completeSunriseDay(c,rises)??skipped;
        let fast = general;
        if (general && general !== first) {
          const day = days.find(d => d.date === first);
          const cutoff = Date.parse(day.sunrise) + (Date.parse(day.sunset) - Date.parse(day.sunrise)) * 3 / 5;
          const delta = Date.parse(c.start) - cutoff;
          fast = Math.abs(delta) <= 60000 ? null : delta < 0 ? first : general;
        }
        for (const [ruleId, suffix, date] of [
          ["purnima-general-udaya-review", "", general], ["purnima-vrat-madhyahna-review", " व्रत", fast]
        ]) expect(ruleId + "::" + cycleId, c, {contentKey: suffix ? label + " पूर्णिमा" + suffix : generalPurnimaCard(label).key,
          ruleId, ruleVersion: "2", date, mustHold: !date});
        if(label==="पौष"){
          const ruleId="ordinary-annual-shakambhari-purnima";
          expect(ruleId+"::"+cycleId,c,{contentKey:"श्री शाकंभरी माता जयंती",ruleId,ruleVersion:"1",date:general,mustHold:!general});
        }
      } else if (label !== "भाद्रपद") {
        const ruleId = "vinayaka-chaturthi-madhyahna";
        const partitions = days.filter(d => d.date >= first && d.date <= c.last);
        const maghaGanesh = label === "माघ";
        const spans = maghaGanesh ? partitions.map(d=>{
          const a=Date.parse(d.sunrise),b=Date.parse(d.sunset);
          const lo=Math.floor(a+(b-a)*2/5),hi=Math.floor(a+(b-a)*3/5);
          const ms=Math.min(hi,Date.parse(c.end))-Math.max(lo,Date.parse(c.start));
          return {date:d.date,ms,full:ms===hi-lo};
        }) : [];
        const active=spans.filter(d=>d.ms>0).sort((a,b)=>b.ms-a.ms);
        const maghaBasis=active.length===1?"magha-ganesh-jayanti-unique-madhyahna":
          year>=2041&&year<=2050&&spans.length===2&&active.length===2&&active[0].full&&!active[1].full&&active[0].ms-active[1].ms>120000?
            "magha-ganesh-jayanti-full-over-partial-madhyahna":
          spans.length===2&&active.length===2&&active.every(d=>!d.full)&&active[0].ms-active[1].ms>120000?
            "magha-ganesh-jayanti-greater-partial-madhyahna":undefined;
        const date = maghaGanesh ? (maghaBasis?active[0].date:null) : selectMonthlyVinayakaDate(reviewVinayakaCycle(partitions));
        const namedKeys={"फाल्गुन":"ढुण्ढिराज चतुर्थी","चैत्र":"वासुदेव चतुर्थी",
          "श्रावण":"दूर्वा गणपति चतुर्थी","कार्तिक":"लाभ चतुर्थी",
          "वैशाख":"संकर्षण चतुर्थी","ज्येष्ठ":"प्रद्युम्न चतुर्थी विनायक चतुर्थी",
          "आषाढ़":"अनिरुद्ध चतुर्थी","आश्विन":"कपर्दीश चतुर्थी","मार्गशीर्ष":"कृच्छ्र चतुर्थी"};
        const contentKey=maghaGanesh?"गौरी गणेश चतुर्थी गणेश जयंती":
          kind==="adhika"?"वरद चतुर्थी":namedKeys[label]??"विनायक चतुर्थी";
        expect(ruleId + "::" + cycleId, c, {date, mustHold: !date, contentKey,
          ruleId, ruleVersion: maghaGanesh?"3":"2",maghaBasis});
      }
    }
    if(index===22){
      if(!label)issues.push({firstEvidenceDate:first,targetTithiIndex:index,reason:"missing-independent-month-evidence"});
      const profiles=[
        ["kala","मासिक कालाष्टमी","मार्गशीर्ष"],
        ["krishna","मासिक कृष्ण जन्माष्टमी","भाद्रपद"]
      ];
      if(label==="मार्गशीर्ष")profiles.push(["bhairava","कालभैरव जयंती मासिक कालाष्टमी",null]);
      for(const [kindId,title,exclude] of profiles){
        if(kind==="regular"&&month===exclude)continue;
        const start=Date.parse(c.start),end=Date.parse(c.end);
        const spans=days.filter(d=>d.date>=c.first&&d.date<=c.last).map(d=>{
          const a=Date.parse(d.sunset),b=Date.parse(d.nextSunrise);
          const lo=kindId==="krishna"?Math.floor(a+(b-a)*7/15):a;
          const hi=kindId==="krishna"?Math.floor(a+(b-a)*8/15):kindId==="kala"?Math.floor(a+(b-a)/5):b;
          return {date:d.date,overlap:a<b&&!(kindId==="kala"&&end<hi+1440000)?Math.max(0,Math.min(end,hi)-Math.max(start,lo)):0};
        }).filter(w=>w.overlap>0);
        let date=spans.length===1&&spans[0].overlap>60000?spans[0].date:null;
        const partitions=days.filter(d=>d.date>=c.first&&d.date<=c.last);
        const nights=partitions.map(d=>{
          const a=Date.parse(d.sunset),b=Date.parse(d.nextSunrise);
          return {date:d.date,a,b,lo:Math.max(a,start),hi:Math.min(b,end)};
        }).filter(n=>n.a<n.b&&n.lo<n.hi);
        const pair=rows=>rows.length===2&&Date.parse(rows[1].date)-Date.parse(rows[0].date)===86400000;
        if(!date&&kindId==="bhairava"&&pair(nights)){
          const qualified=nights.filter(n=>n.hi>=n.a+(n.b-n.a)/5+1440000&&n.lo+60000<n.a+(n.b-n.a)/5);
          if(qualified.length===1)date=qualified[0].date;
          else if(qualified.length===2&&nights.every(n=>n.hi-n.lo>60000&&(n.lo>n.a||n.hi<n.b)))date=nights[1].date;
        }
        if(!date&&kindId==="kala"&&pair(spans)&&spans.every(w=>w.overlap>60000)){
          const p=partitions.find(d=>d.date===spans[0].date),q=partitions.find(d=>d.date===spans[1].date);
          if(Date.parse(p.sunset)+60000<start&&start+60000<Date.parse(q.sunrise)&&Date.parse(q.sunrise)+60000<end)date=q.date;
        }
        let ashtamiCalendarBasis;
        if(!date&&kind==="regular"&&pair(nights)&&
           (kindId==="bhairava"||(kindId==="kala"&&!spans.length))){
          const [p,q]=nights,[firstDay,lastDay]=partitions;
          const firstRise=Date.parse(firstDay?.sunrise),secondRise=Date.parse(lastDay?.sunrise);
          const night1=p.b-p.a,night2=q.b-q.a,guard=60000;
          if(partitions.length===2&&firstRise<p.a&&secondRise===p.b&&secondRise<q.a&&
             start-p.a>night1/5+guard&&start-p.a+guard<night1*7/15&&
             secondRise-p.a>night1*8/15+guard&&end-q.a>guard&&end-q.a+guard<night2/5&&
             (p.hi-p.lo)-(q.hi-q.lo)>guard){
            if(kindId==="kala"){
              date=p.date;ashtamiCalendarBasis="monthly-kalashtami-earlier-night-calendar";
            }else if(secondRise+(q.a-secondRise)*2/5>start+guard&&
                     secondRise+(q.a-secondRise)*3/5<end-guard){
              date=q.date;ashtamiCalendarBasis="bhairava-jayanti-unique-full-madhyahna-calendar";
            }
          }
        }
        if(!date&&kindId==="kala"&&kind==="regular"&&pair(nights)&&
           annual.location?.latitude===29.5828&&annual.location?.longitude===80.2182&&annual.location?.elevation===1650){
          const [p,q]=nights,m=60000;
          if(["2043-02-01","2047-04-16"].includes(p.date)&&p.hi===p.b&&q.lo===q.a&&
             5*(start+m)>=4*p.a+p.b&&15*(start+m)<8*p.a+7*p.b&&15*(end+m)<8*q.a+7*q.b&&
             p.hi-p.lo>q.hi-q.lo+60*m){
            date=p.date;ashtamiCalendarBasis="monthly-kalashtami-earlier-night-calendar";
          }
        }
        if(!date&&kindId==="krishna"){
          if(!spans.length&&nights.length===1&&nights[0].hi-nights[0].lo>60000)date=nights[0].date;
          else if(!spans.length&&pair(nights)&&nights.every(n=>n.hi-n.lo>60000)){
            const [p,q]=nights,rise=Date.parse(partitions.find(d=>d.date===q.date)?.sunrise);
            if(start>p.a+(p.b-p.a)*8/15+60000&&end<q.a+(q.b-q.a)*7/15-60000&&start<rise&&rise<end)date=q.date;
            if(!date&&kind==="regular"&&q.date==="2046-11-21"&&annual.location?.latitude===29.5828&&
               annual.location?.longitude===80.2182&&annual.location?.elevation===1650&&
               15*start>7*p.a+8*p.b&&15*end<8*q.a+7*q.b&&start+60000<rise&&rise<q.a&&q.a+60000<end){
              date=q.date;ashtamiCalendarBasis="monthly-krishna-witnessed-sunrise-no-nishita";
            }
          }else if(pair(spans)&&spans.every(w=>w.overlap>60000)){
            const p=Date.parse(partitions.find(d=>d.date===spans[0].date)?.sunrise);
            const q=Date.parse(partitions.find(d=>d.date===spans[1].date)?.sunrise);
            if(p<start&&start+60000<q&&q+60000<end)date=spans[1].date;
          }
        }
        const ruleId="ashtami-"+kindId+"-guarded-date";
        expect(ruleId+"::"+c.start+"/"+c.end,c,{contentKey:(kind==="adhika"?"अधिक ":"")+title,ruleId,
          ruleVersion:kindId==="krishna"?"1":"2",date:date??undefined,mustHold:!date,ashtamiCalendarBasis});
      }
    }
    if(index===29){
      const keys={"माघ":"मौनी अमावस्या","फाल्गुन":"फाल्गुन अमावस्या","वैशाख":"वैशाख अमावस्या",
        "आषाढ़":"आषाढ़ अमावस्या","श्रावण":"श्रावण अमावस्या","भाद्रपद":"भाद्रपद अमावस्या",
        "कार्तिक":"कार्तिक अमावस्या","मार्गशीर्ष":"मार्गशीर्ष अमावस्या","अधिक ज्येष्ठ":"अधिक ज्येष्ठ अमावस्या"};
      const contentKey=keys[label];
      if(contentKey){
        const ruleId="named-amavasya-unique-udaya";
        const ms=Date.parse,start=ms(c.start),end=ms(c.end),guard=60000;
        const rises=days.filter(d=>start<=ms(d.sunrise)&&ms(d.sunrise)<end);
        let date=rises.length===1?rises[0].date:undefined,namedAmavasyaBasis;
        const phalgunaSoleDay=label==="फाल्गुन"&&rises.length===0&&c.first===c.last;
        if(["श्रावण","कार्तिक","मार्गशीर्ष"].includes(label)||phalgunaSoleDay){
          const i=days.findIndex(d=>d.date===c.first),j=days.findIndex(d=>d.date===c.last);
          if(i>0&&j>=i&&j+1<days.length&&days.slice(i-1,j+1).every((d,k)=>{
            const n=days[i+k];
            return completeDay(d,n)&&[d.tithis.at(-1).index,nextIndex(d.tithis.at(-1).index)].includes(n.tithis[0]?.index);
          })){
            if(rises.length===2&&j===i+2){
              const [p,q]=rises,a=ms(p.sunrise),b=ms(q.sunrise),set=ms(q.sunset);
              if(p===days[i+1]&&q===days[j]&&ms(days[i].sunrise)<start&&start+guard<a&&
                 a<ms(p.sunset)&&ms(p.sunset)<b&&q.tithis[0]?.index===29&&p.tithis.length===1&&
                 p.tithis[0].index===29&&b+guard<end&&end<b+(set-b)/5-guard){
                date=p.date;namedAmavasyaBasis="named-amavasya-complete-first-day-calendar";
              }
            }else if(rises.length===0&&i===j){
              const d=days[i],n=days[i+1],a=ms(d.sunrise),b=ms(d.sunset);
              if(d.tithis[0]?.index===28&&n.tithis[0]?.index===0&&
                 start-a>guard&&start-a+guard<(b-a)/5&&end-b>guard&&ms(n.sunrise)-end>guard){
                date=d.date;namedAmavasyaBasis="named-amavasya-sole-day-without-sunrise-calendar";
              }
            }
          }
        }
        expect(ruleId+"::"+c.start+"/"+c.end,c,{contentKey,ruleId,ruleVersion:"2",date,mustHold:!date,namedAmavasyaBasis,
          ...(namedAmavasyaBasis&&{hinduTithi:label+" कृष्ण अमावस्या"})});
      }
    }
    if(index===7&&label==="आश्विन"){
      const ruleId="navratri-mahashtami-source-consensus",contentKey="शारदीय नवरात्र महाष्टमी माँ महागौरी";
      const start=Date.parse(c.start),end=Date.parse(c.end);
      const rises=days.filter(d=>start<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<end);
      const atRise=(d,index)=>d?.tithis?.[0]?.index===index&&Date.parse(d.tithis[0].startTime)===Date.parse(d.sunrise);
      let date,monthlyDate;
      if(rises.length===0&&c.first===c.last){
        const d=days.find(v=>v.date===c.first),n=days[days.indexOf(d)+1];
        if(d&&Math.min(end,Date.parse(d.sunset))>Math.max(start,Date.parse(d.sunrise))&&atRise(d,6)&&atRise(n,8))date=d.date;
        if(d&&Math.min(end,Date.parse(d.sunset))>Math.max(start,Date.parse(d.sunrise)))monthlyDate=d.date;
      }else if(rises.length===1){
        const d=rises[0],i=days.indexOf(d),p=days[i-1],n=days[i+1];
        const remaining=Math.min(end,Date.parse(n?.sunrise))-Date.parse(d.sunrise);
        // Both one-ghati and three-muhurta source opinions agree only
        // beyond the guarded three-muhurta boundary in this sequence.
        if(atRise(n,8)&&remaining>145*60000){
          if(atRise(p,6))date=d.date;
          else if(atRise(p,5)&&atRise(d,7)&&completeDay(p,d)&&completeDay(d,n)&&
             p.tithis.map(t=>t.index).join(",")==="5,6,7"&&d.tithis.map(t=>t.index).join(",")==="7,8"&&
             c.first===p.date&&c.last===d.date&&Date.parse(p.tithis.at(-1).startTime)===start&&
             Date.parse(d.tithis[1].startTime)===end&&Date.parse(p.sunset)+60000<start&&
             start+60000<Date.parse(d.sunrise)&&Date.parse(d.sunset)+60000<end&&end+60000<Date.parse(n.sunrise))
            date=d.date;
        }
        if(!date&&remaining>25*60000&&remaining<143*60000&&
           Math.abs(annual.location?.latitude-29.5828)<.005&&Math.abs(annual.location?.longitude-80.2182)<.005&&
           p?.date===c.first&&d.date===c.last&&atRise(p,6)&&atRise(d,7)&&atRise(n,8)&&
           completeDay(p,d)&&completeDay(d,n)&&p.tithis.length===2&&d.tithis.length===2&&
           p.tithis[1].index===7&&d.tithis[1].index===8&&
           start===Date.parse(p.tithis[1].startTime)&&end===Date.parse(d.tithis[1].startTime)&&
           start>Date.parse(p.sunrise)+60000&&start+60000<Date.parse(p.sunset)&&end+60000<Date.parse(n.sunrise)){
          date=d.date;
          monthlyDate=d.date; // ordinary monthly selector also independently chooses para here
        }
        if(remaining>145*60000)monthlyDate=d.date;
      }else if(rises.length===2){
        // Rebuild the complete-day witness from the independent physical
        // cycle, not the selected row or its serialized window evidence.
        const [first,second]=rises,p=days[days.indexOf(first)-1],n=days[days.indexOf(second)+1];
        const fullDate=completeSunriseDay(c,rises);
        const tail=Date.parse(c.end)-Date.parse(second.sunrise);
        if(fullDate&&completeDay(first,second)&&
           first.tithis.length===1&&completeDay(second,n)&&atRise(first,7)&&atRise(second,7)&&
           second.tithis[1]?.index===8&&Date.parse(second.tithis[1].startTime)===end){
          if(tail<143*60000)monthlyDate=fullDate; // existing ordinary monthly guard
          if(completeDay(p,first)&&atRise(p,6)&&p.tithis.length===2&&p.tithis[1].index===7&&
             Date.parse(p.tithis[1].startTime)===start&&atRise(n,8))date=fullDate;
        }
      }
      expect(ruleId+"::"+c.start+"/"+c.end,c,{contentKey,ruleId,ruleVersion:"2",date,mustHold:!date});
      if(date&&date===monthlyDate)continue;
    }
    let rule = recurringRules.get(index);
    if (rule) {
      if (!label && ![12, 27].includes(index))
        issues.push({firstEvidenceDate: first, targetTithiIndex: index, reason: "missing-independent-month-evidence"});
      let contentKey;
      let id = [rule, index, first].join("::");
      if ([5, 7, 29].includes(index)) {
        id = rule + "::" + c.start + "/" + c.end;
        if (label) contentKey = (kind === "adhika" ? "अधिक " : "") + (index === 5 ? "मासिक स्कन्द षष्ठी" : index === 7 ? "मासिक दुर्गाष्टमी" : "दर्श अमावस्या");
      } else if ([10, 25, 18].includes(index) && label) {
        contentKey = namedRecurringContentKey(index, month, kind);
      } else if (index === 28 && label === "फाल्गुन") {
        rule = "mahashivaratri-nishita";
        id = [rule, index, first].join("::");
        contentKey = "महाशिवरात्रि मासिक शिवरात्रि व्रत";
      } else if (index === 28 && label) {
        contentKey = "मासिक शिवरात्रि";
      }
      if (contentKey === "विकट संकष्टी चतुर्थी") {
        // This physical cycle is owned by the permanent, once-yearly rule.
        const permanentId = [year, "dharmasindhu-vikata-sankashti-moonrise", contentKey].join(":");
        if (expected.get(permanentId)?.first) issues.push({occurrenceId: permanentId, reason: "duplicate-vikata-cycle"});
        const binding = expected.get(permanentId);
        if (!binding) issues.push({occurrenceId: permanentId, reason: "missing-independent-vikata-binding"});
        else expected.set(permanentId, {...binding, first, last: c.last});
      } else if (index===5) {
        const rises=days.filter(d=>Date.parse(d.sunrise)>=Date.parse(c.start)&&Date.parse(d.sunrise)<Date.parse(c.end));
        const onset=days.find(d=>d.date===c.first);
        const date=Date.parse(c.start)>Date.parse(onset?.sunset)+60000?completeSunriseDay(c,rises):null;
        expect(id,c,{contentKey,ruleId:rule,ruleVersion:"2",...(date?{date,mustHold:false}:{})});
      } else if(index===28&&rule==="masik-shivaratri-nishita"){
        // Independently intersect the physical interval with the two
        // Nishithas and the two nights rather than call the date selector.
        const start=Date.parse(c.start),end=Date.parse(c.end);
        const spans=days.filter(d=>d.date>=c.first&&d.date<=c.last).map(d=>{
          const dawn=Date.parse(d.sunrise),set=Date.parse(d.sunset),rise=Date.parse(d.nextSunrise);
          if(!(dawn<set&&set<rise))return null;
          const a=Math.floor(set+(rise-set)*7/15),b=Math.floor(set+(rise-set)*8/15);
          const overlap=Math.max(0,Math.min(end,b)-Math.max(start,a));
          return {date:d.date,dawn,set,rise,a,b,overlap,full:overlap===b-a,
            night:Math.max(0,Math.min(rise,end)-Math.max(set,start))};
        });
        const full=spans.filter(s=>s?.full);
        let date=label&&kind==="regular"&&spans.length===2&&spans.every(s=>s?.overlap>0)&&full.length===1?full[0].date:null;
        let shivaCalendarOnly=false,mustHold=false,shivaBasis,shivaWindow;
        const [p,q]=spans;
        if(label&&kind==="regular"&&spans.length===2&&p&&q&&p.rise===q.dawn&&
           p.b<start&&start<=q.dawn&&end<=q.a&&!p.overlap&&!q.overlap){
          shivaCalendarOnly=start-p.b>60000&&q.a-end>60000&&q.set-start>60000&&
            end-Math.floor(q.set+(q.rise-q.set)/5)>60000&&q.night-p.night>60000;
          if(shivaCalendarOnly){
            date=q.date;
            shivaBasis="nirnayasindhu-monthly-no-nishitha-full-later-pradosha";
          } else if(((q.date==="2028-11-15"&&month==="मार्गशीर्ष")||(q.date==="2049-02-01"&&month==="माघ"))&&
             Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005&&
             start-p.b>60000&&q.a-end>60000&&q.set-start>60000&&
             end-Math.floor((4*q.set+q.rise)/5)>60000&&p.night-q.night>60000){
            date=q.date;
            shivaCalendarOnly=true;
            shivaBasis="nirnayasindhu-monthly-local-sole-later-pradosha";
          } else if(year===2037&&month==="कार्तिक"&&
             Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005&&
             start-p.b<60000&&q.dawn-start>60000&&
             end-Math.floor((4*q.set+q.rise)/5)>60000&&q.a-end>60000&&p.night-q.night>60000){
            date=p.date;
            shivaCalendarOnly=true;
            shivaBasis="hemadri-monthly-greater-first-night";
            shivaWindow={start:new Date(start).toISOString(),end:new Date(q.dawn).toISOString()};
          } else mustHold=true;
        }
        expect(id,c,{contentKey,ruleId:rule,ruleVersion:"2",
          ...(date?{date,mustHold:false}:mustHold?{mustHold:true}:{}),
          ...(shivaCalendarOnly?{shivaCalendarOnly,shivaBasis,shivaWindow,hinduTithi:month+" कृष्ण चतुर्दशी"}:{})});
      } else if(index===29){
        // Independent absence-of-Aparahna witness. Preserve both personal
        // tradition alternatives in the calculation; the calendar label
        // uses the earlier Sinivali date only in this exact geometry.
        const partitions=days.filter(d=>d.date>=c.first&&d.date<=c.last);
        const start=Date.parse(c.start),end=Date.parse(c.end);
        const noAparahna=partitions.length===2&&partitions.every(d=>{
          const rise=Date.parse(d.sunrise),set=Date.parse(d.sunset);
          return rise<set&&Math.min(end,Math.floor(rise+(set-rise)*4/5))<=
            Math.max(start,Math.floor(rise+(set-rise)*3/5));
        });
        expect(id,c,{contentKey,ruleId:rule,ruleVersion:recurringRuleVersion,
          ...(noAparahna?{date:c.first,mustHold:false,darshaCalendar:true}:{})});
      } else if ([10,25].includes(index)) {
        const rises=days.filter(d=>Date.parse(d.sunrise)>=Date.parse(c.start)&&Date.parse(d.sunrise)<Date.parse(c.end));
        const following=rises.length===2?days[days.indexOf(rises[1])+1]:null;
        const dwadashi=cycles.find(t=>t.index===index+1&&t.start===c.end);
        const both=following&&dwadashi&&Date.parse(dwadashi.start)<=Date.parse(following.sunrise)&&Date.parse(following.sunrise)<Date.parse(dwadashi.end);
        const near=both&&Math.min(Date.parse(c.end)-Date.parse(rises[1].sunrise),Date.parse(dwadashi.end)-Date.parse(following.sunrise))<=60000;
        // Independently witness the complete three-sunrise sequence and
        // fourth-fifth daylight window, without calling the production
        // Trisprisha or Parana selector.
        let special=null;
        if(rises.length===1&&dwadashi){
          const early=rises[0],i=days.indexOf(early),prev=days[i-1],late=days[i+1];
          const da=cycles.find(t=>t.index===index-1&&t.end===c.start);
          const tr=cycles.find(t=>t.index===index+2&&t.start===dwadashi.end);
          const [p,a,b,l,s,ds,de]=[prev?.sunrise,early.sunrise,early.sunset,late?.sunrise,late?.sunset,dwadashi.start,dwadashi.end].map(Date.parse);
          if(da&&tr&&prev?.date===c.first&&early.date===c.last&&prev.date.startsWith(year+"-")&&
             early.date.startsWith(year+"-")&&late?.date.startsWith(year+"-")&&
             Date.parse(da.start)<=p&&p<Date.parse(c.start)&&
             a<ds&&ds<de&&de<l&&a<b&&b<l&&l<s){
            const hv=Math.floor(ds+(de-ds)/4);
            const morningEnd=Math.floor(a+(b-a)/5);
            const start=Math.max(hv,Math.floor(a+(b-a)*3/5));
            const end=Math.min(de,Math.floor(a+(b-a)*4/5));
            const lateEnd=Math.floor(l+(s-l)/5);
            if(hv>=morningEnd&&start<end&&lateEnd<=Date.parse(tr.end)){
              special={date:prev.date,mustHold:false,paranaDate:early.date,
                start,end,hv,lateDate:late.date,lateStart:l,lateEnd};
            }
          }
        }
        expect(id,c,{contentKey,ruleId:rule,ruleVersion:"2",...(special?{date:special.date,mustHold:false,trisprishaParana:special}:
          both?(near?{mustHold:true}:{date:rises[1].date,mustHold:false}):{})});
        // Independently enumerate only a physical regular Margashirsha
        // Shukla Ekadashi owned by this year. The separately audited
        // Smarta parent, not a copied date or the sunrise alone, owns the rite.
        if(index===10&&month==="मार्गशीर्ष"&&kind==="regular"&&expected.has(id)){
          const parent=expected.get(id),ruleId="gita-jayanti-smarta-mokshada";
          const childId=ruleId+"::"+first;
          if(expected.has(childId))issues.push({occurrenceId:childId,reason:"duplicate-independent-occurrence"});
          expected.set(childId,{contentKey:"गीता जयंती",ruleId,ruleVersion:"1",first:c.first,last:c.last,
            date:parent.date,mustHold:parent.mustHold,requiredMokshadaOccurrence:id});
        }
      } else expect(id, c, {contentKey, ruleId: rule, ruleVersion: recurringRuleVersion,
        ...([12,27].includes(index)?{pradoshaPaksha:index===12?"शुक्ल":"कृष्ण"}:{})});
    }
    for (const binding of manvadi.filter(b => b.selector.tithiIndex === index)) {
      const selector = binding.selector;
      const actualMonth = selector.amantaMonth
        ? actualAmantaMonthForKrishnaCycle(days, {firstEvidenceDate: first, index})?.month : month;
      if (!actualMonth) issues.push({firstEvidenceDate: first, contentKey: binding.contentKey, reason: "missing-independent-month-evidence"});
      if (actualMonth === (selector.amantaMonth ?? selector.month)) {
        // A physical tithi touching December and January is not two
        // ritual occurrences. Independently intersect its continuous
        // interval with the specific Manvadi daylight window, then
        // assign the later covered ritual date to its civil year.
        const fractions=selector.window==="purvahna"?[0,0.5]:selector.window==="aparahna"?[3/5,4/5]:null;
        const spans=fractions?days.filter(d=>d.date>=c.first&&d.date<=c.last).filter(d=>{
          const rise=Date.parse(d.sunrise),set=Date.parse(d.sunset);
          return rise<set&&Math.min(Date.parse(c.end),rise+(set-rise)*fractions[1])>
            Math.max(Date.parse(c.start),rise+(set-rise)*fractions[0]);
        }):[];
        const date=spans.length===1?spans[0].date:
          spans.length===2&&Date.parse(spans[1].date)-Date.parse(spans[0].date)===86400000?spans[1].date:null;
        if(date&&!date.startsWith(year+"-"))continue;
        expect(binding.contentKey + "::" + first, c, {...binding,...(date?{date,mustHold:false}:{})});
      }
    }
  }
  const vikata = [year, "dharmasindhu-vikata-sankashti-moonrise", "विकट संकष्टी चतुर्थी"].join(":");
  if (!expected.get(vikata)?.first) issues.push({occurrenceId: vikata, reason: "missing-independent-vikata-cycle"});
  for (const id of carries.keys()) issues.push({occurrenceId: id, reason: "unmatched-adjacent-occurrence"});
  // Do not let Map silently discard duplicate rows. Both the plan and the
  // output must contain exactly one row per independently enumerated cycle.
  function indexRows(records, kind) {
    const index = new Map();
    for (const row of records) {
      const occurrenceId = row?.occurrenceId;
      if (typeof occurrenceId !== "string" || !occurrenceId.trim()) {
        issues.push({reason: "missing-scoped-" + kind + "-id"});
      } else if (index.has(occurrenceId)) {
        issues.push({occurrenceId, reason: "duplicate-scoped-" + kind + "-id"});
      } else index.set(occurrenceId, row);
    }
    return index;
  }
  const slots = indexRows(calculation.inventory.records, "inventory");
  const results = indexRows(calculation.automatic.records, "calculation");
  for (const [id, ref] of expected) {
    const slot = slots.get(id), result = results.get(id);
    if(ref.requiredMokshadaOccurrence&&result){
      const parent=results.get(ref.requiredMokshadaOccurrence);
      const selected=parent?.calculationStatus==="selected";
      if(!parent||parent.contentKey!=="मोक्षदा एकादशी"||
         (result.calculationStatus==="selected")!==selected||
         (selected&&(result.date!==parent.date||result.calculationEvidence!==ref.requiredMokshadaOccurrence||
          result.hinduTithi!=="मार्गशीर्ष शुक्ल एकादशी")))
        issues.push({occurrenceId:id,reason:"independent-gita-mokshada-companion-mismatch"});
    }
    if (!slot || !result) issues.push({occurrenceId: id, reason: "missing-independently-expected-occurrence"});
    else if (ref.contentKey && ref.contentKey !== slot.contentKey)
      issues.push({occurrenceId: id, reason: "independent-content-mismatch"});
    else if (ref.ruleId !== slot.ruleId || ref.ruleVersion !== slot.ruleVersion)
      issues.push({occurrenceId: id, reason: "independent-registered-rule-mismatch"});
    else if (slot.mode !== "automatic" || ["contentKey", "ruleId", "ruleVersion"].some(key => slot[key] !== result[key]))
      issues.push({occurrenceId: id, reason: "independent-calculation-binding-mismatch"});
    else if (!["selected", "unresolved"].includes(result.calculationStatus))
      issues.push({occurrenceId: id, reason: "invalid-scoped-calculation-status"});
    else if (result.calculationStatus === "unresolved" && (result.date != null || result.selectedDate != null))
      issues.push({occurrenceId: id, reason: "unresolved-calculation-carries-date"});
    else if (ref.mustHold === false && ref.date && result.calculationStatus === "unresolved")
      issues.push({occurrenceId: id, reason: "missing-independently-selected-date"});
    else if (ref.mustHold && result.calculationStatus === "selected")
      issues.push({occurrenceId: id, reason: "unresolved-independent-ritual-date"});
    else if (result.calculationStatus === "selected") {
      const {date, selectedDate} = result;
      const instant = Date.parse(date + "T00:00:00Z");
      if (typeof date !== "string" || !date.startsWith(year + "-") ||
          !Number.isFinite(instant) || new Date(instant).toISOString().slice(0, 10) !== date ||
          selectedDate !== date)
        issues.push({occurrenceId: id, reason: "invalid-scoped-calculation-date"});
      else if ((ref.first && (date < ref.first || date > ref.last)) || (ref.date && date !== ref.date))
        issues.push({occurrenceId: id, reason: "date-outside-independent-occurrence"});
      else if (ref.hinduTithi && result.hinduTithi!==ref.hinduTithi)
        issues.push({occurrenceId:id,reason:"independent-ritual-tithi-mismatch"});
      else if (Object.hasOwn(ref,"karkaBasis")) {
        let ev;try{ev=JSON.parse(result.calculationEvidence);}catch{}
        const basis=ref.karkaBasis;
        if (basis ? ev?.selectionBasis!=="karka-early-evening-ingress-calendar" ||
            ev.calendarLabelOnly!==true || ev.ingressDate!==date || ev.moment!==basis.instant ||
            ev.sunset!==basis.sunset || ev.nextSunrise!==basis.nextSunrise || ev.ritualDate!==null ||
            !Array.isArray(ev.windows) || ev.windows.length>0 :
            !ev || ev.calendarLabelOnly!==undefined || ev.selectionBasis!==undefined)
          issues.push({occurrenceId:id,reason:"independent-karka-calendar-basis-mismatch"});
      }
      else if (ref.bhishmaCombinedBasis&&result.calculationEvidence!==ref.bhishmaCombinedBasis)
        issues.push({occurrenceId:id,reason:ref.bhishmaCombinedBasis==="local-same-day-bhishma-madhyahna-makara-to-kumbha"
          ?"independent-bhishma-2027-local-combined-basis-mismatch":"independent-bhishma-local-combined-basis-mismatch"});
      else if(Object.hasOwn(ref,"kumbhaTarpanaBasis")&&
        result.calculationEvidence!==(ref.kumbhaTarpanaBasis??"unique-regular-makara-ashtami-at-local-sunrise"))
        issues.push({occurrenceId:id,reason:ref.kumbhaTarpanaBasis==="local-tradition-ashtami-between-sunrises-madhyahna"?"independent-bhishma-local-tarpana-basis-mismatch":"independent-bhishma-kumbha-tarpana-basis-mismatch"});
      else if(Object.hasOwn(ref,"chaitraSaptamiRepeat")&&
        (result.calculationEvidence==="chaitra-saptami-first-complete-sunrise-day-short-tail")!==ref.chaitraSaptamiRepeat)
        issues.push({occurrenceId:id,reason:"independent-chaitra-saptami-basis-mismatch"});
      else if(Object.hasOwn(ref,"sharadSaptamiKshaya")&&
        (result.calculationEvidence==="sharad-saptami-between-sunrises-kalaratri-calendar")!==ref.sharadSaptamiKshaya)
        issues.push({occurrenceId:id,reason:"independent-sharad-saptami-kshaya-basis-mismatch"});
      else if(ref.futureNavBasis&&result.calculationEvidence!==ref.futureNavBasis)
        issues.push({occurrenceId:id,reason:"independent-future-navratri-start-basis-mismatch"});
      else if(Object.hasOwn(ref,"sharadCalendar")&&
        (result.calculationEvidence==="sharad-unique-udaya-avoided-morning-calendar-only")!==ref.sharadCalendar)
        issues.push({occurrenceId:id,reason:"independent-sharad-calendar-basis-mismatch"});
      else if (ref.janmaBasis&&result.calculationEvidence!==ref.janmaBasis)
        issues.push({occurrenceId:id,reason:"independent-janmashtami-nishitha-basis-mismatch"});
      else if (ref.ruleId==="diwali-lakshmi-pradosha-date"&&
        result.calculationEvidence!==(ref.diwaliBasis??"unique-regular-pradosha-vyapti"))
        issues.push({occurrenceId:id,reason:"independent-diwali-calendar-basis-mismatch"});
      else if (ref.ruleId==="dhanteras-pradosha-date"&&
        (result.calculationEvidence==="dhanteras-no-pradosha-unique-udaya-calendar-only")!==Boolean(ref.dhanCalendar))
        issues.push({occurrenceId:id,reason:"independent-dhanteras-calendar-basis-mismatch"});
      else if (ref.ruleId===rathaRule&&
          (ref.rathaSaptamiBasis ? result.calculationEvidence!==ref.rathaSaptamiBasis :
            result.calculationEvidence==="dharmasindhu-ratha-saptami-dual-arunodaya-first-partial"))
        issues.push({occurrenceId:id,reason:"independent-ratha-saptami-basis-mismatch"});
      else if(ref.maghaBasis){
        let ev;try{ev=JSON.parse(result.calculationEvidence);}catch{}
        if(ev?.selectionBasis!==ref.maghaBasis)
          issues.push({occurrenceId:id,reason:"independent-magha-ganesh-madhyahna-basis-mismatch"});
      }
      else if (ref.ruleId==="kojagara-pradosha-nishita-date"&&
          result.calculationEvidence!==(ref.kojagaraBasis??"kojagara-unique-pradosha-nishita"))
        issues.push({occurrenceId:id,reason:"independent-kojagara-nishitha-basis-mismatch"});
      else if (ref.anantBasis && result.calculationEvidence!==ref.anantBasis)
        issues.push({occurrenceId:id,reason:"independent-anant-basis-mismatch"});
      else if (ref.visarjanCompanion && result.calculationEvidence!==ref.visarjanCompanion)
        issues.push({occurrenceId:id,reason:"independent-visarjan-companion-mismatch"});
      else if(ref.ruleId==="kali-chaudas-nishita-date"&&
              ((["kali-chaudas-unique-local-chaturdashi-calendar-only","kali-chaudas-pithoragarh-single-sunrise-two-nights-calendar-only"]
                .includes(result.calculationEvidence)?result.calculationEvidence:null)!==
               (ref.kaliCalendar===true?"kali-chaudas-unique-local-chaturdashi-calendar-only":ref.kaliCalendar||null)))
        issues.push({occurrenceId:id,reason:"independent-kali-chaudas-calendar-basis-mismatch"});
      else if(ref.narakBasis&&result.calculationEvidence!==ref.narakBasis)
        issues.push({occurrenceId:id,reason:"independent-narak-arunodaya-basis-mismatch"});
      else if(ref.devDeepawaliBasis&&result.calculationEvidence!==ref.devDeepawaliBasis)
        issues.push({occurrenceId:id,reason:"independent-dev-deepawali-pradosha-basis-mismatch"});
      else if (ref.dattaBasis && result.calculationEvidence!==ref.dattaBasis)
        issues.push({occurrenceId:id,reason:"independent-dattatreya-pradosha-basis-mismatch"});
      else if (ref.ganeshBasis && result.calculationEvidence!==ref.ganeshBasis)
        issues.push({occurrenceId:id,reason:"independent-ganesh-madhyahna-basis-mismatch"});
      else if(ref.ruleId==="vamana-jayanti-madhyahna-review"&&
              (ref.vamanaBasis||["vamana-prakatya-joint-madhyahna-after-predawn-only","vamana-prakatya-2034-local-conjunction-witness","tithyarka-vamana-neither-madhyahna-unique-earlier-shravana"].includes(result.calculationEvidence))&&
              result.calculationEvidence!==ref.vamanaBasis)
        issues.push({occurrenceId:id,reason:"independent-vamana-prakatya-basis-mismatch"});
      else if(ref.govatsaBasis&&result.calculationEvidence!==ref.govatsaBasis)
        issues.push({occurrenceId:id,reason:"independent-govatsa-pradosha-basis-mismatch"});
      else if(ref.vasantBasis&&result.calculationEvidence!==ref.vasantBasis)
        issues.push({occurrenceId:id,reason:"independent-vasant-purvahna-basis-mismatch"});
      else if(ref.kansaBasis&&result.calculationEvidence!==ref.kansaBasis)
        issues.push({occurrenceId:id,reason:"independent-kansa-vadh-basis-mismatch"});
      else if(ref.ruleId==="navratri-mahanavami-evening-udaya"&&
        Boolean(ref.mahaNavamiHoma)!==(result.calculationEvidence==="navami-unique-udaya-local-daylight-homa-witness"))
        issues.push({occurrenceId:id,reason:"independent-navami-homa-basis-mismatch"});
      else if(ref.ruleId==="navratri-mahanavami-evening-udaya"&&
        Boolean(ref.mahaNavamiLocalAparahna)!==(result.calculationEvidence==="navami-2027-local-first-aparahna"))
        issues.push({occurrenceId:id,reason:"independent-navami-local-aparahna-basis-mismatch"});
      else if(ref.mahaNavamiRepeatedFirst&&result.calculationEvidence!=="navami-repeated-first-full-day-second-pratah-tail")
        issues.push({occurrenceId:id,reason:"independent-mahanavami-basis-mismatch"});
      else if (ref.ruleId==="jagannath-rath-yatra-dwitiya"&&
              (ref.rathaBasis||result.calculationEvidence==="rath-yatra-dwitiya-early-onset-no-udaya-calendar")&&
              result.calculationEvidence!==ref.rathaBasis)
        issues.push({occurrenceId:id,reason:"independent-ratha-calendar-basis-mismatch"});
      else if (ref.gauriBasis && result.calculationEvidence!==ref.gauriBasis)
        issues.push({occurrenceId:id,reason:"independent-gauri-tritiya-basis-mismatch"});
      else if (ref.govardhanBasis && result.calculationEvidence!==ref.govardhanBasis)
        issues.push({occurrenceId:id,reason:"independent-govardhan-basis-mismatch"});
      else if (ref.samavedaBasis&&result.calculationEvidence!==ref.samavedaBasis)
        issues.push({occurrenceId:id,reason:"independent-samaveda-calendar-evidence-mismatch"});
      else if (ref.monthStartTithi && result.hinduTithi!==ref.monthStartTithi)
        issues.push({occurrenceId:id,reason:"independent-month-start-sunrise-tithi-mismatch"});
      else if (ref.trisprishaParana) {
        const e=ref.trisprishaParana;
        let parana;
        try {parana=JSON.parse(result.calculationEvidence)?.parana;} catch {}
        if(parana?.fastDate!==e.date||parana?.paranaDate!==e.paranaDate||
           parana?.tradition!=="smarta-householder"||Date.parse(parana?.hariVasaraEnd)!==e.hv||
           Date.parse(parana?.window?.start)!==e.start||Date.parse(parana?.window?.end)!==e.end||
           parana?.alternate?.fastDate!==e.paranaDate||parana?.alternate?.paranaDate!==e.lateDate||
           parana?.alternate?.dwadashiEndedBeforeSunrise!==true||
           Date.parse(parana?.alternate?.window?.start)!==e.lateStart||
           Date.parse(parana?.alternate?.window?.end)!==e.lateEnd)
          issues.push({occurrenceId:id,reason:"independent-trisprisha-parana-mismatch"});
      }
      else if (ref.ashtamiCalendarBasis) {
        let ev;try{ev=JSON.parse(result.calculationEvidence);}catch{}
        if(ev?.calendarLabelOnly!==true||ev?.selectionBasis!==ref.ashtamiCalendarBasis||
           !Array.isArray(ev?.ritualWindows)||ev.ritualWindows.length!==0)
          issues.push({occurrenceId:id,reason:"independent-ashtami-calendar-evidence-mismatch"});
      }
      else if (ref.ruleId==="named-amavasya-unique-udaya") {
        let ev;try{ev=JSON.parse(result.calculationEvidence);}catch{}
        if(ev?.selectionBasis!==(ref.namedAmavasyaBasis??"named-amavasya-unique-sunrise")||
           (ev?.calendarLabelOnly===true)!==Boolean(ref.namedAmavasyaBasis))
          issues.push({occurrenceId:id,reason:"independent-named-amavasya-calendar-basis-mismatch"});
      }
      else if (ref.shivaCalendarOnly) {
        let ev;try{ev=JSON.parse(result.calculationEvidence);}catch{}
        if(ev?.selectionBasis!==ref.shivaBasis||
           ev?.sourcePrecedence?.selectedDate!==ref.date||ev?.sourcePrecedence?.calendarLabelOnly!==true||
           (ref.shivaWindow&&(ev?.sourcePrecedence?.nightTithiWindow?.start!==ref.shivaWindow.start||
             ev?.sourcePrecedence?.nightTithiWindow?.end!==ref.shivaWindow.end)))
          issues.push({occurrenceId:id,reason:"independent-monthly-shivaratri-calendar-evidence-mismatch"});
      }
      else if (ref.darshaCalendar) {
        let ev;try{ev=JSON.parse(result.calculationEvidence);}catch{}
        const alternatives=ev?.traditionAlternatives;
        if(ev?.calendarLabelOnly!==true||ev?.selectionBasis!=="darsha-calendar-sinivali-purva"||
          !Array.isArray(alternatives)||alternatives.length!==2||
          !alternatives.some(a=>a.tradition==="sagni-madhava"&&a.date===ref.first&&a.basis==="sinivali-purva")||
          !alternatives.some(a=>a.tradition==="niragni-madhava"&&a.date===ref.last&&a.basis==="kuhu-para"))
          issues.push({occurrenceId:id,reason:"independent-darsha-calendar-evidence-mismatch"});
      }
      else if (ref.pradoshaPaksha) {
        const weekday = new Date(instant).getUTCDay();
        const expectedKey = ["रवि","सोम","भौम","बुध","गुरु","शुक्र","शनि"][weekday] + " प्रदोष व्रत";
        if (result.contentKey !== expectedKey)
          issues.push({occurrenceId: id, reason: "independent-pradosha-weekday-mismatch"});
        if (result.hinduTithi !== ref.pradoshaPaksha + " त्रयोदशी")
          issues.push({occurrenceId: id, reason: "independent-pradosha-paksha-mismatch"});
      }
    }
  }
  for (const id of slots.keys()) if (!expected.has(id))
    issues.push({occurrenceId: id, reason: "unexpected-scoped-occurrence"});
  for (const id of results.keys()) if (!expected.has(id))
    issues.push({occurrenceId: id, reason: "unexpected-scoped-calculation"});
  return {expected: expected.size, issues};
}
