import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {isApprovedSpecialPunyaKaalCandidate,SPECIAL_PUNYA_KAAL_PUBLIC_APPROVAL} from "../special-punya-kaal-public-approval.mjs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
test("approved Varuni conjunction dates are ordinary monthly cards without runtime muhurta rules",()=>{
  const candidates=read("data/reviews/special-punya-kaal-2026-2030-candidates.json").candidates;
  const found=[];
  for(let year=2026;year<=2030;year++)for(let month=1;month<=12;month++){
    const data=read("data/festivals/"+year+"-"+String(month).padStart(2,"0")+".json");
    for(const event of data.events.filter(e=>e.specialPunyaKaalProfile)){
      const row=candidates.find(c=>c.date===event.date&&c.labels[0]===event.title);
      assert.ok(row&&isApprovedSpecialPunyaKaalCandidate(row));
      assert.equal(event.reviewStatus,"approved");
      assert.equal(event.conjunctionStart,row.startTime);
      assert.equal(event.conjunctionEnd,row.endTime);
      assert.match(event.description,/संयोग/);
      assert.doesNotMatch(event.description,/\d{1,2}:\d{2}/);
      assert.ok(!event.muhurtaRule&&!event.muhurtaRules&&!event.muhurtaStart);
      found.push(event.date);
    }
  }
  assert.deepEqual(found,SPECIAL_PUNYA_KAAL_PUBLIC_APPROVAL.dates);
});

import {parseVaruniReviewYears,buildVaruniReviewCards} from "../scripts/varuni-annual-review-cards.mjs";
test("future years are independently selectable and all three yoga variants remain review-only",()=>{
  assert.deepEqual(parseVaruniReviewYears(["--year","2031"]),[2031]);
  assert.deepEqual(parseVaruniReviewYears(["--year","2050"]),[2050]);
  assert.throws(()=>parseVaruniReviewYears(["--year","2201"]));
  const row={date:"2031-03-22",ruleProfile:"chaitra-krishna-trayodashi-shatabhisha",startTime:"2031-03-22T01:00:00Z",endTime:"2031-03-22T02:00:00Z"};
  const rows=["वारुणी योग","महावारुणी योग","महामहावारुणी योग"].map(label=>({...row,labels:[label]}));
  const cards=buildVaruniReviewCards([...rows,rows[0]],[2031]);
  assert.equal(cards["2031-03"].length,3);
  assert.ok(cards["2031-03"].every(card=>card.reviewStatus==="needs-review"&&!card.muhurtaRule));
  assert.deepEqual(cards["2031-04"],[]);
  assert.deepEqual(buildVaruniReviewCards(rows,[2031],[{year:2031}])["2031-03"],[]);
});

