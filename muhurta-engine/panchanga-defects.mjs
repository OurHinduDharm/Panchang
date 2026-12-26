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

/**
 * Full, exact Bhadra evidence assembled from one complete Vishti Karana.
 * Input Karana index is the shared engine's zero-based sector; tithi rows
 * need exactStart/exactEnd recovered across sunrise. Both source profiles
 * remain separately tagged. An incomplete boundary is unresolved.
 */
export function bhadraResearchEvidence({karana,tithi}={}){
  if(!karana||!Number.isInteger(karana.index)||!validInterval(karana.start,karana.end))
    return Object.freeze({status:"unresolved",reason:"vishti-boundary"});
  const tithiIndex=Math.floor(karana.index/2);
  if(VISHTI_KARANA_BY_TITHI[tithiIndex]!==karana.index)
    return Object.freeze({status:"not-applicable",reason:"not-vishti-karana"});
  if(!tithi||tithi.index!==tithiIndex||!validInterval(tithi.exactStart,tithi.exactEnd)||
     karana.start<tithi.exactStart||karana.end>tithi.exactEnd)
    return Object.freeze({status:"unresolved",reason:"exact-tithi-bounds",tithiIndex});
  const limbs=bhadraLimbPeriods(karana);
  const ratnamala=ratnamalaBhadraFaceTail({tithiIndex,tithiStart:tithi.exactStart,
    tithiEnd:tithi.exactEnd,bhadraStart:karana.start,bhadraEnd:karana.end});
  return Object.freeze({status:ratnamala.status==="calculated"?"calculated":"partial",
    tithiIndex,karanaIndex:karana.index,start:karana.start,end:karana.end,
    bhadraHalf:BHADRA_TITHI_HALVES[tithiIndex],limbs,ratnamala,
    caution:"Research evidence only. Do not treat Ratnamala puccha as a general permission; routine trade continues to avoid Bhadra."});
}

export const panchangaDefectConstants=Object.freeze({ghatiMs:GHATI_MS,dayParts:DAY_PARTS,randhraGhatis:RANDHRA_GHATIS});


// MC 1.44, Piyushadhara's quotation from Kashyapa-Samhita:
// limb weights sum to 30 and are proportionally scaled to actual Vishti span.
const BHADRA_LIMBS=Object.freeze([
  Object.freeze({limb:"mukha",weight:5,result:"कार्यहानि"}),
  Object.freeze({limb:"kantha",weight:1,result:"मृत्यु"}),
  Object.freeze({limb:"vaksha",weight:11,result:"निःस्वता"}),
  Object.freeze({limb:"nabhi",weight:4,result:"च्युति"}),
  Object.freeze({limb:"kati",weight:6,result:"उन्मत्तता"}),
  Object.freeze({limb:"puccha",weight:3,result:"ध्रुव जय"})
]);

// Ratnamala's separately quoted prahara table in Piyushadhara's
// commentary on MC 1.44. This is evidence only, not merged with Kashyapa's
// proportional limb method and not a routine permission to trade in tail.
const BHADRA_TITHI_HALVES=Object.freeze({3:"उत्तरार्ध",7:"पूर्वार्ध",10:"उत्तरार्ध",14:"पूर्वार्ध",17:"उत्तरार्ध",21:"पूर्वार्ध",24:"उत्तरार्ध",28:"पूर्वार्ध"});
const VISHTI_KARANA_BY_TITHI=Object.freeze({3:7,7:14,10:21,14:28,17:35,21:42,24:49,28:56});
const BHADRA_PRAHARA=Object.freeze({
  3:Object.freeze({mukha:5,puccha:8}),
  7:Object.freeze({mukha:2,puccha:1}),
  10:Object.freeze({mukha:7,puccha:6}),
  14:Object.freeze({mukha:4,puccha:3}),
  17:Object.freeze({mukha:8,puccha:7}),
  21:Object.freeze({mukha:3,puccha:2}),
  24:Object.freeze({mukha:6,puccha:5}),
  28:Object.freeze({mukha:1,puccha:4})
});

/**
 * Kashyapa-Samhita limb proportions quoted by Piyushadhara on MC 1.44.
 * The limb durations scale to the complete actual Vishti span. This does
 * not grant ordinary auspicious eligibility to any Bhadra limb.
 */
