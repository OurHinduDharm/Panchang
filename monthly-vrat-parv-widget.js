import {publicReferenceUrl} from "./public-reference-links.mjs";
import {installBloggerContentAnchors} from "./blogger-content-links.mjs";
import {ensureRelatedMuhurtaFooter} from "./related-muhurta-footer.mjs";
import {inPublicFestivalScope,publicDeviJayantiCards,separateAshtamiCards,separateMonthlyNavratriCards,mergeMonthlyNavratriCards,mergeMonthlySaraswatiCards,saraswatiCardKey,uniqueMonthlyFestivalCards,kumaonSolarFestivalNote} from "./festival-public-scope.mjs";
import {publishedYearNavigation, syncPublishedYearOptions,isPartialPublishedYear} from "./festival-public-years.mjs";
import {partialFestivalMonth,isPartialFestivalYear} from "./festival-partial-year.mjs";
import {normalizeFestivalObserver,isCanonicalFestivalObserver,festivalObserverCacheKey,loadLocalFestivalYear,cancelLocalFestivalYear} from "./festival-local-year-client.mjs";
import {createFestivalCalendarLinks} from "./festival-calendar-export.mjs";

import {selectMulaAvahanaDay,principalSaraswatiWindow,shravanaFirstPadaWindow,selectSaraswatiSouthDates} from "./saraswati-muhurta.mjs";
import tzLookup from "./vendor/tz-lookup-11.8.0.mjs";
import {getIsoDateInTimeZone,addIsoCalendarDays,zonedDateTimeToUtc,getTimeZoneOffsetForLocalDay,isValidTimeZone} from "./location-timezone.mjs";

