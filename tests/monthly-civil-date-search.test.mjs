import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const widget = readFileSync(process.env.PANCHANG_WIDGET_FIXTURE || new URL("../monthly-vrat-parv-widget.js", import.meta.url), "utf8");

test("civil-date search accepts ISO and Indian date forms without matching quoted dates on other cards", () => {
  const start = widget.indexOf("  function normalizeSearch(");
  const end = widget.indexOf("\n  }", start) + 4;
  const applyStart = widget.indexOf("  function applyFilters(");
  const applyEnd = widget.indexOf("\n  }", applyStart) + 4;
  assert.ok(start >= 0 && end > start && applyStart >= 0 && applyEnd > applyStart);
  const cards = [{dataset:{date:"2030-12-25",search:"पर्व",dateSearch:"2030 12 25 25 दिसंबर 2030"}},
    {dataset:{date:"2030-12-26",search:"पहले 2030 12 25 तथा 25/12/2030 को पर्व",dateSearch:"2030 12 26 26 दिसंबर 2030"}}];
  let empty;
  const eventsEl = {querySelectorAll:()=>cards,querySelector:selector=>selector===".filter-empty"?empty:null,appendChild:node=>{empty=node;}};
  const searchInput = {value:""}, countEl = {}, document = {createElement:()=>({})};
  const apply = new Function("eventsEl","searchInput","countEl","document","months",
    widget.slice(start,end)+"\n"+widget.slice(applyStart,applyEnd)+"\nreturn applyFilters;")(
    eventsEl,searchInput,countEl,document,[...Array(11).fill(""),"दिसंबर"]);
  for(const value of ["२०३० - १२ - २५","2030-12-25","2030/12/25","25/12/2030","२५ / १२ / २०३०","25-12-2030","25.12.2030","२५ दिसंबर, २०३०","२५ दिसम्बर २०३०"]){
    searchInput.value = value;
    apply();
    assert.deepEqual(cards.map(card=>card.hidden),[false,true],value);
    assert.equal(countEl.textContent,"1 / 2 पर्व");
  }
  for (const value of ["31/11/2030","12/25/2030","25/12/2029","25 दिसंबर 0000"]) {
    searchInput.value = value;
    apply();
    assert.deepEqual(cards.map(card=>card.hidden),[true,true],value);
  }
  for(const value of ["१२","2","०३","26"]){
    searchInput.value = value;
    apply();
    assert.deepEqual(cards.map(card=>card.hidden),[true,value!=="26"],value);
  }
  searchInput.value = " - । ";
  apply();
  assert.deepEqual(cards.map(card=>card.hidden),[false,false]);
  assert.equal(countEl.textContent,"2 पर्व");
});

test("search indexes the visible Navratri title and the original catalogue name",()=>{
  const normalize=widget.indexOf("  function normalizeSearch(");
  const display=widget.indexOf("  function navratriDisplayTitle(");
  const start=widget.indexOf("      card.dataset.dateSearch=");
  const end=widget.indexOf("      content.appendChild(title);",start);
  assert.ok(normalize>=0&&display>=0&&start>=0&&end>start);
  const renderTitle=new Function("item","document",
    widget.slice(normalize,widget.indexOf("\n  }",normalize)+4)+
    widget.slice(display,widget.indexOf("  function render(",display))+
    "const card={dataset:{}},dateSearch='';"+widget.slice(start,end)+
    "return {shown:normalizeSearch(title.textContent),index:card.dataset.search};");
  for(const name of ["महाष्टमी","महानवमी"]){
    const item={title:"चैत्र नवरात्र "+name};
    const {shown,index}=renderTitle(item,{createElement:()=>({})});
    assert.ok(index.includes(shown),shown);
    assert.ok(index.includes(item.title));
  }
});
