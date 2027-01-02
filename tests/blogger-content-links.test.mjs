import test from "node:test";
import assert from "node:assert/strict";
import {bloggerContentAnchorUrl,installBloggerContentAnchors} from "../blogger-content-links.mjs";

const origin="https://ourhindudharm.blogspot.com";

test("Blogger page links gain the main-content fragment without losing query parameters",()=>{
 assert.equal(bloggerContentAnchorUrl(origin+"/p/panchang-today.html?m=1"),origin+"/p/panchang-today.html?m=1#ohd-content");
 assert.equal(bloggerContentAnchorUrl(origin+"/p/masik-vrat-parv.html?year=2027&month=02"),origin+"/p/masik-vrat-parv.html?year=2027&month=02#ohd-content");
 assert.equal(bloggerContentAnchorUrl("http://ourhindudharm.blogspot.com/2014/04/example.html?m=1"),"http://ourhindudharm.blogspot.com/2014/04/example.html?m=1#ohd-content");
 assert.equal(bloggerContentAnchorUrl(origin+"/"),origin+"/");
});

test("meaningful section fragments and non-navigation URLs are preserved",()=>{
 for(const href of [
  origin+"/p/shubh-muhurat.html#special-punya-kaal",
  origin+"/p/janma-nakshatra.html?nakshatra=3#jnProfileCard",
  origin+"/p/krishi-panchang.html#ohd-content",
  "https://ourhindudharm.github.io/Panchang/",
  "https://example.com/p/example.html",
  origin+"/feeds/posts/default",
  origin+"/search/label/व्रत",
  origin+"/panchang-today.html.js",
  "javascript:alert(1)"
 ]) assert.equal(bloggerContentAnchorUrl(href),href,href);
});

test("anchors already in the page and anchors inserted later are handled once",()=>{
 const observers=[];
 class FakeObserver{
  constructor(callback){this.callback=callback;observers.push(this)}
  observe(root,options){this.root=root;this.options=options}
  disconnect(){this.disconnected=true}
 }
 function makeAnchor(href,skip=false){
  const attrs={href};
  if(skip)attrs["data-ohd-no-content-anchor"]="";
  return {
   nodeType:1,
   matches(selector){return selector==="a[href]"&&!!attrs.href},
   hasAttribute(name){return Object.hasOwn(attrs,name)},
   getAttribute(name){return attrs[name]??null},
   setAttribute(name,value){attrs[name]=value},
   attrs
  };
 }
 const links=[makeAnchor(origin+"/p/panchang-today.html?m=1"),makeAnchor(origin+"/p/shubh-muhurat.html#special-punya-kaal"),makeAnchor(origin+"/p/krishi-panchang.html",true)];
 const documentRoot={
  nodeType:9,baseURI:origin+"/p/index.html",documentElement:{},
  defaultView:{MutationObserver:FakeObserver},
  querySelectorAll(selector){return selector==="a[href]"?links:[]}
 };
 const stop=installBloggerContentAnchors(documentRoot);
 assert.equal(links[0].attrs.href,origin+"/p/panchang-today.html?m=1#ohd-content");
 assert.equal(links[1].attrs.href,origin+"/p/shubh-muhurat.html#special-punya-kaal");
 assert.equal(links[2].attrs.href,origin+"/p/krishi-panchang.html");
 const later=makeAnchor(origin+"/p/masik-vrat-parv.html?m=1");
 observers[0].callback([{type:"childList",addedNodes:[later]}]);
 assert.equal(later.attrs.href,origin+"/p/masik-vrat-parv.html?m=1#ohd-content");
 const changed=makeAnchor("https://example.com/");
 changed.attrs.href=origin+"/p/grahan-panchang.html";
 observers[0].callback([{type:"attributes",target:changed,addedNodes:[]}]);
 assert.equal(changed.attrs.href,origin+"/p/grahan-panchang.html#ohd-content");
 assert.equal(installBloggerContentAnchors(documentRoot),stop,"installation is idempotent");
 stop();assert.equal(observers[0].disconnected,true);
});

