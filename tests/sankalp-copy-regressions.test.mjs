import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";

const source = readFileSync(process.env.PANCHANG_APP_FIXTURE || new URL("../app.js", import.meta.url), "utf8");
function copySankalpHarness(writeText) {
  const start = source.indexOf("   COPY SANKALP");
  const from = source.indexOf("*/", start) + 2;
  const to = source.indexOf("/* =========================================================\n   HELPER FUNCTIONS", from);
  assert.ok(start >= 0 && to > from);
  const timers = new Map(), alerts = [], nodes = new Set();
  let id = 0;
  const button = {textContent:"संकल्प कॉपी करें",isConnected:true,focus(){document.activeElement=this;}};
  const document = {
    activeElement: button,
    getElementById: () => ({innerText:"संकल्प"}),
    querySelector: () => button,
    body: {appendChild: element => nodes.add(element), removeChild: element => nodes.delete(element)},
    createElement: () => ({style:{},focus(){document.activeElement=this;},select(){},remove(){nodes.delete(this);}}),
    execCommand: () => {throw new Error("copy blocked");}
  };
  const window = {};
  vm.runInNewContext(source.slice(from,to), {
    document,window,navigator:{clipboard:{writeText}},decodeHtmlEntities: text => text,
    setTimeout(fn){timers.set(++id,fn);return id;},clearTimeout: key => timers.delete(key),
    alert: message => alerts.push(message)
  });
  return {button,document,nodes,alerts,timers,copy:window.copySankalp};
}

test("repeated Sankalp copy restores the original button label", async () => {
  const {button,timers,copy} = copySankalpHarness(async () => {});
  const original = button.textContent;
  await copy();
  await copy();
  assert.match(button.textContent,/कॉपी हो गया/);
  for(const callback of timers.values()) callback();
  assert.equal(button.textContent,original);
});

test("a thrown Sankalp copy fallback removes the temporary field and restores focus", async () => {
  const {button,document,nodes,alerts,copy} = copySankalpHarness(async () => {throw new Error("blocked");});
  await copy();
  assert.equal(alerts.length,1);
  assert.equal(nodes.size,0);
  assert.equal(document.activeElement,button);
});
