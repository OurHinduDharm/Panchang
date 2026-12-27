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
const activities=Object.freeze({...folkProfiles,"agni-hindi-seed":{title:"बीजवपन",source:"अग्निपुराण 121.48–49 — चयनित हिन्दी व्याख्या",fields:["nakshatras"]},"agni-hindi-plough":{title:"हलप्रवहण",source:"अग्निपुराण 121.46–48 — चयनित हिन्दी व्याख्या",fields:["nakshatras","tithis","lagnas"]},mcTransplant:{title:"सस्यरोपण",source:"मुहूर्तचिन्तामणि 2.32 एवं पीयूषधारा"},bsTree:{title:"वृक्षारोपण",source:"बृहत्संहिता 54.31 (अन्य संस्करण 55.31)"},mcHarvest:{title:"धान्यच्छेदन",source:"मुहूर्तचिन्तामणि 2.31 एवं पीयूषधारा"},kpHarvest:{title:"परिपक्व धान्य की कटाई — नक्षत्र-संकेत",source:"कृषि-पाराशरः, प्रो. रामचन्द्र पाण्डेय, 2002, कृषिखण्ड 132",scope:"यह केवल श्लोक 132 में दिए 11 नक्षत्रों का समय-संकेत है। यह फसल की वास्तविक परिपक्वता, कृषि-तैयारी या अन्य सामान्य मुहूर्त-दोषों का निर्णय नहीं करता।"},mcThresh:{title:"कणमर्दन (मड़ाई)",source:"मुहूर्तचिन्तामणि 2.32 एवं पीयूषधारा"},mcStorage:{title:"धान्य संग्रह",source:"मुहूर्तचिन्तामणि 2.33 एवं पीयूषधारा"}});
const $=id=>document.getElementById(id),zone="Asia/Kolkata";
const fmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,hour:"2-digit",minute:"2-digit",hour12:true});
const dayfmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,weekday:"long",day:"numeric",month:"long",year:"numeric"});
const dateLabel=d=>dayfmt.format(new Date(d+"T12:00:00+05:30"));
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const stars=["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशीर्ष","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद","उत्तराभाद्रपद","रेवती"];
const rashis=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुम्भ","मीन"];
const tithis=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पञ्चमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा"];
const weekdays=["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];
const lunarMonths=["चैत्र","वैशाख","ज्येष्ठ","आषाढ़","श्रावण","भाद्रपद","आश्विन","कार्तिक","मार्गशीर्ष","पौष","माघ","फाल्गुन"];
const yogaNames=["विष्कम्भ","प्रीति","आयुष्मान","सौभाग्य","शोभन","अतिगण्ड","सुकर्मा","धृति","शूल","गण्ड","वृद्धि","ध्रुव","व्याघात","हर्षण","वज्र","सिद्धि","व्यतीपात","वरीयान","परिघ","शिव","सिद्ध","साध्य","शुभ","शुक्ल","ब्रह्म","ऐन्द्र","वैधृति"];
let selected=locations["pithoragarh-project-target"],token=0,controller=null;
function showSelected(){ $("selected").textContent=selected?.name||"सूची से शहर चुनें।";$("run").disabled=!selected||!!controller; }
function setBusy(){showSelected();$("cancel").hidden=!controller;$("result").setAttribute("aria-busy",String(!!controller))}
function activeActivity(){return $("search-kind").value==="folk"?$("folk-activity").value:$("activity").value}
function showFolkNote(){
 const profile=folkProfiles[activeActivity()],note=$("folk-note");
 note.hidden=!profile;
 note.textContent=profile?profile.source+" यह विशिष्ट कृषि-योग/लोकमत है; इसका संयोग न मिलना निषेध नहीं है।":"";
}
function updateFolkNavigation(){
 const options=[...$("folk-activity").options],index=$("folk-activity").selectedIndex;
 $("folk-prev").disabled=index<=0;
 $("folk-next").disabled=index>=options.length-1;
}
function moveFolkSelection(direction){
 const select=$("folk-activity"),next=select.selectedIndex+direction;
 if(next<0||next>=select.options.length)return;
 select.selectedIndex=next;
 updateFolkNavigation();
 invalidate();
}
function updateModeAvailability(){
 const next=$("mode").querySelector('option[value="next"]');
 const prohibitionOnly=$("search-kind").value!=="folk"&&$("activity").value==="mushtiGathering";
 next.disabled=prohibitionOnly;
 if(prohibitionOnly&&$("mode").value==="next"){$("mode").value="day";updateMode()}
}
function updateSearchKind(){
 const folk=$("search-kind").value==="folk";
 $("activity-wrap").hidden=folk;
 $("folk-activity-wrap").hidden=!folk;
 updateFolkNavigation();
 updateModeAvailability();
 invalidate();
}
$("folk-prev").addEventListener("click",()=>moveFolkSelection(-1));
$("folk-next").addEventListener("click",()=>moveFolkSelection(1));
$("search-kind").addEventListener("change",updateSearchKind);
$("activity").addEventListener("change",()=>{updateModeAvailability();invalidate()});
$("folk-activity").addEventListener("change",()=>{updateFolkNavigation();invalidate()});
function invalidate(){
 showFolkNote();
 if(controller){controller.abort();controller=null}
 $("result").replaceChildren();$("status").textContent="कृषि समय देखने के लिए बटन दबाएँ।";setBusy();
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
$("mode").addEventListener("change",updateMode);
for(const id of ["date","from","to","activity","folk-activity"])$(id).addEventListener("input",invalidate);
$("cancel").addEventListener("click",()=>{invalidate();$("status").textContent="खोज रोक दी गई।"});
$("city").addEventListener("input",async()=>{
 const q=$("city").value.trim(),ticket=++token;selected=null;invalidate();$("choices").replaceChildren();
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
     $("city").value=place.name;invalidate();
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
function renderCategory(sourceResults,category,firstOnly){
 const root=$("result");
 const heading=card(category.title+" — ग्रंथानुसार परिणाम");
 heading.append(el("p","एक ही स्थान और समयावधि के लिए प्रत्येक ग्रंथ का नियम अलग-अलग जाँचा गया है।"));
 root.append(heading);
 for(const entry of category.sources){
  const c=card(entry.title+" के अनुसार");
  const proof=el("p","ग्रंथ-संदर्भ — "+entry.reference);proof.className="muted";c.append(proof);
  if(entry.verse)c.append(el("p","“"+entry.verse+"”"));
  if(entry.meaning)c.append(el("p",entry.meaning));
  if(entry.scope){const scope=el("p",entry.scope);scope.className="muted";c.append(scope);}
  const item=sourceResults.find(x=>x.entry.id===entry.id);
  if(!item){c.append(el("p","इस ग्रंथ के लिए गणना उपलब्ध नहीं।"));root.append(c);continue;}
  const r=item.result;
  if(entry.kind==="prohibition"){
   c.append(el("p",r.prohibitions.length+" निषिद्ध अंतराल · "+r.scanned+" दिन जाँचे"+(r.unavailableDates.length?" · "+r.unavailableDates.length+" दिन की गणना उपलब्ध नहीं":"")));
   if(r.prohibitions.length){
    const d=disclosure("ग्रंथ में स्पष्ट निषिद्ध काल — "+r.prohibitions.length+" अंतराल");
    const reasons={weekday:"वार",tithi:"तिथि",yoga:"योग",karana:"करण"};
    appendPagedRows(d,r.prohibitions,w=>resultRow(w,w.prohibited?.map(k=>reasons[k]||k).join(" एवं ")+" का स्पष्ट निषेध",{showDate:false}));
    c.append(d);
   }else c.append(el("p",r.unavailableDates.length===r.scanned?"किसी दिन की गणना उपलब्ध नहीं; निषेध का निर्णय नहीं हो सका। यह श्लोक शेष समय को स्वतः शुभ घोषित नहीं करता।":r.status==="partial"?"उपलब्ध दिनों में श्लोक 133 के निषेध-योग नहीं मिले; कुछ दिनों की गणना उपलब्ध नहीं। यह श्लोक शेष समय को स्वतः शुभ घोषित नहीं करता।":"इस अवधि में श्लोक 133 के निषेध-योग नहीं मिले। यह श्लोक शेष समय को स्वतः शुभ घोषित नहीं करता।"));
   if(r.unavailableDates.length){
    const d=disclosure("गणना उपलब्ध नहीं — "+r.unavailableDates.length+" दिन");
    for(const date of r.unavailableDates)d.append(el("p",dateLabel(date)));
    c.append(d);
   }
   root.append(c);continue;
  }
  if(firstOnly){
   if(r.nextStatus==="found")c.append(resultRow(r.next,r.next.phase==="active"?"अभी अनुकूल अंतराल चल रहा है":"आगामी अनुकूल अंतराल"));
   else c.append(el("p",r.nextStatus==="unresolved"?"पहले की किसी दिनांक की गणना उपलब्ध नहीं; निकटतम समय की पुष्टि नहीं हो सकी।":"खोजी गई अवधि में इस ग्रंथ का अनुकूल समय नहीं मिला।"));
  }else{
   c.append(el("p",r.matches.length+" अनुकूल अंतराल · "+r.scanned+" दिन जाँचे"));
   if(r.matches.length)appendPagedRows(c,r.matches,w=>resultRow(w,null,{showDate:false}));
   else c.append(el("p",r.unavailableDates.length===r.scanned?"किसी दिन की गणना उपलब्ध नहीं; अनुकूल समय का निर्णय नहीं हो सका।":r.status==="partial"?"कुछ दिनों की गणना उपलब्ध नहीं; उपलब्ध गणना में अनुकूल अंतराल नहीं मिला।":"इस अवधि में इस ग्रंथ के नियम का अनुकूल समय नहीं मिला।"));
   if(r.prohibitions.length){
    const d=disclosure("ग्रंथ में स्पष्ट निषिद्ध काल — "+r.prohibitions.length+" अंतराल");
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
  root.append(c);
 }
}
function render(r,activity,firstOnly){
 const root=$("result"),{title,source}=activities[activity];
 if(Object.hasOwn(folkProfiles,activity)){
  const c=card("कृषि लोकमत · "+title),profile=folkProfiles[activity],record=profile.sourceRecord;
  c.append(el("p",profile.originalText),el("p",profile.meaning),el("p",source));
  const attribution=record.attributionStatus==="NOT_ATTRIBUTED_TO_GHAGH_BHADDARI"?"यह घाघ–भड्डरी का पाठ नहीं है":record.attributionStatus==="INDIVIDUAL_AUTHORSHIP_UNPROVEN"?"व्यक्तिगत लेखकत्व प्रमाणित नहीं":record.attributionStatus;
  const provenance=el("small",record.compiler+" · "+record.work+" ("+record.year+")"+(record.printedPage!=null?" · मुद्रित पृष्ठ "+record.printedPage:" · मुद्रित पृष्ठ उपलब्ध नहीं")+". "+record.digitalLocator+". "+attribution+".");
  provenance.className="muted";c.append(provenance,el("p",r.scanned+" दिन जाँचे"));
  if(firstOnly&&r.next)c.append(resultRow(r.next,r.next.phase==="active"?"अभी यह संयोग है":"अगला संयोग"));
  else if(firstOnly&&r.nextStatus==="unresolved")c.append(el("p","अधूरी गणना के कारण अगला संयोग निश्चित नहीं है।"));
  else if(r.matches.length)appendPagedRows(c,r.matches,w=>resultRow(w,null,{showDate:false}));
  else if(r.unavailableDates.length)c.append(el("p",r.unavailableDates.length===r.scanned?"किसी दिन की गणना उपलब्ध नहीं; संयोग की पुष्टि नहीं हो सकी।":"उपलब्ध दिनों में संयोग नहीं मिला; कुछ दिनों की गणना उपलब्ध नहीं। यह निषेध नहीं है।"));
  else c.append(el("p","जाँचे गए दिनों में संयोग नहीं मिला। यह निषेध नहीं है।"));
  if(r.unavailableDates.length){
   const d=disclosure("गणना उपलब्ध नहीं — "+r.unavailableDates.length+" दिन");
   for(const date of r.unavailableDates)d.append(el("p",dateLabel(date)));
   c.append(d);
  }
  root.append(c);return;
 }
 const proof=el("p","प्रमाण — "+source);proof.className="muted";root.append(proof);
 if(activities[activity].scope){const scope=el("p",activities[activity].scope);scope.className="muted";root.append(scope);}
 if(firstOnly){
  const c=card("निकटतम अनुकूल समय — "+title);
  if(r.nextStatus==="found")c.append(resultRow(r.next,r.next.phase==="active"?"अभी अनुकूल अंतराल चल रहा है":"आगामी अनुकूल अंतराल"));
  else c.append(el("p",r.nextStatus==="unresolved"?"पहले की किसी दिनांक की गणना उपलब्ध नहीं; निकटतम समय की पुष्टि नहीं हो सकी।":"खोजी गई अवधि में इस नियम का अनुकूल समय नहीं मिला।"));
  root.append(c);
 }else{
  const c=card(title+" — चयनित नियम के अनुकूल समय");
  c.append(el("p",r.matches.length+" अंतराल · "+r.scanned+" दिन जाँचे"));
  if(!r.matches.length)c.append(el("p",r.status==="partial"?"उपलब्ध दिनों में कोई अनुकूल समय नहीं मिला।":"इस अवधि में इस नियम का अनुकूल समय नहीं मिला।"));
  if(r.matches.length)appendPagedRows(c,r.matches,w=>resultRow(w,null,{showDate:false}));
  root.append(c);
  if(r.prohibitions.length){
   const d=disclosure(title+" निषिद्ध — "+r.prohibitions.length+" अंतराल");
   const reasons={weekday:"वार",nakshatra:"नक्षत्र",tithi:"तिथि",lagna:"लग्न"};
   appendPagedRows(d,r.prohibitions,w=>resultRow(w,w.prohibited?.length?w.prohibited.map(k=>reasons[k]||k).join(" एवं ")+" का स्पष्ट निषेध":"मंगलवार / शनिवार का स्पष्ट निषेध",{showDate:false}));
   const c=card("निषिद्ध काल");c.append(d);root.append(c);
  }
  const empty=r.days.filter(x=>x.status==="no-match");
  if(empty.length){const c=card("अन्य दिन");const d=disclosure("इस नियम में अनुकूल समय नहीं — "+empty.length+" दिन");for(const v of empty)d.append(el("p",dateLabel(v.date)));c.append(d);root.append(c)}
 }
 if(r.unavailableDates.length){const c=card("गणना उपलब्ध नहीं — "+r.unavailableDates.length+" दिन");const d=disclosure("दिनांक देखें");for(const date of r.unavailableDates)d.append(el("p",dateLabel(date)));c.append(d);root.append(c)}
}
$("form").addEventListener("submit",async e=>{
 e.preventDefault();invalidate();if(!selected)return;
 const current=new AbortController();controller=current;setBusy();
 try{
  const {latitude,longitude,elevation}=selected;
  if(![latitude,longitude,elevation].every(Number.isFinite)||selected.elevationStatus==="unknown")throw Error("observer");
  const observer=new Panchang.Observer(latitude,longitude,elevation),activity=activeActivity(),mode=$("mode").value,date=$("date").value,firstOnly=mode==="next";
  const after=firstOnly?Math.max(Date.now(),Date.parse(date+"T00:00:00+05:30")):null;
  const nextFrom=firstOnly?getIsoDateInTimeZone(after,zone):null;
  const nextTo=firstOnly?addIsoCalendarDays(nextFrom,365):null;
  const range=firstOnly?{mode:"custom",from:nextFrom,to:nextTo>"2040-12-31"?"2040-12-31":nextTo}:{mode,date,from:$("from").value,to:$("to").value};
  const bounds=muhurtaSearchDates(range);
  $("status").textContent="गणना 0 / "+bounds.count+" दिन";
  const ayanamsa=typeof Panchang.getAyanamsa==="function"?Panchang.getAyanamsa:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/ephemeris/ayanamsa.js")).getAyanamsa;
  if(controller!==current)return;
  const category=krishiCategories[activity];
  if(!category&&!Object.hasOwn(folkProfiles,activity))throw Error("activity");
  const sourceEntries=category?category.sources.filter(x=>x.status==="available"):[];
  if(category&&!sourceEntries.length){renderCategory([],category,firstOnly);$("status").textContent=selected.name+" · "+bounds.from+" से "+bounds.to+" · भारतीय मानक समय";return;}
  const requestedFields=category?[...new Set(sourceEntries.flatMap(entry=>entry.kind==="agni"?(entry.id==="agni-hindi-plough"?["nakshatras","tithis","lagnas"]:["nakshatras"]):agricultureSourceFields(entry.id)))]:activities[activity].fields;
  const provider=createMuhurtaIntervalProvider({astronomy,ayanamsa,latitude,longitude});
  if(!category){
   const result=await searchMuhurtaRange({range,after,firstOnly,signal:current.signal,
    calculateDay:d=>{
     const at=zonedDateTimeToUtc(d,12,0,zone);
     const p=Panchang.getPanchangam(at,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(at,zone),calendarType:"purnimanta"});
     const sunrise=p?.sunrise==null?NaN:+new Date(p.sunrise),sunset=p?.sunset==null?NaN:+new Date(p.sunset);
     const intervals=provider({start:sunrise,end:sunset,fields:requestedFields});
     return folkDay({activity,date:d,sunrise,sunset,intervals,masa:p.masa});
    },
    onProgress:({scanned,total})=>{if(controller===current)$("status").textContent="गणना "+scanned+" / "+total+" दिन"},
    yieldControl:()=>new Promise(resolve=>setTimeout(resolve,0))});
   if(controller!==current)return;
   render(result,activity,firstOnly);
  }else{
   const dayCache=new Map();
   const getDay=d=>{
    if(!dayCache.has(d))dayCache.set(d,(async()=>{
     const at=zonedDateTimeToUtc(d,12,0,zone);
     const p=Panchang.getPanchangam(at,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(at,zone),calendarType:"purnimanta"});
     const sunrise=p?.sunrise==null?NaN:+new Date(p.sunrise),sunset=p?.sunset==null?NaN:+new Date(p.sunset);
     const intervals=provider({start:sunrise,end:sunset,fields:requestedFields});
     return {sunrise,sunset,intervals};
    })());
    return dayCache.get(d);
   };
   const sourceResults=await Promise.all(sourceEntries.map(async entry=>{
    const result=await searchMuhurtaRange({range,after,firstOnly,signal:current.signal,
     calculateDay:async d=>{
      const day=await getDay(d);
      if(entry.kind==="agni")return selectedAgniDay({activity:entry.id,date:d,...day});
      const sourceDay=agricultureSourceDay({id:entry.id,date:d,...day});
      return sourceDay.incomplete.length?null:sourceDay;
     },
     onProgress:({scanned,total})=>{if(controller===current)$("status").textContent="ग्रंथानुसार गणना "+scanned+" / "+total+" दिन"},
     yieldControl:()=>new Promise(resolve=>setTimeout(resolve,0))});
    return {entry,result};
   }));
   if(controller!==current)return;
   renderCategory(sourceResults,category,firstOnly);
  }
  $("status").textContent=selected.name+" · "+bounds.from+" से "+bounds.to+" · भारतीय मानक समय";
 }catch(error){if(controller===current&&!current.signal.aborted)$("status").textContent="गणना उपलब्ध नहीं। स्थान, दिनांक एवं अधिकतम 366 दिन की अवधि जाँचें।"}
 finally{if(controller===current){controller=null;setBusy()}}
});
updateModeAvailability();
updateMode();
if(window.parent!==window&&typeof ResizeObserver==="function"){
 const notify=()=>window.parent.postMessage({type:"ohd-krishi-height",height:Math.ceil(document.querySelector("main").getBoundingClientRect().height)},"https://ourhindudharm.blogspot.com");
 new ResizeObserver(notify).observe(document.querySelector("main"));notify();
}
