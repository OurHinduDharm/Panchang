// Civil-day display only; astronomical interval boundaries remain unchanged.
export function selectCivilDayPeriods(periods, dayStart, dayEnd) {
  const millis=value=>value instanceof Date || typeof value==="string" || typeof value==="number"
    ? new Date(value).getTime() : NaN;
  const start=millis(dayStart), end=millis(dayEnd);
  if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||!Array.isArray(periods)||!periods.length)return null;
  const rows=[];
  for(const period of periods){
    const a=millis(period?.start), b=millis(period?.end);
    if(!Number.isFinite(a)||!Number.isFinite(b)||a>=b)return null;
    if(a<end&&b>start)rows.push({start:new Date(a),end:new Date(b),crossesCivilDay:a<start||b>=end});
  }
  return rows.sort((a,b)=>+a.start-+b.start);
}
