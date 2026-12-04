// One explicit order for all daily cards, independent of text and render timing.
export const PANCHANG_CARD_KEYS = Object.freeze(["location","sun-moon-times","vedic-clock","samvat","masa","paksha","ritu","ayana","tithi","vara","nakshatra","yoga","karana","sun-moon-position","festivals","nivas","classical-yogas","shubh-ashubh","special-muhurta","sankranti-punya-kaal","bhadra","yatra","day-choghadiya","day-gowri","night-choghadiya","night-gowri","hora","night-prahar","planet-rise-set","upcoming-mahapata","special-punya-kaal","sankalp","special-sentinel"]);
const rank = new Map(PANCHANG_CARD_KEYS.map((key,i)=>[key,i]));
const idKeys = Object.freeze({ohdHinduFestivalsCard:"festivals",nivasCard:"nivas",classicalYogasCard:"classical-yogas",horaCard:"hora",planetRiseSetCard:"planet-rise-set",sankalpGeneratorCard:"sankalp"});
// Exact heading fallback supports an older cached app.js during CDN rollout.
// Never classify using the card's body, dynamic descriptions or sanjna.
const headings = new Map([
  ["📍 स्थान","location"],["🌅 सूर्य व 🌙 चंद्र समय","sun-moon-times"],["विक्रम संवत्","samvat"],
  ["मास","masa"],["पक्ष","paksha"],["ऋतु","ritu"],["अयन","ayana"],["तिथि","tithi"],["वार","vara"],
  ["नक्षत्र","nakshatra"],["योग","yoga"],["करण","karana"],["🌞 सूर्य व 🌙 चंद्र स्थिति","sun-moon-position"],
  ["🕉️ शुभ-अशुभ समय","shubh-ashubh"],["🌄 विशेष मुहूर्त","special-muhurta"],["🧭 यात्रा शूल विचार","yatra"],
  ["🕐 दिन के चौघड़िया","day-choghadiya"],["🌞 दिन का गौरी काल","day-gowri"],["🌙 रात्रि के चौघड़िया","night-choghadiya"],
  ["🌙 रात्रि का गौरी काल","night-gowri"],["🌙 रात्रि के प्रहर","night-prahar"],["विशेष साधना काल एवं पुण्यकाल","special-punya-kaal"]
]);
export function dailyCardKey(card){
  if(rank.has(card?.dataset?.ohdCard)) return card.dataset.ohdCard;
  if(Object.hasOwn(idKeys,card?.id)) return idKeys[card.id];
  if(card?.classList?.contains("sun-moon-time-card"))return "sun-moon-times";
  if(card?.classList?.contains("special-punya-kaal-sentinel"))return "special-sentinel";
  if(card?.classList?.contains("upcoming-mahapata-card"))return "upcoming-mahapata";
  if(card?.classList?.contains("special-punya-kaal-card"))return "special-punya-kaal";
  if(card?.querySelector?.("[data-ohd-day-night-duration]"))return "vedic-clock";
  const heading=card?.querySelector?.(".label")?.textContent?.replace(/\s+/g," ").trim() || "";
  if(heading.startsWith("🔴 भद्रा (विष्टि करण)"))return "bhadra";
  return headings.get(heading) || null;
}
export function dailyCardOrder(card){
  return rank.get(dailyCardKey(card)) ?? rank.get("special-sentinel")-0.5;
}
export function normalizeDailyCardOrder(grid){
  if(!grid)return;
  const sorted=[...grid.children].map((element,index)=>({element,index,order:dailyCardOrder(element)}))
    .sort((a,b)=>a.order-b.order||a.index-b.index);
  sorted.forEach(({element},i)=>{if(grid.children[i]!==element)grid.insertBefore(element,grid.children[i]||null);});
}
export function insertDailyCard(grid,card){
  if(!grid||!card)return;
  const index=dailyCardOrder(card);
  const before=[...grid.children].find(el=>el!==card&&dailyCardOrder(el)>index);
  grid.insertBefore(card,before||null);
}
