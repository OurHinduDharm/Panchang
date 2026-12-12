import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync, writeFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {witness} from "./parity.mjs";

const dir = mkdtempSync(path.join(tmpdir(), "sphuta-browser-"));
try {
  execFileSync(process.env.ESBUILD || "esbuild", ["research/sphuta/parity.mjs", "--bundle", "--platform=browser", "--outfile=" + path.join(dir, "witness.js")]);
  const page = path.join(dir, "witness.html");
  writeFileSync(page, '<!doctype html><pre></pre><script src="witness.js"></script>');
  const html = execFileSync(process.env.CHROME_BIN || "google-chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--user-data-dir=" + path.join(dir, "profile"), "--dump-dom", pathToFileURL(page).href], {encoding:"utf8", stdio:["ignore","pipe","pipe"]});
  const actual = JSON.parse(html.match(/<pre>([^<]+)<\/pre>/)[1]);
  const expected = witness();
  const portable = rows => rows.map(epoch => epoch.map(({body, record}) => ({body, record})));
  assert.deepEqual(portable(actual), portable(expected));
  const drift = {longitudeArcsec: 0, speedArcsecPerDay: 0};
  for (const [i, epoch] of actual.entries()) {
    for (const [j, {raw}] of epoch.entries()) {
      const reference = expected[i][j].raw;
      for (const key of ["tropical", "sidereal", "siderealSpeedDegPerDay"]) {
        const delta = Math.abs(raw[key] - reference[key]) * 3600;
        const field = key === "siderealSpeedDegPerDay" ? "speedArcsecPerDay" : "longitudeArcsec";
        drift[field] = Math.max(drift[field], delta);
      }
    }
  }
  // Cross-runtime arithmetic repeatability only, checked independently of serialization.
  assert.ok(drift.longitudeArcsec < 0.001 && drift.speedArcsecPerDay < 0.001, JSON.stringify(drift));
  console.log("42 identical interchange records; maximum native arithmetic differences", drift);
} finally {
  rmSync(dir, {recursive:true, force:true});
}
