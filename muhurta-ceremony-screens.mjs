// Selected, explicitly partial screens from Muhurta Chintamani.
// No function here certifies a complete muhurta. Indices: tithi 0..29,
// weekday 0..6, nakshatra 0..26, lagna and solar sign 1..12.
const valid=(v,min,max,name)=>{if(!Number.isInteger(v)||v<min||v>max)throw new RangeError(name);return v};
const mod=(x,n)=>(x%n+n)%n;
const dhruva=[3,11,20,25],mridu=[4,13,16,26],kshipra=[0,7,12],chara=[6,14,21,22,23];
const common=[...dhruva,...mridu,...kshipra,...chara];
const goodWeek=[1,3,4,5],rikta=[4,9,14];
const rules={
 // MC 5.11: delayed rites; commentary reads chara, not vara.
 namakarana:{source:"MC 5.11",nak:common,week:goodWeek,badTithi:[4,8,9,14,15],pending:["birth-day-and-ashaucha","parva-definition-and-other-exceptions"]},
 // MC 5.17–18. Birth-relative navamsa and house constraints are separate.
 annaprashana:{source:"MC 5.17–18",nak:common,week:goodWeek,badWeek:[0,2,6],badTithi:[1,4,6,8,9,11,12,14],badAmavasya:true,badLagna:[1,8,12],pending:["age-and-readiness","birth-relative-lagna-navamsa","planetary-houses","tithi-kshaya","source-exceptions"]},
 // MC 5.37, Piyushadhara 1945 printed p.197: movable lagnas (Aries,
 // Cancer, Libra, Capricorn), or non-movable signs with benefic lords
 // (Taurus, Gemini, Virgo, Sagittarius, Pisces). Fifth-year and wider
 // safeguards remain pending; the public activity is not approved.
 akshararambha:{source:"MC 5.37; Piyushadhara 1945 p.197",nak:[0,5,6,7,12,13,14,16,21,26],week:goodWeek,tithi:[2,3,5,6,10,11,12],lagna:[1,2,3,4,6,7,9,10,12],uttarayana:true,pending:["fifth-year","general-panchanga-and-exceptions"]},
 // Common deity consecration rule; deity-specific alternative separate.
 devapratishtha:{source:"MC 2.61–63",badWeek:[2],badTithi:rikta,uttarayana:true,pending:["shukla-paksha-or-deity-specific-alternative","nakshatra-and-deity-lagna","guru-moon-shukra-visibility","planetary-houses","general-panchanga-and-exceptions"]}
};
export const ceremonyScreenIds=Object.freeze(Object.keys(rules));
export function ceremonyScreen(id,input={}){
 if(!Object.hasOwn(rules,id))throw new RangeError("Unknown ceremony");
 const r=rules[id],failed=[],missing=[];
 const {tithi,weekday,nakshatra,lagna,ayana,month}=input;
 for(const [value,min,max,name] of [[tithi,0,29,"tithi"],[weekday,0,6,"weekday"],[nakshatra,0,26,"nakshatra"],[lagna,1,12,"lagna"]])if(value!=null)valid(value,min,max,name);
 if(ayana!=null&&!["U","D"].includes(ayana))throw new RangeError("ayana");
 if(month!=null&&!["chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada","ashvina","kartika","margashirsha","pausha","magha","phalguna"].includes(month))throw new RangeError("month");
 const phase=tithi==null?null:tithi%15+1;
 const check=(name,value,predicate)=>{if(value==null)missing.push(name);else if(!predicate(value))failed.push(name)};
 if(r.badTithi||r.tithi||r.badAmavasya)check("tithi",phase,v=>!r.badTithi?.includes(v)&&(!r.tithi||r.tithi.includes(v))&&!(r.badAmavasya&&tithi===29));
 if(r.week||r.badWeek)check("weekday",weekday,v=>(!r.week||r.week.includes(v))&&!r.badWeek?.includes(v));
 if(r.nak)check("nakshatra",nakshatra,v=>r.nak.includes(v));
 if(r.lagna||r.badLagna)check("lagna",lagna,v=>(!r.lagna||r.lagna.includes(v))&&!r.badLagna?.includes(v));
 if(r.uttarayana)check("ayana",ayana,v=>v==="U");
 if(r.months)check("month",month,v=>r.months.includes(v));
 return {source:r.source,status:failed.length?"base-conditions-not-met":"incomplete",failed,missing,pending:[...r.pending]};
}
// MC vastu 12, verse numbering varies (Muhurtraj cites 19).
// Ritual foundation corner only; never structural or safety advice.
export function khataCorner({activity,sunRashi}){
 valid(sunRashi,1,12,"solar sign");
 const starts={house:5,temple:12,reservoir:10};
 if(!Object.hasOwn(starts,activity))throw new RangeError("construction activity");
 const sector=Math.floor(mod(sunRashi-starts[activity],12)/3),corners=["NE","NW","SW","SE"];
 return {activity,rahuMukha:corners[sector],khataCorner:corners[(sector+2)%4],source:"MC Vastu; Muhurtraj p.195"};
}

