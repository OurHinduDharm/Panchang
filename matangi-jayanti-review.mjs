// Compatibility wrapper: Matangi's established ordinary-tithi review and
// historical Aparahna comparison now share the guarded Jayanti engine.
import {reviewOrdinaryJayanti} from "./ordinary-jayanti-review.mjs";
export function reviewMatangiJayanti(days,sourcePolicy="comparison"){
  return reviewOrdinaryJayanti(days,"matangi-jayanti",sourcePolicy);
}
