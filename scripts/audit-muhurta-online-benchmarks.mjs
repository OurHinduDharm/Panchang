// Reproducible research comparison: references are dated, city-specific
// observations, not automated or definitive shastric test oracles.
import {createMuhurtaEngine} from "../muhurta-engine/index.mjs";
import {options} from "../tests/muhurta-engine-helpers.mjs";
import {compareReferenceInterval} from "./muhurta-reference-comparison.mjs";
import assert from "node:assert/strict";
const observer={latitude:30.3165,longitude:78.0322,elevation:640};
const engine=createMuhurtaEngine({...options,observer});
const iso=s=>Date.parse(s+"+05:30");
const couples=[
 {name:"no-birth-details",request:{activity:"vivaha"}},
 {name:"synthetic-couple-2",request:{activity:"vivaha",bride:{rashi:6,nakshatra:14,lagna:6},groom:{rashi:8,nakshatra:18,lagna:8}}},
 {name:"synthetic-couple-3",request:{activity:"vivaha",bride:{rashi:9,nakshatra:20,lagna:9},groom:{rashi:12,nakshatra:27,lagna:12}}}
];
const output={schema:1,location:"Dehradun, Uttarakhand, India",observer,timezone:"Asia/Kolkata",
 notes:["Research only; personal inputs are synthetic, not recommendations.","A listed day or panchanga-only window does not imply all lagna, personal and source-specific conditions pass.","Reference uses its own coordinates/elevation and minute precision; edges may differ.","Date labels are local sunrise-day anchors; windows can cross midnight."],comparisons:[],publicationApproved:false};
for(const profile of couples){
 const day=engine.day("2027-02-27",profile.request);
 output.comparisons.push({category:"vivaha",date:"2027-02-27",profile:profile.name,
  reference:{source:"Drik Panchang",url:"https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=1273313&year=2027",scope:"Panchanga-shuddhi only, not personalized",precision:"minute",start:iso("2027-02-27T22:08:00"),end:iso("2027-02-28T06:46:00")},
  result:compareReferenceInterval(day,{start:iso("2027-02-27T22:08:00"),end:iso("2027-02-28T06:46:00")})});
}
for(const profile of [
 {name:"no-birth-details",request:{activity:"upanayana"}},
 {name:"synthetic-birth-1",request:{activity:"upanayana",birth:{rashi:1,nakshatra:1,lagna:1}}},
 {name:"synthetic-birth-2",request:{activity:"upanayana",birth:{rashi:6,nakshatra:14,lagna:6}}}
]){
 const day=engine.day("2027-03-10",profile.request);
 output.comparisons.push({category:"upanayana",date:"2027-03-10",profile:profile.name,
  reference:{source:"FindMyMuhurat",url:"https://findmymuhurat.com/hi/upanayana-muhurat/2027/dehradun/",scope:"Listed calendar date only; no reference interval asserted",precision:"day"},
  result:compareReferenceInterval(day,{start:day.sunrise,end:day.sunset})});
}
assert.equal(output.comparisons.length,6);console.log(JSON.stringify(output));
