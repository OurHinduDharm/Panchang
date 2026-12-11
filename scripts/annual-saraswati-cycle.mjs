// Sharad Saraswati date-only profiles. No Gregorian date overrides.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles,normalizeAnnualIndexedIntervals,completeDay} from "../festival-tithi-partitions.mjs";
import {completeNakshatraWindow} from "./annual-shraddha-evidence.mjs";
export const SARASWATI_SLOTS=[
 ["देवी सरस्वती का आवाहन स्थापना","देवी सरस्वती का आवाहन / स्थापना","saraswati-mula-avahana","आश्विन, मूल नक्षत्र"],
 ["सरस्वती पूजा","सरस्वती पूजा","saraswati-purvashadha-puja","आश्विन, पूर्वाषाढ़ा नक्षत्र"],
 ["सरस्वती बलिदान","सरस्वती बलिदान","saraswati-uttarashadha-balidan","आश्विन, उत्तराषाढ़ा नक्षत्र"],
 ["सरस्वती विसर्जन","सरस्वती विसर्जन","saraswati-shravana-visarjana","आश्विन, श्रवण नक्षत्र"],
 ["दक्षिण सरस्वती पूजा","दक्षिण सरस्वती पूजा","saraswati-south-navami","आश्विन शुक्ल नवमी"],
 ["विद्यारम्भम्","विद्यारम्भम्","saraswati-vidyarambham-dashami","आश्विन शुक्ल दशमी"]
];
const ms=Date.parse,dayMs=86400000;
const overlap=(lo,hi,a,b)=>Math.max(0,Math.min(hi,b)-Math.max(lo,a));
// The audit independently reconstructs physical tithi spans before calling
// this shared, explicit date-selection policy.
export function selectSaraswatiDates(days,spans){
 const result={};
 const [head,navami,dashami,tail]=[0,8,9,12].map(i=>spans[i]);
 if(![head,navami,dashami,tail].every(v=>v&&ms(v.start)<ms(v.end)))return result;
 if(!(ms(head.end)<=ms(navami.start)&&ms(navami.end)===ms(dashami.start)&&ms(dashami.end)<=ms(tail.start)))return result;
 const start=ms(head.start),end=ms(tail.end);
 const scope=days.filter(d=>ms(d.sunrise)<end&&ms(d.nextSunrise)>start);
 if(!scope.length||scope.some((d,i)=>!completeDay(d,{date:new Date(ms(d.date)+dayMs).toISOString().slice(0,10),sunrise:d.nextSunrise})||
   (i&&scope[i-1].nextSunrise!==d.sunrise)))return result;
 const physical=[];
 let valid=true;
 for(const d of scope){
   const a=ms(d.sunrise),b=ms(d.nextSunrise);
   const parts=completeNakshatraWindow(normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27),a,b);
   if(!parts){valid=false;break;}
   for(const p of parts){
     const last=physical.at(-1);
     if(last&&last.index===p.index&&last.end===p.start)last.end=p.end;
     else{
       if(last&&(last.end!==p.start||p.index!==(last.index+1)%27)){valid=false;break;}
       physical.push({...p});
     }
   }
   if(!valid)break;
 }
 const set=(i,date,evidence)=>{if(date)result[SARASWATI_SLOTS[i][2]]={date,evidence};};
 if(valid){
   const targets=[18,19,20,21].map(i=>physical.filter(p=>p.index===i&&p.start>=start&&p.end<=end));
   if(targets.every(t=>t.length===1)&&targets.every((t,i)=>!i||targets[i-1][0].end===t[0].start)){
     for(let i=0;i<4;i++){
       const {start:lo,end:hi}=targets[i][0];
       const eligible=scope.filter(d=>ms(d.sunrise)<hi&&ms(d.nextSunrise)>lo);
       if(i===3){
         // Brahmanda Purana in Nirnayasindhu permits night udvasana
         // at the beginning of Shravana. Assign the local sunrise day.
         const owner=eligible.find(d=>ms(d.sunrise)<=lo&&lo<ms(d.nextSunrise));
         if(owner)set(i,owner.date,"shravana-onset-local-day");
         continue;
       }
       // Date-only: evening preference and a guarded following morning.
       // No exact angular pada/muhurta asserted from temporal fractions.
       for(const d of eligible){
         const a=ms(d.sunrise),b=ms(d.sunset),first=eligible[0]===d;
         const evening=i===0?Math.max(a,b-144*60000):a+4*(b-a)/5;
         const earlyEnd=i===0?Math.min(a+(b-a)/5,lo+(hi-lo)/2):a+(b-a)/5;
         if(!first&&lo<a&&overlap(lo,hi,a,earlyEnd)>60000){set(i,d.date,"saraswati-morning-overlap");break;}
         if(overlap(lo,hi,evening,b)>60000){set(i,d.date,"saraswati-evening-overlap");break;}
         if(first&&lo<=a&&overlap(lo,hi,a,earlyEnd)>60000){set(i,d.date,"saraswati-morning-overlap");break;}
       }
     }
   }
 }
 const tithiDate=(span)=>{
   const a=ms(span.start),b=ms(span.end),rises=scope.filter(d=>a<=ms(d.sunrise)&&ms(d.sunrise)<b);
   if(rises.length===1)return rises[0].date;
   if(rises.length===2){
     const full=rises.filter(d=>ms(d.nextSunrise)<=b);
     if(full.length===1)return full[0].date;
   }
   if(!rises.length){
     const d=scope.find(d=>ms(d.sunrise)<a&&b<ms(d.nextSunrise));
     if(d&&a+60000<ms(d.sunrise)+(ms(d.sunset)-ms(d.sunrise))*2/5&&
       b>ms(d.sunrise)+(ms(d.sunset)-ms(d.sunrise))*3/5+60000)return d.date;
   }
 };
 const n=tithiDate(navami),v=tithiDate(dashami);
 set(4,n,"south-saraswati-local-navami");
 // Vidyarambham follows the southern Navami observance, not necessarily
 // Aparahna Dussehra. Require the verified Dashami.
 if(n&&v){
   const gap=ms(v)-ms(n);
   if(gap===dayMs)set(5,v,"vidyarambham-next-local-dashami");
   // A verified repeated Navami can leave a whole extra local day
   // between the South Puja card and the unique Dashami sunrise.
   // Do not allow arbitrary gaps or dates inferred from the prior card.
   if(gap===2*dayMs){
     const middle=scope.find(d=>ms(d.date)===ms(n)+dayMs);
     const target=scope.find(d=>d.date===v);
     const navamiRises=scope.filter(d=>ms(navami.start)<=ms(d.sunrise)&&ms(d.sunrise)<ms(navami.end));
     const dashamiRises=scope.filter(d=>ms(dashami.start)<=ms(d.sunrise)&&ms(d.sunrise)<ms(dashami.end));
     if(middle&&target&&navamiRises.length===2&&navamiRises[0].date===n&&navamiRises[1].date===middle.date&&
       middle.nextSunrise===target.sunrise&&dashamiRises.length===1&&dashamiRises[0].date===v){
       // Date-only working policy for repeated Navami: compare actual
       // Dashami overlap with local pratah-kala (first fifth of daylight).
       // A few minutes of Dashami at the later sunrise must not outweigh
       // a substantially longer morning on the preceding date.
       const morningOverlap=d=>{
         const a=ms(d.sunrise),b=ms(d.sunset);
         return overlap(ms(dashami.start),ms(dashami.end),a,a+(b-a)/5);
       };
       const earlier=morningOverlap(middle),later=morningOverlap(target);
       if(earlier>later+60000)set(5,middle.date,"vidyarambham-repeated-navami-longer-morning");
       else if(later>60000)set(5,v,"vidyarambham-repeated-navami-unique-dashami");
     }
   }
 }
 return result;
}
export function calculateSaraswatiCycle(dailyPanchang){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
 const spans={};
 for(const index of [0,8,9,12]){
   const rows=reviewTithiWindowCycles(days,[["saraswati-"+index,"आश्विन",index]],
     (d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
   if(rows.length!==1||rows[0].monthKind!=="regular"||!rows[0].windows.length)return {};
   spans[index]={start:rows[0].windows[0].start,end:rows[0].windows.at(-1).end};
 }
 return selectSaraswatiDates(days,spans);
}
