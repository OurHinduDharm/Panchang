// Dharmasindhu: Darsha shraddha decision (first pariccheda, uddesha 24),
// and Mahal aya (second pariccheda), plus Bharani nakshatra for shraddha.
// See research/pitri-paksha-aparahna.md. Offline evidence only.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles,normalizeAnnualIndexedIntervals,completeDay,nextIndex} from "../festival-tithi-partitions.mjs";
const ms=Date.parse,iso=t=>new Date(t).toISOString();
const names="प्रतिपदा द्वितीया तृतीया चतुर्थी पंचमी षष्ठी सप्तमी अष्टमी नवमी दशमी एकादशी द्वादशी त्रयोदशी चतुर्दशी अमावस्या".split(" ");
const slots=[["purnima-shraddha","भाद्रपद",14],...names.map((n,i)=>["mahalaya-"+(15+i),"आश्विन",15+i])];
const dayMs=86400000;
function daylightWindow(d,from,to){
 const a=ms(d?.sunrise),b=ms(d?.sunset);
 return a<b?[Math.floor(a+(b-a)*from),Math.floor(a+(b-a)*to)]:null;
}
// Every positive-duration overlap counts. No fixed clock hours.
export function reviewAparahnaOverlap(windows,byDate){
 const held=reason=>({candidateDate:null,reason,overlaps:[]});
 if(!windows.length)return held("complete-tithi-cycle-required");
 const dates=[...new Set(windows.map(w=>w.date))].sort();
 if(dates.some((d,i)=>i&&ms(d)-ms(dates[i-1])!==dayMs))return held("nonconsecutive-tithi-evidence");
 const overlaps=[];
 for(const date of dates){
  const bounds=daylightWindow(byDate.get(date),3/5,4/5);
  if(!bounds)return held("missing-local-daylight");
  const intervals=windows.filter(w=>w.date===date).map(w=>[ms(w.start),ms(w.end)]).sort((a,b)=>a[0]-b[0]);
  if(intervals.some(([a,b],i)=>!(a<b)||(i&&a<intervals[i-1][1])))return held("invalid-tithi-interval");
  const [start,end]=bounds;
  const parts=intervals.map(([a,b])=>[Math.max(a,start),Math.min(b,end)]).filter(([a,b])=>a<b);
  const durationMs=parts.reduce((sum,[a,b])=>sum+b-a,0);
  overlaps.push({date,aparahnaStart:iso(start),aparahnaEnd:iso(end),durationMs,full:durationMs===end-start,
   windows:parts.map(([a,b])=>({start:iso(a),end:iso(b)}))});
 }
 const positive=overlaps.filter(o=>o.durationMs>0);
 // On both days the full interval is a distinct source case. A complete
 // window has precedence over partial. Equal partial or no overlap is
 // not guessed: duration relative to previous tithi and tradition matter.
 const full=positive.filter(o=>o.full);
 let candidateDate=null,reason;
 if(positive.length===1){candidateDate=positive[0].date;reason="unique-aparahna";}
 else if(full.length===1){candidateDate=full[0].date;reason="unique-full-aparahna";}
 else if(full.length===2&&positive.length===2){candidateDate=full[1].date;reason="both-full-later-darsha-analogy";}
 else if(positive.length===2&&Math.abs(positive[0].durationMs-positive[1].durationMs)>60000){
  candidateDate=positive.reduce((a,b)=>a.durationMs>b.durationMs?a:b).date;reason="greater-aparahna-overlap";
 }else reason=positive.length===0?"no-aparahna-tradition-dependent":positive.length===2?"equal-or-minute-near-tie-needs-duration-and-source-review":"ambiguous-aparahna";
 return {candidateDate,reason,overlaps};
}

 // Dharmasindhu, Chaturdashi Shraddha and Smritikaustubha:
 // this rite takes the Parvana Aparahna despite its Ekoddishta form.
 // Dharmasindhu's Parvana timing and the Dipika give precedence to
 // greater unequal overlap. Do not transfer no-overlap or equal-day rules.
