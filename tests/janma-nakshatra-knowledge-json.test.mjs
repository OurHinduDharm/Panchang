import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const data=JSON.parse(await readFile(new URL("../data/janma-nakshatra-knowledge.json",import.meta.url),"utf8"));
test("27 indexed profiles and 108 consecutive pada intervals",()=>{assert.equal(data.records.length,27);for(const [i,r] of data.records.entries()){assert.equal(r.index,i);assert.equal(r.startArcmin,i*800);assert.equal(r.endArcmin,(i+1)*800);assert.equal(r.padas.length,4);for(const [j,p] of r.padas.entries()){assert.equal(p.pada,j+1);assert.equal(p.startArcmin,i*800+j*200);assert.equal(p.endArcmin,p.startArcmin+200);assert.ok(p.letter&&p.rashi&&p.navamsha);}assert.ok(r.birth.sanskrit&&r.birth.meaning&&data.sources[r.birth.source]);}});
test("traditional matching classifications retain nine members per gana and nadi",()=>{for(const key of ["gana","nadi"]){const groups={};for(const r of data.records)(groups[r.traditional[key]]??=[]).push(r);assert.equal(Object.keys(groups).length,3);for(const v of Object.values(groups))assert.equal(v.length,9);}assert.equal(data.records[0].traditional.yoni,"अश्व");assert.equal(data.records[20].traditional.yoni,"नकुल");});

const namingTable=[["अश्विनी","चु","चे","चो","ला"],["भरणी","ली","लू","ले","लो"],["कृत्तिका","अ","ई","उ","ए"],["रोहिणी","ओ","वा","वी","वु"],["मृगशीर्ष","वे","वो","का","की"],["आर्द्रा","कु","घ","ङ","छ"],["पुनर्वसु","के","को","हा","ही"],["पुष्य","हु","हे","हो","डा"],["आश्लेषा","डी","डू","डे","डो"],["मघा","मा","मी","मू","मे"],["पूर्वाफाल्गुनी","मो","टा","टी","टू"],["उत्तराफाल्गुनी","टो","पा","पी","पू"],["हस्त","पू","ष","ण","ठ"],["चित्रा","पे","पो","रा","री"],["स्वाती","रू","रे","रो","ता"],["विशाखा","ती","तू","ते","तो"],["अनुराधा","ना","नी","नू","ने"],["ज्येष्ठा","नो","या","यी","यू"],["मूल","ये","यो","भा","भी"],["पूर्वाषाढ़ा","भू","धा","फा","ढा"],["उत्तराषाढ़ा","भे","भो","जा","जी"],["श्रवण","खी","खू","खे","खो"],["धनिष्ठा","गा","गी","गु","गे"],["शतभिषा","गो","सा","सी","सू"],["पूर्वाभाद्रपद","से","सो","दा","दी"],["उत्तराभाद्रपद","दू","थ","झ","ञ"],["रेवती","दे","दो","च","ची"]];

test("source-reviewed initial catalogue and future approved sections",()=>{
 assert.equal(data.status,"approved");
 const expectedGana=["देव","मनुष्य","राक्षस","मनुष्य","देव","मनुष्य","देव","देव","राक्षस","राक्षस","मनुष्य","मनुष्य","देव","राक्षस","देव","राक्षस","देव","राक्षस","राक्षस","मनुष्य","मनुष्य","देव","राक्षस","राक्षस","मनुष्य","मनुष्य","देव"];
 const expectedYoni=["अश्व","गज","मेष","सर्प","सर्प","श्वान","मार्जार","मेष","मार्जार","मूषक","मूषक","गौ","महिष","व्याघ्र","महिष","व्याघ्र","मृग","मृग","श्वान","वानर","नकुल","वानर","सिंह","अश्व","सिंह","गौ","गज"];
 const nadi=["आदि","मध्य","अन्त्य","अन्त्य","मध्य","आदि"];
 const rashis=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुम्भ","मीन"];
 const periods=[7,20,6,10,7,18,16,19,17];
 const lords=["केतु","शुक्र","सूर्य","चन्द्रमा","मंगल","राहु","बृहस्पति","शनि","बुध"];
 const html=namingTable;
 for(const [i,r] of data.records.entries()){
  assert.equal(r.traditional.gana,expectedGana[i]);
  assert.equal(r.traditional.yoni,expectedYoni[i]);
  assert.equal(r.traditional.nadi,nadi[i%6]);
  assert.equal(r.dashaYears,periods[i%9]);
  assert.equal(r.dashaLord,lords[i%9]);
  assert.equal(r.name,html[i][0]);
  for(const [j,p] of r.padas.entries()){assert.equal(p.letter,html[i][j+1]);assert.equal(p.rashi,rashis[Math.floor((i*4+j)/9)]);assert.equal(p.navamsha,rashis[(i*4+j)%12]);}
 }
 for(const section of [...data.commonSections,...data.records.flatMap(r=>r.sections||[])])if(section.status==="approved"){
  assert.ok(section.title&&section.sourceKeys.length);
  for(const key of section.sourceKeys){assert.ok(data.sources[key]?.title);assert.equal(new URL(data.sources[key].url).protocol,"https:");}
 }
});

