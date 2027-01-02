import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {kashyapaBhadraLimbPeriods,bhadraDisplayPeriods,bhadraMuhurtaPeriods,bhadraDisplayState,bhadraPartDisplaySegments,selectBhadraInterval,findBhadraTithi,bhadraResidencePeriods,bhadraDisplayWithResidence} from "../bhadra-display-policy.mjs";
const d=(time,day="2026-12-03")=>new Date(day+"T"+time+":00+05:30");
const base={start:d("10:55"),end:d("23:03"),sunrise:d("06:50"),sunset:d("17:20"),
 previousSunset:d("17:20","2026-12-02"),nextSunrise:d("06:51","2026-12-04"),
 niwas:"मृत्युलोक",bhadraHalf:"उत्तरार्ध"};
test("uttarardha only receives relief until sunset; exact boundary changes state",()=>{
 const periods=bhadraDisplayPeriods(base);
 assert.deepEqual(periods.map(p=>[+p.start,+p.end,p.state]),[
  [+base.start,+base.sunset,"relief"],[+base.sunset,+base.end,"avoid"]]);
 assert.equal(bhadraDisplayState(periods,d("16:57")).showDetails,false);
 assert.equal(bhadraDisplayState(periods,base.sunset).state,"avoid");
 assert.equal(bhadraDisplayState(periods,null).state,"mixed");
 const parts=bhadraPartDisplaySegments({start:d("13:20"),end:d("17:48")},periods);
 assert.deepEqual(parts.map(p=>p.state),["relief","avoid"]);
 assert.equal(+parts[0].end,+parts[1].start);
});
test("purvardha receives night relief on both sides of the local daytime",()=>{
 const periods=bhadraDisplayPeriods({...base,start:d("05:00"),bhadraHalf:"पूर्वार्ध"});
 assert.deepEqual(periods.map(p=>[+p.start,+p.end,p.state]),[
  [+d("05:00"),+base.sunrise,"relief"],[+base.sunrise,+base.sunset,"avoid"],[+base.sunset,+base.end,"relief"]]);
 assert.equal(bhadraDisplayState(periods,base.sunrise).state,"avoid");
 assert.equal(bhadraDisplayState(periods,base.sunset).state,"relief");
});
test("non-earth residence has no adverse effect sections",()=>{
 for(const niwas of ["स्वर्ग","पाताल"]){
  const periods=bhadraDisplayPeriods({...base,niwas});
  assert.equal(periods.length,1);
  assert.equal(periods[0].state,"relief");
  assert.equal(bhadraDisplayState(periods,d("16:57")).icon,"🟢");
  assert.equal(bhadraDisplayState(periods,null).showDetails,false);
  assert.ok(bhadraPartDisplaySegments({start:base.start,end:base.end},periods).every(p=>p.state==="relief"));
 }
});
test("Muhurta policy does not turn day-night parihara into unconditional approval",()=>{
 const periods=bhadraMuhurtaPeriods(base);
 assert.deepEqual(periods.map(p=>[p.state,p.reason]),[
  ["conditional","day-night-urgency-required"],["avoid","residence"]
 ]);
 // The daily Panchang display remains informational and unchanged.
 assert.equal(bhadraDisplayPeriods(base)[0].state,"relief");
});
test("Muhurta policy keeps disputed non-earth residence unresolved",()=>{
 for(const niwas of ["स्वर्ग","पाताल"]){
  const [period]=bhadraMuhurtaPeriods({...base,niwas});
  assert.equal(period.state,"unknown");
  assert.equal(period.reason,"residence-opinion-unresolved");
 }
});
test("missing solar or residence evidence never implies unsupported relief or adverse effects",()=>{
 const missing=bhadraDisplayPeriods({...base,sunrise:null,sunset:null,previousSunset:null,nextSunrise:null});
 assert.equal(missing[0].state,"unknown");
 assert.equal(bhadraDisplayState(missing,d("12:00")).showDetails,false);
 const unknown=bhadraDisplayPeriods({...base,niwas:"—",bhadraHalf:null});
 assert.equal(unknown[0].state,"unknown");
 assert.deepEqual(bhadraDisplayPeriods({...base,end:base.start}),[]);
 assert.equal(bhadraDisplayState([],null).state,"unknown");
});
test("fully adverse periods retain visible limb list",()=>{
 const periods=bhadraDisplayPeriods({...base,end:d("16:30"),bhadraHalf:"पूर्वार्ध"});
 assert.equal(bhadraDisplayState(periods,null).showDetails,true);
 assert.equal(bhadraDisplayState(periods,d("12:00")).icon,"🔴");
});
test("daily card keeps essential Bhadra details while extended explanations live in Panchang Gyan",async()=>{
 const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 const {getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
 const guide=getShastriyaDetails("bhadra","भद्रा",null);
 const rows=new Map(guide.rows);
 assert.ok(source.includes('${bhadraDisplay.icon} भद्रा (विष्टि करण)'));
 assert.ok(source.includes("bhadraDisplayState(bhadra.displayPeriods,referenceNow)"));
 assert.ok(source.includes("भद्रा काल"));
 assert.ok(source.includes("सम्बद्ध तिथि"));
 assert.ok(source.includes("bhadra.residences"));
 assert.ok(source.includes("bhadra.shastriyaPhal"));
 assert.ok(source.includes("दिन/रात्रि परिहार"));
 assert.ok(source.includes("मुख / पुच्छ"));
 assert.ok(source.includes('renderShastriyaDisclosure("bhadra","भद्रा","भद्रा")'));
 assert.ok(!source.includes("const effect=getPartEffect(part.name)"));
 assert.ok(!source.includes("रत्नमाला की तिथि-प्रहर मुख-पुच्छ सारणी"));
 assert.ok(rows.get("नारदपुराण के छह अंग").includes("गल"));
 assert.ok(rows.get("नारदपुराण के छह अंग").includes("वक्ष"));
 assert.ok(rows.get("काश्यप अंग-काल गणना").includes("त्रैराशिक"));
 assert.ok(rows.get("रत्नमाला — मुख एवं पुच्छ").includes("चतुर्दशी १/४"));
 assert.ok(!source.includes("tithiDuration / 8"));
 assert.ok(!source.includes("tithiDuration / 12"));
 assert.ok(!source.includes("tithiDuration / 20"));
});

test("Vishti is detected even if the sunrise tithi is not a Bhadrā tithi",()=>{
 const t0=d("08:00"),mid=d("20:00"),end=d("08:00","2026-12-04");
 const p={tithi:2,tithis:[{index:3,startTime:t0,endTime:end}],karanas:[{name:"Vishti",startTime:mid,endTime:d("06:50","2026-12-04")}]};
 const next={tithi:3,tithiStartTime:t0,tithiEndTime:end,karanas:[{name:"Vishti",startTime:d("06:50","2026-12-04"),endTime:end}]};
 const sources=[null,p,next];
 const vishti=selectBhadraInterval(sources,d("00:00"),d("00:00","2026-12-04"),null);
 assert.equal(+vishti.start,+mid);assert.equal(+vishti.end,+end);
 const t=findBhadraTithi(sources,vishti);
 assert.equal(t.index,3);assert.equal(t.half,"उत्तरार्ध");
 assert.equal(+t.start,+t0);assert.equal(+t.end,+end);
});
test("one-minute boundary rounding does not discard a valid first-half Vishti tithi",()=>{
 const vishti={
  start:new Date("2026-01-02T13:24:53.730Z"),
  end:new Date("2026-01-02T23:41:43.043Z")
 };
 const source={
  tithi:14,
  tithiStartTime:new Date("2026-01-02T13:23:53.618Z"),
  tithiEndTime:new Date("2026-01-03T10:02:49.859Z")
 };
 const tithi=findBhadraTithi([source],vishti);
 assert.ok(tithi,"a 60.112-second engine boundary offset must remain matchable");
 assert.equal(tithi.index,14);
 assert.equal(tithi.half,"पूर्वार्ध");
 assert.equal(+tithi.start,+source.tithiStartTime);
 assert.equal(+tithi.end,+source.tithiEndTime);
});
test("unrelated or clipped tithi cannot supply a guessed prahara",()=>{
 const vishti={start:d("08:00"),end:d("20:00")};
 assert.equal(findBhadraTithi([{tithi:2,tithiStartTime:d("00:00"),tithiEndTime:d("08:00")}],vishti),null);
 assert.equal(findBhadraTithi([{tithis:[{index:7,startTime:d("08:00"),endTime:d("14:00")}]}],vishti),null);
 const result=findBhadraTithi([{tithis:[{index:7,startTime:d("08:00"),endTime:d("06:50","2026-12-04")}]},{tithis:[{index:7,startTime:d("06:50","2026-12-04"),endTime:d("08:00","2026-12-04")}]}],vishti);
 assert.equal(result.index,7);assert.equal(result.half,"पूर्वार्ध");
});

test("Moon sign ingress changes the residence and parihara at the same instant",()=>{
 const ingress=d("16:00");
 const moonAt=t=>90+(t-+ingress)/3600000*0.5;
 const residences=bhadraResidencePeriods(base.start,base.end,moonAt);
 assert.deepEqual(residences.map(r=>r.niwas),["स्वर्ग","मृत्युलोक"]);
 assert.ok(Math.abs(+residences[1].start-+ingress)<=1000);
 const periods=bhadraDisplayWithResidence({...base,bhadraHalf:"पूर्वार्ध"},residences);
 assert.equal(bhadraDisplayState(periods,d("15:00")).state,"relief");
 assert.equal(bhadraDisplayState(periods,d("16:30")).state,"avoid");
 assert.equal(bhadraDisplayState(periods,d("18:30")).state,"relief");
});
test("lunar longitude wrap and missing ephemeris do not invent residence",()=>{
 const ingress=d("16:00");
 const periods=bhadraResidencePeriods(base.start,base.end,t=>360+(t-+ingress)/3600000*0.5);
 assert.deepEqual(periods.map(r=>r.rashiIndex),[11,0]);
 assert.deepEqual(bhadraResidencePeriods(base.start,base.end,()=>NaN),[]);
 assert.equal(bhadraDisplayState(bhadraDisplayWithResidence({...base,bhadraHalf:"पूर्वार्ध"},[]),d("12:00")).state,"unknown");
});

test("pinned Panchang engine supplies actual Vishti tithi across adjacent local days",async()=>{
 const {getPanchangam,Observer}=await import("@ishubhamx/panchangam-js");
 const observer=new Observer(29.5828,80.2182,1650);
 const dateAt=i=>new Date(Date.UTC(2026,11,1+i,6,30));
 const midnight=i=>new Date(Date.UTC(2026,11,1+i)-330*60000);
 const rows=Array.from({length:17},(_,i)=>getPanchangam(dateAt(i-1),observer,{timezoneOffset:330,calendarType:"purnimanta"}));
 const seen=new Set();
 for(let i=0;i<15;i++){
  const sources=rows.slice(i,i+3);
  const vishti=selectBhadraInterval(sources,midnight(i),midnight(i+1),null);
  if(!vishti||seen.has(+vishti.start))continue;
  seen.add(+vishti.start);
  const tithi=findBhadraTithi(sources,vishti);
  assert.ok(tithi,"real Vishti must have matching complete tithi: "+JSON.stringify({vishti,sources:sources.map(p=>({tithi:p.tithi,tithiStartTime:p.tithiStartTime,tithiEndTime:p.tithiEndTime,tithis:p.tithis,karanas:p.karanas?.filter(k=>String(k.name).toLowerCase()==="vishti")}))}));
  assert.ok(+tithi.start<=+vishti.start+60000&&+tithi.end>=+vishti.end-60000);
 }
 assert.ok(seen.size>=3,"sample must exercise several physical Vishti cycles");
});

test("knowledge data is shared and describes both distinct Bhadrā methods",async()=>{
 const {getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
 const knowledge=getShastriyaDetails("bhadra","भद्रा",null);
 assert.equal(knowledge.rows.length,12);
 const rows=new Map(knowledge.rows);
 assert.ok(rows.get("क्या है?").includes("विष्टि सात चर करणों में से एक"));
 assert.ok(rows.get("नारदपुराण के छह अंग").includes("गल"));
 assert.ok(rows.get("नारदपुराण के छह अंग").includes("वक्ष"));
 assert.ok(rows.get("काश्यप अंग-काल गणना").includes("त्रैराशिक"));
 assert.ok(rows.get("रत्नमाला — मुख एवं पुच्छ").includes("चतुर्दशी १/४"));
 assert.ok(rows.get("प्रहर की अवधि — पाठ-सीमा").includes("आठ प्रहर")); assert.ok(rows.get("प्रहर की अवधि — पाठ-सीमा").includes("अनुपात नहीं दिया गया"));
 assert.ok(rows.get("रत्नमाला के समय-खंड").includes("समस्तकार्येषु"));
 assert.ok(rows.get("मंगलवार का उल्लेख").includes("विष्टिर्नेष्टा"));
 const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 assert.ok(source.includes('renderShastriyaDisclosure("bhadra","भद्रा","भद्रा")'));
 assert.ok(source.includes('import("./panchang-shastriya-details.mjs?v=20270102-bhadra-limbs")'));
 assert.ok(!source.split("\n").some(line=>line.startsWith("import ")&&line.includes("panchang-shastriya-details")));
});

test("all eight Muhurta Chintamani mukha-puccha prahara pairs remain unchanged",()=>{
 const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 const block=source.match(/const bhadraPraharRules\s*=\s*\{([\s\S]*?)\n\s*\};/);
 assert.ok(block,"the dedicated Bhadrā prahara rule table must remain explicit");
 const rows=[...block[1].matchAll(/(\d+)\s*:\s*\{\s*mukha\s*:\s*(\d+)\s*,\s*puccha\s*:\s*(\d+)\s*\}/g)]
  .map(([,tithi,mukha,puccha])=>[Number(tithi),Number(mukha),Number(puccha)]);
 assert.deepEqual(rows,[
  [3,5,8],[7,2,1],[10,7,6],[14,4,3],
  [17,8,7],[21,3,2],[24,6,5],[28,1,4]
 ]);
});

test("Kashyapa 30-nadi limbs scale proportionally within the actual Vishti interval",()=>{
 const start=d("10:00"),end=d("10:50");
 const periods=kashyapaBhadraLimbPeriods(start,end);
 assert.deepEqual(periods.map(p=>[p.limb,p.nadi]),[
  ["मुख",5],["गल",1],["वक्ष",11],["नाभि",4],["कटि",6],["पुच्छ",3]
 ]);
 assert.equal(periods.length,6);
 assert.equal(+periods[0].start,+start);
 assert.equal(+periods.at(-1).end,+end);
 for(let i=1;i<periods.length;i++)assert.equal(+periods[i-1].end,+periods[i].start);
 assert.equal(periods[0].fraction,5/30);
 assert.equal(periods.at(-1).fraction,3/30);
 assert.ok(periods.every(p=>+p.start>=+start&&+p.end<=+end&&+p.start<+p.end));
});
test("Kashyapa limb scaling follows actual interval duration, not fixed ghati",()=>{
 const short=kashyapaBhadraLimbPeriods(0,3000);
 const long=kashyapaBhadraLimbPeriods(0,6000);
 assert.deepEqual(short.map(p=>+p.end-+p.start),[500,100,1100,400,600,300]);
 assert.deepEqual(long.map(p=>+p.end-+p.start),[1000,200,2200,800,1200,600]);
});
test("Kashyapa limb scaling rejects missing, reversed and zero-length intervals",()=>{
 assert.deepEqual(kashyapaBhadraLimbPeriods(null,1000),[]);
 assert.deepEqual(kashyapaBhadraLimbPeriods(1000,1000),[]);
 assert.deepEqual(kashyapaBhadraLimbPeriods(2000,1000),[]);
});

test("11–12 January 2027: Uttarardha Vishti carries actual next-day daylight after sunrise",()=>{
 const jan11=time=>d(time,"2027-01-11"),jan12=time=>d(time,"2027-01-12");
 const vishti={start:jan11("22:33"),end:jan12("11:29"),niwas:"मृत्युलोक",bhadraHalf:"उत्तरार्ध"};
 const first={...vishti,sunrise:jan11("07:05"),sunset:jan11("17:28"),nextSunrise:jan12("07:05"),nextSunset:jan12("17:29")};
 const second={...vishti,previousSunrise:first.sunrise,previousSunset:first.sunset,sunrise:first.nextSunrise,sunset:first.nextSunset};
 const expected=[
  [+vishti.start,+first.nextSunrise,"avoid","residence"],
  [+first.nextSunrise,+vishti.end,"relief","day-night"]
 ];
 const signature=rows=>rows.map(p=>[+p.start,+p.end,p.state,p.reason]);
 assert.deepEqual(signature(bhadraDisplayPeriods(first)),expected);
 assert.deepEqual(signature(bhadraDisplayPeriods(second)),expected);
 assert.deepEqual(signature(bhadraDisplayWithResidence(first,[{start:vishti.start,end:vishti.end,niwas:vishti.niwas}])),expected);
 assert.equal(bhadraDisplayState(bhadraDisplayPeriods(first),first.nextSunrise).state,"relief");
 assert.equal(bhadraMuhurtaPeriods(first).at(-1).state,"conditional");
 assert.equal(bhadraDisplayPeriods({...first,nextSunset:null}).at(-1).state,"unknown");
});
test("previous daylight is retained when selected civil day overlaps a previous-day Vishti",()=>{
 const prior=time=>d(time,"2027-01-11"),current=time=>d(time,"2027-01-12");
 const input={start:prior("15:00"),end:current("02:00"),niwas:"मृत्युलोक",bhadraHalf:"पूर्वार्ध",
  previousSunrise:prior("07:05"),previousSunset:prior("17:28"),sunrise:current("07:05"),sunset:current("17:29")};
 assert.deepEqual(bhadraDisplayPeriods(input).map(p=>[+p.start,+p.end,p.state]),[
  [+input.start,+input.previousSunset,"avoid"],[+input.previousSunset,+input.end,"relief"]
 ]);
 assert.equal(bhadraDisplayPeriods({...input,previousSunrise:null})[0].state,"unknown");
});
test("daily Bhadra adapter supplies both neighbouring daylight endpoints without another Panchang calculation",()=>{
 const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 const block=source.slice(source.indexOf("const displayPeriods = bhadraDisplayWithResidence"),source.indexOf("const specialParihara = displayPeriods"));
 assert.ok(block.includes("previousSunrise:previousPanchang?.sunrise"));
 assert.ok(block.includes("nextSunset:nextPanchang?.sunset"));
});

test("pinned engine reproduces January 11–12 user example identically on both dates",async()=>{
 const {getPanchangam,Observer}=await import("@ishubhamx/panchangam-js");
 const observer=new Observer(29.5828,80.2182,1650);
 const rows=[10,11,12,13].map(day=>getPanchangam(new Date(Date.UTC(2027,0,day,6,30)),observer,{timezoneOffset:330,calendarType:"purnimanta"}));
 const signatures=[];
 for(let i=1;i<=2;i++){
  const [prev,p,next]=rows.slice(i-1,i+2);
  const civilStart=new Date(Date.UTC(2027,0,10+i)-330*60000);
  const v=selectBhadraInterval([prev,p,next],civilStart,new Date(+civilStart+86400000),null);
  const t=findBhadraTithi([prev,p,next],v);
  assert.equal(t?.index,3);assert.equal(t?.half,"उत्तरार्ध");
  const periods=bhadraDisplayPeriods({...v,niwas:"मृत्युलोक",bhadraHalf:t.half,
   previousSunrise:prev.sunrise,previousSunset:prev.sunset,sunrise:p.sunrise,sunset:p.sunset,nextSunrise:next.sunrise,nextSunset:next.sunset});
  assert.deepEqual(periods.map(x=>x.state),["avoid","relief"]);
  assert.equal(+periods[0].end,+new Date(rows[2].sunrise));
  assert.equal(+periods[1].end,+v.end);
  signatures.push(periods.map(x=>[+x.start,+x.end,x.state]));
 }
 assert.deepEqual(signatures[0],signatures[1]);
});


test("daily adapter loads the matching version of Bhadra policy after its solar-input contract changed",async()=>{
 const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 assert.ok(source.includes('from "./bhadra-display-policy.mjs?v=20270102-bhadra-card"'));
 const {bhadraDisplayPeriods:versioned}=await import("../bhadra-display-policy.mjs?v=20270102-bhadra-card");
 assert.deepEqual(versioned(base),bhadraDisplayPeriods(base));
});