test("all public page entry points install the shared link policy",async()=>{
 const {readFile}=await import("node:fs/promises");
 for(const file of ["app.js","monthly-vrat-parv-widget.js","festival-widget.js","annual-tara-city-page.mjs","krishi-panchang-page.mjs","shubh-muhurat-page.mjs"]){
  const source=await readFile(new URL("../"+file,import.meta.url),"utf8");
  assert.match(source,/blogger-content-links\.mjs/,file);
 }
 const janma=await readFile(new URL("../janma-nakshatra.html",import.meta.url),"utf8");
 assert.match(janma,/blogger-content-links-init\.mjs/);
 for(const file of ["shubh-muhurat","krishi-panchang"]){
  // Navigation must load independently of the external astronomy engine.
  const standalone=await readFile(new URL("../"+file+".html",import.meta.url),"utf8");
  assert.match(standalone,/blogger-content-links-init\.mjs/);
  const snippet=await readFile(new URL("../docs/"+file+"-blogger-snippet.html",import.meta.url),"utf8");
  assert.match(snippet,/blogger-content-links-init\.mjs/);
 }
});

test("every remaining public HTML entry point loads the guarded link installer",async()=>{
 const {readFile}=await import("node:fs/promises");
 const pages={
  "index.html":"app.js",
  "sankalp.html":"app.js",
  "monthly-vrat-parv.html":"monthly-vrat-parv-widget.js",
  "shubh-muhurat.html":"shubh-muhurat-page.mjs",
  "krishi-panchang.html":"krishi-panchang-page.mjs",
  "planetary-asta-udaya.html":"annual-tara-city-page.mjs",
  "embed-festivals.html":"festival-widget.js"
 };
 for(const [file,entry] of Object.entries(pages)){
  const html=await readFile(new URL("../"+file,import.meta.url),"utf8");
  assert.ok(html.includes(entry),file+" must load its page entry point");
 }
 const eclipse=await readFile(new URL("../eclipse-panchang.js",import.meta.url),"utf8");
 assert.match(eclipse,/blogger-content-links\.mjs/);
});

test("copied share URLs also open the main content",async()=>{
 const {readFile}=await import("node:fs/promises");
 const krishi=await readFile(new URL("../krishi-panchang-page.mjs",import.meta.url),"utf8");
 const janma=await readFile(new URL("../janma-nakshatra.html",import.meta.url),"utf8");
 assert.match(krishi,/https:\/\/ourhindudharm\.blogspot\.com\/p\/krishi-panchang\.html#ohd-content/);
 assert.match(janma,/https:\/\/ourhindudharm\.blogspot\.com\/p\/janma-nakshatra\.html#ohd-content/);
});

test("Blogger theme has a one-line site-wide installer for pages outside the app",async()=>{
 const {readFile}=await import("node:fs/promises");
 const snippet=await readFile(new URL("../docs/blogger-template-content-links.html",import.meta.url),"utf8");
 assert.match(snippet,/cdn\.jsdelivr\.net\/gh\/OurHinduDharm\/Panchang@main\/blogger-content-links-init\.mjs/);
});

test("static first-party Blogger links in published page snippets use the main-content anchor",async()=>{
 const {readFile}=await import("node:fs/promises");
 for(const file of ["janma-nakshatra.html","krishi-panchang.html","sankalp.html","embed-festivals.html","docs/shubh-muhurat-blogger-snippet.html","docs/krishi-panchang-blogger-snippet.html","docs/sankalp-blogger-snippet.html"]){
  const html=await readFile(new URL("../"+file,import.meta.url),"utf8");
  const links=[...html.matchAll(/<a\b[^>]*href="(https:\/\/ourhindudharm\.blogspot\.com[^"]*)"/g)].map(match=>match[1]);
  for(const href of links){
   const url=new URL(href);
   assert.equal(url.hash,url.pathname==="/"?"":"#ohd-content",file+": "+href);
  }
 }
});

test("Grahan Panchang installs the helper only after its host policy passes",async()=>{
 const {readFile}=await import("node:fs/promises");
 const source=await readFile(new URL("../eclipse-panchang.js",import.meta.url),"utf8");
 const guard=source.indexOf('if(!permitPublicWidget(window,document,"#ohd-eclipse-panchang"');
 const install=source.indexOf("module.installBloggerContentAnchors(document)");
 assert.ok(guard>=0&&install>guard,"the page must pass host validation before installing link rewriting");
});

test("Blogger layout and preview documents are not rewritten",()=>{
 for(const mode of ["layout","preview"]){
  const href=origin+"/p/panchang-today.html";
  const anchor={nodeType:1,matches:()=>true,hasAttribute:()=>false,getAttribute:()=>href,setAttribute(){throw Error("preview links must remain unchanged");}};
  const body={id:mode==="layout"?"layout":"",classList:{contains:name=>name==="preview"&&mode==="preview"}};
  const documentRoot={nodeType:9,body,documentElement:{},querySelectorAll:()=>[anchor]};
  assert.equal(typeof installBloggerContentAnchors(documentRoot),"function");
 }
});
