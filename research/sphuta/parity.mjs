import * as A from "astronomy-engine";
import {getAyanamsa} from "@ishubhamx/panchangam-js/dist/ephemeris/ayanamsa.js";
import {getRahuPosition} from "@ishubhamx/panchangam-js/dist/core/planetary.js";
import {createSphutaCore, PLANETS, NODES, toArcsecondRecord} from "../../core/sphuta-v1.mjs";

export function witness() {
  const core = createSphutaCore(A, {getAyanamsa, getRahuPosition});
  return ["2026-01-01", "2032-03-20", "2040-12-31"].map(ymd => {
    const at = core.at(new Date(ymd + "T00:00:00Z"), 69.184);
    return [...PLANETS, ...NODES].map(body => {
      const raw = at.position(body, {speed:true});
      return {body, raw, record:toArcsecondRecord(raw)};
    });
  });
}
if (typeof document !== "undefined") document.querySelector("pre").textContent = JSON.stringify(witness());
