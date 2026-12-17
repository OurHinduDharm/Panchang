// Source-specific timed exclusions from Muhurtachintamani 1.36–1.39
// with Piyushadhara, Nirnayasagara edition. Research consumer only.
const GHATI_MS=24*60*1000;
const DAY_PARTS=Object.freeze([
  Object.freeze([6,7,8,10,14]),       // Sunday
  Object.freeze([4,6,8,9,12,13,14]), // Monday
  Object.freeze([2,3,4,6,10]),       // Tuesday
  Object.freeze([2,4,8,9,10,14]),    // Wednesday
  Object.freeze([2,6,12,14,15,16]), // Thursday
  Object.freeze([4,5,6,9,10,12,14]), // Friday, continued in v.39
  Object.freeze([1,2,8,10,11,12])    // Saturday
]);
const RANDHRA_GHATIS=Object.freeze({4:8,6:9,8:14,9:25,12:10,14:5});
const validInterval=(a,b)=>Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&a<b;

/**
 * MC 1.38–39, Piyushadhara 1945 ed. pp. 48–49:
 * day defects are the listed sixteenth-parts of the actual local daylight.
 * Return each individual slot; do not merge touching slots, because the
 * ordinal is needed for source evidence. Night is outside this rule layer.
 */
export function dayDefectPeriods({sunrise,sunset,weekday}={}){
  if(!validInterval(sunrise,sunset)||!Number.isInteger(weekday)||weekday<0||weekday>6)
    throw new RangeError("A complete local sunrise–sunset interval and weekday are required");
  const length=sunset-sunrise;
  return DAY_PARTS[weekday].map(ordinal=>{
    const start=sunrise+Math.ceil(length*(ordinal-1)/16);
    const end=sunrise+Math.ceil(length*ordinal/16);
    if(!validInterval(start,end))throw new RangeError("Invalid sixteenth-part boundary");
    return Object.freeze({start,end,ordinal,weekday,part:"day-sixteenth",source:"MC 1.37–39"});
  });
}

/**
 * MC 1.36, Piyushadhara commentary printed p.31:
 * paksha-randhra ordinal tithis avoid the indicated opening ghaṭīs.
 * The commentary explicitly glosses the six durations as ghaṭīs.
 * exactStart must be the astronomical tithi boundary, not a sunrise-clipped
 * daily row. Unknown starts fail closed and are surfaced to the caller.
 */
export function pakshaRandhraPeriods(tithis){
  if(!Array.isArray(tithis))throw new TypeError("Tithi intervals are required");
  const periods=[];
  let unresolved=false;
  for(const t of tithis){
    if(!t||!Number.isInteger(t.index)||t.index<0||t.index>29)continue;
    const ordinal=t.index%15+1;
    const ghatis=RANDHRA_GHATIS[ordinal];
    if(!ghatis)continue;
    if(!Number.isSafeInteger(t.exactStart)){
      unresolved=true;
      continue;
    }
    const end=t.exactStart+ghatis*GHATI_MS;
    if(!Number.isSafeInteger(end)||end<=t.exactStart)throw new RangeError("Invalid paksha-randhra interval");
    periods.push(Object.freeze({start:t.exactStart,end,tithiIndex:t.index,
      ordinal,ghatis,source:"MC 1.36; Piyushadhara commentary"}));
  }
  periods.sort((a,b)=>a.start-b.start);
  return Object.freeze({periods:Object.freeze(periods),unresolved});
}
export const panchangaDefectConstants=Object.freeze({ghatiMs:GHATI_MS,dayParts:DAY_PARTS,randhraGhatis:RANDHRA_GHATIS});
