import test from "node:test";
import assert from "node:assert/strict";
const { resolveSamavedaAnnualDecision } = await import("../samaveda-annual-review.js");
import panchangPackage from "@ishubhamx/panchangam-js";
const {getPanchangam,Observer}=panchangPackage;

const d = value => new Date(value).toISOString();
function day(date, sunrise, sunset, intervals, extra = {}) {
  return {
    date, sunrise:d(sunrise), sunset:d(sunset),
    masa:"भाद्रपद", paksha:"शुक्ल पक्ष", tithi:"द्वितीया",
    nakshatra:"हस्त", nakshatraIntervals:intervals,
    ...extra
  };
}

test("annual resolver selects the second day when Hasta covers Aparahna on both days", () => {
  const records = [
    day("2026-09-12","2026-09-12T00:30:00Z","2026-09-12T12:30:00Z",[
      {index:12,startTime:d("2026-09-12T07:00:00Z"),endTime:d("2026-09-12T12:00:00Z")}
    ]),
    day("2026-09-13","2026-09-13T00:30:00Z","2026-09-13T12:30:00Z",[
      {index:12,startTime:d("2026-09-13T00:00:00Z"),endTime:d("2026-09-13T08:00:00Z")}
    ])
  ];
  const result = resolveSamavedaAnnualDecision(records);
  assert.equal(result.status,"selected");
  assert.equal(result.date,"2026-09-13");
  assert.equal(result.calculationStatus,"calculated-approved");
  assert.equal(result.reviewStatus,"approved");
});

test("annual resolver refuses scalar Hasta labels when exact nakshatra intervals are absent", () => {
  const records = [day("2026-09-12","2026-09-12T00:30:00Z","2026-09-12T12:30:00Z",[])];
  const result = resolveSamavedaAnnualDecision(records);
  assert.equal(result.status,"unavailable");
  assert.equal(result.date,null);
  assert.equal(result.coverage.daysWithExactHastaIntervals,0);
});

test("annual resolver carries location-specific Sankranti timestamps into the decision", () => {
  const records = [
    day("2026-09-12","2026-09-12T00:30:00Z","2026-09-12T12:30:00Z",[
      {index:12,startTime:d("2026-09-12T07:00:00Z"),endTime:d("2026-09-12T12:00:00Z")}
    ],{sankrantiTimes:[d("2026-09-12T08:00:00Z")]})
  ];
  const result = resolveSamavedaAnnualDecision(records);
  assert.equal(result.coverage.daysWithSankrantiTimes,1);
  assert.equal(result.reviewStatus,"approved");
});

test("annual Upakarma decision exposes no community-selection option", () => {
  const result = resolveSamavedaAnnualDecision([]);
  assert.equal(result.status,"unavailable");
  assert.equal(Object.hasOwn(result,"sampradaya"),false);
});

