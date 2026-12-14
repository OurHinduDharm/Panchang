// Research-only predicates derived from the owner-photo notes in this PR.
// No imports from runtime; never used to publish dates or grant ritual clearance.
// tithi 0..29 (0..14 Shukla); nakshatra 0..26; Sunday 0; lagna 1..12.
// A reference match means only that the transcribed conditions agree.
// Ganeshmartand akshararambha deliberately does not union the MC 5.37 list
// (Chitra differs; Shukla explicit). Kupa is nakshatra-only.
// Taraprasad devapratishtha remains provisional, not source-certified.
export function printedReferenceScreen(profile, input={}) {
 const profiles={
  "gm2084-akshararambha":{source:"Ganeshmartand 2084 miscellaneous muhurta photo",checks:{tithi:[1,2,4,5,9,10,11],weekday:[1,3,4,5],nakshatra:[0,5,6,7,12,14,16,21,26],ayana:["U"]},pending:["age","lagna","other-source-conditions"]},
  "gm2084-kupa-arambha":{source:"Ganeshmartand 2084 miscellaneous muhurta photo",checks:{nakshatra:[3,5,9,11,12,13,14,20,22,23,25]},pending:["other-ritual-conditions"]},
  "tp2084-devapratishtha":{source:"Taraprasad 2084 p.16 provisional transcription",checks:{tithi:[1,2,4,5,6,7,9,10,11,12],weekday:[0,1,3,4,5,6],nakshatra:[0,3,4,6,7,11,12,13,14,16,20,21,22,23,25,26],lagna:[2,5,8,11]},pending:["original-reading-verification","deity-specific-rules","planetary-conditions","other-ritual-conditions"]}
 };
 if(!Object.hasOwn(profiles,profile))throw new RangeError("Unknown reference profile");
 const {source,checks,pending}=profiles[profile],failed=[],missing=[];
 const bounds={tithi:[0,29],weekday:[0,6],nakshatra:[0,26],lagna:[1,12]};
 for(const [key,allowed] of Object.entries(checks)){
  const value=input[key];
  if(value==null){missing.push(key);continue}
  if(key==="ayana"? !["U","D"].includes(value):!Number.isInteger(value)||value<bounds[key][0]||value>bounds[key][1])throw new RangeError(key);
  if(!allowed.includes(value))failed.push(key);
 }
 return {profile,source,status:failed.length?"reference-mismatch":missing.length?"reference-incomplete":"reference-match",failed,missing,pending:[...pending],publishable:false};
}
