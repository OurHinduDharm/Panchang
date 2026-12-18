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
  const phraseStart=source.indexOf("const SANKALP_VRATA_ACTS");
  const phraseEnd=source.indexOf("   IDENTITY CONSTRUCTION",phraseStart);
  assert.ok(start>0&&end>start&&phraseStart>0&&phraseEnd>phraseStart);
  const container={innerHTML:"",querySelectorAll(){return [];}};
  const listeners={};
  const state={type:"puja",pujaKamna:"भगवत्प्रीत्यर्थम्",pujaDevta:"गणेश",pujaExtraPurposes:[]};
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
    ["भगवत्प्रीत्यर्थम्","भगवान की प्रसन्नता"],
    ["सर्वविघ्ननिवारणपूर्वकं चतुर्विधपुरुषार्थसिद्धये","बाधा निवारण और चार पुरुषार्थों की सिद्धि"],
    ["सर्वारिष्टशान्त्यर्थं","अनिष्टों की शांति"],
    ["मम दीर्घायुष्यारोग्यप्राप्त्यर्थम्","स्वास्थ्य और लंबी आयु"],
    ["धनधान्यसमृद्धिसुखशान्त्यैश्वर्यप्राप्त्यर्थम्","धन, समृद्धि और सुख-शांति"],
    ["पुत्रपौत्रादिवंशवृद्ध्यर्थम्","संतान और वंश वृद्धि"],
    ["नवग्रहपीडानिवारणपूर्वकं अनुकूलतासिद्धये","नवग्रह शांति और अनुकूलता"]
  ];
  const options=[...container.innerHTML.matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)].map(m=>[m[1],m[2]]);
  assert.deepEqual(options,expected);
  assert.match(container.innerHTML,/<label[^>]+for="sankalpPujaKamna">कामना<\/label>/);
  assert.match(container.innerHTML,/<option value="भगवत्प्रीत्यर्थम्" selected>/);
  for(const [value,label] of expected){
    listeners.sankalpPujaKamna({target:{value}});
    const phrase=env.getKarmaPhrase();
    assert.equal(phrase,"गणेशप्रीत्यर्थं "+(value==="भगवत्प्रीत्यर्थम्"?"":"मम "+value.replace(/^मम /u,"").replace(/म्$/u,"ं")+" ")+"गणेशपूजनं");
    assert.ok(!phrase.includes(label));
  }
});

test("Sankalp type control communicates selected state and restores keyboard focus",()=>{
  assert.match(source,/data-type="\$\{t\}" aria-pressed="\$\{selected\}"/);
  assert.match(source,/<span aria-hidden="true">✓ <\/span>/);
  assert.match(source,/sankalp-type-btn\[aria-pressed="true"\].*focus\(\{preventScroll:true\}\)/);
});

