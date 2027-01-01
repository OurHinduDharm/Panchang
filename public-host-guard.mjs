// Best-effort distribution guard, not authentication or DRM.
// Keep explicit hostnames. Do not trust suffixes, query flags or referrer paths.
export function embeddingDecision({origin="", protocol="", hostname="", embedded=false, ancestors=[], referrer=""}={}) {
  const official = new Set(["https://ourhindudharm.blogspot.com","https://ourhindudharm.github.io"]);
  const local = protocol==="file:" || ((protocol==="http:"||protocol==="https:") && ["localhost","127.0.0.1","[::1]"].includes(hostname));
  if(!official.has(origin)&&!local)return "blocked";
  if(!embedded)return "allowed";
  const trusted = value => official.has(value) || (local && value===origin);
  const observed = Array.from(ancestors).filter(value=>value && value!=="null");
  if(observed.some(value=>!trusted(value)))return "blocked";
  if(referrer){
    try{const source=new URL(referrer).origin;if(source!=="null"&&!trusted(source))return "blocked";}catch(_){}
  }
  if(observed.length || referrer && trusted(safeOrigin(referrer)))return "allowed";
  // Firefox/privacy settings and existing no-referrer Blogger iframes can
  // omit all evidence. Preserve existing authorized visitors in that case.
  return "unknown";
}
function safeOrigin(value){try{return new URL(value).origin;}catch(_){return "";}}
export function checkPublicHost(win,doc){
  if(!win?.location || !doc)return "allowed"; // Non-browser test harness.
  const loc=win.location;
  if(typeof loc.origin!=="string")return "allowed";
  return embeddingDecision({origin:loc.origin,protocol:loc.protocol,hostname:loc.hostname,
    embedded:win.top!==win.self,ancestors:loc.ancestorOrigins||[],referrer:doc.referrer||""});
}
export function permitPublicWidget(win,doc,selector,officialPage){
  if(checkPublicHost(win,doc)!=="blocked")return true;
  const root=doc.querySelector(selector);
  if(root){
    const notice=doc.createElement("p"), link=doc.createElement("a");
    notice.setAttribute("role","status");
    notice.style.cssText="padding:16px;color:#563b24;background:#fff7e8;border:1px solid #dfc18e;line-height:1.7";
    notice.append("यह सेवा OurHinduDharm के अधिकृत पृष्ठ पर उपलब्ध है। ");
    link.href=officialPage;link.target="_blank";link.rel="noopener noreferrer";link.textContent="OurHinduDharm पर देखें";
    notice.append(link);root.replaceChildren(notice);
  }
  return false;
}
