import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {getShastriyaDetails,getGyanTone} from "../panchang-shastriya-details.mjs";

test("both muhurta cards provide concise guidance for every visible period",()=>{
  const expected={
    "शुभ-अशुभ समय":["अभिजीत मुहूर्त","राहुकाल","यमगण्ड","अमृत काल","वर्ज्यम्","गुलिक काल"],
    "विशेष मुहूर्त":["ब्रह्म मुहूर्त","प्रातः संध्या","मध्याह्न संध्या","विजय मुहूर्त","गोधूलि मुहूर्त","सायं संध्या","निशीथ काल","दुर्मुहूर्त"]
  };
  const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
  for(const [name,labels] of Object.entries(expected)){
    const guide=getShastriyaDetails("muhurta-card",name);
    assert.deepEqual(guide.rows.map(row=>row[0]),labels);
    assert.ok(guide.rows.every(row=>typeof row[1]==="string"&&row[1].length>15));
    assert.equal(getGyanTone("muhurta-card",name).tone,"neutral");
    assert.equal(app.split('renderShastriyaDisclosure("muhurta-card","'+name+'","'+name+'")').length,2);
    guide.rows[0][1]="changed";
    assert.notEqual(getShastriyaDetails("muhurta-card",name).rows[0][1],"changed");
  }
  assert.equal(getShastriyaDetails("muhurta-card","toString"),null);
  assert.equal(getShastriyaDetails("muhurta-card","unknown"),null);
});
