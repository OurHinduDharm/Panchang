// Bind existing offline calculations to reviewed catalogue identities. The source
// date identifies a card only. The resolver receives the target Panchanga.
import {shuklaManvadi} from "../manvadi-observances.mjs";
import {resolveFestivalObservanceFromAnnualPanchang,resolveAnnualShuklaManvadi,resolveAnnualYamaDvitiya,reviewAnnualYugadi} from "../festival-rule-engine.mjs";
import {buildAvatarComponentReview} from "./review-avatar-components.mjs";
import {buildVaishakhaTritiyaComponentReview} from "./review-vaishakha-tritiya-components.mjs";
import {buildSiddhilakshmiReview} from "./review-siddhilakshmi-jayanti.mjs";

export function annualCatalogueEvidence({annual,sourceMonths,year}) {
  const days = annual.dailyPanchang;
  const manvadi = resolveAnnualShuklaManvadi(days);
  const yama = resolveAnnualYamaDvitiya(days);
  const yugadi = reviewAnnualYugadi(days);
  const tritiya = buildVaishakhaTritiyaComponentReview(annual,yugadi);
  const siddhi = buildSiddhilakshmiReview(annual);
  const avatars = buildAvatarComponentReview({annual,sourceMonths,year,manvadi});
  const byName = new Map();
  function bind(title,month,index,ruleId,occurrences,candidate) {
    byName.set(title,{month,index,component:{title,ruleId,occurrences,selectedDate:candidate??null,publishable:false}});
  }
  const aliases = new Map([["रुद्रसावर्णि","रुद्र सावर्णि मन्वादि तिथि"],["दक्षसावर्णि","दक्ष सावर्णि मन्वादि तिथि"],["धर्मसावर्णि","धर्मसावर्णि मन्वादि"]]);
  for (const [name,month,index] of shuklaManvadi) {
    const rows = manvadi.filter(row=>row.name===name);
    for (const title of [name+" मन्वादि तिथि",aliases.get(name)].filter(Boolean))
      bind(title,month+" शुक्ल",index,"shukla-manvadi-purvahna",rows,rows.length===1 && rows[0].monthKind==="regular" ? rows[0].selectedDate : null);
  }
  const matangi = tritiya.components.find(c=>c.id==="matangi-jayanti");
  bind("मातंगी महाविद्या जयंती","वैशाख शुक्ल",2,matangi.id,[matangi],matangi.candidateDate);
  bind("सिद्धिलक्ष्मी जयंती","वैशाख शुक्ल",10,"siddhilakshmi-jayanti",[siddhi],siddhi.candidateDate);
  for(const title of ["भैया दूज / यम द्वितीया",yama.contentKey])
    bind(title,"कार्तिक शुक्ल",1,yama.ruleId,[yama],yama.selectedDate);
  // The shraddha slot has independent geometry. The Yuga names remain disputed.
  for (const [title,month,index,id] of [
    ["त्रेतायुगादि तिथि (त्रेतायुग का आरंभ)","वैशाख शुक्ल",2,"vaishakha-shukla-tritiya"],
    ["कलियुगादि तिथि (कलियुग का आरंभ)","आश्विन कृष्ण",27,"ashwina-krishna-trayodashi"],
    ["सतयुगादि तिथि (सतयुग का आरंभ)","कार्तिक शुक्ल",8,"kartika-shukla-navami"],
    ["द्वापरादि तिथि (द्वापरयुग का आरंभ)","फाल्गुन कृष्ण",29,"phalguna-krishna-amavasya"]
  ]) bind(title,month,index,id,id==="vaishakha-shukla-tritiya" ? tritiya.components.find(c=>c.id==="yugadi-shraddha").occurrences : yugadi.filter(row=>row.slotId===id),null);

  const nirjalaRule="ekadashi-smarta-udaya";
  const nirjala=resolveFestivalObservanceFromAnnualPanchang({id:"nirjala",dateType:"tithi",ruleId:nirjalaRule,
    lunarMonth:"ज्येष्ठ",paksha:"शुक्ल पक्ष",monthKind:"regular",targetTithiIndex:10},year,days);
  bind("निर्जला एकादशी","ज्येष्ठ शुक्ल",10,nirjalaRule,[nirjala],nirjala.selectedDate);

  const avatarCards = new Map(avatars.cards.map(card=>[card.recordKey,card]));
  const tithiNames=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा"];
  function sourceMatches(event,month,index){
    const label=event.hinduTithi;
    const tithi=index===29 ? "अमावस्या" : tithiNames[index%15];
    return typeof label==="string" && label.startsWith(month+" ") && label.includes(tithi);
  }
  function componentsFor(event) {
    const names = byName.has(event.title) ? [event.title] : event.title.split(/\s+\/\s+/);
    const avatar = avatarCards.get(event.date+"::"+event.title);
    return names.flatMap(title=>{
      const binding = byName.get(title);
      if (binding && sourceMatches(event,binding.month,binding.index)) return [binding.component];
      const match = avatar?.components.find(c=>c.title===title && c.selector && sourceMatches(event,c.selector.lunarMonth+" शुक्ल",c.selector.targetTithiIndex));
      return match ? [{...match,ruleId:match.selector.ruleId}] : [];
    });
  }
  return {componentsFor,reports:{yamaDvitiya:yama,shuklaManvadi:manvadi,yugadiReview:yugadi,
    vaishakhaTritiyaComponents:tritiya,avatarComponents:avatars,siddhilakshmiReview:siddhi}};
}
