import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {dailySunriseChart,dailyChartHouses,dailyChartKnowledge,signDms} from "../daily-kundli-core.mjs";
import {createSky} from "../muhurta-engine/astronomy.mjs";
import {options} from "./muhurta-engine-helpers.mjs";
test("selected local sunrise chart agrees with existing shared muhurta epoch",()=>{
 const {astronomy,panchang}=options;
 for(const [date,latitude,longitude,elevation] of [["2026-12-15",29.5828,80.2182,1650],["2027-04-04",29.5,79.1333,345],["2040-12-31",19.076,72.8777,14]]){
  const observer={latitude,longitude,elevation};
  const p=panchang.getPanchangam(new Date(date+"T12:00:00+05:30"),new panchang.Observer(latitude,longitude,elevation),{timezoneOffset:330,calendarType:"purnimanta"});
  assert.ok(p.sunrise,date);
  const chart=dailySunriseChart({astronomy,panchang,sunrise:p.sunrise,latitude,longitude});
  const shared=createSky({...options,observer}).snapshot(+new Date(p.sunrise),{detail:true,speed:true});
  assert.equal(chart.utc,new Date(p.sunrise).toISOString());
  assert.equal(chart.nodeModel,"Mean");
  assert.equal(chart.graha.length,9);
  assert.equal(chart.lagna.rashi,shared.lagna.rashi);
  assert.ok(Math.abs(chart.lagna.longitude-shared.lagna.longitude)<1e-9);
  for(const g of chart.graha){
   const reference=shared.positions.find(x=>x.id===g.id);
   assert.ok(reference,g.id);
   assert.equal(g.longitude,reference.longitude,g.id);
   assert.equal(g.house,reference.house,g.id);
   assert.equal(g.nakshatra,reference.nakshatra,g.id);
   assert.equal(g.pada,reference.pada,g.id);
  }
  assert.equal(dailyChartHouses(chart).flatMap(h=>h.graha).length,9);
  assert.equal(dailyChartHouses(chart)[0].rashi,chart.lagna.rashi);
  const knowledge=dailyChartKnowledge(chart);
  assert.equal(knowledge.lagnaNavamsha,chart.lagna.navamshaRashi);
  assert.equal(knowledge.grahas.length,9);
  for(const g of knowledge.grahas){
   const original=chart.graha.find(x=>x.id===g.id);
   assert.equal(g.navamsha,original.navamshaRashi);
   assert.equal(g.vargottama,original.rashi===original.navamshaRashi);
   assert.equal(g.aspects?.length??0,["MeanRahu","MeanKetu"].includes(g.id)?0:["Mars","Jupiter","Saturn"].includes(g.id)?3:1);
  }
  assert.deepEqual(knowledge.groups.map(g=>g.names.length),dailyChartHouses(chart).filter(h=>h.graha.length>1).map(h=>h.graha.length));
 }
});
test("missing sunrise fails closed and in-sign DMS cannot cross the rashi boundary",()=>{
 assert.throws(()=>dailySunriseChart({...options,sunrise:null,latitude:29,longitude:80}));
 assert.equal(signDms(29.9999999,1),"29° 59′ 59″");
 assert.equal(signDms(30,2),"0° 00′ 00″");
 assert.throws(()=>signDms(30,1));
});
const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const start=source.indexOf("function appendDailyKundliCard(sunrise)"),end=source.indexOf("const sankalpCopyFeedback",start);
test("daily card is outside the daily grid and imports no chart on render",()=>{
 assert.ok(start>=0&&end>start);
 assert.match(source,/normalizeDailyCardOrder\(result\.querySelector\("\.grid"\)\);[\s\S]*?appendDailyKundliCard\(p\.sunrise\)/);
 assert.equal((source.match(/import\("\.\/daily-kundli-card\.mjs"\)/g)||[]).length,1);
 assert.doesNotMatch(source,/^import[^\n]*daily-kundli/m);
 assert.match(source.slice(start,end),/result\.append\(card\)/);
});
function fixture(loader){
 const nodes=[];
 const createElement=tag=>{const n={tag,style:{},attrs:{},children:[],hidden:false,isConnected:true,disabled:false,events:{},append(...x){this.children.push(...x)},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.events[k]=v}};nodes.push(n);return n};
 const dateInput={value:"2026-12-15"},selectedLocation={lat:29.5828,lon:80.2182,name:"पिथौरागढ़",timeZone:"Asia/Kolkata"},result=createElement("div");
 const script=source.slice(start,end).replace('import("./daily-kundli-card.mjs")',"importMock()");
 const ctx={document:{createElement},result,dateInput,selectedLocation,PanchangLibrary:{},importMock:loader,renderShastriyaDisclosure:()=>'<button>पंचांग ज्ञान</button>'};
 vm.runInNewContext(script+"\nappendDailyKundliCard(new Date('2026-12-15T00:45:00Z'));",ctx);
 return {card:result.children[0],button:nodes.find(n=>n.tag==="button"),panel:nodes.find(n=>n.id==="dailyKundliResult"),link:nodes.find(n=>n.tag==="a"),dateInput,selectedLocation};
}
test("button loads only once, toggles, and retains its original date and city",async()=>{
 let imports=0,calculations=0;
 const f=fixture(async()=>{imports++;return {loadDailySunriseChart:async(panel,context)=>{calculations++;assert.equal(context.date,"2026-12-15");assert.equal(context.latitude,29.5828);panel.textContent="chart";return true}}});
 assert.equal(imports,0);assert.equal(f.panel.hidden,true);
 assert.equal(f.link.href,"https://ourhindudharm.blogspot.com/p/janam-kundli.html");
 f.dateInput.value="2027-01-01";f.selectedLocation.lat=19;
 await f.button.events.click();assert.equal(imports,1);assert.equal(calculations,1);assert.equal(f.panel.hidden,false);
 await f.button.events.click();assert.equal(f.panel.hidden,true);
 await f.button.events.click();assert.equal(imports,1);assert.equal(calculations,1);
});
test("replaced date/location card ignores pending import; failure can be retried",async()=>{
 let resolve,calculations=0;
 const f=fixture(()=>new Promise(r=>resolve=r));
 const pending=f.button.events.click();f.card.isConnected=false;
 resolve({loadDailySunriseChart:async()=>{calculations++;return true}});await pending;assert.equal(calculations,0);
 let attempts=0;
 const retry=fixture(async()=>{if(++attempts===1)throw Error("network");return {loadDailySunriseChart:async()=>true}});
 await retry.button.events.click();assert.match(retry.panel.textContent,/पुनः प्रयास/);
 await retry.button.events.click();await retry.button.events.click();assert.equal(attempts,2);
});

test("knowledge button opens its own optional content without expanding the main chart",async()=>{
 let calls=0;
 const f=fixture(async()=>({showDailyKundliKnowledge:async(output,context)=>{calls++;assert.equal(context.date,"2026-12-15");output.textContent="knowledge";}}));
 const output={isConnected:true};
 await f.card.showKundliKnowledge(output);
 assert.equal(calls,1);
 assert.equal(output.textContent,"knowledge");
 assert.equal(f.panel.hidden,true);
 assert.match(source,/if\(kind==="daily-kundli"\)/);
 assert.match(source,/renderShastriyaDisclosure\("daily-kundli"/);
});