test("every Sankalp act ending preserves its own deity, purpose and actual chosen observance",()=>{
  const start=source.indexOf("const SANKALP_VRATA_ACTS"),end=source.indexOf("/* =========================================================\n   IDENTITY CONSTRUCTION",start);
  assert.ok(start>0&&end>start);
  const context=vm.createContext({sankalpState:{}});
  vm.runInContext(source.slice(start,end),context);
  const run=st=>{context.sankalpState=st;return context.getKarmaPhrase();};
  for(const [mode,word] of [
    ["pratah","प्रातःसन्ध्यामुपासिष्ये"],["madhyahna","माध्याह्निकसन्ध्यामुपासिष्ये"],
    ["sayam","सायंसन्ध्यामुपासिष्ये"],["turiya","तुरीयां सन्ध्यामुपासिष्ये"]
  ]){
    const st={type:"sandhya",sandhyaType:mode,sandhyaDevta:"श्रीगायत्री"};
    const tail=context.formatSankalpEnding(st,run(st),"करिष्ये");
    assert.ok(tail.endsWith(word+"।"));
    assert.doesNotMatch(tail,/करिष्ये/);
  }
  const health="मम दीर्घायुष्यारोग्यप्राप्त्यर्थम्", peace="सर्वारिष्टशान्त्यर्थं";
  const combined=run({type:"puja",pujaDevta:"गणेश",pujaKamna:health,pujaExtraPurposes:[peace,health,"गलत मान"]});
  assert.equal(combined,"गणेशप्रीत्यर्थं मम दीर्घायुष्यारोग्यप्राप्त्यर्थं सर्वारिष्टशान्त्यर्थं गणेशपूजनं");
  assert.equal(context.formatSankalpEnding({type:"puja"},combined,"कारयिष्ये"),combined+" कारयिष्ये।");
  assert.equal(run({type:"daan",daanDevta:"श्रीपरमेश्वर",daanItem:"अन्न"}),
    "श्रीपरमेश्वरप्रीत्यर्थं फलाभिसन्धिं विना यथाशक्ति अन्नदानं");
  assert.equal(run({type:"daan",daanDevta:"नवग्रह",daanItem:"गो",daanKamna:"ग्रहपीड़ानिवारणार्थं"}),
    "नवग्रहप्रीत्यर्थं ग्रहपीड़ानिवारणार्थं यथाशक्ति गोदानं");
  assert.equal(run({type:"tarpana",tarpanaType:"tilanjali"}),"मम पितॄणां तृप्त्यर्थं तिलतर्पणं");
  assert.equal(run({type:"tarpana",tarpanaType:"bhishma"}),"भीष्मपितामहोद्देशेन तर्पणं");
  assert.equal(run({type:"tarpana",tarpanaType:"ekaparvan"}),"मम सङ्कल्पितपितॄणां तृप्त्यर्थं पार्वणश्राद्धं");
  assert.equal(run({type:"tarpana",tarpanaType:"अन्य",tarpanaTypeCustom:"एकोद्दिष्टश्राद्धं"}),"एकोद्दिष्टश्राद्धं");
  const rudra={type:"rudrabhishek",rudraDravya:"जल"};
  assert.equal(run({...rudra,rudraMode:"nishkam"}),"श्रीसाम्बसदाशिवप्रीत्यर्थं शिवलिङ्गे जलधारया रुद्राभिषेकं");
  assert.equal(run({...rudra,rudraMode:"sakam",rudraPurpose:"आरोग्यप्राप्त्यर्थं",rudraPath:"पञ्चाक्षरमन्त्रेण"}),
    "श्रीसाम्बसदाशिवप्रीत्यर्थं आरोग्यप्राप्त्यर्थं शिवलिङ्गे जलधारया पञ्चाक्षरमन्त्रेण रुद्राभिषेकं");
  assert.equal(run({type:"satyanarayan",satyaStory:"listen",satyaMode:"nishkam"}),
    "श्रीसत्यनारायणप्रीत्यर्थं श्रीसत्यनारायणपूजनं तत्कथाश्रवणं च");
  assert.equal(run({type:"satyanarayan",satyaStory:"read",satyaMode:"sakam"}),
    "श्रीसत्यनारायणप्रीत्यर्थं कुटुम्बस्य क्षेमसिद्ध्यर्थं श्रीसत्यनारायणपूजनं तत्कथापाठं च");
  for(const [vratMode,words] of [
    ["vrat",""],["upavas","निराहार"],["fruit","फलाहार"],["milk","क्षीराहार"],["water","जलाहार"]
  ]){
    assert.equal(run({type:"vrat",vratName:"एकादशी",vratMode,vratDevta:"श्रीशिव"}),
      "विष्ण्वनुज्ञया "+(words?words+"नियमपूर्वकम् ":"")+"एकादशीव्रतं");
  }
  for(const [vratName,ending] of [
    ["प्रदोष","श्रीशिवप्रीत्यर्थं प्रदोषव्रतं"],["सोमवार","श्रीशिवप्रीत्यर्थं सोमवारव्रतं"],
    ["संकष्टी चतुर्थी","श्रीगणेशप्रीत्यर्थं सङ्कष्टचतुर्थीव्रतं"],["महाशिवरात्रि","श्रीशिवप्रीत्यर्थं महाशिवरात्रिव्रतं"]
  ]) assert.equal(run({type:"vrat",vratName,vratMode:"water",vratDevta:"श्रीविष्णु"}),ending);
  assert.equal(run({type:"vrat",vratName:"अन्य",vratNameCustom:"वरलक्ष्मीव्रतम्",vratDevta:"श्रीवरलक्ष्मी"}),
    "श्रीवरलक्ष्मीप्रीत्यर्थं वरलक्ष्मीव्रतं");
});

test("custom ritual keeps its own full verb and supports accessible recitation categories",()=>{
  const start=source.indexOf("const SANKALP_VRATA_ACTS"),end=source.indexOf("/* =========================================================\n   IDENTITY CONSTRUCTION",start);
  const context=vm.createContext({sankalpState:{}});
  vm.runInContext(source.slice(start,end),context);
  const endFor=(st,verb)=>{context.sankalpState=st;return context.formatSankalpEnding(st,context.getKarmaPhrase(),verb);};
  assert.equal(endFor({type:"devotion",devotionAct:"stotra",devotionDevta:"श्रीशिव"},"करिष्ये"),"श्रीशिवप्रीत्यर्थं स्तोत्रपाठं करिष्ये।");
  assert.equal(endFor({type:"devotion",devotionAct:"nama",devotionDevta:"श्रीविष्णु"},"करिष्ये"),"श्रीविष्णुप्रीत्यर्थं नामजपं करिष्ये।");
  assert.equal(endFor({type:"custom",customKarmaMode:"complete",customKarmaTail:"प्रातःसन्ध्यामुपासिष्ये।"},"करिष्ये"),"प्रातःसन्ध्यामुपासिष्ये।");
  assert.equal(endFor({type:"custom",customKarmaMode:"phrase",customKarmaTail:"दीपदानं"},"कारयिष्ये"),"दीपदानं कारयिष्ये।");
});
