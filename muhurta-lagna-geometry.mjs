// Reused geometry from OurHinduDharm/Kundli src/lagna.mjs (blob b51818efb2e9b00e97b38807ab71eb419ab4ce1d).
// Geometric eastern intersection of the true ecliptic and local horizon.
// All angular inputs are degrees; east longitude positive. No refraction,
// terrain, horizon dip or topocentric parallax is used for this definition.
const RAD=Math.PI/180;
function normalize(x){
 const r=x%360;
 if(r===0)return 0;
 if(r>0)return r;
 return 360+r===360?360-2**-44:360+r;
}
export function calculateLagna({greenwichApparentSiderealDegrees,longitude,latitude,trueObliquityDegrees,ayanamsaDegrees}){
 if(![greenwichApparentSiderealDegrees,longitude,latitude,trueObliquityDegrees,ayanamsaDegrees].every(Number.isFinite))
  throw new TypeError("Explicit finite frame and observer parameters required");
 if(Math.abs(longitude)>180||Math.abs(latitude)>90||trueObliquityDegrees<=0||trueObliquityDegrees>=90)
  throw new RangeError("Invalid geographic coordinates or obliquity");
 // Outside the polar circles the usual eastern intersection is unique.
 // Polar cases need a separate convention and verification.
 if(Math.abs(latitude)>=90-trueObliquityDegrees)throw new RangeError("Polar-circle ascendant convention not yet supported");
 const localSiderealDegrees=normalize(normalize(greenwichApparentSiderealDegrees)+longitude);
 const theta=localSiderealDegrees*RAD,phi=latitude*RAD,eps=trueObliquityDegrees*RAD;
 // Horizon condition: A cos(lambda) + B sin(lambda) = 0.
 const A=Math.cos(phi)*Math.cos(theta);
 const B=Math.cos(phi)*Math.sin(theta)*Math.cos(eps)+Math.sin(phi)*Math.sin(eps);
 const tropical=normalize(Math.atan2(A,-B)/RAD);
 const sidereal=normalize(tropical-normalize(ayanamsaDegrees));
 let q=Math.floor(sidereal*108/360);
 if(sidereal>=(q+1)*360/108)q++;
 else if(sidereal<q*360/108)q--;
 return {tropical,sidereal,rashi:Math.floor(sidereal/30)+1,nakshatra:Math.floor(q/4)+1,pada:q%4+1,
  localSiderealDegrees,provenance:"geometric eastern horizon, true ecliptic of date; caller-supplied GAST, obliquity and ayanamsa"};
}