export function bhadraLimbPeriods({start,end}={}){
  if(!validInterval(start,end))throw new RangeError("Complete Vishti interval required");
  const duration=end-start,periods=[];
  let cursor=start,cumulative=0;
  for(const item of BHADRA_LIMBS){
    const previous=cumulative;
    cumulative+=item.weight;
    const next=cumulative===30?end:start+Math.ceil(duration*cumulative/30);
    if(!validInterval(cursor,next))throw new RangeError("Invalid Bhadra limb boundary");
    periods.push(Object.freeze({...item,start:cursor,end:next,
      source:"Kashyapa-Samhita quoted in Piyushadhara on MC 1.44"}));
    cursor=next;
    if(cumulative<=previous)throw new RangeError("Invalid Bhadra proportion");
  }
  return Object.freeze(periods);
}

/**
 * Separate Ratnamala face/tail prahara windows quoted in Piyushadhara on
 * MC 1.44. Prahara = full tithi duration / 8. Face is the first five
 * ghaṭīs of its named prahara; tail is the final three. The result is
 * intersected with the independently supplied full Vishti interval.
 *
 * tithiIndex is zero-based (0..29); exact tithi boundaries are mandatory.
 */
export function ratnamalaBhadraFaceTail({tithiIndex,tithiStart,tithiEnd,bhadraStart,bhadraEnd}={}){
  if(!Number.isInteger(tithiIndex)||tithiIndex<0||tithiIndex>29||
     !validInterval(tithiStart,tithiEnd)||!validInterval(bhadraStart,bhadraEnd)||
     bhadraStart<tithiStart||bhadraEnd>tithiEnd)
    return Object.freeze({status:"unresolved",reason:"exact-tithi-or-vishti-bounds",periods:Object.freeze([])});
  const spec=BHADRA_PRAHARA[tithiIndex];
  if(!spec)return Object.freeze({status:"not-applicable",reason:"not-a-vishti-tithi",periods:Object.freeze([])});
  const half=BHADRA_TITHI_HALVES[tithiIndex],tolerance=1000;
  const tithiDuration=tithiEnd-tithiStart;
  const karanaFraction=(bhadraEnd-bhadraStart)/tithiDuration;
  // One Karana spans half a tithi by angular measure. Use a conservative
  // 0.4–0.6 band only as a completeness guard, not as a timing substitute.
  if(karanaFraction<0.4||karanaFraction>0.6)
    return Object.freeze({status:"unresolved",reason:"vishti-not-half-tithi",periods:Object.freeze([])});
  const edgeAgrees=half==="पूर्वार्ध"
    ?Math.abs(bhadraStart-tithiStart)<=tolerance
    :Math.abs(bhadraEnd-tithiEnd)<=tolerance;
  if(!edgeAgrees)return Object.freeze({status:"unresolved",reason:"tithi-karana-boundary-mismatch",periods:Object.freeze([])});
  const prahara=tithiDuration/8;
  const boundary=n=>tithiStart+Math.round(tithiDuration*n/8);
  const source="Ratnamala quoted in Piyushadhara on MC 1.44";
  const raw=[
    {kind:"mukha",ordinal:spec.mukha,start:boundary(spec.mukha-1),end:boundary(spec.mukha-1)+5*GHATI_MS},
    {kind:"puccha",ordinal:spec.puccha,start:boundary(spec.puccha)-3*GHATI_MS,end:boundary(spec.puccha)}
  ];
  const periods=raw.map(slot=>{
    const praharaStart=boundary(slot.ordinal-1),praharaEnd=boundary(slot.ordinal);
    const requested=slot.kind==="mukha"?5*GHATI_MS:3*GHATI_MS;
    if(slot.end>praharaEnd||slot.start<praharaStart||prahara<requested)
      return Object.freeze({...slot,source,complete:false,overlap:false,start:null,end:null,
        reason:"prahara-shorter-than-required-limb"});
    const start=Math.max(slot.start,bhadraStart),end=Math.min(slot.end,bhadraEnd);
    if(end<=start)
      return Object.freeze({...slot,source,complete:false,overlap:false,start:null,end:null,
        reason:"scheduled-limb-outside-this-vishti-half"});
    const complete=start===slot.start&&end===slot.end;
    return Object.freeze({...slot,start,end,source,complete,overlap:true,
      reason:complete?null:"limb-partially-clipped-by-vishti-boundary"});
  });
  const complete=periods.every(p=>p.complete&&p.overlap);
  return Object.freeze({status:complete?"calculated":"partial",praharaMs:prahara,
    periods:Object.freeze(periods),source,interpretation:"Ratnamala profile; separate from Kashyapa limb proportions",bhadraHalf:half});
}


