// BPHS Padmanabha Sharma, ch.7 vv5–41 (printed pp28–45).
// Source-selected sign mapping; no alternate Hora/Trimsamsa schemes.
// Public rashi numbering is 1..12, consistent with the Kundli engine.
export const SHODASHAVARGA=Object.freeze([1,2,3,4,7,9,10,12,16,20,24,27,30,40,45,60]);
const mod12=x=>((x%12)+12)%12;
function checkLongitude(x){
 if(!Number.isFinite(x)||x<0||x>=360)throw new RangeError("Unrounded longitude in [0,360) required");
}
// Search using absolute boundaries, not rounded within-sign degrees.
// This also matches the existing 108-pada D9 boundary convention.
function part(x,s,n){
 let lo=0,hi=n;
 while(hi-lo>1){
  const j=Math.floor((lo+hi)/2);
  if(x>=(s*n+j)*360/(12*n))lo=j;else hi=j;
 }
 return lo;
}
export function vargaRashi(longitude,division){
 checkLongitude(longitude);
 if(!SHODASHAVARGA.includes(division))throw new RangeError("Unsupported varga");
 const s=Math.floor(longitude/30),odd=s%2===0,j=part(longitude,s,division);
 let out;
 switch(division){
  case 1:out=s;break;
  case 2:out=odd?(j===0?4:3):(j===0?3:4);break;
  case 3:out=s+4*j;break;
  case 4:out=s+3*j;break;
  case 7:out=s+(odd?0:6)+j;break;
  case 9:out=s+[0,8,4][s%3]+j;break;
  case 10:out=s+(odd?0:8)+j;break;
  case 12:out=s+j;break;
  case 16:out=[0,4,8][s%3]+j;break;
  case 20:out=[0,8,4][s%3]+j;break;
  case 24:out=(odd?4:3)+j;break;
  case 27:out=3*(s%4)+j;break;
  case 30:{
   const bounds=odd?[5,10,18,25]:[5,12,20,25];
   const signs=odd?[0,10,8,2,6]:[1,5,11,9,7];
   out=signs[bounds.filter(b=>longitude>=s*30+b).length];break;
  }
  case 40:out=(odd?0:6)+j;break;
  case 45:out=[0,4,8][s%3]+j;break;
  case 60:out=s+j;break;
 }
 return mod12(out)+1;
}
export function shodashavargaRashis(longitude){
 return Object.fromEntries(SHODASHAVARGA.map(n=>["D"+n,vargaRashi(longitude,n)]));
}
// Separate deity index from sign mapping; no unreviewed deity names.
export function shashtiamshaDeityIndex(longitude){
 checkLongitude(longitude);
 const s=Math.floor(longitude/30),j=part(longitude,s,60);
 return (s%2===0?j:59-j)+1;
}
