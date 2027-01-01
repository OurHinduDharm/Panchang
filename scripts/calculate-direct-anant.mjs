// Dharmasindhu's ordinary six-ghatika dawn rule for Anant Vrat.
// This is neither a Ganesh Visarjan rule nor a public puja-time calculation.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

const key="अनंत चतुर्दशी", ruleId="anant-bhadrapada-chaturdashi-udaya", ruleVersion="1";
const label="भाद्रपद शुक्ल चतुर्दशी";
const basis="dharmasindhu-regular-unique-six-ghatika-sunrise";
const skippedDawn="dharmasindhu-regular-skipped-sunrise-madhyahna";
const ms=Date.parse,minute=60000;

export function reviewAnantChaturdashi(dailyPanchang){
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const rows=reviewTithiWindowCycles(days,[["anant","भाद्रपद",13]],
    (d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day").filter(r=>r.monthKind!=="adhika");
  if(rows.length!==1||rows[0].monthKind!=="regular")return null;
  // When Chaturdashi is absent at both dawns, use its actual civil
  // observance day only if it begins in the morning, spans all of
  // Madhyahna and ends before the following dawn. No time is exposed.
  if(rows[0].windows.length===1){
    const w=rows[0].windows[0];
    if(Number(w.date.slice(0,4))<2041)return null;
    const day=days.find(d=>d.date===w.date);
    const rise=ms(day?.sunrise),set=ms(day?.sunset),next=ms(day?.nextSunrise);
    const daylight=set-rise,on=ms(w.start),off=ms(w.end);
    if(daylight>0&&rise+minute<on&&on+minute<rise+daylight/5&&
       rise+3*daylight/5+minute<off&&off+minute<next)return {date:w.date,basis:skippedDawn};
    return null;
  }
  if(rows[0].windows.length!==2)return null;
  const [before,udaya]=rows[0].windows;
  const day=days.find(d=>d.date===udaya.date),prev=days.find(d=>d.date===before.date);
  const rise=ms(day.sunrise),set=ms(day.sunset),next=ms(day.nextSunrise);
  const onset=ms(before.start),end=ms(udaya.end);
  // Six fixed ghatis and the first fifth of local daylight both have
  // to fit, with a margin for the annual scanner. Unconfirmed short,
  // repeated or skipped dawn patterns must not enter this ordinary rule.
  if(ms(udaya.date)-ms(before.date)!==86400000||ms(before.end)!==rise||ms(udaya.start)!==rise||
     !(ms(prev.sunrise)+minute<onset&&onset+minute<rise&&rise<set&&
       rise+Math.max(144*minute,(set-rise)/5)+minute<end&&end+minute<next))return null;
  return {date:udaya.date,basis};
}

export function calculateDirectAnant({annual,catalogue}){
  const {year,dailyPanchang}=annual;
  const rows=catalogue.templates.filter(t=>t.key===key),[template]=rows;
  if(rows.length!==1||template.title!==key||!template.description?.trim()||
     template.muhurtaRule||!inPublicFestivalScope(template))throw Error("Invalid Anant Chaturdashi template");
  const evidence=reviewAnantChaturdashi(dailyPanchang);
  const identity={occurrenceId:[year,ruleId,key].join(":"),contentKey:key,ruleId,ruleVersion};
  const selected=evidence?.date.startsWith(year+"-");
  return {year,scope:"anant-chaturdashi",inventory:{year,records:[{...identity,mode:"automatic"}]},
    automatic:{year,records:[selected?{...identity,date:evidence.date,selectedDate:evidence.date,hinduTithi:label,
      calculationStatus:"selected",calculationEvidence:evidence.basis}:{...identity,calculationStatus:"unresolved"}]},
    catalogue:{templates:[template]},ruleBindings:[{contentKey:key,ruleId,ruleVersion,
      source:"Dharmasindhu Bhadrapada Ananta Vrat, ordinary six-ghatika sunrise. Date only."}]};
}
