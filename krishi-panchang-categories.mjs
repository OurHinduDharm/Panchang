// Public activity categories. Each source remains independent; research-only
// profiles are disclosed but never evaluated as a public muhurta.
export const krishiCategories=Object.freeze({
 seedSowing:{title:"बीजवपन",sources:[
  {id:"agni-hindi-seed",title:"अग्निपुराण",reference:"अग्निपुराण 121.48–49 — चयनित हिन्दी व्याख्या",kind:"agni",status:"available",scope:"उपलब्ध चयनित नक्षत्र और वार-संकेत; पूर्ण व्यक्तिगत मुहूर्त नहीं।"},
  {id:"agniSeed",title:"अग्निपुराण — मूल पाठ-पाठभेद",reference:"अग्निपुराण 121.48cd–49ab",status:"research",reason:"मूल पाठ के इन्द्राग्नि-समास और चयनित हिन्दी व्याख्या के नक्षत्र-पाठ का स्वतंत्र मिलान शेष है।"},
  {id:"mcSeed",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.29 एवं पीयूषधारा",status:"research",reason:"फणि/हल चक्र, लग्न-शुद्धि और आर्द्रा के प्रथम पाद की गणना पूर्ण होने तक सार्वजनिक मुहूर्त उपलब्ध नहीं।"},
  {id:"kpSeed",title:"कृषि-पाराशर",reference:"कृषि-पाराशर, कृषिखण्ड 168–176",status:"research",reason:"ऋतु-श्रेणी, कृष्णपक्ष-निर्णय और अम्बुवाची पाठभेद की पुष्टि शेष है।"}
 ]},
 ploughing:{title:"हलप्रवहण",sources:[
  {id:"agni-hindi-plough",title:"अग्निपुराण",reference:"अग्निपुराण 121.46–48 — चयनित हिन्दी व्याख्या",kind:"agni",status:"available",scope:"उपलब्ध तिथि, वार, नक्षत्र और लग्न-संकेत।"},
  {id:"kpPlough",title:"कृषि-पाराशर",reference:"कृषि-पाराशर, कृषिखण्ड 121–129",status:"research",reason:"मूल संस्कृत पाठ, संस्करण-पृष्ठ और सभी अपवादों का स्रोत-सत्यापन शेष है।"}
 ]},
 transplanting:{title:"सस्यरोपण",sources:[
  {id:"mcTransplant",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.32 एवं पीयूषधारा",status:"available"}
 ]},
 treePlanting:{title:"वृक्षारोपण",sources:[
  {id:"bsTree",title:"बृहत्संहिता",reference:"बृहत्संहिता 54.31 (कुछ संस्करणों में 55.31)",status:"available"}
 ]},
 harvest:{title:"धान्यच्छेदन / परिपक्व धान्य की कटाई",sources:[
  {id:"mcHarvest",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.31 एवं पीयूषधारा",status:"available"},
  {id:"kpHarvest",title:"कृषि-पाराशर",reference:"कृषि-पाराशर, कृषिखण्ड 132",status:"available",scope:"केवल 11 नक्षत्रों का समय-संकेत; यह फसल की वास्तविक परिपक्वता या पूर्ण मुहूर्त का निर्णय नहीं।"}
 ]},
 mushtiGathering:{title:"मुष्टिग्रहण (पहली मुट्ठी)",sources:[
  {id:"kpMushti",title:"कृषि-पाराशर",reference:"कृषि-पाराशर, कृषिखण्ड 133",status:"research",reason:"विष्टि/भद्रा करण, व्यतीपात और वैधृति योग के सटीक काल-खंड जोड़ना शेष है।"}
 ]},
 threshing:{title:"कणमर्दन (मड़ाई)",sources:[
  {id:"mcThresh",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.32 एवं पीयूषधारा",status:"available"}
 ]},
 storage:{title:"धान्य-संग्रह",sources:[
  {id:"mcStorage",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.33 एवं पीयूषधारा",status:"available"},
  {id:"kpStorage",title:"कृषि-पाराशर",reference:"कृषि-पाराशर, कृषिखण्ड 161–162",status:"research",reason:"अष्टम भाव में पापग्रह-रहित स्थिति सहित ग्रह/भाव-गणना जोड़ना शेष है।"}
 ]}
});
export const krishiCategoryIds=Object.freeze(Object.keys(krishiCategories));
