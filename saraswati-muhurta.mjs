// Pure helpers: dates and lunar longitudes supplied by the local Panchang.
const ms=x=>new Date(x).getTime();
const norm=x=>((x%360)+360)%360;
const window=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b>a?{start:new Date(a),end:new Date(b)}:null;

// Dharmasindhu, Ashvina/Saraswati-pujana: the first pada must span
// all three muhurta (six ghati) before sunset, not merely overlap them.
export function mulaFirstPadaAvahanaWindow(span,sunrise,sunset,moonAt){
  const rise=ms(sunrise),b=ms(sunset),a=b-144*60000;
  const lo=ms(span?.start),hi=ms(span?.end);
  if(![rise,a,b,lo,hi].every(Number.isFinite)||a<rise||lo>a||hi<b||typeof moonAt!=="function")return null;
  const x=norm(moonAt(a)),y=norm(moonAt(b));
  if(![x,y].every(Number.isFinite)||x<240||y<x||y>243+1/3)return null;
  return window(a,b);
}

// Find exact intersection with the second angular quarter of Mula.
// No assumption of uniform lunar angular velocity, no device-local clock.
export function mulaSecondPadaWindow(span,sunrise,sunset,moonAt){
  const a=Math.max(ms(span?.start),ms(sunrise)),b=Math.min(ms(span?.end),ms(sunset));
  if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||typeof moonAt!=="function")return null;
  const low=243+1/3,high=246+2/3;
  const angle=t=>norm(moonAt(t));
  const x=angle(a),y=angle(b);
  if(![x,y].every(Number.isFinite)||y<x||y-x>20||x>=high||y<=low)return null;
  const crossing=(target)=>{
    let l=a,r=b;
    for(let i=0;i<50&&r-l>500;i++){
      const m=(l+r)/2,v=angle(m);
      if(!Number.isFinite(v)||v<x-1e-7||v>y+1e-7)return NaN;
      if(v<target)l=m;else r=m;
    }
    return (l+r)/2;
  };
  return window(x>=low?a:crossing(low),y<=high?b:crossing(high));
}

// Nirnayasindhu cites the first pada of Shravana for visarjana.
// Resolve its actual angular interval; do not substitute the whole nakshatra.
export function shravanaFirstPadaWindow(span,moonAt){
  const a=ms(span?.start),b=ms(span?.end);
  if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||typeof moonAt!=="function")return null;
  const low=21*360/27,high=low+360/108;
  const angle=t=>norm(moonAt(t));
  const x=angle(a),y=angle(b);
  if(![x,y].every(Number.isFinite)||y<x||y-x>20||x>=high||y<high)return null;
  const crossing=target=>{
    let l=a,r=b;
    for(let i=0;i<50&&r-l>500;i++){
      const m=(l+r)/2,v=angle(m);
      if(!Number.isFinite(v)||v<x-1e-7||v>y+1e-7)return NaN;
      if(v<target)l=m;else r=m;
    }
    return (l+r)/2;
  };
  return window(x>=low?a:crossing(low),y<=high?b:crossing(high));
}

// Observational profile for principal puja. The 2026/2027 Delhi and
// 2035 Pithoragarh witnesses support distinct branches; not a universal
// scriptural precedence claim. Angles use actual geocentric longitude.
export function principalSaraswatiWindow(span,sunrise,sunset,moonAt){
  const a=ms(sunrise),b=ms(sunset),s=ms(span?.start),e=ms(span?.end);
  if(![a,b,s,e].every(Number.isFinite)||b<=a||e<=s)return null;
  if(s<=a&&e>a){
    if(typeof moonAt!=="function")return null;
    const x=norm(moonAt(a)),limit=256+2/3;
    if(!Number.isFinite(x)||x<253+1/3-0.01||x>=266+2/3)return null;
    if(x>=limit)return window(a,Math.min(e,a+(b-a)/2));
    const hi=Math.min(e,b),y=norm(moonAt(hi));
    if(!Number.isFinite(y)||y<limit||y<x||y-x>20)return null;
    let l=a,r=hi;
    for(let i=0;i<50&&r-l>500;i++){
      const m=(l+r)/2,v=norm(moonAt(m));
      if(!Number.isFinite(v)||v<x-1e-7||v>y+1e-7)return null;
      if(v<limit)l=m;else r=m;
    }
    return window((l+r)/2,hi);
  }
  return window(Math.max(s,a+4*(b-a)/5),Math.min(e,b));
}