test("pinned Panchanga engine resolves real annual Samaveda dates for 2026–2030", () => {
  const observer = new Observer(29.58,80.22,1650);
  const years = [2026,2027,2028,2029,2030];
  const expectedDates = {2026:"2026-09-12",2027:"2027-09-03",2028:"2028-08-23",2029:"2029-09-10",2030:"2030-08-31"};
  const monthNames = {Bhadrapada:"भाद्रपद",Shravana:"श्रावण",Ashadha:"आषाढ़"};
  for (const year of years) {
    const count = (Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
    const annualDays = [];
    for (let offset=0; offset<count; offset++) {
      const date = new Date(Date.UTC(year,0,1+offset,6,30));
      const iso = year+"-"+String(date.getUTCMonth()+1).padStart(2,"0")+"-"+String(date.getUTCDate()).padStart(2,"0");
      const p = getPanchangam(date,observer,{timezoneOffset:330});
      const raw = value => value && typeof value==="object" ? value.name??value.hindi??value.value??value.index??value.number??"" : value??"";
      const rawMasa = raw(p.masa??p.month);
      const rawPaksha = String(raw(p.paksha));
      const tithiIndex = Number(raw(p.tithi));
      const paksha = /krishna/i.test(rawPaksha) ? "कृष्ण पक्ष" : /shukla/i.test(rawPaksha) ? "शुक्ल पक्ष" : tithiIndex>=15 ? "कृष्ण पक्ष" : "शुक्ल पक्ष";
      annualDays.push({
        date:iso,
        sunrise:p.sunrise ? new Date(p.sunrise).toISOString() : null,
        sunset:p.sunset ? new Date(p.sunset).toISOString() : null,
        masa:monthNames[rawMasa]??String(rawMasa),
        paksha,
        tithi:String(raw(p.tithi)),
        nakshatraIntervals:Array.isArray(p.nakshatras)?p.nakshatras:[],
        sunRashi:p.sunRashi,
        sankrantiTimes:[]
      });
    }
    const result = resolveSamavedaAnnualDecision(annualDays);
    assert.equal(result.status,"selected",year+" must resolve from real exact Panchanga intervals");
    assert.match(result.date,/^\d{4}-\d{2}-\d{2}$/);
    assert.equal(result.date,expectedDates[year],year+" must match the verified published date");
    assert.equal(result.reviewStatus,"approved");
    assert.equal(result.coverage.daysScanned,count);
    assert.ok(result.coverage.daysWithExactHastaIntervals>0,year+" must include exact Hasta intervals");
    console.log("SAMAVEDA_ANNUAL_RESULT",year,result.date,result.label);
    if(year===2026) assert.equal(result.date,"2026-09-12","2026 must match the already reviewed Pithoragarh observance");
  }
});

test("annual resolver detects an eclipse interval that overlaps the Hindu day even when its start is before the day boundary", () => {
  const records = [
    day("2026-09-11","2026-09-11T00:30:00Z","2026-09-11T12:30:00Z",[]),
    day("2026-09-12","2026-09-12T00:30:00Z","2026-09-12T12:30:00Z",[
      {index:12,startTime:d("2026-09-12T07:00:00Z"),endTime:d("2026-09-12T12:00:00Z")}
    ],{
      grahanaIntervals:[{
        startTime:d("2026-09-11T18:20:00Z"),
        endTime:d("2026-09-11T18:40:00Z")
      }]
    }),
    day("2026-09-13","2026-09-13T00:30:00Z","2026-09-13T12:30:00Z",[])
  ];
  records[0].nakshatraIntervals=[{index:3,startTime:d("2026-09-11T00:30:00Z"),endTime:d("2026-09-11T12:30:00Z")}];
  records[2].nakshatraIntervals=[{index:3,startTime:d("2026-09-13T00:30:00Z"),endTime:d("2026-09-13T12:30:00Z")}];
  const result = resolveSamavedaAnnualDecision(records);
  assert.equal(result.status,"selected-with-shanti");
  assert.equal(result.date,"2026-09-12");
  assert.equal(result.requiresShanti,true);
  assert.equal(result.coverage.daysWithEclipseData,1);
});


test("annual adapter preserves explicit dosha flags and singular event evidence", () => {
  const timestamp = d("2026-09-12T08:00:00Z");
  const interval = {startTime: timestamp, endTime: d("2026-09-12T09:00:00Z")};
  for (const [extra, eclipseCount, sankrantiCount] of [
    [{grahana:true},1,0],
    [{eclipse:true},1,0],
    [{sankranti:true},0,0],
    [{dosha:{eclipse:true}},1,0],
    [{grahanaTime:timestamp},1,0],
    [{eclipseTime:timestamp},1,0],
    [{sankrantiTime:timestamp},0,1],
    [{grahanaIntervals:interval},1,0],
    [{eclipseIntervals:interval},1,0],
    [{grahanaTimes:timestamp},1,0],
    [{sankrantiTimes:timestamp},0,1]
  ]) {
    const sample = [
      day("2026-09-11","2026-09-11T00:30:00Z","2026-09-11T12:30:00Z",[
        {index:11,startTime:d("2026-09-11T00:30:00Z"),endTime:d("2026-09-11T12:30:00Z")}
      ]),
      day("2026-09-12","2026-09-12T00:30:00Z","2026-09-12T12:30:00Z",[
        {index:12,startTime:d("2026-09-12T07:00:00Z"),endTime:d("2026-09-12T12:00:00Z")}
      ],extra),
      day("2026-09-13","2026-09-13T00:30:00Z","2026-09-13T12:30:00Z",[
        {index:13,startTime:d("2026-09-13T00:30:00Z"),endTime:d("2026-09-13T12:30:00Z")}
      ])
    ];
    const result = resolveSamavedaAnnualDecision(sample);
    assert.equal(result.status,"selected-with-shanti",JSON.stringify(extra));
    assert.equal(result.date,"2026-09-12");
    assert.equal(result.requiresShanti,true);
    assert.equal(result.coverage.daysWithEclipseData,eclipseCount);
    assert.equal(result.coverage.daysWithSankrantiTimes,sankrantiCount);
  }
});


test("ordinary Bhadrapada Hasta takes precedence over an earlier adhika passage", async () => {
  const {readFile} = await import("node:fs/promises");
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url),"utf8"));
  const original=JSON.stringify(annual.dailyPanchang);
  const result=resolveSamavedaAnnualDecision(annual.dailyPanchang);
  // Archived 2031 ephemeris has two complete Hasta passages. Drik's
  // 2031 Kalamb calendar gives Sep 18; Pithoragarh's own calculated
  // regular Hasta covers its full Aparahna that day.
  assert.equal(result.date,"2031-09-18");
  assert.equal(result.status,"selected");
  const sample=annual.dailyPanchang.find(d=>d.date===result.date);
  assert.equal(sample.masa,"भाद्रपद");
  const start=Date.parse(sample.sunrise),end=Date.parse(sample.sunset);
  const hasta=sample.nakshatraIntervals.find(n=>n.index===12);
  assert.ok(Date.parse(hasta.startTime)<=start+(end-start)*3/5);
  assert.ok(Date.parse(hasta.endTime)>=start+(end-start)*4/5);
  assert.equal(JSON.stringify(annual.dailyPanchang),original);
  // A caller supplying only an intercalary passage retains the existing
  // tradition-specific result; it is not a complete annual release proof.
  const adhikaOnly=annual.dailyPanchang.filter(d=>d.date<"2031-09-01");
  assert.equal(resolveSamavedaAnnualDecision(adhikaOnly).date,"2031-08-22");
});


