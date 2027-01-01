import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source=readFileSync(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
function widgetFunction(name){
  const start=source.indexOf("  function "+name+"(");
  const end=source.indexOf("\n  }",start);
  assert.ok(start>=0 && end>start);
  return source.slice(start,end+4);
}
const normalize=new Function(widgetFunction("normalizeSearch")+";return normalizeSearch;")();
function filter(value,cards,countEl={}){
  const events={querySelectorAll:()=>cards,querySelector:()=>null,appendChild(){}};
  new Function("eventsEl","searchInput","countEl","document","months","normalizeSearch",
    widgetFunction("applyFilters")+";applyFilters();")(events,{value},countEl,{createElement:()=>({})},[],normalize);
}

test("day/month searches ignore the same date quoted in another card",()=>{
  for(const value of ["२५/१२","25.12","25-12"]){
    const cards=["25","26"].map(day=>({dataset:{date:"2030-12-"+day,search:"25/12",dateSearch:"2030 12 "+day}}));
    filter(value,cards);
    assert.deepEqual(cards.map(c=>c.hidden),[false,true],value);
  }
});

test("keyboard join controls inside Hindi conjuncts do not split the search word",()=>{
  for(const join of ["\u200c","\u200d"])assert.equal(normalize("व्"+join+"रत"),normalize("व्रत"));
});

test("typing during loading or a failed load preserves the current status",()=>{
  const count={textContent:"लोड हो रहा है…"};
  filter("होली",[],count);
  assert.equal(count.textContent,"लोड हो रहा है…");
});

test("a link to a visible Navratri title focuses the right card on a shared date",()=>{
  const date="2030-03-01";
  const cards=["अन्य पर्व","चैत्र नवरात्र महाष्टमी"].map((title,index)=>({
    dataset:{date,eventTitle:title},style:{},isConnected:true,
    querySelector:()=>({textContent:index?"चैत्र नवरात्र अष्टमी":title}),
    getBoundingClientRect:()=>({top:200+index*100})
  }));
  let top;
  const win={requestAnimationFrame:fn=>fn(),pageYOffset:0,scrollTo:opts=>{top=opts.top;},setTimeout(){}};
  new Function("window","eventsEl","focusDate","focusTitle","normalizeSearch",
    "let focusPending=true,focusUserScrollActive=false;"+widgetFunction("focusFestivalCard")+";focusFestivalCard();")(
    win,{querySelectorAll:()=>cards},date,"चैत्र नवरात्र अष्टमी",normalize);
  assert.equal(top,200);
});

test("month selection still loads cards when the browser rejects history updates",()=>{
  let loads=0;
  const win={location:{href:"https://example.org/?month=03"},history:{replaceState(){throw new Error("blocked");}}};
  new Function("window","yearSelect","monthSelect","loadMonth",
    "let focusPending=true;"+widgetFunction("loadSelectedMonth")+";loadSelectedMonth();")(
    win,{value:"2030"},{value:"04"},()=>loads++);
  assert.equal(loads,1);
});
