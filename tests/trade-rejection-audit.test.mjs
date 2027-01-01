import test from "node:test";
import assert from "node:assert/strict";
import {createTradeRejectionAudit,recordTradeRejection,createWindowDurationAudit,recordWindowDuration,stageFunnel,middlingTradeWindows} from "../scripts/trade-rejection-audit.mjs";
import {tradeCompositeDay,tradeDecision,tradeNakshatraPrescription} from "../muhurta-trade-composite.mjs";

const status=(failed,missing)=>failed.length?"not-matched":missing.length?"unavailable":"matched";
const combine=(a,b)=>[a,b].includes("not-matched")?"not-matched":[a,b].includes("unavailable")?"unavailable":"matched";
function partition({start=0,end=10,failed=[],missing=[],generalFailed=[],evidenceMissing=[],scopeBlockers=[]}={}){
  const generalMissing=[...evidenceMissing,...scopeBlockers];
  const general={failed:generalFailed,missing:generalMissing,evidenceMissing,scopeBlockers,
    status:status(generalFailed,generalMissing),evaluatedStatus:status(generalFailed,evidenceMissing)};
  const sourceStatus=status(failed,missing);
  return {start,end,failed,missing,status:sourceStatus,general,
    combinedStatus:combine(sourceStatus,general.status),evaluatedCombinedStatus:combine(sourceStatus,general.evaluatedStatus)};
}

test("independent, sole, paired and deterministic first failures count exact partition duration",()=>{
  const a=createTradeRejectionAudit();
  for(const row of [
    partition({start:0,end:10,failed:["z","a","z"],generalFailed:["ignored"]}),
    partition({start:10,end:40,failed:["z"]}),
    partition({start:40,end:100,generalFailed:["c","b"],scopeBlockers:["review"]})
  ])recordTradeRejection(a,row);
  assert.deepEqual(a.source.total,{rows:3,ms:100});
  assert.deepEqual(a.source.failures.z,{rows:2,ms:40});
  assert.deepEqual(a.source.soleRecordedFailure.z,{rows:1,ms:30});
  assert.deepEqual(a.source.coFailures['["a","z"]'],{rows:1,ms:10});
  assert.deepEqual(a.source.firstFailure.a,{rows:1,ms:10});
  assert.deepEqual(a.source.noRecordedFailure,{rows:1,ms:60});
  assert.deepEqual(a.generalOnSourceMatches.total,{rows:1,ms:60});
  assert.deepEqual(a.generalOnSourceMatches.coFailures['["b","c"]'],{rows:1,ms:60});
  assert.equal(a.generalOnSourceMatches.failures.ignored,undefined);
  assert.deepEqual(a.scopeOnly,{rows:0,ms:0});
});

test("scope-only rows do not become strict matches and missing evidence is distinct",()=>{
  const a=createTradeRejectionAudit();
  for(const row of [
    partition({start:0,end:20,scopeBlockers:["x","y","x"]}),
    partition({start:20,end:70,scopeBlockers:["x"],evidenceMissing:["unknown"]}),
    partition({start:70,end:90,scopeBlockers:["y"],generalFailed:["defect"]}),
    partition({start:90,end:100}),
    partition({start:100,end:110,missing:["source-unknown"],scopeBlockers:["x"]})
  ])recordTradeRejection(a,row);
  assert.deepEqual(a.scopeOnly,{rows:1,ms:20});
  assert.deepEqual(a.scopeOnlyByBlocker.x,{rows:1,ms:20});
  assert.deepEqual(a.scopeOnlyCombinations['["x","y"]'],{rows:1,ms:20});
  assert.deepEqual(a.generalOnSourceMatches.status.unavailable,{rows:2,ms:70});
  assert.deepEqual(a.generalOnSourceMatches.status.matched,{rows:1,ms:10});
  assert.deepEqual(a.generalOnSourceMatches.missing.x,{rows:2,ms:70});
  assert.deepEqual(a.source.status.unavailable,{rows:1,ms:10});
});

test("malformed or inconsistent evidence fails closed before recording any metrics",()=>{
  const r=partition({scopeBlockers:["scope"]});
  const a=createTradeRejectionAudit();
  for(const bad of [
    {...r,end:r.start},
    {...r,status:"not-matched"},
    {...r,combinedStatus:"matched"},
    {...r,evaluatedCombinedStatus:"unavailable"},
    {...r,general:{...r.general,missing:[]}},
    {...r,general:{...r.general,evidenceMissing:["invented"]}},
    {...r,general:{...r.general,status:"matched"}}
  ])assert.throws(()=>recordTradeRejection(a,bad));
  assert.deepEqual(a.source.total,{rows:0,ms:0});
});

const chart=Object.fromEntries([
  ["sun",3,"malefic"],["moon",4,"benefic"],["mars",6,"malefic"],
  ["mercury",7,"benefic"],["jupiter",9,"benefic"],["venus",10,"benefic"],
  ["saturn",11,"malefic"],["rahu",3,"malefic"],["ketu",9,"malefic"]
].map(([id,house,nature])=>[id,{house,navamshaHouse:house,nature}]));

