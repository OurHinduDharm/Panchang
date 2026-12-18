// The calendar displays the daylight part of a folk marker, never a yield forecast.
export const folkProfiles=Object.freeze({
 folkArdra:{title:"साठी धान की बुवाई",source:"घाघ की कहावत में साठी धान के लिए आर्द्रा का उल्लेख है। यहाँ वर्षा ऋतु की सौर आर्द्रा का दिन में पड़ने वाला भाग दिखता है।",fields:["sunNakshatras"]},
 folkBhado:{title:"भादों की छठ पर अन्न की बुवाई",source:"घाघ–भड्डरी संग्रह में भादों की उजली छठ के साथ अनुराधा का संयोग कहा गया है। यहाँ सामान्य भाद्रपद की शुक्ल षष्ठी और चन्द्र नक्षत्र अनुराधा का साझा समय दिखता है।",fields:["tithis","nakshatras"]}
});
function pieces(rows,start,end,size){
 if(!Array.isArray(rows)||!rows.length)return false;
 let cursor=start;
 for(const row of rows){
  if(row?.start!==cursor||!Number.isSafeInteger(row.end)||row.end<=cursor||
     !Number.isInteger(row.index)||row.index<0||row.index>=size)return false;
  cursor=row.end;
 }
 return cursor===end;
}
export function folkDay({activity,sunrise,sunset,intervals,masa}){
 if(!Number.isSafeInteger(sunrise)||!Number.isSafeInteger(sunset)||sunrise>=sunset||!intervals)return null;
 const windows=[],result={status:"calculated",sunrise,sunset,windows,prohibited:[]};
 if(activity==="folkArdra"){
  if(!pieces(intervals.sunNakshatras,sunrise,sunset,27))return null;
  for(const {start,end,index} of intervals.sunNakshatras)if(index===5)windows.push({start,end,solar:true,nakshatra:5});
 }else if(activity==="folkBhado"){
  const {tithis,nakshatras}=intervals;
  if(!pieces(tithis,sunrise,sunset,30)||!pieces(nakshatras,sunrise,sunset,27))return null;
  if(!tithis.some(t=>t.index===5))return result;
  // A daylight Shukla Shashthi cannot span a lunar month boundary.
  if(!Number.isInteger(masa?.index)||masa.index<0||masa.index>11||typeof masa.isAdhika!=="boolean")return null;
  if(masa.index!==5||masa.isAdhika)return result;
  for(const t of tithis)for(const n of nakshatras){
   const start=Math.max(t.start,n.start),end=Math.min(t.end,n.end);
   if(t.index===5&&n.index===16&&start<end)windows.push({start,end,tithi:5,nakshatra:16});
  }
 }else return null;
 return result;
}
