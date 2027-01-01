import test from "node:test";
import assert from "node:assert/strict";
import fixture from "./phaladeepika-1950-ch26-vedha.json" with { type: "json" };
import {evaluateMoonVedha, moonRelativeHouse} from "./moon-vedha-research.mjs";

const grahas = Object.keys(fixture.grahas);
const sign = (moon, house) => ((moon + house - 2) % 12) + 1;
const at = (moon, house) => Object.fromEntries(grahas.map(g => [g,sign(moon,house)]));
const result = (moon, placements, graha) =>
  evaluateMoonVedha(moon,placements).results.find(r=>r.graha===graha);

test("research evaluator covers every 7 × 12 × 12 transit placement", () => {
  let count=0;
  for(let moon=1;moon<=12;moon++) for(let house=1;house<=12;house++) {
    const evaluated=evaluateMoonVedha(moon,at(moon,house));
    assert.equal(evaluated.status,"research-only-not-production-approved");
    for(const row of evaluated.results) {
      const datum=fixture.grahas[row.graha];
      assert.equal(row.moonRelativeHouse,house);
      assert.equal(row.auspiciousHouse,datum.auspiciousTransitHouses.includes(house));
      const expected=!row.auspiciousHouse?"not-listed"
        : row.graha==="Mercury"&&house===11?"insufficient-evidence":"unobstructed";
      assert.equal(row.status,expected);
      count++;
    }
  }
  assert.equal(count,1008);
});

test("all 420 resolved pair placements and every other graha's obstruction/exemption", () => {
  let count=0, exceptional=0;
  for(let moon=1;moon<=12;moon++) for(const graha of grahas) for(const pair of fixture.grahas[graha].vedhaPairs) {
    const placements=at(moon,pair.goodHouse);
    const clean=result(moon,placements,graha);
    assert.equal(clean.vedhaHouse,pair.vedhaHouse);
    assert.equal(clean.status,"unobstructed");
    for(const other of grahas.filter(g=>g!==graha)) {
      const withOther={...placements,[other]:sign(moon,pair.vedhaHouse)};
      const exempt=fixture.exceptions.some(x=>x.blockedGraha===graha&&x.obstructingGraha===other);
      const row=result(moon,withOther,graha);
      assert.equal(row.status,exempt?"exception":"obstructed");
      assert.deepEqual(row.blockers,exempt?[]:[other]);
      assert.deepEqual(row.exceptions,exempt?[other]:[]);
      if(exempt) exceptional++;
      count++;
    }
  }
  assert.equal(count,2520);
  assert.equal(exceptional,216);
});

test("exempt occupant never masks a separate genuine blocker", () => {
  for(let moon=1;moon<=12;moon++) for(const x of fixture.exceptions) {
    const pair=fixture.grahas[x.blockedGraha].vedhaPairs[0];
    const placements=at(moon,pair.goodHouse);
    const blocker=grahas.find(g=>g!==x.blockedGraha&&g!==x.obstructingGraha);
    placements[x.obstructingGraha]=sign(moon,pair.vedhaHouse);
    placements[blocker]=sign(moon,pair.vedhaHouse);
    const row=result(moon,placements,x.blockedGraha);
    assert.equal(row.status,"obstructed");
    assert.deepEqual(row.blockers,[blocker]);
    assert.deepEqual(row.exceptions,[x.obstructingGraha]);
  }
});

test("missing potentially blocking placement is unknown, not a favorable result", () => {
  const sun={...at(1,3),Moon:null};
  const missingMoon=result(1,sun,"Sun");
  assert.equal(missingMoon.status,"insufficient-evidence");
  assert.deepEqual(missingMoon.missingPotentialBlockers,["Moon"]);
  assert.equal(result(1,{...sun,Mars:9},"Sun").status,"obstructed");
  assert.equal(result(1,{...at(1,3),Saturn:null},"Sun").status,"unobstructed");
  assert.equal(result(1,{...at(1,3),Sun:null},"Sun").reason,"missing-subject-placement");
  assert.ok(evaluateMoonVedha(1,{}).results.every(r=>r.status==="insufficient-evidence"));
  const inherited=Object.create(at(1,3));
  assert.ok(evaluateMoonVedha(1,inherited).results.every(r=>r.status==="insufficient-evidence"));
});

test("Mercury 11th keeps unresolved pair even if all placements available", () => {
  for(let moon=1;moon<=12;moon++) {
    for(const occupantHouse of [11,12,3]) {
      const placements={...at(moon,occupantHouse),Mercury:sign(moon,11)};
      const row=result(moon,placements,"Mercury");
      assert.equal(row.auspiciousHouse,true);
      assert.equal(row.vedhaHouse,null);
      assert.equal(row.status,"insufficient-evidence");
      assert.equal(row.reason,"unresolved-26.6-pair");
    }
  }
});

test("unsupported nodes, invalid types and invalid rashi rejected; outputs are independent", () => {
  for(const invalid of [null,false,0,13,1.5,"1",NaN,Infinity]) {
    assert.throws(()=>moonRelativeHouse(invalid,1),RangeError);
    if(invalid!==null) assert.throws(()=>evaluateMoonVedha(1,{Sun:invalid}),RangeError);
  }
  for(const invalid of [null,false,[],42]) assert.throws(()=>evaluateMoonVedha(1,invalid),TypeError);
  assert.throws(()=>evaluateMoonVedha(1,{Rahu:4}),RangeError);
  const row=result(1,{...at(1,3),Moon:9},"Sun");
  row.blockers.push("Venus");
  assert.deepEqual(result(1,{...at(1,3),Moon:9},"Sun").blockers,["Moon"]);
});
