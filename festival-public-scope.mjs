// Public catalogue scope applies equally to static cards and engine output.
const excludedTradition = /iskcon|इ[सष]्?क[ॉोा]न/i;
// Panchang name only; no independently established Kartika Krishna vrata.
function isKrishnaPadmanabha(value) {
  if (typeof value !== "string") return false;
  const key = value.normalize("NFC").replace(/[\s\-–—_]+/g, "").toLowerCase();
  return /^(?:कृष्णपद्मनाभ(?:द्वादशी)?(?:व्रत)?|krishnapadmanabha(?:dwadashi)?(?:vrata)?)$/.test(key);
}
export function inPublicFestivalScope(event) {
  if (typeof event === "string") return !excludedTradition.test(event) && !isKrishnaPadmanabha(event);
  if (!event || typeof event !== "object") return false;
  if ([event.observanceId, event.ruleId, event.name, event.title, event.festival, event.label].some(isKrishnaPadmanabha)) return false;
  return ![event.tradition, event.calendarVariant, event.observanceId, event.ruleId,
    event.name, event.title, event.festival, event.label, event.description,
    event.articleLabel, event.secondaryArticleLabel].some(value =>
      typeof value === "string" && excludedTradition.test(value));
}


// Display identity only: never select a new festival date here. Older
// approved catalogues sometimes put two independent Krishna-Ashtami
// observances on one card. Split the exact legacy composite, assigning
// only its own ritual and article to each resulting card.
const kalaTitle="मासिक कालाष्टमी";
const krishnaTitle="मासिक कृष्ण जन्माष्टमी";
const kalaRule="kalashtami-pradosh";
const krishnaRule="janmashtami-nishita";
const titleOf=e=>String(e?.title??"").normalize("NFC").trim();
const isMonthlyPair=t=>/^(?:मासिक कालाष्टमी\s*\/\s*मासिक कृष्ण जन्माष्टमी|मासिक कृष्ण जन्माष्टमी\s*\/\s*मासिक कालाष्टमी)$/.test(t);
const isBhairava=t=>/^(?:कालभैरव जयंती|कालभैरवाष्टमी)(?:\s*\(कालभैरव जयंती\)|\s*\/\s*मासिक कालाष्टमी)?$/.test(t);
const isAnnualKrishna=t=>/^श्री\s*कृष्ण जन्माष्टमी(?:$|[\s,(/—-])/.test(t)&&!/वैष्णव|गौण|इस्कॉन/i.test(t);
function ownAshtamiRule(event,rule){
  const other=rule===kalaRule?krishnaRule:kalaRule;
  const ids=Array.isArray(event.muhurtaRules)?event.muhurtaRules:[event.muhurtaRule];
  const cleaned=[...new Set([rule,...ids.filter(id=>id&&id!==other)])];
  const {muhurtaRules:ignored,...copy}=event;
  return cleaned.length===1?{...copy,muhurtaRule:rule}:{...copy,muhurtaRule:rule,muhurtaRules:cleaned};
}
function splitAshtamiEvent(event,title,rule){
  const {description,articleUrl,articleLabel,secondaryArticleUrl,secondaryArticleLabel,
    muhurtaRules,muhurtaRule,muhurtaStart,muhurtaEnd,muhurtaTime,muhurtaDate,
    ...copy}=event;
  const kala=rule===kalaRule;
  const result={...copy,title,category:"व्रत",muhurtaRule:rule,description:kala?
    "कृष्ण पक्ष की अष्टमी पर भगवान भैरव की पूजा, मंत्र-जप, शिवपूजन और रात्रि-उपासना करें।":
    "मासिक कृष्ण जन्माष्टमी पर कृष्ण पक्ष की अष्टमी को भगवान श्रीकृष्ण का स्मरण, पूजन और व्रत किया जाता है। रात्रिव्यापिनी अष्टमी में निशीथकालीन पूजा का विशेष महत्व है।"};
  const pattern=kala?/AboutBhairavashtamiOn-BhairavaJayanti/i:/About-Shree-Krishna-Janmaashtami-On-Lord-Krishna-Jayanti/i;
  const links=[[articleUrl,articleLabel],[secondaryArticleUrl,secondaryArticleLabel],
    ...[...String(description??"").matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([^<]*)<\/a>/gi)].map(m=>[m[1],m[2]])];
  const link=links.find(([url,label])=>typeof url==="string"&&/^https?:\/\/ourhindudharm\.blogspot\.com\//i.test(url)&&pattern.test(url)&&label);
  if(link){result.articleUrl=link[0];result.articleLabel=link[1];}
  return result;
}
export function separateAshtamiCards(events){
  if(!Array.isArray(events))return [];
  const out=[];
  const key=(event,title)=>[event.date,event.reviewStatus??"",title].join("|");
  const existing=new Set(), annual=new Set();
  for(const e of events){
    const t=titleOf(e);
    if(!isMonthlyPair(t)){
      existing.add(key(e,t));
      // Do not manufacture a second monthly card when an existing annual
      // card already represents the same deity's rite on that day.
      if(isBhairava(t)){existing.add(key(e,kalaTitle));annual.add(key(e,kalaTitle));}
      if(isAnnualKrishna(t)){existing.add(key(e,krishnaTitle));annual.add(key(e,krishnaTitle));}
    }
  }
  for(const e of events){
    const t=titleOf(e);
    if(isMonthlyPair(t)){
      for(const [title,rule] of [[kalaTitle,kalaRule],[krishnaTitle,krishnaRule]]){
        const id=key(e,title);
        if(existing.has(id))continue;
        out.push(splitAshtamiEvent(e,title,rule));existing.add(id);
      }
    }else if(t===kalaTitle||isBhairava(t)){
      if(t===kalaTitle&&annual.has(key(e,kalaTitle)))continue;
      const row=ownAshtamiRule(e,kalaRule);
      if(t==="कालभैरव जयंती / मासिक कालाष्टमी")row.title="कालभैरव जयंती";
      out.push(row);
    }else if(t===krishnaTitle||isAnnualKrishna(t)){
      if(t===krishnaTitle&&annual.has(key(e,krishnaTitle)))continue;
      out.push(ownAshtamiRule(e,krishnaRule));
    }else out.push(e);
  }
  return out;
}
