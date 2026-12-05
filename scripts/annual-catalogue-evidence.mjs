// Bind existing offline calculations to reviewed catalogue identities. The source
// date identifies a card only. The resolver receives the target Panchanga.
import {reviewAnnualChandraDarshan,reviewAnnualDwitiyaNamaskara,chandraDarshanComponent} from "./annual-chandra-darshan-evidence.mjs";
import {reviewAnnualShraddha,shraddhaCatalogueComponent,reviewAnnualDarsha,darshaCatalogueComponent} from "./annual-shraddha-evidence.mjs";
import {reviewAnnualAutumnNights,autumnNightComponent} from "./annual-autumn-night-evidence.mjs";
import {reviewAnnualDaytimeObservances,daytimeObservanceComponent} from "./annual-daytime-observance-evidence.mjs";
import {sharedSlotEvidence} from "./annual-shared-slot-evidence.mjs";
import {integrateAdjacentMonthlyCycles} from "./annual-adjacent-monthly-cycles.mjs";
import {reviewAnnualPurnima,purnimaCatalogueComponent} from "./annual-purnima-evidence.mjs";
import {reviewAnnualMonthlySkanda,monthlySkandaCatalogueComponent} from "./annual-monthly-skanda-evidence.mjs";
import {reviewAnnualMahaAshtami,reviewAnnualMonthlyDurgashtami,monthlyDurgashtamiCatalogueComponent} from "./annual-monthly-durgashtami-evidence.mjs";
import {getFestivalMuhurta} from "../festival-muhurta.js";
import {buildVaruniCandidates} from "../special-punya-kaal.mjs";
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {GOVATSA_RULE_ID,selectGovatsaPradoshaDay,reviewExistingNightRituals,reviewAnnualKarakaChaturthi,reviewAnnualBala,reviewAnnualHolika,reviewAnnualNarak,reviewAnnualNavratri,navratriCatalogueComponent} from "./annual-existing-ritual-evidence.mjs";
import {reviewSaraswatiNakshatra,saraswatiCatalogueComponent} from "./annual-navratri-evidence.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {krishnaManvadiShraddhaPreference,preferredKrishnaManvadiShraddha,shuklaManvadi} from "../manvadi-observances.mjs";
import {resolveFestivalObservanceFromAnnualPanchang,resolveAnnualShuklaManvadi,resolveAnnualYamaDvitiya,reviewAnnualYugadi} from "../festival-rule-engine.mjs";
import {buildAvatarComponentReview} from "./review-avatar-components.mjs";
import {buildVaishakhaTritiyaComponentReview} from "./review-vaishakha-tritiya-components.mjs";
import {buildSiddhilakshmiReview} from "./review-siddhilakshmi-jayanti.mjs";

import {findAnnualSolarIngress} from "./annual-solar-ingress.mjs";

export const RASHI_NAMES=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुम्भ","मीन"];
const IST_DATE=t=>new Date(t+330*60000).toISOString().slice(0,10);
const validTime=t=>typeof t==="string"&&Number.isFinite(Date.parse(t));

export function sankrantiContentKey(rashi) {
  if (rashi === "मकर") return "मकर संक्रांति सूर्य उत्तरायण प्रारम्भ";
  if (rashi === "मेष") return "मेष संक्रांति सौर नववर्ष";
  return rashi + (rashi === "कर्क" ? " संक्रान्ति" : " संक्रांति");
}

