// Research-only: Bhattotpala on Brihat Jataka 9.3 and 9.8.
// This is a signed, ternary Mars prastara, not the public binary BAV engine.
export const PROFILE_ID = 'brihat-jataka-9.3-9.8-bhattotpala-mars';
const positive = Object.freeze({
  Sun: [3, 5, 6, 10, 11],
  Moon: [3, 6, 11],
  Mars: [1, 2, 4, 7, 8, 10, 11],
  Mercury: [3, 5, 6, 11],
  Jupiter: [6, 10, 11, 12],
  Venus: [6, 8, 11, 12],
  Saturn: [1, 4, 7, 8, 9, 10, 11],
  Lagna: [1, 3, 6, 10, 11],
});
const contributors = Object.keys(positive);
function requireRashi(value) {
  if (!Number.isInteger(value) || value < 1 || value > 12) {
    throw new RangeError('Rashi must be an integer from 1 to 12');
  }
}
function relativeHouse(origin, target) {
  requireRashi(origin);
  requireRashi(target);
  return (target - origin + 12) % 12 + 1;
}
export function classifyBhattotpalaMarsContributor(contributor, natalRashi, targetRashi) {
  if (typeof contributor !== 'string' || !Object.hasOwn(positive, contributor)) throw new TypeError('Unknown contributor');
  const house = relativeHouse(natalRashi, targetRashi);
  if (contributor === 'Moon' && house === 10) return 'neutral';
  return positive[contributor].includes(house) ? 'bindu' : 'rekha';
}
function requireNatalRashis(natalRashis) {
  if (natalRashis === null || typeof natalRashis !== 'object' || Array.isArray(natalRashis)) {
    throw new TypeError('Eight natal contributor rashis required');
  }
  const keys = Reflect.ownKeys(natalRashis);
  if (keys.length !== contributors.length || contributors.some(c => !Object.hasOwn(natalRashis, c))) {
    throw new TypeError('Exactly seven grahas and Lagna required');
  }
  const snapshot = Object.fromEntries(contributors.map(c => [c, natalRashis[c]]));
  for (const rashi of Object.values(snapshot)) requireRashi(rashi);
  return snapshot;
}
// Report both natal reference alternatives; no priority or combined score.
export function bhattotpalaMarsNatalUpachaya(natalRashis) {
  const natal = requireNatalRashis(natalRashis);
  return Object.fromEntries(['Lagna', 'Moon'].map(origin => {
    const house = relativeHouse(natal[origin], natal.Mars);
    return [origin, { house, upachaya: [3, 6, 10, 11].includes(house) }];
  }));
}
export function evaluateBhattotpalaMarsPrastara(natalRashis) {
  const natal = requireNatalRashis(natalRashis);
  const rows = Array.from({ length: 12 }, (_, index) => {
    const rashi = index + 1;
    const cells = Object.fromEntries(contributors.map(c =>
      [c, classifyBhattotpalaMarsContributor(c, natal[c], rashi)]));
    const values = Object.values(cells);
    const bindus = values.filter(v => v === 'bindu').length;
    const rekhas = values.filter(v => v === 'rekha').length;
    const neutral = values.filter(v => v === 'neutral').length;
    // Bhattotpala's Aquarius example is one EIGHTH adverse, not one seventh.
    return { rashi, bindus, rekhas, neutral, net: bindus - rekhas, denominator: 8, contributors: cells };
  });
  return { profileId: PROFILE_ID, status: 'research-only-not-production-approved', rows };
}
