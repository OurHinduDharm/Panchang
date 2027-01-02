// Display policy for Vishti: apply the existing day/night parihara convention
// only over the corresponding local interval. Keep both limb methods distinct.
const ms=value=>value==null?NaN:new Date(value).getTime();
const valid=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a<b;
export function bhadraDisplayPeriods({start,end,niwas,bhadraHalf,sunrise,sunset,previousSunrise,previousSunset,nextSunrise,nextSunset}={}){
  const a=ms(start),b=ms(end);
  if(!valid(a,b))return [];
  if(niwas==="स्वर्ग"||niwas==="पाताल")return [{start:new Date(a),end:new Date(b),state:"relief",reason:"residence"}];
  // Full Vishti may begin on the previous civil day or end after tomorrow's
  // sunrise. Use the already calculated neighbouring local daylight intervals;
  // never extend a daylight interval without its actual sunset.
  const solar=[[ms(previousSunrise),ms(previousSunset),"day"],[ms(previousSunset),ms(sunrise),"night"],[ms(sunrise),ms(sunset),"day"],[ms(sunset),ms(nextSunrise),"night"],[ms(nextSunrise),ms(nextSunset),"day"]]
    .filter(([x,y])=>valid(x,y));
  const cuts=[...new Set([a,b,...solar.flatMap(([x,y])=>[x,y]).filter(t=>t>a&&t<b)])].sort((x,y)=>x-y);
  const out=[];
  for(let i=0;i<cuts.length-1;i++){
    const x=cuts[i],y=cuts[i+1];
    const phases=solar.filter(([s,e])=>s<=x&&y<=e);
    const phase=phases.length===1?phases[0][2]:null;
    const relieved=(phase==="day"&&bhadraHalf==="उत्तरार्ध")||(phase==="night"&&bhadraHalf==="पूर्वार्ध");
    const state=relieved?"relief":niwas==="मृत्युलोक"&&phase&&["पूर्वार्ध","उत्तरार्ध"].includes(bhadraHalf)?"avoid":"unknown";
    const reason=relieved?"day-night":state==="avoid"?"residence":"insufficient-context";
    const last=out.at(-1);
    if(last?.state===state&&last.reason===reason)last.end=new Date(y);
    else out.push({start:new Date(x),end:new Date(y),state,reason});
  }
  return out;
}
// Muhurta decisions are stricter than the daily Panchang's informational display.
// MC 1.44's day/night parihara is limited by Piyushadhara to urgent work;
// MC 1.45's residence result is not, by itself, a universally reconciled clearance.
export function bhadraMuhurtaPeriods(input={}){
 const periods=bhadraDisplayPeriods(input);
 return periods.map(period=>{
  if(period.state!=="relief")return period;
  if(period.reason==="day-night")return {...period,state:"conditional",reason:"day-night-urgency-required"};
  if(period.reason==="residence")return {...period,state:"unknown",reason:"residence-opinion-unresolved"};
  return {...period,state:"unknown",reason:"unclassified-parihara"};
 });
}
export function bhadraDisplayState(periods,referenceNow){
  const now=ms(referenceNow);
  const active=periods.find(p=>ms(p.start)<=now&&now<ms(p.end));
  const states=new Set(periods.map(p=>p.state));
  const overall=states.size===1?periods[0].state:states.size>1?"mixed":"unknown";
  const state=active?.state??overall;
  return {state,overall,active,icon:state==="avoid"?"🔴":state==="relief"?"🟢":state==="mixed"?"🟠":"⚪",showDetails:state==="avoid"};
}
export function bhadraPartDisplaySegments(part,periods){
  const a=ms(part.start),b=ms(part.end);
  if(!valid(a,b))return [];
  return periods.flatMap(p=>{
    const x=Math.max(a,ms(p.start)),y=Math.min(b,ms(p.end));
    return valid(x,y)?[{...p,start:new Date(x),end:new Date(y)}]:[];
  });
}