test("MC1.32 universal event restrictions remain a hard evidence-missing gate for trade",()=>{
  const row={start:0,end:60000,nakshatra:0,tithi:0,
    lagna:{rashi:1,navamshaRashi:2},grahas:chart,limbs:{tithi:1},
    yoga:{barred:false},decision:{bhadra:{state:"absent"}},
    calendar:{mahapata:null,kshaya:false,vriddhi:false,masa:{kind:"ordinary"}}};
  const day={start:row.start,end:row.end,weekday:0,rows:[row]};
  const r=tradeCompositeDay({day:()=>day},"2026-01-01",{activity:"buy"});
  assert.equal(r.publicationApproved,false);
  assert.deepEqual(r.generalResearch.windows,[]);
  assert.deepEqual(r.generalResearch.provisionalWindows,[]);
  const general=r.generalResearch.rows[0].general;
  assert.ok(general.evidenceMissing.includes("mc1.32-event-buffer-evidence"));
  assert.ok(!general.scopeBlockers.includes("mc1.32-event-buffer-evidence"));
  const a=createTradeRejectionAudit();
  recordTradeRejection(a,r.generalResearch.rows[0]);
  assert.deepEqual(a.scopeOnly,{rows:0,ms:0});
  assert.deepEqual(a.generalOnSourceMatches.missing["mc1.32-event-buffer-evidence"],{rows:1,ms:60000});
});

test("strict nine-graha sale has a structural node conflict for every possible axis",()=>{
  for(let house=1;house<=12;house++){
    const grahas={...chart,rahu:{...chart.rahu,house},ketu:{...chart.ketu,house:(house+5)%12+1}};
    const result=tradeDecision({activity:"sell",saleProfile:"strict-nine-graha-research",
      nakshatra:1,tithi:2,weekday:1,lagna:1,grahas});
    assert.equal(result.status,"not-matched");
    assert.ok(result.failed.includes("malefics-3-6-11"));
  }
});

test("continuous window duration cutoffs count whole windows and exact milliseconds",()=>{
 const a=createWindowDurationAudit();
 for(const ms of [1,59999,60000,179999,180000,899999,900000,1800000,3600000])recordWindowDuration(a,{start:10,end:10+ms});
 assert.equal(a.windows,9);assert.equal(a.minMs,1);assert.equal(a.maxMs,3600000);
 assert.deepEqual(a.atLeast["15"],{windows:3,ms:6300000});
 assert.deepEqual(a.atLeast["30"],{windows:2,ms:5400000});
 assert.equal(a.atLeast["1"].windows,7);
 assert.throws(()=>recordWindowDuration(a,{start:0,end:0}));
});
test("deterministic funnel uses disjoint first failures and preserves no-recorded-failure",()=>{
 const a=createTradeRejectionAudit();
 for(const row of [partition({start:0,end:10,failed:["a","b"]}),partition({start:10,end:30,failed:["b"]}),partition({start:30,end:60,missing:["unknown"]})])recordTradeRejection(a,row);
 const f=stageFunnel(a.source);
 assert.deepEqual(f.rules.map(x=>[x.rule,x.drop,x.remaining]),[["a",{rows:1,ms:10},{rows:2,ms:50}],["b",{rows:1,ms:20},{rows:1,ms:30}]]);
 assert.deepEqual(f.remainingWithoutRecordedFailure,{rows:1,ms:30});
 assert.deepEqual(f.status.unavailable,{rows:1,ms:30});
});

test("middling trade tier never accepts prohibited or favored stars, other failures, or missing source input",()=>{
 const sky=[0,1,2,3,4,5].map((nakshatra,i)=>({nakshatra,start:i*10,end:(i+1)*10}));
 const condition="middling-nakshatra-fallback-condition";
 const rows=sky.map((c,i)=>({...c,status:i===4?"not-matched":"unavailable",failed:i===4?["other"]:[],missing:i===5?[condition,"birth"]:[condition],general:{evaluatedStatus:i===3?"not-matched":"matched"}}));
 const prescription=(_,n)=>n===0?"favored":n===1?"prohibited":"unlisted";
 const r=middlingTradeWindows(rows,sky,prescription,"buy");
 assert.deepEqual(r.source,[{start:20,end:40}]);
 assert.deepEqual(r.evaluated,[{start:20,end:30}]);
 assert.equal(r.publicationApproved,false);
});

test("middling audit follows current decision output without changing or approving it",()=>{
 for(const [activity,saleProfile] of [["buy",null],["sell","nss-2016-eight-grahas"]]){
  const input={activity,saleProfile,tithi:1,weekday:1,lagna:1,grahas:chart};
  const sky=Array.from({length:27},(_,n)=>({nakshatra:n,start:n*10,end:(n+1)*10}));
  const rows=sky.map(c=>({...c,...tradeDecision({...input,nakshatra:c.nakshatra}),general:{evaluatedStatus:"matched"}}));
  const before=JSON.stringify(rows);
  const expected=sky.filter(c=>tradeNakshatraPrescription(activity,c.nakshatra)==="unlisted").reduce((a,c)=>{
   if(a.at(-1)?.end===c.start)a.at(-1).end=c.end;else a.push({start:c.start,end:c.end});
   return a;
  },[]);
  const result=middlingTradeWindows(rows,sky,tradeNakshatraPrescription,activity);
  assert.deepEqual(result.source,expected);
  assert.deepEqual(result.evaluated,expected);
  assert.ok(expected.length>0);
  assert.equal(result.publicationApproved,false);
  assert.equal(JSON.stringify(rows),before);
 }
});