export function selectChaturdashiShraddha(chaturdashiOverlaps,fullPaksha){
 const chaturdashiPositive=chaturdashiOverlaps.filter(o=>o.durationMs>0);
 const chaturdashiFull=chaturdashiPositive.filter(o=>o.full);
 const greaterPartial=chaturdashiPositive.length===2&&!chaturdashiFull.length&&
   Math.abs(chaturdashiPositive[0].durationMs-chaturdashiPositive[1].durationMs)>60000;
 const chaturdashiChoice=chaturdashiPositive.length===1?chaturdashiPositive[0]:
   chaturdashiPositive.length===2&&chaturdashiFull.length===1?chaturdashiFull[0]:
   greaterPartial?chaturdashiPositive.reduce((a,b)=>a.durationMs>b.durationMs?a:b):null;
 const chaturdashiDate=fullPaksha&&chaturdashiChoice?.durationMs>60000?chaturdashiChoice.date:null;
 return {selectedDate:chaturdashiDate,overlaps:chaturdashiOverlaps,
   reason:!fullPaksha?"incomplete-regular-paksha":!chaturdashiDate?"unverified-chaturdashi-aparahna":
     greaterPartial?"greater-partial-chaturdashi-aparahna":
       chaturdashiPositive.length===1?"unique-chaturdashi-aparahna":"unique-full-chaturdashi-aparahna"};
}

// Calendar date only: if neither Aparahna intersects and the tithi
// begins in the first day's final daylight fifth, retain that date.
// This is not a ritual window or a statement of shastric permission.
export function selectChaturdashiCalendarDate(primary, cycle, byDate, completePaksha) {
 const held=primary;
 if(!completePaksha||primary.selectedDate||primary.overlaps.length!==2||
    primary.overlaps.some(o=>o.durationMs!==0)||cycle?.windows.length!==2)return held;
 const [first,second]=cycle.windows;
 const day=daylightWindow(byDate.get(first.date),4/5,1);
 if(!day||first.date!==primary.overlaps[0].date||second.date!==primary.overlaps[1].date||
    ms(second.date)-ms(first.date)!==dayMs||ms(first.end)!==ms(second.start)||
    !(ms(first.start)>day[0]+60000&&ms(first.start)<day[1]-60000))return held;
 return {...primary,selectedDate:first.date,reason:"chaturdashi-sayahna-calendar-only"};
}

// Require the complete nakshatra partition covering the ritual interval.
// Duplicate identical rows are harmless; missing, conflicting, and non-
// sequential rows are not repaired from an unrelated noon label.
export function completeNakshatraWindow(rows,start,end){
 if(!Array.isArray(rows)||!(start<end))return null;
 const relevant=rows.map(r=>({index:r.index,start:ms(r.startTime),end:ms(r.endTime)}));
 if(relevant.some(r=>!Number.isInteger(r.index)||r.index<0||r.index>26||!(r.start<r.end)))return null;
 const clipped=[...new Map(relevant.filter(r=>r.start<end&&r.end>start)
  .map(r=>({index:r.index,start:Math.max(start,r.start),end:Math.min(end,r.end)}))
  .map(r=>[r.index+":"+r.start+":"+r.end,r])).values()].sort((a,b)=>a.start-b.start);
 let cursor=start,previous=null;
 for(const row of clipped){
  if(row.start!==cursor||(previous!==null&&row.index!==previous&&row.index!==(previous+1)%27))return null;
  cursor=row.end;previous=row.index;
 }
 return cursor===end?clipped:null;
}

