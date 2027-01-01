import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {approvedCalendarEvents,buildFestivalIcs,isMajorFestival,buildGoogleCalendarUrl,createFestivalCalendarLinks} from "../festival-calendar-export.mjs";
const event = (title,category="प्रमुख पर्व",date="2027-12-31",reviewStatus="approved") => ({title,category,date,reviewStatus});
const catalogue = events => ({year:2027,month:12,status:"approved",events});
test("exports only unique approved major public observances in the requested month",()=>{
 const data=catalogue([event("एकादशी","एकादशी"),event("एकादशी","एकादशी"),event("अमावस्या","अमावस्या","2027-12-30"),event("ग्रहण"),event("ISKCON एकादशी"),event("candidate","प्रमुख पर्व","2027-12-31","needs-review"),event("bad date","प्रमुख पर्व","2027-12-32"),event("other month","प्रमुख पर्व","2027-11-30"),event("मासिक कालाष्टमी / मासिक कृष्ण जन्माष्टमी","व्रत"),event("चन्द्र दर्शन","पर्व")]);
 assert.deepEqual(approvedCalendarEvents(data,2027,12).map(e=>e.title),["एकादशी","अमावस्या","मासिक कालाष्टमी / मासिक कृष्ण जन्माष्टमी"]);
 assert.deepEqual(approvedCalendarEvents({...data,status:"draft"},2027,12),[]);
 assert.deepEqual(approvedCalendarEvents(data,2027,11),[]);
 assert.deepEqual(approvedCalendarEvents(null,2027,12),[]);
 assert.equal(isMajorFestival(event("करवा चौथ","व्रत")),true);
 assert.equal(isMajorFestival(event("गुरु प्रदोष व्रत","व्रत")),true);
});
test("ICS all-day dates, year rollover, UTF-8 folding, text escaping and stable UIDs",()=>{
 const title="पूजा, व्रत; "+ "धर्म".repeat(30)+"\nBEGIN:VEVENT";
 const events=[event(title)];
 const output=buildFestivalIcs(events,new Date("2026-11-28T12:00:00Z"));
 assert.ok(output.endsWith("END:VCALENDAR\r\n"));
 assert.ok(output.includes("DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101"));
 assert.ok(output.split("\r\n").every(line=>new TextEncoder().encode(line).length<=75));
 const unfolded=output.replace(/\r\n /g,"");
 assert.ok(unfolded.includes("URL:https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html?year=2027&month=12#ohd-content"));
 assert.ok(unfolded.includes("SUMMARY:पूजा\\, व्रत\\; "));
 assert.ok(unfolded.includes("\\nBEGIN:VEVENT"));
 assert.equal(unfolded.split("\r\nBEGIN:VEVENT\r\n").length,2);
 assert.ok(unfolded.includes("DTSTAMP:20261128T120000Z"));
 assert.equal(unfolded.match(/^UID:.*$/m)[0],buildFestivalIcs(events,new Date("2026-11-29T12:00:00Z")).replace(/\r\n /g,"").match(/^UID:.*$/m)[0]);
});

test("Google Calendar links carry only public title and one all-day date, with no location",()=>{
 const item={...event("दीपावली / पूजा & व्रत"),lat:29.58,lon:80.21,location:"private GPS"};
 const url=new URL(buildGoogleCalendarUrl(item));
 assert.equal(url.origin,"https://calendar.google.com");
 assert.equal(url.pathname,"/calendar/render");
 assert.equal(url.searchParams.get("action"),"TEMPLATE");
 assert.equal(url.searchParams.get("text"),item.title);
 assert.equal(url.searchParams.get("dates"),"20271231/20280101");
 assert.match(url.searchParams.get("details"),/ourhindudharm\.blogspot\.com/);
 assert.ok(url.searchParams.get("details").includes("#ohd-content"));
 assert.deepEqual([...url.searchParams.keys()],["action","text","dates","details"]);
 assert.ok(!url.href.includes("private"));
 assert.equal(buildGoogleCalendarUrl(event("bad","प्रमुख पर्व","2027-02-30")),"");
});
test("calendar link controller excludes unapproved, minor, dynamic and stale month cards",()=>{
 const major=event("दीपावली"),minor=event("चन्द्र दर्शन","पर्व");
 const links=createFestivalCalendarLinks();
 links.update(catalogue([major,minor]),2027,12);
 assert.ok(links.urlFor(major));
 assert.equal(links.urlFor(minor),"");
 assert.equal(links.urlFor({...major,reviewStatus:"needs-review"}),"");
 assert.equal(links.urlFor({...major,date:"2027-12-30"}),"");
 assert.equal(links.urlFor({...major,isLocationEclipse:true}),"");
 links.update(null);
 assert.equal(links.urlFor(major),"");
});

