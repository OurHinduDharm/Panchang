import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {bhadraDisplayPeriods,bhadraDisplayState,bhadraPartDisplaySegments,selectBhadraInterval,findBhadraTithi,bhadraResidencePeriods,bhadraDisplayWithResidence} from "../bhadra-display-policy.mjs";
import {muhurtaBhadraFlags} from "../muhurta-engine/bhadra-policy.mjs";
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
test("daily card gates limb effects, advice and header on shared display policy",()=>{
 const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 assert.ok(source.includes('const effect=adverse?getPartEffect(part.name):null'));
 assert.ok(source.includes('bhadraDisplay.showDetails?"open":""'));
 assert.ok(source.includes('${bhadraDisplay.icon} भद्रा (विष्टि करण)'));
 assert.ok(source.includes("bhadraDisplayState(bhadraDetails.displayPeriods,referenceNow)"));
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
 assert.equal(knowledge.rows.length,5);
 assert.ok(knowledge.rows[4][1].includes("नारदपुराण"));
 assert.ok(knowledge.rows[4][1].includes("मुहूर्त चिन्तामणि"));
 const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 assert.ok(source.includes('renderShastriyaDisclosure("bhadra","भद्रा","भद्रा")'));
 assert.ok(source.includes('import("./panchang-shastriya-details.mjs")'));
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


test("Muhurta Bhadra: day/night parihara is unresolved for ordinary work",()=>{
 const flags=muhurtaBhadraFlags({state:"relief",reason:"day-night"});
 assert.deepEqual(flags,{failed:[],missing:["bhadra-day-night-parihara-requires-non-deferrable-work"],relieved:[]});
});
test("Muhurta Bhadra: day/night parihara is available only with explicit non-deferrable scope",()=>{
 const flags=muhurtaBhadraFlags({state:"relief",reason:"day-night"},{exception:"day-night-non-deferrable"});
 assert.deepEqual(flags,{failed:[],missing:[],relieved:["bhadra-day-night-non-deferrable-parihara"]});
});
test("Muhurta Bhadra: heaven and underworld residence never auto-allow a general muhurta",()=>{
 for(const niwas of ["स्वर्ग","पाताल"]){
  const flags=muhurtaBhadraFlags({state:"relief",reason:"residence",niwas},{exception:"day-night-non-deferrable"});
  assert.deepEqual(flags,{failed:[],missing:["bhadra-residence-effect-unresolved"],relieved:[]});
 }
});
test("Muhurta Bhadra: ordinary Martya-loka Bhadra remains excluded",()=>{
 const flags=muhurtaBhadraFlags({state:"avoid",reason:"residence",niwas:"मृत्युलोक"});
 assert.deepEqual(flags,{failed:["bhadra"],missing:[],relieved:[]});
});
test("Muhurta Bhadra: absent and unknown intervals remain distinct",()=>{
 assert.deepEqual(muhurtaBhadraFlags({state:"absent"}),{failed:[],missing:[],relieved:[]});
 assert.deepEqual(muhurtaBhadraFlags({state:"unknown"}),{failed:[],missing:["bhadra"],relieved:[]});
});
test("Muhurta engine routes the shared Bhadra display result through the separate decision policy",()=>{
 const source=readFileSync(new URL("../muhurta-engine/rules.mjs",import.meta.url),"utf8");
 assert.ok(source.includes('import {muhurtaBhadraFlags} from "./bhadra-policy.mjs"'));
 assert.ok(source.includes('muhurtaBhadraFlags(vishti,{exception:request.bhadraException})'));
});


const muhurtaBhadraDay={
 sunrise:d("06:50"),sunset:d("17:20"),
 previousSunset:d("17:20","2026-12-02"),nextSunrise:d("06:51","2026-12-04")
};
function muhurtaBhadraRow({moonRashi=4,karanaIndex=2,start=d("10:55"),end=d("12:00")}={}){
 return {
  start,end,weekday:0,tithi:3,nakshatra:13,
  lagna:{rashi:1},
  grahas:{
   sun:{rashi:1},moon:{rashi:moonRashi},mars:{rashi:1},mercury:{rashi:1},
   jupiter:{rashi:1},venus:{rashi:1},saturn:{rashi:1}
  },
  limbs:{karanaName:"विष्टि",karanaIndex,tithi:3,nakshatra:13,pada:1},
  yoga:{barred:false}
 };
}
test("evaluateRow does not auto-allow ordinary day/night Bhadra parihara",async()=>{
 const {evaluateRow}=await import("../muhurta-engine/rules.mjs");
 const result=evaluateRow(muhurtaBhadraRow(),{activity:"buy",birth:{}},muhurtaBhadraDay);
 assert.equal(result.bhadra.reason,"day-night");
 assert.ok(result.missing.includes("bhadra-day-night-parihara-requires-non-deferrable-work"));
 assert.ok(!result.relieved.includes("bhadra-day-night-non-deferrable-parihara"));
 assert.equal(result.status,"unresolved");
});
test("evaluateRow accepts day/night parihara only under explicit non-deferrable scope",async()=>{
 const {evaluateRow}=await import("../muhurta-engine/rules.mjs");
 const result=evaluateRow(muhurtaBhadraRow(),{activity:"buy",birth:{},bhadraException:"day-night-non-deferrable"},muhurtaBhadraDay);
 assert.equal(result.bhadra.reason,"day-night");
 assert.ok(result.relieved.includes("bhadra-day-night-non-deferrable-parihara"));
 assert.ok(!result.missing.some(x=>x.startsWith("bhadra-")));
 assert.equal(result.status,"matched");
});
test("evaluateRow keeps Svarga residence separate and unresolved",async()=>{
 const {evaluateRow}=await import("../muhurta-engine/rules.mjs");
 const result=evaluateRow(muhurtaBhadraRow({moonRashi:1}),{activity:"buy",birth:{},bhadraException:"day-night-non-deferrable"},muhurtaBhadraDay);
 assert.equal(result.bhadra.reason,"residence");
 assert.ok(result.missing.includes("bhadra-residence-effect-unresolved"));
 assert.ok(!result.relieved.some(x=>x.startsWith("bhadra-")));
 assert.equal(result.status,"unresolved");
});
test("evaluateRow keeps an unrelieved Martya Bhadra excluded",async()=>{
 const {evaluateRow}=await import("../muhurta-engine/rules.mjs");
 const result=evaluateRow(muhurtaBhadraRow({karanaIndex:1}),{activity:"buy",birth:{}},muhurtaBhadraDay);
 assert.equal(result.bhadra.state,"avoid");
 assert.ok(result.failed.includes("bhadra"));
 assert.equal(result.status,"excluded");
});
