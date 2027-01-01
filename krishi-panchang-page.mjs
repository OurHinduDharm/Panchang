import {ensureRelatedMuhurtaFooter,generalToolPath} from "./related-muhurta-footer.mjs";
const navigationRoot=document.querySelector("main");
if(window.parent===window){
 ensureRelatedMuhurtaFooter(navigationRoot,{currentPath:"/p/krishi-panchang.html"});
}else{
 // The Blogger article owns general navigation when the new outer snippet is used.
 const outerOwnsNav=new URLSearchParams(location.search).get("outerNav")==="1";
 if(navigationRoot)for(const link of navigationRoot.querySelectorAll("a[href]")){
  const path=generalToolPath(link.getAttribute("href"),document.baseURI);
  if(path&&(outerOwnsNav||path==="/p/shubh-muhurat.html"))link.remove();
 }
}
import * as Panchang from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";
import * as astronomy from "https://esm.sh/astronomy-engine@2.1.19";
import {locations} from "./annual-tara-locations.mjs";
import {searchTaraPlaces} from "./annual-tara-place-search.mjs";
import {resolveCityObserver} from "./panchang-city-observer.mjs";
import {getIsoDateInTimeZone,addIsoCalendarDays,zonedDateTimeToUtc,getTimeZoneOffsetForLocalDay,getWeekdayForIsoDate} from "./location-timezone.mjs";
import {createMuhurtaIntervalProvider} from "./muhurta-intervals.mjs";
import {muhurtaSearchDates,selectedAgniDay,searchMuhurtaRange} from "./muhurta-range-search.mjs";
import {agricultureSourceFields} from "./agriculture-source-profiles.mjs";
import {krishiCategories} from "./krishi-panchang-categories.mjs";
import {karanaName} from "./krishi-panchang-labels.mjs";
import {agricultureSourceDay} from "./agriculture-source-intervals.mjs";
import {folkProfiles,folkDay} from "./krishi-lokmat.mjs";
const $=id=>document.getElementById(id),zone="Asia/Kolkata";
const fmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,hour:"2-digit",minute:"2-digit",hour12:true});
const dayfmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,weekday:"long",day:"numeric",month:"long",year:"numeric"});
const dateLabel=d=>dayfmt.format(new Date(d+"T12:00:00+05:30"));
const shortDayfmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,day:"numeric",month:"long",year:"numeric"});
const shortDate=d=>shortDayfmt.format(new Date(d+"T12:00:00+05:30"));
const dateRangeLabel=({from,to})=>from===to?shortDate(from):shortDate(from)+" से "+shortDate(to);
const practicalNote="शास्त्रीय गणना के साथ वास्तविक कृषि कार्य से पहले स्थानीय मौसम, वर्षा, मिट्टी की नमी, सिंचाई और फसल की अवस्था का ध्यान रखें।";
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const stars=["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशीर्ष","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद","उत्तराभाद्रपद","रेवती"];
const rashis=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुम्भ","मीन"];
const tithis=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पञ्चमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा"];
const weekdays=["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];
const lunarMonths=["चैत्र","वैशाख","ज्येष्ठ","आषाढ़","श्रावण","भाद्रपद","आश्विन","कार्तिक","मार्गशीर्ष","पौष","माघ","फाल्गुन"];
const yogaNames=["विष्कम्भ","प्रीति","आयुष्मान","सौभाग्य","शोभन","अतिगण्ड","सुकर्मा","धृति","शूल","गण्ड","वृद्धि","ध्रुव","व्याघात","हर्षण","वज्र","सिद्धि","व्यतीपात","वरीयान","परिघ","शिव","सिद्ध","साध्य","शुभ","शुक्ल","ब्रह्म","ऐन्द्र","वैधृति"];
let selected=locations["pithoragarh-project-target"],token=0,controller=null;
function showSelected(){ $("selected").textContent=selected?.name||"सूची से शहर चुनें।"; }
function setBusy(){showSelected();$("cancel").hidden=!controller;$("result").setAttribute("aria-busy",String(!!controller))}
let folkIndex=0;
const folkEntries=Object.entries(folkProfiles);
function renderFolkSaying(){
 const [,profile]=folkEntries[folkIndex],record=profile.sourceRecord,root=$("folk-card");
 root.textContent="";
 const title=el("h3",profile.title),quote=el("p","“"+profile.originalText+"”"),meaning=el("p",profile.meaning);
 quote.className="folk-quote";meaning.className="folk-meaning";
 const sourceText=record.compiler==="William Crooke"?"स्रोत: William Crooke, "+record.work+" ("+record.year+"), ‘Adra’ प्रविष्टि।":"संग्रह: "+record.compiler+" सम्पादित ‘"+record.work+"’ ("+record.year+")।";
 const source=el("p",sourceText);source.className="folk-source";
 root.append(title,quote,meaning,source);
 $("folk-position").textContent="कहावत "+(folkIndex+1)+" / "+folkEntries.length;
 $("folk-prev").disabled=folkIndex===0;$("folk-next").disabled=folkIndex===folkEntries.length-1;
}
function moveFolkSaying(direction){const next=folkIndex+direction;if(next<0||next>=folkEntries.length)return;folkSearchToken++;for(const id of ["folk-find-prev","folk-find-next"])$(id).disabled=false;$("folk-occurrence").replaceChildren();$("folk-search-status").textContent="संयोग खोजने के लिए अगला या पिछला बटन दबाएँ।";folkIndex=next;renderFolkSaying()}

let folkSearchToken=0;
const folkMinDate="2026-01-01",folkMaxDate="2050-12-31";
const masaOrder=["Chaitra","Vaishakha","Jyeshtha","Ashadha","Shravana","Bhadrapada","Ashwin","Kartika","Margashirsha","Pausha","Magha","Phalguna"];
function folkResultRow(w,date,profile){
 const row=el("div");row.className="result-row";
 row.append(el("h3",dateLabel(date)));
 const time=el("p",fmt.format(w.start)+" – "+fmt.format(w.end));time.className="result-time";row.append(time);
 const detail=[];
 if(w.tithi!=null)detail.push("शुक्ल "+tithis[w.tithi%15]);
 if(w.nakshatra!=null)detail.push(stars[w.nakshatra]);
 if(w.masaIndex!=null)detail.push(lunarMonths[w.masaIndex]+" मास");
 if(w.weekday!=null)detail.push(weekdays[w.weekday]);
 if(w.crop)detail.push(w.crop+" की "+(w.activity||"कटाई")+" का लोक-संकेत");
 if(w.solarSign!=null)detail.push("सूर्य "+rashis[w.solarSign]+" राशि में");
 if(detail.length)row.append(el("p",detail.join(" · ")));
 return row;
}
async function searchFolkOccurrence(direction){
 const profile=folkEntries[folkIndex]?.[1];
 if(!profile||!selected)return;
 const token=++folkSearchToken,buttonIds=["folk-find-prev","folk-find-next"];
 for(const id of buttonIds)$(id).disabled=true;
 $("folk-occurrence").replaceChildren();
 $("folk-search-status").textContent=direction==="next"?"अगला वास्तविक संयोग खोजा जा रहा है…":"पिछला वास्तविक संयोग खोजा जा रहा है…";
 try{
  const {latitude,longitude,elevation}=selected;
  if(![latitude,longitude,elevation].every(Number.isFinite)||selected.elevationStatus==="unknown")throw Error("observer");
  const observer=new Panchang.Observer(latitude,longitude,elevation);
  const ayanamsa=typeof Panchang.getAyanamsa==="function"?Panchang.getAyanamsa:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/ephemeris/ayanamsa.js")).getAyanamsa;
  const provider=createMuhurtaIntervalProvider({astronomy,ayanamsa,latitude,longitude});
  const fields=profile.fields;
  const now=Date.now(),today=getIsoDateInTimeZone(now,zone);
  let date=direction==="next"?(today<folkMinDate?folkMinDate:today):(today>folkMaxDate?folkMaxDate:today);
  const targetCount=profile.panchangBasis.type==="nakshatra-crop-pairs"?6:1;
  let scanned=0,unavailable=0,found=[];
  while(date>=folkMinDate&&date<=folkMaxDate&&found.length<targetCount){
   if(token!==folkSearchToken)return;
   const at=zonedDateTimeToUtc(date,12,0,zone);
   let day=null;
   // A few Panchang releases can return an incomplete sunrise/sunset payload
   // for an otherwise valid local date. Retry the same civil date at alternate
   // anchors before treating it as unavailable.
   for(const hour of [12,6,18]){
    try{
     const anchor=zonedDateTimeToUtc(date,hour,0,zone);
     const p=Panchang.getPanchangam(anchor,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(anchor,zone),calendarType:"purnimanta"});
     const sunrise=p?.sunrise==null?NaN:+new Date(p.sunrise),sunset=p?.sunset==null?NaN:+new Date(p.sunset);
     if(!Number.isSafeInteger(sunrise)||!Number.isSafeInteger(sunset)||sunrise>=sunset)continue;
     const intervals=provider({start:sunrise,end:sunset,fields});
     const masaName=p?.masa?.name;
     const masaIndex=masaOrder.indexOf(masaName);
     const masa=masaIndex<0?null:{index:masaIndex,isAdhika:!!p.masa.isAdhika};
     day=folkDay({activity:folkEntries[folkIndex][0],date,sunrise,sunset,intervals,masa});
     if(day)break;
    }catch(error){day=null}
   }
   if(day){
    const windows=day.windows
     .filter(w=>direction==="next"?w.end>now:w.end<=now)
     .sort((a,b)=>direction==="next"?a.start-b.start:b.start-a.start);
    for(const window of windows){
     found.push({date,window});
     if(found.length>=targetCount)break;
    }
   }
   if(!day)unavailable++;
   scanned++;
   if(scanned%4===0){
    $("folk-search-status").textContent="खोज जारी है… "+scanned+" दिन जाँचे";
    await new Promise(resolve=>setTimeout(resolve,0));
   }
   date=addIsoCalendarDays(date,direction==="next"?1:-1);
  }
  if(token!==folkSearchToken)return;
  if(found.length){
   for(const match of found)$("folk-occurrence").append(folkResultRow(match.window,match.date,profile));
   const label=targetCount>1?(direction==="next"?"अगले ":"पिछले ")+found.length+" संयोग":"एक "+(direction==="next"?"अगला":"पिछला")+" संयोग";
   $("folk-search-status").textContent=(unavailable
    ?"उपलब्ध गणना में मिले "+found.length+" संयोग · कुछ तिथियों की गणना न मिलने से निकटतम होने की पुष्टि नहीं"
    :label)+" · "+selected.name;
  }else{
   $("folk-search-status").textContent=unavailable
    ?"खोज-सीमा में कुछ दिनों की गणना उपलब्ध नहीं रही; इसलिए निकटतम संयोग की पुष्टि नहीं हो सकी।"
    :"उपलब्ध गणना-सीमा "+(direction==="next"?"के अंत तक":"के आरम्भ तक")+" कोई संयोग नहीं मिला।";
  }
 }catch(error){
  if(token===folkSearchToken)$("folk-search-status").textContent="स्थान या पंचांग गणना उपलब्ध नहीं; संयोग की पुष्टि नहीं हो सकी।";
 }finally{
  if(token===folkSearchToken)for(const id of buttonIds)$(id).disabled=false;
 }
}
$("folk-find-next").addEventListener("click",()=>searchFolkOccurrence("next"));
$("folk-find-prev").addEventListener("click",()=>searchFolkOccurrence("prev"));

