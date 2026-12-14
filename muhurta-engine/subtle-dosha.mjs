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
export function subtleMarriageEvidence({grahas,limbs}){
 return {ekargala:ekargalaEvidence({sun:grahas.sun,moon:grahas.moon,yoga:limbs.yoga}),
  latha:lathaEvidence(grahas),simhastha:simhasthaEvidence(grahas)};
}
