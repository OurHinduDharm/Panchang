// Read the same pinned Panchang library's windows as daily app.js.
// No task-specific auspiciousness or invented time on missing data.
import {getWeekdayForIsoDate} from "./location-timezone.mjs";
const instant=v=>v==null?NaN:+new Date(v);
const windowOf=(a,b,lo,hi)=>{
 const start=instant(a),end=instant(b);
 return Number.isFinite(start)&&Number.isFinite(end)&&start<end&&start>=lo&&end<=hi?{start,end}:null;
};
const names={Shubh:"शुभ",Rog:"रोग",Udveg:"उद्वेग",Chal:"चर",Labh:"लाभ",Amrit:"अमृत",Kaal:"काल"};
export function dailyMuhurtaWindows(p,next,date){
 const weekday=getWeekdayForIsoDate(date);
 const rise=instant(p?.sunrise),set=instant(p?.sunset),nextRise=instant(next?.sunrise);
 if(![rise,set,nextRise].every(Number.isFinite)||!(rise<set&&set<nextRise))throw new RangeError("Missing local solar boundaries");
 const read=(id,label,a,b,status="reference")=>({id,label,status,window:windowOf(a,b,rise,set)});
 const abhijit=read("abhijit","अभिजित मुहूर्त",p.abhijitMuhurta?.start,p.abhijitMuhurta?.end,weekday===3?"wednesday":"traditional");
 const rows=[abhijit,read("rahu","राहुकाल",p.rahuKalamStart,p.rahuKalamEnd,"avoid"),read("yama","यमगण्ड",p.yamagandaKalam?.start,p.yamagandaKalam?.end,"avoid"),read("gulika","गुलिक काल",p.gulikaKalam?.start,p.gulikaKalam?.end)];
 function periods(list,lo,hi){
  if(!Array.isArray(list)||list.length!==8)return null;
  const result=list.map(v=>({label:names[v?.name],window:windowOf(v?.startTime,v?.endTime,lo,hi)}));
  if(result.some(v=>!v.label||!v.window)||result[0].window.start!==lo||result[7].window.end!==hi||result.some((v,i)=>i>0&&v.window.start!==result[i-1].window.end))return null;
  return result;
 }
 return {rise,set,nextRise,rows,day:periods(p.choghadiya?.day,rise,set),night:periods(p.choghadiya?.night,set,nextRise)};
}
