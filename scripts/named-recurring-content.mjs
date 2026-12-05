// Shared existing Purnimanta name registry; no year-specific dates.
export const months="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
export const shuklaNames=["कामदा एकादशी","मोहिनी एकादशी","निर्जला एकादशी","देवशयनी एकादशी","श्रावण पुत्रदा एकादशी","पार्श्व परिवर्तिनी एकादशी","पापांकुशा एकादशी","देवउठनी एकादशी","मोक्षदा एकादशी","पौष पुत्रदा एकादशी","जया एकादशी","आमलकी एकादशी"];
export const krishnaNames=["पापमोचनी एकादशी","वरुथिनी एकादशी","अपरा एकादशी","योगिनी एकादशी","कामिका एकादशी","अजा एकादशी","इंदिरा एकादशी","रमा एकादशी व्रत","उत्पन्ना एकादशी","सफला एकादशी","षट्तिला एकादशी","विजया एकादशी"];
export const sankashtiNames=["भालचन्द्र संकष्टी चतुर्थी","विकट संकष्टी चतुर्थी","एकदन्त संकष्टी चतुर्थी","कृष्णपिङ्गल संकष्टी चतुर्थी","गजानन संकष्टी चतुर्थी","हेरम्ब संकष्टी चतुर्थी","विघ्नराज संकष्टी चतुर्थी","वक्रतुण्ड संकष्टी चतुर्थी","गणाधिप संकष्टी चतुर्थी","संकष्टी चतुर्थी","संकट चौथ","द्विजप्रिय संकष्टी चतुर्थी"];
export function namedRecurringContentKey(index,month,kind){
 if(![10,25,18].includes(index)||!months.includes(month)||!["regular","adhika"].includes(kind))return null;
 if(kind==="adhika")return index===10?"पद्मिनी एकादशी":index===25?"परमा एकादशी":"विभुवन संकष्टी चतुर्थी";
 return (index===10?shuklaNames:index===25?krishnaNames:sankashtiNames)[months.indexOf(month)];
}
export function namedRecurringFallback(key,index,generic){
 const keys=new Set(["देवशयनी एकादशी","पौष पुत्रदा एकादशी","सफला एकादशी","हेरम्ब संकष्टी चतुर्थी","वक्रतुण्ड संकष्टी चतुर्थी"]);
 return keys.has(key)&&generic?{key,title:key,category:generic.category,
 description:index===18?"संकष्टी चतुर्थी पर भगवान गणेश का व्रत और पूजन किया जाता है। चन्द्रोदय के समय कृष्ण चतुर्थी की व्याप्ति के अनुसार चन्द्रमा को अर्घ्य देकर व्रत खोला जाता है।":"एकादशी पर भगवान विष्णु की उपासना, व्रत, जप और दान की परंपरा है। व्रत-पारण द्वादशी की व्याप्ति और हरिवासर के नियम के अनुसार किया जाता है।",
 muhurtaRule:index===18?"sankashti-chaturthi-moonrise":"ekadashi-parana"}:null;
}
