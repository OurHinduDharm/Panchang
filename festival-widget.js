import {publicReferenceUrl} from "./public-reference-links.mjs";
import {installBloggerContentAnchors} from "./blogger-content-links.mjs";
// OurHinduDharm compact upcoming-festivals widget.
// Blogger snippet: <div id="ohd-festival-widget"></div>
// Load this file as a module. Festival text/links come from approved monthly JSON data.
import {inPublicFestivalScope,publicDeviJayantiCards,separateAshtamiCards} from "./festival-public-scope.mjs";

// The live Blogger page already loads this module. Keep the optional city relay
// separate from the festival widget so no Blogger template edit is needed.
if (typeof location !== "undefined" && location.origin === "https://ourhindudharm.blogspot.com" &&
  location.pathname === "/p/guru-shukra-agastya-tara-uday-ast.html") {
  import("./annual-tara-blogger-city.mjs").then(module => module.installAnnualCityRelay()).catch(() => {});
}

import {permitPublicWidget} from "./public-host-guard.mjs";
(function () {
  if(!permitPublicWidget(window,document,"#ohd-festival-widget","https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html"))return;
  installBloggerContentAnchors(document);
  const mount = document.getElementById("ohd-festival-widget");
  if (!mount) return;

  const DAYS_AHEAD = 20;
  const MONTH_NAMES = ["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];
  const WEEKDAYS = ["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];
  const baseUrl = new URL("./data/festivals/", import.meta.url);
  const monthlyPageUrl = "https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html?m=1";

  function localMidnight(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function dateKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function monthKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
  }

  function parseDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(value + "T12:00:00");
    // Date silently normalizes e.g. 30 February; never publish that as a
    // different observance date from the source.
    return Number.isNaN(date.getTime()) || dateKey(date) !== value ? null : date;
  }

  function isPublishable(item) {
    return inPublicFestivalScope(item) && item.reviewStatus === "approved";
  }

  function safeHttpUrl(value) {
    return publicReferenceUrl(value, document.baseURI);
  }

  function linkKey(value) {
    const href = safeHttpUrl(value);
    if (!href) return "";
    try {
      const url = new URL(href);
      url.hash = "";
      url.searchParams.delete("m");
      return url.href;
    } catch (_) {
      return href;
    }
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // Render approved descriptions while retaining unique article links; discard unsafe tags/attributes.
  function appendSafeDescription(container, html, seenUrls) {
    if (!html) return;
    const source = document.createElement("template");
    source.innerHTML = String(html);

    function copyNode(node, parent) {
      if (node.nodeType === Node.TEXT_NODE) {
        parent.appendChild(document.createTextNode(node.nodeValue || ""));
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tag = node.tagName.toLowerCase();
      const allowed = ["a", "br", "b", "strong", "em", "i", "span"];
      if (!allowed.includes(tag)) {
        Array.from(node.childNodes).forEach(child => copyNode(child, parent));
        return;
      }
      if (tag === "br") {
        parent.appendChild(document.createElement("br"));
        return;
      }
      if (tag === "a") {
        const href = safeHttpUrl(node.getAttribute("href"));
        if (!href) {
          Array.from(node.childNodes).forEach(child => copyNode(child, parent));
          return;
        }
        const key = linkKey(href);
        if (seenUrls && key && seenUrls.has(key)) return;
        if (seenUrls && key) seenUrls.add(key);
        const link = document.createElement("a");
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        Array.from(node.childNodes).forEach(child => copyNode(child, link));
        parent.appendChild(link);
        return;
      }
      const safe = document.createElement(tag);
      Array.from(node.childNodes).forEach(child => copyNode(child, safe));
      parent.appendChild(safe);
    }

    Array.from(source.content.childNodes).forEach(node => copyNode(node, container));
  }

  function daysBetween(from, to) {
    return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86400000);
  }

  function makeChaturmasCard(events, todayKey, chaturmasConfig) {
    const start = events.find(item => isPublishable(item) &&
      /देवशयनी|हरिशयनी|चातुर्मास प्रारम्भ/i.test(item.title || "") && item.date);
    const end = events.find(item => isPublishable(item) &&
      !/वैष्णव|गौण/i.test(item.title || "") &&
      /देवोत्थानी|देवउठनी|देवप्रबोधिनी|प्रबोधिनी/i.test(item.title || "") && item.date);
    if (!start || !end) return null;

    const eventStartDate = parseDate(start.date);
    const eventEndDate = parseDate(end.date);
    if (!eventStartDate || !eventEndDate) return null;
    const approvedAnnual = chaturmasConfig && chaturmasConfig.status === "approved" &&
      Number(chaturmasConfig.year) === Number(eventStartDate.getFullYear());
    const startDate = approvedAnnual && parseDate(chaturmasConfig.startDate) || eventStartDate;
    const endDate = approvedAnnual && parseDate(chaturmasConfig.endDate) || eventEndDate;
    if (!startDate || !endDate || dateKey(endDate) < dateKey(startDate)) return null;
    const startKey = dateKey(startDate);
    const endKey = dateKey(endDate);

    // Publish only inside this year's Panchang-derived Chaturmas window.
    // This prevents next year's card from appearing months before Harishayani Ekadashi.
    if (todayKey < startKey) return null;

    // Card visibility is independent from the actual festival/end date.
    // Use the reviewed annual Dwadashi date; otherwise retain the two-day fallback.
    let visibleThrough = chaturmasConfig && parseDate(chaturmasConfig.cardVisibleThroughDate);
    if (!visibleThrough) {
      visibleThrough = new Date(endDate);
      visibleThrough.setDate(visibleThrough.getDate() + 2);
    }
    if (dateKey(visibleThrough) < todayKey) return null;

    const card = element("section", "ohd-fw-chaturmas");
    card.appendChild(element("div", "ohd-fw-chaturmas-title", "🪔 चातुर्मास"));
    const range = MONTH_NAMES[startDate.getMonth()] + " " + startDate.getDate() +
      " से " + MONTH_NAMES[endDate.getMonth()] + " " + endDate.getDate() + ", " + endDate.getFullYear();
    card.appendChild(element("div", "ohd-fw-chaturmas-range", range));

    let status;
    if (todayKey < startKey) {
      const remaining = daysBetween(todayKey, startKey);
      status = remaining === 0 ? "आज से प्रारंभ" : remaining === 1 ? "कल से प्रारंभ" : "प्रारंभ होने में " + remaining + " दिन शेष";
    } else if (todayKey <= endKey) {
      const remaining = daysBetween(todayKey, endKey);
      status = remaining === 0 ? "आज चातुर्मास समापन" : "चातुर्मास चल रहा है · समापन में " + remaining + " दिन शेष";
    } else {
      status = "चातुर्मास समापन · द्वादशी के अनुष्ठान तक जानकारी उपलब्ध";
    }
    card.appendChild(element("div", "ohd-fw-chaturmas-status", status));
    function appendEkadashiLink(item, label) {
      const url = safeHttpUrl(item.articleUrl);
      if (!url) return;
      const row = element("div", "ohd-fw-chaturmas-event");
      const link = element("a", "ohd-fw-link", label);
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      row.appendChild(link);

      const dateText = item.dateLabel || (MONTH_NAMES[parseDate(item.date).getMonth()] + " " + parseDate(item.date).getDate());
      const yearText = String(parseDate(item.date).getFullYear());
      const hindiDigits = value => String(value).replace(/[0-9]/g, digit => "०१२३४५६७८९"[Number(digit)]);
      row.appendChild(element("span", "ohd-fw-chaturmas-event-date", " — " + hindiDigits(dateText) + " " + hindiDigits(yearText)));
      card.appendChild(row);
    }

    appendEkadashiLink(start, "देवशयनी / हरिशयनी एकादशी");
    appendEkadashiLink(end, "देवोत्थानी एकादशी (स्मार्त)");

    // The four dietary phases are maintained in a small, year-specific JSON file.
    // Missing/unreviewed data never produces guessed dates or incomplete rule cards.
    if (chaturmasConfig && chaturmasConfig.status === "approved" &&
        Number(chaturmasConfig.year) === startDate.getFullYear() &&
        Array.isArray(chaturmasConfig.phases) && chaturmasConfig.phases.length === 4) {
      const phases = chaturmasConfig.phases;
      const hindiDigits = value => String(value).replace(/[0-9]/g, digit => "०१२३४५६७८९"[Number(digit)]);
      const dateLabel = date => hindiDigits(date.getDate() + " " + MONTH_NAMES[date.getMonth()]);
      const validPhases = phases.every(phase =>
        phase && phase.title && parseDate(phase.startDate) && parseDate(phase.endDate) &&
        phase.endDate >= phase.startDate
      );
      if (validPhases) {
        const section = element("div", "ohd-fw-chaturmas-rules");
        section.appendChild(element("div", "ohd-fw-chaturmas-rules-title", "चातुर्मास के चार आहार-नियम"));
        phases.forEach((phase, phaseIndex) => {
          const row = element("div", "ohd-fw-chaturmas-phase");
          const copy = element("div", "ohd-fw-chaturmas-phase-copy");
          const phaseTitle = element("div", "ohd-fw-chaturmas-phase-name", phase.title);
          const from = parseDate(phase.startDate);
          const to = parseDate(phase.endDate);
          copy.appendChild(phaseTitle);
          const fromLabel = phase.startTithi ? phase.startTithi + " (" + dateLabel(from) + ")" : dateLabel(from);
          const toLabel = phase.endTithi ? phase.endTithi + " (" + dateLabel(to) + ")" : dateLabel(to);
          copy.appendChild(element("div", "ohd-fw-chaturmas-phase-dates",
            fromLabel + " से " + toLabel + " " + hindiDigits(to.getFullYear())));
          if (phase.detail) copy.appendChild(element("div", "ohd-fw-chaturmas-phase-detail", phase.detail));
          const extension = phase.adhikaExtension;
          const durationDays = (Date.parse(phase.endDate) - Date.parse(phase.startDate)) / 86400000;
          if (chaturmasConfig.adhikaPolicy === "continuous-vow-nija-transition-v1" &&
              extension && ["चैत्र","वैशाख","ज्येष्ठ","आषाढ़","श्रावण","भाद्रपद","आश्विन","कार्तिक","मार्गशीर्ष","पौष","माघ","फाल्गुन"].includes(extension.month) &&
              extension.durationDays === durationDays && durationDays >= 50 && durationDays <= 65) {
            copy.appendChild(element("div", "ohd-fw-chaturmas-phase-detail",
              "इस वर्ष अधिक " + extension.month + " के कारण यह आहार-चरण " + hindiDigits(durationDays) + " दिनों का है। व्रत निरंतर रखें।"));
          }
          row.appendChild(copy);

          let phaseStatus;
          if (todayKey < phase.startDate) {
            phaseStatus = "आगामी";
            row.classList.add("is-upcoming");
          // अगला आहार-चरण उसी द्वादशी-तिथि से शुरू होता है;
          // इसलिए endDate पर पिछला चरण पूर्ण और अगला चरण वर्तमान होगा।
          } else if (todayKey < phase.endDate ||
              (phaseIndex === phases.length - 1 && todayKey === phase.endDate)) {
            phaseStatus = "अभी चल रहा है";
            row.classList.add("is-current");
          } else {
            phaseStatus = "✓ पूर्ण";
            row.classList.add("is-complete");
          }
          row.appendChild(element("span", "ohd-fw-chaturmas-phase-status", phaseStatus));
          section.appendChild(row);
        });

        // Never guess the completion date from the last Ekadashi.
        const completionDate = parseDate(chaturmasConfig.completionDate);
        if (completionDate && todayKey >= dateKey(completionDate)) {
          const completion = element("div", "ohd-fw-chaturmas-completion");
          const completionLabel = [
            chaturmasConfig.completionTithi || "",
            dateLabel(completionDate) + " " + hindiDigits(completionDate.getFullYear())
          ].filter(Boolean).join(" · ");
          if (completionLabel) {
            completion.appendChild(element("div", "ohd-fw-chaturmas-phase-name", "व्रत-समापन · " + completionLabel));
          }
          if (chaturmasConfig.completionDetail) {
            completion.appendChild(element("div", "ohd-fw-chaturmas-phase-detail", chaturmasConfig.completionDetail));
          }
          section.appendChild(completion);
        }

        const rulesUrl = safeHttpUrl(chaturmasConfig.rulesArticleUrl);
        if (rulesUrl) {
          const rulesLink = element("a", "ohd-fw-link ohd-fw-chaturmas-rules-link", "चातुर्मास्य व्रत की महिमा एवं विस्तृत नियम पढ़ें");
          rulesLink.href = rulesUrl;
          rulesLink.target = "_blank";
          rulesLink.rel = "noopener noreferrer";
          section.appendChild(rulesLink);
        }
        card.appendChild(section);
      }
    }
    return card;
  }

  // कृष्ण पक्ष पहले, फिर शुक्ल पक्ष; समान तिथि पर कैटलॉग का मूल क्रम बनाए रखें।
  function festivalTithiRank(item) {
    const value = String(item && (item.hinduTithi || item.tithi) || "");
    const paksha = /कृष्ण/.test(value) ? 0 : /शुक्ल/.test(value) ? 1 : 2;
    const order = ["प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पंचमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी", "अमावस्या", "पूर्णिमा", "पूर्णमासी"];
    const index = order.findIndex(function (name) { return value.includes(name); });
    return paksha === 2 || index < 0 ? 999 : paksha * 20 + index;
  }


  const tithiVyaptiModulePromise = import(new URL("tithi-vyapti.js", import.meta.url).href).catch(function(error){
    console.warn("Tithi vyapti helper unavailable:",error);return null;
  });
  let tithiPanchangLibPromise = null;
  let tithiObserver = null;
  const tithiPanchangCache = new Map();

  function shiftTithiDate(value,delta){
    const date=new Date(value+"T12:00:00.000Z");
    date.setUTCDate(date.getUTCDate()+delta);
    return date.toISOString().slice(0,10);
  }

  async function getWidgetTithiDay(dateIso){
    if(tithiPanchangCache.has(dateIso))return tithiPanchangCache.get(dateIso);
    const task=(async function(){
      const ready=window.__ohdPanchangam;
      const lib=ready&&typeof ready.getPanchangam==="function"&&typeof ready.Observer==="function"
        ?ready
        :(tithiPanchangLibPromise||(tithiPanchangLibPromise=import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0")));
      const panchangLib=await lib;
      if(!panchangLib||typeof panchangLib.getPanchangam!=="function"||typeof panchangLib.Observer!=="function")return null;
      if(!tithiObserver)tithiObserver=new panchangLib.Observer(29.5828,80.2182,1650);
      const date=new Date(dateIso+"T06:30:00.000Z");
      const nextDate=new Date(date);nextDate.setUTCDate(nextDate.getUTCDate()+1);
      return {
        p:panchangLib.getPanchangam(date,tithiObserver,{timezoneOffset:330,calendarType:"purnimanta"}),
        next:panchangLib.getPanchangam(nextDate,tithiObserver,{timezoneOffset:330,calendarType:"purnimanta"})
      };
    })().catch(function(error){
      tithiPanchangCache.delete(dateIso);
      console.warn("Tithi vyapti Panchang calculation unavailable:",error);
      return null;
    });
    tithiPanchangCache.set(dateIso,task);
    while(tithiPanchangCache.size>12)tithiPanchangCache.delete(tithiPanchangCache.keys().next().value);
    return task;
  }

  async function appendTithiVyapti(item,dateIso,content){
    try{
      const module=await tithiVyaptiModulePromise;
      if(!module)return;
      const descriptor=module.parseTithiVyapti(item);
      if(!descriptor)return;
      const dates=[shiftTithiDate(dateIso,-1),dateIso,shiftTithiDate(dateIso,1)];
      const values=await Promise.all(dates.map(getWidgetTithiDay));
      if(!content.isConnected)return;
      const days=[];
      values.forEach(function(value){
        if(value&&value.p)days.push(value.p);
        if(value&&value.next)days.push(value.next);
      });
      const base=module.findTithiInterval(days,descriptor.base,dateIso);
      const vyapti=module.findTithiInterval(days,descriptor.vyapti,dateIso);
      if(!base&&!vyapti)return;
      const box=element("div","ohd-fw-vyapti");
      if(base){
        const row=element("div","ohd-fw-vyapti-row");
        row.appendChild(element("strong","ohd-fw-vyapti-label",descriptor.base.name+" तिथि समाप्ति"));
        row.appendChild(element("span","ohd-fw-vyapti-time",module.formatTithiPoint(base.end,dateIso)+" तक"));
        box.appendChild(row);
      }
      if(vyapti){
        const row=element("div","ohd-fw-vyapti-row");
        row.appendChild(element("strong","ohd-fw-vyapti-label",descriptor.vyapti.name+" व्याप्ति"));
        row.appendChild(element("span","ohd-fw-vyapti-time",module.formatTithiPoint(vyapti.start,dateIso)+" से "+module.formatTithiPoint(vyapti.end,dateIso)+" तक"));
        box.appendChild(row);
      }
      box.appendChild(element("div","ohd-fw-vyapti-location","स्थान: पिथौरागढ़"));
      content.appendChild(box);
    }catch(error){
      console.warn("Tithi vyapti display unavailable:",error);
    }
  }

  function render(items, today, chaturmas, pageOffset, failedMonths, revealPage = false) {
    refreshState.pageOffset = pageOffset;
    mount.replaceChildren();
    mount.classList.add("ohd-festival-widget");

    const style = document.createElement("style");
    style.textContent = `
      /* Blogger/AdSense: keep the whole post container from shrinking beside a floated ad. */
      .post-body-container:has(#ohd-festival-widget){
        display:flow-root!important;
        width:100%!important;
        max-width:none!important;
        min-width:0!important;
        clear:both!important;
        box-sizing:border-box!important;
      }
      .post-body-container:has(#ohd-festival-widget) #ohd-festival-widget,
      #ohd-festival-widget{
        display:block!important;
        width:100%!important;
        max-width:100%!important;
        min-width:0!important;
        clear:both!important;
        flex:0 0 100%!important;
        float:none!important;
        box-sizing:border-box!important;
      }
      #ohd-festival-widget *{box-sizing:border-box}
      #ohd-festival-widget .ohd-fw-head{padding:12px 14px;border-radius:12px 12px 0 0;background:linear-gradient(130deg,#fff1d9,#fffaf1);border:1px solid #eadcc8}
      #ohd-festival-widget .ohd-fw-title{margin:0;font-size:1.1em;line-height:1.4}
      #ohd-festival-widget .ohd-fw-list{padding:7px 10px;border:1px solid #eadcc8;border-top:0;border-radius:0 0 12px 12px;background:#fff}
      #ohd-festival-widget .ohd-fw-item{display:flex;gap:9px;align-items:flex-start;padding:9px 0;border-bottom:1px solid #f0e7dc;min-width:0}
      /* Keep injected Auto Ads on a separate full-width grid row; preserve date/content columns. */
      #ohd-festival-widget .ohd-fw-item:has(> .google-auto-placed){
        display:grid!important;
        grid-template-columns:49px minmax(0,1fr)!important;
        column-gap:7px!important;
        align-items:start!important;
      }
      #ohd-festival-widget .ohd-fw-item > .google-auto-placed{
        grid-column:1 / -1!important;
        grid-row:1!important;
        min-width:0!important;
        max-width:100%!important;
        box-sizing:border-box!important;
      }
      #ohd-festival-widget .ohd-fw-item:has(> .google-auto-placed) > .ohd-fw-date{
        grid-column:1!important;
        min-width:0!important;
      }
      #ohd-festival-widget .ohd-fw-item:has(> .google-auto-placed) > .ohd-fw-content{
        grid-column:2!important;
        min-width:0!important;
        width:auto!important;
        overflow-wrap:break-word!important;
      }
      #ohd-festival-widget .ohd-fw-item:last-child{border-bottom:0}
      #ohd-festival-widget .ohd-fw-date{flex:0 0 55px;min-width:0;text-align:center;padding:5px 2px;background:#fff2df;border:1px solid #f0d7b2;border-radius:8px;color:#904b11;font-size:.75em;line-height:1.35}
      #ohd-festival-widget .ohd-fw-day{display:block;font-weight:800;font-size:1.35em}
      #ohd-festival-widget .ohd-fw-weekday{display:block;margin-top:3px;font-size:.85em;font-weight:700}
      #ohd-festival-widget .ohd-fw-content{flex:1 1 0;min-width:0;overflow-wrap:anywhere}
      #ohd-festival-widget .ohd-fw-name{font-weight:700;font-size:.92em;line-height:1.45;overflow-wrap:anywhere}
      #ohd-festival-widget .ohd-fw-status{display:inline-block;margin:3px 0 2px;padding:2px 7px;border-radius:20px;background:#fff0d5;color:#8b4a0c;font-size:.73em;font-weight:700;line-height:1.4}
      #ohd-festival-widget .ohd-fw-description{margin-top:3px;font-size:.84em;line-height:1.55;overflow-wrap:anywhere}
      #ohd-festival-widget .ohd-fw-tithi{margin-top:3px;font-size:.79em;line-height:1.45;font-weight:600;color:#76532f;overflow-wrap:anywhere}
      #ohd-festival-widget .ohd-fw-vyapti{display:grid;gap:5px;margin:7px 0 8px;padding:8px 9px;border:1px solid #eadcc8;border-left:3px solid #c58b4a;border-radius:8px;background:#fffaf2}
      #ohd-festival-widget .ohd-fw-vyapti-row{display:grid;gap:2px;min-width:0}
      #ohd-festival-widget .ohd-fw-vyapti-label{font-size:.76em;line-height:1.4;color:#76502b}
      #ohd-festival-widget .ohd-fw-vyapti-time{font-size:.82em;line-height:1.5;color:#493522;font-weight:650;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
      #ohd-festival-widget .ohd-fw-vyapti-location{font-size:.7em;color:#817465}

      #ohd-festival-widget .ohd-fw-description a,#ohd-festival-widget .ohd-fw-link{color:#8c4810;text-decoration:none;font-weight:600}
      #ohd-festival-widget .ohd-fw-description a:hover,#ohd-festival-widget .ohd-fw-link:hover{text-decoration:underline}
      #ohd-festival-widget .ohd-fw-link{display:inline-block;margin-top:4px;font-size:.8em}
      #ohd-festival-widget .ohd-fw-empty,#ohd-festival-widget .ohd-fw-load-error{padding:12px 4px;font-size:.88em;color:#74685a}
      #ohd-festival-widget .ohd-fw-more{display:block;margin:12px 0 2px;padding:10px 8px;text-align:center;font-size:.88em;font-weight:800;color:#8c4810;background:#fff7e9;border:1px solid #f0dfc6;border-radius:9px;text-decoration:none}
      #ohd-festival-widget .ohd-fw-pagination{display:flex;gap:8px;justify-content:space-between;margin:12px 0 2px}
      #ohd-festival-widget .ohd-fw-page-button{flex:1;min-width:0;padding:10px 8px;border:1px solid #e8c78e;border-radius:9px;background:#fff7e9;color:#8c4810;font:inherit;font-size:.82em;font-weight:800;cursor:pointer}
      #ohd-festival-widget .ohd-fw-chaturmas{margin:9px 0;padding:10px 12px;border:1px solid #e8c78e;border-left:4px solid #d97706;border-radius:9px;background:#fff8e9}
      #ohd-festival-widget .ohd-fw-chaturmas-title{font-weight:800;line-height:1.4}
      #ohd-festival-widget .ohd-fw-chaturmas-range{margin-top:3px;font-size:.82em}
      #ohd-festival-widget .ohd-fw-chaturmas-status{margin-top:4px;color:#8c4810;font-size:.82em;font-weight:700}
      #ohd-festival-widget .ohd-fw-chaturmas-event{margin-top:6px;font-size:.84em;line-height:1.45;overflow-wrap:anywhere}
      #ohd-festival-widget .ohd-fw-chaturmas-event .ohd-fw-link{display:inline;font-weight:600}
      #ohd-festival-widget .ohd-fw-chaturmas-event-date{color:#5f5548}
      #ohd-festival-widget .ohd-fw-chaturmas-rules{margin-top:10px;padding-top:9px;border-top:1px dashed #dfc89f}
      #ohd-festival-widget .ohd-fw-chaturmas-rules-title{font-size:.88em;font-weight:800;margin-bottom:6px}
      #ohd-festival-widget .ohd-fw-chaturmas-phase{display:flex;gap:8px;align-items:flex-start;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f0e5d3}
      #ohd-festival-widget .ohd-fw-chaturmas-phase:last-of-type{border-bottom:0}
      #ohd-festival-widget .ohd-fw-chaturmas-phase-copy{min-width:0;flex:1}
      #ohd-festival-widget .ohd-fw-chaturmas-phase-name{font-size:.84em;font-weight:700;line-height:1.4}
      #ohd-festival-widget .ohd-fw-chaturmas-phase-dates{font-size:.78em;color:#67594a;margin-top:1px}
      #ohd-festival-widget .ohd-fw-chaturmas-phase-detail{font-size:.76em;color:#6b6258;line-height:1.4;margin-top:2px}
      #ohd-festival-widget .ohd-fw-chaturmas-completion{margin-top:8px;padding:8px 9px;border:1px solid #eadcc8;border-radius:8px;background:#fffaf2}
      #ohd-festival-widget .ohd-fw-chaturmas-phase-status{flex:0 0 auto;font-size:.72em;font-weight:700;white-space:nowrap;padding:2px 6px;border-radius:20px;background:#f3eadb;color:#76552b}
      #ohd-festival-widget .ohd-fw-chaturmas-phase.is-current .ohd-fw-chaturmas-phase-status{background:#e4f3e7;color:#176b36}
      #ohd-festival-widget .ohd-fw-chaturmas-phase.is-complete .ohd-fw-chaturmas-phase-copy{opacity:.58;text-decoration:line-through}
      #ohd-festival-widget .ohd-fw-chaturmas-phase.is-complete .ohd-fw-chaturmas-phase-status{background:#e8f4e9;color:#26733b;text-decoration:none}
      #ohd-festival-widget .ohd-fw-chaturmas-rules-link{display:inline-block;margin-top:8px;font-size:.8em;font-weight:700}
      @media(max-width:380px){#ohd-festival-widget .ohd-fw-list{padding:6px 8px}#ohd-festival-widget .ohd-fw-item{gap:7px}#ohd-festival-widget .ohd-fw-date{flex-basis:49px}#ohd-festival-widget .ohd-fw-description{font-size:.82em}}
    `;
    mount.appendChild(style);

    const head = element("div", "ohd-fw-head");
    const title = element("h3", "ohd-fw-title", "🪔 आगामी व्रत-पर्व-त्यौहार");
    head.appendChild(title);
    mount.appendChild(head);

    const list = element("div", "ohd-fw-list");
    const todayKey = dateKey(today);
    const pageStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() + pageOffset);
    const pageEndExclusive = new Date(pageStart.getFullYear(), pageStart.getMonth(), pageStart.getDate() + 10);
    const pageStartKey = dateKey(pageStart);
    const pageEndKey = dateKey(pageEndExclusive);
    const firstMonth = monthKey(pageStart);
    const lastMonth = monthKey(new Date(pageStart.getFullYear(), pageStart.getMonth(), pageStart.getDate() + 9));
    const incomplete = failedMonths.some(key => firstMonth <= key && key <= lastMonth);
    const visible = items.filter(function (item) {
      if (!isPublishable(item) || !item.date || !parseDate(item.date)) return false;
      const futureWithinPage = item.date >= pageStartKey && item.date < pageEndKey;
      const activeRange = pageOffset === 0 && item.endDate && item.date <= todayKey && item.endDate >= todayKey;
      return futureWithinPage || activeRange;
    }).map(function (item, index) {
      return { item: item, index: index };
    }).sort(function (a, b) {
      const left = a.item, right = b.item;
      const aActive = left.date < todayKey && left.endDate && left.endDate >= todayKey;
      const bActive = right.date < todayKey && right.endDate && right.endDate >= todayKey;
      if (aActive && !bActive) return -1;
      if (bActive && !aActive) return 1;
      if (left.date !== right.date) return left.date.localeCompare(right.date);
      const rankDiff = festivalTithiRank(left) - festivalTithiRank(right);
      return rankDiff || a.index - b.index;
    }).map(function (entry) { return entry.item; });

    if (chaturmas.card) list.appendChild(chaturmas.card);

    if (incomplete) {
      const notice = element("div", "ohd-fw-load-error", "इस अवधि की पूरी सूची लोड नहीं हुई।");
      notice.setAttribute("role", "status");
      list.appendChild(notice);
      const retry = element("button", "ohd-fw-page-button", "फिर कोशिश करें");
      retry.type = "button";
      retry.addEventListener("click", () => load(pageOffset));
      list.appendChild(retry);
    } else if (!visible.length) {
      list.appendChild(element("div", "ohd-fw-empty", "इस अवधि के लिए कोई स्वीकृत व्रत-पर्व उपलब्ध नहीं है।"));
    }
    if (visible.length) {
      visible.forEach(function (item) {
        const d = parseDate(item.date);
        const card = element("div", "ohd-fw-item");
        const dateBox = element("div", "ohd-fw-date");
        dateBox.appendChild(element("span", "ohd-fw-day", String(d.getDate())));
        dateBox.appendChild(element("span", "", MONTH_NAMES[d.getMonth()]));
        dateBox.appendChild(element("span", "ohd-fw-weekday", WEEKDAYS[d.getDay()]));
        card.appendChild(dateBox);

        const content = element("div", "ohd-fw-content");
        content.appendChild(element("div", "ohd-fw-name", item.title || "व्रत-पर्व"));

        const activeRange = item.endDate && item.date <= todayKey && item.endDate >= todayKey;
        let status;
        if (activeRange) {
          status = item.statusText || "पर्व चल रहा है";
        } else {
          const remaining = daysBetween(todayKey, item.date);
          status = remaining === 0 ? "आज" : remaining === 1 ? "कल" : remaining + " दिन शेष";
        }
        content.appendChild(element("span", "ohd-fw-status", status));

        if (item.hinduTithi && String(item.hinduTithi).trim()) {
          content.appendChild(element("div", "ohd-fw-tithi", String(item.hinduTithi).trim()));
        }
        appendTithiVyapti(item,String(item.date||""),content);

        if (item.endDate && item.endDate >= todayKey && item.endDate > item.date) {
          const endDate = parseDate(item.endDate);
          content.appendChild(element("div", "ohd-fw-period", "पर्व-अवधि: " + d.getDate() + " " + MONTH_NAMES[d.getMonth()] + " – " + endDate.getDate() + " " + MONTH_NAMES[endDate.getMonth()]));
        }

        const cardLinkUrls = new Set();
        if (/मासिक\s*कृष्ण\s*जन्माष्टमी/i.test(String(item.title || "")) && !/मासिक कृष्ण जन्माष्टमी पर/.test(String(item.description || ""))) {
          item.description = String(item.description || "") + " मासिक कृष्ण जन्माष्टमी पर कृष्ण पक्ष की अष्टमी को भगवान श्रीकृष्ण का स्मरण, पूजन और व्रत किया जाता है। रात्रिव्यापिनी अष्टमी में निशीथकालीन पूजा का विशेष महत्व है।";
        }
        if (/छठ पूजा/.test(String(item.title || "")) && !/नहाय-खाय/.test(String(item.description || ""))) {
          item.description = String(item.description || "") + " चार दिवसीय छठ महापर्व में नहाय-खाय, खरना, संध्या अर्घ्य और उषा अर्घ्य के क्रम का पालन किया जाता है।";
        }
        if (item.description) {
          const description = element("div", "ohd-fw-description");
          let descriptionHtml = String(item.description);
          if (/अमावस्या|अमावास्या/.test(String(item.title || "")) && /तर्पण/.test(descriptionHtml) &&
              !/pitri-tarpan-vidhi/i.test(descriptionHtml + " " + String(item.articleUrl || "") + " " + String(item.secondaryArticleUrl || ""))) {
            descriptionHtml += ' <a href="https://ourhindudharm.blogspot.com/p/pitri-tarpan-vidhi.html" target="_blank" rel="noopener noreferrer">पितृ तर्पण विधि</a>।';
          }
          if (/महाशिवरात्रि|मासिक\s*शिवरात्रि/i.test(String(item.title || "")) &&
              !/shivratri-prahar-pooja-vidhi/i.test(descriptionHtml + " " + String(item.articleUrl || "") + " " + String(item.secondaryArticleUrl || ""))) {
            descriptionHtml += ' <a href="https://ourhindudharm.blogspot.com/p/shivratri-prahar-pooja-vidhi.html" target="_blank" rel="noopener noreferrer">चारों प्रहर की पूजा-विधि पढ़ें</a>।';
          }
          if (/(?:स्तोत्र|स्तुति)/.test(descriptionHtml) && !descriptionHtml.includes("/p/stotra.html")) {
            descriptionHtml += ' <a href="https://ourhindudharm.blogspot.com/p/stotra.html?m=1" target="_blank" rel="noopener noreferrer">स्तोत्रात्मक उपासना के आलेखों की सूची</a>।';
          }
          appendSafeDescription(description, descriptionHtml, cardLinkUrls);
          content.appendChild(description);
        }

        // Sankranti records use a shared date-based rule in the monthly page;
        // older JSON entries do not need a per-record muhurtaRule field.
        const ruleIds = Array.isArray(item.muhurtaRules) ? item.muhurtaRules : (item.muhurtaRule ? [item.muhurtaRule] : []);
        const isSankranti = /संक्रांति|संक्रान्ति|sankranti/i.test(String(item.title || "")) ||
          String(item.category || "") === "संक्रांति";
        const isMahaShivaratri = /महाशिवरात्रि|महा शिवरात्रि/i.test(String(item.title || ""));
        const isMasikShivaratri = /मासिक\s*शिवरात्रि/i.test(String(item.title || ""));
        const isHolikaDahan = /होलिका[\s-]*दहन/i.test(String(item.title || ""));
        const hasMuhurta = ruleIds.length > 0 || isSankranti || isMahaShivaratri || isMasikShivaratri || isHolikaDahan ||
          (item.muhurtaStart && item.muhurtaEnd) ||
          (item.muhurtaTime && String(item.muhurtaTime).trim());
        if (hasMuhurta) {
          // Deep-link to the exact month and festival card; no extra requests or calculations here.
          const detailUrl = new URL(monthlyPageUrl);
          detailUrl.searchParams.set("year", String(d.getFullYear()));
          detailUrl.searchParams.set("month", String(d.getMonth() + 1));
          detailUrl.searchParams.set("focus", item.date);
          if (item.title) detailUrl.searchParams.set("focusTitle", item.title);
          detailUrl.hash = "ohd-content";
          const detailLink = element("a", "ohd-fw-link", "मुहूर्त देखें →");
          detailLink.href = detailUrl.href;
          content.appendChild(detailLink);
        }

        const articleUrl = safeHttpUrl(item.articleUrl);
        const articleLabel = typeof item.articleLabel === "string" ? item.articleLabel.trim() : "";
        const articleKey = linkKey(articleUrl);
        if (articleUrl && articleLabel && (!articleKey || !cardLinkUrls.has(articleKey))) {
          if (articleKey) cardLinkUrls.add(articleKey);
          const link = element("a", "ohd-fw-link", articleLabel);
          link.href = articleUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          content.appendChild(link);
        } else if (item.articleUrl && !articleUrl && articleLabel) {
          content.appendChild(element("span", "ohd-fw-source", articleLabel));
        }
        card.appendChild(content);
        list.appendChild(card);
      });
    }

    const nav = element("div", "ohd-fw-pagination");
    if (pageOffset > 0) {
      const previous = element("button", "ohd-fw-page-button", "← पिछले १० दिन");
      previous.type = "button";
      previous.addEventListener("click", function () {
        render(items, today, chaturmas, Math.max(0, pageOffset - 10), failedMonths, true);
      });
      nav.appendChild(previous);
    }
    if (pageOffset < DAYS_AHEAD - 10) {
      const next = element("button", "ohd-fw-page-button", "अगले १० दिन →");
      next.type = "button";
      next.addEventListener("click", function () {
        render(items, today, chaturmas, Math.min(DAYS_AHEAD - 10, pageOffset + 10), failedMonths, true);
      });
      nav.appendChild(next);
    }
    if (nav.childNodes.length) list.appendChild(nav);

    const more = element("a", "ohd-fw-more", "इस माह के सभी व्रत-पर्व देखें →");
    more.href = monthlyPageUrl;
    more.rel = "noopener noreferrer";
    list.appendChild(more);
    mount.appendChild(list);

    // Pagination replaces the clicked button and may drastically change the
    // widget's height. Explicitly land on the new heading after layout rather
    // than letting the browser anchor to a blog post below the shorter list.
    // The 100px gap matches the Blogger fixed-header clearance used elsewhere.
    // Initial loads, automatic refreshes and retries must not steal scroll/focus.
    if (revealPage) {
      title.tabIndex = -1;
      title.focus({preventScroll:true});
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        if (!title.isConnected) return; // another page replaced it
        const top = head.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({top:Math.max(0, top - 100), behavior:"instant"});
      }));
    }
  }

  // Revalidate the catalogue instead of relying on a cached HTTP response.
  // A finite timeout covers the response body as well as the initial request.
  async function fetchFreshJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url.href, {cache:"no-cache",signal:controller.signal});
      return response.ok ? await response.json() : null;
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  async function fetchMonth(monthDate) {
    const url = new URL(monthKey(monthDate) + ".json", baseUrl);
    try {
      const data = await fetchFreshJson(url);
      if (!data || !Array.isArray(data.events)) return null;
      // Reject a mismatched cached month, when the catalogue declares its
      // identity. Legacy responses without metadata remain supported.
      if ((data.year != null && Number(data.year) !== monthDate.getFullYear()) ||
          (data.month != null && Number(data.month) !== monthDate.getMonth() + 1)) return null;
      // Keep valid siblings, but surface a partial month and offer retry.
      // A malformed date or reversed range must never be a published card.
      const events = data.events.filter(item => item && typeof item === "object" &&
        parseDate(item.date) && (item.endDate == null || item.endDate === "" ||
          (parseDate(item.endDate) && item.endDate >= item.date)));
      return {...data, events, partial:events.length !== data.events.length};
    } catch (_) {
      return null;
    }
  }

  async function fetchChaturmasConfig(year) {
    // स्वीकृत वार्षिक द्वादशी-पैकेज प्राथमिक स्रोत है; इससे चातुर्मास की
    // चारों सीमाएँ उसी स्थान-विशिष्ट सूर्योदय गणना से मिलती हैं।
    const annualUrl = new URL("../dwadashi/" + year + ".json", baseUrl);
    try {
      const annual = await fetchFreshJson(annualUrl);
      if (annual) {
        const candidate = annual && annual.chaturmas;
        const completePhases = candidate && Array.isArray(candidate.phases) &&
          candidate.phases.length === 4 && candidate.phases.every(phase =>
            phase && phase.title && parseDate(phase.startDate) && parseDate(phase.endDate) &&
            phase.endDate >= phase.startDate
          );
        if (Number(annual.year) === Number(year) && annual.status === "approved" &&
            candidate && candidate.status === "approved" &&
            Number(candidate.year) === Number(year) && completePhases &&
            parseDate(candidate.startDate) && parseDate(candidate.endDate) &&
            parseDate(candidate.cardVisibleThroughDate)) return candidate;
      }
    } catch (_) {}
    // पुराने स्वीकृत वार्षिक कॉन्फ़िगरेशन के लिए backward-compatible fallback।
    const url = new URL("../chaturmas/" + year + ".json", baseUrl);
    try {
      const data = await fetchFreshJson(url);
      return data && Number(data.year) === Number(year) ? data : null;
    } catch (_) {
      return null;
    }
  }

  const refreshState = {loading:false,day:"",lastAttempt:0,failed:false,rendered:false,pageOffset:0,chaturmas:null};
  async function load(pageOffset = 0) {
    if (refreshState.loading) return;
    refreshState.loading = true;
    refreshState.lastAttempt = new Date().getTime();
    refreshState.pageOffset = pageOffset;
    const today = localMidnight(new Date());
    const todayKey = dateKey(today);
    const lastVisible = new Date(today.getFullYear(), today.getMonth(), today.getDate() + DAYS_AHEAD - 1);
    const currentChaturmasYear = today.getFullYear();

    // Cache promises only for this widget load, not in browser storage.
    const monthRequests = new Map();
    function requestMonth(date) {
      const key = monthKey(date);
      if (!monthRequests.has(key)) {
        monthRequests.set(key, fetchMonth(new Date(date.getFullYear(), date.getMonth(), 1)));
      }
      return monthRequests.get(key);
    }
    const visibleMonths = [
      new Date(today.getFullYear(), today.getMonth() - 1, 1),
      new Date(today.getFullYear(), today.getMonth(), 1),
      lastVisible
    ];
    if (!refreshState.rendered) mount.textContent = "आगामी पर्व लोड हो रहे हैं…";
    try {
      // Render the date window independently. Optional Chaturmas requests
      // must not keep the ordinary festival list on the loading message.
      const chaturmasConfigPromise = fetchChaturmasConfig(currentChaturmasYear);
      async function readRequestedMonths() {
        return Promise.all([...monthRequests].map(async ([key, request]) => [key, await request]));
      }
      function itemsFrom(responses) {
        const deduped = new Map();
        publicDeviJayantiCards(responses.flatMap(([, data]) => data?.events ?? [])).forEach(item=>{
          const key = [item.date || "",item.title || ""].join("|");
          if (!deduped.has(key)) deduped.set(key,item);
        });
        return separateAshtamiCards(Array.from(deduped.values()));
      }
      visibleMonths.forEach(requestMonth);
      const responses = await readRequestedMonths();
      const failedMonths = responses.filter(([, data]) => !data || data.partial).map(([key]) => key);
      const chaturmas = {
        card:refreshState.day === todayKey ? refreshState.chaturmas?.card ?? null : null
      };
      refreshState.chaturmas = chaturmas;
      refreshState.day = todayKey;
      refreshState.failed = failedMonths.some(key => key >= monthKey(today) && key <= monthKey(lastVisible));
      render(itemsFrom(responses), today, chaturmas, refreshState.pageOffset, failedMonths);
      refreshState.rendered = true;
      void chaturmasConfigPromise.then(async chaturmasConfig => {
        if (refreshState.chaturmas !== chaturmas) return;
        const start = chaturmasConfig && parseDate(chaturmasConfig.startDate);
        const end = chaturmasConfig && parseDate(chaturmasConfig.endDate);
        const through = chaturmasConfig && parseDate(chaturmasConfig.cardVisibleThroughDate);
        const approvedWindow = chaturmasConfig && chaturmasConfig.status === "approved" &&
          Number(chaturmasConfig.year) === currentChaturmasYear && start && end && through &&
          dateKey(start) <= dateKey(end) && dateKey(end) <= dateKey(through);
        if (approvedWindow) {
          // Fetch only the boundary months (including preceding dates), and
          // only while the approved Chaturmas card can actually be visible.
          if (dateKey(start) <= todayKey && todayKey <= dateKey(through)) {
            for (const date of [start,end]) {
              requestMonth(date);
              requestMonth(new Date(date.getFullYear(),date.getMonth(),date.getDate()-1));
            }
          }
        } else {
          // Preserve the legacy Chaturmas fallback if configuration is missing.
          for (let month = 5; month <= 10; month++) requestMonth(new Date(currentChaturmasYear,month,1));
        }
        const chaturmasEvents = approvedWindow && (todayKey < dateKey(start) || todayKey > dateKey(through))
          ? [] : itemsFrom(await readRequestedMonths()).filter(item=>{
            const d = parseDate(item.date);
            return d && d.getFullYear() === currentChaturmasYear;
          });
        if (refreshState.chaturmas !== chaturmas) return;
        const card = makeChaturmasCard(chaturmasEvents, todayKey, chaturmasConfig);
        chaturmas.card?.remove();
        chaturmas.card = card;
        // Update just this card; don’t reset the reader’s pagination or focus.
        if (card) mount.querySelector(".ohd-fw-list")?.prepend(card);
      }).catch(() => {});
    } catch (_) {
      refreshState.failed = true;
      if (!refreshState.rendered) {
        mount.replaceChildren();
        mount.appendChild(element("div","ohd-fw-load-error","अभी आगामी पर्व लोड नहीं हो पाए।"));
        const retry = element("button","ohd-fw-page-button","फिर कोशिश करें");
        retry.type="button";
        retry.addEventListener("click",()=>load(refreshState.pageOffset));
        mount.appendChild(retry);
      }
    } finally {
      refreshState.loading = false;
    }
  }

  load();
  // Android often restores a suspended tab without executing this module
  // again. Refresh on return, at date rollover, or after a bounded failure.
  function refreshIfNeeded(force = false) {
    if (document.visibilityState === "hidden" || refreshState.loading) return;
    const now = new Date(), dayChanged = dateKey(now) !== refreshState.day;
    const age = now.getTime() - refreshState.lastAttempt;
    if (force || (dayChanged && (!refreshState.failed || age >= 60000)) ||
        age >= (refreshState.failed ? 60000 : 15 * 60000)) {
      load(dayChanged ? 0 : refreshState.pageOffset);
    }
  }
  document.addEventListener("visibilitychange",()=>refreshIfNeeded());
  window.addEventListener("pageshow",()=>refreshIfNeeded());
  window.addEventListener("online",()=>refreshIfNeeded(true));
  setInterval(()=>refreshIfNeeded(),60000);
})();
