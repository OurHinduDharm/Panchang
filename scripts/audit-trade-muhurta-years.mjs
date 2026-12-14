// Research-only occurrence audit. No generated dates enter public data.
import assert from "node:assert/strict";
import {createMuhurtaEngine} from "../muhurta-engine/index.mjs";
import {tradeCompositeDay} from "../muhurta-trade-composite.mjs";
import {options} from "../tests/muhurta-engine-helpers.mjs";
const yearArg=process.argv[2];
if(yearArg!==undefined&&(!/^\d{4}$/.test(yearArg)||Number(yearArg)<2026||Number(yearArg)>2040))throw new RangeError("year 2026–2040");
const years=yearArg?[Number(yearArg)]:Array.from({length:15},(_,i)=>2026+i);
const engine=createMuhurtaEngine(options);
const profiles=[["buy","buy",null],["sellNss","sell","nss-2016-eight-grahas"],["sellStrict","sell","strict-nine-graha-research"],["shop","shop",null]];
const count=()=>({daysWithSourceMatch:0,daysWithGeneralMatch:0,sourceWindows:0,generalWindows:0,sourceMs:0,generalMs:0,unknownRows:0,failed:{},missing:{},firstSource:null,firstGeneral:null});
const tally=(obj,keys)=>{for(const key of keys)obj[key]=(obj[key]??0)+1};
function check(rows,windows,key,day,date){
 assert.ok(rows.length&&rows[0].start===day.start&&rows.at(-1).end===day.end,date);
 assert.ok(rows.every((r,i)=>r.end>r.start&&(!i||rows[i-1].end===r.start)),date);
 const expected=[];
 for(const r of rows){
  if(r[key]!=="matched")continue;
  if(expected.at(-1)?.end===r.start)expected.at(-1).end=r.end;
  else expected.push({start:r.start,end:r.end});
 }
 assert.deepEqual(windows,expected,date);
}
for(const year of years){
 const totals=Object.fromEntries(profiles.map(([name])=>[name,count()]));
 let days=0,rows=0;
 // Default CI: full 2027 plus one representative day per month in all
 // other years. Explicit year argument scans every day in that year.
 for(let t=Date.UTC(year,0,1);t<Date.UTC(year+1,0,1);t+=86400000){
  const date=new Date(t).toISOString().slice(0,10);
  if(!yearArg&&year!==2027&&!date.endsWith("-15"))continue;
  const day=engine.day(date,{activity:"buy"});
  days++;rows+=day.rows.length;
  const shared={day:()=>day};
  for(const [name,activity,saleProfile] of profiles){
   const r=tradeCompositeDay(shared,date,{activity,saleProfile}),s=totals[name];
   assert.equal(r.publicationApproved,false);
   check(r.rows,r.windows,"status",day,date);
   check(r.generalResearch.rows,r.generalResearch.windows,"combinedStatus",day,date);
   for(const w of r.generalResearch.windows)assert.ok(r.windows.some(x=>x.start<=w.start&&x.end>=w.end),date);
   if(name==="sellStrict")assert.equal(r.windows.length,0,"Opposite nodes cannot both occupy 3/6/11 when both malefic");
   if(r.windows.length){s.daysWithSourceMatch++;s.firstSource??={date,...r.windows[0]}}
   if(r.generalResearch.windows.length){s.daysWithGeneralMatch++;s.firstGeneral??={date,...r.generalResearch.windows[0]}}
   s.sourceWindows+=r.windows.length;s.generalWindows+=r.generalResearch.windows.length;
   s.sourceMs+=r.windows.reduce((a,w)=>a+w.end-w.start,0);
   s.generalMs+=r.generalResearch.windows.reduce((a,w)=>a+w.end-w.start,0);
   for(const row of r.rows){if(row.status==="unavailable")s.unknownRows++;tally(s.failed,row.failed);tally(s.missing,row.missing)}
  }
 }
 assert.equal(days,yearArg||year===2027?(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000:12);
 console.log(JSON.stringify({year,days,rows,coverage:yearArg||year===2027?"full-year":"monthly-sample",observer:options.observer,nodeModel:options.nodeModel,totals,publicationApproved:false}));
}
