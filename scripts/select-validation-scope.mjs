// Deliberately narrow allowlist. Unknown, mixed, added, deleted or renamed
// files keep the complete regression suite. No PR labels or title overrides.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

const presentationOnly=new Set([
 "related-muhurta-footer.mjs",
 "blogger-content-links.mjs",
 "blogger-content-links-init.mjs",
 "docs/shubh-muhurat-blogger-snippet.html",
 "docs/krishi-panchang-blogger-snippet.html",
 "monthly-vrat-parv-widget.css",
 "docs/monthly-vrat-parv-blogger-snippet.html"
]);

// Git diff --name-status --no-renames -z emits alternating status and path.
export function selectValidationScope(diff){
 if(typeof diff!=="string"||!diff.endsWith("\0"))return "full";
 const fields=diff.slice(0,-1).split("\0");
 if(!fields.length||fields.length%2!==0)return "full";
 for(let i=0;i<fields.length;i+=2){
  if(fields[i]!=="M"||!presentationOnly.has(fields[i+1]))return "full";
 }
 return "presentation";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.stdout.write(selectValidationScope(readFileSync(0,"utf8"))+"\n");
}
