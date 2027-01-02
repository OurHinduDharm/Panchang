import {inPublicFestivalScope,publicDeviJayantiCards} from "./festival-public-scope.mjs";
import {validPanchangDate} from "./panchang-event-links.mjs";
const calendarKey = item => item.date + "|" + item.title.normalize("NFC").trim().replace(/\s+/g," ");

const escapeText = value => String(value).replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
function fold(line) {
  const encoder = new TextEncoder();
  let current = "", bytes = 0;
  const parts = [];
  for (const char of line) {
    const n = encoder.encode(char).length;
    if (bytes + n > 75) { parts.push(current); current = " "; bytes = 1; }
    current += char; bytes += n;
  }
  parts.push(current);
  return parts.join("\r\n");
}
// Explicit named observance components handle compound legacy categories.
// Do not include incidental tithi mentions in daily Navratri or Shraddha cards.
const namedComponents = item => String(item?.title || "").split(/\s+[\/|]\s+/).map(s=>s.trim());
const hasNamedEkadashi = item => namedComponents(item).some(part=>/एकादशी(?:\s+व्रत)?$/.test(part));
const hasNamedLunarVrata = item => namedComponents(item).some(part=>
  !/नवरात्र|श्राद्ध/.test(part) && /(?:एकादशी|पूर्णिमा|पूर्णमासी|अमावस्या|अमावास्या|अष्टमी|ाष्टमी|चतुर्थी)(?:\s+व्रत)?$/.test(part));
