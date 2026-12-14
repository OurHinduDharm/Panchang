import {engine} from "./annual-panchang-engine.mjs";

// Monthly festival dates do not use Kundli, planetary positions, the dasha
// report, the library's own festival catalogue, or daily muhurta tables.
// Sample only the required evidence using the same pinned engine functions,
// sunrise anchor, calendar convention and geocentric Sun/Moon positions.
export function annualFestivalPanchangSampler(astronomy) {
  const {GeoVector,Ecliptic,Body}=astronomy;
  const {getPanchangam,getSunrise,getSunset,getMoonrise,getAyanamsa,
    getTithi,getPaksha,getMasa,getNakshatra,getYoga,getRashi,
    findTithiStart,findTithiEnd,findNakshatraEnd,findTithiTransitions,
    findNakshatraTransitions,findYogaTransitions,findKaranaTransitions}=engine;
  return function sample(date,observer,options){
    const sunrise=getSunrise(date,observer,options);
    // No reduced result for a missing horizon event.
    if(!sunrise)return getPanchangam(date,observer,options);
    const tomorrow=new Date(sunrise);
    tomorrow.setDate(tomorrow.getDate()+1);
    const nextSunrise=getSunrise(tomorrow,observer,options);
    if(!nextSunrise)return getPanchangam(date,observer,options);
    const ayanamsa=getAyanamsa(sunrise);
    const sidereal=body=>(Ecliptic(GeoVector(body,sunrise,true)).elon-ayanamsa+360)%360;
    const sun=sidereal(Body.Sun),moon=sidereal(Body.Moon),tithi=getTithi(sun,moon);
    return {
      sunrise,sunset:getSunset(date,observer,options),moonrise:getMoonrise(date,observer,options),
      tithi,paksha:getPaksha(tithi),masa:getMasa(sun,moon,sunrise,options.calendarType),
      sunRashi:getRashi(sun),nakshatra:getNakshatra(moon),yoga:getYoga(sun,moon),
      tithiStartTime:findTithiStart(sunrise),tithiEndTime:findTithiEnd(sunrise),
      nakshatraEndTime:findNakshatraEnd(sunrise,ayanamsa),
      tithis:findTithiTransitions(sunrise,nextSunrise),
      nakshatras:findNakshatraTransitions(sunrise,nextSunrise,ayanamsa),
      yogas:findYogaTransitions(sunrise,nextSunrise,ayanamsa),
      karanas:findKaranaTransitions(sunrise,nextSunrise)
    };
  };
}
