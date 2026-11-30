// Independent geocentric Ganga Dashahara evidence. Review only.
// Dharmasindhu: ten factors; Dashami and Vyatipata principal.
const ms=Date.parse,iso=t=>new Date(t).toISOString(),dayMs=86400000;
const norm=v=>((v%360)+360)%360;
const widths=[360/27,360/27,6,30,30];
const targets=[12,16,19,5,1]; // Hasta, Vyatipata, Gara in Dashami, Kanya, Vrisha
const factorNames=["hasta","vyatipata","gara","kanyaMoon","vrishaSun"];
function indices(t,ephemeris){
 const instant=new Date(t),e=ephemeris.astronomy,ayan=ephemeris.ayanamsa(instant);
 const moon=e.EclipticGeoMoon(instant).lon,sun=e.SunPosition(instant).elon,phase=e.MoonPhase(instant);
 if(![ayan,moon,sun,phase].every(Number.isFinite))throw Error("invalid longitude");
 return [norm(moon-ayan),norm(moon+sun-2*ayan),norm(phase),norm(moon-ayan),norm(sun-ayan)].map((v,i)=>Math.floor(v/widths[i]));
}
export function scoreGangaWindow(w,ephemeris){
 const a=ms(w.start),b=ms(w.end);
 if(!(a<b)||b-a>dayMs||!ephemeris?.astronomy||typeof ephemeris.ayanamsa!=="function")return null;
 try{
  const points=new Set([a,b]),step=3600000;
  let left=a,prev=indices(left,ephemeris);
  // Within an hour these bodies cannot cross two of the respective
  // angular divisions. Reject a nonsequential step; bisect transitions.
  while(left<b-1){
   const right=Math.min(b-1,left+step),current=indices(right,ephemeris);
   for(let i=0;i<prev.length;i++){
    if(prev[i]===current[i])continue;
    if(current[i]!==((prev[i]+1)%Math.round(360/widths[i])))return null;
    let lo=left,hi=right;
    while(hi-lo>1000){
     const mid=Math.floor((lo+hi)/2);
     if(indices(mid,ephemeris)[i]===prev[i])lo=mid;else hi=mid;
    }
    points.add(hi);
   }
   left=right;prev=current;
  }
  const sorted=[...points].sort((x,y)=>x-y),segments=[];
  const weekday=new Date(w.date+"T12:00:00Z").getUTCDay();
  for(let i=1;i<sorted.length;i++){
   const start=sorted[i-1],end=sorted[i],idx=indices(Math.floor((start+end)/2),ephemeris);
   const factors={jyeshtha:true,shukla:true,dashami:true,wednesday:weekday===3};
   factorNames.forEach((name,j)=>{factors[name]=idx[j]===targets[j];});
   factors.ananda=factors.wednesday&&factors.hasta;
   segments.push({start:iso(start),end:iso(end),factors,count:Object.values(factors).filter(Boolean).length});
  }
  return {date:w.date,segments,peakCount:Math.max(...segments.map(s=>s.count)),hasVyatipata:segments.some(s=>s.factors.vyatipata),
   unionCount:Object.keys(segments[0].factors).filter(k=>segments.some(s=>s.factors[k])).length};
 }catch{return null;}
}
function select(rows){
 if(!rows.length||rows.some(r=>!r))return {candidateDate:null,reason:"incomplete-factor-evidence"};
 if(rows.length===1)return {candidateDate:rows[0].date,reason:"unique-purvahna"};
 const peak=Math.max(...rows.map(r=>r.peakCount)),best=rows.filter(r=>r.peakCount===peak);
 const union=Math.max(...rows.map(r=>r.unionCount)),unionBest=rows.filter(r=>r.unionCount===union);
 const byVyatipata=rows.filter(r=>r.hasVyatipata);
 if(best.length!==1||unionBest.length!==1||best[0].date!==unionBest[0].date||
    (byVyatipata.length===1&&best[0].date!==byVyatipata[0].date))
  return {candidateDate:null,reason:"factor-count-or-principal-yoga-precedence-unresolved"};
 return {candidateDate:best[0].date,reason:"both-count-policies-agree"};
}
export function reviewGangaTenYogas(cycle,days,ephemeris){
 const held=reason=>({candidateDate:null,reason,publishable:false});
 if(!ephemeris?.astronomy||typeof ephemeris.ayanamsa!=="function"||!cycle?.monthKind)return held("ephemeris-or-month-evidence-required");
 try{
  const engine=ephemeris.astronomy,anchor=ms(cycle.firstEvidenceDate+"T00:00:00+05:30")-2*dayMs;
  const start=engine.SearchMoonPhase(108,new Date(anchor),5)?.date?.getTime();
  const end=engine.SearchMoonPhase(120,new Date(start+60000),2)?.date?.getTime();
  if(!(start<end&&end-start<2*dayMs))return held("invalid-dashami-cycle");
  const archived=days.filter(d=>Math.abs(ms(d.date)-ms(cycle.firstEvidenceDate))<=3*dayMs)
   .flatMap(d=>d.tithis.filter(t=>t.index===9&&ms(t.endTime)>start-2*dayMs&&ms(t.startTime)<end+2*dayMs));
  if(!archived.length||Math.abs(Math.min(...archived.map(t=>ms(t.startTime)))-start)>120000||
    Math.abs(Math.max(...archived.map(t=>ms(t.endTime)))-end)>120000)return held("independent-phase-disagrees-with-archive");
  const relevant=days.filter(d=>ms(d.sunrise)<end&&ms(d.sunset)>start);
  if(!relevant.length||relevant.some(d=>!(ms(d.sunrise)<ms(d.sunset))))return held("local-daylight-evidence-required");
  const score=(from,to)=>relevant.flatMap(d=>{
   const a=ms(d.sunrise),b=ms(d.sunset),x=Math.max(start,Math.floor(a+(b-a)*from)),y=Math.min(end,Math.floor(a+(b-a)*to));
   return x<y?[scoreGangaWindow({date:d.date,start:iso(x),end:iso(y)},ephemeris)]:[];
  });
  const half=score(0,.5),fifth=score(1/5,2/5),halfDecision=select(half),fifthDecision=select(fifth);
  const candidateDate=halfDecision.candidateDate&&halfDecision.candidateDate===fifthDecision.candidateDate?halfDecision.candidateDate:null;
  return {phaseStart:iso(start),phaseEnd:iso(end),half,fifth,halfDecision,fifthDecision,
   recoveredArchiveCycle:!cycle.windows.length,candidateDate,reason:candidateDate?"both-purvahna-models-agree":"purvahna-or-factor-precedence-review",publishable:false};
 }catch{return held("independent-ephemeris-unavailable");}
}
