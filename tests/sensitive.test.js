import assert from "node:assert/strict";
import { test } from "node:test";
import { looksLikeCardNumber, looksLikePassword, looksSensitive } from "../lib/sensitive.js";

test("card numbers pass only with a valid checksum", () => {
  assert.ok(looksLikeCardNumber("4242 4242 4242 4242"));
  assert.ok(looksLikeCardNumber("4111-1111-1111-1111"));
  assert.ok(!looksLikeCardNumber("4242 4242 4242 4241"));
  assert.ok(!looksLikeCardNumber("12345"));
});

test("known secret formats are caught", () => {
  assert.ok(looksSensitive("ghp_abcdefghijklmnopqrstuvwxyz0123456789"));
  assert.ok(looksSensitive("AKIAABCDEFGHIJKLMNOP"));
  assert.ok(looksSensitive("eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U"));
  assert.ok(looksSensitive("-----BEGIN OPENSSH PRIVATE KEY-----\nabc"));
});

test("password-shaped strings are caught, ordinary text is not", () => {
  assert.ok(looksLikePassword("Tr0ub4dor&3x"));
  assert.ok(!looksLikePassword("hello world"));
  assert.ok(!looksLikePassword("useEffect"));
  assert.ok(!looksLikePassword("https://Example.com/A1!"));
  assert.ok(!looksSensitive("Ship the dashboard on Friday."));
  assert.ok(!looksSensitive(""));
});