test("Pithoragarh 2029–2040 Samaveda date-only owner reference audit", {timeout:240000}, async () => {
  const {extractAnnualPanchangDay}=await import("../scripts/generate-annual-dwadashi-review.mjs");
  const {findAnnualSolarIngress}=await import("../scripts/annual-solar-ingress.mjs");
  const {collectLocalEclipseEvidence,attachLocalEclipseEvidence}=await import("../scripts/annual-local-eclipse-evidence.mjs");
  // Drik Panchang app, Pithoragarh, supplied by owner 9 Dec 2026.
  // The source displays dates only; no Hasta timestamps or muhurta.
  // These values are comparison witnesses, NEVER calendar inputs.
  const reference={
    2029:"2029-09-10",2030:"2030-08-31",2031:"2031-09-18",
    2032:"2032-09-07",2033:"2033-08-28",2034:"2034-09-14",
    2035:"2035-09-04",2036:"2036-08-24",2037:"2037-09-11",
    2038:"2038-09-01",2039:"2039-08-23",2040:"2040-09-08"
  };
  const location={name:"पिथौरागढ़",latitude:29.5828,longitude:80.2182,elevation:1650};
  const observer=new Observer(location.latitude,location.longitude,location.elevation);
  const reports=[];
  for(let year=2029;year<=2040;year++){
    try{
      // Fixed seasonal scan, independent of reference dates. Includes
      // Shravana/Bhadrapada candidates, adhika cycles and adjacent days.
      const days=[];
      for(let t=Date.UTC(year,5,15,6,30);t<=Date.UTC(year,9,31,6,30);t+=86400000){
        const instant=new Date(t);
        const p=getPanchangam(instant,observer,{timezoneOffset:330,calendarType:"purnimanta"});
        days.push(extractAnnualPanchangDay(p,instant.toISOString().slice(0,10),instant));
      }
      const ingress=[];
      for(let i=1;i<days.length;i++){
        if(days[i-1].sunRashiIndex===days[i].sunRashiIndex)continue;
        const time=findAnnualSolarIngress(days[i-1],days[i]);
        assert.ok(time,"missing ingress "+year+" "+days[i].date);
        ingress.push(time);
      }
      for(let i=1;i<days.length-1;i++){
        const before=(Date.parse(days[i-1].sunset)+Date.parse(days[i].sunrise))/2;
        const after=(Date.parse(days[i].sunset)+Date.parse(days[i+1].sunrise))/2;
        days[i].sankrantiTimes=ingress.filter(t=>Date.parse(t)>=before&&Date.parse(t)<after);
      }
      const annotated=attachLocalEclipseEvidence(days,await collectLocalEclipseEvidence(year,location),year);
      const decision=resolveSamavedaAnnualDecision(annotated);
      const selected=annotated.find(d=>d.date===decision.date);
      assert.ok(selected?.grahanaVisibilityChecked,"unchecked candidate "+year);
      const start=Date.parse(selected.sunrise),end=Date.parse(selected.sunset);
      const windows=selected.nakshatraIntervals.filter(n=>Number(n.index)===12).map(n=>[
        Math.max(Date.parse(n.startTime),start+(end-start)*3/5),
        Math.min(Date.parse(n.endTime),start+(end-start)*4/5)
      ]).filter(([a,b])=>b>a).map(([a,b])=>({startTime:new Date(a).toISOString(),endTime:new Date(b).toISOString()}));
      reports.push({year,expected:reference[year],calculated:decision.date,status:decision.status,
        masa:selected.masa,label:decision.label,requiresShanti:decision.requiresShanti,
        localEclipseChecked:selected.grahanaVisibilityChecked,
        hastaAparahna:windows,dateMatches:decision.date===reference[year]});
    }catch(error){reports.push({year,expected:reference[year],dateMatches:false,error:String(error?.message??error)});}
  }
  console.log("SAMAVEDA_2029_2040_DATE_AUDIT="+JSON.stringify(reports));
  assert.equal(reports.length,12);
  assert.deepEqual(reports.filter(r=>!r.dateMatches),[],"Independent date audit discrepancies must remain unresolved");
});

