// Research diagnostics only, not a public activity registry or rule changes.
import assert from "node:assert/strict";
const metric=()=>({rows:0,ms:0});
const add=(m,ms)=>{m.rows++;m.ms+=ms};
const dict=()=>Object.create(null);
const tally=(map,key,ms)=>add(map[key]??=metric(),ms);
const statuses=["matched","excluded","unresolved"];
const unique=list=>{assert.ok(Array.isArray(list)&&list.every(x=>typeof x==="string"&&x.length));return [...new Set(list)].sort()};
const minutes=[1,3,5,10,15,30,60];
export function createCategoryAudit(){
 return {days:0,daysByStatus:{matched:0,excluded:0,unresolved:0},total:metric(),status:dict(),
  failures:dict(),firstFailure:dict(),soleFailure:dict(),soleFailureWithoutMissing:dict(),missing:dict(),missingWithoutFailure:dict(),pending:dict(),
  matchedWithPending:metric(),matchedWithoutPending:metric(),relieved:dict(),windows:{},
  reviewSamples:[],ruleDayCounts:dict(),publicationApproved:false};
}
function unite(rows,status){
 const out=[];
 for(const r of rows)if(r.decision.status===status){
  if(out.at(-1)?.end===r.start)out.at(-1).end=r.end;else out.push({start:r.start,end:r.end});
 }
 return out;
}
const windowCount=()=>({count:0,ms:0,minMs:null,maxMs:null,atLeast:Object.fromEntries(minutes.map(n=>[n,{count:0,ms:0}]))});
function tallyWindow(m,{start,end}){
 const ms=end-start;assert.ok(ms>0);m.count++;m.ms+=ms;
 m.minMs=m.minMs===null?ms:Math.min(m.minMs,ms);m.maxMs=m.maxMs===null?ms:Math.max(m.maxMs,ms);
 for(const n of minutes)if(ms>=60000*n){m.atLeast[n].count++;m.atLeast[n].ms+=ms;}
}
export function recordCategoryDay(a,day,{period="daylight",date=null}={}){
 assert.ok(["daylight","night"].includes(period));
 assert.ok([day.start,day.sunrise,day.sunset,day.end,day.nextSunrise].every(Number.isSafeInteger));
 assert.ok(day.start===day.sunrise&&day.end===day.nextSunrise&&day.start<day.sunset&&day.sunset<day.end);
 assert.ok(day.rows?.length&&day.rows[0].start===day.start&&day.rows.at(-1).end===day.end);
 let end=day.start;
 for(const r of day.rows){
  assert.ok(Number.isSafeInteger(r.start)&&Number.isSafeInteger(r.end)&&r.start===end&&r.end>r.start);end=r.end;
  const d=r.decision,f=unique(d.failed),m=unique(d.missing);unique(d.pending);unique(d.relieved);
  assert.equal(d.status,f.length?"excluded":m.length?"unresolved":"matched","Decision parity");
 }
 for(const [s,key] of [["matched","windows"],["excluded","prohibited"],["unresolved","unresolved"]])
  assert.deepEqual(unite(day.rows,s),day[key],"Exact engine window reconstruction: "+s);
 // Night is a separate research diagnostic. Never include it in public
 // daylight counts or silently expand the public search contract.
 const [sliceStart,sliceEnd]=period==="daylight"?[day.sunrise,day.sunset]:[day.sunset,day.nextSunrise];
 const clipped=day.rows.filter(r=>r.start<sliceEnd&&r.end>sliceStart).map(r=>({...r,start:Math.max(r.start,sliceStart),end:Math.min(r.end,sliceEnd)}));
 a.days++;const msBefore=a.total.ms;
 // Count days with any/all portions rejected by each particular rule;
 // these sets overlap, and are not mutually exclusive day losses.
 const observed=new Map();
 for(const r of clipped)for(const k of unique(r.decision.failed))observed.set(k,(observed.get(k)??0)+r.end-r.start);
 for(const [k,ms] of observed){const c=a.ruleDayCounts[k]??={any:0,all:0};c.any++;if(ms===sliceEnd-sliceStart)c.all++;}
 if(date!==null){
  assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
  // Chronological first three qualifying distinct sunrise-day anchors.
  const w=unite(clipped,"matched").find(r=>r.end-r.start>=15*60000);
  if(w&&a.reviewSamples.length<3&&!a.reviewSamples.some(x=>x.date===date)){
   const at=w.start+Math.floor((w.end-w.start)/2),r=clipped.find(x=>x.start<=at&&at<x.end);
   assert.equal(r.decision.status,"matched");
   const overlap=clipped.filter(x=>x.start<w.end&&x.end>w.start);
   a.reviewSamples.push({date,period,...w,at,tithiIndex:r.tithi??null,nakshatraIndex:r.nakshatra??null,
    lagnaRashi:r.lagna?.rashi??null,yogaIndex:r.yoga?.index??null,
    pending:unique(overlap.flatMap(x=>x.decision.pending)),relieved:unique(overlap.flatMap(x=>x.decision.relieved)),
    publicationApproved:false});
  }
 }
 for(const r of clipped){
  const ms=r.end-r.start,d=r.decision,f=unique(d.failed),m=unique(d.missing),p=unique(d.pending);
  add(a.total,ms);tally(a.status,d.status,ms);
  for(const k of f)tally(a.failures,k,ms);
  if(f.length)tally(a.firstFailure,f[0],ms);if(f.length===1){tally(a.soleFailure,f[0],ms);if(!m.length)tally(a.soleFailureWithoutMissing,f[0],ms);}
  for(const k of m){tally(a.missing,k,ms);if(!f.length)tally(a.missingWithoutFailure,k,ms);}
  for(const k of p)tally(a.pending,k,ms);
  for(const k of unique(d.relieved))tally(a.relieved,k,ms);
  if(d.status==="matched")add(p.length?a.matchedWithPending:a.matchedWithoutPending,ms);
 }
 assert.equal(a.total.ms-msBefore,sliceEnd-sliceStart);
 for(const s of statuses){
  const ws=unite(clipped,s);if(ws.length)a.daysByStatus[s]++;
  const w=a.windows[s]??=windowCount();for(const x of ws)tallyWindow(w,x);
 }
}
export function finalizeCategoryAudit(a){
 assert.equal(statuses.reduce((n,s)=>n+(a.status[s]?.rows??0),0),a.total.rows);
 assert.equal(statuses.reduce((n,s)=>n+(a.status[s]?.ms??0),0),a.total.ms);
 for(const s of statuses)assert.equal(a.windows[s]?.ms??0,a.status[s]?.ms??0);
 assert.equal(a.matchedWithPending.ms+a.matchedWithoutPending.ms,a.status.matched?.ms??0);
 assert.equal(a.matchedWithPending.rows+a.matchedWithoutPending.rows,a.status.matched?.rows??0);
 let remaining={...a.total};
 const funnel=Object.keys(a.failures).sort().map(rule=>{
  const drop={...(a.firstFailure[rule]??metric())};
  remaining={rows:remaining.rows-drop.rows,ms:remaining.ms-drop.ms};
  return {rule,drop,remaining,independentlyRejected:a.failures[rule]};
 });
 assert.equal(remaining.rows,(a.status.matched?.rows??0)+(a.status.unresolved?.rows??0));
 assert.equal(remaining.ms,(a.status.matched?.ms??0)+(a.status.unresolved?.ms??0));
 return {...a,funnel,funnelOrder:"lexical-not-shastric-precedence",remainingWithoutRecordedFailure:remaining};
}
// Homa is already a public selected-condition adapter, not an engine
// activity. Reconstruct exact source decisions and independently require
// equivalence to that adapter's merged windows, without changing it.
export function homaCategoryDay(day,kamyaHomaMuhurta,publicHomaDay){
 const nakshatra=parts=>{
  assert.ok(parts?.length);const out=[];
  for(const r of parts){
   assert.ok(Number.isInteger(r.index)&&r.index>=0&&r.index<108);const index=Math.floor(r.index/4);
   if(out.at(-1)?.index===index&&out.at(-1).end===r.start)out.at(-1).end=r.end;
   else out.push({start:r.start,end:r.end,index});
  }
  return out;
 };
 const source=kamyaHomaMuhurta({start:day.start,end:day.end,sunNakshatras:nakshatra(day.parts.Sun),nakshatras:nakshatra(day.parts.Moon),sunriseTithi:day.rows[0].tithi,weekday:day.weekday});
 const pub=publicHomaDay(day);
 assert.equal(source.status,"calculated");assert.equal(pub.status,"calculated");
 const rows=source.rows.map(r=>{
  const failed=[...(!r.agnivasaGood?["agnivasa"]:[]),...(r.status!=="anukula"?["grahamukha"]:[])];
  assert.equal(r.eligible,failed.length===0);
  return {start:r.start,end:r.end,decision:{status:failed.length?"excluded":"matched",failed,missing:[],pending:[],relieved:[]}};
 });
 assert.deepEqual(unite(rows,"matched"),pub.windows);
 assert.deepEqual(unite(rows,"excluded"),pub.prohibited);
 return {...day,rows,windows:pub.windows,prohibited:pub.prohibited,unresolved:[]};
}
