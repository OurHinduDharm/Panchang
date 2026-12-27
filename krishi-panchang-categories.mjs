// Public activity categories. Only complete, source-backed calculations appear here.
export const krishiCategories=Object.freeze({
 seedSowing:{title:"बीजवपन",sources:[
  {id:"agni-hindi-seed",title:"अग्निपुराण",reference:"अग्निपुराण 121.48–49 — चयनित हिन्दी व्याख्या",kind:"agni",status:"available",scope:"अग्निपुराण की चयनित हिन्दी व्याख्या में उपलब्ध नक्षत्र और वार-संकेत।"}
 ]},
 ploughing:{title:"हलप्रवहण",sources:[
  {id:"agni-hindi-plough",title:"अग्निपुराण",reference:"अग्निपुराण 121.46–48 — चयनित हिन्दी व्याख्या",kind:"agni",status:"available",scope:"चयनित तिथि, वार, नक्षत्र और लग्न-संकेत।"}
 ]},
 transplanting:{title:"सस्यरोपण",sources:[
  {id:"mcTransplant",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.32 एवं पीयूषधारा",status:"available"}
 ]},
 treePlanting:{title:"वृक्षारोपण",sources:[
  {id:"bsTree",title:"बृहत्संहिता",reference:"बृहत्संहिता 54.31 (कुछ संस्करणों में 55.31)",status:"available"}
 ]},
 harvest:{title:"धान्यच्छेदन / परिपक्व धान्य की कटाई",sources:[
  {id:"mcHarvest",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.31 एवं पीयूषधारा",status:"available"},
  {id:"kpHarvest",title:"कृषि-पाराशर",reference:"कृषि-पाराशर, कृषिखण्ड 132",status:"available",scope:"केवल श्लोक 132 में दिए 11 नक्षत्रों का समय-संकेत।"}
 ]},
 threshing:{title:"कणमर्दन (मड़ाई)",sources:[
  {id:"mcThresh",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.32 एवं पीयूषधारा",status:"available"}
 ]},
 storage:{title:"धान्य-संग्रह",sources:[
  {id:"mcStorage",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.33 एवं पीयूषधारा",status:"available"}
 ]}
});
export const krishiCategoryIds=Object.freeze(Object.keys(krishiCategories));