const bhadraHalves=new Map([[3,"उत्तरार्ध"],[7,"पूर्वार्ध"],[10,"उत्तरार्ध"],[14,"पूर्वार्ध"],[17,"उत्तरार्ध"],[21,"पूर्वार्ध"],[24,"उत्तरार्ध"],[28,"पूर्वार्ध"]]);
const bounds=row=>[ms(row?.startTime??row?.start),ms(row?.endTime??row?.end)];
// A sunrise-clipped row is not necessarily the full tithi. Combine
// contiguous same-index rows across the neighbouring local Panchang days.
export function mergeBhadraIntervals(rows){
 const sorted=rows.filter(r=>valid(r.start,r.end)).sort((a,b)=>a.start-b.start||a.end-b.end);
 const result=[];
 for(const row of sorted){
  const last=result.at(-1);
  if(last&&last.index===row.index&&row.start<=last.end)last.end=Math.max(last.end,row.end);
  else result.push({...row});
 }
 return result;
}
export function selectBhadraInterval(sources,dayStart,dayEnd,referenceNow){
 const a=ms(dayStart),b=ms(dayEnd),now=ms(referenceNow);
 if(!valid(a,b))return null;
 const rows=mergeBhadraIntervals(sources.flatMap(p=>(p?.karanas??[]).filter(k=>String(k?.name??"").toLowerCase()==="vishti").map(k=>{
  const [start,end]=bounds(k);return {start,end,index:0};
 }))).filter(r=>r.start<b&&r.end>a);
 const row=rows.find(r=>r.start<=now&&now<r.end)??rows.find(r=>r.start>now)??rows[0];
 return row?{start:new Date(row.start),end:new Date(row.end)}:null;
}
export function findBhadraTithi(sources,vishti){
 const a=ms(vishti?.start),b=ms(vishti?.end);
 if(!valid(a,b))return null;
 const rows=sources.flatMap(p=>{
  if(!p)return [];
  const intervals=(p.tithis??[]).map(t=>{const [start,end]=bounds(t);return {index:t.index,start,end};});
  const index=typeof p.tithi==="object"?p.tithi?.index:p.tithi;
  return [...intervals,{index,start:ms(p.tithiStartTime),end:ms(p.tithiEndTime)}];
 }).filter(r=>Number.isInteger(r.index)&&r.index>=0&&r.index<30);
 const candidates=mergeBhadraIntervals(rows).filter(r=>{
  const half=bhadraHalves.get(r.index);
  if(!half)return false;
  // A karana spans six degrees of elongation, not exactly half the elapsed
  // time of a tithi. Require the appropriate shared endpoint, containment
  // and a plausible half-duration (not an incomplete/clipped tithi).
  const tolerance=61000; // one-second cushion for the engine's one-minute sunrise-boundary rounding
  const fraction=(b-a)/(r.end-r.start);
  const endpoint=half==="पूर्वार्ध"?Math.abs(r.start-a):Math.abs(r.end-b);
  return endpoint<=tolerance&&a>=r.start-tolerance&&b<=r.end+tolerance&&fraction>=0.4&&fraction<=0.6;
 });
 if(candidates.length!==1)return null;
 const t=candidates[0];
 return {index:t.index,start:new Date(t.start),end:new Date(t.end),half:bhadraHalves.get(t.index)};
}

// The Moon advances through a 30-degree sidereal sign over roughly two days;
// a three-hour bracket cannot skip a sign. Bisect each actual crossing to 1 s.
export function bhadraResidencePeriods(start,end,longitudeAt){
 const a=ms(start),b=ms(end);
 if(!valid(a,b)||typeof longitudeAt!=="function")return [];
 const sector=t=>{
  const value=longitudeAt(t);
  if(!Number.isFinite(value))throw Error("Moon longitude unavailable");
  return Math.floor(((value%360+360)%360)/30);
 };
 const residence=i=>[0,1,2,7].includes(i)?"स्वर्ग":[5,6,8,9].includes(i)?"पाताल":"मृत्युलोक";
 try{
  const periods=[];let cursor=a,index=sector(a),lo=a;
  while(lo<b){
   let hi=Math.min(b,lo+3*3600000);
   const next=sector(hi);
   if(next===index){lo=hi;continue;}
   if(next!==(index+1)%12)throw Error("Unexpected lunar sign progression");
   while(hi-lo>1000){
    const mid=Math.floor((lo+hi)/2);
    if(sector(mid)===index)lo=mid;else hi=mid;
   }
   if(hi>cursor)periods.push({start:new Date(cursor),end:new Date(hi),niwas:residence(index),rashiIndex:index});
   cursor=hi;lo=hi;index=next;
  }
  if(cursor<b)periods.push({start:new Date(cursor),end:new Date(b),niwas:residence(index),rashiIndex:index});
  return periods;
 }catch{return [];}
}
export function bhadraDisplayWithResidence(input,residences){
 const a=ms(input.start),b=ms(input.end);
 const rows=residences??[];
 // No solar/residence evidence may silently inherit an unrelated sunrise sign.
 const covered=rows.length&&ms(rows[0].start)===a&&ms(rows.at(-1).end)===b&&rows.every((r,i)=>valid(ms(r.start),ms(r.end))&&(!i||ms(rows[i-1].end)===ms(r.start)));
 if(!covered)return bhadraDisplayPeriods({...input,niwas:"—"});
 return rows.flatMap(r=>bhadraDisplayPeriods({...input,start:r.start,end:r.end,niwas:r.niwas}).map(p=>({...p,niwas:r.niwas})));
}

// Kāśyapa's 30-nāḍī limb division, proportionally scaled to the actual
// Vishti interval. This is a separate research API: it does not replace the
// Ratnamala eight-prahara / fixed-ghati rules used by the current UI.
const KASHYAPA_BHADRA_LIMBS = Object.freeze([
  {limb:"मुख",nadi:5},
  {limb:"गल",nadi:1},
  {limb:"वक्ष",nadi:11},
  {limb:"नाभि",nadi:4},
  {limb:"कटि",nadi:6},
  {limb:"पुच्छ",nadi:3}
]);
export function kashyapaBhadraLimbPeriods(start,end){
  const a=ms(start),b=ms(end);
  if(!valid(a,b))return [];
  const duration=b-a;
  let elapsedNadi=0;
  return KASHYAPA_BHADRA_LIMBS.map(({limb,nadi})=>{
    const from=a+duration*elapsedNadi/30;
    elapsedNadi+=nadi;
    const to=elapsedNadi===30?b:a+duration*elapsedNadi/30;
    return {limb,nadi,start:new Date(from),end:new Date(to),fraction:nadi/30};
  });
}
