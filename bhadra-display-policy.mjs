// Display policy for Vishti: apply the existing day/night parihara convention
// only over the corresponding local interval. Do not change karana geometry,
// limb boundaries, mukha/puccha or the existing residence calculation.
const ms=value=>value==null?NaN:new Date(value).getTime();
const valid=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a<b;
export function bhadraDisplayPeriods({start,end,niwas,bhadraHalf,sunrise,sunset,previousSunset,nextSunrise}={}){
  const a=ms(start),b=ms(end);
  if(!valid(a,b))return [];
  if(niwas==="स्वर्ग"||niwas==="पाताल")return [{start:new Date(a),end:new Date(b),state:"relief",reason:"residence"}];
  const solar=[[ms(previousSunset),ms(sunrise),"night"],[ms(sunrise),ms(sunset),"day"],[ms(sunset),ms(nextSunrise),"night"]]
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
  const mid=(r.start+r.end)/2;
  const [x,y]=half==="पूर्वार्ध"?[r.start,mid]:[mid,r.end];
  // Only accept full evidence that the selected Vishti is the specified half
  // of this tithi. Allow one minute for independently rounded endpoints.
  return Math.abs(x-a)<=60000&&Math.abs(y-b)<=60000;
 });
 if(candidates.length!==1)return null;
 const t=candidates[0];
 return {index:t.index,start:new Date(t.start),end:new Date(t.end),half:bhadraHalves.get(t.index)};
}
