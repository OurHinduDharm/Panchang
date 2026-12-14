import {taraPosition,chandraHouse} from "../muhurta-source-rules.mjs";
import {wholeSignHouse} from "./kundli/kundli.mjs";
import {compoundRelationship,fullGrahaAspects} from "./kundli/graha-classical.mjs";

const lords=["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"];

// Public birth and lunar inputs are one-based. Select the old quarter
// interpretation explicitly documented alongside the thirds in Piyushadhara.
export function taraBala(birthStar,star,pada){
  if(!Number.isInteger(pada)||pada<1||pada>4)throw new RangeError("Invalid pada");
  const base=taraPosition(birthStar-1,star-1);
  const barredPada=({3:1,5:4,7:3})[base.tara]??null;
  let status=base.baseStatus;
  if(barredPada!==null){
    const adverse=base.paryaya===1||base.paryaya===2&&pada===barredPada;
    status=adverse?"unfavorable":"favorable";
  }
  return {...base,status,barredPada:base.paryaya===2?barredPada:null,source:"MC 4.11–13, older pada reading"};
}

// MC 5.46–47. Ritual Guru-bala is separate from general gochara vedha.
export function guruBala(birthRashi,{rashi,navamsha}){
  const house=wholeSignHouse(rashi,birthRashi);
  wholeSignHouse(navamsha,1);
  const base=[2,5,7,9,11].includes(house)?"favorable":[1,3,6,10].includes(house)?"puja":"unfavorable";
  const relief=[];
  if(rashi===4)relief.push("exalted");
  if([9,12].includes(rashi))relief.push("own");
  if([1,8].includes(rashi))relief.push("friendly");
  if([9,12].includes(navamsha))relief.push("own-navamsha");
  if(navamsha===rashi)relief.push("vargottama");
  const adverse=[2,3,6,7,10].includes(rashi);
  // Do not silently invent a precedence if D1 and D9 conflict.
  const status=adverse?(relief.length?"conflict":"unfavorable"):relief.length?"favorable":base;
  return {source:"MC 5.46–47, Piyushadhara",house,base,relief,adverse,status};
}

const sunVedha={6:12,10:4,3:9,11:5};
const moonVedha={1:5,3:9,6:12,7:2,10:4,11:8};
const shuklaVedha={2:6,9:8,5:4};
const guruVedha={2:12,5:4,7:3,9:10,11:8};
function vedha(grahas,birthRashi,body,map){
  const house=wholeSignHouse(grahas[body].rashi,birthRashi);
  const at=n=>Object.entries(grahas)
    .filter(([key,g])=>key!==body&&!(body==="moon"&&key==="mercury")&&
      !(body==="sun"&&key==="saturn")&&wholeSignHouse(g.rashi,birthRashi)===n)
    .map(([key])=>key);
  const obstruction=map[house]??null;
  const reverse=Object.keys(map).filter(n=>map[n]===house).flatMap(n=>at(Number(n)));
  const blockers=obstruction===null?[]:at(obstruction);
  return {house,obstruction,blockers,reverse,source:"MC 4.1–5, janma-rashi reckoning"};
}

export function sunBala(birthRashi,grahas){
  const transit=vedha(grahas,birthRashi,"sun",sunVedha);
  const ok=transit.obstruction==null?transit.reverse.length>0:!transit.blockers.length;
  return {...transit,status:ok?"favorable":"unfavorable"};
}

export function chandraBala(birthRashi,grahas,tithi){
  if(!Number.isInteger(tithi)||tithi<1||tithi>30)throw new RangeError("Invalid tithi");
  const moon=grahas.moon;
  const base=chandraHouse(birthRashi,moon.rashi);
  const transit=vedha(grahas,birthRashi,"moon",tithi<=15?{...moonVedha,...shuklaVedha}:moonVedha);
  const afflictions=[],relief=[];
  const maleficAt=house=>Object.entries(grahas).some(([k,g])=>
    k!=="moon"&&g.nature==="malefic"&&wholeSignHouse(g.rashi,moon.rashi)===house);
  if(maleficAt(2)&&maleficAt(12))afflictions.push("hemmed");
  if(maleficAt(1))afflictions.push("conjunction");
  if(maleficAt(7))afflictions.push("opposition");
  const lord=lords[moon.navamsha-1],owner=grahas[lord.toLowerCase()];
  if(owner.nature==="benefic")relief.push("benefic-navamsha");
  if(compoundRelationship("Moon",lord,moon.rashi,owner.rashi)?.score===2)relief.push("great-friend-navamsha");
  if(fullGrahaAspects("Jupiter",grahas.jupiter.rashi).some(a=>a.targetRashi===moon.rashi))relief.push("jupiter-aspect");
  const clear=transit.obstruction!==null&&!transit.blockers.length;
  const reverse=transit.obstruction===null&&transit.reverse.length>0;
  const status=afflictions.length?(relief.length?"conflict":"unfavorable"):
    clear||reverse||relief.length?"favorable":"unfavorable";
  return {...base,transit,afflictions,relief,status,source:"MC 4.1–7, whole signs"};
}

export function personalStrength({grahas,limbs},birth={}){
  const {rashi,nakshatra,lagna}=birth;
  if(lagna!=null)wholeSignHouse(lagna,1);
  if(nakshatra!=null&&(!Number.isInteger(nakshatra)||nakshatra<1||nakshatra>27))throw new RangeError("Invalid birth star");
  // A nakshatra spans four padas and a sign spans nine. Reject physically
  // incompatible inputs without deriving a missing birth sign.
  if(rashi!=null&&nakshatra!=null&&
    (4*nakshatra<=9*(rashi-1)||4*(nakshatra-1)>=9*rashi))throw new RangeError("Birth sign and star do not overlap");
  return {
    tara:nakshatra==null?null:taraBala(nakshatra,limbs.nakshatra,limbs.pada),
    sun:rashi==null?null:sunBala(rashi,grahas),
    chandra:rashi==null?null:chandraBala(rashi,grahas,limbs.tithi),
    guru:rashi==null?null:guruBala(rashi,grahas.jupiter),
    guruTransit:rashi==null?null:vedha(grahas,rashi,"jupiter",guruVedha)
  };
}
