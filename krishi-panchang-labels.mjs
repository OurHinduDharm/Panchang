// Traditional 60-half-tithi karana sequence, indexed from Shukla Pratipada.
// The first 56 halves cycle through the seven movable karanas; the final
// four halves are the fixed karanas in their canonical order.
const MOVABLE=Object.freeze(["बव","बालव","कौलव","तैतिल","गर","वणिज","विष्टि (भद्रा)"]);
const FIXED=Object.freeze(["शकुनि","चतुष्पद","नाग","किंस्तुघ्न"]);
export function karanaName(index){
 if(!Number.isInteger(index)||index<0||index>59)throw new RangeError("karana half must be 0..59");
 return index<56?MOVABLE[index%7]:FIXED[index-56];
}

// Zero-based Panchang tithi index: Shukla 0–14, Krishna 15–28, Amavasya 29.
const TITHIS=Object.freeze(["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पञ्चमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा"]);
export function tithiName(index){
 if(!Number.isInteger(index)||index<0||index>29)throw new RangeError("tithi index must be 0..29");
 if(index===29)return "कृष्ण अमावस्या";
 return (index<15?"शुक्ल ":"कृष्ण ")+TITHIS[index%15];
}
