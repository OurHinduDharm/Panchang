// Shared pinned Panchang engine for Node review and browser module workers.
export const engine = typeof process !== "undefined" && !!process.versions?.node
  ? await import("@ishubhamx/panchangam-js")
  : await import("https://esm.sh/@ishubhamx/panchangam-js@3.0.0");
export const {getPanchangam,Observer,getAyanamsa,getPlanetaryPosition}=engine;
