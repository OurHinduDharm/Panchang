import {calculateLagna} from "./lagna.mjs";
const RAD=Math.PI/180;
const norm=x=>{const r=x%360;return r<0?r+360:r===0?0:r;};
const forward=(a,b)=>norm(b-a);

// Sripatipaddhati I.5–8: lagna and madhyalagna as house centres;
// trisect the four zodiacal arcs, then take adjacent-centre midpoints.
// Frame: true ecliptic of date, same ayanamsa as D1; no horizon dip.
export function calculateSripati(frame){
 const asc=calculateLagna(frame);
 const theta=asc.localSiderealDegrees*RAD,eps=frame.trueObliquityDegrees*RAD;
 const mc=norm(Math.atan2(Math.sin(theta),Math.cos(theta)*Math.cos(eps))/RAD-frame.ayanamsaDegrees);
 const a=asc.sidereal,ic=norm(mc+180),dsc=norm(a+180);
 const anchors=[a,ic,dsc,mc,a];
 const centres=[];
 let u=a;
 for(let i=0;i<4;i++){
  const width=forward(anchors[i],anchors[i+1]);
  if(!(width>0&&width<180))throw new RangeError("Degenerate Sripati quadrant");
  for(let j=0;j<3;j++)centres.push(u+width*j/3);
  u+=width;
 }
 if(Math.abs(u-a-360)>1e-9)throw new RangeError("Invalid quadrant order");
 const starts=centres.map((m,i)=>(m+(i?centres[i-1]:centres[11]-360))/2);
 const boundaries=starts.map(norm);
 const houses=centres.map((m,i)=>{
  const end=i<11?starts[i+1]:starts[0]+360;
  return {house:i+1,madhya:norm(m),start:boundaries[i],end:boundaries[(i+1)%12],width:end-starts[i]};
 });
 return {method:"sripati-madhya-sandhi",ascendant:a,midheaven:mc,houses};
}

// Exact start belongs to the incoming house for indexing, not a claim
// about effects at a sandhi. Longitude is not altered.
export function sripatiPlacement(chart,longitude){
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360||chart?.houses?.length!==12)throw new RangeError("Valid Sripati houses and longitude required");
 for(const h of chart.houses){
  if(longitude===h.start)return {house:h.house,distanceToSandhiDegrees:0,onSandhi:true};
 }
 const h=chart.houses.find(h=>h.start<h.end?longitude>=h.start&&longitude<h.end:longitude>=h.start||longitude<h.end);
 if(!h)throw new RangeError("Unassigned Sripati longitude");
 return {house:h.house,distanceToSandhiDegrees:Math.min(forward(h.start,longitude),forward(longitude,h.end)),onSandhi:false};
}
