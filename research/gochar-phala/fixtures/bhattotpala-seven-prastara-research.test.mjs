import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAHAS, CONTRIBUTORS, classifyBhattotpalaContributor, evaluateBhattotpalaPrastara } from './bhattotpala-seven-prastara-research.mjs';
import { evaluateBhattotpalaMarsPrastara } from './bhattotpala-mars-prastara-research.mjs';
// Scan-transcription expectations in fixed contributor order; +/-/0 = bindu/rekha/neutral.
const patterns = {
  Sun: '++-+--+++++- --+--+---++- ++-+--+++++- --+-++--++++ ----++--+-+- -----++----+ ++-+--+++++- --++-+---+++',
  Moon: '--+--+++-++- +-+--++--++- -++-++--+++- +-+++-++-++- +--+--++-+++ --+++-+-+++- --+-++----+- --+--+---++-',
  Mars: '--+-++---++- --+--+---0+- ++-+--++-++- --+-++----+- -----+---+++ -----+-+--++ +--+--+++++- +-+--+---++-',
  Mercury: '----++--+-++ -+-+-+-+-++- ++-+--+++++- +-+-++--++++ -----+-+--++ +++++--++-+- ++-+--+++++- ++-+-+-+-++-',
  Jupiter: '++++--+++++- -+--+-+-+-+- ++-+--++-++- ++-+++--+++- ++++--++-++- -+--++--+++- --+-++-----+ ++-++++-+++-',
  Venus: '-------+--++ +++++--++-++ --+-++--+-++ --+-++--+-+- ----+--++++- +++++--++++- --+++--++++- +++++--++-+-',
  Saturn: '++-+--++-++- --+--+----+- --+-++---+++ -----+-+++++ ----++----++ -----+----++ --+-++----+- +-++-+---++-',
};
const natal = { Sun:1, Moon:2, Mars:10, Mercury:2, Jupiter:4, Venus:12, Saturn:7, Lagna:12 };
const totals = { Sun:48, Moon:49, Mars:39, Mercury:54, Jupiter:56, Venus:52, Saturn:39 };
test('all 8,064 relative placements match complete 672-cell source table', () => {
  assert.deepEqual(GRAHAS,Object.keys(patterns));
  assert.deepEqual(CONTRIBUTORS,['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Lagna']);
  let cases=0, neutral=0;
  for (const [graha, vector] of Object.entries(patterns)) {
    const masks=vector.split(' ');
    assert.equal(masks.length,8);
    for (const [i,mask] of masks.entries()) {
      assert.match(mask,/^[+0-]{12}$/);
      for (let origin=1; origin<=12; origin++) for (let house=1; house<=12; house++) {
        const target=(origin+house-2)%12+1;
        const expected={'+':'bindu','-':'rekha','0':'neutral'}[mask[house-1]];
        assert.equal(classifyBhattotpalaContributor(graha,CONTRIBUTORS[i],origin,target),expected,
          graha+' '+CONTRIBUTORS[i]+' '+origin+' '+house);
        cases++; if(expected==='neutral')neutral++;
      }
    }
  }
  assert.equal(cases,8064);assert.equal(neutral,12);
});
test('each of twelve rotations preserves source totals, net and eighth denominator', () => {
  const base=evaluateBhattotpalaPrastara(natal);
  assert.equal(base.status,'research-only-not-production-approved');
  for(let shift=0;shift<12;shift++) {
    const input=Object.fromEntries(Object.entries(natal).map(([k,v])=>[k,(v+shift-1)%12+1]));
    const {planets}=evaluateBhattotpalaPrastara(input);
    const grand=[0,0,0];
    for(const [graha,rows] of Object.entries(planets)) {
      const subtotal=[0,0,0];
      for(let i=0;i<12;i++) {
        const {rashi, ...row}=rows[(i+shift)%12];
        const {rashi:oldRashi, ...original}=base.planets[graha][i];
        assert.equal(rashi,(oldRashi+shift-1)%12+1);
        assert.deepEqual(row,original);
        assert.equal(row.bindus+row.rekhas+row.neutral,8);
        assert.equal(row.net,row.bindus-row.rekhas);
        assert.equal(row.denominator,8);
        [row.bindus,row.rekhas,row.neutral].forEach((n,j)=>subtotal[j]+=n);
      }
      const neutral=graha==='Mars'?1:0;
      assert.deepEqual(subtotal,[totals[graha],96-totals[graha]-neutral,neutral]);
      subtotal.forEach((n,j)=>grand[j]+=n);
    }
    assert.deepEqual(grand,[337,334,1]);
    assert.deepEqual(planets.Mars,evaluateBhattotpalaMarsPrastara(input).rows);
  }
});
test('important variant cells remain source specific and nonneutral except Mars/Moon 10', () => {
  const at=(g,c,h)=>classifyBhattotpalaContributor(g,c,1,h);
  assert.equal(at('Mars','Moon',10),'neutral');
  assert.equal(at('Mercury','Jupiter',8),'bindu');
  assert.equal(at('Mercury','Jupiter',7),'rekha');
  assert.equal(at('Jupiter','Mars',7),'bindu');
  assert.equal(at('Jupiter','Mars',2),'bindu');
  assert.equal(at('Jupiter','Mars',5),'rekha');
  assert.equal(at('Saturn','Sun',9),'rekha');
});
test('requires exact natal input and rejects unknown planets, nodes and invalid signs', () => {
  for(const bad of [null,[],{},Object.create(natal),{...natal,Rahu:7},{...natal,Moon:0},{...natal,Moon:'2'},{...natal,Sun:1.5},{...natal,Lagna:13}]) {
    assert.throws(()=>evaluateBhattotpalaPrastara(bad));
  }
  for(const args of [['Lagna','Sun',1,1],['Rahu','Sun',1,1],['Mars','Rahu',1,1],['Mars',['Moon'],1,1],['Mars','Moon',0,1],['Mars','Moon',1,13]]) {
    assert.throws(()=>classifyBhattotpalaContributor(...args));
  }
});

