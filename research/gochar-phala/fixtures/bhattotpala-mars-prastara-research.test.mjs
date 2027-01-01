import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyBhattotpalaMarsContributor, evaluateBhattotpalaMarsPrastara,
  bhattotpalaMarsNatalUpachaya } from './bhattotpala-mars-prastara-research.mjs';

const natal = { Sun: 1, Moon: 2, Mars: 10, Mercury: 2, Jupiter: 4, Venus: 12, Saturn: 7, Lagna: 12 };
const expected = [
  [3,5,0,-2], [3,5,0,-2], [3,5,0,-2], [4,4,0,0],
  [5,3,0,2], [2,6,0,-4], [5,3,0,2], [1,7,0,-6],
  [2,6,0,-4], [5,3,0,2], [3,4,1,-1], [3,5,0,-2],
];
const compact = ({ bindus, rekhas, neutral, net }) => [bindus, rekhas, neutral, net];
test('all twelve signs reproduce the printed worked example, pp.231–232', () => {
  const result = evaluateBhattotpalaMarsPrastara(natal);
  assert.equal(result.status, 'research-only-not-production-approved');
  assert.deepEqual(result.rows.map(compact), expected);
  assert.equal(result.rows[10].contributors.Moon, 'neutral');
  assert.equal(result.rows[10].denominator, 8);
  assert.equal(result.rows[3].neutral, 0);
});
test('all 1152 contributor/natal/target combinations against independent relative-house vectors', () => {
  // + = bindu, - = rekha, 0 = explicitly neutral. House order 1..12.
  const patterns = {
    Sun: '--+-++---++-', Moon: '--+--+---0+-', Mars: '++-+--++-++-',
    Mercury: '--+-++----+-', Jupiter: '-----+---+++',
    Venus: '-----+-+--++', Saturn: '+--+--+++++-',
    Lagna: '+-+--+---++-',
  };
  for (const [contributor, pattern] of Object.entries(patterns)) {
    assert.equal(pattern.length, 12);
    for (let origin=1; origin<=12; origin++) for (let house=1; house<=12; house++) {
      const target = (origin + house - 2) % 12 + 1;
      const expected = { '+':'bindu', '-':'rekha', '0':'neutral' }[pattern[house-1]];
      assert.equal(classifyBhattotpalaMarsContributor(contributor, origin, target), expected,
        contributor + ' origin ' + origin + ' house ' + house);
    }
  }
});
test('all rotations preserve the 96 slots and exact eighth denominator', () => {
  for (let shift=0; shift<12; shift++) {
    const rotated=Object.fromEntries(Object.entries(natal).map(([k,v])=>[k,(v+shift-1)%12+1]));
    const {rows}=evaluateBhattotpalaMarsPrastara(rotated);
    for (let i=0;i<12;i++) {
      const row=rows[(i+shift)%12];
      assert.deepEqual(compact(row), expected[i]);
      assert.equal(row.bindus + row.rekhas + row.neutral, 8);
      assert.equal(row.denominator, 8);
    }
    assert.deepEqual(rows.reduce((s,r)=>[s[0]+r.bindus,s[1]+r.rekhas,s[2]+r.neutral],[0,0,0]), [39,56,1]);
  }
});
test('natal upachaya alternatives are not combined or prioritised', () => {
  assert.deepEqual(bhattotpalaMarsNatalUpachaya(natal), {
    Lagna:{house:11,upachaya:true}, Moon:{house:9,upachaya:false}
  });
  assert.deepEqual(bhattotpalaMarsNatalUpachaya({...natal,Lagna:10,Moon:1}), {
    Lagna:{house:1,upachaya:false}, Moon:{house:10,upachaya:true}
  });
});
test('invalid, missing, inherited or additional inputs never become neutral', () => {
  for (const bad of [null, [], {}, {...natal,Moon:0}, {...natal,Moon:13}, {...natal,Moon:2.5},
    {...natal,Moon:'2'}, {...natal,Rahu:2}, Object.create(natal)]) {
    assert.throws(()=>evaluateBhattotpalaMarsPrastara(bad));
    assert.throws(()=>bhattotpalaMarsNatalUpachaya(bad));
  }
  assert.throws(()=>classifyBhattotpalaMarsContributor('Rahu',2,11));
  assert.throws(()=>classifyBhattotpalaMarsContributor(['Moon'],2,11));
  assert.throws(()=>classifyBhattotpalaMarsContributor('Moon',2,0));
});
