import test from "node:test";
import assert from "node:assert/strict";
import {getShastriyaDetails} from "../panchang-shastriya-details.mjs";

const tithis=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी"];
// Brahmavaivarta Purana, Brahma Khanda 27.21, 29–35; verify each public row, not merely the array.
const foods=["कूष्माण्ड","बृहती","पटोल","मूलक","बिल्व","निम्ब","तालफल","नारिकेल","तुम्बी","कलम्बिका","शिम्बी","पूतिका","वार्ताकी","माष","मांस"];

for(const paksha of ["शुक्ल पक्ष","कृष्ण पक्ष"]){
  test(paksha+" — all fifteen food prohibitions are unambiguous",()=>{
    const last=paksha==="शुक्ल पक्ष"?"पूर्णिमा":"अमावस्या";
    for(const [i,name] of [...tithis,last].entries()){
      const details=getShastriyaDetails("tithi",name,paksha);
      const rows=details.rows.filter(([label])=>label.startsWith("आहार-"));
      assert.equal(rows.length,1,name);
      const [[label,body]]=rows;
      assert.equal(label,"आहार-वर्ज्यता",name);
      assert.ok(body.includes(foods[i]),name);
      assert.match(body,/का सेवन निषिद्ध है।/,name);
      if(i===1){
        assert.match(body,/भूलवश सेवन हो जाए तो श्रीहरि का स्मरण करें।/);
        assert.doesNotMatch(body,/सेवन के साथ/);
      }else{
        assert.doesNotMatch(body,/हरि का स्मरण/);
      }
      if(i===14){
        assert.ok(body.includes(last));
        assert.ok(!body.includes(last==="पूर्णिमा"?"अमावस्या":"पूर्णिमा"));
        assert.match(body,/गृहस्थों के लिए/);
      }
      assert.ok(details.additionalSources.some(s=>s.label.includes("ब्रह्मवैवर्तपुराण")),name);
    }
  });
}

test("Kali Nityas follow Krishna-paksha sequence only, with primary source and lineage scope",()=>{
  const expected=["काली","कपालिनी","कुल्ला","कुरुकुल्ला","विरोधिनी","विप्रचित्ता","उग्रा","उग्रप्रभा","दीप्ता","नीला","घना","बलाका","मात्रा","मुद्रा","मिता"];
  const sri=["कामेश्वरी","भगमालिनी","नित्यक्लिन्ना","भेरुण्डा","वह्निवासिनी","महावज्रेश्वरी","शिवदूती","त्वरिता","कुलसुन्दरी","नित्या","नीलपताका","विजया","सर्वमङ्गला","ज्वालामालिनी","चित्रा"];
  for(const paksha of ["शुक्ल पक्ष","कृष्ण पक्ष"]){
    const dark=paksha==="कृष्ण पक्ष";
    for(const [i,name] of [...tithis,dark?"अमावस्या":"पूर्णिमा"].entries()){
      const details=getShastriyaDetails("tithi",name,paksha);
      const kali=details.rows.filter(([label])=>label==="कालीकुल की तिथि-नित्या");
      const sriIndex=details.rows.findIndex(([label])=>label==="श्रीविद्या की तिथि-नित्या");
      assert.ok(details.rows[sriIndex][1].startsWith(sri[dark?14-i:i]+" — "));
      assert.equal(kali.length,dark?1:0);
      assert.equal(details.additionalSources.some(s=>s.label.includes("शक्तिसंगम तन्त्र")),dark);
      if(dark){
        assert.equal(details.rows[sriIndex+1],kali[0]);
        assert.ok(kali[0][1].startsWith(expected[i]+" — "));
        assert.match(kali[0][1],/गुरु-सम्प्रदाय/);
      }
    }
  }
});
