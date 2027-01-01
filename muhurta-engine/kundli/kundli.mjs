// Pure Kundli layer. The Panchang sphuta engine is supplied by the host.
// Do not calculate a second set of astronomical longitudes here.
export const VERSION = '0.1.0-draft.1';
export const RASHI = Object.freeze(['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुम्भ','मीन']);
const GRAHA = Object.freeze([
  ['Sun','सूर्य'], ['Moon','चन्द्र'], ['Mars','मंगल'], ['Mercury','बुध'],
  ['Jupiter','गुरु'], ['Venus','शुक्र'], ['Saturn','शनि']
]);
function sector(value, count) {
  if (!Number.isInteger(value) || value < 1 || value > count) throw new RangeError('Invalid sector');
  return value;
}
// Each sidereal 3°20′ quarter maps to a navamsha; use the unrounded
// sector already selected by the shared engine, not displayed degrees.
export function navamshaRashi(nakshatra, pada) {
  return ((sector(nakshatra,27)-1)*4 + sector(pada,4)-1)%12 + 1;
}
export function wholeSignHouse(rashi, lagnaRashi) {
  return (sector(rashi,12)-sector(lagnaRashi,12)+12)%12+1;
}
function checkPosition(p) {
  if (!p || !Number.isFinite(p.sidereal) || p.sidereal<0 || p.sidereal>=360) throw new RangeError('Invalid sidereal longitude');
  sector(p.rashi,12); sector(p.nakshatra,27); sector(p.pada,4);
  if (Math.floor(p.sidereal/30)+1!==p.rashi) throw new RangeError('Inconsistent rashi');
  const q=(p.nakshatra-1)*4+p.pada-1;
  if (p.sidereal<q*360/108 || p.sidereal>=(q+1)*360/108) throw new RangeError('Inconsistent nakshatra/pada');
  if(p.siderealSpeedDegPerDay!==undefined&&!Number.isFinite(p.siderealSpeedDegPerDay))throw new RangeError('Invalid speed');
  return p;
}
function positionRecord(id,name,position,lagnaRashi,navamshaLagnaRashi){
  const p=checkPosition(position);
  const d9=navamshaRashi(p.nakshatra,p.pada);
  return {id,name,longitude:p.sidereal,rashi:p.rashi,rashiName:RASHI[p.rashi-1],nakshatra:p.nakshatra,pada:p.pada,
    navamshaRashi:d9,navamshaRashiName:RASHI[d9-1],house:lagnaRashi===null?null:wholeSignHouse(p.rashi,lagnaRashi),
    navamshaHouse:navamshaLagnaRashi===null?null:wholeSignHouse(d9,navamshaLagnaRashi),
    speed:p.siderealSpeedDegPerDay??null,retrograde:p.siderealSpeedDegPerDay===undefined?null:p.siderealSpeedDegPerDay<0};
}
export function buildKundli({core,utc,ttMinusUtcSeconds,nodeModel,lagna=null,speed=false}) {
  if (!core || typeof core.at!=='function') throw new TypeError('Supply the shared Panchang sphuta core');
  if (!(utc instanceof Date)||!Number.isFinite(+utc))throw new TypeError('Supply a resolved UTC Date');
  if (!Number.isFinite(ttMinusUtcSeconds))throw new TypeError('Explicit TT–UTC offset required');
  if (!['Mean','True'].includes(nodeModel))throw new TypeError('Select Mean or True Rahu/Ketu explicitly');
  if (typeof speed!=='boolean') throw new TypeError('speed must be boolean');
  const instant=core.at(utc,ttMinusUtcSeconds);
  const asc=lagna===null?null:checkPosition(lagna);
  const ascD9=asc===null?null:navamshaRashi(asc.nakshatra,asc.pada);
  const bodies=[...GRAHA,[nodeModel+'Rahu','राहु'],[nodeModel+'Ketu','केतु']];
  const graha=bodies.map(([id,name])=>positionRecord(id,name,instant.position(id,{speed}),asc?.rashi??null,ascD9));
  const year=utc.getUTCFullYear();
  return {version:VERSION,utc:utc.toISOString(),ttMinusUtcSeconds,nodeModel,houseSystem:asc?'whole-sign':null,
    lagna:asc?{longitude:asc.sidereal,rashi:asc.rashi,nakshatra:asc.nakshatra,pada:asc.pada,navamshaRashi:ascD9}:null,graha,
    validation: {withinReferenceAuditYears:year>=2026&&year<=2040,releaseStatus:'draft-not-certified',
      note:'Reference audit covers sampled modern geocentric positions only; birth time, historical ephemeris, lagna and houses require separate validation.'},
    provenance:instant.provenance??core.provenance??null};
}
