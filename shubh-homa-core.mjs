import {calculateNivasa} from "./nivas.js";
// MC 2.35, Piyushadhara: inclusive solar-to-lunar nakshatra count.
// This grahamukha screen is distinct from the tithi/weekday Agnivas of 2.36.
const planets=["surya","budha","shukra","shani","chandra","mangala","guru","rahu","ketu"];
const favorable=new Set(["budha","shukra","chandra","guru"]);
export function homaGrahamukha(sunNakshatra,moonNakshatra){
 for(const v of [sunNakshatra,moonNakshatra])if(!Number.isInteger(v)||v<0||v>26)throw new RangeError("nakshatra");
 const count=(moonNakshatra-sunNakshatra+27)%27+1,planet=planets[Math.floor((count-1)/3)];
 return {count,planet,status:favorable.has(planet)?"anukula":"pratikula",source:"MC 2.35 grahamukha only"};
}
function validPartition(rows,start,end){
 if(!Array.isArray(rows)||!rows.length||rows[0]?.start!==start||rows.at(-1)?.end!==end)return false;
 return rows.every((r,i)=>r&&Number.isSafeInteger(r.start)&&Number.isSafeInteger(r.end)&&r.end>r.start&&Number.isInteger(r.index)&&r.index>=0&&r.index<27&&(!i||(rows[i-1].end===r.start&&r.index===(rows[i-1].index+1)%27)));
}
export function homaGrahamukhaIntervals({start,end,sunNakshatras,nakshatras}={}){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>108000000||!validPartition(sunNakshatras,start,end)||!validPartition(nakshatras,start,end))return {status:"unavailable",rows:[]};
 const edges=[...new Set([start,end,...sunNakshatras.map(r=>r.end),...nakshatras.map(r=>r.end)])].sort((a,b)=>a-b),rows=[];
 for(let i=0;i<edges.length-1;i++){
  const a=edges[i],b=edges[i+1],s=sunNakshatras.find(r=>r.start<=a&&r.end>=b),m=nakshatras.find(r=>r.start<=a&&r.end>=b);
  if(!s||!m)return {status:"unavailable",rows:[]};
  rows.push({start:a,end:b,sunNakshatra:s.index,nakshatra:m.index,...homaGrahamukha(s.index,m.index)});
 }
 return {status:"calculated",rows};
}
export function durationLabel(ms){
 if(!Number.isSafeInteger(ms)||ms<=0)throw new RangeError("duration");
 if(ms<60000)return "1 मिनट से कम";
 const n=Math.floor(ms/60000),h=Math.floor(n/60),m=n%60;
 return (h?h+" घंटे":"")+(h&&m?" ":"")+(m?m+" मिनट":"")+(ms%60000?" (लगभग)":"");
}

// MC 2.35–36: both conditions for elective (kamya) homa.
// Agnivas is the sunrise-day convention already used by daily Panchang.
// No independent daily-card duplication; only combined action-specific verdict.
export function kamyaHomaMuhurta({start,end,sunNakshatras,nakshatras,sunriseTithi,weekday}={}){
 const agni=calculateNivasa(sunriseTithi,weekday);
 if(!agni)return {status:"unavailable",rows:[],windows:[]};
 const graha=homaGrahamukhaIntervals({start,end,sunNakshatras,nakshatras});
 if(graha.status!=="calculated")return {status:"unavailable",rows:[],windows:[]};
 const rows=graha.rows.map(r=>({...r,agnivasa:agni.agni.name,agnivasaGood:agni.agni.good,eligible:r.status==="anukula"&&agni.agni.good}));
 const windows=[];
 for(const r of rows.filter(r=>r.eligible)){
  const prev=windows.at(-1);
  if(prev?.end===r.start)prev.end=r.end;
  else windows.push({start:r.start,end:r.end});
 }
 return {status:"calculated",source:"MC 2.35–36",rows,windows,agnivasa:agni.agni.name};
}
