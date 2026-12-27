/**
 * Apply the Muhurta engine's conservative interpretation of Bhadrā.
 *
 * MC 1.44's day/night parihāra is conditional on a non-deferrable duty
 * (Piyushadhara, printed pp. 37–38). MC 1.45's residence result is a
 * separate lokaphala/apavāda statement whose effect on the general MC
 * 1.34 prohibition is not explicitly reconciled by the commentary.
 *
 * No Ratnamala or Kashyapa mukha/puccha windows are calculated here.
 */
export function muhurtaBhadraFlags(vishti,{exception=null}={}){
  const flags={failed:[],missing:[],relieved:[]};
  if(!vishti||vishti.state==="absent")return flags;
  if(vishti.state==="avoid"){
    flags.failed.push("bhadra");
    return flags;
  }
  if(vishti.state==="unknown"){
    flags.missing.push("bhadra");
    return flags;
  }
  if(vishti.state==="relief"&&vishti.reason==="day-night"){
    if(exception==="day-night-non-deferrable"){
      flags.relieved.push("bhadra-day-night-non-deferrable-parihara");
    }else{
      flags.missing.push("bhadra-day-night-parihara-requires-non-deferrable-work");
    }
    return flags;
  }
  if(vishti.state==="relief"&&vishti.reason==="residence"){
    flags.missing.push("bhadra-residence-effect-unresolved");
    return flags;
  }
  flags.missing.push("bhadra-parihara-scope-unresolved");
  return flags;
}
