import {calculateLagna} from "./muhurta-lagna-geometry.mjs";
import {agricultureConditions} from "./agriculture-muhurta.mjs";
import {getWeekdayForIsoDate} from "./location-timezone.mjs";
const ms=v=>v==null?NaN:+new Date(v);
const index=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const unavailable=()=>({status:"unavailable",windows:[],unresolved:[]});
/** Preview time model only: Astronomy Engine's modeled UT/TT and the
 * same Panchang ayanamsa. Independent end-to-end audit is pending. */
export function createMuhurtaLagnaAt({astronomy,ayanamsa,latitude,longitude}){
 if(typeof astronomy?.AstroTime!=="function"||typeof astronomy.SiderealTime!=="function"||typeof astronomy.e_tilt!=="function"||typeof ayanamsa!=="function"||
 !Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude<0||latitude>40||longitude<60||longitude>100)throw new RangeError("Supported India observer and explicit providers required");
 return instant=>{
  const date=new Date(instant),t=new astronomy.AstroTime(date);
  return calculateLagna({greenwichApparentSiderealDegrees:15*astronomy.SiderealTime(t),latitude,longitude,
   trueObliquityDegrees:astronomy.e_tilt(t).tobl,ayanamsaDegrees:ayanamsa(date)}).rashi;
 };
}
/** Geometric ascendant advances monotonically at supported Indian latitudes.
 * Five-minute brackets, then locate first integer millisecond of next sign.
 * Reject skipped or reversed signs rather than guess. */
export function lagnaIntervals({start,end,lagnaAt}){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>86400000||typeof lagnaAt!=="function")throw new RangeError("Invalid lagna interval");
 const read=t=>{const r=lagnaAt(t);if(!index(r,1,12))throw new RangeError("Invalid ascendant");return r};
 const out=[];let from=start,left=start,r=read(start);
 while(left<end-1){
  const right=Math.min(left+300000,end-1),next=read(right);
  if(next!==r){
   if(next!==r%12+1)throw new RangeError("Non-consecutive ascendant");
   let a=left,b=right;
   while(b-a>1){const mid=Math.floor((a+b)/2),v=read(mid);if(v===r)a=mid;else if(v===next)b=mid;else throw new RangeError("Unbracketed ascendant")}
   out.push({start:from,end:b,index:r});from=b;r=next;
  }
  left=right;
 }
 out.push({start:from,end,index:r});return out;
}
/** Accept only complete, ordered coverage, preserving exact minute gaps
 * as null. No overlap or missing-edge interpolation. */
function partition(rows,start,end,min,max){
 if(!Array.isArray(rows))return null;
 const valid=[];
 for(const v of rows){
  const a=ms(v?.startTime??v?.start),b=ms(v?.endTime??v?.end);
  if(!index(v?.index,min,max)||!Number.isFinite(a)||!Number.isFinite(b)||a>=b)return null;
  if(a<end&&b>start)valid.push({start:Math.max(start,a),end:Math.min(end,b),index:v.index});
 }
 valid.sort((a,b)=>a.start-b.start);
 if(!valid.length||valid[0].start!==start||valid.at(-1).end!==end)return null;
 const result=[];
 for(const [i,v] of valid.entries()){
  if(i){const p=valid[i-1],gap=v.start-p.end;
   if(v.index!==(p.index===max?min:p.index+1)||gap!==0&&gap!==60000)return null;
   if(gap)result.push({start:p.end,end:v.start,index:null});
  }result.push(v);
 }return result;
}
/** Selected Hindi commentary profile, not a final muhurta verdict.
 * No personal tara/chandra checks yet; sources differ on scope of tithi. */
export function halPravahanReport(p,date,lagnaAt){
 const weekday=getWeekdayForIsoDate(date),start=ms(p?.sunrise),end=ms(p?.sunset);
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=end)return unavailable();
 // Weekday mismatch is lack of prescription, not explicit prohibition.
 if(![0,1,4,5].includes(weekday))return {status:"calculated",windows:[],unresolved:[]};
 const nak=partition(p.nakshatras,start,end,0,26),tithi=partition(p.tithis,start,end,0,29);
 if(!nak||!tithi)return unavailable();
 let lagna;try{lagna=lagnaIntervals({start,end,lagnaAt})}catch{return unavailable()}
 const windows=[],unresolved=[];
 for(const n of nak)for(const t of tithi)for(const l of lagna){
  const a=Math.max(n.start,t.start,l.start),b=Math.min(n.end,t.end,l.end);
  if(a>=b)continue;
  const known=agricultureConditions({nakshatra:n.index??0,weekday,tithi:t.index,lagna:l.index});
  if(!known.ploughingConditions.lagna||known.ploughingConditions.tithi===false||(n.index!==null&&!known.ploughingConditions.nakshatra))continue;
  if(n.index===null||t.index===null){unresolved.push({start:a,end:b});continue}
  if(known.ploughing==="matches")windows.push({start:a,end:b,nakshatra:n.index,tithi:t.index,lagna:l.index});
 }
 windows.sort((a,b)=>a.start-b.start);unresolved.sort((a,b)=>a.start-b.start);
 return {status:unresolved.length?"partial":"calculated",windows,unresolved};
}
