// Match the daily Panchang's compact book button and knowledge dialog.
// The existing guide markup remains the single source of religious text.
let activeDialog=null;
function openKnowledge(source,title,trigger){
 if(activeDialog?.open)return;
 const dialog=document.createElement("dialog");
 dialog.className="punya-gyan-dialog";
 dialog.setAttribute("aria-labelledby","punya-gyan-dialog-title");
 const header=document.createElement("div");header.className="punya-gyan-dialog-header";
 const heading=document.createElement("div"),brand=document.createElement("div");
 brand.className="punya-gyan-brand";brand.textContent="OurHinduDharm";
 const h=document.createElement("h2");h.id="punya-gyan-dialog-title";h.textContent=title;
 heading.append(brand,h);
 const close=document.createElement("button");close.type="button";close.className="punya-gyan-close";close.textContent="×";close.setAttribute("aria-label","बंद करें");
 header.append(heading,close);
 const body=document.createElement("div");body.className="punya-gyan-body";
 for(const child of source.children)if(child.tagName!=="SUMMARY")body.append(child.cloneNode(true));
 // Bind each danda to the preceding word without changing Sanskrit text.
 for(const verse of body.querySelectorAll("blockquote")){
  const walker=document.createTreeWalker(verse,NodeFilter.SHOW_TEXT);
  while(walker.nextNode())walker.currentNode.nodeValue=walker.currentNode.nodeValue.replace(/ +([।॥])/g,"\u00a0$1");
 }
 dialog.append(header,body);document.body.append(dialog);
 const cleanup=()=>{dialog.remove();activeDialog=null;if(trigger.isConnected)trigger.focus({preventScroll:true})};
 dialog.addEventListener("close",cleanup,{once:true});
 close.addEventListener("click",()=>dialog.close());
 dialog.addEventListener("click",e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
 try{
  // In the auto-height Blogger iframe the child viewport may be thousands
  // of pixels tall. Anchor near the clicked button instead of its midpoint.
  if(window.parent!==window){
   dialog.classList.add("punya-gyan-embedded");
   dialog.style.top=Math.max(8,trigger.getBoundingClientRect().top+window.scrollY-60)+"px";
  }
  dialog.showModal();activeDialog=dialog;
  if(window.parent!==window)dialog.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
  close.focus({preventScroll:true});
 }catch{
  cleanup();
  source.hidden=false;source.open=true;source.scrollIntoView({block:"nearest"});
 }
}
function connect(source,heading,title,kind="पंचांग"){
 if(!source||!heading)return;
 const current=heading.querySelector(".punya-gyan-button");
 if(current?.guideSource===source)return;
 current?.remove();
 const button=document.createElement("button");button.type="button";
 button.className="punya-gyan-button";button.textContent="📖";button.title=(kind==="मुहूर्त"?"OurHinduDharm · ":"")+kind+" ज्ञान";
 if(kind==="मुहूर्त"){
  button.classList.add("punya-gyan-branded");
  const mark=document.createElement("span");mark.className="punya-gyan-button-brand";mark.textContent="OurHinduDharm";button.append(mark);
 }
 button.setAttribute("aria-label",kind==="मुहूर्त"?"OurHinduDharm — "+title+" का ज्ञान पढ़ें":title+" का "+kind+" ज्ञान पढ़ें");
 button.setAttribute("aria-haspopup","dialog");
 button.guideSource=source;
 button.addEventListener("click",()=>openKnowledge(source,title,button));
 source.hidden=true;heading.append(button);
}
const varuni=document.getElementById("varuni-knowledge");
connect(varuni,document.getElementById("varuni-gyan-slot")||document.getElementById("varuni-title"),"वारुणी, महावारुणी एवं महामहावारुणी योग");
// The shared calendar inserts its section AFTER mahapata-events, not inside it.
const events=document.getElementById("mahapata-panel"),mahapataHeading=document.getElementById("mahapata-title");
if(events&&mahapataHeading){
 const refresh=()=>{
  const source=events.querySelector("#special-punya-kaal .special-mahapata-guide");
  if(source)connect(source,mahapataHeading,"महापात पुण्यकाल");
  else mahapataHeading.querySelector(".punya-gyan-button")?.remove();
 };
 new MutationObserver(refresh).observe(events,{childList:true,subtree:true});refresh();
}

const muhurta=document.getElementById("muhurta-knowledge");
connect(muhurta,document.getElementById("muhurta-title"),"मुहूर्त","मुहूर्त");
const panchakaKnowledge=document.getElementById("panchaka-knowledge"),resultRoot=document.getElementById("result");
if(panchakaKnowledge&&resultRoot){
 const refreshPanchaka=()=>{
  const heading=resultRoot.querySelector("#panchaka-result h2");
  if(heading)connect(panchakaKnowledge,heading,"पंचक-रहित मुहूर्त","मुहूर्त");
 };
 new MutationObserver(refreshPanchaka).observe(resultRoot,{childList:true,subtree:true});
 refreshPanchaka();
}
