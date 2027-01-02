// Generate both the standalone preview and Blogger HTML from the same daily layout.
// No duplicate calculations: both load the existing app.js module.
import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
export function generateSankalpPages(source){
 const style=source.match(/<style>[\s\S]*?<\/style>/)?.[0];
 const start=source.indexOf('<div id="ohdPanchang">');
 const end=source.indexOf('<script type="module" src="app.js">',start);
 if(!style||start<0||end<0)throw Error("Daily layout changed");
 const extraStyle=`<style>
#ohdPanchang[data-ohd-view="sankalp"] #result > .grid > :not(#sankalpGeneratorCard):not([data-ohd-card="location"]),
#ohdPanchang[data-ohd-view="sankalp"] #dailyKundliCard,
#ohdPanchang[data-ohd-view="sankalp"] [data-ohd-whatsapp-share] {display:none!important}
</style>`;
 let body=source.slice(start,end).replace('<div id="ohdPanchang">','<div id="ohdPanchang" data-ohd-view="sankalp">').replace('<h1>🕉️ हिंदू पंचांग</h1>','<h1>🕉️ पूजा संकल्प</h1>');
 const hintStart=body.indexOf('<div class="panchang-gyan-hint"'), hintEnd=body.indexOf('<div class="searchbox">');
 if(hintStart<0||hintEnd<hintStart)throw Error("Daily controls changed");
 body=body.slice(0,hintStart)+body.slice(hintEnd);
 const footer=body.indexOf('<div class="footer-pages">');
 if(footer<0)throw Error("Daily footer changed");
 body=body.slice(0,footer)+`<p><a href="https://ourhindudharm.blogspot.com/p/panchang-today.html#ohd-content#ohd-content">सम्पूर्ण दैनिक पंचांग देखें</a></p>
  </div>
</div>
`;
 body=body.replace("पंचांग की गणना हो रही है...","संकल्प की गणना हो रही है...");
 const intro='<p>स्थान और दिनांक चुनकर पूजा, व्रत अथवा अनुष्ठान के लिए संकल्प तैयार करें।</p>\n';
 const widget=style+"\n"+extraStyle+"\n"+intro+body;
 const preview='<!DOCTYPE html>\n<html lang="hi">\n<head>\n<meta charset="UTF-8"/>\n<meta name="viewport" content="width=device-width, initial-scale=1.0"/>\n<title>पूजा संकल्प | OurHinduDharm</title>\n<meta name="robots" content="noindex,follow"/>\n</head>\n<body>\n'+widget+'<script type="module" src="app.js"></script>\n</body>\n</html>\n';
 const blogger='<!-- Paste into the HTML view of a new Blogger Page; use a distinct page, not the daily Panchang page. -->\n'+widget.replace('*{box-sizing:border-box}','#ohdPanchang,#ohdPanchang *{box-sizing:border-box}')+'<script type="module" src="https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main/app.js"></script>\n';
 return {preview,blogger};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=generateSankalpPages(readFileSync("index.html","utf8"));
 writeFileSync("sankalp.html",result.preview);
 writeFileSync("docs/sankalp-blogger-snippet.html",result.blogger);
}

