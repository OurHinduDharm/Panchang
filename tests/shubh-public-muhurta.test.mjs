import test from "node:test";
import assert from "node:assert/strict";
import {publicPurchaseDay,publicHomaDay,searchPublicMuhurta,publicMuhurtaDay} from "../shubh-public-muhurta.mjs";
const date="2027-06-21",start=Date.parse(date+"T06:00:00+05:30"),end=start+86400000,mid=start+3600000,sunset=start+12*3600000;
const matched={status:"matched",failed:[],missing:[],pending:[]};
const unspecified={status:"unresolved",failed:[],missing:["buy-star-not-specified"],pending:[]};
const day={activity:"buy",start,end,sunrise:start,sunset,nextSunrise:end,weekday:1,rows:[{start,end:mid,tithi:3,decision:matched},{start:mid,end,tithi:3,decision:unspecified}],parts:{Sun:[{start,end,index:0}],Moon:[{start,end,index:12}]}};
test("buy distinguishes no prescription from missing facts",()=>{
 assert.deepEqual(publicPurchaseDay(day).windows,[{start,end:mid}]);
 for(const decision of [{...matched,pending:["ritual-unknown"]},{...matched,missing:["birth"]},{...unspecified,missing:["ephemeris"]}]){
  assert.equal(publicPurchaseDay({...day,rows:[{...day.rows[0],decision},day.rows[1]]}).status,"unavailable");
 }
 assert.equal(publicPurchaseDay({...day,rows:[{...day.rows[0],end:mid-1},day.rows[1]]}).status,"unavailable");
 assert.throws(()=>publicMuhurtaDay({day:()=>day},date,"vivaha"));
});
test("homa uses same engine solar and lunar quarter partitions",()=>{
 const r=publicHomaDay(day);assert.equal(r.status,"calculated");assert.equal(r.windows.length,1);
 assert.equal(publicHomaDay({...day,parts:{}}).status,"unavailable");
});
test("homa requires a complete sunrise day before using the first tithi as Agnivasa input",()=>{
 const [first,second]=day.rows;
 assert.equal(publicHomaDay({...day,rows:[{...first,start:first.start+1},second]}).status,"unavailable");
 assert.equal(publicHomaDay({...day,sunrise:start-1}).status,"unavailable");
 assert.equal(publicHomaDay({...day,rows:[first,{...second,start:second.start+1}]}).status,"unavailable");
 assert.equal(publicHomaDay({...day,rows:[{...first,tithi:30},second]}).status,"unavailable");
});
test("nearest search blocks earlier unknown and clips daylight",async()=>{
 const d2="2027-06-22",shift=86400000;
 const next={...day,start:start+shift,end:end+shift,sunrise:start+shift,sunset:sunset+shift,nextSunrise:end+shift,rows:[{start:start+shift,end:end+shift,decision:matched}]};
 const r=await searchPublicMuhurta({engine:{day:d=>d===date?null:next},activity:"buy",range:{mode:"custom",from:date,to:d2},firstOnly:true,after:start});
 assert.equal(r.next,null);assert.equal(r.nextStatus,"unresolved");assert.equal(r.matches[0].end,next.sunset);
});

test("both public activities fail closed for invalid solar boundaries or malformed partitions",()=>{
 for(const candidate of [
  {...day,sunset:null},{...day,sunset:NaN},{...day,sunset:start},{...day,sunset:end},
  {...day,sunset:end+1},{...day,rows:[null]},
  {...day,rows:[day.rows[0],null,day.rows[1]]},
  {...day,rows:[{...day.rows[0],end:mid+1},day.rows[1]]}
 ]){
  for(const fn of [publicPurchaseDay,publicHomaDay]){
   assert.deepEqual(fn(candidate),{status:"unavailable",windows:[],prohibited:[]});
  }
 }
 assert.equal(publicPurchaseDay(day).status,"calculated");
 assert.equal(publicHomaDay(day).status,"calculated");
});

