// Research-only, representative-date audit using current public engine.
// This does not extend the 2026-2040 engine range or approve new activities.
import assert from "node:assert/strict";
import {createMuhurtaEngine,activities} from "../muhurta-engine/index.mjs";
import {PUBLIC_MUHURTA_ACTIVITIES} from "../shubh-muhurta-categories.mjs";
import {publicPurchaseDay,publicHomaDay} from "../shubh-public-muhurta.mjs";
import {kamyaHomaMuhurta} from "../shubh-homa-core.mjs";
import {options} from "../tests/muhurta-engine-helpers.mjs";
import {createCategoryAudit,recordCategoryDay,finalizeCategoryAudit,homaCategoryDay} from "./muhurta-category-diagnostics.mjs";
import {searchWeddingNights} from "./wedding-night-research.mjs";
import {upanayanaVenusTwelfthResearch} from "./upanayana-source-variants.mjs";
const [shardArg="0",countArg="1",mode="sample"]=process.argv.slice(2);
assert.ok(["sample","full2027"].includes(mode));
const shard=Number(shardArg),count=Number(countArg);
assert.ok(Number.isInteger(shard)&&Number.isInteger(count)&&shard>=0&&shard<count&&count<=16);
const birth={rashi:1,nakshatra:1,lagna:1}; // invented consistent test chart reference, not user data
const groom={rashi:2,nakshatra:4,lagna:2};
const synthetic=[
 ...["E","S","W","N"].map(direction=>({id:"travel-"+direction,activity:"travel",sameDayEntry:false,direction,birth})),
 {id:"travel-same-day-entry",activity:"travel",sameDayEntry:true,birth},
 {id:"vivaha-example-couple",activity:"vivaha",bride:birth,groom},
 // Independent synthetic couples; signs and stars overlap, no user data.
 ...[
  [{rashi:3,nakshatra:6,lagna:3},{rashi:5,nakshatra:10,lagna:5}],
  [{rashi:6,nakshatra:14,lagna:6},{rashi:8,nakshatra:18,lagna:8}],
  [{rashi:9,nakshatra:20,lagna:9},{rashi:12,nakshatra:27,lagna:12}]
 ].map(([bride,groom],i)=>({id:"vivaha-couple-fixture-"+(i+1),activity:"vivaha",bride,groom})),
 {id:"upanayana-example",activity:"upanayana",birth},
 ...[{rashi:6,nakshatra:14,lagna:6},{rashi:12,nakshatra:27,lagna:12}].map((birth,i)=>({id:"upanayana-fixture-"+(i+1),activity:"upanayana",birth})),
 {id:"annaprashana-elective",activity:"annaprashana",birth,timing:"elective"},
 {id:"annaprashana-grhya-primary",activity:"annaprashana",birth,timing:"grhya-primary"},
 {id:"akshararambha-fifth-year",activity:"akshararambha",inFifthYear:true},
 {id:"grihapraveshaApoorva",activity:"grihapraveshaApoorva"},
 {id:"grihapraveshaSupoorva",activity:"grihapraveshaSupoorva",journeyReturnConfirmed:true,kalashuddhiTradition:"vasistha"},
 {id:"grihapraveshaDvandvabhaya",activity:"grihapraveshaDvandvabhaya",restorationConfirmed:true,restorationCause:"fire"},
 {id:"shantika-discretionary",activity:"shantika",ritualScope:"discretionary"},
 {id:"shantika-naimittika",activity:"shantika",ritualScope:"naimittika-shanti"},
 ...["mangalika","paushtika"].map(activity=>({id:activity+"-discretionary",activity,ritualScope:"discretionary"})),
 ...["vrata-start","vrata-udyapana"].map(activity=>({id:activity+"-general-tithi-fixture",activity,ruleScope:"general-discretionary",targetTithi:10}))
];
const all=[...activities.map(activity=>({id:activity+"-unspecified",activity,scenario:"no-extra-context"})),{id:"homa-public-source",activity:"homa",scenario:"existing-public-adapter"},...synthetic.map(p=>({...p,scenario:"hypothetical-test-input-not-personal-recommendation"}))];
assert.equal(new Set(all.map(x=>x.id)).size,all.length);
assert.ok(activities.every(x=>all.some(p=>p.activity===x)));
// Quarterly sampling cannot distinguish an impossible conjunction from a
// rare event. Run every 2027 day for the initially zero/low-occurrence groups.
// No public activity, scope, shastric condition, or search window is changed.
const focused=new Set(["vivaha","upanayana","grihapraveshaApoorva","grihapraveshaSupoorva","grihapraveshaDvandvabhaya","shantika","mangalika","paushtika","annaprashana","akshararambha"]);
const selected=mode==="full2027"?all.filter(p=>focused.has(p.activity)):all;
const profiles=selected.filter((_,i)=>i%count===shard);
assert.ok(profiles.length);
// Quarter anchors are predetermined calendar samples (NOT auspicious dates).
const anchors=Array.from({length:15},(_,i)=>2026+i).flatMap(y=>["01-15","04-15","07-15","10-15"].map(d=>y+"-"+d));
// Representative elevations match the existing engine city regression.
const sites=[
 ["Pithoragarh",29.5828,80.2182,1650],
 ["Ramnagar",29.5,79+8/60,345],["Almora",29+37/60,79+40/60,1571],["Dehradun",30.3165,78.0322,640],
 ["New Delhi",28.6139,77.209,216],["Varanasi",25.3176,82.9739,80],["Mumbai",19.076,72.8777,14]
];
const engines=sites.map(([name,latitude,longitude,elevation])=>({name,observer:{latitude,longitude,elevation},engine:createMuhurtaEngine({...options,observer:{latitude,longitude,elevation}})}));
const fullYear=Array.from({length:365},(_,i)=>new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10));
const auditEngines=mode==="full2027"?engines.slice(0,1):engines;
const output=[];
for(const p of profiles){
 const {id,scenario,...request}=p;
 const siteResults=[];
 for(const {name,observer,engine} of auditEngines){
  const days=mode==="full2027"?fullYear:name==="Pithoragarh"?anchors:["2027-01-15","2037-07-15"];
  const audit=createCategoryAudit(),nightAudit=mode==="full2027"?createCategoryAudit():null,publicAdapter={calculatedDays:0,unavailableDays:0,daylightWindows:0,daylightMs:0};
  const weddingNightSearch=mode==="full2027"&&request.activity==="vivaha"?{checkedDays:0,matchedMs:0,unresolvedMs:0,missingMs:{},pendingMs:{},samples:[],publicationApproved:false}:null;
  const upanayanaVariant=mode==="full2027"&&request.activity==="upanayana"?{audit:createCategoryAudit(),newlyMatchedMs:0,newlyUnresolvedMs:0,publicationApproved:false}:null;
  for(const date of days){
   const sky=engine.day(date,request.activity==="homa"?{activity:"buy"}:request);
   const data=request.activity==="homa"?homaCategoryDay(sky,kamyaHomaMuhurta,publicHomaDay):sky;
   recordCategoryDay(audit,data,{date});
   if(nightAudit)recordCategoryDay(nightAudit,data,{period:"night",date});
   if(upanayanaVariant){
    const variant=upanayanaVenusTwelfthResearch(data);
    assert.equal(variant.publicationApproved,false);
    recordCategoryDay(upanayanaVariant.audit,variant,{date});
    for(let i=0;i<data.rows.length;i++){
      const a=data.rows[i],b=variant.rows[i];
      if(a.decision.status!=="excluded"||b.decision.status==="excluded")continue;
      const ms=Math.max(0,Math.min(a.end,data.sunset)-Math.max(a.start,data.sunrise));
      if(b.decision.status==="matched")upanayanaVariant.newlyMatchedMs+=ms;
      else upanayanaVariant.newlyUnresolvedMs+=ms;
    }
   }
   if(weddingNightSearch){
    // Use the real engine's already-calculated sunrise day. Compare every
    // night against the independent interval tally; no sampled astronomy.
    const result=await searchWeddingNights({dates:[date],calculateDay:async d=>{assert.equal(d,date);return sky}});
    assert.deepEqual(result.unavailableDates,[]);
    assert.equal(result.publicationApproved,false);
    weddingNightSearch.checkedDays++;
    for(const [key,rows] of [["matchedMs",result.matches],["unresolvedMs",result.unresolved]])for(const w of rows){
      const ms=w.end-w.start;weddingNightSearch[key]+=ms;
      for(const k of w.missing)weddingNightSearch.missingMs[k]=(weddingNightSearch.missingMs[k]??0)+ms;
      for(const k of w.pending)weddingNightSearch.pendingMs[k]=(weddingNightSearch.pendingMs[k]??0)+ms;
    }
    const candidate=result.matches.find(w=>w.end-w.start>=15*60000);
    if(candidate&&weddingNightSearch.samples.length<3)weddingNightSearch.samples.push(candidate);
   }
   if(["buy","homa"].includes(request.activity)){
    const pub=request.activity==="homa"?publicHomaDay(sky):publicPurchaseDay(sky);
    if(pub.status==="calculated"){
     assert.deepEqual(pub.windows,data.windows);
     publicAdapter.calculatedDays++;
     for(const w of pub.windows.filter(w=>w.start<sky.sunset)){
      publicAdapter.daylightWindows++;publicAdapter.daylightMs+=Math.min(w.end,sky.sunset)-w.start;
     }
    }else {assert.equal(pub.status,"unavailable");publicAdapter.unavailableDays++;}
   }
  }
  assert.equal(audit.days,days.length);
  if(weddingNightSearch){
   assert.equal(weddingNightSearch.checkedDays,days.length);
   assert.equal(weddingNightSearch.matchedMs,nightAudit.status.matched?.ms??0,"Research search must preserve all matched night time");
   assert.equal(weddingNightSearch.unresolvedMs,nightAudit.status.unresolved?.ms??0,"Research search must preserve unknown night time");
  }
  if(upanayanaVariant){
   assert.equal(upanayanaVariant.audit.days,days.length);
   assert.equal((upanayanaVariant.audit.status.matched?.ms??0)-(audit.status.matched?.ms??0),upanayanaVariant.newlyMatchedMs);
   upanayanaVariant.audit=finalizeCategoryAudit(upanayanaVariant.audit);
  }
  siteResults.push({city:name,observer,coverage:mode==="full2027"?"full-2027-daylight":name==="Pithoragarh"?"quarterly-sample-2026-2040":"two-city-smoke-dates",...finalizeCategoryAudit(audit),...(nightAudit?{nightResearchOnly:finalizeCategoryAudit(nightAudit)}:{}),...(weddingNightSearch?{weddingNightSearch}:{}),...(upanayanaVariant?{upanayanaVenusTwelfthCounterfactual:upanayanaVariant}:{}),...(["buy","homa"].includes(request.activity)?{publicAdapter}:{})});
 }
 output.push({id,activity:request.activity,scenario,request,existingPublicActivity:PUBLIC_MUHURTA_ACTIVITIES.some(x=>x.id===request.activity),sites:siteResults,publicationApproved:false});
 console.error("Completed",id);
}
console.log(JSON.stringify({schema:1,coverage:mode==="full2027"?"every 2027 day at Pithoragarh for focused low-occurrence groups; no release":"representative sampling; no full daily certification",mode,nodeModel:options.nodeModel,shard,count,profileCount:selected.length,activityCount:new Set(selected.map(x=>x.activity)).size,profiles:output,publicationApproved:false}));
