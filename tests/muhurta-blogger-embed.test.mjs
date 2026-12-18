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
  let handler;const listeners={},scrolls=[];
  frame.getBoundingClientRect=()=>({top:300});
  vm.runInNewContext(script,{document:{getElementById:()=>frame},window:{scrollY:20,scrollTo:v=>scrolls.push(v.top),addEventListener:(event,fn)=>{listeners[event]=fn;if(event==="message")handler=fn}},location:{search:"?year=2027&month=03&specialFocus=2027-03-01&specialType=vyatipata-mahapat",hash:"#special-punya-kaal"},URL,URLSearchParams});
  assert.ok(handler);
  const message={origin:"https://ourhindudharm.github.io",source:frame.contentWindow,data:{type,height:1501.2}};
  handler(message);assert.equal(frame.style.height,"1502px");
  for(const e of [{...message,origin:"https://example.com"},{...message,source:{}},{...message,data:{type:"wrong",height:1200}},{...message,data:{type,height:NaN}},{...message,data:{type,height:0}}]){handler(e);assert.equal(frame.style.height,"1502px")}
  handler({...message,data:{type,height:99999}});assert.equal(frame.style.height,"20000px");
  handler({...message,data:{type,height:600}});assert.equal(frame.style.height,"600px");
  assert.ok(html.includes("allow-popups-to-escape-sandbox"));
  if(file==="shubh-muhurat"){const u=new URL(frame.src);assert.equal(u.searchParams.get("specialType"),"vyatipata-mahapat");assert.equal(u.searchParams.get("year"),"2027");assert.equal(u.hash,"#special-punya-kaal");
   const focus={...message,data:{type:"ohd-muhurta-focus",top:500,date:"2027-03-01",eventType:"vyatipata-mahapat"}};
   handler({...focus,origin:"https://example.com"});handler({...focus,source:{}});handler({...focus,data:{...focus.data,date:"2027-03-02"}});assert.deepEqual(scrolls,[]);
   handler(focus);assert.deepEqual(scrolls,[720]);listeners.wheel();handler(focus);assert.deepEqual(scrolls,[720]);
  }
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

test("Blogger embeds display OurHinduDharm branding and descriptive titles",async()=>{
 const shubh=await readFile(new URL("../docs/shubh-muhurat-blogger-snippet.html",import.meta.url),"utf8");
 const krishi=await readFile(new URL("../docs/krishi-panchang-blogger-snippet.html",import.meta.url),"utf8");
 const preview=await readFile(new URL("../shubh-muhurat.html",import.meta.url),"utf8");
 assert.ok(shubh.includes('OurHinduDharm · स्थानानुसार शुभ मुहूर्त'));
 assert.ok(shubh.includes('title="शुभ मुहूर्त एवं विशेष पुण्यकाल — OurHinduDharm"'));
 assert.ok(krishi.includes('OurHinduDharm · भारतीय कृषि परम्परा'));
 assert.ok(krishi.includes('title="OurHinduDharm — भारतीय कृषि पंचांग"'));
 assert.ok(preview.includes('<title>शुभ मुहूर्त – पूजा, साधना एवं विशेष पुण्यकाल | OurHinduDharm</title>'));
});

test("Shubh Muhurat guidance describes available features without obsolete limitation prose",async()=>{
 const html=await readFile(new URL("../docs/shubh-muhurat-blogger-snippet.html",import.meta.url),"utf8");
 const reading=html.slice(html.indexOf('<section class="ohd-reading"'));
 for(const phrase of ["पंचक-रहित मुहूर्त","अग्निवास और ग्रहमुख","वस्तु क्रय","साधना हेतु विशेष पुण्यकाल","महामहावारुणी","गणना का शास्त्रीय आधार","निकटतम अनुकूल समय"])assert.ok(reading.includes(phrase),phrase);
 assert.doesNotMatch(reading,/गणना का आधार और सीमाएँ|अभी उपलब्ध नहीं है|सम्पूर्ण विधान का विकल्प नहीं|केवल एक अनुकूल योग/);
});
