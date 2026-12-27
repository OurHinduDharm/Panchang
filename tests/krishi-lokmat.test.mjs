import test from "node:test";
import assert from "node:assert/strict";
import {folkDay,folkProfiles} from "../krishi-lokmat.mjs";
import {searchMuhurtaRange} from "../muhurta-range-search.mjs";
const part=(index,start=0,end=100)=>({index,start,end});
const day={sunrise:0,sunset:100};
const bhado=(tithis,nakshatras,masa={index:5,isAdhika:false})=>folkDay({...day,activity:"folkBhado",intervals:{tithis,nakshatras},masa});

test("only the explicitly Panchang-computable Bhado saying is selectable",()=>{
 assert.deepEqual(Object.keys(folkProfiles),["folkBhado"]);
 assert.equal(folkProfiles.folkBhado.panchangBasis.month,"lunar-bhadrapada");
 assert.equal(folkProfiles.folkBhado.panchangBasis.tithi,"shukla-shashthi");
 assert.equal(folkProfiles.folkBhado.panchangBasis.nakshatra,"moon-anuradha");
 assert.equal(folkProfiles.folkBhado.sourceRecord.printedPage,null);
 assert.equal(folkProfiles.folkBhado.sourceRecord.attributionStatus,"INDIVIDUAL_AUTHORSHIP_UNPROVEN");
});

test("Shukla Shashthi and Anuradha intersect only during their common part",()=>{
 assert.deepEqual(bhado([part(4,0,30),part(5,30)],[part(16,0,70),part(17,70)]).windows,[{start:30,end:70,tithi:5,nakshatra:16}]);
 assert.deepEqual(bhado([part(5,0,50),part(6,50)],[part(15,0,50),part(16,50)]).windows,[]);
});

test("wrong fortnight, month and intercalary month are not prohibitions",()=>{
 for(const d of [bhado([part(20)],[part(16)]),bhado([part(5)],[part(16)],{index:4,isAdhika:false}),bhado([part(5)],[part(16)],{index:5,isAdhika:true})]){
  assert.deepEqual(d.windows,[]);assert.deepEqual(d.prohibited,[]);
 }
});

test("unsupported seasonal Ardra interpretation is not computed",()=>{
 assert.equal(folkDay({...day,activity:"folkArdra",intervals:{sunNakshatras:[part(5)]}}),null);
});

test("incomplete interval coverage and unknown month stay unavailable",()=>{
 for(const d of [
  bhado([part(5)],[part(16)],null),
  bhado([part(5,1)],[part(16)]),
  bhado([part(5)],[part(27)]),
  folkDay({...day,activity:"folkBhado",intervals:{tithis:[part(5)]},masa:{index:5,isAdhika:false}})
 ])assert.equal(d,null);
});

test("tithi and Anuradha transitions are intersected before the next-time search",async()=>{
 const date="2027-06-22",sunrise=Date.parse(date+"T06:00:00+05:30"),sunset=sunrise+43200000;
 const calculateDay=()=>folkDay({
  activity:"folkBhado",sunrise,sunset,masa:{index:5,isAdhika:false},
  intervals:{
   tithis:[{start:sunrise,end:sunrise+4*3600000,index:5},{start:sunrise+4*3600000,end:sunset,index:6}],
   nakshatras:[
    {start:sunrise,end:sunrise+2*3600000,index:15},
    {start:sunrise+2*3600000,end:sunrise+6*3600000,index:16},
    {start:sunrise+6*3600000,end:sunset,index:17}
   ]
  }
 });
 const r=await searchMuhurtaRange({range:{mode:"day",date},calculateDay,firstOnly:true,after:sunrise});
 assert.equal(r.next.phase,"upcoming");
 assert.equal(r.next.start,sunrise+2*3600000);
 assert.equal(r.next.end,sunrise+4*3600000);
});
