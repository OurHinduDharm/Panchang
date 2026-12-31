// Traditional 60-half-tithi karana sequence, indexed from Shukla Pratipada.
// The first 56 halves cycle through the seven movable karanas; the final
// four halves are the fixed karanas in their canonical order.
const MOVABLE=Object.freeze(["बव","बालव","कौलव","तैतिल","गर","वणिज","विष्टि (भद्रा)"]);
const FIXED=Object.freeze(["शकुनि","चतुष्पद","नाग","किंस्तुघ्न"]);
export function karanaName(index){
 if(!Number.isInteger(index)||index<0||index>59)throw new RangeError("karana half must be 0..59");
 return index<56?MOVABLE[index%7]:FIXED[index-56];
}
