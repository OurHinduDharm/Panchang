import {wholeSignHouse} from "./kundli.mjs";
const IDS=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const nodeID=id=>/^(Mean|True)(Rahu|Ketu)$/.test(id)?id.replace(/^(Mean|True)/,""):id;
const norm=x=>x<0?x+360:x;
// Phaladeepika 2.27 and 6.8. Whole-sign operational interpretation.
// Mixed sides and missing node data are not declared pure Kartari.
export function analyzeKartari(chart){
 const asc=chart?.lagna?.rashi;
 if(!Number.isInteger(asc)||asc<1||asc>12||!Array.isArray(chart.graha))throw new TypeError("Complete chart required");
 const planets=new Map();
 for(const g of chart.graha){
  const id=nodeID(g.id);
  if(![...IDS,"Rahu","Ketu"].includes(id)||planets.has(id))throw new RangeError("Unexpected or duplicate graha");
  if(!Number.isFinite(g.longitude)||g.longitude<0||g.longitude>=360||Math.floor(g.longitude/30)+1!==g.rashi)throw new RangeError("Invalid graha longitude or sign");
  planets.set(id,{...g,id});
 }
 if(IDS.some(id=>!planets.has(id)))throw new RangeError("Seven classical grahas required");
 const nodeCount=Number(planets.has("Rahu"))+Number(planets.has("Ketu"));
 if(nodeCount===1)throw new RangeError("Incomplete node pair");
 if(nodeCount===2){
  if(!["Mean","True"].includes(chart.nodeModel)||chart.graha.filter(g=>/Rahu|Ketu/.test(g.id)).some(g=>!g.id.startsWith(chart.nodeModel)))throw new RangeError("Inconsistent node model");
 }
 const phase=norm(planets.get("Moon").longitude-planets.get("Sun").longitude);
 const classification=new Map();
 for(const id of ["Jupiter","Venus"])classification.set(id,"benefic");
 for(const id of ["Sun","Mars","Saturn","Rahu","Ketu"])if(planets.has(id))classification.set(id,"malefic");
 // Exact phase boundaries are conservative uncertainty, not invented strength.
 classification.set("Moon",phase===0||phase===180?"uncertain":phase<180?"benefic":"malefic");
 const mercury=planets.get("Mercury");
 const associates=[...planets.values()].filter(g=>g.id!=="Mercury"&&g.rashi===mercury.rashi);
 const mercuryMalefics=associates.filter(g=>classification.get(g.id)==="malefic").map(g=>g.id);
 classification.set("Mercury",mercuryMalefics.length?"malefic":associates.some(g=>classification.get(g.id)==="uncertain")||nodeCount!==2?"uncertain":"benefic");
 const side=house=>[...planets.values()].filter(g=>wholeSignHouse(g.rashi,asc)===house).map(g=>({id:g.id,nature:classification.get(g.id)}));
 const second=side(2),twelfth=side(12);
 const pure=(s,n)=>s.length>0&&s.every(g=>g.nature===n);
 const status=nodeCount!==2?"incomplete":!second.length||!twelfth.length?"absent":pure(second,"benefic")&&pure(twelfth,"benefic")?"shubha":pure(second,"malefic")&&pure(twelfth,"malefic")?"papa":"mixed";
 return {status,second,twelfth,phase,mercuryMalefics,classification:Object.fromEntries(classification),source:"फलदीपिका 2.27; 6.8, 13",
 scope:"लग्न के द्वितीय व द्वादश राशि-भाव का प्राकृतिक शुभ-पाप ग्रह विचार। मिश्रित स्थिति में शुद्ध कर्तरी घोषित नहीं की गई है। यह सम्पूर्ण भावबल या निश्चित फलादेश नहीं है।"};
}
