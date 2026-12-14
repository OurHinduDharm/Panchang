import * as Panchang from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";
import {dailyPanchakaReport} from "./shubh-panchaka-core.mjs";
import {kamyaHomaMuhurta,durationLabel} from "./shubh-homa-core.mjs";
import {dailyTradeIntervals} from "./shubh-travel-trade-core.mjs";
const {getPanchangam,Observer}=Panchang;
import {locations} from "./annual-tara-locations.mjs";
import {searchTaraPlaces} from "./annual-tara-place-search.mjs";
import {resolveCityObserver} from "./panchang-city-observer.mjs";
import {getIsoDateInTimeZone,getWeekdayForIsoDate,addIsoCalendarDays,zonedDateTimeToUtc,getTimeZoneOffsetForLocalDay} from "./location-timezone.mjs";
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
function renderTrade(report,date){
 const r=dailyTradeIntervals({date,report});
 const card=el("section");card.className="card";card.id="trade-result";
 card.append(el("h2","क्रय-विक्रय"));
 if(r.status!=="calculated"){card.append(el("p","सम्पूर्ण नक्षत्र समय उपलब्ध नहीं।"));return card}
 const trade=el("details");trade.append(el("summary","क्रय एवं विक्रय के नक्षत्र"),el("p","प्रमाण — मुहूर्तचिन्तामणि 2.16–17।"));
 const status={prescribed:"इस नक्षत्र में विधान",prohibited:"इस नक्षत्र में निषेध","not-specified":"इस नियम में विधान नहीं",incomplete:"नक्षत्र अनुकूल; अन्य नियम शेष"};
 for(const w of r.rows){
  const row=el("div");row.className="panchaka-row";
  row.append(el("p",time(w.start)+" – "+time(w.end)),el("small",stars[w.nakshatra]+" नक्षत्र"),el("p","क्रय — "+status[w.buy.status]),el("p","विक्रय — "+status[w.sell.status]));trade.append(row);
 }
 trade.append(el("small","क्रय एवं विक्रय के लिए कार्यानुसार अन्य शास्त्रीय नियम भी देखें। विक्रय में तिथि, लग्न तथा ग्रहस्थिति का विशेष विचार है।"));card.append(trade);return card;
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
 e.preventDefault();invalidate();if(!selected)return;
 const ticket=calculation;
 try{
  const {latitude,longitude,elevation}=selected;
  if(![latitude,longitude,elevation].every(Number.isFinite)||selected.elevationStatus==="unknown")throw Error("observer");
  const observer=new Observer(latitude,longitude,elevation),date=$("date").value;
  const calc=d=>{const at=zonedDateTimeToUtc(d,12,0,zone);return getPanchangam(at,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(at,zone),calendarType:"purnimanta"})};
  const p=calc(date),q=calc(addIsoCalendarDays(date,1));
  $("status").textContent=selected.name+" · "+date+" · भारतीय मानक समय";
  const card=el("section");card.className="card";card.id="panchaka-result";card.append(el("h2","पंचक-रहित मुहूर्त"),el("p","समय की गणना हो रही है।"));$("result").append(card);
  try{
   const [astronomy,{createMuhurtaIntervalProvider}]=await Promise.all([import("https://esm.sh/astronomy-engine@2.1.19"),import("./muhurta-intervals.mjs")]);
   const ayanamsa=typeof Panchang.getAyanamsa==="function"?Panchang.getAyanamsa:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/ephemeris/ayanamsa.js")).getAyanamsa;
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
   $("result").append(renderTrade(report,date));
  }catch{if(ticket===calculation)renderPanchaka(card,{status:"unavailable"})}
 }catch{$("status").textContent="गणना उपलब्ध नहीं। स्थान और दिनांक जाँचें।"}
});
$("status").textContent="मुहूर्त देखने के लिए बटन दबाएँ।";
// The independent Mahapata module manages iframe sizing for the whole page.
