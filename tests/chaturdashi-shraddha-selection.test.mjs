import test from "node:test";
import assert from "node:assert/strict";
import {selectChaturdashiShraddha} from "../scripts/annual-shraddha-evidence.mjs";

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
