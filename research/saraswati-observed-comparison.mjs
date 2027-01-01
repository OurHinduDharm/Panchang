// RESEARCH ONLY. External comparative observations; not a publication rule,
// not the original Dharmasindhu first-pada/six-ghati profile.
// No runtime or release-generator import; tests are the only consumer.
const DAY_MS=86400000, PADA=10/3, ANGLE_EPS=1e-8, SCAN_TOLERANCE=0.05;
const LOWER={"mula-avahana":240,"purvashadha-puja":253+1/3,"uttarashadha-balidan":266+2/3};
const ms=v=>v==null||typeof v==="boolean"||(typeof v==="string"&&!v.trim())?NaN:new Date(v).getTime();

function dayRecord(d){
  const a=ms(d?.sunrise),b=ms(d?.sunset),n=ms(d?.nextSunrise);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d?.date??"")||
     !Number.isFinite(Date.parse(d.date+"T00:00:00Z"))||
     new Date(Date.parse(d.date+"T00:00:00Z")).toISOString().slice(0,10)!==d.date||
     ![a,b,n].every(Number.isFinite)||!(a<b&&b<n))return null;
  return {date:d.date,a,b,n};
}
function validRange(x,y,lower,upper){
  return Number.isFinite(x)&&Number.isFinite(y)&&x>=lower-SCAN_TOLERANCE&&
    y<=upper+SCAN_TOLERANCE&&y>=x-ANGLE_EPS;
}

// Candidate observational profile: Test the *whole* nakshatra at the final
// proportional daylight fifth on the sunrise day owning its onset. If not
// fully covered, inspect only the immediately following local sunrise day.
// Use its ongoing actual later angular pada, or wait for second-pada onset
// if the first pada is present at dawn. The selected pada's end must be
// physically found in daylight; otherwise fail closed, with no invented time.
export function selectObservedSaraswatiComparison({rite,span,days,moonAt}={}){
  if(!Object.hasOwn(LOWER,rite)||typeof moonAt!=="function"||!Array.isArray(days))return null;
  const lower=LOWER[rite],upper=lower+4*PADA,lo=ms(span?.start),hi=ms(span?.end);
  if(![lo,hi].every(Number.isFinite)||hi<=lo)return null;
  function moon(t){
    try{
      const x=moonAt(t);
      return typeof x==="number"&&Number.isFinite(x)?((x%360)+360)%360:NaN;
    }catch{return NaN;}
  }
  const onset=moon(lo),end=moon(hi);
  if(!validRange(onset,end,lower,upper)||
     Math.abs(onset-lower)>SCAN_TOLERANCE||Math.abs(end-upper)>SCAN_TOLERANCE)return null;
  const records=days.map(dayRecord).filter(Boolean);
  if(new Set(records.map(d=>d.date)).size!==records.length)return null;
  const owners=records.filter(d=>d.a<=lo&&lo<d.n);
  if(owners.length!==1)return null;
  const owner=owners[0],late=owner.a+4*(owner.b-owner.a)/5;
  const result=(d,branch,start,end,pada)=>start<end?{
    researchOnly:true,profile:"observed-whole-nakshatra-final-daylight-fifth",
    rite,date:d.date,branch,pada,window:{start:new Date(start),end:new Date(end)}
  }:null;
  if(lo<=late&&owner.b<=hi){
    const x=moon(late),m=moon((late+owner.b)/2),y=moon(owner.b);
    if(!validRange(x,m,lower,upper)||!validRange(m,y,lower,upper))return null;
    return result(owner,"full-final-daylight-fifth",late,owner.b,null);
  }
  // One Balidan witness supports a full-fifth comparison only; no
  // observational foundation for a following-day Balidan pada profile.
  if(rite==="uttarashadha-balidan")return null;
  const nextDate=new Date(Date.parse(owner.date+"T00:00:00Z")+DAY_MS).toISOString().slice(0,10);
  const next=records.filter(d=>d.date===nextDate&&d.a===owner.n);
  if(next.length!==1)return null;
  const d=next[0];
  // A fallback requires real sunrise coverage, not merely an arbitrary
  // daytime fragment nor a jump to a more distant date.
  if(!(lo<=d.a&&d.a<hi))return null;
  const last=Math.min(d.b,hi),x=moon(d.a),y=moon(last);
  if(last<=d.a||!validRange(x,y,lower,upper)||x<lower-ANGLE_EPS||x>=upper-ANGLE_EPS)
    return null;
  const dawnPada=Math.floor((x-lower+ANGLE_EPS)/PADA)+1;
  const pada=Math.max(2,dawnPada),padaStart=lower+(pada-1)*PADA,padaEnd=lower+pada*PADA;
  if(pada>4||y+ANGLE_EPS<padaEnd)return null; // Require the actual boundary.
  function crossing(target){
    if(x>=target-ANGLE_EPS)return d.a;
    if(y<target-ANGLE_EPS)return NaN;
    let a=d.a,b=last,va=x,vb=y;
    for(let i=0;i<60&&b-a>100;i++){
      const m=(a+b)/2,v=moon(m);
      if(!Number.isFinite(v)||v<va-ANGLE_EPS||v>vb+ANGLE_EPS)return NaN;
      if(v<target){a=m;va=v;}else{b=m;vb=v;}
    }
    return (a+b)/2;
  }
  const start=crossing(padaStart),stop=crossing(padaEnd);
  if(![start,stop].every(Number.isFinite)||!(d.a<=start&&start<stop&&stop<=last))return null;
  return result(d,"following-sunrise-angular-pada",start,stop,pada);
}