test("shared renderer shows Hindi time and both dates across midnight",()=>{
  for(const path of ["monthly-vrat-parv-widget.js"]){
    const source=readFileSync(new URL("../"+path,import.meta.url),"utf8");
    const start=source.indexOf("  function isVaruniFestival(item){"),end=source.indexOf("  function appendVaruniConjunction(item,content){",start);
    assert.ok(start>=0&&end>start);
    const months=["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];
    const format=new Function("months",source.slice(start,end)+"\nreturn varuniConjunctionText;")(months);
    const event=read("data/festivals/2028-03.json").events.find(e=>e.specialPunyaKaalProfile);
    assert.deepEqual(format(event),{start:"23 मार्च, प्रातः 11:22 बजे",end:"24 मार्च, प्रातः 5:33 बजे"});
    assert.equal(format({...event,conjunctionEnd:"invalid"}),null);
    assert.equal(format({...event,title:"असंबंधित पर्व"}),null);
    assert.match(source,/if\(!isVaruniFestival\(item\)\)appendTithiVyapti/);
    assert.match(source,/if\(isVaruniFestival\(item\)\)appendVaruniConjunction/);
  }
});

import {approvedVaruniEvents,varuniType} from "../shubh-varuni-records.mjs";
test("relocated upcoming register exactly mirrors approved calculated catalogue",()=>{
 const expected=[];
 for(let year=2026;year<=2030;year++)for(let month=1;month<=12;month++){
  for(const e of read("data/festivals/"+year+"-"+String(month).padStart(2,"0")+".json").events)
   if(e.reviewStatus==="approved"&&e.specialPunyaKaalProfile==="chaitra-krishna-trayodashi-shatabhisha")expected.push([e.date,e.title,e.conjunctionStart,e.conjunctionEnd]);
 }
 const rows=approvedVaruniEvents(0,true);
 assert.deepEqual(rows.filter(r=>r.date>="2026-01-01"&&r.date<"2031-01-01").map(r=>[r.date,r.labels[0],r.startTime,r.endTime]),expected);
 assert.equal(rows.length,25);
 assert.equal(approvedVaruniEvents(Date.parse("2026-12-14T00:00:00Z")).length,22);
 assert.equal(approvedVaruniEvents(Date.parse(rows[0].endTime)).some(r=>r.date===rows[0].date),false);
 assert.equal(approvedVaruniEvents(Date.parse("2031-01-01")).length,19);
 assert.deepEqual(approvedVaruniEvents(Date.parse("2042-01-01")).map(r=>r.date),["2044-03-26","2047-03-23","2051-04-08","2061-03-19","2068-03-31","2068-03-31"]);
 const rare=rows.filter(r=>r.type==="mahamahavaruni");
 assert.deepEqual(rare.map(r=>r.date),["2014-03-29","2041-03-30","2068-03-31"]);
 assert.equal(rare[1].startTime,"2041-03-29T18:30:00.000Z");
 assert.equal(rare[1].endTime,"2041-03-30T05:14:10.171Z");
 assert.equal(rows.find(r=>r.type==="mahavaruni").date,"2024-04-06");
 assert.ok(!rows.some(r=>r.date.startsWith("2037-")));
 assert.deepEqual(["वारुणी योग","महावारुणी योग","महामहावारुणी योग"].map(varuniType),["varuni","mahavaruni","mahamahavaruni"]);
 const source=readFileSync(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
 assert.match(source,/filter\(item=>!isVaruniFestival\(item\)\)/);
});

import {findVaruniEvent} from "../shubh-varuni-records.mjs";
test("single-entry navigation selects the next of the requested type only",()=>{
 const now=Date.parse("2026-12-14T00:00:00Z");
 assert.equal(findVaruniEvent("varuni",{now}).date,"2027-04-04");
 assert.equal(findVaruniEvent("mahavaruni",{now}).date,"2034-03-18");
 assert.equal(findVaruniEvent("mahamahavaruni",{now}).date,"2041-03-30");
 assert.equal(findVaruniEvent("varuni",{now,date:"2027-04-04",direction:1}).date,"2028-03-23");
 assert.equal(findVaruniEvent("varuni",{now,date:"2028-03-23",direction:-1}).date,"2027-04-04");
 assert.equal(findVaruniEvent("varuni",{now,date:"2026-03-17"}).date,"2026-03-17");
 assert.equal(findVaruniEvent("mahamahavaruni",{now,date:"2041-03-30",direction:1}).date,"2068-03-31");
 assert.equal(findVaruniEvent("mahamahavaruni",{now,date:"2041-03-30",direction:-1}).date,"2014-03-29");
 assert.equal(findVaruniEvent("mahavaruni",{now,date:"2034-03-18",direction:-1}).date,"2024-04-06");
 assert.equal(findVaruniEvent("varuni",{now:Date.parse("2042-01-01")}),null);
 const future=["2041-03-30","2044-03-26","2047-03-23","2051-04-08","2061-03-19","2068-03-31"];
 for(let i=0;i<future.length-1;i++){
  assert.equal(findVaruniEvent("mahavaruni",{now,date:future[i],direction:1}).date,future[i+1]);
  assert.equal(findVaruniEvent("mahavaruni",{now,date:future[i+1],direction:-1}).date,future[i]);
 }
 assert.equal(findVaruniEvent("mahavaruni",{now,date:future.at(-1),direction:1}),null);
 assert.equal(findVaruniEvent("invalid",{now}),null);
 assert.equal(findVaruniEvent("varuni",{now,date:"2027-01-01"}),null);
});
