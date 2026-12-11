// Pure helpers: dates and lunar longitudes supplied by the local Panchang.
const ms=x=>new Date(x).getTime();
const norm=x=>((x%360)+360)%360;
const window=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b>a?{start:new Date(a),end:new Date(b)}:null;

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
  const low=266+2/3,high=270;
  const angle=t=>norm(moonAt(t));
  const x=angle(a),y=angle(b);
  if(![x,y].every(Number.isFinite)||y<x||y-x>20||x>=high||y<=low)return null;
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
