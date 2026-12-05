import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(process.env.PANCHANG_EXTRA_FIXTURE || new URL("../extra-panchang.js",import.meta.url),"utf8");
const begin=source.indexOf("function horaLiveKey(");
const end=source.indexOf("function formatHoraCalendarDate(");
assert.ok(begin>=0&&end>begin);
const code=source.slice(begin,end);

function fakeCard(children) {
  const card={dataset:{},childNodes:[],querySelector(){return this.childNodes.find(node=>node.isPanel)??null;},
    querySelectorAll(){return [];},replaceChildren(...nodes){
      this.childNodes=nodes;
      for(const node of nodes) node.replaceWith=next=>this.childNodes.splice(this.childNodes.indexOf(node),1,next);
    }};
  card.replaceChildren(...children);
  return card;
}
const createHoraCard=details=>fakeCard([{isPanel:details.available,title:details.available?"chart":"unavailable"}]);
const available={available:true,current:{start:new Date("2031-01-01T00:00Z")}};
const unavailable={available:false,current:null};
for(const [from,to] of [[unavailable,available],[available,unavailable]]) {
  test("live Hora handles availability change "+from.available+" → "+to.available+" without replacing its card",()=>{
    const card=createHoraCard(from);
    card.dataset.ohdHoraActive=from.available?"1":"0";
    const refresh=new Function("document","createHoraCard",code+"\nreturn refreshHoraCardInPlace;")({getElementById:()=>card},createHoraCard);
    refresh(to,"2031-01-01");
    assert.equal(Boolean(card.querySelector("[data-ohd-current-hora]")),to.available);
    assert.equal(card.childNodes[0].title,to.available?"chart":"unavailable");
    assert.equal(card.dataset.ohdHoraActive,to.available?"1":"0");
  });
}