// A deliberately compact public selection; expand only after review.
export function isMajorFestival(item) {
  const title = String(item?.title || "");
  const category = String(item?.category || "").trim();
  if (/^(प्रमुख पर्व|एकादशी|पूर्णिमा|अमावस्या|संक्रांति|संक्रान्ति|सङ्क्रान्ति|श्रावण सोमवार|महाविद्या जय(?:ं|न्)ती|अवतार जय(?:ं|न्)ती)$/.test(category)) return true;
  if (hasNamedLunarVrata(item)) return true;
  // Keep Gita Jayanti in the monthly export when a legacy Mokshada card is split.
  if (namedComponents(item).some(part => /^गीता जय(?:ं|न्)ती$/.test(part))) return true;
  if (namedComponents(item).some(part => /(?:^|\s)श्रावण सोमवार(?:\s+व्रत)?(?:\s*\([^()]+\))?$/.test(part))) return true;
  // Catalogues use different labels across years; also recognize named observances.
  if (/संक्रां?ति|संक्रान्ति|सङ्क्रान्ति/.test(title)) return true;
  const isJayanti = /जय(?:ं|न्)ती|प्राकट्य/.test(title);
  if (isJayanti && /महाविद्या|अवतार|सिद्धि?लक्ष्मी|कुब्जिका|चण्डिका|पार्वती|दक्षिणामूर्ति|बटुक भैरव|बाला त्रिपुरसुंदरी|विन्ध्यवासिनी|विंध्यवासिनी|अपराजिता|अन्नपूर्णा|शाकं?भरी|शाकम्भरी|सरस्वती|महालक्ष्मी|गायत्री|मत्स्य|कूर्म|वराह|नृसिंह|नरसिंह|वामन|परशुराम|बलराम|कल्कि|हयग्रीव|धन्वन्तरि|धन्वंतरि|दत्तात्रेय|शरभ/.test(title)) return true;
  // Include approved Ashtami and Chaturthi vrata/parva cards in the monthly ICS.
  if (/^(व्रत|पर्व|व्रत-पर्व|अष्टमी|चतुर्थी)$/.test(category) && /अष्टमी|ाष्टमी|चतुर्थी|संकष्टी|संकट चौथ/.test(title)) return true;
  return /प्रदोष|नवरात्र(?:ि)?\s*(?:प्रारंभ|प्रारम्भ|आरंभ|आरम्भ)|घटस्थापना|राम\s*नवमी|महाशिवरात्रि|जन्माष्टमी|गणेश चतुर्थी|रक्षा\s*बंधन|रक्षाबंधन|हनुमान जयंती|अक्षय तृतीया|अक्षय नवमी|आंवला नवमी|करवा चौथ|अहोई अष्टमी|भाई दूज|नरक चतुर्दशी|वट सावित्री|हरतालिका तीज|हरियाली तीज|गुरु पूर्णिमा|वसंत पंचमी|बसंत पंचमी|गंगा दशहरा|अपराजिता पूजन|जगद्धात्री पूजा|सरस्वती.*(?:आवाहन|स्थापना|पूजा|पूजन|बलिदान|उत्तरपूजा|विसर्जन|उद्वासन)|विद्यारम्भम्|विद्यारंभम्|जगन्नाथ रथ यात्रा|नृसिंह जयंती|नरसिंह जयंती/.test(title) && !/मासिक.*जन्माष्टमी/.test(title);
}
export function approvedCalendarEvents(data,year,month) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12 ||
      data?.year !== year || data?.month !== month || data.status !== "approved" || !Array.isArray(data.events)) return [];
  const prefix = year + "-" + String(month).padStart(2,"0") + "-";
  const seen = new Set();
  return publicDeviJayantiCards(data.events).filter(item => {
    if (!item || item.reviewStatus !== "approved" || !validPanchangDate(item.date) ||
        !item.date.startsWith(prefix) || typeof item.title !== "string" || !item.title.trim() ||
        !inPublicFestivalScope(item) || (item.specialPunyaKaalProfile==="chaitra-krishna-trayodashi-shatabhisha"&&["वारुणी योग","महावारुणी योग","महामहावारुणी योग"].includes(item.title)) || !isMajorFestival(item) || /ग्रहण|grahan|eclipse/i.test(item.title + " " + (item.category || ""))) return false;
    const key = calendarKey(item);
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}
export function buildFestivalIcs(events,now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
  const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//OurHinduDharm//Vrata Parva//HI","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
  for (const item of events) {
    const end = new Date(item.date + "T00:00:00Z"); end.setUTCDate(end.getUTCDate()+1);
    lines.push("BEGIN:VEVENT","UID:"+item.date+"-"+encodeURIComponent(item.title.trim())+"@ourhindudharm.blogspot.com",
      "DTSTAMP:"+stamp,"DTSTART;VALUE=DATE:"+item.date.replace(/-/g,""),
      "DTEND;VALUE=DATE:"+end.toISOString().slice(0,10).replace(/-/g,""),
      "SUMMARY:"+escapeText(item.title.trim()),
      "DESCRIPTION:"+escapeText("प्रकाशित व्रत-पर्व तिथि। स्थानीय मुहूर्त हेतु OurHinduDharm देखें।"),
      "URL:https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html?year="+item.date.slice(0,4)+"&month="+item.date.slice(5,7)+"#ohd-content",
      "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n")+"\r\n";
}
// Individual links are intentionally narrower than the monthly export.
export function buildGoogleCalendarUrl(item) {
  if (!item || !validPanchangDate(item.date) || typeof item.title !== "string" || !item.title.trim()) return "";
  const end = new Date(item.date + "T00:00:00Z");
  end.setUTCDate(end.getUTCDate()+1);
  const page = new URL("https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html");
  page.searchParams.set("year",item.date.slice(0,4));
  page.searchParams.set("month",item.date.slice(5,7));
  page.hash = "ohd-content";
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action","TEMPLATE");
  url.searchParams.set("text",item.title.trim());
  url.searchParams.set("dates",item.date.replace(/-/g,"")+"/"+end.toISOString().slice(0,10).replace(/-/g,""));
  url.searchParams.set("details","OurHinduDharm — प्रकाशित व्रत-पर्व तिथि। स्थानीय मुहूर्त हेतु "+page.href);
  return url.href;
}
export function isGoogleCalendarFestival(item) {
  const category = String(item?.category || "").trim();
  return /^(प्रमुख पर्व|एकादशी)$/.test(category) || hasNamedEkadashi(item) ||
    namedComponents(item).some(part => !/मासिक/.test(part) && /नवरात्र(?:ि)?\s*(?:प्रारंभ|प्रारम्भ|आरंभ|आरम्भ)|घटस्थापना|राम\s*नवमी|महाशिवरात्रि|जन्माष्टमी|गणेश चतुर्थी|हनुमान जयंती|अक्षय तृतीया|करवा चौथ|अहोई अष्टमी|भाई दूज|नरक चतुर्दशी|वट सावित्री|हरतालिका तीज|वसंत पंचमी|बसंत पंचमी|गंगा दशहरा/.test(part));
}
export function createFestivalCalendarLinks(eventsEl) {
  let approved = new Map(), monthlyEvents = [], filename = "";
  // One optional bulk download after the list, not another button on each card.
  let footer, button;
  if (eventsEl) {
    const doc = eventsEl.ownerDocument;
    footer = doc.createElement("div");
    footer.className = "ohd-calendar-download";
    footer.hidden = true;
    footer.style.cssText = "text-align:center;margin:16px 0";
    button = doc.createElement("button");
    button.type = "button";
    button.textContent = "प्रमुख मासिक व्रत-पर्व डाउनलोड (.ics)";
    button.style.cssText = "min-height:44px;max-width:100%;cursor:pointer";
    footer.appendChild(button);
    const note = doc.createElement("p");
    note.textContent = "फ़ाइल डाउनलोड करें → डाउनलोड की गई फ़ाइल खोलें → ऐप चुनने का विकल्प आए तो Calendar (कैलेंडर) चुनें और आवश्यक होने पर पुष्टि करें।";
    note.style.cssText = "font-size:12px;margin:5px 0";
    footer.appendChild(note);
    const scopeNote = doc.createElement("p");
    scopeNote.textContent = "इस फ़ाइल में प्रमुख व्रत-पर्वों की दिनांक सम्मिलित हैं, स्थानीय मुहूर्त नहीं।";
    scopeNote.style.cssText = "font-size:12px;margin:5px 0";
    footer.appendChild(scopeNote);
    eventsEl.insertAdjacentElement("afterend",footer);
    button.addEventListener("click", () => {
      if (!monthlyEvents.length) return;
      const url = URL.createObjectURL(new Blob([buildFestivalIcs(monthlyEvents)],{type:"text/calendar;charset=utf-8"}));
      const anchor = doc.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      doc.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    });
  }
  return {
    update(data,year,month) {
      monthlyEvents = approvedCalendarEvents(data,year,month);
      approved = new Map(monthlyEvents.filter(isGoogleCalendarFestival).map(item=>[calendarKey(item),buildGoogleCalendarUrl(item)]));
      filename = monthlyEvents.length ? "OurHinduDharm-"+year+"-"+String(month).padStart(2,"0")+".ics" : "";
      if (footer) footer.hidden = !monthlyEvents.length;
    },
    urlFor(item) {
      if (!item || item.reviewStatus !== "approved" || item.isLocationEclipse || typeof item.title !== "string") return "";
      return approved.get(calendarKey(item)) || "";
    },
    monthlyDownload() {
      return monthlyEvents.length ? {filename,content:buildFestivalIcs(monthlyEvents)} : null;
    }
  };
}
