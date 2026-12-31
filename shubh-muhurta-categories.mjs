// This registry contains only activities approved for the public search.
// Add each new activity here only together with its tested calculation adapter.
export const MUHURTA_CATEGORIES=Object.freeze([
 Object.freeze({id:"devotional",label:"पूजा एवं साधना"}),
 Object.freeze({id:"sanskar",label:"विवाह एवं संस्कार"}),
 Object.freeze({id:"home",label:"गृह एवं सम्पत्ति"}),
 Object.freeze({id:"commerce",label:"व्यापार एवं क्रय-विक्रय"}),
 Object.freeze({id:"vehicle",label:"वाहन एवं यात्रा"}),
 Object.freeze({id:"education-art",label:"शिक्षा एवं कला"}),
 Object.freeze({id:"special",label:"विशेष मुहूर्त"})
]);
export const PUBLIC_MUHURTA_ACTIVITIES=Object.freeze([
 Object.freeze({id:"homa",category:"devotional",label:"काम्य हवन"}),
 Object.freeze({id:"buy",category:"commerce",label:"वस्तु क्रय"})
]);
const PUBLIC_MUHURTA_BASIS=Object.freeze({
 homa:Object.freeze({source:"मुहूर्तचिन्तामणि 2.35–36",summary:"अग्निवास और ग्रहमुख का संयुक्त विचार; कर्म-विशेष अपवाद लागू।"}),
 buy:Object.freeze({source:"मुहूर्तचिन्तामणि 2.16",summary:"क्रय के लिए निर्दिष्ट नक्षत्र और सम्बन्धित तिथि, योग एवं भद्रा-विचार।"})
});
export function publicMuhurtaBasis(id){
 return PUBLIC_MUHURTA_BASIS[id]??null;
}
export function publicMuhurtaCategories(){
 return MUHURTA_CATEGORIES.filter(c=>PUBLIC_MUHURTA_ACTIVITIES.some(a=>a.category===c.id));
}
export function activitiesForCategory(category){
 return PUBLIC_MUHURTA_ACTIVITIES.filter(a=>a.category===category);
}
export function isPublicMuhurtaActivity(id){
 return PUBLIC_MUHURTA_ACTIVITIES.some(a=>a.id===id);
}
