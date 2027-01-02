import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pages,generalToolPath,ensureRelatedMuhurtaFooter} from "../related-muhurta-footer.mjs";
const origin="https://ourhindudharm.blogspot.com",shubh="/p/shubh-muhurat.html",krishi="/p/krishi-panchang.html";
test("canonical links and mobile variants deduplicate; deep links remain distinct",()=>{
 assert.equal(generalToolPath(origin+shubh+"?m=1"),shubh);
 assert.equal(generalToolPath(origin+shubh+"?m=1#ohd-content"),shubh);
 assert.equal(generalToolPath(krishi,origin+"/p/panchang-today.html"),krishi);
 assert.equal(generalToolPath(origin+shubh+"?special=mahapat"),null);
 assert.equal(generalToolPath(origin+shubh+"#special-punya-kaal"),null);
 assert.equal(generalToolPath(origin+shubh+"#other-section"),null);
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
const destinations=pages.map(p=>origin+p.path+"#ohd-content");
const daily=origin+"/p/panchang-today.html#ohd-content";
test("five other pages get one link each; repeated initialization is safe",()=>{
 const {root,footer,links}=fixture();
 ensureRelatedMuhurtaFooter(root);ensureRelatedMuhurtaFooter(root);
 assert.deepEqual(links(),destinations.filter(url=>url!==daily));
 assert.equal(footer.children.length,1);
});
test("existing page-wide link is preserved and missing destinations alone added",()=>{
 const {root,links}=fixture([origin+shubh+"?m=1"]);
 ensureRelatedMuhurtaFooter(root);ensureRelatedMuhurtaFooter(root);
 assert.deepEqual(links(),[origin+shubh+"?m=1",...destinations.filter(url=>url!==daily&&url!==origin+shubh+"#ohd-content")]);
});
test("deep link does not hide the general navigation entry",()=>{
 const {root,links}=fixture([origin+shubh+"?special=mahapat"]);
 ensureRelatedMuhurtaFooter(root);
 assert.deepEqual(links(),[origin+shubh+"?special=mahapat",...destinations.filter(url=>url!==daily)]);
});
test("explicit page identity excludes itself even from a preview or deep link",()=>{
 for(const page of pages){
  const {root,links}=fixture();
  ensureRelatedMuhurtaFooter(root,{currentPath:page.path});
  assert.deepEqual(links(),destinations.filter(url=>url!==origin+page.path+"#ohd-content"));
 }
});
test("daily and monthly production entrypoints install shared navigation",async()=>{
 for(const file of ["app.js","monthly-vrat-parv-widget.js","annual-tara-city-page.mjs"]){
  const s=await readFile(new URL("../"+file,import.meta.url),"utf8");
  assert.match(s,/import \{ensureRelatedMuhurtaFooter\} from "\.\/related-muhurta-footer\.mjs"/);
  assert.equal((s.match(/ensureRelatedMuhurtaFooter\(/g)||[]).length,1);
 }
});
test("Blogger muhurta snippets own five unique external-to-self navigation links",async()=>{
 for(const name of ["shubh-muhurat","krishi-panchang"]){
  const html=await readFile(new URL("../docs/"+name+"-blogger-snippet.html",import.meta.url),"utf8");
  const links=[...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(links,destinations.filter(url=>url!==origin+"/p/"+name+".html#ohd-content"));
  assert.equal(links.length,5);
  assert.equal(new Set(links).size,5);
  assert.match(html,/\.html\?outerNav=1"/);
  const script=await readFile(new URL("../"+name+"-page.mjs",import.meta.url),"utf8");
  assert.match(script,/get\("outerNav"\)==="1"/);
 }
});
