// Research only: never supplies publication-approved wedding muhurtas.
// Date identifies the local sunrise that begins the night, including times
// after midnight through the following sunrise. Request is passed unchanged.
export async function searchWeddingNights({dates, calculateDay, after=null, firstOnly=false, signal}={}){
 if(!Array.isArray(dates)||!dates.length||dates.length>366||typeof calculateDay!=="function"||
    (after!==null&&!Number.isSafeInteger(after))||(firstOnly&&after===null))throw new TypeError("Invalid research search");
 const valid=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d&&d>="2026-01-01"&&d<="2040-12-31";
 if(dates.some((d,i)=>!valid(d)||(i&&Date.parse(d+"T00:00:00Z")-Date.parse(dates[i-1]+"T00:00:00Z")!==86400000)))throw new RangeError("Dates must be consecutive and within supported range");
 const matches=[],unresolved=[],unavailableDates=[],days=[];
 for(const date of dates){
  if(signal?.aborted)throw new DOMException("Search cancelled","AbortError");
  let day;
  try{day=await calculateDay(date)}catch(e){if(e?.name==="AbortError")throw e;unavailableDates.push(date);days.push({date,status:"unavailable"});continue}
  if(signal?.aborted)throw new DOMException("Search cancelled","AbortError");
  const a=day?.sunset,b=day?.nextSunrise;
  const validKeys=xs=>Array.isArray(xs)&&xs.every(x=>typeof x==="string"&&x.length>0);
  if(day?.activity!=="vivaha"||day.date!==date||!Number.isSafeInteger(day.sunrise)||!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||!(day.sunrise<a&&a<b)||!Array.isArray(day.rows)||!day.rows.length||day.rows[0].start!==day.sunrise||day.rows.at(-1).end!==b||day.rows.some((r,i)=>!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.end<=r.start||(i&&day.rows[i-1].end!==r.start)||!r.decision||!validKeys(r.decision.pending)||!validKeys(r.decision.missing)||!validKeys(r.decision.failed)||r.decision.status!==(r.decision.failed.length?"excluded":r.decision.missing.length?"unresolved":"matched"))){unavailableDates.push(date);days.push({date,status:"unavailable"});continue}
  const merge=(array,r)=>{const last=array.at(-1);if(last?.date===date&&last.end===r.start&&JSON.stringify(last.pending)===JSON.stringify(r.pending)&&JSON.stringify(last.missing)===JSON.stringify(r.missing))last.end=r.end;else array.push(r)};
  let hasUnknown=false;
  for(const row of day.rows){
   if(row.end<=a||row.start>=b)continue;
   const start=Math.max(a,row.start),end=Math.min(b,row.end);
   if(after!==null&&end<=after)continue;
   const pending=[...new Set(row.decision.pending)].sort();
   const missing=[...new Set(row.decision.missing)].sort();
   const x={date,start,end,pending,missing,publicationApproved:false};
   if(row.decision.status==="matched")merge(matches,x);
   else if(row.decision.status==="unresolved"){merge(unresolved,x);hasUnknown=true}
  }
  days.push({date,status:hasUnknown?"partial":"calculated"});
  if(firstOnly&&matches.length)break;
 }
 const candidate=matches[0]??null;
 const earlierUnknown=unavailableDates.some(d=>!candidate||d<=candidate.date)||unresolved.some(w=>!candidate||w.start<candidate.start);
 return {scope:"wedding-night-research-only",publicationApproved:false,days,matches:firstOnly?matches.slice(0,1):matches,unresolved,unavailableDates,
  status:unavailableDates.length||unresolved.length?"partial":"calculated",
  next:firstOnly&&!earlierUnknown&&candidate?{...candidate,phase:candidate.start<=after?"active":"upcoming"}:null,
  nextStatus:firstOnly?(earlierUnknown?"unresolved":candidate?"found":"none-in-range"):null};
}
