// Shared by the standalone page and the Blogger widget. Older Blogger snippets
// have no section markup; install it next to the event list at first use.
export function createMonthlySpecialCalendar(getLocalLocation, yearSelect, monthSelect, eventsEl, options = {}) {
  const sectionTitle = options.sectionTitle || "इस महीने — विशेष साधना काल";
  if (!document.getElementById("special-punya-kaal")) {
    eventsEl.insertAdjacentHTML("afterend", `<div id="special-punya-kaal-sentinel" class="special-punya-kaal-sentinel" aria-hidden="true"></div>
<section id="special-punya-kaal" class="special-calendar" aria-label="इस महीने — विशेष साधना काल" hidden>
  <details id="specialPunyaKaalDetails" open>
    <summary>इस महीने — विशेष साधना काल</summary>
    <div id="specialPunyaKaalContent" class="special-calendar-content"></div>
  </details>
</section>`);
  }
  // Some Blogger templates remove empty nodes; repair a missing lazy-load sentinel.
  if(!document.getElementById("special-punya-kaal-sentinel")){
    document.getElementById("special-punya-kaal").insertAdjacentHTML("beforebegin", '<div id="special-punya-kaal-sentinel" class="special-punya-kaal-sentinel" aria-hidden="true"></div>');
  }
  // Normalize pre-existing markup too, including older Blogger snippets.
  const specialSection=document.getElementById("special-punya-kaal");
  specialSection.setAttribute("aria-label",sectionTitle);
  const specialHeading=document.getElementById("specialPunyaKaalDetails")?.querySelector("summary");
  if(specialHeading)specialHeading.textContent=sectionTitle;
  // Keep old fragment links and query-only links working. A bounded landing
  // correction handles late Blogger headers/ads/fonts, never a user's scroll.
  const params=new URLSearchParams(window.location.search);
  const focusDate=params.get("specialFocus")||"";
  const focusType=params.get("specialType")||"";
  const focusYear=Number(params.get("year")),focusMonth=Number(params.get("month"));
  const requestedPrecise=params.has("specialFocus")||params.has("specialType");
  const precise=/^\d{4}-\d{2}-\d{2}$/.test(focusDate)&&["vyatipata-mahapat","vaidhriti-mahapat"].includes(focusType);
  // A malformed or incomplete exact link must not highlight an unrelated
  // event merely because it also contains a legacy section hash.
  const invalidPrecise=requestedPrecise&&!precise;
  const legacyHash=()=>window.location.hash==="#special-punya-kaal";
  let focusPending=!invalidPrecise&&(legacyHash()||params.get("special")==="mahapat"||precise);
  let focusReady=null, focusGeneration=0, landing=null, landingTimers=[], highlightTimer=null;
  function clearLanding(){
    focusGeneration++;
    for(const timer of landingTimers)window.clearTimeout(timer);
    landingTimers=[];
    if(highlightTimer!==null)window.clearTimeout(highlightTimer);
    highlightTimer=null;
    if(landing){landing.style.outline="";landing.style.outlineOffset="";}
    landing=null;
  }
  function cancelFocus(){focusPending=false;clearLanding();}
  function onScrollKey(event){
    if(["ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(event.key)&&!event.altKey&&!event.ctrlKey&&!event.metaKey)cancelFocus();
  }
  // Cancel even while the catalogue is loading; a reader who interacts
  // must not be pulled back by a delayed automatic scroll.
  window.addEventListener("wheel",cancelFocus,{passive:true});
  window.addEventListener("touchmove",cancelFocus,{passive:true});
  window.addEventListener("keydown",onScrollKey);
  window.addEventListener("pointerdown",event=>{
    if(event.pointerType==="mouse"&&event.clientX>=document.documentElement.clientWidth-16)cancelFocus();
  },{passive:true});
  function tryFocus(){
    if(!focusPending||!focusReady)return;
    const {token,year,month}=focusReady;
    if(!currentRequest(token,year,month))return;
    const section=document.getElementById("special-punya-kaal");
    const details=document.getElementById("specialPunyaKaalDetails");
    if(!section||section.hidden||!details)return;
    const cards=Array.from(section.querySelectorAll(".special-kaal-card"));
    const target=precise
      ?cards.find(card=>card.dataset.specialDate===focusDate&&card.dataset.specialType===focusType)
      :cards.find(card=>card.dataset.specialType==="vyatipata-mahapat"||card.dataset.specialType==="vaidhriti-mahapat");
    if(!target&&precise){cancelFocus();return;}
    clearLanding();
    const generation=focusGeneration;
    details.open=true;
    const destination=target||section;
    function land(){
      if(generation!==focusGeneration||!currentRequest(token,year,month)||!destination.isConnected||section.hidden||!details.open)return;
      const top=destination.getBoundingClientRect().top+window.pageYOffset-100;
      if(Math.abs(window.pageYOffset-Math.max(0,top))>8)window.scrollTo({top:Math.max(0,top),behavior:"auto"});
      options.onFocus?.(destination);
    }
    window.requestAnimationFrame(()=>window.requestAnimationFrame(()=>{
      if(!focusPending||generation!==focusGeneration||!currentRequest(token,year,month)||!destination.isConnected||section.hidden)return;
      focusPending=false;
      landing=destination;
      land();
      destination.style.outline="3px solid #d97706";
      destination.style.outlineOffset="3px";
      highlightTimer=window.setTimeout(()=>{destination.style.outline="";destination.style.outlineOffset="";highlightTimer=null;},3000);
      for(const delay of [250,750,1500,3000,5000]){
        landingTimers.push(window.setTimeout(land,delay));
      }
    }));
  }
  window.addEventListener("hashchange",()=>{
    if(invalidPrecise||!legacyHash()){cancelFocus();return;}
    if((focusYear&&Number(yearSelect.value)!==focusYear)||(focusMonth&&Number(monthSelect.value)!==focusMonth))return;
    focusPending=true;
    tryFocus();
  });
  var specialPunyaKaalRequest=0;
  var lastRenderKey=null;
  // Preserve the reader's last choice within this page, even across empty months.
  let mahapataGuideOpen=false;
  function clearSpecialContent(content){
    const guide=content.querySelector(".special-mahapata-guide");
    if(guide)mahapataGuideOpen=guide.open;
    content.replaceChildren();
  }
  var specialDateTimeFormatter=new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit",hourCycle:"h23",numberingSystem:"latn"});
  var specialDateFormatter=new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",weekday:"long",day:"numeric",month:"long",year:"numeric"});
  var specialPunyaKaalApprovalPromise=import("./special-punya-kaal-public-approval.mjs");
  function formatSpecialPunyaKaalDateTime(value){
    var date=new Date(value);
    if(Number.isNaN(date.getTime()))return "";
    var parts=specialDateTimeFormatter.formatToParts(date);
    var values=Object.fromEntries(parts.map(function(part){return [part.type,part.value];}));
    var hour=Number(values.hour);
    var period=hour<4?"रात्रि":hour<12?"प्रातः":hour<16?"अपराह्ण":hour<19?"सायं":"रात्रि";
    if(hour===12)period="मध्याह्न";
    return values.day+" "+values.month+", "+period+" "+(hour%12||12)+":"+values.minute+" बजे";
  }
  // Render approved geocentric Mahapata records immediately.
  function renderApproved(approved){
    var section=document.getElementById("special-punya-kaal");
    var content=document.getElementById("specialPunyaKaalContent");
    var details=document.getElementById("specialPunyaKaalDetails");
    var renderKey=JSON.stringify(approved);
    if(renderKey===lastRenderKey)return;
    lastRenderKey=renderKey;
    clearSpecialContent(content);
    section.hidden=!approved.length;
    if(!approved.length)return;
    if(approved.some(item=>item.isMahapata)){
      var zone=document.createElement("p");zone.className="special-kaal-zone";
      zone.textContent="महापात का समय — भारतीय मानक समय (IST)";
      content.appendChild(zone);
    }
    approved.forEach(function(item){
      var card=document.createElement("article");card.className="special-kaal-card";
      card.dataset.specialDate=item.date;card.dataset.specialType=item.type||"";
      var title=document.createElement("div");title.className="special-kaal-title";title.textContent=item.labels[0];card.appendChild(title);
      var date=document.createElement("div");date.className="special-kaal-date";
      date.textContent=(item.isMahapata?"स्पर्श की तिथि ":"संयोग की तिथि: ")+specialDateFormatter.format(new Date(item.date+"T12:00:00+05:30"));
      card.appendChild(date);
      var time=document.createElement("div");time.className="special-kaal-time";
      time.textContent=(item.isMahapata?"स्पर्श ":"संयोग आरंभ : ")+formatSpecialPunyaKaalDateTime(item.startTime)
        +(item.isMahapata?" · मोक्ष ":" · संयोग समाप्ति : ")+formatSpecialPunyaKaalDateTime(item.endTime);
      card.appendChild(time);
      if(item.isMahapata){
        const middles=item.middleTimes??(item.middleTime?[item.middleTime]:[]);
        middles.forEach((instant,index)=>{
          const middle=document.createElement("div");
          middle.className="special-kaal-middle";
          const label=middles.length>1?"मध्य-बिंदु "+(index+1):"मध्यकाल";
          middle.textContent=label+" : "+formatSpecialPunyaKaalDateTime(instant);
          card.appendChild(middle);
        });
        var minutes=Math.round((Date.parse(item.endTime)-Date.parse(item.startTime))/60000);
        if(Number.isFinite(minutes)&&minutes>=0){
          var duration=document.createElement("div");
          duration.className="special-kaal-duration";
          duration.textContent="अवधि : "+Math.floor(minutes/60)+" घंटे "+(minutes%60)+" मिनट";
          card.appendChild(duration);
        }

      }
      content.appendChild(card);
    });

    if(approved.some(item=>item.isMahapata)){
      var guide=document.createElement("details");guide.className="special-mahapata-guide";
      guide.open=mahapataGuideOpen;
      var heading=document.createElement("summary");heading.className="punya-gyan-summary";heading.title="पंचांग ज्ञान";
      var book=document.createElementNS("http://www.w3.org/2000/svg","svg");
      for(const [key,value] of Object.entries({"aria-hidden":"true",focusable:"false",viewBox:"0 0 24 24",width:"19",height:"19",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round"}))book.setAttribute(key,value);
      var bookPath=document.createElementNS("http://www.w3.org/2000/svg","path");bookPath.setAttribute("d","M12 6C9 3.8 5.5 3.8 2.5 5v14c3-1.2 6.5-1.2 9.5 1 3-2.2 6.5-2.2 9.5-1V5c-3-1.2-6.5-1.2-9.5 1Zm0 0v14");book.appendChild(bookPath);
      heading.append(book,document.createTextNode("पंचांग ज्ञान — महापात"));guide.appendChild(heading);
      var guidance=document.createElement("p");
      guidance.className="special-kaal-guidance";
      guidance.textContent="महापात काल में विवाहादि मांगलिक कार्य वर्जित माने गए हैं, किन्तु स्नान, दान, जप, तप एवं होम का विशेष महत्त्व है। इस पुण्यकाल में साधक अपनी श्रद्धा एवं रुचि के अनुसार किसी भी देवी-देवता की ";
      var stotraLink=document.createElement("a");stotraLink.href="https://ourhindudharm.blogspot.com/p/stotra.html?m=1";stotraLink.target="_blank";stotraLink.rel="noopener noreferrer";stotraLink.textContent="स्तोत्रात्मक उपासना";
      guidance.append(stotraLink,document.createTextNode(" भी कर सकते हैं।"));
      var verse=document.createElement("blockquote");
      verse.className="special-kaal-verse";
      verse.textContent="स्नानदानजपश्राद्धव्रतहोमादिकर्मभिः । प्राप्यते सुमहच्छ्रेयस्तत्कालज्ञानतस्तथा ॥";
      guide.appendChild(verse);
      var reference=document.createElement("div");
      reference.textContent="— सूर्यसिद्धान्त, पाताधिकार ११.१८";
      guide.appendChild(reference);
      var meaning=document.createElement("p");
      meaning.textContent="अर्थ — पातकाल में स्नान, दान, जप, श्राद्ध, व्रत और होम आदि से महान् श्रेय प्राप्त होता है; इस काल के ज्ञान से भी श्रेय प्राप्त होता है।";
      guide.appendChild(meaning);
      guide.appendChild(guidance);
      content.appendChild(guide);
    }
    section.hidden=false;

  }
  function currentRequest(token,year,month){
    return token===specialPunyaKaalRequest&&Number(yearSelect.value)===year&&Number(monthSelect.value)===month;
  }
  async function loadSpecialPunyaKaal(year,month,token,layoutReady){
    try{
      var approval=await specialPunyaKaalApprovalPromise;
      if(!currentRequest(token,year,month))return;
      renderApproved(approval.publicSpecialPunyaKaalMonth(null,year,month));
      // The list above this section must finish rendering before focus.
      await layoutReady;
      if(!currentRequest(token,year,month))return;
      focusReady={token,year,month};
      tryFocus();
    }catch(error){
      console.warn("Special calendar rendering unavailable",error);
    }
  }
  return function scheduleSpecialPunyaKaal(year,month,layoutReady){
    clearLanding();
    if(focusPending&&((focusYear&&focusYear!==year)||(focusMonth&&focusMonth!==month)))cancelFocus();
    focusReady=null;
    var token=++specialPunyaKaalRequest;
    lastRenderKey=null;
    document.getElementById("special-punya-kaal").hidden=true;
    clearSpecialContent(document.getElementById("specialPunyaKaalContent"));
    // Varuni-family dates are rendered separately beneath this calendar.
    // Never load the local ephemeris from the special calendar.
    loadSpecialPunyaKaal(year,month,token,layoutReady);
  };
}
