import {findVaruniEvent} from "./shubh-varuni-records.mjs";
const root=document.getElementById("varuni-events"),status=document.getElementById("varuni-status");
const types=[["varuni","वारुणी योग"],["mahavaruni","महावारुणी योग"],["mahamahavaruni","महामहावारुणी योग"]];
// Skanda citation in Nirnayasindhu, Chaitra-masa; Devi Bhagavata 9.11.35–37.
const significance={
 varuni:"इस योग में गंगास्नान को सौ सूर्यग्रहणों के स्नान के तुल्य कहा गया है।",
 mahavaruni:"इस योग में गंगास्नान का फल करोड़ सूर्यग्रहणों के स्नान के तुल्य बताया गया है।",
 mahamahavaruni:"इस दुर्लभ योग में गंगास्नान से कुलोद्धार की विशेष महिमा कही गई है।"
};
const params=new URLSearchParams(location.search),focus=params.get("specialFocus"),type=params.get("specialType");
const isVaruniFocus=types.some(([key])=>key===type)&&/^\d{4}-\d{2}-\d{2}$/.test(focus||"");
const dateFmt=new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",weekday:"long",day:"numeric",month:"long",year:"numeric"});
const timeFmt=new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit",hourCycle:"h23",numberingSystem:"latn"});
function hindiTime(value){
 const p=Object.fromEntries(timeFmt.formatToParts(new Date(value)).map(x=>[x.type,x.value]));
 const hour=Number(p.hour),period=hour<4?"रात्रि":hour<12?"प्रातः":hour===12?"मध्याह्न":hour<16?"अपराह्ण":hour<19?"सायं":"रात्रि";
 return p.day+" "+p.month+", "+period+" "+(hour%12||12)+":"+p.minute+" बजे";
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
 card.append(el("h4",label),body,nav,notice);
 const exact=isVaruniFocus&&type===key?findVaruniEvent(key,{now,date:focus}):null;
 let row=exact||findVaruniEvent(key,{now});
 function show(){
  body.replaceChildren();notice.textContent="";
  prev.disabled=false;next.disabled=!row;
  if(!row){delete card.dataset.specialDate;body.append(el("p","2041 तक कोई आगामी स्वीकृत संयोग उपलब्ध नहीं है।"));return;}
  card.dataset.specialDate=row.date;
  const civilStart=Date.parse(row.date+"T00:00:00+05:30");
  const start=row.type==="varuni"?Date.parse(row.startTime):Math.max(Date.parse(row.startTime),civilStart);
  const end=row.type==="varuni"?Date.parse(row.endTime):Math.min(Date.parse(row.endTime),civilStart+86400000);
  body.append(el("div",dateFmt.format(new Date(row.date+"T12:00:00+05:30")),"special-kaal-date"),
   el("p",row.description),el("p",significance[key],"varuni-significance"),el("div","संयोग आरम्भ : "+hindiTime(start)),el("div","संयोग समाप्ति : "+hindiTime(end)));
  if(Date.parse(row.endTime)<=Date.now())body.append(el("p","पूर्व संयोग","varuni-past"));
 }
 function step(direction){
  cancelled=true;card.style.outline="";
  const date=row?.date||new Date(Date.now()+330*60000).toISOString().slice(0,10);
  const found=findVaruniEvent(key,{now:Date.now(),date,direction});
  if(!found){
   notice.textContent=direction===1?"2041 तक अगला स्वीकृत संयोग उपलब्ध नहीं है।":"2026 से पहले का स्वीकृत संयोग उपलब्ध नहीं है।";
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
