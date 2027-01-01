import test from "node:test";
import assert from "node:assert/strict";
import {discoverForwardCrossings,compareDiscovery} from "../research/sphuta/discovery.mjs";

// Synthetic monotonic circle with exactly representable edges. This is a
// regression of discovery and matching, not a physical ephemeris test.
function linear(origin=350,speed=1){
  const angle=ms=>((origin+speed*ms)%360+360)%360;
  return {
    at(date,offset){assert.equal(offset,69.184);return {angle:()=>angle(+date)};},
    crossing({target,lo,hi,direction,offset}){
      assert.equal(direction,1);assert.equal(offset,69.184);
      const distance=((target-angle(lo))%360+360)%360;
      const ms=lo+distance/speed;
      return ms<=hi?ms:null;
    }
  };
}
const base={kind:"Tithi",start:0,end:40,offset:69.184,step:10};
test("forward discovery handles wrap, exact sample boundaries and final partial step",()=>{
  const roots=discoverForwardCrossings(linear(),base);
  assert.deepEqual(roots.map(x=>[x.target,x.ms]),[[0,10],[12,22],[24,34]]);
  assert.deepEqual(discoverForwardCrossings(linear(0),{...base,end:12,step:4}).map(x=>[x.target,x.ms]),[[12,12]]);
  assert.deepEqual(discoverForwardCrossings(linear(0),{...base,end:25,step:25}).map(x=>[x.target,x.ms]),[[12,12],[24,24]]);
  assert.deepEqual(discoverForwardCrossings(linear(0),{...base,end:13,step:10}).map(x=>[x.target,x.ms]),[[12,12]]);
});
test("forward discovery rejects reverse/zero travel and unresolved roots",()=>{
  assert.throws(()=>discoverForwardCrossings(linear(0,-1),base),/forward travel/);
  assert.throws(()=>discoverForwardCrossings(linear(0,0),base),/forward travel/);
  assert.throws(()=>discoverForwardCrossings({...linear(),crossing:()=>null},base),/did not resolve/);
  assert.throws(()=>discoverForwardCrossings(linear(),{...base,step:0}),/range/);
});
test("comparison detects extra/lost events, wrong target and late root, even when counts agree",()=>{
  const roots=discoverForwardCrossings(linear(),base);
  assert.deepEqual(compareDiscovery(roots,roots,roots.map(x=>x.ms),"Tithi"),
    {independentlyDiscovered:3,referenceLed:3,maxDifferenceMs:0});
  assert.throws(()=>compareDiscovery(roots.slice(1),roots,roots.map(x=>x.ms),"Tithi"),/independent 2/);
  assert.throws(()=>compareDiscovery([...roots,roots[2]],roots,roots.map(x=>x.ms),"Tithi"),/independent 4/);
  assert.throws(()=>compareDiscovery(roots,[{...roots[0],target:12},...roots.slice(1)],roots.map(x=>x.ms),"Tithi"),/target/);
  assert.throws(()=>compareDiscovery(roots,roots,[51,22,34],"Tithi"),/root mismatch/);
  assert.throws(()=>compareDiscovery(roots,roots,[null,22,34],"Tithi"),/unresolved/);
});
