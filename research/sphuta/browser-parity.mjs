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
  assert.deepEqual(actual, witness());
  console.log("42 full browser and Node position/speed records match.");
} finally {
  rmSync(dir, {recursive:true, force:true});
}
