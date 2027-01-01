import {createRequire} from "node:module";
import {planningTime} from "../muhurta-engine/astronomy.mjs";
const require=createRequire(import.meta.url);
export const options={
  astronomy:require("astronomy-engine"),panchang:require("@ishubhamx/panchangam-js"),
  observer:{latitude:29.5828,longitude:80.2182,elevation:1650},nodeModel:"Mean",timeAt:planningTime
};