test("Vedic mantra excerpts cover all 27 profiles without conflating deity traditions",()=>{
 const refs=["3.1.2.10–11","3.1.2.11","3.1.1.1","3.1.1.1–2","3.1.1.2–3","3.1.1.3–4","3.1.1.4","3.1.1.5","3.1.1.5–6","3.1.1.6–7","3.1.1.7–8","3.1.1.8","3.1.1.9","3.1.1.9–10","3.1.1.10–11","3.1.1.11–12","3.1.2.1","3.1.2.1–2","3.1.2.2–3","3.1.2.3–4","3.1.2.4","3.1.2.5–6","3.1.2.6–7","3.1.2.7–8","3.1.2.8","3.1.2.9","3.1.2.9–10"];
 for(const [i,r] of data.records.entries()){
  const section=r.sections.filter(s=>s.title==="वैदिक नक्षत्रसूक्त — मंत्रांश एवं भावार्थ");
  assert.equal(section.length,1);const s=section[0];assert.equal(s.status,"approved");assert.ok(s.sourceKeys.includes("vedicNakshatra"));assert.equal(s.verses.length,1);assert.ok(s.verses[0].reference.includes(refs[i]));assert.ok(s.verses[0].sanskrit&&s.verses[0].meaning);assert.ok(s.paragraphs[0].includes("सस्वर"));assert.match(s.verses[0].sanskrit,/[॒॑᳚]/);assert.ok(s.sourceKeys.includes("vedicAccentedExcerpt"));
 }
 const section=i=>data.records[i].sections.find(s=>s.title==="वैदिक नक्षत्रसूक्त — मंत्रांश एवं भावार्थ");
 assert.equal(data.records[10].deity,"भग");assert.equal(section(10).rows[1][1],"अर्यमा");assert.equal(data.records[11].deity,"अर्यमा");assert.equal(section(11).rows[1][1],"भग");assert.ok(data.commonSections.some(s=>s.title==="अभिजित — वैदिक मंत्रांश"&&s.verses[0].reference.includes("3.1.2.5")));
});

test("Narada Purana tree names, separate alternatives and plant identification for all 27",()=>{
 const names=["वृष","यमक","उडुम्बर","जम्बुक","खदिर","कृष्णप्लक्ष","वंश","पिप्पल","नाग","वट","पालाश","अक्ष","अरिष्ट","श्रीवृक्ष","अर्जुन","विकङ्कत","बकुल","विष्टि","सर्ज","वञ्जुल","पनस","अर्क","शमी","कदम्ब","चूत","पिचुमन्दक","मधु"];
 const alternatives={1:"धात्री / आमलक (आँवला)",17:"सरल (चीड़)"};
 for(const [i,r] of data.records.entries()){
 const ss=r.sections.filter(s=>s.title==="नक्षत्र वृक्ष — शास्त्रीय प्रमाण");assert.equal(ss.length,1);const s=ss[0];assert.equal(s.status,"approved");assert.ok(s.sourceKeys.includes("naradiyaVriksha"));assert.equal(s.rows[1][1],names[i]);assert.equal(s.rows[2][1],"नारदपुराण 56."+(204+Math.floor(i/4)));assert.ok(s.paragraphs.some(p=>p.startsWith("पहचान: ")));assert.ok(s.sourceKeys.includes("botanyNames"));
 if(alternatives[i]){assert.equal(s.rows[0][1],alternatives[i]);assert.ok(s.sourceKeys.includes("sharadaVriksha"));}else assert.ok(!s.rows.some(row=>row[0]==="वैकल्पिक ग्रंथ-मत का प्रमाण"));
 if([5,6].includes(i))assert.ok(!s.rows.some(row=>row[0]==="प्रचलित वैज्ञानिक पहचान"));
 }
 const tree=i=>data.records[i].sections.find(s=>s.title==="नक्षत्र वृक्ष — शास्त्रीय प्रमाण");assert.equal(tree(0).rows[0][1],"वृष (अडूसा / वासा)");assert.ok(tree(0).sourceKeys.includes("naradaSamhitaTree"));assert.ok(tree(15).rows[0][1].includes("कंटाई"));assert.ok(tree(19).rows[0][1].startsWith("अशोक (वञ्जुल"));assert.ok(!data.sources.vatikaBoard);
});

