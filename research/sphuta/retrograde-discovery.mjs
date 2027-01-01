// Research-only independent bidirectional ingress discovery. Neither the
// station brackets nor ingress target angles are seeded by Swiss.
//
// Speed is the public core's one-hour central difference. Its sign locates
// stationary regions, then longitude itself locates the turning point.
// This is a gridded numerical audit, not a theorem excluding sub-grid motion.
import {normalizeDegrees,signedDegrees} from "../../core/sphuta-v1.mjs";
import {compareDiscovery} from "./discovery.mjs";

export const RETROGRADE_BODIES=Object.freeze(["Mercury","Venus","Mars","Jupiter","Saturn","Uranus","Neptune","Pluto"]);
const DAY=86400000;

function integerRoot(lo,hi,fn,afterSign){
  while(hi-lo>1000){
    const mid=Math.floor((lo+hi)/2);
    if(afterSign*fn(mid)>=0)hi=mid;
    else lo=mid;
  }
  return Math.round((lo+hi)/2);
}

// Find the extremum of locally unwrapped longitude around the speed root.
// Iterating to the integer-second interval avoids overstating accuracy of a
// very flat station; include sampled endpoints for conservative peak detection.
function extremum(lo,hi,angle,turn){
  const origin=angle(lo);
  const score=t=>-turn*signedDegrees(angle(t)-origin);
  let left=lo,right=hi;
  while(right-left>1000){
    const a=Math.floor(left+(right-left)/3);
    const b=Math.ceil(right-(right-left)/3);
    if(score(a)<score(b))left=a;
    else right=b;
  }
  return [lo,left,Math.round((left+right)/2),right,hi].reduce((best,t)=>score(t)>score(best)?t:best);
}

function ingressTargets(previous,current){
  const travel=signedDegrees(current-previous);
  if(Math.abs(travel)>=180)throw new RangeError("Ambiguous planetary travel");
  if(travel===0)return [];
  const direction=Math.sign(travel);
  // Exact sector boundaries are included at the right endpoint in either
  // direction, excluded at the left. Integer 30° edges avoid roundoff here.
  const finish=current+(direction>0&&current<previous?360:direction<0&&current>previous?-360:0);
  const targets=[];
  if(direction===1){
    for(let edge=(Math.floor(previous/30)+1)*30;edge<=finish;edge+=30)
      targets.push({target:normalizeDegrees(edge),direction});
  }else{
    for(let edge=(Math.ceil(previous/30)-1)*30;edge>=finish;edge-=30)
      targets.push({target:normalizeDegrees(edge),direction});
  }
  return targets;
}

export function discoverRetrograde(core,{kind,start,end,offset,step=DAY/4}){
  if(!RETROGRADE_BODIES.includes(kind)||![start,end,step].every(Number.isSafeInteger)||step<=0||step>DAY||end<=start||!Number.isFinite(offset))
    throw new RangeError("Invalid bidirectional discovery range");
  const angle=t=>normalizeDegrees(core.at(new Date(t),offset).angle(kind));
  const speed=t=>{
    const value=core.at(new Date(t),offset).position(kind,{speed:true}).siderealSpeedDegPerDay;
    if(!Number.isFinite(value))throw new RangeError("Nonfinite station speed for "+kind);
    return value;
  };
  const grid=[];
  let prevNonzero=null;
  const stations=[];
  // Sample one step outside each edge, so a turn arbitrarily close to the
  // start/end can still be bracketed. Do not report out-of-range stations.
  const sampleTimes=[start-step,start];
  for(let ms=start+step;ms<end;ms+=step)sampleTimes.push(ms);
  sampleTimes.push(end,end+step);
  for(const ms of sampleTimes){
    if(ms>=start&&ms<=end)grid.push(ms);
    const s=speed(ms),sign=Math.sign(s);
    if(sign===0)continue;
    if(prevNonzero&&prevNonzero.sign!==sign){
      const before=prevNonzero.ms;
      const root=integerRoot(before,ms,speed,sign);
      // Central-difference derivative and true angle extremum need not be
      // at precisely the same instant. Search a local bracket around root.
      // A stationary tangent on a sector edge is not a sign crossing.
      const margin=Math.min(step,Math.max(3600000,Math.floor(step/2)));
      const peak=extremum(root-margin,root+margin,angle,sign);
      if(peak>start&&peak<=end){
        stations.push({kind,direction:sign,ms:root,turningMs:peak,longitude:angle(peak)});
        grid.push(peak);
      }
    }
    prevNonzero={ms,sign};
  }
  const turns=new Set(stations.map(s=>s.turningMs));
  const times=[...new Set(grid)].sort((a,b)=>a-b);
  const events=[];
  let previous=angle(times[0]);
  for(let i=1;i<times.length;i++){
    const lo=times[i-1],hi=times[i],current=angle(hi);
    for(const edge of ingressTargets(previous,current)){
      // An extremum precisely touching an edge has no traversal into the
      // other sector. Its return leg excludes it at the left endpoint too.
      if(current===edge.target){
        if(turns.has(hi))continue;
        // A coarse sample can itself be an exact stationary point, even
        // when the extremum refinement settles at an adjacent millisecond.
        if(speed(hi)===0){
          let next=current;
          for(let j=i+1;j<times.length&&next===current;j++)next=angle(times[j]);
          if(next===current)next=angle(end+step);
          if(Math.sign(signedDegrees(next-current))===-edge.direction)continue;
        }
      }
      const ms=core.crossing({kind,...edge,lo,hi,offset});
      if(!Number.isFinite(ms)||ms<lo||ms>hi)
        throw new RangeError("Independently discovered planetary ingress did not resolve: "+kind+" at "+lo);
      events.push({kind,...edge,ms});
    }
    previous=current;
  }
  return {stations,events};
}

export function auditRetrogradeDiscovery(core,range,reference,referenceCrossings,referenceStations){
  return Object.fromEntries(RETROGRADE_BODIES.map(kind=>{
    const {stations,events}=discoverRetrograde(core,{...range,kind});
    const expected=referenceStations.filter(e=>e.kind===kind);
    if(stations.length!==expected.length)throw new Error(kind+": station counts differ: "+stations.length+" vs "+expected.length);
    let maxStationDifferenceSeconds=0,maxRootToTurningSeconds=0;
    for(let i=0;i<stations.length;i++){
      if(stations[i].direction!==expected[i].direction)throw new Error(kind+": station direction differs at "+i);
      const delta=Math.abs(stations[i].ms-expected[i].ms)/1000;
      if(!Number.isFinite(delta)||delta>86400)throw new Error(kind+": station pairing exceeds one day at "+i);
      maxStationDifferenceSeconds=Math.max(maxStationDifferenceSeconds,delta);
      maxRootToTurningSeconds=Math.max(maxRootToTurningSeconds,Math.abs(stations[i].ms-stations[i].turningMs)/1000);
    }
    const ingress=compareDiscovery(events,reference,referenceCrossings,kind);
    return [kind,{...ingress,direct:events.filter(e=>e.direction===1).length,retrograde:events.filter(e=>e.direction===-1).length,stations:stations.length,maxStationDifferenceSeconds,maxRootToTurningSeconds}];
  }));
}
