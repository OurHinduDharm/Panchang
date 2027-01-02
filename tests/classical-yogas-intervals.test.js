// Companion integration comparison lives in classical-yogas-real-panchang-comparison.test.js.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("classical-yogas.js", "utf8");
const sandbox = {
  window: {},
  console: { info() {}, warn() {}, error() {} },
  Date,
  Array,
  Number,
  Math,
  Object,
  String
};

// Expose only the private helper to this isolated test context.
vm.runInNewContext(
  source + "\nwindow.__testNormalize = ohdNormalizeTransitionIntervals;",
  sandbox,
  { filename: "classical-yogas.js" }
);

const normalize = sandbox.window.__testNormalize;
const base = Date.parse("2026-10-09T15:00:00.000Z");

function interval(start, end, index) {
  return {
    index,
    startTime: new Date(start),
    endTime: new Date(end)
  };
}

test("closes an exact 60-second gap in the copied interval", () => {
  const input = [
    interval(base, base + 1000, 0),
    interval(base + 61000, base + 90000, 1)
  ];

  const result = normalize(input);

  assert.equal(result[1].startTime.getTime(), base + 1000);
  assert.equal(result[1].endTime.getTime(), base + 90000);
  assert.equal(input[1].startTime.getTime(), base + 61000);
});

test("does not mutate the original array or interval objects", () => {
  const first = interval(base, base + 1000, 0);
  const second = interval(base + 61000, base + 90000, 1);
  const input = [first, second];

  const result = normalize(input);

  assert.notStrictEqual(result, input);
  assert.notStrictEqual(result[0], first);
  assert.notStrictEqual(result[1], second);
  assert.equal(first.endTime.getTime(), base + 1000);
  assert.equal(second.startTime.getTime(), base + 61000);
});

test("preserves all interval end times and indexes", () => {
  const input = [
    interval(base, base + 1000, 5),
    interval(base + 61000, base + 90000, 6)
  ];

  const result = normalize(input);

  assert.deepEqual(result.map(x => x.index), [5, 6]);
  assert.deepEqual(
    result.map(x => x.endTime.getTime()),
    input.map(x => x.endTime.getTime())
  );
});

test("does not alter gaps other than exactly 60,000 ms", () => {
  for (const gap of [59999, 60001, 120000]) {
    const input = [
      interval(base, base + 1000, 0),
      interval(base + 1000 + gap, base + 90000 + gap, 1)
    ];

    const result = normalize(input);
    assert.equal(
      result[1].startTime.getTime(),
      input[1].startTime.getTime(),
      `gap ${gap} ms must remain unchanged`
    );
  }
});

test("leaves contiguous and overlapping intervals unchanged", () => {
  for (const start of [base + 1000, base + 500]) {
    const input = [
      interval(base, base + 1000, 0),
      interval(start, base + 90000, 1)
    ];

    const result = normalize(input);
    assert.equal(result[1].startTime.getTime(), start);
  }
});

test("supports start/end property names and handles non-arrays", () => {
  const input = [
    { index: 0, start: new Date(base), end: new Date(base + 1000) },
    { index: 1, start: new Date(base + 61000), end: new Date(base + 90000) }
  ];

  const result = normalize(input);

  assert.equal(result[1].start.getTime(), base + 1000);
  assert.equal(result[1].end.getTime(), base + 90000);
  assert.equal(normalize(null).length, 0);
});