test("all 27 profiles have correct source-specific Vishaghati offsets and rotating nine Tara groups",()=>{
 const offsets=[50,24,30,40,14,21,30,20,32,30,20,18,21,20,14,14,10,14,56,24,20,10,10,18,16,24,30];
 for(const [i,r] of data.records.entries()){
  const v=r.sections.find(s=>s.title==="नक्षत्र विषघटी (वर्ज्य काल)");assert.equal(v.rows[0][1],offsets[i]+" घटी");assert.equal(v.rows[1][1],offsets[i]+" से "+(offsets[i]+4)+" घटी");
  const tara=r.sections.find(s=>s.title==="जन्म नक्षत्र से नवतारा चक्र");assert.equal(tara.rows.length,9);
  for(const [k,row] of tara.rows.entries())assert.deepEqual(row[1].split(" · "),[0,9,18].map(n=>data.records[(i+k+n)%27].name));
  assert.equal(new Set(tara.rows.flatMap(row=>row[1].split(" · "))).size,27);
  const g=r.sections.find(s=>s.title==="नक्षत्र गण्डान्त");assert.equal(Boolean(g),[0,8,9,17,18,26].includes(i));if(g)assert.equal(g.rows[1][1],[0,9,18].includes(i)?"0 से 2":"58 से 60");
 }
});

test("birth-shanti and Abhukta Mula remain distinct from ordinary nakshatra profiles",()=>{
 for(const [i,r] of data.records.entries()){
 const sh=r.sections.filter(s=>s.title==="जन्म गण्डान्त — पारम्परिक शान्ति परिचय");
 const ab=r.sections.filter(s=>s.title==="अभुक्तमूल — आचार्यों के भिन्न मत");
 assert.equal(sh.length,[0,8,9,17,18,26].includes(i)?1:0);
 assert.equal(ab.length,[17,18].includes(i)?1:0);
 if(ab.length){assert.equal(ab[0].rows.length,5);assert.ok(ab[0].sourceKeys.includes("abhuktaMuhurta"));}
 }
 const common=data.commonSections.find(s=>s.title==="जन्म नक्षत्र शान्ति — समय के शास्त्रीय विकल्प");assert.ok(common.verses[0].reference.includes("93.4"));assert.deepEqual(common.paragraphs,[]);assert.match(common.verses[0].meaning,/बारहवें दिन.*आठवें वर्ष/);
});

test("Jataka Parijata selected birth verses stay distinct from Brihat Jataka in all 27 profiles",()=>{for(const [i,r] of data.records.entries()){const sections=r.sections.filter(s=>s.title==="जातकपारिजात — अतिरिक्त जन्मफल");assert.equal(sections.length,1);const s=sections[0];assert.equal(s.status,i===18?"draft":"approved");assert.ok(s.sourceKeys.includes("jatakaParijataPrint"));assert.ok(s.verses[0].reference.includes("9."+(84+Math.floor(i/4))+" "));assert.ok(s.verses[0].sanskrit&&s.verses[0].meaning);assert.equal(r.birth.source,"jataka");assert.ok(s.sourceKeys.includes("jatakaParijataPrint"));}});

