// Research-only reverse discovery. Does not change the public event engine.
// The selected seven angles are expected to advance monotonically in the
// audited modern interval; the scanner rejects non-positive or ambiguous
// sample travel rather than silently assuming a direction.
import {normalizeDegrees,signedDegrees} from "../../core/sphuta-v1.mjs";

export const FORWARD_DIVISIONS = Object.freeze({
  Sun:12,Moon:12,Nakshatra:27,Pada:108,Yoga:27,Tithi:30,Karana:60
});

function sector(angle,divisions){
  const k=Math.floor(angle*divisions/360);
  if(angle>=(k+1)*360/divisions)return k+1;
  if(angle<k*360/divisions)return k-1;
  return k;
}

// Independently discover boundaries on (start,end] using only the model
// under test, no Swiss seed dates or reference target angles. The caller
// supplies fixed TT−UTC and a step short enough for monotonic motion.
// As in the reference scan, each sample interval may cross multiple edges.
export function discoverForwardCrossings(core,{kind,start,end,offset,step=21600000}){
  if(!Object.hasOwn(FORWARD_DIVISIONS,kind)||
      ![start,end,step].every(Number.isSafeInteger)||step<=0||end<=start||
      !Number.isFinite(offset))throw new RangeError("Invalid forward-discovery range");
  const n=FORWARD_DIVISIONS[kind];
  const sample=ms=>normalizeDegrees(core.at(new Date(ms),offset).angle(kind));
  const result=[];
  let lo=start,previous=sample(lo);
  while(lo<end){
    const hi=Math.min(end,lo+step),current=sample(hi);
    const travel=signedDegrees(current-previous);
    if(!(travel>0))throw new RangeError("Non-positive or ambiguous forward travel for "+kind+" at "+lo);
    // Advance through exact sector edges in unwrapped space. Computing the
    // terminal index from the sampled current angle avoids losing a boundary
    // when previous + travel rounds slightly below the actual endpoint.
    const startSector=sector(previous,n),endSector=sector(current,n)+(current<previous?n:0);
    for(let k=startSector+1;k<=endSector;k++){
      const target=(k%n)*360/n;
      const ms=core.crossing({kind,target,lo,hi,offset,direction:1});
      if(!Number.isFinite(ms)||ms<lo||ms>hi)
        throw new RangeError("Independently discovered crossing did not resolve: "+kind+" at "+lo);
      result.push({kind,target,direction:1,ms});
    }
    lo=hi;
    previous=current;
  }
  return result;
}

// Compare in traversal order, not nearest-neighbour alone: a lost or extra
// event, incorrect target, direction or root bracket must fail explicitly.
// A 40 ms pairing tolerance checks numerical repeatability of two 16 ms
// bisections; it is NOT an astronomical error tolerance.
export function compareDiscovery(independent,reference,referenceCrossings,kind){
  const expected=[];
  reference.forEach((event,i)=>{
    if(event.kind===kind)expected.push({...event,ms:referenceCrossings[i]});
  });
  if(independent.length!==expected.length)
    throw new Error(kind+": independent "+independent.length+", reference-led "+expected.length);
  let maxDifferenceMs=0;
  for(let i=0;i<expected.length;i++){
    const a=independent[i],b=expected[i];
    if(a.kind!==kind||a.direction!==b.direction||
        Math.abs(signedDegrees(a.target-b.target))>1e-10||
        !Number.isFinite(a.ms)||!Number.isFinite(b.ms))
      throw new Error(kind+": target/order/unresolved mismatch at "+i);
    const difference=Math.abs(a.ms-b.ms);
    if(difference>40)throw new Error(kind+": independent root mismatch "+difference+" ms at "+i);
    maxDifferenceMs=Math.max(maxDifferenceMs,difference);
  }
  return {independentlyDiscovered:independent.length,referenceLed:expected.length,maxDifferenceMs};
}

export function auditForwardDiscovery(core,range,reference,referenceCrossings){
  return Object.fromEntries(Object.keys(FORWARD_DIVISIONS).map(kind=>[
    kind,compareDiscovery(discoverForwardCrossings(core,{...range,kind}),reference,referenceCrossings,kind)
  ]));
}
