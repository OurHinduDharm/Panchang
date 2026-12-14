import test from "node:test";
import assert from "node:assert/strict";
import {tradeDecision,tradeCompositeIntervals} from "../muhurta-trade-composite.mjs";
const sellChart={sun:{house:3,nature:"malefic"},moon:{house:4,nature:"benefic"},mars:{house:6,nature:"malefic"},mercury:{house:7,nature:"benefic"},jupiter:{house:9,nature:"benefic"},venus:{house:10,nature:"benefic"},saturn:{house:11,nature:"malefic"},rahu:{house:3,nature:"malefic"},ketu:{house:9,nature:"malefic"}};
const sale={activity:"sell",saleProfile:"nss-2016-eight-grahas",nakshatra:1,tithi:2,weekday:2,lagna:1,grahas:sellChart};
test("MC 2.16 purchase, sale separate from shop",()=>{
 for(let n=0;n<27;n++){
  const r=tradeDecision({...sale,activity:"buy",nakshatra:n});
  assert.equal(r.status==="matched",[0,13,14,21,23,26].includes(n));
 }
 assert.equal(tradeDecision(sale).status,"matched");
 assert.ok(tradeDecision({...sale,tithi:3}).failed.includes("rikta-tithi"));
 assert.ok(tradeDecision({...sale,lagna:11}).failed.includes("aquarius-lagna"));
 assert.equal(tradeDecision({...sale,grahas:null}).status,"unavailable");
 assert.ok(tradeDecision({...sale,grahas:{...sellChart,sun:{house:8,nature:"malefic"}}}).failed.includes("malefics-3-6-11"));
});
const shopChart={...sellChart,moon:{house:1,nature:"benefic"},venus:{house:1,nature:"benefic"},mercury:{house:2,nature:"benefic"},jupiter:{house:10,nature:"benefic"}};
const shop={...sale,activity:"shop",nakshatra:0,weekday:1,grahas:shopChart,abhijit:false};
test("shop explicit rules, no missing-planet approval",()=>{
 assert.equal(tradeDecision(shop).status,"matched");
 assert.ok(tradeDecision({...shop,weekday:2}).failed.includes("tuesday"));
 assert.ok(tradeDecision({...shop,grahas:{...shopChart,moon:{house:4,nature:"benefic"}}}).failed.includes("moon-venus-lagna"));
 assert.ok(tradeDecision({...shop,grahas:{...shopChart,rahu:{house:12,nature:"malefic"},ketu:{house:6,nature:"malefic"}}}).failed.includes("malefics-not-8-12"));
 assert.equal(tradeDecision({...shop,nakshatra:1,abhijit:null}).status,"unavailable");
 assert.ok(tradeDecision({...shop,grahas:{...shopChart,jupiter:{house:4,nature:"benefic"}}}).failed.includes("remaining-benefics-2-10-11"));
});
test("exact chart boundary and no invented gap",()=>{
 const panchanga=[{start:0,end:1000,nakshatra:1,tithi:2,lagna:1}];
 const charts=[{start:0,end:400,grahas:sellChart},{start:400,end:1000,grahas:{...sellChart,sun:{house:8,nature:"malefic"}}}];
 const r=tradeCompositeIntervals({activity:"sell",saleProfile:"nss-2016-eight-grahas",start:0,end:1000,weekday:2,panchanga,charts});
 assert.deepEqual(r.windows,[{start:0,end:400}]);
 assert.equal(tradeCompositeIntervals({activity:"sell",saleProfile:"nss-2016-eight-grahas",start:0,end:1000,weekday:2,panchanga,charts:[{...charts[0],end:399},charts[1]]}).status,"unavailable");
});

test("explicit source scope, realistic opposite nodes, and sale-specific good tithis",()=>{
 assert.equal(tradeDecision({...sale,saleProfile:null}).status,"unavailable");
 assert.equal(tradeDecision({...sale,saleProfile:"strict-nine-graha-research"}).status,"not-matched");
 assert.ok(tradeDecision({...sale,grahas:{...sellChart,ketu:{house:6,nature:"malefic"}}}).missing.includes("node-opposition-whole-sign"));
 for(let t=0;t<30;t++)assert.equal(tradeDecision({...sale,tithi:t}).failed.includes("sale-source-tithi"),![1,2,3,5,7,10,11,13].includes(t%15+1));
});

test("malformed boundary rows fail closed without throwing",()=>{
 const p={start:0,end:1000,nakshatra:1,tithi:2,lagna:1};
 const c={start:0,end:1000,grahas:sellChart};
 const input={activity:"sell",saleProfile:"nss-2016-eight-grahas",start:0,end:1000,weekday:2,panchanga:[p],charts:[c]};
 for(const key of ["panchanga","charts"]){
  for(const bad of [[null],[null,key==="panchanga"?p:c],[key==="panchanga"?p:c,null]]){
   assert.deepEqual(tradeCompositeIntervals({...input,[key]:bad}),{status:"unavailable",rows:[],windows:[]});
  }
 }
});
