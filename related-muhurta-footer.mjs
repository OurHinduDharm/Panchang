// Shared footer navigation; no requests, stored data, or calculation changes.
const origin="https://ourhindudharm.blogspot.com";
export const pages=Object.freeze([
 {
  "path": "/p/panchang-today.html",
  "title": "आज का पंचांग",
  "description": "स्थानानुसार दैनिक पंचांग एवं संकल्प।"
 },
 {
  "path": "/p/masik-vrat-parv.html",
  "title": "मासिक व्रत-पर्व",
  "description": "महीने के व्रत, पर्व और जयन्तियाँ।"
 },
 {
  "path": "/p/shubh-muhurat.html",
  "title": "शुभ मुहूर्त",
  "description": "स्थान एवं कार्य के अनुसार शुभ समय।"
 },
 {
  "path": "/p/krishi-panchang.html",
  "title": "भारतीय कृषि पंचांग",
  "description": "बीजवपन, रोपाई और अन्य कृषि मुहूर्त।"
 },
 {
  "path": "/p/grahan-panchang.html",
  "title": "ग्रहण पंचांग",
  "description": "सूर्यग्रहण एवं चन्द्रग्रहण।"
 },
 {
  "path": "/p/guru-shukra-agastya-tara-uday-ast.html",
  "title": "गुरु-शुक्र-अगस्त्य उदय-अस्त",
  "description": "स्थानानुसार वार्षिक तारा पंचांग।"
 }
].map(Object.freeze));
export function generalToolPath(href,base=origin){
 try{
  const url=new URL(href,base);
  if(url.origin!==origin||(url.hash&&url.hash!=="#ohd-content"))return null;
  // Blogger's mobile view is the same page; event-specific URLs are distinct.
  if([...url.searchParams.keys()].some(key=>key!=="m"))return null;
  const path=url.pathname.replace(/\/$/,"");
  return pages.some(page=>page.path===path)?path:null;
 }catch{return null}
}
export function ensureRelatedMuhurtaFooter(root,{currentPath=null,excludePaths=[],target=null}={}){
 if(!root)return;
 const doc=root.ownerDocument;
 const present=new Set(Array.from(doc.querySelectorAll("a[href]"),a=>generalToolPath(a.getAttribute("href"),doc.baseURI)).filter(Boolean));
 const current=currentPath||generalToolPath((doc.location?.href||doc.baseURI).split(/[?#]/)[0]);
 if(current)present.add(current);
 for(const path of excludePaths)present.add(path);
 const missing=pages.filter(page=>!present.has(page.path));
 if(!missing.length)return;
 const footer=target||root.querySelector(".footer, footer")||root;
 let nav=root.querySelector("[data-ohd-muhurta-footer]");
 if(!nav){
  nav=doc.createElement("nav");
  nav.setAttribute("data-ohd-muhurta-footer","");
  nav.setAttribute("aria-label","अन्य उपयोगी पंचांग सुविधाएँ");
  nav.style.cssText="text-align:left;margin:16px 0 8px;padding:12px;border:1px solid #ead2ad;border-radius:12px;background:#fffaf2;color:#78401b";
  const title=doc.createElement("h3");title.textContent="अन्य उपयोगी पंचांग सुविधाएँ";
  title.style.cssText="font-size:15px;line-height:1.5;color:#873509;margin:0 0 8px";
  nav.appendChild(title);
  const grid=doc.createElement("div");grid.className="ohd-muhurta-footer-grid";
  grid.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px";
  nav.appendChild(grid);footer.appendChild(nav);
 }
 const grid=nav.querySelector(".ohd-muhurta-footer-grid");
 for(const page of missing){
  const a=doc.createElement("a");a.href=origin+page.path+"#ohd-content";
  if(doc.defaultView&&doc.defaultView.parent!==doc.defaultView){a.target="_blank";a.rel="noopener noreferrer";}
  a.style.cssText="display:block;box-sizing:border-box;min-height:44px;padding:10px 12px;border:1px solid #ead2ad;border-radius:8px;background:#fffdf7;color:#934009;text-decoration:none;line-height:1.5;font-size:14px";
  const strong=doc.createElement("strong");strong.textContent=page.title;strong.style.display="block";
  const detail=doc.createElement("span");detail.textContent=page.description;detail.style.cssText="display:block;color:#695643;font-size:12px;font-weight:normal;margin-top:3px";
  a.append(strong,detail);grid.appendChild(a);
 }
}
