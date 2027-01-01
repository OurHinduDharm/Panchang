import test from "node:test";
import assert from "node:assert/strict";
import {createSky} from "../muhurta-engine/astronomy.mjs";
import {shadvarga} from "../muhurta-engine/strength.mjs";
import {analyzeKartari} from "../muhurta-engine/kundli/kartari-yogas.mjs";
import {options} from "./muhurta-engine-helpers.mjs";
const ms=Date.UTC(2026,11,14,6,30);
test("geocentric planets, two distinct house systems and local lagna",()=>{
  const a=createSky(options).snapshot(ms,{speed:true});
  const b=createSky({...options,observer:{latitude:19.076,longitude:72.8777}}).snapshot(ms);
  assert.equal(a.positions.length,9);
  assert.equal(a.lagna.rashi,11);
  assert.notEqual(a.lagna.longitude,b.lagna.longitude);
  assert.deepEqual(a.limbs,b.limbs);
  assert.equal(a.limbs.karanaName,"बालव");
  assert.equal(a.grahas.mercury.nature,"malefic");
  for(const [i,p] of a.positions.entries()){
    assert.equal(p.longitude,b.positions[i].longitude);
    assert.equal(p.shadvarga.D9,p.navamshaRashi);
    assert.equal(p.shadvarga.D1,p.rashi);
    assert.equal(p.house,(p.rashi-a.lagna.rashi+12)%12+1);
    assert.ok(p.sripati.house>=1&&p.sripati.house<=12);
    assert.ok(Number.isFinite(p.speed));
  }
  assert.equal(a.bala.total,null);
  assert.equal(a.bala.components.length,7);
  for(const row of a.bala.components)for(const [k,v] of Object.entries(row))
    if(k!=="id")assert.ok(Number.isFinite(v),k);
});
test("node convention required and antipodes preserved",()=>{
  const nodes=[];
  for(const nodeModel of ["Mean","True"]){
    const p=createSky({...options,nodeModel}).snapshot(ms).positions;
    assert.ok(Math.abs(Math.abs(p[7].longitude-p[8].longitude)-180)<1e-10);
    nodes.push(p[7].longitude);
  }
  assert.notEqual(...nodes);
  assert.throws(()=>createSky({...options,nodeModel:null}));
  assert.throws(()=>createSky({...options,timeAt:null}));
  assert.throws(()=>createSky({...options,observer:{latitude:NaN,longitude:80}}));
  assert.throws(()=>createSky(options).snapshot(NaN));
});
test("BPHS D2, D9 and unequal D30 boundaries",()=>{
  assert.deepEqual(shadvarga(0),{D1:1,D2:5,D3:1,D9:1,D12:1,D30:1});
  assert.equal(shadvarga(5).D30,11);
  assert.equal(shadvarga(15).D2,4);
  assert.equal(shadvarga(42).D30,12);
  for(let i=0;i<108;i++)assert.equal(shadvarga(i*360/108).D9,i%12+1);
  assert.throws(()=>shadvarga(360));
});
test("waning Moon changes associated Mercury, isolated Mercury and exact phase",()=>{
  function classify(moon,mercury){
    const graha=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","MeanRahu","MeanKetu"].map((id,i)=>{
      const longitude=[0,moon,70,mercury,140,170,190,90,270][i];
      return {id,longitude,rashi:Math.floor(longitude/30)+1};
    });
    return analyzeKartari({graha,nodeModel:"Mean",lagna:{rashi:2}}).classification;
  }
  assert.equal(classify(32,34).Mercury,"benefic");
  assert.equal(classify(241,242).Mercury,"malefic");
  assert.equal(classify(241,35).Mercury,"benefic");
  assert.equal(classify(32,92).Mercury,"malefic");
  assert.equal(classify(0,35).Moon,"uncertain");
  assert.equal(classify(180,35).Moon,"uncertain");
});
test("JPL precision mode rejects missing or unverified binary data",async()=>{
  const {loadDE440s}=await import("../muhurta-engine/de440s.mjs");
  await assert.rejects(loadDE440s(new Uint8Array(100)),/original/);
  await assert.rejects(loadDE440s(new Uint8Array(32726016)),/checksum/);
});
