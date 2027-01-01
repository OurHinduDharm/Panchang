import {naturalRelationship} from "./kundli/graha-classical.mjs";
// Source-specific evidence for marriage elections, not automatic exclusions.
// MC 6.59, 62, 64, 68–69; Muhurtraj pp. 69–71,79,83–84.
// MC 1.49–51. Keep regional precedence and strength relief unresolved.
const mod=(x,n)=>(x%n+n)%n;
const check=(x,min,max,name)=>{if(!Number.isInteger(x)||x<min||x>max)throw new RangeError(name);return x};
const star=g=>check(g?.nakshatra,1,27,"Nakshatra");
const pada=g=>check(g?.pada,1,4,"Pada");
const yogas=[1,6,9,10,13,15,17,19];
function cycle28(g){
 const n=star(g);
 if(typeof g.abhijit!=="boolean")throw new RangeError("Explicit Abhijit membership required");
 if(g.abhijit){
  if(!((n===21&&pada(g)===4)||(n===22&&pada(g)===1)))throw new RangeError("Invalid Abhijit membership");
  return 22;
 }
 return n<=21?n:n+1;
}
export function ekargalaEvidence({sun,moon,yoga}){
 check(yoga,1,27,"Yoga");
 const active=yogas.includes(yoga);
 const d27=mod(star(moon)-star(sun),27)+1;
 const d28=mod(cycle28(moon)-cycle28(sun),28)+1;
 return {source:"MC 6.62; Muhurtraj p79",yoga,activeYoga:active,
  chintamani28:{distance:d28,hit:active&&d28%2===1},
  narada27:{distance:d27,hit:active&&d27%2===1},
  scope:"evidence-only"};
}
// Inclusive counts, fixed direction, not current retrograde speed.
const counts=Object.freeze({sun:12,saturn:8,jupiter:6,mars:3,mercury:-7,rahu:-9,moon:-22,venus:-5});
export function lathaTarget(body,nakshatra){
 if(!Object.hasOwn(counts,body))throw new RangeError("Unlisted Latha graha");
 const n=check(nakshatra,1,27,"Nakshatra"),c=counts[body];
 return mod(n-1+Math.sign(c)*(Math.abs(c)-1),27)+1;
}
export function lathaEvidence(grahas){
 const moon=grahas.moon,targets=[];
 const lunarStar=star(moon),lunarPada=pada(moon);
 for(const key of Object.keys(counts)){
  const g=grahas[key];
  const target=lathaTarget(key,star(g));
  const sameStar=target===lunarStar,samePada=pada(g)===lunarPada;
  // The lunar rule names the full Moon, and its displaced target cannot
  // coincide with its own current star. Keep target but do not invent
  // a phase eligibility rule or apply it to other election targets.
  targets.push({graha:key,target,pada:g.pada,sameStar,samePada,
   hit:key!=="moon"&&sameStar&&samePada,
   eligibility:key==="moon"?"full-moon-condition-unresolved":"included"});
 }
 return {source:"MC 6.59,64",targets,matched:targets.filter(t=>t.hit).map(t=>t.graha),
  scope:"evidence-only"};
}
export function simhasthaEvidence({sun,jupiter}){
 const solarSign=check(sun?.rashi,1,12,"Solar sign");
 const guruSign=check(jupiter?.rashi,1,12,"Jupiter sign");
 const n=star(jupiter),p=pada(jupiter);
 const navamsha=check(jupiter.navamsha,1,12,"Jupiter navamsha");
 const leo=guruSign===5;
 return {source:"MC 1.49–51",leo,capricorn:guruSign===10,
  firstFivePadas:leo&&(n===10||n===11&&p===1),
  leoNavamsha:leo&&navamsha===5,ariesSun:solarSign===1,
  region:"not-adjudicated",scope:"evidence-only"};
}
// MC 6.66–68, Piyushadhara (Satik, digital p.162).
// https://jainqq.org/pagetext/Muhurt_Chintamani_Satik/034207/162
const monthlyDagdha=Object.freeze([6,4,8,6,10,8,12,10,2,12,4,2]);
export function masaDagdhaEvidence(solarSign,tithi){
 const sign=check(solarSign,1,12,"Solar sign");
 const withinPaksha=mod(check(tithi,1,30,"Tithi")-1,15)+1;
 return {source:"MC 6.66",withinPaksha,dagdhaTithi:monthlyDagdha[sign-1],
  hit:withinPaksha===monthlyDagdha[sign-1],region:"not-adjudicated",scope:"evidence-only"};
}
const sector=g=>(star(g)-1)*4+pada(g)-1;
export function jamitraEvidence(grahas,lagna){
 const moon=grahas.moon;
 const moonSign=check(moon.rashi,1,12,"Moon sign");
 const lagnaSign=check(lagna?.rashi,1,12,"Lagna sign");
 // 55th navamsha inclusive = 54 sectors ahead; not just D9 sign.
 const moonSector=sector(moon);
 const lagnaSector=lagna.navamshaPart==null?null:
  (lagnaSign-1)*9+check(lagna.navamshaPart,1,9,"Lagna navamsha part")-1;
 const matches={moonSeventh:[],lagnaSeventh:[],moonExactNavamsha:[],lagnaExactNavamsha:lagnaSector===null?null:[]};
 for(const [key,g] of Object.entries(grahas)){
  const sign=check(g.rashi,1,12,"Graha sign"),q=sector(g);
  if(key!=="moon"&&mod(sign-moonSign,12)===6)matches.moonSeventh.push(key);
  if(mod(sign-lagnaSign,12)===6)matches.lagnaSeventh.push(key);
  if(key!=="moon"&&mod(moonSector-q,108)===54)matches.moonExactNavamsha.push(key);
  if(lagnaSector!==null&&mod(lagnaSector-q,108)===54)matches.lagnaExactNavamsha.push(key);
 }
 return {source:"MC 6.67; Piyushadhara",...matches,scope:"evidence-only"};
}
const lords=["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"];
// Commentary names own, exaltation and friendly signs. These are facts,
// not a numeric strength threshold or a universal override.
function dignityEvidence(id,g){
 const sign=check(g?.rashi,1,12,"Graha sign"),owner=lords[sign-1];
 const own=owner===id,exalted=sign===(id==="Sun"?1:2);
 const friendly=naturalRelationship(id,owner)===1;
 return {sign,own,exalted,friendly,supports:own||exalted||friendly};
}
export function solarLunarReliefEvidence({sun,moon}){
 const a=dignityEvidence("Sun",sun),b=dignityEvidence("Moon",moon);
 return {source:"MC 6.68; Piyushadhara",sun:a,moon:b,
  bothSupported:a.supports&&b.supports,scope:"candidate-relief-only"};
}

export function subtleMarriageEvidence({grahas,limbs,lagna}){
 return {ekargala:ekargalaEvidence({sun:grahas.sun,moon:grahas.moon,yoga:limbs.yoga}),
  latha:lathaEvidence(grahas),simhastha:simhasthaEvidence(grahas),
  masaDagdha:masaDagdhaEvidence(grahas.sun.rashi,limbs.tithi),
  jamitra:jamitraEvidence(grahas,lagna),solarLunarRelief:solarLunarReliefEvidence(grahas)};
}
