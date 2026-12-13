import {getPanchangam,Observer} from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";
import {locations} from "./annual-tara-locations.mjs";
import {searchTaraPlaces} from "./annual-tara-place-search.mjs";
import {resolveCityObserver} from "./panchang-city-observer.mjs";
import {getIsoDateInTimeZone,zonedDateTimeToUtc,getTimeZoneOffsetForLocalDay} from "./location-timezone.mjs";
import {agricultureDailyReport} from "./krishi-panchang-core.mjs";
const $=id=>document.getElementById(id),zone="Asia/Kolkata";
const fmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true});
const dayfmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,day:"numeric",month:"short"});
const time=v=>fmt.format(v)+" ("+dayfmt.format(v)+")";
let selected=locations["pithoragarh-project-target"],token=0;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
function invalidate(){ $("result").replaceChildren();$("status").textContent="कृषि समय देखने के लिए बटन दबाएँ।"; }
function showSelected(){ $("selected").textContent=selected?.name||"सूची से शहर चुनें।";$("run").disabled=!selected; }
$("date").value=getIsoDateInTimeZone(new Date(),zone);showSelected();
$("date").addEventListener("input",invalidate);
$("city").addEventListener("input",async()=>{
 const q=$("city").value.trim(),ticket=++token;selected=null;showSelected();invalidate();$("choices").replaceChildren();
 if(q.length<2)return;
 try{
  const places=await searchTaraPlaces(q);if(ticket!==token)return;
  if(!places.length){$("choices").textContent="शहर नहीं मिला।";return}
  for(const place of places){
   const b=el("button",place.name);b.type="button";b.addEventListener("click",async()=>{
    const choice=++token;$("choices").replaceChildren();
    const resolved=await resolveCityObserver({...place,lat:place.latitude,lon:place.longitude});
    if(choice!==token)return;
    selected={...place,latitude:resolved.lat,longitude:resolved.lon,elevation:resolved.elevation,elevationStatus:resolved.elevationStatus};
    $("city").value=place.name;showSelected();invalidate();
   });$("choices").append(b);
  }
 }catch{if(ticket===token)$("choices").textContent="शहर सूची अभी उपलब्ध नहीं।"}
});
const stars=["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशीर्ष","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद","उत्तराभाद्रपद","रेवती"];
const labels={prescribed:"बीजवपन का विधान",prohibited:"बीजवपन निषिद्ध",unresolved:"संक्रमण अनिर्णीत","not-specified":"इस नियम में विधान नहीं"};
function render(m){
 const card=el("section");card.className="card";card.append(el("h2","बीजवपन एवं सामान्य कृषि कर्म"),el("p","प्रमाण — अग्निपुराण 121.45–49"));
 if(m.status==="unavailable"){card.append(el("p","सम्पूर्ण दिन के नक्षत्र समय उपलब्ध नहीं; निर्णय नहीं दिखाया गया।"));return card}
 card.append(el("p","दिनमान: "+time(m.rise)+" – "+time(m.set)));
 if(m.status==="partial")card.append(el("p","नक्षत्र संक्रमण में एक मिनट का अंतर है; उसे अनिर्णीत रखा गया है।"));
 for(const r of m.rows){
  const item=el("section");item.className="card";
  const h=el("h2",labels[r.sowingStatus]);h.className=r.sowingStatus;
  const timing=el("p",time(r.start)+" – "+time(r.end));timing.className="time-range";
  item.append(h,timing,el("p",r.nakshatra===null?"नक्षत्र सीमा अनिर्णीत":stars[r.nakshatra]+" नक्षत्र"),
   el("p",r.sowingStatus==="prohibited"?"मंगलवार / शनिवार का स्पष्ट निषेध।":r.sowingStatus==="prescribed"?"इस नक्षत्र में बीजवपन का विधान है।":""),
   el("small",r.general===true?"सामान्य कृषि कर्म का भी विधान":r.general===false?"सामान्य कृषि कर्म का इस नियम में विधान नहीं":"सामान्य कृषि कर्म का निर्णय शेष"));
  card.append(item);
 }
 return card;
}
$("form").addEventListener("submit",e=>{
 e.preventDefault();invalidate();if(!selected)return;
 try{
  const {latitude,longitude,elevation}=selected;
  if(![latitude,longitude,elevation].every(Number.isFinite)||selected.elevationStatus==="unknown")throw Error("observer");
  const observer=new Observer(latitude,longitude,elevation),date=$("date").value;
  const calc=d=>{const at=zonedDateTimeToUtc(d,12,0,zone);return getPanchangam(at,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(at,zone),calendarType:"purnimanta"})};
  const m=agricultureDailyReport(calc(date),date);
  $("result").append(render(m));
  $("status").textContent=selected.name+" · "+date+" · भारतीय मानक समय";
 }catch{$("status").textContent="गणना उपलब्ध नहीं। स्थान और दिनांक जाँचें।"}
});
$("status").textContent="कृषि समय देखने के लिए बटन दबाएँ।";
if(window.parent!==window&&typeof ResizeObserver==="function"){
 const notify=()=>window.parent.postMessage({type:"ohd-krishi-height",height:Math.ceil(document.querySelector("main").getBoundingClientRect().height)},"https://ourhindudharm.blogspot.com");
 new ResizeObserver(notify).observe(document.querySelector("main"));notify();
}
