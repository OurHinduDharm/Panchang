import {FIRST_PUBLIC_MAHAPATA_YEAR,LAST_PUBLIC_MAHAPATA_YEAR} from "./mahapata-public-range.mjs";
import {getIsoDateInTimeZone,addIsoCalendarDays} from "./location-timezone.mjs";
const zone="Asia/Kolkata";
const dayFormat=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,weekday:"long",day:"numeric",month:"long",year:"numeric"});
const monthFormat=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,month:"long",year:"numeric"});
export const todayInIndia=(now=new Date())=>getIsoDateInTimeZone(now,zone);
export function stepMuhurtaDay(date,delta,min="2026-01-01",max="2040-12-31"){
 try{
  if(![-1,0,1].includes(delta)||addIsoCalendarDays(date,0)!==date||date<min||date>max)return null;
  const next=addIsoCalendarDays(date,delta);
  return next>=min&&next<=max?next:null;
 }catch{return null}
}
export function formatMuhurtaDate(date){
 if(!stepMuhurtaDay(date,0))return "";
 return dayFormat.format(new Date(date+"T12:00:00+05:30"));
}
export function stepMahapataMonth(year,month,delta){
 if(!Number.isInteger(year)||year<FIRST_PUBLIC_MAHAPATA_YEAR||year>LAST_PUBLIC_MAHAPATA_YEAR||!Number.isInteger(month)||month<1||month>12||![-1,0,1].includes(delta))return null;
 const index=year*12+month-1+delta,y=Math.floor(index/12),m=index%12+1;
 return y>=FIRST_PUBLIC_MAHAPATA_YEAR&&y<=LAST_PUBLIC_MAHAPATA_YEAR?{year:y,month:m}:null;
}
export function formatMahapataMonth(year,month){
 if(!stepMahapataMonth(year,month,0))return "";
 return monthFormat.format(new Date(Date.UTC(year,month-1,15,12)));
}
export function installMuhurtaDateNavigation(doc,now=()=>new Date()){
 const get=id=>doc.getElementById(id),date=get("date"),prev=get("day-prev"),today=get("day-today"),next=get("day-next"),label=get("selected-date");
 if(!date||!prev||!today||!next||!label)return;
 const current=()=>todayInIndia(now()),step=delta=>stepMuhurtaDay(date.value,delta,date.min,date.max);
 if(!step(0)){
  const t=current();date.value=t<date.min?date.min:t>date.max?date.max:t;
 }
 function sync(){
  label.textContent=formatMuhurtaDate(date.value)||"मान्य दिनांक चुनें।";
  const summary=get("daily-selected-date");if(summary)summary.textContent=formatMuhurtaDate(date.value);
  prev.disabled=!step(-1);next.disabled=!step(1);
  today.disabled=!stepMuhurtaDay(current(),0,date.min,date.max);
 }
 function select(value){
  if(!value||date.value===value){sync();return}
  date.value=value;
  date.dispatchEvent(new Event("input",{bubbles:true}));
 }
 prev.addEventListener("click",()=>select(step(-1)));
 next.addEventListener("click",()=>select(step(1)));
 today.addEventListener("click",()=>select(stepMuhurtaDay(current(),0,date.min,date.max)));
 date.addEventListener("input",sync);date.addEventListener("change",sync);
 sync();
}
// This small UI works even if the remote astronomical library is unavailable.
if(typeof document!=="undefined")installMuhurtaDateNavigation(document);
