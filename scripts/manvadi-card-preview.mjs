/** Prepare independent monthly-card-shaped candidates, never publish them.
 * Stable wording comes from the shared content master. Dates, month labels
 * and optional fasting guidance come from the reviewed annual inventory.
 * Legacy combined cards are comparison evidence only, not rewritten here.
 */
import {shuklaManvadi,krishnaManvadiShraddhaPreference} from "../manvadi-observances.mjs";

const months=["जनवरी","फरवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];
const tithis=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा"];
function validDate(date,year){
  if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||(year!=null&&!date.startsWith(year+"-")))return false;
  const d=new Date(date+"T00:00:00Z");
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===date;
}
const label=date=>Number(date.slice(8))+" "+months[Number(date.slice(5,7))-1];
const normalize=value=>String(value??"").normalize("NFKC").replace(/\s+/g,"").replace(/तिथि$/,"").replace(/^(स्वयंभुव|स्वयम्भुव)/,"स्वायम्भुव");
const contentFields=["articleUrl","articleLabel","secondaryArticleUrl","secondaryArticleLabel","muhurtaRule","muhurtaRules"];

export function buildManvadiCardPreview({year,inventory,catalogue,sourceMonths=[]}){
  if(!Number.isInteger(year)||!Array.isArray(catalogue?.templates)||!Array.isArray(inventory?.shukla?.occurrences)||
    !Array.isArray(inventory?.preferredKrishnaShraddha?.occurrences))throw new Error("Manvadi preview requires an annual inventory and shared content master");
  const keys=new Map();
  for(const t of catalogue.templates){
    if(typeof t.key!=="string"||keys.has(t.key))throw new Error("Invalid or duplicate shared content key");
    keys.set(t.key,t);
  }
  const cards=[],held=[],seen=new Set();
  const add=(row,key,hinduTithi,displayTitle,ruleId)=>{
    const date=row.candidateDate;
    const t=keys.get(key);
    if(!t||!t.description||!validDate(date,year)||!["regular","adhika"].includes(row.monthKind)){
      held.push({contentKey:key,reason:"missing-content-or-confirmed-date",candidateDate:date??null});return;
    }
    // More than one normal lunation of the same named month can occur in a
    // Gregorian year. Reject the same physical occurrence, not another date.
    const unique=key+"::"+row.monthKind+"::"+row.firstEvidenceDate;
    if(seen.has(unique))throw new Error("Duplicate Manvadi occurrence: "+unique);
    seen.add(unique);
    let note="";
    if(row.upavasaNote){
      const prior=row.upavasaCandidateDate;
      if(!validDate(prior)||Date.parse(date)-Date.parse(prior)!==86400000){
        held.push({contentKey:key,reason:"invalid-conditional-upavasa-date",candidateDate:date});return;
      }
      note=row.upavasaNote.replace(prior,label(prior)+(prior.slice(0,4)!==date.slice(0,4)?" "+prior.slice(0,4):""));
    }
    const conversion=row.amantaMonthEvidence
      ?"इस चान्द्र मास की अमान्त संज्ञा "+row.amantaMonthEvidence.label+" और इस तिथि की पूर्णिमान्त संज्ञा "+(row.purnimantaMonthKind==="adhika"?"अधिक ":"")+row.month+" है।":"";
    const event={date,dateLabel:label(date),title:displayTitle||t.title,
      description:[t.description,conversion,note].filter(Boolean).join("\n\n"),category:t.category,
      hinduTithi,reviewStatus:"needs-review",showReviewStatus:true};
    for(const k of contentFields)if(t[k])event[k]=structuredClone(t[k]);
    cards.push({contentKey:key,ruleId,monthKind:row.monthKind,
      reviewStatus:"needs-review",publishable:false,event});
  };
  for(const row of inventory.shukla.occurrences){
    const slot=shuklaManvadi.find(([name,month,index])=>row.name===name&&row.month===month&&row.index===index);
    if(!slot){held.push({reason:"unknown-shukla-slot",candidateDate:row.candidateDate??null});continue;}
    const key=slot[0]+" मन्वादि तिथि";
    const prefix=row.monthKind==="adhika"?"अधिक ":"";
    add(row,key,prefix+row.month+" शुक्ल "+tithis[row.index],prefix+(keys.get(key)?.title??key),"manvadi-shukla-shraddha");
  }
  for(const row of inventory.preferredKrishnaShraddha.occurrences){
    const slot=krishnaManvadiShraddhaPreference.find(s=>s.id===row.id);
    if(!slot||row.index!==slot.index||row.amantaMonthEvidence?.month!==slot.amantaMonth){
      held.push({reason:"unknown-krishna-slot-or-source-month",candidateDate:row.candidateDate??null});continue;
    }
    const prefix=row.purnimantaMonthKind==="adhika"?"अधिक ":"";
    add(row,slot.name,prefix+row.month+" "+slot.tithiLabel,row.name,"manvadi-krishna-shraddha");
  }
  cards.sort((a,b)=>a.event.date.localeCompare(b.event.date)||a.contentKey.localeCompare(b.contentKey,"hi"));
  // Stable within-year ordinal distinguishes regular repeats without putting
  // Gregorian dates into an observance identity. All annual inputs are sorted.
  const ordinals=new Map();
  for(const card of cards){
    const base=card.contentKey+"::"+card.monthKind;
    const ordinal=(ordinals.get(base)??0)+1;
    ordinals.set(base,ordinal);
    card.occurrenceId=base+"::"+ordinal;
  }
  // Do not assign a combined legacy description/link to any new independent
  // card. Record exact component matches and leave unmatched names explicit.
  const comparison=[];
  for(const source of sourceMonths.flatMap(m=>m.events??[])){
    const components=String(source.title??"").split(/\s+\/\s+/);
    for(const component of components.filter(t=>t.includes("मन्वादि"))){
      const matched=cards.filter(c=>normalize(c.contentKey)===normalize(component));
      comparison.push({sourceDate:source.date,sourceTitle:source.title,component,
        combined:components.length>1,candidateDates:matched.map(c=>c.event.date),
        disposition:matched.length?"compare-independent-card":"name-mapping-needs-review"});
    }
  }
  return {year,status:"needs-review",publishable:false,counts:{cards:cards.length,held:held.length,
    legacyComponents:comparison.length,combinedLegacyComponents:comparison.filter(c=>c.combined).length},
    cards,held,comparison};
}
