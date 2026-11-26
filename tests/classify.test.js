import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyText, isColor, looksLikeCode, normalizeUrl } from "../lib/classify.js";

test("links are recognised and normalised", () => {
  assert.deepEqual(classifyText("https://tribeawl.com/docs?a=1"), { kind: "link", text: "https://tribeawl.com/docs?a=1", url: "https://tribeawl.com/docs?a=1" });
  assert.equal(classifyText("www.example.com").url, "https://www.example.com/");
  assert.equal(classifyText("see https://example.com now").kind, "text");
  assert.equal(normalizeUrl("javascript:alert(1)"), null);
});

test("emails and colours", () => {
  assert.equal(classifyText("ana@tribeawl.com").kind, "email");
  assert.equal(classifyText("#A86566").kind, "color");
  assert.equal(classifyText(" rgb(168, 101, 102) ").kind, "color");
  assert.ok(isColor("oklch(0.7 0.1 20 / 50%)"));
  assert.ok(!isColor("#XYZ"));
});

test("code is told apart from prose", () => {
  assert.ok(looksLikeCode("const a = 1;\nif (a) {\n  run();\n}"));
  assert.ok(looksLikeCode("npm install --save clipr"));
  assert.ok(looksLikeCode("def run(x):\n    return x * 2"));
  assert.ok(!looksLikeCode("Meeting notes\nWe agreed to ship on Friday."));
  assert.ok(!looksLikeCode("Hello there"));
});

test("plain text keeps its line breaks", () => {
  assert.deepEqual(classifyText("line one\r\nline two"), { kind: "text", text: "line one\nline two" });
});