test("Pithoragarh 2027: only the second day has Hasta-Aparahna overlap", {timeout:60000}, async () => {
  const {generateYear}=await import("../scripts/generate-annual-dwadashi-review.mjs");
  const {ordinarySamavedaWitness}=await import("../scripts/annual-samaveda-witness.mjs");
  const {majorFestivalRules}=await import("../scripts/permanent-seasonal-festival-rules.mjs");
  const year=2027;
  const {annualReview:{dailyPanchang:days}}=await generateYear(year,{
    includeLegacyCatalogue:false,includeLocalEclipseEvidence:true
  });
  const first="2027-09-02",date="2027-09-03";
  const check=rows=>ordinarySamavedaWitness(year,rows);
  assert.deepEqual(check(days),{date,first,last:date,fullAparahna:false});
  const rule=majorFestivalRules.find(x=>x.ruleId==="samaveda-upakarma-aparahna");
  assert.deepEqual(rule.calculate({year,dailyPanchang:days}),{
    date,evidence:"samaveda-regular-hasta-second-day-partial-aparahna-local-dosha-checked"
  });
  const edit=(target,change)=>days.map(d=>d.date===target?change(d):d);
  assert.equal(check(edit(first,d=>({...d,grahanaVisibilityChecked:false}))),null);
  assert.equal(check(edit(date,d=>({...d,sankranti:true}))),null);
  assert.equal(check(edit(date,d=>({...d,grahanaIntervals:[
    {startTime:"2027-09-03T07:00:00.000Z",endTime:"2027-09-03T07:02:00.000Z"}
  ]}))),null);
  // Extend the first day's tail past its sunrise handoff without changing
  // its Aparahna overlap. The witness must not accept disconnected pieces.
  assert.equal(check(edit(first,d=>({...d,nakshatraIntervals:d.nakshatraIntervals.map(n=>
    n.index===12?{...n,endTime:"2027-09-03T00:18:00.000Z"}:n
  )}))),null);
  // Keep complete, sequential partitions but end Hasta before Aparahna.
  assert.equal(check(edit(date,d=>{
    const boundary="2027-09-03T07:00:00.000Z";
    return {...d,nakshatraIntervals:d.nakshatraIntervals.map(n=>
      n.index===12?{...n,endTime:boundary}:n.index===13?{...n,startTime:boundary}:n
    )};
  })),null);
});

test("the 2030 Pithoragarh Samaveda card agrees with full local Hasta Aparahna and checked eclipse evidence", async()=>{
  const {readFile} = await import("node:fs/promises");
  const {collectLocalEclipseEvidence,attachLocalEclipseEvidence} = await import("../scripts/annual-local-eclipse-evidence.mjs");
  const {ordinarySamavedaWitness} = await import("../scripts/annual-samaveda-witness.mjs");
  const read = async path=>JSON.parse(await readFile(new URL(path,import.meta.url),"utf8"));
  const annual=await read("../data/ohd-annual-panchang-review-2030.json");
  assert.equal(ordinarySamavedaWitness(2030,annual.dailyPanchang),null,
    "missing archived eclipse evidence cannot count as a clear day");
  const eclipses=await collectLocalEclipseEvidence(2030,annual.location);
  const days=attachLocalEclipseEvidence(annual.dailyPanchang,eclipses,2030);
  const witness=ordinarySamavedaWitness(2030,days);
  assert.deepEqual(witness,{date:"2030-08-31",first:"2030-08-31",last:"2030-09-01",fullAparahna:true});
  const cards=(await Promise.all([8,9].map(m=>read(`../data/festivals/2030-0${m}.json`))))
    .flatMap(month=>month.events.filter(e=>e.title==="सामवेदियों का उपाकर्म"));
  assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),[[witness.date,"samaveda-upakarma-aparahna"]]);
});
