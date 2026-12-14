import {approvedVaruniEvents} from "./shubh-varuni-records.mjs";
const root=document.getElementById("varuni-events"),toggle=document.getElementById("varuni-history"),status=document.getElementById("varuni-status");
const params=new URLSearchParams(location.search),focus=params.get("specialFocus"),type=params.get("specialType");
const isVaruniFocus=["varuni","mahavaruni","mahamahavaruni"].includes(type)&&/^\d{4}-\d{2}-\d{2}$/.test(focus||"");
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
function render(){
 const now=Date.now(),rows=approvedVaruniEvents(now,toggle.checked);
 const upcoming=approvedVaruniEvents(now),featured=new Set(["varuni","mahavaruni","mahamahavaruni"].map(type=>upcoming.find(r=>r.type===type)).filter(Boolean).map(r=>r.type+"|"+r.date));
 const more=el("details","");more.id="varuni-more";
 more.append(el("summary","अन्य स्वीकृत वारुणी संयोग देखें"));
 root.replaceChildren();
 status.textContent=rows.length?"":"इस चयन में कोई स्वीकृत वारुणी संयोग उपलब्ध नहीं है।";
 for(const row of rows){
  const card=el("article","","varuni-yoga-card special-kaal-card");
  card.dataset.specialDate=row.date;card.dataset.specialType=row.type;
  const civilStart=Date.parse(row.date+"T00:00:00+05:30");
  const start=row.type==="varuni"?Date.parse(row.startTime):Math.max(Date.parse(row.startTime),civilStart);
  const end=row.type==="varuni"?Date.parse(row.endTime):Math.min(Date.parse(row.endTime),civilStart+86400000);
  card.append(el("h4",row.labels[0]),el("div",dateFmt.format(new Date(row.date+"T12:00:00+05:30")),"special-kaal-date"),
   el("p",row.description),el("div","संयोग आरम्भ : "+hindiTime(start)),
   el("div","संयोग समाप्ति : "+hindiTime(end)));
  if(featured.has(row.type+"|"+row.date))root.append(card);else more.append(card);
 }
 if(more.children.length>1){more.open=toggle.checked||Array.from(more.querySelectorAll(".varuni-yoga-card")).some(c=>isVaruniFocus&&c.dataset.specialDate===focus&&c.dataset.specialType===type);root.append(more);}
}
if(root&&toggle&&status){
 if(isVaruniFocus&&approvedVaruniEvents(Date.now(),true).some(r=>r.date===focus&&r.type===type&&Date.parse(r.endTime)<=Date.now()))toggle.checked=true;
 render();toggle.addEventListener("change",()=>{cancelled=true;render()});
 if(isVaruniFocus){
  const target=[...root.querySelectorAll(".varuni-yoga-card")].find(x=>x.dataset.specialDate===focus&&x.dataset.specialType===type);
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
}