// Recalculate real annual inputs from sunrise sign changes, including older
// exports whose stored ingress search used noon as the bracket. The evidence
// adapter can also consume a supplied series of moments without recomputing it.
export function reviewAnnualSankranti(days, {fromEphemeris = false} = {}){
  const moments = fromEphemeris ? [] : [...new Set(days.flatMap(d => (d.sankrantiTimes ?? [])
    .filter(validTime).map(t => new Date(t).toISOString())))];
  const byDate=new Map(days.map((d,i)=>[d.date,i]));
  return RASHI_NAMES.map((rashi,index)=>{
    const transitions=[], candidates=[];
    for(let i=1;i<days.length;i++){
      const previous=days[i-1],current=days[i];
      if(current.sunRashiIndex!==index || previous.sunRashiIndex!==(index+11)%12 ||
          Date.parse(current.date)-Date.parse(previous.date)!==86400000) continue;
      const pair={before:previous.date,after:current.date};
      transitions.push(pair);
      const times=fromEphemeris ? [findAnnualSolarIngress(previous,current)].filter(Boolean)
        : moments.filter(t=>Date.parse(t)>Date.parse(previous.sunrise)&&Date.parse(t)<=Date.parse(current.sunrise));
      for(const moment of times) candidates.push({moment,...pair});
    }
    const evidence=candidates.length===1&&transitions.length===1?candidates[0]:null;
    let windows=[],ritualDate=null,ingressDate=null;
    if(evidence){
      ingressDate=IST_DATE(Date.parse(evidence.moment));
      const i=byDate.get(ingressDate),d=days[i],next=days[i+1];
      if(d&&next&&Date.parse(next.date)-Date.parse(d.date)===86400000&&
          [d.sunrise,d.sunset,next.sunrise,next.sunset].every(validTime)&&
          Date.parse(d.sunrise)<Date.parse(d.sunset)&&Date.parse(d.sunset)<Date.parse(next.sunrise)&&Date.parse(next.sunrise)<Date.parse(next.sunset)){
        const result=getFestivalMuhurta({muhurtaRule:"sankranti-punya-kala"},{sankrantiMoment:evidence.moment,
          sankrantiRashiIndex:index,sunrise:d.sunrise,sunset:d.sunset,nextSunrise:next.sunrise,nextSunset:next.sunset,timeZone:"Asia/Kolkata"});
        if(result?.status==="calculated"){
          windows=result.windows.map(w=>({label:w.label,start:w.start.toISOString(),end:w.end.toISOString()}));
          if(windows.length&&IST_DATE(Date.parse(windows[0].start))===IST_DATE(Date.parse(windows[0].end)))ritualDate=IST_DATE(Date.parse(windows[0].start));
        }
      }
    }
    return {rashi,index,transitions,candidates,ingressDate,ritualCandidateDate:ritualDate,windows,
      status:"manual-review",selectedDate:null,publishable:false,
      reason:!evidence?"missing-or-ambiguous-ingress":!ritualDate?"missing-punya-kala-evidence":"existing-punya-kala-policy-needs-date-approval"};
  });
}

export function reviewAnnualVaruni(days,location=null){
  // The annual export has tithi and nakshatra intervals, but older exports
  // lack yoga intervals. Do not infer Shubha from a noon yoga label.
  const contexts=buildFestivalRuleContexts(days);
  const byDate=new Map(days.map(d=>[d.date,d]));
  const scan=contexts.map(day=>{
    const raw=byDate.get(day.date);
    return {...day,tithis:day.tithis,nakshatras:raw?.nakshatraIntervals??[],yogas:raw?.yogaIntervals??[]};
  });
  const labels=["वारुणी योग","महावारुणी योग","महामहावारुणी योग"];
  const candidates=buildVaruniCandidates(scan).map(row=>({...row,location:location?.name??null,selectedDate:null,publishable:false}));
  return {candidates,missingYogaIntervals:scan.some(d=>!d.yogas.length),
    missingTithiOrNakshatraIntervals:scan.some(d=>!d.tithis.length||!d.nakshatras.length),
    status:"review-only-not-approved",publishable:false,labels};
}

