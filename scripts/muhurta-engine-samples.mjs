// The scientific comparison runs outside the application. No birth data.
import {createSky,DAY} from "../muhurta-engine/astronomy.mjs";
import {readFile} from "node:fs/promises";
import {loadDE440s} from "../muhurta-engine/de440s.mjs";
import {options as base} from "../tests/muhurta-engine-helpers.mjs";
const options=process.argv[2]?{...base,kernel:await loadDE440s(await readFile(process.argv[2]))}:base;
const sites=[options.observer,{latitude:28.6139,longitude:77.209},{latitude:19.076,longitude:72.8777}];
const skies=sites.map(observer=>createSky({...options,observer}));
const out=[];
for(let ms=Date.UTC(2026,0,1);ms<Date.UTC(2041,0,1);ms+=DAY){
  const {instant}=skies[0].epoch(ms);
  const chart=skies[0].snapshot(ms);
  const longitudes=Object.fromEntries(chart.positions.map(g=>[g.id,g.longitude]));
  for(const name of ["TrueRahu","TrueKetu"])longitudes[name]=instant.position(name).sidereal;
  const lagnas=skies.map((s,i)=>i===0?chart.lagna.longitude:s.snapshot(ms,{detail:false}).lagna.longitude);
  const {tithi,nakshatra,pada,yoga,karanaIndex}=chart.limbs;
  out.push({ms,tt:instant.ttDaysSinceJ2000,aya:instant.ayanamsa,longitudes,lagnas,
    limbs:[tithi,nakshatra,pada,yoga,karanaIndex]});
}
process.stdout.write(JSON.stringify({sites,out,model:skies[0].provenance.ephemeris}));
