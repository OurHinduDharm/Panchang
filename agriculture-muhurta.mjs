// Agni Purana 121.45–49, selected textual witness documented in research.
// Zero-based nakshatras/tithis match Panchang library; lagna is explicitly 1–12.
// These are individual traditional conditions, not comprehensive auspiciousness.
const general=new Set([14,11,20,25,3,4,18,6,7,12,21]);
const sow=new Set([26,3,17,2,12,16,11,20,25]);
const plough=new Set([6,11,20,25,14,10,18,17,23]);
const ploughWeek=new Set([0,1,4,5]);
const ploughTithi=new Set([2,3,5,7,10,13]);
const ploughLagna=new Set([2,3,6]);
const integer=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
export function agricultureConditions({nakshatra,weekday,tithi=null,lagna=null}={}){
 if(!integer(nakshatra,0,26)||!integer(weekday,0,6))throw new RangeError("Explicit zero-based nakshatra and sunrise weekday required");
 if(tithi!==null&&!integer(tithi,0,29))throw new RangeError("Invalid zero-based tithi");
 if(lagna!==null&&!integer(lagna,1,12))throw new RangeError("Invalid one-based lagna");
 const tests={nakshatra:plough.has(nakshatra),weekday:ploughWeek.has(weekday),
  tithi:tithi===null?null:ploughTithi.has(tithi%15+1),lagna:lagna===null?null:ploughLagna.has(lagna)};
 const values=Object.values(tests);
 return {general:general.has(nakshatra),sowing:sow.has(nakshatra)&&weekday!==2&&weekday!==6,
  sowingStatus:weekday===2||weekday===6?"prohibited":sow.has(nakshatra)?"prescribed":"not-specified",
  ploughing:values.includes(false)?"excluded":values.includes(null)?"incomplete":"matches",ploughingConditions:tests};
}
// Only daytime windows. A caller must supply actual complete nakshatra coverage;
// no extrapolation from a sunrise/noon sample and no silently repaired gaps.
export function agricultureDayWindows({sunrise,sunset,nakshatras,weekday}={}){
 const instant=v=>v==null?NaN:+new Date(v);
 const start=instant(sunrise),end=instant(sunset);
 if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||!integer(weekday,0,6))throw new RangeError("Invalid day boundaries");
 const unavailable={status:"unavailable",general:[],sowing:[],sowingProhibited:[],sowingUnspecified:[]};
 if(!Array.isArray(nakshatras))return unavailable;
 const rows=[];
 for(const r of nakshatras){
  const a=instant(r?.startTime),b=instant(r?.endTime);
  if(!integer(r?.index,0,26)||!Number.isFinite(a)||!Number.isFinite(b)||a>=b)return unavailable;
  if(a<end&&b>start)rows.push({start:Math.max(a,start),end:Math.min(b,end),nakshatra:r.index});
 }
 rows.sort((a,b)=>a.start-b.start);
 if(!rows.length||rows[0].start!==start||rows.at(-1).end!==end)return unavailable;
 if(rows.some((r,i)=>i>0&&(r.start!==rows[i-1].end||r.nakshatra!==(rows[i-1].nakshatra+1)%27)))return unavailable;
 return {status:"calculated",general:rows.filter(r=>agricultureConditions({...r,weekday}).general),
  sowing:rows.filter(r=>agricultureConditions({...r,weekday}).sowing),
  sowingProhibited:rows.filter(r=>agricultureConditions({...r,weekday}).sowingStatus==="prohibited"),
  sowingUnspecified:rows.filter(r=>agricultureConditions({...r,weekday}).sowingStatus==="not-specified")};
}