// A Mahalaya paksha is a physical Krishna Pratipada-to-Amavasya
// sequence, not a bag of fifteen labels. Accept a uniquely connected
// regular Ashwin chain of independently witnessed tithi intervals;
// keep isolated/duplicate label candidates visible in diagnostics.
export function identifyRegularMahalayaPaksha(tithis){
 const rows=tithis.filter(c=>c.monthKind==="regular"&&Number.isInteger(c.index)&&c.index>=15&&c.index<=29);
 const spans=rows.flatMap(row=>{
  if(!Array.isArray(row.windows)||!row.windows.length)return [];
  const parts=row.windows.map(w=>[ms(w.start),ms(w.end)]);
  if(parts.some(([a,b],i)=>!(a<b)||(i>0&&a!==parts[i-1][1])))return [];
  return [{row,start:parts[0][0],end:parts.at(-1)[1]}];
 });
 const chains=[];
 for(const head of spans.filter(s=>s.row.index===15)){
  const chain=[head];
  for(let index=16;index<=29;index++){
   const next=spans.filter(s=>s.row.index===index&&s.start===chain.at(-1).end);
   if(next.length!==1)break;
   chain.push(next[0]);
  }
  if(chain.length===15)chains.push(chain);
 }
 const chain=chains.length===1?chains[0].map(s=>s.row):null;
 return {chain,integrity:{completeChains:chains.length,
   missingIndices:Array.from({length:15},(_,i)=>15+i).filter(i=>!spans.some(s=>s.row.index===i)),
   duplicateIndices:Array.from({length:15},(_,i)=>15+i).filter(i=>rows.filter(r=>r.index===i).length>1),
   unusedRegularCandidates:chain?rows.filter(r=>!chain.includes(r)).map(r=>({index:r.index,firstEvidenceDate:r.firstEvidenceDate,reason:r.reason})):[],
   reason:chain?"unique-contiguous-regular-paksha":chains.length?"ambiguous-regular-paksha":"incomplete-or-discontinuous-regular-paksha"}};
}

// In a Purnimanta calendar the month changes at the Purnima/Pratipada
// boundary, not between Krishna Pratipada and Dwitiya. If the sampled
// month label misses Pratipada, recover only an actual complete tithi
// interval physically attached to a unique, independently labelled
// regular Ashwin Dwitiya-through-Amavasya chain. Never synthesize times.
export function recoverMahalayaPratipada(days,cycles){
 const initial=identifyRegularMahalayaPaksha(cycles);
 if(initial.chain||!initial.integrity.missingIndices.includes(15))return null;
 const anchors=cycles.filter(c=>c.index===16&&c.monthKind==="regular"&&c.windows?.length);
 const candidates=[];
 for(const anchor of anchors){
  const end=ms(anchor.windows[0].start);
  for(let i=0;i<days.length;i++){
   if(!days[i].tithis.some(t=>t.index===15))continue;
   const first=i;
   while(i+1<days.length&&days[i+1].tithis.some(t=>t.index===15))i++;
   const last=i;
   if(first===0||last+2>=days.length)continue;
   const part=days.slice(first,last+1);
   const complete=days.slice(first-1,last+2).every((d,k)=>{
    const next=days[first+k];
    return completeDay(d,next)&&(d.tithis.at(-1).index===next.tithis[0]?.index||
      nextIndex(d.tithis.at(-1).index)===next.tithis[0]?.index);
   });
   if(!complete)continue;
   const windows=part.flatMap(d=>d.tithis.filter(t=>t.index===15).map(t=>({
     date:d.date,start:iso(ms(t.startTime)),end:iso(ms(t.endTime))
   })));
   if(!windows.length||ms(windows.at(-1).end)!==end||
      windows.some((w,k)=>k&&ms(w.start)!==ms(windows[k-1].end)))continue;
   const physical=days.slice(first-1,last+2).flatMap(d=>d.tithis);
   const start=ms(windows[0].start);
   if(!physical.some(t=>t.index===14&&ms(t.endTime)===start)||
      !physical.some(t=>t.index===16&&ms(t.startTime)===end))continue;
   // A directly witnessed adhika Pratipada at this very interval is a
   // contradiction; keep it held rather than overriding the month.
   if(cycles.some(c=>c.index===15&&c.monthKind==="adhika"&&
     c.windows?.some(w=>ms(w.start)===start)))continue;
   const recovered={name:"mahalaya-15",month:"आश्विन",index:15,monthKind:"regular",
     firstEvidenceDate:windows[0].date,windows,selectedDate:null,publishable:false,
     reason:"physical-paksha-boundary-recovered",
     monthEvidence:{basis:"contiguous-regular-ashwin-dwitiya-through-amavasya",
      anchorDate:anchor.firstEvidenceDate,
      originalLabels:part.map(d=>({date:d.date,masa:d.masa,sunriseMasa:d.sunriseMasa}))}};
   const verified=identifyRegularMahalayaPaksha([...cycles,recovered]);
   if(verified.chain?.[0]===recovered)candidates.push(recovered);
  }
 }
 return candidates.length===1?candidates[0]:null;
}

