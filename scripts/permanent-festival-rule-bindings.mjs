/**
 * Permanent content/rule identity for the already reviewed Manvadi shraddha
 * policy. No Gregorian dates, annual approvals, or inferred title matching.
 * This registry alone is not a complete annual occurrence inventory.
 */
import {shuklaManvadi,krishnaManvadiShraddhaPreference} from "../manvadi-observances.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

const commonSource="धर्मसिन्धु, मन्वादि निर्णय; निर्णयसिन्धु, वैशाख, अनन्तभट्ट — दान-श्राद्ध में उत्तर दिन; research/manvadi-release-2026-2031.md";
const bindings=Object.freeze([
  ...shuklaManvadi.map(([name,month,tithiIndex])=>Object.freeze({
    contentKey:name+" मन्वादि तिथि",ruleId:"manvadi-shukla-shraddha",ruleVersion:"1",
    source:commonSource,selector:Object.freeze({month,paksha:"शुक्ल",tithiIndex,monthKind:"both",window:"purvahna"})
  })),
  ...krishnaManvadiShraddhaPreference.map(slot=>Object.freeze({
    contentKey:slot.name,ruleId:"manvadi-krishna-shraddha",ruleVersion:"1",
    source:commonSource+"; "+slot.scripturalReferences.join("; "),
    selector:Object.freeze({id:slot.id,amantaMonth:slot.amantaMonth,paksha:"कृष्ण",tithiIndex:slot.index,monthKind:"both",window:"aparahna"})
  }))
]);

export function getPermanentManvadiBindings(catalogue){
  if(!Array.isArray(catalogue?.templates))throw new Error("Shared festival catalogue required");
  const byKey=new Map();
  for(const template of catalogue.templates){
    if(typeof template?.key!=="string"||!template.key.trim()||byKey.has(template.key))
      throw new Error("Missing or duplicate shared content key");
    byKey.set(template.key,template);
  }
  for(const binding of bindings){
    const template=byKey.get(binding.contentKey);
    if(!template||template.title!==binding.contentKey||typeof template.description!=="string"||
      !template.description.trim()||!inPublicFestivalScope(template))
      throw new Error("Missing or changed Manvadi content: "+binding.contentKey);
  }
  return structuredClone(bindings);
}
