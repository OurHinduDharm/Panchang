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