test("monthly download includes more major vratas than individual Google Calendar links",()=>{
 const major=event("दीपावली"),pradosh=event("गुरु प्रदोष व्रत","व्रत"),minor=event("चन्द्र दर्शन","पर्व");
 const links=createFestivalCalendarLinks();
 links.update(catalogue([major,pradosh,minor]),2027,12);
 assert.ok(links.urlFor(major));
 assert.equal(links.urlFor(pradosh),"");
 const download=links.monthlyDownload();
 assert.equal(download.filename,"OurHinduDharm-2027-12.ics");
 const unfolded=download.content.replace(/\r\n /g,"");
 assert.ok(unfolded.includes("SUMMARY:दीपावली"));
 assert.ok(unfolded.includes("SUMMARY:गुरु प्रदोष व्रत"));
 assert.ok(!unfolded.includes("चन्द्र दर्शन"));
 links.update(null);
 assert.equal(links.monthlyDownload(),null);
 assert.equal(links.urlFor(major),"");
});

 test("monthly ICS includes approved Ashtami and Chaturthi vratas without extra individual links",()=>{
 const items=[event("मासिक दुर्गाष्टमी","व्रत"),event("विनायक चतुर्थी","व्रत"),event("गणाधिप संकष्टी चतुर्थी","व्रत"),event("शीतला अष्टमी / बसोड़ा","व्रत-पर्व"),event("मासिक कालाष्टमी / मासिक कृष्ण जन्माष्टमी","व्रत")];
 const links=createFestivalCalendarLinks();
 links.update(catalogue([...items,event("अष्टमी","व्रत","2027-12-31","needs-review"),event("माघ गुप्त नवरात्र अष्टमी — माँ महागौरी","माघ गुप्त नवरात्र")]),2027,12);
 const content=links.monthlyDownload().content.replace(/\r\n /g,"");
 for(const item of items){assert.ok(content.includes("SUMMARY:"+item.title)); assert.equal(links.urlFor(item),"");}
 assert.equal((content.match(/BEGIN:VEVENT/g)||[]).length,items.length);
 });

 test("monthly ICS includes established festivals and excludes held Jayanti dates",()=>{
 const items=[event("मकर संक्रांति / उत्तरायण","संक्रांति"),event("कर्क संक्रान्ति","पर्व"),event("ललिता जयंती — षोडशी महाविद्या","महाविद्या जयंती"),event("श्री तारा महाविद्या जयन्ती","जयंती"),event("विन्ध्यवासिनी जयंती","सिद्धविद्या जयंती"),event("श्री बाला सिद्धविद्या जयंती","जयंती"),event("कुब्जिका जयंती","जयंती"),event("पार्वती जयंती","देवी जयंती"),event("दक्षिणामूर्ति जयंती","देव जयंती"),event("परशुराम जयंती","जयंती"),event("श्री कूर्म अवतार जयन्ती","जयंती"),event("श्री हयग्रीव भगवान जयन्ती","जयंती"),event("श्री वामनावतार भगवान का प्राकट्य","जयंती"),event("मत्स्य जयंती / स्वायम्भुव मन्वादि तिथि","जयंती एवं मन्वादि"),event("बलराम जयंती","जयंती"),event("श्री बुद्ध अवतार जयंती (दशावतार परंपरा)","जयंती"),event("दत्तात्रेय जयंती","देव जयंती"),event("श्री अपराजिता सिद्धविद्या जयंती","जयंती")];
 const excluded=[event("सूरदास जयंती","संत जयंती"),event("तैलंग स्वामी जयंती","जयंती"),event("वामन द्वादशी","अवतार-पर्व"),event("श्री तारा महाविद्या जयंती","जयंती","2027-12-31","needs-review"),event("ISKCON मत्स्य जयंती","अवतार जयंती")];
 const links=createFestivalCalendarLinks();links.update(catalogue([...items,...excluded,items[0]]),2027,12);
 const exported=approvedCalendarEvents(catalogue([...items,...excluded,items[0]]),2027,12);
 const held=new Set();
 const expected=items.filter(e=>!held.has(e.title)).map(e=>e.title==="विन्ध्यवासिनी जयंती"?"श्री विन्ध्यवासिनी जयंती":e.title==="श्री अपराजिता सिद्धविद्या जयंती"?"श्री अपराजिता पूजन":e.title==="श्री बाला सिद्धविद्या जयंती"?"श्री बाला त्रिपुरसुंदरी जयंती":e.title==="कुब्जिका जयंती"?"श्री कुब्जिका जयंती":e.title==="पार्वती जयंती"?"श्री पार्वती जयंती":e.title==="दक्षिणामूर्ति जयंती"?"श्री दक्षिणामूर्ति शिव जयंती":e.title);
 assert.deepEqual(exported.map(e=>e.title),expected);
 const content=links.monthlyDownload().content.replace(/\r\n /g,"");
 for(const title of expected)assert.ok(content.includes("SUMMARY:"+title),title);
 for(const title of held)assert.ok(!content.includes("SUMMARY:"+title),title);
 assert.equal((content.match(/BEGIN:VEVENT/g)||[]).length,expected.length);
 });


