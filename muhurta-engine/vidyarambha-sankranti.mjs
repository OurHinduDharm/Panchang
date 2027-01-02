// Source-separated actual solar-ingress witnesses for Vidyarambha.
// Dharmasindhu 1904 pp.2–3,151: no implicit ritual/day policy.
import {forwardAngleIntervals} from "../muhurta-intervals.mjs";
import {addIsoCalendarDays} from "../location-timezone.mjs";
import {vidyarambhaPaksiniSankrantiWitnessScreen,
  vidyarambhaOrdinaryNightSankrantiWitnessScreen} from "../muhurta-ceremony-screens.mjs";

export function vidyarambhaSankrantiEvidence({date,solar,angleAt}){
  const bounds=new Map();
  const on=d=>{
    if(!bounds.has(d))bounds.set(d,solar(d));
    return bounds.get(d);
  };
  const target=on(date),events=[];
  // An ingress on the previous or next sunrise day can still determine
  // a portion of the selected day. A sunrise crossing is found by sampling
  // one millisecond before it, rather than silently dropping it.
  for(const offset of [-1,0,1]){
    const localDate=addIsoCalendarDays(date,offset);
    const {sunrise,sunset,nextSunrise}=on(localDate);
    const rows=forwardAngleIntervals({start:sunrise-1,end:nextSunrise,divisions:12,angleAt});
    for(const {start:ingressMs,index:sign} of rows.slice(1)){
      if(ingressMs<sunrise||ingressMs>=nextSunrise)continue;
      const previousDate=addIsoCalendarDays(localDate,-1),nextDate=addIsoCalendarDays(localDate,1);
      const paksini=vidyarambhaPaksiniSankrantiWitnessScreen({sign,ingressMs,
        previousSunsetMs:on(previousDate).sunset,sunriseMs:sunrise,sunsetMs:sunset,
        nextSunriseMs:nextSunrise,nextSunsetMs:on(nextDate).sunset});
      const ordinary=vidyarambhaOrdinaryNightSankrantiWitnessScreen({sign,ingressMs,
        sunsetMs:sunset,nextSunriseMs:nextSunrise});
      const punyaDayLabels=ordinary.days?.map(d=>d==="previous-day"?localDate:nextDate)??null;
      const interval=paksini.interval;
      const overlap=interval?{
        startMs:Math.max(interval.startMs,target.sunrise),
        endMs:Math.min(interval.endMs,target.nextSunrise)
      }:null;
      events.push({localDate,sign,ingressMs,paksini,ordinary,punyaDayLabels,
        paksiniSelectedDayOverlap:overlap&&overlap.startMs<overlap.endMs?overlap:null,
        ordinarySelectedDay:punyaDayLabels?.includes(date)??null});
    }
  }
  return {scope:"actual-ingress-source-witness-only",status:"incomplete",events,
    pending:["vidyarambha-application-policy","ordinary-daylight-sankranti-policy",
      "exact-day-night-boundary-policy","other-anadhyaya-rules"]};
}
