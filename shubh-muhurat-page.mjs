import * as Panchang from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";
import {dailyPanchakaReport} from "./shubh-panchaka-core.mjs";
const {getPanchangam,Observer}=Panchang;
import {locations} from "./annual-tara-locations.mjs";
import {searchTaraPlaces} from "./annual-tara-place-search.mjs";
import {resolveCityObserver} from "./panchang-city-observer.mjs";
import {getIsoDateInTimeZone,addIsoCalendarDays,zonedDateTimeToUtc,getTimeZoneOffsetForLocalDay} from "./location-timezone.mjs";
import {dailyMuhurtaWindows} from "./shubh-muhurat-core.mjs";
const $=id=>document.getElementById(id),zone="Asia/Kolkata";
const fmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,hour:"2-digit",minute:"2-digit",hour12:true});
const dayfmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,day:"numeric",month:"short"});
const time=v=>fmt.format(v)+" ("+dayfmt.format(v)+")";
let selected=locations["pithoragarh-project-target"],token=0,calculation=0;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
function invalidate(){ ++calculation; $("result").replaceChildren();$("status").textContent="मुहूर्त देखने के लिए बटन दबाएँ।"; }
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
function table(title,rows){
 const card=el("section");card.className="card";card.append(el("h2",title));
 if(!rows){card.append(el("p","सम्पूर्ण समय उपलब्ध नहीं है।"));return card}
 const t=el("table"),head=el("thead"),hr=el("tr");
 for(const v of ["काल","समय"]){const th=el("th",v);th.scope="col";hr.append(th)}head.append(hr);t.append(head);
 const body=el("tbody");
 for(const r of rows){const tr=el("tr"),name=el("td",r.label);if(r.status==="wednesday")name.append(el("small","बुधवार — शुभ प्रयोग मान्य नहीं (दैनिक पंचांग पद्धति)"));if(r.status==="avoid")name.append(el("small","शुभ आरम्भ में परिहार"));tr.append(name,el("td",r.window?time(r.window.start)+" – "+time(r.window.end):"उपलब्ध नहीं"));body.append(tr)}
 t.append(body);card.append(t);return card;
}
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
  d.append(title,el("p",time(r.start)+" – "+time(r.end)),el("small",tithi+" · "+stars[r.nakshatra]+" · "+signs[r.lagna-1]+" लग्न"));return d;
 }
 if(!clear.length)card.append(el("p","इस दिन पंचक-रहित अंतराल नहीं मिला।"));
 for(const r of clear)card.append(row(r));
 if(bad.length){const details=el("details");details.append(el("summary","पंचक दोष के समय ("+bad.length+")"));for(const r of bad)details.append(row(r));card.append(details)}
 card.append(el("small","पंचक-रहित होना सभी कार्यों का पूर्ण मुहूर्त निर्णय नहीं है।"));
}
$("form").addEventListener("submit",async e=>{
 e.preventDefault();invalidate();if(!selected)return;
 const ticket=calculation;
 try{
  const {latitude,longitude,elevation}=selected;
  if(![latitude,longitude,elevation].every(Number.isFinite)||selected.elevationStatus==="unknown")throw Error("observer");
  const observer=new Observer(latitude,longitude,elevation),date=$("date").value;
  const calc=d=>{const at=zonedDateTimeToUtc(d,12,0,zone);return getPanchangam(at,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(at,zone),calendarType:"purnimanta"})};
  const p=calc(date),q=calc(addIsoCalendarDays(date,1));
  const m=dailyMuhurtaWindows(p,q,date);
  $("result").append(table("दैनिक शुभ-अशुभ काल",m.rows),table("दिन के चौघड़िया",m.day),table("रात्रि के चौघड़िया",m.night));
  $("status").textContent=selected.name+" · "+date+" · भारतीय मानक समय";
  const card=el("section");card.className="card";card.id="panchaka-result";card.append(el("h2","पंचक-रहित मुहूर्त"),el("p","समय की गणना हो रही है।"));$("result").append(card);
  try{
   const [astronomy,{createMuhurtaIntervalProvider}]=await Promise.all([import("https://esm.sh/astronomy-engine@2.1.19"),import("./muhurta-intervals.mjs")]);
   const ayanamsa=typeof Panchang.getAyanamsa==="function"?Panchang.getAyanamsa:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/ephemeris/ayanamsa.js")).getAyanamsa;
   if(ticket!==calculation)return;
   const intervalProvider=createMuhurtaIntervalProvider({astronomy,ayanamsa,latitude,longitude});
   renderPanchaka(card,dailyPanchakaReport({date,sunrise:p?.sunrise==null?NaN:+new Date(p.sunrise),nextSunrise:q?.sunrise==null?NaN:+new Date(q.sunrise),intervalProvider}));
  }catch{if(ticket===calculation)renderPanchaka(card,{status:"unavailable"})}
 }catch{$("status").textContent="गणना उपलब्ध नहीं। स्थान और दिनांक जाँचें।"}
});
$("status").textContent="मुहूर्त देखने के लिए बटन दबाएँ।";
// The independent Mahapata module manages iframe sizing for the whole page.
