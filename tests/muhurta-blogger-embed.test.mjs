import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
for(const [file,type] of [["shubh-muhurat","ohd-muhurta-height"],["krishi-panchang","ohd-krishi-height"]]){
 test(file+" Blogger resize validates origin/source/type and bounds",async()=>{
  const html=await readFile(new URL("../docs/"+file+"-blogger-snippet.html",import.meta.url),"utf8");
  const opening="<script>",closing="</"+"script>";
  const start=html.indexOf(opening),end=html.lastIndexOf(closing);
  assert.ok(start>=0&&end>start);
  const script=html.slice(start+opening.length,end);
  const frame={src:"https://ourhindudharm.github.io/Panchang/"+file+".html",contentWindow:{},style:{height:"1250px"}};
  let handler;
  vm.runInNewContext(script,{document:{getElementById:()=>frame},window:{addEventListener:(event,fn)=>{assert.equal(event,"message");handler=fn}},location:{search:"?year=2027&month=03&specialFocus=2027-03-01&specialType=vyatipata-mahapat",hash:"#special-punya-kaal"},URL,URLSearchParams});
  assert.ok(handler);
  const message={origin:"https://ourhindudharm.github.io",source:frame.contentWindow,data:{type,height:1501.2}};
  handler(message);assert.equal(frame.style.height,"1502px");
  for(const e of [{...message,origin:"https://example.com"},{...message,source:{}},{...message,data:{type:"wrong",height:1200}},{...message,data:{type,height:NaN}},{...message,data:{type,height:0}}]){handler(e);assert.equal(frame.style.height,"1502px")}
  handler({...message,data:{type,height:99999}});assert.equal(frame.style.height,"20000px");
  handler({...message,data:{type,height:600}});assert.equal(frame.style.height,"600px");
  assert.ok(html.includes("allow-popups-to-escape-sandbox"));
  if(file==="shubh-muhurat"){const u=new URL(frame.src);assert.equal(u.searchParams.get("specialType"),"vyatipata-mahapat");assert.equal(u.searchParams.get("year"),"2027");assert.equal(u.hash,"#special-punya-kaal")}
 });
}

test("Public muhurta navigation stays on OurHinduDharm Blogger",async()=>{
 for(const file of ["shubh-muhurat","krishi-panchang"]){
  for(const relative of ["../docs/"+file+"-blogger-snippet.html","../"+file+".html"]){
   const html=await readFile(new URL(relative,import.meta.url),"utf8");
   const links=[...html.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)];
   assert.ok(links.length>0,relative+" retains useful Blogger navigation");
   for(const match of links){
    const href=match[1]??match[2]??match[3];
    if(href.startsWith("#"))continue;
    const url=new URL(href,"https://ourhindudharm.blogspot.com/");
    assert.equal(url.origin,"https://ourhindudharm.blogspot.com",relative+" must not direct readers to another host");
   }
  }
 }
});