export function annualCatalogueEvidence({annual,sourceMonths,year,astronomy=null,gangaEphemeris=null,adjacentMonthlyCycleReview=null}) {
  const days = annual.dailyPanchang;
  const manvadi = resolveAnnualShuklaManvadi(days);
  const yama = resolveAnnualYamaDvitiya(days);
  const yugadi = reviewAnnualYugadi(days);
  const tritiya = buildVaishakhaTritiyaComponentReview(annual,yugadi);
  const siddhi = buildSiddhilakshmiReview(annual);
  const avatars = buildAvatarComponentReview({annual,sourceMonths,year,manvadi});
  const sharedComponent = sharedSlotEvidence(annual,astronomy);
  const byName = new Map();
  const sankrantiReview=reviewAnnualSankranti(days,{fromEphemeris:true});
  const varuniReview=reviewAnnualVaruni(days,annual.location);
  const nightRitualReview=reviewExistingNightRituals(days);
  const balaReview=reviewAnnualBala(days);
  const holikaReview=reviewAnnualHolika(days);
  const narakReview=reviewAnnualNarak(days);
  const navratriReview=reviewAnnualNavratri(days);
  const saraswatiReview=reviewSaraswatiNakshatra(annual,navratriReview);
  const chandraDarshanReview=reviewAnnualChandraDarshan(annual,astronomy);
  const daytimeObservanceReview=reviewAnnualDaytimeObservances(annual,gangaEphemeris);
  const autumnNightReview=reviewAnnualAutumnNights(annual,astronomy);
  const shraddhaReview=reviewAnnualShraddha(annual);
  const darshaReview=integrateAdjacentMonthlyCycles(reviewAnnualDarsha(annual),adjacentMonthlyCycleReview,"darsha-amavasya");
  const purnimaReview=integrateAdjacentMonthlyCycles(reviewAnnualPurnima(annual),adjacentMonthlyCycleReview,"purnima");
  const monthlySkandaReview=integrateAdjacentMonthlyCycles(reviewAnnualMonthlySkanda(annual),adjacentMonthlyCycleReview,"monthly-skanda-shashthi");
  const monthlyDurgashtamiReview=integrateAdjacentMonthlyCycles(reviewAnnualMonthlyDurgashtami(annual),adjacentMonthlyCycleReview,"monthly-durgashtami");
  const mahaAshtamiReview=reviewAnnualMahaAshtami(annual,monthlyDurgashtamiReview);
  const dwitiyaNamaskaraReview=reviewAnnualDwitiyaNamaskara(annual,chandraDarshanReview);
  function bind(title,month,index,ruleId,occurrences,candidate) {
    byName.set(title,{month,index,component:{title,ruleId,occurrences,selectedDate:candidate??null,publishable:false}});
  }
  const karakaCycles = reviewAnnualKarakaChaturthi(days).filter(row => row.monthKind !== "adhika");
  const karakaDate = karakaCycles.length === 1 ? karakaCycles[0].selectedDate : null;
  for (const title of ["करवा चौथ", "करक चतुर्थी / करवा चौथ", "कार्तिक कृष्ण चतुर्थी — करकचतुर्थी"]) {
    bind(title, "कार्तिक कृष्ण", 18, "karaka-chaturthi-moonrise", karakaCycles, karakaDate);
  }
  const aliases = new Map([["रुद्रसावर्णि","रुद्र सावर्णि मन्वादि तिथि"],["दक्षसावर्णि","दक्ष सावर्णि मन्वादि तिथि"],["धर्मसावर्णि","धर्मसावर्णि मन्वादि"]]);
  for (const [name,month,index] of shuklaManvadi) {
    const rows = manvadi.filter(row=>row.name===name);
    for (const title of [name+" मन्वादि तिथि",aliases.get(name)].filter(Boolean))
      bind(title,month+" शुक्ल",index,"shukla-manvadi-purvahna",rows,rows.length===1 && rows[0].monthKind==="regular" ? rows[0].shraddhaCandidateDate : null);
  }
  // A published source occurrence identifies a lunar slot and month kind.
  // Match the target lunation independently, including intercalary repeats.
  const manvadiSlots=new Map(shuklaManvadi.map(([name])=>[name+" मन्वादि तिथि",{
    ruleId:"shukla-manvadi-purvahna",rows:manvadi.filter(row=>row.name===name)
  }]));
  const krishna=preferredKrishnaManvadiShraddha(normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(days)));
  for(const slot of krishnaManvadiShraddhaPreference)
    manvadiSlots.set(slot.name,{ruleId:"manvadi-krishna-shraddha",rows:krishna.filter(row=>row.id===slot.id)});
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
    if(event.manvadiSlot){
      const slot=manvadiSlots.get(event.manvadiSlot);
      if(!slot||!["regular","adhika"].includes(event.manvadiMonthKind))return [];
      const occurrences=slot.rows.filter(row=>row.monthKind===event.manvadiMonthKind);
      const row=occurrences.length===1?occurrences[0]:null;
      const selectedDate=row?.shraddhaCandidateDate??row?.candidateDate??null;
      return [{title:event.title,ruleId:slot.ruleId,occurrences,selectedDate,
        status:selectedDate?"date-selected-needs-source-approval":"manual-review",publishable:false}];
    }
    const names = byName.has(event.title) ? [event.title] : event.title.split(/\s+\/\s+/);
    const avatar = avatarCards.get(event.date+"::"+event.title);
    return names.flatMap(title=>{
      // Match explicit sign metadata and title, including known spelling variants.
      const solar=sankrantiReview.find(row=>{
        const variants=row.index===10?["कुम्भ","कुंभ"]:row.index===11?["मीन","मीना"]:[row.rashi];
        return variants.some(name=>title===name+" संक्रांति"||title===name+" संक्रान्ति")&&
          variants.some(name=>typeof event.hinduTithi==="string"&&event.hinduTithi.includes("सूर्य का "+name+" राशि में प्रवेश"));
      });
      if(solar){
        // Reuse the established public punya-kala engine only when both civil
        // ingress and ritual day agree. Distinct dates require an explicit
        // card-date policy; neither is silently substituted for the other.
        const selectedDate=solar.ingressDate && solar.ingressDate===solar.ritualCandidateDate &&
          solar.reason==="existing-punya-kala-policy-needs-date-approval" &&
          solar.windows.length ? solar.ingressDate : null;
        return [{title,ruleId:"sankranti-punya-kala",occurrences:[solar],selectedDate,
          selectionBasis:selectedDate?"existing-sankranti-ingress-and-punya-day-agree":null,
          status:selectedDate?"date-selected-needs-source-approval":"manual-review",publishable:false}];
      }
      if(varuniReview.labels.includes(title)&&event.hinduTithi==="चैत्र कृष्ण त्रयोदशी"){
        const occurrences=varuniReview.candidates.filter(row=>row.labels.includes(title));
        return [{title,ruleId:"chaitra-krishna-trayodashi-shatabhisha",occurrences,selectedDate:null,publishable:false,
          reason:title==="महामहावारुणी योग"&&varuniReview.missingYogaIntervals?"incomplete-yoga-interval-evidence":"source-and-publication-approval-required"}];
      }
      if (title === "दुर्गाष्टमी" && event.category === "नवरात्रि" &&
          event.hinduTithi === "आश्विन शुक्ल अष्टमी") {
        const ruleId = "navratri-maha-ashtami";
        const review = resolveFestivalObservanceFromAnnualPanchang({
          id:"sharadiya-durgashtami", dateType:"tithi", ruleId, lunarMonth:"आश्विन",
          paksha:"शुक्ल पक्ष", monthKind:"regular", targetTithiIndex:7
        }, year, days);
        const sourceReview=mahaAshtamiReview.length===1?mahaAshtamiReview[0]:null;
        return [{title, ruleId, occurrences:[{...review,sourcePrecedence:sourceReview}], selectedDate:sourceReview?.selectedDate??null,
          selectionBasis:sourceReview?.selectedDate?"mahashtami-independent-source-policy-consensus":null,publishable:false}];
      }
      if(title==="होलिका दहन"&&sourceMatches(event,"फाल्गुन शुक्ल",14))
        return [{title,ruleId:"holika-dahan-pradosh",occurrences:holikaReview,selectedDate:null,publishable:false}];
      if(title==="नरक चतुर्दशी"&&sourceMatches(event,"कार्तिक कृष्ण",28)&&
          ["narak-chaturdashi-kshaya-abhyanga","narak-chaturdashi-abhyanga"].includes(event.muhurtaRule))
        return [{title,ruleId:"narak-chaturdashi-abhyanga-review",occurrences:narakReview,selectedDate:null,publishable:false}];
      const binding = byName.get(title);
      if (binding && sourceMatches(event,binding.month,binding.index)) return [binding.component];
      const profile=nightRitualReview.find(p=>p.title===title);
      if(profile && (!profile.requireCatalogueRule || event.muhurtaRule===profile.ruleId)){
        const month=profile.months.find(m=>sourceMatches(event,m+(profile.index>=15?" कृष्ण":" शुक्ल"),profile.index));
        if(month){
          const occurrences=profile.occurrences.filter(r=>r.month===month);
          // The approved Kartika Govatsa rite uses Pradosha, not the whole night.
          // Reuse the public muhurta's unique qualified day; don't guess a tie.
          const selectedDate=profile.ruleId===GOVATSA_RULE_ID && event.muhurtaRule===profile.ruleId
            ? selectGovatsaPradoshaDay(occurrences) : null;
          return [{title,ruleId:profile.ruleId,occurrences,selectedDate,publishable:false}];
        }
      }
      if(title==="श्री बाला सिद्धविद्या जयंती"&&sourceMatches(event,"मार्गशीर्ष कृष्ण",28))
        return [{title,ruleId:"bala-jayanti-udaya-evidence",occurrences:balaReview,selectedDate:null,publishable:false}];
      const match = avatar?.components.find(c=>c.title===title && c.selector && sourceMatches(event,c.selector.lunarMonth+" शुक्ल",c.selector.targetTithiIndex));
      if (match) return [{...match,ruleId:match.selector.ruleId}];
      const navratri=navratriCatalogueComponent(event,title,navratriReview);
      if(navratri)return [navratri];
      const saraswati=saraswatiCatalogueComponent(event,title,saraswatiReview);
      if(saraswati)return [saraswati];
      const crescent=chandraDarshanComponent(event,title,dwitiyaNamaskaraReview);
      if(crescent)return [crescent];
      const shraddha=shraddhaCatalogueComponent(event,title,shraddhaReview);
      if(shraddha)return [shraddha];
      const autumn=autumnNightComponent(event,title,autumnNightReview);
      if(autumn)return [autumn];
      const daytime=daytimeObservanceComponent(event,title,daytimeObservanceReview);
      if(daytime)return [daytime];
      const darsha=darshaCatalogueComponent(event,title,darshaReview);
      if(darsha)return [darsha];
      const purnima=purnimaCatalogueComponent(event,title,purnimaReview);
      if(purnima)return [purnima];
      const monthlySkanda=monthlySkandaCatalogueComponent(event,title,monthlySkandaReview);
      if(monthlySkanda)return [monthlySkanda];
      const monthlyDurgashtami=monthlyDurgashtamiCatalogueComponent(event,title,monthlyDurgashtamiReview);
      if(monthlyDurgashtami)return [monthlyDurgashtami];
      const shared = sharedComponent(event,title);
      return shared ? [shared] : [];
    });
  }
  return {componentsFor,reports:{yamaDvitiya:yama,shuklaManvadi:manvadi,yugadiReview:yugadi,
    vaishakhaTritiyaComponents:tritiya,avatarComponents:avatars,siddhilakshmiReview:siddhi,sankrantiReview,varuniReview,nightRitualReview,balaReview,holikaReview,narakReview,navratriReview,saraswatiReview,chandraDarshanReview,dwitiyaNamaskaraReview,shraddhaReview,darshaReview,purnimaReview,monthlySkandaReview,monthlyDurgashtamiReview,mahaAshtamiReview,autumnNightReview,daytimeObservanceReview}};
}
