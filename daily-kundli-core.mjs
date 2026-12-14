// Single-instant daily chart. Reuse the reviewed geocentric sphuta, lagna
// geometry and Kundli projection; never calculate a full muhurta day.
import {createSphutaCore,normalizeDegrees} from "./core/sphuta-v1.mjs";
import {calculateLagna} from "./muhurta-lagna-geometry.mjs";
import {buildKundli,RASHI} from "./muhurta-engine/kundli/kundli.mjs";
import {analyzeClassicalPlacements} from "./muhurta-engine/kundli/graha-classical.mjs";
export {RASHI};
export const NAKSHATRA=Object.freeze(["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशीर्ष","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद","उत्तराभाद्रपद","रेवती"]);
const J2000=Date.UTC(2000,0,1,12),DAY=86400000,ERA_RATE=360*1.00273781191135448;
export function dailySunriseChart({astronomy,panchang,sunrise,latitude,longitude}){
 if(sunrise==null||sunrise==="")throw new RangeError("Sunrise unavailable");
 const utc=new Date(sunrise),ms=+utc;
 if(!Number.isFinite(ms)||![latitude,longitude].every(Number.isFinite)||Math.abs(latitude)>90||Math.abs(longitude)>180)throw new RangeError("Invalid sunrise or observer");
 const year=utc.getUTCFullYear();
 // Same modern planning convention as the shared Muhurta engine.
 // Elsewhere use the pinned Astronomy Engine modeled delta T, UT1≈UTC.
 const model=year>=2026&&year<=2040?null:new astronomy.AstroTime(utc);
 const ttMinusUtcSeconds=model===null?69.184:(model.tt-model.ut)*86400;
 const timeSource=model===null?"TT−UTC 69.184 s; UT1≈UTC":"Astronomy Engine modeled ΔT; UT1≈UTC";
 const core=createSphutaCore(astronomy,panchang),instant=core.at(utc,ttMinusUtcSeconds);
 const time=astronomy.AstroTime.FromTerrestrialTime(instant.ttDaysSinceJ2000);
 const lagna=calculateLagna({latitude,longitude,
  greenwichApparentSiderealDegrees:normalizeDegrees(15*astronomy.SiderealTime(time)+ERA_RATE*((ms-J2000)/DAY-time.ut)),
  trueObliquityDegrees:astronomy.e_tilt(time).tobl,ayanamsaDegrees:instant.ayanamsa});
 const chart=buildKundli({core:{at:()=>instant,provenance:core.provenance},utc,ttMinusUtcSeconds,nodeModel:"Mean",lagna,speed:true});
 return {...chart,timeSource,ayanamsa:instant.ayanamsa};
}
// Truncate the in-sign value to whole arcseconds, so rounding cannot display
// 30° in the previous sign. Membership uses the unrounded shared core.
export function signDms(longitude,rashi){
 if(!Number.isFinite(longitude)||!Number.isInteger(rashi)||rashi<1||rashi>12||Math.floor(longitude/30)+1!==rashi)throw new RangeError("Invalid longitude");
 const seconds=Math.min(107999,Math.floor((longitude-(rashi-1)*30)*3600));
 return Math.floor(seconds/3600)+"° "+String(Math.floor(seconds/60)%60).padStart(2,"0")+"′ "+String(seconds%60).padStart(2,"0")+"″";
}
export function dailyChartHouses(chart){
 if(!chart?.lagna||!Array.isArray(chart.graha)||chart.graha.length!==9)throw new RangeError("Incomplete chart");
 return Array.from({length:12},(_,i)=>({house:i+1,rashi:(chart.lagna.rashi+i-1)%12+1,graha:chart.graha.filter(g=>g.house===i+1)}));
}

 // Traditional descriptive results from the already computed instant.
 // Same-sign grouping is not an exact conjunction or a yoga verdict.
export function dailyChartKnowledge(chart){
 const placements=analyzeClassicalPlacements(chart);
 const groups=dailyChartHouses(chart).filter(h=>h.graha.length>1).map(h=>({rashi:h.rashi,names:h.graha.map(g=>g.name)}));
 return {lagnaNavamsha:chart.lagna.navamshaRashi,lagnaVargottama:chart.lagna.rashi===chart.lagna.navamshaRashi,
  groups,grahas:chart.graha.map((g,i)=>({id:g.id,name:g.name,navamsha:g.navamshaRashi,...placements[i]}))};
}
