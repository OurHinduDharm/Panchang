import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";

const source = readFileSync(process.env.PANCHANG_APP_FIXTURE || new URL("../app.js", import.meta.url), "utf8");
function copySankalpHarness(writeText) {
  const start = source.indexOf("   COPY SANKALP");
  const from = source.indexOf("*/", start) + 2;
  const to = source.indexOf("/* =========================================================\n   HELPER FUNCTIONS", from);
  assert.ok(start >= 0 && to > from);
  const timers = new Map(), alerts = [], nodes = new Set();
  let id = 0;
  const button = {textContent:"संकल्प कॉपी करें",isConnected:true,focus(){document.activeElement=this;}};
  const document = {
    activeElement: button,
    getElementById: () => ({innerText:"संकल्प"}),
    querySelector: () => button,
    body: {appendChild: element => nodes.add(element), removeChild: element => nodes.delete(element)},
    createElement: () => ({style:{},focus(){document.activeElement=this;},select(){},remove(){nodes.delete(this);}}),
    execCommand: () => {throw new Error("copy blocked");}
  };
  const window = {};
  vm.runInNewContext(source.slice(from,to), {
    document,window,navigator:{clipboard:{writeText}},decodeHtmlEntities: text => text,
    setTimeout(fn){timers.set(++id,fn);return id;},clearTimeout: key => timers.delete(key),
    alert: message => alerts.push(message)
  });
  return {button,document,nodes,alerts,timers,copy:window.copySankalp};
}

test("repeated Sankalp copy restores the original button label", async () => {
  const {button,timers,copy} = copySankalpHarness(async () => {});
  const original = button.textContent;
  await copy();
  await copy();
  assert.match(button.textContent,/कॉपी हो गया/);
  for(const callback of timers.values()) callback();
  assert.equal(button.textContent,original);
});

test("a thrown Sankalp copy fallback removes the temporary field and restores focus", async () => {
  const {button,document,nodes,alerts,copy} = copySankalpHarness(async () => {throw new Error("blocked");});
  await copy();
  assert.equal(alerts.length,1);
  assert.equal(nodes.size,0);
  assert.equal(document.activeElement,button);
});

test("mobile Puja menu uses short Hindi labels and keeps all seven Sanskrit values",()=>{
  const start=source.indexOf("function renderSankalpTypeInputs()");
  const end=source.indexOf("function decodeHtmlEntities",start);
  const phraseStart=source.indexOf("function getKarmaPhrase()");
  const phraseEnd=source.indexOf("   IDENTITY CONSTRUCTION",phraseStart);
  assert.ok(start>0&&end>start&&phraseStart>0&&phraseEnd>phraseStart);
  const container={innerHTML:""};
  const listeners={};
  const state={type:"puja",pujaKamna:"सर्वारिष्टशान्त्यर्थं",pujaDevta:"गणेश"};
  const env={
    sankalpState:state,
    escapeHtmlAttr:s=>s,
    updateSankalpText(){},
    document:{getElementById(id){
      if(id==="sankalpTypeInputs")return container;
      if(id==="sankalpPujaKamna"||id==="sankalpPujaDevta")return {addEventListener(type,fn){listeners[id]=fn;}};
      return null;
    }}
  };
  const karmaCode=source.slice(phraseStart,source.lastIndexOf("/*",phraseEnd));
  vm.runInNewContext(karmaCode+source.slice(start,end)+"\nrenderSankalpTypeInputs();",env);
  const expected=[
    ["सर्वविघ्ननिवारणपूर्वकं चतुर्विधपुरुषार्थसिद्धये","बाधा निवारण और चार पुरुषार्थों की सिद्धि"],
    ["सर्वारिष्टशान्त्यर्थं","अनिष्टों की शांति"],
    ["भगवत्प्रीत्यर्थम्","भगवान की प्रसन्नता"],
    ["मम दीर्घायुष्यारोग्यप्राप्त्यर्थम्","स्वास्थ्य और लंबी आयु"],
    ["धनधान्यसमृद्धिसुखशान्त्यैश्वर्यप्राप्त्यर्थम्","धन, समृद्धि और सुख-शांति"],
    ["पुत्रपौत्रादिवंशवृद्ध्यर्थम्","संतान और वंश वृद्धि"],
    ["नवग्रहपीडानिवारणपूर्वकं अनुकूलतासिद्धये","नवग्रह शांति और अनुकूलता"]
  ];
  const options=[...container.innerHTML.matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)].map(m=>[m[1],m[2]]);
  assert.deepEqual(options,expected);
  assert.match(container.innerHTML,/<label[^>]+for="sankalpPujaKamna">कामना<\/label>/);
  assert.match(container.innerHTML,/<option value="सर्वारिष्टशान्त्यर्थं" selected>/);
  for(const [value,label] of expected){
    listeners.sankalpPujaKamna({target:{value}});
    const phrase=env.getKarmaPhrase();
    assert.equal(phrase,(value.startsWith("मम ")?value:"मम "+value)+" गणेशपूजनं");
    assert.ok(!phrase.includes(label));
  }
});

test("Sankalp type control communicates selected state and restores keyboard focus",()=>{
  assert.match(source,/data-type="\$\{t\}" aria-pressed="\$\{selected\}"/);
  assert.match(source,/<span aria-hidden="true">✓ <\/span>/);
  assert.match(source,/sankalp-type-btn\[aria-pressed="true"\].*focus\(\{preventScroll:true\}\)/);
});
