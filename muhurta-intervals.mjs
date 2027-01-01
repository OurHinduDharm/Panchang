// Shared numerical transition provider for agriculture and general muhurta.
// Independent ephemeris verification pending; no public display yet.
import {lagnaIntervals,createMuhurtaLagnaAt} from "./hal-pravahan.mjs";
const mod=(v,n)=>(v%n+n)%n;
const DAY=86400000;
const angle=v=>{if(!Number.isFinite(v))throw new RangeError("nonfinite longitude");return mod(v,360)};
/** Positive, monotone angular motion at the indicated sampling scale.
 * Not suitable for retrograde bodies, nodes or arbitrary oscillatory inputs.
 * Half-open integer-ms intervals. Reject skipped/reversed indices.
 */
export function forwardAngleIntervals({start,end,divisions,angleAt,stepMs=900000}){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>30*3600000||![12,27,30,60,108].includes(divisions)||!Number.isSafeInteger(stepMs)||stepMs<1000||stepMs>900000||typeof angleAt!=="function")throw new RangeError("invalid transition request");
 const read=t=>Math.min(divisions-1,Math.floor(angle(angleAt(t))*divisions/360));
 const rows=[];let from=start,left=start,index=read(start);
 while(left<end-1){
  const right=Math.min(end-1,left+stepMs),next=read(right);
  if(next!==index){
   if(next!==(index+1)%divisions)throw new RangeError("skipped or reversed angular index");
   let lo=left,hi=right;
   while(hi-lo>1){const mid=Math.floor((lo+hi)/2),v=read(mid);if(v===index)lo=mid;else if(v===next)hi=mid;else throw new RangeError("unbracketed transition")}
   rows.push({start:from,end:hi,index});from=hi;index=next;
  }
  left=right;
 }
 rows.push({start:from,end,index});return rows;
}
export function createMuhurtaIntervalProvider({astronomy,ayanamsa,latitude,longitude}){
 if(typeof astronomy?.EclipticGeoMoon!=="function"||typeof astronomy?.SunPosition!=="function"||typeof ayanamsa!=="function")throw new TypeError("explicit providers required");
 const lagnaAt=createMuhurtaLagnaAt({astronomy,ayanamsa,latitude,longitude});
 return ({start,end,fields=null})=>{
  const cache=new Map();
  const at=t=>{
   if(cache.has(t))return cache.get(t);
   const d=new Date(t),moon=angle(astronomy.EclipticGeoMoon(d).lon),sun=angle(astronomy.SunPosition(d).elon),a=ayanamsa(d);
   if(!Number.isFinite(a))throw new RangeError("invalid ayanamsa");
   const x={phase:angle(moon-sun),moon:angle(moon-a),sun:angle(sun-a),yoga:angle(moon+sun-2*a)};
   cache.set(t,x);return x;
  };
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>30*3600000)throw new RangeError("invalid day");
  const specs={tithis:["phase",30],nakshatras:["moon",27],padas:["moon",108],yogas:["yoga",27],karanaHalves:["phase",60],moonSigns:["moon",12],sunSigns:["sun",12],sunNakshatras:["sun",27]};
  const allowed=[...Object.keys(specs),"lagnas"],requested=fields===null?allowed:fields;
  if(!Array.isArray(requested)||!requested.length||requested.some(k=>!allowed.includes(k)))throw new RangeError("invalid interval fields");
  const result={status:"calculated-model-preview",start,end};
  for(const key of new Set(requested)){
   if(key!=="lagnas"){
    const [kind,divisions]=specs[key];
    result[key]=forwardAngleIntervals({start,end,divisions,angleAt:t=>at(t)[kind]});
    continue;
   }
   // The next sunrise may fall marginally beyond 24h.
   const boundary=Math.min(end,start+DAY),lagnas=lagnaIntervals({start,end:boundary,lagnaAt});
   if(boundary<end){
    const tail=lagnaIntervals({start:boundary,end,lagnaAt});
    if(lagnas.at(-1).index===tail[0].index)lagnas.at(-1).end=tail.shift().end;
    lagnas.push(...tail);
   }
   result.lagnas=lagnas;
  }
  return result;
 };
}
