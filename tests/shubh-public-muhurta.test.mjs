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
