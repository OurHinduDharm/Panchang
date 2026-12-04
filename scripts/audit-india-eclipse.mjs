import * as api from '@ishubhamx/panchangam-js';
import { EclipticGeoMoon, SunPosition } from 'astronomy-engine';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const sandbox={window:{},console,Date,setTimeout,clearTimeout};
vm.runInNewContext(await readFile(new URL('../eclipse-panchang.js',import.meta.url),'utf8'),sandbox);
const tools=sandbox.window.__OHDEclipsePanchangTools;
const cities=[['Pithoragarh',29.5828,80.2182,1650],['Delhi',28.6139,77.209,216],['Mumbai',19.076,72.8777,14],['Kolkata',22.5726,88.3639,9],['Chennai',13.0827,80.2707,6],['Guwahati',26.1445,91.7362,55]];
const rows=[];
const zodiacRows=[];
for(const [name,lat,lon,elevation] of cities){
 const observer=new api.Observer(lat,lon,elevation);
 for(const year of Array.from({length:25},(_,i)=>2026+i)){
  const events=await tools.discoverEclipses(year,{name,city:name,lat,lon,elevation},api);
  for(const item of events){
   const g=item.grahan;
   const days=tools.getEclipseDayPanchangs(item.date,observer,api);
   const visibility=tools.getLocalVisibility(g,days);
   rows.push({name,year,date:item.date,grahan:g,visibility,days:days.map(d=>({moonrise:d?.moonrise,moonset:d?.moonset,sunrise:d?.sunrise,sunset:d?.sunset}))});
   if(year<=2031 && tools.isEclipseRitualApplicable(g,visibility)){
     const zodiac=tools.getEclipseZodiac(g,api);
     if(!zodiac)throw Error('Missing real eclipse zodiac '+name+' '+item.date);
     const peak=new Date(g.contact.peak);
     const tropical=g.type==='Surya Grahan'?SunPosition(peak).elon:EclipticGeoMoon(peak).lon;
     const longitude=((tropical-api.getAyanamsa(peak))%360+360)%360;
     const expectedSign=Math.floor(longitude/30);
     const expectedNakshatra=Math.floor(longitude*27/360);
     const nakshatras=['अश्विनी','भरणी','कृत्तिका','रोहिणी','मृगशीर्ष','आर्द्रा','पुनर्वसु','पुष्य','आश्लेषा','मघा','पूर्वाफाल्गुनी','उत्तराफाल्गुनी','हस्त','चित्रा','स्वाती','विशाखा','अनुराधा','ज्येष्ठा','मूल','पूर्वाषाढ़ा','उत्तराषाढ़ा','श्रवण','धनिष्ठा','शतभिषा','पूर्वाभाद्रपदा','उत्तराभाद्रपदा','रेवती'];
     if(zodiac.rashi!==expectedSign || zodiac.nakshatra!==nakshatras[expectedNakshatra])throw Error('Direct longitude mismatch '+name+' '+peak.toISOString());
     const html=tools.renderEclipseCard(item,observer,{module:api,Observer:api.Observer},{name,city:name,lat,lon,elevation});
     if(!html.includes('ग्रहण राशि:') || !html.includes('ग्रहण नक्षत्र:') || !html.includes('अशुभ (प्रतिकूल):'))throw Error('Missing visible card zodiac '+name+' '+peak.toISOString());
     zodiacRows.push({name,year,type:g.type,peak:peak.toISOString(),...zodiac});
   }
  }
 }
}
console.log(JSON.stringify(rows,null,2));
await (await import('node:fs/promises')).writeFile('eclipse-audit-results.json',JSON.stringify(rows,null,2));
if(!rows.length)throw Error('No eclipses returned');

const imd={Delhi:18*60+22,Kolkata:17*60+39,Chennai:18*60+17,Guwahati:17*60+24};
const istMinutes=x=>{const d=new Date(+new Date(x)+19800000);return d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60;};
for(const [name,expected] of Object.entries(imd)){
 const row=rows.find(r=>r.name===name&&r.year===2026&&new Date(+new Date(r.date)+19800000).toISOString().startsWith('2026-03-03'));
 if(!row||!row.visibility.localVisible||!row.visibility.grastodaya)throw Error('Missing IMD visible eclipse '+name);
 if(Math.abs(istMinutes(row.visibility.visibleStart)-expected)>2)throw Error('IMD moonrise discrepancy '+name);
 if(Math.abs(istMinutes(row.grahan.contact.lastContact)-1128)>1)throw Error('IMD lunar end discrepancy '+name);
}


// Real eclipse fixtures: 2026-03-03 (Drik Panchang sidereal chart and
// Shri Chitrapur Math grahana announcement), 2028-12-31 (Mithuna/Ardra).
// https://www.drikpanchang.com/planet/position/planetary-positions-sidereal.html?date=03%2F03%2F2026&lang=en
// https://www.kotidevidevta.com/en/grahan/chandra-grahan/2028-12-31/
for(const [date,sign,nakshatra] of [['2026-03-03','सिंह','पूर्वाफाल्गुनी'],['2028-12-31','मिथुन','आर्द्रा']]){
 const matches=zodiacRows.filter(r=>r.type==='Chandra Grahan' && r.peak.startsWith(date));
 if(!matches.length || matches.some(r=>r.name===undefined || r.nakshatra!==nakshatra || !r.phala.unfavorable.includes(sign)))throw Error('Published eclipse zodiac fixture mismatch '+date);
 if(matches.some(r=>r.rashi!==(['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुम्भ','मीन'].indexOf(sign))))throw Error('Published eclipse sign mismatch '+date);
}
if(!zodiacRows.some(r=>r.type==='Surya Grahan'))throw Error('No visible solar eclipse zodiac coverage');
console.log('2026–2031 real visible eclipse zodiac checks:',zodiacRows.length,JSON.stringify(zodiacRows));
