import {dailySunriseChart,dailyChartHouses,dailyChartKnowledge,signDms,RASHI,NAKSHATRA} from "./daily-kundli-core.mjs";
const shortNames={"Sun":"सू","Moon":"चं","Mars":"मं","Mercury":"बु","Jupiter":"गु","Venus":"शु","Saturn":"श","MeanRahu":"रा","MeanKetu":"के"};
const SVG="http://www.w3.org/2000/svg";
const centers=[[160,80],[80,27],[27,80],[80,160],[27,240],[80,293],[160,240],[240,293],[293,240],[240,160],[293,80],[240,27]];
function element(doc,tag,text){const n=doc.createElement(tag);if(text!=null)n.textContent=text;return n}
function svgNode(doc,tag,attrs,text){const n=doc.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n}
function northChart(doc,chart){
 const svg=svgNode(doc,"svg",{viewBox:"0 0 320 320",role:"img","aria-label":"उत्तर भारतीय राशि कुण्डली; नीचे ग्रहों का विस्तृत विवरण",style:"display:block;width:100%;max-width:360px;height:auto;margin:8px auto;background:#fffaf1;border-radius:6px"});
 svg.append(svgNode(doc,"rect",{x:1,y:1,width:318,height:318,fill:"none",stroke:"#ad6c32","stroke-width":2}),svgNode(doc,"path",{d:"M1 1L319 319 M319 1L1 319 M160 1L319 160L160 319L1 160Z",fill:"none",stroke:"#ad6c32","stroke-width":1.2}));
 for(const h of dailyChartHouses(chart)){
  const [x,y]=centers[h.house-1],names=h.graha.map(g=>shortNames[g.id]||g.name);
  const lines=[];for(let i=0;i<names.length;i+=3)lines.push(names.slice(i,i+3).join(" "));
  const isCorner=[2,3,5,6,8,9,11,12].includes(h.house);
  const size=isCorner?10:12;
  const total=lines.length+1,top=y-(total-1)*size/2;
  svg.append(svgNode(doc,"text",{x,y:top,"text-anchor":"middle","dominant-baseline":"middle","font-size":size-1,fill:"#965321","font-weight":"600"},String(h.rashi)+(h.house===1?" लग्न":"")));
  lines.forEach((line,i)=>svg.append(svgNode(doc,"text",{x,y:top+(i+1)*size,"text-anchor":"middle","dominant-baseline":"middle","font-size":size,fill:"#392514","font-weight":"600"},line)));
 }
 return svg;
}
export function renderDailySunriseChart(panel,chart,{name,date,timeZone}){
 const doc=panel.ownerDocument,fragment=doc.createDocumentFragment();
 const heading=element(doc,"p",name+" · "+date);heading.style.cssText="font-weight:600;margin:8px 0 3px;text-align:center";fragment.append(heading);
 const time=new Intl.DateTimeFormat("hi-IN",{timeZone,hour:"2-digit",minute:"2-digit",hour12:true}).format(new Date(chart.utc));
 const anchor=element(doc,"p","स्थानीय सूर्योदय: "+time+" · "+RASHI[chart.lagna.rashi-1]+" लग्न");anchor.style.cssText="font-size:13px;margin:3px 0;text-align:center";fragment.append(anchor,northChart(doc,chart));
 const table=element(doc,"table");table.style.cssText="width:100%;border-collapse:collapse;font-size:13px;line-height:1.5;table-layout:auto";
 const caption=element(doc,"caption","निरयण ग्रह-स्फुट");caption.style.cssText="font-size:15px;font-weight:700;text-align:left;padding:8px 0";table.append(caption);
 const head=element(doc,"thead"),hr=element(doc,"tr");for(const label of ["ग्रह","राशि","अंश–कला–विकला","नक्षत्र · चरण"]){const th=element(doc,"th",label);th.scope="col";th.style.cssText="padding:5px 3px;background:#fff3dd;text-align:left;color:#78401b";hr.append(th)}head.append(hr);table.append(head);
 const body=element(doc,"tbody");
 for(const g of [{name:"लग्न",...chart.lagna},...chart.graha]){
  const tr=element(doc,"tr");
  for(const [i,value] of [g.name+(g.retrograde&&g.id!=="MeanRahu"&&g.id!=="MeanKetu"?" (वक्री)":""),RASHI[g.rashi-1],signDms(g.longitude,g.rashi),NAKSHATRA[g.nakshatra-1]+" · "+g.pada].entries()){
   const td=element(doc,i===0?"th":"td",value);if(i===0)td.scope="row";td.style.cssText="padding:5px 3px;text-align:left;border-bottom:1px solid #ecd9bf;overflow-wrap:anywhere;"+(i===2?"font-variant-numeric:tabular-nums;":"");tr.append(td)
  }body.append(tr)
 }table.append(body);fragment.append(table);
 const note=element(doc,"p","लाहिड़ी अयनांश · मध्यम राहु-केतु · राशि-आधारित भाव। यह चयनित दिन के सूर्योदय की कुण्डली है।");note.style.cssText="font-size:12px;color:#735b44;margin:8px 0";fragment.append(note);
 panel.replaceChildren(fragment);
}
const chartCache=new WeakMap();
function getChart(context,panchang){
 if(chartCache.has(context))return chartCache.get(context);
 const work=(async()=>{
  const astronomy=await import("https://esm.sh/astronomy-engine@2.1.19");
  const getAyanamsa=typeof panchang.getAyanamsa==="function"?panchang.getAyanamsa:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/ephemeris/ayanamsa.js")).getAyanamsa;
  const getRahuPosition=typeof panchang.getRahuPosition==="function"?panchang.getRahuPosition:(await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0/dist/core/planetary.js")).getRahuPosition;
  return dailySunriseChart({astronomy,panchang:{getAyanamsa,getRahuPosition},...context});
 })();
 chartCache.set(context,work);
 work.catch(()=>{if(chartCache.get(context)===work)chartCache.delete(context)});
 return work;
}
export async function loadDailySunriseChart(panel,context,panchang){
 if(!panel.isConnected)return false;
 const chart=await getChart(context,panchang);
 if(!panel.isConnected)return false;
 renderDailySunriseChart(panel,chart,context);return true;
}
export async function showDailyKundliKnowledge(panel,context,panchang){
 const doc=panel.ownerDocument,body=doc.createDocumentFragment();
 const intro=element(doc,"p","दैनिक कुण्डली स्थानीय सूर्योदय के समय लग्न और ग्रहों की निरयण स्थिति दर्शाती है। इससे ग्रहों के गोचर तथा विशेष ग्रहस्थितियों का अध्ययन किया जाता है।");
 intro.style.cssText="margin:4px 0 10px;line-height:1.6";
 body.append(intro);
 panel.replaceChildren(body);
 const status=element(doc,"p","ग्रहस्थिति की गणना हो रही है…");panel.append(status);
 try{
  const chart=await getChart(context,panchang);
  if(!panel.isConnected)return;
  const data=dailyChartKnowledge(chart);
  status.remove();
  const result=doc.createDocumentFragment();
  const title=element(doc,"h4","इस दिन की विशेष ग्रहस्थितियाँ");title.style.cssText="color:#78401b;margin:10px 0 4px;font-size:16px";result.append(title);
  const row=(label,value)=>{
   if(!value)return;
   const line=element(doc,"p");line.style.cssText="margin:5px 0;line-height:1.55;font-size:14px";
   line.append(element(doc,"strong",label+" — "),doc.createTextNode(value));result.append(line);
  };
  const names=predicate=>data.grahas.filter(predicate).map(g=>g.name).join(", ");
  row("लग्न का नवांश",RASHI[data.lagnaNavamsha-1]+(data.lagnaVargottama?" (वर्गोत्तम)":""));
  row("उच्च राशि में",names(g=>g.dignity?.exaltedSign));
  row("नीच राशि में",names(g=>g.dignity?.debilitatedSign));
  row("स्वराशि में",names(g=>g.dignity?.ownSign));
  row("मूलत्रिकोण में",names(g=>g.dignity?.moolatrikona?.present));
  row("वर्गोत्तम ग्रह",names(g=>g.vargottama));
  row("एक राशि में स्थित ग्रह",data.groups.map(g=>RASHI[g.rashi-1]+": "+g.names.join(", ")).join("। "));
  const note=element(doc,"p","लग्न दिन में बदलता रहता है। व्यक्तिगत गोचरफल के लिए जन्म कुण्डली भी देखें।");
  note.style.cssText="font-size:13px;margin:10px 0 5px;color:#735b44";result.append(note);
  const source=element(doc,"p","आधार: बृहज्जातक एवं बृहत्पाराशर होराशास्त्र (ग्रहस्वरूपाध्याय)।");
  source.style.cssText="font-size:12px;color:#735b44;margin:4px 0";result.append(source);
  panel.append(result);
 }catch{if(panel.isConnected)status.textContent="इस दिन का अतिरिक्त ग्रह-विवरण उपलब्ध नहीं है।";}
}
