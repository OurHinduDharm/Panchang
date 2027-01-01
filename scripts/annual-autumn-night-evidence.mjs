// Offline review: religious profiles remain distinct even if tithi is shared.
// Dharmasindhu Kojagara and Radhakunda; Ahoi/Kali contemporary practice
// recorded separately. See research/autumn-night-observances.md.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {reviewRadhaKundAnnualCycle} from "../radha-kund-snan.mjs";
import {getFestivalMuhurta} from "../festival-muhurta.js";
const ms=Date.parse,iso=t=>new Date(t).toISOString();
const dayMs=86400000, localDate=t=>iso(t+330*60000).slice(0,10);
const profiles=[["kojagara","आश्विन",14],["bahulashtami","कार्तिक",22],["kali-puja","कार्तिक",29]];
const unique=rows=>[...new Set(rows.map(w=>w.date))].sort();
function overlap(w,a,b,date=w.date){
 const start=Math.max(ms(w.start),a),end=Math.min(ms(w.end),b);
 return start<end?{date,start:iso(start),end:iso(end)}:null;
}
export function reviewNightGeometry(windows,byDate){
 const result={nishita:[],pradosh:[],fullPradosh:[],earlyPradosh:[],night:[],arunodaya:[],sunrise:[],moonlight:[],moonriseMissingDates:[]};
 for(const w of windows){
  const d=byDate.get(w.date),rise=ms(d?.sunrise),set=ms(d?.sunset),next=ms(d?.nextSunrise);
  if(!(rise<set&&set<next))return null;
  const night=overlap(w,set,next);
  if(night)result.night.push(night);
  const pradosh=overlap(w,set,Math.floor(set+(next-set)/5));
  if(pradosh){
   result.pradosh.push(pradosh);
   const early=overlap(w,set,Math.floor(set+(next-set)/10));
   if(early)result.earlyPradosh.push(early);
   if(ms(pradosh.start)===set&&ms(pradosh.end)===Math.floor(set+(next-set)/5))result.fullPradosh.push(pradosh);
  }
  const ns=getFestivalMuhurta({muhurtaRule:"nishita"},{sunset:d.sunset,nextSunrise:d.nextSunrise});
  if(ns?.status!=="calculated"||!(ns.start instanceof Date&&ns.end instanceof Date))return null;
  const nishita=overlap(w,ns.start.getTime(),ns.end.getTime());
  if(nishita)result.nishita.push(nishita);
  const dawn=overlap(w,next-96*60000,next,localDate(next));
  if(dawn)result.arunodaya.push(dawn);
  if(ms(w.start)<=rise&&rise<ms(w.end))result.sunrise.push({date:w.date,time:iso(rise)});
  // Existing moonlight convention: moonrise to civil midnight. This
  // is a kheer/ritual diagnostic, not a physical visibility guarantee.
  const moon=ms(d.moonrise);
  if(night&&(!Number.isFinite(moon)||localDate(moon)!==w.date))result.moonriseMissingDates.push(w.date);
  else if(night){
   const m=getFestivalMuhurta({muhurtaRule:"moonlight-until-midnight"},{date:w.date+"T06:30:00Z",moonrise:d.moonrise,timeZone:"Asia/Kolkata"});
   if(m?.status==="calculated"&&m.start instanceof Date&&m.end instanceof Date){
    const light=overlap(w,Math.max(set,m.start.getTime()),Math.min(next,m.end.getTime()));
    if(light)result.moonlight.push(light);
   }
  }
 }
 return result;
}
// Dharmasindhu Kojagara: earlier if only earlier Nishita; later if
// both or neither. An alternative author chooses later when earlier
// Nishita and later Pradosh. Preserve the difference.
export function reviewKojagaraPrecedence(windows,geometry){
 const dates=unique(windows),n=unique(geometry?.nishita??[]),p=unique(geometry?.pradosh??[]);
 let candidateDate=null,alternativeDate=null,reason="incomplete-or-ambiguous-night";
 if(!geometry||!dates.length||dates.length>2||
    (dates.length===2&&ms(dates[1])-ms(dates[0])!==dayMs))return {candidateDate,alternativeDate,reason};
 if(n.length===1){
  candidateDate=n[0];reason="unique-nishita";
  if(dates.length===2&&n[0]===dates[0]&&p.includes(dates[1]))alternativeDate=dates[1];
 }else if(dates.length===2&&(n.length===2||n.length===0)){
  candidateDate=dates[1];reason=n.length?"both-nishita-later":"neither-nishita-later";
 }
 return {candidateDate,alternativeDate,reason};
}
const single=rows=>unique(rows).length===1?unique(rows)[0]:null;
export function reviewAnnualAutumnNights(annual,astronomy=null){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const cycles=reviewTithiWindowCycles(days,profiles,(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day");
 return cycles.map(c=>{
  const geometry=c.windows.length?reviewNightGeometry(c.windows,byDate):null;
  const base={...c,geometry,selectedDate:null,publishable:false,status:"manual-review",
   location:annual.location??null};
  if(!geometry||c.monthKind!=="regular")return {...base,reason:"complete-regular-cycle-required"};
  if(c.name==="kojagara")return {...base,kojagara:reviewKojagaraPrecedence(c.windows,geometry),
   sharadMoonlightCandidateDate:geometry.moonriseMissingDates.length?null:single(geometry.moonlight),
   reason:"kojagara-source-review-and-sharad-moonlight-distinct"};
  if(c.name==="bahulashtami")return {...base,ahoiPradoshCandidateDate:single(geometry.pradosh),
   radhaKundArunodayaCandidateDate:single(geometry.arunodaya),
   radhaKundSunriseFallbackDate:geometry.arunodaya.length===0?single(geometry.sunrise):null,
   radhaKundNishitaEveningCandidateDate:single(geometry.nishita),
   radhaKundVenueReview:reviewRadhaKundAnnualCycle(c,astronomy),
   reason:"radha-kund-arunodaya-vs-night-local-tradition-review-at-actual-venue-required"};
  return {...base,kaliPujaNishitaCandidateDate:single(geometry.nishita),
   reason:"regional-kali-amavasya-nishita-source-review"};
 });
}
export function autumnNightComponent(event,title,rows){
 const label=String(event.hinduTithi??"");
 let name,ruleId;
 if(["कोजागरा पूजा","शरद पूर्णिमा"].includes(title)&&label==="आश्विन शुक्ल पूर्णिमा"){
  name="kojagara";ruleId=title==="कोजागरा पूजा"?"kojagara-nishita-review":"sharad-purnima-moonlight-review";
 }else if(["अहोई अष्टमी","राधाकुण्ड स्नान","राधाकुंड स्नान","राधा कुण्ड स्नान","राधा कुंड स्नान"].includes(title)&&label.startsWith("कार्तिक कृष्ण ")&&label.includes("अष्टमी")){
  name="bahulashtami";ruleId=title==="अहोई अष्टमी"?"ahoi-ashtami-pradosh-review":"radha-kund-arunodaya-nishita-review";
 }else if(title==="काली पूजा"&&label==="कार्तिक कृष्ण अमावस्या"){
  name="kali-puja";ruleId="kali-puja-amavasya-nishita-review";
 }else return null;
 return {title,ruleId,occurrences:rows.filter(c=>c.name===name),selectedDate:null,publishable:false};
}
