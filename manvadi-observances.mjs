import {completeDay,nextIndex} from "./festival-tithi-partitions.mjs";

// Dharmasindhu II, Chaitra, Manvadi-nirnaya. The names identify catalogue
// slots; only the month and zero-based tithi enter the calculation.
export const shuklaManvadi = Object.freeze([
  ["स्वायम्भुव","चैत्र",2], ["स्वरोचिष","चैत्र",14],
  ["वैवस्वत","ज्येष्ठ",14], ["रैवत","आषाढ़",9], ["चाक्षुष","आषाढ़",14],
  ["रुद्रसावर्णि","भाद्रपद",2], ["दक्षसावर्णि","आश्विन",8],
  ["तामस","कार्तिक",11], ["औत्तम","कार्तिक",14], ["धर्मसावर्णि","पौष",10],
  ["ब्रह्मसावर्णि","माघ",6], ["सावर्णि","फाल्गुन",14]
].map(Object.freeze));

const ms = Date.parse;
const iso = value => new Date(value).toISOString();
export function resolveShuklaManvadiCycles(days) {
  return resolveManvadiCycles(days,shuklaManvadi,0,0.5,"purvahna");
}

function resolveManvadiCycles(days,slots,from,to,windowName) {
  const results = [];
  for (const [name, month, index] of slots) {
    const matches = day => day.tithis.some(row => row.index === index);
    for (let i = 0; i < days.length; i++) {
      if (!matches(days[i])) continue;
      const first = i;
      while (i+1 < days.length && matches(days[i+1])) i++;
      const cycle = days.slice(first,i+1);
      // A day's noon masa can already be the next Purnimanta month on
      // Purnima. Assign month only from a sample inside the target tithi.
      const knownMonths = new Set();
      for (const day of cycle) {
        const noon = ms(day.date+"T06:30:00Z"); // annual Indian local noon sample
        for (const row of day.tithis.filter(row => row.index === index)) {
          if (ms(row.startTime) <= noon && noon < ms(row.endTime) && day.masa)
            knownMonths.add(day.masa);
          if (ms(row.startTime) === ms(day.sunrise) && day.sunriseMasa)
            knownMonths.add(day.sunriseMasa);
        }
      }
      const belongs = m => m === month || m === "अधिक "+month;
      const plausibleMonths = knownMonths.size ? [...knownMonths] : cycle.map(d => d.masa);
      if (!plausibleMonths.some(belongs)) continue;
      const before = days[first-1], after = days[i+1];
      const checked = before && after && [before,...cycle].every((day,offset) => {
        const next = days[first+offset];
        if (!completeDay(day,next)) return false;
        const lastIndex = day.tithis.at(-1).index;
        const firstIndex = next.tithis[0]?.index;
        return lastIndex === firstIndex || nextIndex(lastIndex) === firstIndex;
      });
      const windows = [];
      if (checked && knownMonths.size === 1) {
        for (const d of cycle) {
          const sunrise = ms(d.sunrise), daylight=ms(d.sunset)-sunrise;
          const windowStart=sunrise+daylight*from,windowEnd=sunrise+daylight*to;
          for (const row of d.tithis.filter(row => row.index === index)) {
            const start = Math.max(windowStart,ms(row.startTime));
            const end = Math.min(windowEnd,ms(row.endTime));
            if (end > start) windows.push({date:d.date,start:iso(start),end:iso(end)});
          }
        }
      }
      results.push({name,contentKey:name+" मन्वादि तिथि",month,index,monthKind:knownMonths.size !== 1 ? null :
        knownMonths.has(month) ? "regular" : "adhika", firstEvidenceDate:cycle[0].date,
        selectedDate:windows.length === 1 ? windows[0].date : null, windows,
        status:windows.length === 1 ? "date-selected-needs-source-approval" : "manual-review",
        reason:!checked ? "incomplete-cycle" : knownMonths.size !== 1 ? "month-unconfirmed" :
          windows.length === 0 ? "no-"+windowName+"-overlap" : windows.length > 1 ? "two-"+windowName+"-overlaps" : "unique-"+windowName+"-overlap",
        publishable:false});
    }
  }
  return results;
}

