import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("monthly page does not repeat a window label already used as its muhurta heading", async () => {
  const source = await readFile(new URL("../monthly-vrat-parv-widget.js", import.meta.url), "utf8");
  assert.match(
    source,
    /if\(!muhurtaModule\.areFestivalMuhurtaLabelsEquivalent\(result\.label,windowItem\.label\)\)\s*\{\s*var name=document\.createElement\("strong"\)/
  );
});

test("shared widget uses the duplicate-label guard", async () => {
  const source = await readFile(new URL("../monthly-vrat-parv-widget.js", import.meta.url), "utf8");
  assert.match(
    source,
    /if\(!muhurtaModule\.areFestivalMuhurtaLabelsEquivalent\(result\.label,windowItem\.label\)\)/
  );
});


test("Raksha Bandhan cards show concise traditional source evidence even on legacy data",async()=>{
  const vm=await import("node:vm");
  const source=await readFile(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
  const helper=source.match(/  function rakshaBandhanShastraGuidance\(item\)\{[\s\S]*?\n  \}/)?.[0];
  assert.ok(helper);
  const ctx={};vm.runInNewContext(helper,ctx);
  const single=ctx.rakshaBandhanShastraGuidance({muhurtaRule:"raksha-bandhan-thread"});
  assert.match(single,/धर्मसिन्धु/);
  assert.match(single,/अपराह्णे प्रदोषे वा कार्यम्/);
  assert.match(single,/तीन मुहूर्त/);
  assert.match(single,/निर्णयामृत/);
  assert.match(single,/रात्रावपि तदन्ते/);
  assert.equal(ctx.rakshaBandhanShastraGuidance({muhurtaRules:["raksha-bandhan-thread"]}),single);
  assert.equal(ctx.rakshaBandhanShastraGuidance({muhurtaRule:"purnima-vrat"}),"");
  assert.equal(ctx.rakshaBandhanShastraGuidance(null),"");
  assert.match(source,/rakshaNote\.textContent=rakshaGuidance;content\.appendChild\(rakshaNote\)/);
});
