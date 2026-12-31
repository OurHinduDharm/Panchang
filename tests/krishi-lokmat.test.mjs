import test from "node:test";
import assert from "node:assert/strict";
import {folkDay,folkProfiles} from "../krishi-lokmat.mjs";
import {searchMuhurtaRange} from "../muhurta-range-search.mjs";
const part=(index,start=0,end=100)=>({index,start,end});
const day={sunrise:0,sunset:100};
const bhado=(tithis,nakshatras,masa={index:5,isAdhika:false})=>folkDay({...day,date:"2027-09-01",activity:"folkBhado",intervals:{tithis,nakshatras},masa});

test("only Panchang-computable folk sayings are selectable and fully documented",()=>{
 assert.deepEqual(Object.keys(folkProfiles),["folkChitraAdra","folkKanyaMeena","folkBhado","folkAkshaya"]);
 assert.equal(folkProfiles.folkBhado.sourceRecord.textVerification,"ONLINE_TEXT_VERIFIED");
 assert.match(folkProfiles.folkAkshaya.originalText,/संजूत.*भाखैं.*उपजै नाज बहूत/);
 assert.equal(folkProfiles.folkKanyaMeena.sourceRecord.textVerification,"ONLINE_TEXT_VERIFIED");
 for(const profile of Object.values(folkProfiles)){
  assert.ok(profile.originalText.length>10);
  assert.ok(profile.meaning.length>20);
  assert.ok(profile.sourceRecord.printedPage===null||Number.isInteger(profile.sourceRecord.printedPage));
  assert.ok(profile.sourceRecord.attributionStatus);
 }
});

test("Bhado Shashthi and Anuradha intersect only during their common part",()=>{
 assert.deepEqual(bhado([part(4,0,30),part(5,30)],[part(16,0,70),part(17,70)]).windows,[{start:30,end:70,tithi:5,nakshatra:16,masaIndex:5}]);
 assert.deepEqual(bhado([part(5,0,50),part(6,50)],[part(15,0,50),part(16,50)]).windows,[]);
});

test("wrong fortnight, month and intercalary month are not prohibitions",()=>{
 for(const d of [bhado([part(20)],[part(16)]),bhado([part(5)],[part(16)],{index:4,isAdhika:false}),bhado([part(5)],[part(16)],{index:5,isAdhika:true})]){
  assert.deepEqual(d.windows,[]);assert.deepEqual(d.prohibited,[]);
 }
});

test("Akshaya Tritiya saying requires Vaishakha Shukla Tritiya and Thursday",()=>{
 const run=(masa,weekday,tithis)=>folkDay({ ...day,date:weekday,activity:"folkAkshaya",masa,intervals:{tithis} });
 assert.deepEqual(run({index:1,isAdhika:false},"2027-04-29",[part(1,0,20),part(2,20)]).windows,[{start:20,end:100,tithi:2,weekday:4,masaIndex:1}]);
 assert.deepEqual(run({index:1,isAdhika:false},"2027-04-28",[part(2)]).windows,[]);
 assert.deepEqual(run({index:2,isAdhika:false},"2027-04-29",[part(2)]).windows,[]);
 assert.deepEqual(run({index:1,isAdhika:true},"2027-04-29",[part(2)]).windows,[]);
});

test("Kanya and Meena solar signs show only their own crop windows",()=>{
 const kanya=folkDay({...day,date:"2027-09-17",activity:"folkKanyaMeena",intervals:{sunSigns:[part(4,0,20),part(5,20,70),part(6,70)]}});
 const meena=folkDay({...day,date:"2027-03-17",activity:"folkKanyaMeena",intervals:{sunSigns:[part(10,0,20),part(11,20,70),part(0,70)]}});
 assert.deepEqual(kanya.windows,[{start:20,end:70,solarSign:5,crop:"धान"}]);
 assert.deepEqual(meena.windows,[{start:20,end:70,solarSign:11,crop:"जौ"}]);
});

test("unsupported saying and incomplete interval coverage stay unavailable",()=>{
 assert.equal(folkDay({...day,date:"2027-09-01",activity:"folkArdra",intervals:{sunNakshatras:[part(5)]}}),null);
 assert.equal(bhado([part(5,1)],[part(16)]),null);
 assert.equal(bhado([part(5)],[part(27)]),null);
 assert.equal(folkDay({...day,date:"2027-09-01",activity:"folkKanyaMeena",intervals:{sunSigns:[part(12)]}}),null);
});

test("tithi and Anuradha transitions are intersected before the next-time search",async()=>{
 const date="2027-06-22",sunrise=Date.parse(date+"T06:00:00+05:30"),sunset=sunrise+43200000;
 const calculateDay=()=>folkDay({
  activity:"folkBhado",date,sunrise,sunset,masa:{index:5,isAdhika:false},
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

test("Chitra wheat and Ardra paddy folk saying returns each crop only in its own nakshatra",()=>{
 const chitra=folkDay({...day,date:"2027-06-22",activity:"folkChitraAdra",intervals:{nakshatras:[part(12,0,20),part(13,20,60),part(14,60)]}});
 const ardra=folkDay({...day,date:"2027-06-23",activity:"folkChitraAdra",intervals:{nakshatras:[part(4,0,20),part(5,20,60),part(6,60)]}});
 assert.deepEqual(chitra.windows,[{start:20,end:60,nakshatra:13,crop:"गेहूँ",activity:"बुवाई"}]);
 assert.deepEqual(ardra.windows,[{start:20,end:60,nakshatra:5,crop:"धान",activity:"बुवाई"}]);
 assert.equal(folkDay({...day,date:"2027-06-22",activity:"folkChitraAdra",intervals:{nakshatras:[part(4,0,20),part(13,20,60),part(14,60)]}}),null);
 assert.equal(folkDay({...day,date:"2027-06-22",activity:"folkChitraAdra",intervals:{nakshatras:[part(6)]}}).windows.length,0);
});
