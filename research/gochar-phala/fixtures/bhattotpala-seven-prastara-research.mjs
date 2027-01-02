// Research-only: Varahamihira's Brihat Jataka 9.1–7 with Bhattotpala's Sanskrit Vivriti.
// Source-specific ternary prastara; never substitute for standard binary BAV/SAV.
export const PROFILE_ID = 'brihat-jataka-9.1-7-bhattotpala';
export const CONTRIBUTORS = Object.freeze(["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Lagna"]);
export const GRAHAS = Object.freeze(CONTRIBUTORS.slice(0, 7));
// Inclusive relative houses, column order CONTRIBUTORS. See direct scan note for variants.
const positive = {
  Sun: [
    [1,2,4,7,8,9,10,11], // Sun
    [3,6,10,11], // Moon
    [1,2,4,7,8,9,10,11], // Mars
    [3,5,6,9,10,11,12], // Mercury
    [5,6,9,11], // Jupiter
    [6,7,12], // Venus
    [1,2,4,7,8,9,10,11], // Saturn
    [3,4,6,10,11,12], // Lagna
  ],
  Moon: [
    [3,6,7,8,10,11], // Sun
    [1,3,6,7,10,11], // Moon
    [2,3,5,6,9,10,11], // Mars
    [1,3,4,5,7,8,10,11], // Mercury
    [1,4,7,8,10,11,12], // Jupiter
    [3,4,5,7,9,10,11], // Venus
    [3,5,6,11], // Saturn
    [3,6,10,11], // Lagna
  ],
  Mars: [
    [3,5,6,10,11], // Sun
    [3,6,11], // Moon
    [1,2,4,7,8,10,11], // Mars
    [3,5,6,11], // Mercury
    [6,10,11,12], // Jupiter
    [6,8,11,12], // Venus
    [1,4,7,8,9,10,11], // Saturn
    [1,3,6,10,11], // Lagna
  ],
  Mercury: [
    [5,6,9,11,12], // Sun
    [2,4,6,8,10,11], // Moon
    [1,2,4,7,8,9,10,11], // Mars
    [1,3,5,6,9,10,11,12], // Mercury
    [6,8,11,12], // Jupiter
    [1,2,3,4,5,8,9,11], // Venus
    [1,2,4,7,8,9,10,11], // Saturn
    [1,2,4,6,8,10,11], // Lagna
  ],
  Jupiter: [
    [1,2,3,4,7,8,9,10,11], // Sun
    [2,5,7,9,11], // Moon
    [1,2,4,7,8,10,11], // Mars
    [1,2,4,5,6,9,10,11], // Mercury
    [1,2,3,4,7,8,10,11], // Jupiter
    [2,5,6,9,10,11], // Venus
    [3,5,6,12], // Saturn
    [1,2,4,5,6,7,9,10,11], // Lagna
  ],
  Venus: [
    [8,11,12], // Sun
    [1,2,3,4,5,8,9,11,12], // Moon
    [3,5,6,9,11,12], // Mars
    [3,5,6,9,11], // Mercury
    [5,8,9,10,11], // Jupiter
    [1,2,3,4,5,8,9,10,11], // Venus
    [3,4,5,8,9,10,11], // Saturn
    [1,2,3,4,5,8,9,11], // Lagna
  ],
  Saturn: [
    [1,2,4,7,8,10,11], // Sun
    [3,6,11], // Moon
    [3,5,6,10,11,12], // Mars
    [6,8,9,10,11,12], // Mercury
    [5,6,11,12], // Jupiter
    [6,11,12], // Venus
    [3,5,6,11], // Saturn
    [1,3,4,6,10,11], // Lagna
  ],
};
function requireRashi(value) {
  if (!Number.isInteger(value) || value < 1 || value > 12) throw new RangeError('Rashi must be an integer from 1 to 12');
}
function requireGraha(graha) {
  if (typeof graha !== 'string' || !Object.hasOwn(positive, graha)) throw new TypeError('Unknown graha');
}
function snapshotNatal(natalRashis) {
  if (natalRashis === null || typeof natalRashis !== 'object' || Array.isArray(natalRashis) ||
      Reflect.ownKeys(natalRashis).length !== CONTRIBUTORS.length ||
      CONTRIBUTORS.some(c => !Object.hasOwn(natalRashis, c))) throw new TypeError('Exactly seven natal grahas and Lagna required');
  const natal = Object.fromEntries(CONTRIBUTORS.map(c => [c, natalRashis[c]]));
  for (const rashi of Object.values(natal)) requireRashi(rashi);
  return natal;
}
export function classifyBhattotpalaContributor(graha, contributor, natalRashi, targetRashi) {
  requireGraha(graha);
  const index = CONTRIBUTORS.indexOf(contributor);
  if (index === -1) throw new TypeError('Unknown contributor');
  requireRashi(natalRashi);
  requireRashi(targetRashi);
  const house = (targetRashi - natalRashi + 12) % 12 + 1;
  if (graha === 'Mars' && contributor === 'Moon' && house === 10) return 'neutral';
  return positive[graha][index].includes(house) ? 'bindu' : 'rekha';
}
export function evaluateBhattotpalaPrastara(natalRashis) {
  const natal = snapshotNatal(natalRashis);
  const planets = Object.fromEntries(GRAHAS.map(graha => [graha, Array.from({length:12}, (_, i) => {
    const rashi = i + 1;
    const contributors = Object.fromEntries(CONTRIBUTORS.map(c => [c, classifyBhattotpalaContributor(graha,c,natal[c],rashi)]));
    const cells = Object.values(contributors);
    const bindus = cells.filter(v => v === 'bindu').length;
    const rekhas = cells.filter(v => v === 'rekha').length;
    const neutral = cells.filter(v => v === 'neutral').length;
    return {rashi, bindus, rekhas, neutral, net:bindus-rekhas, denominator:8, contributors};
  })]));
  return {profileId: PROFILE_ID, status:'research-only-not-production-approved', planets};
}
