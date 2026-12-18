import {FIRST_PUBLIC_MAHAPATA_YEAR,LAST_PUBLIC_MAHAPATA_YEAR} from "./mahapata-public-range.mjs";
import {createMonthlySpecialCalendar} from "./monthly-special-punya-kaal.mjs";
import {publicSpecialPunyaKaalMonth} from "./special-punya-kaal-public-approval.mjs";
import {getIsoDateInTimeZone} from "./location-timezone.mjs";
import {stepMahapataMonth,formatMahapataMonth} from "./shubh-muhurat-date-nav.mjs";
const $=id=>document.getElementById(id),y=$("mahapata-year"),m=$("mahapata-month"),status=$("mahapata-status");
const now=getIsoDateInTimeZone(new Date(),"Asia/Kolkata");
const params=new URLSearchParams(location.search);
const months=["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];
for(let i=0;i<months.length;i++){const o=document.createElement("option");o.value=String(i+1).padStart(2,"0");o.textContent=months[i];m.append(o)}
for(let i=FIRST_PUBLIC_MAHAPATA_YEAR;i<=LAST_PUBLIC_MAHAPATA_YEAR;i++){const o=document.createElement("option");o.value=String(i);o.textContent=String(i);y.append(o)}
const varuniFocus=["varuni","mahavaruni","mahamahavaruni"].includes(params.get("specialType"));
const requestedYear=Number((varuniFocus?null:params.get("year"))||now.slice(0,4)),requestedMonth=Number((varuniFocus?null:params.get("month"))||now.slice(5,7));
const validYear=Number.isInteger(requestedYear)&&requestedYear>=FIRST_PUBLIC_MAHAPATA_YEAR&&requestedYear<=LAST_PUBLIC_MAHAPATA_YEAR;
const validMonth=Number.isInteger(requestedMonth)&&requestedMonth>=1&&requestedMonth<=12;
const render=createMonthlySpecialCalendar(()=>null,y,m,$("mahapata-events"),{sectionTitle:"चयनित मास — महापात पुण्यकाल",onFocus:destination=>{
 if(window.parent!==window){
  const top=destination.getBoundingClientRect().top+window.scrollY;
  window.parent.postMessage({type:"ohd-muhurta-focus",top,date:destination.dataset.specialDate||"",eventType:destination.dataset.specialType||""},"https://ourhindudharm.blogspot.com");
 }
}});
const prev=$("mahapata-prev"),current=$("mahapata-current"),next=$("mahapata-next"),monthLabel=$("mahapata-selected-month");
const step=delta=>stepMahapataMonth(Number(y.value),Number(m.value),delta);
function todayMonth(){
 const date=getIsoDateInTimeZone(new Date(),"Asia/Kolkata");
 return stepMahapataMonth(Number(date.slice(0,4)),Number(date.slice(5,7)),0);
}
function syncNavigation(){
 if(prev)prev.disabled=!step(-1);
 if(next)next.disabled=!step(1);
 if(current)current.disabled=!todayMonth();
 if(monthLabel)monthLabel.textContent=formatMahapataMonth(Number(y.value),Number(m.value));
}
function selectMonth(period){
 if(!period)return;
 y.value=String(period.year);m.value=String(period.month).padStart(2,"0");refresh();
}
prev?.addEventListener("click",()=>selectMonth(step(-1)));
next?.addEventListener("click",()=>selectMonth(step(1)));
current?.addEventListener("click",()=>selectMonth(todayMonth()));
function refresh(){
 syncNavigation();
 const year=Number(y.value),month=Number(m.value);
 if(!year||!month){status.textContent="स्वीकृत वर्ष "+FIRST_PUBLIC_MAHAPATA_YEAR+"–"+LAST_PUBLIC_MAHAPATA_YEAR+" और मास चुनें।";return}
 const records=publicSpecialPunyaKaalMonth(null,year,month);
 status.textContent=records.length?"":"इस मास में स्वीकृत महापात का कोई समय उपलब्ध नहीं है।";
 render(year,month,Promise.resolve());
}
y.value=validYear?String(requestedYear):"";
m.value=validMonth?String(requestedMonth).padStart(2,"0"):"";
y.addEventListener("change",refresh);m.addEventListener("change",refresh);refresh();
// Size follows content, not viewport height, so collapsed panels shrink too.
if(window.parent!==window&&typeof ResizeObserver==="function"){
 const main=document.querySelector("main");
 const notify=()=>window.parent.postMessage({type:"ohd-muhurta-height",height:Math.ceil(main.getBoundingClientRect().height)},"https://ourhindudharm.blogspot.com");
 new ResizeObserver(notify).observe(main);notify();
}
