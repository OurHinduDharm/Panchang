// Diagnostic comparison to externally listed windows. No text is copied and
// no external calendar is treated as the source of an approval decision.
export function compareReferenceInterval(day,{start,end}){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=end||
    !Number.isSafeInteger(day?.start)||!Number.isSafeInteger(day?.end)||!Array.isArray(day?.rows)||!day.rows.length||
    day.rows[0].start!==day.start||day.rows.at(-1).end!==day.end||day.rows.some((r,i)=>!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.end<=r.start||(i&&day.rows[i-1].end!==r.start)||!r.decision||!Array.isArray(r.decision.failed)||!Array.isArray(r.decision.missing)||!Array.isArray(r.decision.pending)||r.decision.status!==(r.decision.failed.length?"excluded":r.decision.missing.length?"unresolved":"matched")))throw new TypeError("Invalid comparison input");
 const from=Math.max(start,day.start),to=Math.min(end,day.end);
 if(from>=to)throw new RangeError("Reference outside engine day");
 const totals={matched:0,excluded:0,unresolved:0},failed={},missing={},pending={},segments=[];
 for(const row of day.rows){
  const a=Math.max(from,row.start),b=Math.min(to,row.end);if(a>=b)continue;
  const d=row.decision,ms=b-a;totals[d.status]+=ms;
  for(const [map,keys] of [[failed,d.failed],[missing,d.missing],[pending,d.pending]])for(const k of new Set(keys))map[k]=(map[k]??0)+ms;
  if(d.status!=="excluded")segments.push({start:a,end:b,status:d.status,missing:[...d.missing],pending:[...d.pending]});
 }
 if(Object.values(totals).reduce((a,b)=>a+b,0)!==to-from)throw new Error("Uncovered comparison interval");
 return {requested:{start,end},compared:{start:from,end:to},totals,failed,missing,pending,segments,publicationApproved:false};
}