const dayAt=(localDate,weekday,{sunsetAt,nextAt}={})=>{
 const start=Date.parse(localDate+"T06:00:00+05:30"),sunset=sunsetAt??start+12*3600000,end=nextAt??start+86400000;
 return {date:localDate,activity:"buy",start,end,sunrise:start,sunset,nextSunrise:end,weekday,
  rows:[{start,end,tithi:3,decision:matched}],
  parts:{Sun:[{start,end,index:0}],Moon:[{start,end,index:12}]}};
};
test("daily public results cannot reuse a coherent previous local day",()=>{
 const stale=dayAt("2027-06-20",0),unavailable={status:"unavailable",windows:[],prohibited:[]};
 for(const activity of ["buy","homa"]){
  assert.deepEqual(publicMuhurtaDay({day:()=>stale},date,activity),unavailable);
  assert.equal(publicMuhurtaDay({day:()=>day},date,activity).status,"calculated");
 }
 assert.deepEqual(publicPurchaseDay({...day,date:"2027-06-20"}),unavailable);
 assert.deepEqual(publicHomaDay({...day,date:"2027-06-20"}),unavailable);
});
test("local day identity: valid year/leap boundaries, same-day sunset and next-day sunrise",()=>{
 const unavailable={status:"unavailable",windows:[],prohibited:[]};
 for(const [date,weekday] of [["2027-12-31",5],["2028-02-28",1],["2028-02-29",2],["2040-12-31",1]]){
  const valid=dayAt(date,weekday),s=valid.sunrise;
  for(const evaluate of [publicPurchaseDay,publicHomaDay]){
   assert.equal(evaluate(valid,date).status,"calculated");
   assert.deepEqual(evaluate(dayAt(date,weekday,{nextAt:s+17*3600000}),date),unavailable);
   assert.deepEqual(evaluate(dayAt(date,weekday,{sunsetAt:s+18*3600000}),date),unavailable);
   assert.deepEqual(evaluate(dayAt(date,weekday,{nextAt:s+48*3600000}),date),unavailable);
  }
 }
});
test("a wrong sunrise weekday cannot turn prohibited Agnivasa into a favorable homa",async()=>{
 const date="2027-06-23",correct=dayAt(date,3),wrong={...correct,weekday:1};
 assert.equal(publicHomaDay(correct).status,"calculated");
 assert.equal(publicHomaDay(correct).windows.length,0);
 assert.equal(publicHomaDay(wrong).status,"unavailable");
 const r=await searchPublicMuhurta({engine:{day:()=>wrong},activity:"homa",range:{mode:"day",date}});
 assert.equal(r.status,"partial");
 assert.deepEqual(r.unavailableDates,[date]);
 assert.deepEqual(r.matches,[]);
});
test("malformed nakshatra provider rows cannot throw or certify homa",()=>{
 const unavailable={status:"unavailable",windows:[],prohibited:[]};
 for(const rows of [[null],[{start,end,index:0},{start:end,end,index:1}],[{start:String(start),end,index:0}]]){
  assert.deepEqual(publicHomaDay({...day,parts:{...day.parts,Sun:rows}}),unavailable);
 }
});

test("public Homa rejects nonconsecutive Sun/Moon quarters before nakshatra coalescing",()=>{
 const unavailable={status:"unavailable",windows:[],prohibited:[]};
 // Every possible starting quarter, both sources, including 107 -> 0.
 for(const body of ["Sun","Moon"])for(let index=0;index<108;index++){
  const candidate=next=>({...day,parts:{...day.parts,[body]:[
    {start,end:mid,index},
    {start:mid,end,index:next}
  ]}});
  assert.equal(publicHomaDay(candidate((index+1)%108)).status,"calculated",body+" valid quarter "+index);
  for(const next of [index,(index+2)%108,(index+107)%108,(index+4)%108]){
   assert.deepEqual(publicHomaDay(candidate(next)),unavailable,body+" "+index+" -> "+next);
  }
 }
});
test("skipped Moon quarter 12 to 14 cannot produce a favorable public range result",async()=>{
 const broken={...day,parts:{...day.parts,Moon:[{start,end:mid,index:12},{start:mid,end,index:14}]}};
 const r=await searchPublicMuhurta({
  engine:{day:()=>broken},activity:"homa",range:{mode:"day",date},firstOnly:true,after:start
 });
 assert.equal(r.status,"partial");assert.deepEqual(r.unavailableDates,[date]);
 assert.deepEqual(r.matches,[]);assert.equal(r.nextStatus,"unresolved");assert.equal(r.next,null);
});