$("folk-prev").addEventListener("click",()=>moveFolkSaying(-1));
$("folk-next").addEventListener("click",()=>moveFolkSaying(1));
function updateModeAvailability(){
 const next=$("mode").querySelector('option[value="next"]');
 const activity=$("activity").value, noNext=activity==="all"||activity==="mushtiGathering";
 next.disabled=noNext;
 next.textContent=noNext?"निकटतम अनुकूल समय (एक उपयुक्त कार्य चुनें)":"निकटतम अनुकूल समय";
 if(noNext&&$("mode").value==="next"){$("mode").value="day";updateMode()}
}
$("activity").addEventListener("change",()=>{updateModeAvailability();$("form").requestSubmit()});
function invalidate(){
 if(controller){controller.abort();controller=null}
 $("result").replaceChildren();$("favorable-controls").hidden=true;$("status").textContent="कृषि कार्य चुनें; परिणाम स्वतः दिखाई देंगे।";setBusy();
}
const today=getIsoDateInTimeZone(new Date(),zone);
$("date").value=today<"2026-01-01"?"2026-01-01":today>"2040-12-31"?"2040-12-31":today;
$("from").value=$("date").value;$("to").value=$("date").value;
function updateMode(){
 const custom=$("mode").value==="custom";
 $("date-wrap").hidden=custom;$("date").disabled=custom;
 $("custom-wrap").hidden=!custom;
 for(const id of ["from","to"]){$(id).disabled=!custom;$(id).required=custom}
 $("date-label").textContent=({month:"इस मास की कोई दिनांक चुनें",year:"इस वर्ष की कोई दिनांक चुनें",week:"आरम्भ दिनांक",next:"इस दिनांक से खोजें"})[$("mode").value]||"दिनांक";
 invalidate();
}
$("mode").addEventListener("change",()=>{updateMode();$("form").requestSubmit()});
// Date navigation dispatches an input event; recalculate on that event as well as manual date changes.
$("date").addEventListener("input",()=>$("form").requestSubmit());
// Native constraint validation suppresses submit for an empty/out-of-range date.
// Clear previous results and abort pending calculations even when submit never fires.
$("form").addEventListener("invalid",e=>{
 if(!["date","from","to"].includes(e.target.id))return;
 invalidate();
 $("status").textContent="कृपया मान्य दिनांक चुनें (2026 से 2040)।";
},true);
// Keep custom-range recalculation on committed changes. Validate as the
// user edits too, so an incomplete date cannot leave stale results visible.
for(const id of ["from","to"])$(id).addEventListener("input",()=>$("form").checkValidity());
for(const id of ["from","to"])$(id).addEventListener("change",()=>$("form").requestSubmit());
$("cancel").addEventListener("click",()=>{invalidate();$("status").textContent="खोज रोक दी गई।"});
$("city").addEventListener("input",async()=>{
 const q=$("city").value.trim(),ticket=++token;folkSearchToken++;for(const id of ["folk-find-prev","folk-find-next"])$(id).disabled=false;$("folk-occurrence").replaceChildren();$("folk-search-status").textContent="स्थान बदलने के बाद संयोग फिर से खोजें।";selected=null;invalidate();$("choices").replaceChildren();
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
     $("city").value=place.name;$("form").requestSubmit();
    }catch{if(choice===token){$("choices").textContent="स्थान का विवरण उपलब्ध नहीं।";showSelected()}}
   });$("choices").append(b);
  }
 }catch{if(ticket===token)$("choices").textContent="शहर सूची अभी उपलब्ध नहीं।"}
});
function resultRow(w,heading,{showDate=true}={}){
 const row=el("div");row.className="result-row";
 if(showDate){const date=el("h3",dateLabel(w.date));date.className="result-date";row.append(date)}
 if(heading)row.append(el("p",heading));
 const time=el("p",fmt.format(w.start)+" – "+fmt.format(w.end));time.className="result-time";row.append(time);
 const info=[weekdays[getWeekdayForIsoDate(w.date)]];
 if(w.masaIndex!=null)info.push(lunarMonths[w.masaIndex]+" मास");
 if(w.nakshatra!=null)info.push((w.solar?"सूर्य का ":"")+stars[w.nakshatra]+" नक्षत्र");
 if(w.crop)info.push(w.crop+" की बुवाई का लोक-संकेत");
 if(w.tithi!=null)info.push((w.tithi<15?"शुक्ल ":"कृष्ण ")+(w.tithi===29?"अमावस्या":tithis[w.tithi%15]));
 if(w.lagna!=null)info.push(rashis[w.lagna-1]+" लग्न");
 if(w.solarSign!=null)info.push("सूर्य "+rashis[w.solarSign]+" राशि में · "+w.crop+" की कटाई का लोक-संकेत");
 if(w.yoga!=null)info.push(yogaNames[w.yoga]+" योग");
 if(w.karanaHalf!=null)info.push(karanaName(w.karanaHalf)+" करण");
 const detail=el("small",info.join(" · "));row.append(detail);return row;
}
function card(title){const c=el("section");c.className="card";c.append(el("h2",title));return c}
function disclosure(title){const d=el("details");d.append(el("summary",title));return d}
// Keep annual results readable on small screens; all calculated rows remain accessible.
function appendPagedRows(container,rows,renderRow){
 const batchSize=12,byDate=new Map();
 for(const row of rows){
  if(!byDate.has(row.date))byDate.set(row.date,[]);
  byDate.get(row.date).push(row);
 }
 const groups=[...byDate.entries()];
 let offset=0;
 const more=el("button");more.type="button";more.className="result-more";
 const appendBatch=()=>{
  const fragment=document.createDocumentFragment();
  for(const [date,dayRows] of groups.slice(offset,offset+batchSize)){
   const group=el("section");group.className="result-day";group.dataset.date=date;
   const heading=el("h3",dateLabel(date));heading.className="result-date";group.append(heading);
   for(const row of dayRows)group.append(renderRow(row));
   fragment.append(group);
  }
  offset=Math.min(offset+batchSize,groups.length);
  container.insertBefore(fragment,more);
  more.hidden=offset>=groups.length;
  more.textContent="और दिन देखें ("+(groups.length-offset)+" शेष)";
 };
 more.addEventListener("click",appendBatch);
 container.append(more);appendBatch();
}
const sourceResult=(sourceResults,entry)=>sourceResults.find(x=>x.entry.id===entry.id)?.result;
function categoryHasMatch(sourceResults,category){
 return category.sources.some(entry=>entry.kind!=="prohibition"&&sourceResult(sourceResults,entry)?.matches.length>0);
}
function compactStatus(sourceResults,category){
 const labels=[];
 const results=category.sources.map(entry=>sourceResult(sourceResults,entry));
 if(category.sources.every(entry=>entry.kind==="prohibition"))labels.push("केवल निषिद्ध काल का नियम");
 else if(results.every(r=>!r||r.unavailableDates.length===r.scanned))labels.push("अनुकूल समय का निर्णय नहीं हो सका");
 else labels.push("उपलब्ध गणना में अनुकूल समय नहीं मिला");
 const prohibited=results.reduce((n,r)=>n+(r?.prohibitions.length||0),0);
 if(prohibited)labels.push(prohibited+" निषिद्ध अंतराल");
 if(results.some(r=>!r||r.unavailableDates.length))labels.push("गणना अनुपलब्ध");
 return labels.join(" · ");
}
function applyFavorableFilter(){
 const filter=$("only-favorable"),sections=[...$("result").querySelectorAll("[data-activity]")];
 for(const section of sections)section.hidden=filter.checked&&section.dataset.favorable==="false";
 const hidden=sections.filter(section=>section.hidden).length;
 $("filter-notice").hidden=hidden===0;
 $("filter-notice").textContent=hidden?hidden+" कार्य छिपाए गए हैं (निषिद्ध अथवा अनुपलब्ध परिणाम सहित); सभी विवरण देखने के लिए फ़िल्टर हटाएँ। अन्य समय को स्वतः शुभ न मानें।":"";
}
function addDayShare(root,categoryEntries,sourceResults,date,locationLabel,solarLabel){
 const lines=["भारतीय कृषि पंचांग",locationLabel+" · "+dateLabel(date)+" · भारतीय मानक समय",solarLabel];
 for(const [,category] of categoryEntries){
  lines.push("",category.title);
  for(const entry of category.sources){
   const r=sourceResult(sourceResults,entry);
   lines.push(entry.title+" के अनुसार:");
   if(!r){lines.push("गणना उपलब्ध नहीं।");continue}
   if(entry.kind!=="prohibition"){
    if(r.matches.length)for(const w of r.matches)lines.push("अनुकूल: "+fmt.format(w.start)+" – "+fmt.format(w.end));
    else lines.push(r.unavailableDates.length===r.scanned?"अनुकूल समय का निर्णय नहीं हो सका।":"उपलब्ध गणना में अनुकूल समय नहीं मिला।");
   }else lines.push("केवल निषिद्ध काल का नियम; शेष समय स्वतः शुभ नहीं।");
   for(const w of r.prohibitions)lines.push("स्पष्ट निषेध: "+fmt.format(w.start)+" – "+fmt.format(w.end));
   if(r.unavailableDates.length)lines.push("गणना उपलब्ध नहीं — "+r.unavailableDates.length+" दिन।");
  }
 }
 lines.push("",practicalNote,"https://ourhindudharm.blogspot.com/p/krishi-panchang.html");
 const shareText=lines.join("\n");
 const details=disclosure("दिन का परिणाम कॉपी / शेयर करें");
 details.className="card day-share";
 const area=el("textarea");area.readOnly=true;area.rows=5;area.value=shareText;area.setAttribute("aria-label","शेयर करने के लिए पूरे दिन का परिणाम");
 const status=el("p");status.setAttribute("role","status");status.className="muted";
 const copy=el("button","परिणाम कॉपी करें");copy.type="button";
 copy.addEventListener("click",async()=>{
  try{
   if(!navigator.clipboard?.writeText)throw Error("clipboard unavailable");
   await navigator.clipboard.writeText(shareText);
   status.textContent="परिणाम कॉपी हो गया।";
  }catch{
   area.focus();area.select();
   status.textContent="स्वतः कॉपी उपलब्ध नहीं। ऊपर चुने हुए पाठ को कॉपी करें।";
  }
 });
 const whatsapp=el("a","WhatsApp पर शेयर करें");
 whatsapp.href="https://wa.me/?text="+encodeURIComponent(shareText);
 whatsapp.target="_blank";whatsapp.rel="noopener noreferrer";whatsapp.className="share-link";
 const controls=el("div");controls.className="share-controls";controls.append(copy,whatsapp);
 details.append(el("p","सभी चुने हुए ग्रंथों के परिणाम, निषेध और अनुपलब्ध गणना सहित।"),area,controls,status);
 root.append(details);
}
function renderCategory(sourceResults,category,firstOnly,{activityId,all=false,day=false}={}){
 const root=$("result"),heading=card(category.title+" — ग्रंथानुसार परिणाम");
 heading.dataset.activity=activityId;
 heading.id="krishi-activity-"+activityId;
 heading.tabIndex=-1;
 const favorable=categoryHasMatch(sourceResults,category);
 heading.dataset.favorable=String(favorable);
 let collapsed=null;
 if(all&&!favorable){
  heading.classList.add("compact-activity");
  collapsed=disclosure(category.title+" — "+compactStatus(sourceResults,category));
  heading.replaceChildren(collapsed);
 }
 if(!all)heading.append(el("p","एक ही स्थान और समयावधि के लिए प्रत्येक ग्रंथ का नियम अलग-अलग जाँचा गया है।"));
 root.append(heading);
 const container=all?(collapsed||heading):root;
 for(const entry of category.sources){
  const c=all?el("section"):card(entry.title+" के अनुसार");
  c.dataset.source=entry.id;
  if(all){c.className="all-activity-source";c.append(el("h3",entry.title+" के अनुसार"))}
  const sourceInfo=all?disclosure("ग्रंथ-संदर्भ एवं नियम"):c;
  if(all){sourceInfo.className="source-proof";c.append(sourceInfo)}
  const proof=el("p","ग्रंथ-संदर्भ — "+entry.reference);proof.className="muted";sourceInfo.append(proof);
  if(entry.verse)sourceInfo.append(el("p","“"+entry.verse+"”"));
  if(entry.meaning)sourceInfo.append(el("p",entry.meaning));
  if(entry.scope){const scope=el("p",entry.scope);scope.className="muted";sourceInfo.append(scope);}
  const item=sourceResults.find(x=>x.entry.id===entry.id);
  if(!item){c.append(el("p","इस ग्रंथ के लिए गणना उपलब्ध नहीं।"));container.append(c);continue;}
  const r=item.result;
  if(entry.kind==="prohibition"){
   const count=el("p",r.prohibitions.length+" निषिद्ध अंतराल · "+r.scanned+" दिन जाँचे"+(r.unavailableDates.length?" · "+r.unavailableDates.length+" दिन की गणना उपलब्ध नहीं":""));
   if(all)count.className=r.prohibitions.length?"prohibited":r.unavailableDates.length?"unresolved":"not-specified";
   c.append(count);
   if(r.prohibitions.length){
    const d=disclosure("ग्रंथ में स्पष्ट निषिद्ध काल — "+r.prohibitions.length+" अंतराल");
    d.classList.add("prohibition-disclosure");
    const reasons={weekday:"वार",tithi:"तिथि",yoga:"योग",karana:"करण"};
    appendPagedRows(d,r.prohibitions,w=>resultRow(w,w.prohibited?.map(k=>reasons[k]||k).join(" एवं ")+" का स्पष्ट निषेध",{showDate:false}));
    c.append(d);
   }else c.append(el("p",r.unavailableDates.length===r.scanned?"किसी दिन की गणना उपलब्ध नहीं; निषेध का निर्णय नहीं हो सका। यह श्लोक केवल उक्त निषिद्ध योगों का निर्देश देता है; अन्य समय का विचार संबंधित कृषि-मुहूर्त से करें।":r.status==="partial"?"उपलब्ध दिनों में श्लोक 133 के निषेध-योग नहीं मिले; कुछ दिनों की गणना उपलब्ध नहीं। यह श्लोक केवल उक्त निषिद्ध योगों का निर्देश देता है; अन्य समय का विचार संबंधित कृषि-मुहूर्त से करें।":"इस अवधि में श्लोक 133 के निषेध-योग नहीं मिले। यह श्लोक केवल उक्त निषिद्ध योगों का निर्देश देता है; अन्य समय का विचार संबंधित कृषि-मुहूर्त से करें।"));
   if(r.unavailableDates.length){
    const d=disclosure("गणना उपलब्ध नहीं — "+r.unavailableDates.length+" दिन");
    for(const date of r.unavailableDates)d.append(el("p",dateLabel(date)));
    c.append(d);
   }
   container.append(c);continue;
  }
  if(firstOnly){
   if(r.nextStatus==="found")c.append(resultRow(r.next,r.next.phase==="active"?"अभी अनुकूल अंतराल चल रहा है":"आगामी अनुकूल अंतराल"));
   else c.append(el("p",r.nextStatus==="unresolved"?"पहले की किसी दिनांक की गणना उपलब्ध नहीं; निकटतम समय की पुष्टि नहीं हो सकी।":"खोजी गई अवधि में इस ग्रंथ का अनुकूल समय नहीं मिला।"));
  }else{
   const count=el("p",r.matches.length+" अनुकूल अंतराल · "+r.scanned+" दिन जाँचे");
   if(all)count.className=r.matches.length?"prescribed":r.unavailableDates.length?"unresolved":"not-specified";
   c.append(count);
   if(r.matches.length){
    if(all&&day)for(const w of r.matches)c.append(resultRow(w,null,{showDate:false}));
    else appendPagedRows(c,r.matches,w=>resultRow(w,null,{showDate:false}));
   }
   else c.append(el("p",r.unavailableDates.length===r.scanned?"किसी दिन की गणना उपलब्ध नहीं; अनुकूल समय का निर्णय नहीं हो सका।":r.status==="partial"?"कुछ दिनों की गणना उपलब्ध नहीं; उपलब्ध गणना में अनुकूल अंतराल नहीं मिला।":"इस अवधि में इस ग्रंथ के नियम का अनुकूल समय नहीं मिला।"));
   if(r.prohibitions.length){
    const d=disclosure("ग्रंथ में स्पष्ट निषिद्ध काल — "+r.prohibitions.length+" अंतराल");
    d.classList.add("prohibition-disclosure");
    const reasons={weekday:"वार",nakshatra:"नक्षत्र",tithi:"तिथि",lagna:"लग्न"};
    appendPagedRows(d,r.prohibitions,w=>resultRow(w,w.prohibited?.length?w.prohibited.map(k=>reasons[k]||k).join(" एवं ")+" का स्पष्ट निषेध":"ग्रंथ में स्पष्ट निषेध",{showDate:false}));
    c.append(d);
   }
  }
  if(r.unavailableDates.length){
   const d=disclosure("गणना उपलब्ध नहीं — "+r.unavailableDates.length+" दिन");
   for(const date of r.unavailableDates)d.append(el("p",dateLabel(date)));
   c.append(d);
  }
  container.append(c);
 }
}
$("only-favorable").addEventListener("change",applyFavorableFilter);
$("form").addEventListener("submit",async e=>{
 e.preventDefault();invalidate();if(!selected)return;
 const current=new AbortController();controller=current;setBusy();
 try{
  const {latitude,longitude,elevation}=selected;
  if(![latitude,longitude,elevation].every(Number.isFinite)||selected.elevationStatus==="unknown")throw Error("observer");
  const observer=new Panchang.Observer(latitude,longitude,elevation),activity=$("activity").value,mode=$("mode").value,date=$("date").value,firstOnly=mode==="next";
  const after=firstOnly?Math.max(Date.now(),Date.parse(date+"T00:00:00+05:30")):null;
  const nextFrom=firstOnly?getIsoDateInTimeZone(after,zone):null;
  const nextTo=firstOnly?addIsoCalendarDays(nextFrom,365):null;
  const range=firstOnly?{mode:"custom",from:nextFrom,to:nextTo>"2040-12-31"?"2040-12-31":nextTo}:{mode,date,from:$("from").value,to:$("to").value};
  const bounds=muhurtaSearchDates(range);
  $("status").textContent="गणना 0 / "+bounds.count+" दिन";
  const ayanamsa=typeof Panchang.getAyanamsa==="function"?Panchang.getAyanamsa:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/ephemeris/ayanamsa.js")).getAyanamsa;
  if(controller!==current)return;
  const all=activity==="all",categoryEntries=all?Object.entries(krishiCategories):[[activity,krishiCategories[activity]]];
   if(categoryEntries.some(([,category])=>!category))throw Error("activity");
   const sourceEntries=categoryEntries.flatMap(([,category])=>category.sources.filter(x=>x.status==="available"));
   const fieldsFor=entry=>entry.kind==="agni"?(entry.id==="agni-hindi-plough"?["nakshatras","tithis","lagnas"]:["nakshatras"]):agricultureSourceFields(entry.id);
   const requestedFields=[...new Set(sourceEntries.flatMap(fieldsFor))];
   const provider=createMuhurtaIntervalProvider({astronomy,ayanamsa,latitude,longitude});
   const dayCache=new Map();
   const getDay=d=>{
    if(!dayCache.has(d))dayCache.set(d,(async()=>{
     const at=zonedDateTimeToUtc(d,12,0,zone);
     const p=Panchang.getPanchangam(at,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(at,zone),calendarType:"purnimanta"});
     const sunrise=p?.sunrise==null?NaN:+new Date(p.sunrise),sunset=p?.sunset==null?NaN:+new Date(p.sunset);
     // Share expensive interval calculations across all source profiles.
     // If one field fails, retry the individual source's required fields so
     // a missing lagna, for example, cannot hide a nakshatra-only result.
     let intervals=null;
     try{intervals=provider({start:sunrise,end:sunset,fields:requestedFields})}catch(error){if(!all)throw error}
     return {sunrise,sunset,intervals};
    })());
    return dayCache.get(d);
   };
   const sourceResults=await Promise.all(sourceEntries.map(async entry=>{
    const result=await searchMuhurtaRange({range,after,firstOnly,signal:current.signal,
     calculateDay:async d=>{
      const cached=await getDay(d);
      const day=cached.intervals?cached:{...cached,intervals:provider({start:cached.sunrise,end:cached.sunset,fields:fieldsFor(entry)})};
      if(entry.kind==="agni")return selectedAgniDay({activity:entry.id,date:d,...day});
      const sourceDay=agricultureSourceDay({id:entry.id,date:d,...day});
      return sourceDay.incomplete.length?null:sourceDay;
     },
     onProgress:({scanned,total})=>{if(controller===current)$("status").textContent="ग्रंथानुसार गणना "+scanned+" / "+total+" दिन"},
     yieldControl:()=>new Promise(resolve=>setTimeout(resolve,0))});
    return {entry,result};
   }));
   if(controller!==current)return;
   const root=$("result");
   let solarLabel="";
   if(bounds.from===bounds.to&&!firstOnly){
    const cached=await dayCache.get(bounds.from)?.catch(()=>null);
    if(controller!==current)return;
    const valid=cached&&Number.isSafeInteger(cached.sunrise)&&Number.isSafeInteger(cached.sunset)&&cached.sunrise<cached.sunset&&
     getIsoDateInTimeZone(cached.sunrise,zone)===bounds.from&&getIsoDateInTimeZone(cached.sunset,zone)===bounds.from;
    solarLabel=valid?"सूर्योदय "+fmt.format(cached.sunrise)+" · सूर्यास्त "+fmt.format(cached.sunset):"सूर्योदय / सूर्यास्त की गणना उपलब्ध नहीं।";
   }
   if(all||solarLabel){
    const summary=card(all?"सभी कृषि मुहूर्त":"चयनित दिन का पंचांग");
    if(solarLabel){const daylight=el("p",solarLabel);daylight.className="daylight-summary";summary.append(daylight)}
    if(all){
     const favorable=categoryEntries.filter(([,category])=>categoryHasMatch(sourceResults,category));
     const count=el("p",categoryEntries.length+" कृषि कार्यों में से "+favorable.length+" के लिए कम से कम एक ग्रंथ में अनुकूल अंतराल मिले।");
     count.className=favorable.length?"prescribed":"not-specified";summary.append(count);
     if(favorable.length){
      const links=el("p");links.className="favorable-links";
      for(const [i,[id,category]] of favorable.entries()){
       if(i)links.append(document.createTextNode(" · "));
       const link=el("a",category.title);link.href="#krishi-activity-"+id;
       link.addEventListener("click",event=>{
        event.preventDefault();
        const target=$("krishi-activity-"+id);
        if(target){target.focus({preventScroll:true});target.scrollIntoView({block:"start",behavior:"auto"})}
       });
       links.append(link);
      }
      summary.append(links);
     }
     summary.append(el("p","हर कृषि कार्य और ग्रंथ का परिणाम अलग है। निषिद्ध या अनुपलब्ध परिणाम खोलकर देखें।"));
    }
    root.append(summary);
   }
   for(const [activityId,category] of categoryEntries)renderCategory(sourceResults,category,firstOnly,{activityId,all,day:mode==="day"});
   $("favorable-controls").hidden=!all;
   if(all)applyFavorableFilter();
   if(solarLabel)addDayShare(root,categoryEntries,sourceResults,bounds.from,selected.name,solarLabel);
   const practical=el("p",practicalNote);practical.className="card muted practical-note";root.append(practical);
   $("status").textContent=selected.name+" · "+dateRangeLabel(bounds)+" · भारतीय मानक समय";
 }catch(error){if(controller===current&&!current.signal.aborted)$("status").textContent="गणना उपलब्ध नहीं। स्थान, दिनांक एवं अधिकतम 366 दिन की अवधि जाँचें।"}
 finally{if(controller===current){controller=null;setBusy()}}
});
updateModeAvailability();
updateMode();
renderFolkSaying();
if(window.parent!==window){
 const main=document.querySelector("main");
 let queued=false;
 const notify=()=>{
  queued=false;
  const height=Math.ceil(Math.max(document.documentElement.scrollHeight,document.body.scrollHeight,main?.getBoundingClientRect().height||0));
  window.parent.postMessage({type:"ohd-krishi-height",height},"https://ourhindudharm.blogspot.com");
 };
 const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(notify)};
 if(typeof ResizeObserver==="function"){
  const observer=new ResizeObserver(schedule);
  observer.observe(document.documentElement);
  if(document.body)observer.observe(document.body);
  if(main)observer.observe(main);
 }
 if(typeof MutationObserver==="function"&&main)new MutationObserver(schedule).observe(main,{childList:true,subtree:true,characterData:true,attributes:true});
 window.addEventListener("load",schedule);
 window.addEventListener("resize",schedule,{passive:true});
 if(document.fonts?.ready)document.fonts.ready.then(schedule);
 schedule();
}

// Default to the selected location and current Indian civil date.
$("form").requestSubmit();
