import test from "node:test";
import assert from "node:assert/strict";
import {publicReferenceUrl} from "../public-reference-links.mjs";
import {getShastriyaDetails,getShastriyaSourceGroups} from "../panchang-shastriya-details.mjs";

test("excluded and unknown source hosts are never public links",()=>{
 for(const url of ["https://whm.cdsharma.in/dharma-nirnay","https://vedicpupil.in/library","https://www.drikpanchang.com/dwadashi/","https://jainqq.org/explore/002342/462","https://www.jainqq.org/a","https://sanskritdocuments.org/doc_z_misc_sociology_astrology/brihajjAtakam.html","https://www.sanskritdocuments.org/a","https://jainelibrary.org/a","https://private.example.org/a","https://sa.wikisource.org.evil.example/a","https://user@sa.wikisource.org/a","javascript:alert(1)"])assert.equal(publicReferenceUrl(url),"",url);
 for(const host of ["sa.wikisource.org","vishvasa.github.io","archive.org","www.transliteral.org","ourhindudharm.blogspot.com"])assert.ok(publicReferenceUrl("https://"+host+"/a"));
});
test("first-party Blogger page references deep-link to the main content",()=>{
 assert.equal(publicReferenceUrl("https://ourhindudharm.blogspot.com/p/panchang-today.html?m=1"),"https://ourhindudharm.blogspot.com/p/panchang-today.html?m=1#ohd-content");
 assert.equal(publicReferenceUrl("https://ourhindudharm.blogspot.com/p/shubh-muhurat.html#special-punya-kaal"),"https://ourhindudharm.blogspot.com/p/shubh-muhurat.html#special-punya-kaal");
 assert.equal(publicReferenceUrl("https://ourhindudharm.blogspot.com/2022/10/About-Grahan-mantra-purashcharan.html"),"https://ourhindudharm.blogspot.com/2022/10/About-Grahan-mantra-purashcharan.html#ohd-content");
 assert.equal(publicReferenceUrl("https://vishvasa.github.io/a"),"https://vishvasa.github.io/a");
});

test("first-party Blogger page references deep-link to the main content",()=>{
 assert.equal(publicReferenceUrl("https://ourhindudharm.blogspot.com/p/panchang-today.html?m=1"),"https://ourhindudharm.blogspot.com/p/panchang-today.html?m=1#ohd-content");
 assert.equal(publicReferenceUrl("https://ourhindudharm.blogspot.com/p/shubh-muhurat.html#special-punya-kaal"),"https://ourhindudharm.blogspot.com/p/shubh-muhurat.html#special-punya-kaal");
 assert.equal(publicReferenceUrl("https://ourhindudharm.blogspot.com/2022/10/About-Grahan-mantra-purashcharan.html"),"https://ourhindudharm.blogspot.com/2022/10/About-Grahan-mantra-purashcharan.html#ohd-content");
 assert.equal(publicReferenceUrl("https://vishvasa.github.io/a"),"https://vishvasa.github.io/a");
});

test("citation labels survive filtered links",()=>{
 const citations=getShastriyaSourceGroups({source:"निर्णयसिन्धु, तृतीय परिच्छेद",url:"https://whm.cdsharma.in/dharma-nirnay",additionalSources:[{label:"बृहत्संहिता, नक्षत्रकर्मगुण 98.4–5",url:"https://vedicpupil.in/hi/library/books/brihat-samhita/chapter-98"}]});
 assert.equal(citations.length,2);
 for(const c of citations){assert.equal(c.url,null);assert.ok(c.references.length);}
});
test("live Panchang Gyan citation data retains primary titles and omits commercial links",()=>{
 for(const [kind,name,paksha] of [["vara","मंगलवार"],["tithi","अमावस्या","कृष्ण पक्ष"],["nakshatra","अश्विनी"]]){
  const details=getShastriyaDetails(kind,name,paksha);
  const groups=getShastriyaSourceGroups(details);
  assert.ok(groups.length);
  for(const c of groups)if(c.url)assert.ok(publicReferenceUrl(c.url));
 }
});
