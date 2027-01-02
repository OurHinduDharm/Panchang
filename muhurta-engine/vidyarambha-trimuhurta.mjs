// Dharmasindhu 1904, printed pp.151,165: two-day overlap evidence.
// No duration convention, source selection or full-day prohibition is adopted.
import {forwardAngleIntervals} from "../muhurta-intervals.mjs";
import {addIsoCalendarDays} from "../location-timezone.mjs";
import {vidyarambhaTrimuhurtaWitnessScreen,vidyarambhaAnadhyayaTithiSourceIds,
  vidyarambhaAnadhyayaTithiWitnessScreen} from "../muhurta-ceremony-screens.mjs";

export function vidyarambhaTrimuhurtaEvidence({date,solar,angleAt,monthAt}){
  const bounds=new Map();
  const on=d=>{
    if(!bounds.has(d))bounds.set(d,solar(d));
    return bounds.get(d);
  };
  const pairs=[];
  for(const offset of [-1,0]){
    const firstDate=addIsoCalendarDays(date,offset),secondDate=addIsoCalendarDays(firstDate,1);
    const first=on(firstDate),second=on(secondDate);
    const profiles=["fixed_3_muhurta","daylight_3_of_15"].map(mode=>{
      const fixed=mode==="fixed_3_muhurta";
      const firstDuration=fixed?144*60000:(first.sunset-first.sunrise)/5;
      const secondDuration=fixed?144*60000:(second.sunset-second.sunrise)/5;
      const firstTrimuhurtaStartMs=Math.floor(first.sunset-firstDuration);
      const secondTrimuhurtaEndMs=Math.ceil(second.sunrise+secondDuration);
      const thresholds={firstSunsetMs:first.sunset,secondSunriseMs:second.sunrise,
        firstTrimuhurtaStartMs,secondTrimuhurtaEndMs};
      const result={mode,thresholds,status:"incomplete",overlap:null};
      if(!(first.sunrise<=firstTrimuhurtaStartMs&&secondTrimuhurtaEndMs<=second.sunset&&
        firstTrimuhurtaStartMs<first.sunset&&first.sunset<second.sunrise&&
        second.sunrise<secondTrimuhurtaEndMs&&secondTrimuhurtaEndMs-firstTrimuhurtaStartMs<86400000)){
        return {...result,unavailableReason:"invalid-or-unavailable-solar-thresholds"};
      }
      // Include the edge on both sides; these returned tithi intervals are
      // clipped to the threshold probe, not advertised as full tithi times.
      const rows=forwardAngleIntervals({start:firstTrimuhurtaStartMs-1,
        end:secondTrimuhurtaEndMs+1,divisions:30,angleAt});
      const match=rows.find(t=>vidyarambhaTrimuhurtaWitnessScreen({
        ...thresholds,tithiStartMs:t.start,tithiEndMs:t.end}).matches);
      if(!match)return {...result,overlap:false};
      const masa=monthAt(firstTrimuhurtaStartMs);
      return {...result,overlap:true,tithi:match.index,masa,
        witnesses:vidyarambhaAnadhyayaTithiSourceIds.map(id=>
          vidyarambhaAnadhyayaTithiWitnessScreen(id,{tithi:match.index,
            month:masa.month,monthConvention:"purnimanta",monthKind:masa.kind}))};
    });
    pairs.push({firstDate,secondDate,profiles});
  }
  return {status:"incomplete",scope:"actual-two-day-overlap-comparison-only",pairs,
    pending:["muhurta-duration-policy","source-selection","single-day-and-kshaya-vriddhi-policy",
      "vidyarambha-application-policy"]};
}
