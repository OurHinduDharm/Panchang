import {ensureRelatedMuhurtaFooter,generalToolPath} from "./related-muhurta-footer.mjs";
import {installBloggerContentAnchors} from "./blogger-content-links.mjs";
installBloggerContentAnchors(document);
const navigationRoot=document.querySelector("main");
if(window.parent===window){
 ensureRelatedMuhurtaFooter(navigationRoot,{currentPath:"/p/shubh-muhurat.html"});
}else{
 // The Blogger article owns general navigation when the new outer snippet is used.
 const outerOwnsNav=new URLSearchParams(location.search).get("outerNav")==="1";
 if(navigationRoot)for(const link of navigationRoot.querySelectorAll("a[href]")){
  const path=generalToolPath(link.getAttribute("href"),document.baseURI);
  if(path&&(outerOwnsNav||path==="/p/panchang-today.html"))link.remove();
 }
}
import * as Panchang from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";
import {dailyPanchakaReport} from "./shubh-panchaka-core.mjs";
import {kamyaHomaMuhurta,durationLabel} from "./shubh-homa-core.mjs";
import {publicMuhurtaDay,searchPublicMuhurta} from "./shubh-public-muhurta.mjs";
import {publicMuhurtaCategories,activitiesForCategory,publicMuhurtaBasis} from "./shubh-muhurta-categories.mjs";
const {getPanchangam,Observer}=Panchang;
import {locations} from "./annual-tara-locations.mjs";
import {searchTaraPlaces} from "./annual-tara-place-search.mjs";
import {resolveCityObserver} from "./panchang-city-observer.mjs";
import {getIsoDateInTimeZone,getWeekdayForIsoDate,addIsoCalendarDays,zonedDateTimeToUtc,getTimeZoneOffsetForLocalDay} from "./location-timezone.mjs";
import {formatMuhurtaDate} from "./shubh-muhurat-date-nav.mjs";
const $=id=>document.getElementById(id),zone="Asia/Kolkata";
const fmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,hour:"2-digit",minute:"2-digit",hour12:true});
const dayfmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,day:"numeric",month:"short"});
const time=v=>fmt.format(v)+" ("+dayfmt.format(v)+")";
const resultDateFmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,weekday:"long",day:"numeric",month:"long",year:"numeric"});
let selected=locations["pithoragarh-project-target"],token=0,calculation=0,searchController=null,engineCache=null;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
function resetOverview(){ ++calculation; $("result").replaceChildren();$("status").textContent="मुहूर्त देखने के लिए बटन दबाएँ।"; }
function invalidate(){ resetRangeResults();resetOverview(); }
function showSelected(){ $("selected").textContent=selected?.name||"सूची से शहर चुनें।";$("run").disabled=!selected; }
showSelected();
// Recalculate a previously opened single-day result, never restart a costly
// week/month/year search merely because the anchor date changed.
$("date").addEventListener("input",()=>{
 const repeatDaySearch=$("search-mode").value==="day"&&(searchController!==null||$("search-result").childElementCount>0||$("search-status").textContent.includes("दिन जाँचे"));
 const repeatOverview=$("result").childElementCount>0&&$("daily-overview").open;
 invalidate();
 if(!selected||!$("date").checkValidity())return;
 // Both panels share the selected day, but neither calculation owns the other.
 if(repeatDaySearch)$("range-form").requestSubmit();
 if(repeatOverview)$("form").requestSubmit();
});
$("city").addEventListener("input",async()=>{
 const q=$("city").value.trim(),ticket=++token;selected=null;showSelected();invalidate();$("choices").replaceChildren();
 if(q.length<2)return;
 try{
  const places=await searchTaraPlaces(q);if(ticket!==token)return;
  if(!places.length){$("choices").textContent="शहर नहीं मिला।";return}
  for(const place of places){
   const b=el("button",place.name);b.type="button";b.addEventListener("click",async()=>{
    const choice=++token;$("choices").replaceChildren();
    try{
     const resolved=await resolveCityObserver({...place,lat:place.latitude,lon:place.longitude});
     if(choice!==token)return;
     selected={...place,latitude:resolved.lat,longitude:resolved.lon,elevation:resolved.elevation,elevationStatus:resolved.elevationStatus};
     $("city").value=place.name;showSelected();invalidate();
    }catch{if(choice===token){$("choices").textContent="स्थान का विवरण उपलब्ध नहीं।";showSelected()}}
   });$("choices").append(b);
  }
 }catch{if(ticket===token)$("choices").textContent="शहर सूची अभी उपलब्ध नहीं।"}
});
const stars=["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशीर्ष","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद","उत्तराभाद्रपद","रेवती"];
const signs=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुम्भ","मीन"];
const tithiNames=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पञ्चमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा"];
const defects={mrityu:"मृत्यु पंचक",agni:"अग्नि पंचक",raja:"राज पंचक",chora:"चोर पंचक",roga:"रोग पंचक"};
function renderPanchaka(card,report){
 card.replaceChildren(el("h2","पंचक-रहित मुहूर्त"));
 if(report.status!=="calculated"){card.append(el("p","सम्पूर्ण पंचक समय उपलब्ध नहीं।"));return}
 card.append(el("p","प्रचलित तिथि, वार, नक्षत्र एवं लग्न के क्रमांक पर आधारित गणना। सूर्योदय से अगले सूर्योदय तक। यह धनिष्ठादि नक्षत्र पंचक से पृथक है।"));
 const clear=report.rows.filter(r=>r.clear),bad=report.rows.filter(r=>!r.clear);
 function row(r){
  const d=el("div");d.className="panchaka-row";
  const title=el("p",r.clear?"पंचक-रहित":defects[r.defect]);title.className=r.clear?"panchaka-clear":"panchaka-defect";
  const tithi=r.tithi===29?"अमावस्या":(r.tithi<15?"शुक्ल ":"कृष्ण ")+tithiNames[r.tithi%15];
  d.dataset.start=String(r.start);d.dataset.end=String(r.end);d.dataset.remainder=String(r.remainder);d.dataset.clear=String(r.clear);
  d.append(title,el("p",time(r.start)+" – "+time(r.end)),el("small","अवधि: "+durationLabel(r.end-r.start)+(r.end-r.start<300000?" · अल्पकालिक":"")),el("small",tithi+" · "+stars[r.nakshatra]+" · "+signs[r.lagna-1]+" लग्न"));return d;
 }
 if(!clear.length)card.append(el("p","इस दिन पंचक-रहित अंतराल नहीं मिला।"));
 for(const r of clear)card.append(row(r));
 if(bad.length){const details=el("details");details.append(el("summary","पंचक दोष के समय ("+bad.length+")"));for(const r of bad)details.append(row(r));card.append(details)}
 
}
async function newEngine(location,astronomy){
 const key=[location.latitude,location.longitude,location.elevation].join("/");
 if(engineCache?.key===key)return engineCache.engine;
 const {createMuhurtaEngine,planningTime}=await import("./muhurta-engine/index.mjs");
 const ayanamsa=typeof Panchang.getAyanamsa==="function"?Panchang.getAyanamsa:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/core/ayanamsa.js")).getAyanamsa;
 const rahu=typeof Panchang.getRahuPosition==="function"?Panchang.getRahuPosition:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/core/planetary.js")).getRahuPosition;
 const engine=createMuhurtaEngine({astronomy,panchang:{getAyanamsa:ayanamsa,getRahuPosition:rahu},observer:location,nodeModel:"Mean",timeAt:planningTime});
 engineCache={key,engine};return engine;
}
function renderPurchase(day){
 const card=el("section");card.className="card";card.id="trade-result";card.append(el("h2","वस्तु क्रय मुहूर्त"));
 if(day.status!=="calculated"){
  const message=day.reason==="bhadra-residence-opinion-unresolved"?"भद्रा-निवास के शास्त्रीय मतभेद के कारण इस दिन का पूर्ण क्रय मुहूर्त प्रमाणित नहीं है।":"क्रय मुहूर्त की गणना उपलब्ध नहीं।";
  card.append(el("p",message));return card
 }
 if(!day.windows.length)card.append(el("p","इस दिन विहित क्रय समय नहीं मिला।"));
 for(const w of day.windows){const p=el("p","क्रय — "+time(w.start)+" – "+time(w.end));p.className="panchaka-clear";card.append(p)}
 card.append(el("small","मुहूर्तचिन्तामणि 2.16; नक्षत्र, योग एवं भद्रा का संयुक्त विचार।"));return card;
}
const grahaNames={surya:"सूर्य",budha:"बुध",shukra:"शुक्र",shani:"शनि",chandra:"चन्द्र",mangala:"मंगल",guru:"गुरु",rahu:"राहु",ketu:"केतु"};
function renderHoma(card,report){
 card.replaceChildren(el("h2","काम्य हवन के मुहूर्त"));
 if(report.status!=="calculated"){card.append(el("p","हवन मुहूर्त की गणना उपलब्ध नहीं।"));return}
 card.append(el("p","मुहूर्तचिन्तामणि 2.35–36 के अनुसार अग्निवास और ग्रहमुख दोनों का संयुक्त विचार।"));
 if(!report.windows.length)card.append(el("p","इस दिन दोनों नियमों से अनुकूल समय नहीं मिला।"));
 for(const w of report.windows){const p=el("p","अनुकूल समय: "+time(w.start)+" – "+time(w.end)+" · "+durationLabel(w.end-w.start));p.className="panchaka-clear";card.append(p)}
 const details=el("details");details.append(el("summary","गणना का आधार और समय-विभाजन"));
 for(const r of report.rows){
  const row=el("div");row.className="panchaka-row";
  const h=el("p",grahaNames[r.planet]+" मुख · अग्निवास "+r.agnivasa+" — "+(r.eligible?"अनुकूल":"प्रतिकूल"));h.className=r.eligible?"panchaka-clear":"panchaka-defect";row.dataset.eligible=String(r.eligible);
  row.dataset.start=String(r.start);row.dataset.end=String(r.end);row.dataset.planet=r.planet;
  row.append(h,el("p",time(r.start)+" – "+time(r.end)),el("small","सूर्य: "+stars[r.sunNakshatra]+" · चन्द्र: "+stars[r.nakshatra]));details.append(row);
 }
 card.append(details,el("small","अग्निवास की गणना सूर्योदय की तिथि से है। संस्कार, नित्य-नैमित्तिक तथा वैष्णव होम में अग्निवास का यह नियम लागू नहीं होता।"));
}
$("form").addEventListener("submit",async e=>{
 e.preventDefault();resetOverview();if(!selected)return;
 const ticket=calculation;
 try{
  const {latitude,longitude,elevation}=selected;
  if(![latitude,longitude,elevation].every(Number.isFinite)||selected.elevationStatus==="unknown")throw Error("observer");
  const observer=new Observer(latitude,longitude,elevation),date=$("date").value;
  const calc=d=>{const at=zonedDateTimeToUtc(d,12,0,zone);return getPanchangam(at,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(at,zone),calendarType:"purnimanta"})};
  const p=calc(date),q=calc(addIsoCalendarDays(date,1));
  $("status").textContent=selected.name+" · "+formatMuhurtaDate(date)+" · भारतीय मानक समय";
  const card=el("section");card.className="card";card.id="panchaka-result";card.append(el("h2","पंचक-रहित मुहूर्त"),el("p","समय की गणना हो रही है।"));$("result").append(card);
  try{
   const [astronomy,{createMuhurtaIntervalProvider}]=await Promise.all([import("https://esm.sh/astronomy-engine@2.1.19"),import("./muhurta-intervals.mjs")]);
   const ayanamsa=typeof Panchang.getAyanamsa==="function"?Panchang.getAyanamsa:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/core/ayanamsa.js")).getAyanamsa;
   if(ticket!==calculation)return;
   const intervalProvider=createMuhurtaIntervalProvider({astronomy,ayanamsa,latitude,longitude});
   const report=dailyPanchakaReport({date,sunrise:p?.sunrise==null?NaN:+new Date(p.sunrise),nextSunrise:q?.sunrise==null?NaN:+new Date(q.sunrise),intervalProvider});
   renderPanchaka(card,report);
   const homa=el("section");homa.className="card";homa.id="homa-result";$("result").append(homa);
   try{
    const start=+new Date(p.sunrise),end=+new Date(q.sunrise);
    const intervals=intervalProvider({start,end,fields:["sunNakshatras","nakshatras"]});
    renderHoma(homa,kamyaHomaMuhurta({start,end,...intervals,sunriseTithi:report.status==="calculated"?report.rows[0].tithi:undefined,weekday:getWeekdayForIsoDate(date)}));
   }catch{renderHoma(homa,{status:"unavailable"})}
   try{
    const engine=await newEngine({latitude,longitude,elevation},astronomy);
    if(ticket===calculation)$("result").append(renderPurchase(publicMuhurtaDay(engine,date,"buy")));
   }catch{if(ticket===calculation)$("result").append(renderPurchase({status:"unavailable"}))}

  }catch{if(ticket===calculation)renderPanchaka(card,{status:"unavailable"})}
 }catch{$("status").textContent="गणना उपलब्ध नहीं। स्थान और दिनांक जाँचें।"}
});
$("status").textContent="मुहूर्त देखने के लिए बटन दबाएँ।";

