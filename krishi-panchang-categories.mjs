// Public activity categories. Only complete, source-backed calculations appear here.
export const krishiCategories=Object.freeze({
 seedSowing:{title:"बीजवपन",sources:[
  {id:"agni-hindi-seed",title:"अग्निपुराण",reference:"अग्निपुराण 121.48–49 — चयनित हिन्दी व्याख्या",kind:"agni",status:"available",scope:"अग्निपुराण की चयनित हिन्दी व्याख्या में उपलब्ध नक्षत्र और वार-संकेत।"}
 ]},
 ploughing:{title:"हलप्रवहण",sources:[
  {id:"agni-hindi-plough",title:"अग्निपुराण",reference:"अग्निपुराण 121.46–48 — चयनित हिन्दी व्याख्या",kind:"agni",status:"available",scope:"चयनित तिथि, वार, नक्षत्र और लग्न-संकेत।"}
 ]},
 transplanting:{title:"सस्यरोपण",sources:[
  {id:"mcTransplant",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.32 एवं पीयूषधारा, 1945 निर्णयसागर संस्करण, पृ. 75",status:"available",scope:"छह नक्षत्रों में सस्यरोपण; शनिवार और मंगलवार को छोड़कर अन्य वार।"}
 ]},
 treePlanting:{title:"वृक्षारोपण",sources:[
  {id:"bsTree",title:"बृहत्संहिता",reference:"बृहत्संहिता 54.31 (कुछ संस्करणों में 55.31)",status:"available"}
 ]},
 harvest:{title:"धान्यच्छेदन / परिपक्व धान्य की कटाई",sources:[
  {id:"mcHarvest",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.31 एवं पीयूषधारा, 1945 निर्णयसागर संस्करण, पृ. 74",status:"available",scope:"उन्नीस नक्षत्र, शनिवार-मंगलवार और रिक्ता तिथियों का निषेध तथा स्थिर लग्न।"},
  {id:"kpHarvest",title:"कृषि-पाराशर",reference:"कृषि-पाराशर, कृषिखण्ड 132",status:"available",scope:"केवल श्लोक 132 में दिए 11 नक्षत्रों का समय-संकेत।"}
 ]},
 mushtiGathering:{title:"मुष्टिग्रहण (पहली मुट्ठी) — निषेध-काल",sources:[
  {id:"kpMushti",title:"कृषि-पाराशर",reference:"कृषि-पाराशर, प्रो. रामचन्द्र पाण्डेय, 2002, कृषिखण्ड 133, मुद्रित पृष्ठ 58",status:"available",kind:"prohibition",scope:"यह श्लोक केवल वर्जित समय बताता है; शेष समय को स्वतः शुभ मुहूर्त नहीं कहता।",verse:"व्यतीपाते च भाद्रे च रिक्तायां वैधृतौ तथा। भौमार्किबुधवारेषु मुष्टिसंग्रहणं त्यजेत्।।१३३।।",meaning:"इस संस्करण के हिन्दी अनुवाद के अनुसार व्यतीपात योग, विष्टि (भद्रा) करण, रिक्ता तिथि तथा वैधृति योग में और मंगलवार, शनिवार तथा बुधवार को पहली मुट्ठी ग्रहण करना वर्जित है।"}
 ]},
 threshing:{title:"कणमर्दन (मड़ाई)",sources:[
  {id:"mcThresh",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.32 एवं पीयूषधारा, 1945 निर्णयसागर संस्करण, पृ. 75",status:"available",scope:"नौ नक्षत्रों में कणमर्दन; इस श्लोक में पृथक वार, तिथि या लग्न-निषेध नहीं दिया गया।"}
 ]},
 storage:{title:"धान्य-संग्रह",sources:[
  {id:"mcStorage",title:"मुहूर्तचिन्तामणि",reference:"मुहूर्तचिन्तामणि 2.33 एवं पीयूषधारा, 1945 निर्णयसागर संस्करण, पृ. 75",status:"available",scope:"पीयूषधारा टीका में मिश्र (कृत्तिका, विशाखा), उग्र (भरणी, मघा और पूर्वात्रय), आर्द्रा, आश्लेषा तथा ज्येष्ठा को छोड़कर शेष 17 नक्षत्र बताए हैं। मूल श्लोक में ‘षोडशसु’ (16) पाठ है; सार्वजनिक गणना 1945 टीका के स्पष्ट ‘सप्तदशसु’ (17) विवेचन का अनुसरण करती है। लग्न में स्थिर, द्विस्वभाव और मकर; वार में शुभग्रहों के दिन।"}
 ]}
});
export const krishiCategoryIds=Object.freeze(Object.keys(krishiCategories));
