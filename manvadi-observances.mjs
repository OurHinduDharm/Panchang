import {reviewTithiWindowCycles} from "./festival-tithi-partitions.mjs";

// Dharmasindhu II, Chaitra, Manvadi-nirnaya. The names identify catalogue
// slots; only the month and zero-based tithi enter the calculation.
export const shuklaManvadi = Object.freeze([
  ["स्वायम्भुव","चैत्र",2], ["स्वरोचिष","चैत्र",14],
  ["वैवस्वत","ज्येष्ठ",14], ["रैवत","आषाढ़",9], ["चाक्षुष","आषाढ़",14],
  ["रुद्रसावर्णि","भाद्रपद",2], ["दक्षसावर्णि","आश्विन",8],
  ["तामस","कार्तिक",11], ["औत्तम","कार्तिक",14], ["धर्मसावर्णि","पौष",10],
  ["ब्रह्मसावर्णि","माघ",6], ["सावर्णि","फाल्गुन",14]
].map(Object.freeze));

export function resolveShuklaManvadiCycles(days) {
  return resolveManvadiCycles(days,shuklaManvadi,0,0.5,"purvahna");
}

function resolveManvadiCycles(days,slots,from,to,windowName) {
  const windowForDay = day => {
    const sunrise = Date.parse(day.sunrise), daylight = Date.parse(day.sunset)-sunrise;
    return [sunrise+daylight*from,sunrise+daylight*to];
  };
  return reviewTithiWindowCycles(days,slots,windowForDay,windowName)
    .map(row => ({...row,contentKey:row.name+" मन्वादि तिथि"}));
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
  // Smritichandrika, Shraddhakala, quotes Brahmapurana for Magha Purnima.
  // This is an alternative to the fourth slot, not a fifth catalogue event.
  const fullMoonVariant = {
    id:"magha-shukla-purnima", month:"माघ", index:14,
    source:"smritichandrika-brahmapurana", sourceName:"कलियुग",
    alternativeTo:"phalguna-krishna-amavasya"
  };
  return [...yugadiSlots,fullMoonVariant].flatMap(slot=>{
    const monthOptions=[{month:slot.month,monthConvention:"purnimanta-normalized"}];
    if(slot.literalMonth)monthOptions.push({month:slot.literalMonth,monthConvention:"printed-already-purnimanta"});
    const windows=slot.index<15?[{from:0,to:.5,id:"purvahna-first-half-daylight"}]:[
      {from:.6,to:.8,id:"dharmasindhu-fourth-fifth-daylight"},
      {from:.5,to:1,id:"nirnayasindhu-half-day-aparahna-hypothesis"}
    ];
    // Purusharthachintamani explicitly uses amanta for the two dark slots.
    // Keep its shraddha evidence attached to the same cycle, without creating
    // another festival card or changing the candidate of the other authority.
    const shukla = slot.index < 15;
    const narrowCycles = resolveManvadiCycles(days, [[slot.id,slot.month,slot.index]],
      shukla ? 6/15 : 1/2, shukla ? 1/2 : 9/15, "yugadi-shraddha");
    const narrowByCycle = new Map(narrowCycles.map(cycle => {
      const {windows,reason} = cycle;
      let candidateDate = cycle.selectedDate;
      let decision = reason;
      if (shukla && reason === "two-yugadi-shraddha-overlaps" && windows.length === 2 &&
          Date.parse(windows[1].date) - Date.parse(windows[0].date) === 86400000) {
        candidateDate = windows[1].date;
        decision = "later-of-two-covered-ritual-periods";
      }
      if (shukla && reason === "no-yugadi-shraddha-overlap") {
        // Apply ubhayatra avyapti only when the tithi belongs to two
        // consecutive local days, between their respective ritual periods.
        const first = days.findIndex(day => day.date === cycle.firstEvidenceDate);
        const later = days[first+1];
        if (later?.tithis.some(row => row.index === slot.index)) {
          candidateDate = later.date;
          decision = "later-of-two-uncovered-ritual-periods";
        }
      }
      return [cycle.firstEvidenceDate, {candidateDate,reason:decision,windows,publishable:false}];
    }));
    return monthOptions.flatMap(({month,monthConvention})=>windows.flatMap(w=>
      resolveManvadiCycles(days,[[slot.id,month,slot.index]],w.from,w.to,slot.index<15?"purvahna":"aparahna").map(r=>{
        const {name,contentKey,selectedDate,...evidence}=r;
        return {...evidence,slotId:slot.id,monthConvention,windowPolicy:w.id,
          ...(monthConvention === "purnimanta-normalized" ? {
            purusharthachintamaniShraddha:narrowByCycle.get(r.firstEvidenceDate)
          } : {}),
          ...(slot.source ? {source:slot.source,sourceName:slot.sourceName,alternativeTo:slot.alternativeTo}
            : {namingAlternatives:{existingCatalogue:slot.existingName,printedReference:slot.printedName}}),
          candidateDate:selectedDate,selectedDate:null,status:"manual-review",autoApproved:false,publishable:false};
      })));
  });
}
