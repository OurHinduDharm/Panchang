import {findVaruniEvent} from "./shubh-varuni-records.mjs";
const root=document.getElementById("varuni-events"),status=document.getElementById("varuni-status");
const types=[["varuni","वारुणी योग"],["mahavaruni","महावारुणी योग"],["mahamahavaruni","महामहावारुणी योग"]];
const params=new URLSearchParams(location.search),focus=params.get("specialFocus"),type=params.get("specialType");
const isVaruniFocus=types.some(([key])=>key===type)&&/^\d{4}-\d{2}-\d{2}$/.test(focus||"");
const dateFmt=new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",weekday:"long",day:"numeric",month:"long",year:"numeric"});
const timeFmt=new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit",hourCycle:"h23",numberingSystem:"latn"});
function hindiTime(value,showDate=true){
 const p=Object.fromEntries(timeFmt.formatToParts(new Date(value)).map(x=>[x.type,x.value]));
 const hour=Number(p.hour),period=hour<4?"रात्रि":hour<12?"प्रातः":hour===12?"मध्याह्न":hour<16?"अपराह्ण":hour<19?"सायं":"रात्रि";
 return (showDate?p.day+" "+p.month+", ":"")+period+" "+(hour%12||12)+":"+p.minute+" बजे";
}
let cancelled=false;
for(const event of ["wheel","touchmove","keydown"])window.addEventListener(event,()=>{cancelled=true},{passive:true});
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
function makeCard(key,label,now){
 const card=el("article","","varuni-yoga-card special-kaal-card");
 card.dataset.specialType=key;
 const body=el("div","","varuni-entry"),notice=el("p","","varuni-notice");
 notice.setAttribute("role","status");
 body.setAttribute("aria-live","polite");
 const nav=el("div","","period-nav"),prev=el("button","‹ पिछला योग","varuni-prev"),next=el("button","अगला योग ›","varuni-next");
 for(const button of [prev,next])button.type="button";
 prev.setAttribute("aria-label",label+" — पिछला योग");next.setAttribute("aria-label",label+" — अगला योग");
 nav.append(prev,next);
 const title=el("h4",label);
 if(key==="mahamahavaruni")title.append(el("span","अति दुर्लभ","varuni-rare-tag"));
 else if(key==="mahavaruni")title.append(el("span","दुर्लभ","varuni-rare-tag"));
 card.append(title,body,nav,notice);
 const exact=isVaruniFocus&&type===key?findVaruniEvent(key,{now,date:focus}):null;
 let row=exact||findVaruniEvent(key,{now});
 function show(){
  body.replaceChildren();notice.textContent="";
  prev.disabled=false;next.disabled=!row;
  if(!row){delete card.dataset.specialDate;body.append(el("p","इस सूची में आगामी संयोग उपलब्ध नहीं है।"));return;}
  card.dataset.specialDate=row.date;
  const civilStart=Date.parse(row.date+"T00:00:00+05:30");
  const start=row.type==="varuni"?Date.parse(row.startTime):Math.max(Date.parse(row.startTime),civilStart);
  const end=row.type==="varuni"?Date.parse(row.endTime):Math.min(Date.parse(row.endTime),civilStart+86400000);
  const localDay=t=>new Date(t+330*60000).toISOString().slice(0,10);
  body.append(el("div",dateFmt.format(new Date(row.date+"T12:00:00+05:30")),"special-kaal-date"),
   el("div","आरम्भ : "+hindiTime(start,localDay(start)!==row.date)),el("div","समाप्ति : "+hindiTime(end,localDay(end)!==row.date)));
  if(Date.parse(row.endTime)<=Date.now())body.append(el("p","पूर्व संयोग","varuni-past"));
 }
 function step(direction){
  cancelled=true;card.style.outline="";
  const date=row?.date||new Date(Date.now()+330*60000).toISOString().slice(0,10);
  const found=findVaruniEvent(key,{now:Date.now(),date,direction});
  if(!found){
   notice.textContent=direction===1?"इस सूची में अगला संयोग उपलब्ध नहीं है।":"इस सूची में पिछला संयोग उपलब्ध नहीं है।";
   (direction===1?next:prev).disabled=true;
   return;
  }
  row=found;show();
 }
 prev.addEventListener("click",()=>step(-1));next.addEventListener("click",()=>step(1));
 show();
 if(isVaruniFocus&&type===key&&!exact)notice.textContent="अनुरोधित संयोग स्वीकृत सूची में उपलब्ध नहीं है।";
 return {card,exact};
}
if(root&&status){
 const now=Date.now(),cards=types.map(([key,label])=>makeCard(key,label,now));
 root.replaceChildren(...cards.map(c=>c.card));status.textContent="";
 const toggle=document.getElementById("varuni-toggle"),content=document.getElementById("varuni-content"),preview=document.getElementById("varuni-preview");
 const upcoming=findVaruniEvent("varuni",{now});
 if(preview)preview.textContent=upcoming?"आगामी: "+dateFmt.format(new Date(upcoming.date+"T12:00:00+05:30")):"योगों का विवरण देखें";
 function setOpen(open){if(toggle&&content){toggle.setAttribute("aria-expanded",String(open));content.hidden=!open;}}
 toggle?.addEventListener("click",()=>setOpen(toggle.getAttribute("aria-expanded")!=="true"));
 setOpen(isVaruniFocus);
 const target=cards.find(c=>c.exact)?.card;
 if(target){
  target.style.outline="3px solid #d97706";
  function land(){
   if(cancelled||!target.isConnected)return;
   const top=target.getBoundingClientRect().top+window.scrollY;
   window.scrollTo({top:Math.max(0,top-100),behavior:"auto"});
   if(window.parent!==window)window.parent.postMessage({type:"ohd-muhurta-focus",top,date:focus,eventType:type},"https://ourhindudharm.blogspot.com");
  }
  requestAnimationFrame(()=>requestAnimationFrame(land));
  for(const delay of [250,750,1500,3000])setTimeout(land,delay);
 }
}
