// Explicitly separate the popular four-factor Panchaka from MC 6.72 Bana.
// All Panchang indices zero-based except lagna (1..12); tithi 0..29.
const valid=(v,a,b,name)=>{if(!Number.isInteger(v)||v<a||v>b)throw new RangeError(name);return v};
const defects={1:"mrityu",2:"agni",4:"raja",6:"chora",8:"roga"};
function result(remainder){return {remainder,defect:defects[remainder]??null,clear:!Object.hasOwn(defects,remainder)}}
export function panchakaRahita({tithi,weekday,nakshatra,lagna}){
 const n=valid(tithi,0,29,"tithi")+1+valid(weekday,0,6,"weekday")+1+valid(nakshatra,0,26,"nakshatra")+1+valid(lagna,1,12,"lagna");
 return {...result(n%9),method:"four-factor-1-to-30"};
}
// Do not infer the meaning of yata-tithi from the four-factor method.
// Caller supplies the source-specific elapsed count explicitly.
export function southernBana({elapsedTithiCount,lagna}){
 return {...result((valid(elapsedTithiCount,0,30,"explicit elapsed tithi")+valid(lagna,1,12,"lagna"))%9),method:"mc-6.72"};
}
const unavailable=()=>({status:"unavailable",rows:[]});
/** Source-independent interval join. Caller supplies exact sunrise-to-next-
 * sunrise bounds and contiguous tithi/nakshatra/lagna partitions. No guessed
 * gaps or sample-at-noon decisions. Index ranges enforced. */
export function panchakaWindows({start,end,weekday,tithis,nakshatras,lagnas}){
 valid(weekday,0,6,"weekday");
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>108000000)return unavailable();
 const sets=[[tithis,0,29],[nakshatras,0,26],[lagnas,1,12]];
 const bounds=new Set([start,end]),parts=[];
 for(const [rows,lo,hi] of sets){
  if(!Array.isArray(rows))return unavailable();
  const p=[];
  for(const r of rows){
   if(!r||!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.start>=r.end||!Number.isInteger(r.index)||r.index<lo||r.index>hi)return unavailable();
   if(r.start<end&&r.end>start)p.push({start:Math.max(start,r.start),end:Math.min(end,r.end),index:r.index});
  }
  p.sort((a,b)=>a.start-b.start);
  if(!p.length||p[0].start!==start||p.at(-1).end!==end||p.some((r,i)=>i&&(r.start!==p[i-1].end||r.index!==(p[i-1].index===hi?lo:p[i-1].index+1))))return unavailable();
  for(const r of p){bounds.add(r.start);bounds.add(r.end)}
  parts.push(p);
 }
 const times=[...bounds].sort((a,b)=>a-b),rows=[];
 for(let i=1;i<times.length;i++){
  const a=times[i-1],b=times[i],indices=parts.map(p=>p.find(r=>r.start<=a&&r.end>=b)?.index);
  if(indices.some(x=>x===undefined))return unavailable();
  const [tithi,nakshatra,lagna]=indices;
  rows.push({start:a,end:b,tithi,nakshatra,lagna,...panchakaRahita({tithi,nakshatra,lagna,weekday})});
 }
 return {status:"calculated",rows};
}
// Lunar Dhanishtha Panchaka is not the modulo-9 method. Start weekday
// and regional names are separate, not inferred from the current weekday.
export function lunarPanchaka(siderealMoonDegrees){
 if(!Number.isFinite(siderealMoonDegrees))throw new RangeError("Moon longitude");
 const lon=((siderealMoonDegrees%360)+360)%360;
 return lon>=300;
}
const taras=["janma","sampat","vipat","kshema","pratyari","sadhaka","vadha","mitra","atimitra"];
export function taraPosition(janmaNakshatra,nakshatra){
 const count=(valid(nakshatra,0,26,"nakshatra")-valid(janmaNakshatra,0,26,"birth nakshatra")+27)%27+1;
 const tara=(count-1)%9+1;
 return {count,tara,paryaya:Math.floor((count-1)/9)+1,name:taras[tara-1],baseStatus:[2,4,6,8,9].includes(tara)?"favorable":tara===1?"janma":"unfavorable"};
}
export function chandraHouse(janmaRashi,moonRashi){
 const house=(valid(moonRashi,1,12,"Moon sign")-valid(janmaRashi,1,12,"birth sign")+12)%12+1;
 return {house,baseStatus:[1,3,6,7,10,11].includes(house)?"favorable":[2,5,9].includes(house)?"intermediate":"unfavorable"};
}
// MC 11.10, principal four directions only. Show raw flags; exceptions
// (same-day arrival, all-direction stars, special periods) need context.
const directions={E:{week:[1,6],nak:17},S:{week:[4],nak:24},W:{week:[0,5],nak:3},N:{week:[2,3],nak:11}};
export function travelShoola({weekday,nakshatra,direction}){
 valid(weekday,0,6,"weekday");valid(nakshatra,0,26,"nakshatra");
 if(!Object.hasOwn(directions,direction))throw new RangeError("direction");
 const d=directions[direction];
 return {weekdayShoola:d.week.includes(weekday),nakshatraShoola:d.nak===nakshatra,allDirectionStar:[0,7,12,16].includes(nakshatra),source:"MC 11.10,38",verdict:"screening-only"};
}
// MC 2.16–17. Mutual contraindication expressly stated, not a
// blanket prohibition for every unlisted star. Full sale/store filters pending.
const buy=[0,13,14,21,23,26],sell=[1,2,8,10,15,19,24];
export function tradeNakshatra({nakshatra,activity}){
 valid(nakshatra,0,26,"nakshatra");
 if(activity!=="buy"&&activity!=="sell")throw new RangeError("activity");
 const own=activity==="buy"?buy:sell,other=activity==="buy"?sell:buy;
 const classification=other.includes(nakshatra)?"prohibited":own.includes(nakshatra)?"prescribed":"middling";
 return {
  source:"MC 2.16–17",
  status:classification==="prohibited"?"prohibited":classification==="prescribed"?(activity==="sell"?"incomplete":"prescribed"):"not-specified",
  classification,
  fallbackPolicy:classification!=="middling"?null:activity==="sell"?"only-if-prescribed-sale-window-unavailable":"not-established-for-purchase",
  pending:activity==="sell"?["tithi","lagna","planetary-placement"]:[]
 };
}
