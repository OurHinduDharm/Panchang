import {createSphutaCore,normalizeDegrees} from "./sphuta-v1.mjs";
import {calculateLagna} from "../muhurta-lagna-geometry.mjs";
import {normalizeTaraObserver} from "../research/tara-location-observer.mjs";
import {buildKundli} from "./kundli/kundli.mjs";
import {birthLunarLimbs} from "./kundli/birth-panchang.mjs";
import {calculateSripati,sripatiPlacement} from "./kundli/sripati.mjs";
import {analyzeKartari} from "./kundli/kartari-yogas.mjs";
import {grahaBala,shadvarga} from "./strength.mjs";

export const DAY=86400000;
// MC 6.55, Piyushadhara 6.53. Last quarter of Uttara Ashadha
// plus the first fifteenth of Shravana, in unrounded sidereal degrees.
export const ABHIJIT_END=280+8/9;
export const inAbhijit=x=>x>=83*360/108&&x<ABHIJIT_END;
const J2000=Date.UTC(2000,0,1,12);
const ERA_RATE=360*1.00273781191135448;
const key=id=>id.replace(/^(Mean|True)/,"").toLowerCase();

// Explicit planning convention, including future years. Not an IERS prediction.
export function planningTime() {
  return {ttMinusUtcSeconds:69.184,ut1MinusUtcSeconds:0,timeSource:"forecast: TT−UTC held at 69.184 s, UT1≈UTC"};
}

export function createSky({astronomy,panchang,observer,nodeModel,timeAt,kernel=null}) {
  const location=normalizeTaraObserver(observer);
  if(location.latitude<0||location.latitude>40||location.longitude<60||location.longitude>100)
    throw new RangeError("India observer required");
  if(!["Mean","True"].includes(nodeModel)||typeof timeAt!=="function")
    throw new TypeError("Explicit Mean/True node model and time provider required");
  const vectors=kernel===null?astronomy:kernel.provider(astronomy);
  const core=createSphutaCore(vectors,panchang);
  const provenance=Object.freeze({...core.provenance,ephemeris:kernel?.id??"Astronomy Engine",
    kernelSha256:kernel?.sha256??null});
  function epoch(ms) {
    if(!Number.isSafeInteger(ms))throw new RangeError("Integer UTC milliseconds required");
    const utc=new Date(ms);
    const {ttMinusUtcSeconds,ut1MinusUtcSeconds,timeSource}=timeAt(ms);
    if(!Number.isFinite(ut1MinusUtcSeconds)||typeof timeSource!=="string"||!timeSource.trim())
      throw new RangeError("Missing UT1 offset or timescale provenance");
    const instant=core.at(utc,ttMinusUtcSeconds);
    function frame() {
      // Kundli chart-engine.mjs: at fixed TT only the ERA term changes with UT1.
      const t=astronomy.AstroTime.FromTerrestrialTime(instant.ttDaysSinceJ2000);
      const ut1=(ms-J2000+ut1MinusUtcSeconds*1000)/DAY;
      return {latitude:location.latitude,longitude:location.longitude,
        greenwichApparentSiderealDegrees:normalizeDegrees(15*astronomy.SiderealTime(t)+ERA_RATE*(ut1-t.ut)),
        trueObliquityDegrees:astronomy.e_tilt(t).tobl,ayanamsaDegrees:instant.ayanamsa,
        ttMinusUtcSeconds,ut1MinusUtcSeconds,timeSource};
    }
    return {instant,frame};
  }
  function snapshot(ms,{detail=true,speed=false,withVargas=false,withNavamsha=false}={}) {
    const {instant,frame}=epoch(ms),frames=frame();
    const lagna=calculateLagna(frames);
    const chart=buildKundli({core:{at:()=>instant},utc:new Date(ms),speed,nodeModel,lagna,
      ttMinusUtcSeconds:frames.ttMinusUtcSeconds});
    const limbs=birthLunarLimbs(instant),kartari=analyzeKartari(chart);
    const grahas=Object.fromEntries(chart.graha.map(g=>{
      const id=g.id.replace(/^(Mean|True)/,"");
      return [key(id),{rashi:g.rashi,nakshatra:g.nakshatra,pada:g.pada,abhijit:inAbhijit(g.longitude),
        house:g.house,navamsha:g.navamshaRashi,...(withNavamsha?{navamshaHouse:g.navamshaHouse}:{}),nature:kartari.classification[id]}];
    }));
    const state={ms,lagna:chart.lagna,limbs,grahas,kartari};
    if(withVargas){
      state.shadvarga={lagna:shadvarga(lagna.sidereal)};
      for(const g of chart.graha)state.shadvarga[key(g.id)]=shadvarga(g.longitude);
    }
    if(!detail)return state;
    const sripati=calculateSripati(frames);
    const positions=chart.graha.map(g=>({...g,shadvarga:shadvarga(g.longitude),
      tropical:normalizeDegrees(g.longitude+instant.ayanamsa),sripati:sripatiPlacement(sripati,g.longitude)}));
    return {...state,observer:location,frames,provenance,nodeModel,
      lagna:{...chart.lagna,shadvarga:shadvarga(lagna.sidereal),tropical:lagna.tropical},
      houseSystem:chart.houseSystem,positions,sripati,bala:grahaBala(chart,sripati,kartari.classification)};
  }
  return {epoch,snapshot,nodeModel,location,provenance,vectors};
}
