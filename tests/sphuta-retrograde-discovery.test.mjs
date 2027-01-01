import test from "node:test";
import assert from "node:assert/strict";
import {discoverRetrograde,auditRetrogradeDiscovery} from "../research/sphuta/retrograde-discovery.mjs";
import {normalizeDegrees,signedDegrees} from "../core/sphuta-v1.mjs";

const HOUR=3600000,offset=69.184;
function synthetic(angle,speed){
  return {
    at(date,tt){assert.equal(tt,offset);return {angle:()=>normalizeDegrees(angle(+date/HOUR)),position:()=>({siderealSpeedDegPerDay:speed(+date/HOUR)*24})};},
    crossing({target,lo,hi,direction,offset:tt}){
      assert.equal(tt,offset);
      const value=ms=>direction*signedDegrees(angle(ms/HOUR)-target);
      assert.ok(value(lo)<=0&&value(hi)>=0);
      while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(value(mid)>=0)hi=mid;else lo=mid;}
      return value(lo)===0?lo:hi;
    }
  };
}
function discover(model,options={}){
  return discoverRetrograde(model,{kind:"Mercury",start:0,end:12*HOUR,offset,step:6*HOUR,...options});
}
test("reverse and direct sector discovery include right edges and handle wrap without duplicating left edges",()=>{
  const direct=discover(synthetic(t=>330+5*t,()=>5));
  const retro=discover(synthetic(t=>30-5*t,()=>-5));
  assert.deepEqual(direct.events.map(e=>[e.target,e.direction,e.ms/HOUR]),[[0,1,6],[30,1,12]]);
  assert.deepEqual(retro.events.map(e=>[e.target,e.direction,e.ms/HOUR]),[[0,-1,6],[330,-1,12]]);
  assert.equal(direct.stations.length,0);assert.equal(retro.stations.length,0);
});
test("split a station to discover both crossings when ordinary grid endpoints miss the sector",()=>{
  // The whole six-hour sample has identical endpoints at 29°; only the
  // independently located maximum proves that this edge was traversed twice.
  const model=synthetic(t=>30.25-(t-3)**2/7.2,t=>-2*(t-3)/7.2);
  const result=discover(model,{end:6*HOUR});
  assert.equal(result.stations.length,1);
  assert.equal(result.stations[0].direction,-1);
  assert.ok(Math.abs(result.stations[0].turningMs-3*HOUR)<1000);
  assert.deepEqual(result.events.map(e=>[e.target,e.direction]),[[30,1],[30,-1]]);
  assert.ok(result.events[0].ms<3*HOUR&&result.events[1].ms>3*HOUR);
});
test("station on an exact coarse sample and tangent to edge are not duplicate crossings",()=>{
  const model=synthetic(t=>30-(t-6)**2/9,t=>-2*(t-6)/9);
  const result=discover(model);
  assert.equal(result.stations.length,1);
  assert.equal(result.events.length,0);
});
test("malformed station data and unresolvable ingress fail closed",()=>{
  assert.throws(()=>discover(synthetic(t=>t,()=>NaN)),/Nonfinite/);
  assert.throws(()=>discover({...synthetic(t=>t*5+29,()=>5),crossing:()=>null}),/did not resolve/);
  assert.throws(()=>discover(synthetic(t=>t,()=>1),{step:0}),/range/);
});
test("audit fails on missing station, incorrect station direction, or unmatched ingress root",()=>{
  const model=synthetic(t=>30.25-(t-3)**2/7.2,t=>-2*(t-3)/7.2);
  const range={start:0,end:6*HOUR,offset,step:6*HOUR};
  const kinds=["Mercury","Venus","Mars","Jupiter","Saturn","Uranus","Neptune","Pluto"];
  const discoveries=kinds.map(kind=>discoverRetrograde(model,{...range,kind}));
  const stations=discoveries.flatMap(r=>r.stations),events=discoveries.flatMap(r=>r.events),roots=events.map(e=>e.ms);
  const pass=auditRetrogradeDiscovery(model,range,events,roots,stations);
  assert.equal(pass.Mercury.retrograde,1);
  assert.equal(pass.Mercury.direct,1);
  assert.throws(()=>auditRetrogradeDiscovery(model,range,events,roots,stations.slice(1)),/counts differ/);
  assert.throws(()=>auditRetrogradeDiscovery(model,range,events,roots,[{...stations[0],direction:1},...stations.slice(1)]),/direction differs/);
  assert.throws(()=>auditRetrogradeDiscovery(model,range,events,[roots[0]+50,...roots.slice(1)],stations),/root mismatch/);
});
test("a boundary at the end is a crossing when the station is shortly outside the interval",()=>{
  // The endpoint is exactly 30°, and the following six-hour sample is
  // below 30° due to a later reversal. The in-range endpoint still counts.
  const model=synthetic(t=>31-(t-7)**2,t=>-2*(t-7));
  const result=discover(model,{end:6*HOUR,start:5*HOUR});
  assert.deepEqual(result.events.map(e=>[e.target,e.direction,e.ms/HOUR]),[[30,1,6]]);
  assert.equal(result.stations.length,0);
});
