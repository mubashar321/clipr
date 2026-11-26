import assert from "node:assert/strict";
import { test } from "node:test";
import { textSignature } from "../lib/classify.js";
import { shortcutKeys } from "../lib/shortcut.js";

test("Windows and Linux shortcuts split on plus", () => {
  assert.deepEqual(shortcutKeys("Alt+Shift+V"), ["Alt", "Shift", "V"]);
  assert.deepEqual(shortcutKeys("Ctrl+Shift+Comma"), ["Ctrl", "Shift", "Comma"]);
});

test("macOS shortcuts split into symbols", () => {
  assert.deepEqual(shortcutKeys("⌥⇧V"), ["⌥", "⇧", "V"]);
  assert.deepEqual(shortcutKeys("⌘⇧F12"), ["⌘", "⇧", "F12"]);
  assert.deepEqual(shortcutKeys(""), []);
});

test("signatures ignore line-ending and spacing differences between systems", () => {
  assert.equal(textSignature("text", "one\r\ntwo  \r\n"), textSignature("text", "one\ntwo"));
  assert.equal(textSignature("text", "a b"), textSignature("text", "a b"));
  assert.notEqual(textSignature("text", "a b"), textSignature("text", "a  b x"));
});
