// Research-only diagnostics over already evaluated exact trade partitions.
// A "sole recorded failure" is NOT permission to omit that rule.
// Lexicographic first-failure order is reproducible, not a shastric priority.
import assert from "node:assert/strict";

const metric=()=>({rows:0,ms:0});
const dictionary=()=>Object.create(null);
const stage=()=>({total:metric(),status:dictionary(),failures:dictionary(),
  missing:dictionary(),soleRecordedFailure:dictionary(),firstFailure:dictionary(),
  coFailures:dictionary(),noRecordedFailure:metric()});

export function createTradeRejectionAudit(){
  return {source:stage(),generalOnSourceMatches:stage(),scopeOnly:metric(),
    scopeOnlyByBlocker:dictionary(),scopeOnlyCombinations:dictionary()};
}

const add=(m,ms)=>{m.rows++;m.ms+=ms};
const tally=(dict,key,ms)=>add(dict[key]??=metric(),ms);
const keys=list=>{
  assert.ok(Array.isArray(list)&&list.every(k=>typeof k==="string"&&k.length>0),
    "Expected explicit diagnostic keys");
  return [...new Set(list)].sort();
};
const decisionStatus=(failed,missing)=>failed.length?"not-matched":missing.length?"unavailable":"matched";

function recordStage(target,status,failed,missing,ms){
  add(target.total,ms);
  tally(target.status,status,ms);
  for(const key of failed)tally(target.failures,key,ms);
  for(const key of missing)tally(target.missing,key,ms);
  if(!failed.length)add(target.noRecordedFailure,ms);
  else{
    tally(target.firstFailure,failed[0],ms);
    if(failed.length===1)tally(target.soleRecordedFailure,failed[0],ms);
    for(let i=0;i<failed.length;i++){
      for(let j=i+1;j<failed.length;j++){
        tally(target.coFailures,JSON.stringify([failed[i],failed[j]]),ms);
      }
    }
  }
}

/**
 * Source failures are examined over the whole daily partition.
 * General failures are examined only on source-matching partitions.
 * Unresolved applicability is kept separate from missing calculation evidence.
 * Exact duration in milliseconds is counted alongside row counts; rows are
 * geometric partitions, not whole auspicious windows.
 */
export function recordTradeRejection(audit,row){
  assert.ok(Number.isSafeInteger(row?.start)&&Number.isSafeInteger(row?.end)&&row.end>row.start,
    "Expected exact positive-duration partition");
  const ms=row.end-row.start;
  assert.ok(Number.isSafeInteger(ms),"Unsafe interval duration");
  const sourceFailed=keys(row.failed),sourceMissing=keys(row.missing);
  assert.equal(row.status,decisionStatus(sourceFailed,sourceMissing),"Source status mismatch");
  const g=row.general;
  const failures=keys(g?.failed),missing=keys(g?.missing),scope=keys(g?.scopeBlockers);
  assert.ok(scope.every(key=>missing.includes(key)),"Scope blocker absent from missing keys");
  const evidence=keys(g?.evidenceMissing);
  assert.deepEqual(evidence,missing.filter(key=>!scope.includes(key)),"Missing-evidence classification mismatch");
  assert.equal(g.status,decisionStatus(failures,missing),"General status mismatch");
  assert.equal(g.evaluatedStatus,decisionStatus(failures,evidence),"Evaluated status mismatch");
  const combine=(a,b)=>[a,b].includes("not-matched")?"not-matched":[a,b].includes("unavailable")?"unavailable":"matched";
  assert.equal(row.combinedStatus,combine(row.status,g.status),"Combined status mismatch");
  assert.equal(row.evaluatedCombinedStatus,combine(row.status,g.evaluatedStatus),"Evaluated combined status mismatch");

  recordStage(audit.source,row.status,sourceFailed,sourceMissing,ms);
  if(row.status!=="matched")return;
  recordStage(audit.generalOnSourceMatches,g.status,failures,missing,ms);
  if(g.evaluatedStatus==="matched"&&g.status==="unavailable"){
    add(audit.scopeOnly,ms);
    for(const key of scope)tally(audit.scopeOnlyByBlocker,key,ms);
    tally(audit.scopeOnlyCombinations,JSON.stringify(scope),ms);
  }
}

// Deterministic diagnostics only. Thresholds are practical planning metrics,
// not shastric eligibility or a new publication rule.
export const PRACTICAL_MINUTES=Object.freeze([1,3,5,10,15,30,60]);
export function createWindowDurationAudit(){
  return {windows:0,ms:0,minMs:null,maxMs:null,atLeast:Object.fromEntries(PRACTICAL_MINUTES.map(n=>[String(n),{windows:0,ms:0}]))};
}
export function recordWindowDuration(a,w){
  assert.ok(Number.isSafeInteger(w.start)&&Number.isSafeInteger(w.end)&&w.end>w.start);
  const ms=w.end-w.start;a.windows++;a.ms+=ms;
  a.minMs=a.minMs===null?ms:Math.min(a.minMs,ms);a.maxMs=a.maxMs===null?ms:Math.max(a.maxMs,ms);
  for(const n of PRACTICAL_MINUTES)if(ms>=60000*n){a.atLeast[n].windows++;a.atLeast[n].ms+=ms;}
}
export function stageFunnel(a){
  let remaining={...a.total};
  const rules=Object.keys(a.failures).sort().map(rule=>{
    const drop={...(a.firstFailure[rule]??metric())};
    remaining={rows:remaining.rows-drop.rows,ms:remaining.ms-drop.ms};
    return {rule,independentlyRejected:a.failures[rule],drop,remaining};
  });
  assert.deepEqual(remaining,a.noRecordedFailure);
  return {order:"lexicographic-diagnostic-not-shastric-precedence",rules,remainingWithoutRecordedFailure:remaining,status:a.status};
}

// Piyushadhara on MC 2.16–17 p.63: unlisted stars are middling, not
// forbidden. Evaluate this tier separately; never downgrade a prohibited
// star, waive another source condition, or bypass the general review gate.
export function middlingTradeWindows(rows,sky,prescription,activity){
  assert.ok(["buy","sell"].includes(activity)&&rows.length===sky.length);
  const source=[],evaluated=[];
  const append=(out,r)=>{if(out.at(-1)?.end===r.start)out.at(-1).end=r.end;else out.push({start:r.start,end:r.end});};
  for(let i=0;i<rows.length;i++){
    const r=rows[i],c=sky[i];
    assert.equal(r.start,c.start);assert.equal(r.end,c.end);
    const tier=prescription(activity,c.nakshatra);
    // Current tradeDecision marks an unlisted star as a conditional source
    // result, not a rejected star. Count only that one unresolved condition
    // diagnostically; the original row and publication gate stay unchanged.
    if(tier!=="unlisted"||r.status!=="unavailable"||keys(r.failed).length||
       keys(r.missing).join(",")!=="middling-nakshatra-fallback-condition")continue;
    append(source,r);
    if(r.general.evaluatedStatus==="matched")append(evaluated,r);
  }
  return {source,evaluated,publicationApproved:false};
}