test("special yoga calculation is owned by Extra Panchang, not app.js", () => {
  const appSource = fs.readFileSync("app.js", "utf8");
  const extraSource = fs.readFileSync("extra-panchang.js", "utf8");

  assert.doesNotMatch(
    appSource,
    /getSpecialYogaDetails|getSunNakshatraTransition|getRaviYogaDistance|विशेष शुभ योग/,
    "legacy special-yoga calculation/rendering must stay out of app.js"
  );
  assert.match(extraSource, /import\s+["']\.\/classical-yogas\.js["']/,
    "Extra Panchang must load the engine itself so the Blogger page works without a separate script tag");
  assert.match(extraSource, /engine\.getClassicalYogas/);
  assert.match(extraSource, /engine\.buildSunNakshatraSegments/);
  assert.match(extraSource, /classicalYogasCard/);
});


test("Anandadi tyajya uses actual interval start and 24 minutes per ghati", () => {
  const tyajya = sandbox.window.OHDPanchangClassicalYogas.anandadiTyajya;
  const start = base;
  const end = start + 4 * 60 * 60000;
  const result = tyajya("वज्र", [{start:new Date(start),end:new Date(end)}]);
  assert.equal(result.ghati,5);
  assert.equal(result.periods[0].start.getTime(),start);
  assert.equal(result.periods[0].end.getTime(),start + 120 * 60000);
  assert.equal(result.periods[0].remaining.start.getTime(),start + 120 * 60000);
  assert.equal(result.periods[0].remaining.end.getTime(),end);
});

test("tyajya intervals are clipped to actual yoga end, including sunrise boundary", () => {
  const tyajya = sandbox.window.OHDPanchangClassicalYogas.anandadiTyajya;
  const end = base + 10 * 60000;
  const periods = tyajya("पद्म", [{start:new Date(base),end:new Date(end)}]).periods;
  assert.equal(periods[0].end.getTime(),end);
  assert.equal(periods[0].remaining,null);
  for(const name of ["राक्षस","मृत्यु","उत्पात","कालदण्ड"]){
    const rule = tyajya(name,[{start:new Date(base),end:new Date(end)}]);
    assert.equal(rule.ghati,null);
    assert.equal(rule.periods[0].end.getTime(),end);
    assert.equal(rule.periods[0].remaining,null);
  }
});

test("all specified partial tyajya ghatis match Muhurta Chintamani 1.26", () => {
  const tyajya = sandbox.window.OHDPanchangClassicalYogas.anandadiTyajya;
  for(const [name,ghati] of Object.entries({"धूम्र":1,"काण":2,"मुसल":2,"पद्म":4,"लुम्बक":4,"ध्वाङ्क्ष":5,"वज्र":5,"मुद्गर":5,"गद":7})){
    assert.equal(tyajya(name,[]).ghati,ghati);
  }
  assert.equal(tyajya("आनन्द",[]),null);
  assert.equal(tyajya("चर",[]).ghati,3); // Commentary quotes Jyotihsarasagara.
});

test("separate yoga intervals get separate windows and never mutate input", () => {
  const tyajya = sandbox.window.OHDPanchangClassicalYogas.anandadiTyajya;
  const a = {start:new Date(base),end:new Date(base+60*60000)};
  const b = {start:new Date(base+120*60000),end:new Date(base+180*60000)};
  const rule = tyajya("धूम्र",[a,b]);
  assert.equal(rule.periods.length,2);
  assert.equal(rule.periods[1].end.getTime(),base+144*60000);
  assert.equal(a.end.getTime(),base+60*60000);
});


test("Anandadi at sunrise starts with new local weekday, not previous nakshatra start", () => {
  const engine = sandbox.window.OHDPanchangClassicalYogas;
  // Sunday, Bharani is Kaladanda; Krittika is Dhumra.
  const sunrise = Date.parse("2026-10-11T00:30:00Z");
  const nextSunrise = sunrise + 86400000;
  const transition = sunrise + 3 * 3600000;
  const day = engine.getClassicalYogas({
    sunrise:new Date(sunrise),
    nakshatras:[
      interval(sunrise-5*3600000,transition,1),
      interval(transition,nextSunrise+3600000,2)
    ], tithis:[]
  },{selectedDate:"2026-10-11",nextSunrise:new Date(nextSunrise)});
  const first = day.anandadi.find(x=>x.name==="कालदण्ड");
  const second = day.anandadi.find(x=>x.name==="धूम्र");
  assert.equal(first.intervals[0].start.getTime(),sunrise);
  const firstRule = engine.anandadiTyajya(first.name,first.intervals);
  assert.equal(firstRule.periods[0].end.getTime(),transition);
  const secondRule = engine.anandadiTyajya(second.name,second.intervals);
  assert.equal(secondRule.periods[0].start.getTime(),transition);
  assert.equal(secondRule.periods[0].end.getTime(),transition+24*60000);
  assert.equal(secondRule.periods[0].remaining.end.getTime(),nextSunrise);
});

test("Anandadi tyajya crosses midnight without restarting and clips at next sunrise", () => {
  const engine = sandbox.window.OHDPanchangClassicalYogas;
  // 23:30 IST through 04:30 IST the next date.
  const start = Date.parse("2026-10-10T18:00:00Z");
  const end = start + 5*3600000;
  const result = engine.anandadiTyajya("वज्र",[{start:new Date(start),end:new Date(end)}]);
  assert.equal(result.periods[0].end.toISOString(),"2026-10-10T20:00:00.000Z");
  assert.equal(result.periods[0].remaining.end.getTime(),end);
});


test("Panchang Gyan timeline renders proportional red and green with explicit times", () => {
  const extra = fs.readFileSync("extra-panchang.js","utf8");
  const from = extra.indexOf("function createClassicalYogaTyajyaTimeline(");
  const to = extra.indexOf("function openClassicalYogaKnowledge(",from);
  assert.ok(from >= 0 && to > from);
  const ctx = {
    document:{createElement(tag){return {
      tag,style:{},children:[],attributes:{},
      append(...children){this.children.push(...children);},
      setAttribute(key,value){this.attributes[key]=value;}
    };}},
    formatClassicalYogaDateTime(value){return new Date(value).toISOString();}
  };
  vm.runInNewContext(extra.slice(from,to),ctx);
  const start = new Date(base), boundary = new Date(base+3600000), end = new Date(base+4*3600000);
  const partial = ctx.createClassicalYogaTyajyaTimeline({start,end:boundary,remaining:{start:boundary,end}});
  const bar = partial.children[1];
  assert.equal(bar.attributes["aria-hidden"],"true");
  assert.equal(bar.children.length,2);
  assert.match(bar.children[0].style.cssText,/25%;background:#b42318/);
  assert.match(bar.children[1].style.cssText,/background:#188038/);
  assert.equal(partial.children[2].children[1].children[0].textContent,"त्याज्य समय");
  assert.equal(partial.children[3].children[1].children[0].textContent,"इस योग के दोष से मुक्त शेष समय");
  assert.equal(partial.children[3].children[1].children[1].textContent,boundary.toISOString()+" से "+end.toISOString()+" तक");
  const full = ctx.createClassicalYogaTyajyaTimeline({start,end:boundary,remaining:null});
  assert.equal(full.children[1].children.length,1);
  assert.match(full.children[1].children[0].style.cssText,/100%;background:#b42318/);
  assert.equal(full.children.length,3);
  const alternate = ctx.createClassicalYogaTyajyaTimeline({start,end:boundary,remaining:{start:boundary,end},title:"दीपिका-मत",greenLabel:"दीपिका-मतानुसार यमघंट के दोष से मुक्त समय"});
  assert.equal(alternate.children[0].textContent,"दीपिका-मत");
  assert.equal(alternate.children[3].children[1].children[0].textContent,"दीपिका-मतानुसार यमघंट के दोष से मुक्त समय");
  assert.equal(ctx.createClassicalYogaTyajyaTimeline({start,end:boundary,remaining:{start,end}}),null);
  assert.equal(ctx.createClassicalYogaTyajyaTimeline({start,end:start,remaining:null}),null);
  assert.match(extra,/tyajyaPeriods:rule\.periods/);
  assert.match(extra,/body\.append\(timeline\)/);
});


test("short Anandadi intervals are wholly tyajya rather than partially favorable",()=>{
  const extra=fs.readFileSync("extra-panchang.js","utf8");
  const from=extra.indexOf("function classicalYogaDisplayCategory(");
  const to=extra.indexOf("function createClassicalYogaTyajyaTimeline(",from);
  assert.ok(from>=0&&to>from);
  const ctx={window:sandbox.window};
  vm.runInNewContext(extra.slice(from,to),ctx);
  const classify=(name,minutes,category="शुभ")=>ctx.classicalYogaDisplayCategory({name,category,intervals:[{start:new Date(base),end:new Date(base+minutes*60000)}]},"आनन्दादि योग");
  assert.equal(classify("पद्म",96),"अशुभ");
  assert.equal(classify("पद्म",97),"आंशिक त्याज्य");
  assert.equal(classify("वज्र",30,"अशुभ"),"अशुभ");
  assert.equal(classify("आनन्द",30),"शुभ");
  assert.equal(classify("कालदण्ड",180,"अशुभ"),"अशुभ");
});


test("Anandadi public knowledge retains original-text tyajya references, not institution-only travel fruits",()=>{
  const extra=fs.readFileSync("extra-panchang.js","utf8");
  assert.doesNotMatch(extra,/ANANDADI_TRAVEL|श्रीमदुत्तरादिमठ|travelSource/);
  const from=extra.indexOf("function classicalYogaKnowledgeFor(");
  const to=extra.indexOf("function classicalYogaDisplayCategory(",from);
  assert.ok(from>=0&&to>from);
  const ctx={window:sandbox.window};
  vm.runInNewContext(extra.slice(from,to),ctx);
  const item=name=>({name,intervals:[{start:new Date(base),end:new Date(base+180*60000)}]});
  const partial=ctx.classicalYogaKnowledgeFor(item("पद्म"),"आनन्दादि योग");
  assert.equal(partial.source,"मुहूर्त्तचिन्तामणि १.२३–२६");
  assert.match(partial.nameMeaning,/समृद्धि/);
  assert.match(partial.meaning,/4 घटी/);
  assert.equal(partial.tyajyaPeriods.length,1);
  assert.equal(partial.travel,undefined);
  const char=ctx.classicalYogaKnowledgeFor(item("चर"),"आनन्दादि योग");
  assert.match(char.source,/ज्योतिःसारसागर/);
  assert.match(ctx.classicalYogaKnowledgeFor(item("मृत्यु"),"आनन्दादि योग").relief,/गोचर चन्द्र.*प्रथम याम/);
  const names=["आनन्द","कालदण्ड","धूम्र","धाता","सौम्य","ध्वाङ्क्ष","केतु","श्रीवत्स","वज्र","मुद्गर","छत्र","मित्र","मानस","पद्म","लुम्बक","उत्पात","मृत्यु","काण","सिद्धि","शुभ","अमृत","मुसल","गद","मातंग","राक्षस","चर","सुस्थिर","प्रवर्धमान"];
  const counts={none:0,partial:0,full:0};
  for(const name of names){
    const info=ctx.classicalYogaKnowledgeFor(item(name),"आनन्दादि योग");
    assert.match(info.source,/मुहूर्त्तचिन्तामणि १\.२३/);
    assert.ok(info.nameMeaning,name);
    assert.ok(info.meaning,name);
    assert.equal(info.travel,undefined);
    const rule=sandbox.window.OHDPanchangClassicalYogas.anandadiTyajya(name,item(name).intervals);
    if(!rule){counts.none++;assert.match(info.meaning,/कोई विशिष्ट त्याज्य घटी नहीं/);}
    else {
      counts[rule.ghati===null?"full":"partial"]++;
      assert.equal(info.tyajyaPeriods.length,rule.periods.length);
      assert.equal(info.tyajyaPeriods[0].end.getTime(),rule.periods[0].end.getTime());
    }
  }
  assert.deepEqual(counts,{none:14,partial:10,full:4});
  assert.match(ctx.classicalYogaKnowledgeFor(item("लुम्बक"),"आनन्दादि योग").nameMeaning,/निश्चित नहीं/);
  assert.match(extra,/नामानुसार अर्थ \/ फल/);
});

test("all special and other classical yoga knowledge gives the formation without changing the calculation",()=>{
  const extra=fs.readFileSync("extra-panchang.js","utf8");
  const from=extra.indexOf("const CLASSICAL_YOGA_KNOWLEDGE =");
  const to=extra.indexOf("function classicalYogaDisplayCategory(",from);
  const ctx={window:sandbox.window};
  vm.runInNewContext(extra.slice(from,to),ctx);
  const info=(name,weekday)=>ctx.classicalYogaKnowledgeFor({name},"अन्य शास्त्रीय योग",weekday);
  const names=["अमृत सिद्धि योग","सर्वार्थ सिद्धि योग","रवि योग","रवि पुष्य योग","गुरु पुष्य योग","द्विपुष्कर योग","त्रिपुष्कर योग","सिद्धा तिथि-वार योग","मृत्यु योग","दग्ध योग — तिथि-वार","दग्ध योग — नक्षत्र-वार","क्रकच योग","विषाख्य योग","हुताशन योग","संवर्तक योग","यमघंट योग","निन्दित योग"];
  for(let weekday=0;weekday<7;weekday++){
    for(const name of names){
      const data=info(name,weekday);
      assert.ok(data.formation,name);
      assert.ok(data.meaning,name);
      assert.ok(data.source,name);
      assert.doesNotMatch(data.formation,/undefined|null/);
    }
  }
  assert.equal(info("हुताशन योग",6).formation,"शनिवार + एकादशी तिथि।");
  assert.equal(info("हुताशन योग",0).formation,"रविवार + द्वादशी तिथि।");
  assert.equal(info("मृत्यु योग",6).formation,"शनिवार + पूर्णा संज्ञक तिथि (पंचमी, दशमी, पूर्णिमा/अमावस्या)।");
  assert.equal(info("मृत्यु योग",6).relief,undefined);
  assert.match(info("मृत्यु योग",6).source,/१\.५/);
  assert.match(info("हुताशन योग",6).relief,/गोचर चन्द्र.*प्रथम याम.*केवल यात्रा/);
  assert.match(info("विषाख्य योग",6).relief,/प्रथम याम/);
  assert.match(info("द्विपुष्कर योग",6).formation,/मृगशिरा.*चित्रा.*धनिष्ठा/);
  assert.match(info("अमृत सिद्धि योग",4).formation,/गुरुवार.*पुष्य/);
  assert.match(info("अमृत सिद्धि योग",4).meaning,/वैधृति.*विष्टि.*व्यतीपात/);
  assert.match(info("यमघंट योग",6).relief,/दीपिका.*आठ घटी.*वसिष्ठ/);
  const ctxInfo=(name,minutes,category="अशुभ")=>ctx.classicalYogaKnowledgeFor({name,category,intervals:[{start:new Date(base),end:new Date(base+minutes*60000)}]},"अन्य शास्त्रीय योग",6);
  for(const name of names.slice(8)){
    const data=ctxInfo(name,300);
    assert.equal(data.tyajyaPeriods[0].remaining,null,name);
    assert.equal(+data.tyajyaPeriods[0].end,base+300*60000,name);
    if(name!=="यमघंट योग")assert.equal(data.tyajyaPeriods.length,1,name);
  }
  const long=ctxInfo("यमघंट योग",300).tyajyaPeriods;
  assert.equal(long.length,2);
  assert.equal(+long[1].end,base+192*60000);
  assert.equal(+long[1].remaining.end,base+300*60000);
  assert.match(long[1].title,/दीपिका-मत/);
  assert.match(long[1].greenLabel,/यमघंट/);
  assert.equal(ctxInfo("यमघंट योग",192).tyajyaPeriods[1].remaining,null);
  assert.equal(ctxInfo("यमघंट योग",90).tyajyaPeriods[1].remaining,null);
  assert.equal(ctxInfo("रवि योग",300,"शुभ").tyajyaPeriods,undefined);
  const invalid=ctx.classicalYogaKnowledgeFor({name:"यमघंट योग",category:"अशुभ",intervals:[null,{start:null,end:new Date(base)},{start:"invalid",end:new Date(base)},{start:new Date(base),end:new Date(base)}]},"अन्य शास्त्रीय योग",6);
  assert.equal(invalid.tyajyaPeriods.length,0);
  const multiple=ctx.classicalYogaKnowledgeFor({name:"यमघंट योग",category:"अशुभ",intervals:[{start:new Date(base),end:new Date(base+300*60000)},{start:new Date(base+600*60000),end:new Date(base+1000*60000)}]},"अन्य शास्त्रीय योग",6);
  assert.equal(multiple.tyajyaPeriods.length,4);
  assert.equal(+multiple.tyajyaPeriods[3].end,base+792*60000);
  assert.match(extra,/योग कैसे बनता है\?/);
  assert.match(extra,/परिहार के भिन्न आचार्य-मत/);
  assert.match(extra,/trigger,details\?\.weekday/);
});