test("real compound-category cards retain their named lunar observances in ICS",()=>{
 const cases=[
  [2026,3,"फाल्गुन पूर्णिमा"],[2026,4,"चैत्र पूर्णिमा"],[2026,6,"वट पूर्णिमा व्रत / ज्येष्ठ पूर्णिमा"],[2026,9,"भाद्रपद पूर्णिमा / पूर्णिमा श्राद्ध"],
  [2030,3,"द्वापरादि तिथि (द्वापरयुग का आरंभ) / दर्श अमावस्या"],[2030,3,"छत्रपति शिवाजी महाराज जयंती / भालचन्द्र संकष्टी चतुर्थी"],[2030,3,"शीतला अष्टमी / बसोड़ा"],
  [2030,5,"वैशाख अमावस्या / दर्श अमावस्या"],[2030,7,"हरियाली अमावस्या / श्रावण अमावस्या / दर्श अमावस्या / तृतीय मंगला गौरी व्रत"],
  [2030,9,"सर्वपितृ अमावस्या / आश्विन अमावस्या / दर्श अमावस्या"],[2030,9,"कपर्दीश चतुर्थी / शारदीय नवरात्र तृतीया-चतुर्थी — माँ चन्द्रघंटा एवं कूष्माण्डा"],[2030,10,"वक्रतुण्ड संकष्टी चतुर्थी"],[2030,12,"गीता जयंती / मोक्षदा एकादशी"]
 ];
 for(const [year,month,title] of cases){
  const data=JSON.parse(readFileSync(new URL(`../data/festivals/${year}-${String(month).padStart(2,"0")}.json`,import.meta.url),"utf8"));
  const item=data.events.find(e=>e.title===title);
  assert.ok(item,title);assert.equal(item.reviewStatus,"approved",title);
  assert.ok(approvedCalendarEvents(data,year,month).some(e=>e.title===title),title);
  const links=createFestivalCalendarLinks();links.update(data,year,month);
  if(title.includes("मोक्षदा एकादशी"))assert.ok(links.urlFor(item),title);
 }
});

test("named lunar fallback does not export incidental daily Navratri or Shraddha titles",()=>{
 const daily=[event("गुप्त नवरात्र अष्टमी","नवरात्रि"),event("शारदीय नवरात्र चतुर्थी — माँ कूष्माण्डा","नवरात्रि"),event("अष्टमी श्राद्ध","श्राद्ध"),event("एकादशी पारण","पारण"),event("पूर्णिमा से पहले का व्रत","व्रत")];
 assert.deepEqual(approvedCalendarEvents(catalogue(daily),2027,12),[]);
 const first=event("शीतला अष्टमी / बसोड़ा","व्रत एवं पर्व");
 const links=createFestivalCalendarLinks();links.update(catalogue([first,{...first,reviewStatus:"needs-review"}]),2027,12);
 assert.equal(links.urlFor(first),"");assert.equal((links.monthlyDownload().content.match(/BEGIN:VEVENT/g)||[]).length,1);
});

