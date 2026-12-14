import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {generalToolPath,ensureRelatedMuhurtaFooter} from "../related-muhurta-footer.mjs";
const origin="https://ourhindudharm.blogspot.com",shubh="/p/shubh-muhurat.html",krishi="/p/krishi-panchang.html";
test("canonical links and mobile variants deduplicate; deep links remain distinct",()=>{
 assert.equal(generalToolPath(origin+shubh+"?m=1"),shubh);
 assert.equal(generalToolPath(krishi,origin+"/p/panchang-today.html"),krishi);
 assert.equal(generalToolPath(origin+shubh+"?special=mahapat"),null);
 assert.equal(generalToolPath(origin+shubh+"#special-punya-kaal"),null);
 assert.equal(generalToolPath("https://ourhindudharm.github.io/Panchang/shubh-muhurat.html"),null);
 assert.equal(generalToolPath("javascript:alert(1)"),null);
});
function fixture(existing=[]){
 const all=[];
 const doc={baseURI:origin+"/p/panchang-today.html",location:{href:origin+"/p/panchang-today.html"},createElement:tag=>make(tag),querySelectorAll:()=>all.filter(a=>a.tag==="a")};
 function make(tag){
  const n={tag,ownerDocument:doc,style:{},children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return k==="href"?this.href:this.attrs[k]},appendChild(c){this.children.push(c);return c},append(...items){items.forEach(c=>this.appendChild(c))},querySelector(sel){const match=x=>sel===".footer, footer"?x.tag==="footer":sel==="[data-ohd-muhurta-footer]"?"data-ohd-muhurta-footer" in x.attrs:sel===".ohd-muhurta-footer-grid"?x.className==="ohd-muhurta-footer-grid":false;for(const child of this.children){if(match(child))return child;const nested=child.querySelector(sel);if(nested)return nested}return null}};
  all.push(n);return n;
 }
 const root=make("main"),footer=root.appendChild(make("footer"));
 for(const href of existing){const a=make("a");a.href=href;root.appendChild(a)}
 return {root,footer,links:()=>all.filter(n=>n.tag==="a").map(n=>n.href)};
}
test("both pages get one link each; repeated initialization is safe",()=>{
 const {root,footer,links}=fixture();
 ensureRelatedMuhurtaFooter(root);ensureRelatedMuhurtaFooter(root);
 assert.deepEqual(links(),[origin+shubh,origin+krishi]);
 assert.equal(footer.children.length,1);
});
test("existing page-wide link is preserved and missing destination alone added",()=>{
 const {root,links}=fixture([origin+shubh+"?m=1"]);
 ensureRelatedMuhurtaFooter(root);ensureRelatedMuhurtaFooter(root);
 assert.deepEqual(links(),[origin+shubh+"?m=1",origin+krishi]);
});
test("deep link does not hide the general navigation entry",()=>{
 const {root,links}=fixture([origin+shubh+"?special=mahapat"]);
 ensureRelatedMuhurtaFooter(root);
 assert.deepEqual(links(),[origin+shubh+"?special=mahapat",origin+shubh,origin+krishi]);
});
test("daily and monthly production entrypoints install shared navigation",async()=>{
 for(const file of ["app.js","monthly-vrat-parv-widget.js"]){
  const s=await readFile(new URL("../"+file,import.meta.url),"utf8");
  assert.match(s,/import \{ensureRelatedMuhurtaFooter\} from "\.\/related-muhurta-footer\.mjs"/);
  assert.equal((s.match(/ensureRelatedMuhurtaFooter\(/g)||[]).length,1);
 }
});