import {permitPublicWidget} from "./public-host-guard.mjs";
(function(){
  "use strict";
  if(!permitPublicWidget(window,document,"#ohd-monthly-festivals","https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html"))return;
  installBloggerContentAnchors(document);
  // सार्वजनिक दृश्य में केवल स्वीकृत प्रविष्टियाँ; ?review=1 से समीक्षा संकेत दिखते हैं।
  // Blogger page editor may drop or ignore a stylesheet link in the page body.
  // Ensure the shared stylesheet is attached even when the HTML link is stripped.
  var cssHref=new URL("./monthly-vrat-parv-widget.css",import.meta.url).href;
  if(!Array.from(document.querySelectorAll('link[rel~="stylesheet"]')).some(function(link){return link.href===cssHref;}) && !Array.from(document.styleSheets).some(function(sheet){try{return sheet.href===cssHref;}catch(_){return false;}})){
    var cssLink=document.createElement("link");
    cssLink.rel="stylesheet";cssLink.href=cssHref;document.head.appendChild(cssLink);
  }
  // The separate Shubh Muhurat page is now the only Mahapata calendar.
  document.getElementById("special-punya-kaal")?.remove();
  document.getElementById("special-punya-kaal-sentinel")?.remove();
  var pageParams=new URLSearchParams(window.location.search);
  // Preserve bookmarks to the former Mahapata section, not ordinary festival links.
  var oldVaruniType=({"वारुणी योग":"varuni","महावारुणी योग":"mahavaruni","महामहावारुणी योग":"mahamahavaruni"})[pageParams.get("focusTitle")];
  var oldVaruniDate=pageParams.get("focus")||"";
  var legacyDate=pageParams.get("specialFocus")||(oldVaruniType?oldVaruniDate:""),legacyType=pageParams.get("specialType")||oldVaruniType||"";
  var legacyPrecise= /^202[6-9]-\d{2}-\d{2}$|^2030-\d{2}-\d{2}$/.test(legacyDate)&&["vyatipata-mahapat","vaidhriti-mahapat","varuni","mahavaruni","mahamahavaruni"].includes(legacyType);
  var legacyRequested=pageParams.has("specialFocus")||pageParams.has("specialType");
  if(legacyPrecise||(!legacyRequested&&(window.location.hash==="#special-punya-kaal"||pageParams.get("special")==="mahapat"))){
    var target=new URL("https://ourhindudharm.blogspot.com/p/shubh-muhurat.html");
    var legacyYear=legacyPrecise?legacyDate.slice(0,4):pageParams.get("year"),legacyMonth=legacyPrecise?legacyDate.slice(5,7):pageParams.get("month");
    if(/^202[6-9]$|^2030$/.test(legacyYear||""))target.searchParams.set("year",legacyYear);
    if(/^(0?[1-9]|1[0-2])$/.test(legacyMonth||""))target.searchParams.set("month",String(legacyMonth).padStart(2,"0"));
    if(legacyPrecise){target.searchParams.set("specialFocus",legacyDate);target.searchParams.set("specialType",legacyType);}
    target.hash="special-punya-kaal";window.location.replace(target.href);return;
  }
  var focusDate=pageParams.get("focus")||"";
  var focusTitle=pageParams.get("focusTitle")||"";
  var focusPending=/^\d{4}-\d{2}-\d{2}$/.test(focusDate);
  var reviewMode=pageParams.get("review")==="1";
  var widgetRoot=document.getElementById("ohd-monthly-festivals");
  if(!widgetRoot){console.error("OHD monthly festival widget root not found.");return;}
  widgetRoot.classList.toggle("review-mode",reviewMode);
  var reviewBanner=document.getElementById("reviewBanner");
  if(reviewBanner) reviewBanner.hidden=!reviewMode;
  var months=["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];
  function getIndiaCalendarDate(){
    var zone=getLocalLocation().timeZone||"Asia/Kolkata";
    return new Date(getIsoDateInTimeZone(new Date(),zone)+"T12:00:00.000Z");
  }
  var monthSelect=document.getElementById("monthSelect");
  var yearSelect=document.getElementById("yearSelect");
  syncPublishedYearOptions(yearSelect);
  var currentMonthBtn=document.getElementById("currentMonthBtn");
  // पुराने Blogger HTML में बटन न हो तो नेविगेशन के नीचे स्वयं जोड़ें।
  if(!currentMonthBtn){
    var monthNav=document.getElementById("nextBtn");
    if(monthNav&&monthNav.parentElement){
      var currentMonthRow=document.createElement("div");
      currentMonthRow.className="current-month-row";
      currentMonthBtn=document.createElement("button");
      currentMonthBtn.type="button";
      currentMonthBtn.id="currentMonthBtn";
      currentMonthBtn.textContent="वर्तमान महीना";
      currentMonthRow.appendChild(currentMonthBtn);
      monthNav.parentElement.insertAdjacentElement("afterend",currentMonthRow);
    }
  }
  var eventsEl=document.getElementById("events");
  var festivalCalendarLinks=createFestivalCalendarLinks(eventsEl);
  var updateCalendarExport=festivalCalendarLinks.update;
  // मासिक सूची के नीचे उपयोगी नियम और गणना-सीमाएँ दिखाएँ; Blogger HTML में
  // अलग से यह खंड न होने पर भी विजेट इसे सुरक्षित DOM APIs से बना देता है।
  function ensureUsageGuide(){
    if(!eventsEl||document.getElementById("ohd-monthly-usage-guide"))return;
    var section=document.createElement("section");
    section.id="ohd-monthly-usage-guide";section.className="note";
    var heading=document.createElement("h2");
    heading.textContent="इस मासिक व्रत-पर्व सूची का सही उपयोग कैसे करें?";
    heading.style.cssText="font-size:17px;margin:0 0 7px;color:var(--ink)";
    section.appendChild(heading);
    var list=document.createElement("ul");list.style.cssText="margin:0;padding-left:20px";
    [
      ["पहले अपना नगर चुनें: ","सूर्योदय, सूर्यास्त, चंद्रोदय और पूजा-मुहूर्त स्थान के अनुसार बदल सकते हैं।"],
      ["पर्व-तिथि: ","2026–2030 की प्रकाशित पर्व-तिथियाँ स्थिर हैं। 2031–2050 में उपलब्ध पर्वों की तिथियाँ चुने हुए भारतीय शहर के अनुसार गणना की जाती हैं।"],
      ["मुहूर्त की गणना: ","प्रत्येक उपलब्ध मुहूर्त चुने गए नगर के खगोलीय समय और संबंधित तिथि-व्याप्ति से निकाला जाता है।"],
      ["विधि और पंचांग: ","पर्व के उपलब्ध लेख और “इस दिन का पंचांग देखें” लिंक से विस्तृत जानकारी खोलें।"]
    ].forEach(function(pair){
      var li=document.createElement("li"),strong=document.createElement("strong");
      strong.textContent=pair[0];li.appendChild(strong);li.appendChild(document.createTextNode(pair[1]));list.appendChild(li);
    });
    section.appendChild(list);
    var note=document.createElement("p");
    note.style.margin="9px 0 0";
    note.textContent="सूर्योदय, सूर्यास्त, चंद्रोदय और मुहूर्त चुने गए नगर के निर्देशांकों के अनुसार गणना किए जाते हैं।";
    section.appendChild(note);
    var links=document.createElement("div");links.className="links";links.style.marginTop="9px";
    [
      ["https://ourhindudharm.blogspot.com/p/panchang-today.html","विस्तृत दैनिक पंचांग खोलें"],
      ["https://ourhindudharm.blogspot.com/","OurHinduDharm के धार्मिक लेख"]
    ].forEach(function(pair){
      var link=makeLink(pair[0],pair[1]);if(link)links.appendChild(link);
    });
    section.appendChild(links);
    eventsEl.insertAdjacentElement("afterend",section);
  }
  ensureUsageGuide();
  var listTitle=document.getElementById("listTitle");
  var countEl=document.getElementById("count");
// Lightweight local control: no imports, network requests, or observers.
function installQueryClear(input, label) {
  if (!input) return () => {};
  const doc=input.ownerDocument;
  if (!doc.getElementById("ohd-query-clear-style")) {
    const style=doc.createElement("style");
    style.id="ohd-query-clear-style";
    style.textContent=".ohd-query-wrap{position:relative;display:block;flex:1 1 auto;min-width:0;width:100%}.ohd-query-wrap>input{box-sizing:border-box;width:100%;min-width:0;padding-inline-end:46px!important}.ohd-query-wrap>input::-webkit-search-cancel-button{appearance:none}.ohd-query-wrap>button.ohd-query-clear{position:absolute;inset-inline-end:3px;top:50%;transform:translateY(-50%);z-index:1;box-sizing:border-box;width:40px!important;min-width:40px!important;max-width:40px!important;height:40px!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:8px;background:#f4ede3!important;color:#72583e!important;font:400 24px/1 system-ui,sans-serif!important;display:grid!important;place-items:center;cursor:pointer}.ohd-query-wrap>button.ohd-query-clear[hidden]{display:none!important}.ohd-query-clear:focus-visible{outline:2px solid #a76522;outline-offset:1px}";
    doc.head.appendChild(style);
  }
  const parent=input.parentElement;
  if (parent.classList.contains("ohd-query-wrap")) {
    const existing=parent.querySelector(".ohd-query-clear");
    return () => { existing.hidden=!input.value; };
  }
  const wrap=doc.createElement("span");
  wrap.className="ohd-query-wrap";
  parent.insertBefore(wrap,input);
  wrap.appendChild(input);
  const button=doc.createElement("button");
  button.type="button";
  button.className="ohd-query-clear";
  button.textContent="\u00d7";
  button.setAttribute("aria-label",label);
  button.title=label;
  wrap.appendChild(button);
  input.dataset.ohdClearReady="1";
  const sync=()=>{button.hidden=!input.value;};
  input.addEventListener("input",sync);
  button.addEventListener("click",()=>{
    input.value="";
    input.dispatchEvent(new Event("input",{bubbles:true}));
    sync();
    input.focus();
  });
  sync();
  return sync;
}

  var searchInput=document.getElementById("searchInput");
  var syncFestivalQueryClear=installQueryClear(searchInput,"पर्व खोज मिटाएँ");
  var locationInput=document.getElementById("locationInput");
  var locationSearchBtn=document.getElementById("locationSearchBtn");
  var locationStatus=document.getElementById("locationStatus");
  var locationClearBtn=locationInput.parentElement.querySelector(".location-clear");
  if(!locationClearBtn){
    locationClearBtn=document.createElement("button");
    locationClearBtn.type="button";locationClearBtn.className="location-clear";
    locationClearBtn.addEventListener("click",function(){
      locationInput.value="";locationInput.dispatchEvent(new Event("input",{bubbles:true}));locationInput.focus();
    });
    locationInput.parentElement.appendChild(locationClearBtn);
  }
  // Blogger may entity-encode a literal multiplication sign in inline scripts.
  // Normalize even an existing button; keep its existing clear handler intact.
  locationClearBtn.textContent="\u00d7";
  locationClearBtn.setAttribute("aria-label","स्थान खोज मिटाएँ");
  function syncLocationClear(){
    var show=Boolean(locationInput.value);
    locationClearBtn.hidden=!show;
    locationClearBtn.style.display=show?"grid":"none";
  }
  var locationSuggestions=document.getElementById("locationSuggestions");
  if(!locationSuggestions && locationStatus){
    locationSuggestions=document.createElement("div");
    locationSuggestions.id="locationSuggestions";
    locationStatus.insertAdjacentElement("afterend",locationSuggestions);
  }
  var requestToken=0;
  var activeMonthRequest=null;
  // सीमित cache: महीने बदलते समय मोबाइल में अनावश्यक Panchang objects जमा न हों।
  var panchangCache=new Map();
  var observerCache=new Map();
  var MAX_PANCHANG_CACHE_ENTRIES=90;
  // Keep precise coordinates only in page memory; do not persist geolocation in browser storage.
  var selectedLocationInSession=null;
  var defaultLocationElevation=1650;
  // मुहूर्त मॉड्यूल वैकल्पिक रूप से लोड हो; इसके विफल होने पर खोज/फ़िल्टर बंद न हों।
  var muhurtaModulePromise;
  function loadFestivalMuhurtaModule(){
    // Defer network and module evaluation until a card actually needs a rule.
    if(!muhurtaModulePromise){
      muhurtaModulePromise=import("https://ourhindudharm.github.io/Panchang/festival-muhurta.js").catch(function(error){
        console.warn("Festival muhurta module unavailable:",error);return null;
      });
    }
    return muhurtaModulePromise;
  }
  function getLocalLocation(){
    if(selectedLocationInSession){
      return {name:selectedLocationInSession.name||selectedLocationInSession.city||"चुना हुआ स्थान",
        lat:selectedLocationInSession.lat,lon:selectedLocationInSession.lon,
        elevation:Number.isFinite(Number(selectedLocationInSession.elevation))?Number(selectedLocationInSession.elevation):0,
        elevationStatus:selectedLocationInSession.elevationStatus||"unknown",
        timeZone:selectedLocationInSession.timeZone||"Asia/Kolkata",
        state:selectedLocationInSession.state||"",city:selectedLocationInSession.city||"",
        country:selectedLocationInSession.country||"",countryCode:selectedLocationInSession.countryCode||""};
    }
    return {name:"पिथौरागढ़, उत्तराखंड, भारत",lat:29.5828,lon:80.2182,elevation:defaultLocationElevation,
      elevationStatus:"provided",timeZone:"Asia/Kolkata",state:"उत्तराखंड",city:"पिथौरागढ़",country:"भारत",countryCode:"in"};
  }
  function getLocationTimeZone(){
    var zone=getLocalLocation().timeZone;
    return isValidTimeZone(zone)?zone:"Asia/Kolkata";
  }
  function formatLocationDateTime(value,options){
    var date=value instanceof Date?value:new Date(value);
    if(!Number.isFinite(date.getTime()))return "";
    return new Intl.DateTimeFormat("hi-IN",Object.assign({timeZone:getLocationTimeZone()},options||{})).format(date);
  }
  function syncLocationStatus(){
    var location=getLocalLocation();
    var heightNote=location.elevationStatus==="unknown"?" · ऊँचाई अज्ञात; समुद्र-तल आधार":"";
    locationStatus.textContent="मुहूर्त की गणना का स्थान: "+location.name+" · समय क्षेत्र: "+location.timeZone+heightNote;
  }
  function syncLocationUI(){
    syncLocationStatus();
    var location=getLocalLocation();
    if(!locationInput.value) locationInput.value=location.city||location.name||"";
    syncLocationClear();
  }
  var locationSearchGeneration=0;
  var locationSearchController=null;
  var locationSelectionGeneration=0;
  // Keep the default fast path independent of the optional city catalogue.
  var publicCityPreferenceKey="ohdPanchangCityId";
  async function withPublicCityPreference(get){
    var timeout;
    try{
      return await Promise.race([
        import("./panchang-public-city-preference.mjs").then(get),
        new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),4500);})
      ]);
    }catch(_){return null;}
    finally{clearTimeout(timeout);}
  }
  function parseSearchCoordinate(raw,limit){
    if(typeof raw!=="number"&&(typeof raw!=="string"||!raw.trim()))return NaN;
    var value=Number(raw);
    return Number.isFinite(value)&&Math.abs(value)<=limit?value:NaN;
  }
  function chooseMonthlyCity(location,id){
    ++locationSearchGeneration;
    if(id){
      try{window.localStorage.setItem(publicCityPreferenceKey,id);}catch(_){}
    }
    selectedLocationInSession=location;
    panchangCache.clear();
    observerCache.clear();
    locationEclipseCache.clear();
    locationInput.value=location.city||location.name;
    locationSuggestions.replaceChildren();
    syncLocationUI();
    loadMonth();
  }
  function publicCityOption(choice,searchGeneration){
    var button=document.createElement("button");
    button.type="button";
    button.setAttribute("role","option");
    button.textContent=choice.location.name;
    button.addEventListener("click",function(){
      if(searchGeneration!==locationSearchGeneration)return;
      ++locationSelectionGeneration;
      chooseMonthlyCity(choice.location,choice.id);
    });
    return button;
  }
  async function searchLocation(){
    var searchGeneration=++locationSearchGeneration;
    if(locationSearchController){locationSearchController.abort();locationSearchController=null;}
    ++locationSelectionGeneration;
    var query=locationInput.value.trim();
    if(query.length<2){
      locationStatus.textContent="कृपया शहर या स्थान का नाम लिखें।";
      locationSearchBtn.disabled=false;
      locationSearchBtn.textContent="खोजें";
      locationSuggestions.replaceChildren();
      return;
    }
    var controller=new AbortController();
    locationSearchController=controller;
    var searchTimeout=setTimeout(function(){controller.abort();},12000);
    locationSearchBtn.disabled=true;
    locationSearchBtn.textContent="खोज रहे हैं…";
    locationStatus.textContent="स्थान खोजा जा रहा है…";
    locationSuggestions.replaceChildren();
    try{
      if(isPartialPublishedYear(Number(yearSelect.value))){
        var indexed=await withPublicCityPreference(module=>module.searchPublicFestivalCities(query));
        if(searchGeneration!==locationSearchGeneration)return;
        if(controller.signal.aborted)throw new Error("Location search timed out");
        if(indexed?.length){
          indexed.forEach(choice=>locationSuggestions.appendChild(publicCityOption(choice,searchGeneration)));
          locationStatus.textContent="नीचे दिए शहरों में से अपना शहर चुनें।";
          return;
        }
      }
      var url="https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=hi&q="+encodeURIComponent(query);
      var response=await fetch(url,{headers:{"Accept":"application/json"},signal:controller.signal});
      if(!response.ok) throw new Error("HTTP_"+response.status);
      var places=await response.json();
      if(searchGeneration!==locationSearchGeneration)return;
      if(controller.signal.aborted)throw new Error("Location search timed out");
      if(!Array.isArray(places))throw new Error("Invalid location search response");
      var seenPlaces=new Set();
      places.forEach(function(place){
        if(!place||typeof place!=="object"||Array.isArray(place))return;
        var label=String(place.display_name||place.name||"").trim();
        if(!label)return;
        var lat=parseSearchCoordinate(place.lat,90),lon=parseSearchCoordinate(place.lon,180);
        var key=JSON.stringify([label.normalize("NFC"),lat,lon]);
        if(seenPlaces.has(key))return;
        seenPlaces.add(key);
        var button=document.createElement("button");
        button.type="button";
        button.setAttribute("role","option");
        button.textContent=label;
        button.addEventListener("click",async function(){
          if(searchGeneration!==locationSearchGeneration)return;
          // Even a rejected choice supersedes an earlier pending city lookup.
          var selection=++locationSelectionGeneration,publicId=null;
          var address=place.address||{};
          var selected={
            name:label,
            lat:lat,lon:lon,elevation:0,elevationStatus:"unknown",
            state:address.state||address.state_district||address.region||"",
            city:address.city||address.town||address.village||address.municipality||place.name||query,
            country:address.country||"",
            countryCode:String(address.country_code||"").toLowerCase()
          };
          if(!Number.isFinite(selected.lat)||!Number.isFinite(selected.lon)){
            locationStatus.textContent="इस परिणाम के निर्देशांक उपलब्ध नहीं हैं। दूसरा परिणाम चुनें।";
            return;
          }
          try{
            selected.timeZone=tzLookup(selected.lat,selected.lon);
            if(!isValidTimeZone(selected.timeZone))throw new Error("Invalid IANA timezone");
          }catch(error){
            console.warn("Location timezone lookup failed:",error);
            locationStatus.textContent="इस स्थान का समय क्षेत्र निर्धारित नहीं हो सका। दूसरा परिणाम चुनें।";
            return;
          }
          if(selected.countryCode==="in"){
            var publicCity=await withPublicCityPreference(module=>module.resolveShareablePublicCity(selected));
            if(selection!==locationSelectionGeneration||searchGeneration!==locationSearchGeneration)return;
            if(publicCity&&publicCity.location){
              selected=publicCity.location;
              publicId=publicCity.id;
            }
          }
          if(isPartialPublishedYear(Number(yearSelect.value))){
            if(selected.timeZone!=="Asia/Kolkata"){
              locationStatus.textContent="2031–2050 के लिए अभी भारतीय समय-क्षेत्र का शहर चुनें।";
              return;
            }
            if(selected.elevationStatus==="unknown"){
              locationStatus.textContent="इस जगह की ऊँचाई उपलब्ध नहीं है। नज़दीकी शहर का नाम खोजकर चुनें।";
              return;
            }
          }
          chooseMonthlyCity(selected,publicId);
        });
        locationSuggestions.appendChild(button);
      });
      locationStatus.textContent=seenPlaces.size?"नीचे दिए परिणामों में से अपना स्थान चुनें।":"स्थान नहीं मिला। नाम थोड़ा बदलकर खोजें।";
    }catch(error){
      if(searchGeneration!==locationSearchGeneration)return;
      console.warn("Location search failed:",error);
      locationStatus.textContent="स्थान खोजने में समस्या हुई। कृपया थोड़ी देर बाद पुनः प्रयास करें।";
    }finally{
      clearTimeout(searchTimeout);
      if(locationSearchController===controller)locationSearchController=null;
      if(searchGeneration===locationSearchGeneration){
        locationSearchBtn.disabled=false;
        locationSearchBtn.textContent="खोजें";
      }
    }
  }
  async function getDatePanchang(dateIso){
    var location=getLocalLocation();
    var nextIso=addIsoCalendarDays(dateIso,1);
    var [today,tomorrow]=await Promise.all([getDayPanchang(dateIso,location),getDayPanchang(nextIso,location)]);
    return Object.assign({},today,{next:tomorrow.p});
  }
  function getDayPanchang(dateIso,location){
    var cacheKey=[dateIso,location.lat,location.lon,location.elevation,location.timeZone].join("|");
    if(panchangCache.has(cacheKey)) return panchangCache.get(cacheKey);
    var promise=Promise.resolve().then(async function(){
      // Blogger के mini-panchang ने लाइब्रेरी पहले से उपलब्ध करा दी हो,
      // तो उसी API का उपयोग करें; अन्यथा उसी मॉड्यूल को fallback के रूप में import करें।
      var ready=window.__ohdPanchangam;
      var panchangLib=(ready&&typeof ready.getPanchangam==="function"&&typeof ready.Observer==="function"&&typeof ready.getKundli==="function")
        ? ready
        : await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0");
      if(typeof panchangLib.Observer!=="function"||typeof panchangLib.getPanchangam!=="function"){
        throw new Error("Panchang library API unavailable");
      }
      var observerKey=[location.lat,location.lon,location.elevation].join("|");
      var observer=observerCache.get(observerKey);
      if(!observer){
        observer=new panchangLib.Observer(location.lat,location.lon,location.elevation);
        observerCache.set(observerKey,observer);
      }
      var timeZone=location.timeZone||"Asia/Kolkata";
      var date=zonedDateTimeToUtc(dateIso,12,0,timeZone);
      var offsetFor=function(instant){return getTimeZoneOffsetForLocalDay(instant,timeZone);};
      var p=panchangLib.getPanchangam(date,observer,{timezoneOffset:offsetFor(date),calendarType:"purnimanta"});
      return {p:p,location:location,date:date,panchangLib:panchangLib,observer:observer,at:function(instant){return panchangLib.getPanchangam(instant,observer,{timezoneOffset:offsetFor(instant),calendarType:"purnimanta"});}};
    }).catch(function(error){
      // अस्थायी CDN/API विफलता को cache में स्थायी न रखें; अगली कोशिश दोबारा लोड कर सके।
      if(panchangCache.get(cacheKey)===promise)panchangCache.delete(cacheKey);
      throw error;
    });
    panchangCache.set(cacheKey,promise);
    while(panchangCache.size>MAX_PANCHANG_CACHE_ENTRIES){
      var oldestKey=panchangCache.keys().next().value;
      if(oldestKey===undefined)break;
      panchangCache.delete(oldestKey);
    }
    return promise;
  }


  // जिन पर्वों का निर्णय कोष्ठक में दी गई तिथि-व्याप्ति पर आधारित है,
  // उनके लिए उसी चुने हुए स्थान के पंचांग से वास्तविक समय दिखाएँ।
  async function appendTithiVyapti(item,dateIso,content,token){
    try{
      var module=await import("https://ourhindudharm.github.io/Panchang/tithi-vyapti.js");
      var descriptor=module.parseTithiVyapti(item);
      if(!descriptor)return;
      function shiftIso(value,delta){
        var date=new Date(value+"T12:00:00.000Z");
        date.setUTCDate(date.getUTCDate()+delta);
        return date.toISOString().slice(0,10);
      }
      var dates=[shiftIso(dateIso,-1),dateIso,shiftIso(dateIso,1)];
      var values=await Promise.all(dates.map(getDatePanchang));
      if((token!==undefined&&token!==requestToken)||!content.isConnected)return;
      var days=[];
      values.forEach(function(value){
        if(value&&value.p)days.push(value.p);
        if(value&&value.next)days.push(value.next);
      });
      var base=module.findTithiInterval(days,descriptor.base,dateIso,getLocationTimeZone());
      var vyapti=module.findTithiInterval(days,descriptor.vyapti,dateIso,getLocationTimeZone());
      if(!base&&!vyapti)return;
      var box=document.createElement("div");box.className="tithi-vyapti-box";
      if(base){
        var baseRow=document.createElement("div");baseRow.className="tithi-vyapti-row";
        var baseLabel=document.createElement("strong");baseLabel.className="tithi-vyapti-label";
        baseLabel.textContent=descriptor.base.name+" तिथि समाप्ति";
        var baseTime=document.createElement("span");baseTime.className="tithi-vyapti-time";
        baseTime.textContent=module.formatTithiPoint(base.end,dateIso,getLocationTimeZone())+" तक";
        baseRow.appendChild(baseLabel);baseRow.appendChild(baseTime);box.appendChild(baseRow);
      }
      if(vyapti){
        var vyaptiRow=document.createElement("div");vyaptiRow.className="tithi-vyapti-row";
        var vyaptiLabel=document.createElement("strong");vyaptiLabel.className="tithi-vyapti-label";
        vyaptiLabel.textContent=descriptor.vyapti.name+" व्याप्ति";
        var vyaptiTime=document.createElement("span");vyaptiTime.className="tithi-vyapti-time";
        vyaptiTime.textContent=module.formatTithiPoint(vyapti.start,dateIso,getLocationTimeZone())+" से "+module.formatTithiPoint(vyapti.end,dateIso,getLocationTimeZone())+" तक";
        vyaptiRow.appendChild(vyaptiLabel);vyaptiRow.appendChild(vyaptiTime);box.appendChild(vyaptiRow);
      }
      content.appendChild(box);
    }catch(error){
      console.warn("Tithi vyapti interval unavailable:",error);
    }
  }

  // ग्रहण-पंचांग के उसी सत्यापित discovery/visibility module का उपयोग करें।
  // केवल चुने हुए स्थान पर वास्तव में दृश्य ग्रहण ही मासिक सूची में जोड़ा जाएगा।
  var locationEclipseCalculationFailed=false;
  var eclipseToolsPromise;
  function loadEclipseTools(){
    if(!eclipseToolsPromise){
      eclipseToolsPromise=import("https://ourhindudharm.github.io/Panchang/eclipse-panchang.js").then(function(){
        return window.__OHDEclipsePanchangTools||null;
      }).catch(function(error){
        eclipseToolsPromise=undefined;
        console.warn("Eclipse visibility module unavailable:",error);return null;
      });
    }
    return eclipseToolsPromise;
  }
  var locationEclipseCache=new Map();
  function istDateKey(value,timeZone){
    var date=value instanceof Date?value:new Date(value);
    if(!Number.isFinite(date.getTime()))return "";
    var parts=new Intl.DateTimeFormat("en-CA",{timeZone:timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
    var get=function(type){return (parts.find(function(part){return part.type===type;})||{}).value||"";};
    return get("year")+"-"+get("month")+"-"+get("day");
  }
  function formatGrahanDateTime(value,timeZone){
    var date=value instanceof Date?value:new Date(value);
    if(!Number.isFinite(date.getTime()))return "";
    return new Intl.DateTimeFormat("hi-IN",{timeZone:timeZone,day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:true}).format(date);
  }
  function getGrahanTitle(grahan){
    var type=String(grahan&&grahan.type||"").toLowerCase();
    var body=type.indexOf("surya")>=0||type.indexOf("solar")>=0?"सूर्य":"चंद्र";
    var subtype=String(grahan&&grahan.subtype||"").toLowerCase();
    var kinds={total:"पूर्ण",partial:"आंशिक",annular:"वलयाकार",hybrid:"संकर",penumbral:"उपच्छाया"};
    var kind=kinds[subtype]||"";
    return (kind?kind+" ":"")+body+" ग्रहण";
  }
  async function buildLocationEclipseEvents(year,month,token){
    var location=getLocalLocation();
    var cacheKey=[year,month,location.lat,location.lon,location.elevation,location.timeZone].join("|");
    if(locationEclipseCache.has(cacheKey)){
      return locationEclipseCache.get(cacheKey);
    }
    var task=(async function(){
      var tools=await (eclipseToolsPromise||loadEclipseTools());
      if(!tools||typeof tools.discoverEclipses!=="function"||
         typeof tools.getLocalVisibility!=="function"||
         typeof tools.isEclipseRitualApplicable!=="function"||
         typeof tools.getEclipseDayPanchangs!=="function"){
        throw new Error("Eclipse visibility module unavailable");
      }
      // getDatePanchang supplies the same pinned Panchang API and observer
      // already used by the monthly muhurta calculations.
      var values=await getDayPanchang(String(year)+"-"+String(month).padStart(2,"0")+"-01",location);
      var eclipses=await tools.discoverEclipses(year,values.location,values.panchangLib,month);
      var events=[];
      (Array.isArray(eclipses)?eclipses:[]).forEach(function(item){
        var grahan=item&&item.grahan;
        if(!grahan)return;
        var firstContact=grahan.contact&&grahan.contact.firstContact;
        var eclipseDate=firstContact||item.date;
        var dateKey=istDateKey(eclipseDate,location.timeZone);
        if(!dateKey||Number(dateKey.slice(0,4))!==year||Number(dateKey.slice(5,7))!==month)return;
        var visibilityDate=zonedDateTimeToUtc(dateKey,12,0,location.timeZone);
        var dayPanchangs=tools.getEclipseDayPanchangs(visibilityDate,values.observer,values.panchangLib,values.location.timeZone);
        var visibility=tools.getLocalVisibility(grahan,dayPanchangs);
        if(!tools.isEclipseRitualApplicable(grahan,visibility))return;
        var description="स्थान: "+String(values.location.name||values.location.city||"चयनित स्थान")+" में यह ग्रहण दृश्य है।";
        var sutak=grahan.sutakKaal;
        if(sutak&&sutak.start&&sutak.end){
          description+=" सूतक काल: "+formatGrahanDateTime(sutak.start,location.timeZone)+" से "+formatGrahanDateTime(sutak.end,location.timeZone)+"।";
        }
        events.push({
          date:dateKey,
          dateLabel:new Intl.DateTimeFormat("hi-IN",{timeZone:location.timeZone,day:"numeric",month:"long"}).format(zonedDateTimeToUtc(dateKey,12,0,location.timeZone)),
          title:getGrahanTitle(grahan),
          category:"ग्रहण",
          description:description,
          articleUrl:"https://ourhindudharm.blogspot.com/p/grahan-panchang.html?m=1",
          articleLabel:"ग्रहण का विस्तृत पंचांग देखें",
          secondaryArticleUrl:"https://ourhindudharm.blogspot.com/2022/10/About-Grahan-mantra-purashcharan.html?m=1",
          secondaryArticleLabel:"ग्रहण-मन्त्र पुरश्चरण",
          isLocationEclipse:true,
          showReviewStatus:false
        });
      });
      return {events:events,failed:false};
    })().catch(function(error){
      // A failed scan is not a verified empty result. Retry on a later visit.
      if(locationEclipseCache.get(cacheKey)===task)locationEclipseCache.delete(cacheKey);
      console.warn("Location-based eclipse discovery failed:",error);
      return {events:[],failed:true};
    });
    locationEclipseCache.set(cacheKey,task);
    while(locationEclipseCache.size>24)locationEclipseCache.delete(locationEclipseCache.keys().next().value);
    return task;
  }

  function getSankrantiRashiIndex(item){
    var title=String(item&&item.title||"").normalize("NFC").toLocaleLowerCase("hi");
    var entries=[["मेष",0],["वृषभ",1],["मिथुन",2],["कर्क",3],["सिंह",4],["कन्या",5],["तुला",6],["वृश्चिक",7],["धनु",8],["मकर",9],["कुम्भ",10],["कुंभ",10],["मीन",11]];
    for(var i=0;i<entries.length;i++)if(title.includes(entries[i][0])&&/संक्रांति|संक्रान्ति|sankranti/.test(title))return entries[i][1];
    return null;
  }
  function getInstantSunRashiIndex(p){
    var sun=p&&p.planetaryPositions&&p.planetaryPositions.sun;
    var raw=sun&&(sun.rashiName??sun.signName??sun.rashi??sun.rashiIndex??sun.sign);
    if(raw&&typeof raw==="object")raw=raw.index??raw.number??raw.value??raw.name??raw.label;
    if(typeof raw==="number"&&Number.isInteger(raw)&&raw>=0&&raw<=11)return raw;
    var name=String(raw??"").normalize("NFC").toLocaleLowerCase("hi");
    var names=[[/mesha|मेष|aries/,0],[/vrishabha|वृषभ|taurus/,1],[/mithuna|मिथुन|gemini/,2],[/karka|कर्क|cancer/,3],[/simha|सिंह|leo/,4],[/kanya|कन्या|virgo/,5],[/tula|तुला|libra/,6],[/vrishchika|वृश्चिक|scorpio/,7],[/dhanu|धनु|sagittarius/,8],[/makara|मकर|capricorn/,9],[/kumbha|कुम्भ|कुंभ|aquarius/,10],[/meena|मीन|pisces/,11]];
    for(var i=0;i<names.length;i++)if(names[i][0].test(name))return names[i][1];
    return null;
  }
  function findSankrantiMoment(values,item,dateIso){
    var target=getSankrantiRashiIndex(item);
    if(target===null||!values||typeof values.at!=="function")return null;
    var dayStart=zonedDateTimeToUtc(dateIso,0,0,getLocationTimeZone()).getTime();
    if(!Number.isFinite(dayStart))return null;
    var start=dayStart-36*60*60*1000,end=dayStart+36*60*60*1000,step=30*60*1000;
    function signAt(ms){try{return getInstantSunRashiIndex(values.at(new Date(ms)));}catch(_){return null;}}
    // A single solar sign ingress can occur in this 72-hour window. Bisect
    // the original half-hour grid, then refine the same interval as before.
    var firstSign=signAt(start),lastSign=signAt(end);
    if(firstSign===null||firstSign===target||lastSign!==target)return null;
    var low=0,high=(end-start)/step;
    while(high-low>1){
      var index=Math.floor((low+high)/2);
      var sign=signAt(start+index*step);
      if(sign===null)return null;
      if(sign===target)high=index;else low=index;
    }
    var left=start+low*step,right=start+high*step;
    while(right-left>30000){
      var middle=Math.floor((left+right)/2);
      var middleSign=signAt(middle);
      if(middleSign===null)return null;
      if(middleSign===target)right=middle;else left=middle;
    }
    return new Date(right);
  }
  function getLagnaIndex(p){
    var value=p&&(p.udayaLagna??p.lagna??p.ascendant);
    if(value&&typeof value==="object"){
      var raw=value.index??value.number??value.value??value.rashiIndex??value.rashiName??value.rashi??value.signName??value.name??value.label;
      if(raw&&typeof raw==="object")raw=raw.index??raw.number??raw.value??raw.name??raw.label;
      if(raw!==undefined)value=raw;
    }
    if(typeof value==="number"&&Number.isFinite(value)){
      return Number.isInteger(value)&&value>=0&&value<=11?value:null;
    }
    var name=String(value??"").normalize("NFC").toLocaleLowerCase("hi");
    var names=[
      [/mesh|मेष|aries/,0],[/vrishabha|वृषभ|taurus/,1],
      [/mithun|मिथुन|gemini/,2],[/karka|कर्क|cancer/,3],
      [/simha|सिंह|leo/,4],[/kanya|कन्या|virgo/,5],
      [/tula|तुला|libra/,6],[/vrishchik|वृश्चिक|scorpio/,7],
      [/dhanu|धनु|sagittarius/,8],[/makar|मकर|capricorn/,9],
      [/kumbh|कुम्भ|कुंभ|aquarius/,10],[/meen|मीन|pisces/,11]
    ];
    for(var i=0;i<names.length;i++)if(names[i][0].test(name))return names[i][1];
    var numeric=Number(value);
    return Number.isInteger(numeric)&&numeric>=0&&numeric<=11?numeric:null;
  }
  function getStiraLagnaWindows(lib,observer,startValue,endValue,timeZone){
    var start=new Date(startValue),end=new Date(endValue);
    if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start||
       !lib||typeof lib.getPanchangam!=="function")return [];
    var fixedNames={1:"Vrishabha",4:"Simha",7:"Vrishchika",10:"Kumbha"};
    function signAt(ms){
      var instant=new Date(ms);
      try{
        // Use the same instantaneous ascendant as getKundli in the pinned engine.
        if(typeof lib.getUdayaLagna==="function"&&typeof lib.getAyanamsa==="function"){
          var longitude=lib.getUdayaLagna(instant,observer,lib.getAyanamsa(instant));
          if(Number.isFinite(longitude)&&longitude>=0&&longitude<360)return Math.floor(longitude/30);
        }
        var panchang=lib.getPanchangam(instant,observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(instant,timeZone||getLocationTimeZone())});
        var index=getLagnaIndex(panchang);
        if(index!==null)return index;
        // कुछ package builds में getPanchangam के परिणाम पर Udaya Lagna
        // उपलब्ध नहीं होता; Kundli API का Ascendant उसी क्षण का लग्न देता है।
        if(typeof lib.getKundli==="function"){
          var kundli=lib.getKundli(instant,observer);
          return getLagnaIndex({ascendant:kundli&&kundli.ascendant});
        }
      }catch(_){}
      return null;
    }
    function isFixed(sign){return Object.prototype.hasOwnProperty.call(fixedNames,sign);}
    var step=5*60*1000,points=[];
    for(var t=start.getTime();t<end.getTime();t+=step)points.push(t);
    points.push(end.getTime());
    var signs=points.map(signAt),segments=[],segmentStart=null,segmentSign=null;
    function boundary(left,right,target){
      var leftMatches=signAt(left)===target;
      while(right-left>30000){
        var mid=Math.floor((left+right)/2);
        if((signAt(mid)===target)===leftMatches)left=mid;else right=mid;
      }
      return right;
    }
    for(var i=0;i<points.length;i++){
      var sign=signs[i];
      if(i===0){
        if(isFixed(sign)){segmentStart=points[i];segmentSign=sign;}
        continue;
      }
      var prev=signs[i-1],prevTime=points[i-1],time=points[i];
      if(prev===sign)continue;
      if(isFixed(prev)&&segmentStart!==null){
        var segEnd=boundary(prevTime,time,prev);
        segments.push({name:fixedNames[prev],start:new Date(segmentStart),end:new Date(segEnd)});
        segmentStart=null;segmentSign=null;
      }
      if(isFixed(sign)){
        segmentStart=boundary(prevTime,time,sign);
        segmentSign=sign;
      }
    }
    if(segmentStart!==null&&isFixed(segmentSign)){
      segments.push({name:fixedNames[segmentSign],start:new Date(segmentStart),end:end});
    }
    return segments;
  }

  // One fixed-venue card per year; use existing day cache and lazy loading.
  async function appendRadhaKundSnan(dateIso,content,token){
    try{
      const module=await import(new URL("./radha-kund-snan.mjs",import.meta.url).href);
      if(token!==requestToken||!content.isConnected)return;
      const dates=[-2,-1,0,1,2].map(n=>addIsoCalendarDays(dateIso,n));
      const values=await Promise.all(dates.map(d=>getDayPanchang(d,module.RADHA_KUND_LOCATION)));
      if(token!==requestToken||!content.isConnected)return;
      const review=module.reviewRadhaKundDays(values.map((v,i)=>({...v.p,date:dates[i]})));
      // Preserve approved catalogue dates. Never show a conflicting primary
      // night on the wrong card; the annual review records discrepancies.
      if(review.night?.date!==dateIso)return;
      const box=document.createElement("section");box.className="muhurta-box";
      const heading=document.createElement("div");heading.className="muhurta-heading";heading.textContent="राधाकुण्ड स्नान मुहूर्त";box.appendChild(heading);
      function add(label,w,primary){
        if(!w)return;
        const row=document.createElement("div");row.className="muhurta-window";
        if(primary)row.classList.add("primary");
        const name=document.createElement("strong");name.className="muhurta-window-name";name.textContent=label;row.appendChild(name);
        const time=document.createElement("div");time.className="muhurta-window-time";
        time.textContent=w.time?module.radhaKundTimeLabel(w.time):module.radhaKundTimeLabel(w.start)+" – "+module.radhaKundTimeLabel(w.end);
        row.appendChild(time);box.appendChild(row);
      }
      add("मुख्य निशीथ स्नान — ब्रज परम्परा",review.night,true);
      add(review.morning?.method==="sunrise"?"प्रातःकालीन स्नान — धर्मसिन्धु मत (सूर्योदय)":"प्रातःकालीन स्नान — धर्मसिन्धु मत (अरुणोदय)",review.morning,false);
      if(!review.morning&&review.dawns?.length>1){
        review.dawns.forEach(w=>add("धर्मसिन्धु मत — अरुणोदय में अष्टमी की व्याप्ति",w,false));
      }
      const loc=document.createElement("div");loc.className="muhurta-location";loc.textContent="स्थान: "+module.RADHA_KUND_LOCATION.name;box.appendChild(loc);content.appendChild(box);
    }catch(error){console.warn("Radha Kund local muhurta unavailable",error);}
  }

  function isAshadhaGhataStart(item){
    if(item.navratriFamily==="ashadha-gupta"&&item.navratriTithiIndex===0) return true;
    return /^आषाढ़\s+शुक्ल\s+प्रतिपदा(?:\s|$)/.test(String(item.hinduTithi||"").trim()) &&
      /^आषाढ़\s+गुप्त\s+नवरात्र(?:ि)?\s+प्रार(?:ंभ|म्भ)(?=$|[\s—–-])/.test(String(item.title||"").trim());
  }
  async function appendMuhurta(item,dateIso,content,token){
    if(["राधाकुण्ड स्नान","राधाकुंड स्नान","राधा कुण्ड स्नान","राधा कुंड स्नान"].includes(String(item.title||"").trim())){
      return appendRadhaKundSnan(dateIso,content,token);
    }
    // जहाँ शास्त्रीय समय-सीमा उपलब्ध है, वही स्थानीय पंचांग से निकालकर दिखाएँ।
    // इसे नियम-मॉड्यूल वाले पर्वों से स्वतंत्र दिखाएँ।
    if(item.muhurtaStart&&item.muhurtaEnd){
      var nakshatraStart=new Date(item.muhurtaStart),nakshatraEnd=new Date(item.muhurtaEnd);
      if(Number.isFinite(nakshatraStart.getTime())&&Number.isFinite(nakshatraEnd.getTime())&&nakshatraEnd>nakshatraStart){
        var localZone=getLocationTimeZone();
        var timeFormatter=new Intl.DateTimeFormat("hi-IN",{timeZone:localZone,hour:"2-digit",minute:"2-digit",hour12:true});
        var dateFormatter=new Intl.DateTimeFormat("hi-IN",{timeZone:localZone,day:"numeric",month:"short"});
        var startLabel=timeFormatter.format(nakshatraStart),endLabel=timeFormatter.format(nakshatraEnd);
        var sameLocalDate=dateFormatter.format(nakshatraStart)===dateFormatter.format(nakshatraEnd);
        var cardDay=zonedDateTimeToUtc(dateIso,12,0,localZone);
        var rangeLabel=sameLocalDate
          ?(Number.isFinite(cardDay.getTime())&&dateFormatter.format(cardDay)!==dateFormatter.format(nakshatraStart)
            ?dateFormatter.format(nakshatraStart)+" · ":"")+startLabel+"–"+endLabel
          :dateFormatter.format(nakshatraStart)+" "+startLabel+" – "+dateFormatter.format(nakshatraEnd)+" "+endLabel;
        var timeBox=document.createElement("div");timeBox.className="desc";
        timeBox.style.cssText="margin-top:6px;font-size:12px;line-height:1.45";
        var timeTitle=document.createElement("strong");timeTitle.textContent=item.muhurtaLabel||"मुहूर्त";
        timeBox.appendChild(timeTitle);
        var timeText=document.createElement("div");
        timeText.textContent=rangeLabel+" (स्थानीय समय)";
        timeBox.appendChild(timeText);content.appendChild(timeBox);
      }
    }
    var ruleIds=Array.isArray(item.muhurtaRules)?item.muhurtaRules.slice():(item.muhurtaRule?[item.muhurtaRule]:[]);
    // मासिक शिवरात्रि में निशीथ के साथ चारों रात्रि-प्रहर भी दिखाएँ।
    if(/मासिक\s*शिवरात्रि/i.test(String(item.title||""))&&!/महाशिवरात्रि|महा\s*शिवरात्रि/i.test(String(item.title||""))){
      if(ruleIds.indexOf("masik-shivaratri-nishita")===-1) ruleIds.push("masik-shivaratri-nishita");
      if(ruleIds.indexOf("masik-shivaratri-four-prahar")===-1) ruleIds.push("masik-shivaratri-four-prahar");
    }
    var eventTitle=String(item.title||"");
    if(isAshadhaGhataStart(item)){
      ruleIds=ruleIds.filter(function(rule){return rule!=="ghata-sthapana"&&rule!=="ashadha-ghata-pratipada";});
      ruleIds.push("ashadha-ghata-pratipada");
    }
    // कालाष्टमी का प्रदोष-पूजन जन्माष्टमी के निशीथ मुहूर्त से अलग है।
    // सार्वजनिक प्रक्षेपण में दोनों अनुष्ठानों के अलग कार्ड होते हैं।
    if(/कालाष्टमी|कालभैरव/i.test(eventTitle)&&ruleIds.indexOf("kalashtami-pradosh")===-1){
      ruleIds.push("kalashtami-pradosh");
    }
    if(!ruleIds.length&&(/संक्रांति|संक्रान्ति|sankranti/i.test(eventTitle)||String(item.category||"")==="संक्रांति")) ruleIds=["sankranti-punya-kala"];
    if(!ruleIds.length&&/संकष्टी चतुर्थी|सकट चौथ|संकट चौथ/i.test(eventTitle)) ruleIds=["sankashti-chaturthi-moonrise"];
    if(!ruleIds.length&&/वसंत पंचमी|श्रीपंचमी/i.test(eventTitle)) ruleIds=["vasant-panchami-saraswati"];
    if(!ruleIds.length&&/रथ\s*सप्तमी/i.test(eventTitle)) ruleIds=["ratha-saptami-arunodaya"];
    if(!ruleIds.length&&/राम नवमी/i.test(eventTitle)&&!/वैष्णव|गौण/i.test(eventTitle)) ruleIds=["ram-navami-madhyahna"];
    if(/कृष्ण जन्माष्टमी/i.test(eventTitle)&&!/वैष्णव|इस्कॉन/i.test(eventTitle)&&ruleIds.indexOf("janmashtami-nishita")===-1) ruleIds.push("janmashtami-nishita");
    if(!ruleIds.length&&/रक्षाबंधन|रक्षा बंधन/i.test(eventTitle)) ruleIds=["raksha-bandhan-thread"];
    if(!ruleIds.length&&/महाशिवरात्रि|महा शिवरात्रि/i.test(eventTitle)) ruleIds=["mahashivaratri-four-prahar","mahashivaratri-nishita"];
    if(!ruleIds.length&&/काली\s*चौदस/i.test(String(item.title||""))) ruleIds=["kali-chaudas-nishita"];
    if(!ruleIds.length&&/होलिका[\s-]*दहन/i.test(String(item.title||""))) ruleIds=["holika-dahan-pradosh"];
    if((item.navratriTithiIndex===9||(/नवरात्र/.test(eventTitle)&&/पारण|समापन|कलश.?विसर्जन/.test(eventTitle)))&&
       !/शाकंभरी|शाकम्भरी/.test(eventTitle)&&!ruleIds.includes("navratri-parana"))ruleIds.push("navratri-parana");
    // Ordinary Ashtami titles also qualify for the family-specific Sandhi rule.
    if(!ruleIds.length&&!(/महाष्टमी|महाअष्टमी/.test(eventTitle)||(/नवरात्र/.test(eventTitle)&&/अष्टमी/.test(eventTitle)))) return;
    try{
      // Cards are attached synchronously by render() after this call.
      if(token!==requestToken) return;
      var muhurtaModule=await loadFestivalMuhurtaModule();
      if(!muhurtaModule||token!==requestToken||!content.isConnected) return;
      var isNavratriMahashtami=typeof muhurtaModule.isNavratriMahashtamiEvent==="function"&&muhurtaModule.isNavratriMahashtamiEvent(item);
      // संधिपूजा केवल नवरात्र की अष्टमी के लिए; मासिक दुर्गाष्टमी के लिए नहीं।
      ruleIds=ruleIds.filter(function(ruleId){return ruleId!=="sandhi-puja"||isNavratriMahashtami;});
      if(!ruleIds.length&&isNavratriMahashtami) ruleIds=["sandhi-puja"];
      if(!ruleIds.length) return;
      var usableRules=[];
      ruleIds.forEach(function(ruleId){
        var ruleItem=Object.assign({},item,{muhurtaRule:ruleId});
        var preliminary=muhurtaModule.getFestivalMuhurta(ruleItem,{});
        if(!(preliminary&&preliminary.status==="rule-pending")) usableRules.push(ruleItem);
      });
      if(!usableRules.length) return;
      var values=await getDatePanchang(dateIso);
      if(token!==requestToken||!content.isConnected) return;
      var context=muhurtaModule.getFestivalMuhurtaContext(values.p,values.next,values.date,values.location,function(){
        var followingDate=new Date(values.date);
        followingDate.setUTCDate(followingDate.getUTCDate()+2);
        return values.panchangLib.getPanchangam(followingDate,values.observer,{timezoneOffset:getTimeZoneOffsetForLocalDay(followingDate,values.location.timeZone),calendarType:"purnimanta"});
      },values.location.timeZone);
      if(usableRules.some(function(ruleItem){return ruleItem.muhurtaRule==="ashadha-ghata-pratipada";})){
        context.ashadhaGhataDays=[values.p,values.next];
      }
      if(usableRules.some(function(ruleItem){return ruleItem.muhurtaRule==="sankranti-punya-kala";})){
        context.sankrantiMoment=findSankrantiMoment(values,item,dateIso);
        context.sankrantiRashiIndex=getSankrantiRashiIndex(item);
      }
      if(usableRules.some(function(ruleItem){return ruleItem.muhurtaRule==="narak-chaturdashi-abhyanga"||ruleItem.muhurtaRule==="narak-chaturdashi-kshaya-abhyanga";})){
        // Panchang day intervals are clipped at sunrise; include the previous sunrise-day interval
        // and its sunrise boundary for ordinary overlap and kshaya-tithi decisions.
        var previousDate=new Date(dateIso+"T12:00:00.000Z");
        previousDate.setUTCDate(previousDate.getUTCDate()-1);
        var previousIso=previousDate.toISOString().slice(0,10);
        var previousValues=await getDatePanchang(previousIso);
        if(token!==requestToken||!content.isConnected) return;
        context.tithis=[...(previousValues.p.tithis||[]),...(previousValues.next.tithis||[]),...(context.tithis||[])];
        context.previousSunrise=previousValues.p.sunrise;
        context.previousMoonrise=previousValues.p.moonrise;
      }
      if(usableRules.some(function(ruleItem){return ruleItem.muhurtaRule==="dev-deepawali-pradosh";})){
        var previousDate=new Date(dateIso+"T12:00:00.000Z");
        previousDate.setUTCDate(previousDate.getUTCDate()-1);
        var previousIso=previousDate.toISOString().slice(0,10);
        var previousValues=await getDatePanchang(previousIso);
        if(token!==requestToken||!content.isConnected) return;
        context.previousSunset=previousValues.p.sunset;
        context.previousDate=previousValues.date;
        context.tithis=[
          ...(previousValues.p.tithis||[]),
          ...(previousValues.next.tithis||[]),
          ...(context.tithis||[])
        ];
      }
      // Only exceptional Pradosha cards need the preceding local day.
      // A normal overlap is already available from the cached current day.
      if(usableRules.some(function(ruleItem){
        return ruleItem.muhurtaRule==="pradosh-kala"&&
          muhurtaModule.getFestivalMuhurta(ruleItem,context)?.status==="unavailable";
      })){
        var previousIso=addIsoCalendarDays(dateIso,-1);
        var previousValues=await getDatePanchang(previousIso);
        if(token!==requestToken||!content.isConnected) return;
        context.pradoshaDays=[previousValues.p,values.p,values.next];
      }
      if(usableRules.some(function(ruleItem){return ruleItem.muhurtaRule==="bhai-dooj-tilak";})){
        var previousIso=addIsoCalendarDays(dateIso,-1);
        var previousValues=await getDatePanchang(previousIso);
        if(token!==requestToken||!content.isConnected) return;
        context.bhaiDoojDateDecision=muhurtaModule.getBhaiDoojDateDecision(
          previousValues.p,values.p,values.next,values.location.timeZone
        );
      }
      if(usableRules.some(function(ruleItem){return ruleItem.muhurtaRule==="diwali-lakshmi-puja"||ruleItem.muhurtaRule==="dhanteras-muhurta";})){
        var sunset=new Date(values.p.sunset);
        var nextSunrise=new Date(values.next.sunrise);
        var nightDuration=nextSunrise.getTime()-sunset.getTime();
        var pradoshEnd=new Date(sunset.getTime()+nightDuration/5);
        // लक्ष्मी-पूजन का मुख्य लग्न प्रदोष में चाहिए; पूरे दिन/रात को स्कैन न करें।
        context.sthirLagnaWindows=[
          ...getStiraLagnaWindows(values.panchangLib,values.observer,sunset,pradoshEnd,values.location.timeZone)
        ];
      }
      usableRules.forEach(function(ruleItem){
        var result=muhurtaModule.getFestivalMuhurta(ruleItem,context);
        if(!result || (result.status!=="calculated" && result.status!=="reference")) return;
        var box=document.createElement("section");box.className="muhurta-box";
        var title=document.createElement("div");title.className="muhurta-heading";title.textContent=result.label||"मुहूर्त";box.appendChild(title);
        var detail=document.createElement("div");detail.className="muhurta-detail";
        var paranaDatePrefix=result.dateLabel?result.dateLabel+" · ":"";
        if(result.status==="calculated"&&Array.isArray(result.milestones)&&result.milestones.length){
          result.milestones.forEach(function(milestone){
            var row=document.createElement("div");row.className="muhurta-window";
            var name=document.createElement("strong");name.className="muhurta-window-name";name.textContent=milestone.label||"अनुष्ठान";row.appendChild(name);
            var date=document.createElement("div");date.className="muhurta-window-time";
            date.textContent=new Intl.DateTimeFormat("hi-IN",{timeZone:getLocationTimeZone(),weekday:"short",day:"numeric",month:"short"}).format(milestone.date);
            row.appendChild(date);
            if(milestone.note){var note=document.createElement("div");note.className="muhurta-window-note";note.textContent=milestone.note;row.appendChild(note);}
            detail.appendChild(row);
          });
        }
        if(result.status==="calculated"&&Array.isArray(result.windows)&&result.windows.length){
          result.windows.forEach(function(windowItem){
            var row=document.createElement("div");row.className="muhurta-window";if(/सर्वोत्तम लक्ष्मी पूजन|मुख्य लक्ष्मी-गणेश पूजन|मुख्य धनतेरस पूजन|प्राथमिक पूजा विकल्प|वृषभ.*स्थिर लग्न/.test(windowItem.label||""))row.classList.add("primary");
            // यदि विंडो का नाम ऊपर दिए मुख्य मुहूर्त-शीर्षक जैसा ही है, तो उसे दोबारा न दिखाएँ।
            if(!muhurtaModule.areFestivalMuhurtaLabelsEquivalent(result.label,windowItem.label)){
              var name=document.createElement("strong");name.className="muhurta-window-name";name.textContent=windowItem.label||"पूजन समय";row.appendChild(name);
            }
            var time=document.createElement("div");time.className="muhurta-window-time";
            var startTime=muhurtaModule.formatFestivalMuhurtaTime(windowItem.start,values.location.timeZone);
            var endTime=muhurtaModule.formatFestivalMuhurtaTime(windowItem.end,values.location.timeZone);
            function dateKey(value){
              var parts=new Intl.DateTimeFormat("en-GB",{timeZone:getLocationTimeZone(),year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(value);
              var part=function(type){return (parts.find(function(item){return item.type===type;})||{}).value||"";};
              return part("year")+"-"+part("month")+"-"+part("day");
            }
            var startDateKey=dateKey(windowItem.start),endDateKey=dateKey(windowItem.end);
            if(startDateKey!==dateIso||endDateKey!==dateIso){
              var dateFormatter=new Intl.DateTimeFormat("hi-IN",{timeZone:getLocationTimeZone(),day:"numeric",month:"short"});
              time.textContent=dateFormatter.format(windowItem.start)+" "+startTime+" – "+dateFormatter.format(windowItem.end)+" "+endTime;
            }else{
              time.textContent=startTime+" – "+endTime;
            }
            row.appendChild(time);
            if(windowItem.note){var windowNote=document.createElement("div");windowNote.className="muhurta-window-note";windowNote.textContent=windowItem.note;row.appendChild(windowNote);}
            detail.appendChild(row);
          });
        }else if(result.status==="calculated"&&Array.isArray(result.times)&&result.times.length){
          result.times.forEach(function(timeItem){
            var row=document.createElement("div");row.className="muhurta-window";
            var name=document.createElement("strong");name.className="muhurta-window-name";
            name.textContent=timeItem.label||"पूजन समय";row.appendChild(name);
            var time=document.createElement("div");time.className="muhurta-window-time";
            var timeDate=new Intl.DateTimeFormat("hi-IN",{timeZone:getLocationTimeZone(),day:"numeric",month:"short"}).format(timeItem.time);
            time.textContent=timeDate+" · "+muhurtaModule.formatFestivalMuhurtaTime(timeItem.time,values.location.timeZone);
            row.appendChild(time);
            if(timeItem.note){var timeNote=document.createElement("div");timeNote.className="muhurta-window-note";timeNote.textContent=timeItem.note;row.appendChild(timeNote);}
            detail.appendChild(row);
          });
        }else if(result.status==="reference"&&result.time){
          detail.textContent="संदर्भ समय: "+muhurtaModule.formatFestivalMuhurtaTime(result.time,values.location.timeZone);
        }else if(result.status==="calculated"&&result.time){
          detail.textContent=paranaDatePrefix+muhurtaModule.formatFestivalMuhurtaTime(result.time,values.location.timeZone);
        }else if(result.status==="calculated"&&result.start&&result.end){
          detail.textContent=muhurtaModule.formatFestivalMuhurtaInterval(result,values.location.timeZone);
        }else{
          return;
        }
        box.appendChild(detail);
        if(result.note){var note=document.createElement("div");note.className="muhurta-window-note";note.textContent=result.note;box.appendChild(note);}
        var loc=document.createElement("div");loc.className="muhurta-location";loc.textContent="स्थान: "+values.location.name;box.appendChild(loc);
        content.appendChild(box);
      });
    }catch(error){console.warn("Festival muhurta unavailable:",item.muhurtaRule||item.muhurtaRules,error);}
  }

  // शारदीय नवरात्रि का सरस्वती-रूप: तिथि की स्थिर तारीख़ नहीं,
  // स्थानीय नक्षत्र-स्थिति और कर्म-विशेष के समय से प्रविष्टि बनाएँ।
  var saraswatiNakshatraNames=["मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण"];
  function normalizedPanchangName(value,kind){
    if(value&&typeof value==="object") value=value.name??value.label??value.index??value.number??value.value??"";
    if(typeof value==="number"){
      var names=kind==="nakshatra"?["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशीर्ष","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद","उत्तराभाद्रपद","रेवती"]
        :["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा","प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","अमावस्या"];
      value=names[value]||names[value-1]||"";
    }
    var text=String(value||"").normalize("NFC").toLocaleLowerCase("hi").trim();
    var aliases={
      "moola":"मूल","mula":"मूल","मूला":"मूल",
      "purva ashadha":"पूर्वाषाढ़ा","purvashadha":"पूर्वाषाढ़ा","पूर्वाषाढा":"पूर्वाषाढ़ा",
      "uttara ashadha":"उत्तराषाढ़ा","uttarashadha":"उत्तराषाढ़ा","उत्तराषाढा":"उत्तराषाढ़ा",
      "shravana":"श्रवण","sravana":"श्रवण","श्रवणा":"श्रवण",
      "dashami":"दशमी","dasami":"दशमी"
    };
    return aliases[text]||text;
  }
  function panchangNakshatraAt(panchang){return normalizedPanchangName(panchang&&panchang.nakshatra,"nakshatra");}
  function findNakshatraInterval(panchang,name,dayStart,dayEnd,fullSpan=false){
    var rows=Array.isArray(panchang&&panchang.nakshatras)?panchang.nakshatras:[];
    for(var i=0;i<rows.length;i++){
      var row=rows[i],start=new Date(row&&row.startTime),end=new Date(row&&row.endTime);
      if(row&&normalizedPanchangName(row.index,"nakshatra")===name&&Number.isFinite(start.getTime())&&Number.isFinite(end.getTime())&&end>start&&end>dayStart&&start<dayEnd){
        return fullSpan?{start:start,end:end}:{start:new Date(Math.max(start.getTime(),dayStart.getTime())),end:new Date(Math.min(end.getTime(),dayEnd.getTime()))};
      }
    }
    return null;
  }
  function setSaraswatiTimeWindow(item,start,end,label){
    if(!(start instanceof Date)||!(end instanceof Date)||!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start)return;
    item.muhurtaStart=start.toISOString();
    item.muhurtaEnd=end.toISOString();
    item.muhurtaLabel=label;
  }

  function panchangTithiAt(panchang){return normalizedPanchangName(panchang&&panchang.tithi,"tithi");}
  function addSaraswatiEvent(events,iso,title,description,ritual,nakshatra,locationName,category){
    events.push({date:iso,dateLabel:iso.slice(8,10)+" "+months[Number(iso.slice(5,7))-1],title:title,
      description:description,
      category:category||"नवरात्रि",calculationStatus:"nakshatra-derived",reviewStatus:"needs-review",showReviewStatus:true,
      saraswatiRitual:ritual,saraswatiNakshatra:nakshatra,
      saraswatiLocation:locationName||"चुना हुआ स्थान"});
  }
  async function buildSaraswatiNakshatraEvents(data,year,month,token){
    if(month!==9&&month!==10) return [];
    var events=Array.isArray(data&&data.events)?data.events:[];
    var startEvent=events.find(function(item){return /शारदीय नवरात्र.*प्रारम्भ|शारदीय नवरात्र.*प्रारंभ/.test(String(item.title||""));});
    // नवरात्रि सितंबर में आरम्भ होकर अक्टूबर में हो तो अक्टूबर सूची पिछले महीने का आरम्भ पढ़े।
    if(!startEvent&&data?.previousSharadStart)startEvent=data.previousSharadStart;
    if(!startEvent){
      try{
        var previousMonth=month===1?12:month-1;
        var previousYear=month===1?year-1:year;
        var previousResponse=await fetch("https://ourhindudharm.github.io/Panchang/data/festivals/"+previousYear+"-"+String(previousMonth).padStart(2,"0")+".json",{cache:"no-cache",signal:activeMonthRequest?.signal});
        if(previousResponse.ok){var previousData=await previousResponse.json();startEvent=(previousData.events||[]).find(function(item){return /शारदीय नवरात्र.*प्रारम्भ|शारदीय नवरात्र.*प्रारंभ/.test(String(item.title||""));});}
      }catch(_){/* पिछले महीने का डेटा न मिले तो गतिशील पंचांग से प्रयास करें */}
      if(token!==requestToken)return [];
      if(!startEvent){
        try{
          var priorDynamic=await buildDynamicNavratriEvents(previousYear,previousMonth,token);
          startEvent=(priorDynamic.events||[]).find(function(item){return item.navratriFamily==="sharad"&&/प्रारम्भ|प्रारंभ/.test(String(item.title||""));})||null;
        }catch(_){/* पंचांग न मिले तो स्थिर तारीख़ न गढ़ें */}
      }
    }
    if(!startEvent||!/^\d{4}-\d{2}-\d{2}$/.test(String(startEvent.date||""))) return [];
    var start=new Date(startEvent.date+"T12:00:00.000Z");
    var endIso=/^\d{4}-\d{2}-\d{2}$/.test(String(startEvent.endDate||""))?startEvent.endDate:"";
    var end=endIso?new Date(endIso+"T12:00:00.000Z"):new Date(start.getTime()+9*86400000);
    if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<start) return [];
    // Repeated Navami can put the only Dashami sunrise just beyond this
    // default range. Include that local day, not just its tithi fragments.
    end.setUTCDate(end.getUTCDate()+1);
    var found=[],mulaEvidence=new Map(),mulaLibrary=null;
    var pujaScheduled=false,balidanScheduled=false,visarjanaScheduled=false;
    var localObservanceDays=[],tithiEvidence={8:new Map(),9:new Map()},observanceLocationName="";
    function rememberTithiIntervals(panchang){
      (Array.isArray(panchang&&panchang.tithis)?panchang.tithis:[]).forEach(function(row){
        var index=Number(row&&row.index);
        if(index!==8&&index!==9)return;
        var a=new Date(row&&row.startTime),b=new Date(row&&row.endTime);
        if(!Number.isFinite(a.getTime())||!Number.isFinite(b.getTime())||b<=a)return;
        var key=a.getTime()+"|"+b.getTime();
        tithiEvidence[index].set(key,{start:a,end:b});
      });
    }
    function mergedTithiSpan(index){
      var rows=Array.from(tithiEvidence[index].values()).sort(function(a,b){return a.start-b.start;});
      if(!rows.length)return null;
      var start=rows[0].start.getTime(),end=rows[0].end.getTime();
      for(var i=1;i<rows.length;i++){
        var a=rows[i].start.getTime(),b=rows[i].end.getTime();
        if(a>end+60000)return null;
        if(b>end)end=b;
      }
      return end>start?{start:new Date(start),end:new Date(end)}:null;
    }
    function rememberMula(panchang){
      (Array.isArray(panchang?.nakshatras)?panchang.nakshatras:[]).forEach(function(row){
        if(row?.index!==18||row.startTime==null||row.endTime==null)return;
        var a=new Date(row.startTime),b=new Date(row.endTime);
        if(!Number.isFinite(+a)||!Number.isFinite(+b)||b<=a)return;
        mulaEvidence.set(+a+"|"+(+b),{start:a,end:b});
      });
    }
    function completeMulaSpan(){
      var rows=Array.from(mulaEvidence.values()).sort((a,b)=>a.start-b.start);
      if(!rows.length)return null;
      var a=rows[0].start,b=rows[0].end;
      for(var i=1;i<rows.length;i++){
        if(rows[i].start>b)return null;
        if(rows[i].end>b)b=rows[i].end;
      }
      return b>a?{start:a,end:b}:null;
    }
    for(var cursor=new Date(start);cursor<=end;cursor.setUTCDate(cursor.getUTCDate()+1)){
      if(token!==requestToken) return [];
      var iso=cursor.getUTCFullYear()+"-"+String(cursor.getUTCMonth()+1).padStart(2,"0")+"-"+String(cursor.getUTCDate()).padStart(2,"0");
      // Scan the complete short ritual cycle across month boundaries;
      // filter the output only after day selection.
      var values;
      try{values=await getDatePanchang(iso);}catch(_){continue;}
      if(token!==requestToken) return [];
      var p=values.p||{},sunrise=new Date(p.sunrise),sunset=new Date(p.sunset);
      if(!Number.isFinite(sunrise.getTime())||!Number.isFinite(sunset.getTime())||sunset<=sunrise) continue;
      var nextSunrise=new Date(values.next&&values.next.sunrise);
      if(Number.isFinite(nextSunrise.getTime())&&nextSunrise>sunrise){
        localObservanceDays.push({date:iso,sunrise:p.sunrise,sunset:p.sunset,nextSunrise:nextSunrise.toISOString()});
        rememberTithiIntervals(p);
        rememberTithiIntervals(values.next);
        rememberMula(p);
        rememberMula(values.next);
        mulaLibrary=values.panchangLib;
      }
      if(values.location&&values.location.name)observanceLocationName=values.location.name;
      // आवाहन/मुख्य पूजन के समय-खंड अलग हैं; बलिदान उत्तराषाढ़ा में और उद्वासन श्रवण के प्रथम पाद में है।
      // प्रधान पूजा में रात्रि से चली आ रही पूर्वाषाढ़ा के लिए पूर्वाह्न विकल्प; अन्य कर्मों के वर्तमान नियम अलग हैं।
      // नक्षत्र दो दिनों के मुहूर्त में फैला हो तो एक ही अनुष्ठान की दो प्रविष्टियाँ न बनाएँ।
      var purvaSpan=findNakshatraInterval(p,"पूर्वाषाढ़ा",sunrise,sunset,true);
      var purvaWindow=null;
      if(!pujaScheduled&&purvaSpan){
        try{
          var purvaAstro=await import("https://esm.sh/astronomy-engine@2.1.19");
          if(token!==requestToken)return [];
          purvaWindow=principalSaraswatiWindow(purvaSpan,sunrise,sunset,function(ms){
            var instant=new Date(ms);
            return purvaAstro.EclipticGeoMoon(instant).lon-values.panchangLib.getAyanamsa(instant);
          });
        }catch(_){/* No exact muhurta without valid longitude evidence. */}
      }
      if(!pujaScheduled&&purvaWindow){
        addSaraswatiEvent(found,iso,"देवी सरस्वती का मुख्य पूजन","पूर्वाषाढ़ा नक्षत्र के मुहूर्त में मुख्य पूजन।","puja","पूर्वाषाढ़ा",values.location&&values.location.name);
        setSaraswatiTimeWindow(found[found.length-1],purvaWindow.start,purvaWindow.end,"मुख्य पूजन का मुहूर्त");
        pujaScheduled=true;
      }
      // धर्मसिन्धु में बलिदान हेतु उत्तराषाढ़ा और उद्वासन हेतु श्रवण का
      // उल्लेख है; इनके लिए पृथक निश्चित समय-खंड का प्रमाण उपलब्ध नहीं।
      // अतः दिन के प्रकाशकाल में नक्षत्र-स्पर्श से तिथि चुनें, समय-मुहूर्त न गढ़ें।
      var uttaraWindow=findNakshatraInterval(p,"उत्तराषाढ़ा",sunrise,sunset);
      if(!balidanScheduled&&uttaraWindow){
        addSaraswatiEvent(found,iso,"देवी सरस्वती की उत्तरपूजा / बलिदान","उत्तराषाढ़ा नक्षत्र में उत्तरपूजा / बलिदान।","balidan","उत्तराषाढ़ा",values.location&&values.location.name);
        balidanScheduled=true;
      }
      // Follow the annual selector: the sunrise day owns Shravana's
      // actual onset, including after civil midnight but before next sunrise.
      var shravanaSpan=findNakshatraInterval(p,"श्रवण",sunrise,nextSunrise,true);
      if(!visarjanaScheduled&&shravanaSpan&&shravanaSpan.start>sunrise&&shravanaSpan.start<nextSunrise){
        try{
          var shravanaAstro=await import("https://esm.sh/astronomy-engine@2.1.19");
          if(token!==requestToken)return [];
          // Panchang rows end at next sunrise. Rejoin the contiguous part
          // before solving the angular end; never cap the time at sunrise.
          var continuation=shravanaSpan.end.getTime()===nextSunrise.getTime()
            ?findNakshatraInterval(values.next,"श्रवण",nextSunrise,new Date(nextSunrise.getTime()+1),true):null;
          if(continuation&&continuation.start.getTime()===shravanaSpan.end.getTime())
            shravanaSpan={start:shravanaSpan.start,end:continuation.end};
          var firstPada=shravanaFirstPadaWindow(shravanaSpan,function(ms){
            var instant=new Date(ms);
            return shravanaAstro.EclipticGeoMoon(instant).lon-values.panchangLib.getAyanamsa(instant);
          });
          if(firstPada){
            addSaraswatiEvent(found,iso,"देवी सरस्वती का विसर्जन / उद्वासन","श्रवण नक्षत्र के प्रथम पाद में विसर्जन / उद्वासन।","visarjana","श्रवण",values.location&&values.location.name);
            setSaraswatiTimeWindow(found[found.length-1],firstPada.start,firstPada.end,"श्रवण का प्रथम पाद");
            visarjanaScheduled=true;
          }
        }catch(_){/* No timing is shown without the full angular boundary. */}
      }
    }
    // Annual and live paths must select the same physical Mula owner.
    // A third-/fourth-pada fallback yields a date-only result, not a
    // fabricated exact muhurta.
    if(mulaLibrary){
      try{
        var mulaAstro=await import("https://esm.sh/astronomy-engine@2.1.19");
        if(token!==requestToken)return [];
        var avahana=selectMulaAvahanaDay(completeMulaSpan(),localObservanceDays,function(t){
          var date=new Date(t);
          return mulaAstro.EclipticGeoMoon(date).lon-mulaLibrary.getAyanamsa(date);
        });
        if(avahana){
          var primary=avahana.evidence==="dharmasindhu-mula-first-pada-six-ghati";
          var description=primary?"मूल नक्षत्र के प्रथम पाद में सूर्यास्त से पूर्व तीन मुहूर्त का आवाहन / स्थापना।":
            "मूल नक्षत्र के द्वितीयादि पाद में अगले दिन का आवाहन-विकल्प (धर्मसिन्धु)।";
          addSaraswatiEvent(found,avahana.date,"देवी सरस्वती का आवाहन / स्थापना",description,
            primary?"avahana":"avahana-fallback",primary?"मूल का प्रथम पाद":"मूल का द्वितीयादि पाद",observanceLocationName);
          if(avahana.window){
            setSaraswatiTimeWindow(found[found.length-1],avahana.window.start,avahana.window.end,
              primary?"आवाहन का मुहूर्त":"आवाहन का विकल्प-मुहूर्त");
          }
        }
      }catch(_){/* No date or claimed time without actual Mula evidence. */}
    }
    // South Navami Puja and Vidyarambham are separate date-only observances.
    // Derive them from full local tithi spans and sunrise ownership, not fixed dates.
    var southern=selectSaraswatiSouthDates(mergedTithiSpan(8),mergedTithiSpan(9),localObservanceDays);
    if(southern.southDate){
      addSaraswatiEvent(found,southern.southDate,"दक्षिण सरस्वती पूजा",
        "आश्विन शुक्ल नवमी पर दक्षिण भारत की परंपराओं में माँ सरस्वती की आराधना, पुस्तक-पूजन तथा विद्या और कला के साधनों का सम्मान किया जाता है।",
        "south-puja","आश्विन शुक्ल नवमी",observanceLocationName,"क्षेत्रीय पर्व");
    }
    if(southern.vidyarambhamDate){
      addSaraswatiEvent(found,southern.vidyarambhamDate,"विद्यारम्भम्",
        "दक्षिण भारत की परंपरा में दशमी पर बच्चों का अक्षर-लेखन और विद्या-अध्ययन आरम्भ कराया जाता है।",
        "vidyarambham","आश्विन शुक्ल दशमी",observanceLocationName,"क्षेत्रीय पर्व");
    }
    return found.filter(item=>Number(item.date.slice(0,4))===year&&Number(item.date.slice(5,7))===month);
  }

  // चारों नवरात्रों की प्रविष्टियाँ स्थिर Gregorian तारीख़ों से नहीं,
  // चयनित स्थान के सूर्योदय-पंचांग में मास और शुक्ल तिथि देखकर बनती हैं।
  var navratriDeities=["माँ शैलपुत्री","माँ ब्रह्मचारिणी","माँ चन्द्रघण्टा","माँ कूष्माण्डा","माँ स्कन्दमाता","माँ कात्यायनी","माँ कालरात्रि","माँ महागौरी","माँ सिद्धिदात्री"];
  var navratriLinks=[
    "http://ourhindudharm.blogspot.com/2013/10/About-Shailputriji-On-FirstDay-OfNavaratri.html",
    "http://ourhindudharm.blogspot.com/2013/10/About-Brahmacharini-Ma-On-Navaratri.html",
    "http://ourhindudharm.blogspot.com/2013/10/About-ChadraghantaMaa-On-Navaratri.html",
    "http://ourhindudharm.blogspot.com/2013/10/About-KooshmandaMata-On-Navaratri.html",
    "http://ourhindudharm.blogspot.com/2013/10/About-BhagwatiSkandaMata-On-Navratri.html",
    "http://ourhindudharm.blogspot.com/2013/10/About-GodessKaatyaayani-On-Navratri.html",
    "http://ourhindudharm.blogspot.com/2013/10/About-KalratriMaa-On-Navratri.html",
    "http://ourhindudharm.blogspot.com/2013/10/About-GoddessMahagauri-On-Mahaashtami-Of-Navratri.html",
    "http://ourhindudharm.blogspot.com/2013/10/About-Goddess-Siddhidaatri-On-MahaNavami-Of-Navratri.html"
  ];
  function normalizedMasaName(value){
    if(value&&typeof value==="object") value=value.name??value.label??value.value??"";
    var text=String(value||"").normalize("NFC").toLocaleLowerCase("hi").trim();
    var aliases={
      "magha":"माघ","माघ":"माघ",
      "chaitra":"चैत्र","चैत्र":"चैत्र",
      "ashadha":"आषाढ़","ashada":"आषाढ़","आषाढ":"आषाढ़","आषाढ़":"आषाढ़",
      "ashvina":"आश्विन","ashwin":"आश्विन","asvina":"आश्विन","आश्विन":"आश्विन","क्वार":"आश्विन"
    };
    return aliases[text]||text;
  }
  function shuklaTithiIndex(panchang){
    var value=panchang&&panchang.tithi;
    var raw=value&&typeof value==="object"?(value.index??value.number??value.value??value.name):value;
    if(typeof raw==="number"||/^\d+$/.test(String(raw||""))){
      var n=Number(raw);
      return n>=0&&n<=9?n:null;
    }
    var paksha=String((panchang&&panchang.paksha)||"").toLocaleLowerCase("hi");
    if(paksha&&!/shukla|शुक्ल/.test(paksha)) return null;
    var name=normalizedPanchangName(raw,"tithi");
    var names=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी"];
    var index=names.indexOf(name);
    return index>=0?index:null;
  }
  function navratriFamily(masa){
    if(masa==="माघ") return {id:"magha-gupta",label:"माघ गुप्त नवरात्र",kind:"गुप्त"};
    if(masa==="चैत्र") return {id:"vasanta",label:"चैत्र / वासन्तिक नवरात्र",kind:"वासन्तिक"};
    if(masa==="आषाढ़") return {id:"ashadha-gupta",label:"आषाढ़ गुप्त नवरात्र",kind:"गुप्त"};
    if(masa==="आश्विन") return {id:"sharad",label:"शारदीय नवरात्र",kind:"शारदीय"};
    return null;
  }
  function makeDynamicNavratriEvent(iso,family,tithiIndex,locationName){
    var item={date:iso,dateLabel:iso.slice(8,10)+" "+months[Number(iso.slice(5,7))-1],category:"नवरात्रि",
      calculationStatus:"tithi-derived",reviewStatus:"needs-review",showReviewStatus:true,
      navratriFamily:family.id,navratriTithiIndex:tithiIndex,hinduTithi:"शुक्ल "+["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी"][tithiIndex]};
    if(tithiIndex===0){
      item.title=family.label+" प्रारम्भ";
      item.description=family.kind==="वासन्तिक"
        ?"चैत्र शुक्ल प्रतिपदा से वासन्तिक नवरात्र तथा नवसंवत्सर का आरम्भ। घटस्थापना करें।"
        :family.kind==="शारदीय"
        ?"आश्विन शुक्ल प्रतिपदा से शारदीय नवरात्र का आरम्भ। घटस्थापना करें।"
        :"शुक्ल प्रतिपदा से गुप्त नवरात्र-साधना का आरम्भ। घटस्थापना, जप और पाठ करें।";
      item.articleUrl=family.kind==="गुप्त"
        ?"http://ourhindudharm.blogspot.com/2013/07/About-Gupt-Navratris.html"
        :family.kind==="वासन्तिक"
        ?"http://ourhindudharm.blogspot.com/2015/03/About-The-Significance-of-Vasanti-Or-Chaitra-Navratri.html"
        :"http://ourhindudharm.blogspot.com/2013/10/About-Sharadiya-Navaratri.html";
      item.articleLabel=family.kind==="गुप्त"?"गुप्त नवरात्र का महत्व":family.kind==="वासन्तिक"?"वासन्तिक / चैत्र नवरात्र का महत्व":"शारदीय नवरात्र का महत्व";
      item.secondaryArticleUrl="https://ourhindudharm.blogspot.com/p/kalash-sthapan.html";
      item.secondaryArticleLabel="घटस्थापना की संपूर्ण विधि";
      item.muhurtaRule="ghata-sthapana";
    }else if(tithiIndex>=1&&tithiIndex<=8){
      item.title=family.label+" "+["","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी"][tithiIndex]+" — "+navratriDeities[tithiIndex];
      item.description="नवरात्र के इस दिन "+navratriDeities[tithiIndex]+" की पूजा, स्तोत्र-पाठ और जप करें।";
      item.articleUrl=navratriLinks[tithiIndex];
      item.articleLabel=navratriDeities[tithiIndex]+" की पूजा";
      if(tithiIndex===7){
        if(family.id==="sharad") item.title=family.label+" महाष्टमी — माँ महागौरी";
        item.description=family.kind==="गुप्त"
          ?"माँ महागौरी की पूजा, जप और स्तोत्र-पाठ करें। कुलाचार अथवा साधना-विधान के अनुसार संधि पूजा भी कर सकते हैं।"
          :"माँ महागौरी की पूजा, दुर्गा-सप्तशती पाठ और कन्या-पूजन करें।";
      }
      if(tithiIndex===8){
        if(family.id==="sharad") item.title=family.label+" महानवमी — माँ सिद्धिदात्री";
        item.description=family.kind==="गुप्त"
          ?"माँ सिद्धिदात्री की पूजा, जप और साधना-विधान के अनुसार हवन करें।"
          :"नवमी पर माँ सिद्धिदात्री की पूजा, हवन और कन्या-पूजन करें।";
        item.secondaryArticleUrl="https://ourhindudharm.blogspot.com/p/navratrihavanvidhi.html";
        item.secondaryArticleLabel="नवमी हवन विधि";
        if(family.kind==="वासन्तिक"){
          item.description+=" चैत्र नवरात्र की नवमी पर श्रीरामनवमी भी मनाई जाती है।";
          item.secondaryArticleUrl="http://ourhindudharm.blogspot.com/2014/04/About-Birthday-Of-Lord-Ram-on-Shree-RamNavami.html";
          item.secondaryArticleLabel="श्रीरामनवमी पूजा-विधि";
        }
      }
    }else if(tithiIndex===9){
      item.title=family.kind==="शारदीय"?"शारदीय नवरात्र पारण एवं कलश-विसर्जन":family.label+" दशमी — साधना-समापन / पारण";
      item.description=family.kind==="शारदीय"
        ?"नवरात्र-साधना का समापन और कलश-विसर्जन करें।"
        :"नवरात्र-साधना का समापन, कलश-विसर्जन और पारण करें।";
      item.muhurtaRule="navratri-parana";
      item.articleUrl="https://ourhindudharm.blogspot.com/p/kalashvisarjan.html";
      item.articleLabel=family.kind==="शारदीय"?"कलश-विसर्जन विधि":"पारण और अनुष्ठान-समापन की जानकारी";
    }else return null;
    if(locationName) item.locationName=locationName;
    return item;
  }
  async function buildDynamicNavratriEvents(year,month,token){
    var monthToFamilies={1:true,2:true,3:true,4:true,6:true,7:true,9:true,10:true};
    if(!monthToFamilies[month]) return {events:[],recognized:false};
    var found=[],sunriseRows=[],recognized=false;
    var paranaFamilies=new Set();
    var days=new Date(year,month,0).getDate();
    for(var day=1;day<=days;day++){
      if(token!==requestToken)return {events:[],recognized:false};
      var iso=String(year)+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
      var values;
      // Missing daily data must never be interpreted as a skipped lunar tithi.
      try{values=await getDatePanchang(iso);}catch(_){return {events:[],recognized:false};}
      if(token!==requestToken)return {events:[],recognized:false};
      var p=values&&values.p||{},sunrise=new Date(p.sunrise);
      if(p.sunrise==null||!Number.isFinite(sunrise.getTime()))return {events:[],recognized:false};
      // getPanchangam के scalar masa/tithi/paksha स्थानीय सूर्योदय के आधार पर हैं।
      var masa=normalizedMasaName(p.masa);
      if(!masa||p.tithi==null)return {events:[],recognized:false};
      var family=navratriFamily(masa);
      if(!family)continue;
      var rawTithi=p.tithi;
      var rawTithiValue=rawTithi&&typeof rawTithi==="object"?(rawTithi.index??rawTithi.number??rawTithi.value??rawTithi.name):rawTithi;
      var readableTithi=(typeof rawTithiValue==="number"&&Number.isFinite(rawTithiValue)&&rawTithiValue>=0&&rawTithiValue<=29)||
        /प्रतिपदा|द्वितीया|तृतीया|चतुर्थी|पंचमी|षष्ठी|सप्तमी|अष्टमी|नवमी|दशमी|pratipada|dvitiya|tritiya|chaturthi|panchami|shashthi|saptami|ashtami|navami|dashami/i.test(String(rawTithiValue||""));
      if(!readableTithi)continue;
      var tithiIndex=shuklaTithiIndex(p);
      // केवल शुक्ल प्रतिपदा से दशमी तक की सूर्योदय-व्यापिनी तिथियाँ लें।
      if(tithiIndex===null)continue;
      recognized=true;
      var localName=(values.location&&values.location.name)||"चुना हुआ स्थान";
      if(tithiIndex>=7&&tithiIndex<=9&&!paranaFamilies.has(family.id)){
        var module=await loadFestivalMuhurtaModule();
        if(token!==requestToken)return {events:[],recognized:false};
        if(module){
          var parana=makeDynamicNavratriEvent(iso,family,9,localName);
          var result=module.getFestivalMuhurta(parana,module.getFestivalMuhurtaContext(p,values.next,values.date,values.location,null,values.location.timeZone));
          if(result&&result.status==="calculated"){
            // On the first day of a month, avoid a second card for a Dashami
            // whose daylight commencement was in the preceding month.
            var priorEligible=false;
            if(day===1&&tithiIndex===9){
              var priorDate=new Date(Date.parse(iso+"T00:00:00Z")-86400000).toISOString().slice(0,10);
              var prior=await getDatePanchang(priorDate);
              if(token!==requestToken)return {events:[],recognized:false};
              var priorResult=module.getFestivalMuhurta(parana,module.getFestivalMuhurtaContext(prior.p,prior.next,prior.date,prior.location,null,prior.location.timeZone));
              priorEligible=priorResult?.status==="calculated";
            }
            paranaFamilies.add(family.id);
            if(!priorEligible){parana.navratriParanaVerified=true;found.push(parana);}
          }
        }
      }
      sunriseRows.push({date:iso,family:family,tithiIndex:tithiIndex,locationName:localName});
    }
    // तिथि-वृद्धि में एक ही तिथि दो सूर्योदय पर मिले तो पहला दिन लें।
    // तिथि-क्षय में अगली सूर्योदय-तिथि दो अंक आगे हो तो छूटी तिथि की देवी
    // का पूजन उसी पूर्ववर्ती सूर्योदय-तिथि वाले दिन जोड़ें। यह क्रम Drik के
    // 2026 आषाढ़ गुप्त नवरात्र (17 जुलाई: तृतीया पर चन्द्रघंटा + कूष्माण्डा)
    // से मिलाया गया है।
    var tithiNames=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी"];
    for(var i=0;i<sunriseRows.length;){
      var row=sunriseRows[i],nextIndex=i+1;
      while(nextIndex<sunriseRows.length&&sunriseRows[nextIndex].family.id===row.family.id&&sunriseRows[nextIndex].tithiIndex===row.tithiIndex)nextIndex++;
      var base=makeDynamicNavratriEvent(row.date,row.family,row.tithiIndex,row.locationName);
      if(base&&(row.tithiIndex!==9||!paranaFamilies.has(row.family.id))){
        base.navratriSunriseTithiIndex=row.tithiIndex;
        found.push(base);
      }
      var nextRow=sunriseRows[nextIndex];
      var lastRepeat=sunriseRows[nextIndex-1];
      var adjacent=nextRow&&Date.parse(nextRow.date+"T00:00:00Z")-Date.parse(lastRepeat.date+"T00:00:00Z")===86400000;
      if(adjacent&&nextRow.family.id===row.family.id&&nextRow.tithiIndex>row.tithiIndex+1){
        for(var skipped=row.tithiIndex+1;skipped<nextRow.tithiIndex&&skipped<=8;skipped++){
          var extra=makeDynamicNavratriEvent(row.date,row.family,skipped,row.locationName);
          if(!extra)continue;
          extra.navratriSunriseTithiIndex=row.tithiIndex;
          var sunriseName=tithiNames[row.tithiIndex],skippedName=tithiNames[skipped];
          var deity=navratriDeities[skipped]||"देवी";
          extra.title=row.family.label+" "+sunriseName+" (क्षय "+skippedName+") — "+deity;
          extra.hinduTithi=base?base.hinduTithi:"शुक्ल "+sunriseName;
          extra.description="सूर्योदय-व्यापिनी "+extra.hinduTithi+" के दिन "+skippedName+" तिथि का क्षय होने से "+deity+" का पूजन भी इसी दिन किया जाता है। "+String(extra.description||"");
          found.push(extra);
        }
      }
      i=nextIndex;
    }
    return {events:found,recognized:recognized};
  }
  function isLegacyNavratriDailyEvent(item){
    var title=String(item&&item.title||"");
    var daily=/नवरात्र|नवदुर्गा|शैलपुत्री|ब्रह्मचारिणी|चन्द्रघण्टा|चन्द्रघंटा|कूष्माण्डा|स्कन्दमाता|कात्यायनी|कालरात्रि|महागौरी|सिद्धिदात्री|कलश विसर्जन/i;
    if(!daily.test(title))return false;
    // An approved compound card may also contain a separate observance.
    return title.split(/\s+[\/|]\s+/).every(function(part){
      return daily.test(part)||/^(चैत्र|वासन्तिक|वसंत|शारदीय|माघ|आषाढ़)$/.test(part.trim());
    });
  }

  function safeUrl(value){
    return publicReferenceUrl(value, window.location.href);
  }
  function linkKey(url){
    var href=safeUrl(url);
    if(!href)return "";
    try{
      var parsed=new URL(href);
      parsed.hash="";
      parsed.searchParams.delete("m");
      return parsed.href;
    }catch(e){return href;}
  }
  function makeLink(url,label,seenUrls){
    var href=safeUrl(url);
    if(!href) return null;
    var key=linkKey(href);
    if(seenUrls&&key&&seenUrls.has(key))return null;
    if(seenUrls&&key)seenUrls.add(key);
    var a=document.createElement("a");
    a.href=href;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label||"लेख पढ़ें";
    return a;
  }
  // Legacy descriptions may contain article anchors and line breaks.
  // Render only safe text, HTTP(S) links, and <br>; never inject raw HTML.
  function appendSafeDescriptionNode(parent,node,seenUrls){
    if(node.nodeType===Node.TEXT_NODE){
      parent.appendChild(document.createTextNode(node.nodeValue||""));
      return;
    }
    if(node.nodeType!==Node.ELEMENT_NODE) return;
    var tag=node.tagName.toLowerCase();
    if(tag==="br"){
      parent.appendChild(document.createElement("br"));
      return;
    }
    if(tag==="a"){
      var href=safeUrl(node.getAttribute("href"));
      if(href){
        var key=linkKey(href);
        var duplicate=seenUrls&&key&&seenUrls.has(key);
        if(seenUrls&&key)seenUrls.add(key);
        if(duplicate){
          // The same URL is already rendered elsewhere in this card.
          // Drop the duplicate anchor and its label (e.g. "लेख पढ़ें") together.
          return;
        }
        var link=document.createElement("a");
        link.href=href;link.target="_blank";link.rel="noopener noreferrer";
        Array.from(node.childNodes).forEach(function(child){appendSafeDescriptionNode(link,child,seenUrls);});
        parent.appendChild(link);
        return;
      }
    }
    Array.from(node.childNodes).forEach(function(child){appendSafeDescriptionNode(parent,child,seenUrls);});
  }
  function renderDescription(container,value,seenUrls){
    var parsed=new DOMParser().parseFromString(String(value||""),"text/html");
    Array.from(parsed.body.childNodes).forEach(function(node){appendSafeDescriptionNode(container,node,seenUrls);});
  }
  function rakshaBandhanShastraGuidance(item){
    if(!item||!(item.muhurtaRule==="raksha-bandhan-thread"||
      (Array.isArray(item.muhurtaRules)&&item.muhurtaRules.includes("raksha-bandhan-thread"))))return "";
    return "शास्त्र प्रमाण — धर्मसिन्धु (द्वितीय परिच्छेद, रक्षाबन्धन): ‘अपराह्णे प्रदोषे वा कार्यम्।’ भद्रारहित पूर्णिमा में अपराह्ण अथवा प्रदोष में रक्षाबंधन करें। अगले दिन सूर्योदय से पूर्णिमा तीन मुहूर्त (६ घटी) से कम रहे तो पूर्व दिन भद्रारहित प्रदोषादि काल ग्रहण करें। निर्णयामृत (वाचस्पत्यम्, तन्तुपर्वन् में उद्धृत): ‘तत्सत्त्वे तु रात्रावपि तदन्ते कुर्य्यात्।’ अर्थात् भद्रा होने पर उसके समाप्त होने के बाद पूर्णिमा में रात्रि को भी रक्षाबंधन कर सकते हैं।";
  }
  function normalizeSearch(value){
    return String(value||"")
      .replace(/<[^>]*>/g," ")
      .replace(/&nbsp;|&#160;/gi," ")
      .normalize("NFC")
      .replace(/[०-९]/g,function(d){return String(d.charCodeAt(0)-0x0966);})
      .toLocaleLowerCase("hi")
      .replace(/[।॥,;:()\[\]{}·—–-]+/g," ")
      .replace(/[\u200c\u200d]/g,"").replace(/[\s\u200b]+/g," ")
      .trim();
  }
  // डीप-लिंक डेटा तैयार होने के दौरान यूज़र स्क्रोल करे तो फोकस रद्द नहीं होगा।
  // स्क्रोल/स्वाइप रुकने के 700ms बाद ही लंबित फोकस लागू होगा।
  var focusScrollIdleTimer=null;
  var focusUserScrollActive=false;
  function markFocusUserScroll(){
    focusUserScrollActive=true;
    if(focusScrollIdleTimer)window.clearTimeout(focusScrollIdleTimer);
    focusScrollIdleTimer=window.setTimeout(function(){
      focusUserScrollActive=false;
      focusScrollIdleTimer=null;
      if(focusPending)focusFestivalCard();
    },700);
  }
  window.addEventListener("wheel",markFocusUserScroll,{passive:true});
  window.addEventListener("touchmove",markFocusUserScroll,{passive:true});
  // Touch inertia / smooth wheel scrolling may continue after the last input event.
  window.addEventListener("scroll",function(){if(focusUserScrollActive)markFocusUserScroll();},{passive:true});
  window.addEventListener("keydown",function(event){
    if(["ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(event.key)&&!event.altKey&&!event.ctrlKey&&!event.metaKey){
      markFocusUserScroll();
    }
  });

  function focusFestivalCard(){
    if(!focusPending||focusUserScrollActive)return;
    var cards=Array.from(eventsEl.querySelectorAll(".event"));
    var sameDate=cards.filter(function(card){return card.dataset.date===focusDate;});
    if(!sameDate.length)return;

    var wanted=normalizeSearch(focusTitle);
    var target=wanted?sameDate.find(function(card){
      return normalizeSearch(card.dataset.eventTitle)===wanted||
        normalizeSearch(card.querySelector?.(".title")?.textContent)===wanted;
    }):null;
    // Festival titles can be normalized/expanded by dynamic monthly rules.
    // If exact matching fails, prefer a title containing the other title, then the date's first card.
    if(!target&&wanted)target=sameDate.find(function(card){
      var actual=normalizeSearch(card.dataset.eventTitle);
      return actual&&(actual.includes(wanted)||wanted.includes(actual));
    });
    if(!target)target=sameDate[0];

    // A visitor's filter takes precedence over the incoming deep link.
    if(target.hidden){focusPending=false;return;}
    target.style.scrollMarginTop="100px";
    window.requestAnimationFrame(function(){
      if(!target.isConnected||!focusPending||focusUserScrollActive)return;
      focusPending=false;
      if(target.hidden)return;
      var top=target.getBoundingClientRect().top+window.pageYOffset-100;
      window.scrollTo({top:Math.max(0,top),behavior:"auto"});
      target.style.outline="3px solid #d97706";
      target.style.outlineOffset="3px";
      window.setTimeout(function(){
        target.style.outline="";
        target.style.outlineOffset="";
      },3000);
    });
  }
  function categoryFor(item){
    var title=normalizeSearch(item.title||"");
    var raw=normalizeSearch(item.category||"");
    if(/एकादशी/.test(title)||raw==="एकादशी") return "एकादशी";
    if(/प्रदोष/.test(title)||raw==="प्रदोष") return "प्रदोष व्रत";
    if(/कालाष्टमी|अष्टमी व्रत|अहोई अष्टमी/.test(title)) return "अष्टमी व्रत";
    if(/चतुर्थी|संकष्टी|विनायक/.test(title)) return "चतुर्थी व्रत";
    if(/अमावस्या|अमावास्या/.test(title)||raw==="अमावस्या") return "अमावस्या";
    if(/पूर्णिमा/.test(title)||raw==="पूर्णिमा") return "पूर्णिमा";
    if(/संक्रांति/.test(title)||raw==="संक्रांति") return "संक्रांति";
    if(/नवरात्र|दुर्गा पूजा/.test(title)||raw==="नवरात्रि") return "नवरात्रि एवं दुर्गा पूजा";
    if(/जयंती|जन्मोत्सव/.test(title)||raw==="जयंती") return "जयंती";
    if(/पूजा|दीपावली|दशहरा|विजयादशमी|धनतेरस|भाई दूज|छठ|गोवर्धन|तुलसी विवाह|देव दीपावली|काली चौदस|नरक चतुर्दशी|गोपाष्टमी|कंस वध/.test(title)) return "पर्व एवं त्योहार";
    if(/व्रत/.test(title)||raw==="व्रत"||raw==="व्रत पर्व"||raw==="व्रत-पर्व") return "अन्य व्रत";
    return "अन्य पर्व";
  }
  function applyFilters(){
    var query=normalizeSearch(searchInput.value);
    var cards=Array.from(eventsEl.querySelectorAll(".event"));
    var visible=0,total=cards.length;
    if(!total)return;
    // Civil-date searches match the card date, not dates quoted in the description.
    var dateQuery=query.replace(/\s*[/.]\s*/g," ");
    var dayOnly=/^\d{1,2}$/.test(query)?Number(query):null;
    var isoQuery=dateQuery.match(/^(\d{4}) (\d{1,2}) (\d{1,2})$/);
    var indianQuery=dateQuery.match(/^(\d{1,2}) (\d{1,2})(?: (\d{4}))?$/);
    var dayQuery=query.match(/^(\d{1,2}) (\S+)(?: (\d{4}))?$/);
    var monthSpelling=function(value){return value.replace(/\u093c/g,"").replace(/म्बर$/,"ंबर");};
    var monthIndex=dayQuery?months.findIndex(function(name){return monthSpelling(name)===monthSpelling(dayQuery[2]);}):-1;
    var wantedDate=isoQuery?[Number(isoQuery[1]),Number(isoQuery[2]),Number(isoQuery[3])]
      :indianQuery?[indianQuery[3]===undefined?null:Number(indianQuery[3]),Number(indianQuery[2]),Number(indianQuery[1])]
      :monthIndex>=0?[dayQuery[3]===undefined?null:Number(dayQuery[3]),monthIndex+1,Number(dayQuery[1])]:null;
    cards.forEach(function(card){
      var matches;
      if(dayOnly!==null){
        matches=Number(card.dataset.date.split("-")[2])===dayOnly;
      }else if(wantedDate){
        var parts=card.dataset.date.split("-").map(Number);
        matches=(wantedDate[0]===null||parts[0]===wantedDate[0])&&parts[1]===wantedDate[1]&&parts[2]===wantedDate[2];
      }else{
        matches=card.dataset.search.includes(query)||card.dataset.dateSearch.includes(query);
      }
      var hide=Boolean(query)&&!matches;
      if(card.hidden!==hide)card.hidden=hide;
      if(!hide)visible++;
    });
    countEl.textContent=query?visible+" / "+total+" पर्व":total+" पर्व";
    var empty=eventsEl.querySelector(".filter-empty");
    if(query&&!visible&&total){
      if(!empty){
        empty=document.createElement("div");empty.className="empty filter-empty";
        eventsEl.appendChild(empty);
      }
      const stage=eventsEl.querySelector(".note[data-stage]")?.dataset.stage;
      empty.textContent=stage==="month-first"?"अभी दिख रहे कार्डों में नहीं मिला। बाकी सूची लोड हो रही है…":
        stage==="month-stalled"?"अभी दिख रहे कार्डों में नहीं मिला। बाकी सूची फिर लोड करके देखें।":
        "कोई पर्व नहीं मिला। खोज का शब्द बदलें।";
      empty.hidden=false;
    }else if(empty){empty.hidden=true;}
  }
  // एक ही तारीख़ पर पर्वों को हिन्दू तिथि के क्रम में रखें; समान तिथि पर मूल JSON क्रम सुरक्षित रहे।
  function festivalTithiRank(item){
    var value=String(item&& (item.hinduTithi||item.tithi)||"");
    var paksha=/कृष्ण/.test(value)?0:/शुक्ल/.test(value)?1:2;
    var order=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","अमावस्या","पूर्णिमा","पूर्णमासी"];
    var index=order.findIndex(function(name){return value.includes(name);});
    return paksha===2||index<0?999:paksha*20+index;
  }
  function sortFestivalEvents(items){
    return items.map(function(item,index){return {item:item,index:index};})
      .sort(function(a,b){
        var dateOrder=String(a.item.date||"").localeCompare(String(b.item.date||""));
        if(dateOrder)return dateOrder;
        var rankOrder=festivalTithiRank(a.item)-festivalTithiRank(b.item);
        return rankOrder||a.index-b.index;
      }).map(function(entry){return entry.item;});
  }

  var renderedCards=new WeakMap();
  // Keep detailed source disagreements in the catalogue/research, not the public card.
  function conciseAncestralDescription(item){
    var category=String(item.category||"").trim(),title=String(item.title||"");
    if(!/^(?:मन्वादि|युगादि|युग-मन्वादि)(?:\s+तिथि)?$/.test(category))return null;
    var raw=String(item.description||""),description="";
    if(/चैत्र कृष्ण अमावस्या मन्वादि/.test(title)){
      description="धर्मसिन्धु एवं मत्स्यपुराण के अनुसार यह मन्वादि तिथि है। अमान्त मास-पद्धति में इसे फाल्गुन अमावस्या कहते हैं।";
    }else if(/भाद्रपद कृष्ण अष्टमी मन्वादि/.test(title)){
      description="धर्मसिन्धु एवं स्मृतिमुक्ताफलम् के अनुसार यह मन्वादि तिथि है। अमान्त मास-पद्धति में इसे श्रावण कृष्ण अष्टमी कहते हैं।";
    }else{
      description=/मन्वादि/.test(title)?"धर्मसिन्धु के अनुसार यह मन्वादि तिथि है।":"यह युगादि तिथि है।";
    }
    description+=" "+festivalPunyaGuidance(item);
    // Preserve a conditional fasting decision, when separately supplied.
    var fasting=raw.match(/निर्णयसिन्धु में उद्धृत अनन्तभट्ट[^<]*?अतः यदि इस मन्वादि पर उपवास करना हो तो उसी दिन करें।/);
    if(fasting)description+=" "+fasting[0];
    return description;
  }
  // General devotional guidance, separate from event date and muhurta calculations.
  function festivalPunyaGuidance(item){
    var category=String(item.category||"").trim();
    var title=String(item.title||"").trim();
    if(["राधाकुण्ड स्नान","राधाकुंड स्नान","राधा कुण्ड स्नान","राधा कुंड स्नान"].includes(title)){
      return "ब्रज की परम्परा में बहुलाष्टमी की रात्रि के निशीथ काल में राधाकुण्ड स्नान का विशेष महत्त्व है। धर्मसिन्धु (द्वितीय परिच्छेद, आश्विन कृष्ण अष्टमी) के अनुसार अरुणोदय-व्यापिनी अष्टमी में और उसके अभाव में सूर्योदय-व्यापिनी अष्टमी में स्नान का विधान है।";
    }
    if(title.split(/\s+\/\s+/).some(part=>/^(?:अधिक\s+\S+\s+)?चन्?द्र दर्शन$|^(?:अधिक\s+\S+\s+)?चंद्र दर्शन$/.test(part))){
      return "मुद्गल पुराण (गजाननचरित, 4.6.111–112) में भगवान श्रीगणेश ने शुक्ल द्वितीया को चन्द्रमा के नमस्कार का विधान किया है। द्वितीया के सायंकाल चन्द्रदेव के दर्शन एवं नमस्कार की परम्परा है।";
    }
    if(/^(?:मन्वादि|युगादि|युग-मन्वादि)(?:\s+तिथि)?$/.test(category)){
      return "मत्स्यपुराण (अध्याय 17) के अनुसार इस तिथि पर पितरों के निमित्त श्राद्ध अक्षय फलदायी है। तर्पण एवं दान का भी विशेष महत्त्व है।";
    }
    if(/^संक्रा(?:ं|न्)ति$/.test(category)||/^(?:मेष|वृषभ|मिथुन|कर्क|सिंह|कन्या|तुला|वृश्चिक|धनु|मकर|कुंभ|कुम्भ|मीन)\s+संक्रा(?:ं|न्)ति(?:\s*\/|\s*\(|\s*$)/.test(title)){
      return "संक्रान्ति के पुण्यकाल में पवित्र स्नान, यथाशक्ति दान, जप, सूर्योपासना तथा विधिपूर्वक होम आदि का विशेष महत्त्व है। श्रद्धानुसार किसी भी देवी-देवता की स्तोत्रात्मक उपासना भी कर सकते हैं।";
    }
    return "";
  }
  // Precomputed conjunctions need no local astronomical calculation.
  function isVaruniFestival(item){
    return item.specialPunyaKaalProfile==="chaitra-krishna-trayodashi-shatabhisha"&&["वारुणी योग","महावारुणी योग","महामहावारुणी योग"].includes(item.title);
  }
  function varuniConjunctionText(item){
    if(!isVaruniFestival(item))return null;
    var start=Date.parse(item.conjunctionStart),end=Date.parse(item.conjunctionEnd);
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return null;
    function format(value){
      var date=new Date(value+330*60000),hour=date.getUTCHours();
      var period=hour<4?"रात्रि":hour<12?"प्रातः":hour===12?"मध्याह्न":hour<16?"अपराह्ण":hour<19?"सायं":"रात्रि";
      return date.getUTCDate()+" "+months[date.getUTCMonth()]+", "+period+" "+(hour%12||12)+":"+String(date.getUTCMinutes()).padStart(2,"0")+" बजे";
    }
    return {start:format(start),end:format(end)};
  }
  function appendVaruniConjunction(item,content){
    var times=varuniConjunctionText(item);
    if(!times)return;
    var note=document.createElement("div");note.className="desc varuni-conjunction";
    note.style.cssText="margin-top:7px;padding:7px 9px;border-left:3px solid #b87918;background:#fffaf2;overflow-wrap:anywhere";
    var label=document.createElement("strong");label.textContent="संयोग का समय (पिथौरागढ़, IST)";note.appendChild(label);
    var start=document.createElement("div");start.textContent="आरम्भ — "+times.start;note.appendChild(start);
    var end=document.createElement("div");end.textContent="समाप्ति — "+times.end;note.appendChild(end);
    content.appendChild(note);
  }
  // Presentation only: retain the historical card identity, dates and links.
  function navratriDisplayTitle(item){
    var title=String(item.title||"");
    if(!/नवरात्र/.test(title)||/शारदीय|आश्विन/.test(title)||item.navratriFamily==="sharad")return title;
    var ordinary=["vasanta","magha-gupta","ashadha-gupta"].includes(item.navratriFamily)||
      /चैत्र|वासन्तिक|वसन्त|गुप्त/.test(title)||
      /^(?:चैत्र|माघ|आषाढ़)\s+शुक्ल/.test(String(item.hinduTithi||""));
    return ordinary?title.replace(/महाअष्टमी|महाष्टमी/g,"अष्टमी").replace(/महानवमी/g,"नवमी"):title;
  }
  function render(data,year,month,token){
    eventsEl.replaceChildren();
    eventsEl.dataset.stage=data?.status==="partial"?(data.progress??"ready"):"ready";
    if(data?.status==="partial"&&(data.progress==="month-first"||data.progress==="month-stalled")){
      var partialNotice=document.createElement("div");partialNotice.className="note";partialNotice.style.marginTop="0";
      partialNotice.dataset.stage=data.progress??"ready";
      var note=data.progress==="month-first"?" इस महीने के और कार्ड लोड हो रहे हैं…":
        " इस महीने की बाकी सूची लोड नहीं हुई।";
      partialNotice.textContent="व्रत-पर्व — "+String(data.locationName||data.locationScope||"चुना हुआ स्थान")+"।"+note;
      if(data.progress==="month-stalled"){
        var retry=document.createElement("button");
        retry.type="button";retry.textContent="फिर कोशिश करें";
        retry.addEventListener("click",()=>loadMonth());
        partialNotice.append(" ",retry);
      }
      eventsEl.appendChild(partialNotice);
    }else if(reviewMode&&data&&data.status&&data.status!=="approved"&&data.status!=="partial"){
      var dataNotice=document.createElement("div");dataNotice.className="note";dataNotice.style.marginTop="0";
      dataNotice.textContent="डेटा स्थिति: "+String(data.status)+"। "+String(data.locationScope||"इस महीने की प्रविष्टियों की प्रकाशन-पूर्व समीक्षा आवश्यक है।")+" सार्वजनिक सूची में केवल स्वीकृत प्रविष्टियाँ दिखाई जाती हैं।";
      eventsEl.appendChild(dataNotice);
    }
    listTitle.textContent=months[month-1]+" "+year+" के व्रत-पर्व";
    var pageTitle=document.getElementById("pageTitle");
    if(pageTitle) pageTitle.textContent=months[month-1]+" "+year+" — व्रत एवं त्योहार";
    var list=publicDeviJayantiCards(data?.events).filter(inPublicFestivalScope).filter(item=>!isVaruniFestival(item));
    // वर्ष के सामान्य ग्रहण-कैटलॉग कार्ड स्थान-विशिष्ट नहीं होते।
    // उन्हें हटाकर केवल ऊपर की स्थानीय दृश्यता-जाँच से बने कार्ड दिखाएँ।
    list=list.filter(function(item){
      var eclipseText=String(item.title||"")+" "+String(item.category||"");
      return item.isLocationEclipse===true||!/ग्रहण|grahan|eclipse/i.test(eclipseText);
    });
    if(!reviewMode){
      list=list.filter(function(item){return item.isLocationEclipse===true||item.reviewStatus==="approved"||item.reviewStatus==="user-confirmed-hard-copy"||item.calculationStatus==="nakshatra-derived"||item.calculationStatus==="tithi-derived";});
    }
    list=sortFestivalEvents(separateAshtamiCards(list));
    countEl.textContent=list.length+" प्रविष्टियाँ";
    if(!list.length){
      var empty=document.createElement("div");empty.className="empty";
      empty.textContent="इस महीने का डेटा अभी उपलब्ध नहीं है। सत्यापित डेटा जोड़ने पर यहाँ व्रत-पर्व दिखाई देंगे।";
      eventsEl.appendChild(empty);return;
    }
    var festivalLocation=getLocalLocation();
    list.forEach(function(item){
      var regionalNote=kumaonSolarFestivalNote(item,festivalLocation);
      var signature=JSON.stringify([item,regionalNote]);
      var previous=renderedCards.get(item);
      if(previous&&previous.signature===signature){
        eventsEl.appendChild(previous.card);
        return;
      }
      var card=document.createElement("article");card.className="event";
      card.dataset.date=String(item.date||"");
      card.dataset.eventTitle=String(item.title||"");
      var date=document.createElement("div");date.className="date";
      var strong=document.createElement("strong");strong.textContent=String(item.date||"").slice(8,10)||item.dateLabel||"";
      date.appendChild(strong);
      var dateObj=new Date(String(item.date||"")+"T12:00:00.000Z");
      var monthName=document.createElement("span");
      monthName.className="month-name";
      monthName.textContent=Number.isNaN(dateObj.getTime())?"":months[dateObj.getUTCMonth()];

      date.appendChild(monthName);
      var small=document.createElement("small");
      small.className="weekday";
      small.textContent=Number.isNaN(dateObj.getTime())?"":["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"][dateObj.getUTCDay()];

      date.appendChild(small);card.appendChild(date);

      var dateSearch=Number.isNaN(dateObj.getTime())?"":[item.date,dateObj.getUTCDate()+" "+monthName.textContent+" "+year,String(dateObj.getUTCDate()).padStart(2,"0")+" "+monthName.textContent].join(" ");
      card.dataset.dateSearch=normalizeSearch(dateSearch);
      card.dataset.category=String(item.category||"");
      var content=document.createElement("div");content.className="content";
      var title=document.createElement("div");title.className="title";title.textContent=navratriDisplayTitle(item)||"व्रत-पर्व";
      card.dataset.search=normalizeSearch([item.title,item.hinduTithi,item.description,item.category].join(" "));
      if(title.textContent!==item.title)card.dataset.search+=" "+normalizeSearch(title.textContent);
      content.appendChild(title);
      if(item.hinduTithi){var tithi=document.createElement("div");tithi.className="hindu-tithi";tithi.textContent=item.hinduTithi;content.appendChild(tithi);}
      if(!isVaruniFestival(item))appendTithiVyapti(item,String(item.date||""),content,token);
      var cardLinkUrls=new Set();
      if(item.description){
        var desc=document.createElement("div");desc.className="desc";
        var description=conciseAncestralDescription(item)??String(item.description);
        if(/गुप्त नवरात्र/.test(String(item.title||""))){
          description=description.replace("अष्टमी-नवमी के संधिकाल में संधि-पूजा की जाती है; यहाँ स्थिर घड़ी-समय नहीं दिया गया है।","कुलाचार अथवा साधना-विधान के अनुसार अष्टमी-नवमी की संधि में संधि पूजा भी कर सकते हैं।");
        }
        if(/अमावस्या|अमावास्या/.test(String(item.title||""))&&/तर्पण/.test(description)&&!/pitri-tarpan-vidhi/i.test(description+" "+String(item.articleUrl||"")+" "+String(item.secondaryArticleUrl||""))){
          description+=" <a href=\"https://ourhindudharm.blogspot.com/p/pitri-tarpan-vidhi.html\" target=\"_blank\" rel=\"noopener noreferrer\">पितृ तर्पण विधि</a>।";
        }
        if(/मासिक\s*कृष्ण\s*जन्माष्टमी/i.test(String(item.title||""))&&!/मासिक कृष्ण जन्माष्टमी पर/.test(description)){description+=" मासिक कृष्ण जन्माष्टमी पर कृष्ण पक्ष की अष्टमी को भगवान श्रीकृष्ण का स्मरण, पूजन और व्रत किया जाता है। रात्रिव्यापिनी अष्टमी में निशीथकालीन पूजा का विशेष महत्व है।";}
        if(/महाशिवरात्रि|मासिक\s*शिवरात्रि/i.test(String(item.title||""))&&!/shivratri-prahar-pooja-vidhi/i.test(description)){
          description+=" <a href=\"https://ourhindudharm.blogspot.com/p/shivratri-prahar-pooja-vidhi.html\" target=\"_blank\" rel=\"noopener noreferrer\">चारों प्रहर की पूजा-विधि पढ़ें</a>।";
        }
        // नियम-आधारित मुहूर्त होने पर पुराने विवरण का स्थिर घड़ी-समय न दिखाएँ।
        if(item.muhurtaRule||Array.isArray(item.muhurtaRules)){
          description=description
            .replace(/(?:विशेष\s*)?(?:पूजा\s*)?मुहूर्त\s*[=:：-]*\s*शाम?\s*\d{1,2}[.:：]\d{1,2}\s*[-–—to]+\s*\d{1,2}[.:：]\d{1,2}\s*(?:AM|PM|am|pm|पूर्वाह्न|अपराह्न)?/gi,"")
            .replace(/\s{2,}/g," ")
            .trim();
        }
        if (/(?:स्तोत्र|स्तुति)/.test(description) && !description.includes("/p/stotra.html")) {
          description+=" <a href=\"https://ourhindudharm.blogspot.com/p/stotra.html?m=1\" target=\"_blank\" rel=\"noopener noreferrer\">स्तोत्रात्मक उपासना के आलेखों की सूची</a>।";
        }
        renderDescription(desc,description,cardLinkUrls);content.appendChild(desc);
      }
      if(regionalNote){
        var folkNote=document.createElement("p");
        folkNote.className="desc kumaon-folk-note";
        folkNote.textContent=regionalNote;
        content.appendChild(folkNote);
        card.dataset.search+=" "+normalizeSearch(regionalNote);
      }
      var rakshaGuidance=rakshaBandhanShastraGuidance(item);
      if(rakshaGuidance){
        var rakshaNote=document.createElement("p");rakshaNote.className="desc";
        rakshaNote.textContent=rakshaGuidance;content.appendChild(rakshaNote);
      }
      if(item.saraswatiLocation){
        var locationNote=document.createElement("div");
        locationNote.className="saraswati-location";
        locationNote.textContent="स्थान: "+item.saraswatiLocation;
        locationNote.style.cssText="font-size:10px;line-height:1.35;color:#74685a;margin-top:4px";
        content.appendChild(locationNote);
      }
      var punyaGuidance=item.description&&conciseAncestralDescription(item)!==null?"":festivalPunyaGuidance(item);
      if(punyaGuidance){
        var punyaNote=document.createElement("p");punyaNote.className="desc";
        punyaNote.textContent=punyaGuidance;content.appendChild(punyaNote);
      }
      if(isVaruniFestival(item))appendVaruniConjunction(item,content);
      else appendMuhurta(item,String(item.muhurtaDate||item.date||""),content,token);
      var links=document.createElement("div");links.className="links";
      var mainLink=makeLink(item.articleUrl,item.articleLabel,cardLinkUrls);
      if(mainLink)links.appendChild(mainLink);
      else if(item.articleUrl&&!safeUrl(item.articleUrl)&&item.articleLabel){var citation=document.createElement("span");citation.textContent=item.articleLabel;links.appendChild(citation);}
      var secondaryLink=makeLink(item.secondaryArticleUrl,item.secondaryArticleLabel,cardLinkUrls);
      if(secondaryLink)links.appendChild(secondaryLink);
      else if(item.secondaryArticleUrl&&!safeUrl(item.secondaryArticleUrl)&&item.secondaryArticleLabel){var secondaryCitation=document.createElement("span");secondaryCitation.textContent=item.secondaryArticleLabel;links.appendChild(secondaryCitation);}

      // चुनी हुई पर्व-तारीख़ के लिए मुख्य पंचांग का सीधा लिंक।
      // केवल वैध YYYY-MM-DD तारीख़ पर लिंक बनता है; गणना यहाँ दोबारा नहीं होती।
      var panchangDate=String(item.date||"");
      if(/^\d{4}-\d{2}-\d{2}$/.test(panchangDate)){
        var panchangDateCheck=new Date(panchangDate+"T12:00:00.000Z");
        if(!Number.isNaN(panchangDateCheck.getTime())&&
           panchangDateCheck.getUTCFullYear()===Number(panchangDate.slice(0,4))&&
           panchangDateCheck.getUTCMonth()+1===Number(panchangDate.slice(5,7))&&
           panchangDateCheck.getUTCDate()===Number(panchangDate.slice(8,10))){
          var panchangUrl=new URL("https://ourhindudharm.blogspot.com/p/panchang-today.html");
          panchangUrl.searchParams.set("date",panchangDate);
          var sharedLocation=getLocalLocation();
          if(Number.isFinite(Number(sharedLocation.lat))&&Number.isFinite(Number(sharedLocation.lon))&&isValidTimeZone(sharedLocation.timeZone)){
            panchangUrl.searchParams.set("locLat",String(sharedLocation.lat));
            panchangUrl.searchParams.set("locLon",String(sharedLocation.lon));
            panchangUrl.searchParams.set("locTz",sharedLocation.timeZone);
            if(["provided","estimated"].includes(sharedLocation.elevationStatus)){
              panchangUrl.searchParams.set("locElevation",String(sharedLocation.elevation));
              panchangUrl.searchParams.set("locElevationStatus",sharedLocation.elevationStatus);
            }
            if(sharedLocation.name)panchangUrl.searchParams.set("locName",sharedLocation.name);
            if(sharedLocation.city)panchangUrl.searchParams.set("locCity",sharedLocation.city);
            if(sharedLocation.state)panchangUrl.searchParams.set("locState",sharedLocation.state);
            if(sharedLocation.country)panchangUrl.searchParams.set("locCountry",sharedLocation.country);
            if(sharedLocation.countryCode)panchangUrl.searchParams.set("locCountryCode",sharedLocation.countryCode);
          }
          var panchangLink=makeLink(panchangUrl.href,"इस दिन का पंचांग देखें",cardLinkUrls);
          if(panchangLink)links.appendChild(panchangLink);
        }
      }

      // ग्रहण की प्रविष्टि पर मौजूदा Blogger ग्रहण-पंचांग का लिंक दें।
      // मासिक सूची में ग्रहण की भारी गणना दोबारा शुरू नहीं होती।
      var eclipseText=String(item.title||"")+" "+String(item.category||"");
      var isEclipseEvent=/ग्रहण|grahan|eclipse/i.test(eclipseText);
      var eclipsePageUrl="https://ourhindudharm.blogspot.com/p/grahan-panchang.html";
      var eclipsePageKey=linkKey(eclipsePageUrl);
      var hasEclipsePageLink=!!(eclipsePageKey&&cardLinkUrls.has(eclipsePageKey));
      if(isEclipseEvent&&!hasEclipsePageLink){
        var eclipseLink=makeLink(eclipsePageUrl,"सूतक, मंत्र-जप एवं पुरश्चरण की जानकारी",cardLinkUrls);
        if(eclipseLink)links.appendChild(eclipseLink);
      }
      var calendarUrl=festivalCalendarLinks.urlFor(item);
      if(calendarUrl&&!reviewMode){
        var calendarLink=document.createElement("a");
        calendarLink.href=calendarUrl;
        calendarLink.target="_blank";
        calendarLink.rel="noopener noreferrer";
        calendarLink.referrerPolicy="no-referrer";
        calendarLink.textContent="Google Calendar में जोड़ें";
        links.appendChild(calendarLink);
      }
      if(links.childNodes.length)content.appendChild(links);
      if(reviewMode&&item.showReviewStatus!==false){
        var status=document.createElement("div");status.className="pill";
        if(item.reviewStatus==="user-confirmed-hard-copy"||item.reviewStatus==="approved"){
          status.classList.add("confirmed");
          status.textContent=item.reviewStatus==="approved"?"तारीख़ स्वीकृत":"तारीख़ की पुष्टि की गई";
        }else {status.classList.add("review");status.textContent="समीक्षा बाकी";}
        content.appendChild(status);
      }
      card.appendChild(content);eventsEl.appendChild(card);
      renderedCards.set(item,{signature:signature,card:card});
    });
    applyFilters();
    if(locationEclipseCalculationFailed&&!document.getElementById("ohd-eclipse-calculation-note")){
      var eclipseFailureNote=document.createElement("div");
      eclipseFailureNote.id="ohd-eclipse-calculation-note";
      eclipseFailureNote.className="note";
      eclipseFailureNote.style.marginTop="8px";
      eclipseFailureNote.textContent="इस स्थान के ग्रहण की दृश्यता अभी जाँची नहीं जा सकी। विस्तृत जानकारी के लिए ग्रहण-पंचांग खोलें।";
      var eclipseFailureLink=makeLink("https://ourhindudharm.blogspot.com/p/grahan-panchang.html?m=1","ग्रहण-पंचांग खोलें");
      if(eclipseFailureLink)eclipseFailureNote.appendChild(eclipseFailureLink);
      eventsEl.appendChild(eclipseFailureNote);
    }
    // Keep intermediate renders free of deep-link scrolling. loadMonth() focuses
    // only after the final enriched card list is rendered, so later card insertion
    // cannot pull the visitor away from the requested festival.
  }
  async function fetchDwadashiYear(year,signal){
    var url="https://ourhindudharm.github.io/Panchang/data/dwadashi/"+year+".json";
    try{
      var response=await fetch(url,{signal:signal,cache:"no-cache"});
      if(!response.ok)return null;
      var data=await response.json();
      if(Number(data.year)!==Number(year)||data.status!=="approved"||!Array.isArray(data.tithis))return null;
      // वार्षिक तिथि-निर्णय स्थान-विशिष्ट है। दूसरे शहर में पिथौरागढ़ की तारीख़ें न दिखाएँ।
      var location=getLocalLocation();
      var annualLocation=data.location||{};
      var sameLatitude=Number.isFinite(Number(annualLocation.latitude))&&Math.abs(Number(annualLocation.latitude)-location.lat)<=0.01;
      var sameLongitude=Number.isFinite(Number(annualLocation.longitude))&&Math.abs(Number(annualLocation.longitude)-location.lon)<=0.01;
      if(!sameLatitude||!sameLongitude)return null;
      return data;
    }catch(_){return null}
  }
  function mergeAnnualDwadashiEvents(data,annual,year,month){
    if(!annual||annual.status!=="approved"||Number(annual.year)!==Number(year)||!Array.isArray(annual.tithis))return data;
    var events=Array.isArray(data.events)?data.events.slice():[];
    function validAnnualDate(date){
      if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number(date.slice(0,4))!==Number(year)||Number(date.slice(5,7))!==Number(month))return false;
      var instant=new Date(date+"T00:00:00Z");
      return Number.isFinite(instant.getTime())&&instant.toISOString().slice(0,10)===date;
    }
    // वार्षिक पंचांग से सभी शुक्ल/कृष्ण द्वादशी की वास्तविक तिथि-उपस्थिति
    // मासिक सूची में जोड़ें; ये तिथि-सूचनाएँ व्रत-निर्णय का विकल्प नहीं हैं।
    (Array.isArray(annual.tithiDates)?annual.tithiDates:[]).forEach(function(item){
      if(!item||!validAnnualDate(item.date))return;
      if(item.observedAtSunrise!==true&&item.observedAtNoon!==true)return;
      var date=item.date;
      var paksha=String(item.paksha||"");
      if(!/^(शुक्ल|कृष्ण)$/.test(paksha)||!item.month)return;
      var tithiLabel=String(item.month)+" "+paksha+" द्वादशी";
      var exists=events.some(function(event){
        return String(event.date||"")===date&&String(event.hinduTithi||"")===tithiLabel;
      });
      if(exists)return;
      var observation=[];
      if(item.observedAtSunrise)observation.push("सूर्योदय पर");
      if(item.observedAtNoon)observation.push("दोपहर में");
      events.push({
        date:date,
        title:tithiLabel,
        description:"पंचांग गणना में "+(observation.join(" एवं ")||"")+
          " द्वादशी तिथि की उपस्थिति। यह तिथि-सूचना है; किसी विशेष व्रत का दिन व्रत-विशेष के शास्त्रीय नियम से निर्धारित होगा।",
        category:"द्वादशी तिथि",
        reviewStatus:"approved",
        calculationStatus:"panchang-engine-calculated",
        hinduTithi:tithiLabel,
        dwadashiTithi:true
      });
    });
    annual.tithis.forEach(function(record){
      if(!record||record.status!=="approved"||!validAnnualDate(record.selectedDate))return;
      var date=record.selectedDate;
      var names=(Array.isArray(record.displayNames)?record.displayNames:[])
        .map(function(name){return String(name||"").trim()}).filter(Boolean);
      if(!names.length&&Array.isArray(record.observances)){
        names=record.observances.map(function(item){return String(item?.name||"").trim()}).filter(Boolean);
      }
      if(!names.length)return;
      var paksha=String(record.paksha||"");
      var tithiLabel=String(record.month||"")+" "+paksha+" द्वादशी";
      var observances=Array.isArray(record.observances)?record.observances:[];
      function normalizeName(value){
        return String(value||"").normalize("NFC")
          .replace(/[\s\-–—।|\/.,:;()]+/g,"")
          .toLocaleLowerCase("hi");
      }
      function isMatchingDwadashiEvent(item){
        if(String(item.date||"")!==date||/एकादशी|पारण|parana/i.test(String(item.title||"")))return false;
        return String(item.hinduTithi||"").includes(record.month)&&
          String(item.hinduTithi||"").includes(paksha)&&
          /द्वादशी/.test(String(item.hinduTithi||""))&&
          (/द्वादशी/.test(String(item.category||""))||/द्वादशी/.test(String(item.title||"")));
      }
      names.forEach(function(name){
        var key=normalizeName(name);
        if(!key)return;
        var matches=events.filter(isMatchingDwadashiEvent);
        var existing=matches.find(function(item){return normalizeName(item.title)===key;});
        if(!existing){
          var partial=matches.filter(function(item){return normalizeName(item.title).includes(key);});
          if(partial.length===1)existing=partial[0];
        }
        var observance=observances.find(function(item){
          return normalizeName(item?.name)===key;
        })||null;
        var details=observance
          ? [observance.name,observance.deity,observance.shortDetail].filter(Boolean).join(" — ")
          : "";
        if(existing){
          if(details&&!String(existing.description||"").includes(details)){
            existing.description=[existing.description,details].filter(Boolean).join("\n\n");
          }
          if(!Array.isArray(existing.dwadashiAliases))existing.dwadashiAliases=[];
          if(!existing.dwadashiAliases.includes(name))existing.dwadashiAliases.push(name);
          return;
        }
        // एक ही मास-पक्ष की अलग-अलग द्वादशी-पूजाएँ अलग cards रहेंगी।
        events.push({
          date:date,
          title:name,
          description:details,
          category:"द्वादशी व्रत",
          reviewStatus:"approved",
          calculationStatus:"tithi-derived",
          hinduTithi:tithiLabel,
          dwadashiAliases:[name]
        });
      });
    });

    // किसी parent तिथि का पूरा समूह needs-review हो सकता है, जबकि उसके
    // कुछ नामित observances अलग से स्रोत/काल-नियम के आधार पर approved हों।
    // ऐसे में केवल उन्हीं व्यक्तिगत स्वीकृतियों को प्रकाशित करें।
    (Array.isArray(annual.tithis)?annual.tithis:[]).forEach(function(record){
      if(!record||record.status==="approved")return;
      var reviews=Array.isArray(record.observanceDateReviews)?record.observanceDateReviews:[];
      var observances=[]
        .concat(Array.isArray(record.observances)?record.observances:[])
        .concat(Array.isArray(record.conditionalObservances)?record.conditionalObservances:[]);
      reviews.forEach(function(review){
        if(!review||review.reviewStatus!=="approved")return;
        if(!validAnnualDate(review.selectedDate))return;
        var date=review.selectedDate;
        var observance=observances.find(function(item){
          return item&&String(item.id||"")===String(review.observanceId||"");
        });
        if(!observance)return;
        var name=String(observance.name||review.name||"").trim();
        if(!name)return;
        var paksha=String(record.paksha||"");
        var masa=String(record.month||"");
        if(!masa||!/^(शुक्ल|कृष्ण)$/.test(paksha))return;
        var tithiLabel=masa+" "+paksha+" द्वादशी";
        var details=[observance.name,observance.deity,observance.shortDetail].filter(Boolean).join(" — ");
        var matches=events.filter(function(item){
          return String(item.date||"")===date&&
            String(item.hinduTithi||"").includes(masa)&&
            String(item.hinduTithi||"").includes(paksha)&&
            /द्वादशी/.test(String(item.hinduTithi||""))&&
            !/एकादशी|पारण|parana/i.test(String(item.title||""));
        });
        function normalizeName(value){
          return String(value||"").normalize("NFC")
            .replace(/[\s\-–—।|\/.,:;()]+/g,"")
            .toLocaleLowerCase("hi");
        }
        var key=normalizeName(name);
        var existing=matches.find(function(item){return normalizeName(item.title)===key;});
        if(!existing){
          var partial=matches.filter(function(item){return normalizeName(item.title).includes(key);});
          if(partial.length===1)existing=partial[0];
        }
        if(existing){
          if(details&&!String(existing.description||"").includes(details)){
            existing.description=[existing.description,details].filter(Boolean).join("\n\n");
          }
          if(!Array.isArray(existing.dwadashiAliases))existing.dwadashiAliases=[];
          if(!existing.dwadashiAliases.includes(name))existing.dwadashiAliases.push(name);
          return;
        }
        events.push({
          date:date,
          title:name,
          description:details,
          category:"द्वादशी व्रत",
          reviewStatus:"approved",
          calculationStatus:"individually-reviewed-observance",
          hinduTithi:tithiLabel,
          dwadashiAliases:[name],
          dwadashiDateRole:String(review.dateRole||"")
        });
      });
    });
    return Object.assign({},data,{events:events});
  }

  const partialAnnualCache=new Map();
  async function loadPartialMonth(year,month,signal,onFirstMonth){
    if(signal.aborted)throw new DOMException("Aborted","AbortError");
    const location=normalizeFestivalObserver(getLocalLocation());
    const canonical=isCanonicalFestivalObserver(location);
    const scope=canonical?"Pithoragarh, India":location.name;
    const key=canonical?"pithoragarh:"+year:festivalObserverCacheKey(year,location);
    let data=partialAnnualCache.get(key);
    if(canonical||data)cancelLocalFestivalYear();
    if(!data){
      if(canonical){
        const response=await fetch("https://ourhindudharm.github.io/Panchang/data/festivals/partial-"+year+".json",{signal,cache:"no-cache"});
        if(!response.ok)throw new Error("Partial year unavailable");
        data=await response.json();
      }else{
        data=await loadLocalFestivalYear(year,location,month,first=>{
          if(!signal.aborted)onFirstMonth({...first,locationName:location.name});
        });
      }
      if(signal.aborted)throw new DOMException("Aborted","AbortError");
      if(!isPartialFestivalYear(data,year,scope))throw new Error("Invalid observer-specific annual data");
    }
    const result=partialFestivalMonth(data,year,month,scope);
    if(!result)throw new Error("Invalid partial month");
    // Map insertion order is the eviction order. Refresh only successful
    // reads, without expanding the two-city-year memory budget.
    partialAnnualCache.delete(key);
    partialAnnualCache.set(key,data);
    if(partialAnnualCache.size>2)partialAnnualCache.delete(partialAnnualCache.keys().next().value);
    // Keep the adjacent month’s start evidence from the same location
    // and year; future calendars do not have legacy per-month JSON files.
    const previousSharadStart=month===10?data.events.find(item=>
      String(item.date).startsWith(year+"-09-")&&/शारदीय नवरात्र.*प्रारम्?भ/.test(String(item.title||""))):null;
    return {...result,locationName:location.name,previousSharadStart};
  }
  async function loadMonth(preserveViewportAnchor){
    var anchorTop=preserveViewportAnchor&&preserveViewportAnchor.isConnected
      ?preserveViewportAnchor.getBoundingClientRect().top:null;
    function restoreViewportAnchor(){
      if(token!==requestToken||anchorTop===null||!preserveViewportAnchor||!preserveViewportAnchor.isConnected)return;
      window.requestAnimationFrame(function(){
        if(token!==requestToken||!preserveViewportAnchor.isConnected)return;
        var delta=preserveViewportAnchor.getBoundingClientRect().top-anchorTop;
        if(Math.abs(delta)>1)window.scrollBy(0,delta);
      });
    }
    searchInput.value="";
    syncFestivalQueryClear();
    var token=++requestToken;
    locationEclipseCalculationFailed=false;
    updateCalendarExport(null);
    renderedCards=new WeakMap();
    // नई navigation पर पुराने अटके हुए request को रद्द करें।
    if(activeMonthRequest){activeMonthRequest.abort();activeMonthRequest=null;}
    var controller=new AbortController();
    activeMonthRequest=controller;
    var year=Number(yearSelect.value),month=Number(monthSelect.value);
    var timeoutId=setTimeout(function(){controller.abort();},isPartialPublishedYear(year)?185000:15000);
    if(!isPartialPublishedYear(year))cancelLocalFestivalYear();
    syncMonthNavigationButtons();
    listTitle.textContent=months[month-1]+" "+year+" के व्रत-पर्व";
    countEl.textContent="लोड हो रहा है…";
    eventsEl.replaceChildren();
    var loading=document.createElement("div");loading.className="empty";loading.textContent="इस महीने की सूची लोड हो रही है…";eventsEl.appendChild(loading);
    var url="https://ourhindudharm.github.io/Panchang/data/festivals/"+year+"-"+String(month).padStart(2,"0")+".json";
    var renderedCatalog=false,firstMonth=null;
    try{
      if(isPartialPublishedYear(year)){
        var partial=await loadPartialMonth(year,month,controller.signal,first=>{
          if(token!==requestToken)return;
          firstMonth=first;
          render(first,year,month,token);
          restoreViewportAnchor();
        });
        if(token!==requestToken)return;
        // Keep the independent selected-observer dates, then add only
        // genuinely local eclipse cards. No legacy date replacements.
        if(firstMonth){
          // Keep already rendered controls and their in-flight time details
          // when the audited full list adds more cards around them.
          const firstCards=new Map(firstMonth.events.map(e=>[JSON.stringify(e),e]));
          partial.events=partial.events.map(e=>firstCards.get(JSON.stringify(e))??e);
        }
        render(partial,year,month,token);
        renderedCatalog=true;
        restoreViewportAnchor();focusFestivalCard();
        // Enrich only already independently selected Saraswati dates.
        // Do not add or shift a future date from the legacy widget.
        const [eclipse,localSaraswati]=await Promise.all([
          buildLocationEclipseEvents(year,month,token),
          (month===9||month===10)?buildSaraswatiNakshatraEvents(partial,year,month,token).catch(error=>{
            console.warn("Saraswati timing unavailable",error);return [];
          }):Promise.resolve([])
        ]);
        if(token!==requestToken)return;
        locationEclipseCalculationFailed=eclipse.failed;
        const timedSaraswati=localSaraswati.filter(item=>partial.events.some(source=>
          source.date===item.date&&saraswatiCardKey(source)===saraswatiCardKey(item)));
        if(eclipse.events.length||timedSaraswati.length){
          render({...partial,events:uniqueMonthlyFestivalCards(
            mergeMonthlySaraswatiCards(partial.events,timedSaraswati,true).concat(eclipse.events))},year,month,token);
          restoreViewportAnchor();focusFestivalCard();
        }
        return;
      }
      var response=await fetch(url,{signal:controller.signal,cache:"no-cache"});
      if(!response.ok) throw new Error("not-found");
      var data=await response.json();
      if(token!==requestToken)return;
      if(!data||data.year!==year||data.month!==month||!Array.isArray(data.events))throw new Error("Invalid monthly catalog");
      // Reject misplaced or impossible dates before either rendering or exporting.
      // A corrupt entry must not hide the remaining valid month records.
      var monthPrefix=year+"-"+String(month).padStart(2,"0")+"-";
      var validEvents=data.events.filter(function(item){
        if(!item||typeof item.date!=="string"||!item.date.startsWith(monthPrefix)||!/^\d{4}-\d{2}-\d{2}$/.test(item.date)||typeof item.title!=="string"||!item.title.trim())return false;
        var instant=new Date(item.date+"T00:00:00Z");
        return Number.isFinite(instant.getTime())&&instant.toISOString().slice(0,10)===item.date;
      });
      if(validEvents.length!==data.events.length){
        console.warn("Invalid monthly festival entries omitted");
        data=Object.assign({},data,{events:validEvents});
      }
      data=Object.assign({},data,{events:separateMonthlyNavratriCards(data.events)});
      if(!reviewMode)updateCalendarExport(data,year,month);
      var dwadashiYearPromise=fetchDwadashiYear(year,controller.signal);
      // पहले उपलब्ध मासिक सूची दिखाएँ; नवरात्रि की गतिशील गणना के दौरान
      // उपयोगकर्ता को खाली loading screen पर प्रतीक्षा न करनी पड़े।
      if(data.events.length){render(data,year,month,token);renderedCatalog=true;restoreViewportAnchor();}
      var storedEvents=Array.isArray(data.events)?data.events:[];
      // 2026 आषाढ़ गुप्त नवरात्र के स्वीकृत कार्ड विशेष तिथि-व्याप्ति पर आधारित हैं:
      // 17 जुलाई को सूर्योदय-व्यापिनी तृतीया थी; चतुर्थी 06:28 पर शुरू होकर
      // 18 जुलाई के सूर्योदय से पहले समाप्त हुई (क्षय चतुर्थी)। इसलिए Drik के अनुसार
      // चन्द्रघंटा तथा कूष्माण्डा दोनों की पूजा 17 जुलाई को है।
      // सूर्योदय की एकल तिथि से बने dynamic cards कूष्माण्डा को हटा देते,
      // अतः इस सत्यापित वर्ष-मास में JSON के नौ देवी-पूजन कार्ड सुरक्षित रखें।
      var curatedAshadhaGupta2026=year===2026&&month===7&&storedEvents.some(function(item){
        return item.date==="2026-07-15"&&/आषाढ़ गुप्त नवरात्र प्रारम्भ/.test(String(item.title||""))&&item.reviewStatus==="approved";
      });
      var curatedSharadNavratri2026=year===2026&&month===10&&storedEvents.some(function(item){
        return item.date==="2026-10-11"&&/शारदीय नवरात्र प्रारम्भ/.test(String(item.title||""))&&item.reviewStatus==="approved";
      });
      // 2026 शारदीय नवरात्र में 18 अक्टूबर को सप्तमी सूर्योदय पर दोहराई गई;
      // 19 अक्टूबर को सूर्योदय पर अष्टमी और दिन में नवमी-व्याप्ति से महाष्टमी
      // तथा महानवमी दोनों हैं। इन सत्यापित स्थिर कार्डों को sunrise-only
      // dynamic सूची से बदलना नहीं है।
      var keepCuratedNavratri2026=curatedAshadhaGupta2026||curatedSharadNavratri2026;
      // स्वतंत्र गणनाएँ समानांतर चलाएँ: नवरात्रि की तिथि-जाँच और स्थानीय ग्रहण-जाँच।
      // इससे एक गणना पूरी होने तक दूसरी निष्क्रिय नहीं रहती।
      var parallelResults=await Promise.all([
        keepCuratedNavratri2026?Promise.resolve({events:[],recognized:false}):buildDynamicNavratriEvents(year,month,token).catch(function(error){
          console.warn("Dynamic Navratri calculation unavailable",error);
          return {events:[],recognized:false};
        }),
        buildLocationEclipseEvents(year,month,token)
      ]);
      if(token!==requestToken)return;
      var dynamicNavratri=parallelResults[0];
      var eclipseResult=parallelResults[1];
      locationEclipseCalculationFailed=eclipseResult.failed;
      var locationEclipseEvents=eclipseResult.events;
      // जब मास/तिथि से नवरात्रि सफलतापूर्वक पहचानी जाए, पुराने वर्ष-विशेष
      // दिनांक/मुहूर्त वाले दैनिक नवरात्र शीर्षकों को गतिशील प्रविष्टियों से बदलें।
      var observer=getLocalLocation();
      var preferReviewed=Math.abs(observer.lat-29.5828)<=0.01&&Math.abs(observer.lon-80.2182)<=0.01;
      data.events=mergeMonthlyNavratriCards(storedEvents,dynamicNavratri,preferReviewed);
      var computedSaraswatiEvents=await buildSaraswatiNakshatraEvents(data,year,month,token).catch(function(error){
        console.warn("Saraswati calculation unavailable",error);return [];
      });
      if(token!==requestToken)return;
      data.events=mergeMonthlySaraswatiCards(data.events,computedSaraswatiEvents,preferReviewed).concat(locationEclipseEvents);
      var approvedDwadashiYear=await dwadashiYearPromise;
      if(token!==requestToken)return;
      data=mergeAnnualDwadashiEvents(data,approvedDwadashiYear,year,month);
      data=Object.assign({},data,{events:uniqueMonthlyFestivalCards(data.events)});
      render(data,year,month,token);
      restoreViewportAnchor();
      focusFestivalCard();
    }catch(e){
      if(token!==requestToken)return;
      // A failed optional enrichment must not erase an already displayed catalog.
      if(!renderedCatalog&&firstMonth){
        // Retain real recurring cards if the background stage fails, but
        // never imply that the first batch was the whole calculated list.
        render({...firstMonth,progress:"month-stalled"},year,month,token);
        restoreViewportAnchor();focusFestivalCard();return;
      }
      if(renderedCatalog){
        console.warn("Monthly calendar enrichment unavailable",e);
        focusFestivalCard();return;
      }
      if(isPartialPublishedYear(year)){
        render({events:[]},year,month,token);
        restoreViewportAnchor();
        const location=getLocalLocation();
        countEl.textContent=location.timeZone!=="Asia/Kolkata"?"2031–2050 के लिए अभी भारतीय समय-क्षेत्र का शहर चुनें।":
          location.elevationStatus==="unknown"?"इस जगह की ऊँचाई उपलब्ध नहीं है। नज़दीकी शहर का नाम खोजकर चुनें।":
          "चुने हुए स्थान की व्रत-पर्व सूची अभी उपलब्ध नहीं हुई। कृपया फिर प्रयास करें।";
        return;
      }
      if(e&&e.name==="AbortError"){
        render({events:[]},year,month,token);
        restoreViewportAnchor();
        countEl.textContent="लोड होने में समय लगा। कृपया फिर से महीना चुनें।";
      }else{
        // भविष्य-वर्ष की स्थिर JSON फ़ाइल न होने पर भी नवरात्रि पंचांग से बने।
        try{
          var fallbackData={events:[]};
          var fallbackNavratri=await buildDynamicNavratriEvents(year,month,token);
          fallbackData.events=fallbackNavratri.events;
          var fallbackSaraswati=await buildSaraswatiNakshatraEvents(fallbackData,year,month,token);
          if(token!==requestToken)return;
          fallbackData.events=fallbackData.events.concat(fallbackSaraswati);
          render(fallbackData,year,month,token);
          restoreViewportAnchor();
          focusFestivalCard();
          if(!fallbackData.events.length) countEl.textContent="इस महीने की स्थिर सूची उपलब्ध नहीं है; नवरात्रि की कोई गतिशील प्रविष्टि नहीं मिली।";
        }catch(fallbackError){
          if(token!==requestToken)return;
          render({events:[]},year,month,token);
          restoreViewportAnchor();
          countEl.textContent="स्थिर डेटा उपलब्ध नहीं है और गतिशील पंचांग-गणना भी पूरी नहीं हो सकी।";
        }
      }
    }finally{
      clearTimeout(timeoutId);
      if(token===requestToken)activeMonthRequest=null;
    }
  }
  function ensureYearOption(year){
    if(!publishedYearNavigation.has(year))return null;
    return Array.from(yearSelect.options).find(function(option){return option.value===String(year);})||null;
  }
  function syncMonthNavigationButtons(){
    var year=Number(yearSelect.value),month=Number(monthSelect.value);
    var atStart=!publishedYearNavigation.shift(year,month,-1),atEnd=!publishedYearNavigation.shift(year,month,1);
    var previous=document.getElementById("prevBtn");
    var next=document.getElementById("nextBtn");
    if(currentMonthBtn)currentMonthBtn.disabled=!publishedYearNavigation.has(getIndiaCalendarDate().getUTCFullYear());
    if(previous)previous.disabled=atStart;
    if(next)next.disabled=atEnd;
    var footerNav=widgetRoot.querySelector(".footer-month-nav");
    if(footerNav){
      var buttons=footerNav.querySelectorAll("button");
      if(buttons[0])buttons[0].disabled=atStart;
      if(buttons[1])buttons[1].disabled=atEnd;
    }
  }
  function loadSelectedMonth(anchor){
    const url=new URL(window.location.href);
    url.searchParams.set("year",yearSelect.value);
    url.searchParams.set("month",monthSelect.value);
    // A manual period selection ends the incoming link's festival/section focus.
    focusPending=false;
    for(const key of ["focus","focusTitle","specialFocus","specialType","special"])url.searchParams.delete(key);
    if(url.hash==="#events"||url.hash==="#special-punya-kaal")url.hash="";
    if(url.href!==window.location.href){
      try{window.history.replaceState(window.history.state,"",url);}
      catch(_){/* Embedded browsers can block history changes. Keep loading the month. */}
    }
    loadMonth(anchor);
  }
  function shiftMonth(delta,shouldScrollToHeading,preserveViewportAnchor){
    var y=Number(yearSelect.value),m=Number(monthSelect.value)+delta;
    if(!Number.isFinite(y)||!Number.isFinite(m))return;
    if(m<1){m=12;y--;}else if(m>12){m=1;y++;}
    if(!publishedYearNavigation.has(y)){syncMonthNavigationButtons();return;}
    ensureYearOption(y);
    yearSelect.value=String(y);
    monthSelect.value=String(m).padStart(2,"0");
    syncMonthNavigationButtons();
    loadSelectedMonth(preserveViewportAnchor);
    // Only the top navigation intentionally moves the reader to the month heading.
    // Footer navigation keeps the reader near the controls they just used.
    if(shouldScrollToHeading!==false){
      var monthHeading=listTitle&&listTitle.closest(".summary")||listTitle;
      if(monthHeading){
        window.requestAnimationFrame(function(){
          var top=monthHeading.getBoundingClientRect().top+window.pageYOffset-12;
          window.scrollTo({top:Math.max(0,top),behavior:"smooth"});
        });
      }
    }
  }
  function ensureFooterMonthNav(){
    var footer=widgetRoot.querySelector("footer");
    var nav=widgetRoot.querySelector(".footer-month-nav");
    if(!nav){
      nav=document.createElement("nav");
      nav.className="footer-month-nav";
      nav.setAttribute("aria-label","महीने बदलें");
      var prev=document.createElement("button");
      prev.type="button";prev.textContent="← पिछला महीना";
      var nextButton=document.createElement("button");
      nextButton.type="button";nextButton.textContent="अगला महीना →";
      nav.appendChild(prev);nav.appendChild(nextButton);
    }
    var navButtons=nav.querySelectorAll("button");
    if(navButtons[0]&&!navButtons[0].dataset.ohdNavBound){
      navButtons[0].dataset.ohdNavBound="1";
      navButtons[0].addEventListener("click",function(event){event.preventDefault();shiftMonth(-1,false,event.currentTarget);});
    }
    if(navButtons[1]&&!navButtons[1].dataset.ohdNavBound){
      navButtons[1].dataset.ohdNavBound="1";
      navButtons[1].addEventListener("click",function(event){event.preventDefault();shiftMonth(1,false,event.currentTarget);});
    }
    // महीने बदलने के बटन उपयोग-निर्देश शीर्षक के ठीक ऊपर रहें, पृष्ठ के सबसे नीचे नहीं।
    var guide=widgetRoot.querySelector("#ohd-monthly-usage-guide, section.note[aria-labelledby='howToUseTitle']");
    if(guide&&guide.parentNode){
      guide.parentNode.insertBefore(nav,guide);
    }else if(footer){
      footer.insertBefore(nav,footer.firstChild);
    }
  }
  function goToCurrentMonth(){
    var now=getIndiaCalendarDate();
    var year=now.getUTCFullYear();
    if(!ensureYearOption(year))return;
    yearSelect.value=String(year);
    monthSelect.value=String(now.getUTCMonth()+1).padStart(2,"0");
    syncMonthNavigationButtons();
    loadSelectedMonth();
  }
  locationSearchBtn.addEventListener("click",searchLocation);
  locationInput.addEventListener("input",function(){
    ++locationSearchGeneration;
    if(locationSearchController){locationSearchController.abort();locationSearchController=null;}
    locationSuggestions.replaceChildren();
    locationSearchBtn.disabled=false;locationSearchBtn.textContent="खोजें";
    syncLocationClear();syncLocationStatus();
  });
  locationInput.addEventListener("keydown",function(event){
    if(event.key!=="Enter" || event.isComposing || event.keyCode===229) return;
    event.preventDefault();
    searchLocation();
  });
  ensureFooterMonthNav();
  ensureRelatedMuhurtaFooter(widgetRoot,{currentPath:"/p/masik-vrat-parv.html"});
  syncLocationUI();
  searchInput.addEventListener("input",applyFilters);
  monthSelect.addEventListener("change",()=>loadSelectedMonth());
  yearSelect.addEventListener("change",()=>loadSelectedMonth());
  document.getElementById("prevBtn").addEventListener("click",function(event){
    event.preventDefault();shiftMonth(-1);
  });
  document.getElementById("nextBtn").addEventListener("click",function(event){
    event.preventDefault();shiftMonth(1);
  });
  if(currentMonthBtn) currentMonthBtn.addEventListener("click",function(event){
    event.preventDefault();goToCurrentMonth();
  });
  // पेज हर वर्ष अपने-आप वर्तमान महीने से खुले; पुराने/आने वाले वर्ष भी नेविगेशन में जुड़ सकें।
  var initialDate=getIndiaCalendarDate();
  var requestedYear=Number(pageParams.get("year"));
  var requestedMonth=Number(pageParams.get("month"));
  var validRequestedMonth=publishedYearNavigation.has(requestedYear)&&
    Number.isInteger(requestedMonth)&&requestedMonth>=1&&requestedMonth<=12;
  if(validRequestedMonth){
    initialDate=new Date(Date.UTC(requestedYear,requestedMonth-1,1,12,0,0));
  }
  var initialPeriod=publishedYearNavigation.initial(initialDate.getUTCFullYear(),initialDate.getUTCMonth()+1);
  if(!validRequestedMonth&&requestedYear&&!publishedYearNavigation.has(requestedYear))focusPending=false;
  yearSelect.value=String(initialPeriod.year);
  monthSelect.value=String(initialPeriod.month).padStart(2,"0");
  syncMonthNavigationButtons();
  syncLocationUI();
  async function startWithSavedCity(){
    var saved;
    try{saved=window.localStorage.getItem(publicCityPreferenceKey);}catch(_){}
    if(saved){
      var selection=locationSelectionGeneration, search=locationSearchGeneration;
      var restored=await withPublicCityPreference(module=>module.restorePublicCityId(saved));
      if(restored&&selection===locationSelectionGeneration&&search===locationSearchGeneration){
        selectedLocationInSession=restored;
        locationInput.value=restored.city||restored.name;
        syncLocationUI();
      }
    }
    // A manual city/period interaction may already have loaded a month.
    if(!requestToken||restored&&selectedLocationInSession===restored)loadMonth();
  }
  void startWithSavedCity();
})();