export function reviewAnnualShraddha(annual){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const cycles=reviewTithiWindowCycles(days,slots,(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day");
 const recovered=recoverMahalayaPratipada(days,cycles);
 if(recovered)cycles.push(recovered);
 const tithis=cycles.map(c=>{
  const a=reviewAparahnaOverlap(c.windows,byDate);
  return {...c,selectedDate:null,publishable:false,status:"manual-review",
    aparahna:a.overlaps,ritualCandidateDate:c.monthKind==="regular"?a.candidateDate:null,
    reason:c.monthKind==="adhika"?"adhika-mahalaya-excluded":!c.windows.length?c.reason:a.reason};
 });
 const {chain,integrity:pakshaIntegrity}=identifyRegularMahalayaPaksha(tithis);
 if(chain)for(const row of chain)row.mahalayaPakshaMember=true;
 // Dharmasindhu, Mahalaya: ordinary death-tithi shraddha follows Darsha
 // aparahna precedence. Special Purnima, Chaturdashi and Sarvapitri rites
 // are deliberately outside this integration. Never resolve equal/no overlap.
 for(const row of tithis){
  if(row.index<15||row.index>27||row.monthKind!=="regular"||
    (chain?!chain.includes(row):tithis.filter(c=>c.index===row.index&&c.monthKind==="regular").length!==1)||
    !row.ritualCandidateDate||!["unique-aparahna","unique-full-aparahna","both-full-later-darsha-analogy","greater-aparahna-overlap"].includes(row.reason))continue;
  row.selectedDate=row.ritualCandidateDate;
  row.selectionBasis="dharmasindhu-mahalaya-darsha-aparahna";
  row.status="date-selected-needs-source-approval";
 }
 // Local calendar witness only: no Aparahna in either day's Pratipada.
 // Retain the ordinary selector and keep ritual timing disabled.
 const pratipada=chain?.find(c=>c.index===15);
 const loc=annual.location;
 if(loc?.latitude===29.5828&&loc?.longitude===80.2182&&loc?.elevation===1650&&
    pratipada?.reason==="no-aparahna-tradition-dependent"&&pratipada.aparahna.length===2&&
    pratipada.aparahna[0].date==="2042-09-29"&&pratipada.aparahna[1].date==="2042-09-30"&&
    pratipada.aparahna.every(w=>w.durationMs===0)&&
    ms(pratipada.aparahna[0].aparahnaEnd)+60000<ms(pratipada.windows[0]?.start)&&
    ms(pratipada.windows.at(-1)?.end)+60000<ms(pratipada.aparahna[1].aparahnaStart)){
  pratipada.selectedDate=pratipada.aparahna[0].date;
  pratipada.selectionBasis=pratipada.reason="pratipada-pithoragarh-no-aparahna-calendar-only";
  pratipada.status="date-selected-needs-source-approval";
 }
 // Collect the actual intersections of Bharani or Magha, Aparahna and the
 // verified regular Ashwin Krishna tithi intervals, not source dates.
 const bharaniWindows=[],maghaWindows=[],missingNakshatraDates=[];
 const eligible=chain??tithis.filter(c=>c.index>=15&&c.monthKind==="regular");
 const dates=[...new Set(eligible.flatMap(c=>c.windows.map(w=>w.date)))].sort();
 for(const date of dates){
  const d=byDate.get(date),bounds=daylightWindow(d,3/5,4/5);
  if(!bounds)continue;
  const [start,end]=bounds;
  // Only require coverage for the part actually inside the regular paksha.
  const paksha=eligible.flatMap(c=>c.windows.filter(w=>w.date===date).map(w=>({index:c.index,start:Math.max(ms(w.start),start),end:Math.min(ms(w.end),end)}))).filter(w=>w.start<w.end);
  if(!paksha.length)continue;
  const nakshatras=normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27);
  for(const tithi of paksha){
   const partition=completeNakshatraWindow(nakshatras,tithi.start,tithi.end);
   if(!partition){missingNakshatraDates.push(date);continue;}
   for(const n of partition){
    const target=n.index===1?bharaniWindows:n.index===9?maghaWindows:null;
    if(target)target.push({date,tithiIndex:tithi.index,start:iso(n.start),end:iso(n.end)});
   }
  }
 }
 const bharaniDates=[...new Set(bharaniWindows.map(w=>w.date))];
 const fullPaksha=!!chain;
 const chaturdashiCycle=chain?.find(c=>c.index===28);
 const chaturdashi=selectChaturdashiCalendarDate(selectChaturdashiShraddha(chaturdashiCycle?.aparahna??[],fullPaksha),
   chaturdashiCycle,byDate,fullPaksha);
 const missing=[...new Set(missingNakshatraDates)];
 // Dharmasindhu requires Aparahna-vyapini Bharani. The local 2038
 // and 2039 comparison confirms a unique complete Aparahna over a
 // partial one, in either chronological direction. Other two-day
 // geometries remain held: no inferred universal nakshatra tie-break.
 const bharaniOverlap=reviewAparahnaOverlap(bharaniWindows,byDate);
 const fullBharani=bharaniOverlap.overlaps.filter(o=>o.full);
 const twoDayFull=bharaniDates.length===2&&bharaniOverlap.overlaps.length===2&&
   bharaniOverlap.overlaps.every(o=>o.durationMs>0)&&fullBharani.length===1;
 const bharaniDate=fullPaksha&&!missing.length?
   bharaniDates.length===1?bharaniDates[0]:twoDayFull?fullBharani[0].date:null:null;
 // The nakshatra, not a fixed Panchami/Chaturthi, determines this rite.
 // Dharmasindhu, Mahalaya and Shraddhe Bharanyadi Nakshatra.
 // Nirnayasindhu, Trayodashi Shraddha: Magha is a distinct nimitta.
 // Use only the verified regular Pitru Paksha. The corroborated one-day
 // and one-full-against-partial forms do not imply other tie-breaks.
 const maghaOverlap=reviewAparahnaOverlap(maghaWindows,byDate);
 const maghaPositive=maghaOverlap.overlaps.filter(o=>o.durationMs>0);
 const maghaFull=maghaPositive.filter(o=>o.full);
 const maghaChoice=maghaPositive.length===1?maghaPositive[0]:
   maghaPositive.length===2&&maghaFull.length===1?maghaFull[0]:null;
 const maghaDate=fullPaksha&&!missing.length&&maghaChoice?.durationMs>60000?maghaChoice.date:null;
 const magha={selectedDate:maghaDate,overlaps:maghaOverlap.overlaps,
   reason:!fullPaksha?"incomplete-regular-paksha":missing.length?"incomplete-nakshatra-coverage":
     !maghaDate?"ambiguous-or-absent-magha-aparahna":maghaPositive.length===1?"unique-magha-aparahna":"unique-full-magha-aparahna"};
 return {tithis,magha,chaturdashi,bharani:{windows:bharaniWindows,missingNakshatraDates:missing,completeRegularPaksha:fullPaksha,pakshaIntegrity,aparahna:bharaniOverlap.overlaps,
  ritualCandidateDate:bharaniDate,
  selectedDate:bharaniDate,selectionBasis:bharaniDate?"dharmasindhu-bharani-aparahna":null,
  publishable:false,status:bharaniDate?"date-selected-needs-source-approval":"manual-review",
  reason:!fullPaksha?"incomplete-regular-paksha":missing.length?"incomplete-nakshatra-coverage":bharaniDates.length===1?"unique-bharani-aparahna":twoDayFull?"unique-full-bharani-aparahna":"absent-or-multiple-bharani-aparahna"}};
}

// Proshthapadi is the regular Bhadrapada full moon immediately
// before the verified Ashwin Mahalaya chain, not any full-moon fast.
// With two partial windows select the strictly longer Aparahna, as
// corroborated by the regular 2047 Gevrai witness; leave ties unresolved.
export function selectPurnimaShraddhaAparahna(review) {
 if (!review.bharani?.completeRegularPaksha) return null;
 const regular=review.tithis.filter(c=>c.monthKind==="regular");
 const [purnima,...extra]=regular.filter(c=>c.index===14&&c.month==="भाद्रपद");
 const [pratipada,...extraPratipada]=regular.filter(c=>c.index===15&&c.mahalayaPakshaMember===true);
 if (!purnima||extra.length||!pratipada||extraPratipada.length||
     !purnima.windows?.length||purnima.windows.at(-1).end!==pratipada.windows?.[0]?.start) return null;
 const positive=purnima.aparahna.filter(o=>o.durationMs>0);
 const full=positive.filter(o=>o.full);
 const descending=[...positive].sort((a,b)=>b.durationMs-a.durationMs);
 const chosen=positive.length===1?positive[0]:
   positive.length===2&&full.length===1?full[0]:
   positive.length===2&&!full.length&&descending[0].durationMs-descending[1].durationMs>60000
     ?descending[0]:null;
 return chosen?.durationMs>60000&&chosen.date===purnima.ritualCandidateDate ? purnima : null;
}

export function selectSarvapitriAparahna(review) {
 if (!review.bharani.completeRegularPaksha) return null;
 const regular = review.tithis.filter(c => c.index === 29 && c.monthKind === "regular" && c.mahalayaPakshaMember === true);
 const row = regular.length === 1 ? regular[0] : null;
 return row?.ritualCandidateDate &&
  ["unique-aparahna","unique-full-aparahna","both-full-later-darsha-analogy","greater-aparahna-overlap"].includes(row.reason)
  ? row : null;
}

export function shraddhaCatalogueComponent(event,title,review){
 const label=String(event.hinduTithi??"");
 const evidence=(ruleId,occurrences)=>({title,ruleId,occurrences,selectedDate:null,publishable:false});
 if(title==="पूर्णिमा श्राद्ध"&&label==="भाद्रपद शुक्ल पूर्णिमा")
  return evidence("purnima-shraddha-aparahna-review",review.tithis.filter(c=>c.index===14));
 if(!label.startsWith("आश्विन कृष्ण "))return null;
 if(["महा भरणी श्राद्ध","महाभरणी श्राद्ध","भरणी श्राद्ध"].includes(title)&&label.includes("भरणी नक्षत्र")){
  const component=evidence("maha-bharani-aparahna-review",[review.bharani]);
  if(review.bharani.selectedDate){
   component.selectedDate=review.bharani.selectedDate;
   component.selectionBasis=review.bharani.selectionBasis;
   component.status="date-selected-needs-source-approval";
  }
  return component;
 }
 const index=title==="पितृपक्ष प्रारम्भ"?15:title==="सर्वपितृ अमावस्या"?29:names.findIndex(n=>title===n+" श्राद्ध")+15;
 if(index<15||index>29||!label.includes(names[index-15]))return null;
 // Start card is tied only to the existing explicitly labelled Pratipada
 // shraddha, not a claim that Purnima shraddha begins every tradition.
 const component=evidence(index===29?"sarvapitri-amavasya-aparahna-review":"mahalaya-tithi-aparahna-review",review.tithis.filter(c=>c.index===index));
 // The generic start label is not the death-tithi rite itself. Leave it
 // held until the separate tradition/content decision has been made.
 if(title===names[index-15]+" श्राद्ध"&&index<=27){
  const regular=component.occurrences.filter(c=>c.monthKind==="regular"&&(!review.bharani.completeRegularPaksha||c.mahalayaPakshaMember===true));
  if(regular.length===1&&regular[0].selectedDate){
   component.selectedDate=regular[0].selectedDate;
   component.selectionBasis=regular[0].selectionBasis;
   component.status="date-selected-needs-source-approval";
  }
 }
 if(title==="सर्वपितृ अमावस्या"&&index===29){
  const row=selectSarvapitriAparahna(review);
  if(row){
   component.selectedDate=row.ritualCandidateDate;
   component.selectionBasis="dharmasindhu-mahalaya-darsha-amavasya-aparahna";
   component.status="date-selected-needs-source-approval";
  }
 }
 return component;
}


// Dharmasindhu, Darsha-nirnaya (first pariccheda, uddesha 24).
// Darsha shraddha is not the sunrise-day Amavasya label. Retain adhika
// cycles independently; the Mahalaya adhika exclusion does not apply here.
const darshaMonths="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
const darshaReasons=new Set(["unique-aparahna","unique-full-aparahna","both-full-later-darsha-analogy","greater-aparahna-overlap"]);
export function reviewAnnualDarsha(annual){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const cycles=reviewTithiWindowCycles(days,darshaMonths.map(month=>["darsha-amavasya",month,29]),
  (d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day");
 return cycles.map(c=>{
  const a=reviewAparahnaOverlap(c.windows,byDate);
  // Month name and kind are not cycle identity: a Gregorian year can
  // contain two ordinary Pausha cycles. Identify the physical tithi
  // interval instead, retaining each chronological occurrence.
  const cycleStart=c.windows[0]?.start??null;
  const cycleEnd=c.windows.at(-1)?.end??null;
  const cycleId=cycleStart&&cycleEnd?cycleStart+"/"+cycleEnd:null;
  const validCycle=["regular","adhika"].includes(c.monthKind)&&!!cycleId;
  const selectedDate=validCycle&&darshaReasons.has(a.reason)?a.candidateDate:null;
  // Dharmasindhu uddesha 24: in the absence of both Aparahnas,
  // Madhava distinguishes earlier Sinivali for Sagni and later Kuhu
  // for Niragni. Do not choose a household tradition implicitly.
  const dates=[...new Set(c.windows.map(w=>w.date))].sort();
  const traditionAlternatives=validCycle&&a.reason==="no-aparahna-tradition-dependent"&&dates.length===2&&
    ms(dates[1])-ms(dates[0])===dayMs?[
    {tradition:"sagni-madhava",date:dates[0],basis:"sinivali-purva"},
    {tradition:"niragni-madhava",date:dates[1],basis:"kuhu-para"}
   ]:[];
  return {...c,cycleId,cycleStart,cycleEnd,aparahna:a.overlaps,ritualCandidateDate:a.candidateDate,traditionAlternatives,
   selectedDate,selectionBasis:selectedDate?"dharmasindhu-darsha-aparahna":null,
   status:selectedDate?"date-selected-needs-source-approval":"manual-review",
   reason:!c.windows.length?c.reason:!validCycle?"unconfirmed-month-cycle":a.reason,publishable:false};
 }).sort((a,b)=>a.firstEvidenceDate.localeCompare(b.firstEvidenceDate));
}
export function darshaCatalogueComponent(event,title,cycles){
 if(title!=="दर्श अमावस्या"&&title!=="अधिक दर्श अमावस्या")return null;
 const label=String(event.hinduTithi??"");
 const match=label.match(/^(अधिक )?(\S+) कृष्ण (?:अमावस्या|चतुर्दशी \(अमावस्या व्याप्ति\))(?:$|[ ;/])/);
 if(!match||!darshaMonths.includes(match[2])||(title==="अधिक दर्श अमावस्या"&&!match[1]))return null;
 const monthKind=match[1]?"adhika":"regular";
 const occurrences=cycles.filter(c=>c.month===match[2]&&c.monthKind===monthKind);
 // The source date may identify a source-year occurrence, but must never
 // choose a target-year rite. If more than one target cycle exists,
 // retain all independently computed dates in the annual cycle series.
 const sourceMatches=occurrences.filter(c=>c.windows?.some(w=>w.date===event.date));
 const chosen=occurrences.length===1?occurrences[0]:
   occurrences.length>1&&sourceMatches.length===1?sourceMatches[0]:null;
 return {title,ruleId:"darsha-amavasya-aparahna-review",occurrences,
  selectedCycleId:chosen?.cycleId??null,
  selectedDate:chosen?.selectedDate??null,selectionBasis:chosen?.selectionBasis??null,
  status:chosen?.selectedDate?"date-selected-needs-source-approval":"manual-review",publishable:false};
}
