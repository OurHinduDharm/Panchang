import test from "node:test";
import assert from "node:assert/strict";
import {homaGrahamukha,homaGrahamukhaIntervals,kamyaHomaMuhurta,durationLabel} from "../shubh-homa-core.mjs";
test("all 729 pairs: solar inclusive and 27-star wrap",()=>{
 const names=["surya","budha","shukra","shani","chandra","mangala","guru","rahu","ketu"];
 for(let s=0;s<27;s++)for(let d=0;d<27;d++){
  const x=homaGrahamukha(s,(s+d)%27);
  assert.equal(x.count,d+1);assert.equal(x.planet,names[Math.floor(d/3)]);assert.equal(x.status,[1,2,4,6].includes(Math.floor(d/3))?"anukula":"pratikula");
 }
});
test("both solar and lunar transitions partition and no guessed gaps",()=>{
 const start=0,end=900000;
 const sunNakshatras=[{start,end:300000,index:26},{start:300000,end,index:0}];
 const nakshatras=[{start,end:600000,index:2},{start:600000,end,index:3}];
 const p=homaGrahamukhaIntervals({start,end,sunNakshatras,nakshatras});
 assert.equal(p.status,"calculated");assert.deepEqual(p.rows.map(r=>[r.start,r.end,r.planet]),[[0,300000,"budha"],[300000,600000,"surya"],[600000,900000,"budha"]]);
 assert.equal(homaGrahamukhaIntervals({start,end,sunNakshatras,nakshatras:[{...nakshatras[0],end:599999},nakshatras[1]]}).status,"unavailable");
});
test("short durations retained and clearly labelled",()=>{
 assert.equal(durationLabel(1000),"1 मिनट से कम");assert.equal(durationLabel(60000),"1 मिनट");assert.equal(durationLabel(3600000),"1 घंटे");assert.equal(durationLabel(3660000),"1 घंटे 1 मिनट");
});

test("joint decision: every weekday and sunrise tithi, all nine faces",()=>{
 const start=0,end=900000;
 for(let t=0;t<30;t++)for(let w=0;w<7;w++)for(let n=0;n<27;n++){
  const r=kamyaHomaMuhurta({start,end,sunNakshatras:[{start,end,index:0}],nakshatras:[{start,end,index:n}],sunriseTithi:t,weekday:w});
  const eligible=[0,3].includes((t+w+3)%4)&&[1,2,4,6].includes(Math.floor(n/3));
  assert.equal(r.rows[0].eligible,eligible);assert.equal(r.windows.length,eligible?1:0);
 }
 assert.equal(kamyaHomaMuhurta({start,end,sunriseTithi:null,weekday:1}).status,"unavailable");
});
