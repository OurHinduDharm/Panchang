import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const renderers = [
  "monthly-vrat-parv-widget.js"
];

test("public monthly renderers hide unavailable and internal muhurta statuses", () => {
  for (const file of renderers) {
    const source = readFileSync(join(process.cwd(), file), "utf8");
    assert.match(
      source,
      /if\(!result\s*\|\|\s*\(result\.status!==["']calculated["']\s*&&\s*result\.status!==["']reference["']\)\)\s*return;/,
      file + " must render only calculated or reference results"
    );
    assert.match(
      source,
      /else if\(result\.status===["']reference["']&&result\.time\)\{\s*detail\.textContent=["']संदर्भ समय: ["']/,
      file + " must display a reference time distinctly"
    );
    assert.doesNotMatch(
      source,
      /detail\.textContent\s*=\s*result\.message/,
      file + " must not expose internal calculation diagnostics"
    );
    assert.doesNotMatch(
      source,
      /इस समय की गणना उपलब्ध नहीं है|मुहूर्त उपलब्ध नहीं है/,
      file + " must not show generic unavailable messages"
    );
  }
});


test("monthly renderers independently infer Kalashtami Pradosh and Janmashtami Nishita", () => {
  for (const file of renderers) {
    const source = readFileSync(join(process.cwd(), file), "utf8");
    assert.ok(source.includes("कालाष्टमी|कालभैरव") &&
      source.includes('ruleIds.push("kalashtami-pradosh")'),
      file + " must attach the independent Kalashtami Pradosh rule");
    assert.ok(source.includes("कृष्ण जन्माष्टमी") &&
      source.includes('ruleIds.push("janmashtami-nishita")'),
      file + " must preserve the separate Janmashtami Nishita rule");
  }
});

test("shared monthly renderer defer the muhurta import and share its result",async()=>{
  const vm=await import("node:vm");
  for(const file of renderers){
    const source=readFileSync(join(process.cwd(),file),"utf8");
    assert.doesNotMatch(source,/var muhurtaModulePromise=import\(/);
    const loader=source.match(/  var muhurtaModulePromise;\n  function loadFestivalMuhurtaModule\(\)\{[\s\S]*?\n  \}/)?.[0];
    assert.ok(loader,file+" has one lazy loader");
    let calls=0;
    const fakeModule={getFestivalMuhurta(){}};
    const context={fakeImport:()=>{calls++;return Promise.resolve(fakeModule);},console};
    vm.runInNewContext(loader.replace(/import\("[^"]+"\)/,"fakeImport()"),context);
    assert.equal(calls,0,file+" no eager module fetch");
    const one=context.loadFestivalMuhurtaModule(),two=context.loadFestivalMuhurtaModule();
    assert.equal(one,two,file+" deduplicates pending imports");
    assert.equal(await one,fakeModule);
    assert.equal(await context.loadFestivalMuhurtaModule(),fakeModule);
    assert.equal(calls,1,file+" reuses cached module");
    assert.match(source,/await loadFestivalMuhurtaModule\(\);\s*if\(!muhurtaModule\|\|token!==requestToken\|\|!content\.isConnected\) return;/);
  }
});

test("eligible cards can attach after appendMuhurta begins; stale cards skip calculation",async()=>{
  const vm=await import("node:vm");
  for(const file of renderers){
    const source=readFileSync(join(process.cwd(),file),"utf8");
    // Evaluate the actual helper alongside its consumer, as the browser does.
    const append=source.match(/  function isAshadhaGhataStart\([\s\S]*?\n  \}\n  async function appendMuhurta\([\s\S]*?\n  \}/)?.[0];
    assert.ok(append,file);
    let requests=0, calculations=0;
    const context={requestToken:1,console:{warn(){}},
      loadFestivalMuhurtaModule:()=>{requests++;return Promise.resolve({getFestivalMuhurta:()=>({status:"calculated"})});},
      getDatePanchang:()=>{calculations++;return Promise.reject(new Error("test stop"));}};
    vm.runInNewContext(append,context);
    const item={title:"प्रदोष व्रत",muhurtaRule:"pradosh-kala"};
    const card={isConnected:false};
    const work=context.appendMuhurta(item,"2030-01-01",card,1);
    card.isConnected=true;
    await work;
    assert.equal(requests,1,file+" eligible card must load module");
    assert.equal(calculations,1,file+" attached card must calculate");
    await context.appendMuhurta(item,"2030-01-01",card,0);
    assert.equal(requests,1,file+" obsolete token must not load");
    await context.appendMuhurta(item,"2030-01-01",{isConnected:false},1);
    assert.equal(calculations,1,file+" detached card must not calculate");
  }
});