test('Vimala printed tables independently match three distinct natal-sign examples', () => {
  // Absolute signs in contributor order (synthetic test charts, not personal birth data).
  // Expected totals were independently calculated by adding each favorable relative house
  // from Vimala p.166 (Moon) and p.170 (Jupiter) to its natal contributor sign.
  const examples = [
    {signs:[1,2,10,2,4,12,7,12], Moon:[1,6,4,4,3,4,4,5,4,4,6,4], Jupiter:[5,3,4,5,5,5,4,5,4,7,5,4]},
    {signs:[12,5,2,11,9,1,6,3], Moon:[2,3,5,4,5,4,5,4,4,5,5,3], Jupiter:[3,4,6,3,3,5,4,5,7,4,7,5]},
    {signs:[6,12,8,7,1,5,11,9], Moon:[6,4,3,5,3,3,4,3,5,4,5,4], Jupiter:[6,5,7,5,3,5,4,5,4,6,3,3]},
  ];
  for (const example of examples) {
    const input=Object.fromEntries(CONTRIBUTORS.map((c,i)=>[c,example.signs[i]]));
    const {planets}=evaluateBhattotpalaPrastara(input);
    for (const [graha,total] of [['Moon',49],['Jupiter',56]]) {
      assert.deepEqual(planets[graha].map(row=>row.bindus),example[graha]);
      assert.deepEqual(planets[graha].map(row=>row.rekhas),example[graha].map(n=>8-n));
      assert.equal(planets[graha].reduce((sum,row)=>sum+row.bindus,0),total);
      assert.ok(planets[graha].every(row=>row.neutral===0));
    }
    const contributorAt=(target,contributor,house)=>planets[target][(input[contributor]+house-2)%12].contributors[contributor];
    assert.equal(contributorAt('Jupiter','Mars',7),'bindu');
    assert.equal(contributorAt('Jupiter','Mars',5),'rekha');
    assert.equal(contributorAt('Moon','Mercury',5),'bindu');
    assert.equal(contributorAt('Moon','Mercury',2),'rekha');
    assert.equal(contributorAt('Jupiter','Jupiter',2),'bindu');
    assert.equal(contributorAt('Jupiter','Jupiter',5),'rekha');
  }
});
