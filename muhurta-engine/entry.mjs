import {wholeSignHouse} from "./kundli/kundli.mjs";

// MC 13.1–6 with Piyushadhara pp. 455–463 (digital). Outward-facing door.
// Nakshatra indices are zero-based. The commentary groups the four extra
// restored-house stars using the door directions in its travel chapter 11.33.
const directions={
  E:{stars:[3,4],extra:[7],sunFrom:8,tithiClass:0},
  S:{stars:[11,13],extra:[14],sunFrom:5,tithiClass:1},
  W:{stars:[16,20],extra:[],sunFrom:2,tithiClass:2},
  N:{stars:[25,26],extra:[22,23],sunFrom:11,tithiClass:3}
};

export function doorConditions(facing,restored,star,tithi,sunHouse){
  if(!Object.hasOwn(directions,facing)||typeof restored!=="boolean"||
      !Number.isInteger(star)||star<0||star>26||!Number.isInteger(tithi)||tithi<0||tithi>29)
    throw new RangeError("Invalid entrance data");
  const d=directions[facing];
  return {
    star:d.stars.includes(star)||restored&&d.extra.includes(star),
    tithi:tithi!==29&&(tithi+1)%5===d.tithiClass,
    sunLeft:wholeSignHouse(sunHouse,d.sunFrom)<=5
  };
}

// MC 13.6 counts 27 stars inclusively from the Sun and omits Abhijit.
export function kalashaChakra(sunStar,moonStar){
  if(![sunStar,moonStar].every(n=>Number.isInteger(n)&&n>=0&&n<=26))throw new RangeError("Invalid kalasha star");
  const count=(moonStar-sunStar+27)%27+1;
  const sector=count===1?"mouth":count<=5?"east":count<=9?"south":count<=13?"west":
    count<=17?"north":count<=21?"interior":count<=24?"base":"neck";
  return {count,sector,favorable:["south","west","base","neck"].includes(sector)};
}

export function entryConditions(row,request,decision){
  const {grahas:g,lagna,tithi,nakshatra}=row;
  const {failed,missing,pending}=decision;
  decision.source="MC 13.1–6, Piyushadhara";
  const restored=request.activity==="grihapraveshaRestored";
  if(request.facing==null)missing.push("outward-door-direction");
  else{
    const door=doorConditions(request.facing,restored,nakshatra,tithi,g.sun.house);
    decision.door=door;
    for(const [key,matches] of Object.entries(door))if(!matches)failed.push("door-"+key);
  }
  decision.kalasha=kalashaChakra(g.sun.nakshatra-1,nakshatra);
  if(!decision.kalasha.favorable)failed.push("kalasha-"+decision.kalasha.sector);
  if([1,4,7,10].includes(lagna.navamshaRashi))failed.push("movable-navamsha");
  if([1,6,8,12].includes(g.moon.house))failed.push("entry-moon");
  for(const house of [4,8])if(Object.values(g).some(p=>p.house===house))failed.push("occupied-"+house);
  decision.fromBirth={};
  for(const key of ["lagna","rashi"]){
    const natal=request.birth?.[key];
    if(natal==null){missing.push("birth-"+key);continue}
    const house=wholeSignHouse(lagna.rashi,natal);
    decision.fromBirth[key]={house,upachaya:[3,6,10,11].includes(house)};
    if(house===8)failed.push("eighth-from-"+key);
  }
  // The group reading has a node-pair ambiguity. Preserve the individual
  // evidence, without silently omitting either node or forcing all to match.
  decision.placementMatches=Object.fromEntries(Object.entries(g).map(([key,p])=>
    [key,p.nature==="benefic"?[2,3,4,5,7,9,10,11].includes(p.house):
      p.nature==="malefic"?[3,6,11].includes(p.house):null]));
  pending.push("benefic-malefic-group-scope","upachaya-and-fixed-sign-variants","historical-star-occupation",
    "venus-direction","other-entry-doshas");
}