// First foundation-stone only. These source screens intentionally stay
 // outside ceremonyScreenIds: the generic muhurta engine applies additional
 // MC rules that must not silently be attributed to these distinct sources.
 // https://sa.wikisource.org/wiki/समराङ्गणसूत्रधार_अध्याय_३५
// https://jainqq.org/explore/034200/201 (Jyotirnibandha p.175 v.17)
const shilanyasaNine=Object.freeze([0,3,7,11,12,20,21,25,26]);
 const shilanyasaProfiles=Object.freeze({
  samarangana:{source:"Samarangana Sutradhara 35.1–4",pending:["uttarayana-reading-and-definition","sthira-graha-weekday","auspicious-day-and-karana","benefic-friend-aspects","ritual-and-other-conditions"]},
  "vyavaharasara-nirnayasindhu":{source:"Nirnayasindhu, Vyavaharasara quotation (1940 p.261 reading variant)",pending:["mrigashira-reading-variant","other-muhurta-conditions-not-stated"]},
  "vyavaharasara-jyotirnibandha":{source:"Jyotirnibandha p.175 v.17, Vyavaharasara quotation",pending:["other-muhurta-conditions-not-stated"]}
 });
 export const shilanyasaScreenIds=Object.freeze(Object.keys(shilanyasaProfiles));
 export function shilanyasaScreen(id,{nakshatra,tithi,lagna}={}){
  if(!Object.hasOwn(shilanyasaProfiles,id))throw new RangeError("Unknown shilanyasa source");
  const r=shilanyasaProfiles[id],failed=[],missing=[];
  for(const [value,min,max,name] of [[tithi,0,29,"tithi"],[nakshatra,0,26,"nakshatra"],[lagna,1,12,"lagna"]])if(value!=null)valid(value,min,max,name);
  const check=(name,value,predicate)=>{if(value==null)missing.push(name);else if(!predicate(value))failed.push(name)};
  // Nirnayasindhu 1940 reportedly reads yuge; other witnesses read mrge.
  // Unresolved in that profile, NOT an exclusion or an affirmative match.
  if(id==="vyavaharasara-nirnayasindhu"&&nakshatra===4)missing.push("mrigashira-reading-variant");
  else check("nakshatra",nakshatra,v=>shilanyasaNine.includes(v)||(id==="vyavaharasara-jyotirnibandha"&&v===4));
  if(id==="samarangana"){
   check("paksha",tithi,v=>v<15);
   check("lagna",lagna,v=>[2,5,8,11].includes(v));
  }
  return {source:r.source,status:failed.length?"base-conditions-not-met":"incomplete",failed,missing,pending:[...r.pending]};
 }
