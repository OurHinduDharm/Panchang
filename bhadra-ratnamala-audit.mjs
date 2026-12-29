// Research-only audit of the Muhurtachintamani / Piyushadhara Ratnamala
// mukha-puccha windows. This module does not change public Panchang behavior.
const ms = value => {
  if (value == null) return NaN;
  const n = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(n) ? n : NaN;
};

export const RATNAMALA_BHADRA_RULES = Object.freeze({
  3:  Object.freeze({paksha:"Shukla",  half:"उत्तरार्ध", mukha:5, puccha:8}),
  7:  Object.freeze({paksha:"Shukla",  half:"पूर्वार्ध",  mukha:2, puccha:1}),
  10: Object.freeze({paksha:"Shukla",  half:"उत्तरार्ध", mukha:7, puccha:6}),
  14: Object.freeze({paksha:"Shukla",  half:"पूर्वार्ध",  mukha:4, puccha:3}),
  17: Object.freeze({paksha:"Krishna", half:"उत्तरार्ध", mukha:8, puccha:7}),
  21: Object.freeze({paksha:"Krishna", half:"पूर्वार्ध",  mukha:3, puccha:2}),
  24: Object.freeze({paksha:"Krishna", half:"उत्तरार्ध", mukha:6, puccha:5}),
  28: Object.freeze({paksha:"Krishna", half:"पूर्वार्ध",  mukha:1, puccha:4})
});

export function classifyRatnamalaOverlap(namedInterval, vishtiInterval) {
  const a=ms(namedInterval?.start), b=ms(namedInterval?.end);
  const x=ms(vishtiInterval?.start), y=ms(vishtiInterval?.end);
  if (![a,b,x,y].every(Number.isFinite) || !(a<b) || !(x<y)) {
    return {relation:"invalid",overlapMs:0,clippedBeforeMs:0,clippedAfterMs:0};
  }
  const overlapStart=Math.max(a,x);
  const overlapEnd=Math.min(b,y);
  const overlapMs=Math.max(0,overlapEnd-overlapStart);
  const relation=overlapMs===0
    ? "no-overlap"
    : a>=x && b<=y
      ? "contained"
      : "partial";
  return {
    relation,
    overlapMs,
    clippedBeforeMs:Math.max(0,Math.min(b,x)-a),
    clippedAfterMs:Math.max(0,b-Math.max(a,y))
  };
}

function asWindow(start,end,vishti) {
  const interval={start:new Date(start),end:new Date(end)};
  return {...interval,...classifyRatnamalaOverlap(interval,vishti)};
}

/** Reconstruct the current application's T/8 model for one full Vishti karana. */
export function auditRatnamalaBhadraInterval({tithi,vishti}={}) {
  const index=tithi?.index;
  const rule=RATNAMALA_BHADRA_RULES[index];
  const t0=ms(tithi?.start), t1=ms(tithi?.end);
  const v0=ms(vishti?.start), v1=ms(vishti?.end);
  if (!rule || ![t0,t1,v0,v1].every(Number.isFinite) || !(t0<t1) || !(v0<v1)) {
    return {outcome:"unresolved",reason:"missing-or-invalid-interval"};
  }
  if (tithi.half!==rule.half) {
    return {outcome:"unresolved",reason:"tithi-half-does-not-match-ratnamala-row",index,expectedHalf:rule.half,actualHalf:tithi.half??null};
  }

  const duration=t1-t0;
  const praharaMs=duration/8;
  const mukhaStart=new Date(t0+(rule.mukha-1)*praharaMs).getTime();
  const mukhaEnd=new Date(mukhaStart+duration/12).getTime();
  const pucchaPraharaStart=new Date(t0+(rule.puccha-1)*praharaMs).getTime();
  const pucchaPraharaEnd=new Date(pucchaPraharaStart+praharaMs).getTime();
  const pucchaStart=new Date(pucchaPraharaEnd-duration/20).getTime();

  const mukha=asWindow(mukhaStart,mukhaEnd,vishti);
  const puccha=asWindow(pucchaStart,pucchaPraharaEnd,vishti);
  const outcome=[mukha,puccha].some(part=>part.relation==="partial")?"partial":"complete";

  return {
    outcome,index,paksha:rule.paksha,half:rule.half,
    mukhaPrahar:rule.mukha,pucchaPrahar:rule.puccha,
    tithiStart:new Date(t0),tithiEnd:new Date(t1),tithiDurationMs:duration,
    vishtiStart:new Date(v0),vishtiEnd:new Date(v1),mukha,puccha
  };
}


/**
 * Compare unresolved Ratnamala duration interpretations without selecting one.
 *
 * - tithi-proportional: prahara T/8, mukha T/12, puccha T/20.
 * - T/8 + fixed ghati: prahara T/8, mukha 5 ghati, puccha 3 ghati.
 * - fixed prahara: prahara 7.5 ghati, mukha 5 ghati, puccha 3 ghati.
 *
 * One ghati = 24 minutes. This is a sensitivity tool only; it does not imply
 * that either fixed- or proportional-duration reading is textually approved.
 */
export function auditRatnamalaBhadraSensitivity({tithi,vishti}={}) {
  const index=tithi?.index;
  const rule=RATNAMALA_BHADRA_RULES[index];
  const t0=ms(tithi?.start),t1=ms(tithi?.end);
  const v0=ms(vishti?.start),v1=ms(vishti?.end);
  if(!rule||![t0,t1,v0,v1].every(Number.isFinite)||!(t0<t1)||!(v0<v1)||tithi.half!==rule.half){
    return {outcome:"unresolved",reason:"missing-invalid-or-mismatched-interval"};
  }

  const duration=t1-t0;
  const ghatiMs=24*60*1000;
  const models={
    tithiProportional:{praharMs:duration/8,mukhaMs:duration/12,pucchaMs:duration/20},
    tithiPraharFixedGhati:{praharMs:duration/8,mukhaMs:5*ghatiMs,pucchaMs:3*ghatiMs},
    fixedSevenAndHalfGhati:{praharMs:7.5*ghatiMs,mukhaMs:5*ghatiMs,pucchaMs:3*ghatiMs}
  };
  const results={};
  for(const [key,model] of Object.entries(models)){
    const mukhaStart=t0+(rule.mukha-1)*model.praharMs;
    const mukha=asWindow(mukhaStart,mukhaStart+model.mukhaMs,vishti);
    const pucchaPraharaEnd=t0+rule.puccha*model.praharMs;
    const puccha=asWindow(pucchaPraharaEnd-model.pucchaMs,pucchaPraharaEnd,vishti);
    results[key]={
      praharaMs:model.praharMs,
      mukhaDurationMs:model.mukhaMs,
      pucchaDurationMs:model.pucchaMs,
      mukha,
      puccha,
      outcome:[mukha,puccha].some(row=>row.relation==="partial")?"partial":"non-partial"
    };
  }
  const reference=results.tithiProportional.outcome;
  return {
    index,paksha:rule.paksha,half:rule.half,
    mukhaPrahar:rule.mukha,pucchaPrahar:rule.puccha,
    tithiDurationMs:duration,
    models:results,
    changedFromTithiProportional:Object.fromEntries(
      Object.entries(results).filter(([key])=>key!=="tithiProportional")
        .map(([key,row])=>[key,row.outcome!==reference])
    )
  };
}