// MC1.32, Piyushadhara printed p.25: 20 palas (one-third ghati)
// around local midday and local midnight, ten palas on either side.
const PALA_MS=GHATI_MS/60;
export function mc132MidpointDefects({midday,sunset,nextSunrise}={}){
  const centers=[
    {kind:"midday",at:midday},
    {kind:"night-midpoint",at:Number.isSafeInteger(sunset)&&Number.isSafeInteger(nextSunrise)
      ?Math.floor((sunset+nextSunrise)/2):null}
  ];
  const half=10*PALA_MS;
  return Object.freeze(centers.flatMap(({kind,at})=>{
    if(!Number.isSafeInteger(at))return [];
    const start=at-half,end=at+half;
    if(!validInterval(start,end))throw new RangeError("Invalid MC1.32 midpoint interval");
    return [Object.freeze({start,end,center:at,kind,palasBefore:10,palasAfter:10,
      source:"MC 1.32; Piyushadhara printed p.25"})];
  }));
}


// MC1.32, Piyushadhara gloss as elaborated in Rashtriya Sanskrit
// Sansthan's 2015 FJAB-01 Patha 12.3.4, pp.39–40:
// Kuna-navamsa is a Navamsa sign owned by a malefic graha.
// Sun=Leo; Mars=Aries/Scorpio; Saturn=Capricorn/Aquarius;
// waning Moon=Cancer; Mercury's signs when Mercury is joined to malefics.
const NAVAMSHA_LORD=Object.freeze({
  1:"mars",2:"venus",3:"mercury",4:"moon",5:"sun",6:"mercury",
  7:"venus",8:"mars",9:"jupiter",10:"saturn",11:"saturn",12:"jupiter"
});
const KUNA_FIXED=new Set([1,5,8,10,11]);
/**
 * Evaluate the D9 rising sign's lord, not merely occupancy of the D9 Lagna.
 * Moon/Mercury sign-lord cases depend on their source-specific nature in
 * the same chart; missing/uncertain evidence remains unresolved.
 */
export function kunaNavamshaStatus({navamshaRashi,moonNature,mercuryNature}={}){
  if(!Number.isInteger(navamshaRashi)||navamshaRashi<1||navamshaRashi>12)
    return Object.freeze({status:"unresolved",reason:"navamsha-lagna-sign"});
  const lord=NAVAMSHA_LORD[navamshaRashi];
  if(KUNA_FIXED.has(navamshaRashi))
    return Object.freeze({status:"malefic",lord,navamshaRashi,
      source:"MC 1.32 Piyushadhara; FJAB-01 Patha 12.3.4"});
  if(lord==="moon"){
    if(!["benefic","malefic"].includes(moonNature))
      return Object.freeze({status:"unresolved",reason:"moon-strength-for-cancer-navamsa",lord,navamshaRashi});
    return Object.freeze({status:moonNature==="malefic"?"malefic":"clear",lord,navamshaRashi,
      source:"MC 1.32 Piyushadhara; FJAB-01 Patha 12.3.4"});
  }
  if(lord==="mercury"){
    if(!["benefic","malefic"].includes(mercuryNature))
      return Object.freeze({status:"unresolved",reason:"mercury-association-for-mercury-navamsa",lord,navamshaRashi});
    return Object.freeze({status:mercuryNature==="malefic"?"malefic":"clear",lord,navamshaRashi,
      source:"MC 1.32 Piyushadhara; FJAB-01 Patha 12.3.4"});
  }
  return Object.freeze({status:"clear",lord,navamshaRashi,
    source:"MC 1.32 Piyushadhara; FJAB-01 Patha 12.3.4"});
}