// Apply the same local sunrise-ownership policy to Ashvina Shukla Navami
// and Dashami in both the annual selector and the live monthly widget.
export function selectSaraswatiTithiDate(span,days){
  const start=ms(span?.start??span?.startTime),end=ms(span?.end??span?.endTime);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!Array.isArray(days))return null;
  const valid=days.filter(d=>{
    const sunrise=ms(d?.sunrise),sunset=ms(d?.sunset),nextSunrise=ms(d?.nextSunrise);
    return /^\d{4}-\d{2}-\d{2}$/.test(String(d?.date??""))&&
      Number.isFinite(sunrise)&&Number.isFinite(sunset)&&Number.isFinite(nextSunrise)&&
      sunrise<sunset&&sunset<nextSunrise;
  });
  const rises=valid.filter(d=>start<=ms(d.sunrise)&&ms(d.sunrise)<end);
  if(rises.length===1)return rises[0].date;
  if(rises.length===2){
    const complete=rises.filter(d=>ms(d.nextSunrise)<=end);
    if(complete.length===1)return complete[0].date;
    return null;
  }
  if(rises.length!==0)return null;
  const enclosed=valid.filter(d=>ms(d.sunrise)<start&&end<ms(d.nextSunrise));
  if(enclosed.length!==1)return null;
  const d=enclosed[0],rise=ms(d.sunrise),set=ms(d.sunset);
  if(start+60000<rise+(set-rise)*2/5&&end>rise+(set-rise)*3/5+60000)return d.date;
  return null;
}

export function selectSaraswatiSouthDates(navami,dashami,days){
  const southDate=selectSaraswatiTithiDate(navami,days);
  const dashamiDate=selectSaraswatiTithiDate(dashami,days);
  if(!southDate||!dashamiDate)return {southDate,vidyarambhamDate:null,vidyarambhamEvidence:null};
  const dayMs=86400000;
  const dateMs=value=>Date.parse(String(value)+"T00:00:00.000Z");
  const gap=dateMs(dashamiDate)-dateMs(southDate);
  if(gap===dayMs)return {southDate,vidyarambhamDate:dashamiDate,vidyarambhamEvidence:"vidyarambham-next-local-dashami"};
  if(gap!==2*dayMs)return {southDate,vidyarambhamDate:null,vidyarambhamEvidence:null};
  const middle=days.find(d=>dateMs(d?.date)===dateMs(southDate)+dayMs);
  const target=days.find(d=>d?.date===dashamiDate);
  const navamiStart=ms(navami?.start??navami?.startTime),navamiEnd=ms(navami?.end??navami?.endTime);
  const dashamiStart=ms(dashami?.start??dashami?.startTime),dashamiEnd=ms(dashami?.end??dashami?.endTime);
  if(!middle||!target||![navamiStart,navamiEnd,dashamiStart,dashamiEnd].every(Number.isFinite))return {southDate,vidyarambhamDate:null,vidyarambhamEvidence:null};
  const navamiRises=days.filter(d=>navamiStart<=ms(d.sunrise)&&ms(d.sunrise)<navamiEnd);
  const dashamiRises=days.filter(d=>dashamiStart<=ms(d.sunrise)&&ms(d.sunrise)<dashamiEnd);
  if(navamiRises.length!==2||navamiRises[0].date!==southDate||
     navamiRises[1].date!==middle.date||ms(middle.nextSunrise)!==ms(target.sunrise)||
     dashamiRises.length!==1||dashamiRises[0].date!==dashamiDate)
    return {southDate,vidyarambhamDate:null,vidyarambhamEvidence:null};
  const morningOverlap=d=>{
    const rise=ms(d.sunrise),set=ms(d.sunset);
    return Math.max(0,Math.min(dashamiEnd,rise+(set-rise)/5)-Math.max(dashamiStart,rise));
  };
  const earlier=morningOverlap(middle),later=morningOverlap(target);
  if(earlier>later+60000)return {southDate,vidyarambhamDate:middle.date,vidyarambhamEvidence:"vidyarambham-repeated-navami-longer-morning"};
  if(later>60000)return {southDate,vidyarambhamDate:dashamiDate,vidyarambhamEvidence:"vidyarambham-repeated-navami-unique-dashami"};
  return {southDate,vidyarambhamDate:null,vidyarambhamEvidence:null};
}
