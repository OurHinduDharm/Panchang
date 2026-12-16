import test from "node:test";
import assert from "node:assert/strict";
import {selectChaturdashiShraddha,selectChaturdashiCalendarDate} from "../scripts/annual-shraddha-evidence.mjs";

const first="2031-10-14",second="2031-10-15";
const windows=(a,b,firstFull=false,secondFull=false)=>[
  {date:first,durationMs:a*1000,full:firstFull},
  {date:second,durationMs:b*1000,full:secondFull}
];
const choice=(a,b,f,s)=>selectChaturdashiShraddha(windows(a,b,f,s),true);

test("Chaturdashi Shraddha selects the longer partial Aparahna in either date order",()=>{
  assert.equal(choice(4595,4223).selectedDate,first);
  assert.equal(choice(746,6184).selectedDate,second);
  assert.equal(choice(746,6184).reason,"greater-partial-chaturdashi-aparahna");
});

test("Chaturdashi Shraddha preserves one-day and full-window precedence without guessing ties",()=>{
  assert.equal(choice(61,0).selectedDate,first);
  assert.equal(choice(0,61).selectedDate,second);
  assert.equal(choice(8200,8100,false,true).selectedDate,second);
  assert.equal(choice(3900,3839).selectedDate,first);
  for(const [a,b,f,s] of [[0,0],[60,0],[3000,3000],[3000,2940],[8300,8150,true,true]])
    assert.equal(choice(a,b,f,s).selectedDate,null);
  assert.equal(selectChaturdashiShraddha(windows(4500,0),false).selectedDate,null);
});

test("2037 no-Aparahna calendar-date fallback is distinct from ritual selection",()=>{
  const instant=(day,time)=>`2037-10-0${day}T${time}:00+05:30`;
  const [day1,day2]=["2037-10-07","2037-10-08"];
  const days=new Map([[day1,{sunrise:instant(7,"06:06"),sunset:instant(7,"17:47")}],
    [day2,{sunrise:instant(8,"06:07"),sunset:instant(8,"17:46")}]]);
  const cycle={windows:[{date:day1,start:instant(7,"15:42"),end:instant(8,"06:07")},
    {date:day2,start:instant(8,"06:07"),end:instant(8,"11:56")}]};
  const primary=selectChaturdashiShraddha([{date:day1,durationMs:0},{date:day2,durationMs:0}],true);
  assert.equal(primary.selectedDate,null);
  assert.deepEqual(selectChaturdashiCalendarDate(primary,cycle,days,true),
    {...primary,selectedDate:day1,reason:"chaturdashi-sayahna-calendar-only"});
  assert.equal(selectChaturdashiCalendarDate(primary,cycle,days,false).selectedDate,null);
  for(const time of ["15:26","18:00"]){
    const other={windows:[{...cycle.windows[0],start:instant(7,time)},cycle.windows[1]]};
    assert.equal(selectChaturdashiCalendarDate(primary,other,days,true).selectedDate,null);
  }
  const valid=selectChaturdashiShraddha([{date:day1,durationMs:0},{date:day2,durationMs:120000}],true);
  assert.equal(selectChaturdashiCalendarDate(valid,cycle,days,true).selectedDate,day2);
});