test("all 108 padas map to twelve Chandra navamsha descriptions, not independent pada predictions",()=>{const order=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुम्भ","मीन"];const lords=["मंगल","शुक्र","बुध","चन्द्रमा","सूर्य","बुध","शुक्र","मंगल","बृहस्पति","शनि","शनि","बृहस्पति"];let varg=0;for(const [i,r] of data.records.entries()){const s=r.sections.filter(s=>s.title==="चार चरण — चन्द्र नवांश के अनुसार शास्त्रीय विचार");assert.equal(s.length,1);assert.equal(s[0].rows.length,4);assert.ok(s[0].sourceKeys.includes("chandraNavamsha"));assert.ok(s[0].paragraphs.some(x=>x.includes("स्वतंत्र चरणफल नहीं")));for(const [j,p] of r.padas.entries()){const k=(i*4+j)%12;assert.equal(p.navamsha,order[k]);assert.ok(s[0].rows[j][1].includes(order[k]+" नवांश · स्वामी "+lords[k]));assert.ok(s[0].rows[j][1].includes("9."+(94+Math.floor(k/4))+", मुद्रित संस्करण"));assert.equal(s[0].rows[j][1].includes("वर्गोत्तम"),p.rashi===p.navamsha);if(p.rashi===p.navamsha)varg++;}}assert.equal(varg,12);});

test("all 27 Nakshatreshti contexts preserve Vedic order and separate ritual from birth astrology",()=>{const expected=[[5,54,"अश्विनीकुमार"],[5,55,"यम"],[4,27,"अग्नि"],[4,28,"प्रजापति"],[4,29,"सोम"],[4,30,"रुद्र"],[4,31,"अदिति"],[4,32,"बृहस्पति"],[4,33,"सर्प"],[4,34,"पितर"],[4,35,"अर्यमा"],[4,36,"भग"],[4,37,"सविता"],[4,38,"त्वष्टा"],[4,39,"वायु"],[4,40,"इन्द्राग्नी"],[5,42,"मित्र"],[5,43,"इन्द्र"],[5,44,"प्रजापति"],[5,45,"आपः (जल)"],[5,46,"विश्वेदेव"],[5,48,"विष्णु"],[5,49,"वसु"],[5,50,"वरुण एवं भेषज"],[5,51,"अज एकपाद"],[5,52,"अहिर्बुध्न्य"],[5,53,"पूषा"]];for(const [i,r] of data.records.entries()){const ss=r.sections.filter(s=>s.title==="वैदिक नक्षत्रेष्टि — यज्ञीय प्रसंग");assert.equal(ss.length,1);const s=ss[0];assert.equal(s.status,"approved");assert.ok(s.sourceKeys.includes("nakshatreshtiBrahmana"));assert.equal(s.rows[0][1],expected[i][2]);assert.ok(s.rows[2][1].includes("3.1."+expected[i][0]+", कण्डिका "+expected[i][1]));assert.ok(s.rows[1][1]);assert.ok(s.paragraphs[1].includes("श्रौत"));}assert.equal(data.records[18].deity,"निर्ऋति");assert.equal(data.records[10].deity,"भग");assert.equal(data.records[11].deity,"अर्यमा");assert.ok(data.commonSections.some(s=>s.title==="अभिजित — वैदिक नक्षत्रेष्टि प्रसंग"&&s.rows[2][1].includes("कण्डिका 47")));});

test("public source summaries avoid repeated editorial admonitions",()=>{const ss=[...data.records.flatMap(r=>r.sections),...data.commonSections];assert.equal(data.caution,"जन्मफल एवं कर्मविधान उद्धृत शास्त्रों के मतानुसार हैं।");const publicText=[...data.records.map(r=>r.birth.meaning),...ss.flatMap(s=>[...(s.paragraphs||[]),...(s.verses||[]).map(v=>v.meaning)])].join("\n");assert.doesNotMatch(publicText,/वैज्ञानिक गारंटी|फल की गारंटी|वास्तविक चरित्र, स्वास्थ्य या भविष्य|शिशु की सामान्य देखभाल|किसी व्यक्ति का रोग निर्धारित नहीं|आर्थिक सफलता का आश्वासन/);for(const r of data.records){assert.ok(r.sections.some(s=>s.title==="नक्षत्र वृक्ष — शास्त्रीय प्रमाण"&&s.paragraphs.some(p=>p.startsWith("पहचान: "))));}});

test("28 full Vedic transcription drafts have eight mantra clauses and stay unpublished pending accent audit",()=>{const drafts=[...data.records.map(r=>r.sections.find(s=>s.title==="वैदिक नक्षत्रसूक्त — सम्पूर्ण नक्षत्रवार स्वरयुक्त पाठ")),data.commonSections.find(s=>s.title==="अभिजित — सम्पूर्ण स्वरयुक्त मंत्र")];assert.equal(drafts.length,28);for(const s of drafts){assert.equal(s.status,"draft");assert.equal(s.verses[0].sanskrit.split("।").filter(v=>v.trim()).length,8);assert.match(s.verses[0].sanskrit,/[॒॑᳚]/);assert.ok(s.sourceKeys.includes("vedicFullDraft"));}});

test("reviewed full mantra drafts retain witness-specific readings and continuous numbering",()=>{const refs=["22–23","23","1","1–2","2–3","3–4","4","5","5–6","6–7","7–8","8","9","9–10","10–11","11–12","13","13–14","14–15","15–16","16","17–18","18–19","19–20","20","21","21–22"];const full=i=>data.records[i].sections.find(s=>s.title==="वैदिक नक्षत्रसूक्त — सम्पूर्ण नक्षत्रवार स्वरयुक्त पाठ");for(let i=0;i<27;i++){const s=full(i);assert.equal(s.status,"draft");assert.equal(s.review.continuousKandika,refs[i]);assert.equal(s.review.checkedClauses,8);assert.equal(s.review.status,"single-accented-witness-reviewed");}assert.match(full(0).verses[0].sanskrit,/शुभ॒ङ्गमि॑ष्ठौ/);assert.match(full(18).verses[0].sanskrit,/प्र॒जायै॑/);assert.ok(full(22).verses[0].sanskrit.includes("सं॒व॒थ्स॒रीण॑म॒मृतꣴ॑"));assert.equal(data.commonSections.find(s=>s.title==="अभिजित — सम्पूर्ण स्वरयुक्त मंत्र").review.continuousKandika,"17");});

test("printed Jataka Parijata edition corrects digital number and opposite readings",()=>{const section=i=>data.records[i].sections.find(s=>s.title==="जातकपारिजात — अतिरिक्त जन्मफल");assert.match(section(9).verses[0].sanskrit,/^कामी/);assert.match(section(19).verses[0].sanskrit,/(?:अविकारचरित|ऽविकारचरित)/);assert.equal(section(18).status,"draft");assert.match(section(0).verses[0].reference,/9\.84.*9\.85/);assert.match(section(26).verses[0].reference,/9\.90.*9\.91/);});

test("published source text is concise, with no repeated advisory paragraph before Shanti verse",()=>{const s=data.commonSections.find(x=>x.title==="जन्म नक्षत्र शान्ति — समय के शास्त्रीय विकल्प");assert.deepEqual(s.paragraphs,[]);assert.match(s.verses[0].meaning,/बारहवें दिन.*आठवें वर्ष/);const text=[...data.records.map(x=>x.birth.meaning),...[...data.records.flatMap(x=>x.sections),...data.commonSections].filter(x=>x.status==="approved").flatMap(x=>[...(x.paragraphs||[]),...(x.verses||[]).map(v=>v.meaning)])].join("\n");assert.doesNotMatch(text,/वैज्ञानिक गारंटी|फल की गारंटी|शिशु की सामान्य देखभाल|यह पृष्ठ कोई व्यक्तिगत शान्ति|स्वास्थ्य का निष्कर्ष|किसी व्यक्ति पर आरोप|परिवार यदि धार्मिक शान्ति/);});

test("selected accent-witness variants remain separate from the base transcription and unpublished",()=>{const all=[...data.records.flatMap(r=>r.sections),...data.commonSections];const compared=all.filter(s=>s.review?.parallelWitness);assert.equal(compared.length,9);for(const s of compared){assert.equal(s.status,"draft");const w=s.review.parallelWitness;assert.ok(s.sourceKeys.includes(w.sourceKey));assert.equal(w.status,"selected-variant-compared");for(const v of w.variants){assert.ok(s.verses[0].sanskrit.includes(v.baseReading));assert.notEqual(v.baseReading,v.parallelReading);assert.match(v.reference,/तैत्तिरीय ब्राह्मण 3\.1\.[12]\./);}}});

test("Revati includes both printed Jataka Parijata 9.90 lines supporting its Hindi meaning",()=>{const v=data.records[26].sections.find(s=>s.title==="जातकपारिजात — अतिरिक्त जन्मफल").verses[0];assert.match(v.sanskrit,/रेवत्यामुरुलाञ्छनोपगततनुः कामातुरः सुन्दरो/);assert.match(v.sanskrit,/मन्त्री पुत्रकलत्रमित्रसहितो जातः स्थिरः श्रीरतः/);assert.match(v.meaning,/बड़ा चिह्न.*कामातुरता.*सुन्दरता/);});

test("every published nakshatra-specific card identifies the selected nakshatra in its body",()=>{
 for(const r of data.records){
  const name=r.name+" नक्षत्र";
  assert.ok(r.birth.meaning.includes(name),r.name+" birth meaning");
  for(const s of r.sections.filter(s=>s.status==="approved")){
   const body=[...(s.paragraphs||[]),...(s.verses||[]).map(v=>v.meaning)];
   assert.ok(body.some(p=>p.includes(name)),r.name+" / "+s.title);
  }
 }
 for(const s of data.commonSections.filter(s=>s.status==="approved"&&s.title.startsWith("अभिजित"))){
  const body=[...(s.paragraphs||[]),...(s.verses||[]).map(v=>v.meaning)];
  assert.ok(body.some(p=>p.includes("अभिजित नक्षत्र")),s.title);
 }
});


test("ghati minute equivalents are nominal and preserve proportional calculation",()=>{for(const r of data.records){const v=r.sections.find(s=>s.title==="नक्षत्र विषघटी (वर्ज्य काल)");const n=parseInt(v.rows[0][1]);assert.ok(v.paragraphs.some(p=>p.includes("आरम्भ "+n*24+" मिनट")&&p.includes("समाप्ति "+(n+4)*24+" मिनट")&&p.includes("96 मिनट")&&p.includes("अनुपात")));const g=r.sections.find(s=>s.title==="नक्षत्र गण्डान्त");if(g)assert.ok(g.paragraphs.some(p=>p.includes("48 मिनट")&&p.includes("अनुपात")));}});

test("published accented excerpts consist of reviewed source clauses; full texts stay draft",()=>{const pairs=[...data.records.map(r=>[r.sections.find(s=>s.title==="वैदिक नक्षत्रसूक्त — मंत्रांश एवं भावार्थ"),r.sections.find(s=>s.title.includes("सम्पूर्ण नक्षत्रवार"))]),[data.commonSections.find(s=>s.title==="अभिजित — वैदिक मंत्रांश"),data.commonSections.find(s=>s.title==="अभिजित — सम्पूर्ण स्वरयुक्त मंत्र")]];assert.equal(pairs.length,28);for(const [s,f] of pairs){assert.equal(f.status,"draft");assert.equal(s.status,"approved");assert.ok(s.sourceKeys.includes("vedicAccentedExcerpt"));const clauses=f.verses[0].sanskrit.split("।").map(v=>v.trim()).filter(Boolean);for(const v of s.verses[0].sanskrit.split("।").map(v=>v.trim()).filter(Boolean))assert.ok(clauses.includes(v));assert.match(s.verses[0].sanskrit,/[॒॑᳚]/);}});


test("all 28 published Vedic excerpts have Roman transliteration preserving each accent and Hindi meaning",()=>{
 const all=[...data.records.map(r=>r.sections.find(s=>s.title==="वैदिक नक्षत्रसूक्त — मंत्रांश एवं भावार्थ")),data.commonSections.find(s=>s.title==="अभिजित — वैदिक मंत्रांश")];
 assert.equal(all.length,28);
 for(const s of all){
  const rows=s.rows.filter(r=>r[0]==="Roman लिप्यंतरण (IAST + वैदिक स्वर)");assert.equal(rows.length,1);
  const roman=rows[0][1],original=s.verses[0].sanskrit;
  assert.match(roman,/[a-z]/);assert.doesNotMatch(roman,/[\u0900-\u097f]/);assert.match(s.verses[0].meaning,/[\u0900-\u097f]/);
  const accents=t=>[...t].filter(c=>/[॒॑᳚\u030d\u0331\u030e]/.test(c));
  const map={"॑":"\u030d","॒":"\u0331","᳚":"\u030e"};
  assert.deepEqual(accents(roman),accents(original).map(c=>map[c]));
  assert.equal(roman.split("|").length,original.split("।").length);
 }
 assert.equal(all[0].rows.at(-1)[1],"tada̱śvinā̍vaśva̱yujopa̍yātām | śubha̱ṅgami̍ṣṭhau su̱yame̍bhi̱raśvaiḥ̎ |");
 assert.equal(all[14].rows.at(-1)[1],"vā̱yurnakṣa̍trama̱bhye̍ti̱ niṣṭyā̎m | ti̱gmaśṛ̍ṅgo vṛṣa̱bho roru̍vāṇaḥ |");
});