// Review distinct month/name hypotheses; the source uses Amanta labels in
// some traditions. Do not transfer the name Devavarni to a disputed slot.
// Dharmasindhu II Chaitra: fourth of five daylight parts, both regular and
// intercalary cycles for Manvadi shraddha. No generic Udaya fallback.
export const krishnaManvadiHypotheses=Object.freeze([
  ["printed-amanta-converted","इन्द्रसावर्णि","भाद्रपद",22],
  ["printed-amanta-converted","देवसावर्णि","भाद्रपद",29],
  ["printed-already-purnimanta","इन्द्रसावर्णि","श्रावण",22],
  ["printed-already-purnimanta","देवसावर्णि","श्रावण",29],
  ["dharmasindhu-amanta-converted","अमावस्या मन्वादि","चैत्र",29],
  ["dharmasindhu-already-purnimanta","अमावस्या मन्वादि","फाल्गुन",29]
].map(Object.freeze));

export function reviewKrishnaManvadiCycles(days){
  return krishnaManvadiHypotheses.flatMap(([hypothesis,name,month,index])=>
    resolveManvadiCycles(days,[[name,month,index]],3/5,4/5,"aparahna").map(r=>{
      const {selectedDate,...evidence}=r;
      return {...evidence,hypothesis,windowPolicy:"dharmasindhu-fourth-fifth-daylight",
        candidateDate:selectedDate,selectedDate:null,
        status:"manual-review",autoApproved:false,publishable:false};
    }));
}


// Stable lunar slots, not asserted historical Yuga names. The Purnimanta
// convention is explicit; alternate literal Krishna labels stay diagnostic.
// Both regular and intercalary cycles are retained for the shraddha context.
export const yugadiSlots=Object.freeze([
  Object.freeze({id:"vaishakha-shukla-tritiya",month:"वैशाख",index:2,existingName:"त्रेतायुग",printedName:"सत्ययुग"}),
  Object.freeze({id:"kartika-shukla-navami",month:"कार्तिक",index:8,existingName:"सतयुग",printedName:"त्रेतायुग"}),
  Object.freeze({id:"ashwina-krishna-trayodashi",month:"आश्विन",index:27,existingName:"कलियुग",printedName:"द्वापरयुग",literalMonth:"भाद्रपद"}),
  Object.freeze({id:"phalguna-krishna-amavasya",month:"फाल्गुन",index:29,existingName:"द्वापरयुग",printedName:"कलियुग",literalMonth:"माघ"})
]);

export function reviewYugadiCycles(days){
  return yugadiSlots.flatMap(slot=>{
    const monthOptions=[{month:slot.month,monthConvention:"purnimanta-normalized"}];
    if(slot.literalMonth)monthOptions.push({month:slot.literalMonth,monthConvention:"printed-already-purnimanta"});
    const windows=slot.index<15?[{from:0,to:.5,id:"purvahna-first-half-daylight"}]:[
      {from:.6,to:.8,id:"dharmasindhu-fourth-fifth-daylight"},
      {from:.5,to:1,id:"nirnayasindhu-half-day-aparahna-hypothesis"}
    ];
    return monthOptions.flatMap(({month,monthConvention})=>windows.flatMap(w=>
      resolveManvadiCycles(days,[[slot.id,month,slot.index]],w.from,w.to,slot.index<15?"purvahna":"aparahna").map(r=>{
        const {name,contentKey,selectedDate,...evidence}=r;
        return {...evidence,slotId:slot.id,monthConvention,windowPolicy:w.id,
          namingAlternatives:{existingCatalogue:slot.existingName,printedReference:slot.printedName},
          candidateDate:selectedDate,selectedDate:null,status:"manual-review",autoApproved:false,publishable:false};
      })));
  });
}