test("known Bhadra-residence ambiguity is explicit but still withholds every purchase slot",()=>{
 const sourceReason="bhadra-residence-opinion-unresolved";
 const unresolved={...matched,status:"unresolved",missing:[sourceReason]};
 const affected={...day,rows:[day.rows[0],{...day.rows[1],decision:unresolved}]};
 const result=publicPurchaseDay(affected,date);
 assert.deepEqual(result,{status:"unavailable",windows:[],prohibited:[],reason:sourceReason});
 assert.equal(publicHomaDay(affected,date).status,"calculated");
 for(const decision of [{...unresolved,missing:[sourceReason,"ephemeris"]},{...unresolved,pending:["ritual-unknown"]}]){
  assert.deepEqual(publicPurchaseDay({...affected,rows:[day.rows[0],{...day.rows[1],decision}]},date),
   {status:"unavailable",windows:[],prohibited:[]});
 }
 assert.equal(publicPurchaseDay(day,date).reason,undefined);
});
test("range reports affected source days without changing matches or nearest gate",async()=>{
 const nextDate="2027-06-23",unknownDate="2027-06-22",sourceReason="bhadra-residence-opinion-unresolved";
 const affected={...dayAt(date,1),rows:[{...dayAt(date,1).rows[0],decision:{...matched,status:"unresolved",missing:[sourceReason,"buy-star-not-specified"]}}]};
 const engine={day:d=>d===date?affected:d===unknownDate?null:dayAt(nextDate,3)};
 const range={mode:"custom",from:date,to:nextDate};
 const r=await searchPublicMuhurta({engine,activity:"buy",range});
 assert.deepEqual(r.bhadraUnresolvedDates,[date]);
 assert.deepEqual(r.unavailableDates,[date,unknownDate]);
 assert.deepEqual(r.matches.map(w=>w.date),[nextDate]);
 const nearest=await searchPublicMuhurta({engine,activity:"buy",range,after:start,firstOnly:true});
 assert.equal(nearest.nextStatus,"unresolved");assert.equal(nearest.next,null);
 assert.deepEqual(nearest.bhadraUnresolvedDates,[date]);
});

test("a source-disputed purchase day does not mask unrelated unresolved rows in either order",async()=>{
 const sourceReason="bhadra-residence-opinion-unresolved";
 const source={...matched,status:"unresolved",missing:[sourceReason]};
 const unknown={status:"unavailable",windows:[],prohibited:[]};
 const known={...unknown,reason:sourceReason};
 const withRows=(a,b)=>({...day,rows:[{...day.rows[0],decision:a},{...day.rows[1],decision:b}]});
 for(const other of [
  {...source,missing:["bhadra-day-night-urgency-required"]},
  {...source,missing:["ephemeris"]},
  {...matched,pending:["ritual-unknown"]},
  {...matched,failed:["rule-failed"]},
  null
 ]){
  for(const [a,b] of [[source,other],[other,source]]){
   const candidate=withRows(a,b);
   assert.deepEqual(publicPurchaseDay(candidate,date),unknown);
   const range=await searchPublicMuhurta({engine:{day:()=>candidate},activity:"buy",range:{mode:"day",date}});
   assert.deepEqual(range.bhadraUnresolvedDates,[]);
   assert.deepEqual(range.unavailableDates,[date]);
   assert.deepEqual(range.matches,[]);
  }
 }
 for(const other of [matched,unspecified,source,{...matched,status:"excluded",failed:["prohibited"]}]){
  assert.deepEqual(publicPurchaseDay(withRows(source,other),date),known);
  assert.deepEqual(publicPurchaseDay(withRows(other,source),date),known);
 }
});
