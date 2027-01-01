// Traditional descriptive placement, not Shadbala or predictive certainty.
// Brihajjataka 1.6, 1.13–14 and 2.13. Nodes intentionally excluded.
const RULES=Object.freeze({
 Sun:{own:[5],exalt:1,peak:10,moola:5,full:[7]},
 Moon:{own:[4],exalt:2,peak:3,moola:2,full:[7]},
 Mars:{own:[1,8],exalt:10,peak:28,moola:1,full:[4,7,8]},
 Mercury:{own:[3,6],exalt:6,peak:15,moola:6,full:[7]},
 Jupiter:{own:[9,12],exalt:4,peak:5,moola:9,full:[5,7,9]},
 Venus:{own:[2,7],exalt:12,peak:27,moola:7,full:[7]},
 Saturn:{own:[10,11],exalt:7,peak:20,moola:11,full:[3,7,10]}
});
const mod=(v,n)=>((v%n)+n)%n;
const sign=(n)=>mod(n-1,12)+1;
// BPHS chapter 3.51–58, explicit convention; Phaladeepika 1.7 differs for Venus.
const MOOLA=Object.freeze({Sun:[0,20],Moon:[3,30],Mars:[0,12],Mercury:[15,20],Jupiter:[0,10],Venus:[0,15],Saturn:[0,20]});
const LORDS=Object.freeze(["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"]);
const naturalFriends=new Set([2,4,5,8,9,12]),temporaryFriends=new Set([2,3,4,10,11,12]);
export function moolatrikonaPosition(id,longitude){
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Unrounded longitude required");
 if(!Object.hasOwn(RULES,id))return null;
 const r=RULES[id],degree=longitude-(r.moola-1)*30,[lo,hi]=MOOLA[id];
 // Preserve exact exaltation points for Moon/Mercury; use half-open upper bounds.
 const present=degree>=lo&&degree<hi&&(!["Moon","Mercury"].includes(id)||degree>lo);
 return {present,convention:"BPHS-3.51-54",sign:r.moola,lowerDegree:lo,upperDegree:hi,lowerInclusive:!["Moon","Mercury"].includes(id)};
}
export function naturalRelationship(from,to){
 if(from===to||!Object.hasOwn(RULES,from)||!Object.hasOwn(RULES,to))return null;
 const r=RULES[from];let friendly=LORDS[r.exalt-1]===to,hostile=false;
 for(let distance=2;distance<=12;distance++){
  if(LORDS[sign(r.moola+distance-1)-1]!==to)continue;
  if(naturalFriends.has(distance))friendly=true;else hostile=true;
 }
 return friendly&&hostile?0:friendly?1:-1;
}
export function compoundRelationship(from,to,fromRashi,toRashi){
 if(![fromRashi,toRashi].every(x=>Number.isInteger(x)&&x>=1&&x<=12))throw new RangeError("Valid rashis required");
 const natural=naturalRelationship(from,to);if(natural===null)return null;
 const distance=mod(toRashi-fromRashi,12)+1;
 const temporary=temporaryFriends.has(distance)?1:-1;
 const score=natural+temporary;
 return {natural,temporary,score,label:["अधिशत्रु","शत्रु","सम","मित्र","अधिमित्र"][score+2]};
}
export function grahaDignity(id,longitude){
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Unrounded longitude required");
 const r=Object.hasOwn(RULES,id)?RULES[id]:null;
 if(!r)return null;
 const rashi=Math.floor(longitude/30)+1,degree=longitude-(rashi-1)*30;
 const debil=sign(r.exalt+6);
 return {id,rashi,degree,exaltedSign:rashi===r.exalt,debilitatedSign:rashi===debil,
  ownSign:r.own.includes(rashi),moolatrikonaSign:rashi===r.moola,
  exaltationPoint:(r.exalt-1)*30+r.peak,debilitationPoint:(debil-1)*30+r.peak,
  moolatrikona:moolatrikonaPosition(id,longitude),vargottama:null};
}
// Discrete full-sign aspects only; not exact angular drishti-bala.
export function fullGrahaAspects(id,rashi){
 if(!Number.isInteger(rashi)||rashi<1||rashi>12)throw new RangeError("Valid rashi required");
 if(!Object.hasOwn(RULES,id))return null;
 return RULES[id].full.map(distance=>({distance,targetRashi:sign(rashi+distance-1)}));
}
export function analyzeClassicalPlacements(chart){
 if(!Array.isArray(chart?.graha)||!Number.isInteger(chart?.lagna?.rashi)||chart.lagna.rashi<1||chart.lagna.rashi>12)throw new TypeError("Calculated chart required");
 const seen=new Set();
 return chart.graha.map(g=>{
  if(seen.has(g.id))throw new RangeError("Duplicate graha");seen.add(g.id);
  const dignity=grahaDignity(g.id,g.longitude);
  if(!dignity)return {id:g.id,name:g.name,dignity:null,aspects:null,vargottama:g.rashi===g.navamshaRashi};
  if(g.rashi!==dignity.rashi||!Number.isInteger(g.navamshaRashi)||g.navamshaRashi<1||g.navamshaRashi>12)throw new RangeError("Inconsistent chart placement");
  const aspects=fullGrahaAspects(g.id,g.rashi).map(a=>({...a,targetHouse:mod(a.targetRashi-chart.lagna.rashi,12)+1,
   targetGrahas:chart.graha.filter(v=>v.rashi===a.targetRashi).map(v=>v.id)}));
  const vargottama=g.rashi===g.navamshaRashi;
  const lord=LORDS[g.rashi-1],dispositor=chart.graha.find(v=>v.id===lord);
  const relationship=dispositor&&lord!==g.id?compoundRelationship(g.id,lord,g.rashi,dispositor.rashi):null;
  return {id:g.id,name:g.name,dignity:{...dignity,vargottama},aspects,vargottama,dispositor:lord,relationship};
 });
}
