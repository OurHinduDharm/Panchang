const WEEKDAYS=Object.freeze(["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"]);
const TITHIS=Object.freeze(["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पञ्चमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी"]);
const YOGAS=Object.freeze(["विष्कम्भ","प्रीति","आयुष्मान्","सौभाग्य","शोभन","अतिगण्ड","सुकर्मा","धृति","शूल","गण्ड","वृद्धि","ध्रुव","व्याघात","हर्षण","वज्र","सिद्धि","व्यतीपात","वरीयान्","परिघ","शिव","सिद्ध","साध्य","शुभ","शुक्ल","ब्रह्म","इन्द्र","वैधृति"]);
const MOVABLE=Object.freeze(["बव","बालव","कौलव","तैतिल","गर","वणिज","विष्टि"]);
const DAY=86400000;
function index(angle,count){
 if(!Number.isFinite(angle)||angle<0||angle>=360)throw new RangeError("Unrounded shared angle required");
 let q=Math.floor(angle*count/360);
 if(angle>=(q+1)*360/count)q++;
 else if(angle<q*360/count)q--;
 return q;
}
export function birthLunarLimbs(instant){
 if(typeof instant?.angle!=="function")throw new TypeError("Shared sphuta instant required");
 const elongation=instant.angle("Tithi"),t=index(elongation,30),k=index(elongation,60);
 const n=index(instant.angle("Nakshatra"),108),y=index(instant.angle("Yoga"),27);
 return {tithi:t+1,paksha:t<15?"शुक्ल":"कृष्ण",tithiName:t===14?"पूर्णिमा":t===29?"अमावस्या":TITHIS[t%15],
  nakshatra:Math.floor(n/4)+1,pada:n%4+1,yoga:y+1,yogaName:YOGAS[y],
  karanaIndex:k+1,karanaName:k===0?"किंस्तुघ्न":k===57?"शकुनि":k===58?"चतुष्पद":k===59?"नाग":MOVABLE[(k-1)%7]};
}
// Most recent local sunrise at or before birth, not civil midnight.
// Inject the shared astronomy provider's rise search; no fallback to weekday.
export function birthVara({utc,timeZone,findSunrise}){
 if(!(utc instanceof Date)||!Number.isFinite(+utc)||typeof findSunrise!=="function")throw new TypeError("Resolved birth and sunrise provider required");
 const fmt=new Intl.DateTimeFormat("en-US-u-ca-iso8601",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"});
 let cursor=+utc-36*3600000,last=null;
 for(let i=0;i<4;i++){
  const event=findSunrise(new Date(cursor),1.5);
  if(event===null)break;
  if(!(event instanceof Date)||!Number.isFinite(+event)||+event<cursor||+event>cursor+1.5*DAY)throw new RangeError("Invalid sunrise event");
  if(+event>+utc)break;
  last=event;cursor=+event+60000;
 }
 if(!last||+utc-+last>30*3600000)return {available:false,reason:"no recent sunrise in reviewed window"};
 const parts=Object.fromEntries(fmt.formatToParts(last).map(p=>[p.type,p.value]));
 const localDate=parts.year+"-"+parts.month+"-"+parts.day;
 const weekday=new Date(Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day))).getUTCDay();
 return {available:true,weekday,varaName:WEEKDAYS[weekday],sunriseMs:+last,localDate};
}