test("monthly ICS includes approved Ashtami in a pipe-separated published title",()=>{
 const data=JSON.parse(readFileSync(new URL("../data/festivals/2026-09.json",import.meta.url),"utf8"));
 const title="राधाष्टमी | श्री राधा जयन्ती";
 const row=data.events.find(item=>item.title===title);
 assert.equal(row?.reviewStatus,"approved");
 const exported=approvedCalendarEvents(data,2026,9).filter(item=>item.title===title);
 assert.equal(exported.length,1);
 const calendar=buildFestivalIcs(exported).replace(/\r\n /g,"");
 assert.ok(calendar.includes("SUMMARY:"+title));
 assert.equal(isMajorFestival(event("एकादशी श्राद्ध | पितृतर्पण","श्राद्ध")),false);
});

test("a monthly companion does not hide an approved major festival's Google Calendar link",()=>{
 for(const [year,month,title] of [
  [2026,2,"महाशिवरात्रि / मासिक शिवरात्रि व्रत"],
  [2028,1,"मासिक दुर्गाष्टमी / शाकंभरी नवरात्रि प्रारंभ"],
  [2028,2,"महाशिवरात्रि / मासिक शिवरात्रि"],
  [2029,2,"महाशिवरात्रि / मासिक शिवरात्रि"]
 ]){
  const data=JSON.parse(readFileSync(new URL(`../data/festivals/${year}-${String(month).padStart(2,"0")}.json`,import.meta.url),"utf8"));
  const row=data.events.find(item=>item.title===title);
  assert.equal(row?.reviewStatus,"approved",title);
  const links=createFestivalCalendarLinks();
  links.update(data,year,month);
  const url=links.urlFor(row);
  assert.ok(url,title);
  assert.equal(new URL(url).searchParams.get("text"),title);
  assert.equal(links.urlFor({...row,reviewStatus:"needs-review"}),"");
 }
 const monthly=event("मासिक कृष्ण जन्माष्टमी","व्रत");
 const links=createFestivalCalendarLinks();
 links.update(catalogue([monthly]),2027,12);
 assert.equal(links.urlFor(monthly),"");
});

test("monthly download includes approved Shravana Mondays filed under generic vrata categories", () => {
  for (const [year, month, titles] of [
    [2026, 8, ["श्रावण सोमवार (प्रथम)"]],
    [2030, 7, ["प्रथम श्रावण सोमवार", "द्वितीय श्रावण सोमवार"]]
  ]) {
    const file = year + "-" + String(month).padStart(2, "0") + ".json";
    const data = JSON.parse(readFileSync(new URL("../data/festivals/" + file, import.meta.url)));
    const links = createFestivalCalendarLinks();
    links.update(data, year, month);
    const content = links.monthlyDownload().content.replace(/\r\n /g, "");
    for (const title of titles) assert.ok(content.includes("SUMMARY:" + title + "\r\n"), title);
  }
});

test("separate Gita Jayanti and Mokshada entries survive the December calendar export", () => {
  for (const [year, day] of [[2026,20],[2027,9]]) {
    const data = JSON.parse(readFileSync(new URL(`../data/festivals/${year}-12.json`, import.meta.url), "utf8"));
    const date = `${year}-12-${String(day).padStart(2,"0")}`;
    const matches = approvedCalendarEvents(data,year,12).filter(event => event.date === date);
    assert.equal(matches.filter(event => event.title === "मोक्षदा एकादशी").length, 1);
    assert.equal(matches.filter(event => event.title === "गीता जयंती").length, 1);
    assert.ok(!matches.some(event => /मोक्षदा.*गीता/.test(event.title)));
  }
});
test("calendar groups equivalent Hindi titles on the same date only",()=>{
 const data=catalogue([event("बड़ी एकादशी","एकादशी"),event("बड़ी  एकादशी","एकादशी"),event("बड़ी एकादशी","एकादशी","2027-12-30")]);
 assert.equal(approvedCalendarEvents(data,2027,12).length,2);
});
