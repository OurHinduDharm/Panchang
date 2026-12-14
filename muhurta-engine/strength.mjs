// Keep the source units and components separate. No synthesized Shadbala total.
import {analyzeClassicalPlacements,compoundRelationship} from "./kundli/graha-classical.mjs";
import {vargaRashi} from "./kundli/shodashavarga.mjs";
import {SHADBALA_GRAHAS,uchchaBala,naisargikaBala} from "./kundli/shadbala.mjs";
import {sripatiSaptavargaja} from "./kundli/saptavargaja.mjs";
import {ojhayugmaBala,kendradiBala,drekkanaBala} from "./kundli/sthana-bala.mjs";
import {digBala} from "./kundli/dig-kala-bala.mjs";
import {sripatiPakshaBala} from "./kundli/natonnata-paksha.mjs";
import {sripatiDrigBala} from "./kundli/angular-drigbala.mjs";

export function shadvarga(degrees) {
  return Object.fromEntries([1,2,3,9,12,30].map(n=>["D"+n,vargaRashi(degrees,n)]));
}

export function grahaBala(chart,sripati,nature) {
  const placements=analyzeClassicalPlacements(chart);
  const planets=chart.graha.filter(g=>SHADBALA_GRAHAS.includes(g.id));
  const byId=Object.fromEntries(planets.map(g=>[g.id,g]));
  const phase={sunLongitude:byId.Sun.longitude,moonLongitude:byId.Moon.longitude};
  const classified=planets.every(g=>["benefic","malefic"].includes(nature[g.id]));
  const components=planets.map(({id,longitude,rashi,navamshaRashi,house})=>{
    const {dignity}=placements.find(p=>p.id===id);
    const compoundByLord=Object.fromEntries(planets.filter(g=>g.id!==id).map(g=>
      [g.id,compoundRelationship(id,g.id,rashi,g.rashi).score]));
    return {
      id,uchcha:uchchaBala(id,longitude),naisargika:naisargikaBala(id),
      ojhayugma:ojhayugmaBala(id,rashi,navamshaRashi).totalVirupas,
      drekkana:drekkanaBala(id,longitude).virupas,
      kendradiWholeSign:kendradiBala(house,{houseSystem:"whole-sign"}).virupas,
      saptavargaja:sripatiSaptavargaja(id,longitude,{
        compoundByLord,natalMoolatrikona:dignity.moolatrikona.present
      }).virupas,
      dig:digBala(id,longitude,sripati).virupas,
      // Fixed Sripati paksha convention is distinct from conditional yuti.
      pakshaSripati:sripatiPakshaBala(id,phase).virupas,
      drig:classified?sripatiDrigBala(id,planets,nature).virupas:null
    };
  });
  return {placements,components,unit:"virupa",status:"components-only",total:null};
}
