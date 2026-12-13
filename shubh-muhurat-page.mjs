import {getPanchangam,Observer} from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";
import {locations} from "./annual-tara-locations.mjs";
import {searchTaraPlaces} from "./annual-tara-place-search.mjs";
import {resolveCityObserver} from "./panchang-city-observer.mjs";
import {getIsoDateInTimeZone,addIsoCalendarDays,zonedDateTimeToUtc,getTimeZoneOffsetForLocalDay} from "./location-timezone.mjs";
import {dailyMuhurtaWindows} from "./shubh-muhurat-core.mjs";
const $=id=>document.getElementById(id),zone="Asia/Kolkata";
const fmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,hour:"2-digit",minute:"2-digit",hour12:true});
const dayfmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,day:"numeric",month:"short"});
const time=v=>fmt.format(v)+" ("+dayfmt.format(v)+")";
let selected=locations["pithoragarh-project-target"],token=0;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
function invalidate(){ $("result").replaceChildren();$("status").textContent="मुहूर्त देखने के लिए बटन दबाएँ।"; }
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
function table(title,rows){
 const card=el("section");card.className="card";card.append(el("h2",title));
 if(!rows){card.append(el("p","सम्पूर्ण समय उपलब्ध नहीं है।"));return card}
 const t=el("table"),head=el("thead"),hr=el("tr");
 for(const v of ["काल","समय"]){const th=el("th",v);th.scope="col";hr.append(th)}head.append(hr);t.append(head);
 const body=el("tbody");
 for(const r of rows){const tr=el("tr"),name=el("td",r.label);if(r.status==="wednesday")name.append(el("small","बुधवार — शुभ प्रयोग मान्य नहीं (दैनिक पंचांग पद्धति)"));if(r.status==="avoid")name.append(el("small","शुभ आरम्भ में परिहार"));tr.append(name,el("td",r.window?time(r.window.start)+" – "+time(r.window.end):"उपलब्ध नहीं"));body.append(tr)}
 t.append(body);card.append(t);return card;
}
$("form").addEventListener("submit",e=>{
 e.preventDefault();invalidate();if(!selected)return;
 try{
  const {latitude,longitude,elevation}=selected;
  if(![latitude,longitude,elevation].every(Number.isFinite)||selected.elevationStatus==="unknown")throw Error("observer");
  const observer=new Observer(latitude,longitude,elevation),date=$("date").value;
  const calc=d=>{const at=zonedDateTimeToUtc(d,12,0,zone);return getPanchangam(at,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(at,zone),calendarType:"purnimanta"})};
  const m=dailyMuhurtaWindows(calc(date),calc(addIsoCalendarDays(date,1)),date);
  $("result").append(table("दैनिक शुभ-अशुभ काल",m.rows),table("दिन के चौघड़िया",m.day),table("रात्रि के चौघड़िया",m.night));
  $("status").textContent=selected.name+" · "+date+" · भारतीय मानक समय";
 }catch{$("status").textContent="गणना उपलब्ध नहीं। स्थान और दिनांक जाँचें।"}
});
$("status").textContent="मुहूर्त देखने के लिए बटन दबाएँ।";
if(window.parent!==window&&typeof ResizeObserver==="function"){
 const notify=()=>window.parent.postMessage({type:"ohd-muhurta-height",height:Math.ceil(document.documentElement.scrollHeight)},"https://ourhindudharm.blogspot.com");
 new ResizeObserver(notify).observe(document.body);notify();
}
