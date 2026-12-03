import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {bhadraDisplayPeriods,bhadraDisplayState,bhadraPartDisplaySegments} from "../bhadra-display-policy.mjs";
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
