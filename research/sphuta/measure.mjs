// Batch host for the external reference audit. Inputs are instants and event brackets only.
import fs from "node:fs";
import * as A from "astronomy-engine";
import P from "@ishubhamx/panchangam-js";
import { createSphutaCore } from "../../core/sphuta-v1.mjs";
import {auditForwardDiscovery} from "./discovery.mjs";
import {auditRetrogradeDiscovery} from "./retrograde-discovery.mjs";

const { epochs, bodies, events, discoveryRange, referenceStations } = JSON.parse(fs.readFileSync(0, "utf8"));
const core = createSphutaCore(A, P);
const positions = epochs.map(([ms, offset]) => {
  const utc = new Date(ms);
  const current = core.at(utc, offset);
  const legacyTime = A.MakeTime(utc);
  const legacyAyanamsa = P.getAyanamsa(utc);
  return {
    aya: current.ayanamsa, mean: current.meanAyanamsa, legacyAyanamsa,
    legacyTTminusUTC: (legacyTime.tt - legacyTime.ut) * 86400,
    bodies: bodies.map(body => {
      const point = current.position(body);
      let legacy;
      if (body === "MeanRahu") legacy = P.getRahuPosition(utc, 0).longitude;
      else if (body !== "TrueRahu") legacy = A.Ecliptic(A.GeoVector(body, utc, true)).elon;
      return [point.tropical, point.sidereal, legacy ?? null];
    }),
    daily: [A.SunPosition(utc).elon, A.EclipticGeoMoon(utc).lon]
  };
});

const crossings = events.map(event => core.crossing(event));
const forwardDiscovery=discoveryRange?auditForwardDiscovery(core,discoveryRange,events,crossings):null;
const retrogradeDiscovery=discoveryRange&&referenceStations?auditRetrogradeDiscovery(core,discoveryRange,events,crossings,referenceStations):null;
process.stdout.write(JSON.stringify({positions,crossings,forwardDiscovery,retrogradeDiscovery}));
