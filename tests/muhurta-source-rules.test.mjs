import test from "node:test";
import assert from "node:assert/strict";
import {panchakaRahita,southernBana,panchakaWindows,lunarPanchaka,taraPosition,chandraHouse,travelShoola,tradeNakshatra} from "../muhurta-source-rules.mjs";
test("four-factor indexing and published Krishna Dwitiya example",()=>{
 const r=panchakaRahita({tithi:16,weekday:6,nakshatra:18,lagna:11});
 assert.equal(r.remainder,0);assert.equal(r.clear,true);
 const a=Array.from({length:9},(_,i)=>panchakaRahita({tithi:0,weekday:0,nakshatra:0,lagna:i+1}));
 assert.equal(a.filter(r=>r.clear).length,4);assert.equal(a.filter(r=>!r.clear).length,5);
 assert.notEqual(southernBana({elapsedTithiCount:0,lagna:1}).remainder,panchakaRahita({tithi:0,weekday:0,nakshatra:0,lagna:1}).remainder);
 assert.throws(()=>panchakaRahita({tithi:30,weekday:0,nakshatra:0,lagna:1}));
});
test("transition union; no false window on a gap",()=>{
 const row=(start,end,index)=>({start,end,index});
 const input={start:0,end:1000,weekday:0,tithis:[row(0,300,0),row(300,1000,1)],nakshatras:[row(0,500,26),row(500,1000,0)],lagnas:[row(0,700,12),row(700,1000,1)]};
 const a=panchakaWindows(input);assert.equal(a.status,"calculated");
 assert.deepEqual(a.rows.map(x=>[x.start,x.end]),[[0,300],[300,500],[500,700],[700,1000]]);
 for(const x of a.rows)assert.equal(x.remainder,(x.tithi+1+x.nakshatra+1+x.lagna+1)%9);
 assert.equal(panchakaWindows({...input,tithis:[row(0,299,0),row(300,1000,1)]}).status,"unavailable");
 assert.equal(panchakaWindows({...input,tithis:[row(0,301,0),row(300,1000,1)]}).status,"unavailable");
});
test("lunar Panchaka boundary distinct from remainder",()=>{
 assert.equal(lunarPanchaka(299.999),false);assert.equal(lunarPanchaka(300),true);assert.equal(lunarPanchaka(359.999),true);assert.equal(lunarPanchaka(360),false);
});
test("tara and chandra cyclic positions, no invented personal data",()=>{
 for(let j=0;j<27;j++)for(let i=0;i<27;i++){const t=taraPosition(j,(j+i)%27);assert.equal(t.count,i+1);assert.equal(t.tara,i%9+1);assert.equal(t.paryaya,Math.floor(i/9)+1)}
 assert.equal(chandraHouse(12,1).house,2);assert.equal(chandraHouse(12,1).baseStatus,"intermediate");
 assert.equal(chandraHouse(1,8).baseStatus,"unfavorable");assert.throws(()=>taraPosition(null,0));
});
test("raw travel flags survive favorable star",()=>{
 assert.deepEqual(travelShoola({weekday:1,nakshatra:0,direction:"E"}),{weekdayShoola:true,nakshatraShoola:false,allDirectionStar:true,source:"MC 11.10,38",verdict:"screening-only"});
 assert.equal(travelShoola({weekday:4,nakshatra:24,direction:"S"}).nakshatraShoola,true);
 assert.throws(()=>travelShoola({weekday:4,nakshatra:24,direction:"NE"}));
});
test("trade sets mutually exclusive, other stars not prescribed",()=>{
 const buy=[0,13,14,21,23,26],sell=[1,2,8,10,15,19,24];
 for(let n=0;n<27;n++){
  assert.equal(tradeNakshatra({nakshatra:n,activity:"buy"}).status,buy.includes(n)?"prescribed":sell.includes(n)?"prohibited":"not-specified");
  assert.equal(tradeNakshatra({nakshatra:n,activity:"sell"}).status,sell.includes(n)?"incomplete":buy.includes(n)?"prohibited":"not-specified");
 }
});

test("trade classification distinguishes middling stars without approving the fallback",()=>{
 const buy=[0,13,14,21,23,26],sell=[1,2,8,10,15,19,24];
 for(let n=0;n<27;n++){
  const purchase=tradeNakshatra({nakshatra:n,activity:"buy"});
  const sale=tradeNakshatra({nakshatra:n,activity:"sell"});
  assert.equal(purchase.classification,buy.includes(n)?"prescribed":sell.includes(n)?"prohibited":"middling");
  assert.equal(sale.classification,sell.includes(n)?"prescribed":buy.includes(n)?"prohibited":"middling");
  if(!buy.includes(n)&&!sell.includes(n)){
   assert.equal(purchase.status,"not-specified");
   assert.equal(purchase.fallbackPolicy,"not-established-for-purchase");
   assert.equal(sale.status,"not-specified");
   assert.equal(sale.fallbackPolicy,"only-if-prescribed-sale-window-unavailable");
  }
 }
});