$("search-cancel").addEventListener("click",()=>{
 if(!searchController)return;
 searchController.abort();searchController=null;
 $("search-cancel").hidden=true;
 $("search-status").textContent="खोज रोक दी गई।";
});
function resetRangeResults(){
 searchController?.abort();searchController=null;
 $("search-cancel").hidden=true;
 $("search-result").replaceChildren();$("search-status").textContent="";
}
const categories=publicMuhurtaCategories();
let currentCategory=null;
function selectCategory(category){
 if(currentCategory===category)return;
 currentCategory=category;resetRangeResults();
 for(const button of $("muhurta-categories").querySelectorAll("button")){
  button.setAttribute("aria-pressed",String(button.dataset.category===category));
 }
 const select=$("search-activity");
 select.replaceChildren();
 for(const item of activitiesForCategory(category)){
  const option=el("option",item.label);option.value=item.id;select.append(option);
 }
}
for(const category of categories){
 const button=el("button",category.label);button.type="button";
 button.dataset.category=category.id;button.setAttribute("aria-pressed","false");
 button.addEventListener("click",()=>selectCategory(category.id));
 $("muhurta-categories").append(button);
}
if(categories.length)selectCategory(categories[0].id);
$("search-activity").addEventListener("change",resetRangeResults);
$("search-mode").addEventListener("change",resetRangeResults);
function renderRangeWindows(output,rows,activity,locationName){
 const heading=el("h3",$("search-activity").selectedOptions[0]?.textContent||activity);
 heading.className="result-heading";output.append(heading);
 const context=el("p",locationName+" · भारतीय मानक समय · "+rows.length+" अनुकूल समय");
 context.className="result-context";output.append(context);
 const basis=publicMuhurtaBasis(activity);
 if(basis){
  const note=el("p","शास्त्रीय आधार: "+basis.source+" — "+basis.summary);
  note.className="result-context";output.append(note);
 }
 const scope=el("small","ये अंतराल केवल चुने हुए कर्म के स्वीकृत स्रोत-नियमों के अनुसार हैं; इन्हें सभी संस्कारों या व्यक्तिगत जन्मपत्रिका का सार्वभौमिक मुहूर्त न मानें।");
 scope.className="result-context";output.append(scope);
 const groups=[];
 for(const w of rows){
  const date=getIsoDateInTimeZone(w.start,zone);
  let group=groups.at(-1);
  if(group?.date!==date){group={date,rows:[]};groups.push(group)}
  group.rows.push(w);
 }
 let offset=0;
 const more=el("button","और दिन देखें");more.type="button";more.id="search-more";
 function appendBatch(){
  for(const group of groups.slice(offset,offset+14)){
   const section=el("section");section.className="result-day";
   section.append(el("h3",resultDateFmt.format(group.rows[0].start)));
   for(const w of group.rows){
    const slot=el("div");slot.className="result-slot";
    slot.append(el("p",fmt.format(w.start)+" – "+fmt.format(w.end)),el("small","अवधि: "+durationLabel(w.end-w.start)));
    section.append(slot);
   }
   output.insertBefore(section,more);
  }
  offset=Math.min(offset+14,groups.length);
  more.hidden=offset>=groups.length;
  if(!more.hidden)more.textContent="और दिन देखें ("+(groups.length-offset)+" शेष)";
 }
 more.addEventListener("click",appendBatch);output.append(more);appendBatch();
}
$("range-form").addEventListener("submit",async e=>{
 e.preventDefault();resetRangeResults();
 const output=$("search-result"),status=$("search-status");
 if(!selected){status.textContent="पहले कार्य का स्थान चुनें।";return}
 if(!$("date").checkValidity()){status.textContent="2026 से 2040 के बीच मान्य दिनांक चुनें।";$("date").reportValidity();return}
 const date=$("date").value,activity=$("search-activity").value,mode=$("search-mode").value;
 const location={latitude:selected.latitude,longitude:selected.longitude,elevation:selected.elevation},locationName=selected.name;
 if(!Object.values(location).every(Number.isFinite)||selected.elevationStatus==="unknown"){status.textContent="स्थान की ऊँचाई उपलब्ध नहीं।";return}
 const max="2040-12-31",next=mode==="next";
 let range={mode,date},after=null;
 if(next){const today=getIsoDateInTimeZone(new Date(),zone),from=date<today?today:date;
  if(from>max){status.textContent="स्वीकृत वर्ष सीमा समाप्त।";return}
  const to=addIsoCalendarDays(from,365);range={mode:"custom",from,to:to>max?max:to};after=Math.max(Date.now(),Date.parse(from+"T00:00:00+05:30"));
 }
 const controller=new AbortController();searchController=controller;
 status.textContent="मुहूर्त खोजे जा रहे हैं…";$("search-cancel").hidden=false;
 try{
  const astronomy=await import("https://esm.sh/astronomy-engine@2.1.19"),engine=await newEngine(location,astronomy);
  if(controller.signal.aborted)return;
  const result=await searchPublicMuhurta({engine,activity,range,after,firstOnly:next,signal:controller.signal,yieldControl:()=>new Promise(r=>setTimeout(r,0)),onProgress:({scanned,total})=>{if(searchController===controller)status.textContent=scanned+" / "+total+" दिन जाँचे"}});
  if(searchController!==controller||controller.signal.aborted)return;
  const rows=next?(result.next?[result.next]:[]):result.matches;
  if(!rows.length){
   const message=result.status!=="partial"?"चयनित अवधि में अनुकूल समय नहीं मिला।":
    next?"कुछ दिनों की गणना या स्रोत-निर्णय अधूरे हैं; निकटतम समय निश्चित नहीं।":
    mode==="day"?"चयनित दिन का पूर्ण परिणाम उपलब्ध नहीं; अनुकूल समय का निष्कर्ष निश्चित नहीं।":
    "चयनित अवधि के कुछ दिन अनुपलब्ध हैं; पूरी अवधि का निष्कर्ष निश्चित नहीं।";
   output.append(el("p",message));
  }
  if(rows.length)renderRangeWindows(output,rows,activity,locationName);
  if(result.bhadraUnresolvedDates?.length){
   const details=el("details");details.id="bhadra-unresolved-days";
   details.append(el("summary","भद्रा-निवास का शास्त्रीय मतभेद ("+result.bhadraUnresolvedDates.length+" दिन)"),
    el("p","इन दिनों का पूर्ण क्रय मुहूर्त प्रमाणित नहीं है। इन्हें अनुकूल समय न मिलने के रूप में न पढ़ें।"));
   const list=el("ul");for(const d of result.bhadraUnresolvedDates)list.append(el("li",formatMuhurtaDate(d)));
   details.append(list);output.append(details);
  }
  status.textContent=(mode==="day"?formatMuhurtaDate(date)+" · ":"")+result.scanned+" दिन जाँचे"+(result.unavailableDates.length?" · "+result.unavailableDates.length+" दिन अनुपलब्ध":"");
 }catch(error){if(searchController===controller)status.textContent=error?.name==="AbortError"?"खोज रोक दी गई।":"गणना उपलब्ध नहीं।"}
 finally{if(searchController===controller){$("search-cancel").hidden=true;searchController=null}}
});
// The independent Mahapata module manages iframe sizing for the whole page.
