// Nirnayasindhu discusses the Chaturthi-associated Tritiya separately for
// Chaitra Gauri-Shiva worship and Bhadrapada Haritalika. Dharmasindhu's
// Gauri rule also admits a short later tail, and the Dvitiya-associated
// day when the later dawn has no Tritiya. Neither rule sets a puja time.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

const profiles=[
  {key:"⭐ हरतालिका तीज",title:"हरतालिका तीज",month:"भाद्रपद",ruleId:"haritalika-bhadrapada-tritiya-chaturthi",
    catalogueTitle:"⭐ हरतालिका तीज"},
  {key:"गौरी पूजा गणगौर",title:"गौरी पूजा / गणगौर",month:"चैत्र",ruleId:"gangaur-chaitra-tritiya-chaturthi",
    catalogueTitle:"गौरी पूजा / गणगौर"},
];
const laterBasis="nirnayasindhu-regular-chaturthi-associated-tritiya";
const skippedBasis="dharmasindhu-gauri-tritiya-no-later-dawn";
const ms=Date.parse,minute=60000,dayMs=86400000;

function review(days,p){
  const rows=reviewTithiWindowCycles(days,[[p.ruleId,p.month,2]],
    (d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day").filter(r=>r.monthKind!=="adhika");
  if(rows.length!==1||rows[0].monthKind!=="regular")return null;
  const [first,later]=rows[0].windows;
  if(!first||rows[0].windows.length>2)return null;
  const i=days.findIndex(d=>d.date===first.date),day=days[i],next=days[i+1],after=days[i+2];
  const start=ms(first.start),rise=ms(day?.sunrise),set=ms(day?.sunset),followingRise=ms(next?.sunrise);
  const before=day?.tithis.find(r=>ms(r.endTime)===start);
  if(before?.index!==1||!(rise+minute<start&&start+minute<followingRise))return null;
  if(!later){
    const end=ms(first.end),following=day.tithis.find(r=>ms(r.startTime)===end);
    // In the two verified skipped cases the complete interval belongs to
    // just this ritual day (and contains sunset); the next dawn is already
    // Chaturthi. Do not infer a date from a missing sunrise row.
    if(following?.index!==3||next.tithis[0]?.index!==3||
       !(start+minute<set&&set+minute<end&&end+minute<followingRise))return null;
    return {date:first.date,basis:skippedBasis};
  }
  const end=ms(later.end);
  if(ms(later.date)-ms(first.date)!==dayMs||ms(first.end)!==followingRise||ms(later.start)!==followingRise||
     next.tithis[0]?.index!==2||next.tithis[1]?.index!==3||ms(next.tithis[1]?.startTime)!==end||
     !(followingRise+minute<end&&end+minute<ms(after?.sunrise)))return null;
  return {date:later.date,basis:laterBasis};
}

const contexts=daily=>normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(daily));
export const reviewHaritalikaTeej=daily=>review(contexts(daily),profiles[0]);
export const reviewGangaur=daily=>review(contexts(daily),profiles[1]);

export function calculateDirectGauriTritiya({annual,catalogue}){
  const {year,dailyPanchang}=annual,days=contexts(dailyPanchang);
  const inventory=[],automatic=[],templates=[],ruleBindings=[];
  for(const p of profiles){
    const {key,ruleId,month}=p,ruleVersion="1";
    const rows=catalogue.templates.filter(t=>t.key===key),[template]=rows;
    if(rows.length!==1||template.title?.trim()!==p.catalogueTitle||!template.description?.trim()||
       template.muhurtaRule||!inPublicFestivalScope(template))throw Error("Invalid Gauri Tritiya template: "+key);
    const identity={occurrenceId:[year,ruleId,key].join(":"),contentKey:key,ruleId,ruleVersion};
    const evidence=review(days,p);
    const selected=evidence?.date.startsWith(year+"-");
    inventory.push({...identity,mode:"automatic"});
    automatic.push(selected?{...identity,date:evidence.date,selectedDate:evidence.date,
      hinduTithi:month+" शुक्ल तृतीया",calculationStatus:"selected",calculationEvidence:evidence.basis}:
      {...identity,calculationStatus:"unresolved"});
    templates.push({...template,title:p.title});
    ruleBindings.push({contentKey:key,ruleId,ruleVersion,
      source:"Nirnayasindhu ("+month+" Shukla Tritiya) and Dharmasindhu (Tritiya, Gauri rule). Date only."});
  }
  return {year,scope:"gauri-tritiya",inventory:{year,records:inventory},automatic:{year,records:automatic},
    catalogue:{templates},ruleBindings};
}
