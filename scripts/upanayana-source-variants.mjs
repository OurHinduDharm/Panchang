// Research counterfactual: Piyushadhara on MC 5.41–42 discusses different
// regional readings of Venus in the twelfth. It does NOT grant publication
// approval, infer a user's regional custom, or cancel any other defect.
// https://jainqq.org/pagetext/samaysar/002342/221 (printed p.205)
export function upanayanaVenusTwelfthResearch(day){
 if(day?.activity!=="upanayana"||!Array.isArray(day.rows)||!day.rows.length)throw new TypeError("Expected upanayana sunrise day");
 const windows=[],prohibited=[],unresolved=[];
 const append=(xs,r)=>{if(xs.at(-1)?.end===r.start)xs.at(-1).end=r.end;else xs.push({start:r.start,end:r.end})};
 const rows=day.rows.map(r=>{
  const d=r.decision;
  if(!d||![d.failed,d.missing,d.pending].every(Array.isArray))throw new TypeError("Missing rule decisions");
  const affected=d.failed.includes("venus-twelfth");
  const failed=d.failed.filter(x=>x!=="venus-twelfth");
  const missing=[...d.missing],pending=[...d.pending];
  if(affected&&!pending.includes("venus-twelfth-regional-scope"))pending.push("venus-twelfth-regional-scope");
  const status=failed.length?"excluded":missing.length?"unresolved":"matched";
  const changed={...r,decision:{...d,failed,missing,pending,status}};
  append(status==="matched"?windows:status==="excluded"?prohibited:unresolved,changed);
  return changed;
 });
 return {...day,rows,windows,prohibited,unresolved,status:unresolved.length?"partial":"calculated",
  researchVariant:"MC 5.41–42 eastern reading: Venus twelfth counterfactual; scope unconfirmed",publicationApproved:false};
}
